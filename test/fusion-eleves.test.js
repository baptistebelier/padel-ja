'use strict';
/* /Dojo : trouver les fiches en double et les réunir (club/fusion.js), et l'écriture en une fois (lib/ramclub.js, serverLot) */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const F = require('../club/fusion.js');
const vieux = 'e' + Date.UTC(2026, 8, 1).toString(36) + 'abcd', neuf = 'e' + Date.UTC(2026, 11, 14).toString(36) + 'wxyz';

test('doublons : même nom dans les deux sens, la fiche la plus ancienne est conseillée', () => {
  const l = F.chercher([{ k: neuf, n: 'MARTIN Léa', fiche: {} }, { k: vieux, n: 'Lea Martin', fiche: {} }, { k: 'x', n: 'Tom Petit', fiche: {} }]);
  assert.equal(l.length, 1);
  assert.equal(l[0].garder.k, vieux); assert.equal(l[0].doublon.k, neuf);
});
test('doublons : le compte passe avant l’âge ; deux comptes, un parent commun ou deux personnes distinguées ne sortent pas', () => {
  assert.equal(F.chercher([{ k: vieux, n: 'Léa Martin', fiche: {} }, { k: 'm1', n: 'Léa Martin', compte: true }])[0].garder.k, 'm1');
  assert.equal(F.chercher([{ k: 'm1', n: 'Léa Martin', compte: true }, { k: 'm2', n: 'Léa Martin', compte: true }]).length, 0);
  assert.equal(F.chercher([{ k: 'a', n: 'Zoé Petit', fiche: { tel: '06 11 22 33 44' } }, { k: 'b', n: 'Paul Roux', fiche: { tel: '+33611223344' } }]).length, 0);
  assert.equal(F.chercher([{ k: 'a', n: 'Léa M.', fiche: { tel: '06 11 22 33 44' } }, { k: 'b', n: 'Léa Martin', fiche: { tel: '+33611223344' } }])[0].raison, 'Même téléphone');
  assert.equal(F.chercher([{ k: 'a', n: 'Léa', fiche: { distinct: ['b'] } }, { k: 'b', n: 'Léa', fiche: {} }]).length, 0);
});
const items = () => [
  { coll: 'eleve', id: vieux, data: { n: 'Léa Martin', mail: '', tel: '0611', note: 'Gauchère', parents: [], achats: [{ id: 'h1', ref: 'p', d: '2026-12-01' }] } },
  { coll: 'eleve', id: neuf, data: { n: 'Lea Martin', mail: 'lea@ex.test', tel: '0622', parents: [{ n: 'Anne' }], achats: [{ id: 'h2', ref: 'p', d: '2026-12-01' }] } },
  { coll: 'group', id: 'g1', data: { ext: [neuf, 'z'], mem: [] } },
  { coll: 'cours', id: 'c1', data: { once: '2024-01-02', ext: [vieux, neuf] } },
  { coll: 'seance', id: 'g1.2024-01-02', data: { pres: { [neuf]: 'P', z: 'A' }, perso: { [neuf]: 'Bon revers' }, plus: [neuf] } },
  { coll: 'seance', id: 'c1.2024-01-02', data: { pres: { [neuf]: 'P', [vieux]: 'A' } } },
  { coll: 'suivi', id: 's1', data: { to: neuf, txt: 'Bravo' } },
  { coll: 'objectif', id: 'o1', data: { ok: { c: { [neuf]: '2026-12-15' } } } }
];
test('fusion : tout passe sur la fiche gardée, sans rien perdre', () => {
  const { ops, bilan } = F.preparer(items(), vieux, neuf), de = (c, i) => ops.find(o => o.coll === c && o.id === i).data, f = de('eleve', vieux);
  assert.equal(f.mail, 'lea@ex.test'); assert.equal(f.tel, '0611'); assert.match(f.note, /Gauchère[\s\S]*0622[\s\S]*créée le 14\/12\/2026/);
  assert.deepEqual(f.achats.map(h => h.id), ['h1', 'h2']); assert.equal(f.parents[0].n, 'Anne'); assert.equal(f.cree, Date.UTC(2026, 8, 1));
  assert.deepEqual(de('group', 'g1').ext, ['z', vieux]); assert.deepEqual(de('cours', 'c1').ext, [vieux]);
  assert.deepEqual(de('seance', 'g1.2024-01-02'), { pres: { z: 'A', [vieux]: 'P' }, perso: { [vieux]: 'Bon revers' }, plus: [vieux] });
  assert.deepEqual(de('seance', 'c1.2024-01-02').pres, { [vieux]: 'A' }, 'la fiche gardée l’emporte');
  assert.equal(de('suivi', 's1').to, vieux); assert.equal(de('objectif', 'o1').ok.c[vieux], '2026-12-15'); assert.equal(de('eleve', neuf), null);
  assert.ok(!JSON.stringify(ops.filter(o => o.data)).includes(neuf), 'l’ancienne clé n’est plus nulle part');
  assert.deepEqual(bilan, { achats: 1, groupes: 2, seances: 2, messages: 1 });
});
test('fusion : les autres élèves d’un pack à plusieurs suivent la fiche gardée', () => {
  const l = [
    { coll: 'eleve', id: 'a', data: { n: 'Léa', achats: [{ id: '1', avec: ['b', 'c'] }] } },
    { coll: 'eleve', id: 'b', data: { n: 'Léa', achats: [{ id: '2', avec: ['c'] }] } },
    { coll: 'eleve', id: 'c', data: { n: 'Tom', achats: [{ id: '3', avec: ['b'] }] } }
  ];
  const { ops } = F.preparer(l, 'a', 'b'), de = id => ops.find(o => o.id === id).data;
  assert.deepEqual(de('a').achats.map(x => x.avec), [['c'], ['c']]);
  assert.deepEqual(de('c').achats[0].avec, ['a']);
});
test('fusion : une fiche qui a un compte ne disparaît pas ; une fiche absente est refusée', () => {
  assert.throws(() => F.preparer([...items(), { coll: 'member', id: neuf, data: { n: 'Léa' } }], vieux, neuf), /compte/);
  assert.throws(() => F.preparer(items(), vieux, 'rien'), /existe plus/);
  assert.throws(() => F.preparer(items(), vieux, vieux), /différentes/);
});
test('serverLot : une seule écriture ; si elle échoue, rien ne change ; date de création posée par le serveur', async () => {
  const { createRamClub } = require('../lib/ramclub');
  const s = { u: process.env.SUPABASE_URL, k: process.env.SUPABASE_SERVICE_KEY }; delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
  const lots = []; let casse = false;
  const db = { kind: 'essai', clubs: async () => [], saveClub: async () => {}, members: async () => [], saveMember: async () => {}, items: async () => [], memberRows: async () => [], saveItems: async (id, r) => { if (casse) throw new Error('panne'); lots.push(r); } };
  const ram = createRamClub(fs.mkdtempSync(path.join(os.tmpdir(), 'fus-')), { backend: db });
  if (s.u) process.env.SUPABASE_URL = s.u; if (s.k) process.env.SUPABASE_SERVICE_KEY = s.k;
  const c = await ram.create({ id: 'u1', name: 'Coach' }, { name: 'Club', short: 'CL' });
  await ram.ops('u1', c.id, items().map(x => Object.assign({ op: 'put' }, x)));
  const avant = await ram.itemsOf(c.id, 'eleve');
  assert.ok(avant.every(e => Date.now() - e.data.cree < 60000), 'date posée à la création');
  await ram.ops('u1', c.id, [{ coll: 'eleve', id: vieux, op: 'patch', patch: [{ t: 'set', p: ['cree'], v: 1 }] }]);
  assert.ok((await ram.itemsOf(c.id, 'eleve')).find(e => e.id === vieux).data.cree > 1, 'un appareil ne la change pas');
  casse = true;
  await assert.rejects(ram.serverLot(c.id, l => F.preparer(l, vieux, neuf).ops), /panne/);
  assert.equal((await ram.itemsOf(c.id, 'eleve')).length, 2);
  casse = false; const n = lots.length;
  await ram.serverLot(c.id, l => F.preparer(l, vieux, neuf).ops);
  assert.equal(lots.length, n + 1); assert.equal((await ram.itemsOf(c.id, 'eleve')).length, 1);
});
