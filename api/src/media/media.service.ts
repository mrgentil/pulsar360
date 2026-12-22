import { BadRequestException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { MediaKind, Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { basename, join, resolve } from 'path';
import { BrandsService } from '../brands/brands.service';
import { CAN_WRITE, requireRole } from '../brands/roles';
import { PrismaService } from '../prisma.service';

/** Dossier local. À remplacer par un stockage objet (S3, R2) avant d'avoir plusieurs serveurs. */
export const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR || join(process.cwd(), 'uploads'));
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Type lu dans le contenu du fichier : le nom et le type annoncés peuvent mentir. */
function imageType(data: Buffer): { ext: string; mime: string } | null {
  if (data.length < 12) return null;
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { ext: 'jpg', mime: 'image/jpeg' };
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: 'png', mime: 'image/png' };
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP')
    return { ext: 'webp', mime: 'image/webp' };
  return null;
}

export type UserImage = 'avatarUrl' | 'organizationLogoUrl';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private prisma: PrismaService,
    private brands: BrandsService,
  ) {}

  /** Vérifie et range une image. Renvoie son adresse publique relative (/media/…). */
  private async store(data?: Buffer) {
    const type = data && imageType(data);
    if (!data || !type) throw new BadRequestException('Image JPG, PNG ou WebP attendue');
    const file = `${randomUUID()}.${type.ext}`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(join(UPLOAD_DIR, file), data, { flag: 'wx' });
    return { url: `/media/${file}`, mime: type.mime, size: data.length };
  }

  /** Efface un ancien logo ou une ancienne photo rangés chez nous. Les adresses externes sont ignorées. */
  private async discard(url: string | null | undefined) {
    if (!url?.startsWith('/media/')) return;
    await unlink(join(UPLOAD_DIR, basename(url))).catch((e) => this.logger.warn(`Image non effacée ${url} : ${e}`));
  }

  async addImage(userId: string, brandId: string, data?: Buffer) {
    const member = await this.brands.assertMember(userId, brandId);
    requireRole(member.role, CAN_WRITE, 'ajouter une image');
    const { url, mime, size } = await this.store(data);
    return this.prisma.media.create({
      data: { brandId, url, kind: MediaKind.IMAGE, mimeType: mime, size },
      select: { id: true, url: true },
    });
  }

  private async assertBrandAdmin(userId: string, brandId: string) {
    const member = await this.brands.assertMember(userId, brandId);
    if (member.role !== Role.OWNER && member.role !== Role.ADMIN) {
      throw new ForbiddenException('Seuls le propriétaire et les administrateurs changent le logo');
    }
  }

  async setBrandLogo(userId: string, brandId: string, data?: Buffer) {
    await this.assertBrandAdmin(userId, brandId);
    const { url } = await this.store(data);
    const before = await this.prisma.brand.findUnique({ where: { id: brandId }, select: { logoUrl: true } });
    await this.prisma.brand.update({ where: { id: brandId }, data: { logoUrl: url } });
    await this.discard(before?.logoUrl);
    return { logoUrl: url };
  }

  async clearBrandLogo(userId: string, brandId: string) {
    await this.assertBrandAdmin(userId, brandId);
    const before = await this.prisma.brand.findUnique({ where: { id: brandId }, select: { logoUrl: true } });
    await this.prisma.brand.update({ where: { id: brandId }, data: { logoUrl: null } });
    await this.discard(before?.logoUrl);
    return { logoUrl: null };
  }

  async setUserImage(userId: string, field: UserImage, data?: Buffer) {
    const { url } = await this.store(data);
    const before = await this.prisma.user.findUnique({ where: { id: userId }, select: { [field]: true } });
    await this.prisma.user.update({ where: { id: userId }, data: { [field]: url } });
    await this.discard((before as Record<string, string | null> | null)?.[field]);
    return { [field]: url };
  }

  async clearUserImage(userId: string, field: UserImage) {
    const before = await this.prisma.user.findUnique({ where: { id: userId }, select: { [field]: true } });
    await this.prisma.user.update({ where: { id: userId }, data: { [field]: null } });
    await this.discard((before as Record<string, string | null> | null)?.[field]);
    return { [field]: null };
  }
}
