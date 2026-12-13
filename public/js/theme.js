/* Thème jour / nuit de l'interface : mémorisé sur l'appareil, sinon celui du système */
(function () {
  const KEY = 'padelja-theme';
  const root = document.documentElement;
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const system = () => (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  /* direction artistique « sport » : toujours active dans les pages de pista.css depuis le 13/12/2026 (plus de retour à l'ancien style).
     La feuille est écrite juste après pista.css (ce script la suit dans chaque page). */
  if (document.querySelector('link[href^="/css/pista.css"]')) {
    root.dataset.da = 'sport';
    root.dataset.app = 'pista';   // jetons du socle commun (club/ds.css, html[data-app="pista"])
    document.write('<link rel="stylesheet" href="/club/composants.css"><link rel="stylesheet" href="/css/ko.css"><link rel="stylesheet" href="/css/pista-sport.css"><script src="/club/ko-scenes.js"><\/script><script src="/club/ko-etats.js"><\/script>');   // composants communs (socle, lot 2), puis la DA
  }
  /* fonds jour et nuit : gris teinté du rouge du menu, calculés par /css/pista.css et /css/site.css (plus de nuit « bordeaux B » posée ici) */
  function apply(t) {
    root.dataset.theme = t;
    root.dataset.mode = t === 'light' ? 'jour' : 'nuit';   // nom lu par le socle /club/ds.css
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = root.dataset.da === 'sport' ? (t === 'light' ? '#E8EDEE' : '#00161B') : (t === 'light' ? '#F1EDEE' : '#1F171B');
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
      b.setAttribute('aria-label', t === 'light' ? 'Passer en mode nuit' : 'Passer en mode jour');
      const s = b.querySelector('span'); if (s) s.textContent = t === 'light' ? 'Mode nuit' : 'Mode jour';
    });
  }
  apply(saved() || system());
  // style de l'interface : épuré, street dosé (par défaut) ou full street
  try { const st = localStorage.getItem('padelja-style'); if (st) root.dataset.style = st; } catch (e) {}
  // taille du texte (Profil › Apparence)
  try { const tx = localStorage.getItem('pista-texte'); if (tx) root.dataset.texte = tx; } catch (e) {}
  // forme des coins : droits par défaut, arrondis au choix (Profil)
  try { const co = localStorage.getItem('padelja-coins'); if (co) root.dataset.coins = co; } catch (e) {}
  // fond de l'interface : motif /RAM padel et tennis par défaut ; points, padel, tennis ou uni au choix
  let fond = 'ram-mixte'; try { fond = localStorage.getItem('padelja-fond') || fond; } catch (e) {}
  root.dataset.fond = fond;
  // intensité du motif (Profil › Apparence, 0 à 100 %, 45 % = rendu d'origine) : variable --motif-op lue par pista-sport.css
  const motifOp = v => { v = Math.max(0, Math.min(100, Math.round(+v / 5) * 5)); root.style.setProperty('--motif-op', String(+(v / 45).toFixed(4))); return v; };
  try { const mo = localStorage.getItem('pista-motif'); if (mo !== null && mo !== '' && !isNaN(+mo)) motifOp(mo); } catch (e) {}
  if (window.matchMedia) matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (!saved()) apply(system()); });
  window.UITheme = {
    MOTIF_DEFAUT: 45,
    motif(v, garder) { v = motifOp(v); if (garder) { try { localStorage.setItem('pista-motif', String(v)); } catch (e) {} } return v; },
    toggle() { const t = root.dataset.theme === 'light' ? 'dark' : 'light'; try { localStorage.setItem(KEY, t); } catch (e) {} apply(t); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-theme-toggle]'); if (b) { e.preventDefault(); UITheme.toggle(); } });
  document.addEventListener('DOMContentLoaded', () => apply(root.dataset.theme));
})();

/* pas de zoom au pincement ni au double-tap dans l'interface (téléphone, iPad) ;
   seules les zones .pinch-zoom (tableau final) gèrent leur propre zoom */
(function () {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1 && !(e.target.closest && e.target.closest('.pinch-zoom'))) e.preventDefault();
  }, { passive: false });
})();
