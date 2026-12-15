/* /Buvette — app/8-demarrage.js : Démo animée, barre d'onglets, démarrage, push, installation, fonds, gestes, version ordinateur.
   Morceau de l'ancien app.js : les fichiers app/*.js se chargent dans l'ordre de leur numéro (voir index.html). */
/* ---------- la démo vit : le direct avance, des messages arrivent ---------- */
setInterval(() => {
  if (S.scoring || window.RAM_KEY) return;
  const r = recs.find(r => r.sim && r.st === 'live');
  if (!r) return;
  const lives = r.ms.map((m, i) => (m.st === 'live' ? i : -1)).filter(i => i >= 0),
    v = view(),
    here = () => ['home', 'recs'].includes(v.v) || (v.v === 'rec' && v.id === r.id);
  if (!lives.length) {
    if (r.ms.every(x => x.st === 'done')) endRec(r);
    else {
      const n = r.ms.find(x => x.st === 'soon');
      n.st = 'live';
      n.sets = [[0, 0]];
      liveStart(r, n);
    }
    liveRefresh(r);
    return;
  }
  addGame(r, lives[Math.floor(Math.random() * lives.length)], Math.random() < 0.58 ? 0 : 1);
  liveRefresh(r);
  S.flash = null;
}, 6500);
let simN = 0;
setInterval(() => {
  if (simN >= 8 || window.RAM_KEY) return;
  const v = view(),
    pool = chans.filter(c => !c.ro && chanOk(c) && !(v.v === 'chan' && v.id === c.id)),
    who2 = adults().filter(x => x !== 'me' && !S.blocked.has(x));
  if (!pool.length || !who2.length) return;
  const c = pool[Math.floor(Math.random() * pool.length)],
    by = who2[Math.floor(Math.random() * who2.length)];
  simN++;
  c.msgs.push({ by, x: CANNED[simN % CANNED.length], t: 'Maintenant' });
  c.un++;
  if (!c.mute) notify('chan', by, `a écrit dans ${c.name}`, { v: 'chan', id: c.id });
  if (['home', 'chans'].includes(v.v) && !$('sheet')) render(true);
}, 24000);

/* Règle commune du 14/12 (Baptiste) : plus d'en-tête posée au-dessus de la page. Le titre et ses boutons sont le premier
   bloc de la page qui défile (#main) : ils montent avec le contenu, sans bandeau ni marge qui coupe le contenu en haut.
   #main est réécrit à chaque affichage (innerHTML) : on intercepte cette réécriture pour remettre aussitôt l'en-tête en tête,
   si bien que $('top') la trouve toujours, dans tous les scripts. */
const TOP_EL = $('top');
(() => {
  const m = $('main'),
    d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (!m || !TOP_EL || !d) return;
  Object.defineProperty(m, 'innerHTML', {
    configurable: true,
    get() {
      return d.get.call(this);
    },
    set(v) {
      d.set.call(this, v);
      this.prepend(TOP_EL);
    }
  });
  m.prepend(TOP_EL);
})();
function topPad() {
  const t = TOP_EL,
    m = $('main');
  if (!t || !m) return;
  if (m.firstElementChild !== t) m.prepend(t);
  m.style.paddingTop = '';
  m.style.borderTop = '';
  m.style.scrollPaddingTop = '';
  // --top-h : plus rien n'est posé en haut de l'écran ; les éléments collants se calent tout en haut
  document.documentElement.style.setProperty('--top-h', '0px');
  m.style.setProperty('--segt', '0px');
}
/* recalcul à chaque changement de taille de l'en-tête (retour à la ligne, bouton ajouté), au chargement des polices (le titre
   change de largeur), à la rotation, au redimensionnement et à chaque changement de page */
if (TOP_EL) new ResizeObserver(topPad).observe(TOP_EL, { box: 'border-box' });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(topPad);
addEventListener('resize', topPad);
addEventListener('load', () => [0, 300, 1000, 2500].forEach(t => setTimeout(topPad, t))); // en-tête recomposé après coup (polices, sélecteur de club)
if (document.fonts) document.fonts.addEventListener('loadingdone', topPad);
if (window.visualViewport) visualViewport.addEventListener('resize', topPad);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) topPad();
});
addEventListener('orientationchange', () => setTimeout(topPad, 200));
const renderSansMarge = render;
render = function () {
  const r = renderSansMarge.apply(this, arguments);
  topPad();
  return r;
};
/* Glisser le doigt le long de la barre du bas pour choisir sa page, comme Instagram */
/* Curseur de la barre du bas (comme Instagram) : il suit le doigt pendant le glissé, puis se cale sur l'onglet le plus proche.
   Il fait exactement la largeur d'un onglet : la marge entre le curseur et le bord de la barre est la même en haut, en bas et sur les côtés. */
let pillPos = null;
const tabBtns = () => [...$('tabs').querySelectorAll(':scope > button')].filter(b => b.offsetWidth); // un onglet masqué ne compte pas
/* « réduire les animations » : le curseur saute directement à sa place */
const tabCalme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Sur ordinateur (1024 px et plus), la barre devient un menu latéral : le curseur se déplace à la verticale */
const sideNav = () => matchMedia('(min-width:1024px)').matches;
/* Pastille glissante à ressort (barre du bas, téléphone et tablette). Un vrai ressort amorti, calculé image par image :
   - la pastille part de là où elle est, avec la vitesse qu'elle avait (un nouveau toucher en plein trajet repart sans saut) ;
   - elle s'étire avec la vitesse, se tasse quand elle freine, dépasse sa case puis revient (le rebond du ressort) ;
   - contre le bout de la barre, elle s'écrase au lieu d'en sortir ;
   - le picto de l'onglet atteint s'allume avec un petit « pop » (et une vibration brève sur Android) au moment où la
     pastille touche sa case. « Réduire les animations » : elle saute à sa place.
   Réglages (même valeurs dans /Pista, public/js/rail.js) : raideur (vitesse du ressort), amorti (plus bas = plus de
   rebonds ; 26 avec 420 : un dépassement net, un petit retour), etire / etireMax (étirement par px/s, plafond),
   tasse / tasseMax (tassement au freinage), mur (px de marge au bout de la barre), pop (ms), vibre (ms, 0 = jamais). */
