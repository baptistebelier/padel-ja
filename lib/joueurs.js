/* =========================================================================
   /Pista — section Joueurs (GET et POST /api/joueurs)
   Tout ce que les tournois d'un juge-arbitre disent de ses joueurs, et ce qu'il ajoute lui-même :
   - classements : le classement padel et tennis de chaque joueur, mois par mois ;
   - notes : visibles par lui seul ; alias : deux fiches qui sont la même personne (dans SA liste seulement,
     la base partagée ne change pas, et on peut toujours les séparer).
   Rangé dans coach_settings (owner + clé « joueurs ») : aucune table à créer, sauvegardé et effacé avec le compte.
   Un tournoi n'est relu que s'il a changé (updated_at) ; les calculs sont ceux de l'appli (club/pista/palmares.js).
   Un juge-arbitre ne lit et ne modifie que les joueurs de ses propres tournois.
   ========================================================================= */
'use strict';
const Palmares = require('../club/pista/palmares.js');
const CLE = 'joueurs';
const MOIS = /^20\d\d-(0[1-9]|1[0-2])$/;
const lots = async (l, n, f) => { for (let i = 0; i < l.length; i += n) await Promise.all(l.slice(i, i + n).map(f)); };

/* classement padel saisi : un nombre, ou NC ; null = illisible */
function lirePadel(v) {
  const s = String(v == null ? '' : v).replace(/\s/g, '').toUpperCase();
  if (!s || s === 'NC') return s;
  return /^\d{1,7}$/.test(s) && +s > 0 ? String(+s) : null;
}

