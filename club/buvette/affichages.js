/* Nouvelle /Buvette — buvette/affichages.js : trois affichages par page (Figma 133:2). Le premier s'ouvre par défaut, les
   deux autres se choisissent par le bouton « Affichage ». BV.VUES[page] = { a, b, c } ; BV.B : les briques communes. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    T = window.Tris,
    esc = BV.esc,
    CLE = 'buvette-affichages',
    PAGES = {
      accueil: [
        ['a', 'accueil', 'Pour toi d’abord', 'Ton prochain cours, tes réponses, puis le mur'],
        ['b', 'tableau', 'En tuiles', 'L’essentiel en trois tuiles, le mur en bref'],
        ['c', 'agenda', 'Ma semaine', 'Jour par jour, puis le club en bref']
      ],
      agenda: [
        ['a', 'message', 'En liste', 'Ce qui vient, dans l’ordre'],
        ['b', 'agenda', 'Le mois', 'Un calendrier, tes jours en foncé'],
        ['c', 'cocher', 'À répondre', 'Réponds, puis vois où tu vas']
      ],
      cours: [
        ['a', 'cours', 'Prochain cours', 'Le cours, ta formule, ton suivi'],
        ['b', 'etoile', 'Mon objectif', 'Ce que tu travailles en ce moment'],
        ['c', 'agenda', 'Mes séances', 'Ta formule, à venir, déjà faites']
      ],
      reserver: [
        ['a', 'agenda', 'Jour par jour', 'Un jour, puis ses heures'],
        ['b', 'horloge', 'Le plus tôt', 'La première place libre, puis les suivantes'],
        ['c', 'tableau', 'Trois jours', 'Les places de trois jours, côte à côte']
      ],
      messages: [
        ['a', 'message', 'La liste', 'La plus récente en haut, avec tes non lus'],
        ['b', 'joueur', 'Les gens d’abord', 'Qui t’a écrit, tes groupes, puis en privé'],
        ['c', 'groupe', 'Mes groupes en tuiles', 'Foncée quand il y a du nouveau']
      ],
      club: [
        ['a', 'message', 'En liste', 'Jouer, puis la vie du club'],
        ['b', 'tableau', 'En tuiles', 'Tout le club en un coup d’œil'],
        ['c', 'horloge', 'Le club aujourd’hui', 'Les horaires et ce qui arrive']
      ],
      parties: [
        ['a', 'jouer', 'En cartes', 'Une carte par partie, avec les places'],
        ['b', 'agenda', 'Par jour', 'La semaine, puis les parties du jour'],
        ['c', 'etoile', 'À mon niveau', 'La partie faite pour toi en premier']
      ],
      tournois: [
        ['a', 'trophee', 'Le prochain', 'Le prochain tournoi, puis les autres'],
        ['b', 'statistiques', 'Étape par étape', 'De l’inscription au résultat'],
        ['c', 'etoile', 'Podiums', 'Le dernier podium et tes résultats']
      ],
      equipes: [
        ['a', 'groupe', 'La prochaine journée', 'Ta réponse, l’équipe, la saison'],
        ['b', 'agenda', 'Journée par journée', 'Les matchs de chaque journée'],
        ['c', 'tableau', 'Qui est là ?', 'Les réponses de toute l’équipe']
      ],
      bar: [
        ['a', 'bar', 'La carte', 'Un jour, un moment, tes plats'],
        ['b', 'agenda', 'Mes repas', 'Tes repas réservés, puis les jours ouverts'],
        ['c', 'etoile', 'Mes points', 'Ton solde et ce qu’il t’offre']
      ],
      vie: [
        ['a', 'document', 'À faire d’abord', 'Le questionnaire, les actus, les commissions'],
        ['b', 'photo', 'À la une', 'La dernière actu en grand'],
        ['c', 'coeur', 'Les idées', 'Ce que le club soutient le plus']
      ],
      adherents: [
        ['a', 'message', 'Le répertoire', 'De A à Z'],
        ['b', 'statistiques', 'Par niveau', 'Les joueurs de ton niveau d’abord'],
        ['c', 'photo', 'Trombinoscope', 'Les visages, ton équipe d’abord']
      ],
      moi: [
        ['a', 'joueur', 'Ma carte', 'Tes niveaux, puis tes réglages'],
        ['b', 'trophee', 'Mes trophées', 'Tes points et ta vitrine'],
        ['c', 'groupe', 'Ma famille', 'Chacun son tour']
      ],
      gerer: [
        ['a', 'cocher', 'À traiter', 'Ce qui attend le bureau'],
        ['b', 'statistiques', 'En chiffres', 'Les compteurs et les réponses'],
        ['c', 'reglages', 'Par besoin', 'Ce que tu veux faire']
      ],
      /* les fiches de détail (Figma 144:2) */
      publication: [
        ['a', 'message', 'L’affiche', 'Le dessin en grand, puis l’échange'],
        ['b', 'document', 'Les détails d’abord', 'Les commentaires en lignes'],
        ['c', 'coeur', 'Réponse rapide', 'Six réactions à envoyer d’un toucher']
      ],
      evenement: [
        ['a', 'agenda', 'Le billet', 'La date, ta réponse, puis l’échange'],
        ['b', 'photo', 'L’affiche', 'L’événement en grand, le reste replié'],
        ['c', 'groupe', 'Les inscrits', 'Les visages, et vos places à prendre']
      ],
      seance: [
        ['a', 'cours', 'Le cours', 'Ta réponse, le thème, le groupe'],
        ['b', 'horloge', 'Avant, pendant, après', 'Le fil de la séance'],
        ['c', 'terrain', 'Sur la piste', 'Les joueurs à leur place']
      ],
      conversation: [
        ['a', 'message', 'En bulles', 'L’heure et les coches dans la bulle'],
        ['b', 'agenda', 'Avec le rendez-vous', 'Le prochain cours ou match reste en haut'],
        ['c', 'coeur', 'Mes messages en couleur', 'Pour les retrouver d’un regard']
      ],
      tournoi: [
        ['a', 'trophee', 'L’affiche', 'La catégorie en grand, ou le podium'],
        ['b', 'statistiques', 'Étape par étape', 'De l’inscription au résultat'],
        ['c', 'groupe', 'Les inscrits d’abord', 'Qui joue, et combien de places']
      ],
      rencontre: [
        ['a', 'groupe', 'L’affiche', 'Les deux équipes, ta réponse, les joueurs'],
        ['b', 'document', 'La feuille de match', 'Match par match'],
        ['c', 'cocher', 'Qui est dispo ?', 'Les joueurs rangés par réponse']
      ],
      equipe: [
        ['a', 'agenda', 'La prochaine rencontre', 'Puis les résultats et l’équipe'],
        ['b', 'statistiques', 'La saison', 'Toutes les rencontres dans l’ordre'],
        ['c', 'groupe', 'Les joueurs', 'L’équipe d’abord']
      ],
      adherent: [
        ['a', 'joueur', 'Sa carte', 'Ses niveaux, puis son palmarès'],
        ['b', 'echange', 'Face à toi', 'Vos niveaux côte à côte'],
        ['c', 'etoile', 'Sa forme', 'Ses derniers matchs en un coup d’œil']
      ],
      enseignant: [
        ['a', 'joueur', 'L’affiche', 'Son portrait, ses places, ses tarifs'],
        ['b', 'agenda', 'Réserver en trois gestes', 'Le cours, le jour, l’heure'],
        ['c', 'groupe', 'Vous deux', 'Votre prochain cours et ton suivi']
      ],
      suivi: [
        ['a', 'etoile', 'L’objectif', 'Ce que tu travailles, le dernier bilan'],
        ['b', 'agenda', 'Le carnet', 'Mois par mois, séance par séance'],
        ['c', 'statistiques', 'En chiffres', 'Trois chiffres et trois onglets']
      ]
    };

  /* ---------- le choix, retenu page par page sur cet appareil ---------- */
  const lus = () => {
    try {
      return JSON.parse(localStorage.getItem(CLE)) || {};
    } catch (e) {
      return {};
    }
  };
  let choisis = lus();
  BV.VUES = {};
  BV.affichage = page => (PAGES[page].some(x => x[0] === choisis[page]) ? choisis[page] : 'a');
  /* le corps d'un écran : la version choisie, avec ce que l'écran lui passe */
  BV.vue = (page, ...x) => BV.VUES[page][BV.affichage(page)](...x);
  BV.boutonAffichage = (page, petit) => {
    const attrs = `type="button" data-a="affichage" data-page="${page}" aria-label="Affichage : ${PAGES[page].find(x => x[0] === BV.affichage(page))[2]}" title="Changer d’affichage"`;
    return BV.large() && !petit
      ? `<button class="bouton bouton--surface" ${attrs}>${P('filtre')}<span class="bouton__nom">Affichage</span></button>`
      : `<button class="bouton-picto" ${attrs}>${P('filtre')}</button>`;
  };
  /* page : () => HTML ajouté sous les trois choix (les filtres de la page) */
  BV.affichagePlus = {};
  BV.A.affichage = d =>
    BV.panneau(
      'Affichage',
      `<div class="liste" role="group" aria-label="Choisir l’affichage">${PAGES[d.page]
        .map(([v, picto, nom, detail]) => {
          const ici = v === BV.affichage(d.page);
          return `<button class="ligne" type="button" data-a="choisirAffichage" data-page="${d.page}" data-v="${v}" aria-pressed="${ici}"${ici ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${ici ? P('cocher') : ''}</button>`;
        })
        .join('')}</div>${BV.affichagePlus[d.page] ? BV.affichagePlus[d.page]() : ''}`,
      '',
      { sous: 'Retenu pour cette page, sur cet appareil' }
    );
  BV.A.choisirAffichage = d => {
    choisis = Object.assign(lus(), { [d.page]: d.v });
    try {
      localStorage.setItem(CLE, JSON.stringify(choisis));
    } catch (e) {
      /* stockage interdit : le choix tient jusqu'à la fermeture */
    }
    BV.fermerPanneau();
    scrollTo(0, 0);
    BV.redessiner();
  };
  /* un filtre rangé dans le volet : le toucher filtre et referme */
  BV.A.filtrerVolet = d => {
    BV.F[d.de] = d.v;
    BV.fermerPanneau();
    BV.redessiner();
  };
  BV.filtreVolet = (nom, titre, options) =>
    `<div class="bv-volet"><h3 class="t-petit-fort">${titre}</h3>${BV.filtres(nom, options, BV.F[nom] || options[0][0], 'filtrerVolet')}</div>`;
  /* rappel, dans la page, du filtre en cours ; le toucher l'enlève */
  BV.filtreActif = (nom, options) => {
    const o = options.find(x => x[0] === BV.F[nom]);
    return o && o !== options[0]
      ? `<div class="bv-boutons"><button class="filtre" type="button" aria-pressed="true" data-a="filtrer" data-de="${nom}" data-v="${options[0][0]}" aria-label="${esc(o[1])}, enlever ce filtre">${esc(o[1])}${P('fermer')}</button></div>`
      : '';
  };

  /* ---------- briques ---------- */
  const B = (BV.B = {});
  const plein = x => x && x.trim();
  /* une colonne au téléphone ; deux côte à côte sur ordinateur quand on lui donne deux morceaux */
  B.page = (gauche, droite, classe = '') =>
    `<div class="tri repertoire bv-aff${plein(gauche) && plein(droite) ? ' bv-aff--deux ' + classe : ''}">${[
      gauche,
      droite
    ]
      .filter(plein)
      .map(x => `<div class="bv-aff__col">${x}</div>`)
      .join('')}</div>`;
  /* des lignes sous un titre ; rien si la liste est vide */
  B.bloc = (titre, lignes, { detail, alerte, classe } = {}) => {
    const l = lignes.filter(Boolean);
    return l.length ? T.bloc({ titre: esc(titre), detail: esc(detail), alerte, classe, lignes: l.join('') }) : '';
  };
  /* le même titre, au-dessus d'un contenu libre (déjà sûr) */
  B.groupe = (titre, corps, fin = '') =>
    plein(corps)
      ? `<section class="tri-bloc bv-groupe"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${esc(titre)}</h2>${fin}</div>${corps}</section>`
      : '';
  B.heure = h =>
    String(h || '')
      .replace(/\s*h\s*00$/, ' h')
      .replace(/ /g, '\u00a0');
  B.dans = d => {
    const n = -T.enJours(d, BV.auj());
    return n === 0
      ? 'aujourd’hui'
      : n === 1
        ? 'demain'
        : n > 1
          ? `dans ${n} jours`
          : n === -1
            ? 'hier'
            : `il y a ${-n} jours`;
  };
  B.jour = d => {
    const n = -T.enJours(d, BV.auj());
    return n === 0
      ? 'Aujourd’hui'
      : n === 1
        ? 'Demain'
        : n > 1 && n < 7
          ? BV.maj(BV.JOURS[BV.date(d).getDay()])
          : BV.jourCourt(d);
  };
  /* « Mardi, 19 h » */
  B.jourHeure = (d, h) => [B.jour(d), B.heure(h)].filter(Boolean).join(', ');
  B.puce = (texte, genre = '') => `<span class="bv-puce"${genre ? ` data-genre="${genre}"` : ''}>${esc(texte)}</span>`;
  /* la grande carte foncée : { sur, quand, nom, detail, href, suite (HTML sûr) } */
  B.fonce = o =>
    `<article class="bv-fonce"><${o.href ? `a href="${esc(o.href)}"` : 'div'} class="bv-fonce__corps">${o.sur ? `<span class="bv-fonce__sur">${esc(o.sur)}</span>` : ''}<span class="bv-fonce__quand">${esc(o.quand)}</span>${o.nom ? `<span class="bv-fonce__nom">${esc(o.nom)}</span>` : ''}${o.detail ? `<span class="bv-fonce__detail">${esc(o.detail)}</span>` : ''}</${o.href ? 'a' : 'div'}>${o.suite || ''}</article>`;
  /* une tuile : { href | a, picto, sur, valeur, nom, detail, fonce } */
  B.tuile = o => {
    const c = `${o.picto ? P(o.picto) : ''}${o.sur ? `<span class="bv-tuile__sur">${esc(o.sur)}</span>` : ''}${o.valeur != null ? `<b class="bv-tuile__valeur">${esc(o.valeur)}</b>` : ''}${o.nom ? `<b class="bv-tuile__nom">${esc(o.nom)}</b>` : ''}${o.detail ? `<span>${esc(o.detail)}</span>` : ''}`,
      k = `class="bv-tuile"${o.fonce ? ' data-fonce' : ''}`;
    return o.href
      ? `<a ${k} href="${esc(o.href)}">${c}</a>`
      : o.a
        ? `<button ${k} type="button" data-a="${o.a}" ${o.attr || ''}${o.eteinte ? ' disabled' : ''}>${c}</button>`
        : `<div ${k}>${c}</div>`;
  };
  B.tuiles = (l, classe = '') =>
    l.filter(Boolean).length ? `<div class="bv-tuiles${classe}">${l.filter(Boolean).join('')}</div>` : '';
  /* les places d'une partie : les joueurs, puis un rond vide par place libre */
  B.places = (qui, libres) =>
    `<span class="bv-places" role="img" aria-label="${esc(`${BV.pluriel(qui.length, 'joueur')}, ${BV.pluriel(libres, 'place libre', 'places libres')}`)}">${qui
      .slice(0, 6)
      .map(k => BV.visage(k))
      .join('')}${`<i>${P('plus')}</i>`.repeat(Math.min(libres, 6))}</span>`;
  B.barre = (nom, v, max) =>
    `<div class="progression__piste" role="progressbar" aria-valuemin="0" aria-valuemax="${max || 1}" aria-valuenow="${Math.min(v, max || 1)}" aria-label="${esc(nom)}"><span style="--v:${max ? Math.min(100, Math.round((100 * v) / max)) : 0}%"></span></div>`;
  /* deux réponses côte à côte dans une ligne */
  B.ouiNon = (a, donnees, v, oui, non) =>
    `<span class="bv-ouinon">${[
      ['ok', oui],
      ['no', non]
    ]
      .map(
        ([x, n]) =>
          `<button type="button" data-a="${a}" ${donnees} data-v="${x}" aria-pressed="${v === x}">${esc(n)}</button>`
      )
      .join('')}</span>`;
  /* sept jours à toucher : { l: [dates], choisi, points: Set de dates, a } */
  B.jours = ({ l, choisi, points, a }) =>
    `<div class="bv-sept" role="group" aria-label="Jours">${l
      .map(d => {
        const x = BV.date(d);
        return `<button class="jour-sem" type="button" data-a="${a}" data-d="${d}" aria-pressed="${d === choisi}" aria-label="${esc(BV.jourLong(d))}${points.has(d) ? ', quelque chose de prévu' : ''}"${points.has(d) ? ' data-seance' : ''}><span class="jour-sem__nom">${BV.maj(BV.JOURS[x.getDay()].slice(0, 1))}</span><span class="jour-sem__num">${x.getDate()}</span></button>`;
      })
      .join('')}</div>`;
  B.semaine = d => Array.from({ length: 7 }, (x, i) => BV.plus(d, i));
  B.rond = (picto, k) => (k ? BV.visage(k) : `<span class="avatar">${P(picto)}</span>`);

  /* ---------- ce qui attend une réponse de ma part ou de mes enfants ---------- */
  M.attentes = () =>
    D.uneFois('attentes', () => {
      const pour = k => (k === D.moi ? '' : BV.prenom(M.nom(k))),
        conv = M.convocations()
          .filter(({ r, k }) => !['ok', 'no'].includes((r.conv || {})[k]))
          .map(({ r, k }) => ({
            type: 'convocation',
            d: r.d,
            h: r.h,
            k,
            titre: `Contre ${BV.net(r.opp)}`,
            detail: [B.jourHeure(r.d, r.h), pour(k)].filter(Boolean).join(' · '),
            href: '#/rencontre/' + r.id,
            donnees: `data-id="${esc(r.id)}" data-k="${esc(k)}"`,
            mots: ['Dispo', 'Pas dispo']
          })),
        vus = new Set(),
        cours = M.prochaines()
          .filter(x => !vus.has(x.k) && vus.add(x.k))
          .filter(x => x.coach !== D.moi && !M.reponse(x.g, x.d, x.k))
          .map(x => ({
            type: 'presence',
            d: x.d,
            h: x.h,
            k: x.k,
            titre: BV.net(x.g.name) || 'Cours',
            detail: [B.jourHeure(x.d, x.h), pour(x.k)].filter(Boolean).join(' · '),
            href: '#/seance/' + encodeURIComponent(x.id + '|' + x.k),
            donnees: `data-id="${esc(x.id)}" data-k="${esc(x.k)}"`,
            mots: [x.k === D.moi ? 'Je viens' : 'Présent', 'Absent'],
            seance: x
          }));
      return conv.concat(cours).sort((a, b) => a.d.localeCompare(b.d) || BV.minutes(a.h) - BV.minutes(b.h));
    });
  /* un formulaire à remplir, sur une ligne */
  B.ligneForm = f =>
    BV.ligne({
      href: '#/formulaire/' + f.id,
      avant: f.fin ? BV.pastilleJour(f.fin) : '',
      picto: 'crayon',
      titre: BV.net(f.title),
      detail: `${BV.pluriel((f.qs || []).length, 'question')}${f.fin ? ', à remplir avant cette date' : ' à remplir'}`
    });
})();
