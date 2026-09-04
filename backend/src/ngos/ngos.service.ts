import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateNgoDto } from './dto/create-ngo.dto';
import { NGOVerificationStatus, NGOMemberRole, UserRole } from '@prisma/client';

@Injectable()
export class NgosService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async findAll(status?: NGOVerificationStatus) {
    const where: any = {};
    if (status) {
      where.verificationStatus = status;
    } else {
      where.verificationStatus = NGOVerificationStatus.VERIFIED;
    }

    return this.prisma.nGO.findMany({
      where,
      include: {
        _count: {
          select: { projects: true, donations: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBySlug(slug: string) {
    const ngo = await this.prisma.nGO.findUnique({
      where: { slug },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, profileImageUrl: true } },
          },
        },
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
      await tx.user.update({
        where: { id: userId },
        data: { role: UserRole.NGO_ADMIN },
      });

      return createdNgo;
    });

    await this.auditService.log({
      actorId: userId,
      entityType: 'NGO',
      entityId: ngo.id,
      action: 'REGISTER_NGO',
      newValue: { name: ngo.name, registrationNumber: ngo.registrationNumber },
    });

    return ngo;
  }

  async verifyNGO(ngoId: string, adminId: string, status: NGOVerificationStatus) {
    const ngo = await this.prisma.nGO.findUnique({ where: { id: ngoId } });
    if (!ngo) throw new NotFoundException('NGO not found');

    const updated = await this.prisma.nGO.update({
      where: { id: ngoId },
      data: { verificationStatus: status },
    });

    await this.auditService.log({
      actorId: adminId,
      entityType: 'NGO',
      entityId: ngoId,
      action: status === NGOVerificationStatus.VERIFIED ? 'VERIFY_NGO' : 'REJECT_NGO',
      oldValue: { status: ngo.verificationStatus },
      newValue: { status },
    });

    return updated;
  }
}
