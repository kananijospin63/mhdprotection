# Deploiement MHDP — cPanel (public_html) + API Node/Passenger + PostgreSQL

Architecture cible :

```
Navigateur
   |-- https://mhdprotection.org      -> Apache / cPanel, dossier public_html (build Vite statique)
   `-- https://api.mhdprotection.org  -> Node 20 / Express 4 (Phusion Passenger, compte cPanel)
                                              `-> PostgreSQL 16 (SSL)
```

| Element | Hebergement | Dossier / role |
|---|---|---|
| Site public + admin | **cPanel / Apache** | `public_html/` — contenu de `frontend/dist/` |
| API | **cPanel / Passenger** | `backend/` — `src/server.js` |
| Base de donnees | **PostgreSQL 16** | `DATABASE_URL` (SSL) |
| Fichiers televerses | **PostgreSQL** | table `fichiers`, servis par `GET /uploads/<nom>` |

> **Configuration propre.** Toute trace des anciens hebergements (Render, Vercel,
> Neon) a ete supprimee du depot : plus de `render.yaml`, de `vercel.json`, ni de
> proxy code en dur vers un service externe. Le projet ne depend d'aucun
> fournisseur particulier : uniquement `DATABASE_URL`, `PORT`, `CLIENT_URL`,
> `PUBLIC_URL` et `API_PUBLIC_URL`.

---

## 1. Ce qui a change dans le code

| Fichier | Changement |
|---|---|
| `frontend/.env` | `VITE_API_URL=https://api.mhdprotection.org/api` (production) |
| `frontend/.env.development` | *(nouveau)* `http://localhost:5000/api` — preserve le dev local |
| `frontend/.env.example` | documente `VITE_API_URL`, `VITE_ASSET_URL`, sans secret |
| `frontend/src/services/api.js` | `assetOrigin()` derive de l'API (plus de `window.origin`) ; repli same-origin limite aux cas sans URL configuree |
| `frontend/scripts/prerender-seo.mjs` | `SEO_API_URL` (defaut = API de production), plus d'ancien domaine code en dur |
| `frontend/public/.htaccess` | *(nouveau)* SPA + HTTPS + GZIP + cache + securite, copie dans `dist/` au build |
| `backend/src/config/env.js` | `FRONTEND_URL`, `API_PUBLIC_URL`, `allowedOrigins`, `PORT` acceptant un socket Passenger, avertissements de configuration |
| `backend/src/app.js` | CORS : origines explicites, `allowedHeaders` (Authorization), `maxAge`, `optionsSuccessStatus` 204 |
| `backend/src/server.js` | journalisation des origines autorisees et de `PORT` (socket ou port) |
| `backend/src/config/database.cjs` | nettoyage de `channel_binding` (coherence avec `env.js`) |
| `backend/src/services/admin/seo.service.js` | plus de repli `localhost` en production |
| `backend/src/controllers/admin/seo.controller.js` | rappel OAuth sur `API_PUBLIC_URL` |
| `.gitignore` | `!.env.development` (aucune valeur sensible dedans) |

### Fichiers supprimes (configuration des anciens hebergements)

| Fichier | Raison |
|---|---|
| `render.yaml` | blueprint Render (API + Neon), plus utilise |
| `backend/render.yaml` | doublon du blueprint Render |
| `frontend/vercel.json` | build Vercel + reecritures vers l'ancien service Render |
| `frontend/spa-server.py` | simulateur local de `vercel.json`, proxy code vers Render |
| `frontend/dist-check/` | build de verification obsolete (4,4 Mo, ignore par git) |
| `.playwright-mcp/` | artefacts de tests navigateur (regenerables) |
| `backend/scripts/` | dossier vide |

Le code ne contient plus aucune mention de Vercel : le drapeau
`ALLOW_VERCEL_PREVIEWS` et la regex `*.vercel.app` ont ete retires de `app.js` et
`env.js`. Pour autoriser un domaine supplementaire (previsualisation,
environnement de recette), utiliser `CLIENT_URL` ou `FRONTEND_URL`.

---

## 2. Variables d'environnement a renseigner chez l'hebergeur

### 2.1 Backend (`api.mhdprotection.org`)

A saisir dans **cPanel > Setup Node.js App > Environment variables** (ou dans
`backend/.env` sur le serveur). Les variables du panneau sont prioritaires :
`dotenv` ne remplace jamais une variable deja definie par l'hebergeur.

