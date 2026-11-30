/* Tableau façon Trello de /Dojo : collection « tache » (lib/ramclub.js). Le tableau du club est lu et écrit par toute l'équipe
   pédagogique ; le tableau perso, par son auteur seul ; jamais par un adhérent. Pure logique : aucun réseau ni base. */
const test = require('node:test');
const assert = require('node:assert/strict');
const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
const { readable, checkOp, COLLS } = require('../lib/ramclub');
if (saved.url) process.env.SUPABASE_URL = saved.url;
if (saved.key) process.env.SUPABASE_SERVICE_KEY = saved.key;

test('tableau /Dojo : tableau du club partagé par l’équipe, tableau perso à son auteur, rien pour les adhérents', () => {
  assert.ok(COLLS.includes('tache'));
  const sarah = { valid: true, staff: true, key: 'sarah' }, paul = { valid: true, staff: true, key: 'paul' }, eleve = { valid: true, key: 'e1', kids: [] };
  const carteClub = { k: 'carte', tab: 'club', by: 'sarah', col: 'tcc-afaire', titre: 'Relancer les cotisations' };
  const cartePerso = { k: 'carte', tab: 'perso', by: 'sarah', col: 'tcpsarah-afaire', titre: 'Appeler mon comptable' };
  assert.equal(readable(sarah, 'tache', 't1', carteClub), true);
  assert.equal(readable(paul, 'tache', 't1', carteClub), true, 'un autre enseignant voit le tableau du club');
  assert.equal(readable(eleve, 'tache', 't1', carteClub), false, 'jamais un adhérent');
  assert.equal(readable(sarah, 'tache', 't2', cartePerso), true, 'son auteur voit son tableau perso');
  assert.equal(readable(paul, 'tache', 't2', cartePerso), false, 'pas les autres enseignants');
  const club = { items: new Map() };
  assert.ok(checkOp(club, sarah, { coll: 'tache', id: 't1', op: 'put', data: carteClub }));
  club.items.set('tache/t1', { data: carteClub });
  assert.ok(checkOp(club, paul, { coll: 'tache', id: 't1', op: 'patch', patch: [{ t: 'set', p: ['col'], v: 'tcc-fait' }] }), 'un collègue déplace une carte du club');
  assert.throws(() => checkOp(club, eleve, { coll: 'tache', id: 't3', op: 'put', data: carteClub }), /non autorisée/);
  assert.throws(() => checkOp(club, paul, { coll: 'tache', id: 't2', op: 'put', data: cartePerso }), /non autorisée/, 'personne n’écrit dans le tableau perso d’un autre');
  club.items.set('tache/t2', { data: cartePerso });
  assert.throws(() => checkOp(club, paul, { coll: 'tache', id: 't2', op: 'patch', patch: [{ t: 'set', p: ['titre'], v: 'x' }] }), /non autorisée/);
});
