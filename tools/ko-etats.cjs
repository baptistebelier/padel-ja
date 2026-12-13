/* Refait club/ko-etats.js (texte d un état vide -> code P/D/B) à partir de docs/etats-vides.md : node tools/ko-etats.cjs docs/etats-vides.md club/ko-etats.js, puis npx prettier --write club/ko-etats.js */
const fs = require('fs'), [doc, out] = process.argv.slice(2);
const KO = require(require('path').resolve('club/ko-scenes.js'));
const norm = t => t.toLowerCase().replace(/[’`]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const rows = []; const vus = new Set();
for (const l of fs.readFileSync(doc, 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\| ([PDB]\d\d)L? \| [^|]*\| ([^|]*)\|/); if (!m) continue;
  const code = m[1]; if (!KO.ETATS[code]) continue;
  for (const q of m[2].matchAll(/«\s*([^»]+?)\s*»/g)) {
    const k = norm(q[1].replace(/\$\{[^}]*\}|\([^)]*\)/g, ' ')).slice(0, 40);
    if (k.length < 8 || vus.has(k)) continue; vus.add(k); rows.push([k, code]);
  }
}
const js = `/* Kō : quel état vide est affiché, d'après son texte (titre ou phrase), pour choisir la scène de la mascotte.
   Table tirée de docs/etats-vides.md (colonne « Texte exact ») ; les scènes : club/ko-scenes.js (RAM_KO).
   koEtat("Le mur est vide") donne "B01" ; koBloc(code ou texte) donne le bloc à poser dans .r-empty__ko (vide si inconnu).
   Refaire la table : node tools/ko-etats.cjs docs/etats-vides.md club/ko-etats.js. */
(function (racine) {
  const TEXTES = ${JSON.stringify(rows)};
  const norm = t => String(t || '').replace(/<[^>]*>/g, ' ').toLowerCase().replace(/[\\u2019\`]/g, "'").normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const koEtat = (...textes) => {
    for (const t of textes) {
      const n = norm(t); if (n.length < 8) continue;
      const r = TEXTES.find(([k]) => n.startsWith(k) || k.startsWith(n.slice(0, 40)));
      if (r) return r[1];
    }
    return null;
  };
  // /css/ko.css (et ses images) est servi par le serveur /RAM, pas par la démo GitHub Pages qui ne copie que club/ :
  // /Pista l'écrit elle-même (theme.js) ; /Buvette et /Dojo le chargent ici quand leurs scripts arrivent réunis
  // par le serveur (b-….js, lib/bundle.js). Sans la feuille, pas de Kō : le picto reste.
  const doc = typeof document !== 'undefined' ? document : null;
  let servi = !!(doc && doc.querySelector('link[href$="/css/ko.css"]'));
  if (doc && !servi && doc.querySelector('script[src^="b-"], script[src*="/b-"]')) {
    const l = doc.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/css/ko.css';
    doc.head.appendChild(l);
    servi = true;
  }
  const koBloc = (...cles) => {
    if (!racine.RAM_KO || !servi) return '';
    const code = /^[PDB]\\d\\d$/.test(cles[0] || '') ? cles[0] : koEtat(...cles);
    return code ? racine.RAM_KO.html(code) : '';
  };
  racine.koEtat = koEtat;
  racine.koBloc = koBloc;
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(out, js); console.log(rows.length, 'textes');
