import { Controller, Delete, HttpCode, Param, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user';
import { MAX_IMAGE_BYTES, MediaService } from './media.service';

type Upload = { buffer: Buffer } | undefined;
const oneImage = () => FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0 } });

/** Logo d'une marque, photo de la personne et logo de son agence. */
@Controller()
@UseGuards(JwtAuthGuard)
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class IdentityController {
  constructor(private media: MediaService) {}

  @Post('brands/:brandId/logo')
  @UseInterceptors(oneImage())
  setBrandLogo(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string, @UploadedFile() file: Upload) {
    return this.media.setBrandLogo(user.id, brandId, file?.buffer);
  }

  @Delete('brands/:brandId/logo')
  @HttpCode(200)
  clearBrandLogo(@CurrentUser() user: AuthUser, @Param('brandId') brandId: string) {
    return this.media.clearBrandLogo(user.id, brandId);
  }

  @Post('auth/me/avatar')
  @UseInterceptors(oneImage())
  setAvatar(@CurrentUser() user: AuthUser, @UploadedFile() file: Upload) {
    return this.media.setUserImage(user.id, 'avatarUrl', file?.buffer);
  }

  @Delete('auth/me/avatar')
  @HttpCode(200)
  clearAvatar(@CurrentUser() user: AuthUser) {
    return this.media.clearUserImage(user.id, 'avatarUrl');
  }

  @Post('auth/me/logo')
  @UseInterceptors(oneImage())
  setOrganizationLogo(@CurrentUser() user: AuthUser, @UploadedFile() file: Upload) {
    return this.media.setUserImage(user.id, 'organizationLogoUrl', file?.buffer);
  }

  @Delete('auth/me/logo')
  @HttpCode(200)
  clearOrganizationLogo(@CurrentUser() user: AuthUser) {
    return this.media.clearUserImage(user.id, 'organizationLogoUrl');
  }
}
