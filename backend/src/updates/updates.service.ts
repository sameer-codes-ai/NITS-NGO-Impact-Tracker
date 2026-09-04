import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '@prisma/client';

@Injectable()
export class UpdatesService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string) {
    return this.prisma.projectUpdate.findMany({
      where: { projectId },
      include: {
        createdBy: { select: { id: true, name: true, profileImageUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, data: { projectId: string; title: string; content: string; mediaUrls?: string[] }) {
    const project = await this.prisma.project.findUnique({
      where: { id: data.projectId },
      include: { followers: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const update = await this.prisma.projectUpdate.create({
      data: {
        projectId: data.projectId,
        title: data.title,
        content: data.content,
        mediaUrls: data.mediaUrls || [],
        createdById: userId,
      },
    });

    // Notify project followers
    if (project.followers.length > 0) {
      await this.prisma.notification.createMany({
        data: project.followers.map((f) => ({
          userId: f.userId,
          type: NotificationType.PROJECT_UPDATE,
          title: `New Update: ${project.title}`,
          message: data.title,
          link: `/projects/${project.slug}`,
        })),
      });
    }

    return update;
  }
}
