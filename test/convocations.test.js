/* Convocations : tirage en deux étapes (03/12/2026). Étape 1 : heure du premier match, sans dévoiler les adversaires.
   Étape 2 : placement dans le tableau, l'heure annoncée ne change jamais. */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { act, seeded, demoTournament } = require('./helpers.js');

function tournoi(n, seed = 5, plus = 0) {
  const T = demoTournament({ courts: 4, pairs: 16, draw: false, seed });
  T.pairs = T.pairs.slice(0, n + plus);
  act(T, 'tournament/update', { maxPairs: n, category: 'P100', formula: 'tf', drawMode: 'tmc', formatMain: 'D2', formatQuarter: '', formatSemi: '', formatFinal: '', formatClass: 'D2',
    dateStart: '2030-06-01', startTime: '18:30', durations: Object.assign({}, E.DEFAULT_DUR, { D: 35 }) });
  T.courts.forEach(c => { c.start = '18:30'; });
  return T;
}
const premiers = T => {
  const R = E.resolve(T), tl = E.timeline(T, R), h = {};
  T.matches.forEach(m => { if (R[m.id].staticBye) return; [R[m.id].A, R[m.id].B].forEach(p => { if (p && (!h[p] || tl[m.id].start < h[p])) h[p] = tl[m.id].start; }); });
  return h;
};
const heures = g => new Date(g.match).toTimeString().slice(0, 5) + '×' + g.ids.length;

for (const [n, attendu] of [[8, ['18:30×8']], [10, ['18:30×8', '19:05×2']], [12, ['18:30×8', '19:05×4']], [14, ['18:30×8', '19:05×6']], [16, ['18:30×8', '19:05×8']]]) {
  test(`${n} paires : ${attendu.length} convocation(s), l'heure annoncée est celle du premier match après le tirage`, () => {
    for (let s = 1; s <= 20; s++) {
      const T = tournoi(n, s), rand = seeded(s);
      act(T, 'convoc/prepare', {}, rand);
      const C = E.convocState(T);
      assert.deepEqual(C.groupes.map(heures), attendu);
      assert.equal(T.draw, null, 'le tableau n’est pas tiré');
      act(T, s % 2 ? 'draw/create' : 'draw/prepare', { method: 'physical' }, rand);
      if (!T.draw.built) act(T, 'draw/auto', {}, rand);
      const h = premiers(T);
      C.groupes.forEach(g => g.ids.forEach(id => assert.equal(h[id], g.match)));
      // têtes de série respectées : TS1 en bas, TS2 en haut
      const f = T.draw.sessions[0].fill, ids = T.convoc.entrants, S = T.draw.sessions[0].size;
      assert.equal(f[S - 1], ids[0]); assert.equal(f[0], ids[1]);
    }
  });
}

test('étape 1 : le hasard répartit vraiment dans chaque chapeau, l’étape 2 garde des adversaires inconnus', () => {
  const vus = new Set(), adv = new Set();
  for (let s = 1; s <= 30; s++) {
    const T = tournoi(16, 5), r = seeded(s);
    act(T, 'convoc/prepare', {}, seeded(1));
    vus.add(JSON.stringify(E.convocState((() => { const U = tournoi(16, 5); act(U, 'convoc/prepare', {}, r); return U; })()).groupes[0].ids));
    act(T, 'draw/create', {}, seeded(s));
    const R = E.resolve(T), m = T.matches.find(x => x.size === 16); adv.add(R[m.id].A + R[m.id].B);
  }
  assert.ok(vus.size > 10 && adv.size > 2);
});

test('forfait après convocation : remplaçante à la même place et à la même heure, tirage bloqué sinon', () => {
  const T = tournoi(12, 5, 2);
  act(T, 'convoc/prepare', {}, seeded(2));
  const id = T.convoc.entrants[7], r = T.convoc.rot[id];
  act(T, 'convoc/envoye', { r });
  act(T, 'pair/withdraw', { id });
  assert.deepEqual(E.convocState(T).forfaits, [id]);
  assert.throws(() => act(T, 'draw/create', {}), /forfait/);
  const neuf = E.selection(T).waiting[0].id;
  act(T, 'convoc/replace', { oldId: id, newId: neuf });
  const C = E.convocState(T);
  assert.equal(T.convoc.entrants[7], neuf); assert.equal(T.convoc.rot[neuf], r);
  assert.deepEqual(C.forfaits, []);
  assert.deepEqual(C.groupes.find(g => g.r === r).ids.filter(x => !C.suivi[x].etat), [neuf], 'à convoquer à part');
  act(T, 'draw/create', {}, seeded(3));
  assert.equal(premiers(T)[neuf], C.groupes.find(g => g.r === r).match);
  assert.throws(() => act(T, 'convoc/reset'), /Annulez/);
  // annuler le tirage garde les convocations
  act(T, 'draw/reset');
  assert.ok(T.convoc);
  act(T, 'convoc/reset'); assert.equal(E.convocState(T), null);
});

