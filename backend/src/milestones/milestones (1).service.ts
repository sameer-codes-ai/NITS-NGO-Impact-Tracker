import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MilestoneStatus } from '@prisma/client';

@Injectable()
export class MilestonesService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string) {
    return this.prisma.milestone.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(data: {
    projectId: string;
    title: string;
    description?: string;
    targetDate?: Date;
  }) {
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

  async updateStatus(id: string, status: MilestoneStatus) {
    const milestone = await this.prisma.milestone.findUnique({ where: { id } });
    if (!milestone) throw new NotFoundException('Milestone not found');

    return this.prisma.milestone.update({
      where: { id },
      data: {
        status,
        completedAt: status === MilestoneStatus.COMPLETED ? new Date() : null,
      },
    });
  }
}
