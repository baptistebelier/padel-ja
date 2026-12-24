/* Nouvelle /Pista — pista/preparer.js : l'étape Préparer (22/12/2026), écrite de zéro sur les composants du socle.
   Le tournoi (nom, catégorie, dates, formule, formats), un modèle prêt à l'emploi, les paires inscrites (ajouter une par
   une ou coller une liste, corriger, retirer), les terrains. Chaque geste est une action du moteur partagé avec le
   serveur (tournament/update, template/apply, pair/add, pairs/import, pair/update, pair/remove, court/update,
   court/remove, convoc/reset, draw/reset) : c'est lui qui accepte ou refuse. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;

  /* ---------- briques de saisie ---------- */
  const champ = (nom, label, val, o = {}) =>
    `<label class="champ${o.long ? ' champ--long' : ''}"><span class="champ__boite"><span class="champ__contenu">${
      o.long
        ? `<textarea class="champ__saisie" name="${nom}" rows="${o.lignes || 6}" placeholder=" ">${esc(val || '')}</textarea>`
        : `<input class="champ__saisie" name="${nom}" type="${o.type || 'text'}" value="${esc(val == null ? '' : val)}" placeholder=" "${o.mode ? ` inputmode="${o.mode}"` : ''} maxlength="${o.max || 80}">`
    }<span class="champ__nom">${esc(label)}</span></span></span>${o.aide ? `<span class="champ__aide">${esc(o.aide)}</span>` : ''}</label>`;
  const choix = (nom, label, options, valeur) => {
    const sel = options.find(o => o[0] === valeur) || options[0];
    return `<div class="deroulante champ" data-choix-nom="${nom}"><button class="deroulante__bouton champ__boite" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="champ__contenu"><input class="champ__saisie" value="${esc(sel[1])}" placeholder=" " readonly tabindex="-1" aria-label="${esc(label)}"><span class="champ__nom">${esc(label)}</span></span>${P('bas', 'deroulante__chevron')}</button><div class="deroulante__liste" role="listbox">${options
      .map(
        ([v, t]) =>
          `<button class="option" role="option" type="button" aria-selected="${v === sel[0]}" data-v="${esc(v)}">${esc(t)}${P('cocher')}</button>`
      )
      .join('')}</div></div>`;
  };
  const lire = () => {
    const o = {},
      f = document.querySelector('#pi-panneau .pi-form');
    f.querySelectorAll('input[name], textarea[name]').forEach(i => (o[i.name] = i.value.trim()));
    f.querySelectorAll('[data-choix-nom]').forEach(d => {
      const s = d.querySelector('.option[aria-selected="true"]');
      o[d.dataset.choixNom] = s ? s.dataset.v : '';
    });
    return o;
  };
  const erreur = (nom, texte) => {
    const c = document.querySelector(`#pi-panneau [name="${nom}"]`);
    if (!c) return;
    window.Socle.erreur(c.closest('.champ'), texte);
    c.focus();
  };
  const pied = (a, nom, extra = '') =>
    `<button class="bouton bouton--principal bouton--plein" type="button" data-a="${a}"${extra}>${P('cocher')}<span class="bouton__nom">${esc(nom)}</span></button>`;
  const form = corps => `<form class="pi-form" data-form="preparer">${corps}</form>`;
  Object.assign(PI, { champ, choix, lire, erreur, pied, form }); // les autres écrans se servent des mêmes briques
  // Entrée dans un champ = le bouton principal du panneau
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('[data-form="preparer"]')) return;
    ev.preventDefault();
    const b = document.querySelector('#pi-panneau .bouton--principal[data-a]');
    if (b) b.click();
  });
  const rien = () => {}; // refus du moteur ou du serveur : le message est déjà affiché

  /* ---------- le tournoi ---------- */
  PI.A.reglerTournoi = () => {
    const t = D.T.tournament,
      fixe = !!D.T.draw,
      F = [['', 'Comme le tableau']].concat(E.FORMAT_KEYS.map(k => [k, `${k} · ${E.FORMATS[k].name}`]));
    PI.panneau(
      'Le tournoi',
      form(
        champ('name', 'Nom', t.name) +
          `<div class="pi-deux">${choix(
            'category',
            'Catégorie',
            Object.keys(E.CATEGORIES).map(c => [c, c]),
            t.category
          )}${choix(
            'gender',
            'Tableau',
            ['Messieurs', 'Dames', 'Mixte'].map(g => [g, g]),
            t.gender
          )}</div>` +
          `<div class="pi-deux">${champ('dateStart', 'Premier jour', t.dateStart, { type: 'date' })}${champ('dateEnd', 'Dernier jour', t.dateEnd, { type: 'date' })}</div>` +
          `<div class="pi-deux">${champ('startTime', 'Début', t.startTime, { type: 'time' })}${champ('maxPairs', 'Paires au plus', t.maxPairs, { mode: 'numeric', max: 3 })}</div>` +
          champ('club', 'Club', t.club) +
          (fixe
            ? '<p class="t-petit t-second">Le tirage est fait : la formule et les formats ne changent plus. Annule le tirage pour les modifier.</p>'
            : choix('formula', 'Formule', Object.entries(E.FORMULAS), t.formula) +
              choix('formatMain', 'Format des matchs', F.slice(1), t.formatMain) +
              choix('formatFinal', 'Format de la finale', F, t.formatFinal || ''))
      ),
      pied('enregistrerTournoi', 'Enregistrer')
    );
  };
  PI.A.enregistrerTournoi = () => {
    const o = lire();
    if (!o.name) return erreur('name', 'Donne un nom au tournoi.');
    if (!o.dateStart) return erreur('dateStart', 'Choisis le jour du tournoi.');
    if (!o.dateEnd || o.dateEnd < o.dateStart) o.dateEnd = o.dateStart;
    o.maxPairs = parseInt(o.maxPairs, 10);
    if (!(o.maxPairs >= 2)) return erreur('maxPairs', 'Au moins 2 paires.');
    D.agir('tournament/update', o).then(() => {
      const l = D.tournois.find(x => x.id === D.tid);
      if (l)
        ['name', 'category', 'gender', 'dateStart', 'dateEnd', 'startTime', 'maxPairs', 'club'].forEach(
          k => (l[k] = o[k])
        );
      PI.fermerPanneau();
      PI.fait('Tournoi enregistré', o.name);
      PI.redessiner();
    }, rien);
  };

  /* un modèle : catégorie, formule, formats, terrains et horaires d'un coup */
  const modeles = () => (D.mesModeles || []).concat(D.modeles && D.modeles.length ? D.modeles : E.PRESETS);
  PI.A.choisirModele = () =>
    PI.panneau(
      'Partir d’un modèle',
      `<p class="t-petit t-second">Le modèle règle la catégorie, la formule, les formats et les terrains. Les inscrits restent.</p><div class="liste">${modeles()
        .map(
          m =>
            `<button class="ligne" type="button" data-a="appliquerModele" data-id="${esc(m.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(m.name)}</span>${m.desc ? `<span class="ligne__detail">${esc(m.desc)}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</button>`
        )
        .join('')}</div>`
    );
  PI.A.appliquerModele = d => {
    const m = modeles().find(x => x.id === d.id);
    if (!m) return;
    D.agir('template/apply', { template: m }).then(() => {
      PI.fermerPanneau();
      PI.fait('Modèle appliqué', m.name);
    }, rien);
  };

  /* ---------- les paires ---------- */
  const joueur = (n, j = {}) =>
    `<h3 class="t-corps-fort">Joueur ${n}</h3><div class="pi-deux">${champ('first' + n, 'Prénom', j.first)}${champ('last' + n, 'Nom', j.last)}</div><div class="pi-deux">${champ('rank' + n, 'Classement', j.rank, { mode: 'numeric', max: 7 })}${champ('licence' + n, 'Licence', j.licence, { max: 20 })}</div>`;
  PI.A.ajouterPaire = () =>
    PI.panneau(
      'Nouvelle paire',
      form(joueur(1) + joueur(2)) +
        `<button class="bouton bouton--discret bouton--plein" type="button" data-a="collerPaires">Coller une liste</button>`,
      pied('enregistrerPaire', 'Inscrire la paire')
    );
  /* la même, déjà remplie pour un joueur (Joueurs, « Inscrire ») */
  PI.formulairePaire = j =>
    PI.panneau(
      'Nouvelle paire',
      form(joueur(1, j) + joueur(2)),
      pied('enregistrerPaire', 'Inscrire la paire'),
      D.T.tournament.name
    );
  PI.A.modifierPaire = d => {
    const p = M.paire(d.id);
    PI.panneau(
      'Modifier la paire',
      form(joueur(1, p.p1) + joueur(2, p.p2)),
      pied('enregistrerPaire', 'Enregistrer', ` data-id="${esc(p.id)}"`)
    );
  };
  PI.A.enregistrerPaire = d => {
    const o = lire();
    for (const n of [1, 2]) if (!o['last' + n]) return erreur('last' + n, 'Écris le nom.');
    const j = n => ({ first: o['first' + n], last: o['last' + n], rank: o['rank' + n], licence: o['licence' + n] });
    const va = d.id
      ? D.agir('pair/update', { id: d.id, fields: { p1: j(1), p2: j(2) } })
      : D.agir('pair/add', { p1: j(1), p2: j(2) });
    va.then(() => {
      PI.fermerPanneau();
      PI.fait(d.id ? 'Paire modifiée' : 'Paire inscrite', `${PI.nomJoueur(j(1))} – ${PI.nomJoueur(j(2))}`);
    }, rien);
  };
  PI.A.retirerPaire = async d => {
    const p = M.paire(d.id),
      nom = M.nomPaire(p.id);
    if (
      !(await PI.confirmer({
        titre: 'Retirer cette paire ?',
        texte: `${nom} disparaît de la liste des inscrits. Pour garder une trace, déclare-la plutôt forfait.`,
        oui: 'Retirer',
        danger: true
      }))
    )
      return;
    D.agir('pair/remove', { id: p.id }).then(() => {
      PI.fermerPanneau();
      PI.fait('Paire retirée', nom);
    }, rien);
  };
  /* une paire par ligne : « Prénom Nom, classement / Prénom Nom, classement » (le classement est facultatif) */
  const lirePaire = l => {
    const c = l.split(/\s*(?:\/|;|\t| & | et )\s*/).filter(Boolean);
    if (c.length !== 2) return null;
    const js = c.map(x => {
      const r = /[\s,(]+(\d{1,7})\)?$/.exec(x),
        mots = (r ? x.slice(0, r.index) : x).replace(/,/g, ' ').trim().split(/\s+/);
      return {
        first: mots.length > 1 ? mots[0] : '',
        last: mots.length > 1 ? mots.slice(1).join(' ') : mots[0],
        rank: r ? r[1] : '',
        licence: ''
      };
    });
    return js[0].last && js[1].last ? { p1: js[0], p2: js[1], registeredAt: E.localNow() } : null;
  };
  PI.A.collerPaires = () =>
    PI.panneau(
      'Coller une liste',
      form(
        champ('liste', 'Une paire par ligne', '', {
          long: true,
          lignes: 8,
          aide: 'Exemple : Paul Martin 1200 / Luc Bernard 1450'
        })
      ),
      pied('importerPaires', 'Inscrire ces paires')
    );
  PI.A.importerPaires = () => {
    const lignes = lire()
        .liste.split('\n')
        .map(x => x.trim())
        .filter(Boolean),
      list = lignes.map(lirePaire),
      ko = list.indexOf(null);
    if (!lignes.length) return erreur('liste', 'Colle au moins une paire.');
    if (ko >= 0) return erreur('liste', `Ligne ${ko + 1} : sépare les deux joueurs par une barre « / ».`);
    D.agir('pairs/import', { list }).then(() => {
      PI.fermerPanneau();
      PI.fait(`${PI.pluriel(list.length, 'paire')} ${list.length > 1 ? 'inscrites' : 'inscrite'}`, '');
    }, rien);
  };

  /* ---------- les terrains ---------- */
  PI.A.reglerTerrain = d => {
    const c = D.T.courts.find(x => x.id === d.id);
    PI.panneau(
      c.name,
      form(
        champ('nom', 'Nom', c.name, { max: 30 }) +
          champ('start', 'Disponible dès', c.start || D.T.tournament.startTime, { type: 'time' })
      ) +
        (D.T.courts.length > 1
          ? `<button class="bouton bouton--danger bouton--plein" type="button" data-a="retirerTerrain" data-id="${esc(c.id)}">Retirer ce terrain</button>`
          : ''),
      pied('enregistrerTerrain', 'Enregistrer', ` data-id="${esc(c.id)}"`)
    );
  };
  PI.A.enregistrerTerrain = d => {
    const o = lire();
    if (!o.nom) return erreur('nom', 'Donne un nom au terrain.');
    D.agir('court/update', { id: d.id, fields: { name: o.nom, start: o.start } }).then(() => {
      PI.fermerPanneau();
      PI.fait('Terrain enregistré', o.nom);
    }, rien);
  };
  PI.A.retirerTerrain = async d => {
    const c = D.T.courts.find(x => x.id === d.id),
      ms = D.T.matches.filter(m => m.court === c.id);
    if (ms.some(m => M.etat(m) === 'live'))
      return window.Socle.message({
        etat: 'erreur',
        titre: 'Un match se joue sur ce terrain',
        detail: 'Termine-le d’abord.'
      });
    if (
      !(await PI.confirmer({
        titre: `Retirer ${c.name} ?`,
        texte: ms.length
          ? 'Ses matchs n’auront plus de terrain : relance ensuite la programmation automatique.'
          : 'Aucun match n’y est programmé.',
        oui: 'Retirer',
        danger: true
      }))
    )
      return;
    D.agir('court/remove', { id: c.id }).then(() => {
      PI.fermerPanneau();
      PI.fait('Terrain retiré', c.name);
    }, rien);
  };

  /* ---------- le suivi des convocations ---------- */
  const SUIVI = [
    ['', 'À envoyer'],
    ['envoyee', 'Envoyée'],
    ['acceptee', 'Acceptée'],
    ['present', 'Présente']
  ];
  PI.A.suiviConvoc = d => {
    const s = (E.convocState(D.T).suivi[d.id] || {}).etat || '',
      libres = D.T.draw ? [] : D.T.pairs.filter(p => !p.withdrawn && !D.T.convoc.entrants.includes(p.id));
    PI.panneau(
      M.nomPaire(d.id),
      `<div class="liste">${SUIVI.map(
        ([v, n]) =>
          `<button class="ligne" type="button" data-a="noterConvoc" data-id="${esc(d.id)}" data-v="${v}" aria-pressed="${v === s}"><span class="ligne__textes"><span class="ligne__titre">${n}</span></span>${v === s ? P('cocher') : ''}</button>`
      ).join('')}</div>${
        libres.length
          ? `<h3 class="pi-section">Remplacer par</h3><div class="liste">${libres
              .map(
                p =>
                  `<button class="ligne" type="button" data-a="remplacerConvoc" data-id="${esc(d.id)}" data-par="${esc(p.id)}">${PI.avatar(M.nomPaire(p.id))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nomPaire(p.id))}</span><span class="ligne__detail">Liste d’attente</span></span>${P('droite', 'ligne__chevron')}</button>`
              )
              .join('')}</div>`
          : ''
      }`,
      `<button class="bouton bouton--surface bouton--plein" type="button" data-a="ecrirePaire" data-id="${esc(d.id)}">${P('envoyer')}<span class="bouton__nom">Écrire à cette paire</span></button><button class="bouton bouton--discret bouton--plein" type="button" data-a="contactsPaire" data-id="${esc(d.id)}">Téléphones et e-mails</button>`,
      'Convocation'
    );
  };
  PI.A.noterConvoc = d =>
    D.agir('convoc/suivi', { ids: [d.id], etat: d.v }).then(() => {
      PI.fermerPanneau();
      PI.fait(SUIVI.find(x => x[0] === d.v)[1], M.nomPaire(d.id));
    }, rien);
  PI.A.remplacerConvoc = d =>
    D.agir('convoc/replace', { oldId: d.id, newId: d.par }).then(() => {
      PI.fermerPanneau();
      PI.fait('Paire remplacée', M.nomPaire(d.par));
    }, rien);

  /* ---------- un match lancé ou noté par erreur ---------- */
  PI.A.remettreMatch = async d => {
    const m = M.match(d.id);
    if (
      !(await PI.confirmer({
        titre: `Remettre le match ${m.num} à zéro ?`,
        texte: 'Son score est effacé et il redevient un match à jouer.',
        oui: 'Remettre à zéro',
        danger: true
      }))
    )
      return;
    D.agir('match/reset', { id: m.id }).then(() => {
      PI.fermerPanneau();
      PI.fait(`Match ${m.num} à rejouer`, '');
    }, rien);
  };

  /* ---------- revenir en arrière ---------- */
  PI.A.annulerConvoc = async () => {
    if (
      await PI.confirmer({
        titre: 'Annuler les convocations ?',
        texte: 'Les heures et le pointage sont effacés. Les inscrits restent.',
        oui: 'Annuler les convocations',
        danger: true
      })
    )
      D.agir('convoc/reset', {}).then(() => PI.fait('Convocations annulées', ''), rien);
  };
  PI.A.annulerTirage = async () => {
    const joues = D.T.matches.filter(m => M.reel(m) && M.etat(m) === 'done').length;
    if (
      await PI.confirmer({
        titre: 'Annuler le tirage ?',
        texte: joues
          ? `${PI.pluriel(joues, 'match joué', 'matchs joués')} et le tableau sont effacés.`
          : 'Le tableau et la programmation sont effacés. Les inscrits restent.',
        oui: 'Annuler le tirage',
        danger: true
      })
    )
      D.agir('draw/reset', {}).then(() => PI.fait('Tirage annulé', ''), rien);
  };
  PI.A.rouvrir = () => PI.cloture(false);

  /* ---------- les adresses à partager (étape Diffusion) ---------- */
  PI.adresses = () => {
    if (D.mode !== 'live' || D.simu) return '';
    const t = D.tournois.find(x => x.id === D.tid);
    if (!t || !t.key) return '';
    const id = encodeURIComponent(t.id),
      k = encodeURIComponent(t.key),
      l = [
        ['groupe', 'Page des joueurs et du public', `${location.origin}/club/suivre.html?t=${id}&k=${k}`],
        ['tv', 'Écran TV du club', `${location.origin}/t/${id}/tv?k=${k}`],
        ['photo', 'Score pour un stream', `${location.origin}/t/${id}/overlay?k=${k}`]
      ];
    return `<h2 class="pi-section">Adresses</h2><div class="liste">${l
      .map(
        ([p, n, u]) =>
          `<div class="ligne">${P(p)}<span class="ligne__textes"><a class="ligne__titre" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a><span class="ligne__detail">Toucher le nom pour l’ouvrir</span></span><button class="bouton bouton--surface bouton--petit" type="button" data-a="copierAdresse" data-u="${esc(u)}">Copier</button></div>`
      )
      .join('')}</div>`;
  };
  PI.A.copierAdresse = d =>
    navigator.clipboard.writeText(d.u).then(
      () => window.Socle.message({ etat: 'reussi', titre: d.nom || 'Adresse copiée', duree: 2500 }),
      () => window.Socle.message({ etat: 'erreur', titre: 'Copie impossible', detail: d.u })
    );
})();
