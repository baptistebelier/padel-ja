/* Nouvelle /Dojo — dojo/statistiques.js : les Statistiques (maquettes Figma 35:11181 et 124:2).
   A : un grand chiffre, puis mois par mois ; B : où passe le temps ; C : chaque chiffre comparé à la période d'avant,
   arrêtée à la même date. Le détail (graphiques, élèves, saison, mois) suit dans les trois.
   Tout se compte sur mes séances (celles que j'enseigne), annulées exclues, jusqu'à aujourd'hui. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    D = DJ.D,
    R = window.REGLES,
    G = window.GRAPHES,
    esc = DJ.esc;
  const S = (DJ.S.statistiques = { periode: 'saison', recul: 0, saison: 0 });
  /* une même période sert à plusieurs graphiques : lue une seule fois par affichage */
  let lues = new Map();
  const mesSeances = (du, au) => {
    const c = du + au;
    if (!lues.has(c))
      lues.set(
        c,
        M.partout(du, au, 'moi').filter(x => !x.annulee)
      );
    return lues.get(c);
  };

  /* la période choisie et celle d'avant, arrêtée au même jour : une saison commencée ne se compare pas à une saison finie */
  const unAnAvant = d => {
    const x = DJ.date(d);
    return DJ.iso(
      new Date(x.getFullYear() - 1, x.getMonth(), Math.min(x.getDate(), jours(x.getFullYear() - 1, x.getMonth())))
    );
  };
  const periodes = () => {
    const auj = DJ.auj(),
      d = DJ.date(auj),
      y = d.getFullYear(),
      m = d.getMonth();
    if (S.periode === 'mois') {
      const avant = new Date(y, m - 1, 1);
      return {
        du: auj.slice(0, 8) + '01',
        au: auj,
        avantDu: DJ.iso(avant),
        avantAu: DJ.iso(new Date(y, m - 1, Math.min(d.getDate(), jours(avant.getFullYear(), avant.getMonth())))),
        nom: `${DJ.maj(DJ.MOIS[m])} ${y}`,
        compare: 'le mois dernier'
      };
    }
    const s = m >= 8 ? y : y - 1,
      annee = S.periode === 'annee',
      du = annee ? `${y}-01-01` : `${s}-09-01`;
    return {
      du,
      au: auj,
      avantDu: unAnAvant(du),
      avantAu: unAnAvant(auj),
      nom: annee ? `Année ${y}` : `Saison ${s} – ${s + 1}`,
      compare: annee ? 'l’an dernier' : 'la saison dernière'
    };
  };
  const mesure = (du, au) => {
    const l = mesSeances(du, au);
    let min = 0,
      P_ = 0,
      A = 0,
      places = 0,
      inscrits = 0;
    const eleves = new Map();
    l.forEach(x => {
      min += R.durMin(x.dur);
      const p = M.presences(x);
      Object.keys(p).forEach(k => {
        if (p[k] === 'P') {
          P_++;
          eleves.set(k, (eleves.get(k) || 0) + 1);
        } else if (p[k] === 'A') A++;
      });
      if (x.g.max) {
        places += +x.g.max;
        inscrits += Math.min(M.eleves(x.g).length, +x.g.max);
      }
    });
    return {
      l,
      seances: l.length,
      min,
      heures: Math.round(min / 60),
      eleves: eleves.size,
      par: eleves,
      venues: P_,
      presence: P_ + A ? Math.round((100 * P_) / (P_ + A)) : null,
      remplissage: places ? Math.round((100 * inscrits) / places) : null,
      places,
      inscrits
    };
  };
  const ecart = (a, b, unite = '') => {
    if (b == null || a == null) return '';
    const e = a - b;
    return e ? `${Math.abs(e)}${unite} de ${e > 0 ? 'plus' : 'moins'}` : 'Comme avant';
  };
  const carte = (nom, valeur, detail) =>
    `<div class="carte-chiffre"><span class="carte-chiffre__nom">${esc(nom)}</span><span class="carte-chiffre__valeur">${esc(valeur)}</span>${detail ? `<span class="carte-chiffre__detail">${esc(detail)}</span>` : ''}</div>`;

  /* les morceaux d'une période : ses mois, ou les semaines d'un seul mois ; chacun avec les dates d'avant */
  const morceaux = p => {
    const l = [];
    if (S.periode === 'mois') {
      const n = jours(+p.du.slice(0, 4), +p.du.slice(5, 7) - 1);
      for (let j = 1; j <= n; j += 7) {
        const fin = Math.min(n, j + 6),
          a = x => base =>
            base.slice(0, 8) + String(Math.min(x, jours(+base.slice(0, 4), +base.slice(5, 7) - 1))).padStart(2, '0');
        l.push({
          nom: `${j}–${fin}`,
          dit: `Du ${j} au ${fin}`,
          du: a(j)(p.du),
          au: a(fin)(p.du),
          avantDu: a(j)(p.avantDu),
          avantAu: a(fin)(p.avantDu)
        });
      }
      return l.filter(x => x.du <= p.au);
    }
    for (let d = p.du; d <= p.au;) {
      const [y, m] = d.split('-').map(Number),
        fin = DJ.iso(new Date(y, m, 0));
      l.push({
        nom: DJ.moisCourt(m - 1),
        dit: DJ.maj(DJ.MOIS[m - 1]),
        du: d,
        au: fin,
        avantDu: unAnAvant(d),
        avantAu: DJ.iso(new Date(y - 1, m, 0))
      });
      d = DJ.iso(new Date(y, m, 1));
    }
    return l;
  };
  const entreDates = (l, du, au) => l.filter(x => x.d >= du && x.d <= au).length;
  function parMois(p, l) {
    const mois = S.periode === 'mois' ? [] : morceaux(p);
    if (mois.length < 2) return '';
    return G.colonnes(
      'Séances par mois',
      mois.map(m => [m.nom, entreDates(l, m.du, m.au)])
    );
  }
  const parFormule = l =>
    G.barres('Par format', [
      ['Groupes', l.filter(x => M.eleves(x.g).length >= 5).length],
      ['2 à 4 élèves', l.filter(x => M.eleves(x.g).length >= 2 && M.eleves(x.g).length <= 4).length],
      ['Individuelles', l.filter(x => M.eleves(x.g).length <= 1).length]
    ]);
  const parJour = l =>
    G.colonnes(
      'Par jour de la semaine',
      [1, 2, 3, 4, 5, 6, 0].map(j => [
        DJ.maj(DJ.JOURS[j].slice(0, 3)),
        l.filter(x => DJ.date(x.d).getDay() === j).length
      ])
    );
  const heures = l => l.reduce((t, x) => t + R.durMin(x.dur), 0) / 60;
  const parMoment = l =>
    G.barres(
      'Heures par moment de la journée',
      [
        ['Matin', 0, 720],
        ['Midi', 720, 840],
        ['Après-midi', 840, 1080],
        ['Soir', 1080, 1441]
      ].map(([nom, du, au]) => [nom, heures(l.filter(x => DJ.minutes(x.h) >= du && DJ.minutes(x.h) < au))]),
      { mot: ' h' }
    );

  /* ---------- mes élèves : niveaux, assiduité, consommation de cours ---------- */
  const euros = n => `${Math.round(n).toLocaleString('fr-FR')} €`;
  function mesEleves(p, a) {
    /* un adhérent suivi dans deux clubs ne compte qu'une fois : ses achats et ses venues s'ajoutent */
    const tous = new Map(),
      venues = new Map();
    D.reunir(() =>
      M.mesEleves().map(e => ({
        k: e.k,
        n: e.n,
        lvl: +e.fiche.lvl || 0,
        eur: M.depense(e.fiche, p.du, p.au),
        t: M.achats(e.k).achats.map(x => x.t)
      }))
    ).forEach(e => {
      const v = tous.get(e.k);
      if (v) Object.assign(v, { lvl: v.lvl || e.lvl, eur: v.eur + e.eur, t: v.t.concat(e.t) });
      else tous.set(e.k, e);
    });
    D.reunir(() => M.venues()).forEach(x =>
      x.venus.forEach(k => {
        const v = venues.get(k) || { du: x.d, au: x.d };
        if (x.d < v.du) v.du = x.d;
        if (x.d > v.au) v.au = x.d;
        venues.set(k, v);
      })
    );
    const l = [...tous.values()];
    if (!l.length) return '';
    const auj = DJ.auj(),
      dates = l.map(e => venues.get(e.k)).filter(Boolean),
      nouveaux = dates.filter(v => v.du >= p.du).length,
      perdus = dates.filter(v => v.au < DJ.plus(auj, -30) && v.au >= DJ.plus(auj, -365)).length,
      paye = l.filter(e => e.eur > 0),
      total = paye.reduce((s, e) => s + e.eur, 0),
      avec = l.filter(e => e.lvl),
      haut = Math.max(0, ...avec.map(e => e.lvl)),
      sans = l.length - avec.length,
      fois = e => a.par.get(e.k) || 0,
      tranche = (du, au) => l.filter(e => fois(e) >= du && fois(e) <= au).length,
      prend = t => l.filter(e => e.t.includes(t)).length,
      assidus = l
        .filter(fois)
        .sort((x, y) => fois(y) - fois(x) || x.n.localeCompare(y.n, 'fr'))
        .slice(0, 5);
    return `<h2 class="dj-section">Tes élèves</h2>
      <div class="rangee-chiffres dj-chiffres dj-chiffres--5">
        ${carte('Séances par élève', a.eleves ? G.nb(a.venues / a.eleves) : '—', 'En moyenne, élèves venus')}
        ${carte('Nouveaux', String(nouveaux), 'Première séance sur la période')}
        ${carte('Pas revus', String(perdus), 'Depuis plus de 30 jours')}
        ${carte('Encaissé', euros(total), paye.length ? `Auprès de ${DJ.pluriel(paye.length, 'élève')}` : 'Aucun règlement noté')}
        ${carte('Dépense par élève', paye.length ? euros(total / paye.length) : '—', 'En moyenne, élèves ayant payé')}
      </div>
      <div class="dj-stats-deux">
        ${
          avec.length
            ? G.colonnes(
                'Élèves par niveau',
                Array.from({ length: haut }, (_, i) => [
                  String(i + 1),
                  avec.filter(e => Math.floor(e.lvl) === i + 1).length
                ]),
                { note: sans ? `${DJ.pluriel(sans, 'élève')} sans niveau` : '' }
              )
            : G.barres('Élèves par niveau', [], {
                vide: 'Attribue un niveau dans la fiche d’un élève, onglet Progression.'
              })
        }
        ${G.barres('Séances prises par élève', [
          ['20 et plus', tranche(20, 1e9)],
          ['10 à 19', tranche(10, 19)],
          ['5 à 9', tranche(5, 9)],
          ['1 à 4', tranche(1, 4)],
          ['Aucune', tranche(0, 0)]
        ])}
        ${G.barres(
          'Ce qu’ils ont en cours',
          [
            ['Un abonnement', prend('abo')],
            ['Un pack', prend('pack')],
            ['Des séances à l’unité', prend('seance')],
            ['Aucun achat', l.filter(e => !e.t.length).length]
          ],
          { note: 'Un élève peut avoir plusieurs achats.' }
        )}
        <section class="carte graphe"><h3 class="t-carte">Les plus assidus</h3>${
          assidus.length
            ? `<div class="liste">${assidus
                .map(
                  (e, i) =>
                    `<div class="ligne"><span class="dj-rang">${i + 1}</span><span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span></span><span class="t-petit-fort">${esc(DJ.pluriel(fois(e), 'séance'))}</span></div>`
                )
                .join('')}</div>`
            : '<p class="t-petit t-second">Fais l’appel de tes séances pour les voir ici.</p>'
        }</section>
      </div>`;
  }

  /* ---------- la saison en trois courbes cumulées, comparée à la précédente ---------- */
  const fleches = (action, titre, fin) =>
    `<div class="dj-mois-tete"><h2 class="dj-section">${esc(titre)}</h2><button class="bouton-picto" type="button" data-a="${action}" data-n="-1" aria-label="Période précédente">${P('gauche')}</button><button class="bouton-picto" type="button" data-a="${action}" data-n="1" aria-label="Période suivante"${fin ? ' disabled' : ''}>${P('droite')}</button></div>`;
  function laSaison() {
    const auj = DJ.auj(),
      an = G.saisonDe(auj) + S.saison,
      points = n => {
        const s = G.saison(n),
          l = mesSeances(s.du, s.au < auj ? s.au : auj),
          vus = new Set(),
          eleves = [];
        l.forEach(x => {
          const pr = M.presences(x);
          Object.keys(pr).forEach(k => {
            if (pr[k] !== 'P' || vus.has(k)) return;
            vus.add(k);
            eleves.push({ d: x.d, v: 1 });
          });
        });
        return {
          h: l.map(x => ({ d: x.d, v: R.durMin(x.dur) / 60 })),
          s: l.map(x => ({ d: x.d, v: 1 })),
          e: eleves
        };
      },
      ici = points(an),
      avant = points(an - 1);
    return `${fleches('saisonStats', `Saison ${G.saison(an).nom}`, !S.saison)}
      <div class="dj-stats-trois">${G.courbeSaison('Heures enseignées', ' h', an, ici.h, avant.h, auj)}${G.courbeSaison('Séances données', '', an, ici.s, avant.s, auj)}${G.courbeSaison('Élèves différents', '', an, ici.e, avant.e, auj)}</div>`;
  }
  DJ.A.saisonStats = d => {
    S.saison = Math.min(0, S.saison + +d.n);
    DJ.redessiner();
  };

  /* ---------- le mois en deux courbes : séances et heures cumulées, jour après jour ---------- */
  const jours = (y, m) => new Date(y, m + 1, 0).getDate();
  const cumul = (y, m, fin) => {
    const s = Array(fin).fill(0),
      h = Array(fin).fill(0);
    if (fin)
      mesSeances(DJ.iso(new Date(y, m, 1)), DJ.iso(new Date(y, m, fin))).forEach(x => {
        const j = +x.d.slice(8) - 1;
        s[j]++;
        h[j] += R.durMin(x.dur) / 60;
      });
    [s, h].forEach(t => t.forEach((v, i) => i && (t[i] += t[i - 1])));
    return { s, h };
  };
  function leMois() {
    const auj = DJ.date(DJ.auj()),
      d = new Date(auj.getFullYear(), auj.getMonth() + S.recul, 1),
      p = new Date(d.getFullYear(), d.getMonth() - 1, 1),
      n = jours(d.getFullYear(), d.getMonth()),
      np = jours(p.getFullYear(), p.getMonth()),
      a = cumul(d.getFullYear(), d.getMonth(), S.recul ? n : auj.getDate()),
      b = cumul(p.getFullYear(), p.getMonth(), np),
      noms = [DJ.maj(DJ.MOIS[d.getMonth()]), DJ.maj(DJ.MOIS[p.getMonth()])],
      large = Math.max(n, np),
      une = (titre, mot, ici, avant) =>
        G.courbe({
          titre,
          mot,
          ici,
          avant,
          n: large,
          reperes: ['1', String(Math.round(large / 2)), String(large)],
          noms,
          quand: `en ${DJ.MOIS[p.getMonth()]}`
        });
    return `${fleches('moisStats', `${noms[0]} ${d.getFullYear()}, jour après jour`, !S.recul)}
      <div class="dj-courbes">${une('Séances', '', a.s, b.s)}${une('Heures d’enseignement', ' h', a.h, b.h)}</div>`;
  }
  DJ.A.moisStats = d => {
    S.recul = Math.min(0, S.recul + +d.n);
    DJ.redessiner();
  };

  /* ---------- les trois affichages ---------- */
  const encaisse = p => {
    const vus = D.reunir(() => M.mesEleves().map(e => ({ v: M.depense(e.fiche, p.du, p.au) })));
    return vus.reduce((t, x) => t + x.v, 0);
  };
  const ligneChiffre = (picto, nom, detail, valeur) =>
    B.ligne({
      gauche: B.vignette(picto),
      titre: nom,
      detail,
      fin: `<span class="tri-fin"><b>${esc(valeur)}</b></span>`
    });
  /* des barres sur fond foncé ; avec « avant », une barre plus pâle derrière chacune */
  const barres = (p, l, avant) => {
    const m = morceaux(p).map(x =>
      Object.assign(x, { n: entreDates(l, x.du, x.au), b: avant ? entreDates(avant, x.avantDu, x.avantAu) : 0 })
    );
    if (m.length < 2) return '';
    const haut = Math.max(1, ...m.map(x => Math.max(x.n, x.b)));
    return `<div class="dj-barres"${avant ? ' data-deux' : ''} role="img" aria-label="${esc(m.map(x => `${x.dit} : ${x.n}${avant ? `, avant ${x.b}` : ''}`).join(' ; '))}">${m
      .map(
        x =>
          `<span><b>${x.n}</b><span class="dj-barres__place">${avant ? `<i data-avant style="height:${(100 * x.b) / haut}%"></i>` : ''}<i style="height:${(100 * x.n) / haut}%"></i></span><em>${esc(x.nom)}</em></span>`
      )
      .join('')}</div>`;
  };
  const signe = (a, b) => (a > b ? '+' : a < b ? '−' : '') + Math.abs(a - b);
  const deux = (gauche, droite) => `<div class="dj-stats-tete">${B.page(gauche)}${B.page(droite)}</div>`;
  function vueA(p, a, b) {
    return deux(
      `<section class="dj-fonce dj-grand"><p class="dj-grand__sur">${esc(p.nom)}</p><p class="dj-grand__compte"><b>${a.seances}</b> ${a.seances > 1 ? 'séances données' : 'séance donnée'}</p><p class="dj-grand__detail">${esc(`${ecart(a.seances, b.seances)}${a.seances === b.seances ? '' : ` que ${p.compare} à la même date`}`)}</p>${barres(p, a.l)}</section>`,
      B.bloc(
        'En détail',
        '',
        ligneChiffre('horloge', 'Heures', ecart(a.heures, b.heures, ' h'), String(a.heures)) +
          ligneChiffre('groupe', 'Élèves', 'Venus au moins une fois', String(a.eleves)) +
          ligneChiffre(
            'pointage',
            'Présence',
            a.presence == null ? 'Aucun appel' : ecart(a.presence, b.presence, ' points'),
            a.presence == null ? '–' : `${a.presence} %`
          ) +
          ligneChiffre('argent', 'Encaissé', 'Achats réglés sur la période', euros(encaisse(p))) +
          (a.places
            ? ligneChiffre('joueur', 'Remplissage', `${a.inscrits} places sur ${a.places}`, `${a.remplissage} %`)
            : '')
      )
    );
  }
  function vueB(p, a) {
    const total = a.min || 1,
      minutes = l => l.reduce((t, x) => t + R.durMin(x.dur), 0),
      heuresDe = min => `${G.nb(min / 60)} h`,
      sortes = [
        ['joueur', 'Particuliers', n => n <= 1],
        ['groupe', 'Duos', n => n === 2],
        ['cours', 'Collectifs', n => n > 2]
      ].map(([picto, nom, test]) => {
        const l = a.l.filter(x => test(M.eleves(x.g).length));
        return { picto, nom, n: l.length, min: minutes(l) };
      }),
      plus = sortes.slice().sort((x, y) => y.min - x.min)[0],
      part = x => Math.round((100 * x.min) / total),
      parJ = [1, 2, 3, 4, 5, 6, 0]
        .map(j => ({ j, min: minutes(a.l.filter(x => DJ.date(x.d).getDay() === j)) }))
        .filter(x => x.min),
      max = Math.max(1, ...parJ.map(x => x.min));
    return deux(
      `<section class="dj-fonce dj-grand"><p class="dj-grand__sur">${esc(p.nom)}</p><p class="dj-grand__compte"><b>${esc(heuresDe(a.min))}</b> sur le terrain</p><p class="dj-grand__detail">${a.min ? esc(`Surtout des ${plus.nom.toLowerCase()} : ${part(plus)} % de ton temps`) : 'Pas encore de séance sur la période'}</p></section>` +
        B.bloc(
          'Le type de cours',
          '',
          sortes
            .map(
              x =>
                `<div class="ligne">${B.vignette(x.picto)}<span class="ligne__textes"><span class="ligne__titre">${x.nom}</span><span class="ligne__detail">${esc(`${DJ.pluriel(x.n, 'séance')}, ${heuresDe(x.min)}`)}</span>${window.Tris.barre(part(x))}</span><span class="tri-fin"><b>${part(x)} %</b></span></div>`
            )
            .join('')
        ),
      B.bloc(
        'Tes jours',
        'heures',
        parJ
          .map(
            x =>
              `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${DJ.maj(DJ.JOURS[x.j])}</span>${window.Tris.barre((100 * x.min) / max)}</span><span class="tri-fin"><b>${G.nb(x.min / 60)}</b></span></div>`
          )
          .join('') || B.ligne({ titre: 'Aucune séance', detail: 'Les jours chargés apparaîtront ici' })
      )
    );
  }
  function vueC(p, a, b) {
    const tuile = (nom, x, y, unite = '') =>
        B.tuile(
          nom,
          x == null ? '–' : x + unite,
          !b.seances || x == null || y == null
            ? 'Rien à comparer'
            : `${signe(x, y)}${unite === ' %' ? ' points' : unite}, contre ${y}${unite}`,
          { mieux: b.seances && x > y ? 'plus' : '' }
        ),
      e = a.seances - b.seances;
    return deux(
      `<section class="dj-fonce dj-grand"><p class="dj-grand__sur">Par rapport à ${esc(p.compare)}, à la même date</p><p class="dj-grand__compte"><b>${signe(a.seances, b.seances)}</b> ${Math.abs(e) > 1 ? 'séances' : 'séance'}</p><p class="dj-grand__detail">${esc(`${a.seances} contre ${b.seances}`)}</p>${barres(p, a.l, mesSeances(p.avantDu, S.periode === 'mois' ? DJ.plus(p.du, -1) : unAnAvant(morceaux(p).at(-1).au)))}<p class="dj-grand__detail dj-legende"><i></i>${esc(p.nom)} <i data-avant></i>${esc(DJ.maj(p.compare))}</p></section>`,
      B.tuiles(
        tuile('Heures', a.heures, b.heures, ' h') +
          tuile('Élèves', a.eleves, b.eleves) +
          tuile('Présence', a.presence, b.presence, ' %') +
          tuile('Venues', a.venues, b.venues)
      )
    );
  }

  DJ.ECRANS.statistiques = {
    titre: () => ['Statistiques', periodes().nom],
    info: () => periodes().nom.replace('Saison ', ''),
    outilsTel: true,
    outils: () =>
      (DJ.large()
        ? `<button class="bouton bouton--surface" type="button" data-a="exporterStats">${P('telecharger')}<span class="bouton__nom">Exporter</span></button>`
        : '') + DJ.boutonAffichage('statistiques'),
    corps: () => {
      lues = new Map();
      const p = periodes(),
        a = mesure(p.du, p.au),
        b = mesure(p.avantDu, p.avantAu),
        v = DJ.affichage('statistiques');
      if (!a.seances && !b.seances)
        return (
          choixPeriode() +
          DJ.etat(
            'statistiques',
            'Pas encore de chiffres',
            'Fais l’appel de tes séances : les statistiques se remplissent toutes seules.'
          )
        );
      // le détail ne répète pas ce que l'affichage montre déjà
      const suite = v === 'b' ? parMois(p, a.l) + parMoment(a.l) : parFormule(a.l) + parJour(a.l) + parMoment(a.l);
      return `${choixPeriode()}${{ a: vueA, b: vueB, c: vueC }[v](p, a, b)}
        <div class="dj-stats-deux">${suite}</div>
        ${mesEleves(p, a)}${laSaison()}${leMois()}`;
    }
  };
  const choixPeriode = () =>
    `<div class="segments dj-stats-periodes" role="radiogroup" aria-label="Période" data-choix="stats-periode">${[
      ['mois', 'Mois'],
      ['saison', 'Saison'],
      ['annee', 'Année']
    ]
      .map(
        ([v, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${S.periode === v}" data-valeur="${v}">${n}</button>`
      )
      .join('')}</div>`;
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-choix="stats-periode"]')) return;
    S.periode = ev.detail.valeur;
    DJ.redessiner();
  });
  DJ.A.exporterStats = () => {
    const p = periodes(),
      q = s => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
    const lignes = [['Date', 'Heure', 'Durée', 'Cours', 'Inscrits', 'Présents', 'Absents'].map(q).join(';')];
    mesure(p.du, p.au).l.forEach(x => {
      const pr = Object.values(M.presences(x));
      lignes.push(
        [
          x.d,
          x.h,
          x.dur,
          x.g.name,
          M.eleves(x.g).length,
          pr.filter(v => v === 'P').length,
          pr.filter(v => v === 'A').length
        ]
          .map(q)
          .join(';')
      );
    });
    const url = URL.createObjectURL(new Blob(['\ufeff' + lignes.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `seances-${p.du}-${p.au}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
})();
