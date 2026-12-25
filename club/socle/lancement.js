/* Écran de lancement, voir socle/lancement.css. Seul script chargé avant la page : il doit rester très court.
   1. le jour ou la nuit choisis dans l'appli valent dès le premier affichage ;
   2. Lancement.fini() retire l'écran dès que l'appli est prête, une seconde au plus après son démarrage ;
   3. sur iPhone et iPad, l'image que le système montre avant la page est dessinée ici, à la taille exacte de l'écran. */
(function () {
  const doc = document,
    racine = doc.documentElement,
    appli = racine.dataset.app;
  try {
    const m = localStorage.getItem(appli + '-mode');
    if (m === 'jour' || m === 'nuit') racine.dataset.mode = m;
  } catch (e) {
    /* stockage interdit : le mode de l'appareil */
  }
  const ecran = () => doc.getElementById('lancement');
  function fini() {
    const el = ecran();
    if (!el || 'parti' in el.dataset) return;
    el.dataset.parti = '';
    setTimeout(() => el.remove(), 200);
  }
  window.Lancement = { fini, bientot: () => setTimeout(fini, 1000) };

  /* ---------- l'image de lancement d'iOS : lue par Safari au moment d'« Ajouter à l'écran d'accueil » ---------- */
  const NUIT = {
    pista: ['#4a1625', '#f3e6e9', '#e07b92'],
    dojo: ['#332a4a', '#bedb75'],
    buvette: ['#1c3357', '#86a4d5']
  };
  const JOUR = {
    pista: ['#74102a', '#f6dde3', '#ff3d6b'],
    dojo: ['#e0f50a', '#1b2206'],
    buvette: ['#2467d6', '#f3f5fa']
  };
  function image(l, h, traits, titre, [fond, logo, accent]) {
    const r = window.devicePixelRatio || 1,
      c = doc.createElement('canvas'),
      x = c.getContext('2d'),
      grand = Math.min(l, h) >= 600,
      cote = Math.min(Math.min(l, h) * (grand ? 0.46 : 0.66), 400),
      nom = grand ? Math.min(Math.min(l, h) * 0.075, 64) : 36;
    c.width = Math.round(l * r);
    c.height = Math.round(h * r);
    x.scale(r, r);
    x.fillStyle = fond;
    x.fillRect(0, 0, l, h);
    x.fillStyle = logo;
    x.font = `400 ${nom}px Anton, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillText(titre, l / 2, h * 0.945 - nom * 0.2);
    x.translate((l - cote) / 2, h * (grand ? 0.5 : 0.48) - cote / 2);
    x.scale(cote / 40, cote / 40);
    traits.forEach(([d, a]) => {
      x.fillStyle = a ? accent : logo;
      x.fill(new Path2D(d));
    });
    return c.toDataURL('image/png');
  }
  async function imagesIos(traits, titre) {
    await doc.fonts.load('400 36px Anton', titre).catch(() => 0);
    const l = Math.min(screen.width, screen.height),
      h = Math.max(screen.width, screen.height);
    [
      ['portrait', l, h],
      ['landscape', h, l]
    ].forEach(([sens, a, b]) =>
      [
        ['light', JOUR],
        ['dark', NUIT]
      ].forEach(([mode, t]) => {
        const lien = doc.createElement('link');
        lien.rel = 'apple-touch-startup-image';
        lien.media = `screen and (orientation: ${sens}) and (prefers-color-scheme: ${mode})`;
        lien.href = image(a, b, traits, titre, t[appli]);
        doc.head.append(lien);
      })
    );
  }
  window.Lancement.imagesIos = imagesIos;
  // `standalone` n'existe que sur iPhone et iPad ; faux = ouvert dans Safari, donc pas encore installé
  if (navigator.standalone === false)
    doc.addEventListener('DOMContentLoaded', () => {
      const el = ecran();
      if (!el) return;
      const titre = el.textContent,
        traits = [...el.querySelectorAll('path')].map(p => [p.getAttribute('d'), p.classList.contains('accent')]);
      window.addEventListener('load', () => setTimeout(() => imagesIos(traits, titre).catch(() => 0), 1500));
    });
})();
