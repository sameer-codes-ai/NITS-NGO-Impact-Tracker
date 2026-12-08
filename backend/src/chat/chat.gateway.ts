import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';
import type { IncomingMessage } from 'node:http';
import { allowedOrigins } from '../common/runtime-config';
import { RateLimit } from '../common/rate-limit';
import { PrismaService } from '../prisma/prisma.service';

@WebSocketGateway({
  maxHttpBufferSize: 16 * 1024,
  cors: {
    origin: (origin: string | undefined, accept: (error: Error | null, allowed: boolean) => void) =>
      accept(null, !origin || allowedOrigins().includes(origin)),
  },
  allowRequest: (request: IncomingMessage, accept: (error: string | null, allowed: boolean) => void) =>
    accept(null, !request.headers.origin || allowedOrigins().includes(request.headers.origin)),
})
export class ChatGateway implements OnGatewayInit {
  private readonly events = new RateLimit(30, 60_000);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: Server) {
    server.use(async (client, next) => {
      try {
        const token: unknown = client.handshake.auth?.token;
        if (typeof token !== 'string' || token.length > 4096) return next(new Error('Sign in to join this discussion'));
        const user = await this.jwtService.verifyAsync<{ sub: string; exp: number }>(token);
        if (!user.sub || !user.exp || this.events.retryAfter(user.sub) ||
          !await this.prisma.user.findUnique({ where: { id: user.sub }, select: { id: true } })) {
          return next(new Error('Discussion connection unavailable'));
        }
        client.data.user = user;
        client.use((_packet, proceed) => {
          if (user.exp * 1000 <= Date.now()) {
            client.disconnect(true);
            return proceed(new Error('Session expired'));
          }
          return proceed(this.events.retryAfter(user.sub) ? new Error('Too many discussion events') : undefined);
        });
        next();
      } catch {
        next(new Error('Session expired'));
      }
    });
  }

  @SubscribeMessage('joinProjectRoom')
  async handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { projectId: string }) {
    try {
      await this.chatService.assertPublicProject(data?.projectId);
      const room = `project_${data.projectId}`;
      if (client.rooms.size >= 20 && !client.rooms.has(room)) return { ok: false };
      await client.join(room);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      projectId: string;
      content: string;
    },
  ) {
    const user = client.data.user;
    if (!user?.sub || user.exp * 1000 <= Date.now()) return { ok: false };
    try {
      const savedMsg = await this.chatService.saveMessage(data?.projectId, user.sub, data?.content);
      this.server.to(`project_${data.projectId}`).emit('newMessage', savedMsg);
      return { ok: true, message: savedMsg };
    } catch {
      return { ok: false };
    }
  }
}
