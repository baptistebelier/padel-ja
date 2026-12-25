/* =========================================================================
   /Dojo — formules, packs et abonnements de l'enseignant
   Rangés sur son compte /RAM (pas dans un club), comme ses échelles de niveaux : les mêmes dans tous
   ses clubs. Ils s'affichent dans /Dojo, sur sa fiche enseignant de /Buvette, et serviront à la
   prise de rendez-vous. Une formule : un nombre de joueurs, une durée, un prix (la séance, ou par
   personne). Un pack : plusieurs séances d'une formule, à un prix d'ensemble. Un abonnement : un prix
   par période, avec ou sans formule et nombre de séances par semaine.
   ========================================================================= */
'use strict';
const crypto = require('crypto');
const { okIcal } = require('./agenda');
const PERIODES = ['mois', 'trimestre', '6 mois', 'an'];
const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, lo, hi, def) => { const n = Math.round(parseFloat(String(v).replace(',', '.')) * 100) / 100; return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
const id = (v, p) => (/^[a-z0-9_-]{1,24}$/i.test(String(v || '')) ? String(v) : p + crypto.randomBytes(4).toString('hex'));
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const periodes = l => (Array.isArray(l) ? l : []).slice(0, 40).filter(o => o && /^\d{4}-\d{2}-\d{2}$/.test(o.du) && /^\d{4}-\d{2}-\d{2}$/.test(o.au) && o.du <= o.au).map(o => ({ nom: txt(o.nom, 60), du: o.du, au: o.au }));
/* ce que voit un adhérent sur la fiche de l'enseignant : ni ses vacances, ni ses réglages de paiement */
const publicOf = (o, club) => ({ formules: o.formules.map(({ sku, ...f }) => f), packs: o.packs.map(({ ech, echm, sku, ...p }) => p), abos: o.abos.map(({ moyen, sku, ...a }) => a), resa: (o.dispos || []).length > 0, page: !!club && o.page === club && (o.dispos || []).length > 0 });   // page : sa page publique de réservation est ouverte dans ce club
/* vendu sur Shopify : sa référence (SKU), reconnue à la commande payée, et son lien d'achat */
const lienAchat = u => { try { const x = new URL(String(u).trim()); return x.protocol === 'https:' ? x.href.slice(0, 300) : ''; } catch (e) { return ''; } };
// les références PJA- et RAM- sont celles des offres des applis (lib/shopify.js) : un enseignant ne peut pas les prendre
// masque : proposé ou non sur la page publique de réservation (reste utilisable dans /Dojo, pour les achats)
const masque = x => (x.masque === true ? { masque: true } : {});
const vente = x => { const sku = txt(x.sku, 40).toUpperCase(), url = lienAchat(x.url); return { ...(sku && !/^(PJA|RAM)-/.test(sku) ? { sku } : {}), ...(url ? { url } : {}) }; };
/* formules reçues (de l'appli ou de Claude) : nettoyées ; un pack ou un abonnement sans formule existante perd son lien */
function clean(src) {
  const s = src || {};
  const formules = (Array.isArray(s.formules) ? s.formules : []).slice(0, 30).map(f => ({
    id: id(f.id, 'f'), nom: txt(f.nom, 60) || 'Formule', sport: f.sport === 'Tennis' ? 'Tennis' : 'Padel',
    joueurs: num(f.joueurs, 1, 12, 1), duree: num(f.duree, 15, 300, 60), prix: num(f.prix, 0, 100000, 0), par: f.par === 'personne' ? 'personne' : 'seance', ...masque(f), ...vente(f)
  }));
  const has = x => formules.some(f => f.id === x);
  // stage intensif : 3, 4 ou 5 séances dans une fenêtre de 7 jours ; validite : mois de validité du pack à partir de l'achat (0 : sans limite)
  const packs = (Array.isArray(s.packs) ? s.packs : []).slice(0, 60).filter(p => has(p.formule)).map(p => ({
    id: id(p.id, 'p'), formule: p.formule, nom: txt(p.nom, 60), seances: p.stage === true ? num(p.seances, 3, 5, 5) : num(p.seances, 2, 200, 5), prix: num(p.prix, 0, 100000, 0),
    ...(p.stage === true ? { stage: true } : {}), ...(num(p.validite, 0, 36, 0) ? { validite: Math.round(num(p.validite, 0, 36, 0)) } : {}),
    ...(Array.isArray(p.ech) && p.ech.length ? { ech: p.ech.slice(0, 12).map(n => num(n, 0, 200, 1)) } : {}),
    ...(Array.isArray(p.ech) && p.ech.length && Array.isArray(p.echm) && p.echm.length === p.ech.slice(0, 12).length ? { echm: p.echm.map(n => num(n, 0, 100000, 0)) } : {}), ...masque(p), ...vente(p)
  }));
  const abos = (Array.isArray(s.abos) ? s.abos : []).slice(0, 30).map(a => ({
    id: id(a.id, 'a'), nom: txt(a.nom, 60) || 'Abonnement', formule: has(a.formule) ? a.formule : '', periode: PERIODES.includes(a.periode) ? a.periode : 'mois',
    duree: num(a.duree, 1, 36, 1), prix: num(a.prix, 0, 100000, 0), parSemaine: num(a.parSemaine, 0, 14, 0),
    // séances par mois (4 par défaut ; l'ancienne fréquence par semaine s'y convertit, sans toucher aux anciennes données)
    parMois: num(a.parMois != null && a.parMois !== '' ? a.parMois : +a.parSemaine > 0 ? Math.round((+a.parSemaine * 52) / 12) : 4, 0, 31, 4),
    ...(txt(a.ens, 60) ? { ens: txt(a.ens, 60) } : {}), ...(txt(a.moyen, 60) ? { moyen: txt(a.moyen, 60) } : {}), ...masque(a), ...vente(a)
  }));
  const out = { formules, packs, abos }, conges = periodes(s.conges), vac = {};
  Object.keys(s.vacClubs || {}).slice(0, 20).forEach(k => { const l = periodes(s.vacClubs[k]); if (l.length && /^[\w.-]+$/.test(k)) vac[k] = l; });
  const dispos = (Array.isArray(s.dispos) ? s.dispos : []).slice(0, 60).filter(x => x && Number.isInteger(+x.jour) && +x.jour >= 0 && +x.jour <= 6 && HEURE.test(x.du) && HEURE.test(x.au) && x.du < x.au).map(x => ({ jour: +x.jour, du: x.du, au: x.au, ...(txt(x.lieu, 60) ? { lieu: txt(x.lieu, 60) } : {}) }));
  const icals = [...new Set((Array.isArray(s.icals) ? s.icals : []).slice(0, 5).map(okIcal).filter(Boolean))];
  if (icals.length) out.icals = icals;   // adresses secrètes de ses agendas : ce qui y est posé n'est plus réservable
  if (/^[\w.-]{1,64}$/.test(String(s.page || ''))) out.page = String(s.page);   // le club de sa page publique de réservation
  if (s.rappelBilans === true) out.rappelBilans = true;
  // ce que les membres ne voient pas dans /Buvette (séances, packs, abonnements) : seul un choix « non » est gardé
  const non = ['seances', 'packs', 'abos'].filter(k => s.membres && s.membres[k] === false);
  if (non.length) out.membres = Object.fromEntries(non.map(k => [k, false]));
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(s.nom || '')) && String(s.nom).length <= 40) out.nom = String(s.nom);   // nom de l'adresse /reservation/<nom> : posé seulement par le serveur (lib/noms-resa.js)
  const setup = [...new Set((Array.isArray(s.setup) ? s.setup : []).filter(i => Number.isInteger(i) && i >= 0 && i < 10))];
  if (setup.length) out.setup = setup;   // « Premiers pas » de /Dojo cochés à la main   // rappels des bilans de séance (sinon : seulement les bilans et objectifs de cycle)
  if (dispos.length) out.dispos = dispos;   // périodes de travail de l'enseignant, pour la réservation
  if (conges.length) out.conges = conges;   // vacances de l'enseignant
  if (Object.keys(vac).length) out.vacClubs = vac;   // vacances de chaque club, telles que l'enseignant les a réglées
  // créneaux posés à la main dans le planning (administratif, réunion pédagogique…) et leurs types, avec une couleur chacun ;
  // toujours renvoyés (même vides) pour qu'une suppression remplace bien la liste de l'appli
  const COUL = /^#[0-9a-f]{6}$/i, JOUR = /^\d{4}-\d{2}-\d{2}$/;
  out.typesCreneau = (Array.isArray(s.typesCreneau) ? s.typesCreneau : []).slice(0, 20).filter(t => t).map(t => ({ id: id(t.id, 't'), nom: txt(t.nom, 40) || 'Autre', coul: COUL.test(String(t.coul)) ? String(t.coul).toUpperCase() : '#8A9099' }));
  out.creneaux = (Array.isArray(s.creneaux) ? s.creneaux : []).slice(0, 300).filter(c => c && JOUR.test(c.d) && HEURE.test(c.du) && HEURE.test(c.au) && c.du < c.au).map(c => ({
    id: id(c.id, 'c'), type: txt(c.type, 24), titre: txt(c.titre, 60), d: c.d, du: c.du, au: c.au,
    ...(c.rep === 'semaine' ? { rep: 'semaine' } : {}), ...(c.rep === 'semaine' && JOUR.test(c.jusqua) && c.jusqua >= c.d ? { jusqua: c.jusqua } : {}),
    ...(Array.isArray(c.sauf) && c.sauf.length ? { sauf: [...new Set(c.sauf.filter(x => JOUR.test(x)))].slice(0, 100) } : {}),
    ...(txt(c.note, 300) ? { note: txt(c.note, 300) } : {})
  }));
  return out;
}
async function get(store, userId) {
  const own = await store.getCoachSetting(userId, 'offers').catch(() => null);
  if (own) return clean(own);
  const a = await store.getAccount(userId).catch(() => null);   // pas encore enregistrées à part
  return clean(a && a.coachOffers);
}
/* limite des offres (lib/offres.js), posée par le serveur : appelée avec le nombre de formules avant et après */
let garde = null;
const setGarde = fn => { garde = fn; };
// un abonnement à plusieurs variantes compte pour une seule offre
const nbFormules = o => (o.formules || []).length + (o.packs || []).length + new Set((o.abos || []).map(a => a.ens || a.id)).size;
async function save(store, userId, src) {
  const offers = clean(src);
  if (garde) await garde(userId, nbFormules(await get(store, userId)), nbFormules(offers));
  await store.saveCoachSetting(userId, 'offers', offers);
  /* quelle référence Shopify appartient à quel enseignant : le premier qui la déclare la garde */
  if (store.saveSetting) {
    const reg = (await store.getSetting('shopify-skus').catch(() => null)) || {}, avant = JSON.stringify(reg);
    Object.keys(reg).forEach(k => reg[k] === userId && delete reg[k]);
    [...offers.formules, ...offers.packs, ...offers.abos].forEach(x => { if (x.sku && !reg[x.sku]) reg[x.sku] = userId; });
    if (JSON.stringify(reg) !== avant) await store.saveSetting('shopify-skus', reg);
  }
  return offers;
}
module.exports = { PERIODES, clean, get, save, publicOf, setGarde, nbFormules };
