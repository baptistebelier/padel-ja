/* /Buvette — app/1-affichage.js : Affichage : rendu de l'écran, titres, confirmations, volets.
   Morceau de l'ancien app.js : les fichiers app/*.js se chargent dans l'ordre de leur numéro (voir index.html). */
/* Rendu, actions, formulaires et simulation du direct */
let lastKey = '',
  lastRacine = true,
  lastFoot = '',
  slT,
  toastT;
/* iPhone : après un glissement ou une animation de page, Safari peut ne repeindre que le haut de la zone qui défile
   (le reste de la page reste vide jusqu'au prochain geste) : on force un nouveau dessin */
function repeint() {
  const m = $('main');
  requestAnimationFrame(() => {
    if (m.classList.contains('swipe-back') || m.classList.contains('swipe-done')) return;
    m.style.transform = 'translateZ(0)';
    requestAnimationFrame(() => {
      m.style.transform = '';
      const y = m.scrollTop;
      if (y > 0) {
        m.scrollTop = y - 1;
        m.scrollTop = y;
      }
    });
  });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) repeint();
});
window.addEventListener('pageshow', () => repeint());
function slide(c) {
  const m = $('main');
  m.classList.remove('pg-r', 'pg-l', 'sg-r', 'sg-l');
  void m.offsetWidth;
  m.classList.add(c);
  clearTimeout(slT);
  slT = setTimeout(() => {
    m.classList.remove(c);
    repeint();
  }, 320);
}
const ROLE = {
  wait: 'Nouvel inscrit en attente de validation',
  admin: 'Bureau du club',
  cap: 'Capitaine',
  mem: 'Adhérent et parent',
  coach: 'Enseignante',
  kid: 'Compte jeune'
};
const TITLES = {
  home: () => ['Accueil', 'Le mur du club'],
  chans: () => ['Groupes', club().name],
  agenda: () => [
    'Agenda',
    S.plan.scope === 'me' ? 'Tout ce où je suis inscrit' : 'Cours, parties, événements, tournois'
  ],
  teamarch: () => {
    const [id, s] = view().id.split('|');
    return [teamName(grp(id)), 'Saison ' + s];
  },
  ecole: () => ['École', 'Cours et stages'],
  club: () => ['Le club', 'Saison ' + S.season],
  // administrateur de l'appli (ADMIN_EMAILS) : « Administrateur », jamais « Bureau du club »
  me: () => ['Mon profil', S.super ? 'Administrateur' : ROLE[S.role]],
  admin: () => [isAdmin() ? 'Gérer le club' : S.role === 'coach' ? 'Mes groupes' : 'Mon équipe', 'Édition'],
  list: () => ['Adhérents', club().name],
  actusl: () => ['Actus', club().name],
  comml: () => ['Commissions', club().name],
  reports: () => ['Signalements', 'Modération'],
  journal: () => ['Journal du club', 'Bureau'],
  forms: () => ['Formulaires', club().name],
  jaint: () => [
    ((posts.find(x => x.id === view().id) || {}).title || 'Tournoi interne').replace(/<[^>]*>/g, ''),
    'Tournoi interne'
  ],
  form: () => [
    ((typeof QFORMS !== 'undefined' && QFORMS.find(x => x.id === view().id)) || { title: 'Formulaire' }).title.replace(
      /<[^>]*>/g,
      ''
    ),
    'Formulaire'
  ],
  formres: () => [
    ((typeof QFORMS !== 'undefined' && QFORMS.find(x => x.id === view().id)) || { title: 'Résultats' }).title.replace(
      /<[^>]*>/g,
      ''
    ),
    'Résultats'
  ],
  legal: () => ['Mentions', club().name],
  aide: () => ['Aide', 'Guide de l’appli'],
  post: () => ['Publication', club().name],
  art: () => ['Actus', club().name],
  partners: () => ['Partenaires', club().name],
  partner: () => ['Partenaire', club().name],
  archive: () => ['Archives', 'Saisons précédentes'],
  join: () => ['Adhérents', 'Faire entrer le club']
};
/* position de défilement de chaque page (et de chaque onglet d'une page), retenue tant que l'appli reste ouverte :
   revenir sur le mur après un passage ailleurs ramène là où on était */
