/* Nouvelle /Buvette — buvette/fiches-gens.js : les trois affichages d'une discussion et d'un adhérent. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    t = BV.t;

  /* ================= Discussion =================
     o : { cid, l, neufs(m) : le repère des nouveaux messages, lire(m, avant) : ce que contient un message,
           anciens, bas : la zone d'écriture, rdv, photos, gens } ===== */
  const plus = m =>
    `<button class="bouton-picto bouton-picto--plat bv-message__plus" type="button" data-a="optionsMsg" data-id="${esc(m.id)}" aria-label="Options du message">${P('plusdoptions')}</button>`;
  const qui = (x, m) =>
    `<a class="bv-message__qui" href="#/adherent/${esc(m.by)}">${BV.visage(m.by, 32)}<span class="t-petit-fort">${esc(M.nom(m.by))}</span><span class="t-petit t-second">${esc(x.heure)}</span></a>`;
  const bulle = o => (m, avant) => {
    const x = o.lire(m, avant);
    return `<div class="bv-message${x.mien ? ' bv-message--moi' : ''}${x.suite ? ' bv-message--suite' : ''}" data-m="${esc(m.id)}"${x.options ? ' data-options' : ''}>${x.mien || x.suite ? '' : qui(x, m)}<div class="bv-bulle${x.mien ? ' bv-bulle--moi' : ''}">${x.corps}</div>${x.reactions}${x.mien || x.options ? `<span class="bv-message__pied">${x.mien ? `<span class="t-petit t-second">${esc([x.heure, x.statut].filter(Boolean).join(' · '))}</span>` : ''}${x.options ? plus(m) : ''}</span>` : ''}</div>`;
  };
  const ligne = o => (m, avant) => {
    const x = o.lire(m, avant);
    return `<div class="bv-mot${x.suite ? ' bv-mot--suite' : ''}" data-m="${esc(m.id)}"${x.options ? ' data-options' : ''}>${x.suite ? '<span></span>' : `<a href="#/adherent/${esc(m.by)}" aria-label="${esc(M.nom(m.by))}">${BV.visage(m.by)}</a>`}<div>${x.suite ? '' : `<span class="bv-mot__qui"><b>${esc(m.by === D.moi ? 'Toi' : M.nom(m.by))}</b><span>${esc(x.heure)}</span></span>`}${x.corps}${x.reactions}${x.statut ? `<span class="t-petit t-second">${esc(x.statut)}</span>` : ''}</div>${x.options ? plus(m) : ''}</div>`;
  };
  /* les messages rangés par jour ; boite : chaque jour dans sa carte */
  const fil = (o, dessin, boite) => {
    const jours = [];
    o.l.forEach((m, i) => {
      const j = BV.iso(new Date(m.at || 0)),
        dernier = jours[jours.length - 1],
        meme = dernier && dernier.j === j;
      (meme ? dernier : jours[jours.push({ j, l: [] }) - 1]).l.push({
        neuf: o.neufs(m) ? '<p class="discussion__neufs">Nouveaux messages</p>' : '',
        html: dessin(m, meme ? o.l[i - 1] : null)
      });
    });
    const jour = d => `<p class="bv-jour-fil">${esc(BV.quand(d.j))}</p>`;
    return `<div class="discussion__fil"><div class="bv-echanges">${o.anciens}${
      jours
        .map(d =>
          boite
            ? // le repère coupe la carte du jour en deux
              jour(d) +
              d.l
                .reduce((c, x) => (x.neuf || !c.length ? c.concat([[x]]) : (c[c.length - 1].push(x), c)), [])
                .map(c => `${c[0].neuf}<div class="bv-mots">${c.map(x => x.html).join('')}</div>`)
                .join('')
            : jour(d) + d.l.map(x => x.neuf + x.html).join('')
        )
        .join('') || BV.etat('message', 'Pas encore de message', 'Écris le premier.')
    }</div></div>`;
  };
  const cadre = (o, haut, milieu) => `<div class="discussion" data-fil="${esc(o.cid)}">${haut}${milieu}${o.bas}</div>`;
  const rendezVous = o => {
    const r = o.rdv;
    if (!r) return '';
    const v = r.reponse;
    return `<article class="bv-fonce bv-epingle"><a class="bv-resume__textes" href="${esc(r.href)}"><b>${esc(B.jourHeure(r.d, r.h))}</b><span>${esc(r.titre)}</span></a>${r.a ? (['ok', 'no'].includes(v) ? `<span class="bv-epingle__dit">${P(v === 'ok' ? 'cocher' : 'fermer')}${v === 'ok' ? 'Tu viens' : 'Absent'}</span>` : B.surFonce('Je viens', r.a, `${r.donnees} data-v="ok"`, { oui: true })) : ''}</article>`;
  };
  const ONGLETS = [
    ['messages', 'Messages'],
    ['photos', 'Photos'],
    ['membres', 'Membres']
  ];
  V.conversation = {
    a: o => cadre(o, rendezVous(o), fil(o, bulle(o))),
    b: o => cadre(o, '', fil(o, ligne(o), true)),
    c: o => {
      const l = ONGLETS.filter(x => x[0] !== 'membres' || o.gens.length),
        v = l.some(x => x[0] === BV.F.conversation) ? BV.F.conversation : 'messages',
        haut = `<div class="bv-haut-fil">${BV.onglets('conversation', l, v)}</div>`;
      if (v === 'messages') return cadre(o, haut, fil(o, bulle(o)));
      return `<div class="tri repertoire bv-aff__col">${haut}${
        v === 'photos'
          ? o.photos.length
            ? `<div class="bv-galerie bv-galerie--grande">${o.photos.map(x => `<button type="button" data-a="voirPhoto" data-src="${esc(x.src)}" aria-label="Photo de ${esc(M.nom(x.by))}"><img src="${esc(x.src)}" alt="" loading="lazy"></button>`).join('')}</div>`
            : BV.etat('photo', 'Pas encore de photo', 'Les photos envoyées ici se retrouvent dans cet onglet.')
          : B.gens(o.gens, k => ({ detail: o.role(k) || M.niveau(k) }))
      }</div>`;
    }
  };
  /* toucher un message ouvre ses options ; un lien, une photo ou un bouton gardent leur geste */
  document.addEventListener('click', ev => {
    const z = ev.target.closest('[data-options] .bv-bulle, .bv-mot[data-options]');
    if (!z || ev.target.closest('a, button, video, audio') || String(getSelection())) return;
    BV.A.optionsMsg({ id: z.closest('[data-m]').dataset.m });
  });

  /* ================= Adhérent ================= o : { k, m, moi, role, equipes, voit, res, pres, suivi } ============ */
  const photo = (o, taille) => BV.visage(o.k, taille);
  const contacts = (o, fonce) =>
    o.contacts
      .map(([u, picto, nom]) =>
        fonce
          ? `<a class="bv-sur-fonce" href="${esc(u)}">${P(picto)}${esc(nom)}</a>`
          : `<a class="bouton bouton--surface" href="${esc(u)}">${P(picto)}<span class="bouton__nom">${esc(nom)}</span></a>`
      )
      .join('');
  const suivre = (o, genre) =>
    BV.bouton(o.suivi ? 'Suivi' : 'Suivre', 'suivre', {
      id: o.k,
      genre: o.suivi ? 'surface' : genre,
      picto: o.suivi ? 'cocher' : 'plus'
    });
  const monJeu = `<a class="bouton bouton--surface bouton--plein" href="#/reglage/jeu">${P('crayon')}<span class="bouton__nom">Modifier mon jeu</span></a>`;
  const boutons = (o, genre = 'surface') =>
    o.moi ? monJeu : `<div class="bv-cote">${suivre(o, genre)}${contacts(o)}</div>`;
  const chiffres = o => [
    ['Padel', o.m.pl ? String(o.m.pl) : '–'],
    ['Tennis', o.m.r && o.m.r !== 'NC' ? BV.net(o.m.r) : 'NC'],
    ['Points', BV.nombre(M.points(o.k))]
  ];
  const jourRes = r => (/^\d{4}-\d\d-\d\d/.test(r.d || '') ? BV.jourCourt(r.d.slice(0, 10)) : BV.net(r.d || r.date));
  const palmares = o => {
    if (!o.voit) return '';
    const g = o.res.filter(r => r.w).length;
    return (
      B.bloc(
        'Palmarès',
        o.res.slice(0, 20).map(r =>
          BV.ligne({
            avant: `<span class="bv-gagne"${r.w ? ' data-oui' : ''} role="img" aria-label="${r.w ? 'Gagné' : 'Perdu'}">${r.w ? 'G' : 'P'}</span>`,
            titre: BV.net(r.opp) || 'Match',
            detail: [jourRes(r), BV.net(r.ctx)].filter(Boolean).join(' · '),
            fin: `<span class="tri-fin"><b>${t(r.sc)}</b>${r.perf ? '<span>Perf</span>' : ''}</span>`
          })
        ),
        { detail: o.res.length ? `${BV.pluriel(g, 'gagné')} sur ${o.res.length}` : '' }
      ) +
        B.bloc(
          'Tournois',
          o.pres.slice(0, 20).map(p =>
            BV.ligne({
              picto: 'trophee',
              titre: BV.net(p.t || p.name) || 'Tournoi',
              detail: jourRes(p),
              fin: `<span class="tri-fin"><b>${t(p.place)}</b></span>`
            })
          )
        ) || (o.moi ? '<p class="bv-libre">Ajoute ton premier match dans Mon jeu.</p>' : '')
    );
  };
  const equipes = o =>
    B.bloc(
      'Équipes',
      o.equipes.map(g =>
        BV.ligne({
          href: '#/equipe/' + g.id,
          picto: 'groupe',
          titre: BV.net(g.name) || 'Équipe',
          detail: BV.net(M.champ(g).name)
        })
      )
    );
  const sous = o => [o.role, ...o.equipes.slice(0, 2).map(g => BV.net(g.name))].filter(Boolean).join(' · ');
  const tuiles = (o, f) => `<div class="bv-fonce__chiffres">${chiffres(o).map(f).join('')}</div>`;
  V.adherent = {
    a: o =>
      B.fiche({
        gauche: `<article class="bv-fonce"><div class="bv-fonce__moi">${photo(o, 72)}<span class="ligne__textes"><h2>${esc(M.nom(o.k))}</h2><span class="ligne__detail">${esc(sous(o))}</span></span></div>${BV.etiquettesDe(o.k)}${tuiles(o, ([n, v]) => `<div><span>${n}</span><b>${esc(v)}</b></div>`)}${o.moi ? '' : B.actions(B.surFonce(o.suivi ? 'Suivi' : 'Suivre', 'suivre', `data-id="${esc(o.k)}"`, { oui: !o.suivi, picto: o.suivi ? 'cocher' : 'plus', presse: o.suivi }) + contacts(o, true))}</article>${o.moi ? monJeu : ''}${palmares(o)}`,
        droite: equipes(o)
      }),
    b: o => {
      const toi = { k: D.moi, m: M.fiche(D.moi) },
        R = window.REGLES.RANKS,
        valeur = [x => +x.m.pl || 0, x => R.indexOf(x.m.r || 'NC'), x => M.points(x.k)],
        lui = chiffres(o),
        a = chiffres(toi);
      return B.fiche({
        gauche: `${
          o.moi || !M.fiche(D.moi).n
            ? `<div class="carte bv-identite">${photo(o, 72)}<div class="ligne__textes"><h2 class="t-section">${esc(M.nom(o.k))}</h2><span class="ligne__detail">${esc(sous(o))}</span>${BV.etiquettesDe(o.k)}</div></div>${B.tuiles(
                lui.map(([n, v]) => B.tuile({ sur: n, valeur: v })),
                ' bv-tuiles--trois bv-tuiles--egales'
              )}`
            : `<div class="carte bv-duel"><div class="bv-duel__tete"><span>${BV.visage(D.moi, 72)}<b>Toi</b></span><span>${photo(o, 72)}<b>${esc(M.nom(o.k))}</b></span></div>${lui
                .map(([n, v], i) => {
                  const x = valeur[i](toi),
                    y = valeur[i](o);
                  return `<div class="bv-duel__rang"><b${x > y ? ' data-haut' : ''}>${esc(a[i][1])}</b><span>${n}</span><b${y > x ? ' data-haut' : ''}>${esc(v)}</b></div>`;
                })
                .join(
                  ''
                )}</div>${sous(o) ? `<p class="t-petit t-second">${esc(sous(o))}</p>` : ''}${BV.etiquettesDe(o.k)}`
        }${palmares(o)}`,
        droite: equipes(o),
        bas: boutons(o, 'principal'),
        ou: 'gauche'
      });
    },
    c: o => {
      const forme = o.res.slice(0, 6).reverse();
      return B.fiche({
        gauche: `<div class="bv-portrait">${photo(o, 96)}<h2 class="bv-grand-titre">${esc(M.nom(o.k))}</h2>${sous(o) ? `<span class="t-petit t-second">${esc(sous(o))}</span>` : ''}${BV.etiquettesDe(o.k)}</div>${boutons(o)}${B.tuiles(
          chiffres(o).map(([n, v], i) => B.tuile({ sur: n, valeur: v, fonce: !i })),
          ' bv-tuiles--trois bv-tuiles--egales'
        )}${
          o.voit && forme.length
            ? B.groupe(
                o.moi ? 'Ta forme' : 'Sa forme',
                `<div class="bv-forme">${forme.map(r => `<span class="bv-gagne"${r.w ? ' data-oui' : ''} role="img" aria-label="${r.w ? 'Gagné' : 'Perdu'}">${r.w ? 'G' : 'P'}</span>`).join('')}</div>`,
                `<span>${BV.pluriel(forme.length, 'dernier match', 'derniers matchs')}</span>`
              )
            : ''
        }`,
        droite: `${palmares(o)}${equipes(o)}`
      });
    }
  };
})();
