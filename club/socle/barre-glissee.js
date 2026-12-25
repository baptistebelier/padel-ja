/* Barre du bas à pictos (.barre-bas--pictos) : le curseur suit le doigt, comme sur Instagram.
   On pose le doigt n'importe où sur la barre et on glisse : le picto visé s'allume, l'écran s'ouvre quand on lâche.
   Un simple toucher reste un simple toucher. Rien n'est retenu d'un évènement à l'autre que la position du doigt :
   la barre peut être redessinée pendant le geste (un message arrive). */
(function () {
  const doc = document,
    SEUIL = 6; // px : en dessous, c'est un toucher
  const vibre = () =>
    navigator.vibrate && !matchMedia('(prefers-reduced-motion: reduce)').matches && navigator.vibrate(6);
  let g = null, // { barre, id, x, glisse, vise }
    avale = 0; // le clic que le navigateur envoie après un glissé ne compte pas
  // redessinée sous un doigt immobile : le curseur revient sous lui
  const veille = new MutationObserver(() => g && g.glisse && suivre(g.ici));
  const onglets = b => [...b.querySelectorAll('.onglet-bas')];

  function suivre(x) {
    g.ici = x;
    const b = g.barre,
      l = onglets(b),
      c = b.querySelector('.barre-bas__curseur');
    if (!l.length || !c) return;
    const o = b.getBoundingClientRect(),
      larg = l[0].offsetWidth,
      min = l[0].offsetLeft,
      max = l[l.length - 1].offsetLeft,
      ici = Math.min(max, Math.max(min, x - o.left - larg / 2));
    b.dataset.glisse = '';
    c.style.width = larg + 'px';
    c.style.transform = `translateX(${ici}px)`;
    const vise = l.reduce((a, e) => (Math.abs(e.offsetLeft - ici) < Math.abs(a.offsetLeft - ici) ? e : a)),
      cle = vise.getAttribute('href');
    l.forEach(e => e.toggleAttribute('data-vise', e === vise));
    if (g.vise && g.vise !== cle) vibre();
    g.vise = cle;
  }
  function finir(ouvrir) {
    const { barre, vise, glisse } = g;
    g = null;
    veille.disconnect();
    if (!glisse) return;
    avale = performance.now();
    delete barre.dataset.glisse;
    const l = onglets(barre),
      cible = l.find(e => e.getAttribute('href') === vise);
    l.forEach(e => e.removeAttribute('data-vise'));
    if (ouvrir && cible && cible.getAttribute('aria-current') !== 'page') cible.click();
    else window.Socle.majBarre(barre);
  }

  doc.addEventListener('pointerdown', e => {
    const barre = e.target.closest('.barre-bas--pictos');
    avale = 0;
    if (barre && e.isPrimary && !e.button) g = { barre, id: e.pointerId, x: e.clientX };
  });
  doc.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    if (!g.glisse) {
      if (Math.abs(e.clientX - g.x) < SEUIL) return;
      g.glisse = true;
      veille.observe(g.barre, { childList: true });
      g.barre.setPointerCapture(e.pointerId); // le doigt peut sortir de la barre sans perdre le geste
    }
    suivre(e.clientX);
  });
  doc.addEventListener('pointerup', e => g && e.pointerId === g.id && finir(true));
  doc.addEventListener('pointercancel', e => g && e.pointerId === g.id && finir(false));
  doc.addEventListener('dragstart', e => e.target.closest?.('.barre-bas--pictos') && e.preventDefault());
  doc.addEventListener(
    'click',
    e => {
      if (!e.isTrusted || !avale || performance.now() - avale > 400 || !e.target.closest('.barre-bas--pictos')) return;
      avale = 0;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
})();
