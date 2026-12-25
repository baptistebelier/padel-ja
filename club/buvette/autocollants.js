/* Nouvelle /Buvette — buvette/autocollants.js : les cent onze autocollants Kō et le panneau pour en envoyer un.
   Images : buvette/ko/<nom>.webp (256 px, fond transparent, contour déjà découpé). Pour en ajouter un : l'image et une ligne ici.
   Un autocollant est un message ordinaire : ko = son nom, x (ou txt) = son texte, lu par les notifications,
   la recherche et les autres applis. */
(function () {
  const BV = window.BV,
    D = BV.D,
    esc = BV.esc;
  /* catégorie : { nom du fichier : ce qu'il dit } ; chaque autocollant n'est que dans une. Chacun peut en plus faire les siennes (prefs.koCats). */
  const FAMILLES = [
    [
      'Bonjour, merci',
      {
        'emoji-salut': 'Salut',
        'merci': 'Merci',
        'sil-te-plait': 'S’il te plaît',
        'high-five': 'High five',
        'a-plus': 'À plus',
        'a-la-prochaine': 'À la prochaine !'
      }
    ],
    [
      'Bravo',
      {
        'top': 'Top !',
        'bien-joue': 'Bien joué !',
        'champion': 'Champion',
        'victoire': 'Victoire',
        'incroyable': 'Incroyable !',
        'waaah': 'Waaah !',
        'emoji-en-feu': 'En feu',
        'emoji-cool': 'Cool',
        'emoji-champagne': 'Champagne !',
        'emoji-confettis': 'Confettis'
      }
    ],
    [
      'Encourager',
      {
        'allez': 'Allez !',
        'vamos': 'Vamos !',
        'lets-go': 'Let’s go !',
        'allez-le-club': 'Allez le club !',
        'bon-match': 'Bon match !',
        'emoji-je-croise-les-doigts': 'Je croise les doigts'
      }
    ],
    [
      'On joue ?',
      {
        'on-joue': 'On joue ?',
        'qui-joue': 'Qui joue ?',
        'il-manque-1': 'Il manque 1',
        'dispo': 'Dispo !',
        'pret-a-jouer': 'Prêt à jouer',
        'jarrive': 'J’arrive',
        'je-reserve': 'Je réserve',
        'quel-niveau': 'Quel niveau ?',
        'quelle-heure': 'Quelle heure ?',
        'terrain-2': 'Terrain 2',
        'je-me-prepare': 'Je me prépare',
        'covoit': 'Covoit ?',
        'je-te-prete': 'Je te prête',
        'complet': 'Complet !',
        'annule': 'Annulé ?',
        'desole-forfait': 'Désolé forfait',
        'jai-oublie': 'J’ai oublié !'
      }
    ],
    [
      'Chambrer',
      {
        'tes-pret': 'T’es prêt ?',
        're-match': 'Re-match ?',
        'la-belle': 'La belle ?',
        'clin-doeil': 'Clin d’œil',
        'emoji-clin-doeil': 'Petit clin d’œil',
        'petit-sourire-malin': 'Petit sourire malin',
        'emoji-petit-diable': 'Petit diable',
        'emoji-innocent': 'Innocent',
        'emoji-clown': 'Clown',
        'et-alors': 'Et alors ?',
        'mouais': 'Mouais…',
        'sans-commentaire': 'Sans commentaire',
        'emoji-bouche-cousue': 'Bouche cousue',
        'je-regarde': 'Je regarde',
        'je-meclipse': 'Je m’éclipse'
      }
    ],
    [
      'Rires',
      {
        'mort-de-rire': 'Mort de rire',
        'emoji-mort-de-rire': 'Plié de rire',
        'emoji-larmes-de-joie': 'Larmes de joie',
        'fou-rire': 'Fou rire'
      }
    ],
    [
      'Cœurs et joie',
      {
        'gros-coeur': 'Gros cœur',
        'calin-coeur': 'Câlin cœur',
        'emoji-amoureux': 'Amoureux',
        'trop-content': 'Trop content'
      }
    ],
    [
      'Surprise et peur',
      {
        'surpris': 'Surpris',
        'choc': 'Choc',
        'emoji-epoustoufle': 'Époustouflé',
        'petrifie': 'Pétrifié',
        'panique': 'Panique',
        'emoji-effraye': 'Effrayé',
        'rouge-de-honte': 'Rouge de honte'
      }
    ],
    [
      'Triste, fâché',
      {
        'tristesse': 'Tristesse',
        'trop-triste': 'Trop triste',
        'en-larmes': 'En larmes',
        'bougon': 'Bougon',
        'rage': 'Rage',
        'emoji-rage': 'Fou de rage'
      }
    ],
    [
      'Aïe, fatigué',
      {
        'aie': 'Aïe !',
        'crampe': 'Crampe !',
        'hs': 'HS',
        'a-bout': 'À bout',
        'recup': 'Récup',
        'dodo': 'Dodo',
        'emoji-bobo': 'Bobo',
        'emoji-ko': 'KO',
        'emoji-malade': 'Malade',
        'emoji-tete-qui-tourne': 'Tête qui tourne'
      }
    ],
    [
      'Padel',
      {
        'pret-en-defense': 'Prêt en défense',
        'smash': 'Smash',
        'bandeja-ratee': 'Bandeja ratée',
        'apres-la-vitre': 'Après la vitre',
        'vitre': 'Vitre',
        'au-filet': 'Au filet',
        'je-cours': 'Je cours',
        'ma-raquette': 'Ma raquette',
        'rate': 'Raté'
      }
    ],
    [
      'Tennis',
      {
        'service': 'Service',
        'coup-droit': 'Coup droit',
        'revers': 'Revers',
        'volee': 'Volée',
        'dehors': 'Dehors !',
        'la-ligne': 'La ligne ?',
        'terre-battue': 'Terre battue',
        'new-balls': 'New balls',
        'balles-partout': 'Balles partout',
        'balle-souvenir': 'Balle souvenir'
      }
    ],
    [
      'Au club',
      {
        'pause-cafe': 'Pause café',
        'on-mange': 'On mange ?',
        'on-partage': 'On partage ?',
        'sante': 'Santé !',
        '3e-mi-temps': '3e mi-temps !',
        'trop-tot': 'Trop tôt…',
        'on-range': 'On range'
      }
    ]
  ];
  const KO = new Map(FAMILLES.flatMap(([, l]) => Object.entries(l)));
  BV.AUTOCOLLANTS = [...KO.keys()];
  /* l'image d'un autocollant, ou rien si ce nom n'existe pas (une version plus récente de l'appli) */
  BV.dessinKo = nom =>
    KO.has(nom)
      ? `<img class="ko-auto" src="buvette/ko/${nom}.webp" width="256" height="256" alt="Autocollant : ${esc(KO.get(nom))}" loading="lazy" decoding="async" draggable="false">`
      : '';

  /* ---------- mes catégories : prefs.koCats = [{ n: son nom, l: [autocollants] }] ---------- */
  const FAVORIS = 'Favoris',
    MAX = 12;
  const miennes = () =>
    (D.prefs().koCats || [])
      .filter(c => c && c.n)
      .map(c => ({ n: BV.net(c.n), l: (c.l || []).filter(k => KO.has(k)) }));
  /* change mes catégories : on part toujours de ce qui est gardé */
  const garderCats = change =>
    D.garderPref(p => {
      const l = (p.koCats || []).map(c => ({ n: BV.net(c.n), l: (c.l || []).slice() }));
      change(l);
      p.koCats = l.map(c => ({ n: BV.sur(c.n), l: [...new Set(c.l)].slice(0, 200) }));
    });
  const recents = () => (D.prefs().kos || []).filter(k => KO.has(k));

  /* ---------- choisir ---------- */
  let pour = '',
    // cat : catégorie ouverte ; q : recherche ; tri : ceux que je range (null : j'en envoie un) ; saisie : nom en cours
    E = {};
  const categories = () => {
    const r = recents();
    return [
      ...(r.length ? [{ id: 'recents', n: 'Récents', l: r }] : []),
      ...miennes().map(c => ({ id: 'm:' + c.n, n: c.n, l: c.l, mienne: true })),
      ...FAMILLES.map(([n, l]) => ({ id: 'f:' + n, n, l: Object.keys(l) }))
    ];
  };
  const ouverte = () => {
    const l = categories();
    return l.find(c => c.id === E.cat) || l[0];
  };
  const bouton = k =>
    E.tri
      ? `<button type="button" data-a="cocherKo" data-v="${k}" aria-pressed="${E.tri.has(k)}">${BV.dessinKo(k)}</button>`
      : `<button type="button" data-a="envoyerKo" data-v="${k}" data-fermer>${BV.dessinKo(k)}</button>`;
  /* la grille : la catégorie ouverte, ou ce que trouve la recherche (le texte de l'autocollant ou sa catégorie) */
  const grille = () => {
    const q = BV.plat(E.q.trim()),
      c = ouverte(),
      l = q
        ? [
            ...new Set(
              categories()
                .filter(x => x.id !== 'recents')
                .flatMap(x => x.l.filter(k => BV.plat(KO.get(k) + ' ' + x.n).includes(q)))
            )
          ]
        : c.l;
    return `<div class="ko-resultat"><div class="ko-titre"><h3>${q ? BV.pluriel(l.length, 'trouvé', 'trouvés') : esc(c.n)}</h3>${
      !q && c.mienne && E.tri
        ? `<span class="ko-actions"><button class="filtre" type="button" data-a="nomKo" data-v="renommer">Renommer</button><button class="filtre" type="button" data-a="oterCatKo">Supprimer</button></span>`
        : ''
    }</div>${
      l.length
        ? `<div class="ko-grille">${l.map(bouton).join('')}</div>`
        : `<p class="t-corps t-second">${q ? 'Aucun autocollant. Essaie « bravo » ou « fatigué ».' : 'Rien ici pour l’instant. Touche des autocollants, puis choisis cette catégorie.'}</p>`
    }</div>`;
  };
  /* ranger : je touche les autocollants, puis la catégorie où les mettre */
  const rangement = () => {
    if (!E.tri) return '';
    const c = ouverte(),
      n = E.tri.size,
      noms = [...new Set([FAVORIS, ...miennes().map(x => x.n)])];
    if (E.saisie)
      return `<form class="ko-ranger" data-nom-ko><label class="ko-champ"><span class="t-petit-fort">${E.saisie === 'renommer' ? 'Nouveau nom' : 'Nom de la catégorie'}</span><input type="text" maxlength="24" value="${E.saisie === 'renommer' ? esc(c.n) : ''}" data-ko-nom required></label><button class="bouton bouton--principal" type="submit"><span class="bouton__nom">Valider</span></button></form>`;
    return `<div class="ko-ranger"><p class="t-petit-fort" aria-live="polite">${E.dit ? esc(E.dit) : n ? `${BV.pluriel(n, 'choisi', 'choisis')}. Où ${n > 1 ? 'les' : 'le'} mettre ?` : 'Touche les autocollants à ranger.'}</p><div class="ko-ranger__cats">${noms
      .map(
        x =>
          `<button class="filtre" type="button" data-a="rangerKo" data-v="${esc(x)}"${n ? '' : ' disabled'}>${esc(x)}</button>`
      )
      .join(
        ''
      )}${noms.length < MAX ? '<button class="filtre" type="button" data-a="nomKo" data-v="nouvelle">Nouvelle catégorie</button>' : ''}${c.mienne && n && !E.q ? `<button class="filtre" type="button" data-a="retirerKo">Retirer d’ici</button>` : ''}</div></div>`;
  };
  const planche = () =>
    `<div class="ko-planche"><div class="ko-haut"><label class="recherche">${BV.P('recherche')}<input type="search" placeholder="Chercher : bravo, fatigué…" aria-label="Chercher un autocollant" maxlength="30" value="${esc(E.q)}" data-ko-cherche></label><button class="bouton bouton--surface" type="button" data-a="trierKo" aria-pressed="${!!E.tri}"><span class="bouton__nom">${E.tri ? 'Terminé' : 'Ranger'}</span></button></div><div class="ko-cats" role="group" aria-label="Catégories">${categories()
      .map(
        c =>
          `<button class="ko-cat" type="button" data-a="familleKo" data-v="${esc(c.id)}" aria-pressed="${c === ouverte() || c.id === ouverte().id}">${c.l.length ? `<img src="buvette/ko/${c.l[0]}.webp" alt="" width="48" height="48" loading="lazy" decoding="async" draggable="false">` : `<span class="ko-cat__vide">${BV.P('plus')}</span>`}<span>${esc(c.n)}</span></button>`
      )
      .join('')}</div>${grille()}${rangement()}</div>`;
  const redire = () => {
    const z = document.querySelector('#bv-panneau[open] .ko-planche');
    if (!z) return;
    const x = z.querySelector('.ko-cats').scrollLeft;
    z.outerHTML = planche();
    const n = document.querySelector('#bv-panneau .ko-planche');
    n.querySelector('.ko-cats').scrollLeft = x;
    const nom = n.querySelector('[data-ko-nom]');
    if (nom) nom.focus();
  };
  BV.A.autocollants = d => {
    pour = d.id;
    E = { cat: '', q: '', tri: null, saisie: '', dit: '' };
    BV.panneau('Autocollants', planche());
  };
  BV.A.familleKo = d => {
    Object.assign(E, { cat: d.v, q: '', saisie: '', dit: '' });
    redire();
  };
  BV.A.trierKo = () => {
    Object.assign(E, { cat: ouverte().id, tri: E.tri ? null : new Set(), saisie: '', dit: '' });
    redire();
  };
  BV.A.cocherKo = d => {
    if (!E.tri.delete(d.v)) E.tri.add(d.v);
    E.dit = '';
    redire();
  };
  const ranger = nom => {
    const l = [...E.tri];
    garderCats(cats => {
      const c = cats.find(x => x.n === nom);
      if (c) c.l.push(...l);
      else cats.push({ n: nom, l });
    });
    E.dit = l.length ? `${BV.pluriel(l.length, 'autocollant')} dans ${nom}` : `${nom} est créée`;
    E.tri.clear();
  };
  BV.A.rangerKo = d => {
    ranger(d.v);
    redire();
  };
  BV.A.retirerKo = () => {
    const nom = ouverte().n,
      n = E.tri.size;
    garderCats(cats => cats.forEach(c => c.n === nom && (c.l = c.l.filter(k => !E.tri.has(k)))));
    E.dit = `${BV.pluriel(n, 'autocollant retiré', 'autocollants retirés')} de ${nom}`;
    E.tri.clear();
    redire();
  };
  BV.A.nomKo = d => {
    E.saisie = d.v;
    redire();
  };
  /* la catégorie s'en va, les autocollants restent dans leur catégorie d'origine */
  BV.A.oterCatKo = () => {
    const nom = ouverte().n;
    garderCats(cats => {
      const i = cats.findIndex(c => c.n === nom);
      if (i >= 0) cats.splice(i, 1);
    });
    Object.assign(E, { cat: '', dit: `${nom} est supprimée` });
    redire();
  };
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('[data-nom-ko]')) return;
    ev.preventDefault();
    const nom = ev.target.querySelector('[data-ko-nom]').value.trim().replace(/\s+/g, ' '),
      avant = ouverte().n;
    if (!nom) return;
    if (E.saisie === 'renommer') {
      const pris = nom !== avant && miennes().some(c => c.n === nom);
      if (!pris) garderCats(cats => cats.forEach(c => c.n === avant && (c.n = nom)));
      E.dit = pris ? 'Ce nom existe déjà.' : '';
      if (!pris) E.cat = 'm:' + nom;
    } else {
      ranger(nom);
      E.cat = 'm:' + nom;
    }
    E.saisie = '';
    redire();
  });
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-ko-cherche]')) return;
    E.q = ev.target.value;
    const z = document.querySelector('#bv-panneau .ko-resultat');
    if (z) z.outerHTML = grille();
  });
  BV.A.envoyerKo = d => {
    const x = KO.get(d.v);
    if (!x || !pour) return;
    const dit = `Autocollant « ${x} »`,
      rep = BV.repondA && BV.repondA.ref === pour ? { rep: BV.repondA.id } : {};
    if (pour.startsWith('s:')) BV.ecrireSuivi(pour.slice(2), dit, '', { ko: d.v });
    else
      D.modifier('msg', BV.nouvelId('m'), o =>
        Object.assign(o, { ref: pour, by: D.moi, at: Date.now(), x: dit, ko: d.v }, rep)
      );
    BV.repondA = null;
    D.garderPref(p => (p.kos = [d.v].concat((p.kos || []).filter(k => k !== d.v)).slice(0, 8)));
    window.Colonnes.bas();
  };
})();
