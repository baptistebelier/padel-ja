/* Carnet de parties (/Buvette) : lu et écrit par son auteur seul, contenu borné par le serveur. */
const test = require('node:test'), assert = require('node:assert');
const { COLLS, readable, checkOp } = require('../lib/ramclub');
const moi = { valid: true, key: 'e1', kids: [] }, partie = { by: 'e1', d: '2026-12-20', sport: 'Padel', dur: 90, avec: ['e2'], contre: ['e3', '~Paul'], g: 1, sc: '6-3 6-4', re: 3, dif: 2, int: 4, jeu: 2, sa: ['e2', 'e3'], plus: ['Lob'], moins: [], x: 'Bien' };

test('carnet : personne d’autre ne le lit, pas même le bureau, un enseignant ou un parent', () => {
  assert.ok(COLLS.includes('carnet'));
  assert.equal(readable(moi, 'carnet', 'k1', partie), true);
  for (const c of [{ valid: true, staff: true, bureau: true, key: 'b' }, { valid: true, staff: true, key: 'prof' }, { valid: true, mod: true, key: 'a' }, { valid: true, key: 'p', kids: ['e1'] }, { valid: true, key: 'e2', kids: [] }])
    assert.equal(readable(c, 'carnet', 'k1', partie), false, c.key);
});

test('carnet : écrit par son auteur seul, seulement les champs connus', () => {
  const club = { items: new Map() };
  const r = checkOp(club, moi, { coll: 'carnet', id: 'k1', op: 'put', data: { ...partie, role: 'bureau', x: 'a'.repeat(900) } });
  const d = (r && r.after) || r;
  assert.equal(d.role, undefined);
  assert.equal(d.x.length, 500);
  assert.deepEqual(d.contre, ['e3', '~Paul']);
  assert.deepEqual([d.re, d.dif, d.int, d.jeu, d.sa], [3, 2, 4, 2, ['e2', 'e3']]);
  const bureau = { valid: true, staff: true, bureau: true, key: 'b' };
  assert.throws(() => checkOp(club, bureau, { coll: 'carnet', id: 'k2', op: 'put', data: partie }), /non autorisée/, 'pas au nom d’un autre');
  club.items.set('carnet/k1', { coll: 'carnet', id: 'k1', data: partie });
  assert.throws(() => checkOp(club, bureau, { coll: 'carnet', id: 'k1', op: 'del' }), /non autorisée/);
  for (const faux of [{ d: 'hier' }, { d: '2199-01-01' }, { re: 9 }, { dif: 5 }, { int: -1 }, { jeu: 3 }, { g: 4 }, { sc: '<b>' }])
    assert.throws(() => checkOp(club, moi, { coll: 'carnet', id: 'k3', op: 'put', data: { ...partie, ...faux } }), /partie/, JSON.stringify(faux));
});
