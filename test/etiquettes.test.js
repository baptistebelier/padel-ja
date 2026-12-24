/* Étiquettes des adhérents /Buvette : données par le bureau seul (lib/ramclub.js). Pure logique : aucun réseau ni base. */
const test = require('node:test');
const assert = require('node:assert/strict');
const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
const { checkOp } = require('../lib/ramclub');
if (saved.url) process.env.SUPABASE_URL = saved.url;
if (saved.key) process.env.SUPABASE_SERVICE_KEY = saved.key;

const bureau = { valid: true, staff: true, bureau: true, key: 'marc', kids: [] }, coach = { valid: true, staff: true, key: 'sarah', kids: [] }, elle = { valid: true, key: 'zoe', kids: [] };
const club = tags => ({ items: new Map([['member/zoe', { coll: 'member', id: 'zoe', data: { n: 'Zoé Perrin', valid: '2027', ...(tags ? { tags } : {}) } }], ['conf/main', { coll: 'conf', id: 'main', data: { name: 'Tennis Club des Pins' } }]]) });
const poser = (v, p = ['tags']) => ({ coll: 'member', id: 'zoe', op: 'patch', patch: [{ t: 'set', p, v }] });

test('étiquettes : le bureau les donne, huit au plus et sans doublon, et les retire', () => {
  assert.deepEqual(checkOp(club(), bureau, poser(['t1', 't1', 't2'])).tags, ['t1', 't2']);
  assert.equal(checkOp(club(), bureau, poser(Array.from({ length: 20 }, (x, i) => 't' + i))).tags.length, 8);
  assert.equal('tags' in checkOp(club(['t1']), bureau, poser([])), false);
});

test('étiquettes : un adhérent ne s’en donne pas, n’en perd pas en changeant sa fiche ; un enseignant non plus', () => {
  assert.equal('tags' in checkOp(club(), elle, poser(['t1'])), false);
  assert.deepEqual(checkOp(club(['t1']), elle, poser('Zoé P.', ['n'])).tags, ['t1']);
  assert.deepEqual(checkOp(club(['t1']), elle, { coll: 'member', id: 'zoe', op: 'put', data: { n: 'Zoé', valid: '2027' } }).tags, ['t1']);
  assert.throws(() => checkOp(club(), coach, poser(['t1'])), /niveau/);
});

test('étiquettes : la liste du club n’est tenue que par le bureau', () => {
  const op = { coll: 'conf', id: 'main', op: 'patch', patch: [{ t: 'set', p: ['tags'], v: [{ id: 't1', nom: 'Bénévole', coul: 'vert', picto: 'coeur' }] }] };
  assert.equal(checkOp(club(), bureau, op).tags.length, 1);
  assert.throws(() => checkOp(club(), elle, op), /non autorisée/);
  assert.throws(() => checkOp(club(), coach, op), /non autorisée/);
});
