/* =========================================================================
   /Pista — Moteur partagé (serveur Node + navigateur)
   Score, formats FFT, formules (poules, qualifications, tableau final),
   tirage au sort par cartes, programmation, repos et contrôles réglementaires.
   ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------------------------------------------------------------
     FORMATS DE JEU (Guide de la compétition padel 2027 — Chap. I)
     --------------------------------------------------------------------- */
  const FORMATS = {
    A1: { name: '3 sets à 6 jeux, jeu décisif à 6/6', sets: 3, games: 6, tbAt: 6, stbLast: false, decisive: false },
    A2: { name: '3 sets à 6 jeux, JD à 6/6, point décisif', sets: 3, games: 6, tbAt: 6, stbLast: false, decisive: true },
    B1: { name: '2 sets à 6 jeux (JD 6/6) + super JD à 10', sets: 3, games: 6, tbAt: 6, stbLast: true, decisive: false },
    B2: { name: '2 sets à 6 jeux + super JD, point décisif', sets: 3, games: 6, tbAt: 6, stbLast: true, decisive: true },
    C1: { name: '2 sets à 4 jeux (JD 4/4) + super JD à 10', sets: 3, games: 4, tbAt: 4, stbLast: true, decisive: false },
    C2: { name: '2 sets à 4 jeux + super JD, point décisif', sets: 3, games: 4, tbAt: 4, stbLast: true, decisive: true },
    D1: { name: '1 set à 9 jeux, JD à 8/8', sets: 1, games: 9, tbAt: 8, stbLast: false, decisive: false },
    D2: { name: '1 set à 9 jeux, JD à 8/8, point décisif', sets: 1, games: 9, tbAt: 8, stbLast: false, decisive: true },
    E:  { name: '1 super jeu décisif à 10 points', sets: 1, stbOnly: true, decisive: false },
    F:  { name: '1 set à 4 jeux, JD à 3/3, point décisif', sets: 1, games: 4, tbAt: 3, stbLast: false, decisive: true }
  };
  const FORMAT_KEYS = Object.keys(FORMATS);
  const REST = { A: 90, B: 60, C: 30, D: 30, E: 0, F: 15 };           // minutes (Chap. I « temps de repos »)
  const DEFAULT_DUR = { A: 95, B: 80, C: 50, D: 55, E: 20, F: 25 };   // estimations ajustables
  const NOT_EF = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];

  /* ---------------------------------------------------------------------
     CAHIERS DES CHARGES (Chap. III — tournois seniors par paires)
     --------------------------------------------------------------------- */
  const CATEGORIES = {
    P25:   { formats: ['C1', 'C2', 'D1', 'D2', 'E', 'F'], selection: 'date', days: 1, minPairs: { Messieurs: 4, Dames: 4, Mixte: 4 },
             balls: '3 balles neuves par piste', ja: 'JAP1 minimum', forbid: 'Dames : TOP 3 000 — Messieurs : TOP 30 000', note: 'Formats E ou F conseillés.' },
    P50:   { formats: NOT_EF, selection: 'date', days: 3, minPairs: { Messieurs: 4, Dames: 4, Mixte: 4 },
             balls: '3 balles neuves par piste', ja: 'JAP1 minimum', forbid: 'Dames : TOP 1 000 — Messieurs : TOP 10 000' },
    P100:  { formats: NOT_EF, selection: 'date', days: 3, minPairs: { Messieurs: 8, Dames: 4, Mixte: 8 },
             balls: '3 / piste & 3 / match à partir des 1/2 finales', ja: 'JAP1 minimum', forbid: 'Dames : TOP 500 — Messieurs : TOP 5 000',
             classBalls: 'Obligatoire perdants 1/2 F' },
    P250:  { formats: NOT_EF, finalFormats: ['A1', 'A2', 'B1', 'B2'], selection: 'date', days: 3, minPairs: { Messieurs: 12, Dames: 4, Mixte: 12 },
             balls: '3 / piste & 3 / match à partir des 1/2 finales', ja: 'JAP2 minimum', forbid: 'Dames : TOP 100 — Messieurs : TOP 1 000',
             classBalls: 'Obligatoire perdants 1/2 F', note: 'Finale en A1 / A2 / B1 / B2.' },
    P500:  { formats: NOT_EF, finalFormats: ['A1', 'A2', 'B1', 'B2'], semiFormats: ['A1', 'A2', 'B1', 'B2'], selection: 'weight', deadlineDays: 7, days: 3,
             minPairs: { Messieurs: 24, Dames: 8, Mixte: 24 }, balls: '3 balles neuves par match', ja: 'JAP2 minimum',
             note: '1/2 finales et finale en A1 / A2 / B1 / B2. Sélection au poids, clôture J-7 à 23h59.' },
    P1000: { formats: ['A1', 'A2', 'B1', 'B2'], selection: 'weight', deadlineDays: 7, days: 3, minPairs: { Messieurs: 24, Dames: 16, Mixte: 24 },
             balls: '3 balles neuves par match', ja: 'JAP2 minimum', note: 'Sélection au poids, clôture J-7 à 23h59.' },
    P2000: { formats: ['A1', 'B1'], selection: 'weight', deadlineDays: 14, days: 3, minPairs: { Messieurs: 24, Dames: 24, Mixte: 24 },
             balls: '3 balles / match, changement au 3e set (format A1)', ja: 'JAP3', note: 'Qualifs & 1/16 en B1, A1 à partir des 1/8. Clôture J-14.' }
  };

  const FORMULAS = {
    tf: 'Tableau final direct',
    qualif_tf: 'Qualifications + tableau final',
    poules_tf: 'Poules + tableau final',
    poules: 'Poules uniquement'
  };

  const ROUND_NAMES = { 2: 'Finale', 4: '1/2 finale', 8: '1/4 de finale', 16: '1/8 de finale', 32: '1/16 de finale', 64: '1/32 de finale', 128: '1/64 de finale' };
  const ROUND_SHORT = { 2: 'F', 4: '1/2', 8: '1/4', 16: '1/8', 32: '1/16', 64: '1/32', 128: '1/64' };
  const PHASE_ORDER = { P: 0, Q: 1, TF: 2 };
  const POULE_CONSO = 'Conso';   // poule des perdants du 1er tour du tableau (consolante à 3 paires)
  const phaseDe = m => (m.conso ? PHASE_ORDER.TF : PHASE_ORDER[m.phase]);   // la poule de consolante se joue après le 1er tour du tableau
  const POULE_NQ = 'NQ';        // poule des non-qualifiés des poules (places après le tableau final), P25 et P50
  const pouleLabel = P => (P && P.nq ? `Places ${P.a} à ${P.a + P.size - 1} · Poule` : P && P.conso ? 'Consolante · Poule' : 'Poule ' + (P ? P.id : ''));
  /* poule des non-qualifiés : réglage du tournoi, sinon oui par défaut en P25 et P50 */
  const pouleNqActive = t => (t.pouleNonQualifies ? t.pouleNonQualifies === 'poule' : ['P25', 'P50'].includes(t.category));
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const other = t => (t === 'A' ? 'B' : 'A');
  const uid = (p = '') => p + Math.random().toString(36).slice(2, 9);
  const MIN = 60000;

  /* ---------------------------------------------------------------------
     SCORE EN DIRECT — rejoue l'historique des points (annulation fiable)
     --------------------------------------------------------------------- */
  function computeScore(fk, points, firstServer) {
    const f = FORMATS[fk] || FORMATS.B2;
    const need = Math.ceil(f.sets / 2);
    const sets = [];
    const won = { A: 0, B: 0 };
    let g = { A: 0, B: 0 }, p = { A: 0, B: 0 };
    let server = firstServer || 'A', tbFirst = null, winner = null;
    const modeFor = () => (f.stbOnly || (f.stbLast && sets.length === f.sets - 1) ? 'stb' : 'game');
    let mode = modeFor();
    if (mode !== 'game') tbFirst = server;

    function endSet(w, tb) {
      sets.push({ A: g.A, B: g.B, tb: mode === 'tb' ? tb : null, stb: mode === 'stb' ? tb : null, w });
      won[w]++;
      g = { A: 0, B: 0 }; p = { A: 0, B: 0 };
      if (won[w] >= need) winner = w;
      else { mode = modeFor(); if (mode !== 'game') tbFirst = server; }
    }

    for (const w of points || []) {
      if (winner) break;
      const l = other(w);
      p[w]++;
      if (mode === 'game') {
        const gameWon = f.decisive ? p[w] >= 4 : p[w] >= 4 && p[w] - p[l] >= 2;
        if (gameWon) {
          g[w]++; p = { A: 0, B: 0 }; server = other(server);
          if (g[w] >= f.games && g[w] - g[l] >= 2) endSet(w, null);
          else if (g.A === f.tbAt && g.B === f.tbAt) { mode = 'tb'; tbFirst = server; }
        }
      } else {
        const target = mode === 'tb' ? 7 : 10;
        if (p[w] >= target && p[w] - p[l] >= 2) {
          const tb = { A: p.A, B: p.B };
          if (mode === 'tb') g[w]++;
          server = other(tbFirst);
          endSet(w, tb);
        } else if ((p.A + p.B) % 2 === 1) server = other(server);
      }
    }
    return {
      format: fk, sets, games: g, points: p, mode, server, winner, setsWon: won,
      labels: pointLabels(p, mode, f.decisive),
      decisivePoint: !winner && f.decisive && mode === 'game' && p.A === 3 && p.B === 3
    };
  }

  /* découpage de l'historique des points en jeux (pour ajouter / retirer un jeu) */
  const gameKey = sc => `${sc.sets.length}:${sc.games.A}:${sc.games.B}`;
  function gameSegments(fk, points, firstServer) {
    const out = [];
    let from = 0, prev = gameKey(computeScore(fk, [], firstServer));
    for (let i = 1; i <= (points || []).length; i++) {
      const k = gameKey(computeScore(fk, points.slice(0, i), firstServer));
      if (k !== prev) { out.push({ from, to: i, w: points[i - 1] }); from = i; prev = k; }
    }
    return out;
  }

  function pointLabels(p, mode, decisive) {
    if (mode !== 'game') return { A: String(p.A), B: String(p.B) };
    const L = ['0', '15', '30', '40'];
    if (p.A >= 3 && p.B >= 3) {
      if (decisive || p.A === p.B) return { A: '40', B: '40' };
      return p.A > p.B ? { A: 'AV', B: '40' } : { A: '40', B: 'AV' };
    }
    return { A: L[Math.min(p.A, 3)], B: L[Math.min(p.B, 3)] };
  }

  function pointFlags(fk, points, firstServer) {
    const s0 = computeScore(fk, points, firstServer);
    const out = { A: null, B: null, decisive: s0.decisivePoint };
    if (s0.winner) return out;
    for (const X of ['A', 'B']) {
      const s1 = computeScore(fk, (points || []).concat(X), firstServer);
      if (s1.winner === X) out[X] = 'BALLE DE MATCH';
      else if (s1.sets.length > s0.sets.length) out[X] = 'BALLE DE SET';
      else if (s0.mode === 'game' && X !== s0.server && s1.games[X] > s0.games[X]) out[X] = 'BALLE DE BREAK';
    }
    return out;
  }

  function setsText(sets) {
    return (sets || []).map(s => {
      if (s.stb) return `[${s.stb.A}-${s.stb.B}]`;
      let t = `${s.A}-${s.B}`;
      if (s.tb) t += `(${Math.min(s.tb.A, s.tb.B)})`;
      return t;
    }).join(' ');
  }

  function manualToSets(fk, arr) {
    const f = FORMATS[fk] || FORMATS.B2;
    return (arr || []).map((s, i) => {
      const a = +s[0], b = +s[1];
      const isStb = f.stbOnly || (f.stbLast && i === f.sets - 1);
      if (isStb) return { A: 0, B: 0, stb: { A: a, B: b }, tb: null, w: a > b ? 'A' : 'B' };
      return { A: a, B: b, tb: null, stb: null, w: a > b ? 'A' : 'B' };
    });
  }

  /* ---------------------------------------------------------------------
     PAIRES : poids, sélection, liste d'attente
     --------------------------------------------------------------------- */
  const NC_RANK = 1000000; /* au-delà de tout classement réel (les derniers messieurs dépassent 60 000) */
  const rankOf = pl => { const r = parseInt(pl && pl.rank, 10); return isNaN(r) ? NC_RANK : r; };
  const weightOf = pair => rankOf(pair.p1) + rankOf(pair.p2);
  /* poids affiché : NC seulement si un des deux joueurs n'a pas de classement */
  const weightLabel = pair => (rankOf(pair.p1) === NC_RANK || rankOf(pair.p2) === NC_RANK ? 'NC' : String(weightOf(pair)));
  const isPair = t => typeof t === 'string' && t !== 'BYE' && t.indexOf(':') < 0;

  /* ---------- paires fictives (simulation d'un tirage) ----------
     Marquées dans leurs données : pair.fictif et p1.fictif / p2.fictif. Elles ne laissent aucune trace réelle
     (base joueurs, participations, statistiques, /Buvette) et empêchent la clôture tant qu'il en reste. */
  const isFictif = p => !!(p && (p.fictif || (p.p1 && p.p1.fictif) || (p.p2 && p.p2.fictif)));
  const hasFictifs = T => ((T && T.pairs) || []).some(isFictif);
  /* paires manquantes pour remplir le tableau : capacité maxPairs (16 si elle n'est pas définie, comme la sélection) ;
     toutes les paires non retirées comptent, vraies ou fictives ; les wild-cards sont comprises dans la capacité */
  const fictifsMissing = T => Math.max(0, (+T.tournament.maxPairs || 16) - T.pairs.filter(p => !p.withdrawn).length);

  function tokenLabel(t) {
    if (t === 'BYE') return 'Exempt';
    if (typeof t !== 'string') return '';
    if (t.startsWith('q:')) return 'Qualifié ' + t.slice(2);
    if (t.startsWith('g:')) { const [, L, r] = t.split(':'); return (r === '1' ? '1er' : r + 'e') + ' poule ' + L; }
    return '';
  }

  function selection(T) {
    const t = T.tournament;
    const cat = CATEGORIES[t.category] || CATEGORIES.P100;
    const active = T.pairs.filter(p => !p.withdrawn);
    const withdrawn = T.pairs.filter(p => p.withdrawn);
    const byDate = (a, b) => (a.registeredAt || '').localeCompare(b.registeredAt || '');
    const byWeight = (a, b) => weightOf(a) - weightOf(b) || byDate(a, b);
    let main, waiting;
    if (T.draw) {
      const inDraw = new Set(T.draw.entrants || []);
      main = T.pairs.filter(p => inDraw.has(p.id));
      waiting = active.filter(p => !inDraw.has(p.id));
    } else if (T.convoc) {
      const inC = new Set(T.convoc.entrants);
      main = active.filter(p => inC.has(p.id));
      waiting = active.filter(p => !inC.has(p.id));
    } else {
      const sorted = active.slice().sort(cat.selection === 'weight' ? byWeight : byDate);
      // les paires fictives ne prennent jamais la place d'une vraie : elles passent après toutes les vraies paires,
      // une vraie inscription (même tardive) les repousse donc dans la liste d'attente avant le tirage
      const wc = sorted.filter(p => p.wc), reelles = sorted.filter(p => !p.wc && !p.fictif), fictives = sorted.filter(p => !p.wc && p.fictif);
      const others = reelles.concat(fictives);
      const max = Math.max(0, (+t.maxPairs || 16) - wc.length);
      main = wc.concat(others.slice(0, max));
      waiting = others.slice(max);
    }
    main = main.slice().sort((a, b) => weightOf(a) - weightOf(b) || ((a.tie || 0) - (b.tie || 0)));
    waiting.sort(cat.selection === 'weight' ? byWeight : byDate);
    return { main, waiting, withdrawn, mode: cat.selection };
  }

  /* ---------------------------------------------------------------------
     PLAN DE LA FORMULE (aperçu avant tirage)
     --------------------------------------------------------------------- */
  const nextPow2 = n => { let s = 2; while (s < n) s *= 2; return s; };
  const defaultSeeds = n => nextPow2(Math.max(n, 2)) / 2;

  function pouleSizes(N, target) {
    const nP = Math.max(1, Math.round(N / Math.max(3, target || 4)));
    const base = Math.floor(N / nP), extra = N % nP;
    return Array.from({ length: nP }, (_, i) => base + (i < extra ? 1 : 0));
  }

  function plan(T, N) {
    const t = T.tournament;
    if (N == null) N = selection(T).main.length;
    const f = t.formula || 'tf';
    const out = { formula: f, N };
    if (f === 'tf') { out.tfEntrants = N; out.tfSize = nextPow2(Math.max(N, 2)); }
    if (f === 'qualif_tf') {
      const Q = Math.max(1, +t.qualifCount || 4);
      const direct = Math.max(0, Math.min(+t.tfDirect || 12, N - Q - 1));
      out.Q = Q; out.direct = direct; out.qualifPairs = N - direct;
      out.qualifSize = nextPow2(Math.max(out.qualifPairs, 2 * Q));
      out.tfEntrants = direct + Q; out.tfSize = nextPow2(Math.max(out.tfEntrants, 2));
    }
    if (f === 'poules' || f === 'poules_tf') {
      out.sizes = pouleSizes(N, +t.pouleSize || 4);
      out.nP = out.sizes.length;
      out.matches = out.sizes.reduce((s, n) => s + n * (n - 1) / 2, 0);
      if (f === 'poules_tf') {
        const k = Math.max(1, +t.pouleQualif || 2);
        out.k = k;
        out.tfEntrants = out.sizes.reduce((s, n) => s + Math.min(k, n), 0);
        out.tfSize = nextPow2(Math.max(out.tfEntrants, 2));
      }
    }
    return out;
  }

  /* ---------------------------------------------------------------------
     TIRAGE AU SORT PAR CARTES
     Chaque chapeau = des cartes numérotées face cachée. Le logiciel associe
     au hasard, à l'avance, chaque numéro à une paire du chapeau. Le JA tire
     un numéro dans la vraie vie (papier, balle) et retourne la carte
     correspondante : la paire prend la prochaine place du chapeau.
     --------------------------------------------------------------------- */
  function seedOrder(S) {             // de haut en bas : TS1 en haut, TS2 en bas (ordre standard)
    let o = [1, 2];
    while (o.length < S) {
      const n = o.length * 2, r = [];
      o.forEach((s, i) => { if (i % 2 === 0) r.push(s, n + 1 - s); else r.push(n + 1 - s, s); });
      o = r;
    }
    return o;
  }

  function shuffle(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function makePot(label, positions, tokens, rand, hint) {
    return { label, hint: hint || '', positions, next: 0,
             cards: shuffle(tokens, rand).map((token, i) => ({ n: i + 1, token, pos: null, at: null })) };
  }

  function bracketSession(key, label, tokens, seeds, rand, outputs, coupe) {
    const N = tokens.length;
    let S = nextPow2(Math.max(N, 2));
    if (outputs) S = Math.max(S, 2 * outputs);
    seeds = outputs ? Math.min(outputs, N) : Math.max(1, Math.min(+seeds || defaultSeeds(N), N, S / 2));
    const order = seedOrder(S).reverse();             // FFT : TS1 en bas du tableau
    const slotOf = {}; order.forEach((v, i) => { slotOf[v] = i; });
    const fill = {};
    for (let v = N + 1; v <= S; v++) fill[slotOf[v]] = 'BYE';
    const pots = [];
    let lo = 1, size = 1;
    while (lo <= seeds) {
      let hi = Math.min(lo + size - 1, seeds);
      if (coupe && lo <= coupe && hi > coupe) hi = coupe;   // chapeau coupé : les exempts restent les mieux classés
      const positions = []; for (let v = lo; v <= hi; v++) positions.push(slotOf[v]);
      positions.sort((a, b) => a - b);
      const hint = lo === 1 ? 'En bas du tableau' : lo === 2 ? 'En haut du tableau' : `Places des têtes de série ${lo} à ${hi}`;
      pots.push(makePot(lo === hi ? `Tête de série ${lo}` : `Chapeau ${lo} – ${hi}`, positions, tokens.slice(lo - 1, hi), rand, hint));
      lo = hi + 1; size = lo <= 2 ? 1 : lo - 1;
      if (coupe && lo > coupe) size = seeds - coupe;
    }
    const used = new Set(pots.flatMap(p => p.positions));
    const rest = []; for (let i = 0; i < S; i++) if (fill[i] == null && !used.has(i)) rest.push(i);
    if (tokens.length > seeds) pots.push(makePot(seeds ? `Chapeau ${seeds + 1} – ${N}` : 'Tirage intégral', rest, tokens.slice(seeds), rand, 'Autres places du tableau'));
    return { key, label, kind: 'bracket', size: S, seeds, fill, pots, outputs: outputs || null, done: false };
  }

  /* spectacle : en serpentin, le placement reste imposé mais chaque rang devient un chapeau de cartes à retourner une à une
     (chaque carte porte sa place, card.fixe), pour révéler les poules petit à petit (tirage par l'ordinateur, 21/12/2026) */
  function poulesSession(tokens, sizes, method, rand, spectacle) {
    const nP = sizes.length, fill = {}, pots = [];
    const maxRows = Math.max(...sizes);
    let idx = 0;
    for (let r = 0; r < maxRows; r++) {
      const ps = []; for (let p = 0; p < nP; p++) if (sizes[p] > r) ps.push(p);
      const rowTokens = tokens.slice(idx, idx + ps.length); idx += ps.length;
      if (method === 'rang') {
        pots.push(makePot(`Rang ${r + 1} — paires ${idx - ps.length + 1} à ${idx}`, ps.map(p => `${LETTERS[p]}:${r}`), rowTokens, rand, 'Une paire par poule, de la poule A à la dernière'));
      } else {
        const order = r % 2 === 0 ? ps : ps.slice().reverse();   // serpentin
        if (spectacle) {
          const fixe = {}; order.forEach((p, i) => { fixe[rowTokens[i]] = `${LETTERS[p]}:${r}`; });
          const pot = makePot(`Rang ${r + 1} — paires ${idx - ps.length + 1} à ${idx}`, ps.map(p => `${LETTERS[p]}:${r}`), rowTokens, rand, 'Placement en serpentin');
          pot.cards.forEach(c => { c.fixe = fixe[c.token]; });
          pots.push(pot);
        } else order.forEach((p, i) => { fill[`${LETTERS[p]}:${r}`] = rowTokens[i]; });
      }
    }
    return { key: 'poules', label: 'Poules', kind: 'poules', sizes, letters: LETTERS.slice(0, nP).split(''), method, fill, pots, done: !pots.length };
  }

  function pouleTfSession(sizes, k, rand) {
    const letters = LETTERS.slice(0, sizes.length).split('');
    const firsts = letters.map(L => `g:${L}:1`);
    const others = [];
    for (let r = 2; r <= k; r++) letters.forEach((L, i) => { if (sizes[i] >= r) others.push(`g:${L}:${r}`); });
    const N = firsts.length + others.length, S = nextPow2(Math.max(N, 2));
    const order = seedOrder(S).reverse();
    const slotOf = {}; order.forEach((v, i) => { slotOf[v] = i; });
    const fill = {};
    for (let v = N + 1; v <= S; v++) fill[slotOf[v]] = 'BYE';
    firsts.forEach((tk, i) => { fill[slotOf[i + 1]] = tk; });
    const half = s => (s < S / 2 ? 0 : 1);
    const firstSlot = {}; firsts.forEach((tk, i) => { firstSlot[tk.split(':')[1]] = slotOf[i + 1]; });
    shuffle(others, rand).forEach(tk => {
      const free = []; for (let i = 0; i < S; i++) if (fill[i] == null) free.push(i);
      const L = tk.split(':')[1];
      const opp = free.filter(s => half(s) !== half(firstSlot[L]));
      const pool = opp.length ? opp : free;
      fill[pool[Math.floor(rand() * pool.length)]] = tk;
    });
    return { key: 'tf', label: 'Tableau final', kind: 'bracket', size: S, seeds: firsts.length, fill, pots: [], done: true, auto: true };
  }

  function prepareDraw(T, opts, rand) {
    rand = rand || Math.random;
    opts = opts || {};
    const t = T.tournament;
    const sel = selection(T);
    if (T.convoc && T.convoc.poules) T.convoc = null;   // convocations des poules : faites après le tirage, refaites avec lui
    if (!T.convoc) sel.main.forEach(p => { p.tie = rand(); });
    const C = T.convoc || null;
    if (C && sel.main.length !== C.entrants.length) throw new Error('Une paire convoquée a déclaré forfait : remplacez-la dans Convocations, ou refaites les convocations.');
    // après les convocations : l'ordre au poids du jour s'il garde à chaque paire son heure, sinon celui de l'effectif validé
    const auPoids = sel.main.slice().sort((a, b) => weightOf(a) - weightOf(b) || (a.tie || 0) - (b.tie || 0));
    const ordered = C && !convocCompatible(T, auPoids.map(p => p.id)) ? C.entrants.map(id => T.pairs.find(p => p.id === id)) : auPoids;
    if (C) C.entrants = ordered.map(p => p.id);
    const N = ordered.length;
    if (N < 2) throw new Error('Il faut au moins 2 paires pour effectuer le tirage.');
    const ids = ordered.map(p => p.id);
    const P = plan(T, N);
    const D = { id: uid('d'), formula: P.formula, method: opts.method || 'physical', entrants: ids, seedNo: {}, sessions: [], built: false, createdAt: Date.now(), last: null };
    ids.forEach((id, i) => { D.seedNo[id] = i + 1; });
    if (P.formula === 'tf') {
      D.tee10 = N === 10 && !!scenarioPour(T, N);
      D.sessions.push(bracketSession('tf', 'Tableau final', ids, D.tee10 ? 8 : C && C.seeds ? C.seeds : opts.seeds, rand, null, D.tee10 ? 6 : 0));
      if (C) couperChapeaux(T, D.sessions[0], ids, rand);
    }
    if (P.formula === 'qualif_tf') {
      if (P.qualifPairs < P.Q + 1) throw new Error('Pas assez de paires pour les qualifications : réduisez le nombre d\'entrées directes.');
      D.sessions.push(bracketSession('qualif', 'Qualifications', ids.slice(P.direct), 0, rand, P.Q));
      const qTok = Array.from({ length: P.Q }, (_, i) => 'q:' + (i + 1));
      D.sessions.push(bracketSession('tf', 'Tableau final', ids.slice(0, P.direct).concat(qTok), Math.min(opts.seeds || defaultSeeds(P.tfEntrants), Math.max(1, P.direct)), rand));
    }
    if (P.formula === 'poules' || P.formula === 'poules_tf') {
      D.sessions.push(poulesSession(ids, P.sizes, t.pouleMethod || 'serpentin', rand, !!opts.spectacle));
      if (P.formula === 'poules_tf') D.sessions.push(pouleTfSession(P.sizes, P.k, rand));
    }
    D.sessions.forEach(s => { if (!s.pots.length) s.done = true; });
    return D;
  }

  /* ---------------------------------------------------------------------
     CONVOCATIONS — tirage en deux étapes (Baptiste, 03/12/2026), tableau direct seulement.
     Étape 1 : l'effectif est validé ; dans chaque chapeau, le hasard répartit les paires entre les rotations où commence
     leur premier match (le scénario, les terrains et les formats donnent ces rotations). On convoque sans dévoiler les matchs.
     Étape 2 : le tirage place chaque paire dans le tableau, à l'intérieur de son chapeau et de sa rotation.
     --------------------------------------------------------------------- */
  // squelette du tableau pour n paires : heure du premier match de chaque place (places du 1er tour)
  function squelette(T, n, seeds) {
    if ((T.tournament.formula || 'tf') !== 'tf' || n < 2) return null;
    const X = { tournament: JSON.parse(JSON.stringify(T.tournament)), courts: T.courts, draw: null, matches: [], poules: [], order: T.order || null,
      pairs: Array.from({ length: n }, (_, i) => ({ id: 'px' + i, p1: { last: 'Paire', first: '', rank: String(i + 1) }, p2: { last: String(i + 1), first: '', rank: '0' }, registeredAt: '', withdrawn: false })) };
    X.tournament.maxPairs = n;
    let seed = 7; const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    X.draw = prepareDraw(X, { seeds }, rand);
    const pots = X.draw.sessions[0].pots.map(p => ({ label: p.label, hint: p.hint, positions: p.positions.slice() }));
    while (currentPot(X.draw)) flipCard(X, null, rand);
    if (!X.draw.built) buildAll(X);
    autoSchedule(X);
    const R = resolve(X), tl = timeline(X, R), tf = X.matches.filter(m => m.phase === 'TF');
    const debut = {};
    tf.filter(m => m.depth === 1).forEach(m => [0, 1].forEach(k => {
      const pos = 2 * m.idx + k;
      let x = m;
      while (x && R[x.id].staticBye) { const y = x; x = tf.find(z => z.a === 1 && ((z.srcA && z.srcA.from === y.id && z.srcA.take === 'W') || (z.srcB && z.srcB.from === y.id && z.srcB.take === 'W'))); }
      debut[pos] = x && tl[x.id] ? tl[x.id].start : null;
    }));
    const heures = [...new Set(Object.keys(debut).filter(k => X.draw.sessions[0].fill[k] !== 'BYE').map(k => debut[k]))].sort((a, b) => a - b);
    const rot = {}; Object.keys(debut).forEach(k => { rot[k] = heures.indexOf(debut[k]); });
    return { pots, rot, heures };
  }
  /* convocation « tout le 1er tour au premier créneau » (Baptiste, 10/12/2026) : quand un chapeau joue sur plusieurs rotations,
     toutes ses paires sont convoquées à la plus tôt ; une paire sûre de commencer plus tard (chapeau entier dans une rotation
     suivante, têtes de série exemptées) garde sa vraie heure. Le tirage se fait ensuite par chapeau, sans coupure par rotation. */
  const rotTot = (sq, p) => Math.min(...p.positions.map(x => sq.rot[x]));
  const doute = sq => !!sq && sq.pots.some(p => new Set(p.positions.map(x => sq.rot[x])).size > 1);
  const modeConvoc = (T, C) => ((C ? C.mode : T.tournament.convocMode) === 'unique' ? 'unique' : 'rotation');
  function convocPossible(T) {
    if (estPoules(T)) {
      if (!T.courts.length) return 'Ajoutez au moins un terrain.';
      return T.draw && T.draw.built ? '' : 'Faites d’abord le tirage au sort des poules : chaque paire est convoquée à l’heure de son premier match.';
    }
    if ((T.tournament.formula || 'tf') !== 'tf') return 'Les convocations en deux étapes concernent le tableau final direct et les poules.';
    if (!T.courts.length) return 'Ajoutez au moins un terrain.';
    if (!T.convoc && selection(T).main.length < 2) return 'Il faut au moins 2 paires.';
    return '';
  }
  // avant validation : combien de paires à quelle heure
  function apercuConvoc(T) {
    if (estPoules(T)) {
      if (!T.draw || !T.draw.built) return null;
      const h = heuresPoules(T), ids = Object.keys(h.rot);
      return { n: ids.length, doute: false, mode: 'rotation', poules: true, scenario: null,
        groupes: h.heures.map((m, r) => ({ r, match: m, nb: ids.filter(id => h.rot[id] === r).length })).filter(g => g.nb) };
    }
    const n = selection(T).main.length; if (n < 2) return null;
    let sq = null; try { sq = squelette(T, n); } catch (e) {}
    if (!sq) return null;
    const pos = sq.pots.flatMap(p => p.positions);
    const d = doute(sq), unique = d && modeConvoc(T) === 'unique';
    const nb = r => (unique ? sq.pots.reduce((k, p) => k + (rotTot(sq, p) === r ? p.positions.length : 0), 0) : pos.filter(x => sq.rot[x] === r).length);
    return { n, doute: d, mode: unique ? 'unique' : 'rotation', groupes: sq.heures.map((h, r) => ({ r, match: h, nb: nb(r) })).filter(g => g.nb), scenario: scenarioPour(T, n) };
  }
  /* poules (Baptiste, 21/12/2026) : les convocations se font après le tirage, chaque paire à l'heure de son premier match
     de poule ; elles suivent la programmation (une heure qui bouge apparaît « à relancer ») */
  const estPoules = T => String(T.tournament.formula || 'tf').startsWith('poules');
  function heuresPoules(T) {
    const R = resolve(T), tl = timeline(T, R), debut = {};
    T.matches.filter(m => m.phase === 'P' && !m.conso && tl[m.id]).forEach(m => [R[m.id].A, R[m.id].B].forEach(p => {
      if (p && p !== 'BYE') debut[p] = Math.min(debut[p] || Infinity, tl[m.id].start);
    }));
    const heures = [...new Set(Object.values(debut))].sort((a, b) => a - b);
    const rot = {}; Object.keys(debut).forEach(id => { rot[id] = heures.indexOf(debut[id]); });
    return { heures, rot };
  }
  function prepareConvoc(T, opts, rand) {
    rand = rand || Math.random;
    if (estPoules(T)) {
      const non = convocPossible(T); if (non) throw new Error(non);
      T.convoc = { id: uid('v'), at: Date.now(), poules: true, entrants: T.draw.entrants.slice(), seeds: null, rot: {}, mode: 'rotation',
        avance: T.tournament.convocAvance == null ? 15 : +T.tournament.convocAvance, envoye: {}, suivi: {}, forme: '' };
      return T.convoc;
    }
    if (T.draw) throw new Error('Le tirage est déjà fait : annulez-le pour refaire les convocations.');
    const non = convocPossible(T); if (non) throw new Error(non);
    delete T.convoc;
    const main = selection(T).main;
    main.forEach(p => { p.tie = rand(); });
    const ids = main.slice().sort((a, b) => weightOf(a) - weightOf(b) || a.tie - b.tie).map(p => p.id);
    const seeds = opts && opts.seeds ? +opts.seeds : undefined;
    const sq = squelette(T, ids.length, seeds);
    const unique = doute(sq) && (opts && opts.mode ? opts.mode === 'unique' : modeConvoc(T) === 'unique');
    const rot = {}; let i = 0;
    sq.pots.forEach(p => {
      const lot = ids.slice(i, i + p.positions.length); i += p.positions.length;
      if (unique) lot.forEach(id => { rot[id] = rotTot(sq, p); });
      else shuffle(lot, rand).forEach((id, k) => { rot[id] = sq.rot[p.positions[k]]; });
    });
    T.convoc = { id: uid('v'), at: Date.now(), entrants: ids, seeds: seeds || null, rot, mode: unique ? 'unique' : 'rotation', avance: T.tournament.convocAvance == null ? 15 : +T.tournament.convocAvance, envoye: {}, suivi: {}, forme: formeConvoc(sq) };
    return T.convoc;
  }
  // forme des convocations : combien de paires de chaque chapeau dans chaque rotation
  const formeConvoc = sq => sq.pots.map(p => p.positions.map(x => sq.rot[x]).sort((a, b) => a - b).join('')).join('|');
  /* état des convocations : groupes par heure, paires à remplacer, raisons de refaire */
  // avant le suivi par paire, un groupe entier était noté convoqué (C.envoye) : encore lu
  /* heure « au mur » : 18 h 15 reste 18 h 15 quel que soit le fuseau. Le serveur (UTC) et la tablette (Paris) calculent la même
     heure de convocation à une heure d'écart : l'heure envoyée est donc gardée au mur, sinon « Heure changée » ne s'efface jamais. */
  const auMur = ts => ts - new Date(ts).getTimezoneOffset() * 60000;
  const duMur = w => w + new Date(w).getTimezoneOffset() * 60000;
  function suiviDe(C, id) {
    if (C.suivi && C.suivi[id]) return C.suivi[id];
    const v = C.envoye && C.envoye[C.rot[id]];
    return v && !(v.manque || []).includes(id) ? { etat: 'envoyee', heure: v.heure } : {};
  }
  function convocState(T) {
    const C = T.convoc; if (!C) return null;
    const vivants = new Set(T.pairs.filter(p => !p.withdrawn).map(p => p.id));
    const forfaits = C.entrants.filter(id => !vivants.has(id));
    let sq = null, perime, groupes;
    if (C.poules) {
      // poules : heure du premier match de poule de chaque paire, d'après la programmation du moment
      const h = T.draw && T.draw.built ? heuresPoules(T) : { heures: [], rot: {} };
      C.rot = h.rot;
      perime = !T.draw || !T.draw.built;
      groupes = h.heures.map((m, r) => ({ r, match: m, convoc: m - C.avance * MIN, ids: C.entrants.filter(id => h.rot[id] === r) })).filter(g => g.ids.length);
    } else {
      try { sq = squelette(T, C.entrants.length, C.seeds || undefined); } catch (e) {}
      perime = !sq || formeConvoc(sq) !== C.forme;
      groupes = sq && !perime ? sq.heures.map((h, r) => ({ r, match: h, convoc: h - C.avance * MIN, ids: C.entrants.filter(id => C.rot[id] === r) })).filter(g => g.ids.length) : [];
    }
    // tout le 1er tour au premier créneau : combien de paires du premier groupe ne joueront qu'à un créneau suivant, et vers quelle heure
    if (C.mode === 'unique' && groupes.length && groupes[0].r === 0) {
      const g = groupes[0], places = sq.pots.reduce((n, p) => n + p.positions.filter(x => sq.rot[x] === 0).length, 0);
      const plusTard = [...new Set(sq.pots.filter(p => rotTot(sq, p) === 0).flatMap(p => p.positions.map(x => sq.rot[x])).filter(r => r > 0))].sort((a, b) => a - b);
      if (g.ids.length > places) g.attente = { nb: g.ids.length - places, heures: plusTard.map(r => sq.heures[r]) };
    }
    // suivi de chaque paire : à envoyer, envoyée, acceptée ; change : l'heure n'est plus celle envoyée
    const suivi = {};
    C.entrants.forEach(id => {
      const x = suiviDe(C, id), g = groupes.find(k => k.r === C.rot[id]);
      // présente : la paire est là, l'heure ne compte plus
      // j : pointage de chaque joueur (une paire présente a ses deux joueurs là)
      const j = x.etat === 'present' ? [true, true] : [0, 1].map(k => !!(x.j && x.j[k]));
      suivi[id] = { etat: x.etat || '', j, heure: x.heure ? duMur(x.heure) : 0, change: !!(x.etat && x.etat !== 'present' && g && x.heure !== auMur(g.convoc)) };
    });
    return { groupes, suivi, forfaits, perime, poules: !!C.poules, avance: C.avance, n: C.entrants.length, mode: modeConvoc(T, C), duree: durOf(T, T.tournament.formatMain || 'D') / MIN };
  }
  function remplacerConvoc(T, oldId, newId) {
    const C = T.convoc, neuf = T.pairs.find(x => x.id === newId);
    if (!C || !C.entrants.includes(oldId)) throw new Error('Cette paire n\'est pas convoquée.');
    if (!neuf || neuf.withdrawn || C.entrants.includes(newId)) throw new Error('Choisissez une paire de la liste d\'attente.');
    C.entrants = C.entrants.map(x => (x === oldId ? newId : x));
    C.rot[newId] = C.rot[oldId]; delete C.rot[oldId];
    const old = T.pairs.find(x => x.id === oldId); if (old) { old.withdrawn = true; neuf.tie = old.tie; }
    // la remplaçante n'a pas reçu la convocation de son groupe
    C.suivi = C.suivi || {}; delete C.suivi[oldId]; C.suivi[newId] = { etat: '' };
  }
  /* ajouter des paires (liste d'attente) après les convocations : les horaires sont recalculés pour le nouvel effectif ;
     chaque paire déjà convoquée garde son heure de convocation quand c'est possible, sinon « Heure changée » dit qu'il faut la relancer.
     Les forfaits non remplacés quittent l'effectif. */
  function ajouterConvoc(T, addIds, rand) {
    rand = rand || Math.random;
    const C = T.convoc;
    if (!C) throw new Error('Validez d\'abord l\'effectif.');
    if (T.draw) throw new Error('Le tirage est fait : annulez-le pour ajouter des paires aux convocations.');
    const att = new Set(selection(T).waiting.map(p => p.id)), add = [...new Set(addIds || [])].filter(id => att.has(id));
    if (!add.length) throw new Error('Choisissez une paire de la liste d\'attente.');
    const avant = convocState(T), heureDe = {};
    avant.groupes.forEach(g => g.ids.forEach(id => { heureDe[id] = g.convoc; }));
    const garde = C.entrants.filter(id => !avant.forfaits.includes(id));
    add.forEach(id => { const p = T.pairs.find(x => x.id === id); if (p) p.tie = rand(); });
    const byId = id => T.pairs.find(x => x.id === id);
    const ids = garde.concat(add).map(byId).sort((a, b) => weightOf(a) - weightOf(b) || (a.tie || 0) - (b.tie || 0)).map(p => p.id);
    let seeds = C.seeds || undefined, sq = null;
    try { sq = squelette(T, ids.length, seeds); } catch (e) { seeds = undefined; }
    if (!sq) sq = squelette(T, ids.length);
    if (!sq) throw new Error('Impossible de calculer les horaires pour ' + ids.length + ' paires.');
    const conv = r => sq.heures[r] - C.avance * MIN, rot = {};
    let i = 0;
    sq.pots.forEach(p => {
      const lot = ids.slice(i, i + p.positions.length), libres = p.positions.map(x => sq.rot[x]);
      i += p.positions.length;
      if (C.mode === 'unique' && doute(sq)) { lot.forEach(id => { rot[id] = rotTot(sq, p); }); return; }
      // d'abord les paires déjà convoquées dont l'heure existe encore dans ce chapeau
      const reste = [];
      shuffle(lot.filter(id => heureDe[id] != null), rand).forEach(id => {
        const k = libres.findIndex(r => conv(r) === heureDe[id]);
        if (k >= 0) { rot[id] = libres[k]; libres.splice(k, 1); } else reste.push(id);
      });
      const autres = shuffle(reste.concat(lot.filter(id => heureDe[id] == null)), rand), places = shuffle(libres, rand);
      autres.forEach((id, k) => { rot[id] = places[k]; });
    });
    C.suivi = C.suivi || {};
    avant.forfaits.forEach(id => { delete C.suivi[id]; delete C.rot[id]; });
    // une paire convoquée par groupe (ancien suivi) garde son heure envoyée
    garde.forEach(id => { if (!C.suivi[id]) { const v = suiviDe(C, id); C.suivi[id] = v.etat ? { etat: v.etat, heure: v.heure } : { etat: '' }; } });
    add.forEach(id => { C.suivi[id] = { etat: '' }; });
    C.envoye = {};
    C.entrants = ids; C.rot = rot; C.seeds = seeds || null; C.forme = formeConvoc(sq);
    return add.length;
  }
  // cet ordre de paires laisse-t-il à chacune la rotation annoncée ?
  function convocCompatible(T, ids) {
    const C = T.convoc, sq = squelette(T, ids.length, C.seeds || undefined);
    if (!sq) return false;
    let i = 0;
    const unique = C.mode === 'unique';
    return sq.pots.every(p => {
      const a = ids.slice(i, i + p.positions.length).map(id => C.rot[id]).sort().join(), b = p.positions.map(x => (unique ? rotTot(sq, p) : sq.rot[x])).sort().join();
      i += p.positions.length;
      return a === b;
    });
  }
  // coupe les chapeaux de l'étape 2 par rotation
  function couperChapeaux(T, sess, ids, rand) {
    const C = T.convoc, sq = squelette(T, ids.length, C.seeds || undefined);
    if (!sq || formeConvoc(sq) !== C.forme) throw new Error('Le scénario, les terrains ou les formats ont changé depuis les convocations : refaites-les.');
    // tout le 1er tour au premier créneau : le tirage se fait par chapeau, la rotation se découvre sur place
    if (C.mode === 'unique') return;
    const pots = []; let i = 0;
    sess.pots.forEach(p => {
      const tokens = ids.slice(i, i + p.positions.length); i += p.positions.length;
      const rots = [...new Set(p.positions.map(x => sq.rot[x]))].sort((a, b) => a - b);
      rots.forEach(r => {
        const tk = tokens.filter(id => C.rot[id] === r), pos = p.positions.filter(x => sq.rot[x] === r);
        if (tk.length !== pos.length) throw new Error('Les convocations ne correspondent plus au tableau : refaites-les.');
        const q = makePot(p.label + (rots.length > 1 ? ' · rotation ' + (r + 1) : ''), pos, tk, rand, rots.length > 1 ? 'Places de la rotation ' + (r + 1) : p.hint);
        pots.push(q);
      });
    });
    sess.pots = pots;
  }

  function currentPot(D) {
    if (!D) return null;
    for (const s of D.sessions) {
      if (s.done) continue;
      for (let i = 0; i < s.pots.length; i++) if (s.pots[i].next < s.pots[i].cards.length) return { session: s, pot: s.pots[i], index: i };
    }
    return null;
  }

  function flipCard(T, n, rand, chapeau) {
    const D = T.draw; const cur = currentPot(D);
    if (!cur) throw new Error('Le tirage est terminé.');
    const { session, pot } = cur;
    // carte envoyée pour un chapeau déjà fini (double clic, renvoi) : refusée, elle ne touche pas le chapeau suivant
    if (chapeau && chapeau !== session.key + ':' + cur.index) throw new Error('Ce chapeau est déjà tiré.');
    let card;
    if (n == null) { const left = pot.cards.filter(c => !c.pos && c.pos !== 0); card = left[Math.floor((rand || Math.random)() * left.length)]; }
    else card = pot.cards.find(c => c.n === +n);
    if (!card) throw new Error(`Pas de carte n°${n} dans ce chapeau (1 à ${pot.cards.length}).`);
    if (card.pos != null) throw new Error(`La carte n°${n} est déjà retournée.`);
    card.pos = card.fixe != null ? card.fixe : pot.positions[pot.next];
    pot.next++;
    card.at = Date.now();
    session.fill[card.pos] = card.token;
    D.last = { session: session.key, potLabel: pot.label, n: card.n, token: card.token, pos: card.pos, kind: session.kind, at: card.at };
    if (session.pots.every(p => p.next >= p.cards.length)) session.done = true;
    if (D.sessions.every(s => s.done) && !D.built) buildAll(T);
  }

  function sessionSlots(sess) {
    return Array.from({ length: sess.size }, (_, i) => (sess.fill[i] == null ? null : sess.fill[i]));
  }

  function posLabel(sess, pos) {
    if (sess.kind === 'poules') { const [L, r] = String(pos).split(':'); return `Poule ${L} · position ${+r + 1}`; }
    return `Ligne ${+pos + 1}`;
  }

  /* ---------------------------------------------------------------------
     CONSTRUCTION DES MATCHS
     --------------------------------------------------------------------- */
  function newMatch(id, o) {
    return Object.assign({ id, phase: 'TF', a: 1, size: 2, depth: 1, idx: 0, srcA: null, srcB: null, poule: null, qfinal: false,
      format: null, points: [], firstServer: 'A', manual: null, wo: null, status: 'pending', court: null, order: null,
      startedAt: null, endedAt: null, num: 0 }, o);
  }

  function roundRobin(list) {
    const a = list.slice(); if (a.length % 2) a.push(null);
    const n = a.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const ms = [];
      for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x && y) ms.push(r % 2 ? [y, x] : [x, y]); }
      rounds.push(ms);
      a.splice(1, 0, a.pop());
    }
    return rounds;
  }

  function buildAll(T) {
    const D = T.draw, t = T.tournament, ms = [];
    const tmc = (D.tfMode || t.drawMode) === 'tmc';
    T.poules = [];
    const ps = D.sessions.find(s => s.key === 'poules');
    if (ps) {
      ps.letters.forEach((L, p) => {
        const pairs = []; for (let r = 0; r < ps.sizes[p]; r++) pairs.push(ps.fill[`${L}:${r}`]);
        T.poules.push({ id: L, pairs });
        roundRobin(pairs).forEach((round, ri) => round.forEach((pr, i) => {
          ms.push(newMatch('g' + (ms.length + 1), { phase: 'P', poule: L, depth: ri + 1, idx: p * 10 + i, a: 0, size: 0, srcA: { pair: pr[0] }, srcB: { pair: pr[1] } }));
        }));
      });
    }
    const qualSrc = [];
    const qs = D.sessions.find(s => s.key === 'qualif');
    if (qs) {
      let srcs = sessionSlots(qs).map(tk => ({ pair: tk })), size = qs.size, depth = 1;
      while (size > qs.outputs) {
        const W = [];
        for (let i = 0; i < size / 2; i++) {
          const id = 'q' + (ms.length + 1);
          ms.push(newMatch(id, { phase: 'Q', a: 1, size, depth, idx: i, srcA: srcs[2 * i], srcB: srcs[2 * i + 1], qfinal: size / 2 === qs.outputs }));
          W.push({ from: id, take: 'W' });
        }
        srcs = W; size /= 2; depth++;
      }
      srcs.forEach(s => qualSrc.push(s));
    }
    const ts = D.sessions.find(s => s.key === 'tf');
    if (ts) {
      const toSrc = tk => {
        if (typeof tk === 'string' && tk.startsWith('q:')) return Object.assign({}, qualSrc[+tk.slice(2) - 1]);
        if (typeof tk === 'string' && tk.startsWith('g:')) { const [, L, r] = tk.split(':'); return { poule: L, rank: +r }; }
        return { pair: tk };
      };
      const ajoute = o => { const id = 'm' + (ms.length + 1); ms.push(newMatch(id, Object.assign({ phase: 'TF' }, o))); return id; };
      /* 10 paires : 2 barrages (8es), tableau de 8, puis les perdants des barrages rencontrent les perdants des quarts sans barrage
         (places 5-10) ; leurs vainqueurs, les perdants des autres quarts (places 5-8). Au moins 3 matchs par paire, 10 places. */
      const construireTee10 = () => {
        const W = id => ({ from: id, take: 'W' }), L = id => ({ from: id, take: 'L' });
        const s = sessionSlots(ts).map(toSrc);
        const h = Array.from({ length: 8 }, (_, i) => ajoute({ a: 1, size: 16, depth: 1, idx: i, srcA: s[2 * i], srcB: s[2 * i + 1] }));
        const q = Array.from({ length: 4 }, (_, i) => ajoute({ a: 1, size: 8, depth: 2, idx: i, srcA: W(h[2 * i]), srcB: W(h[2 * i + 1]) }));
        const d = [0, 1].map(i => ajoute({ a: 1, size: 4, depth: 3, idx: i, srcA: W(q[2 * i]), srcB: W(q[2 * i + 1]) }));
        // barrages : 8es 2 et 7 (vers les quarts 1 et 4) ; moitiés croisées pour ne pas rejouer le même adversaire
        const c = [[h[1], q[2]], [h[6], q[1]]].map(([b, e], i) => ajoute({ a: 5, size: 6, depth: 3, idx: i, srcA: L(e), srcB: L(b) }));
        const e = [[c[0], q[3]], [c[1], q[0]]].map(([x, y], i) => ajoute({ a: 5, size: 4, depth: 4, idx: i, srcA: L(y), srcB: W(x) }));
        [[1, W, d], [3, L, d], [5, W, e], [7, L, e], [9, L, c]].forEach(([a, f, x]) => ajoute({ a, size: 2, depth: 5, idx: 0, srcA: f(x[0]), srcB: f(x[1]) }));
      };
      /* consolante : 3 perdants au 1er tour (11 paires en TMC 16…) = une poule de 3, chacun contre chacun, au lieu d'un mini-tableau
         avec un exempt (règle FFT : 3 matchs au moins par paire). Option « consolante3 » = 'tableau' pour garder l'ancien tableau. */
      const estBye = x => !!x && x.pair === 'BYE';
      const construirePoulePerdants = (a, perdants) => {
        T.poules.push({ id: POULE_CONSO, conso: true, size: perdants.length, pairs: [] });
        roundRobin(perdants).forEach((round, ri) => round.forEach((pr, i) => {
          ms.push(newMatch('g' + (ms.length + 1), { phase: 'P', poule: POULE_CONSO, conso: true, depth: ri + 2, idx: i, a, size: 0, srcA: pr[0], srcB: pr[1] }));
        }));
      };
      const B = (a, size, srcs, depth) => {
        if (size < 2) return;
        const W = [], L = [], reels = [];
        for (let i = 0; i < size / 2; i++) {
          const id = 'm' + (ms.length + 1);
          ms.push(newMatch(id, { phase: 'TF', a, size, depth, idx: i, srcA: srcs[2 * i], srcB: srcs[2 * i + 1] }));
          W.push({ from: id, take: 'W' }); L.push({ from: id, take: 'L' });
          if (!estBye(srcs[2 * i]) && !estBye(srcs[2 * i + 1])) reels.push(L[i]);
        }
        B(a, size / 2, W, depth + 1);
        if (tmc && a === 1 && depth === 1 && reels.length === 3 && t.consolante3 !== 'tableau') construirePoulePerdants(a + size / 2, reels);
        else if (tmc) B(a + size / 2, size / 2, L, depth + 1);
        else if (t.thirdPlace && a === 1 && size === 4) B(3, 2, L, depth + 1);
      };
      if (D.tee10) construireTee10(); else B(1, ts.size, sessionSlots(ts).map(toSrc), 1);
    }
    /* poules + tableau final : les paires non qualifiées (3 à 5) jouent une poule, chacun contre chacun, pour les places suivantes
       (7 paires : 3e et 4e de la poule de 4, 3e de la poule de 3 → places 5 à 7 ; Baptiste, 21/12/2026) */
    if (ps && ts && D.formula === 'poules_tf' && pouleNqActive(t)) {
      const k = Math.max(1, +t.pouleQualif || 2), nq = [];
      for (let r = k + 1; r <= Math.max(...ps.sizes); r++) ps.letters.forEach((L, p) => { if (ps.sizes[p] >= r) nq.push({ poule: L, rank: r }); });
      if (nq.length >= 3 && nq.length <= 5) {
        const a = ps.sizes.reduce((s, n) => s + Math.min(k, n), 0) + 1;
        T.poules.push({ id: POULE_NQ, conso: true, nq: true, a, size: nq.length, pairs: [] });
        roundRobin(nq).forEach((round, ri) => round.forEach((pr, i) => {
          ms.push(newMatch('g' + (ms.length + 1), { phase: 'P', poule: POULE_NQ, conso: true, nq: true, hi: a + nq.length - 1, depth: ri + 1, idx: i, a, size: 0, srcA: pr[0], srcB: pr[1] }));
        }));
      }
    }
    T.matches = ms;
    D.built = true;
    numberMatches(T);
  }

  /* ---------------------------------------------------------------------
     ORDRE DES MATCHS (M1, M2…) — standard ou personnalisé par le club.
     Chaque match a une clé « structurelle » (phase, places, tour, rang) qui reste
     la même d'un tournoi à l'autre : l'ordre peut donc être gardé dans un modèle.
     --------------------------------------------------------------------- */
  /* Scénarios de programmation selon le nombre de paires (Baptiste, 03/12/2026) : tableau direct avec tous les classements,
     4 terrains, les matchs s'enchaînent. Une ligne = une rotation (terrains 1 à 4) ; chaque match = [1re place jouée, taille, rang].
     8, 12, 14 et 16 paires : TMC. 10 paires : tableau à entrées échelonnées (construireTee10). */
  const rang = (a, size, ...idx) => idx.map(i => `TF:${a}:${size}:${i}`);
  const SCENARIOS = {
    8: [rang(1, 8, 0, 1, 2, 3), [...rang(1, 4, 0, 1), ...rang(5, 4, 0, 1)],
      [...rang(1, 2, 0), ...rang(3, 2, 0), ...rang(5, 2, 0), ...rang(7, 2, 0)]],
    10: [[...rang(1, 16, 1, 6), ...rang(1, 8, 1, 2)], [...rang(1, 8, 0, 3), ...rang(5, 6, 0, 1)],
      [...rang(1, 4, 0, 1), ...rang(5, 4, 0, 1)], [...rang(5, 2, 0), ...rang(7, 2, 0), ...rang(9, 2, 0)],
      [...rang(1, 2, 0), ...rang(3, 2, 0)]],
    12: [rang(1, 16, 0, 1, 2, 3, 4, 5, 6, 7), rang(1, 8, 0, 1, 2, 3), [...rang(1, 4, 0, 1), ...rang(9, 4, 0, 1)],
      [...rang(5, 4, 0, 1), ...rang(9, 2, 0), ...rang(11, 2, 0)],
      [...rang(1, 2, 0), ...rang(3, 2, 0), ...rang(5, 2, 0), ...rang(7, 2, 0)]],
    14: [rang(1, 16, 1, 6, 2, 3), [...rang(1, 16, 4, 5), ...rang(1, 8, 0, 3)], [...rang(1, 8, 1, 2), ...rang(9, 8, 1, 2)],
      [...rang(1, 4, 0, 1), ...rang(5, 4, 0, 1)], [...rang(9, 4, 0, 1), ...rang(13, 2, 0), ...rang(7, 2, 0)],
      [...rang(5, 2, 0), ...rang(9, 2, 0), ...rang(11, 2, 0)], [...rang(1, 2, 0), ...rang(3, 2, 0)]],
    16: [rang(1, 16, 0, 1, 2, 3), rang(1, 16, 4, 5, 6, 7), rang(1, 8, 0, 1, 2, 3), rang(9, 8, 0, 1, 2, 3),
      [...rang(1, 4, 0, 1), ...rang(5, 4, 0, 1)], [...rang(9, 4, 0, 1), ...rang(13, 4, 0, 1)],
      [...rang(9, 2, 0), ...rang(11, 2, 0), ...rang(13, 2, 0), ...rang(15, 2, 0)],
      [...rang(1, 2, 0), ...rang(3, 2, 0), ...rang(5, 2, 0), ...rang(7, 2, 0)]]
  };
  /* chaque scénario vaut pour un nombre de paires, un nombre de terrains et un format de match (lettre : D = D1 ou D2) */
  const scenariosListe = Object.keys(SCENARIOS).map(n => ({ id: n + '-4-D', n: +n, terrains: 4, format: 'D', rotations: SCENARIOS[n] }));
  const formatsTableau = t => [t.formatMain, t.formatQuarter || t.formatMain, t.formatSemi || t.formatMain, t.formatFinal || t.formatSemi || t.formatMain, t.formatClass || t.formatMain];
  /* le scénario qui correspond au tournoi pour n paires, ou null */
  function scenarioPour(T, n) {
    const t = T.tournament;
    if ((t.formula || 'tf') !== 'tf' || t.drawMode !== 'tmc' || t.scenario === 'non') return null;
    return scenariosListe.find(s => s.n === n && s.terrains === T.courts.length && formatsTableau(t).every(f => letter(f) === s.format)) || null;
  }
  const commence = T => T.matches.some(m => m.status !== 'pending' || m.points.length);
  /* scénario retenu au moment de numéroter les matchs (D.scn) ; un ordre fait à la main passe avant */
  function choisirScenario(T) {
    const D = T.draw, n = D && D.entrants ? D.entrants.length : 0;
    const sc = D && D.formula === 'tf' && (D.tfMode || T.tournament.drawMode) === 'tmc' ? scenarioPour(T, n) : null;
    D.scn = sc && (n !== 10 || D.tee10) ? sc.id : null;
  }
  function scenarioOf(T) {
    if (!T.draw || !T.draw.scn || (Array.isArray(T.order) && T.order.length)) return null;
    return scenariosListe.find(s => s.id === T.draw.scn) || null;
  }
  function matchKey(m) {
    if (m.phase === 'P') return `P:${m.poule}:${m.depth}:${m.idx}`;
    if (m.phase === 'Q') return `Q:${m.size}:${m.idx}`;
    return `TF:${m.a}:${m.size}:${m.idx}`;
  }
  const standardCmp = (x, y) => phaseDe(x) - phaseDe(y) || x.depth - y.depth || x.a - y.a || x.idx - y.idx;
  /* terrains ou formats changés avant le premier match : le scénario est rechoisi ; la programmation n'est refaite que s'il change */
  function revoirScenario(T) {
    const D = T.draw;
    if (!D || !D.built || commence(T)) return;
    const avant = D.scn || null;
    choisirScenario(T);
    if (D.scn === avant) return;
    numberMatches(T);
    if (T.matches.some(m => m.court)) autoSchedule(T);
  }
  function orderedMatches(T, R) {
    R = R || resolve(T);
    const list = T.matches.filter(m => !R[m.id].staticBye);
    const sc = scenarioOf(T);
    const ordre = sc ? sc.rotations.flat() : Array.isArray(T.order) && T.order.length ? T.order : null;
    if (!ordre) return list.sort(standardCmp);
    const pos = {}; ordre.forEach((k, i) => { pos[k] = i; });
    const P = m => (matchKey(m) in pos ? pos[matchKey(m)] : 1e6);
    return list.sort((x, y) => P(x) - P(y) || standardCmp(x, y));
  }
  function numberMatches(T) {
    if (T.draw) choisirScenario(T);
    orderedMatches(T).forEach((m, i) => { m.num = i + 1; });
  }
  /* matchs placés avant un match dont ils dépendent */
  function orderIssues(T, R) {
    R = R || resolve(T);
    const byId = {}; T.matches.forEach(m => { byId[m.id] = m; });
    const out = [];
    T.matches.forEach(m => {
      if (R[m.id].staticBye) return;
      const late = depsOf(T, m).map(id => byId[id]).filter(d => d && !R[d.id].staticBye && d.num > m.num);
      if (late.length) out.push({ id: m.id, num: m.num, after: late.map(d => d.num) });
    });
    return out;
  }
  /* structure des matchs avant le tirage (simulation avec des paires fictives) */
  function previewStructure(T) {
    const t = T.tournament;
    const N = selection(T).main.length || +t.maxPairs || 0;
    if (N < 2) return null;
    const X = { tournament: JSON.parse(JSON.stringify(t)), courts: T.courts, draw: null, matches: [], poules: [], order: T.order || null,
      pairs: Array.from({ length: N }, (_, i) => ({ id: 'px' + i, p1: { last: 'Paire', first: '', rank: String(i + 1) }, p2: { last: String(i + 1), first: '', rank: '0' }, registeredAt: '', withdrawn: false })) };
    X.tournament.maxPairs = N;
    let seed = 7; const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    try {
      X.draw = prepareDraw(X, { method: 'auto' }, rand);
      while (currentPot(X.draw)) flipCard(X, null, rand);
      if (!X.draw.built) buildAll(X);
    } catch (e) { return null; }
    return X;
  }

  function matchLabel(m) {
    if (m.nq) return `Places ${m.a} à ${m.hi} · Poule`;
    if (m.conso) return 'Consolante · Poule';
    if (m.phase === 'P') return `Poule ${m.poule} · tour ${m.depth}`;
    if (m.phase === 'Q') return m.qfinal ? 'Qualifs · tour décisif' : `Qualifs · tour ${m.depth}`;
    if (m.a === 1) return ROUND_NAMES[m.size] || `Tour ${m.depth}`;
    if (m.size === 2) return m.a === 3 ? 'Petite finale (3e place)' : `Match pour la ${m.a}e place`;
    return `Places ${m.a}–${m.a + m.size - 1}` + (ROUND_SHORT[m.size] ? ` · ${ROUND_SHORT[m.size]}` : '');
  }

  function formatOf(T, m) {
    if (m.format) return m.format;
    const t = T.tournament;
    if (m.conso) return t.formatClass || t.formatMain;
    if (m.phase === 'P') return t.formatPoule || t.formatMain;
    if (m.phase === 'Q') return t.formatQualif || t.formatMain;
    if (m.a === 1 && m.size === 2) return t.formatFinal || t.formatSemi || t.formatMain;
    if (m.a === 1 && m.size === 4) return t.formatSemi || t.formatMain;
    if (m.a === 1 && m.size === 8) return t.formatQuarter || t.formatMain;
    if (m.a === 1) return t.formatMain;
    return t.formatClass || t.formatMain;
  }

  /* ---------------------------------------------------------------------
     RÉSOLUTION : qui joue quoi, qui gagne, état de chaque match
     --------------------------------------------------------------------- */
  function resolve(T) {
    const R = {};
    const pouleCache = {};
    const pouleRank = (L, rank) => {
      if (!(L in pouleCache)) pouleCache[L] = pouleStandings(T, R, L);
      const st = pouleCache[L];
      return st.complete && st.rows[rank - 1] ? st.rows[rank - 1].pair : null;
    };
    const side = src => {
      if (!src) return null;
      if (src.pair) return src.pair;
      if (src.poule) return pouleRank(src.poule, src.rank);
      const x = R[src.from]; if (!x) return null;
      return src.take === 'W' ? x.winner : x.loser;
    };
    const sside = src => {
      if (!src) return 'REAL';
      if (src.pair) return src.pair === 'BYE' ? 'BYE' : 'REAL';
      if (src.poule) return 'REAL';
      const x = R[src.from]; return x ? (src.take === 'W' ? x.sW : x.sL) : 'REAL';
    };
    for (const m of T.matches || []) {
      const A = side(m.srcA), B = side(m.srcB);
      const sA = sside(m.srcA), sB = sside(m.srcB);
      const r = { id: m.id, A, B, winner: null, loser: null, state: 'waiting', score: null, fk: formatOf(T, m),
                  staticBye: sA === 'BYE' || sB === 'BYE',
                  sW: sA === 'BYE' && sB === 'BYE' ? 'BYE' : 'REAL',
                  sL: sA === 'BYE' || sB === 'BYE' ? 'BYE' : 'REAL' };
      if (r.staticBye) {
        if (A && B) { r.state = 'bye'; if (A === 'BYE') { r.winner = B; r.loser = 'BYE'; } else { r.winner = A; r.loser = 'BYE'; } }
      } else if (A && B) {
        if (m.wo) {
          r.winner = m.wo === 'A' ? B : A; r.loser = m.wo === 'A' ? A : B; r.state = 'done'; r.woTeam = m.wo;
        } else if (m.manual) {
          r.score = { sets: manualToSets(r.fk, m.manual.sets), winner: m.manual.winner, manual: true };
          r.winner = m.manual.winner === 'A' ? A : B; r.loser = m.manual.winner === 'A' ? B : A; r.state = 'done';
        } else {
          r.score = computeScore(r.fk, m.points, m.firstServer);
          if (r.score.winner) { r.winner = r.score.winner === 'A' ? A : B; r.loser = r.score.winner === 'A' ? B : A; r.state = 'done'; }
          else r.state = m.status === 'live' ? 'live' : 'ready';
        }
      }
      R[m.id] = r;
    }
    return R;
  }

  function scoreText(r) {
    if (!r) return '';
    if (r.woTeam) return 'WO';
    if (!r.score) return '';
    let t = setsText(r.score.sets);
    if (r.state === 'live' && !r.score.manual && r.score.mode !== 'stb') t += (t ? ' ' : '') + `${r.score.games.A}-${r.score.games.B}`;
    return t;
  }

  /* Score vu du vainqueur : « 6-3 4-6 [10-8] » */
  function winnerScoreText(r) {
    if (!r || !r.score) return r && r.woTeam ? 'WO' : '';
    const w = r.score.winner || (r.winner === r.A ? 'A' : 'B'), l = other(w);
    return r.score.sets.map(s => (s.stb ? `[${s.stb[w]}-${s.stb[l]}]` : `${s[w]}-${s[l]}` + (s.tb ? `(${Math.min(s.tb.A, s.tb.B)})` : ''))).join(' ');
  }

  /* ---------------------------------------------------------------------
     POULES : classement (Chap. I — États des résultats)
     2 pts victoire, 1 pt défaite, -2 pts défaite par WO.
     Classement : victoires (points), puis diff. sets, diff. jeux, confrontations directes, tirage au sort.
     --------------------------------------------------------------------- */
  function matchStats(r, fk) {
    const f = FORMATS[fk] || FORMATS.B2;
    const s = { A: { sw: 0, sl: 0, gw: 0, gl: 0 }, B: { sw: 0, sl: 0, gw: 0, gl: 0 } };
    if (r.woTeam) {
      const w = other(r.woTeam), need = Math.ceil(f.sets / 2), games = f.stbOnly ? 1 : need * f.games;
      s[w].sw = need; s[r.woTeam].sl = need; s[w].gw = games; s[r.woTeam].gl = games;
      return s;
    }
    (r.score ? r.score.sets : []).forEach(x => {
      const w = x.w, l = other(w);
      s[w].sw++; s[l].sl++;
      const gA = x.stb ? (w === 'A' ? 1 : 0) : x.A, gB = x.stb ? (w === 'B' ? 1 : 0) : x.B;
      s.A.gw += gA; s.A.gl += gB; s.B.gw += gB; s.B.gl += gA;
    });
    return s;
  }

  function pouleStandings(T, R, L) {
    const P = (T.poules || []).find(p => p.id === L);
    if (!P) return { rows: [], complete: false };
    const ms = (T.matches || []).filter(m => m.phase === 'P' && m.poule === L);
    // poule de consolante : les paires sont les perdants du 1er tour, connus au fil des résultats
    const ids = P.conso ? [...new Set(ms.flatMap(m => (R[m.id] ? [R[m.id].A, R[m.id].B] : [])).filter(x => x && x !== 'BYE'))] : P.pairs;
    const rows = {}; ids.forEach(id => { rows[id] = { pair: id, played: 0, won: 0, lost: 0, pts: 0, sw: 0, sl: 0, gw: 0, gl: 0 }; });
    const done = [];
    ms.forEach(m => {
      const r = R[m.id]; if (!r || r.state !== 'done') return;
      done.push({ m, r });
      const st = matchStats(r, r.fk);
      ['A', 'B'].forEach(sd => {
        const id = r[sd], x = rows[id]; if (!x) return;
        x.played++; x.sw += st[sd].sw; x.sl += st[sd].sl; x.gw += st[sd].gw; x.gl += st[sd].gl;
        if (r.winner === id) { x.won++; x.pts += 2; } else { x.lost++; x.pts += r.woTeam === sd ? -2 : 1; }
      });
    });
    const tie = id => { const p = T.pairs.find(x => x.id === id); return p && p.tie != null ? p.tie : 0; };
    let list = Object.values(rows).sort((a, b) => b.pts - a.pts || (b.sw - b.sl) - (a.sw - a.sl) || (b.gw - b.gl) - (a.gw - a.gl));
    // confrontations directes entre paires encore à égalité
    const out = [];
    for (let i = 0; i < list.length;) {
      let j = i + 1;
      while (j < list.length && list[j].pts === list[i].pts && list[j].sw - list[j].sl === list[i].sw - list[i].sl && list[j].gw - list[j].gl === list[i].gw - list[i].gl) j++;
      const grp = list.slice(i, j);
      if (grp.length > 1) {
        const ids = new Set(grp.map(x => x.pair));
        const h = {}; grp.forEach(x => { h[x.pair] = { s: 0, g: 0 }; });
        done.forEach(({ r }) => {
          if (!ids.has(r.A) || !ids.has(r.B)) return;
          const st = matchStats(r, r.fk);
          h[r.A].s += st.A.sw - st.A.sl; h[r.A].g += st.A.gw - st.A.gl;
          h[r.B].s += st.B.sw - st.B.sl; h[r.B].g += st.B.gw - st.B.gl;
        });
        grp.sort((a, b) => h[b.pair].s - h[a.pair].s || h[b.pair].g - h[a.pair].g || tie(a.pair) - tie(b.pair));
      }
      out.push(...grp); i = j;
    }
    out.forEach((x, i) => { x.rank = i + 1; });
    return { rows: out, complete: ms.length > 0 && ms.every(m => R[m.id] && R[m.id].state === 'done') };
  }

  /* Classement final */
  function standings(T, R) {
    const out = [];
    for (const m of T.matches || []) {
      if (m.phase !== 'TF' || m.size !== 2) continue;
      const r = R[m.id];
      if (r && (r.state === 'done' || r.state === 'bye')) {
        if (r.winner && r.winner !== 'BYE') out.push({ place: m.a, pair: r.winner });
        if (r.loser && r.loser !== 'BYE') out.push({ place: m.a + 1, pair: r.loser });
      }
    }
    (T.poules || []).filter(P => P.conso).forEach(P => {
      const st = pouleStandings(T, R, P.id), a = (T.matches.find(m => m.conso && m.poule === P.id) || {}).a || 0;
      if (st.complete) st.rows.forEach(x => out.push({ place: a + x.rank - 1, pair: x.pair }));
    });
    if (T.draw && T.draw.formula === 'poules' && (T.poules || []).length === 1) {
      const st = pouleStandings(T, R, T.poules[0].id);
      if (st.complete) return st.rows.map(x => ({ place: x.rank, pair: x.pair }));
    }
    return out.sort((a, b) => a.place - b.place);
  }

  /* ---------------------------------------------------------------------
     PROGRAMMATION — estimation des horaires par terrain
     --------------------------------------------------------------------- */
  const letter = fk => (fk || 'B').charAt(0);
  /* durée réelle des matchs joués, par format : [{ f, n, min (total) }]. Sans les forfaits ni les saisies après coup
     (moins de 5 min) ni les matchs oubliés ouverts (plus de 4 h). */
  function dureesReelles(T, R) {
    const o = {};
    T.matches.forEach(m => {
      const r = R[m.id];
      if (!r || r.staticBye || r.state !== 'done' || m.wo || r.woTeam || !m.startedAt || !m.endedAt) return;
      const min = (m.endedAt - m.startedAt) / MIN;
      if (min < 5 || min > 240) return;
      const x = o[r.fk] = o[r.fk] || { f: r.fk, n: 0, min: 0 };
      x.n++; x.min += min;
    });
    return Object.values(o).map(x => Object.assign(x, { min: Math.round(x.min) }));
  }
  const durOf = (T, fk) => ((T.tournament.durations || {})[letter(fk)] || DEFAULT_DUR[letter(fk)]) * MIN;
  const restOf = fk => REST[letter(fk)] * MIN;

  function baseTime(T, court) {
    const d = T.tournament.dateStart || localNow().slice(0, 10);
    const h = (court && court.start) || T.tournament.startTime || '09:00';
    return new Date(`${d}T${h}:00`).getTime();
  }

  function depsOf(T, m) {
    const out = [];
    [m.srcA, m.srcB].forEach(s => {
      if (!s) return;
      if (s.from) out.push(s.from);
      if (s.poule) T.matches.forEach(x => { if (x.phase === 'P' && x.poule === s.poule) out.push(x.id); });
    });
    return out;
  }

  const sortKey = (x, y) => phaseDe(x) - phaseDe(y) || x.depth - y.depth || x.a - y.a || x.idx - y.idx;

  /* les deux paires d'un match ; tant qu'une poule n'est pas finie, sa place (« 3e de la poule A ») tient lieu de paire :
     les matchs d'une poule de classement ne se programment pas en même temps (21/12/2026) */
  const joueurs = (m, r) => [["A", m.srcA], ["B", m.srcB]].map(([sd, s]) => r[sd] || (s && s.poule ? `g:${s.poule}:${s.rank}` : null));

  function timeline(T, R, now) {
    R = R || resolve(T);
    now = now || Date.now();
    const started = (T.matches || []).some(m => m.status !== 'pending' || m.points.length);
    const floor = started ? now : 0;
    const times = {}, pairEnd = {};
    const queues = T.courts.map(c => ({ c, q: T.matches.filter(m => m.court === c.id && !R[m.id].staticBye).sort((a, b) => a.order - b.order), i: 0, free: baseTime(T, c) }));
    const scheduled = new Set(T.matches.filter(m => m.court).map(m => m.id));
    const deps = m => depsOf(T, m).filter(id => scheduled.has(id) && !R[id].staticBye);
    const place = (Q, force, essai) => {
      const m = Q.q[Q.i];
      const d = deps(m);
      if (!force && d.some(id => !times[id])) return false;
      const r = R[m.id];
      // les matchs s'enchaînent : le repos obligatoire n'entre jamais dans les horaires, il est seulement signalé (Baptiste, 03/12/2026)
      let pret = 0;   // matchs dont il dépend finis et joueurs libres
      d.forEach(id => { if (times[id]) pret = Math.max(pret, times[id].end); });
      joueurs(m, r).forEach(p => { if (p && pairEnd[p]) pret = Math.max(pret, pairEnd[p]); });
      let start, end;
      if (r.state === 'done' && m.startedAt) { start = m.startedAt; end = m.endedAt || m.startedAt + durOf(T, r.fk); }
      else if (r.state === 'done') { start = Q.free; end = m.endedAt || start; }
      else if (m.status === 'live' && m.startedAt) { start = m.startedAt; end = Math.max(now + 5 * MIN, start + durOf(T, r.fk)); }
      // notBefore : heure posée à la souris sur l'agenda de la programmation. Le match y est placé tel quel dès que la place
      // est libre (terrain libre, joueurs sur aucun autre match, matchs dont il dépend finis). Sans heure posée : la file du terrain.
      else if (+m.notBefore) { start = Math.max(Q.free, pret, floor, +m.notBefore); end = start + durOf(T, r.fk); }
      else { start = Math.max(Q.free, pret, floor); end = start + durOf(T, r.fk); }
      if (essai) return start;
      times[m.id] = { start, end, court: Q.c.id };
      joueurs(m, r).forEach(p => { if (p && p !== 'BYE') pairEnd[p] = end; });
      Q.free = end; Q.i++;
      return true;
    };
    let guard = 0;
    /* un match à la fois, celui qui peut commencer le plus tôt, tous terrains confondus : remplir un terrain en entier avant
       le suivant occupait les paires trop tôt et repoussait les matchs des autres terrains (poule de 4 sur 2 terrains, 21/12/2026) */
    while (queues.some(Q => Q.i < Q.q.length) && guard++ < 5000) {
      const libres = queues.filter(Q => Q.i < Q.q.length);
      let best = null, bestStart = Infinity;
      libres.forEach(Q => { const s = place(Q, false, true); if (s !== false && s < bestStart) { bestStart = s; best = Q; } });
      if (best) place(best, false);
      else place(libres.sort((a, b) => a.free - b.free)[0], true);
    }
    return times;
  }

  function autoSchedule(T) {
    const R = resolve(T);
    const now = Date.now();
    T.matches.forEach(m => { if (R[m.id].state !== 'done' && m.status !== 'live') { m.court = null; m.order = null; m.notBefore = null; } });
    const kept = timeline(T, R, now);
    const free = {}, count = {};
    T.courts.forEach(c => {
      const mine = T.matches.filter(m => m.court === c.id);
      free[c.id] = Math.max(baseTime(T, c), ...mine.map(m => (kept[m.id] ? kept[m.id].end : 0)));
      count[c.id] = mine.length ? Math.max(...mine.map(m => m.order || 0)) + 1 : 0;
    });
    const started = T.matches.some(m => m.status !== 'pending' || m.points.length);
    // scénario sur 4 terrains : chaque rotation remplit les terrains dans l'ordre
    const sc = scenarioOf(T);
    if (sc && T.courts.length === sc.terrains && !started && !Object.keys(kept).length) {
      const parCle = {}; T.matches.forEach(m => { if (!R[m.id].staticBye) parCle[matchKey(m)] = m; });
      sc.rotations.forEach((rot, ri) => rot.map(k => parCle[k]).filter(Boolean).forEach((m, i) => { m.court = T.courts[i].id; m.order = ri; }));
      if (T.matches.every(m => m.court || R[m.id].staticBye)) return;
      T.matches.forEach(m => { m.court = null; m.order = null; });
    }
    const end = {}, pairFree = {};
    Object.keys(kept).forEach(id => {
      end[id] = kept[id].end;
      const r = R[id], mm = T.matches.find(x => x.id === id); joueurs(mm, r).forEach(p => { if (p) pairFree[p] = Math.max(pairFree[p] || 0, kept[id].end); });
    });
    const rest = T.matches.filter(m => !R[m.id].staticBye && !m.court && R[m.id].state !== 'done').sort((x, y) => x.num - y.num || sortKey(x, y));
    // on suit l'ordre M1, M2… mais un match ne passe jamais avant ceux dont il dépend
    const placed = new Set(Object.keys(end));
    const needs = m => depsOf(T, m).filter(id => !R[id].staticBye && R[id].state !== 'done' && !placed.has(id));
    const todo = [];
    while (rest.length) {
      const i = rest.findIndex(m => needs(m).every(id => !rest.some(x => x.id === id)));
      const m = rest.splice(i < 0 ? 0 : i, 1)[0];
      todo.push(m); placed.add(m.id);
    }
    for (const m of todo) {
      const r = R[m.id];
      let ready = started ? now : 0;
      depsOf(T, m).forEach(id => { if (end[id] && !R[id].staticBye) ready = Math.max(ready, end[id]); });
      joueurs(m, r).forEach(p => { if (p && pairFree[p]) ready = Math.max(ready, pairFree[p]); });
      let best = null, bestStart = Infinity;
      T.courts.forEach(c => { const st = Math.max(free[c.id], ready); if (st < bestStart) { bestStart = st; best = c.id; } });
      if (!best) break;
      m.court = best; m.order = count[best]++;
      end[m.id] = bestStart + durOf(T, r.fk);
      free[best] = end[m.id];
      joueurs(m, r).forEach(p => { if (p) pairFree[p] = end[m.id]; });
    }
  }

  /* at : heure (ms) où le match est posé sur l'agenda ; il ne commencera pas avant (null : pas d'heure fixe) */
  function moveMatch(T, id, court, index, at) {
    const m = T.matches.find(x => x.id === id); if (!m) return;
    const oldCourt = m.court;
    m.court = court || null;
    if (at !== undefined) m.notBefore = m.court && +at > 0 ? Math.round(+at / (5 * MIN)) * 5 * MIN : null;
    if (!m.court) m.notBefore = null;
    const renum = cid => {
      const list = T.matches.filter(x => x.court === cid && x !== m).sort((a, b) => a.order - b.order);
      if (cid === m.court) { const i = Math.max(0, Math.min(index == null ? list.length : index, list.length)); list.splice(i, 0, m); }
      list.forEach((x, i) => { x.order = i; });
    };
    if (oldCourt && oldCourt !== m.court) renum(oldCourt);
    if (m.court) renum(m.court); else m.order = null;
  }

  /* ---------------------------------------------------------------------
     REPOS DES PAIRES & MATCHS PAR JOUR
     --------------------------------------------------------------------- */
  function restMsAfter(fk, eStreak) {
    if (letter(fk) === 'E') return eStreak > 0 && eStreak % 3 === 0 ? 15 * MIN : 0;
    return restOf(fk);
  }

  function pairsStatus(T, R, tl, now) {
    R = R || resolve(T); now = now || Date.now(); tl = tl || timeline(T, R, now);
    const ids = T.draw ? T.draw.entrants : [];
    const out = {};
    ids.forEach(id => { out[id] = { pair: id, played: 0, lastEnd: null, lastFk: null, eStreak: 0, live: null, next: null, nextStart: null, alive: false }; });
    const done = T.matches.filter(m => R[m.id].state === 'done' && m.endedAt).sort((a, b) => a.endedAt - b.endedAt);
    done.forEach(m => {
      const r = R[m.id];
      [r.A, r.B].forEach(p => {
        const x = out[p]; if (!x) return;
        x.played++; x.lastEnd = m.endedAt; x.lastFk = r.fk;
        x.eStreak = letter(r.fk) === 'E' ? x.eStreak + 1 : 0;
      });
    });
    T.matches.forEach(m => {
      const r = R[m.id];
      if (r.state === 'live') [r.A, r.B].forEach(p => { if (out[p]) out[p].live = m.id; });
      if (r.state === 'ready' || r.state === 'waiting') {
        [r.A, r.B].forEach(p => {
          const x = out[p]; if (!x) return;
          x.alive = true;
          const st = tl[m.id] ? tl[m.id].start : Infinity;
          if (!x.next || st < x.nextStart) { x.next = m.id; x.nextStart = st; }
        });
      }
    });
    // une paire encore « vivante » peut attendre un match pas encore résolu (vainqueur de…)
    Object.values(out).forEach(x => {
      if (x.live) { x.state = 'playing'; return; }
      x.restUntil = x.lastEnd ? x.lastEnd + restMsAfter(x.lastFk, x.eStreak) : null;
      x.waiting = x.lastEnd ? now - x.lastEnd : null;
      if (!x.lastEnd) x.state = x.next ? 'fresh' : 'idle';
      else if (now < x.restUntil) x.state = 'rest';
      else x.state = x.next ? 'ready' : 'idle';
      x.restLeft = x.restUntil ? Math.max(0, x.restUntil - now) : 0;
    });
    return out;
  }

  function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function dayChecks(T, R, tl) {
    R = R || resolve(T); tl = tl || timeline(T, R);
    const per = {};
    T.matches.forEach(m => {
      const r = R[m.id]; if (r.staticBye || r.state === 'bye' || !r.A || !r.B || r.woTeam) return;
      const ts = m.startedAt || (tl[m.id] && tl[m.id].start); if (!ts) return;
      [r.A, r.B].forEach(p => { const k = p + '|' + dayKey(ts); (per[k] = per[k] || []).push(letter(r.fk)); });
    });
    const W = [];
    const name = id => { const p = T.pairs.find(x => x.id === id); return p ? `${(p.p1.last || '').toUpperCase()} / ${(p.p2.last || '').toUpperCase()}` : id; };
    Object.keys(per).forEach(k => {
      const [pair, day] = k.split('|'), L = per[k], n = L.length;
      const c = x => L.filter(y => x.includes(y)).length;
      const msg = [];
      if (n >= 3 && n <= 5 && c('EF')) msg.push('formats E/F interdits');
      if ((n === 3 || n === 4) && c('A') > 2) msg.push('2 matchs max. en format A');
      if (n === 4 && !c('CD')) msg.push('1 match obligatoire en C ou D');
      if (n === 5 && c('A')) msg.push('format A interdit');
      if (n === 5 && c('CD') < 3) msg.push('3 matchs min. en C/D');
      if (n === 5 && c('B') > 2) msg.push('2 matchs max. en B');
      if (n === 6 && c('ABEF')) msg.push('formats C/D uniquement');
      if (n >= 7 && c('CD') > 2) msg.push('2 matchs max. en C/D (E/F conseillés)');
      if (msg.length) W.push({ lvl: 'err', pair, day, n, msg: `${name(pair)} — ${n} matchs le ${new Date(day).toLocaleDateString('fr-FR')} : ${msg.join(', ')}.` });
    });
    // 12 h de repos au minimum entre deux matchs disputés sur deux journées différentes
    const byPair = {};
    T.matches.forEach(m => {
      const r = R[m.id]; if (r.staticBye || r.state === 'bye' || !r.A || !r.B || r.woTeam) return;
      const s = m.startedAt || (tl[m.id] && tl[m.id].start), e = m.endedAt || (tl[m.id] && tl[m.id].end); if (!s || !e) return;
      [r.A, r.B].forEach(p => (byPair[p] = byPair[p] || []).push({ m, s, e }));
    });
    Object.keys(byPair).forEach(p => {
      const l = byPair[p].sort((a, b) => a.s - b.s);
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i];
        if (dayKey(a.s) !== dayKey(b.s) && b.s - a.e < 12 * 60 * MIN)
          W.push({ lvl: 'err', pair: p, msg: `${name(p)} — M${b.m.num} commence moins de 12 h après la fin de M${a.m.num} (la veille) : 12 h de repos minimum entre deux journées.` });
      }
    });
    T.matches.forEach(m => {
      const t = tl[m.id]; if (!t || R[m.id].state === 'done') return;
      const s = new Date(t.start), e = new Date(t.end);
      if (s.getHours() < 7 || dayKey(t.start) !== dayKey(t.end - 1)) W.push({ lvl: 'warn', msg: `M${m.num} estimé entre ${s.toTimeString().slice(0, 5)} et ${e.toTimeString().slice(0, 5)} : aucune rencontre après minuit ni avant 7h.` });
    });
    return W;
  }

  /* matchs lancés avant la fin du repos d'une paire, aux heures réelles : simple information pour le juge-arbitre */
  function restChecks(T, R) {
    R = R || resolve(T);
    const name = id => { const p = T.pairs.find(x => x.id === id); return p ? `${(p.p1.last || '').toUpperCase()} / ${(p.p2.last || '').toUpperCase()}` : id; };
    const h = ts => new Date(ts).toTimeString().slice(0, 5);
    const par = {};
    T.matches.forEach(m => { const r = R[m.id]; if (m.startedAt && r.A && r.B && !r.staticBye && !m.wo) [r.A, r.B].forEach(p => (par[p] = par[p] || []).push(m)); });
    const out = [];
    Object.keys(par).forEach(p => {
      const l = par[p].sort((a, b) => a.startedAt - b.startedAt);
      let serieE = 0;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i];
        serieE = letter(R[a.id].fk) === 'E' ? serieE + 1 : 0;
        // score saisi d'un coup, sans lancement : l'heure de début n'est pas connue
        if (!a.endedAt || (b.endedAt && b.endedAt - b.startedAt < MIN)) continue;
        const du = restMsAfter(R[a.id].fk, serieE), pris = b.startedAt - a.endedAt;
        if (pris < du) out.push({ lvl: 'info', pair: p, at: b.startedAt, msg: `${name(p)} — M${a.num} fini à ${h(a.endedAt)}, M${b.num} lancé à ${h(b.startedAt)} : ${Math.max(0, Math.floor(pris / MIN))} min de repos (${du / MIN} min prévues).` });
      }
    });
    return out.sort((a, b) => a.at - b.at);
  }

  /* ---------------------------------------------------------------------
     STATISTIQUES EN DIRECT (onglet Statistiques, 07/12/2026) : aux heures réelles (lancement → fin du match).
     Un score saisi d'un coup (moins d'une minute entre lancement et fin) n'a pas de durée et n'est pas mesuré.
     --------------------------------------------------------------------- */
  function liveStats(T, R, now) {
    R = R || resolve(T); now = now || Date.now();
    const tl = timeline(T, R, now), ps = pairsStatus(T, R, tl, now);
    const reels = T.matches.filter(m => R[m.id] && !R[m.id].staticBye && R[m.id].state !== 'bye');
    const prevu = fk => durOf(T, fk) / MIN;
    const jeux = sets => (sets || []).reduce((n, s) => n + (s.stb ? 1 : (+s.A || 0) + (+s.B || 0)), 0);
    const ecart = sets => Math.abs((sets || []).reduce((n, s) => n + (s.stb ? (s.w === 'A' ? 1 : -1) : (+s.A || 0) - (+s.B || 0)), 0));
    const serre = sets => (sets || []).some(s => s.stb || s.tb || Math.abs((+s.A || 0) - (+s.B || 0)) === 1) || ecart(sets) <= 2;
    const moy = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    // matchs terminés et mesurés
    const mesures = [];
    reels.forEach(m => {
      const r = R[m.id];
      if (r.state !== 'done' || m.wo || r.woTeam || !m.startedAt || !m.endedAt) return;
      const min = (m.endedAt - m.startedAt) / MIN;
      if (min < 1 || min > 300) return;
      const sets = r.score && r.score.sets, g = jeux(sets);
      mesures.push({ id: m.id, num: m.num, court: m.court, fk: r.fk, start: m.startedAt, end: m.endedAt, min, jeux: g, ecart: ecart(sets), serre: !!sets && serre(sets) });
    });
    // 7 · durées par format
    const formats = {};
    mesures.forEach(x => { const f = formats[x.fk] = formats[x.fk] || { fk: x.fk, prevu: prevu(x.fk), l: [] }; f.l.push(x); });
    Object.values(formats).forEach(f => {
      const d = f.l.map(x => x.min); f.n = d.length; f.moy = moy(d);
      const tri = f.l.slice().sort((a, b) => a.min - b.min); f.court = tri[0]; f.long = tri[tri.length - 1];
      const s = f.l.filter(x => x.serre), a = f.l.filter(x => !x.serre);
      f.serres = s.length ? moy(s.map(x => x.min)) : null; f.autres = a.length ? moy(a.map(x => x.min)) : null; f.nSerres = s.length;
      // 10 · durée conseillée : la moyenne, arrondie à 5 min
      f.conseil = Math.max(5, Math.round(f.moy / 5) * 5);
      delete f.l;
    });
    const moyFk = fk => formats[fk] && formats[fk].n >= 2 ? formats[fk].moy : prevu(fk);
    // 3 · minutes par jeu, et jeux par match selon le format
    const avecJeux = mesures.filter(x => x.jeux > 0), totJeux = avecJeux.reduce((n, x) => n + x.jeux, 0);
    const minJeu = totJeux ? avecJeux.reduce((n, x) => n + x.min, 0) / totJeux : null;
    const jeuxFk = fk => { const l = avecJeux.filter(x => x.fk === fk); return l.length ? moy(l.map(x => x.jeux)) : null; };
    // 2 · matchs en cours : durée, débordement, fin estimée au rythme du tournoi
    const enCours = reels.filter(m => R[m.id].state === 'live' && m.startedAt).map(m => {
      const r = R[m.id], min = (now - m.startedAt) / MIN, ref = moyFk(r.fk), sc = r.score;
      // jeux joués : seulement si le score est suivi point par point pendant le match
      const joues = sc && !sc.manual && (m.points || []).length ?jeux(sc.sets) + ((sc.games && (+sc.games.A || 0) + (+sc.games.B || 0)) || 0) : null;
      let finEst = m.startedAt + ref * MIN;
      const jf = jeuxFk(r.fk);
      if (joues != null && minJeu && jf) finEst = now + Math.max(0, jf - joues) * minJeu * MIN;
      return { id: m.id, num: m.num, court: m.court, fk: r.fk, start: m.startedAt, min, ref, deborde: min > ref, depasse: Math.max(0, min - ref), jeux: joues, finEst };
    }).sort((a, b) => b.depasse - a.depasse || b.min - a.min);
    // 1 · avance ou retard : fin estimée du tournoi (planning recalculé) contre l'heure de fin réglée
    const finTerrain = {};
    reels.forEach(m => { const t = tl[m.id]; if (m.court && t) finTerrain[m.court] = Math.max(finTerrain[m.court] || 0, t.end); });
    const finEstimee = Object.values(finTerrain).length ? Math.max(...Object.values(finTerrain)) : null;
    const jour = T.tournament.dateEnd || T.tournament.dateStart;
    const finPrevue = T.tournament.endTime && jour ? new Date(`${jour}T${T.tournament.endTime}:00`).getTime() : null;
    const ecartFin = finEstimee && finPrevue ? Math.round((finEstimee - finPrevue) / MIN) : null;
    // 6 · battement entre deux matchs d'un terrain, occupation des terrains
    const terrains = T.courts.map(c => {
      const l = reels.filter(m => m.court === c.id && m.startedAt && (R[m.id].state === 'live' || mesures.some(x => x.id === m.id)))
        .map(m => ({ s: m.startedAt, e: R[m.id].state === 'live' ? now : m.endedAt })).sort((a, b) => a.s - b.s);
      const gaps = [];
      for (let i = 1; i < l.length; i++) gaps.push(Math.max(0, (l[i].s - l[i - 1].e) / MIN));
      const debut = l.length ? l[0].s : null, fin = l.length ? Math.max(...l.map(x => x.e)) : null;
      const occupe = l.reduce((n, x) => n + (x.e - x.s), 0);
      return { id: c.id, nom: c.name, matchs: l.length, battement: moy(gaps), gaps: gaps.length, occupation: debut && fin > debut ? Math.min(1, occupe / (fin - debut)) : null, fin: finTerrain[c.id] || null };
    });
    const tousGaps = []; terrains.forEach(t => { if (t.battement != null) for (let i = 0; i < t.gaps; i++) tousGaps.push(t.battement); });
    const occ = terrains.filter(t => t.occupation != null);
    // 4 · repos des paires (heures réelles), 5 · paires qui attendent leur prochain match
    const parPaire = {};
    reels.forEach(m => { const r = R[m.id]; if (!m.startedAt || m.wo) return; [r.A, r.B].forEach(p => { if (p && p !== 'BYE') (parPaire[p] = parPaire[p] || []).push(m); }); });
    const repos = [];
    Object.keys(parPaire).forEach(p => {
      const l = parPaire[p].sort((a, b) => a.startedAt - b.startedAt);
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i];
        if (!a.endedAt || (b.endedAt && b.endedAt - b.startedAt < MIN) || a.endedAt - a.startedAt < MIN) continue;
        repos.push({ pair: p, de: a.num, vers: b.num, min: Math.max(0, (b.startedAt - a.endedAt) / MIN), at: b.startedAt });
      }
    });
    repos.sort((a, b) => a.min - b.min);
    const attente = Object.values(ps).filter(x => x.alive && !x.live && x.next)
      .map(x => ({ pair: x.pair, depuis: x.lastEnd || null, min: x.lastEnd ? (now - x.lastEnd) / MIN : null, joues: x.played, next: x.next, prochain: T.matches.find(m => m.id === x.next) }))
      .filter(x => x.min != null).sort((a, b) => b.min - a.min);
    // 9 · rythme
    const faits = reels.filter(m => R[m.id].state === 'done').length;
    const premier = mesures.length || enCours.length ? Math.min(...mesures.map(x => x.start).concat(enCours.map(x => x.start))) : null;
    const dernier = enCours.length ? now : Math.max(premier || 0, ...mesures.map(x => x.end));
    const heures = premier ? (dernier - premier) / 3600000 : 0;
    // 10 · formats changés à la main sur un match à jouer : minutes prévues en plus ou en moins
    const changes = reels.filter(m => m.format && R[m.id].state !== 'done').map(m => {
      const avant = formatOf(T, Object.assign({}, m, { format: '' }));
      return { id: m.id, num: m.num, fk: m.format, de: avant, plus: Math.round(prevu(m.format) - prevu(avant)) };
    }).filter(x => x.de && x.de !== x.fk);
    return {
      now, mesures, formats, enCours, minJeu, jeuxParMatch: avecJeux.length ? totJeux / avecJeux.length : null,
      serres: mesures.filter(x => x.serre).length, nScores: mesures.filter(x => x.jeux > 0).length,
      decisifs: mesures.filter(x => { const r = R[x.id]; return r.score && (r.score.sets || []).some(s => s.stb || s.tb || Math.abs((+s.A || 0) - (+s.B || 0)) === 1); }).length,
      finEstimee, finPrevue, ecartFin, terrains, battement: moy(tousGaps), occupation: occ.length ? moy(occ.map(t => t.occupation)) : null,
      repos, reposMoy: moy(repos.map(x => x.min)), courts: repos.filter(x => x.min < 10),
      attente, faits, total: reels.length, enJeu: enCours.length, parHeure: heures > 0.25 ? faits / heures : null, premier, changes
    };
  }

  /* ---------------------------------------------------------------------
     CONTRÔLE DES RÈGLES (avertissements pour le JA)
     --------------------------------------------------------------------- */
  function checkRules(T) {
    const t = T.tournament, cat = CATEGORIES[t.category];
    const W = [];
    if (!cat) return W;
    const sel = selection(T);
    const min = cat.minPairs[t.gender] || 4;
    if (sel.main.length < min) W.push({ lvl: 'warn', msg: `${t.category} ${t.gender} : minimum ${min} paires (actuellement ${sel.main.length}).` });
    const check = (fk, label, allowed) => { if (fk && allowed && !allowed.includes(fk)) W.push({ lvl: 'err', msg: `Format ${fk} non autorisé pour ${label} en ${t.category} (autorisés : ${allowed.join(', ')}).` }); };
    const f = t.formula || 'tf';
    if (f !== 'poules') {
      check(t.formatMain, 'le tableau final', cat.formats);
      check(t.formatQuarter || t.formatMain, 'les 1/4 de finale', cat.formats);
      check(t.formatSemi || t.formatMain, 'les 1/2 finales', cat.semiFormats || cat.formats);
      check(t.formatFinal || t.formatSemi || t.formatMain, 'la finale', cat.finalFormats || cat.formats);
      if (t.drawMode === 'tmc') check(t.formatClass, 'les matchs de classement', cat.formats);
    }
    if (f.startsWith('poules')) check(t.formatPoule || t.formatMain, 'les poules', cat.formats);
    if (f === 'qualif_tf') check(t.formatQualif || t.formatMain, 'les qualifications', cat.formats);
    // Guide 2027 (MAJ novembre 2026) : les compétitions jeunes n'utilisent que des formats avec point décisif, sauf le format E
    if (t.age === 'Jeunes') {
      const used = [t.formatMain];
      if (f !== 'poules') used.push(t.formatQuarter, t.formatSemi, t.formatFinal, t.drawMode === 'tmc' && t.formatClass);
      if (f.startsWith('poules')) used.push(t.formatPoule);
      if (f === 'qualif_tf') used.push(t.formatQualif);
      const sans = [...new Set(used.filter(fk => FORMATS[fk] && fk !== 'E' && !FORMATS[fk].decisive))];
      if (sans.length) W.push({ lvl: 'err', msg: `Tournoi jeunes : formats avec point décisif uniquement (A2, B2, C2, D2, F) ou format E. À changer : ${sans.join(', ')}.` });
    }
    const P = plan(T, sel.main.length);
    const minMatches = ['E', 'F'].includes(letter(t.formatMain)) ? 5 : 3;
    if (f === 'tf' && t.drawMode !== 'tmc') W.push({ lvl: 'warn', msg: `Élimination directe : une paire peut ne jouer qu'un match. Le minimum est de ${minMatches} matchs par paire (TMC ou poules recommandés).` });
    if (f === 'tf' && t.drawMode === 'tmc' && P.tfSize < 8) W.push({ lvl: 'warn', msg: `TMC de ${P.tfSize} places : moins de 3 matchs garantis. Préférez une poule unique.` });
    if (f === 'poules' && P.sizes && Math.min(...P.sizes) < 4) W.push({ lvl: 'warn', msg: 'Poule de 3 paires : seulement 2 matchs par paire.' });
    if (f === 'poules_tf' && P.sizes && Math.min(...P.sizes) < 3) W.push({ lvl: 'warn', msg: 'Poules trop petites.' });
    if (f === 'qualif_tf' && P.qualifPairs < P.Q + 1) W.push({ lvl: 'err', msg: 'Pas assez de paires pour les qualifications.' });
    if (cat.deadlineDays && t.dateStart) {
      const d = new Date(t.dateStart + 'T23:59:00'); d.setDate(d.getDate() - cat.deadlineDays);
      W.push({ lvl: 'info', msg: `Clôture des inscriptions ${t.category} : ${d.toLocaleDateString('fr-FR')} à 23h59 (J-${cat.deadlineDays}).` });
    }
    const ws = {};
    sel.main.forEach(p => { const w = weightOf(p); ws[w] = (ws[w] || 0) + 1; });
    if (Object.values(ws).some(n => n > 1)) W.push({ lvl: 'info', msg: 'Égalité de poids entre paires : départage par tirage au sort.' });
    return W;
  }

  /* ---------------------------------------------------------------------
     MODÈLES DE TOURNOI (formats préenregistrés)
     --------------------------------------------------------------------- */
  const TEMPLATE_FIELDS = ['category', 'gender', 'age', 'maxPairs', 'formula', 'drawMode', 'scenario', 'consolante3', 'pouleNonQualifies', 'thirdPlace', 'pouleSize', 'pouleQualif', 'pouleMethod',
    'tfDirect', 'qualifCount', 'formatMain', 'formatQuarter', 'formatSemi', 'formatFinal', 'formatClass', 'formatPoule', 'formatQualif', 'startTime', 'endTime', 'durations', 'balls'];

  const courtsOf = (n, start) => Array.from({ length: n }, (_, i) => ({ name: `Terrain ${i + 1}`, start }));
  const PRESETS = [
    { id: 'soiree-16', name: 'Soirée P100 / P250 — 16 paires', desc: '4 terrains dès 19h. TMC 16 : 1 set à 9 jeux sans avantage, 1/2 et finale en 2 sets à 6 jeux + super tie-break.',
      fields: { category: 'P100', maxPairs: 16, formula: 'tf', drawMode: 'tmc', formatMain: 'D2', formatClass: 'D2', formatSemi: 'B2', formatFinal: 'B2', startTime: '19:00' },
      courts: courtsOf(4, '19:00') },
    { id: 'p25-8', name: 'P25 express — 8 paires', desc: '2 terrains dès 18h30. TMC 8 en super tie-break (format E), 1/2 et finale en 1 set de 4 jeux (F).',
      fields: { category: 'P25', maxPairs: 8, formula: 'tf', drawMode: 'tmc', formatMain: 'E', formatClass: 'E', formatSemi: 'F', formatFinal: 'F', startTime: '18:30' },
      courts: courtsOf(2, '18:30') },
    { id: 'journee-poules-16', name: 'Journée P100 — 16 paires en poules', desc: '4 poules de 4 (serpentin), 2 qualifiés par poule vers un tableau de 8. Poules en C2, TF en C2, finale en B2.',
      fields: { category: 'P100', maxPairs: 16, formula: 'poules_tf', pouleSize: 4, pouleQualif: 2, pouleMethod: 'serpentin', drawMode: 'tmc', formatPoule: 'C2', formatMain: 'C2', formatClass: 'C2', formatSemi: 'C2', formatFinal: 'B2', startTime: '09:00' },
      courts: courtsOf(4, '09:00') },
    { id: 'we-p250-24', name: 'Week-end P250 — 24 paires', desc: '12 entrées directes + 12 paires en qualifications pour 4 places. TMC 16, finale en B2.',
      fields: { category: 'P250', maxPairs: 24, formula: 'qualif_tf', tfDirect: 12, qualifCount: 4, drawMode: 'tmc', formatQualif: 'C2', formatMain: 'C2', formatClass: 'C2', formatSemi: 'B2', formatFinal: 'B2', startTime: '09:00' },
      courts: courtsOf(4, '09:00') },
    { id: 'poule-5', name: 'Petit tableau — 5 paires', desc: 'Poule unique de 5 : 4 matchs par paire. Format D2, 2 terrains.',
      fields: { category: 'P25', maxPairs: 5, formula: 'poules', pouleSize: 5, formatPoule: 'D2', formatMain: 'D2', startTime: '19:00' },
      courts: courtsOf(2, '19:00') }
  ];

  function templateFromState(T, name, desc) {
    const fields = {};
    TEMPLATE_FIELDS.forEach(k => { fields[k] = T.tournament[k]; });
    return { id: uid('t'), name: name || 'Mon modèle', desc: desc || '', fields, courts: T.courts.map(c => ({ name: c.name, start: c.start, logo: c.logo || '' })), order: Array.isArray(T.order) && T.order.length ? T.order.slice() : null, createdAt: Date.now() };
  }

  function applyTemplate(T, tpl) {
    if (T.draw) throw new Error('Annulez le tirage avant d\'appliquer un modèle.');
    const f = Object.assign({}, tpl.fields);
    TEMPLATE_FIELDS.forEach(k => { if (k in f) T.tournament[k] = f[k]; });
    ['formatQuarter', 'formatSemi', 'formatFinal', 'formatClass', 'formatPoule', 'formatQualif'].forEach(k => { if (!(k in f)) T.tournament[k] = ''; });
    // le modèle fixe le nombre de terrains et leurs horaires ; les noms génériques (« Terrain 3 »)
    // ne remplacent pas les noms déjà donnés (réglages mémorisés du compte ou saisis à la main)
    const generic = n => /^terrain\s*\d+$/i.test(String(n || '').trim());
    if (tpl.courts && tpl.courts.length) T.courts = tpl.courts.map((c, i) => ({ id: 'c' + (i + 1),
      name: generic(c.name) && T.courts[i] && T.courts[i].name ? T.courts[i].name : c.name, start: c.start,
      logo: generic(c.name) && T.courts[i] ? T.courts[i].logo || '' : c.logo || '' }));
    T.order = Array.isArray(tpl.order) && tpl.order.length ? tpl.order.slice() : null;
    T.tournament.template = tpl.name;
  }

  /* ---------------------------------------------------------------------
     BARÈMES DE POINTS FFT (Chap. II — tournois par paires, MAJ sept. 2026)
     P25 à P250 : selon le nombre de paires (4-8, 9-12, 13-16, 17-20, 21-24, 25-28, 29-32 et +)
     --------------------------------------------------------------------- */
  const BAREME = {"P25":[[25,20,15,9,6,4,2,1],[25,20,16,14,10,8,7,6,4,3,2,1],[25,20,17,15,14,13,12,11,8,7,6,5,4,3,2,1],[25,22,19,17,15,13,12,11,9,8,7,6,5,4,3,2,1,1,1,1],[25,22,19,17,15,13,12,11,9,8,7,6,5,5,5,5,4,4,3,3,2,2,1,1],[25,22,19,17,15,13,12,11,8,7,6,5,4,4,4,4,3,3,3,3,2,2,2,2,1,1,1,1],[25,22,19,17,15,14,13,12,10,9,8,7,6,5,4,3,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1]],"P50":[[50,40,30,20,13,5,3,1],[50,40,33,28,20,15,10,5,3,2,1,1],[50,40,35,30,25,23,20,15,13,11,9,8,5,3,2,1],[50,43,38,35,30,28,25,23,18,15,13,12,10,9,8,6,5,3,2,1],[50,43,38,35,30,28,25,23,19,18,17,16,15,14,13,12,10,9,8,6,5,3,2,1],[50,43,38,35,30,28,25,23,19,18,17,16,15,14,13,12,10,9,8,7,6,5,4,3,2,2,1,1],[50,43,38,35,30,29,28,27,23,22,21,20,19,18,17,16,14,13,13,12,12,11,11,10,9,8,7,6,5,4,3,2]],"P100":[[100,80,60,40,25,10,5,1],[100,80,65,55,40,30,20,10,5,3,2,1],[100,80,70,60,50,45,40,30,25,21,18,15,10,5,3,1],[100,85,75,70,60,55,50,45,35,30,25,23,20,18,15,12,10,5,3,1],[100,85,75,70,60,55,50,45,38,36,34,32,30,28,26,24,20,18,15,12,10,5,3,1],[100,85,75,70,60,55,50,45,38,36,34,32,30,28,26,24,20,18,16,14,12,10,8,6,4,3,2,1],[100,85,75,70,60,58,56,54,45,43,41,39,37,35,33,31,27,26,25,24,23,22,21,20,17,15,13,11,9,7,5,3]],"P250":[[250,200,150,100,63,25,13,3],[250,200,165,140,100,75,50,25,13,8,5,3],[250,200,175,150,125,115,100,75,63,53,45,38,25,13,8,3],[250,213,188,175,150,138,125,113,88,75,63,58,50,45,38,30,25,13,8,3],[250,213,188,175,150,138,125,113,95,90,85,80,75,70,65,60,50,45,38,30,25,13,8,3],[250,213,188,175,150,138,125,113,95,90,85,80,75,70,65,60,50,45,40,35,30,25,20,15,10,8,5,3],[250,213,188,175,150,145,140,135,113,108,103,98,93,88,83,78,68,65,63,60,58,55,53,50,43,38,33,28,23,18,13,8]]};
  const BAREME_UNIQUE = {
    P500: { Messieurs: [500, 425, 375, 350, 300, 290, 280, 270, 225, 215, 205, 195, 185, 175, 165, 155, 135, 130, 125, 120, 115, 110, 105, 100, 85, 75, 65, 55, 45, 35, 25, 15],
            Dames: [500, 425, 375, 350, 300, 275, 250, 225, 190, 180, 170, 160, 150, 140, 130, 120, 100, 90, 80, 70, 60, 50, 40, 30, 20] },
    P1000: { Messieurs: [1000, 850, 750, 700, 600, 580, 560, 540, 450, 430, 410, 390, 370, 350, 330, 310, 270, 260, 250, 240, 230, 220, 210, 200, 170, 150, 130, 110, 90, 70, 50, 30],
             Dames: [1000, 850, 750, 700, 600, 550, 500, 450, 380, 360, 340, 320, 300, 280, 260, 240, 200, 180, 160, 140, 120, 100, 80, 60, 40] },
    P2000: { all: [2000, 1700, 1500, 1400, 1200, 1160, 1120, 1080, 900, 860, 820, 780, 740, 700, 660, 620, 540, 520, 500, 480, 460, 440, 420, 400, 340, 300, 260, 220, 180, 140, 100, 60] }
  };
  function pointsFor(T, place, nPairs) {
    const t = T.tournament;
    if (!place || nPairs < 4) return null;
    let arr;
    if (BAREME[t.category]) arr = BAREME[t.category][nPairs <= 8 ? 0 : nPairs <= 12 ? 1 : nPairs <= 16 ? 2 : nPairs <= 20 ? 3 : nPairs <= 24 ? 4 : nPairs <= 28 ? 5 : 6];
    else if (BAREME_UNIQUE[t.category]) { const b = BAREME_UNIQUE[t.category]; arr = b.all || (t.gender === 'Dames' ? b.Dames : b.Messieurs); }
    if (!arr) return null;
    return arr[Math.min(place, arr.length) - 1];
  }

  /* ---------------------------------------------------------------------
     CLASSEMENT EN TEMPS RÉEL
     Chaque paire est placée dans la fourchette de places encore possible :
     au départ un seul bloc, qui se scinde au fil des tours.
     --------------------------------------------------------------------- */
  /* résultats à la clôture : place exacte, sinon la moins favorable de la fourchette
     (règle FFT pour les matchs de classement non disputés) */
  function finalResults(T, R) {
    const LS = liveStandings(T, R);
    const out = [];
    LS.groups.forEach(g => g.pairs.forEach(p => {
      const place = g.exact ? g.lo : g.hi;
      out.push({ pair: p, place, placeLo: g.lo, placeHi: g.hi, exact: g.exact, points: pointsFor(T, place, LS.N) });
    }));
    return out.sort((a, b) => a.place - b.place);
  }

  function liveStandings(T, R) {
    R = R || resolve(T);
    const D = T.draw;
    if (!D || !D.built) return { N: 0, groups: [] };
    const N = D.entrants.length;
    const range = {};
    D.entrants.forEach(id => { range[id] = [1, N]; });
    const tf = T.matches.filter(m => m.phase === 'TF');
    const tfSess = D.sessions.find(s => s.key === 'tf');
    const tfEntrants = tfSess ? Object.values(tfSess.fill).filter(x => x !== 'BYE').length : N;
    const inTf = new Set();
    tf.forEach(m => { const r = R[m.id]; [r.A, r.B].forEach(p => { if (p && p !== 'BYE') inTf.add(p); }); });
    // éliminés avant le tableau final (poules, qualifications)
    if (D.formula === 'poules_tf' || D.formula === 'qualif_tf') {
      const elim = new Set();
      if (D.formula === 'poules_tf') (T.poules || []).forEach(P => { const st = pouleStandings(T, R, P.id); if (st.complete) st.rows.forEach(x => { if (!inTf.has(x.pair)) elim.add(x.pair); }); });
      T.matches.filter(m => m.phase === 'Q').forEach(m => { const r = R[m.id]; if (r.state === 'done' && r.loser && r.loser !== 'BYE') elim.add(r.loser); });
      elim.forEach(p => { range[p] = [tfEntrants + 1, N]; });
      inTf.forEach(p => { range[p] = [1, tfEntrants]; });
    }
    if (D.formula === 'poules') {
      (T.poules || []).forEach(P => { const st = pouleStandings(T, R, P.id); if (T.poules.length === 1 && st.complete) st.rows.forEach(x => { range[x.pair] = [x.rank, x.rank]; }); });
    }
    // tableau final : le match le plus avancé de chaque paire donne sa fourchette
    const deepest = {};
    tf.forEach(m => { const r = R[m.id]; [r.A, r.B].forEach(p => { if (p && p !== 'BYE' && (!deepest[p] || m.depth > deepest[p].depth)) deepest[p] = m; }); });
    Object.keys(deepest).forEach(p => {
      const m = deepest[p], r = R[m.id];
      let lo = m.a, hi = m.a + m.size - 1;
      if (r.state === 'done' || r.state === 'bye') {
        if (m.size === 2) { lo = hi = r.winner === p ? m.a : m.a + 1; }
        else if (r.winner === p) hi = m.a + m.size / 2 - 1;
        else lo = m.a + m.size / 2;              // élimination directe : place partagée
      }
      range[p] = [lo, Math.min(hi, tfEntrants)];
    });
    // poule de consolante terminée : place exacte
    (T.poules || []).filter(P => P.conso).forEach(P => {
      const st = pouleStandings(T, R, P.id), a = (T.matches.find(m => m.conso && m.poule === P.id) || {}).a || 0;
      if (st.complete) st.rows.forEach(x => { range[x.pair] = [a + x.rank - 1, a + x.rank - 1]; });
    });
    const groups = {};
    Object.keys(range).forEach(p => { const [lo, hi] = range[p]; const k = lo + '-' + hi; (groups[k] = groups[k] || { lo, hi, pairs: [] }).pairs.push(p); });
    const list = Object.values(groups).sort((a, b) => a.lo - b.lo || a.hi - b.hi);
    list.forEach(g => { g.exact = g.lo === g.hi; g.ptsHi = pointsFor(T, g.lo, N); g.ptsLo = pointsFor(T, Math.min(g.hi, N), N); });
    return { N, groups: list };
  }

  /* ---------------------------------------------------------------------
     RÉGLAGES DU COMPTE (club, terrains, logo, partenaires…)
     --------------------------------------------------------------------- */
  // logo = version couleur ; logoLight = version claire (fonds sombres : TV, overlay) ; logoDark = version sombre (fonds clairs : PDF)
  const PROFILE_FIELDS = ['club', 'address', 'ja', 'jaNumber', 'jaPhone', 'jaMail', 'balls', 'startTime', 'durations', 'colors', 'look', 'logo', 'logoLight', 'logoDark', 'sponsors'];
  function profileFromState(T) {
    const p = { courts: T.courts.map(c => ({ name: c.name, start: c.start, logo: c.logo || '' })) };
    PROFILE_FIELDS.forEach(k => { p[k] = JSON.parse(JSON.stringify(T.tournament[k] == null ? '' : T.tournament[k])); });
    return p;
  }
  function applyProfile(T, p) {
    if (!p) return;
    PROFILE_FIELDS.forEach(k => { if (p[k] !== undefined && p[k] !== '') T.tournament[k] = JSON.parse(JSON.stringify(p[k])); });
    if (p.courts && p.courts.length) T.courts = p.courts.map((c, i) => ({ id: 'c' + (i + 1), name: c.name, start: c.start, logo: c.logo || '' }));
  }

  /* ---------------------------------------------------------------------
     ÉTAT INITIAL & MIGRATION
     --------------------------------------------------------------------- */
  // charte /Pista (maquette du 14 novembre) : fond bordeaux très sombre, surfaces bordeaux, citron et rose
  const RAM_COLORS = { bg: '#2E0914', primary: '#5A1630', accent: '#E0F50A', accent2: '#FF3D6B' };
  // habillage de l'écran TV et de l'overlay
  const DEFAULT_LOOK = { font: 'anton', style: 'pista', shadows: true, borders: true, bg: 'plain', corners: 'square', deco: false };
  const LOOK_FONTS = { anton: 'Anton', bebas: 'Bebas Neue', oswald: 'Oswald', archivo: 'Archivo Black', montserrat: 'Montserrat', teko: 'Teko', barlow: 'Barlow Condensed', marker: 'RAM Marker' };

  function initialState() {
    const today = localNow().slice(0, 10);
    return {
      version: 2,
      tournament: {
        name: 'Open de padel', category: 'P100', gender: 'Messieurs', dateStart: today, dateEnd: today,
        club: '', address: '', ja: '', jaNumber: '', jaPhone: '', jaMail: '', balls: '', deadline: '', maxPairs: 16,
        formula: 'tf', drawMode: 'tmc', scenario: 'auto', consolante3: 'poule', thirdPlace: true,
        pouleSize: 4, pouleQualif: 2, pouleMethod: 'serpentin', tfDirect: 12, qualifCount: 4,
        formatMain: 'C2', formatQuarter: '', formatSemi: '', formatFinal: 'B2', formatClass: 'C2', formatPoule: '', formatQualif: '',
        startTime: '09:00', endTime: '', durations: Object.assign({}, DEFAULT_DUR), prize: '', notes: '',
        colors: Object.assign({}, RAM_COLORS), look: Object.assign({}, DEFAULT_LOOK), logo: '', logoLight: '', logoDark: '', sponsors: []
      },
      courts: [{ id: 'c1', name: 'Terrain 1', start: '09:00' }, { id: 'c2', name: 'Terrain 2', start: '09:00' }, { id: 'c3', name: 'Terrain 3', start: '09:00' }],
      pairs: [], draw: null, matches: [], poules: [], order: null,
      display: { tv: 'bracket', rotate: false, rotateSec: 20, rotateViews: ['bracket', 'poules', 'schedule', 'live', 'standings'], stream: null, overlay: 'green', ticker: '' }
    };
  }

  /* direct : seulement ce qui a changé entre deux états. Une opération : [chemin, valeur] ; [chemin] seul = à retirer.
     Une liste qui change de longueur est renvoyée entière. */
  function diffState(a, b, path = [], out = []) {
    if (a === b) return out;
    const objs = a && b && typeof a === 'object' && typeof b === 'object';
    if (objs && Array.isArray(a) === Array.isArray(b) && (!Array.isArray(a) || a.length === b.length)) {
      if (Array.isArray(a)) a.forEach((v, i) => diffState(v, b[i], path.concat(i), out));
      else {
        Object.keys(a).forEach(k => { if (!(k in b) || b[k] === undefined) { if (a[k] !== undefined) out.push([path.concat(k)]); } else diffState(a[k], b[k], path.concat(k), out); });
        Object.keys(b).forEach(k => { if (!(k in a) && b[k] !== undefined) out.push([path.concat(k), b[k]]); });
      }
      return out;
    }
    out.push([path, b === undefined ? null : b]);
    return out;
  }
  function applyDiff(state, ops) {
    let root = state;
    for (const op of ops) {
      const p = op[0];
      if (!p.length) { root = op[1]; continue; }
      let o = root;
      for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
      if (op.length < 2) delete o[p[p.length - 1]];
      else o[p[p.length - 1]] = op[1];
    }
    return root;
  }

  function migrate(T) {
    const base = initialState();
    T.tournament = Object.assign({}, base.tournament, T.tournament || {});
    if (!T.tournament.colors || T.tournament.colors.bg === '#0A0F2C') T.tournament.colors = Object.assign({}, RAM_COLORS);
    if (!Array.isArray(T.tournament.sponsors)) T.tournament.sponsors = T.tournament.sponsor ? [{ id: uid('s'), name: T.tournament.sponsor, logo: '' }] : [];
    delete T.tournament.sponsor;
    T.tournament.look = Object.assign({}, DEFAULT_LOOK, T.tournament.look || {});
    T.display = Object.assign({}, base.display, T.display || {});
    T.courts = T.courts || base.courts;
    T.pairs = T.pairs || [];
    T.poules = T.poules || [];
    if (!Array.isArray(T.order)) T.order = null;
    T.matches = (T.matches || []).map(m => Object.assign(newMatch(m.id), m));
    if (T.draw && !T.draw.sessions) {
      const old = T.draw, fill = {};
      (old.slots || []).forEach((s, i) => { fill[i] = s; });
      T.draw = { id: old.id || uid('d'), formula: 'tf', method: 'auto', entrants: (old.slots || []).filter(isPair), seedNo: old.seedNo || {},
        sessions: [{ key: 'tf', label: 'Tableau final', kind: 'bracket', size: old.size, seeds: old.seeds, fill, pots: [], done: true }], built: true, createdAt: old.createdAt, last: null };
    }
    T.version = 2;
    return T;
  }

  /* ---------------------------------------------------------------------
     RÉDUCTEUR — toutes les actions passent par ici
     --------------------------------------------------------------------- */
  function findMatch(T, id) { const m = T.matches.find(x => x.id === id); if (!m) throw new Error('Match introuvable'); return m; }

  function afterScore(T, m) {
    const r = resolve(T)[m.id];
    if (r.state === 'done') { if (!m.endedAt) m.endedAt = Date.now(); m.status = 'done'; }
    else if (m.status === 'done') { m.status = m.points.length ? 'live' : 'pending'; m.endedAt = null; }
  }

  function replacePair(T, oldId, newId) {
    const D = T.draw; if (!D) return;
    D.entrants = D.entrants.map(x => (x === oldId ? newId : x));
    D.seedNo[newId] = D.seedNo[oldId];
    D.sessions.forEach(s => {
      Object.keys(s.fill).forEach(k => { if (s.fill[k] === oldId) s.fill[k] = newId; });
      s.pots.forEach(p => p.cards.forEach(c => { if (c.token === oldId) c.token = newId; }));
    });
    (T.poules || []).forEach(p => { p.pairs = p.pairs.map(x => (x === oldId ? newId : x)); });
    T.matches.forEach(m => { ['srcA', 'srcB'].forEach(k => { if (m[k] && m[k].pair === oldId) m[k] = { pair: newId }; }); });
    const old = T.pairs.find(x => x.id === oldId); if (old) old.withdrawn = true;
    if (T.convoc && T.convoc.entrants.includes(oldId)) { const C = T.convoc; C.entrants = C.entrants.map(x => (x === oldId ? newId : x)); C.rot[newId] = C.rot[oldId]; delete C.rot[oldId]; }
  }

  const propreTel = x => String(x || '').replace(/[^\d+]/g, '').slice(0, 16);
  const propreMail = x => { const m = String(x || '').trim().toLowerCase().slice(0, 120); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) ? m : ''; };
  // tels et mails : [joueur 1, joueur 2] ; une liste absente ne change rien
  /* participants de paires choisies, avec leurs coordonnées : un joueur par ligne, sans doublon ni paire fictive */
  function contactsDe(paires, tels, mails) {
    const vus = new Set(), out = [];
    paires.filter(p => !isFictif(p)).forEach(p => [p.p1, p.p2].forEach((j, i) => {
      if (!j || !(j.last || j.first)) return;
      const tel = telInter(((tels || {})[p.id] || [])[i]), mail = propreMail(((mails || {})[p.id] || [])[i]);
      const cle = [j.last, j.first, j.licence || tel || mail].join('|').toUpperCase();
      if (vus.has(cle)) return;
      vus.add(cle); out.push({ prenom: j.first || '', nom: j.last || '', club: j.club || '', tel, mail });
    }));
    return out;
  }
  /* numéro international, le seul que WhatsApp reconnaît à coup sûr */
  const telInter = x => { const t = propreTel(x).replace(/^00/, '+'); return /^0\d{9}$/.test(t) ? '+33' + t.slice(1) : /^33\d{9}$/.test(t) ? '+' + t : t; };
  /* fichier d'import de Google Contacts ; le libellé regroupe les joueurs du tournoi */
  function googleCsv(contacts, libelle) {
    const c = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lib = String(libelle || 'Tournoi').replace(/:::/g, ' ').trim() + ' ::: * myContacts';
    return [['First Name', 'Last Name', 'Organization Name', 'Labels', 'E-mail 1 - Label', 'E-mail 1 - Value', 'Phone 1 - Label', 'Phone 1 - Value']]
      .concat(contacts.map(x => [x.prenom, x.nom, x.club, lib, x.mail ? '*' : '', x.mail, x.tel ? 'Mobile' : '', x.tel]))
      .map(r => r.map(c).join(',')).join('\r\n');
  }
  function poserTels(T, id, tels, neuf, mails) {
    if (!neuf && !T.pairs.some(x => x.id === id)) throw new Error('Paire introuvable.');
    T.prive = T.prive || {};
    [['tel', tels, propreTel], ['mail', mails, propreMail]].forEach(([k, l, f]) => {
      if (!Array.isArray(l)) return;
      const v = [0, 1].map(i => f(l[i]));
      T.prive[k] = T.prive[k] || {};
      if (v[0] || v[1]) T.prive[k][id] = v; else delete T.prive[k][id];
    });
  }

  function reduce(T, action, rand) {
    const p = action.payload || {};
    const now = Date.now();
    if (T.tournament && T.tournament.closed && !['noop', 'display/set', 'tournament/setClosed'].includes(action.type))
      throw new Error('Tournoi clôturé : rouvrez-le pour le modifier.');
    switch (action.type) {
      case 'noop': break;
      case 'tournament/update': {
        const clef = () => [T.tournament.scenario, T.tournament.drawMode].concat(formatsTableau(T.tournament)).join();
        const avant = clef(), conso = [T.tournament.consolante3, pouleNqActive(T.tournament)].join();
        Object.assign(T.tournament, p);
        // consolante à 3 paires : poule ou tableau, refait tant qu'aucun match n'a commencé
        if ([T.tournament.consolante3, pouleNqActive(T.tournament)].join() !== conso && T.draw && T.draw.built && !commence(T)) { const prog = T.matches.some(m => m.court); buildAll(T); if (prog) autoSchedule(T); }
        else if (clef() !== avant) revoirScenario(T);
        break;
      }
      case 'tournament/new': { const fresh = initialState(); Object.keys(T).forEach(k => delete T[k]); Object.assign(T, fresh); break; }
      case 'state/replace': { const prive = T.prive; Object.keys(T).forEach(k => delete T[k]); Object.assign(T, migrate(p.state)); if (prive && !T.prive) T.prive = prive; break; }

      case 'court/add': T.courts.push({ id: uid('c'), name: p.name || `Terrain ${T.courts.length + 1}`, start: T.tournament.startTime || '09:00' }); revoirScenario(T); break;
      case 'court/update': Object.assign(T.courts.find(c => c.id === p.id) || {}, p.fields); break;
      case 'court/remove':
        T.courts = T.courts.filter(c => c.id !== p.id);
        T.matches.forEach(m => { if (m.court === p.id) { m.court = null; m.order = null; } }); revoirScenario(T); break;

      case 'pair/tel': poserTels(T, p.id, p.tels, false, p.mails); break;   // téléphones et e-mails : rangés à part (T.prive), jamais envoyés aux écrans ni aux spectateurs
      case 'pair/add':
        if ((p.tels || p.mails) && /^p[a-z0-9]{6,12}$/.test(p.id || '') && !T.pairs.some(x => x.id === p.id)) poserTels(T, p.id, p.tels, true, p.mails); else p.id = '';
        T.pairs.push(Object.assign({ id: p.id || uid('p'), p1: p.p1, p2: p.p2, registeredAt: p.registeredAt || localNow(), withdrawn: false, wc: !!p.wc, note: p.note || '' }, p.src ? { src: p.src } : {})); break;   // src : inscription venue de /Buvette
      case 'pairs/import': (p.list || []).forEach(x => T.pairs.push(Object.assign({ id: uid('p'), withdrawn: false, wc: false, note: '' }, x))); break;
      case 'pair/update': { const pr = T.pairs.find(x => x.id === p.id); if (pr) deepAssign(pr, p.fields); break; }
      case 'pair/remove':
        if (T.convoc && !T.draw && T.convoc.entrants.includes(p.id)) throw new Error('Paire convoquée : déclarez-la forfait, puis remplacez-la dans Convocations.');
        if (T.draw && T.draw.entrants.includes(p.id)) throw new Error('Paire engagée dans le tirage : utilisez « Remplacer » ou un WO.');
        T.pairs = T.pairs.filter(x => x.id !== p.id); ['tel', 'mail'].forEach(k => { if (T.prive && T.prive[k]) delete T.prive[k][p.id]; }); break;
      case 'pair/withdraw': { const pr = T.pairs.find(x => x.id === p.id); if (pr) pr.withdrawn = p.value !== false; break; }

      case 'convoc/prepare': prepareConvoc(T, p, rand); break;
      case 'convoc/reset': if (T.draw && !(T.convoc && T.convoc.poules)) throw new Error('Annulez d\'abord le tirage.'); T.convoc = null; break;
      case 'convoc/ajouter': ajouterConvoc(T, p.ids, rand); break;
      case 'convoc/replace': if (T.draw) throw new Error('Le tirage est fait : utilisez « Remplacer » dans le tableau.'); remplacerConvoc(T, p.oldId, p.newId); break;
      case 'convoc/mode': if (T.convoc) throw new Error('Les convocations sont faites : refaites-les pour changer de mode.'); T.tournament.convocMode = p.mode === 'unique' ? 'unique' : 'rotation'; break;
      case 'convoc/avance': { const v = Math.max(0, Math.min(180, Math.round(+p.min || 0))); T.tournament.convocAvance = v; if (T.convoc) T.convoc.avance = v; break; }
      case 'convoc/envoye': case 'convoc/suivi': {   // le juge-arbitre note où en est chaque paire (heure gardée : un changement se voit) ; envoye : un groupe entier
        const C = T.convoc; if (!C) break;
        const gs = convocState(T).groupes, grp = action.type === 'convoc/envoye' && gs.find(x => x.r === +p.r);
        const ids = action.type === 'convoc/suivi' ? p.ids || [] : grp ? grp.ids : [], etat = action.type === 'convoc/suivi' ? p.etat || '' : p.value === false ? '' : 'envoyee';
        if (!['', 'envoyee', 'acceptee', 'present'].includes(etat)) throw new Error('État inconnu.');
        C.suivi = C.suivi || {};
        ids.filter(id => C.entrants.includes(id)).forEach(id => {
          const g = gs.find(x => x.ids.includes(id)), v = suiviDe(C, id);
          // accepter garde l'heure envoyée à la paire ; envoyer note l'heure d'aujourd'hui
          C.suivi[id] = etat ? { etat, at: now, heure: etat !== 'envoyee' && v.heure ? v.heure : g ? auMur(g.convoc) : v.heure || 0 } : { etat: '' };
        });
        break;
      }
      case 'convoc/joueur': {   // pointage d'un joueur : les deux là, la paire est présente ; l'un repart, elle reprend son état d'avant
        const C = T.convoc; if (!C || !C.entrants.includes(p.id)) break;
        const k = +p.j; if (k !== 0 && k !== 1) throw new Error('Joueur inconnu.');
        const v = suiviDe(C, p.id), j = v.etat === 'present' ? [true, true] : [0, 1].map(i => !!(v.j && v.j[i]));
        j[k] = !!p.v;
        const avant = v.etat === 'present' ? v.avant || '' : v.etat || '';
        C.suivi = C.suivi || {};
        C.suivi[p.id] = j[0] && j[1] ? { etat: 'present', at: now, heure: v.heure || 0, avant } : { etat: avant, at: now, heure: v.heure || 0, j };
        break;
      }
      case 'draw/prepare':
        T.draw = prepareDraw(T, p, rand); T.matches = []; T.poules = [];
        if (T.draw.sessions.every(s => s.done)) { buildAll(T); autoSchedule(T); }
        break;
      case 'draw/create':      // tirage 100 % ordinateur
        T.draw = prepareDraw(T, Object.assign({}, p, { method: 'auto' }), rand); T.matches = []; T.poules = [];
        while (currentPot(T.draw)) flipCard(T, null, rand);
        if (!T.draw.built) buildAll(T);
        autoSchedule(T);
        break;
      case 'draw/flip': flipCard(T, p.n, rand, p.pot); if (T.draw.built && !T.matches.some(m => m.court)) autoSchedule(T); break;
      case 'draw/flipRandom': flipCard(T, null, rand); if (T.draw.built && !T.matches.some(m => m.court)) autoSchedule(T); break;
      case 'draw/auto': while (currentPot(T.draw)) flipCard(T, null, rand); if (!T.draw.built) buildAll(T); if (!T.matches.some(m => m.court)) autoSchedule(T); break;
      case 'draw/reset': T.draw = null; T.matches = []; T.poules = []; if (T.convoc && T.convoc.poules) T.convoc = null; if (!T.convoc) T.pairs.forEach(x => { delete x.tie; }); break;
      case 'tournament/reset':
        if (p.level === 'scores') T.matches.forEach(m => Object.assign(m, { points: [], manual: null, wo: null, status: 'pending', startedAt: null, endedAt: null }));
        if (p.level === 'draw' || p.level === 'all') { T.draw = null; T.convoc = null; T.matches = []; T.poules = []; T.pairs.forEach(x => { delete x.tie; }); }
        if (p.level === 'all') { T.pairs = []; delete T.prive; }
        break;
      case 'pairs/fictifs': {   // complète avec des paires fictives, sans toucher à aucune paire ni réglage
        if (T.convoc) throw new Error('L\'effectif est validé : annulez les convocations avant de compléter les inscriptions.');
        if (T.draw) throw new Error('Le tirage est fait : annulez-le avant de compléter les inscriptions.');
        const n = fictifsMissing(T);
        if (!n) throw new Error('Le tableau est déjà complet.');
        const r = rand || Math.random, nums = T.pairs.filter(isFictif).map(x => +(String((x.p1 || {}).last || '').match(/(\d+)/) || [])[1] || 0);
        let k = Math.max(0, ...nums);
        for (let i = 0; i < n; i++) {
          k++; const no = String(k).padStart(2, '0');
          const pl = suf => ({ last: 'FICTIF ' + no + suf, first: 'Joueur', rank: String(500 + Math.floor(r() * 5500)), licence: '', club: '', fictif: true });
          T.pairs.push({ id: uid('p'), p1: pl('A'), p2: pl('B'), registeredAt: localNow(), withdrawn: false, wc: false, note: 'Paire fictive (simulation)', fictif: true });
        }
        break;
      }
      case 'pairs/fictifs/remove':   // retire seulement les paires fictives, avant le tirage
        if (T.draw && T.pairs.some(x => isFictif(x) && T.draw.entrants.includes(x.id))) throw new Error('Des paires fictives sont dans le tirage : annulez le tirage, retirez-les, puis refaites le tirage.');
        if (T.convoc && T.pairs.some(x => isFictif(x) && T.convoc.entrants.includes(x.id))) throw new Error('Des paires fictives sont convoquées : annulez les convocations, puis retirez-les.');
        T.pairs = T.pairs.filter(x => !isFictif(x)); break;
      case 'tournament/setClosed':
        if (p.closed && hasFictifs(T)) throw new Error('Clôture impossible : des joueurs fictifs sont encore inscrits. Retirez-les (annulez d’abord le tirage s’il est fait).');
        T.tournament.closed = !!p.closed; T.tournament.closedAt = p.closed ? (p.at || now) : null; break;
      case 'draw/replace': replacePair(T, p.oldId, p.newId); break;

      case 'match/point': {
        const m = findMatch(T, p.id);
        const r = resolve(T)[m.id];
        if (r.state === 'done' || r.state === 'waiting' || r.state === 'bye') break;
        m.manual = null; m.wo = null;
        m.points.push(p.team === 'B' ? 'B' : 'A');
        if (m.status === 'pending') { m.status = 'live'; m.startedAt = m.startedAt || now; }
        afterScore(T, m); break;
      }
      case 'match/game': {          // donne le jeu en cours à une équipe (score suivi aux jeux)
        const m = findMatch(T, p.id);
        const r = resolve(T)[m.id];
        if (r.state === 'done' || r.state === 'waiting' || r.state === 'bye') break;
        m.manual = null; m.wo = null;
        const team = p.team === 'B' ? 'B' : 'A';
        const fk = r.fk, k0 = gameKey(computeScore(fk, m.points, m.firstServer));
        for (let i = 0; i < 40; i++) {
          m.points.push(team);
          const sc = computeScore(fk, m.points, m.firstServer);
          if (gameKey(sc) !== k0 || sc.winner) break;
        }
        if (m.status === 'pending') { m.status = 'live'; m.startedAt = m.startedAt || now; }
        afterScore(T, m); break;
      }
      case 'match/set': {           // donne le set en cours à une équipe (« +1 set » de la saisie du score)
        const m = findMatch(T, p.id);
        const r = resolve(T)[m.id];
        if (r.state === 'done' || r.state === 'waiting' || r.state === 'bye') break;
        m.manual = null; m.wo = null;
        const team = p.team === 'B' ? 'B' : 'A';
        const fk = r.fk, n0 = computeScore(fk, m.points, m.firstServer).sets.length;
        for (let i = 0; i < 400; i++) {
          m.points.push(team);
          const sc = computeScore(fk, m.points, m.firstServer);
          if (sc.sets.length !== n0 || sc.winner) break;
        }
        if (m.status === 'pending') { m.status = 'live'; m.startedAt = m.startedAt || now; }
        afterScore(T, m); break;
      }
      case 'match/ungame': {        // retire le dernier jeu gagné par une équipe
        const m = findMatch(T, p.id);
        const team = p.team === 'B' ? 'B' : 'A';
        const seg = gameSegments(formatOf(T, m), m.points, m.firstServer).filter(g => g.w === team).pop();
        if (!seg) throw new Error('Aucun jeu à retirer pour cette équipe.');
        m.points.splice(seg.from, seg.to - seg.from);
        if (m.status === 'done') m.status = 'live';
        afterScore(T, m); break;
      }
      case 'match/undoPoint': { const m = findMatch(T, p.id); m.points.pop(); if (m.status === 'done') m.status = 'live'; afterScore(T, m); break; }
      case 'match/server': { const m = findMatch(T, p.id); m.firstServer = p.team; break; }
      case 'match/start': { const m = findMatch(T, p.id); m.status = 'live'; m.startedAt = m.startedAt || now; if (p.court) moveMatch(T, m.id, p.court, 0); break; }
      case 'match/manual': {
        const m = findMatch(T, p.id);
        const sets = (p.sets || []).filter(s => s && s.length === 2 && s[0] !== '' && s[1] !== '').map(s => [+s[0], +s[1]]);
        let a = 0, b = 0; sets.forEach(s => { if (s[0] > s[1]) a++; else if (s[1] > s[0]) b++; });
        if (!sets.length || a === b) throw new Error('Score incomplet : impossible de désigner un vainqueur.');
        m.manual = { sets, winner: a > b ? 'A' : 'B' }; m.wo = null; m.status = 'done';
        m.startedAt = m.startedAt || now; m.endedAt = m.endedAt || now; break;
      }
      case 'match/winner': {        // vainqueur désigné sans score (le score pourra être saisi plus tard)
        const m = findMatch(T, p.id);
        const team = p.team === 'B' ? 'B' : 'A';
        m.manual = { sets: [], winner: team, noScore: true }; m.wo = null; m.status = 'done';
        m.startedAt = m.startedAt || now; m.endedAt = now; break;
      }
      case 'match/wo': { const m = findMatch(T, p.id); m.wo = p.team; m.manual = null; m.status = 'done'; m.endedAt = m.endedAt || now; break; }
      case 'match/reset': { const m = findMatch(T, p.id); Object.assign(m, { points: [], manual: null, wo: null, status: 'pending', startedAt: null, endedAt: null }); break; }
      case 'match/format': { const m = findMatch(T, p.id); m.format = p.format || null; break; }

      case 'schedule/auto': if (T.draw && T.draw.built && !commence(T)) numberMatches(T); autoSchedule(T); break;
      case 'order/set':
      case 'order/reset': {
        T.order = action.type === 'order/set' && Array.isArray(p.keys) && p.keys.length ? p.keys.slice() : null;
        if (T.matches.length) {
          numberMatches(T);
          const started = T.matches.some(m => m.status !== 'pending' || m.points.length);
          if (!started && p.reschedule !== false) autoSchedule(T);
        }
        break;
      }
      case 'schedule/move': moveMatch(T, p.id, p.court, p.index, p.at); break;
      case 'schedule/swap': {   // deux matchs échangent leur place : terrain, rang et heure posée
        const a = findMatch(T, p.a), b = findMatch(T, p.b), RS = resolve(T), libre = m => m.status === 'pending' && RS[m.id].state !== 'done';
        if (a === b) break;
        if (!libre(a) || !libre(b)) throw new Error('Un match en cours ou joué garde sa place.');
        ['court', 'order', 'notBefore'].forEach(k => { const x = a[k]; a[k] = b[k]; b[k] = x; });
        break;
      }
      case 'schedule/clear': T.matches.forEach(m => { if (m.status === 'pending') { m.court = null; m.order = null; m.notBefore = null; } }); break;

      case 'template/apply': applyTemplate(T, p.template); break;
      case 'profile/apply': applyProfile(T, p.profile); break;
      case 'display/set': Object.assign(T.display, p); break;
      case 'demo/load': loadDemo(T, rand || Math.random, p); break;
      default: throw new Error('Action inconnue : ' + action.type);
    }
    return T;
  }

  function deepAssign(target, src) {
    Object.keys(src).forEach(k => {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && target[k] && typeof target[k] === 'object') deepAssign(target[k], src[k]);
      else target[k] = src[k];
    });
  }

  function localNow() {
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  function loadDemo(T, rand, opts) {
    const last = ['MARTIN', 'BERNARD', 'DUBOIS', 'THOMAS', 'ROBERT', 'RICHARD', 'PETIT', 'DURAND', 'LEROY', 'MOREAU', 'SIMON', 'LAURENT', 'LEFEBVRE', 'MICHEL',
      'GARCIA', 'DAVID', 'BERTRAND', 'ROUX', 'VINCENT', 'FOURNIER', 'MOREL', 'GIRARD', 'ANDRE', 'MERCIER', 'BLANC', 'GUERIN', 'BOYER', 'GARNIER', 'CHEVALIER', 'FRANCOIS', 'LEGRAND', 'GAUTHIER',
      'PERRIN', 'ROUSSEL', 'NICOLAS', 'FAURE', 'COLIN', 'MASSON', 'MARCHAND', 'DUVAL'];
    const first = ['Lucas', 'Hugo', 'Louis', 'Nathan', 'Gabriel', 'Jules', 'Arthur', 'Adam', 'Raphaël', 'Léo', 'Paul', 'Tom', 'Théo', 'Maël', 'Noah', 'Ethan',
      'Sacha', 'Victor', 'Enzo', 'Mathis', 'Axel', 'Baptiste', 'Clément', 'Antoine', 'Maxime', 'Romain', 'Julien', 'Thomas', 'Nicolas', 'Pierre', 'Alexis', 'Kylian'];
    const names = shuffle(last, rand);
    const n = (opts && opts.n) || 16;
    const t = T.tournament;
    Object.assign(t, { name: 'Open /RAM Padel', category: 'P250', gender: 'Messieurs', club: 'Padel Club Démo', address: 'Brive-la-Gaillarde',
      ja: 'Juge-Arbitre Démo', jaNumber: 'JAP2', balls: 'Head Pro S (3 / piste)', maxPairs: 14, formatMain: 'C2', formatSemi: 'B2', formatFinal: 'B2', formatClass: 'C2',
      prize: '1 500 € de dotation', sponsors: [{ id: 's1', name: '/RAM · Rise And Move', logo: '' }, { id: 's2', name: 'Padel Club Démo', logo: '' }], colors: Object.assign({}, RAM_COLORS) });
    T.pairs = []; T.draw = null; T.matches = []; T.poules = [];
    const base = new Date(); base.setDate(base.getDate() - 20);
    for (let i = 0; i < n; i++) {
      const d = new Date(base.getTime() + i * 3600000 * (5 + Math.floor(rand() * 20)));
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      T.pairs.push({
        id: uid('p'),
        p1: { last: names[(i * 2) % names.length], first: first[(i * 2) % first.length], rank: String(300 + Math.floor(rand() * 4000)), licence: String(1000000 + Math.floor(rand() * 8999999)) },
        p2: { last: names[(i * 2 + 1) % names.length], first: first[(i * 2 + 1) % first.length], rank: String(300 + Math.floor(rand() * 4000)), licence: String(1000000 + Math.floor(rand() * 8999999)) },
        registeredAt: d.toISOString().slice(0, 16), withdrawn: false, wc: false, note: '', demo: true   // jamais enregistrée dans la base de joueurs
      });
    }
  }

  return {
    FORMATS, FORMAT_KEYS, CATEGORIES, FORMULAS, PRESETS, TEMPLATE_FIELDS, templateFromState, PROFILE_FIELDS, profileFromState, applyProfile, pointsFor, liveStandings, REST, DEFAULT_DUR, ROUND_NAMES, ROUND_SHORT, RAM_COLORS, DEFAULT_LOOK, LOOK_FONTS,
    computeScore, pointFlags, pointLabels, setsText, scoreText, winnerScoreText, manualToSets,
    contactsDe, googleCsv, weightOf, weightLabel, rankOf, isPair, isFictif, hasFictifs, fictifsMissing, tokenLabel, selection, plan, restChecks, convocState, convocPossible, apercuConvoc, SCENARIOS, scenarioOf, scenarioPour, pouleSizes, seedOrder, nextPow2, defaultSeeds,
    prepareDraw, currentPot, sessionSlots, posLabel, buildAll, matchLabel, pouleLabel, formatOf, dureesReelles,
    resolve, pouleStandings, standings, finalResults, matchKey, orderedMatches, orderIssues, previewStructure, timeline, autoSchedule, depsOf, pairsStatus, dayChecks, restMsAfter, liveStats,
    checkRules, initialState, migrate, reduce, localNow, diffState, applyDiff
  };
});
