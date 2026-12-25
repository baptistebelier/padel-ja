/* =========================================================================
   Tests d'écran des applis réécrites (/club/dojo.html, /club/pista.html et /club/buvette.html), en démonstration :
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
  const env = { ...process.env, PORT: String(port), DATA_DIR: dataDir, ADMIN_EMAILS: 'joueurs@exemple.test' }; // sans limite de tournois pour l'essai de Joueurs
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

for (const [appli, objet] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']])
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
          // une étiquette, même très longue, reste dans sa ligne ; l'en-tête reste en haut jusqu'au bout de la page
          for (const x of document.querySelectorAll('.ligne .etiquette')) {
            x.lastChild.textContent = 'À encaisser · Pack Perfectionnement · Individuel 1 h';
            if (x.offsetWidth && x.getBoundingClientRect().right > x.closest('.ligne').getBoundingClientRect().right) soucis.push(`${nom} : étiquette hors de sa ligne`);
          }
          scrollTo(0, 1e5);
          await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const tete = document.querySelector('.entete');
          if (tete && tete.getBoundingClientRect().top < 0) soucis.push(`${nom} : l'en-tête part au défilement`);
          scrollTo(0, 0);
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

test('bascule : la démonstration de /Pista s’ouvre dans la nouvelle, sur son tournoi', async () => {
  const page = await (await browser.newContext()).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(B + '/demo');
  await page.waitForFunction(() => window.PI && PI.D.T && document.querySelector('h1'));
  const r = await page.evaluate(() => ({ url: location.pathname + location.hash, mode: PI.D.mode, tid: PI.D.tid, nom: PI.D.T.tournament.name, texte: document.body.textContent }));
  assert.equal(r.mode, 'live');
  assert.equal(r.url, '/club/pista.html#/tournoi/' + r.tid);
  assert.ok(r.texte.includes(r.nom), 'le tournoi est à l’écran');
  // logos, partenaires et couleurs du tournoi ouvert
  await page.evaluate(() => PI.A.habillageTournoi());
  await page.click('[data-a="ajouterPartenaire"]');
  await page.locator('#pi-panneau [name^="sp"]').last().fill('Partenaire Un');
  await page.click('[data-a="garderHabillage"]');
  await page.waitForFunction(() => PI.D.T.tournament.sponsors.some(s => s.name === 'Partenaire Un'));
  assert.deepEqual(errs, []);
});

test('sans réseau : /Pista rouvre le dernier tournoi, puis se remet à jour', async () => {
  const ctx = await browser.newContext(), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const pret = () => page.waitForFunction(() => window.PI && PI.D.T && document.querySelector('h1'));
  await page.goto(B + '/demo');
  await pret();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.reload();   // cette fois, le mode hors connexion garde la page et ses fichiers
  await pret();
  await page.waitForTimeout(2500);
  const lire = () => page.evaluate(() => ({ mode: PI.D.mode, tid: PI.D.tid, n: PI.D.tournois.length, nom: PI.D.T.tournament.name, hors: document.body.textContent.includes('Tes actions sont gardées') }));
  const avant = await lire();
  assert.equal(avant.hors, false);
  await ctx.setOffline(true);
  await page.reload();
  await pret();
  await page.waitForFunction(() => document.body.textContent.includes('Tes actions sont gardées'));   // dit dès que l'appel au serveur a échoué
  assert.deepEqual(await lire(), { ...avant, hors: true });
  await page.goto(B + '/dashboard');   // l'icône de l'appli installée
  await page.waitForFunction(() => window.PI && PI.D.mode === 'live');
  const tid = avant.tid;
  await ctx.setOffline(false);
  await page.goto(B + '/t/' + tid);
  await pret();
  await page.waitForFunction(() => PI.D.connecte);
  await page.waitForTimeout(300);
  assert.equal((await lire()).hors, false);
  assert.deepEqual(errs, []);
});

test('sans réseau : /Dojo rouvre le dernier planning ; plus de compte, plus rien sur l’appareil', async () => {
  const ctx = await browser.newContext(), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  let etat = 'ok';
  const items = [{ coll: 'member', id: 'moi', data: { name: 'Camille' } }, { coll: 'eleve', id: 'e1', data: { n: 'Zoé Essai', coach: 'moi' } }];
  await page.route('**/api/**', r => {
    const u = r.request().url();
    if (etat === 'coupé') return r.abort();
    if (etat === 'déconnecté') return r.fulfill({ status: 401, json: { error: 'Connexion requise' } });
    return r.fulfill({ json: /\/ram\/clubs$/.test(u) ? { clubs: [{ id: 'k1', name: 'Club Essai', role: 'coach', main: true }] } : /\/sync/.test(u) ? { me: { key: 'moi', role: 'coach' }, roles: [], rev: 5, items: /since=0/.test(u) ? items : [] } : {} });
  });
  const lire = () => page.evaluate(() => ({ mode: DJ.D.mode, eleve: (DJ.D.get('eleve', 'e1') || {}).n, hors: document.body.textContent.includes('Voici tes dernières données') }));
  const pret = () => page.waitForFunction(() => window.DJ && DJ.D.mode !== 'chargement' && document.querySelector('h1') && (DJ.D.mode !== 'live' || DJ.D.rev));
  await page.goto(B + '/club/dojo.html');
  await pret();
  assert.deepEqual(await lire(), { mode: 'live', eleve: 'Zoé Essai', hors: false });
  await page.waitForTimeout(2500);
  etat = 'coupé';
  await page.reload();
  await pret();
  assert.equal((await lire()).eleve, 'Zoé Essai', 'le planning gardé s’affiche sans attendre');
  await page.waitForFunction(() => document.body.textContent.includes('Voici tes dernières données'), null, { timeout: 5000 }); // dit après un second essai
  assert.deepEqual(await lire(), { mode: 'live', eleve: 'Zoé Essai', hors: true });
  etat = 'ok';
  await page.waitForFunction(() => !DJ.D.horsLigne, null, { timeout: 12000 });
  etat = 'déconnecté';
  await page.reload();
  await page.waitForFunction(() => window.DJ && DJ.D.mode === 'demo');
  assert.equal(await page.evaluate(() => Appareil.memoire.lire('dojo')), undefined);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : les liens des notifications et des e-mails ouvrent le bon écran', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'agenda?club=c1');
  const r = await page.evaluate(() => [DJ.S.vue, ...['#/today', '#/seance/g1.2026-12-22?club=c1', '#/dm/abc?club=c1', '/#/chan/x', '#/post/p1', '#/eleve/k?club=c1', '#/rec/zz'].map(DJ.lienDe)]);
  assert.deepEqual(r, ['planning', '#/aujourdhui', '#/seance/c1~g1.2026-12-22', '#/conversation/c1~e%3Aabc', '#/conversation/c%3Ax', '#/collectif/p1', '#/eleve/c1~k', '']);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : trier les élèves, les sans niveau en dernier dans les deux sens', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), out = {};
    const lire = () => [...document.querySelectorAll('.tri-bloc[data-tri-cle]')].flatMap(b => [...b.querySelectorAll('.ligne')].map(() => +b.dataset.triCle || null));
    DJ.A.trier({ quoi: 'eleves' }); await w(200);
    document.querySelector('#dj-panneau [data-c=niveau]').click(); await w(500); out.un = lire(); out.ferme = !document.querySelector('#dj-panneau').open;
    DJ.A.trier({ quoi: 'eleves' }); await w(200);
    document.querySelector('#dj-panneau [data-c=niveau]').click(); await w(500); out.deux = lire(); out.reste = document.querySelector('#dj-panneau').open;
    return out;
  });
  for (const l of [r.un, r.deux]) {
    assert.ok(l.length > 2);
    const fin = l.indexOf(null);
    if (fin >= 0) assert.ok(l.slice(fin).every(x => x === null), 'sans niveau en dernier : ' + l);
  }
  assert.notDeepEqual(r.un, r.deux);
  assert.deepEqual([r.ferme, r.reste], [true, true], 'un autre tri ferme le volet, le même inverse et le laisse ouvert');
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
    document.querySelector('.liste a.ligne').click(); await w(600);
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
    document.querySelector('[data-a="eleveOnglet"][data-id="seances"]').click(); await w(600);
    const coins = () => { const s = getComputedStyle(document.querySelector('.dossier__panneau')); return [s.borderTopLeftRadius === '0px', s.borderTopRightRadius === '0px']; };
    const premier = coins();
    document.querySelectorAll('.dossier__onglet')[2].click();
    const p = document.querySelector('.glisse--onglet'), courbes = !!p && ['::before', '::after'].every(q => getComputedStyle(p, q).backgroundImage.includes('radial-gradient'));
    await w(500);
    return { liste, nav, premier, courbes, milieu: coins() };
  });
  assert.deepEqual(r, { liste: [true, 1], nav: [false, 0], premier: [true, false], courbes: true, milieu: [false, false] });
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : les séances de plus de 90 jours arrivent après l’ouverture, dans tous les clubs et sur un appareil déjà ouvert', async () => {
  const ctx = await browser.newContext(), page = await ctx.newPage(), errs = [], vus = [];
  page.on('pageerror', e => errs.push(e.message));
  const jour = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), vieux = jour(300), recent = jour(20);
  const cours = (id, d, coach) => ({ coll: 'cours', id, data: { type: 'train', name: 'Cours ' + id, sport: 'Padel', once: d, h: '10 h 30', dur: '1 h', coach, ext: ['e1'], mem: [] } });
  const seance = (id, d) => ({ coll: 'seance', id: id + '.' + d, data: { g: id, d, pres: { e1: 'P' } } });
  let panne = true;
  await page.route('**/api/**', r => {
    const u = r.request().url(), k = (u.match(/\/c\/(k\d)\//) || [])[1], moi = 'moi' + k;
    if (/\/ram\/clubs$/.test(u)) return r.fulfill({ json: { clubs: ['k1', 'k2'].map(id => ({ id, name: 'Club ' + id, role: 'coach', key: 'moi' + id, main: id === 'k1' })) } });
    if (/\/histo/.test(u)) {
      vus.push(k);
      return panne ? r.fulfill({ status: 503, json: { error: 'Indisponible' } }) : r.fulfill({ json: { items: [cours('v' + k, vieux, moi), seance('v' + k, vieux)] } });
    }
    if (/\/sync/.test(u)) {
      const debut = /since=0/.test(u);
      return r.fulfill({ json: { me: { key: moi, role: 'coach' }, roles: [], rev: 5, histoAvant: debut ? jour(90) : undefined, items: debut ? [{ coll: 'eleve', id: 'e1', data: { n: 'Zoé Essai', coach: moi } }, cours('r' + k, recent, moi), seance('r' + k, recent)] : [] } });
    }
    return r.fulfill({ json: {} });
  });
  const liste = () => page.evaluate(([a, b]) => DJ.M.partout(a, b, 'moi', true).map(x => x.g.name).sort(), [jour(330), jour(1)]);
  await page.goto(B + '/club/dojo.html');
  await page.waitForFunction(() => window.DJ && DJ.D.rev && DJ.D.autres.size === 1);
  await page.waitForTimeout(2500);
  assert.deepEqual(await liste(), ['Cours rk1', 'Cours rk2'], 'l’historique ne répond pas : le récent est là');
  // l'appareil a gardé une copie sans l'historique : à la réouverture, il le demande et le complète
  panne = false;
  await page.reload();
  await page.waitForFunction(() => window.DJ && DJ.D.histo && [...DJ.D.autres.values()].every(a => a.histo));
  assert.deepEqual(await liste(), ['Cours rk1', 'Cours rk2', 'Cours vk1', 'Cours vk2']);
  assert.equal(await page.evaluate(() => DJ.M.historique('e1').length), 2, 'la fiche de l’élève aussi');
  // et une fois complet, il ne le redemande plus
  await page.waitForTimeout(2500);
  const n = vus.length;
  await page.reload();
  await page.waitForFunction(() => window.DJ && DJ.D.rev && DJ.D.histo);
  await page.waitForTimeout(1000);
  assert.equal(vus.length, n);
  assert.equal((await liste()).length, 4);
  // le bouton des Réglages relit tout, et dit combien de séances sont là
  for (const [l, h] of [[360, 780], [1280, 900]]) {
    await page.setViewportSize({ width: l, height: h });
    await page.evaluate(() => (location.hash = '#/reglage/compte'));
    await page.getByRole('button', { name: 'Synchroniser l’historique' }).waitFor();
    assert.match(await page.textContent('#dj-page'), /4 séances passées depuis le/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse à ' + l);
  }
  await page.getByRole('button', { name: 'Synchroniser l’historique' }).click();
  await page.waitForFunction(() => document.body.textContent.includes('Historique à jour'), null, { timeout: 15000 });
  assert.ok(vus.length >= n + 2, 'les deux clubs sont relus');
  assert.equal((await liste()).length, 4);
  if (process.env.VUE) await page.screenshot({ path: process.env.VUE });
  assert.deepEqual(errs, []);
  await ctx.close();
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
    DJ.aller('dossier', 'ancien/seances'); await w(400);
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

for (const [appli, objet, nom, id] of [['dojo', 'DJ', 'reglage', 'apparence'], ['pista', 'PI', 'reglage', 'apparence'], ['buvette', 'BV', 'reglage', 'apparence']])
  test(`nouvelle /${appli} : arrière-plan et effets se règlent, restent, et laissent le texte lisible`, async () => {
    const { page, errs } = await ouvrir(appli, objet, 360, nom);
    const r = await page.evaluate(async ([o, nom, id, appli]) => {
      const w = ms => new Promise(ok => setTimeout(ok, ms)), $ = s => document.querySelector(s);
      window[o].aller(nom, id); await w(400);
      const avant = document.querySelectorAll('body > .ambiance > .ambiance__couche').length;
      $('[data-ambiance-inter="fond"]').click(); $('[data-ambiance-motif="vagues"]').click();
      const c = $('[data-ambiance-force="fond"]'), op = v => { c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); return +getComputedStyle($('.ambiance__motif')).opacity; };
      const zero = op(0), plein = op(100);
      document.querySelectorAll('[data-ambiance-inter]:not([data-ambiance-inter="fond"])').forEach(x => x.click());
      const garde = JSON.parse(localStorage.getItem(appli + '-ambiance'));
      return { avant, zero, discret: plein > 0 && plein <= 0.2, couches: document.querySelectorAll('body > .ambiance > .ambiance__couche').length, garde: garde.fond, large: document.documentElement.scrollWidth };
    }, [objet, nom, id, appli]);
    assert.deepEqual(r, { avant: 0, zero: 0, discret: true, couches: 7, garde: { on: true, id: 'vagues', force: 100 }, large: 360 });
    await page.reload(); await page.waitForSelector('h1');
    assert.equal(await page.locator('body > .ambiance > .ambiance__couche').count(), 7, 'le choix est gardé');
    // sous l'en-tête : le même fond au même endroit, jamais un aplat de couleur
    assert.deepEqual(await page.evaluate(() => { const v = s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, [...e.children].map(c => c.className + c.getAttribute('style'))]; }, avant = getComputedStyle(document.querySelector('.entete'), '::before').content; return [avant, JSON.stringify(v('.effaceur > .ambiance')) === JSON.stringify(v('body > .ambiance'))]; }), ['none', true]);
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

/* ---------- Réglages : la même structure dans les deux applis ---------- */
const PAGES_REGLAGES = {
  dojo: ['profil', 'clubs', 'reservation', 'horaires', 'agendas', 'google', 'abonnement', 'occupe', 'calendly', 'notifications', 'apparence', 'compte'],
  pista: ['profil', 'club', 'durees', 'logos', 'tv', 'modeles', 'notifications', 'apparence', 'compte'],
  buvette: ['trophees', 'jeu', 'famille', 'infos', 'favoris', 'cotisation', 'notifications', 'apparence', 'compte']
};
for (const [appli, objet] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']])
  test(`nouvelle /${appli} : chaque réglage s'ouvre au téléphone et à côté de la liste sur ordinateur`, async () => {
    for (const [l, h] of [[360, 780], [1280, 900]]) {
      const { page, errs } = await ouvrir(appli, objet, l, 'reglages');
      await page.setViewportSize({ width: l, height: h });
      const r = await page.evaluate(async ([o, pages, grand, index, nom]) => {
        const w = ms => new Promise(ok => setTimeout(ok, ms)), rates = [];
        const titres = [...document.querySelectorAll(index + ' ' + nom)].map(x => x.textContent);
        for (const id of pages) {
          window[o].aller('reglage', id); await w(180);
          const p = document.querySelector('.reglages__page');
          if (!p || p.innerText.trim().length < 20) rates.push(id + ' vide');
          if (document.documentElement.scrollWidth > innerWidth) rates.push(id + ' déborde');
          if (document.querySelectorAll(index + ' [aria-selected="true"]').length !== (grand ? 1 : 0)) rates.push(id + ' liste');
        }
        return { titres, rates };
      }, [objet, PAGES_REGLAGES[appli], l > 1000, ...(appli === 'buvette' ? ['#bv-page .repertoire', '.repertoire__titre'] : ['.reglages__index', '.reglages__nom'])]);
      assert.deepEqual(r, { titres: appli === 'buvette' ? ['Mon club', 'L’appli'] : ['Moi', appli === 'dojo' ? 'Mes cours' : 'Mes tournois', 'Cette appli'], rates: [] });
      assert.deepEqual(errs, []);
    }
  });

test('nouvelle /Dojo : disponibilités, un jour se règle et se copie sur d’autres', async () => {
  for (const l of [360, 1280]) {
    const { page, errs } = await ouvrir('dojo', 'DJ', l, 'aujourdhui');
    if (l > 1000) await page.setViewportSize({ width: l, height: 900 });
    const r = await page.evaluate(async () => {
      const w = ms => new Promise(ok => setTimeout(ok, ms)), $ = s => document.querySelector(s), D = DJ.D;
      D.offres = Object.assign({}, D.offres, { dispos: [{ jour: 1, du: '17:00', au: '21:00', lieu: 'Court 1' }, { jour: 3, du: '14:00', au: '19:00' }], conges: [] });
      const jours = () => D.offres.dispos.map(x => [x.jour, x.du, x.au, x.lieu || ''].join(' ')).sort();
      const ouvrirJour = async j => { $('.dj-sem__jour[data-j="' + j + '"]').click(); await w(300); };
      const poser = (n, v) => { const i = $('[data-jour-dispo] [name="' + n + '"]'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); };
      const envoyer = async () => { $('[data-jour-dispo]').requestSubmit(); await w(500); };
      DJ.aller('reglage', 'horaires'); await w(400);
      const total = $('.dj-sem__total').textContent;
      // l'heure de fin avant le début, puis deux plages qui se chevauchent : rien n'est enregistré
      await ouvrirJour(1); poser('au0', '16:00'); await envoyer();
      const inverse = jours().length === 2 && !!$('[data-jour-dispo]');
      poser('au0', '21:00'); $('[data-a="ajouterPlage"]').click(); await w(200); poser('du1', '18:00'); poser('au1', '20:00'); await envoyer();
      const chevauche = jours().length === 2;
      // une plage le matin, la même journée le mardi : le lieu suit
      poser('du1', '09:00'); poser('au1', '12:00'); $('[data-a="aussiLe"][data-j="2"]').click(); await w(200);
      const bouton = Socle.envoi($('[data-jour-dispo]')).textContent.trim();
      await envoyer();
      const deux = jours(); await w(800);
      await ouvrirJour(3); $('[data-dispo-on]').click(); await w(200); await envoyer();
      const sans = jours().some(x => x[0] === '3');
      // vacances : ajoutées, modifiées, supprimées
      await w(800); $('[data-a="nouveauConge"]').click(); await w(300); $('[data-offre="conge"]').requestSubmit(); await w(500);
      $('[data-a="nouveauConge"][data-i="0"]').click(); await w(300); $('[data-offre="conge"] [name="nom"]').value = 'Noël'; $('[data-offre="conge"]').requestSubmit(); await w(500);
      const conges = D.offres.conges.map(c => c.nom);
      $('[data-a="nouveauConge"][data-i="0"]').click(); await w(300); $('[data-a="retirerConge"]').click(); await w(400);
      return { total, inverse, chevauche, bouton, deux, sans, conges, fin: D.offres.conges.length, large: document.documentElement.scrollWidth <= innerWidth };
    });
    assert.deepEqual(r, {
      total: '9 h', inverse: true, chevauche: true, bouton: 'Enregistrer 2 jours',
      deux: ['1 09:00 12:00 Court 1', '1 17:00 21:00 Court 1', '2 09:00 12:00 Court 1', '2 17:00 21:00 Court 1', '3 14:00 19:00 '],
      sans: false, conges: ['Noël'], fin: 0, large: true
    });
    assert.deepEqual(errs, []);
  }
});

test('nouvelle /Dojo : la fiche garde la saisie si l’écran se redessine, annule ou enregistre', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'aujourdhui');
  await page.evaluate(() => { DJ.D.modifier('member', DJ.D.moi, m => (m.pro = { autre: 'garde' })); DJ.aller('reglage', 'profil'); });
  const barre = page.locator('[data-barre="fichePro"]');
  // chaque bloc s'ouvre par son crayon, et le reste quand l'écran se redessine
  await page.click('[data-bloc-prof="qui"] > summary');
  await page.waitForSelector('[name="dip"]');
  assert.equal(await barre.isVisible(), false);
  await page.fill('[name="dip"]', 'Diplôme essai');
  await page.locator('[name="on"]').evaluate(i => i.click());
  assert.match(await barre.textContent(), /2 changements/);
  await page.waitForFunction(() => (document.querySelector('.prof-affiche p') || {}).textContent === 'Diplôme essai');   // l'affiche suit la saisie
  await page.evaluate(() => DJ.redessiner());
  await page.waitForTimeout(300);
  assert.equal(await page.inputValue('[name="dip"]'), 'Diplôme essai');
  await page.click('[data-reglages-annuler]');
  await page.waitForTimeout(300);
  assert.equal(await page.inputValue('[name="dip"]'), '');
  await page.fill('[name="dip"]', 'Diplôme essai');
  await page.locator('[name="on"]').evaluate(i => i.click());
  await page.click('[data-barre] [type="submit"]');
  await page.waitForFunction(() => DJ.D.get('member', DJ.D.moi).pro.dip === 'Diplôme essai');
  const pro = await page.evaluate(() => DJ.D.get('member', DJ.D.moi).pro);
  assert.deepEqual([pro.on, pro.autre], [true, 'garde']);
  await page.waitForTimeout(300);
  assert.equal(await barre.isVisible(), false);
  assert.deepEqual(errs, []);
});

