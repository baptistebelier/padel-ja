/* Présentations de /Dojo, /Pista et /Buvette : pictos, bandeau défilant sans coupure, apparition au défilement.
   Sans ce script, toute la page reste lisible. */
(function () {
  const P = window.SoclePictos || {};
  document.querySelectorAll('svg[data-picto]').forEach(s => {
    const d = P[s.dataset.picto];
    if (!d) return;
    s.setAttribute('viewBox', '0 0 24 24');
    s.innerHTML = d.map(t => `<path d="${t}"/>`).join('');
  });
  // le ruban est doublé : il recommence sans trou
  document.querySelectorAll('.defile__ruban').forEach(r => {
    const s = r.firstElementChild;
    for (let i = 0; i < 3; i++) {
      const c = s.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      r.append(c);
    }
  });
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('anime');
  const o = new IntersectionObserver(
    l =>
      l.forEach(x => {
        if (!x.isIntersecting) return;
        x.target.classList.add('vu');
        o.unobserve(x.target);
      }),
    { rootMargin: '0px 0px -8% 0px' }
  );
  document.querySelectorAll('[data-vient]').forEach(e => o.observe(e));
})();
