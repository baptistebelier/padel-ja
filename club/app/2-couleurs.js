/* /Buvette — app/2-couleurs.js : Couleurs du club (lisibilité, contraste) et notifications.
   Morceau de l'ancien app.js : les fichiers app/*.js se chargent dans l'ordre de leur numéro (voir index.html). */
/* Couleurs : le club choisit une seule couleur ; l'appli l'ajuste pour qu'elle reste lisible sur le fond et choisit le texte noir ou blanc au meilleur contraste. Le rouge d'alerte et le bleu padel sont fixes. */
function lum(hex) {
  const n = parseInt(hex.slice(1), 16),
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const onColor = hex => (contrast(hex, '#0B0B0B') >= contrast(hex, '#FFFFFF') ? '#0B0B0B' : '#FFFFFF');
function mix(hex, to, t) {
  const a = parseInt(hex.slice(1), 16),
    b = parseInt(to.slice(1), 16);
  return (
    '#' +
    [16, 8, 0]
      .map(s =>
        Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}
function derive(acc, bg) {
  let c = acc,
    t = 0;
  const to = lum(bg) < 0.2 ? '#FFFFFF' : '#000000';
  while (contrast(c, bg) < 4.5 && t < 1) {
    t = Math.min(1, t + 0.05);
    c = mix(acc, to, t);
  }
  return { col: c, adj: c.toLowerCase() !== acc.toLowerCase() };
}
/* Base neutre (maquette Figma « /Buvette v2 », choix de Baptiste) : crème le jour, anthracite gris-bleu la nuit,
   légèrement teintée par la couleur principale du club (TEINTE : part de la couleur du club, [jour, nuit]) */
/* fonds (demande de Baptiste) : blanc ou gris clair le jour, gris foncé la nuit, avec une légère teinte de la couleur du menu */
const BASE = {
  true: {
    bg: '#18181A',
    card: '#232326',
    card2: '#2C2C30',
    field: '#1E1E21',
    off: '#3A3A3F',
    line: '#3A3A3F',
    fg: '#F4F4F5',
    muted: '#C8C8CE'
  },
  false: {
    bg: '#F6F6F6',
    card: '#FFFFFF',
    card2: '#F0F0F0',
    field: '#F0F0F0',
    off: '#E2E2E2',
    line: '#E2E2E2',
    fg: '#16191E',
    muted: '#595D66'
  }
};
// part de la couleur du menu dans chaque fond : [jour, nuit] ; la nuit reste proche du gris (2,5 à 3,5 %)
const TEINTE = {
  bg: [0.04, 0.025],
  card: [0.015, 0.025],
  card2: [0.05, 0.03],
  field: [0.05, 0.025],
  off: [0.08, 0.035],
  line: [0.08, 0.035]
};
/* couleurs de base de /Buvette (logo validé le 22/11/2026) : bleu /RAM pour le menu et les fonds, bleu ciel pour l’accent */
const BUV_MAIN = '#2467D6',
  BUV_ACC = '#6FB7FF';
/* couleur principale et couleur d’accent d’un club : celles qu’il a réglées, sinon les bleus de /Buvette.
   Un ancien club sans couleur principale réglée garde sa « couleur du club » comme principale ; le citron d’origine compte comme non réglé. */
const clubCouleurs = c => {
  const vierge = !c.main && (!c.accent || c.accent.toUpperCase() === '#E0F50A');
  return vierge
    ? { main: BUV_MAIN, accent: BUV_ACC, bleu: true }
    : { main: c.main || c.accent, accent: c.accent || BUV_ACC };
};
/* bleus /Buvette de la maquette « Buvette · DA sport bleue » (Figma, collection Applis, mode Buvette, validée le 14/12/2026),
   pour un club sans couleur réglée : [nuit] → valeurs posées telles quelles sur <html> */
const BLEU = {
  false: {
    bg: '#E6EBF1',
    card: '#FFFFFF',
    card2: '#EEF2F7',
    field: '#FFFFFF',
    off: '#C7D1DD',
    line: '#C7D1DD',
    fg: '#0A1F44',
    muted: '#4D5E78',
    kick: '#1F5BC4',
    accent: '#1F5BC4',
    'accent-bg': '#2467D6',
    'on-accent-bg': '#FFFFFF',
    'on-accent': '#FFFFFF',
    accent2: '#0077B6',
    hero: '#0A1F44',
    'on-hero': '#FFFFFF',
    'hero-sh': '#6FB7FF',
    menu: '#0B2A5C',
    menu2: '#071C3F',
    'on-menu': '#A9C4EE',
    'menu-act': '#6FB7FF',
    'on-menu-act': '#06122A',
    ink: '#0B0B0B'
  },
  true: {
    bg: '#06122A',
    card: '#0E2350',
    card2: '#16306A',
    field: '#06122A',
    off: '#22407F',
    line: '#22407F',
    fg: '#EEF3FF',
    muted: '#A9B8D6',
    kick: '#6FB7FF',
    accent: '#6FB7FF',
    'accent-bg': '#6FB7FF',
    'on-accent-bg': '#06122A',
    'on-accent': '#06122A',
    accent2: '#5CD6F0',
    hero: '#020A1A',
    'on-hero': '#FFFFFF',
    'hero-sh': '#6FB7FF',
    menu: '#2467D6',
    menu2: '#1A4FA8',
    'on-menu': '#D7E3F6',
    'menu-act': '#06122A',
    'on-menu-act': '#6FB7FF',
    ink: '#000000'
  }
};
/* couleur du menu : la couleur principale du club si elle est assez foncée pour un texte blanc, sinon le bleu /Buvette */
const menuOf = main => (main && lum(main) < 0.2 ? main : BUV_MAIN);
const fondsTeintes = (menu, dk) =>
  Object.fromEntries(
    Object.entries(BASE[dk]).map(([k, v]) => [k, TEINTE[k] ? mix(v, menu, TEINTE[k][dk ? 1 : 0]) : v])
  );
/* héros et surtitres sans couleur de club réglée */
const HERO_BASE = { true: '#74102A', false: '#2A2F38' };
// rose /RAM (maquette Figma) pour le direct et le danger, texte foncé dessus ; vert pour le padel
const HOT = '#FF3D6B',
  PADEL = '#9BD43C';
/* logo entier du club qui ressort sur son fond : logo clair sur fond sombre, logo sombre sur fond clair (l'autre en secours) */
const clubLogo = c => ((c = c || club()), effDark(c) ? c.logoL || c.logoD : c.logoD || c.logoL) || '';
function setTheme(i) {
  S.club = i;
  const c0 = CLUBS[i],
    dk = effDark(c0),
    c =
      dk === !!c0.dark
        ? c0
        : Object.assign({}, c0, { dark: dk, bg: null, card: null, card2: null, line: null, fg: null, muted: null }),
    r = document.documentElement.style,
    cc = clubCouleurs(c),
    main = cc.main,
    // base neutre teintée par la couleur du menu ; une couleur réglée par le club garde la priorité
    b = fondsTeintes(menuOf(main), dk),
    acc = derive(cc.accent, c.bg || b.bg).col;
  Object.keys(b).forEach(k => r.setProperty('--' + k, c[k] || b[k]));
  r.setProperty('--accent', acc);
  // carte héros à la couleur du menu (règle commune du 13/12 : boîte principale = couleur de la barre),
  // texte au meilleur contraste, ombre de l'autre accent ; surtitres à la couleur du club rendue lisible sur le fond
  const hero = menuOf(main) || HERO_BASE[dk],
    accs = [cc.accent, HOT].filter(Boolean);
  r.setProperty('--hero', hero);
  r.setProperty('--on-hero', onColor(hero));
  r.setProperty('--hero-sh', accs.find(x => x.toLowerCase() !== hero.toLowerCase()) || '#E0F50A');
  r.setProperty('--kick', derive(main, c.bg || b.bg).col);
  /* menus (refonte Figma) : couleur principale du club si elle est foncée, bordeaux /RAM sinon ;
     sous-menu plus sombre ; élément actif à la couleur d'accent, citron si elle se confond avec le menu */
  const menu = menuOf(main),
    act = contrast(cc.accent, menu) >= 2.5 ? cc.accent : onColor(menu);
  r.setProperty('--menu', menu);
  r.setProperty('--menu2', mix(menu, '#000000', 0.38));
  r.setProperty('--on-menu', onColor(menu));
  r.setProperty('--menu-act', act);
  r.setProperty('--on-menu-act', onColor(act));
  /* Rouge d'alerte utilisé comme couleur de texte (« Perf ! », « En jeu », « Supprimer ») : ajusté pour atteindre 4,5:1 sur la surface la plus défavorable du thème */
  const sf = [c.bg || b.bg, c.card || b.card, c.card2 || b.card2],
    to = c.dark ? '#FFFFFF' : '#000000';
  let ht = HOT,
    t = 0;
  while (Math.min(...sf.map(x => contrast(ht, x))) < 4.7 && t < 1) {
    t = Math.min(1, t + 0.03);
    ht = mix(HOT, to, t);
  }
  r.setProperty('--hot-tx', ht);
  r.setProperty('--on-accent', onColor(acc));
  // couleur du club telle quelle pour les fonds (boutons, onglet actif, pastilles), la version ajustée restant celle du texte
  r.setProperty('--accent-bg', cc.accent);
  r.setProperty('--on-accent-bg', onColor(cc.accent));
  r.setProperty('--hot', HOT);
  r.setProperty('--accent2', cc.accent);
  const rl = clubLogo(c);
  r.setProperty(
    '--rail-logo',
    rl ? `url("${rl}")` : `url("${c.dark ? 'img/buvette-detoure-blanc.png' : 'img/buvette-detoure-noir.png'}")`
  );
  r.setProperty('--on-hot', '#1A0509');
  // encre des traits et des ombres dures, et couleur « éteinte » (désactivé, interrupteur coupé)
  r.setProperty('--ink', dk ? '#000000' : '#16191E');
  r.setProperty('--off', b.line);
  r.setProperty('--field', dk ? mix(b.bg, b.card, 0.5) : b.card2);
  r.setProperty('--padel', PADEL);
  r.setProperty('--stage', dk ? mix(b.bg, '#000000', 0.25) : b.line);
  r.colorScheme = c.dark ? 'dark' : 'light';
  // club sans couleur réglée : les bleus de la maquette DA sport ; une couleur réglée par le club garde la priorité
  if (cc.bleu) Object.entries(BLEU[dk]).forEach(([k, v]) => !(k in BASE[dk] && c[k]) && r.setProperty('--' + k, v));
  // jour ou nuit pour les jetons du socle commun (club/ds.css : html[data-app][data-mode])
  document.documentElement.dataset.mode = dk ? 'nuit' : 'jour';
  try {
    localStorage.setItem('club-theme', i);
  } catch (e) {}
}
function lookPrev() {
  const p = $('lk-prev');
  if (!p) return;
  const dark = $('lk-bg').value === 'Sombre',
    b = BASE[dark],
    acc = $('lk-acc').value,
    main = menuOf($('lk-main').value),
    dv = derive(acc, b.bg),
    on = onColor(dv.col),
    cr = contrast(dv.col, b.bg).toFixed(1),
    lg = dark ? S.logoL || club().logoL || S.logoD || club().logoD : S.logoD || club().logoD || S.logoL || club().logoL;
  p.innerHTML = `${dv.adj ? `<div class="lkadj"><span class="sw2" style="background:${acc}"></span><span class="arrow"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span><span class="sw2" style="background:${dv.col}"></span><span class="grow small">Ta couleur sera légèrement ${lum(dv.col) > lum(acc) ? 'éclaircie' : 'assombrie'} pour rester lisible sur ce fond.</span></div>` : ''}<div class="lkp" style="background:${mix(b.bg, main, dark ? 0.06 : 0.08)};color:${b.fg};border-top:14px solid ${main}">${lg ? `<img src="${lg}" alt="" style="height:34px;max-width:140px;object-fit:contain;object-position:left">` : ''}<span style="font-family:var(--f-display);font-style:italic;font-size:22px;text-transform:uppercase">Doubles <span style="color:${dv.col}">et barbecue</span></span><span style="background:${acc};color:${onColor(acc)};padding:8px 14px;font-weight:700;box-shadow:4px 4px 0 #0B0B0B">Je m'inscris</span><span style="color:${dv.col};font-family:var(--f-display);font-size:26px">6 · 4</span></div><p class="muted small" style="margin-top:6px">${dv.adj ? `Aperçu : ta couleur est ajustée en ${dv.col} pour rester lisible sur ce fond (contraste ${cr}:1).` : `Aperçu : contraste ${cr}:1, lisible.`}</p>`;
}

function notify(type, by, txt, go, quiet) {
  if (!S.nset[type] || by === ME()) return;
  // déjà arrivée par le serveur (panneau) : pas de doublon
  if (go && NOTIFS.some(n => n.srv && n.go && n.go.v === go.v && n.go.id === go.id && Date.now() - n.at < 3e5)) return;
  NOTIFS.unshift({ by, txt, t: "À l'instant", n: 1, go, at: Date.now() });
  trimNotifs();
  if (!quiet) banner(NOTIFS[0]);
}
/* panneau de notifications : ajoute ce que le serveur a gardé pour ce compte, même reçu appli fermée */
const notifGo = u => {
  const m = String(u || '').match(/#\/([a-z]+)(?:\/([^/?#]+))?/i);
  return m ? (m[2] ? { v: m[1], id: decodeURIComponent(m[2]) } : { v: m[1] }) : null;
};
window.ramNotifsMerge = items => {
  let n = 0;
  items
    .slice()
    .reverse()
    .forEach(x => {
      const id = 'srv-' + x.id,
        ex = NOTIFS.find(y => y.id === id);
      // déjà là (gardée dans l'historique) : elle garde son état lu ou non lu, et sa marque « enseignement »
      const ens = window.RAM_APP === 'coach' || x.app === 'coach';
      if (ex) return void (ens && (ex.coach = 1));
      const go = notifGo(x.url),
        cl = (String(x.url).match(/[?&]club=([\w-]+)/) || [])[1],
        // la même chose déjà notée par cet appareil, appli ouverte : pas de doublon
        deja = NOTIFS.some(
          y => !y.srv && y.go && go && y.go.v === go.v && y.go.id === go.id && Math.abs((y.at || 0) - x.at) < 3e5
        );
      if (deja) return;
      const ici = !cl || !window.RAM || cl === RAM.club;
      NOTIFS.unshift({
        id,
        srv: 1,
        by: 'club',
        txt: (ici ? ': ' : 'de ' + x.title + ' : ') + x.body,
        t: '',
        n: dmLu(go) ? 0 : 1,
        at: x.at,
        go,
        url: x.url,
        coach: ens ? 1 : 0
      });
      n++;
    });
  if (n) trimNotifs();
  return n;
};
/* message de suivi (#/dm/…) d'une conversation déjà lue : la notification reçue à nouveau ne compte pas comme non lue
   (la mémoire de l'appareil perdue, l'appli la récupérait au lancement et la remontait « non lue ») */
const dmLu = go =>
  !!go &&
  go.v === 'dm' &&
  !!go.id &&
  typeof svUnread === 'function' &&
  typeof SUIVI !== 'undefined' &&
  SUIVI.some(x => x.to === go.id) &&
  !svUnread(go.id);
window.ramNotifsDmLus = () =>
  NOTIFS.forEach(n => {
    if (n.srv && n.n && dmLu(n.go)) n.n = 0;
  });
/* Historique des notifications : toutes celles des 7 derniers jours, et au moins les 20 dernières (même plus anciennes) */
const NOTIF_DAYS = 7,
  NOTIF_MIN = 20,
  NOTIF_MAX = 100;
function trimNotifs() {
  const lim = Date.now() - NOTIF_DAYS * 864e5;
  NOTIFS.sort((a, b) => (b.at || Infinity) - (a.at || Infinity));
  for (let i = NOTIFS.length - 1; i >= NOTIF_MIN; i--)
    if (i >= NOTIF_MAX || (NOTIFS[i].at && NOTIFS[i].at < lim)) NOTIFS.splice(i, 1);
}
/* « Il y a 5 min », « Hier »… pour l'historique (les notifications de démo gardent leur texte) */
function ago(n) {
  if (!n.at) return n.t || '';
  const s = (Date.now() - n.at) / 1000;
  if (s < 60) return "À l'instant";
  if (s < 3600) return 'Il y a ' + Math.floor(s / 60) + ' min';
  if (s < 86400) return 'Il y a ' + Math.floor(s / 3600) + ' h';
  if (s < 2 * 86400) return 'Hier';
  return 'Il y a ' + Math.floor(s / 86400) + ' jours';
}
/* Nouveautés depuis la dernière visite de chaque onglet : pastilles du menu, « Nouveau » sur le mur.
   SEEN.at : dernière visite (enregistrée et partagée entre appareils par ram-sync.js) ;
   SEEN.prev : visite d'avant, figée pendant qu'on regarde l'onglet. Démo : rien n'est marqué. */
const SEEN = { at: {}, prev: {} };
const isNew = (tab, at, by, wr) => !!at && by !== ME() && wr !== ME() && SEEN.prev[tab] != null && at > SEEN.prev[tab];
function tabNews(tab) {
  const since = SEEN.at[tab],
    me = ME(),
    kids = (M[me] && M[me].kids) || [];
  if (since == null || pending()) return 0;
  const aft = x => (x.at || 0) > since;
  if (tab === 'home')
    return posts.filter(p => p.kind !== 'ad' && murOk(p) && p.by !== me && aft(p) && canSee(p)).length;
  if (tab === 'agenda')
    return (
      recs.filter(r => !r.arch && aft(r)).length +
      posts.filter(p => p.kind === 'event' && p.by !== me && aft(p) && canSee(p)).length
    );
  if (tab === 'ecole')
    return (
      GROUPS.filter(g => g.type !== 'team' && aft(g) && (g.mem || []).some(k => k === me || kids.includes(k))).length +
      NOTIFS.filter(n => n.n && n.go && (n.go.v === 'ecole' || n.go.ag === 'cours') && nVis(n)).length
    );
  if (tab === 'club')
    return (
      arts.filter(aft).length +
      COMMS.filter(aft).length +
      PARTNERS.filter(aft).length +
      (isBureau() ? JOINREQ.length : 0)
    );
  return 0;
}
