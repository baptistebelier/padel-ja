/* Nouvelle /Buvette — buvette/moi.js : Moi. Mon identité, mon jeu, ma famille, mes trophées, mes réglages ; rejoindre un club.
   La structure (index, blocs, lignes, « Enregistrer ») est la brique commune des trois applis : socle/reglages.js. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    R = window.Reglages,
    esc = BV.esc,
    t = BV.t;

  /* ---------- trophées : mêmes seuils que le serveur, les compteurs viennent de lui ---------- */
  const PALIERS = ['Bronze', 'Argent', 'Or', 'Platine'],
    TROPHEES = [
      ['like', 'Supporter', 'Aimer les publications du club', [10, 100, 400, 1000]],
      ['com', 'Commentateur', 'Commenter les publications', [5, 50, 200, 500]],
      ['msg', 'Pilier des groupes', 'Écrire dans les discussions', [20, 250, 1000, 3000]],
      ['react', 'Expressif', 'Réagir aux messages', [10, 100, 400, 1000]],
      ['evt', 'Toujours partant', 'S’inscrire aux événements du club', [1, 5, 15, 30]],
      ['volu', 'Coup de main', 'Aider à organiser un événement', [1, 3, 8, 15]],
      ['stage', 'Stagiaire', 'S’inscrire à des stages', [1, 3, 6, 10]],
      ['train', 'Assidu', 'Confirmer sa présence aux cours', [5, 25, 60, 120]],
      ['streak', 'Sur sa lancée', 'Des cours d’affilée sans absence', [4, 10, 20, 40]],
      ['team', 'Esprit d’équipe', 'Répondre présent à son équipe', [1, 5, 15, 40]],
      ['live', 'Tribune', 'Encourager son équipe', [5, 50, 200, 500]],
      ['palm', 'Palmarès', 'Ajouter ses résultats', [1, 10, 30, 75]],
      ['rank', 'Classement à jour', 'Mettre à jour son classement', [1, 3, 6, 10]],
      ['poll', 'Citoyen', 'Voter aux sondages', [1, 10, 25, 50]],
      ['follow', 'Réseau', 'Suivre d’autres adhérents', [3, 15, 40, 100]],
      ['fidele', 'Fidèle', 'Ancienneté au club, décernée par le bureau', [1, 3, 5, 10]],
      ['pres', 'Toujours sur le court', 'Être pointé présent aux cours', [5, 20, 50, 100]],
      ['match', 'Compétiteur', 'Jouer des rencontres par équipe', [1, 5, 15, 30]],
      ['tourn', 'Habitué des tournois', 'Finir des tournois du club', [1, 3, 8, 15]]
    ],
    CADRES = [
      ['Sans cadre', 0],
      ['Bronze', 150],
      ['Argent', 500],
      ['Or', 1200],
      ['Platine', 2500],
      ['Diamant', 5000],
      ['Légende', 10000]
    ];
  const rang = pts => CADRES.reduce((r, [, m], i) => (pts >= m ? i : r), 0);
  const jauge = (nom, v, max) =>
    `<div class="progression__piste" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}" aria-label="${esc(nom)}"><span style="--v:${Math.min(100, Math.round((100 * v) / max))}%"></span></div>`;
  const mesTrophees = () => {
    const c = (D.comptes || {})[D.moi] || {};
    return TROPHEES.map(([id, nom, d, s]) => ({ nom, d, s, v: +c[id] || 0 }))
      .map(x => ({ ...x, n: x.s.filter(y => x.v >= y).length }))
      .sort((a, b) => b.n - a.n || b.v / b.s[0] - a.v / a.s[0]);
  };
  const trophees = () => {
    const pts = M.points(D.moi),
      i = rang(pts),
      suite = CADRES[i + 1],
      l = mesTrophees();
    const top = Object.entries(D.scores || {})
      .filter(([k, v]) => v > 0 && D.get('member', k))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    return `<div class="bv-fonce bv-solde"><span class="bv-fonce__sur">${i ? 'Cadre ' + CADRES[i][0] : 'Tes points'}</span><span class="bv-solde__n">${BV.nombre(pts)}</span>${suite ? `${jauge('Prochain cadre', pts - CADRES[i][1], suite[1] - CADRES[i][1])}<span class="bv-fonce__detail">Encore ${BV.nombre(suite[1] - pts)} points pour ${suite[0]}</span>` : '<span class="bv-fonce__detail">Tu as tous les cadres.</span>'}</div>
      ${R.bloc(
        'Trophées',
        `<div class="bv-trophees">${l
          .map(x => {
            const but = x.s[Math.min(x.n, 3)];
            return `<article class="carte bv-trophee" data-palier="${x.n}"><div class="bv-bloc__tete"><span class="avatar">${P(x.n ? 'trophee' : 'cadenas')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${esc(x.d)}</span></span></div>${jauge(x.nom, x.v, but)}<span class="t-petit t-second">${x.n === 4 ? 'Platine obtenu' : `${x.v} sur ${but} pour ${PALIERS[x.n]}`}</span></article>`;
          })
          .join('')}</div>`
      )}
      ${top.length > 2 ? R.bloc('Les plus actifs du club', BV.liste(top.map(([k, v], j) => BV.ligne({ href: '#/adherent/' + k, avant: `<span class="bv-rang">${j + 1}</span>`, titre: M.nom(k), choisi: k === D.moi, fin: `<b>${BV.nombre(v)}</b>` })))) : ''}`;
  };

  /* ---------- mon jeu, mes infos ---------- */
  const garde = (nom, corps) =>
    `<form class="reglages" data-garde="${nom}" autocomplete="off">${corps}${R.barre(nom)}</form>`;
  const jeu = () => {
    const m = M.fiche(D.moi),
      v = R.valeurs('jeu', {
        pl: m.pl ? String(m.pl) : '',
        r: m.r || 'NC',
        lic: BV.net(m.lic),
        resVis: m.resVis || 'club'
      });
    return `${garde(
      'jeu',
      `<div class="carte pile">${BV.champsNiveau({ pl: v.pl, r: v.r })}${BV.champ('lic', 'Numéro de licence', v.lic, { max: 20 })}${BV.choix(
        'resVis',
        'Qui voit mes résultats',
        [
          ['club', 'Tout le club'],
          ['moi', 'Moi et l’équipe du club']
        ],
        v.resVis
      )}</div>`
    )}${BV.fichePista() ? R.bloc('Mes tournois /Pista', BV.fichePista()) : ''}${R.bloc('Mes résultats', mesResultats() || '<p class="t-petit t-second">Ajoute ton premier match.</p>')}${BV.bouton('Ajouter un résultat', 'nouvellePub', { picto: 'plus', attr: ' data-v="resultat"' })}`;
  };
  R.garder('jeu', v => {
    D.modifier('member', D.moi, m => {
      if (v.pl) m.pl = +v.pl;
      else delete m.pl;
      Object.assign(m, { r: v.r, lic: v.lic.trim(), resVis: v.resVis });
    });
    BV.suivreJeu(v);
    return { titre: 'Ton jeu est à jour' };
  });
  /* mes derniers matchs et tournois */
  const mesResultats = () => {
    const m = M.fiche(D.moi);
    return BV.liste(
      (m.res || [])
        .slice(0, 20)
        .map(r =>
          BV.ligne({
            picto: r.w ? 'trophee' : 'jouer',
            titre: BV.net(r.opp) || 'Match',
            detail: [BV.net(r.sc), BV.net(r.ctx), r.d ? BV.net(r.d) : ''].filter(Boolean).join(' · '),
            fin: `${r.perf ? BV.etiquette('attention', 'Perf') : ''}${BV.etiquette(r.w ? 'reussi' : 'neutre', r.w ? 'Gagné' : 'Perdu')}`
          })
        )
        .concat(
          (m.pres || []).slice(0, 20).map(p =>
            BV.ligne({
              picto: 'trophee',
              titre: BV.net(p.t || p.name) || 'Tournoi',
              detail: BV.net(p.date || p.d),
              fin: `<b>${t(p.place)}</b>`
            })
          )
        )
    );
  };
  const infos = () => {
    const m = M.fiche(D.moi),
      c = m.ct || {},
      photo = M.photo(D.moi),
      v = R.valeurs('infos', {
        n: BV.net(m.n),
        bd: m.bd || '',
        g: m.g || '',
        tel: BV.net(c.tel),
        mail: BV.net(c.mail),
        ctOk: !!m.ctOk,
        photoOk: m.photoOk !== false
      });
    return `<div class="carte bv-identite">${BV.visage(D.moi, 72)}<div class="bv-boutons"><label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${photo ? 'Changer la photo' : 'Choisir une photo'}</span><input type="file" accept="image/*" data-photo-de="${esc(D.moi)}"></label>${photo ? BV.bouton('Retirer', 'retirerPhoto', { genre: 'discret' }) : ''}</div></div>${garde(
      'infos',
      `<div class="carte pile">${BV.champ('n', 'Prénom et nom', v.n, { requis: true, max: 60 })}<div class="bv-champs-2">${BV.champ('bd', 'Naissance', v.bd, { type: 'date' })}${BV.choix(
        'g',
        'Sexe',
        [
          ['', 'Pas indiqué'],
          ['F', 'Femme'],
          ['H', 'Homme']
        ],
        v.g
      )}</div>${BV.champ('tel', 'Téléphone', v.tel, { type: 'tel', max: 20 })}${BV.champ('mail', 'E-mail de contact', v.mail, { type: 'email', max: 120 })}</div>${R.bloc('Confidentialité', `<div class="reglages__groupe">${BV.inter('ctOk', 'Montrer mes coordonnées aux adhérents', v.ctOk)}${BV.inter('photoOk', 'J’accepte d’être en photo', v.photoOk)}</div>`)}`
    )}`;
  };
  R.garder('infos', v => {
    if (!v.n.trim()) throw new Error('Ton nom est obligatoire.');
    D.modifier('member', D.moi, m =>
      Object.assign(m, {
        n: BV.sur(v.n.trim()),
        bd: v.bd,
        g: v.g,
        ctOk: v.ctOk,
        photoOk: v.photoOk,
        ct: Object.assign({}, m.ct, { tel: BV.sur(v.tel.trim()), mail: BV.sur(v.mail.trim()) })
      })
    );
    BV.suivreNom(v.n);
    return { titre: 'Tes infos sont à jour' };
  });
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-photo-de]');
    if (!i || !i.files[0]) return;
    try {
      const u = await BV.envoyerMedia(i.files[0], { carre: 320 });
      D.modifier('member', i.dataset.photoDe, m => (m.photo = u));
      BV.dire('Photo changée');
    } catch (e) {
      BV.dire('Photo pas enregistrée', e.message, 'erreur');
    }
  });
  BV.A.retirerPhoto = () => D.modifier('member', D.moi, m => delete m.photo);

  /* ---------- ma famille ---------- */
  const famille = () => {
    const l = M.enfants();
    return `${l.length ? l.map(k => `<div class="carte pile"><div class="bv-bloc__tete">${BV.visage(k)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span><span class="ligne__detail">${esc([M.fiche(k).bd ? 'Né le ' + BV.date(M.fiche(k).bd).toLocaleDateString('fr-FR') : '', M.niveau(k)].filter(Boolean).join(' · '))}</span></span></div><div class="bv-boutons">${BV.bouton('Modifier', 'enfant', { id: k, picto: 'crayon' })}<a class="bouton bouton--surface" href="#/suivi/${esc(k)}">${P('cours')}<span class="bouton__nom">Son suivi</span></a></div></div>`).join('') : BV.etat('joueur', 'Pas encore d’enfant', 'Ajoute ton enfant pour suivre ses cours et répondre pour lui.')}${BV.bouton('Ajouter un enfant', 'enfant', { picto: 'plus', genre: 'principal', plein: true })}`;
  };
  BV.A.enfant = d => {
    const k = d.id,
      m = k ? M.fiche(k) : {},
      gr = M.groupes().filter(g => !g.once);
    BV.feuille(k ? 'Modifier' : 'Ajouter un enfant', {
      nom: 'enfant',
      id: k || '',
      bouton: k ? 'Enregistrer' : 'Ajouter',
      corps: `${BV.champ('n', 'Prénom et nom', BV.net(m.n), { requis: true, max: 60 })}<div class="bv-champs-2">${BV.champ('bd', 'Naissance', m.bd, { type: 'date', requis: true })}${BV.choix(
        'g',
        'Sexe',
        [
          ['F', 'Fille'],
          ['H', 'Garçon']
        ],
        m.g || 'F'
      )}</div>${k ? '' : gr.length ? BV.choix('groupe', 'Son cours', [['', 'Je ne sais pas encore'], ...gr.map(g => [g.id, BV.net(g.name)])], '') : ''}${BV.inter('photoOk', 'J’accepte les photos de mon enfant', !!m.photoOk, 'photo')}`
    });
  };
  BV.envoi('enfant', (v, f) => {
    const neuf = !f.dataset.id,
      k = f.dataset.id || 'k' + Date.now();
    if (!v.bd || v.bd > BV.auj()) throw new Error('Vérifie sa date de naissance.');
    D.modifier('member', k, m =>
      Object.assign(m, neuf ? { r: 'NC', role: 'Jeune', team: '', parent: D.moi, res: [] } : {}, {
        n: BV.sur(v.n),
        bd: v.bd,
        g: v.g,
        photoOk: v.photoOk
      })
    );
    if (neuf) {
      D.modifier('member', D.moi, m => (m.kids = (m.kids || []).concat(k)));
      if (v.groupe) D.modifier('group', v.groupe, g => (g.mem = (g.mem || []).concat(k)));
    }
    BV.dire(neuf ? 'Enfant ajouté' : 'Enregistré');
  });

  /* ---------- favoris, notifications ---------- */
  const favoris = () => {
    const l = (D.prefs().favs || []).map(i => D.get('post', i)).filter(Boolean),
      s = (D.prefs().follow || []).filter(k => D.get('member', k)),
      b = (D.prefs().blocked || []).filter(k => D.get('member', k)),
      c = (D.prefs().cachees || []).length;
    return `${R.bloc('Publications', BV.liste(l.map(p => BV.ligne({ a: 'ouvrirPub', id: p.id, picto: M.sorte(p)[0], titre: M.titre(p) || BV.net(p.body).slice(0, 60) || M.sorte(p)[1], detail: M.nom(M.auteur(p)) }))) || '<p class="t-petit t-second">Garde une publication avec « Enregistrer dans mes favoris ».</p>')}${R.bloc('Adhérents suivis', BV.liste(s.map(k => BV.ligne({ href: '#/adherent/' + k, avant: BV.visage(k), titre: M.nom(k), detail: M.niveau(k) }))) || '<p class="t-petit t-second">Tu ne suis personne pour l’instant.</p>')}${b.length ? R.bloc('Adhérents bloqués', BV.liste(b.map(k => BV.ligne({ avant: BV.visage(k), titre: M.nom(k), fin: BV.bouton('Débloquer', 'bloquer', { id: k }) })))) : ''}${c ? BV.bouton(`Remontrer ${BV.pluriel(c, 'publication masquée', 'publications masquées')}`, 'remontrer') : ''}`;
  };
  BV.A.remontrer = () => {
    D.garderPref(p => (p.cachees = []));
    BV.dire('Publications remises');
  };
  const TYPES = {
    resa: ['Mes cours', 'Réservations, rappels, annulations'],
    club: ['Le club', 'Annonces et événements'],
    chan: ['Discussions', 'Les messages de mes groupes'],
    suivi: ['Mon enseignant', 'Bilans, messages et vidéos'],
    team: ['Mon équipe', 'Convocations et scores'],
    live: ['Rencontres en direct', ''],
    play: ['Parties', 'Une partie de mon niveau'],
    follow: ['Adhérents suivis', 'Leurs résultats'],
    mine: ['Mes publications', 'Réactions et commentaires']
  };
  let calme = null;
  const notifications = () => {
    const n = D.prefs().nset || {},
      live = D.mode === 'live',
      ici = 'Notification' in window && Notification.permission === 'granted';
    if (live && !calme) {
      calme = {};
      D.api('/api/ram/push/calme').then(
        c => {
          calme = c;
          BV.redessiner();
        },
        () => {}
      );
    }
    const heure = (nom, label, v) =>
      `<label class="appareil__heure"><span class="t-petit t-second">${label}</span><select data-calme="${nom}" data-calme-bv aria-label="${label} des heures calmes">${Array.from({ length: 24 }, (x, h) => `<option value="${h}"${h === +v ? ' selected' : ''}>${h} h</option>`).join('')}</select></label>`;
    return `${live ? `<div class="carte pile"><p class="t-carte">${ici ? 'Activées sur cet appareil' : 'Pas encore activées ici'}</p><p class="t-petit t-second">Sur iPhone, ajoute d’abord l’appli à l’écran d’accueil.</p><button class="bouton ${ici ? 'bouton--surface' : 'bouton--principal'}" type="button" data-appareil="${ici ? 'essai' : 'activer'}">${P(ici ? 'envoyer' : 'cloche')}<span class="bouton__nom">${ici ? 'Envoyer un essai' : 'Activer sur cet appareil'}</span></button></div>` : '<div class="carte"><p class="t-corps">Connecte-toi pour recevoir les notifications du club.</p></div>'}${R.bloc(
      'Ce que je reçois',
      `<div class="reglages__groupe">${Object.entries(TYPES)
        .map(
          ([k, [nom, d]]) =>
            `<label class="ligne-reglage"><span class="ligne-reglage__nom"><b class="t-corps-fort">${nom}</b>${d ? `<span class="t-petit t-second appareil__detail">${d}</span>` : ''}</span><span class="interrupteur"><input type="checkbox" role="switch" data-type-notif="${k}"${n[k] === false ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`
        )
        .join('')}</div>`
    )}${calme && calme.de != null ? R.bloc('Heures calmes', `<div class="reglages__groupe"><label class="ligne-reglage"><span class="ligne-reglage__nom"><b class="t-corps-fort">${calme.on ? `De ${calme.de} h à ${calme.a} h` : 'Heures calmes'}</b><span class="t-petit t-second appareil__detail">Rien ne sonne, tout arrive au réveil.</span></span><span class="interrupteur"><input type="checkbox" role="switch" data-notif="calme"${calme.on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>${calme.on ? `<div class="appareil__heures">${heure('de', 'Début', calme.de)}${heure('a', 'Fin', calme.a)}</div>` : ''}</div>`) : ''}`;
  };
  document.addEventListener('change', ev => {
    const d = ev.target.dataset || {};
    if (d.typeNotif) D.garderPref(p => ((p.nset = p.nset || {})[d.typeNotif] = ev.target.checked));
    // l'enregistrement est fait par le socle (appareil.js) ; ici on garde seulement ce qui est affiché
    if (calme && d.notif === 'calme') calme = { ...calme, on: ev.target.checked };
    if (calme && d.calme) calme = { ...calme, [d.calme]: +ev.target.value };
  });

  /* ---------- cotisation, compte ---------- */
  const cotisation = () => {
    const m = M.fiche(D.moi),
      c = M.conf(),
      ok = D.valide;
    return `<div class="carte pile"><div class="bv-bloc__tete"><span class="t-carte">Adhésion${c.season && c.season !== 'demo' ? ' ' + esc(c.season) : ''}</span>${BV.etiquette(ok ? 'reussi' : 'attention', ok ? 'À jour' : 'À valider')}</div>${ok ? '<p class="t-corps">Ton adhésion est validée par le club.</p>' : `<p class="t-corps">${m.req ? 'Ta demande est envoyée. Le bureau va la valider.' : 'Le bureau doit valider ton adhésion.'}</p>`}${BV.lienSur(M.info().pay) ? `<a class="bouton ${ok ? '' : 'bouton--principal'}" href="${esc(BV.lienSur(M.info().pay))}" target="_blank" rel="noopener">${P('argent')}<span class="bouton__nom">Payer ma cotisation</span></a>` : ''}</div>${R.bloc('Tarifs du club', BV.liste((c.form || []).map(([n, d, p]) => BV.ligne({ titre: BV.net(n), detail: BV.net(d), fin: `<b>${t(p)}</b>` }))) || '<p class="t-petit t-second">Le club n’a pas encore publié ses tarifs.</p>')}`;
  };
  const compte = () =>
    R.compte({
      nom: M.nom(D.moi),
      detail: M.nomClub(),
      photo: M.photo(D.moi),
      connecte: D.mode === 'live',
      connexion: D.adresseConnexion(),
      ancienne: location.pathname.startsWith('/club/') ? '/club/ancienne?app=buvette' : '/ancienne',
      sortir: 'seDeconnecter',
      plus:
        D.mode === 'live'
          ? R.bloc(
              'Mot de passe',
              `<form class="carte pile" data-form="motdepasse" autocomplete="off">${BV.champ('current', 'Mot de passe actuel', '', { type: 'password' })}${BV.champ('next', 'Nouveau mot de passe (8 caractères au moins)', '', { type: 'password', requis: true })}<button class="bouton bouton--surface" type="submit"><span class="bouton__nom">Changer le mot de passe</span></button></form>`
            )
          : ''
    });
  BV.envoi('motdepasse', async (v, f) => {
    await D.api('/api/me/password', { current: v.current, next: v.next });
    f.reset();
    BV.dire('Mot de passe changé');
  });
  BV.A.seDeconnecter = async () => {
    if (
      !(await BV.confirmer({
        titre: 'Se déconnecter ?',
        texte: 'Tes données restent bien gardées sur ton compte.',
        oui: 'Se déconnecter',
        non: 'Rester'
      }))
    )
      return;
    if (
      !(await D.toutEnvoye()) &&
      !(await BV.confirmer({
        titre: 'Des changements ne sont pas partis',
        texte: 'Sans réseau, ils seront perdus.',
        oui: 'Se déconnecter quand même',
        non: 'Attendre',
        danger: true
      }))
    )
      return;
    await window.Appareil.memoire.vider();
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    location.reload();
  };

  /* ---------- l'index et les pages ---------- */
  const PAGES = {
    trophees: ['Trophées', trophees],
    jeu: ['Mon jeu', jeu],
    famille: ['Ma famille', famille],
    infos: ['Mes infos', infos],
    favoris: ['Favoris', favoris],
    cotisation: ['Ma cotisation', cotisation],
    notifications: ['Notifications', notifications],
    apparence: ['Apparence', () => R.apparence()],
    compte: ['Compte', compte]
  };
  let choisi = 'trophees';
  /* une ligne de réglage : [picto, nom, valeur] */
  const VALEURS = {
    trophees: () => ['trophee', 'Trophées', BV.nombre(M.points(D.moi)) + ' pts'],
    jeu: () => ['jouer', 'Mon jeu', M.fiche(D.moi).pl ? 'Niveau ' + M.fiche(D.moi).pl : ''],
    famille: () => ['groupe', 'Ma famille', M.enfants().length ? BV.pluriel(M.enfants().length, 'enfant') : ''],
    infos: () => ['joueur', 'Mes infos', ''],
    favoris: () => ['etoile', 'Favoris', ''],
    cotisation: () => ['argent', 'Ma cotisation', D.valide ? 'À jour' : 'À valider'],
    notifications: () => ['cloche', 'Notifications', window.Appareil.resume()],
    apparence: () => ['lune', 'Apparence', R.nomMode()],
    compte: () => ['cadenas', 'Compte', D.mode === 'live' ? 'Connecté' : 'Démonstration']
  };
  BV.ligneReglage = (vers, id, [picto, titre, detail], ici) =>
    BV.ligne({ href: `#/${vers}/${id}`, picto, titre, detail, choisi: BV.grand() && ici === id });
  const raccourcis = () => [
    M.active('bar')
      ? BV.ligne({ href: '#/points', picto: 'bar', titre: 'Mes points du bar', detail: BV.pluriel(M.solde(), 'point') })
      : '',
    BV.ligne({
      href: '#/adherent/' + D.moi,
      picto: 'joueur',
      titre: 'Mon profil',
      detail: 'Ce que les adhérents voient'
    }),
    D.clubs.length > 1
      ? BV.ligne({ a: 'choisirClub', picto: 'echange', titre: 'Changer de club', detail: M.nomClub() })
      : '',
    BV.ligne({ href: '#/rejoindre', picto: 'plus', titre: 'Rejoindre un club' }),
    M.bureau() ? BV.ligne({ href: '#/gerer', picto: 'reglages', titre: 'Gérer le club' }) : ''
  ];
  const vue = () => {
    const pts = M.points(D.moi),
      i = rang(pts);
    return BV.vue('moi', {
      ici: BV.grand() ? choisi : '',
      ligne: id => BV.ligneReglage('reglage', id, VALEURS[id](), choisi),
      raccourcis: raccourcis(),
      trophees: mesTrophees(),
      paliers: PALIERS,
      points: pts,
      depuis: CADRES[i][1],
      suivant: CADRES[i + 1]
    });
  };
  /* sur ordinateur, la page choisie s'ouvre à côté */
  BV.deuxReglages = (gauche, titre, page) =>
    `<div class="colonnes reglages-deux">${gauche}<div class="reglages reglages__page"><h2 class="reglages__titre">${esc(titre)}</h2>${page}</div></div>`;
  BV.ECRANS.reglages = {
    menu: 'reglages',
    titre: () => ['Moi', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('moi'),
    choisir: id => (choisi = PAGES[id] ? id : 'trophees'),
    corps: () => (BV.grand() ? BV.deuxReglages(vue(), PAGES[choisi][0], PAGES[choisi][1]()) : vue())
  };
  BV.ECRANS.reglage = {
    parent: 'reglages',
    menu: 'reglages',
    titre: id => [(PAGES[id] || PAGES.trophees)[0], M.nomClub()],
    corps: id => R.seul((PAGES[id] || PAGES.trophees)[1]())
  };

  /* ---------- rejoindre ou créer un club ---------- */
  BV.ECRANS.rejoindre = {
    parent: 'reglages',
    menu: 'reglages',
    pleinePage: true,
    titre: () => ['Rejoindre un club', ''],
    corps: () =>
      `<div class="bv-lecture">${D.mode === 'sans-club' ? '<p class="t-corps">Bienvenue ! Entre le code donné par ton club pour voir son actualité, tes cours et tes parties.</p>' : ''}<form class="carte pile" data-form="rejoindre" data-brouillon="rejoindre" autocomplete="off">${BV.champ('code', 'Code du club', '', { requis: true, max: 20 })}<button class="bouton bouton--principal bouton--plein" type="submit"><span class="bouton__nom">Rejoindre</span></button><p class="t-petit t-second">Le bureau valide ensuite ton adhésion.</p></form><details class="carte bv-details"><summary class="t-corps-fort">Mon club n’est pas encore sur /Buvette</summary><form class="pile" data-form="creerClub" data-brouillon="creerClub" autocomplete="off">${BV.champ('name', 'Nom du club', '', { requis: true, max: 80 })}${BV.champ('short', 'Nom court', '', { max: 20 })}<button class="bouton bouton--surface bouton--plein" type="submit"><span class="bouton__nom">Créer mon club</span></button><p class="t-petit t-second">Tu en deviens le premier responsable.</p></form></details></div>`
  };
  const entrer = async (r, dit) => {
    await D.relireClubs();
    D.mode = 'live';
    await D.ouvrirClub(r.id || (D.clubs[D.clubs.length - 1] || {}).id);
    D.suivre();
    BV.aller('accueil');
    BV.dire(...dit);
  };
  BV.envoi('rejoindre', async v => {
    if (D.mode === 'demo') return (BV.enLigne('rejoindre un club'), false);
    await entrer(await D.api('/api/ram/join', { code: v.code.toUpperCase() }), ['Bienvenue au club']);
  });
  BV.envoi('creerClub', async v => {
    if (D.mode === 'demo') return (BV.enLigne('créer un club'), false);
    if (
      !(await BV.confirmer({
        titre: `Créer ${v.name} ?`,
        texte: 'Tu pourras inviter les adhérents avec un code.',
        oui: 'Créer le club',
        non: 'Pas maintenant'
      }))
    )
      return false;
    await entrer(await D.api('/api/ram/clubs', { name: v.name, short: v.short }), [
      'Ton club est créé',
      'Règle ses infos dans Gérer le club.'
    ]);
  });
  /* mon adhésion n'est pas encore validée : ce que je vois en attendant */
  BV.enAttente = () => {
    const m = M.fiche(D.moi);
    return `<div class="verrou">${BV.etat('cadenas', m.req ? 'Ta demande est envoyée' : 'Adhésion à valider', m.req ? `Le bureau de ${M.nomClub()} va la valider. Tu seras prévenu.` : `Demande au bureau de ${M.nomClub()} de valider ton adhésion pour cette saison.`, m.req ? `<a class="bouton bouton--surface" href="#/reglage/cotisation">Ma cotisation</a>` : BV.bouton('Demander l’accès', 'demanderAcces', { genre: 'principal' }))}</div>`;
  };
  BV.A.demanderAcces = () => {
    D.modifier('member', D.moi, m => (m.req = 1));
    BV.dire('Demande envoyée');
  };
})();
