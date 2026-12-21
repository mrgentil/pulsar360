export enum Role {
  OWNER = "OWNER",
  ADMIN = "ADMIN",
  EDITOR = "EDITOR",
  VIEWER = "VIEWER",
}

export enum ChannelType {
  INSTAGRAM = "INSTAGRAM",
  FACEBOOK = "FACEBOOK",
  EMAIL = "EMAIL",
  WHATSAPP = "WHATSAPP",
  SMS = "SMS",
}

export interface User {
  id: string;
  name: string | null;
  email: string;
  avatarUrl?: string | null;
}

export interface Member {
  id: string;
  role: Role;
  user: User;
}

export interface Channel {
  id: string;
  type: ChannelType;
  provider: string | null;
  status: string;
}

interface BrandBase {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  locale: string;
  timezone: string;
  tone: string | null;
  ctas: string[];
  forbidden: string[];
  _count: { members: number; channels: number; contents: number; media: number };
}

/** GET /brands/me : members ne contient que votre propre rôle. */
export interface BrandSummary extends BrandBase {
  members: { role: Role }[];
}

/** GET /brands/:id */
export interface Brand extends BrandBase {
  members: Member[];
  channels: Channel[];
}

/** null efface la valeur enregistrée. Le slug ne se modifie pas après création. */
export interface UpdateBrandData {
  name?: string;
  description?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  locale?: string;
  timezone?: string;
  tone?: string | null;
  ctas?: string[];
  forbidden?: string[];
}

export interface CreateBrandData extends UpdateBrandData {
  name: string;
  slug: string;
}

export interface AddMemberData {
  email: string;
  role: Role;
}

export interface CreateChannelData {
  type: ChannelType;
  provider?: string;
}
