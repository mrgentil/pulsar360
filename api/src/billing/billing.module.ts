import { Module } from '@nestjs/common';
import { MailerModule } from '../mailer/mailer.module';
import { AdminPaymentsController, AdminSubscribersController, BillingController } from './billing.controller';
import { BillingService } from './billing.service';

@Module({ imports: [MailerModule], controllers: [BillingController, AdminPaymentsController, AdminSubscribersController], providers: [BillingService] })
export class BillingModule {}
