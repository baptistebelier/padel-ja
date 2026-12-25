/* =========================================================================
   RAM CLUB — données réelles des clubs (réseau social des clubs de tennis et de padel)
   - Un club = des éléments rangés par collection : publications, messages, groupes,
     rencontres, profils des adhérents… (le contenu de chaque élément est libre, en JSON)
   - Le serveur garde chaque club en mémoire et écrit chaque changement dans Supabase
     (tables ram_clubs, ram_members, ram_items) ou dans des fichiers en local.
   - Les appareils se synchronisent avec un numéro de version (rev) : « donne-moi ce qui a
     changé depuis la version N ».
   - Les modifications arrivent en petites opérations (patch) appliquées sur la dernière
     version : deux adhérents qui s'inscrivent en même temps ne s'écrasent pas.
   ========================================================================= */
'use strict';
const REGLES = require('../club/regles.js');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { clubBoards, memberProgress, deriveCounts, barRules, walletOf } = require('./ram-score');
const { cleanDeep, cleanText } = require('./securite');
/* au chargement : un texte neutralisé à tort (balise de mise en forme) est rétabli, et une balise dangereuse
   enregistrée avant le nettoyage du serveur n'atteint jamais les appareils */
const propre = d => (d && typeof d === 'object' && /<|&lt;/.test(JSON.stringify(d)) ? cleanDeep(d) : d);

const COLLS = ['conf', 'post', 'msg', 'chan', 'group', 'champ', 'rec', 'art', 'partner', 'comm', 'report', 'member', 'prefs', 'stats', 'claim', 'bar', 'order', 'redeem', 'eleve', 'seance', 'suivi', 'objectif', 'brouillon', 'cours', 'attente', 'journal', 'form', 'rep', 'tache', 'retro', 'carnet'];
const ROLES = ['bureau', 'coach', 'anim', 'mem'];
/* le rôle choisi sur le profil : son accès à l'appli, et ce qui s'affiche à côté du nom */
const FONCTIONS = { president: ['bureau', 'Président'], gerant: ['bureau', 'Gérant'], tresorier: ['bureau', 'Trésorier'], secretaire: ['bureau', 'Secrétaire'], bureau: ['bureau', 'Bureau'], coach: ['coach', 'Enseignant'], animateur: ['anim', 'Animateur'], mem: ['mem', ''],
  // membre du bureau qui enseigne aussi : tous les droits du bureau, l'étiquette « Enseignant »
  bureauens: ['bureau', 'Enseignant'] };
const MSG_WINDOW = 50;   // messages de chaque discussion envoyés à l'ouverture de l'appli
const HISTO_DAYS = 90;   // /Dojo : cours et séances envoyés à l'ouverture : les 90 derniers jours et tout ce qui est à venir
const POST_RECENT = 30, POST_DAYS = 90;   // publications envoyées à l'ouverture : les 30 dernières et celles des 90 derniers jours
/* quand une publication est arrivée sur le mur : le moment du partage s'il y en a eu un, sinon celui de sa création */
const surMurLe = d => Math.max(+(d && d.murAt) || 0, +(d && d.at) || 0);
/* une publication qui annonce une date à venir (événement, stage, partie, tournoi…) : toujours envoyée à l'ouverture */
function futureDate(d, today) {
  const look = (v, depth) => {
    if (typeof v === 'string') return /^\d{4}-\d{2}-\d{2}/.test(v) && v.slice(0, 10) >= today;
    if (depth > 2 || !v || typeof v !== 'object') return false;
    return Object.values(v).some(x => look(x, depth + 1));
  };
  return look(d, 0);
}
const idOk = id => typeof id === 'string' && /^[\w.-]{1,64}$/.test(id);
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/* saison sportive : de septembre à août (« 2026-2027 ») */
function seasonOf(d = new Date()) { const y = d.getFullYear(); return d.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; }

/* numéros de version croissants (microsecondes), même si deux écritures tombent dans la même milliseconde */
let lastRev = 0;
const nextRev = () => (lastRev = Math.max(Date.now() * 1000, lastRev + 1));

/* ---------------------------------------------------------------------
   Patch : liste d'opérations { p: chemin, t: set | unset | add | rm, v }
   add / rm : ajouter ou retirer une valeur d'une liste (sans doublon)
   --------------------------------------------------------------------- */
function applyPatch(data, patch) {
  const out = clone(isObj(data) ? data : {});
  for (const op of patch || []) {
    const p = op.p;
    if (!Array.isArray(p) || !p.length || p.some(k => typeof k !== 'string' || k === '__proto__' || k === 'constructor' || k === 'prototype')) throw new Error('chemin invalide');
    let o = out;
    for (const k of p.slice(0, -1)) { if (!isObj(o[k])) o[k] = {}; o = o[k]; }
    const k = p[p.length - 1];
    if (op.t === 'set') o[k] = clone(op.v);
    else if (op.t === 'unset') delete o[k];
    else if (op.t === 'add') { if (!Array.isArray(o[k])) o[k] = []; if (!o[k].some(x => JSON.stringify(x) === JSON.stringify(op.v))) o[k].push(clone(op.v)); }
    else if (op.t === 'rm') { if (Array.isArray(o[k])) o[k] = o[k].filter(x => JSON.stringify(x) !== JSON.stringify(op.v)); }
    else throw new Error('opération inconnue');
  }
  return out;
}
/* un patch qui ne touche que « moi » (ou mes enfants) : ma réponse, ma réaction, mon inscription… */
const selfOnly = (patch, keys) => { const K = [].concat(keys); return Array.isArray(patch) && patch.length > 0 && patch.every(op => (op.p || []).some(k => K.includes(k)) || ((op.t === 'add' || op.t === 'rm') && K.includes(op.v))); };
/* Ce qu'un adhérent peut toucher dans l'élément d'un autre : sa case à lui (réaction, vote, réponse,
   présence : « champ → ma clé → … »), ou s'ajouter / se retirer d'une liste ouverte (« j'y vais »,
   liste d'attente, demande pour une commission). Jamais le contenu (texte, titre, auteur, enseignant,
   capitaine, membres d'un groupe ou d'une commission), jamais une case qui n'est pas un tableau de réponses. */
const FIGES = ['by', 'at', 'kind', 'txt', 'title', 'body', 'id', 'coach', 'cap', 'tid', 'ref', 'del', 'name', 'desc', 'img', 'imgs', 'photos', 'date', 'time', 'places', 'price', 'tarif', 'cal', 'offre', 'once', 'ext', 'mem', 'lineup', 'st', 'parent', 'valid'];
const FIGES_PAR = { comm: ['resp'] };   // « resp » : le responsable d'une commission, mais les réponses des élèves d'un cours
const fige = (coll, k) => FIGES.includes(k) || (FIGES_PAR[coll] || []).includes(k);
const MAX_V = 4000;
function selfPatchOk(coll, before, patch, moi, opts = {}) {
  if (!Array.isArray(patch) || !patch.length) return false;
  const b = isObj(before) ? before : {};
  const at = p => p.reduce((o, k) => (isObj(o) ? o[k] : undefined), b);
  return patch.every(op => {
    const p = op.p || [];
    if (!Array.isArray(p) || !p.length) return false;
    if (op.v !== undefined && JSON.stringify(op.v).length > MAX_V) return false;
    const i = p.findIndex(k => moi.includes(k));
    if (i === 0) return false;
    if (i > 0) {
      // ma case dans un tableau de réponses : chaque étage avant ma clé est un objet (ou n'existe pas encore)
      if (fige(coll, p[0])) return false;
      for (let j = 1; j <= i; j++) { const n = at(p.slice(0, j)); if (n !== undefined && n !== null && !isObj(n)) return false; }
      return ['set', 'unset', 'add', 'rm'].includes(op.t);
    }
    // m'ajouter ou me retirer d'une liste
    if (!((op.t === 'add' || op.t === 'rm') && moi.includes(op.v))) return false;
    const cur = at(p);
    if (cur !== undefined && cur !== null && !Array.isArray(cur)) return false;
    const root = p[0];
    if (coll === 'group' && root === 'mem' && p.length === 1) {
      if (op.t === 'rm') return true;
      // un parent inscrit son enfant qui n'est encore dans aucun groupe (compte jeune tout juste créé) ; jamais soi-même
      return op.v !== moi[0] && typeof opts.sansGroupe === 'function' && opts.sansGroupe(op.v);
    }
    if (fige(coll, root)) return false;
    // « j'y vais » : seulement s'il reste une place (sinon, la liste d'attente)
    if (coll === 'post' && op.t === 'add' && root === 'play' && p[1] === 'in' && p.length === 2) {
      const y = b.play || {}, n = Array.isArray(y.in) ? y.in.length : 0;
      if (+y.places > 0 && n >= +y.places) return false;
    }
    return true;
  });
}

/* ---------------------------------------------------------------------
   Droits : qui peut écrire quoi
   ctx = { key, role, staff, bureau, mod, valid }
   - bureau : tout ; enseignant (staff) : groupes, cours, élèves, publications à son nom ou au nom du club,
     niveaux des adhérents ; animateur (mod) : publie au nom du club et modère publications et messages,
     sans réglages ni adhésions
   --------------------------------------------------------------------- */
/* membre (ou responsable) d'une commission du club */
function dansCommission(club, k) {
  let oui = false;
  club.items.forEach(it => { if (it.coll === 'comm' && !it.del && it.data && (it.data.resp === k || (it.data.mem || []).includes(k))) oui = true; });
  return oui;
}
/* formulaire clos : fermé à la main, ou date de clôture passée (heure de Paris) */
const formClos = (f, auj) => !f || !!f.clos || (!!f.fin && String(f.fin) < auj);
const parisAuj = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
function authorOf(club, ctx, coll, id, d) {
  if (!d) return false;
  const k = ctx.key, get = (c, i) => { const it = club.items.get(c + '/' + i); return it && !it.del ? it.data : null; };
  const capOf = tid => { const g = get('group', tid); return !!g && g.cap === k; };
  switch (coll) {
    case 'conf': return ctx.bureau;
    case 'post':
      if (ctx.bureau || ctx.mod) return true;
      if (ctx.staff && d.by === 'club') return true;
      if (d.by === k) return true;
      if (d.by === 'club' && (d.kind === 'result' || d.kind === 'match')) { const r = get('rec', d.rec); return !!r && capOf(r.tid); }
      if (d.by === 'club' && d.kind === 'teamfinal') return capOf(d.tid);
      return false;
    case 'msg': {
      if (ctx.staff || ctx.mod) return true;
      if (d.by !== k) return false;
      const cid = String(d.ref || '').startsWith('c:') ? String(d.ref).slice(2) : '', ch = cid && get('chan', cid);
      return !ch || REGLES.chanOuvert(ch, get('group', cid), [k].concat(ctx.kids || []));
    }
    case 'chan': case 'champ': case 'art': case 'partner': return ctx.staff;
    // formulaire : créé par un enseignant, un animateur, le bureau ou un membre d'une commission ; tenu par son auteur (et le bureau)
    case 'form': return ctx.bureau || (d.by === k && (ctx.staff || ctx.mod || dansCommission(club, k)));
    // réponse à un formulaire : seulement la sienne (ou celle de son enfant)
    case 'rep': return d.by === k || (ctx.kids || []).includes(d.by);
    case 'group': return ctx.staff || d.cap === k || d.coach === k;
    // /Dojo : cours particulier ou séance ponctuelle (Calendly, réservation…), tenu par l'équipe pédagogique
    case 'cours': case 'attente': return ctx.staff;   // attente : liste d'attente d'un créneau, écrite par le serveur (lib/reservation.js)
    case 'rec': return ctx.staff || capOf(d.tid);
    case 'comm': return ctx.staff || d.resp === k;
    case 'report': return ctx.staff || ctx.mod || d.by === k;   // un adhérent envoie son signalement ; seule l'équipe les lit (readable)
    case 'member': return ctx.staff || id === k || d.parent === k;
    case 'prefs': return id === k;
    case 'carnet': return !!d && d.by === k;   // carnet de parties : son auteur seul, jamais l'équipe du club
    case 'stats': return ctx.staff || id === k;
    case 'claim': return ctx.staff || d.by === k;
    // bar du club : la carte est tenue par le bureau ; une réservation, par son auteur (ou le parent d'un enfant)
    case 'bar': return ctx.bureau;
    case 'order': case 'redeem': return ctx.bureau || d.by === k || (ctx.kids || []).includes(d.by);
    // /Dojo : fiches élèves et séances tenues par les enseignants ; un élève (ou son parent) n'écrit
    // dans son suivi que ses propres messages et vidéos (vérifié dans checkOp : jamais le premier)
    case 'eleve': case 'seance': case 'brouillon': case 'objectif': return ctx.staff;   // objectif : tenu par l'équipe pédagogique, lu par l'élève (readable)   // brouillon : bilan préparé (par Claude), publié par l'enseignant
    // /Dojo : tableau façon Trello (colonnes et cartes) ; celui du club, tenu par toute l'équipe pédagogique ; le tableau perso, par son auteur seul
    case 'tache': return ctx.staff && (d.tab !== 'perso' || d.by === k);
    // /Dojo : rétroplanning d'un élève, tenu par l'équipe pédagogique ; l'élève n'y écrit que sa réponse (checkOp)
    case 'retro': return ctx.staff;
    case 'suivi': return ctx.staff || (d.by === k && [k].concat(ctx.kids || []).includes(d.to) && (d.k === 'msg' || d.k === 'video'));
  }
  return false;
}
/* ---------------------------------------------------------------------
   Journal des actions sensibles, lu par le bureau : suppression de ce qui n'est pas à soi,
   validation d'une adhésion, changement de classement d'un autre, trophée décerné,
   changement de rôle, retrait d'un adhérent. Écrit par le serveur seul (jamais par un appareil).
   --------------------------------------------------------------------- */
