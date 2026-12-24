/* Nouvelle /Buvette — buvette/bar.js : réserver un repas, et mes points. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    t = BV.t,
    MOMENTS = [
      ['midi', 'Midi'],
      ['soir', 'Soir']
    ],
    CATS = ['Formule', 'Plat', 'Dessert', 'Snack', 'Boisson'],
    E = { d: '', moment: 'midi', n: {}, voir: false };
  const jourOuvert = d => Date.now() < M.limiteBar(d);
  const jours = () => Array.from({ length: 8 }, (x, i) => BV.plus(BV.auj(), i)).filter(jourOuvert);

  BV.ECRANS.bar = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Bar et repas', `${BV.pluriel(M.solde(), 'point')} à dépenser`],
    outilsTel: true,
    outils: () =>
      BV.boutonAffichage('bar') + `<a class="bouton-picto" href="#/points" aria-label="Mes points">${P('etoile')}</a>`,
    corps: () => {
      const l = jours();
      if (!l.includes(E.d)) E.d = l[0] || '';
      const carte = M.carte(),
        resa = carte.filter(b => b.resa && (!(b.moments || []).length || b.moments.includes(E.moment))),
        mes = M.commandes()
          .filter(o => o.date >= BV.auj())
          .sort((a, b) => a.date.localeCompare(b.date));
      if (!carte.length)
        return BV.etat(
          'bar',
          'La carte est vide',
          M.bureau()
            ? 'Ajoute les premiers produits dans Gérer le club.'
            : 'Le club n’a pas encore mis sa carte en ligne.',
          M.bureau() ? `<a class="bouton bouton--surface" href="#/gestion/bar">Gérer le bar</a>` : ''
        );
      return BV.vue('bar', {
        jours: l,
        d: E.d,
        moment: E.moment,
        voir: E.voir,
        n: E.n,
        moments: MOMENTS,
        sortes: CATS,
        carte,
        resa,
        aReserver: carte.some(b => b.resa),
        place: carte.filter(b => !b.resa),
        mes,
        total: resa.reduce((s, b) => s + (E.n[b.id] || 0) * M.prix(b.price), 0),
        combien: resa.reduce((s, b) => s + (E.n[b.id] || 0), 0),
        ouvert: jourOuvert,
        limite: `On réserve jusqu’à la veille, ${BV.heure(new Date(M.limiteBar(E.d || BV.auj())).getHours() * 60)}.`
      });
    }
  };
  /* data-voir : depuis la liste des jours, la carte de ce jour s'ouvre dessous */
  BV.A.jourBar = d => {
    E.d = d.v;
    if (d.voir) E.voir = true;
    BV.redessiner();
    if (d.voir && !BV.grand())
      setTimeout(() => {
        const c = document.querySelector('.bv-commande');
        if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 60);
  };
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
