/* Petits mouvements communs à /Buvette, /Dojo et /Pista (lot V4 de l'audit, 15/12/2026).
   1. Chiffres qui roulent (règle 21).
   2. Indicateur d'onglet qui glisse (règle 2) : segments et barres d'onglets du haut.
   Les applis redessinent leurs écrans d'un bloc : on ne peut pas animer « l'ancien » élément, il n'existe plus.

   1. Chiffres qui roulent.
   Les applis redessinent leurs écrans d'un bloc : un compteur est donc un nouvel élément à chaque fois. On retient la
   dernière valeur de chaque compteur sous une clé (le texte de son voisinage, sans les chiffres) ; quand un compteur
   reparaît avec une autre valeur, le nouveau chiffre arrive en roulant : par le bas s'il monte, par le haut s'il baisse.
   Rien au premier affichage, rien avec « réduire les animations ». */
(function () {
  'use strict';
  if (window.__ramChiffres) return;
  window.__ramChiffres = true;
  const SEL = [
    '.stats b',
    '.kpi b',
    '.spchif b',
    '.tabs .cnt',
    '.cnt',
    '.un',
    '.r-pastille',
    '.vs .n',
    '.tscore',
    '.likes b',
    '.cowj',
    '[data-chiffre]'
  ].join(',');
  const vus = new Map();
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const nombre = t => {
    const m = /-?\d+(?:[.,]\d+)?/.exec(t.replace(/\s/g, ''));
    return m ? parseFloat(m[0].replace(',', '.')) : null;
  };
  const cle = el => {
    const p = el.closest('[data-k], [data-id], [data-a], [data-t], li, .kpi, .card, section') || el.parentElement;
    const id =
      p &&
      (p.getAttribute('data-k') || p.getAttribute('data-id') || p.getAttribute('data-a') || p.getAttribute('data-t'));
    const voisinage = ((p && p.textContent) || '')
      .replace(/[\d\s.,:/%-]+/g, ' ')
      .trim()
      .slice(0, 80);
    return (id || '') + '|' + el.className + '|' + voisinage;
  };
  function regarde(el) {
    if (!el.isConnected || !el.textContent) return;
    const v = nombre(el.textContent);
    if (v === null) return;
    const k = cle(el);
    const avant = vus.get(k);
    vus.set(k, v);
    if (avant === undefined || avant === v || calme.matches || !el.animate) return;
    const sens = v > avant ? 1 : -1;
    // un élément en ligne ne se déplace pas : il passe en bloc en ligne, sans changer sa place dans le texte
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
    el.animate(
      [
        { transform: `translateY(${0.55 * sens}em)`, opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    );
  }
  /* 2. Indicateur qui glisse. Pour chaque barre (repérée par ses libellés), on retient la place de l'onglet actif.
     Quand l'actif change, un fantôme de sa couleur part de l'ancienne place et glisse sous les libellés jusqu'à la
     nouvelle ; le fond du nouvel actif apparaît à l'arrivée. Les intercalaires (data-onglets) et la barre du bas, qui
     ont leur propre mouvement, ne sont pas concernés. */
  const BARRES = '.seg, .r-tabs, .plan-modes, [role="tablist"]:not([data-onglets]):not(.r-rail):not(#tabs)';
  const ACTIF = ':scope > :is(.on, [aria-selected="true"], [aria-pressed="true"], [aria-current="page"])';
  const places = new Map();
  const cleBarre = b =>
    b.className +
    '|' +
    [...b.children]
      .filter(c => !c.hasAttribute('data-fantome'))
      .map(c => (c.textContent || '').trim().slice(0, 24))
      .join('/');
  function barre(b) {
    if (!b.isConnected || b.closest('[data-onglets]')) return;
    const a = b.querySelector(ACTIF);
    if (!a) return;
    const k = cleBarre(b);
    const rb = b.getBoundingClientRect();
    const ra = a.getBoundingClientRect();
    const ici = {
      x: ra.left - rb.left + b.scrollLeft,
      y: ra.top - rb.top,
      w: ra.width,
      h: ra.height,
      n: [...b.children].filter(c => !c.hasAttribute('data-fantome')).indexOf(a)
    };
    const avant = places.get(k);
    places.set(k, ici);
    if (!avant || avant.n === ici.n || calme.matches || !ra.width || !b.animate) return;
    const st = getComputedStyle(a);
    const fond = st.backgroundColor;
    if (!fond || fond === 'transparent' || /rgba\(.*,\s*0\)$/.test(fond)) return;
    const g = document.createElement('span');
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('data-fantome', '');
    g.style.cssText = `position:absolute;left:0;top:0;width:${ici.w}px;height:${ici.h}px;background:${fond};border-radius:${st.borderRadius};z-index:-1;pointer-events:none;transform:translate(${ici.x}px,${ici.y}px)`;
    const pos = b.style.position,
      iso = b.style.isolation;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.style.isolation = 'isolate';
    b.prepend(g);
    const fin = () => {
      g.remove();
      b.style.position = pos;
      b.style.isolation = iso;
    };
    a.animate(
      [{ backgroundColor: 'transparent' }, { backgroundColor: 'transparent', offset: 0.85 }, { backgroundColor: fond }],
      { duration: 300 }
    );
    g.animate(
      [
        { transform: `translate(${avant.x}px,${avant.y}px)`, width: avant.w + 'px', height: avant.h + 'px' },
        { transform: `translate(${ici.x}px,${ici.y}px)`, width: ici.w + 'px', height: ici.h + 'px' }
      ],
      { duration: 300, easing: 'cubic-bezier(.3, 1.25, .5, 1)' }
    ).onfinish = fin;
    setTimeout(fin, 600);
  }
  /* 3. Cascade (règles 12 et 15) : à l'arrivée sur un nouvel écran, les 8 premières cartes visibles montent l'une
     après l'autre (40 ms d'écart, 280 ms chacune). Seulement au changement d'écran, jamais à un simple rafraîchissement. */
  const CARTES = '.card, .r-card, .post, .bvclubh, .r-hero, .hero-t, .kpi, .tpl';
  window.ramCascade = racine => {
    if (calme.matches || !racine) return;
    const h = innerHeight,
      // bas de chaque barre d'onglets visible : une boîte qui y commence y est collée, elle ne bouge pas
      barres = [...document.querySelectorAll('[role="tablist"], [data-onglets], .r-itabs, .r-tabs, .seg')]
        .map(b => b.getBoundingClientRect())
        .filter(r => r.height);
    let i = 0;
    for (const c of racine.querySelectorAll(CARTES)) {
      if (i >= 8) break;
      if (c.parentElement.closest(CARTES)) continue;
      // jamais une boîte collée sous ses intercalaires (elle s'en détacherait), ni ce qui reste collé en haut
      const prec = c.previousElementSibling;
      if (
        c.closest('[data-ong-boite], [data-onglets]') ||
        (prec && prec.matches('[role="tablist"], [data-onglets], .r-itabs, .r-tabs, .seg')) ||
        getComputedStyle(c).position === 'sticky'
      )
        continue;
      const r = c.getBoundingClientRect();
      if (!r.height || r.top > h || r.bottom < 0) continue;
      if (barres.some(t => Math.abs(r.top - t.bottom) < 6 && r.left < t.right && r.right > t.left)) continue;
      c.animate(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' }
        ],
        {
          duration: 280,
          delay: i++ * 40,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          fill: 'backwards'
        }
      );
    }
  };
  /* 4. Suppression qui garde sa place (règles 2 et 19) : l'élément s'efface sans bouger (200 ms), puis l'espace se
     referme (200 ms) ; alors seulement la donnée est retirée et l'écran redessiné (« fait »). Rien ne remonte sous le
     doigt pendant l'effacement. « Annuler » fait revenir l'élément à sa place en s'ouvrant (ramRevient).
     « ou » : sélecteur d'un élément à l'intérieur du bloc à retirer (souvent [data-id="…"]). */
  const BLOC = '.post, .tbcarte, .card, .r-card, .item, .r-row, li, article, tr';
  const trouve = ou => {
    const e = ou && document.querySelector('#main ' + ou + ', main ' + ou);
    return e && (e.closest(BLOC) || e);
  };
  let dernier = null;
  window.ramRetire = (ou, fait) => {
    const el = trouve(ou);
    dernier = ou;
    let fini = false;
    const une = () => {
      if (!fini) ((fini = true), fait());
    };
    if (!el || calme.matches || !el.animate) return une();
    el.style.pointerEvents = 'none';
    el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 200,
      easing: 'cubic-bezier(.4, 0, .9, .6)',
      fill: 'forwards'
    }).onfinish = () => {
      const st = getComputedStyle(el);
      el.style.overflow = 'hidden';
      el.animate(
        [
          {
            height: el.offsetHeight + 'px',
            marginTop: st.marginTop,
            marginBottom: st.marginBottom,
            paddingTop: st.paddingTop,
            paddingBottom: st.paddingBottom,
            opacity: 0
          },
          { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
        ],
        { duration: 200, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'forwards' }
      ).onfinish = une;
    };
    setTimeout(une, 700);
  };
  window.ramRevient = () => {
    const el = trouve(dernier);
    dernier = null;
    if (!el || calme.matches || !el.animate) return;
    const h = el.offsetHeight;
    el.animate(
      [
        { height: '0px', opacity: 0, overflow: 'hidden' },
        { height: h + 'px', opacity: 0, overflow: 'hidden', offset: 0.5 },
        { height: h + 'px', opacity: 1, overflow: 'hidden' }
      ],
      { duration: 400, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    );
  };
  /* 5. Les éléments qui changent de place glissent (règle 2, tri animé) : avant de redessiner, on note la place de
     chaque bloc repéré par une clé (data-id, data-tbc, data-k…) ; après, chaque bloc retrouvé ailleurs part de son
     ancienne place et glisse jusqu'à la nouvelle (300 ms). Seulement à l'écran, 120 blocs au plus.
     Usage : const p = ramAvant(racine); …redessiner…; ramApres(racine, p). ramFlip(racine, faire) fait les deux. */
  const CLES = '[data-id], [data-tbc], [data-k], [data-pid], [data-pair]';
  const cleDe = e => {
    for (const a of ['data-tbc', 'data-pid', 'data-pair', 'data-k', 'data-id'])
      if (e.hasAttribute(a)) return a + '=' + e.getAttribute(a);
    return '';
  };
  const blocs = racine => {
    const m = new Map();
    if (!racine) return m;
    let n = 0;
    for (const e of racine.querySelectorAll(CLES)) {
      if (n > 120) break;
      const b = e.closest(BLOC) || e;
      if (!racine.contains(b) || b === racine) continue;
      const k = cleDe(e);
      if (!k || m.has(k)) continue;
      // une même clé sur deux blocs différents (bouton « … » et ligne) : on garde le premier, le plus extérieur
      n++;
      m.set(k, b);
    }
    return m;
  };
  // place dans le contenu de la racine (indépendante du défilement, que l'écran ne rétablit qu'ensuite)
  const place = (racine, b) => {
    const r = b.getBoundingClientRect(),
      o = racine.getBoundingClientRect();
    return { x: r.left - o.left + racine.scrollLeft, y: r.top - o.top + racine.scrollTop, h: r.height };
  };
  window.ramAvant = racine => {
    if (calme.matches || !racine) return null;
    const p = new Map(),
      h = innerHeight;
    blocs(racine).forEach((b, k) => {
      const r = b.getBoundingClientRect();
      if (r.height && r.bottom > -h && r.top < 2 * h) p.set(k, place(racine, b));
    });
    return p;
  };
  window.ramApres = (racine, p) => {
    if (!p || !p.size || calme.matches) return;
    const ONG = '[role="tablist"], [data-onglets], .r-itabs, .r-tabs, .seg',
      barres = [...racine.querySelectorAll(ONG), ...document.querySelectorAll('#subnav ' + '.seg')].map(x =>
        x.getBoundingClientRect()
      ),
      // une barre d'onglets et la boîte collée dessous ne glissent jamais (elles se décolleraient)
      colle = b =>
        b.matches(ONG) ||
        b.querySelector(ONG) ||
        b.closest(ONG) ||
        (r => barres.some(t => Math.abs(r.top - t.bottom) < 6))(b.getBoundingClientRect());
    const vus = new Set(),
      partis = new Map(); // bloc qui glisse → son décalage, que ses enfants n'ont pas à refaire
    blocs(racine).forEach((b, k) => {
      const a = p.get(k);
      if (!a || vus.has(b)) return;
      vus.add(b);
      if (colle(b)) return;
      const n = place(racine, b);
      let dx = a.x - n.x,
        dy = a.y - n.y;
      partis.forEach((d, o) => {
        if (o !== b && o.contains(b)) ((dx -= d.dx), (dy -= d.dy));
      });
      if ((Math.abs(dx) < 2 && Math.abs(dy) < 2) || Math.abs(dy) > innerHeight || !n.h) return;
      partis.set(b, { dx, dy });
      b.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        duration: 300,
        easing: 'cubic-bezier(.22, 1, .36, 1)'
      });
    });
  };
  window.ramFlip = (racine, faire) => {
    const p = window.ramAvant(racine);
    faire();
    window.ramApres(racine, p);
  };
  /* 6. Petits retours (règle 2, icônes et cases) : la case cochée rebondit, le bouton qu'on allume (favori, j'aime,
     suivre… : aria-pressed) fait sauter son picto. Seulement après un geste, jamais quand l'écran se redessine. */
  const vient = e => {
    if (!e || calme.matches) return;
    e.classList.remove('vient');
    void e.offsetWidth;
    e.classList.add('vient');
    setTimeout(() => e.classList.remove('vient'), 500);
  };
  document.addEventListener('change', e => {
    if (e.target.matches && e.target.matches('input[type=checkbox], input[type=radio]') && e.target.checked)
      vient(e.target);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[aria-pressed]');
    if (!b) return;
    const k = ['data-a', 'data-id', 'data-t', 'aria-label'].map(a => b.getAttribute(a) || '').join('|');
    // l'écran se redessine souvent juste après : on retrouve le même bouton
    setTimeout(() => {
      const c = b.isConnected
        ? b
        : [...document.querySelectorAll('[aria-pressed]')].find(
            x => ['data-a', 'data-id', 'data-t', 'aria-label'].map(a => x.getAttribute(a) || '').join('|') === k
          );
      if (c && c.getAttribute('aria-pressed') === 'true') vient(c);
    }, 30);
  });
  /* 7. Fiche qui s'ouvre depuis sa place (règle 2) : la fenêtre ou le panneau part du bloc qu'on vient de toucher
     (sa place et sa taille) et s'agrandit jusqu'à sa place à lui (340 ms). Sans geste récent (moins de 0,8 s), rien :
     l'entrée habituelle joue. /Buvette et /Dojo : sheet() appelle ramDepuis ; /Pista : fenêtres .modal / .pmodal. */
  let touche = null;
  document.addEventListener(
    'pointerdown',
    e => {
      const b = e.target.closest && e.target.closest(BLOC + ', button, a, [data-a], [role=button]');
      if (b) touche = { r: b.getBoundingClientRect(), t: Date.now() };
    },
    true
  );
  window.ramDepuis = el => {
    const t = touche;
    touche = null;
    if (!t || Date.now() - t.t > 800 || calme.matches || !el || !el.animate) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !t.r.width) return false;
    // un panneau collé au bas de l'écran monte depuis le bord (son entrée habituelle) : seule une fenêtre posée au
    // milieu part du bouton touché
    if (r.bottom >= innerHeight - 4) return false;
    const sx = Math.min(1, Math.max(0.15, t.r.width / r.width)),
      sy = Math.min(1, Math.max(0.08, t.r.height / r.height)),
      dx = t.r.left + t.r.width / 2 - (r.left + r.width / 2),
      dy = t.r.top + t.r.height / 2 - (r.top + r.height / 2);
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.3 },
        { opacity: 1, offset: 0.45 },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 340, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    );
    return true;
  };
  // /Pista : une fenêtre qui apparaît (attribut hidden retiré)
  new MutationObserver(ms => {
    for (const m of ms) {
      const f = m.target;
      if (f.hidden || !f.matches || !f.matches('.modal:not(.ps-side), .pmodal')) continue; // le panneau de côté glisse déjà depuis le bord
      const box = f.querySelector('.modal-box, .pmodal-box');
      if (box) window.ramDepuis(box);
    }
  }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
  /* 8. Ordinateur seulement (souris) : le bouton principal suit un peu la souris (aimant, 4 px au plus, propriété
     translate pour ne pas toucher à l'appui) ; un halo doux suit le curseur sur les boutons pleins et les tuiles ; un
     bouton fait d'un seul picto déplie son nom au survol, dans une bulle posée par-dessus (rien ne pousse ses voisins). */
  const souris = matchMedia('(hover: hover) and (pointer: fine)');
  const AIMANT = '.btn:not(.ghost):not(.sm), .r-btn--pri, .r-btn:not(.r-btn--sec):not(.r-btn--ghost), button.primary';
  const HALO = AIMANT + ', .tile, .r-tile';
  let bulle = null,
    bulleT = 0;
  const seulPicto = b =>
    b.matches('button, a, [role=button]') &&
    b.querySelector('svg') &&
    !(b.textContent || '').trim() &&
    (b.getAttribute('aria-label') || b.title);
  document.addEventListener('pointermove', e => {
    if (!souris.matches || calme.matches || e.pointerType !== 'mouse') return;
    const a = e.target.closest && e.target.closest(AIMANT);
    if (a && !a.disabled) {
      const r = a.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      a.style.translate = `${(x * 6).toFixed(1)}px ${(y * 4).toFixed(1)}px`;
      a.dataset.aimant = '';
    }
    const h = e.target.closest && e.target.closest(HALO);
    if (h) {
      const r = h.getBoundingClientRect();
      h.style.setProperty('--hx', e.clientX - r.left + 'px');
      h.style.setProperty('--hy', e.clientY - r.top + 'px');
      if (!h.hasAttribute('data-halo') && getComputedStyle(h).backgroundImage === 'none')
        h.setAttribute('data-halo', '');
    }
  });
  document.addEventListener('pointerout', e => {
    const a = e.target.closest && e.target.closest('[data-aimant]');
    if (a && !a.contains(e.relatedTarget)) {
      // il revient à sa place en douceur (petit ressort)
      const de = a.style.translate;
      a.style.translate = '';
      delete a.dataset.aimant;
      if (de && a.animate)
        a.animate([{ translate: de }, { translate: '0px 0px' }], {
          duration: 260,
          easing: 'cubic-bezier(.3, 1.45, .5, 1)'
        });
    }
    const h = e.target.closest && e.target.closest('[data-halo]');
    if (h && !h.contains(e.relatedTarget)) h.removeAttribute('data-halo');
    const p = e.target.closest && e.target.closest('button, a, [role=button]');
    if (p && bulle && !p.contains(e.relatedTarget)) {
      clearTimeout(bulleT);
      bulle.remove();
      bulle = null;
    }
  });
  document.addEventListener('pointerover', e => {
    if (!souris.matches || e.pointerType !== 'mouse') return;
    const b = e.target.closest && e.target.closest('button, a, [role=button]');
    if (!b || !seulPicto(b) || (bulle && bulle._de === b)) return;
    clearTimeout(bulleT);
    bulleT = setTimeout(() => {
      if (!b.isConnected || !b.matches(':hover')) return;
      if (bulle) bulle.remove();
      bulle = document.createElement('span');
      bulle._de = b;
      bulle.className = 'ram-bulle';
      bulle.setAttribute('aria-hidden', 'true');
      bulle.textContent = b.getAttribute('aria-label') || b.title;
      document.body.appendChild(bulle);
      const r = b.getBoundingClientRect(),
        w = bulle.offsetWidth,
        bas = r.bottom + 8 + bulle.offsetHeight < innerHeight;
      bulle.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
      bulle.style.top = (bas ? r.bottom + 8 : r.top - 8 - bulle.offsetHeight) + 'px';
      bulle.style.transformOrigin = `${r.left + r.width / 2 - parseFloat(bulle.style.left)}px ${bas ? 0 : '100%'}`;
    }, 350);
  });
  addEventListener('scroll', () => bulle && (bulle.remove(), (bulle = null)), true);
  /* 9. Thème révélé depuis le point touché (règle 8) : le nouveau thème s'ouvre en cercle à partir du doigt ou de la
     souris (480 ms, View Transitions). Sans cette fonction du navigateur, ou avec « réduire les animations » : direct. */
  let pt = null;
  document.addEventListener('pointerdown', e => (pt = { x: e.clientX, y: e.clientY }), true);
  window.ramRevele = fn => {
    if (!document.startViewTransition || calme.matches) return fn();
    const x = pt ? pt.x : innerWidth / 2,
      y = pt ? pt.y : innerHeight / 2,
      R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
      h = document.documentElement;
    h.classList.add('ram-revele');
    const vt = document.startViewTransition(fn);
    vt.ready
      .then(() =>
        h.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
          { duration: 480, easing: 'cubic-bezier(.22, 1, .36, 1)', pseudoElement: '::view-transition-new(root)' }
        )
      )
      .catch(() => {});
    vt.finished.finally(() => h.classList.remove('ram-revele'));
  };
  if (window.UITheme && window.UITheme.toggle) {
    const t = window.UITheme.toggle.bind(window.UITheme);
    window.UITheme.toggle = () => window.ramRevele(t);
  }
  /* 10. Règle 8, le reste.
     a. Critères validés pendant la frappe : un champ obligatoire ou à format (e-mail, longueur, motif) dit s'il est bon
        dès qu'on l'a quitté une fois, puis à chaque frappe (aria-invalid ; trait vert discret quand c'est bon).
     b. Barre d'actions de la sélection (.promo-bar…) : elle monte en douceur quand elle apparaît.
     c. État vide : quand une liste devient vide, l'état vide arrive en douceur (pas au premier affichage).
     d. Gerbe de confettis (ramBurst) pour /Pista : clôture du tournoi, vainqueur d'un match.
     e. /Pista au téléphone : tirer en haut ou en bas de la page la fait s'étirer un peu puis revenir (élastique). */
  const aVerifier = e =>
    e.matches &&
    e.matches('input, textarea, select') &&
    e.willValidate &&
    (e.required ||
      e.pattern ||
      e.minLength > 0 ||
      e.type === 'email' ||
      e.type === 'url' ||
      e.type === 'tel' ||
      e.min ||
      e.max);
  const juge = e => {
    const ok = e.checkValidity();
    e.setAttribute('aria-invalid', String(!ok));
    e.classList.toggle('saisie-ok', ok && !!e.value);
  };
  document.addEventListener('focusout', e => {
    const c = e.target;
    if (!aVerifier(c) || !c.value) return;
    c.dataset.vu = '';
    juge(c);
  });
  document.addEventListener('input', e => {
    const c = e.target;
    if (aVerifier(c) && c.hasAttribute('data-vu')) juge(c);
  });
  const BARRE_SEL = '.promo-bar, .r-selbar, .selbar';
  let barreLa = !!document.querySelector(BARRE_SEL);
  const videsLa = new Set();
  const lieu = e => {
    const s = e.closest('section, [data-k], [role=tabpanel], .card, .r-card, main');
    return (s && (s.id || s.getAttribute('data-k') || s.className)) + '|' + (location.pathname + location.hash);
  };
  function nouveaux() {
    const b = document.querySelector(BARRE_SEL);
    if (b && !barreLa && !calme.matches && b.animate)
      b.animate(
        [
          { transform: 'translateY(16px)', opacity: 0 },
          { transform: 'none', opacity: 1 }
        ],
        { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' }
      );
    barreLa = !!b;
    const maintenant = new Set();
    document.querySelectorAll('.r-empty, .etat-vide, .empty').forEach(v => {
      const k = lieu(v);
      maintenant.add(k);
      if (!videsLa.has(k) && demarre.fait && !calme.matches && v.animate)
        v.animate(
          [
            { opacity: 0, transform: 'translateY(8px) scale(.98)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        );
    });
    videsLa.clear();
    maintenant.forEach(k => videsLa.add(k));
  }
  let nouveauxT = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(nouveauxT);
    nouveauxT = requestAnimationFrame(nouveaux);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.ramBurst = (x, y) => {
    if (calme.matches || !document.body.animate) return;
    const cols = [
      'var(--c-accent, #E8406B)',
      'var(--c-lime, #C6FF34)',
      'var(--c-accent-2, #63C7D3)',
      'var(--c-text, #222)'
    ];
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('i'),
        a = (Math.PI * 2 * i) / 22 + Math.random() * 0.5,
        r = 50 + Math.random() * 70;
      p.setAttribute('aria-hidden', 'true');
      p.style.cssText = `position:fixed;left:${x - 3}px;top:${y - 5}px;width:7px;height:11px;z-index:600;pointer-events:none;background:${cols[i % 4]}`;
      document.body.appendChild(p);
      p.animate(
        [
          { transform: 'translate(0,0) rotate(0)', opacity: 1 },
          { opacity: 1, offset: 0.7 },
          {
            transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r + 80}px) rotate(${Math.random() * 720 - 360}deg)`,
            opacity: 0
          }
        ],
        { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2, .6, .4, 1)', fill: 'forwards' }
      ).onfinish = () => p.remove();
    }
  };
  if (document.documentElement.dataset.app === 'pista' && matchMedia('(pointer: coarse)').matches) {
    let y0 = null,
      tire = 0;
    const zone = () => document.querySelector('main');
    addEventListener(
      'touchstart',
      e => {
        const bas = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        y0 = scrollY <= 0 || bas ? e.touches[0].clientY : null;
        tire = 0;
      },
      { passive: true }
    );
    addEventListener(
      'touchmove',
      e => {
        if (
          y0 === null ||
          calme.matches ||
          e.target.closest('input, textarea, select, .modal, .pmodal, .r-sheet, [role=dialog]')
        )
          return;
        const d = e.touches[0].clientY - y0,
          bas = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        if ((d > 0 && scrollY <= 0) || (d < 0 && bas)) {
          tire = Math.sign(d) * Math.min(60, Math.pow(Math.abs(d), 0.7));
          const z = zone();
          if (z) z.style.transform = `translateY(${tire}px)`;
        }
      },
      { passive: true }
    );
    addEventListener('touchend', () => {
      const z = zone();
      if (z && tire) {
        z.animate([{ transform: `translateY(${tire}px)` }, { transform: 'none' }], {
          duration: 380,
          easing: 'cubic-bezier(.3, 1.45, .5, 1)'
        });
        z.style.transform = '';
      }
      y0 = null;
      tire = 0;
    });
  }
  function parcours(n) {
    if (n.nodeType === 3) n = n.parentElement;
    if (!n || n.nodeType !== 1 || n.hasAttribute('data-fantome')) return;
    if (n.matches(SEL)) regarde(n);
    n.querySelectorAll && n.querySelectorAll(SEL).forEach(regarde);
    const b = n.closest(BARRES);
    if (b) barre(b);
    n.querySelectorAll && n.querySelectorAll(BARRES).forEach(barre);
  }
  function demarre() {
    setTimeout(() => (demarre.fait = true), 1500);
    document.querySelectorAll(SEL).forEach(el => {
      const v = nombre(el.textContent || '');
      if (v !== null) vus.set(cle(el), v);
    });
    document.querySelectorAll(BARRES).forEach(barre);
    // /Pista change de page à chaque rubrique : au téléphone la cascade se joue au chargement (sur grand écran, fondu entre pages)
    if (document.documentElement.dataset.app === 'pista' && innerWidth < 1024)
      requestAnimationFrame(() => window.ramCascade(document.querySelector('main')));
    new MutationObserver(ms => {
      const faits = new Set();
      for (const m of ms) {
        const cibles = m.type === 'characterData' ? [m.target] : m.addedNodes;
        for (const n of cibles) {
          const e = n.nodeType === 3 ? n.parentElement : n;
          if (!e || faits.has(e)) continue;
          faits.add(e);
          parcours(n);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    // un onglet qui change d'état sans être redessiné (classe ou aria) : on regarde sa barre
    new MutationObserver(ms => {
      const vues = new Set();
      for (const m of ms) {
        const b = m.target.parentElement && m.target.parentElement.closest(BARRES);
        if (b && !vues.has(b)) (vues.add(b), barre(b));
      }
    }).observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'aria-selected', 'aria-pressed', 'aria-current']
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarre);
  else demarre();
})();
