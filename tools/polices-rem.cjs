/* Passe les tailles de texte des feuilles de style de px en rem (règle 16 de l'audit, lot V3, 15/12/2026).
   À 16 px de base (réglage par défaut des navigateurs), le rendu est strictement identique ; si la personne agrandit le
   texte dans les réglages de son navigateur, tout suit. Convertit : font-size, la taille (et l'interligne en px) du
   raccourci font:, et les jetons --t1…--t6. Dans les .html, seuls les blocs <style> sont touchés.
   Usage : node tools/polices-rem.cjs fichier.css [fichier.html …] */
const fs = require('fs');
const rem = n => {
  const v = +(n / 16).toFixed(4);
  return (v === 0 ? '0' : String(v).replace(/^0\./, '.')) + 'rem';
};
const pxEnRem = s => s.replace(/(^|[^\w.-])(\d*\.?\d+)px\b/g, (m, a, n) => a + rem(+n));
function convertitCss(css) {
  let n = 0;
  css = css.replace(/(font-size\s*:\s*)([^;}]+)/g, (m, a, v) => {
    const w = pxEnRem(v);
    if (w !== v) n++;
    return a + w;
  });
  css = css.replace(/((?:^|[;{\s])font\s*:\s*)([^;}]+)/g, (m, a, v) => {
    // seule la taille (et l'interligne collé par /) : le premier « Npx » ou « Npx/Npx » du raccourci
    const w = v.replace(/(^|\s)(\d*\.?\d+)px(?:\/(\d*\.?\d+)px)?(?=[\s/]|$)/, (m2, s, t, l) => s + rem(+t) + (l ? '/' + rem(+l) : ''));
    if (w !== v) n++;
    return a + w;
  });
  css = css.replace(/(--t\d\s*:\s*)(\d*\.?\d+)px/g, (m, a, t) => (n++, a + rem(+t)));
  return { css, n };
}
let total = 0;
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8');
  let out, n = 0;
  if (f.endsWith('.html')) {
    out = src.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, c, b) => {
      const r = convertitCss(c);
      n += r.n;
      return a + r.css + b;
    });
  } else {
    const r = convertitCss(src);
    out = r.css;
    n = r.n;
  }
  if (out !== src) fs.writeFileSync(f, out);
  total += n;
  if (n) console.log(f, n);
}
console.log('total', total);
