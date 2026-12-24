/* Nouvelle /Pista — pista/accueil.js : Accueil et Tournois, trois affichages chacun (maquettes Figma 117:2, 24/12/2026).
   Un tournoi en cours passe toujours en premier, quel que soit l'affichage. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    B = PI.B,
    Tris = window.Tris,
    G = window.GRAPHES,
    esc = PI.esc;
  const parDate = (a, b) => (a.dateStart || '9').localeCompare(b.dateStart || '9');
  const heure = t => PI.hm(t.startTime);

  /* ---------- Accueil ---------- */
  const joues = () =>
    M.passes()
      .filter(t => t.dateStart && t !== M.enCours())
      .sort((a, b) => parDate(b, a));
  const deSaison = () => {
    const an = G.saisonDe(PI.auj());
    return D.tournois.filter(t => t.dateStart && G.saisonDe(t.dateStart) === an);
  };
  const lePremier = t =>
    `<button class="bouton bouton--principal bouton--plein" ${B.ouvre(t)}>${P('crayon')}<span class="bouton__nom">Préparer ce tournoi</span></button>`;
  function enCours(t) {
    const ouvert = D.T && D.tid === t.id,
      c = ouvert ? M.compte() : { faits: t.done || 0, total: t.matches || 0 },
      fin = ouvert ? M.finEstimee() : 0;
    return `<section class="pi-encours" aria-label="Tournoi en cours"><div class="pi-encours__tete"><div><p class="pi-encours__nom">${esc(t.name)}</p><p class="pi-encours__detail">${esc(
      [t.category, B.places(t), fin ? 'fin estimée ' + PI.heure(fin) : ''].filter(Boolean).join(' · ')
    )}</p></div><a class="bouton bouton--principal" href="#/${PI.vueDe(t)}/${encodeURIComponent(t.id)}">${P('jouer')}<span class="bouton__nom">Piloter</span></a></div>${PI.progression(c.faits, c.total)}${ouvert && PI.vueDe(t) === 'tournoi' ? PI.terrains() : ''}</section>`;
  }
  const rien = () =>
    PI.etat(
      'trophee',
      'Pas de tournoi prévu',
      'Crée le prochain, il s’affichera ici.',
      `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
    );
  /* ce qu'il reste à régler : [picto, titre, détail, attributs du bouton, alerte] */
  function aFaire() {
    const l = [],
      va = t => B.ouvre(t);
    M.aVenir()
      .filter(t => t !== M.enCours() && t.dateStart && PI.vueDe(t) === 'tournoi')
      .forEach(t => {
        const n = B.dans(t.dateStart),
          quand = B.quand(t.dateStart).toLowerCase();
        if (n <= 30 && !B.inscrits(t)) l.push(['attention', t.name, `Aucune paire inscrite, ${quand}`, va(t), true]);
        else if (n <= 7 && !t.drawn) l.push(['tableau', t.name, `Tirage à faire, ${quand}`, va(t), n <= 2]);
      });
    if (PI.lireJoueurs) PI.lireJoueurs();
    const c = PI.classementsAFaire ? PI.classementsAFaire() : 0;
    if (c)
      l.push([
        'statistiques',
        'Classements du mois',
        `${PI.pluriel(c, 'joueur')} à mettre à jour`,
        'type="button" data-a="classementsDuMois"'
      ]);
    joues()
      .filter(t => !t.closed && B.dans(t.dateStart) >= -60)
      .forEach(t => l.push(['cocher', t.name, `Terminé, à clôturer · ${PI.jourCourt(t.dateStart)}`, va(t)]));
    return l;
  }
  const suite = (l, n) =>
    l
      .slice(0, n)
      .map(t => B.ligne(t, [heure(t), B.places(t)].filter(Boolean).join(' · '), { alerte: B.aRemplir(t) }))
      .join('');
  const ACCUEIL = {
    a(t, av) {
      const [un, ...reste] = av,
        grand = t ? enCours(t) : un ? B.grand(un, lePremier(un)) : rien(),
        ensuite = t ? av : reste,
        s = deSaison();
      return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal">${grand}</div><aside class="pi-bureau__cote">${B.page(
        (ensuite.length
          ? B.bloc(t ? 'À venir' : 'Ensuite', PI.pluriel(ensuite.length, 'tournoi'), suite(ensuite, PI.large() ? 6 : 3))
          : '') +
          Tris.resume([
            [s.length, s.length > 1 ? 'tournois cette saison' : 'tournoi cette saison'],
            [s.reduce((n, x) => n + (x.pairs || 0), 0), 'paires inscrites']
          ])
      )}</aside></div>`;
    },
    b(t, av) {
      const l = aFaire(),
        dernier = joues()[0];
      return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal">${t ? enCours(t) : ''}${B.page(
        l.length
          ? B.bloc(
              'À faire',
              String(l.length),
              l
                .map(
                  ([p, titre, detail, attrs, alerte]) =>
                    `<button class="ligne" ${attrs}>${B.picto(p, alerte)}<span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span><span class="ligne__detail"${alerte ? ' data-alerte' : ''}>${esc(detail)}</span></span>${P('droite', 'ligne__chevron')}</button>`
                )
                .join('')
            )
          : PI.etat('cocher', 'Rien à régler', 'Tout est prêt pour tes prochains tournois.')
      )}</div><aside class="pi-bureau__cote">${B.page(
        (av[0]
          ? B.bloc(
              'Le prochain',
              av[0].dateStart ? B.quand(av[0].dateStart) : '',
              B.ligneBarre(av[0], [heure(av[0]), av[0].club].filter(Boolean).join(' · '))
            )
          : '') +
          (dernier
            ? B.bloc(
                'Le dernier',
                B.quand(dernier.dateStart),
                B.ligne(
                  dernier,
                  [B.places(dernier), dernier.done ? PI.pluriel(dernier.done, 'match', 'matchs') : '']
                    .filter(Boolean)
                    .join(' · ')
                )
              )
            : '') +
          B.nouveau()
      )}</aside></div>`;
    },
    c(t, av) {
      const un = av[0],
        s = deSaison(),
        faits = s.filter(x => x.dateStart < PI.auj() || x.closed),
        vides = av.filter(x => !B.inscrits(x)).length;
      let semaine = '';
      if (un && un.dateStart) {
        const d = PI.date(un.dateStart);
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        const debut = new Date(d),
          jours = Array.from({ length: 7 }, (_, i) => {
            const x = new Date(debut);
            x.setDate(debut.getDate() + i);
            const iso = PI.iso(x),
              l = av.filter(y => y.dateStart && y.dateStart <= iso && (y.dateEnd || y.dateStart) >= iso),
              corps = `<span>${PI.JOURS[x.getDay()][0].toUpperCase()}</span><b>${x.getDate()}</b><i>${l.length ? esc(M.sigle(l[0])) + (l.length > 1 ? '+' : '') : '–'}</i>`;
            return { n: l.length, html: jour(iso, l, corps, 'pi-sem__jour') };
          });
        semaine = `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">La semaine du ${debut.getDate()} ${PI.MOIS[debut.getMonth()]}</h2><span>${PI.pluriel(new Set(av.filter(y => y.dateStart >= PI.iso(debut) && y.dateStart <= PI.iso(new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + 6, 12)))).size, 'tournoi')}</span></div><div class="pi-sem">${jours.map(j => j.html).join('')}</div></section>`;
      }
      return `${t ? enCours(t) : ''}${B.page(
        `<div class="pi-tuiles">${un ? B.tuile('Prochain tournoi', un.dateStart ? (B.dans(un.dateStart) > 0 ? B.dans(un.dateStart) + ' j' : 'Ce jour') : '–', un.name, true) + B.tuile('Inscrits au prochain', B.inscrits(un) + (B.max(un) ? '/' + B.max(un) : ''), B.max(un) > B.inscrits(un) ? 'Encore ' + PI.pluriel(B.max(un) - B.inscrits(un), 'place') : B.places(un)) : ''}</div>${un ? '' : t ? '' : rien()}${semaine}<div class="pi-tuiles">${B.tuile(
          'Joués cette saison',
          faits.length,
          PI.pluriel(
            faits.reduce((n, x) => n + (x.pairs || 0), 0),
            'équipe'
          )
        )}${B.tuile('Encore à venir', av.length, !av.length ? 'Rien de prévu' : vides ? `${vides} sans inscrit` : 'Tous ont des inscrits')}</div>${un || t ? B.nouveau() : ''}`
      )}`;
    }
  };
  /* une case de jour : elle ouvre le tournoi, ou la liste s'il y en a plusieurs */
  function jour(iso, l, corps, classe) {
    const auj = iso === PI.auj() ? ' data-auj' : '';
    return l.length
      ? `<button class="${classe}" type="button" data-plein${auj} data-a="${l.length > 1 ? 'tournoisDuJour' : 'ouvrirTournoi'}" data-id="${esc(l[0].id)}" data-d="${iso}" aria-label="${esc(PI.jourLong(iso) + ' : ' + l.map(t => t.name).join(', '))}">${corps}</button>`
      : `<div class="${classe}"${auj}>${corps}</div>`;
  }
  B.jour = jour;
  PI.A.tournoisDuJour = d => {
    const l = D.tournois.filter(t => t.dateStart && t.dateStart <= d.d && (t.dateEnd || t.dateStart) >= d.d);
    PI.panneau(
      PI.jourLong(d.d),
      `<div class="liste">${l.map(t => `<button class="ligne" ${B.ouvre(t)}>${PI.sigle(t)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name)}</span><span class="ligne__detail">${esc([heure(t), B.places(t)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`).join('')}</div>`,
      '',
      PI.pluriel(l.length, 'tournoi')
    );
  };
  PI.ECRANS.accueil = {
    menu: 'accueil',
    titre: () => {
      const av = M.aVenir().find(x => x.dateStart && x !== M.enCours());
      let sous = 'Aucun tournoi prévu';
      if (M.enCours()) sous = '1 tournoi en cours';
      else if (PI.affichage('accueil') === 'b') {
        const n = D.mode === 'chargement' ? 0 : aFaire().length;
        sous = n ? PI.pluriel(n, 'chose') + ' à faire' : 'Rien à régler';
      } else if (av)
        sous = B.dans(av.dateStart)
          ? `${PI.large() ? 'Prochain tournoi' : 'Tournoi'} ${B.quand(av.dateStart).toLowerCase()}`
          : 'Un tournoi aujourd’hui';
      return [(PI.large() ? PI.jourLong : PI.jourCourt)(PI.auj()), sous];
    },
    outils: () => PI.boutonAffichage('accueil'),
    corps: () => {
      const t = M.enCours();
      return ACCUEIL[PI.affichage('accueil')](
        t,
        M.aVenir()
          .filter(x => x !== t)
          .sort(parDate)
      );
    }
  };

  /* ---------- Tournois ---------- */
  const ST = (PI.S.tournois = { filtre: 'avenir' });
  const FILTRES = [
    ['avenir', 'À venir'],
    ['passes', 'Passés'],
    ['tous', 'Tous']
  ];
  const filtres = () =>
    `<div class="filtres pi-filtres" role="radiogroup" aria-label="Tournois à montrer">${FILTRES.map(([v, n]) => `<button class="filtre" type="button" role="radio" aria-checked="${ST.filtre === v}" data-a="filtreTournois" data-v="${v}">${n}</button>`).join('')}</div>`;
  /* [[clé, tournois]] dans l'ordre où les clés arrivent */
  const grouper = (l, de) => {
    const m = new Map();
    l.forEach(t => m.set(de(t), (m.get(de(t)) || []).concat(t)));
    return [...m];
  };
  const parMois = l =>
    B.page(
      grouper(l, t => (t.dateStart || '').slice(0, 7))
        .map(([m, x]) =>
          B.bloc(
            B.mois(m),
            PI.pluriel(x.length, 'tournoi'),
            x.map(t => B.ligneBarre(t, [heure(t), B.etat(t)].filter(Boolean).join(' · '), true)).join('')
          )
        )
        .join(''),
      'pi-aff--2'
    );
  const rang = k => (/^P\d/.test(k) ? +k.slice(1) : k === 'IN' ? 1e8 : k === 'AM' ? 1e9 : 1e7);
  const NOMS = { AM: 'Animations', IN: 'Tournois internes', T: 'Sans catégorie' };
  const parCategorie = l =>
    B.page(
      grouper(l, M.sigle)
        .sort((a, b) => rang(a[0]) - rang(b[0]))
        .map(([k, x]) => {
          const proche = ST.filtre === 'passes' ? null : x.find(t => t.dateStart >= PI.auj());
          return `<section class="pi-cat"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${esc(NOMS[k] || k)}</h2><span>${PI.pluriel(x.length, 'tournoi')}</span></div><div class="pi-cat__cases">${x
            .map(t => {
              const d = t.dateStart ? PI.date(t.dateStart) : null,
                n = B.inscrits(t) + (B.max(t) ? '/' + B.max(t) : '');
              return `<button class="pi-cat__case" ${B.ouvre(t)}${t === proche ? ' data-proche' : ''} aria-label="${esc([t.name, d ? PI.jourLong(t.dateStart) : 'sans date', B.places(t)].join(', '))}"><b>${d ? `${d.getDate()} ${B.COURTS[d.getMonth()]}` : 'Sans date'}</b><span>${n}</span></button>`;
            })
            .join('')}</div></section>`;
        })
        .join(''),
      'pi-aff--2'
    );
  function aRemplir(l) {
    const [un, ...reste] = l,
      vides = reste.filter(B.aRemplir),
      proches = reste.filter(t => !vides.includes(t) && t.dateStart && B.dans(t.dateStart) <= 30),
      loin = reste.filter(t => !vides.includes(t) && !proches.includes(t)),
      passes = joues();
    const lignes = (x, alerte) =>
      x
        .map(t =>
          B.ligne(t, `${B.places(t)}${alerte && t.dateStart ? ', ' + B.quand(t.dateStart).toLowerCase() : ''}`, {
            alerte
          })
        )
        .join('');
    return B.page(
      '<div class="pi-aff__col">' +
        (un
          ? `<button class="pi-fonce pi-prochain" ${B.ouvre(un)}><span class="pi-prochain__date"><b>${un.dateStart ? PI.date(un.dateStart).getDate() : '–'}</b><span>${un.dateStart ? PI.MOIS[PI.date(un.dateStart).getMonth()] : 'sans date'}</span></span><span class="ligne__textes"><span class="ligne__titre">${esc(un.name)}</span><span class="ligne__detail">${esc([un.dateStart ? B.quand(un.dateStart) : '', heure(un)].filter(Boolean).join(', '))}</span><span class="ligne__detail">${esc(B.places(un))}</span></span>${B.max(un) ? Tris.barre((100 * B.inscrits(un)) / B.max(un)) : ''}</button>`
          : '') +
        (vides.length ? B.bloc('À remplir', PI.pluriel(vides.length, 'tournoi'), lignes(vides, true), true) : '') +
        '</div><div class="pi-aff__col">' +
        (proches.length ? B.bloc('En bonne voie', PI.pluriel(proches.length, 'tournoi'), lignes(proches)) : '') +
        (loin.length ? B.bloc('Plus tard', PI.pluriel(loin.length, 'tournoi'), lignes(loin)) : '') +
        (passes.length
          ? `<div class="liste repertoire__bloc"><button class="ligne" type="button" data-a="filtreTournois" data-v="passes">${B.picto('trophee')}<span class="ligne__textes"><span class="ligne__titre">Tournois joués</span><span class="ligne__detail">${PI.pluriel(passes.length, 'tournoi')}</span></span>${P('droite', 'ligne__chevron')}</button></div>`
          : '') +
        '</div>',
      'pi-aff--2'
    );
  }
  PI.ECRANS.tournois = {
    menu: 'tournois',
    titre: () => {
      const a = M.aVenir().filter(t => t !== M.enCours()).length,
        j = joues().length;
      return [
        'Tournois',
        D.tournois.length ? `${a} à venir${PI.large() ? ', ' + PI.pluriel(j, 'joué') : ''}` : 'Aucun tournoi'
      ];
    },
    info: () => (M.enCours() ? '1 en cours' : M.aVenir().length ? `${M.aVenir().length} à venir` : ''),
    outils: () =>
      PI.boutonAffichage('tournois') +
      (PI.large()
        ? `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
        : `<button class="bouton-picto" type="button" data-a="nouveauTournoi" aria-label="Nouveau tournoi">${P('plus')}</button>`),
    corps: () => {
      const t = M.enCours(),
        aff = PI.affichage('tournois'),
        l = {
          avenir: () =>
            M.aVenir()
              .filter(x => x !== t)
              .sort(parDate),
          passes: () =>
            M.passes()
              .filter(x => x !== t)
              .sort((a, b) => (b.dateStart || '').localeCompare(a.dateStart || '')),
          tous: () => D.tournois.slice().sort((a, b) => (b.dateStart || '').localeCompare(a.dateStart || ''))
        }[ST.filtre]();
      if (!D.tournois.length)
        return PI.etat(
          'trophee',
          'Aucun tournoi',
          D.compte
            ? `Le compte ${D.compte} n’a pas encore de tournoi. Si tu en attends, vérifie que c’est le bon compte dans Réglages.`
            : 'Crée ton premier tournoi.',
          `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
        );
      const seul = aff === 'c' && ST.filtre === 'avenir';
      return `${t ? `<div class="pi-tournoi-ouvert">${B.page(B.bloc('En cours', `${t.done || 0} matchs sur ${t.matches || 0}`, B.ligne(t, B.places(t))))}</div>` : ''}${seul ? '' : filtres()}${
        seul
          ? l.length || joues().length
            ? aRemplir(l)
            : PI.etat('trophee', 'Aucun tournoi à venir', '')
          : l.length
            ? (aff === 'b' ? parCategorie : parMois)(l)
            : PI.etat('trophee', 'Aucun tournoi ici', '')
      }`;
    }
  };
  PI.A.filtreTournois = d => {
    ST.filtre = d.v;
    PI.redessiner();
  };
})();
