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
  const CARTES = '.card, .r-card, .post, .evday, .bvclubh, .r-hero, .hero-t, .kpi, .tpl';
  window.ramCascade = racine => {
    if (calme.matches || !racine) return;
    const h = innerHeight;
    let i = 0;
    for (const c of racine.querySelectorAll(CARTES)) {
      if (i >= 8) break;
      if (c.parentElement.closest(CARTES)) continue;
      const r = c.getBoundingClientRect();
      if (!r.height || r.top > h || r.bottom < 0) continue;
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