function createJoueurs({ store, Engine, Ani, Int, enMemoire, clubNom, majTournoi, uneFiche, auj, log = () => {} }) {
  const X = { Engine, Ani, Int };
  const gardes = new Map();    // id du tournoi → { u: version lue, x: extrait }
  const fils = new Map();      // un compte = une écriture à la fois (deux appareils ouverts ne s'écrasent pas)
  const jour = auj || (() => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }));
  const lireTennis = v => { const s = String(v == null ? '' : v).trim(); return s ? Int.clNorm(s) || null : ''; };
  function tour(owner, f) {
    const p = (fils.get(owner) || Promise.resolve()).then(f), q = p.catch(() => {});
    fils.set(owner, q);
    q.then(() => { if (fils.get(owner) === q) fils.delete(owner); });
    return p;
  }

  async function extraits(owner) {
    const metas = (await store.listTournaments(owner)).slice(0, 300), out = [];
    await lots(metas, 6, async m => {
      const vif = enMemoire(m.id), u = vif ? 'v' + vif.rev : 'b' + m.updated_at, g = gardes.get(m.id);
      if (g && g.u === u) { if (g.x) out.push(g.x); return; }
      let x = null;
      try { const row = vif ? vif.row : await store.getTournament(m.id); x = Palmares.extraire(row && row.state, m.id, X); }
      catch (e) { log(`Joueurs : tournoi ${m.id} illisible : ${e.message}`); }
      gardes.delete(m.id); gardes.set(m.id, { u, x });
      if (gardes.size > 600) gardes.delete(gardes.keys().next().value);
      if (x) out.push(x);
    });
    return out;
  }
  // une lecture ratée arrête tout : enregistrer par-dessus un réglage « vide » effacerait l'historique
  const reglage = async owner => Object.assign({ classements: {}, notes: {}, alias: {}, renoms: {} }, await store.getCoachSetting(owner, CLE));

  /* les fiches partagées des joueurs de ces tournois */
  async function fichesDe(owner, ex) {
    const ids = new Set((await store.participationsOf('owner', owner).catch(() => [])).map(p => p.player_id));
    ex.forEach(t => t.js.forEach(j => { if (j.pid && !String(j.pid).startsWith('rc-')) ids.add(j.pid); }));
    const l = [], tous = [...ids];
    for (let i = 0; i < tous.length; i += 100) l.push(...await store.getPlayers(tous.slice(i, i + 100)));
    return l.map(p => ({ id: p.id, last: p.last, first: p.first, licence: p.licence, rank: p.rank, tennis_rank: p.tennis_rank, user_id: p.user_id ? 1 : 0, club: clubNom(p.club_id) || '', row: p }));
  }
  async function tout(owner) {
    const ex = await extraits(owner), [fiches, r] = await Promise.all([fichesDe(owner, ex), reglage(owner)]);
    const d = Palmares.reunir({ extraits: ex, fiches, classements: r.classements, notes: r.notes, alias: Object.assign({}, r.renoms, r.alias), auj: jour() });
    Object.keys(r.alias).forEach(a => { const x = d.joueurs.find(y => y.k === r.alias[a]); if (x) (x.reunis = x.reunis || []).push(a); });
    return { d, fiches, r };
  }
  const lire = async owner => (await tout(owner)).d;

  /* le classement du mois : l = [{ k, pad, ten }] ; un champ vide garde le classement d'avant */
  const classer = (owner, b) => tour(owner, async () => {
    const m = String(b.mois || ''), l = Array.isArray(b.l) ? b.l.slice(0, 500) : [];
    if (!MOIS.test(m) || m > jour().slice(0, 7)) throw new Error('Ce mois n’est pas encore arrivé.');
    const { d, fiches, r } = await tout(owner), par = new Map(d.joueurs.map(x => [x.k, x])), neufs = new Map(), aEcrire = [];
    for (const e of l) {
      const x = par.get(String(e.k));
      if (!x) throw new Error('Ce joueur n’est dans aucun de tes tournois.');
      const nom = [x.first, x.last].filter(Boolean).join(' '), pad = lirePadel(e.pad), ten = lireTennis(e.ten);
      if (pad === null) throw new Error(`${nom} : le classement padel est un nombre, par exemple 1245.`);
      if (ten === null) throw new Error(`${nom} : ce classement tennis n’existe pas. Par exemple : NC, 30/1, 15/2, 5/6.`);
      const v = [pad || x.pad || '', ten || x.ten || ''], id = x.id || x.k;
      r.classements[id] = Object.assign({}, r.classements[id], { [m]: v });
      if (m !== jour().slice(0, 7)) continue;   // un mois passé complète l'historique, sans toucher au classement actuel
      neufs.set(x.k, v);
      const f = fiches.find(y => y.id === x.id);
      if (f && (v[0] !== (f.row.rank || '') || v[1] !== (f.row.tennis_rank || ''))) aEcrire.push(Object.assign({}, f.row, { rank: v[0], updated_at: Date.now() }, v[1] ? { tennis_rank: v[1] } : {}));
    }
    await store.saveCoachSetting(owner, CLE, r);
    await lots(aEcrire, 8, p => store.savePlayer(p));
    // tournois à venir, pas encore convoqués ni tirés : le poids des paires suit le nouveau classement
    let tournois = 0;
    if (neufs.size) for (const t of d.ts) {
      if (t.k !== 't' || t.clos || t.tire || t.d < jour()) continue;
      const parNom = new Map(), parLic = new Map();
      t.j.forEach(([i]) => { const x = d.joueurs[i], v = neufs.get(x.k); if (!v || !v[0]) return; x.cles.forEach(c => (c.startsWith('l:') ? parLic : parNom).set(c, v[0])); });
      const nouveau = j => { const v = j.licence ? parLic.get('l:' + Palmares.licence(j.licence)) : parNom.get(Palmares.cleNom(j.last, j.first)); return v && v !== String(j.rank || '') ? v : null; };
      if (parNom.size + parLic.size && await majTournoi(t.id, nouveau)) tournois++;
    }
    return { ok: true, faits: l.length, tournois };
  });

  /* note, fiche corrigée, deux fiches réunies ou séparées */
  const modifier = (owner, b) => tour(owner, async () => {
    const { d, fiches, r } = await tout(owner), x = d.joueurs.find(y => y.k === String(b.k));
    if (!x) throw new Error('Ce joueur n’est dans aucun de tes tournois.');
    let k = x.k;
    if (b.note !== undefined) {
      const n = String(b.note || '').trim().slice(0, 2000);
      x.cles.forEach(c => { delete r.notes[c]; });
      if (n) r.notes[x.id || x.k] = n;
    }
    if (b.avec !== undefined) {
      const y = d.joueurs.find(z => z.k === String(b.avec));
      if (!y || y === x) throw new Error('Choisis une autre fiche.');
      if (x.lic && y.lic && x.lic !== y.lic) throw new Error('Ces deux fiches ont deux licences différentes : ce ne sont pas la même personne.');
      r.alias[y.k] = x.k;
    }
    if (Array.isArray(b.separer)) b.separer.forEach(c => { if (r.alias[c] === x.k) delete r.alias[c]; });
    if (b.fiche) {
      const t = (v, n) => String(v || '').trim().slice(0, n), f = fiches.find(y => y.id === x.id);
      const n = { last: t(b.fiche.last, 60), first: t(b.fiche.first, 60), licence: Palmares.licence(b.fiche.licence).slice(0, 20), club: t(b.fiche.club, 80) };
      if (!n.last) throw new Error('Écris le nom.');
      if (f && f.row.user_id) throw new Error('Ce joueur a un compte /RAM : lui seul change son nom, sa licence et son club.');
      if (n.licence && d.joueurs.some(y => y !== x && y.lic === n.licence)) throw new Error('Une autre fiche a déjà cette licence : réunis plutôt les deux fiches.');
      await uneFiche(Object.assign({ playerId: x.id, rank: x.pad }, n), owner);
      k = n.licence || x.lic ? 'l:' + (n.licence || x.lic) : Palmares.cleNom(n.last, n.first);
      if (k !== x.k) {   // l'ancienne clé mène à la nouvelle, et ce qui était réuni avec elle suit
        delete r.renoms[k]; r.renoms[x.k] = k;
        Object.keys(r.alias).forEach(c => { if (r.alias[c] === x.k) r.alias[c] = k; });
      }
    }
    await store.saveCoachSetting(owner, CLE, r);
    return { ok: true, k };
  });

  /* le 1er du mois : les juges-arbitres qui ont un tournoi à venir, ou joué depuis six mois */
  /* le téléphone et l'e-mail qu'un juge-arbitre a notés pour cette fiche, et dans quel tournoi (lib/coordonnees.js) */
  async function contact(owner, pl) {
    const l = [], nom = Palmares.cleNom(pl.last, pl.first), lic = Palmares.licence(pl.licence);
    (await extraits(owner)).forEach(t => t.js.forEach(j => {
      if (j.pid ? j.pid === pl.id : lic && j.lic ? j.lic === lic : Palmares.cleNom(j.l, j.f) === nom) l.push({ d: t.d, n: t.n, tel: j.tel, mail: j.mail });
    }));
    if (!l.length) return null;
    l.sort((a, b) => (a.d < b.d ? 1 : -1));
    return { tel: l.map(x => x.tel).find(Boolean), mail: l.map(x => x.mail).find(Boolean), ou: 'Inscrit à ' + l[0].n };
  }
  async function aPrevenir() {
    const depuis = new Date(Date.parse(jour() + 'T12:00Z') - 183 * 864e5).toISOString().slice(0, 10), o = new Set();
    (await store.listAllTournaments()).forEach(t => { const s = t.summary || {}; if (t.owner && !s.example && s.dateStart >= depuis && s.type !== 'animation') o.add(t.owner); });
    return [...o];
  }
  return { lire, classer, modifier, contact, aPrevenir };
}
module.exports = { createJoueurs, lirePadel };