// 15/12 : plus calme (Baptiste trouvait le curseur « surexcité », qui tremblait) : presque sans rebond, peu d'étirement
const RESSORT = {
  raideur: 190,
  amorti: 26,
  etire: 5e-5,
  etireMax: 0.06,
  tasse: 2e-6,
  tasseMax: 0.04,
  mur: 3,
  pop: 320,
  vibre: 6
};
/* trajet de x0 à x1 (largeur w0 → w1), vitesse de départ v0 (px/s), dans [lo, hi] : images, durée et instant d'arrivée (ms) */
function ressortTrajet(x0, x1, w0, w1, v0, lo, hi) {
  const R = RESSORT,
    d = x1 - x0 || 0.001,
    dt = 1 / 240,
    pts = [];
  let x = 0,
    v = v0 / d,
    t = 0,
    n = 0,
    arrivee = 0;
  for (;;) {
    const a = -R.raideur * (x - 1) - R.amorti * v;
    if (n++ % 4 === 0) {
      const ww = w0 + (w1 - w0) * Math.min(1, Math.max(0, x));
      let px = x0 + x * d,
        sx =
          1 +
          Math.min(R.etireMax, Math.abs(v * d) * R.etire) -
          (a * v < 0 ? Math.min(R.tasseMax, Math.abs(a * d) * R.tasse) : 0);
      // contre le bout de la barre : la pastille s'écrase au lieu d'en sortir
      const bord = Math.max(lo - px, px - hi, 0);
      if (bord > 0) {
        px = Math.min(hi, Math.max(lo, px));
        sx -= Math.min(0.12, (2 * bord) / ww);
      }
      pts.push([t, px, ww, Math.max(0.84, sx)]);
    }
    if (!arrivee && x >= 1) arrivee = t;
    v += a * dt;
    x += v * dt;
    t += dt;
    if ((t > 0.15 && Math.abs(x - 1) < 0.002 && Math.abs(v) < 0.05) || t > 1.4) break;
  }
  pts.push([t, x1, w1, 1]);
  return {
    duree: t * 1000,
    arrivee: (arrivee || t) * 1000,
    pts: pts.map(([tt, px]) => [tt * 1000, px]),
    images: pts.map(([tt, px, ww, sx]) => ({
      offset: tt / t,
      transform: `translateX(${px.toFixed(2)}px)`,
      width: ww.toFixed(2) + 'px',
      // un coussin : ce qu'elle gagne en largeur, elle le perd un peu en hauteur
      scale: `${sx.toFixed(4)} ${(1 - (sx - 1) * 0.5).toFixed(4)}`
    }))
  };
}
/* vitesse (px/s) d'un trajet en cours, à l'instant ms */
function ressortVitesse(tr, ms) {
  if (!tr || ms <= 0 || ms >= tr.duree) return 0;
  const p = tr.pts,
    i = Math.max(
      1,
      p.findIndex(q => q[0] >= ms)
    );
  return ((p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0] || 1)) * 1000;
}
let pillFin = 0;
/* position vue à l'écran (pendant un trajet, le milieu du trajet) : un nouveau clic repart de là, sans saut */
function pillVue(p) {
  const cs = getComputedStyle(p),
    m = cs.transform && cs.transform !== 'none' ? new DOMMatrixReadOnly(cs.transform) : null;
  return { l: m ? m.m41 : 0, w: parseFloat(cs.width) || 0 };
}
/* juste avant que la barre soit redessinée (app/1-affichage.js) : retient où la pastille en est de son trajet */
function pillMemo() {
  const p = $('tpill');
  if (p && !sideNav() && p.getAnimations && p.getAnimations().length) pillPos = pillVue(p);
}
let pillTrajet = null;
/* joue le trajet ; rend l'instant d'arrivée (ms), ou 0 s'il n'y a rien à faire */
function pillRessort(p, de, l, w) {
  const cours =
      pillTrajet && pillTrajet.anim.playState === 'running'
        ? ressortVitesse(pillTrajet.tr, pillTrajet.anim.currentTime)
        : 0,
    bs = tabBtns();
  p.getAnimations().forEach(a => a.cancel());
  if (Math.abs(l - de.l) < 1 && Math.abs(w - de.w) < 1) return 0;
  const lo = (bs[0] ? bs[0].offsetLeft : 0) - RESSORT.mur,
    hi = (bs.length ? bs[bs.length - 1].offsetLeft : l) + RESSORT.mur,
    tr = ressortTrajet(de.l, l, de.w, w, cours, lo, hi);
  pillTrajet = { tr, anim: p.animate(tr.images, { duration: tr.duree, easing: 'linear' }) };
  return tr.arrivee;
}
function pillSet(l, w, anim, b) {
  const p = $('tpill');
  if (!p) return;
  const t = $('tabs'),
    ressort = anim && !tabCalme() && !sideNav() && !!p.animate;
  // le ressort est joué par p.animate ; la transition CSS ne sert plus qu'au menu latéral (ordinateur)
  p.style.transition = anim && !tabCalme() && sideNav() ? '' : 'none';
  // même cible que le trajet en cours : on le laisse finir (le relancer faisait trembler le curseur)
  if (
    ressort &&
    pillPos &&
    Math.abs(pillPos.l - l) < 1 &&
    Math.abs(pillPos.w - w) < 1 &&
    pillTrajet &&
    pillTrajet.anim.playState === 'running' &&
    pillTrajet.anim.effect &&
    pillTrajet.anim.effect.target === p
  )
    return;
  const de = ressort && p.style.opacity === '1' ? pillVue(p) : null;
  if (!ressort && p.getAnimations) p.getAnimations().forEach(a => a.cancel());
  p.style.opacity = '1';
  if (sideNav()) {
    p.style.transform = `translateY(${l}px)`;
    p.style.height = w + 'px';
    p.style.width = '';
  } else {
    p.style.transform = `translateX(${l}px)`;
    p.style.width = w + 'px';
    p.style.height = '';
  }
  pillPos = { l, w };
  const arrivee = de ? pillRessort(p, de, l, w) : 0;
  if (!arrivee || !b) {
    if (t && b) t.classList.remove('glisse');
    return;
  }
  // l'onglet atteint garde sa couleur normale pendant le trajet, puis s'allume avec un petit pop à l'arrivée
  t.classList.add('glisse');
  const fin = ++pillFin;
  setTimeout(() => {
    if (fin !== pillFin) return;
    t.classList.remove('glisse');
    const ic = t.querySelector(':scope > button[aria-current="page"] svg');
    if (ic && ic.animate)
      ic.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.12)', offset: 0.45 }, { transform: 'scale(1)' }], {
        duration: RESSORT.pop,
        easing: 'cubic-bezier(.3,1.4,.5,1)'
      });
    // vibration brève (Android) : seulement après un vrai toucher, jamais au chargement
    if (RESSORT.vibre && navigator.vibrate && navigator.userActivation && navigator.userActivation.isActive)
      try {
        navigator.vibrate(RESSORT.vibre);
      } catch (_) {}
  }, arrivee);
}
/* fromLast : la barre vient d'être redessinée, la pastille repart de sa dernière place (aucune au tout premier affichage :
   elle se pose directement) ; net : posée sans animation (premier affichage, polices chargées, rotation, redimensionnement) */
