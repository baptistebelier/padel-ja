'use strict';
/* Section Joueurs de /Pista : palmarès calculé depuis les tournois (club/pista/palmares.js) et ce que le
   juge-arbitre y ajoute (lib/joueurs.js) : classements du mois, notes, fiches réunies. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../club/pista/palmares.js');
const { createJoueurs, lirePadel } = require('../lib/joueurs.js');
const { E, act, seeded, playAll } = require('./helpers');
const Ani = require('../public/js/animation.js'), Int = require('../public/js/interne.js');
const X = { Engine: E, Ani, Int };

const j = (last, first, rank, licence) => ({ last, first, rank: String(rank || ''), licence: licence || '' });
/* un tournoi à quatre paires ; tire : tableau fait et joué jusqu'au bout */
function tournoi({ d, tire = true, paires, nom = 'P100', champs = {} }) {
  const T = E.initialState(), rand = seeded(7);
  Object.assign(T.tournament, { name: nom, category: 'P100', club: 'Club A', dateStart: d }, champs);
  T.pairs = paires.map((p, i) => ({ id: 'p' + i, p1: p[0], p2: p[1], registeredAt: '2026-01-01T10:00', withdrawn: false, wc: false, note: '' }));
  if (tire) { act(T, 'draw/create', {}, rand); playAll(T); T.tournament.closed = true; }
  return T;
}
const QUATRE = [
  [j('ROUX', 'Camille', 1000, '111A'), j('BLANC', 'Hugo', 1200, '222B')],
  [j('FAURE', 'Inès', 2000, '333C'), j('MARTIN', 'Léa', 2200, '444D')],
  [j('COLIN', 'Nathan', 3000, '555E'), j('LOPEZ', 'Thomas', 3200, '666F')],
  [j('BENALI', 'Sarah', 4000, '777G'), j('PETIT', 'Jean-Paul', 4200, '')]
];

test('extraire et réunir : une personne par licence, ou par nom quand la licence manque', () => {
  const a = C.extraire(tournoi({ d: '2026-10-03', paires: QUATRE }), 'a', X);
  const suite = QUATRE.map(p => p.map(x => Object.assign({}, x)));
  suite[0][0].licence = ''; suite[3][1].first = 'Jean Paul'; suite[1][0].rank = '1900';
  const b = C.extraire(tournoi({ d: '2026-11-07', paires: suite }), 'b', X);
  const d = C.reunir({ extraits: [b, a], auj: '2026-12-23' });
  assert.equal(d.joueurs.length, 8, 'mêmes joueurs dans les deux tournois');
  const camille = d.joueurs.find(x => x.k === 'l:111A');
  assert.equal(C.lignes(d)[d.joueurs.indexOf(camille)].t, 2);
  const ines = d.joueurs.find(x => x.k === 'l:333C');
  assert.deepEqual(C.evolution(ines, 0), [{ m: '2026-10', r: '2000' }, { m: '2026-11', r: '1900' }]);
  assert.equal(ines.pad, '1900', 'le dernier classement connu');
  assert.equal(C.aJour(ines, '2026-12'), false);
});

test('parcours : victoires, places et scores s’accordent avec le moteur', () => {
  const d = C.reunir({ extraits: [C.extraire(tournoi({ d: '2026-10-03', paires: QUATRE }), 'a', X)], auj: '2026-12-23' }), l = C.lignes(d);
  const total = l.reduce((n, x) => [n[0] + x.m, n[1] + x.v], [0, 0]);
  assert.equal(total[0], 2 * total[1], 'chaque match a deux gagnants et deux perdants');
  assert.equal(l.filter(x => x.titres).length, 2, 'une paire gagnante');
  l.forEach(x => {
    const o = C.parcours(d, x.i);
    assert.equal(o.matchs.length, x.m); assert.equal(o.matchs.filter(m => m.v).length, x.v);
    o.matchs.forEach(m => { assert.equal(m.contre.length, 2); assert.equal(m.avec.length, 1); });
  });
  assert.equal(C.retourner('6-3 4-6 [10-8]'), '3-6 6-4 [8-10]');
});

test('perf : battre une paire mieux classée ce jour-là ; sans classement, ni perf ni contre-perf', () => {
  const ts = r => ({ id: 't', n: 'T', d: '2026-10-03', c: 'P100', club: '', k: 't', clos: true, tire: true, np: 2, ps: [],
    js: r.map((v, i) => ({ l: 'N' + i, f: 'P', lic: '', cl: '', r: v, pid: '', tel: '', mail: '' })), ms: [{ a: [0, 1], b: [2, 3], w: 0, s: '6-3 6-4', t: 'Finale', f: 1 }] });
  const perf = (r, i) => C.parcours(C.reunir({ extraits: [ts(r)], auj: '2026-12-23' }), i).matchs[0].perf;
  assert.equal(perf(['2000', '2000', '1000', '1500'], 0), 1);
  assert.equal(perf(['2000', '2000', '1000', '1500'], 2), -1);
  assert.equal(perf(['1000', '1500', '2000', '2000'], 0), 0, 'gagner contre une paire moins bien classée est normal');
  assert.equal(perf(['2000', '', '1000', '1500'], 0), 0);
  assert.equal(perf(['2000', 'NC', '1000', '1500'], 2), 0);
});

