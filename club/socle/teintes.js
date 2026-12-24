/* Socle /RAM — teintes.js : le calcul des couleurs de l'interface, sans rien afficher (partagé avec les tests).
   Trois couleurs choisies (boutons, menu, fonds) deviennent les jetons de jour et de nuit. La teinte est gardée ; la
   clarté est ajustée jusqu'à ce que chaque texte atteigne 4,5 de contraste sur ce qu'il recouvre. */
(function (racine) {
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
    gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const valide = h => /^#[0-9a-f]{6}$/i.test(String(h || ''));
  const canaux = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));

  /* hex → { l, c, h } (OKLCH : une clarté qui suit l'œil) */
  const lire = hex => {
    const [r, g, b] = canaux(hex),
      l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
      m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b),
      A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: Math.atan2(B, A) };
  };
  const enRvb = (L, C, h) => {
    const a = C * Math.cos(h),
      b = C * Math.sin(h),
      l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
      m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
      s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ];
  };
  /* → hex ; une couleur trop vive pour l'écran perd du vif, jamais sa teinte */
  const ecrire = (L, C, h) => {
    let c = C,
      v = enRvb(L, c, h);
    while (c > 0.001 && v.some(x => x < -0.0005 || x > 1.0005)) v = enRvb(L, (c *= 0.96), h);
    return (
      '#' +
      v
        .map(x =>
          Math.round(255 * borne(gam(borne(x, 0, 1)), 0, 1))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
  };
  const lum = hex => canaux(hex).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const contraste = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  /* éclaircit (sens 1) ou fonce (sens -1) une couleur jusqu'au contraste voulu sur tous ces fonds */
  const lisible = (hex, fonds, sens, min = 4.6) => {
    const o = lire(hex);
    let r = hex;
    for (let L = o.l; L >= 0 && L <= 1 && fonds.some(f => contraste(r, f) < min); L += 0.01 * sens)
      r = ecrire(borne(L, 0, 1), o.c, o.h);
    return r;
  };

  /* choix : { action, structure, fond } en hex, ou vides. base : les jetons d'origine { jour, nuit }.
     texteAction : cette appli écrit aussi avec la couleur des boutons, elle doit donc se lire sur les fonds.
     infoSuit : ses liens et ses pictos (jeton « info ») sont de la famille du menu, ils la suivent. */
  const jetons = (choix, base, { texteAction, infoSuit } = {}) => {
    const un = nuit => {
      const t = {},
        b = base[nuit ? 'nuit' : 'jour'],
        vu = n => t[n] || b[n];
      if (valide(choix.fond)) {
        const { c, h } = lire(choix.fond),
          k = Math.min(1, c / 0.09),
          x = (L, C) => ecrire(L, C * k, h);
        Object.assign(
          t,
          nuit
            ? {
                background: x(0.2, 0.026),
                surface: x(0.245, 0.032),
                sunken: x(0.222, 0.03),
                'surface-elevated': x(0.305, 0.04),
                overlay: x(0.365, 0.048),
                text: x(0.93, 0.008),
                'text-secondary': x(0.76, 0.028),
                border: x(0.4, 0.045),
                scrim: x(0.12, 0.02) + '80'
              }
            : {
                background: x(0.955, 0.02),
                surface: '#ffffff',
                sunken: x(0.92, 0.03),
                'surface-elevated': '#ffffff',
                overlay: '#ffffff',
                text: x(0.24, 0.06),
                'text-secondary': x(0.47, 0.05),
                border: x(0.86, 0.035),
                scrim: x(0.24, 0.06) + '80'
              }
        );
      }
      if (valide(choix.structure)) {
        const o = lire(choix.structure),
          L = nuit ? borne(o.l * 0.9, 0.28, 0.36) : borne(o.l, 0.18, 0.38),
          C = Math.min(o.c, nuit ? 0.09 : 0.15);
        t.structure = ecrire(L, C, o.h);
        t['structure-raised'] = ecrire(L + 0.075, C, o.h);
        t['on-structure'] = ecrire(nuit ? 0.93 : 0.97, Math.min(C, 0.012), o.h);
        t['on-structure-secondary'] = lisible(
          ecrire(0.8, Math.min(C, 0.06), o.h),
          [t.structure, t['structure-raised']],
          1
        );
        if (infoSuit)
          t.info = lisible(
            ecrire(nuit ? 0.78 : 0.5, o.c < 0.03 ? o.c : borne(o.c, 0.09, 0.15), o.h),
            ['background', 'surface', 'sunken'].map(vu),
            nuit ? 1 : -1
          );
      }
      if (valide(choix.action)) {
        const o = lire(choix.action);
        let p = ecrire(nuit ? borne(o.l, 0.66, 0.93) : borne(o.l, 0.3, 0.93), o.c, o.h);
        if (texteAction) p = lisible(p, ['background', 'surface', 'sunken'].map(vu), nuit ? 1 : -1);
        const fonce = ecrire(0.2, Math.min(o.c, 0.04), o.h);
        t['on-primary'] = contraste(p, fonce) >= contraste(p, '#ffffff') ? fonce : '#ffffff';
        // entre deux : la couleur du bouton bouge un peu, dans le sens qui aide son texte
        t.primary = lisible(p, [t['on-primary']], t['on-primary'] === fonce ? 1 : -1);
        // l'ombre de nuit : même famille de teinte, une autre valeur, saturée
        if (nuit) t.relief = ecrire(o.l > 0.6 && o.c > 0.03 ? 0.55 : 0.5, o.c < 0.03 ? o.c : Math.max(o.c, 0.17), o.h);
      }
      // l'accent posé sur le menu suit les deux
      if (valide(choix.action) || valide(choix.structure))
        t['structure-accent'] = lisible(
          valide(choix.action) ? vu('primary') : b['structure-accent'],
          [vu('structure'), vu('structure-raised')],
          1
        );
      return t;
    };
    return { jour: un(false), nuit: un(true) };
  };

  const api = { valide, lire, contraste, jetons };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else racine.Teintes = api;
})(typeof window === 'object' ? window : globalThis);
