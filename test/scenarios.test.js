/* Scénarios de programmation selon le nombre de paires (03/12/2026) : 4 terrains, D2 à 35 min, les matchs s'enchaînent,
   au moins 3 matchs par paire, une place distincte pour chacune ; le repos est signalé, jamais compté */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');
const MIN = 60000;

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
  for (let g = 0; g < 100; g++) {
    const R = E.resolve(T), m = T.matches.find(x => R[x.id].state === 'ready');
    if (!m) break;
    [R[m.id].A, R[m.id].B].forEach(p => (suite[p] = suite[p] || []).push([R[m.id].A, R[m.id].B].sort().join()));
    act(T, 'match/winner', { id: m.id, team: rand() < 0.5 ? 'A' : 'B' });
  }
  return suite;
};

for (const [n, rotations, matchs] of [[8, 3, 12], [10, 5, 17], [12, 5, 20], [14, 7, 25], [16, 8, 32]]) {
  test(`scénario ${n} paires : ${matchs} matchs en ${rotations} rotations, dans l'ordre, sans conflit`, () => {
    const T = tournoi(n), R = E.resolve(T), tl = E.timeline(T, R);
    assert.equal(E.scenarioOf(T).n, n);
    const reels = T.matches.filter(m => !R[m.id].staticBye);
    assert.equal(reels.length, matchs);
    assert.ok(reels.every(m => m.court), 'tous programmés');
    assert.deepEqual(E.orderIssues(T, R), []);
    const debut = Math.min(...reels.map(m => tl[m.id].start)), fin = Math.max(...reels.map(m => tl[m.id].end));
    assert.equal((fin - debut) / MIN, rotations * 35);
    E.scenarioOf(T).rotations.forEach((rot, i) => reels.filter(m => rot.includes(E.matchKey(m))).forEach(m => assert.equal((tl[m.id].start - debut) / MIN, i * 35, E.matchKey(m))));
    reels.forEach(m => E.depsOf(T, m).filter(id => tl[id]).forEach(id => assert.ok(tl[id].end <= tl[m.id].start)));
    const finale = reels.find(m => m.a === 1 && m.size === 2);
    assert.equal(finale.court, T.courts[0].id, 'finale sur le terrain 1');
  });
  test(`scénario ${n} paires : 3 matchs au moins, places distinctes, quels que soient les résultats`, () => {
    for (let s = 1; s <= 25; s++) {
      const T = tournoi(n, {}, s), suite = joue(T, seeded(s * 7));
      assert.equal(Object.keys(suite).length, n);
      Object.values(suite).forEach(l => assert.ok(l.length >= 3 && l.length <= 4, l.length + ' matchs'));
      // une revanche n'est possible qu'au tout dernier match (places 5-6 ou 7-8)
      if (n === 10) Object.values(suite).forEach(l => assert.equal(new Set(l.slice(0, -1)).size, l.length - 1, 'pas de revanche avant le dernier match'));
      const res = E.finalResults(T);
      assert.deepEqual(res.map(x => x.place), Array.from({ length: n }, (_, i) => i + 1));
      assert.ok(res.every(x => x.exact));
    }
  });
}

test('10 paires : classement en direct toujours cohérent, les 6 mieux classées sont exemptes de barrage', () => {
  const T = tournoi(10);
  assert.deepEqual(T.draw.sessions[0].pots.map(p => p.label), ['Tête de série 1', 'Tête de série 2', 'Chapeau 3 – 4', 'Chapeau 5 – 6', 'Chapeau 7 – 8', 'Chapeau 9 – 10']);
  const R = E.resolve(T);
  T.matches.filter(m => m.size === 16 && !R[m.id].staticBye).forEach(m => [R[m.id].A, R[m.id].B].forEach(p => assert.ok(T.draw.seedNo[p] > 6)));
  for (let g = 0; g < 30; g++) {
    const R = E.resolve(T), m = T.matches.find(x => R[x.id].state === 'ready');
    if (!m) break;
    act(T, 'match/winner', { id: m.id, team: g % 3 ? 'A' : 'B' });
    const LS = E.liveStandings(T);
    assert.equal(LS.groups.reduce((s, x) => s + x.pairs.length, 0), 10);
  }
});

test('un scénario vaut pour un nombre de paires, 4 terrains et le format D : sinon ordre standard', () => {
  assert.equal(E.scenarioOf(tournoi(16, { formatMain: 'C2' })), null);
  assert.equal(E.scenarioOf(tournoi(16, { formatFinal: 'B2' })), null, 'une finale dans un autre format');
  assert.equal(E.scenarioOf(tournoi(16, { formatMain: 'D1', formatClass: '' })).n, 16, 'D1 dure comme D2');
  const T = tournoi(16);
  act(T, 'court/add');
  assert.equal(E.scenarioOf(T), null, '5 terrains');
  assert.ok(T.matches.every(m => m.court), 'reprogrammé');
  act(T, 'court/remove', { id: T.courts[4].id });
  assert.equal(E.scenarioOf(T).n, 16, 'retour à 4 terrains');
  const m = T.matches.find(x => x.size === 16);
  act(T, 'match/start', { id: m.id });
  const nums = T.matches.map(x => x.num);
  act(T, 'court/add');
  assert.equal(E.scenarioOf(T).n, 16, 'tournoi commencé : rien ne change');
  assert.deepEqual(T.matches.map(x => x.num), nums);
  // 10 paires sur 3 terrains : pas de tableau à entrées échelonnées
  const U = tournoi(10, {}, 3);
  act(U, 'draw/reset'); act(U, 'court/remove', { id: U.courts[3].id }); act(U, 'draw/create', {}, seeded(3));
  assert.ok(!U.draw.tee10); assert.equal(E.scenarioOf(U), null);
});

