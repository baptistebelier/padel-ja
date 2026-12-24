/* Nouvelle /Dojo — dojo/progression.js : la progression d'un élève.
   Niveau (avec son historique), grille technique notée de 1 à 10, objectifs et compétences, exercices et vidéos.
   Les niveaux viennent des échelles de l'enseignant (GET /api/coach/echelles) ; les calculs d'objectifs de REGLES. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });
  /* les coups notés, et leur pictogramme (les noms servent de clé dans la fiche : ne pas les changer) */
  const PICTOS = {
    Padel: {
      'Coup droit': 'coup-droit',
      Revers: 'coup-revers',
      'Volée coup droit': 'coup-volee-droit',
      'Volée revers': 'coup-volee-revers',
      Bandeja: 'coup-bandeja',
      Víbora: 'coup-vibora',
      Smash: 'coup-smash',
      Lob: 'coup-lob',
      'Sortie de vitre': 'coup-vitre',
      'Service / retour': 'coup-echange',
      'Placement à deux': 'coup-placement'
    },
    Tennis: {
      'Coup droit': 'coup-droit',
      Revers: 'coup-revers',
      Service: 'coup-service',
      Retour: 'coup-retour',
      Volée: 'coup-volee-droit',
      Smash: 'coup-smash',
      'Jeu de jambes': 'coup-jambes',
      Tactique: 'coup-tactique'
    }
  };
  const COUPS = { Padel: Object.keys(PICTOS.Padel), Tennis: Object.keys(PICTOS.Tennis) };

  /* ---------- la toile : un axe par coup, 10 au bord ; un coup pas encore noté reste au centre ---------- */
  const point = (i, n, r) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map(v => v.toFixed(2));
  };
  const forme = (sp, notes) =>
    COUPS[sp].map((c, i, l) => point(i, l.length, 3.6 * Math.min(10, +notes[c] || 0)).join(',')).join(' ');
  const points = (sp, notes) =>
    COUPS[sp]
      .map((c, i, l) => {
        const [x, y] = point(i, l.length, 3.6 * Math.min(10, +notes[c] || 0));
        return +notes[c] ? `<circle cx="${x}" cy="${y}" r="1.3"/>` : '';
      })
      .join('');
  function toile(sp, notes) {
    const l = COUPS[sp],
      n = l.length,
      dit = l
        .filter(c => +notes[c])
        .map(c => `${c} ${notes[c]}`)
        .join(', ');
    return `<div class="dj-toile" role="img" aria-label="${esc(`Technique, notes sur 10 : ${dit || 'aucune note'}.`)}"><svg viewBox="0 0 100 100" aria-hidden="true">${[
      2, 4, 6, 8, 10
    ]
      .map(
        r => `<polygon class="dj-toile__fil" points="${l.map((c, i) => point(i, n, 3.6 * r).join(',')).join(' ')}"/>`
      )
      .join('')}${l
      .map((c, i) => {
        const [x, y] = point(i, n, 36);
        return `<path class="dj-toile__fil" d="M50 50L${x} ${y}"/>`;
      })
      .join(
        ''
      )}<polygon class="dj-toile__forme" points="${forme(sp, notes)}"/><g class="dj-toile__points">${points(sp, notes)}</g></svg>${l
      .map((c, i) => {
        const [x, y] = point(i, n, 44);
        return `<span class="dj-toile__coup"${+notes[c] ? '' : ' data-vide'} style="left:${x}%;top:${y}%" title="${esc(c)}">${P(PICTOS[sp][c])}</span>`;
      })
      .join('')}</div>`;
  }
  const f = k => D.get('eleve', k) || {};
  const sport = k => (f(k).sport === 'Tennis' ? 'Tennis' : 'Padel');

  /* ---------- échelles (chargées une fois, à la première progression ouverte) ---------- */
  let echelles = null,
    demande = false;
  const niveaux = sp => {
    if (!echelles && !demande && D.mode === 'live') {
      demande = true;
      D.api('/api/coach/echelles')
        .then(r => {
          echelles = r.echelles || r;
          DJ.redessiner();
        })
        .catch(() => (demande = false));
    }
    const l = ((echelles || {})[sp] || {}).levels || [];
    return l.length ? l : Array.from({ length: sp === 'Tennis' ? 7 : 8 }, (_, i) => ({ n: i + 1, t: '' }));
  };
  const nomNiveau = (sp, n) => {
    const x = niveaux(sp).find((l, i) => (l.n || i + 1) === +n);
    return x && x.t ? `Niveau ${n} · ${x.t}` : `Niveau ${n}`;
  };

  /* ---------- l'onglet Progression de la fiche ---------- */
  const lignesComp = (o, k) =>
    (o.comps || [])
      .map(c => {
        const quand = o.ok && o.ok[c.id] && o.ok[c.id][k];
        return `<button class="ligne dj-comp" type="button" role="checkbox" aria-checked="${!!quand}" data-a="competence" data-o="${esc(o.id)}" data-c="${esc(c.id)}" data-k="${esc(k)}"><span class="dj-comp__case">${quand ? P('cocher') : ''}</span><span class="ligne__textes"><span class="ligne__titre">${esc(c.nom)}</span>${quand && /^\d{4}-/.test(quand) ? `<span class="ligne__detail">Validée le ${esc(DJ.jourCourt(quand).toLowerCase())}</span>` : ''}</span></button>`;
      })
      .join('');
  const tete = (t, a, id, nom, picto = 'plus') =>
    `<div class="dj-offres__tete"><h3 class="dj-sous-titre">${t}</h3><button class="bouton bouton--surface bouton--petit" type="button" data-a="${a}" data-id="${esc(id)}">${P(picto)}<span class="bouton__nom">${nom}</span></button></div>`;
  DJ.ongletProgression = k => {
    const e = f(k),
      sp = sport(k),
      nb = niveaux(sp),
      notes = e.tech || {},
      coups = COUPS[sp].filter(c => notes[c]);
    const niv = e.lvl ? nb.find((l, i) => (l.n || i + 1) === +e.lvl) : null;
    const objectifs = R.objDe(
      D.liste('objectif'),
      k,
      M.groupesDe(k).map(g => g.id)
    );
    const contenus = D.liste('suivi')
      .filter(s => s.to === k && (s.k === 'contenu' || s.k === 'video'))
      .sort((a, b) => (b.at || 0) - (a.at || 0));
    return `${tete('Niveau', 'changerNiveau', k, e.lvl ? 'Changer' : 'Choisir', 'crayon')}
      <p class="t-carte">${e.lvl ? esc(nomNiveau(sp, e.lvl)) : 'Pas encore évalué'}</p>
      ${niv && (niv.att || []).length ? `<p class="t-petit t-second">À travailler : ${esc(niv.att.join(' · '))}</p>` : ''}
      ${tete('Technique', 'noterTechnique', k, 'Noter', 'crayon')}
      ${coups.length ? `<div class="dj-technique">${toile(sp, notes)}<div class="dj-technique__notes">${COUPS[sp].map(c => `<div class="dj-tech"><span class="dj-tech__nom">${P(PICTOS[sp][c])}${esc(c)}</span><b>${notes[c] ? `${notes[c]}/10` : '–'}</b><span class="dj-jauge" aria-hidden="true"><i style="width:${Math.min(10, notes[c] || 0) * 10}%"></i></span></div>`).join('')}</div></div>` : '<p class="t-petit t-second">Note chaque coup de 1 à 10 pour suivre les progrès.</p>'}
      ${tete('Objectifs', 'nouvelObjectif', k, 'Ajouter')}
      ${
        objectifs.length
          ? objectifs
              .map(o => {
                const p = R.objProgres(o, k);
                return `<div class="dj-objectif"><button class="dj-objectif__tete" type="button" data-a="modifierObjectif" data-o="${esc(o.id)}" data-id="${esc(k)}"><span class="t-corps-fort">${esc(o.nom)}</span><span class="t-petit-fort">${p.ok} sur ${p.total}</span>${P('crayon', 'picto--petit')}</button>${o.g ? '<p class="t-petit t-second">Objectif du groupe</p>' : ''}<div class="liste">${lignesComp(o, k)}</div></div>`;
              })
              .join('')
          : '<p class="t-petit t-second">Un objectif, puis les compétences à valider une par une.</p>'
      }
      ${tete('Exercices et vidéos', 'nouveauContenu', k, 'Envoyer')}
      ${contenus.length ? `<div class="dj-echanges">${contenus.map(s => `<div class="dj-bulle"><span class="t-petit-fort">${s.k === 'video' ? 'Vidéo' : 'Exercice'} · ${esc(s.by === D.moi ? 'toi' : DJ.prenom(M.nom(s.by)))}</span><p>${esc(s.txt || '')}</p>${DJ.lienSur(s.url)}</div>`).join('')}</div>` : '<p class="t-petit t-second">Ton élève retrouve ce que tu envoies dans /Buvette.</p>'}`;
  };
  /* un lien envoyé par un élève ne s'ouvre que s'il est en https */
  DJ.lienSur = u =>
    /^https:\/\/[^\s"'<>]+$/i.test(u || '')
      ? `<a class="bouton bouton--surface bouton--petit" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${P('jouer')}<span class="bouton__nom">Ouvrir</span></a>`
      : '';

  /* ---------- gestes ---------- */
  DJ.A.competence = d => {
    D.modifier('objectif', d.o, o => R.objBascule(o, d.c, d.k, DJ.auj()));
  };
  const fermer = nom =>
    `<button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">${nom}</span></button>`;
  DJ.A.changerNiveau = d => {
    const sp = sport(d.id);
    DJ.panneau(
      'Niveau',
      `<form class="dj-feuille" data-progres="niveau" data-id="${esc(d.id)}">${DJ.choix(
        'lvl',
        `Niveau ${sp.toLowerCase()}`,
        niveaux(sp).map((l, i) => [String(l.n || i + 1), nomNiveau(sp, l.n || i + 1)]),
        String(f(d.id).lvl || 1)
      )}${fermer('Enregistrer')}</form>`
    );
  };
  DJ.A.noterTechnique = d => {
    const notes = f(d.id).tech || {},
      sp = sport(d.id);
    DJ.panneau(
      'Technique',
      `<form class="dj-feuille" data-progres="technique" data-id="${esc(d.id)}" data-sport="${sp}">${toile(sp, notes)}${COUPS[
        sp
      ]
        .map(
          (c, i) =>
            `<label class="dj-curseur"><span class="dj-tech__nom">${P(PICTOS[sp][c])}${esc(c)}</span><output>${notes[c] || '–'}</output><input type="range" min="0" max="10" step="1" name="t${i}" value="${notes[c] || 0}" aria-label="${esc(c)}, note sur 10"></label>`
        )
        .join('')}<p class="t-petit t-second">0 : pas encore noté.</p>${fermer('Enregistrer')}</form>`
    );
  };
  document.addEventListener('input', ev => {
    const c = ev.target.closest('.dj-curseur');
    if (!c) return;
    c.querySelector('output').textContent = +ev.target.value || '–';
    /* la toile suit le doigt */
    const form = c.closest('[data-progres="technique"]'),
      sp = form && form.dataset.sport;
    if (!sp) return;
    const notes = {};
    COUPS[sp].forEach((nom, i) => (notes[nom] = +form.elements['t' + i].value));
    form.querySelector('.dj-toile__forme').setAttribute('points', forme(sp, notes));
    form.querySelector('.dj-toile__points').innerHTML = points(sp, notes);
    form.querySelectorAll('.dj-toile__coup').forEach((x, i) => x.toggleAttribute('data-vide', !notes[COUPS[sp][i]]));
  });
  const feuilleObjectif = (k, o) =>
    DJ.panneau(
      o ? 'Objectif' : 'Nouvel objectif',
      `<form class="dj-feuille" data-progres="objectif" data-id="${esc(k)}" data-o="${esc(o ? o.id : '')}">${DJ.champ('nom', 'Objectif', o ? o.nom : '', { requis: true, max: 80 })}${DJ.champ('comps', 'Compétences à valider', o ? (o.comps || []).map(c => c.nom).join('\n') : '', { long: true, lignes: 6, requis: true, aide: 'Une par ligne.' })}${fermer('Enregistrer')}${o ? `<button class="action-panneau action-panneau--danger" type="button" data-a="supprimerObjectif" data-o="${esc(o.id)}">${P('corbeille')}<span class="bouton__nom">Supprimer</span></button>` : ''}</form>`
    );
  DJ.A.nouvelObjectif = d => feuilleObjectif(d.id);
  DJ.A.modifierObjectif = d => feuilleObjectif(d.id, D.get('objectif', d.o));
  DJ.A.supprimerObjectif = async d => {
    const o = D.get('objectif', d.o);
    if (
      !(await DJ.confirmer({
        titre: 'Supprimer cet objectif ?',
        texte: o.g
          ? 'Il disparaît pour tout le groupe, avec les compétences validées.'
          : 'Les compétences validées sont effacées aussi.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    D.supprimer('objectif', d.o);
    DJ.fermerPanneau();
  };
  DJ.A.nouveauContenu = d =>
    DJ.panneau(
      'Exercice ou vidéo',
      `<form class="dj-feuille" data-progres="contenu" data-id="${esc(d.id)}">${DJ.champ('txt', 'Consigne', '', { long: true, requis: true, aide: 'Ce qu’il faut faire ou regarder.' })}${DJ.champ('url', 'Lien de la vidéo (facultatif)', '', { type: 'url', max: 500 })}<button class="bouton bouton--principal bouton--plein" type="submit">${P('envoyer')}<span class="bouton__nom">Envoyer à ${esc(DJ.prenom(M.nom(d.id)))}</span></button></form>`
    );
  document.addEventListener('submit', ev => {
    const x = ev.target.closest('[data-progres]');
    if (!x) return;
    ev.preventDefault();
    const v = DJ.lire(x),
      k = x.dataset.id,
      sorte = x.dataset.progres;
    if (sorte === 'niveau') {
      const n = +v.lvl;
      D.modifier('eleve', k, e => {
        if (!e.n) e.n = M.nom(k);
        if (e.lvl === n) return;
        e.lvl = n;
        e.lvlH = (e.lvlH || []).filter(h => h.d !== DJ.auj()).concat({ d: DJ.auj(), lvl: n });
      });
      // l'adhérent voit son niveau sur son profil /Buvette
      if (M.estMembre(k))
        D.modifier('member', k, m => {
          if (sport(k) === 'Padel') m.pl = n;
          else {
            const l = niveaux('Tennis').find((y, i) => (y.n || i + 1) === n);
            m.tn = { n, t: (l && l.t) || '' };
          }
        });
    } else if (sorte === 'technique')
      D.modifier('eleve', k, e => {
        if (!e.n) e.n = M.nom(k);
        const t = Object.assign({}, e.tech);
        COUPS[sport(k)].forEach((c, i) => {
          if (+v['t' + i]) t[c] = +v['t' + i];
          else delete t[c];
        });
        e.tech = t;
      });
    else if (sorte === 'objectif') {
      const noms = [
        ...new Set(
          v.comps
            .split('\n')
            .map(c => c.trim().slice(0, 100))
            .filter(Boolean)
        )
      ].slice(0, 20);
      if (!v.nom || !noms.length) return dire('erreur', 'Écris au moins une compétence');
      const neuf = !x.dataset.o;
      D.modifier('objectif', x.dataset.o || DJ.nouvelId('o'), o => {
        if (neuf) {
          o.to = k;
          o.at = Date.now();
          o.ord =
            1 +
            Math.max(
              -1,
              ...D.liste('objectif')
                .filter(y => y.to === k)
                .map(y => y.ord || 0)
            );
        }
        o.nom = v.nom;
        // une compétence gardée garde ses validations ; celles d'une compétence retirée partent
        const avant = o.comps || [];
        o.comps = noms.map(n => avant.find(c => c.nom === n) || { id: DJ.nouvelId('c'), nom: n });
        const reste = new Set(o.comps.map(c => c.id));
        Object.keys(o.ok || {}).forEach(c => reste.has(c) || delete o.ok[c]);
      });
    } else {
      if (v.url && !/^https:\/\/\S+$/i.test(v.url))
        return dire('erreur', 'Lien à vérifier', 'Il commence par https://');
      D.modifier('suivi', DJ.nouvelId('s'), s =>
        Object.assign(
          s,
          { to: k, by: D.moi, k: 'contenu', txt: v.txt.slice(0, 2000), at: Date.now() },
          v.url ? { url: v.url } : {}
        )
      );
    }
    DJ.fermerPanneau();
    dire('reussi', sorte === 'contenu' ? 'Envoyé' : 'Enregistré');
  });
})();
