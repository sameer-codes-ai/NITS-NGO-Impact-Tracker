import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { DonationStatus, DonationEventType, NotificationType, PaymentMethod } from '@prisma/client';

@Injectable()
export class DonationsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  private generateReceiptNumber(): string {
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    return `IMP-2026-${randomDigits}`;
  }

  async recordDonation(recordedById: string | null, dto: CreateDonationDto) {
    // 1. Server-side allocation sum verification
    const calculatedSum = dto.allocations.reduce((sum, item) => sum + Number(item.amount), 0);
    if (Math.abs(calculatedSum - Number(dto.totalAmount)) > 0.01) {
      throw new BadRequestException(
        `Allocation sum (₹${calculatedSum}) does not match total donation amount (₹${dto.totalAmount})`,
      );
    }

    // 2. Validate NGO exists
    const ngo = await this.prisma.nGO.findUnique({ where: { id: dto.ngoId } });
    if (!ngo) throw new NotFoundException('NGO not found');

    const receiptNumber = this.generateReceiptNumber();

    // 3. Atomic Database Transaction
    const donation = await this.prisma.$transaction(async (tx) => {
      // Create Donation
      const createdDonation = await tx.donation.create({
        data: {
          donorId: dto.donorId || null,
          ngoId: dto.ngoId,
          receiptNumber,
          totalAmount: dto.totalAmount,
          status: DonationStatus.SUCCESS,
          paymentMethod: dto.paymentMethod || PaymentMethod.CASH,
          paymentRef: dto.paymentRef || `MANUAL-TXN-${Date.now().toString().slice(-6)}`,
          isAnonymous: dto.isAnonymous || false,
          donorName: dto.donorName || (dto.isAnonymous ? 'Anonymous Donor' : 'Valued Supporter'),
          donorEmail: dto.donorEmail || null,
          notes: dto.notes || null,
          recordedById,
          allocations: {
            create: dto.allocations.map((alloc) => ({
              projectId: alloc.projectId,
              fundingCategoryId: alloc.fundingCategoryId,
              amount: alloc.amount,
            })),
          },
        },
        include: {
          allocations: {
            include: {
              project: true,
              fundingCategory: true,
            },
          },
          ngo: true,
        },
      });

      // Update counters for each project and funding category
      for (const alloc of dto.allocations) {
        await tx.project.update({
          where: { id: alloc.projectId },
          data: {
            amountRaised: { increment: alloc.amount },
          },
        });

        await tx.fundingCategory.update({
          where: { id: alloc.fundingCategoryId },
          data: {
            allocatedAmount: { increment: alloc.amount },
          },
        });
      }

      // Create Donation Timeline Events
      await tx.donationEvent.createMany({
        data: [
          {
            donationId: createdDonation.id,
            eventType: DonationEventType.DONATION_RECEIVED,
            title: 'Contribution Recorded',
            description: `Donation of ₹${dto.totalAmount.toLocaleString()} recorded via ${dto.paymentMethod || 'Manual Entry'}.`,
            metadata: { receiptNumber, paymentRef: dto.paymentRef },
          },
          {
            donationId: createdDonation.id,
            eventType: DonationEventType.PAYMENT_RECORDED,
            title: 'Payment Confirmed & Reconciled',
            description: `Payment confirmed by admin reference ${dto.paymentRef || 'Manual Settlement'}.`,
          },
          {
            donationId: createdDonation.id,
            eventType: DonationEventType.FUNDS_ALLOCATED,
            title: 'Itemized Allocation Completed',
            description: `Funds reserved across ${dto.allocations.length} project category goals.`,
          },
        ],
      });

      // Create Notification if donorId is linked
      if (dto.donorId) {
        await tx.notification.create({
          data: {
            userId: dto.donorId,
            type: NotificationType.DONATION_SUCCESS,
            title: 'Donation Receipt Generated',
            message: `Your donation of ₹${dto.totalAmount.toLocaleString()} (Receipt #${receiptNumber}) has been recorded.`,
            link: `/track/${receiptNumber}`,
          },
        });
      }

      return createdDonation;
    });

    await this.auditService.log({
      actorId: recordedById,
      entityType: 'Donation',
      entityId: donation.id,
      action: 'RECORD_DONATION',
      newValue: {
        receiptNumber: donation.receiptNumber,
        totalAmount: donation.totalAmount,
        paymentMethod: donation.paymentMethod,
      },
    });

    return donation;
  }

  async getByReceiptNumber(receiptNumber: string) {
    const donation = await this.prisma.donation.findUnique({
      where: { receiptNumber },
      include: {
        ngo: true,
        donor: { select: { id: true, name: true, email: true } },
        allocations: {
          include: {
            project: {
              include: {
                expenses: {
                  where: { status: 'VERIFIED' },
                  include: { evidence: true, fundingCategory: true },
                  orderBy: { expenseDate: 'desc' },
                },
                updates: { orderBy: { createdAt: 'desc' } },
                milestones: { orderBy: { createdAt: 'asc' } },
              },
            },
            fundingCategory: true,
          },
        },
        events: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!donation) {
      throw new NotFoundException(`Donation with tracking / receipt number '${receiptNumber}' not found`);
    }

    return donation;
  }

  async getUserDonations(userId: string) {
    return this.prisma.donation.findMany({
      where: { donorId: userId },
      include: {
        ngo: { select: { id: true, name: true, slug: true, logoUrl: true } },
        allocations: {
          include: {
            project: { select: { id: true, title: true, slug: true, coverImageUrl: true } },
            fundingCategory: true,
          },
        },
        events: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllDonations(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.donation.findMany({
        skip,
        take: limit,
        include: {
          ngo: { select: { name: true, slug: true } },
          donor: { select: { name: true, email: true } },
          allocations: {
            include: {
              project: { select: { title: true, slug: true } },
              fundingCategory: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.donation.count(),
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
