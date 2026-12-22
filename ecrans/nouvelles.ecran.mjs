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

test('sélection qui glisse : ni clignotement à l’arrivée, ni onglet sans ses courbes', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 1440, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms));
    if (!document.querySelector('.dossier__onglet')) { document.querySelector('.liste a.ligne').click(); await w(600); }
    // après l'arrivée de la pastille, le fond de l'élément choisi ne passe par aucune autre couleur
    const suivre = async (clic, choisi) => {
      const fonds = new Set(); let vue = false;
      clic();
      for (const t0 = performance.now(); performance.now() - t0 < 700;) {
        await new Promise(ok => requestAnimationFrame(ok));
        if (document.querySelector('.glisse')) vue = true;
        else if (vue) fonds.add(getComputedStyle(document.querySelector(choisi)).backgroundColor);
      }
      return [vue, fonds.size];
    };
    const liste = await suivre(() => document.querySelectorAll('.liste a.ligne')[2].click(), '.liste .ligne[aria-selected="true"]');
    const nav = await suivre(() => document.querySelector('.lien-menu[href="#/groupes"]').click(), '.lien-menu[aria-current="page"]');
    DJ.aller('eleves', ''); await w(500);
    document.querySelectorAll('.liste a.ligne')[0].click(); await w(600);
    const coins = () => { const s = getComputedStyle(document.querySelector('.dossier__panneau')); return [s.borderTopLeftRadius === '0px', s.borderTopRightRadius === '0px']; };
    const premier = coins();
    document.querySelectorAll('.dossier__onglet')[2].click();
    const p = document.querySelector('.glisse--onglet'), courbes = !!p && ['::before', '::after'].every(q => getComputedStyle(p, q).backgroundImage.includes('radial-gradient'));
    await w(500);
    return { liste, nav, premier, courbes, milieu: coins() };
  });
  assert.deepEqual(r, { liste: [true, 1], nav: [true, 1], premier: [true, false], courbes: true, milieu: [false, false] });
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : la fiche montre toutes les séances passées, même anciennes ou hors de ses groupes', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), D = DJ.D, vieux = n => DJ.plus(DJ.auj(), -n);
    D.modifier('eleve', 'ancien', e => { e.n = 'Élève Ancien'; });
    // dix cours particuliers d'il y a plus de 60 jours, une venue dans un groupe où il n'est pas inscrit, une séance dont le groupe a disparu
    for (let i = 0; i < 10; i++) {
      const d = vieux(100 + i * 7), id = 'vx' + i;
      D.modifier('group', id, g => Object.assign(g, { type: 'train', name: 'Cours individuel', once: d, h: '10 h', dur: '1 h', coach: D.moi, mem: [], ext: ['ancien'] }));
      D.modifier('seance', id + '.' + d, s => Object.assign(s, { g: id, d, pres: { ancien: 'P' } }));
    }
    const d1 = vieux(200), d2 = vieux(300);
    D.modifier('group', 'autre', g => Object.assign(g, { type: 'train', name: 'Groupe visité', once: d1, h: '18 h', dur: '1 h', coach: D.moi, mem: [], ext: [] }));
    D.modifier('seance', 'autre.' + d1, s => Object.assign(s, { g: 'autre', d: d1, pres: { ancien: 'P' } }));
    D.modifier('seance', 'parti.' + d2, s => Object.assign(s, { g: 'parti', d: d2, pres: { ancien: 'P' }, gnom: 'Groupe parti', gh: '9 h' }));
    DJ.aller('eleve', 'ancien'); await w(400);
    const lignes = () => document.querySelectorAll('.dossier__panneau .ligne').length, avant = lignes();
    document.querySelector('[data-a="toutesSeances"]').click(); await w(200);
    const t = document.querySelector('.dossier__panneau').innerText;
    const fiche = [avant, lignes(), /Groupe visité/.test(t), /Groupe parti/.test(t)];
    DJ.aller('reglage', 'calendly'); await w(300);
    return { fiche, calendly: !!document.querySelector('[data-form="calendly"] input[type="password"]'), large: document.documentElement.scrollWidth };
  });
  assert.deepEqual(r, { fiche: [8, 12, true, true], calendly: true, large: 360 });
  assert.deepEqual(errs, []);
});

