/* Éditeur de couleurs (club/socle/teintes.js) : quelle que soit la couleur choisie, les textes restent lisibles. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../club/socle/teintes.js');

const css = fs.readFileSync(path.join(__dirname, '../club/socle/jetons.css'), 'utf8');
const base = appli => Object.fromEntries(['jour', 'nuit'].map(m => {
  const o = {}, i = css.indexOf(`:root[data-app="${appli}"][data-mode="${m}"]`);
  css.slice(i, css.indexOf('}', i)).replace(/--c-([a-z-]+):\s*(#[0-9a-f]{6})/gi, (x, n, v) => { o[n] = v; });
  return [m, o];
}));
const PAIRES = [['text', 'background'], ['text', 'surface'], ['text', 'sunken'], ['text', 'overlay'], ['text-secondary', 'background'], ['text-secondary', 'surface'], ['text-secondary', 'sunken'],
  ['on-primary', 'primary'], ['on-structure', 'structure'], ['on-structure', 'structure-raised'], ['on-structure-secondary', 'structure'], ['on-structure-secondary', 'structure-raised'], ['structure-accent', 'structure']];
const ETATS = ['success', 'warning', 'error', 'info'];

test('couleurs : tous les textes gardent 4,5 de contraste, pour toute couleur, dans les trois applis, de jour et de nuit', () => {
  const v = ['00', '55', 'aa', 'ff'], toutes = v.flatMap(r => v.flatMap(g => v.map(b => '#' + r + g + b))), rates = [];
  for (const appli of ['dojo', 'pista', 'buvette']) {
    const b = base(appli);
    assert.ok(b.jour.primary && b.nuit.structure, appli);
    toutes.forEach((hex, i) => {
      const autre = toutes[(i * 7 + 3) % 64], tiers = toutes[(i * 11 + 5) % 64];
      for (const c of [{ action: hex }, { structure: hex }, { fond: hex }, { action: hex, structure: autre, fond: tiers }]) {
        const j = T.jetons(c, b, { texteAction: appli === 'pista', infoSuit: appli === 'buvette' });
        for (const m of ['jour', 'nuit']) {
          const t = { ...b[m], ...j[m] }, paires = PAIRES.concat(ETATS.flatMap(e => [[e, 'surface']]), appli === 'pista' ? [['primary', 'surface']].concat(c.action ? [['primary', 'background']] : []) : []);
          paires.forEach(([x, y]) => { const r = T.contraste(t[x], t[y]); if (r < 4.5) rates.push([appli, m, JSON.stringify(c), x, y, r.toFixed(2)].join(' ')); });
        }
      }
    });
  }
  assert.deepEqual(rates.slice(0, 10), []);
});

test('couleurs : la teinte choisie est gardée, et rien ne change sans choix', () => {
  const b = base('buvette'), j = T.jetons({ action: '#37c6d0' }, b);
  assert.equal(j.jour.primary, '#37c6d0');
  assert.ok(Math.abs(T.lire(j.nuit.relief).h - T.lire('#37c6d0').h) < 0.2, 'l’ombre de nuit reste de la même famille');
  assert.deepEqual(T.jetons({}, b), { jour: {}, nuit: {} });
  assert.deepEqual(T.jetons({ action: 'red;}body{display:none' }, b), { jour: {}, nuit: {} }, 'une valeur abîmée est ignorée');
});
