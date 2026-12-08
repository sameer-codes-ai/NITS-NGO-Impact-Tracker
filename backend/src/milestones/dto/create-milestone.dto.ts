import { IsNotEmpty, IsString, IsOptional, IsDateString, MaxLength } from 'class-validator';

export class CreateMilestoneDto {
  @IsNotEmpty()
  @IsString()
  projectId: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsDateString()
  targetDate?: Date;
}
