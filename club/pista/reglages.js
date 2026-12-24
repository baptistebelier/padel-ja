/* Nouvelle /Pista — pista/reglages.js : les Réglages, sur la même structure que /Dojo (Figma 76:1769 et suivants,
   ordinateur 76:2757 et suivants). L'index et la forme des pages viennent du socle (socle/reglages.js).
   Données : /api/me (nom, titres, photo), /api/me/password, /api/profile (ce que chaque nouveau tournoi reprend : club,
   terrains, durées, logos, partenaires, habillage de l'écran TV), /api/templates (mes modèles). */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine,
    R = window.Reglages,
    H = PI.habillage;
  const S = (PI.S.reglages = { choisi: 'profil' });
  const image = H.image;
  const probleme = (titre, e) => window.Socle.message({ etat: 'erreur', titre, detail: e.message });
  const bien = (titre, detail) => window.Socle.message({ etat: 'reussi', titre, detail });

  /* ---------- jour, nuit ---------- */
  PI.appliquerMode = () => {
    let m = '';
    try {
      m = localStorage.getItem('pista-mode');
    } catch (e) {
      /* stockage interdit : le mode de l'appareil */
    }
    if (m === 'jour' || m === 'nuit') document.documentElement.dataset.mode = m;
    else delete document.documentElement.dataset.mode;
  };
  PI.appliquerMode();
  R.brancher({ redessiner: () => PI.redessiner(), appliquerMode: PI.appliquerMode });

  /* ---------- mes données ---------- */
  const connecte = () => D.mode === 'live' && !!D.moi && !D.moi.guest;
  const moi = () => (connecte() ? D.moi : {});
  /* sans réseau, on ne sait pas encore qui est là : on ne dit rien plutôt qu'un faux nom */
  PI.compteEntete = dansMenu => {
    const montrer = R[dansMenu ? 'compteMenu' : 'quiEstLa'];
    return D.mode === 'demo'
      ? montrer({ absent: true, detail: 'Tournoi de démonstration' })
      : connecte()
        ? montrer({ nom: nomDe(D.moi), photo: image(D.moi.avatar), detail: 'Juge-arbitre' })
        : '';
  };
  const SANS_NOM = 'Nom à compléter';
  const nomDe = u => [u.first, u.last].filter(Boolean).join(' ') || u.name || SANS_NOM;
  let prefs = null,
    lecture = '';
  function lirePrefs() {
    if (prefs || lecture === 'en cours' || !connecte()) return;
    if (lecture === 'ratée') return;
    lecture = 'en cours';
    PI.vers('/api/profile').then(
      d => {
        prefs = d.profile || {};
        lecture = '';
        PI.redessiner();
      },
      () => {
        lecture = 'ratée';
        PI.redessiner();
      }
    );
  }
  const garderPrefs = async change => {
    if (!connecte()) throw new Error('Connecte-toi pour enregistrer tes réglages.');
    const p = Object.assign(JSON.parse(JSON.stringify(prefs || {})), change);
    prefs = (await PI.vers('/api/profile', { profile: p })).profile || p;
  };
  /* une page qui a besoin de /api/profile : jamais un formulaire vide à la place de mes vrais réglages */
  const avecPrefs = page => () => {
    lirePrefs();
    if (prefs || !connecte()) return page(prefs || {});
    return lecture === 'ratée'
      ? PI.etat(
          'attention',
          'Tes réglages ne se chargent pas',
          'Vérifie ta connexion, puis réessaie.',
          '<button class="bouton" type="button" data-a="relirePrefs">Réessayer</button>',
          'erreur'
        )
      : window.Socle.roue('Lecture de tes réglages…');
  };
  PI.A.relirePrefs = () => {
    lecture = '';
    PI.redessiner();
  };
  const NOUVEAU = 'Tes tournois déjà créés ne changent pas.';

  /* ---------- mon profil ---------- */
  const TITRES = { jaT: ['JAT1', 'JAT2', 'JAT3'], jaP: ['JAP1', 'JAP2', 'JAP3'] };
  const titre = k => (moi().jaTitles || []).find(x => TITRES[k].includes(x)) || '';
  const profil = p => {
    const u = moi(),
      nom = nomDe(u),
      photo = image(u.avatar),
      v = R.valeurs('profil', {
        first: u.first || '',
        last: u.last || '',
        monClub: u.club || '',
        jaT: titre('jaT'),
        jaP: titre('jaP'),
        ja: p.ja || '',
        jaNumber: p.jaNumber || '',
        jaPhone: p.jaPhone || '',
        jaMail: p.jaMail || ''
      }),
      liste = k => [['', 'Aucun']].concat(TITRES[k].map(x => [x, x]));
    return `<form data-garde="profil" class="pi-reglage">
      <div class="carte reglages__fiche">${R.visage(nom === SANS_NOM ? '' : nom, photo, '72')}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${esc([(u.jaTitles || []).join(', '), u.club].filter(Boolean).join(' · ') || 'Juge-arbitre')}</span></span><label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${photo ? 'Changer la photo' : 'Choisir une photo'}</span><input type="file" accept="image/*" data-photo-compte></label>${photo ? '<button class="bouton bouton--discret" type="button" data-a="retirerPhotoCompte">Retirer</button>' : ''}</div>
      ${R.bloc(
        'Mon compte',
        `<div class="carte reglages__champs">${PI.champ('first', 'Prénom', v.first, { max: 40 })}${PI.champ('last', 'Nom', v.last, { max: 40 })}<div class="reglages__large">${PI.champ('monClub', 'Club', v.monClub, { max: 120, aide: 'Si tu es adhérent dans /Buvette, c’est ce club qui compte.' })}</div>${PI.choix('jaT', 'Juge-arbitre tennis', liste('jaT'), v.jaT)}${PI.choix('jaP', 'Juge-arbitre padel', liste('jaP'), v.jaP)}</div>`
      )}
      ${R.bloc(
        'Affiché sur tes tournois',
        `<div class="carte reglages__champs">${PI.champ('ja', 'Nom', v.ja, { max: 120 })}${PI.champ('jaNumber', 'Qualification', v.jaNumber, { max: 120 })}${PI.champ('jaPhone', 'Téléphone', v.jaPhone, { type: 'tel', max: 120 })}${PI.champ('jaMail', 'E-mail', v.jaMail, { type: 'email', max: 120 })}</div>`
      )}
      ${R.barre('profil')}</form>`;
  };
  const garderMoi = async corps => {
    if (!connecte()) throw new Error('Connecte-toi pour enregistrer ton profil.');
    D.moi = Object.assign({}, D.moi, (await PI.vers('/api/me', corps)).user);
  };
  R.garder('profil', async v => {
    await garderMoi({
      first: v.first.trim(),
      last: v.last.trim(),
      club: v.monClub.trim(),
      jaTitles: [v.jaT, v.jaP].filter(Boolean)
    });
    await garderPrefs({
      ja: v.ja.trim(),
      jaNumber: v.jaNumber.trim(),
      jaPhone: v.jaPhone.trim(),
      jaMail: v.jaMail.trim()
    });
    return { titre: 'Profil enregistré' };
  });
  const garderPhoto = async (avatar, dit) => {
    try {
      await garderMoi({ avatar });
      PI.redessiner();
      bien(dit);
    } catch (e) {
      probleme('Photo non enregistrée', e);
    }
  };
  PI.A.retirerPhotoCompte = () => garderPhoto('', 'Photo retirée');
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-photo-compte]');
    if (!i || !i.files[0]) return;
    try {
      garderPhoto(await window.Appareil.image(i.files[0], { carre: 320, type: 'image/jpeg' }), 'Photo enregistrée');
    } catch (e) {
      probleme('Photo non enregistrée', e);
    }
  });

  /* ---------- club et terrains ---------- */
  const terrainsDe = p =>
    (p.courts || []).length ? p.courts : [1, 2].map(n => ({ name: 'Terrain ' + n, start: p.startTime || '09:00' }));
  const club = p => {
    const l = terrainsDe(p),
      depart = {
        club: p.club || '',
        address: p.address || '',
        balls: p.balls || '',
        startTime: p.startTime || '09:00',
        nb: l.length
      };
    l.forEach((c, i) => Object.assign(depart, { ['tn' + i]: c.name, ['ts' + i]: c.start || '09:00' }));
    const v = R.valeurs('club', depart);
    return `<form data-garde="club" class="pi-reglage">
      ${R.bloc(
        'Le club',
        `<div class="carte reglages__champs">${PI.champ('club', 'Club', v.club, { max: 120 })}${PI.champ('address', 'Adresse', v.address, { max: 120 })}${PI.champ('balls', 'Balles', v.balls, { max: 120 })}${PI.champ('startTime', 'Heure de début', v.startTime, { type: 'time' })}</div>`
      )}
      ${R.bloc(
        'Terrains',
        `<div class="carte pile">${Array.from(
          { length: v.nb },
          (_, i) =>
            `<div class="pi-rangee">${PI.champ('tn' + i, 'Nom', v['tn' + i], { max: 40 })}${PI.champ('ts' + i, 'Dès', v['ts' + i], { type: 'time' })}<button class="bouton-picto" type="button" data-a="retirerTerrainDefaut" data-i="${i}" aria-label="Retirer ${esc(v['tn' + i])}">${P('corbeille')}</button></div>`
        ).join('')}
        ${v.nb < 30 ? `<button class="bouton bouton--surface" type="button" data-a="ajouterTerrainDefaut">${P('plus')}<span class="bouton__nom">Ajouter un terrain</span></button>` : ''}</div>`
      )}
      <p class="t-petit t-second">${NOUVEAU}</p>
      ${R.barre('club')}</form>`;
  };
  const saisieClub = () => R.valeurs('club', R.depart('club'));
  PI.A.ajouterTerrainDefaut = () => {
    const v = Object.assign({}, saisieClub());
    v['tn' + v.nb] = 'Terrain ' + (v.nb + 1);
    v['ts' + v.nb] = v.startTime || '09:00';
    v.nb++;
    R.changer('club', v);
  };
  PI.A.retirerTerrainDefaut = d => {
    const v = Object.assign({}, saisieClub());
    if (v.nb < 2) return window.Socle.message({ etat: 'info', titre: 'Garde au moins un terrain' });
    for (let i = +d.i; i < v.nb - 1; i++) {
      v['tn' + i] = v['tn' + (i + 1)];
      v['ts' + i] = v['ts' + (i + 1)];
    }
    v.nb--;
    delete v['tn' + v.nb];
    delete v['ts' + v.nb];
    R.changer('club', v);
  };
  R.garder('club', async v => {
    const avant = terrainsDe(prefs || {});
    await garderPrefs({
      club: v.club.trim(),
      address: v.address.trim(),
      balls: v.balls.trim(),
      startTime: v.startTime,
      courts: Array.from({ length: v.nb }, (_, i) =>
        Object.assign({}, avant[i], {
          name: v['tn' + i].trim() || 'Terrain ' + (i + 1),
          start: v['ts' + i] || v.startTime || '09:00'
        })
      )
    });
    return { titre: 'Club et terrains enregistrés', detail: 'Ton prochain tournoi les reprendra.' };
  });

  /* ---------- durées des matchs ---------- */
  const FORMATS = {
    A: '3 sets à 6 jeux',
    B: '2 sets à 6 jeux, super jeu décisif',
    C: '2 sets à 4 jeux, super jeu décisif',
    D: '1 set à 9 jeux',
    E: 'Super jeu décisif à 10 points',
    F: '1 set à 4 jeux'
  };
  const durees = p => {
    const depart = {},
      d = Object.assign({}, E.DEFAULT_DUR, p.durations || {});
    Object.keys(E.DEFAULT_DUR).forEach(k => (depart['du' + k] = String(d[k])));
    const v = R.valeurs('durees', depart);
    return `<form data-garde="durees" class="pi-reglage">${R.bloc(
      'Minutes prévues par format',
      `<div class="carte pi-durees">${Object.keys(E.DEFAULT_DUR)
        .map(
          k =>
            `<div class="pi-duree"><b class="pi-duree__lettre">${k}</b><span class="t-petit">${FORMATS[k] || 'Format ' + k}</span><span class="pi-duree__choix"><button class="bouton-picto" type="button" data-a="changerDuree" data-k="${k}" data-de="-5" aria-label="Format ${k} : 5 minutes de moins">${P('moins')}</button><input name="du${k}" inputmode="numeric" maxlength="3" value="${esc(v['du' + k])}" aria-label="Format ${k}, en minutes"><button class="bouton-picto" type="button" data-a="changerDuree" data-k="${k}" data-de="5" aria-label="Format ${k} : 5 minutes de plus">${P('plus')}</button></span></div>`
        )
        .join('')}</div>`
    )}<p class="t-petit t-second">Ces durées servent à calculer tes programmes. ${NOUVEAU}</p>${R.barre('durees')}</form>`;
  };
  const enMinutes = (t, sinon) => {
    const n = parseInt(t, 10);
    return Number.isFinite(n) ? Math.min(240, Math.max(5, n)) : sinon;
  };
  PI.A.changerDuree = (d, btn) => {
    const i = btn.parentElement.querySelector('input');
    i.value = enMinutes(enMinutes(i.value, E.DEFAULT_DUR[d.k]) + +d.de);
    R.suivre(btn.closest('[data-garde]'));
  };
  R.garder('durees', async v => {
    const d = {};
    Object.keys(E.DEFAULT_DUR).forEach(k => (d[k] = enMinutes(v['du' + k], E.DEFAULT_DUR[k])));
    await garderPrefs({ durations: Object.assign({}, (prefs || {}).durations, d) });
    return { titre: 'Durées enregistrées', detail: 'Tes prochains tournois les prendront.' };
  });

  /* ---------- logos et partenaires : enregistrés dès qu'ils sont choisis ---------- */
  const partenaires = p => (Array.isArray(p.sponsors) ? p.sponsors : []);
  const LOGOS = [
    ['logo', 'Principal', 'Affiches et PDF'],
    ['logoLight', 'Clair', 'Écran TV'],
    ['logoDark', 'Sombre', 'PDF imprimés']
  ];
  const logos = p =>
    `${R.bloc(
      'Logo du club',
      `<div class="carte pile">${LOGOS.map(([k, nom, detail]) => {
        const u = image(p[k]);
        return `<div class="pi-logo"><span class="pi-image__vue${u && k === 'logoLight' ? ' pi-image__vue--sombre' : ''}${u ? '' : ' pi-image__vue--vide'}">${u ? `<img src="${esc(u)}" alt="">` : P('photo')}</span><span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${u ? `<button class="bouton-picto" type="button" data-a="retirerLogo" data-k="${k}" aria-label="Retirer le logo ${nom.toLowerCase()}">${P('corbeille')}</button>` : ''}<label class="bouton-picto bouton-fichier">${P(u ? 'crayon' : 'plus')}<input type="file" accept="image/*" data-logo="${k}" aria-label="${u ? 'Changer' : 'Choisir'} le logo ${nom.toLowerCase()}"></label></div>`;
      }).join('')}</div>`
    )}${R.bloc(
      'Partenaires',
      R.rangs(
        partenaires(p)
          .map((s, i) =>
            R.rang({
              avant: image(s.logo)
                ? `<span class="pi-partenaire"><img src="${esc(image(s.logo))}" alt=""></span>`
                : P('photo'),
              titre: s.name || 'Partenaire ' + (i + 1),
              detail: image(s.logo) ? 'Logo ajouté' : 'Sans logo',
              a: 'partenaire',
              attr: ` data-i="${i}"`,
              fleche: 'crayon'
            })
          )
          .concat(
            partenaires(p).length < 40
              ? R.rang({
                  picto: 'plus',
                  titre: 'Ajouter un partenaire',
                  a: 'partenaire',
                  attr: ' data-i="-1"',
                  fleche: ''
                })
              : ''
          )
      )
    )}<p class="t-petit t-second">${NOUVEAU}</p>`;
  const enregistrer = async (change, dit) => {
    try {
      await garderPrefs(change);
      PI.fermerPanneau();
      PI.redessiner();
      bien(dit);
    } catch (e) {
      probleme('Pas enregistré', e);
    }
  };
  PI.A.retirerLogo = d => enregistrer({ [d.k]: '' }, 'Logo retiré');
  let X = null; // le partenaire ouvert : { i, name, logo }
  const vuePartenaire = () =>
    PI.panneau(
      X.i < 0 ? 'Nouveau partenaire' : 'Partenaire',
      PI.form(
        `${PI.champ('nom', 'Nom', X.name, { max: 60 })}<div class="pi-image">${image(X.logo) ? `<span class="pi-image__vue"><img src="${esc(image(X.logo))}" alt=""></span>` : ''}<label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${image(X.logo) ? 'Changer le logo' : 'Choisir un logo'}</span><input type="file" accept="image/*" data-logo-partenaire></label></div>`
      ),
      PI.pied('garderPartenaire', 'Enregistrer') +
        (X.i < 0
          ? ''
          : `<button class="action-panneau action-panneau--danger" type="button" data-a="oterPartenaire">${P('corbeille')}<span class="bouton__nom">Retirer ce partenaire</span></button>`)
    );
  PI.A.partenaire = d => {
    X = Object.assign({ name: '', logo: '' }, partenaires(prefs || {})[+d.i], { i: +d.i });
    vuePartenaire();
  };
  PI.A.garderPartenaire = () => {
    const { nom } = PI.lire(),
      l = partenaires(prefs || {}).slice();
    if (!nom) return PI.erreur('nom', 'Donne son nom');
    if (X.i < 0) l.push({ id: 's' + Date.now().toString(36), name: nom, logo: X.logo });
    else l[X.i] = Object.assign({}, l[X.i], { name: nom, logo: X.logo });
    return enregistrer({ sponsors: l }, 'Partenaire enregistré');
  };
  PI.A.oterPartenaire = () =>
    enregistrer({ sponsors: partenaires(prefs || {}).filter((_, i) => i !== X.i) }, 'Partenaire retiré');
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-logo], [data-logo-partenaire]');
    if (!i || !i.files[0]) return;
    const k = i.dataset.logo;
    try {
      const u = await window.Appareil.image(i.files[0], k ? {} : { large: 480, haut: 120 });
      if (k) return enregistrer({ [k]: u }, 'Logo enregistré');
      X.name = PI.lire().nom;
      X.logo = u;
      vuePartenaire();
    } catch (e) {
      probleme('Image non ajoutée', e);
    }
  });

  /* ---------- écran TV ---------- */
  const OUI = [
    ['shadows', 'Ombres'],
    ['borders', 'Contours'],
    ['deco', 'Bandes décoratives']
  ];
  /* les polices de l'écran TV : chargées seulement quand on ouvre cette page */
  const polices = () => {
    if (document.querySelector('link[data-polices-tv]')) return;
    const l = document.createElement('link');
    Object.assign(l, { rel: 'stylesheet', href: '/fonts/fonts.css' });
    l.dataset.policesTv = '';
    document.head.append(l);
  };
  const styleApercu = v =>
    `--tv-fond:${v.cobg};--tv-carte:${v.coprimary};--tv-accent:${v.coaccent};--tv-second:${v.coaccent2};--tv-police:'${E.LOOK_FONTS[v.font] || 'Anton'}'`;
  const attrApercu = v => ({
    fond: v.bg,
    angles: v.corners,
    titres: v.style,
    ombres: v.shadows ? 'oui' : '',
    contours: v.borders ? 'oui' : '',
    deco: v.deco ? 'oui' : ''
  });
  const tv = p => {
    polices();
    const couleurs = Object.assign({}, E.RAM_COLORS, p.colors || {}),
      depart = Object.assign({}, E.DEFAULT_LOOK, p.look || {});
    H.COULEURS.forEach(([k]) => (depart['co' + k] = String(couleurs[k]).toLowerCase()));
    OUI.forEach(([k]) => (depart[k] = !!depart[k]));
    const v = R.valeurs('tv', depart),
      sigle = image(p.logoLight || p.logo);
    return `<form data-garde="tv" class="pi-reglage">
      ${R.bloc(
        'Aperçu',
        `<div class="pi-apercu-tv" style="${esc(styleApercu(v))}"${Object.entries(attrApercu(v))
          .map(([k, x]) => ` data-${k}="${esc(x)}"`)
          .join(
            ''
          )} aria-label="Aperçu de l’écran TV" role="img"><div class="pi-apercu-tv__tete"><b><span>Open de padel</span></b>${sigle ? `<img src="${esc(sigle)}" alt="">` : ''}</div>${[
          ['Terrain 1', 'Garnier – Dubois', '4 2'],
          ['Terrain 2', 'Roux – Richard', '6 3']
        ]
          .map(([t, n, s]) => `<div class="pi-apercu-tv__match"><small>${t}</small><span>${n}</span><b>${s}</b></div>`)
          .join('')}</div>`
      )}
      ${R.bloc(
        'Couleurs',
        `<div class="carte pi-couleurs">${H.COULEURS.map(([k, n]) => `<label class="pi-teinte"><input type="color" name="co${k}" value="${esc(v['co' + k])}"><span>${n}</span></label>`).join('')}</div>`
      )}
      ${R.bloc(
        'Style',
        `<div class="carte reglages__champs">${PI.choix('font', 'Police des titres', Object.entries(E.LOOK_FONTS), v.font)}${PI.choix('style', 'Titres', H.TITRES, v.style)}${PI.choix('bg', 'Arrière-plan', H.FONDS, v.bg)}${PI.choix('corners', 'Angles', H.ANGLES, v.corners)}</div>`
      )}
      ${R.bloc(
        'Détails',
        `<div class="reglages__groupe">${OUI.map(([k, n]) => `<label class="ligne-reglage"><span class="ligne-reglage__nom">${n}</span><span class="interrupteur"><input type="checkbox" role="switch" name="${k}"${v[k] ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`).join('')}</div>`
      )}
      <p class="t-petit t-second">${NOUVEAU}</p>
      ${R.barre('tv')}</form>`;
  };
  document.addEventListener('saisie', ev => {
    if (ev.detail.nom !== 'tv') return;
    const a = ev.target.querySelector('.pi-apercu-tv');
    a.style.cssText = styleApercu(ev.detail.v);
    Object.assign(a.dataset, attrApercu(ev.detail.v));
  });
  R.garder('tv', async v => {
    const colors = Object.assign({}, (prefs || {}).colors),
      look = Object.assign({}, (prefs || {}).look);
    H.COULEURS.forEach(([k]) => (colors[k] = v['co' + k]));
    ['font', 'style', 'bg', 'corners'].forEach(k => (look[k] = v[k]));
    OUI.forEach(([k]) => (look[k] = !!v[k]));
    await garderPrefs({ colors, look });
    return { titre: 'Écran TV enregistré', detail: 'Ton prochain tournoi le reprendra.' };
  });

  /* ---------- mes modèles ---------- */
  const modeles = () => {
    const l = D.mesModeles || [];
    return `${
      l.length
        ? R.bloc(
            'Repris quand tu crées un tournoi',
            R.rangs(
              l.map(m =>
                R.rang({
                  picto: 'document',
                  titre: m.name,
                  detail: m.desc,
                  a: 'supprimerModele',
                  attr: ` data-id="${esc(m.id)}" aria-label="Supprimer le modèle ${esc(m.name)}"`,
                  fleche: 'corbeille'
                })
              )
            )
          )
        : PI.etat('document', 'Aucun modèle', 'Un modèle garde la formule, les terrains et les horaires d’un tournoi.')
    }<p class="t-petit t-second">Pour en ajouter un, ouvre un tournoi puis « Garder comme modèle ».</p>`;
  };

  /* ---------- compte ---------- */
  const compte = () => {
    const u = moi();
    return R.compte({
      nom: connecte() ? nomDe(u) : 'Démonstration',
      photo: image(u.avatar),
      connecte: D.mode !== 'demo',
      detail: D.mode === 'demo' ? 'Rien n’est enregistré' : D.compte ? 'Connecté avec ' + D.compte : 'Compte /RAM',
      connexion: D.adresseConnexion(),
      ancienne: '/ancienne',
      sortir: 'deconnexion',
      plus: connecte()
        ? R.bloc(
            'Sécurité',
            R.rangs([
              R.rang({
                picto: 'cadenas',
                titre: u.hasPassword ? 'Changer le mot de passe' : 'Choisir un mot de passe',
                a: 'monMotDePasse'
              })
            ])
          )
        : ''
    });
  };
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
      await PI.vers('/api/me/password', { current: o.current || '', next: o.next });
      D.moi.hasPassword = true;
      PI.fermerPanneau();
      bien('Mot de passe enregistré');
    } catch (e) {
      PI.erreur(o.current === undefined ? 'next' : 'current', e.message);
    }
  };
  PI.A.deconnexion = async () => {
    const ok = await PI.confirmer({
      titre: 'Se déconnecter ?',
      texte: 'Tu pourras te reconnecter à tout moment.',
      oui: 'Se déconnecter',
      non: 'Rester'
    });
    if (!ok) return;
    await window.Appareil.memoire.vider();
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    location.reload();
  };

  /* ---------- l'index et les pages ---------- */
  const PAGES = {
    profil: ['Mon profil', avecPrefs(profil)],
    club: ['Club et terrains', avecPrefs(club)],
    durees: ['Durées des matchs', avecPrefs(durees)],
    logos: ['Logos et partenaires', avecPrefs(logos)],
    tv: ['Écran TV', avecPrefs(tv)],
    modeles: ['Mes modèles', modeles],
    notifications: ['Notifications', () => window.Appareil.reglages()],
    apparence: ['Apparence', R.apparence],
    compte: ['Compte', compte]
  };
  const index = () => {
    lirePrefs();
    const u = moi(),
      p = prefs || {},
      n = partenaires(p).length;
    return {
      nom: connecte() ? nomDe(u) : 'Démonstration',
      photo: image(u.avatar),
      sous: [(u.jaTitles || []).join(', '), p.club || u.club].filter(Boolean).join(' · ') || 'Juge-arbitre',
      groupes: [
        ['Moi', [['profil', 'joueur', 'Mon profil', '']]],
        [
          'Mes tournois',
          [
            ['club', 'lieu', 'Club et terrains', (p.courts || []).length ? PI.pluriel(p.courts.length, 'terrain') : ''],
            ['durees', 'horloge', 'Durées des matchs', ''],
            ['logos', 'photo', 'Logos et partenaires', n ? String(n) : ''],
            ['tv', 'tv', 'Écran TV', E.LOOK_FONTS[(p.look || E.DEFAULT_LOOK).font] || ''],
            ['modeles', 'document', 'Mes modèles', (D.mesModeles || []).length ? String(D.mesModeles.length) : '']
          ]
        ],
        [
          'Cette appli',
          [
            ['notifications', 'cloche', 'Notifications', window.Appareil.resume()],
            ['apparence', 'oeil', 'Apparence', R.nomMode()],
            ['compte', 'cadenas', 'Compte', '']
          ]
        ]
      ]
    };
  };
  PI.ECRANS.reglages = {
    choisir: id => (S.choisi = id),
    menu: 'reglages',
    titre: () => ['Réglages', ''],
    corps: () => {
      if (!R.cote.matches) return `<div class="reglages">${R.index(index())}</div>`;
      const id = PAGES[S.choisi] ? S.choisi : 'profil';
      return R.deux(index(), id, PAGES[id][0], PAGES[id][1]());
    }
  };
  PI.ECRANS.reglage = {
    parent: 'reglages',
    menu: 'reglages',
    titre: id => [(PAGES[id] || ['Réglages'])[0], 'Réglages'],
    corps: id => (PAGES[id] ? R.seul(PAGES[id][1]()) : PI.etat('reglages', 'Réglage introuvable', ''))
  };
})();
