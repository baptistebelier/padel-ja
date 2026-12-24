/* Nouvelle /Pista — pista/terrains.js : les terrains en direct (maquettes Figma 21:124, 40:3654, 23:1400 en haut)
   et la saisie du score (21:350, 40:3228, 40:3339, 40:3496).
   Toucher la carte d'un terrain = saisir le score : deux gestes au total. Tout passe par les actions du moteur :
   match/start, match/game, match/ungame, match/point, match/undoPoint, match/manual, match/wo. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    E = window.Engine,
    esc = PI.esc;

  /* ---------- la carte d'un terrain ---------- */
  const lignesScore = (m, sc) => {
    const g = sc && sc.gagnant;
    return ['A', 'B']
      .map(
        s =>
          `<div class="pi-equipe${g === s ? ' pi-equipe--gagne' : ''}"><span class="pi-equipe__nom">${esc(M.cote(m, s))}</span>${
            sc
              ? `<span class="pi-equipe__jeux">${sc.sets.map(x => `<span${x.enCours ? ' class="pi-jeu-en-cours"' : ''}>${x[s]}</span>`).join('')}</span>`
              : ''
          }</div>`
      )
      .join('');
  };
  PI.carteTerrain = x => {
    const sig = `<span class="pi-terrain__sigle${x.live || x.pret ? '' : ' pi-terrain__sigle--libre'}">${esc(M.sigleTerrain(x.c.id))}</span>`;
    if (x.live) {
      const m = x.live,
        min = m.startedAt ? PI.minutes(Date.now() - m.startedAt) : 0;
      return `<button class="pi-terrain pi-terrain--direct" type="button" data-a="saisir" data-id="${esc(m.id)}" aria-label="Saisir le score du match ${m.num} sur ${esc(x.c.name)}">${sig}<span class="pi-terrain__corps"><span class="pi-terrain__etat pi-rouge">Match ${m.num} · ${min} min</span>${lignesScore(m, M.score(m))}</span></button>`;
    }
    if (x.pret) {
      const m = x.suivant;
      return `<div class="pi-terrain">${sig}<span class="pi-terrain__corps"><span class="pi-terrain__etat">Match ${m.num} · à suivre</span>${lignesScore(m, null)}<button class="bouton bouton--principal bouton--plein pi-lancer" type="button" data-a="lancer" data-id="${esc(m.id)}">${P('jouer')}<span class="bouton__nom">Lancer le match</span></button></span></div>`;
    }
    return `<div class="pi-terrain pi-terrain--libre">${sig}<span class="pi-terrain__corps"><span class="pi-terrain__etat">Libre</span><span class="t-corps">${
      x.suivant ? `Match ${x.suivant.num} prévu à ${esc(PI.heure(x.heure))}` : 'Plus de match prévu'
    }</span></span></div>`;
  };
  PI.terrains = () => `<div class="pi-terrains">${M.parTerrain().map(PI.carteTerrain).join('')}</div>`;

  PI.ECRANS.terrains = {
    tournoi: true,
    titre: () => ['Terrains', ''],
    corps: () => {
      const l = M.parTerrain();
      if (!D.T.draw || !D.T.draw.built)
        return PI.etat(
          'terrain',
          'Le tirage n’est pas fait',
          'Les terrains se remplissent une fois le tirage fait et les matchs programmés.'
        );
      if (!l.some(x => x.live || x.suivant))
        return PI.etat('trophee', 'Tous les matchs sont joués', 'Le classement final est prêt.', '', 'reussi');
      return PI.terrains();
    }
  };
  /* ---------- lancer un match ---------- */
  PI.A.lancer = d => {
    const m = M.match(d.id);
    D.agir('match/start', { id: d.id }).then(() => {
      PI.fait(`Match ${m.num} lancé`, M.nomTerrain(m.court));
      PI.A.saisir(d);
    });
  };

  /* ---------- la saisie du score ---------- */
  const S = (PI.S.score = { id: '', mode: 'direct', sets: [], ouvert: false });
  const MODES = [
    ['sets', 'Par sets'],
    ['direct', 'En direct'],
    ['point', 'Par point']
  ];
  function corpsScore() {
    const m = M.match(S.id);
    if (!m) return '';
    const r = D.R[m.id],
      sc = r.score,
      fini = r.state === 'done';
    let milieu;
    if (r.state === 'waiting') milieu = `<p class="t-corps">Ce match attend encore ses deux paires.</p>`;
    else if (S.mode === 'sets') {
      const f = E.FORMATS[r.fk] || {},
        n = f.sets || 3;
      if (!S.sets.length)
        S.sets = (sc && sc.sets.length ? sc.sets.map(x => (x.stb ? [x.stb.A, x.stb.B] : [x.A, x.B])) : [])
          .concat(Array.from({ length: n }, () => ['', '']))
          .slice(0, n);
      milieu = `<form class="pi-par-sets" data-form="parSets" style="--n:${n}"><div class="pi-par-sets__tete"><span></span>${S.sets.map((_, i) => `<span class="t-petit-fort t-second">${f.stbLast && i === n - 1 ? 'Super JD' : 'Set ' + (i + 1)}</span>`).join('')}</div>${[
        'A',
        'B'
      ]
        .map(
          (s, k) =>
            `<div class="pi-par-sets__ligne"><span class="t-corps-fort">${esc(M.cote(m, s))}</span>${S.sets
              .map(
                (x, i) =>
                  `<input class="pi-case" inputmode="numeric" pattern="[0-9]*" maxlength="2" aria-label="${esc(M.cote(m, s))}, set ${i + 1}" data-set="${i}" data-cote="${k}" value="${esc(x[k])}">`
              )
              .join('')}</div>`
        )
        .join('')}</form>`;
    } else if (S.mode === 'point') {
      const pts = sc && sc.points ? sc.points : { A: 0, B: 0 },
        lib = sc ? E.pointLabels(pts, sc.mode, sc.decisivePoint) : null;
      milieu = `<div class="pi-score-carte"><p class="t-petit-fort t-second">${fini ? 'Match terminé' : `Set ${sc ? sc.sets.length + 1 : 1} · ${sc ? `${sc.games.A}–${sc.games.B}` : '0–0'}`}</p>${[
        'A',
        'B'
      ]
        .map(
          s =>
            `<div class="pi-score-ligne"><span class="pi-score-ligne__nom">${esc(M.cote(m, s))}</span><span class="pi-score-ligne__valeur">${esc(lib ? lib[s] : '0')}</span><button class="bouton-picto pi-plus" type="button" data-a="point" data-id="${esc(m.id)}" data-cote="${s}" aria-label="Point pour ${esc(M.cote(m, s))}"${fini ? ' disabled' : ''}>${P('plus')}</button></div>`
        )
        .join(
          ''
        )}<button class="bouton bouton--surface bouton--plein" type="button" data-a="annulerPoint" data-id="${esc(m.id)}"${m.points.length ? '' : ' disabled'}>${P('annuler')}<span class="bouton__nom">Retirer le dernier point</span></button></div>`;
    } else {
      const g = sc ? sc.games : { A: 0, B: 0 },
        won = sc ? sc.setsWon || { A: 0, B: 0 } : { A: 0, B: 0 };
      milieu = `<div class="pi-score-carte"><p class="t-petit-fort t-second">${fini ? `Match terminé · ${esc(E.scoreText(r))}` : `Set ${sc ? sc.sets.length + 1 : 1} · ${sc && sc.mode === 'stb' ? 'Super jeu décisif' : 'Jeux'}`}</p>${[
        'A',
        'B'
      ]
        .map(
          s =>
            `<div class="pi-score-ligne"><span class="pi-score-ligne__nom">${esc(M.cote(m, s))}<span class="t-petit t-second">Sets : ${won[s]}</span></span><button class="bouton-picto pi-moins" type="button" data-a="moinsJeu" data-id="${esc(m.id)}" data-cote="${s}" aria-label="Retirer un jeu à ${esc(M.cote(m, s))}">${P('moins')}</button><span class="pi-score-ligne__valeur">${sc && sc.mode === 'stb' ? sc.points[s] : g[s]}</span><button class="bouton-picto pi-plus" type="button" data-a="plusJeu" data-id="${esc(m.id)}" data-cote="${s}" aria-label="Un jeu pour ${esc(M.cote(m, s))}"${fini ? ' disabled' : ''}>${P('plus')}</button></div>`
        )
        .join('')}</div>`;
    }
    return `<div class="segments pi-modes" role="radiogroup" aria-label="Façon de saisir" data-seg-nom="modeScore">${MODES.map(([v, n]) => `<button class="segment" type="button" role="radio" aria-checked="${S.mode === v}" data-valeur="${v}">${n}</button>`).join('')}</div>
      ${milieu}
      ${
        m.status !== 'pending' || (r.state !== 'waiting' && !fini)
          ? `<div class="panneau__actions">${m.status !== 'pending' ? `<button class="action-panneau" type="button" data-a="remettreMatch" data-id="${esc(m.id)}">${P('recharger')}Remettre à zéro</button>` : ''}${r.state !== 'waiting' && !fini ? `<button class="action-panneau action-panneau--danger" type="button" data-a="abandon" data-id="${esc(m.id)}">${P('interdit')}Abandon ou forfait</button>` : ''}</div>`
          : ''
      }`;
  }
  /* jeu par jeu ou point par point, tout s'enregistre au toucher : la croix suffit */
  const piedScore = () =>
    S.mode === 'sets'
      ? `<button class="bouton bouton--principal bouton--plein pi-valider" type="button" data-a="validerSets">${P('cocher')}<span class="bouton__nom">Valider le score</span></button>`
      : '';
  function ouvrirScore() {
    const m = M.match(S.id);
    if (!m) return;
    PI.panneau(
      `Match ${m.num}`,
      corpsScore(),
      piedScore(),
      [M.nomTerrain(m.court), E.matchLabel(m)].filter(Boolean).join(' · ')
    );
    S.ouvert = true;
  }
  PI.A.saisir = d => {
    if (S.id !== d.id) S.sets = [];
    S.id = d.id;
    ouvrirScore();
  };
  /* le panneau suit le tournoi (un adjoint saisit sur un autre téléphone) */
  D.ecouter(() => {
    const p = document.getElementById('pi-panneau');
    if (p && p.open && S.ouvert && p.querySelector('.pi-modes')) {
      const actif = document.activeElement && document.activeElement.closest('.pi-par-sets');
      if (!actif) ouvrirScore();
    }
  });
  // le panneau fermé ou rempli par autre chose : la saisie ne le rouvre plus
  document.getElementById('pi-panneau').addEventListener('close', () => (S.ouvert = false));
  PI.panneauAutre = () => (S.ouvert = false);
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="modeScore"]')) return;
    S.mode = ev.detail.valeur;
    S.sets = [];
    ouvrirScore();
  });
  document.addEventListener('input', ev => {
    const c = ev.target.closest('.pi-case[data-set]');
    if (!c) return;
    c.value = c.value.replace(/\D/g, '').slice(0, 2);
    S.sets[+c.dataset.set][+c.dataset.cote] = c.value;
    // case remplie : on passe à la suivante (côté B du même set, puis set suivant)
    if (c.value.length && (+c.value > 1 || c.value.length === 2)) {
      const cases = [...document.querySelectorAll('.pi-case')],
        ordre = cases.sort((a, b) => a.dataset.set - b.dataset.set || a.dataset.cote - b.dataset.cote),
        i = ordre.indexOf(c);
      if (ordre[i + 1]) ordre[i + 1].focus();
    }
  });
  const fin = m => {
    if (D.R[m.id].state === 'done') {
      PI.fait(`Match ${m.num} terminé`, `${M.nomPaire(D.R[m.id].winner)} gagne ${E.winnerScoreText(D.R[m.id])}`);
      PI.fermerPanneau();
    }
  };
  /* au super jeu décisif, on compte des points : + et − ajoutent ou retirent UN point, pas tout le jeu décisif */
  const superJD = m => {
    const sc = D.R[m.id].score;
    return !!sc && sc.mode === 'stb';
  };
  PI.A.plusJeu = d =>
    D.agir(superJD(M.match(d.id)) ? 'match/point' : 'match/game', { id: d.id, team: d.cote }).then(
      () => fin(M.match(d.id)),
      () => {}
    );
  PI.A.moinsJeu = d => {
    const m = M.match(d.id),
      sc = D.R[m.id].score;
    if (superJD(m) && sc.points.A + sc.points.B > 0) {
      if (m.points[m.points.length - 1] !== d.cote)
        return window.Socle.message({
          etat: 'info',
          titre: 'Le dernier point est à l’autre paire',
          detail: 'Retire-le d’abord.'
        });
      return D.agir('match/undoPoint', { id: d.id }).catch(() => {});
    }
    D.agir('match/ungame', { id: d.id, team: d.cote }).catch(() => {});
  };
  PI.A.point = d => D.agir('match/point', { id: d.id, team: d.cote }).then(() => fin(M.match(d.id)));
  PI.A.annulerPoint = d => D.agir('match/undoPoint', { id: d.id });
  PI.A.validerSets = () => {
    const m = M.match(S.id),
      sets = S.sets.filter(x => x[0] !== '' && x[1] !== '');
    D.agir('match/manual', { id: m.id, sets })
      .then(() => {
        S.sets = [];
        fin(m);
      })
      .catch(() => {});
  };
  /* abandon ou forfait : on choisit la paire qui s'arrête, le bouton dit qui gagne */
  PI.A.abandon = d => {
    const m = M.match(d.id),
      quoi = d.quoi || 'abandon',
      cote = d.cote || '';
    PI.panneau(
      'Abandon ou forfait',
      `<div class="segments pi-wo" role="radiogroup" aria-label="Abandon ou forfait" data-seg-nom="wo" data-id="${esc(m.id)}" data-cote="${cote}">${[
        ['abandon', 'Abandon'],
        ['forfait', 'Forfait']
      ]
        .map(
          ([v, n]) =>
            `<button class="segment" type="button" role="radio" aria-checked="${v === quoi}" data-valeur="${v}">${n}</button>`
        )
        .join(
          ''
        )}</div><h3 class="volet__titre">${quoi === 'forfait' ? 'Quelle paire ne vient pas ?' : 'Quelle paire s’arrête ?'}</h3><div class="liste">${[
        'A',
        'B'
      ]
        .map(
          s =>
            `<button class="ligne" type="button" data-a="abandon" data-id="${esc(m.id)}" data-quoi="${quoi}" data-cote="${s}" aria-pressed="${s === cote}">${PI.avatar(M.cote(m, s))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.cote(m, s))}</span></span>${s === cote ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`,
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="confirmerAbandon" data-id="${esc(m.id)}" data-quoi="${quoi}" data-cote="${cote}"${cote ? '' : ' disabled'}><span class="bouton__nom">${cote ? esc(M.cote(m, cote === 'A' ? 'B' : 'A')) + ' gagnent' : 'Choisis une paire'}</span></button>`,
      `Match ${m.num}`
    );
  };
  document.addEventListener('choix', ev => {
    const z = ev.target.closest('.pi-wo');
    if (z) PI.A.abandon({ id: z.dataset.id, cote: z.dataset.cote, quoi: ev.detail.valeur });
  });
  PI.A.confirmerAbandon = d => {
    const m = M.match(d.id);
    D.agir('match/wo', { id: d.id, team: d.cote }).then(() => {
      PI.fermerPanneau();
      PI.fait(`Match ${m.num} terminé`, `${d.quoi === 'forfait' ? 'Forfait' : 'Abandon'} de ${M.cote(m, d.cote)}`);
    });
  };
})();
