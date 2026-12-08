import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req, Header } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { JwtAuthGuard, RolesGuard, Roles } from '../common';
import { CheckoutBatchDto, CreateDonationDto, ReviewDonationDto } from './dto/create-donation.dto';
import { UserRole } from '@prisma/client';

@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  // Checkout records an intent. Settlement is a separate, privileged operation.
  @Post('checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DONOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createDonation(@Body() dto: CreateDonationDto, @Req() req: any) {
    return this.donationsService.recordCheckout(req.user.userId, dto);
  }

  @Post('checkout/batch')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DONOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  checkoutBatch(@Req() req: any, @Body() dto: CheckoutBatchDto) {
    return this.donationsService.recordCheckoutBatch(req.user.userId, dto);
  }

  @Get('pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  pending() {
    return this.donationsService.getPendingDonations();
  }

  @Get('managed')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.NGO_ADMIN, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  managed(@Req() req: any) {
    return this.donationsService.getManagedDonations(req.user.userId, req.user.role);
  }

  @Patch(':id/settlement')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  review(@Req() req: any, @Param('id') id: string, @Body() dto: ReviewDonationDto) {
    return this.donationsService.reviewDonation(id, req.user.userId, dto);
  }

  // Admin portal endpoint to manually log cash/bank transactions
  @Post('manual')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  recordManualDonation(@Req() req: any, @Body() dto: CreateDonationDto) {
    return this.donationsService.recordManualDonation(req.user.userId, dto);
  }

  // Public transparent tracking lookup
  @Get('track/:receiptNumber')
  @Header('Cache-Control', 'private, no-store')
  getByReceiptNumber(@Param('receiptNumber') receiptNumber: string) {
    return this.donationsService.getByReceiptNumber(receiptNumber);
  }

  // Donor personal dashboard list
  @Get('my-donations')
  @UseGuards(JwtAuthGuard)
  getMyDonations(@Req() req: any) {
    return this.donationsService.getUserDonations(req.user.userId);
  }

  @Get('my-donations/:receiptNumber')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-store')
  getOwnedDonation(@Req() req: any, @Param('receiptNumber') receiptNumber: string) {
    return this.donationsService.getByReceiptNumber(receiptNumber, req.user);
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
