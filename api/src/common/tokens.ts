import { createHash, randomBytes } from 'crypto';

/** Jeton envoyé dans un lien : seul son hachage est gardé en base. */
export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
