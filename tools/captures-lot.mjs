/* Captures avant / après d'un lot visuel : les 3 applis, téléphone (390 px) et ordinateur (1280 px), jour et nuit.
   Usage : node tools/captures-lot.mjs <dossier> [adresse]   (serveur de démo déjà lancé, par défaut http://localhost:4893)
   Les images vont dans <dossier>/<appli>-<écran>-<format>-<mode>.png */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'captures-lot';
const base = process.argv[3] || 'http://localhost:4893';
fs.mkdirSync(out, { recursive: true });

const attendre = ms => new Promise(r => setTimeout(r, ms));
/* chaque écran : ouvrir une adresse, puis éventuellement toucher un bouton de la navigation (par son nom accessible) */
const ECRANS = [
  { app: 'buvette', nom: 'accueil', url: '/club/demo' },
  { app: 'buvette', nom: 'agenda', url: '/club/demo', nav: 'Agenda' },
  { app: 'buvette', nom: 'club', url: '/club/demo', nav: 'Club' },
  { app: 'dojo', nom: 'aujourdhui', url: '/coach/' },
  { app: 'dojo', nom: 'planning', url: '/coach/', nav: 'Planning' },
  { app: 'dojo', nom: 'eleves', url: '/coach/', nav: 'Élèves' },
  { app: 'pista', nom: 'tableau', url: '/dashboard' },
  { app: 'pista', nom: 'tournois', url: '/app' },
  { app: 'pista', nom: 'tournoi', url: '/demo' }
];
const FORMATS = [
  { nom: 'tel', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { nom: 'pc', viewport: { width: 1280, height: 800 } }
];

const browser = await chromium.launch();
for (const mode of ['jour', 'nuit']) {
  for (const f of FORMATS) {
    const ctx = await browser.newContext({ viewport: f.viewport, isMobile: !!f.isMobile, hasTouch: !!f.hasTouch, deviceScaleFactor: 1, colorScheme: mode === 'nuit' ? 'dark' : 'light', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    // la démo /Pista crée un tournoi : on le visite d'abord pour que /dashboard et /app aient du contenu
    await page.goto(base + '/demo', { waitUntil: 'networkidle' }).catch(() => {});
    for (const e of ECRANS) {
      try {
        await page.goto(base + e.url, { waitUntil: 'networkidle' });
        await attendre(1200);
        await page.evaluate(() => document.querySelectorAll('.ram-splash, .ps-splash').forEach(x => x.remove()));
        if (e.nav) {
          const b = page.getByRole('button', { name: e.nav, exact: true }).or(page.getByRole('link', { name: e.nav, exact: true })).first();
          await b.click({ timeout: 4000 }).catch(() => {});
          await attendre(900);
        }
        await page.screenshot({ path: path.join(out, `${e.app}-${e.nom}-${f.nom}-${mode}.png`) });
      } catch (x) {
        console.error(e.app, e.nom, f.nom, mode, x.message.split('\n')[0]);
      }
    }
    await ctx.close();
  }
}
await browser.close();
console.log('captures dans', out);
