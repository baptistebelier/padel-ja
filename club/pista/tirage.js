/* Nouvelle /Pista — pista/tirage.js : convocations et tirage (22/12/2026), écrits de zéro sur les composants du socle.
   Tableau direct : on convoque d'abord, on tire ensuite. Poules : le tirage donne à chaque paire l'heure de son premier
   match, les convocations viennent après. Qualifications : tirage seul (le moteur ne calcule pas d'heure par paire).
   Le tirage se fait d'un coup, ou carte par carte : la carte touchée est celle tirée au sort dans la salle.
   Actions du moteur : convoc/prepare, convoc/mode, convoc/avance, convoc/ajouter, draw/prepare, draw/flip,
   draw/flipRandom, draw/auto, draw/create, match/format. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const rien = () => {};
  const poules = () => String(D.T.tournament.formula || 'tf').startsWith('poules');
  const tire = () => !!(D.T.draw && D.T.draw.built);
  const nomJeton = t => (E.isPair(t) ? M.nomPaire(t) : E.tokenLabel(t));

  /* ---------- convocations ---------- */
  const AVANCES = [0, 10, 15, 20, 30, 45, 60];
  const MOTS = {
    envoyee: ['info', 'Envoyée'],
    acceptee: ['reussi', 'Acceptée'],
    present: ['reussi', 'Présente']
  };
  function apercu() {
    const non = E.convocPossible(D.T);
    if (non)
      return PI.etat(
        'horloge',
        'Pas encore de convocations',
        poules() && !tire() ? 'Fais d’abord le tirage : chaque paire aura l’heure de son premier match.' : non
      );
    const a = E.apercuConvoc(D.T);
    if (!a) return PI.etat('horloge', 'Pas encore de convocations', 'Il faut au moins 2 paires et un terrain.');
    const av = D.T.tournament.convocAvance == null ? 15 : +D.T.tournament.convocAvance;
    return `<p class="t-corps">${esc(PI.pluriel(a.n, 'paire'))} à convoquer.</p><div class="liste">${a.groupes
      .map(
        g =>
          `<div class="ligne"><span class="pi-heure">${esc(PI.heure(g.match - av * 60000))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(PI.pluriel(g.nb, 'paire'))}</span><span class="ligne__detail">Premier match à ${esc(PI.heure(g.match))}</span></span></div>`
      )
      .join('')}</div>${
      a.doute
        ? `<h3 class="pi-section">Premier tour sur plusieurs horaires</h3><div class="segments" role="radiogroup" aria-label="Façon de convoquer" data-seg-nom="modeConvoc">${[
            ['rotation', 'Chacun son heure'],
            ['unique', 'Tous à la première']
          ]
            .map(
              ([v, n]) =>
                `<button class="segment" type="button" role="radio" aria-checked="${a.mode === v}" data-valeur="${v}">${n}</button>`
            )
            .join('')}</div>`
        : ''
    }<button class="bouton bouton--surface bouton--plein" type="button" data-a="avanceConvoc">${P('horloge')}<span class="bouton__nom">Convoquer ${av ? av + ' min avant le match' : 'à l’heure du match'}</span></button><button class="bouton ${poules() || !tire() ? 'bouton--principal' : 'bouton--surface'} bouton--plein" type="button" data-a="preparerConvoc">Calculer les convocations</button>`;
  }
  function groupes() {
    const cs = E.convocState(D.T),
      attente = D.T.draw ? [] : E.selection(D.T).waiting;
    const alerte = cs.perime
      ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Convocations à refaire</span><span class="bandeau__detail">Les terrains, les formats ou le nombre de paires ont changé.</span></span></div>`
      : cs.forfaits.length
        ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">${esc(PI.pluriel(cs.forfaits.length, 'forfait'))} à remplacer</span><span class="bandeau__detail">Touche la paire pour choisir sa remplaçante.</span></span></div>`
        : '';
    return (
      alerte +
      cs.groupes
        .map(g => {
          const reste = g.ids.filter(id => !(cs.suivi[id] || {}).etat || cs.suivi[id].change);
          return `<h2 class="pi-section">Convoqués à ${esc(PI.heure(g.convoc))} · premier match ${esc(PI.heure(g.match))}</h2><div class="liste">${g.ids
            .map(id => {
              const s = cs.suivi[id] || {},
                mot = s.change ? ['attention', 'Heure changée'] : MOTS[s.etat] || ['neutre', 'À envoyer'];
              return `<button class="ligne" type="button" data-a="suiviConvoc" data-id="${esc(id)}">${PI.avatar(M.nomPaire(id))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(id))}</span>${(M.paire(id) || {}).withdrawn ? '<span class="ligne__detail">Forfait : à remplacer</span>' : ''}</span><span class="etiquette etiquette--${mot[0]}">${mot[1]}</span></button>`;
            })
            .join(
              ''
            )}</div><button class="bouton bouton--surface bouton--plein" type="button" data-a="ecrireGroupe" data-r="${g.r}">${P('envoyer')}<span class="bouton__nom">${reste.length ? `Convoquer ${esc(PI.pluriel(reste.length, 'paire'))}` : 'Écrire à ce groupe'}</span></button>`;
        })
        .join('') +
      (attente.length
        ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="ajouterConvoques">${P('plus')}<span class="bouton__nom">Convoquer une paire en attente</span></button>`
        : '')
    );
  }
  document.addEventListener('choix', ev => {
    if (ev.target.closest('[data-seg-nom="modeConvoc"]')) D.agir('convoc/mode', { mode: ev.detail.valeur }).catch(rien);
  });
  PI.A.avanceConvoc = () => {
    const v = D.T.tournament.convocAvance == null ? 15 : +D.T.tournament.convocAvance;
    PI.panneau(
      'Heure de convocation',
      `<div class="liste">${AVANCES.map(
        n =>
          `<button class="ligne" type="button" data-a="poserAvance" data-n="${n}" aria-pressed="${n === v}"><span class="ligne__textes"><span class="ligne__titre">${n ? n + ' min avant le match' : 'À l’heure du match'}</span></span>${n === v ? P('cocher') : ''}</button>`
      ).join('')}</div>`
    );
  };
  PI.A.poserAvance = d =>
    D.agir('convoc/avance', { min: +d.n }).then(() => {
      PI.fermerPanneau();
      PI.fait('Heure de convocation', +d.n ? d.n + ' min avant le match' : 'À l’heure du match');
    }, rien);
  PI.A.ajouterConvoques = () =>
    PI.panneau(
      'Convoquer une paire en attente',
      `<p class="t-petit t-second">Les horaires sont recalculés. Une paire déjà convoquée garde son heure quand c’est possible, sinon « Heure changée » te dit de la prévenir.</p><div class="liste">${E.selection(
        D.T
      )
        .waiting.map(
          p =>
            `<button class="ligne" type="button" data-a="ajouterConvoque" data-id="${esc(p.id)}">${PI.avatar(M.nomPaire(p.id))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(p.id))}</span><span class="ligne__detail">Poids ${esc(E.weightLabel(p))}</span></span>${P('plus')}</button>`
        )
        .join('')}</div>`
    );
  PI.A.ajouterConvoque = d =>
    D.agir('convoc/ajouter', { ids: [d.id] }).then(() => {
      PI.fermerPanneau();
      PI.fait('Paire convoquée', M.nomPaire(d.id));
    }, rien);

  /* ---------- le tirage carte par carte ---------- */
  function cartes(cur) {
    const { session, pot, index } = cur,
      cle = session.key + ':' + index,
      restent = pot.cards.filter(c => c.pos == null).length,
      der = D.T.draw.last;
    return `<p class="t-petit t-second">${esc(session.label)}${pot.hint ? ' · ' + esc(pot.hint) : ''}</p><h3 class="pi-tirage__pot">${esc(pot.label)}</h3>
      <div class="pi-cartes" role="group" aria-label="Cartes à tirer">${pot.cards
        .map(c =>
          c.pos == null
            ? `<button class="pi-carte" type="button" data-a="carte" data-n="${c.n}" data-pot="${esc(cle)}" aria-label="Retourner la carte ${c.n}">${c.n}</button>`
            : `<div class="pi-carte pi-carte--vue"><b>${esc(nomJeton(c.token))}</b><span>${esc(E.posLabel(session, c.pos))}</span></div>`
        )
        .join('')}</div>
      ${der ? `<p class="t-corps" role="status"><b>${esc(nomJeton(der.token))}</b> : ${esc(E.posLabel(D.T.draw.sessions.find(s => s.key === der.session) || session, der.pos).toLowerCase())}</p>` : ''}
      <div class="pi-tirage__pied"><button class="bouton bouton--principal" type="button" data-a="carteHasard" data-pot="${esc(cle)}">Tirer une carte au hasard</button><button class="bouton bouton--surface" type="button" data-a="toutTirer">Tout tirer · ${esc(PI.pluriel(restent, 'carte'))} ici</button><button class="bouton bouton--discret" type="button" data-a="annulerTirage">Annuler le tirage</button></div>`;
  }
  function tirage() {
    const cur = D.T.draw && !tire() ? E.currentPot(D.T.draw) : null;
    if (cur) return cartes(cur);
    if (tire())
      return `<p class="t-corps">Le tirage est fait : ${esc(PI.pluriel(M.compte().total, 'match', 'matchs'))}.</p><a class="bouton bouton--surface bouton--plein" href="#/programme">${P('agenda')}<span class="bouton__nom">Voir le programme</span></a><button class="bouton bouton--discret bouton--plein" type="button" data-a="annulerTirage">Annuler le tirage</button>`;
    const n = E.selection(D.T).main.length;
    if (n < 2) return `<p class="t-corps t-second">Il faut au moins 2 paires inscrites.</p>`;
    const sansConvoc = !poules() && (D.T.tournament.formula || 'tf') === 'tf' && !D.T.convoc;
    return `<p class="t-corps">${
      sansConvoc
        ? 'Convoque d’abord les paires : elles connaîtront leur heure sans connaître leur adversaire.'
        : 'Les têtes de série sont placées d’abord, les autres paires sont tirées au sort.'
    }</p><button class="bouton ${sansConvoc ? 'bouton--surface' : 'bouton--principal'} bouton--plein" type="button" data-a="tirage">Tirer d’un coup</button><button class="bouton bouton--surface bouton--plein" type="button" data-a="tirageCartes">${P('tableau')}<span class="bouton__nom">Tirer carte par carte</span></button>${
      D.T.convoc
        ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="annulerConvoc">Annuler les convocations</button>`
        : ''
    }`;
  }
  PI.A.tirageCartes = () =>
    D.agir('draw/prepare', { method: 'auto', spectacle: true }).then(() => {
      D.agir('display/set', { tv: 'draw', rotate: false }).catch(() => {}); // la salle suit le tirage
      window.Socle.message({
        etat: 'info',
        titre: 'Les cartes sont mélangées',
        detail: 'Touche une carte, ou laisse faire le hasard. L’écran TV suit le tirage.'
      });
    }, rien);
  const fini = async () => {
    if (!tire()) return;
    await D.agir('schedule/auto', {}).catch(rien);
    PI.fait('Tirage terminé', 'Les matchs sont programmés');
  };
  PI.A.carte = d => D.agir('draw/flip', { n: +d.n, pot: d.pot }).then(fini, rien);
  /* le hasard est tiré ici puis envoyé : l'appareil et le serveur retournent la même carte */
  PI.A.carteHasard = d => {
    const cur = E.currentPot(D.T.draw);
    if (!cur) return;
    const l = cur.pot.cards.filter(c => c.pos == null);
    return D.agir('draw/flip', { n: l[Math.floor(Math.random() * l.length)].n, pot: d.pot }).then(fini, rien);
  };
  PI.A.toutTirer = () => D.agir('draw/auto', {}).then(fini, rien);

  PI.vueConvocations = () => {
    const f = D.T.tournament.formula || 'tf',
      enCours = D.T.draw && !tire();
    const T1 = `<h2 class="pi-section">Tirage</h2>${tirage()}`,
      C1 =
        f === 'qualif_tf'
          ? ''
          : D.T.convoc
            ? groupes()
            : tire() && !poules()
              ? ''
              : `<h2 class="pi-section">Convocations</h2>${apercu()}`;
    // pendant le tirage carte par carte, et pour les poules pas encore tirées, le tirage prend la grande place
    if (enCours || !C1 || (poules() && !tire()))
      return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal pi-tirage">${T1}</div><aside class="pi-bureau__cote">${C1}</aside></div>`;
    return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal">${C1}</div><aside class="pi-bureau__cote">${T1}</aside></div>`;
  };

  /* ---------- le format d'un match ---------- */
  PI.A.formatMatch = d => {
    const m = M.match(d.id),
      sans = E.formatOf(D.T, Object.assign({}, m, { format: null }));
    PI.panneau(
      'Format du match',
      `<div class="liste">${[['', `Comme prévu · ${sans}`, E.FORMATS[sans].name]]
        .concat(E.FORMAT_KEYS.map(k => [k, k, E.FORMATS[k].name]))
        .map(
          ([v, n, t]) =>
            `<button class="ligne" type="button" data-a="poserFormat" data-id="${esc(m.id)}" data-v="${v}" aria-pressed="${(m.format || '') === v}"><span class="ligne__textes"><span class="ligne__titre">${esc(n)}</span><span class="ligne__detail">${esc(t)}</span></span>${(m.format || '') === v ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`,
      '',
      `Match ${m.num} · ${E.matchLabel(m)}`
    );
  };
  PI.A.poserFormat = d =>
    D.agir('match/format', { id: d.id, format: d.v || null }).then(() => {
      PI.fermerPanneau();
      PI.fait('Format changé', `Match ${M.match(d.id).num} · ${E.formatOf(D.T, M.match(d.id))}`);
    }, rien);

  /* ---------- tableaux, poules, résultats ---------- */
  const ST = (PI.S.tableaux = { vue: '' });
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueTableaux"]')) return;
    ST.vue = ev.detail.valeur;
    PI.redessiner();
  });
  const boite = m => {
    const r = D.R[m.id],
      cote = s => {
        const v = r.winner && r.winner === r[s];
        const jeux = r.score
          ? r.score.sets.map(x => (x.stb ? x.stb[s] : x[s])).join(' ')
          : r.woTeam && r.state === 'done'
            ? r.woTeam === s
              ? 'Forfait'
              : ''
            : '';
        return `<span class="pi-boite__cote${v ? ' pi-boite__cote--gagne' : ''}"><span>${esc(M.cote(m, s))}</span><b>${esc(jeux)}</b></span>`;
      };
    if (r.staticBye)
      return `<div class="pi-boite pi-boite--exempt"><span class="pi-boite__cote"><span>${esc(M.cote(m, r.A === 'BYE' ? 'B' : 'A'))}</span><b>Exempt</b></span></div>`;
    return `<button class="pi-boite" type="button" data-a="ouvrirMatch" data-id="${esc(m.id)}" aria-label="Match ${m.num}"><span class="pi-boite__tete">M${m.num}${m.court ? ' · ' + esc(M.sigleTerrain(m.court)) : ''}</span>${cote('A')}${cote('B')}</button>`;
  };
  const colonnes = (l, nom) => {
    const t = [...new Set(l.map(m => m.size))].sort((a, b) => b - a);
    return `<div class="pi-arbre" tabindex="0" role="group" aria-label="Tableau, à faire défiler">${t
      .map(
        s =>
          `<div class="pi-arbre__tour"><h3>${esc(nom(l.find(m => m.size === s)))}</h3><div class="pi-arbre__matchs">${l
            .filter(m => m.size === s)
            .sort((a, b) => a.idx - b.idx)
            .map(boite)
            .join('')}</div></div>`
      )
      .join('')}</div>`;
  };
  PI.vuePoules = () =>
    D.T.poules
      .map(p => {
        const st = E.pouleStandings(D.T, D.R, p.id),
          ms = D.T.matches.filter(m => m.phase === 'P' && m.poule === p.id).sort((a, b) => a.num - b.num);
        return `<section class="pi-poule"><h2 class="pi-section">${esc(E.pouleLabel(p))}</h2><div class="pi-table"><table><thead><tr><th>Place</th><th>Paire</th><th>Joués</th><th>Gagnés</th><th>Points</th><th>Sets</th><th>Jeux</th></tr></thead><tbody>${st.rows
          .map(
            x =>
              `<tr><td>${x.rank}</td><td>${esc(M.nomPaire(x.pair))}</td><td>${x.played}</td><td>${x.won}</td><td><b>${x.pts}</b></td><td>${x.sw - x.sl > 0 ? '+' : ''}${x.sw - x.sl}</td><td>${x.gw - x.gl > 0 ? '+' : ''}${x.gw - x.gl}</td></tr>`
          )
          .join('')}</tbody></table></div><div class="pi-creneau">${ms.map(boite).join('')}</div></section>`;
      })
      .join('');
  PI.vueArbre = () => {
    const tf = D.T.matches.filter(m => m.phase === 'TF' && m.a === 1),
      q = D.T.matches.filter(m => m.phase === 'Q'),
      cl = D.T.matches.filter(m => m.phase === 'TF' && m.a !== 1 && M.reel(m));
    return `${q.length ? `<h2 class="pi-section">Qualifications</h2>${colonnes(q, m => (m.qfinal ? 'Tour décisif' : 'Tour ' + m.depth))}` : ''}${tf.length ? `<h2 class="pi-section">Tableau final</h2>${colonnes(tf, m => E.matchLabel(m))}` : ''}${cl.length ? `<h2 class="pi-section">Matchs de classement</h2><div class="pi-creneau pi-creneau--large">${cl.map(m => `<div><p class="t-petit t-second">${esc(E.matchLabel(m))}</p>${boite(m)}</div>`).join('')}</div>` : ''}`;
  };
  /* le choix de la vue, au-dessus de l'étape Tableaux ; rend '' pour garder la liste des résultats */
  PI.vueTableaux = () => {
    const l = [
      ...(D.T.matches.some(m => m.phase !== 'P') ? [['arbre', 'Tableau']] : []),
      ...(D.T.poules.length ? [['poules', 'Poules']] : []),
      ['resultats', 'Résultats']
    ];
    if (!l.some(x => x[0] === ST.vue)) ST.vue = D.T.tournament.closed ? 'resultats' : l[0][0];
    return {
      choix: `<div class="segments pi-vues" role="radiogroup" aria-label="Vue" data-seg-nom="vueTableaux">${l
        .map(
          ([v, n]) =>
            `<button class="segment" type="button" role="radio" aria-checked="${ST.vue === v}" data-valeur="${v}">${n}</button>`
        )
        .join('')}</div>`,
      corps: ST.vue === 'poules' ? PI.vuePoules() : ST.vue === 'arbre' ? PI.vueArbre() : ''
    };
  };
})();