const QUOI = { form: 'un formulaire', post: 'une publication', msg: 'un message', group: 'un groupe', chan: 'une discussion', comm: 'une commission', rec: 'une rencontre', art: 'un article', partner: 'un partenaire', champ: 'un championnat', member: 'un profil', eleve: 'une fiche élève', cours: 'un cours', bar: 'un article du bar' };
const extrait = d => String((d && (d.title || d.name || d.n || d.txt || d.body)) || '').replace(/<[^>]*>|&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
function journalOf(ctx, ch) {
  if (!ch) return null;
  const { coll, id, before: b, after: a } = ch, base = { at: Date.now(), by: ctx.key, coll, id };
  if (b && !a) {
    if (!QUOI[coll] || (b.by && b.by === ctx.key) || (coll === 'member' && id === ctx.key)) return null;
    return Object.assign(base, { act: 'suppr', txt: `a supprimé ${QUOI[coll]}`, ex: extrait(b), auteur: b.by && b.by !== 'club' ? b.by : undefined });
  }
  if (coll === 'member' && a && id !== ctx.key && !(b && b.parent === ctx.key)) {
    const bb = b || {};
    if (JSON.stringify(bb.valid || '') !== JSON.stringify(a.valid || '')) return Object.assign(base, { act: 'valid', who: id, txt: a.valid ? `a validé l'adhésion ${a.valid}` : "a retiré la validation de l'adhésion" });
    const rk = d => [d.r || 'NC', d.pl != null ? 'P' + d.pl : '', d.pad || ''].filter(Boolean).join(' · ');
    if (b && rk(bb) !== rk(a)) return Object.assign(base, { act: 'rang', who: id, txt: `a changé le classement : ${rk(bb)} → ${rk(a)}` });
  }
  if (coll === 'stats' && id !== ctx.key) {
    const aw = d => ((d && Array.isArray(d.k)) ? d.k : []).filter(x => String(x).startsWith('award:'));
    const plus = aw(a).filter(x => !aw(b).includes(x)), moins = aw(b).filter(x => !aw(a).includes(x));
    if (plus.length || moins.length) return Object.assign(base, { act: 'trophee', who: id, txt: plus.length ? `a décerné ${plus.map(x => x.slice(6)).join(', ')}` : `a retiré ${moins.map(x => x.slice(6)).join(', ')}` });
  }
  return null;
}
/* bar : heure de Paris d'une date (« 2026-10-24 », 20) en millisecondes, quelle que soit l'heure du serveur */
function parisMs(iso, hour) {
  const [y, m, d] = String(iso).split('-').map(Number), guess = Date.UTC(y, m - 1, d, hour);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess)).map(x => [x.type, +x.value]));
  return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess);
}
/* réservations closes la veille à l'heure choisie par le club (20 h par défaut) */
function barDeadline(club, iso) {
  const info = (((club.items.get('conf/main') || {}).data || {}).info) || {}, cut = Number.isInteger(+info.barCut) ? +info.barCut : 20;
  return parisMs(iso, 0) - 24 * 3600000 + cut * 3600000;
}
/* ce qu'un adhérent peut lire : tout le club une fois son adhésion validée ;
   avant validation, seulement la fiche du club et son propre profil */
/* participants d'un groupe ou d'une séance ponctuelle : élèves (avec ou sans compte), enseignant, capitaine */
const inGroup = (g, keys) => !!g && [...(g.mem || []), ...(g.ext || []), g.coach, g.cap].some(k => k && keys.includes(k));
/* get(coll, id) : lire un autre élément du club (le groupe d'une séance) */
function readable(ctx, coll, id, d, get) {
  if (coll === 'prefs') return id === ctx.key;
  if (coll === 'carnet') return !!d && d.by === ctx.key;   // carnet de parties : son auteur seul, ni le bureau, ni un enseignant, ni un parent
  if (coll === 'attente') return false;   // le serveur seul s'en sert
  if (coll === 'journal') return !!ctx.bureau;   // journal des actions sensibles : le bureau seul
  // réponses à un formulaire : à celui qui répond, à l'auteur du formulaire et au bureau, jamais aux autres
  if (coll === 'rep') return !!d && (!!ctx.bureau || [ctx.key].concat(ctx.kids || []).includes(d.by) || (!!get && (get('form', d.f) || {}).by === ctx.key));
  if (coll === 'report') return ctx.staff || !!ctx.mod;
  if (coll === 'claim') return ctx.staff || (d && d.by === ctx.key);
  if (coll === 'order' || coll === 'redeem') return ctx.bureau || (!!d && (d.by === ctx.key || (ctx.kids || []).includes(d.by)));   // chacun ne voit que ses réservations
  // /Dojo : les fiches élèves restent à l'équipe pédagogique ; le suivi d'un élève, à lui, ses parents et ses enseignants
  if (coll === 'eleve' || coll === 'brouillon') return ctx.staff;
  if (coll === 'tache') return !!ctx.staff && (!d || d.tab !== 'perso' || d.by === ctx.key);   // tableau /Dojo : jamais lu par un adhérent ; le perso, par son auteur seul
  // rétroplanning : à l'élève et ses parents une fois proposé (jamais le brouillon), à toute l'équipe pédagogique
  if (coll === 'retro') return !!ctx.staff || (!!d && d.etat !== 'brouillon' && [ctx.key].concat(ctx.kids || []).includes(d.to));
  // objectifs et compétences : à l'élève, ses parents, et pour un objectif de groupe aux membres du groupe
  if (coll === 'objectif') return ctx.staff || (!!d && ([ctx.key].concat(ctx.kids || []).includes(d.to) || (!!d.g && !!get && inGroup(get('group', d.g), [ctx.key].concat(ctx.kids || [])))));
  if (coll === 'suivi') return ctx.staff || (!!d && [ctx.key].concat(ctx.kids || []).includes(d.to));
  if (!ctx.valid) return coll === 'conf' || ((coll === 'member' || coll === 'stats') && id === ctx.key);
  if (ctx.staff) return true;
  const mine = [ctx.key].concat(ctx.kids || []);
  // cours particulier ou séance ponctuelle (Calendly…) : seulement ses participants (et leurs parents)
  if (coll === 'cours' || (coll === 'group' && d && d.once)) return !!d && inGroup(d, mine);
  // séance d'un groupe (appel, thème) : les participants du groupe, et ceux notés à l'appel
  if (coll === 'seance') return !!d && (Object.keys(d.pres || {}).some(k => mine.includes(k)) || inGroup(get && (get('group', d.g) || get('cours', d.g)), mine));
  // discussion réglée (règle d'accès, ajouts et retraits à la main) : elle et ses messages, seulement à ceux qu'elle admet
  if (coll === 'chan') return !d || !get || REGLES.chanOuvert(d, get('group', id), mine);
  if (coll === 'msg' && d && get && String(d.ref || '').startsWith('c:')) {
    const cid = String(d.ref).slice(2), ch = get('chan', cid);
    return !ch || REGLES.chanOuvert(ch, get('group', cid), mine);
  }
  // publication ciblée (« Bureau uniquement », « Parents », âge, niveau…) : envoyée seulement à ceux qu'elle vise,
  // ainsi que ses commentaires ; son auteur la voit toujours
  if (coll === 'post' && d && d.rule) return d.by === ctx.key || viseMoi(ctx, d.rule, get);
  if (coll === 'msg' && d && get && String(d.ref || '').startsWith('p:')) {
    const p = get('post', String(d.ref).slice(2));
    return !p || !p.rule || p.by === ctx.key || d.by === ctx.key || viseMoi(ctx, p.rule, get);
  }
  return true;
}
/* mêmes règles que l'appli (ruleOk) et que les notifications (lib/pushnotif.js) ; l'équipe voit tout */
function viseMoi(ctx, rule, get) {
  if (!isObj(rule) || ctx.staff) return true;
  const v = (get && get('member', ctx.key)) || {}, naiss = v.bd ? new Date(v.bd) : null;
  const ans = naiss && !isNaN(naiss) ? (Date.now() - naiss) / (365.25 * 864e5) : 30, rg = x => REGLES.RANKS.indexOf(x);
  if (rule.pub === 'Bureau uniquement' || rule.pub === 'Équipe pédagogique') return false;
  if (rule.pub === 'Parents' && !(ctx.kids || []).length) return false;
  if ((rule.gen === 'Hommes' && v.g !== 'H') || (rule.gen === 'Femmes' && v.g !== 'F')) return false;
  if ((rule.age === 'Jeunes' && ans >= 18) || (rule.age === 'Adultes' && ans < 18)) return false;
  if ((rule.prat === 'Compétiteurs' && v.r === 'NC') || (rule.prat === 'Loisir' && v.r !== 'NC')) return false;
  if (rule.tn || rule.pd) {
    const t = Array.isArray(rule.tn) && rg(v.r) >= rule.tn[0] && rg(v.r) <= rule.tn[1], p = Array.isArray(rule.pd) && v.pl != null && v.pl >= rule.pd[0] && v.pl <= rule.pd[1];
    if (!t && !p) return false;
  }
  return true;
}
/* ce qu'un adhérent reçoit d'un élément lisible : sans le tarif, ni les liens de réservation, réservés à l'équipe pédagogique */
const PRIVATE = { group: ['tarif', 'cal', 'offre'], cours: ['tarif', 'cal', 'offre'] };
function shown(ctx, coll, d, get) {
  // formulaire anonyme : l'auteur et le bureau voient la réponse, jamais qui l'a donnée
  if (coll === 'rep' && d && get && (get('form', d.f) || {}).anon && ![ctx.key].concat(ctx.kids || []).includes(d.by)) {
    const o = Object.assign({}, d); delete o.by; return o;
  }
  const hide = !ctx.staff && PRIVATE[coll];
  if (!hide || !d || !hide.some(k => k in d)) return d;
  const o = Object.assign({}, d); hide.forEach(k => delete o[k]); return o;
}

