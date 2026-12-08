import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseStatus, EvidenceStatus, NGOMemberRole, NotificationType } from '@prisma/client';

@Injectable()
export class ExpensesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(userId: string, dto: CreateExpenseDto) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { ngo: true },
    });
    if (!project) throw new NotFoundException('Project not found');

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

    const expense = await this.prisma.expense.create({
      data: {
        projectId: dto.projectId,
        fundingCategoryId: dto.fundingCategoryId,
        amount: dto.amount,
        description: dto.description,
        expenseDate: new Date(dto.expenseDate),
        vendorName: dto.vendorName || null,
        status: ExpenseStatus.SUBMITTED,
        createdById: userId,
        evidence: dto.evidence
          ? {
              create: dto.evidence.map((ev) => ({
                fileUrl: ev.fileUrl,
                fileType: ev.fileType,
                title: ev.title || 'Expense Document',
                description: ev.description || null,
                uploadedById: userId,
                verificationStatus: EvidenceStatus.PENDING,
              })),
            }
          : undefined,
      },
      include: {
        evidence: true,
        fundingCategory: true,
      },
    });

    await this.auditService.log({
      actorId: userId,
      entityType: 'Expense',
      entityId: expense.id,
      action: 'SUBMIT_EXPENSE',
      newValue: { amount: expense.amount, description: expense.description },
    });

    return expense;
  }

  async verifyExpense(expenseId: string, adminId: string, status: ExpenseStatus) {
    const expense = await this.prisma.expense.findUnique({
      where: { id: expenseId },
      include: { project: true, fundingCategory: true, evidence: true },
    });

    if (!expense) throw new NotFoundException('Expense not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      // 1. Update Expense status
      const res = await tx.expense.update({
        where: { id: expenseId },
        data: { status },
      });

      // 2. Update Evidence statuses
      const evidenceStatus =
        status === ExpenseStatus.VERIFIED ? EvidenceStatus.VERIFIED : EvidenceStatus.REJECTED;
      await tx.evidence.updateMany({
        where: { expenseId },
        data: { verificationStatus: evidenceStatus },
      });

      // 3. If VERIFIED, update project and category counters
      if (status === ExpenseStatus.VERIFIED && expense.status !== ExpenseStatus.VERIFIED) {
        await tx.project.update({
          where: { id: expense.projectId },
          data: { amountUtilized: { increment: expense.amount } },
        });

        await tx.fundingCategory.update({
          where: { id: expense.fundingCategoryId },
          data: { utilizedAmount: { increment: expense.amount } },
        });
      }

      return res;
    });

    await this.auditService.log({
      actorId: adminId,
      entityType: 'Expense',
      entityId: expenseId,
      action: status === ExpenseStatus.VERIFIED ? 'VERIFY_EXPENSE' : 'REJECT_EXPENSE',
      oldValue: { status: expense.status },
      newValue: { status },
    });

    return updated;
  }

  async findByProject(projectId: string) {
    return this.prisma.expense.findMany({
      where: { projectId },
      include: {
        evidence: true,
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
