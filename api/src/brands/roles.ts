import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';

export const CAN_WRITE: Role[] = [Role.OWNER, Role.ADMIN, Role.EDITOR];
export const CAN_APPROVE: Role[] = [Role.OWNER, Role.ADMIN];

export function requireRole(role: Role, allowed: Role[], action: string) {
  if (!allowed.includes(role)) throw new ForbiddenException(`Votre rôle ne permet pas de ${action}`);
}
