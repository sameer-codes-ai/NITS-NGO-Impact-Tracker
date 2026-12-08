import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { NgosService } from './ngos.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateNgoDto } from './dto/create-ngo.dto';
import { NGOVerificationStatus, UserRole } from '@prisma/client';

@Controller('ngos')
export class NgosController {
  constructor(private readonly ngosService: NgosService) {}

  @Get()
  findAll(@Query('status') status?: NGOVerificationStatus) {
    return this.ngosService.findAll(status);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.ngosService.findBySlug(slug);
  }

  @Post('register')
  @UseGuards(JwtAuthGuard)
  register(@Req() req: any, @Body() dto: CreateNgoDto) {
    return this.ngosService.register(req.user.userId, dto);
  }

  @Patch(':id/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  verifyNGO(
    @Param('id') id: string,
    @Req() req: any,
    @Body('status') status: NGOVerificationStatus,
  ) {
    return this.ngosService.verifyNGO(id, req.user.userId, status);
  }
}
