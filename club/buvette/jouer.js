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
    corps: () => {
      const f = BV.F.parties || 'ouvertes',
        niv = M.fiche(D.moi),
        pourMoi = p => {
          const y = p.play,
            n = y.sport === 'Tennis' ? window.REGLES.RANKS.indexOf(niv.r) : +niv.pl,
            v = x => (y.sport === 'Tennis' ? window.REGLES.RANKS.indexOf(x) : +x);
          return y.lo == null || !n || n < 0 || (n >= v(y.lo) && n <= v(y.hi));
        },
        l = M.parties().filter(p => BV.F.niveauP !== 'oui' || pourMoi(p) || M.estMien(p.by)),
        col = M.collectifs().filter(p => p.nv.mode === 'partie'),
        res = M.publications()
          .filter(p => p.kind === 'perf' || p.kind === 'padel')
          .slice(0, 40),
        tete = `<div class="bv-tete-actions">${BV.onglets(
          'parties',
          [
            ['ouvertes', 'Ouvertes'],
            ['resultats', 'Résultats']
          ],
          f
        )}${BV.bouton(f === 'ouvertes' ? 'Proposer une partie' : 'Ajouter un résultat', 'nouvellePub', { genre: 'principal', picto: 'plus', attr: ` data-v="${f === 'ouvertes' ? 'partie' : 'resultat'}"` })}</div>`;
      if (f === 'resultats')
        return (
          tete +
          (res.length
            ? `<div class="bv-fil bv-fil--grille">${res.map(p => BV.publication(p)).join('')}</div>`
            : BV.etat('trophee', 'Pas encore de résultat', 'Raconte ton dernier match.'))
        );
      return `${tete}${BV.filtres(
        'niveauP',
        [
          ['', 'Tous les niveaux'],
          ['oui', 'Mon niveau']
        ],
        BV.F.niveauP || ''
      )}${
        l.length + col.length
          ? `<div class="bv-fil bv-fil--grille">${l
              .concat(col)
              .map(p => BV.publication(p))
              .join('')}</div>`
          : BV.etat('jouer', 'Aucune partie ouverte', 'Propose la tienne, les joueurs de ton niveau la verront.')
      }`;
    }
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
  BV.ECRANS.equipes = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Équipes', M.nomClub()],
    corps: () => {
      const a = BV.auj(),
        rs = M.rencontres().filter(r => !r.arch),
        venir = rs.filter(r => r.d >= a && r.st !== 'done').slice(0, 12),
        faites = rs
          .filter(r => r.st === 'done' || r.d < a)
          .reverse()
          .slice(0, 20),
        eq = M.equipes().sort((x, y) => M.dansEquipe(y) - M.dansEquipe(x));
      if (!eq.length && !rs.length)
        return BV.etat('groupe', 'Pas encore d’équipe', 'Les championnats se créent dans /Pista, page Équipes.');
      return `<div class="bv-deux"><div class="bv-colonne">${BV.section('Les équipes', BV.liste(eq.map(g => BV.ligne({ href: '#/equipe/' + g.id, avant: `<span class="avatar">${P('groupe')}</span>`, titre: BV.net(g.name) || 'Équipe', detail: [BV.net(g.sub) || BV.net(M.champ(g).name), M.dansEquipe(g) && 'mon équipe'].filter(Boolean).join(' · '), fin: '' }))))}</div><div class="bv-colonne">${BV.section('À venir', BV.liste(venir.map(ligneRec)))}${BV.section('Résultats', BV.liste(faites.map(ligneRec)))}</div></div>`;
    }
  };
  BV.ECRANS.equipe = {
    parent: 'equipes',
    menu: 'club',
    titre: id => [M.nomEquipe(id), BV.net(M.champ(D.get('group', id)).name) || M.nomClub()],
    corps: id => {
      const g = D.get('group', id);
      if (!g) return BV.etat('groupe', 'Équipe introuvable', 'Elle a peut-être été archivée.');
      const rs = M.rencontres().filter(r => r.tid === id),
        a = BV.auj(),
        venir = rs.filter(r => r.d >= a && r.st !== 'done'),
        faites = rs.filter(r => score(r)),
        v = n => faites.filter(r => resultat(r)[1] === n).length;
      return `<div class="bv-deux"><div class="bv-colonne">${faites.length ? `<div class="rangee-chiffres"><div class="carte-chiffre"><span class="carte-chiffre__nom">Rencontres</span><span class="carte-chiffre__valeur">${faites.length}</span></div><div class="carte-chiffre"><span class="carte-chiffre__nom">Gagnées</span><span class="carte-chiffre__valeur">${v('Gagné')}</span></div></div>` : ''}${BV.section('À venir', BV.liste(venir.map(ligneRec)))}${BV.section('Résultats', BV.liste(faites.reverse().map(ligneRec)))}</div><div class="bv-colonne">${D.get('chan', id) && M.canalOuvert(D.get('chan', id)) ? `<a class="bouton bouton--surface bouton--plein" href="#/conversation/${encodeURIComponent('c:' + id)}">${P('message')}<span class="bouton__nom">Écrire à l’équipe</span></a>` : ''}${BV.section(BV.pluriel((g.mem || []).length, 'joueur'), BV.liste((g.mem || []).filter(k => D.get('member', k)).map(k => BV.ligne({ href: '#/adherent/' + k, avant: BV.visage(k, 32), titre: M.nom(k), detail: M.niveau(k), fin: k === g.cap ? BV.etiquette('info', 'Capitaine') : '' }))))}</div></div>`;
    }
  };

  /* ---------- une rencontre ---------- */
  const CONV = { ok: ['reussi', 'Dispo'], no: ['neutre', 'Pas dispo'], wait: ['attention', 'En attente'] };
  BV.ECRANS.rencontre = {
    parent: 'equipes',
    menu: 'club',
    titre: id => {
      const r = D.get('rec', id);
      return ['Rencontre', r ? BV.net(r.comp) : ''];
    },
    corps: id => {
      const r = D.get('rec', id);
      if (!r) return BV.etat('groupe', 'Rencontre introuvable', 'Elle a peut-être été retirée.');
      const g = D.get('group', r.tid),
        peut = M.gereEquipe(g),
        e = resultat(r),
        conv = M.convocations().filter(x => x.r.id === id),
        cles = [...new Set(Object.keys(r.lineup || {}).concat(Object.keys(r.conv || {})))].filter(k =>
          D.get('member', k)
        ),
        reste = ((g || {}).mem || []).filter(k => !cles.includes(k) && D.get('member', k));
      return `<div class="bv-deux"><div class="bv-colonne"><div class="bv-fonce bv-affiche"><span class="bv-fonce__sur">${esc(r.d ? BV.quand(r.d) : BV.net(r.when))}${r.h && !e ? ' · ' + esc(r.h) : ''}</span><div class="bv-affiche__camps"><span>${esc(M.nomEquipe(r.tid))}</span><b>${esc(score(r)) || 'contre'}</b><span>${t(r.opp)}</span></div>${e ? BV.etiquette(e[0], e[1]) : ''}</div>
        ${conv.map(x => `<div class="carte bv-reponse">${BV.visage(x.k, 32)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.k === D.moi ? 'Ta disponibilité' : BV.prenom(M.nom(x.k)))}</span></span><div class="bv-deux-boutons">${['ok', 'no'].map(v => `<button class="filtre" type="button" data-a="convocation" data-id="${esc(id)}" data-k="${esc(x.k)}" data-v="${v}" aria-pressed="${(r.conv || {})[x.k] === v}">${P('cocher')}${CONV[v][1]}</button>`).join('')}</div></div>`).join('')}
        ${BV.section(
          'Les matchs',
          BV.liste(
            (r.ms || []).map(m => {
              const sets = (m.sets || []).filter(s => s && (s[0] != null || s[1] != null));
              return BV.ligne({
                titre: BV.net(m.an) || 'À composer',
                detail: `${BV.net(m.l)}${(m.b || []).filter(Boolean).length ? ' · contre ' + (m.b || []).filter(Boolean).map(BV.net).join(' / ') : ''}`,
                fin: `<span class="bv-ligne-fin"><b class="bv-score__petit">${esc(sets.map(s => s.join('-')).join(' '))}</b>${m.w != null && m.st === 'done' ? BV.etiquette(+m.w === 0 ? 'reussi' : 'neutre', +m.w === 0 ? 'Gagné' : 'Perdu') : ''}</span>`
              });
            })
          )
        )}
        ${peut ? BV.bouton(e ? 'Corriger le score' : 'Saisir le score', 'scoreRec', { id, plein: true, picto: 'crayon' }) : ''}</div>
        <div class="bv-colonne">${BV.section('La composition', BV.liste(cles.map(k => BV.ligne({ avant: BV.visage(k, 32), href: '#/adherent/' + k, titre: M.nom(k), detail: (r.lineup || {})[k] === 'R' ? 'Remplaçant' : (r.lineup || {})[k] ? 'Titulaire' : '', fin: BV.etiquette(...(CONV[(r.conv || {})[k]] || CONV.wait)) }))) || '<p class="t-petit t-second">Pas encore de composition.</p>')}${peut && r.d >= BV.auj() ? BV.bouton('Modifier la composition', 'compo', { id, plein: true, picto: 'groupe' }) : ''}${BV.section('Encourager', BV.commentairesDe('r:' + id))}</div></div>`;
    }
  };
  BV.commentairesDe = ref =>
    `<div class="bv-commentaires">${M.fil(ref)
      .map(
        m =>
          `<div class="bv-commentaire">${BV.visage(m.by, 32)}<div class="bv-bulle"><span class="t-petit-fort">${esc(M.nom(m.by))}</span><p>${BV.texte(m.x)}</p></div><span class="t-petit t-second">${esc(BV.moment(m.at))}</span></div>`
      )
      .join('')}</div>${BV.composer(ref, 'Un mot pour l’équipe')}`;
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
