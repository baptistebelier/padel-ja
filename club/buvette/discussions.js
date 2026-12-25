/* Nouvelle /Buvette — buvette/discussions.js : la liste des discussions et une discussion ouverte (Figma 156:2223),
   chacune en trois affichages. Ce que contient un message vient de messages.js ; ici, on le dessine. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc;

  /* où en est mon message : une coche partie, deux coches lues ; le mot reste pour les lecteurs d'écran */
  const coches = (BV.coches = statut =>
    !statut
      ? ''
      : `<span class="bv-coches"${statut === 'Lu' ? ' data-lu' : ''}>${P(/^(Envoi|Partira)/.test(statut) ? 'horloge' : 'cocher')}${statut === 'Lu' ? P('cocher') : ''}<span class="lecteur">${esc(statut)}</span></span>`);

  /* ================= La liste ================= */
  const lien = c => '#/conversation/' + encodeURIComponent(c.cid);
  const nombre = c =>
    c.neufs ? `<span class="nombre"${c.muet ? ' data-muet' : ''}>${Math.min(c.neufs, 99)}</span>` : '';
  const muet = c =>
    c.muet ? `<span class="bv-muet">${P('interdit')}<span class="lecteur">Notifications coupées</span></span>` : '';
  const rang = (c, choisi) =>
    `<a class="ligne bv-conv" href="${esc(lien(c))}"${c.cid === choisi && BV.grand() ? ' aria-selected="true"' : ''}${c.neufs ? ' data-neuf' : ''}>${BV.visageConv(c)}<span class="ligne__textes"><span class="bv-conv__haut"><span class="ligne__titre">${esc(c.nom)}</span><time>${esc(c.der ? BV.moment(c.at) : '')}</time></span><span class="bv-conv__bas"><span class="ligne__detail">${c.der && M.estMien(c.der.by) ? BV.coches(BV.statutDe(c.cid, c.der)) : ''}${esc(c.txt)}</span>${muet(c)}${nombre(c)}</span></span></a>`;
  const boite = html => `<div class="tri repertoire bv-aff__col bv-messages">${html}</div>`;
  const rangs = (titre, l, choisi) =>
    B.bloc(
      titre,
      l.map(c => rang(c, choisi))
    );
  const PICTOS = { club: 'club', cours: 'cours', equipe: 'groupe' };
  /* qui m'a écrit ces derniers temps : une personne, sa discussion la plus récente */
  const recents = l => {
    const vus = new Map();
    l.forEach(c =>
      (c.prive ? [c.der] : M.fil(c.cid).slice(-12).reverse())
        .filter(m => m && m.by && m.by !== 'club' && !M.estMien(m.by) && D.get('member', m.by))
        .forEach(m => {
          const x = vus.get(m.by);
          if (!x || x.at < m.at) vus.set(m.by, { k: m.by, at: m.at, c });
        })
    );
    return [...vus.values()].sort((a, b) => b.at - a.at).slice(0, 10);
  };
  V.messages = {
    a: (l, choisi) => boite(`<div class="liste repertoire__bloc">${l.map(c => rang(c, choisi)).join('')}</div>`),
    b: (l, choisi) => {
      const r = recents(l);
      return boite(
        `${r.length ? B.groupe('Ils t’ont écrit', `<div class="bv-ronds">${r.map(x => `<a href="${esc(lien(x.c))}"${x.c.neufs ? ' data-neuf' : ''}>${BV.visage(x.k)}<span>${esc(BV.prenom(M.nom(x.k)))}</span></a>`).join('')}</div>`) : ''}${rangs(
          'Mes groupes',
          l.filter(c => !c.prive),
          choisi
        )}${rangs(
          'En privé',
          l.filter(c => c.prive),
          choisi
        )}`
      );
    },
    c: (l, choisi) => {
      const g = l.filter(c => !c.prive);
      return boite(
        `${B.groupe('Mes groupes', B.tuiles(g.map(c => `<a class="bv-tuile bv-tuile--conv" href="${esc(lien(c))}"${c.neufs ? ' data-fonce' : ''}${c.cid === choisi && BV.grand() ? ' aria-current="true"' : ''}><span class="bv-tuile__haut">${P(PICTOS[c.sorte])}${muet(c)}${nombre(c)}</span><b class="bv-tuile__nom">${esc(c.nom)}</b><span class="bv-tuile__dit">${esc(c.txt)}</span></a>`)))}${rangs(
          'En privé',
          l.filter(c => c.prive),
          choisi
        )}`
      );
    }
  };

  /* ================= Une discussion =================
     o : { cid, l, groupe, nNeufs, neufs(m) : le repère des nouveaux messages, lire(m, avant), anciens, haut, bas, rdv } */
  const LIEN = /\S*#\/(?:post|publication|evenement|tournoi)\/([\w%-]+)\S*/;
  /* une publication partagée dans un message : sa carte, à toucher */
  BV.cartePartagee = txt => {
    const x = String(txt || '').match(LIEN),
      p = x && D.get('post', decodeURIComponent(x[1]));
    if (!p) return null;
    const g = BV.MUR.geste(p),
      reste = p.play ? M.reste(p) : null;
    return {
      reste: txt.replace(LIEN, '').trim(),
      html: `<span class="bv-carte"><a href="${BV.lienPub(p)}">${P(M.sorte(p)[0])}<span><b>${esc(M.titre(p))}</b><span>${esc(reste == null ? M.sorte(p)[1] : reste ? `Il manque ${BV.pluriel(reste, 'joueur')}` : 'Partie complète')}</span></span></a>${g && g.oui ? B.surFonce(g.nom, g.a, g.donnees, g) : ''}</span>`
    };
  };
  const bulle = (o, m, avant, apres) => {
    const x = o.lire(m, avant),
      fin = !apres || !o.lire(apres, m).suite;
    return `<div class="bv-message${x.mien ? ' bv-message--moi' : ''}${x.suite ? ' bv-message--suite' : ''}" data-m="${esc(m.id)}"${x.options ? ' data-options' : ''}>${
      o.groupe && !x.mien
        ? fin
          ? `<a class="bv-message__qui" href="#/adherent/${esc(m.by)}" aria-label="${esc(M.nom(m.by))}">${BV.visage(m.by, 32)}</a>`
          : '<span class="bv-message__qui"></span>'
        : ''
    }<div class="bv-message__corps"><div class="bv-bulle${x.mien ? ' bv-bulle--moi' : ''}${fin ? ' bv-bulle--fin' : ''}">${o.groupe && !x.mien && !x.suite ? `<b class="bv-bulle__nom">${esc(M.nom(m.by))}</b>` : ''}${x.corps}<span class="bv-bulle__heure">${m.mod ? 'modifié, ' : ''}${esc(x.heure)}${BV.coches(x.statut)}</span></div>${x.reactions}${x.options ? `<button class="bouton-picto bv-message__plus" type="button" data-a="optionsMsg" data-id="${esc(m.id)}" aria-label="Options du message">${P('plusdoptions')}</button>` : ''}</div></div>`;
  };
  /* les messages rangés par jour */
  const fil = o => {
    const jour = m => BV.iso(new Date(m.at || 0)),
      meme = (a, b) => a && b && jour(a) === jour(b);
    return `<div class="discussion__fil bv-court"><div class="bv-echanges">${o.anciens}${
      o.l
        .map((m, i) => {
          const avant = meme(o.l[i - 1], m) ? o.l[i - 1] : null,
            apres = meme(m, o.l[i + 1]) ? o.l[i + 1] : null;
          return `${avant ? '' : `<p class="bv-jour-fil">${esc(BV.quand(jour(m)))}</p>`}${o.neufs(m) ? `<p class="discussion__neufs">${o.nNeufs > 1 ? o.nNeufs + ' nouveaux messages' : 'Nouveau message'}</p>` : ''}${bulle(o, m, avant, apres)}`;
        })
        .join('') || BV.etat('message', 'Pas encore de message', 'Écris le premier.')
    }</div></div>`;
  };
  /* le prochain rendez-vous de la discussion, avec ma réponse */
  const rendezVous = o => {
    const r = o.rdv;
    if (!r) return '';
    const v = r.reponse;
    return `<article class="bv-fonce bv-epingle"><a class="bv-resume__textes" href="${esc(r.href)}"><b>${esc(B.jourHeure(r.d, r.h))}</b><span>${esc([r.titre, r.oui ? BV.pluriel(r.oui, 'présent') : ''].filter(Boolean).join(' · '))}</span></a>${
      r.a
        ? B.actions(
            [
              ['ok', 'Je viens'],
              ['no', 'Absent']
            ]
              .map(([x, nom]) =>
                B.surFonce(nom, r.a, `${r.donnees} data-v="${v === x ? '' : x}"`, {
                  oui: v === x || (x === 'ok' && !['ok', 'no'].includes(v)),
                  picto: v === x ? 'cocher' : '',
                  presse: v === x
                })
              )
              .join('')
          )
        : ''
    }</article>`;
  };
  const cadre = (o, haut = '', style = '') =>
    `<div class="discussion bv-disc"${style ? ` data-style="${style}"` : ''} data-fil="${esc(o.cid)}">${o.haut}${haut}${fil(o)}${o.bas}</div>`;
  V.conversation = {
    a: o => cadre(o),
    b: o => cadre(o, rendezVous(o)),
    c: o => cadre(o, '', 'accent')
  };
  /* toucher un message ouvre ses options ; un lien, une photo ou un bouton gardent leur geste */
  document.addEventListener('click', ev => {
    const z = ev.target.closest('[data-options] .bv-bulle');
    if (!z || ev.target.closest('a, button, video, audio') || String(getSelection())) return;
    BV.A.optionsMsg({ id: z.closest('[data-m]').dataset.m });
  });

  /* ---------- le bouton « + » : partager une partie, un événement ---------- */
  BV.A.partagerDans = d => {
    const cid = d.id,
      l = M.publications()
        .filter(p => (p.kind === 'play' || p.kind === 'event' || M.estTournoi(p)) && M.finDe(p) >= BV.auj())
        .sort((a, b) => M.finDe(a).localeCompare(M.finDe(b)))
        .slice(0, 20);
    BV.panneau(
      'Partager',
      (cid[0] === 's'
        ? BV.liste([BV.ligne({ a: 'envoyerVideo', id: cid.slice(2), picto: 'jouer', titre: 'Une vidéo' })])
        : '') +
        (l.length
          ? BV.section(
              'Une partie, un événement',
              BV.liste(
                l.map(p =>
                  BV.ligne({
                    a: 'partagerPub',
                    id: cid,
                    picto: M.sorte(p)[0],
                    titre: M.titre(p),
                    detail: M.sorte(p)[1],
                    chevron: false,
                    attr: ` data-pub="${esc(p.id)}" data-fermer`
                  })
                )
              )
            )
          : '<p class="t-corps t-second">Rien de prévu à partager pour l’instant.</p>')
    );
  };
  BV.A.partagerPub = d => {
    const x = `${location.origin}${location.pathname}#/post/${encodeURIComponent(d.pub)}`;
    if (d.id[0] === 's') BV.ecrireSuivi(d.id.slice(2), x);
    else D.modifier('msg', BV.nouvelId('m'), o => Object.assign(o, { ref: d.id, by: D.moi, at: Date.now(), x }));
    BV.dire('Partagé dans la discussion');
  };
  /* chercher un mot dans la discussion ouverte */
  BV.A.chercherDans = d => {
    BV.F.dansConv = BV.F.dansConv === d.id ? '' : d.id;
    BV.F.motConv = '';
    BV.dessiner();
    const z = document.querySelector('[data-cherche="motConv"]');
    if (z) z.focus();
  };
})();
