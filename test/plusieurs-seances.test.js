/* Page publique de réservation /Dojo : plusieurs séances d'une même formule (pack, stage intensif, abonnement).
   Règles de chaque formule vérifiées par le serveur, droits recomptés sous le verrou, créneau pris renvoyé sans rien créer. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ram-plus-'));
const saved = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
const { createRamClub } = require('../lib/ramclub');
const { createCoachTables } = require('../lib/coach-tables');
const { createReservation, paris } = require('../lib/reservation');
const Formules = require('../lib/formules.js');
const REGLES = require('../club/regles.js');
const ram = createRamClub(DIR), coachTables = createCoachTables({ ram });
if (saved.url) process.env.SUPABASE_URL = saved.url;
if (saved.key) process.env.SUPABASE_SERVICE_KEY = saved.key;
const settings = {};
const store = { getCoachSetting: async (u, k) => (settings[u] || {})[k] || null, saveCoachSetting: async (u, k, v) => { (settings[u] = settings[u] || {})[k] = v; }, getAccount: async () => null };
const taches = { enqueue() {}, on() {} };
const resa = createReservation({ ram, store, coachTables, Formules, taches, push: { sendMany: async () => {} } });

const auj = paris().d, J = n => REGLES.addDays(auj, n);
const lundiDe = d => REGLES.addDays(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
/* un enseignant disponible tous les jours de 9 h à 12 h, page publique ouverte */
async function monte(n) {
  const coach = 'P' + n, club = await ram.create({ id: coach, name: 'Sarah Benali' }, { name: 'Club ' + n });
  const key = (await ram.myClubs(coach)).find(c => c.id === club.id).key;
  await Formules.save(store, coach, {
    formules: [{ id: 'f1', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 60, prix: 40 }],
    packs: [{ id: 'p5', formule: 'f1', nom: 'Pack 5 séances', seances: 5, prix: 180 }, { id: 'st', formule: 'f1', nom: 'Stage intensif', seances: 3, prix: 120, stage: true }],
    abos: [{ id: 'a1', nom: 'Academy', formule: 'f1', periode: 'mois', duree: 1, prix: 140, parMois: 4 }],
    dispos: [0, 1, 2, 3, 4, 5, 6].map(jour => ({ jour, du: '09:00', au: '12:00', lieu: 'Club' })), page: club.id
  });
  return { coach, club, key };
}
const qui = (mail, plus) => Object.assign({ prenom: 'Léa', nom: 'Roy', email: mail, tel: '06 00 00 00 00', objectif: 'Travailler la volée', accord: true }, plus || {});
const fiche = async (club, mail) => (await ram.itemsOf(club.id, 'eleve')).find(x => x.data.mail === mail);
const droits = async (club, key, mail) => (await resa.pubMoi(club.id, key, mail)).fiches[0].droits;

test('stage intensif pris sur la page : 3 dates d’un coup dans les 7 jours ; une date hors fenêtre est refusée', async () => {
  const { coach, club, key } = await monte(1);
  const c = await resa.pubCreneaux(club.id, key, J(2));
  assert.equal(c.packs.find(p => p.id === 'st').stage, true, 'la page sait que c’est un stage');
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('st1@exemple.test', { type: 'p', formule: 'st', creneaux: [{ d: J(2), t: 540 }, { d: J(9), t: 540 }] })), /hors de la fenêtre du stage/);
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('st1@exemple.test', { type: 'p', formule: 'st', creneaux: [{ d: J(2), t: 540 }, { d: J(3), t: 540 }, { d: J(4), t: 540 }, { d: J(5), t: 540 }] })), /ne reste que 3/);
  // le 7e jour (premier jour compris) passe encore
  const r = await resa.pubReserverPlusieurs(club.id, key, qui('st1@exemple.test', { type: 'p', formule: 'st', creneaux: [{ d: J(8), t: 600 }, { d: J(2), t: 540 }, { d: J(5), t: 660 }] }));
  assert.deepEqual(r.cours.map(x => x.d), [J(2), J(5), J(8)], 'dans l’ordre des dates');
  const pl = (await coachTables.planning(coach, J(2), J(8))).seances;
  assert.equal(pl.length, 3);
  const cours = (await ram.itemsOf(club.id, 'cours')).filter(x => r.cours.some(y => y.id === x.id));
  assert.equal(new Set(cours.map(x => x.data.lot)).size, 1, 'un seul lot');
  assert.equal(cours[0].data.lotRef, 'p:st');
  assert.equal(cours[0].data.tarif.prix, 40, 'part de la séance dans le prix du stage');
  assert.ok(cours.every(x => /intéressé par : Stage intensif/.test(x.data.goal)));
});

