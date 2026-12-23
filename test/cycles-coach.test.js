/* /Dojo — modèle des cycles, des remplaçants et des attributions (club/regles.js) :
   enseignant effectif, séances à planifier, une seule source de présence, attribution qui suit le groupe,
   états En cours / Utilisé / Terminé */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../club/regles.js');

const OFFRES = {
  formules: [
    { id: 'ind', nom: 'Individuel', joueurs: 1, duree: 60, prix: 35, par: 'seance' },
    { id: 'col', nom: 'Collectif', joueurs: 4, duree: 90, prix: 25, par: 'personne' }
  ],
  packs: [{ id: 'p3', formule: 'ind', seances: 3, prix: 99 }],
  abos: [{ id: 'ab', nom: 'Academy', formule: 'col', periode: 'mois', duree: 1, prix: 80 }]
};

test('enseignant d’une séance : remplaçant, puis cycle, puis groupe ; un changement ne touche pas le passé', () => {
  const g = { coach: 'sarah', cycles: [{ id: 'c1', dates: ['2030-01-07', '2030-01-14', '2030-01-21', '2030-01-28'] }] };
  assert.equal(R.coachDe(g, '2030-01-14'), 'sarah', 'par défaut : l’enseignant du groupe');
  assert.equal(R.coachDe(g, '2030-02-04'), 'sarah', 'hors cycle');
  // le 15 : le cycle passe à Paul ; une séance a un remplaçant
  assert.equal(R.changeCoach(g.cycles[0], 'paul', '2030-01-15'), true);
  assert.equal(R.coachDe(g, '2030-01-14'), 'sarah', 'séance passée : inchangée');
  assert.equal(R.coachDe(g, '2030-01-21'), 'paul', 'séance à venir du cycle');
  assert.equal(R.coachDe(g, '2030-01-28', { coach: 'lea' }), 'lea', 'le remplaçant reste prioritaire');
  assert.equal(R.coachDe(g, '2030-02-04'), 'sarah', 'hors cycle : le groupe');
  // le groupe passe à Marc le 22 : le passé reste à Sarah, le cycle garde Paul
  R.changeCoach(g, 'marc', '2030-01-22');
  assert.equal(R.coachDe(g, '2030-01-07'), 'sarah');
  assert.equal(R.coachDe(g, '2030-01-21'), 'paul');
  assert.equal(R.coachDe(g, '2030-02-04'), 'marc');
  // deux changements le même jour : le premier enseignant reste celui des séances passées
  const c = { coach: 'a' };
  R.changeCoach(c, 'b', '2030-01-01');
  R.changeCoach(c, 'c', '2030-01-01');
  assert.deepEqual(c.coachH, [{ au: '2030-01-01', coach: 'a' }]);
  assert.equal(R.changeCoach(c, 'c', '2030-01-02'), false, 'rien ne change');
  // un cycle qui suivait le groupe
  const k = { id: 'k', dates: ['2030-03-01', '2030-03-08'] }, g2 = { coach: 's', cycles: [k] };
  R.changeCoach(k, 'p', '2030-03-01');
  assert.equal(R.coachDe(g2, '2030-03-01'), 's');
  assert.equal(R.coachDe(g2, '2030-03-08'), 'p');
  assert.equal(R.coupureDe('2030-03-05', false), '2030-03-04');
  assert.equal(R.coupureDe('2030-03-05', true), '2030-03-05', 'appel du jour déjà fait : la séance du jour garde l’ancien');
});

test('séances à planifier : N par pack ou cycle, datées ou non, identifiants compatibles', () => {
  const g = { id: 'g1', cancel: ['2030-01-08'], cycles: [{ id: 'c1', n: 5, dates: ['2030-01-01', '2030-01-08', '2030-01-15'], aplan: [{ theme: 'Lob' }] }] };
  const l = R.aPlanifier(g, g.cycles[0]);
  assert.deepEqual(l.map(x => [x.k, x.rang]), [['p1-c1', 1], ['p2-c1', 2], ['p3-c1', 3]], 'une annulée ne compte pas');
  assert.equal(l[0].theme, 'Lob');
  assert.deepEqual(R.planDe('g1.p2-c1'), { g: 'g1', rang: 2, c: 'c1' });
  assert.equal(R.planDe('g1.2030-01-01'), null);
  assert.equal(R.aPlanifier({ cycles: [] }, { id: 'x', dates: ['2030-01-01'] }).length, 0, 'cycle sans nombre : rien à planifier');
  // un groupe sans créneau : seulement ses dates posées
  assert.equal(R.trainOn({ libre: 1, day: 3 }, '2030-01-02'), false);
  assert.equal(R.trainOn({ libre: 1, day: 3, extra: ['2030-01-02'] }, '2030-01-02'), true);
});

