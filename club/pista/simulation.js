/* Nouvelle /Pista — pista/simulation.js : répéter le tournoi avant le jour J (22/12/2026).
   1. Joueurs fictifs : compléter la vraie liste des inscrits, ou les retirer (moteur : pairs/fictifs, pairs/fictifs/remove).
   2. Simulation : une COPIE du tournoi, sur cet appareil seulement (D.simuler, donnees.js). On y fait les convocations,
      le tirage et la programmation avec des paires fictives ; rien ne part au serveur, personne n'est prévenu.
      Le bilan donne les heures, la fin prévue et les repos courts. Les réglages essayés peuvent être gardés. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const rien = () => {};
  const vivantes = T => T.pairs.filter(p => !p.withdrawn);
  const fictives = T => T.pairs.filter(E.isFictif);
  const bouton = (a, picto, nom, classe = 'surface') =>
    `<button class="bouton bouton--${classe} bouton--plein" type="button" data-a="${a}">${P(picto)}<span class="bouton__nom">${esc(nom)}</span></button>`;

  /* ---------- le bloc de l'étape Préparer ---------- */
  PI.blocPrevoir = () => {
    const T = D.T,
      nf = fictives(T).length,
      manque = E.fictifsMissing(T),
      libre = !T.draw && !T.convoc && !T.tournament.closed;
    return `<h2 class="pi-section">Prévoir le jour J</h2><p class="t-petit t-second">Essaie les convocations, le tirage et les horaires avec des joueurs fictifs.</p>${
      D.simu
        ? bouton('bilanSimu', 'statistiques', 'Bilan de la simulation')
        : bouton('simuler', 'jouer', 'Simuler le tournoi')
    }${libre && manque ? bouton('completerFictifs', 'joueur', `Compléter avec ${PI.pluriel(manque, 'paire fictive', 'paires fictives')}`) : ''}${
      nf
        ? bouton('retirerFictifs', 'fermer', `Retirer ${PI.pluriel(nf, 'paire fictive', 'paires fictives')}`, 'discret')
        : ''
    }`;
  };

  /* ---------- joueurs fictifs dans la liste ---------- */
  PI.A.completerFictifs = async () => {
    const n = E.fictifsMissing(D.T);
    if (
      !D.simu &&
      !(await PI.confirmer({
        titre: `Ajouter ${PI.pluriel(n, 'paire fictive', 'paires fictives')} ?`,
        texte:
          'Elles remplissent la vraie liste des inscrits, après les vraies paires. Le tournoi ne pourra pas être clôturé tant qu’il en reste.',
        oui: 'Ajouter',
        non: 'Pas maintenant'
      }))
    )
      return;
    D.agir('pairs/fictifs', {}).then(
      () => PI.fait(`${PI.pluriel(n, 'paire fictive', 'paires fictives')} en plus`, ''),
      rien
    );
  };
  PI.A.retirerFictifs = () => {
    const T = D.T,
      n = fictives(T).length,
      dans = c => c && fictives(T).some(p => c.entrants.includes(p.id));
    if (dans(T.draw) || dans(T.convoc))
      return window.Socle.message({
        etat: 'attention',
        titre: dans(T.draw) ? 'Des paires fictives sont dans le tirage' : 'Des paires fictives sont convoquées',
        detail: `Annule d’abord ${dans(T.draw) ? 'le tirage' : 'les convocations'}, à l’étape Convocations.`
      });
    D.agir('pairs/fictifs/remove', {}).then(
      () => PI.fait(n > 1 ? 'Paires fictives retirées' : 'Paire fictive retirée', 'Les vraies paires restent'),
      rien
    );
  };

  /* ---------- lancer une simulation ---------- */
  let choix = null; // les derniers réglages essayés, pour « Refaire un tirage »
  PI.A.simuler = () => {
    if (D.simu) return PI.A.bilanSimu();
    const T = D.T,
      t = T.tournament,
      n = vivantes(T).length,
      gardee = D.simuGardee();
    PI.panneau(
      'Simuler le tournoi',
      `${
        gardee
          ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="reprendreSimu">${P('recharger')}<span class="bouton__nom">Reprendre celle du ${esc(PI.jourCourt(PI.iso(new Date(gardee.at))).toLowerCase())}, ${esc(PI.heure(gardee.at))}</span></button>`
          : ''
      }<p class="t-petit t-second">${
        n
          ? `${PI.pluriel(n, 'paire inscrite', 'paires inscrites')} : les places libres sont remplies par des paires fictives.`
          : 'Aucun inscrit pour l’instant : toutes les paires seront fictives.'
      } Le vrai tournoi ne change pas et personne n’est prévenu.</p>` +
        PI.form(
          `<div class="pi-deux">${PI.champ('paires', 'Paires', Math.max(n, +t.maxPairs || 16), { mode: 'numeric', max: 3 })}${PI.champ('terrains', 'Terrains', T.courts.length, { mode: 'numeric', max: 2 })}</div>` +
            PI.champ('debut', 'Début', t.startTime, { type: 'time' }) +
            PI.choix('formule', 'Formule', Object.entries(E.FORMULAS), t.formula || 'tf') +
            PI.choix(
              'format',
              'Format des matchs',
              E.FORMAT_KEYS.map(k => [k, `${k} · ${E.FORMATS[k].name}`]),
              t.formatMain
            )
        ),
      `${PI.pied('lancerSimu', 'Tout simuler')}<button class="bouton bouton--surface bouton--plein" type="button" data-a="lancerSimu" data-pas="1">Avancer étape par étape</button>`
    );
  };
  /* la copie : sans convocations ni tirage, avec les réglages essayés et les places libres remplies */
  function preparer(reel, o) {
    const T = PI.copie(reel),
      jouer = (type, payload) => E.reduce(T, { type, payload: payload || {} });
    delete T.prive;
    T.tournament.closed = false;
    if (T.draw) jouer('draw/reset');
    if (T.convoc) jouer('convoc/reset');
    const heure = o.debut !== T.tournament.startTime;
    jouer('tournament/update', { maxPairs: o.paires, startTime: o.debut, formula: o.formule, formatMain: o.format });
    while (T.courts.length < o.terrains) jouer('court/add');
    while (T.courts.length > o.terrains) jouer('court/remove', { id: T.courts[T.courts.length - 1].id });
    if (heure) T.courts.forEach(c => (c.start = o.debut));
    if (E.fictifsMissing(T)) jouer('pairs/fictifs');
    if (o.pas) return T;
    const poules = o.formule.startsWith('poules');
    if (o.formule === 'tf') jouer('convoc/prepare');
    jouer('draw/create');
    jouer('schedule/auto');
    if (poules) jouer('convoc/prepare');
    return T;
  }
  function lancer(o) {
    let T;
    try {
      T = preparer(D.simu ? D.simu.reel : D.T, o);
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Simulation impossible', detail: e.message });
      return;
    }
    choix = o;
    D.simuler(T);
    PI.S.etape.id = D.tid;
    PI.S.etape.etape = o.pas ? 'convocations' : 'jourj';
    PI.aller('tournoi', D.tid);
    if (o.pas) {
      PI.fermerPanneau();
      window.Socle.message({
        etat: 'info',
        titre: 'Simulation ouverte',
        detail: 'Convoque, tire au sort et programme.'
      });
    } else PI.A.bilanSimu();
  }
  PI.A.lancerSimu = d => {
    const o = PI.lire();
    o.paires = parseInt(o.paires, 10);
    o.terrains = parseInt(o.terrains, 10);
    if (!(o.paires >= 2 && o.paires <= 128)) return PI.erreur('paires', 'Entre 2 et 128 paires.');
    if (!(o.terrains >= 1 && o.terrains <= 20)) return PI.erreur('terrains', 'Entre 1 et 20 terrains.');
    if (!o.debut) return PI.erreur('debut', 'Choisis l’heure de début.');
    o.pas = !!d.pas;
    lancer(o);
  };
  PI.A.reprendreSimu = () => {
    const g = D.simuGardee();
    if (!g) return;
    choix = null;
    D.simuler(g.T);
    PI.S.etape.id = D.tid;
    PI.S.etape.etape = M.etape();
    PI.aller('tournoi', D.tid);
    PI.A.bilanSimu();
  };
  PI.A.refaireSimu = () => {
    const t = D.T.tournament;
    lancer(
      Object.assign(
        choix || {
          paires: +t.maxPairs || vivantes(D.T).length,
          terrains: D.T.courts.length,
          debut: t.startTime,
          formule: t.formula || 'tf',
          format: t.formatMain
        },
        { pas: false }
      )
    );
  };

  /* ---------- le bilan : ce que la journée donnerait ---------- */
  const fait = (nom, val, detail) =>
    `<div class="carte-chiffre"><span class="carte-chiffre__nom">${esc(nom)}</span><span class="carte-chiffre__valeur">${esc(val)}</span>${detail ? `<span class="carte-chiffre__detail">${esc(detail)}</span>` : ''}</div>`;
  PI.A.bilanSimu = () => {
    if (!D.simu) return;
    const T = D.T,
      tire = !!(T.draw && T.draw.built),
      reel = D.simu.reel;
    const pied = `<button class="bouton bouton--principal bouton--plein" type="button" data-fermer>Voir la simulation</button><button class="bouton bouton--surface bouton--plein" type="button" data-a="refaireSimu">${P('recharger')}<span class="bouton__nom">${tire ? 'Refaire un tirage' : 'Tout simuler'}</span></button>${
      reel.draw || reel.convoc || reel.tournament.closed
        ? ''
        : `<button class="bouton bouton--surface bouton--plein" type="button" data-a="garderSimu">Garder ces réglages</button>`
    }<button class="bouton bouton--discret bouton--plein" type="button" data-a="quitterSimu">Quitter la simulation</button>`;
    if (!tire)
      return PI.panneau(
        'Bilan',
        PI.etat('horloge', 'Pas encore d’horaires', 'Fais le tirage dans la simulation, ou lance-la d’un coup.'),
        pied,
        'Simulation'
      );
    const jouent = vivantes(T).filter(p => T.draw.entrants.includes(p.id)),
      faux = jouent.filter(E.isFictif).length,
      tl = M.horaires(),
      l = Object.values(tl),
      premier = Math.min(...l.map(x => x.start)),
      jours = new Set(l.map(x => PI.iso(new Date(x.start)))).size,
      groupes = T.convoc ? E.convocState(T).groupes : [],
      repos = M.aSuivre()
        .map(m => ({ m, r: M.repos(m) }))
        .filter(x => x.r),
      sans = M.nonProgrammes().length;
    PI.panneau(
      'Bilan',
      `<div class="rangee-chiffres pi-chiffres">${fait('Premier match', l.length ? PI.heure(premier) : '—')}${fait('Fin prévue', l.length ? PI.heure(M.finEstimee()) : '—', jours > 1 ? PI.pluriel(jours, 'jour') : '')}${fait('Matchs', M.compte().total, sans ? `${sans} sans terrain` : `sur ${PI.pluriel(T.courts.length, 'terrain')}`)}${fait('Repos courts', repos.length)}</div>${
        groupes.length
          ? `<h3 class="pi-section">Convocations</h3><div class="liste">${groupes.map(g => `<div class="ligne"><span class="pi-heure">${esc(PI.heure(g.convoc))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(PI.pluriel(g.ids.length, 'paire'))}</span><span class="ligne__detail">Premier match à ${esc(PI.heure(g.match))}</span></span></div>`).join('')}</div>`
          : ''
      }<h3 class="pi-section">Fin par terrain</h3><div class="liste">${T.courts
        .map(c => {
          const x = l.filter(y => y.court === c.id);
          return `<div class="ligne"><span class="pi-heure">${x.length ? esc(PI.heure(Math.max(...x.map(y => y.end)))) : '—'}</span><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">${esc(PI.pluriel(x.length, 'match', 'matchs'))}</span></span></div>`;
        })
        .join('')}</div>${
        repos.length
          ? `<h3 class="pi-section">Repos courts</h3><div class="liste">${repos
              .map(
                x =>
                  `<div class="ligne">${P('attention', 'pi-alerte')}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(x.r.paire))}</span><span class="ligne__detail">Avant M${x.m.num} : ${x.r.aura} min sur ${x.r.faut}</span></span></div>`
              )
              .join('')}</div>`
          : ''
      }`,
      pied,
      `Simulation · ${PI.pluriel(jouent.length, 'paire')}${faux ? `, dont ${PI.pluriel(faux, 'fictive')}` : ''}`
    );
  };
  PI.A.quitterSimu = () => {
    PI.fermerPanneau();
    D.quitterSimu();
    PI.S.etape.etape = M.etape();
    PI.aller('tournoi', D.tid);
    window.Socle.message({
      etat: 'info',
      titre: 'Retour au vrai tournoi',
      detail: 'Ta simulation reste sur cet appareil.'
    });
  };

  /* ---------- garder les réglages essayés : formule, format, début, nombre de paires et de terrains ---------- */
  PI.A.garderSimu = async () => {
    const S = D.T,
      s = S.tournament;
    if (
      !(await PI.confirmer({
        titre: 'Garder ces réglages ?',
        texte: `Le vrai tournoi prend la formule, le format, le début, les ${s.maxPairs} paires au plus et les terrains de la simulation. Le tirage et les paires fictives n’y vont pas.`,
        oui: 'Garder'
      }))
    )
      return;
    const champs = {};
    ['maxPairs', 'startTime', 'formula', 'formatMain', 'formatFinal', 'convocAvance'].forEach(k => {
      if (s[k] !== undefined && s[k] !== D.simu.reel.tournament[k]) champs[k] = s[k];
    });
    PI.fermerPanneau();
    D.quitterSimu();
    try {
      if (Object.keys(champs).length) await D.agir('tournament/update', champs);
      for (const c of D.T.courts.slice())
        if (!S.courts.some(x => x.id === c.id)) await D.agir('court/remove', { id: c.id });
      const connus = new Set(D.T.courts.map(c => c.id));
      for (const c of S.courts) {
        const v = D.T.courts.find(x => x.id === c.id);
        if (v) {
          if (v.start !== c.start || v.name !== c.name)
            await D.agir('court/update', { id: c.id, fields: { name: c.name, start: c.start } });
          continue;
        }
        await D.agir('court/add', { name: c.name });
        await D.confirme(); // le serveur donne son numéro au terrain : on l'attend avant de régler son heure
        const neuf = D.T.courts.find(x => !connus.has(x.id));
        if (!neuf) continue;
        connus.add(neuf.id);
        if (neuf.start !== c.start) await D.agir('court/update', { id: neuf.id, fields: { start: c.start } });
      }
      window.Socle.message({ etat: 'reussi', titre: 'Réglages gardés', detail: 'Ils sont dans le vrai tournoi.' });
    } catch (e) {
      /* le refus est déjà affiché */
    }
    PI.S.etape.etape = 'preparer';
    PI.aller('tournoi', D.tid);
  };
})();