test('poser une date puis revenir : la formule prise sur la page reste à programmer, même fenêtre de stage', async () => {
  const { club, key } = await monte(2);
  await resa.pubReserverPlusieurs(club.id, key, qui('st2@exemple.test', { type: 'p', formule: 'st', creneaux: [{ d: J(3), t: 540 }] }));
  const [dr] = await droits(club, key, 'st2@exemple.test');
  assert.equal(dr.src, 'lot');
  assert.deepEqual([dr.t, dr.faites, dr.aVenir.length, dr.reste], ['stage', 0, 1, 2]);
  assert.deepEqual(dr.fenetre, { du: J(3), au: J(9) }, 'la fenêtre part de la première séance');
  const f = await fiche(club, 'st2@exemple.test'), moi = { verifie: 'st2@exemple.test', fiche: f.id, droit: dr.k };
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('st2@exemple.test', Object.assign({ creneaux: [{ d: J(10), t: 540 }] }, moi))), /hors de la fenêtre/);
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('st2@exemple.test', { droit: dr.k, creneaux: [{ d: J(4), t: 540 }] })), /Connecte-toi/, 'sans adresse prouvée, pas de droit');
  await resa.pubReserverPlusieurs(club.id, key, qui('st2@exemple.test', Object.assign({ creneaux: [{ d: J(4), t: 540 }, { d: J(9), t: 540 }] }, moi)));
  assert.deepEqual((await droits(club, key, 'st2@exemple.test')).map(x => [x.aVenir.length, x.reste]), [[3, 0]]);
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('st2@exemple.test', Object.assign({ creneaux: [{ d: J(5), t: 540 }] }, moi))), /plus de séance|Toutes les séances/);
});

test('pack déjà acheté : effectuées, à venir, à programmer ; pas de séance décomptée deux fois', async () => {
  const { coach, club, key } = await monte(3);
  // une séance faite il y a 3 jours (présente à l'appel), rattachée au pack
  const passe = J(-3);
  await ram.ops(coach, club.id, [
    { coll: 'eleve', id: 'e3', op: 'put', data: { n: 'Léa Roy', sport: 'Padel', parents: [], mail: 'pk3@exemple.test', tel: '06 00 00 00 00', achats: [{ id: 'h1', t: 'pack', ref: 'p5', n: 5, d: J(-10), nom: 'Pack 5 séances', prix: 180 }, { id: 'h2', t: 'abo', ref: 'a1', d: J(-20), fin: J(60), nom: 'Academy', prix: 140 }] } },
    { coll: 'cours', id: 'rpasse', op: 'put', data: { type: 'train', name: 'Pack 5 séances', sport: 'Padel', day: REGLES.dowOf(passe), h: '9 h', dur: '1 h', coach: key, once: passe, cal: 'ram:rpasse', mem: [], ext: ['e3'], achat: 'h1' } },
    { coll: 'seance', id: 'rpasse.' + passe, op: 'put', data: { pres: { e3: 'P' } } }
  ]);
  const pk = l => l.find(x => x.t === 'pack');
  assert.equal((await droits(club, key, 'pk3@exemple.test')).find(x => x.t === 'abo').faites, 0, 'la séance rattachée au pack ne compte pas dans l’abonnement');
  let dr = pk(await droits(club, key, 'pk3@exemple.test'));
  assert.deepEqual([dr.src, dr.t, dr.faites, dr.aVenir.length, dr.reste], ['achat', 'pack', 1, 0, 4], 'Pack 5 séances : 1 effectuée · 0 à venir · 4 à programmer');
  const moi = { verifie: 'pk3@exemple.test', fiche: 'e3', droit: dr.k };
  const r = await resa.pubReserverPlusieurs(club.id, key, qui('pk3@exemple.test', Object.assign({ creneaux: [{ d: J(2), t: 540 }, { d: J(4), t: 540 }] }, moi)));
  assert.equal(r.couvert, 'pack');
  assert.equal(r.prix, 0, 'rien à régler : la formule est déjà achetée');
  const c = (await ram.itemsOf(club.id, 'cours')).find(x => x.id === r.cours[0].id).data;
  assert.equal(c.achat, 'h1', 'rattaché à son achat (lu par /Dojo)');
  dr = pk(await droits(club, key, 'pk3@exemple.test'));
  assert.deepEqual([dr.faites, dr.aVenir.length, dr.reste], [1, 2, 2], 'Pack 5 séances : 1 effectuée · 2 à venir · 2 à programmer');
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('pk3@exemple.test', Object.assign({ creneaux: [{ d: J(5), t: 540 }, { d: J(6), t: 540 }, { d: J(7), t: 540 }] }, moi))), /ne reste que 2/);
  // deux demandes en même temps pour les 2 dernières séances, sur des créneaux différents : une seule passe
  const l = await Promise.allSettled([J(5), J(6)].map(d => resa.pubReserverPlusieurs(club.id, key, qui('pk3@exemple.test', Object.assign({ creneaux: [{ d, t: 600 }, { d: J(7), t: d === J(5) ? 540 : 660 }] }, moi)))));
  assert.equal(l.filter(x => x.status === 'fulfilled').length, 1);
  assert.match(l.find(x => x.status === 'rejected').reason.message, /Toutes les séances|plus de séance/);
  assert.equal(pk(await droits(club, key, 'pk3@exemple.test')).reste, 0, 'le pack reste affiché (séances à venir), plus rien à programmer');
});