for (const [appli, objet, nom, id] of [['dojo', 'DJ', 'reglage', 'apparence'], ['pista', 'PI', 'reglages', '']])
  test(`nouvelle /${appli} : arrière-plan et effets se règlent, restent, et laissent le texte lisible`, async () => {
    const { page, errs } = await ouvrir(appli, objet, 360, nom);
    const r = await page.evaluate(async ([o, nom, id, appli]) => {
      const w = ms => new Promise(ok => setTimeout(ok, ms)), $ = s => document.querySelector(s);
      window[o].aller(nom, id); await w(400);
      const avant = document.querySelectorAll('.ambiance__couche').length;
      $('[data-ambiance-inter="fond"]').click(); $('[data-ambiance-motif="vagues"]').click();
      const c = $('[data-ambiance-force="fond"]'), op = v => { c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); return +getComputedStyle($('.ambiance__motif')).opacity; };
      const zero = op(0), plein = op(100);
      document.querySelectorAll('[data-ambiance-inter]:not([data-ambiance-inter="fond"])').forEach(x => x.click());
      const garde = JSON.parse(localStorage.getItem(appli + '-ambiance'));
      return { avant, zero, discret: plein > 0 && plein <= 0.2, couches: document.querySelectorAll('.ambiance__couche').length, garde: garde.fond, large: document.documentElement.scrollWidth };
    }, [objet, nom, id, appli]);
    assert.deepEqual(r, { avant: 0, zero: 0, discret: true, couches: 7, garde: { on: true, id: 'vagues', force: 100 }, large: 360 });
    await page.reload(); await page.waitForSelector('h1');
    assert.equal(await page.locator('.ambiance__couche').count(), 7, 'le choix est gardé');
    // tout allumé à 100 % : le texte secondaire se lit sur chaque point du fond, de jour et de nuit
    const mesures = {};
    for (const [w, h] of [[360, 740], [1440, 900]]) for (const mode of ['jour', 'nuit']) for (const motif of [true, false]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(([mode, motif]) => {
        document.documentElement.dataset.mode = mode;
        const E = Ambiance.etat; E.fond.on = motif; Object.values(E.effets).forEach(e => Object.assign(e, { on: true, force: 100 })); Ambiance.appliquer();
        [...document.body.children].forEach(x => { if (!x.matches('.ambiance, script')) x.style.setProperty('display', 'none', 'important'); });
      }, [mode, motif]);
      const img = (await page.screenshot()).toString('base64');
      mesures[`${w} ${mode}${motif ? ' motif' : ''}`] = await page.evaluate(async b => {
        const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode();
        const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0);
        const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        const hex = getComputedStyle(document.documentElement).getPropertyValue('--c-text-secondary').trim(), t = lum(...[1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)));
        const d = x.getImageData(0, 0, c.width, c.height).data; let min = 99;
        for (let k = 0; k < d.length; k += 4) { const f = lum(d[k], d[k + 1], d[k + 2]); min = Math.min(min, (Math.max(f, t) + 0.05) / (Math.min(f, t) + 0.05)); }
        return Math.round(min * 100) / 100;
      }, img);
    }
    for (const [cas, c] of Object.entries(mesures)) assert.ok(c >= (/motif/.test(cas) ? 3 : 4.5), `contraste ${cas} : ${JSON.stringify(mesures)}`);
    assert.deepEqual(errs, []);
  });

test('nouvelle /Dojo : relier Google Agenda et un agenda iCal, sans jamais montrer l’adresse secrète', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'aujourdhui');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), D = DJ.D, appels = [], $ = s => document.querySelector(s), page = () => document.querySelector('.dj-agendas');
    // le serveur est joué ici : aucun vrai agenda n'est touché
    let cal = '', calendly = false, offres = { icals: [] };
    const etat = () => ({ dispo: true, compte: 'service@exemple.test', cal, seances: 3, calendly, erreur: '' });
    D.mode = 'live'; D.offres = offres;
    D.api = async (u, corps, m) => {
      appels.push((m || (corps ? 'POST' : 'GET')) + ' ' + u);
      if (u.endsWith('google-agenda')) { if (m === 'DELETE') cal = ''; else if (m === 'PATCH') calendly = corps.calendly; else if (corps) cal = corps.cal; return etat(); }
      if (u.endsWith('agenda-verifier')) return corps ? (corps.url.includes('prive') ? { ok: false, raison: 'privee' } : { ok: true, evenements: 4 }) : { agendas: offres.icals.map(() => ({ ok: true, evenements: 4 })) };
      if (u.endsWith('formules')) { if (corps) offres = corps.formules; return { formules: offres }; }
      return {};
    };
    const envoyer = async (form, nom, v) => { const f = $(`[data-form="${form}"]`); f[nom].value = v; f.requestSubmit(); await w(250); };
    DJ.aller('reglage', 'agendas'); await w(400);
    const compte = page().innerText.includes('service@exemple.test');
    await envoyer('googleAgenda', 'cal', 'cours@group.calendar.google.com');
    const relie = /Agenda relié/.test(page().innerText);
    $('[name="agendaCalendly"]').click(); await w(200);
    await envoyer('ical', 'url', 'https://calendar.google.com/prive.ics');
    const refuse = offres.icals.length; await w(800); // la garde contre le double appui
    await envoyer('ical', 'url', 'https://calendar.google.com/secret-abc.ics');
    const res = { compte, relie, calendly, refuse, icals: offres.icals.length, lu: /4 événements/.test(page().innerText), secret: document.body.innerHTML.includes('secret-abc'), patch: appels.includes('PATCH /api/coach/google-agenda'), large: document.documentElement.scrollWidth };
    $('[data-a="retirerIcal"]').click(); await w(200); $('#dj-fenetre .bouton--danger').click(); await w(300);
    $('[data-a="delierGoogle"]').click(); await w(200); $('#dj-fenetre .bouton--danger').click(); await w(300);
    return { ...res, fin: [cal, offres.icals.length] };
  });
  assert.deepEqual(r, { compte: true, relie: true, calendly: true, refuse: 0, icals: 1, lu: true, secret: false, patch: true, large: 360, fin: ['', 0] });
  assert.deepEqual(errs, []);
});
