/* Outils communs aux tests : moteur, hasard reproductible, tournoi de démonstration */
const E = require('../public/js/engine.js');

// générateur pseudo-aléatoire à graine fixe : un même test donne toujours le même tirage
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const act = (T, type, payload, rand) => E.reduce(T, { type, payload: payload || {} }, rand);

// tournoi de démo (16 paires inscrites), réglages éventuels, puis tirage 100 % ordinateur
function demoTournament(opts = {}) {
  const rand = seeded(opts.seed || 42);
  const T = E.initialState();
  act(T, 'demo/load', { n: opts.pairs || 16 }, rand);
  if (opts.fields) act(T, 'tournament/update', opts.fields);
  if (opts.courts) {
    while (T.courts.length < opts.courts) act(T, 'court/add');
    while (T.courts.length > opts.courts) act(T, 'court/remove', { id: T.courts[T.courts.length - 1].id });
  }
  if (opts.draw !== false) act(T, 'draw/create', {}, rand);
  return T;
}

// joue tous les matchs jouables (vainqueur choisi par `pick`) jusqu'à ce qu'il n'en reste plus
function playAll(T, pick = () => 'A') {
  for (let guard = 0; guard < 500; guard++) {
    const R = E.resolve(T);
    const m = T.matches.find(x => R[x.id].state === 'ready' || R[x.id].state === 'live');
    if (!m) return;
    act(T, 'match/winner', { id: m.id, team: pick(m, R) });
  }
  throw new Error('playAll : boucle sans fin');
}

// points d'un jeu blanc gagné par `w`
const game = w => [w, w, w, w];
const repeat = (arr, n) => Array.from({ length: n }, () => arr).flat();

/* port libre, réservé par un fichier-verrou jusqu'à la fin de ce processus. Un port donné par le système est relâché
   avant que le serveur le prenne : deux fichiers de tests lancés ensemble pouvaient recevoir le même, et l'un parlait
   alors au serveur de l'autre. Plage sous celle que le système distribue (32768 et plus). */
const verrous = [];
process.on('exit', () => verrous.forEach(v => { try { require('fs').unlinkSync(v); } catch (e) { /* déjà retiré */ } }));
function reserver(port) {
  const fs = require('fs'), v = require('path').join(require('os').tmpdir(), 'ram-test-port-' + port);
  try { if (Date.now() - fs.statSync(v).mtimeMs > 15 * 60000) fs.unlinkSync(v); } catch (e) { /* aucun verrou oublié */ }
  try { fs.writeFileSync(v, '', { flag: 'wx' }); verrous.push(v); return true; } catch (e) { return false; }
}
function freePort() {
  return new Promise((ok, ko) => {
    const essai = reste => {
      if (!reste) return ko(new Error('aucun port libre pour les tests'));
      const port = 20000 + Math.floor(Math.random() * 12000);
      if (!reserver(port)) return essai(reste - 1);
      const s = require('net').createServer();
      s.on('error', () => essai(reste - 1));
      s.listen(port, '127.0.0.1', () => s.close(() => ok(port)));
    };
    essai(200);
  });
}

/* attend un état réel plutôt qu'un délai : relance `fn` jusqu'à ce qu'elle rende une valeur vraie
   (ou ne lève plus d'erreur d'assertion), puis la renvoie. Au-delà de `timeout`, la dernière erreur remonte.
   Une machine chargée allonge l'attente ; elle ne fait plus échouer le test. */
async function until(fn, { timeout = 30000, every = 150, msg = 'état jamais atteint' } = {}) {
  const t0 = Date.now();
  for (;;) {
    let last;
    try { const v = await fn(); if (v) return v; } catch (e) { last = e; }
    if (Date.now() - t0 > timeout) throw last || new Error(msg);
    await new Promise(r => setTimeout(r, every));
  }
}

/* serveur lancé à côté : prêt quand il répond (et pas après un nombre fixe d'essais) */
const serverReady = (base, timeout = 30000) => until(() => fetch(base + '/').then(() => true), { timeout, every: 100, msg: 'serveur jamais prêt : ' + base });

module.exports = { until, serverReady, freePort, E, seeded, act, demoTournament, playAll, game, repeat };
