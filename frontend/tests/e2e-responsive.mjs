// Audit responsive — verifie l'adaptation du site sur un large panel
// d'appareils (telemobiles, tablettes, desktops) et dans plusieurs largeurs.
//
// Usage : node tests/e2e-responsive.mjs [url]
// Le serveur Vite doit tourner (http://localhost:5173).
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9338;
// `localhost` et non `127.0.0.1` : dans cet environnement, le serveur Vite
// n'accepte pas les connexions sur l'adresse litterale.
const BASE = process.argv[2] || 'http://localhost:5173';
const EMAIL = process.env.MHDP_TEST_EMAIL || 'admin@mhdp.org';
const PASSWORD = process.env.MHDP_TEST_PASSWORD || 'change_me';

const PROFILE_ROOT = 'D:/MHDP/frontend/tests/.chrome-profiles';
const profile = `${PROFILE_ROOT}/responsive-${Date.now()}`;
fs.mkdirSync(profile, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });

let passed = 0; let failed = 0;
const failures = [];
const check = (name, cond, detail = '') => {
  if (cond) { passed += 1; console.log(`  ok   ${name}`); }
  else { failed += 1; failures.push(`${name}${detail ? ` — ${detail}` : ''}`); console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`); }
};

let ws; let msgId = 0; const pending = new Map();
const send = (method, params = {}) => {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
};

const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || 'erreur JS');
  }
  return result.result.value;
};

// Applique un viewport (emulation d'appareil) et recharge la page.
const setViewport = async (width, height, mobile = false, scale = 1) => {
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: scale, mobile,
    screenWidth: width, screenHeight: height,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  await send('Page.navigate', { url: BASE });
  await sleep(1400);
};

// Attend que React ait monte l'application (racine #root non vide).
const attendreRendu = async () => {
  for (let i = 0; i < 60; i += 1) {
    const ok = await evaluate(
      `(() => {
        const racine = document.querySelector('#root');
        return Boolean(racine && racine.childElementCount > 0);
      })()`
    );
    if (ok) return true;
    await sleep(150);
  }
  return false;
};

const screenshot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(`tests/output/${name}.png`, Buffer.from(data, 'base64'));
};

// Mesures relevees dans la page.
const MESURES = `(() => {
  const de = document.documentElement;
  const largeurFenetre = window.innerWidth;
  const largeurDoc = de.scrollWidth;
  const debordement = largeurDoc - largeurFenetre;

  // Elements qui dépassent volontairement la largeur de la fenetre.
  const debordeurs = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > largeurFenetre + 2 || r.left < -2) {
      const style = window.getComputedStyle(el);
      if (style.position === 'fixed' && style.overflow !== 'visible') return;
      debordeurs.push({
        tag: el.tagName.toLowerCase(),
        classe: (el.className && typeof el.className === 'string' ? el.className : '').slice(0, 70),
        left: Math.round(r.left),
        right: Math.round(r.right),
      });
    }
  });

  // Elements cliquables trop petits pour un doigt (cible tactile confortable).
  const ciblesTropPetites = [];
  document.querySelectorAll('a, button, input, select, textarea, [role="button"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.height < 28 || r.width < 24) {
      const style = window.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') return;
      ciblesTropPetites.push({
        tag: el.tagName.toLowerCase(),
        classe: (el.className && typeof el.className === 'string' ? el.className : '').slice(0, 60),
        w: Math.round(r.width), h: Math.round(r.height),
      });
    }
  });

  const texte = document.body.innerText || '';
  // Detection d'une page d'erreur (serveur indisponible, crash React, 404) :
  // une telle page ne deborde jamais et ne doit donc jamais passer le controle.
  const estPageErreur =
    /Ce site est inaccesible|ERR_CONNECTION_REFUSED|ERR_NAME_NOT_RESOLVED/i.test(texte)
    || /502 Bad Gateway|504 Gateway|Internal Server Error/i.test(texte)
    || document.querySelector('#root')?.childElementCount === 0;

  return {
    largeurFenetre,
    largeurDoc,
    debordement,
    debordeurs: debordeurs.slice(0, 12),
    ciblesTropPetites: ciblesTropPetites.slice(0, 12),
    aDesbordement: debordement > 2,
    hauteurDoc: de.scrollHeight,
    // Detection d'un zoom forcer qui casse le responsive.
    metaViewport: document.querySelector('meta[name="viewport"]')?.content || '',
    largeurVisuelle: window.visualViewport ? window.visualViewport.width : largeurFenetre,
    texte: texte.length,
    estPageErreur,
    racineVide: document.querySelector('#root')?.childElementCount === 0,
  };
})()`;

try {
  await sleep(2500);
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');

  // Appareils cibles : telephones (petits/standards/grands), tablettes, desktops.
  const APPAREILS = [
    { nom: 'iPhone SE (375x667)', w: 375, h: 667, mobile: true },
    { nom: 'iPhone 12 (390x844)', w: 390, h: 844, mobile: true },
    { nom: 'iPhone 14 Pro Max (430x932)', w: 430, h: 932, mobile: true },
    { nom: 'Samsung Galaxy S (360x800)', w: 360, h: 800, mobile: true },
    { nom: 'Android bas de gamme (320x640)', w: 320, h: 640, mobile: true },
    { nom: 'iPad mini (768x1024)', w: 768, h: 1024, mobile: true },
    { nom: 'iPad Air (820x1180)', w: 820, h: 1180, mobile: true },
    { nom: 'iPad Pro (1024x1366)', w: 1024, h: 1366, mobile: true },
    { nom: 'Petit portable (1280x800)', w: 1280, h: 800, mobile: false },
    { nom: 'Desktop (1440x900)', w: 1440, h: 900, mobile: false },
    { nom: 'Grand ecran (1920x1080)', w: 1920, h: 1080, mobile: false },
  ];

  // Connexion a l'espace d'administration : on appelle l'API puis on injecte
  // le jeton dans le stockage local, comme le fait le service d'authentification.
  console.log('\n### Authentification');
  try {
    let json;
    let jeton;
    // L'API peut repondre 500 de maniere transitoire (limite de tentatives,
    // relance du serveur) : on reessaie quelques fois avant d'echouer.
    for (let tentative = 1; tentative <= 4; tentative += 1) {
      const reponse = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
      });
      json = await reponse.json();
      jeton = json?.data?.token || json?.token;
      if (jeton) break;
      if (tentative < 4) await sleep(1500);
    }
    if (!jeton) throw new Error(`pas de jeton (HTTP ${reponse.status})`);

    // Le stockage local n'est accessible que depuis une page du site :
    // on charge d'abord l'accueil, puis on injecte le jeton.
    await send('Page.navigate', { url: BASE });
    await attendreRendu();
    await evaluate(
      `(() => {
        localStorage.setItem('mhdp_admin_token', ${JSON.stringify(jeton)});
        localStorage.setItem('mhdp_admin_user', JSON.stringify(${JSON.stringify(json?.data?.admin || json?.data || {})}));
        return true;
      })()`
    );
    check('connexion administrateur reussie', true, `jeton ${jeton.slice(0, 12)}…`);
  } catch (error) {
    check('connexion administrateur reussie', false, error.message);
  }

  const PAGES = [
    { slug: 'accueil', chemin: '/' },
    { slug: 'contact', chemin: '/contact' },
    { slug: 'actualites', chemin: '/actualites' },
    { slug: 'a-propos', chemin: '/a-propos' },
    { slug: 'services', chemin: '/services' },
    { slug: 'verification', chemin: '/verification' },
    { slug: 'admin-connexion', chemin: '/admin/connexion' },
    { slug: 'admin-dashboard', chemin: '/admin', admin: true },
    { slug: 'admin-publications', chemin: '/admin/publications', admin: true },
    { slug: 'admin-messages', chemin: '/admin/messages', admin: true },
    { slug: 'admin-agents', chemin: '/admin/agents', admin: true },
    { slug: 'admin-membres', chemin: '/admin/membres', admin: true },
    { slug: 'admin-profil', chemin: '/admin/profil', admin: true },
  ];

  for (const pageDef of PAGES) {
    console.log(`\n### ${pageDef.chemin}`);
    for (const appareil of APPAREILS) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: appareil.w, height: appareil.h, deviceScaleFactor: 1, mobile: appareil.mobile,
        screenWidth: appareil.w, screenHeight: appareil.h,
      });
      await send('Emulation.setTouchEmulationEnabled', { enabled: appareil.mobile });
      await send('Page.navigate', { url: `${BASE}${pageDef.chemin}` });
      await attendreRendu();
      await sleep(500);

      const m = await evaluate(MESURES);
      const suffixe = `${pageDef.slug}-${appareil.w}`;
      if (appareil.w === 390 || appareil.w === 768) await screenshot(`rwd-${suffixe}`);

      // Si la page vient d'etre re-rendue entre la navigation et la mesure,
      // on la recharge et on remesure : le resultat doit etre stable.
      if (m.racineVide || m.texte < 80) {
        await send('Page.navigate', { url: `${BASE}${pageDef.chemin}` });
        await attendreRendu();
        await sleep(900);
        Object.assign(m, await evaluate(MESURES));
      }

      check(
        `${appareil.nom} — la page est bien rendue`,
        !m.estPageErreur && !m.racineVide && m.texte > 80,
        m.racineVide ? 'racine #root vide' : `texte=${m.texte} car.`
      );
      check(
        `${appareil.nom} — pas de debordement horizontal`,
        !m.aDesbordement,
        `${m.debordement}px (${JSON.stringify(m.debordeurs.slice(0, 3))})`
      );
      check(
        `${appareil.nom} — meta viewport correct`,
        m.metaViewport.includes('width=device-width'),
        m.metaViewport || 'absent'
      );
    }
  }

  console.log('\n====================================================');
  console.log(`Resultat : ${passed} reussies, ${failed} echec(s).`);
  if (failures.length) {
    console.log('\nDetails des echecs :');
    failures.slice(0, 40).forEach((f) => console.log(` - ${f}`));
  }
  console.log('====================================================');
} catch (error) {
  console.error('Erreur du script :', error);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill();
}
