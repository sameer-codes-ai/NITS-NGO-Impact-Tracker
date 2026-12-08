import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, ValidateNested, Min, ArrayMinSize, ArrayMaxSize, IsDateString, IsUrl, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFundingCategoryInputDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  requiredAmount: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  unitCost?: number;

  @IsOptional()
  @IsString()
  unitLabel?: string;
}

export class CreateProjectDto {
  @IsNotEmpty()
  @IsString()
  ngoId: string;

  @IsNotEmpty()
  @IsString()
  causeId: string;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  slug: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsString()
  location: string;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  fundingGoal: number;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsString()
  targetBeneficiaries?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => CreateFundingCategoryInputDto)
  fundingCategories: CreateFundingCategoryInputDto[];
}

export class EditProjectDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(140)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  location: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  coverImageUrl?: string;
}
