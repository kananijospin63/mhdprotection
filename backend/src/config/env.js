// Lecture et validation centralisées des variables d’environnement.
// Aucun secret n'est code en dur : tout provient de backend/.env.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(currentDir, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// PostgreSQL managé : une seule URL de connexion
// `postgresql://user:password@host:5432/db?sslmode=require`. Elle est acceptee
// en priorite ; sinon les variables DB_* separees restent utilisees.
const databaseUrl = (process.env.DATABASE_URL || '').trim();

function toInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toBoolean(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function parseDatabaseUrl(value) {
  // Retire channel_binding et autres paramètres non supportés par node-postgres
  const cleaned = value.replace(/[&?]channel_binding=[^&]*/g, '').replace(/\?&/, '?');
  const url = new URL(cleaned);
  return {
    host: url.hostname,
    port: toInteger(url.port, 5432),
    name: decodeURIComponent(url.pathname.replace(/^\//, '')),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  };
}

/** Decoupe une liste separee par des virgules en origines normalisees. */
function splitOrigins(value) {
  return String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * Origines toujours acceptees, quel que soit l'environnement.
 *
 * - `localhost:5173` / `127.0.0.1:5173` : serveur de developpement Vite.
 * - `mhdprotection.org` et `www.` : domaine de production du frontend
 *   (public_html / cPanel). Les lister ici evite un 403 « Origine non
 *   autorisee » si `CLIENT_URL` est incomplet apres une migration.
 *
 * Une origine supplementaire (previsualisation, domaine temporaire) s'ajoute
 * via `CLIENT_URL` ou `FRONTEND_URL`, sans toucher au code.
 */
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://mhdprotection.org',
  'https://www.mhdprotection.org',
];

const allowedOrigins = [
  ...new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...splitOrigins(process.env.CLIENT_URL),
    ...splitOrigins(process.env.FRONTEND_URL),
  ]),
];

/**
 * Port d'ecoute.
 *
 * Sur un hebergement cPanel avec Phusion Passenger, `PORT` peut contenir le
 * chemin d'un socket Unix (`/tmp/passenger.xxx/socket`) et non un nombre.
 * `app.listen()` accepte une chaine : on la transmet telle quelle au lieu de
 * retomber silencieusement sur 5000, ce qui rendrait l'application injoignable.
 */
const rawPort = String(process.env.PORT || '').trim();
const port = rawPort && !/^\d+$/.test(rawPort) ? rawPort : toInteger(rawPort, 5000);

const parsedDatabaseUrl = databaseUrl ? parseDatabaseUrl(databaseUrl) : null;

const REQUIRED_VARIABLES = parsedDatabaseUrl
  ? ['JWT_SECRET']
  : ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET'];

const missingVariables = REQUIRED_VARIABLES.filter(
  (name) => !process.env[name] || process.env[name].trim() === ''
);

if (missingVariables.length > 0) {
  throw new Error(
    `Variables d'environnement manquantes : ${missingVariables.join(', ')}. ` +
      'Copiez backend/.env.example vers backend/.env puis complétez les valeurs ' +
      '(ou fournissez DATABASE_URL).'
  );
}

if (isProduction && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caractères en production.');
}

/**
 * Avertissements (non bloquants) : une URL publique restee sur localhost produit
 * des QR Codes, un sitemap et des URL canoniques faux, sans empecher le serveur
 * de demarrer. On les signale au moment du deploiement.
 */
if (isProduction) {
  const LOCAL_HOST = /(^https?:\/\/)(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i;
  [
    ['PUBLIC_URL', process.env.PUBLIC_URL],
    ['CLIENT_URL', process.env.CLIENT_URL],
    ['API_PUBLIC_URL', process.env.API_PUBLIC_URL],
  ].forEach(([name, value]) => {
    if (value && LOCAL_HOST.test(value)) {
      console.warn(`[config] ${name} contient encore une adresse de developpement : ${value}`);
    }
  });

  if (!process.env.PUBLIC_URL) {
    console.warn('[config] PUBLIC_URL est absent : les QR Codes utiliseront CLIENT_URL.');
  }
}

export const env = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  // Nombre (dev, hebergeurs classiques) ou chemin de socket (Passenger/cPanel).
  port: port,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicUrl: process.env.PUBLIC_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  // URL publique de l'API elle-meme. Sert aux URL de rappel OAuth (Google Search
  // Console), qui doivent pointer vers l'API et non vers le site statique.
  // Par defaut : PUBLIC_URL (utile quand l'API est servie sous le meme domaine).
  apiPublicUrl:
    (process.env.API_PUBLIC_URL || '').trim().replace(/\/+$/, '') ||
    (process.env.PUBLIC_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(
      /\/+$/,
      ''
    ),
  // Liste finale des origines acceptees par CORS : valeurs par defaut du projet
  // + CLIENT_URL + FRONTEND_URL (virgules). Calculee une seule fois au demarrage.
  allowedOrigins,

  db: {
    host: parsedDatabaseUrl?.host || process.env.DB_HOST,
    port: parsedDatabaseUrl?.port || toInteger(process.env.DB_PORT, 5432),
    name: parsedDatabaseUrl?.name || process.env.DB_NAME,
    user: parsedDatabaseUrl?.user || process.env.DB_USER,
    password: parsedDatabaseUrl?.password || process.env.DB_PASSWORD,

    logging: toBoolean(process.env.DB_LOGGING, false),
    // Une DATABASE_URL implique TLS (la plupart des PostgreSQL manages l'imposent).
    // Sinon, SSL est actif en production et pilotable par DB_SSL en developpement.
    ssl: parsedDatabaseUrl ? true : toBoolean(process.env.DB_SSL, isProduction),
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    issuer: process.env.JWT_ISSUER || 'mhdp-api',
  },

  security: {
    bcryptSaltRounds: toInteger(process.env.BCRYPT_SALT_ROUNDS, 12),
    loginMaxAttempts: toInteger(process.env.LOGIN_MAX_ATTEMPTS, 5),
    loginWindowMinutes: toInteger(process.env.LOGIN_WINDOW_MINUTES, 15),
  },

  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxSizeMb: toInteger(process.env.MAX_UPLOAD_SIZE_MB, 5),
    get maxSizeBytes() {
      return this.maxSizeMb * 1024 * 1024;
    },
  },

  qrcode: {
    dir: process.env.QRCODE_DIR || 'qrcodes',
  },

  // Modération des commentaires publics (true = validation par un administrateur).
  comments: {
    moderation: toBoolean(process.env.COMMENT_MODERATION, true),
  },

  backendRoot,
};

export default env;
