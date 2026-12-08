import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { publicProject } from '../common/public-visibility';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async assertPublicProject(id: string) {
    if (typeof id !== 'string' || id.length > 128 || !await this.prisma.project.findFirst({
      where: { id, ...publicProject }, select: { id: true },
    })) throw new NotFoundException('Public project not found');
  }

  async saveMessage(projectId: string, senderId: string, content: string) {
    if (typeof content !== 'string' || !content.trim() || content.trim().length > 1000) {
      throw new BadRequestException('Enter a message between 1 and 1,000 characters');
    }
    await this.assertPublicProject(projectId);
    return this.prisma.chatMessage.create({
      data: {
        projectId,
        senderId,
        content: content.trim(),
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true, profileImageUrl: true },
        },
      },
    });
  }

  async getProjectMessages(projectId: string, limit = 50) {
    const messages = await this.prisma.chatMessage.findMany({
      where: { projectId, project: publicProject },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: { id: true, name: true, role: true, profileImageUrl: true },
        },
      },
    });
    return messages.reverse();
  }
}
