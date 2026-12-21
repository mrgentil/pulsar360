"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const argon2 = __importStar(require("argon2"));
const crypto_1 = require("crypto");
const prisma = new client_1.PrismaClient();
async function main() {
    const email = (process.argv[2] || process.env.ADMIN_EMAIL || 'admin@pulsar360.test')
        .trim()
        .toLowerCase();
    const provided = process.argv[3] || process.env.ADMIN_PASSWORD;
    const password = provided || `${(0, crypto_1.randomBytes)(9).toString('base64url')}Aa1`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error(`E-mail invalide : ${email}`);
    }
    if (password.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password)) {
        throw new Error('Mot de passe : 8 caractères minimum, avec majuscule, minuscule et chiffre.');
    }
    const hash = await argon2.hash(password, { type: argon2.argon2id });
    const data = { password: hash, role: client_1.Role.OWNER, isEmailVerified: true };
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
//# sourceMappingURL=seed-admin.js.map