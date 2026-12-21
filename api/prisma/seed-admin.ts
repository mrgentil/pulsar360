// Crée (ou réinitialise) le compte super admin de la plateforme.
// Usage : npm run seed:admin
//         npx tsx prisma/seed-admin.ts mon@email.com MonMotDePasse1
import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || 'admin@pulsar360.test')
    .trim()
    .toLowerCase();
  const provided = process.argv[3] || process.env.ADMIN_PASSWORD;
  // Sans mot de passe fourni, on en génère un : rien n'est écrit en dur dans le dépôt.
  const password = provided || `${randomBytes(9).toString('base64url')}Aa1`;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`E-mail invalide : ${email}`);
  }
  // Mêmes règles que l'inscription
  if (password.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password)) {
    throw new Error('Mot de passe : 8 caractères minimum, avec majuscule, minuscule et chiffre.');
  }

  // Même hachage que AuthService, sinon la connexion échoue
  const hash = await argon2.hash(password, { type: argon2.argon2id });
  const data = { password: hash, role: Role.OWNER, isEmailVerified: true };

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  await prisma.user.upsert({
    where: { email },
    update: data,
    create: { email, name: 'Super Admin', ...data },
  });

  console.log(existing ? 'Compte existant mis à jour (mot de passe remplacé).' : 'Super admin créé.');
  console.log(`  E-mail       : ${email}`);
  console.log(`  Mot de passe : ${provided ? '(celui que vous avez fourni)' : password}`);
}

main()
  .catch((e) => {
    console.error('Échec :', e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
