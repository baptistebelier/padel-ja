/* Nouvelle /Pista — pista/affichages.js : trois affichages par page (maquettes Figma 117:2, validées le 24/12/2026).
   Accueil, Tournois, Calendrier, Statistiques et Administration s'ouvrent sur l'affichage A ; le bouton « Affichage » de
   l'en-tête propose les deux autres. Le choix est retenu page par page, sur l'appareil.
   Puis les briques communes à ces pages : la date, la ligne d'un tournoi, ses places, la carte foncée, la tuile. */
(function () {
  const PI = window.PI,
    P = PI.P,
    esc = PI.esc,
    Tris = window.Tris;
  const PAGES = {
    accueil: [
      ['a', 'agenda', 'Le prochain en grand', 'Compte à rebours et places restantes'],
      ['b', 'cocher', 'Ce qu’il y a à faire', 'Ce qui reste à régler avant le prochain'],
      ['c', 'tableau', 'Tableau de bord', 'Des tuiles et la prochaine semaine jouée']
    ],
    tournois: [
      ['a', 'agenda', 'Par mois', 'Avec les places de chaque tournoi'],
      ['b', 'tableau', 'Par catégorie', 'Très compact, une case par date'],
      ['c', 'attention', 'À remplir d’abord', 'Les tournois sans inscrits remontent']
    ],
    calendrier: [
      ['a', 'agenda', 'Le mois', 'Un calendrier à toucher'],
      ['b', 'menu', 'Semaine par semaine', 'Les semaines libres se voient'],
      ['c', 'tableau', 'Toute la saison', 'Les douze mois d’un coup']
    ],
    statistiques: [
      ['a', 'statistiques', 'Un chiffre à la fois', 'En grand, avec sa courbe'],
      ['b', 'tableau', 'Le bilan en images', 'Chaque chiffre est dessiné'],
      ['c', 'trophee', 'Tournoi par tournoi', 'Lesquels se remplissent, lesquels durent']
    ],
    admin: [
      ['a', 'argent', 'Par offre', 'Les comptes à relancer en premier'],
      ['b', 'accueil', 'Sommaire', 'Comptes, clubs, sauvegardes d’un coup d’œil'],
      ['c', 'statistiques', 'Par activité', 'Qui crée le plus de tournois']
    ]
  };
  const CLE = 'pista-affichages';
  const lus = () => {
    try {
      return JSON.parse(localStorage.getItem(CLE)) || {};
    } catch (e) {
      return {};
    }
  };
  let choisis = lus();
  PI.affichage = page => (PAGES[page].some(x => x[0] === choisis[page]) ? choisis[page] : 'a');
  PI.boutonAffichage = page => {
    const nom = PAGES[page].find(x => x[0] === PI.affichage(page))[2],
      attrs = `type="button" data-a="affichage" data-page="${page}" aria-label="Affichage : ${nom}" title="Changer d’affichage"`;
    return PI.large()
      ? `<button class="bouton bouton--surface" ${attrs}>${P('filtre')}<span class="bouton__nom">Affichage</span></button>`
      : `<button class="bouton-picto" ${attrs}>${P('filtre')}</button>`;
  };
  PI.A.affichage = d =>
    PI.panneau(
      'Affichage',
      `<div class="liste" role="group" aria-label="Choisir l’affichage">${PAGES[d.page]
        .map(([v, picto, nom, detail]) => {
          const ici = v === PI.affichage(d.page);
          return `<button class="ligne" type="button" data-a="choisirAffichage" data-page="${d.page}" data-v="${v}" aria-pressed="${ici}"${ici ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${ici ? P('cocher') : ''}</button>`;
        })
        .join('')}</div>`,
      '',
      'Retenu pour cette page, sur cet appareil'
    );
  PI.A.choisirAffichage = d => {
    choisis = Object.assign(lus(), { [d.page]: d.v });
    try {
      localStorage.setItem(CLE, JSON.stringify(choisis));
    } catch (e) {
      /* stockage interdit : le choix tient jusqu'à la fermeture */
    }
    PI.fermerPanneau();
    scrollTo(0, 0);
    PI.redessiner();
  };

  /* ---------- briques ---------- */
  const COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const B = (PI.B = { COURTS });
  B.page = (html, classe = '') => `<div class="tri repertoire pi-aff${classe ? ' ' + classe : ''}">${html}</div>`;
  /* combien de jours avant cette date */
  B.dans = d => -Tris.enJours(d, PI.auj());
  B.quand = d => {
    const n = B.dans(d);
    return n === 0
      ? 'Aujourd’hui'
      : n === 1
        ? 'Demain'
        : n > 1
          ? `Dans ${n} jours`
          : n === -1
            ? 'Hier'
            : `Il y a ${-n} jours`;
  };
  B.date = (t, jour) => {
    if (!t.dateStart) return Tris.date('–', 'date');
    const d = PI.date(t.dateStart);
    return Tris.date(d.getDate(), jour ? PI.JOURS[d.getDay()].slice(0, 3) + '.' : COURTS[d.getMonth()]);
  };
  const anime = t => PI.vueDe(t) === 'animation';
  B.inscrits = t => (anime(t) ? t.players : t.pairs) || 0;
  B.max = t => (anime(t) ? 0 : +t.maxPairs || 0);
  B.places = t => {
    const n = B.inscrits(t),
      mot = anime(t) ? 'joueur' : 'paire';
    return !n ? `Aucun${anime(t) ? '' : 'e'} ${mot}` : PI.pluriel(n, mot) + (B.max(t) ? ` sur ${B.max(t)}` : '');
  };
  B.etat = t => (t.closed ? 'Clôturé' : t.dateStart && t.dateStart < PI.auj() ? 'Pas encore clôturé' : '');
  const ouvre = t => `type="button" data-a="ouvrirTournoi" data-id="${esc(t.id)}"`;
  B.ouvre = ouvre;
  /* date, nom, une phrase */
  B.ligne = (t, detail, o = {}) =>
    `<button class="ligne" ${ouvre(t)}>${B.date(t, o.jour)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name || 'Tournoi')}</span><span class="ligne__detail"${o.alerte ? ' data-alerte' : ''}>${esc(detail)}</span></span>${o.fin ? `<span class="ligne__fin">${esc(o.fin)}</span>` : P('droite', 'ligne__chevron')}</button>`;
  /* date, nom, une barre et les inscrits à droite */
  B.ligneBarre = (t, detail, jour) => {
    const n = B.inscrits(t),
      max = B.max(t);
    return `<button class="ligne" ${ouvre(t)}>${B.date(t, jour)}<span class="ligne__textes"><span class="ligne__titre">${esc(t.name || 'Tournoi')}</span>${max ? Tris.barre((100 * n) / max) : ''}${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span><span class="tri-fin"${n ? '' : ' data-vide'}><b>${n}</b>${max ? 'sur ' + max : anime(t) ? (n > 1 ? 'joueurs' : 'joueur') : n > 1 ? 'paires' : 'paire'}</span></button>`;
  };
  B.bloc = (titre, detail, lignes, alerte) =>
    Tris.bloc({ titre: esc(titre), detail: detail ? esc(detail) : '', lignes, alerte });
  B.tuile = (nom, valeur, detail, fonce) =>
    `<div class="pi-tuile${fonce ? ' pi-fonce' : ''}"><span class="pi-tuile__nom">${esc(nom)}</span><b>${esc(valeur)}</b><span class="pi-tuile__detail">${esc(detail || '')}</span></div>`;
  B.picto = (nom, fort) => `<span class="pi-vignette"${fort ? ' data-fort' : ''}>${P(nom)}</span>`;
  /* un tournoi en grand, sur fond foncé */
  B.grand = (t, bouton) => {
    const n = B.inscrits(t),
      max = B.max(t),
      reste = max - n;
    return `<section class="pi-fonce pi-grand"><p class="pi-grand__quand">${esc(t.dateStart ? B.quand(t.dateStart) : 'Sans date')}</p><div><p class="pi-grand__nom">${esc(t.name || 'Tournoi')}</p><p class="pi-grand__detail">${esc([t.dateStart ? PI.jourLong(t.dateStart) : '', PI.hm(t.startTime), t.club].filter(Boolean).join(' · '))}</p></div><div>${max ? Tris.barre((100 * n) / max) : ''}<p class="pi-grand__detail">${esc(B.places(t) + (max ? (reste > 0 ? `, encore ${PI.pluriel(reste, 'place')}` : ', complet') : ''))}</p></div>${bouton || ''}</section>`;
  };
  B.nouveau = () =>
    `<button class="bouton bouton--principal bouton--plein" type="button" data-a="nouveauTournoi">${P('plus')}<span class="bouton__nom">Nouveau tournoi</span></button>`;
  /* « Janvier », avec l'année si ce n'est pas celle d'aujourd'hui */
  B.mois = m =>
    m
      ? PI.maj(PI.MOIS[+m.slice(5) - 1]) + (m.slice(0, 4) === PI.auj().slice(0, 4) ? '' : ' ' + m.slice(0, 4))
      : 'Sans date';
  /* les tournois pas encore remplis dans le mois : aucun inscrit, ou moins d'un tiers des places */
  B.aRemplir = t =>
    !!t.dateStart &&
    B.dans(t.dateStart) <= 30 &&
    PI.vueDe(t) === 'tournoi' &&
    (!B.inscrits(t) || (B.max(t) > 0 && B.inscrits(t) < B.max(t) / 3));
})();