test('nouvelle /Pista : profil, terrains, durées, logos et écran TV repris dans chaque tournoi', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 360, 'reglages');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), $ = s => document.querySelector(s), appels = [];
    // le serveur est joué ici
    let profil = { club: 'Club Essai', autre: 'garde', durations: { A: 90 }, courts: [{ name: 'Central', start: '09:00' }, { name: 'Court 2', start: '10:00' }] };
    PI.vers = async (u, corps) => {
      appels.push((corps ? 'POST ' : 'GET ') + u);
      if (u === '/api/profile') { if (corps) profil = corps.profile; return { profile: JSON.parse(JSON.stringify(profil)) }; }
      return { user: corps };
    };
    PI.D.mode = 'live'; PI.D.moi = { first: 'Jo', last: 'Essai', jaTitles: ['JAP1'] };
    const poser = (n, v) => { const i = $('.reglages__page [name="' + n + '"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
    const envoyer = async () => { $('.reglages__page [data-garde]').requestSubmit(); await w(400); };
    const page = async id => { PI.aller('reglage', id); await w(400); };
    await page('profil'); poser('first', 'Joe'); poser('ja', 'Joe Essai'); await envoyer();
    const moi = [PI.D.moi.first, PI.D.moi.jaTitles.join(), profil.ja, profil.autre];
    await page('club'); $('[data-a="ajouterTerrainDefaut"]').click(); await w(200); poser('tn2', 'Annexe'); $('[data-a="retirerTerrainDefaut"][data-i="1"]').click(); await w(200); await envoyer();
    const terrains = profil.courts.map(c => c.name + ' ' + c.start);
    await page('durees'); $('[data-a="changerDuree"][data-k="A"][data-de="5"]').click(); await envoyer();
    await page('logos'); $('[data-a="partenaire"]').click(); await w(300); $('#pi-panneau [name="nom"]').value = 'Partenaire Un'; $('[data-a="garderPartenaire"]').click(); await w(400);
    await page('tv'); poser('cobg', '#112233'); await w(50);
    const apercu = $('.pi-apercu-tv').style.getPropertyValue('--tv-fond'); await envoyer();
    return { moi, terrains, duree: profil.durations.A, part: profil.sponsors.map(s => s.name), apercu, tv: profil.colors.bg, club: profil.club, large: document.documentElement.scrollWidth };
  });
  assert.deepEqual(r, { moi: ['Joe', 'JAP1', 'Joe Essai', 'garde'], terrains: ['Central 09:00', 'Annexe 09:00'], duree: 95, part: ['Partenaire Un'], apercu: '#112233', tv: '#112233', club: 'Club Essai', large: 360 });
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
    const index = [...document.querySelectorAll('.reglages__page a.ligne')].map(a => a.hash.split('/').pop() + (/À relier/.test(a.innerText) ? ' -' : ''));
    DJ.aller('reglage', 'google'); await w(300);
    const compte = page().innerText.includes('service@exemple.test');
    await envoyer('googleAgenda', 'cal', 'cours@group.calendar.google.com');
    const relie = /Agenda relié/.test(page().innerText);
    $('[name="agendaCalendly"]').click(); await w(200);
    DJ.aller('reglage', 'occupe'); await w(300);
    await envoyer('ical', 'url', 'https://calendar.google.com/prive.ics');
    const refuse = offres.icals.length; await w(800); // la garde contre le double appui
    await envoyer('ical', 'url', 'https://calendar.google.com/secret-abc.ics');
    const res = { index, compte, relie, calendly, refuse, icals: offres.icals.length, lu: /4 événements/.test(page().innerText), secret: document.body.innerHTML.includes('secret-abc'), patch: appels.includes('PATCH /api/coach/google-agenda'), large: document.documentElement.scrollWidth };
    $('[data-a="retirerIcal"]').click(); await w(200); $('#dj-fenetre .bouton--danger').click(); await w(300);
    DJ.aller('reglage', 'agendas'); await w(300);
    if (!/Relié/.test(document.querySelector('.reglages__page').innerText)) throw new Error('l’index dit ce qui est relié');
    $('.reglages__page a[href$="google"]').click(); await w(300);
    $('[data-a="delierGoogle"]').click(); await w(200); $('#dj-fenetre .bouton--danger').click(); await w(300);
    return { ...res, fin: [cal, offres.icals.length] };
  });
  assert.deepEqual(r, { index: ['google -', 'abonnement', 'occupe -', 'calendly -'], compte: true, relie: true, calendly: true, refuse: 0, icals: 1, lu: true, secret: false, patch: true, large: 360, fin: ['', 0] });
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : page de réservation, adresse personnalisée et club choisi', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'aujourdhui');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), D = DJ.D, $ = s => document.querySelector(s);
    let offres = Object.assign({}, D.offres, { page: 'k2' });
    D.mode = 'live'; D.offres = offres;
    D.clubs = [{ id: 'k1', name: 'Club Un', role: 'coach', key: 'u1', main: true }, { id: 'k2', name: 'Club Deux', role: 'bureau', key: 'u2' }, { id: 'k3', name: 'Simple adhérent', role: 'membre', key: 'u3' }];
    D.club = 'k1';
    D.api = async (u, corps) => {
      if (u.endsWith('nom-reservation')) { if (corps.nom === 'Pris') throw Object.assign(new Error('Ce nom est déjà pris.'), { status: 409, propose: 'pris-2' }); offres = { ...offres, nom: 'sarah-benali' }; return { nom: 'sarah-benali', ancien: '' }; }
      if (corps) offres = { ...corps.formules, nom: offres.nom };
      return { formules: offres };
    };
    const inter = () => $('[name="pagePublique"]'), adresse = () => $('.dj-adresse').textContent.trim().replace(location.host, ''), choisi = () => $('[data-a="clubResa"][aria-checked="true"]').dataset.id;
    DJ.aller('reglage', 'reservation'); await w(400);
    const avant = [inter().checked, choisi(), adresse(), document.querySelectorAll('[data-a="clubResa"]').length];
    $('[data-a="clubResa"][data-id="k1"]').click(); await w(300);
    const apres = [offres.page, choisi(), adresse()];
    const f = () => $('[data-form="nomResa"]');
    f().nom.value = 'Pris'; f().requestSubmit(); await w(300);
    const refus = /pris-2/.test(document.body.innerText); await w(800);
    f().nom.value = 'Sarah Bénali'; f().nom.dispatchEvent(new Event('input', { bubbles: true }));
    const apercu = $('[data-apercu-adresse]').textContent.endsWith('/reservation/sarah-benali');
    f().requestSubmit(); await w(300);
    const perso = adresse();
    inter().click(); await w(300);
    const fermee = [offres.page || '', choisi()];
    $('[data-a="clubResa"][data-id="k2"]').click(); await w(300);
    const encoreFermee = offres.page || '';
    inter().click(); await w(300);
    return { avant, apres, refus, apercu, perso, fermee, encoreFermee, rouverte: offres.page, large: document.documentElement.scrollWidth };
  });
  assert.deepEqual(r, { avant: [true, 'k2', '/r/k2/u2', 2], apres: ['k1', 'k1', '/r/k1/u1'], refus: true, apercu: true, perso: '/reservation/sarah-benali', fermee: ['', 'k1'], encoreFermee: '', rouverte: 'k2', large: 360 });
  assert.deepEqual(errs, []);
});
test('clic sous la souris : le survol reste jusqu’à l’arrivée de la pastille, sans troisième couleur', async () => {
  for (const [appli, objet, ecran, item, actif] of [
    ['dojo', 'DJ', 'aujourdhui', '.laterale .lien-menu', 'aria-current'],
    ['pista', 'PI', 'tournois', '.laterale .lien-menu', 'aria-current'],
    ['dojo', 'DJ', 'eleves', '.dj-eleves__liste a.ligne', 'aria-selected']
  ]) {
    const { page, errs } = await ouvrir(appli, objet, 1280, ecran);
    await page.waitForTimeout(500);
    if (actif === 'aria-selected') { await page.locator(item).first().click(); await page.waitForTimeout(600); }
    const cible = page.locator(item).nth(2), b = await cible.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(400);
    // la couleur de l'élément sous la souris et la présence de la pastille, à chaque image
    await page.evaluate(([x, y, item]) => {
      window.__vus = [];
      const lire = () => {
        const el = document.elementsFromPoint(x, y).map(e => e.closest(item)).find(Boolean), p = document.querySelector('.glisse');
        __vus.push([el ? getComputedStyle(el).backgroundColor : 'absent', p ? getComputedStyle(p).backgroundColor : '']);
        window.__suite = requestAnimationFrame(lire);
      };
      lire();
    }, [b.x + b.width / 2, b.y + b.height / 2, item]);
    await page.waitForTimeout(100);
    await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up(); await page.waitForTimeout(700);
    const r = await page.evaluate(() => (cancelAnimationFrame(__suite), __vus)), nom = appli + ' ' + ecran, fin = r.at(-1)[0];
    const suite = r.map(v => v[0]).filter((c, i, l) => c !== l[i - 1]);
    assert.equal(r.some(v => v[1]), actif === 'aria-selected', nom + ' : la pastille glisse dans les listes, pas dans le menu');
    assert.equal(suite.length, 2, nom + ' : l’actif se distingue du survol');
    assert.ok(suite.length <= 2, nom + ' : du survol à la sélection, rien d’autre : ' + suite.join(' | '));
    assert.ok(!suite.includes('rgba(0, 0, 0, 0)'), nom + ' : jamais transparent');
    if (actif === 'aria-selected') assert.deepEqual([...new Set(r.map(v => v[1]).filter(Boolean))], [fin], nom + ' : la pastille a la couleur d’arrivée');
    assert.deepEqual(errs, []);
    await page.close();
  }
});

test('fiches à onglets : même largeur sur un onglet long et un onglet court', async () => {
  // Playwright cache les barres de défilement : on les montre, comme dans le vrai navigateur d'un ordinateur
  const nav = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const page = await nav.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(`${B}/club/dojo.html#/groupes`);
    await page.waitForFunction(() => window.DJ && DJ.D.mode === 'demo' && document.querySelector('a[href*="#/groupe/"]'));
    const r = await page.evaluate(async () => {
      const w = ms => new Promise(ok => setTimeout(ok, ms)), out = {}, l = [document.querySelector('a[href*="#/groupe/"]').getAttribute('href').replace('#/groupe/', '#/dossiergroupe/') + '/seances', '#/argent'];
      for (const h of l) {
        location.hash = h; await w(500); out[h] = { larg: [], haut: [] };
        for (let i = 0; i < document.querySelectorAll('.dossier__onglet').length; i++) {
          document.querySelectorAll('.dossier__onglet')[i].click(); await w(400);
          out[h].larg.push(document.querySelector('.dossier__panneau').offsetWidth);
          const col = document.querySelector('.dossier__panneau').closest('.colonnes > *') || document.documentElement; // côte à côte, c'est la colonne qui défile
          out[h].haut.push(col.scrollHeight > col.clientHeight);
        }
      }
      return out;
    });
    for (const [h, { larg, haut }] of Object.entries(r)) {
      assert.equal(new Set(haut).size, 2, h + ' : un onglet long et un court');
      assert.equal(new Set(larg).size, 1, h + ' : ' + larg.join(', '));
    }
  } finally { await nav.close(); }
});

test('toucher : l’élément s’active sans attendre un contenu long, et rien ne clignote sous une seconde', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 1280, 'eleves');
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(ok => setTimeout(ok, ms)), $ = (s, i = 0) => document.querySelectorAll(s)[i], out = {};
    // un contenu volontairement long à préparer
    const e = DJ.ECRANS.eleves, vrai = e.corps; let dessins = 0;
    e.corps = id => { const t = performance.now(); while (performance.now() - t < 120); dessins++; return vrai(id); };
    $('.dj-eleves__liste a.ligne', 0).click(); await w(700);
    $('[data-a="eleveOnglet"][data-id="seances"]').click(); await w(700);
    dessins = 0;
    $('.dossier__onglet', 1).click();
    out.onglet = [$('.dossier__onglet', 1).getAttribute('aria-selected'), !!$('.glisse--onglet'), dessins];
    await w(80); out.squelette = [!!$('.dossier__panneau .squelette'), dessins];
    await w(700); out.contenu = [!!$('.squelette'), dessins, $('.dossier__onglet', 1).getAttribute('aria-selected')];
    dessins = 0;
    $('.dj-eleves__liste a.ligne', 2).click();
    out.ligne = [$('.dj-eleves__liste a.ligne', 2).getAttribute('aria-selected'), dessins];
    await w(80); out.fiche = [!!$('.dj-deux > .squelette, .dj-deux > :last-child .squelette'), dessins];
    await w(700); out.fini = [!!$('.squelette'), dessins];
    $('.lien-menu[href="#/groupes"]').click();
    out.menu = [...document.querySelectorAll('.lien-menu[aria-current="page"]')].map(x => x.getAttribute('href'));
    await w(400); out.ecran = DJ.S.vue; e.corps = vrai;
    return out;
  });
  assert.deepEqual(r, { onglet: ['true', true, 0], squelette: [false, 0], contenu: [false, 1, 'true'], ligne: ['true', 0], fiche: [false, 0], fini: [false, 1], menu: ['#/groupes'], ecran: 'groupes' });
  assert.deepEqual(errs, []);
});

test('ouverture : une panne se dit, la démonstration est réservée aux appareils non connectés', async () => {
  for (const [appli, objet, api] of [['dojo', 'DJ', '**/api/ram/clubs'], ['pista', 'PI', '**/api/tournaments']]) {
    for (const [panne, mode] of [[r => r.abort(), 'erreur'], [r => r.fulfill({ status: 503, body: '{}' }), 'erreur'], [r => r.fulfill({ status: 401, body: '{}' }), 'demo']]) {
      const page = await (await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' })).newPage();
      await page.route(api, panne);
      await page.goto(`${B}/club/${appli}.html`);
      await page.waitForFunction(o => window[o] && !['chargement', undefined].includes(window[o].D.mode), objet);
      await page.waitForTimeout(300);
      const r = await page.evaluate(o => [window[o].D.mode, document.body.innerText, document.documentElement.scrollWidth], objet);
      assert.equal(r[0], mode, appli);
      assert.match(r[1], mode === 'demo' ? /pas connecté sur cet appareil/ : /Réessayer/, appli);
      assert.equal(r[2], 360);
      await page.close();
    }
  }
  // un réseau qui accroche une fois : le second essai suffit
  const page = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(); let n = 0;
  await page.route('**/api/ram/clubs', r => n++ ? r.fulfill({ status: 401, body: '{}' }) : r.abort());
  await page.goto(`${B}/club/dojo.html`);
  await page.waitForFunction(() => window.DJ && DJ.D.mode === 'demo');
  await page.close();
});

test('/Dojo sur téléphone : une carte de séance aux noms longs ne dépasse jamais de l’écran', async () => {
  for (const w of [320, 360, 390]) {
    const { page, errs } = await ouvrir('dojo', 'DJ', w, 'aujourdhui');
    const r = await page.evaluate(() => {
      const M = DJ.M, nom = M.nom;
      M.nom = k => 'Maximilienne de La Rochefoucauld-Montmorency ' + nom(k);
      const carte = DJ.carteSeance;
      DJ.carteSeance = (x, l) => carte(Object.assign({}, x, { g: Object.assign({}, x.g, { name: 'Perfectionnementintensifcompétition du mercredi' }), lieu: 'Complexe sportif intercommunal, terrain couvert numéro 12' }), l);
      DJ.redessiner();
      // certains jours, la démonstration n'a pas de séance : on pose une carte de la semaine
      return new Promise(ok => setTimeout(() => { if (!document.querySelector('.dj-seance')) document.getElementById('dj-page').insertAdjacentHTML('beforeend', DJ.carteSeance(M.seances(DJ.auj(), DJ.plus(DJ.auj(), 7))[0])); ok({ n: document.querySelectorAll('.dj-seance').length, trop: document.documentElement.scrollWidth - innerWidth, cartes: [...document.querySelectorAll('.dj-seance, .dj-seance *')].filter(e => e.getBoundingClientRect().right > innerWidth + 0.5).length }); }, 400));
    });
    assert.ok(r.n > 0, 'une séance affichée');
    assert.deepEqual([w, r.trop, r.cartes], [w, 0, 0]);
    assert.deepEqual(errs, []);
    await page.context().close();
  }
});

test('menu d’ordinateur : logo toujours visible, flèche dans l’en-tête qui se retourne', async () => {
  for (const [app, ns] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']]) for (const w of [820, 1280]) {
    const { page, errs } = await ouvrir(app, ns, w, '');
    const lire = () => page.evaluate(() => {
      const c = s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, d: r.right, m: r.x + r.width / 2, l: r.width }; };
      const l = c('.laterale'), g = c('.laterale__logo svg'), b = c('.entete__menu'), el = document.querySelector('.entete__menu');
      return { plie: document.querySelector('.laterale').hasAttribute('data-repliee'), logo: g.l > 20 && g.x >= l.x && g.d <= l.d, centre: Math.abs(g.m - l.m) < 1.5, aCote: b.x >= l.d && b.x < l.d + 48,
        gauche: new DOMMatrix(getComputedStyle(el.querySelector('.picto')).transform).a < 0, nom: el.getAttribute('aria-label'), large: document.documentElement.scrollWidth <= innerWidth };
    });
    for (let k = 0; k < 2; k++) {
      const r = await lire();
      assert.deepEqual([r.logo, r.centre, r.aCote, r.gauche, r.nom, r.large], [true, r.plie, true, !r.plie, r.plie ? 'Agrandir le menu' : 'Réduire le menu', true], app + w);
      await page.click('.entete__menu');
      await page.waitForTimeout(500);
      assert.notEqual((await lire()).plie, r.plie);
    }
    assert.deepEqual(errs, []);
    await page.context().close();
  }
});

test('/Pista : la télécommande TV propose toutes les vues, le défilement et le stream', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 360, 'tv');
  assert.equal(await page.locator('.pi-tv-vue').count(), 10);
  for (const v of ['classif', 'draw', 'info', 'stats', 'month']) {
    await page.click(`[data-vue="${v}"]`);
    await page.waitForFunction(x => PI.D.T.display.tv === x, v);
    await page.waitForTimeout(850);
  }
  await page.click('.pi-tv-defile summary');
  await page.check('[data-defile="info"]');
  await page.waitForFunction(() => PI.D.T.display.rotateV2 && PI.D.T.display.rotateViews.includes('info') && PI.D.T.display.rotateViews.includes('classif'));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.pi-tv-defile[open]').count(), 1);
  await page.fill('[data-tv-reglage="rotateSec"]', '30');
  await page.selectOption('[data-tv-reglage="overlay"]', 'transparent');
  await page.waitForFunction(() => PI.D.T.display.rotateSec === 30 && PI.D.T.display.overlay === 'transparent');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  assert.deepEqual(errs, []);
});

/* ---------- pages publiques aux adresses habituelles ---------- */
const publique = async (chemin, width = 360, prepare) => {
  const page = await (await browser.newContext({ viewport: { width, height: 760 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  if (prepare) await prepare(page);
  await page.goto(B + chemin);
  return { page, errs, deborde: () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth) };
};
const jourDans = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('présentations de /Dojo, /Pista et /Buvette : tout s’affiche, sans déborder, du téléphone à l’ordinateur', async () => {
  await Promise.all(['/', '/club/accueil-dojo.html', '/club/accueil-buvette.html'].flatMap(c => [320, 360, 768, 1440].map(async w => {
    const { page, errs, deborde } = await publique(c, w);
    assert.equal(await deborde(), 0, `${c} à ${w} px`);
    // chaque bloc finit par apparaître au défilement, chaque image se charge
    const r = await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 40)))); }   // deux images dessinées : l’observateur a vu chaque bloc
      await new Promise(ok => setTimeout(ok, 900));
      return { caches: [...document.querySelectorAll('[data-vient]')].filter(e => getComputedStyle(e).opacity !== '1').length, images: [...document.images].filter(i => !i.naturalWidth).map(i => i.src), pictos: [...document.querySelectorAll('svg[data-picto]')].filter(s => !s.childElementCount).length };
    });
    assert.deepEqual(r, { caches: 0, images: [], pictos: 0 }, `${c} à ${w} px`);
    assert.deepEqual(errs, []);
  })));
});

test('connexion : chaque adresse ouvre son écran, le retour reste chez nous', async () => {
  await Promise.all([['/connexion', 'Content de te revoir'], ['/inscription', 'Créer un compte'], ['/mot-de-passe-oublie', 'Mot de passe oublié'], ['/reinitialiser?t=essai', 'Nouveau mot de passe']].map(async ([c, titre]) => {
    const { page, errs, deborde } = await publique(c);
    await page.waitForFunction(t => document.querySelector('h1')?.textContent === t, titre);
    assert.equal(await deborde(), 0, c);
    assert.deepEqual(errs, []);
  }));
  // une adresse de retour étrangère est ignorée, même déguisée ; une page du site est suivie
  for (const [retour, attendu] of [['//exemple.invalid/x', '/dashboard'], ['/\\exemple.invalid/x', '/dashboard'], ['https://exemple.invalid/', '/dashboard'], ['javascript:alert(1)', '/dashboard'], ['/ecran/lier?c=ABCD', '/ecran/lier']]) {
    let vers = '';
    const { page } = await publique('/connexion?retour=' + encodeURIComponent(retour), 360, async p => {
      await p.route('**/api/auth/login', r => r.fulfill({ json: { ok: true } }));
      await p.route(u => ['/dashboard', '/ecran/lier'].includes(u.pathname) || u.hostname === 'exemple.invalid', r => { vers = new URL(r.request().url()); r.fulfill({ contentType: 'text/html', body: 'ok' }); });
    });
    await page.fill('[name=email]', 'essai@exemple.invalid');
    await page.fill('[name=password]', 'essai-essai');
    await page.click('[type=submit]');
    await page.waitForFunction(() => location.pathname !== '/connexion');
    assert.equal(vers.hostname + vers.pathname, '127.0.0.1' + attendu, retour);
  }
});

test('réservation : /r/<club>/<enseignant> et /reservation/<nom>, du choix à la confirmation, au-delà de quatre semaines', async () => {
  const envois = [], demandes = [];
  const prepare = async p => {
    await p.route('**/api/public/resa/**', r => {
      const u = new URL(r.request().url()), quoi = u.pathname.split('/').pop();
      if (quoi === 'nom') return r.fulfill({ json: u.searchParams.get('n') === 'ancien-nom' ? { redirect: '/reservation/sarah' } : { c: 'c1', k: 'k1' } });
      if (quoi === 'moi') return r.fulfill({ json: { connecte: false } });
      if (quoi === 'reserver') { envois.push(r.request().postDataJSON()); return r.fulfill({ json: { id: 'r1', d: envois.at(-1).d, h: '9 h', dur: '1 h', nom: 'Cours', mail: 'essai@exemple.invalid', coach: 'Sarah Benali', annuler: '/r/annuler?c=c1&id=r1&t=z' } }); }
      if (quoi === 'creneaux') {
        const de = u.searchParams.get('de'); demandes.push(de);
        const loin = de > jourDans(20);   // rien de libre avant la cinquième semaine
        return r.fulfill({ json: { coach: 'Sarah Benali', club: 'Club essai', formules: [{ id: 'f1', nom: 'Cours individuel', joueurs: 1, duree: 60, prix: 35, par: 'seance' }], jours: loin ? [{ d: jourDans(31), libres: [{ du: 540, au: 660 }] }] : [{ d: jourDans(1), libres: [] }] } });
      }
      return r.fulfill({ status: 404, json: { error: 'inconnu' } });
    });
  };
  const { page, errs, deborde } = await publique('/r/c1/k1', 360, prepare);
  await page.click('[data-a=versDates]');
  await page.click('[data-a=suite]');
  await page.click('.rs-heure');
  assert.deepEqual(demandes, [jourDans(0), jourDans(28)]);
  await page.click('[data-a=versInfos]');
  for (const [n, v] of [['prenom', 'Léa'], ['nom', 'Essai'], ['email', 'essai@exemple.invalid'], ['tel', '0600000000'], ['objectif', 'Reprise du revers']]) await page.fill(`[name=${n}]`, v);
  await page.check('[name=accord]');
  assert.equal(await deborde(), 0);
  await page.click('[type=submit]');
  await page.waitForFunction(() => /réservé/.test(document.querySelector('h1').textContent));
  assert.equal(envois.length, 1);
  assert.deepEqual([envois[0].c, envois[0].k, envois[0].d, envois[0].t], ['c1', 'k1', jourDans(31), 540]);
  assert.equal(new URL(page.url()).pathname, '/r/c1/k1');
  assert.deepEqual(errs, []);
  const b = await publique('/reservation/ancien-nom', 360, prepare);
  await b.page.waitForFunction(() => location.pathname === '/reservation/sarah' && document.querySelector('.rs-coach'));
});

test('réservation : lien de confirmation d’adresse et lien d’annulation reçus par e-mail', async () => {
  let essais = 0, annule = null;
  const prepare = async p => {
    await p.route('**/api/public/resa/**', r => {
      const quoi = new URL(r.request().url()).pathname.split('/').pop(), b = r.request().method() === 'POST' ? r.request().postDataJSON() : null;
      if (quoi === 'confirmer') { essais++; return r.fulfill({ json: b.password === 'bon-mot-de-passe' ? { ok: true } : { besoin: true, faux: !!b.password } }); }
      if (quoi === 'annuler') { annule = b; return r.fulfill({ json: { ok: true } }); }
      if (quoi === 'moi') return r.fulfill({ json: { connecte: true, verifie: true, email: 'essai@exemple.invalid', fiches: [{ id: 'e1', nom: 'Léa Essai', droits: [{ k: 'p|1', t: 'pack', nom: 'Pack 10 séances', reste: 3, faites: 6, total: 10, formule: 'f1', aVenir: [] }] }] } });
      return r.fulfill({ json: { coach: 'Sarah Benali', club: 'Club essai', formules: [], jours: [] } });
    });
  };
  const { page, errs, deborde } = await publique('/r/c1/k1?v=jeton-essai', 360, prepare);
  await page.fill('[name=password]', 'mauvais');
  await page.click('#f [type=submit]');
  await page.waitForFunction(() => /incorrect/.test(document.querySelector('#f').textContent));
  await page.waitForTimeout(850);
  await page.fill('[name=password]', 'bon-mot-de-passe');
  await page.click('#f [type=submit]');
  await page.waitForFunction(() => /Pack 10 séances/.test(document.body.innerText));
  assert.equal(essais, 3);
  assert.equal(new URL(page.url()).search, '', 'le jeton ne reste pas dans l’adresse');
  assert.equal(await deborde(), 0);
  assert.deepEqual(errs, []);
  const a = await publique('/r/annuler?c=c1&id=r1&t=z', 360, prepare);
  await a.page.click('[data-a=annulerCours]');
  await a.page.waitForFunction(() => /Cours annulé/i.test(document.body.innerText));
  assert.deepEqual(annule, { c: 'c1', id: 'r1', t: 'z' });
});

/* ---------- animations et ouverture instantanée (audit du 23/12/2026) ---------- */
const attendre = ms => new Promise(ok => setTimeout(ok, ms));
/* un contexte où le serveur est joué ici : r.clubs, r.sync… changent d'une ouverture à l'autre */
async function serveurJoue(objet) {
  const demo = await (await browser.newContext()).newPage();
  await demo.goto(`${B}/club/${objet === 'DJ' ? 'dojo' : 'pista'}.html`);
  await demo.waitForFunction(o => window[o] && window[o].D.mode === 'demo', objet);
  const donnees = await demo.evaluate(o => (o === 'DJ' ? DJ.DEMO() : { liste: PI.DEMO.tournois(), etat: PI.DEMO.etat(), id: PI.DEMO.ID }), objet);
  await demo.context().close();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }), page = await ctx.newPage(), errs = [], r = { retard: 0, donnees };
  page.on('pageerror', e => errs.push(e.message));
  const rendre = async (route, status, d) => { await attendre(r.retard); await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(d) }).catch(() => {}); };
  await page.route('**/api/**', route => rendre(route, 200, {}));
  return { page, errs, r, rendre };
}

