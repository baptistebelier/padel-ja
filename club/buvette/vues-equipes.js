/* Nouvelle /Buvette — buvette/vues-equipes.js : les trois affichages de Mon équipe. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    E = { journee: '', equipe: '' };

  /* ================= Équipes ================= */
  const J = () => BV.jeuEquipe;
  const monEquipe = () => {
    const eq = M.equipes()
        .slice()
        .sort((x, y) => M.dansEquipe(y) - M.dansEquipe(x)),
      g = eq.find(x => x.id === E.equipe) || eq[0];
    return { eq, g };
  };
  const de = g => M.rencontres().filter(r => !r.arch && r.tid === g.id);
  const venir = g => de(g).filter(r => r.d >= BV.auj() && r.st !== 'done');
  const joueurs = g => (g.mem || []).filter(k => D.get('member', k));
  const conv = (r, k) => (r.conv || {})[k];
  const moiConvoque = r => M.convocations().find(x => x.r.id === r.id && x.k === D.moi);
  const role = (r, k) => ((r.lineup || {})[k] === 'R' ? 'remplaçant' : (r.lineup || {})[k] ? 'titulaire' : '');
  const grandeRencontre = r => {
    const c = M.convocations().find(x => x.r.id === r.id),
      v = c && conv(r, c.k),
      d = c && `data-id="${esc(r.id)}" data-k="${esc(c.k)}"`;
    return B.fonce({
      href: '#/rencontre/' + r.id,
      sur: [BV.net(r.comp), B.dans(r.d)].filter(Boolean).join(', '),
      quand: `${BV.jourLong(r.d)}${r.h ? ', ' + B.heure(r.h) : ''}`,
      nom: 'Contre ' + BV.net(r.opp),
      detail:
        c && role(r, c.k)
          ? c.k === D.moi
            ? `Tu es ${role(r, c.k)}`
            : `${BV.prenom(M.nom(c.k))} est ${role(r, c.k)}`
          : '',
      suite: c
        ? `<div class="bv-fonce__actions">${[
            ['ok', 'Dispo'],
            ['no', 'Pas dispo']
          ]
            .map(
              ([x, n]) =>
                `<button class="bv-sur-fonce${v === x || (x === 'ok' && !['ok', 'no'].includes(v)) ? ' bv-sur-fonce--oui' : ''}" type="button" data-a="convocation" ${d} data-v="${v === x ? '' : x}" aria-pressed="${v === x}">${v === x ? P('cocher') : ''}${n}</button>`
            )
            .join('')}</div>`
        : ''
    });
  };
  BV.jeuEquipe.grande = grandeRencontre;
  const PUCES = { ok: ['Dispo', 'oui'], no: ['Pas dispo'], wait: ['En attente'] };
  const ligneJoueur = (k, r) =>
    BV.ligne({
      href: '#/adherent/' + k,
      avant: BV.visage(k),
      titre: k === D.moi ? 'Toi' : M.nom(k),
      detail: [r && BV.maj(role(r, k)), M.niveau(k)].filter(Boolean).join(' · '),
      chevron: false,
      fin: r && PUCES[conv(r, k)] ? B.puce(...PUCES[conv(r, k)]) : ''
    });
  /* changer d'équipe, et leurs pages */
  const autres = (eq, g) =>
    B.bloc(
      eq.length > 1 ? 'Toutes les équipes' : 'L’équipe en détail',
      eq.map(x =>
        BV.ligne({
          href: '#/equipe/' + x.id,
          picto: 'groupe',
          titre: BV.net(x.name) || 'Équipe',
          detail: [BV.net(x.sub) || BV.net(M.champ(x).name), M.dansEquipe(x) ? 'Mon équipe' : '']
            .filter(Boolean)
            .join(' · '),
          fin: x === g && eq.length > 1 ? B.puce('Affichée') : ''
        })
      )
    );
  const choix = (eq, g) =>
    eq.length > 1
      ? `<div class="filtres" role="group" aria-label="Équipe">${eq.map(x => `<button class="filtre" type="button" aria-pressed="${x === g}" data-a="equipeVue" data-v="${esc(x.id)}">${P('cocher')}${esc(BV.net(x.name) || 'Équipe')}</button>`).join('')}</div>`
      : '';
  const resultatsClub = () => {
    const l = M.rencontres()
      .filter(r => !r.arch && (r.st === 'done' || r.d < BV.auj()))
      .reverse();
    return B.bloc('Résultats du club', l.slice(0, 8).map(J().ligne));
  };
  const aucuneEquipe = () =>
    BV.etat('groupe', 'Pas encore d’équipe', 'Les championnats se créent dans /Pista, page Équipes.');
  const sansDate = () => '<p class="bv-libre">Pas de rencontre prévue pour l’instant.</p>';
  const cadre = f => () => {
    const { eq, g } = monEquipe();
    return g ? `<div class="bv-aff__col">${choix(eq, g)}${f(g, eq)}</div>` : resultatsClub() || aucuneEquipe();
  };
  V.equipes = {
    a: cadre((g, eq) => {
      const r = venir(g)[0],
        l = joueurs(g),
        ok = r ? l.filter(k => conv(r, k) === 'ok').length : 0;
      return B.page(
        `${r ? grandeRencontre(r) : sansDate()}${B.bloc(
          'L’équipe',
          l
            .slice()
            .sort((x, y) => (r ? (conv(r, y) === 'ok') - (conv(r, x) === 'ok') : 0))
            .map(k => ligneJoueur(k, r)),
          { detail: r ? `${BV.pluriel(ok, 'dispo')} sur ${l.length}` : BV.pluriel(l.length, 'joueur') }
        )}`,
        `${B.bloc(
          'La saison',
          de(g)
            .filter(x => x !== r)
            .map(J().ligne)
        )}${autres(eq, g)}${eq.length > 1 ? resultatsClub() : ''}`
      );
    }),
    b: cadre((g, eq) => {
      const l = de(g),
        r = l.find(x => x.id === E.journee) || venir(g)[0] || l[l.length - 1],
        i = l.indexOf(r),
        s = l[i + 1];
      if (!r) return B.page(sansDate(), autres(eq, g));
      const e = J().resultat(r),
        ms = r.ms || [];
      return B.page(
        `<div class="bv-journees" role="group" aria-label="Journées">${l
          .map((x, n) => {
            const y = J().resultat(x);
            return `<button class="bv-tuile" type="button"${x === r ? ' data-fonce' : ''} data-a="journeeVue" data-v="${esc(x.id)}" aria-pressed="${x === r}"><span>J${n + 1}</span><b class="bv-tuile__nom">${esc(y ? y[1] : B.jour(x.d))}</b></button>`;
          })
          .join('')}</div>${
          e
            ? B.fonce({
                href: '#/rencontre/' + r.id,
                sur: BV.jourLong(r.d),
                quand: J().score(r),
                nom: 'Contre ' + BV.net(r.opp),
                detail: e[1]
              })
            : grandeRencontre(r)
        }`,
        `${B.bloc(
          'Les matchs',
          ms.map(m =>
            BV.ligne({
              titre: BV.net(m.an) || 'À composer',
              detail: BV.net(m.l),
              fin: `<span class="tri-fin"><b>${esc(
                (m.sets || [])
                  .filter(x => x && x[0] != null)
                  .map(x => x.join('-'))
                  .join(' ')
              )}</b></span>`
            })
          )
        )}${
          ms.length
            ? ''
            : B.bloc(
                'Les joueurs',
                Object.keys(r.lineup || {})
                  .filter(k => D.get('member', k))
                  .map(k => ligneJoueur(k, r))
              )
        }${s ? B.bloc('Journée suivante', [J().ligne(s)]) : ''}${autres(eq, g)}`
      );
    }),
    c: cadre((g, eq) => {
      const deuxDates = venir(g).slice(0, 2),
        fait = de(g)
          .filter(r => J().score(r))
          .pop(),
        attend = deuxDates.filter(r => moiConvoque(r) && !['ok', 'no'].includes(conv(r, D.moi))),
        signe = { ok: P('cocher'), no: 'non' };
      return B.page(
        `${
          deuxDates.length
            ? B.groupe(
                'Qui est là ?',
                `<table class="bv-qui"><thead><tr><th scope="col">Joueur</th>${deuxDates.map(r => `<th scope="col">${esc(BV.jourCourt(r.d))}</th>`).join('')}</tr></thead><tbody>${joueurs(
                  g
                )
                  .map(
                    k =>
                      `<tr><th scope="row">${esc(k === D.moi ? 'Toi' : BV.nomCourt(M.nom(k)))}</th>${deuxDates
                        .map(r => {
                          const v = conv(r, k),
                            vu = (r.lineup || {})[k] || v;
                          return `<td>${vu ? `<i data-v="${v || 'wait'}" role="img" aria-label="${v === 'ok' ? 'Dispo' : v === 'no' ? 'Pas dispo' : 'Pas encore de réponse'}">${signe[v] || '?'}</i>` : '<span class="t-petit t-second" aria-label="Pas convoqué">–</span>'}</td>`;
                        })
                        .join('')}</tr>`
                  )
                  .join('')}</tbody></table>`
              )
            : sansDate()
        }${
          attend.length
            ? `<div class="bv-boutons">${attend.length > 1 ? BV.bouton('Dispo les deux', 'dispoTout', { genre: 'principal', attr: ` data-l="${esc(attend.map(r => r.id).join('|'))}"` }) : BV.bouton('Je suis dispo', 'convocation', { genre: 'principal', id: attend[0].id, attr: ` data-k="${esc(D.moi)}" data-v="ok"` })}<a class="bouton bouton--surface" href="#/rencontre/${esc(attend[0].id)}"><span class="bouton__nom">Choisir</span></a></div>`
            : ''
        }`,
        `${B.bloc('Les rencontres', venir(g).map(J().ligne))}${fait ? B.bloc('Dernier résultat', [J().ligne(fait)]) : ''}${autres(eq, g)}`
      );
    })
  };
  BV.A.dispoTout = d => {
    d.l.split('|').forEach(id => M.ecrireConv(id, D.moi, 'ok'));
    BV.dire('Réponses envoyées', 'Le capitaine est prévenu.');
  };
  BV.A.equipeVue = d => {
    E.equipe = d.v;
    E.journee = '';
    BV.redessiner();
  };
  BV.A.journeeVue = d => {
    E.journee = d.v;
    BV.redessiner();
  };
  /* la discussion de l'équipe affichée, pour le bouton de l'en-tête */
  BV.discussionEquipe = () => {
    const { g } = monEquipe(),
      c = g && D.get('chan', g.id);
    return c && M.canalOuvert(c) ? '#/conversation/' + encodeURIComponent('c:' + g.id) : '';
  };
})();
