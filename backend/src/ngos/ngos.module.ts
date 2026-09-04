import { Module } from '@nestjs/common';
import { NgosService } from './ngos.service';
import { NgosController } from './ngos.controller';

@Module({
  controllers: [NgosController],
  providers: [NgosService],
  exports: [NgosService],
})
export class NgosModule {}