/* onglet que le curseur doit montrer : « Plus » tant que son panneau est ouvert (/Dojo au téléphone), sinon la page ouverte */
window.pillCible = () => {
  const t = $('tabs');
  return t && ((window.plusOuvert && t.querySelector('[data-t="plus"]')) || t.querySelector('[aria-current]'));
};
function pillTo(b, fromLast, net) {
  const p = $('tpill');
  if (!p) return;
  if (!b) {
    p.style.opacity = '0';
    return;
  }
  let anim = !net;
  if (fromLast) {
    if (pillPos) pillSet(pillPos.l, pillPos.w, false);
    else anim = false;
  }
  if (sideNav()) pillSet(b.offsetTop, b.offsetHeight, anim);
  else pillSet(b.offsetLeft, b.offsetWidth, anim, b);
}
const nearestTab = x => {
  let best = null,
    d = 1e9;
  tabBtns().forEach(b => {
    const dd = Math.abs(b.offsetLeft + b.offsetWidth / 2 - x);
    if (dd < d) {
      d = dd;
      best = b;
    }
  });
  return best;
};
let tabSw = null,
  tabDragged = false;
/* le curseur sous le doigt, sans sortir de la barre (même marge aux deux bouts que les onglets) ; l'onglet visé s'allume */
function tabSuit(s, x, anim) {
  const t = $('tabs'),
    bs = tabBtns();
  if (!bs.length) return;
  const w = bs[0].offsetWidth,
    pad = bs[0].offsetLeft,
    l = Math.min(t.clientWidth - pad - w, Math.max(pad, x - s.left - w / 2));
  pillSet(l, w, anim);
  const b = nearestTab(l + w / 2);
  if (b !== s.el) {
    bs.forEach(x => x.classList.remove('hov'));
    if (b) b.classList.add('hov');
    // petite vibration en passant d'un onglet à l'autre, si l'appareil le permet (et après un premier toucher)
    if (s.el && s.moved && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive)
      try {
        navigator.vibrate(8);
      } catch (_) {}
    s.el = b;
  }
}
$('tabs').addEventListener('pointerdown', e => {
  if (e.button > 0 || sideNav()) return;
  const t = $('tabs');
  tabSw = {
    x0: e.clientX,
    left: t.getBoundingClientRect().left + t.clientLeft,
    moved: false,
    id: e.pointerId,
    el: null
  };
  // doigt posé sur la barre : le curseur part droit vers le centre de l'onglet touché (pas vers le point exact du doigt,
  // qui le faisait viser à côté puis revenir) ; un simple toucher ouvre ensuite l'onglet, comme avant
  const p = $('tpill'),
    b = nearestTab(e.clientX - tabSw.left);
  if (p && b && getComputedStyle(p).display !== 'none') {
    tabSw.el = b;
    pillSet(b.offsetLeft, b.offsetWidth, true);
  }
});
$('tabs').addEventListener('pointermove', e => {
  const s = tabSw;
  if (!s || e.pointerId !== s.id) return;
  if (!s.moved && Math.abs(e.clientX - s.x0) < 8) return;
  const t = $('tabs'),
    bs = tabBtns();
  if (!bs.length) return;
  if (!s.moved) {
    s.moved = true;
    try {
      t.setPointerCapture(e.pointerId);
    } catch (_) {}
    t.classList.add('drag');
  }
  tabSuit(s, e.clientX, false);
});
function tabEnd(cancel) {
  const s = tabSw,
    t = $('tabs');
  tabSw = null;
  t.classList.remove('drag');
  tabBtns().forEach(x => x.classList.remove('hov'));
  if (s && !s.moved) {
    // simple toucher : le « clic » qui suit ouvre l'onglet ; s'il ne change rien (onglet déjà ouvert), le curseur y revient
    if (s.el) setTimeout(() => pillTo(pillCible()), 0);
    return;
  }
  if (!s) return;
  tabDragged = true;
  setTimeout(() => (tabDragged = false), 60);
  const b = !cancel && s.el;
  if (b) {
    pillTo(b);
    if (b.getAttribute('aria-current') !== 'page') setTimeout(() => A[b.dataset.a](b.dataset, b), tabCalme() ? 0 : 200);
  } else pillTo(pillCible());
}
$('tabs').addEventListener('pointerup', () => tabEnd(false));
$('tabs').addEventListener('pointercancel', () => tabEnd(true));
/* Après un glissé, le « clic » de fin de geste n'ouvre pas l'onglet une deuxième fois */
$('tabs').addEventListener(
  'click',
  e => {
    if (tabDragged) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true
);
/* Glisser le bandeau de notification vers le haut pour le ranger */
let banY = null;
let banEl = null;
document.addEventListener(
  'touchstart',
  e => {
    const b = e.target.closest('.nban');
    if (b) {
      banEl = b;
      banY = e.touches[0].clientY;
      clearTimeout(b._t);
    }
  },
  { passive: true }
);
document.addEventListener(
  'touchmove',
  e => {
    if (banY === null) return;
    const d = Math.min(0, e.touches[0].clientY - banY);
    banEl.style.transform = `translateY(${d}px)`;
  },
  { passive: true }
);
document.addEventListener('touchend', e => {
  if (banY === null) return;
  const d = e.changedTouches[0].clientY - banY,
    b = banEl;
  banY = null;
  banEl = null;
  if (d < -25) {
    e.preventDefault();
    banHide(b);
  } else {
    b.style.transform = '';
    b._t = setTimeout(() => banHide(b), 3000);
  }
});
let saved = 0;
try {
  saved = +localStorage.getItem('club-theme') || 0;
} catch (e) {}
setTheme(CLUBS[saved] ? saved : 0);
render();
/* passage téléphone ↔ ordinateur (fenêtre redimensionnée) : le curseur se recale sur l'onglet actif */
matchMedia('(min-width:1024px)').addEventListener('change', () => {
  pillPos = null;
  render(true);
  pillTo($('tabs').querySelector('[aria-current]'));
});

/* ---------- Ouvrir un écran depuis une adresse (notification push, lien partagé) ----------
   Formats : #/rec/r1  #/chan/general  #/post/p1  #/agenda/cours  #/notifs  #/me */
function openFromUrl(u) {
  const m = String(u || '').match(/#\/([a-z]+)(?:\/([^/?#]+))?/i);
  if (!m) return false;
  // notification d'un autre de mes clubs : ce club s'ouvre d'abord
  const cl = (String(u).match(/[?&]club=([\w-]+)/) || [])[1];
  if (cl && window.RAM && RAM.club && cl !== RAM.club && window.ramOpen) {
    ramOpen(cl, String(u).replace(/[?&]club=[\w-]+/, ''));
    return true;
  }
  const [, v, id] = m;
  closeSheet();
  if (v === 'ecole' || (v === 'agenda' && id === 'cours')) {
    S.ecTab = id && id !== 'cours' ? id : 'mine';
    A.tab({ t: 'ecole' });
    return true;
  }
  // /Dojo : réponse d'un élève à son rétroplanning → sa fiche complète, intercalaire Saison
  if (v === 'eleve' && id && window.RAM_APP === 'coach') {
    A.tab({ t: 'eleves' });
    if (A.coOpenEl) A.coOpenEl({ id });
    else A.open({ v: 'eleve', id });
    S.elTab = 'saison';
    render(true);
    return true;
  }
  // /Buvette : rétroplanning proposé par l'enseignant → Moi > Mon suivi > le rétroplanning
  if (v === 'retro' && id && window.RAM_APP !== 'coach' && V.retro) {
    S.tab = typeof sideNav === 'function' && sideNav() ? 'me' : 'home';
    S.stack = [
      { v: 'moi', id: 'suivi' },
      { v: 'retro', id }
    ];
    render();
    return true;
  }
  // conversation privée enseignant-élève (/Dojo)
  if (v === 'dm' && id) {
    A.tab({ t: S.tab });
    A.open({ v: 'dm', id });
    return true;
  }
  // une place libérée : le planning de l'enseignant
  if (v === 'resa' && id) {
    A.tab({ t: S.tab });
    A.open({ v: 'resa', id });
    return true;
  }
  if (v === 'agenda') {
    A.tab({ t: 'agenda' });
    return true;
  }
  // formulaire du club : sa page, ou ses résultats (nouvelle réponse)
  if ((v === 'form' || v === 'formres') && id && typeof QFORMS !== 'undefined' && QFORMS.some(f => f.id === id)) {
    S.tab = 'club';
    S.stack = [{ v: 'forms' }, { v, id }];
    render();
    return true;
  }
  if (['home', 'chans', 'club', 'me'].includes(v)) {
    A.tab({ t: v });
    return true;
  }
  if (v === 'notifs') {
    A.tab({ t: 'home' });
    A.notifs();
    return true;
  }
  const ok =
    v === 'rec'
      ? recs.some(r => r.id === id)
      : v === 'post'
        ? posts.some(p => p.id === id)
        : v === 'chan'
          ? chans.some(c => c.id === id && chanOk(c))
          : false;
  if (ok) {
    S.tab = v === 'chan' ? 'chans' : 'home';
    S.stack = [{ v, id }];
    render();
    return true;
  }
  return false;
}
if (location.hash) openFromUrl(location.hash);
if ('serviceWorker' in navigator)
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type === 'open') openFromUrl(e.data.url);
  });

