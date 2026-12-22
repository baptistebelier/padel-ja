/* Nouvelle /Pista — pista/bureau.js : le bureau du juge-arbitre (maquettes Figma 23:1653 Accueil, 42:4904 Tournois,
   23:1400 Piloter et les étapes du tournoi 23:1980, 43:9719, 44:12917, 44:13317) et les écrans du menu.
   Un tournoi avance en 5 étapes (Préparer, Convocations, Jour J, Tableaux, Diffusion), chacune avec une action
   principale. L'étape « Jour J » est l'écran de pilotage : terrains en haut, programmation au milieu, à suivre à droite. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    E = window.Engine,
    esc = PI.esc;

  const chiffre = (nom, valeur, detail) =>
    `<div class="carte-chiffre"><span class="carte-chiffre__nom">${esc(nom)}</span><span class="carte-chiffre__valeur">${esc(valeur)}</span>${detail ? `<span class="carte-chiffre__detail">${esc(detail)}</span>` : ''}</div>`;
  const progression = (faits, total) => {
    const v = total ? Math.round((faits / total) * 100) : 0;
    return `<div class="progression"><div class="progression__tete"><span>${PI.pluriel(faits, 'match joué', 'matchs joués')} sur ${total}</span><span>${v} %</span></div><div class="progression__piste" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><span style="--v: ${v}%"></span></div></div>`;
  };
  const ligneTournoi = t =>
    `<button class="ligne" type="button" data-a="ouvrirTournoi" data-id="${esc(t.id)}">${PI.sigle(t)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name || 'Tournoi')}</span><span class="ligne__detail">${esc(M.resume(t))}</span></span>${
      t.closed ? '<span class="etiquette etiquette--neutre">Clôturé</span>' : ''
    }${P('droite', 'ligne__chevron')}</button>`;

  /* ---------- Accueil (ordinateur et iPad ; au téléphone, on arrive sur Terrains) ---------- */
  PI.ECRANS.accueil = {
    menu: 'accueil',
    titre: () => {
      const n = M.enCours() ? 1 : 0;
      return [PI.jourLong(PI.auj()), n ? '1 tournoi en cours' : 'Aucun tournoi en cours'];
    },
    corps: () => {
      const t = M.enCours(),
        av = M.aVenir().slice(0, 5),
        an = new Date().getMonth() >= 8 ? new Date().getFullYear() : new Date().getFullYear() - 1,
        saison = D.tournois.filter(x => (x.dateStart || '') >= an + '-09-01');
      let haut = PI.etat(
        'trophee',
        'Pas de tournoi aujourd’hui',
        'Prépare le prochain ou crée-en un nouveau.',
        `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
      );
      if (t) {
        const ouvert = D.T && D.tid === t.id,
          c = ouvert ? M.compte() : { faits: t.done || 0, total: t.matches || 0 },
          fin = ouvert ? M.finEstimee() : 0;
        haut = `<h2 class="pi-section">En cours</h2><div class="pi-encours"><div class="pi-encours__tete"><div><p class="pi-encours__nom">${esc(t.name)}</p><p class="pi-encours__detail">${esc(
          [t.category, PI.pluriel(t.pairs || 0, 'paire'), fin ? 'fin estimée ' + PI.heure(fin) : '']
            .filter(Boolean)
            .join(' · ')
        )}</p></div><a class="bouton bouton--principal" href="#/tournoi/${encodeURIComponent(t.id)}">${P('jouer')}<span class="bouton__nom">Piloter</span></a></div>${progression(c.faits, c.total)}${ouvert ? PI.terrains() : ''}</div>`;
      }
      return `<div class="pi-bureau"><div class="pi-bureau__principal">${haut}</div><aside class="pi-bureau__cote">
        <h2 class="pi-section">À venir</h2>${av.length ? `<div class="liste">${av.map(ligneTournoi).join('')}</div>` : `<p class="t-petit t-second">Rien de prévu pour l’instant.</p>`}
        <h2 class="pi-section">Cette saison</h2><div class="chiffres pi-chiffres">${chiffre('Tournois', saison.length)}${chiffre(
          'Paires',
          saison.reduce((n, x) => n + (x.pairs || 0), 0)
        )}</div></aside></div>`;
    }
  };

  /* ---------- Tournois ---------- */
  const ST = (PI.S.tournois = { filtre: 'avenir' });
  PI.ECRANS.tournois = {
    menu: 'tournois',
    titre: () => ['Tournois', PI.pluriel(D.tournois.length, 'tournoi')],
    outils: () =>
      PI.large()
        ? `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
        : `<button class="bouton-picto" type="button" data-a="nouveauTournoi" aria-label="Nouveau tournoi">${P('plus')}</button>`,
    corps: () => {
      const enCours = M.enCours(),
        l = ({ avenir: M.aVenir(), passes: M.passes(), tous: D.tournois }[ST.filtre] || []).filter(
          x => ST.filtre === 'tous' || x !== enCours
        );
      const F = [
        ['avenir', 'À venir'],
        ['passes', 'Passés'],
        ['tous', 'Tous']
      ];
      return `${enCours ? `<h2 class="pi-section">En cours</h2><div class="liste">${ligneTournoi(enCours)}</div>` : ''}
        <div class="filtres pi-filtres" role="radiogroup" aria-label="Tournois à montrer">${F.map(([v, n]) => `<button class="filtre" type="button" role="radio" aria-checked="${ST.filtre === v}" data-a="filtreTournois" data-v="${v}">${n}</button>`).join('')}</div>
        ${
          l.length
            ? `<div class="liste">${l.map(ligneTournoi).join('')}</div>`
            : D.tournois.length
              ? PI.etat('trophee', 'Aucun tournoi ici', '')
              : PI.etat(
                  'trophee',
                  'Aucun tournoi',
                  D.compte
                    ? `Le compte ${D.compte} n’a pas encore de tournoi. Si tu en attends, vérifie que c’est le bon compte dans Réglages.`
                    : 'Crée ton premier tournoi.',
                  `<button class="bouton bouton--principal" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`
                )
        }`;
    }
  };
  PI.A.filtreTournois = d => {
    ST.filtre = d.v;
    PI.redessiner();
  };

  /* ---------- Nouveau tournoi ---------- */
  PI.A.nouveauTournoi = () =>
    PI.panneau(
      'Nouveau tournoi',
      `<form class="pi-form" data-form="nouveauTournoi"><label class="champ"><span class="champ__nom">Nom du tournoi</span><span class="champ__boite"><input class="champ__saisie" name="nom" required maxlength="80" placeholder="Ex. : Open du club"></span></label><p class="t-petit t-second">Catégorie, dates, terrains et inscrits se règlent ensuite dans l’étape Préparer.</p></form>`,
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="creerTournoi">${P('plus')}<span class="bouton__nom">Créer le tournoi</span></button>`
    );
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('[data-form="nouveauTournoi"]')) return;
    ev.preventDefault();
    PI.A.creerTournoi();
  });
  PI.A.creerTournoi = async () => {
    const f = document.querySelector('[data-form="nouveauTournoi"]'),
      nom = f && f.nom.value.trim();
    if (!nom) return f && f.nom.focus();
    if (D.mode === 'demo') {
      PI.fermerPanneau();
      return window.Socle.message({
        etat: 'info',
        titre: 'Démonstration',
        detail: 'Connecte-toi pour créer un vrai tournoi.'
      });
    }
    const r = await fetch('/api/tournaments', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nom })
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) return window.Socle.message({ etat: 'erreur', titre: d.error || 'Le tournoi n’a pas été créé' });
    PI.fermerPanneau();
    // la vraie ligne du serveur (avec la clé des adresses à partager)
    const l = await fetch('/api/tournaments', { credentials: 'include' })
      .then(x => x.json())
      .catch(() => ({}));
    if (l.tournaments) D.tournois = l.tournaments;
    await D.ouvrir(d.id);
    PI.aller('tournoi', d.id);
    PI.A.reglerTournoi();
    window.Socle.message({ etat: 'reussi', titre: 'Tournoi créé', detail: nom });
  };

  /* ---------- le tournoi, en 5 étapes ---------- */
  const ETAPES = [
    ['preparer', 'Préparer'],
    ['convocations', 'Convocations'],
    ['jourj', 'Jour J'],
    ['tableaux', 'Tableaux'],
    ['diffusion', 'Diffusion']
  ];
  const SE = (PI.S.etape = { id: '', etape: '', cote: 'suivre' });
  PI.ECRANS.tournoi = {
    menu: 'tournoi',
    parent: 'tournois',
    titre: id => {
      const t = D.T && D.tid === id ? D.T.tournament : D.tournois.find(x => x.id === id) || {};
      return [
        t.name || 'Tournoi',
        [t.category, t.dateStart ? PI.jourLong(t.dateStart) : ''].filter(Boolean).join(' · ')
      ];
    },
    outils: id =>
      D.T && D.tid === id
        ? `<a class="bouton bouton--surface" href="#/tv">${P('tv')}<span class="bouton__nom">Écran TV</span></a>${
            D.T.draw && D.T.draw.built
              ? `<button class="bouton bouton--principal" type="button" data-a="progAuto">${P('recharger')}<span class="bouton__nom">Programmation auto</span></button>`
              : ''
          }`
        : '',
    corps: id => {
      if (!D.T || D.tid !== id) {
        if (D.mode === 'demo' && id !== PI.DEMO.ID)
          return PI.etat(
            'trophee',
            'Tournoi de démonstration',
            'Seul l’Open /RAM Padel s’ouvre dans la démonstration.',
            `<a class="bouton" href="#/tournoi/${PI.DEMO.ID}">Ouvrir l’Open /RAM Padel</a>`
          );
        D.ouvrir(id);
        return '<div class="pi-chargement"><div class="squelette"></div><div class="squelette"></div></div>';
      }
      if (SE.id !== id) {
        SE.id = id;
        SE.etape = M.etape();
      }
      const ici = M.etape(),
        rang = ETAPES.findIndex(e => e[0] === ici);
      const barre = `<div class="etapes pi-etapes" role="tablist" aria-label="Étapes du tournoi">${ETAPES.map(
        ([v, n], i) =>
          `<button class="etape" type="button" role="tab" data-a="etape" data-v="${v}"${SE.etape === v ? ' aria-current="step" aria-selected="true"' : ' aria-selected="false"'}${i < rang ? ' data-faite' : ''}><span class="etape__num">${i + 1}</span>${n}</button>`
      ).join('')}</div>`;
      return barre + (VUES[SE.etape] || VUES.jourj)();
    }
  };
  PI.A.etape = d => {
    SE.etape = d.v;
    PI.redessiner();
  };
  PI.A.progAuto = () =>
    D.agir('schedule/auto', {}).then(() =>
      PI.fait('Programmation refaite', 'Les matchs à venir ont trouvé leur place')
    );

  const VUES = {
    /* Préparer : le tournoi, ses terrains et ses inscrits */
    preparer: () => {
      const T = D.T,
        t = T.tournament,
        vivants = T.pairs.filter(p => !p.withdrawn),
        attente = new Set(E.selection(T).waiting.map(p => p.id));
      return `<div class="pi-bureau"><div class="pi-bureau__principal">
        <h2 class="pi-section">Inscrits · ${vivants.length}${t.maxPairs ? ' sur ' + t.maxPairs : ''}</h2>
        ${
          T.pairs.length
            ? `<div class="liste">${T.pairs
                .map(
                  p =>
                    `<button class="ligne${p.withdrawn ? ' pi-retire' : ''}" type="button" data-a="fichePaire" data-id="${esc(p.id)}">${PI.avatar(PI.nomJoueur(p.p1) + ' ' + PI.nomJoueur(p.p2))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(p.id))}</span><span class="ligne__detail">${esc(
                      [
                        'Poids ' + E.weightLabel(p),
                        p.withdrawn ? 'Forfait' : attente.has(p.id) ? 'Liste d’attente' : ''
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    )}</span></span>${P('droite', 'ligne__chevron')}</button>`
                )
                .join('')}</div>`
            : PI.etat('joueur', 'Aucun inscrit', 'Ajoute les paires une par une, ou colle une liste.')
        }<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterPaire">${P('plus')}<span class="bouton__nom">Ajouter une paire</span></button></div><aside class="pi-bureau__cote">
        <h2 class="pi-section">Le tournoi</h2><div class="chiffres pi-chiffres">${chiffre('Catégorie', t.category || '—', t.gender || '')}${chiffre('Début', PI.hm(t.startTime) || '—', t.dateStart ? PI.jourCourt(t.dateStart) : '')}</div>
        <button class="bouton bouton--surface bouton--plein" type="button" data-a="reglerTournoi">${P('crayon')}<span class="bouton__nom">Modifier le tournoi</span></button>${T.draw ? '' : `<button class="bouton bouton--surface bouton--plein" type="button" data-a="choisirModele">Partir d’un modèle</button>`}
        <h2 class="pi-section">Terrains · ${T.courts.length}</h2><div class="liste">${T.courts
          .map(
            c =>
              `<button class="ligne" type="button" data-a="reglerTerrain" data-id="${esc(c.id)}"><span class="pi-terrain__sigle pi-terrain__sigle--petit">${esc(M.sigleTerrain(c.id))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">Dès ${esc(PI.hm(c.start || t.startTime))}</span></span>${P('droite', 'ligne__chevron')}</button>`
          )
          .join('')}</div>
        <button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterTerrain">${P('plus')}<span class="bouton__nom">Ajouter un terrain</span></button>
      </aside></div>`;
    },
    /* Convocations puis tirage */
    convocations: () => {
      const T = D.T;
      if (!T.convoc)
        return PI.etat(
          'horloge',
          'Pas encore de convocations',
          'Les heures de convocation se calculent une fois les inscriptions closes.',
          `<button class="bouton bouton--principal" type="button" data-a="preparerConvoc">Calculer les convocations</button>`
        );
      const cs = E.convocState(T);
      return `<div class="pi-bureau"><div class="pi-bureau__principal">${cs.groupes
        .map(
          g =>
            `<h2 class="pi-section">Convoqués à ${esc(PI.heure(g.convoc))} · premier match ${esc(PI.heure(g.match))}</h2><div class="liste">${g.ids
              .map(id => {
                const s = cs.suivi[id] || {},
                  mot = {
                    envoyee: ['info', 'Envoyée'],
                    acceptee: ['reussi', 'Acceptée'],
                    present: ['reussi', 'Présente']
                  }[s.etat] || ['neutre', 'À envoyer'];
                return `<button class="ligne" type="button" data-a="suiviConvoc" data-id="${esc(id)}">${PI.avatar(M.nomPaire(id))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(id))}</span>${(M.paire(id) || {}).withdrawn ? '<span class="ligne__detail">Forfait : à remplacer</span>' : ''}</span><span class="etiquette etiquette--${mot[0]}">${mot[1]}</span></button>`;
              })
              .join('')}</div>${
              g.ids.some(id => !(cs.suivi[id] || {}).etat)
                ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="groupeEnvoye" data-ids="${esc(g.ids.filter(id => !(cs.suivi[id] || {}).etat).join(','))}">Marquer ce groupe envoyé</button>`
                : ''
            }`
        )
        .join('')}</div><aside class="pi-bureau__cote"><h2 class="pi-section">Tirage</h2>${
        T.draw && T.draw.built
          ? `<p class="t-corps">Le tirage est fait : ${PI.pluriel(M.compte().total, 'match', 'matchs')} au tableau.</p><a class="bouton bouton--surface bouton--plein" href="#/programme">${P('agenda')}<span class="bouton__nom">Voir le programme</span></a><button class="bouton bouton--discret bouton--plein" type="button" data-a="annulerTirage">Annuler le tirage</button>`
          : `<p class="t-corps">Le tirage place les paires dans le tableau, têtes de série d’abord.</p><button class="bouton bouton--principal bouton--plein" type="button" data-a="tirage">Faire le tirage</button><button class="bouton bouton--discret bouton--plein" type="button" data-a="annulerConvoc">Annuler les convocations</button>`
      }</aside></div>`;
    },
    /* Jour J : le pilotage */
    jourj: () => {
      if (!D.T.draw || !D.T.draw.built)
        return PI.etat('terrain', 'Le tirage n’est pas fait', 'Passe par l’étape Convocations pour faire le tirage.');
      const ONG = [
        ['suivre', 'À suivre'],
        ['repos', 'Repos'],
        ['pointage', 'Pointage']
      ];
      return `${PI.terrains()}<div class="pi-pilote"><div class="pi-pilote__grille"><h2 class="pi-section">Programmation</h2>${PI.grilleProgramme()}</div><aside class="pi-pilote__cote"><div class="segments" role="radiogroup" aria-label="Colonne" data-seg-nom="coteJourJ">${ONG.map(
        ([v, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${SE.cote === v}" data-valeur="${v}">${n}</button>`
      ).join('')}</div>${COTE[SE.cote]()}</aside></div>`;
    },
    /* Tableaux et résultats */
    tableaux: () => {
      const T = D.T;
      if (!T.draw || !T.draw.built)
        return PI.etat('tableau', 'Pas encore de tableau', 'Le tableau apparaît après le tirage.');
      const res = E.finalResults(T, D.R),
        c = M.compte();
      const tours = {};
      T.matches
        .filter(m => M.reel(m) && M.etat(m) === 'done')
        .forEach(m => (tours[E.matchLabel(m)] = tours[E.matchLabel(m)] || []).push(m));
      return `<div class="pi-bureau"><div class="pi-bureau__principal">${progression(c.faits, c.total)}${
        Object.entries(tours)
          .map(
            ([n, ms]) =>
              `<h2 class="pi-section">${esc(n)}</h2><div class="liste">${ms
                .map(
                  m =>
                    `<button class="ligne" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}"><span class="pi-heure">M${m.num}</span><span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(D.R[m.id].winner))}</span><span class="ligne__detail">bat ${esc(M.nomPaire(D.R[m.id].loser))} · ${esc(E.scoreText(D.R[m.id]))}</span></span></button>`
                )
                .join('')}</div>`
          )
          .join('') || PI.etat('tableau', 'Aucun match joué', '')
      }</div><aside class="pi-bureau__cote"><h2 class="pi-section">Classement</h2><div class="liste">${res
        .slice(0, 16)
        .map(
          r =>
            `<div class="ligne"><span class="pi-place">${r.exact ? r.place : r.placeLo + '–' + r.placeHi}</span><span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(r.pair))}</span><span class="ligne__detail">${r.exact ? PI.pluriel(r.points || 0, 'point') : 'En jeu'}</span></span></div>`
        )
        .join('')}</div>${
        c.faits >= c.total && !T.tournament.closed
          ? `<button class="bouton bouton--principal bouton--plein" type="button" data-a="cloturer">Clôturer le tournoi</button>`
          : T.tournament.closed
            ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="rouvrir">Rouvrir le tournoi</button>`
            : ''
      }</aside></div>`;
    },
    diffusion: () => PI.ECRANS.tv.corps()
  };
  const COTE = {
    suivre: () => {
      const l = M.aSuivre().slice(0, 8),
        tl = M.horaires(),
        f = M.finEstimee();
      return `${
        l.length
          ? `<div class="liste">${l
              .map(
                (m, i) =>
                  `<button class="ligne" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}"><span class="pi-rang">${i + 1}</span><span class="ligne__textes"><span class="ligne__titre">M${m.num} · ${esc(M.sigleTerrain(m.court))} · ${esc(PI.heure((tl[m.id] || {}).start))}</span><span class="ligne__detail">${esc(M.cote(m, 'A'))} / ${esc(M.cote(m, 'B'))}</span></span>${
                    M.repos(m) ? P('attention', 'pi-alerte') : ''
                  }</button>`
              )
              .join('')}</div>`
          : `<p class="t-petit t-second">Plus rien à lancer.</p>`
      }${f ? `<p class="pi-fin">Fin estimée <b>${esc(PI.heure(f))}</b></p>` : ''}`;
    },
    repos: () => {
      const l = M.aSuivre()
        .map(m => ({ m, r: M.repos(m) }))
        .filter(x => x.r);
      return l.length
        ? `<div class="liste">${l
            .map(
              x =>
                `<button class="ligne" type="button" data-a="ouvrirMatch" data-id="${esc(x.m.id)}">${P('attention', 'pi-alerte')}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(x.r.paire))}</span><span class="ligne__detail">M${x.m.num} : ${x.r.aura} min de repos sur ${x.r.faut}</span></span></button>`
            )
            .join('')}</div>`
        : `<p class="t-petit t-second">Toutes les paires auront leur repos.</p>`;
    },
    pointage: () => {
      const p = M.pointage();
      if (!p) return `<p class="t-petit t-second">Pas de convocations.</p>`;
      const manque = p.groupes.flatMap(g => g.paires).filter(x => !x.j[0] || !x.j[1]);
      return `<p class="t-corps-fort">${p.la} arrivés sur ${p.tous}</p>${
        manque.length
          ? `<div class="liste">${manque
              .map(
                x =>
                  `<a class="ligne" href="#/pointage"><span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(x.id))}</span><span class="ligne__detail">${x.j[0] || x.j[1] ? 'Un joueur sur deux' : 'Attendue'}</span></span>${P('droite', 'ligne__chevron')}</a>`
              )
              .join('')}</div>`
          : ''
      }`;
    }
  };
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="coteJourJ"]')) return;
    SE.cote = ev.detail.valeur;
    PI.redessiner();
  });

  PI.A.ajouterTerrain = () =>
    D.agir('court/add', {}).then(() => PI.fait('Terrain ajouté', D.T.courts[D.T.courts.length - 1].name));
  PI.A.preparerConvoc = () => D.agir('convoc/prepare', {}).then(() => PI.fait('Convocations calculées', ''));
  PI.A.tirage = async () => {
    if (
      !(await PI.confirmer({
        titre: 'Faire le tirage ?',
        texte: 'Les paires sont placées dans le tableau et les matchs programmés.',
        oui: 'Faire le tirage',
        non: 'Pas encore'
      }))
    )
      return;
    await D.agir('draw/create', {});
    await D.agir('schedule/auto', {}).catch(() => {});
    SE.etape = 'jourj';
    PI.redessiner();
    PI.fait('Tirage fait', 'Les matchs sont programmés');
  };
  PI.A.cloturer = async () => {
    if (
      !(await PI.confirmer({
        titre: 'Clôturer le tournoi ?',
        texte: 'Plus rien ne pourra être modifié, sauf en le rouvrant.',
        oui: 'Clôturer'
      }))
    )
      return;
    D.agir('tournament/setClosed', { closed: true }).then(() => PI.fait('Tournoi clôturé', ''));
  };
  PI.A.fichePaire = d => {
    const p = M.paire(d.id);
    PI.panneau(
      M.nomPaire(p.id),
      `<div class="liste">${[p.p1, p.p2]
        .map(
          j =>
            `<div class="ligne">${PI.avatar(PI.nomComplet(j))}<span class="ligne__textes"><span class="ligne__titre">${esc(PI.nomComplet(j))}</span><span class="ligne__detail">${esc([j.licence ? 'Licence ' + j.licence : '', j.rank ? 'Classement ' + j.rank : ''].filter(Boolean).join(' · '))}</span></span></div>`
        )
        .join('')}</div>${p.note ? `<p class="t-petit">${esc(p.note)}</p>` : ''}`,
      `<button class="bouton bouton--surface bouton--plein" type="button" data-a="modifierPaire" data-id="${esc(p.id)}">Modifier</button>${D.T.draw || D.T.convoc ? '' : `<button class="bouton bouton--discret bouton--plein" type="button" data-a="retirerPaire" data-id="${esc(p.id)}">Retirer de la liste</button>`}<button class="bouton ${p.withdrawn ? 'bouton--surface' : 'bouton--danger'} bouton--plein" type="button" data-a="forfaitPaire" data-id="${esc(p.id)}">${p.withdrawn ? 'Annuler le forfait' : 'Déclarer forfait'}</button>`,
      'Paire inscrite'
    );
  };
  PI.A.forfaitPaire = d => {
    const p = M.paire(d.id),
      forfait = !p.withdrawn; // lu avant l'action : la paire est modifiée sur place
    D.agir('pair/withdraw', { id: p.id, value: forfait }).then(
      () => {
        PI.fermerPanneau();
        PI.fait(forfait ? 'Forfait noté' : 'Forfait annulé', M.nomPaire(p.id));
      },
      () => {}
    );
  };

  /* ---------- alertes (cloche) ---------- */
  PI.A.notifications = () => {
    const l = M.alertes(),
      r = M.aSuivre().filter(m => M.repos(m));
    PI.panneau(
      'Alertes',
      l.length || r.length
        ? `<div class="liste">${r
            .map(m => {
              const x = M.repos(m);
              return `<button class="ligne" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}">${P('attention', 'pi-alerte')}<span class="ligne__textes"><span class="ligne__titre">Repos court avant le match ${m.num}</span><span class="ligne__detail">${esc(M.nomPaire(x.paire))} : ${x.aura} min sur ${x.faut}</span></span></button>`;
            })
            .join(
              ''
            )}${l.map(a => `<div class="ligne">${P('info')}<span class="ligne__textes"><span class="ligne__detail">${esc(a.msg)}</span></span></div>`).join('')}</div>`
        : PI.etat('cocher', 'Rien à signaler', 'Les repos et l’ordre des matchs sont bons.', '', 'reussi')
    );
  };

  /* ---------- Joueurs : les joueurs des tournois (ceux du tournoi ouvert, sans compte connecté) ---------- */
  const SJ = (PI.S.joueurs = { q: '' });
  PI.ECRANS.joueurs = {
    menu: 'joueurs',
    titre: () => ['Joueurs', D.T ? D.T.tournament.name : ''],
    corps: () => {
      if (!D.T) return PI.etat('joueur', 'Aucun tournoi ouvert', 'Les joueurs apparaissent avec leur tournoi.');
      const q = PI.plat(SJ.q),
        l = D.T.pairs
          .flatMap(p => [p.p1, p.p2].map(j => ({ j, p })))
          .filter(x => !q || PI.plat(PI.nomComplet(x.j)).includes(q));
      l.sort((a, b) => PI.nomJoueur(a.j).localeCompare(PI.nomJoueur(b.j)));
      return `<label class="recherche pi-recherche"><span class="lecteur">Rechercher un joueur</span>${P('recherche')}<input type="search" placeholder="Rechercher un joueur" value="${esc(SJ.q)}" data-recherche-joueurs autocomplete="off"></label>${
        l.length
          ? `<div class="liste">${l
              .map(
                x =>
                  `<button class="ligne" type="button" data-a="fichePaire" data-id="${esc(x.p.id)}">${PI.avatar(PI.nomComplet(x.j))}<span class="ligne__textes"><span class="ligne__titre">${esc(PI.nomComplet(x.j))}</span><span class="ligne__detail">avec ${esc(PI.nomComplet(x.j === x.p.p1 ? x.p.p2 : x.p.p1))}${x.j.rank ? ' · classement ' + esc(x.j.rank) : ''}</span></span>${P('droite', 'ligne__chevron')}</button>`
              )
              .join('')}</div>`
          : PI.etat('recherche', 'Personne à ce nom', '')
      }`;
    }
  };
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-joueurs]')) return;
    SJ.q = ev.target.value;
    const pos = ev.target.selectionStart;
    PI.dessiner();
    const c = document.querySelector('[data-recherche-joueurs]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });

  /* ---------- Statistiques du tournoi ouvert (moteur : liveStats) ---------- */
  PI.ECRANS.statistiques = {
    menu: 'statistiques',
    titre: () => ['Statistiques', D.T ? D.T.tournament.name : ''],
    corps: () => {
      if (!D.T || !D.T.draw || !D.T.draw.built)
        return PI.etat('statistiques', 'Pas encore de chiffres', 'Les statistiques se remplissent pendant le tournoi.');
      const c = M.compte(),
        ms = D.T.matches.filter(
          m => M.reel(m) && M.etat(m) === 'done' && m.startedAt && m.endedAt && m.endedAt - m.startedAt > 60000
        );
      const moy = ms.length ? Math.round(ms.reduce((n, m) => n + (m.endedAt - m.startedAt), 0) / ms.length / 60000) : 0;
      const f = M.finEstimee();
      return `<div class="chiffres pi-chiffres pi-chiffres--4">${chiffre('Matchs joués', c.faits, 'sur ' + c.total)}${chiffre('Durée moyenne', moy ? moy + ' min' : '—', ms.length ? 'sur ' + PI.pluriel(ms.length, 'match', 'matchs') : 'pas encore mesurée')}${chiffre('Paires', D.T.pairs.filter(p => !p.withdrawn).length)}${chiffre('Fin estimée', f ? PI.heure(f) : '—')}</div>`;
    }
  };

  /* ---------- Réglages ---------- */
  PI.ECRANS.reglages = {
    menu: 'reglages',
    titre: () => ['Réglages', ''],
    corps: () => {
      const mode = localStorage.getItem('pista-mode') || 'auto';
      return `<div class="reglages"><section class="reglages__groupe"><h2 class="reglages__titre">Apparence</h2><div class="segments" role="radiogroup" aria-label="Apparence" data-seg-nom="modePista">${[
        ['auto', 'Automatique'],
        ['jour', 'Jour'],
        ['nuit', 'Nuit']
      ]
        .map(
          ([v, n]) =>
            `<button class="segment" type="button" role="radio" aria-checked="${mode === v}" data-valeur="${v}">${n}</button>`
        )
        .join('')}</div></section>
        <section class="reglages__groupe"><h2 class="reglages__titre">Compte</h2>${
          D.mode === 'demo'
            ? `<a class="bouton bouton--principal" href="${esc(D.adresseConnexion())}">Se connecter</a>`
            : `${D.compte ? `<p class="t-petit t-second">Connecté avec ${esc(D.compte)}</p>` : ''}<button class="bouton bouton--surface" type="button" data-a="deconnexion">Se déconnecter</button>`
        }</section></div>`;
    }
  };
  const appliquerMode = () => {
    const m = localStorage.getItem('pista-mode');
    if (m === 'jour' || m === 'nuit') document.documentElement.dataset.mode = m;
    else delete document.documentElement.dataset.mode;
  };
  appliquerMode();
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="modePista"]')) return;
    localStorage.setItem('pista-mode', ev.detail.valeur);
    appliquerMode();
  });
  PI.A.deconnexion = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    location.reload();
  };

  /* ---------- Recherche : tournois, paires, matchs ---------- */
  const SR = (PI.S.recherche = { q: '' });
  PI.ECRANS.recherche = {
    menu: 'recherche',
    titre: () => ['Recherche', ''],
    corps: () => {
      const q = PI.plat(SR.q).trim();
      let res = '';
      if (q) {
        const ts = D.tournois.filter(t => PI.plat(t.name).includes(q)).slice(0, 6);
        const ps = D.T
          ? D.T.pairs
              .filter(p =>
                PI.plat(M.nomPaire(p.id) + ' ' + PI.nomComplet(p.p1) + ' ' + PI.nomComplet(p.p2)).includes(q)
              )
              .slice(0, 8)
          : [];
        const ms =
          D.T && /^m?\d+$/.test(q) ? D.T.matches.filter(m => String(m.num) === q.replace('m', '') && M.reel(m)) : [];
        res =
          (ts.length
            ? `<h2 class="pi-section">Tournois</h2><div class="liste">${ts.map(ligneTournoi).join('')}</div>`
            : '') +
            (ps.length
              ? `<h2 class="pi-section">Paires</h2><div class="liste">${ps.map(p => `<button class="ligne" type="button" data-a="fichePaire" data-id="${esc(p.id)}">${PI.avatar(M.nomPaire(p.id))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(p.id))}</span></span>${P('droite', 'ligne__chevron')}</button>`).join('')}</div>`
              : '') +
            (ms.length
              ? `<h2 class="pi-section">Matchs</h2><div class="pi-creneau">${ms.map(m => PI.carteMatch(m, true)).join('')}</div>`
              : '') || PI.etat('recherche', 'Rien trouvé', 'Cherche un tournoi, un joueur ou un numéro de match.');
      }
      return `<label class="recherche pi-recherche"><span class="lecteur">Rechercher</span>${P('recherche')}<input type="search" placeholder="Tournoi, joueur, M12…" value="${esc(SR.q)}" data-recherche-generale autocomplete="off"></label>${res}`;
    }
  };
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-generale]')) return;
    SR.q = ev.target.value;
    const pos = ev.target.selectionStart;
    PI.dessiner();
    const c = document.querySelector('[data-recherche-generale]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
})();
