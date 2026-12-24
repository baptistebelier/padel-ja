/* Nouvelle /Pista — pista/avis.js : la cloche et le panneau des notifications, jour par jour (socle/avis.js).
   - ce qui est vrai en ce moment : un repos trop court avant un match à venir, les classements du mois à mettre à jour ;
   - ce que le serveur garde 30 jours : inscriptions, retraits, résultats contestés, juge-arbitre adjoint ;
   - les repos trop courts déjà joués, à l'heure du match. */
(function () {
  const PI = window.PI,
    { D, M, P, esc } = PI;
  const AV = window.Avis.creer('pista');
  const SUJETS = [
    [/^(.+?) s'inscrit : (.+)$/, 'joueur', m => ['Nouvelle inscription', `${m[1]}, ${m[2]}`]],
    [/^(.+?) se retire : (.+)$/, 'joueur', m => ['Paire retirée', `${m[1]}, ${m[2]}`]],
    [/^(Résultat contesté) \(([^)]*)\) : (.+)$/, 'attention', m => [m[1], `${m[3]} (${m[2]})`]],
    [/^Nouveau mois : (.+)$/, 'trophee', () => ['Classements du mois', 'À mettre à jour pour tes joueurs.']],
    [
      /^(.+?) vous a ajouté comme juge-arbitre adjoint : (.+)$/,
      'groupe',
      m => ['Tu es juge-arbitre adjoint', `${m[2]}, avec ${m[1]}`]
    ]
  ];
  PI.sujetAvis = txt => {
    for (const [re, picto, lire] of SUJETS) {
      const m = re.exec(txt || '');
      if (m) {
        const [titre, detail] = lire(m);
        return { picto, titre, detail };
      }
    }
    return Object.assign({ picto: 'cloche' }, window.Avis.couper(txt));
  };
  const DEMO = [
    [2, "Hugo Blanc et Nathan Colin s'inscrit : P100 messieurs"],
    [7, 'Thomas Lopez et Sarah Benali se retire : P250 mixte'],
    [9, "Inès Faure et Camille Roux s'inscrit : P100 dames · complet (16/16)"]
  ].map(([j, body], i) => ({ id: 'demo' + i, at: Date.now() - j * 864e5, body, url: '' }));
  let avis = [];
  PI.lireAvis = async () => {
    if (D.mode !== 'live' || !D.moi || D.moi.guest) return;
    const r = await fetch('/api/ram/notifs?app=ja', { credentials: 'include' }).catch(() => null),
      lus = r && r.ok ? await r.json().catch(() => null) : null;
    if (!lus) return;
    const signe = l => l.length + ' ' + (l[0] ? l[0].id : ''),
      avant = signe(avis);
    avis = lus.items || [];
    if (signe(avis) !== avant) PI.redessiner();
  };
  setInterval(() => document.visibilityState === 'visible' && PI.lireAvis(), 60000);

  const liste = () => {
    const repos = D.T
        ? M.aSuivre()
            .map(m => [m, M.repos(m)])
            .filter(x => x[1])
        : [],
      classements = PI.avisClassements();
    return repos
      .map(([m, x]) => ({
        cle: `repos-${D.tid}-${m.id}`,
        picto: 'attention',
        titre: 'Repos trop court',
        detail: `Match ${m.num}, ${M.nomPaire(x.paire)} : ${x.aura} min sur ${x.faut}`,
        a: 'ouvrirMatch',
        d: { id: m.id },
        reste: true
      }))
      .concat(
        classements,
        (D.mode === 'demo' ? DEMO : avis)
          // le rappel du mois et la ligne des classements disent la même chose
          .filter(x => !(classements.length && /^Nouveau mois/.test(x.body)))
          .map(x =>
            Object.assign(
              { at: x.at, cle: 'n' + x.id, a: x.url && 'ouvrirAvis', d: { url: x.url } },
              PI.sujetAvis(x.body)
            )
          ),
        M.alertes().map(x => ({
          at: x.at,
          cle: `joue-${D.tid}-${x.at}-${x.pair}`,
          picto: 'horloge',
          titre: 'Repos écourté',
          detail: x.msg.replace(' — ', ' : ').replace(/0?(\d{1,2}):(\d{2})/g, '$1 h $2')
        }))
      );
  };
  PI.cloche = () => {
    const n = AV.nouvelles(liste());
    return `<button class="bouton-picto" type="button" data-a="notifications" aria-label="Notifications${n ? `, ${n} nouvelle${n > 1 ? 's' : ''}` : ''}">${P('cloche')}${n ? `<span class="nombre">${Math.min(n, 99)}</span>` : ''}</button>`;
  };
  PI.A.notifications = () => {
    const l = liste(),
      { sous, outil, corps } = AV.panneau(l);
    if (l.length) return PI.panneau('Notifications', corps, '', sous, outil);
    PI.panneau(
      'Notifications',
      PI.etat('cocher', 'Rien à signaler', 'Les repos sont bons, et aucune inscription n’attend.', '', 'reussi')
    );
  };
  PI.A.toutLu = () => {
    AV.toutLu(liste());
    PI.A.notifications();
    PI.redessiner();
  };
  PI.A.ouvrirAvis = d => {
    const t = /^\/t\/([^/?#]+)/.exec(d.url || ''),
      vue = /#\/(\w+)$/.exec(d.url || '');
    if (t) PI.A.ouvrirTournoi({ id: decodeURIComponent(t[1]) });
    else if (vue) PI.aller(vue[1]);
  };
})();
