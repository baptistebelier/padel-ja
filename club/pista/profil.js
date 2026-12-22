/* Nouvelle /Pista — pista/profil.js : mon compte et ce que chaque nouveau tournoi reprend, écrit de zéro.
   /api/me (nom, titres, photo), /api/me/password, /api/profile (club, terrains, durées, logos, partenaires, habillage
   de l'écran TV), /api/templates (mes modèles). Le même éditeur de logos et d'habillage sert au tournoi ouvert
   (action tournament/update du moteur). */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const image = u =>
    /^(\/(api\/img|medias)\/[\w./?=&-]+|data:image\/[\w.+-]+;base64,[\w+/=]+)$/.test(u || '') ? u : '';
  const probleme = (titre, e) => window.Socle.message({ etat: 'erreur', titre, detail: e.message });
  const bien = (titre, detail) => window.Socle.message({ etat: 'reussi', titre, detail });
  const vers = async (chemin, corps, methode) => {
    const r = await fetch(
      chemin,
      corps || methode
        ? {
            method: methode || 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corps || {})
          }
        : { credentials: 'include' }
    );
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw new Error(d.error || 'Le serveur ne répond pas.');
    return d;
  };

  /* ---------- les parties des Réglages ---------- */
  let prefs = null,
    lu = false;
  function lirePrefs() {
    if (lu) return;
    lu = true;
    vers('/api/profile').then(
      d => {
        prefs = d.profile || {};
        PI.redessiner();
      },
      () => (lu = false)
    );
  }
  const groupe = (titre, corps) =>
    `<section class="reglages__groupe"><h2 class="reglages__titre">${titre}</h2>${corps}</section>`;
  PI.sectionsProfil = () => {
    const u = D.moi;
    if (D.mode !== 'live' || !u || u.guest) return '';
    lirePrefs();
    const nom = [u.first, u.last].filter(Boolean).join(' ') || u.name || 'Nom à compléter',
      photo = image(u.avatar),
      p = prefs || {},
      resume = [p.club, (p.courts || []).length ? PI.pluriel(p.courts.length, 'terrain') : '', p.ja && 'JA ' + p.ja]
        .filter(Boolean)
        .join(' · ');
    return (
      groupe(
        'Mon profil',
        `<div class="ligne">${photo ? `<img class="pi-photo" src="${esc(photo)}" alt="Ma photo">` : PI.avatar(nom, 'avatar--72')}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${esc([u.club, ...(u.jaTitles || [])].filter(Boolean).join(' · '))}</span></span></div>
        <button class="bouton bouton--surface" type="button" data-a="monProfil">${P('crayon')}<span class="bouton__nom">Modifier mon profil</span></button>
        <button class="bouton bouton--surface" type="button" data-a="monMotDePasse">${P('cadenas')}<span class="bouton__nom">${u.hasPassword ? 'Changer le mot de passe' : 'Choisir un mot de passe'}</span></button>`
      ) +
      groupe(
        'Repris dans chaque nouveau tournoi',
        `<p class="t-petit t-second">${esc(prefs ? resume || 'Rien d’enregistré pour l’instant.' : 'Lecture…')}</p>
        <button class="bouton bouton--surface" type="button" data-a="mesDefauts"${prefs ? '' : ' disabled'}>${P('lieu')}<span class="bouton__nom">Club, terrains et durées</span></button>
        <button class="bouton bouton--surface" type="button" data-a="monHabillage"${prefs ? '' : ' disabled'}>${P('tv')}<span class="bouton__nom">Logos, partenaires et écran TV</span></button>`
      ) +
      groupe(
        'Mes modèles',
        (D.mesModeles || []).length
          ? `<div class="liste">${D.mesModeles.map(m => `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(m.name)}</span>${m.desc ? `<span class="ligne__detail">${esc(m.desc)}</span>` : ''}</span><button class="bouton-picto" type="button" data-a="supprimerModele" data-id="${esc(m.id)}" aria-label="Supprimer le modèle ${esc(m.name)}">${P('corbeille')}</button></div>`).join('')}</div>`
          : '<p class="t-petit t-second">Dans un tournoi : Autres actions, puis « Garder comme modèle ».</p>'
      )
    );
  };

  /* ---------- mon profil ---------- */
  PI.A.monProfil = () => {
    const u = D.moi,
      t = u.jaTitles || [],
      titres = l => [['', 'Aucun']].concat(l.map(x => [x, x]));
    PI.panneau(
      'Mon profil',
      PI.form(
        `<div class="pi-image">${image(u.avatar) ? `<img class="pi-photo" src="${esc(image(u.avatar))}" alt="">` : ''}<label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">Choisir une photo</span><input type="file" accept="image/*" data-photo-compte></label>${image(u.avatar) ? '<button class="bouton bouton--discret" type="button" data-a="retirerPhotoCompte">Retirer</button>' : ''}</div>
        <div class="pi-deux">${PI.champ('first', 'Prénom', u.first, { max: 40 })}${PI.champ('last', 'Nom', u.last, { max: 40 })}</div>${PI.champ('club', 'Club', u.club, { max: 120, aide: 'Si tu es adhérent dans /Buvette, c’est ce club qui compte.' })}
        <div class="pi-deux">${PI.choix(
          'jaT',
          'Juge-arbitre tennis',
          titres(['JAT1', 'JAT2', 'JAT3']),
          t.find(x => /^JAT/.test(x)) || ''
        )}${PI.choix('jaP', 'Juge-arbitre padel', titres(['JAP1', 'JAP2', 'JAP3']), t.find(x => /^JAP/.test(x)) || '')}</div>`
      ),
      PI.pied('garderProfil', 'Enregistrer')
    );
  };
  const garderMoi = async (corps, titre) => {
    try {
      D.moi = Object.assign({}, D.moi, (await vers('/api/me', corps)).user);
      PI.fermerPanneau();
      PI.redessiner();
      bien(titre);
    } catch (e) {
      probleme('Profil non enregistré', e);
    }
  };
  PI.A.garderProfil = () => {
    const o = PI.lire();
    return garderMoi(
      { first: o.first, last: o.last, club: o.club, jaTitles: [o.jaT, o.jaP].filter(Boolean) },
      'Profil enregistré'
    );
  };
  PI.A.retirerPhotoCompte = () => garderMoi({ avatar: '' }, 'Photo retirée');
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-photo-compte]');
    if (!i || !i.files[0]) return;
    try {
      garderMoi(
        { avatar: await window.Appareil.image(i.files[0], { carre: 320, type: 'image/jpeg' }) },
        'Photo enregistrée'
      );
    } catch (e) {
      probleme('Photo non enregistrée', e);
    }
  });
  PI.A.monMotDePasse = () =>
    PI.panneau(
      'Mot de passe',
      PI.form(
        `${D.moi.hasPassword ? PI.champ('current', 'Mot de passe actuel', '', { type: 'password', max: 200 }) : ''}${PI.champ('next', 'Nouveau mot de passe', '', { type: 'password', max: 200, aide: '8 caractères au moins. Tes autres appareils seront déconnectés.' })}`
      ),
      PI.pied('garderMotDePasse', 'Enregistrer')
    );
  PI.A.garderMotDePasse = async () => {
    const o = PI.lire();
    if (o.next.length < 8) return PI.erreur('next', '8 caractères au moins');
    try {
      await vers('/api/me/password', { current: o.current || '', next: o.next });
      D.moi.hasPassword = true;
      PI.fermerPanneau();
      bien('Mot de passe enregistré');
    } catch (e) {
      PI.erreur(o.current === undefined ? 'next' : 'current', e.message);
    }
  };

  /* ---------- repris dans chaque nouveau tournoi ---------- */
  let B = null; // le brouillon ouvert : { p: les valeurs, garder: ce que fait « Enregistrer » }
  const copie = x => JSON.parse(JSON.stringify(x || {}));
  const garderPrefs = async p => {
    prefs = (await vers('/api/profile', { profile: p })).profile || p;
    PI.redessiner();
  };
  const CHAMPS = [
    ['club', 'Club'],
    ['address', 'Adresse'],
    ['ja', 'Juge-arbitre'],
    ['jaNumber', 'Qualification'],
    ['jaPhone', 'Téléphone', { type: 'tel' }],
    ['jaMail', 'E-mail', { type: 'email' }],
    ['balls', 'Balles'],
    ['startTime', 'Heure de début', { type: 'time' }]
  ];
  function vueDefauts() {
    const p = B.p;
    PI.panneau(
      'Club, terrains et durées',
      PI.form(
        `<div class="pi-deux">${CHAMPS.map(([k, l, o]) => PI.champ(k, l, p[k], Object.assign({ max: 120 }, o))).join('')}</div>
        <h3 class="t-corps-fort">Terrains</h3>${p.courts.map((c, i) => `<div class="pi-rangee">${PI.champ('tn' + i, 'Nom', c.name, { max: 40 })}${PI.champ('ts' + i, 'Dès', c.start, { type: 'time' })}<button class="bouton-picto" type="button" data-a="retirerTerrainDefaut" data-i="${i}" aria-label="Retirer ${esc(c.name)}">${P('corbeille')}</button></div>`).join('')}
        <button class="bouton bouton--surface" type="button" data-a="ajouterTerrainDefaut">${P('plus')}<span class="bouton__nom">Ajouter un terrain</span></button>
        <h3 class="t-corps-fort">Durée des matchs, en minutes</h3><div class="pi-deux">${Object.keys(E.DEFAULT_DUR)
          .map(k => PI.champ('du' + k, 'Format ' + k, p.durations[k], { mode: 'numeric', max: 3 }))
          .join('')}</div>`
      ),
      PI.pied('garderDefauts', 'Enregistrer'),
      'Tes tournois déjà créés ne changent pas.'
    );
  }
  const releverDefauts = () => {
    const o = PI.lire(),
      p = B.p;
    CHAMPS.forEach(([k]) => (p[k] = o[k]));
    p.courts.forEach((c, i) => Object.assign(c, { name: o['tn' + i] || c.name, start: o['ts' + i] || c.start }));
    Object.keys(E.DEFAULT_DUR).forEach(k => {
      const n = parseInt(o['du' + k], 10);
      p.durations[k] = n >= 5 && n <= 240 ? n : p.durations[k];
    });
  };
  PI.A.mesDefauts = () => {
    const p = copie(prefs);
    p.courts = (p.courts || []).length
      ? p.courts
      : [1, 2].map(n => ({ name: 'Terrain ' + n, start: p.startTime || '09:00' }));
    p.durations = Object.assign({}, E.DEFAULT_DUR, p.durations || {});
    B = { p };
    vueDefauts();
  };
  PI.A.ajouterTerrainDefaut = () => {
    releverDefauts();
    if (B.p.courts.length < 30)
      B.p.courts.push({ name: 'Terrain ' + (B.p.courts.length + 1), start: B.p.startTime || '09:00' });
    vueDefauts();
  };
  PI.A.retirerTerrainDefaut = d => {
    releverDefauts();
    B.p.courts.splice(+d.i, 1);
    vueDefauts();
  };
  PI.A.garderDefauts = async () => {
    releverDefauts();
    try {
      await garderPrefs(B.p);
      PI.fermerPanneau();
      bien('Réglages enregistrés', 'Ton prochain tournoi les reprendra.');
    } catch (e) {
      probleme('Réglages non enregistrés', e);
    }
  };

  /* ---------- logos, partenaires, habillage de l'écran TV ---------- */
  const LOGOS = [
    ['logo', 'Logo principal', ''],
    ['logoLight', 'Version claire, pour la TV', 'sombre'],
    ['logoDark', 'Version sombre, pour les PDF', '']
  ];
  const COULEURS = [
    ['bg', 'Fond'],
    ['primary', 'Surfaces'],
    ['accent', 'Accent'],
    ['accent2', 'Second accent']
  ];
  const FONDS = [
    ['plain', 'Uni'],
    ['dots', 'Trame de points'],
    ['grid', 'Quadrillage'],
    ['stripes', 'Rayures'],
    ['court', 'Lignes de terrain'],
    ['gradient', 'Dégradé'],
    ['ram-padel', 'Motif padel'],
    ['ram-tennis', 'Motif tennis'],
    ['ram-mixte', 'Motif padel et tennis']
  ];
  const choisir = (cible, nom, u, sombre) =>
    `<div class="pi-image">${image(u) ? `<span class="pi-image__vue${sombre ? ' pi-image__vue--sombre' : ''}"><img src="${esc(image(u))}" alt=""></span>` : ''}${nom ? `<span class="pi-image__nom">${esc(nom)}</span>` : ''}<label class="bouton bouton--surface bouton--petit bouton-fichier"><span class="bouton__nom">${image(u) ? 'Changer' : 'Choisir'}</span><input type="file" accept="image/*" data-habillage="${cible}" aria-label="Choisir l’image : ${esc(nom || 'partenaire')}"></label>${image(u) ? `<button class="bouton-picto" type="button" data-a="retirerImage" data-cible="${cible}" aria-label="Retirer l’image">${P('corbeille')}</button>` : ''}</div>`;
  const interrupteur = (nom, label, on) =>
    `<label class="ligne-reglage"><span class="ligne-reglage__nom">${label}</span><span class="interrupteur"><input type="checkbox" role="switch" data-look="${nom}"${on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
  function vueHabillage() {
    const p = B.p,
      l = p.look;
    PI.panneau(
      'Logos et écran TV',
      PI.form(
        `<h3 class="t-corps-fort">Logo du club</h3>${LOGOS.map(([k, n, s]) => choisir(k, n, p[k], s)).join('')}
        <h3 class="t-corps-fort">Partenaires</h3>${p.sponsors.map((s, i) => `<div class="pile">${PI.champ('sp' + i, 'Partenaire ' + (i + 1), s.name, { max: 60 })}${choisir('sp:' + i, '', s.logo)}<button class="bouton bouton--discret bouton--petit" type="button" data-a="retirerPartenaire" data-i="${i}">Retirer ce partenaire</button></div>`).join('')}
        <button class="bouton bouton--surface" type="button" data-a="ajouterPartenaire">${P('plus')}<span class="bouton__nom">Ajouter un partenaire</span></button>
        <h3 class="t-corps-fort">Écran TV</h3><div>${COULEURS.map(([k, n]) => `<label class="pi-couleur"><span>${n}</span><input type="color" name="co${k}" value="${esc(p.colors[k])}"></label>`).join('')}</div>
        <div class="pi-deux">${PI.choix('font', 'Police des titres', Object.entries(E.LOOK_FONTS), l.font)}${PI.choix('bg', 'Arrière-plan', FONDS, l.bg)}${PI.choix(
          'corners',
          'Angles',
          [
            ['square', 'Droits'],
            ['round', 'Arrondis']
          ],
          l.corners
        )}${PI.choix(
          'style',
          'Titres',
          [
            ['pista', 'Pista'],
            ['street', 'Inclinés et surlignés'],
            ['sobre', 'Droits']
          ],
          l.style
        )}</div>${interrupteur('shadows', 'Ombres', l.shadows)}${interrupteur('borders', 'Contours', l.borders)}${interrupteur('deco', 'Bandes décoratives', l.deco)}`
      ),
      PI.pied('garderHabillage', 'Enregistrer'),
      B.sous
    );
  }
  const releverHabillage = () => {
    const o = PI.lire(),
      p = B.p;
    p.sponsors.forEach((s, i) => (s.name = o['sp' + i] || ''));
    COULEURS.forEach(([k]) => (p.colors[k] = o['co' + k]));
    ['font', 'bg', 'corners', 'style'].forEach(k => (p.look[k] = o[k]));
    document.querySelectorAll('#pi-panneau [data-look]').forEach(i => (p.look[i.dataset.look] = i.checked));
  };
  const ouvrirHabillage = (depart, sous, garder) => {
    const p = copie(depart);
    p.sponsors = Array.isArray(p.sponsors) ? p.sponsors : [];
    p.colors = Object.assign({}, E.RAM_COLORS, p.colors || {});
    p.look = Object.assign({}, E.DEFAULT_LOOK, p.look || {});
    B = { p, sous, garder };
    vueHabillage();
  };
  PI.A.monHabillage = () =>
    ouvrirHabillage(prefs, 'Repris dans chaque nouveau tournoi.', async p => {
      await garderPrefs(p);
      return 'Ton prochain tournoi les reprendra.';
    });
  PI.A.habillageTournoi = () =>
    ouvrirHabillage(D.T.tournament, 'Pour ce tournoi seulement.', async p => {
      const { logo = '', logoLight = '', logoDark = '', sponsors, colors, look } = p;
      await D.agir('tournament/update', { logo, logoLight, logoDark, sponsors, colors, look });
      return 'L’écran TV et les documents suivent.';
    });
  PI.A.garderHabillage = async () => {
    releverHabillage();
    try {
      const detail = await B.garder(B.p);
      PI.fermerPanneau();
      bien('Habillage enregistré', detail);
    } catch (e) {
      probleme('Habillage non enregistré', e);
    }
  };
  const poserImage = (cible, u) => {
    if (cible.startsWith('sp:')) B.p.sponsors[+cible.slice(3)].logo = u;
    else B.p[cible] = u;
    vueHabillage();
  };
  PI.A.retirerImage = d => {
    releverHabillage();
    poserImage(d.cible, '');
  };
  PI.A.ajouterPartenaire = () => {
    releverHabillage();
    if (B.p.sponsors.length < 40) B.p.sponsors.push({ id: 's' + Date.now().toString(36), name: '', logo: '' });
    vueHabillage();
  };
  PI.A.retirerPartenaire = d => {
    releverHabillage();
    B.p.sponsors.splice(+d.i, 1);
    vueHabillage();
  };
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-habillage]');
    if (!i || !i.files[0]) return;
    releverHabillage();
    const c = i.dataset.habillage;
    try {
      poserImage(c, await window.Appareil.image(i.files[0], c.startsWith('sp:') ? { large: 480, haut: 120 } : {}));
    } catch (e) {
      probleme('Image non ajoutée', e);
    }
  });

  /* ---------- mes modèles ---------- */
  const garderModeles = l => {
    D.mesModeles = l || [];
    PI.redessiner();
  };
  PI.A.supprimerModele = async d => {
    const m = (D.mesModeles || []).find(x => x.id === d.id);
    if (!m) return;
    if (!(await PI.confirmer({ titre: 'Supprimer ce modèle ?', texte: m.name, oui: 'Supprimer', danger: true })))
      return;
    try {
      await vers('/api/templates?id=' + encodeURIComponent(m.id), null, 'DELETE');
      garderModeles(D.mesModeles.filter(x => x.id !== m.id));
      bien('Modèle supprimé');
    } catch (e) {
      probleme('Modèle non supprimé', e);
    }
  };
  PI.A.enModele = () =>
    PI.panneau(
      'Garder comme modèle',
      PI.form(PI.champ('nom', 'Nom du modèle', D.T.tournament.name, { max: 60 })),
      PI.pied('garderModele', 'Enregistrer'),
      'La catégorie, la formule, les formats, les terrains et les horaires. Pas les inscrits.'
    );
  PI.A.garderModele = async () => {
    const { nom } = PI.lire();
    if (!nom) return PI.erreur('nom', 'Donne-lui un nom');
    try {
      garderModeles((await vers('/api/templates', { tid: D.tid, name: nom })).mine);
      PI.fermerPanneau();
      bien('Modèle enregistré', nom);
    } catch (e) {
      probleme('Modèle non enregistré', e);
    }
  };
})();
