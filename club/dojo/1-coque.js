/* Nouvelle /Dojo — dojo/1-coque.js : la coque (barre latérale sur ordinateur et iPad, barre du bas au téléphone,
   en-tête posé sur le fond). Chargé après tout le code de coach.html : les données, les actions (A) et la navigation
   (S.tab, S.stack, view()) restent celles de l'appli actuelle ; seule la manière d'afficher change.
   Maquettes : Figma AhFugFLRkHHh4KjuEyNTs2, page « /Dojo » (19:2). */
const DJ = (window.DJ = {
  /* le menu de l'ordinateur ; le téléphone n'en garde que quatre (barre du bas) */
  MENU: [
    ['today', 'accueil', 'Aujourd’hui'],
    ['planning', 'agenda', 'Planning'],
    ['eleves', 'joueur', 'Élèves'],
    ['clubs', 'groupe', 'Groupes'],
    ['msgs', 'message', 'Messages'],
    ['asuivi', 'argent', 'Argent'],
    ['dash', 'statistiques', 'Statistiques']
  ],
  BAS: ['today', 'planning', 'eleves', 'msgs'],
  P: (n, c) => Socle.picto(n, c ? 'picto ' + c : 'picto'),
  large: () => matchMedia('(min-width: 1024px)').matches,
  /* les écrans déjà redessinés : { vue: (id) => html } ; les autres gardent le rendu de l'appli actuelle */
  V: {},
  /* titre et sous-titre de l'en-tête, par écran */
  T: {}
});

