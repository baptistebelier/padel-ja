/* Nouvelle /Buvette — buvette/fiches-gens.js : les trois affichages d'un adhérent. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    t = BV.t;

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
        gauche: `<article class="bv-fonce"><div class="bv-fonce__moi">${photo(o, 72)}<span class="ligne__textes"><h2>${esc(M.nom(o.k))}</h2><span class="ligne__detail">${esc(sous(o))}</span></span></div>${BV.etiquettesDe(o.k)}${tuiles(o, ([n, v]) => `<div><span>${n}</span><b>${esc(v)}</b></div>`)}${BV.vitrine(o.k)}${o.moi ? '' : B.actions(B.surFonce(o.suivi ? 'Suivi' : 'Suivre', 'suivre', `data-id="${esc(o.k)}"`, { oui: !o.suivi, picto: o.suivi ? 'cocher' : 'plus', presse: o.suivi }) + contacts(o, true))}</article>${o.moi ? monJeu : ''}${palmares(o)}`,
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
        }${BV.vitrine(o.k)}${palmares(o)}`,
        droite: equipes(o),
        bas: boutons(o, 'principal'),
        ou: 'gauche'
      });
    },
    c: o => {
      const forme = o.res.slice(0, 6).reverse();
      return B.fiche({
        gauche: `<div class="bv-portrait">${photo(o, 96)}<h2 class="bv-grand-titre">${esc(M.nom(o.k))}</h2>${sous(o) ? `<span class="t-petit t-second">${esc(sous(o))}</span>` : ''}${BV.etiquettesDe(o.k)}${BV.vitrine(o.k)}</div>${boutons(o)}${B.tuiles(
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