test('tirage rapide : une carte renvoyée pour un chapeau fini ne retourne rien dans le suivant', () => {
  const T = tournoi(16);
  act(T, 'draw/prepare', { method: 'physical' }, seeded(1));
  act(T, 'draw/flip', { n: 1, pot: 'tf:0' });
  assert.throws(() => act(T, 'draw/flip', { n: 1, pot: 'tf:0' }), /déjà tiré/);
  assert.equal(E.currentPot(T.draw).pot.next, 0);
  act(T, 'draw/flip', { n: 1 });
  assert.equal(E.currentPot(T.draw).index, 2, 'sans chapeau indiqué : comme avant');
});

test('effectif validé : une inscription de plus attend, une paire convoquée ne se supprime pas', () => {
  const T = tournoi(12);
  act(T, 'convoc/prepare', {}, seeded(2));
  assert.throws(() => act(T, 'pair/remove', { id: T.convoc.entrants[0] }), /convoquée/);
  assert.throws(() => act(T, 'convoc/replace', { oldId: T.convoc.entrants[0], newId: T.convoc.entrants[1] }), /attente/);
  act(T, 'tournament/update', { maxPairs: 16 });
  assert.equal(E.selection(T).main.length, 12);
});

test('terrains changés : convocations à refaire ; heure de début changée : heures suivies et signalées', () => {
  const T = tournoi(14);
  act(T, 'convoc/prepare', {}, seeded(2));
  act(T, 'convoc/avance', { min: 20 });
  act(T, 'convoc/envoye', { r: 0 });
  let C = E.convocState(T);
  assert.equal(C.groupes[0].match - C.groupes[0].convoc, 20 * 60000);
  T.courts.forEach(c => { c.start = '19:00'; });
  C = E.convocState(T);
  assert.equal(C.perime, false); assert.ok(C.groupes[0].ids.every(id => C.suivi[id].change));
  act(T, 'court/remove', { id: T.courts[3].id });
  C = E.convocState(T);
  if (C.perime) assert.throws(() => act(T, 'draw/create', {}), /refaites/);
  act(T, 'tournament/update', { formula: 'poules' });
  assert.equal(E.convocState(T).perime, true);
});

test('classements mis à jour après les convocations : les têtes de série suivent si chacun garde son heure', () => {
  const T = tournoi(12);
  act(T, 'convoc/prepare', {}, seeded(2));
  const ids = T.convoc.entrants.slice(), groupe = id => T.convoc.rot[id];
  // la 8e et la 9e échangent leur poids : même heure, l'ordre suit
  const p8 = T.pairs.find(p => p.id === ids[7]), p9 = T.pairs.find(p => p.id === ids[8]);
  const r8 = [p8.p1.rank, p8.p2.rank];
  act(T, 'pair/update', { id: p8.id, fields: { p1: { rank: p9.p1.rank }, p2: { rank: p9.p2.rank } } });
  act(T, 'pair/update', { id: p9.id, fields: { p1: { rank: r8[0] }, p2: { rank: r8[1] } } });
  assert.equal(groupe(p8.id), groupe(p9.id));
  const H = Object.fromEntries(E.convocState(T).groupes.flatMap(g => g.ids.map(id => [id, g.match])));
  act(T, 'draw/create', {}, seeded(3));
  assert.equal(T.draw.seedNo[p9.id], 8); assert.equal(T.draw.seedNo[p8.id], 9);
  const h = premiers(T);
  Object.keys(H).forEach(id => assert.equal(h[id], H[id]));
  // une paire passerait devant une exempte convoquée plus tard : l'ordre validé est gardé, les heures aussi
  const U = tournoi(12);
  act(U, 'convoc/prepare', {}, seeded(2));
  const der = U.convoc.entrants[11], prem = U.convoc.entrants[0];
  act(U, 'pair/update', { id: der, fields: { p1: { rank: '1' }, p2: { rank: '1' } } });
  act(U, 'draw/create', {}, seeded(3));
  assert.equal(U.draw.seedNo[prem], 1);
});

