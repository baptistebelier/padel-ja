/* Nouvelle /Dojo — dojo/coque.js : la coque de l'appli (navigation, en-tête, panneaux) et le dessin des écrans.
   Un écran = DJ.ECRANS[nom] = { titre(id) → [titre, sous-titre], corps(id) → HTML, outils?(id) → boutons de l'en-tête
   sur ordinateur (outilsTel : au téléphone aussi), menu: entrée du menu allumée, sousPage: écran ouvert depuis un autre (bouton retour) }.
   L'adresse garde l'écran ouvert (#/seance/compet.2026-12-22) : le bouton retour du téléphone marche.
   Les gestes passent par data-a="action" (DJ.A) et data-va="écran" (+ data-id). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    esc = DJ.esc;
  DJ.ECRANS = {};
  DJ.A = {};
  DJ.S = { vue: 'aujourdhui', id: '' }; // l'état de l'affichage (filtres, onglets…) vit ici

  const MENU = [
    ['aujourdhui', 'accueil', 'Aujourd’hui'],
    ['planning', 'agenda', 'Planning'],
    ['eleves', 'joueur', 'Élèves'],
    ['groupes', 'groupe', 'Groupes'],
    ['messages', 'message', 'Messages'],
    ['argent', 'argent', 'Argent'],
    ['statistiques', 'statistiques', 'Statistiques']
  ];
  const MENU_BAS = [
    ['recherche', 'recherche', 'Recherche'],
    ['reglages', 'reglages', 'Réglages']
  ];
  const BARRE = ['aujourdhui', 'planning', 'eleves', 'messages'];
  DJ.large = () => matchMedia('(min-width: 768px)').matches;

  const DU_CLUB = [
    'seance',
    'eleve',
    'dossier',
    'groupe',
    'dossiergroupe',
    'conversation',
    'collectif',
    'poser',
    'paiement'
  ]; // ces fiches sont dans un club
  /* ---------- adresse ↔ écran ---------- */
  /* les liens des notifications et des e-mails (« #/seance/id.date?club=x ») → l'adresse d'un écran d'ici */
  const VERS = {
    today: 'aujourdhui',
    agenda: 'planning',
    ecole: 'planning',
    resa: 'planning',
    me: 'reglages',
    club: 'reglages',
    msgs: 'messages',
    chans: 'messages',
    notifs: 'aujourdhui'
  };
  DJ.lienDe = url => {
    const m = String(url || '').match(/#\/([a-z]+)(?:\/([^?#]+))?(?:\?club=([\w-]+))?/i);
    if (!m) return '';
    let [, v, id, club] = m;
    if (id)
      try {
        id = decodeURIComponent(id);
      } catch (e) {
        /* déjà lisible */
      }
    if (v === 'post') v = 'collectif';
    else if (v === 'chan' || v === 'dm') [v, id] = ['conversation', (v === 'dm' ? 'e:' : 'c:') + id];
    else if (VERS[v]) [v, id] = [VERS[v], ''];
    if (!DJ.ECRANS[v]) return '';
    return `#/${v}${id ? '/' + encodeURIComponent((club && !id.includes('~') ? club + '~' : '') + id) : ''}`;
  };
  DJ.ouvrirLien = url => {
    const l = DJ.lienDe(url);
    if (l) location.hash = l;
    if (/#\/notifs/.test(url)) setTimeout(() => DJ.A.notifications(), 300);
  };
  const traduire = () => {
    if (!/\?club=|^#\/(today|agenda|ecole|resa|me|msgs|chans?|dm|post|notifs|club)\b/.test(location.hash)) return;
    const l = DJ.lienDe(location.hash);
    if (l) history.replaceState(null, '', l);
  };
  function lireAdresse() {
    traduire();
    const [vue, ...reste] = location.hash.replace(/^#\/?/, '').split('/');
    DJ.S.vue = DJ.ECRANS[vue] ? vue : 'aujourdhui';
    DJ.S.id = decodeURIComponent(reste.join('/'));
    // une séance d'un autre de mes clubs : on ouvre ce club, puis la séance
    const [ailleurs, la] = DJ.S.id.split('~');
    if (la && D.mode === 'live' && D.clubs.some(c => c.id === ailleurs)) {
      DJ.S.id = la;
      if (ailleurs !== D.club) {
        D.ouvrirClub(ailleurs).catch(e =>
          window.Socle.message({ etat: 'erreur', titre: 'Le club ne s’ouvre pas', detail: e.message })
        );
        if (!D.tous)
          window.Socle.message({ etat: 'info', titre: D.nomDe(D.club), detail: 'Tu es maintenant dans ce club.' });
      }
    } else if (DJ.S.id && D.plusieurs() && DU_CLUB.includes(DJ.S.vue))
      // l'adresse garde le club : « retour » retrouve la bonne fiche même après être passé par un autre club
      history.replaceState(null, '', `#/${DJ.S.vue}/${encodeURIComponent(D.club + '~' + DJ.S.id)}`);
    // sur grand écran, une fiche s'ouvre à côté de sa liste : on reste sur l'écran de la liste, qui ne bouge pas
    const p = (DJ.ECRANS[DJ.S.vue] || {}).parent;
    if (
      p &&
      !DJ.ECRANS[DJ.S.vue].pleinePage &&
      (DJ.ECRANS[p] || {}).choisir &&
      cote.matches &&
      D.mode !== 'chargement'
    ) {
      DJ.ECRANS[p].choisir(DJ.S.id);
      DJ.S.vue = p;
      DJ.S.id = '';
    }
  }
  const cote = matchMedia('(min-width: 1100px)');
  cote.addEventListener('change', () => {
    lireAdresse();
    dessiner();
  });
  DJ.aller = (vue, id) => {
    const h = '#/' + vue + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash === h) {
      lireAdresse();
      dessiner();
    } else location.hash = h;
  };
  /* un onglet du même écran : l'adresse suit, sans étape de plus pour « Retour » */
  DJ.changerAdresse = (vue, id) => {
    history.replaceState(null, '', `#/${vue}/${encodeURIComponent((D.plusieurs() ? D.club + '~' : '') + id)}`);
    DJ.redessiner();
  };
  DJ.retour = () => {
    if (history.length > 1 && DJ.S.depuis) history.back();
    else {
      const e = DJ.ECRANS[DJ.S.vue] || {};
      DJ.aller(...(e.retour ? e.retour(DJ.S.id) : [e.parent || 'aujourdhui']));
    }
  };
  addEventListener('hashchange', () => {
    const avant = DJ.S.vue;
    lireAdresse();
    DJ.S.depuis = true;
    demander(avant !== DJ.S.vue);
  });

  /* ---------- morceaux de la coque ---------- */
  const actif = () => {
    const e = DJ.ECRANS[DJ.S.vue] || {};
    return e.menu || DJ.S.vue;
  };
  const lien = ([v, p, n]) =>
    `<a class="lien-menu" href="#/${v}" title="${n}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="lien-menu__nom">${n}</span>${badge(v)}</a>`;
  const badge = v => {
    const n = v === 'messages' && DJ.nonLus ? DJ.nonLus() : 0;
    return n ? `<span class="nombre">${Math.min(n, 99)}</span>` : '';
  };
  const nomClub = () =>
    (D.tous && 'Tous les clubs') ||
    (D.clubs.find(c => c.id === D.club) || {}).name ||
    (D.get('conf', 'main') || {}).name ||
    '';
  /* jour ou nuit d'un toucher ; « Automatique » reste dans Réglages */
  const sombre = () => {
    const m = document.documentElement.dataset.mode;
    return m ? m === 'nuit' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const boutonMode = () => window.Socle.jourNuit(sombre());
  DJ.A.changerMode = () => {
    try {
      localStorage.setItem('dojo-mode', sombre() ? 'jour' : 'nuit');
    } catch (e) {
      /* stockage interdit */
    }
    DJ.appliquerMode();
    // le curseur glisse sur place : rien d'autre à redessiner, les couleurs viennent du mode
    document.querySelectorAll('.jour-nuit').forEach(x => x.setAttribute('aria-checked', String(sombre())));
    if (DJ.S.vue === 'reglages') setTimeout(DJ.redessiner, 320);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => DJ.redessiner());
  /* le menu réduit à ses pictos : au choix, retenu sur l'appareil ; sans choix, réduit sur iPad et grand sur ordinateur */
  const etroit = matchMedia('(max-width: 1099px)');
  function plierMenu() {
    const c = localStorage.getItem('dojo-menu');
    document.getElementById('dj-laterale').toggleAttribute('data-repliee', c ? c === 'reduit' : etroit.matches);
    window.Socle.menuPlie('dj-laterale');
  }
  DJ.A.replierMenu = () => {
    const l = document.getElementById('dj-laterale');
    localStorage.setItem('dojo-menu', l.hasAttribute('data-repliee') ? 'grand' : 'reduit');
    plierMenu();
    l.innerHTML = laterale();
    window.Socle.init(l);
    if (window.SocleLogos && SocleLogos.poser) SocleLogos.poser(l);
  };
  etroit.addEventListener('change', plierMenu);
  plierMenu();
  function laterale() {
    return `<div class="laterale__tete"><span class="laterale__logo"><span data-logo="dojo" data-taille="28"></span><span class="dj-nom-appli">/Dojo</span></span></div>
      <button class="laterale__club" type="button" data-a="choisirClub"><span>${esc(nomClub())}</span>${D.clubs.length > 1 ? P('bas', 'picto--petit') : ''}</button>
      <button class="bouton bouton--plein laterale__nouveau" type="button" data-a="nouveau" title="Nouveau" aria-label="Nouveau">${P('plus')}<span>Nouveau</span></button>
      <nav class="laterale__nav">${MENU.map(lien).join('')}</nav>
      <nav class="laterale__nav laterale__nav--bas">${boutonMode()}${MENU_BAS.map(lien).join('')}</nav>`;
  }
  function barreBas() {
    return (
      '<span class="barre-bas__curseur"></span>' +
      MENU.filter(m => BARRE.includes(m[0]))
        .map(
          ([v, p, n]) =>
            `<a class="onglet-bas" href="#/${v}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="onglet-bas__nom">${n}</span>${badge(v)}</a>`
        )
        .join('') +
      `<button class="onglet-bas" type="button" data-a="menuTel"${BARRE.includes(actif()) ? '' : ' aria-current="page"'}>${P('menu')}<span class="onglet-bas__nom">Plus</span></button>`
    );
  }
  const compte = dansMenu => {
    const montrer = window.Reglages[dansMenu ? 'compteMenu' : 'quiEstLa'],
      detail = D.tous ? 'Tous les clubs' : D.nomDe(D.club);
    return D.mode === 'demo'
      ? montrer({ absent: true, detail: 'Club de démonstration' })
      : D.mode === 'live' && D.moi
        ? montrer({ nom: DJ.M.nom(D.moi), photo: DJ.maPhoto(), detail })
        : '';
  };
  function entete(e) {
    const [titre, sous] = e.titre ? e.titre(DJ.S.id) : ['', ''];
    const sousPage = !!e.parent;
    const outils = e.outils && (DJ.large() || sousPage || e.outilsTel) ? e.outils(DJ.S.id) : '';
    return (
      window.Socle.boutonMenu('dj-laterale') +
      (sousPage
        ? `<button class="bouton-picto" type="button" data-a="retour" aria-label="Retour">${P('gauche')}</button>`
        : '') +
      `<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${sous ? `<span class="entete__sous"${D.mode === 'chargement' ? ' data-attente' : ''}>${esc(sous)}</span>` : ''}</div>` +
      `<div class="dj-entete__outils">${outils}</div>` +
      (sousPage && !DJ.large()
        ? ''
        : `<button class="bouton-picto dj-cloche" type="button" data-a="notifications" aria-label="Notifications${DJ.nNotifs && DJ.nNotifs() ? ', ' + DJ.nNotifs() + ' nouvelles' : ''}">${P('cloche')}${DJ.nNotifs && DJ.nNotifs() ? `<span class="nombre">${Math.min(DJ.nNotifs(), 99)}</span>` : ''}</button>`) +
      compte()
    );
  }
  function bandeauDemo() {
    if (D.mode === 'live' && D.horsLigne)
      return `<div class="bandeau bandeau--attention dj-demo">${P('horsligne')}<span class="bandeau__textes"><span class="bandeau__titre">Hors ligne</span><span class="bandeau__detail">Voici tes dernières données. Tes changements partiront au retour du réseau.</span></span></div>`;
    if (D.mode !== 'demo') return '';
    const servi = /^https?:$/.test(location.protocol);
    return `<div class="bandeau dj-demo">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Club de démonstration</span><span class="bandeau__detail">Tu n’es pas connecté sur cet appareil.</span></span>${servi ? `<a class="bouton bouton--surface bouton--petit" href="${esc(D.adresseConnexion())}">Se connecter</a>` : ''}</div>`;
  }

  /* ---------- dessiner ---------- */
  /* plusieurs demandes à la suite font un seul dessin, après que l'élément touché s'est montré actif */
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
        if (n || !DJ.enGlisse) dessiner(n); // on ne redessine pas sous le doigt (le lâcher redessine)
      },
      {
        cle: DJ.S.vue,
        page: document.getElementById('dj-page'),
        detail: '.dj-deux > :last-child, .reglages-deux > :last-child'
      }
    );
  }
  DJ.redessiner = () => demander(false);
  let pret = false;
  const dessiner = nouvelEcran => D.pendantDessin(() => peindre(nouvelEcran));
  function peindre(nouvelEcran) {
    if (!pret && D.mode !== 'chargement') {
      pret = true;
      lireAdresse(); // les données sont là : une fiche peut se ranger à côté de sa liste
    }
    const e = DJ.ECRANS[DJ.S.vue],
      page = document.getElementById('dj-page'),
      haut = nouvelEcran ? 0 : scrollY;
    const racine = document.getElementById('dj');
    const venu = racine.dataset.vue || '',
      finir = window.Socle.avantDessin(racine, venu),
      placer = window.Colonnes.avant(racine, page);
    racine.dataset.vue = DJ.S.vue;
    racine.classList.toggle('sans-entree', !nouvelEcran);
    racine.classList.toggle('dj--sous-page', !!e.parent);
    if (D.mode === 'chargement') {
      page.innerHTML = window.Socle.squelette(
        {
          aujourdhui: 'jour',
          planning: 'planning',
          reglages: 'reglages',
          reglage: 'reglages',
          eleves: 'deux',
          eleve: 'deux',
          dossier: 'deux',
          groupes: 'deux',
          groupe: 'deux',
          dossiergroupe: 'deux',
          messages: 'deux',
          conversation: 'deux',
          argent: 'argent',
          statistiques: 'chiffres'
        }[DJ.S.vue]
      );
    } else if (D.mode === 'erreur') {
      page.innerHTML = DJ.etat(
        'attention',
        'Le club ne s’ouvre pas',
        D.erreur || 'Réessaie dans un instant.',
        `<button class="bouton" type="button" data-a="recharger">Réessayer</button>`,
        'erreur'
      );
    } else {
      let corps;
      try {
        corps = e.corps(DJ.S.id);
      } catch (x) {
        console.error(x);
        corps = DJ.etat(
          'attention',
          'Cet écran ne s’affiche pas',
          'Une erreur est survenue. Tes données sont bien gardées.',
          '',
          'erreur'
        );
      }
      page.innerHTML = bandeauDemo() + corps;
    }
    document.getElementById('dj-laterale').innerHTML = laterale();
    document.getElementById('dj-bas').innerHTML = barreBas();
    const t = document.getElementById('dj-entete');
    t.innerHTML = entete(e);
    t.classList.toggle('entete--sous-page', !!e.parent);
    document.title = (e.titre ? e.titre(DJ.S.id)[0] + ' · ' : '') + '/Dojo';
    window.Socle.init(document.getElementById('dj'));
    if (window.SocleLogos && SocleLogos.poser) SocleLogos.poser(document.getElementById('dj'));
    // la bande d'onglets défile au téléphone : l'onglet ouvert y reste visible
    page.querySelectorAll('.dossier__onglets').forEach(b => {
      const o = b.querySelector('[aria-selected="true"]');
      if (o && b.scrollWidth > b.clientWidth) b.scrollLeft = o.offsetLeft - (b.clientWidth - o.offsetWidth) / 2;
    });
    // plus loin (une fiche), on avance ; vers l'écran d'où l'on vient, on recule ; à côté, simple fondu
    const rang = v => {
      let n = 0;
      for (let x = DJ.ECRANS[v]; x && x.parent && n < 5; x = DJ.ECRANS[x.parent]) n++;
      return n;
    };
    scrollTo(0, haut);
    placer(nouvelEcran);
    finir(DJ.S.vue, { nouvel: nouvelEcran, sens: Math.sign(rang(DJ.S.vue) - rang(venu)) });
    if (nouvelEcran) page.focus({ preventScroll: true });
  }
  DJ.dessiner = dessiner;

  /* ---------- briques communes ---------- */
  DJ.etat = (picto, titre, texte, bouton, genre) =>
    `<div class="etat${genre ? ' etat--' + genre : ''}">${window.Socle.ko(picto) || `<span class="etat__signe">${P(picto)}</span>`}<p class="etat__titre">${esc(titre)}</p>${texte ? `<p class="etat__texte">${esc(texte)}</p>` : ''}${bouton || ''}</div>`;
  DJ.avatar = (nom, taille) =>
    `<span class="avatar${taille ? ' avatar--' + taille : ''}">${esc(DJ.initiales(nom))}</span>`;

  /* ---------- panneau du bas (au téléphone) ou fenêtre posée (ordinateur) ---------- */
  DJ.panneau = (titre, corps, pied, { sous, outil } = {}) => {
    const d = document.getElementById('dj-panneau');
    const suite = window.Socle.suivre(d);
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="dj-panneau-titre">${esc(titre)}</h2>${sous ? `<p class="t-petit t-second">${esc(sous)}</p>` : ''}</div>${outil || ''}<button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}<div class="panneau__pied">${pied || ''}</div></div>`;
    window.Socle.volet(d);
    window.Socle.init(d);
    window.Socle.ouvrir(d);
    suite();
    return d;
  };
  DJ.fermerPanneau = () => window.Socle.fermer(document.getElementById('dj-panneau'));
  /* décision qui engage : fenêtre avec deux choix */
  DJ.confirmer = ({ titre, texte, oui, non = 'Garder', danger }) =>
    new Promise(ok => {
      const f = document.getElementById('dj-fenetre');
      f.innerHTML = `<div class="fenetre__corps"><h2 class="fenetre__titre" id="dj-fenetre-titre">${esc(titre)}</h2>${texte ? `<p class="fenetre__texte">${esc(texte)}</p>` : ''}<div class="fenetre__boutons"><button class="bouton ${danger ? 'bouton--danger' : 'bouton--principal'} bouton--plein" type="button" data-choix="1">${esc(oui)}</button><button class="bouton bouton--discret bouton--plein" type="button" data-choix="0">${esc(non)}</button></div></div>`;
      f.onclick = ev => {
        const b = ev.target.closest('[data-choix]');
        if (!b) return;
        window.Socle.fermer(f);
        ok(b.dataset.choix === '1');
      };
      window.Socle.ouvrir(f);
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
    if (a && DJ.A[a.dataset.a]) {
      ev.preventDefault();
      // le geste porte sur un élément d'un autre club : c'est dans ce club qu'il s'écrit
      const club = a.dataset.club;
      if (club && club !== D.club && D.autres.has(club)) D.ouvrirClub(club).catch(e => console.warn(e));
      DJ.A[a.dataset.a](a.dataset, a, ev);
      return;
    }
    const va = ev.target.closest('[data-va]');
    if (va) {
      ev.preventDefault();
      DJ.aller(va.dataset.va, va.dataset.id);
    }
  });
  DJ.A.retour = () => DJ.retour();
  DJ.A.recharger = () => location.reload();
  /* le chiffre d'une rubrique : l'écran le donne lui-même, s'il le connaît déjà */
  const infoDe = v => {
    const e = DJ.ECRANS[v];
    return D.mode !== 'chargement' && e && e.info ? e.info() : '';
  };
  DJ.A.menuTel = () => {
    const bloc = l =>
      l.filter(m => !BARRE.includes(m[0])).map(([vue, picto, nom]) => ({ vue, picto, nom, info: infoDe(vue) }));
    DJ.panneau(
      'Menu',
      window.Socle.menuTel({
        compte: compte(true),
        blocs: [bloc(MENU), bloc(MENU_BAS)],
        actif: actif(),
        nuit: sombre()
      })
    );
  };
  DJ.lignesClubs = () =>
    (D.plusieurs()
      ? `<button class="ligne" type="button" data-a="tousLesClubs"${D.tous ? ' aria-selected="true"' : ''}><span class="ligne__textes"><span class="ligne__titre">Tous les clubs</span><span class="ligne__detail">Planning, élèves, messages et argent réunis</span></span>${D.tous ? P('cocher') : ''}</button>`
      : '') +
    D.clubs
      .map(c => {
        const ici = c.id === D.club && !D.tous;
        return `<button class="ligne" type="button" data-a="ouvrirClub" data-id="${esc(c.id)}"${ici ? ' aria-selected="true"' : ''}><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span>${D.plusieurs() ? '<span class="ligne__detail">Ce club seulement</span>' : ''}</span>${ici ? P('cocher') : ''}</button>`;
      })
      .join('');
  DJ.A.tousLesClubs = () => {
    DJ.fermerPanneau();
    D.choisirTous(true);
  };
  /* où créer : demandé dans chaque formulaire quand tous les clubs sont affichés, jamais deviné */
  DJ.ouCreer = (action, d = {}) =>
    D.tous
      ? `<p class="t-petit-fort">Dans quel club ?</p><div class="filtres dj-ou" role="group" aria-label="Club">${D.clubs
          .filter(c => c.id === D.club || D.autres.has(c.id))
          .map(
            c =>
              `<button class="filtre" type="button" aria-pressed="${c.id === D.club}" data-a="creerDans" data-club="${esc(c.id)}" data-suite="${action}" data-jour="${esc(d.jour || '')}" data-h="${esc(d.h || '')}">${c.id === D.club ? P('cocher') : ''}${esc(c.name)}</button>`
          )
          .join('')}</div>`
      : '';
  DJ.A.creerDans = d => DJ.A[d.suite]({ jour: d.jour, h: d.h });
  DJ.A.choisirClub = () => {
    if (D.clubs.length < 2) return;
    DJ.panneau('Choisir le club', `<div class="liste">${DJ.lignesClubs()}</div>`);
  };
  DJ.A.ouvrirClub = d => {
    DJ.fermerPanneau();
    D.mode = 'live';
    D.choisirTous(false);
    if (d.id === D.club) return;
    D.ouvrirClub(d.id).catch(e =>
      window.Socle.message({ etat: 'erreur', titre: 'Le club ne s’ouvre pas', detail: e.message })
    );
  };

  DJ.lireAdresse = lireAdresse;
  DJ.lancer = () => {
    lireAdresse();
    dessiner(true);
    matchMedia('(min-width: 768px)').addEventListener('change', () => dessiner());
  };
})();
