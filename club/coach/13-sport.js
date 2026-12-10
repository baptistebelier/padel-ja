/* =========================================================================
   /Dojo · direction artistique « sport » (maquette Figma validée le 10/12/2026)
   Noir, lime #C6FF34 pour agir, violet #7F3AED pour l'information.
   Active par défaut ; ?da=0 revient à l'ancien style (choix mémorisé sur l'appareil), ?da=1 y revient.
   Ce fichier : couleurs jour / nuit, les 9 fonds au choix, et la suppression immédiate avec « Annuler » 5 s.
   Le dessin des éléments est dans dojo-sport.css.
   ========================================================================= */
const DA_SPORT = document.documentElement.dataset.da === 'sport';

/* couleurs de la maquette (variables Figma « Dojo · DA sport », modes Jour et Nuit) */
const SPORT = {
  false: {
    bg: '#EEEAE2',
    card: '#FFFFFF',
    card2: '#F4F0E8',
    field: '#FFFFFF',
    off: '#DDD6C8',
    line: '#DDD6C8',
    fg: '#0B0B0B',
    muted: '#5C574E',
    ink: '#0B0B0B',
    accent: '#4F6200',
    onAccent: '#FFFFFF',
    second: '#7F3AED',
    secondPale: '#E9DFFC',
    nav: '#000000',
    navIcone: '#8C8C88',
    navCurseur: '#C6FF34',
    navActif: '#000000',
    navLogo: '#E0F50A'
  },
  true: {
    bg: '#0A0A0B',
    card: '#17171A',
    card2: '#202024',
    field: '#141416',
    off: '#2C2C31',
    line: '#2C2C31',
    fg: '#F3F3EE',
    muted: '#A5A5A0',
    ink: '#000000',
    accent: '#C6FF34',
    onAccent: '#0B0B0B',
    second: '#A47BF7',
    secondPale: '#2B2140',
    nav: '#C6FF34',
    navIcone: '#4A5C00',
    navCurseur: '#000000',
    navActif: '#A47BF7',
    navLogo: '#0B0B0B'
  }
};
const LIME = '#C6FF34';