test('téléphones : rangés à part des paires, nettoyés, retirés avec la paire', () => {
  const T = tournoi(8);
  act(T, 'pair/add', { id: 'pabcdef12', p1: { last: 'A' }, p2: { last: 'B' }, tels: ['06 12 34 56 78', '+33 (0)6.11'] });
  const n = T.pairs[T.pairs.length - 1];
  assert.equal(n.id, 'pabcdef12');
  assert.deepEqual(T.prive.tel[n.id], ['0612345678', '+3306 11'.replace(' ', '')]);
  assert.ok(!JSON.stringify(T.pairs).includes('0612345678'), 'jamais dans la paire');
  act(T, 'pair/tel', { id: n.id, tels: ['', ''] });
  assert.equal(T.prive.tel[n.id], undefined);
  act(T, 'pair/tel', { id: n.id, tels: ['0700000000'] });
  act(T, 'pair/remove', { id: n.id });
  assert.equal(T.prive.tel[n.id], undefined);
  assert.throws(() => act(T, 'pair/tel', { id: 'inconnue', tels: ['1'] }), /introuvable/);
  // identifiant déjà pris : un nouveau est créé
  act(T, 'pair/add', { id: T.pairs[0].id, p1: { last: 'C' }, p2: { last: 'D' }, tels: ['1'] });
  assert.equal(new Set(T.pairs.map(x => x.id)).size, T.pairs.length);
});

test('contacts : numéros internationaux, sans doublon ni fictif, fichier lisible par Google Contacts', () => {
  const p = { id: 'a', p1: { last: 'DUPONT', first: 'Léa', licence: '1', club: 'O"Padel' }, p2: { last: 'MARTIN', first: 'Zoé' } };
  const l = E.contactsDe([p, p, { id: 'b', fictif: true, p1: { last: 'X' }, p2: { last: 'Y' } }], { a: ['06 12 34 56 78', '+33600000000'] }, { a: ['Lea@ex.fr', ''] });
  assert.deepEqual(l.map(x => [x.tel, x.mail]), [['+33612345678', 'lea@ex.fr'], ['+33600000000', '']]);
  const lignes = E.googleCsv(l, 'P100 Soirée 04/12/2026').split('\r\n');
  assert.equal(lignes.length, 3);
  assert.equal(lignes[1], '"Léa","DUPONT","O""Padel","P100 Soirée 04/12/2026 ::: * myContacts","*","lea@ex.fr","Mobile","+33612345678"');
});

test('suivi par paire : envoyée, acceptée, heure changée, ancien suivi par groupe encore lu', () => {
  const T = tournoi(12);
  act(T, 'convoc/prepare', {}, seeded(2));
  const [a, b, c] = T.convoc.entrants, etat = id => E.convocState(T).suivi[id].etat;
  act(T, 'convoc/suivi', { ids: [a, b, 'inconnue'], etat: 'envoyee' });
  act(T, 'convoc/suivi', { ids: [b], etat: 'acceptee' });
  assert.deepEqual([a, b, c].map(etat), ['envoyee', 'acceptee', '']);
  assert.ok(!T.convoc.suivi.inconnue);
  T.courts.forEach(k => { k.start = '19:00'; });
  assert.ok(E.convocState(T).suivi[b].change && !E.convocState(T).suivi[c].change);
  act(T, 'convoc/suivi', { ids: [b], etat: 'envoyee' });
  assert.equal(E.convocState(T).suivi[b].change, false);
  act(T, 'convoc/suivi', { ids: [b], etat: '' }); assert.equal(etat(b), '');
  assert.throws(() => act(T, 'convoc/suivi', { ids: [b], etat: 'x' }), /inconnu/);
  const g = E.convocState(T).groupes[0];
  delete T.convoc.suivi; T.convoc.envoye = { [g.r]: { heure: g.convoc - new Date(g.convoc).getTimezoneOffset() * 60000, manque: [g.ids[0]] } };
  assert.deepEqual(g.ids.slice(0, 2).map(etat), ['', 'envoyee']);
});

test('pointage : présente, retour à un autre état, l’heure changée ne compte plus pour une paire présente', () => {
  const T = tournoi(12);
  act(T, 'convoc/prepare', {}, seeded(3));
  const [a] = T.convoc.entrants, s = () => E.convocState(T).suivi[a];
  act(T, 'convoc/suivi', { ids: [a], etat: 'acceptee' });
  act(T, 'convoc/suivi', { ids: [a], etat: 'envoyee' }); assert.equal(s().etat, 'envoyee');   // en bascule : on revient en arrière
  act(T, 'convoc/suivi', { ids: [a], etat: 'present' }); assert.equal(s().etat, 'present');
  T.courts.forEach(k => { k.start = '19:00'; });
  assert.equal(s().change, false);
});

