import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async saveMessage(projectId: string, senderId: string, content: string) {
    return this.prisma.chatMessage.create({
      data: {
        projectId,
        senderId,
        content,
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true, profileImageUrl: true },
        },
      },
    });
  }

  async getProjectMessages(projectId: string, limit = 50) {
    return this.prisma.chatMessage.findMany({
      where: { projectId },
      take: limit,
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: { id: true, name: true, role: true, profileImageUrl: true },
        },
      },
    });
  }
}
