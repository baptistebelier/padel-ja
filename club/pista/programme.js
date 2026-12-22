/* Nouvelle /Pista — pista/programme.js : la programmation (maquettes Figma 21:609, 40:3730, 40:3870, 40:3965,
   40:4020, 40:4082 au téléphone ; grille de 23:1400 sur ordinateur et iPad).
   Téléphone : toucher un match = ses actions (lancer, score, changer de terrain, avancer / reculer, échanger).
   Ordinateur et iPad : la grille terrains × heures, glisser un match sur une case (schedule/move) ou sur un autre
   match (schedule/swap). Les horaires viennent du moteur (Engine.timeline). */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    E = window.Engine,
    esc = PI.esc;
  const S = (PI.S.programme = { vue: 'heure' });

  /* ---------- la carte d'un match ---------- */
  PI.carteMatch = (m, avecTerrain) => {
    const et = M.etat(m),
      rep = M.repos(m),
      genre = et === 'done' ? 'fait' : et === 'live' ? 'direct' : rep ? 'alerte' : '';
    const signe = et === 'done' ? P('cocher') : et === 'live' ? P('jouer') : rep ? P('attention') : '';
    const qui = et === 'done' || et === 'live' ? M.cote(m, 'A') : `${M.cote(m, 'A')}`;
    return `<button class="pi-match${genre ? ' pi-match--' + genre : ''}" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}" draggable="${et !== 'done' && et !== 'live'}" data-glisser="${esc(m.id)}"><span class="pi-match__tete"><b>M${m.num}${avecTerrain && m.court ? ' · ' + esc(M.sigleTerrain(m.court)) : ''}</b>${signe}</span><span class="pi-match__qui">${esc(qui)}</span>${
      et === 'done' || et === 'live' ? '' : `<span class="pi-match__qui pi-match__qui--b">${esc(M.cote(m, 'B'))}</span>`
    }</button>`;
  };

  /* ---------- téléphone ---------- */
  function parHeure() {
    const l = M.programme();
    if (!l.length)
      return PI.etat('agenda', 'Rien de programmé', 'La programmation se fait sur ordinateur ou iPad, en un geste.');
    return l
      .map(
        c =>
          `<h2 class="pi-section">${esc(PI.heure(c.h))}</h2><div class="pi-creneau">${c.ms.map(m => PI.carteMatch(m, true)).join('')}</div>`
      )
      .join('');
  }
  function parTerrain() {
    const tl = M.horaires();
    return D.T.courts
      .map(c => {
        const ms = D.T.matches.filter(m => m.court === c.id && M.reel(m)).sort((a, b) => a.order - b.order);
        return `<h2 class="pi-section">${esc(c.name)}</h2>${
          ms.length
            ? `<div class="liste">${ms
                .map(
                  m =>
                    `<button class="ligne" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}"><span class="pi-heure">${esc(PI.heure((tl[m.id] || {}).start))}</span><span class="ligne__textes"><span class="ligne__titre">M${m.num} · ${esc(M.cote(m, 'A'))}</span><span class="ligne__detail">${esc(M.cote(m, 'B'))}</span></span>${
                      M.etat(m) === 'done'
                        ? P('cocher')
                        : M.etat(m) === 'live'
                          ? `<span class="etiquette etiquette--erreur">En cours</span>`
                          : P('droite', 'ligne__chevron')
                    }</button>`
                )
                .join('')}</div>`
            : `<p class="t-petit t-second">Aucun match sur ce terrain.</p>`
        }`;
      })
      .join('');
  }
  PI.ECRANS.programme = {
    tournoi: true,
    titre: () => {
      const f = M.finEstimee();
      return ['Programme', f ? `Fin estimée ${PI.heure(f)}` : ''];
    },
    outils: () => PI.outilsTournoi(),
    corps: () => {
      if (PI.large()) return PI.grilleProgramme();
      return `<div class="segments pi-vues" role="radiogroup" aria-label="Affichage" data-seg-nom="vueProgramme"><button class="segment" type="button" role="radio" aria-checked="${S.vue === 'heure'}" data-valeur="heure">Par heure</button><button class="segment" type="button" role="radio" aria-checked="${S.vue === 'terrain'}" data-valeur="terrain">Par terrain</button></div>${S.vue === 'heure' ? parHeure() : parTerrain()}`;
    }
  };
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueProgramme"]')) return;
    S.vue = ev.detail.valeur;
    PI.redessiner();
  });

  /* ---------- un match : ses actions ---------- */
  PI.A.ouvrirMatch = d => {
    const m = M.match(d.id);
    if (!m) return;
    const et = M.etat(m),
      tl = M.horaires(),
      h = tl[m.id] ? PI.heure(tl[m.id].start) : '',
      libre = et === 'ready' || et === 'waiting',
      rep = M.repos(m);
    const ligne = (a, picto, nom, detail, extra) =>
      `<button class="ligne" type="button" data-a="${a}" data-id="${esc(m.id)}"${extra || ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span>${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</button>`;
    PI.panneau(
      `Match ${m.num}`,
      `<div class="pi-match-fiche">${['A', 'B'].map(s => `<p class="t-corps-fort">${esc(M.cote(m, s))}</p>`).join('<p class="t-petit t-second">contre</p>')}${
        et === 'done' ? `<p class="t-petit">${esc(E.scoreText(D.R[m.id]))}</p>` : ''
      }</div>
      ${rep ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Repos court</span><span class="bandeau__detail">${esc(M.nomPaire(rep.paire))} : ${rep.aura} min de repos sur ${rep.faut}.</span></span></div>` : ''}
      <div class="liste">
        ${et === 'ready' ? ligne('lancer', 'jouer', 'Lancer le match', M.nomTerrain(m.court)) : ''}
        ${et === 'live' || et === 'done' ? ligne('saisir', 'crayon', et === 'done' ? 'Corriger le score' : 'Saisir le score', '') : ''}
        ${libre ? ligne('changerTerrain', 'terrain', 'Changer de terrain', [M.nomTerrain(m.court), h].filter(Boolean).join(' · ')) : ''}
        ${libre ? ligne('avancer', 'haut', 'Avancer', 'Passe avant le match précédent sur ce terrain') : ''}
        ${libre ? ligne('reculer', 'bas', 'Reculer', 'Passe après le match suivant sur ce terrain') : ''}
        ${libre ? ligne('echanger', 'echange', 'Échanger avec…', 'Les deux matchs prennent la place de l’autre') : ''}
        ${libre ? ligne('formatMatch', 'reglages', 'Format du match', D.R[m.id].fk) : ''}
      </div>`,
      '',
      [M.nomTerrain(m.court), h, E.matchLabel(m)].filter(Boolean).join(' · ')
    );
  };
  const voisins = m => D.T.matches.filter(x => x.court === m.court && M.reel(x)).sort((a, b) => a.order - b.order);
  const deplace = (m, txt) => () => {
    PI.fermerPanneau();
    PI.fait(`Match ${m.num} déplacé`, txt);
  };
  PI.A.avancer = d => {
    const m = M.match(d.id),
      l = voisins(m),
      i = l.indexOf(m),
      avant = l[i - 1];
    if (!avant || M.etat(avant) === 'done' || M.etat(avant) === 'live')
      return window.Socle.message({ etat: 'info', titre: 'Déjà le prochain sur ce terrain' });
    D.agir('schedule/move', { id: m.id, court: m.court, index: i - 1 }).then(deplace(m, `Avant le match ${avant.num}`));
  };
  PI.A.reculer = d => {
    const m = M.match(d.id),
      l = voisins(m),
      i = l.indexOf(m),
      apres = l[i + 1];
    if (!apres) return window.Socle.message({ etat: 'info', titre: 'Déjà le dernier sur ce terrain' });
    D.agir('schedule/move', { id: m.id, court: m.court, index: i + 1 }).then(deplace(m, `Après le match ${apres.num}`));
  };
  PI.A.changerTerrain = d => {
    const m = M.match(d.id);
    PI.panneau(
      'Changer de terrain',
      `<p class="t-petit t-second">Le match passe en fin de file sur le terrain choisi. Pour une heure précise, glisse-le sur la grille (ordinateur ou iPad).</p><div class="liste">${D.T.courts
        .map(c => {
          const n = D.T.matches.filter(
            x => x.court === c.id && (M.etat(x) === 'ready' || M.etat(x) === 'waiting')
          ).length;
          return `<button class="ligne" type="button" data-a="versTerrain" data-id="${esc(m.id)}" data-court="${esc(c.id)}"${c.id === m.court ? ' aria-selected="true"' : ''}><span class="pi-terrain__sigle pi-terrain__sigle--petit">${esc(M.sigleTerrain(c.id))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">${esc(PI.pluriel(n, 'match', 'matchs'))} à jouer</span></span>${c.id === m.court ? P('cocher') : P('droite', 'ligne__chevron')}</button>`;
        })
        .join('')}</div>`,
      '',
      `Match ${m.num}`
    );
  };
  PI.A.versTerrain = d => {
    const m = M.match(d.id);
    if (d.court === m.court) return PI.fermerPanneau();
    D.agir('schedule/move', { id: m.id, court: d.court }).then(deplace(m, M.nomTerrain(d.court)));
  };
  PI.A.echanger = d => {
    const m = M.match(d.id),
      tl = M.horaires();
    const l = D.T.matches
      .filter(x => x !== m && x.court && M.reel(x) && x.status === 'pending' && M.etat(x) !== 'done')
      .sort((a, b) => ((tl[a.id] || {}).start || 0) - ((tl[b.id] || {}).start || 0));
    PI.panneau(
      'Échanger avec…',
      l.length
        ? `<div class="liste">${l
            .map(
              x =>
                `<button class="ligne" type="button" data-a="confirmerEchange" data-id="${esc(m.id)}" data-avec="${esc(x.id)}"><span class="pi-heure">${esc(PI.heure((tl[x.id] || {}).start))}</span><span class="ligne__textes"><span class="ligne__titre">M${x.num} · ${esc(M.sigleTerrain(x.court))}</span><span class="ligne__detail">${esc(M.cote(x, 'A'))} / ${esc(M.cote(x, 'B'))}</span></span>${P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : PI.etat('echange', 'Aucun match à échanger', 'Les autres matchs sont lancés ou joués.'),
      '',
      `Match ${m.num}`
    );
  };
  PI.A.confirmerEchange = d => {
    const a = M.match(d.id),
      b = M.match(d.avec);
    D.agir('schedule/swap', { a: a.id, b: b.id }).then(deplace(a, `Échangé avec le match ${b.num}`));
  };

  /* ---------- ordinateur et iPad : la grille à glisser ---------- */
  PI.grilleProgramme = () => {
    const l = M.programme(),
      cs = D.T.courts;
    if (!l.length && !M.nonProgrammes().length)
      return PI.etat('agenda', 'Rien à programmer', 'Les matchs apparaissent ici après le tirage.');
    const reste = M.nonProgrammes();
    return `<div class="pi-grille" style="--nb:${cs.length}" role="grid" aria-label="Programmation">
      <div class="pi-grille__ligne pi-grille__tete" role="row"><span></span>${cs.map(c => `<span role="columnheader">${esc(c.name)}</span>`).join('')}</div>
      ${l
        .map(
          x =>
            `<div class="pi-grille__ligne" role="row"><span class="pi-grille__heure">${esc(PI.heure(x.h))}</span>${cs
              .map(c => {
                const m = x.ms.find(y => y.court === c.id);
                return `<div class="pi-grille__case" role="gridcell" data-poser="${esc(c.id)}" data-rang="${x.rang}">${m ? PI.carteMatch(m) : ''}</div>`;
              })
              .join('')}</div>`
        )
        .join('')}
    </div>${
      reste.length
        ? `<h2 class="pi-section">Pas encore programmés</h2><div class="pi-creneau pi-creneau--large">${reste.map(m => PI.carteMatch(m)).join('')}</div><p class="t-petit t-second">Glisse un match sur la grille, ou lance la programmation automatique.</p>`
        : ''
    }`;
  };
  let glisse = null;
  document.addEventListener('dragstart', ev => {
    const c = ev.target.closest('[data-glisser]');
    if (!c || c.getAttribute('draggable') !== 'true') return;
    glisse = c.dataset.glisser;
    ev.dataTransfer.effectAllowed = 'move';
    ev.dataTransfer.setData('text/plain', glisse);
    c.classList.add('pi-match--glisse');
  });
  document.addEventListener('dragend', ev => {
    glisse = null;
    document
      .querySelectorAll('.pi-match--glisse, .pi-grille__case--vise')
      .forEach(x => x.classList.remove('pi-match--glisse', 'pi-grille__case--vise'));
  });
  document.addEventListener('dragover', ev => {
    const c = glisse && ev.target.closest('[data-poser]');
    if (!c) return;
    ev.preventDefault();
    document
      .querySelectorAll('.pi-grille__case--vise')
      .forEach(x => x !== c && x.classList.remove('pi-grille__case--vise'));
    c.classList.add('pi-grille__case--vise');
  });
  document.addEventListener('drop', ev => {
    const c = glisse && ev.target.closest('[data-poser]');
    if (!c) return;
    ev.preventDefault();
    const m = M.match(glisse),
      autre = c.querySelector('[data-glisser]');
    glisse = null;
    if (autre && autre.dataset.glisser === m.id) return;
    if (autre) {
      const b = M.match(autre.dataset.glisser);
      return D.agir('schedule/swap', { a: m.id, b: b.id }).then(
        () => PI.fait(`Match ${m.num} déplacé`, `Échangé avec le match ${b.num}`),
        () => {}
      );
    }
    // case vide : le match prend ce rang sur ce terrain (fin de file si le terrain a moins de matchs)
    const court = c.dataset.poser;
    D.agir('schedule/move', { id: m.id, court, index: +c.dataset.rang }).then(
      () => PI.fait(`Match ${m.num} déplacé`, M.nomTerrain(court)),
      () => {}
    );
  });
})();
