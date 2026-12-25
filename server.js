/* =========================================================================
   /Pista — serveur (local ou en ligne), sans dépendance, Node.js >= 18
   - comptes juge-arbitre, plusieurs tournois par compte, démo en un clic
   - chaque tournoi a son « salon » temps réel (Server-Sent Events)
   - écrans TV / overlay ouverts sur un autre appareil : clé de diffusion
   - télécommande téléphone : code PIN du tournoi
   ========================================================================= */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const Engine = require('./public/js/engine.js');
const Ani = require('./public/js/animation.js');
const Int = require('./public/js/interne.js');   // tournoi interne d'un club (tableau sur plusieurs semaines)
const Securite = require('./lib/securite.js');   // en-têtes de sécurité des pages, nettoyage des textes reçus
const Agenda = require('./lib/agenda.js');   // /RAM Réservation : lien vers Google Agenda et agendas reliés
const Formules = require('./lib/formules.js');   // /Dojo : formules, packs et abonnements de chaque enseignant
const Echelles = require('./lib/echelles.js');   // /Dojo : échelles de niveaux de chaque enseignant   // animations : americano, mexicano, par équipes, montée-descente
const reducerOf = T => (Int.isInterne(T) ? Int : Ani.isAnimation(T) ? Ani : Engine);
const autreMoteur = T => Ani.isAnimation(T) || Int.isInterne(T);   // pas un tournoi FFT : son propre état
const { createStore, norm, nameKey } = require('./lib/store.js');
const Backup = require('./lib/backup.js');
const Retention = require('./lib/retention.js');
const Mail = require('./lib/mail.js');
const Access = require('./lib/access.js');
const Shopify = require('./lib/shopify.js');
const Calendly = require('./lib/calendly.js');
const Auth = require('./lib/auth.js');
const Compress = require('./lib/compress.js');   // réponses compressées (brotli, gzip)
const Mesures = require('./lib/mesures.js');   // temps de réponse et taille par route
const Migrations = require('./lib/migrations.js');   // migrations des données, une seule fois chacune

const PORT = +process.env.PORT || 3737;
const ROOT = path.join(__dirname, 'public');
const store = createStore(process.env.DATA_DIR || path.join(__dirname, 'data'));   // DATA_DIR : dossier de test
const ram = require('./lib/ramclub.js').createRamClub(process.env.DATA_DIR || path.join(__dirname, 'data'));
const medias = require('./lib/medias.js').createMedias(process.env.DATA_DIR || path.join(__dirname, 'data'));   // images des clubs, rangées en fichiers   // /Buvette : clubs, publications, groupes…
const { createClubs, withClubLinks } = require('./lib/clubs.js');
const clubs = createClubs(store);   // référentiel des clubs commun aux deux applis
withClubLinks(store, clubs);        // comptes et tournois enregistrés avec le club_id de leur texte « club »
const adhesions = require('./lib/adhesions.js').createAdhesions({ store, ram, onUsers: ids => Promise.all(ids.map(id => followRamClub(id).catch(() => {}))) });   // qui appartient à quel club, rôle et saison
const progression = require('./lib/progression.js').createProgression({ store, ram });   // trophées et points de chaque adhérent, par club et saison
const groupes = require('./lib/groupes.js').createGroupes({ store, ram });   // groupes d'entraînement et équipes, avec leurs membres
const coachTables = require('./lib/coach-tables.js').createCoachTables({ ram, store });
const comptesProches = require('./lib/comptes-proches.js').createComptesProches({ store, ram });
// fiche personne commune : profils d'adhérents, fiches élèves et compte reliés à une seule fiche (lib/fiches.js)
const fiches = require('./lib/fiches.js').createFiches({ store, ram, mainClubOf: id => mainClubOf(id),
  relier: (spaceId, de, vers) => reconciliation.relier(spaceId, de, vers),
  accountPlayer: async u => { const id = await store.getIdentity(u.id).catch(() => null); if (id && id.player) return id.player; const full = await store.getUser(u.id).catch(() => null); return full && !full.guest ? syncAccountPlayer(full) : null; } });   // profil sportif et enfants → fiches joueurs
const Fusion = require('./club/fusion.js');   // deux fiches du même élève réunies (/Dojo)
const reconciliation = require('./lib/reconciliation.js').createReconciliation({ store, ram });   // fusion des fiches en double (Administration)
// notifications sur le téléphone ; heures calmes : ce qui attend part au réveil, par la file de tâches (une seule fois par nuit et par compte)
const push = require('./lib/webpush.js').createWebPush({ store, log: m => console.warn('/Buvette : ' + m), planifier: (uid, at) => taches.enqueue('push-reveil', { uid }, { at, key: 'reveil:' + uid + ':' + at }) });
const taches = require('./lib/taches.js').createTaches({ store, log: m => console.warn(m) });   // notifications, e-mails et réservations : écrits en base avant d'être faits
// une notification passe par la file : un redémarrage du serveur ne la perd pas
const mesAchats = require('./lib/mes-achats.js').createMesAchats({ ram, formules: u => Formules.get(store, u) });   // /Buvette : un élève voit ses propres achats
const notifier = require('./lib/pushnotif.js').createNotifier({ ram, formules: u => require('./lib/formules.js').get(store, u), push: { sendMany: (uids, msg) => taches.enqueue('push', { uids, msg }) },
  planifier: (p, at) => taches.enqueue('apres-partie', p, { at, key: `apres-partie:${p.c}:${p.id}:${p.fin}` }),   // carnet de parties : l'invitation à noter attend la fin de la partie
  mail: m => ResaMails.seanceChange(Object.assign({ lien: ONLINE ? Noms.urlApp('club', nomsOfficiels()) + '/' : '' }, m)),   // cours annulé, déplacé : aussi par e-mail aux élèves
  log: m => console.warn('/Buvette : ' + m) });
taches.on('push', p => (p.uids ? push.sendMany(p.uids, p.msg) : push.send(p.uid, p.msg)));   // (uid : tâches d'avant le regroupement)
taches.on('push-reveil', p => push.reveil(p.uid));
taches.on('shopify-achat', o => reservation.achatShopify(o));
/* une séance Calendly annulée dans /Dojo : annulée aussi chez Calendly, sinon les deux agendas se contredisent */
ram.onOps((clubId, actor, changes) => {
  if (!actor || !actor.client) return;
  changes.filter(c => (c.coll === 'cours' || c.coll === 'group') && c.before && c.after && c.after.cal && !String(c.after.cal).startsWith('ram:') && (c.after.cancel || []).length > (c.before.cancel || []).length)
    .forEach(c => require('./lib/calendly.js').annuler(process.env.CALENDLY_TOKEN, c.after.cal, 'Séance annulée par l’enseignant').catch(e => console.warn('/RAM Calendly : ' + e.message)));
});
/* chaque soir à 18 h (heure de Paris) : rappels des cours de groupe et résumé des enseignants, une seule fois par jour */
taches.on('veille', p => notifier.veille(p.d));
taches.on('apres-partie', p => notifier.apresPartie(p));
setInterval(() => {
  const [d, h] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).format(new Date()).split(' ');
  if (+h === 18) taches.enqueue('veille', { d }, { key: 'veille:' + d });
  // le 1er du mois à 9 h : les classements padel et tennis ont changé (juges-arbitres de /Pista)
  if (d.endsWith('-01') && +h === 9) taches.enqueue('classements', { m: d.slice(0, 7) }, { key: 'classements:' + d.slice(0, 7) });
  // chaque heure : rappel par e-mail aux élèves des séances qui commencent dans 24 h (une fois par créneau horaire)
  const de = Math.floor(Date.now() / 3600000) * 3600000;
  taches.enqueue('rappels24', { de }, { key: 'rappels24:' + de });
}, 600000).unref();
taches.on('rappels24', p => ResaMails.rappels24({ de: p.de, lien: ONLINE ? Noms.urlApp('club', nomsOfficiels()) + '/' : '' }));
taches.on('mail', p => Mail.send(p));   // qui prévenir à chaque changement d'un club
const agendaLu = Agenda.createAgenda({ log: m => console.warn('/RAM Réservation : ' + m) });
const NomsResa = require('./lib/noms-resa.js').createNoms({ store });   // adresses /reservation/<nom>
/* offres des applis : limites de /Buvette Découverte et de /Dojo gratuit, contrôlées pour chaque opération et chaque sauvegarde des formules */
const VacScol = require('./lib/vacances-scolaires.js');
const Offres = require('./lib/offres.js'),offres = Offres.createOffres({ store, ram, admins: () => [...superIds] });   // superIds : plus bas, rempli au démarrage
ram.setGarde(offres.garde);
Formules.setGarde(offres.gardeFormules);
const reservation = require('./lib/reservation.js').createReservation({ ram, store, coachTables, Formules, taches, dojoPro: offres.dojoPro, Mail, agenda: agendaLu, push: { sendMany: (uids, msg) => taches.enqueue('push', { uids, msg }) }, log: m => console.warn('/RAM Réservation : ' + m) });   // planning de l'enseignant lu dans les vraies tables
/* e-mails de réservation vers l'enseignant, annulations et listes d'attente (le courrier de l'élève à la réservation part des routes) */
const ResaMails = require('./lib/resa-mails.js').createResaMails({ ram, store, taches, Mail, nvEtat: require('./lib/reservation.js').nvEtat, log: m => console.warn(m) });
const agendaAlerte = require('./lib/agenda-alerte.js').createAgendaAlerte({ store, agenda: agendaLu, push, Formules, log: m => console.warn('/Dojo : ' + m) });   // agenda relié devenu illisible : alerte dans la cloche
const googleAgenda = require('./lib/google-agenda.js').createGoogleAgenda({ ram, store, coachTables, taches, log: m => console.warn('/Dojo : ' + m) });   // les séances écrites dans Google Agenda, en temps réel
/* titres de juge-arbitre des adhérents d'un espace (clé → [« JAP2 »…]), gardés 10 minutes */
const titlesCache = new Map();
async function jaTitlesOf(spaceId) {
  const c = titlesCache.get(spaceId);
  if (c && Date.now() - c.at < 600000) return c.map;
  const g = await ram.groupsOf(spaceId), map = {};
  for (const [key, userId] of Object.entries((g && g.users) || {})) {
    const id = await store.getIdentity(userId).catch(() => null);
    if (id && Array.isArray(id.jaTitles) && id.jaTitles.length) map[key] = id.jaTitles;
  }
  titlesCache.set(spaceId, { at: Date.now(), map });
  return map;
}
/* identité du club : celle de son espace /Buvette (logo, sigle, couleur, adresse, terrains) recopiée dans le
   référentiel des clubs, et reprise par /Pista pour les nouveaux tournois */
async function syncClubIdentity(spaceId) {
  const sp = (await ram.spaces()).find(s => s.id === spaceId);
  const conf = sp && sp.club_id && await ram.confOf(spaceId);
  if (!conf) return;
  const info = conf.info || {}, tc = +info.courts || 0, pc = +info.pistes || 0;
  await clubs.update(sp.club_id, { logo: conf.logo || conf.logoD || null, short: conf.short || null, accent: conf.accent || null, address: info.addr || null,
    tennis_courts: tc || null, padel_courts: pc || null, sports: [tc && 'Tennis', pc && 'Padel'].filter(Boolean) });
}
function watchClubIdentity() {
  const timers = new Map();
  ram.onChange(id => { clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => { timers.delete(id); syncClubIdentity(id).catch(e => console.error('Identité du club :', e.message)); }, 4000)); });
}
/* le club d'un compte suit son club /Buvette (adhésion validée la plus récente) ;
   sans club /Buvette, il garde celui qu'il a choisi */
/* club principal d'un compte (celui de sa licence) : celui qu'il a choisi parmi ses clubs /Buvette,
   sinon son adhésion validée la plus récente ; les autres sont ses clubs secondaires */
async function mainClubOf(userId) {
  const id = await store.getIdentity(userId).catch(() => null), want = id && id.mainClub;
  if (want && (await store.listMemberships('user_id', userId)).some(r => r.source === 'ramclub' && r.status === 'actif' && r.club_id === want)) return want;
  return adhesions.ramClubOf(userId);
}
async function followRamClub(userId) {
  const u = await store.getUser(userId); if (!u || u.guest) return;
  const clubId = await mainClubOf(userId); if (!clubId || clubId === u.club_id) return;
  u.club = clubs.name(clubId); await store.saveUser(u);
  await syncAccountPlayer(u).catch(() => {});
}
const ONLINE = store.kind === 'supabase';

/* ---------------------------------------------------------------------
   utilitaires HTTP
   --------------------------------------------------------------------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

function json(res, code, obj, headers) {
  // compressée si l'appareil l'accepte (res._req : la requête, posée à l'entrée du serveur)
  return Compress.send(res._req, res, code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers || {}), JSON.stringify(obj));
}
/* fichier de l'appli : empreinte (ETag) pour que l'appareil ne retélécharge pas un fichier inchangé (réponse 304),
   et compression gardée en mémoire tant que le fichier ne change pas */
const tagOf = data => '"' + crypto.createHash('md5').update(data).digest('base64url').slice(0, 16) + '"';
/* noms de domaine des trois applis : une seule table (club/noms.js, lue aussi par le navigateur).
   NOMS_OFFICIELS=nouveaux : adresses écrites (e-mails, liens, webhook, présentation) et redirections des anciens noms ; absente : rien ne change. */
const Noms = require('./club/noms.js');
const hoteDe = req => String((req && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim().split(':')[0].toLowerCase();
const nomsOfficiels = () => Noms.officiel(process.env);
/* famille de noms des pages envoyées : les nouveaux noms dès qu'ils sont officiels, ou quand on y est déjà ; sinon les anciens */
const familleSortie = req => (nomsOfficiels() === 'nouveaux' ? 'nouveaux' : Noms.famille(hoteDe(req)));
/* routes qui ne sont jamais redirigées (interfaces, webhooks, connecteur, fichiers, liens déjà publiés) */
const SANS_REDIRECTION = /^\/(api|mcp|oauth|\.well-known|agenda|medias|r|css|js|img|fonts)(\/|$)|^\/(sw\.js|manifest\.webmanifest|favicon\.ico)$|\.[a-z0-9]{2,8}$/i;
function redirectionNoms(req, p, search) {
  if (nomsOfficiels() !== 'nouveaux' || (req.method !== 'GET' && req.method !== 'HEAD')) return '';
  const host = hoteDe(req);
  if (!Noms.appOf(host) || Noms.famille(host) !== 'anciens' || SANS_REDIRECTION.test(p)) return '';
  const to = Noms.versFamille(host, 'nouveaux');
  return to ? 'https://' + to + p + (search || '') : '';
}
function sendStatic(res, file, data, headers) {
  const tag = tagOf(data);
  const page = String((headers || {})['Content-Type'] || '').startsWith('text/html'), extra = (headers || {})._csp;
  const h = Object.assign({ ETag: tag }, headers, page ? Securite.pageHeaders(file, data, extra) : {});
  delete h._csp;
  if (String((res._req && res._req.headers['if-none-match']) || '') === tag) { res.writeHead(304, h); return res.end(); }
  return Compress.send(res._req, res, 200, h, data, file + tag);
}
/* le domaine de /Dojo (coach. ou, officiel, dojo.) branché sur ce serveur (domaine ajouté sur Render) : vérifié au démarrage
   puis toutes les 10 minutes. Sans réponse (DNS pas encore créé) : abandon après 6 s, en arrière-plan, sans rien bloquer. */
let coachLive = false;
const checkCoach = () => fetch(Noms.urlApp('coach', nomsOfficiels()) + '/coach-v2-icon-192.png', { signal: AbortSignal.timeout(6000) }).then(r => { coachLive = r.ok; }, () => { coachLive = false; });
if (ONLINE) { checkCoach(); const t = setInterval(checkCoach, 600000); if (t.unref) t.unref(); }
function redirect(res, to, headers) { res.writeHead(302, Object.assign({ Location: to }, headers || {})); res.end(); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', d => { b += d; if (b.length > 20e6) req.destroy(); });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(new Error('JSON invalide')); } });
  });
}
// corps brut (octets exacts) : nécessaire pour vérifier la signature des webhooks Shopify
function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', d => { chunks.push(d); n += d.length; if (n > 5e6) req.destroy(); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
/* Fichiers CSS et JS versionnés : les pages et feuilles de style citent « /css/x.css?v=empreinte ».
   Avec l'empreinte, le navigateur garde le fichier un an sans redemander (il change d'adresse quand
   son contenu change) ; sans elle, chaque page retéléchargeait tous les fichiers. */