test('paires ajoutées après les convocations : les convoquées gardent leur heure si possible, sinon « à relancer »', () => {
  for (let sd = 1; sd <= 15; sd++) {
    const T = tournoi(10, sd, 2), r = seeded(sd);
    act(T, 'convoc/prepare', {}, r);
    const avant = {}; E.convocState(T).groupes.forEach(g => g.ids.forEach(id => { avant[id] = g.convoc; }));
    Object.keys(avant).forEach(id => act(T, 'convoc/suivi', { ids: [id], etat: 'envoyee' }));
    const att = E.selection(T).waiting.map(p => p.id);
    assert.equal(att.length, 2);
    assert.throws(() => act(T, 'convoc/ajouter', { ids: [T.convoc.entrants[0]] }), /attente/);
    act(T, 'convoc/ajouter', { ids: att }, r);
    const C = E.convocState(T);
    assert.equal(C.n, 12); assert.equal(C.perime, false);
    assert.deepEqual(C.groupes.map(heures), ['18:30×8', '19:05×4']);
    att.forEach(id => assert.equal(C.suivi[id].etat, ''));
    // 8 places à 18 h 15 au lieu de 8 avant, 4 à 18 h 50 au lieu de 2 : au moins 2 heures gardées par les anciennes du 2e groupe
    const garde = Object.keys(avant).filter(id => !C.suivi[id].change);
    Object.keys(avant).forEach(id => {
      const g = C.groupes.find(x => x.ids.includes(id));
      assert.equal(C.suivi[id].change, g.convoc !== avant[id], 'heure changée ⇔ relance');
    });
    assert.ok(garde.length >= 6, 'la plupart gardent leur heure (' + garde.length + ')');
    act(T, 'draw/create', { method: 'physical' }, r);
    if (!T.draw.built) act(T, 'draw/auto', {}, r);
    const h = premiers(T);
    C.groupes.forEach(g => g.ids.forEach(id => assert.equal(h[id], g.match)));
  }
});

test('serveur en UTC, tablette à Paris : « Envoyée » efface bien « Heure changée »', () => {
  const avant = process.env.TZ;
  try {
    const T = tournoi(12);
    act(T, 'convoc/prepare', {}, seeded(4));
    const ids = T.convoc.entrants.slice();
    process.env.TZ = 'UTC';                    // l'action est appliquée par le serveur Render
    act(T, 'convoc/suivi', { ids, etat: 'envoyee' });
    act(T, 'convoc/suivi', { ids: [ids[0]], etat: 'acceptee' });
    process.env.TZ = 'Europe/Paris';           // l'écran du juge-arbitre la relit
    const C = E.convocState(T);
    ids.forEach(id => assert.equal(C.suivi[id].change, false));
    const g = C.groupes.find(x => x.ids.includes(ids[0]));
    assert.equal(C.suivi[ids[0]].heure, g.convoc, 'ancienne heure affichée à l’heure de Paris');
  } finally { if (avant === undefined) delete process.env.TZ; else process.env.TZ = avant; }
});

test('pointage joueur par joueur : les deux là, la paire est présente ; l’un repart, elle reprend son état', () => {
  const T = tournoi(12);
  act(T, 'convoc/prepare', {}, seeded(5));
  const [a, b] = T.convoc.entrants, s = id => E.convocState(T).suivi[id];
  act(T, 'convoc/suivi', { ids: [a], etat: 'acceptee' });
  act(T, 'convoc/joueur', { id: a, j: 0, v: true });
  assert.equal(s(a).etat, 'acceptee'); assert.deepEqual(s(a).j, [true, false]);
  act(T, 'convoc/joueur', { id: a, j: 1, v: true });
  assert.equal(s(a).etat, 'present'); assert.deepEqual(s(a).j, [true, true]);
  act(T, 'convoc/joueur', { id: a, j: 0, v: false });
  assert.equal(s(a).etat, 'acceptee'); assert.deepEqual(s(a).j, [false, true]);
  // « Présent » de la paire : les deux joueurs pointés ; un autre état efface le pointage
  act(T, 'convoc/suivi', { ids: [b], etat: 'present' }); assert.deepEqual(s(b).j, [true, true]);
  act(T, 'convoc/suivi', { ids: [b], etat: 'envoyee' }); assert.deepEqual(s(b).j, [false, false]);
  assert.throws(() => act(T, 'convoc/joueur', { id: a, j: 2, v: true }), /inconnu/);
});

