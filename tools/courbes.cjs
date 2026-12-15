/* Pose la courbe d'entrée commune (--ease-in, club/ds.css) sur toutes les transitions écrites sans courbe, qui prenaient
   « ease » par défaut (règles 12 et 15 de l'audit, lot V4, 15/12/2026). Ne touche ni aux transitions qui ont déjà une
   courbe (ease-out, cubic-bezier, linear, steps…), ni à « transition: none ».
   Usage : node tools/courbes.cjs fichier.css [fichier.html …] (dans les .html : blocs <style> seulement) */
const fs = require('fs');
const COURBE = /\b(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)\b|cubic-bezier\(|steps\(|linear\(|var\(--ease/;
function segments(v) {
  // découpe aux virgules de premier niveau (pas celles des parenthèses)
  const out = [];
  let d = 0, cur = '';
  for (const ch of v) {
    if (ch === '(') d++;
    if (ch === ')') d--;
    if (ch === ',' && !d) (out.push(cur), (cur = ''));
    else cur += ch;
  }
  out.push(cur);
  return out;
}
function convertit(css) {
  let n = 0;
  css = css.replace(/(^|[;{\s])(transition\s*:\s*)([^;}]+)/g, (m, a, p, v) => {
    const imp = /!important\s*$/.test(v);
    const val = v.replace(/\s*!important\s*$/, '');
    if (/^\s*(none|inherit|initial|unset)\s*$/.test(val) || /^\s*var\(/.test(val)) return m;
    const w = segments(val)
      .map(s => (COURBE.test(s) || !/\d(ms|s)\b/.test(s) ? s : (n++, s.replace(/\s*$/, '') + ' var(--ease-in)')))
      .join(',');
    return a + p + w + (imp ? ' !important' : '') ;
  });
  return { css, n };
}
let total = 0;
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8');
  let out, n = 0;
  if (f.endsWith('.html'))
    out = src.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, c, b) => {
      const r = convertit(c);
      n += r.n;
      return a + r.css + b;
    });
  else ({ css: out, n } = convertit(src));
  if (out !== src) fs.writeFileSync(f, out);
  total += n;
  if (n) console.log(f, n);
}
console.log('total', total);
