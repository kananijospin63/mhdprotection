# 09 - Sécurité

Stratégie à mettre en œuvre lors du développement.

## Mise en œuvre (phases 1 à 4)
- ✅ `env.js` valide les variables obligatoires et impose `JWT_SECRET` ≥ 32 caractères en production.
- ✅ `helmet` activé, `x-powered-by` désactivé, `trust proxy` en production.
- ✅ CORS restreint à une liste blanche : origines par défaut du projet
  (`localhost:5173`, `127.0.0.1:5173`, `https://mhdprotection.org`,
  `https://www.mhdprotection.org`) **plus** `CLIENT_URL` et `FRONTEND_URL`
  (listes séparées par des virgules) ; toute autre origine → `403`.
  Aucune origine générique de type `*.domaine.com` n'est acceptée : chaque
  origine autorisée doit être nommée explicitement.
- ✅ Corps JSON/URL-encodé limité à 1 Mo.
- ✅ Erreurs normalisées : aucune trace ni message interne renvoyé en production.
- ✅ Statiques `uploads/` et `qrcodes/` servis avec `index: false`.
- ✅ Mots de passe hachés avec **bcrypt** (coût `BCRYPT_SALT_ROUNDS`, 12 par défaut).
- ✅ **JWT** signé (`JWT_SECRET`), émetteur `JWT_ISSUER`, expiration `JWT_EXPIRES_IN` (1 jour).
- ✅ Middleware `authenticate` : jeton obligatoire, compte rechargé en base à chaque requête.
- ✅ `requireRole(...roles)` pour les futurs contrôles de permissions.
- ✅ Limitation des tentatives : `LOGIN_MAX_ATTEMPTS` échecs par couple IP + email sur
  `LOGIN_WINDOW_MINUTES` minutes → `429` avec `Retry-After`.
- ✅ Réponse identique (401, message générique) pour email inconnu et mot de passe faux ;
  comparaison bcrypt sur un hash factice quand l'email n'existe pas (temps de réponse constant).
- ✅ `motDePasse` exclu de `toJSON()` : jamais sérialisé dans une réponse.
- ✅ Côté client : jeton expiré → purge du stockage et retour à la page de connexion.
- ✅ Formulaire de contact limité à 5 envois / 10 minutes / IP (`429` + `Retry-After`).
- ✅ Contact : entrées validées (nom, email, téléphone, sujet, message), réponse limitée à
  l'identifiant créé, IP d'origine enregistrée pour l'analyse des abus.