const versions = new Map();   // chemin → { mtime, v }
function assetVersion(rel) {
  const file = path.join(ROOT, rel);
  try {
    const st = fs.statSync(file), c = versions.get(rel);
    if (c && c.mtime === st.mtimeMs) return c.v;
    const v = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
    versions.set(rel, { mtime: st.mtimeMs, v }); return v;
  } catch (e) { return ''; }
}
const ASSET_REF = /(["'(])(\/(?:css|js|fonts)\/[\w.-]+\.(?:css|js))(?=["')])/g;
const withVersions = text => text.replace(ASSET_REF, (m, q, rel) => { const v = assetVersion(rel); return v ? `${q}${rel}?v=${v}` : m; });
function sendFile(res, rel, versioned) {
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page introuvable'); }
    const ext = path.extname(file);
    // pages et feuilles de style : les fichiers qu'elles citent reçoivent leur empreinte de version
    if (ext === '.html' || ext === '.css') data = withVersions(data.toString('utf8'));
    if (ext === '.html') data = Noms.reecrire(data, familleSortie(res._req), nomsOfficiels() === 'anciens');
    // icônes (favicon, icône d'application) : toujours revérifiées pour que les changements de logo apparaissent
    const longCache = /\.(woff2|png|webp|jpg)$/.test(ext) && !/favicon|app-icon/.test(rel);
    const cache = versioned && /\.(css|js)$/.test(ext) ? 'public, max-age=31536000, immutable' : longCache ? 'public, max-age=604800' : 'no-cache';
    sendStatic(res, file, data, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache });
  });
}
// /Buvette : fichiers de l'appli (dossier club/). Pages, scripts et icônes toujours revérifiés,
// le service worker de l'appli gère le hors-ligne.
const CLUB_ROOT = path.join(__dirname, 'club');
const Bascule = require('./lib/bascule.js');   // les adresses habituelles ouvrent les applis réécrites, retour possible
// pages de /Buvette à adresse propre : connexion (et inscription, mot de passe oublié), présentation et démo.
// L'adresse de base (comme /Pista) : l'appli pour un compte connecté, sinon la présentation ;
// /demo : l'appli de démonstration (club fictif), connecté ou non.
const CLUB_PAGES = { '/connexion': '/connexion.html', '/inscription': '/connexion.html', '/mot-de-passe-oublie': '/connexion.html', '/presentation': '/presentation.html' };
// l'appli /Buvette : la page réécrite (24/12/2026), ou l'ancienne pour un retour (lib/bascule.js)
const pageBuvette = req => (Bascule.anciennes(req) ? '/index.html' : '/buvette.html');
const bundler = require('./lib/bundle.js').createBundler(CLUB_ROOT);   // un seul fichier au lieu d'une quarantaine
function sendClub(res, rel, logged) {
  // le fichier réuni : son adresse porte son empreinte, gardé un an par l'appareil
  const b = /^\/b-[0-9a-f]{16}\.js$/.test(rel || '') ? bundler.file(rel) : null;
  if (b) return sendStatic(res, rel, b, { 'Content-Type': MIME['.js'], 'Cache-Control': 'public, max-age=31536000, immutable' });
  // la présentation réécrite (24/12/2026) ; l'ancienne reste pour un retour (lib/bascule.js)
  if ((rel === '/presentation' || ((!rel || rel === '/') && !logged)) && !Bascule.anciennes(res._req)) return sendPublique(res, '/accueil-buvette.html');
  if ((!rel || rel === '/') && !logged) rel = '/presentation.html';
  if (CLUB_PAGES[rel]) rel = CLUB_PAGES[rel];
  // sur son domaine, /index.html est l'adresse des anciennes notifications et des applis installées : la même appli
  if (!rel || rel === '/' || rel === '/demo' || (rel === '/index.html' && Noms.appOf(hoteDe(res._req)) === 'club')) rel = pageBuvette(res._req);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(CLUB_ROOT, rel));
  if (!file.startsWith(CLUB_ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page introuvable'); }
    const ext = path.extname(file);
    const appli = APPLI.exec(rel);
    if (appli) data = bundler.page(rel, data);
    else if (ext === '.html' && familleSortie(res._req) === 'nouveaux') data = Noms.reecrire(data.toString('utf8'), 'nouveaux', nomsOfficiels() === 'anciens');
    const longCache = /\.(png|webp|jpg|woff2)$/.test(ext) && !/icon|favicon/.test(rel);
    // l'appli elle-même : le service worker ne garde en cache (hors ligne) que cette page, jamais la présentation ni la connexion
    sendStatic(res, file, data, Object.assign({ 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': longCache ? 'public, max-age=604800' : 'no-cache' }, appli ? { 'X-Club-Page': { dojo: 'dojo', pista: 'pista', buvette: 'buvette' }[appli[1]] || 'appli',_csp: bundler.empreintes(data) } : {}));
  });
}
/* Pages publiques réécrites (présentations, connexion, réservation) : fichiers de club/, ouverts à des adresses sans rapport avec leur
   dossier (/connexion, /r/<club>/<enseignant>…). Leurs fichiers relatifs reçoivent donc le chemin du domaine : la racine sur dojo. et
   buvette., /club/ ailleurs. app : couleurs de la page. */
const ACCES = /^\/(connexion|inscription|mot-de-passe-oublie|reinitialiser)$/;   // les quatre adresses de la connexion
function sendPublique(res, rel, app) {
  const file = path.join(CLUB_ROOT, rel), hote = Noms.appOf(hoteDe(res._req)), base = hote === 'coach' || hote === 'club' ? '/' : '/club/';
  fs.readFile(file, 'utf8', (err, html) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page introuvable'); }
    html = html.replace(/ (href|src)="(?![a-z]+:|[/#?])/g, ` $1="${base}`);
    if (app) html = html.replace(/<html([^>]*) data-app="[a-z]+"/, `<html$1 data-app="${app}"`);
    if (familleSortie(res._req) === 'nouveaux') html = Noms.reecrire(html, 'nouveaux', nomsOfficiels() === 'anciens');
    sendStatic(res, file, Buffer.from(html), { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
  });
}
/* Compression définitive de tous les fichiers de l'appli : mise en file au démarrage (après le démarrage et la réponse du
   contrôle de santé), préparée en arrière-plan un fichier à la fois par lib/compress.js. Un visiteur arrivé avant reçoit
   une compression rapide. Les mêmes clés (chemin + empreinte) que sendStatic : un fichier préparé est servi tel quel. */
const TEXTE = /\.(html|js|css|svg|json|webmanifest)$/, APPLI = /\/(index|coach|dojo|pista|buvette)\.html$/;
function preparerCompression() {
  const walk = (dir, out) => {
    let l = []; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
    l.forEach(e => { const p = path.join(dir, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, out); } else if (TEXTE.test(e.name)) out.push(p); });
    return out;
  };
  const poser = (file, data) => Compress.preparer(file + tagOf(data), data, MIME[path.extname(file)] || '', ['br']);
  const prio = [], reste = [];
  // chaque tâche lit son fichier au moment de son tour : le démarrage ne lit rien
  const club = walk(CLUB_ROOT, []).map(file => ({ file, rel: '/' + path.relative(CLUB_ROOT, file).split(path.sep).join('/') }));
  const tacheClub = ({ file, rel }) => () => {
    let data = fs.readFileSync(file);
    const appli = APPLI.test(rel);
    if (appli) data = bundler.page(rel, data);
    poser(file, data);
  };
  // /Buvette et /Dojo : pages d'abord, puis leurs fichiers réunis (le paquet de /Dojo pèse plus d'1 Mo)
  club.filter(c => APPLI.test(c.rel)).forEach(c => prio.push(tacheClub(c)));
  prio.push(() => bundler.tout().forEach(([rel, data]) => poser(rel, data)));
  // /Pista : pages, scripts, styles (mêmes transformations que sendFile)
  walk(ROOT, []).forEach(file => prio.push(() => {
    let data = fs.readFileSync(file); const ext = path.extname(file);
    if (ext === '.html' || ext === '.css') data = withVersions(data.toString('utf8'));
    poser(file, data);
  }));
  club.filter(c => !APPLI.test(c.rel)).forEach(c => reste.push(tacheClub(c)));
  const taches = prio.concat(reste);
  // une tâche à la fois, en laissant la main au serveur entre deux
  let i = 0;
  const suite = () => { if (i >= taches.length) return; try { taches[i++](); } catch (e) { console.error('prépa', e.message); } setImmediate(suite); };
  suite();
}
function lanAddresses() {
  const out = [];
  Object.values(os.networkInterfaces()).forEach(l => (l || []).forEach(i => { if (i.family === 'IPv4' && !i.internal) out.push(i.address); }));
  return out;
}
// adresse publique du logiciel pour les liens envoyés par e-mail (jamais déduite de l'en-tête Host en ligne)
const appUrl = req => process.env.APP_URL || (ONLINE ? Noms.urlApp('ja', nomsOfficiels()) : origin(req));
const origin = req => `${(req.headers['x-forwarded-proto'] || 'http').split(',')[0]}://${req.headers['x-forwarded-host'] || req.headers.host}`;
// l'appli de l'enseignant (/Dojo) pour les liens des e-mails qui lui sont adressés : le nom officiel (NOMS_OFFICIELS), ou /coach/ en local
const coachUrl = req => (ONLINE ? Noms.urlApp('coach', nomsOfficiels()) + '/' : origin(req) + '/coach/');
/* administrateurs : e-mails listés dans ADMIN_EMAILS (Render), ou offre « admin » */
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'baptiste.belier@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!(u && !u.guest && (ADMIN_EMAILS.includes(String(u.email || '').toLowerCase()) || u.plan === 'admin'));
/* /Buvette : l'administrateur de l'appli (e-mails ADMIN_EMAILS seulement) a tous les droits dans ses clubs,
   bureau et enseignant compris ; liste des comptes recalculée au démarrage puis toutes les 10 minutes */
const superIds = new Set();
async function loadSuper() {
  // un compte par e-mail d'administrateur (jamais la liste de tous les comptes)
  const l = (await Promise.all(ADMIN_EMAILS.map(e => store.getUserByEmail(e).catch(() => null)))).filter(u => u && !u.guest);
  superIds.clear(); l.forEach(u => superIds.add(u.id));
}
ram.setSuper(id => superIds.has(id));
loadSuper(); setInterval(loadSuper, 600000).unref();
// offres : essai, actif (abonnement payé), offert (accès gratuit), admin
const PLANS = { essai: 'Essai', actif: 'Abonné', offert: 'Accès offert', admin: 'Administrateur' };
const freeAccess = u => isAdmin(u) || (u && u.plan === 'offert');
const { splitName } = require('./lib/names');
const AccesResa = require('./lib/acces-resa.js');
/* fichiers de public/ servis aussi sur les adresses de /Buvette et /Dojo : styles, polices, le script de connexion des pages publiques de réservation,
   et le dessin du code à scanner (carte de l'enseignant) */
const PARTAGES_PUBLICS = /^\/(css|fonts)\/|^\/js\/(compte-public|qr)\.js$/;
/* titres de juge-arbitre reconnus, par sport */
const JA_TITLES = { tennis: ['JAT1', 'JAT2', 'JAT3'], padel: ['JAP1', 'JAP2', 'JAP3'] };
let refDir = null;   // juges-arbitres /Pista proposés dans les tournois, recalculés toutes les 2 minutes
const publicUser = u => u && { id: u.id, email: u.email, name: u.name, ...splitName(u), avatar: u.avatar || '', club: u.club, clubId: u.club_id || null, jaTitles: Array.isArray(u.jaTitles) ? u.jaTitles : [], hasPassword: !!u.pass_hash, guest: !!u.guest, plan: isAdmin(u) ? 'admin' : (u.plan || 'essai'),
  planLabel: PLANS[isAdmin(u) ? 'admin' : (u.plan || 'essai')], admin: isAdmin(u), free: freeAccess(u) };

/* droits d'accès d'un compte (essai, abonné, lecture seule), gardés 1 min par compte */
const accessCache = new Map();
async function accessFor(u) {
  if (!u) return Access.accessOf(null);
  const c = accessCache.get(u.id);
  if (c && Date.now() - c.at < 60000) return c.a;
  // abonnement et tournois lus en même temps (un seul aller-retour vers la base au lieu de deux)
  const [billing, tours] = u.guest ? [null, []] : await Promise.all([store.getBilling(u.id).catch(() => null), store.listTournaments(u.id).catch(() => [])]);
  const a = Access.accessOf(u, billing, tours, freeAccess(u));
  accessCache.set(u.id, { at: Date.now(), a });
  return a;
}
// droit du propriétaire gardé 60 s : sans cela, chaque point et chaque carte du tirage attendaient la base
const accessOfOwner = async id => { const c = accessCache.get(id); return c && Date.now() - c.at < 60000 ? c.a : accessFor(await store.getUser(id)); };

/* compte de la session : gardé 20 s en mémoire (chaque page et chaque appel n'interroge plus la base),
   oublié dès que le compte est enregistré ou supprimé */
const userCache = new Map();
let clubDir = null;   // annuaire des clubs (/Buvette + tournois /Pista), recalculé toutes les 5 minutes
['saveUser', 'deleteUser'].forEach(fn => { const orig = store[fn].bind(store); store[fn] = async (x, ...rest) => { userCache.delete(typeof x === 'object' ? x.id : x); try { return await orig(x, ...rest); } finally { userCache.delete(typeof x === 'object' ? x.id : x); } }; });
async function currentUser(req) {
  const s = Auth.sessionOf(req);
  if (!s) return null;
  const c = userCache.get(s.id);
  let u;
  if (c && Date.now() - c.at < 20000) u = c.u;
  else {
    u = await store.getUser(s.id);
    if (u) userCache.set(s.id, { u, at: Date.now() }); else userCache.delete(s.id);
  }
  // mot de passe changé depuis l'ouverture de cette session : elle n'est plus valable
  return u && Auth.sessionMatches(s, u) ? u : null;
}

/* ---------------------------------------------------------------------
   salons de tournoi (état en mémoire + sauvegarde différée)
   --------------------------------------------------------------------- */
const rooms = new Map();

async function getRoom(id) {
  let room = rooms.get(id);
  if (room) { room.seen = Date.now(); return room; }
  const row = await store.getTournament(id);
  if (!row) return null;
  if (rooms.has(id)) return rooms.get(id);
  row.state = autreMoteur(row.state) ? row.state : Engine.migrate(row.state || Engine.initialState());
  room = { row, rev: 1, history: [], clients: new Set(), timer: null, seen: Date.now() };
  rooms.set(id, room);
  return room;
}
/* enregistrer tout de suite (clôture, réouverture) au lieu d'attendre le délai de saveRoom */
async function enregistrerTout(room) {
  clearTimeout(room.timer); room.timer = null;
  room.row.updated_at = Date.now(); clubDuTournoi(room);
  await store.saveTournament(room.row).catch(e => console.error('Sauvegarde impossible :', e.message));
  jaClub.schedule(room, msg => console.error(msg));
  if (Ani.isAnimation(room.row.state)) aniParticipations(room).catch(e => console.error('Animation, historique des joueurs :', e.message));
}
/* club organisateur relié dès l'enregistrement (référentiel des clubs, sans en créer : une faute de frappe ne crée pas de club) */
function clubDuTournoi(room) {
  const nom = (room.row.state.tournament || {}).club, c = nom && clubs.lookup(nom);
  if (c && room.row.club_id !== c.id) room.row.club_id = c.id;
}
function saveRoom(room) {
  clearTimeout(room.timer);
  room.timer = setTimeout(() => {
    room.row.updated_at = Date.now(); clubDuTournoi(room);
    store.saveTournament(room.row).catch(e => console.error('Sauvegarde impossible :', e.message));
    jaClub.schedule(room, msg => console.error(msg));   // publication /Buvette tenue à jour
    if (Ani.isAnimation(room.row.state)) aniParticipations(room).catch(e => console.error('Animation, historique des joueurs :', e.message));
  }, 700);
}
/* images (logos du club, des partenaires) : envoyées une seule fois, à part.
   Dans l'état diffusé à chaque point, chaque image est remplacée par un lien court /api/img/<empreinte>
   que le navigateur garde en cache ; l'état enregistré conserve les images complètes. */
const IMG = new Map(), IMG_HASH = new Map();   // empreinte → data URL ; data URL → empreinte
const IMG_RE = /^\/api\/img\/([a-f0-9]{20})$/;
function stripImages(v) {
  if (typeof v === 'string') {
    if (v.length > 300 && v.startsWith('data:image/')) {
      // empreinte gardée : une image n'est hachée qu'une fois, pas à chaque point marqué
      let h = IMG_HASH.get(v);
      if (!h) {
        h = crypto.createHash('sha1').update(v).digest('hex').slice(0, 20);
        if (IMG_HASH.size > 500) IMG_HASH.clear();
        IMG_HASH.set(v, h);
      }
      IMG.set(h, v); return '/api/img/' + h;
    }
    return v;
  }
  if (Array.isArray(v)) return v.map(stripImages);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = stripImages(v[k]); return o; }
  return v;
}
// une action renvoyée par un écran peut contenir ces liens : on remet les images complètes avant de l'appliquer
function restoreImages(v) {
  if (typeof v === 'string') { const m = v.match(IMG_RE); return m && IMG.has(m[1]) ? IMG.get(m[1]) : v; }
  if (Array.isArray(v)) return v.map(restoreImages);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = restoreImages(v[k]); return o; }
  return v;
}
/* direct : état complet à l'ouverture d'un écran, puis seulement ce qui change pour les écrans qui le savent lire (diff=1).
   room.sent : dernier état diffusé, sans ses images, gardé pour calculer la différence suivante. */
const sse = o => `data: ${JSON.stringify(o)}\n\n`;
// prive (téléphones des participants) ne part jamais dans le direct : le juge-arbitre le lit par /tels
const etatPublic = st => { const { prive, ...reste } = st; return stripImages(reste); };
function fullMsg(room) {
  if (!room.sent || room.sent.rev !== room.rev) room.sent = { rev: room.rev, state: etatPublic(room.row.state), msg: null };
  return room.sent.msg || (room.sent.msg = sse({ rev: room.rev, state: room.sent.state, canUndo: room.history.length > 0, cid: room.cid }));
}
const stateMsg = fullMsg;
function broadcast(room) {
  const prev = room.sent, canUndo = room.history.length > 0;
  const hasDiff = [...room.clients].some(c => c.diff);
  let patch = null;
  if (hasDiff && prev && prev.rev === room.rev - 1) {
    const next = etatPublic(room.row.state), ops = Engine.diffState(prev.state, next);
    room.sent = { rev: room.rev, state: next, msg: null };
    patch = sse({ rev: room.rev, base: prev.rev, patch: ops, canUndo, cid: room.cid });   // cid : l'action que cet état vient de recevoir
  }
  // l'état complet n'est mis en texte que si quelqu'un en a besoin : ancien écran, ou différence trop lourde
  const full = !patch || patch.length > 20000 || [...room.clients].some(c => !c.diff) ? fullMsg(room) : null;
  const forDiff = patch && (!full || patch.length < full.length * 0.6) ? patch : full;
  for (const c of room.clients) c.res.write(c.diff ? forDiff : full);
}
// libère la mémoire des tournois inactifs
setInterval(() => {
  for (const [id, r] of rooms) if (!r.clients.size && Date.now() - r.seen > 2 * 3600000) { clearTimeout(r.timer); store.saveTournament(r.row).catch(() => {}); rooms.delete(id); }
}, 10 * 60000);

/* droits d'accès à un tournoi */
const VIEW_ACTIONS = new Set(['noop', 'draw/flip', 'draw/flipRandom']);
const SCORE_ACTIONS = new Set(['noop', 'match/point', 'match/undoPoint', 'match/game', 'match/set', 'match/ungame', 'match/server', 'match/start', 'display/set', 'ani/score',
  // tirage au sort depuis la télécommande (l'annuler reste réservé au juge-arbitre)
  'draw/prepare', 'draw/flip', 'draw/flipRandom', 'draw/auto']);
// anti-force brute : au-delà de 10 codes PIN / clés faux en 15 min, l'appareil est bloqué pour ce tournoi
const accessFails = new Map();
/* écrans TV appairés par QR code (lib/ecrans.js) : codes en mémoire, limites par adresse IP et par compte */
const ecrans = require('./lib/ecrans.js').createEcrans();
const ecranLimites = new Map();
function ecranLimite(k, max, ms) {
  const t = Date.now(), e = ecranLimites.get(k);
  if (!e || t > e.until) { ecranLimites.set(k, { n: 1, until: t + ms }); if (ecranLimites.size > 20000) ecranLimites.clear(); return false; }
  return ++e.n > max;
}
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
/* « Déjà élève ? » depuis un lien d'inscription (corps avec p et t) : la même brique, branchée sur la publication au lieu de la page de réservation */
const resaDe = b => b && b.p ? { pubConnu: (c, k, e) => reservation.pubConnuNv(String(c), String(b.p), String(b.t || ''), e), pubCreneaux: async () => ({ coach: await reservation.pubNvCoach(String(b.c || ''), String(b.p), String(b.t || '')) }) } : reservation;
/* nom et photo affichés dans l'en-tête des pages publiques, pour le compte connecté (le sien seulement) */
const compteAffiche = async cu => {
  const id = await store.getIdentity(cu.id).catch(() => null), nom = [(id && id.first) || '', (id && id.last) || ''].filter(Boolean).join(' ') || String(cu.name || '').trim();
  return { nom, avatar: !!(id && typeof id.avatar === 'string' && id.avatar.startsWith('data:image/')) };
};
/* limite de débit simple : plus de `max` appels par fenêtre de `ms` pour une même clé */
const limites = new Map();
const limite = (cle, max, ms) => { const now = Date.now(), a = limites.get(cle); if (!a || now - a.t > ms) { limites.set(cle, { n: 1, t: now }); return false; } a.n++; return a.n > max; };
setInterval(() => { const now = Date.now(); for (const [k, a] of limites) if (now - a.t > 15 * 60000) limites.delete(k); }, 15 * 60000).unref();
setInterval(() => { const now = Date.now(); for (const [k, f] of accessFails) if (now > f.until) accessFails.delete(k); }, 15 * 60000);
/* juge-arbitre adjoint : un compte dont l'e-mail est dans la liste du tournoi ; mêmes droits que le propriétaire,
   sauf supprimer le tournoi et choisir les adjoints */
const estAdjoint = (u, row) => !!(u && !u.guest && u.email && Array.isArray(row.adjoints) && row.adjoints.includes(String(u.email).toLowerCase()));
const peutGerer = (u, row) => !!u && (u.id === row.owner || estAdjoint(u, row));
async function access(req, url, room) {
  const me = await currentUser(req), uid = (me || {}).id;
  if (uid && uid === room.row.owner) return 'owner';
  if (estAdjoint(me, room.row)) return 'owner';
  const pin = req.headers['x-pin'] || url.searchParams.get('pin');
  const k = req.headers['x-key'] || url.searchParams.get('k');
  if (!pin && !k) return null;
  const fk = clientIp(req) + '|' + room.row.id, f = accessFails.get(fk);
  if (f && f.n >= 10 && Date.now() < f.until) return 'blocked';
  if (pin && pin === room.row.pin) return 'score';
  if (k && k === room.row.key) return 'view';
  const n = f && Date.now() < f.until ? f.n + 1 : 1;
  accessFails.set(fk, { n, until: Date.now() + 15 * 60000 });
  return null;
}

async function newTournament(owner, opts) {
  // animation (americano…) : son propre état, son propre moteur
  const state = opts.interne ? Int.initialState(opts.interne) : opts.animation ? Ani.initialState(opts.animation) : Engine.initialState();
  if (!opts.animation && !opts.interne) {
    if (opts.demo) Engine.reduce(state, { type: 'demo/load', payload: { n: 16 } });
    if (opts.profile) Engine.reduce(state, { type: 'profile/apply', payload: { profile: opts.profile } });
    if (opts.template) Engine.reduce(state, { type: 'template/apply', payload: { template: opts.template } });
  }
  if (opts.name) state.tournament.name = opts.name;
  if (opts.example) state.tournament.example = true;   // tournoi d'exemple de l'inscription : hors limite de l'essai
  // identité du club (référentiel, venue de /Buvette) : adresse, logo et pistes de padel par défaut
  const cl = !opts.state && clubs.lookup((state.tournament || {}).club);
  if (cl) {
    if (!state.tournament.address && cl.address) state.tournament.address = cl.address;
    if (!state.tournament.logo && cl.logo) state.tournament.logo = cl.logo;
    const defCourts = state.courts.every((c, i) => c.name === 'Terrain ' + (i + 1));
    if (cl.padel_courts && defCourts) state.courts = Array.from({ length: Math.min(16, cl.padel_courts) }, (_, i) => ({ id: 'c' + (i + 1), name: 'Piste ' + (i + 1), start: state.tournament.startTime || '09:00' }));
  }
  if (opts.state) Object.assign(state, autreMoteur(opts.state) ? JSON.parse(JSON.stringify(opts.state)) : Engine.migrate(JSON.parse(JSON.stringify(opts.state))));
  const row = { id: Auth.randomId(10), owner, key: Auth.randomId(16), pin: Auth.randomPin(), created_at: Date.now(), updated_at: Date.now(), state };
  await store.saveTournament(row);
  return row;
}

/* noms et horaires des terrains repris automatiquement dans les réglages du compte (hors démo) */
async function rememberCourts(room) {
  const u = await store.getUser(room.row.owner);
  if (!u || u.guest) return;
  const profile = (await store.getProfile(u.id)) || {};
  profile.courts = room.row.state.courts.map(c => ({ name: c.name, start: c.start, logo: c.logo || '' }));
  await store.saveProfile(u.id, profile);
}

/* action appliquée par le serveur lui-même (clôture, réouverture) */
function applyServerAction(room, action) {
  const before = JSON.stringify(room.row.state);
  const draft = JSON.parse(before);
  reducerOf(draft).reduce(draft, action);
  room.history.push(before); if (room.history.length > 60) room.history.shift();
  room.row.state = draft; room.rev++; saveRoom(room); broadcast(room);
}

/* tournois et animations publiés sur /Buvette, inscriptions depuis l'appli du club (lib/jaclub.js) */
const jaClub = require('./lib/jaclub.js').createJaClub({ store, ram, clubs, Engine, Ani, getRoom, applyServerAction, push: { sendMany: (uids, msg) => taches.enqueue('push', { uids, msg }) } });
// tournois internes : rappel aux joueurs deux jours avant la date limite de leur tour
{ const t = setInterval(() => jaClub.relances(() => store.listAllTournaments()).catch(e => console.error('Rappels des tournois internes :', e.message)), 3 * 3600000); if (t.unref) t.unref(); }

/* ---------------------------------------------------------------------
   base de joueurs : un joueur = une licence (ou, à défaut, NOM + prénom)
   --------------------------------------------------------------------- */
const publicPlayer = pl => ({ id: pl.id, last: pl.last, first: pl.first, licence: pl.licence, rank: pl.rank, clubId: pl.club_id || null, club: clubs.name(pl.club_id) || undefined,
  sex: pl.sex || undefined, birthYear: pl.birth_year || undefined, padelLevel: pl.padel_level || undefined, tennisRank: pl.tennis_rank || undefined });
async function upsertPlayerFrom(pl, owner) {
  const licence = String(pl.licence || '').replace(/\s+/g, '').toUpperCase();   // chiffres et une lettre : même numéro quelle que soit la casse
  const last = String(pl.last || '').trim().toUpperCase(), first = String(pl.first || '').trim();
  let p = (pl.playerId && await store.getPlayer(pl.playerId)) || await store.findPlayer(licence, nameKey(last, first));
  const now = Date.now();
  if (!p) p = { id: 'j' + Auth.randomId(12), created_at: now, created_by: owner };
  Object.assign(p, { last: last || p.last, first: first || p.first, licence: licence || p.licence || '', rank: pl.rank || p.rank || '', updated_at: now });
  // club du joueur saisi par le juge-arbitre ; la fiche d'un compte garde le club choisi par son titulaire
  const withClub = !p.user_id && String(pl.club || '').trim();
  if (withClub) p.club_id = await clubs.idOf(pl.club, { by: owner }).catch(() => p.club_id || null);
  await store.savePlayer(p);   // clé du nom et recherche recalculées par le stockage
  if (withClub) await adhesions.addTournamentPlayer(p).catch(e => console.error('Adhésion du joueur :', e.message));
  return p;
}

/* section Joueurs de /Pista : palmarès, classements du mois, notes (lib/joueurs.js) */
const joueurs = require('./lib/joueurs.js').createJoueurs({
  store, Engine, Ani, Int, enMemoire: id => rooms.get(id), clubNom: id => clubs.name(id), uneFiche: upsertPlayerFrom, log: m => console.warn(m),
  // un nouveau classement suit dans le tournoi à venir, comme si le juge-arbitre le corrigeait lui-même
  majTournoi: async (id, nouveau) => {
    const room = await getRoom(id), T = room && room.row.state;
    if (!T || T.kind || T.tournament.closed || T.draw || T.convoc) return false;
    let change = false;
    for (const pr of T.pairs.filter(x => !x.withdrawn)) {
      const fields = {};
      ['p1', 'p2'].forEach(c => { const r = pr[c] && nouveau(pr[c]); if (r) fields[c] = Object.assign({}, pr[c], { rank: r }); });
      if (Object.keys(fields).length) { applyServerAction(room, { type: 'pair/update', payload: { id: pr.id, fields } }); change = true; }
    }
    return change;
  }
});
// « Est-ce toi ? » : téléphone et e-mail masqués d'une fiche sans compte
const coordonnees = require('./lib/coordonnees.js').createCoordonnees({ ram, joueurs });
taches.on('classements', async p => { const l = await joueurs.aPrevenir(); if (l.length) await push.sendMany(l, { title: '/Pista', body: 'Nouveau mois : les classements padel et tennis de tes joueurs sont à mettre à jour.', url: '/club/pista.html#/classements', tag: 'classements-' + p.m, app: 'ja' }); });

/* ---------- fiche joueur de chaque compte /RAM ----------
   Chaque compte (créé depuis /Pista ou /Buvette : c'est la même inscription) a sa propre fiche joueur,
   qui suit le compte : nom, prénom, licence et classement padel sont recopiés à chaque modification du profil.
   Seule exception : une fiche saisie par un juge-arbitre qui porte la même licence est la même personne :
   le compte la reprend, avec son historique. Une fiche n'appartient qu'à un seul compte. */
const playerKeys = pl => pl;   // clé du nom et recherche : recalculées par store.savePlayer (lib/store.js)
// le compte passe sur une autre fiche (choisie par « Est-ce toi ? » ou trouvée par sa licence)
async function moveAccountPlayer(u, id, pl) {
  const old = id.player && id.player !== pl.id ? await store.getPlayer(id.player).catch(() => null) : null;
  // l'ancienne est la même personne : réunie à la nouvelle avec ses résultats. Laissée sans compte, elle serait
  // aussitôt proposée à nouveau par « Est-ce toi ? », sans fin
  if (old && old.user_id === u.id) await reconciliation.reunir(pl, old.id);
  pl.user_id = u.id; id.player = pl.id;
}
/* crée ou met à jour la fiche du compte ; extra : { rank } (classement padel venu de /Buvette) */
async function syncAccountPlayer(u, extra = {}) {
  if (!u || u.guest) return null;
  const id = Object.assign({}, await store.getIdentity(u.id).catch(() => null));
  const nm = splitName(Object.assign({}, u, id)), first = String(nm.first || '').trim(), last = String(nm.last || '').trim().toUpperCase();
  if (!first && !last) return null;
  const licence = String(id.licence || '').toUpperCase(), now = Date.now(), was = id.player;   // moveAccountPlayer change id.player en route
  let pl = id.player ? await store.getPlayer(id.player).catch(() => null) : null;
  if (pl && pl.user_id && pl.user_id !== u.id) pl = null;
  // même licence qu'une fiche de juge-arbitre qui n'est à personne : c'est la sienne, il la reprend
  if (licence && (!pl || pl.licence !== licence)) {
    const lic = await store.findPlayer(licence, '\u0000').catch(() => null);
    if (lic && lic.licence === licence && lic.id !== (pl && pl.id) && (!lic.user_id || lic.user_id === u.id)) { await moveAccountPlayer(u, id, lic); pl = lic; }
  }
  if (!pl) pl = { id: 'j' + Auth.randomId(12), created_at: now, created_by: 'compte', rank: '' };
  Object.assign(pl, { user_id: u.id, last: last || pl.last || '', first: first || pl.first || '', licence: licence || pl.licence || '', updated_at: now });
  if (extra.rank !== undefined) pl.rank = String(extra.rank || '').slice(0, 12);
  if (u.club_id) pl.club_id = u.club_id;   // le club du compte devient celui de sa fiche
  await store.savePlayer(playerKeys(pl));
  if (was !== pl.id) { id.player = pl.id; await store.saveIdentity(u.id, id); }
  await ram.linkPlayer(u.id, pl.id).catch(() => {});
  await adhesions.syncAccount(u, pl.id).catch(e => console.error('Adhésion du compte :', e.message));   // son club de licence pour la saison
  return pl.id;
}
const ensureAccountPlayer = u => syncAccountPlayer(u);
// au démarrage : les comptes existants reçoivent leur fiche (dans l'ordre de création, le premier compte au même nom l'emporte)
async function ensureAllAccountPlayers(log) {
  const users = (await store.listUsers()).filter(u => !u.guest).sort((a, b) => (a.created_at || 0) - (b.created_at || 0));
  let n = 0;
  for (const u of users) { try { const before = (await store.getIdentity(u.id).catch(() => null)) || {}; if (!before.player && await ensureAccountPlayer(u)) n++; } catch (e) {} }
  if (n) log(`Base de joueurs : ${n} fiche(s) créée(s) ou rattachée(s) pour les comptes /RAM`);
}

/* une personne = une fiche (07/12/2026) : clés de nom recalculées une fois avec la règle des traits d'union,
   puis fusions sûres des fiches en double (lib/reconciliation.js), pour que les tournois /Pista suivent le compte
   dans /Buvette et /Dojo */
let fusionsEnCours = null;
function fusionsAuto() {
  if (fusionsEnCours) return fusionsEnCours;
  fusionsEnCours = (async () => {
    const fait = (await store.getSetting('nameKeys2').catch(() => null)) || {};
    if (!fait.at) {
      let n = 0;
      for (const pl of await store.listAllPlayers()) { const k = nameKey(pl.last, pl.first); if (pl.name_key !== k || !String(pl.search || '').includes(k.split('|')[0])) { await store.savePlayer(pl); n++; } }
      await store.saveSetting('nameKeys2', { at: Date.now(), n });
      if (n) console.log(`  Fiches joueurs : ${n} clé(s) de nom recalculée(s)`);
    }
    const r = await reconciliation.fusionsSures(m => console.log('  ' + m));
    if (r.fait) console.log(`  Fiches joueurs : ${r.fait} fusion(s) sûre(s), sauvegarde ${r.sauvegarde}`);
    return r;
  })().catch(e => { console.error('  Fusions des fiches :', e.message); return { fait: 0 }; }).finally(() => { fusionsEnCours = null; });
  return fusionsEnCours;
}
async function weeklyReconcile() {
  const last = (await store.getSetting('reconciliation')) || {};
  if (Date.now() - (+last.at || 0) < 7 * 864e5) return;
  await store.saveSetting('reconciliation', { at: Date.now() });   // noté d'abord : plusieurs serveurs ne la lancent pas ensemble
  await ensureAllAccountPlayers(msg => console.log('  ' + msg)).catch(e => console.error('  Fiches joueurs des comptes :', e.message));
  await ensureClubLinks(msg => console.log('  ' + msg)).catch(e => console.error('  Clubs :', e.message));
}
/* au démarrage : les données saisies avant le référentiel des clubs y sont rattachées (une seule fois :
   seul ce qui n'a pas encore de club_id est repris) */
async function ensureClubLinks(log) {
  await clubs.load();
  let nU = 0, nR = 0, nT = 0, nP = 0;
  const users = (await store.listUsers()).filter(u => !u.guest);
  for (const u of users) {
    try {
      if (!u.club) { const pr = await store.getProfile(u.id).catch(() => null); if (pr && String(pr.club || '').trim()) u.club = String(pr.club).trim().slice(0, 120); }   // club des réglages du juge-arbitre
      if (u.club && !u.club_id) { await store.saveUser(u); if (u.club_id) { nU++; await syncAccountPlayer(u).catch(() => {}); } }
    } catch (e) {}
  }
  for (const s of await ram.spaces().catch(() => [])) {
    if (s.club_id) continue;
    const c = await clubs.resolve(s.name).catch(() => null); if (c) { await ram.linkClub(s.id, c.id); nR++; }
  }
  // adhésions : clubs des comptes et adhérents des espaces /Buvette, pour la saison en cours
  for (const u of users) if (u.club_id) { const id = await store.getIdentity(u.id).catch(() => null); await adhesions.syncAccount(u, id && id.player).catch(() => {}); }
  await adhesions.syncAllSpaces();
  await progression.syncAllSpaces();
  await groupes.syncAllSpaces();
  await fiches.syncAllSpaces({ premier: true });
  await ram.eachSpace(id => syncClubIdentity(id));
  for (const meta of await store.listAllTournaments()) {
    const s = meta.summary || meta;
    if (meta.club_id || !s.closed || s.example || !String(s.club || '').trim()) continue;
    try {
      const parts = await store.participationsOf('tournament_id', meta.id);
      if (!parts.length) continue;   // tournoi de démonstration : rien n'est entré dans la base
      const club = await clubs.resolve(s.club, { by: meta.owner }); if (!club) continue;
      const row = rooms.has(meta.id) ? rooms.get(meta.id).row : await store.getTournament(meta.id);
      if (!row) continue;
      await store.saveTournament(row); await store.setParticipationsClub(meta.id, club.id); nT++;
      // club de chaque joueur, tel que saisi par le juge-arbitre
      for (const pair of (row.state && row.state.pairs) || []) for (const pl of [pair.p1, pair.p2]) {
        if (!pl || !pl.playerId || !String(pl.club || '').trim()) continue;
        const fiche = await store.getPlayer(pl.playerId).catch(() => null);
        if (fiche && !fiche.club_id && !fiche.user_id) { fiche.club_id = await clubs.idOf(pl.club, { by: meta.owner }); await store.savePlayer(fiche); await adhesions.addTournamentPlayer(fiche).catch(() => {}); nP++; }
      }
    } catch (e) {}
  }
  if (nU + nR + nT + nP) log(`Clubs : ${clubs.list().length} au référentiel — ${nU} compte(s), ${nR} espace(s) /Buvette, ${nT} tournoi(s), ${nP} fiche(s) joueur rattaché(s)`);
}

/* animation terminée : sa place entre dans l'historique de chaque joueur reconnu (compte /RAM ou fiche de la base),
   comme un tournoi (sans points FFT) ; rouverte, elle en ressort */
async function aniParticipations(room) {
  const T = room.row.state, A = T.ani, t = T.tournament || {};
  if (t.example || A.players.some(p => p.demo)) return;
  const done = A.status === 'done';
  const st = done ? Ani.standings(T) : null;
  const sig = done ? JSON.stringify(st.rows.map(x => [x.ids, x.pf])) + t.name + t.dateStart : '';
  if (room.aniSig === sig || (!done && room.aniSig === undefined && !(await store.participationsOf('tournament_id', room.row.id).catch(() => [])).length)) { room.aniSig = sig; return; }
  room.aniSig = sig;
  await store.deleteParticipationsForTournament(room.row.id);
  if (!done) return;
  const byId = Object.fromEntries(A.players.map(p => [p.id, p]));
  const playerOf = async p => {
    if (p.playerId) return p.playerId;
    if (p.src && p.src.u && !p.src.k) { const id = await store.getIdentity(p.src.u).catch(() => null); return (id && id.player) || null; }
    return null;
  };
  const club = await clubs.resolve(t.club, { by: room.row.owner }).catch(() => null), rows = [], now = Date.now();
  for (const [i, x] of st.rows.entries()) for (const id of x.ids) {
    const p = byId[id], pid = p && await playerOf(p);
    if (!pid) continue;
    rows.push({ id: 'pa' + Auth.randomId(12), player_id: pid, tournament_id: room.row.id, owner: room.row.owner, club_id: club ? club.id : null,
      t_name: t.name, t_club: t.club, t_category: 'Animation · ' + ((Ani.FORMATS[A.format] || {}).name || ''), t_gender: '', t_date: t.dateStart,
      place: i + 1, place_lo: null, points: 0, partner: x.ids.filter(y => y !== id).map(y => (byId[y] || {}).name || '').join(' & '), n_pairs: st.rows.length, closed_at: now });
  }
  await store.addParticipations(rows);
}

/* clubs probablement en double : même clé à une lettre près, ou l'un contient l'autre (« TC Brive » / « Tennis Club Brive ») */
function probableDoubles(list) {
  const key = s => clubs.clubKey(String(s).replace(/\b(tennis|padel|club|tc|pc|asso|association|sporting|de|du|des|la|le|les)\b/gi, ' '));
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = key(list[i].name), b = key(list[j].name);
    if (a.length < 3 || b.length < 3) continue;
    if (a === b || lev(a, b) <= 1 || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)))) out.push([list[i].id, list[j].id]);
  }
  return out.slice(0, 50);
}

