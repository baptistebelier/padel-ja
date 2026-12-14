// Coins en squircle (règle commune du 14/12/2026, docs/regles-design.md) : récrit le bloc « coins » à la fin de club/ds.css.
// Tous les coins arrondis passent en squircle, sauf les cercles et les pilules relevés ici dans les feuilles des 3 applis
// (border-radius 50 %, 100 %, 100 px et plus, var(--rad-pill)), qui gardent un arrondi rond.
// À relancer après l'ajout d'un rond ou d'une pilule :  node tools/coins-squircle.js
const fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '..');
const FEUILLES = ['club/ds.css', 'club/composants.css', 'club/club.css', 'club/catalogue.css', 'club/dojo.css', 'club/dojo-ui2.css',
  'club/dojo-sport.css', 'public/css/pista.css', 'public/css/pista-sport.css', 'public/css/ram.css', 'public/css/site.css', 'public/css/ko.css'];
const DEBUT = '/* === Coins en squircle (généré par tools/coins-squircle.js, ne pas modifier à la main) === */';
const FIN = '/* === fin des coins en squircle === */';
const ROND = /border-radius\s*:\s*(50%|100%|9{3,}px|[1-9]\d{2,}px|var\(--rad-pill\)|var\(--r-pill\)|calc\(var\(--nav-h\) \/ 2\))/;
// virgules de premier niveau seulement (pas celles d'un :is(…))
const decoupe = s => {
  const out = []; let d = 0, cur = '';
  for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
};
// pilules dont l'arrondi vient d'un petit rayon sur une barre fine (barres de progression)
const EN_PLUS = ['.cobarre', '.cobarre i', '#phone .tabs', '#phone .tabs .pill', 'aside.r-rail']; // + barre du bas en pilule (rayon posé par empilement.js)
const el = new Set(EN_PLUS), ps = new Set();
for (const f of FEUILLES) {
  let css = fs.readFileSync(path.join(racine, f), 'utf8');
  if (f === 'club/ds.css') css = css.split(DEBUT)[0];
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{};]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    if (!ROND.test(m[2])) continue;
    decoupe(m[1]).filter(s => !s.startsWith('@') && !/^(from|to|[\d.]+%)$/.test(s) && !/::-(moz|webkit|ms)/.test(s))
      .forEach(s => (/::/.test(s) ? ps : el).add(s));
  }
}
const bloc = `${DEBUT}
/* Chrome et Edge dessinent les squircles ; Safari garde l'arrondi rond tant qu'il ne connaît pas corner-shape. */
@supports (corner-shape: squircle) {
  :where(*, *::before, *::after) { corner-shape: squircle; }
  /* cercles et pilules : restent ronds */
  :is(${[...el].sort().join(',\n    ')}),
  [style*="border-radius:50%"], [style*="border-radius: 50%"], [style*="border-radius:999px"], [style*="border-radius: 999px"],
  input[type="radio"], input[type="range"] { corner-shape: round; }
  ${[...ps].sort().join(',\n  ')} { corner-shape: round; }
}
${FIN}
`;
const ds = path.join(racine, 'club/ds.css'), ancien = fs.readFileSync(ds, 'utf8');
const avant = ancien.split(DEBUT)[0].replace(/\s*$/, '\n\n');
const apres = ancien.includes(FIN) ? ancien.split(FIN)[1].replace(/^\s*\n/, '') : '';
fs.writeFileSync(ds, avant + bloc + apres);
console.log(`club/ds.css : ${el.size} ronds et ${ps.size} pseudo-éléments ronds gardés`);
