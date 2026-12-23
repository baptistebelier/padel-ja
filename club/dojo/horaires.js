/* Nouvelle /Dojo — dojo/horaires.js : mes disponibilités (Figma 72:502, 74:1606 et 72:1827).
   La semaine en barres : on touche un jour, on règle ses plages, et on les copie sur d'autres jours d'un coup.
   Au téléphone le jour s'ouvre dans un panneau, sur ordinateur à côté de la semaine. Puis les vacances et les
   créneaux bloqués (leurs feuilles sont dans offres.js). Données : offres.dispos [{ jour 0-6, du, au, lieu }]. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages,
    hhmm = window.REGLES.hhmmMin;
  const O = () => D.offres || {};
  const SEM = [1, 2, 3, 4, 5, 6, 0];
  const heure = s => DJ.heure(hhmm(s));
  const court = j => DJ.maj(DJ.JOURS[j].slice(0, 3));
  const minutes = l => l.reduce((n, x) => n + Math.max(0, hhmm(x.au) - hhmm(x.du)), 0);
  const plagesDe = j => (O().dispos || []).filter(x => x.jour === j).sort((a, b) => a.du.localeCompare(b.du));
  DJ.minutesSemaine = () => minutes(O().dispos || []);

  /* ---------- la semaine ---------- */
  /* de 8 h à 20 h, plus large si une plage dépasse */
  function bornes() {
    const l = O().dispos || [];
    return [
      Math.min(8, ...l.map(x => Math.floor(hhmm(x.du) / 60))),
      Math.max(20, ...l.map(x => Math.ceil(hhmm(x.au) / 60)))
    ];
  }
  function semaine() {
    const [a, b] = bornes(),
      pct = m => (((m / 60 - a) / (b - a)) * 100).toFixed(2) + '%',
      reperes = [];
    for (let h = a; h <= b; h += 4) reperes.push(h);
    const ligne = j => {
      const l = plagesDe(j),
        ouvert = R.cote.matches && J.jour === j;
      return `<button class="dj-sem__jour" type="button" data-a="jourDispo" data-j="${j}"${ouvert ? ' aria-current="true"' : ''} aria-label="${DJ.maj(DJ.JOURS[j])} : ${l.length ? l.map(x => `${heure(x.du)} à ${heure(x.au)}`).join(', ') : 'pas de cours'}"><span class="dj-sem__nom">${court(j)}</span><span class="dj-sem__piste">${
        l.length
          ? l
              .map(
                x =>
                  `<span class="dj-sem__plage" style="left:${pct(hhmm(x.du))};width:calc(${pct(hhmm(x.au))} - ${pct(hhmm(x.du))})"><span class="dj-sem__long"${/:00/.test(x.du) && /:00/.test(x.au) ? ' data-rond' : ''}>${heure(x.du).replace(/ h$/, '')} – ${heure(x.au)}</span><span class="dj-sem__court">${heure(x.du)}</span></span>`
              )
              .join('')
          : '<span class="dj-sem__vide">Pas de cours</span>'
      }</span></button>`;
    };
    const total = DJ.minutesSemaine();
    return `<section class="carte dj-sem"><div class="dj-sem__tete"><span class="ligne__textes"><h3 class="t-carte">Ma semaine</h3><span class="t-petit t-second">Touche un jour pour le changer</span></span><b class="dj-sem__total">${total ? DJ.duree(total) : '0 h'}</b></div>
      ${SEM.map(ligne).join('')}
      <div class="dj-sem__reperes" aria-hidden="true">${reperes.map(h => `<span style="left:${pct(h * 60)}">${h} h</span>`).join('')}</div>
      ${total ? '' : '<p class="t-petit t-second">Sans heures de cours, personne ne peut réserver sur ta page.</p>'}</section>`;
  }

  /* ---------- un jour ---------- */
  const J = { jour: 1, plages: [], aussi: [], touche: false };
  function ouvrirJour(j) {
    Object.assign(J, { jour: j, plages: plagesDe(j).map(x => Object.assign({}, x)), aussi: [], touche: false });
  }
  const dansLieux = l => {
    const tous = [...new Set(DJ.M.lieux().concat(l ? [l] : []))];
    return [['', 'Lieu non précisé']].concat(tous.map(x => [x, x]));
  };
  function feuille() {
    const on = J.plages.length > 0,
      n = 1 + J.aussi.length;
    return `<form class="dj-heures" data-jour-dispo>
      <label class="ligne-reglage"><span class="ligne-reglage__nom">Je donne cours ce jour</span><span class="interrupteur"><input type="checkbox" role="switch" data-dispo-on${on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>
      ${J.plages
        .map(
          (x, i) =>
            `<div class="dj-heures__plage">${DJ.champ('du' + i, 'Début', x.du, { type: 'time', requis: true })}${DJ.champ('au' + i, 'Fin', x.au, { type: 'time', requis: true })}<button class="bouton-picto" type="button" data-a="retirerPlage" data-i="${i}" aria-label="Retirer la plage de ${heure(x.du)} à ${heure(x.au)}">${P('corbeille')}</button><div class="dj-heures__lieu">${DJ.choix('lieu' + i, 'Lieu', dansLieux(x.lieu), x.lieu || '')}</div></div>`
        )
        .join('')}
      ${on ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterPlage">${P('plus')}<span class="bouton__nom">Ajouter une plage</span></button>` : ''}
      <p class="t-petit-fort">${on ? 'Mêmes heures aussi le' : 'Pas de cours non plus le'}</p>
      <div class="dj-heures__aussi">${SEM.filter(j => j !== J.jour)
        .map(
          j =>
            `<button class="dj-heures__copie" type="button" data-a="aussiLe" data-j="${j}" aria-pressed="${J.aussi.includes(j)}" aria-label="${DJ.JOURS[j]}">${court(j)}</button>`
        )
        .join('')}</div>
      <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">${n > 1 ? `Enregistrer ${n} jours` : 'Enregistrer'}</span></button></form>`;
  }
  const relever = () => {
    const f = document.querySelector('[data-jour-dispo]');
    if (!f) return;
    const v = DJ.lire(f);
    J.plages.forEach((x, i) => {
      x.du = v['du' + i] || x.du;
      x.au = v['au' + i] || x.au;
      x.lieu = v['lieu' + i] || '';
    });
  };
  const montrer = () => {
    const nom = DJ.maj(DJ.JOURS[J.jour]);
    if (R.cote.matches) return DJ.redessiner();
    // le panneau déjà ouvert garde sa place et le bouton touché garde le clavier
    const f = document.querySelector('#dj-panneau[open] [data-jour-dispo]'),
      haut = f ? f.closest('.panneau__corps').scrollTop : 0,
      b = f && f.contains(document.activeElement) ? document.activeElement.dataset : {};
    const d = DJ.panneau(nom, feuille());
    d.querySelector('.panneau__corps').scrollTop = haut;
    const meme = b.a && d.querySelector(`[data-a="${b.a}"]${b.j ? `[data-j="${b.j}"]` : ''}`);
    if (meme) meme.focus({ preventScroll: true });
  };
  const changer = f => {
    relever();
    f();
    J.touche = true;
    montrer();
  };
  DJ.A.jourDispo = d => {
    ouvrirJour(+d.j);
    montrer();
  };
  DJ.A.ajouterPlage = () =>
    changer(() => {
      const der = J.plages[J.plages.length - 1],
        lieu = der ? der.lieu : '',
        debut = der ? Math.min(hhmm(der.au) + 60, 22 * 60) : 540,
        enHeure = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      J.plages.push({ du: enHeure(debut), au: enHeure(Math.min(debut + 180, 23 * 60 + 59)), lieu });
    });
  DJ.A.retirerPlage = d => changer(() => J.plages.splice(+d.i, 1));
  DJ.A.aussiLe = d =>
    changer(() => {
      const j = +d.j;
      J.aussi = J.aussi.includes(j) ? J.aussi.filter(x => x !== j) : J.aussi.concat(j);
    });
  document.addEventListener('change', ev => {
    if (!ev.target.closest('[data-jour-dispo]')) return;
    if (!ev.target.matches('[data-dispo-on]')) {
      relever();
      J.touche = true;
      return;
    }
    const on = ev.target.checked;
    changer(() => {
      const avant = plagesDe(J.jour).map(x => Object.assign({}, x));
      J.plages = !on ? [] : avant.length ? avant : [{ du: '09:00', au: '12:00', lieu: '' }];
    });
  });
  document.addEventListener('submit', async ev => {
    if (!ev.target.matches('[data-jour-dispo]')) return;
    ev.preventDefault();
    relever();
    const l = J.plages.slice().sort((a, b) => a.du.localeCompare(b.du)),
      refus = t => window.Socle.message({ etat: 'erreur', titre: t });
    if (l.some(x => x.du >= x.au)) return refus('L’heure de fin vient avant le début');
    if (l.some((x, i) => i && x.du < l[i - 1].au)) return refus('Deux plages se chevauchent');
    const jours = [J.jour].concat(J.aussi),
      ok = await DJ.garderOffres(
        o => {
          o.dispos = (o.dispos || [])
            .filter(x => !jours.includes(x.jour))
            .concat(
              jours.flatMap(jour =>
                l.map(x => {
                  const y = Object.assign({}, x, { jour });
                  if (!y.lieu) delete y.lieu;
                  return y;
                })
              )
            );
        },
        jours.length > 1 ? `${jours.length} jours enregistrés` : `${DJ.maj(DJ.JOURS[J.jour])} enregistré`
      );
    if (ok) ouvrirJour(J.jour);
    DJ.redessiner();
  });

  /* ---------- la page ---------- */
  DJ.pageHoraires = () => {
    if (!J.touche) ouvrirJour(J.jour); // les heures ont pu changer ailleurs
    const o = O(),
      conges = (o.conges || [])
        .map((x, i) => Object.assign({ i }, x))
        .filter(x => x.au >= DJ.auj())
        .sort((a, b) => a.du.localeCompare(b.du)),
      creneaux = (o.creneaux || []).filter(c => (c.rep ? !c.jusqua || c.jusqua >= DJ.auj() : c.d >= DJ.auj())),
      ajouter = (a, titre) => R.rang({ picto: 'plus', titre, a, fleche: '' });
    return `<div class="dj-dispos">${semaine()}${
      R.cote.matches
        ? `<section class="carte dj-dispos__jour"><div class="dj-sem__tete"><h3 class="reglages__titre">${DJ.JOURS[J.jour]}</h3><span class="t-petit t-second">${J.plages.length ? DJ.duree(minutes(J.plages)) : 'Pas de cours'}</span></div>${feuille()}</section>`
        : ''
    }</div>
      ${R.bloc(
        'Vacances',
        R.rangs(
          conges
            .map(x =>
              R.rang({
                picto: 'agenda',
                titre: x.nom || 'Vacances',
                detail: `Du ${DJ.jourCourt(x.du).toLowerCase()} au ${DJ.jourCourt(x.au).toLowerCase()}`,
                a: 'nouveauConge',
                attr: ` data-i="${x.i}"`,
                fleche: 'crayon'
              })
            )
            .concat(ajouter('nouveauConge', 'Ajouter des vacances'))
        )
      )}
      ${R.bloc(
        'Créneaux bloqués',
        R.rangs(
          creneaux
            .map(c =>
              R.rang({
                picto: 'interdit',
                titre: DJ.nomCreneau(c),
                detail: `${c.rep ? 'Chaque ' + DJ.JOURS[DJ.date(c.d).getDay()] : DJ.jourLong(c.d)}, ${heure(c.du)} à ${heure(c.au)}`,
                a: 'creneau',
                attr: ` data-id="${esc(c.id)}"`,
                fleche: 'crayon'
              })
            )
            .concat(ajouter('nouveauCreneau', 'Bloquer un créneau'))
        )
      )}`;
  };
})();