/* ---------- Notifications push : abonnement de ce téléphone ----------
   La clé publique vient du serveur (/api/ram/push/key) ; l'abonnement est rattaché au compte connecté.
   Le serveur envoie {"title":"…","body":"…","url":"#/post/p1","tag":"post-p1"} (voir sw.js).
   Sans serveur (démo) ou si le navigateur ne connaît pas le push (iPhone hors appli installée, iOS < 16.4…), rien n'est bloqué. */
/* Appli de l'App Store (coque Capacitor) : notifications natives d'Apple, jeton envoyé au serveur sous la forme « apns:<jeton> » */
const natif = enNatif;
const pushNatif = () => natif() && Capacitor.Plugins && Capacitor.Plugins.PushNotifications;
let permNatif = '';
const permission = () => (pushNatif() ? permNatif : 'Notification' in window ? Notification.permission : 'default');
const pushReady = () =>
  !!pushNatif() || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
let jetonNatif = null;
async function abonnerNatif(ask) {
  const PN = pushNatif();
  let p = (await PN.checkPermissions()).receive;
  if (p !== 'granted' && ask) p = (await PN.requestPermissions()).receive;
  permNatif = p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'default';
  if (p !== 'granted') return null;
  jetonNatif =
    jetonNatif ||
    new Promise((ok, ko) => {
      PN.addListener('registration', t => ok(t.value));
      PN.addListener('registrationError', e => ko(new Error((e && e.error) || 'APNs')));
      PN.addListener('pushNotificationActionPerformed', a => {
        const u = a && a.notification && a.notification.data && a.notification.data.url;
        if (u) openFromUrl(u);
      });
      PN.register();
    });
  const t = await jetonNatif.catch(() => (jetonNatif = null));
  return t
    ? { endpoint: 'apns:' + t, toJSON: () => ({ endpoint: 'apns:' + t, keys: { p256dh: 'apns', auth: 'apns' } }) }
    : null;
}
function b64ToU8(s) {
  const p = '='.repeat((4 - (s.length % 4)) % 4),
    b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...b].map(c => c.charCodeAt(0)));
}
async function pushKey() {
  const r = await fetch('/api/ram/push/key', { credentials: 'include' });
  const d = await r.json().catch(() => ({}));
  return r.ok && d.key ? d.key : '';
}
/* ask : demander l'autorisation (bouton « Activer ») ; sinon, seulement renouveler un abonnement déjà autorisé */
async function pushSubscribe(ask) {
  if (!pushReady()) return null;
  if (pushNatif()) {
    try {
      const sub = await abonnerNatif(ask);
      if (!sub) return null;
      const r = await fetch('/api/ram/push/subscribe', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), app: 'club' })
      });
      return r.ok ? sub : null;
    } catch (e) {
      return null;
    }
  }
  if (!ask && Notification.permission !== 'granted') return null;
  try {
    const key = await pushKey();
    if (!key) return null;
    if (ask && (await Notification.requestPermission()) !== 'granted') return null;
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // abonnement créé avec une autre clé : on le remplace
    if (sub && sub.options && sub.options.applicationServerKey) {
      const old = new Uint8Array(sub.options.applicationServerKey),
        k = b64ToU8(key);
      if (old.length !== k.length || old.some((x, i) => x !== k[i])) {
        await sub.unsubscribe();
        sub = null;
      }
    }
    sub = sub || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) }));
    const r = await fetch('/api/ram/push/subscribe', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), app: window.RAM_APP === 'coach' ? 'coach' : 'club' })
    });
    return r.ok ? sub : null;
  } catch (e) {
    return null;
  }
}
A.pushOn = async () => {
  if (!pushReady()) {
    toast(
      isIOS() && !standalone()
        ? "Sur iPhone, installe d'abord l'appli sur l'écran d'accueil pour recevoir les notifications"
        : 'Ce navigateur ne gère pas les notifications push'
    );
    return;
  }
  if (!window.RAM) {
    toast("Les notifications sur le téléphone fonctionnent dans l'appli du club, une fois connecté");
    return;
  }
  const sub = await pushSubscribe(true);
  toast(
    sub
      ? 'Notifications activées sur ce téléphone'
      : permission() === 'denied'
        ? 'Notifications refusées : tu peux changer ça dans les réglages du téléphone'
        : "Les notifications n'ont pas pu être activées, réessaie dans un instant"
  );
};
// déjà autorisées sur ce téléphone : l'abonnement est renouvelé et rattaché au compte connecté
window.addEventListener('load', () => setTimeout(() => window.RAM && pushSubscribe(false), 4000));

