import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtRolesGuard } from '../auth/jwt-roles.guard';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, type AuthUser } from '../common/current-user';
import { DeclarePaymentDto, RejectPaymentDto } from './billing.dto';
import { BillingService } from './billing.service';

@Controller('billing')
export class BillingController {
  constructor(private billing: BillingService) {}

  /** Public : sert aussi la page Tarifs */
  @Get('plans')
  plans() {
    return this.billing.catalog();
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.billing.mine(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('payments')
  declare(@CurrentUser() user: AuthUser, @Body() dto: DeclarePaymentDto) {
    return this.billing.declare(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @Delete('payments/:id')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.billing.cancel(user.id, id);
  }
}

/** Réservé à l'administrateur de la plateforme (rôle OWNER du compte). */
@Controller('admin/payments')
@UseGuards(JwtRolesGuard)
@Roles('OWNER')
export class AdminPaymentsController {
  constructor(private billing: BillingService) {}

  @Get()
  list(@Query('status') status?: string) {
    return this.billing.list(status);
  }

  @HttpCode(200)
  @Post(':id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.billing.approve(user.id, id);
  }

  @HttpCode(200)
  @Post(':id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RejectPaymentDto) {
    return this.billing.reject(user.id, id, dto.note);
  }
}

/** Suivi des clients et de leurs abonnements, réservé à l'administrateur de la plateforme. */
@Controller('admin/subscribers')
@UseGuards(JwtRolesGuard)
@Roles('OWNER')
export class AdminSubscribersController {
  constructor(private billing: BillingService) {}

  @Get()
  list(@Query('status') status?: string, @Query('q') q?: string) {
    return this.billing.subscribers(status, q);
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.billing.subscriber(id);
  }
}