/* classements inter-clubs de la saison (gardés 10 minutes) :
   - activité : points d'investissement /Buvette moyens par adhérent (clubs d'au moins 3 adhérents)
   - tournois : points et titres gagnés par les joueurs de chaque club (club de leur fiche) */
const rankCache = new Map();
async function interClubRankings(season) {
  const c = rankCache.get(season);
  if (c && Date.now() - c.at < 600000) return c.data;
  await clubs.load();
  const y = parseInt(season, 10), from = y + '-09-01', to = y + 1 + '-08-31';
  const act = {};
  for (const r of await store.listProgress('season', season).catch(() => [])) {
    const a = act[r.club_id] = act[r.club_id] || { members: 0, points: 0 };
    a.members++; a.points += r.points || 0;
  }
  const parts = await store.participationsBetween(from, to).catch(() => []);
  const ids = [...new Set(parts.map(x => x.player_id))], clubOf = {};
  for (let i = 0; i < ids.length; i += 150) (await store.getPlayers(ids.slice(i, i + 150)).catch(() => [])).forEach(pl => { clubOf[pl.id] = pl.club_id; });
  const tour = {};
  for (const x of parts) {
    const cid = clubOf[x.player_id]; if (!cid) continue;
    const t = tour[cid] = tour[cid] || { points: 0, titles: 0, players: new Set(), entries: 0 };
    t.points += x.points || 0; t.entries++; t.players.add(x.player_id); if (x.place === 1) t.titles++;
  }
  const row = id => { const cl = clubs.get(id); return cl ? { id, name: cl.name, city: cl.city || '', logo: cl.logo || '' } : null; };
  const data = {
    season,
    activity: Object.entries(act).filter(([, a]) => a.members >= 3).map(([id, a]) => Object.assign(row(id) || {}, { members: a.members, avg: Math.round(a.points / a.members) }))
      .filter(x => x.id).sort((a, b) => b.avg - a.avg).slice(0, 50),
    tournaments: Object.entries(tour).map(([id, t]) => Object.assign(row(id) || {}, { points: t.points, titles: t.titles, players: t.players.size, entries: t.entries }))
      .filter(x => x.id).sort((a, b) => b.points - a.points || b.titles - a.titles).slice(0, 50)
  };
  rankCache.set(season, { at: Date.now(), data });
  return data;
}

/* clôture : une à la fois par tournoi (deux clics, ou le juge-arbitre et un adjoint ensemble, ne doublent pas les résultats) */
function closeTournament(room, u) {
  const suite = (room.cloture || Promise.resolve()).catch(() => {}).then(() => cloturer(room, u));
  room.cloture = suite;
  return suite;
}
/* tournoi interne : chaque participant classé reçoit son résultat sur sa fiche personne (par son profil du club) */
async function resultatsInterne(room) {
  const T = room.row.state, I = T.int, t = T.tournament || {};
  const c = t.club && clubs.lookup(t.club), sp = c && (await ram.spaces()).find(x => x.club_id === c.id);
  if (!sp) return [];
  const rows = [], places = Int.places(I);
  // un participant dont le profil n'est pas encore relié à sa fiche (rattachement différé) : relié maintenant
  const relie = async k => { const m = await ram.memberByKey(sp.id, k).catch(() => null); return m && m.data && m.data._ja; };
  for (const x of places) { const pj = Int.joueur(I, x.id); if (pj && (await Promise.all((pj.ks || []).map(relie))).some(v => !v)) { await fiches.syncSpace(sp.id).catch(() => {}); break; } }
  for (const x of places) {
    const pj = Int.joueur(I, x.id); if (!pj) continue;
    for (const k of pj.ks || []) {
      const m = await ram.memberByKey(sp.id, k).catch(() => null), pid = m && m.data && m.data._ja;
      if (!pid) continue;
      const partenaire = (pj.n || '').split(' / ').filter(n => n.trim() !== String(m.data.n || '').trim()).join(' / ');
      rows.push({ id: 'pa' + Auth.randomId(12), player_id: pid, tournament_id: room.row.id, owner: room.row.owner, t_name: t.name, t_club: t.club, t_category: 'Tournoi interne', t_gender: I.sport,
        t_date: t.dateStart, place: x.place, place_lo: x.lo || x.place, points: 0, partner: I.simple ? '' : partenaire, n_pairs: I.players.length, closed_at: Date.now(), club_id: c.id });
    }
  }
  return rows;
}
async function cloturer(room, u) {
  const T = room.row.state;
  // tournoi interne : terminé par son moteur, puis l'historique de chaque participant
  if (Int.isInterne(T)) {
    try { applyServerAction(room, { type: 'int/finish' }); } catch (e) { return { error: e.message }; }
    let saved = 0;
    if (!u.guest) { await store.deleteParticipationsForTournament(room.row.id); const rows = await resultatsInterne(room).catch(() => []); await store.addParticipations(rows); saved = rows.length; }
    return { ok: true, saved, skipped: 0, unfinished: 0, guest: !!u.guest };
  }
  // animation : terminée par son moteur (classement figé), sans résultats FFT à enregistrer
  if (Ani.isAnimation(T)) {
    try { applyServerAction(room, { type: 'ani/finish' }); } catch (e) { return { error: e.message }; }
    return { ok: true, saved: 0, skipped: 0, unfinished: 0, guest: !!u.guest };
  }
  // paires fictives (simulation) : jamais de clôture, donc jamais de résultat ni de participation enregistrés pour elles
  if (Engine.hasFictifs(T)) return { error: 'Clôture impossible : des joueurs fictifs sont encore inscrits. Retirez-les (annulez d’abord le tirage s’il est fait).', fictifs: true };
  if (!T.draw || !T.draw.built) return { error: 'Le tirage n\'a pas été fait : rien à clôturer.' };
  const R = Engine.resolve(T);
  const left = T.matches.filter(m => !R[m.id].staticBye && R[m.id].state !== 'done').length;
  const results = Engine.finalResults(T, R);
  const t = T.tournament;
  let saved = 0, skipped = 0;
  if (!u.guest) {
    await store.deleteParticipationsForTournament(room.row.id);
    const rows = [];
    const pname = pl => `${String(pl.last || '').toUpperCase()} ${pl.first || ''}`.trim();
    for (const res of results) {
      const pair = T.pairs.find(x => x.id === res.pair);
      if (!pair || pair.demo || Engine.isFictif(pair)) { skipped++; continue; }
      for (const [pl, mate] of [[pair.p1, pair.p2], [pair.p2, pair.p1]]) {
        if (!pl || !String(pl.last || '').trim()) continue;
        const player = await upsertPlayerFrom(pl, room.row.owner);   // l'historique reste au juge-arbitre principal, même clôturé par un adjoint
        pl.playerId = player.id;
        rows.push({ id: 'pa' + Auth.randomId(12), player_id: player.id, tournament_id: room.row.id, owner: room.row.owner,
          t_name: t.name, t_club: t.club, t_category: t.category, t_gender: t.gender, t_date: t.dateStart,
          place: res.place, place_lo: res.placeLo, points: res.points, partner: pname(mate || {}), n_pairs: results.length, closed_at: Date.now() });
      }
    }
    // club organisateur : entre dans le référentiel avec le premier tournoi clôturé qui a des résultats
    const club = rows.length && !t.example ? await clubs.resolve(t.club, { by: room.row.owner }).catch(() => null) : null;
    if (club) { room.row.club_id = club.id; rows.forEach(r => { r.club_id = club.id; }); }
    await store.addParticipations(rows);
    saved = rows.length;
    // un joueur saisi à la main est peut-être un adhérent qui a déjà sa fiche (compte) : réunies tout de suite
    if (rows.length) setTimeout(fusionsAuto, 2000).unref();
  }
  applyServerAction(room, { type: 'tournament/setClosed', payload: { closed: true } });
  return { ok: true, saved, skipped, unfinished: left, guest: !!u.guest };
}

/* statistiques d'un compte : chaque joueur compté individuellement sur tous ses tournois tirés au sort */
const statsCache = new Map();
async function accountStats(owner) {
  const list = (await store.listTournaments(owner)).slice(0, 300);
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const agg = {};
  const durees = [];   // durée réelle des matchs, par tournoi et par format : la page les trie par saison et par catégorie
  let nT = 0, nM = 0;
  for (const meta of list) {
    const row = rooms.has(meta.id) ? rooms.get(meta.id).row : await store.getTournament(meta.id);
    const T = row && row.state;
    if (!T || !T.draw || !T.draw.built) continue;
    const R = Engine.resolve(T);
    const done = T.matches.filter(m => !R[m.id].staticBye && R[m.id].state === 'done');
    if (!T.tournament.example) Engine.dureesReelles(T, R).forEach(x => durees.push(Object.assign(x, { c: T.tournament.category || '', d: T.tournament.dateStart || '' })));
    const finished = T.tournament.closed || T.matches.every(m => R[m.id].staticBye || R[m.id].state === 'done');
    const FR = finished ? Engine.finalResults(T, R) : [], pts = {};
    FR.forEach(x => { pts[x.pair] = x.points || 0; });
    let counted = false;
    for (const pair of T.pairs) {
      if (pair.demo || Engine.isFictif(pair) || !T.draw.entrants.includes(pair.id)) continue;
      const played = done.filter(m => !m.wo && (R[m.id].A === pair.id || R[m.id].B === pair.id));
      const won = played.filter(m => R[m.id].winner === pair.id).length;
      for (const pl of [pair.p1, pair.p2]) {
        if (!pl || !String(pl.last || '').trim()) continue;
        const key = pl.licence ? 'l:' + pl.licence : 'n:' + nameKey(pl.last, pl.first);
        const a = agg[key] = agg[key] || { last: '', first: '', club: '', tournaments: 0, matches: 0, wins: 0, points: 0, titles: 0, lastAt: 0 };
        const at = Date.parse(T.tournament.dateStart || '') || meta.updated_at || 0;
        if (at >= a.lastAt) { a.last = String(pl.last).toUpperCase(); a.first = pl.first || ''; if (pl.club) a.club = pl.club; a.lastAt = at; } else if (!a.club && pl.club) a.club = pl.club;
        a.tournaments++; a.matches += played.length; a.wins += won; a.points += pts[pair.id] || 0;
        if (FR[0] && FR[0].place === 1 && FR[0].pair === pair.id) a.titles++;
        counted = true;
      }
    }
    if (counted) { nT++; nM += done.length; }
  }
  const players = Object.values(agg).map(({ lastAt, ...x }) => x);
  const top = (k, k2) => players.slice().sort((a, b) => b[k] - a[k] || b[k2] - a[k2] || a.last.localeCompare(b.last)).slice(0, 10);
  return { tournaments: nT, matches: nM, players: players.length, durees,
    byTournaments: top('tournaments', 'points'), byPoints: top('points', 'tournaments'), byMatches: top('matches', 'wins') };
}

/* comptes « démo » : effacés après 24 h */
async function cleanupGuests() {
  try {
    const users = await store.listUsers();
    const old = users.filter(u => u.guest && Date.now() - u.created_at > 24 * 3600000);
    if (!old.length) return;
    const tours = await store.listAllTournaments();
    for (const u of old) {
      for (const t of tours.filter(x => x.owner === u.id)) { rooms.delete(t.id); await store.deleteTournament(t.id); }
      await store.deleteUser(u.id);
    }
  } catch (e) { console.error('Nettoyage démo :', e.message); }
}
setInterval(cleanupGuests, 3600000); setTimeout(cleanupGuests, 5000);

/* ---------------------------------------------------------------------
   routes
   --------------------------------------------------------------------- */
const PAGES = { tv: 'tv.html', overlay: 'overlay.html', print: 'print.html', remote: 'remote.html' };

/* « tournoi en cours » : non clôturé, tirage fait en priorité, puis le plus proche dans le temps */
function currentTournament(list) {
  const today = new Date().toISOString().slice(0, 10);
  const open = list.filter(t => !t.closed);
  const score = t => (t.drawn && t.done < t.matches ? 0 : 1) * 1e9 + Math.abs(Date.parse(t.dateStart || today) - Date.parse(today)) / 864e5;
  return open.sort((a, b) => score(a) - score(b))[0] || null;
}

