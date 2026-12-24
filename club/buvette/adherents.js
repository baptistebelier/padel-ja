/* Nouvelle /Buvette — buvette/adherents.js : le répertoire du club et le profil d'un adhérent. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;
  let choisi = '';
  const memeNiveau = m => {
    const moi = M.fiche(D.moi),
      R = window.REGLES.RANKS;
    return (
      m.id !== D.moi &&
      ((moi.pl && m.pl && Math.abs(moi.pl - m.pl) <= 1) ||
        (R.indexOf(moi.r) > 0 && R.indexOf(m.r) > 0 && Math.abs(R.indexOf(moi.r) - R.indexOf(m.r)) <= 2))
    );
  };
  const FILTRES = () => [
    ['tous', 'Tous'],
    ['niveau', 'Mon niveau'],
    ['equipes', 'Équipes'],
    ['suivis', 'Suivis'],
    ...BV.filtresEtiquettes()
  ];
  BV.affichagePlus.adherents = () => BV.filtreVolet('adherents', 'Qui afficher', FILTRES());
  const li = m =>
    BV.ligne({
      href: '#/adherent/' + m.id,
      avant: BV.visage(m.id),
      titre: m.id === D.moi ? M.nom(m.id) + ' (toi)' : M.nom(m.id),
      detail: M.niveau(m.id) || { coach: 'Enseignant', bureau: 'Bureau' }[M.roleDe(m.id)] || '',
      plus: BV.etiquettesDe(m.id, 2),
      chevron: false,
      choisi: BV.grand() && m.id === choisi
    });
  const liste = () => {
    const f = FILTRES().some(x => x[0] === BV.F.adherents) ? BV.F.adherents : 'tous',
      q = BV.plat(BV.F.chercherAdh),
      l = M.adherents().filter(
        m =>
          (!q ||
            BV.plat([M.nom(m.id), M.niveau(m.id), ...M.etiquettesDe(m.id).map(x => x.nom)].join(' ')).includes(q)) &&
          (f === 'niveau'
            ? memeNiveau(m)
            : f === 'suivis'
              ? (D.prefs().follow || []).includes(m.id)
              : f.startsWith('tag:')
                ? BV.porteEtiquette(m, f)
                : true)
      ),
      corps =
        f === 'equipes'
          ? `<div class="tri repertoire bv-aff__col">${M.equipes()
              .map(g => BV.B.bloc(BV.net(g.name) || 'Équipe', l.filter(m => (g.mem || []).includes(m.id)).map(li)))
              .join('')}</div>`
          : l.length
            ? BV.vue('adherents', { l, li, choisi })
            : '';
    return `<div class="bv-aff__col">${BV.recherche('chercherAdh', 'Un nom, un niveau, une étiquette')}${BV.filtreActif('adherents', FILTRES())}${corps || BV.etat('recherche', 'Rien trouvé', q ? 'Essaie un autre nom.' : f === 'niveau' ? 'Indique ton niveau dans Moi, Mon jeu.' : 'La liste est vide.')}</div>`;
  };
  const contacts = m => {
    const c = m.ct || {};
    return M.equipe() || M.estMien(m.id) || m.ctOk
      ? [
          c.tel && ['tel:' + BV.net(c.tel).replace(/[^\d+]/g, ''), 'message', 'Appeler'],
          c.mail && ['mailto:' + BV.net(c.mail), 'envoyer', 'E-mail']
        ].filter(Boolean)
      : [];
  };
  const profil = k => {
    const m = D.get('member', k);
    if (!m) return BV.etat('joueur', 'Adhérent introuvable', 'Il ne fait peut-être plus partie du club.');
    return BV.vue('adherent', {
      k,
      m,
      moi: k === D.moi,
      role: { coach: 'Enseignant', bureau: 'Bureau', anim: 'Animateur' }[M.roleDe(k)] || '',
      suivi: (D.prefs().follow || []).includes(k),
      equipes: M.equipes().filter(g => (g.mem || []).includes(k)),
      voit: (m.resVis || 'club') === 'club' || M.equipe() || M.estMien(k),
      res: m.res || [],
      pres: m.pres || [],
      contacts: k === D.moi ? [] : contacts(m)
    });
  };
  const outilsProfil = k =>
    D.get('member', k)
      ? BV.boutonAffichage('adherent') +
        (k === D.moi
          ? ''
          : `<button class="bouton-picto" type="button" data-a="optionsAdh" data-id="${esc(k)}" aria-label="Options">${P('plusdoptions')}</button>`)
      : '';
  BV.ECRANS.adherents = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Adhérents', BV.pluriel(M.adherents().length, 'adhérent')],
    outilsTel: true,
    outils: () => BV.boutonAffichage('adherents'),
    choisir: id => (choisi = id),
    corps: () =>
      BV.grand()
        ? `<div class="colonnes bv-deux bv-deux--liste"><div class="bv-colonne">${liste()}</div><div class="bv-colonne">${choisi ? `<div class="bv-tete-fiche">${outilsProfil(choisi)}</div>${profil(choisi)}` : BV.etat('joueur', 'Choisis un adhérent', 'Son profil s’affiche ici.')}</div></div>`
        : liste()
  };
  BV.ECRANS.adherent = {
    parent: 'adherents',
    menu: 'club',
    titre: k => [D.get('member', k) ? M.nom(k) : 'Adhérent', M.nomClub()],
    outilsTel: true,
    outils: outilsProfil,
    corps: profil
  };
  BV.A.optionsAdh = d => {
    const b = M.bloque(d.id);
    BV.panneau(
      M.nom(d.id),
      BV.liste([
        M.enseigne() ? BV.ligne({ a: 'niveauAdh', id: d.id, picto: 'statistiques', titre: 'Changer son niveau' }) : '',
        M.bureau()
          ? BV.ligne({
              href: '#/gestion/adherents',
              attr: ' data-fermer',
              picto: 'reglages',
              titre: 'Gérer son adhésion'
            })
          : '',
        BV.ligne({
          a: 'bloquer',
          id: d.id,
          picto: 'interdit',
          titre: b ? 'Ne plus bloquer' : 'Bloquer',
          detail: b ? '' : 'Tu ne vois plus ses publications ni ses messages',
          chevron: false,
          attr: ' data-fermer data-danger'
        })
      ])
    );
  };
  BV.A.bloquer = d => {
    BV.basculer('blocked', d.id);
    BV.dire(M.bloque(d.id) ? `${M.nom(d.id)} est bloqué` : 'Débloqué');
  };
  const champsNiveau = m =>
    `${BV.choix('pl', 'Niveau de padel', [['', 'Pas indiqué'], ...Array.from({ length: 10 }, (x, i) => [String(i + 1), 'Niveau ' + (i + 1)])], m.pl ? String(m.pl) : '')}${BV.choix(
      'r',
      'Classement tennis',
      window.REGLES.RANKS.map(r => [r, r]),
      m.r || 'NC'
    )}`;
  BV.champsNiveau = champsNiveau;
  BV.A.niveauAdh = d =>
    BV.feuille('Niveau de ' + BV.prenom(M.nom(d.id)), {
      nom: 'niveauAdh',
      id: d.id,
      bouton: 'Enregistrer',
      corps: champsNiveau(M.fiche(d.id))
    });
  BV.envoi('niveauAdh', (v, f) => {
    D.modifier('member', f.dataset.id, m => {
      m.r = v.r;
      if (v.pl) m.pl = +v.pl;
      else delete m.pl;
    });
    BV.dire('Niveau enregistré');
  });
})();
