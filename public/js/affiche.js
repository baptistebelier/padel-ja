/* /Pista — documents exportés en image : peint un bloc HTML de la page sur un canvas, tel qu'il est affiché
   (fonds, bordures pleines, textes ligne à ligne, images, rognage), puis l'enregistre ou le partage en JPEG.
   Aucune dépendance ; pas de SVG « foreignObject », que l'iPad refuse dans un canvas. */
(function () {
  'use strict';
  const px = v => parseFloat(v) || 0;
  const visible = c => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
  const transfo = (t, cs) => (cs.textTransform === 'uppercase' ? t.toLocaleUpperCase('fr') : cs.textTransform === 'lowercase' ? t.toLocaleLowerCase('fr') : t);

  async function peindre(el, echelle) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all([...el.querySelectorAll('img')].map(i => (i.complete ? 0 : new Promise(ok => { i.onload = i.onerror = ok; }))));
    const R0 = el.getBoundingClientRect();
    const cv = document.createElement('canvas');
    cv.width = Math.round(R0.width * echelle); cv.height = Math.round(R0.height * echelle);
    const c = cv.getContext('2d');
    c.scale(echelle, echelle); c.translate(-R0.left, -R0.top);
    c.fillStyle = '#fff'; c.fillRect(R0.left, R0.top, R0.width, R0.height);
    const texte = (n, cs) => {
      const brut = n.nodeValue;
      if (!brut.trim()) return;
      c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      c.fillStyle = cs.color; c.textBaseline = 'alphabetic';
      const ls = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing), natif = 'letterSpacing' in c;
      if (natif) c.letterSpacing = ls + 'px';
      const ecrire = (t, x, y) => {
        if (natif || !ls) return c.fillText(t, x, y);
        for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + ls; }
      };
      const p = n.parentElement, coupe = cs.textOverflow === 'ellipsis' && cs.overflow !== 'visible' && p.scrollWidth > p.clientWidth + 1;
      const fin = coupe ? p.getBoundingClientRect().right - px(cs.paddingRight) : Infinity;
      const r = document.createRange();
      for (const m of brut.matchAll(/\S+/g)) {
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const rects = r.getClientRects();
        if (!rects.length) continue;
        // mot coupé sur plusieurs lignes : lettre par lettre ; sinon d'un bloc
        const morceaux = rects.length === 1 ? [[m[0], rects[0]]] : [...m[0]].map((ch, i) => { r.setStart(n, m.index + i); r.setEnd(n, m.index + i + 1); return [ch, r.getClientRects()[0]]; });
        for (const [t0, q] of morceaux) {
          if (!q || q.left > fin) continue;
          let t = transfo(t0, cs);
          const mt = c.measureText(t), asc = mt.fontBoundingBoxAscent, desc = mt.fontBoundingBoxDescent;
          if (q.right > fin) { while (t && q.left + c.measureText(t + '…').width > fin) t = t.slice(0, -1); t += '…'; }
          ecrire(t, q.left, q.top + (q.height - asc - desc) / 2 + asc);
        }
      }
    };
    const bloc = e => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = e.getBoundingClientRect();
      c.save();
      c.globalAlpha *= +cs.opacity;
      if (visible(cs.backgroundColor)) { c.fillStyle = cs.backgroundColor; c.fillRect(r.left, r.top, r.width, r.height); }
      const bord = (cote, x, y, w, h) => { if (cs['border' + cote + 'Style'] !== 'none' && visible(cs['border' + cote + 'Color']) && w > 0 && h > 0) { c.fillStyle = cs['border' + cote + 'Color']; c.fillRect(x, y, w, h); } };
      const bt = px(cs.borderTopWidth), bb = px(cs.borderBottomWidth), bl = px(cs.borderLeftWidth), br = px(cs.borderRightWidth);
      bord('Top', r.left, r.top, r.width, bt); bord('Bottom', r.left, r.bottom - bb, r.width, bb);
      bord('Left', r.left, r.top, bl, r.height); bord('Right', r.right - br, r.top, br, r.height);
      if (e.tagName === 'CANVAS') { if (e.width && e.height) c.drawImage(e, r.left, r.top, r.width, r.height); }
      else if (e.tagName === 'IMG' && e.naturalWidth) {
        const k = Math.min(r.width / e.naturalWidth, r.height / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k;
        const x = r.left + (r.width - w) * (/left/.test(cs.objectPosition) || /^0/.test(cs.objectPosition) ? 0 : 0.5);
        try { c.drawImage(e, x, r.top + (r.height - h) / 2, w, h); } catch (_) { /* image illisible : ignorée */ }
      }
      if (cs.overflow === 'hidden') { c.beginPath(); c.rect(r.left, r.top, r.width, r.height); c.clip(); }
      e.childNodes.forEach(n => { if (n.nodeType === 3) texte(n, cs); else if (n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.tagName)) bloc(n); });
      c.restore();
    };
    bloc(el);
    return cv;
  }
  /* arrière-plan de l'habillage TV, discret, en surimpression : peint sur un canvas posé dans la feuille ou la story */
  const imgs = {};
  const image = u => imgs[u] || (imgs[u] = new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }));
  async function fond(cv, type, coul, k) {
    const w = cv.width, h = cv.height, c = cv.getContext('2d');
    const blanc = a => 'rgba(255,255,255,' + a + ')';
    if (type === 'dots') { c.fillStyle = blanc(0.1); for (let y = 7 * k; y < h; y += 14 * k) for (let x = 7 * k; x < w; x += 14 * k) { c.beginPath(); c.arc(x, y, 1.6 * k, 0, 7); c.fill(); } }
    if (type === 'grid') { c.fillStyle = blanc(0.09); for (let x = 0; x < w; x += 56 * k) c.fillRect(x, 0, k, h); for (let y = 0; y < h; y += 56 * k) c.fillRect(0, y, w, k); }
    if (type === 'stripes') { c.strokeStyle = blanc(0.06); c.lineWidth = 4 * k; for (let x = -h; x < w; x += 34 * k) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); } }
    if (type === 'court') {
      // terrain en long dans le sens de la feuille
      const L = Math.max(w, h) * 0.92, l = Math.min(L / 2, Math.min(w, h) * 0.86);
      c.save(); c.translate(w / 2, h / 2); if (h > w) c.rotate(Math.PI / 2);
      c.strokeStyle = blanc(0.12); c.lineWidth = 3 * k;
      c.strokeRect(-L / 2, -l / 2, L, l); c.beginPath();
      [[0, -l / 2, 0, l / 2], [-L * 0.33, -l / 2, -L * 0.33, l / 2], [L * 0.33, -l / 2, L * 0.33, l / 2], [-L * 0.33, 0, L * 0.33, 0]].forEach(([a, b, d, e]) => { c.moveTo(a, b); c.lineTo(d, e); });
      c.stroke(); c.restore();
    }
    if (type === 'gradient') [[w * 0.9, 0, coul.accent2 || '#FF3D6B', 0.3], [0, h, coul.accent || '#E0F50A', 0.14]].forEach(([x, y, col, a]) => {
      const g = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.6);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    });
    if (/^ram-(padel|tennis|mixte)$/.test(type)) try {
      const i = await image('/img/motifs/w32/' + type.slice(4) + '.png'), t = 620 * k;
      for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) c.drawImage(i, x, y, t, t);
      c.globalCompositeOperation = 'source-in'; c.fillStyle = blanc(0.11); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    } catch (e) { /* motif absent : fond uni */ }
  }
  const jpeg = cv => new Promise((ok, ko) => cv.toBlob(b => (b ? ok(b) : ko(new Error('image'))), 'image/jpeg', 0.93));

  /* une image par bloc ; sur téléphone et tablette, la feuille de partage (Instagram, Photos, Messages) ; sinon téléchargement */
  async function exporter(blocs, nom, echelle) {
    const fichiers = [];
    for (let i = 0; i < blocs.length; i++) {
      const b = await jpeg(await peindre(blocs[i], echelle));
      fichiers.push(new File([b], nom + (blocs.length > 1 ? '_' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' }));
    }
    const tactile = matchMedia('(pointer: coarse)').matches;
    if (tactile && navigator.canShare && navigator.canShare({ files: fichiers })) {
      try { await navigator.share({ files: fichiers }); return fichiers; } catch (e) { if (e.name === 'AbortError') return fichiers; }
    }
    fichiers.forEach((f, i) => setTimeout(() => {
      const a = document.createElement('a'), u = URL.createObjectURL(f);
      a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }, i * 400));
    return fichiers;
  }
  window.Affiche = { peindre, exporter, fond };
})();
