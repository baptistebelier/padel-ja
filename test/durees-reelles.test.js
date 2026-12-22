/* Durée réelle des matchs, par format : seuls les vrais matchs joués comptent (statistiques /Pista) */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');
const MIN = 60000;

test('durée réelle : moyenne par format, sans les forfaits ni les saisies aberrantes', () => {
  const rand = seeded(3), T = demoTournament({ courts: 4, pairs: 8, draw: false, seed: 3 });
  T.pairs = T.pairs.slice(0, 8);
  act(T, 'tournament/update', { maxPairs: 8, formula: 'tf' }, rand);
  act(T, 'draw/create', {}, rand);
  const prets = T.matches.filter(m => E.resolve(T)[m.id].state === 'ready').slice(0, 4);
  assert.equal(prets.length, 4);
  prets.forEach(m => act(T, 'match/winner', { id: m.id, team: 'A' }, rand));
  const t0 = Date.parse('2030-06-01T13:00:00Z');
  [40, 50, 2, 600].forEach((min, i) => Object.assign(prets[i], { startedAt: t0, endedAt: t0 + min * MIN }));
  const total = E.dureesReelles(T, E.resolve(T));
  assert.deepEqual(total.map(x => [x.n, x.min]), [[2, 90]], 'une saisie de 2 min ou de 10 h ne compte pas');
  prets[1].wo = true;
  assert.deepEqual(E.dureesReelles(T, E.resolve(T)).map(x => [x.n, x.min]), [[1, 40]], 'un forfait ne compte pas');
  prets.forEach(m => { delete m.startedAt; });
  assert.deepEqual(E.dureesReelles(T, E.resolve(T)), []);
});
