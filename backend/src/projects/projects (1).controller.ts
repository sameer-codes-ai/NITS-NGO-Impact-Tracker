import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectStatus, UserRole } from '@prisma/client';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(
    @Query('causeSlug') causeSlug?: string,
    @Query('ngoSlug') ngoSlug?: string,
    @Query('status') status?: ProjectStatus,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.projectsService.findAll({
      causeSlug,
      ngoSlug,
      status,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.projectsService.findBySlug(slug);
  }

  @Get(':idOrSlug/transparency')
  getTransparencyData(@Param('idOrSlug') idOrSlug: string) {
    return this.projectsService.getTransparencyData(idOrSlug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Req() req: any, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(req.user.userId, dto);
  }
}