test('pendant le tournoi : déplacer un match ou changer son format ne touche ni au scénario ni au modèle', () => {
  const T = tournoi(12);
  const tpl = JSON.stringify(E.templateFromState(T, 'x').fields), sc = JSON.stringify(E.SCENARIOS);
  const R = E.resolve(T), premier = T.matches.find(m => R[m.id].state === 'ready');
  act(T, 'match/start', { id: premier.id });
  const autre = T.matches.find(m => m.id !== premier.id && R[m.id].state === 'ready' && m.court !== premier.court);
  act(T, 'schedule/move', { id: autre.id, court: premier.court, index: 1, at: new Date('2030-06-01T20:00:00').getTime() });
  assert.equal(E.timeline(T)[autre.id].start, new Date('2030-06-01T20:00:00').getTime());
  const duree = id => { const t = E.timeline(T)[id]; return (t.end - t.start) / MIN; };
  assert.equal(duree(autre.id), 35);
  act(T, 'match/format', { id: autre.id, format: 'B2' });
  assert.equal(duree(autre.id), E.DEFAULT_DUR.B, 'la durée suit le format');
  assert.equal(E.formatOf(T, premier), 'D2', 'les autres matchs gardent le leur');
  act(T, 'match/format', { id: autre.id, format: null });
  assert.equal(duree(autre.id), 35);
  assert.equal(E.scenarioOf(T).n, 12);
  assert.equal(JSON.stringify(E.SCENARIOS), sc);
  assert.equal(JSON.stringify(E.templateFromState(T, 'x').fields), tpl);
});

test('échanger deux matchs : terrain, rang et heure posée s’échangent, sauf match en cours ou joué', () => {
  const T = tournoi(12), R = E.resolve(T), [a, b] = T.matches.filter(m => m.size === 16 && m.court && !R[m.id].staticBye);
  act(T, 'schedule/move', { id: b.id, court: b.court, index: b.order, at: new Date('2030-06-01T20:00:00').getTime() });
  const avant = [a.court, a.order, b.court, b.order], h = b.notBefore;
  act(T, 'schedule/swap', { a: a.id, b: b.id });
  assert.deepEqual([b.court, b.order, a.court, a.order], avant);
  assert.equal(a.notBefore, h); assert.ok(!b.notBefore);
  const places = T.matches.filter(m => m.court).map(m => m.court + ':' + m.order);
  assert.equal(new Set(places).size, places.length, 'aucune place en double');
  assert.equal(E.scenarioOf(T).n, 12, 'le scénario ne change pas');
  act(T, 'match/start', { id: a.id });
  assert.throws(() => act(T, 'schedule/swap', { a: a.id, b: b.id }), /garde sa place/);
});

test('ordre standard choisi, ordre fait à la main, autre effectif : le scénario ne s\'applique pas', () => {
  assert.equal(E.scenarioOf(tournoi(16, { scenario: 'non' })), null);
  assert.equal(E.scenarioOf(tournoi(13)), null);
  assert.equal(E.scenarioOf(tournoi(16, { drawMode: 'elim' })), null);
  const T = tournoi(16);
  act(T, 'order/set', { keys: T.matches.map(E.matchKey) });
  assert.equal(E.scenarioOf(T), null);
  act(T, 'order/reset');
  assert.equal(E.scenarioOf(T).n, 16);
  act(T, 'tournament/update', { scenario: 'non' });
  assert.equal(E.scenarioOf(T), null);
});

test('repos : un match lancé trop tôt est signalé aux heures réelles, jamais empêché', () => {
  const T = tournoi(8), t0 = new Date('2030-06-01T13:00:00').getTime();
  const R = E.resolve(T), q = T.matches.filter(m => m.size === 8).slice(0, 2);
  q.forEach(m => Object.assign(m, { status: 'done', manual: { sets: [[9, 5]], winner: 'A' }, startedAt: t0, endedAt: t0 + 35 * MIN }));
  const demi = T.matches.find(m => m.a === 1 && m.size === 4);
  Object.assign(demi, { status: 'live', startedAt: t0 + 40 * MIN });
  const W = E.restChecks(T);
  assert.equal(W.length, 2);
  assert.ok(W.every(w => w.lvl === 'info' && /5 min de repos \(30 min prévues\)/.test(w.msg)));
  assert.ok(R);
});