/* vérifie et applique une opération ; renvoie l'élément modifié ou lève une erreur lisible */
function checkOp(club, ctx, op) {
  const { coll, id } = op || {};
  if (!COLLS.includes(coll) || !idOk(id)) throw new Error('élément invalide');
  const cur = club.items.get(coll + '/' + id), before = cur && !cur.del ? cur.data : null;
  // avant validation : seulement son profil, ses réglages et ses compteurs
  if (!ctx.valid && !((coll === 'member' || coll === 'prefs' || coll === 'stats') && id === ctx.key)) throw new Error('adhésion pas encore validée');
  let after = null;
  if (op.op === 'del') {
    if (!before) return null;
    if (!authorOf(club, ctx, coll, id, before) || coll === 'conf' || (coll === 'member' && !ctx.bureau && before.parent !== ctx.key)) throw new Error('suppression non autorisée');
    if (coll === 'post' && ctx.staff && !ctx.bureau && !ctx.mod && before.by !== ctx.key) throw new Error('un enseignant ne supprime que ses publications');
    // tournoi ou animation de /Pista : sa publication est tenue par le serveur, elle se retire depuis /Pista
    if (coll === 'post' && (before.kind === 'jatour' || before.kind === 'jaint')) throw new Error('un tournoi se retire depuis /Pista');
  } else if (op.op === 'put') {
    if (!isObj(op.data)) throw new Error('contenu invalide');
    after = clone(op.data);
    if (before && !authorOf(club, ctx, coll, id, before)) throw new Error('modification non autorisée');
    if (!authorOf(club, ctx, coll, id, after)) throw new Error('création non autorisée');
  } else if (op.op === 'patch') {
    if (!before && coll !== 'prefs' && coll !== 'stats') throw new Error('élément introuvable');
    after = applyPatch(before, op.patch);
    const own = authorOf(club, ctx, coll, id, before || after) && authorOf(club, ctx, coll, id, after);
    const moi = [ctx.key].concat(ctx.kids || []),
      // un cours réservé : ses participants y répondent (présent, absent), et rien d'autre
      reponse = coll === 'cours' && inGroup(before, moi) && Array.isArray(op.patch) && op.patch.every(x => ['resp', 'abs'].includes((x.p || [])[0]));
    // rétroplanning proposé : l'élève (ou son parent) accepte la version en cours ou demande une modification, rien d'autre
    if (coll === 'retro' && !own) {
      const r = after && after.rep, seul = Array.isArray(op.patch) && op.patch.length === 1 && op.patch[0].t === 'set' && (op.patch[0].p || []).length === 1 && op.patch[0].p[0] === 'rep';
      if (!seul || before.etat !== 'propose' || !moi.includes(before.to) || !isObj(r) || !['ok', 'modif'].includes(r.etat) || r.v !== before.v || !moi.includes(r.by)) throw new Error('modification non autorisée');
      const txt = String(r.txt || '').slice(0, 600);
      if (r.etat === 'modif' && !txt.trim()) throw new Error('Dis ce que tu veux changer.');
      after = Object.assign(clone(before), { rep: { etat: r.etat, v: before.v, by: r.by, at: Date.now(), txt }, etat: r.etat === 'ok' ? 'accepte' : 'modif' });
      return cleanDeep(after);
    }
    const sansGroupe = k => {
      if (!(ctx.kids || []).includes(k)) return false;
      let dans = false;
      club.items.forEach(it => { if (it.coll === 'group' && !it.del && it.data && !it.data.once && (it.data.mem || []).includes(k)) dans = true; });
      return !dans;
    };
    if (!own && !((reponse || ['post', 'msg', 'rec', 'group', 'comm'].includes(coll)) && selfPatchOk(coll, before, op.patch, moi, { sansGroupe }))) throw new Error('modification non autorisée');
  } else throw new Error('opération inconnue');
  // réservation au bar par un adhérent : article réservable, moment prévu, avant la date limite ;
  // nom et prix repris de la carte (jamais ceux envoyés par l'appareil) ; « servie » : seulement le bureau
  if (coll === 'order' && !ctx.bureau) {
    if (before && before.st === 'servi') throw new Error('commande déjà servie');
    if (before && Date.now() > barDeadline(club, before.date)) throw new Error('réservations closes pour ce jour');
    if (after) {
      const it = club.items.get('bar/' + after.item), bar = it && !it.del ? it.data : null;
      if (!bar || bar.on === false || !bar.resa) throw new Error('cet article ne se réserve pas');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(after.date)) || !['midi', 'soir'].includes(after.moment) || !(Array.isArray(bar.moments) ? bar.moments : ['midi', 'soir']).includes(after.moment)) throw new Error('jour ou moment invalide');
      if (!(Number.isInteger(after.qty) && after.qty >= 1 && after.qty <= 20)) throw new Error('quantité invalide');
      if (!['ok', 'annule'].includes(after.st || 'ok')) throw new Error('seul le club marque une commande servie');
      if (Date.now() > barDeadline(club, after.date)) throw new Error('réservations closes pour ce jour');
      after.name = String(bar.name || '').slice(0, 80); after.price = String(bar.price || '').slice(0, 20); after.note = String(after.note || '').slice(0, 140);
    }
  }
  // bon d'échange (points bar) : article échangeable, prix en points de la carte, solde suffisant ;
  // « remis » : seulement le bureau ; un bon remis ne s'annule plus
  if (coll === 'redeem' && !ctx.bureau) {
    if (before && before.st === 'remis') throw new Error('bon déjà remis au bar');
    if (op.op === 'del' && before) throw new Error('un bon s’annule, il ne se supprime pas');
    if (after) {
      const it = club.items.get('bar/' + after.item), bar = it && !it.del ? it.data : null;
      if (!bar || bar.on === false || !(+bar.pts > 0)) throw new Error('cet article ne s’échange pas contre des points');
      if (!['ok', 'annule'].includes(after.st || 'ok')) throw new Error('seul le club remet un bon');
      if (before && before.st === 'annule' && after.st !== 'annule') throw new Error('bon annulé');
      after.pts = +bar.pts; after.name = String(bar.name || '').slice(0, 80); after.by = before ? before.by : after.by;
      if (after.st !== 'annule' && !(before && before.st === 'ok')) {
        const w = walletOf(club.items, after.by, barRules(club.items));
        if (w.balance < after.pts) throw new Error('pas assez de points bar');
      }
    }
  }
  // formulaire : un titre, 40 questions au plus, des types connus ; l'auteur ne change jamais
  if (coll === 'form' && after) {
    if (before && before.by) after.by = before.by;
    const TYPES = ['court', 'long', 'unique', 'multi', 'date', 'nombre', 'ouinon'];
    if (!String(after.title || '').trim()) throw new Error('un formulaire a un titre');
    if (!Array.isArray(after.qs) || !after.qs.length || after.qs.length > 40) throw new Error('entre 1 et 40 questions');
    after.title = String(after.title).slice(0, 120); after.desc = String(after.desc || '').slice(0, 2000);
    after.qs = after.qs.map((q, i) => ({ id: String((q && q.id) || 'q' + i).slice(0, 20), t: TYPES.includes(q && q.t) ? q.t : 'court', q: String((q && q.q) || '').slice(0, 300), o: Array.isArray(q && q.o) ? q.o.slice(0, 20).map(x => String(x).slice(0, 120)) : [], req: !!(q && q.req) }));
  }
  // carnet de parties : seulement les champs connus, bornés
  if (coll === 'carnet' && after) {
    const l = (x, n, t) => (Array.isArray(x) ? x : []).filter(v => typeof v === 'string' && v).slice(0, n).map(v => v.slice(0, t)), a = after;
    if (!/^\d{4}-\d\d-\d\d$/.test(a.d || '') || a.d > parisAuj() || (a.g != null && ![0, 1].includes(a.g)) || ['re', 'dif', 'int'].some(k => a[k] != null && ![0, 1, 2, 3, 4].includes(a[k])) || (a.jeu != null && ![0, 1, 2].includes(a.jeu)) || !/^(\d{1,2}-\d{1,2}( |$)){0,5}$/.test(a.sc || '')) throw new Error('partie à vérifier : date, score ou ressenti');
    after = { by: ctx.key, at: Date.now(), d: a.d, h: String(a.h || '').slice(0, 12), sport: a.sport === 'Tennis' ? 'Tennis' : 'Padel', dur: Math.min(600, Math.max(0, Math.round(+a.dur) || 0)), avec: l(a.avec, 1, 60), contre: l(a.contre, 2, 60), sc: String(a.sc || '').trim(), plus: l(a.plus, 12, 30), moins: l(a.moins, 12, 30), x: String(a.x || '').slice(0, 500), ...(a.g != null ? { g: a.g } : {}), ...Object.fromEntries(['re', 'dif', 'int', 'jeu'].filter(k => a[k] != null).map(k => [k, a[k]])), ...(Array.isArray(a.sa) && a.sa.length ? { sa: a.sa.slice(0, 5).map(v => (typeof v === 'string' ? v.slice(0, 60) : '')) } : {}), ...(a.p ? { p: String(a.p).slice(0, 60) } : {}) };
  }
  // réponse : une par adhérent et par formulaire, tant que le formulaire est ouvert, à son nom (ou celui de son enfant)
  if (coll === 'rep' && after) {
    const it = club.items.get('form/' + after.f), f = it && !it.del ? it.data : null;
    if (!f) throw new Error('formulaire introuvable');
    if (formClos(f, parisAuj())) throw new Error('formulaire clos');
    if (id !== after.f + '.' + after.by) throw new Error('une réponse par adhérent');
    if (before && before.by !== after.by) throw new Error('modification non autorisée');
    if (String(f.cible || '').startsWith('comm:')) {
      const c = club.items.get('comm/' + String(f.cible).slice(5)), cd = c && !c.del ? c.data : {};
      if (!(cd.resp === after.by || (cd.mem || []).includes(after.by))) throw new Error('formulaire réservé à une commission');
    }
    const a = isObj(after.a) ? after.a : {}, propre = {};
    f.qs.forEach(q => {
      const v = a[q.id];
      if (v == null || v === '') return;
      propre[q.id] = Array.isArray(v) ? v.slice(0, 20).map(x => String(x).slice(0, 200)) : String(v).slice(0, q.t === 'long' ? 4000 : 500);
    });
    after.a = propre; after.at = Date.now();
  }
  // suivi /Dojo : seul l'enseignant ouvre la conversation ; l'élève répond ensuite (texte ou vidéo)
  if (coll === 'suivi' && after && !ctx.staff) {
    let opened = false;
    club.items.forEach(it => { if (it.coll === 'suivi' && !it.del && it.data && it.data.to === after.to && it.data.by !== after.to && !(ctx.kids || []).concat(ctx.key).includes(it.data.by)) opened = true; });
    if (!opened) throw new Error("seul l'enseignant commence la conversation");
    after.txt = String(after.txt || '').slice(0, 4000); if (after.url) after.url = String(after.url).slice(0, 500);
  }
  // publication par niveaux : l'heure d'inscription décide de la fourchette validée ; c'est le serveur qui la donne
  if (coll === 'post' && after && after.kind === 'niveaux' && after.nv && after.nv.at && typeof after.nv.at === 'object') {
    const old = (before && before.nv && before.nv.at) || {}, now = Date.now();
    for (const [k, m] of Object.entries(after.nv.at)) {
      if (!m || typeof m !== 'object') continue;
      for (const d of Object.keys(m)) if (!(old[k] && old[k][d] === m[d])) m[d] = now;
    }
  }
  if (coll === 'member' && ctx.staff && !ctx.bureau && before && id !== ctx.key && before.parent !== ctx.key && !(ctx.kids || []).includes(id)) {
    const NIVEAU = ['r', 'pl', 'tn', 'pad', 'nv', 'valid', 'req', 'id'];
    const touche = [...new Set(Object.keys(before).concat(Object.keys(after || {})))].filter(k => !k.startsWith('_') && JSON.stringify(before[k]) !== JSON.stringify((after || {})[k]));
    if (touche.some(k => !NIVEAU.includes(k))) throw new Error("un enseignant ne modifie que le niveau d'un adhérent");
  }
  // la validation d'une adhésion (saison) ne se donne pas soi-même
  if (coll === 'member' && !ctx.bureau && JSON.stringify((before || {}).valid || '') !== JSON.stringify((after || {}).valid || '')) {
    if (!(ctx.staff && after && after.valid)) throw new Error('seul le bureau valide une adhésion');
  }
  // étiquettes d'un adhérent (Bénévole, Capitaine…) : données par le bureau seul ; pour tout autre, elles restent ce qu'elles étaient
  if (coll === 'member' && after) {
    if (!ctx.bureau) { if (before && before.tags) after.tags = clone(before.tags); else delete after.tags; }
    else if (after.tags != null) { after.tags = Array.isArray(after.tags) ? [...new Set(after.tags.map(x => String(x).slice(0, 40)))].slice(0, 8) : []; if (!after.tags.length) delete after.tags; }
  }
  // trophées décernés (« award:… ») : seuls le bureau et les enseignants les donnent ou les retirent
  if (coll === 'stats' && !ctx.staff) {
    const aw = d => JSON.stringify(((d && Array.isArray(d.k)) ? d.k : []).filter(x => String(x).startsWith('award:')).sort());
    if (aw(before) !== aw(after)) throw new Error('seul le club décerne un trophée');
  }
  // compteur de mises à jour du classement (trophée « Classement à jour ») : tenu par le serveur,
  // une mise à jour comptée par jour au plus, impossible à modifier depuis un appareil
  // fiche joueur /Pista rattachée (« _ja ») : écrite seulement par le serveur (rattachement vérifié), jamais par un appareil
  // aussi la fiche élève (/Dojo) : la fiche personne commune n'est rattachée que par le serveur (lib/fiches.js)
  if ((coll === 'member' || coll === 'eleve') && after) { if (before && before._ja) after._ja = before._ja; else delete after._ja; }
  // date de création de la fiche élève : posée par le serveur, jamais changée par un appareil (sert à réunir les doublons)
  if (coll === 'eleve' && after) { if (!before) after.cree = Date.now(); else if (before.cree) after.cree = before.cree; else delete after.cree; }
  // niveau certifié : donné par un enseignant ou le bureau à un autre adhérent (niveau padel « pl », niveau tennis « tn ») ;
  // un niveau que l'adhérent change lui-même n'est plus certifié ; jamais écrit par un appareil
  if (coll === 'member' && after) {
    const b = before || {}, cert = Object.assign({}, b.cert || {});
    for (const f of ['pl', 'tn']) {
      if (JSON.stringify(b[f] == null ? null : b[f]) === JSON.stringify(after[f] == null ? null : after[f])) continue;
      if (ctx.staff && id !== ctx.key && after[f] != null && after[f] !== '') cert[f] = { by: ctx.key, at: Date.now(), v: JSON.stringify(after[f]) };
      else delete cert[f];
    }
    if (Object.keys(cert).length) after.cert = cert; else delete after.cert;
  }
  if (coll === 'member' && after) {
    const b = before || {}, rankOf = d => JSON.stringify([d.r || '', d.pad || '', d.pl || 0]);
    after._rk = +b._rk || 0; after._rkd = b._rkd || '';
    const today = new Date().toISOString().slice(0, 10);
    if (before && rankOf(b) !== rankOf(after) && after._rkd !== today) { after._rk++; after._rkd = today; }
    if (!after._rk) { delete after._rk; delete after._rkd; }
  }
  // aucun texte reçu d'un appareil ne devient du code dans la page des autres (balise, gestionnaire, lien javascript:)
  return after && cleanDeep(after);
}

