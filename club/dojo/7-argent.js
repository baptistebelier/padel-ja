/* Nouvelle /Dojo — dojo/7-argent.js : Argent (Figma « Argent » 35:10416) et Statistiques (35:11181).
   Les chiffres viennent des calculs de l'ancienne /Dojo : coChiffre (REGLES.chiffre), coPayTodo, coPacks, coFigures,
   et les données du serveur (coDashServer) quand l'appli est reliée. Rien n'est recalculé autrement. */
(function () {
  const P = DJ.P,
    MOIS = [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre'
    ],
    MOISC = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    debutMois = (d = TODAY) => d.slice(0, 8) + '01',
    moisAvant = d => {
      const [y, m] = d.split('-').map(Number);
      return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
    },
    finMois = d => {
      const [y, m] = d.split('-').map(Number);
      return d.slice(0, 8) + String(new Date(y, m, 0).getDate()).padStart(2, '0');
    },
    euros = n => Math.round(n || 0).toLocaleString('fr-FR') + ' €',
    chiffre = (nom, val, detail) =>
      `<div class="carte-chiffre"><span class="carte-chiffre__nom">${nom}</span><span class="carte-chiffre__valeur">${val}</span>${detail ? `<span class="carte-chiffre__detail">${detail}</span>` : ''}</div>`,
    ecart = (a, b, unite) => {
      const d = Math.round(a - b);
      return d === 0 ? 'Autant ' + unite : (d > 0 ? d + ' de plus ' : -d + ' de moins ') + unite;
    },
    eleves = () => ELEVES.filter(coInClub);

  /* ---------------- Argent ---------------- */
  /* les règlements d'un mois : échéances réglées ce mois-là, achats sans calendrier de paiement achetés ce mois-là */
  function reglements(de, a) {
    const l = [];
    eleves().forEach(e =>
      coPacks(e.id).forEach(x => {
        const nom = x.nom || ofLabel(x.t, x.ref),
          ech = coPayEch(x);
        if (ech)
          ech
            .filter(r => r.ok && r.ok >= de && r.ok <= a)
            .forEach(r => l.push({ k: e.id, nom, m: +r.m || 0, d: r.ok, x }));
        else if (x.d && x.d >= de && x.d <= a && +x.prix) l.push({ k: e.id, nom, m: +x.prix, d: x.d, x });
      })
    );
    return l.sort((p, q) => q.d.localeCompare(p.d));
  }
  /* les packs en cours presque finis : à renouveler bientôt */
  function bientotFinis() {
    const l = [];
    eleves().forEach(e =>
      coPacks(e.id).forEach(x => {
        if (x.t !== 'pack' || !x.n || REGLES.etatAchat(x, TODAY) === 'termine') return;
        const reste = x.n - (x.used || 0);
        if (reste <= 3) l.push({ k: e.id, x, reste });
      })
    );
    return l.sort((p, q) => p.reste - q.reste);
  }
  const depuis = d => {
    const j = Math.round((Date.parse(TODAY) - Date.parse(d)) / 864e5);
    return j <= 0 ? 'Aujourd’hui' : j === 1 ? 'Depuis hier' : 'Depuis ' + j + ' jours';
  };
  const ligneDue = (p, verifier) => {
    const [, k] = p.id.split('|');
    return `<div class="ligne dj-argent__ligne">${DJ.avatar(k, 40)}<span class="ligne__textes"><span class="ligne__titre">${p.t}</span><span class="ligne__detail">${p.sub}${p.d ? ' · ' + depuis(p.d).toLowerCase() : ''}</span></span><span class="dj-argent__montant"><span class="t-score">${euros(p.m)}</span><span class="t-petit dj-a-encaisser">${verifier ? 'À vérifier' : 'À encaisser'}</span></span><button class="bouton bouton--surface bouton--petit" type="button" ${p.go}>${verifier ? P('oeil') + 'Voir' : P('cocher') + 'Réglé'}</button></div>`;
  };
  const ONGLETS = [
    ['due', 'À encaisser'],
    ['verif', 'À vérifier'],
    ['fait', 'Encaissé'],
    ['formules', 'Formules']
  ];
  A.djArg = d => {
    S.djArg = d.k;
    render(true);
  };
  DJ.V.asuivi = () => {
    const todo = coPayTodo(),
      dues = todo.filter(p => p.id.startsWith('a|')),
      verif = todo.filter(p => p.id.startsWith('s|')),
      C = coChiffre(debutMois(), TODAY),
      av = moisAvant(TODAY),
      Cp = coChiffre(av, finMois(av)),
      nbDus = new Set(todo.map(p => p.id.split('|')[1])).size,
      enCours = [];
    eleves().forEach(e =>
      coPacks(e.id).forEach(x => {
        if ((x.t === 'pack' || x.t === 'abo') && REGLES.etatAchat(x, TODAY) !== 'termine') enCours.push([e, x]);
      })
    );
    const aDonner = enCours.reduce((s, [, x]) => s + (x.t === 'pack' && x.n ? Math.max(0, x.n - (x.used || 0)) : 0), 0),
      dif = C.encaisse - Cp.encaisse,
      o = ONGLETS.some(([k]) => k === S.djArg) ? S.djArg : 'due';
    let panneau = '';
    if (o === 'due') {
      const b = bientotFinis();
      panneau =
        (dues.length
          ? `<div class="liste">${dues.map(p => ligneDue(p)).join('')}</div>`
          : DJ.etat('argent', 'Rien à encaisser', 'Les paiements attendus des élèves s’affichent ici.')) +
        (b.length
          ? `<h3 class="dj-sous-titre">Bientôt fini</h3><div class="liste">${b
              .map(
                ({ k, x, reste }) =>
                  `<a class="ligne" href="#" data-a="open" data-v="eleve" data-id="${k}">${DJ.avatar(k, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(k))}</span><span class="ligne__detail">${DJ.esc(x.nom || ofLabel(x.t, x.ref))} · ${reste > 0 ? plural(reste, 'restante', 'restantes') : 'terminé'}</span></span>${P('droite', 'ligne__chevron')}</a>`
              )
              .join('')}</div>`
          : '');
    } else if (o === 'verif') {
      panneau = verif.length
        ? `<p class="t-petit t-second dj-argent__aide">Séances individuelles faites sans formule qui les couvre, au prix de ta formule correspondante.</p><div class="liste">${verif.map(p => ligneDue(p, true)).join('')}</div>`
        : DJ.etat('cocher', 'Tout est couvert', 'Chaque séance faite a une formule qui la couvre.');
    } else if (o === 'fait') {
      const l = reglements(debutMois(), TODAY);
      panneau = l.length
        ? `<div class="liste">${l
            .map(
              r =>
                `<a class="ligne" href="#" data-a="open" data-v="eleve" data-id="${r.k}">${DJ.avatar(r.k, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(r.k))} · ${DJ.esc(r.nom)}</span><span class="ligne__detail">Le ${fmtD(r.d)}${r.x.pay && r.x.pay.moyen ? ' · ' + DJ.esc(r.x.pay.moyen) : ''}</span></span><span class="t-score">${euros(r.m)}</span></a>`
            )
            .join('')}</div>`
        : DJ.etat(
            'argent',
            'Rien d’encaissé ce mois-ci',
            'Les règlements notés dans les fiches des élèves s’affichent ici.'
          );
    } else {
      panneau =
        (enCours.length
          ? `<div class="liste">${enCours
              .map(([e, x]) => {
                const st = coPayState(x),
                  reste =
                    x.t === 'pack' && x.n
                      ? ' · ' + plural(Math.max(0, x.n - (x.used || 0)), 'restante', 'restantes')
                      : '';
                return `<a class="ligne" href="#" data-a="coPay" data-id="${e.id}" data-x="${x.id}">${DJ.avatar(e.id, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(e.id))}</span><span class="ligne__detail">${DJ.esc(x.nom || ofLabel(x.t, x.ref))}${reste}</span></span><span class="etiquette${st.etat === 'paye' ? ' etiquette--reussi' : ''}">${PAY_LBL[st.etat]}</span></a>`;
              })
              .join('')}</div>`
          : DJ.etat('argent', 'Aucune formule en cours', 'Les packs et abonnements en cours s’affichent ici.')) +
        `<button class="bouton bouton--surface" type="button" data-a="open" data-v="formules">${P('reglages')}Formules et tarifs</button>`;
    }
    return `<div class="dj-page dj-argent"><div class="dj-chiffres dj-chiffres--trois">${chiffre('Encaissé', euros(C.encaisse), dif ? euros(Math.abs(dif)) + (dif > 0 ? ' de plus' : ' de moins') + ' qu’en ' + MOIS[+av.slice(5, 7) - 1] : 'Comme en ' + MOIS[+av.slice(5, 7) - 1])}${chiffre('À encaisser', euros(C.aEncaisser), [nbDus ? plural(nbDus, 'élève') : '', C.nonCouvertes ? plural(C.nonCouvertes, 'présence sans formule', 'présences sans formule') : ''].filter(Boolean).join(' · ') || 'Rien en attente')}${chiffre('Payé d’avance', euros(C.prepaye), plural(aDonner, 'séance à donner', 'séances à donner'))}</div>
<div class="dossier"><div class="dossier__onglets" role="tablist" aria-label="Argent">${ONGLETS.map(([k, n]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${k === o}" data-a="djArg" data-k="${k}">${n}${k === 'due' && dues.length ? ' · ' + dues.length : k === 'verif' && verif.length ? ' · ' + verif.length : ''}</button>`).join('')}</div><div class="dossier__panneau">${panneau}</div></div>
${DJ.large() ? '' : `<button class="bouton bouton--principal dj-flottant" type="button" data-a="djPaiement">${P('argent')}<span class="bouton__nom">Noter un paiement</span></button>`}</div>`;
  };
  DJ.T.asuivi = () => [
    'Argent',
    MOIS[+TODAY.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + ' ' + TODAY.slice(0, 4)
  ];
  DJ.Tx.asuivi = () =>
    DJ.large()
      ? `<button class="bouton bouton--principal bouton--petit" type="button" data-a="djPaiement">${P('argent')}Noter un paiement</button>`
      : '';

  /* « Noter un paiement » sans élève choisi : on choisit l'élève, puis l'achat se note comme depuis sa fiche */
  A.djPaiement = () => {
    const l = eleves()
      .map(e => e.id)
      .sort((a, b) => svName(a).localeCompare(svName(b)));
    sheet(
      'Noter un paiement',
      `<div class="body dj-choix"><label class="recherche">${P('recherche')}<input id="dj-pay-q" type="search" placeholder="Rechercher un élève" aria-label="Rechercher un élève" autocomplete="off"></label><div class="liste">${l
        .map(
          k =>
            `<button class="ligne" type="button" data-a="coAchat" data-id="${k}" data-nom="${DJ.esc(fold(svName(k)))}">${DJ.avatar(k, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(k))}</span></span>${P('droite', 'ligne__chevron')}</button>`
        )
        .join('')}</div></div>`
    );
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'dj-pay-q') return;
    const q = fold(e.target.value);
    document.querySelectorAll('.dj-choix .ligne').forEach(b => (b.hidden = !!q && !b.dataset.nom.includes(q)));
  });

  /* ---------------- Statistiques ---------------- */
  A.djStP = d => {
    S.djStP = d.k;
    render(true);
  };
  /* la période et la période d'avant, de même longueur */
  function periodes(p) {
    if (p === 'mois') {
      const av = moisAvant(TODAY);
      return [
        [debutMois(), TODAY],
        [av, isoIn(+TODAY.slice(8) - 1, av)]
      ];
    }
    if (p === 'an') {
      const de = TODAY.slice(0, 4) + '-01-01';
      return [
        [de, TODAY],
        [+TODAY.slice(0, 4) - 1 + '-01-01', +TODAY.slice(0, 4) - 1 + TODAY.slice(4)]
      ];
    }
    const de = coSeasonStart(),
      y = +de.slice(0, 4) - 1;
    return [
      [de, TODAY],
      [y + de.slice(4), +TODAY.slice(0, 4) - 1 + TODAY.slice(4)]
    ];
  }
  DJ.V.dash = () => {
    const live = !!(window.RAM && RAM.live),
      srv = live ? coDashServer(coSeasonStart()) : null;
    if (srv && !srv.data && !srv.err)
      return `<div class="dj-page">${DJ.etat('chargement', 'Calcul des statistiques…', '')}</div>`;
    const histo =
        srv && srv.data
          ? srv.data.seances.filter(r => !r.annule).map(coDashRow)
          : coSessions(isoIn(-760), TODAY).filter(x => !isCx(x.g, x.d)),
      p = ['mois', 'saison', 'an'].includes(S.djStP) ? S.djStP : 'saison',
      [[de, a], [de0, a0]] = periodes(p),
      dans = (x, b, c) => x.d >= b && x.d <= c,
      faites = histo.filter(x => dans(x, de, a)),
      avant = histo.filter(x => dans(x, de0, a0)),
      F = coFigures(faites),
      F0 = coFigures(avant),
      venus = x => {
        const pr = (x.s && x.s.pres) || {};
        return Object.keys(pr).length ? Object.keys(pr).filter(k => pr[k] === 'P') : coStu(x.g);
      },
      premier = {},
      qui = new Set();
    histo.forEach(x => venus(x).forEach(k => (!premier[k] || x.d < premier[k]) && (premier[k] = x.d)));
    faites.forEach(x => venus(x).forEach(k => qui.add(k)));
    const nouveaux = [...qui].filter(k => premier[k] >= de).length,
      act = coGroups().filter(g => coIsGrp(g) && !coOver(g) && g.max),
      places = act.reduce((s, g) => s + g.max, 0),
      pris = act.reduce((s, g) => s + Math.min(g.max, coStu(g).length), 0),
      rempl = places ? Math.round((pris * 100) / places) : null;
    // séances par mois (les 4 derniers mois de la période, au plus 12)
    const mois = [];
    for (let d = debutMois(de); d <= a; d = isoIn(32, d).slice(0, 8) + '01') mois.push(d.slice(0, 7));
    const parMois = mois.slice(-12).map(m => ({ m, n: faites.filter(x => x.d.startsWith(m)).length })),
      max = Math.max(1, ...parMois.map(x => x.n)),
      barres = parMois
        .map(
          ({ m, n }) =>
            `<div class="dj-barre${m === TODAY.slice(0, 7) ? ' dj-barre--actuelle' : ''}"><span class="dj-barre__n">${n}</span><span class="dj-barre__b" style="height:${Math.max(4, (n * 100) / max)}%"></span><span class="dj-barre__m">${MOISC[+m.slice(5) - 1]}</span></div>`
        )
        .join('');
    // par formule : groupes réguliers, cours individuels, petits groupes ponctuels, plus de 4
    const cat = { grp: 0, ind: 0, duo: 0, plus: 0 };
    faites.forEach(x => {
      if (coIsGrp(x.g)) return cat.grp++;
      const n = coStu(x.g).length;
      cat[n <= 1 ? 'ind' : n <= 4 ? 'duo' : 'plus']++;
    });
    const maxC = Math.max(1, ...Object.values(cat)),
      formules = [
        ['grp', 'Groupes'],
        ['ind', 'Individuelles'],
        ['duo', 'Duo et à 4'],
        ['plus', 'Ponctuelles à 5 et plus']
      ]
        .filter(([k]) => k !== 'plus' || cat.plus)
        .map(
          ([k, n]) =>
            `<div class="dj-jauge"><span class="dj-jauge__nom">${n}</span><b class="dj-jauge__n">${cat[k]}</b><span class="dj-jauge__fond"><span style="width:${(cat[k] * 100) / maxC}%"></span></span></div>`
        )
        .join(''),
      unite = p === 'mois' ? 'que le mois dernier' : p === 'an' ? 'que l’an dernier' : 'que la saison dernière';
    return `<div class="dj-page dj-stats"><div class="segments dj-stats__periode" role="radiogroup" aria-label="Période">${[
      ['mois', 'Mois'],
      ['saison', 'Saison'],
      ['an', 'Année']
    ]
      .map(
        ([k, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${p === k}" data-a="djStP" data-k="${k}">${n}</button>`
      )
      .join('')}</div>
<div class="dj-chiffres dj-chiffres--cinq">${chiffre('Séances', F.n, ecart(F.n, F0.n, unite))}${chiffre('Heures', Math.round(F.h), ecart(F.h, F0.h, unite))}${chiffre('Élèves', qui.size, plural(nouveaux, 'nouveau', 'nouveaux'))}${chiffre('Présence', F.att == null ? '–' : F.att + ' %', F.att != null && F0.att != null ? (F.att - F0.att >= 0 ? '+' : '') + (F.att - F0.att) + ' points' : 'Appels pas encore faits')}${chiffre('Remplissage', rempl == null ? '–' : rempl + ' %', places ? pris + ' places sur ' + places : 'Aucun groupe complet défini')}</div>
<div class="dj-stats__bas"><section class="dj-carte"><h2 class="t-carte">Séances par mois</h2><div class="dj-barres" role="img" aria-label="${parMois.map(x => MOIS[+x.m.slice(5) - 1] + ' ' + x.n).join(', ')}">${barres}</div></section><section class="dj-carte"><h2 class="t-carte">Par formule</h2>${formules}</section></div></div>`;
  };
  DJ.T.dash = () => {
    const p = ['mois', 'saison', 'an'].includes(S.djStP) ? S.djStP : 'saison',
      de = coSeasonStart();
    return [
      'Statistiques',
      p === 'mois'
        ? MOIS[+TODAY.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + ' ' + TODAY.slice(0, 4)
        : p === 'an'
          ? 'Année ' + TODAY.slice(0, 4)
          : 'Saison ' + de.slice(0, 4) + ' – ' + (+de.slice(0, 4) + 1)
    ];
  };
  render();
})();
