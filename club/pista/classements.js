/* Nouvelle /Pista — pista/classements.js : les classements padel et tennis, mois par mois (23/12/2026).
   - l'onglet Classement d'un joueur : sa courbe (le meilleur classement en haut) et chaque mois ;
   - #/classements : la mise à jour du mois, d'abord les inscrits des tournois à venir ; un champ laissé vide garde le
     classement d'avant, « Inchangé » le confirme ; rien ne part avant « Enregistrer » ;
   - le rappel : quand le mois change, un bandeau dans Joueurs et une ligne dans la cloche (et une notification le 1er,
     envoyée par le serveur), jusqu'à ce que tout le monde soit à jour.
   POST /api/joueurs { action: 'classer', mois, l: [{ k, pad, ten }] }. Rien n'est lu chez la FFT : c'est le
   juge-arbitre qui recopie les classements publiés. */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    C = window.Palmares,
    SJ = PI.S.joueurs,
    rang = PI.rangJoueur;
  const S = (PI.S.classements = { vue: '', q: '', saisie: {}, mois: '', max: 80 });
  const ce = () => SJ.d.auj.slice(0, 7);
  const nom = x => PI.nomComplet(x);
  const actifs = () => SJ.d.joueurs;
  const reste = () => (SJ.d ? actifs().filter(x => !C.aJour(x, ce())) : []);
  PI.classementAJour = x => C.aJour(x, ce());
  const nomMois = () => PI.MOIS[+ce().slice(5) - 1];
  const de = m => (/^[aâoéeiu]/i.test(m) ? 'd’' : 'de ') + m;

  /* ---------- le rappel ---------- */
  const CLE = 'pista-classements-tard';
  const tard = () => {
    try {
      return +localStorage.getItem(CLE) > Date.now();
    } catch (e) {
      return false;
    }
  };
  PI.classementsAFaire = () => reste().length;
  const phrase = () => {
    const r = reste(),
      b = r.filter(x => x.ins).length;
    return `${PI.pluriel(r.length, 'joueur')} à mettre à jour${b ? `, dont ${b} inscrit${b > 1 ? 's' : ''} bientôt` : ''}.`;
  };
  PI.bandeauClassements = () =>
    !reste().length || tard()
      ? ''
      : `<section class="pi-j-rappel" aria-label="Classements du mois"><span class="etiquette etiquette--attention">${P('attention', 'picto--mini')}${esc(PI.maj(nomMois()))}</span><span class="ligne__textes"><span class="ligne__titre">Les classements ont changé</span><span class="ligne__detail">${esc(phrase())}</span></span><span class="pi-j-boutons"><button class="bouton bouton--surface bouton--petit" type="button" data-a="classementsPlusTard">Plus tard</button><button class="bouton bouton--surface bouton--petit" type="button" data-a="classementsDuMois">Mettre à jour</button></span></section>`;
  /* pour la cloche : « Classements de janvier », tant qu'il en reste à mettre à jour */
  PI.avisClassements = () =>
    reste().length
      ? [
          {
            cle: 'classements-' + ce(),
            picto: 'trophee',
            titre: `Classements ${de(nomMois())}`,
            detail: phrase(),
            a: 'classementsDuMois',
            reste: true
          }
        ]
      : [];
  PI.A.classementsPlusTard = () => {
    try {
      localStorage.setItem(CLE, Date.now() + 3 * 864e5);
    } catch (e) {
      /* stockage interdit : le bandeau reviendra à la prochaine ouverture */
    }
    PI.redessiner();
    window.Socle.message({ etat: 'info', titre: 'Rappel dans trois jours', detail: 'La cloche garde le lien.' });
  };
  PI.A.classementsDuMois = () => {
    PI.fermerPanneau();
    S.vue = '';
    PI.aller('classements');
  };

  /* ---------- la courbe ---------- */
  const valeur = (r, n) => (n ? window.Int.ECHELONS.indexOf(r) : -C.nombre(r)); // plus haut = meilleur
  function courbe(l, n) {
    const v = l.map(x => valeur(x.r, n)),
      haut = Math.max(...v),
      bas = Math.min(...v),
      num = m => +m.slice(0, 4) * 12 + +m.slice(5),
      m0 = num(l[0].m),
      duree = Math.max(1, num(l[l.length - 1].m) - m0),
      x = i => 2 + (96 * (num(l[i].m) - m0)) / duree,
      y = i => (haut === bas ? 50 : 8 + (84 * (haut - v[i])) / (haut - bas)),
      // au plus six repères : le premier, le dernier et ceux qui tiennent entre les deux
      pas = Math.max(1, Math.ceil(l.length / 6)),
      reperes = l.map((q, i) => i).filter(i => i === l.length - 1 || (i % pas === 0 && x(l.length - 1) - x(i) > 14));
    return `<div class="pi-j-courbe" role="img" aria-label="${esc(l.map(q => `${PI.moisLong(q.m)} : ${rang(q.r)}`).join(', '))}"><span class="pi-j-courbe__borne">${esc(rang(l[v.indexOf(haut)].r))}</span><div class="pi-j-courbe__cadre"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="pi-j-courbe__sol" d="M0 8H100M0 50H100M0 92H100"/><path d="${l.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(i).toFixed(2)}`).join('')}"/></svg>${l.map((q, i) => `<i style="left:${x(i)}%;top:${y(i)}%"${i === l.length - 1 ? ' data-ici' : ''}></i>`).join('')}</div><span class="pi-j-courbe__borne">${esc(rang(l[v.indexOf(bas)].r))}</span><div class="pi-j-courbe__mois" aria-hidden="true">${reperes.map(i => `<span style="left:${x(i)}%">${PI.moisCourt(l[i].m)}</span>`).join('')}</div></div>`;
  }
  PI.vueClassement = x => {
    const n = SJ.sport,
      tous = C.evolution(x, n),
      l = tous.filter(q => (n ? valeur(q.r, 1) >= 0 : C.nombre(q.r))),
      choix = PI.segmentsJoueurs(
        'sport',
        'Sport',
        [
          [0, 'Padel'],
          [1, 'Tennis']
        ],
        n
      ),
      actuel = n ? x.ten : x.pad,
      dernier = l[l.length - 1],
      record = l.length > 1 && l.every(q => valeur(q.r, n) <= valeur(dernier.r, n)) && dernier.r === actuel;
    const lignes = tous
      .slice()
      .reverse()
      .map((q, i, r) => {
        const av = r[i + 1],
          a = av && valeur(av.r, n),
          b = valeur(q.r, n),
          e = av && isFinite(a) && isFinite(b) ? b - a : 0;
        return `<div class="pi-j-info"><span>${esc(PI.maj(PI.moisCourt(q.m)))} ${q.m.slice(0, 4)}</span>${e ? PI.etiquetteJoueur(e > 0 ? 'reussi' : 'attention', e > 0 ? 'haut' : 'bas', n ? (e > 0 ? 'Monte' : 'Descend') : `${rang(String(Math.abs(e)))} place${Math.abs(e) > 1 ? 's' : ''} ${e > 0 ? 'gagnée' : 'perdue'}${Math.abs(e) > 1 ? 's' : ''}`) : ''}<b>${esc(rang(q.r))}</b></div>`;
      })
      .join('');
    return `<div class="pi-j-classement"><div><b class="pi-j-grand">${esc(rang(actuel) || '–')}</b><span class="t-petit t-second">${n ? 'Tennis' : 'Padel'}${dernier ? `, ${esc(PI.moisLong(dernier.m))}` : ''}${record ? ' · meilleur classement' : ''}</span></div>${choix}</div>${
      l.length > 1
        ? courbe(l, n)
        : `<p class="t-petit t-second">${l.length ? 'La courbe se dessine à partir de deux mois.' : `Aucun classement ${n ? 'tennis' : 'padel'} noté pour l’instant.`}</p>`
    }${lignes ? `${PI.titreJoueur('Mois par mois', n ? 'Tennis' : 'Padel')}<div class="pi-j-infos">${lignes}</div>` : ''}<button class="bouton bouton--surface" type="button" data-a="classementsDuMois">${P('crayon')}Classements ${esc(de(nomMois()))}</button>`;
  };

  /* ---------- la mise à jour du mois ---------- */
  const avant = (x, n) => {
    const l = Object.keys(x.hist)
      .filter(m => m < ce() && x.hist[m][n])
      .sort();
    return l.length
      ? { r: x.hist[l[l.length - 1]][n], m: l[l.length - 1] }
      : { r: C.aJour(x, ce()) ? '' : n ? x.ten : x.pad, m: '' };
  };
  const saisi = x => S.saisie[x.k];
  const etatDe = x =>
    saisi(x)
      ? PI.etiquetteJoueur('info', 'horloge', 'À enregistrer')
      : C.aJour(x, ce())
        ? PI.etiquetteJoueur('reussi', 'cocher', 'À jour')
        : `<button class="bouton bouton--surface bouton--petit" type="button" data-a="classementInchange" data-k="${esc(x.k)}" aria-label="Classement inchangé : ${esc(nom(x))}">${P('cocher')}Inchangé</button>`;
  const VUES = () => {
    const l = actifs(),
      b = l.filter(x => x.ins),
      r = reste();
    return [
      ['bientot', 'Inscrits bientôt', b],
      ['reste', 'À mettre à jour', r],
      ['tous', 'Tous', l]
    ];
  };
  function lignesMois(l) {
    const c = (x, n, sport) => {
      const a = avant(x, n),
        v = saisi(x) ? saisi(x)[n] : C.aJour(x, ce()) ? x.hist[ce()][n] : '',
        quand = a.m ? ' en ' + PI.moisCourt(a.m) : '';
      return `<span class="pi-j-mois__avant">${esc(rang(a.r) || '–')}</span><label class="pi-j-mois__champ"><span>${sport}${a.r ? ` · ${esc(rang(a.r))}${quand}` : ''}</span><input type="text" value="${esc(v)}" placeholder="${esc(rang(a.r) || '–')}" data-classement="${n}" data-k="${esc(x.k)}"${n ? '' : ' inputmode="numeric"'} maxlength="7" autocomplete="off" aria-label="${sport}, ${esc(nom(x))}"></label>`;
    };
    return l
      .slice(0, S.max)
      .map(
        x =>
          `<div class="pi-j-mois" data-k="${esc(x.k)}"><span class="pi-j-mois__qui">${PI.avatar(nom(x))}<span class="ligne__textes"><span class="ligne__titre">${esc(nom(x))}</span><span class="ligne__detail">${esc(x.ins ? 'Inscrit : ' + x.ins : x.club)}</span></span></span>${c(x, 0, 'Padel')}${c(x, 1, 'Tennis')}<span class="pi-j-mois__etat">${etatDe(x)}</span></div>`
      )
      .join('');
  }
  PI.ECRANS.classements = {
    menu: 'joueurs',
    parent: 'joueurs',
    seul: true, // plein écran, même à côté de la liste des joueurs
    titre: () => {
      const n = SJ.d ? actifs().length : 0;
      return [
        'Classements ' + de(PI.MOIS[+PI.auj().slice(5, 7) - 1]),
        n ? `${n - reste().length} à jour sur ${n}` : ''
      ];
    },
    corps: () => {
      PI.lireJoueurs();
      if (!SJ.d)
        return SJ.erreur
          ? PI.etat(
              'attention',
              'Les joueurs ne se chargent pas',
              SJ.erreur,
              `<button class="bouton" type="button" data-a="relireJoueurs">Réessayer</button>`,
              'erreur'
            )
          : window.Socle.squelette('page');
      if (!actifs().length) return PI.etat('joueur', 'Pas encore de joueur', 'Ils arrivent avec tes tournois.');
      if (S.mois !== ce()) {
        S.mois = ce();
        S.saisie = {};
      }
      const vues = VUES();
      if (!S.vue) S.vue = (vues.find(v => v[2].length && v[2].some(x => !C.aJour(x, ce()))) || vues[2])[0];
      const q = PI.plat(S.q),
        l = vues
          .find(v => v[0] === S.vue)[2]
          .filter(x => !q || PI.plat(nom(x)).includes(q))
          .sort((a, b) => PI.nomJoueur(a).localeCompare(PI.nomJoueur(b))),
        n = actifs().length,
        court = m => PI.moisCourt(m),
        passe = court(new Date(Date.UTC(+ce().slice(0, 4), +ce().slice(5) - 2, 15)).toISOString().slice(0, 7));
      return `<div class="progression__piste pi-j-avance" role="img" aria-label="${n - reste().length} joueurs à jour sur ${n}"><span style="--v:${(100 * (n - reste().length)) / n}%"></span></div><div class="pi-j-outils"><label class="recherche"><span class="lecteur">Rechercher un joueur</span>${P('recherche')}<input type="search" placeholder="Rechercher un joueur" value="${esc(S.q)}" data-recherche-classements autocomplete="off"></label><div class="filtres" role="group" aria-label="Joueurs affichés">${vues.map(([k, t, v]) => `<button class="filtre" type="button" data-a="vueClassements" data-v="${k}" aria-pressed="${k === S.vue}">${t} · ${v.length}</button>`).join('')}</div><button class="bouton bouton--surface" type="button" data-a="toutInchange">${P('cocher')}Tous inchangés</button></div>${
        l.length
          ? `<section class="carte pi-j-mensuel"><div class="pi-j-mois pi-j-mois--tete" aria-hidden="true"><span>Joueur</span><span>Padel, ${passe}</span><span>Padel, ${court(ce())}</span><span>Tennis, ${passe}</span><span>Tennis, ${court(ce())}</span><span></span></div>${lignesMois(l)}</section>${l.length > S.max ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="suiteClassements">Voir les ${l.length - S.max} suivants</button>` : ''}`
          : PI.etat(
              'joueur',
              S.q ? 'Personne à ce nom' : S.vue === 'reste' ? 'Tout le monde est à jour' : 'Personne pour l’instant',
              S.q ? '' : S.vue === 'bientot' ? 'Aucun inscrit dans un tournoi à venir.' : '',
              '',
              S.vue === 'reste' && !S.q ? 'reussi' : ''
            )
      }<div class="pi-j-enregistrer"><button class="bouton bouton--principal" type="button" data-a="enregistrerClassements"${Object.keys(S.saisie).length ? '' : ' disabled'}>${P('cocher')}Enregistrer</button></div>`;
    }
  };
  const joueur = k => actifs().find(x => x.k === k);
  /* une saisie ne redessine que l'état de sa ligne : le champ garde le curseur */
  function noter(k) {
    const l = document.querySelector(`.pi-j-mois[data-k="${CSS.escape(k)}"] .pi-j-mois__etat`);
    if (l) l.innerHTML = etatDe(joueur(k));
    const b = document.querySelector('[data-a="enregistrerClassements"]');
    if (b) b.disabled = !Object.keys(S.saisie).length;
  }
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.matches('[data-classement]')) {
      const x = joueur(t.dataset.k),
        l = [...document.querySelectorAll(`[data-classement][data-k="${CSS.escape(t.dataset.k)}"]`)].map(i =>
          i.value.trim()
        ),
        deja = C.aJour(x, ce()) ? x.hist[ce()] : ['', ''];
      if (l[0] === deja[0] && l[1] === deja[1]) delete S.saisie[x.k];
      else S.saisie[x.k] = l;
      t.removeAttribute('aria-invalid');
      noter(x.k);
    } else if (t.matches('[data-recherche-classements]')) {
      S.q = t.value;
      const pos = t.selectionStart;
      PI.dessiner();
      const c = document.querySelector('[data-recherche-classements]');
      if (c) {
        c.focus();
        c.setSelectionRange(pos, pos);
      }
    }
  });
  PI.A.vueClassements = d => {
    S.vue = d.v;
    PI.redessiner();
  };
  PI.A.suiteClassements = () => {
    S.max += 100;
    PI.redessiner();
  };
  PI.A.classementInchange = d => {
    const x = joueur(d.k);
    S.saisie[x.k] = [avant(x, 0).r, avant(x, 1).r];
    document
      .querySelectorAll(`[data-classement][data-k="${CSS.escape(x.k)}"]`)
      .forEach((i, n) => (i.value = S.saisie[x.k][n]));
    noter(x.k);
  };
  PI.A.toutInchange = () => {
    const l = VUES()
      .find(v => v[0] === S.vue)[2]
      .filter(x => !saisi(x) && !C.aJour(x, ce()));
    if (!l.length) return window.Socle.message({ etat: 'info', titre: 'Personne d’autre à confirmer' });
    l.forEach(x => (S.saisie[x.k] = [avant(x, 0).r, avant(x, 1).r]));
    PI.redessiner();
    window.Socle.message({
      etat: 'info',
      titre: `${PI.pluriel(l.length, 'joueur')} sans changement`,
      detail: 'Touche Enregistrer pour garder.'
    });
  };
  const signaler = (k, n, texte) => {
    const i = document.querySelector(`[data-classement="${n}"][data-k="${CSS.escape(k)}"]`);
    if (i) {
      i.setAttribute('aria-invalid', 'true');
      i.focus();
    }
    window.Socle.message({ etat: 'erreur', titre: nom(joueur(k)), detail: texte });
  };
  let occupe = false;
  PI.A.enregistrerClassements = async () => {
    if (occupe) return;
    const l = Object.entries(S.saisie).map(([k, v]) => ({ k, pad: v[0], ten: v[1] }));
    for (const x of l) {
      const p = x.pad.replace(/\s/g, '');
      if (p && !/^(\d{1,7}|nc)$/i.test(p))
        return signaler(x.k, 0, 'Le classement padel est un nombre, par exemple 1245.');
      if (x.ten && !window.Int.clNorm(x.ten))
        return signaler(x.k, 1, 'Classement tennis inconnu. Par exemple : NC, 30/1, 15/2, 5/6.');
    }
    if (!l.length) return;
    occupe = true;
    try {
      const r = await PI.envoyerJoueurs({ action: 'classer', mois: S.mois, l });
      l.forEach(x => delete S.saisie[x.k]);
      window.Socle.message({
        etat: 'reussi',
        titre: `${PI.pluriel(l.length, 'classement')} enregistré${l.length > 1 ? 's' : ''}`,
        detail: r.tournois ? `Poids des paires recalculé dans ${PI.pluriel(r.tournois, 'tournoi')} à venir` : ''
      });
    } catch (e) {
      PI.rate(e); // la saisie reste dans la page
    }
    occupe = false;
    PI.redessiner();
  };
  D.ecouter(() => {
    // la cloche connaît les classements à faire sans attendre qu'on ouvre Joueurs ; une seule lecture, sans presser
    if (D.mode === 'live' && !SJ.d && !SJ.prevue) SJ.prevue = setTimeout(PI.lireJoueurs, 4000);
  });
})();
