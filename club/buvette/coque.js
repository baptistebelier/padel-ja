/* Nouvelle /Buvette — buvette/coque.js : la coque de l'appli (navigation, en-tête, panneaux) et le dessin des écrans.
   Un écran = BV.ECRANS[nom] = { titre(id) → [titre, sous-titre], corps(id) → HTML, outils?(id) → boutons de l'en-tête,
   outilsTel : aussi au téléphone, menu : entrée du menu allumée, parent : écran d'où l'on vient (bouton retour),
   choisir?(id) : sur grand écran, la fiche s'ouvre à côté de la liste }.
   L'adresse garde l'écran ouvert (#/evenement/p12). Les gestes passent par data-a="action" (BV.A). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    $ = id => document.getElementById(id);
  BV.ECRANS = {};
  BV.A = {};
  BV.S = { vue: 'accueil', id: '' };

  const MENU = [
    ['accueil', 'accueil', 'Accueil'],
    ['agenda', 'agenda', 'Agenda'],
    ['cours', 'cours', 'Mes cours'],
    ['messages', 'message', 'Messages'],
    ['club', 'club', 'Club']
  ];
  const menuBas = () =>
    [['reglages', 'joueur', 'Moi']].concat(M.bureau() ? [['gerer', 'reglages', 'Gérer le club']] : []);
  BV.large = () => matchMedia('(min-width: 768px)').matches;
  const cote = matchMedia('(min-width: 1100px)');
  BV.grand = () => cote.matches;

  /* ---------- adresse ↔ écran ---------- */
  /* les liens des notifications (« #/post/id?club=x ») → l'adresse d'un écran d'ici */
  const VERS = {
    today: 'accueil',
    agenda: 'agenda',
    ecole: 'cours',
    resa: 'reserver',
    me: 'reglages',
    msgs: 'messages',
    chans: 'messages',
    notifs: 'accueil',
    club: 'club',
    bar: 'bar',
    interne: 'tournois'
  };
  const AVEC = {
    chan: id => ['conversation', 'c:' + id],
    dm: id => ['conversation', 's:' + id],
    rec: id => ['rencontre', id],
    retro: id => ['saison', id],
    form: id => ['formulaire', id],
    formres: id => ['reponses', id],
    seance: () => ['agenda', '']
  };
  BV.lienDe = url => {
    const m = /#\/([a-z]+)(?:\/([^?#]+))?/i.exec(String(url || ''));
    if (!m) return '';
    let [, v, id = ''] = m;
    try {
      id = decodeURIComponent(id);
    } catch (e) {
      /* déjà lisible */
    }
    if (v === 'post') {
      const p = D.get('post', id) || {};
      v = M.estTournoi(p) ? 'tournoi' : p.kind === 'event' ? 'evenement' : 'publication';
    } else if (AVEC[v]) [v, id] = AVEC[v](id);
    else if (VERS[v]) v = VERS[v];
    return BV.ECRANS[v] ? `#/${v}${id ? '/' + encodeURIComponent(id) : ''}` : '';
  };
  const clubDe = url => (/[?&]club=([\w-]+)/.exec(url) || [])[1];
  async function dansSonClub(url) {
    const c = clubDe(url);
    if (c && c !== D.club && D.mode === 'live' && D.clubs.some(x => x.id === c)) await D.ouvrirClub(c).catch(() => {});
  }
  BV.ouvrirLien = async url => {
    await dansSonClub(url);
    const l = BV.lienDe(url);
    if (l) location.hash = l;
  };
  const ANCIENS =
    /\?club=|^#\/(today|ecole|resa|me|msgs|chans?|dm|post|notifs|rec|retro|form|formres|seance\/[^|]*$)\b/;
  function lireAdresse() {
    if (ANCIENS.test(location.hash) && !/%7C|\|/.test(location.hash) && ['live', 'demo'].includes(D.mode)) {
      const url = location.hash,
        c = clubDe(url);
      if (c && c !== D.club && D.clubs.some(x => x.id === c)) BV.ouvrirLien(url);
      else history.replaceState(null, '', BV.lienDe(url) || '#/accueil');
    }
    const [vue, ...reste] = location.hash.replace(/^#\/?/, '').split('/');
    BV.S.vue = Object.hasOwn(BV.ECRANS, vue) ? vue : 'accueil';
    try {
      BV.S.id = decodeURIComponent(reste.join('/').replace(/\?.*$/, ''));
    } catch (e) {
      BV.S.id = '';
    }
    // sur grand écran, une fiche s'ouvre à côté de sa liste
    const e = BV.ECRANS[BV.S.vue],
      p = e.parent;
    if (p && !e.pleinePage && (BV.ECRANS[p] || {}).choisir && cote.matches && D.mode !== 'chargement') {
      BV.ECRANS[p].choisir(BV.S.id);
      BV.S.vue = p;
      BV.S.id = '';
    }
  }
  cote.addEventListener('change', () => {
    lireAdresse();
    dessiner();
  });
  BV.aller = (vue, id) => {
    const h = '#/' + vue + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash === h) {
      lireAdresse();
      dessiner();
    } else location.hash = h;
  };
  BV.retour = () => {
    if (history.length > 1 && BV.S.depuis) return history.back();
    const e = BV.ECRANS[BV.S.vue] || {};
    BV.aller(...(e.retour ? e.retour(BV.S.id) : [e.parent || 'accueil']));
  };
  addEventListener('hashchange', () => {
    const avant = BV.S.vue + '/' + BV.S.id;
    lireAdresse();
    BV.S.depuis = true;
    demander(avant !== BV.S.vue + '/' + BV.S.id);
  });

  /* ---------- morceaux de la coque ---------- */
  const actif = () => (BV.ECRANS[BV.S.vue] || {}).menu || BV.S.vue;
  const badge = v => {
    const n =
      D.mode === 'chargement' || !D.club
        ? 0
        : v === 'messages'
          ? BV.nonLus()
          : v === 'gerer' && BV.aGerer
            ? BV.aGerer()
            : 0;
    return n ? `<span class="nombre">${Math.min(n, 99)}</span>` : '';
  };
  const lien = ([v, p, n]) =>
    `<a class="lien-menu" href="#/${v}" title="${n}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="lien-menu__nom">${n}</span>${badge(v)}</a>`;
  /* jour ou nuit d'un toucher ; « Auto » reste dans Apparence */
  const sombre = () => {
    const m = document.documentElement.dataset.mode;
    return m ? m === 'nuit' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  BV.appliquerMode = () => {
    let m = '';
    try {
      m = localStorage.getItem('buvette-mode');
    } catch (e) {
      /* stockage interdit : le mode de l'appareil */
    }
    if (m === 'jour' || m === 'nuit') document.documentElement.dataset.mode = m;
    else delete document.documentElement.dataset.mode;
  };
  BV.appliquerMode();
  window.Reglages.brancher({ redessiner: () => BV.redessiner(), appliquerMode: BV.appliquerMode });
  BV.A.changerMode = () => {
    try {
      localStorage.setItem('buvette-mode', sombre() ? 'jour' : 'nuit');
    } catch (e) {
      /* stockage interdit */
    }
    BV.appliquerMode();
    document.querySelectorAll('.jour-nuit').forEach(x => x.setAttribute('aria-checked', String(sombre())));
    if (BV.S.vue === 'reglages') setTimeout(BV.redessiner, 320);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => BV.redessiner());
  const etroit = matchMedia('(max-width: 1099px)');
  function plierMenu() {
    let c = '';
    try {
      c = localStorage.getItem('buvette-menu');
    } catch (e) {
      /* stockage interdit */
    }
    $('bv-laterale').toggleAttribute('data-repliee', c ? c === 'reduit' : etroit.matches);
    window.Socle.menuPlie('bv-laterale');
  }
  function poserLaterale() {
    const l = $('bv-laterale');
    l.innerHTML = laterale();
    return l;
  }
  BV.A.replierMenu = () => {
    try {
      localStorage.setItem('buvette-menu', $('bv-laterale').hasAttribute('data-repliee') ? 'grand' : 'reduit');
    } catch (e) {
      /* stockage interdit */
    }
    plierMenu();
    const l = poserLaterale();
    window.Socle.init(l);
    window.SocleLogos.poser(l);
  };
  etroit.addEventListener('change', plierMenu);
  plierMenu();
  const membre = () => D.valide || M.equipe();
  function laterale() {
    return `<div class="laterale__tete"><span class="laterale__logo"><span data-logo="buvette" data-taille="28"></span><span class="bv-nom-appli">/Buvette</span></span></div>
      <button class="laterale__club" type="button" data-a="choisirClub"><span>${esc(D.club ? M.nomClub() : '')}</span>${D.clubs.length > 1 ? P('bas', 'picto--petit') : ''}</button>
      ${membre() ? `<button class="bouton bouton--plein laterale__nouveau" type="button" data-a="publier" title="Publier" aria-label="Publier">${P('plus')}<span>Publier</span></button>` : ''}
      <nav class="laterale__nav" aria-label="Rubriques">${MENU.map(lien).join('')}</nav>
      <nav class="laterale__nav laterale__nav--bas" aria-label="Moi">${window.Socle.jourNuit(sombre())}${menuBas().map(lien).join('')}</nav>`;
  }
  const barreBas = () =>
    '<span class="barre-bas__curseur"></span>' +
    MENU.map(
      ([v, p, n]) =>
        `<a class="onglet-bas" href="#/${v}" aria-label="${n}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="onglet-bas__nom">${n.replace('Mes cours', 'Cours')}</span>${badge(v)}</a>`
    ).join('');
  const compte = () => {
    const o = { href: '#/reglages' };
    if (D.mode === 'live' && D.moi) return window.Reglages.quiEstLa({ ...o, nom: M.nom(D.moi), photo: M.photo(D.moi) });
    return D.mode === 'chargement' ? '' : window.Reglages.quiEstLa({ ...o, absent: true });
  };
  function entete(e) {
    const pret = D.mode !== 'chargement' || BV.S.vue !== 'accueil',
      [titre, sous] = e.titre && pret ? e.titre(BV.S.id) : [D.mode === 'chargement' ? 'Accueil' : '', ''],
      sousPage = !!e.parent,
      outils = e.outils && D.club && (BV.large() || sousPage || e.outilsTel) ? e.outils(BV.S.id) : '',
      n = D.mode === 'chargement' || !D.club ? 0 : BV.nNotifs();
    return (
      window.Socle.boutonMenu('bv-laterale') +
      (sousPage
        ? `<button class="bouton-picto" type="button" data-a="retour" aria-label="Retour">${P('gauche')}</button>`
        : '') +
      `<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${sous ? `<span class="entete__sous"${D.mode === 'chargement' ? ' data-attente' : ''}>${esc(sous)}</span>` : ''}</div>` +
      `<div class="bv-entete__outils">${outils}</div>` +
      (sousPage && !BV.large()
        ? ''
        : `<button class="bouton-picto bv-cloche" type="button" data-a="notifications" aria-label="Notifications${n ? ', ' + n + ' nouvelles' : ''}">${P('cloche')}${n ? `<span class="nombre">${Math.min(n, 99)}</span>` : ''}</button>` +
          compte())
    );
  }
  function bandeau() {
    const b = (picto, titre, detail, bouton = '', c = '') =>
      `<div class="bandeau${c} bv-bandeau">${P(picto)}<span class="bandeau__textes"><span class="bandeau__titre">${titre}</span><span class="bandeau__detail">${detail}</span></span>${bouton}</div>`;
    if (D.mode === 'live' && D.horsLigne)
      return b(
        'horsligne',
        'Hors ligne',
        'Voici tes dernières données. Tes changements partiront au retour du réseau.',
        '',
        ' bandeau--attention'
      );
    if (D.mode !== 'demo') return '';
    return b(
      'info',
      'Club de démonstration',
      'Tu n’es pas connecté sur cet appareil.',
      /^https?:$/.test(location.protocol)
        ? `<a class="bouton bouton--surface bouton--petit" href="${esc(D.adresseConnexion())}">Se connecter</a>`
        : ''
    );
  }

  /* ---------- dessiner ---------- */
  let prevu = false,
    neuf = false;
  function demander(nouvelEcran) {
    neuf = neuf || !!nouvelEcran;
    if (prevu) return;
    prevu = true;
    window.Socle.dessinerApres(
      () => {
        const n = neuf;
        prevu = neuf = false;
        dessiner(n);
      },
      { cle: BV.S.vue, page: $('bv-page'), detail: '.bv-deux > :last-child, .reglages-deux > :last-child' }
    );
  }
  BV.redessiner = () => demander(false);
  const FORMES = {
    accueil: 'jour',
    agenda: 'planning',
    messages: 'deux',
    conversation: 'deux',
    adherents: 'deux',
    reglages: 'reglages',
    reglage: 'reglages',
    gerer: 'reglages',
    gestion: 'reglages'
  };
  /* sans club, ou adhésion pas encore validée : ces écrans-là restent ouverts, les autres attendent */
  const LIBRES = ['reglages', 'reglage', 'rejoindre'];
  function contenu(e) {
    if (D.mode === 'chargement') return window.Socle.squelette(FORMES[BV.S.vue]);
    if (D.mode === 'erreur')
      return BV.etat(
        'attention',
        'Le club ne s’ouvre pas',
        D.erreur || 'Réessaie dans un instant.',
        `<button class="bouton bouton--surface" type="button" data-a="recharger">Réessayer</button>`,
        'erreur'
      );
    if (D.mode === 'sans-club' && BV.S.vue !== 'rejoindre') return BV.ECRANS.rejoindre.corps('');
    if (D.mode === 'live' && !membre() && !LIBRES.includes(BV.S.vue)) return bandeau() + BV.enAttente();
    try {
      return bandeau() + e.corps(BV.S.id);
    } catch (x) {
      console.error(x);
      return BV.etat(
        'attention',
        'Cet écran ne s’affiche pas',
        'Une erreur est survenue. Tes données sont bien gardées.',
        '',
        'erreur'
      );
    }
  }
  let pret = false;
  /* ce qui doit suivre chaque dessin de la page : un panneau ouvert qui montre les mêmes données */
  BV.apresDessin = [];
  const dessiner = (BV.dessiner = nouvelEcran => D.pendantDessin(() => peindre(nouvelEcran)));
  function peindre(nouvelEcran) {
    if (!pret && D.mode !== 'chargement') {
      pret = true;
      lireAdresse();
    }
    const e = BV.ECRANS[BV.S.vue],
      page = $('bv-page'),
      racine = $('bv'),
      haut = nouvelEcran ? 0 : scrollY,
      venu = racine.dataset.vue || '',
      finir = window.Socle.avantDessin(racine, venu),
      placer = window.Colonnes.avant(racine, page),
      saisie = garderSaisies(page, nouvelEcran);
    racine.dataset.vue = BV.S.vue;
    racine.classList.toggle('sans-entree', !nouvelEcran);
    racine.classList.toggle('bv--sous-page', !!e.parent);
    page.innerHTML = contenu(e);
    poserLaterale();
    $('bv-bas').innerHTML = barreBas();
    const t = $('bv-entete');
    t.innerHTML = entete(e);
    t.classList.toggle('entete--sous-page', !!e.parent);
    document.title = (e.titre && D.club ? e.titre(BV.S.id)[0] + ' · ' : '') + '/Buvette';
    window.Socle.init(racine);
    window.SocleLogos.poser(racine);
    page.querySelectorAll('.dossier__onglets').forEach(b => {
      const o = b.querySelector('[aria-selected="true"]');
      if (o && b.scrollWidth > b.clientWidth) b.scrollLeft = o.offsetLeft - (b.clientWidth - o.offsetWidth) / 2;
    });
    const rang = v => {
      let n = 0;
      for (let x = BV.ECRANS[v]; x && x.parent && n < 5; x = BV.ECRANS[x.parent]) n++;
      return n;
    };
    saisie();
    scrollTo(0, haut);
    placer(nouvelEcran);
    finir(BV.S.vue, { nouvel: nouvelEcran, sens: Math.sign(rang(BV.S.vue) - rang(venu)) });
    if (nouvelEcran) page.focus({ preventScroll: true });
    BV.apresDessin.forEach(f => f());
  }
  /* ce qu'on est en train d'écrire dans la page survit à une mise à jour venue du serveur (data-brouillon="nom") */
  function garderSaisies(page, nouvel) {
    if (nouvel) return () => {};
    const l = [...page.querySelectorAll('[data-brouillon]')].map(f => ({
      cle: f.dataset.brouillon,
      v: [...f.querySelectorAll('input[name], textarea[name]')].map(i => [
        i.name,
        i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value,
        document.activeElement === i ? i.selectionStart : null,
        i.value
      ])
    }));
    return () =>
      l.forEach(({ cle, v }) => {
        const f = page.querySelector(`[data-brouillon="${CSS.escape(cle)}"]`);
        if (!f) return;
        v.forEach(([nom, val, pos, brut]) => {
          const i = [...f.querySelectorAll(`[name="${CSS.escape(nom)}"]`)].find(
            x => (x.type !== 'radio' && x.type !== 'checkbox') || x.value === brut
          );
          if (!i) return;
          if (typeof val === 'boolean') i.checked = val;
          else if (i.type !== 'file') i.value = val;
          if (pos != null) {
            i.focus({ preventScroll: true });
            if (i.setSelectionRange && /^(text|search|textarea|url|tel)$/.test(i.type)) i.setSelectionRange(pos, pos);
          }
        });
      });
  }

  /* ---------- briques communes ---------- */
  BV.etat = (picto, titre, texte, bouton, genre) =>
    `<div class="etat${genre ? ' etat--' + genre : ''}">${window.Socle.ko(picto) || `<span class="etat__signe">${P(picto)}</span>`}<p class="etat__titre">${esc(titre)}</p>${texte ? `<p class="etat__texte">${esc(texte)}</p>` : ''}${bouton || ''}</div>`;
  /* le visage d'un adhérent (sa clé), ou celui du club */
  BV.visage = (k, taille) => window.Reglages.visage(M.nom(k), M.photo(k), taille);
  BV.visages = (l, max = 5) =>
    l.length
      ? `<span class="bv-visages">${l
          .slice(0, max)
          .map(k => BV.visageNu(k, 32))
          .join('')}${l.length > max ? `<span class="avatar avatar--32">+${l.length - max}</span>` : ''}</span>`
      : '';
  BV.section = (titre, corps, lienTitre) =>
    corps
      ? `<section class="bv-bloc"><div class="bv-bloc__tete"><h2 class="bv-section">${esc(titre)}</h2>${lienTitre || ''}</div>${corps}</section>`
      : '';
  BV.liste = l => (l.filter(Boolean).length ? `<div class="liste">${l.filter(Boolean).join('')}</div>` : '');
  /* une ligne de liste : { href | a, id, picto | avant, titre, detail, fin (HTML sûr), plus (HTML sûr, sous le détail), choisi, attr } */
  BV.ligne = o => {
    const dedans = `${o.avant || (o.picto ? `<span class="bv-case">${P(o.picto)}</span>` : '')}<span class="ligne__textes"><span class="ligne__titre">${esc(o.titre)}</span>${o.detail ? `<span class="ligne__detail">${esc(o.detail)}</span>` : ''}${o.plus || ''}</span>${o.fin || ''}${(o.href || o.a) && o.chevron !== false ? P('droite', 'ligne__chevron') : ''}`,
      attr = (o.choisi ? ' aria-selected="true"' : '') + (o.attr || '');
    if (o.href)
      return `<a class="ligne" href="${esc(o.href)}"${/^https?:/.test(o.href) ? ' target="_blank" rel="noopener"' : ''}${attr}>${dedans}</a>`;
    if (o.a)
      return `<button class="ligne" type="button" data-a="${o.a}"${o.id ? ` data-id="${esc(o.id)}"` : ''}${attr}>${dedans}</button>`;
    return `<div class="ligne"${attr}>${dedans}</div>`;
  };
  BV.etiquette = (genre, texte, picto) =>
    `<span class="etiquette etiquette--${genre}">${picto ? P(picto) : ''}${esc(texte)}</span>`;
  BV.bouton = (texte, a, { id, picto, genre = 'surface', attr = '', type = 'button', plein } = {}) =>
    `<button class="bouton bouton--${genre}${plein ? ' bouton--plein' : ''}" type="${type}"${a ? ` data-a="${a}"` : ''}${id ? ` data-id="${esc(id)}"` : ''}${attr}>${picto ? P(picto) : ''}<span class="bouton__nom">${esc(texte)}</span></button>`;
  BV.filtres = (nom, options, valeur, a = 'filtrer') =>
    `<div class="filtres" role="group" aria-label="${esc(nom)}">${options
      .map(
        ([v, t]) =>
          `<button class="filtre" type="button" aria-pressed="${v === valeur}" data-a="${a}" data-de="${esc(nom)}" data-v="${esc(v)}">${P('cocher')}${esc(t)}</button>`
      )
      .join('')}</div>`;
  BV.onglets = (nom, options, valeur, a = 'filtrer') =>
    `<div class="segments" role="radiogroup" aria-label="${esc(nom)}">${options
      .map(
        ([v, t]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${v === valeur}" data-a="${a}" data-de="${esc(nom)}" data-v="${esc(v)}">${esc(t)}</button>`
      )
      .join('')}</div>`;
  /* le choix d'un filtre ou d'un onglet, rangé dans BV.F[nom] */
  BV.F = {};
  BV.A.filtrer = d => {
    BV.F[d.de] = d.v;
    BV.redessiner();
  };
  BV.pastilleJour = d => {
    const x = BV.date(d);
    return `<span class="tri-date"><b>${x.getDate()}</b><span>${BV.moisCourt(x.getMonth())}</span></span>`;
  };
  BV.dire = (titre, detail, etat = 'reussi') => window.Socle.message({ etat, titre, detail });
  /* ce qui demande un vrai compte : dit, jamais simulé */
  BV.enLigne = quoi => {
    if (D.mode === 'live') return true;
    BV.dire('Démonstration', `Connecte-toi pour ${quoi}.`, 'info');
    return false;
  };
  /* une recherche dans la page : la saisie reste, la liste suit */
  BV.recherche = (nom, invite) =>
    `<label class="recherche">${P('recherche')}<input type="search" placeholder="${esc(invite)}" value="${esc(BV.F[nom] || '')}" data-cherche="${esc(nom)}" aria-label="${esc(invite)}"></label>`;
  document.addEventListener('input', ev => {
    const n = ev.target.dataset && ev.target.dataset.cherche;
    if (!n) return;
    BV.F[n] = ev.target.value;
    const pos = ev.target.selectionStart;
    dessiner();
    const c = document.querySelector(`[data-cherche="${CSS.escape(n)}"]`);
    if (c) {
      c.focus({ preventScroll: true });
      c.setSelectionRange(pos, pos);
    }
  });

  /* ---------- panneau du bas (au téléphone) ou fenêtre posée (ordinateur) ---------- */
  BV.panneau = (titre, corps, pied, { sous, outil } = {}) => {
    const d = $('bv-panneau'),
      suite = window.Socle.suivre(d);
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="bv-panneau-titre">${esc(titre)}</h2>${sous ? `<p class="t-petit t-second">${esc(sous)}</p>` : ''}</div>${outil || ''}<button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}<div class="panneau__pied">${pied || ''}</div></div>`;
    window.Socle.volet(d);
    window.Socle.init(d);
    window.Socle.ouvrir(d);
    suite();
    return d;
  };
  BV.fermerPanneau = () => window.Socle.fermer($('bv-panneau'));
  /* un formulaire dans un panneau : { nom, id, corps, bouton, apres(valeurs, formulaire) } */
  const SOUMIS = {};
  BV.feuille = (titre, { nom, id = '', corps, bouton, sous, autres = '' }) =>
    BV.panneau(
      titre,
      `<form class="bv-feuille" id="bv-f-${nom}" data-form="${nom}" data-id="${esc(id)}" autocomplete="off">${corps}</form>`,
      `${autres}<button class="bouton bouton--principal bouton--plein" type="submit" form="bv-f-${nom}"><span class="bouton__nom">${esc(bouton)}</span></button>`,
      { sous }
    );
  /* ce que fait un formulaire quand on l'envoie ; une erreur se dit, le formulaire reste ouvert */
  BV.envoi = (nom, f) => (SOUMIS[nom] = f);
  document.addEventListener(
    'submit',
    ev => {
      const f = ev.target,
        t = Date.now();
      if (t - (+f.dataset.envoye || 0) < 800) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      } else f.dataset.envoye = t;
    },
    true
  );
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-form]');
    if (!f || !SOUMIS[f.dataset.form]) return;
    ev.preventDefault();
    const b = window.Socle.envoi(f);
    if (b) b.disabled = true;
    try {
      // « false » : pas fini, le formulaire reste tel quel
      const r = await SOUMIS[f.dataset.form](BV.lire(f), f);
      if (r !== false && f.closest('#bv-panneau')) BV.fermerPanneau();
    } catch (e) {
      BV.dire(e.titre || 'Pas enregistré', e.message, 'erreur');
    }
    if (b) b.disabled = false;
  });
  BV.confirmer = ({ titre, texte, oui, non = 'Garder', danger }) =>
    new Promise(ok => {
      const f = $('bv-fenetre');
      f.innerHTML = `<div class="fenetre__corps"><h2 class="fenetre__titre" id="bv-fenetre-titre">${esc(titre)}</h2>${texte ? `<p class="fenetre__texte">${esc(texte)}</p>` : ''}<div class="fenetre__boutons"><button class="bouton ${danger ? 'bouton--danger' : 'bouton--principal'} bouton--plein" type="button" data-choix="1">${esc(oui)}</button><button class="bouton bouton--discret bouton--plein" type="button" data-choix="0">${esc(non)}</button></div></div>`;
      f.onclick = ev => {
        const b = ev.target.closest('[data-choix]');
        if (!b) return;
        window.Socle.fermer(f);
        ok(b.dataset.choix === '1');
      };
      f.oncancel = () => ok(false);
      window.Socle.ouvrir(f);
    });

  /* ---------- gestes ---------- */
  document.addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]');
    if (!a || !BV.A[a.dataset.a]) return;
    ev.preventDefault();
    BV.A[a.dataset.a](a.dataset, a, ev);
  });
  BV.A.retour = () => BV.retour();
  BV.A.recharger = () => location.reload();
  BV.A.choisirClub = () => {
    BV.panneau(
      'Changer de club',
      BV.liste(
        D.clubs.map(c =>
          BV.ligne({
            a: 'ouvrirClub',
            id: c.id,
            titre: c.name,
            detail: BV.nouveautes(c.id) ? BV.pluriel(BV.nouveautes(c.id), 'nouveauté') : '',
            picto: 'club',
            choisi: c.id === D.club,
            chevron: false,
            fin: c.id === D.club ? P('cocher') : ''
          })
        )
      ) +
        (D.mode === 'live' && D.clubs.length > 1 && D.valide
          ? BV.bouton('En faire mon club principal', 'clubPrincipal', {
              plein: true,
              attr: ` data-id="${esc(D.club)}" data-fermer`
            })
          : '') +
        (D.mode === 'live'
          ? `<a class="bouton bouton--surface bouton--plein" href="#/rejoindre" data-fermer>${P('plus')}<span class="bouton__nom">Rejoindre un club</span></a>`
          : '')
    );
  };
  BV.A.ouvrirClub = async d => {
    BV.fermerPanneau();
    if (d.id === D.club) return;
    D.mode = 'chargement';
    dessiner(true);
    try {
      await D.ouvrirClub(d.id);
      BV.aller('accueil');
      BV.lireAvis();
      BV.lireLiens();
    } catch (e) {
      D.mode = 'erreur';
      D.erreur = e.message;
    }
    dessiner(true);
  };

  BV.lireAdresse = lireAdresse;
  BV.lancer = () => {
    lireAdresse();
    dessiner(true);
    matchMedia('(min-width: 768px)').addEventListener('change', () => dessiner());
  };
})();