/* ---------- Notification d'essai : une vraie notification, envoyée par le serveur à ce téléphone seulement ----------
   iPhone hors écran d'accueil ou iOS plus ancien que 16.4 : le guide pas à pas plutôt qu'un échec muet */
function enLigne() {
  return !!(window.RAM && RAM.club);
}
const iosVersion = () => {
  const m = navigator.userAgent.match(/OS (\d+)[_.](\d+)/);
  return isIOS() && m ? [+m[1], +m[2]] : null;
};
const iosTropAncien = () => {
  const v = iosVersion();
  return !!v && (v[0] < 16 || (v[0] === 16 && v[1] < 4));
};
A.pushTest = async () => {
  if (!natif() && isIOS() && (iosTropAncien() || !standalone() || !pushReady())) return installGuide(true);
  if (!pushReady()) return toast('Ce navigateur ne gère pas les notifications push');
  if (!enLigne()) return toast("La notification d'essai part de l'appli du club, une fois connecté");
  const sub = await pushSubscribe(true);
  if (!sub)
    return toast(
      permission() === 'denied'
        ? 'Notifications refusées : autorise-les dans les réglages du téléphone, puis réessaie'
        : "Les notifications n'ont pas pu être activées, réessaie dans un instant"
    );
  try {
    const r = await fetch('/api/ram/push/essai', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint, app: window.RAM_APP === 'coach' ? 'coach' : 'club' })
    });
    const j = await r.json().catch(() => ({}));
    toast(
      r.ok && j.n
        ? "Notification d'essai envoyée : elle arrive dans quelques secondes"
        : "L'essai n'est pas parti : touche « Activer » puis réessaie"
    );
  } catch (e) {
    toast("Pas de connexion : l'essai n'a pas pu partir");
  }
};

/* ---------- Heures calmes : de 22 h à 7 h par défaut (heure de Paris), réglées par chacun ----------
   Le téléphone ne sonne pas ; tout arrive au réveil, regroupé. Les urgences passent (cours annulé ou déplacé dans les 2 h).
   Gardées par le serveur (pour tous les appareils du compte) et sur ce téléphone */
