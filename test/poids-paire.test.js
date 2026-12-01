'use strict';
/* poids d'une paire : NC seulement si un joueur n'a pas de classement, jamais pour deux joueurs mal classés (01/12/2026) */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');

test('poids affiché : somme des classements, NC seulement sans classement', () => {
  const p = (a, b) => ({ p1: { rank: a }, p2: { rank: b } });
  assert.equal(E.weightLabel(p('62000', '48000')), '110000');
  assert.equal(E.weightLabel(p('120', '')), 'NC');
  assert.equal(E.weightLabel(p('', '')), 'NC');
  /* une paire classée, même très bas, passe devant une paire avec un NC */
  assert.ok(E.weightOf(p('90000', '90000')) < E.weightOf(p('100', '')));
});
