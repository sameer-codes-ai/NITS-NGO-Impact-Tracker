import { Controller, Get, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../common';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('project/:projectId/messages')
  getProjectMessages(@Param('projectId') projectId: string) {
    return this.chatService.getProjectMessages(projectId);
  }

  @Post('project/:projectId/messages')
  @UseGuards(JwtAuthGuard)
  sendMessage(
    @Param('projectId') projectId: string,
    @Req() req: any,
    @Body('content') content: string,
  ) {
    return this.chatService.saveMessage(projectId, req.user.userId, content);
  }
}