/* ---------------------------------------------------------------------
   Stockage : fichiers (local, tests) ou Supabase (en ligne)
   --------------------------------------------------------------------- */
function fileBackend(dir) {
  const D = path.join(dir, 'ramclub');
  fs.mkdirSync(D, { recursive: true });
  const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch (e) { return d; } };
  const write = (f, o) => { const p = path.join(D, f); fs.writeFileSync(p + '.tmp', JSON.stringify(o)); fs.renameSync(p + '.tmp', p); };
  const safe = s => String(s).replace(/[^\w-]/g, '');
  return {
    kind: 'fichiers',
    async clubs() { return read('clubs.json', []); },
    async saveClub(c) { write('clubs.json', read('clubs.json', []).filter(x => x.id !== c.id).concat([c])); },
    async members() { return read('members.json', []); },
    async saveMember(m) { write('members.json', read('members.json', []).filter(x => !(x.club_id === m.club_id && x.user_id === m.user_id)).concat([m])); },
    async deleteMember(clubId, userId) { write('members.json', read('members.json', []).filter(x => !(x.club_id === clubId && x.user_id === userId))); },
    async items(clubId) { return read('items-' + safe(clubId) + '.json', []); },
    async memberRows() { return read('clubs.json', []).flatMap(c => read('items-' + safe(c.id) + '.json', []).filter(r => r.coll === 'member').map(r => ({ club_id: c.id, id: r.id, deleted: !!r.deleted, data: r.data }))); },
    async saveItems(clubId, rows) {
      const f = 'items-' + safe(clubId) + '.json', all = read(f, []), key = r => r.coll + '/' + r.id;
      const m = new Map(all.map(r => [key(r), r])); rows.forEach(r => m.set(key(r), r)); write(f, [...m.values()]);
    }
  };
}
function supabaseBackend(url, key) {
  const base = url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '') + '/rest/v1/';
  const H = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) H.Authorization = 'Bearer ' + key;
  async function q(method, table, query, body, extra) {
    const r = await fetch(base + table + (query ? '?' + query : ''), { method, headers: Object.assign({}, H, extra || {}), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Supabase ${method} ${table} : ${r.status} ${await r.text()}`);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const enc = encodeURIComponent, merge = { Prefer: 'resolution=merge-duplicates,return=minimal' };
  const all = async (t, query) => { const out = []; for (let o = 0; ; o += 1000) { const rows = await q('GET', t, query, null, { Range: o + '-' + (o + 999) }); out.push(...rows); if (rows.length < 1000) return out; } };
  return {
    kind: 'supabase',
    async clubs() { return all('ram_clubs', 'select=*&order=id.asc'); },
    async saveClub(c) { await q('POST', 'ram_clubs', 'on_conflict=id', c, merge); },
    async members() { return all('ram_members', 'select=*&order=club_id.asc'); },
    async saveMember(m) { await q('POST', 'ram_members', 'on_conflict=club_id,user_id', m, merge); },
    async deleteMember(clubId, userId) { await q('DELETE', 'ram_members', 'club_id=eq.' + enc(clubId) + '&user_id=eq.' + enc(userId)); },
    // élèves, cours et séances vivent dans les tables /Dojo (supabase-coach-reference.sql) ; la vue et la fonction réunissent tout
    async items(clubId) { return all('ram_items_v', 'select=coll,id,data,rev,deleted&order=rev.asc,coll.asc,id.asc&club_id=eq.' + enc(clubId)); },
    // profils des adhérents de tous les clubs, réduits à ce que la recherche des joueurs utilise
    async memberRows() {
      const rows = await all('ram_items', 'select=club_id,id,deleted,n:data->>n,lic:data->>lic,pad:data->>pad,ja:data->>_ja,req:data->>req&coll=eq.member&order=club_id.asc,id.asc');
      return rows.map(r => ({ club_id: r.club_id, id: r.id, deleted: !!r.deleted, data: { n: r.n, lic: r.lic, pad: r.pad, _ja: r.ja, req: r.req && r.req !== '0' ? 1 : 0 } }));
    },
    // un lot, une transaction : tout est enregistré, ou rien
    async saveItems(clubId, rows) { if (rows.length) await q('POST', 'rpc/ram_save_items', '', { p_club: clubId, p_rows: rows }); }
  };
}

/* ---------------------------------------------------------------------
   Le service : clubs gardés en mémoire, écriture immédiate dans le stockage
   --------------------------------------------------------------------- */
function createRamClub(dataDir, opts = {}) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  const db = opts.backend || (url && key ? supabaseBackend(url, key) : fileBackend(dataDir));
  let clubs = null, members = null;                 // listes complètes (petites), chargées une fois
  /* clubs chargés à la demande : un club n'est en mémoire que lorsqu'on s'en sert, puis libéré
     (au-delà de RAM_CLUBS_MAX clubs, ou 30 min sans usage ni appareil connecté) */
  const cache = new Map();                           // club_id → { id, items: Map, rev }
  const used = new Map(), loading = new Map();
  const MAX_CLUBS = +process.env.RAM_CLUBS_MAX || 200, IDLE = 30 * 60000;
  /* index léger des adhérents de tous les clubs (nom, licence, classement…) : la recherche des joueurs
     depuis /Pista ne charge aucun club */
  const index = new Map();                           // club_id → Map(clé → { n, lic, pad, _ja, req })
  // photo et e-mail montrés dans les listes de propositions : seulement l'e-mail que l'adhérent partage, jamais pour un compte jeune
  const vitrine = d => (d.parent ? {} : { ph: typeof d.photo === 'string' && d.photo.length < 400 && !d.photo.startsWith('data:') ? d.photo : '', ml: d.ct && typeof d.ct.mail === 'string' ? d.ct.mail.slice(0, 120) : '' });
  const indexSet = (clubId, key, d) => { if (!index.has(clubId)) index.set(clubId, new Map()); if (d) index.get(clubId).set(key, { n: d.n, lic: d.lic, pad: d.pad, _ja: d._ja, req: d.req, ...vitrine(d) }); else index.get(clubId).delete(key); };
  /* écritures une par une, club par club : jamais deux patchs mêlés dans un club, et un club chargé
     (gros import, beaucoup d'activité) ne fait plus attendre les autres */
  const queues = new Map();                          // club_id → { p: dernière écriture, n: en attente }
  function serialFor(id, fn) {
    let q = queues.get(id);
    if (!q) { q = { p: Promise.resolve(), n: 0 }; queues.set(id, q); }
    q.n++;
    const run = q.p.then(() => fn());
    q.p = run.then(() => {}, () => {}).then(() => { if (--q.n === 0 && queues.get(id) === q) queues.delete(id); });
    return run;
  }
  const serial = fn => serialFor('', fn);            // la liste des clubs elle-même (création, rattachement)
  /* appareils connectés en direct, par club : prévenus à chaque changement (comme une messagerie) */
  const listeners = new Map();                       // club_id → Set(fonction)
  const emit = (clubId, rev) => {
    const l = listeners.get(clubId); if (l) l.forEach(fn => { try { fn(rev); } catch (e) {} });
    changeHooks.forEach(fn => { try { fn(clubId); } catch (e) {} });
  };
  const typers = new Map();   // espace → écouteurs du signal « est en train d'écrire » (rien n'est enregistré)
  // administrateur de l'appli (fixé par le serveur) : tous les droits dans les clubs dont il fait partie
  let isSuper = () => false;
  const changeHooks = [], opsHooks = [];   // changeHooks : le serveur est prévenu de chaque changement (adhésions, progression) ; opsHooks : le détail de chaque changement (notifications sur le téléphone)
  const tellOps = (clubId, actor, changes) => { if (changes.length) opsHooks.forEach(fn => { try { fn(clubId, actor, changes); } catch (e) {} }); };

  let booting = null;
  const boot = () => (booting = booting || (async () => {
    clubs = await db.clubs(); const rows = await db.members(); members = []; rows.forEach(addMember);
    // index des adhérents : en cas d'échec, l'appli fonctionne quand même (seule la recherche depuis /Pista est vide)
    (await (db.memberRows ? db.memberRows().catch(e => { console.error('/Buvette : index des adhérents', e.message); return []; }) : [])).forEach(r => { if (!r.deleted && r.data) indexSet(r.club_id, r.id, r.data); });
  })().catch(e => { booting = null; throw e; }));
  async function club(id) {
    await boot();
    if (!clubs.some(c => c.id === id)) return null;
    used.set(id, Date.now());
    if (cache.has(id)) return cache.get(id);
    // deux demandes en même temps : un seul chargement
    if (!loading.has(id)) loading.set(id, db.items(id).then(rows => {
      const c = { id, items: new Map(rows.map(r => [r.coll + '/' + r.id, { coll: r.coll, id: r.id, data: propre(r.data), rev: +r.rev, del: !!r.deleted }])), rev: 0 };
      c.items.forEach(it => { c.rev = Math.max(c.rev, it.rev); lastRev = Math.max(lastRev, it.rev); });
      cache.set(id, c);
      return c;
    }).finally(() => loading.delete(id)));
    return loading.get(id);
  }
  /* libérer les clubs inutilisés (jamais un club dont un appareil est connecté en direct) */
  function sweep(force) {
    const now = Date.now(), idle = [...cache.keys()].filter(id => !listeners.has(id)).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
    let over = cache.size - MAX_CLUBS;
    for (const id of idle) if (queues.has(id)) continue; else if (over-- > 0 || now - (used.get(id) || 0) > IDLE || (force && force.includes(id))) { cache.delete(id); used.delete(id); }
  }
  const sweeper = setInterval(() => sweep(), 5 * 60000);
  if (sweeper.unref) sweeper.unref();
  /* adhésions indexées par club et par compte : aucune requête ne parcourt plus celles de tous les clubs */
  const byClub = new Map(), byUser = new Map();
  const idxPush = (map, k, m) => { if (!map.has(k)) map.set(k, []); map.get(k).push(m); };
  const idxDrop = (map, k, m) => { const l = map.get(k); if (!l) return; const i = l.indexOf(m); if (i >= 0) l.splice(i, 1); if (!l.length) map.delete(k); };
  const inClub = id => byClub.get(id) || [], ofUser = id => byUser.get(id) || [];
  function addMember(m) { members.push(m); idxPush(byClub, m.club_id, m); if (m.user_id) idxPush(byUser, m.user_id, m); }
  function dropMember(m) { const i = members.indexOf(m); if (i >= 0) members.splice(i, 1); idxDrop(byClub, m.club_id, m); if (m.user_id) idxDrop(byUser, m.user_id, m); }
  const memberOf = (clubId, userId) => inClub(clubId).find(m => m.user_id === userId) || null;
  /* calculs sur tout le club (scores, compteurs, points, parents), faits une seule fois par version du club
     et partagés par tous les appareils : refaits seulement quand le club change (rev) */
  function memo(c, name, key, fn) {
    if (!c.memo || c.memo.rev !== c.rev) c.memo = { rev: c.rev, v: new Map() };
    const k = name + '|' + key;
    if (!c.memo.v.has(k)) c.memo.v.set(k, fn());
    return c.memo.v.get(k);
  }
  const kidsOf = c => memo(c, 'kids', '', () => {
    const out = new Map();
    c.items.forEach(it => { if (it.coll === 'member' && !it.del && it.data && it.data.parent) { if (!out.has(it.data.parent)) out.set(it.data.parent, []); out.get(it.data.parent).push(it.id); } });
    return out;
  });
  /* scores et compteurs du club, avec la version où ils ont changé pour la dernière fois (at) :
     un appareil déjà à jour ne les reçoit plus à chaque synchronisation */
  /* classements (« board ») : de la saison du club et depuis toujours, sans ceux qui ont choisi de ne pas y apparaître ;
     profils complets (« profils ») : vérifiés ici sur le vrai profil, pour le trophée « Carte d'identité » */
  const derivedOf = (c, clubId) => memo(c, 'derived', '', () => {
    const roles = Object.fromEntries(inClub(clubId).map(x => [x.key, x.role]));
    const counts = deriveCounts(c.items), prog = memberProgress(c.items, roles, { counts }), scores = {}, profils = [];
    for (const k of Object.keys(prog)) { scores[k] = prog[k].points; if (prog[k].trophies.profil) profils.push(k); }
    const season = ((c.items.get('conf/main') || {}).data || {}).season || seasonOf();
    const board = clubBoards(c.items, scores, season);
    const j = JSON.stringify([counts, scores, profils, board]), prev = c.derivedPrev;
    c.derivedPrev = { j, at: prev && prev.j === j ? prev.at : c.rev };
    return { counts, scores, profils, board, at: c.derivedPrev.at };
  });
  function ctxOf(c, m) {
    const conf = (c.items.get('conf/main') || {}).data || {}, me = (c.items.get('member/' + m.key) || {}).data || {};
    const sup = !!m.user_id && isSuper(m.user_id);
    const staff = sup || m.role === 'bureau' || m.role === 'coach', mod = !sup && m.role === 'anim';
    const kids = (kidsOf(c).get(m.key) || []).slice();
    return { key: m.key, role: sup ? 'bureau' : m.role, staff, bureau: sup || m.role === 'bureau', mod, sup, valid: staff || mod || (!!conf.season && me.valid === conf.season), kids };
  }
  /* groupes de discussion : pour chacun, le moment jusqu'où tous les autres membres (avec un compte) ont lu,
     et jusqu'où leurs appareils ont reçu ({ lus, recus }) */
  function readsOf(c, clubId, myKey) {
    const conf = (c.items.get('conf/main') || {}).data || {}, get = (coll, i) => { const it = c.items.get(coll + '/' + i); return it && !it.del ? it.data : null; };
    const acc = inClub(clubId).filter(x => x.user_id && x.key !== myKey && (x.role === 'bureau' || x.role === 'coach' || (!!conf.season && (get('member', x.key) || {}).valid === conf.season)));
    const lus = {}, recus = {}, dernier = l => { const x = Array.isArray(l) ? l[l.length - 1] : null; return Array.isArray(x) ? +x[0] || 0 : 0; };
    c.items.forEach(it => {
      if (it.coll !== 'chan' || it.del || !it.data) return;
      const g = get('group', it.id), keys = g ? new Set([...(g.mem || []), g.coach, g.cap].filter(Boolean)) : null;
      const who = acc.filter(x => (REGLES.chanRegle(it.data) ? x.role === 'bureau' || x.role === 'coach' || REGLES.chanOuvert(it.data, g, [x.key]) : !keys || keys.has(x.key)));
      if (!who.length) return;
      const l = who.map(x => { const p = get('prefs', x.key) || {}, lu = +((p.read || {})[it.id]) || 0; return [lu, Math.max(lu, dernier((p.dl || {})[it.id]))]; });
      lus[it.id] = Math.min(...l.map(x => x[0]));
      recus[it.id] = Math.min(...l.map(x => x[1]));
    });
    return { lus, recus };
  }
  async function write(clubId, c, list) {
    const rows = list.map(it => ({ coll: it.coll, id: it.id, data: it.data, rev: it.rev, deleted: it.del }));
    await db.saveItems(clubId, rows);
  }
  function put(c, coll, id, data) {
    if (data && typeof data === 'object') data.id = id;   // l'appli retrouve chaque élément par son id
    const it = { coll, id, data, rev: nextRev(), del: data == null }; c.items.set(coll + '/' + id, it); c.rev = Math.max(c.rev, it.rev);
    if (coll === 'member' && c.id) indexSet(c.id, id, data);
    return it; }

  /* code d'entrée du club : sigle + 4 chiffres (« TPC-4821 ») */
  function newCode(short) {
    const s = String(short || 'CLUB').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CLUB';
    for (;;) { const code = s + '-' + crypto.randomInt(1000, 10000); if (!clubs.some(c => c.code === code)) return code; }
  }
  const newId = () => crypto.randomBytes(8).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
  const profile = (who, extra) => Object.assign({ n: who.name || 'Adhérent', r: 'NC', team: '', fol: 0, g: who.g || 'H', bd: '', res: [], pres: [] }, extra);
  let garde = opts.garde || null;

  return {
    /* contrôle des offres, posé par le serveur (lib/offres.js) */
    setGarde(fn) { garde = fn; },
    /* l'offre /Buvette d'un club (niveau, date de fin) : écrite par le serveur seulement, après un paiement */
    setOffre(clubId, offre) {
      return serialFor(clubId, async () => {
        const c = await club(clubId); if (!c) throw new Error('Club introuvable');
        const conf = clone((c.items.get('conf/main') || {}).data || {});
        conf.offre = offre;
        const it = put(c, 'conf', 'main', conf);
        await write(clubId, c, [it]); emit(clubId, c.rev);
        return conf.offre;
      });
    },
    kind: db.kind,
    seasonOf,
    /* les clubs dont je suis membre */
    /* nouveautés de chacun de mes clubs depuis ma dernière visite (since : { espace: date }) :
       publications des autres et messages des groupes où je suis (ou mes enfants) */
    async badges(userId, since) {
      await boot();
      const out = {}, week = Date.now() - 7 * 864e5;
      for (const m of ofUser(userId)) {
        const c = await club(m.club_id); if (!c) continue;
        const ctx = ctxOf(c, m); if (!ctx.valid) continue;
        const t0 = Math.max(week, +((since || {})[m.club_id]) || 0), mine = [ctx.key, ...ctx.kids];
        const get = (coll, i) => { const it = c.items.get(coll + '/' + i); return it && !it.del ? it.data : null; };
        const inChan = id => { const ch = get('chan', id); if (!ch) return false; const g = get('group', id); if (REGLES.chanRegle(ch)) return ctx.staff || REGLES.chanOuvert(ch, g, mine); return !g || [...(g.mem || []), g.coach, g.cap].some(k => mine.includes(k)); };
        let n = 0;
        c.items.forEach(it => {
          const d = it.data; if (it.del || !d || !(+d.at > t0) || mine.includes(d.by) || mine.includes(d.wr)) return;
          if (it.coll === 'post' && d.kind !== 'ad') n++;
          else if (it.coll === 'msg' && String(d.ref || '').startsWith('c:') && inChan(String(d.ref).slice(2))) n++;
        });
        out[m.club_id] = Math.min(n, 99);
      }
      return out;
    },
    async myClubs(userId) {
      await boot();
      return ofUser(userId).map(m => { const c = clubs.find(x => x.id === m.club_id) || {}; return { id: m.club_id, name: c.name, code: m.role === 'bureau' ? c.code : undefined, role: m.role, key: m.key }; });
    },
    /* créer un club : le créateur est au bureau, deux groupes de discussion sont prêts */
    create(user, b) {
      return serial(async () => {
        await boot();
        const name = String(b.name || '').trim().slice(0, 60), short = String(b.short || '').trim().toUpperCase().slice(0, 4);
        if (name.length < 2) throw new Error('Indiquez le nom du club.');
        if (ofUser(user.id).filter(m => m.role === 'bureau').length >= 5) throw new Error('Vous gérez déjà 5 clubs.');
        const id = newId(), code = newCode(short || name), now = Date.now(), season = seasonOf();
        const row = { id, code, name, created_by: user.id, created_at: now };
        if (b.clubId) row.club_id = b.clubId;   // club du référentiel commun (lib/clubs.js), choisi par le serveur
        await db.saveClub(row); clubs.push(row);
        const m = { club_id: id, user_id: user.id, key: 'u' + newId(), role: 'bureau', created_at: now };
        await db.saveMember(m); addMember(m);
        const c = { id, items: new Map(), rev: 0 }; cache.set(id, c); used.set(id, now);
        const list = [
          put(c, 'conf', 'main', { name, short: short || name.slice(0, 3).toUpperCase(), label: name, dark: true, accent: '#E0F50A', hot: '#F5104C', season,
            info: { courts: 0, pistes: 0, members: 0, joined: 1, house: '', secr: '', addr: '', shop: '', book: '', pay: '', code, mods: { actus: true, comm: true } }, form: [] }),
          put(c, 'chan', 'annonces', { g: 'club', name: 'Annonces', desc: 'Le club uniquement', ro: 1 }),
          put(c, 'chan', 'general', { g: 'club', name: 'Général', desc: 'Tous les adhérents' }),
          put(c, 'member', m.key, profile(user, { role: 'Bureau', valid: season }))
        ];
        await write(id, c, list);
        return { id, name, code, role: 'bureau', key: m.key };
      });
    },
    /* ---------- liens avec /Pista ---------- */
    /* noms des clubs (annuaire commun aux deux applis) */
    async clubNames() { await boot(); return clubs.map(c => c.name).filter(Boolean); },
    /* espaces /Buvette et club du référentiel auquel chacun est relié */
    async spaces() { await boot(); return clubs.map(c => ({ id: c.id, name: c.name, club_id: c.club_id || null })); },
    /* écriture faite par le serveur lui-même (tournoi /Pista publié, résultats…) : sans contrôle de droits ;
       rien n'est écrit si le contenu n'a pas changé ; data null = retirer l'élément */
    serverPut(id, coll, itemId, data) {
      return serialFor(id, async () => {
        const c = await club(id); if (!c) return false;
        const cur = c.items.get(coll + '/' + itemId);
        if (data == null) { if (!cur || cur.del) return false; }
        else {
          data = clone(data); data.id = itemId;
          // ce que le club ajoute à une publication du serveur (mise en avant sur le mur, épingle, archive, j'aime, réponses) survit à sa mise à jour
          if (cur && !cur.del && coll === 'post') for (const f of ['promo', 'murAt', 'pin', 'arch', 'likers', 'myBy']) if (data[f] === undefined && cur.data[f] !== undefined) data[f] = clone(cur.data[f]);
          if (cur && !cur.del && JSON.stringify(cur.data) === JSON.stringify(data)) return false;
        }
        const before = cur && !cur.del ? clone(cur.data) : null;
        const it = put(c, coll, itemId, data);
        await write(id, c, [it]); emit(id, c.rev);
        tellOps(id, null, [{ coll, id: itemId, before, after: data ? clone(data) : null }]);
        return true;
      });
    },
    /* plusieurs écritures faites par le serveur en une seule fois (fusion de deux fiches élèves) : tout passe, ou rien.
       faire(items) reçoit une copie du contenu du club et rend [{ coll, id, data | null }] */
    serverLot(id, faire) {
      return serialFor(id, async () => {
        const c = await club(id); if (!c) throw new Error('Club introuvable');
        const items = []; c.items.forEach(it => { if (!it.del && it.data) items.push({ coll: it.coll, id: it.id, data: clone(it.data) }); });
        const list = faire(items), anciens = list.map(x => [x.coll + '/' + x.id, c.items.get(x.coll + '/' + x.id)]);
        const faits = list.map(x => put(c, x.coll, x.id, x.data ? clone(x.data) : null));
        try { await write(id, c, faits); }
        catch (e) { anciens.forEach(([k, it]) => { if (it) c.items.set(k, it); else c.items.delete(k); }); throw e; }
        emit(id, c.rev);
        tellOps(id, null, list.map((x, i) => ({ coll: x.coll, id: x.id, before: anciens[i][1] && !anciens[i][1].del ? clone(anciens[i][1].data) : null, after: x.data ? clone(x.data) : null })));
      });
    },
    /* club de démonstration (compte des testeurs d'Apple) : tout le contenu remplacé d'un coup, en un seul lot.
       list : [{ coll, id, data }] ; ce qui n'est pas dans la liste est retiré, sauf les profils qui ont un compte */
    serverReplace(id, list) {
      return serialFor(id, async () => {
        const c = await club(id); if (!c) return 0;
        const keep = new Set(inClub(id).map(m => 'member/' + m.key)), wanted = new Set(), out = [];
        for (const x of list) {
          if (!COLLS.includes(x.coll) || !idOk(x.id) || !isObj(x.data)) continue;
          const k = x.coll + '/' + x.id; wanted.add(k);
          out.push(put(c, x.coll, x.id, cleanDeep(clone(x.data))));
        }
        c.items.forEach((it, k) => { if (!it.del && !wanted.has(k) && !keep.has(k)) out.push(put(c, it.coll, it.id, null)); });
        for (let i = 0; i < out.length; i += 200) await write(id, c, out.slice(i, i + 200));
        emit(id, c.rev);
        return out.length;
      });
    },
    /* adhérent d'un espace : sa clé, son rôle, adhésion validée ou non (null s'il n'en fait pas partie) */
    async memberInfo(id, userId) {
      const c = await club(id); if (!c) return null;
      const m = memberOf(id, userId); if (!m) return null;
      const d = (c.items.get('member/' + m.key) || {}).data || {};
      return { key: m.key, role: m.role, valid: ctxOf(c, m).valid, kids: ctxOf(c, m).kids, data: clone(d) };
    },
    /* fiche du club dans son espace (nom, sigle, logo, couleurs, adresse, terrains…) */
    async confOf(id) { const c = await club(id); const it = c && c.items.get('conf/main'); return it && !it.del ? clone(it.data) : null; },
    /* profils de tous les adhérents d'un espace (enfants compris) et compte de chacun */
    async memberItems(id) {
      const c = await club(id); if (!c) return null;
      const out = [];
      c.items.forEach(it => { if (it.coll === 'member' && !it.del && it.data) { const m = inClub(id).find(x => x.key === it.id); out.push({ key: it.id, user_id: (m && m.user_id) || null, data: clone(it.data) }); } });
      return out;
    },
    /* profil d'un adhérent par sa clé (nom, licence, classement padel…) et son compte éventuel */
    /* ce qu'un compte est dans un club : sa clé, ses enfants, son rôle, son adhésion validée */
    async memberCtx(userId, clubId) {
      const c = await club(clubId), m = c && memberOf(clubId, userId);
      if (!m) return null;
      const x = ctxOf(c, m);
      return { key: x.key, kids: x.kids || [], role: x.role, valid: x.valid };
    },
    async memberByKey(id, key) {
      const c = await club(id); if (!c) return null;
      const it = c.items.get('member/' + key); if (!it || it.del) return null;
      const m = inClub(id).find(x => x.key === key);
      return { key, user_id: (m && m.user_id) || null, data: clone(it.data) };
    },
    /* parcourir tous les espaces sans les garder en mémoire : un club chargé seulement pour ce passage est libéré aussitôt */
    async eachSpace(fn) {
      await boot();
      for (const row of clubs.slice()) {
        const was = cache.has(row.id);
        try { await fn(row.id); } catch (e) {}
        if (!was) sweep([row.id]);
      }
    },
    loaded: () => cache.size,
    /* administrateur de l'appli : fonction (compte → vrai/faux) donnée par le serveur */
    setSuper(fn) { isSuper = typeof fn === 'function' ? fn : () => false; },
    /* le serveur est prévenu de chaque changement d'un club */
    onChange(fn) { changeHooks.push(fn); },
    /* détail des changements : (espace, compte de l'auteur ou null pour le serveur, [{ coll, id, before, after }]) */
    onOps(fn) { opsHooks.push(fn); },
    /* de quoi choisir les destinataires d'une notification : compte de chaque clé, parent d'un enfant,
       adhésion validée, bureau, réglages de notifications, et lecture d'un élément */
    async audience(id) {
      const c = await club(id); if (!c) return null;
      const conf = (c.items.get('conf/main') || {}).data || {};
      const get = (coll, i) => { const it = c.items.get(coll + '/' + i); return it && !it.del ? it.data : null; };
      const accts = inClub(id);
      const user = {}, role = {}; accts.forEach(m => { if (m.user_id) user[m.key] = m.user_id; role[m.key] = m.role; });
      const parent = {}, valid = {}, keys = [];
      c.items.forEach(it => {
        if (it.coll !== 'member' || it.del || !it.data) return;
        keys.push(it.id);
        if (it.data.parent) parent[it.id] = it.data.parent;
        const r = role[it.id]; valid[it.id] = r === 'bureau' || r === 'coach' || (!!conf.season && it.data.valid === conf.season);
      });
      return { name: conf.name || '', keys, user, role, parent, valid, get,
        bureau: accts.filter(m => m.role === 'bureau' && m.user_id).map(m => m.key),
        prefs: k => get('prefs', k) || {},
        list: coll => { const out = []; c.items.forEach(it => { if (it.coll === coll && !it.del && it.data) out.push(it.data); }); return out; } };
    },
    /* éléments d'une collection d'un espace (préférences, groupes, canaux…) */
    async itemsOf(id, coll) { const c = await club(id); if (!c) return []; const out = []; c.items.forEach(it => { if (it.coll === coll && !it.del && it.data) out.push({ id: it.id, data: clone(it.data) }); }); return out; },
    /* adhérents d'un espace, tels que le référentiel des clubs les enregistre : rôle d'accès,
       adhésion validée pour la saison du club ou en attente (les enfants sans compte n'y sont pas) */
    async roster(id) {
      const c = await club(id); if (!c) return null;
      const season = ((c.items.get('conf/main') || {}).data || {}).season || seasonOf();
      return inClub(id).filter(m => m.user_id).map(m => ({ user_id: m.user_id, role: m.role, season, valid: ctxOf(c, m).valid }));
    },
    /* progression de chaque adhérent ayant un compte : compteurs, trophées, points, pour la saison du club */
    async progress(id) {
      const c = await club(id); if (!c) return null;
      const season = ((c.items.get('conf/main') || {}).data || {}).season || seasonOf();
      const mem = inClub(id);
      const p = memberProgress(c.items, Object.fromEntries(mem.map(m => [m.key, m.role])));
      return mem.filter(m => m.user_id && p[m.key]).map(m => Object.assign({ user_id: m.user_id, season }, p[m.key]));
    },
    /* groupes de l'espace (entraînement, équipes) et compte de chaque adhérent (clé → compte) */
    async groupsOf(id) {
      const c = await club(id); if (!c) return null;
      const season = ((c.items.get('conf/main') || {}).data || {}).season || seasonOf(), groups = [];
      c.items.forEach(it => { if (it.coll === 'group' && !it.del && it.data) groups.push({ key: it.id, data: it.data }); });
      return { season, groups, users: Object.fromEntries(inClub(id).filter(m => m.user_id).map(m => [m.key, m.user_id])) };
    },
    linkClub(id, clubId) {
      return serial(async () => { await boot(); const c = clubs.find(x => x.id === id); if (!c || c.club_id === clubId) return; c.club_id = clubId; await db.saveClub(c); });
    },
    /* adhérents dont le nom ou la licence correspond, tous clubs confondus (pour la saisie des paires dans /Pista) :
       seulement nom, licence, classement padel et club ; jamais de coordonnées ; adhésions en attente exclues */
    async searchMembers(q, limit = 8) {
      await boot();
      const n = fold(q); if (n.length < 2) return [];
      const out = [], L = String(q).replace(/\s+/g, '').toUpperCase();
      // index des adhérents : aucun club n'est chargé pour chercher
      for (const row of clubs) {
        for (const [key, d] of index.get(row.id) || []) {
          if (!d || d.req || out.length >= limit * 3) continue;
          const name = String(d.n || ''), lic = String(d.lic || '');
          if (!(fold(name).includes(n) || (lic && lic.toUpperCase().startsWith(L)))) continue;
          out.push({ club: row.name, clubId: row.id, key, name, licence: lic, rank: d.pad ? String(d.pad) : '', ja: d._ja || null, photo: d.ph || '', mail: d.ml || '' });
        }
      }
      return out.slice(0, limit);
    },
    /* rattacher (ou détacher) la fiche joueur /Pista d'un compte : écrit « _ja » dans son profil, dans chacun de ses clubs ;
       seul le serveur écrit ce champ (voir checkOp), personne ne peut s'attribuer les résultats d'un autre */
    linkPlayer(userId, playerId) {
      return (async () => {
        await boot();
        // chaque club dans sa propre file
        for (const m of ofUser(userId).slice()) await serialFor(m.club_id, async () => {
          const c = await club(m.club_id); if (!c) return;
          const cur = c.items.get('member/' + m.key); if (!cur || cur.del || !cur.data) return;
          const data = clone(cur.data); if (playerId) data._ja = playerId; else delete data._ja;
          if (JSON.stringify(data) === JSON.stringify(cur.data)) return;
          const it = put(c, 'member', m.key, data);
          await write(m.club_id, c, [it]); emit(m.club_id, c.rev);
        });
      })();
    },
    /* rejoindre avec le code du club : la demande attend la validation du bureau */
    join(user, codeIn) {
      return (async () => {
        await boot();
        const code = String(codeIn || '').trim().toUpperCase().replace(/\s+/g, '');
        const row = clubs.find(c => c.code === code);
        if (!row) throw new Error('Code inconnu : vérifiez-le auprès du bureau du club.');
        return serialFor(row.id, async () => {
        const had = memberOf(row.id, user.id);
        if (had) return { id: row.id, name: row.name, role: had.role, key: had.key };
        const c = await club(row.id);
        const m = { club_id: row.id, user_id: user.id, key: 'u' + newId(), role: 'mem', created_at: Date.now() };
        await db.saveMember(m); addMember(m);
        await write(row.id, c, [put(c, 'member', m.key, profile(user, { valid: '', req: 1, via: 'le code du club', mail: user.email || '' }))]);
        emit(row.id, c.rev);
        return { id: row.id, name: row.name, role: 'mem', key: m.key };
        });
      })();
    },
    /* état (ou changements depuis « since ») visible par ce membre */
    async sync(userId, clubId, since, opts = {}) {
      const c = await club(clubId); if (!c) return null;
      const m = memberOf(clubId, userId); if (!m) return null;
      const ctx = ctxOf(c, m), s = +since || 0, items = [];
      const get = (coll, i) => { const x = c.items.get(coll + '/' + i); return x && !x.del ? x.data : null; };
      // ouverture de l'appli (since = 0) : rien de supprimé à annoncer, et seulement les MSG_WINDOW derniers messages
      // de chaque discussion ; les plus anciens se chargent à la demande (older)
      const byRef = s ? null : new Map();
      // /Dojo (opts.fenetre) : l'historique des cours et des séances n'arrive qu'à la demande (history)
      const limite = !s && opts.fenetre ? new Date(Date.now() - HISTO_DAYS * 864e5).toISOString().slice(0, 10) : '';
      let histoAvant = '';
      const reglees = new Set(), journal = [];   // discussions dont le réglage a changé : on vient peut-être d'y entrer
      c.items.forEach(it => {
        if (it.rev <= s) return;
        if (it.del) { if (s) items.push({ coll: it.coll, id: it.id, del: 1 }); return; }
        if (!readable(ctx, it.coll, it.id, it.data, get)) {
          if (s && it.coll === 'chan') items.push({ coll: 'chan', id: it.id, del: 1 });   // retiré de la discussion : elle quitte l'appareil
          if (s && it.coll === 'post') items.push({ coll: 'post', id: it.id, del: 1 });   // publication dont le ciblage ne me vise plus
          return;
        }
        if (s && it.coll === 'chan' && REGLES.chanRegle(it.data)) reglees.add('c:' + it.id);
        if (limite && ((it.coll === 'cours' && String(it.data.once || '9') < limite) || (it.coll === 'seance' && String(it.data.d || '9') < limite))) { histoAvant = limite; return; }
        if (!s && it.coll === 'journal') { journal.push(it); return; }
        if (byRef && it.coll === 'msg') { const r = String(it.data.ref || ''); if (!byRef.has(r)) byRef.set(r, []); byRef.get(r).push(it); return; }
        items.push({ coll: it.coll, id: it.id, data: shown(ctx, it.coll, it.data, get) });
      });
      journal.sort((a, b) => (+b.data.at || 0) - (+a.data.at || 0)).slice(0, 200).forEach(it => items.push({ coll: 'journal', id: it.id, data: it.data }));
      if (reglees.size) {
        const anciens = new Map();
        c.items.forEach(it => { if (it.coll === 'msg' && !it.del && it.data && it.rev <= s && reglees.has(it.data.ref)) { if (!anciens.has(it.data.ref)) anciens.set(it.data.ref, []); anciens.get(it.data.ref).push(it); } });
        anciens.forEach(l => l.sort((a, b) => (+b.data.at || 0) - (+a.data.at || 0)).slice(0, MSG_WINDOW).forEach(it => items.push({ coll: 'msg', id: it.id, data: it.data })));
      }
      // publications : les récentes, les épinglées et celles qui annoncent une date à venir ; les autres à la demande
      // (olderPosts, à partir de postsBefore), avec leurs commentaires
      let postsBefore = 0;
      if (byRef) {
        const now = Date.now(), today = new Date(now).toISOString().slice(0, 10), list = [], hidden = new Set();
        for (let i = items.length - 1; i >= 0; i--) if (items[i].coll === 'post') list.push(items.splice(i, 1)[0]);
        list.sort((a, b) => surMurLe(b.data) - surMurLe(a.data));
        list.forEach((it, i) => {
          const recent = i < POST_RECENT || surMurLe(it.data) >= now - POST_DAYS * 864e5;
          if (recent || it.data.pin || futureDate(it.data, today)) items.push(it);
          else { hidden.add('p:' + it.id); if (!postsBefore) postsBefore = surMurLe(list[i - 1].data) || 1; }
        });
        hidden.forEach(r => byRef.delete(r));
      }
      const more = {};
      if (byRef) byRef.forEach((l, r) => {
        l.sort((a, b) => (+b.data.at || 0) - (+a.data.at || 0));
        if (l.length > MSG_WINDOW) more[r] = 1;
        l.slice(0, MSG_WINDOW).forEach(it => items.push({ coll: 'msg', id: it.id, data: it.data }));
      });
      const out = { rev: c.rev, me: { key: m.key, role: ctx.role, valid: ctx.valid, super: ctx.sup || undefined }, items };
      if (byRef) { out.more = more; out.postsBefore = postsBefore; if (histoAvant) out.histoAvant = histoAvant; }   // discussions qui ont des messages plus anciens ; publications plus anciennes
      // score d'investissement de chaque adhérent, calculé ici une seule fois pour tout le monde
      // et compteurs d'actions recomptés ici (affichés sur les pages Trophées à la place de ceux de l'appareil)
      // (envoyés seulement s'ils ont changé depuis la dernière synchronisation de l'appareil)
      const der = derivedOf(c, clubId);
      if (!s || der.at > s) { out.counts = der.counts; out.scores = der.scores; out.profils = der.profils; out.board = der.board; }
      // mes points bar (gagnés en consommant au bar avec l'appli) et leur règle
      const rules = memo(c, 'rules', '', () => barRules(c.items));
      out.wallet = memo(c, 'wallet', m.key, () => Object.assign(walletOf(c.items, m.key, rules), { rules }));
      // coches des messages : pour chaque groupe de discussion, l'heure du dernier message lu par TOUS les autres
      // membres ayant un compte (coche colorée quand mon message est plus ancien) ; jamais qui a lu quoi
      if (ctx.valid) { const r = memo(c, 'reads', m.key, () => readsOf(c, clubId, m.key)); out.reads = r.lus; out.recv = r.recus; }
      // rôles d'accès des adhérents : au chargement, et dès qu'un adhérent arrive ou change de rôle
      let rolesBouges = !s;
      if (s) for (const it of c.items.values()) if (it.coll === 'member' && it.rev > s) { rolesBouges = true; break; }
      if (rolesBouges) out.roles = Object.fromEntries(inClub(clubId).map(x => [x.key, x.role]));
      if (!s) {
        const row = clubs.find(x => x.id === clubId);
        out.club = { id: clubId, name: row.name, code: ctx.staff ? row.code : undefined };
        // nombre d'abonnés de chacun
        out.fol = memo(c, 'fol', '', () => { const fol = {}; c.items.forEach(it => { if (it.coll === 'prefs' && !it.del && it.data && Array.isArray(it.data.follow)) it.data.follow.forEach(k => { fol[k] = (fol[k] || 0) + 1; }); }); return fol; });
      }
      return out;
    },
    /* messages plus anciens d'une discussion (« c:groupe », « p:publication », « r:rencontre ») : les n précédents
       le moment « before », avec les mêmes droits de lecture que la synchronisation */
    async older(userId, clubId, ref, before, n) {
      const c = await club(clubId); if (!c) return null;
      const m = memberOf(clubId, userId); if (!m) return null;
      const ctx = ctxOf(c, m), get = (coll, i) => { const x = c.items.get(coll + '/' + i); return x && !x.del ? x.data : null; };
      const t = +before || Infinity, max = Math.min(Math.max(+n || MSG_WINDOW, 1), 200), l = [];
      c.items.forEach(it => { if (it.coll === 'msg' && !it.del && it.data && it.data.ref === ref && (+it.data.at || 0) < t && readable(ctx, 'msg', it.id, it.data, get)) l.push(it); });
      l.sort((a, b) => (+b.data.at || 0) - (+a.data.at || 0));
      return { items: l.slice(0, max).map(it => ({ coll: 'msg', id: it.id, data: it.data })), more: l.length > max };
    },
    /* /Dojo : les cours et les séances d'avant une date, avec les mêmes droits de lecture ; les cours d'abord (une séance a besoin de son cours) */
    async history(userId, clubId, avant) {
      const c = await club(clubId); if (!c) return null;
      const m = memberOf(clubId, userId); if (!m) return null;
      const ctx = ctxOf(c, m), get = (coll, i) => { const x = c.items.get(coll + '/' + i); return x && !x.del ? x.data : null; }, t = String(avant || ''), cours = [], seances = [];
      c.items.forEach(it => {
        if (it.del || !it.data || !readable(ctx, it.coll, it.id, it.data, get)) return;
        if (it.coll === 'cours' && String(it.data.once || '9') < t) cours.push({ coll: 'cours', id: it.id, data: shown(ctx, 'cours', it.data) });
        else if (it.coll === 'seance' && String(it.data.d || '9') < t) seances.push({ coll: 'seance', id: it.id, data: it.data });
      });
      return { items: cours.concat(seances) };
    },
    /* publications plus anciennes que « before » (les n suivantes, 20 par défaut), avec leurs derniers commentaires */
    async olderPosts(userId, clubId, before, n) {
      const c = await club(clubId); if (!c) return null;
      const m = memberOf(clubId, userId); if (!m) return null;
      const ctx = ctxOf(c, m), get = (coll, i) => { const x = c.items.get(coll + '/' + i); return x && !x.del ? x.data : null; };
      const t = +before || Infinity, max = Math.min(Math.max(+n || 20, 1), 100), l = [];
      c.items.forEach(it => { if (it.coll === 'post' && !it.del && it.data && surMurLe(it.data) < t && readable(ctx, 'post', it.id, it.data, get)) l.push(it); });
      l.sort((a, b) => surMurLe(b.data) - surMurLe(a.data));
      const page = l.slice(0, max), refs = new Map(page.map(it => ['p:' + it.id, []]));
      c.items.forEach(it => { if (it.coll === 'msg' && !it.del && it.data && refs.has(it.data.ref) && readable(ctx, 'msg', it.id, it.data, get)) refs.get(it.data.ref).push(it); });
      const items = page.map(it => ({ coll: 'post', id: it.id, data: shown(ctx, 'post', it.data) }));
      refs.forEach(ms => ms.sort((a, b) => (+b.data.at || 0) - (+a.data.at || 0)).slice(0, MSG_WINDOW).forEach(it => items.push({ coll: 'msg', id: it.id, data: it.data })));
      return { items, before: l.length > max ? surMurLe(page[page.length - 1].data) : 0 };
    },
    /* appliquer des opérations ; celles qui sont refusées sont renvoyées avec la raison */
    ops(userId, clubId, list, opts) {
      return serialFor(clubId, async () => {
        const c = await club(clubId); if (!c) throw new Error('Club introuvable');
        const m = memberOf(clubId, userId); if (!m) throw new Error('Vous ne faites pas partie de ce club.');
        if (!Array.isArray(list) || list.length > 500) throw new Error('Trop de changements à la fois.');
        const ctx = ctxOf(c, m), done = [], rejected = [], changes = [];
        for (const op of list) {
          try {
            const after = checkOp(c, ctx, op);
            if (after === null && op.op === 'del' && !(c.items.get(op.coll + '/' + op.id) || {}).data) continue;
            const was = c.items.get(op.coll + '/' + op.id);
            // limites des offres (lib/offres.js) : une opération au-delà de l'offre du club ou de l'enseignant est refusée
            if (garde) await garde({ userId, clubId, ctx, op, before: was && !was.del ? was.data : null, after, club: c });
            changes.push({ coll: op.coll, id: op.id, before: was && !was.del ? clone(was.data) : null });
            done.push(put(c, op.coll, op.id, op.op === 'del' ? null : after));
            changes[changes.length - 1].after = op.op === 'del' ? null : clone(after);
            const j = journalOf(ctx, changes[changes.length - 1]);
            if (j) done.push(put(c, 'journal', 'j' + newId(), j));
            if (op.coll === 'conf' && after && after.name) { const row = clubs.find(x => x.id === clubId); if (row && row.name !== after.name) { row.name = String(after.name).slice(0, 60); await db.saveClub(row); } }
          } catch (e) {
            rejected.push({ coll: op && op.coll, id: op && op.id, error: e.message });
            // journal (Render) : qui, quoi, pourquoi — les chemins modifiés, jamais le contenu
            console.warn(`/Buvette refus · club ${clubId} · ${ctx.key} (${ctx.role}${ctx.valid ? '' : ', en attente'}) · ${op && op.op} ${op && op.coll}/${op && op.id} · ${e.message}` +
              (op && Array.isArray(op.patch) ? ' · ' + op.patch.slice(0, 6).map(x => x.t + ' ' + (x.p || []).join('.')).join(', ') : ''));
          }
        }
        if (done.length) { await write(clubId, c, done); emit(clubId, c.rev); tellOps(clubId, { user: userId, key: ctx.key, role: ctx.role, client: !!(opts && opts.client) }, changes); }
        return { rev: c.rev, rejected };
      });
    },
    /* écouter les changements d'un club (connexion en direct) ; renvoie de quoi arrêter d'écouter */
    async listen(userId, clubId, fn) {
      await boot();
      if (!memberOf(clubId, userId)) return null;
      // un adhérent retiré du club est prévenu une dernière fois, puis n'écoute plus rien
      const f = rev => fn(memberOf(clubId, userId) ? rev : -1);
      if (!listeners.has(clubId)) listeners.set(clubId, new Set());
      listeners.get(clubId).add(f);
      return () => { const l = listeners.get(clubId); if (l) { l.delete(f); if (!l.size) listeners.delete(clubId); } };
    },
    /* infos d'un de MES messages d'un groupe : lu par qui et quand, distribué à qui et quand, pas encore reçu */
    async msgInfo(userId, clubId, msgId) {
      const c = await club(clubId), m = c && memberOf(clubId, userId);
      if (!m) return null;
      const it = c.items.get('msg/' + msgId), d = it && !it.del ? it.data : null;
      if (!d || d.by !== m.key) throw new Error('Seul l’auteur voit les infos de son message.');
      const ref = String(d.ref || '');
      if (!ref.startsWith('c:')) return { at: d.at || null, read: [], delivered: [], waiting: [] };
      const chan = ref.slice(2), conf = (c.items.get('conf/main') || {}).data || {};
      const get = (coll, i) => { const x = c.items.get(coll + '/' + i); return x && !x.del ? x.data : null; };
      const g = get('group', chan), keys = g ? new Set([...(g.mem || []), g.coach, g.cap].filter(Boolean)) : null, ch = get('chan', chan);
      const who = inClub(clubId).filter(x => x.user_id && x.key !== m.key && (REGLES.chanRegle(ch) ? x.role === 'bureau' || x.role === 'coach' || REGLES.chanOuvert(ch, g, [x.key]) : !keys || keys.has(x.key)) &&
        (x.role === 'bureau' || x.role === 'coach' || (!!conf.season && (get('member', x.key) || {}).valid === conf.season)));
      const when = (l, at) => { const e = (Array.isArray(l) ? l : []).find(p => Array.isArray(p) && +p[0] >= at); return e ? +e[1] : null; };
      const out = { at: d.at || null, read: [], delivered: [], waiting: [] }, at = +d.at || 0;
      for (const x of who) {
        const p = get('prefs', x.key) || {}, rd = when((p.rdl || {})[chan], at), dv = when((p.dl || {})[chan], at) || rd;
        // lu depuis une version de l'appli qui ne notait pas l'heure : lu quand même, sans l'heure
        if (rd || (at && +((p.read || {})[chan]) >= at)) out.read.push({ key: x.key, at: rd || null });
        else if (dv) out.delivered.push({ key: x.key, at: dv });
        else out.waiting.push({ key: x.key });
      }
      out.read.sort((a, b) => b.at - a.at); out.delivered.sort((a, b) => b.at - a.at);
      return out;
    },
    /* « est en train d'écrire » : on écoute le signal des autres (sauf le sien) */
    async listenTyping(userId, clubId, fn) {
      await boot();
      if (!memberOf(clubId, userId)) return null;
      const l = { userId, fn };
      if (!typers.has(clubId)) typers.set(clubId, new Set());
      typers.get(clubId).add(l);
      return () => { const s = typers.get(clubId); if (s) { s.delete(l); if (!s.size) typers.delete(clubId); } };
    },
    /* quelqu'un écrit dans une discussion (« c:groupe », « p:publication », « r:rencontre ») : les autres sont prévenus ;
       un groupe d'entraînement ou d'équipe ne prévient que ses membres, l'enseignant, le capitaine et l'encadrement */
    async typing(userId, clubId, ref) {
      const c = await club(clubId), m = c && memberOf(clubId, userId);
      if (!m || !ctxOf(c, m).valid || !/^[cpr]:[\w-]{1,40}$/.test(String(ref || ''))) return false;
      const ls = typers.get(clubId); if (!ls) return true;
      const gi = ref.startsWith('c:') && c.items.get('group/' + ref.slice(2)), g = gi && !gi.del ? gi.data : null;
      const keys = g ? new Set([...(g.mem || []), g.coach, g.cap].filter(Boolean)) : null;
      const ci = ref.startsWith('c:') && c.items.get('chan/' + ref.slice(2)), ch = ci && !ci.del && REGLES.chanRegle(ci.data) ? ci.data : null;
      for (const l of ls) {
        if (l.userId === userId) continue;
        const o = memberOf(clubId, l.userId); if (!o) continue;
        if (ch) { const x = ctxOf(c, o); if (!x.staff && !REGLES.chanOuvert(ch, g, [o.key].concat(x.kids || []))) continue; }
        else if (keys) { const x = ctxOf(c, o); if (!x.staff && !keys.has(o.key) && !(x.kids || []).some(k => keys.has(k))) continue; }
        try { l.fn({ ref, key: m.key }); } catch (e) {}
      }
      return true;
    },
    /* un compte supprimé : il quitte ses clubs, sa fiche y reste sans compte. Refusé s'il est le dernier du bureau d'un club. */
    async detachUser(userId) {
      await boot();
      const list = ofUser(userId).slice();
      const seul = list.filter(m => m.role === 'bureau' && inClub(m.club_id).filter(x => x.role === 'bureau').length < 2).map(m => (clubs.find(c => c.id === m.club_id) || {}).name);
      if (seul.length) throw new Error('Dernier membre du bureau de : ' + seul.join(', ') + '. Nommez d’abord un autre membre du bureau.');
      for (const m of list) await serialFor(m.club_id, async () => {
        await db.deleteMember(m.club_id, userId); dropMember(m);
        const c = cache.get(m.club_id); if (c) { c.rev = nextRev(); emit(m.club_id, c.rev); }
      });
    },
    /* le bureau donne un rôle d'accès : bureau, enseignant ou adhérent */
    setRole(userId, clubId, key, role) {
      return serialFor(clubId, async () => {
        await boot();
        const m = memberOf(clubId, userId);
        if (!m || m.role !== 'bureau') throw new Error('Réservé au bureau du club.');
        const f = FONCTIONS[role];
        if (!f || !ROLES.includes(f[0])) throw new Error('Rôle inconnu.');
        const t = inClub(clubId).find(x => x.key === key); if (!t) throw new Error('Adhérent introuvable.');
        if (t.role === 'bureau' && f[0] !== 'bureau' && inClub(clubId).filter(x => x.role === 'bureau').length < 2) throw new Error('Le club doit garder au moins un membre du bureau.');
        const avant = t.role;
        t.role = f[0]; await db.saveMember(t);
        const trace = c => (avant !== f[0] ? [put(c, 'journal', 'j' + newId(), { at: Date.now(), by: m.key, coll: 'member', id: key, who: key, act: 'role', txt: 'a changé le rôle : ' + (f[1] || 'Adhérent') })] : []);
        // sa fonction s'affiche sur son profil ; nouvelle version du club : les scores (qui dépendent des rôles) sont recalculés et renvoyés
        const c = await club(clubId), it = c && c.items.get('member/' + key);
        if (it && !it.del && it.data && it.data.role !== 'Jeune') {
          const data = Object.assign({}, it.data);
          if (f[1]) data.role = f[1]; else delete data.role;
          await write(clubId, c, [put(c, 'member', key, data)].concat(trace(c)));
        } else if (c) { const t2 = trace(c); if (t2.length) await write(clubId, c, t2); else c.rev = nextRev(); }
        emit(clubId, c ? c.rev : 0);
        return { key, role: f[0], fonction: f[1] };
      });
    },
    /* refuser une demande ou retirer un adhérent (le bureau), ou quitter le club (soi-même) */
    remove(userId, clubId, key) {
      return serialFor(clubId, async () => {
        const c = await club(clubId); if (!c) throw new Error('Club introuvable');
        const m = memberOf(clubId, userId), t = inClub(clubId).find(x => x.key === key);
        if (!m || !t) throw new Error('Adhérent introuvable.');
        if (t !== m && m.role !== 'bureau') throw new Error('Réservé au bureau du club.');
        if (t.role === 'bureau' && inClub(clubId).filter(x => x.role === 'bureau').length < 2) throw new Error('Le club doit garder au moins un membre du bureau.');
        await db.deleteMember(clubId, t.user_id); dropMember(t);
        const nom = ((c.items.get('member/' + key) || {}).data || {}).n || '';
        await write(clubId, c, [put(c, 'member', key, null), put(c, 'prefs', key, null)].concat([...c.items.values()].filter(x => x.coll === 'carnet' && !x.del && x.data && x.data.by === key).map(x => put(c, 'carnet', x.id, null)), t !== m ? [put(c, 'journal', 'j' + newId(), { at: Date.now(), by: m.key, coll: 'member', id: key, act: 'retrait', txt: 'a retiré un adhérent du club', ex: String(nom).slice(0, 80) })] : []));
        emit(clubId, c.rev);
        return { ok: true };
      });
    }
  };
}

module.exports = { createRamClub, applyPatch, selfOnly, selfPatchOk, checkOp, readable, seasonOf, COLLS, parisMs };
