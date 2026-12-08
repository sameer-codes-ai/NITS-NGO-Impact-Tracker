import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectStatus, NGOMemberRole } from '@prisma/client';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll(params: {
    causeSlug?: string;
    ngoSlug?: string;
    status?: ProjectStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { causeSlug, ngoSlug, status, search, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status) {
      where.status = status;
    } else {
      where.status = ProjectStatus.ACTIVE;
    }

    if (causeSlug) {
      where.cause = { slug: causeSlug };
    }

    if (ngoSlug) {
      where.ngo = { slug: ngoSlug };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        include: {
          ngo: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              verificationStatus: true,
            },
          },
          cause: true,
          fundingCategories: true,
          _count: {
            select: { donations: true, updates: true, followers: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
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

  async findBySlug(slug: string) {
    const project = await this.prisma.project.findUnique({
      where: { slug },
      include: {
        ngo: true,
        cause: true,
        fundingCategories: {
          orderBy: { requiredAmount: 'desc' },
        },
        milestones: {
          orderBy: { createdAt: 'asc' },
        },
        updates: {
          orderBy: { createdAt: 'desc' },
          include: {
            createdBy: { select: { id: true, name: true, profileImageUrl: true } },
          },
        },
        expenses: {
          where: { status: 'VERIFIED' },
          include: {
            fundingCategory: true,
            evidence: true,
          },
          orderBy: { expenseDate: 'desc' },
        },
        _count: {
          select: { donations: true, followers: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with slug '${slug}' not found`);
    }

    return project;
  }

  async create(userId: string, dto: CreateProjectDto) {
    // Verify user is an authorized member of this NGO
    const membership = await this.prisma.nGOMember.findFirst({
      where: {
        userId,
        ngoId: dto.ngoId,
        role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to create projects for this NGO');
    }

    const existing = await this.prisma.project.findUnique({ where: { slug: dto.slug } });
    if (existing) {
      throw new ConflictException('A project with this slug already exists');
    }

    const project = await this.prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          ngoId: dto.ngoId,
          causeId: dto.causeId,
          title: dto.title,
          slug: dto.slug,
          description: dto.description,
          location: dto.location,
          fundingGoal: dto.fundingGoal,
          coverImageUrl: dto.coverImageUrl,
          targetBeneficiaries: dto.targetBeneficiaries,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          endDate: dto.endDate ? new Date(dto.endDate) : null,
          status: ProjectStatus.ACTIVE, // Default active for student testing
          fundingCategories: {
            create: dto.fundingCategories.map((fc) => ({
              name: fc.name,
              description: fc.description,
              requiredAmount: fc.requiredAmount,
              unitCost: fc.unitCost,
              unitLabel: fc.unitLabel,
            })),
          },
        },
        include: {
          fundingCategories: true,
          ngo: true,
          cause: true,
        },
      });

      return created;
    });

    await this.auditService.log({
      actorId: userId,
      entityType: 'Project',
      entityId: project.id,
      action: 'CREATE_PROJECT',
      newValue: { title: project.title, fundingGoal: project.fundingGoal },
    });

    return project;
  }

  async getTransparencyData(idOrSlug: string) {
    const project = await this.prisma.project.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        ngo: true,
        fundingCategories: {
          include: {
            expenses: {
              where: { status: 'VERIFIED' },
              include: { evidence: true },
            },
          },
        },
        expenses: {
          include: {
            evidence: true,
            fundingCategory: true,
          },
          orderBy: { expenseDate: 'desc' },
        },
        milestones: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!project) throw new NotFoundException('Project not found');

    const totalGoal = Number(project.fundingGoal);
    const totalRaised = Number(project.amountRaised);
    const totalUtilized = Number(project.amountUtilized);

    const verifiedExpensesCount = project.expenses.filter((e) => e.status === 'VERIFIED').length;
    const totalEvidenceCount = project.expenses.reduce((acc, e) => acc + e.evidence.length, 0);

    // Calculate dynamic transparency score
    let transparencyScore = 70;
    if (project.ngo.verificationStatus === 'VERIFIED') transparencyScore += 10;
    if (verifiedExpensesCount > 0) transparencyScore += 10;
    if (totalEvidenceCount > 0) transparencyScore += 10;

    return {
      project: {
        id: project.id,
        title: project.title,
        slug: project.slug,
        ngo: project.ngo,
        transparencyScore: Math.min(transparencyScore, 100),
      },
      financialSummary: {
        fundingGoal: totalGoal,
        amountRaised: totalRaised,
        amountUtilized: totalUtilized,
        utilizationPercentage: totalRaised > 0 ? Math.round((totalUtilized / totalRaised) * 100) : 0,
        fundedPercentage: totalGoal > 0 ? Math.round((totalRaised / totalGoal) * 100) : 0,
      },
      categoryBreakdown: project.fundingCategories.map((c) => ({
        id: c.id,
        name: c.name,
        requiredAmount: Number(c.requiredAmount),
        allocatedAmount: Number(c.allocatedAmount),
        utilizedAmount: Number(c.utilizedAmount),
        unitCost: c.unitCost ? Number(c.unitCost) : null,
        unitLabel: c.unitLabel,
      })),
      verifiedExpenses: project.expenses,
      milestones: project.milestones,
    };
  }
}