test('présence : l’appel de /Buvette compte comme celui de /Dojo', () => {
  const g = { att: { '2030-01-01': { a: true, b: false, c: true } } };
  assert.deepEqual(R.presDe(null, g, '2030-01-01'), { a: 'P', b: 'A', c: 'P' });
  assert.deepEqual(R.presDe({ pres: { c: 'E' } }, g, '2030-01-01'), { a: 'P', b: 'A', c: 'E' }, 'l’appel Coach prime');
  assert.deepEqual(R.presents(null, g, '2030-01-01'), ['a', 'c']);
  const cy = { cycles: [{ id: 'c', dates: ['2030-01-01'] }], att: g.att };
  assert.equal(R.cycleEtat(cy, cy.cycles[0], () => null, '2030-01-05').faites, 1, 'la jauge du cycle compte l’appel du Club');
});

test('attribution d’un groupe : elle suit le groupe, l’arrivée et le départ de l’élève', () => {
  const v = (d, gid, cy, n = 4) => ({ d, min: 90, n, gid, cy });
  const venues = [v('2030-01-01', 'g1', 'c1'), v('2030-01-08', 'g1', 'c1'), v('2030-01-08', 'g2', null), v('2030-01-15', 'g1', 'c1'), v('2030-01-22', 'g1', 'c2')];
  // pack individuel d'une heure : ne couvre pas les séances du collectif ; le pack du cycle, si
  const achats = [{ id: 'a', t: 'pack', ref: 'p3', d: '2030-01-01', n: 3, prix: 99 }, { id: 'b', t: 'pack', ref: 'p3', d: '2030-01-05', n: 10, prix: 200, cycle: 'g1:c1', groupe: 'g1' }];
  let c = R.couverture(achats, venues, OFFRES);
  assert.deepEqual(c.achats.map(x => [x.id, x.used]), [['a', 0], ['b', 3]], 'le cycle compte ses séances, même avant la date d’achat');
  // arrivée le 8, départ le 9 : une seule séance
  c = R.couverture([Object.assign({}, achats[1], { du: '2030-01-08', sortie: '2030-01-09' })], venues, OFFRES);
  assert.equal(c.achats[0].used, 1);
  // attribution du groupe (sans cycle) : toutes ses séances
  c = R.couverture([{ id: 'x', t: 'pack', d: '2030-01-01', n: 10, groupe: 'g1' }], venues, OFFRES);
  assert.equal(c.achats[0].used, 4);
  // venue sans groupe connu (ancien calcul) : règle de la formule, comme avant
  c = R.couverture([{ id: 'y', t: 'pack', ref: 'p3', d: '2030-01-01', n: 3, cycle: 'g1:c1' }], [{ d: '2030-01-02', min: 60, n: 1 }], OFFRES);
  assert.equal(c.achats[0].used, 1);
  // chiffre : les séances d'un groupe connu (g.id) vont à l'achat rattaché
  const g1 = { id: 'g1', dur: '1 h 30', cycles: [{ id: 'c1', dates: ['2030-01-01'] }] };
  const r = R.chiffre({ eleves: { e: { achats: [achats[1]] } }, seances: [{ g: g1, d: '2030-01-01', n: 4, presents: ['e'] }], offres: OFFRES, from: '2030-01-01', to: '2030-01-31' });
  assert.equal(r.nonCouvertes, 0);
});

