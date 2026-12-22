import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { BillingModule } from './billing/billing.module';
import { BrandsModule } from './brands/brands.module';
import { ContentsModule } from './contents/contents.module';
import { MediaModule } from './media/media.module';
import { PrismaModule } from './prisma.module';
import { ReviewModule } from './review/review.module';

@Module({
  imports: [
    // 300 requêtes par minute et par adresse ; les routes sensibles ont leur propre limite
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    PrismaModule,
    AuthModule,
    BrandsModule,
    MediaModule,
    ContentsModule,
    ReviewModule,
    BillingModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
