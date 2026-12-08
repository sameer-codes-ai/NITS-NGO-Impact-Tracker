import { Controller, Get, Post, Patch, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseStatus, UserRole } from '@prisma/client';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  create(@Req() req: any, @Body() dto: CreateExpenseDto) {
    return this.expensesService.create(req.user.userId, dto);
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
    @Body('status') status: ExpenseStatus,
  ) {
    return this.expensesService.verifyExpense(id, req.user.userId, status);
  }
}
