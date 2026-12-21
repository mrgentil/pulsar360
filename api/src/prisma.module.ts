import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Une seule connexion à la base pour toute l'application. */
@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
