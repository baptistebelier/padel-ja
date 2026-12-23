/* Nouvelle /Dojo — dojo/statistiques.js : les Statistiques (maquette Figma 35:11181).
   Tout se compte sur mes séances (celles que j'enseigne), annulées exclues, jusqu'à aujourd'hui. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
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

  /* la période choisie et celle d'avant, pour comparer */
  const periodes = () => {
    const auj = DJ.auj(),
      d = DJ.date(auj),
      y = d.getFullYear(),
      m = d.getMonth();
    if (S.periode === 'mois') {
      const du = auj.slice(0, 8) + '01',
        avantDu = DJ.iso(new Date(y, m - 1, 1));
      return { du, au: auj, avantDu, avantAu: DJ.plus(du, -1), nom: `${DJ.MOIS[m]} ${y}`, compare: 'le mois dernier' };
    }
    if (S.periode === 'annee') {
      const du = `${y}-01-01`;
      return {
        du,
        au: auj,
        avantDu: `${y - 1}-01-01`,
        avantAu: `${y - 1}-12-31`,
        nom: `Année ${y}`,
        compare: 'l’an dernier'
      };
    }
    const s = m >= 8 ? y : y - 1,
      du = `${s}-09-01`;
    return {
      du,
      au: auj,
      avantDu: `${s - 1}-09-01`,
      avantAu: `${s}-08-31`,
      nom: `Saison ${s} – ${s + 1}`,
      compare: 'la saison dernière'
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

  function parMois(p, l) {
    const mois = [];
    for (let d = p.du.slice(0, 7); d <= p.au.slice(0, 7);) {
      mois.push(d);
      const [y, m] = d.split('-').map(Number);
      d = DJ.iso(new Date(y, m, 1)).slice(0, 7);
    }
    if (mois.length < 2) return '';
    return G.colonnes(
      'Séances par mois',
      mois.map(m => [DJ.moisCourt(+m.slice(5) - 1), l.filter(x => x.d.startsWith(m)).length])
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

  DJ.ECRANS.statistiques = {
    titre: () => ['Statistiques', periodes().nom],
    info: () => periodes().nom.replace('Saison ', ''),
    outils: () =>
      `<button class="bouton bouton--surface" type="button" data-a="exporterStats">${P('telecharger')}<span class="bouton__nom">Exporter</span></button>`,
    corps: () => {
      lues = new Map();
      const p = periodes(),
        a = mesure(p.du, p.au),
        b = mesure(p.avantDu, p.avantAu);
      if (!a.seances && !b.seances)
        return (
          `<div class="filtres dj-stats-periodes" role="group" aria-label="Période">${filtres()}</div>` +
          DJ.etat(
            'statistiques',
            'Pas encore de chiffres',
            'Fais l’appel de tes séances : les statistiques se remplissent toutes seules.'
          )
        );
      return `<div class="filtres dj-stats-periodes" role="group" aria-label="Période">${filtres()}</div>
        <div class="rangee-chiffres dj-chiffres dj-chiffres--5">
          ${carte('Séances', String(a.seances), ecart(a.seances, b.seances) && `${ecart(a.seances, b.seances)} que ${p.compare}`)}
          ${carte('Heures', String(a.heures), ecart(a.heures, b.heures))}
          ${carte('Élèves', String(a.eleves), 'Venus au moins une fois')}
          ${carte('Présence', a.presence == null ? '—' : `${a.presence} %`, a.presence == null ? 'Aucun appel' : ecart(a.presence, b.presence, ' points'))}
          ${carte('Remplissage', a.remplissage == null ? '—' : `${a.remplissage} %`, a.places ? `${a.inscrits} places sur ${a.places}` : 'Aucun groupe à places')}
        </div>
        <div class="dj-stats-deux">${parMois(p, a.l)}${parFormule(a.l)}${parJour(a.l)}${parMoment(a.l)}</div>
        ${mesEleves(p, a)}${laSaison()}${leMois()}`;
    }
  };
  const filtres = () =>
    [
      ['mois', 'Mois'],
      ['saison', 'Saison'],
      ['annee', 'Année']
    ]
      .map(
        ([v, n]) =>
          `<button class="filtre" type="button" aria-pressed="${S.periode === v}" data-a="statsPeriode" data-id="${v}">${S.periode === v ? P('cocher') : ''}${n}</button>`
      )
      .join('');
  DJ.A.statsPeriode = d => {
    S.periode = d.id;
    DJ.redessiner();
  };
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
