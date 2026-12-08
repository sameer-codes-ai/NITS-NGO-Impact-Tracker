import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateNgoDto } from './dto/create-ngo.dto';
import { NGOVerificationStatus, NGOMemberRole, UserRole } from '@prisma/client';
import { publicNgo, publicNgoFields } from '../common/public-visibility';

@Injectable()
export class NgosService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll() {
    return this.prisma.nGO.findMany({
      where: publicNgo,
      select: {
        ...publicNgoFields,
        _count: {
          select: { projects: { where: { status: 'ACTIVE' } }, donations: { where: { status: 'SUCCESS' } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findPending() {
    return this.prisma.nGO.findMany({
      where: { verificationStatus: NGOVerificationStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async findBySlug(slug: string) {
    const ngo = await this.prisma.nGO.findUnique({
      where: { slug, ...publicNgo },
      select: {
        ...publicNgoFields,
        projects: {
          where: { status: 'ACTIVE' },
          include: {
            cause: true,
            fundingCategories: true,
          },
        },
      },
    });

    if (!ngo) throw new NotFoundException(`NGO '${slug}' not found`);
    return ngo;
  }

  async findMine(userId: string, role: UserRole) {
    if (role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN) {
      return this.prisma.nGO.findMany({ orderBy: { createdAt: 'desc' } });
    }
    return this.prisma.nGO.findMany({
      where: { members: { some: { userId, role: { in: [NGOMemberRole.OWNER, NGOMemberRole.ADMIN] } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async register(userId: string, dto: CreateNgoDto) {
    const existing = await this.prisma.nGO.findFirst({
      where: {
        OR: [
          { slug: dto.slug },
          { registrationNumber: dto.registrationNumber },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('NGO with this slug or registration number already exists');
    }

    const ngo = await this.prisma.$transaction(async (tx) => {
      const createdNgo = await tx.nGO.create({
        data: {
          name: dto.name,
          slug: dto.slug,
          description: dto.description,
          registrationNumber: dto.registrationNumber,
          email: dto.email,
          phone: dto.phone,
          website: dto.website,
          address: dto.address,
          logoUrl: dto.logoUrl,
          bannerUrl: dto.bannerUrl,
          verificationStatus: NGOVerificationStatus.PENDING,
          verificationDocuments: dto.verificationDocuments || [],
        },
      });

      // Create owner membership
      await tx.nGOMember.create({
        data: {
          userId,
          ngoId: createdNgo.id,
          role: NGOMemberRole.OWNER,
        },
      });

      // Upgrade user role to NGO_ADMIN if currently DONOR
      await tx.user.updateMany({
        where: { id: userId, role: UserRole.DONOR },
        data: { role: UserRole.NGO_ADMIN },
      });

      await this.auditService.log({
        actorId: userId, entityType: 'NGO', entityId: createdNgo.id, action: 'REGISTER_NGO',
        newValue: { name: createdNgo.name, registrationNumber: createdNgo.registrationNumber },
      }, tx);
      return createdNgo;
    });

    return ngo;
  }

  async verifyNGO(ngoId: string, adminId: string, status: NGOVerificationStatus) {
    if (status === NGOVerificationStatus.PENDING) throw new BadRequestException('Choose a review outcome');
    return this.prisma.$transaction(async (tx) => {
      const ngo = await tx.nGO.findUnique({ where: { id: ngoId } });
      if (!ngo) throw new NotFoundException('NGO not found');
      if (ngo.verificationStatus === status) return ngo;
      if (status === NGOVerificationStatus.VERIFIED && !ngo.verificationDocuments.some((url) => /^https:\/\//i.test(url))) {
        throw new BadRequestException('A verification document is required before approval');
      }
      const updated = await tx.nGO.update({
        where: { id: ngoId, verificationStatus: ngo.verificationStatus },
        data: { verificationStatus: status },
      });
      await this.auditService.log({
        actorId: adminId,
        entityType: 'NGO',
        entityId: ngoId,
        action: `NGO_${status}`,
        oldValue: { status: ngo.verificationStatus },
        newValue: { status },
      }, tx);
      return updated;
    });
  }
}
