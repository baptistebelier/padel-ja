/* 7 paires en poules (4 + 3) sur 4 terrains : la poule de 4 joue 2 matchs à la fois ; tirage par l'ordinateur en spectacle (21/12/2026) */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');
const MIN = 60000;

function tournoi7(seed = 5) {
  const rand = seeded(seed);
  const T = demoTournament({ courts: 4, pairs: 7, draw: false, seed });
  T.pairs = T.pairs.slice(0, 7);
  while (T.pairs.length < 7) act(T, 'pairs/fictifs', {}, rand);
  act(T, 'tournament/update', { maxPairs: 7, category: 'P25', formula: 'poules_tf', pouleSize: 4, pouleQualif: 2, pouleMethod: 'serpentin', drawMode: 'tmc',
    formatPoule: 'D2', formatMain: 'D2', formatSemi: '', formatFinal: '', formatClass: 'D2', dateStart: '2030-06-01', startTime: '13:00',
    durations: Object.assign({}, E.DEFAULT_DUR, { D: 35 }) });
  T.courts.forEach(c => { c.start = '13:00'; });
  return { T, rand };
}

test('7 paires : poule de 4 à deux matchs par rotation, poule de 3 à un match, 3 rotations', () => {
  const { T, rand } = tournoi7();
  act(T, 'draw/create', {}, rand);
  const R = E.resolve(T), tl = E.timeline(T, R);
  const poule = T.matches.filter(m => m.phase === 'P' && !m.nq);
  const debut = Math.min(...poule.map(m => tl[m.id].start));
  const parRot = {};
  poule.forEach(m => { const k = (tl[m.id].start - debut) / (35 * MIN); (parRot[k] = parRot[k] || { A: 0, B: 0 })[m.poule]++; });
  assert.deepEqual(parRot, { 0: { A: 2, B: 1 }, 1: { A: 2, B: 1 }, 2: { A: 2, B: 1 } });
});

test('7 paires P25 : poule des non-qualifiés pour les places 5 à 7, classement complet', () => {
  const { T, rand } = tournoi7(3);
  act(T, 'draw/create', {}, rand);
  const nq = T.matches.filter(m => m.nq);
  assert.equal(nq.length, 3);
  assert.equal(E.matchLabel(nq[0]), 'Places 5 à 7 · Poule');
  let R = E.resolve(T), tl = E.timeline(T, R);
  const finPoules = Math.max(...T.matches.filter(m => m.phase === 'P' && !m.nq).map(m => tl[m.id].end));
  assert.ok(nq.every(m => tl[m.id].start >= finPoules), 'après les poules');
  assert.equal(new Set(nq.map(m => tl[m.id].start)).size, 3, 'jamais deux matchs de la poule de classement en même temps');
  for (let g = 0; g < 60; g++) {
    R = E.resolve(T); const m = T.matches.find(x => R[x.id].state === 'ready');
    if (!m) break;
    act(T, 'match/winner', { id: m.id, team: rand() < 0.5 ? 'A' : 'B' });
  }
  R = E.resolve(T);
  const cl = E.standings(T, R);
  assert.deepEqual(cl.map(x => x.place), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(new Set(cl.map(x => x.pair)).size, 7);
  // P100 : pas de poule des non-qualifiés par défaut ; réglage « poule » : oui
  act(T, 'draw/reset', {}, rand); act(T, 'tournament/update', { category: 'P100' }); act(T, 'draw/create', {}, rand);
  assert.equal(T.matches.filter(m => m.nq).length, 0);
});

test('convocations des poules : après le tirage, à l\'heure du premier match de poule', () => {
  const { T, rand } = tournoi7(4);
  assert.match(E.convocPossible(T), /tirage/);
  act(T, 'draw/create', {}, rand);
  assert.equal(E.convocPossible(T), '');
  act(T, 'convoc/prepare', {}, rand);
  const C = E.convocState(T);
  assert.ok(C.poules);
  assert.equal(C.groupes.length, 2, '13:00 et 13:35');
  assert.deepEqual(C.groupes.map(g => g.ids.length), [6, 1]);   // la paire au repos de la poule de 3 commence au 2e tour
  assert.equal((C.groupes[0].match - C.groupes[0].convoc) / MIN, 15);
  act(T, 'convoc/suivi', { ids: C.groupes[0].ids.slice(0, 2), etat: 'envoyee' });
  assert.equal(E.convocState(T).suivi[C.groupes[0].ids[0]].etat, 'envoyee');
  act(T, 'draw/reset', {}, rand);
  assert.equal(T.convoc, null);
});

test('tirage par l\'ordinateur en spectacle : cartes à retourner, même placement serpentin', () => {
  const a = tournoi7(9), b = tournoi7(9);
  act(a.T, 'draw/create', {}, a.rand);
  act(b.T, 'draw/prepare', { method: 'auto', spectacle: true }, b.rand);
  const ps = b.T.draw.sessions.find(s => s.key === 'poules');
  assert.equal(ps.pots.length, 4, 'un chapeau par rang');
  assert.ok(!b.T.draw.built);
  let n = 0;
  while (E.currentPot(b.T.draw) && n++ < 50) act(b.T, 'draw/flipRandom', {}, b.rand);
  assert.ok(b.T.draw.built);
  // même place pour chaque rang de poids (les identifiants des paires diffèrent d'un tournoi à l'autre)
  const rangs = T => { const s = T.draw.sessions.find(x => x.key === 'poules'), o = {}; Object.keys(s.fill).forEach(k => { o[k] = T.draw.seedNo[s.fill[k]]; }); return o; };
  assert.deepEqual(rangs(b.T), rangs(a.T));
  assert.deepEqual(rangs(b.T), { 'A:0': 1, 'B:0': 2, 'B:1': 3, 'A:1': 4, 'A:2': 5, 'B:2': 6, 'A:3': 7 });
});
