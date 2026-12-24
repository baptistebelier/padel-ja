/* Nouvelle /Buvette — buvette/formulaires.js : les briques de saisie communes aux feuilles et aux écrans
   (champ, liste déroulante, interrupteur, segments) et la lecture d'un formulaire.
   Tout s'appuie sur les composants du socle : rien n'est redessiné ici. */
(function () {
  const BV = window.BV,
    P = BV.P,
    esc = BV.esc;

  /* champ texte (ou zone de texte : o.long) avec son nom flottant */
  BV.champ = (nom, label, val = '', o = {}) =>
    `<label class="champ${o.long ? ' champ--long' : ''}"><span class="champ__boite"><span class="champ__contenu">${
      o.long
        ? `<textarea class="champ__saisie" name="${nom}" rows="${o.lignes || 3}" placeholder=" "${o.requis ? ' required' : ''}>${esc(val)}</textarea>`
        : `<input class="champ__saisie" name="${nom}" type="${o.type || 'text'}" value="${esc(val)}" placeholder=" "${o.requis ? ' required' : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}>`
    }<span class="champ__nom">${esc(label)}</span></span></span>${o.aide ? `<span class="champ__aide">${esc(o.aide)}</span>` : ''}</label>`;

  /* liste déroulante : options [[valeur, texte]] ; la valeur choisie se relit avec BV.lire */
  BV.choix = (nom, label, options, valeur) => {
    const sel = options.find(o => o[0] === valeur) || options[0] || ['', ''];
    return `<div class="deroulante champ" data-choix-nom="${nom}"><button class="deroulante__bouton champ__boite" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="champ__contenu"><input class="champ__saisie" value="${esc(sel[1])}" placeholder=" " readonly tabindex="-1" aria-label="${esc(label)}"><span class="champ__nom">${esc(label)}</span></span>${P('bas', 'deroulante__chevron')}</button><div class="deroulante__liste" role="listbox">${options
      .map(
        ([v, t]) =>
          `<button class="option" role="option" type="button" aria-selected="${v === sel[0]}" data-v="${esc(v)}">${esc(t)}${P('cocher')}</button>`
      )
      .join('')}</div></div>`;
  };

  /* interrupteur sur une ligne de réglage */
  BV.inter = (nom, label, allume, picto) =>
    `<label class="ligne-reglage">${picto ? P(picto) : ''}<span class="ligne-reglage__nom">${esc(label)}</span><span class="interrupteur"><input type="checkbox" role="switch" name="${nom}"${allume ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;

  /* segments (un seul choix) : options [[valeur, texte]] */
  BV.segments = (nom, label, options, valeur) =>
    `<div class="segments" role="radiogroup" aria-label="${esc(label)}" data-seg-nom="${nom}">${options
      .map(
        ([v, t]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${v === valeur}" data-valeur="${esc(v)}">${esc(t)}</button>`
      )
      .join('')}</div>`;

  /* relit tout ce qu'un formulaire contient : champs, listes, interrupteurs, segments, cases cochées (data-coche) */
  BV.lire = racine => {
    const o = {};
    racine.querySelectorAll('input[name], textarea[name]').forEach(i => {
      o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim();
    });
    racine.querySelectorAll('[data-choix-nom]').forEach(d => {
      const s = d.querySelector('.option[aria-selected="true"]');
      o[d.dataset.choixNom] = s ? s.dataset.v : '';
    });
    racine.querySelectorAll('[data-seg-nom]').forEach(g => {
      const s = g.querySelector('.segment[aria-checked="true"]');
      o[g.dataset.segNom] = s ? s.dataset.valeur : '';
    });
    racine.querySelectorAll('[data-coche-nom]').forEach(g => {
      o[g.dataset.cocheNom] = [...g.querySelectorAll('[aria-pressed="true"]')].map(b => b.dataset.v);
    });
    return o;
  };

  /* identifiant neuf, jamais en double entre deux appareils */
  BV.nouvelId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  /* « 19 h », « 18 h 30 » à partir de minutes */
  BV.heure = min => `${Math.floor(min / 60) % 24} h${min % 60 ? ' ' + String(min % 60).padStart(2, '0') : ''}`;
  /* « 240 € », « 99,50 € » */
  BV.euros = n => `${(Math.round((+n || 0) * 100) / 100).toLocaleString('fr-FR')} €`;
  /* « il y a 10 min », « Hier », « Lundi » */
  BV.depuis = at => {
    if (!at) return '';
    const min = Math.round((Date.now() - at) / 60000),
      j = BV.iso(new Date(at));
    if (min < 1) return 'À l’instant';
    if (min < 60) return `Il y a ${min} min`;
    if (j === BV.auj()) return `Il y a ${Math.round(min / 60)} h`;
    if (min < 6 * 24 * 60)
      return BV.quand(j) === BV.jourLong(j) ? BV.maj(BV.JOURS[new Date(at).getDay()]) : BV.quand(j);
    return BV.jourCourt(j);
  };
  /* heure d'un message : « 17 h 04 » aujourd'hui, sinon le jour */
  BV.moment = at => {
    if (!at) return '';
    const d = new Date(at);
    return BV.iso(d) === BV.auj() ? BV.heure(d.getHours() * 60 + d.getMinutes()) : BV.depuis(at);
  };
})();
