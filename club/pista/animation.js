/* Nouvelle /Pista — pista/animation.js : les animations du club (americano, mexicano, par équipes, montée-descente),
   écrites de zéro le 22/12/2026. Trois vues : Joueurs, Jouer, Classement. Tirage des manches, classement et refus
   viennent du moteur partagé avec le serveur (/js/animation.js, window.Ani) ; actions ani/*. */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    Ani = window.Ani;
  const rien = () => {};
  const S = (PI.S.animation = { id: '', vue: '' });
  const A = () => D.T.ani;
  const joueur = id => A().players.find(p => p.id === id) || { name: '?' };
  const equipe = ids => ids.map(id => joueur(id).name).join(' + ');
  const VUES = [
    ['joueurs', 'Joueurs'],
    ['jouer', 'Jouer'],
    ['classement', 'Classement']
  ];
  PI.segments = (nom, options, valeur, label) =>
    `<div class="segments pi-vues" role="radiogroup" aria-label="${esc(label)}" data-seg-nom="${nom}">${options
      .map(
        ([v, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${valeur === v}" data-valeur="${v}">${esc(n)}</button>`
      )
      .join('')}</div>`;
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueAnimation"]')) return;
    S.vue = ev.detail.valeur;
    PI.redessiner();
  });
  /* un écran d'un autre type que le tournoi ouvert : il s'ouvre d'abord, puis l'écran se redessine */
  PI.attendre = id => {
    if (D.T && D.tid === id) return '';
    if (!id || (D.mode === 'demo' && !D.tournois.some(t => t.id === id)))
      return PI.etat(
        'trophee',
        'Tournoi introuvable',
        'Ouvre-le depuis la liste de tes tournois.',
        `<a class="bouton bouton--principal" href="#/tournois"><span class="bouton__nom">Voir mes tournois</span></a>`
      );
    D.ouvrir(id);
    return window.Socle.squelette('page');
  };
  PI.titreTournoi = (id, quoi) => {
    const t = D.T && D.tid === id ? D.T.tournament : D.tournois.find(x => x.id === id) || {};
    return [t.name || quoi, [quoi, t.dateStart ? PI.jourLong(t.dateStart) : ''].filter(Boolean).join(' · ')];
  };

  PI.ECRANS.animation = {
    menu: 'tournois',
    parent: 'tournois',
    titre: id => PI.titreTournoi(id, D.T && D.tid === id && D.T.ani ? Ani.FORMATS[A().format].name : 'Animation'),
    outils: id =>
      D.T && D.tid === id && D.T.ani
        ? `<button class="bouton-picto" type="button" data-a="plusTournoi" aria-label="Autres actions">${P('plusdoptions')}</button>`
        : '',
    corps: id => {
      const attente = PI.attendre(id);
      if (attente) return attente;
      if (!Ani.isAnimation(D.T)) return PI.etat('attention', 'Ce n’est pas une animation', '');
      if (S.id !== id) {
        S.id = id;
        S.vue = A().status === 'done' ? 'classement' : A().rounds.length ? 'jouer' : 'joueurs';
      }
      return PI.segments('vueAnimation', VUES, S.vue, 'Vue') + { joueurs, jouer, classement }[S.vue]();
    }
  };

  /* ---------- Joueurs et réglages ---------- */
  function joueurs() {
    const a = A(),
      lancee = a.rounds.length > 0,
      n = a.players.filter(p => !p.out).length,
      paires = a.format === 'equipes';
    return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal"><h2 class="pi-section">${esc(PI.pluriel(n, 'joueur'))}</h2>${
      a.players.length
        ? `<div class="liste">${a.players
            .map(
              (p, i) =>
                `<button class="ligne${p.out ? ' pi-retire' : ''}" type="button" data-a="ficheAnim" data-id="${esc(p.id)}">${PI.avatar(p.name)}<span class="ligne__textes"><span class="ligne__titre">${esc(p.name)}</span><span class="ligne__detail">${esc(
                  [
                    paires ? 'Paire ' + (Math.floor(i / 2) + 1) : '',
                    p.sex === 'F' ? 'Femme' : p.sex === 'H' ? 'Homme' : '',
                    p.lvl !== '' && p.lvl != null ? 'Niveau ' + p.lvl : '',
                    p.out ? 'Absent' : ''
                  ]
                    .filter(Boolean)
                    .join(' · ')
                )}</span></span>${P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : PI.etat('groupe', 'Aucun joueur', 'Il en faut au moins 4 pour lancer la première manche.')
    }${
      a.status !== 'done' && !(a.format === 'montee' && lancee)
        ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterAnim">${P('plus')}<span class="bouton__nom">Ajouter des joueurs</span></button>`
        : ''
    }</div><aside class="pi-bureau__cote"><h2 class="pi-section">Réglages</h2><div class="liste">
      <div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(Ani.FORMATS[a.format].name)}</span><span class="ligne__detail">${esc(Ani.FORMATS[a.format].desc)}</span></span></div>
      <div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${a.scoring.mode === 'points' ? `Matchs en ${a.scoring.points} points` : `Manches de ${a.scoring.minutes} min`}</span><span class="ligne__detail">${esc(PI.pluriel(D.T.courts.length, 'terrain'))} · ${esc(PI.hm(D.T.tournament.startTime))}</span></span></div></div>
      ${a.status !== 'done' ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="reglerAnim">${P('crayon')}<span class="bouton__nom">Modifier</span></button>` : ''}
      ${!lancee ? `<button class="bouton bouton--principal bouton--plein" type="button" data-a="mancheSuivante"${n < 4 ? ' disabled' : ''}>${P('jouer')}<span class="bouton__nom">Lancer la première manche</span></button>` : ''}</aside></div>`;
  }
  PI.A.ajouterAnim = () =>
    PI.panneau(
      'Ajouter des joueurs',
      PI.form(
        PI.champ('noms', 'Un joueur par ligne', '', {
          long: true,
          lignes: 7,
          aide:
            A().format === 'equipes'
              ? 'Deux lignes qui se suivent forment une paire.'
              : 'Tu peux ajouter F ou H à la fin : « Léa Martin F ».'
        })
      ),
      PI.pied('garderAnim', 'Ajouter')
    );
  PI.A.garderAnim = async () => {
    const l = PI.lire()
      .noms.split('\n')
      .map(x => x.trim())
      .filter(Boolean);
    if (!l.length) return PI.erreur('noms', 'Écris au moins un nom.');
    let n = 0;
    try {
      for (const x of l) {
        const m = /^(.*\S)\s+([FH])$/i.exec(x);
        await D.agir('ani/player/add', {
          id: 'j' + Math.random().toString(36).slice(2, 9),
          name: m ? m[1] : x,
          sex: m ? m[2].toUpperCase() : ''
        });
        n++;
      }
    } catch (e) {
      /* refus affiché : ceux d'avant sont gardés */
    }
    PI.fermerPanneau();
    if (n) window.Socle.message({ etat: 'reussi', titre: PI.pluriel(n, 'joueur ajouté', 'joueurs ajoutés') });
  };
  PI.A.ficheAnim = d => {
    const p = joueur(d.id),
      lancee = A().rounds.length > 0;
    PI.panneau(
      p.name,
      PI.form(
        PI.champ('name', 'Nom', p.name, { max: 60 }) +
          `<div class="pi-deux">${PI.choix(
            'sex',
            'Homme ou femme',
            [
              ['', 'Non précisé'],
              ['F', 'Femme'],
              ['H', 'Homme']
            ],
            p.sex || ''
          )}${PI.champ('lvl', 'Niveau', p.lvl, { mode: 'decimal', max: 4 })}</div>`
      ),
      PI.pied('garderFicheAnim', 'Enregistrer', ` data-id="${esc(p.id)}"`) +
        (!lancee && A().format === 'equipes'
          ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="monterAnim" data-id="${esc(p.id)}">${P('haut')}<span class="bouton__nom">Monter dans la liste</span></button>`
          : '') +
        (lancee
          ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="absentAnim" data-id="${esc(p.id)}" data-v="${p.out ? '' : '1'}">${p.out ? 'De retour' : 'Absent pour la suite'}</button>`
          : `<button class="action-panneau action-panneau--danger" type="button" data-a="retirerAnim" data-id="${esc(p.id)}">${P('corbeille')}<span class="bouton__nom">Retirer</span></button>`)
    );
  };
  PI.A.garderFicheAnim = d => {
    const o = PI.lire(),
      lvl = o.lvl.replace(',', '.');
    if (lvl && isNaN(+lvl)) return PI.erreur('lvl', 'Écris un nombre.');
    D.agir('ani/player/update', { id: d.id, name: o.name, sex: o.sex, lvl }).then(() => {
      PI.fermerPanneau();
      PI.fait('Joueur modifié', o.name);
    }, rien);
  };
  PI.A.monterAnim = d => D.agir('ani/player/move', { id: d.id, dir: -1 }).then(() => PI.fermerPanneau(), rien);
  PI.A.absentAnim = d =>
    D.agir('ani/player/update', { id: d.id, out: !!d.v }).then(() => {
      PI.fermerPanneau();
      PI.fait(d.v ? 'Joueur absent' : 'Joueur de retour', joueur(d.id).name);
    }, rien);
  PI.A.retirerAnim = d => {
    const n = joueur(d.id).name;
    D.agir('ani/player/remove', { id: d.id }).then(() => {
      PI.fermerPanneau();
      PI.fait('Joueur retiré', n);
    }, rien);
  };
  PI.A.reglerAnim = () => {
    const a = A(),
      t = D.T.tournament,
      L = l => l.map(x => [String(x), String(x)]);
    PI.panneau(
      'L’animation',
      PI.form(
        PI.champ('name', 'Nom', t.name) +
          `<div class="pi-deux">${PI.champ('date', 'Jour', t.dateStart, { type: 'date' })}${PI.champ('time', 'Début', t.startTime, { type: 'time' })}</div>` +
          (a.rounds.length
            ? ''
            : PI.choix(
                'format',
                'Formule',
                Object.entries(Ani.FORMATS).map(([k, f]) => [k, f.name]),
                a.format
              )) +
          PI.choix(
            'mode',
            'Les matchs se jouent',
            [
              ['points', 'En points'],
              ['temps', 'Au temps']
            ],
            a.scoring.mode
          ) +
          `<div class="pi-deux">${PI.choix('points', 'Points par match', L([...new Set([...Ani.POINTS, a.scoring.points])]), String(a.scoring.points))}${PI.choix('minutes', 'Minutes par manche', L([...new Set([...Ani.MINUTES, a.scoring.minutes])]), String(a.scoring.minutes))}</div>` +
          PI.choix('courts', 'Terrains', L(Array.from({ length: 16 }, (_, i) => i + 1)), String(D.T.courts.length)) +
          PI.choix(
            'mixte',
            'Équipes',
            [
              ['', 'Libres'],
              ['1', 'Toujours mixtes']
            ],
            a.mixte ? '1' : ''
          )
      ),
      PI.pied('garderReglesAnim', 'Enregistrer')
    );
  };
  PI.A.garderReglesAnim = () => {
    const o = PI.lire();
    if (!o.name) return PI.erreur('name', 'Donne un nom à l’animation.');
    D.agir('ani/setup', {
      name: o.name,
      date: o.date,
      time: o.time,
      format: o.format || undefined,
      scoring: { mode: o.mode, points: +o.points, minutes: +o.minutes },
      mixte: !!o.mixte,
      courts: +o.courts
    }).then(() => {
      PI.fermerPanneau();
      PI.fait('Animation enregistrée', o.name);
    }, rien);
  };

  /* ---------- Jouer ---------- */
  const reste = () => {
    const f = A().timer.endsAt;
    if (!f) return '';
    const s = Math.max(0, Math.ceil((f - Date.now()) / 1000));
    return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Terminé';
  };
  function jouer() {
    const a = A(),
      r = a.rounds[a.rounds.length - 1];
    if (!r)
      return PI.etat(
        'jouer',
        'Pas encore lancée',
        'Ajoute les joueurs, puis lance la première manche.',
        `<button class="bouton bouton--principal" type="button" data-a="mancheSuivante">Lancer la première manche</button>`
      );
    const faits = r.matches.filter(m => m.done).length,
      tous = faits === r.matches.length,
      fini = a.status === 'done';
    return `${
      a.scoring.mode === 'temps' && !fini
        ? `<div class="pi-chrono"><span class="pi-chrono__temps" data-chrono role="timer">${reste() || a.scoring.minutes + ':00'}</span>${
            a.timer.endsAt
              ? `<button class="bouton bouton--surface" type="button" data-a="chronoStop">Arrêter</button>`
              : `<button class="bouton bouton--surface" type="button" data-a="chronoStart">${P('jouer')}<span>Lancer le chrono</span></button>`
          }</div>`
        : ''
    }<h2 class="pi-section">Manche ${r.n} · ${faits} sur ${r.matches.length}</h2><div class="pi-terrains">${r.matches
      .map(m => match(r, m, fini))
      .join(
        ''
      )}</div>${r.rest && r.rest.length ? `<p class="pi-fin">Au repos : ${esc(r.rest.map(id => joueur(id).name).join(', '))}</p>` : ''}
      ${
        fini
          ? ''
          : `<div class="pi-tirage__pied"><button class="bouton ${tous ? 'bouton--principal' : 'bouton--surface'}" type="button" data-a="mancheSuivante"${tous ? '' : ' disabled'}>Manche suivante</button>${
              faits
                ? `<button class="bouton bouton--surface" type="button" data-a="finirAnim">Terminer l’animation</button>`
                : `<button class="bouton bouton--discret" type="button" data-a="annulerManche">Annuler cette manche</button>`
            }</div>`
      }
      ${
        a.rounds.length > 1
          ? `<h2 class="pi-section">Manches précédentes</h2>${a.rounds
              .slice(0, -1)
              .reverse()
              .map(
                x =>
                  `<h3 class="t-corps-fort">Manche ${x.n}</h3><div class="liste">${x.matches
                    .map(
                      m =>
                        `<button class="ligne" type="button" data-a="scoreAnim" data-r="${x.n}" data-m="${esc(m.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(equipe(m.a))}</span><span class="ligne__detail">${esc(equipe(m.b))}</span></span><b class="t-corps-fort">${m.sa} – ${m.sb}</b></button>`
                    )
                    .join('')}</div>`
              )
              .join('')}`
          : ''
      }`;
  }
  const match = (r, m, fini) =>
    `<button class="pi-terrain" type="button" data-a="scoreAnim" data-r="${r.n}" data-m="${esc(m.id)}"${fini ? ' disabled' : ''}><span class="pi-terrain__sigle">T${m.court + 1}</span><span class="pi-terrain__corps"><span class="pi-terrain__etat">${m.done ? 'Score enregistré' : 'Toucher pour le score'}</span>${[
      [m.a, m.sa, m.sb],
      [m.b, m.sb, m.sa]
    ]
      .map(
        ([e, x, y]) =>
          `<span class="pi-equipe${m.done && x > y ? ' pi-equipe--gagne' : ''}"><span class="pi-equipe__nom">${esc(equipe(e))}</span><span class="pi-equipe__jeux">${m.done ? `<span>${x}</span>` : ''}</span></span>`
      )
      .join('')}</span></button>`;
  const trouver = d => {
    const r = A().rounds.find(x => x.n === +d.r);
    return r.matches.find(x => x.id === d.m);
  };
  PI.A.scoreAnim = d => {
    if (A().status === 'done')
      return window.Socle.message({
        etat: 'info',
        titre: 'Animation terminée',
        detail: 'Rouvre-la pour corriger un score.'
      });
    const m = trouver(d),
      pts = A().scoring.mode === 'points' && A().format !== 'montee' ? A().scoring.points : 0,
      ligne = (nom, e, v) =>
        `<label class="pi-score-ligne"><span class="pi-score-ligne__nom">${esc(equipe(e))}</span><input class="pi-case pi-case--large" name="${nom}" inputmode="numeric" maxlength="2" value="${v == null ? '' : v}" aria-label="Score de ${esc(equipe(e))}"></label>`;
    PI.panneau(
      'Score',
      `<form class="pi-form" data-form="preparer" data-total="${pts}"><div class="pi-score-carte">${ligne('sa', m.a, m.sa)}${ligne('sb', m.b, m.sb)}</div><p class="t-petit t-second" data-aide-score>${pts ? `Le total fait ${pts} : l’autre score se remplit tout seul.` : 'Écris les deux scores.'}</p></form>`,
      PI.pied('garderScoreAnim', 'Enregistrer', ` data-r="${d.r}" data-m="${esc(d.m)}"`) +
        (m.done
          ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="effacerScoreAnim" data-r="${d.r}" data-m="${esc(d.m)}">Effacer le score</button>`
          : ''),
      `Manche ${d.r} · terrain ${m.court + 1}`
    );
    const i = document.querySelector('#pi-panneau [name="sa"]');
    i.focus();
    i.select();
  };
  document.addEventListener('input', ev => {
    const f = ev.target.closest('#pi-panneau [data-total]');
    if (!f || !+f.dataset.total || !/^\d+$/.test(ev.target.value)) return;
    const autre = f.elements[ev.target.name === 'sa' ? 'sb' : 'sa'],
      v = +f.dataset.total - +ev.target.value;
    autre.value = v >= 0 ? v : '';
  });
  PI.A.garderScoreAnim = d => {
    const o = PI.lire();
    if (!/^\d+$/.test(o.sa) || !/^\d+$/.test(o.sb)) {
      const p = document.querySelector('[data-aide-score]');
      p.textContent = 'Il manque un score.';
      p.classList.add('pi-rouge');
      return;
    }
    D.agir('ani/score', { round: +d.r, match: d.m, sa: +o.sa, sb: +o.sb }).then(() => {
      PI.fermerPanneau();
      PI.fait('Score enregistré', `${o.sa} – ${o.sb}`);
    }, rien);
  };
  PI.A.effacerScoreAnim = d =>
    D.agir('ani/score', { round: +d.r, match: d.m, clear: true }).then(() => {
      PI.fermerPanneau();
      PI.fait('Score effacé', '');
    }, rien);
  PI.A.mancheSuivante = () =>
    D.agir('ani/round/next', {}).then(() => {
      S.vue = 'jouer';
      PI.redessiner();
      PI.fait('Manche ' + A().rounds.length, 'Les équipes sont faites');
    }, rien);
  PI.A.annulerManche = () => D.agir('ani/round/cancel', {}).then(() => PI.fait('Manche annulée', ''), rien);
  PI.A.finirAnim = async () => {
    if (
      await PI.confirmer({
        titre: 'Terminer l’animation ?',
        texte: 'Le classement devient définitif. Tu pourras la rouvrir pour corriger un score.',
        oui: 'Terminer'
      })
    )
      D.agir('ani/finish', {}).then(() => {
        S.vue = 'classement';
        PI.redessiner();
        PI.fait('Animation terminée', '');
      }, rien);
  };
  PI.A.rouvrirAnim = () => D.agir('ani/reopen', {}).then(() => PI.fait('Animation rouverte', ''), rien);
  PI.A.chronoStart = () => D.agir('ani/timer/start', { minutes: A().scoring.minutes }).catch(rien);
  PI.A.chronoStop = () => D.agir('ani/timer/stop', {}).catch(rien);
  setInterval(() => {
    const c = document.querySelector('[data-chrono]');
    if (c && D.T && D.T.ani && A().timer.endsAt) c.textContent = reste();
  }, 500);

  /* ---------- Classement ---------- */
  function classement() {
    const s = Ani.standings(D.T),
      a = A();
    if (!s.rows.some(x => x.played))
      return PI.etat('trophee', 'Pas encore de classement', 'Il se remplit dès le premier score.');
    return `<div class="pi-table"><table><thead><tr><th>Place</th><th>${s.team ? 'Paire' : 'Joueur'}</th><th>Points</th><th>Gagnés</th><th>Joués</th><th>Écart</th></tr></thead><tbody>${s.rows
      .map(
        (x, i) =>
          `<tr><td>${i + 1}</td><td>${esc(equipe(x.ids))}</td><td><b>${x.pf}</b></td><td>${x.won}</td><td>${x.played}</td><td>${x.pf - x.pa > 0 ? '+' : ''}${x.pf - x.pa}</td></tr>`
      )
      .join('')}</tbody></table></div>${
      a.status === 'done'
        ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="rouvrirAnim">Rouvrir l’animation</button>`
        : ''
    }`;
  }
})();
