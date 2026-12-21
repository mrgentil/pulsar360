import { Module } from '@nestjs/common';
import { BrandsModule } from '../brands/brands.module';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({ imports: [BrandsModule], controllers: [MediaController], providers: [MediaService] })
export class MediaModule {}
