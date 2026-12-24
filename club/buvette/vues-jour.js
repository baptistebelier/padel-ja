/* Nouvelle /Buvette — buvette/vues-jour.js : les trois affichages de l'Accueil, de l'Agenda et des Messages. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc;

  /* ================= Accueil ================= */
  const S = { jour: '', mois: '', choisi: '' };
  /* mon prochain cours, ou celui de mon enfant */
  const prochain = () => M.prochaines()[0];
  /* une ligne qui attend ma réponse : elle mène à la réponse */
  const attente = x =>
    BV.ligne({
      href: x.href,
      avant: BV.pastilleJour(x.d),
      titre: x.titre,
      detail: x.detail,
      fin: B.puce(x.type === 'convocation' ? 'Dispo ?' : 'Tu viens ?', 'repondre'),
      chevron: false
    });
  const aRepondre = sauf => M.attentes().filter(x => !(x.seance && sauf && x.seance.id === sauf.id && x.k === sauf.k));
  const bientot = (jours, max) => {
    const vus = new Set(M.attentes().map(x => x.href));
    return M.agenda(BV.auj(), BV.plus(BV.auj(), jours), false)
      .filter(x => x.type !== 'cours' && !vus.has(x.href))
      .slice(0, max);
  };
  const debut = () => BV.estCeToi() + BV.autresClubs();
  const rienDuTout = () =>
    `<div class="carte pile"><p class="t-corps">Rien ne t’attend pour l’instant.</p><a class="bouton bouton--surface" href="#/parties"><span class="bouton__nom">Trouver une partie</span></a></div>`;

  const ligneMur = p =>
    BV.ligne({
      href: BV.lienPub(p),
      avant: BV.visage(M.auteur(p)),
      titre: M.titre(p) || BV.net(p.body).slice(0, 80) || M.sorte(p)[1],
      detail: `${M.sorte(p)[1]} · ${BV.depuis(p.at).toLowerCase()}`,
      chevron: false,
      fin: (p.likers || []).length
        ? `<span class="tri-fin tri-fin--texte">${P('coeur', 'picto--petit')} ${p.likers.length}</span>`
        : ''
    });
  V.accueil = {
    a: () => {
      const x = prochain(),
        l = aRepondre(x),
        f = M.formulairesOuverts(),
        b = bientot(30, BV.grand() ? 4 : 2);
      return (
        B.page(
          `${debut()}${x ? BV.carteSeance(x) : ''}${B.bloc('À toi de répondre', l.map(attente).concat(f.map(B.ligneForm)), { detail: String(l.length + f.length) })}${B.bloc('Bientôt', b.map(BV.ligneAgenda))}${!x && !l.length && !f.length && !b.length ? rienDuTout() : ''}`,
          BV.murEnFil('Au club'),
          'bv-aff--mur'
        ) + BV.flottant()
      );
    },
    b: () => {
      const x = prochain(),
        eq = M.convocations()[0],
        f = M.formulairesOuverts()[0],
        ouvertes = M.parties().filter(p => M.reste(p)).length,
        v = eq && (eq.r.conv || {})[eq.k],
        // la semaine passée sur le mur
        neuves = M.mur().filter(p => Date.now() - (p.at || 0) < 7 * 864e5).length,
        t = [
          x
            ? B.tuile({
                href: '#/seance/' + encodeURIComponent(x.id + '|' + x.k),
                fonce: true,
                sur: x.k === D.moi ? 'Ton cours' : 'Le cours de ' + BV.prenom(M.nom(x.k)),
                valeur: B.jourHeure(x.d, x.h),
                detail: [BV.net(x.g.name), x.lieu].filter(Boolean).join(', ')
              })
            : B.tuile({
                href: '#/cours',
                fonce: true,
                picto: 'cours',
                nom: 'Mes cours',
                detail: 'Réserver une séance'
              }),
          eq
            ? B.tuile({
                href: '#/rencontre/' + eq.r.id,
                sur: v === 'ok' ? 'Tu es dispo' : v === 'no' ? 'Tu n’es pas dispo' : 'Dispo ?',
                valeur: B.jour(eq.r.d),
                detail: 'Contre ' + BV.net(eq.r.opp)
              })
            : B.tuile({ href: '#/agenda', picto: 'agenda', nom: 'Agenda', detail: 'Ce qui arrive au club' }),
          f
            ? B.tuile({ href: '#/formulaire/' + f.id, picto: 'crayon', nom: 'À remplir', detail: BV.net(f.title) })
            : B.tuile({
                href: '#/parties',
                picto: 'jouer',
                nom: ouvertes ? BV.pluriel(ouvertes, 'partie ouverte', 'parties ouvertes') : 'Parties',
                detail: 'Jouer cette semaine'
              })
        ],
        l = M.mur();
      return (
        B.page(
          `${debut()}${B.tuiles(t, ' bv-tuiles--une')}`,
          B.bloc('Le mur', l.slice(0, BV.montrees()).map(ligneMur), {
            detail: neuves ? `${BV.pluriel(neuves, 'nouveauté')} cette semaine` : ''
          }) + (l.length ? BV.murSuite() : BV.murVide())
        ) + BV.flottant()
      );
    },
    c: () => {
      const a = BV.auj(),
        l = B.semaine(a),
        ag = M.agenda(a, l[6], false),
        jours = S.jour && l.includes(S.jour) ? [S.jour] : l.filter(d => ag.some(x => x.d === d));
      return (
        B.page(
          `${debut()}${B.jours({ l, choisi: jours.length === 1 && S.jour ? S.jour : '', points: new Set(ag.map(x => x.d)), a: 'jourAccueil' })}${
            jours
              .map(d => {
                const x = ag.filter(y => y.d === d);
                return x.length
                  ? B.bloc(BV.quand(d), x.map(ligneHeure))
                  : B.groupe(BV.quand(d), `<p class="bv-libre">Rien de prévu ce jour-là.</p>`);
              })
              .join('') || `<p class="bv-libre">Rien de prévu dans les sept prochains jours.</p>`
          }`,
          B.bloc('En bref au club', M.mur().slice(0, BV.montrees()).map(ligneMur)) +
            (M.mur().length ? BV.murSuite() : BV.murVide())
        ) + BV.flottant()
      );
    }
  };
  BV.A.jourAccueil = d => {
    S.jour = S.jour === d.d ? '' : d.d;
    BV.redessiner();
  };

  /* ================= Agenda ================= */
  const PORTEES = [
      ['', 'Pour moi'],
      ['moi', 'Mes rendez-vous'],
      ['club', 'Tout le club']
    ],
    SORTES = [
      ['tout', 'Tout'],
      ['cours', 'Cours'],
      ['partie', 'Parties'],
      ['tournoi', 'Tournois'],
      ['event', 'Événements']
    ];
  const post = x => {
    const [, vue, id] = String(x.href || '').split('/');
    return ['evenement', 'tournoi', 'publication'].includes(vue) ? D.get('post', id) : null;
  };
  /* encore de la place pour moi ? */
  const ouvert = x => {
    const p = !x.moi && !x.seance && post(x);
    if (!p || x.d < BV.auj()) return false;
    if (p.kind === 'play') return M.reste(p) > 0;
    if (p.kind === 'event' && !p.trn) return p.reg !== 'ext' && !M.complet(p);
    return BV.tournoiOuvert(p);
  };
  const convoque = x =>
    /^#\/rencontre\//.test(x.href || '') && M.attentes().some(y => y.type === 'convocation' && y.href === x.href);
  const etat = x => {
    if (x.annule) return B.puce('Annulé', 'annule');
    if (x.moi === 'no') return B.puce('Absent');
    if (x.moi) return B.puce('Tu viens', 'oui');
    if (convoque(x)) return B.puce('Dispo ?', 'repondre');
    // un cours chaque semaine : seule la prochaine séance demande une réponse
    if (x.seance) return M.attentes().some(y => y.href === x.href) ? B.puce('Tu viens ?', 'repondre') : '';
    const p = ouvert(x) && post(x);
    return !p ? '' : B.puce(p.kind === 'play' ? BV.pluriel(M.reste(p), 'place') : 'Ouvert');
  };
  const qui = x => (x.qui && x.qui !== D.moi ? BV.prenom(M.nom(x.qui)) : '');
  const ligneHeure = x =>
    BV.ligne({
      href: x.href,
      avant: `<span class="tri-heure"><b>${esc(B.heure(x.h) || '·')}</b></span>`,
      titre: x.titre,
      detail: [qui(x), x.detail].filter(Boolean).join(' · '),
      fin: etat(x),
      chevron: false
    });
  const ligneDate = x =>
    BV.ligne({
      href: x.href,
      avant: BV.pastilleJour(x.d),
      titre: x.titre,
      detail: [BV.maj(BV.JOURS[BV.date(x.d).getDay()]) + (x.h ? ', ' + B.heure(x.h) : ''), qui(x), x.detail]
        .filter(Boolean)
        .join(' · '),
      fin: etat(x),
      chevron: false
    });
  const lire = (du, au) => {
    const f = BV.F.agenda || 'tout',
      po = BV.F.portee || '';
    return M.agenda(du, au, po !== 'moi').filter(
      x =>
        (f === 'tout' || x.type === f) &&
        // « Pour moi » : ce qui me concerne, et ce qui est encore ouvert
        (po !== '' || x.seance || x.moi || convoque(x) || monEquipe(x) || ouvert(x))
    );
  };
  const monEquipe = x => {
    const r = /^#\/rencontre\//.test(x.href || '') && D.get('rec', x.href.split('/')[2]);
    return !!r && M.dansEquipe(D.get('group', r.tid) || {});
  };
  const filtres = () => BV.filtreActif('portee', PORTEES) + BV.filtreActif('agenda', SORTES);
  const vide = () =>
    BV.etat(
      'agenda',
      'Rien de prévu',
      'Trouve une partie ou un événement du club.',
      `<a class="bouton bouton--surface" href="#/parties">Voir les parties</a>`
    );
  BV.affichagePlus.agenda = () =>
    BV.filtreVolet('portee', 'Quels rendez-vous', PORTEES) +
    BV.filtreVolet('agenda', 'Quelle sorte', SORTES) +
    `<div class="bv-volet">${BV.bouton('Ajouter à mon agenda', 'icsTout', { picto: 'agenda', plein: true })}${M.equipe() ? BV.bouton('Mettre en avant', 'mettreEnAvant', { picto: 'haut', plein: true }) : ''}</div>`;
  /* un tournoi de deux jours ne prend qu'une ligne */
  const unique = l => {
    const vus = new Set();
    return l.filter(x => x.seance || !x.href || (!vus.has(x.href) && vus.add(x.href)));
  };
  V.agenda = {
    a: () => {
      const a = BV.auj(),
        l = unique(lire(a, BV.plus(a, 60))),
        g = new Map();
      l.forEach(x => {
        const m = BV.date(x.d),
          k =
            x.d <= BV.plus(a, 7)
              ? 'Bientôt'
              : (m.getMonth() === BV.date(a).getMonth() ? 'Plus tard en ' : 'En ') + BV.MOIS[m.getMonth()];
        g.set(k, (g.get(k) || []).concat(x));
      });
      const blocs = [...g].map(([k, x]) => B.bloc(k, x.map(ligneDate)));
      return (
        filtres() +
        (BV.grand() ? BV.semaineAgenda(lire) : '') +
        (l.length ? B.page(blocs[0], blocs.slice(1).join('')) : vide())
      );
    },
    b: () => {
      const a = BV.auj(),
        mois = S.mois || a.slice(0, 7),
        un = mois + '-01',
        d0 = BV.lundi(un),
        fin = BV.plus(d0, 41),
        l = lire(d0, fin),
        ici = S.choisi && S.choisi.slice(0, 7) === mois ? S.choisi : mois === a.slice(0, 7) ? a : un,
        n = BV.date(un).getMonth(),
        jours = Array.from({ length: 42 }, (x, i) => BV.plus(d0, i)).filter(
          (d, i) => i < 35 || d.slice(0, 7) === mois || BV.plus(d0, 35).slice(0, 7) === mois
        ),
        jour = l.filter(x => x.d === ici),
        suite = unique(lire(BV.plus(ici < a ? a : ici, 1), BV.plus(ici < a ? a : ici, 45))).slice(0, 6);
      return (
        filtres() +
        B.page(
          `<div class="bv-mois"><div class="bv-semaine-nav"><button class="bouton-picto bouton-picto--plat" type="button" data-a="moisAgenda" data-v="-1" aria-label="Mois d’avant">${P('gauche')}</button><h2 class="bv-section">${BV.MOIS[n]} ${mois.slice(0, 4)}</h2><button class="bouton-picto bouton-picto--plat" type="button" data-a="moisAgenda" data-v="1" aria-label="Mois d’après">${P('droite')}</button></div><div class="bv-mois__jours">${[1, 2, 3, 4, 5, 6, 0].map(j => `<span aria-hidden="true">${BV.JOURS[j][0].toUpperCase()}</span>`).join('')}${jours
            .map(d => {
              const x = l.filter(y => y.d === d),
                moi = x.some(y => (y.seance || y.moi) && y.moi !== 'no' && !y.annule);
              return `<button type="button" data-a="jourAgenda" data-d="${d}" aria-pressed="${d === ici}"${d === a ? ' aria-current="date"' : ''}${d.slice(0, 7) === mois ? '' : ' data-hors'}${moi ? ' data-moi' : x.length ? ' data-point' : ''} aria-label="${esc(BV.jourLong(d))}${x.length ? `, ${BV.pluriel(x.length, 'rendez-vous', 'rendez-vous')}` : ''}">${BV.date(d).getDate()}</button>`;
            })
            .join('')}</div></div>`,
          (B.bloc(BV.quand(ici), jour.map(ligneHeure)) ||
            B.groupe(BV.quand(ici), `<p class="bv-libre">Rien de prévu ce jour-là.</p>`)) +
            B.bloc('Ensuite', suite.map(ligneDate))
        )
      );
    },
    c: () => {
      const a = BV.auj(),
        rep = M.attentes(),
        vus = new Set(rep.map(x => x.href)),
        l = unique(lire(a, BV.plus(a, 60))).filter(x => !vus.has(x.href)),
        // sans réponse demandée, ce qui me concerne : j'y suis attendu
        oui = l.filter(x => !x.annule && x.moi !== 'no' && (x.moi || x.seance || monEquipe(x))),
        place = l.filter(ouvert),
        reste = l.filter(x => !oui.includes(x) && !place.includes(x));
      return (
        filtres() +
        (rep.length || l.length
          ? B.page(
              B.bloc('Réponds', rep.map(ligneReponse), { detail: String(rep.length) }) +
                B.bloc('Tu y vas', oui.slice(0, 12).map(ligneDate)),
              B.bloc('Encore de la place', place.slice(0, 12).map(ligneDate)) +
                B.bloc('Aussi', reste.slice(0, 12).map(ligneDate))
            )
          : vide())
      );
    }
  };
  /* une demande et ses deux réponses */
  const ligneReponse = x =>
    `<div class="ligne">${BV.pastilleJour(x.d)}<a class="ligne__textes" href="${esc(x.href)}"><span class="ligne__titre">${esc(x.titre)}</span><span class="ligne__detail">${esc(x.detail)}</span></a>${B.ouiNon(x.type, x.donnees, '', x.mots[0], x.mots[1])}</div>`;
  BV.A.jourAgenda = d => {
    S.choisi = d.d;
    S.mois = d.d.slice(0, 7);
    BV.redessiner();
  };
  BV.A.moisAgenda = d => {
    const x = BV.date((S.mois || BV.auj().slice(0, 7)) + '-01');
    x.setMonth(x.getMonth() + +d.v);
    S.mois = BV.iso(x).slice(0, 7);
    BV.redessiner();
  };

  /* ================= Messages ================= */
  const lien = c => '#/conversation/' + encodeURIComponent(c.cid);
  const pastille = c =>
    c.neufs
      ? `<span class="nombre"${c.muet ? ' data-muet' : ''}>${Math.min(c.neufs, 99)}</span>`
      : c.muet
        ? P('interdit')
        : '';
  const ligneConv = (c, choisi) =>
    BV.ligne({
      href: lien(c),
      avant: BV.visageConv(c),
      titre: c.nom,
      detail: c.txt,
      choisi: c.cid === choisi && BV.grand(),
      chevron: false,
      attr: c.neufs ? ' data-neuf' : '',
      fin: `<span class="bv-ligne-fin"><span class="t-petit t-second">${esc(c.der ? BV.moment(c.at) : '')}</span>${pastille(c)}</span>`
    });
  /* le prochain rendez-vous qui va avec une discussion : son cours ou sa rencontre */
  const rendezVous = (BV.rendezVous = c => {
    const id = c.cid.slice(2),
      a = BV.auj(),
      cours = x =>
        x && {
          d: x.d,
          h: x.h,
          nom: 'cours',
          titre: BV.net(x.g.name) || 'Cours',
          href: '#/seance/' + encodeURIComponent(x.id + '|' + x.k),
          a: x.g.coach === D.moi && x.k === D.moi ? '' : 'presence',
          donnees: `data-id="${esc(x.id)}" data-k="${esc(x.k)}"`,
          reponse: M.reponse(x.g, x.d, x.k)
        };
    if (c.cid[0] === 's') return cours(M.prochaines(id).find(y => !c.qui || y.coach === c.qui));
    const r = M.rencontres().find(y => y.tid === id && y.d >= a && y.st !== 'done');
    if (r) {
      const m = M.convocations().find(x => x.r.id === r.id);
      return {
        d: r.d,
        h: r.h,
        nom: 'rencontre',
        titre: 'Contre ' + BV.net(r.opp),
        href: '#/rencontre/' + r.id,
        a: m ? 'convocation' : '',
        donnees: m && `data-id="${esc(r.id)}" data-k="${esc(m.k)}"`,
        reponse: m && (r.conv || {})[m.k]
      };
    }
    return cours(M.prochaines().find(y => y.g.id === id));
  });
  V.messages = {
    a: (l, choisi) => {
      const neufs = l.filter(c => c.neufs && !c.muet);
      return `<div class="tri repertoire bv-aff__col bv-messages">${B.bloc(
        'À lire',
        neufs.map(c => ligneConv(c, choisi))
      )}${B.bloc(
        neufs.length ? 'Toutes' : 'Mes discussions',
        l.filter(c => !neufs.includes(c)).map(c => ligneConv(c, choisi))
      )}</div>`;
    },
    b: (l, choisi) => {
      const g = l.filter(c => !c.prive);
      return `<div class="tri repertoire bv-aff__col bv-messages">${B.groupe(
        'Mes groupes',
        g.length
          ? `<div class="bv-ronds">${g
              .map(
                c =>
                  `<a href="${esc(lien(c))}"${c.neufs ? ' data-neuf' : ''}${c.cid === choisi && BV.grand() ? ' aria-current="true"' : ''}><span class="bv-rond">${P({ club: 'club', cours: 'cours', equipe: 'groupe' }[c.sorte])}${c.neufs ? pastille(c) : ''}</span><span>${esc(c.nom)}</span></a>`
              )
              .join('')}</div>`
          : ''
      )}${B.bloc(
        'Personnes',
        l.filter(c => c.prive).map(c => ligneConv(c, choisi))
      )}</div>`;
    },
    c: (l, choisi, cherche) => {
      const g = new Map(),
        reste = [];
      l.forEach(c => {
        const x = rendezVous(c);
        if (!x) return reste.push(c);
        const k = x.d + '|' + BV.versChamp(x.h) + '|' + x.nom;
        g.set(k, { x, l: ((g.get(k) || {}).l || []).concat(ligneConv(c, choisi)) });
      });
      // une partie qui arrive : on en parle sous sa publication
      if (!cherche && ['tout', undefined, ''].includes(BV.F.messages))
        M.parties()
          .filter(p => (p.play || {}).d >= BV.auj() && (p.by === D.moi || (p.play.in || []).some(M.estMien)))
          .forEach(p => {
            const der = M.commentaires(p.id).pop();
            g.set(p.play.d + '|' + BV.versChamp(p.play.time) + '|partie' + p.id, {
              x: { d: p.play.d, h: p.play.time, nom: 'partie' },
              l: [
                BV.ligne({
                  href: '#/publication/' + p.id,
                  avant: BV.visage(p.by),
                  titre: [p.by, ...(p.play.in || [])]
                    .map(k => (k === D.moi ? 'toi' : BV.prenom(M.nom(k))))
                    .join(', ')
                    .replace(/^toi/, 'Toi'),
                  detail: der
                    ? `${der.by === D.moi ? 'Toi' : BV.prenom(M.nom(der.by))} : ${BV.net(der.x)}`
                    : 'En parler',
                  chevron: false
                })
              ]
            });
          });
      return `<div class="tri repertoire bv-aff__col bv-messages">${[...g]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, y]) => B.bloc(B.jourHeure(y.x.d, y.x.h), y.l, { detail: BV.maj(y.x.nom) }))
        .join('')}${B.bloc(
        g.size ? 'Le reste' : 'Mes discussions',
        reste.map(c => ligneConv(c, choisi))
      )}</div>`;
    }
  };
})();
