/* /Pista — pista/palmares.js : ce que les tournois d'un juge-arbitre disent de chaque joueur (23/12/2026).
   Le même fichier sert au serveur (GET /api/joueurs, lib/joueurs.js), à la démonstration et aux tests. Trois temps :
   1. extraire(T, id, moteurs) : un tournoi → ses joueurs, leurs places et leurs matchs, en très court ;
   2. reunir({ extraits, fiches, classements, notes, alias, auj }) : tous les tournois → une fiche par personne
      (même licence, ou même nom si une seule licence le porte) et son classement mois par mois ;
   3. calculs(d, filtre) : victoires, titres, matchs, équipiers… ; seulement des lectures, rien n'est modifié.
   Perf : la paire gagne contre une paire mieux classée ce jour-là (classements additionnés, ceux du tournoi) ;
   contre-perf : elle perd contre une paire moins bien classée. Un joueur sans classement : ni l'une ni l'autre.
   Les manches d'une animation ne comptent dans les victoires que si l'on regarde les animations. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Palmares = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const plat = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[-‐‑–—'’.\s]+/g, ' ') // Jean-Paul et Jean Paul : la même personne
      .trim()
      .toLowerCase();
  const licence = s =>
    String(s || '')
      .replace(/\s+/g, '')
      .toUpperCase();
  const cleNom = (last, first) => 'n:' + plat(last) + '|' + plat(first);
  const mois = d => String(d || '').slice(0, 7);
  /* « Prénom Nom » → { f, l } (animations et tournois internes gardent un seul nom) */
  const couper = n => {
    const w = String(n || '')
      .trim()
      .split(/\s+/);
    return w.length > 1 ? { f: w[0], l: w.slice(1).join(' ') } : { f: '', l: w[0] || '' };
  };

  /* ---------- 1. un tournoi ---------- */
  function extraire(T, id, X) {
    if (!T || !T.tournament || T.tournament.example) return null;
    const t = T.tournament,
      o = {
        id,
        n: t.name || 'Tournoi',
        d: t.dateStart || '',
        c: t.category || '',
        club: t.club || '',
        k: T.kind === 'animation' ? 'a' : T.kind === 'interne' ? 'i' : 't',
        clos: !!t.closed,
        tire: false,
        np: 0,
        js: [],
        ps: [],
        ms: []
      };
    if (o.k === 'a') return X.Ani && T.ani ? animation(T, o, X.Ani) : null;
    if (o.k === 'i') return X.Int && T.int ? interne(T, o, X.Int) : null;
    return homologue(T, o, X.Engine);
  }
  /* « 1/2 finale » se lit mieux en toutes lettres */
  const tour = s =>
    String(s || '')
      .replace(/^1\/2 finale/, 'Demi-finale')
      .replace(/^1\/4 de finale|^1\/4 finale/, 'Quart de finale')
      .replace(/^1\/8 de finale|^1\/8 finale/, 'Huitième de finale');
  function homologue(T, o, E) {
    const cote = {},
      prive = T.prive || {},
      tire = !!(T.draw && T.draw.built);
    T.pairs.forEach(p => {
      if (p.demo || E.isFictif(p) || (tire ? !T.draw.entrants.includes(p.id) : p.withdrawn)) return;
      cote[p.id] = [];
      [p.p1, p.p2].forEach((j, i) => {
        if (!j || !String(j.last || '').trim()) return;
        cote[p.id].push(o.js.length);
        o.js.push({
          l: String(j.last).trim(),
          f: String(j.first || '').trim(),
          lic: licence(j.licence),
          cl: j.club || '',
          r: String(j.rank || '').trim(),
          pid: j.playerId || '',
          tel: ((prive.tel || {})[p.id] || [])[i] || '',
          mail: ((prive.mail || {})[p.id] || [])[i] || ''
        });
      });
    });
    o.tire = tire;
    o.np = Object.keys(cote).length;
    if (!tire) return o.js.length ? o : null;
    const R = E.resolve(T),
      reels = T.matches.filter(m => !R[m.id].staticBye);
    if (o.clos || reels.every(m => R[m.id].state === 'done'))
      E.finalResults(T, R).forEach(x => {
        if (cote[x.pair]) o.ps.push({ j: cote[x.pair], p: x.place, lo: x.placeLo, hi: x.placeHi, pts: x.points || 0 });
      });
    reels.forEach(m => {
      const r = R[m.id];
      if (r.state !== 'done' || m.wo || !cote[r.A] || !cote[r.B]) return;
      const tf = m.phase === 'TF' && m.a === 1;
      o.ms.push({
        a: cote[r.A],
        b: cote[r.B],
        w: r.winner === r.A ? 0 : 1,
        s: E.winnerScoreText(r),
        t: tour(E.matchLabel(m)),
        f: tf && m.size === 2 ? 1 : 0
      });
    });
    return o;
  }
  function animation(T, o, Ani) {
    const A = T.ani,
      ix = {};
    A.players.forEach((p, i) => {
      ix[p.id] = i;
      o.js.push(Object.assign(couper(p.name), { lic: '', cl: '', r: '', pid: p.playerId || '', tel: '', mail: '' }));
    });
    o.np = A.players.length;
    o.tire = A.rounds.length > 0;
    if (!o.js.length) return null;
    const de = l => l.map(id => ix[id]).filter(i => i !== undefined);
    if (o.clos && o.tire)
      Ani.standings(T).rows.forEach((x, i) => {
        if (x.played) o.ps.push({ j: de(x.ids), p: i + 1, lo: i + 1, hi: i + 1, pts: 0 });
      });
    A.rounds.forEach(r =>
      r.matches.forEach(m => {
        if (!m.done || m.sa === m.sb) return; // une égalité ne départage personne
        o.ms.push({
          a: de(m.a),
          b: de(m.b),
          w: m.sa > m.sb ? 0 : 1,
          s: Math.max(m.sa, m.sb) + '-' + Math.min(m.sa, m.sb),
          t: 'Manche ' + r.n,
          f: 0
        });
      })
    );
    return o;
  }
  function interne(T, o, Int) {
    const I = T.int,
      cote = {};
    I.players.forEach(p => {
      const noms = I.simple ? [p.n] : String(p.n || '').split(/\s*(?:\/|&| et | – )\s*/);
      cote[p.id] = noms.filter(Boolean).map(n => {
        o.js.push(
          Object.assign(couper(n), {
            lic: '',
            cl: o.club,
            r: noms.length > 1 ? '' : p.cl || '',
            pid: '',
            tel: '',
            mail: ''
          })
        );
        return o.js.length - 1;
      });
    });
    o.sp = I.sport === 'Padel' ? 'Padel' : 'Tennis';
    o.c = o.c || 'Tournoi interne';
    o.np = I.players.length;
    o.tire = Int.tire(I);
    if (!o.js.length) return null;
    if (!o.tire) return o;
    const f = Int.final(I),
      derniere = f && f.rounds.length ? f.rounds[f.rounds.length - 1][0] : null;
    if (o.clos || Int.champion(I))
      Int.places(I).forEach(x => {
        if (cote[x.id]) o.ps.push({ j: cote[x.id], p: x.place, lo: x.place, hi: x.lo || x.place, pts: 0 });
      });
    Int.allMatches(I).forEach(m => {
      if (!m.w || !m.conf || m.bye || m.wo || !cote[m.a] || !cote[m.b]) return;
      o.ms.push({
        a: cote[m.a],
        b: cote[m.b],
        w: m.w === m.a ? 0 : 1,
        s: m.sc || '',
        t: Int.nomTour(I, m),
        f: derniere && m.id === derniere.id ? 1 : 0
      });
    });
    return o;
  }

  /* ---------- 2. tous les tournois, une fiche par personne ---------- */
  function reunir({ extraits, fiches = [], classements = {}, notes = {}, alias = {}, auj }) {
    const parId = new Map(fiches.map(x => [x.id, x])),
      parNom = new Map(), // nom → licences qui le portent
      ficheDe = new Map();
    const noter = (n, lic) => {
      if (!parNom.has(n)) parNom.set(n, new Set());
      if (lic) parNom.get(n).add(lic);
    };
    fiches.forEach(x => {
      const n = cleNom(x.last, x.first),
        lic = licence(x.licence);
      noter(n, lic);
      if (lic) ficheDe.set('l:' + lic, x);
      if (!ficheDe.has(n)) ficheDe.set(n, x);
    });
    extraits.forEach(t => t.js.forEach(j => noter(cleNom(j.l, j.f), j.lic)));
    const cle = j => {
      const x = j.pid && parId.get(j.pid),
        n = x ? cleNom(x.last, x.first) : cleNom(j.l, j.f),
        lics = parNom.get(n) || new Set(),
        lic = j.lic || (x && licence(x.licence)) || (lics.size === 1 ? [...lics][0] : '');
      let k = lic ? 'l:' + lic : n;
      for (let i = 0; alias[k] && i < 5; i++) k = alias[k]; // deux fiches réunies par le juge-arbitre
      return k;
    };
    const joueurs = [],
      rang = new Map(),
      vieux = {}, // classements lus dans les tournois : clé du joueur → { mois: [padel, tennis] }
      ts = extraits
        .slice()
        .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
        .map(t => {
          const passe = t.d && t.d <= auj;
          return {
            id: t.id,
            n: t.n,
            d: t.d,
            c: t.c,
            club: t.club,
            k: t.k,
            sp: t.sp || 'Padel',
            clos: t.clos,
            tire: t.tire,
            np: t.np,
            ps: t.ps,
            ms: t.ms,
            j: t.js.map(j => {
              const k = cle(j);
              let i = rang.get(k);
              if (i === undefined) {
                i = joueurs.length;
                rang.set(k, i);
                joueurs.push({
                  k,
                  cles: new Set([k]),
                  last: '',
                  first: '',
                  club: '',
                  lic: '',
                  tel: '',
                  mail: '',
                  id: '',
                  u: false,
                  note: '',
                  pad: '',
                  ten: '',
                  hist: {},
                  ins: ''
                });
              }
              const x = joueurs[i];
              x.cles.add(cleNom(j.l, j.f));
              if (j.lic) x.cles.add('l:' + j.lic);
              if (j.pid) x.cles.add(j.pid);
              // le tournoi le plus récent a raison (la liste va du plus ancien au plus récent)
              x.last = j.l;
              x.first = j.f || x.first;
              x.club = j.cl || x.club;
              x.lic = j.lic || x.lic;
              x.tel = j.tel || x.tel;
              x.mail = j.mail || x.mail;
              const tennis = t.sp === 'Tennis';
              if (j.r) {
                if (passe) {
                  const h = (vieux[k] = vieux[k] || {}),
                    m = (h[mois(t.d)] = h[mois(t.d)] || ['', '']);
                  m[tennis ? 1 : 0] = j.r;
                } else x[tennis ? 'futurT' : 'futurP'] = j.r;
              }
              if (!x.ins && t.d >= auj && !t.clos) x.ins = t.n;
              return [i, j.r];
            })
          };
        });
    joueurs.forEach(x => {
      const fiche = ficheDe.get(x.k) || [...x.cles].map(k => parId.get(k) || ficheDe.get(k)).find(Boolean);
      if (fiche) {
        x.id = fiche.id;
        x.u = !!fiche.user_id;
        x.last = fiche.last || x.last;
        x.first = fiche.first || x.first;
        x.lic = licence(fiche.licence) || x.lic;
        x.club = fiche.club || x.club;
        x.cles.add(fiche.id);
      }
      const h = x.hist;
      Object.entries(vieux[x.k] || {}).forEach(([m, v]) => (h[m] = [v[0], v[1], 0]));
      x.cles.forEach(k => {
        Object.entries(classements[k] || {}).forEach(([m, v]) => {
          const a = h[m] || ['', '', 0];
          h[m] = [v[0] || a[0], v[1] || a[1], 1]; // saisi par le juge-arbitre : ce mois est à jour
        });
        x.note = x.note || notes[k] || '';
      });
      const l = Object.keys(h).sort().reverse(),
        dernier = n => l.map(m => h[m][n]).find(Boolean) || '',
        ditM = l.some(m => h[m][2]);
      // sans saisie du mois, la fiche partagée (mise à jour à chaque clôture, ou par le joueur) passe devant
      x.pad = (!ditM && fiche && fiche.rank) || dernier(0) || (fiche && fiche.rank) || x.futurP || '';
      x.ten = (!ditM && fiche && fiche.tennis_rank) || dernier(1) || (fiche && fiche.tennis_rank) || x.futurT || '';
      delete x.futurP;
      delete x.futurT;
      x.cles = [...x.cles];
    });
    return { auj, joueurs, ts };
  }

  /* ---------- 3. les calculs ---------- */
  const saisonDe = d => (+d.slice(5, 7) >= 9 ? +d.slice(0, 4) : +d.slice(0, 4) - 1);
  const TOUT = { periode: 'tout', club: '', type: '' };
  const typeDe = t => (t.k === 'a' ? 'Animation' : t.k === 'i' ? 'Interne' : t.c || 'Tournoi');
  function garde(t, f, auj) {
    if (!t.tire || !t.d) return false;
    if (f.club && t.club !== f.club) return false;
    if (f.type && typeDe(t) !== f.type) return false;
    if (f.periode === 'saison') return saisonDe(t.d) === saisonDe(auj);
    if (f.periode === 'an') return t.d > +auj.slice(0, 4) - 1 + auj.slice(4);
    return true;
  }
  /* score vu du perdant : « 6-3 [10-8] » → « 3-6 [8-10] » */
  const retourner = s => String(s || '').replace(/(\d+)-(\d+)/g, '$2-$1');
  const nombre = r => {
    const n = parseInt(String(r || '').replace(/\s/g, ''), 10);
    return n > 0 ? n : null;
  };
  /* force d'une équipe : plus c'est petit, plus elle est forte ; null = un joueur sans classement */
  function force(t, cote, rangTennis) {
    let s = 0;
    for (const i of cote) {
      const r = t.j[i][1],
        n = t.sp === 'Tennis' ? (rangTennis && r ? -rangTennis(r) : null) : nombre(r);
      if (n === null) return null;
      s += n;
    }
    return cote.length ? s : null;
  }
  function perf(t, m, moi, rangTennis) {
    const a = force(t, moi ? m.b : m.a, rangTennis),
      b = force(t, moi ? m.a : m.b, rangTennis);
    if (a === null || b === null || a === b) return 0;
    if (m.w === moi) return b < a ? 1 : 0;
    return b > a ? -1 : 0;
  }
  const demi = p => p.lo === 3 || p.lo === 4;
  const compteMatchs = (t, f) => t.k !== 'a' || f.type === 'Animation';

  /* la liste : une ligne de chiffres par joueur */
  function lignes(d, f = TOUT) {
    const l = d.joueurs.map((x, i) => ({
      i,
      t: 0,
      m: 0,
      v: 0,
      pts: 0,
      titres: 0,
      finales: 0,
      demis: 0,
      der: '',
      pre: ''
    }));
    d.ts.forEach(t => {
      if (!garde(t, f, d.auj)) return;
      new Set(t.j.map(x => x[0])).forEach(i => {
        l[i].t++;
        l[i].der = t.d > l[i].der ? t.d : l[i].der;
        l[i].pre = !l[i].pre || t.d < l[i].pre ? t.d : l[i].pre;
      });
      t.ps.forEach(p =>
        p.j.forEach(j => {
          const x = l[t.j[j][0]];
          x.pts += p.pts;
          if (t.k === 'a') return;
          if (p.p === 1) x.titres++;
          else if (p.p === 2) x.finales++;
          else if (demi(p)) x.demis++;
        })
      );
      if (compteMatchs(t, f))
        t.ms.forEach(m =>
          [m.a, m.b].forEach((c, n) =>
            c.forEach(j => {
              const x = l[t.j[j][0]];
              x.m++;
              if (m.w === n) x.v++;
            })
          )
        );
    });
    return l;
  }
  /* la liste triée par victoires ou par tournois : les cinq derniers matchs de chacun (le plus récent d'abord) et son
     dernier tournoi, en une seule lecture */
  function forme(d, f = TOUT) {
    const o = d.joueurs.map(() => ({ v: [], der: null }));
    for (let n = d.ts.length - 1; n >= 0; n--) {
      const t = d.ts[n];
      if (!garde(t, f, d.auj)) continue;
      t.j.forEach(x => {
        const y = o[x[0]];
        if (!y.der || t.d > y.der.d) y.der = t;
      });
      if (!compteMatchs(t, f)) continue;
      for (let q = t.ms.length - 1; q >= 0; q--)
        [t.ms[q].a, t.ms[q].b].forEach((c, k) =>
          c.forEach(j => {
            const y = o[t.j[j][0]];
            if (y.v.length < 5) y.v.push(t.ms[q].w === k);
          })
        );
    }
    return o;
  }
  /* un joueur : ses tournois et ses matchs, du plus récent au plus ancien */
  function parcours(d, ji, f = TOUT, rangTennis) {
    const tournois = [],
      matchs = [];
    for (let n = d.ts.length - 1; n >= 0; n--) {
      const t = d.ts[n];
      if (!garde(t, f, d.auj)) continue;
      const moi = new Set();
      t.j.forEach((x, i) => x[0] === ji && moi.add(i));
      if (!moi.size) continue;
      const p = t.ps.find(x => x.j.some(i => moi.has(i))) || null,
        avec = new Set();
      t.ms.forEach(m => {
        const c = m.a.some(i => moi.has(i)) ? m.a : m.b.some(i => moi.has(i)) ? m.b : null;
        if (c) c.forEach(i => moi.has(i) || avec.add(t.j[i][0]));
      });
      if (p) p.j.forEach(i => moi.has(i) || avec.add(t.j[i][0]));
      tournois.push({ t, p, avec: t.k === 'a' ? [] : [...avec] });
      for (let q = t.ms.length - 1; q >= 0; q--) {
        const m = t.ms[q],
          cote = m.a.some(i => moi.has(i)) ? 0 : m.b.some(i => moi.has(i)) ? 1 : -1;
        if (cote < 0) continue;
        const v = m.w === cote;
        matchs.push({
          t,
          p,
          compte: compteMatchs(t, f),
          tour: m.t,
          finale: !!m.f,
          v,
          s: v ? m.s : retourner(m.s),
          perf: perf(t, m, cote, rangTennis),
          avec: (cote ? m.b : m.a).filter(i => !moi.has(i)).map(i => t.j[i][0]),
          contre: (cote ? m.a : m.b).map(i => ({ i: t.j[i][0], r: t.j[i][1] }))
        });
      }
    }
    return { tournois, matchs: matchs.filter(m => m.compte) };
  }
  /* avec qui et contre qui : [{ i, t (tournois), m, v }], les plus fréquents d'abord */
  function relations(matchs, avec) {
    const o = new Map();
    matchs.forEach(m =>
      (avec ? m.avec : m.contre.map(x => x.i)).forEach(i => {
        const x = o.get(i) || { i, ts: new Set(), m: 0, v: 0 };
        x.ts.add(m.t.id);
        x.m++;
        if (m.v) x.v++;
        o.set(i, x);
      })
    );
    return [...o.values()].map(x => ({ i: x.i, t: x.ts.size, m: x.m, v: x.v })).sort((a, b) => b.m - a.m || b.v - a.v);
  }
  const place = (p, t) =>
    !p
      ? ''
      : p.p === 1
        ? 'Vainqueur'
        : t.k === 'a'
          ? p.p + 'e'
          : p.p === 2
            ? 'Finaliste'
            : p.lo === 3 && p.hi === 4
              ? 'Demi-finale'
              : p.lo === 5 && p.hi === 8
                ? 'Quart de finale'
                : `${p.p}e sur ${t.np}`;
  /* le classement mois par mois, du plus ancien au plus récent : n = 0 padel, 1 tennis */
  const evolution = (x, n) =>
    Object.keys(x.hist)
      .sort()
      .filter(m => x.hist[m][n])
      .map(m => ({ m, r: x.hist[m][n] }));
  const aJour = (x, m) => !!(x.hist[m] && x.hist[m][2]);

  return {
    extraire,
    reunir,
    lignes,
    forme,
    parcours,
    relations,
    place,
    evolution,
    aJour,
    typeDe,
    saisonDe,
    nombre,
    retourner,
    licence,
    cleNom,
    plat,
    TOUT
  };
});