S.calme = S.calme || { on: true, de: 22, a: 7 };
try {
  const c = JSON.parse(localStorage.getItem('club-calme') || 'null');
  if (c && typeof c === 'object') Object.assign(S.calme, c);
} catch (e) {}
function hLib(h) {
  return +h === 0 ? 'minuit' : +h === 12 ? 'midi' : h + ' h';
}
function calmeReglage() {
  const c = S.calme || { on: true, de: 22, a: 7 },
    opts = v =>
      Array.from(
        { length: 24 },
        (_, h) => `<option value="${h}"${h === +v ? ' selected' : ''}>${hLib(h)}</option>`
      ).join('');
  return `<div class="ct"><span class="grow">Heures calmes<br><span class="muted small">Le téléphone ne sonne pas : tout arrive au réveil, regroupé. Les urgences passent (cours annulé ou déplacé dans les 2 h). La cloche de l'appli reste à jour.</span></span><button class="tg" role="switch" aria-checked="${!!c.on}" aria-label="Heures calmes" data-a="calmeOn"></button></div>${
    c.on
      ? `<div class="ct calme-h"><label>De <select id="calme-de" aria-label="Début des heures calmes">${opts(c.de)}</select></label><label>à <select id="calme-a" aria-label="Fin des heures calmes">${opts(c.a)}</select></label><span class="muted small">heure de Paris</span></div>`
      : ''
  }`;
}
function calmeEnregistrer() {
  try {
    localStorage.setItem('club-calme', JSON.stringify(S.calme));
  } catch (e) {}
  if (enLigne())
    fetch('/api/ram/push/calme', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(S.calme)
    }).catch(() => {});
}
A.calmeOn = () => {
  S.calme.on = !S.calme.on;
  calmeEnregistrer();
  render(true);
  toast(S.calme.on ? `Heures calmes : de ${hLib(S.calme.de)} à ${hLib(S.calme.a)}` : 'Heures calmes coupées');
};
document.addEventListener('change', e => {
  if (e.target.id !== 'calme-de' && e.target.id !== 'calme-a') return;
  S.calme[e.target.id === 'calme-de' ? 'de' : 'a'] = +e.target.value;
  calmeEnregistrer();
  toast(`Heures calmes : de ${hLib(S.calme.de)} à ${hLib(S.calme.a)}`);
});
// le réglage du compte (fait peut-être sur un autre appareil)
window.addEventListener('load', () =>
  setTimeout(async () => {
    if (!enLigne()) return;
    try {
      const r = await fetch('/api/ram/push/calme', { credentials: 'include' });
      if (!r.ok) return;
      Object.assign(S.calme, await r.json());
      localStorage.setItem('club-calme', JSON.stringify(S.calme));
      if (S.tab === 'me') render(true);
    } catch (e) {}
  }, 3000)
);

/* ---------- Pour le bureau : combien d'adhérents reçoivent les notifications sur leur téléphone ---------- */
async function pushSuiviCharger() {
  if (pushSuiviCharger.en) return;
  pushSuiviCharger.en = true;
  const club = RAM.club;
  try {
    const r = await fetch('/api/ram/push/suivi?club=' + encodeURIComponent(club), { credentials: 'include' }),
      j = await r.json().catch(() => ({}));
    S.pushSuivi = Object.assign(r.ok ? j : { err: true }, { club, at: Date.now() });
  } catch (e) {
    S.pushSuivi = { err: true, club, at: Date.now() };
  }
  pushSuiviCharger.en = false;
  if (view().v === 'admin' || $('adm-push')) render(true);
}
function pushSuiviLigne() {
  const ligne = (t, s) =>
    `<div class="item" id="adm-push"><span class="tile">${ic('bell')}</span><span class="grow"><span class="nm">${t}</span><br><span class="muted small">${s}</span></span></div>`;
  const pl = (n, un, des) => (n > 1 ? des : un);
  if (!enLigne()) {
    const m = Object.keys(M).length,
      n = Math.round(m * 0.88);
    return ligne(
      `${n} ${pl(n, 'adhérent reçoit', 'adhérents reçoivent')} les notifications sur ${m}`,
      'Exemple de la démo · sur leur téléphone, appli fermée'
    );
  }
  const s = S.pushSuivi && S.pushSuivi.club === RAM.club ? S.pushSuivi : null;
  if (!s || Date.now() - s.at > 600000) pushSuiviCharger();
  if (!s) return ligne('Notifications sur le téléphone', 'Comptage en cours…');
  if (s.err) return '';
  return ligne(
    `${s.n} ${pl(s.n, 'adhérent reçoit', 'adhérents reçoivent')} les notifications sur ${s.m}`,
    `Sur leur téléphone, appli fermée${s.sansCompte ? ` · ${s.sansCompte} sans compte dans l'appli` : ''}`
  );
}

/* L'appli installable (index.html, avec manifeste) enregistre le service worker ; la version de démo n'en a pas */
const isPWAPage = !!document.querySelector('link[rel="manifest"]');

