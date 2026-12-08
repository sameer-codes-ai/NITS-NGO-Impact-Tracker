import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req, ParseEnumPipe } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateProjectDto, EditProjectDto } from './dto/create-project.dto';
import { UserRole, ProjectStatus } from '@prisma/client';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(
    @Query('causeSlug') causeSlug?: string,
    @Query('ngoSlug') ngoSlug?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.projectsService.findAll({
      causeSlug,
      ngoSlug,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findMine(@Req() req: any) {
    return this.projectsService.findManagedProjects(req.user.userId, req.user.role);
  }

  @Get('pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  pending() {
    return this.projectsService.findPending();
  }

  @Get('mine/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  managed(@Req() req: any, @Param('id') id: string) {
    return this.projectsService.findManagedProject(id, req.user.userId, req.user.role);
  }

  @Patch('mine/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  edit(@Req() req: any, @Param('id') id: string, @Body() dto: EditProjectDto) {
    return this.projectsService.edit(id, req.user.userId, req.user.role, dto);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.projectsService.findBySlug(slug);
  }

  @Get('saved/mine')
  @UseGuards(JwtAuthGuard)
  saved(@Req() req: any) {
    return this.projectsService.savedProjects(req.user.userId);
  }

  @Post(':id/save')
  @UseGuards(JwtAuthGuard)
  save(@Req() req: any, @Param('id') id: string) {
    return this.projectsService.setSaved(req.user.userId, id, true);
  }

  @Delete(':id/save')
  @UseGuards(JwtAuthGuard)
  unsave(@Req() req: any, @Param('id') id: string) {
    return this.projectsService.setSaved(req.user.userId, id, false);
  }

  @Get(':idOrSlug/transparency')
  getTransparencyData(@Param('idOrSlug') idOrSlug: string) {
    return this.projectsService.getTransparencyData(idOrSlug);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Req() req: any, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(req.user.userId, dto, req.user.role);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Body('status', new ParseEnumPipe(ProjectStatus)) status: ProjectStatus,
    @Req() req: any,
  ) {
    return this.projectsService.updateStatus(id, status, req.user.userId);
  }
}
