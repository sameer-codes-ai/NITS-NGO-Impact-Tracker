import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    actorId?: string;
    entityType: string;
    entityId: string;
    action: string;
    oldValue?: any;
    newValue?: any;
    metadata?: any;
  }, transaction?: Prisma.TransactionClient) {
    try {
      return await (transaction ?? this.prisma).auditLog.create({
        data: {
          actorId: params.actorId || null,
          entityType: params.entityType,
          entityId: params.entityId,
          action: params.action,
          oldValue: params.oldValue == null ? Prisma.DbNull : JSON.parse(JSON.stringify(params.oldValue)),
          newValue: params.newValue == null ? Prisma.DbNull : JSON.parse(JSON.stringify(params.newValue)),
          metadata: params.metadata == null ? Prisma.DbNull : JSON.parse(JSON.stringify(params.metadata)),
        },
      });
    } catch (err) {
      if (transaction) throw err;
      console.error('Failed to create audit log entry:', err);
    }
  }

  async getLogs(page = 1, limit = 50, entityType?: string, action?: string) {
    page = Math.max(1, Math.min(10000, page || 1));
    limit = Math.max(1, Math.min(100, limit || 50));
    const skip = (page - 1) * limit;
    const where: any = {};
    if (entityType) where.entityType = entityType;
    if (action) where.action = action;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