/* ---------- iPhone : écran guidé « Installer l'appli du club » au premier lancement dans Safari ---------- */
const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => natif() || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function installGuide(force) {
  let later = false;
  try {
    later = localStorage.getItem('club-install-later') === '1';
  } catch (e) {}
  if (!force && (!isPWAPage || !isIOS() || standalone() || later)) return;
  closeSheet();
  const d = document.createElement('div');
  d.className = 'back anim install';
  d.id = 'sheet';
  d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Installer l'appli du club" tabindex="-1"><div class="body ig">
 <span class="crest ig-crest ${club().logo ? 'logo' : ''}" ${club().logo ? `style="background-image:url(${club().logo})"` : ''}>${club().logo ? '' : club().short}</span>
 <h2 class="h3">Installer l'appli du club</h2><p class="muted">Sur iPhone, les notifications (messages, convocations, scores en direct) n'arrivent que si l'appli est ajoutée à l'écran d'accueil${iosTropAncien() ? ', avec iOS 16.4 ou plus récent' : ''}. Ça prend dix secondes :</p>
 <ol class="ig-steps">${
   iosTropAncien()
     ? `<li class="ig-maj"><span class="ig-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><span>D'abord, mets l'iPhone à jour : <b>Réglages</b>, <b>Général</b>, <b>Mise à jour logicielle</b> (iOS ${iosVersion().join('.')} aujourd'hui, il faut 16.4 au moins).</span></li>`
     : ''
 }<li><span class="ig-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Touche le bouton <b>Partager</b> en bas de Safari.</span></li>
 <li><span class="ig-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><span>Fais défiler et choisis <b>Sur l'écran d'accueil</b>.</span></li>
 <li><span class="ig-ic">${ic('check')}</span><span>Touche <b>Ajouter</b>, puis ouvre l'appli depuis son icône.</span></li>
 <li><span class="ig-ic">${ic('bell')}</span><span>Dans <b>Profil</b>, « Mes notifications » : touche <b>Activer</b>, puis <b>M'envoyer une notification d'essai</b>.</span></li></ol>
 <div class="ig-demo" aria-hidden="true"><span class="ig-bar"><i></i><i class="hl"></i><i></i></span><span class="ig-arrow"><svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span></div>
 <button class="btn full ghost" data-a="installLater">Plus tard</button></div></div>`;
  $('layer').appendChild(d);
}
A.installLater = () => {
  try {
    localStorage.setItem('club-install-later', '1');
  } catch (e) {}
  closeSheet();
};
A.installHelp = () => installGuide(true);
setTimeout(() => installGuide(false), 600);

/* ---------- fond de l'appli : motif fixe au choix (points, quadrillage, diagonales, uni), mémorisé ---------- */
const MOTIFS = [
  ['dots', 'Points'],
  ['grid', 'Quadrillage'],
  ['stripes', 'Diagonales'],
  ['plain', 'Uni'],
  ['ram-padel', 'Padel'],
  ['ram-tennis', 'Tennis'],
  ['ram-mixte', 'Padel &amp; Tennis']
];
function setMotif(k) {
  if (!MOTIFS.some(m => m[0] === k)) k = 'dots';
  S.motif = k;
  document.documentElement.dataset.motif = k;
  try {
    localStorage.setItem('club-motif', k);
  } catch (e) {}
}
/* le système passe du jour à la nuit : on suit, si l'adhérent a choisi « Système » */
if (window.matchMedia)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (S.mode === 'systeme') {
      setTheme(S.club);
      render(true);
    }
  });
/* style de l'interface : épuré, street dosé (par défaut) ou full street, comme /Pista */
function setUStyle(v) {
  S.ustyle = v || '';
  if (S.ustyle) document.documentElement.dataset.style = S.ustyle;
  else delete document.documentElement.dataset.style;
  try {
    localStorage.setItem('club-style', S.ustyle);
  } catch (e) {}
}
try {
  setUStyle(localStorage.getItem('club-style') || '');
} catch (e) {
  setUStyle('');
}
/* forme des coins : droits (par défaut) ou arrondis, comme /Pista et /Dojo */
function setCoins(v) {
  S.coins = v === 'arrondis' ? 'arrondis' : '';
  if (S.coins) document.documentElement.dataset.coins = S.coins;
  else delete document.documentElement.dataset.coins;
  try {
    localStorage.setItem('club-coins', S.coins);
  } catch (e) {}
}
try {
  setCoins(localStorage.getItem('club-coins') || '');
} catch (e) {
  setCoins('');
}
A.coins = d => {
  setCoins(d.k);
  render(true);
};
A.ustyle = d => {
  setUStyle(d.k);
  render(true);
};
/* équipes : filtrer le fil des rencontres par équipe */
A.recTeam = d => {
  S.recTeam = d.k || '';
  render(true);
};
/* fond par défaut des nouveaux adhérents : le motif /RAM padel et tennis */
try {
  setMotif(localStorage.getItem('club-motif') || 'ram-mixte');
} catch (e) {
  setMotif('ram-mixte');
}
A.motif = d => {
  setMotif(d.k);
  render(true);
};

/* ---------- retour en arrière : glisser depuis le bord gauche vers la droite (sauf sur les écrans principaux) ---------- */
(function () {
  let x0 = 0,
    y0 = 0,
    t0 = 0,
    dx = 0,
    on = false,
    lock = false;
  const els = () => [$('main'), $('top'), $('foot')].filter(Boolean),
    ph = $('phone');
  const move = v => {
    els().forEach(e => (e.style.transform = v ? `translateX(${v}px)` : ''));
  };
  const reset = () => {
    els().forEach(e => e.classList.remove('swipe-back', 'swipe-done'));
    move(0);
  };
  document.addEventListener(
    'touchstart',
    e => {
      // /Dojo : ce geste ouvre le menu (comme /Pista), il ne revient pas en arrière
      if (window.RAM_APP === 'coach' || e.touches.length !== 1 || !S.stack.length || $('sheet')) return;
      const t = e.touches[0],
        r = ph.getBoundingClientRect();
      if (t.clientX - r.left > 28) return;
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = Date.now();
      dx = 0;
      on = true;
      lock = false;
    },
    { passive: true }
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (!on) return;
      const t = e.touches[0],
        ddx = t.clientX - x0,
        ddy = t.clientY - y0;
      if (!lock) {
        if (Math.abs(ddy) > Math.abs(ddx) && Math.abs(ddy) > 8) {
          on = false;
          return;
        }
        if (ddx < 8) return;
        lock = true;
        els().forEach(el => el.classList.add('swipe-back'));
      }
      dx = Math.max(0, ddx);
      move(dx);
      e.preventDefault();
    },
    { passive: false }
  );
  document.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    if (!lock) return;
    const w = ph.clientWidth,
      fast = dx > 40 && dx / (Date.now() - t0) > 0.5;
    els().forEach(el => {
      el.classList.remove('swipe-back');
      el.classList.add('swipe-done');
    });
    if (dx > w * 0.33 || fast) {
      move(w);
      setTimeout(() => {
        reset();
        S.dir = 0;
        S.stack.pop();
        render();
        try {
          navigator.vibrate && navigator.vibrate(8);
        } catch (_) {}
      }, 180);
    } else {
      move(0);
      setTimeout(reset, 190);
    }
  });
  document.addEventListener('touchcancel', () => {
    if (on) {
      on = false;
      reset();
    }
  });
})();

/* ---------- actualiser en tirant vers le bas (comme Instagram) ----------
   Tout en haut d'une page, tirer vers le bas fait apparaître un indicateur de chargement sous la barre du haut ;
   au-delà du seuil, l'appli recharge le club depuis le serveur. */
(function () {
  const ph = $('phone'),
    m = $('main'),
    sp = document.createElement('div');
  sp.className = 'ptr';
  sp.setAttribute('aria-hidden', 'true');
  sp.innerHTML = '<i></i>';
  ph.appendChild(sp);
  let y0 = 0,
    x0 = 0,
    d = 0,
    on = false,
    lock = false,
    busy = false;
  const MAX = 96,
    GO = 64;
  const show = v => {
    const t = $('top').offsetHeight;
    sp.style.top = t + 'px';
    sp.style.opacity = Math.min(1, v / GO);
    sp.style.transform = `translate(-50%,${v / 2 - 17}px)`;
    sp.firstChild.style.transform = `rotate(${v * 4}deg)`;
    m.style.transform = v ? `translateY(${v}px)` : '';
  };
  const end = () => {
    m.classList.add('ptr-back');
    sp.classList.add('ptr-back');
    show(0);
    setTimeout(() => {
      m.classList.remove('ptr-back');
      sp.classList.remove('ptr-back', 'spin');
    }, 260);
  };
  m.addEventListener(
    'touchstart',
    e => {
      if (busy || e.touches.length !== 1 || m.scrollTop > 0 || $('sheet')) return;
      y0 = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      d = 0;
      on = true;
      lock = false;
    },
    { passive: true }
  );
  m.addEventListener(
    'touchmove',
    e => {
      if (!on) return;
      const dy = e.touches[0].clientY - y0,
        dx = e.touches[0].clientX - x0;
      if (!lock) {
        if (Math.abs(dx) > Math.abs(dy) || dy < 0 || m.scrollTop > 0) {
          on = false;
          return;
        }
        if (dy < 8) return;
        lock = true;
      }
      d = Math.min(MAX, dy * 0.6);
      show(d);
      e.preventDefault();
    },
    { passive: false }
  );
  m.addEventListener('touchend', async () => {
    if (!on) return;
    on = false;
    if (!lock) return;
    if (d < GO) {
      end();
      return;
    }
    busy = true;
    sp.classList.add('spin');
    show(GO);
    try {
      navigator.vibrate && navigator.vibrate(10);
    } catch (_) {}
    const t0 = Date.now();
    let ok = false;
    try {
      ok = window.ramRefresh ? await window.ramRefresh() : false;
    } catch (_) {}
    await new Promise(r => setTimeout(r, Math.max(0, 600 - (Date.now() - t0)))); // l'indicateur tourne au moins un instant
    busy = false;
    end();
    if (!window.RAM || !RAM.live) toast('Démonstration : rien à actualiser');
  });
  m.addEventListener('touchcancel', () => {
    if (on) {
      on = false;
      end();
    }
  });
})();

/* téléphone : la bande d'onglets sous l'en-tête défile ; un fondu marque le côté où il en reste (classes plus-g / plus-d,
   lues par club.css) et l'onglet actif est ramené en vue */
function segHint(seg) {
  const maj = () => {
    seg.classList.toggle('plus-d', seg.scrollLeft + seg.clientWidth < seg.scrollWidth - 2);
    seg.classList.toggle('plus-g', seg.scrollLeft > 14);
  };
  if (!seg._hint) {
    seg._hint = 1;
    seg.addEventListener('scroll', maj, { passive: true });
  }
  const on = seg.querySelector('[aria-selected="true"]');
  if (
    on &&
    seg.scrollWidth > seg.clientWidth &&
    (on.offsetLeft < seg.scrollLeft || on.offsetLeft + on.offsetWidth > seg.scrollLeft + seg.clientWidth)
  )
    seg.scrollLeft = Math.max(0, on.offsetLeft - 24);
  maj();
  setTimeout(maj, 300);
}
/* ---------- version ordinateur, comme /Pista : bas du menu (mode jour/nuit, profil, sortie) et titre du sous-menu ---------- */
function ramRail(title, sub) {
  let rb = $('rbot');
  if (!rb) {
    rb = document.createElement('div');
    rb.id = 'rbot';
    rb.className = 'rbot';
    $('phone').appendChild(rb);
  }
  const dk = effDark(),
    me = ME(),
    cur = S.tab === 'me' && !S.stack.length;
  rb.innerHTML = `<i class="sep"></i><button data-a="ramMode">${ic(dk ? 'sun' : 'moon')}<span>${dk ? 'Mode jour' : 'Mode nuit'}</span></button><button data-a="tab" data-t="me" ${cur ? 'aria-current="page"' : ''}>${M[me] ? av(me, 'sm') : ic('user')}<span>Profil</span></button><button data-a="logout">${ic('logout')}<span>Sortir</span></button>`;
  const seg = $('main').querySelector(':scope > .seg:not(.haut)');
  if (seg && !seg.querySelector('.segt'))
    seg.insertAdjacentHTML(
      'afterbegin',
      `<div class="segt"><span>${sub || esc(club().name)}</span><b>${title || ''}</b></div>`
    );
  $('phone').classList.remove('subfold');
}
/* grand écran : le sous-menu reste toujours déplié (plus de bouton pour le replier) ; l'ancien choix est oublié */
try {
  localStorage.removeItem('club-subfold');
} catch (e) {}
// le nouveau thème s'ouvre en cercle depuis le bouton touché (club/mouvement.js, lot V4)
A.ramMode = () =>
  (window.ramRevele || (f => f()))(() => {
    S.mode = effDark() ? 'jour' : 'nuit';
    try {
      localStorage.setItem('club-mode', S.mode);
    } catch (e) {}
    setTheme(S.club);
    render(true);
  });
/* réglage du profil : jour, nuit ou système (les couleurs, elles, restent celles choisies par le bureau) */
A.mode = d => {
  S.mode = d.k || 'systeme';
  try {
    localStorage.setItem('club-mode', S.mode);
  } catch (e) {}
  setTheme(S.club);
  render(true);
};
/* sortir : on se déconnecte et on arrive sur la page de connexion de /Buvette */
A.logout = () => {
  if (window.RAM && RAM.cacheClear) RAM.cacheClear(); // plus rien du club sur cet appareil
  fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    .catch(() => {})
    .then(() => {
      try {
        localStorage.removeItem('ram-club');
      } catch (e) {}
      location.href = (location.pathname.startsWith('/club/') ? '/club/' : '/') + 'connexion';
    });
};
/* Curseur de la barre du bas : replacé une fois la page et les polices chargées (au tout premier affichage, les cases
   n'avaient pas encore leur largeur finale et le curseur restait plus étroit que sa case) */
(() => {
  const recaler = () => {
    const t = $('tabs');
    if (t && !t.classList.contains('drag')) pillTo(t.querySelector('[aria-current]'), false, true);
  };
  // rotation, fenêtre redimensionnée : la pastille se recale sans glisser
  // (seulement si la largeur change : sur téléphone, la barre d'adresse qui se replie ne compte pas)
  let large = innerWidth;
  addEventListener('resize', () => innerWidth !== large && ((large = innerWidth), recaler()));
  addEventListener('load', () => [0, 400].forEach(d => setTimeout(recaler, d)));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(recaler);
})();
