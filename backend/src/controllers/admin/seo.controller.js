// Contrôleurs du module SEO (administration + endpoints publics).
import env from '../../config/env.js';
import { asyncHandler, sendSuccess } from '../../utils/http.js';
import { parseIdParam, toTrimmedString } from '../../validators/common.validator.js';
import * as seo from '../../services/admin/seo.service.js';

const ok = (res, data, message = '') => sendSuccess(res, data, { message });

/* -------------------------------------------------------------- Paramètres */

export const getSettings = asyncHandler(async (_req, res) => ok(res, await seo.getSettings()));
export const updateSettings = asyncHandler(async (req, res) =>
  ok(res, await seo.updateSettings(req.body), 'Réglages SEO enregistrés.')
);

/* ------------------------------------------------------------ SEO des pages */

export const listPages = asyncHandler(async (_req, res) => ok(res, await seo.listPages()));
export const updatePage = asyncHandler(async (req, res) =>
  ok(res, await seo.updatePage(req.body.path, req.body), 'Page mise à jour.')
);

/* ------------------------------------------------------ SEO des publications */

export const listPublicationSeo = asyncHandler(async (_req, res) =>
  ok(res, await seo.listPublicationSeo())
);
export const getPublicationSeo = asyncHandler(async (req, res) =>
  ok(res, await seo.getPublicationSeo(parseIdParam(req.params.id)))
);
export const savePublicationSeo = asyncHandler(async (req, res) =>
  ok(res, await seo.savePublicationSeo(parseIdParam(req.params.id), req.body), 'SEO enregistré.')
);

/* --------------------------------------------------------- Images / analyses */

export const listImages = asyncHandler(async (_req, res) => ok(res, await seo.listImageMetadata()));
export const upsertImage = asyncHandler(async (req, res) =>
  ok(res, await seo.upsertImageMetadata(req.body.path, req.body), 'Image mise à jour.')
);
export const globalAnalysis = asyncHandler(async (_req, res) => ok(res, await seo.globalAnalysis()));
export const analyzePublication = asyncHandler(async (req, res) =>
  ok(res, seo.analyzePublication(await seo.getPublicationSeo(parseIdParam(req.params.id))))
);

/* ------------------------------------------------------------ Redirections */

export const listRedirects = asyncHandler(async (_req, res) => ok(res, await seo.listRedirects()));
export const createRedirect = asyncHandler(async (req, res) =>
  ok(res, await seo.createRedirect(req.body), 'Redirection créée.')
);
export const updateRedirect = asyncHandler(async (req, res) =>
  ok(res, await seo.updateRedirect(parseIdParam(req.params.id), req.body), 'Redirection mise à jour.')
);
export const deleteRedirect = asyncHandler(async (req, res) =>
  ok(res, await seo.deleteRedirect(parseIdParam(req.params.id)), 'Redirection supprimée.')
);

/* ------------------------------------------------------ Sitemap / robots.txt */

export const sitemapXml = asyncHandler(async (_req, res) => {
  res.type('application/xml');
  return res.send(await seo.buildSitemap());
});
export const robotsTxt = asyncHandler(async (_req, res) => {
  res.type('text/plain');
  return res.send(await seo.getRobots());
});
export const getRobotsAdmin = asyncHandler(async (_req, res) =>
  ok(res, { robots: await seo.getRobots() })
);
export const updateRobots = asyncHandler(async (req, res) =>
  ok(res, { robots: await seo.updateRobots(req.body.robots) }, 'robots.txt enregistré.')
);

/* ---------------------------------------------------- Données structurées */

export const getStructuredData = asyncHandler(async (req, res) =>
  ok(res, await seo.getStructuredData(toTrimmedString(req.query.path) || '/'))
);

/* -------------------------------------------------------------- Métadonnées */

export const getSiteMetadata = asyncHandler(async (req, res) =>
  ok(res, await seo.getSiteMetadata(toTrimmedString(req.query.path) || '/'))
);

/* ---------------------------------------------- Google Search Console (OAuth) */

export const getGscAuthUrl = asyncHandler(async (req, res) => {
  const redirectUri =
    toTrimmedString(req.query.redirectUri) ||
    new URL('/api/seo/gsc/callback', `${req.protocol}://${req.get('host')}`).toString();
  return ok(res, { url: await seo.getGscAuthUrl(redirectUri) });
});

export const gscCallback = asyncHandler(async (req, res) => {
  const code = toTrimmedString(req.query.code);
  if (!code) return res.status(400).send('Code OAuth manquant.');
  // Le rappel doit revenir sur l'API (sous-domaine), pas sur le site statique :
  // `API_PUBLIC_URL` sinon `PUBLIC_URL`.
  const redirectUri =
    toTrimmedString(req.query.redirectUri) ||
    new URL('/api/seo/gsc/callback', `${env.apiPublicUrl}`).toString();
  await seo.completeGscOAuth(code, redirectUri);
  return res
    .type('html')
    .send('<!doctype html><html><body><p>Connexion Google réussie. Vous pouvez fermer cette fenêtre.</p></body></html>');
});

export const getGscStats = asyncHandler(async (_req, res) => ok(res, await seo.getGscStats()));