| Variable | Valeur production | Obligatoire |
|---|---|---|
| `NODE_ENV` | `production` | **oui** |
| `PORT` | *(fourni par Passenger — ne pas forcer)* | non |
| `DATABASE_URL` | `postgresql://user:pass@host:5432/mhdp?sslmode=require` | **oui** |
| `DB_SSL` | `true` (ignorer si `DATABASE_URL` est definie : SSL force) | non |
| `DB_LOGGING` | `false` | non |
| `JWT_SECRET` | 32+ caracteres aleatoires (`openssl rand -hex 48`) | **oui** |
| `JWT_EXPIRES_IN` | `7d` | non |
| `JWT_ISSUER` | `mhdp-api` | non |
| `CLIENT_URL` | `https://mhdprotection.org,https://www.mhdprotection.org` | **oui** |
| `FRONTEND_URL` | *(vide, ou origine temporaire a autoriser)* | non |
| `PUBLIC_URL` | `https://mhdprotection.org` | **oui** |
| `API_PUBLIC_URL` | `https://api.mhdprotection.org` | recommande |
| `BCRYPT_SALT_ROUNDS` | `12` | non |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_WINDOW_MINUTES` | `5` / `15` | non |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NOM` | compte initial (seeder) | recommande |
| `COMMENT_MODERATION` | `true` | non |
| `UPLOAD_DIR` / `QRCODE_DIR` | `uploads` / `qrcodes` | non |
| `MAX_UPLOAD_SIZE_MB` | `5` | non |
| `SMTP_HOST` / `PORT` / `SECURE` / `USER` / `PASS` / `FROM` | diffusion d'e-mails | non |
| `AMAP_KEY` / `AMAP_SECURITY_CODE` | carte de la page Contact | non |

> `PUBLIC_URL` alimente les QR Codes des cartes (`https://mhdprotection.org/verification/<jeton>`).
> S'il reste sur l'ancien domaine, toutes les cartes deja imprimees pointent vers un site mort.

### 2.2 Frontend (`mhdprotection.org`)

| Variable | Valeur | Remarque |
|---|---|---|
| `VITE_API_URL` | `https://api.mhdprotection.org/api` | **lue au build**, pas a l'execution |
| `VITE_ASSET_URL` | *(vide)* | deduite de `VITE_API_URL` |
| `VITE_AMAP_KEY` | *(vide)* | la carte est rendue cote backend |

⚠️ **Les variables `VITE_*` sont figees dans le bundle au moment du `npm run build`.**
Les modifier sur le serveur apres coup n'a aucun effet : il faut reconstruire et
re-televerser `dist/`.

---

## 3. Base de donnees

### 3.1 Migrer les donnees existantes

Les images televersees sont stockees **dans la base** (table `fichiers`) : une
sauvegarde complete de la base transporte donc aussi les fichiers. Aucun dossier
`uploads/` a copier.

```bash
# Depuis la machine locale, avec l'ancienne DATABASE_URL dans backend/.env
cd backend
pg_dump "$OLD_DATABASE_URL" --no-owner --no-privileges -Fc -f mhdp-backup.dump

# Restauration vers le nouvel environnement
pg_restore --no-owner --no-privileges -d "$NEW_DATABASE_URL" mhdp-backup.dump
```

Si la base est vierge, les migrations creent le schema :

```bash
cd backend
npm run db:migrate
npm run db:seed          # cree l'administrateur initial (idempotent)
```

### 3.2 SSL

`DATABASE_URL` active automatiquement TLS (`ssl: { require: true, rejectUnauthorized: false }`).
Avec des variables `DB_*` separees, mettre `DB_SSL=true` en production.
En developpement local (`docker-compose.yml`), `DB_SSL=false` : rien ne change.

---

## 4. Backend sur cPanel (Passenger)

1. **cPanel > Software > Setup Node.js App > Create Application**
   - **Node.js version** : `20`
   - **Application mode** : `Production`
   - **Application root** : `mhdp-api` (le contenu de `backend/`)
   - **Application URL** : `api.mhdprotection.org`
   - **Application startup file** : `src/server.js`
2. Deposer le code de `backend/` dans `/home/<utilisateur>/mhdp-api/`
   (`node_modules/` exclu).
