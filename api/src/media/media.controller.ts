import { Controller, Param, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user';
import { MAX_IMAGE_BYTES, MediaService } from './media.service';

@Controller('brands/:brandId/media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private media: MediaService) {}

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0 } }))
  add(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @UploadedFile() file?: { buffer: Buffer }) {
    return this.media.addImage(user.id, brandId, file?.buffer);
  }
}
