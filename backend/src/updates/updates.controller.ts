import { Controller, Get, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { UpdatesService } from './updates.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { UserRole } from '@prisma/client';
import { CreateUpdateDto } from './dto/create-update.dto';

@Controller('updates')
export class UpdatesController {
  constructor(private readonly updatesService: UpdatesService) {}

  @Get('project/:projectId')
  findByProject(@Param('projectId') projectId: string) {
    return this.updatesService.findByProject(projectId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(
    @Req() req: any,
    @Body() dto: CreateUpdateDto,
  ) {
    return this.updatesService.create(req.user, dto);
  }
}
