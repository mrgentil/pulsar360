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
const client_1 = require("@prisma/client");
const argon2 = __importStar(require("argon2"));
const prisma = new client_1.PrismaClient();
async function main() {
    if (process.env.NODE_ENV === 'production')
        throw new Error('Données de démo refusées en production');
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
//# sourceMappingURL=seed.js.map