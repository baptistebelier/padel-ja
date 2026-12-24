/* Nouvelle /Pista — pista/statistiques.js : les chiffres du compte (tous mes tournois) et ceux du tournoi ouvert.
   Compte : GET /api/stats { tournaments, matches, players, byPoints, byTournaments, byMatches } (dix premiers de chaque)
   et durees [{ f format, c catégorie, d date, n matchs, min minutes }] ; tout le reste se compte sur la liste des tournois
   (équipes, matchs, catégorie, jour, heure…), saison par saison (septembre à août) ou depuis le début. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    G = window.GRAPHES,
    esc = PI.esc;
  const B = PI.B,
    Tris = window.Tris;
  const S = (PI.S.stats = {
    vue: 'compte',
    mesure: 'equipes',
    top: 'byPoints',
    periode: 'saison',
    saison: 0,
    max: 20,
    d: null,
    erreur: '',
    lu: 0
  });
  const TOPS = [
    ['byPoints', 'Points', 'points', 'point'],
    ['byTournaments', 'Tournois', 'tournaments', 'tournoi'],
    ['byMatches', 'Matchs', 'matches', 'match']
  ];
  const chiffre = (nom, val, detail) =>
    `<div class="carte-chiffre"><span class="carte-chiffre__nom">${esc(nom)}</span><span class="carte-chiffre__valeur">${esc(val)}</span>${detail ? `<span class="carte-chiffre__detail">${esc(detail)}</span>` : ''}</div>`;
  const segments = (nom, label, l, v) =>
    `<div class="segments pi-vues" role="radiogroup" aria-label="${label}" data-seg-nom="${nom}">${l.map(([k, n]) => `<button class="segment" type="button" role="radio" aria-checked="${k === v}" data-valeur="${k}">${n}</button>`).join('')}</div>`;

  /* lu à l'ouverture, puis au plus une fois par minute */
  async function lire() {
    if (D.mode !== 'live' || Date.now() - S.lu < 60000) return;
    S.lu = Date.now();
    try {
      S.d = await PI.appel('/api/stats');
      S.erreur = '';
    } catch (e) {
      S.erreur = e.message;
    }
    PI.redessiner();
  }
  PI.A.relireStats = () => {
    S.lu = 0;
    S.erreur = '';
    PI.redessiner();
  };
  /* la démonstration compte les joueurs de son seul tournoi */
  function demo() {
    const T = PI.DEMO.etat(),
      R = window.Engine.resolve(T),
      faits = T.matches.filter(m => !R[m.id].staticBye && R[m.id].state === 'done');
    const l = T.pairs.flatMap(p =>
      [p.p1, p.p2].map(j => ({
        last: j.last,
        first: j.first,
        club: j.club,
        tournaments: 1,
        points: 0,
        matches: faits.filter(m => R[m.id].A === p.id || R[m.id].B === p.id).length,
        wins: faits.filter(m => R[m.id].winner === p.id).length
      }))
    );
    const top = k =>
      l
        .slice()
        .sort((a, b) => b[k] - a[k] || b.wins - a.wins)
        .slice(0, 10);
    return {
      tournaments: 1,
      matches: faits.length,
      players: l.length,
      byPoints: top('points'),
      byTournaments: top('tournaments'),
      byMatches: top('matches'),
      durees: window.Engine.dureesReelles(T, R).map(x =>
        Object.assign(x, { c: T.tournament.category, d: T.tournament.dateStart })
      )
    };
  }

  /* ---------- les tournois de la période ----------
     Réalisé : sa date est passée (ou c'est aujourd'hui) et il a été tiré au sort, joué ou clôturé. */
  const an = () => S.saison || G.saisonDe(PI.auj());
  const realise = t => !t.example && !!t.dateStart && t.dateStart <= PI.auj() && !!(t.closed || t.done || t.drawn);
  const engages = t => (t.players || 0) + 2 * (t.pairs || 0);
  const somme = (l, f) => l.reduce((n, t) => n + (f(t) || 0), 0);
  const MOMENTS = [
    ['Matin', 0, 12],
    ['Après-midi', 12, 18],
    ['Soir', 18, 24]
  ];
  /* une barre par famille : nombre de tournois, et les équipes en moyenne */
  const familles = (l, noms, de) =>
    noms
      .map(nom => {
        const x = l.filter(t => de(t) === nom),
          p = x.filter(t => t.pairs);
        return [
          nom,
          x.length,
          `${PI.pluriel(x.length, 'tournoi')}${p.length ? ` · ${G.nb(somme(p, t => t.pairs) / p.length)} équipes` : ''}`
        ];
      })
      .filter(x => x[1]);
  const uniques = (l, de) => [...new Set(l.map(de).filter(Boolean))];
  const rang = k => parseInt(k.slice(1), 10) || 1e9;
  const minutes = m =>
    m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
  /* durée réelle des matchs, réunie par format ou par catégorie */
  const durees = (l, de) => {
    const o = {};
    l.forEach(x => {
      const k = de(x);
      if (!k) return;
      o[k] = o[k] || { n: 0, min: 0 };
      o[k].n += x.n;
      o[k].min += x.min;
    });
    return Object.keys(o).map(k => ({ k, n: o[k].n, moy: o[k].min / o[k].n }));
  };
  const ligneDuree = (nom, x) => [nom, x.moy, `${minutes(x.moy)} · ${PI.pluriel(x.n, 'match', 'matchs')}`];

  function meilleurs(d) {
    const [, , cle, mot] = TOPS.find(x => x[0] === S.top),
      top = (d[S.top] || []).filter(x => x[cle] > 0);
    return `<h2 class="pi-section">Meilleurs joueurs, depuis le début</h2>${segments(
      'topStats',
      'Classer par',
      TOPS.map(x => [x[0], x[1]]),
      S.top
    )}${
      top.length
        ? `<div class="liste">${top.map((x, i) => `<div class="ligne"><span class="pi-place">${i + 1}</span><span class="ligne__textes"><span class="ligne__titre">${esc(PI.nomComplet(x))}</span><span class="ligne__detail">${esc([x.club, cle === 'tournaments' ? '' : PI.pluriel(x.tournaments, 'tournoi'), x.wins ? PI.pluriel(x.wins, 'victoire') : ''].filter(Boolean).join(' · '))}</span></span><b class="pi-valeur">${esc(PI.pluriel(x[cle], mot))}</b></div>`).join('')}</div>`
        : `<p class="t-corps t-second">${S.top === 'byPoints' ? 'Les points arrivent quand un tournoi est terminé.' : 'Rien à classer pour l’instant.'}</p>`
    }`;
  }
  function compte() {
    lire();
    const d = D.mode === 'demo' ? demo() : S.d;
    if (!d)
      return S.erreur
        ? PI.etat(
            'attention',
            'Les chiffres ne se chargent pas',
            S.erreur,
            `<button class="bouton" type="button" data-a="relireStats">Réessayer</button>`,
            'erreur'
          )
        : window.Socle.squelette('chiffres');
    const a = an(),
      sai = G.saison(a),
      tout = S.periode === 'tout',
      dans = (x, n) => x && G.saisonDe(x) === n,
      faits = D.tournois.filter(realise),
      l = tout ? faits : faits.filter(t => dans(t.dateStart, a)),
      avant = faits.filter(t => dans(t.dateStart, a - 1)),
      avenir = D.tournois.filter(t => !t.example && t.dateStart > PI.auj() && (tout || dans(t.dateStart, a))).length,
      ffT = l.filter(t => PI.vueDe(t) === 'tournoi'),
      equipes = somme(l, t => t.pairs),
      joues = somme(l, t => t.done),
      places = ffT.filter(t => +t.maxPairs),
      du = (d.durees || []).filter(x => tout || dans(x.d, a)),
      nM = somme(du, x => x.n),
      choix = segments(
        'periodeStats',
        'Période',
        [
          ['saison', 'Par saison'],
          ['tout', 'Depuis le début']
        ],
        S.periode
      ),
      tete = tout
        ? choix
        : `${choix}<div class="pi-saison"><h2 class="pi-section">Saison ${sai.nom}</h2><button class="bouton-picto" type="button" data-a="saisonStats" data-n="-1" aria-label="Saison précédente">${P('gauche')}</button><button class="bouton-picto" type="button" data-a="saisonStats" data-n="1" aria-label="Saison suivante"${a >= G.saisonDe(PI.auj()) ? ' disabled' : ''}>${P('droite')}</button></div>`;
    if (!l.length)
      return `${tete}${PI.etat(
        'statistiques',
        tout ? 'Pas encore de tournoi joué' : 'Aucun tournoi joué cette saison',
        avenir
          ? `${PI.pluriel(avenir, 'tournoi')} à venir : les chiffres se rempliront tout seuls.`
          : 'Les chiffres se remplissent quand un tournoi est tiré au sort et joué.'
      )}${meilleurs(d)}`;
    const parFormat = durees(du, x => x.f).sort((x, y) => x.k.localeCompare(y.k)),
      parCat = durees(du, x => x.c).sort((x, y) => rang(x.k) - rang(y.k)),
      F = window.Engine.FORMATS,
      points = (x, v) => x.map(t => ({ d: t.dateStart, v: v(t) })),
      jourDe = t => PI.date(t.dateStart).getDay(),
      momentDe = t => {
        const h = parseInt(t.startTime, 10);
        return isNaN(h) ? '' : MOMENTS.find(m => h >= m[1] && h < m[2])[0];
      },
      TYPES = { tournoi: 'Tournois', animation: 'Animations', interne: 'Tournois internes' };
    const aff = PI.affichage('statistiques'),
      pris = somme(places, t => Math.min(t.pairs || 0, +t.maxPairs)),
      total = somme(places, t => +t.maxPairs),
      plein = total ? Math.round((100 * pris) / total) : 0,
      moyenne = nM ? minutes(somme(du, x => x.min) / nM) : '—',
      suite = avenir ? PI.pluriel(avenir, 'autre') + ' à venir' : 'Aucun autre prévu',
      ligne = (p, nom, detail, val) =>
        `<div class="ligne">${B.picto(p)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${esc(detail)}</span></span><span class="tri-fin"><b>${esc(val)}</b></span></div>`;
    const MESURES = {
      tournois: ['Tournois', 'tournois joués', () => 1],
      equipes: ['Équipes', 'équipes engagées', t => t.pairs || 0],
      matchs: ['Matchs', 'matchs joués', t => t.done || 0]
    };
    const VUES = {
      a: () => {
        const [, nom, v] = MESURES[S.mesure],
          saisons = uniques(l, t => G.saisonDe(t.dateStart)).sort();
        return B.page(
          `<section class="pi-fonce pi-chiffre">${segments(
            'mesureStats',
            'Chiffre à montrer',
            Object.entries(MESURES).map(([k, x]) => [k, x[0]]),
            S.mesure
          )}${
            tout
              ? `<p class="pi-chiffre__seul"><b class="graphe__total">${G.nb(somme(l, v))}</b> ${nom}</p>${
                  saisons.length > 1
                    ? G.colonnes(
                        'Par saison',
                        saisons.map(x => [
                          `${x}-${String(x + 1).slice(2)}`,
                          somme(
                            l.filter(t => G.saisonDe(t.dateStart) === x),
                            v
                          )
                        ])
                      )
                    : ''
                }`
              : G.courbeSaison(nom, '', a, points(l, v), points(avant, v), PI.auj())
          }</section><div class="liste repertoire__bloc">${
            ligne(
              'pointage',
              'Remplissage',
              total ? `${pris} places sur ${total}` : 'Aucun tournoi à places',
              total ? plein + ' %' : '—'
            ) +
            ligne(
              'horloge',
              'Durée d’un match',
              nM ? `Mesurée sur ${PI.pluriel(nM, 'match', 'matchs')}` : 'Pas encore mesurée',
              moyenne
            ) +
            ligne('trophee', 'Tournois joués', suite, l.length) +
            ligne(
              'tableau',
              'Matchs par tournoi',
              `${PI.pluriel(joues, 'match', 'matchs')} en ${PI.pluriel(l.length, 'tournoi')}`,
              G.nb(joues / l.length)
            ) +
            ligne('groupe', 'Joueurs engagés', 'Comptés à chaque tournoi', somme(l, engages)) +
            ligne('joueur', 'Joueurs différents', 'Depuis le début', d.players)
          }</div>`,
          'pi-aff--2'
        );
      },
      b: () => {
        // une case par place ; au-delà de 152, cent cases valent cent pour cent
        const cases = total <= 152 ? total : 100,
          prises = total <= 152 ? pris : plein,
          max = Math.max(1, ...parFormat.map(x => x.moy));
        return B.page(
          `<div class="pi-tuiles">${B.tuile('Tournois joués', l.length, suite, true)}${B.tuile('Joueurs différents', d.players, 'Depuis le début')}</div><div class="pi-tuiles">${B.tuile('Équipes engagées', equipes, ffT.length ? `${G.nb(somme(ffT, t => t.pairs) / ffT.length)} par tournoi` : '')}${B.tuile('Matchs joués', joues, `${G.nb(joues / l.length)} par tournoi`)}</div><section class="pi-image-chiffre"><div class="pi-image-chiffre__tete"><span class="ligne__textes"><span class="ligne__titre">Remplissage</span><span class="ligne__detail">${total ? `${pris} places prises sur ${total}` : 'Aucun tournoi à places'}</span></span><b>${total ? plein + ' %' : '—'}</b></div>${total ? `<div class="pi-places" aria-hidden="true">${Array.from({ length: cases }, (_, i) => `<i${i < prises ? ' data-prise' : ''}></i>`).join('')}</div>` : ''}</section><section class="pi-image-chiffre"><div class="pi-image-chiffre__tete"><span class="ligne__textes"><span class="ligne__titre">Durée d’un match</span><span class="ligne__detail">${nM ? `Mesurée sur ${PI.pluriel(nM, 'match', 'matchs')}` : 'Pas encore mesurée'}</span></span><b>${moyenne}</b></div>${parFormat.length ? `<div class="pi-formats">${parFormat.map(x => `<span>${esc(x.k)}</span>${Tris.barre((100 * x.moy) / max)}<span>${minutes(x.moy)}</span>`).join('')}</div>` : ''}</section>`,
          'pi-aff--2'
        );
      },
      c: () =>
        B.page(
          Tris.resume([
            [equipes, 'équipes'],
            [joues, 'matchs'],
            [total ? plein + ' %' : '—', 'remplis']
          ]) +
            B.bloc(
              'Tournoi par tournoi',
              PI.pluriel(l.length, 'joué'),
              l
                .slice()
                .sort((x, y) => y.dateStart.localeCompare(x.dateStart))
                .slice(0, S.max)
                .map(t => {
                  // la durée se lit par jour et par catégorie : deux tournois pareils le même jour ne se séparent pas
                  const z = du.filter(x => x.d === t.dateStart && x.c === t.category),
                    seul = l.filter(x => x.dateStart === t.dateStart && x.category === t.category).length === 1,
                    n = somme(z, x => x.n);
                  return B.ligneBarre(
                    t,
                    [
                      PI.pluriel(t.done || 0, 'match', 'matchs'),
                      n && seul ? minutes(somme(z, x => x.min) / n) + ' par match' : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  );
                })
                .join('')
            ) +
            (l.length > S.max
              ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="plusStats"><span class="bouton__nom">Voir plus de tournois</span></button>`
              : '')
        )
    };
    return `${tete}${VUES[aff]()}
      <h2 class="pi-section">Tes tournois</h2>
      <div class="pi-graphes">
        ${G.colonnes(
          'Par mois',
          Array.from({ length: 12 }, (_, i) => (i + 8) % 12).map(m => [
            PI.MOIS[m][0].toUpperCase(),
            l.filter(t => +t.dateStart.slice(5, 7) - 1 === m).length
          ])
        )}
        ${G.colonnes(
          'Par jour de la semaine',
          [1, 2, 3, 4, 5, 6, 0].map(j => [PI.maj(PI.JOURS[j].slice(0, 3)), l.filter(t => jourDe(t) === j).length])
        )}
        ${G.barres(
          'Par catégorie',
          familles(
            ffT,
            uniques(ffT, t => t.category).sort((x, y) => rang(x) - rang(y)),
            t => t.category
          ),
          { vide: 'Aucun tournoi homologué sur la période.' }
        )}
        ${G.barres(
          'Par tableau',
          familles(ffT, ['Messieurs', 'Dames', 'Mixte'], t => t.gender),
          { vide: 'Aucun tournoi homologué sur la période.' }
        )}
        ${G.barres(
          'Selon l’heure de début',
          familles(
            l,
            MOMENTS.map(m => m[0]),
            momentDe
          ),
          { vide: 'Aucune heure de début notée.' }
        )}
        ${G.barres(
          'Par type',
          familles(l, Object.values(TYPES), t => TYPES[PI.vueDe(t)])
        )}
        ${
          uniques(l, t => t.club).length > 1
            ? G.barres(
                'Par club',
                familles(
                  l,
                  uniques(l, t => t.club),
                  t => t.club
                ).sort((x, y) => y[1] - x[1])
              )
            : ''
        }
      </div>
      <h2 class="pi-section">Durée réelle des matchs</h2>
      <div class="pi-graphes">
        ${G.barres(
          'Par format',
          parFormat.map(x => ligneDuree(`${x.k} · ${(F[x.k] || {}).name || ''}`, x)),
          { vide: 'Lance et termine les matchs dans /Pista : leur durée se mesure toute seule.' }
        )}
        ${G.barres(
          'Par catégorie de tournoi',
          parCat.map(x => ligneDuree(x.k, x)),
          { vide: 'Lance et termine les matchs dans /Pista : leur durée se mesure toute seule.' }
        )}
      </div>${meilleurs(d)}`;
  }
  function tournoi() {
    if (!D.T.draw || !D.T.draw.built)
      return PI.etat('statistiques', 'Pas encore de chiffres', 'Ils se remplissent quand les matchs se jouent.');
    const c = M.compte(),
      ms = D.T.matches.filter(
        m => M.reel(m) && M.etat(m) === 'done' && m.startedAt && m.endedAt && m.endedAt - m.startedAt > 60000
      ),
      moy = ms.length ? Math.round(ms.reduce((n, m) => n + (m.endedAt - m.startedAt), 0) / ms.length / 60000) : 0,
      f = M.finEstimee();
    return `<div class="rangee-chiffres pi-chiffres pi-chiffres--4">${chiffre('Matchs joués', c.faits, 'sur ' + c.total)}${chiffre('Durée moyenne', moy ? moy + ' min' : '—', ms.length ? 'sur ' + PI.pluriel(ms.length, 'match', 'matchs') : 'pas encore mesurée')}${chiffre('Paires', D.T.pairs.filter(p => !p.withdrawn).length)}${chiffre('Fin estimée', f ? PI.heure(f) : '—')}</div>`;
  }
  const ouvert = () => !!D.T && PI.vueDe(D.T) === 'tournoi';
  PI.ECRANS.statistiques = {
    menu: 'statistiques',
    outils: () => (S.vue === 'tournoi' && ouvert() ? '' : PI.boutonAffichage('statistiques')),
    titre: () => ['Statistiques', S.vue === 'tournoi' && ouvert() ? D.T.tournament.name : 'Tous mes tournois'],
    corps: () => {
      const vue = ouvert() ? S.vue : 'compte';
      return `${
        ouvert()
          ? segments(
              'vueStats',
              'Chiffres à montrer',
              [
                ['compte', 'Tous mes tournois'],
                ['tournoi', 'Tournoi ouvert']
              ],
              vue
            )
          : ''
      }${vue === 'tournoi' ? tournoi() : compte()}`;
    }
  };
  document.addEventListener('choix', ev => {
    const s = ev.target.closest('[data-seg-nom]'),
      k = s && { vueStats: 'vue', topStats: 'top', periodeStats: 'periode', mesureStats: 'mesure' }[s.dataset.segNom];
    if (!k) return;
    S[k] = ev.detail.valeur;
    PI.redessiner();
  });
  PI.A.plusStats = () => {
    S.max += 20;
    PI.redessiner();
  };
  PI.A.saisonStats = d => {
    S.saison = Math.min(G.saisonDe(PI.auj()), an() + +d.n);
    PI.redessiner();
  };
})();
