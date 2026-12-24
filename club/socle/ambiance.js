/* Socle /RAM — ambiance.js : le fond de l'appli, choisi dans les réglages.
   Un motif ton sur ton (pointillés, quadrillage, pictos…) et, par-dessus, des effets aux couleurs de l'appli.
   Le choix est gardé sur l'appareil, par appli. Les couches passent derrière tout le reste et ne reçoivent aucun
   toucher. À 100 %, elles restent discrètes : les plafonds sont dans ambiance.css, et un essai d'écran vérifie que
   le texte reste lisible avec tout allumé. API : window.Ambiance.reglages() renvoie les cartes à poser dans l'écran. */
(function () {
  const doc = document,
    cle = (doc.documentElement.dataset.app || 'ram') + '-ambiance',
    P = nom => window.Socle.picto(nom);

  /* ---------- les motifs : une tuile SVG qui se répète, en noir (elle sert de masque) ---------- */
  const tuile = (l, h, dedans) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">${dedans}</svg>`;
    return { l, h, url: `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")` };
  };
  const trait = (d, e = 1.5) => `<path d="${d}" stroke-width="${e}"/>`;
  /* des pictos du socle semés dans la tuile : [nom, x, y, angle] */
  const semis = (l, h, items) =>
    tuile(
      l,
      h,
      items
        .map(
          ([nom, x, y, a]) =>
            `<g transform="translate(${x} ${y}) rotate(${a}) scale(1.4) translate(-12 -12)">${((window.SoclePictos || {})[nom] || []).map(d => trait(d, 1.3)).join('')}</g>`
        )
        .join('')
    );
  const balle = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke-width="1.6"/>` +
    trait(`M${x - r * 0.8} ${y - r * 0.6}Q${x} ${y} ${x - r * 0.8} ${y + r * 0.6}`) +
    trait(`M${x + r * 0.8} ${y - r * 0.6}Q${x} ${y} ${x + r * 0.8} ${y + r * 0.6}`);
  const MOTIFS = {
    points: ['Pointillés', () => tuile(20, 20, '<circle cx="10" cy="10" r="1.7" fill="#000" stroke="none"/>')],
    quadrillage: ['Quadrillage', () => tuile(32, 32, trait('M0 .5H32M.5 0V32', 1))],
    diagonales: ['Diagonales', () => tuile(16, 16, trait('M-4 4L4 -4M0 16L16 0M12 20L20 12', 1.2))],
    croix: ['Croix', () => tuile(36, 36, trait('M9 5V13M5 9H13M27 23V31M23 27H31'))],
    vagues: ['Vagues', () => tuile(48, 20, trait('M-12 10Q0 0 12 10T36 10T60 10'))],
    chevrons: ['Chevrons', () => tuile(32, 18, trait('M-8 13L0 5L8 13L16 5L24 13L32 5L40 13'))],
    terrains: [
      'Terrains',
      () => tuile(96, 120, trait('M12 12H60V84H12ZM12 48H60M12 30H60M12 66H60M36 30V66') + balle(78, 102, 6))
    ],
    balles: ['Balles', () => tuile(80, 80, balle(20, 20, 9) + balle(60, 60, 9))],
    pictos: [
      'Pictos',
      () =>
        semis(220, 220, [
          ['coup-droit', 32, 34, -15],
          ['terrain', 104, 28, 12],
          ['coup-jambes', 180, 44, -8],
          ['coup-smash', 66, 100, 10],
          ['agenda', 144, 104, -12],
          ['coup-revers', 32, 172, 8],
          ['cloche', 106, 176, -10],
          ['coup-echange', 182, 170, 14]
        ])
    ]
  };
  const faits = {};
  const motif = id => (faits[id] = faits[id] || MOTIFS[id][1]());

  /* ---------- les effets : dessinés dans ambiance.css, cumulables ---------- */
  const EFFETS = {
    degrade: 'Dégradé',
    halos: 'Halos de couleur',
    aurore: 'Aurore',
    lueur: 'Lumière du haut',
    vignette: 'Bords assombris',
    grain: 'Grain de papier'
  };

  /* ---------- le choix gardé sur l'appareil ---------- */
  const borne = v => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 60);
  function lire() {
    let v = {};
    try {
      v = JSON.parse(localStorage.getItem(cle) || '{}') || {};
    } catch (e) {
      /* stockage interdit ou abîmé : fond uni */
    }
    const f = v.fond || {},
      e = v.effets || {};
    return {
      fond: { on: !!f.on, id: MOTIFS[f.id] ? f.id : 'points', force: borne(f.force) },
      effets: Object.fromEntries(
        Object.keys(EFFETS).map(k => [k, { on: !!(e[k] || {}).on, force: borne((e[k] || {}).force) }])
      )
    };
  }
  const S = lire();
  function garder() {
    try {
      localStorage.setItem(cle, JSON.stringify(S));
    } catch (e) {
      /* le choix vaut pour cette visite */
    }
  }

  /* ---------- les couches, derrière la page ---------- */
  const fond = () => {
    const el = doc.createElement('div');
    el.className = 'ambiance';
    el.setAttribute('aria-hidden', 'true');
    return el;
  };
  function appliquer() {
    if (!doc.body) return;
    let page = doc.querySelector('body > .ambiance');
    if (!page) doc.body.prepend((page = fond()));
    peindre(page);
    // l'effaceur de l'en-tête : le même arrière-plan, au même endroit. Ce qui passe dessous disparaît, sans fond ajouté
    const appli = doc.querySelector('.dj, .pi, .bv');
    if (!appli) return;
    let copie = appli.querySelector(':scope > .effaceur > .ambiance');
    if (!copie) {
      const e = doc.createElement('div');
      e.className = 'effaceur';
      e.append((copie = fond()));
      appli.append(e);
    }
    peindre(copie);
  }
  function peindre(racine) {
    const couche = (nom, c) => {
      let el = racine.querySelector('.ambiance__' + nom);
      if (!c.on) {
        if (el) el.remove();
        return null;
      }
      if (!el) {
        el = doc.createElement('div');
        el.className = 'ambiance__couche ambiance__' + nom;
        racine.append(el);
      }
      el.style.setProperty('--force', c.force / 100);
      return el;
    };
    const f = couche('motif', S.fond);
    if (f) {
      const m = motif(S.fond.id);
      f.style.setProperty('--motif', m.url);
      f.style.setProperty('--motif-taille', `${m.l}px ${m.h}px`);
    }
    // plusieurs effets de couleur ensemble se partagent la place : leur somme reste discrète
    const n = ['degrade', 'halos', 'aurore', 'lueur'].filter(k => S.effets[k].on).length;
    racine.style.setProperty('--partage', n > 1 ? (1 / n ** 0.8).toFixed(2) : 1);
    Object.keys(EFFETS).forEach(k => couche(k, S.effets[k]));
  }

  /* ---------- les réglages ---------- */
  const inter = (id, nom, on) =>
    `<label class="ligne-reglage"><span class="ligne-reglage__nom">${nom}</span><span class="interrupteur"><input type="checkbox" role="switch" data-ambiance-inter="${id}"${on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
  const reglette = (id, nom, v) =>
    `<label class="reglette"><span class="reglette__tete"><span>Visibilité</span><output>${v} %</output></span><input type="range" min="0" max="100" step="5" value="${v}" style="--v:${v}%" data-ambiance-force="${id}" aria-label="Visibilité : ${nom}" aria-valuetext="${v} %"></label>`;
  const suite = (id, on, dedans) =>
    `<div class="ambiance-reglages__suite" data-ambiance-suite="${id}"${on ? '' : ' hidden'}>${dedans}</div>`;
  const vignette = ([id, [nom]]) => {
    const m = motif(id),
      z = Math.max(0.5, Math.min(1, 72 / m.h)); // l'aperçu montre au moins une tuile
    return `<button class="ambiance-tuile" type="button" role="radio" aria-checked="${S.fond.id === id}" data-ambiance-motif="${id}"><span class="ambiance-tuile__vue" style='--motif:${m.url};--motif-taille:${m.l * z}px ${m.h * z}px'></span><span class="ambiance-tuile__nom">${nom}${P('cocher')}</span></button>`;
  };
  const reglages = () => `<div class="ambiance-reglages">
    <h3 class="reglages__nom">Motif</h3><section class="reglages__groupe" aria-label="Motif">${inter('fond', 'Motif en arrière-plan', S.fond.on)}${suite(
      'fond',
      S.fond.on,
      `<div class="ambiance-choix" role="radiogroup" aria-label="Motif">${Object.entries(MOTIFS).map(vignette).join('')}</div>${reglette('fond', 'motif', S.fond.force)}`
    )}</section>
    <h3 class="reglages__nom">Effets</h3><section class="reglages__groupe" aria-label="Effets">${Object.entries(EFFETS)
      .map(
        ([id, nom]) =>
          `<div class="ambiance-effet">${inter(id, nom, S.effets[id].on)}${suite(id, S.effets[id].on, reglette(id, nom, S.effets[id].force))}</div>`
      )
      .join('')}</section>
    <p class="t-petit t-second">Ces choix restent sur cet appareil.</p>
  </div>`;

  const cible = id => (id === 'fond' ? S.fond : S.effets[id]);
  const changer = () => {
    garder();
    appliquer();
  };
  doc.addEventListener('change', ev => {
    const id = ev.target.dataset && ev.target.dataset.ambianceInter;
    if (!id) return;
    cible(id).on = ev.target.checked;
    doc.querySelectorAll(`[data-ambiance-suite="${id}"]`).forEach(el => (el.hidden = !ev.target.checked));
    changer();
  });
  doc.addEventListener('input', ev => {
    const el = ev.target,
      id = el.dataset && el.dataset.ambianceForce;
    if (!id) return;
    const v = (cible(id).force = borne(+el.value));
    el.style.setProperty('--v', v + '%');
    el.setAttribute('aria-valuetext', v + ' %');
    el.closest('.reglette').querySelector('output').textContent = v + ' %';
    changer();
  });
  doc.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ambiance-motif]');
    if (!b) return;
    S.fond.id = b.dataset.ambianceMotif;
    b.parentElement
      .querySelectorAll('[data-ambiance-motif]')
      .forEach(x => x.setAttribute('aria-checked', String(x === b)));
    changer();
  });

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', appliquer);
  else appliquer();
  window.Ambiance = { reglages, etat: S, appliquer };
})();
