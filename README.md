# SUPFile — Plateforme de stockage cloud

Application web de stockage, partage et gestion de fichiers (concurrent type Dropbox / Google Drive), développée dans le cadre du projet SUPFile.

## Démarrage rapide

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommandé)
- Node.js 22+ (développement local optionnel)
- Compte [Google Cloud Console](https://console.cloud.google.com/) pour OAuth2 (optionnel mais recommandé)

### Installation

```bash
# 1. Cloner le dépôt et se placer à la racine
cd supfile

# 2. Créer le fichier de configuration
cp .env.example .env
# Éditez .env : mots de passe, JWT_SECRET, GOOGLE_CLIENT_ID

# 3. Lancer l'application
docker compose up --build
```

| Service    | URL                        |
|-----------|----------------------------|
| Frontend  | http://localhost:3000      |
| API       | http://localhost:3001      |
| PostgreSQL| localhost:5432           |

### Configuration Google OAuth2

1. Créez un projet sur [Google Cloud Console](https://console.cloud.google.com/)
2. Activez l'API « Google Identity »
3. Créez des identifiants OAuth 2.0 (type **Application Web**)
4. Ajoutez `http://localhost:3000` aux origines JavaScript autorisées
5. Copiez le **Client ID** dans `.env` :
   - `GOOGLE_CLIENT_ID=...`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID=...` (même valeur)

## Structure du projet

```
supfile/
├── backend/          # API NestJS + Prisma
├── frontend/         # Client Next.js (React)
├── storage/          # Fichiers physiques (volume Docker)
├── docs/             # Documentation technique & manuel utilisateur
├── docker-compose.yml
└── .env.example
```

## Documentation

- [Documentation technique](docs/documentation-technique.md)
- [Manuel utilisateur](docs/manuel-utilisateur.md)

## Fonctionnalités principales

- Inscription / connexion (email + JWT, OAuth2 Google)
- Gestionnaire de fichiers (dossiers, upload, corbeille, ZIP)
- Prévisualisation (images, PDF, texte, audio/vidéo)
- Partage public (mot de passe, expiration) et partage interne
- Tableau de bord (quota 30 Go, répartition, fichiers récents)
- Recherche et filtres (type, date)
- Thème clair / sombre

## Sécurité

**Ne commitez jamais** le fichier `.env`. Tous les secrets (JWT, BDD, OAuth) doivent rester dans les variables d'environnement.

## Rendu du projet

Le rendu final doit inclure une archive ZIP contenant le code, la documentation et l'historique Git. Le dépôt doit rester **privé** jusqu'à la date limite indiquée sur Moodle.
