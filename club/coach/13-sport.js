/* =========================================================================
   /Dojo · direction artistique « sport » (maquette Figma validée le 10/12/2026)
   Noir, lime #C6FF34 pour agir, violet #7F3AED pour l'information.
   Toujours active depuis le 13/12/2026 (plus de retour à l'ancien style) : coach.html pose <html data-da="sport">.
   Ce fichier : couleurs jour / nuit, les 9 fonds au choix, et la suppression immédiate avec « Annuler » 5 s.
   Le dessin des éléments est dans dojo-sport.css.
   ========================================================================= */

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
    // violet pour l'accent (plus d'olive : revue du 12/12/2026)
    accent: '#7F3AED',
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
    // barre violet très sombre la nuit (60/30/10, 14/12/2026) : le citron ne reste que sur le curseur de l'actif
    nav: '#221A33',
    navIcone: '#B5A9CC',
    navCurseur: '#C6FF34',
    navActif: '#000000',
    navLogo: '#E0F50A'
  }
};
const LIME = '#C6FF34';

// bloc : ses variables restent locales (les scripts du Club partagent leurs variables globales)
{
  const themeClub = setTheme;
  // les couleurs du club restent réglées par setTheme, puis la palette sport les remplace pour /Dojo
  setTheme = function (i) {
    themeClub(i);
    const dk = effDark(),
      p = SPORT[dk],
      r = document.documentElement.style,
      set = (k, v) => r.setProperty('--' + k, v);
    // socle commun (13/12/2026) : fonds, textes, traits, accent, carte « une » et menu viennent des jetons de ds.css
    // (html[data-app="dojo"], jour et nuit selon data-mode) ; on retire les valeurs du club posées par setTheme
    [
      'bg',
      'card',
      'card2',
      'field',
      'off',
      'line',
      'fg',
      'muted',
      'ink',
      'kick',
      'accent-bg',
      'on-accent-bg',
      'hero',
      'on-hero',
      'hero-sh',
      'menu',
      'menu2',
      'on-menu',
      'menu-act',
      'on-menu-act',
      'sp-second',
      'sp-second-pale'
    ].forEach(k => r.removeProperty('--' + k));
    document.documentElement.dataset.mode = dk ? 'nuit' : 'jour';
    set('accent', p.accent);
    set('on-accent', p.onAccent);
    set('accent2', p.second);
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

  /* intensité du fond (Réglages › Apparence) : 0 à 100 %, 45 % = rendu d'origine ; variable --motif-op lue par dojo-sport.css,
     mémorisée sur l'appareil (clé dojo-motif), aperçu en direct quand on bouge le curseur */
  const MOTIF_OP_DEFAUT = 45;
  const motifOp = v => {
    v = Math.max(0, Math.min(100, Math.round(+v / 5) * 5));
    if (isNaN(v)) v = MOTIF_OP_DEFAUT;
    document.documentElement.style.setProperty('--motif-op', String(+(v / MOTIF_OP_DEFAUT).toFixed(4)));
    return v;
  };
  window.dojoMotifOp = () => {
    try {
      const s = localStorage.getItem('dojo-motif');
      if (s !== null && s !== '' && !isNaN(+s)) return motifOp(s);
    } catch (e) {}
    return MOTIF_OP_DEFAUT;
  };
  motifOp(window.dojoMotifOp());
  const montreOp = (inp, v) => {
    inp.value = v;
    inp.style.setProperty('--pct', v + '%');
    inp.setAttribute('aria-valuetext', v + ' %');
    const o = document.getElementById('motifOpVal');
    if (o) o.textContent = v + ' %';
  };
  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'motifOp') montreOp(e.target, motifOp(e.target.value));
  });
  document.addEventListener('change', e => {
    if (!e.target || e.target.id !== 'motifOp') return;
    const v = motifOp(e.target.value);
    montreOp(e.target, v);
    try {
      localStorage.setItem('dojo-motif', String(v));
    } catch (e2) {}
  });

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

  /* ---------- Écrans nettoyés dans Figma (11/12/2026) : la maquette donne la forme, l'appli garde ses données ---------- */

  // picto « lecture » de l'aperçu vidéo
  if (!I.play) I.play = '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>';

  /* Élèves : l'aperçu de l'élève choisi, enrichi (chiffres clés, groupe, prochaine séance, messages non lus) */
  const apercuBase = coElPreview;
  coElPreview = function (k) {
    if (!k || !coWide()) return apercuBase(k);
    const lv = coLvl(k),
      gs = coGroupsOf(k),
      fait = coDone()[k] || { n: 0, h: 0 },
      un = svOf(k).length ? svUnread(k) : 0,
      tel = (M[k] && M[k].tel) || (coEl(k) || {}).tel,
      mail = (M[k] && M[k].mail) || (coEl(k) || {}).mail,
      prochaine = gs
        .flatMap(g => coDates(g, TODAY, isoIn(45)).map(d => ({ g, d })))
        .filter(x => !isCx(x.g, x.d))
        .sort((a, b) => a.d.localeCompare(b.d) || hMin(hAt(a.g, a.d)) - hMin(hAt(b.g, b.d)))[0],
      chiffre = (n, l) => `<div class="spchif"><b>${n}</b><span>${l}</span></div>`,
      compte = M[k]
        ? ''
        : (coEl(k) || {}).ramU
          ? '<span class="tag">Compte /RAM</span>'
          : '<span class="tag">Sans compte</span>';
    let h = `<div class="card coprev spprev"><div class="row" style="gap:12px">${coAv(k, 'lg')}<span class="grow"><span class="h3">${esc(svName(k))}</span><br>${lv ? `<span class="tag ac">Niv ${esc(String(lv.n))}${lv.name ? ' · ' + esc(lv.name) : ''}</span> ` : ''}${compte}</span></div>`;
    h += `<div class="spchifs">${chiffre(fait.n, fait.n > 1 ? 'séances' : 'séance')}${chiffre(fr(fait.h), 'heures')}${chiffre(un, un > 1 ? 'messages' : 'message')}</div>`;
    if (gs.length)
      h += `<button class="spsous" data-a="open" data-v="cgroupe" data-id="${gs[0].id}"><span class="kick">${gs.length > 1 ? 'Groupes' : 'Groupe'}</span><b>${gs.map(g => esc(g.name)).join(' · ')}</b><span class="muted small">${coSlot(gs[0])} · ${esc(gs[0].dur)}</span></button>`;
    if (prochaine)
      h += `<button class="spsous sprow" data-a="open" data-v="seance" data-id="${sesKey(prochaine.g, prochaine.d)}"><span class="u2d"><b>${esc(DA[new Date(prochaine.d + 'T12:00').getDay()])} ${+prochaine.d.slice(8)}</b><span>${esc(hAt(prochaine.g, prochaine.d))}</span></span><span class="grow"><span class="kick">Prochaine séance</span><br><b>${esc(prochaine.g.name)}</b></span></button>`;
    if (un)
      h += `<button class="spnonlus" data-a="open" data-v="dm" data-id="${k}">${ic('chat')}<span class="grow">${plural(un, 'message non lu', 'messages non lus')}</span>${ic('back')}</button>`;
    h += `<div class="ecacts">${tel ? `<a class="btn ghost" href="tel:${esc(String(tel).replace(/[^+\d]/g, ''))}" aria-label="Appeler">${ic('phone')}</a>` : ''}${mail ? `<a class="btn ghost" href="mailto:${esc(mail)}" aria-label="Écrire un e-mail">${ic('mail')}</a>` : ''}<button class="btn grow" data-a="coOpenEl" data-id="${k}">${ic('doc')}Ouvrir la fiche</button></div>`;
    if (M[k] || svOf(k).length || (coEl(k) || {}).ramU)
      h += `<button class="btn ghost full" data-a="open" data-v="dm" data-id="${k}">${ic('chat')}Écrire à ${esc(svFirst(k))}</button>`;
    if (!M[k])
      h += `<button class="btn ghost full" data-a="coLink" data-id="${k}">${ic('link')}${(coEl(k) || {}).ramU ? 'Changer de compte' : 'Relier à un compte /RAM'}</button>`;
    return h + '</div>';
  };

  /* Planning (semaine) : une séance à plusieurs élèves montre une pile d'avatars et leur nombre, sans liste de noms */
  const elevesBase = coSesEleves;
  coSesEleves = function (g, h, large) {
    const l = coStu(g)
      .slice()
      .sort((a, b) => svName(a).localeCompare(svName(b), 'fr'));
    if (large || l.length < 2) return elevesBase(g, h, large);
    const vus = l.slice(0, 5);
    return `<span class="cogel sppile"><span class="costack">${vus.map(k => coAv(k, 'xs').replace(/ data-pk="[^"]*"/, '')).join('')}${l.length > vus.length ? `<b class="cogplus">+${l.length - vus.length}</b>` : ''}</span><span class="cogn">${plural(l.length, 'élève inscrit', 'élèves inscrits')}</span></span>`;
  };

  /* retouches après chaque affichage */
  const spApres = () => {
    const main = $('main');
    if (!main) return;
    // Aujourd'hui : un seul panneau sous les intercalaires ; « À faire » dans sa sous-boîte, avec son compteur
    if (S.tab === 'today' && !S.stack.length) {
      const bento = main.querySelector('.cobento');
      if (bento) bento.classList.add('sppanneau');
      // le titre est déjà rangé dans sa carte (coMergeHd, coach/7-refonte.js)
      const bloc = main.querySelector('.cobside > .card:has(> .cohd)'),
        titre = bloc && bloc.querySelector(':scope > .cohd');
      if (bloc) {
        bloc.classList.add('spafaire');
        const n = bloc.querySelectorAll(':scope > .item').length;
        if (n && titre && !titre.querySelector('.spcnt'))
          titre.insertAdjacentHTML('beforeend', `<b class="spcnt" aria-label="${plural(n, 'tâche')}">${n}</b>`);
      }
    }
    // Groupes : une carte par club ; chaque groupe en sous-boîte, avec ses élèves et sa prochaine séance
    if (S.tab === 'clubs' && !S.stack.length) {
      const grille = main.querySelector('.cobm > .cogrid2');
      if (grille && !grille.closest('.spclub')) {
        const cartes = [...grille.querySelectorAll(':scope > .cogcard[data-id]')];
        cartes.forEach(c => {
          const g = grp(c.dataset.id);
          if (!g) return;
          const pro = coDates(g, TODAY, isoIn(60)).find(d => !isCx(g, d)),
            grow = c.querySelector('.grow');
          if (pro && grow && !grow.querySelector('.sppro'))
            grow.insertAdjacentHTML(
              'beforeend',
              `<span class="muted small sppro">Prochaine : ${esc(DA[new Date(pro + 'T12:00').getDay()]).toLowerCase()} ${+pro.slice(8)} ${MOIS_C[+pro.slice(5, 7) - 1]}</span>`
            );
          if (!c.querySelector('.spfin'))
            c.insertAdjacentHTML('beforeend', `<span class="spfin">${coStack(coStu(g), 5)}${ic('back')}</span>`);
        });
        const actif = document.querySelector(
            '#subnav .seg button[aria-selected="true"] .lb, #main > .seg button[aria-selected="true"] .lb'
          ),
          nom = actif ? actif.textContent : 'Mes groupes',
          boite = document.createElement('div');
        boite.className = 'card spclub';
        boite.innerHTML = `<h2 class="cohd"><span>${ic('club')}${esc(nom)}</span><b class="sppil">${plural(cartes.length, 'groupe')}</b></h2>`;
        grille.before(boite);
        boite.append(grille);
      }
    }
    // Fiche élève : chiffres clés sous l'identité (séances faites, heures, groupes)
    const fiche = view().v === 'eleve' && main.querySelector('.u2fiche .u2fh');
    if (fiche && !fiche.querySelector('.spchifs')) {
      const k = view().id,
        fait = coDone()[k] || { n: 0, h: 0 },
        ng = coGroupsOf(k).length,
        chiffre = (n, l) => `<div class="spchif"><b>${n}</b><span>${l}</span></div>`,
        fn = fiche.querySelector('.u2fn');
      if (fn)
        fn.insertAdjacentHTML(
          'afterend',
          `<div class="spchifs">${chiffre(fait.n, fait.n > 1 ? 'séances' : 'séance')}${chiffre(fr(fait.h) + ' h', 'de cours')}${chiffre(ng, ng > 1 ? 'groupes' : 'groupe')}</div>`
        );
    }
    // Séance : le thème s'enregistre par un bouton en contour
    const okTheme = main.querySelector('#co-theme > .btn');
    if (okTheme && !okTheme.classList.contains('ghost')) {
      okTheme.classList.add('ghost');
      okTheme.innerHTML = `${ic('check')}Enregistrer`;
    }
    // Discussion : la vidéo d'un élève montre un aperçu 16:9 (il ouvre la vidéo, comme « Voir la vidéo »)
    main.querySelectorAll('.card.svc .grow > a.btn[href]').forEach(a => {
      const grow = a.parentElement;
      if (grow.querySelector('.spvideo')) return;
      const k = grow.querySelector('.kicker'),
        v = document.createElement('a');
      v.className = 'spvideo';
      v.href = a.href;
      v.target = '_blank';
      v.rel = 'noopener';
      v.setAttribute('aria-label', 'Voir la vidéo');
      v.innerHTML = `<span>${ic('play')}</span>`;
      if (k) k.after(v);
      else grow.prepend(v);
    });
    // Statistiques (grand écran) : un seul panneau ; le club et la période passent de l'en-tête à une barre de filtres
    if (S.tab === 'dash' && !S.stack.length) {
      const pad = main.querySelector(':scope > .pad'),
        top = $('top');
      if (pad) pad.classList.add('spstats');
      if (pad && top && coWide() && !pad.querySelector(':scope > .spfiltres')) {
        const barre = document.createElement('div'),
          club = top.querySelector('.cotopclub'),
          periode = top.querySelector('.chips');
        barre.className = 'spfiltres';
        if (club) barre.append(club);
        if (periode) barre.append(periode);
        if (barre.children.length) pad.prepend(barre);
      }
    }
  };
  const renduBase = render;
  render = function () {
    const r = renduBase.apply(this, arguments);
    try {
      spApres();
    } catch (e) {}
    return r;
  };
}
