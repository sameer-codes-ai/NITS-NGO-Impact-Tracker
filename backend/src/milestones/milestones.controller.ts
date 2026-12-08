import { Controller, Get, Post, Patch, Body, Param, UseGuards, Req } from '@nestjs/common';
import { MilestonesService } from './milestones.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { UserRole } from '@prisma/client';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneStatusDto } from './dto/update-milestone-status.dto';

@Controller('milestones')
export class MilestonesController {
  constructor(private readonly milestonesService: MilestonesService) {}

  @Get('project/:projectId')
  findByProject(@Param('projectId') projectId: string) {
    return this.milestonesService.findByProject(projectId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Req() req: any, @Body() dto: CreateMilestoneDto) {
    return this.milestonesService.create(req.user, dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateStatus(@Param('id') id: string, @Req() req: any, @Body() dto: UpdateMilestoneStatusDto) {
    return this.milestonesService.updateStatus(id, req.user, dto.status);
  }
}
