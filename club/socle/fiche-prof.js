/* Socle — la fiche d'un enseignant, partagée par /Buvette (ce que voit l'élève) et /Dojo (ce que règle l'enseignant).
   Figma 157:1526. La fiche publiée est member.pro : diplôme, année de début, sports, contact, tarifs, présentation. */
(function () {
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const FicheProf = {
    publiee: p => !!p && p.on !== undefined && p.on !== false,
    /* « Diplôme d'État, enseigne depuis 2014 » */
    phrase: p =>
      [p.dip, /^\d{4}$/.test(p.since || '') ? (p.dip ? 'enseigne' : 'Enseigne') + ' depuis ' + p.since : '']
        .filter(Boolean)
        .join(', '),
    ans: p => {
      const n = /^\d{4}$/.test(p.since || '') ? new Date().getFullYear() - p.since : 0;
      return n > 0 && n < 70 ? n : 0;
    },
    sports: p =>
      String(p.sports || '')
        .split(/[,;/]|\s+et\s+/)
        .map(x => x.trim())
        .filter(Boolean)
        .map(x => x.charAt(0).toUpperCase() + x.slice(1))
        .slice(0, 6),
    puces: l => (l.length ? `<div class="prof-puces">${l.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''),
    /* une adresse web sûre, avec ou sans « https:// » ; rien d'autre */
    web: u => {
      const x = String(u || '').trim();
      if (!x || /\s/.test(x)) return '';
      if (/^https?:\/\//i.test(x)) return x;
      return /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(x) ? 'https://' + x : '';
    },
    /* o : { nom, photo (adresse sûre), initiales, sous, outil (HTML sûr), centre } */
    affiche: o =>
      `<article class="prof-affiche"${o.centre ? ' data-centre' : ''}><span class="prof-affiche__photo">${o.photo ? `<img src="${esc(o.photo)}" alt="">` : `<span aria-hidden="true">${esc(o.initiales)}</span>`}${o.outil || ''}</span><span class="prof-affiche__marque">Enseignant</span><h2>${esc(o.nom)}</h2>${o.sous ? `<p>${esc(o.sous)}</p>` : ''}</article>`
  };
  window.FicheProf = FicheProf;
})();
