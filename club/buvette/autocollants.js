/* Nouvelle /Buvette — buvette/autocollants.js : les cent onze autocollants Kō et le panneau pour en envoyer un.
   Images : buvette/ko/<nom>.webp (256 px, fond transparent, contour déjà découpé). Pour en ajouter un : l'image et une ligne ici.
   Un autocollant est un message ordinaire : ko = son nom, x (ou txt) = son texte, lu par les notifications,
   la recherche et les autres applis. */
(function () {
  const BV = window.BV,
    D = BV.D,
    esc = BV.esc;
  /* famille : { nom du fichier : ce qu'il dit } */
  const FAMILLES = [
    [
      'Réactions',
      {
        'top': 'Top !',
        'mort-de-rire': 'Mort de rire',
        'surpris': 'Surpris',
        'clin-doeil': 'Clin d’œil',
        'gros-coeur': 'Gros cœur',
        'mouais': 'Mouais…',
        'en-larmes': 'En larmes',
        'trop-content': 'Trop content',
        'merci': 'Merci',
        'a-plus': 'À plus'
      }
    ],
    [
      'Émojis',
      {
        'emoji-en-feu': 'En feu',
        'emoji-champagne': 'Champagne !',
        'emoji-confettis': 'Confettis',
        'emoji-cool': 'Cool',
        'emoji-clin-doeil': 'Petit clin d’œil',
        'emoji-je-croise-les-doigts': 'Je croise les doigts',
        'emoji-amoureux': 'Amoureux',
        'emoji-innocent': 'Innocent',
        'emoji-mort-de-rire': 'Plié de rire',
        'emoji-larmes-de-joie': 'Larmes de joie',
        'emoji-epoustoufle': 'Époustouflé',
        'emoji-rage': 'Fou de rage',
        'emoji-effraye': 'Effrayé',
        'emoji-salut': 'Salut',
        'emoji-ko': 'KO',
        'emoji-malade': 'Malade',
        'emoji-bobo': 'Bobo',
        'emoji-petit-diable': 'Petit diable',
        'emoji-clown': 'Clown',
        'emoji-tete-qui-tourne': 'Tête qui tourne',
        'emoji-bouche-cousue': 'Bouche cousue'
      }
    ],
    [
      'Match et chambrage',
      {
        'tes-pret': 'T’es prêt ?',
        'victoire': 'Victoire',
        'aie': 'Aïe !',
        're-match': 'Re-match ?',
        'incroyable': 'Incroyable !',
        'champion': 'Champion',
        'high-five': 'High five',
        'rate': 'Raté',
        'hs': 'HS',
        'bien-joue': 'Bien joué !'
      }
    ],
    [
      'Padel',
      {
        'pret-en-defense': 'Prêt en défense',
        'smash': 'Smash',
        'apres-la-vitre': 'Après la vitre',
        'je-cours': 'Je cours',
        'au-filet': 'Au filet',
        'on-joue': 'On joue ?',
        'vitre': 'Vitre',
        'bandeja-ratee': 'Bandeja ratée',
        'ma-raquette': 'Ma raquette',
        'vamos': 'Vamos !'
      }
    ],
    [
      'Tennis',
      {
        'service': 'Service',
        'coup-droit': 'Coup droit',
        'revers': 'Revers',
        'volee': 'Volée',
        'balles-partout': 'Balles partout',
        'new-balls': 'New balls',
        'terre-battue': 'Terre battue',
        'dehors': 'Dehors !',
        'la-ligne': 'La ligne ?',
        'a-la-prochaine': 'À la prochaine !'
      }
    ],
    [
      'Vie du club',
      {
        'dispo': 'Dispo !',
        'jarrive': 'J’arrive',
        'il-manque-1': 'Il manque 1',
        'allez': 'Allez !',
        'pret-a-jouer': 'Prêt à jouer',
        'je-me-prepare': 'Je me prépare',
        'pause-cafe': 'Pause café',
        'on-mange': 'On mange ?',
        'annule': 'Annulé ?',
        'sante': 'Santé !'
      }
    ],
    [
      'Émotions',
      {
        'waaah': 'Waaah !',
        'rage': 'Rage',
        'tristesse': 'Tristesse',
        'fou-rire': 'Fou rire',
        'sil-te-plait': 'S’il te plaît',
        'petrifie': 'Pétrifié',
        'panique': 'Panique',
        'petit-sourire-malin': 'Petit sourire malin',
        'a-bout': 'À bout',
        'lets-go': 'Let’s go !'
      }
    ],
    [
      'Humeurs',
      {
        'rouge-de-honte': 'Rouge de honte',
        'sans-commentaire': 'Sans commentaire',
        'bougon': 'Bougon',
        'je-regarde': 'Je regarde',
        'je-meclipse': 'Je m’éclipse',
        'trop-triste': 'Trop triste',
        'choc': 'Choc',
        'dodo': 'Dodo',
        'et-alors': 'Et alors ?',
        'calin-coeur': 'Câlin cœur'
      }
    ],
    [
      'Organiser',
      {
        'qui-joue': 'Qui joue ?',
        'je-reserve': 'Je réserve',
        'quel-niveau': 'Quel niveau ?',
        'quelle-heure': 'Quelle heure ?',
        'jai-oublie': 'J’ai oublié !',
        'terrain-2': 'Terrain 2',
        'je-te-prete': 'Je te prête',
        'covoit': 'Covoit ?',
        'complet': 'Complet !',
        'desole-forfait': 'Désolé forfait'
      }
    ],
    [
      'Avant, après',
      {
        'bon-match': 'Bon match !',
        'la-belle': 'La belle ?',
        'crampe': 'Crampe !',
        'on-range': 'On range',
        'recup': 'Récup',
        'on-partage': 'On partage ?',
        'balle-souvenir': 'Balle souvenir',
        'allez-le-club': 'Allez le club !',
        'trop-tot': 'Trop tôt…',
        '3e-mi-temps': '3e mi-temps !'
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

  /* ---------- choisir ---------- */
  let famille = 0,
    pour = '';
  const recents = () => (D.prefs().kos || []).filter(k => KO.has(k));
  const planche = () => {
    const r = recents(),
      noms = (r.length ? [['Récents', r]] : []).concat(FAMILLES.map(([n, l]) => [n, Object.keys(l)])),
      i = Math.min(famille, noms.length - 1);
    return `<div class="ko-planche"><div class="filtres" role="group" aria-label="Familles d’autocollants">${noms
      .map(
        ([n], j) =>
          `<button class="filtre" type="button" aria-pressed="${j === i}" data-a="familleKo" data-v="${j}">${esc(n)}</button>`
      )
      .join('')}</div><div class="ko-grille">${noms[i][1]
      .map(k => `<button type="button" data-a="envoyerKo" data-v="${k}" data-fermer>${BV.dessinKo(k)}</button>`)
      .join('')}</div></div>`;
  };
  BV.A.autocollants = d => {
    pour = d.id;
    famille = 0;
    BV.panneau('Autocollants', planche());
  };
  BV.A.familleKo = d => {
    famille = +d.v;
    const z = document.querySelector('#bv-panneau[open] .ko-planche');
    if (z) z.outerHTML = planche();
  };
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
