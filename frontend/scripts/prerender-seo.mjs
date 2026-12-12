// Pré-rendu des métadonnées SEO dans le HTML initial.
//
// Vite produit une SPA : sans cette étape, les réseaux sociaux et certains
// crawlers ne voient qu'un <title> générique. Le script récupère les métadonnées
// auprès de l'API (source de vérité = tableau de bord SEO) puis écrit un
// index.html par route publique dans dist/. Le rendu React reste identique.
import fs from 'node:fs/promises';
import path from 'node:path';

const distDir = path.resolve('dist');
const indexPath = path.join(distDir, 'index.html');
// API interrogée pour récupérer les métadonnées réelles. Surchargeable par
// SEO_API_URL (utile pour pré-rendre depuis un backend local) ; à défaut, on
// vise l'API de production. Aucune ancienne URL d'hébergeur n'est conservée.
const apiBase = (process.env.SEO_API_URL || 'https://api.mhdprotection.org/api').replace(/\/+$/, '');
const snapshotPath = path.resolve('seo-snapshot.json');

const STATIC_PATHS = [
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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/*
 * `index.html` contient des valeurs SEO génériques (description, robots,
 * og:type, twitter:card…). Sans ce nettoyage, le pré-rendu AJOUTAIT ses propres
 * balises à la suite : chaque page finissait avec deux `<meta name="description">`,
 * dont la première — générique — était celle utilisée par Google et les réseaux
 * sociaux. On retire donc les valeurs par défaut avant d'injecter les nôtres.
 */
const DEFAULT_META_KEYS = [
  'description',
  'keywords',
  'robots',
  'og:title',
  'og:description',
  'og:image',
  'og:type',
  'og:url',
  'og:locale',
  'og:site_name',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image',
  'twitter:site',
];

function stripDefaultSeoTags(html) {
  const keys = DEFAULT_META_KEYS.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const meta = new RegExp(
    `^\\s*<meta\\s+[^>]*(?:name|property)="(?:${keys})"[^>]*>\\s*$`,
    'gim'
  );
  const canonical = /^\s*<link\s+[^>]*rel="canonical"[^>]*>\s*$/gim;
  const jsonLd = /^\s*<script\s+[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*$/gim;
  return html.replace(meta, '\n').replace(canonical, '\n').replace(jsonLd, '\n');
}

function buildTags(metadata) {
  const tags = [];
  const meta = (attribute, key, value) => {
    if (value) tags.push(`    <meta ${attribute}="${key}" content="${escapeHtml(value)}" />`);
  };

  meta('name', 'description', metadata.description);
  meta('name', 'keywords', metadata.keywords);
  meta('name', 'robots', metadata.robots);
  meta('property', 'og:title', metadata.og?.title);
  meta('property', 'og:description', metadata.og?.description);
  meta('property', 'og:image', metadata.og?.image);
  meta('property', 'og:type', metadata.og?.type);
  meta('property', 'og:url', metadata.og?.url);
  meta('property', 'og:locale', metadata.og?.locale);
  meta('property', 'og:site_name', metadata.siteName);
  meta('name', 'twitter:card', metadata.twitter?.card);
  meta('name', 'twitter:title', metadata.twitter?.title);
  meta('name', 'twitter:description', metadata.twitter?.description);
  meta('name', 'twitter:image', metadata.twitter?.image);
  meta('name', 'twitter:site', metadata.twitter?.site);
  if (metadata.canonical) {
    tags.push(`    <link id="mhdp-canonical" rel="canonical" href="${escapeHtml(metadata.canonical)}" />`);
  }
  if (metadata.jsonLd) {
    const json = JSON.stringify(metadata.jsonLd).replace(/</g, '\\u003c');
    tags.push(`    <script id="mhdp-jsonld" type="application/ld+json">${json}</script>`);
  }
  return tags.join('\n');
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const body = await response.json();
  return body.data ?? body;
}

async function main() {
  // Une seule fois pour toutes les pages : on part d'un HTML sans métadonnées
  // génériques, puis chaque page reçoit exactement les siennes.
  const template = stripDefaultSeoTags(await fs.readFile(indexPath, 'utf8'));
  const snapshot = JSON.parse(await fs.readFile(snapshotPath, 'utf8').catch(() => '{}'));
  let paths = [...new Set([...STATIC_PATHS, ...Object.keys(snapshot)])];

  try {
    const publications = await fetchJson(`${apiBase}/publications?limit=100`);
    const list = Array.isArray(publications) ? publications : publications.rows || publications.items || [];
    paths = [...new Set([...paths, ...list.map((item) => `/publications/${item.slug}`)])];
  } catch (error) {
    console.warn('[seo] API indisponible, utilisation de seo-snapshot.json :', error.message);
  }

  let generated = 0;
  for (const route of paths) {
    // eslint-disable-next-line no-await-in-loop
    const metadata = await fetchJson(
      `${apiBase}/seo/metadata?path=${encodeURIComponent(route)}`
    ).catch(() => snapshot[route] || null);
    if (!metadata) continue;

    const tags = buildTags(metadata);
    let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`);
    html = html.replace('</head>', `  <!-- SEO pré-rendu : ${escapeHtml(route)} -->\n${tags}\n  </head>`);

    // Contenu lisible sans JavaScript pour les crawlers qui n'exécutent pas React.
    // `<noscript>` garde ce texte indexable tout en l'empêchant de s'afficher
    // dans un navigateur normal (où React monte immédiatement par-dessus).
    const fallback =
      `<noscript><div class="seo-fallback"><h1>${escapeHtml(metadata.title)}</h1>` +
      `<p>${escapeHtml(metadata.description)}</p></div></noscript>`;
    html = html.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`);

    const target =
      route === '/' ? indexPath : path.join(distDir, route.replace(/^\//, ''), 'index.html');
    // eslint-disable-next-line no-await-in-loop
    await fs.mkdir(path.dirname(target), { recursive: true });
    // eslint-disable-next-line no-await-in-loop
    await fs.writeFile(target, html, 'utf8');
    generated += 1;
  }

  // Sitemap et robots : on les ecrit comme fichiers statiques dans dist/.
  // Cela evite de dependre de mod_proxy sur l'hebergeur (certains renvoient 500
  // des que le proxy HTTPS n'est pas autorise). L'API reste la source ; en
  // cas d'indisponibilite, on degrade proprement sans casser le build.
  try {
    const sitemap = await fetch(`${apiBase}/sitemap.xml`).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      return r.text();
    });
    // eslint-disable-next-line no-await-in-loop
    await fs.writeFile(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');
    console.log('[seo] sitemap.xml ecrit dans dist/');
  } catch (error) {
    console.warn('[seo] sitemap non genere :', error.message);
  }

  try {
    let robots = await fetch(`${apiBase}/robots.txt`).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      return r.text();
    });
    const canonicalBase = 'https://mhdprotection.org';
    if (!/^Sitemap:/im.test(robots)) {
      robots = `${robots.trim()}\n\nSitemap: ${canonicalBase}/sitemap.xml\n`;
    } else {
      robots = robots.replace(/^Sitemap:.*$/im, `Sitemap: ${canonicalBase}/sitemap.xml`);
    }
    // eslint-disable-next-line no-await-in-loop
    await fs.writeFile(path.join(distDir, 'robots.txt'), robots, 'utf8');
    console.log('[seo] robots.txt ecrit dans dist/');
  } catch (error) {
    console.warn('[seo] robots non genere :', error.message);
  }

  console.log(`[seo] ${generated} page(s) pré-rendue(s) dans dist/`);
}

main().catch((error) => {
  // Le build ne doit jamais échouer à cause du SEO : le site reste fonctionnel.
  console.warn('[seo] pré-rendu ignoré :', error.message);
});
