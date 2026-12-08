import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, ValidateNested, IsEnum, Min, Max, IsUrl, IsDateString, IsIn, MaxLength, ArrayMaxSize, ArrayMinSize, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { EvidenceType } from '@prisma/client';

export class CreateEvidenceInputDto {
  @IsNotEmpty()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  fileUrl: string;

  @IsNotEmpty()
  @IsEnum(EvidenceType)
  fileType: EvidenceType;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateExpenseDto {
  @IsNotEmpty()
  @IsString()
  projectId: string;

  @IsNotEmpty()
  @IsString()
  fundingCategoryId: string;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(9999999999.99)
  amount: number;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsDateString()
  expenseDate: string;

  @IsOptional()
  @IsString()
  vendorName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CreateEvidenceInputDto)
  evidence?: CreateEvidenceInputDto[];
}

export class ReviewExpenseDto {
  @IsIn(['VERIFIED', 'REJECTED'])
  status: 'VERIFIED' | 'REJECTED';

  @ValidateIf((dto) => dto.status === 'REJECTED')
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason?: string;
}

export class ResubmitExpenseDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CreateEvidenceInputDto)
  evidence: CreateEvidenceInputDto[];
}
