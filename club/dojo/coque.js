/* Nouvelle /Dojo — dojo/coque.js : la coque de l'appli (navigation, en-tête, panneaux) et le dessin des écrans.
   Un écran = DJ.ECRANS[nom] = { titre(id) → [titre, sous-titre], corps(id) → HTML, outils?(id) → boutons de l'en-tête
   sur ordinateur, menu: entrée du menu allumée, sousPage: écran ouvert depuis un autre (bouton retour) }.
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

  /* ---------- adresse ↔ écran ---------- */
  function lireAdresse() {
    const [vue, ...reste] = location.hash.replace(/^#\/?/, '').split('/');
    DJ.S.vue = DJ.ECRANS[vue] ? vue : 'aujourdhui';
    DJ.S.id = decodeURIComponent(reste.join('/'));
  }
  DJ.aller = (vue, id) => {
    const h = '#/' + vue + (id ? '/' + encodeURIComponent(id) : '');
    if (location.hash === h) dessiner();
    else location.hash = h;
  };
  DJ.retour = () => {
    if (history.length > 1 && DJ.S.depuis) history.back();
    else DJ.aller((DJ.ECRANS[DJ.S.vue] || {}).parent || 'aujourdhui');
  };
  addEventListener('hashchange', () => {
    const avant = DJ.S.vue;
    lireAdresse();
    DJ.S.depuis = true;
    dessiner(avant !== DJ.S.vue);
  });

  /* ---------- morceaux de la coque ---------- */
  const actif = () => {
    const e = DJ.ECRANS[DJ.S.vue] || {};
    return e.menu || DJ.S.vue;
  };
  const lien = ([v, p, n]) =>
    `<a class="lien-menu" href="#/${v}"${actif() === v ? ' aria-current="page"' : ''}>${P(p)}<span class="lien-menu__nom">${n}</span>${badge(v)}</a>`;
  const badge = v => {
    const n = v === 'messages' && DJ.nonLus ? DJ.nonLus() : 0;
    return n ? `<span class="nombre">${n}</span>` : '';
  };
  const nomClub = () => (D.clubs.find(c => c.id === D.club) || {}).name || (D.get('conf', 'main') || {}).name || '';
  function laterale() {
    return `<div class="laterale__tete"><span class="laterale__logo"><span data-logo="dojo" data-taille="28"></span><span class="dj-nom-appli">/Dojo</span></span></div>
      <button class="laterale__club" type="button" data-a="choisirClub"><span>${esc(nomClub())}</span>${D.clubs.length > 1 ? P('bas', 'picto--petit') : ''}</button>
      <button class="bouton bouton--plein laterale__nouveau" type="button" data-a="nouveau">${P('plus')}<span>Nouveau</span></button>
      <nav class="laterale__nav">${MENU.map(lien).join('')}</nav>
      <nav class="laterale__nav laterale__nav--bas">${MENU_BAS.map(lien).join('')}</nav>`;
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
  function entete(e) {
    const [titre, sous] = e.titre ? e.titre(DJ.S.id) : ['', ''];
    const sousPage = !!e.parent;
    const outils = e.outils && (DJ.large() || sousPage) ? e.outils(DJ.S.id) : '';
    return (
      (sousPage
        ? `<button class="bouton-picto" type="button" data-a="retour" aria-label="Retour">${P('gauche')}</button>`
        : '') +
      `<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''}</div>` +
      `<div class="dj-entete__outils">${outils}</div>` +
      (sousPage && !DJ.large()
        ? ''
        : `<button class="bouton-picto dj-cloche" type="button" data-a="notifications" aria-label="Notifications${DJ.nNotifs && DJ.nNotifs() ? ', ' + DJ.nNotifs() + ' nouvelles' : ''}">${P('cloche')}${DJ.nNotifs && DJ.nNotifs() ? `<span class="nombre">${DJ.nNotifs()}</span>` : ''}</button>`)
    );
  }
  function bandeauDemo() {
    if (D.mode !== 'demo') return '';
    const servi = /^https?:$/.test(location.protocol);
    return `<div class="bandeau dj-demo">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Club de démonstration</span><span class="bandeau__detail">Rien n’est enregistré.</span></span>${servi ? `<a class="bouton bouton--surface bouton--petit" href="${esc(D.adresseConnexion())}">Se connecter</a>` : ''}</div>`;
  }

  /* ---------- dessiner ---------- */
  let prevu = 0;
  DJ.redessiner = () => {
    if (prevu) return;
    prevu = setTimeout(() => {
      prevu = 0;
      if (!DJ.enGlisse) dessiner(); // on ne redessine pas sous le doigt (le lâcher redessine)
    });
  };
  function dessiner(nouvelEcran) {
    const e = DJ.ECRANS[DJ.S.vue],
      page = document.getElementById('dj-page'),
      haut = nouvelEcran ? 0 : scrollY;
    const racine = document.getElementById('dj');
    racine.dataset.vue = DJ.S.vue;
    racine.classList.toggle('dj--sous-page', !!e.parent);
    if (D.mode === 'chargement') {
      page.innerHTML =
        '<div class="dj-chargement"><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div></div>';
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
    scrollTo(0, haut);
    if (nouvelEcran) page.focus({ preventScroll: true });
  }
  DJ.dessiner = dessiner;

  /* ---------- briques communes ---------- */
  DJ.etat = (picto, titre, texte, bouton, genre) =>
    `<div class="etat${genre ? ' etat--' + genre : ''}"><span class="etat__signe">${P(picto)}</span><p class="etat__titre">${esc(titre)}</p>${texte ? `<p class="etat__texte">${esc(texte)}</p>` : ''}${bouton || ''}</div>`;
  DJ.avatar = (nom, taille) =>
    `<span class="avatar${taille ? ' avatar--' + taille : ''}">${esc(DJ.initiales(nom))}</span>`;

  /* ---------- panneau du bas (au téléphone) ou fenêtre posée (ordinateur) ---------- */
  DJ.panneau = (titre, corps, pied) => {
    const d = document.getElementById('dj-panneau');
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><h2 class="panneau__titre" id="dj-panneau-titre">${esc(titre)}</h2><button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}${pied || ''}</div>`;
    window.Socle.init(d);
    window.Socle.ouvrir(d);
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
  DJ.A.menuTel = () =>
    DJ.panneau(
      'Menu',
      `<nav class="liste dj-menu-tel">${MENU.concat(MENU_BAS)
        .filter(m => !BARRE.includes(m[0]))
        .map(
          ([v, p, n]) =>
            `<a class="ligne" href="#/${v}" data-fermer>${P(p)}<span class="ligne__textes"><span class="ligne__titre">${n}</span></span>${P('droite', 'ligne__chevron')}</a>`
        )
        .join('')}</nav>`
    );
  DJ.A.choisirClub = () => {
    if (D.clubs.length < 2) return;
    DJ.panneau(
      'Choisir le club',
      `<div class="liste">${D.clubs
        .map(
          c =>
            `<button class="ligne" type="button" data-a="ouvrirClub" data-id="${esc(c.id)}"${c.id === D.club ? ' aria-selected="true"' : ''}><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span></span>${c.id === D.club ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`
    );
  };
  DJ.A.ouvrirClub = d => {
    DJ.fermerPanneau();
    D.mode = 'live';
    D.ouvrirClub(d.id).catch(e =>
      window.Socle.message({ etat: 'erreur', titre: 'Le club ne s’ouvre pas', detail: e.message })
    );
  };

  DJ.lancer = () => {
    lireAdresse();
    dessiner(true);
    matchMedia('(min-width: 768px)').addEventListener('change', () => dessiner());
  };
})();
