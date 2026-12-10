// Module SEO : réglages, métadonnées, analyse, sitemap, robots, redirections,
// images, données structurées et Google Search Console.
//
// Toutes les opérations sont additives : aucune donnée existante n'est
// supprimée, aucune table n'est réinitialisée. Les secrets OAuth ne sont jamais
// renvoyés au frontend.
import { Op } from 'sequelize';
import env from '../../config/env.js';
import {
  Publication,
  SeoImageMetadata,
  SeoPage,
  SeoPublication,
  SeoRedirect,
  SeoSettings,
} from '../../models/index.js';
import { ApiError } from '../../utils/http.js';
import { htmlToPlainText } from '../../utils/sanitizeHtml.js';

const SECRET_FIELDS = new Set(['gscClientSecret', 'gscRefreshToken']);
const STATIC_ROUTES = [
  '/',
  '/a-propos',
  '/domaines',
  '/projets',
  '/publications',
  '/publications/actualites',
  '/publications/rapports',
  '/publications/galeries',
  '/contact',
  '/faire-un-don',
  '/membres',
  '/verification',
];

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Base absolue des URL du site (sitemap, canoniques, donnees structurees).
 *
 * `PUBLIC_URL` (ou le `siteUrl` du tableau de bord SEO) fait foi. En production,
 * un repli sur `http://localhost:5173` publierait un sitemap et des balises
 * canoniques pointant vers localhost : le site disparaitrait des moteurs.
 * On prefere alors une base vide (URL relatives) et un avertissement explicite.
 */
function publicBase(settings) {
  const configured = (settings?.siteUrl || env.publicUrl || '').trim().replace(/\/+$/, '');
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(configured);

  if (configured && !isLocal) return configured;

  if (env.isProduction) {
    console.warn(
      '[seo] PUBLIC_URL absent ou local : le sitemap et les URL canoniques seront relatifs.'
    );
    return '';
  }

  return configured || 'http://localhost:5173';
}

