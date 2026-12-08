import { Module } from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { ExpensesController } from './expenses.controller';
import { EvidenceStorageService } from './evidence-storage.service';

@Module({
  controllers: [ExpensesController],
  providers: [ExpensesService, EvidenceStorageService],
  exports: [ExpensesService],
})
export class ExpensesModule {}
