#!/usr/bin/env node
/* Génère club/socle/jetons.css à partir des réglages du design system validés dans Figma
   (fichier « /RAM · Reboot des 3 applis », clé AhFugFLRkHHh4KjuEyNTs2, version 1 du 20/12/2026).
   Une seule source : si une valeur change dans Figma, la changer ici puis relancer
   `node tools/socle-jetons.cjs`. Ne jamais modifier jetons.css à la main. */
'use strict';
const fs = require('fs');
const path = require('path');

/* Couleurs par rôle (collection « Couleurs »). Ordre : Dojo jour, Dojo nuit, Pista jour, Pista nuit,
   Buvette jour, Buvette nuit, Pista pétrole (déclinaison jour de /Pista aux couleurs pétrole). */
const MODES = ['dojo-jour', 'dojo-nuit', 'pista-jour', 'pista-nuit', 'buvette-jour', 'buvette-nuit', 'pista-petrole'];
const COULEURS = {
  background: ['#f0eef4', '#14121a', '#ebf0f1', '#0d191d', '#edf2fa', '#0f1622', '#ebf0f1'],
  surface: ['#ffffff', '#1d1a26', '#ffffff', '#142429', '#ffffff', '#17212f', '#ffffff'],
  sunken: ['#e4e0eb', '#181520', '#dce5e7', '#101e22', '#dfe8f5', '#131c29', '#dce5e7'],
  'surface-elevated': ['#ffffff', '#292536', '#ffffff', '#1f343a', '#ffffff', '#233044', '#ffffff'],
  overlay: ['#ffffff', '#353042', '#ffffff', '#2a414a', '#ffffff', '#2f3f59', '#ffffff'],
  text: ['#1b1626', '#e6e8eb', '#0c2a31', '#e6e8eb', '#0d2145', '#e6e8eb', '#0c2a31'],
  'text-secondary': ['#5b5568', '#a9a5b4', '#445c64', '#abb8bc', '#4b5e7e', '#a0a9b8', '#445c64'],
  border: ['#d5cfdf', '#3a3549', '#c8d5d8', '#304950', '#c9d6e8', '#35455d', '#c8d5d8'],
  primary: ['#c6ff34', '#bedb75', '#d81e4a', '#e07b92', '#2160cc', '#86a4d5', '#d81e4a'],
  'on-primary': ['#1b1626', '#1b1626', '#ffffff', '#2a0610', '#ffffff', '#0b1830', '#ffffff'],
  structure: ['#2a2140', '#332a4a', '#640d25', '#4a1625', '#102b5c', '#1c3357', '#0b3b45'],
  'structure-raised': ['#3b3057', '#453a61', '#821836', '#662438', '#1d3f7c', '#2a4672', '#14515d'],
  'on-structure': ['#f6f4fa', '#e6e8eb', '#fff4f6', '#f3e6e9', '#f3f7ff', '#e6e8eb', '#f0fafb'],
  'on-structure-secondary': ['#b9afcb', '#b9afcb', '#ebb4c1', '#dba9b5', '#a9c4ee', '#a9c0e2', '#a5cbd2'],
  'structure-accent': ['#c6ff34', '#bedb75', '#ff9db2', '#e07b92', '#8bbbff', '#86a4d5', '#ff9db2'],
  success: ['#1b7a4b', '#6cc79a', '#1b7a4b', '#6cc79a', '#1b7a4b', '#6cc79a', '#1b7a4b'],
  warning: ['#9a5b00', '#e0b064', '#9a5b00', '#e0b064', '#9a5b00', '#e0b064', '#9a5b00'],
  error: ['#c0271c', '#f0948b', '#9e3708', '#f0a27c', '#c0271c', '#f0948b', '#9e3708'],
  info: ['#6a3fc4', '#b49ce6', '#0b5f6e', '#7fc4cf', '#2160cc', '#8fb2ea', '#0b5f6e'],
  scrim: ['#1b162680', '#08070b80', '#0c2a3180', '#050b0d80', '#0d214580', '#060a1280', '#0c2a3180'],
};

/* Bloc de variables couleur d'un mode. Le contour et l'ombre dure du bouton principal ont la même couleur :
   le texte le jour, le texte secondaire la nuit (relief-outline = relief-shadow). */
function bloc(i, nuit) {
  const l = Object.entries(COULEURS).map(([k, v]) => `  --c-${k}: ${v[i]};`);
  l.push(`  --c-relief: var(${nuit ? '--c-text-secondary' : '--c-text'});`);
  l.push(`  color-scheme: ${nuit ? 'dark' : 'light'};`);
  return l.join('\n');
}

const sel = (app, mode, teinte) =>
  `:root[data-app="${app}"]${mode ? `[data-mode="${mode}"]` : ''}${teinte ? `[data-teinte="${teinte}"]` : ''}`;

