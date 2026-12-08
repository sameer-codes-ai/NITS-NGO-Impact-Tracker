import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway {
  @WebSocketServer()
  server: Server;

  constructor(private readonly chatService: ChatService) {}

  @SubscribeMessage('joinProjectRoom')
  handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { projectId: string }) {
    client.join(`project_${data.projectId}`);
    return { status: 'joined', projectId: data.projectId };
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @MessageBody()
    data: {
      projectId: string;
      senderId: string;
      content: string;
    },
  ) {
    const savedMsg = await this.chatService.saveMessage(
      data.projectId,
      data.senderId,
      data.content,
    );
    this.server.to(`project_${data.projectId}`).emit('newMessage', savedMsg);
    return savedMsg;
  }
}
