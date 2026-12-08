import { Injectable, UnauthorizedException, ConflictException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { assertNoDemoCredentials } from './demo-credentials';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'production') await assertNoDemoCredentials(this.prisma);
  }

  async register(dto: RegisterDto) {
    if (bcrypt.truncates(dto.password)) {
      throw new BadRequestException('Password must fit within 72 UTF-8 bytes');
    }
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        phone: dto.phone || null,
        role: UserRole.DONOR, // Default role is always DONOR
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImageUrl: true,
        createdAt: true,
      },
    });

    await this.auditService.log({
      actorId: user.id,
      entityType: 'User',
      entityId: user.id,
      action: 'USER_REGISTERED',
      newValue: { email: user.email, name: user.name, role: user.role },
    });

    const token = this.generateToken(user.id, user.email, user.role);

    return {
      user,
      token,
      message: 'Registration successful',
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        ngoMemberships: {
          include: {
            ngo: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = this.generateToken(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        profileImageUrl: user.profileImageUrl,
        ngoMemberships: user.ngoMemberships,
      },
      token,
      message: 'Login successful',
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImageUrl: true,
        createdAt: true,
        ngoMemberships: {
          include: {
            ngo: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Enter your name');
    await this.prisma.user.update({
      where: { id: userId },
      data: { name, ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}) },
    });
    return this.getProfile(userId);
  }

  private generateToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    return this.jwtService.sign(payload);
  }
}
