# MHDP - Mission for Human Dignity and Protection

Modernisation du projet MHDP : **React (JSX) + Express + Sequelize + PostgreSQL**.

> **Statut : projet terminé (phases 1 à 7)**. Le socle frontend/backend, le schéma de base,
> l'espace admin sécurisé, l'ensemble du site public et le back-office complet (publications,
> messages, agents, membres, cartes de service et de membres, QR Codes, vérification,
> historique) sont opérationnels, tout comme l'impression des cartes au format CR80 et la
> page de vérification publique enrichie. Les tests d'intégration et la revue de sécurité
> sont passés. Reste à faire côté serveur : créer le rôle `mhdp`, définir `DB_PASSWORD` et
> `JWT_SECRET`, puis appliquer migrations et seeders sur la base réelle.

## Structure
- `frontend/` : application React (Vite, Bootstrap 5, Bootstrap Icons, React Router, Axios)
- `backend/` : API Express (ES Modules, Sequelize, PostgreSQL, JWT, Bcrypt, Multer, QR Code)
- `docs/` : documentation technique (01 à 12)

## Démarrage
```bash
npm run install:all
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env     # puis renseigner DB_PASSWORD et JWT_SECRET
npm run db:check --prefix backend        # vérifie PostgreSQL
npm run dev:backend                      # http://localhost:5000
npm run dev:frontend                     # http://localhost:5173
```

Procédure détaillée (création du rôle PostgreSQL, variables, dépannage) :
[12 - Démarrage](docs/12-DEMARRAGE.md).

## État d'avancement
| Phase | Contenu | Statut |
|---|---|---|
| 1 | Configuration technique (Express, Vite, Sequelize, charte, liaison API) | Terminée |
| 2 | Modèles, relations, migrations, seeder | Terminée |
| 3 | Authentification administrateur | Terminée |
| 4 | Site public (accueil, présentation, domaines, projets, actualités, agents, membres, contact, vérification) | Terminée |
| 5 | Administration (tableau de bord, publications, messages, agents, membres, cartes, QR, historique) | Terminée |
| 6 | Finalisation des cartes (impression CR80, export PDF, vérification publique enrichie) | Terminée |
| 7 | Tests d'intégration, revue de sécurité, corrections, documentation finale | Terminée |

## Vérification

```bash
# Suites d'intégration de l'API (API et PostgreSQL démarrés, administrateur de test requis)
cd backend
export MHDP_TEST_EMAIL=admin@mhdp.org
export MHDP_TEST_PASSWORD='…'
npm test                  # sécurité + administration + vérification publique + robustesse

# Tests navigateur du frontend (serveur Vite démarré)
cd frontend
npm run test:e2e:public   # page publique de vérification
npm run test:e2e:print    # aperçu d'impression des cartes (identifiants requis)
npm run build             # build de production
```

Détail des suites, variables et principes : [`backend/tests/README.md`](backend/tests/README.md).

## Déploiement

Mise en ligne : **cPanel / Apache** (`public_html` pour le build Vite) + **Node 20 / Passenger**
pour l'API sur `api.mhdprotection.org` + **PostgreSQL 16** (SSL).
Guide complet, variables d'environnement et checklist : [`DEPLOYMENT.md`](DEPLOYMENT.md).

- `frontend/public/.htaccess` : routage SPA React Router, HTTPS, GZIP, cache, sécurité
  (copié dans `dist/` par le build).
- `frontend/.env` : configuration de production (`VITE_API_URL`) ; `.env.development`
  conserve `http://localhost:5000/api` pour le développement local.
- Réinitialiser l'admin : `cd backend && npm run admin:reset`.

> Les configurations des anciens hébergements (`render.yaml`, `backend/render.yaml`,
> `frontend/vercel.json`) ont été supprimées : le projet ne dépend d'aucun
> fournisseur, uniquement de `DATABASE_URL` et des URL publiques.

## Documentation
Voir le dossier [`docs/`](docs/), en commençant par [01 - Présentation](docs/01-PRESENTATION-PROJET.md).
