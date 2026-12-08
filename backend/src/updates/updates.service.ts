import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType, NGOMemberRole, UserRole } from '@prisma/client';
import { publicProject } from '../common/public-visibility';

@Injectable()
export class UpdatesService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string) {
    return this.prisma.projectUpdate.findMany({
      where: { projectId, project: publicProject },
      include: {
        createdBy: { select: { id: true, name: true, profileImageUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(user: { userId: string; role: UserRole }, data: { projectId: string; title: string; content: string; mediaUrls?: string[] }) {
    const project = await this.prisma.project.findUnique({
      where: { id: data.projectId },
      include: { followers: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.SUPER_ADMIN) {
      const membership = await this.prisma.nGOMember.findFirst({
        where: { userId: user.userId, ngoId: project.ngoId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } },
      });
      if (!membership) throw new ForbiddenException('You do not have permission to update this project');
    }

    return this.prisma.$transaction(async (tx) => {
    const update = await tx.projectUpdate.create({
      data: {
        projectId: data.projectId,
        title: data.title,
        content: data.content,
        mediaUrls: data.mediaUrls || [],
        createdById: user.userId,
      },
    });

    // Notify project followers
    if (project.followers.length > 0) {
      await tx.notification.createMany({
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
    });
  }
}
