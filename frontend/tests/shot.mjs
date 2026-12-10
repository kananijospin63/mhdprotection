// Capture d'une page a une largeur donnee (verification visuelle).
// Usage : node tests/shot.mjs --path=/contact --w=390 --h=1400 --name=shot
// Les options prefixedees par « -- » evitent que le shell transforme un
// argument commencant par « / » en chemin Windows.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dossier de sortie resolu depuis ce fichier, independamment du repertoire
// courant dans lequel le script est lance.
const DOSSIER_TESTS = path.dirname(fileURLToPath(import.meta.url));
const DOSSIER_SORTIE = path.join(DOSSIER_TESTS, 'output');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9341;
const BASE = 'http://localhost:5173';

const options = {
  path: '/', w: '390', h: '844', name: 'shot', wait: '2200', scroll: '', admin: '',
};
for (const argument of process.argv.slice(2)) {
  const egal = argument.indexOf('=');
  if (egal < 0) continue;
  // La cle est le nom de l'option, prefixe eventuellement de « -- ».
  const cle = argument.slice(0, egal).replace(/^--/, '');
  const valeur = argument.slice(egal + 1);
  if (cle in options) options[cle] = valeur;
}

const {
  path: chemin, w: largeur, h: hauteur, name: nom, wait: attente, scroll,
} = options;

const PROFILE_ROOT = 'D:/MHDP/frontend/tests/.chrome-profiles';
const profile = `${PROFILE_ROOT}/shot-${Date.now()}`;
fs.mkdirSync(profile, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  `--window-size=${largeur},${hauteur}`, 'about:blank',
], { stdio: 'ignore' });

let ws; let msgId = 0; const pending = new Map();
const send = (method, params = {}) => {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
};
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'erreur JS');
  return r.result.value;
};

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
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(largeur), height: Number(hauteur), deviceScaleFactor: 1, mobile: true,
    screenWidth: Number(largeur), screenHeight: Number(hauteur),
  });

  await send('Page.navigate', { url: `${BASE}${chemin}` });
  for (let i = 0; i < 40; i += 1) {
    const ok = await evaluate(
      `Boolean(document.querySelector('#root') && document.querySelector('#root').childElementCount > 0)`
    );
    if (ok) break;
    await sleep(150);
  }

  // Session administrateur optionnelle : on injecte un jeton valide.
  if (options.admin === '1') {
    try {
      const reponse = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: process.env.MHDP_TEST_EMAIL || 'admin@mhdp.org',
          password: process.env.MHDP_TEST_PASSWORD || 'change_me',
        }),
      });
      const json = await reponse.json();
      const jeton = json?.data?.token || json?.token;
      if (jeton) {
        await evaluate(
          `(() => {
            localStorage.setItem('mhdp_admin_token', ${JSON.stringify(jeton)});
            return true;
          })()`
        );
        await send('Page.navigate', { url: `${BASE}${chemin}` });
        await sleep(1800);
      }
    } catch (error) {
      console.log(`Session admin impossible : ${error.message}`);
    }
  }

  await sleep(Number(attente));

  if (scroll) {
    await evaluate(`window.scrollTo(0, ${Number(scroll)}); true`);
    await sleep(700);
  }

  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.mkdirSync(DOSSIER_SORTIE, { recursive: true });
  const cheminSortie = path.join(DOSSIER_SORTIE, `${nom}.png`);
  fs.writeFileSync(cheminSortie, Buffer.from(data, 'base64'));
  console.log(`Capture : ${cheminSortie} (${largeur}x${hauteur})`);
} catch (error) {
  console.error('Erreur :', error);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill();
}
