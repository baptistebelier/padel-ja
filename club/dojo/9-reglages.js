/* Nouvelle /Dojo — dojo/9-reglages.js : Réglages (Figma « Réglages » 19:1171 et 20:2659).
   Une liste de rubriques ; sur ordinateur, la rubrique choisie s'ouvre à droite, au téléphone en page (vue djRg).
   Le contenu de chaque rubrique reste celui de l'ancienne page (cartes de coach/2-ecrans.js et coach/8-ui2.js), habillé
   par la passerelle : on le range seulement par rubrique, d'après le titre de chaque carte. */
(function () {
  const P = DJ.P,
    ancien = V.me,
    RUB = [
      ['profil', 'joueur', 'Profil'],
      ['clubs', 'club', 'Mes clubs'],
      ['agenda', 'agenda', 'Agenda et réservation'],
      ['offres', 'argent', 'Formules et tarifs'],
      ['notifs', 'cloche', 'Notifications'],
      ['look', 'oeil', 'Apparence'],
      ['compte', 'cadenas', 'Compte et offre'],
      ['histo', 'horloge', 'Historique']
    ],
    rubDe = titre =>
      /^Mes clubs$/.test(titre)
        ? 'clubs'
        : /^(Mes disponibilités|Mes outils de réservation|Mes vacances|Vacances des clubs)$/.test(titre)
          ? 'agenda'
          : /^(Formules et tarifs|Échelles techniques)$/.test(titre)
            ? 'offres'
            : /notifications/i.test(titre)
              ? 'notifs'
              : /^Apparence$/.test(titre)
                ? 'look'
                : /^(Mon compte|\/Dojo)/.test(titre)
                  ? 'compte'
                  : 'profil';
  /* les cartes de l'ancienne page, rangées par rubrique */
  function cartes() {
    const avant = S.meTab,
      out = {};
    ['profil', 'offres', 'agenda'].forEach(k => {
      S.meTab = k;
      const t = document.createElement('template');
      t.innerHTML = ancien();
      const boite = t.content.querySelector('.u2mebox');
      [...((boite && boite.children) || [])].forEach(el => {
        const h = el.querySelector('.coh2'),
          titre = h ? h.textContent.trim() : el.classList.contains('cohero') ? 'Profil' : '',
          r = el.classList.contains('copc') && /Mon offre/.test(el.textContent.slice(0, 40)) ? 'compte' : rubDe(titre);
        (out[r] = out[r] || []).push(el.outerHTML);
      });
    });
    S.meTab = avant;
    return out;
  }
  const resume = (k, C) => {
    if (k === 'clubs') return plural(coClubList().length, 'club');
    if (k === 'look') return { jour: 'Jour', nuit: 'Nuit' }[S.mode] || 'Automatique';
    if (k === 'offres')
      return plural(
        ((OFFRES && OFFRES.formules) || []).length +
          ((OFFRES && OFFRES.packs) || []).length +
          ((OFFRES && OFFRES.abos) || []).length,
        'formule'
      );
    if (k === 'agenda') return (coOf().resa || {}).on ? 'Page en ligne' : '';
    return '';
  };
  function contenu(k, C) {
    if (k === 'histo') return `<div class="dj-ancien dj-rubrique">${V.histo()}</div>`;
    let h = `<div class="dj-ancien dj-rubrique"><div class="coprof u2mebox dj-reglages__cartes">${(C[k] || []).join('') || DJ.etat('info', 'Rien à régler ici', '')}</div></div>`;
    if (k === 'compte')
      h += `<h3 class="dj-sous-titre">Zone risquée</h3><div class="dj-carte dj-danger-zone"><p class="t-corps-fort">${P('attention')}Supprimer mon compte</p><p class="t-petit t-second">Ton compte /RAM sert aussi à /Buvette et /Pista. Tes données sont effacées sous 30 jours.</p><button class="bouton bouton--danger bouton--plein" type="button" data-a="delAccount">${P('corbeille')}Supprimer mon compte</button></div>`;
    return h;
  }
  const menu = (sel, C) =>
    `<nav class="liste dj-reglages__menu" aria-label="Rubriques des réglages">${RUB.filter(
      ([k]) => k === 'histo' || k === 'compte' || (C[k] || []).length
    )
      .map(([k, p, n]) => {
        const r = resume(k, C);
        return `<a class="ligne" href="#" data-a="djRg" data-k="${k}"${k === sel ? ' aria-selected="true" aria-current="true"' : ''}><span class="dj-picto-ligne">${P(p)}</span><span class="ligne__textes"><span class="ligne__titre">${n}</span></span>${r ? `<span class="t-petit t-second">${r}</span>` : ''}${P('droite', 'ligne__chevron')}</a>`;
      })
      .join('')}</nav>`;
  A.djRg = d => {
    if (DJ.large()) {
      S.djRg = d.k;
      render(true);
    } else A.open({ v: 'djRg', id: d.k });
  };
  DJ.V.me = () => {
    const C = cartes();
    if (!DJ.large()) return `<div class="dj-page">${menu('', C)}</div>`;
    const sel = RUB.some(([k]) => k === S.djRg) ? S.djRg : 'profil',
      nom = RUB.find(([k]) => k === sel)[2];
    return `<div class="dj-page dj-eleves dj-reglages"><div class="dj-col dj-eleves__liste">${menu(sel, C)}</div><div class="dj-col"><h2 class="t-section dj-maj">${nom}</h2>${contenu(sel, C)}</div></div>`;
  };
  DJ.T.me = () => ['Réglages', svName(ME())];
  V.djRg = () => '';
  TITLES.djRg = id => [(RUB.find(([k]) => k === id) || [, , 'Réglages'])[2], ''];
  DJ.V.djRg = id => `<div class="dj-page">${contenu(id, cartes())}</div>`;
  DJ.T.djRg = id => [(RUB.find(([k]) => k === id) || [, , 'Réglages'])[2], 'Réglages'];
  render();
})();
