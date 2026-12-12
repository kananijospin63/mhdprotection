#!/usr/bin/env node
/*
 * Régénère automatiquement le SEO statique du site directement dans public_html.
 *
 * Conçu pour être lancé par une tâche cron sur l'hébergement, sans build Vite :
 *   - sitemap.xml  (depuis l'API)
 *   - robots.txt   (depuis l'API)
 *   - index.html pré-rendu pour chaque page/publication
 *
 * Les métadonnées viennent de l'API (source de vérité = tableau de bord SEO).
 * Le HTML de base est le index.html déjà déployé : on retire les balises SEO
 * précédentes puis on réinjecte les valeurs courantes. Aucune dépendance npm.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Configuration (surchargeable par variables d'environnement pour les tests).
// ---------------------------------------------------------------------------
const API_BASE = (process.env.SEO_API_URL || 'https://api.mhdprotection.org/api').replace(/\/+$/, '');
const SITE_URL = (process.env.SEO_SITE_URL || 'https://mhdprotection.org').replace(/\/+$/, '');
const WEB_ROOT = process.env.SEO_WEB_ROOT || '/home/mhdprot81/domains/mhdprotection.org/public_html';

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

const DEFAULT_META_KEYS = [
  'description', 'keywords', 'robots',
  'og:title', 'og:description', 'og:image', 'og:type', 'og:url', 'og:locale', 'og:site_name',
  'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:site',
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Retire toutes les balises SEO injectées précédemment (pour repartir d'un HTML neutre). */
function stripInjectedSeo(html) {
  const keys = DEFAULT_META_KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const meta = new RegExp(`^\\s*<meta\\s+[^>]*(?:name|property)="(?:${keys})"[^>]*>\\s*$`, 'gim');
  const canonical = /^\s*<link\s+[^>]*rel="canonical"[^>]*>\s*$/gim;
  const jsonLd = /^\s*<script\s+[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*$/gim;
  const marker = /^\s*<!-- SEO pré-rendu :[\s\S]*?-->\s*$/gim;
  return html
    .replace(meta, '\n')
    .replace(canonical, '\n')
    .replace(jsonLd, '\n')
    .replace(marker, '\n')
    .replace(/<noscript><div class="seo-fallback">[\s\S]*?<\/div><\/noscript>/g, '');
}

function buildTags(m) {
  const tags = [];
  const meta = (attr, key, value) => {
    if (value) tags.push(`    <meta ${attr}="${key}" content="${escapeHtml(value)}" />`);
  };
  meta('name', 'description', m.description);
  meta('name', 'keywords', m.keywords);
  meta('name', 'robots', m.robots);
  meta('property', 'og:title', m.og?.title);
  meta('property', 'og:description', m.og?.description);
  meta('property', 'og:image', m.og?.image);
  meta('property', 'og:type', m.og?.type);
  meta('property', 'og:url', m.og?.url);
  meta('property', 'og:locale', m.og?.locale);
  meta('property', 'og:site_name', m.siteName);
  meta('name', 'twitter:card', m.twitter?.card);
  meta('name', 'twitter:title', m.twitter?.title);
  meta('name', 'twitter:description', m.twitter?.description);
  meta('name', 'twitter:image', m.twitter?.image);
  meta('name', 'twitter:site', m.twitter?.site);
  // Canonical TOUJOURS forcee sur la vraie URL de la page : évite qu'une saisie
  // erronée dans l'admin (slug different) ne pointe Google vers une mauvaise URL.
  tags.push(`    <link id="mhdp-canonical" rel="canonical" href="${escapeHtml(SITE_URL + (m.path || '/'))}" />`);
  if (m.jsonLd) {
    const json = JSON.stringify(m.jsonLd).replace(/</g, '\\u003c');
    tags.push(`    <script id="mhdp-jsonld" type="application/ld+json">${json}</script>`);
  }
  return tags.join('\n');
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { Accept: 'text/plain, application/xml, */*' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const body = await res.json();
  return body.data ?? body;
}

async function main() {
  const indexFile = path.join(WEB_ROOT, 'index.html');
  const original = await fs.readFile(indexFile, 'utf8');
  const template = stripInjectedSeo(original);

  // Liste des publications depuis l'API (source de vérité).
  let paths = [...STATIC_PATHS];
  try {
    const pubs = await fetchJson(`${API_BASE}/publications?limit=100`);
    const list = Array.isArray(pubs) ? pubs : pubs.rows || pubs.items || [];
    paths = [...new Set([...paths, ...list.map((p) => `/publications/${p.slug}`)])];
    console.log(`[seo] ${list.length} publication(s) lue(s) depuis l'API`);
  } catch (error) {
    console.warn('[seo] publications indisponibles, pages statiques seulement :', error.message);
  }

  let generated = 0;
  for (const route of paths) {
    // eslint-disable-next-line no-await-in-loop
    const metadata = await fetchJson(`${API_BASE}/seo/metadata?path=${encodeURIComponent(route)}`)
      .catch(() => null);
    if (!metadata) continue;

    let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`);
    html = html.replace('</head>', `  <!-- SEO pré-rendu : ${escapeHtml(route)} -->\n${buildTags(metadata)}\n  </head>`);

    const fallback =
      `<noscript><div class="seo-fallback"><h1>${escapeHtml(metadata.title)}</h1>` +
      `<p>${escapeHtml(metadata.description)}</p></div></noscript>`;
    html = html.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`);

    const target = route === '/'
      ? indexFile
      : path.join(WEB_ROOT, route.replace(/^\//, ''), 'index.html');
    // eslint-disable-next-line no-await-in-loop
    await fs.mkdir(path.dirname(target), { recursive: true });
    // eslint-disable-next-line no-await-in-loop
    await fs.writeFile(target, html, 'utf8');
    generated += 1;
  }

  // sitemap.xml
  try {
    const sitemap = await fetchText(`${API_BASE}/sitemap.xml`);
    await fs.writeFile(path.join(WEB_ROOT, 'sitemap.xml'), sitemap, 'utf8');
    console.log('[seo] sitemap.xml régénéré');
  } catch (error) {
    console.warn('[seo] sitemap non régénéré :', error.message);
  }

  // robots.txt avec directive Sitemap absolue et canonique.
  try {
    let robots = await fetchText(`${API_BASE}/robots.txt`);
    const line = `Sitemap: ${SITE_URL}/sitemap.xml`;
    robots = /^Sitemap:/im.test(robots)
      ? robots.replace(/^Sitemap:.*$/im, line)
      : `${robots.trim()}\n\n${line}\n`;
    await fs.writeFile(path.join(WEB_ROOT, 'robots.txt'), robots, 'utf8');
    console.log('[seo] robots.txt régénéré');
  } catch (error) {
    console.warn('[seo] robots non régénéré :', error.message);
  }

  console.log(`[seo] terminé : ${generated} page(s) pré-rendue(s) — ${new Date().toISOString()}`);
}

main().catch((error) => {
  console.error('[seo] ERREUR :', error.message);
  process.exit(1);
});
