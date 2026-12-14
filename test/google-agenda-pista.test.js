/* /Pista dans Google Agenda : ses tournois et animations dans un agenda à part, un événement par jour, aux heures réglées */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { createGoogleAgenda } = require('../lib/google-agenda');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const COMPTE = { client_email: 'ram@projet.iam.gserviceaccount.com', private_key: privateKey };
const CAL_PISTA = 'tournois@group.calendar.google.com', CAL_DOJO = 'cours@group.calendar.google.com', MAINTENANT = Date.parse('2026-11-02T12:00:00Z');

function monde(tournois) {
  const ev = new Map(), reglages = {}, taches = { handlers: {}, file: [] };
  const fetchFn = async (url, o) => {
    if (url.includes('oauth2')) return { ok: true, json: async () => ({ access_token: 'jeton', expires_in: 3600 }) };
    const id = decodeURIComponent(url.split('/events')[1].slice(1)), b = o.body && JSON.parse(o.body);
    if (o.method === 'POST') { if (ev.has(b.id)) return { status: 409 }; ev.set(b.id, b); return { status: 200 }; }
    if (o.method === 'PUT') { if (!ev.has(id)) return { status: 404 }; ev.set(id, b); return { status: 200 }; }
    if (!ev.has(id)) return { status: 404 };
    ev.delete(id);
    return { status: 204 };
  };
  const store = {
    getSetting: async k => reglages[k] || null, saveSetting: async (k, v) => { reglages[k] = v; },
    listTournaments: async () => tournois(), saveTournament: async t => t, getTournament: async id => ({ id, owner: 'u1' }), deleteTournament: async () => {}
  };
  const file = { on: (k, fn) => { taches.handlers[k] = fn; }, enqueue: async (k, p, o) => { taches.file.push({ k, p, o }); } };
  const gag = createGoogleAgenda({ ram: { onOps: () => {} }, store, coachTables: { pourAgenda: async () => ({ seances: [] }) }, taches: file, compte: COMPTE, fetchFn, now: () => MAINTENANT });
  return { gag, ev, store, taches };
}
const T = o => Object.assign({ id: 't1', name: 'Open d’hiver', category: 'P250', club: 'Padel Club', dateStart: '2026-11-07', dateEnd: '2026-11-08', startTime: '09:00', endTime: '19:00' }, o);

test('Pista : un événement par jour du tournoi, de l’heure de début à l’heure de fin réglées', async () => {
  let l = [T(), T({ id: 't2', name: 'Americano', kind: 'animation', dateStart: '2026-11-10', dateEnd: '', startTime: '18:30', endTime: '' }), T({ id: 't3', closed: true }), T({ id: 't4', example: true })];
  const m = monde(() => l);
  await m.gag.pista.relier('u1', CAL_PISTA);
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 3, modifies: 0, retires: 0 }, '2 jours de tournoi + 1 animation ; clôturé et exemple ignorés');
  const jours = [...m.ev.values()].filter(b => b.summary.startsWith('Open')).map(b => [b.start.dateTime, b.end.dateTime]).sort();
  assert.deepEqual(jours, [['2026-11-07T08:00:00.000Z', '2026-11-07T18:00:00.000Z'], ['2026-11-08T08:00:00.000Z', '2026-11-08T18:00:00.000Z']]);
  const ani = [...m.ev.values()].find(b => b.summary.startsWith('Americano'));
  assert.equal(ani.end.dateTime, '2026-11-10T20:30:00.000Z', 'animation sans heure de fin : 3 h');
  l = [T({ endTime: '17:00' })];
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 0, modifies: 2, retires: 1 }, 'heure de fin changée, animation supprimée');
});

test('Pista : un tournoi clôturé le jour même reste dans l’agenda', async () => {
  let l = [T({ dateStart: '2026-11-02', dateEnd: '' })];
  const m = monde(() => l);
  await m.gag.pista.relier('u1', CAL_PISTA);
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 1, modifies: 0, retires: 0 });
  l = [T({ dateStart: '2026-11-02', dateEnd: '', closed: true })];
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 0, modifies: 0, retires: 0 }, 'clôturé : rien de retiré');
  assert.equal(m.ev.size, 1);
  l = [];
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 0, modifies: 0, retires: 1 }, 'supprimé : retiré');
  // déjà retiré par l'ancienne règle : le tournoi du jour, clôturé, revient
  l = [T({ dateStart: '2026-11-02', dateEnd: '', closed: true })];
  assert.deepEqual(await m.gag.pista.synchroniser('u1'), { ajoutes: 1, modifies: 0, retires: 0 }, 'clôturé du jour : remis');
});

test('Pista : pas le même agenda que /Dojo, et un tournoi enregistré relance la mise à jour', async () => {
  const m = monde(() => [T()]);
  await m.gag.relier('u1', CAL_DOJO);
  await assert.rejects(m.gag.pista.relier('u1', CAL_DOJO), /autre agenda que celui de \/Dojo/);
  await m.gag.pista.relier('u1', CAL_PISTA);
  m.taches.file.length = 0;
  await m.store.saveTournament({ id: 't1', owner: 'u1' });
  // la tâche est prévue juste après l'enregistrement : on l'attend (jusqu'à 3 s sur une machine lente)
  const prevue = () => m.taches.file.some(x => x.k === 'gagenda-pista' && x.p.uid === 'u1');
  for (let i = 0; i < 300 && !prevue(); i++) await new Promise(r => setTimeout(r, 10));
  assert.ok(prevue(), 'mise à jour prévue');
  assert.equal((await m.gag.pista.etat('u1')).cal, CAL_PISTA);
  await m.gag.pista.delier('u1');
  assert.equal((await m.gag.pista.etat('u1')).cal, '');
});