test('/Dojo : la dernière visite s’affiche sans attendre le serveur, puis se met à jour', async () => {
  const { page, errs, r, rendre } = await serveurJoue('DJ'), d = r.donnees;
  const eleve = d.items.find(i => i.coll === 'eleve' && i.data.n);
  Object.assign(r, { clubs: [200, { clubs: [{ id: 'c1', name: 'Club Un', role: 'coach', key: d.moi }] }], items: d.items });
  await page.route('**/api/ram/clubs', x => rendre(x, ...r.clubs));
  await page.route('**/api/ram/c/c1/sync**', x => { r.vu = x.request().url(); return rendre(x, 200, { rev: 7, me: { key: d.moi, role: 'coach' }, roles: d.roles, items: r.items }); });
  await page.goto(`${B}/club/dojo.html#/eleves`);
  await page.waitForFunction(() => DJ.D.mode === 'live' && DJ.D.rev === 7);
  await page.waitForTimeout(2600); // gardé sur l'appareil
  const nom = eleve.data.n;
  assert.ok((await page.textContent('#dj-page')).includes(nom.split(' ')[0]));
  // seconde ouverture : le serveur met 2 s à répondre, et un élève a changé de nom
  r.retard = 2000; r.items = [{ coll: 'eleve', id: eleve.id, data: { ...eleve.data, n: 'Zoé Nouvelle' } }];
  await page.reload();
  await page.waitForFunction(() => window.DJ && DJ.D.mode === 'live' && document.querySelector('.ligne'), null, { timeout: 1500 });
  assert.ok((await page.textContent('#dj-page')).includes(nom.split(' ')[0]), 'les données gardées sont là avant la réponse');
  assert.equal(await page.locator('#dj-page .squelette').count(), 0);
  await page.waitForFunction(() => document.querySelector('#dj-page').textContent.includes('Zoé Nouvelle'), null, { timeout: 8000 });
  assert.match(r.vu, /since=7$/, 'seulement ce qui a changé');
  // un autre compte s'est connecté : rien de l'ancien ne reste
  await page.waitForTimeout(2300);
  r.retard = 100; r.items = [];
  r.clubs = [200, { clubs: [{ id: 'c1', name: 'Club Un', role: 'coach', key: 'autre' }] }];
  await page.reload();
  await page.waitForFunction(() => DJ.D.mode === 'live' && /since=0/.test(performance.getEntriesByType('resource').map(e => e.name).join()));
  await page.waitForFunction(() => !document.querySelector('#dj-page').textContent.includes('Zoé Nouvelle'));
  // déconnecté : la démonstration, et la mémoire de l'appareil est vide
  r.clubs = [401, { error: 'Connecte-toi' }];
  await page.reload();
  await page.waitForFunction(() => DJ.D.mode === 'demo');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => Appareil.memoire.lire('dojo').then(x => !x)), true);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('/Pista : le tournoi du jour s’affiche sans attendre le serveur ni le direct', async () => {
  const { page, errs, r, rendre } = await serveurJoue('PI'), d = r.donnees;
  r.liste = [200, { tournaments: d.liste, presets: [], mine: [] }];
  await page.route('**/api/tournaments', x => rendre(x, ...r.liste));
  await page.route('**/api/t/*/events**', async x => { await attendre(r.retard); await x.fulfill({ status: 200, contentType: 'text/event-stream', body: 'data: ' + JSON.stringify({ rev: 3, state: d.etat }) + '\n\n' }).catch(() => {}); });
  await page.goto(`${B}/club/pista.html#/terrains`);
  await page.waitForFunction(() => PI.D.mode === 'live' && PI.D.T && document.querySelector('.pi-terrain'));
  await page.waitForTimeout(2000);
  r.retard = 2500;
  await page.reload();
  await page.waitForFunction(() => window.PI && PI.D.T && document.querySelector('.pi-terrain'), null, { timeout: 2000 });
  assert.equal(await page.evaluate(() => PI.D.connecte), false, 'le direct n’est pas encore là');
  assert.ok(!(await page.textContent('#pi-page')).includes('Hors ligne'), 'en route n’est pas hors ligne');
  await page.waitForTimeout(3500);
  r.retard = 0; r.liste = [401, {}];
  await page.reload();
  await page.waitForFunction(() => PI.D.mode === 'demo' && document.querySelector('h1'));
  assert.equal(await page.evaluate(() => Appareil.memoire.lire('pista').then(x => !x)), true);
  assert.deepEqual(errs, []);
  await page.context().close();
});

/* note chaque animation lancée : nom de l'élément, première étape, durée */
const espionner = page => page.addInitScript(() => {
  window.vues = [];
  const a = Element.prototype.animate;
  Element.prototype.animate = function (e, o) { window.vues.push({ c: this.className || this.tagName, p: o.pseudoElement || '', de: JSON.stringify(Array.isArray(e) ? e[0] : e), d: o.duration, id: this.id }); return a.call(this, e, o); };
});
async function anime(appli, objet, width, ecran, options = {}) {
  const page = await (await browser.newContext({ viewport: { width, height: 800 }, ...options })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await espionner(page);
  await page.goto(`${B}/club/${appli}.html#/${ecran}`);
  await page.waitForFunction(o => window[o] && window[o].D && window[o].D.mode === 'demo' && document.querySelector('h1'), objet);
  await page.waitForTimeout(700);
  const lire = async f => { await page.evaluate(() => (window.vues = [])); await f(); await page.waitForTimeout(600); return page.evaluate(() => window.vues); };
  return { page, errs, lire };
}

test('animations : cascade une fois, sens des écrans, fiche qui se déplie', async () => {
  const { page, errs, lire } = await anime('dojo', 'DJ', 390, 'aujourdhui');
  const un = await lire(() => page.evaluate(() => DJ.aller('eleves')));
  assert.ok(un.filter(v => /translateY\(12px\)/.test(v.de)).length >= 3, 'cascade à la première visite');
  const fiche = await lire(() => page.click('#dj-page .liste a.ligne >> nth=1'));
  assert.ok(fiche.some(v => v.c === 'depliee'), 'la fiche s’ouvre depuis sa ligne');
  assert.equal(await page.locator('.depliee').count(), 0, 'rien ne reste par-dessus la page');
  const retour = await lire(() => page.click('[data-a="retour"]'));
  assert.ok(retour.some(v => /translateX\(-24px\)/.test(v.de)), 'le retour vient de la gauche');
  await page.evaluate(() => DJ.aller('aujourdhui')); await page.waitForTimeout(500);
  const deux = await lire(() => page.evaluate(() => DJ.aller('eleves')));
  assert.ok(!deux.some(v => /translateY\(12px\)/.test(v.de)), 'pas de cascade à la seconde visite');
  assert.ok(deux.some(v => v.id === 'dj-page' && v.d === 160), 'simple fondu entre deux entrées du menu');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('animations : l’appel répond, le compte roule, l’éclat au dernier', async () => {
  const { page, errs, lire } = await anime('dojo', 'DJ', 1280, 'eleves');
  // l'appel d'une séance : le choix répond, le compte roule, l'appel complet a son éclat
  await page.evaluate(() => DJ.aller('aujourdhui')); await page.waitForTimeout(600);
  // un jour sans cours dans la démonstration : l'appel d'une séance de la semaine
  await page.evaluate(() => { if (document.querySelector('.presence:not([data-etat])')) return; const x = DJ.M.seances(DJ.plus(DJ.auj(), -14), DJ.plus(DJ.auj(), 7)).find(x => !x.annulee && DJ.M.eleves(x.g).length > 1 && !Object.values(DJ.M.presences(x)).some(Boolean)); if (x) DJ.aller('seance', x.id); }); await page.waitForTimeout(600);
  const s = await page.evaluate(() => (document.querySelector('.presence:not([data-etat])') || {}).dataset?.id || '');
  if (s) {
    const n = await page.locator(`.presence[data-id="${s}"]:not([data-etat])`).count();
    let vus = [];
    for (let i = 0; i < n; i++) vus = vus.concat(await lire(() => page.locator(`.presence[data-id="${s}"]:not([data-etat]) >> nth=0`).locator('.segment').first().click()));
    assert.ok(vus.some(v => /scale\(0\.4\)/.test(v.de) && v.d === 280), 'le choix répond');
    assert.ok(vus.some(v => v.p === '::after'), 'le compte roule');
    assert.ok(vus.filter(v => v.d === 360).length >= 12, 'éclat quand tout le monde est pointé');
    assert.equal(await page.locator('.eclat, .chiffre-roule').count(), 0, 'rien ne reste');
  } else assert.fail('la démonstration n’a pas d’appel à faire');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('animations : le score roule, le classement se déplace, la ligne part et revient', async () => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await espionner(page);
  await page.goto(`${B}/club/pista.html#/terrains`);
  await page.waitForFunction(() => window.PI && PI.D.mode === 'demo' && document.querySelector('.pi-terrain--direct'));
  await page.waitForTimeout(600);
  await page.click('.pi-terrain--direct'); await page.waitForTimeout(500);
  await page.evaluate(() => (window.vues = []));
  await page.click('.pi-plus >> nth=0'); await page.waitForTimeout(700);
  assert.ok((await page.evaluate(() => window.vues)).some(v => v.p === '::after' && v.d === 420), 'le score roule');
  // le mécanisme des lignes, sur une liste nue : ordre, départ, retour
  const r = await page.evaluate(async () => {
    const z = document.createElement('div'); document.body.append(z); z.style.cssText = 'position:fixed;inset:0;z-index:9';
    const poser = l => { const f = Socle.avantDessin(z, 'x'); z.innerHTML = `<div class="liste">${l.map(n => `<button class="ligne" data-id="${n}"><span class="ligne__titre">${n}</span></button>`).join('')}</div>`; window.vues = []; f('x', {}); return window.vues; };
    poser(['a', 'b', 'c']); await new Promise(ok => setTimeout(ok, 500)); poser(['a', 'b', 'c']);
    const tri = poser(['c', 'a', 'b']), part = poser(['c', 'b']), fantome = document.querySelectorAll('.fantome').length, revient = poser(['c', 'a', 'b']);
    await new Promise(ok => setTimeout(ok, 400));
    z.remove();
    return { tri, part, fantome, revient, reste: document.querySelectorAll('.fantome').length };
  });
  assert.equal(r.tri.filter(v => /translateY/.test(v.de)).length, 3, 'tri : ' + JSON.stringify(r.tri));
  assert.equal(r.fantome, 1); assert.equal(r.reste, 0);
  assert.ok(r.part.some(v => /translateY/.test(v.de)), 'les autres remontent');
  assert.ok(r.revient.some(v => /translateX\(-24px\)/.test(v.de)), 'Annuler la ramène');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('animations : « réduire les animations » les coupe toutes, et le bouton confirme', async () => {
  const a = await anime('dojo', 'DJ', 390, 'aujourdhui', { reducedMotion: 'reduce' });
  const v = await a.lire(async () => { await a.page.evaluate(() => DJ.aller('eleves')); await a.page.waitForTimeout(300); await a.page.click('#dj-page .liste a.ligne >> nth=1'); });
  assert.deepEqual(v, []); assert.deepEqual(a.errs, []);
  await a.page.context().close();
  const b = await anime('dojo', 'DJ', 390, 'aujourdhui');
  await b.page.evaluate(() => { const l = DJ.panneau('Essai', '<form data-essai><button class="bouton" type="submit"><span class="bouton__nom">Enregistrer</span></button></form>'); l.querySelector('form').addEventListener('submit', e => { e.preventDefault(); DJ.fermerPanneau(); }); });
  await b.page.click('[data-essai] button');
  assert.equal(await b.page.textContent('[data-essai] button'), 'Enregistré');
  await b.page.waitForFunction(() => !document.getElementById('dj-panneau').open);
  assert.deepEqual(b.errs, []);
  await b.page.context().close();
});

/* ---------- deux colonnes indépendantes, et discussions toujours ouvertes en bas ---------- */
test('nouvelle /Dojo : la liste des élèves et la fiche défilent chacune de leur côté', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 1180, 'eleves');
  await page.evaluate(() => {
    const D = DJ.D, ks = [];
    for (let i = 0; i < 40; i++) { const k = 'el' + i; ks.push(k); D.modifier('eleve', k, e => { e.n = 'Élève ' + String(i).padStart(2, '0'); }); }
    D.modifier('group', 'gros', g => Object.assign(g, { type: 'train', name: 'Grand cours', day: 'mardi', h: '10 h', dur: '1 h', coach: D.moi, mem: ks }));
    for (let i = 0; i < 12; i++) { const d = DJ.plus(DJ.auj(), -7 * (i + 1)); ks.forEach(k => 0); D.modifier('seance', 'gros.' + d, s => Object.assign(s, { g: 'gros', d, pres: Object.fromEntries(ks.map(k => [k, 'P'])) })); }
    DJ.aller('eleves');
  });
  await page.waitForTimeout(500);
  const etat = () => page.evaluate(() => { const [l, f] = document.querySelector('.colonnes').children; return { liste: Math.round(l.scrollTop), fiche: Math.round(f.scrollTop), page: scrollY, fixe: document.documentElement.scrollHeight <= innerHeight, bas: l.getBoundingClientRect().bottom <= innerHeight }; });
  assert.deepEqual(await etat(), { liste: 0, fiche: 0, page: 0, fixe: true, bas: true });
  await page.mouse.move(400, 500); await page.mouse.wheel(0, 600); await page.waitForTimeout(400);
  const a = await etat();
  assert.ok(a.liste > 300 && a.fiche === 0 && a.page === 0, JSON.stringify(a));
  // un autre élève : la liste ne bouge pas
  await page.mouse.click(400, 500); await page.waitForTimeout(700);
  assert.equal((await etat()).liste, a.liste);
  await page.mouse.move(900, 500); await page.mouse.wheel(0, 300); await page.waitForTimeout(400);
  const b = await etat();
  assert.ok(b.fiche > 100 && b.liste === a.liste, JSON.stringify(b));
  // la fiche garde sa place à une mise à jour, et repart du haut pour l'élève suivant
  await page.evaluate(() => DJ.redessiner()); await page.waitForTimeout(300);
  assert.deepEqual(await etat(), b);
  await page.mouse.click(400, 620); await page.waitForTimeout(700);
  assert.deepEqual([(await etat()).fiche, (await etat()).liste], [0, a.liste]);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : une discussion s’ouvre en bas, sur les derniers messages lus, la saisie toujours à l’écran', async () => {
  for (const [l, h] of [[360, 740], [820, 1100], [1180, 800]]) {
    const { page, errs } = await ouvrir('dojo', 'DJ', l, 'aujourdhui');
    await page.setViewportSize({ width: l, height: h });
    const mesure = () => page.evaluate(() => {
      const f = document.querySelector('.discussion__fil'), s = document.querySelector('.discussion form').getBoundingClientRect(), n = document.querySelector('.discussion__neufs'), vus = [...document.querySelectorAll('.dj-message')].filter(m => { const r = m.getBoundingClientRect(); return r.top >= f.getBoundingClientRect().top - 1 && r.bottom <= s.top + 1; }).map(m => m.querySelector('p').textContent);
      return { saisie: s.bottom <= innerHeight && s.bottom > innerHeight - 60, neufs: n && n.textContent, premier: vus[0], dernier: vus.at(-1), page: scrollY, large: document.documentElement.scrollWidth <= innerWidth };
    });
    await page.evaluate(() => {
      const t = Date.now() - 864e5;
      for (let i = 0; i < 40; i++) DJ.D.modifier('suivi', 'm' + i, s => Object.assign(s, { to: 'ami', by: i % 2 ? DJ.D.moi : 'ami', k: 'msg', txt: 'Message ' + i, at: t + i * 1000 }));
      DJ.D.modifier('eleve', 'ami', e => { e.n = 'Ami Essai'; });
      DJ.ouvrirConversation('e:ami');
    });
    await page.waitForTimeout(700);
    const a = await mesure();
    assert.deepEqual([a.saisie, a.neufs, a.dernier, a.page, a.large], [true, null, 'Message 39', 0, true], `${l} : ${JSON.stringify(a)}`);
    // le brouillon survit à une mise à jour, l'envoi reste en bas
    await page.fill('.discussion [name="txt"]', 'Bonjour'); await page.evaluate(() => DJ.redessiner()); await page.waitForTimeout(300);
    assert.equal(await page.inputValue('.discussion [name="txt"]'), 'Bonjour');
    await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    const b = await mesure();
    assert.deepEqual([b.dernier, b.saisie, await page.inputValue('.discussion [name="txt"]')], ['Bonjour', true, ''], `${l} : ${JSON.stringify(b)}`);
    // des messages arrivés pendant l'absence : le dernier lu reste visible, juste au-dessus des nouveaux
    await page.evaluate(() => DJ.aller('aujourdhui')); await page.waitForTimeout(400);
    await page.evaluate(() => { for (let i = 0; i < 30; i++) DJ.D.modifier('suivi', 'n' + i, s => Object.assign(s, { to: 'ami', by: 'ami', k: 'msg', txt: 'Nouveau ' + i, at: Date.now() + 1000 + i })); DJ.ouvrirConversation('e:ami'); });
    await page.waitForTimeout(700);
    const c = await mesure();
    assert.equal(c.neufs, '30 nouveaux messages');
    assert.ok(c.saisie && /^(Message|Bonjour)/.test(c.premier) && /^Nouveau/.test(c.dernier) && c.dernier !== 'Nouveau 29', `${l} : ${JSON.stringify(c)}`);
    // l'onglet Échanges de la fiche : lui aussi tout en bas, avec la saisie à l'écran
    await page.evaluate(() => { DJ.aller('eleve', 'ami'); }); await page.waitForTimeout(700);
    await page.click('[data-a="eleveOnglet"][data-id="echanges"]'); await page.waitForTimeout(500);
    const d = await page.evaluate(() => { const s = document.querySelector('.discussion form').getBoundingClientRect(), m = [...document.querySelectorAll('.discussion .dj-bulle')].at(-1).getBoundingClientRect(); return [s.bottom <= innerHeight + 1, m.bottom <= s.top + 1 && m.top > 0]; });
    assert.deepEqual(d, [true, true], 'échanges à ' + l);
    assert.deepEqual(errs, []);
  }
});

test('nouvelles applis : les interrupteurs ont des bouts en demi-cercle, jamais en squircle', async () => {
  for (const [a, o] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']]) {
    const { page } = await ouvrir(a, o, 1180, 'reglage/apparence');
    const l = await page.evaluate(() => [...document.querySelectorAll('.interrupteur__piste')].map(e => { const s = getComputedStyle(e); return [s.cornerTopLeftShape || 'round', parseFloat(s.borderTopLeftRadius) >= e.offsetHeight / 2]; }));
    assert.ok(l.length > 0, a);
    assert.ok(l.every(([f, r]) => /^(round|superellipse\(1\))$/.test(f) && r), a + ' : ' + JSON.stringify(l[0]));
  }
});

test('nouvelles applis : l’en-tête reste en haut avec son voile, et montre le compte connecté (au téléphone, la photo seule)', async () => {
  for (const [a, o, v] of [['dojo', 'DJ', 'statistiques'], ['pista', 'PI', 'statistiques'], ['buvette', 'BV', 'club']])
    for (const l of [360, 820, 1280]) {
      const { page, errs } = await ouvrir(a, o, l, v);
      await page.setViewportSize({ width: l, height: 700 });
      const e = () => page.evaluate(() => { const h = document.querySelector('.entete'); return { haut: Math.round(h.getBoundingClientRect().top), voile: getComputedStyle(document.querySelector('.effaceur')).opacity, dessus: !!document.elementFromPoint(innerWidth - 60, h.getBoundingClientRect().top + h.offsetHeight / 2)?.closest('.entete') }; });
      const avant = await e();
      assert.equal(avant.voile, '0', 'rien ne passe dessous');
      await page.evaluate(() => scrollTo(0, 160)); await page.waitForTimeout(500);
      assert.deepEqual(await e(), { haut: avant.haut, voile: '1', dessus: true }, a + ' ' + l);
      // personne n'est connecté : on le dit ; puis un compte : sa photo ou ses initiales, et son nom à côté
      assert.match(await page.textContent('.entete__compte'), /Non connecté/);
      await page.evaluate(o => { const D = window[o].D; D.mode = 'live'; D.horsLigne = false; if (o === 'PI') D.moi = { first: 'Jo', last: '<b>Essai</b>', avatar: '' }; else D.modifier('member', D.moi, m => (m.n = m.name = 'Jo <b>Essai</b>')); window[o].redessiner(); }, o);
      await page.waitForTimeout(400);
      const c = await page.evaluate(() => { const c = document.querySelector('.entete__compte'), p = c.querySelector('.avatar').getBoundingClientRect(), n = c.querySelector('.entete__compte-nom').getBoundingClientRect(); return { nom: c.title, balise: !!c.querySelector('b'), cote: n.left >= p.right && n.top < p.bottom && n.bottom > p.top, seule: !n.width && [...document.querySelectorAll('.entete .bouton-picto')].filter(x => x.offsetWidth).every(x => x.offsetWidth === p.width && x.offsetHeight === p.height), vers: c.getAttribute('href'), large: document.documentElement.scrollWidth <= innerWidth }; });
      assert.deepEqual([c.balise, l < 768 ? c.seule : c.cote, c.vers, c.large], [false, true, o === 'BV' ? '#/reglages' : '#/reglage/compte', true], a + ' ' + l);
      assert.match(c.nom, /\S/);
      if (o === 'PI') assert.equal(c.nom, 'Jo <b>Essai</b>');
      assert.deepEqual(errs, []);
    }
});

test('nouvelle /Dojo : un achat se suit case par case, se termine et se rouvre ; ses séances se posent', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'dossier/paul/seances');
  const nb = s => page.locator('.dj-cases ' + s).count();
  await page.waitForSelector('.dj-cases');
  assert.deepEqual([await nb('[data-faite]'), await nb('[data-posee]'), await nb('[data-libre]')], [3, 1, 2]);
  // poser les deux séances restantes : les dates proposées, une corrigée à la main
  await page.click('.dj-achat__pied [data-a="poserSeances"]');
  await page.waitForSelector('.dj-poser');
  assert.equal(await page.locator('[data-a="poserDate"]:not([data-i=""])').count(), 2);
  await page.locator('[data-a="poserDate"][data-i="1"]').click();
  await page.fill('[data-form="poserDate"] input[name="d"]', await page.evaluate(() => window.DJ.plus(window.DJ.auj(), 40)));
  await page.click('#dj-panneau [type="submit"]');
  await page.locator('[data-form="poser"] [type="submit"]').click();
  await page.click('[data-a="eleveOnglet"][data-id="seances"]');
  await page.waitForSelector('.dj-cases');
  assert.deepEqual([await nb('[data-posee]'), await nb('[data-libre]')], [3, 0], 'les séances posées sont dans le pack');
  // terminer, en annulant les séances posées
  await page.click('[data-a="achatMenu"]');
  await page.click('#dj-panneau [data-a="terminerAchat"]');
  await page.click('[data-form="terminerAchat"] [data-v="annuler"]');
  await page.click('#dj-panneau [type="submit"]');
  await page.waitForFunction(() => !document.querySelector('.dj-cases'));
  const annulees = () => page.evaluate(() => window.DJ.D.liste('cours').filter(g => (g.cancel || []).length).length);
  assert.equal(await annulees(), 3);
  await page.locator('[data-a="eleveOnglet"][data-id="paiements"]').first().click();
  await page.click('[data-a="rouvrirAchat"]');
  await page.waitForSelector('.dj-cases');
  assert.deepEqual([await nb('[data-faite]'), await nb('[data-libre]')], [3, 3]);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : les élèves d’un pack duo se voient, se retirent et s’associent', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'dossier/paul/seances');
  // un pack duo : Paul seul inscrit pour l'instant, avec deux séances posées
  await page.evaluate(() => {
    const { D, plus, auj } = window.DJ, R = window.REGLES;
    D.offres.packs.push({ id: 'pduo', formule: 'f3', nom: 'Cycle duo', seances: 4, prix: 100 });
    D.modifier('eleve', 'paul', e => (e.achats = [{ id: 'duo', t: 'pack', ref: 'pduo', nom: 'Cycle duo', n: 4, prix: 100, d: auj(), pay: { ech: [{ s: 0, m: 50, ok: auj() }, { s: 2, m: 50, ok: '' }] } }]));
    [3, 10].forEach(i => D.modifier('cours', 'duo' + i, g => Object.assign(g, R.seanceElevePlan({ date: plus(auj(), i), h: '10 h', dur: '1 h', coach: D.moi, mem: ['paul'], achat: { id: 'duo', t: 'pack' }, nom: 'Paul' }))));
    window.DJ.redessiner();
  });
  await page.waitForSelector('.dj-pack');
  assert.match(await page.textContent('.dj-pack'), /1 élève à associer/);
  const etat = () => page.evaluate(() => { const { D, M } = window.DJ, a = k => (D.get('eleve', k).achats || []).find(x => x.nom === 'Cycle duo'), g = D.get('cours', 'duo3'); return { paul: a('paul').avec, ines: a('ines') && a('ines').avec, du: a('ines') && a('ines').pay.ech.map(e => [e.m, e.ok]), inscrits: M.eleves(g).sort(), cases: ['paul', 'ines'].map(k => (M.reglements(k).parAchat.get((a(k) || {}).id) || { posees: [] }).posees.length) }; });
  await page.click('.dj-pack');
  await page.click('[data-form="associerPack"] .deroulante__bouton');
  await page.click('[data-form="associerPack"] .option[data-v="ines"]');
  await page.click('#dj-panneau [type="submit"]');
  await page.waitForFunction(() => /2 élèves/.test(document.querySelector('.dj-pack').textContent));
  assert.deepEqual(await etat(), { paul: ['ines'], ines: ['paul'], du: [[50, ''], [50, '']], inscrits: ['ines', 'paul'], cases: [2, 2] });
  // une séance posée ensuite réunit les deux élèves, chacune décomptée de son achat
  await page.waitForFunction(() => !document.querySelector('#dj-panneau[open]'));
  await page.click('.dj-achat__pied [data-a="poserSeances"]');
  await page.locator('[data-form="poser"] [type="submit"]').click();
  await page.click('[data-a="eleveOnglet"][data-id="seances"]');
  await page.waitForSelector('.dj-pack');
  assert.deepEqual((await etat()).cases, [4, 4]);
  // retirer : son achat reste sur sa fiche, plus aucune séance à venir en commun
  await page.click('.dj-pack');
  await page.click('[data-a="retirerDuPack"]');
  await page.click('#dj-fenetre [data-choix="1"]');
  await page.waitForFunction(() => /à associer/.test(document.querySelector('.dj-pack').textContent));
  const apres = await etat();
  assert.deepEqual([apres.paul, apres.ines, apres.inscrits, apres.cases], [[], [], ['paul'], [4, 0]]);
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : l’éditeur de paiement partage, encaisse, corrige et garde toujours le total', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'dossier/paul/seances');
  await page.evaluate(() => { const { D, auj } = window.DJ; D.offres.packs.push({ id: 'p10', formule: 'f3', nom: 'Cycle', seances: 10, prix: 270 }); D.modifier('eleve', 'paul', e => (e.achats = [{ id: 'x', t: 'pack', ref: 'p10', nom: 'Cycle', n: 10, prix: 270, d: auj(), pay: { ech: [{ s: 0, m: 270, ok: '' }] } }])); window.DJ.redessiner(); });
  await page.click('.dj-achat [data-a="paiementAchat"]');
  await page.waitForSelector('.dj-regler');
  const ech = () => page.evaluate(() => { const a = window.DJ.D.get('eleve', 'paul').achats[0]; return a.pay.ech.map(e => [e.j ? 'date' : e.s, e.m, !!e.ok]); });
  const total = l => Math.round(l.reduce((s, e) => s + e[1] * 100, 0)) / 100;
  const ferme = () => page.waitForFunction(() => !document.querySelector('#dj-panneau[open]'));
  await page.click('[data-a="payFacon"][data-mode="seances"]');
  assert.deepEqual(await ech(), [[1, 90, false], [4, 90, false], [7, 90, false]]);
  await page.click('[data-a="paySeance"][data-s="10"]');
  assert.deepEqual(await ech(), [[1, 68, false], [4, 68, false], [7, 67, false], [10, 67, false]]);
  // un montant reçu plus petit que prévu : le reste demeure à encaisser
  await page.locator('[data-a="payEncaisser"]').first().click();
  await page.fill('[data-form="payEncaisser"] input[name="montant"]', '50');
  await page.click('#dj-panneau [type="submit"]');
  await ferme();
  let l = await ech();
  assert.deepEqual([l[0], l.length, total(l)], [[1, 50, true], 5, 270]);
  // sur mesure : une date et un autre montant ; la différence passe sur les suivants
  await page.locator('[data-a="payModifier"]').first().click();
  await page.fill('[data-form="payModifier"] input[name="montant"]', '100');
  await page.click('[data-form="payModifier"] [data-valeur="date"]');
  await page.fill('[data-form="payModifier"] input[name="j"]', '2027-02-15');
  await page.click('#dj-panneau [type="submit"]');
  await ferme();
  l = await ech();
  assert.ok(l.some(e => e[0] === 'date' && e[1] === 100));
  assert.equal(total(l), 270);
  // un paiement reçu par erreur se remet à encaisser ; le reste en une fois
  await page.click('[data-a="payRecu"]');
  await page.click('[data-a="payAnnuler"]');
  await ferme();
  await page.click('[data-a="payFacon"][data-mode="une"]');
  assert.deepEqual(await ech(), [[0, 270, false]]);
  await page.click('[data-a="payFacon"][data-mode="mois"]');
  l = await ech();
  assert.deepEqual([l.map(e => e[0]), total(l)], [['date', 'date', 'date'], 270]);
  // le prix change, le total suit
  await page.click('[data-a="payPrix"]');
  await page.fill('[data-form="payPrix"] input[name="prix"]', '250,50');
  await page.click('#dj-panneau [type="submit"]');
  await ferme();
  assert.equal(total(await ech()), 250.5);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errs, []);
});

test('nouvelle /Dojo : le règlement d’une séance se voit et se change, élève par élève', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 1180, 'planning');
  await page.waitForFunction(() => window.DJ.M);
  const id = await page.evaluate(() => {
    const { M, plus, auj } = window.DJ;
    return M.seances(plus(auj(), -20), plus(auj(), -1), 'moi').filter(x => x.g.id === 'compet' && M.presences(x).ines === 'P').pop().id;
  });
  await page.evaluate(i => window.DJ.aller('seance', i), id);
  await page.waitForSelector('.dj-reglements');
  const regl = k => page.evaluate(([i, e]) => { const r = window.DJ.M.reglement(window.DJ.M.trouver(i), e); return r && [r.t, r.ok]; }, [id, k]);
  assert.deepEqual(await regl('ines'), ['du', false]);
  const choisir = async (v, plus) => {
    await page.click('.dj-reglements [data-k="ines"]');
    await page.click(`[data-form="reglement"] [data-v="${v}"]`);
    if (plus) await plus();
    await page.click('#dj-panneau [type="submit"]');
  };
  await choisir('offerte');
  assert.deepEqual(await regl('ines'), ['offerte', true]);
  await page.waitForFunction(() => !document.querySelector('#dj-panneau[open]'));
  await choisir('unite', () => page.fill('[data-form="reglement"] input[name="prix"]', '20,5'));
  assert.deepEqual(await regl('ines'), ['seance', false]);
  const achats = await page.evaluate(() => window.DJ.D.get('eleve', 'ines').achats);
  assert.equal(achats.length, 1);
  assert.equal(achats[0].prix, 20.5);
  // rattachée au pack d'un élève : elle passe devant, et ne concerne que lui
  await page.evaluate(i => {
    const { D, M, auj } = window.DJ;
    D.modifier('eleve', 'ines', e => e.achats.push({ id: 'px', t: 'pack', nom: 'Pack test', n: 2, d: auj(), ref: 'p1', pay: { ech: [] } }));
    M.regler(M.trouver(i), 'ines', 'px');
  }, id);
  assert.deepEqual(await regl('ines'), ['pack', true]);
  assert.equal(await page.evaluate(() => window.DJ.D.get('eleve', 'ines').achats.length), 1, 'le paiement à l’unité non réglé disparaît');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errs, []);
});

