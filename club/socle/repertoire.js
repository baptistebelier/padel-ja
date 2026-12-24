/* Socle /RAM — socle/repertoire.js : les longues listes de personnes, rangées par lettre (version A, choisie par Baptiste le 24/12/2026).
   Un bloc par lettre, des lignes serrées, et l'alphabet à droite : on le touche ou on y glisse le doigt pour sauter dans la liste.
   Usage : Repertoire.html([{ nom, html }], { lettres: true }) ; html est une « .ligne ». L'ordre de la liste est respecté.
   Sans lettres (liste triée par un chiffre), ou trop courte pour sauter dedans, c'est un seul bloc. */
(function () {
  const doc = document,
    COURTE = 12, // en dessous, tout tient presque à l'écran : pas d'alphabet
    LONGUE = 150; // au-dessus, les lettres loin de l'écran ne sont pas dessinées

  /* « Élodie » → E ; un chiffre ou un signe → # */
  const lettreDe = nom => {
    const l = String(nom || '')
      .trim()
      .normalize('NFD')
      .charAt(0)
      .toUpperCase();
    return /[A-Z]/.test(l) ? l : '#';
  };

  function html(l, { lettres = true } = {}) {
    const parLettre = new Map();
    if (lettres)
      l.forEach(x => {
        const k = lettreDe(x.nom);
        parLettre.set(k, (parLettre.get(k) || '') + x.html);
      });
    if (!lettres || l.length < COURTE || parLettre.size < 3)
      return `<div class="repertoire"><div class="repertoire__liste"><div class="liste repertoire__bloc">${l.map(x => x.html).join('')}</div></div></div>`;
    const cles = [...parLettre.keys()];
    return `<div class="repertoire repertoire--lettres"${l.length > LONGUE ? ' data-longue' : ''}><div class="repertoire__liste">${cles
      .map(
        k =>
          `<section class="repertoire__lettre" data-lettre="${k}"><h2 class="repertoire__titre">${k}</h2><div class="liste repertoire__bloc">${parLettre.get(k)}</div></section>`
      )
      .join(
        ''
      )}</div><div class="repertoire__rail"><div class="repertoire__alphabet" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Aller à une lettre" aria-valuemin="1" aria-valuemax="${cles.length}" aria-valuenow="1" aria-valuetext="${cles[0]}" style="--n:${cles.length}">${cles
      .map(k => `<span data-l="${k}" aria-hidden="true"><b>${k}</b></span>`)
      .join('')}</div></div></div>`;
  }

  /* ---------- la place de l'alphabet et la lettre en haut de l'écran ---------- */
  const rem = () => parseFloat(getComputedStyle(doc.documentElement).fontSize);
  // une colonne qui défile seule a ses propres bords ; la page va de l'en-tête fixe à la barre du bas
  function cadre(el) {
    for (let x = el.parentElement; x && x !== doc.body; x = x.parentElement)
      if (/auto|scroll/.test(getComputedStyle(x).overflowY)) {
        const r = x.getBoundingClientRect();
        return { haut: r.top, bas: Math.min(r.bottom, innerHeight), y: x.scrollTop };
      }
    const barre = doc.querySelector('.barre-bas');
    return {
      haut: parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--entete')) || 0,
      bas: barre && barre.offsetHeight ? barre.getBoundingClientRect().top : innerHeight,
      y: scrollY
    };
  }
  /* L'alphabet ne bouge jamais : ni quand la liste défile, ni sous le doigt. Il se pose là où la liste commence quand on
     est tout en haut. S'il n'y a pas assez de place, il se cale en bas et attend que la liste arrive à sa hauteur. */
  function placer(a, c) {
    const rail = a.parentElement.getBoundingClientRect(),
      n = a.children.length,
      u = rem(),
      haut = c.haut + 0.25 * u,
      bas = c.bas - 0.75 * u,
      debut = Math.max(haut, rail.top + c.y),
      h = Math.min(bas - haut, Math.max(n * 0.72 * u, Math.min(n * 1.25 * u, bas - debut))),
      y = Math.max(haut, Math.min(debut, bas - h));
    Object.assign(a.style, {
      top: Math.round(y) + 'px',
      left: rail.left + 'px',
      width: rail.width + 'px',
      height: Math.round(h) + 'px'
    });
    a.toggleAttribute('data-attend', rail.top > y + 0.5 * u);
    // dans une page qui glisse, « fixe » se compte depuis la page et non depuis l'écran
    const r = a.getBoundingClientRect();
    if (Math.abs(r.left - rail.left) > 1) {
      a.style.left = 2 * rail.left - r.left + 'px';
      a.style.top = Math.round(2 * y - r.top) + 'px';
    }
    apresGlisse(a);
  }
  /* la page arrive en glissant : mesuré pendant ce mouvement, l'alphabet se recale dès qu'il est fini */
  const suivies = new WeakSet();
  function apresGlisse(a) {
    if (!doc.getAnimations) return;
    doc.getAnimations().forEach(x => {
      const e = x.effect && x.effect.target;
      if (!e || suivies.has(x) || x.playState !== 'running' || !e.contains(a)) return;
      suivies.add(x);
      x.finished.then(bientot, bientot);
    });
  }
  function montrer(a, k) {
    const l = [...a.children],
      i = l.findIndex(x => x.dataset.l === k);
    if (i < 0 || l[i].hasAttribute('data-ici')) return;
    l.forEach((x, j) => x.toggleAttribute('data-ici', i === j));
    a.setAttribute('aria-valuenow', i + 1);
    a.setAttribute('aria-valuetext', k);
  }
  function situer() {
    doc.querySelectorAll('.repertoire--lettres').forEach(r => {
      const a = r.querySelector('.repertoire__alphabet'),
        c = cadre(r);
      placer(a, c);
      // la lettre choisie reste la bonne tant que la page est là où ce choix l'a menée
      if (choix && Math.abs(choix.y - c.y) < 2) return montrer(a, choix.k);
      choix = null;
      let ici = null;
      for (const s of r.querySelectorAll('.repertoire__lettre')) {
        if (ici && s.getBoundingClientRect().top > c.haut + 48) break;
        ici = s;
      }
      if (ici) montrer(a, ici.dataset.lettre);
    });
  }
  let prevu = 0,
    choix = null,
    tire = null;
  const bientot = () => {
    if (prevu || tire) return;
    prevu = requestAnimationFrame(() => {
      prevu = 0;
      if (!tire) situer();
    });
  };
  addEventListener('scroll', bientot, { capture: true, passive: true });
  addEventListener('resize', bientot);
  // une liste redessinée retrouve son alphabet et sa lettre avant d'être affichée, même doigt posé
  new MutationObserver(l => {
    const LISTE = '.repertoire--lettres';
    if (!l.some(m => [...m.addedNodes].some(n => n.matches && (n.matches(LISTE) || n.querySelector(LISTE))))) return;
    situer();
    if (tire && !tire.a.isConnected) {
      tire.a = doc.querySelector('.repertoire__alphabet');
      if (tire.a) tire.a.setAttribute('data-tire', '');
      else tire = null;
    }
    bientot();
  }).observe(doc.documentElement, { childList: true, subtree: true });

  /* ---------- sauter ---------- */
  function sauter(a, k) {
    const s = a.closest('.repertoire').querySelector(`[data-lettre="${k}"]`);
    if (!s) return;
    const aller = () => s.scrollIntoView({ block: 'start', behavior: 'instant' });
    aller();
    // une lettre dessinée seulement en arrivant change la hauteur de la page : on s'y replace
    if (a.closest('[data-longue]')) {
      s.getBoundingClientRect();
      aller();
    }
    choix = { k, y: cadre(a.closest('.repertoire')).y };
    montrer(a, k); // en bas de liste, la dernière lettre ne peut pas monter jusqu'en haut : c'est elle qu'on a choisie
  }
  /* Un seul saut par image, vers la dernière lettre touchée */
  function suivre(y) {
    if (!tire) return;
    tire.y = y;
    if (tire.prevu) return;
    const t = tire;
    t.prevu = requestAnimationFrame(() => {
      t.prevu = 0;
      if (t.a && t.a.isConnected) viser(t);
    });
  }
  function viser(t) {
    const l = [...t.a.children],
      r = t.a.getBoundingClientRect(),
      k = l[Math.min(l.length - 1, Math.max(0, Math.floor(((t.y - r.top) / r.height) * l.length)))].dataset.l;
    if (t.k === k) return;
    t.k = k;
    sauter(t.a, k);
  }
  function prendre(a, y) {
    tire = { a, y, k: '', prevu: 0 };
    a.setAttribute('data-tire', '');
    viser(tire);
  }
  function lacher() {
    if (!tire) return;
    if (tire.prevu) {
      cancelAnimationFrame(tire.prevu);
      if (tire.a.isConnected) viser(tire);
    }
    tire.a.removeAttribute('data-tire');
    tire = null;
    bientot();
  }
  const alphabet = e => e.target.closest && e.target.closest('.repertoire__alphabet');
  /* Au doigt : le toucher est pris dès le départ, sinon l'iPhone s'en sert pour faire défiler la page. Les écoutes sont
     posées sur l'élément touché : il reçoit la suite du geste même si la liste est redessinée entre-temps. */
  doc.addEventListener(
    'touchstart',
    e => {
      const a = alphabet(e);
      if (!a || tire) return;
      if (e.cancelable) e.preventDefault();
      const cible = e.target,
        doigt = e.changedTouches[0].identifier,
        sien = ev => [...ev.changedTouches].find(t => t.identifier === doigt),
        bouge = ev => {
          if (ev.cancelable) ev.preventDefault();
          const t = sien(ev);
          if (t) suivre(t.clientY);
        },
        fin = ev => {
          if (!sien(ev)) return;
          cible.removeEventListener('touchmove', bouge);
          cible.removeEventListener('touchend', fin);
          cible.removeEventListener('touchcancel', fin);
          lacher();
        };
      cible.addEventListener('touchmove', bouge, { passive: false });
      cible.addEventListener('touchend', fin);
      cible.addEventListener('touchcancel', fin);
      prendre(a, e.changedTouches[0].clientY);
    },
    { passive: false }
  );
  /* À la souris et au stylet */
  doc.addEventListener('pointerdown', e => {
    const a = e.pointerType !== 'touch' && !e.button && alphabet(e);
    if (a) prendre(a, e.clientY);
  });
  doc.addEventListener('pointermove', e => e.pointerType !== 'touch' && suivre(e.clientY));
  ['pointerup', 'pointercancel'].forEach(ev => doc.addEventListener(ev, e => e.pointerType !== 'touch' && lacher()));
  doc.addEventListener('keydown', e => {
    const a = e.target.closest && e.target.closest('.repertoire__alphabet');
    if (!a) return;
    const l = [...a.children],
      i = +a.getAttribute('aria-valuenow') - 1,
      vers = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[
        e.key
      ];
    if (vers === undefined) return;
    e.preventDefault();
    if (l[vers]) sauter(a, l[vers].dataset.l);
  });

  window.Repertoire = { html, lettreDe };
})();
