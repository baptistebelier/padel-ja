/* =========================================================================
   Tests d'écran des applis réécrites (/club/dojo.html et /club/pista.html), en démonstration :
   chaque écran s'ouvre sans erreur, sans déborder et sans « undefined », à 360 px et sur ordinateur.
   Lancement : npm run test:ecrans (Playwright requis, voir CLAUDE.md)
   ========================================================================= */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const freePort = () => new Promise((ok, ko) => { const s = net.createServer(); s.on('error', ko); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
let B, server, dataDir, browser;

before(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'ram-neuf-'));
  const port = await freePort(); B = `http://127.0.0.1:${port}`;
  const env = { ...process.env, PORT: String(port), DATA_DIR: dataDir };
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  server = spawn(process.execPath, [join(ROOT, 'server.js')], { env, stdio: 'ignore' });
  for (const t0 = Date.now(); ; await new Promise(r => setTimeout(r, 100))) {
    try { if ((await fetch(B + '/')).ok) break; } catch (e) { /* pas encore prêt */ }
    if (Date.now() - t0 > 30000) throw new Error('le serveur ne répond pas au bout de 30 s');
  }
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (server && server.exitCode == null) await new Promise(r => { server.once('exit', r); server.kill(); setTimeout(r, 3000); });
  try { rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { /* temporaire */ }
});

for (const [appli, objet] of [['dojo', 'DJ'], ['pista', 'PI']])
  for (const [width, height] of [[360, 740], [1440, 900]])
    test(`nouvelle /${appli} : tous les écrans à ${width} px`, async () => {
      const page = await (await browser.newContext({ viewport: { width, height } })).newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message));
      await page.goto(`${B}/club/${appli}.html`);
      await page.waitForFunction(o => window[o] && window[o].D && window[o].D.mode === 'demo' && document.querySelector('h1'), objet);
      const r = await page.evaluate(async o => {
        const A = window[o], vus = [], soucis = [];
        for (const nom of Object.keys(A.ECRANS)) {
          const e = A.ECRANS[nom];
          A.aller(nom, e.tournoi || nom === 'tournoi' ? A.D.tid : '');
          await new Promise(ok => setTimeout(ok, 120));
          vus.push(nom);
          const large = document.documentElement.scrollWidth;
          if (large > innerWidth) soucis.push(`${nom} déborde : ${large} px`);
          const t = document.body.innerText.match(/.{0,30}(undefined|NaN|\[object).{0,20}/);
          if (t) soucis.push(`${nom} : « ${t[0]} »`);
        }
        return { vus, soucis };
      }, objet);
      assert.ok(r.vus.length > 8, 'écrans trouvés : ' + r.vus.join(', '));
      assert.deepEqual(r.soucis, []);
      assert.deepEqual(errs, []);
    });

async function ouvrir(appli, objet, width, ecran) {
  const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`${B}/club/${appli}.html#/${ecran}`);
  await page.waitForFunction(o => window[o] && window[o].D && window[o].D.mode === 'demo' && document.querySelector('h1'), objet);
  return { page, errs };
}

test('nouvelle /Dojo : trier les élèves, les sans niveau en dernier dans les deux sens', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), out = {};
    const lire = () => [...document.querySelectorAll('.dj-eleves__liste a.ligne')].map(x => { const m = x.innerText.match(/Niveau (\d+)/); return m ? +m[1] : null; });
    DJ.A.trier({ quoi: 'eleves' }); await w(200);
    document.querySelector('#dj-panneau [data-c=niveau]').click(); await w(200); out.un = lire();
    [...document.querySelectorAll('#dj-panneau .segment')].find(s => s.getAttribute('aria-checked') !== 'true' && s.getAttribute('aria-selected') !== 'true').click(); await w(200); out.deux = lire();
    return out;
  });
  for (const l of [r.un, r.deux]) {
    assert.ok(l.length > 2);
    const fin = l.indexOf(null);
    if (fin >= 0) assert.ok(l.slice(fin).every(x => x === null), 'sans niveau en dernier : ' + l);
  }
  assert.notDeepEqual(r.un, r.deux);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : la toile de la technique suit la note', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms));
    DJ.A.noterTechnique({ id: DJ.M.mesEleves()[0].k }); await w(300);
    const forme = () => document.querySelector('#dj-panneau .dj-toile__forme').getAttribute('points');
    const i = document.querySelector('#dj-panneau input[type=range]'), avant = forme();
    i.value = +i.value === 9 ? 3 : 9; i.dispatchEvent(new Event('input', { bubbles: true }));
    return { bouge: avant !== forme(), coups: document.querySelectorAll('#dj-panneau .dj-toile__coup svg path').length, large: document.documentElement.scrollWidth };
  });
  assert.ok(r.bouge); assert.ok(r.coups > 10); assert.ok(r.large <= 360);
  assert.deepEqual(errs, []);
});

test('nouvelle /Pista : simuler chaque formule, le vrai tournoi ne bouge pas', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 390, 'accueil');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), out = [];
    PI.aller('tournoi', PI.D.tid); await w(300);
    const vrai = JSON.stringify(PI.D.T);
    for (const f of Object.values(TENUP_ENGINE_FORMULES())) for (const n of [8, 16]) {
      PI.A.simuler(); await w(150);
      document.querySelector('[data-choix-nom=formule] .option[data-v="' + f + '"]')?.click();
      const p = document.querySelector('input[name=paires]'); p.value = n;
      PI.A.lancerSimu({}); await w(250);
      out.push({ f, eu: PI.D.simu && PI.D.T.tournament.formula, n, entrants: PI.D.T.draw && PI.D.T.draw.entrants.length, bilan: /Fin prévue/i.test(document.body.innerText), zero: /dont 0/.test(document.body.innerText) });
      PI.A.quitterSimu(); await w(150);
    }
    return { out, pareil: vrai === JSON.stringify(PI.D.T) };
    function TENUP_ENGINE_FORMULES() { return ['tf', 'qualif_tf', 'poules_tf', 'poules']; }
  });
  for (const x of r.out) assert.deepEqual([x.eu, x.entrants, x.bilan, x.zero], [x.f, x.n, true, false], JSON.stringify(x));
  assert.ok(r.pareil);
  assert.deepEqual(errs, []);
});
