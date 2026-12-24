/* Nouvelle /Buvette — buvette/cadres.js : les cadres de photo, gagnés avec les points du club.
   Six cadres dessinés ici (métal, lauriers, facettes, couronne), posés autour du visage partout où il apparaît.
   Chacun porte le plus haut par défaut, ou choisit parmi ceux qu'il a gagnés (champ « cadre » de sa fiche).
   Un cadre pas encore gagné ne s'affiche jamais, même demandé : les points viennent du serveur. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc;
  const CADRES = (BV.CADRES = [
    ['Sans cadre', 0],
    ['Bronze', 150],
    ['Argent', 500],
    ['Or', 1200],
    ['Platine', 2500],
    ['Diamant', 5000],
    ['Légende', 10000]
  ]);
  BV.rang = pts => CADRES.reduce((r, [, m], i) => (pts >= m ? i : r), 0);

  /* ---------- les dessins : la photo occupe un rond de 45 au milieu d'une case de 120 ---------- */
  const point = (a, r) => {
    const x = (a - 90) * (Math.PI / 180);
    return [60 + r * Math.cos(x), 60 + r * Math.sin(x)].map(v => +v.toFixed(2));
  };
  const autour = (n, f, de = 0) => Array.from({ length: n }, (x, i) => f(de + (360 * i) / n, i)).join('');
  const poly = (pts, c, plus = '') => `<path d="M${pts.map(p => p.join(' ')).join('L')}Z" fill="${c}"${plus}/>`;
  const anneau = (r, e, c, plus = '') =>
    `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-width="${e}"${plus}/>`;
  const metal = (id, ...c) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${c.map((x, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  const losange = (a, r, l, h, c) =>
    poly([point(a, r - h), point(a + l, r), point(a, r + h), point(a - l, r)], c, ' stroke="#22303f" stroke-width="1"');
  const feuille = (a, sens, c) => {
    const [x, y] = point(a, 53);
    return `<ellipse cx="${x}" cy="${y}" rx="6.4" ry="2.9" fill="${c}" stroke="#6b4300" stroke-width=".8" transform="rotate(${a + sens * 32} ${x} ${y})"/>`;
  };
  const DESSINS = [
    '',
    // Bronze : un anneau épais et quatre rivets
    metal('m', '#f0b68a', '#b4683a', '#7a3d1c', '#d48f5f') +
      anneau(49, 8, '#5a2b12') +
      anneau(49, 6, 'url(#m)') +
      autour(
        4,
        a => {
          const [x, y] = point(a, 49);
          return `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffd9b8" stroke="#5a2b12" stroke-width="1"/>`;
        },
        45
      ),
    // Argent : une corde torsadée
    metal('m', '#ffffff', '#a9b4c2', '#6c7889', '#e6ebf1') +
      anneau(50, 9, '#414b59') +
      anneau(50, 7, 'url(#m)') +
      autour(
        28,
        a =>
          `<path d="M${point(a, 46.8).join(' ')}L${point(a + 7, 53.2).join(' ')}" stroke="#4d5868" stroke-width="1.6"/>`
      ),
    // Or : deux branches de laurier
    metal('m', '#fff0a8', '#f0b41c', '#b27400', '#ffd95e') +
      anneau(48.5, 6, '#6b4300') +
      anneau(48.5, 4.2, 'url(#m)') +
      [1, -1]
        .map(s => Array.from({ length: 7 }, (x, i) => feuille(180 + s * (16 + i * 19), -s, 'url(#m)')).join(''))
        .join('') +
      losange(180, 53, 7, 6, '#ffe88a'),
    // Platine : double anneau et quatre pointes taillées
    metal('m', '#ffffff', '#b9d3e6', '#6f8ca6', '#eaf6ff') +
      anneau(47.5, 4, '#2d4256') +
      anneau(47.5, 2.6, 'url(#m)') +
      anneau(54, 4, '#2d4256') +
      anneau(54, 2.6, 'url(#m)') +
      autour(
        12,
        a => `<path d="M${point(a, 48).join(' ')}L${point(a, 53).join(' ')}" stroke="#8fb0c9" stroke-width="1.6"/>`,
        15
      ) +
      autour(4, a => losange(a, 51.5, 8, 8, '#eaf6ff')),
    // Diamant : un anneau à facettes
    autour(16, (a, i) => {
      const p = [point(a, 45.5), point(a + 11.25, 55.5), point(a + 22.5, 45.5)],
        q = [point(a - 11.25, 55.5), point(a + 11.25, 55.5), point(a, 45.5)];
      return (
        poly(p, ['#7fe3ff', '#d6f7ff', '#4cc3f0', '#a7ecff'][i % 4]) +
        poly(q, ['#2f9fd8', '#6fd6fb', '#b9f1ff', '#58c9f5'][i % 4])
      );
    }) +
      anneau(45.6, 1.6, '#0d4a75') +
      poly(
        Array.from({ length: 16 }, (x, i) => point(11.25 + i * 22.5, 55.8)),
        'none',
        ' stroke="#0d4a75" stroke-width="1.6"'
      ) +
      autour(4, a => losange(a, 53, 6, 7, '#ffffff'), 45),
    // Légende : anneau noir et or, rayons, couronne
    metal('m', '#fff3b0', '#ffc02e', '#c07a00', '#ffe27a') +
      autour(24, (a, i) =>
        a > 28 && a < 332
          ? poly(
              [point(a - 5, 52), point(a, i % 2 ? 57 : 60), point(a + 5, 52)],
              'url(#m)',
              ' stroke="#3a2500" stroke-width=".7"'
            )
          : ''
      ) +
      anneau(49, 9, '#17120a') +
      anneau(52.6, 1.8, 'url(#m)') +
      anneau(46, 1.8, 'url(#m)') +
      '<path d="M40 19L37 3l11 7L60 0l12 10 11-7-3 16Z" fill="url(#m)" stroke="#3a2500" stroke-width="1.6" stroke-linejoin="round"/><circle cx="60" cy="12.5" r="2.8" fill="#d0342c" stroke="#3a2500" stroke-width=".8"/>'
  ];
  const style = document.createElement('style');
  style.textContent = DESSINS.map((d, i) =>
    d
      ? `.cadre--${i}{--cadre:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${d}</svg>`).replace(/'/g, '%27')}")}`
      : ''
  ).join('');
  document.head.append(style);

  /* ---------- le cadre porté ---------- */
  M.cadre = k => {
    const n = BV.rang(M.points(k)),
      v = M.fiche(k).cadre;
    return Number.isInteger(v) && v >= 0 ? Math.min(v, n) : n;
  };
  const classe = n => (n ? ` cadre cadre--${n}` : '');
  const encadre = (html, n) => (n ? html.replace('class="avatar', `class="avatar${classe(n)}`) : html);
  const nu = BV.visage;
  BV.visageNu = nu;
  BV.visage = (k, taille) => encadre(nu(k, taille), M.cadre(k));

  /* ---------- la galerie, dans Trophées ---------- */
  BV.galerieCadres = () => {
    const pts = M.points(D.moi),
      n = BV.rang(pts),
      ici = M.cadre(D.moi);
    return `<div class="bv-cadres" role="radiogroup" aria-label="Cadre de ta photo">${CADRES.map(([nom, min], i) => {
      const gagne = i <= n;
      return `<button class="bv-cadre" type="button" role="radio" aria-checked="${i === ici}"${gagne ? '' : ' data-ferme'} data-a="porterCadre" data-v="${i}">${encadre(nu(D.moi, 72), i)}<span class="bv-cadre__nom">${gagne ? '' : P('cadenas')}${esc(nom)}</span><span class="t-petit t-second">${i === ici ? 'Porté' : gagne ? 'Gagné' : `${BV.nombre(min)} points`}</span></button>`;
    }).join('')}</div>`;
  };
  BV.A.porterCadre = d => {
    const i = +d.v,
      pts = M.points(D.moi),
      n = BV.rang(pts);
    if (i > n)
      return BV.dire(`Cadre ${CADRES[i][0]}`, `Encore ${BV.nombre(CADRES[i][1] - pts)} points pour le gagner.`, 'info');
    // le plus haut se porte tout seul : le suivant arrivera sans rien toucher
    D.modifier('member', D.moi, m => {
      if (i === n) delete m.cadre;
      else m.cadre = i;
    });
    BV.dire(i ? `Cadre ${CADRES[i][0]} porté` : 'Photo sans cadre');
  };
})();
