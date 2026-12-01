/* Rétroplanning /Dojo : collection « retro » (lib/ramclub.js). Tenu par l'équipe pédagogique ; l'élève (ou son parent)
   le lit une fois proposé et n'y écrit que sa réponse à la version en cours. Pure logique : aucun réseau ni base. */
const test = require('node:test');
const assert = require('node:assert/strict');
const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
const { readable, checkOp, COLLS } = require('../lib/ramclub');
if (saved.url) process.env.SUPABASE_URL = saved.url;
if (saved.key) process.env.SUPABASE_SERVICE_KEY = saved.key;

const coach = { valid: true, staff: true, key: 'sarah' }, eleve = { valid: true, key: 'e1', kids: [] }, parent = { valid: true, key: 'p1', kids: ['e1'] }, autre = { valid: true, key: 'e2', kids: [] };
const plan = etat => ({ to: 'e1', by: 'sarah', coach: 'sarah', titre: 'Saison 2027', debut: '2027-01-04', fin: '2027-06-27', etat, v: 2, mesos: [], objectifs: [], tournois: [] });
const rep = (by, etat, v = 2, txt = '') => ({ coll: 'retro', id: 'r1', op: 'patch', patch: [{ t: 'set', p: ['rep'], v: { etat, v, by, txt } }] });

test('rétroplanning : lu par l’équipe, par l’élève et son parent une fois proposé, jamais en brouillon', () => {
  assert.ok(COLLS.includes('retro'));
  assert.equal(readable(coach, 'retro', 'r1', plan('brouillon')), true);
  assert.equal(readable(eleve, 'retro', 'r1', plan('brouillon')), false, 'le brouillon reste à l’enseignant');
  assert.equal(readable(eleve, 'retro', 'r1', plan('propose')), true);
  assert.equal(readable(parent, 'retro', 'r1', plan('propose')), true);
  assert.equal(readable(autre, 'retro', 'r1', plan('propose')), false, 'pas un autre élève');
});

test('rétroplanning : l’élève accepte ou demande une modification de la version en cours, rien d’autre', () => {
  const club = { items: new Map() };
  assert.ok(checkOp(club, coach, { coll: 'retro', id: 'r1', op: 'put', data: plan('propose') }));
  assert.throws(() => checkOp(club, eleve, { coll: 'retro', id: 'r9', op: 'put', data: plan('propose') }), /non autorisée/);
  club.items.set('retro/r1', { data: plan('propose') });
  const ok = checkOp(club, eleve, rep('e1', 'ok'));
  assert.equal(ok.etat, 'accepte'); assert.equal(ok.rep.v, 2); assert.equal(ok.titre, 'Saison 2027');
  const modif = checkOp(club, parent, rep('e1', 'modif', 2, 'Ajouter le tournoi de Lyon'));
  assert.equal(modif.etat, 'modif'); assert.equal(modif.rep.txt, 'Ajouter le tournoi de Lyon');
  assert.throws(() => checkOp(club, eleve, rep('e1', 'modif')), /changer/, 'une demande de modification dit quoi changer');
  assert.throws(() => checkOp(club, eleve, rep('e1', 'ok', 1)), /non autorisée/, 'une ancienne version ne se valide plus');
  assert.throws(() => checkOp(club, autre, rep('e2', 'ok')), /non autorisée/);
  assert.throws(() => checkOp(club, eleve, { coll: 'retro', id: 'r1', op: 'patch', patch: [{ t: 'set', p: ['titre'], v: 'x' }] }), /non autorisée/);
  assert.throws(() => checkOp(club, eleve, { coll: 'retro', id: 'r1', op: 'patch', patch: [{ t: 'set', p: ['etat'], v: 'accepte' }] }), /non autorisée/);
  assert.throws(() => checkOp(club, eleve, { coll: 'retro', id: 'r1', op: 'del' }), /non autorisée/);
  club.items.set('retro/r1', { data: plan('accepte') });
  assert.throws(() => checkOp(club, eleve, rep('e1', 'modif', 2, 'trop tard')), /non autorisée/, 'seulement quand il est proposé');
});