function absoluteUrl(base, path = '/') {
  if (/^https?:\/\//i.test(path)) return path;
  // Sans base absolue, on renvoie un chemin relatif plutot qu'une URL fausse.
  if (!base) return path.startsWith('/') ? path : `/${path}`;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * URL publique d'un visuel.
 *
 * Les fichiers televerses ne sont PAS dans le build statique : ils sont
 * conserves dans PostgreSQL et servis par `GET /uploads/:nom` de l'API.
 * Les résoudre contre le domaine du site (`PUBLIC_URL`) produirait des images
 * Open Graph en 404 sur Facebook, WhatsApp et Google. Les visuels du site
 * (hero, logo) restent, eux, sur le domaine public.
 */
function assetUrl(value, base) {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^\/?(?:uploads|qrcodes)\//i.test(value)) {
    return absoluteUrl(env.apiPublicUrl || base, value);
  }
  return absoluteUrl(base, value);
}

function stripSecrets(values) {
  const result = { ...values };
  SECRET_FIELDS.forEach((field) => delete result[field]);
  return result;
}

export async function getSettings() {
  let settings = await SeoSettings.findByPk(1);
  if (!settings) {
    settings = await SeoSettings.create({
      id: 1,
      siteName: 'MHDP',
      robotsTxt: 'User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: /sitemap.xml\n',
    });
  }

  const plain = stripSecrets(settings.toJSON());
  return {
    ...plain,
    gscConfigured: Boolean(settings.gscClientId && settings.gscRefreshToken),
  };
}

export async function updateSettings(payload = {}) {
  const settings = await SeoSettings.findByPk(1);
  if (!settings) throw ApiError.notFound('Réglages SEO introuvables.');

  const updates = {};
  Object.keys(payload).forEach((key) => {
    if (key === 'id' || SECRET_FIELDS.has(key)) return;
    updates[key] = payload[key];
  });
  // Les secrets ne sont écrasés que si l'administrateur en saisit de nouveaux.
  if (payload.gscClientSecret) updates.gscClientSecret = payload.gscClientSecret;
  if (payload.gscRefreshToken) updates.gscRefreshToken = payload.gscRefreshToken;

  await settings.update(updates);
  return getSettings();
}

/* ------------------------------------------------------------------ PAGES */

export async function listPages() {
  return SeoPage.findAll({ order: [['path', 'ASC']] });
}

export async function updatePage(path, payload = {}) {
  const cleanPath = String(path || '').trim();
  if (!cleanPath) throw ApiError.badRequest('Chemin de page invalide.');

  const [page] = await SeoPage.upsert({
    path: cleanPath,
    title: payload.title ?? null,
    description: payload.description ?? null,
    keywords: payload.keywords ?? null,
    canonicalUrl: payload.canonicalUrl ?? null,
    indexable: payload.indexable !== false,
    followLinks: payload.followLinks !== false,
    ogTitle: payload.ogTitle ?? null,
    ogDescription: payload.ogDescription ?? null,
    ogImage: payload.ogImage ?? null,
    schemaJson: payload.schemaJson ?? null,
  });
  return page;
}

/* ------------------------------------------------------------ PUBLICATIONS */

export async function listPublicationSeo() {
  const publications = await Publication.findAll({
    attributes: ['id', 'titre', 'slug', 'statut', 'categorie', 'resume'],
    order: [['id', 'DESC']],
  });
  const seoRows = await SeoPublication.findAll();
  const byId = new Map(seoRows.map((row) => [row.publicationId, row.toJSON()]));

  return publications.map((item) => ({
    ...item.toJSON(),
    seo: byId.get(item.id) || null,
    // Score calculé à la volée pour la colonne « Optimisation ».
    score: analyzePublication({ ...item.toJSON(), seo: byId.get(item.id) }).score,
  }));
}

export async function getPublicationSeo(publicationId) {
  const publication = await Publication.findByPk(publicationId, {
    attributes: ['id', 'titre', 'slug', 'resume', 'contenu', 'categorie', 'statut'],
  });
  if (!publication) throw ApiError.notFound('Publication introuvable.');
  const seo = await SeoPublication.findOne({ where: { publicationId } });

  return {
    publication: publication.toJSON(),
    seo: seo ? seo.toJSON() : null,
    analysis: analyzePublication({ ...publication.toJSON(), seo: seo?.toJSON() }),
  };
}

export async function savePublicationSeo(publicationId, payload = {}) {
  const publication = await Publication.findByPk(publicationId);
  if (!publication) throw ApiError.notFound('Publication introuvable.');

  const values = {
    publicationId: Number(publicationId),
    metaTitle: payload.metaTitle ?? null,
    metaDescription: payload.metaDescription ?? null,
    focusKeyword: payload.focusKeyword ?? null,
    secondaryKeywords: payload.secondaryKeywords ?? null,
    canonicalUrl: payload.canonicalUrl ?? null,
    indexable: payload.indexable !== false,
    followLinks: payload.followLinks !== false,
    ogTitle: payload.ogTitle ?? null,
    ogDescription: payload.ogDescription ?? null,
    ogImage: payload.ogImage ?? null,
    twitterCard: payload.twitterCard || 'summary_large_image',
    twitterTitle: payload.twitterTitle ?? null,
    twitterDescription: payload.twitterDescription ?? null,
    twitterImage: payload.twitterImage ?? null,
    schemaType: payload.schemaType || 'NewsArticle',
  };

  await SeoPublication.upsert(values);
  return SeoPublication.findOne({ where: { publicationId: Number(publicationId) } });
}

/* --------------------------------------------------------------- REDIRECTIONS */

export async function listRedirects() {
  const rows = await SeoRedirect.findAll({ order: [['sourceUrl', 'ASC']] });
  return rows.map((row) => ({ ...row.toJSON(), ...detectRedirectConflict(row, rows) }));
}

function detectRedirectConflict(redirect, all) {
  const source = normalizePath(redirect.sourceUrl);
  const target = normalizePath(redirect.targetUrl);
  const issues = [];
  if (source === target) issues.push('Boucle sur elle-même.');

  const chain = all.find(
    (item) => item.id !== redirect.id && normalizePath(item.sourceUrl) === target
  );
  if (chain) issues.push(`Chaîne vers ${chain.targetUrl}.`);

  const duplicate = all.find(
    (item) => item.id !== redirect.id && normalizePath(item.sourceUrl) === source
  );
  if (duplicate) issues.push('Source en double.');

  return { issues };
}

function normalizePath(value) {
  const text = String(value || '').trim().replace(/\/+$/, '');
  return text.startsWith('/') ? text : `/${text}`;
}

export async function createRedirect(payload = {}) {
  const sourceUrl = normalizePath(payload.sourceUrl);
  const targetUrl = normalizePath(payload.targetUrl);
  if (sourceUrl === '/' || !targetUrl || targetUrl === '/') {
    throw ApiError.unprocessable('Redirection invalide.', [
      { field: 'sourceUrl', message: 'Indiquez une source et une cible valides.' },
    ]);
  }
  if (sourceUrl === targetUrl) {
    throw ApiError.unprocessable('Redirection invalide.', [
      { field: 'targetUrl', message: 'La cible doit être différente de la source.' },
    ]);
  }
  if (await SeoRedirect.findOne({ where: { sourceUrl } })) {
    throw ApiError.conflict('Une redirection existe déjà pour cette source.');
  }

  return SeoRedirect.create({
    sourceUrl,
    targetUrl,
    code: [301, 302].includes(Number(payload.code)) ? Number(payload.code) : 301,
    active: payload.active !== false,
    note: payload.note || null,
    hits: 0,
  });
}

export async function updateRedirect(id, payload = {}) {
  const redirect = await SeoRedirect.findByPk(id);
  if (!redirect) throw ApiError.notFound('Redirection introuvable.');
  const updates = {};
  if (payload.targetUrl !== undefined) updates.targetUrl = normalizePath(payload.targetUrl);
  if (payload.code !== undefined && [301, 302].includes(Number(payload.code))) {
    updates.code = Number(payload.code);
  }
  if (payload.active !== undefined) updates.active = Boolean(payload.active);
  if (payload.note !== undefined) updates.note = payload.note || null;
  await redirect.update(updates);
  return redirect;
}

export async function deleteRedirect(id) {
  const redirect = await SeoRedirect.findByPk(id);
  if (!redirect) throw ApiError.notFound('Redirection introuvable.');
  await redirect.destroy();
  return { id: Number(id) };
}

/* -------------------------------------------------------------------- IMAGES */

function extractImages(html) {
  const images = [];
  const regex = /<img\b[^>]*>/gi;
  const matches = String(html || '').match(regex) || [];
  matches.forEach((tag) => {
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    const alt = tag.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1] || '';
    if (src) images.push({ path: src, alt: alt.trim() });
  });
  return images;
}

