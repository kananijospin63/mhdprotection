// Configuration Sequelize CLI (CommonJS impose par sequelize-cli).
// Les valeurs proviennent uniquement de backend/.env ou des variables
// d'environnement de l'hebergeur : jamais du code.
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const toInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const shared = {
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
    timestamps: true,
  },
};

// Une URL de connexion unique est acceptee en priorite.
const databaseUrl = (process.env.DATABASE_URL || '').trim();

function fromUrl(value) {
  // `channel_binding` (ajoute par certains PostgreSQL managers) n'est pas
  // compris par node-postgres : le laisser dans l'URL fait echouer
  // `db:migrate` avec une erreur de parametre inconnu. Meme nettoyage que
  // dans src/config/env.js.
  const cleaned = String(value)
    .replace(/[&?]channel_binding=[^&]*/g, '')
    .replace(/\?&/, '?');
  const url = new URL(cleaned);
  return {
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    host: url.hostname,
    port: toInteger(url.port, 5432),
  };
}

const base = databaseUrl
  ? { ...fromUrl(databaseUrl), ...shared }
  : {
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      host: process.env.DB_HOST,
      port: toInteger(process.env.DB_PORT, 5432),
      ...shared,
    };

// TLS : actif avec DATABASE_URL (hebergeur distant), ou explicitement via
// DB_SSL=true. En production sans DATABASE_URL, SSL est actif **par defaut**
// mais un DB_SSL=false explicite doit gagner : le PostgreSQL installe sur un
// cPanel est souvent local et sans TLS, et les migrations echoueraient sinon.
const dbSsl = String(process.env.DB_SSL || '').toLowerCase();
const sslEnabled =
  databaseUrl.length > 0 || dbSsl === 'true' || (dbSsl === '' && process.env.NODE_ENV === 'production');

if (sslEnabled) {
  base.dialectOptions = { ssl: { require: true, rejectUnauthorized: false } };
}

module.exports = {
  development: base,
  test: { ...base, database: process.env.DB_NAME_TEST || `${process.env.DB_NAME}_test` },
  production: base,
};