const SCROLLS = {};
let lastMk = '';
const subOf = () =>
  S.stack.length
    ? ''
    : S.tab === 'club'
      ? S.clubTab
      : S.tab === 'ecole'
        ? S.ecTab
        : S.tab === 'chans'
          ? S.chanTab
          : S.tab === 'agenda'
            ? S.plan.scope + S.plan.mode
            : S.tab === 'me'
              ? S.meTab || ''
              : '';
/* place du sous-menu sur grand écran, à côté de la zone qui défile (créée au premier dessin) */
function subNav() {
  let n = $('subnav');
  if (!n) {
    n = document.createElement('div');
    n.id = 'subnav';
    $('phone').appendChild(n);
  }
  return n;
}
/* en passant du téléphone à la tablette (rotation de l'iPad), le sous-menu change de place */
matchMedia('(min-width: 1024px)').addEventListener('change', () => typeof S !== 'undefined' && S.tab && render(true));
function render(keep) {
  // un onglet qui n'existe pas dans cette appli (le mur dans /Dojo) : le premier de la barre
  if (!TABBAR.some(x => x[0] === S.tab)) S.tab = TABBAR[0][0];
  const v = view(),
    key = v.v + (v.id || ''),
    main = $('main'),
    // les blocs qui changent de place glissent (club/mouvement.js), seulement quand on reste sur le même écran
    avant = key === lastKey && window.ramAvant ? window.ramAvant(main) : null,
    y = main.scrollTop,
    atEnd = main.scrollHeight - main.clientHeight - y < 80;
  let t, sub;
  if (TITLES[v.v]) [t, sub] = TITLES[v.v]();
  else if (v.v === 'chan') {
    const c = chans.find(c => c.id === v.id) || { name: 'Discussion', desc: 'Supprimée' };
    t = '# ' + c.name;
    sub = c.desc;
  } else if (v.v === 'rec') {
    const r = recs.find(r => r.id === v.id);
    t = teamName(grp(r.tid)) + ' – ' + r.opp;
    sub = r.comp;
  } else if (v.v === 'grp') {
    const g = grp(v.id);
    t = g.name;
    sub = g.sub;
  } else if (v.v === 'ginfo') {
    t = (grp(v.id) || {}).name || 'Groupe';
    sub = 'Groupe d’entraînement';
  } else if (v.v === 'team') {
    const g = grp(v.id);
    t = teamName(g);
    sub = champOf(g).name;
  } else if (v.v === 'champ') {
    t = (CHAMPS.find(c => c.id === v.id) || OLDC.find(c => c.id === v.id) || { name: 'Championnat' }).name;
    sub = 'Championnat';
  } else if (v.v === 'comm') {
    t = COMMS.find(c => c.id === v.id).name;
    sub = club().name;
  } else {
    t = M[v.id].n;
    sub = 'Profil';
  }
  if (typeof favVisit === 'function') favVisit();
  if (key !== lastKey) $('top').classList.remove('hide');
  $('top').innerHTML =
    (S.stack.length ? `<button class="ib" data-a="back" aria-label="Retour">${ic('back')}</button>` : '') +
    (clubLogo() && typeof coGroups !== 'function'
      ? `<img class="toplogo${S.stack.length ? ' sub' : ''}" src="${clubLogo()}" alt="${esc(club().name)}">`
      : '') +
    `<h1>${t}<span class="sub">${sub}</span></h1>${v.v === 'chan' && chans.some(c => c.id === v.id) && typeof chanCfgBtn === 'function' ? chanCfgBtn(chans.find(c => c.id === v.id)) : ''}${typeof favHere === 'function' && favHere() ? `<button class="ib favb" data-a="fav" aria-pressed="${isFav(favHere())}" aria-label="${isFav(favHere()) ? 'Retirer de mes favoris' : 'Ajouter à mes favoris'}">${ic('star')}</button>` : ''}<button class="ib${v.v === 'chan' ? ' nochan' : ''}${typeof fxBellCls === 'function' ? fxBellCls() : ''}" style="${typeof fxBellStyle === 'function' ? fxBellStyle() : ''}" data-a="notifs" aria-label="Notifications">${ic('bell')}${!pending() && NOTIFS.some(n => n.n && nVis(n)) ? '<span class="dot"></span>' : ''}</button>`;
  const strips = '.seg,.chips,.stories,.fpath',
    sx = key === lastKey ? [...main.querySelectorAll(strips)].map(e => e.scrollLeft) : [];
  const oldSeg =
    main.querySelector(':scope > .seg:not(.haut)') || subNav().querySelector(':scope > .seg:not(.seg-out)');
  // même page redessinée (donnée arrivée en direct, présence notée…) : les fiches dépliées (fiche enseignant, « Comment
  // réserver »…) restent comme on les a laissées, au lieu de se refermer juste après les avoir ouvertes
  const ouv = key + '|' + subOf() === lastMk ? [...main.querySelectorAll('details')].map(e => e.open) : [];
  main.innerHTML = pending() && !lockOk(v) ? lockView(v) : V[v.v](v.id);
  main.querySelectorAll(strips).forEach((e, i) => {
    if (sx[i]) e.scrollLeft = sx[i];
  });
  if (ouv.length) {
    const ds = main.querySelectorAll('details');
    ds.forEach((e, i) => {
      if (ds.length === ouv.length) e.open = ouv[i];
      else if (ouv[i]) e.open = true;
    });
  }
  // chemin des cadres (trophées) : à l'ouverture, l'étape en cours au milieu de l'écran
  if (key !== lastKey)
    main.querySelectorAll('.fpath').forEach(e => {
      const c = e.querySelector('.fp-st.now') || [...e.querySelectorAll('.fp-st.got')].pop();
      if (c) e.scrollLeft = Math.max(0, c.offsetLeft + c.offsetWidth / 2 - e.clientWidth / 2);
    });
  const foot = $('foot'),
    tabs = $('tabs'),
    liveRec = v.v === 'rec' && recs.find(r => r.id === v.id).st === 'live',
    fk = key + (liveRec ? 'L' : '');
  /* menu de navigation : caché dans une discussion sur téléphone (la barre de saisie prend sa place), toujours visible avec le menu latéral (ordinateur) */
  // conversation privée avec un enseignant (/Dojo) : même barre de saisie que les groupes
  const dmv = v.v === 'dm' && typeof dmCanWrite === 'function' && dmCanWrite(v.id);
  const showTabs = !(v.v === 'chan' || liveRec || dmv) || sideNav();
  if (v.v === 'chan' || liveRec || dmv) {
    foot.hidden = false;
    tabs.hidden = !showTabs;
    if (fk !== lastFoot) {
      const c = v.v === 'chan' ? chans.find(c => c.id === v.id) : null;
      S.img = null;
      S.reply = null;
      foot.innerHTML = dmv
        ? `<form class="composer" id="composer"><textarea id="msg-input" class="ta" rows="1" autocomplete="off" autocorrect="on" autocapitalize="sentences" spellcheck="true" enterkeyhint="enter" placeholder="${esc(dmPlaceholder(v.id))}" aria-label="Message"></textarea><button class="send" aria-label="Envoyer">${ic('send')}</button></form>`
        : c && c.ro && !isAdmin()
          ? '<div class="muted small" style="text-align:center;padding:8px">Seul le club publie dans ce groupe.</div>'
          : `<div class="att" id="att" hidden></div><form class="composer" id="composer"><label class="attach" aria-label="Joindre une photo">${ic('image')}<input type="file" id="m-img" accept="image/*"></label><textarea id="msg-input" class="ta" rows="1" autocomplete="off" autocorrect="on" autocapitalize="sentences" spellcheck="true" enterkeyhint="enter" placeholder="${c ? (c.ro ? 'Publier au nom du club' : 'Écrire dans ' + esc(c.name)) : "Encourager l'équipe"}" aria-label="Message"></textarea><button class="send" aria-label="Envoyer">${ic('send')}</button></form>`;
    }
  } else {
    foot.hidden = true;
    // pas de seconde barre de saisie cachée : la discussion côte à côte (grand écran) a la sienne
    foot.innerHTML = '';
  }
  if (showTabs) {
    tabs.hidden = false;
    // pastilles : messages non lus dans les groupes ; nouveautés depuis la dernière visite des autres onglets
    const un = pending() ? 0 : chans.reduce((a, c) => a + (c.mute || !chanOk(c) ? 0 : c.un), 0),
      cnt = k => (k === 'chans' ? un : S.tab === k && !S.stack.length ? 0 : tabNews(k)),
      // l'entrée allumée est choisie ici, une seule fois : si une appli la corrigeait après coup (fiche élève ouverte
      // depuis le Planning…), le curseur partirait vers une entrée puis reviendrait sur l'autre à chaque affichage
      actif = typeof window.tabActif === 'function' ? window.tabActif() : S.tab,
      tb = (k, i, l) => {
        const n = cnt(k);
        return `<button data-a="tab" data-t="${k}" ${actif === k ? 'aria-current="page"' : ''} title="${l}" aria-label="${l}${n ? ` (${n} nouveauté${n > 1 ? 's' : ''})` : ''}">${ic(i)}${l}${n ? `<span class="cnt">${n > 99 ? '99+' : n}</span>` : ''}</button>`;
      };
    // la pastille en plein trajet : sa position vue est retenue, le nouveau trajet repartira de là
    // la même pastille traverse le redessin : son trajet en cours continue au lieu de repartir de zéro (15/12 : il
    // repartait du point de départ 150 ms après le toucher, d'où le curseur qui « tremblait » en arrière). Sa cible
    // retenue (pillPos) reste donc celle du trajet ; pillMemo ne sert plus qu'à une barre sans pastille
    const pastille = $('tpill');
    if (!pastille && typeof pillMemo === 'function') pillMemo();
    // /Buvette : les pages hors menu (École, Moi) n'ont pas de case ; les écarter ici, avant que la pastille mesure sa cible
    // (retirées après coup, la pastille visait une case de la barre à sept)
    tabs.innerHTML = TABBAR.filter(x => !(typeof bvHors === 'function' && bvHors(x[0])))
      .map(x => tb(x[0], x[1], x[2]))
      .join('');
    if (pastille) tabs.insertAdjacentElement('afterbegin', pastille);
    else tabs.insertAdjacentHTML('afterbegin', '<span class="pill" id="tpill" aria-hidden="true"></span>');
    // grand écran : l'écusson du club en tête du menu (son logo, ou son sigle)
    tabs.insertAdjacentHTML(
      'afterbegin',
      `<span class="rcrest" aria-hidden="true"${club().logo ? ` style="background-image:url(${club().logo})"` : ''}>${club().logo ? '' : esc(club().short || '')}</span>`
    );
    pillTo(window.pillCible ? pillCible() : tabs.querySelector('[aria-current]'), !pastille);
  }
  if (pending() && !lockOk(v)) foot.hidden = true;
  $('phone').classList.toggle('notabs', tabs.hidden);
  $('phone').classList.toggle('hassub', !!main.querySelector(':scope > .seg:not(.haut)'));
  ramRail(t, sub);
  $('phone').classList.toggle('withfoot', !foot.hidden);
  /* ordinateur : les pages ne glissent pas ; seul le sous-menu glisse, quand il apparaît ou disparaît (pas entre deux pages qui en ont un) */
  const wide = matchMedia('(min-width: 1024px)').matches,
    newSeg = main.querySelector(':scope > .seg:not(.haut)'),
    nav = subNav();
  /* sur grand écran, le sous-menu (colonne fixe) vit hors de la zone qui défile : sur iPad, Safari effaçait un
     élément fixe resté dans #main dès que la page défilait (vues Jour et Liste de l'Agenda, École, Club) */
  nav.querySelectorAll(':scope > .seg:not(.seg-out)').forEach(e => e.remove());
  if (wide && newSeg) nav.appendChild(newSeg);
  if (!wide && newSeg) segHint(newSeg);
  if (wide && lastKey && key !== lastKey) {
    if (newSeg && !oldSeg) newSeg.classList.add('seg-in');
    else if (oldSeg && !newSeg) {
      oldSeg.classList.remove('seg-in');
      oldSeg.classList.add('seg-out');
      nav.appendChild(oldSeg);
      setTimeout(() => oldSeg.remove(), 260);
    }
  }
  /* Bouton flottant « Ajouter du contenu » : sur le mur, seulement pour ceux qui peuvent publier */
  let fab = $('addfab');
  if (!fab) {
    fab = document.createElement('button');
    fab.id = 'addfab';
    fab.className = 'addfab';
    fab.dataset.a = 'plus';
    fab.title = 'Ajouter du contenu';
    fab.setAttribute('aria-label', 'Ajouter du contenu');
    fab.innerHTML = `${ic('plus')}<span>Ajouter du contenu</span>`;
    $('phone').appendChild(fab);
  }
  const showFab = v.v === 'home' && !S.stack.length && canPublish() && !pending() && !tabs.hidden;
  fab.hidden = !showFab;
  $('phone').classList.toggle('fab', showFab);
  /* discussion : si l'on était en bas, on y reste (nouveaux messages, mise à jour) ;
     autre page : on retrouve la position où on l'avait laissée (une discussion s'ouvre sur ses derniers messages) */
  const mk = key + '|' + subOf();
  if (lastMk && mk !== lastMk) SCROLLS[lastMk] = y;
  main.scrollTop = S.toTop
    ? 0
    : keep && key === lastKey
      ? (v.v === 'chan' || v.v === 'rec') && atEnd
        ? main.scrollHeight
        : y
      : mk === lastMk
        ? y
        : v.v === 'chan'
          ? main.scrollHeight
          : SCROLLS[mk] || 0;
  S.toTop = false;
  lastMk = mk;
  // glissement seulement d'une grande rubrique à une autre (Accueil → Agenda → Jouer…) : jamais pour un sous-onglet, un filtre
  // ni une page ouverte dans une rubrique (choix de Baptiste, 24/11/2026)
  const racine = !S.stack.length;
  // jamais de glissement depuis un intercalaire (Aujourd'hui / Statistiques de /Dojo sont deux rubriques présentées en
  // intercalaires) : le moteur commun note l'heure du dernier toucher d'intercalaire (Baptiste, 28/11/2026)
  const depuisOnglet = Date.now() - (window.__ramOngletClic || 0) < 800;
  if (S.dir && !wide && key !== lastKey && racine && lastRacine && !depuisOnglet)
    slide('pg-' + (S.dir > 0 ? 'r' : 'l'));
  S.dir = 0;
  lastRacine = racine;
  if (key === lastKey && avant) window.ramApres(main, avant);
  if (key !== lastKey) {
    repeint();
    // nouvel écran : les premières cartes arrivent l'une après l'autre (club/mouvement.js, lot V4)
    if (window.ramCascade) window.ramCascade(main);
  }
  lastKey = key;
  lastFoot = fk;
}

