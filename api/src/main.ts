import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { UPLOAD_DIR } from './media/media.service';

function checkJwtSecret() {
  const secret = process.env.JWT_SECRET ?? '';
  if (secret.length >= 32) return;
  const message = 'JWT_SECRET doit faire au moins 32 caractères aléatoires.';
  if (!secret || process.env.NODE_ENV === 'production') throw new Error(message);
  Logger.warn(`${message} Accepté en développement, refusé en production.`, 'Bootstrap');
}

async function bootstrap() {
  checkJwtSecret();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');

  // Derrière un proxy (Nginx, Cloudflare), indiquer combien il y en a : TRUST_PROXY=1
  const proxies = Number(process.env.TRUST_PROXY ?? 0);
  if (proxies > 0) app.set('trust proxy', proxies);

  // Les images sont affichées par le site, qui est sur une autre origine
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/api/media/', index: false, dotfiles: 'deny', maxAge: '30d' });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));

  const origins = (process.env.CORS_ORIGIN || process.env.FRONT_BASE_URL || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  await app.listen(Number(process.env.PORT ?? 3001));
  Logger.log(`API en écoute : ${await app.getUrl()}/api (site autorisé : ${origins.join(', ')})`, 'Bootstrap');
}
bootstrap();
