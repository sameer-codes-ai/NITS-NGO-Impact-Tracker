import { IsNotEmpty, IsString, IsNumber, IsOptional, IsBoolean, IsArray, ValidateNested, IsEnum, Min, Max, ArrayMinSize, ArrayMaxSize, IsUUID, MaxLength, IsEmail, IsIn, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

export class AllocationItemDto {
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
}

export class CreateDonationDto {
  @IsNotEmpty()
  @IsString()
  ngoId: string;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(9999999999.99)
  totalAmount: number;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod = PaymentMethod.CASH;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  paymentRef?: string;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean = false;

  @IsOptional()
  @IsString()
  donorName?: string;

  @IsOptional()
  @IsEmail()
  donorEmail?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => AllocationItemDto)
  allocations: AllocationItemDto[];
}

export class CheckoutBatchDto {
  @IsUUID('4')
  requestId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateDonationDto)
  donations: CreateDonationDto[];
}

export class ReviewDonationDto {
  @IsIn(['SUCCESS', 'FAILED', 'REFUNDED'])
  status: 'SUCCESS' | 'FAILED' | 'REFUNDED';

  @IsOptional()
  @IsString()
  @MaxLength(128)
  paymentRef?: string;

  @ValidateIf((dto) => dto.status === 'SUCCESS')
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(9999999999.99)
  receivedAmount?: number;
}