/* Tout le 1er tour au premier créneau (10/12/2026) : plus de matchs au 1er tour que de terrains, une paire au rotation incertaine
   est convoquée à la première ; une paire sûre de commencer plus tard garde son heure ; le tirage se fait par chapeau. */
test('14 paires, 4 terrains, mode « tout le 1er tour au premier créneau » : 12 paires à 18:30, 2 têtes de série à leur heure', () => {
  const T0 = tournoi(14);
  const a0 = E.apercuConvoc(T0);
  assert.equal(a0.doute, true);
  assert.equal(a0.mode, 'rotation');
  act(T0, 'convoc/mode', { mode: 'unique' });
  const a = E.apercuConvoc(T0);
  assert.equal(a.mode, 'unique');
  assert.equal(a.groupes.reduce((n, g) => n + g.nb, 0), 14);
  for (let s = 1; s <= 20; s++) {
    const T = tournoi(14, s), rand = seeded(s);
    act(T, 'convoc/mode', { mode: 'unique' });
    act(T, 'convoc/prepare', {}, rand);
    assert.equal(T.convoc.mode, 'unique');
    const C = E.convocState(T);
    assert.equal(C.groupes[0].r, 0);
    assert.equal(C.groupes[0].ids.length, 12, 'tout le 1er tour au premier créneau');
    assert.equal(C.groupes.reduce((n, g) => n + g.ids.length, 0), 14);
    // les têtes de série exemptées gardent leur vraie heure, plus tard
    C.groupes.slice(1).forEach(g => g.ids.forEach(id => assert.ok(T.convoc.entrants.indexOf(id) < 2)));
    act(T, s % 2 ? 'draw/create' : 'draw/prepare', { method: 'physical' }, rand);
    if (!T.draw.built) act(T, 'draw/auto', {}, rand);
    // un chapeau n'est plus coupé par rotation
    assert.ok(!T.draw.sessions[0].pots.some(p => / · rotation /.test(p.label)));
    const h = premiers(T);
    // personne ne joue avant son heure : au premier créneau ou après ; les autres exactement à leur heure
    C.groupes.forEach(g => g.ids.forEach(id => (g.r === 0 ? assert.ok(h[id] >= g.match) : assert.equal(h[id], g.match))));
    const f = T.draw.sessions[0].fill, ids = T.convoc.entrants, S = T.draw.sessions[0].size;
    assert.equal(f[S - 1], ids[0]); assert.equal(f[0], ids[1]);
  }
});

test('mode unique : sans doute (8 paires), aucun choix ; changer de mode après validation est refusé ; ajout de paires', () => {
  const T8 = tournoi(8);
  act(T8, 'convoc/mode', { mode: 'unique' });
  assert.equal(E.apercuConvoc(T8).doute, false);
  act(T8, 'convoc/prepare', {}, seeded(1));
  assert.equal(T8.convoc.mode, 'rotation', 'sans rotation incertaine, mode habituel');
  assert.throws(() => act(T8, 'convoc/mode', { mode: 'rotation' }), /refaites/);
  // ajout depuis la liste d'attente : la nouvelle paire va au premier créneau de son chapeau
  const T = tournoi(12, 3, 2);
  act(T, 'convoc/mode', { mode: 'unique' });
  act(T, 'convoc/prepare', {}, seeded(4));
  act(T, 'convoc/ajouter', { ids: [E.selection(T).waiting[0].id] }, seeded(5));
  const C = E.convocState(T);
  assert.equal(C.n, 13); assert.equal(C.perime, false);
  act(T, 'draw/create', {}, seeded(6));
  const h = premiers(T);
  C.groupes.forEach(g => g.ids.forEach(id => (g.r === 0 ? assert.ok(h[id] >= g.match) : assert.equal(h[id], g.match))));
});

test('mode unique : le premier groupe dit combien de paires attendront le créneau suivant ; durée prévue d’un match', () => {
  const T = tournoi(14, 2);
  act(T, 'convoc/mode', { mode: 'unique' });
  act(T, 'convoc/prepare', {}, seeded(2));
  const C = E.convocState(T), g = C.groupes[0];
  assert.deepEqual(g.attente, { nb: 4, heures: [C.groupes[0].match + 35 * 60000] });
  assert.equal(C.duree, 35);
  assert.ok(!C.groupes.slice(1).some(x => x.attente));
  const R = tournoi(14, 2);
  act(R, 'convoc/prepare', {}, seeded(2));
  assert.ok(!E.convocState(R).groupes.some(x => x.attente), 'par rotation : chacun a sa vraie heure');
});
