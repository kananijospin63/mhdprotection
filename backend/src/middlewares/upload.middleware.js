// Téléversement d'images (Multer) : types contrôlés, taille limitée, noms régénérés.
// Aucun nom de fichier fourni par le client n'est réutilisé tel quel.
//
// Les octets sont conserves dans PostgreSQL (`fichiers`) et non sur le disque :
// le systeme de fichiers d'un conteneur est ephemere, un redeploiement effacait
// toutes les photos et les cartes du site affichaient une image cassee.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import env from '../config/env.js';
import { ApiError } from '../utils/http.js';
import Fichier from '../models/fichier.model.js';

const MIME_TO_EXTENSION = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const ALLOWED_IMAGE_MIME_TYPES = Object.keys(MIME_TO_EXTENSION);

// `resolve` accepte aussi un chemin absolu (disque persistant de l'hebergeur).
const uploadRoot = path.resolve(env.backendRoot, env.upload.dir);

function imageFileFilter(_req, file, callback) {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
    return callback(
      ApiError.unprocessable('Format d’image non pris en charge (JPEG, PNG, WebP ou GIF).', [
        { field: file.fieldname, message: 'Format d’image non pris en charge.' },
      ])
    );
  }
  return callback(null, true);
}

const uploadSingle = multer({
  // En mémoire : le fichier part directement en base, sans passer par le disque.
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.upload.maxSizeBytes,
    files: 1,
  },
}).single('image');

// Formulaire de publication : deux images distinctes peuvent partir dans la
// même requete — la couverture (`image`) et l'image de fond du contenu
// (`imageFond`).
const uploadPublicationImages = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.upload.maxSizeBytes,
    files: 2,
  },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'imageFond', maxCount: 1 },
]);

/** Enregistre les octets reçus en base et attribue un nom public au fichier. */
async function persist(file) {
  const extension = MIME_TO_EXTENSION[file.mimetype] || '.bin';
  const nom = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${extension}`;

  await Fichier.create({
    nom,
    typeMime: file.mimetype,
    taille: file.size,
    donnees: file.buffer,
  });

  // Les contrôleurs ne lisent que `filename` : le tampon peut être libéré.
  file.filename = nom;
  file.buffer = null;
  return file;
}

/**
 * Middleware de téléversement d'une image unique (champ `image`).
 * Le fichier est validé par Multer puis stocké en base avant d'atteindre le
 * contrôleur, qui retrouve son nom dans `req.file.filename`.
 */
export function uploadImage(req, res, next) {
  uploadSingle(req, res, (error) => {
    if (error) return next(error);
    if (!req.file) return next();
    return persist(req.file).then(() => next()).catch(next);
  });
}

/**
 * Middleware de televersement des deux images d'une publication.
 * Expose `req.file` (couverture, champ `image`) et `req.fileFond`
 * (image de fond du contenu, champ `imageFond`), chacun deja stocke en base.
 */
export function uploadPublicationImagesMiddleware(req, res, next) {
  uploadPublicationImages(req, res, (error) => {
    if (error) return next(error);

    const cover = req.files?.image?.[0];
    const fond = req.files?.imageFond?.[0];

    const jobs = [];
    if (cover) jobs.push(persist(cover).then(() => { req.file = cover; }));
    if (fond) jobs.push(persist(fond).then(() => { req.fileFond = fond; }));

    if (!jobs.length) return next();
    return Promise.all(jobs).then(() => next()).catch(next);
  });
}

/** URL publique d'un fichier téléversé, ou null si aucun fichier n'a été fourni. */
export function publicUploadUrl(file) {
  if (!file) return null;
  return `/uploads/${file.filename}`;
}

/**
 * Supprime un fichier téléversé à partir de son URL publique (`/uploads/xxx`).
 * Ne fait rien si le chemin ne correspond pas au dossier d'upload : empêche
 * toute suppression hors du répertoire prévu.
 */
export async function removeUploadedFile(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) return;

  const nom = path.basename(publicPath);

  await Fichier.destroy({ where: { nom } }).catch(() => {
    // Fichier déjà absent : rien à signaler.
  });

  // Reliquat d'une version antérieure qui écrivait sur le disque.
  fs.promises.unlink(path.join(uploadRoot, nom)).catch(() => {
    // Fichier déjà absent : rien à signaler.
  });
}
