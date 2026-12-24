/* =========================================================================
   Bascule vers les applis réécrites (22/12/2026) : les adresses habituelles de /Pista et de /Dojo ouvrent les nouvelles ; /Buvette depuis le 24/12.
   Retour possible, sans toucher aux données (les deux versions lisent la même base) :
   - tout le monde : variable d'environnement ANCIENNES_APPLIS=1 (Render), puis redémarrage ;
   - un seul appareil : /ancienne (24 h, puis la nouvelle revient seule), /nouvelle pour y revenir tout de suite.
   À retirer avec les anciennes pages, une fois les nouvelles éprouvées.
   ========================================================================= */
'use strict';
const NOM = 'ram_ancien';
const PAGES = { '/dashboard': '', '/app': 'tournois', '/championnats': 'championnats', '/calendrier': 'calendrier', '/joueurs': 'joueurs', '/statistiques': 'statistiques', '/profil': 'reglages' };

const anciennes = (req, env = process.env) => env.ANCIENNES_APPLIS === '1' || /(?:^|;\s*)ram_ancien=1(?:;|$)/.test(String((req && req.headers && req.headers.cookie) || ''));
const cookie = (req, on) => `${NOM}=${on ? 1 : ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${on ? 86400 : 0}${String(req.headers['x-forwarded-proto'] || '').startsWith('https') ? '; Secure' : ''}`;
/* page de compte de l'ancienne /Pista → l'écran de la nouvelle ('' : pas concernée) */
const versPista = p => (Object.prototype.hasOwnProperty.call(PAGES, p) ? '/club/pista.html' + (PAGES[p] ? '#/' + PAGES[p] : '') : '');
const versTournoi = id => '/club/pista.html#/tournoi/' + encodeURIComponent(id);
/* /ancienne et /nouvelle : { on, dojo } — dojo sous /coach/ et /club/, sinon l'appli du domaine */
const choix = p => { const m = /^(\/coach|\/club)?\/(ancienne|nouvelle)$/.exec(p); return m && { on: m[2] === 'ancienne', dojo: !!m[1] }; };

module.exports = { anciennes, cookie, versPista, versTournoi, choix };