/* un compte créé sur le serveur d'essai, connecté dans la nouvelle /Pista */
async function compteEssai(email, width = 1280) {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const r = await page.context().request.post(B + '/api/auth/signup', { data: { email, password: 'essai-' + Date.now(), first: 'Marc', last: 'Essai' } });
  assert.equal(r.status(), 200);
  await page.goto(B + '/club/pista.html');
  await page.waitForFunction(() => window.PI && window.PI.D.mode === 'live');
  return { page, errs };
}

test('/Pista : Joueurs avec un vrai compte — palmarès, classements du mois repris au tournoi à venir, note', async () => {
  const { page, errs } = await compteEssai('joueurs@exemple.test');
  const api = (u, corps) => page.evaluate(async ([a, c]) => {
    const r = await fetch(a, c ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) } : {});
    return Object.assign(await r.json().catch(() => ({})), { status: r.status });
  }, [u, corps]);
  const jour = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const j = (first, last, rank, licence) => ({ first, last, rank, licence });
  const paires = [[j('Camille', 'Roux', '1000', '111A'), j('Hugo', 'Blanc', '1200', '222B')], [j('Inès', 'Faure', '2000', '333C'), j('Léa', 'Martin', '2200', '444D')]];
  const creer = async (name, dateStart) => {
    const { id, error } = await api('/api/tournaments', { name });
    assert.ok(id, error);
    await api(`/api/t/${id}/action`, { type: 'tournament/update', payload: { dateStart, category: 'P100', club: 'Club Essai' } });
    for (const [p1, p2] of paires) await api(`/api/t/${id}/action`, { type: 'pair/add', payload: { p1, p2 } });
    return id;
  };
  const passe = await creer('P100 passé', jour(-60)), suite = await creer('P100 à venir', jour(20));
  await page.evaluate(id => window.PI.D.ouvrir(id), passe);
  // les moins bien classés gagnent la finale : une perf
  await page.evaluate(async () => {
    const { D } = window.PI;
    await D.agir('draw/create', {});
    const R = window.Engine.resolve(D.T), m = D.T.matches.find(x => R[x.id].state === 'ready'), fort = D.T.pairs.find(p => p.p1.last.toLowerCase() === 'roux').id;
    await D.agir('match/manual', { id: m.id, sets: R[m.id].A === fort ? [[3, 6], [4, 6]] : [[6, 3], [6, 4]] });
    window.PI.aller('joueurs');
    await window.PI.lireJoueurs(true);
  });
  await page.waitForSelector('.pi-j-lignes .ligne');
  assert.equal(await page.locator('.pi-j-lignes .ligne').count(), 4);
  await page.click('.pi-j-lignes .ligne:has-text("Faure")');
  await page.click('[data-a="ongletJoueur"][data-v="palmares"]');
  await page.click('[data-seg-joueurs="palmares"] [data-valeur="matchs"]');
  await page.waitForSelector('.pi-j-match--long');
  assert.match(await page.locator('.pi-j-match--long').innerText(), /Perf[\s\S]*6-3 6-4[\s\S]*1.000/);
  await page.click('[data-a="ongletJoueur"][data-v="fiche"]');
  await page.click('[data-a="noterJoueur"]');
  await page.fill('#pi-panneau [name="note"]', 'Préfère le matin');
  await page.click('[data-a="garderNote"]');
  await page.waitForFunction(() => /Préfère le matin/.test(document.querySelector('.pi-j-note')?.textContent || ''));
  // le classement du mois
  await page.click('[data-a="classementsDuMois"]');
  await page.waitForSelector('[data-classement]');
  const champ = n => page.locator('.pi-j-mois:has-text("Faure") [data-classement="' + n + '"]');
  await champ(0).fill('1 850');
  await champ(1).fill('99/9');
  await page.click('[data-a="enregistrerClassements"]');
  await page.waitForSelector('[data-classement][aria-invalid]');
  await champ(1).fill('15/2');
  await page.click('[data-a="enregistrerClassements"]');
  await page.waitForFunction(() => window.Palmares.aJour(window.PI.S.joueurs.d.joueurs.find(x => x.lic === '333C'), window.PI.auj().slice(0, 7)));
  const lu = await api('/api/joueurs'), ines = lu.joueurs.find(x => x.lic === '333C');
  assert.deepEqual([ines.pad, ines.ten, ines.note], ['1850', '15/2', 'Préfère le matin']);
  const rangs = id => page.evaluate(async i => (await window.PI.D.ouvrir(i), window.PI.D.T.pairs.flatMap(p => [p.p1, p.p2]).find(x => x.licence === '333C').rank), id);
  assert.equal(await rangs(suite), '1850', 'le tournoi à venir suit');
  assert.equal(await rangs(passe), '2000', 'le tournoi joué garde son classement');
  assert.equal((await api('/api/joueurs', { action: 'classer', mois: '2026-01', l: [{ k: 'l:INCONNU', pad: '1' }] })).status, 400);
  await page.context().clearCookies();
  assert.equal((await api('/api/joueurs')).status, 401);
  assert.deepEqual(errs, []);
});

test('/Pista : Joueurs en démonstration — chaque onglet, filtres, comparaison et tableau, à 360 px et sur ordinateur', async () => {
  for (const width of [360, 1280]) {
    const { page, errs } = await ouvrir('pista', 'PI', width, width < 700 ? 'joueur/' + encodeURIComponent('l:1000001') : 'joueurs');
    const net = async quoi => {
      const r = await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, (document.body.innerText.match(/.{0,20}(undefined|NaN|\[object).{0,20}/) || [''])[0]]);
      assert.deepEqual(r, [true, ''], quoi);
    };
    for (const v of ['tournois', 'matchs', 'palmares', 'classement', 'equipiers', 'fiche', 'resume']) {
      await page.click(`[data-a="ongletJoueur"][data-v="${v}"]`);
      await page.waitForSelector(`[data-a="ongletJoueur"][data-v="${v}"][aria-selected="true"]`);
      await net(v);
    }
    await page.click('[data-a="comparerJoueur"]');
    await page.click('[data-a="comparerAvec"]');
    await page.waitForSelector('.pi-j-duel');
    await net('comparer');
    if (width < 700) await page.evaluate(() => window.PI.aller('joueurs'));
    await page.click('.pi-j-chercher [data-a="trier"]');
    await page.click('#pi-panneau [data-a="filtrerJoueurs"]');
    await page.click('[data-a="choisirFiltre"][data-k="type"][data-v="P250"]');
    const n = parseInt((await page.locator('[data-a="appliquerFiltres"]').innerText()).replace(/\D/g, ''), 10);
    await page.click('[data-a="appliquerFiltres"]');
    await page.waitForFunction(x => document.querySelectorAll('.pi-j-lignes .ligne').length === x, n);
    await net('filtres');
    if (width > 700) {
      await page.click('[data-seg-joueurs="vue"] [data-valeur="tableau"]');
      await page.waitForSelector('.pi-j-table tbody tr');
      await net('tableau');
    }
    assert.deepEqual(errs, []);
    await page.close();
  }
});

for (const [app, ns] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']]) {
  test('/' + { dojo: 'Dojo', pista: 'Pista', buvette: 'Buvette' }[app] + ' attentes : rien sous une seconde, puis le squelette, sans rien affirmer de faux', async () => {
    const { page, errs } = await ouvrir(app, ns, 390, 'reglages');
    let lent = true;
    await page.route('**/api/**', async r => { if (lent) await new Promise(ok => setTimeout(ok, 2500)); r.continue().catch(() => {}); });
    await page.reload(); await page.waitForSelector('.squelette', { state: 'attached' });
    const vu = () => page.evaluate(() => { const s = document.querySelector('.squelette'), e = document.querySelector('.entete__sous'); return [+getComputedStyle(s).opacity, e ? getComputedStyle(e).visibility : 'hidden']; });
    assert.deepEqual(await vu(), [0, 'hidden']);
    await page.waitForTimeout(1500); assert.deepEqual(await vu(), [1, 'hidden']);
    lent = false; await page.waitForFunction(() => !document.querySelector('.squelette'), null, { timeout: 20000 });
    // un bouton : un seul travail, rien ne clignote s'il est court, la roue s'il dure
    const b = await page.evaluate(async () => {
      const w = ms => new Promise(ok => setTimeout(ok, ms)), x = document.createElement('button'); let n = 0;
      x.className = 'bouton'; x.innerHTML = '<span class="bouton__nom">Envoyer</span>'; document.body.append(x);
      const fin = window.Socle.occupe(x, () => (n++, w(1600))); window.Socle.occupe(x, () => n++);
      await w(300); const court = [x.textContent, x.getAttribute('aria-busy')]; await w(1000);
      const long = [x.textContent, x.getAttribute('aria-busy')]; await fin; x.remove(); return { court, long, n };
    });
    assert.deepEqual(b, { court: ['Envoyer', null], long: ['En cours…', 'true'], n: 1 });
    assert.deepEqual(errs.filter(e => !/401|Failed to load/.test(e)), []);
  });
  test('/' + { dojo: 'Dojo', pista: 'Pista', buvette: 'Buvette' }[app] + ' coins imbriqués : dehors moins la marge, jamais moins de la moitié', async () => {
    const faux = new Set();
    for (const l of [390, 1280]) {
      const { page } = await ouvrir(app, ns, l);
      (await page.evaluate(async ns => {
        const A = window[ns], out = [], plein = c => c !== 'transparent' && !/, 0\)$/.test(c);
        for (const e of Object.keys(A.ECRANS)) {
          A.aller(e, A.ECRANS[e].tournoi || e === 'tournoi' ? A.D.tid : e === 'reglage' ? 'apparence' : ''); await new Promise(ok => setTimeout(ok, 130));
          for (const x of document.querySelectorAll('main *')) {
            if (x.closest('svg, .theme')) continue;
            const s = getComputedStyle(x), r = x.getBoundingClientRect(), demi = Math.min(r.width, r.height) / 2, a = parseFloat(s.borderBottomLeftRadius);
            if (!plein(s.backgroundColor) || r.width < 9 || r.height < 9 || s.borderBottomLeftRadius.includes('%') || a >= demi - 1) continue;
            let p = x.parentElement; while (p && !(plein(getComputedStyle(p).backgroundColor) && parseFloat(getComputedStyle(p).borderBottomLeftRadius) > 4)) p = p.parentElement;
            if (!p) continue;
            const q = p.getBoundingClientRect(), R = parseFloat(getComputedStyle(p).borderBottomLeftRadius), dx = r.left - q.left, dy = q.bottom - r.bottom, d = Math.min(dx, dy);
            if (d < 1 || R >= Math.min(q.width, q.height) / 2 - 1 || Math.max(dx, dy) > R * 1.25 || Math.abs(dx - dy) > 4.5) continue;
            if (Math.abs(a - Math.min(demi, Math.max(R - d, R / 2))) > 1.2) out.push(p.className + ' > ' + x.className + ' : ' + a + ' au lieu de ' + Math.max(R - d, R / 2));
          }
        }
        return out;
      }, ns)).forEach(x => faux.add(x));
    }
    assert.deepEqual([...faux], []);
  });
}

for (const [a, o, vue, n] of [['dojo', 'DJ', 'groupes', 5], ['pista', 'PI', 'joueurs', 9]])
  test(`nouvelle ${a === 'dojo' ? '/Dojo' : '/Pista'} : le menu « Plus » tient en entier, dit où on est et mène partout`, async () => {
    const { page, errs } = await ouvrir(a, o, 375, vue);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.click('[data-a="menuTel"]');
    await page.waitForSelector('dialog[open] .menu-tel'); await page.waitForTimeout(600);
    const m = await page.evaluate(() => { const c = document.querySelector('dialog[open] .panneau__corps'), l = [...c.querySelectorAll('.menu-tel__ligne')], q = c.querySelector('.menu-tel__compte').getBoundingClientRect(), x = c.querySelector('[data-fermer].bouton-picto').getBoundingClientRect(); return { entier: c.scrollHeight <= c.clientHeight, dedans: c.scrollWidth <= c.clientWidth, actif: l.filter(e => e.getAttribute('aria-current')).map(e => e.getAttribute('href')), n: l.length, doigt: l.every(e => e.offsetHeight >= 44), aligne: q.right <= x.left && Math.abs(q.top - x.top) < 2, visee: document.activeElement.className, vide: [...c.querySelectorAll('.menu-tel__info')].some(e => /undefined|NaN|null/.test(e.textContent) || !e.textContent.trim()) }; });
    assert.equal(m.entier, true); assert.equal(m.dedans, true); assert.equal(m.doigt, true); assert.equal(m.aligne, true); assert.equal(m.vide, false);
    assert.deepEqual(m.actif, ['#/' + vue]); assert.ok(m.n >= n - 1, String(m.n));
    assert.equal(m.visee, 'panneau__titre', 'la croix n’est pas entourée à l’ouverture');
    await page.click('.menu-tel__ligne[href="#/statistiques"]');
    await page.waitForFunction(() => location.hash === '#/statistiques' && !document.querySelector('dialog[open]'));
    assert.deepEqual(errs, []);
  });

for (const [a, o, vue] of [['dojo', 'DJ', 'groupes'], ['pista', 'PI', 'joueurs'], ['buvette', 'BV', 'club']])
  test(`nouvelle ${{ dojo: '/Dojo', pista: '/Pista', buvette: '/Buvette' }[a]} : panneau ouvert, l’appli derrière ne bouge plus ; fermé, elle défile de nouveau`, async () => {
    const { page, errs } = await ouvrir(a, o, 390, vue);
    await page.setViewportSize({ width: 390, height: 420 });
    // une page plus haute que l'écran, et un panneau plus haut que sa place
    await page.evaluate(() => { const h = document.createElement('div'); h.style.height = '1500px'; document.body.append(h); });
    const y = () => page.evaluate(() => Math.round(scrollY));
    const roue = async (py, dy) => { await page.mouse.move(195, py); await page.mouse.wheel(0, dy); await page.waitForTimeout(300); };
    await roue(200, 120);
    const y0 = await y(); assert.ok(y0 > 0, 'la page défile avant');
    await page.evaluate(o => { window[o].panneau('Essai', '<div style="height:900px;flex:none">Long</div>'); }, o); await page.waitForTimeout(600);
    await roue(300, 3000); await roue(300, 3000); await roue(5, 900);
    assert.ok(await page.evaluate(() => document.querySelector('dialog[open] .panneau__corps').scrollTop) > 0, 'le panneau, lui, défile');
    assert.equal(await y(), y0, 'la page n’a pas bougé');
    // un doigt qui glisse hors de ce qui défile est arrêté ; dans la liste, il passe
    const touche = s => page.evaluate(s => { const el = document.querySelector(s), t = new Touch({ identifier: 1, target: el, clientX: 9, clientY: 9 }), e = new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [t] }); el.dispatchEvent(e); return e.defaultPrevented; }, s);
    assert.deepEqual([await touche('dialog[open]'), await touche('dialog[open] .panneau__corps > div:last-child')], [true, false]);
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    await roue(200, 200); assert.ok(await y() > y0, 'fermé, la page défile');
    // le geste « retour » ferme le panneau
    await page.evaluate(() => { location.hash = document.getElementById('bv') ? '#/cours' : '#/statistiques'; }); await page.waitForTimeout(500);
    await page.evaluate(o => { window[o].panneau('Essai', '<p>Court</p>'); }, o); await page.waitForTimeout(600);
    await page.goBack(); await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    assert.deepEqual(errs, []);
  });

for (const [a, o, vue] of [['dojo', 'DJ', 'groupes'], ['pista', 'PI', 'tournois'], ['buvette', 'BV', 'agenda']])
  test(`nouvelle ${{ dojo: '/Dojo', pista: '/Pista', buvette: '/Buvette' }[a]} : notifications rangées par jour, lisibles en entier, marquées lues une par une ou d’un coup`, async () => {
    const { page, errs } = await ouvrir(a, o, 360, vue);
    const cloche = () => page.evaluate(() => { const n = document.querySelector('.entete [data-a="notifications"] .nombre'); return n ? +n.textContent : 0; });
    const n0 = await cloche(); assert.ok(n0 > 0, 'du neuf au départ');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'l’en-tête tient avec la cloche');
    await page.click('.entete [data-a="notifications"]'); await page.waitForSelector('dialog[open] .avis'); await page.waitForTimeout(500);
    const m = await page.evaluate(() => { const c = document.querySelector('dialog[open] .panneau__corps'), l = [...c.querySelectorAll('.avis__ligne')]; return { neuves: c.querySelectorAll('.avis__point').length, sous: c.querySelector('.panneau__titres p').textContent, dedans: c.scrollWidth <= c.clientWidth, doigt: l.every(e => e.offsetHeight >= 44), coupe: [...c.querySelectorAll('.avis__titre, .avis__detail')].filter(e => e.scrollWidth > e.clientWidth || !e.textContent.trim() || /undefined|null|NaN/.test(e.textContent)).length, jours: [...c.querySelectorAll('.avis__jour')].map(e => e.textContent) }; });
    assert.equal(m.neuves, n0); assert.match(m.sous, new RegExp('^' + n0 + ' nouvelle')); assert.deepEqual([m.dedans, m.doigt, m.coupe], [true, true, 0]);
    assert.equal(new Set(m.jours).size, m.jours.length, 'un seul bloc par jour');
    // toucher une nouvelle la marque lue, elle seule
    await page.click('.avis__ligne[data-neuve]'); await page.waitForTimeout(700);
    await page.evaluate(o => { window[o].fermerPanneau(); location.hash = o === 'BV' ? '#/club' : '#/statistiques'; }, o); await page.waitForTimeout(600);
    assert.equal(await cloche(), n0 - 1);
    await page.evaluate(o => window[o].A.notifications(), o); await page.waitForTimeout(500);
    if (n0 > 1) await page.click('dialog[open] [data-a="toutLu"]');
    await page.waitForFunction(() => /Tout est lu/.test(document.querySelector('dialog[open] .panneau__titres p').textContent) && !document.querySelector('.avis__point'));
    assert.equal(await cloche(), 0); assert.deepEqual(errs, []);
  });

test('notifications : chaque phrase du serveur devient un titre court et son détail, au bon jour', async () => {
  const { page: d } = await ouvrir('dojo', 'DJ', 390, 'groupes'), { page: p } = await ouvrir('pista', 'PI', 390, 'tournois');
  const lire = (pg, o, l) => pg.evaluate(([o, l]) => l.map(t => { const x = window[o].sujetAvis(t); return [x.picto, x.titre, x.detail]; }), [o, l]);
  assert.deepEqual(await lire(d, 'DJ', ["Nouvelle réservation : Cours ven. 8 janv. avec Léa · Objectif : volée", "Léa Martin annule : Cours ven. à 14 h", "Léa s'inscrit par le lien : Collectif, mardi", "Léa Martin a utilisé toutes ses séances : Pack 10", 'Léa : paiement attendu de 240 €, Pack 10', 'Demain : 3 séances, la première à 9 h', 'Une phrase libre']), [
    ['agenda', 'Nouvelle réservation', 'Cours ven. 8 janv. avec Léa · Objectif : volée'], ['interdit', 'Séance annulée', 'Léa Martin, Cours ven. à 14 h'], ['joueur', 'Nouvelle inscription', 'Léa par le lien, Collectif, mardi'], ['argent', 'Pack terminé', 'Léa Martin, Pack 10'], ['argent', 'Paiement attendu', 'Léa : 240 €, Pack 10'], ['agenda', 'Demain : 3 séances', 'La première à 9 h'], ['cloche', 'Une phrase libre', '']]);
  assert.deepEqual(await lire(p, 'PI', ["Hugo Blanc s'inscrit : P100 · complet (16/16)", 'Résultat contesté (finale) : A contre B. À trancher dans /Pista.']), [['joueur', 'Nouvelle inscription', 'Hugo Blanc, P100 · complet (16/16)'], ['attention', 'Résultat contesté', 'A contre B. À trancher dans /Pista. (finale)']]);
  // jeudi 24 décembre 2026, 10 h
  const j = await d.evaluate(() => { const t = (...a) => new Date(2026, 11, ...a).getTime(), n = t(24, 10); return [[24, 9, 5], [23, 18], [22, 8], [20, 9], [14, 9], [13, 9]].map(a => Avis.place(t(...a), n)); });
  assert.deepEqual(j, [['Aujourd’hui', '9 h 05'], ['Hier', '18 h 00'], ['Mardi', '8 h 00'], ['La semaine dernière', 'Dim.'], ['La semaine dernière', 'Lun.'], ['Plus ancien', '13 déc.']]);
});

