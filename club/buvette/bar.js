/* Nouvelle /Buvette — buvette/bar.js : réserver un repas, et mes points. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t,
    MOMENTS = [
      ['midi', 'Midi'],
      ['soir', 'Soir']
    ],
    CATS = ['Formule', 'Plat', 'Dessert', 'Snack', 'Boisson'],
    E = { d: '', moment: 'midi', n: {} };
  const jourOuvert = d => Date.now() < M.limiteBar(d);
  const jours = () => Array.from({ length: 8 }, (x, i) => BV.plus(BV.auj(), i)).filter(jourOuvert);

  BV.ECRANS.bar = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Bar et repas', M.nomClub()],
    outils: () =>
      `<a class="bouton bouton--surface" href="#/points">${P('etoile')}<span class="bouton__nom">${BV.nombre(M.solde())} points</span></a>`,
    corps: () => {
      const l = jours();
      if (!l.includes(E.d)) E.d = l[0] || '';
      const carte = M.carte(),
        resa = carte.filter(b => b.resa && (!(b.moments || []).length || b.moments.includes(E.moment))),
        place = carte.filter(b => !b.resa),
        mes = M.commandes()
          .filter(o => o.date >= BV.auj())
          .sort((a, b) => a.date.localeCompare(b.date)),
        total = resa.reduce((s, b) => s + (E.n[b.id] || 0) * M.prix(b.price), 0),
        n = resa.reduce((s, b) => s + (E.n[b.id] || 0), 0);
      if (!carte.length)
        return BV.etat(
          'bar',
          'La carte est vide',
          M.bureau()
            ? 'Ajoute les premiers produits dans Gérer le club.'
            : 'Le club n’a pas encore mis sa carte en ligne.',
          M.bureau() ? `<a class="bouton bouton--surface" href="#/gestion/bar">Gérer le bar</a>` : ''
        );
      const produit = b =>
        `<div class="ligne bv-produit">${BV.image(b.img) ? `<img class="bv-produit__photo" src="${esc(BV.image(b.img))}" alt="" loading="lazy">` : ''}<span class="ligne__textes"><span class="ligne__titre">${t(b.name)}</span><span class="ligne__detail">${[t(b.price), t(b.desc)].filter(Boolean).join(' · ')}</span></span>`;
      const parCat = (liste, fin) =>
        CATS.concat('')
          .map(c => {
            const x = liste.filter(b => (CATS.includes(b.cat) ? b.cat : '') === c);
            return x.length
              ? BV.section(
                  c ? BV.maj(c) + (x.length > 1 ? 's' : '') : 'Autres',
                  `<div class="liste">${x.map(b => produit(b) + fin(b) + '</div>').join('')}</div>`
                )
              : '';
          })
          .join('');
      return `<div class="bv-deux"><div class="bv-colonne">${
        resa.length || carte.some(b => b.resa)
          ? `<div class="bv-reserver-repas">${BV.choix(
              'jourBar',
              'Pour quand',
              l.map(d => [d, BV.quand(d)]),
              E.d
            )}${BV.onglets('moment', MOMENTS, E.moment, 'momentBar')}</div>${resa.length ? parCat(resa, b => `<div class="bv-compte">${E.n[b.id] ? `<button class="bouton-picto" type="button" data-a="barMoins" data-id="${esc(b.id)}" aria-label="Un ${t(b.name)} de moins">${P('moins')}</button><b>${E.n[b.id]}</b>` : ''}<button class="bouton-picto" type="button" data-a="barPlus" data-id="${esc(b.id)}" aria-label="Un ${t(b.name)} de plus">${P('plus')}</button></div>`) : `<p class="t-corps t-second">Rien à réserver pour ce moment.</p>`}${n ? `<div class="carte pile bv-panier" data-brouillon="bar">${BV.champ('note', 'Une précision (allergie, cuisson…)', '', { max: 140 })}<button class="bouton bouton--principal bouton--plein" type="button" data-a="barReserver"><span class="bouton__nom">Réserver · ${esc(BV.euros(total))}</span></button><p class="t-petit t-second">Tu règles sur place.</p></div>` : ''}<p class="t-petit t-second">On réserve jusqu’à la veille, ${esc(BV.heure(new Date(M.limiteBar(E.d || BV.auj())).getHours() * 60))}.</p>`
          : ''
      }</div><div class="bv-colonne">${BV.section('Mes réservations', BV.liste(mes.map(o => BV.ligne({ avant: BV.pastilleJour(o.date), titre: `${o.qty > 1 ? o.qty + ' × ' : ''}${BV.net(o.name)}`, detail: [o.moment === 'soir' ? 'Soir' : 'Midi', BV.net(o.note)].filter(Boolean).join(' · '), fin: o.st === 'servi' ? BV.etiquette('reussi', 'Servi') : jourOuvert(o.date) ? BV.bouton('Annuler', 'barAnnuler', { id: o.id }) : BV.etiquette('info', 'Réservé') }))))}${place.length ? BV.section('Sur place', '') + `<div class="bv-colonne">${parCat(place, () => '')}</div>` : ''}<a class="bouton bv-tel" href="#/points">${P('etoile')}<span class="bouton__nom">Mes points · ${BV.nombre(M.solde())}</span></a></div></div>`;
    }
  };
  document.addEventListener('click', ev => {
    const o = ev.target.closest('[data-choix-nom="jourBar"] .option');
    if (o)
      setTimeout(() => {
        E.d = o.dataset.v;
        BV.redessiner();
      });
  });
  BV.A.momentBar = d => {
    E.moment = d.v;
    BV.redessiner();
  };
  const compter = (id, n) => {
    E.n[id] = Math.max(0, Math.min(20, (E.n[id] || 0) + n));
    BV.redessiner();
  };
  BV.A.barPlus = d => compter(d.id, 1);
  BV.A.barMoins = d => compter(d.id, -1);
  BV.A.barReserver = () => {
    if (!jourOuvert(E.d)) return BV.dire('Trop tard', 'On réserve jusqu’à la veille.', 'erreur');
    const note = (document.querySelector('.bv-panier input') || {}).value || '';
    M.carte()
      .filter(b => E.n[b.id] && b.resa && (!(b.moments || []).length || b.moments.includes(E.moment)))
      .forEach(b =>
        D.modifier('order', BV.nouvelId('o'), o =>
          Object.assign(o, {
            by: D.moi,
            item: b.id,
            name: b.name,
            price: b.price,
            date: E.d,
            moment: E.moment,
            qty: E.n[b.id],
            note: BV.sur(note).slice(0, 140),
            st: 'ok',
            at: Date.now()
          })
        )
      );
    E.n = {};
    BV.redessiner();
    BV.dire('Repas réservé', `${BV.quand(E.d)}, ${E.moment}`);
  };
  BV.A.barAnnuler = async d => {
    if (!(await BV.confirmer({ titre: 'Annuler ce repas ?', oui: 'Annuler le repas', danger: true }))) return;
    D.modifier('order', d.id, o => (o.st = 'annule'));
    BV.dire('Repas annulé');
  };

  /* ---------- mes points du bar : gagnés en consommant, échangés contre un produit ---------- */
  BV.ECRANS.points = {
    parent: 'bar',
    menu: 'club',
    titre: () => ['Mes points', M.nomClub()],
    corps: () => {
      const s = M.solde(),
        l = M.carte()
          .filter(b => +b.pts > 0)
          .sort((a, b) => a.pts - b.pts),
        bons = D.liste('redeem')
          .filter(r => r.by === D.moi && r.st !== 'annule')
          .sort((a, b) => (b.at || 0) - (a.at || 0));
      return `<div class="bv-deux"><div class="bv-colonne"><div class="bv-fonce bv-solde"><span class="bv-fonce__sur">Ton solde</span><span class="bv-solde__n">${BV.nombre(s)}</span><span class="bv-fonce__detail">points à dépenser au bar</span></div><p class="t-petit t-second">Tu gagnes des points chaque fois qu’un repas réservé dans l’appli est servi.</p>${BV.section('Mes bons', BV.liste(bons.map(r => BV.ligne({ picto: 'bar', titre: BV.net(r.name), detail: r.st === 'remis' ? 'Remis' : 'À montrer au bar', fin: r.st === 'remis' ? BV.etiquette('neutre', 'Utilisé') : BV.bouton('Annuler', 'bonAnnuler', { id: r.id }) }))))}</div><div class="bv-colonne">${BV.section('Échanger', l.length ? BV.liste(l.map(b => BV.ligne({ picto: 'bar', titre: BV.net(b.name), detail: BV.pluriel(+b.pts, 'point'), fin: s >= b.pts ? BV.bouton('Échanger', 'bonPrendre', { id: b.id }) : `<span class="t-petit t-second">encore ${b.pts - s}</span>` }))) : '<p class="t-corps t-second">Le club n’a pas encore proposé d’échange.</p>')}</div></div>`;
    }
  };
  BV.A.bonPrendre = async d => {
    const b = D.get('bar', d.id);
    if (
      !(await BV.confirmer({
        titre: `Échanger ${b.pts} points ?`,
        texte: `Tu reçois un bon pour : ${BV.net(b.name)}. Montre-le au bar.`,
        oui: 'Échanger',
        non: 'Pas maintenant'
      }))
    )
      return;
    D.modifier('redeem', BV.nouvelId('r'), r =>
      Object.assign(r, { by: D.moi, item: b.id, pts: +b.pts, name: b.name, st: 'ok', at: Date.now() })
    );
    BV.dire('Bon prêt', 'Montre-le au bar.');
  };
  BV.A.bonAnnuler = d => {
    D.modifier('redeem', d.id, r => (r.st = 'annule'));
    BV.dire('Bon annulé', 'Tes points sont revenus.');
  };
})();
