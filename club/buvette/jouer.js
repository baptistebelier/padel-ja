/* Nouvelle /Buvette — buvette/jouer.js : les parties, les résultats, mon équipe et une rencontre. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;

  BV.ECRANS.parties = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Parties', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('parties'),
    corps: () =>
      BV.liste([
        BV.ligne({
          href: '#/carnet',
          picto: 'statistiques',
          titre: 'Mon carnet de parties',
          detail: M.carnet().length
            ? BV.pluriel(M.carnet().length, 'partie notée', 'parties notées')
            : 'Note tes parties, suis tes progrès'
        })
      ]) + BV.vue('parties')
  };

  /* ---------- équipes ---------- */
  const score = r => (r.fin && r.fin[0] != null ? r.fin.join(' – ') : '');
  const resultat = r =>
    !score(r)
      ? null
      : +r.fin[0] > +r.fin[1]
        ? ['reussi', 'Gagné']
        : +r.fin[0] < +r.fin[1]
          ? ['neutre', 'Perdu']
          : ['info', 'Nul'];
  const ligneRec = r => {
    const e = resultat(r);
    return BV.ligne({
      href: '#/rencontre/' + r.id,
      avant: r.d ? BV.pastilleJour(r.d) : '',
      titre: `${M.nomEquipe(r.tid)} – ${BV.net(r.opp)}`,
      detail: [r.d >= BV.auj() ? r.h : '', BV.net(r.comp)].filter(Boolean).join(' · '),
      fin: e
        ? `<span class="bv-ligne-fin"><b class="bv-score__petit">${esc(score(r))}</b>${BV.etiquette(e[0], e[1])}</span>`
        : r.st === 'live'
          ? BV.etiquette('erreur', 'En direct')
          : ''
    });
  };
  BV.jeuEquipe = { score, resultat, ligne: ligneRec };
  BV.ECRANS.equipes = {
    parent: 'club',
    menu: 'club',
    titre: () => [M.mesEquipes().length ? 'Mon équipe' : 'Équipes', M.nomClub()],
    outilsTel: true,
    outils: () => {
      const u = BV.discussionEquipe();
      return (
        BV.boutonAffichage('equipes') +
        (u ? `<a class="bouton-picto" href="${esc(u)}" aria-label="Écrire à l’équipe">${P('message')}</a>` : '')
      );
    },
    corps: () => BV.vue('equipes')
  };
  BV.ECRANS.equipe = {
    parent: 'equipes',
    menu: 'club',
    titre: id => [M.nomEquipe(id), BV.net(M.champ(D.get('group', id)).name) || M.nomClub()],
    outilsTel: true,
    outils: id => {
      const c = D.get('chan', id);
      return D.get('group', id)
        ? BV.boutonAffichage('equipe') +
            (c && M.canalOuvert(c)
              ? `<a class="bouton-picto" href="#/conversation/${encodeURIComponent('c:' + id)}" aria-label="Écrire à l’équipe">${P('message')}</a>`
              : '')
        : '';
    },
    corps: id => {
      const g = D.get('group', id),
        c = D.get('chan', id);
      if (!g) return BV.etat('groupe', 'Équipe introuvable', 'Elle a peut-être été archivée.');
      const rs = M.rencontres().filter(r => r.tid === id);
      return BV.vue('equipe', {
        g,
        venir: rs.filter(r => r.d >= BV.auj() && r.st !== 'done'),
        faites: rs.filter(r => score(r)).reverse(),
        gens: (g.mem || []).filter(k => D.get('member', k)),
        conv: c && M.canalOuvert(c) ? '#/conversation/' + encodeURIComponent('c:' + id) : ''
      });
    }
  };

  /* ---------- une rencontre ---------- */
  BV.ECRANS.rencontre = {
    parent: 'equipes',
    menu: 'club',
    titre: id => {
      const r = D.get('rec', id);
      return r ? [`${M.nomEquipe(r.tid)} – ${BV.net(r.opp) || 'adversaire'}`, BV.net(r.comp)] : ['Rencontre', ''];
    },
    outilsTel: true,
    outils: id => (D.get('rec', id) ? BV.boutonAffichage('rencontre') : ''),
    corps: id => {
      const r = D.get('rec', id);
      if (!r) return BV.etat('groupe', 'Rencontre introuvable', 'Elle a peut-être été retirée.');
      const g = D.get('group', r.tid);
      return BV.vue('rencontre', {
        r,
        g,
        e: resultat(r),
        peut: M.gereEquipe(g),
        miens: M.convocations()
          .filter(x => x.r.id === id)
          .map(x => x.k),
        cles: [...new Set(Object.keys(r.lineup || {}).concat(Object.keys(r.conv || {})))].filter(k =>
          D.get('member', k)
        )
      });
    }
  };
  BV.A.compo = d => {
    const r = D.get('rec', d.id),
      g = D.get('group', r.tid);
    BV.feuille('Composer l’équipe', {
      nom: 'compo',
      id: d.id,
      bouton: 'Convoquer',
      corps: `<p class="t-petit t-second">Les joueurs choisis reçoivent une convocation.</p>${(g.mem || [])
        .filter(k => D.get('member', k))
        .map(k =>
          BV.choix(
            'j-' + k,
            M.nom(k),
            [
              ['', 'Pas convoqué'],
              ['T', 'Titulaire'],
              ['R', 'Remplaçant']
            ],
            (r.lineup || {})[k] || ''
          )
        )
        .join('')}`
    });
  };
  BV.envoi('compo', (v, f) => {
    D.modifier('rec', f.dataset.id, r => {
      r.lineup = r.lineup || {};
      r.conv = r.conv || {};
      Object.entries(v).forEach(([n, x]) => {
        if (!n.startsWith('j-')) return;
        const k = n.slice(2);
        if (x) {
          r.lineup[k] = x;
          r.conv[k] = r.conv[k] || 'wait';
        } else {
          delete r.lineup[k];
          delete r.conv[k];
        }
      });
    });
    BV.dire('Composition enregistrée');
  });
  BV.A.scoreRec = d => {
    const r = D.get('rec', d.id);
    BV.feuille('Score de la rencontre', {
      nom: 'scoreRec',
      id: d.id,
      bouton: 'Enregistrer',
      corps: `<div class="bv-champs-2">${BV.champ('a', M.nomEquipe(r.tid), (r.fin || [])[0] ?? '', { mode: 'numeric', requis: true, max: 2 })}${BV.champ('b', BV.net(r.opp), (r.fin || [])[1] ?? '', { mode: 'numeric', requis: true, max: 2 })}</div><p class="t-petit t-second">Le détail des matchs se saisit dans /Pista, page Équipes.</p>`
    });
  };
  BV.envoi('scoreRec', (v, f) => {
    if (!/^\d+$/.test(v.a) || !/^\d+$/.test(v.b)) throw new Error('Note deux nombres.');
    D.modifier('rec', f.dataset.id, r => Object.assign(r, { fin: [+v.a, +v.b], st: 'done' }));
    BV.dire('Score enregistré');
  });
})();