/* une vraie longue liste : 120 personnes inventées ajoutées à la démonstration */
const GENS = 'Adam Alice Anaïs Basile Bruno Camille Chloé David Élodie Elsa Fanny Gaël Hugo Inès Jules Karim Léa Marc Nathan Oscar Paul Quentin Romane Sarah Thomas Ulysse Victor William Yann Zoé'.split(' ');
const remplir = (page, app) => page.evaluate(([app, gens]) => {
  const l = Array.from({ length: 120 }, (_, i) => [gens[i % 30], ['Petit', 'Moreau', 'Blanc', 'Faure'][i >> 5] || 'Colin']);
  if (app === 'dojo') {
    const { DJ } = window, vrai = DJ.M.mesEleves, situ = DJ.M.situation;
    DJ.M.mesEleves = () => vrai().concat(l.map(([p, n], i) => ({ k: 'zz' + i, n: p + ' ' + n, fiche: i % 3 ? { lvl: 1 + (i % 7) } : {} })));
    DJ.M.situation = k => (k === 'zz1' ? { txt: 'À encaisser', filtre: 'encaisser', faire: '60 € à encaisser' } : /^zz/.test(k) ? { txt: 'À jour', filtre: 'tous' } : situ(k));
    DJ.redessiner();
  } else {
    const S = window.PI.S.joueurs, m = S.d.joueurs[0];
    S.d = Object.assign({}, S.d, { joueurs: S.d.joueurs.concat(l.map(([p, n], i) => Object.assign({}, m, { k: 'zz' + i, first: n, last: p, pad: 100 + i * 37, ten: '', ins: 'P100', u: '' }))) });
    window.PI.redessiner();
  }
}, [app, GENS]);
for (const [a, o, vue] of [['dojo', 'DJ', 'eleves'], ['pista', 'PI', 'joueurs']])
  test(`nouvelle ${a === 'dojo' ? '/Dojo' : '/Pista'} : une longue liste est rangée par lettre, l’alphabet y saute, au doigt comme au clavier`, async () => {
    for (const [w, h] of [[360, 740], [1280, 800]]) {
      const { page, errs } = await ouvrir(a, o, w, vue); await page.setViewportSize({ width: w, height: h });
      await remplir(page, a); await page.waitForSelector('.repertoire--lettres'); await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('[data-lettre="C"]').scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const l = [...document.querySelectorAll('.repertoire__lettre')], r = document.querySelector('.repertoire__alphabet').getBoundingClientRect(), n = document.querySelectorAll('.repertoire .ligne').length;
        return { n, lettres: l.map(x => x.dataset.lettre).join(''), rail: [...document.querySelectorAll('.repertoire__alphabet b')].map(b => b.textContent).join(''), dedans: document.documentElement.scrollWidth <= innerWidth, railVu: r.right <= innerWidth && r.bottom <= (document.querySelector('.barre-bas')?.offsetHeight ? document.querySelector('.barre-bas').getBoundingClientRect().top : innerHeight), doigt: [...document.querySelectorAll('.repertoire .ligne')].every(e => e.offsetHeight >= 44), coupe: [...document.querySelectorAll('.repertoire .ligne__titre')].filter(e => e.scrollWidth > e.clientWidth).length };
      });
      assert.ok(m.n >= 120, String(m.n)); assert.equal(m.lettres, m.rail); assert.equal(new Set(m.lettres).size, m.lettres.length, 'une seule fois chaque lettre'); assert.ok(m.lettres.length > 20);
      assert.deepEqual([m.dedans, m.railVu, m.doigt, m.coupe], [true, true, true, 0], a + ' ' + w);
      // le titre de la lettre choisie arrive en haut, jamais caché par l'en-tête
      const ou = k => page.evaluate(k => { const t = document.querySelector(`[data-lettre="${k}"] .repertoire__titre`).getBoundingClientRect(), col = document.querySelector('.cadre .colonnes > *'), haut = col ? col.getBoundingClientRect().top : document.querySelector('.entete').getBoundingClientRect().bottom; return { t: t.top - haut, ici: document.querySelector('.repertoire__alphabet [data-ici]').dataset.l }; }, k);
      const c = await page.locator('.repertoire__alphabet [data-l="M"]').boundingBox();
      await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.mouse.down(); await page.waitForTimeout(250);
      let x = await ou('M'); assert.ok(x.t >= -2 && x.t < 90, a + ' ' + w + ' M ' + x.t); assert.equal(x.ici, 'M');
      const g = await page.locator('.repertoire__alphabet [data-l="G"]').boundingBox();
      await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(250);
      x = await ou('G'); assert.ok(x.t >= -2 && x.t < 90, 'G ' + x.t); assert.equal(x.ici, 'G');
      await page.focus('.repertoire__alphabet'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(250); assert.equal((await ou('H')).ici, 'H');
      await page.keyboard.press('Home'); await page.waitForTimeout(250); assert.equal((await ou('A')).ici, 'A');
      // une recherche courte n'a pas besoin d'alphabet
      await page.fill('.recherche input', 'zoe'); await page.waitForFunction(() => !document.querySelector('.repertoire--lettres') && document.querySelectorAll('.repertoire .ligne').length >= 4);
      assert.deepEqual(errs, []); await page.context().close();
    }
  });

test('longues listes : la ligne ne dit que ce qui est utile, un autre tri enlève les lettres', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'eleves'); await remplir(page, 'dojo'); await page.waitForSelector('.repertoire--lettres');
  const r = await page.evaluate(() => { const l = [...document.querySelectorAll('.repertoire .ligne')], alice = l.find(e => /Alice Petit/.test(e.textContent)); return { alerte: alice.querySelector('.repertoire__alerte').textContent, bavard: l.filter(e => /À jour|Abonné/.test(e.textContent)).length, tous: document.querySelector('.filtre').textContent.trim() + '=' + l.length }; });
  assert.equal(r.alerte, '60 € à encaisser'); assert.equal(r.bavard, 0); assert.match(r.tous, /^Tous (\d+)=\1$/);
  await page.click('[data-a="trier"]'); await page.click('[data-a="trierPar"][data-c="niveau"]'); await page.waitForFunction(() => !document.querySelector('.repertoire--lettres') && document.querySelector('.repertoire .ligne'));
  assert.deepEqual(errs, []);
});

