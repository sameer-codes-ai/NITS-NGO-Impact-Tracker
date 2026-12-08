import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { publicProject } from '../common/public-visibility';

@Injectable()
export class CausesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.cause.findMany({
      include: {
        _count: {
          select: { projects: { where: { ...publicProject, status: 'ACTIVE' } } },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const cause = await this.prisma.cause.findUnique({
      where: { slug },
      include: {
        projects: {
          where: { ...publicProject, status: 'ACTIVE' },
          include: {
            ngo: { select: { id: true, name: true, slug: true, logoUrl: true, verificationStatus: true } },
            fundingCategories: true,
          },
        },
      },
    });
    if (!cause) throw new NotFoundException(`Cause '${slug}' not found`);
    return cause;
  }

  async create(data: { name: string; slug: string; description?: string; icon?: string }) {
    const existing = await this.prisma.cause.findFirst({
      where: { OR: [{ name: data.name }, { slug: data.slug }] },
    });
    if (existing) throw new ConflictException('Cause with this name or slug already exists');
    return this.prisma.cause.create({ data });
  }
}
