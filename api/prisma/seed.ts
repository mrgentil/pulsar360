import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  // Mot de passe connu de tous : jamais en production
  if (process.env.NODE_ENV === 'production') throw new Error('Données de démo refusées en production');
  const password = await argon2.hash('Admin@123', { type: argon2.argon2id });

  const user = await prisma.user.upsert({
    where: { email: 'owner@pulsar360.test' },
    update: { password, isEmailVerified: true },
    create: {
      email: 'owner@pulsar360.test',
      password,
      isEmailVerified: true,
      name: 'Owner Pulsar',
    },
  });

  const brand = await prisma.brand.upsert({
    where: { slug: 'pulsar-demo' },
    update: {},
    create: {
      slug: 'pulsar-demo',
      name: 'Pulsar Demo',
      ownerId: user.id,
      locale: 'fr',
      tone: 'pro',
      ctas: ['Découvrir', 'Acheter', 'En savoir plus'],
      forbidden: ['gratuit', 'urgent'],
      members: { create: { userId: user.id, role: 'OWNER' } },
    },
  });

  console.log('✔ SEED OK', { user: user.email, brand: brand.name });
}

main()
  .catch((e) => { console.error('❌ SEED ERROR', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