test('abonnement : deux semaines d’avance, une séance par semaine, horaire libre', async () => {
  const { coach, club, key } = await monte(4);
  await ram.ops(coach, club.id, [{ coll: 'eleve', id: 'e4', op: 'put', data: { n: 'Léa Roy', sport: 'Padel', parents: [], mail: 'ab4@exemple.test', tel: '06 00 00 00 00', achats: [{ id: 'h4', t: 'abo', ref: 'a1', d: J(-20), fin: J(60), nom: 'Academy', prix: 140 }] } }]);
  let [dr] = await droits(club, key, 'ab4@exemple.test');
  assert.equal(dr.t, 'abo');
  const s1 = REGLES.addDays(lundiDe(J(7)), 1), s2 = REGLES.addDays(lundiDe(J(14)), 4), meme = REGLES.addDays(lundiDe(J(7)), 3);
  const moi = { verifie: 'ab4@exemple.test', fiche: 'e4', droit: dr.k };
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('ab4@exemple.test', Object.assign({ creneaux: [{ d: s1, t: 540 }, { d: meme, t: 600 }] }, moi))), /même semaine/);
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('ab4@exemple.test', Object.assign({ creneaux: [{ d: J(70), t: 540 }] }, moi))), /pas couvert/);
  const r = await resa.pubReserverPlusieurs(club.id, key, qui('ab4@exemple.test', Object.assign({ creneaux: [{ d: s1, t: 540 }, { d: s2, t: 660 }] }, moi)));
  assert.deepEqual(r.cours.map(x => x.h), ['9 h', '11 h'], 'pas d’horaire fixe imposé');
  assert.equal(r.couvert, 'abo');
  [dr] = await droits(club, key, 'ab4@exemple.test');
  assert.equal(dr.aVenir.length, 2);
  assert.ok(dr.semaines.prises.includes(lundiDe(s1)) && dr.semaines.prises.includes(lundiDe(s2)));
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('ab4@exemple.test', Object.assign({ creneaux: [{ d: meme, t: 540 }] }, moi))), /déjà une séance la semaine/);
});

test('un créneau vient d’être pris : le serveur dit lequel, rien n’est créé, les autres restent libres', async () => {
  const { coach, club, key } = await monte(5);
  await resa.pubReserver(club.id, key, qui('autre5@exemple.test', { d: J(3), t: 600, formule: 'f1' }));
  const avant = (await coachTables.planning(coach, J(2), J(4))).seances.length;
  const err = await resa.pubReserverPlusieurs(club.id, key, qui('pk5@exemple.test', { type: 'p', formule: 'p5', creneaux: [{ d: J(2), t: 540 }, { d: J(3), t: 600 }, { d: J(4), t: 540 }] })).catch(e => e);
  assert.ok(err instanceof resa.Refus);
  assert.deepEqual(err.pris, [{ d: J(3), t: 600 }]);
  assert.match(err.message, /10 h vient d’être pris/);
  assert.equal((await coachTables.planning(coach, J(2), J(4))).seances.length, avant, 'aucun cours créé');
  // deux créneaux choisis qui se chevauchent le même jour : le second est signalé
  const e2 = await resa.pubReserverPlusieurs(club.id, key, qui('pk5@exemple.test', { type: 'p', formule: 'p5', creneaux: [{ d: J(2), t: 540 }, { d: J(2), t: 570 }] })).catch(e => e);
  assert.deepEqual(e2.pris, [{ d: J(2), t: 570 }]);
  const ok = await resa.pubReserverPlusieurs(club.id, key, qui('pk5@exemple.test', { type: 'p', formule: 'p5', creneaux: [{ d: J(2), t: 540 }, { d: J(4), t: 540 }] }));
  assert.equal(ok.cours.length, 2);
});

test('le cours à l’unité ne change pas : une seule date, sans lot ni rattachement', async () => {
  const { club, key } = await monte(6);
  const r = await resa.pubReserver(club.id, key, qui('u6@exemple.test', { d: J(2), t: 540, formule: 'f1' }));
  const c = (await ram.itemsOf(club.id, 'cours')).find(x => x.id === r.id).data;
  assert.equal(c.lot, undefined);
  assert.equal(c.achat, undefined);
  assert.equal(c.tarif.prix, 40);
  assert.deepEqual(await droits(club, key, 'u6@exemple.test'), [], 'un cours à l’unité ne crée aucune formule à programmer');
  await assert.rejects(resa.pubReserverPlusieurs(club.id, key, qui('u6@exemple.test', { type: 'f', formule: 'f1', creneaux: [{ d: J(3), t: 540 }] })), /pas réservable/, 'plusieurs dates : seulement pack, stage, abonnement');
});
