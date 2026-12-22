import { ExecutionContext, Injectable, mixin, Type } from '@nestjs/common';
import { AuthGuard, IAuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { AuthService } from './auth.service';

/**
 * Au départ vers Google ou Facebook, emporte le choix fait sur la page d'inscription
 * (type de compte, nom) dans le paramètre state, signé et valable 15 minutes.
 */
export function OAuthGuard(provider: 'google' | 'facebook'): Type<IAuthGuard> {
  @Injectable()
  class Guard extends AuthGuard(provider) {
    constructor(private readonly auth: AuthService) {
      super();
    }

    getAuthenticateOptions(context: ExecutionContext) {
      const req = context.switchToHttp().getRequest<Request>();
      if (req.path.endsWith('/callback')) return {};
      const state = this.auth.signIntent(req.query as Record<string, unknown>);
      return state ? { state } : {};
    }
  }
  return mixin(Guard);
}
