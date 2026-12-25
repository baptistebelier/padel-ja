/* Nouvelle /Buvette — buvette/cadres.js : les cadres de photo, gagnés avec les points du club.
   Six cadres volontairement simples, posés autour du visage partout où il apparaît : un anneau nu, qui change de couleur
   et s'épaissit à chaque rang ; seul le dernier, Légende, ajoute une couronne.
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

  /* ---------- les dessins : la photo occupe un rond de 45 ; la case fait 120 de large, et 12 de plus en haut pour la couronne ---------- */
  const TRAIT = 1.4,
    COURONNE = 'M40 12L34 -6L49 1.5L60 -10L71 1.5L86 -6L80 12Q60 4 40 12Z';
  const rond = (r, c, e) =>
    `<circle cx="60" cy="60" r="${r.toFixed(2)}" fill="none" stroke="${c}" stroke-width="${e.toFixed(2)}"/>`;
  const cadre = (c, bord, large, signe = '') => {
    const milieu = 44.6 + TRAIT + large / 2;
    return `${rond(milieu, bord, large + 2 * TRAIT)}${rond(milieu, c, large)}${signe ? `<path d="${signe}" fill="${c}" stroke="${bord}" stroke-width="2.6" stroke-linejoin="round"/>` : ''}`;
  };
  /* [couleur, liseré, épaisseur] de chaque rang */
  const TEINTES = (BV.TEINTES_CADRES = [
    null,
    ['#cf7d45', '#47220f', 4],
    ['#c3cedb', '#333f50', 5.5],
    ['#ffc22f', '#553800', 7],
    ['#92dbe9', '#0e3b4a', 8.5],
    ['#5fc0ff', '#0a2c62', 10],
    ['#ff6b2c', '#2b0a12', 11.8]
  ]);
  const DESSINS = TEINTES.map((t, i) => (t ? cadre(...t, i === TEINTES.length - 1 ? COURONNE : '') : ''));
  const style = document.createElement('style');
  style.textContent = DESSINS.map((d, i) =>
    d
      ? `.cadre--${i}{--cadre:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -12 120 132">${d}</svg>`).replace(/'/g, '%27')}")}`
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
    const suite = CADRES[n + 1];
    return `<div class="bv-fonce bv-cadre-porte">${encadre(nu(D.moi, 72), ici)}<h2>${ici ? 'Cadre ' + CADRES[ici][0] : 'Sans cadre'}</h2>${suite ? `${BV.jauge('Prochain cadre', pts - CADRES[n][1], suite[1] - CADRES[n][1])}<span class="bv-fonce__detail">Encore ${BV.nombre(suite[1] - pts)} points pour ${suite[0]}</span>` : '<span class="bv-fonce__detail">Tu as tous les cadres.</span>'}</div><div class="liste bv-cadres" role="radiogroup" aria-label="Cadre de ta photo">${CADRES.map(
      ([nom, min], i) =>
        `<button class="ligne bv-cadre" type="button" role="radio" aria-checked="${i === ici}"${i <= n ? '' : ' data-ferme'} data-a="porterCadre" data-v="${i}">${encadre(nu(D.moi), i)}<span class="ligne__textes"><span class="ligne__titre bv-cadre__nom">${esc(nom)}</span><span class="ligne__detail">${min ? BV.nombre(min) + ' points' : 'La photo seule'}</span></span><span class="bv-cadre__etat">${i > n ? `${P('cadenas')}<span class="lecteur">Pas encore gagné</span>` : i === ici ? 'Porté' : 'Porter'}</span></button>`
    ).join('')}</div>`;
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
