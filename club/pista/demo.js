/* Nouvelle /Pista — pista/demo.js : le tournoi de démonstration, fabriqué par le moteur lui-même
   (paires fictives, convocations, tirage, programmation), avec quelques matchs joués et deux en cours.
   Il commence deux heures avant l'ouverture de la page : on y voit toujours un tournoi en plein jour J. */
(function () {
  const PI = window.PI,
    E = window.Engine;
  const ID = 'demo';
  let graine = 11;
  const hasard = () => {
    graine = (graine * 9301 + 49297) % 233280;
    return graine / 233280;
  };
  function fabriquer() {
    const T = E.initialState();
    const jouer = (type, payload) => E.reduce(T, { type, payload }, hasard);
    const debut = new Date(Date.now() - 2 * 3600000);
    debut.setMinutes(debut.getMinutes() < 30 ? 0 : 30);
    const hh = String(debut.getHours()).padStart(2, '0') + ':' + String(debut.getMinutes()).padStart(2, '0');
    jouer('demo/load', { n: 12 });
    Object.assign(T.tournament, { dateStart: PI.auj(), dateEnd: PI.auj(), startTime: hh, club: 'Chiquita Padel' });
    T.courts.forEach(c => (c.start = hh));
    jouer('court/add', {});
    T.courts[3].start = hh;
    jouer('convoc/prepare', {});
    jouer('draw/create', {});
    jouer('schedule/auto', {});
    // les matchs déjà finis, puis deux en cours ; la moitié des paires pointées
    const R = E.resolve(T),
      ordre = E.orderedMatches(T, R).filter(m => m.court && R[m.id].state === 'ready');
    const scores = [
      [
        [6, 3],
        [6, 4]
      ],
      [
        [4, 6],
        [6, 2],
        [10, 7]
      ],
      [
        [6, 2],
        [6, 1]
      ],
      [
        [7, 5],
        [6, 4]
      ]
    ];
    ordre.slice(0, 4).forEach((m, i) => {
      jouer('match/manual', { id: m.id, sets: scores[i] });
      const x = T.matches.find(y => y.id === m.id);
      x.startedAt = Date.now() - (110 - i * 8) * 60000;
      x.endedAt = Date.now() - (40 - i * 6) * 60000;
    });
    const R2 = E.resolve(T);
    E.orderedMatches(T, R2)
      .filter(m => m.court && R2[m.id].state === 'ready')
      .slice(0, 2)
      .forEach((m, i) => {
        jouer('match/start', { id: m.id });
        T.matches.find(y => y.id === m.id).startedAt = Date.now() - (24 + i * 17) * 60000;
        ['A', 'A', 'B', 'A', 'B', 'A', 'A', 'B', 'A']
          .slice(0, 7 + i * 2)
          .forEach(t => jouer('match/game', { id: m.id, team: t }));
      });
    (T.convoc ? T.convoc.entrants : []).slice(0, 7).forEach((id, i) => {
      jouer('convoc/joueur', { id, j: 0, v: true });
      if (i !== 6) jouer('convoc/joueur', { id, j: 1, v: true });
    });
    return T;
  }
  let etat = null;
  PI.DEMO = {
    ID,
    historique: [],
    etat: () => (etat = etat || fabriquer()),
    tournois: () => {
      const T = PI.DEMO.etat(),
        t = T.tournament,
        R = E.resolve(T),
        reels = T.matches.filter(m => !R[m.id].staticBye);
      const dans = n => PI.iso(new Date(Date.now() + n * 864e5));
      return [
        {
          id: ID,
          name: t.name,
          category: t.category,
          gender: t.gender,
          dateStart: t.dateStart,
          dateEnd: t.dateEnd,
          club: t.club,
          pairs: T.pairs.length,
          matches: reels.length,
          done: reels.filter(m => R[m.id].state === 'done').length,
          drawn: true,
          closed: false,
          type: 'tournoi'
        },
        {
          id: 'demo-p100',
          name: 'P100 de janvier',
          category: 'P100',
          gender: 'Messieurs',
          dateStart: dans(19),
          pairs: 8,
          matches: 0,
          done: 0,
          drawn: false,
          type: 'tournoi'
        },
        {
          id: 'demo-ani',
          name: 'Americano du club',
          category: '',
          kind: 'animation',
          dateStart: dans(25),
          players: 14,
          pairs: 0,
          matches: 0,
          done: 0,
          type: 'animation'
        },
        {
          id: 'demo-p500',
          name: 'P500 /RAM',
          category: 'P500',
          gender: 'Mixte',
          dateStart: dans(33),
          pairs: 3,
          matches: 0,
          done: 0,
          drawn: false,
          type: 'tournoi'
        },
        {
          id: 'demo-old',
          name: 'Tournoi de Noël',
          category: 'P250',
          gender: 'Dames',
          dateStart: dans(-30),
          pairs: 12,
          matches: 20,
          done: 20,
          drawn: true,
          closed: true,
          type: 'tournoi'
        }
      ];
    }
  };
})();
