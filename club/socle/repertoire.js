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

  /* ---------- la lettre en haut de l'écran ---------- */
  const haut = el => {
    // une colonne qui défile seule commence à son bord ; la page, sous l'en-tête fixe
    for (let x = el.parentElement; x && x !== doc.body; x = x.parentElement)
      if (/auto|scroll/.test(getComputedStyle(x).overflowY)) return x.getBoundingClientRect().top;
    return parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--entete')) || 0;
  };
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
      const y = haut(r) + 48;
      let ici = null;
      for (const s of r.querySelectorAll('.repertoire__lettre')) {
        if (ici && s.getBoundingClientRect().top > y) break;
        ici = s;
      }
      const a = r.querySelector('.repertoire__alphabet');
      if (ici) montrer(a, ici.dataset.lettre);
      // l'alphabet tient entre le début de la liste et la barre du bas, sans descendre sous une taille lisible
      const barre = doc.querySelector('.barre-bas'),
        bas = barre && barre.offsetHeight ? barre.getBoundingClientRect().top : innerHeight,
        rem = parseFloat(getComputedStyle(doc.documentElement).fontSize),
        n = a.children.length,
        h = Math.max(n * 0.72 * rem, Math.min(n * 1.25 * rem, bas - a.getBoundingClientRect().top - 0.75 * rem));
      a.style.height = Math.round(h) + 'px';
    });
  }
  let prevu = 0;
  const bientot = () => {
    if (prevu || tire) return;
    prevu = requestAnimationFrame(() => {
      prevu = 0;
      situer();
    });
  };
  addEventListener('scroll', bientot, { capture: true, passive: true });
  addEventListener('resize', bientot);
  // une liste redessinée retrouve sa lettre
  new MutationObserver(l => {
    if (l.some(m => [...m.addedNodes].some(n => n.querySelector && n.querySelector('.repertoire--lettres')))) bientot();
  }).observe(doc.documentElement, { childList: true, subtree: true });

  /* ---------- sauter ---------- */
  function sauter(a, k) {
    const s = a.closest('.repertoire').querySelector(`[data-lettre="${k}"]`);
    if (!s) return;
    s.scrollIntoView({ block: 'start', behavior: 'instant' });
    montrer(a, k); // en bas de liste, la dernière lettre ne peut pas monter jusqu'en haut : c'est elle qu'on a choisie
  }
  let tire = null;
  const suivre = e => {
    const l = [...tire.children],
      r = tire.getBoundingClientRect(),
      i = Math.min(l.length - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * l.length))),
      k = l[i].dataset.l;
    if (tire.dataset.vers === k) return;
    tire.dataset.vers = k;
    sauter(tire, k);
  };
  doc.addEventListener('pointerdown', e => {
    const a = e.target.closest && e.target.closest('.repertoire__alphabet');
    if (!a || e.button) return;
    tire = a;
    a.setPointerCapture?.(e.pointerId);
    // la page défile sous le doigt, l'alphabet non : il garde sa place jusqu'au lâcher
    const r = a.getBoundingClientRect();
    Object.assign(a.style, {
      position: 'fixed',
      top: r.top + 'px',
      left: r.left + 'px',
      width: r.width + 'px',
      height: r.height + 'px'
    });
    a.setAttribute('data-tire', '');
    suivre(e);
  });
  doc.addEventListener('pointermove', e => tire && suivre(e));
  ['pointerup', 'pointercancel'].forEach(ev =>
    doc.addEventListener(ev, () => {
      if (!tire) return;
      tire.removeAttribute('data-tire');
      delete tire.dataset.vers;
      Object.assign(tire.style, { position: '', top: '', left: '', width: '' });
      tire = null;
    })
  );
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
