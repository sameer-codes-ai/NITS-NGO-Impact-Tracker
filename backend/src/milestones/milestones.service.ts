import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MilestoneStatus, NGOMemberRole, UserRole } from '@prisma/client';
import { publicProject } from '../common/public-visibility';

@Injectable()
export class MilestonesService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string) {
    return this.prisma.milestone.findMany({
      where: { projectId, project: publicProject },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(user: { userId: string; role: UserRole }, data: {
    projectId: string;
    title: string;
    description?: string;
    targetDate?: Date;
  }) {
    await this.assertCanManageProject(user, data.projectId);
    return this.prisma.milestone.create({
      data: {
        projectId: data.projectId,
        title: data.title,
        description: data.description,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
        status: MilestoneStatus.PENDING,
      },
    });
  }

  async updateStatus(id: string, user: { userId: string; role: UserRole }, status: MilestoneStatus) {
    const milestone = await this.prisma.milestone.findUnique({ where: { id } });
    if (!milestone) throw new NotFoundException('Milestone not found');
    await this.assertCanManageProject(user, milestone.projectId);

    return this.prisma.milestone.update({
      where: { id },
      data: {
        status,
        completedAt: status === MilestoneStatus.COMPLETED ? new Date() : null,
      },
    });
  }

  private async assertCanManageProject(user: { userId: string; role: UserRole }, projectId: string) {
    if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) return;
    const project = await this.prisma.project.findUnique({ where: { id: projectId }, select: { ngoId: true } });
    if (!project) throw new NotFoundException('Project not found');
    const membership = await this.prisma.nGOMember.findFirst({
      where: { userId: user.userId, ngoId: project.ngoId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } },
    });
    if (!membership) throw new ForbiddenException('You do not have permission to manage this project');
  }
}
