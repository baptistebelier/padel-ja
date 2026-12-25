/* « Est-ce toi ? » : le téléphone et l'e-mail d'une fiche sans compte, toujours masqués. */
const test = require('node:test'), assert = require('node:assert');
const { createCoordonnees, masquerTel, masquerMail } = require('../lib/coordonnees');

test('coordonnées masquées : assez pour se reconnaître, pas assez pour joindre un homonyme', () => {
  assert.equal(masquerTel('06 12 34 56 78'), '•• •• •• 56 78');
  assert.equal(masquerTel('+33612345678'), '•• •• •• 56 78');
  assert.equal(masquerTel('12'), '');
  assert.equal(masquerMail('Camille.Roux@exemple.invalid'), 'ca•••@exemple.invalid');
  assert.equal(masquerMail('cam@exemple.invalid'), 'c•••@exemple.invalid');
  assert.equal(masquerMail('illisible'), '');
});

test('coordonnées : prises au club ou au tournoi, jamais celles d’un enfant', async () => {
  const ram = {
    spaces: async () => [{ id: 's1', name: 'Club des Pins', club_id: 'c1' }, { id: 's2', name: 'Autre', club_id: 'c2' }],
    memberItems: async id => (id === 's1' ? [{ key: 'm1', data: { _ja: 'j1', ct: { mail: 'hugo.blanc@exemple.invalid' } } }, { key: 'm2', data: { _ja: 'j2', parent: 'm1', ct: { mail: 'parent@exemple.invalid' } } }] : []),
    itemsOf: async id => (id === 's1' ? [{ id: 'e1', data: { _ja: 'j3', tel: '0612345678' } }, { id: 'e2', data: { _ja: 'j4', tel: '0612345678', parents: [{ n: 'Léa' }] } }] : [])
  };
  const lire = createCoordonnees({ ram, joueurs: { contact: async (o, pl) => (o === 'ja1' && pl.id === 'j5' ? { tel: '0600001122', ou: 'Inscrit à P100' } : null) } });
  const moi = { email: 'Hugo.Blanc@exemple.invalid' }, f = (id, plus) => ({ id, club_id: 'c1', created_by: 'ramclub', ...plus });
  assert.deepEqual(await lire(f('j1'), moi), { tel: '', mail: 'hugo.blanc@exemple.invalid', aMoi: true, ou: 'Adhérent de Club des Pins' });
  assert.equal((await lire(f('j1'), { email: 'x@exemple.invalid' })).mail, 'hu•••@exemple.invalid');
  assert.deepEqual(await lire(f('j2'), moi), { tel: '', mail: '', aMoi: false, ou: 'Adhérent de Club des Pins' });
  assert.equal((await lire(f('j3'), moi)).tel, '•• •• •• 56 78');
  assert.equal((await lire(f('j4'), moi)).tel, '');
  assert.deepEqual(await lire(f('j5', { club_id: null, created_by: 'ja1' }), moi), { tel: '•• •• •• 11 22', mail: '', aMoi: false, ou: 'Inscrit à P100' });
});

test('coordonnées : celles que le juge-arbitre a notées dans son tournoi', async () => {
  const T = { tournament: { name: 'P100 des Pins', dateStart: '2026-12-12' }, matches: [], prive: { tel: { p1: ['0612345678', ''] }, mail: { p1: ['', 'lea.martin@exemple.invalid'] } },
    pairs: [{ id: 'p1', p1: { last: 'BLANC', first: 'Hugo' }, p2: { last: 'MARTIN', first: 'Léa', playerId: 'j9' } }] };
  const store = { listTournaments: async o => (o === 'ja1' ? [{ id: 't1', updated_at: 1 }] : []), getTournament: async () => ({ state: T }) };
  const joueurs = require('../lib/joueurs').createJoueurs({ store, Engine: { isFictif: () => false }, enMemoire: () => null, clubNom: () => '' });
  const lire = createCoordonnees({ ram: { spaces: async () => [] }, joueurs }), moi = { email: 'x@exemple.invalid' };
  const hugo = await lire({ id: 'j1', last: 'BLANC', first: 'Hugo', licence: '', created_by: 'ja1' }, moi);
  assert.deepEqual([hugo.tel, hugo.mail, hugo.ou], ['•• •• •• 56 78', '', 'Inscrit à P100 des Pins']);
  assert.equal((await lire({ id: 'j9', last: 'MARTIN', first: 'Léa', licence: '', created_by: 'ja1' }, moi)).mail, 'le•••@exemple.invalid');
  // même nom, mais le juge-arbitre a relié sa joueuse à une autre fiche
  assert.equal((await lire({ id: 'j10', last: 'MARTIN', first: 'Léa', licence: '', created_by: 'ja1' }, moi)).mail, '');
});