/* stockage et salles en mémoire, le strict nécessaire */
function monde() {
  const tours = { moi: [['a', tournoi({ d: '2026-10-03', paires: QUATRE })], ['v', tournoi({ d: '2027-01-16', tire: false, paires: QUATRE.slice(0, 2), nom: 'P100 de janvier' })], ['w', tournoi({ d: '2027-02-16', tire: false, paires: QUATRE.slice(0, 1), nom: 'Convoqué', champs: { x: 1 } })]] };
  const fiches = [{ id: 'j1', last: 'ROUX', first: 'Camille', licence: '111A', rank: '1000', tennis_rank: '' }, { id: 'j2', last: 'BLANC', first: 'Hugo', licence: '222B', rank: '1200', tennis_rank: '', user_id: 'u9' }];
  const reglages = {}, ecrits = [], touches = [];
  const store = {
    listTournaments: async o => (tours[o] || []).map(([id]) => ({ id, updated_at: 1 })), getTournament: async id => ({ state: Object.values(tours).flat().find(t => t[0] === id)[1] }),
    participationsOf: async () => fiches.map(f => ({ player_id: f.id })), getPlayers: async ids => fiches.filter(f => ids.includes(f.id)),
    getCoachSetting: async (o, k) => JSON.parse(JSON.stringify(reglages[o + k] || null)), saveCoachSetting: async (o, k, d) => { reglages[o + k] = JSON.parse(JSON.stringify(d)); },
    savePlayer: async p => { ecrits.push(p); Object.assign(fiches.find(f => f.id === p.id), p); },
    listAllTournaments: async () => [{ owner: 'moi', summary: { dateStart: '2026-10-03' } }, { owner: 'vieux', summary: { dateStart: '2025-01-03' } }, { owner: 'ex', summary: { dateStart: '2026-12-03', example: true } }]
  };
  const J = createJoueurs({ store, Engine: E, Ani, Int, enMemoire: () => null, clubNom: () => '', auj: () => '2026-12-23',
    uneFiche: async () => ({}), majTournoi: async (id, f) => { const n = f(QUATRE[0][0]); touches.push([id, n]); return !!n && id === 'v'; } });
  return { J, store, ecrits, touches, reglages };
}

test('classements du mois : enregistrés, repris par la fiche et les tournois à venir', async () => {
  const { J, ecrits, touches } = monde();
  let d = await J.lire('moi');
  const k = d.joueurs.find(x => x.last === 'ROUX').k;
  const r = await J.classer('moi', { mois: '2026-12', l: [{ k, pad: '9 50', ten: '15/2' }] });
  assert.equal(r.faits, 1); assert.equal(r.tournois, 1);
  assert.deepEqual([ecrits[0].id, ecrits[0].rank, ecrits[0].tennis_rank], ['j1', '950', '15/2']);
  assert.ok(touches.every(t => t[0] !== 'a'), 'un tournoi joué garde les classements du jour');
  assert.ok(touches.some(t => t[0] === 'v' && t[1] === '950'));
  d = await J.lire('moi');
  const x = d.joueurs.find(y => y.k === k);
  assert.equal(x.pad, '950'); assert.equal(C.aJour(x, '2026-12'), true);
  assert.equal(C.parcours(d, 0).matchs.flatMap(m => m.contre).some(c => c.r === '950'), false, 'le classement au match ne change pas');
  // « Inchangé » : un champ vide garde le classement d'avant
  const h = d.joueurs.find(y => y.last === 'BLANC').k;
  await J.classer('moi', { mois: '2026-12', l: [{ k: h, pad: '', ten: '' }] });
  assert.deepEqual((await J.lire('moi')).joueurs.find(y => y.k === h).hist['2026-12'], ['1200', '', 1]);
});

test('classements : saisies refusées, et rien n’est écrit', async () => {
  const { J, reglages } = monde(), k = (await J.lire('moi')).joueurs[0].k;
  await assert.rejects(J.classer('moi', { mois: '2027-01', l: [] }), /pas encore arrivé/);
  await assert.rejects(J.classer('moi', { mois: '2026-12', l: [{ k, pad: 'abc' }] }), /nombre/);
  await assert.rejects(J.classer('moi', { mois: '2026-12', l: [{ k, pad: '900', ten: '99/9' }] }), /tennis/);
  await assert.rejects(J.classer('moi', { mois: '2026-12', l: [{ k: 'l:ETRANGER', pad: '900' }] }), /aucun de tes tournois/);
  await assert.rejects(J.modifier('autre', { k, note: 'x' }), /aucun de tes tournois/);
  assert.deepEqual(reglages, {});
  assert.deepEqual([lirePadel('1 245'), lirePadel('nc'), lirePadel(''), lirePadel('-3'), lirePadel('0')], ['1245', 'NC', '', null, null]);
});

test('note, fiches réunies puis séparées, licence différente refusée', async () => {
  const { J } = monde();
  let d = await J.lire('moi');
  const de = n => d.joueurs.find(x => x.last === n);
  await J.modifier('moi', { k: de('ROUX').k, note: ' Prévenir tôt ' });
  await assert.rejects(J.modifier('moi', { k: de('ROUX').k, avec: de('BLANC').k }), /licences différentes/);
  const petit = de('PETIT').k, n = d.joueurs.length;
  await J.modifier('moi', { k: de('ROUX').k, avec: petit });
  d = await J.lire('moi');
  assert.equal(de('ROUX').note, 'Prévenir tôt');
  assert.equal(d.joueurs.length, n - 1); assert.deepEqual(de('ROUX').reunis, [petit]);
  await J.modifier('moi', { k: de('ROUX').k, separer: [petit] });
  assert.equal((await J.lire('moi')).joueurs.length, n);
  await assert.rejects(J.modifier('moi', { k: de('BLANC').k, fiche: { last: 'AUTRE' } }), /compte/);
  assert.deepEqual(await J.aPrevenir(), ['moi']);
});
