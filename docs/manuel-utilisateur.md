# Manuel utilisateur — SUPFile

Bienvenue sur **SUPFile**, votre espace de stockage cloud personnel (30 Go).

## 1. Créer un compte et se connecter

### Inscription classique

1. Ouvrez http://localhost:3000
2. Cliquez sur **S'inscrire**
3. Entrez votre e-mail et un mot de passe (8 caractères minimum)
4. Validez — vous êtes connecté automatiquement

### Connexion Google (OAuth2)

1. Sur l'écran de connexion, cliquez sur le bouton **Google**
2. Choisissez votre compte Google
3. Un compte SUPFile est créé automatiquement à la première connexion

### Connexion e-mail / mot de passe

Utilisez le formulaire principal avec vos identifiants enregistrés.

---

## 2. Tableau de bord

Le **Dashboard** affiche :

- Votre **quota** (espace utilisé / 30 Go)
- Un **graphique** de répartition (vidéos, images, documents, etc.)
- Les **5 derniers fichiers** importés

Cliquez sur un fichier récent pour l'ouvrir dans l'explorateur.

---

## 3. Gérer vos fichiers

### Navigation

- Onglet **Mes fichiers**
- Fil d'Ariane en haut : cliquez sur un dossier parent pour remonter
- **Mon Cloud** = racine de votre espace

### Créer un dossier

Bouton **Nouveau dossier** → saisissez le nom → Valider.

### Uploader

- **Uploader un fichier** ou glissez-déposez dans la zone en pointillés
- Une barre de progression s'affiche pendant l'envoi

### Actions sur un élément

| Action | Comment |
|--------|---------|
| Ouvrir / prévisualiser | Clic sur un fichier |
| Renommer | Menu ⋮ → Renommer |
| Déplacer | Menu ⋮ → (via renommage de dossier parent) |
| Supprimer | Menu ⋮ → Supprimer → **Corbeille** |
| Télécharger | Menu ⋮ → Télécharger |
| ZIP (dossier) | Menu ⋮ → Télécharger ZIP |

---

## 4. Prévisualisation

Sans télécharger, vous pouvez consulter :

- **Images** — affichage direct
- **PDF** — visionneuse intégrée
- **Texte** (TXT, MD, etc.)
- **Audio / Vidéo** — lecteur avec streaming

Les détails (taille, type MIME, date) sont visibles dans la fenêtre d'aperçu.

---

## 5. Corbeille

Onglet **Corbeille** :

- Fichiers et dossiers supprimés y restent jusqu'à restauration ou vidage
- **Restaurer** : remet l'élément à sa place (ou à la racine si le parent est supprimé)
- **Vider la corbeille** : suppression **définitive** et libération d'espace disque

---

## 6. Partager

### Lien public (sans compte SUPFile)

1. Sur un fichier ou dossier : **Partager** → **Lien public**
2. Optionnel : mot de passe, date d'expiration
3. Copiez le lien (`/s/xxxxxxxx`)
4. Envoyez-le : le destinataire peut télécharger sans créer de compte

Page publique : saisie du mot de passe si configuré, puis téléchargement (ZIP pour un dossier).

### Partage interne (entre utilisateurs)

1. Menu dossier → **Partager avec un utilisateur**
2. Entrez l'e-mail d'un compte SUPFile existant
3. Le dossier apparaît dans **Fichiers partagés** chez le destinataire
4. Le collaborateur peut **naviguer** en lecture seule dans l'arborescence

---

## 7. Recherche

Barre de recherche en haut de l'application :

- Tapez un **nom** ou une **extension**
- Filtres : type (image, vidéo, document…) et date (semaine, mois, année)
- Les résultats s'affichent dans le dashboard ; cliquez pour ouvrir

---

## 8. Paramètres

Onglet **Paramètres** :

- Modifier **e-mail** et **avatar** (avatars prédéfinis)
- Changer le **mot de passe** (ancien + nouveau requis)
- **Thème** clair / sombre via l'interrupteur en bas de la barre latérale (préférence sauvegardée localement)

---

## 9. Déconnexion

Bouton **Déconnexion** en bas de la barre latérale gauche.

---

## FAQ

**Mon upload échoue — quota dépassé ?**  
Chaque compte est limité à **30 Go**. Supprimez des fichiers ou videz la corbeille.

**Le lien public ne fonctionne plus ?**  
Il a peut-être **expiré** ou été **révoqué** par le propriétaire.

**Je ne vois pas le bouton Google ?**  
L'administrateur doit configurer `GOOGLE_CLIENT_ID` (voir README).

---

*SUPFile — Projet stockage cloud distribué*
