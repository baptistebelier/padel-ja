/* Nouvelle /Pista — pista/pointage.js : le pointage des joueurs (maquette Figma 21:744) et la télécommande
   de l'écran TV (21:864). Pointage : un toucher par joueur arrivé (convoc/joueur) ; les deux là = paire présente.
   TV : ce que montre l'écran du club (display/set : tv, rotate, ticker). */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc;
  const S = (PI.S.pointage = { q: '' });

  const carte = x => {
    const n = x.j.filter(Boolean).length,
      [genre, mot] = n === 2 ? ['reussi', 'Arrivée'] : n === 1 ? ['attention', 'Un joueur sur deux'] : ['', 'Attendue'];
    return `<div class="pi-paire${n === 2 ? ' pi-paire--la' : ''}"><div class="pi-paire__tete"><span class="t-corps-fort">${esc(M.nomPaire(x.id))}</span><span class="etiquette${genre ? ' etiquette--' + genre : ''}">${mot}</span></div><div class="pi-paire__joueurs">${[
      x.p.p1,
      x.p.p2
    ]
      .map(
        (j, k) =>
          `<button class="pi-joueur${x.j[k] ? ' pi-joueur--la' : ''}" type="button" data-a="pointer" data-id="${esc(x.id)}" data-j="${k}" aria-pressed="${!!x.j[k]}">${x.j[k] ? P('cocher') : P('horloge')}<span>${esc(PI.nomComplet(j))}</span></button>`
      )
      .join('')}</div></div>`;
  };

  PI.ECRANS.pointage = {
    tournoi: true,
    titre: () => {
      const p = M.pointage();
      return ['Pointage', p ? `${p.la} arrivés sur ${p.tous}` : ''];
    },
    outils: () => PI.outilsTournoi(),
    corps: () => {
      const p = M.pointage();
      if (!p)
        return PI.etat(
          'pointage',
          'Pas encore de convocations',
          'Le pointage s’ouvre une fois les heures de convocation calculées.'
        );
      const q = PI.plat(S.q);
      const garde = x =>
        !q || PI.plat(M.nomPaire(x.id) + ' ' + PI.nomComplet(x.p.p1) + ' ' + PI.nomComplet(x.p.p2)).includes(q);
      const blocs = p.groupes
        .map(g => ({ g, l: g.paires.filter(garde) }))
        .filter(b => b.l.length)
        .map(
          b =>
            `<h2 class="pi-section">Convoqués à ${esc(PI.heure(b.g.heure))}</h2><div class="pi-paires">${b.l.map(carte).join('')}</div>`
        )
        .join('');
      return `<label class="recherche pi-recherche"><span class="lecteur">Rechercher un joueur</span>${P('recherche')}<input type="search" placeholder="Rechercher un joueur" value="${esc(S.q)}" data-recherche-pointage autocomplete="off"></label>${
        blocs || PI.etat('recherche', 'Personne à ce nom', 'Essaie avec une autre orthographe.')
      }`;
    }
  };
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-pointage]')) return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    PI.dessiner();
    const c = document.querySelector('[data-recherche-pointage]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
  PI.A.pointer = d => {
    const p = M.paire(d.id),
      j = p && (+d.j ? p.p2 : p.p1),
      x = M.pointage()
        .groupes.flatMap(g => g.paires)
        .find(y => y.id === d.id),
      la = !(x && x.j[+d.j]);
    D.agir('convoc/joueur', { id: d.id, j: +d.j, v: la }).then(() =>
      la
        ? PI.fait(`${PI.nomComplet(j)} est là`, '')
        : window.Socle.message({ etat: 'info', titre: `${PI.nomComplet(j)} n’est plus pointé`, duree: 3000 })
    );
  };

  /* ---------- la télécommande TV ---------- */
  const VUES = [
    ['live', 'jouer', 'Terrains en direct'],
    ['schedule', 'agenda', 'Programme'],
    ['bracket', 'tableau', 'Tableau final'],
    ['classif', 'filtre', 'Tableau de classement'],
    ['poules', 'groupe', 'Poules'],
    ['standings', 'trophee', 'Classement'],
    ['draw', 'echange', 'Tirage au sort'],
    ['info', 'info', 'Fiche du tournoi'],
    ['stats', 'statistiques', 'Stats du club'],
    ['month', 'club', 'Tournois du mois']
  ];
  const FONDS = [
    ['green', 'Vert, à incruster'],
    ['blue', 'Bleu, à incruster'],
    ['transparent', 'Transparent, pour OBS']
  ];
  /* les vues qui défilent ; un réglage d'avant le tableau de classement le montre après le tableau final */
  const defilent = d => {
    const l = d.rotateViews || ['bracket', 'poules', 'schedule', 'live', 'standings'];
    return !d.rotateV2 && l.includes('bracket') && !l.includes('classif')
      ? l.flatMap(v => (v === 'bracket' ? ['bracket', 'classif'] : [v]))
      : l;
  };
  const interrupteur = (attrs, coche) =>
    `<span class="interrupteur"><input type="checkbox" role="switch" ${attrs}${coche ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span>`;
  const liste = (nom, reglage, options, choisi) =>
    `<label class="champ"><span class="champ__nom">${nom}</span><span class="champ__boite"><select class="champ__saisie" data-tv-reglage="${reglage}">${options
      .map(([v, n]) => `<option value="${esc(v)}"${v === choisi ? ' selected' : ''}>${esc(n)}</option>`)
      .join('')}</select></span></label>`;
  let ouvert = false; // la liste reste ouverte quand l'écran se redessine
  document.addEventListener('toggle', ev => ev.target.matches('.pi-tv-defile') && (ouvert = ev.target.open), true);
  const defilement = d =>
    `<div class="reglages"><label class="ligne-reglage">${P('recharger')}<span class="ligne-reglage__nom">Faire défiler les vues</span>${interrupteur('data-rotation-tv', d.rotate)}</label></div>
      <details class="carte pi-tv-defile"${ouvert ? ' open' : ''}><summary>Vues qui défilent, ${d.rotateSec || 20} secondes chacune</summary>${VUES.filter(
        ([v]) => v !== 'draw'
      )
        .map(
          ([v, , n]) =>
            `<label class="case"><input type="checkbox" data-defile="${v}"${defilent(d).includes(v) ? ' checked' : ''}>${n}</label>`
        )
        .join(
          ''
        )}<label class="champ"><span class="champ__nom">Secondes par vue</span><span class="champ__boite"><input class="champ__saisie" type="number" inputmode="numeric" min="5" max="300" data-tv-reglage="rotateSec" value="${d.rotateSec || 20}"></span></label></details>`;
  /* le bandeau de score à poser sur une vidéo en direct */
  const stream = d => {
    const l = D.T.matches
      .filter(m => ['live', 'ready'].includes((D.R[m.id] || {}).state) || m.id === d.stream)
      .sort((x, y) => x.num - y.num)
      .map(m => [
        m.id,
        `M${m.num} · ${M.cote(m, 'A')} contre ${M.cote(m, 'B')}${m.court ? ' · ' + M.nomTerrain(m.court) : ''}`
      ]);
    return `<h2 class="pi-section">Score pour un stream</h2><div class="carte pi-tv-stream">${liste('Match filmé', 'stream', [['', 'Aucun']].concat(l), d.stream || '')}${liste('Fond du bandeau', 'overlay', FONDS, d.overlay || 'green')}</div>`;
  };
  PI.ECRANS.tv = {
    tournoi: true,
    titre: () => ['Écran TV', 'Ce que voit le public'],
    corps: () => {
      const d = D.T.display || {};
      const vue = d.rotate ? 'rotate' : d.tv;
      return `<div class="pi-tv-vues" role="radiogroup" aria-label="Vue de l’écran">${VUES.map(
        ([v, p, n]) =>
          `<button class="pi-tv-vue" type="button" role="radio" aria-checked="${vue === v}" data-a="vueTv" data-vue="${v}">${P(p)}<span>${n}</span></button>`
      ).join('')}</div>
      ${defilement(d)}
      <h2 class="pi-section">Message défilant</h2>
      <form class="pi-ticker" data-form="ticker"><label class="champ"><span class="champ__nom">Texte en bas de l’écran</span><span class="champ__boite"><input class="champ__saisie" name="ticker" maxlength="140" value="${esc(d.ticker || '')}" placeholder="Ex. : remise des prix à 19 h au bar"></span></label><button class="bouton bouton--principal" type="submit">Afficher</button></form>
      ${stream(d)}
      ${PI.adresses()}`;
    }
  };
  const regler = p => D.agir('display/set', p).catch(() => {});
  PI.A.vueTv = d =>
    D.agir('display/set', { tv: d.vue, rotate: false }).then(() =>
      window.Socle.message({ etat: 'reussi', titre: 'L’écran change de vue', duree: 2500 })
    );
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.matches('[data-rotation-tv]')) regler({ rotate: el.checked });
    else if (el.matches('[data-defile]')) {
      const l = [...el.closest('details').querySelectorAll('[data-defile]:checked')].map(x => x.dataset.defile);
      if (l.length) return regler({ rotateViews: l, rotateV2: true });
      el.checked = true;
      window.Socle.message({ etat: 'info', titre: 'Garde au moins une vue' });
    } else if (el.matches('[data-tv-reglage]')) {
      const k = el.dataset.tvReglage;
      if (k === 'rotateSec') regler({ rotateSec: Math.min(300, Math.max(5, +el.value || 20)) });
      else regler({ [k]: el.value || null });
    }
  });
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('[data-form="ticker"]')) return;
    ev.preventDefault();
    const v = ev.target.ticker.value.trim();
    D.agir('display/set', { ticker: v }).then(() =>
      window.Socle.message({ etat: 'reussi', titre: v ? 'Message affiché' : 'Message retiré', duree: 2500 })
    );
  });
})();
