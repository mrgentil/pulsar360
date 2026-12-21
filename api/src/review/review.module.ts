import { Module } from '@nestjs/common';
import { ContentsModule } from '../contents/contents.module';
import { MailerModule } from '../mailer/mailer.module';
import { ReviewController } from './review.controller';
import { ReviewService } from './review.service';

@Module({ imports: [ContentsModule, MailerModule], controllers: [ReviewController], providers: [ReviewService] })
export class ReviewModule {}
