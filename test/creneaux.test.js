/* Créneaux hors cours de /Dojo (administratif, réunion pédagogique…) : calcul d'un jour et nettoyage côté serveur */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../club/regles.js');
const Formules = require('../lib/formules.js');

test('créneaux : un jour, chaque semaine jusqu’à une date, sauf un jour retiré', () => {
  const l = [
    { id: 'a', type: 'adm', d: '2026-12-01', du: '09:00', au: '10:30' },
    { id: 'b', type: 'reu', d: '2026-12-02', du: '12:00', au: '13:00', rep: 'semaine', jusqua: '2026-12-23', sauf: ['2026-12-16'] }
  ];
  assert.deepEqual(R.creneauxDu(l, '2026-12-01').map(x => [x.c.id, x.du, x.au]), [['a', 540, 630]]);
  assert.equal(R.creneauxDu(l, '2026-12-08').length, 0, 'le créneau unique ne revient pas');
  assert.deepEqual(R.creneauxDu(l, '2026-12-09').map(x => x.c.id), ['b'], 'la série revient le même jour de la semaine');
  assert.equal(R.creneauxDu(l, '2026-12-16').length, 0, 'jour retiré de la série');
  assert.equal(R.creneauxDu(l, '2026-12-30').length, 0, 'après la fin de la série');
  assert.equal(R.creneauxDu(l, '2026-11-25').length, 0, 'avant le début de la série');
});

test('créneaux : le serveur garde les bons, écarte les faux, et renvoie toujours les listes', async () => {
  let gardé = null;
  const store = { getCoachSetting: async () => gardé, saveCoachSetting: async (u, k, v) => (gardé = v), getAccount: async () => null };
  const r = await Formules.save(store, 'u1', {
    typesCreneau: [{ id: 'adm', nom: 'Administratif', coul: '#6f8fb8' }, { nom: 'Sans couleur', coul: 'rouge' }],
    creneaux: [
      { id: 'ok', type: 'adm', titre: 'Compta', d: '2026-12-01', du: '09:00', au: '10:00', rep: 'semaine', jusqua: '2026-11-01' },
      { id: 'ko', type: 'adm', d: '2026-12-01', du: '11:00', au: '10:00' },
      { id: 'ko2', type: 'adm', d: 'demain', du: '09:00', au: '10:00' }
    ]
  });
  assert.equal(r.typesCreneau[0].coul, '#6F8FB8');
  assert.equal(r.typesCreneau[1].coul, '#8A9099', 'couleur invalide remplacée');
  assert.deepEqual(r.creneaux.map(c => c.id), ['ok']);
  assert.equal(r.creneaux[0].rep, 'semaine');
  assert.equal(r.creneaux[0].jusqua, undefined, 'fin de série avant le début : ignorée');
  const vide = await Formules.save(store, 'u1', {});
  assert.deepEqual([vide.typesCreneau, vide.creneaux], [[], []], 'listes vides renvoyées, pour remplacer celles de l’appli');
});