/* Message de confirmation en haut ; après une suppression, il propose « Annuler » pendant 5 secondes */
let undoFn = null;
/* Toutes les fenêtres venues du haut (confirmations, notifications, direct, trophées) partagent la même pile : elles s'empilent, jamais l'une sur l'autre */
function nstack() {
  let st = $('nstack');
  if (!st) {
    st = document.createElement('div');
    st.id = 'nstack';
    st.className = 'nstack';
    $('phone').appendChild(st);
  }
  // sous l'en-tête, jamais par-dessus le titre ni la cloche (revue design, 26/11)
  const t = $('top'),
    bas = t && t.getBoundingClientRect().bottom;
  if (bas > 0) st.style.top = Math.round(bas + 8) + 'px';
  return st;
}
/* Confirmations : courtes (2,6 s, 5 s avec « Annuler »), jamais plus de 2 à la fois, toujours sous l'éventuel bandeau de notification */
function toast(msg, undo) {
  const st = nstack();
  st.querySelectorAll('.tst .undo').forEach(u => u.remove());
  const d = document.createElement('div');
  d.className = 'nban tst';
  d.setAttribute('role', 'status');
  d.innerHTML = `<span class="grow">${esc(msg)}</span>${undo ? '<button class="undo" data-a="undo">Annuler</button>' : ''}`;
  const ban = st.querySelector('.nban:not(.tst)');
  if (ban) ban.after(d);
  else st.prepend(d);
  void d.offsetWidth;
  d.classList.add('on');
  undoFn = undo || null;
  d._t = setTimeout(
    () => {
      banHide(d);
      if (undoFn === undo) undoFn = null;
    },
    undo ? 5000 : 2600
  );
  [...st.querySelectorAll('.tst.on')].slice(2).forEach(x => banHide(x));
}
function sheet(title, body, quiet) {
  closeSheet(true);
  document.querySelectorAll('.back.ferme').forEach(e => e.remove());
  const d = document.createElement('div');
  d.className = 'back' + (quiet ? '' : ' anim');
  d.id = 'sheet';
  d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><span class="grab" aria-hidden="true"></span><header><span class="h3">${title}</span><button class="ib" data-a="close" aria-label="Fermer">${ic('x')}</button></header>${body}</div>`;
  $('layer').appendChild(d);
  // la feuille part du bloc qu'on vient de toucher (club/mouvement.js) ; sinon, son entrée habituelle
  if (!quiet && window.ramDepuis && window.ramDepuis(d.firstChild)) d.classList.add('depuis');
  d.firstChild.focus({ preventScroll: true });
}
/* le volet latéral (notifications) ressort par la droite en glissant ; les autres feuilles redescendent (téléphone) ou
   s'effacent (grand écran) au lieu de disparaître d'un coup (lot V4, 15/12/2026). « sec » : remplacement par une autre
   feuille, sans animation. La feuille qui part perd son id tout de suite : le reste de l'appli ne la voit plus. */
function closeSheet(sec) {
  const s = $('sheet');
  if (!s) return;
  const calme = !matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (s.classList.contains('side') && !calme && matchMedia('(min-width: 1024px)').matches) {
    s.id = '';
    s.classList.add('out');
    setTimeout(() => s.remove(), 230);
  } else if (!sec && !calme) {
    // ce qui s'en va n'est plus qu'une image : ni identifiants (une nouvelle feuille peut s'ouvrir aussitôt), ni clic
    s.id = '';
    s.inert = true;
    s.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    s.classList.add('ferme');
    setTimeout(() => s.remove(), 240);
  } else s.remove();
}
const menuSheet = (title, items) =>
  sheet(
    title,
    `<div class="body"><div class="menu">${items
      .filter(Boolean)
      .map(i => `<button class="${i[4] ? 'danger' : ''}" data-a="${i[2]}" ${i[3] || ''}>${ic(i[0])}${i[1]}</button>`)
      .join('')}</div></div>`
  );
function commentsBody(p) {
  const ref = 'p:' + p.id,
    l = p.com.map((m, i) => msgRow(m, i, postSport(p), ref)).join('');
  return `<div class="body chat com" id="com-list">${l ? lpHelp() + l : emptyCard('com', 'Aucun commentaire', 'Sois le premier à réagir.')}${typingSlot(ref)}</div><div class="foot"><div class="att" id="att" hidden></div><form class="composer" id="com-form" data-id="${p.id}"><textarea id="com-input" class="ta" rows="1" autocomplete="off" autocorrect="on" autocapitalize="sentences" spellcheck="true" enterkeyhint="enter" placeholder="Ajouter un commentaire" aria-label="Commentaire"></textarea><button class="send" aria-label="Publier">${ic('send')}</button></form></div>`;
}
