import { IsEnum, IsNotEmpty } from 'class-validator';
import { MilestoneStatus } from '@prisma/client';

export class UpdateMilestoneStatusDto {
  @IsNotEmpty()
  @IsEnum(MilestoneStatus)
  status: MilestoneStatus;
}