test('états d’une attribution : en cours, utilisé, terminé ; abonnement à fréquence notée', () => {
  const T = '2030-06-01', pk = x => Object.assign({ t: 'pack', n: 3, d: '2030-01-01' }, x);
  assert.equal(R.etatAchat(pk({ used: 2 }), T), 'encours');
  assert.equal(R.etatAchat(pk({ used: 3 }), T), 'termine', 'consommé, payé en une fois');
  assert.equal(R.etatAchat(pk({ used: 3, pay: { ech: [{ s: 1, m: 50, ok: '2030-01-01' }, { s: 3, m: 49, ok: '' }] } }), T), 'utilise');
  assert.equal(R.etatAchat(pk({ used: 3, pay: { off: 1, ech: [{ s: 3, m: 49, ok: '' }] } }), T), 'termine', 'retiré de la liste');
  assert.equal(R.etatAchat(pk({ used: 1, sortie: '2030-02-01', pay: { ech: [{ s: 1, m: 50, ok: 'x' }, { s: 3, m: 49, ok: '' }] } }), T), 'termine', 'parti : la séance 3 n’est plus attendue');
  // abonnement : 4 semaines à 1 séance par semaine = 4 séances
  const ab = { t: 'abo', d: '2030-05-01', fin: '2030-05-28', freq: 1 };
  assert.equal(R.seancesAbo(ab), 4);
  assert.equal(R.seancesAbo({ t: 'abo', d: '2030-05-01', fin: '2030-05-28' }), Infinity, 'sans fréquence notée : comme avant');
  assert.equal(R.etatAchat(Object.assign({ used: 2 }, ab), '2030-05-15'), 'encours');
  assert.equal(R.etatAchat(Object.assign({ used: 4 }, ab), '2030-05-20'), 'encours', 'le quota mensuel ne finit pas l’abonnement : seule sa date de fin');
  assert.equal(R.etatAchat(Object.assign({ used: 1 }, ab), '2030-06-01'), 'termine', 'date de fin dépassée');
  const vs = ['2030-05-02', '2030-05-09', '2030-05-16', '2030-05-23', '2030-05-25'].map(d => ({ d, min: 90, n: 4 }));
  const cv = R.couverture([Object.assign({ id: 'z', ref: 'ab' }, ab)], vs, OFFRES).achats[0];
  assert.equal(cv.used, 5, 'rien n’est bloqué au-delà du quota');
  assert.deepEqual(cv.parMois, { '2030-05': 5 });
  assert.equal(R.couverture([{ id: 'z', t: 'abo', ref: 'ab', d: '2030-05-01', fin: '2030-05-28' }], vs, OFFRES).achats[0].used, 5);
  // séances par mois : mois civil, remise à zéro le 1er, dépassement, ancien format (par semaine)
  assert.equal(R.parMoisDef({}), 4, '4 par défaut');
  assert.equal(R.parMoisDef({ parMois: 8 }), 8);
  assert.equal(R.parMoisDef({ parMois: 0 }), 0, '0 : sans limite');
  assert.equal(R.parMoisDef({ parSemaine: 2 }), 9, 'ancien format converti : 2 par semaine ≈ 9 par mois');
  assert.equal(R.quotaMois({ pm: 6, freq: 1 }), 6);
  assert.equal(R.quotaMois({ freq: 1 }), 4, 'ancien achat : par semaine converti');
  assert.equal(R.quotaMois({}), 0, 'aucun quota noté : sans compteur');
  const ab2 = { id: 'z', t: 'abo', ref: 'ab', d: '2030-05-01', fin: '2030-09-30', pm: 4 };
  const vm = ['2030-05-28', '2030-05-30', '2030-06-03', '2030-06-10', '2030-06-17', '2030-06-24', '2030-06-25'].map(d => ({ d, min: 90, n: 4 }));
  const c2 = R.couverture([ab2], vm, OFFRES).achats[0];
  assert.deepEqual(R.moisAbo(c2, '2030-05-31'), { fait: 2, quota: 4, report: 0, du: 4, depasse: false });
  assert.deepEqual(R.moisAbo(c2, '2030-06-26'), { fait: 5, quota: 4, report: 2, du: 6, depasse: false }, '2 séances de mai à rattraper : 6 dues en juin');
  assert.deepEqual(R.moisAbo(c2, '2030-07-01'), { fait: 0, quota: 4, report: 1, du: 5, depasse: false }, 'une séance encore à rattraper');
  assert.equal(R.reportAbo({ ...c2, rat: { m: '2030-07', n: 0 } }, '2030-07-10'), 0, 'report corrigé à la main');
  assert.equal(R.reportAbo({ ...c2, rat: { m: '2030-07', n: 3 } }, '2030-08-01'), 7, 'puis le calcul continue');
  assert.equal(R.reportAbo({ t: 'abo', pm: 4, d: '2030-11-16', parMois: {} }, '2030-12-03'), 2, 'mois de départ au prorata');
  assert.equal(R.reportAbo({ t: 'abo', pm: 4, d: '2030-11-01', parMois: { '2030-11': 6 } }, '2030-12-03'), 0, 'une avance ne se reporte pas');
  // historique mois par mois : heures, séances dues, report au mois suivant
  assert.deepEqual(R.histoAbo(c2, '2030-07-10').map(h => [h.m, h.fait, h.min, h.du, h.reste]), [['2030-07', 0, 0, 5, 5], ['2030-06', 5, 450, 6, 1], ['2030-05', 2, 180, 4, 2]]);
  assert.equal(R.histoAbo(c2, '2030-07-10')[0].report, R.reportAbo(c2, '2030-07-10'), 'même report que la jauge');
  assert.equal(R.histoAbo({ ...c2, fin: '2030-06-30' }, '2031-01-10').length, 2, 'arrêté à la fin de l’abonnement');
  assert.equal(R.resumeAchats('k', [ab2], [], [], OFFRES, '2030-06-26').achats[0].mois.quota, 4);
  // ancien achat sans quota noté : celui de sa définition, 4 par défaut (la jauge apparaît toujours, rien n'est réécrit)
  const sans = { id: 'y', t: 'abo', ref: 'ab', d: '2030-05-01', fin: '2030-09-30' };
  assert.equal(R.moisAbo(sans, '2030-05-31', OFFRES).quota, 4, 'définition sans parMois : 4');
  assert.equal(R.moisAbo(sans, '2030-05-31', { abos: [{ id: 'ab', parMois: 8 }] }).quota, 8, 'quota de la définition');
  assert.equal(R.moisAbo(sans, '2030-05-31').quota, 4, 'sans définition : 4');
  assert.equal(R.moisAbo({ ...sans, pm: 6 }, '2030-05-31', OFFRES).quota, 6, 'le quota noté l’emporte');
  assert.equal(R.quotaMois(sans), 0, 'rien n’est réécrit sur l’achat');
  assert.equal(R.resumeAchats('k', [sans], [], [], OFFRES, '2030-06-26').achats[0].mois.quota, 4);
  // étiquette « Abonné »
  assert.equal(R.aboEnCours([ab, pk({})], '2030-05-10'), ab);
  assert.equal(R.aboEnCours([ab], '2030-06-10'), null);
  assert.equal(R.aboEnCours([Object.assign({ sortie: '2030-05-05' }, ab)], '2030-05-10'), null);
});