export async function listImageMetadata() {
  const [stored, publications] = await Promise.all([
    SeoImageMetadata.findAll({ order: [['path', 'ASC']] }),
    Publication.findAll({
      attributes: ['id', 'titre', 'slug', 'contenu', 'imageCouverture'],
      where: { statut: 'publie' },
    }),
  ]);

  const byPath = new Map(stored.map((row) => [row.path, row.toJSON()]));
  publications.forEach((publication) => {
    const candidates = [
      ...(publication.imageCouverture ? [{ path: publication.imageCouverture, alt: '' }] : []),
      ...extractImages(publication.contenu),
    ];
    candidates.forEach(({ path, alt }) => {
      if (!path || byPath.has(path)) return;
      byPath.set(path, { id: null, path, alt: alt || null, title: null, description: null });
    });
  });

  const rows = Array.from(byPath.values());
  return rows.map((row) => ({ ...row, hasAlt: Boolean(row.alt && row.alt.trim()) }));
}

export async function upsertImageMetadata(path, payload = {}) {
  const cleanPath = String(path || '').trim();
  if (!cleanPath) throw ApiError.badRequest('Chemin d’image invalide.');
  const [row] = await SeoImageMetadata.upsert({
    path: cleanPath,
    alt: payload.alt ?? null,
    title: payload.title ?? null,
    description: payload.description ?? null,
  });
  return row;
}

