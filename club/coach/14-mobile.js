/* /Dojo — coach/14-mobile.js : version téléphone (moins de 768 px).
   Maquettes Figma « Mobile · Dojo · Onglets » et « Mobile · Dojo · Détails » (11/12/2026), avec les règles de Baptiste du 13/12
   (barre flottante à pictos seuls et curseur rond qu'on fait glisser, marges réduites, pas de contour sur la navigation).
   - barre du bas : Aujourd'hui, Planning, Élèves, Messages, Plus (Groupes, Statistiques, Tableau, Bilans et paiements, Réglages) ;
   - en-tête : « + » et la cloche (la roue des Réglages passe dans « Plus ») ;
   - tableau de bord : Aujourd'hui / Statistiques / Tableau en sélecteur de vue (segments) ;
   - fiche élève et fiche de groupe : toutes les rubriques l'une sous l'autre, avec un sommaire collant en puces ;
   - menu « Nouveau » en tuiles.
   À 768 px et plus, rien ne change : chaque retouche vérifie coTel() au moment de l'affichage. */
const coTel = () => matchMedia('(max-width: 767px)').matches;
if (UI2) {
  /* ---------- barre du bas ---------- */
  const TEL_PLUS = ['clubs', 'asuivi', 'me'];
  const TEL_TOUT = TABBAR.slice();
  const telBarre = () => {
    const tel = coTel(),
      sans = TEL_TOUT.filter(x => x[0] !== 'plus');
    // téléphone : « Plus » après Messages ; Groupes reste dans la liste (page connue) mais sans bouton (masqué par la feuille)
    const l = tel
      ? [
          ...sans.filter(x => ['today', 'planning', 'eleves', 'msgs'].includes(x[0])),
          ['plus', 'plus3', 'Plus'],
          ...sans.filter(x => !['today', 'planning', 'eleves', 'msgs'].includes(x[0]))
        ]
      : sans;
    TABBAR.splice(0, TABBAR.length, ...l);
  };
  // picto « Plus » : trois traits (menu)
  I.plus3 = '<path d="M4 7h16M4 12h16M4 17h16"/>';
  const telRendu = render;
  render = function () {
    telBarre();
    return telRendu.apply(this, arguments);
  };
  const telActif = window.tabActif;
  window.tabActif = () => {
    const k = telActif ? telActif() : S.tab;
    return coTel() && TEL_PLUS.includes(k) ? 'plus' : k;
  };
  const telTab = A.tab;
  A.tab = (d, el) => {
    if (d && d.t === 'plus') return A.telPlus();
    return telTab(d, el);
  };
  /* « Plus » : les autres sections de /Dojo, en tuiles (maquette « Panneau · Menu Plus ») */
  A.telPlus = () => {
    const tuile = (t, i, nom, sous) =>
      `<button class="teltuile" data-a="telVa" data-t="${t}"><span class="teltic">${ic(i)}</span><b>${nom}</b><span class="muted small">${sous}</span></button>`;
    const n = GROUPS.length;
    sheet(
      'Plus',
      `<div class="body telplus"><p class="muted small telsous">Les autres sections de /Dojo</p><div class="teltuiles">${tuile('clubs', 'club', 'Groupes', n ? plural(n, 'groupe') : 'Tes groupes et tes clubs')}${tuile('dash', 'chart', 'Statistiques', 'Séances, heures, présence')}${tuile('tableau', 'kanban', 'Tableau', 'Les tâches à suivre')}${tuile('asuivi', 'euro', 'Bilans et paiements', 'Cycles, bilans, règlements')}</div><div class="menu"><button data-a="telVa" data-t="me">${ic('gear')}<span class="grow"><b>Réglages</b><br><span class="muted small">Profil, formules, agenda</span></span>${ic('back')}</button><button data-a="telMode">${ic('moon')}<span class="grow">Mode jour / nuit</span></button></div><button class="btn ghost full" data-a="telSortir">${ic('logout')}Se déconnecter</button></div>`
    );
    // le curseur revient sur la page ouverte : « Plus » n'est pas une page
    pillTo($('tabs').querySelector('[aria-current]'));
  };
  A.telVa = d => {
    closeSheet();
    S.stack = [];
    telTab({ t: d.t });
  };
  A.telMode = () => {
    closeSheet();
    A.ramMode();
  };
  A.telSortir = () => {
    closeSheet();
    A.logout();
  };
  /* le passage de 767 à 768 px (rotation, fenêtre) réaffiche la page sous sa bonne forme */
  matchMedia('(max-width: 767px)').addEventListener('change', () => {
    if (!$('sheet')) render(true);
  });

  /* ---------- après chaque affichage : en-tête et sélecteur de vue ---------- */
  const telRail = ramRail;
  ramRail = function (t, sub) {
    telRail(t, sub);
    if (!coTel()) return;
    const top = $('top');
    // Réglages : dans « Plus » (la roue quitte l'en-tête)
    if (top) top.querySelectorAll('.u2gear').forEach(b => b.remove());
    // Aujourd'hui / Statistiques / Tableau : un sélecteur de vue en segments, pas des intercalaires
    const sous = document.querySelector('#main > .u2sous');
    if (sous) {
      sous.className = 'r-tabs telvue';
      sous.removeAttribute('data-onglets');
      sous.querySelectorAll('[data-onglet]').forEach(b => b.removeAttribute('data-onglet'));
    }
  };

  /* ---------- Planning, vue Semaine : une bande de jours, puis l'agenda jour par jour (maquette « Planning ») ----------
     La grille à 7 colonnes horaires était illisible à 390 px (noms coupés lettre à lettre) : chaque jour devient une liste
     de cartes (séances, puis créneaux et cours ouverts), un toucher sur un jour de la bande y amène. */
  /* carte compacte d'une séance : début et fin à gauche ; le groupe, le lieu et les élèves à droite */
  const telSes = x => {
    const { g, d } = x,
      cx = isCx(g, d),
      du = hMin(hAt(g, d)),
      st = coStu(g),
      loc = (g.loc || {})[d] || g.defLoc || 'En salle',
      avs = st.length
        ? `<span class="telsav">${st
            .slice(0, 6)
            .map(k => coAv(k, 'sm'))
            .join('')}<span class="muted small">${plural(st.length, 'élève')}</span></span>`
        : '';
    return `<button class="card telses${cx ? ' cx' : ''}" data-a="open" data-v="seance" data-id="${sesKey(g, d)}"><span class="telsh"><b>${esc(hAt(g, d))}</b><span>${hMinTxt(du + durMin(durAt(g, d)))}</span></span><span class="telsb"><span class="nm">${esc(g.name)}${cx ? ' <span class="tag cost cx">Annulée</span>' : ''}</span><span class="muted small telsl">${ic('pin')}${esc(loc)}</span>${avs}</span><span class="telsc">${ic('back')}</span></button>`;
  };
  const TEL_J = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const telPlan = V.planning;
  V.planning = (...a) => {
    const h = telPlan(...a);
    if (!coTel() || (S.pl.v || 'semaine') !== 'semaine' || S.stack.length) return h;
    const t = document.createElement('template');
    t.innerHTML = h;
    const grille = t.content.querySelector('.cowg');
    if (!grille) return h;
    const from = monday(S.pl.w),
      jours = Array.from({ length: 7 }, (_, i) => isoIn(i, from)),
      l = coSessions(from, isoIn(6, from), '', 1),
      bande = jours
        .map((d, i) => {
          const n = l.filter(x => x.d === d && !isCx(x.g, x.d)).length;
          return `<button class="teljb${d === TODAY ? ' today' : ''}" data-a="telJour" data-d="${d}" aria-label="${TEL_J[new Date(d + 'T12:00').getDay()]} ${+d.slice(8)}${n ? ', ' + plural(n, 'séance') : ''}"><span>${['L', 'M', 'M', 'J', 'V', 'S', 'D'][i]}</span><b>${+d.slice(8)}</b><i${n ? ' class="on"' : ''}></i></button>`;
        })
        .join(''),
      agenda = jours
        .map(d => {
          const ses = l
              .filter(x => x.d === d)
              .sort((p, q) => hMin(hAt(p.g, p.d)) - hMin(hAt(q.g, q.d)))
              .map(telSes)
              .join(''),
            crs = typeof crCartes === 'function' ? crCartes(d) : '',
            quand =
              d === TODAY
                ? '<span class="tag ok">Aujourd’hui</span>'
                : d < TODAY
                  ? '<span class="muted small">Passé</span>'
                  : '';
          return `<section class="teljour" id="tel-j-${d}"><h3 class="teljt">${TEL_J[new Date(d + 'T12:00').getDay()]} ${+d.slice(8)}${quand}</h3>${
            ses || crs
              ? `<div class="stack">${ses}${crs ? `<div class="card colist">${crs}</div>` : ''}</div>`
              : `<p class="muted small telrien">Pas de cours</p>`
          }</section>`;
        })
        .join('');
    const box = document.createElement('div');
    box.className = 'telagenda';
    box.innerHTML = `<div class="teljbs" role="group" aria-label="Jours de la semaine">${bande}</div>${agenda}`;
    grille.replaceWith(box);
    const d = document.createElement('div');
    d.append(t.content);
    return d.innerHTML;
  };
  A.telJour = d => {
    const s = document.getElementById('tel-j-' + d.d);
    if (s)
      s.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
  };

  /* ---------- fiches en une page, avec un sommaire collant (fiche élève, fiche de groupe) ---------- */
  const telCorps = (h, sel) => {
    const t = document.createElement('template');
    t.innerHTML = h;
    return t.content.querySelector(sel);
  };
  const telFiche = (tete, parts, lbl) =>
    `<div class="pad u2f telfiche">${tete}<nav class="telsom" aria-label="${lbl}">${parts
      .map(
        (p, i) =>
          `<button class="chip" data-a="telAncre" data-k="${p.k}"${i ? '' : ' aria-current="true"'}>${ic(p.i)}${p.l}</button>`
      )
      .join('')}</nav>${parts
      .map(
        p =>
          `<section class="telpart" id="tel-${p.k}" aria-labelledby="tel-${p.k}-t"><h2 class="telh" id="tel-${p.k}-t">${ic(p.i)}${p.l}</h2>${p.corps}</section>`
      )
      .join('')}</div>`;
  const TEL_EL = [
    ['fiche', 'Fiche', 'user'],
    ['histo', 'Séances', 'cal'],
    ['prog', 'Progression', 'ladder'],
    ['suivi', 'Échanges', 'chat'],
    ['saison', 'Saison', 'retro']
  ];
  const telEleve = V.eleve;
  V.eleve = id => {
    if (!coTel()) return telEleve(id);
    const garde = S.elTab;
    let tete = '';
    const parts = [];
    try {
      for (const [k, l, i] of TEL_EL) {
        if (k === 'saison' && typeof retroVue !== 'function') continue;
        S.elTab = k;
        const h = telEleve(id),
          c = telCorps(h, '.u2fb');
        if (!tete) {
          const f = telCorps(h, '.u2fiche');
          tete = f ? f.outerHTML : '';
        }
        if (c) parts.push({ k, l, i, corps: `<div class="card u2fb">${c.innerHTML}</div>` });
      }
    } finally {
      S.elTab = garde;
    }
    if (!parts.length) return telEleve(id);
    return telFiche(tete, parts, 'Rubriques de la fiche');
  };
  const TEL_GR = [
    ['seances', 'Séances', 'cal'],
    ['eleves', 'Élèves', 'users'],
    ['formule', 'Formule', 'euro'],
    ['discussion', 'Discussion', 'chat'],
    ['reglages', 'Réglages', 'gear']
  ];
  const telGroupe = V.cgroupe;
  V.cgroupe = id => {
    if (!coTel() || !grp(id)) return telGroupe(id);
    const garde = S.grTab;
    let tete = '';
    const parts = [];
    try {
      for (const [k, l, i] of TEL_GR) {
        S.grTab = k;
        const h = telGroupe(id),
          c = telCorps(h, '.u2gb');
        if (!tete) {
          const f = telCorps(h, '.u2gh');
          tete = f ? f.outerHTML : '';
        }
        if (c) parts.push({ k, l, i, corps: `<div class="card u2fb u2gb u2gb-${k}">${c.innerHTML}</div>` });
      }
    } finally {
      S.grTab = garde;
    }
    if (!parts.length) return telGroupe(id);
    return telFiche(tete, parts, 'Rubriques du groupe');
  };
  /* une puce du sommaire : la rubrique vient sous le sommaire */
  // pendant le défilement vers la rubrique choisie, sa puce reste allumée ; à l'arrivée, on recale la rubrique sous le sommaire
  // (l'en-tête qui se replie en cours de route peut décaler l'arrivée)
  let telVise = null,
    telViseT = 0;
  const telRecale = () => {
    const k = telVise,
      s = k && document.getElementById('tel-' + k),
      nav = document.querySelector('#main .telsom'),
      m = $('main');
    telVise = null;
    if (!s || !nav) return;
    const ecart = s.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - 12;
    if (Math.abs(ecart) > 4 && m.scrollTop + m.clientHeight < m.scrollHeight - 2) m.scrollTop += ecart;
    telSommaire(k);
  };
  A.telAncre = d => {
    const s = document.getElementById('tel-' + d.k);
    if (!s) return;
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    telVise = d.k;
    telSommaire(d.k);
    s.scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' });
    clearTimeout(telViseT);
    if (calme) telRecale();
    else telViseT = setTimeout(telRecale, 650);
  };
  /* la puce de la rubrique lue s'allume, et reste visible dans le sommaire (qui défile en largeur) */
  function telSommaire(k) {
    const nav = document.querySelector('#main .telsom');
    if (!nav) return;
    nav.querySelectorAll('[data-k]').forEach(b => {
      const on = b.dataset.k === k;
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
      if (on && nav.scrollWidth > nav.clientWidth)
        nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: 'auto' });
    });
  }
  let telLu = null;
  $('main').addEventListener(
    'scroll',
    () => {
      const nav = document.querySelector('#main .telsom');
      if (!nav || telLu || telVise) return;
      telLu = requestAnimationFrame(() => {
        telLu = null;
        const bas = nav.getBoundingClientRect().bottom + 24;
        let k = null;
        document.querySelectorAll('#main .telpart').forEach(s => {
          if (s.getBoundingClientRect().top <= bas) k = s.id.slice(4);
        });
        telSommaire(k || nav.querySelector('[data-k]').dataset.k);
      });
    },
    { passive: true }
  );
}
