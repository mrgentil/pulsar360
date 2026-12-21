import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthUser } from '../common/current-user';
import { PrismaService } from '../prisma.service';

type JwtPayload = { sub: string; jti: string; iat: number; exp: number };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const [user, revoked] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true, passwordChangedAt: true },
      }),
      this.prisma.revokedToken.findUnique({ where: { jti: payload.jti ?? '' }, select: { id: true } }),
    ]);

    // Compte supprimé, session fermée, ou mot de passe changé depuis
    const outdated =
      !!user?.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (!user || !payload.jti || revoked || outdated) throw new UnauthorizedException('Session expirée');

    return { id: user.id, email: user.email, name: user.name, jti: payload.jti, exp: payload.exp };
  }
}
