/* Nouvelle /Pista — pista/interne.js : le tournoi interne du club (simple ou double, tennis ou padel), écrit de zéro
   le 22/12/2026. Trois vues : Participants, Tableau, Matchs. Règles FFT, tirages, contrôles et classements viennent du
   moteur partagé avec le serveur (/js/interne.js, window.Int) ; actions int/*. Les adhérents du club viennent de
   GET /api/t/:id/membres (juge-arbitre et adjoints). */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    Int = window.Int;
  const rien = () => {};
  const S = (PI.S.interne = { id: '', vue: '', filtre: 'jouer', membres: null, q: '', choisis: new Set() });
  const I = () => D.T.int;
  const nom = x =>
    x ? Int.nomDe(I(), x).replace(/poule ([a-z])\b/, (m, l) => 'poule ' + l.toUpperCase()) : 'À définir';
  /* un côté de match : le joueur, ou d'où il viendra (« Qualifié 1 du tableau 1 ») */
  const cote = (m, s) => {
    if (m[s] || m.r) return nom(m[s]);
    const t = Int.tabsOf(I()).find(x => x.rounds[0].includes(m));
    return nom(t && t.lines[2 * m.i + (s === 'a' ? 0 : 1)]);
  };
  const tire = () => Int.tabsOf(I()).length + Int.poulesOf(I()).length > 0;
  const joue = t => t.rounds.flat().some(m => m.w && !m.bye);
  const jourFin = d => (d ? 'avant le ' + PI.jourCourt(d).toLowerCase() : '');
  const essai = f => {
    try {
      return f() || [];
    } catch (e) {
      return [];
    }
  };
  const VUES = [
    ['participants', 'Participants'],
    ['tableau', 'Tableau'],
    ['matchs', 'Matchs']
  ];
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueInterne"]')) return;
    S.vue = ev.detail.valeur;
    PI.redessiner();
  });

  PI.ECRANS.interne = {
    menu: 'tournois',
    parent: 'tournois',
    titre: id => PI.titreTournoi(id, 'Tournoi interne'),
    outils: id =>
      D.T && D.tid === id && D.T.int
        ? `<button class="bouton-picto" type="button" data-a="plusTournoi" aria-label="Autres actions">${P('plusdoptions')}</button>`
        : '',
    corps: id => {
      const attente = PI.attendre(id);
      if (attente) return attente;
      if (!Int.isInterne(D.T)) return PI.etat('attention', 'Ce n’est pas un tournoi interne', '');
      if (S.id !== id) Object.assign(S, { id, vue: tire() ? 'matchs' : 'participants', membres: null });
      return PI.segments('vueInterne', VUES, S.vue, 'Vue') + { participants, tableau, matchs }[S.vue]();
    }
  };

  /* ---------- Participants, réglages, tirage ---------- */
  const MODES = { tableaux: 'Tableaux', poules: 'Poules puis tableau', tmc: 'Multi-chances (TMC)' };
  function participants() {
    const x = I(),
      t = D.T.tournament,
      fini = x.status === 'done',
      l = x.players.slice().sort((a, b) => Int.rang(b.cl) - Int.rang(a.cl) || a.n.localeCompare(b.n, 'fr')),
      suivant = (!x.mode || x.mode === 'tableaux') && !essaiChampion() ? prochain() : null;
    return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal"><h2 class="pi-section">${esc(PI.pluriel(l.length, 'participant'))}</h2>${
      l.length
        ? `<div class="liste">${l
            .map(
              p =>
                `<button class="ligne" type="button" data-a="ficheInt" data-id="${esc(p.id)}">${PI.avatar(p.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(p.n)}</span><span class="ligne__detail">${esc(['Classement ' + (p.cl || 'NC'), p.seed ? 'Tête de série ' + p.seed : ''].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : PI.etat('groupe', 'Aucun participant', 'Ajoute les adhérents du club, ou écris un nom.')
    }${fini ? '' : `<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterInt">${P('plus')}<span class="bouton__nom">Ajouter un participant</span></button>`}</div>
    <aside class="pi-bureau__cote"><h2 class="pi-section">Réglages</h2><div class="liste"><div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(x.sport)} · ${x.simple ? 'simple' : 'double'}</span><span class="ligne__detail">${esc(MODES[x.mode || 'tableaux'])}</span></span></div><div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${x.format ? 'Format ' + x.format : 'Score libre'}</span><span class="ligne__detail">${esc(x.format ? Int.FORMATS[x.format].l : 'Le score s’écrit comme tu veux')}</span></span></div>${
      x.mode === 'poules'
        ? `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(PI.pluriel(x.pcfg.n, 'poule'))}</span><span class="ligne__detail">${esc(PI.pluriel(x.pcfg.q, 'qualifié'))} par poule</span></span></div>`
        : ''
    }</div>${
      fini
        ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="rouvrirInt">Rouvrir le tournoi</button>`
        : `<button class="bouton bouton--surface bouton--plein" type="button" data-a="reglerInt">${P('crayon')}<span class="bouton__nom">Modifier</span></button>${
            !x.mode || x.mode === 'tableaux'
              ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="decouperInt">${P('tableau')}<span class="bouton__nom">Tableaux par classement · ${(x.struct || []).length + 1}</span></button>`
              : ''
          }
      <h2 class="pi-section">Tirage</h2>${
        tire()
          ? `<p class="t-corps">Le tirage est fait.</p>`
          : `<button class="bouton bouton--principal bouton--plein" type="button" data-a="tirerInt"${l.length < 2 ? ' disabled' : ''}>Tirer au sort</button><button class="bouton bouton--surface bouton--plein" type="button" data-a="tirerInt" data-vierge="1"${l.length < 2 ? ' disabled' : ''}>Placer les joueurs moi-même</button>`
      }${
        suivant && (x.struct || []).length
          ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="tirerTabInt">Tirer « ${esc(suivant.spec.nom)} »</button>`
          : ''
      }${
        tire() && !Int.allMatches(x).some(m => m.w && !m.bye)
          ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="annulerInt">Annuler le tirage</button>`
          : ''
      }`
    }${t.dateEnd ? `<p class="pi-fin">Fin : ${esc(PI.jourCourt(t.dateEnd).toLowerCase())}</p>` : ''}</aside></div>`;
  }
  const essaiChampion = () => tire() && Int.champion(I());
  const prochain = () => {
    try {
      return Int.prochain(I());
    } catch (e) {
      return null;
    }
  };
  async function chargerMembres() {
    if (D.mode !== 'live' || S.membres) return;
    const d = await PI.appel('/api/t/' + encodeURIComponent(D.tid) + '/membres').catch(() => ({ membres: [] }));
    S.membres = d.membres || [];
  }
  PI.A.ajouterInt = async () => {
    await chargerMembres();
    S.q = '';
    PI.panneau(
      'Ajouter un participant',
      `${PI.form(PI.champ('n', I().simple ? 'Nom, ou recherche d’un adhérent' : 'Nom de l’équipe, ou recherche', '') + PI.champ('cl', 'Classement', '', { max: 5, aide: 'NC, 30/1, 15/4… Laisse vide pour non classé.' }))}<div data-membres-int>${listeMembres()}</div>`,
      PI.pied('garderInt', 'Ajouter ce nom')
    );
  };
  function listeMembres() {
    const deja = new Set(I().players.flatMap(p => p.ks || [])),
      q = PI.plat(S.q),
      l = (S.membres || []).filter(m => !deja.has(m.k) && (!q || PI.plat(m.n).includes(q))).slice(0, 12);
    return l.length
      ? `<h3 class="pi-section">Adhérents du club</h3><div class="liste">${l
          .map(
            m =>
              `<button class="ligne" type="button" data-a="membreInt" data-k="${esc(m.k)}">${PI.avatar(m.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(m.n)}</span><span class="ligne__detail">${esc(m.cl || 'NC')}</span></span>${P('plus')}</button>`
          )
          .join('')}</div>`
      : '';
  }
  document.addEventListener('input', ev => {
    if (!ev.target.matches('#pi-panneau [name="n"]')) return;
    const z = document.querySelector('[data-membres-int]');
    if (!z) return;
    S.q = ev.target.value;
    z.innerHTML = listeMembres();
  });
  const ajoute = (p, z) =>
    D.agir('int/player/add', p).then(() => {
      window.Socle.message({ etat: 'reussi', titre: 'Participant ajouté', detail: p.n, duree: 2500 });
      if (z) z.innerHTML = listeMembres();
    }, rien);
  PI.A.membreInt = d => {
    const m = S.membres.find(x => x.k === d.k);
    ajoute({ n: m.n, k: m.k, cl: m.cl }, document.querySelector('[data-membres-int]'));
  };
  const clValide = o => {
    if (!o.cl || Int.clNorm(o.cl)) return true;
    PI.erreur('cl', 'Classement inconnu. Exemples : NC, 30/1, 15/4, 5/6.');
    return false;
  };
  PI.A.garderInt = () => {
    const o = PI.lire();
    if (!o.n) return PI.erreur('n', 'Écris un nom.');
    if (!clValide(o)) return;
    ajoute({ n: o.n, cl: o.cl }).then(() => {
      const c = document.querySelector('#pi-panneau [name="n"]');
      if (c) {
        c.value = '';
        c.focus();
      }
    });
  };
  PI.A.ficheInt = d => {
    const p = I().players.find(x => x.id === d.id);
    PI.panneau(
      p.n,
      PI.form(
        PI.champ('cl', 'Classement', p.cl || 'NC', { max: 5 }) +
          PI.champ('seed', 'Tête de série', p.seed || '', {
            mode: 'numeric',
            max: 2,
            aide: 'Laisse vide : le classement décide.'
          })
      ),
      PI.pied('garderFicheInt', 'Enregistrer', ` data-id="${esc(p.id)}"`) +
        `<button class="action-panneau action-panneau--danger" type="button" data-a="retirerInt" data-id="${esc(p.id)}">${P('corbeille')}<span class="bouton__nom">Retirer</span></button>`
    );
  };
  PI.A.garderFicheInt = async d => {
    const o = PI.lire(),
      p = I().players.find(x => x.id === d.id);
    if (!clValide(o)) return;
    try {
      if ((Int.clNorm(o.cl) || 'NC') !== (p.cl || 'NC')) await D.agir('int/player/cl', { id: d.id, cl: o.cl });
      if ((+o.seed || 0) !== (+p.seed || 0)) await D.agir('int/player/seed', { id: d.id, seed: +o.seed || 0 });
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Participant modifié', detail: p.n });
    } catch (e) {
      /* refus déjà affiché */
    }
  };
  PI.A.retirerInt = d => {
    const p = I().players.find(x => x.id === d.id);
    D.agir('int/player/remove', { id: d.id }).then(() => {
      PI.fermerPanneau();
      PI.fait('Participant retiré', p.n);
    }, rien);
  };
  PI.A.reglerInt = () => {
    const x = I(),
      t = D.T.tournament,
      fixe = tire(),
      L = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [String(a + i), String(a + i)]);
    PI.panneau(
      'Le tournoi interne',
      PI.form(
        PI.champ('name', 'Nom', t.name) +
          `<div class="pi-deux">${PI.champ('dateStart', 'Début', t.dateStart, { type: 'date' })}${PI.champ('dateEnd', 'Fin', t.dateEnd, { type: 'date' })}</div>` +
          PI.choix('categorie', 'Catégorie', Object.entries(Int.CATEGORIES), x.categorie || 'seniors') +
          (x.sport === 'Tennis'
            ? PI.choix(
                'format',
                'Format des matchs',
                [['0', 'Score libre']].concat(Object.entries(Int.FORMATS).map(([k, f]) => [k, `Format ${k} · ${f.l}`])),
                String(x.format || 0)
              )
            : '') +
          (fixe
            ? ''
            : PI.choix(
                'simple',
                'On joue en',
                [
                  ['1', 'Simple'],
                  ['', 'Double']
                ],
                x.simple ? '1' : ''
              ) +
              PI.choix('mode', 'Formule', Object.entries(MODES), x.mode || 'tableaux') +
              `<div class="pi-deux">${PI.choix('n', 'Nombre de poules', L(1, 16), String(x.pcfg.n || 2))}${PI.choix('q', 'Qualifiés par poule', L(1, 3), String(x.pcfg.q || 1))}</div><p class="t-petit t-second">Les poules ne servent que pour « Poules puis tableau ».</p>`) +
          PI.champ('terrains', 'Terrains', (x.terrains || []).join(', '), {
            max: 200,
            aide: 'Séparés par une virgule.'
          }) +
          PI.champ('regle', 'Règlement, lu par les joueurs', x.regle, { long: true, lignes: 5 })
      ),
      PI.pied('garderReglesInt', 'Enregistrer')
    );
  };
  PI.A.garderReglesInt = () => {
    const o = PI.lire(),
      p = {
        name: o.name,
        dateStart: o.dateStart,
        dateEnd: o.dateEnd,
        categorie: o.categorie,
        regle: o.regle,
        terrains: o.terrains.split(',')
      };
    if (!o.name) return PI.erreur('name', 'Donne un nom au tournoi.');
    if (o.dateEnd && o.dateEnd < o.dateStart) return PI.erreur('dateEnd', 'La fin vient après le début.');
    if (o.simple !== undefined) p.simple = !!o.simple;
    if (o.format !== undefined) p.format = +o.format;
    if (o.mode !== undefined) {
      p.mode = o.mode;
      if (o.mode === 'poules') p.pcfg = { n: +o.n, q: +o.q, max: I().pcfg.max || '' };
    }
    D.agir('int/setup', p).then(() => {
      PI.fermerPanneau();
      PI.fait('Tournoi enregistré', o.name);
    }, rien);
  };
  /* tableaux successifs : du plus faible classement au tableau final */
  PI.A.decouperInt = () => {
    const st = I().struct || [];
    PI.panneau(
      'Tableaux par classement',
      `<p class="t-petit t-second">Les moins bien classés jouent un premier tableau ; ses qualifiés entrent dans le suivant.</p><div class="liste">${st
        .map(
          (x, k) =>
            `<div class="ligne"><span class="pi-rang">${k + 1}</span><span class="ligne__textes"><span class="ligne__titre">Jusqu’à ${esc(x.max)}</span><span class="ligne__detail">${esc(PI.pluriel(x.q, 'qualifié'))}</span></span><button class="bouton-picto" type="button" data-a="retirerDecoupe" data-k="${k}" aria-label="Retirer ce tableau">${P('fermer')}</button></div>`
        )
        .join(
          ''
        )}<div class="ligne"><span class="pi-rang">${st.length + 1}</span><span class="ligne__textes"><span class="ligne__titre">Tableau final</span><span class="ligne__detail">Tous les autres</span></span></div></div>${PI.form(
        `<div class="pi-deux">${PI.choix(
          'max',
          'Classement le plus haut',
          Int.ECHELONS.map(c => [c, c]),
          '30/1'
        )}${PI.choix(
          'q',
          'Qualifiés',
          Array.from({ length: 16 }, (_, i) => [String(i + 1), String(i + 1)]),
          '2'
        )}</div>`
      )}`,
      PI.pied('ajouterDecoupe', 'Ajouter ce tableau')
    );
  };
  const poserDecoupe = st =>
    D.agir('int/setup', {
      struct: st.sort((a, b) => Int.rang(a.max) - Int.rang(b.max))
    }).then(() => PI.A.decouperInt(), rien);
  PI.A.ajouterDecoupe = () => {
    const o = PI.lire();
    poserDecoupe((I().struct || []).concat({ max: o.max, q: +o.q }));
  };
  PI.A.retirerDecoupe = d => poserDecoupe((I().struct || []).filter((x, k) => k !== +d.k));
  PI.A.tirerInt = async d => {
    if (
      !(await PI.confirmer({
        titre: d.vierge ? 'Créer les tableaux vides ?' : 'Tirer au sort ?',
        texte: d.vierge
          ? 'Tu places ensuite chaque joueur sur sa ligne.'
          : 'Les joueurs sont prévenus de leur adversaire dans /Buvette.',
        oui: d.vierge ? 'Créer les tableaux' : 'Tirer au sort'
      }))
    )
      return;
    D.agir('int/draw', d.vierge ? { vierge: true } : {}).then(() => {
      S.vue = 'tableau';
      PI.redessiner();
      PI.fait(d.vierge ? 'Tableaux créés' : 'Tirage fait', '');
    }, rien);
  };
  PI.A.tirerTabInt = () =>
    D.agir('int/tab/draw', {}).then(() => {
      S.vue = 'tableau';
      PI.redessiner();
      PI.fait('Tableau tiré', '');
    }, rien);
  PI.A.annulerInt = async () => {
    if (
      await PI.confirmer({
        titre: 'Annuler le tirage ?',
        texte: 'Les tableaux et les dates des matchs sont effacés. Les participants restent.',
        oui: 'Annuler le tirage',
        danger: true
      })
    )
      D.agir('int/undraw', {}).then(() => PI.fait('Tirage annulé', ''), rien);
  };

  /* ---------- Tableau ---------- */
  const boite = m => {
    const ligne = s =>
      `<span class="pi-boite__cote${m.w && m.w === m[s] ? ' pi-boite__cote--gagne' : ''}"><span>${esc(cote(m, s))}</span></span>`;
    if (m.bye)
      return `<div class="pi-boite pi-boite--exempt"><span class="pi-boite__cote"><span>${esc(nom(m.a === 'BYE' ? m.b : m.a))}</span><b>Exempt</b></span></div>`;
    return `<button class="pi-boite" type="button" data-a="matchInt" data-id="${esc(m.id)}">${ligne('a')}${ligne('b')}<span class="pi-boite__tete">${esc(m.w ? (m.wo ? 'Forfait' : m.sc || '') + (m.conf ? '' : ' · à confirmer') : Int.progNom(m) || ' ')}</span></button>`;
  };
  function tableau() {
    const x = I();
    if (!tire()) return PI.etat('tableau', 'Pas encore de tableau', 'Il apparaît après le tirage, dans Participants.');
    const al = essai(() => Int.controles(x)),
      cons =
        x.mode === 'tmc' || x.status === 'done' || Int.tabsOf(x).some(t => t.role === 'consol')
          ? []
          : essai(() => Int.consolables(x));
    return `${
      al.length
        ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">${esc(PI.pluriel(al.length, 'point à vérifier', 'points à vérifier'))}</span><span class="bandeau__detail">${esc(al[0].txt)}</span></span>${al.length > 1 ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="alertesInt">Tout voir</button>` : ''}</div>`
        : ''
    }${Int.poulesOf(x)
      .map(
        po =>
          `<section class="pi-poule"><h2 class="pi-section">${esc(po.nom)}</h2><div class="pi-table"><table><thead><tr><th>Place</th><th>Joueur</th><th>Joués</th><th>Gagnés</th><th>Points</th></tr></thead><tbody>${Int.classementPoule(
            x,
            po
          )
            .map(
              (r, i) =>
                `<tr><td>${i + 1}</td><td>${esc(nom(r.id))}</td><td>${r.j}</td><td>${r.g}</td><td><b>${r.pts}</b></td></tr>`
            )
            .join('')}</tbody></table></div><div class="pi-creneau">${po.matches.map(boite).join('')}</div>${
            po.matches.some(m => m.w)
              ? ''
              : `<button class="bouton bouton--discret" type="button" data-a="composerPoule" data-k="${po.k}">Changer un joueur de poule</button>`
          }</section>`
      )
      .join('')}${Int.tabsOf(x)
      .map(
        t =>
          `<h2 class="pi-section">${esc(t.nom)}</h2><div class="pi-arbre" tabindex="0" role="group" aria-label="${esc(t.nom)}, à faire défiler">${t.rounds
            .map(
              (r, i) =>
                `<div class="pi-arbre__tour"><button class="pi-arbre__date" type="button" data-a="dateTour" data-t="${esc(t.id)}" data-r="${i}"><b>${esc(Int.nomTour(x, r[0]).split(' · ').pop())}</b><span>${esc((t.tours[i] || {}).fin ? jourFin(t.tours[i].fin) : 'Fixer une date limite')}</span></button><div class="pi-arbre__matchs">${r.map(boite).join('')}</div></div>`
            )
            .join('')}</div>${
            joue(t) || x.status === 'done'
              ? ''
              : `<button class="bouton bouton--discret" type="button" data-a="composerInt" data-t="${esc(t.id)}">Changer les places</button>`
          }`
      )
      .join('')}${
      cons.length > 1
        ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="consolanteInt">Faire une consolante · ${cons.length} battus</button>`
        : ''
    }`;
  }
  PI.A.alertesInt = () =>
    PI.panneau(
      'Points à vérifier',
      `<ul class="pi-pas">${essai(() => Int.controles(I()))
        .concat(essai(() => Int.alertes(I())))
        .map(a => `<li>${esc(a.txt)}</li>`)
        .join('')}</ul>`
    );
  PI.A.dateTour = d => {
    const t = Int.tabsOf(I()).find(x => x.id === d.t);
    PI.panneau(
      'Date limite du tour',
      PI.form(PI.champ('fin', 'Les matchs se jouent avant le', (t.tours[+d.r] || {}).fin, { type: 'date' })),
      PI.pied('garderTour', 'Enregistrer', ` data-t="${esc(d.t)}" data-r="${d.r}"`)
    );
  };
  PI.A.garderTour = d =>
    D.agir('int/tour', { t: d.t, r: +d.r, fin: PI.lire().fin }).then(() => {
      PI.fermerPanneau();
      PI.fait('Date limite enregistrée', '');
    }, rien);
  /* composer : une ligne du premier tour reçoit un autre joueur, qui échange sa place */
  PI.A.composerInt = d => {
    const t = Int.tabsOf(I()).find(x => x.id === d.t);
    PI.panneau(
      'Changer les places',
      `<div class="liste">${t.lines
        .map(
          (x, L) =>
            `<button class="ligne" type="button" data-a="ligneInt" data-t="${esc(t.id)}" data-l="${L}"><span class="pi-rang">${L + 1}</span><span class="ligne__textes"><span class="ligne__titre">${esc(nom(x))}</span>${(t.ts || {})[x] ? `<span class="ligne__detail">Tête de série ${t.ts[x]}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</button>`
        )
        .join('')}</div>`,
      '',
      t.nom
    );
  };
  PI.A.ligneInt = d => {
    const t = Int.tabsOf(I()).find(x => x.id === d.t),
      ici = t.lines[+d.l],
      places = [...new Set(Int.tabsOf(I()).flatMap(x => x.lines))].filter(x => Int.estTok(x)),
      l = ['BYE'].concat(
        I().players.map(p => p.id),
        t.lines.filter(x => places.includes(x))
      );
    PI.panneau(
      `Ligne ${+d.l + 1}`,
      `${
        I().players.some(p => p.id === ici)
          ? `${PI.form(PI.champ('n', 'Tête de série', (t.ts || {})[ici] || '', { mode: 'numeric', max: 2 }))}${PI.pied('poserTs', 'Enregistrer la tête de série', ` data-t="${esc(d.t)}" data-id="${esc(ici)}"`)}`
          : ''
      }<h3 class="pi-section">Mettre à cette place</h3><div class="liste">${l
        .map(
          x =>
            `<button class="ligne" type="button" data-a="poserLigne" data-t="${esc(d.t)}" data-l="${d.l}" data-x="${esc(x)}" aria-pressed="${x === ici}"><span class="ligne__textes"><span class="ligne__titre">${esc(nom(x))}</span></span>${x === ici ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`,
      '',
      nom(ici)
    );
  };
  PI.A.poserLigne = d => D.agir('int/line', { t: d.t, L: +d.l, x: d.x }).then(() => PI.A.composerInt({ t: d.t }), rien);
  PI.A.poserTs = d =>
    D.agir('int/ts', { t: d.t, id: d.id, n: +PI.lire().n || 0 }).then(() => PI.A.composerInt({ t: d.t }), rien);
  PI.A.composerPoule = d => {
    const po = Int.poulesOf(I()).find(x => x.k === +d.k),
      autres = Int.poulesOf(I()).filter(x => x !== po);
    PI.panneau(
      'Changer de poule',
      PI.form(
        PI.choix(
          'id',
          'Joueur',
          po.joueurs.map(id => [id, nom(id)]),
          po.joueurs[0]
        ) +
          PI.choix(
            'vers',
            'Échanger avec, ou déplacer vers',
            autres.flatMap(x => [
              [x.k + '|', x.nom + ' (sans échange)'],
              ...x.joueurs.map(id => [x.k + '|' + id, `${nom(id)} · ${x.nom}`])
            ]),
            ''
          )
      ),
      autres.length ? PI.pied('poserPoule', 'Changer') : ''
    );
  };
  PI.A.poserPoule = () => {
    const o = PI.lire(),
      [k, avec] = o.vers.split('|');
    D.agir('int/poule/move', { id: o.id, k: +k, avec: avec || undefined }).then(() => {
      PI.fermerPanneau();
      PI.fait('Poules modifiées', '');
    }, rien);
  };
  PI.A.consolanteInt = () => {
    S.choisis = new Set();
    dessinerConsolante();
  };
  const dessinerConsolante = () =>
    PI.panneau(
      'Consolante',
      `<p class="t-petit t-second">Choisis les battus qui veulent continuer.</p><div class="liste">${Int.consolables(
        I()
      )
        .map(
          p =>
            `<button class="ligne" type="button" role="checkbox" aria-checked="${S.choisis.has(p.id)}" data-a="choisirConsol" data-id="${esc(p.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(p.n)}</span></span><span data-coche>${S.choisis.has(p.id) ? P('cocher') : ''}</span></button>`
        )
        .join('')}</div>`,
      PI.pied('creerConsol', 'Créer la consolante')
    );
  PI.A.choisirConsol = (d, b) => {
    const mis = !S.choisis.has(d.id);
    if (mis) S.choisis.add(d.id);
    else S.choisis.delete(d.id);
    b.setAttribute('aria-checked', mis);
    b.querySelector('[data-coche]').innerHTML = mis ? P('cocher') : '';
  };
  PI.A.creerConsol = () => {
    if (S.choisis.size < 2) return window.Socle.message({ etat: 'attention', titre: 'Choisis au moins deux joueurs' });
    D.agir('int/consol', { ids: [...S.choisis] }).then(() => {
      PI.fermerPanneau();
      PI.fait('Consolante créée', '');
    }, rien);
  };

  /* ---------- Matchs ---------- */
  const GROUPES = [
    ['jouer', 'À jouer'],
    ['confirmer', 'À confirmer'],
    ['joues', 'Joués']
  ];
  function matchs() {
    const x = I();
    if (!tire()) return PI.etat('jouer', 'Pas encore de match', 'Fais d’abord le tirage, dans Participants.');
    const reels = Int.allMatches(x).filter(m => !m.bye),
      par = {
        jouer: reels
          .filter(m => Int.etat(m) === 'ready')
          .sort((a, b) => ((a.d || '9') + (a.h || '')).localeCompare((b.d || '9') + (b.h || ''))),
        confirmer: reels.filter(m => Int.etat(m) === 'pending'),
        joues: reels.filter(m => Int.etat(m) === 'done').sort((a, b) => (b.at || 0) - (a.at || 0))
      },
      l = par[S.filtre],
      al = essai(() => Int.alertes(x)),
      faits = par.joues.length;
    return `<div class="filtres pi-filtres" role="radiogroup" aria-label="Matchs à montrer">${GROUPES.map(
      ([v, n]) =>
        `<button class="filtre" type="button" role="radio" aria-checked="${S.filtre === v}" data-a="filtreInt" data-v="${v}">${n} · ${par[v].length}</button>`
    ).join('')}</div>${
      al.length
        ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Horaires à revoir</span><span class="bandeau__detail">${esc(al[0].txt)}</span></span><button class="bouton bouton--surface bouton--petit" type="button" data-a="alertesInt">Tout voir</button></div>`
        : ''
    }${
      l.length
        ? `<div class="liste">${l
            .map(
              m =>
                `<button class="ligne" type="button" data-a="matchInt" data-id="${esc(m.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(m.w ? nom(m.w) + ' bat ' + nom(m.w === m.a ? m.b : m.a) : nom(m.a) + ' – ' + nom(m.b))}</span><span class="ligne__detail">${esc([Int.nomTour(x, m), m.w ? (m.wo ? 'Forfait' : m.sc) : Int.progNom(m) || jourFin(Int.finDe(x, m))].filter(Boolean).join(' · '))}</span></span>${m.conteste ? '<span class="etiquette etiquette--attention">Contesté</span>' : P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : PI.etat('cocher', 'Rien ici', '')
    }${
      faits === reels.length && x.status !== 'done' && !essai(() => (prochainRestant() ? [1] : [])).length
        ? `<button class="bouton bouton--principal bouton--plein" type="button" data-a="finirInt">Terminer le tournoi</button>`
        : ''
    }${classement(x)}`;
  }
  // un tableau du découpage reste à tirer : le tournoi n'est pas fini
  const prochainRestant = () => (!I().mode || I().mode === 'tableaux') && !!prochain();
  const classement = x => {
    const l = essai(() => Int.places(x));
    return l.length
      ? `<h2 class="pi-section">Classement</h2><div class="liste">${l.map(r => `<div class="ligne"><span class="pi-place">${r.lo && r.lo > r.place ? r.place + '–' + r.lo : r.place}</span><span class="ligne__textes"><span class="ligne__titre">${esc(nom(r.id))}</span></span></div>`).join('')}</div>`
      : '';
  };
  PI.A.filtreInt = d => {
    S.filtre = d.v;
    PI.redessiner();
  };
  const trouver = id => Int.allMatches(I()).find(m => m.id === id);
  PI.A.matchInt = d => {
    const m = trouver(d.id),
      x = I(),
      pret = m.a && m.b && m.a !== 'BYE' && m.b !== 'BYE',
      fini = x.status === 'done',
      L = [['', 'Pas encore']].concat((x.terrains || []).map(t => [t, t]));
    PI.panneau(
      `${cote(m, 'a')} – ${cote(m, 'b')}`,
      `${m.conteste ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Résultat contesté</span><span class="bandeau__detail">${esc(m.conteste)}</span></span></div>` : ''}${
        fini
          ? `<p class="t-corps">${esc(m.sc || '')}</p>`
          : PI.form(
              (pret
                ? PI.choix(
                    'w',
                    'Vainqueur',
                    [
                      ['', 'Pas encore joué'],
                      [m.a, nom(m.a)],
                      [m.b, nom(m.b)]
                    ],
                    m.w || ''
                  ) +
                  PI.champ('sc', 'Score', m.wo ? '' : m.sc, {
                    max: 40,
                    aide: x.format ? 'Exemple : ' + Int.FORMATS[x.format].ex : ''
                  }) +
                  PI.choix(
                    'wo',
                    'Fin du match',
                    [
                      ['', 'Joué'],
                      ['1', 'Gagné par forfait']
                    ],
                    m.wo ? '1' : ''
                  )
                : '<p class="t-corps t-second">Ce match attend ses joueurs. Tu peux déjà le programmer.</p>') +
                `<div class="pi-deux">${PI.champ('d', 'Jour', m.d, { type: 'date' })}${PI.champ('h', 'Heure', m.h, { type: 'time' })}</div>` +
                (x.terrains && x.terrains.length
                  ? PI.choix('c', 'Terrain', L, m.c || '')
                  : PI.champ('c', 'Terrain', m.c, { max: 30 }))
            )
      }`,
      fini
        ? ''
        : PI.pied('garderMatchInt', 'Enregistrer', ` data-id="${esc(m.id)}"`) +
            (m.w
              ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="effacerMatchInt" data-id="${esc(m.id)}">Effacer le résultat</button>`
              : ''),
      Int.nomTour(x, m)
    );
  };
  PI.A.garderMatchInt = async d => {
    const o = PI.lire(),
      m = trouver(d.id);
    if (o.h && !o.d) return PI.erreur('d', 'Choisis aussi le jour.');
    try {
      if (o.d !== (m.d || '') || o.h !== (m.h || '') || o.c !== (m.c || ''))
        await D.agir('int/prog', { m: d.id, d: o.d, h: o.h, c: o.c });
      const change = o.w && (o.w !== m.w || (o.sc || '') !== (m.sc || '') || !!o.wo !== !!m.wo || !m.conf);
      if (change) {
        if (!o.wo && !o.sc && I().format) return PI.erreur('sc', 'Écris le score, vainqueur d’abord.');
        await D.agir('int/result', { m: d.id, w: o.w, sc: o.wo ? '' : o.sc, wo: !!o.wo });
      }
      PI.fermerPanneau();
      PI.fait(change ? 'Résultat enregistré' : 'Match enregistré', change ? nom(o.w) : Int.progNom(trouver(d.id)));
    } catch (e) {
      /* refus déjà affiché */
    }
  };
  PI.A.effacerMatchInt = d =>
    D.agir('int/reset', { m: d.id }).then(() => {
      PI.fermerPanneau();
      PI.fait('Résultat effacé', '');
    }, rien);
  PI.A.finirInt = async () => {
    if (
      await PI.confirmer({
        titre: 'Terminer le tournoi ?',
        texte: 'Les résultats s’inscrivent sur la fiche de chaque joueur. Tu pourras le rouvrir.',
        oui: 'Terminer'
      })
    )
      PI.cloture(true);
  };
  PI.A.rouvrirInt = () => PI.cloture(false);
})();
