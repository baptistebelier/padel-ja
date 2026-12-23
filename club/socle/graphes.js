/* Socle — graphes.js : les graphiques communs à /Dojo et /Pista (22/12/2026). Rien que du SVG et du CSS.
   courbe : une période devant, la précédente en pointillés derrière · colonnes : une valeur par mois ou par jour ·
   barres : une valeur par famille. Chaque graphique dit aussi son résultat en toutes lettres (lecteur d'écran). */
(function () {
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const nb = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
  /* au-dessus d'une colonne étroite : « 1,2 k » plutôt que « 1 234,5 » ; la valeur exacte reste dite au lecteur d'écran */
  const nbCourt = v => (v >= 1000 ? `${nb(v / 1000)} k` : v >= 10 ? nb(Math.round(v)) : nb(v));
  const J = 86400000;
  const jour = s => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };

  /* ---------- la saison sportive : du 1er septembre au 31 août ---------- */
  const saisonDe = s => (+s.slice(5, 7) >= 9 ? +s.slice(0, 4) : +s.slice(0, 4) - 1);
  const saison = an => ({ an, du: `${an}-09-01`, au: `${an + 1}-08-31`, nom: `${an}-${an + 1}` });
  /* total cumulé, jour après jour : points [{ d, v }] ; la courbe s'arrête à « fin » */
  function cumul(an, points, fin) {
    const s = saison(an),
      t0 = jour(s.du),
      n = Math.round((jour(fin < s.au ? fin : s.au) - t0) / J) + 1;
    if (n <= 0) return [];
    const t = Array(n).fill(0);
    points.forEach(p => {
      const i = Math.round((jour(p.d) - t0) / J);
      if (i >= 0 && i < n) t[i] += p.v;
    });
    for (let i = 1; i < n; i++) t[i] += t[i - 1];
    return t;
  }
  const MOIS_SAISON = ['sept.', 'nov.', 'janv.', 'mars', 'mai', 'juil.'];

  const carte = (titre, corps, tete = '') =>
    `<section class="carte graphe"><div class="graphe__tete"><h3 class="t-carte">${esc(titre)}</h3>${tete}</div>${corps}</section>`;

  /* o : { titre, mot, ici, avant (tableaux cumulés), n (nombre de jours), reperes, noms: [ici, avant], quand } */
  function courbe(o) {
    const a = o.ici,
      b = o.avant.some(Boolean) ? o.avant : [],
      mot = o.mot || '',
      max = Math.max(1, ...a, ...b),
      x = i => (o.n > 1 ? (i / (o.n - 1)) * 300 : 0),
      y = v => 116 - (v / max) * 108,
      trace = t => t.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''),
      fin = a.length ? a[a.length - 1] : 0,
      alors = b.length && a.length ? b[Math.min(a.length, b.length) - 1] : 0,
      e = Math.round((fin - alors) * 10) / 10,
      phrase = !b.length
        ? `Rien à comparer ${o.quand}`
        : e
          ? `${nb(Math.abs(e))}${mot} de ${e > 0 ? 'plus' : 'moins'} qu’à la même date ${o.quand}`
          : `Autant qu’à la même date ${o.quand}`;
    return carte(
      o.titre,
      `<p class="t-petit t-second">${esc(phrase)}</p>
      <div class="courbe" role="img" aria-label="${esc(`${o.titre} : ${nb(fin)}${mot}. ${phrase}.`)}"><span class="courbe__max">${nb(max)}${mot}</span><svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path class="courbe__sol" d="M0 116H300"/>${b.length ? `<path class="courbe__avant" d="${trace(b)}"/>` : ''}${a.length ? `<path class="courbe__aire" d="${trace(a)}L${x(a.length - 1).toFixed(1)} 116L0 116Z"/><path class="courbe__ici" d="${trace(a)}"/>` : ''}</svg>${a.length ? `<i class="courbe__point" style="left:${(x(a.length - 1) / 3).toFixed(2)}%;top:${((y(fin) / 120) * 100).toFixed(2)}%"></i>` : ''}</div>
      <div class="courbe__reperes" aria-hidden="true">${o.reperes.map(r => `<span>${esc(r)}</span>`).join('')}</div>
      <div class="courbe__legende"><span><i></i>${esc(o.noms[0])}</span>${b.length ? `<span><i class="courbe__trait-avant"></i>${esc(o.noms[1])}</span>` : ''}</div>`,
      `<b class="graphe__total">${nb(fin)}${mot}</b>`
    );
  }
  /* la courbe d'une saison, comparée à celle d'avant */
  const courbeSaison = (titre, mot, an, points, avant, auj) =>
    courbe({
      titre,
      mot,
      ici: cumul(an, points, auj),
      avant: cumul(an - 1, avant, saison(an - 1).au),
      n: 366,
      reperes: MOIS_SAISON,
      noms: [`Saison ${saison(an).nom}`, saison(an - 1).nom],
      quand: 'la saison d’avant'
    });

  /* l : [[nom, valeur, détail]] ; la plus haute ressort */
  function colonnes(titre, l, o = {}) {
    const max = Math.max(1, ...l.map(x => x[1])),
      dit = l
        .filter(x => x[1])
        .map(x => `${x[0]} : ${nb(x[1])}`)
        .join(', ');
    return carte(
      titre,
      `<div class="colonnes" role="img" aria-label="${esc(`${titre}. ${dit || 'Rien pour l’instant'}.`)}">${l
        .map(
          ([nom, v]) =>
            `<div class="colonnes__une"${v && v === max ? ' data-max' : ''}><b>${v ? nbCourt(v) : ''}</b><i style="--h:${Math.round((100 * v) / max)}%"></i><span>${esc(nom)}</span></div>`
        )
        .join('')}</div>${o.note ? `<p class="t-petit t-second">${esc(o.note)}</p>` : ''}`
    );
  }
  function barres(titre, l, o = {}) {
    const max = Math.max(1, ...l.map(x => x[1]));
    return carte(
      titre,
      l.length
        ? `<div class="pile">${l
            .map(
              ([nom, v, detail]) =>
                `<div class="progression"><div class="progression__tete"><span>${esc(nom)}</span><span>${esc(detail == null ? nb(v) + (o.mot || '') : detail)}</span></div><div class="progression__piste" aria-hidden="true"><span style="--v: ${Math.round((100 * v) / max)}%"></span></div></div>`
            )
            .join('')}</div>${o.note ? `<p class="t-petit t-second">${esc(o.note)}</p>` : ''}`
        : `<p class="t-petit t-second">${esc(o.vide || 'Rien pour l’instant.')}</p>`
    );
  }
  window.GRAPHES = { nb, saisonDe, saison, courbe, courbeSaison, colonnes, barres };
})();
