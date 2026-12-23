/* Nouvelle /Dojo — dojo/demo.js : le club de démonstration, quand personne n'est connecté.
   Mêmes collections et mêmes formes que sur le serveur (group, eleve, seance, suivi, member, chan, msg),
   datées autour d'aujourd'hui pour que la démonstration reste vivante. */
(function () {
  const DJ = window.DJ;
  DJ.DEMO = () => {
    const auj = DJ.auj(),
      items = [],
      add = (coll, id, data) => items.push({ coll, id, data: Object.assign({ id }, data) }),
      dowAuj = DJ.date(auj).getDay();
    // la dernière date (passée ou aujourd'hui) qui tombe tel jour de la semaine
    const dernier = dow => DJ.plus(auj, -((dowAuj - dow + 7) % 7));
    const debut = DJ.plus(DJ.lundi(auj), -7 * 9);

    const membres = {
      sarah: ['Sarah Benali', 'Enseignante'],
      mehdi: ['Mehdi Lacroix', 'Enseignant'],
      camille: ['Camille Roux'],
      ines: ['Inès Faure'],
      thomas: ['Thomas Leroy'],
      nathan: ['Nathan Colin'],
      leo: ['Léo Roux'],
      paul: ['Paul Girard'],
      emma: ['Emma Garcia'],
      lucas: ['Lucas Petit'],
      zoe: ['Zoé Perrin'],
      hugo: ['Hugo Martin', 'Président']
    };
    Object.entries(membres).forEach(([k, [n, role]]) => add('member', k, role ? { n, role } : { n }));

    const groupes = [
      {
        id: 'compet',
        name: 'Adultes compétition',
        sport: 'Tennis',
        day: 2,
        h: '19 h',
        dur: '1 h 30',
        coach: 'sarah',
        mem: ['camille', 'ines', 'thomas', 'nathan'],
        max: 6,
        defLoc: 'En salle'
      },
      {
        id: 'u12',
        name: 'Galaxie U12 compétition',
        sport: 'Tennis',
        day: 3,
        h: '14 h',
        dur: '1 h 30',
        coach: 'sarah',
        mem: ['leo', 'zoe'],
        max: 6,
        defLoc: 'Court 2'
      },
      {
        id: 'padl',
        name: 'Padel loisirs',
        sport: 'Padel',
        day: 1,
        h: '19 h',
        dur: '1 h 30',
        coach: 'sarah',
        mem: ['ines', 'thomas', 'paul', 'emma'],
        ext: ['e1'],
        max: 8,
        defLoc: 'Piste 1'
      },
      {
        id: 'indiv',
        name: 'Cours de Lucas',
        sport: 'Padel',
        day: 5,
        h: '12 h 30',
        dur: '1 h',
        coach: 'sarah',
        mem: ['lucas'],
        max: 1,
        defLoc: 'Piste 3'
      },
      {
        id: 'padp',
        name: 'Padel perfectionnement',
        sport: 'Padel',
        day: 4,
        h: '18 h 30',
        dur: '1 h',
        coach: 'mehdi',
        mem: ['paul', 'nathan', 'emma'],
        max: 8,
        defLoc: 'Piste 2'
      }
    ];
    // une séance annulée la semaine prochaine, pour la démonstration
    const annulee = DJ.plus(dernier(3), 7);
    groupes.forEach(g =>
      add(
        'group',
        g.id,
        Object.assign(
          { type: 'train', from: debut, at: DJ.date(debut).getTime() },
          g,
          g.id === 'u12' ? { cancel: [annulee] } : {}
        )
      )
    );

    const eleves = {
      e1: ['Jules Perrin', 'Padel', 2, 'Découvrir le padel et jouer avec des collègues'],
      camille: ['Camille Roux', 'Tennis', 5, 'Passer au niveau supérieur'],
      ines: ['Inès Faure', 'Tennis', 4, 'Oser monter au filet'],
      thomas: ['Thomas Leroy', 'Tennis', 5, 'Retrouver son service après sa blessure'],
      nathan: ['Nathan Colin', 'Tennis', 5, 'Jouer en équipe 1'],
      leo: ['Léo Roux', 'Tennis', 4, 'Premier tournoi en balle verte'],
      zoe: ['Zoé Perrin', 'Tennis', 3, 'Prendre confiance au service'],
      paul: ['Paul Girard', 'Padel', 5, 'Sortir les balles de vitre'],
      emma: ['Emma Garcia', 'Padel', 5, 'Placement à deux'],
      lucas: ['Lucas Petit', 'Padel', 3, 'Préparer son premier P25']
    };
    // des achats (packs et séance à l'unité), sur le modèle de ceux du serveur (eleve.achats)
    const achats = {
      camille: [
        {
          id: 'a1',
          t: 'pack',
          ref: 'p2',
          nom: 'Pack 10 séances',
          n: 10,
          d: DJ.plus(debut, 3),
          pay: { ech: [{ s: 0, m: 240, ok: true }] }
        }
      ],
      lucas: [
        {
          id: 'a2',
          t: 'pack',
          ref: 'p1',
          nom: 'Pack Découverte',
          n: 3,
          d: DJ.plus(auj, -20),
          pay: { ech: [{ s: 0, m: 99, ok: false }] }
        }
      ],
      paul: [
        {
          id: 'a4',
          t: 'pack',
          ref: 'p1',
          nom: 'Pack 6 séances',
          n: 6,
          prix: 180,
          d: DJ.plus(auj, -24),
          pay: { ech: [{ s: 0, m: 180, ok: DJ.plus(auj, -24) }], moyen: 'Carte' }
        }
      ],
      thomas: [
        {
          id: 'a3',
          t: 'seance',
          nom: 'Séance à l’unité',
          d: DJ.plus(auj, -6),
          pay: { ech: [{ s: 1, m: 25, ok: false }] }
        }
      ]
    };
    Object.entries(eleves).forEach(([k, [n, sport, lvl, goals]]) =>
      add('eleve', k, {
        n,
        sport,
        lvl,
        goals,
        hand: 'D',
        parents: k === 'leo' ? [{ n: 'Claire Roux', tel: '06 12 34 56 78' }] : [],
        ...(k === 'e1' ? { mail: 'jules.perrin@exemple.fr' } : {}),
        ...(achats[k] ? { achats: achats[k] } : {})
      })
    );

    const themes = {
      compet: [
        'Jeu de jambes',
        'Revers à deux mains',
        'Volée et montée au filet',
        'Coup droit lifté',
        'Service : lancer de balle',
        'Retour de service',
        'Points à thème'
      ],
      u12: ['Coup droit croisé', 'Service', 'Matchs à thème', 'Revers', 'Smash', 'Jeu au filet'],
      padl: [
        'Bandeja : préparation',
        'Sortie de double vitre',
        'Transitions fond-filet',
        'Víbora de placement',
        'Smash par 3',
        'Retour de service croisé'
      ],
      indiv: ['Bandeja', 'Lob défensif', 'Sortie de vitre', 'Service', 'Volées']
    };
    // les séances passées des six dernières semaines (appel fait, bilan pour certaines) et les prochaines
    groupes
      .filter(g => themes[g.id])
      .forEach(g => {
        const t = themes[g.id],
          eleves = g.mem.concat(g.ext || []);
        for (let s = -6; s <= 1; s++) {
          const d = DJ.plus(dernier(g.day), 7 * s);
          if (d < debut || (g.cancel || []).includes(d)) continue;
          const passee = d < auj,
            data = { g: g.id, d, theme: t[(s + 12) % t.length] };
          if (passee) {
            data.pres = {};
            eleves.forEach((k, i) => (data.pres[k] = (i + s + 7) % 5 === 0 ? 'A' : 'P'));
            if (s % 2) data.recap = `Bonne séance « ${data.theme.toLowerCase()} » : on consolide la semaine prochaine.`;
          }
          add('seance', g.id + '.' + d, data);
        }
      });

    // les cours particuliers de Paul : trois faits, un posé, deux à poser sur son pack
    [-22, -15, -8, 6].forEach((n, i) => {
      const d = DJ.plus(auj, n);
      add('cours', 'paul' + i, {
        type: 'train',
        name: 'Paul Girard',
        sport: 'Padel',
        once: d,
        day: DJ.date(d).getDay(),
        h: '10 h',
        dur: '1 h',
        defLoc: 'Piste 1',
        coach: 'sarah',
        mem: ['paul'],
        ext: [],
        tarif: { mode: 'seance', prix: 0 },
        achat: 'a4',
        couvert: 'pack'
      });
      if (n < 0)
        add('seance', 'paul' + i + '.' + d, { g: 'paul' + i, d, pres: { paul: 'P' }, theme: 'Sortie de vitre' });
    });

    const il = j => Date.now() - j * 864e5;
    [
      [
        'sv1',
        'camille',
        'sarah',
        'bilan',
        'Ton lancer est beaucoup plus régulier. Garde le bras gauche tendu plus longtemps.',
        6
      ],
      [
        'sv2',
        'camille',
        'sarah',
        'msg',
        'Pense à apporter ta raquette de rechange mardi, on fera beaucoup de services.',
        3
      ],
      ['sv3', 'camille', 'camille', 'msg', 'Bien noté, merci Sarah !', 2.9],
      ['sv4', 'thomas', 'sarah', 'msg', 'Comment va ton épaule ? On adapte la séance si besoin.', 2],
      ['sv5', 'thomas', 'thomas', 'msg', 'Ça va mieux, merci ! Je peux faire des smashs légers.', 1],
      ['sv6', 'leo', 'sarah', 'contenu', 'Exercice à la maison : 3 séries de 20 jongles, coup droit puis revers.', 4]
    ].forEach(([id, to, by, k, txt, j]) => add('suivi', id, { to, by, k, txt, at: il(j) }));

    [
      ['compet', 'Adultes compétition', 'train'],
      ['u12', 'Galaxie U12 compétition', 'train'],
      ['padl', 'Padel loisirs', 'train'],
      ['general', 'Général', 'club']
    ].forEach(([id, name, g]) => add('chan', id, { name, g }));
    [
      ['m1', 'compet', 'sarah', 'Mardi : retour de service puis points à thème. Prévoyez la corde à sauter.', 3],
      ['m2', 'compet', 'ines', 'Je serai là 10 min en retard, je sors du travail à 18 h 45.', 2],
      ['m3', 'compet', 'sarah', 'Pas de souci Inès, on commence par l’échauffement.', 1.9],
      ['m4', 'u12', 'sarah', 'Plateau départemental dimanche, départ du club à 8 h 15. Qui peut covoiturer ?', 4],
      ['m5', 'padl', 'paul', 'Quelqu’un a retrouvé une raquette noire sur la piste 1 ?', 1],
      ['m6', 'general', 'hugo', 'Merci aux bénévoles pour la journée portes ouvertes !', 5]
    ].forEach(([id, ch, by, x, j]) => add('msg', id, { ref: 'c:' + ch, by, x, at: il(j) }));

    return {
      moi: 'sarah',
      club: 'TPC Les Tilleuls',
      roles: { sarah: 'coach', mehdi: 'coach', hugo: 'bureau' },
      offres: {
        formules: [
          { id: 'f1', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 60, prix: 35, par: 'seance' },
          { id: 'f3', nom: 'Cours duo', sport: 'Padel', joueurs: 2, duree: 60, prix: 30, par: 'personne' },
          { id: 'f4', nom: 'Collectif', sport: 'Tennis', joueurs: 4, duree: 90, prix: 25, par: 'personne' }
        ],
        packs: [
          { id: 'p1', formule: 'f1', nom: 'Pack Découverte', seances: 3, prix: 99 },
          { id: 'p2', formule: 'f4', nom: 'Pack 10 séances', seances: 10, prix: 240 }
        ],
        abos: [],
        dispos: [
          { jour: 1, du: '17:00', au: '21:00' },
          { jour: 3, du: '14:00', au: '19:00' }
        ],
        conges: [],
        creneaux: [
          { id: 'b1', titre: 'Réunion du club', d: DJ.plus(DJ.lundi(auj), 3), du: '10:00', au: '11:30', rep: 'semaine' }
        ]
      },
      items
    };
  };
})();
