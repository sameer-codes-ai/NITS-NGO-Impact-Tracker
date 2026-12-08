import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CheckoutBatchDto, CreateDonationDto, ReviewDonationDto } from './dto/create-donation.dto';
import { DonationStatus, DonationEventType, NGOMemberRole, NotificationType, PaymentMethod, Prisma, ProjectStatus } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { publicProject } from '../common/public-visibility';
import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';

const receiptSummary = { id: true, receiptNumber: true, status: true, totalAmount: true } as const;
const checkoutNgo = { id: true, name: true, slug: true } as const;
const serializable = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable };

@Injectable()
export class DonationsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  private generateReceiptNumber(): string {
    return `IMP-${new Date().getFullYear()}-${randomUUID().replaceAll('-', '').toUpperCase()}`;
  }

  async recordCheckout(donorId: string, dto: CreateDonationDto) {
    return this.prisma.$transaction((tx) => this.recordDonation(tx, {
      donorId, dto, status: DonationStatus.PENDING, recordedById: null,
    }), serializable);
  }

  async recordCheckoutBatch(donorId: string, { requestId, donations }: CheckoutBatchDto) {
    const receipts = donations.map((_, index) => 'IMP-' + createHash('sha256')
      .update(`${donorId}:${requestId}:${index}`).digest('hex').slice(0, 32).toUpperCase());
    const fingerprint = createHash('sha256').update(JSON.stringify(donations)).digest('hex');
    const submit = () => this.prisma.$transaction(async (tx) => {
      const previous = await tx.donation.findMany({
        where: { receiptNumber: { in: receipts }, donorId },
        select: { ...receiptSummary, ngo: { select: checkoutNgo } },
      });
      if (previous.length) {
        const event = await tx.donationEvent.findFirst({
          where: { donationId: previous.find((donation) => donation.receiptNumber === receipts[0])?.id,
            eventType: DonationEventType.DONATION_RECEIVED,
            metadata: { path: ['checkoutFingerprint'], equals: fingerprint } },
          select: { id: true },
        });
        if (previous.length !== receipts.length || !event) {
          throw new ConflictException('This checkout request was already used for a different cart');
        }
        return receipts.map((receipt) => previous.find((row) => row.receiptNumber === receipt)!);
      }
      if (new Set(donations.map((donation) => donation.ngoId)).size !== donations.length) {
        throw new BadRequestException('Combine allocations for each NGO into a single contribution request');
      }
      const result = [];
      for (const [index, dto] of donations.entries()) {
        result.push(await this.recordDonation(tx, {
          donorId, dto, status: DonationStatus.PENDING, recordedById: null,
          receiptNumber: receipts[index], fingerprint,
        }));
      }
      return result;
    }, serializable);
    try {
      return await submit();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
        return submit();
      }
      throw error;
    }
  }

  async recordManualDonation(recordedById: string, dto: CreateDonationDto) {
    return this.prisma.$transaction(async (tx) => {
      const paymentRef = await this.assertUnusedPaymentReference(tx, dto.paymentRef);
      return this.recordDonation(tx, {
        donorId: null, dto: { ...dto, paymentRef }, status: DonationStatus.SUCCESS, recordedById,
      });
    }, serializable);
  }

  private async assertUnusedPaymentReference(tx: Prisma.TransactionClient, value?: string, donationId?: string) {
    const paymentRef = value?.trim();
    if (!paymentRef) throw new BadRequestException('Enter the external payment or cash receipt reference');
    const duplicate = await tx.donation.findFirst({
      where: { id: donationId ? { not: donationId } : undefined, paymentRef: { equals: paymentRef, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicate) throw new ConflictException('That payment reference is already recorded');
    return paymentRef;
  }

  private async recordDonation(tx: Prisma.TransactionClient, params: {
    donorId: string | null;
    dto: CreateDonationDto;
    status: DonationStatus;
    recordedById: string | null;
    receiptNumber?: string;
    fingerprint?: string;
  }) {
    const { donorId, dto, status, recordedById } = params;
    if (!dto.allocations.length) {
      throw new BadRequestException('At least one allocation is required');
    }

    const total = new Prisma.Decimal(dto.totalAmount);
    const calculatedSum = dto.allocations.reduce(
      (sum, item) => sum.plus(new Prisma.Decimal(item.amount)),
      new Prisma.Decimal(0),
    );
    if (!calculatedSum.equals(total)) {
      throw new BadRequestException(
        `Allocation sum (₹${calculatedSum.toFixed(2)}) does not match total donation amount (₹${total.toFixed(2)})`,
      );
    }

    // Validate every requested entity before creating any financial record.
    const ngo = await tx.nGO.findUnique({
      where: { id: dto.ngoId },
      select: { ...checkoutNgo, verificationStatus: true },
    });
    if (!ngo) throw new NotFoundException('NGO not found');
    if (ngo.verificationStatus !== 'VERIFIED') {
      throw new BadRequestException('Donations can only be made to verified NGOs');
    }

    const projectIds = [...new Set(dto.allocations.map((allocation) => allocation.projectId))];
    const categoryIds = [...new Set(dto.allocations.map((allocation) => allocation.fundingCategoryId))];
    if (categoryIds.length !== dto.allocations.length) {
      throw new BadRequestException('Each funding category may appear only once in a donation');
    }
    const projects = await tx.project.findMany({
      where: { id: { in: projectIds } },
      include: { fundingCategories: { where: { id: { in: categoryIds } } } },
    });
    if (projects.length !== projectIds.length) throw new NotFoundException('One or more projects were not found');

    const projectById = new Map(projects.map((project) => [project.id, project]));
    const categoryById = new Map(
      projects.flatMap((project) => project.fundingCategories.map((category) => [category.id, category])),
    );
    const totalByProject = new Map<string, Prisma.Decimal>();
    for (const allocation of dto.allocations) {
      const project = projectById.get(allocation.projectId);
      const category = categoryById.get(allocation.fundingCategoryId);
      if (!project || !category || category.projectId !== project.id) {
        throw new BadRequestException('Every funding category must belong to its selected project');
      }
      if (project.ngoId !== dto.ngoId || project.status !== ProjectStatus.ACTIVE) {
        throw new BadRequestException('Donations can only target active projects of the selected NGO');
      }
      if (category.requiredAmount.minus(category.allocatedAmount).lessThan(allocation.amount)) {
        throw new BadRequestException(`Allocation exceeds the remaining amount for '${category.name}'`);
      }
      const requested = (totalByProject.get(project.id) ?? new Prisma.Decimal(0)).plus(allocation.amount);
      if (requested.greaterThan(project.fundingGoal.minus(project.amountRaised))) {
        throw new BadRequestException('Allocations exceed the remaining project funding goal');
      }
      totalByProject.set(project.id, requested);
    }

    const receiptNumber = params.receiptNumber ?? this.generateReceiptNumber();

    // A checkout remains pending and therefore does not affect raised/allocation
    // counters. Manual entries are already reconciled and may update counters.
    {
      const createdDonation = await tx.donation.create({
        data: {
          donorId,
          ngoId: dto.ngoId,
          receiptNumber,
          totalAmount: calculatedSum,
          status,
          paymentMethod: dto.paymentMethod || PaymentMethod.CASH,
          paymentRef: status === DonationStatus.SUCCESS ? dto.paymentRef : null,
          isAnonymous: dto.isAnonymous || false,
          donorName: dto.donorName || (dto.isAnonymous ? 'Anonymous Donor' : null),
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
        select: receiptSummary,
      });

      if (status === DonationStatus.SUCCESS) {
        await this.applyAllocations(tx, dto.ngoId, dto.allocations);
      }

      // Create Donation Timeline Events
      await tx.donationEvent.createMany({
        data: [
          {
            donationId: createdDonation.id,
            eventType: DonationEventType.DONATION_RECEIVED,
            title: status === DonationStatus.SUCCESS ? 'Contribution Recorded' : 'Checkout Initiated',
            description: status === DonationStatus.SUCCESS
              ? `Donation of ₹${dto.totalAmount.toLocaleString()} recorded via ${dto.paymentMethod || 'Manual Entry'}.`
              : 'A contribution request was recorded. Payment has not been received.',
            metadata: params.fingerprint ? { checkoutFingerprint: params.fingerprint } : undefined,
          },
          ...(status === DonationStatus.SUCCESS ? [
            {
              donationId: createdDonation.id,
              eventType: DonationEventType.PAYMENT_RECORDED,
              title: 'Payment Confirmed & Reconciled',
              description: 'An administrator reconciled the external payment.',
            },
            {
              donationId: createdDonation.id,
              eventType: DonationEventType.FUNDS_ALLOCATED,
              title: 'Itemized Allocation Completed',
              description: `Funds allocated across ${dto.allocations.length} project category goals.`,
            },
          ] : []),
        ],
      });

      // Create Notification if donorId is linked
      if (donorId) {
        await tx.notification.create({
          data: {
            userId: donorId,
            type: status === DonationStatus.SUCCESS ? NotificationType.DONATION_SUCCESS : NotificationType.SYSTEM,
            title: status === DonationStatus.SUCCESS ? 'Donation Receipt Generated' : 'Payment Awaiting Confirmation',
            message: status === DonationStatus.SUCCESS
              ? `Your donation of ₹${dto.totalAmount.toLocaleString()} (Receipt #${receiptNumber}) has been recorded.`
              : `Your payment request of ₹${dto.totalAmount.toLocaleString()} is awaiting confirmation.`,
            link: `/track/${receiptNumber}`,
          },
        });
      }

      await this.auditService.log({
        actorId: recordedById || donorId || undefined,
        entityType: 'Donation',
        entityId: createdDonation.id,
        action: status === DonationStatus.SUCCESS ? 'RECORD_DONATION' : 'CREATE_DONATION_CHECKOUT',
        newValue: { receiptNumber, totalAmount: calculatedSum, status },
      }, tx);
      return { ...createdDonation, ngo: { id: ngo.id, name: ngo.name, slug: ngo.slug } };
    }
  }

  private async applyAllocations(
    tx: Prisma.TransactionClient,
    ngoId: string,
    allocations: { projectId: string; fundingCategoryId: string; amount: number | Prisma.Decimal }[],
    refund = false,
  ) {
    const ordered = [...allocations].sort((a, b) =>
      a.projectId.localeCompare(b.projectId) || a.fundingCategoryId.localeCompare(b.fundingCategoryId));
    for (const allocation of ordered) {
      const amount = new Prisma.Decimal(allocation.amount);
      const category = await tx.fundingCategory.findUnique({
        where: { id: allocation.fundingCategoryId },
        include: { project: { include: { ngo: { select: { verificationStatus: true } } } } },
      });
      const project = category?.project;
      if (!amount.greaterThan(0) || !category || project.id !== allocation.projectId || project.ngoId !== ngoId) {
        throw new BadRequestException('Donation allocation no longer matches the project');
      }
      if (refund) {
        if (project.amountRaised.lessThan(amount) || category.allocatedAmount.minus(amount).lessThan(category.utilizedAmount)) {
          throw new ConflictException('Allocated funds have already been used. Reconcile expenses before recording a refund.');
        }
      } else if (project.status !== ProjectStatus.ACTIVE || project.ngo.verificationStatus !== 'VERIFIED'
        || category.allocatedAmount.plus(amount).greaterThan(category.requiredAmount)
        || project.amountRaised.plus(amount).greaterThan(project.fundingGoal)) {
        throw new ConflictException('The project is not accepting this allocation');
      }

      const change = refund ? { decrement: amount } : { increment: amount };
      await tx.fundingCategory.update({ where: { id: category.id }, data: { allocatedAmount: change } });
      await tx.project.update({ where: { id: project.id }, data: { amountRaised: change } });
    }
  }

  async reviewDonation(id: string, adminId: string, { status, paymentRef, receivedAmount }: ReviewDonationDto) {
    return this.prisma.$transaction(async (tx) => {
      const donation = await tx.donation.findUnique({ where: { id }, include: { allocations: true } });
      if (!donation) throw new NotFoundException('Contribution request not found');
      if (status === DonationStatus.SUCCESS && (receivedAmount === undefined || !donation.totalAmount.equals(receivedAmount))) {
        throw new BadRequestException('The external payment amount must match the contribution request');
      }
      if (status === DonationStatus.SUCCESS && donation.status === status && donation.recordedById === null) {
        const reference = await this.assertUnusedPaymentReference(tx, paymentRef, id);
        const updated = await tx.donation.update({
          where: { id, status, recordedById: null },
          data: { paymentRef: reference, recordedById: adminId },
          select: receiptSummary,
        });
        await tx.donationEvent.createMany({
          data: [{ donationId: id, eventType: DonationEventType.PAYMENT_RECORDED, title: 'Historical payment verified' }],
        });
        await this.auditService.log({
          actorId: adminId, entityType: 'Donation', entityId: id, action: 'VERIFY_HISTORICAL_PAYMENT',
          oldValue: { paymentRef: donation.paymentRef }, newValue: { paymentRef: reference },
        }, tx);
        return updated;
      }
      if (donation.status === status) {
        if (status === DonationStatus.SUCCESS &&
          (!donation.paymentRef || donation.paymentRef.toLowerCase() !== paymentRef?.trim().toLowerCase())) {
          throw new ConflictException('This contribution is already settled with a different payment reference');
        }
        const { id, receiptNumber, totalAmount } = donation;
        return { id, receiptNumber, totalAmount, status };
      }
      const expected = status === DonationStatus.REFUNDED ? DonationStatus.SUCCESS : DonationStatus.PENDING;
      if (donation.status !== expected) throw new ConflictException('This contribution has already been reviewed');
      if (status === DonationStatus.REFUNDED && donation.recordedById === null) {
        throw new ConflictException('Verify the historical payment before recording its refund');
      }
      if (status !== DonationStatus.FAILED &&
        (!donation.allocations.length || !donation.allocations.reduce((total, row) => total.plus(row.amount), new Prisma.Decimal(0)).equals(donation.totalAmount))) {
        throw new ConflictException('The stored allocations do not match the contribution total. Reconcile the ledger before continuing.');
      }
      const reference = status === DonationStatus.SUCCESS
        ? await this.assertUnusedPaymentReference(tx, paymentRef) : donation.paymentRef;
      const updated = await tx.donation.update({
        where: { id, status: expected },
        data: { status, paymentRef: reference, recordedById: adminId },
        select: receiptSummary,
      });
      if (status !== DonationStatus.FAILED) {
        await this.applyAllocations(tx, donation.ngoId, donation.allocations, status === DonationStatus.REFUNDED);
      }
      if (status === DonationStatus.SUCCESS) {
        await tx.donationEvent.createMany({ data: [
          { donationId: id, eventType: DonationEventType.PAYMENT_RECORDED, title: 'External payment reconciled' },
          { donationId: id, eventType: DonationEventType.FUNDS_ALLOCATED, title: 'Funds allocated' },
        ] });
      }
      if (donation.donorId) {
        await tx.notification.create({ data: {
          userId: donation.donorId,
          type: status === DonationStatus.SUCCESS ? NotificationType.DONATION_SUCCESS : NotificationType.SYSTEM,
          title: status === DonationStatus.SUCCESS ? 'Contribution confirmed' : 'Contribution status updated',
          message: `Contribution ${donation.receiptNumber} is ${status.toLowerCase()}.`,
          link: `/track/${donation.receiptNumber}`,
        } });
      }
      await this.auditService.log({
        actorId: adminId, entityType: 'Donation', entityId: id, action: `DONATION_${status}`,
        oldValue: { status: donation.status }, newValue: { status },
      }, tx);
      return updated;
    }, serializable);
  }

  getPendingDonations() {
    return this.prisma.donation.findMany({
      where: { status: DonationStatus.PENDING },
      select: { ...receiptSummary, createdAt: true, paymentMethod: true, ngo: { select: { name: true } } },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  getManagedDonations(userId: string, role: string) {
    return this.prisma.donation.findMany({
      where: {
        status: DonationStatus.SUCCESS,
        ...(['ADMIN', 'SUPER_ADMIN'].includes(role) ? {} : {
          ngo: { members: { some: { userId, role: { in: ['OWNER', 'ADMIN'] } } } },
        }),
      },
      select: {
        ...receiptSummary, createdAt: true, paymentMethod: true,
        ngo: { select: { name: true } },
        allocations: { select: { id: true, amount: true, project: { select: { title: true } }, fundingCategory: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getByReceiptNumber(receiptNumber: string, viewer?: CurrentUserPayload) {
    const currentReference = /^IMP-(?:\d{4}-)?[A-F0-9]{32}$/.test(receiptNumber);
    if (!viewer && !currentReference) throw new NotFoundException('Contribution request not found');
    const managed = viewer && ['ADMIN', 'SUPER_ADMIN'].includes(viewer.role);
    const donation = await this.prisma.donation.findUnique({
      where: {
        receiptNumber,
        ...(viewer && !managed ? {
          OR: [
            { donorId: viewer.userId },
            ...(viewer.role === 'NGO_ADMIN' ? [{
              ngo: { members: { some: { userId: viewer.userId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } } } },
            }] : []),
          ],
        } : {}),
      },
      select: {
        id: true,
        receiptNumber: true,
        totalAmount: true,
        status: true,
        recordedById: true,
        createdAt: true,
        ngo: { select: { id: true, name: true, slug: true, logoUrl: true } },
        allocations: {
          select: {
            id: true,
            amount: true,
            project: {
              select: {
                id: true,
                title: true,
                slug: true,
                coverImageUrl: true,
                expenses: {
                  where: { status: 'VERIFIED', project: publicProject },
                  select: {
                    id: true,
                    amount: true,
                    description: true,
                    expenseDate: true,
                    vendorName: true,
                    fundingCategory: { select: { id: true, name: true } },
                    evidence: { where: { verificationStatus: 'VERIFIED' }, select: { id: true, fileUrl: true, fileType: true, title: true } },
                  },
                  orderBy: { expenseDate: 'desc' },
                  take: 20,
                },
                updates: { where: { project: publicProject }, select: { id: true, title: true, content: true, mediaUrls: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 15 },
                milestones: { where: { project: publicProject }, select: { id: true, title: true, status: true, completedAt: true }, orderBy: { createdAt: 'asc' }, take: 30 },
              },
            },
            fundingCategory: { select: { id: true, name: true, unitLabel: true } },
          },
        },
        events: {
          select: { id: true, eventType: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!donation) {
      throw new NotFoundException(`Donation with tracking / receipt number '${receiptNumber}' not found`);
    }

    const { recordedById, ...details } = donation;
    const requiresReview = details.status === DonationStatus.SUCCESS && recordedById === null;
    return {
      ...details,
      requiresReview,
      allocations: donation.allocations.map((allocation) => ({
        ...allocation,
        project: { ...allocation.project, expenses: donation.status === DonationStatus.SUCCESS && !requiresReview ? allocation.project.expenses : [] },
      })),
    };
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
    page = Math.max(1, Math.min(10000, page || 1));
    limit = Math.max(1, Math.min(100, limit || 20));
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
