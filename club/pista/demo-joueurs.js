/* Nouvelle /Pista — pista/demo-joueurs.js : la section Joueurs de la démonstration (23/12/2026).
   Dix tournois passés, tirés et joués par le vrai moteur entre vingt-quatre joueurs inventés, un tournoi à venir, et
   un an de classements. Le hasard est fixé : la démonstration montre toujours la même chose. */
(function () {
  const PI = window.PI,
    E = window.Engine;
  const NOMS =
    'Hugo Blanc,Léa Martin,Nathan Colin,Inès Faure,Thomas Lopez,Sarah Benali,Camille Roux,Lucas Petit,Emma Girard,Jules Morel,Chloé Garnier,Adam Lefort,Manon Perrin,Louis Mercier,Zoé Lambert,Paul Renaud,Alice Chevalier,Tom Bonnet,Julie Marchand,Maxime Duval,Nina Leroux,Victor Masson,Clara Vidal,Théo Barbier';
  // un nom par mois, de janvier à décembre
  const TITRES =
    'd’hiver,des Rois,du printemps,de Pâques,de mai,d’été,de juillet,du 15 août,de rentrée,d’octobre,d’automne,de Noël'.split(
      ','
    );
  const TENNIS = ['NC', '30/3', '30/1', '30', '15/4', '15/2', '15/1', '15'];

  PI.DEMO.joueurs = () => {
    let graine = 5;
    const hasard = () => (graine = (graine * 9301 + 49297) % 233280) / 233280;
    const auj = PI.auj(),
      moisAvant = n => PI.iso(new Date(+auj.slice(0, 4), +auj.slice(5, 7) - 1 - n, 1)).slice(0, 7),
      gens = NOMS.split(',').map((n, i) => {
        const [first, last] = n.split(' ');
        return {
          first,
          last,
          licence: String(1000001 + i * 7),
          club: ['TC des Tilleuls', 'Club du Lac', 'Padel Nord'][i % 3],
          force: 900 + i * 130
        };
      }),
      // le classement d'il y a n mois : chacun progresse doucement, avec quelques accidents
      rang = (j, n) => String(Math.round(j.force + n * (18 + (j.force % 13)) + ((j.force * (n + 3)) % 41))),
      joueur = (j, n) => ({ first: j.first, last: j.last, licence: j.licence, club: j.club, rank: rang(j, n) }),
      paire = (i, a, b, n) => ({
        id: 'p' + i,
        p1: joueur(a, n),
        p2: joueur(b, n),
        registeredAt: '2026-01-01T10:00',
        withdrawn: false,
        wc: false,
        note: ''
      }),
      extraire = (T, id) => window.Palmares.extraire(T, id, { Engine: E, Ani: window.Ani, Int: window.Int });

    const extraits = [1, 2, 3, 4, 6, 8, 10, 13, 16, 20].map((n, q) => {
      const T = E.initialState(),
        categorie = ['P100', 'P25', 'P250'][q % 3];
      Object.assign(T.tournament, {
        name: `${categorie} ${TITRES[+moisAvant(n).slice(5) - 1]}`,
        category: categorie,
        club: ['Padel des Tilleuls', 'Club du Lac'][q % 2],
        dateStart: `${moisAvant(n)}-${String(5 + q * 2).padStart(2, '0')}`
      });
      // les mieux classés viennent plus souvent ; les paires changent d'un tournoi à l'autre
      const l = gens
        .map(j => ({ j, x: j.force / 4000 + hasard() * 0.5 }))
        .sort((a, b) => a.x - b.x)
        .slice(0, 16)
        .map(x => x.j);
      for (let i = 0; i < 8; i++) T.pairs.push(paire(i, l[i], l[15 - i], n));
      const jouer = (type, payload) => E.reduce(T, { type, payload }, hasard);
      jouer('draw/create', {});
      for (let tour = 0; tour < 12; tour++) {
        const R = E.resolve(T),
          prets = T.matches.filter(m => R[m.id].state === 'ready');
        if (!prets.length) break;
        prets.forEach(m => {
          const poids = id => {
              const p = T.pairs.find(x => x.id === id);
              return +p.p1.rank + +p.p2.rank;
            },
            a = poids(R[m.id].A),
            b = poids(R[m.id].B),
            gagne = hasard() < b / (a + b);
          jouer('match/manual', {
            id: m.id,
            sets: [0, 1].map(() => {
              const j = Math.floor(hasard() * 5);
              return gagne ? [6, j] : [j, 6];
            })
          });
        });
      }
      T.tournament.closed = true;
      return extraire(T, 'demo-j' + q);
    });

    // un tournoi à venir : ses inscrits sont les premiers à mettre à jour
    const suite = E.initialState();
    Object.assign(suite.tournament, {
      name: 'P100 de janvier',
      category: 'P100',
      club: 'Padel des Tilleuls',
      dateStart: PI.iso(new Date(Date.now() + 19 * 864e5))
    });
    for (let i = 0; i < 4; i++) suite.pairs.push(paire(i, gens[i], gens[i + 4], 1));
    extraits.push(extraire(suite, 'demo-p100'));

    const classements = {};
    gens.forEach((j, i) => {
      const h = (classements['l:' + j.licence] = {});
      for (let n = i < 5 ? 0 : 1; n < 12; n++)
        h[moisAvant(n)] = [rang(j, n), TENNIS[Math.max(0, (i % 8) - Math.floor(n / 5))]];
    });
    return window.Palmares.reunir({ extraits: extraits.filter(Boolean), classements, auj });
  };
})();
