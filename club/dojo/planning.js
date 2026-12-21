/* Nouvelle /Dojo — dojo/planning.js : le Planning (maquettes Figma 19:500, 30:3467 et 20:1872).
   Jour : la bande des 7 jours puis les séances du jour choisi. Semaine : une colonne par jour, même au téléphone. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const S = (DJ.S.plan = { vue: '', jour: '', tous: false });
  const vue = () => S.vue || (DJ.large() ? 'semaine' : 'jour');
  const jour = () => S.jour || DJ.auj();
  const lundi = () => DJ.lundi(jour());
  const qui = () => (S.tous ? 'tous' : 'moi');

  function titre() {
    const l = lundi(),
      fin = DJ.plus(l, 6),
      dl = DJ.date(l),
      df = DJ.date(fin);
    const semaine =
      dl.getMonth() === df.getMonth()
        ? `${dl.getDate()} – ${df.getDate()} ${DJ.MOIS[df.getMonth()]}`
        : `${dl.getDate()} ${DJ.MOIS[dl.getMonth()].slice(0, 4)}. – ${df.getDate()} ${DJ.MOIS[df.getMonth()].slice(0, 4)}.`;
    const l7 = M.seances(l, fin, qui()).filter(x => !x.annulee),
      min = l7.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
    return [
      vue() === 'jour' ? DJ.jourLong(jour()) : semaine,
      `${DJ.pluriel(l7.length, 'séance')} · ${DJ.duree(min)} cette semaine`
    ];
  }

  function barre() {
    const v = vue();
    return `<div class="dj-plan-barre">
      <div class="segments" role="radiogroup" aria-label="Affichage" data-choix="plan-vue">
        <button class="segment" type="button" role="radio" aria-checked="${v === 'jour'}" data-valeur="jour">Jour</button>
        <button class="segment" type="button" role="radio" aria-checked="${v === 'semaine'}" data-valeur="semaine">Semaine</button>
      </div>
      <button class="filtre" type="button" aria-pressed="${S.tous}" data-a="planTous">${S.tous ? P('cocher') : ''}Tout le club</button>
      <div class="dj-plan-barre__nav">
        ${jour() !== DJ.auj() ? `<button class="bouton bouton--discret bouton--petit" type="button" data-a="planAuj">Aujourd’hui</button>` : ''}
        <button class="bouton-picto" type="button" data-a="planPas" data-n="-1" aria-label="${v === 'jour' ? 'Jour' : 'Semaine'} précédent${v === 'jour' ? '' : 'e'}">${P('gauche')}</button>
        <button class="bouton-picto" type="button" data-a="planPas" data-n="1" aria-label="${v === 'jour' ? 'Jour' : 'Semaine'} suivant${v === 'jour' ? '' : 'e'}">${P('droite')}</button>
      </div>
    </div>`;
  }

  function vueJour() {
    const l = lundi(),
      j = jour();
    const bande = `<div class="dj-jours" role="group" aria-label="Jours de la semaine">${[0, 1, 2, 3, 4, 5, 6]
      .map(i => {
        const d = DJ.plus(l, i),
          a = M.seances(d, d, qui()).some(x => !x.annulee);
        return `<button class="jour-sem" type="button" data-a="planJour" data-id="${d}" aria-pressed="${d === j}"${a ? ' data-seance' : ''}${d === DJ.auj() ? ' aria-current="date"' : ''}><span class="jour-sem__nom">${DJ.JOURS[DJ.date(d).getDay()].slice(0, 3)}</span><span class="jour-sem__num">${DJ.date(d).getDate()}</span></button>`;
      })
      .join('')}</div>`;
    const l1 = M.seances(j, j, qui());
    return (
      bande +
      (l1.length
        ? `<div class="liste">${l1.map(x => DJ.ligneSeance(x)).join('')}</div>`
        : DJ.etat('agenda', 'Pas de séance ce jour-là', 'Choisis un autre jour ou pose un nouveau cours.'))
    );
  }

  function vueSemaine() {
    const l = lundi(),
      jours = [0, 1, 2, 3, 4, 5, 6].map(i => DJ.plus(l, i)),
      tout = M.seances(l, DJ.plus(l, 6), qui());
    // les heures affichées : de la première à la dernière séance de la semaine (au moins 9 h – 21 h)
    let h0 = 9,
      h1 = 21;
    tout.forEach(x => {
      const m = DJ.minutes(x.h);
      h0 = Math.min(h0, Math.floor(m / 60));
      h1 = Math.max(h1, Math.ceil((m + window.REGLES.durMin(x.dur)) / 60));
    });
    const haut = `calc(${h1 - h0} * var(--pas))`,
      y = m => `calc(${(m - h0 * 60) / 60} * var(--pas))`;
    const maintenant = new Date(),
      minNow = maintenant.getHours() * 60 + maintenant.getMinutes();
    const tetes =
      '<span></span>' +
      jours
        .map(d => {
          const dd = DJ.date(d);
          return `<span class="dj-semaine__jour"${d === DJ.auj() ? ' aria-current="date"' : ''}>${DJ.JOURS[dd.getDay()].slice(0, 3)} ${dd.getDate()}</span>`;
        })
        .join('');
    const heures = [];
    for (let h = h0; h <= h1; h++)
      heures.push(`<span class="dj-semaine__heure" style="top:${y(h * 60)}">${h} h</span>`);
    const traits = [];
    for (let h = h0; h <= h1; h++) traits.push(`<span class="dj-semaine__trait" style="top:${y(h * 60)}"></span>`);
    const cols = jours
      .map(d => {
        const blocs = tout
          .filter(x => x.d === d)
          .map(x => {
            const m = DJ.minutes(x.h),
              dur = window.REGLES.durMin(x.dur) || 60,
              enCours = d === DJ.auj() && minNow >= m && minNow < m + dur;
            const genre = x.annulee
              ? ' dj-bloc--annule'
              : enCours
                ? ' dj-bloc--maintenant'
                : x.coach !== DJ.D.moi
                  ? ' dj-bloc--autre'
                  : '';
            return `<a class="dj-bloc${genre}" href="#/seance/${encodeURIComponent(x.id)}" style="top:${y(m)};height:calc(${dur / 60} * var(--pas) - 3px)" title="${esc(x.g.name + ' · ' + x.h)}"><b>${esc(x.g.name)}</b><span>${esc(x.h)}${x.annulee ? ' · annulée' : ''}</span></a>`;
          })
          .join('');
        return `<div class="dj-semaine__col" style="height:${haut}">${traits.join('')}${blocs}</div>`;
      })
      .join('');
    return `<div class="dj-semaine" role="grid" aria-label="Semaine">${tetes}<div class="dj-semaine__heures" style="height:${haut}">${heures.join('')}</div>${cols}</div>`;
  }

  DJ.ECRANS.planning = {
    titre,
    corps: () => barre() + (vue() === 'jour' ? vueJour() : vueSemaine())
  };

  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-choix="plan-vue"]')) return;
    S.vue = ev.detail.valeur;
    DJ.redessiner();
  });
  DJ.A.planJour = d => {
    S.jour = d.id;
    DJ.redessiner();
  };
  DJ.A.planPas = d => {
    S.jour = DJ.plus(jour(), (vue() === 'jour' ? 1 : 7) * +d.n);
    DJ.redessiner();
  };
  DJ.A.planAuj = () => {
    S.jour = '';
    DJ.redessiner();
  };
  DJ.A.planTous = () => {
    S.tous = !S.tous;
    DJ.redessiner();
  };
})();
