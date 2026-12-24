/* Socle /RAM — socle/tris.js : une présentation par façon de trier (maquettes Figma 111:2, validées le 24/12/2026).
   Les briques servent aux Élèves et aux Groupes (/Dojo) et aux Joueurs (/Pista) : le bouton à côté de la recherche, le
   volet « Trier », puis des blocs, un résumé, des barres, une échelle, un graphique ou un podium.
   Tout est rendu en texte ; les noms reçus doivent déjà être protégés (esc). */
(function () {
  const doc = document,
    P = (n, c) => window.Socle.picto(n, c ? 'picto ' + c : 'picto');

  /* la pilule foncée à côté de la recherche : elle dit le tri en cours */
  const bouton = ({ nom, label, attrs, nombre }) =>
    `<button class="tri-bouton" type="button" ${attrs} aria-label="${label}" title="${label}">${P('filtre')}<span>${nom}</span>${nombre ? `<b class="nombre">${nombre}</b>` : ''}</button>`;

  /* le volet : une ligne par façon de trier. La ligne active porte son sens : la toucher l'inverse. */
  const choix = l =>
    `<div class="liste" role="group" aria-label="Trier par">${l
      .map(
        x =>
          `<button class="ligne tri-choix" type="button" ${x.attrs} aria-pressed="${!!x.sens}">${P(x.picto)}<span class="ligne__textes"><span class="ligne__titre">${x.nom}</span><span class="ligne__detail">${x.detail}</span></span>${x.sens ? `<span class="tri-sens">${P('echange')}${x.sens}<span class="lecteur">, toucher pour inverser</span></span>` : ''}</button>`
      )
      .join('')}</div>`;

  const page = html => `<div class="repertoire tri"><div class="repertoire__liste">${html}</div></div>`;
  /* un bloc titré ; lignes = des « .ligne » */
  const bloc = ({ titre, detail, alerte, cle, lignes, classe }) =>
    `<section class="tri-bloc"${cle != null ? ` data-tri-cle="${cle}"` : ''}${alerte ? ' data-alerte' : ''}>${titre ? `<div class="tri-bloc__tete"><h2 class="repertoire__titre">${titre}</h2>${detail ? `<span>${detail}</span>` : ''}</div>` : ''}<div class="liste repertoire__bloc${classe ? ' ' + classe : ''}">${lignes}</div></section>`;
  /* [[valeur, nom, alerte]] */
  const resume = l =>
    `<div class="tri-resume">${l.map(([v, n, a]) => `<div${a ? ' data-alerte' : ''}><b>${v}</b><span>${n}</span></div>`).join('')}</div>`;
  const borne = x => Math.max(0, Math.min(100, x || 0));
  /* une part foncée, une part claire à la suite (en %) */
  const barre = (plein, clair) =>
    `<span class="tri-barre" aria-hidden="true"><i style="width:${borne(plein)}%"></i>${clair ? `<i data-clair style="width:${borne(clair)}%"></i>` : ''}</span>`;
  /* de a à b sur une échelle de 1 à max */
  const echelle = (a, b, max = 10) =>
    `<span class="tri-barre" aria-hidden="true"><i style="margin-left:${borne(((a - 1) / max) * 100)}%;width:${borne(((b - a + 1) / max) * 100)}%"></i></span>`;
  /* jour au-dessus du mois */
  const date = (j, mois) => `<span class="tri-date"><b>${j}</b><span>${mois}</span></span>`;
  /* rang d'un classement : deux valeurs égales, le même rang */
  const rangs = l => {
    const v = l.filter(x => x > 0).sort((a, b) => b - a);
    return x => (x > 0 ? v.indexOf(x) + 1 : '–');
  };

  /* un graphique en colonnes qui remplace l'alphabet : [{ cle, nom, n, label }] ; toucher une colonne y mène ;
     la première de la liste est foncée tant qu'on n'en a pas touché une autre */
  let vise = '';
  const colonnes = (l, premiere) => {
    const max = Math.max(...l.map(x => x.n)),
      ici = l.some(x => String(x.cle) === vise) ? vise : String(premiere);
    return `<div class="tri-colonnes" role="group" aria-label="Aller à un niveau">${l
      .map(
        x =>
          `<button type="button" data-tri-aller="${x.cle}"${String(x.cle) === ici ? ' data-ici' : ''} aria-label="${x.label}"><span>${x.n}</span><i style="height:${(0.25 + (2.25 * x.n) / max).toFixed(2)}rem"></i><b>${x.nom}</b></button>`
      )
      .join('')}</div>`;
  };
  doc.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tri-aller]');
    if (!b) return;
    vise = b.dataset.triAller;
    b.parentElement.querySelectorAll('[data-ici]').forEach(x => delete x.dataset.ici);
    b.dataset.ici = '';
    const cible = b.closest('.tri').querySelector(`[data-tri-cle="${CSS.escape(vise)}"]`);
    if (cible)
      cible.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
  });

  /* le podium : [premier, deuxième, troisième] = { href, avatar, nom, valeur } */
  const podium = l =>
    `<div class="tri-podium">${[1, 0, 2]
      .filter(i => l[i])
      .map(
        i =>
          `<a href="${l[i].href}" data-place="${i + 1}" aria-label="${l[i].label}">${l[i].avatar}<span class="tri-podium__nom">${l[i].nom}</span><span class="tri-podium__marche"><b>${i + 1}</b><span>${l[i].valeur}</span></span></a>`
      )
      .join('')}</div>`;

  /* « Hier », « Mardi », « Il y a 6 semaines » : d = date du jour noté, auj = aujourd'hui (AAAA-MM-JJ) */
  const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const enJours = (d, auj) => Math.round((Date.parse(auj + 'T12:00:00Z') - Date.parse(d + 'T12:00:00Z')) / 864e5);
  const ilYA = (d, auj) => {
    const n = enJours(d, auj);
    if (n < 1) return 'Aujourd’hui';
    if (n === 1) return 'Hier';
    if (n < 7) return JOURS[new Date(d + 'T12:00:00Z').getUTCDay()];
    if (n < 60) return n < 14 ? 'Il y a 1 semaine' : `Il y a ${Math.floor(n / 7)} semaines`;
    return n < 730 ? `Il y a ${Math.floor(n / 30.4)} mois` : `Il y a ${Math.floor(n / 365)} ans`;
  };

  window.Tris = { bouton, choix, page, bloc, resume, barre, echelle, date, rangs, colonnes, podium, ilYA, enJours };
})();
