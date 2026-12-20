/* Nouvelle /Dojo — dojo/3-planning.js : Planning (Figma « Planning · jour » 19:500, « Planning · semaine » 30:3467,
   « Ordinateur · Planning » 20:1872, « · jour » 32:7182, « · mois » 32:7407).
   Les vues, la semaine et le jour choisis restent ceux de l'appli (S.pl.v, S.pl.w, S.pl.j, actions coVue, coWeek,
   coJour, coJourOpen, coMois) ; les séances viennent de coSessions, les créneaux et tournois de crAffDu. */
(function () {
  const P = DJ.P;
  const MOIS = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ];
  const JC = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const hTxt = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const debut = x => hMin(hAt(x.g, x.d));
  const fin = x => debut(x) + durMin(durAt(x.g, x.d));
  const lieu = x => (x.g.loc || {})[x.d] || x.g.defLoc || 'En salle';
  const nbEl = x => coStu(x.g).length;
  const indiv = x => nbEl(x) <= 1 || x.g.once;
  const court = n =>
    String(n || '')
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  /* le lundi de la semaine d'une date */
  const lundiDe = d => isoIn(-((new Date(d + 'T12:00').getDay() + 6) % 7), d);
  const vue = () => (S.pl.v === 'jour' || S.pl.v === 'mois' ? S.pl.v : 'semaine');
  const leJour = () => S.pl.j || TODAY;
  const lundi = () => (vue() === 'jour' ? lundiDe(leJour()) : monday(S.pl.w));
  S.djPl = S.djPl || { ann: true, tour: true, libres: false };

  /* les filtres de l'ordinateur : annulées, tournois, plages libres */
  A.djPlFiltre = d => {
    S.djPl[d.k] = !S.djPl[d.k];
    render(true);
  };
  /* au téléphone, flèches de la bande des jours : une semaine plus tôt ou plus tard (le jour choisi suit) */
  A.djPlSemaine = d => {
    if (vue() === 'jour') A.coJour({ n: 7 * +d.n });
    else A.coWeek({ n: d.n });
  };

  const seances = (a, b) => coSessions(a, b, '', 1).filter(x => S.djPl.ann || !isCx(x.g, x.d));
  const creneaux = d => (typeof crAffDu === 'function' ? crAffDu(d) : []).filter(x => S.djPl.tour || !x.pista);

  /* la séance « à l'affiche » : celle en cours ou la prochaine du jour (en couleur principale) */
  const vedette = () => {
    const n = new Date(),
      t = n.getHours() * 60 + n.getMinutes(),
      l = coSessions(TODAY, TODAY, 'me', 1).filter(x => !isCx(x.g, x.d));
    const x = l.find(y => debut(y) <= t && t < fin(y)) || l.find(y => debut(y) > t);
    return x ? sesKey(x.g, x.d) : '';
  };

  /* ---------- étiquettes d'une séance : bilan à écrire, annulée ---------- */
  const etiquettes = x => {
    if (isCx(x.g, x.d)) return `<span class="etiquette etiquette--neutre">${P('horloge')}Annulée</span>`;
    if (x.d < TODAY || (x.d === TODAY && fin(x) <= new Date().getHours() * 60 + new Date().getMinutes()))
      if (!(x.s && (x.s.recap || x.s.noRecap)))
        return `<span class="etiquette etiquette--attention">${P('attention')}Bilan à écrire</span>`;
    return '';
  };

  /* ---------- la bande des jours (téléphone) ---------- */
  function bandeJours() {
    const l = lundi(),
      act = vue() === 'jour' ? leJour() : '';
    return `<div class="dj-bande"><button class="bouton-picto bouton-picto--plat" type="button" data-a="djPlSemaine" data-n="-1" aria-label="Semaine précédente">${P('gauche')}</button><div class="dj-bande__jours" role="group" aria-label="Jours de la semaine">${Array.from(
      { length: 7 },
      (_, i) => {
        const d = isoIn(i, l),
          n = coSessions(d, d, '', 1).filter(x => !isCx(x.g, x.d)).length;
        return `<button class="jour-sem${d === TODAY ? ' dj-auj' : ''}" type="button" data-a="coJourOpen" data-d="${d}"${act === d ? ' aria-pressed="true"' : ''}${n ? ' data-seance' : ''} aria-label="${JC[i]} ${+d.slice(8)}${n ? ', ' + plural(n, 'séance') : ''}"><span class="jour-sem__nom">${JC[i]}</span><span class="jour-sem__num">${+d.slice(8)}</span></button>`;
      }
    ).join(
      ''
    )}</div><button class="bouton-picto bouton-picto--plat" type="button" data-a="djPlSemaine" data-n="1" aria-label="Semaine suivante">${P('droite')}</button></div>`;
  }

  /* au téléphone, en semaine : la semaine affichée et ses flèches (les jours sont en tête de grille) */
  const navSemaine = l => {
    const b = isoIn(6, l),
      t =
        l.slice(5, 7) === b.slice(5, 7)
          ? `${+l.slice(8)} – ${+b.slice(8)} ${MOIS[+b.slice(5, 7) - 1]}`
          : `${+l.slice(8)} ${MOIS[+l.slice(5, 7) - 1].slice(0, 4)}. – ${+b.slice(8)} ${MOIS[+b.slice(5, 7) - 1].slice(0, 4)}.`;
    return `<div class="dj-bande"><button class="bouton-picto bouton-picto--plat" type="button" data-a="djPlSemaine" data-n="-1" aria-label="Semaine précédente">${P('gauche')}</button><span class="dj-bande__titre">${t}</span><button class="bouton-picto bouton-picto--plat" type="button" data-a="djPlSemaine" data-n="1" aria-label="Semaine suivante">${P('droite')}</button></div>`;
  };

  /* ---------- la vue Jour en liste (téléphone) ---------- */
  function jourListe() {
    const d = leJour(),
      l = seances(d, d),
      cr = creneaux(d),
      lignes = l
        .map(x => ({ du: debut(x), h: ligneSeance(x) }))
        .concat(
          cr.map(c => ({
            du: c.du,
            h: `<button class="ligne dj-ligne-creneau" type="button" ${c.pista ? `data-a="open" data-v="post" data-id="${c.c.id}"` : `data-a="crEdit" data-id="${c.c.id}" data-d="${d}"`}><span class="dj-heure">${hTxt(c.du).replace(/ 00$/, '')}</span><span class="ligne__textes"><span class="ligne__titre">${DJ.esc(crNom(c.c))}</span><span class="ligne__detail">${hTxt(c.du)} – ${hTxt(c.au)} · ${DJ.esc(c.pista ? 'Tournoi' : crType(c.c.type).nom)}</span></span>${P('droite', 'ligne__chevron')}</button>`
          }))
        )
        .sort((a, b) => a.du - b.du)
        .map(x => x.h);
    return lignes.length
      ? `<div class="liste">${lignes.join('')}</div>`
      : `<div class="dj-carte">${DJ.etat('agenda', d === TODAY ? 'Pas de séance aujourd’hui' : 'Pas de séance ce jour-là', 'Pose une séance, elle apparaîtra ici.')}</div>`;
  }
  function ligneSeance(x) {
    const cx = isCx(x.g, x.d),
      n = nbEl(x);
    return `<a class="ligne${cx ? ' dj-annulee' : ''}" href="#" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}"><span class="dj-heure">${hTxt(debut(x)).replace(/ 00$/, '')}</span><span class="ligne__textes"><span class="ligne__titre">${DJ.esc(x.g.name)}</span><span class="ligne__detail">${indiv(x) ? 'Individuelle' : plural(n, 'élève')} · ${DJ.esc(lieu(x))}</span>${etiquettes(x)}</span>${P('droite', 'ligne__chevron')}</a>`;
  }

  /* ---------- la grille (semaine, et jour sur ordinateur) ---------- */
  function grille(jours) {
    const parJour = jours.map(d => {
        const b = seances(d, d).map(x => ({ x, du: debut(x), au: fin(x) })),
          c = creneaux(d).map(c => ({ c, du: c.du, au: c.au }));
        coPlace(b.concat(c));
        return { d, b, c };
      }),
      bornes = parJour.flatMap(j => j.b.concat(j.c).flatMap(o => [o.du, o.au])),
      lo = Math.floor(Math.min(9 * 60, ...bornes) / 60),
      hi = Math.ceil(Math.max(21 * 60, ...bornes) / 60),
      haut = m => `calc(var(--dj-h) * ${(m - lo * 60) / 60})`,
      place = (o, i) =>
        `top:${haut(o.du)};height:calc(${haut(o.au)} - ${haut(o.du)} - 2px);left:calc(100% / ${jours.length} * ${i} + 100% / ${jours.length} * ${o.lane} / ${o.nb} + 2px);width:calc(100% / ${jours.length} * ${o.span} / ${o.nb} - 4px)`,
      large = jours.length === 1,
      ved = vedette(),
      lignes = Array.from(
        { length: hi - lo + 1 },
        (_, k) => `<div class="dj-grille__h" style="top:${haut((lo + k) * 60)}"><span>${lo + k} h</span></div>`
      ).join(''),
      libres =
        S.djPl.libres && typeof coLibre === 'function'
          ? jours
              .map((d, i) =>
                coLibre(d)
                  .map(
                    p =>
                      `<div class="dj-libre" style="${place({ du: p.du, au: p.au, lane: 0, nb: 1, span: 1 }, i)}"><span>Libre</span></div>`
                  )
                  .join('')
              )
              .join('')
          : '',
      blocs = parJour
        .map(
          ({ d, b, c }, i) =>
            b
              .map(o => {
                const x = o.x,
                  cx = isCx(x.g, x.d),
                  cl = cx ? 'annule' : sesKey(x.g, x.d) === ved ? 'vedette' : indiv(x) ? 'indiv' : 'groupe';
                return `<button class="dj-bloc dj-bloc--${cl}" type="button" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}" style="${place(o, i)}" aria-label="${DJ.esc(x.g.name)}, ${JC[(new Date(d + 'T12:00').getDay() + 6) % 7]} ${+d.slice(8)} à ${hTxt(o.du)}${cx ? ', annulée' : ''}"><span class="dj-bloc__nom">${DJ.esc(x.g.name)}</span><span class="dj-bloc__court" aria-hidden="true">${court(x.g.name)}</span><span class="dj-bloc__detail">${hTxt(o.du)}${large ? ' – ' + hTxt(o.au) + ' · ' + (indiv(x) ? 'Individuelle' : plural(nbEl(x), 'élève')) : ''} · ${DJ.esc(lieu(x).replace(/^Salle /, 'S'))}</span>${
                  large && !cx
                    ? `<span class="dj-bloc__eleves">${coStu(x.g)
                        .slice(0, 6)
                        .map(k => DJ.esc(svName(k)))
                        .join(', ')}</span>`
                    : ''
                }</button>`;
              })
              .join('') +
            c
              .map(o => {
                const t = o.pista ? 'Tournoi' : crType(o.c.type).nom;
                return `<button class="dj-bloc dj-bloc--${o.pista ? 'tournoi' : 'creneau'}" type="button" ${o.pista ? `data-a="open" data-v="post" data-id="${o.c.id}"` : `data-a="crEdit" data-id="${o.c.id}" data-d="${d}"`} style="${place(o, i)}" aria-label="${DJ.esc(crNom(o.c))}, ${DJ.esc(t)}, de ${hTxt(o.du)} à ${hTxt(o.au)}"><span class="dj-bloc__nom">${DJ.esc(crNom(o.c))}</span><span class="dj-bloc__court" aria-hidden="true">${court(crNom(o.c))}</span><span class="dj-bloc__detail">${o.pista ? 'Dès ' + hTxt(o.du) : hTxt(o.du)}</span></button>`;
              })
              .join('')
        )
        .join(''),
      maint = (() => {
        const i = jours.indexOf(TODAY),
          n = new Date(),
          t = n.getHours() * 60 + n.getMinutes();
        return i < 0 || t < lo * 60 || t > hi * 60
          ? ''
          : `<div class="dj-maintenant" style="top:${haut(t)};left:calc(100% / ${jours.length} * ${i});width:calc(100% / ${jours.length})" aria-hidden="true"></div>`;
      })(),
      tete =
        jours.length > 1
          ? `<div class="dj-grille__tete">${jours.map((d, i) => `<button class="dj-grille__jour${d === TODAY ? ' dj-auj' : ''}" type="button" data-a="coJourOpen" data-d="${d}"><span>${JC[i]}</span> <b>${+d.slice(8)}</b></button>`).join('')}</div>`
          : '';
    return `<div class="dj-grille${large ? ' dj-grille--jour' : ''}" style="--dj-n:${jours.length}">${tete}<div class="dj-grille__corps" style="height:calc(var(--dj-h) * ${hi - lo} + 1.5rem)"><div class="dj-grille__heures">${lignes}</div><div class="dj-grille__zone">${libres}${blocs}${maint}</div></div></div>`;
  }

  /* ---------- la vue Mois (ordinateur) ---------- */
  function mois() {
    const base = new Date(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1 + (S.pl.m || 0), 1),
      an = base.getFullYear(),
      m = base.getMonth(),
      premier = an + '-' + String(m + 1).padStart(2, '0') + '-01',
      dernier = isoIn(new Date(an, m + 1, 0).getDate() - 1, premier),
      l = seances(premier, dernier),
      depart = lundiDe(premier),
      cases = [];
    for (let d = depart; d <= dernier || cases.length % 7; d = isoIn(1, d)) {
      const ici = l.filter(x => x.d === d),
        hors = d.slice(5, 7) !== premier.slice(5, 7);
      cases.push(
        `<button class="dj-mois__jour${hors ? ' dj-hors' : ''}${d === TODAY ? ' dj-auj' : ''}" type="button" data-a="coJourOpen" data-d="${d}" aria-label="${+d.slice(8)} ${MOIS[+d.slice(5, 7) - 1]}, ${plural(ici.length, 'séance')}"><span class="dj-mois__num">${+d.slice(8)}</span>${ici
          .slice(0, 3)
          .map(
            x =>
              `<span class="dj-mois__ev${isCx(x.g, x.d) ? ' dj-annulee' : ''}">${hTxt(debut(x)).replace(/ 00$/, '')} ${DJ.esc(x.g.name)}</span>`
          )
          .join('')}${ici.length > 3 ? `<span class="dj-mois__plus">+${ici.length - 3}</span>` : ''}</button>`
      );
    }
    return `<div class="dj-mois"><div class="dj-mois__tete">${JC.map(j => `<span>${j}</span>`).join('')}</div><div class="dj-mois__grille">${cases.join('')}</div></div>`;
  }

  /* ---------- la page ---------- */
  DJ.V.planning = () => {
    const v = vue(),
      large = DJ.large();
    if (!large && v === 'mois') S.pl.v = 'semaine';
    const l = lundi(),
      jours = Array.from({ length: 7 }, (_, i) => isoIn(i, l)),
      outils = large
        ? `<div class="dj-outils"><div class="segments dj-vues" role="radiogroup" aria-label="Vue du planning">${[
            ['jour', 'Jour'],
            ['semaine', 'Semaine'],
            ['mois', 'Mois']
          ]
            .map(
              ([k, n]) =>
                `<button class="segment" type="button" role="radio" aria-checked="${v === k}" data-a="coVue" data-k="${k}">${n}</button>`
            )
            .join('')}</div><span class="dj-outils__vide"></span><div class="filtres">${[
            ['ann', 'Annulées'],
            ['tour', 'Tournois'],
            ['libres', 'Plages libres']
          ]
            .map(
              ([k, n]) =>
                `<button class="filtre" type="button" aria-pressed="${!!S.djPl[k]}" data-a="djPlFiltre" data-k="${k}">${P('cocher')}${n}</button>`
            )
            .join(
              ''
            )}</div><button class="bouton-picto" type="button" data-a="${v === 'jour' ? 'coJour' : v === 'mois' ? 'coMois' : 'coWeek'}" data-n="-1" aria-label="Précédent">${P('gauche')}</button><button class="bouton-picto" type="button" data-a="${v === 'jour' ? 'coJour' : v === 'mois' ? 'coMois' : 'coWeek'}" data-n="1" aria-label="Suivant">${P('droite')}</button></div>`
        : `<div class="segments" role="radiogroup" aria-label="Vue du planning">${[
            ['jour', 'Jour'],
            ['semaine', 'Semaine']
          ]
            .map(
              ([k, n]) =>
                `<button class="segment" type="button" role="radio" aria-checked="${(v === 'mois' ? 'semaine' : v) === k}" data-a="coVue" data-k="${k}">${n}</button>`
            )
            .join('')}</div>${v === 'jour' ? bandeJours() : navSemaine(l)}`,
      corps =
        v === 'mois'
          ? mois()
          : v === 'jour'
            ? large
              ? `<div class="dj-carte dj-planche">${grille([leJour()])}</div>`
              : jourListe()
            : `<div class="dj-carte dj-planche">${grille(jours)}</div>`;
    return `<div class="dj-page dj-planning">${outils}${corps}</div>${large ? '' : `<button class="bouton bouton--principal dj-flottant" type="button" data-a="u2New">${P('plus')}<span class="bouton__nom">Séance</span></button>`}`;
  };

  /* titre : la semaine (ou le jour, ou le mois) et son résumé */
  DJ.T.planning = () => {
    const v = vue();
    if (!DJ.large()) {
      const d = v === 'jour' ? leJour() : lundi();
      return ['Planning', MOIS[+d.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase())];
    }
    if (v === 'mois') {
      const b = new Date(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1 + (S.pl.m || 0), 1);
      return [MOIS[b.getMonth()] + ' ' + b.getFullYear(), ''];
    }
    const a = v === 'jour' ? leJour() : lundi(),
      b = v === 'jour' ? a : isoIn(6, a),
      l = coSessions(a, b, '', 1).filter(x => !isCx(x.g, x.d)),
      h = l.reduce((s, x) => s + durMin(durAt(x.g, x.d)), 0),
      titre =
        v === 'jour'
          ? `${['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][new Date(a + 'T12:00').getDay()]} ${+a.slice(8)} ${MOIS[+a.slice(5, 7) - 1]}`
          : a.slice(5, 7) === b.slice(5, 7)
            ? `${+a.slice(8)} – ${+b.slice(8)} ${MOIS[+b.slice(5, 7) - 1]}`
            : `${+a.slice(8)} ${MOIS[+a.slice(5, 7) - 1]} – ${+b.slice(8)} ${MOIS[+b.slice(5, 7) - 1]}`;
    return [titre, `${plural(l.length, 'séance')} · ${hTxt(h)}`];
  };
  render();
})();