/* connecteur MCP /RAM (lib/mcp.js) : Claude lit les tournois, les clubs et le suivi d'un compte, avec son accord */
/* première venue sur /Pista d'un compte créé ailleurs : son essai commence, avec le tournoi d'exemple */
async function firstJaVisit(u) {
  if (!u || u.guest) return;
  const b = await store.getBilling(u.id).catch(() => null);
  if (!Access.startsTrial(b, freeAccess(u))) return;
  await store.saveBilling(u.id, Object.assign({}, b, { noTrial: false, trial: Date.now() }));
  accessCache.delete(u.id);
  if ((await store.listTournaments(u.id).catch(() => [])).some(Access.isExample)) return;   // déjà un tournoi d'exemple (compte créé avant cette règle)
  await newTournament(u.id, { demo: true, example: true, name: 'Tournoi d\'exemple' }).catch(e => console.error('Tournoi d\'exemple :', e.message));
}
const mcp = require('./lib/mcp.js').createMcp({ store, ram, Engine, Ani, getRoom, mainClubOf, currentUser, readBody, json, redirect, isAdmin, newTournament, applyServerAction, accessFor });
/* réservation ou annulation Calendly → planning de l'enseignant : le compte /RAM de l'hôte (même e-mail), sinon CALENDLY_COMPTE */
taches.on('calendly', async b => {
  const relie = b.hote && ((await store.getSetting('calendly-hotes').catch(() => null)) || {})[b.hote];   // l'enseignant a relié ce Calendly depuis /Dojo
  const coach = (relie && await store.getUser(relie)) || (b.hote && await store.getUserByEmail(b.hote)) || (process.env.CALENDLY_COMPTE && await store.getUserByEmail(String(process.env.CALENDLY_COMPTE).trim().toLowerCase()));
  if (!coach) throw new Error('Calendly : aucun compte /RAM pour ' + b.hote + ' (renseigner CALENDLY_COMPTE dans Render)');
  const r = b.type === 'reservation' ? await mcp.calendly.book(coach, b) : await mcp.calendly.cancel(coach, b);
  console.log(`  Calendly : ${b.type} du ${b.date} à ${b.heure} → ${r.club || 'séance introuvable'}`);
});
const server = http.createServer(async (req, res) => {
  res._req = req;   // pour la compression des réponses (json, fichiers)
  Securite.baseHeaders(res, req);   // nosniff, provenance des liens, HTTPS strict : sur toutes les réponses
  Mesures.track(req, res, m => console.warn('Mesures : ' + m));   // temps et taille de chaque route (/api/admin/mesures)
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    /* contrôle de santé de l'hébergeur : « OK » seulement si le serveur ET la base répondent (5 s au plus) ;
       sinon 503 et l'hébergeur garde l'ancienne version en ligne. Aucune donnée renvoyée. */
    if (p === '/health') {
      const t0 = Date.now();
      const base = await Promise.race([store.getSetting('sante').then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 5000).unref())]);
      return json(res, base ? 200 : 503, { ok: base, base: base ? 'ok' : 'injoignable', ms: Date.now() - t0 });
    }
    /* ---------- /Buvette (club.riseandmove.fr) : même serveur, mêmes comptes, même base ----------
       Sur le sous-domaine club., tout ce qui n'est pas l'API est l'appli /Buvette (dossier club/).
       Ailleurs (ja., localhost), elle reste accessible sous /club/ pour les essais. */
    // connecteur MCP /RAM pour Claude (OAuth avec le compte /RAM, lecture seule) : /mcp, /oauth/…, /.well-known/oauth-…
    if (await mcp(req, res, url)) return;
    // images des clubs (photos, logos) : sur tous les domaines, gardées un an par l'appareil (l'adresse change avec l'image)
    if (p.startsWith('/medias/')) {
      const f = await medias.read(p.slice(8)).catch(e => { console.error('Images :', e.message); return null; });
      if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Image introuvable'); }
      res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Length': f.buf.length });
      return res.end(f.buf);
    }
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase(), appHote = Noms.appOf(host);
    // noms officiels = les nouveaux : les pages des anciens noms y renvoient (jamais l'API, les webhooks, le connecteur ni les fichiers)
    const versNouveau = redirectionNoms(req, p, url.search);
    if (versNouveau) return redirect(res, versNouveau);
    // feuilles de style et polices communes (pages de connexion et de présentation) : servies aussi sur club.
    const clubLogged = async () => { const cu = await currentUser(req).catch(() => null); return !!(cu && !cu.guest); };
    /* ---------- /RAM Réservation : page publique et lien d'agenda, sur tous les domaines ---------- */
    if (/^\/r\/[^/]+(\/[^/]+)?$/.test(p)) return Bascule.anciennes(req) ? sendFile(res, '/reserver.html') : sendPublique(res, '/reserver.html');
    if (/^\/reservation\/[^/]+(\/[^/]+)?\/?$/.test(p)) return Bascule.anciennes(req) ? sendFile(res, '/reserver.html') : sendPublique(res, '/reserver.html');   // adresse personnalisée : le nom est résolu par l'API (jamais redirigé ici, pour que le chemin reste)
    if (/^\/i\/[^/]+(\/[^/]+){0,2}$/.test(p)) return sendFile(res, '/inscrire.html');   // inscription publique à une séance collective ou une partie dirigée
    if (p.startsWith('/agenda/') && req.method === 'GET') {
      const uid = Agenda.lireLien(p.slice(8));
      if (!uid) { res.writeHead(404); return res.end(); }
      const de = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), a = new Date(Date.now() + 240 * 864e5).toISOString().slice(0, 10);
      res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(Agenda.toIcs((await coachTables.pourAgenda(uid, de, a)).seances));
    }
    // /Dojo : la même appli que /Buvette (dossier club/), ouverte sur coach.html, sur coach.riseandmove.fr :
    // l'appli pour un compte connecté, sinon la présentation ; /presentation, /demo, /connexion, /inscription
    /* icônes demandées d'office à la racine par Safari (favoris, écran d'accueil) et les navigateurs : celles de l'appli du domaine */
    if (/^\/(apple-touch-icon(-precomposed)?\.png|favicon\.ico)$/.test(p) && (appHote === 'coach' || appHote === 'club')) {
      const fav = p === '/favicon.ico';
      return sendClub(res, appHote === 'coach' ? (fav ? '/img/dojo-favicon.png' : '/dojo-icon-180.png') : (fav ? '/img/favicon.png' : '/icon-180.png'), true);
    }
    if (/^\/apple-touch-icon(-precomposed)?\.png$/.test(p)) return sendFile(res, '/img/app-icon-180.png');
    // /ancienne et /nouvelle : choisir sa version sur cet appareil (lib/bascule.js)
    const ancien = Bascule.anciennes(req), pageDojo = ancien ? '/coach.html' : '/dojo.html', ch = Bascule.choix(p);
    if (ch && (appHote === 'club' || (appHote !== 'coach' && url.searchParams.get('app') === 'buvette'))) return redirect(res, appHote === 'club' ? '/' : '/club/', { 'Set-Cookie': Bascule.cookie(req, ch.on) });
    if (ch && ch.dojo && coachLive && appHote !== 'coach') return redirect(res, Noms.urlApp('coach', nomsOfficiels()) + p.slice(p.lastIndexOf('/')));
    if (ch) return redirect(res, appHote === 'coach' ? '/' : ch.dojo ? '/coach/' : '/dashboard', { 'Set-Cookie': Bascule.cookie(req, ch.on) });
    if (appHote === 'coach' && !p.startsWith('/api/') && !PARTAGES_PUBLICS.test(p)) {
      if (!ancien && ACCES.test(p)) {   // déjà connecté : l'appli directement (sauf pour choisir un mot de passe, ou un retour demandé)
        if ((p === '/connexion' || p === '/inscription') && !url.searchParams.get('retour') && await clubLogged()) return redirect(res, '/');
        return sendPublique(res, '/acces.html', 'dojo');
      }
      if (!ancien && (p === '/presentation' || (p === '/' && !(await clubLogged())))) return sendPublique(res, '/accueil-dojo.html');
      if (p === '/')return sendClub(res, await clubLogged() ? pageDojo : '/coach-presentation.html', true);
      return sendClub(res, p === '/demo' ? pageDojo : p === '/presentation' ? '/coach-presentation.html' : p, true);
    }
    // ailleurs, /coach/ : renvoyé sur coach.riseandmove.fr dès que ce domaine répond ; la démo en attendant
    if (p === '/coach' || p.startsWith('/coach/')) {
      if (coachLive) return redirect(res, Noms.urlApp('coach', nomsOfficiels()) + (p.length <= 7 ? '/demo' : p.slice(6)));
      if (p === '/coach') return redirect(res, '/coach/');
      return sendClub(res, p === '/coach/' || p === '/coach/demo' ? pageDojo : p.slice(6), true);
    }
    if (appHote === 'club' && !ancien && ACCES.test(p)) {
      if ((p === '/connexion' || p === '/inscription') && !url.searchParams.get('retour') && await clubLogged()) return redirect(res, '/');
      return sendPublique(res, '/acces.html', 'buvette');
    }
    if (appHote === 'club' && !p.startsWith('/api/') && !PARTAGES_PUBLICS.test(p)) return sendClub(res, p, p === '/' && await clubLogged());
    if (p === '/club') return redirect(res, '/club/');
    if (p === '/club/pista.html') await firstJaVisit(await currentUser(req));   // nouvelle /Pista : la première visite ouvre l'offre gratuite, comme sur /dashboard
    if (p.startsWith('/club/')) return sendClub(res, p.slice(5), p === '/club/' && await clubLogged());

    /* ---------- fichiers statiques ---------- */
    if (/^\/(css|js|img|fonts)\//.test(p) || p === '/manifest.webmanifest') return sendFile(res, p, url.searchParams.has('v'));
    if (p === '/favicon.ico') return sendFile(res, '/img/favicon.png');
    if (p === '/sw.js') return sendFile(res, '/js/sw.js');   // service worker (mode hors ligne), servi à la racine
    let im = p.match(IMG_RE);
    if (im) {   // image d'un tournoi (logo, partenaire), mise en cache par le navigateur
      const d = IMG.get(im[1]); if (!d) { res.writeHead(404); return res.end(); }
      const [head, b64] = d.split(',');
      res.writeHead(200, { 'Content-Type': (head.match(/^data:([^;]+)/) || [])[1] || 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' });
      return res.end(Buffer.from(b64 || '', 'base64'));
    }

    /* ---------- pages ---------- */
    if (p === '/') return ancien ? sendFile(res, '/landing.html') : sendPublique(res, '/accueil-pista.html');
    if (p === '/connecteur') return sendFile(res, '/connecteur.html');
    // écran TV appairé par QR code : la TV ouvre /ecran, le téléphone du juge-arbitre /ecran/lier
    if (p === '/ecran' || p === '/tv-code') return sendFile(res, '/ecran.html');
    if (p === '/ecran/lier') {   // le QR code de la TV mène ici
      const u0 = await currentUser(req);
      if (!u0) return redirect(res, '/connexion?retour=' + encodeURIComponent(p + url.search));
      return sendFile(res, '/ecran-lier.html');
    }
    if (p === '/api/ecran/nouveau' && req.method === 'POST') {
      if (ecranLimite('n|' + clientIp(req), 40, 10 * 60000)) return json(res, 429, { error: 'Trop de codes demandés : réessayez dans quelques minutes.' });
      try { return json(res, 200, ecrans.nouveau()); } catch (e) { return json(res, 503, { error: e.message }); }
    }
    if (p === '/api/ecran/etat' && req.method === 'GET') {
      const e = ecrans.etat(url.searchParams.get('c'), url.searchParams.get('s'));
      return e ? json(res, 200, e) : json(res, 404, { error: 'Code expiré' });
    }
    if (p === '/api/ecran/lier' && req.method === 'POST') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      if (ecranLimite('l|' + u.id, 20, 15 * 60000)) return json(res, 429, { error: 'Trop d’essais : réessayez dans 15 minutes.' });
      const b = await readBody(req);
      const room = await getRoom(String(b.tid || '')).catch(() => null);
      if (!room || !peutGerer(u, room.row) || !room.row.key || Int.isInterne(room.row.state)) return json(res, 404, { error: 'Tournoi introuvable.' });
      const nom = ((room.row.state || {}).tournament || {}).name || 'Tournoi';
      if (!ecrans.lier(b.code, '/t/' + room.row.id + '/tv?k=' + room.row.key, nom)) return json(res, 404, { error: 'Code inconnu ou expiré : regardez le code affiché sur la TV.' });
      return json(res, 200, { ok: true, nom });
    }   // mode d'emploi du connecteur MCP /RAM pour Claude
    // connexion : un élève venu de sa page de réservation retrouve les couleurs de /Dojo
    const pageAcces = () => (ancien ? sendFile(res, '/auth.html') : sendPublique(res, '/acces.html', /^\/(r|i|reservation)\//.test(url.searchParams.get('retour') || '') ? 'dojo' : 'pista'));
    if (p === '/mot-de-passe-oublie' || p === '/reinitialiser') return pageAcces();
    if (p === '/connexion' || p === '/inscription') {
      const u = await currentUser(req);
      // déjà connecté : tableau de bord, ou retour direct vers /Buvette si l'on en vient
      const back = String(url.searchParams.get('retour') || '');
      if (u && !u.guest) return redirect(res, (back.startsWith('/club/') || back.startsWith('/oauth/authorize?') || Noms.hotes('club').some(h => back.startsWith('https://' + h + '/'))) ? back : '/dashboard', { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) });
      return pageAcces();
    }
    if (p === '/admin') { if (!isAdmin(await currentUser(req))) return redirect(res, '/app'); return sendFile(res, '/admin.html'); }
    if (p === '/app') { const u0 = await currentUser(req); if (!u0) return redirect(res, '/connexion'); await firstJaVisit(u0); return ancien ? sendFile(res, '/app.html') : redirect(res, Bascule.versPista(p)); }
    // espace du juge-arbitre : tableau de bord, calendrier, joueurs, profil
    const ACCOUNT_PAGES = { '/championnats': 'championnats.html', '/dashboard': 'dashboard.html', '/calendrier': 'calendrier.html', '/joueurs': 'joueurs.html', '/statistiques': 'statistiques.html', '/profil': 'profil.html' };
    if (ACCOUNT_PAGES[p]) { const u0 = await currentUser(req); if (!u0) return redirect(res, '/connexion?retour=' + p); await firstJaVisit(u0); return ancien ? sendFile(res, '/' + ACCOUNT_PAGES[p]) : redirect(res, Bascule.versPista(p)); }
    if (p === '/en-cours') {   // raccourci vers le tournoi en cours le plus récent
      const u = await currentUser(req); if (!u) return redirect(res, '/connexion');
      const [own, partages] = await Promise.all([store.listTournaments(u.id), u.guest ? [] : store.listShared(u.email).catch(() => [])]);
      const cur = currentTournament(own.concat(partages));
      return redirect(res, cur ? '/t/' + cur.id : '/app');
    }
    if (p === '/demo') {
      const u = { id: 'g' + Auth.randomId(10), email: null, name: 'Démo', guest: true, plan: 'demo', created_at: Date.now() };
      await store.saveUser(u);
      const row = await newTournament(u.id, { demo: true });
      // trois tournois à venir, pour que « Mes tournois » et le tableau de bord de la démo ne soient pas vides
      const jour = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
      for (const [n, name, category, gender, nb] of [[6, 'Open de printemps', 'P100', 'Mixte', 8], [13, 'Tournoi des familles', 'P25', 'Mixte', 6], [20, "Trophée d'hiver", 'P250', 'Dames', 10]]) {
        const t = await newTournament(u.id, { name });
        Engine.reduce(t.state, { type: 'demo/load', payload: { n: nb } });
        Engine.reduce(t.state, { type: 'tournament/update', payload: { name, category, gender, dateStart: jour(n), dateEnd: jour(n) } });
        t.updated_at = Date.now();
        await store.saveTournament(t);
      }
      return redirect(res, '/t/' + row.id, { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 1), 1) });
    }
    if (p === '/deconnexion') return redirect(res, '/', { 'Set-Cookie': Auth.sessionCookie(req, null) });
    // déconnexion sans changer de page (/Buvette, y compris sur club.riseandmove.fr)
    if (p === '/api/auth/logout' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': Auth.sessionCookie(req, null) });
    let m = p.match(/^\/t\/([\w-]+)\/?(tv|overlay|print|remote)?$/);
    if (m) {
      if (!m[2]) { // éditeur : réservé au propriétaire et à ses juges-arbitres adjoints
        const me = await currentUser(req);
        const row = await store.getTournament(m[1]);
        if (!row) return redirect(res, '/app');
        if (!peutGerer(me, row)) return redirect(res, '/connexion?retour=' + encodeURIComponent(p));
        if (!ancien) return redirect(res, Bascule.versTournoi(row.id));
        return sendFile(res, Int.isInterne(row.state) ? '/interne.html' : Ani.isAnimation(row.state) ? '/animation.html' : '/editor.html');
      }
      // animation : une seule page, qui s'adapte (écran TV, saisie des scores par les joueurs)
      const room = await getRoom(m[1]).catch(() => null);
      if (room && Ani.isAnimation(room.row.state)) return sendFile(res, '/animation.html');
      return sendFile(res, '/' + PAGES[m[2]]);
    }
    // anciennes adresses de la version 1
    if (['/tv', '/overlay', '/remote', '/print'].includes(p)) return redirect(res, '/app');

    /* ---------- API comptes ---------- */
    if (p === '/api/auth/signup' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(res, 400, { error: 'Adresse e-mail invalide.' });
      if (String(b.password || '').length < 8) return json(res, 400, { error: 'Le mot de passe doit faire au moins 8 caractères.' });
      if (await store.getUserByEmail(email)) return json(res, 409, { error: 'Un compte existe déjà avec cette adresse.' });
      const first = String(b.first || '').trim().slice(0, 40), last = String(b.last || '').trim().slice(0, 40);
      const u = { id: 'u' + Auth.randomId(12), email, name: [first, last].filter(Boolean).join(' ') || String(b.name || '').slice(0, 80), club: String(b.club || '').slice(0, 120),
        pass_hash: await Auth.hashPasswordAsync(b.password), plan: 'essai', guest: false, created_at: Date.now() };
      await store.saveUser(u);
      if (first || last) await store.saveIdentity(u.id, { first, last });
      await ensureAccountPlayer(u).catch(e => console.error('Fiche joueur du compte :', e.message));   // sa fiche joueur /Pista
      // fiches saisies avant par un juge-arbitre à son nom : réunies tout de suite (sinon au prochain passage, jusqu'à 6 h)
      setTimeout(() => fusionsAuto().catch(e => console.error('Fusions :', e.message)), +process.env.FUSIONS_INSCRIPTION_MS || 2000).unref();
      // compte créé depuis /Buvette ou /Dojo : ni offre ni essai /Pista tant qu'il n'y est pas venu
      // (la nouvelle page d'accès /club/acces.html dit d'où l'on vient : appli « pista » = essai /Pista)
      if (b.appli !== 'pista' && (b.appli === 'dojo' || b.appli === 'buvette' || /^(club|coach)\./.test(host) || /\/club\//.test(String(req.headers.referer || '')))) await store.saveBilling(u.id, { noTrial: true });
      // sur /Pista : l'essai commence, avec un premier tournoi d'exemple pour bien démarrer
      else await newTournament(u.id, { demo: true, example: true, name:'Tournoi d\'exemple' });
      // e-mail de bienvenue (sans bloquer l'inscription si l'envoi échoue)
      taches.enqueue('mail', Object.assign({ to: email }, Mail.welcomeMail({ first, appUrl: appUrl(req) })));
      return json(res, 200, { ok: true, user: publicUser(u) }, { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) });
    }
    if (p === '/api/auth/login' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.email || '').trim().toLowerCase();
      if (Auth.tooManyAttempts(email + '|' + clientIp(req))) return json(res, 429, { error: 'Trop de tentatives : réessayez dans 15 minutes.' });
      const u = await store.getUserByEmail(email);
      if (!u || !(await Auth.checkPasswordAsync(b.password, u.pass_hash))) return json(res, 401, { error: 'E-mail ou mot de passe incorrect.' });
      return json(res, 200, { ok: true, user: publicUser(u) }, { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) });
    }
    /* ---------- Calendly : réservation ou annulation → séance du planning /Dojo (lib/calendly.js) ---------- */
    if (p === '/api/calendly/webhook' && req.method === 'POST') {
      const raw = (await readRaw(req)).toString('utf8');
      if (!Calendly.verify(raw, req.headers['calendly-webhook-signature'])) return json(res, 401, { error: 'Signature invalide' });
      let b; try { b = Calendly.booking(JSON.parse(raw)); } catch (e) { return json(res, 400, { error: 'JSON invalide' }); }
      if (!b.type) return json(res, 200, { ignored: true });
      // notée dans la file avant de répondre : un échec est retenté, un webhook renvoyé n'entre qu'une fois
      const inv = (JSON.parse(raw).payload || {}).uri || b.cal + ':' + b.email;
      await taches.enqueue('calendly', b, { key: `calendly:${b.type}:${inv}` });
      return json(res, 200, { ok: true });
    }
    /* ---------- boutique Shopify : commande payée → accès activé ou prolongé (création du compte si besoin) ---------- */
    if (p === '/api/shopify/webhook' && req.method === 'POST') {
      const raw = await readRaw(req);
      const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
      if (!secret) { console.error('Webhook Shopify reçu, mais SHOPIFY_WEBHOOK_SECRET est absente dans Render'); return json(res, 503, { error: 'Non configuré' }); }
      if (!Shopify.verify(raw, req.headers['x-shopify-hmac-sha256'], secret)) return json(res, 401, { error: 'Signature invalide' });
      if (req.headers['x-shopify-topic'] !== 'orders/paid') return json(res, 200, { ignored: true });
      let order; try { order = JSON.parse(raw.toString('utf8')); } catch (e) { return json(res, 400, { error: 'JSON invalide' }); }
      const email = Shopify.orderEmail(order);
      // les produits des enseignants (packs, abonnements, séances) : notés dans la fiche de l'élève, retentés en cas d'échec
      const lignes = (order.line_items || []).filter(li => li.sku).map(li => ({ sku: li.sku, qty: li.quantity, prix: +li.price || 0 }));
      if (email && lignes.length) await taches.enqueue('shopify-achat', { id: String(order.id || order.name), email, first: (order.customer || {}).first_name || '', last: (order.customer || {}).last_name || '', d: new Date(order.processed_at || order.created_at || Date.now()).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }), lignes }, { key: 'shopify-achat:' + (order.id || order.name) });
      if (!email) { console.error(`Shopify : commande ${order.name || order.id} sans e-mail, accès non activé`); return json(res, 200, { ok: false }); }
      let u = await store.getUserByEmail(email);
      const r = Shopify.applyOrder(u ? await store.getBilling(u.id) : null, order);
      if (!r.changed) return json(res, 200, { ok: true, reason: r.reason });
      let link = null;
      const c = order.customer || {}, first = String(c.first_name || '').trim().slice(0, 40), last = String(c.last_name || '').trim().slice(0, 40);
      if (!u) {
        // premier achat sans compte : le compte est créé, le client choisit son mot de passe depuis l'e-mail
        u = { id: 'u' + Auth.randomId(12), email, name: [first, last].filter(Boolean).join(' '), club: String((order.billing_address && order.billing_address.company) || '').slice(0, 120),
          pass_hash: null, plan: 'actif', guest: false, created_at: Date.now() };
        await store.saveUser(u);
        if (first || last) await store.saveIdentity(u.id, { first, last });
      await ensureAccountPlayer(u).catch(e => console.error('Fiche joueur du compte :', e.message));   // sa fiche joueur /Pista
        await newTournament(u.id, { demo: true, example: true, name: 'Tournoi d\'exemple' });
      } else if ((u.plan || 'essai') === 'essai') { u.plan = 'actif'; await store.saveUser(u); }
      if (!u.pass_hash) link = appUrl(req) + '/reinitialiser?t=' + encodeURIComponent(Auth.makeResetToken(u, Date.now(), 7 * 864e5));
      await store.saveBilling(u.id, r.billing);
      accessCache.delete(u.id);
      /* /Buvette Club ou Club + : l'offre du club dont l'acheteur est au bureau (le club nommé dans la commande s'il en a plusieurs) */
      let until = r.until;
      for (const x of r.buvette || []) {
        const bureau = (await ram.myClubs(u.id)).filter(c => c.role === 'bureau');
        const note = [order.note || '', ...(order.note_attributes || []).map(a => a && a.value || '')].join(' ').toLowerCase();
        const cible = bureau.length === 1 ? bureau[0] : bureau.find(c => c.name && note.includes(String(c.name).toLowerCase()));
        if (!cible) { console.error(`Shopify : commande ${order.name || order.id} (${x.label}) : ${email} n'est au bureau d'aucun club${bureau.length > 1 ? ' identifiable (préciser le club dans la commande)' : ''}`); continue; }
        const conf = ((await ram.itemsOf(cible.id, 'conf')).find(c => c.id === 'main') || {}).data || {}, cur = conf.offre || {};
        const depuis = cur.niveau === x.niveau && +cur.until > Date.now() ? +cur.until : Date.now();   // même offre : prolongée ; autre offre : à partir d'aujourd'hui
        const offre = { niveau: x.niveau, until: Shopify.addMonths(depuis, x.months), order: String(order.id || order.name || ''), at: Date.now() };
        await ram.setOffre(cible.id, offre);
        until = Math.max(until || 0, offre.until);
        console.log(`  Shopify : ${x.label} pour le club ${cible.name || cible.id}, jusqu'au ${new Date(offre.until).toISOString().slice(0, 10)}`);
      }
      console.log(`  Shopify : commande ${order.name || order.id} payée (${r.items.join(', ')}) → ${email}${until ? `, jusqu'au ${new Date(until).toISOString().slice(0, 10)}` : ''}`);
      const id = await store.getIdentity(u.id).catch(() => null);
      taches.enqueue('mail', Object.assign({ to: email }, Mail.accessMail({ first: (id && id.first) || first, items: r.items, until: until || Date.now(), link, appUrl: appUrl(req) })));
      return json(res, 200, { ok: true });
    }

    /* ---------- mot de passe oublié : lien par e-mail, valable 1 h et une seule fois ---------- */
    if (p === '/api/auth/forgot' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.email || '').trim().toLowerCase();
      if (Auth.tooManyAttempts('forgot|' + clientIp(req))) return json(res, 429, { error: 'Trop de demandes : réessayez dans 15 minutes.' });
      if (!Mail.enabled()) return json(res, 503, { error: 'L\'envoi d\'e-mails n\'est pas encore activé : écrivez-nous pour réinitialiser votre mot de passe.' });
      const u = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? await store.getUserByEmail(email) : null;
      if (u && !u.guest) {
        const link = appUrl(req) + '/reinitialiser?t=' + encodeURIComponent(Auth.makeResetToken(u));
        const id = await store.getIdentity(u.id).catch(() => null);
        await Mail.send(Object.assign({ to: u.email }, Mail.resetMail({ first: (id && id.first) || splitName(u).first, link }))).catch(e => console.error('E-mail de réinitialisation :', e.message));
      }
      // même réponse que le compte existe ou non (on ne révèle pas quelles adresses sont inscrites)
      return json(res, 200, { ok: true });
    }
    if (p === '/api/auth/reset' && req.method === 'POST') {
      const b = await readBody(req);
      const t = Auth.readResetToken(b.token);
      const u = t ? await store.getUser(t.userId) : null;
      if (!u || !Auth.resetMatches(u, t)) return json(res, 400, { error: 'Lien expiré ou déjà utilisé : refaites une demande.' });
      if (String(b.password || '').length < 8) return json(res, 400, { error: 'Le mot de passe doit faire au moins 8 caractères.' });
      u.pass_hash = await Auth.hashPasswordAsync(b.password); await store.saveUser(u);
      await AccesResa.marquerVerifiee(store, u).catch(e => console.error('Adresse confirmée : ' + e.message));   // le lien est parti à l'adresse du compte : la boîte est la sienne ; les sessions antérieures tombent avec l'ancien mot de passe
      return json(res, 200, { ok: true }, { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) });
    }
    /* ---------- API administration ---------- */
    if (p.startsWith('/api/admin/')) {
      const u = await currentUser(req);
      if (!isAdmin(u)) return json(res, 403, { error: 'Réservé aux administrateurs' });
      // réconciliation des fiches personnes : analyse (GET), puis fusions choisies après une sauvegarde complète (POST)
      if (p === '/api/admin/reconciliation') {
        if (req.method === 'POST') {
          const b = await readBody(req), journal = [];
          const r = await reconciliation.appliquer(Array.isArray(b.ids) ? b.ids.map(String) : [], m => journal.push(m));
          return json(res, 200, Object.assign(r, { journal }));
        }
        return json(res, 200, await reconciliation.analyser());
      }
      /* club de démonstration pour les testeurs d'Apple : compte (adresse DEMO_APPLE_EMAIL, mot de passe DEMO_APPLE_PASSWORD
         posé sur Render, jamais dans le code) au bureau d'un club fictif, rempli avec le contenu de la démo envoyé par l'administrateur.
         Relancer remet le club à neuf. Le contenu arrive avec « __ME__ » à la place de la clé du compte de démo. */
      if (p === '/api/admin/club-demo' && req.method === 'POST') {
        const email = String(process.env.DEMO_APPLE_EMAIL || 'demo@riseandmove.fr').trim().toLowerCase(), pass = String(process.env.DEMO_APPLE_PASSWORD || '');
        if (pass.length < 8) return json(res, 400, { error: 'Pose d’abord DEMO_APPLE_PASSWORD (8 caractères au moins) dans les variables Render.' });
        const b = await readBody(req), items = Array.isArray(b.items) ? b.items : [];
        if (items.length < 10) return json(res, 400, { error: 'Contenu de démo manquant.' });
        let d = await store.getUserByEmail(email);
        if (!d) {
          d = { id: 'u' + Auth.randomId(12), email, name: 'Camille Démo', club: '', pass_hash: await Auth.hashPasswordAsync(pass), plan: 'essai', guest: false, created_at: Date.now() };
          await store.saveUser(d); await store.saveIdentity(d.id, { first: 'Camille', last: 'Démo' }); await store.saveBilling(d.id, { noTrial: true });
        } else if (!(await Auth.checkPasswordAsync(pass, d.pass_hash))) { d.pass_hash = await Auth.hashPasswordAsync(pass); await store.saveUser(d); }
        const nom = 'Club Démo /Buvette';
        let cl = (await ram.myClubs(d.id)).find(x => x.name === nom && x.role === 'bureau');
        if (!cl) cl = await ram.create(d, { name: nom, short: 'DEMO' });
        const txt = JSON.stringify(items.map(x => ({ coll: String(x.coll), id: String(x.id) === '__ME__' ? cl.key : String(x.id), data: x.data }))).replace(/"__ME__"/g, JSON.stringify(cl.key));
        const n = await ram.serverReplace(cl.id, JSON.parse(txt));
        return json(res, 200, { ok: true, club: cl.id, code: cl.code, email, elements: n });
      }
      // mesures du serveur (?zero pour repartir de zéro)
      if (p === '/api/admin/mesures') {
        const r = Mesures.report({ clubs_en_memoire: ram.loaded(), tournois_en_memoire: rooms.size, taches: await taches.stats().catch(() => null) });
        if (url.searchParams.has('zero')) Mesures.reset();
        return json(res, 200, r);
      }
      if (p === '/api/admin/users') {
        const users = (await store.listUsers()).filter(x => !x.guest);
        const tours = await store.listAllTournaments();
        const count = {}; tours.forEach(t => { count[t.owner] = (count[t.owner] || 0) + 1; });
        const guests = (await store.listUsers()).filter(x => x.guest).length;
        const list = await Promise.all(users.map(async x => Object.assign(publicUser(x), { rawPlan: x.plan || 'essai', created_at: x.created_at, tournaments: count[x.id] || 0,
          access: await accessFor(x), billing: await store.getBilling(x.id).catch(() => null) })));
        return json(res, 200, { guests, tournaments: tours.length, plans: PLANS, trialDays: Access.TRIAL_DAYS,
          users: list.sort((a, b) => (b.created_at || 0) - (a.created_at || 0)) });
      }
      // date de fin d'accès payé (réglée à la main en attendant l'activation automatique par Shopify)
      let ac = p.match(/^\/api\/admin\/users\/([\w-]+)\/access$/);
      if (ac && req.method === 'POST') {
        const b = await readBody(req);
        const x = await store.getUser(ac[1]); if (!x) return json(res, 404, { error: 'Compte introuvable' });
        const old = await store.getBilling(x.id).catch(() => null);
        // attribution manuelle d'un essai, ou retrait : le compte repasse « sans offre »
        if (b.essai === true || b.sans === true) {
          await store.saveBilling(x.id, b.essai ? { trial: Date.now() } : { noTrial: true });
          if (b.sans && x.plan === 'actif') { x.plan = 'essai'; await store.saveUser(x); }
          accessCache.delete(x.id);
          return json(res, 200, { ok: true, access: await accessFor(x) });
        }
        const until = b.until ? Date.parse(String(b.until).slice(0, 10) + 'T23:59:59') : 0;
        if (b.until && !until) return json(res, 400, { error: 'Date invalide' });
        const keep = old && (old.trial || old.noTrial) ? { trial: old.trial, noTrial: old.noTrial } : null;
        await store.saveBilling(x.id, until ? Object.assign({}, keep, { until, source: 'admin', at: Date.now() }) : keep);
        if (until && (x.plan || 'essai') === 'essai') { x.plan = 'actif'; await store.saveUser(x); }
        if (!until && x.plan === 'actif') { x.plan = 'essai'; await store.saveUser(x); }
        accessCache.delete(x.id);
        return json(res, 200, { ok: true, access: await accessFor(x) });
      }
      // référentiel des clubs : liste avec ce qui y est rattaché, doublons probables, fusion
      if (p === '/api/admin/clubs' && req.method === 'GET') {
        await clubs.load();
        const users = (await store.listUsers()).filter(x => !x.guest), tours = await store.listAllTournaments(), sps = await ram.spaces();
        const n = (l, id) => l.filter(x => x.club_id === id).length;
        const list = clubs.list().map(c => ({ id: c.id, name: c.name, city: c.city || '', address: c.address || '', users: n(users, c.id), tournaments: n(tours, c.id), spaces: sps.filter(s => s.club_id === c.id).map(s => s.name) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        return json(res, 200, { clubs: list, doubles: probableDoubles(list) });
      }
      if (p === '/api/admin/clubs/merge' && req.method === 'POST') {
        const b = await readBody(req), from = String(b.from || ''), to = String(b.to || '');
        try {
          if (!clubs.get(from) || !clubs.get(to) || from === to) throw new Error('Choisissez deux clubs différents du référentiel.');
          for (const s of (await ram.spaces()).filter(s => s.club_id === from)) await ram.linkClub(s.id, to);   // espaces /Buvette d'abord
          const kept = await clubs.merge(from, to);
          // club principal (licence) choisi dans /Buvette
          for (const x of await store.listIdentities().catch(() => [])) if (x.identity && x.identity.mainClub === from) await store.saveIdentity(x.owner, Object.assign({}, x.identity, { mainClub: to }));
          // adhésions, progression et groupes refaits sous le bon club ; comptes rattachés recalculés
          for (const x of (await store.listUsers()).filter(x => !x.guest && x.club_id === to)) { const id = await store.getIdentity(x.id).catch(() => null); await adhesions.syncAccount(x, id && id.player).catch(() => {}); }
          await adhesions.syncAllSpaces(); await progression.syncAllSpaces(); await groupes.syncAllSpaces();
          return json(res, 200, { ok: true, club: kept });
        } catch (e) { return json(res, 400, { error: e.message }); }
      }
      // sauvegardes : liste, sauvegarde immédiate, téléchargement
      if (p === '/api/admin/backups' && req.method === 'GET') {
        const list = await store.listBackups();
        return json(res, 200, { keep: Backup.KEEP, storage: ONLINE ? 'Supabase Storage (bucket privé « sauvegardes »)' : 'dossier data/sauvegardes',
          backups: list.map(b => Object.assign(b, { at: Backup.dateOf(b.name) })) });
      }
      if (p === '/api/admin/backups' && req.method === 'POST') {
        const b = await Backup.createBackup(store, 'manuel');
        return json(res, 200, { ok: true, backup: b });
      }
      let bm = p.match(/^\/api\/admin\/backups\/([\w.-]+\.json)$/);
      if (bm && req.method === 'GET') {
        const text = await store.getBackup(bm[1]);
        if (!text) return json(res, 404, { error: 'Sauvegarde introuvable' });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="${bm[1]}"`, 'Cache-Control': 'no-store' });
        return res.end(text);
      }
      let am = p.match(/^\/api\/admin\/users\/([\w-]+)$/);
      // supprimer un compte : son accès, ses tournois et ses réglages. Ses fiches restent dans les clubs, sans compte.
      if (am && req.method === 'DELETE') {
        const x = await store.getUser(am[1]); if (!x) return json(res, 404, { error: 'Compte introuvable' });
        if (isAdmin(x)) return json(res, 400, { error: 'Un compte administrateur ne se supprime pas.' });
        const b = await readBody(req);
        if (String(b.email || '').trim().toLowerCase() !== String(x.email || '').toLowerCase()) return json(res, 400, { error: 'L’e-mail ne correspond pas.' });
        try { await ram.detachUser(x.id); } catch (e) { return json(res, 400, { error: e.message }); }
        for (const t of await store.listTournaments(x.id)) { const r = rooms.get(t.id); if (r) { clearTimeout(r.timer); rooms.delete(t.id); } await store.deleteTournament(t.id); }
        await store.deleteAccount(x.id);
        await store.deleteUser(x.id);
        accessCache.delete(x.id);
        return json(res, 200, { ok: true });
      }
      if (am && req.method === 'POST') {
        const b = await readBody(req);
        if (!PLANS[b.plan]) return json(res, 400, { error: 'Offre inconnue' });
        const x = await store.getUser(am[1]); if (!x) return json(res, 404, { error: 'Compte introuvable' });
        x.plan = b.plan; await store.saveUser(x);
        accessCache.delete(x.id);
        return json(res, 200, { ok: true, user: publicUser(x) });
      }
      am = p.match(/^\/api\/admin\/players\/([\w-]+)$/);
      if (am && req.method === 'DELETE') {         // droit à l'effacement (RGPD)
        await store.deletePlayer(am[1]);
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { error: 'Inconnu' });
    }
    if (p === '/api/me' && req.method === 'POST') {   // modifier son nom et son club
      const u = await currentUser(req); if (!u || u.guest) return json(res, 403, { error: 'Créez un compte pour modifier votre profil.' });
      const b = await readBody(req);
      // identité (prénom, nom, photo) rangée avec les données du compte ; on complète l'existant
      const id = Object.assign({}, await store.getIdentity(u.id).catch(() => null));
      let changed = false;
      if (b.first != null || b.last != null) {
        id.first = String(b.first || '').trim().slice(0, 40); id.last = String(b.last || '').trim().slice(0, 40);
        u.name = [id.first, id.last].filter(Boolean).join(' '); changed = true;
      } else if (b.name != null) u.name = String(b.name).trim().slice(0, 80);
      if (b.jaTitles != null) {   // titres de juge-arbitre : un pour le tennis, un pour le padel, au plus
        const list = (Array.isArray(b.jaTitles) ? b.jaTitles : []).map(x => String(x).toUpperCase());
        id.jaTitles = Object.values(JA_TITLES).map(set => list.find(x => set.includes(x))).filter(Boolean); changed = true; refDir = null; titlesCache.clear();
      }
      if (b.avatar != null) {   // photo de profil : image réduite (data URL), ou '' pour la retirer
        const a = String(b.avatar);
        if (a && (!/^data:image\/(png|jpeg|webp);base64,/.test(a) || a.length > 400000)) return json(res, 400, { error: 'Image trop lourde ou format non reconnu.' });
        id.avatar = a; changed = true;
      }
      // le club d'un adhérent /Buvette est celui de /Buvette : il ne se change pas ici
      if (b.club != null && !(await mainClubOf(u.id).catch(() => null))) u.club = String(b.club).trim().slice(0, 120);
      await store.saveUser(u);
      if (changed) await store.saveIdentity(u.id, id);
      await syncAccountPlayer(u).catch(e => console.error('Fiche joueur du compte :', e.message));   // la fiche joueur suit le profil
      return json(res, 200, { ok: true, user: publicUser(Object.assign({}, u, id)) });
    }
    if (p === '/api/me/password' && req.method === 'POST') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 403, { error: 'Créez un compte pour choisir un mot de passe.' });
      const b = await readBody(req);
      // compte créé sans mot de passe (boutique, invitation) : il en choisit un directement, déjà connecté
      if (u.pass_hash && !(await Auth.checkPasswordAsync(b.current, u.pass_hash))) return json(res, 400, { error: 'Mot de passe actuel incorrect.' });
      if (String(b.next || '').length < 8) return json(res, 400, { error: 'Le nouveau mot de passe doit faire au moins 8 caractères.' });
      u.pass_hash = await Auth.hashPasswordAsync(b.next); await store.saveUser(u);
      // les autres appareils sont déconnectés (leur session porte l'ancienne empreinte) ; celui-ci reste connecté
      return json(res, 200, { ok: true }, { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) });
    }
    if (p === '/api/me') {
      const u = await currentUser(req);
      // identité et accès lus en même temps
      const [id, access] = await Promise.all([u && !u.guest ? store.getIdentity(u.id).catch(() => null) : null, u ? accessFor(u) : null]);
      // compte /RAM : la session est renouvelée et étendue à tout riseandmove.fr (/Pista + /Buvette)
      const renew = u && !u.guest ? { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(u.id, 0, u.pass_hash)) } : undefined;
      return json(res, 200, { user: publicUser(u && Object.assign({}, u, id || {})), access, storage: store.kind }, renew);
    }

    /* ---------- API /Buvette (même compte /RAM, mêmes données Supabase) ---------- */
    if (p.startsWith('/api/ram/')) {
      const u = await currentUser(req);
      if (!u || u.guest) return json(res, 401, { error: 'Connectez-vous avec votre compte /RAM.' });
      const fail = e => json(res, 400, { error: e.message });
      // mes clubs /Buvette, avec le club du référentiel et lequel est mon club principal
      if (p === '/api/ram/clubs' && req.method === 'GET') {
        const main = await mainClubOf(u.id).catch(() => null), sps = await ram.spaces();
        return json(res, 200, { clubs: (await ram.myClubs(u.id)).map(c => { const cid = (sps.find(s => s.id === c.id) || {}).club_id || null; return Object.assign(c, { clubId: cid, main: !!cid && cid === main }); }) });
      }
      // notifications sur le téléphone : clé publique, abonnement de cet appareil, désabonnement
      if (p === '/api/ram/notifs' && req.method === 'GET') {
        const l = await push.boite(u.id, +url.searchParams.get('since') || 0);
        return json(res, 200, { items: require('./lib/webpush.js').pourAppli(l, url.searchParams.get('app') === 'coach' ? 'coach' : 'club') });
      }
      if (p === '/api/ram/push/key' && req.method === 'GET') return json(res, 200, { key: await push.publicKey() });
      if (p === '/api/ram/push/subscribe' && req.method === 'POST') {
        const b = await readBody(req);
        return push.subscribe(u.id, b.subscription, req.headers['user-agent'], b.app === 'coach' ? 'coach' : b.app === 'ja' ? 'ja' : 'club').then(() => json(res, 200, { ok: true }), fail);
      }
      if (p === '/api/ram/push/unsubscribe' && req.method === 'POST') {
        const b = await readBody(req);
        return push.unsubscribe(String(b.endpoint || '')).then(() => json(res, 200, { ok: true }), fail);
      }
      // notification d'essai : à cet appareil seulement, tout de suite (même pendant les heures calmes)
      if (p === '/api/ram/push/essai' && req.method === 'POST') {
        const b = await readBody(req);
        return push.essai(u.id, String(b.endpoint || ''), b.app === 'coach' ? 'coach' : 'club').then(r => json(res, 200, r), fail);
      }
      // heures calmes de ce compte (22 h à 7 h par défaut, heure de Paris)
      if (p === '/api/ram/push/calme' && req.method === 'GET') return json(res, 200, await push.calme(u.id));
      if (p === '/api/ram/push/calme' && req.method === 'POST') return push.setCalme(u.id, await readBody(req)).then(r => json(res, 200, r), fail);
      // réglages des notifications de /Dojo (app coach) et /Pista (app ja) : catégories et choix de ce compte
      if (p === '/api/ram/push/reglages' && req.method === 'GET') {
        const app = url.searchParams.get('app') === 'ja' ? 'ja' : 'coach', r = (await push.reglages(u.id))[app] || {};
        return json(res, 200, { app, categories: require('./lib/webpush.js').CATEGORIES[app].map(([k, l]) => ({ k, l, on: r[k] !== false })) });
      }
      if (p === '/api/ram/push/reglages' && req.method === 'POST') {
        const b = await readBody(req), app = b.app === 'ja' ? 'ja' : 'coach';
        return push.setReglage(u.id, app, String(b.k || ''), !!b.on).then(() => json(res, 200, { ok: true }), fail);
      }
      // pour le bureau : combien d'adhérents reçoivent les notifications
      if (p === '/api/ram/push/suivi' && req.method === 'GET') {
        const au = await ram.audience(String(url.searchParams.get('club') || ''));
        if (!au || !au.bureau.some(k => au.user[k] === u.id)) return json(res, 403, { error: 'Réservé au bureau du club' });
        return json(res, 200, await require('./lib/pushnotif.js').suiviNotifs(au, push));
      }
      // classements inter-clubs de la saison
      if (p === '/api/ram/classements' && req.method === 'GET') {
        const s = String(url.searchParams.get('saison') || ''), cur = (() => { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; })();
        return json(res, 200, await interClubRankings(/^\d{4}-\d{4}$/.test(s) ? s : cur));
      }
      // pastilles : nouveautés de chacun de mes clubs depuis ma dernière visite
      if (p === '/api/ram/badges' && req.method === 'POST') {
        const b = await readBody(req);
        return json(res, 200, { badges: await ram.badges(u.id, b.since && typeof b.since === 'object' ? b.since : {}) });
      }
      // conversations de suivi lues (/Dojo, /Buvette) : gardées sur le compte, pas seulement sur l'appareil (sur iPad,
      // l'appli rouverte dans Safari perdait sa mémoire et le dernier message redevenait « non lu » à chaque lancement)
      if (p === '/api/ram/suivi-vu') {
        const id = Object.assign({}, await store.getIdentity(u.id).catch(() => null)), vu = Object.assign({}, id.suiviVu);
        if (req.method === 'GET') return json(res, 200, { vu });
        if (req.method !== 'POST') return json(res, 405, { error: 'Méthode non prise en charge' });
        const b = await readBody(req), recu = b && typeof b.vu === 'object' && b.vu ? b.vu : {};
        let change = false;
        Object.keys(recu).slice(0, 300).forEach(k => { const t = Math.floor(+recu[k]); if (/^[\w-]{1,60}$/.test(k) && t > 0 && t < 1e14 && t > (vu[k] || 0)) { vu[k] = t; change = true; } });
        if (change) {
          // 300 conversations au plus : les plus anciennes lectures partent
          id.suiviVu = Object.fromEntries(Object.entries(vu).sort((a, c) => c[1] - a[1]).slice(0, 300));
          await store.saveIdentity(u.id, id);
        }
        return json(res, 200, { vu: change ? id.suiviVu : vu });
      }
      // choisir son club principal (celui de sa licence) parmi ses clubs
      if (p === '/api/ram/main' && req.method === 'POST') {
        const b = await readBody(req), sp = (await ram.spaces()).find(s => s.id === b.id);
        const me = sp && await ram.memberInfo(sp.id, u.id);
        if (!me || !me.valid || !sp.club_id) return json(res, 400, { error: 'Choisissez un club dont l’adhésion est validée.' });
        const id = Object.assign({}, await store.getIdentity(u.id).catch(() => null), { mainClub: sp.club_id });
        await store.saveIdentity(u.id, id);
        await followRamClub(u.id);
        return json(res, 200, { ok: true });
      }
      if (p === '/api/ram/clubs' && req.method === 'POST') {
        const b = await readBody(req), id = await store.getIdentity(u.id).catch(() => null), n = splitName(Object.assign({}, u, id || {}));
        // l'espace /Buvette est relié au club du référentiel (créé s'il n'y est pas encore)
        const club = await clubs.resolve(b.name, { by: u.id }).catch(() => null);
        return ram.create({ id: u.id, email: u.email, name: [n.first, n.last].filter(Boolean).join(' ') || u.name }, Object.assign({}, b, { clubId: club && club.id })).then(async c => {
          await adhesions.syncSpace(c.id).catch(() => {});   // le créateur, au bureau du club : son club /Pista devient celui-ci
          await progression.syncSpace(c.id).catch(() => {});
          await groupes.syncSpace(c.id).catch(() => {});
          return json(res, 200, c);
        }, fail);
      }
      if (p === '/api/ram/join' && req.method === 'POST') {
        const b = await readBody(req), id = await store.getIdentity(u.id).catch(() => null), n = splitName(Object.assign({}, u, id || {}));
        return ram.join({ id: u.id, email: u.email, name: [n.first, n.last].filter(Boolean).join(' ') || u.name }, b.code).then(c => json(res, 200, c), fail);
      }
      /* une seule connexion en direct par appareil, pour TOUS ses clubs : { club, rev } à chaque changement d'un club,
         { club, typing } quand quelqu'un écrit ; { club, rev: -1 } quand on n'en fait plus partie */
      if (p === '/api/ram/events' && req.method === 'GET') {
        const mine = (await ram.myClubs(u.id)).map(c => c.id).slice(0, 30), offs = [];
        let ka = null, closed = false;
        const send = o => res.write(`data: ${JSON.stringify(o)}\n\n`), end = () => { closed = true; clearInterval(ka); offs.forEach(f => f && f()); };
        req.on('close', end);   // posé avant les écoutes : un appareil parti pendant leur mise en place ne laisse rien derrière lui
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write(': ok\n\n');
        for (const id of mine) {
          const on = await ram.listen(u.id, id, rev => send({ club: id, rev })), ot = await ram.listenTyping(u.id, id, t => send({ club: id, typing: t }));
          if (closed) { [on, ot].forEach(f => f && f()); return; }
          offs.push(on, ot);
        }
        ka = setInterval(() => res.write(': ping\n\n'), 20000);
        return;
      }
      const m = p.match(/^\/api\/ram\/c\/([\w-]{1,32})\/(sync|ops|role|remove|events|typing|msginfo|media|older|posts|histo|achats)$/);
      // connexion en direct : l'appareil est prévenu dès qu'un élément du club change, puis il synchronise
      if (m && m[2] === 'events') {
        let ka = null, off = null, offT = null;
        const end = () => { clearInterval(ka); if (off) off(); if (offT) offT(); };
        off = await ram.listen(u.id, m[1], rev => { res.write(`data: ${JSON.stringify({ rev })}\n\n`); if (rev < 0) { end(); res.end(); } });
        if (!off) return json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write(': ok\n\n');
        // « … est en train d'écrire » : relayé tel quel, jamais enregistré
        offT = await ram.listenTyping(u.id, m[1], t => res.write(`data: ${JSON.stringify({ typing: t })}\n\n`));
        ka = setInterval(() => res.write(': ping\n\n'), 20000);
        req.on('close', end);
        return;
      }
      if (m && m[2] === 'msginfo' && req.method === 'GET') {
        try { const r = await ram.msgInfo(u.id, m[1], String(url.searchParams.get('id') || '')); return r ? json(res, 200, r) : json(res, 404, { error: 'Introuvable' }); }
        catch (e) { return json(res, 403, { error: e.message }); }
      }
      // messages plus anciens d'une discussion (l'appli n'en reçoit que les derniers à l'ouverture)
      if (m && m[2] === 'older' && req.method === 'GET') {
        const r = await ram.older(u.id, m[1], String(url.searchParams.get('ref') || ''), url.searchParams.get('before'), url.searchParams.get('n'));
        return r ? json(res, 200, r) : json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
      }
      // /Dojo : l'historique des cours et des séances, à la demande (ouverture de l'appli allégée)
      if (m && m[2] === 'histo' && req.method === 'GET') {
        const r = await ram.history(u.id, m[1], url.searchParams.get('avant'));
        return r ? json(res, 200, r) : json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
      }
      // /Buvette : mes achats (et ceux de mes enfants) notés par mes enseignants, en résumé (lib/mes-achats.js)
      if (m && m[2] === 'achats' && req.method === 'GET') {
        const r = await mesAchats(u.id, m[1]);
        return r ? json(res, 200, r) : json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
      }
      // publications plus anciennes du mur (l'appli ne reçoit que les récentes et celles à venir à l'ouverture)
      if (m && m[2] === 'posts' && req.method === 'GET') {
        const r = await ram.olderPosts(u.id, m[1], url.searchParams.get('before'), url.searchParams.get('n'));
        return r ? json(res, 200, r) : json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
      }
      if (m && m[2] === 'typing' && req.method === 'POST') {
        const b = await readBody(req);
        return json(res, 200, { ok: await ram.typing(u.id, m[1], String(b.ref || '')) });
      }
      if (m && m[2] === 'sync') {
        const out = await ram.sync(u.id, m[1], url.searchParams.get('since'), { fenetre: url.searchParams.get('fenetre') === '1' });
        // titres de juge-arbitre /Pista des adhérents (badge dans le club), au premier chargement
        if (out && !+url.searchParams.get('since')) out.jaTitles = await jaTitlesOf(m[1]).catch(() => ({}));
        return out ? json(res, 200, out) : json(res, 404, { error: "Ce club n'existe pas ou vous n'en faites plus partie." });
      }
      if (m && req.method === 'POST') {
        const b = await readBody(req);
        // image envoyée par l'appli (photo, logo) : rangée en fichier, l'appli garde seulement son adresse
        if (m[2] === 'media') {
          if (!(await ram.memberInfo(m[1], u.id))) return json(res, 403, { error: "Vous ne faites pas partie de ce club." });
          const link = await medias.save(m[1], b.data).catch(e => { console.error('Images :', e.message); return undefined; });
          return link ? json(res, 200, { url: link }) : json(res, link === undefined ? 503 : 400, { error: link === undefined ? 'Image non enregistrée : réessayez.' : 'Image illisible (PNG, JPEG ou WebP de 4 Mo au plus).' });
        }
        // anciennes versions de l'appli : leurs images intégrées sont rangées en fichiers avant l'enregistrement
        if (m[2] === 'ops') return medias.extractOps(m[1], b.ops).then(ops => ram.ops(u.id, m[1], ops, { client: true })).then(r => json(res, 200, r), fail);
        if (m[2] === 'role') return ram.setRole(u.id, m[1], b.key, b.role).then(r => json(res, 200, r), fail);
        if (m[2] === 'remove') return ram.remove(u.id, m[1], b.key).then(r => json(res, 200, r), fail);
      }
      return json(res, 404, { error: 'Introuvable' });
    }

    /* ---------- API tournois (tableau de bord) ---------- */
    if (p === '/api/tournaments') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'POST') {
        const acc = await accessFor(u);
        if (!acc.canCreate) return json(res, 402, { error: Access.message(acc), access: acc });
        accessCache.delete(u.id);
        const b = await readBody(req);
        let opts = { name: b.name, demo: !!b.demo, profile: u.guest ? null : await store.getProfile(u.id) };
        // animation (americano, mexicano, par équipes, montée-descente)
        if (b.kind === 'animation') opts = { animation: { format: b.format, name: b.name, club: (opts.profile && opts.profile.club) || u.club || '' } };
        // tournoi interne du club : tableau à élimination sur plusieurs semaines, joué et suivi dans /Buvette
        if (b.kind === 'interne') opts = { interne: { name: b.name, sport: b.sport, club: (opts.profile && opts.profile.club) || u.club || '' } };
        if (b.template) {
          const mine = await store.getTemplates(u.id);
          opts.template = Engine.PRESETS.find(t => t.id === b.template) || mine.find(t => t.id === b.template);
        }
        const row = await newTournament(u.id, opts);
        return json(res, 200, { id: row.id });
      }
      // les deux lectures partent en même temps (avant : l'une après l'autre, deux allers-retours vers la base)
      const [own, partages, mine] = await Promise.all([store.listTournaments(u.id), u.guest ? [] : store.listShared(u.email).catch(() => []), store.getTemplates(u.id)]);
      // tournois où je suis juge-arbitre adjoint : dans ma liste, marqués
      const tournaments = own.concat(partages.filter(t => t.owner !== u.id && !own.some(x => x.id === t.id)).map(t => Object.assign(t, { adjoint: true })));
      return json(res, 200, { tournaments, presets: Engine.PRESETS, mine });
    }
    m = p.match(/^\/api\/tournaments\/([\w-]+)(\/duplicate|\/close|\/reopen)?$/);
    if (m) {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      const room = await getRoom(m[1]);
      if (!room || !peutGerer(u, room.row)) return json(res, 404, { error: 'Tournoi introuvable' });
      if (req.method === 'DELETE' && room.row.owner !== u.id) return json(res, 403, { error: 'Seul le juge-arbitre principal supprime le tournoi.' });
      if (m[2] === '/close' && req.method === 'POST') {
        const r = await closeTournament(room, u);
        await enregistrerTout(room);   // la liste des tournois (panneau « Tournoi en cours », Mes tournois) le montre aussitôt
        return json(res, r && r.fictifs ? 409 : 200, r);
      }
      if (m[2] === '/reopen' && req.method === 'POST') {
        // les résultats seront réenregistrés à la prochaine clôture
        await store.deleteParticipationsForTournament(room.row.id).catch(() => {});
        applyServerAction(room, { type: 'tournament/setClosed', payload: { closed: false } });
        await enregistrerTout(room);
        return json(res, 200, { ok: true });
      }
      if (m[2] === '/duplicate' && req.method === 'POST') {
        // dupliquer = même configuration, sans joueurs ni matchs
        const acc = await accessFor(u);
        if (!acc.canCreate) return json(res, 402, { error: Access.message(acc), access: acc });
        accessCache.delete(u.id);
        const st = JSON.parse(JSON.stringify(room.row.state));
        delete st.tournament.example; delete st.prive; delete st.convoc;
        Object.assign(st, { pairs: [], draw: null, matches: [], poules: [] });
        if (Ani.isAnimation(st)) { Object.assign(st.ani, { players: [], rounds: [], status: 'setup', seed: Math.floor(Math.random() * 1e9) }); st.ani.timer.endsAt = null; st.tournament.closed = false; st.tournament.closedAt = null; }
        // tournoi interne : mêmes réglages (format, structure, règlement), sans participants ni tableaux
        if (Int.isInterne(st)) { Object.assign(st.int, { players: [], tabs: [], status: 'setup', seed: Math.floor(Math.random() * 1e9), relances: {} }); delete st.int.bracket; delete st.int.tours; st.tournament.closed = false; st.tournament.closedAt = null; }
        st.tournament.name = st.tournament.name + ' (copie)';
        const row = await newTournament(u.id, { state: st });
        return json(res, 200, { id: row.id });
      }
      if (req.method === 'DELETE') {
        for (const c of room.clients) c.res.end();
        clearTimeout(room.timer); rooms.delete(m[1]);   // plus d'enregistrement en attente pour un tournoi supprimé
        await store.deleteParticipationsForTournament(m[1]).catch(() => {}); await store.deleteTournament(m[1]);   // ses résultats partent avec lui
        accessCache.delete(room.row.owner);   // la place de l'offre gratuite se libère tout de suite
        return json(res, 200, { ok: true });
      }
    }

    /* ---------- API statistiques du compte (page Statistiques) ---------- */
    if (p === '/api/stats') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      return json(res, 200, Object.assign(await accountStats(u.id), { guest: !!u.guest }));
    }

    /* ---------- section Joueurs de /Pista (lib/joueurs.js) ---------- */
    if (p === '/api/joueurs') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connecte-toi pour retrouver tes joueurs.' });
      if (req.method !== 'POST') return json(res, 200, await joueurs.lire(u.id));
      const b = await readBody(req), faire = { classer: joueurs.classer, modifier: joueurs.modifier }[b.action];
      if (!faire) return json(res, 400, { error: 'Action inconnue' });
      try { return json(res, 200, await faire(u.id, b)); } catch (e) { return json(res, 400, { error: e.message }); }
    }

    /* ---------- liens /Pista ↔ /Buvette ---------- */
    /* ma fiche joueur /Pista : celle rattachée à mon compte, sinon les fiches qui pourraient être la mienne
       (même licence, ou même nom et prénom), avec leurs derniers tournois pour que je me reconnaisse */
    if (p === '/api/me/player') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const id = Object.assign({}, await store.getIdentity(u.id).catch(() => null));
      const histOf = async pls => { const parts = await store.participationsOfPlayers(pls.map(x => x.id)).catch(() => []);
        return pls.map(pl => Object.assign(publicPlayer(pl), { history: parts.filter(x => x.player_id === pl.id).sort((a, b) => (b.closed_at || 0) - (a.closed_at || 0))
          .map(x => ({ tournament: x.t_name, club: x.t_club, category: x.t_category, gender: x.t_gender, date: x.t_date, place: x.place, placeLo: x.place_lo, points: x.points, partner: x.partner, pairs: x.n_pairs })) })); };
      if (req.method === 'POST') {
        const b = await readBody(req);
        if (b.licence !== undefined) id.licence = String(b.licence || '').replace(/\s+/g, '').toUpperCase().slice(0, 20);   // les licences comportent une lettre
        if (b.dismiss) id.dismissed = [...new Set([...(id.dismissed || []), String(b.dismiss)])].slice(-20);
        if (b.player) {   // « Est-ce toi ? » : le compte passe sur la fiche qui porte déjà ses tournois
          const pl = await store.getPlayer(String(b.player)).catch(() => null);
          if (!pl) return json(res, 404, { error: 'Fiche joueur introuvable' });
          // une fiche n'appartient qu'à un seul compte : personne ne peut s'attribuer les résultats d'un autre
          if (pl.user_id && pl.user_id !== u.id) return json(res, 409, { error: 'Cette fiche est déjà rattachée à un autre compte /RAM. Contacte le juge-arbitre en cas d\'erreur.' });
          await moveAccountPlayer(u, id, pl); await store.savePlayer(pl);
        }
        await store.saveIdentity(u.id, id);
        // la fiche suit le profil : nom, prénom, licence, classement padel
        await syncAccountPlayer(u, b.rank !== undefined ? { rank: b.rank } : {});
        Object.assign(id, await store.getIdentity(u.id).catch(() => null));
      }
      try {
        const mine = id.player ? await store.getPlayer(id.player).catch(() => null) : null;
        // homonymes : fiches au même nom (ou à la même licence) qui ne sont à personne, à proposer par « Est-ce toi ? »
        const nm = splitName(Object.assign({}, u, id)), key = nameKey(nm.last, nm.first);
        const found = new Map();
        if (id.licence) { const pl = await store.findPlayer(id.licence, '\u0000').catch(() => null); if (pl && pl.licence === id.licence) found.set(pl.id, pl); }
        if (nm.last && nm.first) (await store.searchPlayers(`${nm.last} ${nm.first}`, 10).catch(() => [])).filter(pl => pl.name_key === key).forEach(pl => found.set(pl.id, pl));
        const cands = [...found.values()].filter(pl => pl.id !== (mine && mine.id) && !pl.user_id && !(id.dismissed || []).includes(pl.id)
          && !(id.licence && pl.licence && pl.licence !== id.licence)).slice(0, 4);   // une autre licence : quelqu'un d'autre
        return json(res, 200, { linked: mine ? (await histOf([mine]))[0] : null, licence: id.licence || '',
          // peut-être un homonyme : de quoi reconnaître la fiche, jamais la licence entière ni l'année de naissance
          candidates: (await Promise.all((await histOf(cands)).map(async (c, i) => Object.assign(c, await coordonnees(cands[i], u))))).map((c, i) => Object.assign(c, { licence: c.licence ? '… ' + String(c.licence).slice(-3) : '', birthYear: undefined, since: cands[i].created_at || undefined })) });
      } catch (e) { return json(res, 200, { linked: null, licence: id.licence || '', candidates: [] }); }
    }
    /* annuaire des clubs commun aux deux applis : le référentiel des clubs, avec pour chacun
       son espace /Buvette éventuel et le nombre de tournois /Pista qu'il a accueillis */
    if (p === '/api/clubs-directory') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      if (!clubDir || Date.now() - clubDir.at > 300000) {
        await clubs.load();
        const dir = new Map(clubs.list().map(c => [c.id, { id: c.id, name: c.name, city: c.city || '', ramClub: false, tournaments: 0 }]));
        const of = (id, name) => dir.get(id) || dir.get((clubs.lookup(name) || {}).id);
        (await ram.spaces().catch(() => [])).forEach(s => { const c = of(s.club_id, s.name); if (c) c.ramClub = true; });
        (await store.listAllTournaments().catch(() => [])).forEach(t => { const s = t.summary || {}; const c = !s.example && of(t.club_id, s.club); if (c) c.tournaments++; });
        clubDir = { at: Date.now(), list: [...dir.values()].sort((a, b) => Number(b.ramClub) - Number(a.ramClub) || b.tournaments - a.tournaments || a.name.localeCompare(b.name)) };
      }
      const q = norm(url.searchParams.get('q') || '');
      return json(res, 200, { clubs: clubDir.list.filter(c => !q || norm(c.name).includes(q)).slice(0, q ? 30 : 500) });
    }
    /* juges-arbitres /Pista proposés dans le champ « Juge-arbitre » d'un tournoi : comptes qui ont un titre
       de juge-arbitre ou qui ont déjà organisé un vrai tournoi (pas les comptes seulement /Buvette) ;
       seulement nom, titres et club — jamais de coordonnées */
    if (p === '/api/referees') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (!refDir || Date.now() - refDir.at > 120000) {
        const [users, ids, tours] = await Promise.all([store.listUsers(), store.listIdentities().catch(() => []), store.listAllTournaments().catch(() => [])]);
        const organisers = new Set(tours.filter(t => !(t.summary || {}).example).map(t => t.owner));
        const idOf = new Map(ids.map(x => [x.owner, x.identity || {}]));
        refDir = { at: Date.now(), list: users.filter(x => !x.guest).map(x => {
          const id = idOf.get(x.id) || {}, n = splitName(Object.assign({}, x, id)), titles = Array.isArray(id.jaTitles) ? id.jaTitles : [];
          if (!titles.length && !organisers.has(x.id)) return null;
          return { id: x.id, first: n.first || '', last: String(n.last || '').toUpperCase(), titles, club: clubs.name(x.club_id) || x.club || '' };
        }).filter(r => r && (r.first || r.last)).sort((a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first)) };
      }
      const q = norm(url.searchParams.get('q') || '');
      const hit = r => !q || norm(`${r.first} ${r.last}`).includes(q) || norm(`${r.last} ${r.first}`).includes(q);
      // les juges-arbitres de mon club d'abord (« mon club » dans la liste)
      const mine = u.club_id ? clubs.name(u.club_id) : '';
      const list = refDir.list.filter(hit).map(r => Object.assign({}, r, { sameClub: !!mine && r.club === mine }));
      list.sort((a, b) => Number(b.sameClub) - Number(a.sameClub));
      return json(res, 200, { referees: list.slice(0, 20) });
    }
    /* s'inscrire (ou se désinscrire) à un tournoi /Pista depuis /Buvette */
    // tournoi interne : un joueur saisit, confirme ou conteste le résultat de son match depuis /Buvette
    if (p === '/api/ja/interne' && req.method === 'POST') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      const b = await readBody(req);
      try { return json(res, 200, await jaClub.interne(u, b)); } catch (e) { return json(res, 400, { error: e.message }); }
    }
    if ((p === '/api/ja/inscription' || p === '/api/ja/desinscription') && req.method === 'POST') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connectez-vous avec votre compte /RAM.' });
      const b = await readBody(req);
      try { return json(res, 200, p === '/api/ja/inscription' ? await jaClub.register(u, String(b.tid || ''), b.partner || null, b.kid ? String(b.kid) : null) : await jaClub.unregister(u, String(b.tid || ''), b.kid ? String(b.kid) : null)); }
      catch (e) { return json(res, 400, { error: e.message }); }
    }
    /* mes clubs : adhésions de mon compte et de ma fiche joueur, saison par saison */
    if (p === '/api/me/clubs') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const id = await store.getIdentity(u.id).catch(() => null);
      const rows = await adhesions.ofUser(u.id, id && id.player).catch(() => []);
      const managed = await mainClubOf(u.id).catch(() => null);
      const prog = await progression.ofUser(u.id).catch(() => []), grs = await groupes.ofUser(u.id).catch(() => []);
      return json(res, 200, { season: adhesions.seasonOf(), managed: managed ? { clubId: managed, club: clubs.name(managed) } : null, memberships: rows.map(r => ({ clubId: r.club_id, club: clubs.name(r.club_id), role: r.role, status: r.status, season: r.season, source: r.source, licenceClub: !!r.licence_club })),
        // progression /Buvette : points et trophées, par club et par saison
        progress: prog.map(g => ({ clubId: g.club_id, club: clubs.name(g.club_id), season: g.season, points: g.points, trophies: Object.keys(g.trophies || {}).length })),
        // mes groupes d'entraînement et mes équipes
        groups: grs.map(g => ({ clubId: g.club_id, club: clubs.name(g.club_id), name: g.name, type: g.type, sport: g.sport, day: g.day, start: g.start_time, duration: g.duration, location: g.location, role: g.role, season: g.season })) });
    }
    /* un club : fiche et effectifs de la saison ; la liste nominative est réservée à son bureau */
    m = p.match(/^\/api\/clubs\/(c[\w]{1,24})(\/members)?$/);
    if (m) {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      await clubs.load();
      const club = clubs.get(m[1]); if (!club) return json(res, 404, { error: 'Club introuvable' });
      const season = url.searchParams.get('saison') || adhesions.seasonOf();
      const rows = (await store.listMemberships('club_id', club.id)).filter(r => r.season === season);
      const mine = rows.filter(r => r.user_id === u.id);
      const bureau = isAdmin(u) || mine.some(r => r.role === 'bureau' && r.status === 'actif');
      if (!m[2]) {
        // une personne compte une fois, avec son rôle le plus élevé
        const best = new Map(), rank = { bureau: 0, coach: 1, adherent: 2, joueur: 3 };
        rows.filter(r => r.status === 'actif').forEach(r => { const k = r.user_id || r.player_id, b = best.get(k); if (!b || rank[r.role] < rank[b]) best.set(k, r.role); });
        const counts = { bureau: 0, coach: 0, adherent: 0, joueur: 0 }; best.forEach(role => { counts[role]++; });
        const ramClub = (await ram.spaces().catch(() => [])).some(s => s.club_id === club.id);
        return json(res, 200, { club: { id: club.id, name: club.name, city: club.city || '', short: club.short || '' }, season, counts, ramClub, bureau,
          me: mine.map(r => ({ role: r.role, status: r.status, source: r.source })) });
      }
      if (!bureau) return json(res, 403, { error: 'Réservé au bureau du club.' });
      const players = await store.getPlayers([...new Set(rows.map(r => r.player_id).filter(Boolean))]).catch(() => []);
      const people = new Map();
      for (const r of rows) {
        const k = r.user_id || r.player_id, pl = players.find(x => x.id === r.player_id);
        const o = people.get(k) || { last: '', first: '', licence: '', roles: [], status: 'actif', sources: [] };
        if (pl) Object.assign(o, { last: pl.last, first: pl.first, licence: pl.licence || '' });
        else if (r.user_id && !o.last) { const usr = await store.getUser(r.user_id).catch(() => null); if (usr) Object.assign(o, splitName(usr)); }
        if (!o.roles.includes(r.role)) o.roles.push(r.role);
        if (!o.sources.includes(r.source)) o.sources.push(r.source);
        if (r.status === 'attente' && r.source === 'ramclub') o.status = 'attente';
        people.set(k, o);
      }
      return json(res, 200, { season, members: [...people.values()].sort((a, b) => String(a.last).localeCompare(String(b.last))) });
    }

    /* ---------- API base de joueurs (partagée entre tous les juges-arbitres) ---------- */
    if (p === '/api/players' || p.startsWith('/api/players/') || p === '/api/club-players') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      if (u.guest) return json(res, 200, { players: [], guest: true });
      try {
        if (p === '/api/players') {
          const q = String(url.searchParams.get('q') || '').trim();
          if (q.length < 2) return json(res, 200, { players: [] });
          const players = await store.searchPlayers(q, 8);
          const parts = await store.participationsOfPlayers(players.map(x => x.id));
          const list = players.map(pl => Object.assign(publicPlayer(pl), { tournaments: parts.filter(x => x.player_id === pl.id).length }));
          // adhérents /Buvette pas encore dans la base : proposés aussi (nom, licence, classement padel, club)
          const known = new Set(players.flatMap(pl => [pl.id, pl.licence && 'l:' + pl.licence, pl.name_key && 'n:' + pl.name_key].filter(Boolean)));
          // fiche de la base qui est aussi un adhérent d'un club : on le dit (clé dans le club), pour ne pas la proposer deux fois
          const deCle = new Map();
          players.forEach((pl, i) => [pl.id, pl.licence && 'l:' + pl.licence, pl.name_key && 'n:' + pl.name_key].filter(Boolean).forEach(c => deCle.set(c, list[i])));
          (await ram.searchMembers(q, 6).catch(() => [])).forEach(m => {
            const w = m.name.trim().split(/\s+/), first = w.shift() || '', last = w.join(' ').toUpperCase();
            const cles = [m.ja, m.licence && 'l:' + m.licence, 'n:' + nameKey(last, first)].filter(Boolean), deja = cles.map(c => deCle.get(c)).find(Boolean);
            if (deja) { (deja.membres = deja.membres || []).push({ c: m.clubId, k: m.key }); if (!deja.photo && m.photo) deja.photo = m.photo; if (!deja.mail && m.mail) deja.mail = m.mail; return; }
            list.push({ id: 'rc-' + m.clubId + '-' + m.key, last, first, licence: m.licence, rank: m.rank, club: m.club, source: 'club', tournaments: 0, photo: m.photo, mail: m.mail });
          });
          return json(res, 200, { players: list });
        }
        if (p === '/api/club-players') {
          // joueurs les plus fidèles aux tournois de ce juge-arbitre
          const parts = await store.participationsOf('owner', u.id);
          const agg = {};
          parts.forEach(x => {
            const a = agg[x.player_id] = agg[x.player_id] || { id: x.player_id, count: 0, best: null, points: 0, last: 0, wins: 0 };
            a.count++; a.points += x.points || 0; a.last = Math.max(a.last, x.closed_at || 0);
            if (a.best == null || x.place < a.best) a.best = x.place;
            if (x.place === 1) a.wins++;
          });
          const top = Object.values(agg).sort((a, b) => b.count - a.count || b.points - a.points).slice(0, 60);
          const players = await store.getPlayers(top.map(x => x.id));
          const tours = new Set(parts.map(x => x.tournament_id)).size;
          return json(res, 200, { tournaments: tours, players: top.map(a => Object.assign(a, publicPlayer(players.find(pl => pl.id === a.id) || {}))) });
        }
        const pid = p.split('/')[3];
        const pl = await store.getPlayer(pid);
        if (!pl) return json(res, 404, { error: 'Joueur introuvable' });
        const parts = (await store.participationsOf('player_id', pid)).sort((a, b) => (b.closed_at || 0) - (a.closed_at || 0));
        return json(res, 200, { player: publicPlayer(pl), history: parts.map(x => ({ tournament: x.t_name, club: x.t_club, category: x.t_category, gender: x.t_gender,
          date: x.t_date, place: x.place, placeLo: x.place_lo, points: x.points, partner: x.partner, pairs: x.n_pairs, mine: x.owner === u.id })) });
      } catch (e) {
        if (/players|participations/.test(e.message) && /404|PGRST20|does not exist|relation/.test(e.message)) return json(res, 503, { error: 'Base de joueurs pas encore installée : exécutez supabase-v2.sql dans Supabase.', setup: true });
        throw e;
      }
    }

    /* ---------- API réglages du compte (club, terrains, logo, partenaires) ---------- */
    if (p === '/api/profile') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'POST') {
        const b = await readBody(req);
        if (u.guest) return json(res, 403, { error: 'Créez un compte pour mémoriser vos réglages.' });
        if (b.profile && typeof b.profile === 'object') {
          // préférences modifiées depuis la page Mon profil : uniquement les champs prévus
          const src = b.profile, p = {};
          Engine.PROFILE_FIELDS.forEach(k => { if (src[k] !== undefined) p[k] = src[k]; });
          p.courts = (Array.isArray(src.courts) ? src.courts : []).slice(0, 30)
            .map(c => ({ name: String((c && c.name) || '').slice(0, 40) || 'Terrain', start: /^\d\d:\d\d$/.test(c && c.start) ? c.start : '09:00',
              logo: (l => /^data:image\//.test(l) && l.length < 400000 ? l : '')(restoreImages(String((c && c.logo) || ''))) }));
          if (Array.isArray(p.sponsors)) p.sponsors = p.sponsors.slice(0, 40).map((s, i) => ({ id: String((s && s.id) || 's' + i), name: String((s && s.name) || '').slice(0, 60), logo: String((s && s.logo) || '') }));
          await store.saveProfile(u.id, p);
          // le club des réglages du juge-arbitre devient celui de son compte, s'il n'en avait pas
          if (!u.club && String(p.club || '').trim()) { u.club = String(p.club).trim().slice(0, 120); await store.saveUser(u); await syncAccountPlayer(u).catch(() => {}); }
        } else {
          const room = b.tid && await getRoom(b.tid);
          if (!room || !peutGerer(u, room.row)) return json(res, 404, { error: 'Tournoi introuvable' });
          await store.saveProfile(u.id, Engine.profileFromState(room.row.state));
        }
      }
      return json(res, 200, { profile: await store.getProfile(u.id), guest: !!u.guest });
    }

    /* ---------- /Dojo : formules et tarifs de l'enseignant (sur son compte, pour tous ses clubs) ---------- */
    // planning de l'enseignant, tous ses clubs : lu dans les vraies tables, sans charger aucun club en mémoire
    if (p === '/api/coach/planning' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      try { return json(res, 200, await coachTables.planning(u.id, url.searchParams.get('du'), url.searchParams.get('au'), url.searchParams.get('club'), isAdmin(u))); }
      catch (e) { if (/^Période/.test(e.message)) return json(res, 400, { error: e.message }); throw e; }
    }
    // relier une fiche élève : comptes /RAM qui ont un lien avec l'enseignant (lib/comptes-proches.js), ou un compte par son adresse exacte
    if (p === '/api/coach/comptes-proches' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      return json(res, 200, await comptesProches.proches(u.id));
    }
    if (p === '/api/coach/compte-par-mail' && req.method === 'POST') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      return json(res, 200, await comptesProches.parMail(u.id, (await readBody(req)).mail));
    }
    // réunir deux fiches du même élève (club/fusion.js) : tout l'historique, en une seule écriture
    if (p === '/api/coach/fusionner' && req.method === 'POST') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (limite('fusion|' + u.id, 30, 60000)) return json(res, 429, { error: 'Trop de demandes : réessaie dans une minute.' });
      const b = await readBody(req), club = String(b.club || ''), garder = String(b.garder || ''), doublon = String(b.doublon || '');
      if (!(await ram.myClubs(u.id)).some(c => c.id === club && (c.role === 'coach' || c.role === 'bureau'))) return json(res, 403, { error: 'Réservé aux enseignants de ce club.' });
      let r, refus = null;
      try { await ram.serverLot(club, items => { try { r = Fusion.preparer(items, garder, doublon); } catch (e) { refus = e; throw e; } return r.ops; }); }
      catch (e) { if (refus) return json(res, 400, { error: refus.message }); throw e; }
      return json(res, 200, { bilan: r.bilan });
    }
    // tableau de bord de l'enseignant, calculé par le serveur : séances des 400 derniers jours et chiffre d'affaires réel
    if (p === '/api/coach/tableau' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const q = k => url.searchParams.get(k), du = q('du'), au = q('au');
      try { return json(res, 200, await coachTables.tableau(u.id, du, au, [[q('de') || du, au], [du, au]], await Formules.get(store, u.id), q('club'), isAdmin(u))); }
      catch (e) { if (/^Période/.test(e.message)) return json(res, 400, { error: e.message }); throw e; }
    }
    /* adresse personnalisée de la page de réservation : /reservation/<nom> (lib/noms-resa.js) ; proposition, disponibilité, validation */
    if (p === '/api/coach/nom-reservation') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (!(await ram.myClubs(u.id).catch(() => [])).some(c => c.role === 'coach' || c.role === 'bureau')) return json(res, 403, { error: 'Réservé aux enseignants.' });
      if (limite('nom|' + u.id, 60, 60000)) return json(res, 429, { error: 'Trop de demandes : réessaie dans une minute.' });
      const o = await Formules.get(store, u.id);
      if (req.method === 'GET') {
        const n = url.searchParams.get('nom');
        if (!n) { const id = await store.getIdentity(u.id).catch(() => null); return json(res, 200, { courant: o.nom || '', propose: await NomsResa.proposer(u.id, [(id && id.first) || '', (id && id.last) || ''].filter(Boolean).join(' ') || u.name) }); }
        return json(res, 200, await NomsResa.disponible(u.id, n));
      }
      if (req.method === 'POST') {
        const b = await readBody(req);
        try { const r = await NomsResa.reserver(u.id, b.nom); o.nom = r.nom; await Formules.save(store, u.id, o); return json(res, 200, { nom: r.nom, ancien: r.ancien }); }
        catch (e) { if (e.code) return json(res, e.code === 'pris' ? 409 : 400, { error: e.message, propose: e.propose }); throw e; }
      }
    }
    if (p === '/api/coach/formules') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'POST') {
        const src = (await readBody(req)).formules || {}, prev = await Formules.get(store, u.id);
        if (prev.nom) src.nom = prev.nom; else delete src.nom;   // le nom de l'adresse /reservation/ ne se change que par /api/coach/nom-reservation (unicité)
        try { return json(res, 200, { formules: await Formules.save(store, u.id, src) }); }
        catch (e) { if (e instanceof Offres.Limite) return json(res, 402, { error: e.message, offre: 'dojo' }); throw e; }
      }
      return json(res, 200, { formules: await Formules.get(store, u.id) });
    }
    // les tarifs d'un enseignant d'un club, pour sa fiche dans /Buvette (des prix publics : ni nom ni coordonnées)
    if (p === '/api/coach/formules/public') {
      const m = await ram.memberByKey(url.searchParams.get('c') || '', url.searchParams.get('k') || '').catch(() => null);
      if (!m || !m.user_id) return json(res, 200, { formules: null });
      const pub = Formules.publicOf(await Formules.get(store, m.user_id), url.searchParams.get('c') || '');
      if (!(await offres.dojoPro(m.user_id))) { pub.page = false; pub.resa = false; }   // réservation en ligne : /Dojo Pro
      return json(res, 200, { formules: pub });
    }
    /* ---------- offres des applis (lib/offres.js) : l'offre, les compteurs et les limites ---------- */
    if (p === '/api/offres/dojo' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      return json(res, 200, await offres.etatDojo(u.id));
    }
    if (p === '/api/offres/club' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const c = url.searchParams.get('c') || '';
      if (!(await ram.myClubs(u.id)).some(x => x.id === c)) return json(res, 403, { error: 'Club introuvable.' });
      return json(res, 200, await offres.etatClub(c));
    }
    /* ---------- vacances scolaires d'une zone (A, B ou C), pour les vacances d'un club dans /Dojo ---------- */
    if (p === '/api/vacances-scolaires' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const zone = String(url.searchParams.get('zone') || '').toUpperCase();
      if (!/^[ABC]$/.test(zone)) return json(res, 400, { error: 'Zone A, B ou C.' });
      try { return json(res, 200, { zone, periodes: await VacScol.periodes(zone) }); }
      catch (e) { return json(res, 502, { error: 'Le calendrier scolaire n’a pas pu être lu. Réessaie plus tard.' }); }
    }
    /* ---------- /RAM Réservation : la page publique, sans compte ---------- */
    if (p.startsWith('/api/public/resa/')) {
      const q = k => url.searchParams.get(k) || '', refus = e => { if (e instanceof reservation.Refus) return json(res, 400, { error: e.message }); throw e; };
      try {
        if (p === '/api/public/resa/creneaux' && req.method === 'GET') return json(res, 200, Object.assign(await reservation.pubCreneaux(q('c'), q('k'), q('de'), q('n')), { buvette: ONLINE ? Noms.urlApp('club', nomsOfficiels()) + '/' : origin(req) + '/club/buvette.html' }));
        /* « Déjà élève ? Se connecter » : e-mail → lien à usage unique (1 h) qui ouvre la création du mot de passe, puis ramène sur la page.
           Réponse toujours la même, adresse connue ou non ; aucun mot de passe ne se crée sur la seule saisie d'une adresse. */
        if (p === '/api/public/resa/acces' && req.method === 'POST') {
          const b = await readBody(req), email = String(b.email || '').trim().toLowerCase(), c = String(b.c || ''), k = String(b.k || '');
          if (Auth.tooManyAttempts('resa-acces|' + clientIp(req)) || Auth.tooManyAttempts('resa-acces|' + email)) return json(res, 429, { error: 'Trop de demandes : réessaie dans 15 minutes.' });
          if (!Mail.enabled()) return json(res, 503, { error: 'L’envoi d’e-mails n’est pas encore activé : contacte ton enseignant.' });
          // la réponse part sans attendre le traitement : son temps ne dit pas si l'adresse est connue (les erreurs sont journalisées)
          AccesResa.demanderAcces({ store, reservation: resaDe(b), Auth, Mail, base: appUrl(req), c, k, email, retour: b.chemin }).catch(e => console.error('Accès par e-mail : ' + e.message));
          return json(res, 200, { ok: true });
        }
        /* l'élève connecté : ses fiches chez cet enseignant, SEULEMENT si l'adresse de son compte est prouvée par un lien reçu dans sa boîte e-mail
           (être connecté ne le prouve pas : l'inscription ne vérifie pas l'adresse) */
        if (p === '/api/public/resa/moi' && req.method === 'GET') {
          const cu = await currentUser(req);
          if (!cu || cu.guest || !cu.email) return json(res, 200, { connecte: false });
          const ident = await compteAffiche(cu), mb = q('c') ? await ram.memberCtx(cu.id, q('c')).catch(() => null) : null;
          if (mb && mb.valid) ident.membre = true;   // membre du club : la page lui propose de finir dans /Buvette, sans formulaire
          if (!(await AccesResa.adresseVerifiee(store, cu))) return json(res, 200, Object.assign({ connecte: true, verifie: false, email: cu.email }, ident));
          const moi = await reservation.pubMoi(q('c'), q('k'), cu.email);
          return json(res, 200, Object.assign({ connecte: true, verifie: true, email: cu.email }, ident, moi));
        }
        /* même chose pour une séance collective (lien d'inscription) : ses fiches chez l'enseignant, pour préremplir, si l'adresse est prouvée */
        if (p === '/api/public/resa/moi-collectif' && req.method === 'GET') {
          const cu = await currentUser(req);
          if (!cu || cu.guest || !cu.email) return json(res, 200, { connecte: false });
          const ident = await compteAffiche(cu);
          if (!(await AccesResa.adresseVerifiee(store, cu))) return json(res, 200, Object.assign({ connecte: true, verifie: false, email: cu.email }, ident));
          const moi = await reservation.pubMoiNv(q('c'), q('p'), q('t'), cu.email);
          return json(res, 200, Object.assign({ connecte: true, verifie: true, email: cu.email }, ident, moi));
        }
        /* sa propre photo de profil (compte /RAM), pour l'en-tête des pages publiques : jamais celle d'un autre */
        if (p === '/api/public/resa/avatar' && req.method === 'GET') {
          const cu = await currentUser(req), id = cu && !cu.guest ? await store.getIdentity(cu.id).catch(() => null) : null;
          const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec((id && id.avatar) || '');
          if (!m) { res.writeHead(404); return res.end(); }
          res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=60' });
          return res.end(Buffer.from(m[2], 'base64'));
        }
        /* la photo d'un inscrit qui a accepté d'être montré (identifiant opaque, propre à la séance) */
        if (p === '/api/public/resa/avatar-nv' && req.method === 'GET') {
          const ph = await reservation.pubNvAvatar(q('c'), q('p'), q('t'), q('i'));
          if (!ph) { res.writeHead(404); return res.end(); }
          res.writeHead(200, { 'Content-Type': ph.mime, 'Cache-Control': 'public, max-age=300' });
          return res.end(ph.buf);
        }
        /* lien de confirmation de l'adresse du compte connecté (usage unique, 1 h, sans changer le mot de passe) : part à l'adresse du compte */
        if (p === '/api/public/resa/confirmation' && req.method === 'POST') {
          const cu = await currentUser(req);
          if (!cu || cu.guest || !cu.email) return json(res, 401, { error: 'Connecte-toi d’abord.' });
          if (Auth.tooManyAttempts('resa-conf|' + clientIp(req)) || Auth.tooManyAttempts('resa-conf|' + cu.id)) return json(res, 429, { error: 'Trop de demandes : réessaie dans 15 minutes.' });
          if (!Mail.enabled()) return json(res, 503, { error: 'L’envoi d’e-mails n’est pas encore activé : contacte ton enseignant.' });
          const b = await readBody(req);
          AccesResa.demanderConfirmation({ store, reservation: resaDe(b), Auth, Mail, base: appUrl(req), user: cu, c: String(b.c || ''), k: String(b.k || ''), retour: b.chemin }).catch(e => console.error('Confirmation d’adresse : ' + e.message));
          return json(res, 200, { ok: true });
        }
        /* ouverture du lien de confirmation : l'adresse n'est confirmée que par le détenteur du compte (session ouverte ou mot de passe actuel)
           ou par quelqu'un qui choisit un nouveau mot de passe (les sessions antérieures tombent) */
        if (p === '/api/public/resa/confirmer' && req.method === 'POST') {
          if (Auth.tooManyAttempts('resa-confirmer|' + clientIp(req))) return json(res, 429, { error: 'Trop de tentatives : réessaie dans 15 minutes.' });
          const b = await readBody(req);
          try {
            const r = await AccesResa.confirmer({ store, Auth, token: String(b.t || ''), password: b.password ? String(b.password) : '', nouveau: b.nouveau ? String(b.nouveau) : '', sessionUser: await currentUser(req) });
            if (r.besoin) return json(res, 200, { besoin: true, faux: r.faux });
            userCache.delete(r.user.id);
            return json(res, 200, { ok: true }, r.nouvelleSession ? { 'Set-Cookie': Auth.sessionCookie(req, Auth.makeToken(r.user.id, 0, r.user.pass_hash)) } : undefined);
          } catch (e) { return json(res, 400, { error: e.message }); }
        }
        if (p === '/api/public/resa/reserver' && req.method === 'POST') {
          if (Auth.tooManyAttempts('resa-pub|' + clientIp(req))) return json(res, 429, { error: 'Trop de demandes : réessaie dans 15 minutes.' });
          const b = await readBody(req), cu = await currentUser(req);
          // adresse vérifiée : celle du compte connecté seulement si elle est PROUVÉE par un lien reçu dans sa boîte, jamais celle du formulaire
          if (cu && !cu.guest && cu.email && (await AccesResa.adresseVerifiee(store, cu))) b.verifie = String(cu.email).toLowerCase(); else delete b.verifie;
          const r =await reservation.pubReserver(String(b.c || ''), String(b.k || ''), b), lien = appUrl(req) + r.annuler;
          const jour = new Date(r.d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), lieu = 'En salle';
          taches.enqueue('mail', Object.assign({ to: r.mail }, Mail.resaMail({ first: r.prenom, nom: r.nom, jour, heure: r.h, duree: r.dur, lieu, coach: r.coach, prix: r.prix, couvert: r.couvert, lien, page: appUrl(req) + '/r/' + encodeURIComponent(String(b.c || '')) + '/' + encodeURIComponent(String(b.k || '')),
            cal: { titre: `${r.nom} avec ${r.coach}`, d: r.d, h: r.h, dur: r.dur, lieu, details: 'Annuler ce cours : ' + lien, uid: 'resa-' + r.id } })));
          ResaMails.reservation({ clubId: String(b.c || ''), key: String(b.k || ''), r, eleve: [r.prenom, String(b.nom || '').trim().slice(0, 40)].filter(Boolean).join(' '), tel: String(b.tel || '').trim().slice(0, 30), lieu, lienPlanning: coachUrl(req) });
          return json(res, 200, { id: r.id, d: r.d, h: r.h, dur: r.dur, nom: r.nom, mail: r.mail, coach: r.coach, couvert: r.couvert, prix: r.prix, annuler: r.annuler });
        }
        /* plusieurs séances d'une même formule (pack, stage intensif, abonnement) ; un créneau pris entre-temps est renvoyé dans « pris » */
        if (p === '/api/public/resa/reserver-plusieurs' && req.method === 'POST') {
          if (Auth.tooManyAttempts('resa-pub|' + clientIp(req))) return json(res, 429, { error: 'Trop de demandes : réessaie dans 15 minutes.' });
          const b = await readBody(req), cu = await currentUser(req);
          if (cu && !cu.guest && cu.email && (await AccesResa.adresseVerifiee(store, cu))) b.verifie = String(cu.email).toLowerCase(); else delete b.verifie;
          let r;
          try { r = await reservation.pubReserverPlusieurs(String(b.c || ''), String(b.k || ''), b); }
          catch (e) { if (e instanceof reservation.Refus) return json(res, 400, { error: e.message, ...(e.pris ? { pris: e.pris } : {}) }); throw e; }
          const lieu = 'En salle', page = appUrl(req) + '/r/' + encodeURIComponent(String(b.c || '')) + '/' + encodeURIComponent(String(b.k || ''));
          // un e-mail par séance (chacune avec son lien d'annulation et son entrée d'agenda), et l'avis à l'enseignant pour chacune
          r.cours.forEach(x => {
            const lien = appUrl(req) + x.annuler, jour = new Date(x.d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
            taches.enqueue('mail', Object.assign({ to: r.mail }, Mail.resaMail({ first: r.prenom, nom: r.nom, jour, heure: x.h, duree: r.dur, lieu, coach: r.coach, prix: r.prix, couvert: r.couvert, lien, page,
              cal: { titre: `${r.nom} avec ${r.coach}`, d: x.d, h: x.h, dur: r.dur, lieu, details: 'Annuler ce cours : ' + lien, uid: 'resa-' + x.id } })));
            ResaMails.reservation({ clubId: String(b.c || ''), key: String(b.k || ''), r: Object.assign({}, r, { id: x.id, d: x.d, h: x.h }), eleve: [r.prenom, String(b.nom || '').trim().slice(0, 40)].filter(Boolean).join(' '), tel: String(b.tel || '').trim().slice(0, 30), lieu, lienPlanning: coachUrl(req) });
          });
          return json(res, 200, { cours: r.cours, nom: r.nom, dur: r.dur, duree: r.duree, mail: r.mail, coach: r.coach, couvert: r.couvert, prix: r.prix });
        }
        /* inscription sans compte à une séance collective ou une partie dirigée, par son lien (jeton propre à la publication) */
        if (p === '/api/public/resa/collectif' && req.method === 'GET') return json(res, 200, await reservation.pubNv(q('c'), q('p'), q('t')));
        if (p === '/api/public/resa/inscrire' && req.method === 'POST') {
          if (Auth.tooManyAttempts('resa-pub|' + clientIp(req))) return json(res, 429, { error: 'Trop de demandes : réessaie dans 15 minutes.' });
          const b = await readBody(req), cu = await currentUser(req);
          // même règle de preuve que la réservation : la fiche d'un compte n'est utilisée que si son adresse est PROUVÉE
          if (cu && !cu.guest && cu.email && (await AccesResa.adresseVerifiee(store, cu))) b.verifie = String(cu.email).toLowerCase(); else delete b.verifie;
          const r = await reservation.pubNvInscrire(String(b.c || ''), String(b.p || ''), String(b.t || ''), b);
          taches.enqueue('mail', Object.assign({ to: r.mail }, Mail.inscriptionMail({ first: r.prenom, titre: r.titre, coach: r.coach, jour: new Date(r.d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), heure: r.h, duree: r.dur, statut: r.statut, lien: appUrl(req) + r.annuler,
            cal: { titre: `${r.titre} avec ${r.coach}`, d: r.d, h: r.h, dur: r.dur, details: 'Me désinscrire : ' + appUrl(req) + r.annuler, uid: 'nv-' + String(b.p || '') + '-' + r.d } })));
          ResaMails.inscription({ clubId: String(b.c || ''), postId: String(b.p || ''), r, eleve: [r.prenom, String(b.nom || '').trim().slice(0, 40)].filter(Boolean).join(' '), tel: String(b.tel || '').trim().slice(0, 30), lienCoach: coachUrl(req) });
          return json(res, 200, { statut: r.statut, d: r.d, h: r.h, titre: r.titre, coach: r.coach, mail: r.mail, annuler: r.annuler });
        }
        if (p === '/api/public/resa/desinscrire' && req.method === 'POST') {
          const b = await readBody(req), c = String(b.c || ''), pid = String(b.p || ''), k = String(b.k || ''), d = String(b.d || '');
          const avant = await ResaMails.avantDesinscription(c, pid, k, d).catch(() => null);   // le lien n'est vérifié que par pubNvDesinscrire ci-dessous
          const r = await reservation.pubNvDesinscrire(c, pid, k, d, String(b.t || ''));
          if (!r.deja) ResaMails.desinscription(avant, { lienCoach: coachUrl(req) });
          return json(res, 200, r);
        }
        /* /reservation/<nom>[/<club>] : de quel enseignant et de quel club s'agit-il ? Un ancien nom renvoie le nouveau ; une page fermée reste fermée */
        if (p === '/api/public/resa/nom' && req.method === 'GET') {
          if (limite('resa-nom|' + clientIp(req), 60, 60000)) return json(res, 429, { error: 'Trop de demandes : réessaie dans une minute.' });
          const club = q('club'), r = await NomsResa.resoudre(q('n'));
          if (!r) return json(res, 404, { error: 'Cette page de réservation n’existe pas.' });
          if (r.nom !== r.courant) return json(res, 200, { redirect: '/reservation/' + r.courant + (club ? '/' + encodeURIComponent(club) : '') });
          const o = await Formules.get(store, r.u), slug = x => NomsResa.slugify(x.name) || x.id;
          const rows = o.page ? (await ram.myClubs(r.u)).filter(x => (x.role === 'coach' || x.role === 'bureau') && x.id === o.page) : [];
          const cands = club ? rows.filter(x => x.id === club || slug(x) === NomsResa.slugify(club)) : rows;
          if (!cands.length) return json(res, 200, { ferme: true });
          if (cands.length > 1) return json(res, 200, { clubs: cands.map(x => ({ slug: slug(x), nom: x.name })) });
          return json(res, 200, { c: cands[0].id, k: cands[0].key });
        }
        if (p === '/api/public/resa/photo' && req.method === 'GET') {   // la photo de profil de l'enseignant (compte /RAM), si sa page est ouverte
          const ph = await reservation.pubPhoto(q('c'), q('k'));
          if (!ph) { res.writeHead(404); return res.end(); }
          res.writeHead(200, { 'Content-Type': ph.mime, 'Cache-Control': 'public, max-age=300' });
          return res.end(ph.buf);
        }
        if (p === '/api/public/resa/annuler' && req.method === 'POST') {
          const b = await readBody(req), avant = await ResaMails.avantAnnulation(String(b.c || ''), String(b.id || '')).catch(() => null);   // le lien n'est vérifié que par pubAnnuler ci-dessous
          const r = await reservation.pubAnnuler(String(b.c || ''), String(b.id || ''), String(b.t || ''));
          if (!r.deja) ResaMails.annulation(avant, coachUrl(req));
          return json(res, 200, r);
        }
      } catch (e) { return refus(e); }
      return json(res, 404, { error: 'Introuvable' });
    }
    /* ---------- /Dojo : relier ses outils de réservation ---------- */
    if (p === '/api/coach/agenda-lien' && req.method === 'GET') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      return json(res, 200, { lien: appUrl(req) + Agenda.lienIcs(u.id) });
    }
    /* ses agendas reliés : une adresse à essayer avant de la garder, ou l'état de celles qu'il a */
    if (p === '/api/coach/agenda-verifier') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'POST') {
        const url = Agenda.okIcal((await readBody(req)).url);
        return json(res, 200, url ? await agendaLu.verifier(url) : { ok: false, raison: 'hote' });
      }
      if (req.method === 'GET') {
        const urls = (await Formules.get(store, u.id)).icals || [], agendas = await Promise.all(urls.map(x => agendaLu.verifier(x)));
        agendaAlerte.noter(u.id, urls, agendas, false).catch(() => {});   // un agenda de nouveau lisible quitte la cloche
        return json(res, 200, { agendas });
      }
      return json(res, 405, { error: 'Méthode non permise' });
    }
    // /Pista : ses tournois et animations dans un agenda Google à part (pas celui de /Dojo)
    if (p === '/api/pista/google-agenda') {
      const u = await currentUser(req);
      // un visiteur (démo) : la carte du Profil se masque, sans erreur dans la console
      if ((!u || u.guest) && req.method === 'GET') return json(res, 200, { dispo: false, invite: true });
      if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'GET') return json(res, 200, await googleAgenda.pista.etat(u.id));
      if (req.method === 'DELETE') return json(res, 200, await googleAgenda.pista.delier(u.id));
      if (req.method === 'POST') {
        try { return json(res, 200, await googleAgenda.pista.relier(u.id, (await readBody(req)).cal)); }
        catch (e) { return json(res, 400, { error: e.message }); }
      }
      return json(res, 405, { error: 'Méthode non permise' });
    }
    if (p === '/api/coach/google-agenda') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'GET') return json(res, 200, await googleAgenda.etat(u.id));
      if (req.method === 'DELETE') return json(res, 200, await googleAgenda.delier(u.id));
      if (req.method === 'PATCH') {
        try { return json(res, 200, await googleAgenda.calendly(u.id, !!(await readBody(req)).calendly)); }
        catch (e) { return json(res, 400, { error: e.message }); }
      }
      if (req.method === 'POST') {
        try { return json(res, 200, await googleAgenda.relier(u.id, (await readBody(req)).cal)); }
        catch (e) { return json(res, 400, { error: e.message }); }
      }
    }
    if (p === '/api/coach/calendly' && req.method === 'POST') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const token = String((await readBody(req)).token || '').trim();
      if (!token) return json(res, 400, { error: 'Colle ton jeton personnel Calendly.' });
      // le jeton ne sert qu'à cet appel : il n'est ni gardé ni écrit au journal
      try {
        const r = await Calendly.subscribe(token, (process.env.APP_URL || appUrl(req)) + '/api/calendly/webhook');
        if (r.email) { const h = (await store.getSetting('calendly-hotes').catch(() => null)) || {}; h[r.email] = u.id; await store.saveSetting('calendly-hotes', h); }
        return json(res, 200, { ok: true, email: r.email });
      } catch (e) { return json(res, 400, { error: 'Calendly refuse ce jeton.' }); }
    }
    /* ---------- /RAM Réservation : réserver un cours depuis /Buvette (lib/reservation.js) ---------- */
    if (p.startsWith('/api/reservation/')) {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      const q = k => url.searchParams.get(k) || '', refus = e => { if (e instanceof reservation.Refus) return json(res, 400, { error: e.message }); throw e; };
      try {
        if (p === '/api/reservation/creneaux' && req.method === 'GET') return json(res, 200, await reservation.creneaux(u.id, q('c'), q('k'), q('de'), q('n')));
        if (p === '/api/reservation/enseignants' && req.method === 'GET') return json(res, 200, { enseignants: await reservation.enseignants(u.id, q('c')) });
        if (p === '/api/reservation/mes' && req.method === 'GET') return json(res, 200, { cours: await reservation.mes(u.id, q('c')) });
        if (p === '/api/reservation/reserver' && req.method === 'POST') { const b = await readBody(req); return json(res, 200, await reservation.reserver(u.id, String(b.c || ''), String(b.k || ''), b)); }
        /* un pack, un abonnement ou les séances d'une formule en cours : plusieurs dates d'un coup */
        if (p === '/api/reservation/reserver-plusieurs' && req.method === 'POST') {
          const b = await readBody(req);
          try { return json(res, 200, await reservation.reserverPlusieurs(u.id, String(b.c || ''), String(b.k || ''), b)); }
          catch (e) { if (e instanceof reservation.Refus) return json(res, 400, Object.assign({ error: e.message }, e.pris ? { pris: e.pris } : {})); throw e; }
        }
        if (p === '/api/reservation/demander' && req.method === 'POST') { const b = await readBody(req); return json(res, 200, await reservation.demander(u.id, String(b.c || ''), String(b.k || ''), b)); }
        if (p === '/api/reservation/annuler' && req.method === 'POST') { const b = await readBody(req); return json(res, 200, await reservation.annuler(u.id, String(b.c || ''), String(b.id || ''))); }
        if (p === '/api/reservation/attendre' && req.method === 'POST') { const b = await readBody(req); return json(res, 200, await reservation.attendre(u.id, String(b.c || ''), String(b.k || ''), b)); }
      } catch (e) { return refus(e); }
      return json(res, 404, { error: 'Introuvable' });
    }
    /* ---------- /Dojo : échelles de niveaux de l'enseignant (sur son compte, pour tous ses clubs) ---------- */
    if (p === '/api/coach/echelles') {
      const u = await currentUser(req); if (!u || u.guest) return json(res, 401, { error: 'Connexion requise' });
      if (req.method === 'POST') return json(res, 200, { echelles: await Echelles.save(store, u.id, (await readBody(req)).echelles) });
      return json(res, 200, { echelles: await Echelles.get(store, u.id) });
    }

    /* ---------- API modèles du compte ---------- */
    if (p === '/api/templates') {
      const u = await currentUser(req); if (!u) return json(res, 401, { error: 'Connexion requise' });
      let mine = await store.getTemplates(u.id);
      if (req.method === 'POST') {
        const b = await readBody(req);
        const room = b.tid && await getRoom(b.tid);
        if (!room || !peutGerer(u, room.row)) return json(res, 404, { error: 'Tournoi introuvable' });
        mine.push(Engine.templateFromState(room.row.state, b.name, b.desc));
        await store.saveTemplates(u.id, mine);
      }
      if (req.method === 'DELETE') { mine = mine.filter(t => t.id !== url.searchParams.get('id')); await store.saveTemplates(u.id, mine); }
      return json(res, 200, { presets: Engine.PRESETS, mine });
    }

    /* ---------- API d'un tournoi ---------- */
    m = p.match(/^\/api\/t\/([\w-]+)\/(events|action|undo|export|info|stats|mois|membres|adjoints|tels)$/);
    if (m) {
      const room = await getRoom(m[1]);
      if (!room) return json(res, 404, { error: 'Tournoi introuvable' });
      const level = await access(req, url, room);
      if (level === 'blocked') return json(res, 429, { error: 'Trop de codes incorrects : réessayez dans 15 minutes.' });
      if (!level) return json(res, 401, { error: 'Accès refusé : connexion, clé de diffusion ou code PIN requis.' });
      const what = m[2];
      // écran TV : statistiques générales du compte organisateur (pas seulement ce tournoi), gardées 1 min
      // écran TV « Tournois du mois » : les tournois de l'organisateur qui ont lieu ce mois-ci (ni tournoi d'exemple, ni démo)
      if (what === 'mois') {
        const ym = new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }).slice(0, 7);
        const own = await store.listTournaments(room.row.owner).catch(() => []);
        const list = own.filter(t => !Access.isExample(t) && !t.demo && t.dateStart && (String(t.dateStart).slice(0, 7) === ym || (t.dateEnd && String(t.dateStart).slice(0, 7) < ym && String(t.dateEnd).slice(0, 7) >= ym)))
          .sort((a, b) => String(a.dateStart).localeCompare(String(b.dateStart)) || String(a.startTime || '').localeCompare(String(b.startTime || '')))
          .slice(0, 24)
          .map(t => ({ id: t.id, ici: t.id === room.row.id, name: t.name || 'Tournoi', type: t.type || 'tournoi', category: t.category || '', gender: t.gender || '', club: t.club || '',
            dateStart: t.dateStart, dateEnd: t.dateEnd || '', startTime: t.startTime || '', pairs: t.pairs || 0, players: t.players || 0, maxPairs: t.maxPairs || null,
            etat: t.closed ? 'Terminé' : t.drawn ? 'En cours' : 'Inscriptions' }));
        return json(res, 200, { mois: ym, list });
      }
      if (what === 'stats') {
        const c = statsCache.get(room.row.owner);
        if (c && Date.now() - c.at < 60000) return json(res, 200, c.data);
        const data = await accountStats(room.row.owner);
        statsCache.set(room.row.owner, { at: Date.now(), data });
        return json(res, 200, data);
      }

      if (what === 'events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write(stateMsg(room));
        const c = { res, level, diff: url.searchParams.get('diff') === '1' };
        room.clients.add(c);
        const ka = setInterval(() => res.write(': ping\n\n'), 20000);
        req.on('close', () => { clearInterval(ka); room.clients.delete(c); room.seen = Date.now(); });
        return;
      }
      // téléphones des participants : juge-arbitre (et adjoints) seulement
      if (what === 'tels') return level === 'owner' ? json(res, 200, { tel: (room.row.state.prive || {}).tel || {}, mail: (room.row.state.prive || {}).mail || {} }) : json(res, 403, { error: 'Réservé au juge-arbitre' });
      // tournoi interne : les adhérents du club, pour choisir les participants (juge-arbitre)
      if (what === 'membres') {
        if (level !== 'owner') return json(res, 403, { error: 'Réservé au juge-arbitre' });
        return json(res, 200, await jaClub.membres(room.row.state));
      }
      // juges-arbitres adjoints : la liste (propriétaire et adjoints), l'ajout et le retrait (propriétaire seul)
      if (what === 'adjoints') {
        const me = await currentUser(req), proprio = !!me && me.id === room.row.owner;
        if (level !== 'owner') return json(res, 403, { error: 'Réservé au juge-arbitre' });
        if (req.method === 'POST') {
          if (!proprio) return json(res, 403, { error: 'Seul le juge-arbitre principal choisit ses adjoints.' });
          const b = await readBody(req), e = String(b.email || '').trim().toLowerCase(), l = Array.isArray(room.row.adjoints) ? room.row.adjoints.slice() : [];
          if (b.remove) room.row.adjoints = l.filter(x => x !== e);
          else {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return json(res, 400, { error: 'Adresse e-mail invalide.' });
            if (e === String(me.email || '').toLowerCase()) return json(res, 400, { error: 'C’est déjà votre tournoi.' });
            if (l.length >= 5) return json(res, 400, { error: '5 adjoints au plus.' });
            if (!l.includes(e)) {
              room.row.adjoints = l.concat(e);
              const t = (room.row.state.tournament || {}).name || 'tournoi', nomMoi = [me.first, me.last].filter(Boolean).join(' ') || me.name || me.email, link = appUrl(req) + '/t/' + room.row.id;
              if (Mail.enabled()) Mail.send(Object.assign({ to: e }, Mail.adjointMail({ by: nomMoi, tournoi: t, link }))).catch(er => console.error('E-mail adjoint :', er.message));
              const cible = await store.getUserByEmail(e).catch(() => null);
              if (cible) taches.enqueue('push', { uids: [cible.id], msg: { title: '/Pista', body: `${nomMoi} vous a ajouté comme juge-arbitre adjoint : ${t}`, url: '/t/' + room.row.id, tag: 'adjoint-' + room.row.id, app: 'ja' } });
            }
          }
          room.row.updated_at = Date.now();
          await store.saveTournament(room.row);
        }
        return json(res, 200, { proprio, adjoints: room.row.adjoints || [] });
      }
      if (what === 'info') {
        const me = await currentUser(req);
        return json(res, 200, { level, proprio: !!me && me.id === room.row.owner, adjoint: estAdjoint(me, room.row), pin: level === 'owner' ? room.row.pin : null, key: level === 'owner' ? room.row.key : null,
          origin: origin(req), lan: ONLINE ? [] : lanAddresses(), port: PORT, online: ONLINE });
      }
      if (what === 'export') {
        if (level !== 'owner') return json(res, 403, { error: 'Réservé au juge-arbitre' });
        const name = (room.row.state.tournament.name || 'tournoi').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
        res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="${name}.padelja.json"` });
        return res.end(JSON.stringify(room.row.state, null, 1));
      }
      if (what === 'undo' && req.method === 'POST') {
        if (level !== 'owner') return json(res, 403, { error: 'Réservé au juge-arbitre' });
        if (room.row.state.tournament.closed) return json(res, 403, { error: 'Tournoi clôturé : rouvrez-le pour le modifier.' });
        const acc = await accessOfOwner(room.row.owner);
        if (!acc.canEdit) return json(res, 402, { error: Access.message(acc) });
        // « Annuler » d'un bandeau (5 s) : il donne l'état qu'il veut défaire ; si une autre action est passée entre-temps,
        // on ne défait pas la mauvaise (lot V4, 15/12/2026). Le bouton « Annuler la dernière action » n'envoie rien.
        const voulu = +((await readBody(req).catch(() => ({}))) || {}).rev || 0;
        if (voulu && voulu !== room.rev) return json(res, 409, { error: 'Une autre action a eu lieu entre-temps : utilisez « Annuler la dernière action ».' });
        if (room.history.length) { room.row.state = JSON.parse(room.history.pop()); room.rev++; saveRoom(room); broadcast(room); }
        return json(res, 200, { ok: true });
      }
      if (what === 'action' && req.method === 'POST') {
        const action = restoreImages(await readBody(req));
        if (level === 'view' && !VIEW_ACTIONS.has(action.type)) return json(res, 403, { error: 'Action non autorisée depuis cet écran.' });
        // accès terminé : le tournoi reste visible mais n'est plus modifiable
        if (!Access.READONLY_OK.has(action.type)) {
          const acc = await accessOfOwner(room.row.owner);
          if (!acc.canEdit) return json(res, 402, { error: Access.message(acc) || 'Lecture seule.' });
        }
        if (level === 'score' && !SCORE_ACTIONS.has(action.type)) return json(res, 403, { error: 'Action non autorisée depuis la télécommande.' });
        if (action.type === 'noop') return json(res, 200, { ok: true, rev: room.rev });
        // action déjà reçue (réponse perdue, puis renvoi par la file hors ligne) : jamais appliquée deux fois
        const cid = typeof action.cid === 'string' ? action.cid.slice(0, 24) : '';
        room.cids = room.cids || new Set();
        if (cid && room.cids.has(cid)) return json(res, 200, { ok: true, rev: room.rev });
        const before = JSON.stringify(room.row.state);
        const draft = JSON.parse(before);
        try { reducerOf(draft).reduce(draft, action); } catch (e) { return json(res, 400, { error: e.message }); }
        room.cid = cid;
        if (cid) { room.cids.add(cid); if (room.cids.size > 300) room.cids.delete(room.cids.values().next().value); }
        if (!/^match\/(point|undoPoint|game|ungame)$/.test(action.type)) { room.history.push(before); if (room.history.length > 60) room.history.shift(); }
        room.row.state = draft; room.rev++; saveRoom(room); broadcast(room);
        // terrains renommés / ajoutés / supprimés : mémorisés aussitôt dans les réglages du compte
        if (/^court\//.test(action.type)) rememberCourts(room).catch(e => console.error('terrains non mémorisés', e.message));
        return json(res, 200, { ok: true, rev: room.rev });
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Page introuvable');
  } catch (e) {
    console.error(e);
    // le détail reste dans le journal du serveur : jamais renvoyé à l'appareil (messages de la base…)
    if (!res.headersSent) json(res, 500, { error: 'Erreur serveur : réessayez dans un instant.' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  ==============================================');
  console.log('   /Pista — serveur démarré');
  console.log('  ==============================================');
  console.log(`   Stockage : ${ONLINE ? 'Supabase (en ligne)' : 'fichiers locaux (dossier data)'}`);
  console.log(`   Ouvrir   : http://localhost:${PORT}/`);
  if (!ONLINE) lanAddresses().forEach(ip => console.log(`   Réseau   : http://${ip}:${PORT}/`));
  console.log('\n   Laissez cette fenêtre ouverte pendant le tournoi.\n');
  taches.start();
  // compression définitive des fichiers : en arrière-plan, un à la fois, bien après le démarrage et le contrôle de santé (Render, ou PRECHAUFFER=1)
  if (process.env.RENDER || process.env.PRECHAUFFER === '1') setTimeout(preparerCompression, 2000).unref();
  Backup.schedule(store, msg => console.log('  ' + msg));
  Retention.schedule(store, msg => console.log('  ' + msg));
  Mail.keepAlive(msg => console.log('  ' + msg));
  // remise à plat de tous les comptes et de tous les clubs : au plus une fois par semaine, jamais à chaque redémarrage
  // (chaque changement est déjà suivi en continu : adhésions, progression, groupes, fiches)
  setTimeout(() => weeklyReconcile().catch(e => console.error('  Remise à plat :', e.message)), 60000).unref();
  const rec = setInterval(() => weeklyReconcile().catch(e => console.error('  Remise à plat :', e.message)), 6 * 3600e3); rec.unref();
  // une personne = une fiche : fusions sûres des doublons après la remise à plat, puis toutes les 6 h (et à chaque clôture)
  setTimeout(fusionsAuto, +process.env.FUSIONS_DELAI_MS || 75000).unref();
  const fus = setInterval(fusionsAuto, 6 * 3600e3); fus.unref();
  // publications /Buvette des tournois récents réécrites d'après /Pista (une publication effacée ou ancienne se refait)
  setTimeout(() => jaClub.rattraper(() => store.listAllTournaments(), msg => console.error('  ' + msg)).then(n => n && console.log('  /Buvette : ' + n + ' tournoi(s) relu(s)')).catch(e => console.error('  Rattrapage /Buvette :', e.message)), +process.env.RATTRAPAGE_DELAI_MS || 100000).unref();
  setTimeout(() => googleAgenda.tous().catch(e => console.error('  Google Agenda :', e.message)), 90000).unref();
  const gag = setInterval(() => googleAgenda.tous().catch(e => console.error('  Google Agenda :', e.message)), 6 * 3600e3); gag.unref();
  // agendas reliés de chaque enseignant relus toutes les 2 h : alerte s'ils restent illisibles
  setTimeout(() => agendaAlerte.tous().catch(e => console.error('  Agendas reliés :', e.message)), 120000).unref();
  const aga = setInterval(() => agendaAlerte.tous().catch(e => console.error('  Agendas reliés :', e.message)), 2 * 3600e3); aga.unref();
  adhesions.watch(msg => console.error('  ' + msg));
  if (ONLINE && process.env.CALENDLY_TOKEN) Calendly.subscribe(process.env.CALENDLY_TOKEN, (process.env.APP_URL || Noms.urlApp('ja', nomsOfficiels())) + '/api/calendly/webhook')
    .then(r => console.log('  Calendly : webhook ' + (r.deja ? 'déjà inscrit' : 'inscrit'))).catch(e => console.error('  Calendly :', e.message));
  progression.watch(msg => console.error('  ' + msg));   // et sa progression (trophées, points)
  groupes.watch(msg => console.error('  ' + msg));
  fiches.watch(msg => console.error('  ' + msg));
  watchClubIdentity();   // logo, adresse, terrains du club        // et ses groupes   // chaque changement d'un espace /Buvette met à jour ses adhésions
  // images encore intégrées aux données des clubs : rangées en fichiers, une seule fois (version notée dans les réglages du serveur)
  setTimeout(async () => {
    try {
      if (((await store.getSetting('medias')) || {}).v >= 1) return;
      await medias.migrate(ram, require('./lib/ramclub.js').COLLS, msg => console.log('  ' + msg));
      await store.saveSetting('medias', { v: 1, at: Date.now() });
    } catch (e) { console.error('  Images :', e.message); }
  }, 15000).unref();
  // /Dojo : les vraies tables donnent-elles le même planning que les éléments des clubs ? (résultat : server_settings, « coach-verif »)
  setTimeout(() => coachTables.verify(new Date().toISOString().slice(0, 10), msg => console.log('  ' + msg)).catch(e => console.error('  Coach, comparaison :', e.message)), 30000).unref();
  // autres migrations des données (lib/migrations.js), une seule fois chacune
  setTimeout(() => Migrations.run(store, [
    ['cours-hors-des-groupes', () => Migrations.coursHorsDesGroupes(ram, msg => console.log('  ' + msg))],
    ['cycles-individuels-sans-groupe', () => Migrations.cyclesIndividuelsSansGroupe(ram, msg => console.log('  ' + msg))]
  ], msg => console.error('  ' + msg)).catch(e => console.error('  Migrations :', e.message)), 20000).unref();
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.log(`\n  Le port ${PORT} est déjà utilisé : /Pista est sans doute déjà lancé.\n`);
  else console.error(e);
});
// sauvegarde propre à l'arrêt
['SIGINT', 'SIGTERM'].forEach(sig => process.on(sig, async () => {
  for (const r of rooms.values()) { clearTimeout(r.timer); r.row.updated_at = Date.now(); try { await store.saveTournament(r.row); } catch (e) {} }
  process.exit(0);
}));
// une promesse rejetée sans traitement : écrite dans les journaux avec sa pile, le serveur reste en ligne
process.on('unhandledRejection', e => console.error('Erreur non rattrapée :', (e && e.stack) || e));
