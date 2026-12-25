/* Le programme d'un stage (club/socle/programme.js) : les calculs, sans navigateur. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const fenetre = {};
new Function('window', 'document', fs.readFileSync(path.join(__dirname, '../club/socle/programme.js'), 'utf8'))(fenetre, { addEventListener() {} });
const { deplacer, decaler, propre, etapes, resume } = fenetre.Programme;
const e = (h, f, t) => ({ h, f, t, x: '', p: 'balle' });
const court = l => l.map(x => `${x.t} ${x.h}-${x.f}`);
const clair = x => JSON.parse(JSON.stringify(x));

test('programme : une étape déplacée garde sa durée, l’heure de début et les pauses restent', () => {
  const l = [e('10 h', '10 h 20', 'A'), e('10 h 20', '11 h', 'B'), e('11 h 15', '12 h', 'C')];
  assert.deepEqual(court(deplacer(l, 0, 1)), ['B 10 h-10 h 40', 'A 10 h 40-11 h', 'C 11 h 15-12 h']);
  assert.deepEqual(court(deplacer(l, 2, 0)), ['C 10 h-10 h 45', 'A 10 h 45-11 h 05', 'B 11 h 20-12 h']);
  assert.deepEqual(court(l), ['A 10 h-10 h 20', 'B 10 h 20-11 h', 'C 11 h 15-12 h'], 'l’original est intact');
});

test('programme : les dates du stage changent, le programme suit jour pour jour (changement d’heure compris)', () => {
  const p = { '2027-03-27': [e('9 h', '10 h', 'A')], '2027-03-28': [e('9 h', '10 h', 'B')] };
  assert.deepEqual(Object.keys(decaler(p, '2027-03-27', '2027-04-30')), ['2027-04-30', '2027-05-01']);
  assert.deepEqual(clair(decaler(p, '', '2027-04-30')), p);
});

test('programme : seules les étapes lisibles sont gardées, rangées par heure', () => {
  const p = { '2027-02-15': [e('11 h', '12 h', 'B'), e('9 h 05', '10 h', 'A'), { h: 'x', t: 'non' }, null, e('8 h', '9 h', '')], '2027-02-16': [], '2027-02-17': 'non' };
  assert.deepEqual(court(etapes(p, '2027-02-15')), ['A 9 h 05-10 h', 'B 11 h-12 h']);
  assert.deepEqual(Object.keys(propre(p)), ['2027-02-15']);
  assert.equal(resume(p, ['2027-02-15', '2027-02-16', '2027-02-17']), '2 étapes, 2 jours à remplir');
});
