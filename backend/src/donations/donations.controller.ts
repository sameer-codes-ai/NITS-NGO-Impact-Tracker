import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UserRole } from '@prisma/client';

@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  // Public checkout submission (Donor gives intent or simulated cash donation)
  @Post('checkout')
  createDonation(@Body() dto: CreateDonationDto, @Req() req: any) {
    const recordedById = req.user?.userId || null;
    return this.donationsService.recordDonation(recordedById, dto);
  }

  // Admin portal endpoint to manually log cash/bank transactions
  @Post('manual')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.NGO_ADMIN)
  recordManualDonation(@Req() req: any, @Body() dto: CreateDonationDto) {
    return this.donationsService.recordDonation(req.user.userId, dto);
  }

  // Public transparent tracking lookup
  @Get('track/:receiptNumber')
  getByReceiptNumber(@Param('receiptNumber') receiptNumber: string) {
    return this.donationsService.getByReceiptNumber(receiptNumber);
  }

  // Donor personal dashboard list
  @Get('my-donations')
  @UseGuards(JwtAuthGuard)
  getMyDonations(@Req() req: any) {
    return this.donationsService.getUserDonations(req.user.userId);
  }

  // Admin all donations audit list
  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getAllDonations(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.donationsService.getAllDonations(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }
}
