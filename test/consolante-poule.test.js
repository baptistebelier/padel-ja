/* Consolante à 3 paires : les 3 perdants du 1er tour jouent une poule (chacun contre chacun) au lieu d'un tableau avec un exempt.
   Classement de poule : victoires, puis diff. de sets, diff. de jeux, puis confrontation directe. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');

function tournoi(n, champs = {}, seed = 5) {
  const rand = seeded(seed);
  const T = demoTournament({ courts: 4, pairs: n, draw: false, seed });
  T.pairs = T.pairs.slice(0, n);
  while (T.pairs.length < n) act(T, 'pairs/fictifs', {}, rand);
  act(T, 'tournament/update', Object.assign({ maxPairs: n, formula: 'tf', drawMode: 'tmc', formatMain: 'D2', formatQuarter: '', formatSemi: '', formatFinal: '', formatClass: 'D2',
    dateStart: '2030-06-01', startTime: '13:00', durations: Object.assign({}, E.DEFAULT_DUR, { D: 35 }) }, champs));
  T.courts.forEach(c => { c.start = '13:00'; });
  act(T, 'draw/create', {}, rand);
  return T;
}
const joue = (T, rand) => {
  const suite = {};
  for (let g = 0; g < 200; g++) {
    const R = E.resolve(T), m = T.matches.find(x => R[x.id].state === 'ready');
    if (!m) break;
    [R[m.id].A, R[m.id].B].forEach(p => (suite[p] = suite[p] || []).push(m.id));
    act(T, 'match/winner', { id: m.id, team: rand() < 0.5 ? 'A' : 'B' });
  }
  return suite;
};

test('11 paires : les 3 perdants du 1er tour jouent une poule de 3 matchs « Consolante · Poule »', () => {
  const T = tournoi(11), R = E.resolve(T);
  const poule = T.matches.filter(m => m.conso);
  assert.equal(poule.length, 3);
  assert.deepEqual(T.poules.map(P => [P.conso, P.size]), [[true, 3]]);
  poule.forEach(m => { assert.equal(E.matchLabel(m), 'Consolante · Poule'); assert.equal(m.phase, 'P'); assert.ok(m.court, 'programmé'); assert.equal(R[m.id].fk, 'D2'); });
  assert.equal(E.pouleLabel(T.poules[0]), 'Consolante · Poule');
  // 3 matchs réels au 1er tour, 5 exempts ; plus aucun mini-tableau de consolante (places 9 et suivantes)
  assert.equal(T.matches.filter(m => m.phase === 'TF' && m.size === 16 && !R[m.id].staticBye).length, 3);
  assert.equal(T.matches.filter(m => m.phase === 'TF' && m.a >= 9).length, 0);
  // numérotée après le 1er tour dont elle dépend, sans conflit d'ordre
  const r1 = T.matches.filter(m => m.phase === 'TF' && m.size === 16 && !R[m.id].staticBye);
  poule.forEach(m => r1.forEach(x => assert.ok(x.num < m.num)));
  assert.deepEqual(E.orderIssues(T, R), []);
});

test('11 paires : 3 matchs au moins par paire et 11 places distinctes, quels que soient les résultats', () => {
  for (let s = 1; s <= 25; s++) {
    const T = tournoi(11, {}, s), suite = joue(T, seeded(s * 11));
    assert.equal(Object.keys(suite).length, 11);
    Object.values(suite).forEach(l => assert.ok(l.length >= 3, l.length + ' matchs'));
    const R = E.resolve(T);
    assert.ok(T.matches.every(m => R[m.id].staticBye || R[m.id].state === 'done'));
    const st = E.pouleStandings(T, R, 'Conso');
    assert.ok(st.complete); assert.deepEqual(st.rows.map(x => x.played), [2, 2, 2]);
    const res = E.finalResults(T);
    assert.deepEqual(res.map(x => x.place), Array.from({ length: 11 }, (_, i) => i + 1));
    assert.ok(res.every(x => x.exact));
    assert.deepEqual(E.standings(T, R).map(x => x.place).sort((a, b) => a - b), Array.from({ length: 11 }, (_, i) => i + 1));
  }
});

test('option « tableau » : l\'ancien mini-tableau avec un exempt est conservé', () => {
  const T = tournoi(11, { consolante3: 'tableau' });
  assert.equal(T.matches.filter(m => m.conso).length, 0);
  assert.equal(T.poules.length, 0);
  assert.ok(T.matches.some(m => m.phase === 'TF' && m.a >= 9));
});

test('changer l\'option avant le premier match refait la consolante', () => {
  const T = tournoi(11, { consolante3: 'tableau' });
  act(T, 'tournament/update', { consolante3: 'poule' });
  assert.equal(T.matches.filter(m => m.conso).length, 3);
  assert.ok(T.matches.filter(m => m.conso).every(m => m.court));
  act(T, 'tournament/update', { consolante3: 'tableau' });
  assert.equal(T.matches.filter(m => m.conso).length, 0);
});

test('autres effectifs : pas de poule de consolante (4, 6 ou 8 perdants au 1er tour)', () => {
  [10, 12, 14, 16].forEach(n => { const T = tournoi(n); assert.equal(T.matches.filter(m => m.conso).length, 0, n + ' paires'); assert.equal(T.poules.length, 0); });
});

/* classement d'une poule de 3 : scores saisis à la main (format B2 : 2 sets, super tie-break au 3e) */
function poule3(resultats) {
  const T = tournoi(3, { formula: 'poules', pouleSize: 3, formatPoule: 'B2', formatMain: 'B2' });
  const R = E.resolve(T), ids = [...new Set(T.matches.flatMap(m => [R[m.id].A, R[m.id].B]))];
  // resultats : [[gagnant (0..2), perdant (0..2), sets vus du gagnant], …]
  resultats.forEach(([w, l, sets]) => {
    const m = T.matches.find(x => [R[x.id].A, R[x.id].B].includes(ids[w]) && [R[x.id].A, R[x.id].B].includes(ids[l]));
    const gagneA = R[m.id].A === ids[w];
    act(T, 'match/manual', { id: m.id, sets: gagneA ? sets : sets.map(([a, b]) => [b, a]) });
  });
  return { T, ids, rangs: () => E.pouleStandings(T, E.resolve(T), T.poules[0].id).rows.map(x => ids.indexOf(x.pair)) };
}
test('classement de poule : les victoires d\'abord', () => {
  const { rangs } = poule3([[2, 0, [[6, 0], [6, 0]]], [2, 1, [[6, 4], [6, 4]]], [1, 0, [[7, 5], [6, 4]]]]);
  assert.deepEqual(rangs(), [2, 1, 0]);
});
test('classement de poule : à égalité de victoires, la différence de sets', () => {
  // 0 bat 1 (2-0), 1 bat 2 (2-0), 2 bat 0 (2-1) : une victoire chacun ; sets 0 : +1, 1 : 0, 2 : -1
  const { rangs } = poule3([[0, 1, [[6, 0], [6, 0]]], [1, 2, [[6, 0], [6, 0]]], [2, 0, [[6, 4], [3, 6], [10, 5]]]]);
  assert.deepEqual(rangs(), [0, 1, 2]);
});
test('classement de poule : à égalité de sets, la différence de jeux', () => {
  // une victoire en 2-0 chacun : sets égaux ; jeux 0 : +8, 2 : 0, 1 : -8
  const { rangs } = poule3([[0, 1, [[6, 0], [6, 0]]], [1, 2, [[6, 4], [6, 4]]], [2, 0, [[6, 4], [6, 4]]]]);
  assert.deepEqual(rangs(), [0, 2, 1]);
});
test('classement de poule : à égalité de sets et de jeux, la confrontation directe (poule de 4)', () => {
  const gagne = (A, B) => ({ A, B, w: 'A' });
  const sets = (x, y) => [{ A: x, B: y, w: 'A', stb: null, tb: null }, { A: x, B: y, w: 'A', stb: null, tb: null }];
  const lignes = [['a', 'b', 6, 4], ['a', 'c', 6, 0], ['d', 'a', 6, 4], ['b', 'c', 6, 0], ['b', 'd', 6, 4], ['c', 'd', 6, 0]];
  const T = { poules: [{ id: 'A', pairs: ['a', 'b', 'c', 'd'] }], pairs: [], matches: [], draw: null };
  const R = {};
  lignes.forEach(([w, l, x, y], i) => {
    const id = 'g' + i; T.matches.push({ id, phase: 'P', poule: 'A' });
    R[id] = { id, A: w, B: l, winner: w, loser: l, state: 'done', fk: 'B2', score: { sets: sets(x, y) } };
  });
  const st = E.pouleStandings(T, R, 'A');
  const a = st.rows.find(r => r.pair === 'a'), b = st.rows.find(r => r.pair === 'b');
  assert.deepEqual([a.won, a.sw - a.sl, a.gw - a.gl], [b.won, b.sw - b.sl, b.gw - b.gl], 'a et b à égalité parfaite');
  assert.deepEqual(st.rows.slice(0, 2).map(r => r.pair), ['a', 'b'], 'a a battu b');
});