3. Dans l'interface : **Run NPM Install**.
4. Renseigner les variables du tableau 2.1, puis **Restart**.
5. Verifier : `https://api.mhdprotection.org/api/health` doit renvoyer
   `{"success":true,"data":{"status":"ok","database":"up",...}}`.

Points d'attention :

- **`PORT`** : Passenger fournit un chemin de socket Unix. `env.js` le transmet
  tel quel a `app.listen()` ; ne pas forcer `PORT=5000` dans le panneau.
- **`trust proxy`** : active automatiquement en production, indispensable pour
  l'IP reelle des clients (limitation de debit sur le login et les formulaires).
- **Migrations** : depuis **cPanel > Terminal** (ou SSH) :
  ```bash
  cd ~/mhdp-api && npm run db:migrate && npm run db:seed
  ```
- **Redemarrage** : toute modification de variable d'environnement exige un
  **Restart** de l'application.
- **Verifier les logs** : `~/mhdp-api/stderr.log` en cas d'echec de demarrage.

---

## 5. Frontend dans public_html

```bash
cd frontend
npm ci
npm run build        # vite build + pre-rendu SEO
```

Puis televerser **le contenu** de `frontend/dist/` dans `public_html/` :

```
public_html/
├── .htaccess          <- indispensable (SPA + HTTPS + GZIP)
├── index.html
├── assets/
├── uploads/           <- anciennes images du build (facultatif)
├── publications/      <- pages pre-rendues
├── contact/
└── ...
```

⚠️ Le fichier `.htaccess` commence par un point : **activer « Show Hidden Files »
dans le gestionnaire de fichiers**, ou televerser une archive `.zip` de `dist/`
puis l'extraire (methode recommandee, elle preserve les fichiers caches et les
permissions).

Le pre-rendu SEO interroge l'API au build. Si l'API n'est pas encore joignable,
le script bascule sur `frontend/seo-snapshot.json` et **le build reussit quand
meme** (les balises sont alors celles du dernier instantane).

Pour pre-rendre depuis une API locale :

```bash
SEO_API_URL=http://localhost:5000/api npm run build
```

---

## 6. Le `.htaccess`

`frontend/public/.htaccess` est copie dans `dist/` par Vite. Il assure :

| Regle | Effet |
|---|---|
| `RewriteRule ^ https://...` | force HTTPS, sauf le defi ACME Let's Encrypt |
| `-f` -> `[L]` | sert les fichiers existants (`/assets/*`, images) |
| `^(api\|uploads\|qrcodes)` -> `[L]` | **404 franc** au lieu de `index.html` (evite une « image » HTML) |
| `sitemap.xml` / `robots.txt` | proxy `[P]` vers l'API si `mod_proxy` existe, sinon redirection 301 |
| `%{REQUEST_FILENAME}/index.html -f` | sert les pages pre-rendues **sans redirection 301** |
| repli final -> `index.html` | React Router DOM 6 : `/admin/publications` ne renvoie plus 404 |
| `mod_deflate` | GZIP sur HTML/CSS/JS/JSON/SVG (pas sur les formats deja compresses) |
| `Cache-Control` | assets hashes 1 an `immutable`, images 7 j, HTML `must-revalidate` |
| en-tetes | `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS |
| `FilesMatch "^\."` | bloque `.env`, `.git`, `.htaccess`, fichiers de sauvegarde |

Si le site est depose dans un sous-dossier (`/public_html/site/`), remplacer
`RewriteBase /` par `RewriteBase /site/`.

La CSP est presente mais **commentee** : l'activer sans verification casse
Bootstrap et les styles inline. La decommenter seulement apres avoir controle
l'absence d'erreur « Refused to ... » dans la console.

---

## 7. Commandes de verification en local

```bash
# Dependances
npm run install:all

# Backend (port 5000, lit backend/.env)
npm run dev:backend
#   -> http://localhost:5000/api/health  doit renvoyer "database":"up"

# Frontend (port 5173, lit .env puis .env.development -> localhost:5000/api)
npm run dev:frontend

# Build de production (verifie que rien ne casse avant l'envoi)
npm run build:frontend
#   -> controle : dist/.htaccess present, aucun localhost dans dist/assets/*.js

