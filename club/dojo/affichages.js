/* Nouvelle /Dojo — dojo/affichages.js : trois affichages par page (maquettes Figma 124:2, validées le 24/12/2026).
   Aujourd'hui, Planning, Messages, la fiche d'un élève, celle d'un groupe et Statistiques s'ouvrent sur l'affichage A ;
   le bouton « Affichage » propose les deux autres. Le choix est retenu page par page, sur l'appareil.
   Puis les briques communes à ces pages : ligne, séance, bloc, tuile, tirets d'une formule. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc,
    Tris = window.Tris;
  const PAGES = {
    aujourdhui: [
      ['a', 'agenda', 'Le prochain cours en grand', 'Puis ce qu’il reste à faire'],
      ['b', 'cocher', 'Ce qu’il te reste à faire', 'Une ligne par bilan et par appel'],
      ['c', 'tableau', 'La semaine d’un coup d’œil', 'Le nombre de cours par jour']
    ],
    planning: [
      ['a', 'agenda', 'La grille', 'Une colonne par jour'],
      ['b', 'menu', 'La semaine en liste', 'Les noms en entier, jour après jour'],
      ['c', 'tableau', 'Trois jours à la fois', 'Des colonnes larges, à faire glisser']
    ],
    messages: [
      ['a', 'message', 'La liste', 'La plus récente en haut, avec des filtres'],
      ['b', 'groupe', 'Les groupes en haut', 'Tes groupes à portée de pouce'],
      ['c', 'agenda', 'Dans l’ordre de tes cours', 'D’abord ceux que tu vois bientôt']
    ],
    eleve: [
      ['a', 'cours', 'La formule en grand', 'Où en est le pack, puis les séances'],
      ['b', 'etoile', 'Le suivi d’abord', 'Son objectif et ce qu’on travaille'],
      ['c', 'horloge', 'L’histoire complète', 'Séances, paiements et bilans sur un seul fil']
    ],
    groupe: [
      ['a', 'document', 'Tout sur une page', 'La formule, les dates, les élèves'],
      ['b', 'tableau', 'Le carnet', 'Une case par séance, avec sa date'],
      ['c', 'joueur', 'Élève par élève', 'Qui est venu, qui a payé']
    ],
    profil: [
      ['a', 'oeil', 'Ta fiche, telle qu’on la voit', 'Touche un crayon pour changer un bloc'],
      ['b', 'cocher', 'Ce qu’il reste à remplir', 'Ce qui manque en haut, ce qui est fait en bas'],
      ['c', 'qr', 'Ta carte de visite', 'Un code à scanner, à montrer ou à envoyer']
    ],
    statistiques: [
      ['a', 'statistiques', 'Un grand chiffre', 'Le total, puis mois par mois'],
      ['b', 'horloge', 'Où passe ton temps', 'Le type de cours et les jours chargés'],
      ['c', 'echange', 'Par rapport à avant', 'Chaque chiffre comparé, à la même date']
    ]
  };
  const CLE = 'dojo-affichages';
  const lus = () => {
    try {
      return JSON.parse(localStorage.getItem(CLE)) || {};
    } catch (e) {
      return {};
    }
  };
  let choisis = lus();
  DJ.affichage = page => (PAGES[page].some(x => x[0] === choisis[page]) ? choisis[page] : 'a');
  /* « petit » : le picto seul, même sur grand écran (à côté d'un nom ou d'une recherche) */
  DJ.boutonAffichage = (page, petit) => {
    const nom = PAGES[page].find(x => x[0] === DJ.affichage(page))[2],
      attrs = `type="button" data-a="affichage" data-page="${page}" aria-label="Affichage : ${nom}" title="Changer d’affichage"`;
    return DJ.large() && !petit
      ? `<button class="bouton bouton--surface" ${attrs}>${P('filtre')}<span class="bouton__nom">Affichage</span></button>`
      : `<button class="bouton-picto" ${attrs}>${P('filtre')}</button>`;
  };
  /* ce qu'une page ajoute sous ses trois affichages : { page: () => HTML } */
  DJ.affichagePlus = {};
  DJ.A.affichage = d =>
    DJ.panneau(
      'Affichage',
      `<div class="liste" role="group" aria-label="Choisir l’affichage">${PAGES[d.page]
        .map(([v, picto, nom, detail]) => {
          const ici = v === DJ.affichage(d.page);
          return `<button class="ligne" type="button" data-a="choisirAffichage" data-page="${d.page}" data-v="${v}" aria-pressed="${ici}"${ici ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${ici ? P('cocher') : ''}</button>`;
        })
        .join('')}</div>${DJ.affichagePlus[d.page] ? DJ.affichagePlus[d.page]() : ''}`,
      '',
      { sous: 'Retenu pour cette page, sur cet appareil' }
    );
  DJ.A.choisirAffichage = d => {
    choisis = Object.assign(lus(), { [d.page]: d.v });
    try {
      localStorage.setItem(CLE, JSON.stringify(choisis));
    } catch (e) {
      /* stockage interdit : le choix tient jusqu'à la fermeture */
    }
    DJ.fermerPanneau();
    scrollTo(0, 0);
    DJ.redessiner();
  };

  /* ---------- briques ---------- */
  const B = (DJ.B = {});
  B.grand = () => matchMedia('(min-width: 1100px)').matches;
  B.page = (html, classe = '') => `<div class="tri repertoire dj-aff${classe ? ' ' + classe : ''}">${html}</div>`;
  /* combien de jours avant cette date */
  B.dans = d => -Tris.enJours(d, DJ.auj());
  B.quand = d => {
    const n = B.dans(d);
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
  B.jour = d => DJ.JOURS[DJ.date(d).getDay()];
  /* « lun. » */
  B.jourCourt = d => B.jour(d).slice(0, 3) + '.';
  B.heure = h => String(h || '').replace(/\s*h\s*00$/, ' h');
  /* « Lundi, 9 h » */
  B.jourHeure = x => [DJ.maj(B.jour(x.d)), B.heure(x.h).replace(/ /g, '\u00a0')].filter(Boolean).join(', ');
  /* le jour au-dessus du mois */
  B.date = d => Tris.date(DJ.date(d).getDate(), DJ.moisCourt(DJ.date(d).getMonth()));
  B.sigle = nom => {
    const mots = String(nom || '').split(/[\s-]+/),
      code = mots.find(m => /^[A-Z]{1,2}\d+$/.test(m));
    return code || DJ.initiales(mots.filter(m => !/^(de|du|des|la|le|les|et|d’|l’)$/i.test(m)).join(' '));
  };
  B.vignette = (picto, fort) => `<span class="dj-vignette"${fort ? ' data-fort' : ''}>${P(picto)}</span>`;
  /* une ligne : { href ou attrs, gauche, titre, detail, alerte, fin, sans, classe } ; « sans » : pas de chevron */
  B.ligne = o => {
    const [debut, bout] = o.href
      ? [`<a href="${esc(o.href)}"`, '</a>']
      : o.attrs
        ? [`<button type="button" ${o.attrs}`, '</button>']
        : ['<div', '</div>'];
    return `${debut} class="ligne${o.classe ? ' ' + o.classe : ''}"${o.choisie ? ' aria-selected="true"' : ''}>${o.gauche || ''}<span class="ligne__textes"><span class="ligne__titre">${esc(o.titre)}</span>${o.detail ? `<span class="ligne__detail">${esc(o.detail)}</span>` : ''}${o.alerte ? `<span class="ligne__detail" data-alerte>${esc(o.alerte)}</span>` : ''}</span>${o.fin || ''}${o.sans || !(o.href || o.attrs) ? '' : P('droite', 'ligne__chevron')}${bout}`;
  };
  B.bloc = (titre, detail, lignes, o = {}) =>
    Tris.bloc({ titre: esc(titre), detail: detail ? esc(detail) : '', lignes, alerte: o.alerte, classe: o.classe });
  /* une séance dans une liste ; sous : ce qui s'écrit sous l'heure */
  B.seance = (x, sous) => {
    const n = M.eleves(x.g).length;
    return B.ligne({
      href: '#/seance/' + encodeURIComponent(x.id),
      classe: x.annulee ? 'dj-ligne-annulee' : '',
      gauche: `<span class="tri-heure"><b>${esc(B.heure(x.h))}</b>${esc(sous || '')}</span>`,
      titre: x.g.name || 'Cours',
      detail: [x.annulee ? 'Annulée' : n === 1 ? x.g.sport : DJ.pluriel(n, 'élève'), x.lieu, x.club && x.club.name]
        .filter(Boolean)
        .join(', ')
    });
  };
  B.tuile = (nom, valeur, detail, o = {}) => {
    const dedans = `<span>${esc(nom)}</span><b>${esc(valeur)}</b><span${o.mieux ? ` data-ecart="${o.mieux}"` : ''}>${esc(detail || '')}</span>`;
    return o.attrs
      ? `<button class="dj-tuile${o.fonce ? ' dj-fonce' : ''}" type="button" ${o.attrs}>${dedans}</button>`
      : `<div class="dj-tuile${o.fonce ? ' dj-fonce' : ''}">${dedans}</div>`;
  };
  B.tuiles = html => `<div class="dj-tuiles">${html}</div>`;
  /* un tiret par séance : faites, puis posées, puis à poser */
  B.tirets = (n, faites, posees) =>
    n > 0 && n <= 24
      ? `<div class="dj-tirets" role="img" aria-label="${esc(`${DJ.pluriel(faites, 'séance faite', 'séances faites')} sur ${n}`)}">${Array.from(
          { length: n },
          (_, i) => `<i${i < faites ? ' data-faite' : i < faites + posees ? ' data-posee' : ''}></i>`
        ).join('')}</div>`
      : n
        ? Tris.barre((100 * faites) / n, (100 * posees) / n)
        : '';
  B.principal = (picto, nom, attrs) =>
    `<button class="bouton bouton--principal bouton--plein" type="button" ${attrs}>${P(picto)}<span class="bouton__nom">${esc(nom)}</span></button>`;
  B.principalLien = (picto, nom, href) =>
    `<a class="bouton bouton--principal bouton--plein" href="${esc(href)}">${P(picto)}<span class="bouton__nom">${esc(nom)}</span></a>`;
  /* un bouton posé sur une carte foncée */
  B.surFonce = (picto, nom, attrs) =>
    `<button class="dj-sur-fonce" type="button" ${attrs}>${P(picto)}<span>${esc(nom)}</span></button>`;
  B.surFoncePicto = (picto, nom, attrs) =>
    `<button class="dj-sur-fonce dj-sur-fonce--picto" type="button" ${attrs} aria-label="${esc(nom)}" title="${esc(nom)}">${P(picto)}</button>`;

  /* « séance 8 sur 10 » : le rang d'une séance dans le pack de l'élève, ou dans la formule du groupe */
  M.rang = x => {
    const lire = () => {
      const c = (x.g.cycles || []).find(y => (y.dates || []).includes(x.d));
      if (c) {
        const e = window.REGLES.cycleEtat(x.g, c, d => M.seance(x.g, d), DJ.auj()),
          s = e.seances.find(y => y.d === x.d);
        return s && s.num ? `séance ${s.num} sur ${e.prevues}` : '';
      }
      const l = M.eleves(x.g),
        r = l.length === 1 && M.reglements(l[0]).parSeance.get(M.idSeance(x.g, x.d));
      return r && r.a.t === 'pack' && +r.a.n ? `séance ${r.rang} sur ${r.a.n}` : '';
    };
    return x.club ? DJ.D.dans(x.club.id, lire) : lire();
  };
  /* ce qui manque à une séance passée : l'appel, puis le bilan (60 jours au plus) */
  M.manque = (x, k) => {
    if (x.d >= DJ.auj() || x.annulee || x.seule) return '';
    const p = M.presences(x);
    if (k ? !p[k] : !Object.keys(p).length) return 'Appel à faire';
    if ((k && p[k] !== 'P') || x.d < DJ.plus(DJ.auj(), -60)) return '';
    return x.s && x.s.recap ? '' : 'Bilan à écrire';
  };
})();