/* ------------------------------------------------------------------- ANALYSE */

export function analyzePublication(publication = {}) {
  const seo = publication.seo || {};
  const checks = [];
  const add = (key, label, ok, detail, maxScore) => {
    checks.push({ key, label, ok: Boolean(ok), detail, score: ok ? maxScore : 0, maxScore });
  };

  const title = String(seo.metaTitle || publication.titre || '').trim();
  const description = String(seo.metaDescription || publication.resume || '').trim();
  const html = String(publication.contenu || '');
  const text = htmlToPlainText(html);
  const keyword = String(seo.focusKeyword || '').trim().toLowerCase();
  const images = extractImages(html);
  const withoutAlt = images.filter((image) => !image.alt).length;
  const internalLinks = (html.match(/href\s*=\s*["']\/(?!\/)/gi) || []).length;
  const externalLinks = (html.match(/href\s*=\s*["']https?:\/\//gi) || []).length;
  const h1 = (html.match(/<h1\b/gi) || []).length;
  const h2 = (html.match(/<h2\b/gi) || []).length;
  const h3 = (html.match(/<h3\b/gi) || []).length;

  add('title', 'Titre SEO (30–60 caractères)', title.length >= 30 && title.length <= 60,
    `${title.length} caractères`, 15);
  add('description', 'Meta description (70–160 caractères)',
    description.length >= 70 && description.length <= 160, `${description.length} caractères`, 15);
  add('keyword', 'Mot-clé principal renseigné et présent dans le titre',
    Boolean(keyword) && title.toLowerCase().includes(keyword),
    keyword ? `« ${keyword} » ${title.toLowerCase().includes(keyword) ? 'présent' : 'absent du titre'}` : 'Non renseigné', 15);
  add('keywordContent', 'Mot-clé présent dans le contenu',
    Boolean(keyword) && text.toLowerCase().includes(keyword),
    keyword ? 'Vérifié dans le texte' : 'Non renseigné', 10);
  add('headings', 'Structure de titres H1 / H2 / H3',
    h1 >= 1 && (h2 + h3) >= 1, `H1: ${h1}, H2: ${h2}, H3: ${h3}`, 10);
  add('images', 'Images avec texte alternatif',
    images.length === 0 || withoutAlt === 0,
    images.length ? `${withoutAlt} image(s) sans ALT` : 'Aucune image dans le contenu', 10);
  add('links', 'Liens internes et externes',
    internalLinks > 0, `${internalLinks} interne(s), ${externalLinks} externe(s)`, 10);
  add('canonical', 'URL canonique définie', Boolean(seo.canonicalUrl), seo.canonicalUrl || 'Non définie', 5);
  add('openGraph', 'Titre et image Open Graph',
    Boolean(seo.ogTitle && seo.ogImage), seo.ogTitle ? 'Configuré' : 'Incomplet', 5);
  add('contentLength', 'Contenu suffisant (300 caractères minimum)',
    text.length >= 300, `${text.length} caractères visibles`, 5);

  const score = checks.reduce((total, check) => total + check.score, 0);
  const recommendations = checks
    .filter((check) => !check.ok)
    .map((check) => `${check.label} — ${check.detail}`);

  return { score, maxScore: 100, checks, recommendations };
}

export async function globalAnalysis() {
  const [pages, publications, images, redirects] = await Promise.all([
    listPages(),
    listPublicationSeo(),
    listImageMetadata(),
    listRedirects(),
  ]);

  const missingAlt = images.filter((image) => !image.hasAlt).length;
  const weak = publications.filter((item) => item.score < 60).length;
  const missingMeta = pages.filter((page) => !page.description || page.description.length < 60).length;
  const redirectIssues = redirects.reduce((sum, item) => sum + item.issues.length, 0);
  const score = Math.max(
    0,
    Math.round(100 - weak * 4 - missingAlt * 3 - missingMeta * 2 - redirectIssues * 2)
  );

  return {
    score,
    publications: publications.length,
    pages: pages.length,
    images: images.length,
    missingAlt,
    weakPublications: weak,
    missingMeta,
    redirectIssues,
    recommendations: [
      ...(weak ? [`${weak} publication(s) ont un score SEO inférieur à 60.`] : []),
      ...(missingAlt ? [`${missingAlt} image(s) n'ont pas de texte alternatif.`] : []),
      ...(missingMeta ? [`${missingMeta} page(s) ont une description trop courte.`] : []),
      ...(redirectIssues ? [`${redirectIssues} anomalie(s) de redirection détectée(s).`] : []),
    ],
  };
}

/* ------------------------------------------------------ SITEMAP / ROBOTS.TXT */

export async function buildSitemap() {
  const [settings, publications] = await Promise.all([
    SeoSettings.findByPk(1),
    Publication.findAll({
      where: {
        statut: 'publie',
        [Op.or]: [{ datePublication: null }, { datePublication: { [Op.lte]: new Date() } }],
      },
      attributes: ['slug', 'updatedAt'],
      order: [['updatedAt', 'DESC']],
    }),
  ]);

  const base = publicBase(settings);
  const entries = [
    ...STATIC_ROUTES.map((path) => ({ path, updatedAt: new Date().toISOString() })),
    ...publications.map((item) => ({
      path: `/publications/${encodeURIComponent(item.slug)}`,
      updatedAt: item.updatedAt?.toISOString?.() || new Date().toISOString(),
    })),
  ];
  const indexable = await SeoPage.findAll({ attributes: ['path', 'indexable'], raw: true });
  const indexableMap = new Map(indexable.map((item) => [item.path, item.indexable]));

  const urls = entries
    .filter((entry) => {
      const path = entry.path.startsWith('/publications/') ? entry.path : entry.path;
      return indexableMap.get(path) !== false;
    })
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(absoluteUrl(base, entry.path))}</loc>\n` +
        `    <lastmod>${escapeXml(entry.updatedAt.slice(0, 10))}</lastmod>\n` +
        `    <changefreq>weekly</changefreq>\n    <priority>${entry.path === '/' ? '1.0' : '0.7'}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export async function getRobots() {
  const settings = await getSettings();
  const base = publicBase(settings);
  const sitemapUrl = absoluteUrl(base, '/sitemap.xml');
  const body = (settings.robotsTxt || '').trim();

  // La directive `Sitemap:` doit contenir une URL ABSOLUE. Le texte enregistre
  // en base contient souvent `Sitemap: /sitemap.xml` (relatif) : on retire donc
  // toute ligne existante avant de reecrire l'URL complete, sinon les robots
  // ignorent le sitemap sans message d'erreur.
  const lines = body.split('\n').filter((line) => !/^\s*sitemap\s*:/i.test(line));
  const result = [...lines, '', `Sitemap: ${sitemapUrl}`]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return `${result}\n`;
}

export async function updateRobots(txt) {
  return updateSettings({ robotsTxt: String(txt || '') });
}

/* --------------------------------------------------- DONNÉES STRUCTURÉES */

export async function getStructuredData(path = '/') {
  const [settings, page, publication] = await Promise.all([
    SeoSettings.findByPk(1),
    SeoPage.findOne({ where: { path } }),
    path.startsWith('/publications/')
      ? Publication.findOne({ where: { slug: decodeURIComponent(path.split('/').pop()) } })
      : Promise.resolve(null),
  ]);
  const base = publicBase(settings);
  const org = {
    '@type': 'Organization',
    name: settings?.organizationName || settings?.siteName || 'MHDP',
    url: base,
    email: settings?.organizationEmail || undefined,
    telephone: settings?.organizationPhone || undefined,
    address: settings?.organizationAddress || undefined,
    logo: settings?.logoUrl ? absoluteUrl(base, settings.logoUrl) : undefined,
  };
  const website = {
    '@type': 'WebSite',
    name: settings?.siteName || 'MHDP',
    url: base,
    publisher: { '@id': `${base}/#organization` },
  };
  const nodes = [org, website];

  if (publication) {
    nodes.push({
      '@type': 'NewsArticle',
      headline: publication.titre,
      description: publication.resume || undefined,
      datePublished: publication.datePublication || publication.createdAt,
      dateModified: publication.updatedAt,
      mainEntityOfPage: absoluteUrl(base, path),
      author: { '@type': 'Organization', name: org.name },
      publisher: { '@id': `${base}/#organization` },
      image: publication.imageCouverture ? assetUrl(publication.imageCouverture, base) : undefined,
    });
    nodes.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: base },
        { '@type': 'ListItem', position: 2, name: 'Publications', item: `${base}/publications` },
        { '@type': 'ListItem', position: 3, name: publication.titre, item: absoluteUrl(base, path) },
      ],
    });
  } else {
    nodes.push({
      '@type': 'WebPage',
      name: page?.title || settings?.siteName || 'MHDP',
      description: page?.description || settings?.siteDescription || undefined,
      url: absoluteUrl(base, path),
      isPartOf: { '@id': `${base}/#website` },
    });
  }

  if (page?.schemaJson && typeof page.schemaJson === 'object') nodes.push(page.schemaJson);
  if (settings?.structuredData && typeof settings.structuredData === 'object') {
    nodes.push(settings.structuredData);
  }

  return { '@context': 'https://schema.org', '@graph': nodes };
}

/* -------------------------------------------------- MÉTADONNÉES PUBLIQUES */

export async function getSiteMetadata(rawPath = '/') {
  const path = normalizePath(rawPath);
  const [settings, page, publicationSeo] = await Promise.all([
    getSettings(),
    SeoPage.findOne({ where: { path } }),
    path.startsWith('/publications/')
      ? (async () => {
          const slug = decodeURIComponent(path.split('/').pop());
          const publication = await Publication.findOne({
            where: { slug },
            attributes: ['id', 'titre', 'slug', 'resume', 'imageCouverture', 'categorie', 'datePublication'],
          });
          if (!publication) return null;
          const seo = await SeoPublication.findOne({ where: { publicationId: publication.id } });
          return { publication: publication.toJSON(), seo: seo?.toJSON() || null };
        })()
      : Promise.resolve(null),
  ]);

  const base = publicBase(settings);
  const title =
    publicationSeo?.seo?.metaTitle ||
    page?.title ||
    (publicationSeo ? `${publicationSeo.publication.titre} — MHDP` : settings.defaultTitle) ||
    settings.siteName;
  const description =
    publicationSeo?.seo?.metaDescription ||
    page?.description ||
    publicationSeo?.publication?.resume ||
    settings.defaultDescription ||
    settings.siteDescription ||
    '';
  const image =
    publicationSeo?.seo?.ogImage ||
    publicationSeo?.publication?.imageCouverture ||
    page?.ogImage ||
    settings.defaultOgImage ||
    settings.defaultTwitterImage ||
    // Visuel du build statique : présent dans dist/, donc toujours valable
    // pour le partage des pages sans image de couverture.
    '/hero-1.webp';
  const indexable =
    settings.indexingEnabled !== false &&
    page?.indexable !== false &&
    publicationSeo?.seo?.indexable !== false;
  const follow =
    page?.followLinks !== false && publicationSeo?.seo?.followLinks !== false;

  return {
    path,
    title,
    description,
    keywords:
      publicationSeo?.seo?.focusKeyword ||
      [publicationSeo?.seo?.secondaryKeywords, page?.keywords, settings.defaultKeywords]
        .filter(Boolean)
        .join(', '),
    canonical:
      publicationSeo?.seo?.canonicalUrl ||
      page?.canonicalUrl ||
      absoluteUrl(base, path),
    robots: `${indexable ? 'index' : 'noindex'}, ${follow ? 'follow' : 'nofollow'}`,
    og: {
      title: publicationSeo?.seo?.ogTitle || page?.ogTitle || title,
      description: publicationSeo?.seo?.ogDescription || page?.ogDescription || description,
      image: image ? assetUrl(image, base) : null,
      type: publicationSeo ? 'article' : 'website',
      url: absoluteUrl(base, path),
      locale: 'fr_FR',
    },
    twitter: {
      card: publicationSeo?.seo?.twitterCard || 'summary_large_image',
      title: publicationSeo?.seo?.twitterTitle || title,
      description: publicationSeo?.seo?.twitterDescription || description,
      image: publicationSeo?.seo?.twitterImage
        ? assetUrl(publicationSeo.seo.twitterImage, base)
        : image
          ? assetUrl(image, base)
          : null,
      site: settings.twitterHandle || null,
    },
    jsonLd: await getStructuredData(path),
    googleVerifyToken: settings.googleVerifyToken || null,
    siteName: settings.siteName,
  };
}

/* ------------------------------------------------ GOOGLE SEARCH CONSOLE */

export async function getGscAuthUrl(redirectUri) {
  const settings = await SeoSettings.findByPk(1);
  if (!settings?.gscClientId) {
    throw ApiError.unprocessable('Google Search Console non configurée.', [
      { field: 'gscClientId', message: 'Renseignez l’identifiant client OAuth dans les paramètres.' },
    ]);
  }
  const params = new URLSearchParams({
    client_id: settings.gscClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    access_type: 'offline',
    prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function completeGscOAuth(code, redirectUri) {
  const settings = await SeoSettings.findByPk(1);
  if (!settings?.gscClientId || !settings.gscClientSecret) {
    throw ApiError.unprocessable('Google Search Console non configurée.');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: settings.gscClientId,
      client_secret: settings.gscClientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  });
  if (!response.ok) throw ApiError.badRequest('Échange du code OAuth impossible.');
  const tokens = await response.json();
  await settings.update({ gscRefreshToken: tokens.refresh_token || settings.gscRefreshToken });
  return getSettings();
}

export async function getGscStats() {
  const settings = await SeoSettings.findByPk(1);
  if (!settings?.gscRefreshToken || !settings?.gscClientId || !settings?.gscClientSecret) {
    return { configured: false, rows: [], totals: null };
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: settings.gscClientId,
      client_secret: settings.gscClientSecret,
      refresh_token: settings.gscRefreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  });
  if (!tokenResponse.ok) return { configured: true, error: 'Actualisation du jeton impossible.', rows: [], totals: null };
  const { access_token: accessToken } = await tokenResponse.json();
  const siteUrl = settings.gscProperty || publicBase(settings);
  const end = new Date();
  const start = new Date(end.getTime() - 28 * 24 * 60 * 60 * 1000);
  const body = {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    dimensions: ['page'],
    rowLimit: 25,
  };
  const response = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(body),
    }
  );
  if (!response.ok) return { configured: true, error: 'Données indisponibles pour cette propriété.', rows: [], totals: null };
  const data = await response.json();
  const rows = (data.rows || []).map((row) => ({
    page: row.keys?.[0] || '',
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));
  const totals = rows.reduce(
    (acc, row) => ({
      clicks: acc.clicks + row.clicks,
      impressions: acc.impressions + row.impressions,
      ctr: acc.impressions ? (acc.clicks + row.clicks) / (acc.impressions + row.impressions) : 0,
      position: acc.position + row.position,
    }),
    { clicks: 0, impressions: 0, ctr: 0, position: 0 }
  );
  if (rows.length) totals.position /= rows.length;

  return { configured: true, rows, totals };
}
