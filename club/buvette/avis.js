/* Nouvelle /Buvette — buvette/avis.js : la cloche. Ce qui attend une réponse (vrai en ce moment) et les notifications reçues. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    A = window.Avis.creer('buvette');
  let recus = [];
  BV.lireAvis = () => {
    if (D.mode !== 'live') return;
    const club = D.club;
    D.api('/api/ram/notifs?app=club').then(
      r => {
        if (club !== D.club) return;
        recus = (r.items || []).map(n => ({ at: n.at, url: n.url || '', ...window.Avis.couper(n.body) }));
        BV.redessiner();
      },
      () => {}
    );
  };
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && BV.lireAvis());
  const PICTOS = [
    [/#\/(dm|chan)/, 'message'],
    [/#\/(agenda|seance|ecole)/, 'cours'],
    [/#\/rec/, 'groupe'],
    [/#\/post/, 'agenda'],
    [/#\/form/, 'document']
  ];
  const pictoDe = u => (PICTOS.find(([r]) => r.test(u)) || [0, 'cloche'])[1];
  const liste = () =>
    D.uneFois('avis', () => {
      const l = [],
        a = BV.auj();
      M.convocations()
        .filter(x => !(x.r.conv || {})[x.k] || (x.r.conv || {})[x.k] === 'wait')
        .forEach(x =>
          l.push({
            cle: `conv-${x.r.id}-${x.k}`,
            picto: 'groupe',
            titre: 'Convocation',
            detail: `${BV.quand(x.r.d)}, contre ${BV.net(x.r.opp)}. Es-tu dispo ?`,
            a: 'allerAvis',
            d: { vers: 'rencontre', id: x.r.id }
          })
        );
      M.prochaines()
        .filter(x => x.d <= BV.plus(a, 1) && !M.reponse(x.g, x.d, x.k) && x.g.coach !== D.moi)
        .forEach(x =>
          l.push({
            cle: `cours-${x.id}-${x.k}`,
            picto: 'cours',
            titre: `${x.k === D.moi ? 'Tu viens' : BV.prenom(M.nom(x.k)) + ' vient'} au cours ?`,
            detail: `${BV.quand(x.d)} à ${x.h}`,
            a: 'allerAvis',
            d: { vers: 'seance', id: x.id + '|' + x.k }
          })
        );
      M.saisons()
        .filter(r => r.etat === 'propose' && !(r.rep && r.rep.v === r.v))
        .forEach(r =>
          l.push({
            cle: `saison-${r.id}-${r.v}`,
            picto: 'agenda',
            titre: 'Programme de la saison',
            detail: 'Ton enseignant attend ta validation',
            a: 'allerAvis',
            d: { vers: 'saison', id: r.id }
          })
        );
      M.formulairesOuverts().forEach(f =>
        l.push({
          cle: 'form-' + f.id,
          picto: 'document',
          titre: BV.net(f.title),
          detail: 'Un formulaire à remplir',
          a: 'allerAvis',
          d: { vers: 'formulaire', id: f.id }
        })
      );
      if (M.bureau() && BV.aGerer())
        l.push({
          cle: 'gerer-' + BV.aGerer(),
          picto: 'reglages',
          titre: 'À traiter pour le club',
          detail: BV.pluriel(BV.aGerer(), 'demande'),
          a: 'allerAvis',
          d: { vers: 'gerer', id: '' }
        });
      // les notifications déjà gardées par l'appli actuelle : une seule fois si le serveur les a aussi
      const deja = new Set(recus.map(n => n.titre + n.detail));
      const gardees = Object.values((D.prefs().nh || {}).notifs || {})
        .map(n => ({
          at: n.at,
          cle: 'nh' + n.at,
          n,
          titre: n.by && n.by !== 'club' ? M.nom(n.by) : M.nomClub(),
          detail: BV.maj(BV.net(n.txt))
        }))
        .filter(x => x.at && !deja.has(x.titre + x.detail));
      return l.concat(
        recus.map(n => ({ ...n, picto: pictoDe(n.url), a: 'suivreAvis', d: { url: n.url } })),
        gardees.slice(-60).map(x => ({
          at: x.at,
          cle: x.cle,
          picto: 'cloche',
          titre: x.titre,
          detail: x.detail,
          a: x.n.go && x.n.go.v ? 'suivreAvis' : '',
          d: x.n.go && x.n.go.v ? { url: `#/${x.n.go.v}${x.n.go.id ? '/' + x.n.go.id : ''}` } : {}
        }))
      );
    });
  BV.nNotifs = () => A.nouvelles(liste());
  BV.A.notifications = () => {
    const l = liste();
    if (!l.length)
      return BV.panneau('Notifications', BV.etat('cloche', 'Rien de neuf', 'Les nouvelles du club s’afficheront ici.'));
    const p = A.panneau(l);
    BV.panneau('Notifications', p.corps, '', { sous: p.sous, outil: p.outil });
  };
  BV.A.toutLu = () => {
    A.toutLu(liste());
    BV.A.notifications();
    BV.redessiner();
  };
  BV.A.allerAvis = d => BV.aller(d.vers, d.id);
  BV.A.suivreAvis = d => {
    if (BV.lienDe(d.url)) BV.ouvrirLien(d.url);
    else BV.redessiner();
  };
})();
