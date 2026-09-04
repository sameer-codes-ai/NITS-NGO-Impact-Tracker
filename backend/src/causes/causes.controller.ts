import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { CausesService } from './causes.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { UserRole } from '@prisma/client';

@Controller('causes')
export class CausesController {
  constructor(private readonly causesService: CausesService) {}

  @Get()
  findAll() {
    return this.causesService.findAll();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.causesService.findBySlug(slug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Body() body: { name: string; slug: string; description?: string; icon?: string }) {
    return this.causesService.create(body);
  }
}
