/* Nouvelle /Buvette — buvette/vues-jouer.js : les trois affichages des Parties et des Tournois. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    T = window.Tris,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    E = { jour: '' };

  /* ================= Parties ================= */
  const NIVEAUX = [
    ['', 'Tous les niveaux'],
    ['oui', 'Mon niveau']
  ];
  const rang = (sport, x) => (sport === 'Tennis' ? window.REGLES.RANKS.indexOf(x) : +x);
  const pourMoi = p => {
    const y = p.play,
      f = M.fiche(D.moi),
      n = rang(y.sport, y.sport === 'Tennis' ? f.r : f.pl);
    return y.lo == null || !n || n < 0 || (n >= rang(y.sport, y.lo) && n <= rang(y.sport, y.hi));
  };
  const mienne = p => p.by === D.moi || (p.play.in || []).some(M.estMien) || (p.play.wait || []).includes(D.moi);
  const parties = () => M.parties().filter(p => BV.F.niveauP !== 'oui' || pourMoi(p) || mienne(p));
  const collectifs = () => M.collectifs().filter(p => p.nv.mode === 'partie');
  const gens = p => [p.by, ...(p.play.in || [])];
  /* rejoindre, attendre ou se retirer : un seul bouton, selon où j'en suis */
  const geste = (p, sur) => {
    const y = p.play,
      dans = (y.in || []).includes(D.moi),
      attend = (y.wait || []).includes(D.moi),
      [nom, v] = dans
        ? ['Me retirer', '']
        : attend
          ? ['Ne plus attendre', '']
          : M.reste(p)
            ? ['Je joue', 'ok']
            : ['Me mettre en attente', 'wait'];
    if (p.by === D.moi) return sur ? '' : B.puce('Ta partie', 'oui');
    return sur
      ? `<button class="bv-sur-fonce${v === 'ok' ? ' bv-sur-fonce--oui' : ''}" type="button" data-a="jouer" data-id="${esc(p.id)}" data-v="${v}">${nom}</button>`
      : BV.bouton(nom, 'jouer', { id: p.id, attr: ` data-v="${v}"` });
  };
  const jourPartie = p => (p.play.d ? B.jourHeure(p.play.d, p.play.time) : 'Date à choisir');
  const detail = p => [p.play.sport, p.play.fmt, p.play.dur].filter(Boolean).map(BV.net).join(', ');
  const carte = p =>
    `<article class="carte bv-partie"><a class="bv-partie__tete" href="#/publication/${esc(p.id)}"><span class="ligne__textes"><h3>${esc(jourPartie(p))}</h3><span class="ligne__detail">${esc([detail(p), 'par ' + (p.by === D.moi ? 'toi' : BV.nomCourt(M.nom(p.by)))].filter(Boolean).join(', '))}</span></span>${M.niveauPartie(p.play) ? B.puce(M.niveauPartie(p.play)) : ''}</a><div class="bv-partie__bas">${B.places(gens(p), M.reste(p))}${geste(p)}</div></article>`;
  const ligne = p =>
    BV.ligne({
      href: '#/publication/' + p.id,
      avant: p.play.time
        ? `<span class="tri-heure"><b>${esc(B.heure(p.play.time))}</b><span>${esc(p.play.sport || '')}</span></span>`
        : BV.visage(p.by),
      titre: gens(p)
        .map(k => (k === D.moi ? 'Toi' : BV.prenom(M.nom(k))))
        .join(', '),
      detail: [M.niveauPartie(p.play), BV.net(p.play.fmt)].filter(Boolean).join(' · '),
      chevron: false,
      fin: mienne(p) ? B.puce('Tu joues', 'oui') : B.puce(M.reste(p) ? BV.pluriel(M.reste(p), 'place') : 'Complet')
    });
  const pubs = x =>
    x.length ? `<div class="bv-fil bv-fil--grille">${x.map(p => BV.publication(p)).join('')}</div>` : '';
  const proposer = (genre = 'principal') =>
    BV.bouton('Proposer une partie', 'nouvellePub', { genre, picto: 'plus', plein: true, attr: ' data-v="partie"' });
  const aucune = () =>
    BV.etat('jouer', 'Aucune partie ouverte', 'Propose la tienne, les joueurs de ton niveau la verront.');
  const resultats = () => M.publications().filter(p => p.kind === 'perf' || p.kind === 'padel');
  BV.affichagePlus.parties = () => BV.filtreVolet('niveauP', 'Quel niveau', NIVEAUX);
  const actif = () => BV.filtreActif('niveauP', NIVEAUX);
  const ligneResultat = p =>
    BV.ligne({
      href: '#/publication/' + p.id,
      avant: BV.visage(p.by),
      titre: M.titre(p) || 'Résultat',
      detail: [
        // le score est souvent déjà dans le titre
        (M.titre(p) || '').includes(BV.net((p.res || {}).sc)) ? '' : BV.net(p.res.sc),
        BV.depuis(p.at)
      ]
        .filter(Boolean)
        .join(' · ')
    });
  const blocResultats = () => B.bloc('Derniers résultats', resultats().slice(0, 4).map(ligneResultat));
  V.parties = {
    a: () => {
      const f = BV.F.parties || 'ouvertes',
        l = parties(),
        res = resultats().slice(0, 40),
        tete = BV.onglets(
          'parties',
          [
            ['ouvertes', 'Ouvertes'],
            ['miennes', 'Mes parties'],
            ['resultats', 'Résultats']
          ],
          f
        );
      if (f === 'resultats')
        return `<div class="bv-aff__col">${tete}${pubs(res) || BV.etat('trophee', 'Pas encore de résultat', 'Raconte ton dernier match.')}${BV.bouton('Ajouter un résultat', 'nouvellePub', { genre: 'principal', picto: 'plus', plein: true, attr: ' data-v="resultat"' })}</div>`;
      const vu = l.filter(p => (f === 'miennes' ? mienne(p) : !mienne(p) || M.reste(p)));
      return `<div class="bv-aff__col">${tete}${actif()}${
        vu.length
          ? `<div class="bv-cartes">${vu.map(carte).join('')}</div>`
          : f === 'miennes'
            ? BV.etat('jouer', 'Pas encore de partie', 'Rejoins une partie ouverte ou propose la tienne.')
            : collectifs().length
              ? ''
              : aucune()
      }${f === 'ouvertes' ? pubs(collectifs()) : ''}${proposer()}</div>`;
    },
    b: () => {
      const a = BV.auj(),
        s = B.semaine(a),
        l = parties(),
        jours = E.jour ? [E.jour] : [...new Set(l.map(p => p.play.d || ''))];
      return B.page(
        `${B.jours({ l: s, choisi: E.jour, points: new Set(l.map(p => p.play.d)), a: 'jourParties' })}${actif()}${
          jours
            .map(
              d =>
                B.bloc(d ? BV.quand(d) : 'Date à choisir', l.filter(p => (p.play.d || '') === d).map(ligne)) ||
                B.groupe(BV.quand(d), '<p class="bv-libre">Pas de partie ce jour-là.</p>')
            )
            .join('') || (collectifs().length ? '' : aucune())
        }${pubs(collectifs())}`,
        `${proposer()}${blocResultats()}`
      );
    },
    c: () => {
      const f = M.fiche(D.moi),
        l = parties(),
        p =
          l.find(x => !mienne(x) && M.reste(x) && x.play.lo != null && pourMoi(x)) ||
          l.find(x => !mienne(x) && M.reste(x) && pourMoi(x));
      return B.page(
        `${actif()}${
          p
            ? B.fonce({
                href: '#/publication/' + p.id,
                sur: f.pl && p.play.sport !== 'Tennis' ? `À ton niveau, padel ${f.pl}` : 'Pour toi',
                quand: jourPartie(p),
                detail: [detail(p), M.niveauPartie(p.play), 'par ' + BV.nomCourt(M.nom(p.by))]
                  .filter(Boolean)
                  .join(', '),
                suite: `${B.places(gens(p), M.reste(p))}<div class="bv-fonce__actions">${geste(p, true)}<a class="bv-sur-fonce" href="#/publication/${esc(p.id)}">Discuter</a></div>`
              })
            : l.length || collectifs().length
              ? ''
              : aucune()
        }${B.bloc(
          'Autres parties',
          l
            .filter(x => x !== p)
            .map(x =>
              BV.ligne({
                href: '#/publication/' + x.id,
                avant: x.play.d ? BV.pastilleJour(x.play.d) : BV.visage(x.by),
                titre: jourPartie(x),
                detail: [detail(x), M.niveauPartie(x.play)].filter(Boolean).join(' · '),
                chevron: false,
                fin: mienne(x)
                  ? B.puce('Tu joues', 'oui')
                  : B.puce(M.reste(x) ? BV.pluriel(M.reste(x), 'place') : 'Complet')
              })
            )
        )}${pubs(collectifs())}`,
        `<section class="carte pile"><h2 class="t-carte">Rien ne te va ?</h2><p class="t-corps">Propose ton jour et ton heure. Les joueurs de ton niveau sont prévenus.</p>${proposer()}</section>${blocResultats()}`
      );
    }
  };
  BV.A.jourParties = d => {
    E.jour = E.jour === d.d ? '' : d.d;
    BV.redessiner();
  };

  /* ================= Tournois ================= */
  const heureT = h => B.heure(BV.heureTournoi(h));
  const inscrit = p => M.mes().some(k => M.inscriptionJa(p, k));
  const places = p => (+(p.ja || {}).max ? `${+(p.ja || {}).count || 0} sur ${p.ja.max}` : '');
  const infoT = p =>
    [p.kind === 'jaint' ? 'Tournoi interne' : BV.net((p.ja || {}).cat), heureT((p.ja || {}).time), places(p)]
      .filter(Boolean)
      .join(' · ');
  const ligneT = p =>
    BV.ligne({
      href: '#/tournoi/' + p.id,
      avant: p.d ? BV.pastilleJour(p.d) : '',
      picto: 'trophee',
      titre: M.titre(p),
      detail: infoT(p),
      chevron: false,
      fin: inscrit(p)
        ? B.puce('Inscrit', 'oui')
        : M.etatTournoi(p) === 'direct'
          ? B.puce('En direct', 'repondre')
          : BV.tournoiOuvert(p)
            ? B.puce('Ouvert')
            : ''
    });
  const versInscription = (p, classe) =>
    inscrit(p)
      ? `<a class="${classe}" href="#/tournoi/${esc(p.id)}">Voir mon inscription</a>`
      : BV.tournoiOuvert(p)
        ? `<button class="${classe}${classe === 'bv-sur-fonce' ? ' bv-sur-fonce--oui' : ''}" type="button" data-a="inscrireJa" data-id="${esc(p.id)}" data-k="${esc(D.moi)}">S’inscrire</button>`
        : `<a class="${classe}" href="#/tournoi/${esc(p.id)}">Voir le tournoi</a>`;
  const grandTournoi = p =>
    B.fonce({
      href: '#/tournoi/' + p.id,
      sur: M.etatTournoi(p) === 'direct' ? 'En ce moment' : `Le prochain tournoi${p.d ? ', ' + B.dans(p.d) : ''}`,
      quand: p.d ? BV.jourLong(p.d) : M.titre(p),
      nom: p.d ? M.titre(p) : '',
      detail: infoT(p),
      suite: `${+(p.ja || {}).max ? B.barre('Places prises', +(p.ja || {}).count || 0, +p.ja.max) : ''}<div class="bv-fonce__actions">${versInscription(p, 'bv-sur-fonce')}</div>`
    });
  const classement = () => BV.bouton('Classement des clubs', 'classementClubs', { picto: 'statistiques', plein: true });
  const trier = () => {
    const l = M.tournois(),
      e = n => l.filter(p => M.etatTournoi(p) === n);
    return { avenir: e('avenir'), direct: e('direct'), fini: e('fini').reverse() };
  };
  const aucunT = () =>
    BV.etat('trophee', 'Pas de tournoi à venir', 'Les prochains tournois du club s’afficheront ici.');
  const VIDES = {
    avenir: aucunT,
    direct: () => BV.etat('trophee', 'Rien en ce moment', 'Pendant un tournoi, les matchs se suivent ici.'),
    fini: () => BV.etat('trophee', 'Pas encore de résultat', 'Les tournois terminés s’afficheront ici.')
  };
  /* où en est ce tournoi : ce que /Pista publie, rien de plus */
  const etapes = p => {
    const j = p.ja || {},
      e = M.etatTournoi(p),
      st =
        e === 'fini'
          ? 4
          : e === 'direct'
            ? 3
            : j.status === 'drawn'
              ? 2
              : BV.tournoiOuvert(p) || (j.status || 'open') === 'open'
                ? 0
                : 1,
      l = [
        [
          'Inscription',
          inscrit(p)
            ? 'Tu es inscrit'
            : BV.tournoiOuvert(p)
              ? `Ouverte${places(p) ? ', ' + places(p) : ''}`
              : st > 0
                ? 'Terminée'
                : 'Bientôt'
        ],
        ['Convocation', 'Le juge-arbitre donne les horaires'],
        ['Tirage', st >= 2 ? 'Il est fait' : 'Après les inscriptions'],
        ['Jour J', p.d ? [BV.jourLong(p.d), heureT(j.time)].filter(Boolean).join(', ') : 'Date à venir'],
        ['Résultat', st === 4 ? 'Voir le classement' : 'À la fin du tournoi']
      ];
    return `<ol class="bv-etapes">${l.map(([n, d], i) => `<li data-etat="${i < st || (i === 0 && inscrit(p)) || st === 4 ? 'faite' : i === st ? 'ici' : ''}"${i === st ? ' aria-current="step"' : ''}><i>${i < st || st === 4 || (i === 0 && inscrit(p)) ? P('cocher') : i + 1}</i><b>${n}</b><span>${esc(d)}</span></li>`).join('')}</ol>`;
  };
  const podium = p => {
    const r = ((p.ja || {}).results || [])
      .slice()
      .sort((a, b) => (+a.place || 99) - (+b.place || 99))
      .slice(0, 3);
    return r.length === 3
      ? B.groupe(
          'Dernier podium',
          T.podium(
            r.map(x => {
              const n = BV.net(x.n);
              return {
                href: '#/tournoi/' + p.id,
                avatar: `<span class="avatar">${esc(BV.initiales(n))}</span>`,
                nom: esc(n),
                valeur: esc(x.place),
                label: `${esc(n)}, place ${esc(x.place)}`
              };
            })
          ),
          `<span>${esc(M.titre(p))}</span>`
        )
      : B.bloc('Dernier résultat', [ligneT(p)]);
  };
  const mesResultats = fini => {
    const l = fini
      .map(p => {
        const x = ((p.ja || {}).results || []).find(r => (r.ks || [r.k1, r.k2, r.k]).some(k => k && M.estMien(k)));
        return (
          x &&
          BV.ligne({
            href: '#/tournoi/' + p.id,
            avant: `<span class="bv-rang">${esc(x.place)}</span>`,
            titre: M.titre(p),
            detail: p.d ? BV.jourLong(p.d) : ''
          })
        );
      })
      .concat(
        (M.fiche(D.moi).pres || []).map(x =>
          BV.ligne({
            avant: `<span class="bv-rang">${esc(BV.net(x.place))}</span>`,
            titre: BV.net(x.t || x.name) || 'Tournoi',
            detail: BV.net(x.date || x.d)
          })
        )
      )
      .filter(Boolean);
    return B.bloc('Tes résultats', l.slice(0, 8));
  };
  V.tournois = {
    a: () => {
      const f = BV.F.tournois || 'avenir',
        g = trier(),
        x = g[f],
        tete = BV.onglets(
          'tournois',
          [
            ['avenir', 'À venir'],
            ['direct', 'En direct'],
            ['fini', 'Résultats']
          ],
          f
        );
      return `<div class="bv-aff__col">${tete}${
        !x.length
          ? VIDES[f]()
          : f === 'fini'
            ? B.page(B.bloc('Terminés', x.map(ligneT)))
            : B.page(
                grandTournoi(x[0]),
                B.bloc(f === 'avenir' ? 'Plus tard' : 'Aussi en direct', x.slice(1).map(ligneT))
              )
      }${classement()}</div>`;
    },
    b: () => {
      const g = trier(),
        l = g.direct.concat(g.avenir),
        p = l.find(inscrit) || l[0];
      return B.page(
        p
          ? `${B.groupe(M.titre(p), etapes(p), p.d ? `<span>${esc(BV.maj(B.dans(p.d)))}</span>` : '')}${versInscription(p, 'bouton bouton--principal bouton--plein')}`
          : aucunT(),
        `${B.bloc('Les autres tournois', l.filter(x => x !== p).map(ligneT))}${B.bloc('Terminés', g.fini.slice(0, 6).map(ligneT))}${classement()}`
      );
    },
    c: () => {
      const g = trier(),
        l = g.direct.concat(g.avenir),
        p = g.fini.find(x => ((x.ja || {}).results || []).length);
      return B.page(
        `${
          l[0]
            ? B.bloc('Le prochain', [
                `<div class="ligne">${l[0].d ? BV.pastilleJour(l[0].d) : ''}<a class="ligne__textes" href="#/tournoi/${esc(l[0].id)}"><span class="ligne__titre">${esc(M.titre(l[0]))}</span><span class="ligne__detail">${esc(infoT(l[0]))}</span></a>${inscrit(l[0]) ? B.puce('Inscrit', 'oui') : BV.tournoiOuvert(l[0]) ? BV.bouton('S’inscrire', 'inscrireJa', { id: l[0].id, attr: ` data-k="${esc(D.moi)}"` }) : ''}</div>`
              ])
            : aucunT()
        }${B.bloc('Plus tard', l.slice(1).map(ligneT))}${p ? podium(p) : ''}`,
        `${mesResultats(g.fini)}${B.bloc(
          'Terminés',
          g.fini
            .filter(x => x !== p)
            .slice(0, 6)
            .map(ligneT)
        )}${classement()}`
      );
    }
  };
})();