for (const [a, o, vue] of [['dojo', 'DJ', 'eleves'], ['pista', 'PI', 'joueurs']])
  test(`nouvelle ${a === 'dojo' ? '/Dojo' : '/Pista'} : le doigt glisse sur l’alphabet, qui ne bouge jamais, même si la liste est redessinée`, async () => {
    const c = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await c.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(B + '/club/' + a + '.html#/' + vue); await page.waitForFunction(o => window[o] && document.querySelector('.recherche'), o); await page.waitForTimeout(500);
    await remplir(page, a); await page.waitForSelector('.repertoire--lettres'); await page.waitForTimeout(300);
    await page.evaluate(() => { document.querySelector('[data-lettre="C"]').scrollIntoView({ block: 'start', behavior: 'instant' }); window.__annule = 0; document.addEventListener('pointercancel', () => __annule++); }); await page.waitForTimeout(300);
    const cdp = await c.newCDPSession(page), etat = () => page.evaluate(() => { const a = document.querySelector('.repertoire__alphabet'), r = a.getBoundingClientRect(); return { rail: [Math.round(r.top), Math.round(r.height)], ici: a.querySelector('[data-ici]').dataset.l, vu: getComputedStyle(a).visibility }; });
    const centre = k => page.evaluate(k => { const r = document.querySelector(`.repertoire__alphabet [data-l="${k}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, k);
    const doigt = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
    const depart = await etat(); assert.equal(depart.vu, 'visible');
    await doigt('touchStart', await centre('E'));
    for (const k of ['F', 'H', 'M', 'R', 'V', 'Q', 'J']) {
      await doigt('touchMove', await centre(k)); await page.waitForTimeout(80);
      if (k === 'M') { await page.evaluate(o => window[o].redessiner(), o); await page.waitForTimeout(80); }
      const e = await etat(); assert.equal(e.ici, k, a + ' sous le doigt'); assert.deepEqual(e.rail, depart.rail, 'immobile à ' + k);
    }
    await doigt('touchEnd'); await page.waitForTimeout(400);
    const e = await etat(); assert.deepEqual([e.ici, e.rail], ['J', depart.rail], 'au lâcher'); assert.equal(await page.locator('[data-tire]').count(), 0);
    assert.equal(await page.evaluate(() => __annule), 0, 'le navigateur ne reprend pas le geste'); assert.deepEqual(errs, []); await c.close();
  });

/* ---------- une présentation par tri, et le modèle commun des volets (24/12) ---------- */
for (const [a, o, vue, quoi, l] of [
  ['dojo', 'DJ', 'eleves', 'eleves', { nom: '.repertoire', niveau: '.tri-colonnes', seances: '.tri-resume', derniere: '.tri-date', argent: '.tri-resume' }],
  ['dojo', 'DJ', 'groupes', 'groupes', { nom: '.repertoire', niveau: '.tri-barre', seances: '.tri-resume', derniere: '.tri-date', argent: '.tri-resume', jour: '.tri-heure' }],
  ['pista', 'PI', 'joueurs', '', { v: '.pi-j-forme', m: '.tri-barre', t: '.tri-bloc__tete', pts: '.tri-podium', nom: '.repertoire' }]
])
  test(`${vue} : chaque façon de trier a sa présentation, lisible à 360 px et sur ordinateur`, async () => {
    for (const w of [360, 1280]) {
      const { page, errs } = await ouvrir(a, o, w, vue);
      const n = await page.locator('.repertoire a').count();
      for (const [c, repere] of Object.entries(l)) {
        await page.click('.tri-bouton');
        const b = page.locator(`dialog[open] .tri-choix[${a === 'dojo' ? 'data-c' : 'data-v'}="${c}"]`);
        if ((await b.getAttribute('aria-pressed')) === 'true') await page.click('dialog[open] [data-fermer]');
        else await b.click();
        await page.waitForSelector('dialog[open]', { state: 'detached' }).catch(() => {});
        await page.waitForFunction(() => !document.querySelector('dialog[open]'));
        await page.waitForSelector('.repertoire ' + repere + ', ' + repere + '.repertoire');
        const m = await page.evaluate(() => ({ large: document.documentElement.scrollWidth <= innerWidth, bas: [...document.querySelectorAll('.repertoire .ligne')].filter(e => e.offsetHeight < 44).length, deborde: [...document.querySelectorAll('.repertoire .ligne > *')].filter(e => { const r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); return r.right > p.right + 1 || r.left < p.left - 1; }).length }));
        assert.deepEqual(m, { large: true, bas: 0, deborde: 0 }, `${vue} ${c} ${w}`);
        assert.ok((await page.locator('.repertoire .ligne, .tri-podium > a').count()) >= Math.min(n, 3), c + ' : personne ne disparaît');
      }
      assert.deepEqual(errs, []);
      await page.context().close();
    }
  });

test('niveaux : toucher une colonne mène à son bloc ; dernière séance : le bouton message ouvre la discussion', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'eleves');
  await remplir(page, 'dojo');
  await page.evaluate(() => { DJ.A.trierPar({ quoi: 'eleves', c: 'niveau' }); });
  await page.waitForSelector('.tri-colonnes');
  const b = page.locator('.tri-colonnes button').last(), cle = await b.getAttribute('data-tri-aller');
  await b.click();
  await page.waitForFunction(k => { const r = document.querySelector(`[data-tri-cle="${k}"]`).getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; }, cle);
  assert.equal(await b.getAttribute('data-ici'), '');
  await page.evaluate(() => { DJ.A.trierPar({ quoi: 'eleves', c: 'derniere' }); });
  await page.waitForSelector('.tri-ligne .bouton-picto');
  const id = await page.locator('.tri-ligne .bouton-picto').first().getAttribute('data-id');
  await page.locator('.tri-ligne .bouton-picto').first().click();
  await page.waitForFunction(x => DJ.S.vue === 'conversation' && decodeURIComponent(location.hash).endsWith(x), id);
  assert.deepEqual(errs, []);
});

test('volets : même fond que l’appli, champs regroupés, bouton principal toujours visible et qui enregistre', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'planning');
  await page.setViewportSize({ width: 360, height: 600 });
  await page.evaluate(() => DJ.A.nouveauCreneau({}));
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const d = document.querySelector('#dj-panneau'), b = d.querySelector('.panneau__pied [type=submit]').getBoundingClientRect();
    return { fond: getComputedStyle(d).backgroundColor === getComputedStyle(document.body).backgroundColor, champs: d.querySelectorAll('.champs').length, seul: d.querySelectorAll('.bouton--principal').length, vu: b.bottom <= innerHeight && b.top > 0 };
  });
  assert.deepEqual([r.fond, r.champs > 0, r.seul, r.vu], [true, true, 1, true]);
  await page.fill('#dj-panneau [name="titre"]', 'Essai du volet');
  await page.click('#dj-panneau .panneau__pied [type=submit]');
  await page.waitForFunction(() => (DJ.D.offres.creneaux || []).some(c => c.titre === 'Essai du volet'));
  // nouveau message : la recherche ne montre chaque nom qu'une fois
  await page.evaluate(() => { if (document.querySelector('#dj-panneau').open) DJ.fermerPanneau(); DJ.A.nouveauMessage(); });
  const nom = await page.locator('.dj-destinataires').last().locator('.ligne__titre').first().innerText();
  await page.fill('[data-destinataire]', nom);
  assert.equal(await page.locator('.dj-destinataires .ligne:visible').count(), 1);
  await page.fill('[data-destinataire]', 'zzz');
  assert.ok(await page.locator('[data-personne]').isVisible());
  assert.deepEqual(errs, []);
});

test('/Pista abandon ou forfait : un seul volet, le bouton dit qui gagne', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 390, 'bureau');
  const id = await page.evaluate(() => { const m = PI.D.T.matches.find(x => PI.M.etat(x) === 'live'); PI.A.ouvrirMatch({ id: m.id }); return m.id; });
  await page.click('#pi-panneau [data-a="abandon"]');
  assert.ok(await page.locator('#pi-panneau [data-a="confirmerAbandon"]').isDisabled());
  await page.click('#pi-panneau .ligne[data-cote="A"]');
  await page.click('#pi-panneau .pi-wo [data-valeur="forfait"]');
  const r = await page.evaluate(id => ({ b: document.querySelector('#pi-panneau [data-a="confirmerAbandon"]').innerText.trim(), n: PI.M.cote(PI.M.match(id), 'B') }), id);
  assert.equal(r.b, r.n + ' gagnent');
  await page.click('#pi-panneau [data-a="confirmerAbandon"]');
  await page.waitForFunction(id => PI.M.etat(PI.M.match(id)) === 'done' && PI.D.R[id].winner === PI.D.R[id].B, id);
  assert.deepEqual(errs, []);
});

test('/Pista : un e-mail long ne passe pas sous son étiquette, la saison garde son écart, la pastille du tri tient au bouton', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 360, 'statistiques');
  await page.waitForSelector('.pi-saison');
  const r = await page.evaluate(() => {
    const s = document.querySelector('.pi-saison'), ecart = s.nextElementSibling.getBoundingClientRect().top - s.getBoundingClientRect().bottom;
    const d = document.createElement('div');
    d.className = 'liste';
    d.innerHTML = '<button class="ligne" type="button"><span class="avatar">CR</span><span class="ligne__textes"><span class="ligne__titre">Camille Roux</span><span class="ligne__detail">adressetreslonguesanscesure.exemple.fr</span></span><span class="etiquette etiquette--neutre">Sans offre</span></button><button class="tri-bouton" type="button">Nom<b class="nombre">1</b></button>';
    document.querySelector('.pi-page').prepend(d);
    const t = document.createRange();
    t.selectNodeContents(d.querySelector('.ligne__detail'));
    const e = d.querySelector('.etiquette').getBoundingClientRect(), b = d.querySelector('.tri-bouton').getBoundingClientRect(), n = d.querySelector('.nombre').getBoundingClientRect();
    return { ecart: ecart >= 12, email: t.getBoundingClientRect().right <= e.left, pastille: Math.abs(n.right - b.right) <= 8 && Math.abs(n.top - b.top) <= 8 };
  });
  assert.deepEqual(r, { ecart: true, email: true, pastille: true });
  assert.deepEqual(errs, []);
});

for (const width of [360, 1280])
  test('/Pista : cinq pages, trois affichages chacune, sans débordement, à ' + width + ' px', async () => {
    const { page, errs } = await ouvrir('pista', 'PI', width, 'accueil');
    await page.evaluate(() => {
      PI.D.moi = { admin: true, name: 'Marc Lemoine' };
      const reponses = {
        users: { tournaments: 3, guests: 1, users: ['Camille Roux', 'Hugo Blanc'].map((name, i) => ({ id: 'u' + i, name, email: 'adresse', club: 'Club du Lac', tournaments: 3 * i, access: { state: i ? 'expired' : '' }, billing: {} })) },
        clubs: { clubs: [{ id: 'c1', name: 'Club du Lac', users: 1, tournaments: 1, spaces: [] }, { id: 'c2', name: 'club du lac', users: 1, tournaments: 1, spaces: [] }] },
        backups: { keep: 30, backups: [{ name: 'x', at: Date.now(), size: 1e6 }] }
      };
      PI.appel = async u => reponses[Object.keys(reponses).find(k => u.includes(k))] || reponses.backups;
    });
    const soucis = [];
    for (const p of ['accueil', 'tournois', 'calendrier', 'statistiques', 'admin']) {
      await page.evaluate(p => { location.hash = '#/' + p; }, p);
      await page.waitForSelector('[data-a="affichage"][data-page="' + p + '"]');
      const vus = new Set();
      for (const v of ['a', 'b', 'c']) {
        await page.click('[data-a="affichage"]');
        if (v === 'a') assert.equal(await page.locator('#pi-panneau [aria-pressed="true"]').getAttribute('data-v'), 'a', p + ' s’ouvre sur le premier affichage');
        await page.click('#pi-panneau [data-v="' + v + '"]');
        await page.waitForTimeout(350);
        const r = await page.evaluate(() => {
          const z = document.querySelector('.pi-page');
          return {
            texte: z.innerText,
            large: document.documentElement.scrollWidth > innerWidth,
            sort: [...z.querySelectorAll('*')].filter(e => e.offsetWidth && !e.closest('.filtres') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className)
          };
        });
        vus.add(r.texte);
        if (r.large || r.sort.length || /undefined|NaN|\[object/.test(r.texte)) soucis.push([p, v, r.sort.slice(0, 3)]);
      }
      assert.equal(vus.size, 3, p + ' : trois affichages différents');
    }
    assert.deepEqual(soucis, []);
    assert.deepEqual(errs, []);
  });

test('/Pista : l’affichage choisi est retenu page par page ; la saison ouvre un mois, le sommaire ouvre une rubrique', async () => {
  const { page, errs } = await ouvrir('pista', 'PI', 390, 'calendrier');
  await page.click('[data-a="affichage"]');
  await page.click('#pi-panneau [data-v="c"]');
  await page.waitForSelector('.pi-annee');
  await page.reload();
  await page.waitForSelector('.pi-annee');
  assert.equal(await page.locator('.pi-annee > button').count(), 12);
  await page.click('.pi-annee > [aria-current]');
  await page.waitForSelector('.pi-cal');
  // le jour plein ouvre son tournoi, ou la liste du jour
  assert.ok(await page.locator('.pi-cal__jour[data-plein]').count());
  await page.click('[data-a="saisonCal"][data-n="0"]');
  await page.waitForSelector('.pi-annee');
  await page.evaluate(() => { location.hash = '#/tournois'; });
  await page.waitForSelector('[data-a="affichage"][data-page="tournois"]');
  assert.equal(await page.evaluate(() => PI.affichage('tournois')), 'a');
  await page.click('.pi-aff .ligne');
  await page.waitForFunction(() => /^#\/(tournoi\/|terrains)/.test(location.hash));
  assert.deepEqual(errs, []);
});

for (const width of [360, 1280])
  test('/Dojo : poser les séances de la formule d’un groupe, puis en changer le nombre, à ' + width + ' px', async () => {
    const { page, errs } = await ouvrir('dojo', 'DJ', width, 'groupes');
    // un groupe dont la période est finie : cinq séances posées sur dix, le pack d'un élève lié à la formule
    const avant = await page.evaluate(() => {
      const D = DJ.D, auj = DJ.auj(), dates = [];
      for (let d = DJ.plus(auj, -1); dates.length < 5; d = DJ.plus(d, -1)) if (DJ.date(d).getDay() === 2) dates.unshift(d);
      D.modifier('group', 'compet', g => Object.assign(g, { from: dates[0], to: dates[4], cycles: [{ id: 'c1', nom: 'Cycle duo', n: 10, dates }] }));
      D.modifier('eleve', 'camille', e => { e.achats = (e.achats || []).concat({ id: 'lie', t: 'pack', nom: 'Cycle duo', n: 10, prix: 200, d: dates[0], cycle: 'compet:c1' }); });
      const fini = DJ.M.termine(DJ.M.groupe('compet'));
      DJ.ouvrirGroupe('compet');
      return { fini, der: dates[4] };
    });
    assert.ok(avant.fini);
    await page.click('[data-a="poserGroupe"]');
    await page.waitForSelector('[data-form="poser"] [type="submit"]');
    const l = await page.evaluate(() => ({ n: DJ.S.poser.liste.length, mardi: DJ.S.poser.liste.every(x => DJ.date(x.d).getDay() === 2), large: document.documentElement.scrollWidth > innerWidth, titre: document.querySelector('h1').innerText }));
    assert.equal(l.n, 5); assert.ok(l.mardi); assert.ok(!l.large);
    // une séance oubliée, déjà faite : refusée ici, la formule serait dépassée ; puis on en retire une et on l'ajoute
    await page.evaluate(() => DJ.A.poserRetirer({ i: '4' }));
    await page.click('[data-a="poserDate"][data-i=""]');
    await page.fill('#dj-panneau [name="d"]', await page.evaluate(d => DJ.plus(d, -5), avant.der));
    await page.click('#dj-panneau [type="submit"]');
    await page.waitForFunction(() => DJ.S.poser.liste.length === 5);
    await page.click('[data-form="poser"] [type="submit"]');
    await page.waitForSelector('.dj-fonce');
    const apres = await page.evaluate(() => {
      const g = DJ.M.groupe('compet'), c = g.cycles[0], auj = DJ.auj();
      return { n: c.dates.length, venir: DJ.M.seances(auj, DJ.plus(auj, 90), 'tous').filter(x => x.g.id === 'compet').length, fini: DJ.M.termine(g), reste: DJ.M.sansDate(g, c), bouton: !!document.querySelector('[data-a="poserGroupe"]'), texte: document.querySelector('.dj-fonce').innerText };
    });
    // la période du groupe n'a pas bougé : seules les dates posées sont au planning
    assert.equal(apres.n, 10); assert.equal(apres.venir, 4); assert.equal(apres.fini, false); assert.equal(apres.reste, 0); assert.equal(apres.bouton, false);
    assert.ok(!/undefined|NaN/.test(apres.texte), apres.texte);
    await page.waitForTimeout(300);
    await page.click('[data-a="formuleGroupe"]');
    await page.fill('#dj-panneau [name="n"]', '8');
    await page.click('#dj-panneau [type="submit"]');
    await page.waitForTimeout(900); // passé ce délai, ce n’est plus un double appui
    assert.equal(await page.evaluate(() => DJ.M.groupe('compet').cycles[0].n), 10, 'pas moins que les séances posées');
    await page.fill('#dj-panneau [name="n"]', '12');
    await page.click('#dj-panneau [type="submit"]');
    await page.waitForFunction(() => DJ.M.groupe('compet').cycles[0].n === 12);
    const fin = await page.evaluate(() => ({ pack: DJ.D.get('eleve', 'camille').achats.find(a => a.id === 'lie').n, large: document.documentElement.scrollWidth > innerWidth }));
    assert.deepEqual(fin, { pack: 12, large: false });
    if (process.env.PHOTO) { await page.waitForTimeout(700); await page.screenshot({ path: process.env.PHOTO + width + '.png' }); await page.click('[data-a="poserGroupe"]'); await page.waitForTimeout(600); await page.screenshot({ path: process.env.PHOTO + width + '-poser.png' }); }
    assert.deepEqual(errs, []);
  });

for (const width of [360, 820, 1280])
  test('/Dojo : six pages, trois affichages chacune, sans débordement, à ' + width + ' px', async () => {
    const { page, errs } = await ouvrir('dojo', 'DJ', width, 'aujourdhui'), soucis = [];
    for (const [p, adresse] of [['aujourdhui', 'aujourdhui'], ['planning', 'planning'], ['messages', 'messages'], ['eleve', 'eleve/camille'], ['groupe', 'groupe/compet'], ['statistiques', 'statistiques']]) {
      await page.evaluate(a => { location.hash = '#/' + a; }, adresse);
      await page.waitForSelector('[data-a="affichage"][data-page="' + p + '"]');
      const vus = new Set();
      for (const v of ['a', 'b', 'c']) {
        await page.click('[data-a="affichage"][data-page="' + p + '"]');
        if (v === 'a') assert.equal(await page.locator('#dj-panneau [data-page="' + p + '"][aria-pressed="true"]').getAttribute('data-v'), 'a', p + ' s’ouvre sur le premier affichage');
        await page.click('#dj-panneau [data-page="' + p + '"][data-v="' + v + '"]');
        await page.waitForTimeout(400);
        const r = await page.evaluate(() => {
          const z = document.getElementById('dj-page'), h = document.querySelector('.entete__titre');
          return {
            texte: z.innerText,
            large: document.documentElement.scrollWidth > innerWidth,
            titre: h.offsetHeight > 3 * parseFloat(getComputedStyle(h).fontSize),
            sort: [...z.querySelectorAll('*')].filter(e => e.offsetWidth && !e.closest('.filtres, .dj-semaine--trois, .dj-ronds') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className)
          };
        });
        vus.add(await page.evaluate(() => document.getElementById('dj-page').innerHTML));
        if (r.large || r.titre || r.sort.length || /undefined|NaN|\[object/.test(r.texte)) soucis.push([p, v, r.large, r.titre, r.sort.slice(0, 3)]);
      }
      assert.equal(vus.size, 3, p + ' : trois affichages différents');
    }
    assert.deepEqual(soucis, []);
    assert.deepEqual(errs, []);
  });

test('/Dojo : l’affichage choisi est retenu page par page ; le dossier s’ouvre depuis la fiche et en revient', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 390, 'eleve/camille');
  await page.click('[data-a="affichage"]');
  await page.click('#dj-panneau [data-v="b"]');
  await page.reload();
  await page.waitForSelector('[data-a="affichage"]');
  assert.deepEqual(await page.evaluate(() => [DJ.affichage('eleve'), DJ.affichage('groupe')]), ['b', 'a']);
  await page.click('[data-a="eleveOnglet"][data-id="paiements"]');
  await page.waitForSelector('.dossier__panneau');
  assert.match(await page.evaluate(() => location.hash), /^#\/dossier\/camille(\/|%2F)paiements/);
  await page.locator('.dossier__onglet').first().click();
  await page.waitForFunction(() => /camille(\/|%2F)seances/.test(location.hash));
  // changer d'onglet ne remplit pas l'historique : un seul retour ramène à la fiche
  await page.goBack();
  await page.waitForFunction(() => /^#\/eleve\/camille/.test(location.hash));
  await page.waitForSelector('[data-a="affichage"][data-page="eleve"]');
  assert.deepEqual(errs, []);
});

const PAGES_BV = { accueil: 'accueil', agenda: 'agenda', cours: 'cours', reserver: 'reserver', messages: 'messages', club: 'club', parties: 'parties', tournois: 'tournois', equipes: 'equipes', bar: 'bar', vie: 'vie', adherents: 'adherents', moi: 'reglages', gerer: 'gerer' };
for (const width of [360, 820, 1280])
  test('/Buvette : quatorze pages, trois affichages chacune, sans débordement, à ' + width + ' px', async () => {
    const { page, errs } = await ouvrir('buvette', 'BV', width, 'accueil'), soucis = [];
    await page.evaluate(() => { BV.D.role = 'bureau'; });
    for (const [p, adresse] of Object.entries(PAGES_BV)) {
      await page.evaluate(a => { location.hash = '#/' + a; }, adresse);
      await page.waitForSelector('[data-a="affichage"][data-page="' + p + '"]');
      const vus = new Set();
      for (const v of ['a', 'b', 'c']) {
        // le premier choix passe par le panneau, les deux autres par le même geste, sans l'ouvrir : 42 vues à relire
        if (v === 'a') {
          await page.click('[data-a="affichage"][data-page="' + p + '"]');
          assert.equal(await page.locator('#bv-panneau [data-page="' + p + '"][aria-pressed="true"]').getAttribute('data-v'), 'a', p + ' s’ouvre sur le premier affichage');
          await page.click('#bv-panneau [data-page="' + p + '"][data-v="a"]');
        } else await page.evaluate(d => BV.A.choisirAffichage(d), { page: p, v });
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const z = document.getElementById('bv-page'), h = document.querySelector('.entete__titre');
          const defile = e => { for (let q = e.parentElement; q && q !== z; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowX)) return true; return false; };
          return {
            html: z.innerHTML,
            texte: z.innerText,
            large: document.documentElement.scrollWidth > innerWidth,
            titre: h.offsetHeight > 3 * parseFloat(getComputedStyle(h).fontSize),
            sort: [...z.querySelectorAll('*')].filter(e => e.offsetWidth && e.getBoundingClientRect().right > innerWidth + 1 && !defile(e)).map(e => e.className)
          };
        });
        vus.add(r.html);
        if (r.large || r.titre || r.sort.length || /undefined|NaN|\[object|ne s’affiche pas/.test(r.texte)) soucis.push([p, v, r.large, r.titre, r.sort.slice(0, 3)]);
      }
      assert.equal(vus.size, 3, p + ' : trois affichages différents');
    }
    assert.deepEqual(soucis, []);
    assert.deepEqual(errs, []);
  });

test('/Buvette : l’affichage choisi est retenu page par page, et ses gestes répondent', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 390, 'agenda');
  const vue = async (p, v) => {
    await page.evaluate(a => { location.hash = '#/' + a; }, PAGES_BV[p]);
    await page.click('[data-a="affichage"][data-page="' + p + '"]');
    await page.click('#bv-panneau [data-page="' + p + '"][data-v="' + v + '"]');
    await page.waitForTimeout(350);
  };
  await vue('agenda', 'c');
  await page.reload();
  await page.waitForSelector('[data-a="affichage"][data-page="agenda"]');
  assert.deepEqual(await page.evaluate(() => [BV.affichage('agenda'), BV.affichage('cours')]), ['c', 'a']);
  // répondre depuis la page : ce qui attend une réponse diminue
  const avant = await page.evaluate(() => BV.M.attentes().length);
  await page.locator('.bv-ouinon > button').first().click();
  await page.waitForFunction(n => BV.M.attentes().length < n, avant);
  // un filtre du volet se voit dans la page, et s'enlève
  await vue('adherents', 'a');
  await page.click('[data-a="affichage"][data-page="adherents"]');
  await page.click('#bv-panneau [data-a="filtrerVolet"][data-v="niveau"]');
  await page.click('#bv-page [data-a="filtrer"][data-de="adherents"]');
  await page.waitForFunction(() => !document.querySelector('#bv-page [data-a="filtrer"][data-de="adherents"]'));
  // le bar jour par jour : toucher un jour ouvre sa carte
  await vue('bar', 'b');
  assert.equal(await page.locator('.bv-commande').count(), 0);
  await page.locator('[data-a="jourBar"]').first().click();
  await page.waitForSelector('.bv-commande');
  // réserver dans le tableau : le jour et l'heure d'un seul geste
  await vue('reserver', 'c');
  await page.locator('.bv-table [data-a="resaCreneau"]').nth(1).click();
  await page.waitForSelector('.bv-table [data-a="resaCreneau"][aria-pressed="true"]');
  await page.click('#bv-page [data-a="resaSuite"]');
  await page.waitForSelector('#bv-panneau h2, #bv-fenetre h2');
  assert.deepEqual(errs, []);
});

/* les fiches de détail : [page, adresse] ; '' : la prochaine séance */
const FICHES_BV = [['publication', 'publication/p-partie'], ['publication', 'publication/p-sondage'], ['publication', 'publication/p-note'], ['evenement', 'evenement/p-galette'], ['seance', ''], ['conversation', 'conversation/c%3Acompetition'], ['tournoi', 'tournoi/p-tournoi'], ['tournoi', 'tournoi/p-ancien'], ['rencontre', 'rencontre/r1'], ['rencontre', 'rencontre/r0'], ['equipe', 'equipe/dames'], ['adherent', 'adherent/hugo'], ['enseignant', 'enseignant/sarah'], ['suivi', 'suivi']];
const versFiche = (page, a) => page.evaluate(a => {
  const x = BV.M.prochaines()[0];
  location.hash = '#/' + (a || 'seance/' + encodeURIComponent(x.id + '|' + x.k));
}, a);
for (const width of [360, 820, 1280])
  test('/Buvette : dix fiches, trois affichages chacune, sans débordement, à ' + width + ' px', async () => {
    const { page, errs } = await ouvrir('buvette', 'BV', width, 'accueil'), soucis = [];
    for (const [p, adresse] of FICHES_BV) {
      await versFiche(page, adresse);
      await page.waitForSelector('[data-a="affichage"][data-page="' + p + '"]');
      const vus = new Set();
      for (const v of ['a', 'b', 'c']) {
        if (v === 'a') assert.equal(await page.evaluate(p => BV.affichage(p), p), FICHES_BV.find(x => x[0] === p)[1] === adresse ? 'a' : 'c', p + ' s’ouvre sur le premier affichage, puis garde le dernier choisi');
        await page.evaluate(d => BV.A.choisirAffichage(d), { page: p, v });
        await page.waitForTimeout(200);
        const r = await page.evaluate(() => {
          const z = document.getElementById('bv-page'), h = document.querySelector('.entete__titre');
          const defile = e => { for (let q = e.parentElement; q && q !== z; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowX)) return true; return false; };
          return {
            html: z.innerHTML,
            texte: z.innerText,
            large: document.documentElement.scrollWidth > innerWidth,
            titre: h.offsetHeight > 3 * parseFloat(getComputedStyle(h).fontSize),
            sort: [...z.querySelectorAll('*')].filter(e => e.offsetWidth && e.getBoundingClientRect().right > innerWidth + 1 && !defile(e)).map(e => e.className)
          };
        });
        vus.add(r.html);
        if (r.large || r.titre || r.sort.length || /undefined|NaN|\[object|introuvable|ne s’affiche pas/.test(r.texte)) soucis.push([adresse, v, r.large, r.titre, r.sort.slice(0, 3)]);
      }
      // une annonce n'a rien à compter : son premier et son troisième affichage ne diffèrent que par les commentaires
      assert.ok(vus.size >= (adresse.includes('p-note') || adresse.includes('p-sondage') ? 2 : 3), adresse + ' : trois affichages différents');
    }
    assert.deepEqual(soucis, []);
    assert.deepEqual(errs, []);
  });

test('/Buvette : dans une fiche, répondre, inscrire sa famille, écrire et ouvrir les options d’un message', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 390, 'accueil');
  const vue = async (p, a, v) => { await versFiche(page, a); await page.waitForSelector('[data-a="affichage"][data-page="' + p + '"]'); await page.evaluate(d => BV.A.choisirAffichage(d), { page: p, v }); await page.waitForTimeout(250); };
  // une partie : je joue, puis je me retire
  await vue('publication', 'publication/p-partie', 'a');
  await page.click('#bv-page [data-a="jouer"][data-v="ok"]');
  await page.waitForFunction(() => BV.D.get('post', 'p-partie').play.in.includes(BV.D.moi));
  await page.click('#bv-page [data-a="jouer"][data-v=""]');
  await page.waitForFunction(() => !BV.D.get('post', 'p-partie').play.in.includes(BV.D.moi));
  // un commentaire, puis sa ligne
  await page.fill('#bv-page .bv-composer .bv-saisie', 'Je viens avec des balles');
  await page.click('#bv-page .bv-envoyer');
  await page.waitForSelector('.bv-mot:has-text("Je viens avec des balles")');
  // mon commentaire se corrige pendant un quart d'heure
  const mot = await page.evaluate(() => BV.D.liste('msg').find(m => m.x === 'Je viens avec des balles').id);
  await page.evaluate(id => BV.A.modifierMsg({ id }), mot);
  await page.fill('#bv-panneau textarea', 'Je viens avec deux tubes');
  await page.click('#bv-panneau [type="submit"]');
  await page.waitForFunction(id => BV.D.get('msg', id).x === 'Je viens avec deux tubes' && BV.D.get('msg', id).mod, mot);
  // un événement : toute la famille d'un seul geste
  await vue('evenement', 'evenement/p-galette', 'c');
  await page.click('[data-a="venirTous"]');
  await page.waitForFunction(() => BV.M.mes().every(k => BV.D.get('post', 'p-galette').myBy[k] === 'yes'));
  // une séance : la réponse du bas de l'écran
  await vue('seance', '', 'c');
  await page.click('.bv-fixe [data-a="presence"][data-v="ok"]');
  await page.waitForSelector('.bv-fixe [data-a="presence"][aria-pressed="true"]');
  // une discussion : toucher un message ouvre ses options ; les membres sont dans ses infos
  await vue('conversation', 'conversation/c%3Acompetition', 'a');
  await page.locator('[data-options] .bv-bulle').first().click();
  await page.waitForSelector('#bv-panneau h2');
  await page.keyboard.press('Escape');
  await page.click('[data-a="infosConv"]');
  await page.waitForSelector('#bv-panneau a[href="#/adherent/hugo"]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('bv-panneau').open);
  // une partie partagée devient une carte, avec son bouton
  await page.waitForSelector('.bv-carte [data-a="jouer"]');
  // chercher un mot ne garde que les messages qui le contiennent
  await page.evaluate(() => BV.A.chercherDans({ id: 'c:competition' }));
  await page.waitForSelector('[data-cherche="motConv"]:focus');
  await page.fill('[data-cherche="motConv"]', 'bandeja');
  await page.waitForFunction(() => document.querySelectorAll('.discussion .bv-bulle').length === 1);
  await page.evaluate(() => BV.A.chercherDans({ id: 'c:competition' }));
  // un enseignant : une heure libre mène à la réservation, déjà choisie
  await vue('enseignant', 'enseignant/sarah', 'a');
  await page.locator('[data-a="resaAller"]').first().click();
  await page.waitForFunction(() => location.hash === '#/reserver/sarah');
  await page.waitForSelector('[data-a="resaCreneau"][aria-pressed="true"]');
  assert.deepEqual(errs, []);
});

test('/Buvette : réserver depuis la fiche d’un enseignant, en trois gestes', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 360, 'accueil');
  await versFiche(page, 'enseignant/sarah');
  await page.evaluate(() => BV.A.choisirAffichage({ page: 'enseignant', v: 'b' }));
  await page.waitForSelector('[data-a="resaDirect"][disabled]');
  await page.locator('[data-a="profFormule"]').nth(1).click();
  await page.waitForSelector('[data-a="profFormule"]:nth-child(2)[aria-pressed="true"]');
  await page.locator('[data-a="profFormule"]').nth(0).click();
  await page.locator('[data-a="profJour"]:not([disabled])').nth(1).click();
  await page.locator('[data-a="profHeure"]').nth(1).click();
  await page.waitForSelector('[data-a="resaDirect"]:not([disabled])');
  assert.match(await page.textContent('[data-a="resaDirect"]'), /Réserver, .*9\sh\s30, 40\s€/);
  await page.click('[data-a="resaDirect"]');
  await page.waitForSelector('#bv-panneau [name="objectif"]');
  assert.match(await page.textContent('#bv-panneau h2'), /Confirmer la réservation/);
  assert.deepEqual(errs, []);
});

test('/Buvette : la fiche publiée depuis /Dojo se lit, une fiche masquée ne montre rien', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 390, 'accueil');
  await versFiche(page, 'enseignant/sarah');
  await page.evaluate(() => BV.D.modifier('member', 'sarah', m => Object.assign(m.pro, { tel: '01 02 03 04 05', web: 'javascript:alert(1)', book: 'exemple.fr/resa' })));
  await page.waitForSelector('#bv-page a[href="tel:0102030405"]');
  assert.equal(await page.locator('#bv-page a[href^="javascript"]').count(), 0);
  assert.equal(await page.locator('#bv-page a[href="https://exemple.fr/resa"]').count(), 1);
  assert.match(await page.textContent('.prof-affiche'), /Diplôme d’État, enseigne depuis 2014/);
  await page.evaluate(() => BV.D.modifier('member', 'sarah', m => { m.pro.on = false; }));
  await page.waitForFunction(() => !document.querySelector('#bv-page a[href^="tel:"]') && !/Diplôme/.test(document.querySelector('.prof-affiche').textContent));
  assert.deepEqual(errs, []);
});

test('/Dojo : la fiche de l’enseignant, ses trois affichages, le code à scanner', async () => {
  for (const largeur of [360, 1180]) {
    const { page, errs } = await ouvrir('dojo', 'DJ', largeur, 'aujourdhui');
    await page.evaluate(() => DJ.aller('reglage', 'profil'));
    await page.waitForSelector('.prof-affiche');
    for (const v of ['b', 'c', 'a']) {
      await page.evaluate(x => DJ.A.choisirAffichage({ page: 'profil', v: x }), v);
      await page.waitForSelector(v === 'b' ? '.dj-rempli' : v === 'c' ? '.dj-code__cadre svg:not(.picto)' : '[data-direct="affiche"]');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, v + ' à ' + largeur);
    }
    assert.deepEqual(errs, []);
  }
});

test('/Dojo : les filtres de la liste des messages', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'messages');
  const noms = () => page.locator('.dj-conv').count();
  const tout = await noms();
  await page.click('[data-a="messagesFiltre"][data-id="groupes"]');
  await page.waitForFunction(n => document.querySelectorAll('.dj-conv').length < n, tout);
  const groupes = await noms();
  await page.click('[data-a="messagesFiltre"][data-id="eleves"]');
  await page.waitForFunction(n => document.querySelectorAll('.dj-conv').length === n, tout - groupes);
  assert.deepEqual(errs, []);
});

test('/Buvette : un stage et son programme, du formulaire à la lecture', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 360, 'accueil');
  const noms = () => page.evaluate(() => [...document.querySelectorAll('.prog-etape')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const ajouter = async (titre, faire = async () => {}) => {
    const n = (await noms()).length;
    await page.click('.prog > [data-a="progEtape"]');
    await page.fill('#prog-f [name="t"]', titre);
    await faire();
    await page.click('button[form="prog-f"]');
    await page.waitForFunction(x => document.querySelectorAll('.prog-etape').length === x && !document.getElementById('bv-panneau').open, n + 1);
  };
  await page.evaluate(() => BV.annonce());
  await page.click('[data-seg-nom="sorte"] [data-valeur="stage"]');
  await page.fill('#bv-panneau [name="title"]', 'Stage de février');
  await page.fill('#bv-panneau [name="d"]', '2027-02-15');
  await page.fill('#bv-panneau [name="d2"]', '2027-02-17');
  await page.fill('#bv-panneau [name="h1"]', '10:00');
  await page.click('[data-a="progDuForm"]');
  await page.waitForSelector('.prog');
  await page.waitForFunction(() => !document.getElementById('bv-panneau').open);
  await ajouter('Échauffement <b>', async () => { await page.click('[data-prog-duree="15"]'); await page.click('[data-prog-aussi="2027-02-17"]'); });
  await ajouter('Volées');
  assert.deepEqual(await noms(), ['10 h Échauffement <b>', '10 h 15 Volées']);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.prog').getBoundingClientRect().right <= innerWidth - 8), true);
  // glisser à la souris, puis au clavier : les heures suivent
  const p = await page.locator('.prog-poignee').first().boundingBox();
  await page.mouse.move(p.x + 10, p.y + 20); await page.mouse.down();
  await page.mouse.move(p.x + 10, p.y + 100, { steps: 5 }); await page.mouse.up();
  await page.waitForFunction(() => /Volées/.test(document.querySelector('.prog-etape').textContent));
  assert.deepEqual(await noms(), ['10 h Volées', '10 h 30 Échauffement <b>']);
  await page.locator('.prog-poignee').first().focus(); await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => /Échauffement/.test(document.querySelector('.prog-etape').textContent));
  // retour au formulaire : rien n'est perdu ; les dates bougent, le programme suit
  await page.click('[data-a="progGarder"]');
  await page.waitForSelector('#bv-panneau[open] [name="title"]');
  assert.equal(await page.inputValue('#bv-panneau [name="title"]'), 'Stage de février');
  assert.match(await page.textContent('[data-si-stage]'), /3 étapes, 1 jour à remplir/);
  await page.fill('#bv-panneau [name="d"]', '2027-02-22');
  await page.fill('#bv-panneau [name="d2"]', '2027-02-24');
  await page.click('#bv-panneau [type="submit"]');
  await page.waitForFunction(() => BV.D.liste('post').some(x => x.title === 'Stage de février'));
  const id = await page.evaluate(() => BV.D.liste('post').find(x => x.title === 'Stage de février').id);
  assert.deepEqual(await page.evaluate(i => Object.keys(BV.D.get('post', i).prog).sort(), id), ['2027-02-22', '2027-02-24']);
  // la lecture, jour par jour ; un adhérent qui n'organise pas ne règle rien
  await page.waitForFunction(() => !document.getElementById('bv-panneau').open);
  await versFiche(page, 'evenement/' + id);
  await page.waitForSelector('.prog-fil');
  assert.equal(await page.locator('.prog-fil > li').count(), 2);
  await page.click('.prog-bande [data-d="2027-02-24"]');
  await page.waitForFunction(() => document.querySelectorAll('.prog-fil > li').length === 1);
  await page.click('.prog-bande [data-d="2027-02-23"]');
  await page.waitForSelector('.prog-vide');
  await versFiche(page, 'evenement/p-stage');
  await page.waitForSelector('.prog-fil');
  await page.waitForFunction(() => /vacances/i.test(document.querySelector('#bv-page').innerText) && !document.querySelector('#bv-page .prog-ligne'));
  // l'éditeur quitté sans enregistrer : on propose de reprendre
  await page.evaluate(i => BV.aller('programme', i), id);
  await page.waitForSelector('.prog-etape');
  await page.locator('.prog-etape').first().click();
  await page.click('[data-a="progSupprimer"]');
  await page.waitForFunction(() => document.querySelectorAll('.prog-etape').length === 1);
  await page.evaluate(() => BV.aller('accueil'));
  await page.waitForSelector('.message:has-text("Programme pas enregistré")');
  assert.equal(await page.evaluate(i => BV.D.get('post', i).prog['2027-02-22'].length, id), 2);
  assert.deepEqual(errs, []);
});

test('/Dojo : le programme d’un stage ouvert aux inscriptions', async () => {
  const { page, errs } = await ouvrir('dojo', 'DJ', 360, 'groupes');
  const id = await page.evaluate(() => {
    const j = [3, 4, 5].map(n => DJ.plus(DJ.auj(), n)), id = DJ.nouvelId('p');
    DJ.D.modifier('post', id, p => Object.assign(p, { by: DJ.D.moi, at: Date.now(), kind: 'niveaux', nv: { mode: 'cours', stage: true, sport: 'Padel', theme: 'Stage volée', time: '10 h', dur: '2 h', dates: j, tiers: [{ id: 't1', lo: '3', hi: '5', places: 3, max: 6 }], ins: {}, at: {} } }));
    DJ.aller('collectif', id);
    return id;
  });
  await page.click('.prog-ligne');
  await page.click('.prog > [data-a="progEtape"]');
  await page.fill('#prog-f [name="t"]', 'Échauffement');
  await page.click('button[form="prog-f"]');
  await page.waitForSelector('.prog-etape');
  await page.waitForFunction(() => !document.getElementById('dj-panneau').open);
  await page.click('[data-a="progCopier"]');
  await page.click('[data-a="progColler"]');
  await page.waitForFunction(() => !document.getElementById('dj-panneau').open);
  await page.click('[data-a="progApercu"]');
  await page.waitForSelector('#dj-panneau .prog-fil');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('dj-panneau').open);
  await page.click('[data-a="progGarder"]');
  await page.waitForSelector('.prog-ligne:has-text("3 étapes, tous les jours remplis")');
  assert.equal(await page.evaluate(i => Object.values(DJ.D.get('post', i).prog).every(l => l[0].h === '10 h' && l[0].f === '10 h 30'), id), true);
  assert.deepEqual(errs, []);
});

test('/Buvette : la présentation publique se lit partout', async () => {
  for (const width of [360, 820, 1280]) {
    const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    await page.goto(B + '/club/presentation');
    assert.match(await page.locator('h1').innerText(), /ton club, dans ta poche/i);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, width + ' px');
    assert.equal(await page.locator('svg.pic path').first().count(), 1, 'pictos dessinés');
    assert.deepEqual(errs, []);
  }
});

/* ---------- /Buvette avec de vrais comptes : le bureau crée le club, une adhérente le rejoint ;
   tout ce que chacun fait est accepté par le serveur et se voit chez l'autre ---------- */
async function membreBuvette(nom, first, last) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), soucis = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => soucis.push('erreur : ' + e.message));
  page.on('response', async r => {
    if (!/\/api\//.test(r.url())) return;
    if (r.status() >= 400) soucis.push(`${r.status()} ${r.url().slice(B.length)} ${(await r.text().catch(() => '')).slice(0, 200)}`);
    else if (/\/ops$/.test(r.url())) ((await r.json().catch(() => ({}))).rejected || []).forEach(x => soucis.push('refus : ' + JSON.stringify(x)));
  });
  const r = await page.context().request.post(B + '/api/auth/signup', { data: { email: nom + '@exemple.test', password: 'essai-' + Date.now(), first, last } });
  assert.equal(r.status(), 200);
  await page.goto(B + '/club/buvette.html');
  await page.waitForFunction(() => window.BV && ['live', 'sans-club'].includes(BV.D.mode) && document.querySelector('h1'));
  return { page, soucis };
}
const remplirBV = (page, nom, champs = {}) => page.evaluate(async ([nom, champs]) => {
  const f = document.querySelector(nom.startsWith('garde:') ? `form[data-garde="${nom.slice(6)}"]` : `form[data-form="${nom}"]`);
  if (!f) throw new Error('pas de formulaire ' + nom);
  for (const [k, v] of Object.entries(champs)) {
    let i = f.querySelector(`[name="${k}"]`);
    if (!i) { const o = f.querySelector('[data-choix-nom="' + k + '"]'); if (!o) throw new Error(nom + ' : pas de champ ' + k); [...o.querySelectorAll('.option')].find(x => x.dataset.v === v).click(); continue; }
    if (i.type === 'radio') i = [...f.querySelectorAll(`[name="${k}"]`)].find(x => x.value === v);
    if (/checkbox|radio/.test(i.type)) i.checked = v !== false; else i.value = v;
    i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
  }
  f.requestSubmit();
  await new Promise(ok => setTimeout(ok, 900));
}, [nom, champs]);
const gesteBV = (page, a, d = {}) => page.evaluate(async ([a, d]) => { BV.A[a](d); await new Promise(ok => setTimeout(ok, 350)); }, [a, d]);
const ouiBV = async page => { await page.waitForSelector('#bv-fenetre [data-choix="1"]'); await page.evaluate(() => document.querySelector('#bv-fenetre [data-choix="1"]').click()); };

test('/Buvette : du club créé à la vie du club, à deux comptes', async () => {
  const a = await membreBuvette('buvette-bureau', 'Marc', 'Lemoine'), b = await membreBuvette('buvette-adherente', 'Camille', 'Roux');
  assert.equal(await a.page.evaluate(() => BV.D.mode), 'sans-club');
  await remplirBV(a.page, 'creerClub', { name: 'Club Essai', short: 'CE' });
  await ouiBV(a.page);
  await a.page.waitForFunction(() => BV.D.mode === 'live' && BV.D.code);
  assert.equal(await a.page.evaluate(() => BV.D.role), 'bureau');
  await remplirBV(b.page, 'rejoindre', { code: await a.page.evaluate(() => BV.D.code) });
  await b.page.waitForFunction(() => BV.D.mode === 'live' && BV.D.moi);
  const kb = await b.page.evaluate(() => BV.D.moi);
  assert.equal(await b.page.evaluate(() => BV.D.valide), false);
  assert.match(await b.page.evaluate(() => document.body.innerText), /demande est envoyée|Adhésion à valider/);
  await b.page.evaluate(() => document.querySelector('[data-a="demanderAcces"]') && BV.A.demanderAcces());
  await a.page.waitForFunction(() => BV.aGerer() === 1);
  await gesteBV(a.page, 'adhOui', { id: kb });
  await b.page.waitForFunction(() => BV.D.valide === true);

  // chacun publie, l'autre aime, commente, répond
  await gesteBV(a.page, 'nouvellePub', { v: 'annonce' });
  await remplirBV(a.page, 'annonce', { title: 'La piste 3 rouvre', body: 'Dès ce soir.' });
  await b.page.waitForFunction(() => BV.D.liste('post').some(p => p.title === 'La piste 3 rouvre'));
  const pub = await b.page.evaluate(() => BV.D.liste('post').find(p => p.title === 'La piste 3 rouvre').id);
  await gesteBV(b.page, 'aimer', { id: pub });
  await b.page.evaluate(id => BV.aller('publication', id), pub); await b.page.waitForSelector('.bv-composer .bv-saisie');
  await b.page.evaluate(async () => { const i = document.querySelector('.bv-composer .bv-saisie'); i.value = 'Super !'; i.dispatchEvent(new Event('input', { bubbles: true })); i.form.requestSubmit(); await new Promise(ok => setTimeout(ok, 500)); });
  await a.page.waitForFunction(id => (BV.D.get('post', id).likers || []).length === 1 && BV.M.commentaires(id).length === 1, pub);
  await gesteBV(b.page, 'nouvellePub', { v: 'partie' }); await remplirBV(b.page, 'partie');
  await a.page.waitForFunction(() => BV.M.parties().length === 1);
  await gesteBV(b.page, 'nouvelleIdee'); await remplirBV(b.page, 'idee', { title: 'Un mur', body: 'Pour jouer seul' });
  await a.page.waitForFunction(() => BV.M.idees().length === 1);
  await gesteBV(a.page, 'repondreIdee', { id: await a.page.evaluate(() => BV.M.idees()[0].id) }); await remplirBV(a.page, 'repIdee', { st: 'etude', rep: 'On regarde' });
  await b.page.waitForFunction(() => BV.M.idees()[0].st === 'etude');

  // le bureau remplit le club
  await gesteBV(a.page, 'produit'); await remplirBV(a.page, 'produit', { name: 'Croque', price: '6', pts: '20' });
  await gesteBV(a.page, 'partenaire'); await remplirBV(a.page, 'partenaire', { name: 'Boulangerie', desc: 'Dix pour cent' });
  await gesteBV(a.page, 'commission'); await remplirBV(a.page, 'commission', { name: 'Animations', desc: 'Les fêtes' });
  await gesteBV(a.page, 'creerForm'); await remplirBV(a.page, 'formNeuf', { title: 'Tes envies', q0: 'Quand joues-tu ?', t0: 'unique', o0: 'Matin\nSoir', r0: true });
  await gesteBV(a.page, 'tarif'); await remplirBV(a.page, 'tarif', { n: 'Adulte', d: 'Accès libre', p: '240' });
  await gesteBV(a.page, 'ecrireActu'); await remplirBV(a.page, 'actu', { title: 'Nouvel éclairage', body: 'Un.\n\nDeux.' });
  await a.page.evaluate(() => BV.aller('gestion', 'infos')); await a.page.waitForTimeout(300);
  await remplirBV(a.page, 'garde:infosClub', { addr: '12 allée des Pins' });
  await b.page.waitForFunction(() => ['bar', 'partner', 'comm', 'form', 'art'].every(c => BV.D.liste(c).length === 1) && (BV.M.conf().form || []).length === 1 && BV.M.info().addr === '12 allée des Pins');

  // l'adhérente : commission, formulaire, repas, enfant, son jeu, ses notifications, l'événement
  const ids = await b.page.evaluate(() => ({ c: BV.D.liste('comm')[0].id, f: BV.D.liste('form')[0].id }));
  await gesteBV(b.page, 'rejoindreComm', { id: ids.c });
  await b.page.evaluate(id => BV.aller('formulaire', id), ids.f); await b.page.waitForTimeout(300);
  await gesteBV(b.page, 'repQ', { v: 'Soir' }); await remplirBV(b.page, 'question');
  await a.page.waitForFunction(() => BV.D.liste('rep').length === 1 && (BV.D.liste('comm')[0].req || []).length === 1);
  await gesteBV(a.page, 'commOui', { id: ids.c, k: kb });
  await b.page.waitForFunction(() => BV.D.liste('comm')[0].mem.includes(BV.D.moi));
  await gesteBV(b.page, 'enfant'); await remplirBV(b.page, 'enfant', { n: 'Léo Roux', bd: '2016-09-03', photoOk: true });
  assert.equal(await b.page.evaluate(() => BV.M.enfants().length), 1);
  await b.page.evaluate(() => BV.aller('reglage', 'jeu')); await b.page.waitForTimeout(300);
  await remplirBV(b.page, 'garde:jeu', { lic: '1234567A' });
  await a.page.waitForFunction(k => BV.D.get('member', k).lic === '1234567A', kb);
  await b.page.evaluate(() => BV.aller('reglage', 'notifications')); await b.page.waitForTimeout(400);
  await b.page.evaluate(() => document.querySelector('[data-type-notif="play"]').click());
  await gesteBV(a.page, 'nouvellePub', { v: 'annonce' });
  await a.page.evaluate(() => [...document.querySelectorAll('#bv-panneau .segments *')].find(x => x.textContent.trim() === 'Événement').click()); await a.page.waitForTimeout(300);
  await remplirBV(a.page, 'annonce', { title: 'Galette', d: new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10) });
  await b.page.waitForFunction(() => BV.M.evenements().length === 1);
  await gesteBV(b.page, 'repondreEvent', { id: await b.page.evaluate(() => BV.M.evenements()[0].id), k: kb, v: 'yes' });
  await a.page.waitForFunction(() => BV.M.inscrits(BV.M.evenements()[0]).length === 1);

  await gesteBV(a.page, 'mettreEnAvant');
  await a.page.evaluate(() => { document.querySelector('#bv-f-enAvant input[type="checkbox"]').checked = true; });
  await remplirBV(a.page, 'enAvant', { titre: 'Ce mois-ci au club' });
  await b.page.waitForFunction(() => { const p = BV.D.liste('post').find(x => x.kind === 'promo'); return p && /#\/evenement\//.test(BV.evenementsPromus(p)); });
  await a.page.evaluate(() => BV.aller('gestion', 'saison')); await a.page.waitForFunction(() => /Offre du club/i.test(document.body.innerText));

  // on rouvre : tout est enregistré, chaque écran s'ouvre, le serveur n'a rien refusé
  for (const { page, soucis } of [a, b]) {
    await page.waitForTimeout(600); await page.reload();
    await page.waitForFunction(() => window.BV && BV.D.mode === 'live' && BV.D.liste('post').length > 3);
    assert.deepEqual(await page.evaluate(async () => {
      const r = [];
      for (const v of Object.keys(BV.ECRANS)) { BV.aller(v); await new Promise(ok => setTimeout(ok, 90)); if (/ne s’affiche pas|undefined|NaN|\[object/.test(document.body.innerText)) r.push(v); if (document.documentElement.scrollWidth > innerWidth) r.push(v + ' déborde ' + [...document.querySelectorAll('main *')].filter(x => x.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map(x => x.className).join(' | ')); }
      return r;
    }), []);
    assert.deepEqual(soucis, []);
  }
  await b.page.evaluate(() => { BV.A.seDeconnecter(); });
  await ouiBV(b.page);
  await b.page.waitForFunction(() => window.BV && BV.D.mode === 'demo');
});

/* ---------- /Buvette à son adresse habituelle (25/12) : l'appli installée s'ouvre sans réseau, les anciennes adresses marchent ---------- */
test('sans réseau : /Buvette, à son adresse, rouvre le club et ses anciens liens', async () => {
  // un relais local qui parle au serveur au nom du domaine : le navigateur n'accepte le mode hors connexion que sur 127.0.0.1 ou en https
  const { createServer, request } = await import('node:http');
  const relais = createServer((q, r) => {
    const vers = request(B + q.url, { method: q.method, headers: { ...q.headers, 'x-forwarded-host': 'buvette.riseandmove.fr' } }, a => {
      const h = { ...a.headers };
      if (h['set-cookie']) h['set-cookie'] = h['set-cookie'].map(c => c.replace(/; *Domain=[^;]+/i, ''));
      r.writeHead(a.statusCode, h);
      a.pipe(r);
    });
    vers.on('error', () => r.destroy());
    q.pipe(vers);
  });
  await new Promise(ok => relais.listen(0, '127.0.0.1', ok));
  const hote = 'http://127.0.0.1:' + relais.address().port;
  let ctx;
  try {
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(hote + '/demo');
    await page.waitForFunction(() => window.BV && BV.D.mode === 'demo' && document.querySelector('h1'));
    // un compte, son club, une publication : tout se fait depuis la page, avec son vrai cookie
    await page.evaluate(async mdp => {
      const p = async (u, d) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
      await p('/api/auth/signup', { email: 'buvette-sans-reseau@exemple.test', password: mdp, first: 'Inès', last: 'Faure' });
      const c = await p('/api/ram/clubs', { name: 'Club Hors Ligne' });
      await p('/api/ram/c/' + c.id + '/ops', { ops: [{ coll: 'post', id: 'p1', op: 'put', data: { by: c.key, kind: 'annonce', title: 'Bonjour le club', body: '', at: Date.now() } }] });
      localStorage.setItem('ram-club', c.id);
    }, 'essai-' + Date.now());
    const pret = () => page.waitForFunction(() => window.BV && BV.D.mode === 'live' && BV.D.liste('post').some(p => p.id === 'p1') && document.querySelector('h1'));
    await page.goto(hote + '/');
    await pret();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.waitForTimeout(2500);
    await ctx.setOffline(true);
    await page.goto(hote + '/');
    await pret();
    assert.match(await page.textContent('#bv-page'), /Bonjour le club/);
    // l'adresse des notifications déjà reçues
    await page.goto(hote + '/index.html#/post/p1');
    await pret();
    await page.waitForFunction(() => location.hash === '#/publication/p1');
    await ctx.setOffline(false);
    // l'ancienne version pour 24 h, puis retour
    await page.goto(hote + '/ancienne');
    await page.waitForSelector('#tabs', { state: 'attached' });
    await page.goto(hote + '/nouvelle');
    await pret();
    assert.deepEqual(errs, []);
  } finally {
    if (ctx) await ctx.close();
    relais.closeAllConnections();
    relais.close();
  }
});

/* ---------- couleurs de l'interface, étiquettes des adhérents, cadres de photo (24/12/2026) ---------- */
for (const [appli, objet] of [['dojo', 'DJ'], ['pista', 'PI'], ['buvette', 'BV']])
  test(`nouvelle /${appli} : les couleurs se choisissent, restent sur l’appareil et reviennent à l’origine`, async () => {
    const { page, errs } = await ouvrir(appli, objet, 360, 'reglage/apparence');
    const jeton = n => page.evaluate(x => getComputedStyle(document.documentElement).getPropertyValue('--c-' + x).trim(), n);
    const avant = [await jeton('primary'), await jeton('structure')];
    await page.click('[data-harmonie="3"]');
    const ocean = [await jeton('primary'), await jeton('structure')];
    assert.ok(ocean[0] !== avant[0] && ocean[1] !== avant[1], 'l’harmonie change les boutons et le menu');
    await page.evaluate(() => { const i = document.querySelector('[data-couleur="structure"]'); i.value = '#ffffff'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    const blanc = await page.evaluate(() => { const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue('--c-' + n).trim(); return Teintes.contraste(v('structure'), v('on-structure')); });
    assert.ok(blanc > 7, 'un menu blanc devient un menu gris foncé, son texte se lit');
    assert.equal(await page.evaluate(() => document.querySelectorAll('[data-harmonie][aria-checked="true"]').length), 0, 'une couleur à soi n’est plus une harmonie');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const gris = await jeton('structure');
    await page.reload(); await page.waitForFunction(() => document.querySelector('h1'));
    assert.equal(await jeton('structure'), gris, 'gardé après rechargement');
    await page.evaluate(([o]) => window[o].aller('reglage', 'apparence'), [objet]);
    await page.waitForSelector('[data-harmonie="0"]'); await page.click('[data-harmonie="0"]');
    assert.deepEqual([await jeton('primary'), await jeton('structure')], avant);
    assert.equal(await page.evaluate(a => localStorage.getItem(a + '-couleurs'), appli), null);
    assert.deepEqual(errs, []);
    await page.close();
  });

test('nouvelle /Buvette : le bureau crée une étiquette, la donne, et le répertoire se filtre', async () => {
  for (const l of [360, 1280]) {
    const { page, errs } = await ouvrir('buvette', 'BV', l, 'accueil');
    await page.evaluate(() => { BV.D.role = 'bureau'; BV.aller('gestion', 'etiquettes'); });
    await page.click('.bv-page [data-a="tagEdit"]:not([data-id]), #bv-page [data-a="tagEdit"]:not([data-id])');
    await page.fill('[name="nomTag"]', 'Juge <b>arbitre</b>');
    await page.click('[data-un-de="coulTag"] [data-v="violet"]'); await page.click('[data-un-de="pictoTag"] [data-v="terrain"]');
    assert.equal(await page.textContent('[data-apercu-tag]'), 'Juge <b>arbitre</b>', 'l’aperçu suit, sans exécuter de code');
    await page.click('#bv-panneau [type="submit"]'); await page.waitForFunction(() => BV.M.etiquettes().length === 4);
    const id = await page.evaluate(() => BV.M.etiquettes()[3].id);
    await page.waitForTimeout(500);
    await page.click(`[data-a="tagQui"][data-id="${id}"]`); await page.fill('[data-cherche-porteur]', 'zoe');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#bv-panneau [data-nom]')].filter(x => x.offsetHeight).length), 1);
    await page.click('#bv-panneau [data-v="zoe"]'); await page.click('#bv-panneau [type="submit"]');
    await page.waitForFunction(i => BV.D.get('member', 'zoe').tags.includes(i), id);
    assert.deepEqual(await page.evaluate(() => BV.D.get('member', 'thomas').tags), ['benevole', 'capitaine'], 'les autres gardent les leurs');
    await page.waitForTimeout(500);
    const r = await page.evaluate(async i => {
      const w = ms => new Promise(ok => setTimeout(ok, ms));
      BV.F.adherents = 'tag:' + i; BV.aller('adherents'); await w(300);
      const un = [...document.querySelectorAll('#bv-page .ligne .ligne__titre')].map(x => x.textContent);
      BV.aller('adherent', 'zoe'); await w(300);
      return { un, fiche: [...document.querySelectorAll('#bv-page .bv-fonce .bv-tag')].map(x => x.textContent), large: document.documentElement.scrollWidth > innerWidth };
    }, id);
    assert.deepEqual(r, { un: ['Zoé Perrin'], fiche: ['Bénévole', 'Juge <b>arbitre</b>'], large: false });
    await page.evaluate(() => BV.aller('gestion', 'etiquettes')); await page.waitForTimeout(300);
    await page.click(`[data-a="tagEdit"][data-id="${id}"]`); await page.click('[data-a="tagSuppr"]');
    await page.waitForSelector('#bv-fenetre[open]'); await page.getByRole('button', { name: 'Supprimer', exact: true }).last().click();
    await page.waitForFunction(() => BV.M.etiquettes().length === 3);
    assert.deepEqual(await page.evaluate(() => BV.D.get('member', 'zoe').tags), ['benevole']);
    assert.deepEqual(errs, []);
    await page.close();
  }
});

test('nouvelle /Buvette : un cadre gagné se porte, un cadre pas gagné ne s’affiche jamais', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 360, 'reglage/trophees');
  const etat = async () => { await page.waitForTimeout(250); return page.evaluate(() => ({ porte: document.querySelector('.bv-cadre[aria-checked="true"] .bv-cadre__nom').textContent, moi: BV.M.cadre(BV.D.moi) })); };
  assert.deepEqual(await etat(), { porte: 'Argent', moi: 2 }, 'le plus haut par défaut');
  await page.click('.bv-cadre[data-v="1"]'); assert.deepEqual(await etat(), { porte: 'Bronze', moi: 1 });
  await page.click('.bv-cadre[data-v="6"]'); assert.deepEqual(await etat(), { porte: 'Bronze', moi: 1 }, 'la Légende se gagne');
  assert.equal(await page.evaluate(() => { BV.D.get('member', 'ines').cadre = 6; return BV.M.cadre('ines') + (BV.visage('ines').includes('cadre') ? ' affiché' : ''); }), '0');
  await page.click('.bv-cadre[data-v="2"]'); assert.equal(await page.evaluate(() => 'cadre' in BV.D.get('member', BV.D.moi)), false, 'le suivant viendra tout seul');
  assert.deepEqual(errs, []);
  await page.close();
});

test('nouvelle /Buvette : l’album des trophées, la page d’un trophée et les trois autocollants de la fiche', async () => {
  const { page, errs } = await ouvrir('buvette', 'BV', 360, 'reglage/trophees');
  assert.equal(await page.locator('.bv-ecu').count(), 19);
  assert.equal(await page.locator('.bv-ecu .bv-autocollant').count(), 19);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'rien ne déborde');
  await page.click('.bv-ecu[href="#/trophee/like"]');
  await page.waitForSelector('.bv-page-trophee');
  assert.match(await page.locator('.bv-page-trophee').innerText(), /Supporter en Bronze[\s\S]*Encore 66 pour Argent/i);
  const vitrine = () => page.evaluate(() => BV.M.vitrine(BV.D.moi).map(x => x.id));
  const avant = await vitrine();
  assert.equal(avant.length, 3);
  await page.click('[data-a="montrerTrophee"]');
  await page.waitForFunction(() => BV.M.vitrine(BV.D.moi).some(x => x.id === 'like'));
  assert.deepEqual(await vitrine(), [avant[0], avant[1], 'like'], 'trois au plus');
  await page.getByRole('button', { name: 'Retirer de ma fiche' }).click();
  await page.waitForFunction(() => BV.M.vitrine(BV.D.moi).length === 2);
  assert.equal(await page.evaluate(() => { BV.D.get('member', 'ines').vitrine = ['like', 'inconnu']; return BV.vitrine('ines'); }), '', 'un trophée pas gagné ne s’affiche jamais');
  await page.evaluate(() => BV.aller('adherent', 'hugo'));
  await page.waitForSelector('.bv-trois');
  assert.equal(await page.locator('.bv-trois > a').count(), 3);
  assert.deepEqual(errs, []);
  await page.close();
});

/* l'écran de lancement (socle/lancement.*) : affiché avant les scripts, dans le mode choisi, puis retiré sans gêner ; l'image d'iOS à la taille exacte */
const LANCEMENT = { dojo: ['rgb(224, 245, 10)', 'rgb(51, 42, 74)', 'DJ'], pista: ['rgb(116, 16, 42)', 'rgb(74, 22, 37)', 'PI'], buvette: ['rgb(36, 103, 214)', 'rgb(28, 51, 87)', 'BV'] };
for (const [appli, [jour, nuit, objet]] of Object.entries(LANCEMENT))
  test(`nouvelle /${appli} : écran de lancement, avant les scripts, à tous les formats, jour et nuit`, async () => {
    await Promise.all([[360, 640], [393, 852], [820, 1180], [1180, 820], [1440, 900]].flatMap(([width, height]) => ['light', 'dark'].map(async colorScheme => {
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme }), page = await ctx.newPage(), errs = [], ou = `${width} px ${colorScheme}`;
      page.on('pageerror', e => errs.push(e.message));
      let lacher; const retenu = new Promise(ok => (lacher = ok));
      await page.route(/\/b-[0-9a-f]{16}\.js/, async r => { await retenu; await r.continue(); });
      const allee = page.goto(`${B}/club/${appli}.html`);
      await page.waitForSelector('#lancement .lancement__nom');
      const v = await page.evaluate(() => { const e = document.getElementById('lancement'), r = x => x.getBoundingClientRect(), s = r(e.querySelector('svg')), n = r(e.querySelector('span')); return { fond: getComputedStyle(e).backgroundColor, page: getComputedStyle(document.documentElement).backgroundColor, manque: document.documentElement.clientWidth - r(e).width, h: r(e).height, cx: s.x + s.width / 2, bas: s.bottom, haut: n.top, fin: n.bottom, nom: e.textContent }; });
      assert.equal(v.fond, colorScheme === 'dark' ? nuit : jour, ou);
      assert.equal(v.page, v.fond, `${ou} : bande claire au bord`);
      assert.ok(v.manque <= 17 && v.h === height, `${ou} : plein cadre`); // 17 : la place de la barre de défilement, à la même couleur
      assert.ok(Math.abs(v.cx - width / 2) < 9 && v.bas < v.haut && v.fin < height, `${ou} : logo et nom à leur place ${JSON.stringify(v)}`);
      assert.equal(v.nom.toLowerCase(), '/' + appli);
      lacher(); await allee;
      await page.waitForFunction(o => window[o].D.mode === 'demo' && !document.getElementById('lancement'), objet);
      assert.deepEqual(errs, [], ou);
      await ctx.close();
    })));
    // nuit choisie dans l'appli sur un appareil de jour ; image de lancement d'un iPhone ouvert dans Safari
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, screen: { width: 393, height: 852 }, deviceScaleFactor: 3, colorScheme: 'light' }), page = await ctx.newPage();
    await page.addInitScript(a => { localStorage.setItem(a + '-mode', 'nuit'); Object.defineProperty(navigator, 'standalone', { value: false }); }, appli);
    await page.route(/\/b-[0-9a-f]{16}\.js/, async r => { await new Promise(ok => setTimeout(ok, 400)); await r.continue(); });
    const allee = page.goto(`${B}/club/${appli}.html`);
    await page.waitForSelector('#lancement');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('lancement')).backgroundColor), nuit);
    await allee;
    await page.waitForFunction(() => document.querySelectorAll('link[rel=apple-touch-startup-image]').length === 4);
    const tailles = await page.evaluate(() => Promise.all([...document.querySelectorAll('link[rel=apple-touch-startup-image]')].map(async l => { const i = new Image(); i.src = l.href; await i.decode(); return `${i.width}x${i.height} ${l.media.includes('portrait') ? 'debout' : 'couché'}`; })));
    assert.deepEqual(tailles, ['1179x2556 debout', '1179x2556 debout', '2556x1179 couché', '2556x1179 couché']);
    await ctx.close();
  });

/* le voile de la barre du bas (téléphone) : jamais sur un bouton d'action, ni flottant, ni en bout de page */
for (const [appli, { 2: objet }] of Object.entries(LANCEMENT))
  test(`nouvelle /${appli} : les boutons au-dessus du voile de la barre du bas, au téléphone`, async () => {
    await Promise.all([[360, 740], [393, 852]].map(async ([width, height]) => {
      const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage();
      await page.goto(`${B}/club/${appli}.html`);
      await page.waitForFunction(o => window[o].D.mode === 'demo' && !document.getElementById('lancement'), objet);
      const r = await page.evaluate(async o => {
        const A = window[o], racine = document.querySelector('.dj, .pi, .bv'), sous = [], vues = [];
        for (const [nom, e] of Object.entries(A.ECRANS)) {
          if (e.parent) continue;
          A.aller(nom, e.tournoi || nom === 'tournoi' ? A.D.tid : ''); await new Promise(ok => setTimeout(ok, 150));
          const v = getComputedStyle(racine, '::after');
          if (v.content === 'none' || v.position !== 'fixed') continue;
          vues.push(nom);
          document.querySelectorAll('[data-barre]').forEach(b => (b.hidden = false)); // un réglage attend d'être enregistré
          scrollTo(0, 0); await new Promise(ok => requestAnimationFrame(ok));
          const haut = innerHeight - parseFloat(v.height), voir = quand => document.querySelectorAll('main button, main a.bouton').forEach(b => {
            const c = b.getBoundingClientRect(); if (!c.width || c.bottom <= haut + 1 || c.top >= innerHeight) return;
            let fixe = null; for (let p = b; p !== racine; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) fixe = p;
            if (quand === 'haut' && !fixe) return; // le contenu qui défile s'estompe : c'est le rôle du voile
            if (!fixe || +getComputedStyle(fixe).zIndex < 30 || c.bottom > document.querySelector('.barre-bas').getBoundingClientRect().top) sous.push(`${nom}, ${quand} : ${b.textContent.trim().slice(0, 30)} (${Math.round(c.bottom - haut)} px)`);
          });
          voir('haut'); scrollTo(0, document.documentElement.scrollHeight); await new Promise(ok => setTimeout(ok, 60)); voir('bas');
        }
        return { sous, vues };
      }, objet);
      assert.ok(r.vues.length >= 3, `écrans avec barre : ${r.vues}`);
      assert.deepEqual(r.sous, [], `${width} px`);
    }));
  });

/* la barre du bas de /Buvette : des pictos seuls, et un curseur qui suit le doigt */
test('nouvelle /buvette : barre du bas à pictos, curseur glissé au doigt', async () => {
  for (const width of [360, 393]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`${B}/club/buvette.html`);
    await page.waitForFunction(() => window.BV.D.mode === 'demo' && !document.getElementById('lancement'));
    await page.waitForTimeout(400);
    const etat = () => page.evaluate(() => {
      const b = document.getElementById('bv-bas'), l = [...b.querySelectorAll('.onglet-bas')], c = b.querySelector('.barre-bas__curseur').getBoundingClientRect(), a = b.querySelector('[aria-current="page"]').getBoundingClientRect();
      return { vue: window.BV.S.vue, texte: l.map(e => [...e.childNodes].filter(n => !n.classList?.contains('nombre')).map(n => n.textContent.trim()).join('')).join(''), noms: l.every(e => e.getAttribute('aria-label')), larg: l.map(e => Math.round(e.getBoundingClientRect().width)), x: l.map(e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }), y: a.y + a.height / 2, curseur: c.x + c.width / 2, vise: b.querySelector('[data-vise]')?.getAttribute('href') || '', glisse: 'glisse' in b.dataset };
    });
    const d = await etat(), doigt = await ctx.newCDPSession(page), touche = (type, x, y = d.y) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
    assert.equal(d.texte, '', 'aucun nom, même sur l’onglet ouvert');
    assert.ok(d.noms && Math.max(...d.larg) - Math.min(...d.larg) <= 1 && d.larg[0] >= 44, `cases égales : ${d.larg}`);
    // on glisse de l'accueil au quatrième picto : le curseur suit, rien ne s'ouvre avant de lâcher
    await touche('touchStart', d.x[0]);
    for (let i = 1; i <= 8; i++) await touche('touchMove', d.x[0] + ((d.x[3] + 9 - d.x[0]) * i) / 8);
    await page.waitForTimeout(220);
    let v = await etat();
    assert.ok(Math.abs(v.curseur - d.x[3] - 9) < 3, `le curseur est sous le doigt : ${v.curseur} pour ${d.x[3] + 9}`);
    assert.deepEqual([v.vue, v.vise, v.glisse], ['accueil', '#/messages', true]);
    await page.evaluate(() => window.BV.dessiner()); // un message arrive pendant le geste, doigt immobile
    await page.waitForTimeout(120);
    v = await etat();
    assert.ok(Math.abs(v.curseur - d.x[3] - 9) < 3, 'le curseur reste sous le doigt');
    await touche('touchMove', d.x[3] + 4, d.y - 90); // le doigt sort de la barre
    await touche('touchEnd');
    await page.waitForFunction(() => window.BV.S.vue === 'messages');
    await page.waitForTimeout(500);
    v = await etat();
    assert.ok(Math.abs(v.curseur - v.x[3]) < 2 && !v.glisse && !v.vise, `le curseur se pose sur le picto : ${JSON.stringify(v)}`);
    // geste interrompu : tout revient ; simple toucher : comme avant
    await touche('touchStart', d.x[3]); await touche('touchMove', d.x[1]); await touche('touchCancel');
    await page.waitForTimeout(500); v = await etat();
    assert.ok(v.vue === 'messages' && Math.abs(v.curseur - v.x[3]) < 2 && !v.glisse, 'geste interrompu');
    await page.touchscreen.tap(d.x[1], d.y);
    await page.waitForFunction(() => window.BV.S.vue === 'agenda');
    assert.deepEqual(errs, []);
    await ctx.close();
  }
});

/* « Est-ce toi ? » : la fiche /Pista proposée se reconnaît (nom, club, licence, classement, tournois), à 360 px aussi */
test('/Buvette : « Est-ce toi ? » montre de quelle fiche il s’agit', async () => {
  const { page } = await membreBuvette('buvette-toi', 'Hugo', 'Blanc');
  await remplirBV(page, 'creerClub', { name: 'Club des Pins', short: 'CP' });
  await ouiBV(page);
  await page.waitForFunction(() => BV.D.mode === 'live' && BV.D.code);
  const f = { id: 'j1', first: 'Hugo', last: 'BLANC', club: 'Tennis Club des Pins', licence: '… 45K', rank: '1250', tel: '•• •• •• 56 78', mail: 'hu•••@exemple.invalid', ou: 'Adhérent de Club des Pins', since: 1764590400000, history: [1, 2, 3, 4].map(i => ({ tournament: 'P' + i + '00 des Pins', club: 'Tennis Club des Pins', date: '2026-0' + i + '-14', place: i, partner: 'Léa Martin' })) };
  await page.route('**/api/me/player', r => r.fulfill({ json: r.request().method() === 'POST' ? { linked: null, candidates: [{ id: 'j2', first: 'Hugo', last: 'BLANC', licence: '', rank: '', history: [] }] } : { linked: null, candidates: [f, { id: 'j2' }] } }));
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => { BV.aller('accueil', ''); BV.lireLiens(); });
  await page.waitForSelector('.bv-toi');
  const t = await page.evaluate(() => document.querySelector('.bv-toi').innerText);
  for (const x of ['1 sur 2', 'Hugo BLANC', 'Tennis Club des Pins', 'Se termine par 45K', '56 78', 'hu•••@exemple.invalid', 'Adhérent de Club des Pins', 'Classement 1250', '1 déc. 2025', '4 tournois terminés, les 3 derniers', '14 janv. 2026', 'avec Léa Martin', 'Oui, c’est moi']) assert.ok(t.includes(x), `${x} : absent de ${t}`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.CAPTURE) await page.locator('.bv-toi').screenshot({ path: process.env.CAPTURE });
  // répondre fait partir la carte ; l'autre fiche attend la prochaine ouverture
  await page.locator('.bv-toi [data-a="pasMaFiche"]').evaluate(b => b.click());
  await page.waitForFunction(() => !document.querySelector('.bv-toi'));
  await page.waitForFunction(() => /ne te sera plus proposée/.test(document.body.innerText));
  assert.equal(await page.locator('.bv-toi').count(), 0);
});

test('nouvelle /Buvette : glisser, appuyer longtemps, envoyer un autocollant, agenda et mur', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(B + '/club/buvette.html#/conversation/c%3Acompetition');
  await page.waitForFunction(() => window.BV && BV.D.mode === 'demo' && document.querySelector('.bv-composer'));
  // une photo en hauteur remplit le rond, sans déborder ; son cadre n'est pas coupé par le bord de la discussion
  const photos = await page.evaluate(async () => {
    const c = Object.assign(document.createElement('canvas'), { width: 30, height: 90 }), v = BV.M.photo;
    BV.M.photo = k => (k === BV.D.moi ? v(k) : c.toDataURL());
    BV.redessiner();
    await new Promise(ok => setTimeout(ok, 300));
    const l = [...document.querySelectorAll('.bv-message__qui .avatar')].map(a => { const r = a.getBoundingClientRect(), i = a.querySelector('img').getBoundingClientRect(); return [r.width === i.width && Math.abs(r.height - i.height) < 0.5 && Math.abs(r.y - i.y) < 0.5, r.x - r.width / 6 >= a.closest('.discussion__fil').getBoundingClientRect().x]; });
    BV.M.photo = v;
    BV.redessiner();
    return l;
  });
  assert.ok(photos.length && photos.flat().every(Boolean), JSON.stringify(photos));
  // le panneau : choisir une famille, envoyer ; l'autocollant arrive sans bulle, avec ses deux coches
  await page.click('.bv-composer [data-a="autocollants"]');
  await page.waitForSelector('#bv-panneau .ko-grille button');
  await page.waitForTimeout(400);
  // chercher par le texte, puis ranger dans ma propre catégorie
  await page.fill('[data-ko-cherche]', 'fatigue');
  await page.waitForFunction(() => /trouvé/.test(document.querySelector('.ko-titre').textContent));
  await page.fill('[data-ko-cherche]', '');
  await page.click('[data-a="trierKo"]');
  await page.locator('[data-a="cocherKo"]').nth(1).click();
  await page.click('[data-a="nomKo"][data-v="nouvelle"]');
  await page.fill('[data-ko-nom]', 'Mes tops');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (BV.D.prefs().koCats || []).some(c => c.n === 'Mes tops' && c.l.length === 1));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('[data-a="trierKo"]');
  await page.click('[data-a="familleKo"][data-v="m:Mes tops"]');
  assert.equal(await page.locator('.ko-grille button').count(), 1);
  await page.locator('#bv-panneau [data-a="envoyerKo"]').first().click();
  await page.waitForFunction(() => BV.D.liste('msg').some(m => m.ko && m.by === BV.D.moi) && !document.getElementById('bv-panneau').open);
  const id = await page.evaluate(() => BV.D.liste('msg').find(m => m.ko && m.by === BV.D.moi).id);
  await page.waitForFunction(id => { const i = document.querySelector(`[data-m="${id}"] .bv-bulle--ko img.ko-auto`); return i && i.naturalWidth === 256; }, id);
  await page.evaluate(() => {
    BV.D.modifier('msg', 'essai-doigt', o => Object.assign(o, { ref: 'c:competition', by: 'ines', at: Date.now(), x: 'Un message à glisser' }));
    BV.redessiner();
  });
  await page.waitForSelector('[data-m="essai-doigt"]');
  const cdp = await ctx.newCDPSession(page);
  const doigt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const geste = async (m, dx, tenir = 0) => {
    await page.evaluate(m => document.querySelector(`[data-m="${m}"]`).scrollIntoView({ block: 'center' }), m);
    await page.waitForTimeout(500);
    const b = await page.locator(`[data-m="${m}"] .bv-bulle`).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await doigt('touchStart', x, y);
    for (let i = 1; dx && i <= 8; i++) await doigt('touchMove', x + (dx * i) / 8, y);
    if (tenir) await page.waitForTimeout(tenir);
    await doigt('touchEnd');
    await page.waitForTimeout(400);
  };
  // le sien vers la gauche : qui l'a lu
  await geste(id, -90);
  await page.waitForFunction(() => document.getElementById('bv-panneau').open && /Qui l’a lu/.test(document.getElementById('bv-panneau').textContent));
  await page.evaluate(() => BV.fermerPanneau());
  await page.waitForFunction(() => !document.getElementById('bv-panneau').open);
  // celui d'une autre vers la gauche : rien ; vers la droite : répondre
  await geste('essai-doigt', -90);
  assert.equal(await page.evaluate(() => document.getElementById('bv-panneau').open), false);
  await geste('essai-doigt', 90);
  await page.waitForFunction(() => BV.repondA && BV.repondA.id === 'essai-doigt');
  // appui long : une réaction, choisie parmi toutes
  await geste('essai-doigt', 0, 600);
  await page.waitForSelector('#bv-panneau [data-a="autresReactions"]');
  await page.click('#bv-panneau [data-a="autresReactions"]');
  await page.waitForSelector('#bv-panneau .bv-emojis--tous');
  await page.locator('#bv-panneau [data-v="🎾"]').click();
  await page.waitForFunction(() => BV.D.get('msg', 'essai-doigt').reBy[BV.D.moi] === '🎾');
  // plus de lignes de terrain derrière la discussion
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.discussion__fil')).backgroundImage), 'none');
  // l'agenda : trois boutons, un seul toucher
  await page.evaluate(() => { BV.fermerPanneau(); location.hash = '#/agenda'; });
  await page.waitForSelector('.bv-portee');
  assert.deepEqual(await page.locator('.bv-portee button').allTextContents(), ['Pour moi', 'Le club', 'Tout']);
  await page.locator('.bv-portee button', { hasText: 'Le club' }).click();
  await page.waitForFunction(() => BV.F.portee === 'club');
  // partager sur le mur : la date du partage, tout en haut du flux
  const mur = await page.evaluate(() => {
    const p = BV.D.liste('post').filter(x => !x.promo && x.kind !== 'msg' && !x.pin && x.id !== 'essai').sort((a, b) => a.at - b.at)[0];
    BV.A.promouvoir({ id: p.id });
    const q = BV.D.get('post', p.id);
    return { at: q.at === p.at, recent: Date.now() - BV.M.surMurLe(q) < 5000, rang: BV.M.mur().filter(x => !x.pin)[0].id === p.id };
  });
  assert.deepEqual(mur, { at: true, recent: true, rang: true });
  assert.deepEqual(errs, []);
});

/* les écrans de récompense : douze scènes, une fête à la fois, jamais deux fois la même, coupées par un réglage */
test('nouvelle /Buvette : les écrans de récompense', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(B + '/club/buvette.html');
  // première ouverture : ce qui est déjà acquis est noté, rien ne se joue
  await page.waitForFunction(() => window.BV && BV.D.mode === 'demo' && (BV.D.prefs().fetes || {}).vu);
  assert.equal(await page.evaluate(() => BV.enFete()), false);
  // un nouveau palier : sa fête, une fois
  await page.evaluate(() => { const c = BV.D.comptes[BV.D.moi] || (BV.D.comptes[BV.D.moi] = {}); c.volu = 40; BV.dessiner(); });
  await page.waitForSelector('.fete[data-fete="trophee"] .fete__bas');
  assert.match(await page.locator('.fete').innerText(), /coup de main/i);
  await page.click('.fete [data-suite]');
  await page.waitForFunction(() => !BV.enFete());
  await page.evaluate(() => BV.dessiner());
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => BV.enFete()), false, 'pas deux fois');
  assert.equal(await page.evaluate(() => BV.D.prefs().fetes.h.length), 1);
  // les douze tiennent sur un petit téléphone : rien sous les boutons
  const D = { serie: { n: 6 }, trophee: { id: 'match', n: 3 }, tournoi: { nom: 'P100 mixte', avec: 'Hugo' }, perf: { contre: 'Un joueur du TC du Lac', score: '6-4 7-5', moi: '30/1', lui: '30' }, match: { score: '6-3 4-6 7-5', suite: 3 }, cinq: { n: 10 }, aide: { nom: 'Galette du club' }, points: { n: 812, reste: 388, cadre: 'Or' }, an: { n: 3 }, equipe: { nom: 'Dames 1', score: '3 à 1', contre: 'Padel de l’Ouest', qui: ['camille', 'lea'] }, retour: { txt: 'Jeudi à 19 h, il manque 1 joueur pour une partie.' }, cadre: { n: 6 } };
  assert.deepEqual((await page.evaluate(() => BV.FETES)).sort(), Object.keys(D).sort());
  for (const [n, d] of Object.entries(D)) {
    await page.evaluate(([n, d]) => { BV.feter(n, d); }, [n, d]);
    await page.waitForSelector(`.fete[data-fete="${n}"] .fete__bas`);
    const place = await page.evaluate(() => { const b = s => document.querySelector(s).getBoundingClientRect(); return b('.fete__bas').top - b('.fete__textes').bottom; });
    assert.ok(place >= 0, `${n} : ${place}`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !BV.enFete());
  }
  // le réglage les coupe
  await page.evaluate(() => { location.hash = '#/reglage/trophees'; });
  await page.waitForSelector('[data-fetes]');
  assert.ok(await page.locator('[data-a="revoirFete"]').count());
  await page.evaluate(() => document.querySelector('[data-fetes]').click());
  assert.equal(await page.evaluate(() => BV.feter('serie', { n: 5 })), false);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errs, []);
  await ctx.close();
});

/* le carnet de parties : la carte de l'accueil, la saisie, les statistiques */
test('nouvelle /Buvette : le carnet de parties', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const large = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse');
  await page.goto(B + '/club/buvette.html');
  await page.waitForSelector('.bv-apres');
  await large();
  // la notification d'après partie ouvre les questions, encore sans réponse
  await page.evaluate(() => BV.ouvrirLien('#/noter/phier?club=x'));
  await page.waitForSelector('[data-noter] [data-a="ressenti"]');
  assert.equal(await page.locator('[data-noter] [data-a="ressenti"][aria-pressed="true"]').count(), 0);
  await page.evaluate(() => { location.hash = '#/accueil'; });
  await page.waitForSelector('.bv-apres');
  await page.click('.bv-apres [data-a="ressentiVite"][data-v="3"]');
  await page.waitForSelector('[data-noter]');
  await large();
  assert.equal(await page.locator('[data-noter] [data-a="ressenti"][data-v="3"]').getAttribute('aria-pressed'), 'true');
  // le score dit qui gagne ; un joueur hors du club se note par son prénom
  assert.equal(await page.locator('[data-set]').count(), 0, 'le résultat est facultatif');
  await page.click('[data-a="echelle"][data-v="dif|3"]');
  await page.click('[data-a="echelle"][data-v="int|4"]');
  assert.deepEqual(await page.locator('.bv-echelle__dit').allInnerTexts(), ['Dure', 'À fond']);
  await page.click('[data-a="jeuPartie"][data-v="2"]');
  await page.click('[data-a="compter"][data-v="1"]');
  for (const [i, v] of ['6', '3', '6', '4'].entries()) await page.locator('[data-set]').nth(i).fill(v);
  assert.equal(await page.locator('[data-a="issue"][data-v="1"]').getAttribute('aria-pressed'), 'true');
  await page.click('[data-a="placer"][data-v="contre|1"]');
  await page.fill('[data-joueur-cherche]', 'Paul');
  await page.click('[data-hors]');
  await page.waitForFunction(() => /Paul/.test(document.querySelector('.bv-equipes').textContent));
  // les équipes ont tourné : un autre partenaire au deuxième set
  const autre = await page.evaluate(() => document.querySelectorAll('.bv-manche__avec')[1].querySelector('[aria-pressed="false"]').dataset.v);
  await page.click(`[data-a="setAvec"][data-v="${autre}"]`);
  await large();
  await page.click('[data-coups] > summary');
  await page.click('[data-a="coup"][data-v="plus|Lob"]');
  await large();
  await page.click('[data-a="garderPartie"]');
  await page.waitForSelector('.bv-carnet__tete');
  const x = await page.evaluate(() => BV.M.carnet()[0]);
  assert.deepEqual([x.g, x.sc, x.p, x.plus, x.contre[1], x.dif, x.int, x.jeu, x.sa], [1, '6-3 6-4', 'phier', ['Lob'], '~Paul', 3, 4, 2, [x.avec[0], autre.slice(2)]]);
  await page.waitForSelector('.fete[data-fete="match"]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !BV.enFete());
  await large();
  assert.equal(await page.locator('.bv-carnet__tete .bv-solde__n').innerText(), await page.evaluate(() => String(BV.M.carnet().filter(x => x.d >= (+BV.auj().slice(0, 4) - (BV.auj().slice(5, 7) < '09' ? 1 : 0)) + '-09-01').length)));
  // la même notification touchée après coup : sa note s'ouvre, jamais une deuxième
  await page.evaluate(() => BV.ouvrirLien('#/noter/phier?club=x'));
  await page.waitForSelector('[data-noter] [data-a="ressenti"][data-v="3"][aria-pressed="true"]');
  await page.click('[data-a="garderPartie"]');
  await page.waitForSelector('.bv-carnet__tete');
  assert.equal(await page.evaluate(() => BV.M.carnet().filter(x => x.p === 'phier').length), 1);
  // déjà notée : la carte disparaît de l'accueil
  await page.evaluate(() => { location.hash = '#/accueil'; });
  await page.waitForFunction(() => BV.S.vue === 'accueil');
  assert.equal(await page.locator('.bv-apres').count(), 0);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.evaluate(() => { location.hash = '#/carnet'; });
  await page.waitForSelector('.bv-carnet__tete');
  await large();
  assert.deepEqual(errs, []);
  await ctx.close();
});

/* la réservation refaite (25/12/2026) : familles de formules, packs à plusieurs dates, membre reconnu, même choix dans /Buvette */
test('réservation : un pack se pose chaque semaine, un membre reconnu continue dans /Buvette sans formulaire', async () => {
  const envois = [];
  const jours = Array.from({ length: 28 }, (_, i) => ({ d: jourDans(i + 1), libres: [{ du: 540, au: 720 }, { du: 1020, au: 1140 }] }));
  const prepare = membre => async p => {
    await p.route('**/api/public/resa/**', r => {
      const quoi = new URL(r.request().url()).pathname.split('/').pop();
      if (quoi === 'moi') return r.fulfill({ json: membre ? { connecte: true, verifie: true, membre: true, nom: 'Camille Roux', email: 'essai@exemple.invalid', fiches: [] } : { connecte: false } });
      if (quoi === 'reserver-plusieurs') { envois.push(r.request().postDataJSON()); return r.fulfill({ json: { cours: envois.at(-1).creneaux.map((c, i) => ({ id: 'r' + i, d: c.d, t: c.t, h: '9 h', annuler: '/r/annuler' })), nom: 'Pack 5', dur: '1 h', mail: 'essai@exemple.invalid', coach: 'Marc Lemoine' } }); }
      if (quoi === 'creneaux') return r.fulfill({ json: { coach: 'Marc Lemoine', club: 'Club essai', buvette: '/club/buvette.html', formules: [{ id: 'f1', nom: 'Individuel', joueurs: 1, duree: 60, prix: 35, par: 'seance' }, { id: 'f2', nom: 'Individuel long', joueurs: 1, duree: 90, prix: 50, par: 'seance' }, { id: 'f3', nom: 'À deux', joueurs: 2, duree: 60, prix: 25, par: 'personne' }], packs: [{ id: 'p5', nom: 'Pack 5', formule: 'f1', seances: 5, prix: 160, duree: 60 }], abos: [], jours } });
      return r.fulfill({ status: 404, json: { error: 'inconnu' } });
    });
  };
  const a = await publique('/r/c1/k1', 360, prepare(false));
  assert.equal(await a.page.locator('.co-carte').count(), 2);   // une carte par famille, les durées dedans
  await a.page.click('[data-formule="f:f2"]');
  assert.match(await a.page.textContent('[data-a=versDates]'), /50/);
  await a.page.locator('.co-onglet').nth(1).click();
  await a.page.click('[data-a=versDates]');
  await a.page.locator('.rs-heure').first().click();
  await a.page.click('[data-a=repeter]');
  assert.equal(await a.deborde(), 0);
  await a.page.click('[data-a=versInfos]');
  for (const [n, v] of [['prenom', 'Camille'], ['nom', 'Roux'], ['email', 'essai@exemple.invalid'], ['tel', '0600000000']]) await a.page.fill(`[name=${n}]`, v);
  await a.page.click('[data-objectif="Volée"]');
  await a.page.check('[name=accord]');
  assert.equal(await a.deborde(), 0);
  await a.page.click('[type=submit]');
  await a.page.waitForFunction(() => /réservé/.test(document.querySelector('h1').textContent));
  assert.deepEqual([envois[0].type, envois[0].formule, envois[0].objectif], ['p', 'p5', 'Volée']);
  assert.deepEqual(envois[0].creneaux.map(c => [c.d, c.t]), [1, 8, 15, 22].map(n => [jourDans(n), 540]));
  assert.equal(await a.deborde(), 0);
  assert.deepEqual(a.errs, []);
  const b = await publique('/r/c1/k1', 360, prepare(true));
  await b.page.click('[data-a=versDates]');
  await b.page.locator('.rs-heure').first().click();
  await b.page.click('[data-a=versInfos]');
  const lien = await b.page.getAttribute('.rs-membre a, a[href*="buvette.html#/reserver"]', 'href').catch(() => '') || await b.page.getAttribute('a[href*="#/reserver"]', 'href');
  assert.equal(decodeURIComponent(lien), `/club/buvette.html#/reserver/k1~f:f1~${jourDans(1)}@540?club=c1`);
  assert.equal(await b.page.locator('#f').count(), 0);
  assert.deepEqual(b.errs, []);
});

test('nouvelle /Buvette : réserver avec son pack, choisir un pack venu de la page publique', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const large = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse');
  await page.goto(B + '/club/buvette.html#/reserver');
  await page.waitForSelector('.co-pack[aria-pressed="true"]');
  await page.locator('.creneau').first().click();
  await page.click('[data-a="resaRepeter"]');
  await page.waitForFunction(() => document.querySelectorAll('.co-pack[aria-pressed="true"] .co-rond').length === 10 || document.querySelectorAll('[data-a="resaCreneau"][data-t]').length > 3);
  await large();
  await page.click('[data-a="resaSuite"]');
  await page.waitForSelector('#bv-panneau .bv-dates');
  assert.match(await page.textContent('#bv-panneau'), /Payé avec ton pack, il restera 3 séances/);
  await page.keyboard.press('Escape');
  // les trois affichages acceptent les cartes, un pack et un abonnement
  for (const v of ['b', 'c', 'a']) {
    await page.evaluate(v => BV.A.choisirAffichage({ page: 'reserver', v }), v);
    for (const y of ['p', 'a', 'f']) { await page.locator(`.co-onglet[data-y="${y}"]`).click(); await large(); }
  }
  // la page publique envoie enseignant, formule et dates : tout est déjà choisi
  const j = await page.evaluate(() => BV.plus(BV.auj(), 1));
  await page.goto('about:blank');
  await page.goto(B + '/club/buvette.html#/reserver/' + encodeURIComponent(`sarah~p:p10~${j}@540`));
  await page.waitForSelector('[data-a="resaSuite"]');
  assert.match(await page.textContent('[data-a="resaSuite"]'), /1 date/);
  await page.click('[data-a="resaSuite"]');
  assert.match(await page.textContent('#bv-panneau'), /350/);
  assert.deepEqual(errs, []);
  await ctx.close();
});
