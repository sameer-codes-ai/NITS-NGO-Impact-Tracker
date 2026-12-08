import { Controller, Get, Post, Patch, Body, Param, UseGuards, Req, Header, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExpensesService } from './expenses.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateExpenseDto, ResubmitExpenseDto, ReviewExpenseDto } from './dto/create-expense.dto';
import { UserRole } from '@prisma/client';
import { EvidenceStorageService, MAX_EVIDENCE_BYTES, type EvidenceFile } from './evidence-storage.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService, private readonly storage: EvidenceStorageService) {}

  @Get('evidence/config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  async evidenceConfig() {
    return { uploadsAvailable: await this.storage.uploadsAvailable() };
  }

  @Get('evidence/:id/public')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async downloadPublic(@Param('id') id: string) {
    const reference = await this.expensesService.findEvidenceReference(id);
    return this.storage.download(reference);
  }

  @Get('evidence/:id/managed')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  async downloadManaged(@Param('id') id: string, @Req() req: any) {
    const reference = await this.expensesService.findEvidenceReference(id, req.user);
    return this.storage.download(reference);
  }

  @Post(':id/evidence-file')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EVIDENCE_BYTES, files: 1, fields: 0 } }))
  async uploadEvidence(@Param('id') id: string, @Req() req: any, @UploadedFile() file?: EvidenceFile) {
    await this.expensesService.assertCanAttachEvidence(id, req.user.userId, req.user.role);
    const saved = await this.storage.upload(id, file);
    return this.expensesService.resubmit(id, req.user.userId, req.user.role, {
      evidence: [{ fileUrl: saved.url, fileType: saved.fileType, title: 'Uploaded evidence' }],
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Req() req: any, @Body() dto: CreateExpenseDto) {
    return this.expensesService.create(req.user.userId, dto, req.user.role);
  }

  @Get('project/:projectId')
  findByProject(@Param('projectId') projectId: string) {
    return this.expensesService.findByProject(projectId);
  }

  @Get('pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findAllPending() {
    return this.expensesService.findAllPending();
  }

  @Patch(':id/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  verifyExpense(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: ReviewExpenseDto,
  ) {
    return this.expensesService.verifyExpense(id, req.user.userId, dto);
  }

  @Patch(':id/resubmit')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  resubmit(@Param('id') id: string, @Req() req: any, @Body() dto: ResubmitExpenseDto) {
    return this.expensesService.resubmit(id, req.user.userId, req.user.role, dto);
  }
}
