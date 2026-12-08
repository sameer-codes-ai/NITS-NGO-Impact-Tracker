import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { MilestonesService } from './milestones.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { MilestoneStatus, UserRole } from '@prisma/client';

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
  create(@Body() body: { projectId: string; title: string; description?: string; targetDate?: Date }) {
    return this.milestonesService.create(body);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateStatus(@Param('id') id: string, @Body('status') status: MilestoneStatus) {
    return this.milestonesService.updateStatus(id, status);
  }
}