- ✅ Publications non publiées invisibles côté public : `404` identique à une publication
  inexistante (pas de fuite d'existence).
- ✅ Listes publiques d'agents et de membres : email et téléphone jamais sélectionnés dans la
  requête Sequelize (attributs restreints), donc non exposés même par erreur de rendu.
- ✅ Jetons de carte opaques de 64 caractères hexadécimaux, validés par expression régulière
  avant toute requête (400 sinon), sans énumération possible par identifiant séquentiel.
- ⏳ À faire : contrôle des uploads, journal d'audit applicatif, politique de mot de passe.

## Authentification et autorisation
- Bcrypt (12 tours) ; hash stocké dans `admin_users.mot_de_passe` (VARCHAR 255).
- JWT porté par l'en-tête `Authorization: Bearer <token>`.
- Routes `/api/admin/*` : `authenticate` (puis `requireRole` selon le module).
- Limitation des tentatives : mémoire du processus. **Limite connue** : en cas de déploiement
  multi-instances, remplacer par un stockage partagé (Redis) — le module
  `login-rate-limit.middleware.js` est isolé pour cette évolution.

## Stockage du jeton côté client
Décision : `localStorage` (clé `mhdp_admin_token`), transmis par l'intercepteur Axios.
Conséquence : un XSS permettrait de lire le jeton ; la parade repose sur l'absence de HTML
non assaini dans React et sur une CSP à ajouter au déploiement. Une migration vers un cookie
`HttpOnly` + protection CSRF reste possible sans changer l'API (le backend accepte déjà
n'importe quel porteur du jeton).

## Protection des données
- Variables sensibles uniquement dans `.env` (jamais versionné).
- Requêtes via Sequelize (requêtes paramétrées) contre l'injection SQL.
- Validation et nettoyage des entrées dans `validators/`.
- Réponses sans champs sensibles (hash, tokens internes).

## Application web
- En-têtes HTTP de sécurité (helmet).
- CORS limité à `CLIENT_URL`.
- Protection XSS : pas de HTML brut non assaini dans React.
- HTTPS obligatoire en production.

## Fichiers (Multer) — ✅ implémenté
- Types MIME autorisés : `image/jpeg`, `image/png`, `image/webp`, `image/gif`. Toute autre
  valeur est rejetée par `fileFilter` → `422`.
- Taille maximale `MAX_UPLOAD_SIZE_MB` (défaut 5 Mo), un seul fichier par requête.
- Noms de fichiers régénérés : `<timestamp>-<12 octets hexadécimaux><extension déduite du MIME>`.
  Le nom fourni par le client n'est jamais utilisé.
- `removeUploadedFile()` refuse tout chemin hors de `/uploads/` et bloque la traversée
  de répertoire (`..`) avant toute suppression.
- `uploads/` et `qrcodes/` hors versionnement.
- L'ancienne image/photo est supprimée du disque lors d'un remplacement ou d'une suppression.

## QR Codes et cartes — ✅ implémenté
- Le QR Code contient un **jeton opaque** de 64 caractères hexadécimaux
  (`crypto.randomBytes(32)`), jamais un identifiant séquentiel.
- Le numéro de carte (`CS-AAAA-NNNN`) est lui aussi **généré côté serveur** ; il n'est jamais
  accepté depuis le client, ce qui empêche de forcer un numéro existant.
- La page publique de vérification n'expose que : type et libellé du type, validité,
  statut effectif, numéro, dates, matricule, nom/prénom, fonction/qualité et photo du
  titulaire, chemin du QR Code, horodatage serveur de la vérification, émetteur, jours
  restants et motif de révocation. Ni email, ni téléphone, ni adresse, ni identifiant
  interne de carte, ni jeton brut, ni compte administrateur.
- Statut vérifié côté serveur : `revoquee` et expiration dépassée rendent `valide: false`.
- **La révocation est définitive** : une carte révoquée renvoie `409` sur toute tentative de
  modification, ce qui empêche de « réactiver » une carte invalidée sans trace.
- Le titulaire doit être `actif` pour qu'une carte puisse être émise (`422` sinon).
- Régénérer le QR Code réutilise le même jeton : les cartes déjà imprimées restent valides.

## Impression des cartes — ✅ implémenté (phase 6)
- L'impression s'appuie sur `window.print()` et une feuille `@media print` : **aucune
  bibliothèque PDF** n'est ajoutée au bundle, et aucune donnée de la carte n'est envoyée
  à un service tiers.
- La feuille imprimable est **isolée du reste de l'interface** par `visibility` et un
  repositionnement absolu : ni navigation, ni barre latérale, ni contenu de page ne peut
  se superposer à la carte imprimée.
- L'isolement est conditionné à la présence effective d'une feuille de carte
  (`:has(.card-print-sheet)` et classe `is-printing-card`) : l'impression d'une page
  publique classique reste intacte.
- L'aperçu avertit explicitement lorsque la carte est révoquée ou expirée, et la carte
  imprimée porte alors la mention correspondante ainsi qu'une trame diagonale.
- Le verso imprime l'adresse de vérification publique : elle ne contient que le jeton
  opaque, jamais d'information sensible.
- `print-color-adjust: exact` est requis pour conserver les aplans de la charte ; sur un
  ancien moteur d'impression, les fonds peuvent ne pas être restitués.

## Journalisation — ✅ implémenté
L'historique des cartes (`historique_cartes`, `historique_cartes_membres`) enregistre
`action` (`creation`, `mise_a_jour`, `expiration`, `revocation`, `verification`),
`ancien_statut`, `nouveau_statut`, `commentaire`, l'administrateur auteur et la date.
`logCardAction()` n'échoue jamais : une erreur d'écriture est journalisée en console sans
interrompre l'opération métier. Une vérification depuis le back-office est également tracée.
Depuis la phase 6, **chaque consultation publique d'un QR Code est aussi journalisée**,
avec `adminUserId` nul (aucun administrateur n'est auteur d'une consultation publique) :
ce journal permet de détecter l'usage anormal d'une carte.

## Revue de sécurité (phase 7) — ✅ vérifiée

Les points ci-dessous ont été vérifiés par assertions automatiques contre une API
réellement démarrée (`backend/tests/verify-security.mjs`, 55 assertions) et complétés
par une revue de code fichier par fichier. Voir `backend/tests/README.md` pour l'exécution.

| Contrôle | Résultat |
| --- | --- |
| Hachage bcrypt, coût 12 | conforme |
| Comparaison à temps constant sur e-mail inconnu (hash factice) | conforme |
| Message d'erreur de connexion générique (pas de distinction e-mail / mot de passe) | conforme |
| JWT : `issuer`, expiration, signature vérifiés | conforme |
| JWT : `alg: none`, signature falsifiée, autre émetteur, jeton expiré, en-tête `Basic` | 5/5 rejetés |
| Routes d'administration sans jeton | 14/14 en `401` |
| Administrateur rechargé à chaque requête + contrôle du champ `actif` | conforme |
| Injections SQL (5 charges utiles : `OR 1=1`, `DROP`, commentaires, `UNION`) | 5/5 neutralisées |
| Validation côté serveur (422 + erreurs par champ) | conforme |
| Uploads : liste blanche MIME, taille, noms régénérés, anti-évasion de chemin | conforme |
| Helmet : CSP `default-src 'self'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy` | conforme |
| `X-Powered-By` masqué, CORS par liste blanche (origines du projet + `CLIENT_URL` / `FRONTEND_URL`) | conforme |
| Traversée de répertoire (4 charges utiles), `/.env`, listing `qrcodes` | 6/6 bloqués |
| Limitation de débit : 429 + `Retry-After` (`/contact`, connexion) | conforme |
| Fuite de secret dans une réponse (mot de passe, hash, `JWT_SECRET`, DSN, pile) | aucune |
| Frontend : `innerHTML`, `dangerouslySetInnerHTML`, `eval(`, `new Function(` | 0 occurrence |

### Correction : corps de requête trop volumineux
`express.json({ limit: '1mb' })` lève une `PayloadTooLargeError`. Sans traitement
particulier, `normalizeError` la classait en `500` : la pile technique était renvoyée en
développement, et un message générique trompeur en production (une erreur client
présentée comme une erreur serveur).

`src/middlewares/error.middleware.js` traite désormais ce cas **avant** le fourre-tout :

```js
if (error.type === 'entity.too.large' || error.status === 413) {
  return new ApiError(413, 'Requête trop volumineuse.');
}
```

Une assertion vérifie que la réponse `413` ne contient aucune trace de pile.

### Comportement du schéma à connaître : `ON DELETE CASCADE`
`cartes_service.agent_id → agents(id)` et `cartes_membres.membre_id → membres(id)` sont
déclarés en `ON DELETE CASCADE`. Conséquence opérationnelle : **supprimer un agent ou un
membre supprime ses cartes**, sans passer par l'endpoint carte et donc **sans entrée dans
`historique_cartes`** — la révocation tracée n'a pas lieu.

Ce comportement est assumé (une carte n'a pas de sens sans son titulaire), mais il doit
être connu : la suppression d'un agent est une opération lourde de conséquences et mérite
une confirmation explicite dans l'interface d'administration. Si une traçabilité complète
était exigée, il faudrait passer en `ON DELETE RESTRICT` et imposer la révocation préalable
des cartes.

## À décider
Stockage du jeton côté client (mémoire, cookie HttpOnly ou localStorage) et durée de session.
État actuel : `localStorage` (`mhdp_admin_token`), avec purge automatique sur réponse `401`.
Une évolution vers un cookie `HttpOnly` + `SameSite=Strict` supprimerait la surface XSS sur
le jeton, au prix d'une protection CSRF à ajouter.
