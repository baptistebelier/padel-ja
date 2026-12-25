/* /Pista — Écran TV (1920×1080, mis à l'échelle de la fenêtre) — charte /RAM */
(function () {
  'use strict';
  const E = Engine, A = App, esc = A.esc;
  const $ = s => document.querySelector(s);
  const stage = $('#stage');
  const VIEW_H = 860;
  let S = null, R = {}, view = null, rotIdx = 0, rotTimer = null, rotKey = '';

  /* mise à l'échelle : la zone vraiment visible (beaucoup de navigateurs de TV annoncent une fenêtre plus grande que
     l'écran, ou un zoom par défaut), plus un réglage de taille fait à la télécommande (flèches haut / bas, 0 pour revenir),
     gardé sur la TV ; ?taille=90 dans l'adresse le fixe aussi */
  const TKEY = 'pista-tv-taille';
  let taille = +new URLSearchParams(location.search).get('taille') || 0;
  if (!taille) try { taille = +localStorage.getItem(TKEY) || 100; } catch (e) { taille = 100; }
  taille = Math.min(110, Math.max(50, taille));
  function zone() {
    const vv = window.visualViewport, de = document.documentElement;
    const w = Math.min(innerWidth, de.clientWidth || innerWidth, vv ? vv.width : Infinity);
    const h = Math.min(innerHeight, de.clientHeight || innerHeight, vv ? vv.height : Infinity);
    return { w, h, x: vv ? vv.offsetLeft : 0, y: vv ? vv.offsetTop : 0 };
  }
  let lastFit = '';
  function fit() {
    const z = zone(), k = Math.min(z.w / 1920, z.h / 1080) * (taille / 100);
    const t = `translate(${z.x + (z.w - 1920 * k) / 2}px, ${z.y + (z.h - 1080 * k) / 2}px) scale(${k})`;
    if (t !== lastFit) { stage.style.transform = t; lastFit = t; }
  }
  addEventListener('resize', fit); addEventListener('orientationchange', fit); addEventListener('load', fit);
  if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  setInterval(fit, 2000);   // certaines TV changent la taille de la fenêtre sans prévenir
  fit();
  let tailleTimer = null;
  function setTaille(v) {
    taille = Math.min(110, Math.max(50, v));
    try { localStorage.setItem(TKEY, String(taille)); } catch (e) { /* stockage indisponible */ }
    fit();
    let b = document.getElementById('tvTaille');
    if (!b) { b = document.createElement('div'); b.id = 'tvTaille'; b.className = 'tv-taille'; document.body.appendChild(b); }
    b.textContent = `Taille de l’affichage : ${taille} %  ·  flèches haut / bas, 0 pour revenir à 100 %`;
    b.hidden = false; clearTimeout(tailleTimer); tailleTimer = setTimeout(() => { b.hidden = true; }, 3000);
  }
  document.addEventListener('keydown', e => {
    if (view === 'draw') return;   // le tirage au sort garde le clavier
    if (e.key === 'ArrowDown' || e.key === '-' || e.key === 'PageDown') { e.preventDefault(); setTaille(taille - 2); }
    else if (e.key === 'ArrowUp' || e.key === '+' || e.key === 'PageUp') { e.preventDefault(); setTaille(taille + 2); }
    else if (e.key === '0') setTaille(100);
  });
  document.addEventListener('dblclick', e => {
    if (e.target.closest('.dcard')) return;
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen();
  });

  const TITLES = { bracket: 'Tableau final', classif: 'Tableau de classement', month: 'Tournois du mois', poules: 'Poules', schedule: 'Programmation', live: 'En direct', standings: 'Classement live', info: 'Le tournoi', stats: 'Stats du club', draw: 'Tirage au sort' };

  A.connect(st => { S = st; R = A.R; $('#waiting').hidden = true; update(); }, ok => { if (!ok) { $('#waiting').hidden = false; $('#waitMsg').hidden = false; } });
  setInterval(() => { $('#clock').textContent = A.hhmm(Date.now()); }, 1000);

  // tirage au sort : clavier (pavé numérique) aussi depuis la fenêtre TV
  const tirer = n => { const ps = S && A.potState(); if (ps && ps.linger) return; const c = S && E.currentPot(S.draw), k = c && c.pot.cards.find(x => x.n === +n); if (k && k.pos == null) A.sendFast('draw/flip', { n: +n, pot: c.session.key + ':' + c.index }); };
  const keys = A.cardKeys(() => { const c = S && E.currentPot(S.draw); return c ? c.pot.cards.length : 0; }, n => tirer(n),
    b => { const d = $('#dBufTv'); if (d) d.textContent = b ? 'Carte n° ' + b : ''; });
  document.addEventListener('keydown', e => { if (view === 'draw' && S && E.currentPot(S.draw)) keys(e); });

  /* ---------- rendu clé/valeur ---------- */
  const sigs = {};
  function keyed(el, sig, build, values) {
    if (sigs[el.id] !== sig) { el.innerHTML = build(); sigs[el.id] = sig; el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
    const v = values();
    el.querySelectorAll('[data-k]').forEach(x => { if (x.dataset.k in v) A.setText(x, v[x.dataset.k]); });
    el.querySelectorAll('[data-h]').forEach(x => {
      const h = v[x.dataset.h]; if (h == null) return;
      if (x.dataset.last !== h) { const first = x.dataset.last == null; x.innerHTML = h; x.dataset.last = h; if (!first) { x.classList.remove('bump'); void x.offsetWidth; x.classList.add('bump'); } }
    });
    el.querySelectorAll('[data-c]').forEach(x => { const c = v['c:' + x.dataset.c]; if (c != null && x.dataset.cls !== c) { x.dataset.cls = c; x.className = x.dataset.base + ' ' + c; } });
  }

  function update() {
    const t = S.tournament;
    $('#tName').textContent = t.name || '';
    $('#tSub').textContent = [t.category + ' ' + t.gender, t.club].filter(Boolean).join(' — ');
    const lg = t.logoLight || t.logo;   // fond sombre : version claire si elle existe
    const logo = $('#logo'); if (lg) { if (logo.src !== lg) logo.src = lg; logo.hidden = false; } else logo.hidden = true;
    // bandeau : message du JA, partenaires (logo et/ou nom), nom du tournoi
    const items = [];
    if (S.display.ticker) items.push(`<span class="ti-msg">${esc(S.display.ticker)}</span>`);
    (t.sponsors || []).forEach(sp => {
      if (!sp.logo && !sp.name) return;
      items.push(`<span class="ti-sp">${sp.logo ? `<img src="${sp.logo}" alt="">` : ''}${sp.name ? `<b>${esc(sp.name)}</b>` : ''}</span>`);
    });
    if (t.name) items.push(`<span class="ti-msg">${esc(t.name)} · ${esc(t.category)} ${esc(t.gender)}</span>`);
    const star = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg>';
    const run = items.join(`<i class="ti-sep">${star}</i>`) + `<i class="ti-sep">${star}</i>`;
    const tk = $('#tickIn');
    A.marquee(tk, `<div class="ti-run">${run}</div>`, 90);
    setupRotation();
    showView(currentView());
    [renderBracket, renderClassif, renderPoules, renderSchedule, renderLive, renderStandings, renderInfo, renderDraw].forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  }

  /* ---------- rotation ---------- */
  function rotList() {
    // écrans choisis par le JA, sauf ceux qui n'ont rien à montrer
    const rv = S.display.rotateViews || ['bracket', 'classif', 'poules', 'schedule', 'live', 'standings'];
    // rotation réglée avant l'écran « Tableau de classement » : il suit le tableau final
    const want = !S.display.rotateV2 && rv.includes('bracket') && !rv.includes('classif') ? rv.flatMap(v => (v === 'bracket' ? ['bracket', 'classif'] : [v])) : rv;
    const ok = { bracket: S.matches.some(m => m.phase === 'TF'), classif: classifMatches().length > 0, poules: S.poules.length || S.matches.some(m => m.phase === 'Q'),
      schedule: true, live: true, standings: !!(S.draw && S.draw.built), info: true, stats: true, month: true };
    const l = want.filter(v => ok[v]);
    return l.length ? l : ['schedule'];
  }
  function currentView() { return S.display.rotate ? rotList()[rotIdx % rotList().length] : S.display.tv; }
  function setupRotation() {
    const key = S.display.rotate + ':' + S.display.rotateSec;
    if (key === rotKey) return;
    rotKey = key; clearInterval(rotTimer);
    if (S.display.rotate) rotTimer = setInterval(() => { rotIdx++; showView(currentView()); }, Math.max(5, S.display.rotateSec || 20) * 1000);
  }
  function showView(v) {
    if (v === view) return;
    view = v;
    document.querySelectorAll('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
    document.body.classList.toggle('pointer', v === 'draw');
    if (v === 'stats') loadStats();
    if (v === 'month') loadMonth();
    let title = TITLES[v] || '';
    if (v === 'poules' && !S.poules.length) title = 'Qualifications';
    if (v === 'standings') { const gs = E.liveStandings(S, R).groups; if (gs.length && gs.every(g => g.exact)) title = 'Classement final'; }
    A.setText($('#viewTitle'), title, 'slide');
  }

  /* ---------- helpers score ---------- */
  function setsHtml(m, side, compact) {
    const r = R[m.id]; if (!r) return '';
    if (r.woTeam) return r.woTeam === side ? '<i class="wo">WO</i>' : '';
    const sc = r.score; if (!sc) return '';
    let h = sc.sets.map(s => `<i class="${s.w === side ? 'w' : ''}">${s.stb ? s.stb[side] : s[side]}${s.tb && s.w !== side ? `<sup>${s.tb[side]}</sup>` : ''}</i>`).join('');
    if (r.state === 'live' && !sc.manual) {
      if (sc.mode === 'game') h += `<i class="cur">${sc.games[side]}</i>` + (compact ? '' : `<i class="pts">${sc.labels[side]}</i>`);
      else h += `<i class="pts tbp">${sc.points[side]}</i>`;
    }
    return h;
  }
  const tagOf = (m, tl) => {
    const r = R[m.id];
    if (r.state === 'live') return `<b class="live-dot"></b>En direct${m.court ? ' · ' + esc(A.courtName(m.court)) : ''}`;
    if (r.state === 'done') return r.woTeam ? 'Forfait' : 'Terminé';
    if (m.court && tl[m.id]) return `~${A.hhmm(tl[m.id].start)} · ${esc(A.courtName(m.court))}`;
    return '';
  };
  const rowCls = (m, side) => {
    const r = R[m.id], id = r[side];
    return [r.winner && r.winner === id && id !== 'BYE' ? 'win' : '', r.loser && r.loser === id && r.state === 'done' ? 'lose' : '', id === 'BYE' ? 'bye' : '', r.state === 'live' && r.score && r.score.server === side ? 'srv' : ''].join(' ');
  };
  const short = name => name.replace(' / ', '/');

  /* =====================================================================
     TABLEAU FINAL — arborescence en miroir, finale au centre
     ===================================================================== */
  function renderBracket() {
    const el = $('#bCards'), svg = $('#bLines');
    const main = S.matches.filter(m => m.phase === 'TF' && m.a === 1 && m.size <= 32);
    if (!main.length) { keyed(el, 'none', () => `<div class="empty"><span class="band lime">Tableau final</span><small>affiché après le tirage au sort</small></div>`, () => ({})); svg.innerHTML = ''; svg.dataset.l = ''; return; }
    const tl = E.timeline(S, R);
    const sizes = [...new Set(main.map(m => m.size))].sort((a, b) => b - a);
    // tableau classique de gauche à droite : 1er tour à gauche, finale à droite
    // les cases grandissent d'un tour à l'autre jusqu'au bord droit de l'écran
    const final = main.find(m => m.size === 2);
    const nCols = sizes.length;
    // l'étiquette (heure, terrain) chevauche le haut de la case : il suffit d'un petit écart entre deux cases
    const top = 26, H = VIEW_H - 46, gapX = 40;
    const weights = sizes.map((sz, c) => 1 + 0.2 * c + (sz === 2 ? 0.15 : 0));
    const sumW = weights.reduce((a, b) => a + b, 0);
    const usable = 1920 - 56 - gapX * (nCols - 1);
    const colWs = weights.map(w => usable * w / sumW);
    const n0 = main.filter(m => m.size === sizes[0]).length;
    const ch0 = Math.max(50, Math.min(150, H / n0 - 34));
    const pos = {};
    let x = 28;
    sizes.forEach((sz, c) => {
      const ms = main.filter(m => m.size === sz).sort((a, b) => a.idx - b.idx);
      const slot = H / ms.length;
      const w = colWs[c];
      const h = sz === 2 ? Math.min(280, H * 0.32) : Math.max(ch0, Math.min(slot - 34, ch0 * (1 + 0.5 * c), 240));
      ms.forEach((m, i) => { pos[m.id] = { x, y: top + slot * (i + 0.5) - h / 2, w, h, left: true, final: sz === 2 }; });
      x += w + gapX;
    });
    const fsOf = p => Math.round(Math.max(20, Math.min(p.final ? 54 : 46, p.h * 0.36, p.w * 0.09)));
    const champPos = final ? { x: pos[final.id].x, y: pos[final.id].y + pos[final.id].h + 70, w: pos[final.id].w } : null;
    const sig = S.draw.id + ':' + main.length;
    keyed(el, sig, () => {
      return main.map(m => {
        const p = pos[m.id]; if (!p) return '';
        const row = side => `<div class="bc-row" data-c="${m.id}${side}" data-base="bc-row"><span class="seed" data-k="${m.id}${side}s"></span><span class="nm" data-k="${m.id}${side}n"></span><span class="sets" data-h="${m.id}${side}h"></span></div>`;
        return `<div class="bc ${p.final ? 'final' : ''}" data-c="${m.id}" data-base="bc ${p.final ? 'final' : ''}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;font-size:${fsOf(p)}px">
          ${p.final ? `<div class="f-title"><span class="band pink">Finale</span></div>` : ''}${row('A')}${row('B')}<div class="bc-tag" data-h="${m.id}t"></div></div>`;
      }).join('') + (final ? `<div class="champ" data-c="champ" data-base="champ" style="left:${champPos.x}px;top:${champPos.y}px;width:${champPos.w}px"><small class="band lime">Vainqueurs</small><div data-k="champN"></div></div>` : '');
    }, () => {
      const v = {};
      main.forEach(m => {
        const r = R[m.id];
        ['A', 'B'].forEach(s => {
          const id = r[s], fin = pos[m.id] && pos[m.id].final;
          v[m.id + s + 'n'] = r.staticBye && id === 'BYE' ? 'Exempt' : ((pos[m.id] ? pos[m.id].w : 0) >= 280 || fin ? A.sideName(m, s, 'last') : short(A.sideName(m, s, 'last')));
          v[m.id + s + 's'] = A.seedOf(id) || '';
          v[m.id + s + 'h'] = setsHtml(m, s, (pos[m.id] ? pos[m.id].w : 0) < 320 && !fin);
          v['c:' + m.id + s] = rowCls(m, s);
        });
        v[m.id + 't'] = tagOf(m, tl);
        v['c:' + m.id] = 'st-' + r.state + (r.staticBye ? ' isbye' : '');
      });
      if (final) { const r = R[final.id]; v.champN = r.state === 'done' ? A.pairName(r.winner, 'initial') : ''; v['c:champ'] = r.state === 'done' ? 'show' : ''; }
      return v;
    });
    let lines = '';
    main.forEach(m => {
      const p = pos[m.id]; if (!p || p.final) return;
      const parent = S.matches.find(x => x.phase === 'TF' && x.a === 1 && ((x.srcA && x.srcA.from === m.id) || (x.srcB && x.srcB.from === m.id)));
      const q = parent && pos[parent.id]; if (!q) return;
      const done = R[m.id].state === 'done' || R[m.id].state === 'bye';
      const y1 = p.y + p.h / 2, y2 = q.y + q.h / 2;
      const x1 = p.left ? p.x + p.w : p.x, x2 = p.left ? q.x : q.x + q.w, mx = (x1 + x2) / 2;
      lines += `<path d="M${x1} ${y1}H${mx}V${y2}H${x2}" class="${done ? 'done' : ''}"/>`;
    });
    if (svg.dataset.l !== lines) { svg.innerHTML = lines; svg.dataset.l = lines; }
  }

  /* =====================================================================
     TABLEAU DE CLASSEMENT — matchs de classement du TMC (3e place, places 5 à 8, 9 à 16…)
     un bloc par série de places, ses matchs tour par tour
     ===================================================================== */
  function classifMatches() { return S ? S.matches.filter(m => m.phase === 'TF' && m.a > 1 && m.size <= 32) : []; }
  function renderClassif() {
    const el = $('#classifBox'), ms = classifMatches();
    if (!ms.length) { keyed(el, 'none', () => '<div class="empty"><span class="band lime">Tableau de classement</span><small>pas de matchs de classement</small></div>', () => ({})); return; }
    const tl = E.timeline(S, R);
    const groups = [...new Set(ms.map(m => m.a))].sort((a, b) => a - b).map(a => {
      const l = ms.filter(m => m.a === a).sort((x, y) => y.size - x.size || x.idx - y.idx);
      const span = Math.max(...l.map(m => m.size));
      return { a, l, title: span === 2 ? (a === 3 ? '3e place' : `${a}e place`) : `Places ${a} à ${a + span - 1}` };
    });
    const n = ms.length + groups.length * 0.6;
    const cols = n <= 7 ? 2 : n <= 22 ? 3 : 4;
    const fs = n <= 7 ? 34 : n <= 14 ? 30 : n <= 22 ? 26 : n <= 34 ? 22 : 20;
    el.style.setProperty('--ccols', cols); el.style.setProperty('--cfs', fs + 'px');
    const rnd = m => (m.size === 2 ? (m.a === 3 ? 'Petite finale' : `Match ${m.a}e place`) : (E.ROUND_SHORT[m.size] || 'Tour ' + m.depth));
    keyed(el, 'cl:' + S.draw.id + ':' + ms.length, () => groups.map(g => `<div class="cg"><div class="cg-h"><span class="band ${g.a === 3 ? 'pink' : 'lime'}">${esc(g.title)}</span></div>
      ${g.l.map(m => `<div class="cm" data-c="${m.id}" data-base="cm"><div class="cm-h"><span>${esc(rnd(m))}</span><em data-h="${m.id}t"></em></div>
        ${['A', 'B'].map(s => `<div class="bc-row" data-c="${m.id}${s}" data-base="bc-row"><span class="nm" data-k="${m.id}${s}n"></span><span class="sets" data-h="${m.id}${s}h"></span></div>`).join('')}</div>`).join('')}</div>`).join(''), () => {
      const v = {};
      ms.forEach(m => {
        const r = R[m.id];
        ['A', 'B'].forEach(s => { v[m.id + s + 'n'] = r.staticBye && r[s] === 'BYE' ? 'Exempt' : A.sideName(m, s, 'last'); v[m.id + s + 'h'] = setsHtml(m, s, true); v['c:' + m.id + s] = rowCls(m, s); });
        v[m.id + 't'] = tagOf(m, tl);
        v['c:' + m.id] = 'st-' + r.state + (r.staticBye ? ' isbye' : '');
      });
      return v;
    });
    // tout doit tenir dans l'écran : une colonne de plus, sinon un texte un peu plus petit (jamais sous 18 px)
    let c = cols, f = fs;
    for (let i = 0; i < 12 && el.scrollWidth > el.clientWidth + 4; i++) {
      if (c < 4 && f >= 24) el.style.setProperty('--ccols', ++c);
      else if (f > 18) el.style.setProperty('--cfs', (f -= 2) + 'px');
      else break;
    }
    // et s'il reste de la place, le texte grandit tant que tout tient
    for (let i = 0; i < 8 && f < 36 && el.scrollWidth <= el.clientWidth + 4; i++) {
      el.style.setProperty('--cfs', (f + 2) + 'px');
      if (el.scrollWidth > el.clientWidth + 4) { el.style.setProperty('--cfs', f + 'px'); break; }
      f += 2;
    }
  }

  /* =====================================================================
     TOURNOIS DU MOIS — les tournois de l'organisateur ce mois-ci
     ===================================================================== */
  let month = null, monthAt = 0;
  function loadMonth() {
    if (Date.now() - monthAt < 60000 && month) return renderMonth();
    monthAt = Date.now();
    A.api(A.base + '/mois').then(d => { if (!d.error) { month = d; renderMonth(); } }).catch(() => {});
  }
  setInterval(() => { if (view === 'month') loadMonth(); }, 61000);
  function renderMonth() {
    const el = $('#monthBox'), d = month;
    if (!d) return;
    const nomMois = new Date(d.mois + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    if (!d.list.length) { keyed(el, 'mo:none', () => `<div class="empty"><span class="band lime">${esc(nomMois)}</span><small>aucun tournoi ce mois-ci</small></div>`, () => ({})); return; }
    const today = new Date().toLocaleDateString('fr-CA');
    const n = d.list.length, cols = n <= 4 ? 1 : 2;
    el.style.setProperty('--mcols', cols);
    el.style.setProperty('--mfs', (n <= 2 ? 56 : n <= 4 ? 46 : n <= 8 ? 34 : n <= 12 ? 28 : n <= 16 ? 24 : 20) + 'px');
    keyed(el, 'mo:' + JSON.stringify(d), () => `<div class="mo-h"><span class="band lime">${esc(nomMois)}</span><b>${n} tournoi${n > 1 ? 's' : ''}</b></div><div class="mo-list">${d.list.map(t => {
      const dt = new Date(t.dateStart + 'T12:00:00'), fin = t.dateEnd && t.dateEnd !== t.dateStart ? new Date(t.dateEnd + 'T12:00:00') : null;
      const passe = (t.dateEnd || t.dateStart) < today && t.etat !== 'En cours';
      const nb = t.type === 'animation' ? (t.players ? t.players + ' joueurs' : '') : t.pairs ? t.pairs + (t.maxPairs ? '/' + t.maxPairs : '') + ' paires' : '';
      return `<div class="mo ${t.ici ? 'ici' : ''} ${passe ? 'passe' : ''} ${t.etat === 'En cours' ? 'live' : ''}">
        <div class="mo-d"><b>${dt.getDate()}${fin ? '–' + fin.getDate() : ''}</b><span>${esc(dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''))}</span></div>
        <div class="mo-t"><b>${esc(t.name)}</b><span>${esc([t.type === 'animation' ? 'Animation' : [t.category, t.gender].filter(Boolean).join(' '), t.startTime ? t.startTime.replace(':', 'h') : '', nb].filter(Boolean).join(' · '))}</span></div>
        <em>${t.etat === 'En cours' ? '<b class="live-dot"></b>' : ''}${esc(t.etat)}</em></div>`;
    }).join('')}</div>`, () => ({}));
  }

  /* =====================================================================
     POULES / QUALIFICATIONS
     ===================================================================== */
  function renderPoules() {
    const el = $('#poulesGrid');
    if (S.poules.length) {
      const n = S.poules.length;
      const k = S.draw.formula === 'poules_tf' ? (+S.tournament.pouleQualif || 2) : 0;
      const tl = E.timeline(S, R);
      const data = S.poules.map(P => ({ P, st: E.pouleStandings(S, R, P.id), ms: S.matches.filter(m => m.phase === 'P' && m.poule === P.id) }));
      const sig = 'p:' + S.draw.id + ':' + data.map(d => d.st.rows.map(x => x.pair).join(',')).join('|');
      const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4;
      el.style.setProperty('--pcols', cols);
      // taille du texte selon la place : moins de poules, plus gros
      const rowsPerCol = Math.ceil(n / cols) * (Math.max(...S.poules.map(P => P.size || P.pairs.length)) + 3);
      el.style.setProperty('--pfs', Math.round(Math.max(20, Math.min(40, 700 / rowsPerCol))) + 'px');
      keyed(el, sig, () => data.map(({ P, st }) => `<div class="pcard">
          <div class="pc-h"><span class="band lime">${E.pouleLabel(P)}</span><em data-k="pd${P.id}"></em></div>
          <div class="pc-rows"><div class="pc-r hd"><span></span><span></span><span>J</span><span>Pts</span><span>Sets</span><span>Jeux</span></div>
          ${st.rows.map((x, i) => `<div class="pc-r ${i < k && !P.conso ? 'q' : ''}"><b>${i + 1}</b><span class="nm">${esc(A.pairName(x.pair, 'initial'))}</span><span data-k="pj${x.pair}"></span><span class="pts" data-k="pp${x.pair}"></span><span data-k="ps${x.pair}"></span><span data-k="pg${x.pair}"></span></div>`).join('')}</div>
          <div class="pc-next" data-h="pn${P.id}"></div></div>`).join(''), () => {
        const v = {};
        data.forEach(({ P, st, ms }) => {
          st.rows.forEach(x => { v['pj' + x.pair] = x.played; v['pp' + x.pair] = x.pts; v['ps' + x.pair] = (x.sw - x.sl > 0 ? '+' : '') + (x.sw - x.sl); v['pg' + x.pair] = (x.gw - x.gl > 0 ? '+' : '') + (x.gw - x.gl); });
          v['pd' + P.id] = st.complete ? 'Terminée' : `${ms.filter(m => R[m.id].state === 'done').length}/${ms.length} matchs`;
          const live = ms.filter(m => R[m.id].state === 'live');
          const next = ms.filter(m => R[m.id].state === 'ready' || R[m.id].state === 'waiting').sort((a, b) => (tl[a.id] ? tl[a.id].start : 9e15) - (tl[b.id] ? tl[b.id].start : 9e15))[0];
          v['pn' + P.id] = live.map(m => `<div class="pl"><b class="live-dot"></b>${esc(short(A.sideName(m, 'A')))} <i>${esc(E.scoreText(R[m.id]))}</i> ${esc(short(A.sideName(m, 'B')))}</div>`).join('') +
            (next && !live.length ? `<div class="pn">Prochain : ${esc(short(A.sideName(next, 'A')))} — ${esc(short(A.sideName(next, 'B')))} ${tl[next.id] ? '· ~' + A.hhmm(tl[next.id].start) : ''}</div>` : '');
        });
        return v;
      });
      return;
    }
    const q = S.matches.filter(m => m.phase === 'Q');
    if (!q.length) { keyed(el, 'none', () => '<div class="empty"><span class="band lime">Poules</span><small>pas de poules ni de qualifications</small></div>', () => ({})); return; }
    const sizes = [...new Set(q.map(m => m.size))].sort((a, b) => b - a);
    el.style.setProperty('--pcols', 1);
    keyed(el, 'q:' + S.draw.id, () => `<div class="qcols">${sizes.map(sz => {
      const ms = q.filter(m => m.size === sz).sort((a, b) => a.idx - b.idx);
      return `<div class="qcol"><h4>${ms[0].qfinal ? 'Tour décisif' : 'Tour ' + ms[0].depth}</h4><div class="qcol-in">${ms.map(m => `<div class="qm" data-c="${m.id}" data-base="qm">
        <div class="bc-row" data-c="${m.id}A" data-base="bc-row"><span class="nm" data-k="${m.id}An"></span><span class="sets" data-h="${m.id}Ah"></span></div>
        <div class="bc-row" data-c="${m.id}B" data-base="bc-row"><span class="nm" data-k="${m.id}Bn"></span><span class="sets" data-h="${m.id}Bh"></span></div></div>`).join('')}</div></div>`;
    }).join('')}<div class="qcol qout"><h4>Qualifiés</h4><div class="qcol-in">${q.filter(m => m.qfinal).sort((a, b) => a.idx - b.idx).map((m, i) => `<div class="qq"><b>Q${i + 1}</b><span data-k="${m.id}w"></span></div>`).join('')}</div></div></div>`, () => {
      const v = {};
      q.forEach(m => {
        const r = R[m.id];
        ['A', 'B'].forEach(s => { v[m.id + s + 'n'] = r.staticBye && r[s] === 'BYE' ? 'Exempt' : short(A.sideName(m, s, 'last')); v[m.id + s + 'h'] = setsHtml(m, s, true); v['c:' + m.id + s] = rowCls(m, s); });
        v['c:' + m.id] = 'st-' + r.state + (r.staticBye ? ' isbye' : '');
        if (m.qfinal) v[m.id + 'w'] = r.winner && r.winner !== 'BYE' ? A.pairName(r.winner, 'initial') : 'À déterminer';
      });
      return v;
    });
  }

  /* =====================================================================
     PROGRAMMATION — colonnes par terrain
     ===================================================================== */
  function renderSchedule() {
    const el = $('#schedGrid');
    if (!S.draw || !S.draw.built) { keyed(el, 'none', () => '<div class="empty"><span class="band lime">Programmation</span><small>à venir</small></div>', () => ({})); return; }
    const tl = E.timeline(S, R), PS = E.pairsStatus(S, R, tl);
    const cols = S.courts.map(c => {
      const q = S.matches.filter(m => m.court === c.id && !R[m.id].staticBye).sort((a, b) => a.order - b.order);
      const done = q.filter(m => R[m.id].state === 'done');
      return { c, last: done[done.length - 1], todo: q.filter(m => R[m.id].state !== 'done').slice(0, 5) };
    });
    const unDernier = cols.some(x => x.last);   // ligne « Dernier » réservée partout : les matchs partent à la même hauteur
    const sig = 'sch:' + cols.map(x => x.c.id + x.c.name + (x.c.logo || '') + '|' + (x.last ? x.last.id : '') + '|' + x.todo.map(m => m.id + R[m.id].state).join(',')).join(';');
    keyed(el, sig, () => cols.map(({ c, last, todo }) => `
      <div class="scol">
        <div class="scol-h"><span>${esc(c.name)}</span>${c.logo ? `<img class="c-logo" src="${esc(c.logo)}" alt="">` : ''}</div>
        ${last ? `<div class="sres"><span>Dernier :</span> <b data-k="${last.id}rw"></b> <i data-k="${last.id}rs"></i></div>` : unDernier ? '<div class="sres">&nbsp;</div>' : ''}
        ${todo.map((m, i) => `
          <div class="smatch ${i === 0 ? 'first' : ''}" data-c="${m.id}" data-base="smatch ${i === 0 ? 'first' : ''}">
            <div class="sm-top"><span class="sm-time" data-h="${m.id}tm"></span><span class="sm-round">${esc(E.matchLabel(m))} · ${R[m.id].fk}</span></div>
            ${['A', 'B'].map(s => `<div class="sm-row" data-c="${m.id}${s}" data-base="sm-row"><span data-k="${m.id}${s}n"></span><span class="sets" data-h="${m.id}${s}h"></span></div>`).join('')}
          </div>`).join('') || '<div class="sfree">Terrain libre</div>'}
      </div>`).join(''), () => {
      const v = {};
      cols.forEach(({ last, todo }) => {
        if (last) { const r = R[last.id]; v[last.id + 'rw'] = A.pairName(r.winner); v[last.id + 'rs'] = E.winnerScoreText(r); }
        todo.forEach(m => {
          const r = R[m.id];
          v[m.id + 'tm'] = r.state === 'live' ? '<b class="live-dot"></b>En cours' : (tl[m.id] ? '~' + A.hhmm(tl[m.id].start) : '');
          ['A', 'B'].forEach(s => {
            v[m.id + s + 'n'] = A.sideName(m, s, 'initial');
            const st = PS[r[s]];
            v[m.id + s + 'h'] = r.state === 'live' ? setsHtml(m, s) : (st && st.state === 'rest' ? `<em class="rst">Repos ${A.dur(st.restLeft)}</em>` : '');
            v['c:' + m.id + s] = rowCls(m, s);
          });
          v['c:' + m.id] = 'st-' + r.state;
        });
      });
      return v;
    });
    el.style.setProperty('--cols', Math.max(1, cols.length));
  }

  /* =====================================================================
     SCORES EN DIRECT
     ===================================================================== */
  function renderLive() {
    const el = $('#liveGrid');
    const items = [];
    S.courts.forEach(c => {
      const q = S.matches.filter(m => m.court === c.id && !R[m.id].staticBye).sort((a, b) => a.order - b.order);
      const m = q.find(x => R[x.id].state === 'live') || q.find(x => R[x.id].state === 'ready');
      if (m) items.push({ c, m });
    });
    const sig = 'live:' + items.map(x => x.c.id + x.m.id + x.c.name + (x.c.logo || '')).join(',');
    keyed(el, sig, () => items.length ? items.map(({ c, m }) => `
      <div class="lpanel" data-c="${m.id}" data-base="lpanel">
        <div class="lp-h">${c.logo ? `<i class="c-plate"><img src="${esc(c.logo)}" alt=""></i>` : ''}<b>${esc(c.name)}</b><span>${esc(E.matchLabel(m))} · ${R[m.id].fk}</span><em data-h="${m.id}st"></em></div>
        ${['A', 'B'].map(s => `<div class="lp-row" data-c="${m.id}${s}" data-base="lp-row"><span class="ball"></span><span class="nm" data-k="${m.id}${s}n"></span><span class="flag" data-k="${m.id}${s}f"></span><span class="sets" data-h="${m.id}${s}h"></span></div>`).join('')}
      </div>`).join('') : '<div class="empty"><span class="band pink">Aucun match</span><small>en cours pour le moment</small></div>', () => {
      const v = {};
      items.forEach(({ m }) => {
        const r = R[m.id];
        const fl = r.score && !r.score.manual && r.state === 'live' ? E.pointFlags(r.fk, m.points, m.firstServer) : {};
        ['A', 'B'].forEach(s => { v[m.id + s + 'n'] = A.sideName(m, s, 'initial'); v[m.id + s + 'h'] = setsHtml(m, s); v[m.id + s + 'f'] = fl[s] || (fl.decisive && r.score.server === s ? 'Point décisif' : ''); v['c:' + m.id + s] = rowCls(m, s); });
        v[m.id + 'st'] = r.state === 'live' ? '<b class="live-dot"></b>En direct' : 'À suivre';
        v['c:' + m.id] = 'st-' + r.state;
      });
      return v;
    });
    el.style.setProperty('--n', Math.max(1, items.length));
    // les cartes remplissent la hauteur ; moins de terrains, plus gros
    el.style.setProperty('--lfs', (items.length <= 2 ? 66 : items.length <= 4 ? 54 : items.length <= 6 ? 44 : 36) + 'px');
    const done = S.matches.filter(m => R[m.id].state === 'done' && m.endedAt).sort((a, b) => b.endedAt - a.endedAt).slice(0, 6);
    keyed($('#lastRes'), 'lr:' + done.map(m => m.id).join(','), () => `<h3><span class="band lime">Résultats</span></h3>` + done.map(m => {
      const r = R[m.id];
      return `<div class="lr"><small>${esc(E.matchLabel(m))}</small><b>${esc(A.pairName(r.winner, 'last'))}</b><span>bat ${esc(A.pairName(r.loser, 'last'))}</span><i>${esc(E.winnerScoreText(r))}</i></div>`;
    }).join(''), () => ({}));
  }

  /* =====================================================================
     CLASSEMENT
     ===================================================================== */
  // pictos du podium : trophée doré pour les vainqueurs, médailles d'argent et de bronze avec leur ruban
  const TROPHEE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M19 9h-7a8 8 0 0 0 9 12M45 9h7a8 8 0 0 1-9 12" fill="none" stroke="#E0A81E" stroke-width="4" stroke-linecap="round"/>'
    + '<path d="M18 5h28v15a14 14 0 0 1-28 0z" fill="#F2C230"/><path d="M24 9h4v12a6 6 0 0 1-4-5z" fill="#FFE590"/>'
    + '<path d="M28 33h8v9h-8z" fill="#E0A81E"/><path d="M21 42h22v6H21z" fill="#F2C230"/><path d="M17 48h30v9H17z" fill="#8A5A12"/><path d="M24 51h16v3H24z" fill="#F2C230"/></svg>';
  const medaille = r => {
    const [fond, clair, ombre, ruban] = r === 2 ? ['#C7CDD4', '#EEF1F4', '#8D959E', '#3D6FD8'] : ['#C8834A', '#EBB585', '#8A5229', '#D23B3B'];
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M17 3h11l8 21H25z" fill="${ruban}"/><path d="M47 3H36l-8 21h11z" fill="${ruban}" opacity=".8"/>`
      + `<circle cx="32" cy="41" r="19" fill="${ombre}"/><circle cx="32" cy="40" r="18" fill="${fond}"/><circle cx="32" cy="40" r="12.5" fill="none" stroke="${clair}" stroke-width="2.5"/>`
      + `<text x="32" y="47.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="800" fill="${ombre}">${r}</text></svg>`;
  };
  function renderStandings() {
    const el = $('#standGrid');
    // classement en temps réel : blocs de places qui se scindent au fil des tours, avec les points FFT
    const LS = E.liveStandings(S, R);
    const pts = g => (g.ptsHi == null ? '' : g.exact || g.ptsHi === g.ptsLo ? `${g.ptsHi} pts` : `${g.ptsLo} à ${g.ptsHi} pts`);
    const bloc = g => `
      <div class="rkb ${g.exact ? 'exact' : ''} ${g.exact && g.lo <= 3 ? 'p' + g.lo : ''}">
        <div class="rkb-h"><b>${g.exact ? g.lo + (g.lo === 1 ? 'er' : 'e') : `Places ${g.lo}–${g.hi}`}</b><span>${pts(g)}</span></div>
        <div class="rkb-p">${g.pairs.map(p => `<div>${esc(A.pairName(p, 'initial'))}</div>`).join('')}</div></div>`;
    // podium (Baptiste, 14/12) : dès que la 1re et la 2e place sont connues, les trois premières places montent sur un
    // podium (trophée, médailles d'argent et de bronze) ; le reste du classement est listé sur la place qui reste
    const g1 = LS.groups.find(g => g.exact && g.lo === 1), g2 = LS.groups.find(g => g.exact && g.lo === 2), g3 = LS.groups.find(g => g.lo === 3);
    const podium = !!(g1 && g2), reste = podium ? LS.groups.filter(g => g.lo > 3) : LS.groups;
    const fini = LS.groups.length > 0 && LS.groups.every(g => g.exact);
    if (view === 'standings') A.setText($('#viewTitle'), fini ? 'Classement final' : TITLES.standings);
    const marche = (g, rang) => {
      const pic = rang === 1 ? TROPHEE : medaille(rang);
      const noms = g ? g.pairs.map(p => `<div class="pod-paire">${A.pairName(p, 'initial').split(' / ').map(n => `<span>${esc(n)}</span>`).join('')}</div>`).join('') : '';
      return `<div class="pod-col r${rang}"><div class="pod-pic">${pic}</div><div class="pod-noms">${noms}</div>
        <div class="pod-marche"><b>${rang}</b>${g && pts(g) ? `<small>${pts(g)}</small>` : ''}</div></div>`;
    };
    el.classList.toggle('avec-podium', podium);
    el.style.setProperty('--fs', LS.N > 24 ? '22px' : LS.N > 16 ? '26px' : LS.N > 8 ? '30px' : '36px');
    keyed(el, 'st:' + podium + JSON.stringify(LS.groups.map(g => [g.lo, g.hi, g.pairs])), () => !LS.groups.length
      ? '<div class="empty"><span class="band lime">Classement</span><small>après le tirage au sort</small></div>'
      : podium ? `<div class="pod">${marche(g2, 2)}${marche(g1, 1)}${marche(g3, 3)}</div><div class="pod-reste" id="standRest">${reste.map(bloc).join('')}</div>`
      : reste.map(bloc).join(''), () => ({}));
    // autant de colonnes que de blocs (4 au plus ; 2 à côté du podium), puis le texte le plus grand qui tienne dans l'écran
    if (!reste.length) return;
    const zone = podium ? $('#standRest') : el;
    el.style.setProperty('--scols', Math.min(podium ? 2 : 4, reste.length));
    const over = () => zone.scrollWidth > zone.clientWidth + 4;
    let f = parseInt(el.style.getPropertyValue('--fs'), 10) || 26;
    for (let i = 0; i < 10 && over() && f > 16; i++) el.style.setProperty('--fs', (f -= 2) + 'px');
    const max = podium ? 30 : 44;   // à côté du podium, la liste reste plus petite que les noms des vainqueurs
    if (f > max) el.style.setProperty('--fs', (f = max) + 'px');
    for (let i = 0; i < 12 && f < max && !over(); i++) { el.style.setProperty('--fs', (f + 2) + 'px'); if (over()) { el.style.setProperty('--fs', f + 'px'); break; } f += 2; }
  }

  /* =====================================================================
     FICHE TOURNOI — tuiles avec pictogrammes + sponsor principal
     ===================================================================== */
  const ICO = {
    date: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    lieu: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    ja: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/><path d="M16 4l3-2"/>',
    formule: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>',
    format: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 12h18M12 3v18"/>',
    balles: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8"/>',
    dotation: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7"/><path d="M12 7H8a2.5 2.5 0 0 1 0-5c2.5 0 4 5 4 5zM12 7h4a2.5 2.5 0 0 0 0-5c-2.5 0-4 5-4 5z"/>',
    heure: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    terrains: '<rect x="4" y="3" width="16" height="18"/><path d="M4 12h16M12 3v18"/>',
    infos: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    points: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
  };
  const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
  /* =====================================================================
     STATS DU CLUB — statistiques générales du compte (tous ses tournois), pas seulement ce tournoi
     ===================================================================== */
  let stats = null, statsAt = 0;
  function loadStats() {
    if (Date.now() - statsAt < 60000 && stats) return renderStats();
    statsAt = Date.now();
    A.api(A.base + '/stats').then(d => { if (!d.error) { stats = d; renderStats(); } }).catch(() => {});
  }
  setInterval(() => { if (view === 'stats') loadStats(); }, 61000);
  function renderStats() {
    const el = $('#statsBox'), d = stats;
    if (!d) return;
    if (!d.players) { keyed(el, 'st:none', () => '<div class="empty"><span class="band lime">Stats du club</span><small>après les premiers tournois</small></div>', () => ({})); return; }
    const col = (title, k, unit, rows, icoKey) => `<div class="sx-col"><h3><i>${ico(icoKey)}</i><span class="band ${k === 'points' ? 'pink' : 'lime'}">${title}</span></h3>
      ${rows.length ? rows.map((p, i) => `<div class="sx-r ${i < 3 ? 'p' + (i + 1) : ''}"><b class="sx-rk">${i + 1}</b><div class="sx-who"><b>${esc(p.last)}</b> ${esc(p.first)}<small>${esc(p.club || '')}</small></div><div class="sx-v"><b>${p[k]}</b><small>${unit}</small></div></div>`).join('')
        : '<div class="sx-empty">À venir</div>'}</div>`;
    keyed(el, 'st:' + JSON.stringify(d), () => `
      <div class="sx-kpi">${[[d.tournaments, 'tournois'], [d.players, 'joueurs'], [d.matches, 'matchs disputés']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
      <div class="sx-cols">
        ${col('Tournois joués', 'tournaments', 'tournois', d.byTournaments.slice(0, 8), 'formule')}
        ${col('Points gagnés', 'points', 'points', d.byPoints.filter(p => p.points > 0).slice(0, 8), 'points')}
        ${col('Matchs joués', 'matches', 'matchs', d.byMatches.filter(p => p.matches > 0).slice(0, 8), 'balles')}
      </div>`, () => ({}));
  }

  function renderInfo() {
    const t = S.tournament, el = $('#infoBox');
    const fmt = k => (k ? `${k} — ${E.FORMATS[k].name}` : '');
    const sel = E.selection(S);
    const d = t.dateStart ? new Date(t.dateStart).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    const d2 = t.dateEnd && t.dateEnd !== t.dateStart ? new Date(t.dateEnd).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
    const f = t.formula || 'tf';
    const formats = [f.startsWith('poules') ? 'Poules : ' + fmt(t.formatPoule || t.formatMain) : '', f === 'qualif_tf' ? 'Qualifs : ' + fmt(t.formatQualif || t.formatMain) : '',
      f !== 'poules' ? 'Tableau : ' + fmt(t.formatMain) : '', f !== 'poules' ? 'Finale : ' + fmt(t.formatFinal || t.formatSemi || t.formatMain) : ''].filter(Boolean);
    const tiles = [['date', 'Date', d + (d2 ? ' → ' + d2 : '')], ['heure', 'Horaires', t.startTime ? t.startTime.replace(':', 'h') + (t.endTime ? ' → ' + t.endTime.replace(':', 'h') : '') : ''],
      ['lieu', 'Club', [t.club, t.address].filter(Boolean).join(' · ')], ['ja', 'Juge-arbitre', [t.ja, t.jaNumber].filter(Boolean).join(' · ')],
      ['formule', 'Formule', `${E.FORMULAS[f]}`], ['format', 'Formats', formats.join('\n')],
      ['terrains', 'Terrains', S.courts.length ? `${S.courts.length} terrain${S.courts.length > 1 ? 's' : ''}` : ''], ['balles', 'Balles', t.balls],
      ['dotation', 'Dotation', t.prize], ['infos', 'Infos', t.notes]].filter(r => r[2]);
    const lg = t.logoLight || t.logo, sp = t.sponsorLogo, spn = t.sponsorName;
    const kpi = [[sel.main.length, 'paires'], [S.courts.length, 'terrains'], [S.matches.filter(m => !R[m.id].staticBye).length, 'matchs']].filter(x => x[0]);
    keyed(el, 'info2:' + JSON.stringify(tiles) + t.name + t.category + t.gender + (lg || '').length + (sp || '').length + spn + JSON.stringify(kpi), () => `
      <div class="info-l">
        ${lg ? `<img class="info-logo" src="${lg}" alt="">` : ''}
        <h1>${esc(t.name)}</h1>
        <div class="cat"><span class="band lime">${esc(t.category)}</span> <span class="band pink">${esc(t.gender)}</span></div>
        ${kpi.length ? `<div class="info-kpi">${kpi.map(k => `<div><b>${k[0]}</b><span>${k[1]}</span></div>`).join('')}</div>` : ''}
        ${sp || spn ? `<div class="info-sp"><span class="sp-tag">Partenaire officiel</span>
          <div class="sp-plate">${sp ? `<img src="${sp}" alt="">` : `<b>${esc(spn)}</b>`}</div>${sp && spn ? `<div class="sp-name">${esc(spn)}</div>` : ''}</div>` : ''}
      </div>
      <div class="info-r ${tiles.length > 8 ? 'dense' : ''}">${tiles.map(r => `<div class="it it-${r[0]}"><i>${ico(r[0])}</i><div><span>${esc(r[1])}</span><b>${esc(r[2]).replace(/\n/g, '<br>')}</b></div></div>`).join('')}</div>`, () => ({}));
  }

  /* =====================================================================
     TIRAGE AU SORT — cartes cliquables
     ===================================================================== */
  function renderDraw() {
    const el = $('#drawBox');
    const D = S.draw;
    if (!D) { keyed(el, 'nodraw', () => `<div class="empty"><span class="band pink">Tirage au sort</span><small>à venir · ${E.selection(S).main.length} paires inscrites</small></div>`, () => ({})); return; }
    const ps = A.potState();
    // dernière carte d'un chapeau : son chapeau reste affiché le temps de la révélation
    const cur = (ps && ps.linger ? ps : null) || E.currentPot(D);
    if (!cur) {
      keyed(el, 'drawdone:' + D.id + JSON.stringify(D.sessions.map(s => s.fill)), () => `<div class="dd-done"><h2><span class="band lime">Tirage terminé</span></h2><div class="dd-res">${D.sessions.map(s => resultHtml(s, D)).join('')}</div></div>`, () => ({}));
      return;
    }
    const { session, pot } = cur;
    if (!$('#potTv') || sigs.drawBox !== 'live:' + D.id) {
      sigs.drawBox = 'live:' + D.id;
      el.innerHTML = `<div class="dl-main"><div class="dl-head"><span class="tag" id="dSess"></span><h2 id="dPot"></h2><div class="dl-hint" id="dHint"></div></div>
        <div id="potTv" class="pot-tv"></div><div class="dbuffer" id="dBufTv"></div></div><aside class="dl-side" id="dSide"></aside>`;
    }
    $('#dSess').textContent = session.label + (D.sessions.length > 1 ? ` · étape ${D.sessions.indexOf(session) + 1}/${D.sessions.length}` : '');
    const potHtml = `<span class="band lime">${esc(pot.label)}</span>`;
    if ($('#dPot').dataset.h !== potHtml) { $('#dPot').innerHTML = potHtml; $('#dPot').dataset.h = potHtml; $('#dPot').classList.remove('slide'); void $('#dPot').offsetWidth; $('#dPot').classList.add('slide'); }
    const left = pot.cards.length - pot.next;
    $('#dHint').textContent = `${pot.hint ? pot.hint + ' — ' : ''}${left} carte${left > 1 ? 's' : ''} face cachée`;
    A.renderPot($('#potTv'), { width: 1180, height: 600, maxW: 250, gap: 26, onFlip: n => tirer(n), onRefresh: () => S && update() });
    const side = resultHtml(session, D);
    const sd = $('#dSide'); if (sd.dataset.h !== side) { sd.innerHTML = side; sd.dataset.h = side; }
  }

  function resultHtml(s, D) {
    const lastPos = D.last && D.last.session === s.key ? String(D.last.pos) : null;
    if (s.kind === 'poules') {
      return `<div class="rs"><h4>${esc(s.label)}</h4><div class="rs-poules">${s.letters.map((L, i) => `<div><h5>Poule ${L}</h5>${Array.from({ length: s.sizes[i] }, (_, r) => {
        const tk = s.fill[`${L}:${r}`];
        return `<p class="${tk ? '' : 'empty'} ${lastPos === `${L}:${r}` ? 'new' : ''}">${tk ? esc(A.pairName(tk, 'last')) : '—'}</p>`; }).join('')}</div>`).join('')}</div></div>`;
    }
    // premier tour du tableau, sous forme de matchs : on voit qui jouera contre qui
    const slots = E.sessionSlots(s);
    const nM = slots.length / 2, cols = nM > 16 ? 2 : 1;
    const line = i => {
      const tk = slots[i], ts = tk && A.seedOf(tk);
      return `<div class="fr-l ${tk === 'BYE' ? 'bye' : ''} ${tk ? 'shown' : ''} ${lastPos === String(i) ? 'new' : ''}"><b>${i + 1}</b>${ts ? `<i>${ts}</i>` : ''}<span>${tk ? esc(A.pairName(tk, 'last')) : ''}</span></div>`;
    };
    return `<div class="rs"><h4>${esc(s.label)} · 1er tour</h4><div class="fr" style="--rows:${Math.ceil(nM / cols)};--cols:${cols}">${Array.from({ length: nM }, (_, k) =>
      `<div class="fr-m">${line(2 * k)}${line(2 * k + 1)}</div>`).join('')}</div></div>`;
  }
})();