if (DA_SPORT) {
  const themeClub = setTheme;
  // les couleurs du club restent réglées par setTheme, puis la palette sport les remplace pour /Dojo
  setTheme = function (i) {
    themeClub(i);
    const dk = effDark(),
      p = SPORT[dk],
      r = document.documentElement.style,
      set = (k, v) => r.setProperty('--' + k, v);
    ['bg', 'card', 'card2', 'field', 'off', 'line', 'fg', 'muted', 'ink'].forEach(k => set(k, p[k]));
    set('accent', p.accent);
    set('on-accent', p.onAccent);
    set('accent-bg', LIME);
    set('on-accent-bg', '#0B0B0B');
    set('accent2', p.second);
    set('kick', p.second);
    set('hero', '#0B0B0B');
    set('on-hero', '#F3F3EE');
    set('hero-sh', LIME);
    set('menu', p.nav);
    set('menu2', dk ? '#A8DB1F' : '#141416');
    set('on-menu', dk ? '#0B0B0B' : '#F3F3EE');
    set('menu-act', p.navCurseur);
    set('on-menu-act', p.navActif);
    set('sp-second', p.second);
    set('sp-second-pale', p.secondPale);
    set('sp-nav-icone', p.navIcone);
    set('sp-nav-logo', p.navLogo);
    set('stage', dk ? '#050506' : p.line);
    r.colorScheme = dk ? 'dark' : 'light';
    document.documentElement.dataset.nuit = dk ? '1' : '0';
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.content = p.bg;
  };
  try {
    setTheme(S.club);
  } catch (e) {}

  /* fonds au choix (maquette « Fond / Arrière-plan ») : chaque enseignant choisit le sien */
  MOTIFS.splice(
    0,
    MOTIFS.length,
    ['lueurs', 'Lueurs'],
    ['trame', 'Trame BD'],
    ['dots', 'Pointillé'],
    ['bloc', 'Bloc-notes'],
    ['papier', 'Papier'],
    ['terrain', 'Terrain'],
    ['ram-padel', 'Illustrations'],
    ['rayures', 'Rayures'],
    ['topo', 'Topographie'],
    ['plain', 'Uni']
  );
  // fond mémorisé à part (clé dojo-fond) : l'ancien choix de /Buvette ne s'applique pas ; Lueurs par défaut
  setMotif = k => {
    if (!MOTIFS.some(m => m[0] === k)) k = 'lueurs';
    S.motif = k;
    document.documentElement.dataset.motif = k;
    try {
      localStorage.setItem('dojo-fond', k);
    } catch (e) {}
  };
  let mo = 'lueurs';
  try {
    mo = localStorage.getItem('dojo-fond') || 'lueurs';
  } catch (e) {}
  setMotif(mo);

  /* topographie : courbes de niveau dessinées une fois, posées en masque (la couleur suit le jour et la nuit) */
  (function () {
    const anneaux = (cx, cy, n, pas, gr) => {
      let d = '';
      for (let k = 1; k <= n; k++) {
        const r0 = k * pas;
        let s = '';
        for (let a = 0; a <= 72; a++) {
          const t = (a / 72) * Math.PI * 2,
            w =
              1 +
              0.12 * Math.sin(3 * t + k * 0.6 + gr) +
              0.07 * Math.sin(5 * t - k * 0.4) +
              0.04 * Math.cos(7 * t + gr);
          s +=
            (a ? 'L' : 'M') +
            (cx + Math.cos(t) * r0 * w * 1.12).toFixed(1) +
            ' ' +
            (cy + Math.sin(t) * r0 * w * 0.9).toFixed(1);
        }
        d += s + 'Z';
      }
      return d;
    };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 1440 960"><path fill="none" stroke="#000" stroke-width="1.6" d="${anneaux(1150, 180, 9, 30, 0.3)}${anneaux(260, 760, 9, 28, 1.7)}${anneaux(760, 520, 9, 26, 2.9)}"/></svg>`;
    document.documentElement.style.setProperty('--sp-topo', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  })();

  /* suppression : immédiate, avec « Annuler » pendant 5 s (plus de fenêtre de confirmation).
     L'ancienne fenêtre est préparée sans être montrée, pour reprendre exactement son bouton de confirmation ;
     la suppression réelle part au bout des 5 s, ou aussitôt si l'appli se ferme. */
  const SUPPR = [
    ['coGrpDel', 'coGrpDelOk', 'Groupe supprimé, formules et paiements gardés'],
    ['coChanDel', 'coChanDelOk', 'Discussion supprimée'],
    ['coLvlDel', 'coLvlDelOk', 'Niveau supprimé'],
    ['coPickDelF', 'coPickDelFOk', 'Formule supprimée'],
    ['coAnnSuppr', 'coAnnSupprOk', 'Supprimé']
  ];
  let attente = null;
  const valider = () => {
    if (!attente) return;
    const a = attente;
    attente = null;
    clearTimeout(a.t);
    if (a.el) a.el.classList.remove('sp-parti');
    A[a.ok](a.d, a.btn);
  };
  window.addEventListener('pagehide', valider);
  // pour les tests d'écran : valider tout de suite la suppression en attente
  window.spValiderSuppression = valider;
  SUPPR.forEach(([del, ok, msg]) => {
    const ouvrir = A[del];
    if (typeof ouvrir !== 'function' || typeof A[ok] !== 'function') return;
    A[del] = (d, el) => {
      valider();
      const layer = $('layer');
      ouvrir(d, el);
      const btn = layer.querySelector(`#sheet [data-a="${ok}"]`);
      // pas de fenêtre de confirmation (cas particulier) : on garde le fonctionnement d'origine
      if (!btn) return;
      const dd = Object.assign({}, btn.dataset);
      closeSheet();
      const ligne = el && !el.closest('#sheet') && el.closest('.item, .cokv, .card .row, li, tr, .co-ann, .colvl');
      if (ligne) ligne.classList.add('sp-parti');
      const moi = { ok, d: dd, btn, el: ligne };
      moi.t = setTimeout(() => attente === moi && valider(), 5000);
      attente = moi;
      toast(msg, () => {
        if (attente !== moi) return;
        clearTimeout(moi.t);
        attente = null;
        if (ligne) ligne.classList.remove('sp-parti');
      });
    };
  });
}
