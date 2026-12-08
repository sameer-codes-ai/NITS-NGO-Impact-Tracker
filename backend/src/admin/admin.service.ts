import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalUsers,
      totalNgos,
      verifiedNgos,
      pendingNgos,
      totalProjects,
      activeProjects,
      totalDonations,
      pendingExpenses,
      recentDonations,
      recentAuditLogs,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.nGO.count(),
      this.prisma.nGO.count({ where: { verificationStatus: 'VERIFIED' } }),
      this.prisma.nGO.count({ where: { verificationStatus: 'PENDING' } }),
      this.prisma.project.count(),
      this.prisma.project.count({ where: { status: 'ACTIVE' } }),
      this.prisma.donation.count(),
      this.prisma.expense.count({ where: { status: { in: ['PENDING', 'SUBMITTED'] } } }),
      this.prisma.donation.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          ngo: { select: { name: true } },
          donor: { select: { name: true, email: true } },
        },
      }),
      this.prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { name: true, role: true } },
        },
      }),
    ]);

    const donationTotals = await this.prisma.donation.aggregate({
      where: { status: 'SUCCESS' },
      _sum: { totalAmount: true },
    });

    const expenseTotals = await this.prisma.expense.aggregate({
      where: { status: 'VERIFIED' },
      _sum: { amount: true },
    });

    return {
      stats: {
        totalUsers,
        totalNgos,
        verifiedNgos,
        pendingNgos,
        totalProjects,
        activeProjects,
        totalDonations,
        pendingExpenses,
        totalDonatedAmount: donationTotals._sum.totalAmount?.toFixed(2) ?? '0.00',
        totalUtilizedAmount: expenseTotals._sum.amount?.toFixed(2) ?? '0.00',
      },
      recentDonations,
      recentAuditLogs,
    };
  }

  async getLedgerReport() {
    return this.prisma.$transaction(async (tx) => {
      const [projects, confirmed, verified, legacySuccess, legacySuccessCount] = await Promise.all([
        tx.project.findMany({
          select: {
            id: true, title: true, amountRaised: true, amountUtilized: true,
            fundingCategories: { select: { id: true, name: true, allocatedAmount: true, utilizedAmount: true } },
          },
          orderBy: { title: 'asc' },
        }),
        tx.donationAllocation.groupBy({
          by: ['fundingCategoryId'],
          where: { donation: { status: 'SUCCESS' } },
          _sum: { amount: true },
        }),
        tx.expense.groupBy({
          by: ['fundingCategoryId'],
          where: { status: 'VERIFIED' },
          _sum: { amount: true },
        }),
        tx.donation.findMany({
          where: { status: 'SUCCESS', recordedById: null },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: 100,
          select: { id: true, receiptNumber: true, totalAmount: true, createdAt: true, ngo: { select: { name: true } } },
        }),
        tx.donation.count({ where: { status: 'SUCCESS', recordedById: null } }),
      ]);
      const raisedByCategory = new Map(confirmed.map((row) => [row.fundingCategoryId, row._sum.amount]));
      const spentByCategory = new Map(verified.map((row) => [row.fundingCategoryId, row._sum.amount]));
      const zero = new Prisma.Decimal(0);
      const exceptions = [];
      for (const project of projects) {
        let raised = zero;
        let spent = zero;
        for (const category of project.fundingCategories) {
          const allocated = raisedByCategory.get(category.id) ?? zero;
          const utilized = spentByCategory.get(category.id) ?? zero;
          raised = raised.plus(allocated);
          spent = spent.plus(utilized);
          if (!category.allocatedAmount.equals(allocated) || !category.utilizedAmount.equals(utilized) || utilized.greaterThan(allocated)) {
            exceptions.push({
              id: category.id, project: project.title, category: category.name,
              storedRaised: category.allocatedAmount, ledgerRaised: allocated,
              storedSpent: category.utilizedAmount, ledgerSpent: utilized,
            });
          }
        }
        if (!project.amountRaised.equals(raised) || !project.amountUtilized.equals(spent)) {
          exceptions.push({
            id: project.id, project: project.title, category: null,
            storedRaised: project.amountRaised, ledgerRaised: raised,
            storedSpent: project.amountUtilized, ledgerSpent: spent,
          });
        }
      }
      return { projectsChecked: projects.length, exceptions, legacySuccess, legacySuccessCount };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  async getAllUsers(page = 1, limit = 20) {
    page = Math.max(1, Math.min(10000, page || 1));
    limit = Math.max(1, Math.min(100, limit || 20));
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          phone: true,
          createdAt: true,
          _count: { select: { donations: true, ngoMemberships: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }
}