/* ---------- petits outils ---------- */
DJ.esc = s => esc(String(s == null ? '' : s));
DJ.nombre = n => (n ? `<span class="nombre">${n > 99 ? '99+' : n}</span>` : '');
DJ.initiales = n =>
  String(n || '?')
    .split(/\s+/)
    .map(x => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
DJ.avatar = (k, taille) => {
  const m = M[k] || {},
    c = taille ? ' avatar--' + taille : '';
  return m.ph
    ? `<span class="avatar${c}"><img src="${DJ.esc(m.ph)}" alt=""></span>`
    : `<span class="avatar${c}" aria-hidden="true">${DJ.initiales(m.n || (typeof svName === 'function' ? svName(k) : k))}</span>`;
};
DJ.actif = () =>
  DJ.MENU.some(m => m[0] === S.tab) || S.tab === 'me'
    ? S.tab
    : typeof window.tabActif === 'function'
      ? window.tabActif()
      : S.tab;
DJ.nbMessages = () => (typeof coUnread === 'function' ? coUnread() : 0);
DJ.nbNotifs = () =>
  typeof NOTIFS !== 'undefined' ? NOTIFS.filter(n => n.n && (typeof nVis !== 'function' || nVis(n))).length : 0;

/* ---------- barre latérale ---------- */
function djLaterale() {
  const a = DJ.actif(),
    lien = ([t, p, nom]) =>
      `<a class="lien-menu" href="#" data-a="tab" data-t="${t}"${a === t && !S.stack.length ? ' aria-current="page"' : a === t ? ' aria-current="true"' : ''}>${DJ.P(p)}<span class="lien-menu__nom">${nom}</span>${t === 'msgs' ? DJ.nombre(DJ.nbMessages()) : ''}</a>`,
    plusieurs = window.RAM && RAM.clubs && RAM.clubs.length > 1;
  return `<div class="laterale__tete"><button class="bouton-picto" type="button" data-replier aria-expanded="${!$('djLat').hasAttribute('data-repliee')}" aria-label="Replier le menu">${DJ.P('menu')}</button><span class="laterale__logo">${SocleLogos.svg('dojo', 28)}<span>/Dojo</span></span></div>
<button class="laterale__club" type="button"${plusieurs ? ' data-a="ramClubs"' : ' disabled'}><span>${DJ.esc(club().name)}</span>${plusieurs ? DJ.P('bas', 'picto--petit') : ''}</button>
<button class="bouton bouton--plein laterale__nouveau" type="button" data-a="u2New">${DJ.P('plus')}<span>Nouveau</span></button>
<nav class="laterale__nav" aria-label="Pages">${DJ.MENU.map(lien).join('')}</nav>
<nav class="laterale__nav laterale__nav--bas" aria-label="Outils">${lien(['recherche', 'recherche', 'Recherche']).replace('data-a="tab" data-t="recherche"', 'data-a="djRecherche"')}${lien(['me', 'reglages', 'Réglages'])}</nav>`;
}

/* ---------- barre du bas (téléphone) ---------- */
function djBas() {
  const a = DJ.actif();
  return (
    '<span class="barre-bas__curseur"></span>' +
    DJ.BAS.map(t => {
      const [, p, nom] = DJ.MENU.find(x => x[0] === t),
        n = t === 'msgs' ? DJ.nbMessages() : 0;
      return `<a class="onglet-bas" href="#" data-a="tab" data-t="${t}"${a === t ? ' aria-current="page"' : ''} aria-label="${nom}${n ? ', ' + n + ' non lus' : ''}"><span class="dj-onglet-picto">${DJ.P(p)}${n ? '<span class="dj-point" aria-hidden="true"></span>' : ''}</span><span class="onglet-bas__nom">${nom}</span></a>`;
    }).join('')
  );
}

/* ---------- en-tête : le titre est posé sur le fond, sans boîte, et défile avec la page ---------- */
function djTete() {
  const v = view(),
    sous = S.stack.length > 0,
    t = DJ.T[v.v] ? DJ.T[v.v](v.id) : TITLES[v.v] ? TITLES[v.v](v.id) : [document.title, ''],
    [titre, st] = t,
    cloche = `<button class="bouton-picto" type="button" data-a="notifs" aria-label="Notifications${DJ.nbNotifs() ? ', ' + DJ.nbNotifs() + ' nouvelles' : ''}">${DJ.P('cloche')}${DJ.nombre(DJ.nbNotifs())}</button>`,
    moi = `<a class="dj-moi" href="#" data-a="tab" data-t="me" aria-label="Réglages">${DJ.avatar(ME())}</a>`,
    extra = DJ.Tx && DJ.Tx[v.v] ? DJ.Tx[v.v](v.id) : '';
  if (sous)
    return `<button class="bouton-picto" type="button" data-a="back" aria-label="Retour">${DJ.P('gauche')}</button><div class="entete__titres"><h1 class="entete__titre">${titre}</h1>${st ? `<span class="entete__sous">${st}</span>` : ''}</div>${extra}`;
  // page de premier niveau : au téléphone, le club se choisit sous le titre
  const plusieurs = window.RAM && RAM.clubs && RAM.clubs.length > 1,
    sousT = DJ.large()
      ? st
        ? `<span class="entete__sous">${st}</span>`
        : ''
      : `<button class="entete__sous" type="button"${plusieurs ? ' data-a="ramClubs"' : ''}>${DJ.esc(club().name)}${plusieurs ? DJ.P('bas', 'picto--mini') : ''}</button>`;
  return `<div class="entete__titres"><h1 class="entete__titre">${titre}</h1>${sousT}</div>${extra}${cloche}${DJ.large() ? '' : moi}`;
}

/* ---------- le rendu : celui de l'appli actuelle, puis la nouvelle peau ---------- */
const djRenduAvant = render;
render = function (keep) {
  const r = djRenduAvant(keep),
    v = view();
  if (DJ.V[v.v]) {
    try {
      $('main').innerHTML = DJ.V[v.v](v.id);
    } catch (e) {
      console.error(e);
      $('main').innerHTML = DJ.erreur(
        'Cet écran ne s’affiche pas',
        'Une erreur est survenue. Tes données sont bien gardées.'
      );
    }
  }
  $('main').dataset.vue = v.v;
  $('phone').dataset.vue = v.v;
  $('djLat').innerHTML = djLaterale();
  $('djBas').innerHTML = djBas();
  $('djTete').innerHTML = djTete();
  $('djTete').classList.toggle('entete--sous-page', S.stack.length > 0);
  document.title = '/Dojo';
  Socle.init($('phone'));
  return r;
};

/* ---------- les sept états d'un écran ---------- */
DJ.etat = (picto, titre, texte, bouton, classe) =>
  `<div class="etat${classe ? ' etat--' + classe : ''}"><span class="etat__signe">${DJ.P(picto)}</span><p class="etat__titre">${titre}</p>${texte ? `<p class="etat__texte">${texte}</p>` : ''}${bouton || ''}</div>`;
DJ.erreur = (t, x) =>
  DJ.etat(
    'attention',
    t,
    x,
    `<button class="bouton bouton--discret bouton--petit" type="button" onclick="location.reload()">${DJ.P('recharger')}Réessayer</button>`,
    'erreur'
  );

/* ---------- messages : le message du socle remplace l'ancien toast ---------- */
toast = function (msg, undo) {
  const txt = String(msg || '').replace(/<[^>]+>/g, '');
  Socle.message({
    etat: undo ? 'annulable' : /impossible|erreur|échec|n’a pas|n'a pas/i.test(txt) ? 'erreur' : 'reussi',
    titre: txt,
    action: undo ? { nom: 'Annuler', faire: m => (undo(), m.fermer()) } : null
  });
};

/* Recherche : l'ancienne recherche de l'appli (si elle existe), sinon les élèves */
A.djRecherche = () => (typeof A.search === 'function' ? A.search({}) : A.tab({ t: 'eleves' }));

/* au chargement : premier rendu dans la nouvelle coque */
addEventListener('resize', () => {
  clearTimeout(DJ._rz);
  DJ._rz = setTimeout(() => render(true), 150);
});
render();
