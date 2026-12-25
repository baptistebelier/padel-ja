/* Nouvelle /Buvette — buvette/demo.js : le club de démonstration, quand personne n'est connecté.
   Mêmes collections et mêmes formes que sur le serveur, datées autour d'aujourd'hui. Tous les noms sont inventés. */
(function () {
  const BV = window.BV;
  BV.DEMO = () => {
    const auj = BV.auj(),
      j = n => BV.plus(auj, n),
      items = [],
      add = (coll, id, data) => items.push({ coll, id, data: Object.assign({ id }, data) }),
      ilya = h => Date.now() - h * 36e5,
      dow = n => BV.date(j(n)).getDay();
    const membres = {
      camille: ['Camille Roux', { g: 'F', r: '15/4', pl: 5, bd: '1991-04-12', kids: ['leo'] }],
      sarah: [
        'Sarah Benali',
        {
          g: 'F',
          r: '4/6',
          pl: 8,
          pro: {
            on: true,
            dip: 'Diplôme d’État',
            since: '2014',
            sports: 'Débutants, compétition, enfants',
            bio: 'Padel et tennis, tous niveaux. J’aime les séances qui bougent et les objectifs clairs.'
          }
        },
        'coach'
      ],
      mehdi: ['Mehdi Lacroix', { g: 'H', r: '5/6', pl: 8 }, 'coach'],
      marc: ['Marc Lemoine', { g: 'H', pl: 4 }, 'bureau'],
      hugo: ['Hugo Blanc', { g: 'H', r: '15/3', pl: 6 }],
      ines: ['Inès Faure', { g: 'F', r: '30', pl: 5 }],
      lea: ['Léa Martin', { g: 'F', r: '15/5', pl: 5 }],
      nathan: ['Nathan Colin', { g: 'H', pl: 7, tags: ['capitaine'] }],
      thomas: ['Thomas Lopez', { g: 'H', r: '30/1', pl: 4, tags: ['benevole', 'capitaine'] }],
      emma: ['Emma Petit', { g: 'F', pl: 3, tags: ['nouveau'] }],
      paul: ['Paul Girard', { g: 'H', r: '15/2' }],
      zoe: ['Zoé Perrin', { g: 'F', pl: 4, tags: ['benevole'] }],
      julie: ['Julie Morel', { g: 'F', r: '30/2' }],
      karim: ['Karim Aziz', { g: 'H', pl: 6 }],
      olga: ['Olga Weber', { g: 'F', pl: 5 }],
      bruno: ['Bruno Vidal', { g: 'H', r: '15/5' }],
      alice: ['Alice Noël', { g: 'F', pl: 2 }],
      david: ['David Simon', { g: 'H', pl: 5 }],
      leo: ['Léo Roux', { g: 'H', bd: '2016-09-03', parent: 'camille' }]
    };
    const roles = {};
    Object.entries(membres).forEach(([k, [n, plus, role]]) => {
      roles[k] = role || 'mem';
      add('member', k, Object.assign({ n, valid: 'demo' }, plus));
    });
    add('conf', 'main', {
      name: 'Tennis Club des Pins',
      season: 'demo',
      tags: [
        { id: 'benevole', nom: 'Bénévole', coul: 'vert', picto: 'coeur' },
        { id: 'capitaine', nom: 'Capitaine', coul: 'bleu', picto: 'trophee' },
        { id: 'nouveau', nom: 'Nouveau', coul: 'jaune', picto: 'etoile' }
      ],
      info: {
        courts: '6 terrains de tennis',
        pistes: '3 pistes de padel',
        house: 'Tous les jours, 8 h – 22 h',
        secr: 'Mercredi et samedi, 14 h – 18 h',
        addr: '12 allée des Pins',
        barCut: 20,
        book: '',
        pay: '',
        mods: { actus: true, comm: true, bar: true }
      },
      form: [
        ['Adulte', 'Tennis et padel, accès libre', '240 €'],
        ['Jeune', 'Moins de 18 ans, accès libre', '120 €'],
        ['Découverte', 'Trois mois', '80 €']
      ]
    });
    add('prefs', 'camille', { read: { competition: ilya(30), club: ilya(50) }, follow: ['hugo'], favs: ['p-tournoi'] });

    /* cours et équipe */
    add('group', 'competition', {
      type: 'train',
      name: 'Adultes compétition',
      coach: 'sarah',
      mem: ['camille', 'hugo', 'ines', 'nathan'],
      day: dow(1),
      h: '19 h',
      dur: '1 h 30',
      from: j(-60),
      sport: 'Padel',
      defLoc: 'Piste 2',
      resp: { [j(1)]: { hugo: 'ok', ines: 'ok' } }
    });
    add('group', 'mini', {
      type: 'train',
      name: 'Mini-tennis',
      coach: 'mehdi',
      mem: ['leo'],
      day: dow(2),
      h: '14 h',
      dur: '1 h',
      from: j(-60),
      sport: 'Tennis',
      defLoc: 'Court 1'
    });
    add('champ', 'automne', { name: 'Championnat d’hiver', sport: 'Padel', age: 'Seniors', season: 'demo' });
    add('group', 'dames', {
      type: 'team',
      champ: 'automne',
      name: 'Dames 1',
      gen: 'F',
      cap: 'lea',
      mem: ['camille', 'lea', 'ines', 'zoe', 'olga'],
      sub: 'Départemental 2'
    });
    add('rec', 'r1', {
      d: j(4),
      h: '9 h',
      tid: 'dames',
      opp: 'TC du Lac',
      comp: 'Départemental 2 · journée 3',
      when: BV.jourCourt(j(4)),
      st: 'soon',
      lineup: { camille: 'T', lea: 'T', ines: 'T', zoe: 'R' },
      conv: { lea: 'ok', ines: 'ok' }
    });
    add('rec', 'r0', {
      d: j(-17),
      h: '9 h',
      tid: 'dames',
      opp: 'Padel de l’Ouest',
      comp: 'Départemental 2 · journée 2',
      st: 'done',
      fin: [3, 1],
      lineup: { camille: 'T', lea: 'T' },
      conv: {},
      ms: [
        {
          l: 'Double 1',
          an: 'Roux / Martin',
          b: ['Équipe adverse', ''],
          sets: [
            [6, 3],
            [6, 4]
          ],
          st: 'done',
          w: 0
        },
        {
          l: 'Double 2',
          an: 'Faure / Perrin',
          b: ['Équipe adverse', ''],
          sets: [
            [4, 6],
            [3, 6]
          ],
          st: 'done',
          w: 1
        }
      ]
    });

    /* le mur */
    add('post', 'p-galette', {
      by: 'club',
      wr: 'marc',
      kind: 'event',
      reg: 'int',
      at: ilya(3),
      title: 'Galette du club',
      d: j(16),
      h1: '18 h 30',
      h2: '22 h',
      place: 'Club-house',
      body: 'On partage la galette et on remet les prix de l’automne. Venez avec vos familles !',
      cap: 60,
      myBy: { hugo: 'yes', lea: 'yes', nathan: 'yes', ines: 'yes', marc: 'yes' },
      likers: ['hugo', 'lea', 'ines']
    });
    add('post', 'p-partie', {
      by: 'hugo',
      kind: 'play',
      at: ilya(5),
      likers: ['nathan'],
      play: {
        sport: 'Padel',
        d: j(2),
        date: BV.jourLong(j(2)),
        time: '18 h 30',
        dur: '1 h 30',
        fmt: 'Double',
        lo: 4,
        hi: 6,
        places: 3,
        in: ['nathan'],
        wait: []
      }
    });
    add('post', 'p-perf', {
      by: 'nathan',
      kind: 'perf',
      at: ilya(20),
      likers: ['hugo', 'camille', 'sarah'],
      res: { w: 1, opp: 'Un joueur du TC du Lac', or: '30', sc: '6-4 7-5', ctx: 'Tournoi interne', perf: true }
    });
    add('post', 'p-sondage', {
      by: 'club',
      wr: 'marc',
      kind: 'poll',
      at: ilya(28),
      q: 'Quel soir pour les parties libres ?',
      opts: [
        ['Mardi', 0],
        ['Jeudi', 0],
        ['Vendredi', 0]
      ],
      myBy: { hugo: 1, lea: 1, ines: 2 },
      close: j(5)
    });
    add('post', 'p-note', {
      by: 'club',
      wr: 'sarah',
      kind: 'annonce',
      at: ilya(50),
      title: 'La piste 3 rouvre',
      body: 'Les travaux sont finis. Le nouvel éclairage est en place, profitez-en dès ce soir.',
      likers: ['camille', 'paul', 'zoe', 'karim'],
      pin: true
    });
    add('post', 'p-message', {
      by: 'emma',
      kind: 'annonce',
      at: ilya(9),
      body: 'Quelqu’un a trouvé un étui à lunettes noir piste 2, hier soir ?'
    });
    add('post', 'p-resultat', {
      by: 'club',
      wr: 'camille',
      kind: 'result',
      rec: 'r0',
      tid: 'dames',
      at: ilya(56),
      body: 'Belle victoire à l’extérieur, bravo à toute l’équipe !',
      likers: ['camille', 'lea', 'zoe']
    });
    add('post', 'p-stage', {
      by: 'sarah',
      kind: 'event',
      stage: true,
      reg: 'int',
      at: ilya(70),
      title: 'Stage de vacances',
      d: j(9),
      d2: j(11),
      h1: '10 h',
      h2: '12 h',
      place: 'Pistes 1 et 2',
      body: 'Trois matinées pour travailler la volée et la défense. Tous niveaux à partir de 3.',
      cap: 8,
      price: '90 €',
      prog: {
        [j(9)]: [
          { h: '10 h', f: '10 h 20', t: 'Échauffement', x: 'Déplacements et gammes', p: 'jouer' },
          { h: '10 h 20', f: '11 h', t: 'Volées et placement', x: 'Se repérer à deux', p: 'balle' },
          { h: '11 h', f: '11 h 15', t: 'Pause', x: 'Eau et fruits au club-house', p: 'bar' },
          { h: '11 h 15', f: '12 h', t: 'Points à thème', x: 'On finit au filet', p: 'trophee' }
        ],
        [j(10)]: [
          { h: '10 h', f: '10 h 20', t: 'Échauffement', x: 'Déplacements et gammes', p: 'jouer' },
          { h: '10 h 20', f: '11 h 15', t: 'Sorties de vitre', x: '', p: 'balle' },
          { h: '11 h 15', f: '12 h', t: 'Matchs à deux', x: '', p: 'trophee' }
        ]
      },
      myBy: { ines: 'yes', emma: 'yes' }
    });
    add('post', 'p-niveaux', {
      by: 'mehdi',
      kind: 'niveaux',
      at: ilya(60),
      nv: {
        mode: 'cours',
        sport: 'Padel',
        theme: 'Sortie de vitre',
        body: 'Un cours d’une heure trente, par niveau.',
        time: '20 h',
        dur: '1 h 30',
        place: 'Piste 1',
        dates: [j(6)],
        tiers: [
          { id: 't1', lo: 3, hi: 5, places: 4 },
          { id: 't2', lo: 6, hi: 8, places: 4 }
        ],
        ins: { [j(6) + '|t1']: ['zoe', 'olga'] },
        at: {}
      }
    });
    add('post', 'p-tournoi', {
      by: 'club',
      kind: 'jatour',
      at: ilya(90),
      d: j(12),
      d2: j(13),
      place: 'Tennis Club des Pins',
      title: 'P100 mixte',
      ja: {
        tid: 'demo',
        cat: 'P100',
        gender: 'Mixte',
        time: '9 h',
        fmt: 'Poules puis tableau',
        reg: 'app',
        open: true,
        status: 'open',
        count: 9,
        max: 16,
        list: []
      }
    });
    add('post', 'p-ancien', {
      by: 'club',
      kind: 'jatour',
      at: ilya(900),
      d: j(-24),
      d2: j(-24),
      place: 'Tennis Club des Pins',
      title: 'P25 messieurs',
      ja: {
        tid: 'demo0',
        cat: 'P25',
        gender: 'Messieurs',
        status: 'done',
        count: 12,
        max: 12,
        list: [],
        results: [
          { place: 1, n: 'Blanc / Colin' },
          { place: 2, n: 'Aziz / Simon' },
          { place: 3, n: 'Lopez / Moreau' },
          { place: 4, n: 'Petit / Garnier' }
        ]
      }
    });
    [
      [
        'i1',
        'ines',
        'Un mur d’entraînement',
        'Pour travailler seul quand personne n’est disponible.',
        'etude',
        ['camille', 'hugo', 'lea', 'zoe', 'paul'],
        'On demande deux devis.'
      ],
      [
        'i2',
        'thomas',
        'Des casiers près des pistes',
        'Pour laisser son sac pendant la partie.',
        'nouvelle',
        ['emma', 'karim'],
        ''
      ],
      [
        'i3',
        'lea',
        'Allumer les pistes jusqu’à 23 h',
        '',
        'faite',
        ['hugo', 'nathan', 'olga', 'david'],
        'C’est en place depuis novembre.'
      ]
    ].forEach(([id, by, title, body, st, likers, rep], i) =>
      add('post', id, { by, kind: 'idee', mur: false, at: ilya(100 + i * 60), title, body, st, likers, rep })
    );

    /* commentaires : un échange avec deux réponses, un cœur */
    [
      ['k1', 'p:p-stage', 'emma', 6, 'On peut venir seulement deux jours ?'],
      ['k2', 'p:p-stage', 'sarah', 5, 'Oui, préviens-moi avant la veille.', 'k1', { emma: '❤️', ines: '❤️' }],
      ['k3', 'p:p-stage', 'emma', 4, 'Super, merci !', 'k2'],
      ['k4', 'p:p-message', 'karim', 7, 'Je l’ai posé au bar.']
    ].forEach(([id, ref, by, h, x, rep, reBy]) =>
      add('msg', id, { ref, by, at: ilya(h), x, ...(rep ? { rep } : {}), ...(reBy ? { reBy } : {}) })
    );

    /* discussions */
    add('chan', 'club', { g: 'club', name: 'Le club', desc: 'Les nouvelles pour tout le monde', at: ilya(900) });
    add('chan', 'competition', { g: 'train', name: 'Adultes compétition', desc: 'Le groupe du soir', at: ilya(900) });
    add('chan', 'dames', { g: 'team', name: 'Dames 1', desc: 'L’équipe', at: ilya(900) });
    [
      ['c:competition', 'sarah', 'Demain on travaille la bandeja. Venez dix minutes avant.', 26],
      ['c:competition', 'hugo', 'Ça marche, je serai là.', 25],
      ['c:competition', 'ines', 'Moi aussi ! Quelqu’un a une balle de rab ?', 2],
      ['c:dames', 'lea', 'Rendez-vous à 8 h 30 au club pour partir ensemble.', 40],
      ['c:dames', 'camille', 'Parfait, je prends ma voiture.', 38],
      ['c:club', 'marc', 'Le parking est fermé jeudi matin.', 60],
      ['p:p-galette', 'hugo', 'J’apporte le cidre !', 2],
      ['p:p-galette', 'lea', 'Et moi une galette maison.', 1]
    ].forEach(([ref, by, x, h], i) => add('msg', 'm' + i, { ref, by, x, at: ilya(h) }));
    add('msg', 'm20', {
      ref: 'c:competition',
      by: 'camille',
      x: 'Oui, j’en prends deux.',
      rep: 'm2',
      at: ilya(1.8),
      reBy: { ines: '👍', hugo: '👍' }
    });
    add('msg', 'm21', { ref: 'c:competition', by: 'hugo', x: '#/post/p-partie', at: ilya(1.5) });
    add('msg', 'm22', { ref: 'c:competition', by: 'hugo', x: 'Il nous manque deux joueurs dimanche.', at: ilya(1.49) });
    [
      ['msg', 'sarah', 'Bravo pour ta séance, la volée est bien plus calme.', 44],
      ['bilan', 'sarah', 'Bonne régularité en fond de piste. À travailler : le placement après le lob.', 43],
      ['msg', 'camille', 'Merci ! Je m’entraîne ce week-end.', 42]
    ].forEach(([k, by, txt, h], i) => add('suivi', 's' + i, { to: 'camille', by, k, txt, at: ilya(h) }));
    add('objectif', 'o1', {
      to: 'camille',
      nom: 'Mieux finir au filet',
      comps: [
        { id: 'a', nom: 'Volée basse croisée' },
        { id: 'b', nom: 'Bandeja en sécurité' },
        { id: 'c', nom: 'Smash à plat' }
      ],
      ok: { a: { camille: auj }, b: { camille: auj } }
    });
    add('retro', 'rt1', {
      to: 'camille',
      by: 'sarah',
      coach: 'sarah',
      v: 1,
      etat: 'propose',
      pub: {
        titre: 'Ma saison',
        debut: j(-90),
        fin: j(180),
        mesos: [
          { id: 'm1', nom: 'Reprise', debut: j(-90), fin: j(-20), but: 'Retrouver le rythme' },
          { id: 'm2', nom: 'Jeu au filet', debut: j(-19), fin: j(70), but: 'Prendre le filet plus souvent' },
          { id: 'm3', nom: 'Compétition', debut: j(71), fin: j(180), but: 'Être prête pour les tournois' }
        ],
        objectifs: [
          { id: 'x1', type: 'tech', txt: 'Bandeja régulière' },
          { id: 'x2', type: 'perf', txt: 'Gagner un P100' }
        ],
        tournois: [{ id: 't1', nom: 'P100 mixte', date: j(12), lieu: 'Tennis Club des Pins', type: 'prep' }]
      }
    });

    /* bar, vie du club */
    [
      ['b1', 'Croque-monsieur', 'Plat', '6 €', 'Salade verte', ['midi', 'soir'], true, 0],
      ['b2', 'Plat du jour', 'Plat', '11 €', 'Demande au bar, il change chaque jour', ['midi'], true, 0],
      ['b3', 'Tarte aux pommes', 'Dessert', '4 €', '', ['midi', 'soir'], true, 0],
      ['b4', 'Café', 'Boisson', '1,50 €', '', ['midi', 'soir'], false, 15],
      ['b5', 'Limonade', 'Boisson', '3 €', '', ['midi', 'soir'], false, 30]
    ].forEach(([id, name, cat, price, desc, moments, resa, pts]) =>
      add('bar', id, { name, cat, price, desc, moments, resa, pts, on: true })
    );
    add('order', 'o-demo', {
      by: 'camille',
      item: 'b1',
      name: 'Croque-monsieur',
      price: '6 €',
      date: j(1),
      moment: 'soir',
      qty: 2,
      st: 'ok',
      at: ilya(4)
    });
    add('comm', 'fetes', {
      name: 'Animations',
      desc: 'Les soirées, la galette, la fête de l’été.',
      resp: 'marc',
      mem: ['marc', 'lea'],
      req: []
    });
    add('comm', 'jeunes', {
      name: 'Jeunes',
      desc: 'Accompagner les équipes de jeunes.',
      resp: 'mehdi',
      mem: ['mehdi', 'paul'],
      req: []
    });
    /* une partie jouée hier, pas encore notée, et le carnet de Camille */
    add('post', 'phier', {
      by: 'lea',
      kind: 'play',
      mur: false,
      at: ilya(70),
      play: {
        sport: 'Padel',
        d: j(-1),
        date: BV.jourLong(j(-1)),
        time: '19 h',
        dur: '1 h 30',
        fmt: 'Double',
        places: 4,
        in: ['lea', 'camille', 'hugo', 'nathan']
      }
    });
    [
      [-4, 'hugo', 1, '6-3 4-6 7-5', 3, 'Volée', 'Lob'],
      [-9, 'lea', 0, '4-6 3-6', 1, 'Service', 'Bandeja'],
      [-12, 'hugo', 1, '6-4 6-4', 4, 'Volée', ''],
      [-17, 'hugo', 1, '6-2 6-3', 3, 'Lob', 'Bandeja'],
      [-24, 'nathan', 0, '5-7 4-6', 2, 'Volée', 'Bandeja'],
      [-31, 'hugo', undefined, '', 3, '', ''],
      [-40, 'lea', 1, '7-6 6-4', 4, 'Volée', 'Smash']
    ].forEach(([n, avec, g, sc, re, plus, moins], i) =>
      add('carnet', 'k' + i, {
        by: 'camille',
        at: ilya(-24 * n),
        d: j(n),
        h: '19 h',
        sport: 'Padel',
        dur: 90,
        avec: [avec],
        contre: ['sarah', '~Paul'],
        ...(g === undefined ? {} : { g }),
        sc,
        re,
        dif: [3, 4, 2, 1, 3, 2, 2][i],
        int: [4, 3, 3, 2, 3, 1, 3][i],
        jeu: [2, 0, 2, 2, 1, 1, 2][i],
        ...(i ? {} : { sa: ['hugo', 'sarah', 'hugo'] }),
        plus: plus ? [plus] : [],
        moins: moins ? [moins] : [],
        x: ''
      })
    );
    add('art', 'a1', {
      cat: 'Vie du club',
      title: 'Trois pistes, un nouvel éclairage',
      date: BV.jourLong(j(-6)),
      lead: 'La piste 3 rouvre après deux semaines de travaux.',
      body: [
        'Les projecteurs ont été changés sur toute la piste.',
        'La lumière est plus douce et consomme moitié moins.'
      ]
    });
    add('partner', 'pa1', {
      name: 'Boulangerie des Pins',
      desc: 'Dix pour cent sur présentation de la carte du club',
      url: ''
    });
    add('partner', 'pa2', { name: 'Sport Atlantique', desc: 'Cordage offert pour une raquette achetée', url: '' });
    add('form', 'f1', {
      title: 'Tes envies pour le printemps',
      desc: 'Trois questions, une minute.',
      by: 'marc',
      fin: j(20),
      qs: [
        {
          id: 'q1',
          t: 'unique',
          q: 'Tu joues surtout quand ?',
          o: ['En semaine', 'Le week-end', 'Les deux'],
          req: true
        },
        { id: 'q2', t: 'ouinon', q: 'Un tournoi en double t’intéresse ?', o: [], req: true },
        { id: 'q3', t: 'long', q: 'Une idée pour le club ?', o: [], req: false }
      ]
    });

    return {
      club: 'Tennis Club des Pins',
      items,
      etat: {
        moi: 'camille',
        role: 'mem',
        roles,
        rev: 1,
        scores: { camille: 610, hugo: 1340, lea: 640, sarah: 2900, nathan: 160, ines: 95, marc: 10400, thomas: 5200 },
        comptes: {
          hugo: { like: 120, train: 62, match: 16, tourn: 3, evt: 6 },
          sarah: { com: 210, volu: 9, train: 30, msg: 300 },
          marc: { like: 1100, volu: 16, fidele: 10, msg: 1200 },
          lea: { train: 26, evt: 2, stage: 3 },
          camille: { like: 34, com: 8, evt: 3, train: 27, team: 2, pres: 21, poll: 4 }
        },
        solde: { earned: 48, rules: { rate: 1 } },
        lus: { competition: ilya(1.7), dames: ilya(39) },
        recus: { competition: ilya(0), dames: ilya(0) },
        achats: {
          eleves: [
            {
              key: 'camille',
              nom: 'Camille Roux',
              achats: [
                { id: 'x', t: 'pack', nom: 'Pack 10 séances', n: 10, used: 6, etat: 'encours', aPayer: 0, reste: 0 }
              ],
              termines: 1
            }
          ]
        },
        profs: ['sarah', 'mehdi']
      }
    };
  };
})();
