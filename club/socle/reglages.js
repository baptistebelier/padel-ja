/* Socle — reglages.js : la structure des Réglages, la même dans /Dojo et /Pista (Figma, page 71:2255).
   Un index (mon identité, puis des groupes de lignes) et une page par réglage. Dès 1100 px, la page s'ouvre à côté
   de l'index. Ici : l'index, les blocs, les lignes, le thème, le compte, et la barre « Annuler / Enregistrer ».
   Un formulaire data-garde="nom" garde sa saisie tant qu'elle n'est pas enregistrée, même si l'écran se redessine :
   - Reglages.valeurs(nom, départ) → les valeurs à afficher (la saisie en cours, sinon le départ) ;
   - Reglages.garder(nom, async v => { titre, detail }) → ce que fait « Enregistrer ». */
(function () {
  const doc = document,
    P = (nom, classe) => window.Socle.picto(nom, classe ? 'picto ' + classe : 'picto'),
    esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
    cleMode = doc.documentElement.dataset.app + '-mode';
  let C = { redessiner() {}, appliquerMode() {} };
  const cote = matchMedia('(min-width: 1100px)');

  /* ---------- blocs et lignes ---------- */
  const bloc = (titre, corps) =>
    `<section class="reglages__bloc">${titre ? `<h3 class="reglages__nom">${esc(titre)}</h3>` : ''}${corps}</section>`;
  const rangs = l => `<div class="liste rangs">${l.filter(Boolean).join('')}</div>`;
  const etiquette = (genre, texte) =>
    `<span class="etiquette etiquette--${genre}">${P(genre === 'reussi' ? 'cocher' : genre === 'erreur' ? 'attention' : 'horloge')}${esc(texte)}</span>`;
  /* une ligne : lien (href), bouton (a) ou simple texte ; « plus » est du HTML déjà sûr, posé à droite */
  const rang = o => {
    const dedans = `${o.avant || (o.picto ? P(o.picto) : '')}<span class="ligne__textes"><span class="ligne__titre">${esc(o.titre)}</span>${o.detail ? `<span class="ligne__detail">${esc(o.detail)}</span>` : ''}</span>${o.plus || ''}${o.valeur ? `<span class="t-petit t-second rang__valeur">${esc(o.valeur)}</span>` : ''}${o.fleche === '' ? '' : P(o.fleche || 'droite', 'ligne__chevron')}`,
      attr = (o.attr || '') + (o.choisi ? ' aria-selected="true"' : '');
    if (o.href)
      return `<a class="ligne" href="${esc(o.href)}"${o.dehors ? ' target="_blank" rel="noopener"' : ''}${attr}>${dedans}</a>`;
    return o.a
      ? `<button class="ligne" type="button" data-a="${o.a}"${attr}>${dedans}</button>`
      : `<div class="ligne"${attr}>${dedans}</div>`;
  };
  const visage = (nom, photo, taille) =>
    `<span class="avatar${taille ? ' avatar--' + taille : ''}">${
      photo
        ? `<img src="${esc(photo)}" alt="">`
        : esc(
            String(nom || '?')
              .split(/[\s-]+/)
              .filter(Boolean)
              .slice(0, 2)
              .map(x => x[0].toUpperCase())
              .join('')
          )
    }</span>`;

  /* le même compte, en haut du menu « Plus » : photo, nom entier et une précision (le club, le rôle) */
  const compteMenu = o =>
    `<a class="menu-tel__compte" href="${o.href || '#/reglage/compte'}" data-fermer>${
      o.absent ? `<span class="avatar">${P('joueur', 'picto--petit')}</span>` : visage(o.nom, o.photo)
    }<span class="menu-tel__qui"><span class="menu-tel__nom">${esc(o.absent ? 'Non connecté' : o.nom)}</span>${o.detail ? `<span class="menu-tel__info">${esc(o.detail)}</span>` : ''}</span></a>`;

  /* ---------- le compte connecté, dans l'en-tête de chaque page : on voit d'un coup d'œil si c'est le bon ----------
     { nom, photo, absent } ; absent : personne n'est connecté sur cet appareil */
  const quiEstLa = o => {
    const nom = o.absent ? 'Non connecté' : o.nom,
      // sur tablette, le prénom seul ; au téléphone, la photo seule (tout le nom est dans la page Compte)
      i = nom.indexOf(' '),
      [court, suite] = i > 0 && !o.absent ? [esc(nom.slice(0, i)), esc(nom.slice(i))] : [esc(nom), ''];
    return `<a class="entete__compte" href="${o.href || '#/reglage/compte'}" title="${esc(nom)}" aria-label="${o.absent ? 'Non connecté, ouvrir la page Compte' : 'Compte connecté : ' + esc(nom)}">${
      o.absent
        ? `<span class="avatar avatar--32 entete__absent">${P('joueur', 'picto--petit')}</span>`
        : visage(nom, o.photo, 32)
    }<span class="entete__compte-nom">${court}<span class="entete__compte-suite">${suite}</span></span></a>`;
  };

  /* ---------- l'index : { nom, sous, photo, groupes: [[titre, [[id, picto, nom, valeur]]]] } ----------
     valeur : un texte, ou { reussi: 'Publiée' } pour une étiquette */
  const index = (o, choisi) =>
    `<nav class="reglages reglages__index" aria-label="Réglages"><div class="reglages__moi">${o.avant || visage(o.nom, o.photo)}<span class="ligne__textes"><span class="ligne__titre">${esc(o.nom)}</span>${o.sous ? `<span class="ligne__detail">${esc(o.sous)}</span>` : ''}</span></div>${o.groupes
      .map(([titre, l]) =>
        bloc(
          titre,
          rangs(
            l.map(([id, picto, nom, val]) => {
              const v = val || '',
                genre = typeof v === 'object' ? Object.keys(v)[0] : '';
              return rang({
                picto,
                titre: nom,
                href: `#/${o.vers || 'reglage'}/${id}`,
                choisi: id === choisi,
                valeur: genre ? '' : v,
                plus: genre ? etiquette(genre, v[genre]) : ''
              });
            })
          )
        )
      )
      .join('')}${o.apres || ''}</nav>`;
  /* sur ordinateur : l'index et la page ouverte, côte à côte */
  const deux = (o, choisi, titre, page) =>
    `<div class="colonnes reglages-deux">${index(o, choisi)}<div class="reglages reglages__page"><h2 class="reglages__titre">${esc(titre)}</h2>${page}</div></div>`;
  const seul = page => `<div class="reglages reglages__page">${page}</div>`;

  /* ---------- la saisie en cours ---------- */
  const B = {},
    F = {};
  const texte = v => (v === true ? 'oui' : v === false || v == null ? '' : String(v));
  const compter = b =>
    [...new Set(Object.keys(b.depart).concat(Object.keys(b.v)))].filter(k => texte(b.depart[k]) !== texte(b.v[k]))
      .length;
  const valeurs = (nom, depart) => {
    const b = B[nom];
    if (b && compter(b)) b.depart = depart;
    else B[nom] = { depart, v: Object.assign({}, depart) };
    return B[nom].v;
  };
  const relever = f => {
    const o = {};
    f.querySelectorAll('input[name], textarea[name], select[name]').forEach(i => {
      o[i.name] = i.type === 'checkbox' ? i.checked : i.value;
    });
    f.querySelectorAll('[data-choix-nom]').forEach(d => {
      const s = d.querySelector('.option[aria-selected="true"]');
      o[d.dataset.choixNom] = s ? s.dataset.v : '';
    });
    return o;
  };
  const dire = n => (n ? `${n} changement${n > 1 ? 's' : ''}` : '');
  const barre = nom => {
    const n = compter(B[nom]);
    return `<div class="reglages__barre" data-barre="${nom}"${n ? '' : ' hidden'}><span class="t-petit-fort" role="status">${dire(n)}</span><button class="bouton bouton--surface" type="button" data-reglages-annuler="${nom}"><span class="bouton__nom">Annuler</span></button><button class="bouton bouton--principal" type="submit"><span class="bouton__nom">Enregistrer</span></button></div>`;
  };
  function suivre(f) {
    const nom = f.dataset.garde,
      b = B[nom];
    if (!b) return;
    Object.assign(b.v, relever(f));
    const n = compter(b),
      z = f.querySelector('[data-barre]');
    if (z) {
      z.hidden = !n;
      z.querySelector('[role="status"]').textContent = dire(n);
    }
    f.dispatchEvent(new CustomEvent('saisie', { bubbles: true, detail: { nom, v: b.v } }));
  }
  ['input', 'change'].forEach(t =>
    doc.addEventListener(t, ev => {
      const f = ev.target.closest && ev.target.closest('[data-garde]');
      if (f) suivre(f);
    })
  );
  doc.addEventListener('click', ev => {
    const opt = ev.target.closest('[data-garde] .option');
    // le socle pose d'abord le choix dans la liste
    if (opt) return setTimeout(() => opt.isConnected && suivre(opt.closest('[data-garde]')));
    const non = ev.target.closest('[data-reglages-annuler]');
    if (non) {
      delete B[non.dataset.reglagesAnnuler];
      return C.redessiner();
    }
    const m = ev.target.closest('[data-mode-choix]');
    if (!m) return;
    try {
      localStorage.setItem(cleMode, m.dataset.modeChoix);
    } catch (e) {
      /* stockage interdit : le mode vaut pour cette visite */
    }
    C.appliquerMode();
    C.redessiner();
  });
  doc.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-garde]');
    if (!f) return;
    ev.preventDefault();
    const nom = f.dataset.garde,
      b = window.Socle.envoi(f);
    if (!F[nom] || b.disabled) return;
    suivre(f);
    b.disabled = true;
    try {
      const r = await F[nom](Object.assign({}, B[nom].v));
      if (r) {
        delete B[nom];
        C.redessiner();
        window.Socle.message(Object.assign({ etat: 'reussi' }, r));
      }
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: e.message });
    }
    b.disabled = false;
  });

  /* ---------- apparence ---------- */
  const MODES = { auto: 'Auto', jour: 'Jour', nuit: 'Nuit' };
  const mode = () => {
    try {
      return MODES[localStorage.getItem(cleMode)] ? localStorage.getItem(cleMode) : 'auto';
    } catch (e) {
      return 'auto';
    }
  };
  const vue = m => `<span class="theme__vue" data-vue="${m}"><i></i><span><b></b><u></u><u></u></span></span>`;
  const apparence = () =>
    bloc(
      'Thème',
      `<div class="carte pile"><div class="themes" role="radiogroup" aria-label="Thème">${Object.entries(MODES)
        .map(
          ([m, nom]) =>
            `<button class="theme" type="button" role="radio" aria-checked="${mode() === m}" data-mode-choix="${m}"><span class="theme__vues">${m === 'auto' ? vue('jour') + vue('nuit') : vue(m)}</span><span class="theme__nom">${P('cocher')}${nom}</span></button>`
        )
        .join('')}</div><p class="t-petit t-second">Auto suit ton appareil.</p></div>`
    ) +
    window.Couleurs.reglages() +
    window.Ambiance.reglages();

  /* ---------- compte ---------- */
  const APPLIS = {
    dojo: ['cours', '/Dojo', 'Tes cours et tes élèves'],
    pista: ['trophee', '/Pista', 'Tes tournois'],
    buvette: ['club', '/Buvette', 'La vie du club']
  };
  const adresseAppli = k => {
    const h = location.hostname.match(/^(?:dojo|pista|buvette|ja|coach|club)\.(.+\..+)$/);
    if (h) return `https://${k}.${h[1]}/`;
    return k === 'buvette' ? '/club/' : `/club/${k}.html`;
  };
  /* { nom, detail, photo, connecte, connexion, securite, plus, ancienne, sortir } */
  const compte = o =>
    bloc(
      '',
      rangs([
        rang({
          avant: visage(o.nom, o.photo),
          titre: o.nom,
          detail: o.detail,
          fleche: '',
          plus: o.connecte ? etiquette('reussi', 'Connecté') : ''
        })
      ])
    ) +
    (o.connecte ? '' : `<a class="bouton bouton--principal" href="${esc(o.connexion)}">Se connecter</a>`) +
    (o.plus || '') +
    bloc(
      'Autres applis /RAM',
      rangs(
        Object.keys(APPLIS)
          .filter(k => k !== doc.documentElement.dataset.app)
          .map(k => rang({ picto: APPLIS[k][0], titre: APPLIS[k][1], detail: APPLIS[k][2], href: adresseAppli(k) }))
      )
    ) +
    (o.connecte
      ? bloc(
          'Dépannage',
          rangs([
            rang({
              picto: 'annuler',
              titre: 'Ouvrir l’ancienne version',
              detail: 'Pour 24 h sur cet appareil',
              href: o.ancienne
            })
          ])
        ) +
        `<button class="bouton bouton--surface" type="button" data-a="${o.sortir}">${P('fermer')}<span class="bouton__nom">Se déconnecter</span></button>`
      : '');

  window.Reglages = {
    brancher: c => (C = c),
    cote,
    esc,
    bloc,
    rangs,
    rang,
    etiquette,
    visage,
    quiEstLa,
    compteMenu,
    index,
    deux,
    seul,
    valeurs,
    barre,
    suivre,
    garder: (nom, f) => (F[nom] = f),
    depart: nom => (B[nom] || {}).depart || {},
    /* une saisie qui ne vient pas d'un champ : un terrain ajouté, une durée changée */
    changer(nom, v) {
      B[nom].v = v;
      C.redessiner();
    },
    apparence,
    nomMode: () => MODES[mode()],
    compte
  };
})();
