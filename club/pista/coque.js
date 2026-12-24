/* Nouvelle /Pista — pista/coque.js : la coque (navigation, en-tête, panneaux) et le dessin des écrans.
   Un écran = PI.ECRANS[nom] = { titre(id) → [titre, sous-titre], corps(id) → HTML, outils?(id) → boutons de l'en-tête,
   menu: entrée du menu allumée, parent: écran d'où l'on vient (bouton retour), tournoi: écran du tournoi ouvert }.
   Téléphone : la barre du bas du jour J (Terrains, Programme, Pointage, TV) ; ordinateur et iPad : la barre latérale.
   Les gestes passent par data-a="action" (PI.A) ; l'adresse garde l'écran ouvert (#/programme). */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc;
  PI.ECRANS = {};
  PI.A = {};
  PI.S = { vue: '', id: '' };

  const MENU = [
    ['accueil', 'accueil', 'Accueil'],
    ['tournois', 'trophee', 'Tournois'],
    ['calendrier', 'agenda', 'Calendrier'],
    ['joueurs', 'joueur', 'Joueurs'],
    ['championnats', 'groupe', 'Championnats'],
    ['statistiques', 'statistiques', 'Statistiques']
  ];
  /* une animation ou un tournoi interne a son propre écran */
  PI.vueDe = t => {
    const k = t && (t.kind || t.type);
    return k === 'animation' || k === 'interne' ? k : 'tournoi';
  };
  const menuBas = () => (D.moi && D.moi.admin ? [['admin', 'cadenas', 'Administration']] : []).concat(MENU_BAS);
  const MENU_BAS = [
    ['recherche', 'recherche', 'Recherche'],
    ['reglages', 'reglages', 'Réglages']
  ];
  const BARRE = [
    ['terrains', 'terrain', 'Terrains'],
    ['programme', 'agenda', 'Programme'],
    ['pointage', 'pointage', 'Pointage'],
    ['tv', 'tv', 'TV']
  ];
  PI.large = () => matchMedia('(min-width: 768px)').matches;
  const accueil = () => (PI.large() ? 'accueil' : D.T ? 'terrains' : 'tournois');

  /* ---------- adresse ↔ écran ---------- */
  function lireAdresse() {
    const [vue, ...reste] = location.hash.replace(/^#\/?/, '').split('/');
    PI.S.vue = PI.ECRANS[vue] ? vue : accueil();
    PI.S.id = decodeURIComponent(reste.join('/'));
    // sur grand écran, un réglage s'ouvre à côté de la liste : on reste sur l'écran de la liste
    const p = PI.ECRANS[(PI.ECRANS[PI.S.vue] || {}).parent];
    if (p && p.choisir && !PI.ECRANS[PI.S.vue].seul && cote.matches) {
      p.choisir(PI.S.id);
      PI.S.vue = PI.ECRANS[PI.S.vue].parent;
      PI.S.id = '';
    }
  }
  const cote = matchMedia('(min-width: 1100px)');
  cote.addEventListener('change', () => {
    lireAdresse();
    dessiner();
  });
  PI.aller = (vue, id) => {
    const h = '#/' + vue + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash === h) dessiner();
    else location.hash = h;
  };
  addEventListener('hashchange', () => {
    const avant = PI.S.vue;
    lireAdresse();
    demander(avant !== PI.S.vue);
  });

  /* ---------- morceaux de la coque ---------- */
  const actif = () => (PI.ECRANS[PI.S.vue] || {}).menu || PI.S.vue;
  const lien = ([v, p, n]) =>
    `<a class="lien-menu" href="#/${v}" title="${n}" aria-label="${n}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="lien-menu__nom">${n}</span></a>`;
  /* jour ou nuit d'un toucher ; « Automatique » reste dans Réglages */
  const sombre = () => {
    const m = document.documentElement.dataset.mode;
    return m ? m === 'nuit' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const boutonMode = () => window.Socle.jourNuit(sombre());
  PI.A.changerMode = () => {
    try {
      localStorage.setItem('pista-mode', sombre() ? 'jour' : 'nuit');
    } catch (e) {
      /* stockage interdit */
    }
    PI.appliquerMode();
    // le curseur glisse sur place : rien d'autre à redessiner, les couleurs viennent du mode
    document.querySelectorAll('.jour-nuit').forEach(x => x.setAttribute('aria-checked', String(sombre())));
    if (PI.S.vue === 'reglages') setTimeout(PI.redessiner, 320);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => PI.redessiner());
  function laterale() {
    const vue = PI.vueDe(D.T),
      nom = D.T ? esc(D.T.tournament.name) : '';
    return `<div class="laterale__tete"><span class="laterale__logo"><span data-logo="pista" data-taille="28"></span><span class="pi-nom-appli">/Pista</span></span></div>
      <button class="bouton bouton--plein laterale__nouveau" type="button" data-a="nouveauTournoi" title="Nouveau tournoi" aria-label="Nouveau tournoi">${P('plus')}<span>Nouveau tournoi</span></button>
      <nav class="laterale__nav">${MENU.map(lien).join('')}${
        D.T
          ? `<a class="lien-menu pi-lien-direct" href="#/${vue}/${encodeURIComponent(D.tid)}" title="${nom}" aria-label="Tournoi ouvert : ${nom}"${(vue === 'tournoi' ? actif() : PI.S.vue) === vue ? ' aria-current="page"' : ''}>${P('jouer')}<span class="lien-menu__nom">${nom}</span></a>`
          : ''
      }</nav>
      <nav class="laterale__nav laterale__nav--bas">${boutonMode()}${menuBas().map(lien).join('')}</nav>`;
  }
  function barreBas() {
    return (
      '<span class="barre-bas__curseur"></span>' +
      BARRE.map(
        ([v, p, n]) =>
          `<a class="onglet-bas" href="#/${v}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="onglet-bas__nom">${n}</span></a>`
      ).join('') +
      `<button class="onglet-bas" type="button" data-a="menuTel"${BARRE.some(b => b[0] === actif()) ? '' : ' aria-current="page"'}>${P('menu')}<span class="onglet-bas__nom">Plus</span></button>`
    );
  }
  /* au téléphone, le sous-titre des écrans du jour J dit quel tournoi est ouvert, et le change d'un toucher */
  PI.choixTournoi = sous => {
    const t = D.T ? D.T.tournament : null;
    const nom = t ? [t.category, t.name].filter(Boolean).join(' · ') : 'Choisir un tournoi';
    return `<button class="pi-choix-tournoi" type="button" data-a="choisirTournoi"><span>${esc(sous || nom)}</span>${P('bas', 'picto--petit')}</button>`;
  };
  function entete(e) {
    const [titre, sous] = e.titre ? e.titre(PI.S.id) : ['', ''];
    const sousPage = !!e.parent;
    const outils = e.outils ? e.outils(PI.S.id) : '';
    return (
      window.Socle.boutonMenu('pi-laterale') +
      (sousPage
        ? `<button class="bouton-picto" type="button" data-a="retour" aria-label="Retour">${P('gauche')}</button>`
        : '') +
      `<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${
        e.tournoi && !PI.large()
          ? PI.choixTournoi(sous)
          : sous
            ? `<span class="entete__sous"${D.mode === 'chargement' ? ' data-attente' : ''}>${esc(sous)}</span>`
            : ''
      }</div>` +
      `<div class="pi-entete__outils">${outils}${sousPage && !PI.large() ? '' : PI.cloche()}</div>` +
      PI.compteEntete()
    );
  }
  /* le menu réduit à ses pictos : au choix, retenu sur l'appareil ; sans choix, réduit sur iPad et grand sur ordinateur */
  const etroit = matchMedia('(max-width: 1099px)');
  function plierMenu() {
    const c = localStorage.getItem('pista-menu');
    document.getElementById('pi-laterale').toggleAttribute('data-repliee', c ? c === 'reduit' : etroit.matches);
    window.Socle.menuPlie('pi-laterale');
  }
  PI.A.replierMenu = () => {
    const l = document.getElementById('pi-laterale');
    localStorage.setItem('pista-menu', l.hasAttribute('data-repliee') ? 'grand' : 'reduit');
    plierMenu();
    l.innerHTML = laterale();
    window.Socle.init(l);
    if (window.SocleLogos && SocleLogos.poser) SocleLogos.poser(l);
  };
  etroit.addEventListener('change', () => {
    plierMenu();
    PI.redessiner();
  });
  plierMenu();
  function bandeau() {
    if (D.simu)
      return `<div class="bandeau bandeau--attention pi-bandeau pi-bandeau--simu">${P('jouer')}<span class="bandeau__textes"><span class="bandeau__titre">Simulation</span><span class="bandeau__detail">Le vrai tournoi ne change pas, personne n’est prévenu.</span></span><span class="pi-bandeau__boutons"><button class="bouton bouton--surface bouton--petit" type="button" data-a="bilanSimu">Bilan</button><button class="bouton bouton--surface bouton--petit" type="button" data-a="quitterSimu">Quitter</button></span></div>`;
    if (D.mode === 'demo')
      return `<div class="bandeau pi-bandeau">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Tournoi de démonstration</span><span class="bandeau__detail">Tu n’es pas connecté sur cet appareil.</span></span>${/^https?:$/.test(location.protocol) ? `<a class="bouton bouton--surface bouton--petit" href="${esc(D.adresseConnexion())}">Se connecter</a>` : ''}</div>`;
    if (D.mode === 'live' && D.tid && !D.connecte && !D.enRoute)
      return `<div class="bandeau bandeau--attention pi-bandeau">${P('horsligne')}<span class="bandeau__textes"><span class="bandeau__titre">Hors ligne</span><span class="bandeau__detail">Tes actions sont gardées et partiront au retour du réseau.</span></span></div>`;
    return '';
  }

  /* ---------- dessiner ---------- */
  /* plusieurs demandes à la suite font un seul dessin, après que l'élément touché s'est montré actif */
  let prevu = false,
    neuf = false;
  PI.redessiner = () => demander(false);
  function demander(nouvelEcran) {
    neuf = neuf || !!nouvelEcran;
    if (prevu) return;
    prevu = true;
    const faire = () => {
      const n = neuf;
      prevu = neuf = false;
      try {
        dessiner(n);
      } catch (e) {
        // un écran qui plante ne fige plus la page : on le dit, la navigation reste
        console.error(e);
        const page = document.getElementById('pi-page');
        if (page) page.innerHTML = PI.etat('attention', 'Cet écran n’a pas pu s’afficher', e.message || '');
      }
    };
    window.Socle.dessinerApres(faire, {
      cle: PI.S.vue,
      page: document.getElementById('pi-page'),
      detail: '.reglages-deux > :last-child, .pi-j-deux > :last-child'
    });
  }
  function dessiner(nouvelEcran) {
    if (!PI.ECRANS[PI.S.vue]) lireAdresse();
    // les écrans du jour J ne connaissent que le tournoi homologué : une animation ouvre le sien
    if (PI.ECRANS[PI.S.vue].tournoi && PI.vueDe(D.T) !== 'tournoi') {
      PI.S.vue = PI.vueDe(D.T);
      PI.S.id = D.tid;
    }
    const e = PI.ECRANS[PI.S.vue],
      page = document.getElementById('pi-page'),
      haut = nouvelEcran ? 0 : scrollY,
      racine = document.getElementById('pi');
    const venu = racine.dataset.vue || '',
      finir = window.Socle.avantDessin(racine, venu),
      placer = window.Colonnes.avant(racine, page);
    racine.dataset.vue = PI.S.vue;
    racine.classList.toggle('sans-entree', !nouvelEcran);
    racine.classList.toggle('pi--sous-page', !!e.parent);
    racine.classList.toggle('pi--sans-barre', D.mode === 'chargement' || D.mode === 'erreur');
    if (D.mode === 'chargement') {
      page.innerHTML = window.Socle.squelette(
        {
          accueil: 'bureau',
          tournois: 'tournois',
          tournoi: 'tournoi',
          terrains: 'terrains',
          joueurs: 'deux',
          joueur: 'deux',
          calendrier: 'mois',
          statistiques: 'chiffres',
          reglages: 'reglages',
          reglage: 'reglages'
        }[PI.S.vue]
      );
    } else if (e.tournoi && !D.T && D.tid && D.mode === 'live') {
      page.innerHTML =
        bandeau() + window.Socle.squelette({ tournoi: 'tournoi', terrains: 'terrains' }[PI.S.vue] || 'liste');
    } else if (D.mode === 'erreur') {
      page.innerHTML = PI.etat(
        'attention',
        '/Pista ne s’ouvre pas',
        D.erreur || 'Réessaie dans un instant.',
        `<button class="bouton" type="button" data-a="recharger">Réessayer</button>`,
        'erreur'
      );
    } else if (e.tournoi && !D.T) {
      page.innerHTML =
        bandeau() +
        PI.etat(
          'trophee',
          'Aucun tournoi ouvert',
          'Choisis le tournoi du jour pour voir ses terrains, son programme et le pointage.',
          `<button class="bouton bouton--principal" type="button" data-a="choisirTournoi">Choisir un tournoi</button>`
        );
    } else {
      let corps;
      try {
        corps = e.corps(PI.S.id);
      } catch (x) {
        console.error(x);
        corps = PI.etat(
          'attention',
          'Cet écran ne s’affiche pas',
          'Une erreur est survenue. Le tournoi, lui, est bien gardé.',
          '',
          'erreur'
        );
      }
      page.innerHTML = bandeau() + corps;
    }
    document.getElementById('pi-laterale').innerHTML = laterale();
    document.getElementById('pi-bas').innerHTML = barreBas();
    const t = document.getElementById('pi-entete');
    t.innerHTML = entete(e);
    t.classList.toggle('entete--sous-page', !!e.parent);
    document.title = (e.titre ? e.titre(PI.S.id)[0] + ' · ' : '') + '/Pista';
    window.Socle.init(racine);
    if (window.SocleLogos && SocleLogos.poser) SocleLogos.poser(racine);
    // plus loin (une fiche), on avance ; vers l'écran d'où l'on vient, on recule ; à côté, simple fondu
    const rang = v => {
      let n = 0;
      for (let x = PI.ECRANS[v]; x && x.parent && n < 5; x = PI.ECRANS[x.parent]) n++;
      return n;
    };
    scrollTo(0, haut);
    placer(nouvelEcran);
    finir(PI.S.vue, { nouvel: nouvelEcran, sens: Math.sign(rang(PI.S.vue) - rang(venu)) });
    if (nouvelEcran) page.focus({ preventScroll: true });
  }
  PI.dessiner = dessiner;

  /* ---------- briques communes ---------- */
  PI.etat = (picto, titre, texte, bouton, genre) =>
    `<div class="etat${genre ? ' etat--' + genre : ''}">${window.Socle.ko(picto) || `<span class="etat__signe">${P(picto)}</span>`}<p class="etat__titre">${esc(titre)}</p>${texte ? `<p class="etat__texte">${esc(texte)}</p>` : ''}${bouton || ''}</div>`;
  /* rien à montrer dans un volet : une ligne qui le dit, à la place habituelle */
  PI.rienIci = (picto, titre, texte) =>
    `<div class="liste"><div class="ligne">${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span><span class="ligne__detail">${esc(texte)}</span></span></div></div>`;
  PI.avatar = (nom, classe) => `<span class="avatar${classe ? ' ' + classe : ''}">${esc(PI.initiales(nom))}</span>`;
  PI.panneau = (titre, corps, pied, sous, outil) => {
    const d = document.getElementById('pi-panneau');
    const suite = window.Socle.suivre(d);
    if (PI.panneauAutre) PI.panneauAutre();
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="pi-panneau-titre">${esc(titre)}</h2>${sous ? `<p class="t-petit t-second">${esc(sous)}</p>` : ''}</div>${outil || ''}<button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}<div class="panneau__pied">${pied || ''}</div></div>`;
    window.Socle.volet(d);
    window.Socle.init(d);
    window.Socle.ouvrir(d);
    suite();
    return d;
  };
  /* « P250 », « AM » : le sigle entier, pas des initiales */
  PI.sigle = t => `<span class="avatar pi-sigle">${esc(M.sigle(t))}</span>`;
  PI.fermerPanneau = () => window.Socle.fermer(document.getElementById('pi-panneau'));
  PI.confirmer = ({ titre, texte, oui, non = 'Garder', danger }) =>
    new Promise(ok => {
      const f = document.getElementById('pi-fenetre');
      f.innerHTML = `<div class="fenetre__corps"><h2 class="fenetre__titre" id="pi-fenetre-titre">${esc(titre)}</h2>${texte ? `<p class="fenetre__texte">${esc(texte)}</p>` : ''}<div class="fenetre__boutons"><button class="bouton ${danger ? 'bouton--danger' : 'bouton--principal'} bouton--plein" type="button" data-choix="1">${esc(oui)}</button><button class="bouton bouton--discret bouton--plein" type="button" data-choix="0">${esc(non)}</button></div></div>`;
      f.onclick = ev => {
        const b = ev.target.closest('[data-choix]');
        if (!b) return;
        window.Socle.fermer(f);
        ok(b.dataset.choix === '1');
      };
      window.Socle.ouvrir(f);
    });
  /* une action qui a marché, avec « Annuler » pendant 5 s */
  PI.fait = (titre, detail) =>
    window.Socle.message({
      etat: 'reussi',
      titre,
      detail,
      duree: 5000,
      action: {
        nom: 'Annuler',
        faire: h => {
          D.annuler();
          h.fermer();
        }
      }
    });

  /* ---------- gestes ---------- */
  /* un double appui sur « Enregistrer » n'envoie le formulaire qu'une fois */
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
  document.addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]');
    if (a && PI.A[a.dataset.a]) {
      ev.preventDefault();
      PI.A[a.dataset.a](a.dataset, a, ev);
    }
  });
  PI.A.retour = () => {
    const e = PI.ECRANS[PI.S.vue] || {};
    PI.aller(e.parent || accueil(), e.parent === 'tournoi' ? D.tid : '');
  };
  PI.A.recharger = () => location.reload();
  /* le chiffre d'une rubrique : l'écran le donne lui-même, s'il le connaît déjà */
  const infoDe = v => {
    const e = PI.ECRANS[v];
    return D.mode !== 'chargement' && e && e.info ? e.info() : '';
  };
  PI.A.menuTel = () => {
    const bloc = l => l.map(([vue, picto, nom]) => ({ vue, picto, nom, info: infoDe(vue) }));
    PI.panneau(
      'Menu',
      window.Socle.menuTel({
        compte: PI.compteEntete(true),
        blocs: [
          D.T
            ? [
                {
                  vue: PI.vueDe(D.T),
                  vers: `#/${PI.vueDe(D.T)}/${encodeURIComponent(D.tid)}`,
                  picto: 'crayon',
                  nom: 'Préparer',
                  info: D.T.tournament.name
                }
              ]
            : [],
          bloc(MENU),
          bloc(menuBas())
        ],
        actif: PI.S.vue === (D.T && PI.vueDe(D.T)) ? PI.S.vue : actif(),
        nuit: sombre()
      })
    );
  };
  PI.A.choisirTournoi = () => {
    const l = D.tournois.filter(t => !t.closed),
      auj = PI.auj(),
      cours = l.filter(t => (t.dateStart || '9') <= auj);
    const bloc = (titre, m) =>
      m.length
        ? `<h3 class="volet__titre">${titre}</h3><div class="liste">${m
            .map(
              t =>
                `<button class="ligne" type="button" data-a="ouvrirTournoi" data-id="${esc(t.id)}"${t.id === D.tid ? ' aria-selected="true"' : ''}>${PI.sigle(t)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name)}</span><span class="ligne__detail">${esc(M.resume(t))}</span></span>${t.id === D.tid ? P('cocher') : ''}</button>`
            )
            .join('')}</div>`
        : '';
    PI.panneau(
      'Choisir le tournoi',
      l.length
        ? bloc('En cours', cours) +
            bloc(
              'À venir',
              l.filter(t => !cours.includes(t))
            )
        : PI.etat(
            'trophee',
            'Pas de tournoi',
            D.compte ? 'Aucun tournoi sur le compte ' + D.compte + '.' : '',
            `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">Nouveau tournoi</button>`
          ),
      '',
      l.length ? PI.pluriel(l.length, 'tournoi') : ''
    );
  };
  PI.A.ouvrirTournoi = async d => {
    PI.fermerPanneau();
    const t = D.tournois.find(x => x.id === d.id);
    if (D.mode === 'demo' && d.id !== PI.DEMO.ID)
      return window.Socle.message({
        etat: 'info',
        titre: 'Démonstration',
        detail: `« ${t ? t.name : 'Ce tournoi'} » n’existe que dans la liste.`
      });
    if (PI.vueDe(t) !== 'tournoi') return PI.aller(PI.vueDe(t), d.id);
    const ouvert = D.ouvrir(d.id);
    if (PI.large()) return PI.aller('tournoi', d.id); // l'écran vient tout de suite, en squelette s'il le faut
    await ouvert;
    // au téléphone : le jour J s'ouvre sur les terrains, un tournoi pas encore tiré sur sa préparation
    const etapes = PI.large() || !D.T || !D.T.draw || !D.T.draw.built;
    PI.aller(etapes ? 'tournoi' : 'terrains', etapes ? d.id : '');
  };

  PI.lancer = () => {
    D.ecouter(PI.redessiner);
    lireAdresse();
    dessiner(true);
    matchMedia('(min-width: 768px)').addEventListener('change', () => dessiner());
    setInterval(() => document.visibilityState === 'visible' && D.T && PI.redessiner(), 30000); // minutes des matchs en cours
  };
})();
