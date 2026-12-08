import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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
      this.prisma.expense.count({ where: { status: 'SUBMITTED' } }),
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
        totalDonatedAmount: Number(donationTotals._sum.totalAmount || 0),
        totalUtilizedAmount: Number(expenseTotals._sum.amount || 0),
      },
      recentDonations,
      recentAuditLogs,
    };
  }

  async getAllUsers(page = 1, limit = 20) {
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
