/* Autocollants Kō de /Buvette : chaque nom a son image, légère et transparente ; aucune image oubliée */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('autocollants Kō : cent onze noms, autant d’images WebP légères', () => {
  global.window = { BV: { esc: s => String(s), A: {}, D: { prefs: () => ({}) }, M: {}, P: () => '' } };
  global.document = { addEventListener() {} };
  require('../club/buvette/autocollants.js');
  const { AUTOCOLLANTS: l, dessinKo } = global.window.BV, dir = path.join(__dirname, '../club/buvette/ko');
  delete global.window;
  delete global.document;
  assert.equal(l.length, 111);
  assert.deepEqual(fs.readdirSync(dir).sort(), l.map(k => k + '.webp').sort());
  for (const k of l) {
    const b = fs.readFileSync(path.join(dir, k + '.webp'));
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', k);
    assert.ok(b.length < 80000, k + ' : trop lourd');
    assert.match(dessinKo(k), /alt="Autocollant : .+"/);
  }
  assert.equal(dessinKo('inconnu'), '', 'un nom inconnu ne casse rien');
});