test('achat terminé à la main : il garde ses séances faites, rend les suivantes, et se rouvre', () => {
  const a = { id: 'p', t: 'pack', ref: 'p3', n: 3, d: '2030-01-01', prix: 99, pay: { ech: [{ s: 0, m: 99, ok: '2030-01-01' }] } };
  const v = [{ d: '2030-01-05', min: 60, n: 1 }, { d: '2030-01-12', min: 60, n: 1 }, { d: '2030-01-19', min: 60, n: 1, ac: 'p' }];
  const lire = x => { const c = R.couverture([x], v, OFFRES); return [c.achats[0].used, R.etatAchat(c.achats[0], '2030-01-20')]; };
  assert.deepEqual(lire(a), [3, 'termine']);
  assert.deepEqual(lire(Object.assign({}, a, { clos: '2030-01-12' })), [2, 'termine'], 'la séance posée après n’y compte plus');
  // un nouvel achat peut reprendre la séance rendue
  const b = { id: 'q', t: 'pack', ref: 'p3', n: 3, d: '2030-01-13' };
  assert.equal(R.couverture([Object.assign({}, a, { clos: '2030-01-12' }), b], v, OFFRES).couvre.get(v[2]).id, 'q');
  // l'argent encore dû reste demandé : l'achat est « utilisé », pas « terminé »
  const du = Object.assign({}, a, { clos: '2030-01-12', pay: { ech: [{ s: 0, m: 50, ok: '2030-01-01' }, { s: 2, m: 30, ok: '' }, { s: 3, m: 19, ok: '' }] } });
  assert.equal(lire(du)[1], 'utilise');
  const g = { id: 'g', once: '2030-01-05', dur: '1 h', ext: ['k'] }, s = { g: 'g', d: '2030-01-05', pres: { k: 'P' } };
  const g2 = Object.assign({}, g, { id: 'h', once: '2030-01-12' }), s2 = { g: 'h', d: '2030-01-12', pres: { k: 'P' } };
  const r = R.resumeAchats('k', [du], [s, s2], [g, g2], OFFRES, '2030-01-20').achats[0];
  assert.deepEqual([r.aPayer, r.reste], [30, 30], 'l’échéance d’une séance qui n’aura pas lieu n’est plus attendue');
});

test('règlement séance par séance : un cours de chaque semaine se rattache, s’offre ou se paie à l’unité', () => {
  const g = { id: 'g', dur: '1 h', mem: ['a', 'b'], day: 1 }, ses = (d, ac) => ({ g: 'g', d, pres: { a: 'P', b: 'P' }, ...(ac ? { ac } : {}) });
  const pack = { id: 'p', t: 'pack', ref: 'p3', n: 3, d: '2030-01-01' }, unite = { id: 'u', t: 'seance', d: '2030-01-14', ses: 'g.2030-01-14', prix: 30 };
  const l = [ses('2030-01-07', { a: 'p' }), ses('2030-01-14', { a: '-' }), ses('2030-01-21')];
  const v = R.venuesDe('a', l, [g], '2030-02-01'), c = R.couverture([pack, unite], v, OFFRES), qui = d => (c.couvre.get(v.find(x => x.d === d)) || {}).id;
  assert.equal(qui('2030-01-07'), 'p', 'rattachée à la main, malgré son format');
  assert.equal(qui('2030-01-14'), 'u', 'payée à part : seulement par l’achat qui porte sa clé');
  assert.equal(qui('2030-01-21'), undefined, 'l’achat à l’unité d’une séance n’en paie pas une autre');
  assert.equal(R.venuesDe('b', l, [g], '2030-02-01')[0].ac, undefined, 'le lien est propre à chaque élève');
});
