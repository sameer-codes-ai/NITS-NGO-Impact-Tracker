import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateProjectDto, EditProjectDto } from './dto/create-project.dto';
import { ProjectStatus, NGOMemberRole, UserRole, Prisma } from '@prisma/client';
import { publicNgo, publicNgoFields, publicProject } from '../common/public-visibility';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll(params: {
    causeSlug?: string;
    ngoSlug?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { causeSlug, ngoSlug, search } = params;
    const page = Math.max(1, Math.min(10000, params.page || 1));
    const limit = Math.max(1, Math.min(100, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = { status: ProjectStatus.ACTIVE, ngo: publicNgo };

    if (causeSlug) {
      where.cause = { slug: causeSlug };
    }

    if (ngoSlug) {
      where.ngo = { ...publicNgo, slug: ngoSlug };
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
      where: { slug, ...publicProject },
      include: {
        ngo: { select: publicNgoFields },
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
            evidence: { where: { verificationStatus: 'VERIFIED' } },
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

  findPending() {
    return this.prisma.project.findMany({
      where: { status: ProjectStatus.PENDING_APPROVAL },
      include: { ngo: { select: publicNgoFields }, cause: true, fundingCategories: true },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async savedProjects(userId: string) {
    const items = await this.prisma.projectFollower.findMany({
      where: { userId, project: publicProject },
      select: { project: { include: { ngo: { select: publicNgoFields }, cause: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return items.map((item) => item.project);
  }

  async setSaved(userId: string, projectId: string, saved: boolean) {
    if (!saved) {
      await this.prisma.projectFollower.deleteMany({ where: { userId, projectId } });
      return { saved };
    }
    const project = await this.prisma.project.findUnique({ where: { id: projectId, ...publicProject }, select: { id: true } });
    if (!project) throw new NotFoundException('Public project not found');
    await this.prisma.projectFollower.upsert({
      where: { userId_projectId: { userId, projectId } },
      update: {},
      create: { userId, projectId },
    });
    return { saved };
  }

  private managedWhere(userId: string, role: UserRole): Pick<Prisma.ProjectWhereInput, 'ngo'> {
    return role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN
      ? {}
      : { ngo: { members: { some: { userId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } } } } };
  }

  async findManagedProject(id: string, userId: string, role: UserRole) {
    const project = await this.prisma.project.findUnique({
      where: { id, ...this.managedWhere(userId, role) },
      include: {
        ngo: { select: publicNgoFields }, cause: true, fundingCategories: true,
        expenses: { include: { evidence: true, fundingCategory: true }, orderBy: { expenseDate: 'desc' }, take: 100 },
        updates: { orderBy: { createdAt: 'desc' }, take: 30 },
        milestones: { orderBy: { createdAt: 'asc' }, take: 50 },
      },
    });
    if (!project) throw new NotFoundException('Managed project not found');
    const rejectedIds = project.expenses.filter((expense) => expense.status === 'REJECTED').map(({ id }) => id);
    const reviews = rejectedIds.length ? await this.prisma.auditLog.findMany({
      where: { entityType: 'Expense', entityId: { in: rejectedIds }, action: 'REJECT_EXPENSE' },
      orderBy: { createdAt: 'desc' },
      distinct: ['entityId'],
      select: { entityId: true, newValue: true },
    }) : [];
    return { ...project, expenses: project.expenses.map((expense) => {
      const value = reviews.find((review) => review.entityId === expense.id)?.newValue;
      const reason = value && typeof value === 'object' && !Array.isArray(value) ? value.reason : undefined;
      return { ...expense, rejectionReason: typeof reason === 'string' ? reason : undefined };
    }) };
  }

  async edit(id: string, userId: string, role: UserRole, dto: EditProjectDto) {
    const where = { id, ...this.managedWhere(userId, role) };
    const data = { title: dto.title.trim(), description: dto.description.trim(), location: dto.location.trim() };
    if (Object.values(data).some((value) => !value)) throw new BadRequestException('Fill in all project details');
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where, select: { id: true, status: true } });
      if (!project) throw new NotFoundException('Managed project not found');
      const updated = await tx.project.update({
        where: { ...where, status: project.status },
        data: {
          ...data, coverImageUrl: dto.coverImageUrl,
          ...(project.status === ProjectStatus.REJECTED ? { status: ProjectStatus.PENDING_APPROVAL } : {}),
        },
      });
      await this.auditService.log({ actorId: userId, entityType: 'Project', entityId: id, action: 'EDIT_PROJECT' }, tx);
      return updated;
    });
  }

  async findManagedProjects(userId: string, role: UserRole) {
    const where = this.managedWhere(userId, role);
    return this.prisma.project.findMany({
      where,
      include: { ngo: true, cause: true, fundingCategories: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateProjectDto, userRole?: UserRole) {
    const budget = dto.fundingCategories.reduce((total, category) => total.plus(category.requiredAmount), new Prisma.Decimal(0));
    if (!budget.equals(dto.fundingGoal)) throw new BadRequestException('The itemized budget must equal the funding goal');
    if (dto.startDate && dto.endDate && new Date(dto.startDate) > new Date(dto.endDate)) {
      throw new BadRequestException('The project end date must follow its start date');
    }
    // Verify user is an authorized member of this NGO
    const membership = await this.prisma.nGOMember.findFirst({
      where: {
        userId,
        ngoId: dto.ngoId,
        role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] },
      },
    });

    if (!membership && userRole !== UserRole.ADMIN && userRole !== UserRole.SUPER_ADMIN) {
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
          status: ProjectStatus.PENDING_APPROVAL,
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
      where: { ...publicProject, OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        ngo: { select: publicNgoFields },
        fundingCategories: {
          include: {
            expenses: {
              where: { status: 'VERIFIED' },
              include: { evidence: { where: { verificationStatus: 'VERIFIED' } } },
            },
          },
        },
        expenses: {
          where: { status: 'VERIFIED' },
          include: {
            evidence: { where: { verificationStatus: 'VERIFIED' } },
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

    return {
      project: {
        id: project.id,
        title: project.title,
        slug: project.slug,
        ngo: project.ngo,
        verifiedExpensesCount,
        totalEvidenceCount,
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

  async updateStatus(id: string, status: ProjectStatus, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: { id },
        select: { id: true, status: true, ngo: { select: { verificationStatus: true } } },
      });
      if (!project) throw new NotFoundException('Project not found');
      if (status === ProjectStatus.ACTIVE && project.ngo.verificationStatus !== 'VERIFIED') {
        throw new BadRequestException('Verify the NGO before publishing its project');
      }
      if (project.status === status) return { id, status };
      const updated = await tx.project.update({
        where: { id, status: project.status },
        data: { status },
        select: { id: true, status: true },
      });
      await this.auditService.log({
        actorId: adminId,
        entityType: 'Project',
        entityId: id,
        action: status === ProjectStatus.ACTIVE ? 'APPROVE_PROJECT' : 'UPDATE_PROJECT_STATUS',
        oldValue: { status: project.status },
        newValue: { status },
      }, tx);
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
