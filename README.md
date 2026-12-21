# Pulsar360

Toutes les publications de vos marques sur un seul cadran : Instagram, Facebook, WhatsApp, e-mail et SMS.

- **Front** : Next.js 15, TypeScript, Tailwind CSS 4 (à la racine)
- **API** : NestJS, Prisma, PostgreSQL (dans `api/`)

## Lancer le projet

API, dans un premier terminal (le fichier `api/.env` doit être rempli) :

```bash
cd api
npm install
npx prisma db push
npm run seed:admin   # crée le compte administrateur et affiche son mot de passe
npm run start:dev    # http://localhost:3001/api/health
```

Front, dans un second terminal :

```bash
npm install
npm run dev          # http://localhost:3000
```

`env.example` liste les variables du front. Sans `.env.local`, il cherche l'API sur `http://localhost:3001/api`.

## Vérifier avant de livrer

```bash
npm run type-check
npm run lint
npm run build
```

## Ce qui existe

| Partie | État |
|---|---|
| Comptes, connexion, mot de passe oublié | Fait |
| Marques, équipe et rôles, canaux | Fait |
| Contenus, versions par canal, images, calendrier, cadran | Fait |
| Validation par lien, sans compte pour le client | Fait |
| Publication | À la main, notée dans l'outil. L'envoi automatique reste à faire |
| Statistiques, paiement des forfaits | À faire |

## Le circuit d'un contenu

`Brouillon → À valider → Validé → Publié`

- Toute modification ramène au brouillon et annule l'accord et le lien envoyés.
- Le client répond sur `/valider/<jeton>`. Le lien dure 7 jours et seul son hachage est en base.
- Les dates sont enregistrées en temps universel et affichées à l'heure de la marque.

## Repères dans le code

- `components/Dial.tsx` : le cadran. Il reçoit les publications du jour et l'heure de la marque.
- `components/contents/` : éditeur, validation, publication, historique.
- `lib/time.ts` : conversions entre l'heure de la marque et le temps universel.
- `api/src/contents/contents.service.ts` : les règles du circuit de validation.
- `components/app/` : l'espace connecté (session, menu).
- `components/site/` : les pages publiques et la connexion.
- `app/globals.css` : les couleurs, tirées du logo.
- `lib/labels.ts` : noms des rôles, des canaux et des fuseaux.
