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
