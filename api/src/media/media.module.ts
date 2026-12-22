import { Module } from '@nestjs/common';
import { BrandsModule } from '../brands/brands.module';
import { IdentityController } from './identity.controller';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({ imports: [BrandsModule], controllers: [MediaController, IdentityController], providers: [MediaService] })
export class MediaModule {}
