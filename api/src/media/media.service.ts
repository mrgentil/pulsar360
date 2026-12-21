import { BadRequestException, Injectable } from '@nestjs/common';
import { MediaKind } from '@prisma/client';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join, resolve } from 'path';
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

@Injectable()
export class MediaService {
  constructor(
    private prisma: PrismaService,
    private brands: BrandsService,
  ) {}

  async addImage(userId: string, brandId: string, data?: Buffer) {
    const member = await this.brands.assertMember(userId, brandId);
    requireRole(member.role, CAN_WRITE, 'ajouter une image');

    const type = data && imageType(data);
    if (!data || !type) throw new BadRequestException('Image JPG, PNG ou WebP attendue');

    const file = `${randomUUID()}.${type.ext}`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(join(UPLOAD_DIR, file), data, { flag: 'wx' });

    return this.prisma.media.create({
      data: { brandId, url: `/media/${file}`, kind: MediaKind.IMAGE, mimeType: type.mime, size: data.length },
      select: { id: true, url: true },
    });
  }
}
