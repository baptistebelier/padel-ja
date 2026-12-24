/* Nouvelle /Buvette — buvette/fiches.js : ce que partagent les dix fiches de détail (Figma 144:2).
   Chaque fiche a trois affichages, choisis par le bouton « Affichage », comme les pages. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    esc = BV.esc;

  /* une fiche : une colonne au téléphone, deux sur ordinateur ; bas : ce qui reste en bas de l'écran au téléphone
     et se range sous la colonne « ou » sur ordinateur */
  B.fiche = ({ gauche, droite = '', bas = '', ou = 'droite' }) => {
    if (BV.grand() && bas) {
      if (ou === 'droite' && droite) droite += bas;
      else gauche += bas;
      bas = '';
    }
    return B.page(gauche, droite) + (bas ? `<div class="bv-fixe">${bas}</div>` : '');
  };
  /* un petit bouton dans une ligne ; orange quand c'est la réponse attendue */
  B.agir = (nom, a, donnees, fort) =>
    `<button class="bv-agir" type="button" data-a="${a}" ${donnees}${fort ? ' data-fort' : ''}>${esc(nom)}</button>`;
  B.surFonce = (nom, a, donnees, { oui, picto, presse } = {}) =>
    `<button class="bv-sur-fonce${oui ? ' bv-sur-fonce--oui' : ''}" type="button" data-a="${a}" ${donnees}${presse == null ? '' : ` aria-pressed="${presse}"`}>${picto ? P(picto) : ''}${esc(nom)}</button>`;
  B.actions = html => (html ? `<div class="bv-fonce__actions">${html}</div>` : '');
  B.titre = nom => `<h2 class="bv-grand-titre">${esc(nom)}</h2>`;
  B.texte = (txt, plus = '') =>
    txt || plus
      ? `<div class="carte pile">${txt ? `<p class="t-corps bv-pub__texte">${BV.texte(txt)}</p>` : ''}${plus}</div>`
      : '';
  /* une photo de publication, dans la page */
  B.image = (u, alt = '') =>
    BV.image(u)
      ? `<button class="bv-photo bv-photo--haute" type="button" data-a="voirPhoto" data-src="${esc(BV.image(u))}" aria-label="Agrandir la photo"><img src="${esc(BV.image(u))}" alt="${esc(alt)}"></button>`
      : '';
  /* où, quand, quoi : [picto, titre, detail, { href | a, id }] */
  B.infos = l =>
    B.bloc(
      'Infos',
      l
        .filter(x => x && x[1])
        .map(([picto, titre, detail, o = {}]) =>
          BV.ligne({ picto, titre: BV.net(titre), detail: BV.net(detail), ...o })
        )
    );
  B.lieu = lieu => lieu && ['lieu', lieu, 'Voir l’itinéraire', { href: BV.itineraire(lieu) }];
  B.agenda = id => ['agenda', 'Ajouter à mon agenda', '', { a: 'icsUn', id }];
  /* des visages, avec leur nom dessous ; places : ronds vides à prendre { nom, a, donnees } */
  B.trombi = (l, places = []) =>
    l.length || places.length
      ? `<div class="bv-trombi">${l
          .map(
            k =>
              `<a href="#/adherent/${esc(k)}"${M.estMien(k) ? ' data-moi' : ''}>${BV.visage(k)}<span>${esc(k === D.moi ? 'Toi' : BV.prenom(M.nom(k)))}</span></a>`
          )
          .join(
            ''
          )}${places.map(x => (x.a ? `<button type="button" data-a="${x.a}" ${x.donnees}><i>${P('plus')}</i><span>${esc(x.nom)}</span></button>` : `<span><i></i><span>${esc(x.nom)}</span></span>`)).join('')}</div>`
      : '';
  /* une ligne qui se déplie sur place */
  B.deplier = (cle, { picto, avant, titre, detail }, corps) => {
    const ouvert = BV.F[cle] === '1';
    return `<div class="bv-depli"><div class="liste repertoire__bloc"><button class="ligne" type="button" data-a="filtrer" data-de="${esc(cle)}" data-v="${ouvert ? '' : '1'}" aria-expanded="${ouvert}">${avant || `<span class="bv-case">${P(picto)}</span>`}<span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span>${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span>${P(ouvert ? 'haut' : 'bas', 'ligne__chevron')}</button></div>${ouvert ? corps : ''}</div>`;
  };
  B.gens = (l, plus = () => ({})) =>
    BV.liste(
      l.map(k =>
        BV.ligne({
          href: '#/adherent/' + k,
          avant: BV.visage(k),
          titre: k === D.moi ? 'Toi' : M.nom(k),
          detail: M.niveau(k),
          chevron: false,
          ...plus(k)
        })
      )
    ).replace('class="liste"', 'class="liste repertoire__bloc"');
  /* quelques visages, et la liste entière d'un toucher */
  B.inscrits = (cle, l, nom = 'inscrit') =>
    l.length
      ? B.groupe(
          BV.pluriel(l.length, nom),
          B.deplier(
            cle,
            { avant: BV.visages(l, 4), titre: BV.F[cle] === '1' ? 'Replier la liste' : 'Voir la liste' },
            B.gens(l)
          )
        )
      : '';

  /* ---------- les mots sous une fiche : en lignes, ou en bulles rangées par jour ---------- */
  const oter = m =>
    m.by === D.moi || M.equipe()
      ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="oterMessage" data-id="${esc(m.id)}" aria-label="Supprimer ce commentaire">${P('corbeille')}</button>`
      : '';
  const contenu = m =>
    `${m.x ? `<p>${BV.texte(m.x)}</p>` : ''}${m.img ? `<button class="bv-photo" type="button" data-a="voirPhoto" data-src="${esc(BV.image(m.img))}" aria-label="Agrandir la photo"><img src="${esc(BV.image(m.img))}" alt="" loading="lazy"></button>` : ''}`;
  const enBulles = l => {
    let jour = '';
    return `<div class="bv-echanges">${l
      .map(m => {
        const j = BV.iso(new Date(m.at || 0)),
          sep = j === jour ? '' : `<p class="bv-jour-fil">${esc(BV.quand(j))}</p>`,
          moi = m.by === D.moi;
        jour = j;
        return `${sep}<div class="bv-message${moi ? ' bv-message--moi' : ''}">${moi ? '' : `<a class="bv-message__qui" href="#/adherent/${esc(m.by)}">${BV.visage(m.by, 32)}<span class="t-petit-fort">${esc(M.nom(m.by))}</span></a>`}<div class="bv-bulle${moi ? ' bv-bulle--moi' : ''}">${contenu(m)}</div><span class="bv-message__pied"><span class="t-petit t-second">${esc(BV.B.heure(BV.heure(new Date(m.at).getHours() * 60 + new Date(m.at).getMinutes())))}</span>${oter(m)}</span></div>`;
      })
      .join('')}</div>`;
  };
  const enLignes = l =>
    `<div class="bv-mots">${l
      .map(
        m =>
          `<div class="bv-mot"><a href="#/adherent/${esc(m.by)}" aria-label="${esc(M.nom(m.by))}">${BV.visage(m.by)}</a><div><span class="bv-mot__qui"><b>${esc(m.by === D.moi ? 'Toi' : M.nom(m.by))}</b><span>${esc(BV.moment(m.at))}</span></span>${contenu(m)}</div>${oter(m)}</div>`
      )
      .join('')}</div>`;
  B.mots = (ref, { bulles, titre = 'Commentaires', vide = 'Sois le premier à commenter.' } = {}) => {
    const l = M.fil(ref);
    return B.groupe(
      titre,
      `${D.plusAnciens[ref] ? BV.bouton('Plus anciens', 'messagesAnciens', { attr: ` data-ref="${esc(ref)}"`, genre: 'discret' }) : ''}${l.length ? (bulles ? enBulles(l) : enLignes(l)) : `<p class="bv-libre">${esc(vide)}</p>`}`,
      l.length ? `<span>${l.length}</span>` : ''
    );
  };
  /* les mots repliés sur une ligne */
  B.motsReplies = (ref, cle) => {
    const l = M.fil(ref),
      der = l[l.length - 1];
    return B.deplier(
      cle,
      {
        picto: 'message',
        titre: l.length ? BV.pluriel(l.length, 'commentaire') : 'Commenter',
        detail: der ? `${BV.prenom(M.nom(der.by))} : ${BV.net(der.x) || 'Photo'}`.slice(0, 60) : ''
      },
      `${l.length ? enLignes(l) : ''}${BV.composer(ref, 'Ton commentaire')}`
    );
  };

  /* ---------- une réponse par personne de la famille ---------- */
  B.famille = (cles, ligne) => B.bloc(cles.length > 1 ? 'Qui vient chez toi ?' : 'Ta réponse', cles.map(ligne));
  B.toi = k => (k === D.moi ? 'Toi' : BV.prenom(M.nom(k)));
})();
