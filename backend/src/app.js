// Application Express : middlewares globaux, fichiers statiques, routes, erreurs.
// Ne demarre pas le serveur (voir server.js).
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import env from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
import { ApiError, asyncHandler } from './utils/http.js';
import Fichier from './models/fichier.model.js';
import { isValidCardToken, renderCardQrCodeBuffer } from './utils/qrcode.util.js';

const app = express();

// Derriere un reverse proxy en production (HTTPS, IP client reelle).
if (env.isProduction) app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    // Les images/QR Codes sont servis au frontend sur un autre origine en developpement.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

/**
 * Origines autorisees.
 *
 * `env.allowedOrigins` est calcule dans `config/env.js` et contient :
 *   - http://localhost:5173 et http://127.0.0.1:5173 (developpement Vite) ;
 *   - https://mhdprotection.org et https://www.mhdprotection.org (production) ;
 *   - toutes les valeurs de `CLIENT_URL` et `FRONTEND_URL` (liste separee par
 *     des virgules), ce qui permet d'ajouter un domaine (previsualisation,
 *     environnement de recette) sans redeployer le code.
 */
const allowedOrigins = env.allowedOrigins;

/**
 * En developpement, le site est souvent ouvert via 127.0.0.1, [::1] ou l'IP
 * du reseau local (telephone, autre poste). Ces origines doivent etre acceptees
 * meme si CLIENT_URL ne liste que `localhost` : sinon l'envoi du formulaire de
 * contact echoue en 403 et le message n'arrive jamais au tableau de bord.
 */
const LOCAL_ORIGIN_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d{1,5})?$/i;

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  // En developpement uniquement : loopback et reseau local.
  return !env.isProduction && LOCAL_ORIGIN_PATTERN.test(origin);
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      // Origine inconnue : requete refusee proprement (403) sans exposer la configuration.
      return callback(ApiError.forbidden('Origine non autorisee.'));
    },
    // Le JWT voyage dans l'en-tete `Authorization`, jamais dans un cookie.
    // `credentials` reste active pour les reponses qui poseraient un cookie
    // (aucune aujourd'hui) : sans cette option, le navigateur masquerait
    // l'en-tete `Set-Cookie` d'une origine differente.
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // En-tetes acceptes. `Authorization` est indispensable au JWT ; les autres
    // sont envoyes par Axios ou par les navigateurs sur les pre-vols OPTIONS.
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Accept-Language',
      'X-Requested-With',
      'Cache-Control',
      'Pragma',
    ],
    // En-tetes lisibles par le frontend sur une reponse cross-origin.
    exposedHeaders: ['Content-Length', 'Content-Type'],
    // Pre-vol OPTIONS : 204 (et non 200) et mise en cache 24 h pour eviter de
    // rejouer une requete OPTIONS avant chaque ecriture.
    optionsSuccessStatus: 204,
    maxAge: 86400,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Fichiers televerses et QR Codes generes.
// `path.resolve` (et non `join`) permet d'utiliser un chemin absolu configure
// par l'hebergeur (ex. UPLOAD_DIR=/home/compte/mhdp-uploads).
app.use(
  '/uploads',
  express.static(path.resolve(env.backendRoot, env.upload.dir), {
    maxAge: '7d',
    index: false,
  })
);

/**
 * Images téléversées conservées en base.
 *
 * Le disque du conteneur est éphémère : les fichiers écrits avant un
 * redéploiement ont disparu. Ceux qui sont en base restent disponibles même
 * après plusieurs déploiements. Le nom contient un horodatage et 12 octets
 * aléatoires, donc son contenu ne change jamais : cache immuable d'un an.
 */
app.get(
  '/uploads/:nom',
  asyncHandler(async (req, res) => {
    const fichier = await Fichier.findOne({ where: { nom: req.params.nom } });

    if (!fichier) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Fichier introuvable.',
      });
    }

    res.set('Content-Type', fichier.typeMime);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(fichier.donnees);
  })
);
app.use(
  '/qrcodes',
  express.static(path.resolve(env.backendRoot, env.qrcode.dir), {
    maxAge: '7d',
    index: false,
  })
);

/**
 * QR Codes regeneres a la volee.
 *
 * Le PNG ecrit lors de l'emission d'une carte disparait avec le disque du
 * conteneur. Son contenu ne depend que du jeton : s'il manque sur le disque, il
 * est reconstruit ici, a l'identique.
 */
app.get(
  '/qrcodes/:nom',
  asyncHandler(async (req, res) => {
    const token = String(req.params.nom).replace(/\.png$/i, '');

    if (!isValidCardToken(token)) {
      return res.status(404).json({ success: false, data: null, message: 'QR Code introuvable.' });
    }

    const image = await renderCardQrCodeBuffer(token);
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(image);
  })
);

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
