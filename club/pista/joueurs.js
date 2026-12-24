/* Nouvelle /Pista — pista/joueurs.js : la section Joueurs (23/12/2026, maquettes Figma validées).
   Tous les joueurs de mes tournois, pas seulement ceux du tournoi ouvert. Sur grand écran, la liste à gauche et la
   fiche à droite, ou un grand tableau ; au téléphone, la liste puis la fiche.
   GET /api/joueurs → { auj, joueurs, ts } ; les chiffres se calculent ici avec Palmares (pista/palmares.js), donc un
   filtre répond tout de suite. POST /api/joueurs { action: 'modifier' } : note, fiche corrigée, fiches réunies.
   Le classement du mois est dans pista/classements.js. */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    C = window.Palmares,
    G = window.GRAPHES;
  const S = (PI.S.joueurs = {
    d: null,
    lu: 0,
    erreur: '',
    q: '',
    tri: 'nom',
    sens: 0, // 1 : dans l'ordre naturel du tri ; -1 : à l'envers
    vue: 'fiches',
    k: '', // le joueur ouvert
    contre: '', // celui à qui on le compare
    onglet: 'resume',
    palmares: 'titres',
    sport: 0,
    type: '',
    quels: '',
    max: 120, // lignes affichées : la suite à la demande
    f: { periode: 'tout', club: '', type: '', min: 0, titre: false, relie: false }
  });
  const ZERO = () => ({ periode: 'tout', club: '', type: '', min: 0, titre: false, relie: false });
  const rangTennis = r => window.Int.rang(r);
  const cote = matchMedia('(min-width: 1100px)');
  const nb = n => G.nb(n).replace(/\u202f/g, '\u00a0');
  const MOIS_COURTS = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.'
  ];
  const moisCourt = m => MOIS_COURTS[+m.slice(5, 7) - 1];
  const moisLong = m => `${PI.MOIS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
  const dateLongue = s => `${+s.slice(8)} ${PI.MOIS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
  const dateCourte = s => (s ? `${+s.slice(8)} ${MOIS_COURTS[+s.slice(5, 7) - 1]}` : '');
  /* « 1245 » → « 1 245 » ; un classement tennis reste tel quel */
  const rang = r => (/^\d+$/.test(r) ? nb(+r) : r || '');
  const nom = x => PI.nomComplet(x);
  const famille = x => PI.nomJoueur(x);

  /* ---------- lire ---------- */
  let enRoute = null;
  PI.lireJoueurs = force => {
    if (D.mode === 'demo') return (S.d || (S.d = PI.DEMO.joueurs()), Promise.resolve());
    if (D.mode !== 'live' || enRoute || (!force && Date.now() - S.lu < 60000)) return enRoute || Promise.resolve();
    S.lu = Date.now();
    if (!S.d)
      window.Appareil.memoire
        .lire('pista-joueurs')
        .then(g => {
          if (!g || S.d) return;
          S.d = g;
          PI.redessiner();
        })
        .catch(() => {});
    enRoute = PI.appel('/api/joueurs')
      .then(
        d => {
          S.d = d;
          S.erreur = '';
          window.Appareil.memoire.ecrire('pista-joueurs', d);
        },
        e => (S.erreur = e.message)
      )
      .then(() => {
        enRoute = null;
        PI.redessiner();
      });
    return enRoute;
  };
  PI.A.relireJoueurs = () => {
    S.erreur = '';
    PI.lireJoueurs(true);
    PI.redessiner();
  };
  const joueurDe = k => S.d.joueurs.findIndex(x => x.k === k);
  const envoyer = async corps => {
    if (D.mode === 'demo') throw new Error('Connecte-toi pour enregistrer.');
    const r = await PI.appel('/api/joueurs', 'POST', corps);
    await PI.lireJoueurs(true);
    return r;
  };
  PI.envoyerJoueurs = envoyer;
  const bien = (titre, detail) => window.Socle.message({ etat: 'reussi', titre, detail });
  const rate = e => PI.rate(e);

  /* ---------- la liste triée et filtrée (gardée tant que rien ne change) ---------- */
  let cache = { cle: '', d: null, l: [] };
  function liste(f = S.f) {
    const cle = JSON.stringify([f, S.tri, S.sens, PI.plat(S.q)]);
    if (cache.d === S.d && cache.cle === cle) return cache.l;
    const q = PI.plat(S.q),
      js = S.d.joueurs,
      libre = f.periode === 'tout' && !f.club && !f.type;
    const l = C.lignes(S.d, f)
      .filter(x => {
        const j = js[x.i];
        return (
          (x.t || (libre && j.ins)) &&
          x.t >= f.min &&
          (!f.titre || x.titres) &&
          (!f.relie || j.u) &&
          (!q ||
            PI.plat(nom(j)).includes(q) ||
            PI.plat(`${j.last} ${j.first}`).includes(q) ||
            (j.lic && PI.plat(j.lic).includes(q)))
        );
      })
      .sort((a, b) =>
        S.tri === 'nom'
          ? famille(js[a.i]).localeCompare(famille(js[b.i]))
          : S.tri === 'der'
            ? (b.der > a.der) - (b.der < a.der)
            : S.tri === 'r'
              ? (b.m ? b.v / b.m : -1) - (a.m ? a.v / a.m : -1)
              : b[S.tri] - a[S.tri] || b.v - a.v || famille(js[a.i]).localeCompare(famille(js[b.i]))
      );
    if (S.sens < 0) l.reverse();
    cache = { cle, d: S.d, l };
    return l;
  }
  const filtres = f =>
    ['club', 'type', 'titre', 'relie', 'min'].filter(k => f[k]).length + (f.periode === 'tout' ? 0 : 1);
  const PLUS = ['Plus d’abord', 'Moins d’abord'];
  const TRIS = [
    ['nom', 'Nom', 'document', 'Par lettre, avec l’alphabet', ['A à Z', 'Z à A']],
    ['v', 'Victoires', 'trophee', 'Avec les cinq derniers matchs', PLUS],
    ['m', 'Matchs', 'balle', 'Joués, gagnés, perdus', PLUS],
    ['t', 'Tournois', 'tableau', 'Habitués, réguliers, de passage', PLUS],
    ['pts', 'Points', 'statistiques', 'Podium et classement', PLUS]
  ];
  const puce = (a, v, n, actif) =>
    `<button class="filtre" type="button" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!actif}">${esc(n)}</button>`;
  const segments = (nomSeg, label, l, v) =>
    `<div class="segments pi-j-segments" role="radiogroup" aria-label="${label}" data-seg-joueurs="${nomSeg}">${l.map(([k, n]) => `<button class="segment" type="button" role="radio" aria-checked="${k === v}" data-valeur="${k}">${n}</button>`).join('')}</div>`;
  const champRecherche = () =>
    `<label class="recherche"><span class="lecteur">Rechercher un joueur</span>${P('recherche')}<input type="search" placeholder="Rechercher un joueur" value="${esc(S.q)}" data-recherche-joueurs autocomplete="off"></label>`;
  const suite = l =>
    l.length > S.max
      ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="suiteJoueurs">Voir les ${l.length - S.max} suivants</button>`
      : '';
  const personne = () =>
    PI.etat(
      'recherche',
      'Personne ici',
      S.q ? 'Aucun joueur à ce nom.' : 'Aucun joueur avec ces filtres.',
      filtres(S.f)
        ? `<button class="bouton" type="button" data-a="viderFiltresJoueurs">Enlever les filtres</button>`
        : ''
    );

  /* ---------- une présentation par façon de trier (maquettes Figma 111:2) ---------- */
  const T = window.Tris;
  function presenter(tri, l) {
    const js = S.d.joueurs,
      F = tri === 'v' || tri === 't' ? C.forme(S.d, S.f) : null;
    // un classement périmé ne compte que pour qui joue bientôt
    const alerte = (x, j) => (j.ins && !PI.classementAJour(j) ? 'Inscrit, classement à mettre à jour' : '');
    const ligne = (x, { avant, sous = '', detail = '', fin = '' }) => {
      const j = js[x.i];
      return `<a class="ligne" href="#/joueur/${encodeURIComponent(j.k)}"${cote.matches && j.k === S.k ? ' aria-selected="true"' : ''}>${avant || PI.avatar(nom(j))}<span class="ligne__textes"><span class="ligne__titre">${esc(nom(j))}</span>${sous}${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}${
        alerte(x, j) ? `<span class="ligne__detail repertoire__alerte">${alerte(x, j)}</span>` : ''
      }</span>${fin}</a>`;
    };
    const fin = (v, d) => `<span class="tri-fin"><b>${nb(v)}</b>${d ? `<span>${d}</span>` : ''}</span>`;
    const VUES = {
      nom: () =>
        window.Repertoire.html(
          l.map(x => {
            const j = js[x.i];
            return {
              nom: famille(j),
              html: ligne(x, {
                detail: x.t || alerte(x, j) ? '' : 'Inscrit bientôt',
                fin:
                  j.pad || j.ten
                    ? `<span class="repertoire__fin"><span class="lecteur">Classement </span>${esc(rang(j.pad) || j.ten)}</span>`
                    : ''
              })
            };
          })
        ),
      v: () =>
        T.page(
          T.bloc({
            lignes: l
              .map(x =>
                ligne(x, {
                  sous: F[x.i].v.length
                    ? `<span class="pi-j-forme pi-j-forme--mini" role="img" aria-label="Derniers matchs : ${F[x.i].v.map(v => (v ? 'victoire' : 'défaite')).join(', ')}">${F[x.i].v.map(v => `<span class="pi-j-vd" data-v="${v ? 1 : 0}">${v ? 'V' : 'D'}</span>`).join('')}</span>`
                    : '',
                  detail: x.m ? '' : 'Pas encore de match',
                  fin: fin(x.v, x.m ? pct(x.v, x.m) : '')
                })
              )
              .join('')
          })
        ),
      m: () => {
        const max = Math.max(1, ...l.map(x => x.m));
        return T.page(
          T.bloc({
            lignes: l
              .map(x =>
                ligne(x, {
                  sous: T.barre((100 * x.v) / max, (100 * (x.m - x.v)) / max),
                  detail: x.m
                    ? `${PI.pluriel(x.v, 'gagné')}, ${PI.pluriel(x.m - x.v, 'perdu')}`
                    : 'Pas encore de match',
                  fin: fin(x.m)
                })
              )
              .join('')
          })
        );
      },
      t: () => {
        const FAMILLES = [
            ['Les habitués', '10 tournois et plus', n => n >= 10],
            ['Réguliers', 'De 3 à 9', n => n >= 3 && n < 10],
            ['De passage', '1 ou 2', n => n > 0 && n < 3],
            ['Inscrits bientôt', 'Pas encore joué', n => !n]
          ],
          quand = d =>
            d === S.d.auj
              ? 'aujourd’hui'
              : dateCourte(d) + (d.slice(0, 4) === S.d.auj.slice(0, 4) ? '' : ' ' + d.slice(0, 4));
        return T.page(
          (S.sens < 0 ? FAMILLES.slice().reverse() : FAMILLES)
            .map(([titreBloc, detail, dedans]) => {
              const m = l.filter(x => dedans(x.t));
              return m.length
                ? T.bloc({
                    titre: titreBloc,
                    detail,
                    lignes: m
                      .map(x => {
                        const d = F[x.i].der;
                        return ligne(x, {
                          detail: d ? `Dernier : ${C.typeDe(d)}, ${quand(d.d)}` : '',
                          fin: x.t ? fin(x.t) : ''
                        });
                      })
                      .join('')
                  })
                : '';
            })
            .join('')
        );
      },
      pts: () => {
        const place = T.rangs(l.map(x => x.pts)),
          haut = S.sens >= 0 && !S.q && l.length > 3 && l[2].pts > 0 ? l.slice(0, 3) : [];
        return T.page(
          (haut.length
            ? T.podium(
                haut.map(x => {
                  const j = js[x.i];
                  return {
                    href: '#/joueur/' + encodeURIComponent(j.k),
                    avatar: PI.avatar(nom(j)),
                    nom: esc(j.first || famille(j)),
                    valeur: `${nb(x.pts)} pts`,
                    label: esc(`${nom(j)}, ${nb(x.pts)} points`)
                  };
                })
              )
            : '') +
            T.bloc({
              lignes: l
                .slice(haut.length)
                .map(x =>
                  ligne(x, {
                    avant: `<span class="tri-rang">${place(x.pts)}</span>${PI.avatar(nom(js[x.i]))}`,
                    fin: `<span class="tri-fin tri-fin--texte">${nb(x.pts)} pts</span>`
                  })
                )
                .join('')
            })
        );
      }
    };
    return VUES[tri]();
  }

  function colonneListe(l) {
    const [tri, nomTri, , , sens] = TRIS.find(x => x[0] === S.tri) || TRIS[0],
      parNom = tri === 'nom',
      n = filtres(S.f);
    return `<div class="pi-j-liste"><div class="pi-j-chercher">${champRecherche()}${T.bouton({
      nom: nomTri,
      label: `Trier : ${nomTri.toLowerCase()}, ${sens[S.sens < 0 ? 1 : 0].toLowerCase()}${n ? `, ${PI.pluriel(n, 'filtre')}` : ''}`,
      attrs: 'data-a="trier"',
      nombre: n
    })}</div>${
      l.length
        ? `<div class="pi-j-lignes">${presenter(tri, parNom ? l : l.slice(0, S.max))}</div>${parNom ? '' : suite(l)}`
        : personne()
    }</div>`;
  }

  /* ---------- la fiche ---------- */
  const ONGLETS = [
    ['resume', 'Résumé'],
    ['tournois', 'Tournois'],
    ['matchs', 'Matchs'],
    ['palmares', 'Palmarès'],
    ['classement', 'Classement'],
    ['equipiers', 'Équipiers'],
    ['fiche', 'Fiche']
  ];
  const classement = x => (x.pad ? 'Classement ' + rang(x.pad) : x.ten ? 'Tennis ' + x.ten : 'Sans classement');
  const chiffre = (n, v, detail, fort) =>
    `<div class="pi-j-case"${fort ? ' data-fort' : ''}><span>${esc(n)}</span><b>${esc(v)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</div>`;
  const info = (picto, n, v) => `<div class="pi-j-info">${P(picto)}<span>${esc(n)}</span><b>${esc(v)}</b></div>`;
  const titre = (t, detail) =>
    `<div class="pi-j-titre"><h3 class="t-carte">${esc(t)}</h3>${detail ? `<span>${esc(detail)}</span>` : ''}</div>`;
  const vide = t => `<p class="t-petit t-second">${esc(t)}</p>`;
  const pct = (v, m) => (m ? Math.round((100 * v) / m) + ' %' : '–');
  const noms = l => l.map(i => famille(S.d.joueurs[i])).join(' – ');
  const avecQui = l => (l.length ? ' · avec ' + l.map(i => nom(S.d.joueurs[i])).join(', ') : '');
  const badge = v =>
    `<span class="pi-j-vd" data-v="${v ? 1 : 0}" role="img" aria-label="${v ? 'Victoire' : 'Défaite'}">${v ? 'V' : 'D'}</span>`;
  const etiquette = (genre, picto, t) =>
    `<span class="etiquette etiquette--${genre}">${P(picto, 'picto--mini')}${esc(t)}</span>`;
  const resultat = x => {
    if (!x.p) return '';
    const t = C.place(x.p, x.t);
    return x.p.p === 1
      ? etiquette('reussi', 'trophee', t)
      : `<span class="etiquette etiquette--${x.p.lo <= 4 && x.t.k !== 'a' ? 'info' : 'neutre'}">${esc(t)}</span>`;
  };
  const ligneTournoi = (x, avecAnnee) =>
    `<button class="pi-j-tournoi" type="button" data-a="ouvrirTournoi" data-id="${esc(x.t.id)}"><span class="pi-j-jour"><b>${+x.t.d.slice(8)}</b><span>${moisCourt(x.t.d)}</span></span><span class="ligne__textes"><span class="ligne__titre">${esc(x.t.n)}</span><span class="ligne__detail">${esc(
      [
        avecAnnee ? x.t.d.slice(0, 4) : '',
        x.t.k === 'a' ? `Animation · ${PI.pluriel(x.t.np, 'joueur')}` : x.t.club,
        x.avec.length ? 'avec ' + x.avec.map(i => nom(S.d.joueurs[i])).join(', ') : ''
      ]
        .filter(Boolean)
        .join(' · ')
    )}</span></span><span class="pi-j-resultat">${resultat(x)}${x.p && x.p.pts ? `<span>${nb(x.p.pts)} pts</span>` : ''}</span>${P('droite', 'ligne__chevron')}</button>`;

  /* la fiche se calcule une fois par joueur et par filtre */
  let cacheF = { cle: '', d: null };
  function dossier(i) {
    const cle = i + JSON.stringify([S.f.periode, S.f.club, S.f.type]);
    if (cacheF.d === S.d && cacheF.cle === cle) return cacheF.v;
    cacheF = { cle, d: S.d, v: C.parcours(S.d, i, S.f, rangTennis) };
    return cacheF.v;
  }

  const VUES = {
    resume(x, i, o) {
      const { tournois, matchs } = o,
        v = matchs.filter(m => m.v).length,
        sai = C.saisonDe(S.d.auj),
        ici = tournois.filter(t => C.saisonDe(t.t.d) === sai).length,
        pts = tournois.reduce((n, t) => n + (t.p ? t.p.pts : 0), 0),
        mieux = Math.max(0, ...tournois.map(t => (t.p ? t.p.pts : 0))),
        c = compteTitres(tournois),
        eq = C.relations(
          matchs.filter(m => m.t.k !== 'a'),
          true
        )[0],
        clubs = {};
      tournois.forEach(t => t.t.club && (clubs[t.t.club] = (clubs[t.t.club] || 0) + 1));
      const club = Object.entries(clubs).sort((a, b) => b[1] - a[1])[0],
        dix = matchs.slice(0, 10);
      if (!tournois.length)
        return vide(
          x.ins ? `Inscrit : ${x.ins}. Ses chiffres arrivent avec son premier match.` : 'Rien sur cette période.'
        );
      return `<div class="pi-j-cases">${chiffre('Tournois', nb(tournois.length), `${ici} cette saison`)}${chiffre('Matchs', nb(matchs.length), tournois.length ? `${nb(matchs.length / tournois.length)} par tournoi` : '')}${chiffre('Victoires', nb(v), matchs.length ? `${pct(v, matchs.length)} des matchs` : '')}${chiffre('Points', nb(pts), mieux ? `Meilleur : ${mieux}` : '')}</div>${titre('Palmarès')}<div class="pi-j-trois">${[
        ['trophee', c.titres, 'Titres', 'Titre'],
        ['etoile', c.finales, 'Finales perdues', 'Finale perdue'],
        ['statistiques', c.demis, 'Demi-finales', 'Demi-finale']
      ]
        .map(
          ([p, l, n, un], q) =>
            `<div class="pi-j-medaille"${!q && l.length ? ' data-fort' : ''}>${P(p)}<b>${l.length}</b><span>${l.length > 1 ? n : un}</span></div>`
        )
        .join('')}</div>${
        dix.length
          ? `${titre('Forme', `${PI.pluriel(dix.filter(m => m.v).length, 'victoire')} sur les ${dix.length} derniers matchs`)}<div class="pi-j-forme">${dix.map(m => badge(m.v)).join('')}</div>`
          : ''
      }<div class="pi-j-infos">${info('agenda', 'Première participation', dateLongue(tournois[tournois.length - 1].t.d))}${info('horloge', 'Dernier tournoi', dateLongue(tournois[0].t.d))}${eq ? info('groupe', 'Équipier le plus fréquent', `${nom(S.d.joueurs[eq.i])} · ${PI.pluriel(eq.t, 'tournoi')}`) : ''}${club ? info('lieu', 'Club le plus fréquent', `${club[0]} · ${club[1]}`) : ''}</div>`;
    },
    tournois(x, i, o) {
      const types = [...new Set(o.tournois.map(t => C.typeDe(t.t)))],
        l = o.tournois.filter(t => !S.type || C.typeDe(t.t) === S.type);
      if (!o.tournois.length) return vide(x.ins ? `Inscrit : ${x.ins}.` : 'Aucun tournoi sur cette période.');
      const par = new Map();
      l.forEach(t => {
        const s = C.saisonDe(t.t.d);
        par.set(s, (par.get(s) || []).concat(t));
      });
      return `${types.length > 1 ? `<div class="filtres">${puce('typeJoueur', '', 'Tous', !S.type)}${types.map(t => puce('typeJoueur', t, t === 'Animation' ? 'Animations' : t === 'Interne' ? 'Internes' : t, S.type === t)).join('')}</div>` : ''}${[
        ...par
      ]
        .map(([s, q]) => {
          const pts = q.reduce((n, t) => n + (t.p ? t.p.pts : 0), 0);
          return `${titre('Saison ' + G.saison(s).nom, `${PI.pluriel(q.length, 'tournoi')}${pts ? ` · ${nb(pts)} points` : ''}`)}<div class="pi-j-pile">${q.map(t => ligneTournoi(t)).join('')}</div>`;
        })
        .join('')}`;
    },
    matchs(x, i, o) {
      const v = o.matchs.filter(m => m.v).length,
        fin = o.matchs.filter(m => m.finale).length;
      if (!o.matchs.length) return vide('Aucun match joué sur cette période.');
      const l = o.matchs.filter(m =>
          S.quels === 'v' ? m.v : S.quels === 'd' ? !m.v : S.quels === 'f' ? m.finale : true
        ),
        par = new Map();
      l.forEach(m => par.set(m.t, (par.get(m.t) || []).concat(m)));
      return `<div class="filtres">${puce('quelsMatchs', '', `Tous · ${o.matchs.length}`, !S.quels)}${puce('quelsMatchs', 'v', `Victoires · ${v}`, S.quels === 'v')}${puce('quelsMatchs', 'd', `Défaites · ${o.matchs.length - v}`, S.quels === 'd')}${fin ? puce('quelsMatchs', 'f', `Finales · ${fin}`, S.quels === 'f') : ''}</div>${
        l.length
          ? [...par]
              .map(
                ([t, q]) =>
                  `${titre(t.n, [dateLongue(t.d), C.place(q[0].p, t)].filter(Boolean).join(' · '))}<div class="pi-j-pile">${q
                    .map(
                      m =>
                        `<div class="pi-j-match" data-v="${m.v ? 1 : 0}">${badge(m.v)}<span class="ligne__textes"><span class="ligne__titre">Contre ${esc(noms(m.contre.map(c => c.i)))}</span><span class="ligne__detail">${esc(m.tour + avecQui(m.avec))}</span></span><b class="pi-j-score">${esc(m.s)}</b></div>`
                    )
                    .join('')}</div>`
              )
              .join('')
          : vide('Aucun match de ce genre.')
      }`;
    },
    palmares(x, i, o) {
      const choix = segments(
        'palmares',
        'Palmarès',
        [
          ['titres', 'Titres'],
          ['matchs', 'Matchs']
        ],
        S.palmares
      );
      return choix + (S.palmares === 'matchs' ? palmaresMatchs(o) : palmaresTitres(o));
    },
    classement: (x, i) => PI.vueClassement(x, i),
    equipiers(x, i, o) {
      const l = o.matchs.filter(m => m.t.k !== 'a'),
        bloc = (q, contre) =>
          `<div class="pi-j-pile">${q
            .slice(0, 12)
            .map(r => {
              const j = S.d.joueurs[r.i],
                p = Math.round((100 * r.v) / r.m);
              return `<a class="pi-j-relation" href="#/joueur/${encodeURIComponent(j.k)}">${PI.avatar(nom(j))}<span class="pi-j-relation__corps"><span class="pi-j-relation__tete"><b>${esc(nom(j))}</b><span>${contre ? `${PI.pluriel(r.m, 'match', 'matchs')} · ${PI.pluriel(r.v, 'victoire')}` : `${PI.pluriel(r.t, 'tournoi')} · ${PI.pluriel(r.v, 'victoire')} sur ${r.m}`}</span></span><span class="progression__piste"${p < 50 ? ' data-faible' : ''}><span style="--v:${p}%"></span></span></span><b class="pi-j-score">${p} %</b></a>`;
            })
            .join('')}</div>`;
      if (!l.length) return vide('Ses équipiers et ses adversaires arrivent avec ses matchs.');
      const eq = C.relations(l, true);
      return `${eq.length ? titre('Ses équipiers', 'Victoires ensemble') + bloc(eq) : ''}${titre('Ses adversaires', 'Victoires contre eux')}${bloc(C.relations(l, false), true)}`;
    },
    fiche(x) {
      return `${titre('Coordonnées')}<div class="pi-j-infos">${info('message', 'Téléphone', x.tel || 'Pas noté')}${info('envoyer', 'E-mail', x.mail || 'Pas noté')}${info('club', 'Club', x.club || 'Pas noté')}</div>${titre('Licence et classement')}<div class="pi-j-infos">${info('document', 'Licence', x.lic || 'Pas notée')}${info('statistiques', 'Classement padel', x.pad ? rang(x.pad) : 'Pas noté')}${info('balle', 'Classement tennis', x.ten || 'Pas noté')}${info('coeur', 'Compte /Buvette', x.u ? 'Relié' : 'Pas relié')}</div>${titre('Mes notes', 'Visibles par toi seul')}<button class="pi-j-note" type="button" data-a="noterJoueur">${x.note ? esc(x.note) : '<span class="t-second">Écrire une note</span>'}</button><div class="pi-j-boutons"><button class="bouton bouton--surface" type="button" data-a="corrigerJoueur">${P('crayon')}Modifier la fiche</button><button class="bouton bouton--surface" type="button" data-a="reunirJoueur">${P('groupe')}Réunir deux fiches</button>${x.reunis ? `<button class="bouton bouton--discret" type="button" data-a="separerJoueur">Séparer les ${x.reunis.length + 1} fiches réunies</button>` : ''}</div>`;
    }
  };
  const compteTitres = tournois => {
    const l = tournois.filter(t => t.p && t.t.k !== 'a');
    return {
      titres: l.filter(t => t.p.p === 1),
      finales: l.filter(t => t.p.p === 2),
      demis: l.filter(t => t.p.p > 2 && t.p.lo <= 4)
    };
  };
  function palmaresTitres(o) {
    const c = compteTitres(o.tournois),
      cats = l => [...new Set(l.map(t => C.typeDe(t.t)))].slice(0, 3).join(', '),
      meilleurs = new Map();
    o.tournois.forEach(t => {
      const k = C.typeDe(t.t),
        a = meilleurs.get(k);
      if (t.p && (!a || t.p.p < a.p.p)) meilleurs.set(k, t);
    });
    const blocs = [
      ['Titres', c.titres],
      ['Finales perdues', c.finales],
      ['Demi-finales', c.demis]
    ].filter(b => b[1].length);
    return `<div class="pi-j-trois pi-j-trois--haut">${[
      ['trophee', 'Titres', c.titres],
      ['etoile', 'Finales perdues', c.finales],
      ['etoile', 'Demi-finales', c.demis]
    ]
      .map(
        ([p, n, l], q) =>
          `<div class="pi-j-medaille pi-j-medaille--haute"${!q && l.length ? ' data-fort' : ''}>${P(p)}<b>${l.length}</b><span>${n}</span><small>${esc(cats(l))}</small></div>`
      )
      .join('')}</div>${
      blocs.length
        ? blocs
            .map(([n, l]) => `${titre(n)}<div class="pi-j-pile">${l.map(t => ligneTournoi(t, true)).join('')}</div>`)
            .join('')
        : vide('Pas encore de demi-finale : ses meilleurs résultats sont dessous.')
    }${
      meilleurs.size
        ? `${titre('Meilleur résultat par catégorie')}<div class="pi-j-infos">${[...meilleurs].map(([k, t]) => info('trophee', k, `${C.place(t.p, t.t)} · ${moisLong(t.t.d)}`)).join('')}</div>`
        : ''
    }`;
  }
  function palmaresMatchs(o) {
    const l = o.matchs.filter(m => m.t.k !== 'a'),
      v = l.filter(m => m.v),
      pf = l.filter(m => m.perf > 0),
      cp = l.filter(m => m.perf < 0),
      montre = { v, d: l.filter(m => !m.v), p: pf, c: cp }[S.quels] || l;
    if (!l.length) return vide('Aucun match joué sur cette période.');
    return `<div class="pi-j-cases">${chiffre('Victoires', v.length)}${chiffre('Défaites', l.length - v.length)}${chiffre('Perfs', pf.length, '', pf.length)}${chiffre('Contre-perfs', cp.length)}</div><div class="filtres">${puce('quelsMatchs', '', `Tous · ${l.length}`, montre === l)}${puce('quelsMatchs', 'v', 'Victoires', S.quels === 'v')}${puce('quelsMatchs', 'd', 'Défaites', S.quels === 'd')}${puce('quelsMatchs', 'p', `Perfs · ${pf.length}`, S.quels === 'p')}${puce('quelsMatchs', 'c', `Contre-perfs · ${cp.length}`, S.quels === 'c')}</div>${
      montre.length
        ? `<div class="pi-j-pile">${montre.slice(0, S.max).map(rencontre).join('')}</div>${suite(montre)}`
        : vide('Aucun match de ce genre.')
    }<p class="t-petit t-second">Perf : victoire contre une paire mieux classée ce jour-là, les deux classements additionnés.</p>`;
  }
  const rencontre = m =>
    `<div class="pi-j-match pi-j-match--long" data-v="${m.v ? 1 : 0}">${badge(m.v)}<span class="ligne__textes"><span class="ligne__titre">Contre ${esc(noms(m.contre.map(c => c.i)))}</span><span class="ligne__detail">${esc(`${m.tour} · ${m.t.n} · ${dateCourte(m.t.d)}${avecQui(m.avec)}`)}</span></span><span class="pi-j-match__fin">${m.perf ? (m.perf > 0 ? etiquette('reussi', 'cocher', 'Perf') : etiquette('attention', 'attention', 'Contre-perf')) : ''}<b class="pi-j-score">${esc(m.s)}</b></span><div class="pi-j-rangs"><span class="pi-j-rangs__tete">Classements</span><span class="pi-j-rangs__tete">Au match</span><span class="pi-j-rangs__tete">Actuel</span>${m.contre
      .map(c => {
        const j = S.d.joueurs[c.i],
          t = m.t.sp === 'Tennis';
        return `<span>${esc(nom(j))}</span><span class="t-second">${esc(rang(c.r) || '–')}</span><b>${esc(t ? j.ten || '–' : rang(j.pad) || '–')}</b>`;
      })
      .join('')}</div></div>`;

  function fiche(x, i) {
    if (S.contre) return comparer(x, i);
    const o = dossier(i),
      grand = cote.matches;
    return `<div class="pi-j-fiche"><div class="pi-j-tete">${PI.avatar(nom(x), 'avatar--72')}<div class="pi-j-tete__textes">${grand ? `<h2 class="t-ecran">${esc(nom(x))}</h2>` : ''}<span class="t-petit-fort">${esc([classement(x), x.club].filter(Boolean).join(' · '))}</span></div><div class="pi-j-tete__boutons"><button class="bouton-picto" type="button" data-a="comparerJoueur" aria-label="Comparer avec un autre joueur" title="Comparer">${P('echange')}</button><button class="bouton bouton--surface" type="button" data-a="contacterJoueur">${P('message')}Contacter</button><button class="bouton bouton--principal" type="button" data-a="inscrireJoueur">${P('plus')}Inscrire</button></div></div><div class="dossier"><div class="dossier__onglets" role="tablist" aria-label="Fiche du joueur">${ONGLETS.map(([k, n]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${S.onglet === k}" data-a="ongletJoueur" data-v="${k}">${n}</button>`).join('')}</div><div class="dossier__panneau pi-j-panneau" role="tabpanel">${filtres(S.f) && !['fiche', 'classement'].includes(S.onglet) && (S.f.periode !== 'tout' || S.f.club || S.f.type) ? `<p class="t-petit t-second">Chiffres filtrés : ${esc(ditFiltre(S.f))}</p>` : ''}${VUES[S.onglet](x, i, o)}</div></div></div>`;
  }
  const ditFiltre = f =>
    [f.periode === 'saison' ? 'cette saison' : f.periode === 'an' ? 'douze derniers mois' : '', f.club, f.type]
      .filter(Boolean)
      .join(', ');

  /* ---------- comparer deux joueurs ---------- */
  function comparer(x, i) {
    const j2 = joueurDe(S.contre),
      y = S.d.joueurs[j2];
    if (!y) {
      S.contre = '';
      return fiche(x, i);
    }
    const l = C.lignes(S.d, S.f),
      a = l[i],
      b = l[j2],
      face = C.parcours(S.d, i, S.f).matchs.filter(m => m.contre.some(c => c.i === j2)),
      v = face.filter(m => m.v).length,
      // un classement padel plus petit est meilleur
      rg = (nom, u, w, inverse) => {
        const q = [u, w].map(z => (z === '' ? null : +z)),
          m = q[0] === null || q[1] === null || q[0] === q[1] ? 0 : q[0] > q[1] !== !!inverse ? 1 : 2;
        return `<b class="pi-j-score"${m === 2 ? ' data-moins' : ''}>${esc(u === '' ? '–' : nom === 'Réussite' ? u + ' %' : nb(+u))}</b><span>${nom}</span><b class="pi-j-score"${m === 1 ? ' data-moins' : ''}>${esc(w === '' ? '–' : nom === 'Réussite' ? w + ' %' : nb(+w))}</b>`;
      },
      p = z => (z.m ? Math.round((100 * z.v) / z.m) : '');
    return `<div class="pi-j-fiche"><div class="pi-j-comparer"><h2 class="t-ecran">Comparer</h2><button class="bouton bouton--surface" type="button" data-a="comparerJoueur">${P('echange')}Changer de joueur</button><button class="bouton-picto" type="button" data-a="finirComparer" aria-label="Fermer la comparaison">${P('fermer')}</button></div><section class="carte pi-j-duel"><div class="pi-j-duel__noms">${[x, y].map(z => `<div>${PI.avatar(nom(z), 'avatar--72')}<b>${esc(nom(z))}</b></div>`).join('')}</div><div class="pi-j-duel__lignes">${rg('Tournois', a.t, b.t)}${rg('Victoires', a.v, b.v)}${rg('Réussite', p(a), p(b))}${rg('Titres', a.titres, b.titres)}${rg('Points', a.pts, b.pts)}${rg('Classement', C.nombre(x.pad) || '', C.nombre(y.pad) || '', true)}</div>${titre('Face à face', face.length ? `${PI.pluriel(face.length, 'match', 'matchs')} · ${PI.pluriel(v, 'victoire')} pour ${x.first || famille(x)}, ${face.length - v} pour ${y.first || famille(y)}` : 'Ils ne se sont pas encore rencontrés')}</section></div>`;
  }

  /* ---------- le tableau ---------- */
  const COLONNES = [
    ['nom', 'Joueur'],
    ['t', 'Tournois'],
    ['m', 'Matchs'],
    ['v', 'Victoires'],
    ['r', 'Réussite'],
    ['pts', 'Points'],
    ['titres', 'Titres'],
    ['der', 'Dernier']
  ];
  const cases = x => [nb(x.t), nb(x.m), nb(x.v), pct(x.v, x.m), nb(x.pts), nb(x.titres), dateCourte(x.der) || '–'];
  function tableau(l) {
    const f = S.f;
    return `<div class="pi-j-outils">${champRecherche()}<div class="filtres">${puce('filtrerJoueurs', '', f.periode === 'saison' ? 'Saison ' + G.saison(C.saisonDe(S.d.auj)).nom : f.periode === 'an' ? 'Douze derniers mois' : 'Depuis le début')}${puce('filtrerJoueurs', '', f.club || 'Tous les clubs')}${puce('filtrerJoueurs', '', f.type || 'Tous les types')}</div><button class="bouton bouton--surface" type="button" data-a="filtrerJoueurs">${P('filtre')}Filtres</button><button class="bouton bouton--surface" type="button" data-a="exporterJoueurs">${P('telecharger')}Exporter</button></div>${
      l.length
        ? `<div class="pi-j-table"><table><thead><tr>${COLONNES.map(([k, n]) => `<th scope="col"${S.tri === k ? ` aria-sort="${(k === 'nom') === S.sens >= 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-a="trierJoueurs" data-v="${k}">${n}</button></th>`).join('')}</tr></thead><tbody>${l
            .slice(0, S.max)
            .map(x => {
              const j = S.d.joueurs[x.i];
              return `<tr data-a="ouvrirFicheJoueur" data-k="${esc(j.k)}"><th scope="row"><button class="pi-j-nom" type="button">${PI.avatar(nom(j))}<span class="ligne__textes"><span class="ligne__titre">${esc(nom(j))}</span><span class="ligne__detail">${esc(j.club || '')}</span></span></button></th>${cases(
                x
              )
                .map((c, q) => `<td${COLONNES[q + 1][0] === S.tri ? ' data-tri' : ''}>${esc(c)}</td>`)
                .join('')}</tr>`;
            })
            .join('')}</tbody></table></div>${suite(l)}`
        : personne()
    }`;
  }

  /* ---------- les écrans ---------- */
  function pret(f) {
    PI.lireJoueurs();
    if (!S.d)
      return S.erreur
        ? PI.etat(
            'attention',
            'Les joueurs ne se chargent pas',
            S.erreur,
            `<button class="bouton" type="button" data-a="relireJoueurs">Réessayer</button>`,
            'erreur'
          )
        : window.Socle.squelette('page');
    if (!S.d.joueurs.length)
      return PI.etat(
        'joueur',
        'Pas encore de joueur',
        'Les joueurs arrivent tout seuls avec tes tournois : inscris une première paire.',
        `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">Nouveau tournoi</button>`
      );
    return f();
  }
  const compteur = () => {
    if (!S.d) return '';
    const n = S.d.joueurs.length;
    return `${PI.pluriel(n, 'joueur')} dans tes tournois`;
  };
  PI.ECRANS.joueurs = {
    menu: 'joueurs',
    titre: () => ['Joueurs', compteur()],
    info: () => (S.d ? PI.pluriel(S.d.joueurs.length, 'joueur') : ''),
    outils: () =>
      PI.large() && S.d && S.d.joueurs.length
        ? segments(
            'vue',
            'Affichage',
            [
              ['fiches', 'Fiches'],
              ['tableau', 'Tableau']
            ],
            S.vue
          )
        : '',
    // sur grand écran, la fiche s'ouvre à côté de la liste
    choisir: k => ouvrirFiche(k),
    corps: () =>
      pret(() => {
        const l = liste();
        if (PI.large() && S.vue === 'tableau') return PI.bandeauClassements() + tableau(l);
        if (!cote.matches) return PI.bandeauClassements() + colonneListe(l);
        let i = joueurDe(S.k);
        if (i < 0 && l.length) {
          i = l[0].i;
          S.k = S.d.joueurs[i].k;
        }
        return `${PI.bandeauClassements()}<div class="colonnes pi-j-deux">${colonneListe(l)}${i < 0 ? '<div></div>' : fiche(S.d.joueurs[i], i)}</div>`;
      })
  };
  PI.ECRANS.joueur = {
    menu: 'joueurs',
    parent: 'joueurs',
    titre: k => {
      const x = S.d && S.d.joueurs[joueurDe(k)];
      return [x ? nom(x) : 'Joueur', ''];
    },
    corps: k =>
      pret(() => {
        const i = joueurDe(k);
        if (i < 0)
          return PI.etat('joueur', 'Ce joueur n’est plus là', 'Sa fiche a peut-être été réunie avec une autre.');
        if (S.k !== k) ouvrirFiche(k);
        return fiche(S.d.joueurs[i], i);
      })
  };
  function ouvrirFiche(k) {
    if (S.k === k) return;
    S.k = k;
    S.contre = S.quels = S.type = '';
    S.sport = 0;
  }
  const ici = () => S.d.joueurs[joueurDe(S.k)];

  /* ---------- gestes de la liste ---------- */
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-joueurs]')) return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    PI.dessiner();
    const c = document.querySelector('[data-recherche-joueurs]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-seg-joueurs] .segment');
    if (!b) return;
    const n = b.closest('[data-seg-joueurs]').dataset.segJoueurs,
      v = b.dataset.valeur;
    if (n === 'vue') S.vue = v;
    else if (n === 'sport') S.sport = +v;
    else {
      S.palmares = v;
      S.quels = '';
    }
    PI.redessiner();
  });
  PI.A.trier = () =>
    PI.panneau(
      'Trier les joueurs',
      window.Tris.choix(
        TRIS.map(([k, nomTri, picto, detail, sens]) => ({
          nom: nomTri,
          detail,
          picto,
          sens: k === S.tri ? sens[S.sens < 0 ? 1 : 0] : '',
          attrs: `data-a="trierJoueurs" data-v="${k}"`
        }))
      ) +
        `<div class="panneau__actions"><button class="action-panneau" type="button" data-a="filtrerJoueurs">${P('filtre')}<span class="ligne__textes"><span class="ligne__titre">Filtrer</span><span class="ligne__detail">${filtres(S.f) ? PI.pluriel(filtres(S.f), 'filtre') + ' en place' : 'Période, club, tournoi'}</span></span>${P('droite', 'ligne__chevron')}</button></div>`,
      '',
      PI.pluriel(liste().length, 'joueur')
    );
  /* un autre tri : la liste change et le volet se ferme ; le même : l'ordre s'inverse, le volet reste */
  PI.A.trierJoueurs = d => {
    const p = document.getElementById('pi-panneau'),
      volet = p.open,
      meme = S.tri === d.v;
    S.sens = meme ? (S.sens < 0 ? 1 : -1) : 1;
    S.tri = d.v;
    if (volet && !meme) PI.fermerPanneau();
    PI.redessiner();
    if (volet && meme) {
      PI.A.trier();
      p.querySelector(`[data-v="${d.v}"]`).focus({ preventScroll: true });
    } else if (volet) scrollTo({ top: 0, behavior: 'instant' });
  };
  PI.A.suiteJoueurs = () => {
    S.max += 200;
    PI.redessiner();
  };
  PI.A.ongletJoueur = d => {
    S.onglet = d.v;
    S.quels = S.type = '';
    PI.redessiner();
  };
  PI.A.typeJoueur = d => {
    S.type = d.v;
    PI.redessiner();
  };
  PI.A.quelsMatchs = d => {
    S.quels = d.v;
    PI.redessiner();
  };
  PI.A.ouvrirFicheJoueur = d => {
    ouvrirFiche(d.k);
    S.vue = 'fiches';
    if (cote.matches) PI.redessiner();
    else PI.aller('joueur', d.k);
  };
  PI.A.viderFiltresJoueurs = () => {
    S.f = ZERO();
    S.brouillon = null;
    PI.fermerPanneau();
    PI.redessiner();
  };
  /* la liste affichée, telle quelle, pour un tableur (point-virgule : Excel en français l'ouvre en colonnes) */
  PI.A.exporterJoueurs = () => {
    const c = v => {
        const s = String(v == null ? '' : v);
        return '"' + (/^[=+\-@\t]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
      },
      l = liste().map(x => {
        const j = S.d.joueurs[x.i];
        return [famille(j), j.first, j.club, j.lic, j.pad, j.ten, x.t, x.m, x.v, x.pts, x.titres, x.der];
      });
    const csv = [
      [
        'Nom',
        'Prénom',
        'Club',
        'Licence',
        'Classement padel',
        'Classement tennis',
        'Tournois',
        'Matchs',
        'Victoires',
        'Points',
        'Titres',
        'Dernier tournoi'
      ]
    ]
      .concat(l)
      .map(r => r.map(c).join(';'))
      .join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'joueurs.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    bien('Fichier prêt', PI.pluriel(l.length, 'joueur'));
  };

  /* ---------- le panneau des filtres ---------- */
  function panneauFiltres() {
    const f = S.brouillon,
      ts = S.d.ts.filter(t => t.tire),
      clubs = [...new Set(ts.map(t => t.club).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
      types = [...new Set(ts.map(t => C.typeDe(t)))].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })),
      rangee = (t, k, l) =>
        l.length > 1
          ? `<div class="pi-j-critere"><h3 class="t-petit-fort">${t}</h3><div class="filtres pi-j-choix">${l.map(([v, n]) => `<button class="filtre" type="button" data-a="choisirFiltre" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(f[k]) === String(v)}">${esc(n)}</button>`).join('')}</div></div>`
          : '',
      bloc = (...l) => (l.some(Boolean) ? `<div class="pi-j-criteres">${l.join('')}</div>` : ''),
      inter = (k, picto, n) =>
        `<label class="ligne-reglage interrupteur">${P(picto)}<span class="ligne-reglage__nom">${n}</span><input class="lecteur" type="checkbox" role="switch" data-filtre-oui="${k}"${f[k] ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></label>`,
      n = liste(f).length;
    PI.panneau(
      'Filtrer',
      `${bloc(
        rangee('Période', 'periode', [
          ['tout', 'Tout'],
          ['saison', 'Cette saison'],
          ['an', 'Douze mois']
        ]),
        rangee('Club', 'club', [['', 'Tous']].concat(clubs.map(c => [c, c])))
      )}${bloc(
        rangee(
          'Type de tournoi',
          'type',
          [['', 'Tous']].concat(types.map(t => [t, t === 'Animation' ? 'Animations' : t]))
        ),
        rangee('Au moins', 'min', [
          [0, 'Tous'],
          [1, '1'],
          [3, '3'],
          [5, '5 tournois']
        ])
      )}<div class="reglages__groupe">${inter('titre', 'trophee', 'Avec un titre')}${inter('relie', 'coeur', 'Reliés à /Buvette')}</div>`,
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="appliquerFiltres"><span class="bouton__nom">Voir ${PI.pluriel(n, 'joueur')}</span></button>`,
      PI.pluriel(n, 'joueur'),
      filtres(f)
        ? '<button class="bouton bouton--surface" type="button" data-a="toutEffacer">Tout effacer</button>'
        : ''
    );
  }
  PI.A.toutEffacer = () => {
    S.brouillon = ZERO();
    panneauFiltres();
  };
  PI.A.filtrerJoueurs = () => {
    S.brouillon = Object.assign({}, S.f);
    panneauFiltres();
  };
  PI.A.choisirFiltre = d => {
    S.brouillon[d.k] = d.k === 'min' ? +d.v : d.v;
    panneauFiltres();
  };
  document.addEventListener('change', ev => {
    const k = ev.target.dataset && ev.target.dataset.filtreOui;
    if (!k || !S.brouillon) return;
    S.brouillon[k] = ev.target.checked;
    panneauFiltres();
    document.querySelector(`[data-filtre-oui="${k}"]`).focus({ preventScroll: true });
  });
  PI.A.appliquerFiltres = () => {
    S.f = S.brouillon;
    PI.fermerPanneau();
    PI.redessiner();
  };

  /* ---------- gestes de la fiche ---------- */
  /* choisir un autre joueur dans une liste à chercher ; l'action reçoit data-k */
  function choisirJoueur(titrePanneau, texte, action, l) {
    PI.panneau(
      titrePanneau,
      `${texte ? `<p class="t-petit t-second">${esc(texte)}</p>` : ''}<label class="recherche"><span class="lecteur">Rechercher un joueur</span>${P('recherche')}<input type="search" placeholder="Rechercher un joueur" data-choix-joueur="${action}" autocomplete="off"></label><div class="liste" data-choix-joueurs>${lignesChoix(l, action)}</div>`
    );
  }
  const lignesChoix = (l, action) =>
    l
      .slice(0, 30)
      .map(
        j =>
          `<button class="ligne" type="button" data-a="${action}" data-k="${esc(j.k)}">${PI.avatar(nom(j))}<span class="ligne__textes"><span class="ligne__titre">${esc(nom(j))}</span><span class="ligne__detail">${esc([classement(j), j.club].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`
      )
      .join('') || vide('Personne à ce nom.');
  /* d'abord ceux qui se ressemblent (même nom, ou même prénom) : ce sont eux qu'on réunit */
  const autres = () => {
    const x = ici(),
      n = PI.plat(x.last),
      p = PI.plat(x.first),
      s = j => (PI.plat(j.last) === n ? 2 : 0) + (p && PI.plat(j.first) === p ? 1 : 0);
    return S.d.joueurs.filter(j => j !== x).sort((a, b) => s(b) - s(a) || famille(a).localeCompare(famille(b)));
  };
  document.addEventListener('input', ev => {
    const a = ev.target.dataset && ev.target.dataset.choixJoueur;
    if (!a) return;
    const q = PI.plat(ev.target.value);
    document.querySelector('[data-choix-joueurs]').innerHTML = lignesChoix(
      autres().filter(j => PI.plat(nom(j)).includes(q)),
      a
    );
  });
  PI.A.comparerJoueur = () => {
    const o = dossier(joueurDe(S.k)),
      vus = C.relations(o.matchs, false).map(r => S.d.joueurs[r.i]),
      l = vus.concat(autres().filter(j => !vus.includes(j)));
    choisirJoueur('Comparer avec', 'Ses adversaires les plus fréquents viennent en premier.', 'comparerAvec', l);
  };
  PI.A.comparerAvec = d => {
    S.contre = d.k;
    PI.fermerPanneau();
    PI.redessiner();
  };
  PI.A.finirComparer = () => {
    S.contre = '';
    PI.redessiner();
  };
  const chiffresTel = t => String(t).replace(/[^\d+]/g, '');
  PI.A.contacterJoueur = () => {
    const x = ici();
    PI.panneau(
      'Contacter',
      x.tel || x.mail
        ? `<div class="liste">${
            x.tel
              ? `<a class="ligne" href="tel:${esc(chiffresTel(x.tel))}">${P('envoyer')}<span class="ligne__textes"><span class="ligne__titre">Appeler</span><span class="ligne__detail">${esc(x.tel)}</span></span></a><a class="ligne" href="sms:${esc(chiffresTel(x.tel))}">${P('message')}<span class="ligne__textes"><span class="ligne__titre">Écrire un SMS</span><span class="ligne__detail">${esc(x.tel)}</span></span></a>`
              : ''
          }${x.mail ? `<a class="ligne" href="mailto:${esc(x.mail)}">${P('envoyer')}<span class="ligne__textes"><span class="ligne__titre">Écrire un e-mail</span><span class="ligne__detail">${esc(x.mail)}</span></span></a>` : ''}</div>`
        : PI.rienIci(
            'message',
            'Aucun moyen de le joindre',
            'Ni téléphone, ni e-mail. Ils s’ajoutent dans un tournoi : touche sa paire, puis « Téléphones et e-mails ».'
          ),
      '',
      nom(x)
    );
  };
  /* inscrire à un tournoi à venir : le formulaire de la paire s'ouvre, déjà rempli pour lui */
  PI.A.inscrireJoueur = () => {
    const l =
      D.mode === 'demo'
        ? []
        : D.tournois.filter(
            t => PI.vueDe(t) === 'tournoi' && !t.closed && !t.drawn && (t.dateEnd || t.dateStart || '') >= PI.auj()
          );
    PI.panneau(
      'Inscrire à un tournoi',
      l.length
        ? `<div class="liste">${l.map(t => `<button class="ligne" type="button" data-a="inscrireDans" data-id="${esc(t.id)}">${PI.sigle(t)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name)}</span><span class="ligne__detail">${esc(PI.M.resume(t))}</span></span>${P('droite', 'ligne__chevron')}</button>`).join('')}</div>`
        : PI.rienIci(
            'trophee',
            'Aucun tournoi ouvert',
            D.mode === 'demo'
              ? 'Connecte-toi pour inscrire un joueur.'
              : 'Aucun tournoi à venir où le tirage reste à faire.'
          ),
      l.length || D.mode === 'demo'
        ? ''
        : `<button class="bouton bouton--principal bouton--plein" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`,
      nom(ici())
    );
  };
  PI.A.inscrireDans = async d => {
    const x = ici();
    await D.ouvrir(d.id);
    if (!D.T) return;
    PI.formulairePaire({ first: x.first, last: x.last, rank: x.pad, licence: x.lic });
  };
  PI.A.noterJoueur = () => {
    PI.panneau(
      'Mes notes',
      PI.form(PI.champ('note', 'Notes', ici().note, { long: true, lignes: 6, aide: 'Visibles par toi seul.' })),
      PI.pied('garderNote', 'Enregistrer'),
      nom(ici())
    );
  };
  const enregistrer = async (corps, dit) => {
    try {
      const r = await envoyer(Object.assign({ action: 'modifier', k: S.k }, corps));
      if (r.k && r.k !== S.k) {
        S.k = r.k;
        if (!cote.matches) PI.aller('joueur', r.k);
      }
      PI.fermerPanneau();
      PI.redessiner();
      bien(dit);
    } catch (e) {
      rate(e);
    }
  };
  PI.A.garderNote = () => enregistrer({ note: PI.lire().note }, 'Note enregistrée');
  PI.A.corrigerJoueur = () => {
    const x = ici();
    if (x.u)
      return PI.panneau(
        'Modifier la fiche',
        `<p class="t-corps">${esc(nom(x))} a un compte /RAM : son nom, sa licence et son club se changent dans son profil. Son classement se met à jour avec ceux du mois.</p>`,
        `<button class="bouton bouton--principal bouton--plein" type="button" data-a="classementsDuMois">Classements du mois</button>`
      );
    PI.panneau(
      'Modifier la fiche',
      PI.form(
        `<div class="pi-deux">${PI.champ('first', 'Prénom', x.first)}${PI.champ('last', 'Nom', famille(x))}</div>${PI.champ('licence', 'Licence', x.lic, { max: 20 })}${PI.champ('club', 'Club', x.club)}`
      ),
      PI.pied('garderFiche', 'Enregistrer')
    );
  };
  PI.A.garderFiche = () => {
    const o = PI.lire();
    if (!o.last) return PI.erreur('last', 'Écris le nom.');
    enregistrer({ fiche: o }, 'Fiche enregistrée');
  };
  PI.A.reunirJoueur = () =>
    choisirJoueur(
      'Réunir deux fiches',
      `Choisis l’autre fiche de ${nom(ici())}. Leurs tournois et leurs matchs s’additionnent, dans ta liste seulement.`,
      'reunirAvec',
      autres()
    );
  PI.A.reunirAvec = async d => {
    const x = ici(),
      y = S.d.joueurs[joueurDe(d.k)];
    if (
      !(await PI.confirmer({
        titre: 'Réunir ces deux fiches ?',
        texte: `${nom(y)} et ${nom(x)} deviennent une seule personne : ${nom(x)}.`,
        oui: 'Réunir',
        non: 'Annuler'
      }))
    )
      return;
    try {
      await envoyer({ action: 'modifier', k: x.k, avec: y.k });
      PI.fermerPanneau();
      PI.redessiner();
      window.Socle.message({
        etat: 'reussi',
        titre: 'Fiches réunies',
        detail: nom(x),
        duree: 5000,
        action: {
          nom: 'Annuler',
          faire: h => {
            h.fermer();
            envoyer({ action: 'modifier', k: x.k, separer: [y.k] }).then(PI.redessiner, rate);
          }
        }
      });
    } catch (e) {
      rate(e);
    }
  };

  PI.A.separerJoueur = () => enregistrer({ separer: ici().reunis }, 'Fiches séparées');

  Object.assign(PI, {
    rangJoueur: rang,
    moisLong,
    moisCourt,
    segmentsJoueurs: segments,
    titreJoueur: titre,
    etiquetteJoueur: etiquette
  });
})();
