/* Nouvelle /Dojo — dojo/statistiques.js : les Statistiques (maquette Figma 35:11181).
   Tout se compte sur mes séances (celles que j'enseigne), annulées exclues, jusqu'à aujourd'hui. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.statistiques = { periode: 'saison' });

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
    const l = M.seances(du, au, 'moi').filter(x => !x.annulee);
    let min = 0,
      P_ = 0,
      A = 0,
      places = 0,
      inscrits = 0;
    const eleves = new Set();
    l.forEach(x => {
      min += R.durMin(x.dur);
      const p = M.presences(x);
      Object.keys(p).forEach(k => {
        if (p[k] === 'P') {
          P_++;
          eleves.add(k);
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
    const n = mois.map(m => l.filter(x => x.d.startsWith(m)).length),
      max = Math.max(1, ...n);
    return `<div class="carte dj-graphe"><h2 class="t-carte">Séances par mois</h2><div class="dj-barres" role="img" aria-label="Séances par mois">${mois
      .map((m, i) => {
        const [y, mm] = m.split('-').map(Number);
        return `<div class="dj-barre${i === mois.length - 1 ? ' dj-barre--actuel' : ''}"><b>${n[i]}</b><span class="dj-barre__trait" style="--h:${Math.round((100 * n[i]) / max)}%"></span><span class="t-petit t-second">${esc(DJ.MOIS[mm - 1].slice(0, 4).replace(/(.{3}).*/, '$1'))}.</span></div>`;
      })
      .join('')}</div></div>`;
  }
  function parFormule(l) {
    const sortes = [
      ['Groupes', x => M.eleves(x.g).length >= 5],
      ['2 à 4 élèves', x => M.eleves(x.g).length >= 2 && M.eleves(x.g).length <= 4],
      ['Individuelles', x => M.eleves(x.g).length <= 1]
    ].map(([nom, f]) => [nom, l.filter(f).length]);
    const max = Math.max(1, ...sortes.map(s => s[1]));
    return `<div class="carte dj-graphe"><h2 class="t-carte">Par format</h2><div class="pile">${sortes
      .map(
        ([nom, n]) =>
          `<div class="progression"><div class="progression__tete"><span>${esc(nom)}</span><span>${n}</span></div><div class="progression__piste" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${max}" aria-label="${esc(nom)}"><span style="--v: ${Math.round((100 * n) / max)}%"></span></div></div>`
      )
      .join('')}</div></div>`;
  }

  DJ.ECRANS.statistiques = {
    titre: () => ['Statistiques', periodes().nom],
    outils: () =>
      `<button class="bouton bouton--surface" type="button" data-a="exporterStats">${P('telecharger')}<span class="bouton__nom">Exporter</span></button>`,
    corps: () => {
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
        <div class="dj-chiffres dj-chiffres--5">
          ${carte('Séances', String(a.seances), ecart(a.seances, b.seances) && `${ecart(a.seances, b.seances)} que ${p.compare}`)}
          ${carte('Heures', String(a.heures), ecart(a.heures, b.heures))}
          ${carte('Élèves', String(a.eleves), 'Venus au moins une fois')}
          ${carte('Présence', a.presence == null ? '—' : `${a.presence} %`, a.presence == null ? 'Aucun appel' : ecart(a.presence, b.presence, ' points'))}
          ${carte('Remplissage', a.remplissage == null ? '—' : `${a.remplissage} %`, a.places ? `${a.inscrits} places sur ${a.places}` : 'Aucun groupe à places')}
        </div>
        <div class="dj-stats-graphes">${parMois(p, a.l)}${parFormule(a.l)}</div>`;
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