# Base de donnees
cd backend
npm run db:migrate:status
npm run db:migrate
npm run db:seed
npm run db:check
```

Verification du build avant televersement :

```bash
cd frontend
grep -rl "localhost:5000" dist/assets/ && echo "PROBLEME : URL locale dans le bundle"
grep -o "https://api.mhdprotection.org/api" dist/assets/*.js | head -1
ls -la dist/.htaccess
```

---

## 8. Checklist de mise en production

- [ ] Nouvelle base creee, `DATABASE_URL` (SSL) recuperee.
- [ ] Donnees migrees (`pg_dump` / `pg_restore`) **ou** `npm run db:migrate` + `db:seed`.
- [ ] Application Node creee sur `api.mhdprotection.org`, `NODE_ENV=production`.
- [ ] `JWT_SECRET` regenere (32+ caracteres, different de celui de l'ancien hebergement).
- [ ] `CLIENT_URL` = `https://mhdprotection.org,https://www.mhdprotection.org`.
- [ ] `PUBLIC_URL` = `https://mhdprotection.org` (sinon QR Codes faux).
- [ ] `API_PUBLIC_URL` = `https://api.mhdprotection.org`.
- [ ] `/api/health` renvoie `database: up`.
- [ ] `npm run build` lance **apres** avoir renseigne `VITE_API_URL`.
- [ ] `dist/` (avec `.htaccess`) televerse dans `public_html`.
- [ ] Certificat SSL actif sur les **deux** domaines (apex + api).
- [ ] Connexion admin sur `https://mhdprotection.org/admin/connexion`.
- [ ] Formulaire de contact -> message visible dans le tableau de bord (test CORS reel).
- [ ] Publication avec image -> image affichee (verifie `assetOrigin`).
- [ ] QR Code d'une carte -> pointe vers `https://mhdprotection.org/verification/...`.
- [ ] Rechargement direct de `https://mhdprotection.org/admin/publications` -> pas de 404.
- [ ] `https://mhdprotection.org/sitemap.xml` -> URL en `https://mhdprotection.org`, pas en localhost.
- [ ] `ADMIN_PASSWORD` change puis `npm run admin:reset`.
- [ ] Sauvegardes automatiques de la base activees.

---

## 9. Depannage

| Symptome | Cause probable | Correction |
|---|---|---|
| 404 sur toutes les pages sauf `/` | `.htaccess` absent de `public_html` | reactiver les fichiers caches, re-televerser |
| 404 au rechargement de `/admin/...` | regle SPA absente ou `AllowOverride` desactive | verifier `dist/.htaccess` ; demander `AllowOverride All` a l'hebergeur |
| « Impossible de joindre le serveur » | `VITE_API_URL` absente au build | renseigner puis **reconstruire** |
| `403 Origine non autorisee` | origine absente de `CLIENT_URL` | ajouter le domaine exact (schema + hote, sans slash final) |
| Images cassees, requete `/uploads/...` en 404 sur le domaine du site | build ancien (avant correction de `assetOrigin`) | reconstruire le frontend |
| « L'API est introuvable a cette adresse » | `VITE_API_URL` pointe vers une URL morte | verifier `/api/health`, corriger, reconstruire |
| `database: down` | `DATABASE_URL` invalide ou SSL refuse | verifier `?sslmode=require`, tester `npm run db:check` |
| Application Node « stopped » dans cPanel | erreur au demarrage | lire `stderr.log` : souvent `JWT_SECRET` trop court ou variable manquante |
| Redirection infinie | `X-Forwarded-Proto` mal propage | verifier la terminaison SSL du proxy cPanel |
| QR Codes vers l'ancien domaine | `PUBLIC_URL` non mis a jour | corriger puis **Restart** l'application |
| `.env` ecrase par l'hebergeur | variables du panneau prioritaires | c'est voulu : renseigner les valeurs dans cPanel |
| Pre-rendu SEO ignore au build | API injoignable depuis la machine de build | normal : repli sur `seo-snapshot.json`, build reussi |
| `sitemap.xml` renvoie du HTML | `mod_proxy` absent et redirection bloquee | verifier `<IfModule mod_proxy.c>` ; a defaut, soumettre `https://api.mhdprotection.org/api/sitemap.xml` dans Search Console |
| `robots.txt` liste une URL relative | ancienne valeur en base | corrige : la directive `Sitemap:` est desormais toujours ecrite en URL absolue |
