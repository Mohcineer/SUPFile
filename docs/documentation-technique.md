# Documentation technique — SUPFile

## 1. Prérequis

| Composant      | Version minimale |
|----------------|------------------|
| Docker         | 24+              |
| Docker Compose | v2               |
| Node.js        | 22 (dev local)   |
| PostgreSQL     | 16 (via Docker)  |

## 2. Installation et déploiement

### 2.1 Avec Docker (recommandé)

```bash
cp .env.example .env
# Modifier .env avec des secrets forts
docker compose up --build
```

Au premier démarrage, le backend exécute automatiquement `prisma db push` pour créer les tables.

**Volumes persistants :**
- `postgres_data` : métadonnées PostgreSQL
- `./storage` : fichiers physiques des utilisateurs

### 2.2 Développement local (sans Docker)

```bash
# Terminal 1 — PostgreSQL (ou via Docker uniquement postgres)
# Terminal 2 — Backend
cd backend
cp ../.env.example .env   # adapter DATABASE_URL vers localhost
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev
```

## 3. Choix technologiques

| Couche        | Technologie        | Justification |
|---------------|-------------------|---------------|
| API           | **NestJS** (TypeScript) | Architecture modulaire, guards JWT, validation intégrée, écosystème mature |
| ORM           | **Prisma**        | Schéma typé, migrations, compatibilité PostgreSQL |
| Base de données | **PostgreSQL** | Relations complexes (dossiers imbriqués, partages), fiabilité ACID |
| Client web    | **Next.js 16** + React 19 | SSR/CSR, routing App Router, performance |
| Styles        | **Tailwind CSS 4** | UI moderne, thème clair/sombre |
| Auth          | **JWT** + **bcrypt** | Sessions stateless, hachage des mots de passe |
| OAuth2        | **Google Identity** | Provider tiers fonctionnel, vérification `idToken` côté serveur |
| Stockage      | **Système de fichiers** (`/storage`) | Conforme au cahier des charges (pas de BLOB en BDD) |
| Conteneurisation | **Docker Compose** | Déploiement en une commande, 3 services isolés |

Les fichiers ne sont **jamais** stockés en base : seuls les **pointeurs** (`path`, `size`, `mimeType`) sont enregistrés.

## 4. Architecture

```
┌─────────────┐     HTTP/REST      ┌─────────────┐     Prisma      ┌────────────┐
│  Frontend   │ ◄──────────────► │   Backend   │ ◄────────────► │ PostgreSQL │
│  Next.js    │    JWT Bearer    │   NestJS    │                │  (métadonnées)│
│  :3000      │                  │   :3001     │                └────────────┘
└─────────────┘                  └──────┬──────┘
                                        │
                                        ▼
                                 ┌─────────────┐
                                 │   /storage  │
                                 │  (volume)   │
                                 └─────────────┘
```

### Modules backend

- `auth` — inscription, login, Google OAuth, JWT
- `users` — profil, mot de passe, quota
- `folders` — arborescence, breadcrumbs
- `files` — upload, download, stream, ZIP
- `trash` — corbeille, restauration
- `shares` — liens publics, partage interne
- `dashboard` — statistiques, recherche

## 5. Schéma relationnel (BDD)

```
User (id, email, password, avatar, quotaUsed, createdAt)
  ├── Folder (id, name, parentId, userId, isDeleted, deletedAt)
  │     ├── File (id, name, path, size, mimeType, folderId, userId, isDeleted)
  │     ├── ShareLink (id, fileId?, folderId?, password?, expiresAt?)
  │     └── FolderShare (id, folderId, sharedWithUserId)  ← partage interne
  └── File (racine si folderId = null)
```

**Quota utilisateur :** 30 Go (`32212254720` octets), suivi via `User.quotaUsed`.

## 6. Diagramme de cas d'utilisation (résumé)

```mermaid
graph LR
  U[Utilisateur] --> A1[S'inscrire / Se connecter]
  U --> A2[Gérer fichiers et dossiers]
  U --> A3[Prévisualiser médias]
  U --> A4[Partager public / interne]
  U --> A5[Consulter dashboard]
  U --> A6[Rechercher et filtrer]
  V[Visiteur anonyme] --> A7[Télécharger via lien public]
```

## 7. API — Endpoints principaux

### Authentification

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/auth/register` | Non | Inscription |
| POST | `/auth/login` | Non | Connexion |
| POST | `/auth/google` | Non | OAuth2 Google (`idToken`) |
| GET | `/auth/me` | JWT | Profil courant |

### Fichiers

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/files/upload` | JWT | Upload (multipart) |
| GET | `/files/:id` | JWT | Métadonnées |
| GET | `/files/:id/download` | JWT | Téléchargement |
| GET | `/files/:id/stream` | JWT | Stream / prévisualisation |
| PATCH | `/files/:id` | JWT | Renommer / déplacer |
| DELETE | `/files/:id` | JWT | Corbeille |
| GET | `/folders/:id/zip` | JWT | Archive ZIP d'un dossier |

### Dossiers

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/folders` | JWT | Créer |
| GET | `/folders/:id/contents` | JWT | Contenu (`root` = racine) |
| GET | `/folders/:id/breadcrumbs` | JWT | Fil d'Ariane |
| PATCH | `/folders/:id` | JWT | Renommer / déplacer |
| DELETE | `/folders/:id` | JWT | Corbeille |

### Partage

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/shares/public` | JWT | Créer lien public |
| GET | `/shares/public/:id/metadata` | Non | Infos lien |
| POST | `/shares/public/:id/verify` | Non | Vérifier mot de passe |
| GET | `/shares/public/:id/download` | Non | Télécharger |
| POST | `/shares/internal` | JWT | Partager dossier à un utilisateur |
| GET | `/shares/internal` | JWT | Dossiers reçus |
| GET | `/shares/internal/:folderId/contents` | JWT | Naviguer dossier partagé |

### Dashboard & corbeille

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| GET | `/dashboard` | JWT | Stats quota + répartition |
| GET | `/dashboard/search` | JWT | Recherche (`query`, `type`, `date`) |
| GET | `/trash` | JWT | Contenu corbeille |
| POST | `/trash/restore/file/:id` | JWT | Restaurer fichier |
| POST | `/trash/restore/folder/:id` | JWT | Restaurer dossier |
| DELETE | `/trash/empty` | JWT | Vider corbeille |

## 8. Sécurité

- Mots de passe hachés avec **bcrypt** (10 rounds)
- Routes protégées par **JwtAuthGuard**
- Liens publics : mot de passe haché, date d'expiration
- Secrets uniquement via variables d'environnement (`.env`, jamais dans le code)
- Téléchargement des fichiers privés : JWT requis (header ou `?access_token=`)

## 9. Dépôt Git

Un historique de commits cohérent est requis pour le rendu. Exemple d'initialisation :

```bash
git init
git add .
git commit -m "Initial commit — structure SUPFile"
# Commits réguliers par fonctionnalité
```

Conserver le dépôt **privé** jusqu'à la date d'échéance Moodle.
