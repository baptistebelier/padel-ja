/* Statistiques en direct de /Pista (07/12/2026) : durées réelles, minutes par jeu, battement entre deux matchs,
   repos des paires, avance ou retard sur l'heure de fin réglée */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');
const MIN = 60000;

function tournoi() {
  const rand = seeded(3);
  const T = demoTournament({ courts: 4, pairs: 8, draw: false, seed: 3 });
  T.pairs = T.pairs.slice(0, 8);
  act(T, 'tournament/update', { maxPairs: 8, formula: 'tf', drawMode: 'tmc', formatMain: 'D2', formatQuarter: '', formatSemi: '', formatFinal: '', formatClass: 'D2',
    dateStart: '2030-06-01', dateEnd: '2030-06-01', startTime: '18:30', endTime: '23:30', durations: Object.assign({}, E.DEFAULT_DUR, { D: 50 }) });
  T.courts.forEach(c => { c.start = '18:30'; });
  act(T, 'draw/create', {}, rand);
  return T;
}
const h = s => new Date(`2030-06-01T${s}:00`).getTime();
// joue un match « pour de vrai » : lancé à deb, fini à fin, score saisi
function joue(T, m, deb, fin, sets, winner) {
  m.status = 'done'; m.startedAt = h(deb); m.endedAt = h(fin); m.manual = { sets, winner };
}

test('statistiques : durées par format, matchs serrés, minutes par jeu, battement et repos', () => {
  const T = tournoi();
  let R = E.resolve(T);
  const prem = T.matches.filter(m => R[m.id].state === 'ready' && m.court).sort((a, b) => a.num - b.num);
  assert.equal(prem.length, 4);
  joue(T, prem[0], '18:30', '19:20', [[9, 3]], 'A');   // 50 min, 12 jeux, pas serré
  joue(T, prem[1], '18:30', '19:40', [[9, 8]], 'A');   // 70 min, 17 jeux, serré
  joue(T, prem[2], '18:30', '19:10', [[9, 1]], 'B');   // 40 min
  prem[3].manual = { sets: [[9, 5]], winner: 'A' }; prem[3].status = 'done'; prem[3].startedAt = h('19:00'); prem[3].endedAt = h('19:00');   // saisi d'un coup : non mesuré
  R = E.resolve(T);
  // match suivant sur le terrain du premier, lancé 4 min après sa fin, encore en cours
  const suite = T.matches.find(m => m.court === prem[0].court && R[m.id].state === 'ready');
  assert.ok(suite, 'un match prêt derrière le premier');
  suite.status = 'live'; suite.startedAt = h('19:24');
  const S = E.liveStats(T, null, h('20:30'));
  assert.equal(S.mesures.length, 3, 'le score saisi d’un coup n’est pas mesuré');
  const D = S.formats.D2;
  assert.equal(D.n, 3); assert.equal(Math.round(D.moy), 53); assert.equal(D.court.min, 40); assert.equal(D.long.min, 70);
  assert.equal(D.nSerres, 1); assert.equal(D.serres, 70); assert.equal(D.autres, 45);
  assert.equal(D.conseil, 55);
  assert.equal(S.minJeu.toFixed(2), (160 / (12 + 17 + 10)).toFixed(2));
  // le match en cours dépasse la moyenne du format (66 min de jeu > 53)
  assert.equal(S.enCours.length, 1); assert.equal(Math.round(S.enCours[0].min), 66); assert.ok(S.enCours[0].deborde);
  const terrain = S.terrains.find(t => t.id === prem[0].court);
  assert.equal(terrain.battement, 4);
  assert.equal(S.battement, 4);
  // fin estimée du tournoi comparée à 23:30
  assert.ok(S.finEstimee > h('20:30')); assert.equal(S.ecartFin, Math.round((S.finEstimee - h('23:30')) / MIN));
});

test('statistiques : repos court entre deux matchs d’une même paire, paires qui attendent', () => {
  const T = tournoi();
  let R = E.resolve(T);
  const prem = T.matches.filter(m => R[m.id].state === 'ready' && m.court).sort((a, b) => a.num - b.num);
  joue(T, prem[0], '18:30', '19:20', [[9, 3]], 'A');
  joue(T, prem[1], '18:30', '19:30', [[9, 6]], 'A');
  R = E.resolve(T);
  const m = T.matches.find(x => R[x.id].state === 'ready' && [R[x.id].A, R[x.id].B].includes(R[prem[1].id].winner));
  assert.ok(m, 'le vainqueur a un match prêt');
  m.status = 'live'; m.startedAt = h('19:32');
  const S = E.liveStats(T, null, h('19:40'));
  const r = S.repos.find(x => x.vers === m.num && x.de === prem[1].num);
  assert.ok(r, 'repos mesuré'); assert.equal(r.min, 2);
  assert.ok(S.courts.some(x => x.vers === m.num), 'signalé comme repos court');
  // les perdants des premiers matchs attendent leur match de classement
  assert.ok(S.attente.length >= 1);
  assert.ok(S.attente.every((x, i, l) => i === 0 || l[i - 1].min >= x.min), 'les plus longues attentes d’abord');
});

test('statistiques : un format changé à la main est signalé avec les minutes prévues en plus', () => {
  const T = tournoi();
  const R = E.resolve(T);
  const finale = T.matches.find(m => R[m.id] && !R[m.id].staticBye && m.a === 1 && m.size === 2);
  finale.format = 'B2';
  const S = E.liveStats(T, null, h('18:00'));
  const c = S.changes.find(x => x.id === finale.id);
  assert.ok(c); assert.equal(c.de, 'D2'); assert.equal(c.plus, (T.tournament.durations.B || E.DEFAULT_DUR.B) - 50);
});
