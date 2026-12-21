/* Nouvelle /Dojo — génère dojo/ancien.css : les feuilles de l'ancienne /Dojo (dans l'ordre de coach.html), appliquées
   seulement à l'intérieur des blocs .dj-ancien (écrans pas encore redessinés), grâce à @scope.
   Les règles qui visent la racine (:root, html, body seuls) visent ici le bloc lui-même (:scope), pour que les variables
   de l'ancien style y existent. @keyframes et @font-face restent globales.
   À relancer après toute modification d'une ancienne feuille : node club/dojo/ancien-generer.js */
const fs = require('fs'),
  path = require('path'),
  ROOT = path.join(__dirname, '..'),
  FEUILLES = ['ds.css', 'dojo.css', 'dojo-ui2.css', 'composants.css', 'dojo-sport.css'];

/* découpe un texte CSS en éléments de premier niveau : { prelude, corps } ou { brut } */
function decouper(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    // espaces et commentaires
    if (/\s/.test(css[i])) {
      i++;
      continue;
    }
    if (css.startsWith('/*', i)) {
      const f = css.indexOf('*/', i + 2);
      i = f < 0 ? css.length : f + 2;
      continue;
    }
    // prélude jusqu'à { ou ;
    let j = i,
      q = '';
    while (j < css.length) {
      const c = css[j];
      if (q) {
        if (c === '\\') j++;
        else if (c === q) q = '';
      } else if (c === '"' || c === "'") q = c;
      else if (css.startsWith('/*', j)) {
        const f = css.indexOf('*/', j + 2);
        j = f < 0 ? css.length : f + 1;
      } else if (c === '{' || c === ';') break;
      j++;
    }
    if (css[j] === ';') {
      out.push({ brut: css.slice(i, j + 1) });
      i = j + 1;
      continue;
    }
    // corps jusqu'à l'accolade fermante correspondante
    let k = j + 1,
      n = 1;
    q = '';
    while (k < css.length && n) {
      const c = css[k];
      if (q) {
        if (c === '\\') k++;
        else if (c === q) q = '';
      } else if (c === '"' || c === "'") q = c;
      else if (css.startsWith('/*', k)) {
        const f = css.indexOf('*/', k + 2);
        k = f < 0 ? css.length : f + 1;
      } else if (c === '{') n++;
      else if (c === '}') n--;
      k++;
    }
    out.push({ prelude: css.slice(i, j).trim(), corps: css.slice(j + 1, k - 1) });
    i = k;
  }
  return out;
}
/* sépare une liste de sélecteurs sur les virgules de premier niveau */
function virgules(s) {
  const l = [];
  let p = 0,
    a = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(' || s[i] === '[') p++;
    else if (s[i] === ')' || s[i] === ']') p--;
    else if (s[i] === ',' && !p) {
      l.push(s.slice(a, i));
      a = i + 1;
    }
  }
  l.push(s.slice(a));
  return l.map(x => x.trim()).filter(Boolean);
}
const RACINE =
  /^(:root|html|body)((\[[^\]]*\]|\.[\w-]+|:not\([^()]*\)|:has\([^()]*\)|:is\([^()]*\)|:where\([^()]*\))*)$/;
function selecteurs(prelude) {
  return virgules(prelude)
    .map(s => {
      // « html[data-mode=nuit] » seul : le bloc, quand la racine porte l'attribut
      const m = s.match(RACINE);
      if (m) return m[2] ? `${m[1] === 'body' ? 'body' : ':root'}${m[2]} :scope` : ':scope';
      // « body .x » ou « html .x » : l'ancêtre est hors du bloc, la règle marche telle quelle
      return s;
    })
    .join(', ');
}
function traiter(items, dedans) {
  let h = '';
  for (const x of items) {
    if (x.brut) {
      if (!/^@(import|charset)/i.test(x.brut)) h += (dedans ? '' : '') + x.brut + '\n';
      continue;
    }
    const p = x.prelude;
    if (/^@(keyframes|-webkit-keyframes|font-face|property|counter-style|page)\b/i.test(p)) continue; // gardées à part
    if (/^@(media|supports|container|layer)\b/i.test(p)) {
      h += `${p}{${traiter(decouper(x.corps), true)}}\n`;
      continue;
    }
    if (p.startsWith('@')) continue;
    h += `${selecteurs(p)}{${x.corps}}\n`;
  }
  return h;
}
function globales(items) {
  let h = '';
  for (const x of items) {
    if (x.prelude && /^@(keyframes|-webkit-keyframes|font-face|property)\b/i.test(x.prelude))
      h += `${x.prelude}{${x.corps}}\n`;
    else if (x.prelude && /^@(media|supports)\b/i.test(x.prelude)) {
      const g = globales(decouper(x.corps));
      if (g) h += `${x.prelude}{${g}}\n`;
    }
  }
  return h;
}
let dehors = '',
  dedans = '';
for (const f of FEUILLES) {
  // les adresses relatives des anciennes feuilles partent de club/ : ancien.css vit dans club/dojo/
  const texte = fs
    .readFileSync(path.join(ROOT, f), 'utf8')
    .replace(/url\((['"]?)((?:img|motifs|fonts)\/[^'")]+)\1\)/gi, 'url($1../$2$1)');
  const items = decouper(texte);
  dehors += globales(items);
  dedans += `/* ${f} */\n` + traiter(items);
}
const entete =
  '/* FICHIER GÉNÉRÉ par dojo/ancien-generer.js : ne pas modifier à la main.\n   Style de l’ancienne /Dojo, limité aux blocs .dj-ancien (écrans pas encore redessinés). */\n';
fs.writeFileSync(path.join(__dirname, 'ancien.css'), entete + dehors + '@scope (.dj-ancien) {\n' + dedans + '}\n');
console.log('ancien.css :', Math.round((entete + dehors + dedans).length / 1024), 'Ko');
