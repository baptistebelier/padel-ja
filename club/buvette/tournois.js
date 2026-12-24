/* Nouvelle /Buvette — buvette/tournois.js : les tournois publiés par /Pista, l'inscription, le tournoi interne, les clubs. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;
  BV.heureTournoi = h => (/^\d{1,2}:\d{2}/.test(h || '') ? BV.deChamp(String(h).padStart(5, '0')) : h || '');
  const ouvert = (BV.tournoiOuvert = p => {
    const j = p.ja || {};
    return (
      p.kind === 'jatour' &&
      j.reg === 'app' &&
      (j.status || 'open') === 'open' &&
      j.open !== false &&
      M.finDe(p) >= BV.auj()
    );
  });
  let clubs = null;
  BV.ECRANS.tournois = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Tournois', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('tournois'),
    corps: () => BV.vue('tournois')
  };
  BV.A.classementClubs = async d => {
    const tri = d.v || 'activity',
      dessin = () => {
        const l = clubs[tri] || [],
          moi = (D.clubs.find(c => c.id === D.club) || {}).clubId;
        BV.panneau(
          'Classement des clubs',
          `<div class="segments" role="radiogroup" aria-label="Classement">${[
            ['activity', 'Les plus actifs'],
            ['tournaments', 'En tournoi']
          ]
            .map(
              ([v, n]) =>
                `<button class="segment" type="button" role="radio" aria-checked="${v === tri}" data-a="classementClubs" data-v="${v}">${n}</button>`
            )
            .join(
              ''
            )}</div>${l.length ? BV.liste(l.map((c, i) => BV.ligne({ avant: `<span class="bv-rang">${i + 1}</span>`, titre: c.name, detail: tri === 'activity' ? BV.pluriel(c.members, 'adhérent') : BV.pluriel(c.players, 'joueur'), choisi: c.id === moi, fin: `<b>${BV.nombre(tri === 'activity' ? c.avg : c.points)} pts</b>` }))) : BV.etat('statistiques', 'Pas encore de classement', 'Il arrive avec les premiers points de la saison.')}`,
          '',
          { sous: 'Saison ' + (clubs.season || '') }
        );
      };
    if (clubs) return dessin();
    if (!BV.enLigne('voir le classement')) return;
    BV.panneau('Classement des clubs', window.Socle.roue('Chargement'));
    try {
      clubs = await D.api('/api/ram/classements?saison=' + encodeURIComponent(M.conf().season || ''));
      dessin();
    } catch (e) {
      BV.panneau('Classement des clubs', BV.etat('horsligne', 'Pas de réponse', e.message, '', 'erreur'));
    }
  };

  /* ---------- la fiche ---------- */
  BV.ECRANS.tournoi = {
    parent: 'tournois',
    menu: 'club',
    titre: id => ['Tournoi', M.nomClub()],
    outils: id => (D.get('post', id) ? BV.boutonAffichage('tournoi') + BV.optionsPub(id) : ''),
    outilsTel: true,
    corps: id => {
      const p = D.get('post', id);
      if (!p)
        return BV.etat(
          'trophee',
          'Tournoi introuvable',
          'Il a peut-être été retiré.',
          `<a class="bouton bouton--surface" href="#/tournois">Voir les tournois</a>`
        );
      const j = p.ja || {};
      return BV.vue('tournoi', {
        p,
        j,
        e: M.etatTournoi(p),
        ouvert: ouvert(p),
        unite: j.ani ? 'joueur' : 'paire',
        res: (j.results || []).slice().sort((a, b) => (+a.place || 99) - (+b.place || 99))
      });
    }
  };
  const kid = k => (k === D.moi ? undefined : k);
  BV.A.inscrireJa = async d => {
    const p = D.get('post', d.id);
    if (p.ja.ani) {
      if (
        !(await BV.confirmer({
          titre: 'S’inscrire ?',
          texte: `${M.titre(p)}, ${BV.quand(p.d).toLowerCase()}. Tu joues avec des partenaires qui changent.`,
          oui: 'S’inscrire',
          non: 'Pas maintenant'
        })) ||
        !BV.enLigne('t’inscrire')
      )
        return;
      try {
        await D.api('/api/ja/inscription', { tid: p.ja.tid, kid: kid(d.k) });
        await D.synchroniser(true).catch(() => {});
        BV.dire('Inscription envoyée');
      } catch (e) {
        BV.dire('Pas inscrit', e.message, 'erreur');
      }
      return;
    }
    BV.feuille('S’inscrire en paire', {
      nom: 'inscrireJa',
      id: d.id + '|' + d.k,
      bouton: 'Inscrire la paire',
      sous: M.titre(p),
      corps: `${BV.choix(
        'mate',
        'Partenaire',
        [
          ['', 'Choisir'],
          ['ext', 'Il n’est pas dans l’appli'],
          ...M.adherents()
            .filter(m => m.id !== d.k)
            .map(m => [m.id, M.nom(m.id)])
        ],
        ''
      )}<div class="bv-feuille" data-ext hidden><div class="bv-champs-2">${BV.champ('last', 'Nom', '', { max: 60 })}${BV.champ('first', 'Prénom', '', { max: 60 })}</div>${BV.champ('licence', 'Licence', '', { max: 20 })}${BV.champ('club', 'Club', '', { max: 80 })}</div><p class="t-petit t-second">Le juge-arbitre reçoit l’inscription dans /Pista.</p>`
    });
  };
  document.addEventListener('click', ev => {
    const o = ev.target.closest('#bv-f-inscrireJa .option');
    if (o) o.closest('form').querySelector('[data-ext]').hidden = o.dataset.v !== 'ext';
  });
  BV.envoi('inscrireJa', async (v, f) => {
    const [id, k] = f.dataset.id.split('|'),
      p = D.get('post', id);
    if (!v.mate) throw new Error('Choisis ton partenaire.');
    if (v.mate === 'ext' && !v.last) throw new Error('Indique le nom de ton partenaire.');
    if (!BV.enLigne('t’inscrire')) return;
    await D.api('/api/ja/inscription', {
      tid: p.ja.tid,
      kid: kid(k),
      partner: v.mate === 'ext' ? { last: v.last, first: v.first, licence: v.licence, club: v.club } : { key: v.mate }
    });
    await D.synchroniser(true).catch(() => {});
    BV.dire('Paire inscrite', 'Le juge-arbitre la voit dans sa liste.');
  });
  BV.A.retirerJa = async d => {
    const p = D.get('post', d.id);
    if (
      !(await BV.confirmer({
        titre: 'Se retirer du tournoi ?',
        texte: p.ja.ani ? 'Ta place se libère.' : 'Ta paire entière est retirée de la liste.',
        oui: 'Se retirer',
        non: 'Rester inscrit',
        danger: true
      })) ||
      !BV.enLigne('te retirer')
    )
      return;
    try {
      await D.api('/api/ja/desinscription', { tid: p.ja.tid, kid: kid(d.k) });
      await D.synchroniser(true).catch(() => {});
      BV.dire('Inscription retirée');
    } catch (e) {
      BV.dire('Pas retiré', e.message, 'erreur');
    }
  };

  /* ---------- tournoi interne : mon match, les tableaux, les poules ---------- */
  const TOURS = ['Finale', 'Demi-finales', 'Quarts de finale', 'Huitièmes de finale'];
  const tabs = J =>
    J.tabs && J.tabs.length
      ? J.tabs
      : (J.rounds || []).length
        ? [{ id: '', nom: 'Tableau', rounds: J.rounds, tours: J.tours || [] }]
        : [];
  const nom = (J, x) =>
    x === 'BYE' ? 'Exempt' : BV.net(((J.players || []).find(p => p.id === x) || {}).n) || 'À venir';
  const etat = m => (m.w ? (m.conf ? 'fini' : 'confirmer') : m.a && m.b ? 'jouer' : 'attendre');
  const ligneMatch = (J, m, titre) => {
    const gagne = x => m.w && m.w === x;
    return `<div class="ligne bv-match"><span class="ligne__textes">${titre ? `<span class="t-petit t-second">${esc(titre)}</span>` : ''}<span class="ligne__titre"${gagne(m.a) ? ' data-gagne' : ''}>${esc(nom(J, m.a))}</span><span class="ligne__titre"${gagne(m.b) ? ' data-gagne' : ''}>${esc(nom(J, m.b))}</span></span><span class="bv-ligne-fin"><b class="bv-score__petit">${t(m.sc)}</b>${etat(m) === 'confirmer' ? BV.etiquette('attention', 'À confirmer') : ''}</span></div>`;
  };
  BV.tournoiInterne = p => {
    const J = p.ja || {},
      moi = (J.players || []).filter(x => (x.ks || []).some(M.estMien)),
      matchs = (J.poules || []).flatMap(o => o.matches || []).concat(tabs(J).flatMap(x => x.rounds.flat()));
    const mien = x => {
      const m = matchs.find(y => !y.bye && (y.a === x.id || y.b === x.id) && etat(y) !== 'fini'),
        k = (x.ks || []).find(M.estMien),
        d = m ? ` data-tid="${esc(J.tid)}" data-m="${esc(m.id)}" data-k="${esc(k)}" data-post="${esc(p.id)}"` : '';
      if (J.champion === x.id)
        return `<div class="bv-fonce"><span class="bv-fonce__quand">Vainqueur</span><span class="bv-fonce__detail">${esc(BV.net(x.n))} remporte le tournoi.</span></div>`;
      if (!m) return '';
      const adv = nom(J, m.a === x.id ? m.b : m.a),
        de = m.by && M.estMien(m.by);
      return `<div class="carte pile"><span class="t-petit t-second">${k === D.moi ? 'Ton match' : 'Le match de ' + esc(BV.prenom(M.nom(k)))}</span><p class="t-carte">Contre ${esc(adv)}</p>${m.fin ? `<p class="t-petit">À jouer avant le ${esc(BV.jourCourt(m.fin).toLowerCase())}</p>` : ''}${etat(m) === 'attendre' ? '<p class="t-petit t-second">Ton adversaire n’est pas encore connu.</p>' : etat(m) === 'jouer' ? BV.bouton('Saisir le résultat', 'resInterne', { genre: 'principal', plein: true, attr: d + ` data-a1="${esc(m.a)}" data-b1="${esc(m.b)}"` }) : de ? `<p class="t-petit">Résultat envoyé : ${t(m.sc)}. Ton adversaire doit confirmer.</p>` : `<p class="t-corps">${esc(nom(J, m.w))} gagne ${t(m.sc)}</p><div class="bv-boutons">${BV.bouton('Confirmer', 'confInterne', { genre: 'principal', attr: d })}${BV.bouton('Contester', 'contInterne', { attr: d })}</div>`}</div>`;
    };
    return (
      moi.map(mien).join('') +
      (J.poules || [])
        .map(o =>
          BV.section(
            BV.net(o.nom) || 'Poule',
            `<div class="liste">${(o.matches || []).map(m => ligneMatch(J, m)).join('')}</div>`
          )
        )
        .join('') +
      tabs(J)
        .map(x =>
          x.rounds
            .map((r, i) =>
              BV.section(
                `${x.nom && tabs(J).length > 1 ? BV.net(x.nom) + ' · ' : ''}${TOURS[x.rounds.length - 1 - i] || 'Tour ' + (i + 1)}`,
                `<div class="liste">${r
                  .filter(m => !m.bye)
                  .map(m => ligneMatch(J, m))
                  .join('')}</div>`
              )
            )
            .join('')
        )
        .join('')
    );
  };
  const envoyer = async (corps, dit) => {
    if (!BV.enLigne('envoyer un résultat')) return;
    await D.api('/api/ja/interne', corps);
    await D.synchroniser(true).catch(() => {});
    BV.dire(...dit);
  };
  BV.A.resInterne = d => {
    const J = D.get('post', d.post).ja;
    BV.feuille('Résultat du match', {
      nom: 'resInterne',
      id: [d.tid, d.m, d.k].join('|'),
      bouton: 'Envoyer',
      corps: `${BV.segments(
        'w',
        'Gagnant',
        [
          [d.a1, nom(J, d.a1)],
          [d.b1, nom(J, d.b1)]
        ],
        d.a1
      )}${BV.champ('sc', 'Score (6-4 6-3)', '', { requis: true, max: 40 })}<p class="t-petit t-second">Ton adversaire confirme, puis le tableau avance.</p>`
    });
  };
  BV.envoi('resInterne', (v, f) => {
    const [tid, m, k] = f.dataset.id.split('|');
    return envoyer({ act: 'result', tid, m, kid: kid(k), w: v.w, sc: v.sc }, [
      'Résultat envoyé',
      'Ton adversaire doit le confirmer.'
    ]);
  });
  BV.A.confInterne = d =>
    envoyer({ act: 'confirm', tid: d.tid, m: d.m, kid: kid(d.k) }, ['Résultat confirmé', 'Le tableau avance.']).catch(
      e => BV.dire('Pas confirmé', e.message, 'erreur')
    );
  BV.A.contInterne = d =>
    BV.feuille('Contester le résultat', {
      nom: 'contInterne',
      id: [d.tid, d.m, d.k].join('|'),
      bouton: 'Contester',
      corps: `${BV.champ('why', 'Ce qui ne va pas', '', { long: true, max: 300 })}<p class="t-petit t-second">Le juge-arbitre est prévenu et tranche.</p>`
    });
  BV.envoi('contInterne', (v, f) => {
    const [tid, m, k] = f.dataset.id.split('|');
    return envoyer({ act: 'contest', tid, m, kid: kid(k), why: v.why }, ['Contestation envoyée']);
  });
})();
