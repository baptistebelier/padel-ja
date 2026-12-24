/* Nouvelle /Buvette — buvette/club.js : l'onglet Club. Jouer d'un côté, la vie du club de l'autre ; et la fiche du club. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;
  const aRepondre = () =>
    D.liste('form').filter(f => !f.clos && (!f.fin || f.fin >= BV.auj()) && !D.get('rep', f.id + '.' + D.moi));
  M.formulairesOuverts = aRepondre;
  BV.ECRANS.club = {
    titre: () => ['Club', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('club'),
    corps: () =>
      BV.grand()
        ? `<div class="bv-deux"><div class="bv-colonne">${BV.vue('club')}</div><div class="bv-colonne">${fiche()}</div></div>`
        : BV.vue('club')
  };

  const contacts = i => [
    i.secr ? ['Secrétariat', t(i.secr)] : null,
    i.tel ? ['Téléphone', `<a href="tel:${esc(BV.net(i.tel).replace(/[^\d+]/g, ''))}">${t(i.tel)}</a>`] : null,
    i.mail ? ['E-mail', `<a href="mailto:${t(i.mail)}">${t(i.mail)}</a>`] : null
  ];
  const fiche = () => {
    const c = M.conf(),
      i = M.info(),
      pa = D.liste('partner'),
      bouton = (u, nom, picto, genre = 'surface') =>
        BV.lienSur(u)
          ? `<a class="bouton bouton--${genre}" href="${esc(BV.lienSur(u))}" target="_blank" rel="noopener">${P(picto)}<span class="bouton__nom">${nom}</span></a>`
          : '';
    const boutons =
      bouton(i.book, 'Réserver un terrain', 'terrain') +
      bouton(i.pay, 'Payer ma cotisation', 'argent') +
      bouton(i.shop, 'Boutique', 'etoile') +
      (i.addr
        ? `<a class="bouton bouton--surface" href="${esc(BV.itineraire(i.addr))}" target="_blank" rel="noopener">${P('lieu')}<span class="bouton__nom">Itinéraire</span></a>`
        : '');
    return `<div class="carte bv-identite">${BV.visage('club', 72)}<div class="ligne__textes"><h2 class="t-section">${esc(M.nomClub())}</h2>${i.addr ? `<span class="ligne__detail">${t(i.addr)}</span>` : ''}</div></div>${boutons ? `<div class="bv-boutons">${boutons}</div>` : ''}
      ${BV.fiche([['Horaires', t(i.house)], ['Tennis', t(i.courts)], ['Padel', t(i.pistes)], ...contacts(i)])}
      ${BV.section('Tarifs', BV.liste((c.form || []).map(([n, d, p]) => BV.ligne({ titre: BV.net(n), detail: BV.net(d), fin: `<span class="t-corps-fort">${t(p)}</span>` }))))}
      ${BV.section('Partenaires', BV.liste(pa.map(x => BV.ligne({ avant: BV.image(x.logo) ? `<img class="bv-logo-partenaire" src="${esc(BV.image(x.logo))}" alt="">` : '', picto: 'etoile', titre: BV.net(x.name), detail: BV.net(x.desc), href: BV.lienSur(x.url) }))))}`;
  };
  BV.ECRANS.leclub = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Le club', M.nomClub()],
    corps: () => `<div class="bv-lecture">${fiche()}</div>`
  };
})();
