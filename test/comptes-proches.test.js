'use strict';
/* /Dojo : comptes /RAM proposés pour relier une fiche élève (lib/comptes-proches.js) */
const test = require('node:test');
const assert = require('node:assert');
const { createComptesProches } = require('../lib/comptes-proches.js');

const users = {
  coach: { id: 'coach', name: 'Coach', email: 'coach@ex.test' },
  adh: { id: 'adh', name: 'Adhérent', email: 'adh@ex.test' },
  resa: { id: 'resa', name: 'Zoé Résa', email: 'zoe@ex.test', avatar: 'data:image/png;base64,AAAA' },
  pista: { id: 'pista', name: 'Paul Pista', email: 'paul@ex.test', avatar: 'javascript:alert(1)' },
  loin: { id: 'loin', name: 'Inconnu', email: 'loin@ex.test' },
  invite: { id: 'invite', guest: true, email: 'inv@ex.test' }
};
const store = {
  getUserByEmail: async m => Object.values(users).find(u => u.email === m) || null,
  getUser: async id => users[id] || null,
  playersWithAccountOfClub: async cid => (cid === 'pclub' ? [{ id: 'p1', user_id: 'pista' }, { id: 'p2', user_id: 'adh' }] : [])
};
const ram = role => ({
  myClubs: async uid => (uid === 'coach' ? [{ id: 'c1', role }] : []),
  spaces: async () => [{ id: 'c1', club_id: 'pclub' }],
  audience: async () => ({ user: { kc: 'coach', ka: 'adh' } }),
  itemsOf: async () => [{ id: 'e1', data: { mail: 'ZOE@ex.test' } }, { id: 'e2', data: { mail: 'inv@ex.test' } }, { id: 'e3', data: {} }]
});

test('comptes proches : élèves qui ont réservé et joueurs /Pista du club, jamais les adhérents ni les inconnus', async () => {
  const { comptes } = await createComptesProches({ store, ram: ram('coach') }).proches('coach');
  assert.deepStrictEqual(comptes.map(c => c.u), ['pista', 'resa']);
  assert.strictEqual(comptes.find(c => c.u === 'resa').photo, 'data:image/png;base64,AAAA');
  assert.strictEqual(comptes.find(c => c.u === 'pista').photo, '', 'photo douteuse écartée');
  assert.strictEqual(comptes.find(c => c.u === 'pista').src, 'pista');
});

test('comptes proches : rien pour qui n’enseigne dans aucun club', async () => {
  const P = createComptesProches({ store, ram: ram('member') });
  assert.deepStrictEqual((await P.proches('coach')).comptes, []);
  assert.ok((await P.parMail('coach', 'loin@ex.test')).refus);
});

test('compte par adresse exacte : trouvé, absent, invité écarté, recherches limitées', async () => {
  const P = createComptesProches({ store, ram: ram('coach') });
  assert.strictEqual((await P.parMail('coach', ' LOIN@ex.test ')).compte.u, 'loin');
  assert.strictEqual((await P.parMail('coach', 'personne@ex.test')).compte, null);
  assert.strictEqual((await P.parMail('coach', 'inv@ex.test')).compte, null);
  assert.ok((await P.parMail('coach', 'pas-une-adresse')).refus);
  for (let i = 0; i < 30; i++) await P.parMail('coach', 'loin@ex.test');
  assert.match((await P.parMail('coach', 'loin@ex.test')).refus, /Trop de recherches/);
});
