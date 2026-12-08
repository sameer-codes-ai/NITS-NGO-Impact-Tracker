import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateExpenseDto, ResubmitExpenseDto, ReviewExpenseDto } from './dto/create-expense.dto';
import { ExpenseStatus, EvidenceStatus, NGOMemberRole, DonationEventType, DonationStatus, Prisma } from '@prisma/client';
import { publicProject } from '../common/public-visibility';

const attachableStatuses: ExpenseStatus[] = [ExpenseStatus.PENDING, ExpenseStatus.SUBMITTED, ExpenseStatus.REJECTED];

@Injectable()
export class ExpensesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(userId: string, dto: CreateExpenseDto, userRole?: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { fundingCategories: { where: { id: dto.fundingCategoryId } } },
    });
    if (!project) throw new NotFoundException('Project not found');

    // Platform admins can log expenses for any NGO
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
    if (!isAdmin) {
      // Verify user is an authorized NGO member
      const membership = await this.prisma.nGOMember.findFirst({
        where: {
          userId,
          ngoId: project.ngoId,
          role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] },
        },
      });

      if (!membership) {
        throw new ForbiddenException('You do not have permission to log expenses for this NGO');
      }
    }
    const fundingCategory = project.fundingCategories[0];
    if (!fundingCategory) {
      throw new BadRequestException('The selected funding category does not belong to this project');
    }
    if (new Prisma.Decimal(dto.amount).greaterThan(
      fundingCategory.allocatedAmount.minus(fundingCategory.utilizedAmount),
    )) {
      throw new BadRequestException('Expense exceeds the verified funds available for this category');
    }

    return this.prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          projectId: dto.projectId,
          fundingCategoryId: dto.fundingCategoryId,
          amount: dto.amount,
          description: dto.description,
          expenseDate: new Date(dto.expenseDate),
          vendorName: dto.vendorName || null,
          status: ExpenseStatus.SUBMITTED,
          createdById: userId,
          evidence: dto.evidence ? {
            create: dto.evidence.map((item) => ({
              ...item, title: item.title || 'Expense document', uploadedById: userId,
            })),
          } : undefined,
        },
        include: { evidence: true, fundingCategory: true },
      });
      await this.auditService.log({
        actorId: userId,
        entityType: 'Expense',
        entityId: expense.id,
        action: 'SUBMIT_EXPENSE',
        newValue: { amount: expense.amount, description: expense.description },
      }, tx);
      return expense;
    });
  }

  async verifyExpense(expenseId: string, adminId: string, { status, reason }: ReviewExpenseDto) {
    return this.prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findUnique({
        where: { id: expenseId },
        include: { fundingCategory: true, evidence: true },
      });
      if (!expense) throw new NotFoundException('Expense not found');
      if (expense.status !== ExpenseStatus.PENDING && expense.status !== ExpenseStatus.SUBMITTED) {
        throw new ConflictException('This expense has already been reviewed');
      }
      if (status === 'VERIFIED' && !expense.evidence.some((item) => item.verificationStatus === EvidenceStatus.PENDING)) {
        throw new BadRequestException('Evidence is required before an expense can be verified');
      }
      if (status === 'REJECTED' && !reason?.trim()) throw new BadRequestException('Enter a rejection reason');

      const res = await tx.expense.updateMany({
        where: { id: expenseId, status: expense.status },
        data: { status: status === 'VERIFIED' ? ExpenseStatus.VERIFIED : ExpenseStatus.REJECTED },
      });
      if (!res.count) throw new ConflictException('This expense has already been reviewed');

      const evidenceStatus =
        status === 'VERIFIED' ? EvidenceStatus.VERIFIED : EvidenceStatus.REJECTED;
      await tx.evidence.updateMany({
        where: { expenseId, verificationStatus: EvidenceStatus.PENDING },
        data: { verificationStatus: evidenceStatus },
      });

      if (status === 'VERIFIED') {
        if (expense.fundingCategory.projectId !== expense.projectId) {
          throw new ConflictException('This legacy expense has an inconsistent funding category');
        }
        const maxExistingUtilized = expense.fundingCategory.allocatedAmount.minus(new Prisma.Decimal(expense.amount));
        const updated = await tx.fundingCategory.updateMany({
          where: {
            id: expense.fundingCategoryId,
            utilizedAmount: { lte: maxExistingUtilized },
          },
          data: { utilizedAmount: { increment: expense.amount } },
        });
        if (updated.count !== 1) {
          throw new BadRequestException('Expense exceeds the funds allocated to its category (concurrent update detected)');
        }
        await tx.project.update({
          where: { id: expense.projectId },
          data: { amountUtilized: { increment: expense.amount } },
        });
        const contributions = await tx.donationAllocation.findMany({
          where: {
            fundingCategoryId: expense.fundingCategoryId,
            donation: { status: DonationStatus.SUCCESS },
          },
          distinct: ['donationId'],
          select: { donationId: true },
        });
        if (contributions.length) {
          await tx.donationEvent.createMany({
            data: contributions.map(({ donationId }) => ({
              donationId, eventType: DonationEventType.EXPENSE_VERIFIED,
              title: 'Expense verified for a supported category',
              metadata: { expenseId, projectId: expense.projectId },
            })),
          });
        }
      }

      await this.auditService.log({
        actorId: adminId, entityType: 'Expense', entityId: expenseId,
        action: status === 'VERIFIED' ? 'VERIFY_EXPENSE' : 'REJECT_EXPENSE',
        oldValue: { status: expense.status },
        newValue: { status, ...(status === 'REJECTED' ? { reason: reason.trim() } : {}) },
      }, tx);
      return { id: expenseId, status };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  private managedWhere(userId: string, role: string): Pick<Prisma.ExpenseWhereInput, 'project'> {
    if (['ADMIN', 'SUPER_ADMIN'].includes(role)) return {};
    return { project: { ngo: { members: { some: { userId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } } } } } };
  }

  async assertCanAttachEvidence(id: string, userId: string, role: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id, ...this.managedWhere(userId, role) }, select: { status: true },
    });
    if (!expense) throw new NotFoundException('Managed expense not found');
    if (!attachableStatuses.includes(expense.status)) throw new ConflictException('Evidence cannot be changed after verification');
  }

  async findEvidenceReference(id: string, user?: { userId: string; role: string }) {
    const scope: Prisma.EvidenceWhereInput = user ? {
      expense: this.managedWhere(user.userId, user.role),
    } : {
      verificationStatus: EvidenceStatus.VERIFIED,
      expense: { status: ExpenseStatus.VERIFIED, project: publicProject },
    };
    const evidence = await this.prisma.evidence.findFirst({
      where: { id, fileUrl: { startsWith: 'storage:' }, ...scope }, select: { fileUrl: true },
    });
    if (!evidence) throw new NotFoundException('Evidence file not found');
    return evidence.fileUrl;
  }

  async resubmit(expenseId: string, userId: string, role: string, dto: ResubmitExpenseDto) {
    const where = { id: expenseId, ...this.managedWhere(userId, role) };
    return this.prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findUnique({
        where,
        select: { status: true, evidence: { select: { fileUrl: true, verificationStatus: true } } },
      });
      if (!expense) throw new NotFoundException('Managed expense not found');
      if (!attachableStatuses.includes(expense.status)) {
        throw new ConflictException('Evidence cannot be changed after verification');
      }
      const pendingUrls = new Set(expense.evidence
        .filter((item) => item.verificationStatus === EvidenceStatus.PENDING)
        .map((item) => item.fileUrl));
      const newEvidence = [...new Map(dto.evidence.map((item) => [item.fileUrl, item])).values()]
        .filter((item) => !pendingUrls.has(item.fileUrl));
      if (!newEvidence.length) return { id: expenseId, status: expense.status };
      if (pendingUrls.size + newEvidence.length > 10) throw new BadRequestException('An expense can have up to 10 attachments pending review');
      const changed = await tx.expense.updateMany({
        where: { ...where, status: expense.status },
        data: { status: ExpenseStatus.SUBMITTED },
      });
      if (!changed.count) throw new ConflictException('The expense was updated. Refresh and try again');
      await tx.evidence.createMany({
        data: newEvidence.map((evidence) => ({ ...evidence, expenseId, uploadedById: userId })),
      });
      await this.auditService.log({
        actorId: userId, entityType: 'Expense', entityId: expenseId, action: 'ADD_EXPENSE_EVIDENCE',
      }, tx);
      return { id: expenseId, status: ExpenseStatus.SUBMITTED };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async findByProject(projectId: string) {
    return this.prisma.expense.findMany({
      where: { projectId, status: ExpenseStatus.VERIFIED, project: publicProject },
      include: {
        evidence: { where: { verificationStatus: EvidenceStatus.VERIFIED } },
        fundingCategory: true,
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { expenseDate: 'desc' },
    });
  }

  async findAllPending() {
    return this.prisma.expense.findMany({
      where: { status: { in: [ExpenseStatus.PENDING, ExpenseStatus.SUBMITTED] } },
      include: {
        project: { select: { id: true, title: true, slug: true, ngo: true } },
        fundingCategory: true,
        evidence: true,
        createdBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