let css = `/* === Jetons du design system /RAM (version 1, validée le 20/12/2026) ===
   Généré par tools/socle-jetons.cjs depuis les réglages Figma : ne pas modifier à la main.
   L'appli se choisit par <html data-app="dojo|pista|buvette">, le mode par data-mode="jour|nuit"
   (sans data-mode : celui de l'appareil). /Pista a une déclinaison data-teinte="petrole". */

:root {
  /* Espacements : échelle unique de 8 (4, 8, 16, 24, 32, 48), en rem pour suivre la taille du texte */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;

  /* Rayons (coins en squircle partout où le navigateur le permet) */
  --radius-card: 24px;
  --radius-control: 16px;
  --radius-inner: 12px;
  --radius-small: 8px;
  --radius-pill: 999px;
  --radius-window: 32px;

  /* Tailles */
  --size-tap: 2.75rem;      /* 44 : zone touchable minimale */
  --size-button: 3rem;      /* 48 */
  --size-icon: 1.5rem;      /* 24 */
  --size-icon-small: 1.25rem; /* 20 */
  --size-bottom-bar: 4rem;  /* 64 */
  --size-sidebar: 15rem;    /* 240 */
  --size-sidebar-folded: 4.5rem;

  /* Mouvement : ressort vif spring(380, 26) ≈ 280 ms, ressort doux spring(170, 21) pour les grands déplacements */
  --ease-vif: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-doux: cubic-bezier(0.32, 1.25, 0.5, 1);
  --ease-sortie: cubic-bezier(0.4, 0, 1, 1);
  --duree-entree: 280ms;
  --duree-courte: 160ms;
  --duree-longue: 480ms;
  --stagger: 70ms;

  /* Textes : Anton pour les titres, scores et terrains ; Work Sans pour tout le reste */
  --font-titre: 'Anton', 'Arial Narrow', sans-serif;
  --font-texte: 'Work Sans', system-ui, sans-serif;
  --t-affiche: 400 3rem/1.333 var(--font-titre);
  --t-ecran: 400 1.75rem/1.429 var(--font-titre);
  --t-section: 400 1.25rem/1.6 var(--font-titre);
  --t-score: 400 1.5rem/1.333 var(--font-titre);
  --t-score-tv: 400 6rem/1.25 var(--font-titre);
  --t-carte: 600 1.125rem/1.333 var(--font-texte);
  --t-corps: 400 1rem/1.5 var(--font-texte);
  --t-corps-fort: 600 1rem/1.5 var(--font-texte);
  --t-petit: 400 0.875rem/1.429 var(--font-texte);
  --t-petit-fort: 600 0.875rem/1.429 var(--font-texte);
  /* Écran TV de /Pista : 5 tailles de titre, 4 de texte */
  --t-tv-titre-28: 400 1.75rem/1.1 var(--font-titre);
  --t-tv-titre-40: 400 2.5rem/1.1 var(--font-titre);
  --t-tv-titre-56: 400 3.5rem/1.1 var(--font-titre);
  --t-tv-titre-72: 400 4.5rem/1.1 var(--font-titre);
  --t-tv-titre-88: 400 5.5rem/1.1 var(--font-titre);
  --t-tv-texte-20: 600 1.25rem/1.3 var(--font-texte);
  --t-tv-texte-26: 600 1.625rem/1.3 var(--font-texte);
  --t-tv-texte-32: 600 2rem/1.3 var(--font-texte);
  --t-tv-texte-40: 600 2.5rem/1.3 var(--font-texte);

  /* Ombres en trois couches : contact serré, ambiante douce, reflet de bord */
  --ombre-teinte: 20 15 36;
  --elevation-1: 0 1px 2px rgb(var(--ombre-teinte) / 0.10), 0 4px 12px rgb(var(--ombre-teinte) / 0.05), inset 0 1px 0 rgb(255 255 255 / 0.16);
  --elevation-2: 0 1px 3px rgb(var(--ombre-teinte) / 0.14), 0 12px 28px rgb(var(--ombre-teinte) / 0.12), inset 0 1px 0 rgb(255 255 255 / 0.16);
  --elevation-3: 0 2px 4px rgb(var(--ombre-teinte) / 0.16), 0 24px 56px rgb(var(--ombre-teinte) / 0.22), inset 0 1px 0 rgb(255 255 255 / 0.16);
  --relief: 4px 4px 0 var(--c-relief);

  /* Zones système (encoche, barre de geste) : jamais de contrôle dessous */
  --safe-haut: env(safe-area-inset-top, 0px);
  --safe-bas: env(safe-area-inset-bottom, 0px);
}
`;

for (const app of ['dojo', 'pista', 'buvette']) {
  const j = MODES.indexOf(app + '-jour');
  const n = MODES.indexOf(app + '-nuit');
  css += `\n/* --- /${app[0].toUpperCase() + app.slice(1)} --- */\n`;
  css += `${sel(app)},\n${sel(app, 'jour')} {\n${bloc(j, false)}\n}\n`;
  css += `${sel(app, 'nuit')} {\n${bloc(n, true)}\n}\n`;
  css += `@media (prefers-color-scheme: dark) {\n  ${sel(app)}:not([data-mode]) {\n${bloc(n, true).replace(/^/gm, '  ')}\n  }\n}\n`;
}
const p = MODES.indexOf('pista-petrole');
css += `\n/* --- /Pista, déclinaison pétrole (jour seulement) --- */\n${sel('pista', 'jour', 'petrole')},\n${sel('pista', '', 'petrole')}:not([data-mode="nuit"]) {\n${bloc(p, false)}\n}\n`;
css += `\n/* La nuit, la hiérarchie passe par la luminosité des surfaces : ombres plus discrètes */\n:root[data-mode="nuit"] { --ombre-teinte: 0 0 0; }\n`;

const out = path.join(__dirname, '..', 'club', 'socle', 'jetons.css');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, css);
console.log('écrit', path.relative(process.cwd(), out), css.length, 'octets');
