/* Discussions : « … est en train d'écrire » relayé en direct aux bonnes personnes (jamais enregistré),
   et coches de lecture (heure du dernier message lu par tous les autres membres d'un groupe) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ram-discussions-'));
const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
const { createRamClub } = require('../lib/ramclub');
const ram = createRamClub(DIR);
if (saved.url) process.env.SUPABASE_URL = saved.url;
if (saved.key) process.env.SUPABASE_SERVICE_KEY = saved.key;
const item = (s, coll, id) => (s.items.find(i => i.coll === coll && i.id === id) || {}).data;

test('discussions : en train d’écrire, lu par tous', async () => {
  const club = await ram.create({ id: 'B', name: 'Hugo Martin' }, { name: 'TC Bulles', short: 'TCB' });
  const keys = { B: (await ram.myClubs('B'))[0].key };
  for (const [id, name] of [['A', 'Inès Faure'], ['C', 'Paul Girard']]) {
    const j = await ram.join({ id, name }, club.code);
    keys[id] = j.key;
    const season = item(await ram.sync('B', club.id, 0), 'conf', 'main').season;
    await ram.ops('B', club.id, [{ coll: 'member', id: j.key, op: 'patch', patch: [{ p: ['valid'], t: 'set', v: season }, { p: ['req'], t: 'unset' }] }]);
  }
  await ram.ops('B', club.id, [
    { coll: 'chan', id: 'general', op: 'put', data: { g: 'club', name: 'Général' } },
    { coll: 'group', id: 'g1', op: 'put', data: { type: 'train', name: 'Ados', mem: [keys.A] } },
    { coll: 'chan', id: 'g1', op: 'put', data: { g: 'train', name: 'Ados' } }
  ]);

  // signal « en train d'écrire »
  const got = { A: [], B: [], C: [] };
  for (const u of ['A', 'B', 'C']) await ram.listenTyping(u, club.id, t => got[u].push(t));
  assert.equal(await ram.typing('A', club.id, 'c:general'), true);
  assert.deepEqual(got.A, [], 'jamais à soi-même');
  assert.deepEqual(got.C, [{ ref: 'c:general', key: keys.A }]);
  await ram.typing('A', club.id, 'c:g1');
  assert.equal(got.C.length, 1, 'groupe d’entraînement : pas aux non-membres');
  assert.equal(got.B.length, 2, 'le bureau voit tous les groupes');
  assert.equal(await ram.typing('A', club.id, 'n’importe quoi'), false);
  assert.equal(item(await ram.sync('B', club.id, 0), 'typing', 'x'), undefined, 'rien n’est enregistré');

  // coches : lu par tous les autres
  await ram.ops('A', club.id, [{ coll: 'prefs', id: keys.A, op: 'put', data: { read: { general: 2000 } } }]);
  await ram.ops('C', club.id, [{ coll: 'prefs', id: keys.C, op: 'put', data: { read: { general: 1500 } } }]);
  const r = (await ram.sync('B', club.id, 0)).reads;
  assert.equal(r.general, 1500, 'le plus en retard des autres');
  assert.equal((await ram.sync('B', club.id, 0)).recv.general, 1500, 'lu vaut reçu');
  assert.equal((await ram.sync('A', club.id, 0)).reads.g1, undefined, 'seul membre du groupe : personne d’autre à attendre');

  // infos d'un message : lu par qui et quand, distribué à qui et quand (seulement pour son auteur)
  await ram.ops('A', club.id, [{ coll: 'msg', id: 'mA', op: 'put', data: { ref: 'c:general', by: keys.A, x: 'Salut', at: 3000 } }]);
  await ram.ops('C', club.id, [{ coll: 'prefs', id: keys.C, op: 'put', data: { dl: { general: [[3000, 5000]] }, rdl: { general: [[2500, 4000], [3000, 6000]] } } }]);
  await ram.ops('B', club.id, [{ coll: 'prefs', id: keys.B, op: 'put', data: { dl: { general: [[3000, 4500]] } } }]);
  const info = await ram.msgInfo('A', club.id, 'mA');
  assert.deepEqual(info.read, [{ key: keys.C, at: 6000 }], 'lu par Paul à 6000');
  assert.deepEqual(info.delivered, [{ key: keys.B, at: 4500 }], 'distribué à Hugo, pas encore lu');
  assert.equal((await ram.sync('A', club.id, 0)).recv.general, 3000, 'reçu par tous');
  await assert.rejects(ram.msgInfo('C', club.id, 'mA'), /auteur/);
  // lu sans que l'heure ait été notée : jamais « pas encore reçu »
  await ram.ops('B', club.id, [{ coll: 'prefs', id: keys.B, op: 'put', data: { read: { general: 3000 } } }]);
  assert.deepEqual((await ram.msgInfo('A', club.id, 'mA')).read.find(x => x.key === keys.B), { key: keys.B, at: null });
});

test('réglages d’une discussion : la règle et le choix à la main sont respectés par le serveur', async () => {
  const club = await ram.create({ id: 'B2', name: 'Hugo Martin' }, { name: 'TC Réglages', short: 'TCR' });
  const keys = { B2: (await ram.myClubs('B2')).find(c => c.id === club.id).key };
  await ram.ops('B2', club.id, [{ coll: 'conf', id: 'main', op: 'put', data: { season: '2026' } }]);
  for (const [id, name] of [['A2', 'Inès Faure'], ['C2', 'Paul Girard']]) {
    await ram.join({ id, name }, club.code);
    const k = (await ram.myClubs(id)).find(c => c.id === club.id).key;
    keys[id] = k;
    await ram.ops('B2', club.id, [{ coll: 'member', id: k, op: 'put', data: { n: name, valid: '2026' } }]);
  }
  await ram.ops('B2', club.id, [
    { coll: 'chan', id: 'prive', op: 'put', data: { g: 'club', name: 'Privé', acces: 'invite', plus: [keys.A2] } },
    { coll: 'msg', id: 'm1', op: 'put', data: { ref: 'c:prive', by: keys.B2, x: 'Secret', at: 1000 } },
    { coll: 'chan', id: 'libre', op: 'put', data: { g: 'club', name: 'Libre' } }
  ]);
  const a = await ram.sync('A2', club.id, 0), c0 = await ram.sync('C2', club.id, 0);
  assert.ok(item(a, 'chan', 'prive') && item(a, 'msg', 'm1'), 'invitée : elle la voit');
  assert.ok(!item(c0, 'chan', 'prive') && !item(c0, 'msg', 'm1'), 'pas invité : ni la discussion ni ses messages');
  assert.ok(item(c0, 'chan', 'libre'), 'une discussion sans réglage reste ouverte');
  const refus = await ram.ops('C2', club.id, [{ coll: 'msg', id: 'm2', op: 'put', data: { ref: 'c:prive', by: keys.C2, x: 'Coucou', at: 1100 } }]);
  assert.equal(refus.rejected.length, 1, 'il ne peut pas y écrire');
  // retirée à la main : la discussion quitte son appareil ; lui, ajouté : il reçoit aussi les messages déjà écrits
  await ram.ops('B2', club.id, [{ coll: 'chan', id: 'prive', op: 'put', data: { g: 'club', name: 'Privé', acces: 'invite', plus: [keys.C2], moins: [keys.A2] } }]);
  const a2 = await ram.sync('A2', club.id, a.rev), c1 = await ram.sync('C2', club.id, c0.rev);
  assert.ok(a2.items.some(i => i.coll === 'chan' && i.id === 'prive' && i.del), 'effacée chez elle');
  assert.ok(item(c1, 'chan', 'prive') && item(c1, 'msg', 'm1'), 'il reçoit la discussion et ses messages');
});

test('discussion d’un groupe, sans réglage : réservée à ses membres, à leurs parents et à l’équipe', async () => {
  const club = await ram.create({ id: 'B3', name: 'Hugo Martin' }, { name: 'TC Groupes', short: 'TCG' });
  const keys = { B3: (await ram.myClubs('B3')).find(c => c.id === club.id).key };
  await ram.ops('B3', club.id, [{ coll: 'conf', id: 'main', op: 'put', data: { season: '2026' } }]);
  for (const [id, name] of [['A3', 'Inès Faure'], ['C3', 'Paul Girard']]) {
    await ram.join({ id, name }, club.code);
    keys[id] = (await ram.myClubs(id)).find(c => c.id === club.id).key;
    await ram.ops('B3', club.id, [{ coll: 'member', id: keys[id], op: 'put', data: { n: name, valid: '2026' } }]);
  }
  await ram.ops('B3', club.id, [
    { coll: 'group', id: 'g3', op: 'put', data: { type: 'train', name: 'Jeunes', mem: [keys.A3], day: 1, h: '18 h' } },
    { coll: 'chan', id: 'g3', op: 'put', data: { g: 'train', name: 'Jeunes' } },
    { coll: 'msg', id: 'mg', op: 'put', data: { ref: 'c:g3', by: keys.A3, x: 'Salut', at: 1000 } },
    { coll: 'chan', id: 'libre3', op: 'put', data: { g: 'club', name: 'Libre' } }
  ]);
  const a = await ram.sync('A3', club.id, 0), c = await ram.sync('C3', club.id, 0), b = await ram.sync('B3', club.id, 0);
  assert.ok(item(a, 'chan', 'g3') && item(a, 'msg', 'mg'), 'membre');
  assert.ok(item(b, 'chan', 'g3') && item(b, 'msg', 'mg'), 'bureau');
  assert.ok(!item(c, 'chan', 'g3') && !item(c, 'msg', 'mg'), 'les autres adhérents : ni la discussion ni ses messages');
  assert.ok(item(c, 'group', 'g3'), 'le groupe reste connu : ses cours restent à l’agenda');
  assert.ok(item(c, 'chan', 'libre3'), 'une discussion sans groupe reste ouverte');
  // « tous les adhérents » choisi à la main : ouverte
  await ram.ops('B3', club.id, [{ coll: 'chan', id: 'g3', op: 'put', data: { g: 'train', name: 'Jeunes', acces: 'tous' } }]);
  assert.ok(item(await ram.sync('C3', club.id, 0), 'chan', 'g3'));
});

