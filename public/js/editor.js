/* /Pista — Éditeur du juge-arbitre (charte /RAM) */
(function () {
  'use strict';
  const E = Engine, A = App, esc = A.esc;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const TABS = ['tournoi', 'inscriptions', 'convocations', 'tirage', 'tableaux', 'programmation', 'direct', 'stats', 'diffusion'];
  let S = null, R = {}, tab = 'tournoi', modal = null, templates = null, dragging = false;
  const send = (t, p) => A.send(t, p).catch(() => {});
  /* Plus de fenêtre « Êtes-vous sûr ? » (lot V4, 15/12/2026, comme /Buvette et /Dojo) : l'action est faite tout de suite,
     puis un bandeau « Annuler » de 5 s (public/js/annuler.js) défait exactement celle-ci ; si une autre action est passée
     entre-temps, le serveur refuse et le dit (bouton « Annuler la dernière action » toujours là). */
  const defaire = rev => A.undo(rev).then(r => (r && r.ok ? true : r ? r.json().then(x => { throw new Error(x.error || 'Impossible d’annuler'); }) : false));
  const annulable = (msg, t, p) => A.send(t, p).then(d => {
    // actions rapides (score, forfait…) : pas de numéro d'état en retour, on défait la dernière action
    if (d && !d.queued && window.ramAnnuler) ramAnnuler.apres(msg, () => defaire(d.rev)); else A.toast(msg, 'ok');
    return d;
  }).catch(() => {});

  /* ---------------- toasts ---------------- */
  A.toast = (msg, kind) => {
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = msg;
    $('#toasts').appendChild(d);
    setTimeout(() => d.classList.add('out'), 2600);
    setTimeout(() => d.remove(), 3100);
  };

  /* ---------------- navigation ---------------- */
  function setTab(t) {
    if (!TABS.includes(t)) t = 'tournoi';
    tab = t;
    $$('#nav button[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    psSecSync(t);
    // téléphone : une section rangée dans « Plus » allume le bouton « Plus »
    const plusOn = !!$('#nav button.m-plus[data-tab="' + t + '"]');
    $$('#nav [data-plus]').forEach(b => b.classList.toggle('on', plusOn));
    $$('#moreSheet [data-goto]').forEach(b => b.classList.toggle('on', b.dataset.goto === t));
    $$('.tab').forEach(s => s.classList.toggle('on', s.id === 'tab-' + t));
    try { localStorage.setItem('padelja-tab', t); } catch (e) {}
    render();
  }
  $$('#nav button[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));

  /* téléphone : sélecteur « Section ▾ » sous la barre du haut ; il ouvre la liste
     des sections dans une fenêtre du bas (r-sheet). */
  const secLabel = b => esc(b.querySelector('.lg') ? b.querySelector('.lg').textContent : b.dataset.tab);
  const secIcon = b => (b.querySelector('svg') || {}).outerHTML || '';
  (function sectionPicker() {
    const appbar = $('#appbar');
    if (!appbar) return;
    // téléphone (maquette « Mobile · Pista · Tournoi ») : retour à Mes tournois, nom du tournoi et sa fiche courte
    const ttl = $('.ab-title', appbar);
    if (ttl) {
      ttl.insertAdjacentHTML('beforebegin', '<a class="ab-btn ab-back" href="/app" aria-label="Retour à Mes tournois"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>');
      ttl.insertAdjacentHTML('beforeend', '<small class="ab-info" id="abInfo"></small>');
    }
    // sélecteur « Étape N sur 9 », barre de progression des 9 étapes, liens précédente / suivante
    const bar = document.createElement('div'); bar.className = 'ps-secbar';
    bar.innerHTML = '<span class="r-selectw"><button type="button" class="r-select" id="psSec" aria-haspopup="dialog"></button></span>'
      + '<div class="ps-prog" id="psProg" aria-hidden="true">' + TABS.map(t => `<i data-prog="${t}"></i>`).join('') + '</div>'
;
    const pied = document.createElement('nav'); pied.className = 'ps-secnav'; pied.setAttribute('aria-label', 'Étapes voisines');
    pied.innerHTML = '<button type="button" class="ps-secgo" id="psSecPrev" data-sec-go="-1"></button><button type="button" class="ps-secgo" id="psSecNext" data-sec-go="1"></button>';
    appbar.after(bar); bar.after(pied);
    const ICH = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const wrap = document.createElement('div'); wrap.className = 'ps-secwrap'; wrap.id = 'psSecs'; wrap.hidden = true;
    wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'Sections du tournoi');
    wrap.innerHTML = '<div class="r-sheet"><i class="grab" aria-hidden="true"></i><div class="ps-sech"><span><small id="psSecsName"></small><b>Sections du tournoi</b></span><button type="button" class="r-ib" data-sec-close aria-label="Fermer">' + ICH('<path d="M6 9l6 6 6-6"/>') + '</button></div><div class="r-list">' + $$('#nav button[data-tab]').map((b, i) =>
      `<button type="button" class="r-row" data-sec-tab="${b.dataset.tab}"><span class="r-row__ic">${secIcon(b)}</span><span class="r-row__txt"><b>${String(i + 1).padStart(2, '0')} · ${secLabel(b)}</b><small data-sec-sub></small></span><span class="ps-sec-st" data-sec-st></span></button>`).join('') + '</div></div>';
    document.body.appendChild(wrap);
    const close = () => { if (wrap.hidden) return; wrap.hidden = true; $('#psSec').focus({ preventScroll: true }); };
    $('#psSec').onclick = () => { wrap.hidden = false; const c = $('[data-sec-close]', wrap); if (c) c.focus({ preventScroll: true }); };
    $$('[data-sec-go]', pied).forEach(b => b.onclick = () => { const i = TABS.indexOf(tab) + +b.dataset.secGo; if (i >= 0 && i < TABS.length) { setTab(TABS[i]); scrollTo({ top: 0 }); } });
    wrap.addEventListener('click', e => {
      if (e.target === wrap || e.target.closest('[data-sec-close]')) return close();
      const r = e.target.closest('[data-sec-tab]'); if (!r) return;
      close(); setTab(r.dataset.secTab); scrollTo({ top: 0 });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wrap.hidden) close(); });
  })();
  /* ---------- pictos au trait des boutons-icônes et des menus « … » ---------- */
  const psIc = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PSI = {
    swap: psIc('<path d="M7 4v14M3 8l4-4 4 4M17 20V6M13 16l4 4 4-4"/>'),
    play: psIc('<path d="M7 4l13 8-13 8z"/>'), edit: psIc('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'),
    more: psIc('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'),
    up: psIc('<path d="M6 15l6-6 6 6"/>'), down: psIc('<path d="M6 9l6 6 6-6"/>'), x: psIc('<path d="M6 6l12 12M18 6L6 18"/>'),
    flag: psIc('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'), del: psIc('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    undo: psIc('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), paste: psIc('<rect x="6" y="4" width="12" height="17"/><path d="M9 4V2h6v2M9 10h6M9 14h6"/>'),
    left: psIc('<path d="M15 6l-6 6 6 6"/>'), right: psIc('<path d="M9 6l6 6-6 6"/>')
  };
  /* menu « … » : liste d'actions (r-menu) sous le bouton ; Échap ou un clic ailleurs le ferme.
     items : [libellé, picto, action, danger] ; les entrées fausses sont ignorées */
  let psMenuEl = null;
  function psMenuClose() { if (psMenuEl) { psMenuEl.remove(); psMenuEl = null; } }
  function psMenu(btn, items) {
    const was = psMenuEl && psMenuEl._for === btn; psMenuClose(); if (was) return;
    const m = document.createElement('div'); m.className = 'r-menu ps-pop'; m.setAttribute('role', 'menu'); m._for = btn; m._t = Date.now();
    const list = items.filter(Boolean);
    m.innerHTML = list.map(([l, ic, , d], i) => `<button type="button" role="menuitem" data-i="${i}"${d ? ' class="danger"' : ''}>${ic || ''}<span>${esc(l)}</span></button>`).join('');
    document.body.appendChild(m); psMenuEl = m;
    const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(r.bottom + h + 8 > innerHeight && r.top - h - 4 > 0 ? r.top - h - 4 : r.bottom + 4, innerHeight - h - 8)) + 'px';
    m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const f = list[+b.dataset.i][2]; psMenuClose(); f(); };
    m.querySelector('button').focus();
  }
  document.addEventListener('click', e => { if (psMenuEl && !psMenuEl.contains(e.target) && !(psMenuEl._for && psMenuEl._for.contains(e.target))) psMenuClose(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && psMenuEl) { const b = psMenuEl._for; psMenuClose(); if (b) b.focus(); } });
  // le défilement ferme le menu, sauf celui que le clic d'ouverture vient de provoquer
  addEventListener('scroll', () => { if (psMenuEl && Date.now() - psMenuEl._t > 400) psMenuClose(); }, { passive: true });
  /* carte de terrain du Direct (maquette, point 5) : une ligne par paire, une case par set, le set gagné en citron */
  function psCourtCard(c, m, PS) {
    const r = R[m.id], sc = r.score;
    const tag = { live: '<span class="tag ps-st-live">En direct</span>', done: '<span class="tag ps-st-done">Terminé</span>', ready: '<span class="tag">Prêt</span>' }[r.state] || '<span class="tag">En attente</span>';
    const sets = sc ? sc.sets : [];
    const cur = r.state === 'live' && sc && !sc.manual && !sc.winner && sc.mode === 'game';
    const line = side => {
      const boxes = sets.map(s => `<i class="${s.w === side ? 'w' : ''}">${s.stb ? s.stb[side] : s[side]}</i>`).join('') + (cur ? `<i class="cur">${sc.games[side]}</i>` : '');
      const strong = r.winner ? r.winner === r[side] : sc && sc.server === side && r.state === 'live';
      return `<div class="ps-cl${strong ? ' on' : ''}"><span>${esc(A.sideName(m, side))}</span>${r.state === 'ready' || r.state === 'waiting' ? A.restBadge(PS[r[side]]) : ''}<span class="ps-sets">${boxes}</span></div>`;
    };
    return `<div class="lcard ps-court st-${r.state}" data-o="${m.id}" role="button" tabindex="0" aria-label="${esc(c.name)} : saisir le score">
      <div class="ps-ch"><b>${esc(c.name)}</b><small>${esc(E.matchLabel(m))}</small>${tag}</div>${line('A')}${line('B')}
      ${r.state === 'ready' ? `<div class="btns"><button class="accent sm" data-st="${m.id}">${PSI.play}Lancer</button></div>` : ''}</div>`;
  }
  /* DA sport toujours active (13/12/2026) : plus de branche pour l'ancien style */
  /* bandeau « Étape 1 / Étape 2 » du tirage en deux temps (maquette du 10/12) */
  const psSteps = n => '<div class="ps-steps">' + [['Valider l’effectif', 'Horaires tirés au sort'], ['Placer les paires', 'Dans le tableau']].map(([t, d], i) =>
    `<div class="ps-step${i + 1 === n ? ' on' : ''}"><i>${i + 1}</i><div><small>Étape ${i + 1}</small><b>${t}</b><span class="muted small">${d}</span></div></div>`).join('') + '</div>';
  /* aperçu fantôme (maquette du 10/12) : la forme de ce qui viendra après le tirage, en traits fins */
  const psFantome = k => {
    const c = n => '<span class="ps-fcase"></span>'.repeat(n);
    if (k === 'tableau') return '<div class="ps-fantome" aria-hidden="true"><small>Aperçu</small><div class="ps-fcols">' + [['1/8', 8], ['1/4', 4], ['1/2', 2], ['Finale', 1]].map(([t, n]) => `<div class="ps-fcol"><small>${t}</small>${c(n)}</div>`).join('') + '</div></div>';
    if (k === 'prog') return '<div class="ps-fantome" aria-hidden="true"><small>Aperçu</small><div class="ps-fgrid" style="grid-template-columns:70px repeat(' + Math.max(1, Math.min(4, S.courts.length)) + ',minmax(0,1fr))">' + ['9h00', '10h00', '11h00'].map(h => '<b>' + h + '</b>' + c(Math.max(1, Math.min(4, S.courts.length))).replace(/ps-fcase/g, 'ps-fcase ps-fh')).join('') + '</div></div>';
    if (k === 'stats') return '<div class="ps-fantome" aria-hidden="true"><small>Aperçu</small><div class="ps-fkpis">' + ['Matchs joués', 'Durée moyenne', 'Jeux joués', 'Tie-breaks'].map(t => `<span><b>–</b>${t}</span>`).join('') + '</div><div class="ps-fbars">' + [40, 65, 50, 80, 35, 55].map(h => `<span><i style="height:${h}%"></i></span>`).join('') + '</div></div>';
    return '';
  };
  /* état vide standard (revue design, 26/11) : pictogramme, titre, une phrase, un bouton qui mène à l'étape utile */
  const psVide = (titre, texte, bouton, vers) => { const ko = window.koBloc ? koBloc(titre, texte) : '';   // Kō, la mascotte, remplace le picto quand l'état vide a sa scène
    return `<div class="etat-vide r-empty"><span class="r-empty__ko">${ko}</span>${ko ? '' : '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>'}<b>${titre}</b><span>${texte}</span>${bouton ? `<button type="button" class="ghost" data-aller="${vers}">${bouton}</button>` : ''}</div>`; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-aller]'); if (!b) return; const n = document.querySelector('#nav button[data-tab="' + b.dataset.aller + '"]'); if (n) n.click(); });
  /* ---------- en-tête, intercalaires et colonnes de droite (maquette « Refonte /Pista ») ---------- */
  const secName = t => { const b = $('#nav button[data-tab="' + t + '"] .lg'); return b ? b.textContent : t; };
  // une seule action citron par en-tête : sur Inscriptions, « Ajouter » est déjà dans la Saisie rapide et Écran TV garde le citron
  const PS_ACT = { tournoi: 'Enregistrer', programmation: 'Programmation automatique', direct: 'Saisir un score', diffusion: 'Ouvrir l’écran TV' };
  function psTitles(t) {
    $('#hTag').innerHTML = '<a href="/app">Mes tournois</a> <span aria-hidden="true">›</span> ' + esc(t.name || 'Tournoi');
    $('#hName').textContent = secName(tab);
    // barre du haut du téléphone : « Tournoi en cours », le nom du tournoi, puis catégorie · date · paires
    $('#abTitle').textContent = t.name || 'Tournoi';
    $('#abSub').textContent = t.closed ? 'Tournoi clôturé' : 'Tournoi en cours';
    const abI = $('#abInfo');
    if (abI && S) { const nP = S.pairs.filter(p => !p.withdrawn).length; abI.textContent = [t.category, t.gender, t.dateStart && new Date(t.dateStart).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), nP + ' paire' + (nP > 1 ? 's' : '')].filter(Boolean).join(' · '); }
    const act = $('#psAct');
    // Tirage : « Lancer le tirage » reste dans la carte, sous ses réglages (pas de doublon dans l'en-tête)
    const lab = PS_ACT[tab];
    if (act) { act.hidden = !lab; act.lastChild.textContent = lab || ''; }
    document.body.dataset.psTab = tab;
  }
  (function psInit() {
    // en-tête : Annuler, PDF, action de l'écran, Écran TV ; Overlay et l'aide passent dans « … »
    $('#btnPrint').textContent = 'PDF';
    const act = document.createElement('button');
    act.type = 'button'; act.id = 'psAct'; act.className = 'accent'; act.hidden = true;
    act.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg><span></span>';
    act.onclick = () => {
      if (tab === 'programmation') return $('#schedAuto').click();
      if (tab === 'tirage') { const d = $('#doDraw'); if (d) d.click(); return; }
      if (tab === 'diffusion') return $('#btnTv').click();
      if (tab === 'tournoi') { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return A.toast('Fiche enregistrée', 'ok'); }
      if (tab === 'inscriptions') { const i = $('#addPair input[name="l1"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } return; }
      if (tab === 'direct') {
        const m = S && S.matches.find(x => R[x.id] && R[x.id].state === 'live') || S && S.matches.find(x => R[x.id] && R[x.id].state === 'ready');
        if (m) openMatchModal(m.id); else A.toast('Aucun match en cours');
      }
    };
    $('#btnTv').before(act);
    const more = document.createElement('button');
    more.type = 'button'; more.id = 'psMore'; more.className = 'sq'; more.setAttribute('aria-label', 'Plus d\'actions : overlay, export, aide');
    more.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
    $('#btnHelp').after(more);
    // Programmation : « Vider (non commencés) » passe dans ce menu « … » ; ailleurs, la feuille des actions
    more.onclick = () => tab === 'programmation' ? psMenu(more, [['Vider les matchs non commencés', PSI.x, () => $('#schedClear').click(), true], ['Autres actions', PSI.more, () => $('#abMore').click()]]) : $('#abMore').click();
    // « ‹ » du sous-menu (44 px) : replie la colonne 2 ; « › » dans l'en-tête la rouvre (choix gardé sur l'appareil)
    const fold = document.createElement('button'); fold.type = 'button'; fold.className = 'ps-fold'; fold.setAttribute('aria-label', 'Replier le menu du tournoi'); fold.innerHTML = PSI.left;
    $('.side-t').appendChild(fold);
    // un seul bouton, qui ne bouge pas : replié, la colonne devient une bande de pictos (lot V4, 15/12/2026, règle 27)
    const setFold = on => {
      document.body.classList.toggle('ps-folded', on);
      fold.setAttribute('aria-expanded', on ? 'false' : 'true');
      fold.setAttribute('aria-label', on ? 'Afficher le menu du tournoi' : 'Replier le menu du tournoi');
      document.querySelectorAll('.side .r-sub__it').forEach(b => { if (on) b.title = b.textContent.trim(); else b.removeAttribute('title'); });
      try { localStorage.setItem('pista-sous-menu', on ? 'replie' : ''); } catch (e) {}
    };
    let replie = false;
    try { replie = localStorage.getItem('pista-sous-menu') === 'replie'; } catch (e) {}
    setFold(replie);
    fold.onclick = () => setFold(!document.body.classList.contains('ps-folded'));
    // « Coller une liste depuis Excel / MOJA » : bouton-icône à côté de « Ajouter la paire », il ouvre la zone de collage
    const add = $('#addPair > button.accent'), paste = $('#tab-inscriptions details.paste');
    if (add && paste) {
      add.innerHTML = psIc('<path d="M12 5v14M5 12h14"/>') + 'Ajouter la paire';
      const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'ps-ib ps-pastebtn'; pb.setAttribute('aria-label', 'Coller une liste depuis Excel ou MOJA'); pb.title = 'Coller une liste depuis Excel / MOJA'; pb.innerHTML = PSI.paste;
      const row = document.createElement('div'); row.className = 'ps-addrow'; add.before(row); row.append(add, pb);
      pb.onclick = () => { paste.open = !paste.open; pb.setAttribute('aria-expanded', paste.open); if (paste.open) $('#pasteArea').focus(); };
      paste.classList.add('ps-paste');
    }
    // Inscriptions : intercalaires Retenues / Attente / Forfaits sur la liste
    const list = $('#tblMain').closest('.card');
    list.classList.add('ps-inslist'); list.dataset.psList = 'main';
    $('#addPair').closest('.card').classList.add('ps-insform');
    const it = document.createElement('div'); it.className = 'r-itabs ps-itabs'; it.id = 'psInsTabs'; it.setAttribute('role', 'tablist');
    list.before(it);
    it.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; list.dataset.psList = b.dataset.l; $$('button', it).forEach(x => x.setAttribute('aria-selected', x === b)); });
    // Programmation : intercalaires Terrains et horaires / Ordre des matchs
    const sec = $('#tab-programmation'); sec.dataset.psView = 'sched';
    $('#sched').closest('.card').classList.add('ps-schedcard');
    const pt = document.createElement('div'); pt.className = 'r-itabs ps-itabs'; pt.setAttribute('role', 'tablist');
    pt.innerHTML = '<button type="button" role="tab" data-v="sched" aria-selected="true">Terrains et horaires</button><button type="button" role="tab" data-v="order" aria-selected="false">Ordre des matchs</button>';
    $('#orderCard').before(pt);
    pt.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      sec.dataset.psView = b.dataset.v; $$('button', pt).forEach(x => x.setAttribute('aria-selected', x === b));
      if (b.dataset.v === 'order') { $('#orderBody').hidden = false; $('#orderCard').classList.add('open'); }
    });
    // Écran TV & stream (maquette, écran 3) : vues en tuiles avec picto, Stream (overlay) avec le fond en segmenté, carte Télécommande
    const dif = $('#tab-diffusion'), dg = $('.grid2', dif);
    if (dg) {
      const VIEW_IC = { bracket: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M12 13v4M8 21h8M9 17h6"/>', poules: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
        schedule: '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>', live: '<circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/>',
        standings: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', info: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>', stats: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', draw: '<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M17 4l3 3-3 3M17 14l3 3-3 3"/>',
        classif: '<path d="M4 5h6v4H4zM4 15h6v4H4zM14 10h6v4h-6z"/><path d="M10 7h2v10h-2M12 12h2"/>', month: '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4M7 14h3M14 14h3M7 18h3"/>' };
      $$('#tvViews [data-tv]').forEach(b => { const k = b.querySelector('b'); b.title = 'Touche ' + (k ? k.textContent : ''); if (k) k.replaceWith(document.createRange().createContextualFragment(psIc(VIEW_IC[b.dataset.tv] || ''))); });
      const [tvc, stc] = $$(':scope > .card', dg);
      // le picto est posé ici : pictos.js n'en ajoute pas un second
      [tvc, stc].forEach(c => c && c.setAttribute('data-nopic', ''));
      // « R » (raccourci clavier) passe dans l'infobulle ; interrupteur et écrans en boucle réunis dans une sous-boîte
      const rot = $('#rotate'), rotLab = rot && rot.closest('label');
      if (rotLab) {
        const k = rotLab.querySelector('b'); if (k) { if (k.nextSibling && k.nextSibling.nodeType === 3) k.nextSibling.textContent = k.nextSibling.textContent.replace(/^\u00a0/, ''); k.remove(); }
        rotLab.title = 'Touche R';
        const box = document.createElement('div'); box.className = 'ps-rotbox span2';
        rotLab.before(box); box.appendChild(rotLab); const rp = $('.rot-pick', tvc); if (rp) box.appendChild(rp);
      }
      $('h3', tvc).innerHTML = psIc('<rect x="3" y="5" width="18" height="12"/><path d="M8 21h8M12 17v4"/>') + 'Télévision';
      $('#tvViews').insertAdjacentHTML('beforebegin', '<span class="ps-lbl">Vue affichée</span>');
      $('h3', stc).innerHTML = psIc('<circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>') + 'Stream (overlay)';
      // fond de l'overlay en segmenté : Vert, Transparent, Bleu (le choix passe par la liste d'origine, cachée)
      const obg = $('#overlayBg'), obgLab = obg.closest('label');
      obgLab.hidden = true;
      obgLab.insertAdjacentHTML('afterend', `<div class="ps-obgw span2"><span class="ps-lbl">Fond</span><div class="seg ps-obg" role="tablist" aria-label="Fond de l'overlay">${[['green', 'Vert'], ['transparent', 'Transparent'], ['blue', 'Bleu']].map(([v, l]) => `<button type="button" role="tab" data-obg="${v}">${l}</button>`).join('')}</div></div>`);
      $$('[data-obg]', stc).forEach(b => b.onclick = () => { obg.value = b.dataset.obg; obg.dispatchEvent(new Event('change')); $$('[data-obg]', stc).forEach(x => x.setAttribute('aria-selected', x === b)); });
      const ob2 = $('#btnOverlay2'); if (ob2) { ob2.closest('label').replaceWith(ob2); ob2.classList.add('ps-obtn'); ob2.innerHTML = psIc('<path d="M12 15V3M7 8l5-5 5 5M4 15v6h16v-6"/>') + 'Ouvrir l’overlay'; }
      const t2 = $('#btnTv2'); if (t2) t2.closest('.btns').hidden = true;   // « Ouvrir l'écran TV » est dans l'en-tête
      // colonne de droite : Stream, puis Télécommande (code PIN et liens dans une zone qui s'ouvre)
      const side = document.createElement('div'); side.className = 'ps-dcol';
      stc.before(side); side.appendChild(stc);
      const rc = document.createElement('section'); rc.className = 'card';
      rc.innerHTML = `<h3>${psIc('<rect x="7" y="2" width="10" height="20"/><path d="M11 18h2"/>')}Télécommande</h3><p class="muted small">Changez la vue et saisissez les scores depuis votre téléphone : ouvrez le lien de la télécommande et tapez le code PIN.</p>
        <div class="btns"><button type="button" id="psRcShow" aria-expanded="false">${psIc('<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2"/>')}Afficher le code</button></div>`;
      side.appendChild(rc);
      const urls = $('#urls'); rc.appendChild(urls); urls.hidden = true;
      $('#psRcShow', rc).onclick = () => { urls.hidden = !urls.hidden; $('#psRcShow', rc).setAttribute('aria-expanded', !urls.hidden); };
    }
    // Direct : colonne de droite Repos des joueurs (jauges) et À suivre
    const side = document.createElement('aside'); side.className = 'ps-dside';
    side.innerHTML = '<section class="card"><h3><svg class="pic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>Repos des joueurs</h3><div id="psRest" class="ps-rest"></div></section>'
      + '<section class="card"><h3><svg class="pic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>À suivre</h3><div id="psNext" class="ps-next"></div></section>';
    $('#liveList').closest('.card').after(side);
  })();
  function psInsTabs(sel) {
    const it = $('#psInsTabs'); if (!it) return;
    const cur = $('#tblMain').closest('.card').dataset.psList || 'main';
    it.innerHTML = [['main', 'Retenues', sel.main.length + '/' + S.tournament.maxPairs], ['wait', 'Attente', sel.waiting.length], ['wd', 'Forfaits', sel.withdrawn.length]]
      .map(([k, l, n]) => `<button type="button" role="tab" data-l="${k}" aria-selected="${k === cur}">${l} · ${n}</button>`).join('');
  }
  function psDirect(tl, PS) {
    const rest = $('#psRest'), next = $('#psNext'); if (!rest || !next) return;
    if (!PS) { rest.innerHTML = '<p class="muted">Aucune paire en jeu pour l\'instant.</p>'; next.innerHTML = '<p class="muted">Aucun match programmé.</p>'; return; }
    // une ligne par paire qui a joué ou joue : jauge verte (peut rejouer) ou rose (repos en cours)
    const order = { playing: 0, rest: 1, ready: 2 };
    const l = Object.values(PS).filter(x => x.state in order).sort((a, b) => order[a.state] - order[b.state] || (a.restLeft || 0) - (b.restLeft || 0)).slice(0, 8);
    rest.innerHTML = l.map(x => {
      const tot = x.restUntil && x.lastEnd ? x.restUntil - x.lastEnd : 0;
      // repos : jauge rose qui se vide avec le temps restant ; prête : jauge verte pleine ; en jeu : étiquette, sans jauge
      const pct = x.state === 'rest' ? (tot ? Math.max(4, Math.round(100 * x.restLeft / tot)) : 100) : 100;
      const txt = x.state === 'rest' ? 'prête dans ' + A.dur(x.restLeft) : 'peut rejouer';
      const fin = x.state === 'playing' ? '<span class="tag ps-enjeu">En jeu</span>' : `<small>${txt}</small><span class="r-gauge ${x.state === 'ready' ? 'r-gauge--green' : ''}"><i style="width:${pct}%"></i></span>`;
      return `<div class="ps-rrow ps-r-${x.state}"><b>${esc(A.pairName(x.pair, 'initial'))}</b>${fin}</div>`;
    }).join('') || '<p class="muted">Aucune paire n\'a encore joué.</p>';
    // à suivre : les prochains matchs programmés, par heure
    const nx = S.matches.filter(m => m.court && R[m.id] && (R[m.id].state === 'ready' || R[m.id].state === 'waiting') && tl[m.id]).sort((a, b) => tl[a.id].start - tl[b.id].start).slice(0, 5);
    next.innerHTML = nx.map(m => `<button type="button" class="r-row" data-o="${m.id}"><span class="ps-nh">${A.hhmm(tl[m.id].start)}</span><span class="r-row__txt"><b>${esc(A.sideName(m, 'A'))}</b><span class="ps-contre">contre ${esc(A.sideName(m, 'B'))}</span><small>M${m.num} · ${esc(A.courtName(m.court))}</small></span></button>`).join('') || '<p class="muted">Aucun match programmé.</p>';
    $$('[data-o]', next).forEach(b => b.onclick = () => openMatchModal(b.dataset.o));
  }
  function psSecSync(t) {
    if (S) psTitles(S.tournament);
    const btn = document.getElementById('psSec'), b = $('#nav button[data-tab="' + t + '"]');
    if (!btn || !b) return;
    const all = $$('#nav button[data-tab]'), i = all.indexOf(b) + 1;
    btn.innerHTML = '<span class="ps-sec-ic">' + secIcon(b) + '</span><span class="ps-sec-t"><small>Étape ' + i + ' sur ' + all.length + '</small><b>' + secLabel(b) + '</b></span>';
    btn.setAttribute('aria-label', 'Étape ' + i + ' sur ' + all.length + ' : ' + (b.querySelector('.lg') || b).textContent.trim() + ', changer de section');
    $$('#psSecs [data-sec-tab]').forEach(r => { if (r.dataset.secTab === t) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
    // liens précédente / suivante : nom de l'étape voisine (« Début » et « Fin » aux deux bouts, inactifs)
    const pv = $('#psSecPrev'), nx = $('#psSecNext'), k = TABS.indexOf(t);
    const nomDe = j => secName(TABS[j]);
    const fl = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    if (pv) { pv.disabled = k <= 0; pv.innerHTML = fl('M15 6l-6 6 6 6') + '<span>' + esc(k > 0 ? nomDe(k - 1) : 'Début') + '</span>'; pv.setAttribute('aria-label', k > 0 ? 'Étape précédente : ' + nomDe(k - 1) : 'Première étape'); }
    if (nx) { nx.disabled = k >= TABS.length - 1; nx.innerHTML = '<span>' + esc(k < TABS.length - 1 ? nomDe(k + 1) : 'Fin') + '</span>' + fl('M9 6l6 6-6 6'); nx.setAttribute('aria-label', k < TABS.length - 1 ? 'Étape suivante : ' + nomDe(k + 1) : 'Dernière étape'); }
    $$('#psProg [data-prog]').forEach(x => x.classList.toggle('cur', x.dataset.prog === t));
    // trait continu sous les 9 étapes : il glisse jusqu'à l'étape ouverte (lot V4, règle 8)
    { const pr = $('#psProg'); if (pr) pr.style.setProperty('--prog', ((TABS.indexOf(t) + 1) / TABS.length * 100).toFixed(2) + '%'); }
  }
  /* téléphone : état de chaque étape (coche, sous-titre, point « en direct ») dans le panneau des sections et la barre de progression */
  function psSecEtat(etapes, nM, nD) {
    if (!document.getElementById('psSecs')) return;
    const t = S.tournament, nP = S.pairs.filter(p => !p.withdrawn).length, built = !!(S.draw && S.draw.built);
    const live = S.matches.filter(m => R[m.id] && R[m.id].state === 'live').length, prog = S.matches.filter(m => m.court).length;
    const pl = (n, m) => n + ' ' + m + (n > 1 ? 's' : '');
    const info = {
      tournoi: [!!(t.name && t.dateStart), t.name && t.dateStart ? 'Infos et format réglés' : 'Infos à compléter'],
      inscriptions: [!!etapes.inscriptions, pl(nP, 'paire')],
      convocations: [!!etapes.convocations, etapes.convocations ? 'Convocations préparées' : 'À préparer'],
      tirage: [!!etapes.tirage, built ? 'Tirage fait' : 'À lancer'],
      tableaux: [!!etapes.tableaux, built && nM ? `${nD} / ${pl(nM, 'match')} joué${nD > 1 ? 's' : ''}` : 'Après le tirage'],
      programmation: [!!etapes.programmation, prog ? pl(prog, 'match') + ' programmé' + (prog > 1 ? 's' : '') : 'À programmer'],
      direct: [false, live ? pl(live, 'match') + ' en direct' : 'Aucun match en cours'],
      stats: [false, pl(nD, 'match') + ' joué' + (nD > 1 ? 's' : '')],
      diffusion: [false, 'Écran TV et overlay']
    };
    const coche = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-label="Étape faite"><path d="M5 12l4 4L19 6"/></svg>';
    $('#psSecsName').textContent = t.name || 'Tournoi';
    $$('#psSecs [data-sec-tab]').forEach(r => {
      const k = r.dataset.secTab, [fait, sous] = info[k] || [false, ''];
      $('[data-sec-sub]', r).textContent = sous;
      $('[data-sec-st]', r).innerHTML = r.hasAttribute('aria-current') ? '<span class="r-tag">Ici</span>' : k === 'direct' && live ? '<i class="ps-sec-live" aria-label="Match en cours"></i>' : fait ? coche : '';
    });
    $$('#psProg [data-prog]').forEach(x => x.classList.toggle('fait', !!(info[x.dataset.prog] || [])[0]));
  }

  // état de la connexion : barre latérale + pastille visible partout (téléphone compris) quand on est hors ligne
  const offPill = document.createElement('div'); offPill.className = 'offline-pill'; offPill.hidden = true; document.body.appendChild(offPill);
  const showConn = ok => {
    const n = A.pending(), c = $('#conn');
    c.className = 'conn ' + (ok && !n ? 'on' : 'off');
    c.textContent = ok ? (n ? `Envoi de ${n} action(s)…` : 'Connecté · sauvegarde auto') : (n ? `Hors ligne · ${n} en attente` : 'Hors ligne');
    offPill.hidden = ok && !n;
    offPill.textContent = ok ? `Envoi de ${n} action(s) en attente…` : `Hors ligne${n ? ` · ${n} action${n > 1 ? 's' : ''} en attente` : ''} — tout est gardé sur cet appareil`;
  };
  // pendant un glisser-déposer, l'écran ne se redessine pas (sinon le match tenu disparaît) : il se met à jour au lâcher
  let aRedessiner = false;
  function finDrag() { dragging = false; if (aRedessiner) { aRedessiner = false; render(); } }
  A.connect(() => { S = A.state; R = A.R; if (dragging) { aRedessiner = true; return; } render(); }, showConn);
  document.addEventListener('padelja-queue', () => showConn(A.connected));
  // rafraîchit les chronos de repos
  setInterval(() => { if (S && !dragging && !modal && (tab === 'direct' || tab === 'programmation' || tab === 'stats')) render(); }, 15000);

  function render() {
    if (!S) return;
    const t = S.tournament;
    $('#hName').textContent = t.name || 'Tournoi';
    $('#hTag').textContent = `${t.category} · ${t.gender}`;
    $('#abTitle').textContent = t.name || 'Tournoi';
    $('#abSub').textContent = `${t.category} ${t.gender}${t.closed ? ' · clôturé' : ''}`;
    // seuls les vrais matchs comptent : un exempt (tableau de 16 pour 12 paires…) n'est pas un match à jouer
    const vrais = S.matches.filter(m => { const r = R && R[m.id]; return !r || (!r.staticBye && r.state !== 'bye'); });
    const nM = vrais.length, nD = vrais.filter(m => m.status === 'done').length;
    $('#sName').textContent = t.name || 'Tournoi';
    $('#sSub').textContent = [t.category, t.gender, t.dateStart && new Date(t.dateStart).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ');
    $('#sState').textContent = t.closed ? 'Clôturé' : S.draw && nM ? (nD < nM ? `${nD}/${nM} matchs joués` : 'Matchs terminés') : `${S.pairs.filter(p => !p.withdrawn).length} paires inscrites`;
    $('#sState').className = 'side-st' + (t.closed ? ' fin' : S.draw && nM && nD < nM ? ' live' : '');
    $('#hSub').textContent = [E.FORMULAS[t.formula || 'tf'], t.club, t.dateStart && new Date(t.dateStart).toLocaleDateString('fr-FR')].filter(Boolean).join(' · ');
    psTitles(t);
    const etapes = { inscriptions: !!S.draw || !!S.convoc, convocations: !!S.convoc, tirage: !!(S.draw && S.draw.built), tableaux: !!(S.draw && S.draw.built && S.matches.length), programmation: S.matches.some(m => m.court) };
    psSecEtat(etapes, nM, nD);
    Object.keys(etapes).forEach(k => { const b = $('#nav [data-tab="' + k + '"]'); if (!b) return; const coche = $('.ps-etape-faite', b); if (etapes[k] && !coche) b.insertAdjacentHTML('beforeend', '<svg class="ps-etape-faite" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-label="Étape faite"><path d="M5 12l4 4L19 6"/></svg>'); else if (!etapes[k] && coche) coche.remove(); });
    // pastille du nombre de paires sur Inscriptions ; point citron sur Direct quand un match se joue
    const nIns = $('#nav [data-tab="inscriptions"]'), nDir = $('#nav [data-tab="direct"]');
    if (nIns) { let pc = $('.r-pastille', nIns); if (!pc) { pc = document.createElement('span'); pc.className = 'r-pastille'; nIns.appendChild(pc); } pc.textContent = S.pairs.filter(p => !p.withdrawn).length; }
    if (nDir) { const on = S.matches.some(m => R[m.id] && R[m.id].state === 'live'); let d = $('.ps-dot', nDir); if (on && !d) { d = document.createElement('span'); d.className = 'ps-dot'; d.setAttribute('aria-label', 'match en cours'); nDir.appendChild(d); } if (!on && d) d.replaceWith(); }
    $('#btnUndo').disabled = !A.canUndo || !!t.closed;
    $('#closedBar').hidden = !t.closed;
    if (t.closed) $('#closedAt').textContent = 'le ' + new Date(t.closedAt).toLocaleDateString('fr-FR');
    document.body.classList.toggle('is-closed', !!t.closed);
    const ann = [`${t.name}`, `${t.category} ${t.gender}`, t.club, t.balls && 'Balles : ' + t.balls, t.prize].concat((t.sponsors || []).map(s => s.name)).concat('/RAM — Rise And Move').filter(Boolean).join('   ·   ');
    A.marquee($('#annonce'), `<span>${esc(ann)}</span>`, 60);
    ({ tournoi: renderTournoi, inscriptions: renderInscriptions, convocations: renderConvoc, tirage: renderTirage, tableaux: renderTableaux, programmation: renderSched,
       direct: renderDirect, stats: renderStats, diffusion: renderDiffusion })[tab]();
    if (modal) modal.render();
  }

  /* =====================================================================
     01 · FICHE TOURNOI
     ===================================================================== */
  const fmtOptions = empty => (empty ? `<option value="">${empty}</option>` : '') +
    E.FORMAT_KEYS.map(k => `<option value="${k}">${k} — ${E.FORMATS[k].name}</option>`).join('');
  $$('select.fmt').forEach(s => { s.innerHTML = fmtOptions(s.dataset.empty); });
  $('#durs').innerHTML = Object.keys(E.DEFAULT_DUR).map(k => `<label>Format ${k}<input type="number" min="5" max="240" data-d="${k}"></label>`).join('');

  $$('[data-f]').forEach(el => el.addEventListener('change', () => {
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'number') v = +v;
    send('tournament/update', { [el.dataset.f]: v });
  }));
  $$('[data-c]').forEach(el => el.addEventListener('change', () => send('tournament/update', { colors: Object.assign({}, S.tournament.colors, { [el.dataset.c]: el.value }) })));
  $$('[data-d]').forEach(el => el.addEventListener('change', () => send('tournament/update', { durations: Object.assign({}, S.tournament.durations, { [el.dataset.d]: +el.value }) })));
  $('#ramColors').onclick = () => send('tournament/update', { colors: Object.assign({}, E.RAM_COLORS), look: Object.assign({}, E.DEFAULT_LOOK) });
  $$('[data-look]').forEach(el => el.addEventListener('change', () => {
    const v = el.type === 'checkbox' ? el.checked : el.value;
    send('tournament/update', { look: Object.assign({}, E.DEFAULT_LOOK, S.tournament.look, { [el.dataset.look]: v }) });
  }));
  /* image réduite automatiquement (logos légers, quel que soit le fichier d'origine) */
  function loadImage(file, maxH, maxW) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('Choisissez une image (PNG, JPG, SVG…)'));
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, maxH / img.height, maxW / img.width);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/png'));
        };
        img.onerror = () => reject(new Error('Image illisible'));
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }
  /* logo du club / tournoi en 3 versions : chaque écran prend la plus lisible sur son fond */
  const LOGOS = [['logo', 'Couleur', 'Version principale'], ['logoLight', 'Claire / blanche', 'Sur fond sombre : écran TV, overlay'], ['logoDark', 'Sombre / noire', 'Sur fond clair : impressions et PDF']];
  function renderLogos() {
    const t = S.tournament;
    $('#logos3').innerHTML = LOGOS.map(([k, l, h]) => `<div class="lg3">
      <label class="lg3-box ${k}" title="Choisir une image">${t[k] ? `<img src="${t[k]}" alt="">` : '<em>+ Logo</em>'}<input type="file" accept="image/*" hidden data-lg="${k}"></label>
      <b>${l}</b><small>${h}</small>${t[k] ? `<button class="ghost sm" data-lgrm="${k}">Retirer</button>` : ''}</div>`).join('');
    $$('[data-lg]').forEach(inp => inp.onchange = e => {
      loadImage(e.target.files[0], 260, 700).then(src => send('tournament/update', { [inp.dataset.lg]: src })).catch(err => A.toast(err.message, 'err'));
      e.target.value = '';
    });
    $$('[data-lgrm]').forEach(b => b.onclick = () => send('tournament/update', { [b.dataset.lgrm]: '' }));
    // sponsor principal du tournoi (mis en avant sur la fiche tournoi de l'écran TV)
    $('#spmLogo').innerHTML = `<label class="lg3-box spm-box" title="Choisir le logo du sponsor">${t.sponsorLogo ? `<img src="${t.sponsorLogo}" alt="">` : '<em>+ Logo du sponsor</em>'}<input type="file" accept="image/*" hidden id="spmFile"></label>
      ${t.sponsorLogo ? '<button class="ghost sm" id="spmRm">Retirer le logo</button>' : ''}`;
    $('#spmFile').onchange = e => {
      loadImage(e.target.files[0], 300, 800).then(src => send('tournament/update', { sponsorLogo: src })).catch(err => A.toast(err.message, 'err'));
      e.target.value = '';
    };
    if ($('#spmRm')) $('#spmRm').onclick = () => send('tournament/update', { sponsorLogo: '' });
  }
  $('#addCourt').onclick = () => send('court/add', {});

  /* ---------- clôture, réouverture, remises à zéro ---------- */
  const closeT = async () => {
    const left = S.matches.filter(m => !R[m.id].staticBye && R[m.id].state !== 'done').length;
    const d = await A.api('/api/tournaments/' + A.tid + '/close', { method: 'POST' });
    if (d.error) return A.toast(d.error, 'err');
    const msg = (d.guest ? 'Tournoi clôturé (démo : aucun joueur enregistré)' : `Tournoi clôturé : ${d.saved} joueur(s) enregistré(s)`) +
      (left ? ` · ${left} match(s) non terminé(s) classé(s) en dernier` : '');
    const rouvre = () => A.api('/api/tournaments/' + A.tid + '/reopen', { method: 'POST' }).then(x => !x.error);
    if (window.ramAnnuler) ramAnnuler.apres(msg, rouvre); else A.toast(msg, 'ok');
  };
  const reopenT = () => A.api('/api/tournaments/' + A.tid + '/reopen', { method: 'POST' }).then(d => {
    if (d.error) return A.toast(d.error, 'err');
    const referme = () => A.api('/api/tournaments/' + A.tid + '/close', { method: 'POST' }).then(x => !x.error);
    if (window.ramAnnuler) ramAnnuler.apres('Tournoi rouvert', referme); else A.toast('Tournoi rouvert', 'ok');
  });
  $('#reopen2').onclick = reopenT;
  $('#rzScores').onclick = () => annulable('Scores effacés (tirage et programmation conservés)', 'tournament/reset', { level: 'scores' });
  $('#rzDraw').onclick = () => annulable('Tirage effacé (inscriptions conservées)', 'tournament/reset', { level: 'draw' });
  $('#rzAll').onclick = () => annulable('Tout est remis à zéro (configuration conservée)', 'tournament/reset', { level: 'all' });
  function renderManage() {
    const t = S.tournament, closed = !!t.closed;
    const left = S.draw && S.draw.built ? S.matches.filter(m => !R[m.id].staticBye && R[m.id].state !== 'done').length : null;
    $('#closeBox').innerHTML = closed
      ? `<div class="alert ok">Tournoi clôturé le ${new Date(t.closedAt).toLocaleString('fr-FR')}. Les joueurs et leurs résultats sont dans la base.</div><div class="btns"><button class="ghost" id="reopenBtn">Rouvrir le tournoi</button></div>`
      : `<p class="muted small">À la fin du tournoi, clôturez-le : il passe dans « Tournois clôturés » et chaque joueur est enregistré avec sa place et ses points FFT (fiche, historique, saisie semi-automatique dans vos prochains tournois et ceux des autres juges-arbitres /Pista).</p>
         ${left ? `<div class="alert warn">${left} match(s) restant(s) à jouer.</div>` : ''}
         ${E.hasFictifs(S) ? '<div class="alert warn">Des joueurs fictifs sont inscrits : la clôture est impossible tant qu’il en reste. Retirez-les dans l’onglet Inscriptions (si le tirage est fait, annulez-le d’abord avec « Recommencer le tirage » ci-dessous : les vraies paires sont conservées).</div>' : ''}
         <div class="btns"><button class="accent" id="closeBtn" ${E.hasFictifs(S) ? 'disabled title="Des joueurs fictifs sont inscrits"' : S.draw && S.draw.built ? '' : 'disabled title="Effectuez d\'abord le tirage"'}>Clôturer le tournoi</button></div>`;
    if ($('#closeBtn')) $('#closeBtn').onclick = closeT;
    if ($('#reopenBtn')) $('#reopenBtn').onclick = reopenT;
    ['rzScores', 'rzDraw', 'rzAll'].forEach(k => { $('#' + k).disabled = closed; });
    $('#rzScores').disabled = closed || !S.matches.length;
  }

  /* ---------- partenaires ---------- */
  const sponsors = () => (S.tournament.sponsors || []).map(x => Object.assign({}, x));
  const saveSponsors = list => send('tournament/update', { sponsors: list });
  $('#addSponsor').onclick = () => saveSponsors(sponsors().concat({ id: 's' + Date.now().toString(36), name: '', logo: '' }));
  function renderSponsors() {
    const box = $('#sponsors'), list = sponsors();
    if (box.contains(document.activeElement) && box.dataset.n === String(list.length)) return;   // saisie en cours
    box.dataset.n = list.length;
    box.innerHTML = list.map((s, i) => `<div class="sp-row" data-i="${i}">
      <span class="sp-num">${i + 1}</span>
      <label class="sp-logo">${s.logo ? `<img src="${s.logo}" alt="">` : '<em>+ Logo</em>'}<input type="file" accept="image/*" hidden></label>
      <input class="spn-name" placeholder="Nom (facultatif)" value="${esc(s.name)}">
      ${s.logo ? '<button class="ghost sm" data-rmlogo title="Retirer le logo">Sans logo</button>' : '<span></span>'}
      <button class="ghost sm danger" data-rm title="Supprimer ce partenaire" aria-label="Supprimer ce partenaire"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('') || '<p class="muted small">Aucun partenaire pour l\'instant.</p>';
    $$('.sp-row', box).forEach(row => {
      const i = +row.dataset.i;
      $('.spn-name', row).onchange = e => { const l = sponsors(); l[i].name = e.target.value; saveSponsors(l); };
      $('input[type=file]', row).onchange = e => loadImage(e.target.files[0], 120, 480).then(src => { const l = sponsors(); l[i].logo = src; saveSponsors(l); }).catch(err => A.toast(err.message, 'err'));
      const rl = $('[data-rmlogo]', row); if (rl) rl.onclick = () => { const l = sponsors(); l[i].logo = ''; saveSponsors(l); };
      $('[data-rm]', row).onclick = () => { const l = sponsors(); l.splice(i, 1); saveSponsors(l); };
    });
  }

  /* ---------- réglages mémorisés dans le compte ---------- */
  let profile = null, guest = false;
  const loadProfile = () => A.api('/api/profile').then(d => { profile = d.profile; guest = d.guest; if (tab === 'tournoi') renderProfileInfo(); });
  loadProfile();
  function renderProfileInfo() {
    $('#profApply').disabled = !profile;
    $('#profSave').disabled = guest;
    $('#profInfo').textContent = guest ? 'Créez un compte pour mémoriser vos réglages.'
      : profile ? `Réglages mémorisés : ${profile.club || 'club sans nom'}, ${(profile.courts || []).length} terrain(s), ${(profile.sponsors || []).length} partenaire(s)${profile.logo ? ', logo' : ''}.`
      : 'Aucun réglage mémorisé pour l\'instant.';
  }
  $('#profSave').onclick = () => A.api('/api/profile', { method: 'POST', body: JSON.stringify({ tid: A.tid }) }).then(d => {
    if (d.error) return A.toast(d.error, 'err');
    profile = d.profile; renderProfileInfo(); A.toast('Réglages mémorisés pour vos prochains tournois', 'ok');
  });
  $('#profApply').onclick = () => profile && annulable('Réglages mémorisés appliqués (club, terrains, logo, couleurs, partenaires)', 'profile/apply', { profile });

  function loadTemplates() { return A.api('/api/templates').then(d => { templates = d; if (tab === 'tournoi') renderTemplates(); }); }
  loadTemplates();
  $('#tplSave').onclick = () => {
    openModal(() => `<span class="eyebrow">Modèle</span><h3>Enregistrer ce format</h3>
      <p class="muted">Le modèle mémorise la catégorie, la formule, le nombre de paires, les formats de chaque phase, les terrains et les horaires. Les joueurs ne sont pas enregistrés.</p>
      <form id="tf" class="form"><label class="span2">Nom<input name="name" required placeholder="Ex : Soirée P100 — 4 terrains"></label>
      <label class="span2">Description<input name="desc" placeholder="Ex : 1 set à 9 jeux, 1/2 et finale en 2 sets + super tie-break"></label>
      <div class="span2 btns"><button class="accent">Enregistrer</button><button type="button" class="ghost" data-close>Annuler</button></div></form>`, box => {
      $('#tf', box).onsubmit = e => { e.preventDefault(); A.api('/api/templates', { method: 'POST', body: JSON.stringify({ name: e.target.name.value, desc: e.target.desc.value, tid: A.tid }) }).then(d => { templates = d; closeModal(); renderTemplates(); A.toast('Modèle enregistré', 'ok'); }); };
      $('[name=name]', box).focus();
    }, { static: true });
  };

  function renderTemplates() {
    if (!templates || !S) return;   // modèles reçus avant le tournoi : affichés au premier rendu
    const cur = S.tournament.template;
    const card = (t, mine) => `<div class="tpl ${cur === t.name ? 'cur' : ''}" data-id="${t.id}" data-mine="${mine ? 1 : ''}">
      <span class="tag ${mine ? 'lime' : ''}">${mine ? 'Mon modèle' : 'Prêt à l\'emploi'} · ${esc(t.fields.category || '')}</span>
      <b>${esc(t.name)}</b><p>${esc(t.desc || describeTpl(t))}</p>
      <div class="btns"><button class="sm ${cur === t.name ? 'accent' : ''}" data-apply>${cur === t.name ? 'Appliqué' : 'Appliquer'}</button>${mine ? '<button class="sm ghost danger" data-del>Supprimer</button>' : ''}</div></div>`;
    $('#tplList').innerHTML = templates.mine.map(t => card(t, true)).join('') + templates.presets.map(t => card(t, false)).join('');
    $$('#tplList .tpl').forEach(el => {
      const t = (el.dataset.mine ? templates.mine : templates.presets).find(x => x.id === el.dataset.id);
      $('[data-apply]', el).onclick = () => {
        if (S.draw) return A.toast('Annulez d\'abord le tirage', 'err');
        send('template/apply', { template: t }).then(() => A.toast('Modèle appliqué : ' + t.name, 'ok'));
      };
      const d = $('[data-del]', el); if (d) d.onclick = () => {
        const efface = () => A.api('/api/templates?id=' + t.id, { method: 'DELETE', keepalive: true }).then(x => { templates = x; renderTemplates(); });
        if (!window.ramAnnuler) return efface();
        // supprimé au bout de 5 s seulement : d'ici là, « Annuler » le fait revenir
        ramAnnuler.plusTard('Modèle supprimé', efface, { cacher: () => { el.hidden = true; }, montrer: () => { el.hidden = false; } });
      };
    });
  }
  function describeTpl(t) {
    const f = t.fields;
    return `${E.FORMULAS[f.formula] || ''} · ${f.maxPairs} paires · ${(t.courts || []).length} terrains dès ${f.startTime}${f.endTime ? ', fin vers ' + f.endTime : ''} · format ${f.formatMain}${f.formatFinal ? ', finale ' + f.formatFinal : ''}`;
  }

  function fill(el, v) { if (document.activeElement === el) return; if (el.type === 'checkbox') el.checked = !!v; else if (el.type !== 'file') el.value = v == null ? '' : v; }

  function planChips(P) {
    const c = [];
    c.push(`<span><b>${P.N}</b>paires</span>`);
    if (P.formula === 'qualif_tf') c.push(`<span><b>${P.direct}</b>entrées directes</span>`, `<span><b>${P.qualifPairs}</b>en qualifs (${P.qualifSize} places)</span>`, `<span><b>${P.Q}</b>qualifiés</span>`);
    if (P.sizes) c.push(`<span><b>${P.nP}</b>poule${P.nP > 1 ? 's' : ''} (${P.sizes.join(' · ')})</span>`, `<span><b>${P.matches}</b>matchs de poule</span>`);
    if (P.tfSize) c.push(`<span><b>${P.tfSize}</b>places au TF (${P.tfEntrants} entrants)</span>`);
    return c.join('');
  }

  /* durée réelle moyenne par format (du lancement à la fin du match), recalculée à chaque match terminé */
  function renderRealDurs() {
    if (!S || !$('#realDurs')) return;
    const by = {}, now = Date.now(), add = (fk, key, v) => { const x = by[fk] = by[fk] || { done: [], live: [], quick: 0 }; if (key === 'quick') x.quick++; else x[key].push(v); };
    S.matches.forEach(m => {
      const r = R[m.id]; if (!r || m.wo || !m.startedAt) return;
      if (r.state === 'done' && m.endedAt) {
        const min = (m.endedAt - m.startedAt) / 60000;
        if (min < 1) add(r.fk, 'quick');            // score saisi d'un coup : pas de durée à mesurer
        else if (min <= 300) add(r.fk, 'done', min);
      } else if (m.status === 'live') add(r.fk, 'live', (now - m.startedAt) / 60000);
    });
    const keys = Object.keys(by).sort(), cur = S.tournament.durations || {};
    const avgOf = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
    $('#realDurs').innerHTML = `<h4>Durées réelles de ce tournoi <small class="muted">du lancement (bouton lecture) à la fin du match, mise à jour en continu</small></h4>` + (keys.length
      ? `<div class="rd-list">${keys.map(k => {
        const x = by[k], g = k[0], est = cur[g] || E.DEFAULT_DUR[g], avg = x.done.length ? avgOf(x.done) : null;
        return `<div class="rd"><b>${k}</b>
          ${avg != null ? `<span><strong>${avg} min</strong> en moyenne · ${x.done.length} match${x.done.length > 1 ? 's' : ''} terminé${x.done.length > 1 ? 's' : ''}</span>` : '<span class="muted">Pas encore de match terminé</span>'}
          ${x.live.length ? `<span class="rd-live">${x.live.length} en cours · depuis ${x.live.map(v => Math.floor(v) + ' min').join(', ')}</span>` : ''}
          ${x.quick ? `<small class="muted">${x.quick} score${x.quick > 1 ? 's' : ''} saisi${x.quick > 1 ? 's' : ''} en moins d'une minute, non compté${x.quick > 1 ? 's' : ''}</small>` : ''}
          <small class="muted">Prévu : ${est} min (format ${g})</small>${avg != null && avg !== est ? `<button class="ghost sm" data-rd="${g}" data-v="${avg}">Prévoir ${avg} min</button>` : ''}</div>`;
      }).join('')}</div>`
      : '<p class="muted small">Lancez un match avec le bouton lecture : sa durée s\'affiche ici en direct, puis la moyenne par format dès qu\'il est terminé.</p>');
    $$('[data-rd]').forEach(b => b.onclick = () => send('tournament/update', { durations: Object.assign({}, S.tournament.durations, { [b.dataset.rd]: +b.dataset.v }) }));
  }
  setInterval(() => { if (tab === 'tournoi') renderRealDurs(); }, 30000);   // les chronos des matchs en cours avancent

  function renderTournoi() {
    const t = S.tournament;
    renderTemplates();
    renderRealDurs();
    $$('[data-f]').forEach(el => fill(el, t[el.dataset.f]));
    $$('input[name=psReg]').forEach(x => { x.checked = x.value === (t.regMode || ''); });
    $$('[data-c]').forEach(el => fill(el, (t.colors || {})[el.dataset.c]));
    $$('[data-d]').forEach(el => fill(el, (t.durations || {})[el.dataset.d]));
    $$('#tab-tournoi [data-show]').forEach(el => el.classList.toggle('hide', !el.dataset.show.split(' ').includes(t.formula || 'tf')));
    $('#planBox').innerHTML = planChips(E.plan(S));
    renderLogos();
    renderSponsors();
    renderProfileInfo();
    renderManage();
    const look = Object.assign({}, E.DEFAULT_LOOK, t.look);
    $$('[data-look]').forEach(el => fill(el, look[el.dataset.look]));
    const pf = $('#lookPrev'); if (!pf.src) pf.src = A.page + '/tv';

    const cat = E.CATEGORIES[t.category] || {};
    $('#ruleCat').textContent = t.category + ' ' + t.gender;
    const warn = E.checkRules(S);
    $('#rules').innerHTML = `
      <ul class="rules">
        <li><b>Formats autorisés :</b> ${(cat.formats || []).join(', ')}${cat.finalFormats ? ` — finale : ${cat.finalFormats.join(', ')}` : ''}</li>
        <li><b>Sélection des paires :</b> ${cat.selection === 'weight' ? 'au classement (poids de paire), égalité → date d\'inscription' : 'par ordre d\'inscription (date / heure)'}</li>
        <li><b>Nb minimum de paires :</b> ${cat.minPairs ? cat.minPairs[t.gender] : '-'}</li>
        <li><b>Balles :</b> ${cat.balls || '-'}${cat.classBalls ? ' — classement : ' + cat.classBalls : ''}</li>
        <li><b>Juge-arbitrage :</b> ${cat.ja || '-'} · <b>Durée max :</b> ${cat.days || '-'} jour(s)</li>
        ${cat.forbid ? `<li><b>Interdits :</b> ${cat.forbid}</li>` : ''}
        ${cat.note ? `<li>${cat.note}</li>` : ''}
        <li><b>Têtes de série :</b> TS1 en bas, TS2 en haut, puis chapeaux 3-4 / 5-8 / 9-16. Poules : 1 TS par poule. Qualifs : autant de TS que de qualifiés.</li>
        <li><b>Minimum 3 matchs par paire</b> (5 en formats E/F).</li>
        ${t.age === 'Jeunes' ? '<li><b>Tournoi jeunes :</b> formats avec point décisif uniquement (A2, B2, C2, D2, F), ou format E.</li>' : ''}
        <li><b>Repos :</b> 1h30 après A, 1h après B, 30 min après C/D, 15 min après F ou 3 matchs E · 12 h entre deux journées · aucun match après minuit ni avant 7h.</li>
      </ul>
      ${warn.map(w => `<div class="alert ${w.lvl}">${esc(w.msg)}</div>`).join('') || '<div class="alert ok">Configuration conforme aux règles saisies.</div>'}
      <p class="muted small">Résumé du Guide de la compétition padel 2027 — en cas de doute, le guide fait foi.</p>`;

    $('#courts').innerHTML = S.courts.map(c => `
      <div class="court-row" data-id="${c.id}">
        <span class="c-logo"><label class="c-logo-pick" title="Logo du partenaire du terrain (naming)">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : '<em>+ Logo</em>'}<input type="file" accept="image/*" hidden data-clogo></label>${c.logo ? '<button class="c-logo-rm" data-clogorm title="Retirer le logo" aria-label="Retirer le logo"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : ''}</span>
        <input value="${esc(c.name)}" data-k="name"><input type="time" value="${esc(c.start)}" data-k="start">
        <button class="ghost sm danger" data-rm aria-label="Supprimer"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>`).join('');
    $$('#courts .court-row').forEach(row => {
      $$('input[data-k]', row).forEach(inp => inp.onchange = () => send('court/update', { id: row.dataset.id, fields: { [inp.dataset.k]: inp.value } }));
      // logo du partenaire du terrain (naming) : affiché sur l'écran TV (programmation, direct)
      $('[data-clogo]', row).onchange = e => {
        const f = e.target.files[0]; e.target.value = '';
        loadImage(f, 200, 500).then(src => send('court/update', { id: row.dataset.id, fields: { logo: src } })).catch(err => A.toast(err.message, 'err'));
      };
      const rmLogo = $('[data-clogorm]', row);
      if (rmLogo) rmLogo.onclick = () => send('court/update', { id: row.dataset.id, fields: { logo: '' } });
      $('[data-rm]', row).onclick = () => annulable('Terrain supprimé', 'court/remove', { id: row.dataset.id });
    });
  }

  /* =====================================================================
     02 · INSCRIPTIONS
     ===================================================================== */
  /* téléphones des participants : lus à part, par le juge-arbitre seul (jamais dans l'état envoyé aux écrans) */
  let TELS = {}, MAILS = {};
  const lireTels = () => fetch(A.base + '/tels', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).then(d => { if (d) { TELS = d.tel || {}; MAILS = d.mail || {}; if (S && tab === 'convocations') render(); } }).catch(() => {});
  lireTels();
  const telLisible = t => String(t || '').replace(/^\+33/, '0').replace(/^(0\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5');
  const form = $('#addPair');
  const resetDate = () => { form.date.value = E.localNow(); };
  resetDate();
  form.onsubmit = async e => {
    e.preventDefault();
    const pl = n => Object.assign({ last: form['l' + n].value.trim(), first: form['f' + n].value.trim(), rank: form['r' + n].value.trim(), licence: form['i' + n].value.trim(), club: form['k' + n].value.trim() },
      form['pid' + n].value ? { playerId: form['pid' + n].value } : {});
    const tels = [form.t1.value.trim(), form.t2.value.trim()], mails = [form.m1.value.trim(), form.m2.value.trim()], prive = tels.concat(mails).some(Boolean), id = 'p' + Math.random().toString(36).slice(2, 10).padEnd(7, '0');
    await send('pair/add', Object.assign({ p1: pl(1), p2: pl(2), registeredAt: form.date.value || E.localNow(), wc: form.wc.checked }, prive ? { id, tels, mails } : {}));
    if (prive) { TELS[id] = tels; MAILS[id] = mails; }
    form.reset(); resetDate(); setKnown(1, null); setKnown(2, null); form.l1.focus();
    A.toast('Paire ajoutée', 'ok');
  };
  $$('input', form).forEach(i => i.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (sug.open && sug.active >= 0) return pickSuggestion(sug.n, sug.items[sug.active]);
    form.requestSubmit();
  }));

  /* ---------- saisie semi-automatique depuis la base de joueurs ---------- */
  const sug = { open: false, n: 0, items: [], active: -1, timer: null, seq: 0 };
  function setKnown(n, p) {
    form['pid' + n].value = p ? p.id : '';
    $('#known' + n).textContent = p ? `· connu (${p.tournaments || 0} tournoi${p.tournaments > 1 ? 's' : ''})` : '';
  }
  function closeSug() { [1, 2].forEach(n => { $('#sug' + n).hidden = true; }); sug.open = false; sug.active = -1; }
  function pickSuggestion(n, p) {
    form['l' + n].value = p.last || ''; form['f' + n].value = p.first || ''; form['r' + n].value = p.rank || ''; form['i' + n].value = p.licence || ''; if (p.club != null) form['k' + n].value = p.club || '';
    setKnown(n, p); closeSug();
    (n === 1 ? form.l2 : form.date).focus();
  }
  function showSug(n) {
    const box = $('#sug' + n);
    if (!sug.items.length) { box.hidden = true; sug.open = false; return; }
    box.innerHTML = sug.items.map((p, i) => `<div class="sg ${i === sug.active ? 'on' : ''}" data-i="${i}">${p.photo && /^(https?:\/\/|\/)[^"'()\s]+$/.test(p.photo) ? `<i class="sg-pp" style="background-image:url('${esc(p.photo)}')"></i>` : `<i class="sg-pp">${esc(((p.first || '')[0] || '') + ((p.last || '')[0] || '')).toUpperCase()}</i>`}<b>${esc(p.last)}</b> ${esc(p.first)}${p.mail ? ` <span>${esc(p.mail)}</span>` : ''}
      <span>${p.licence ? 'Lic. ' + esc(p.licence) : ''}${p.rank ? ' · Clt ' + esc(p.rank) : ''}</span><em>${p.source === 'club' ? '/Buvette · ' + esc(p.club || '') : (p.club ? esc(p.club) + ' · ' : '') + p.tournaments + ' tournoi' + (p.tournaments > 1 ? 's' : '')}</em></div>`).join('');
    box.hidden = false; sug.open = true; sug.n = n;
    // règle commune aux trois applis : la liste prend la largeur exacte et le style du champ tapé, collée dessous
    const inp = sug.inp && document.body.contains(sug.inp) ? sug.inp : null;
    if (inp && box.offsetParent) {
      const r = inp.getBoundingClientRect(), pr = box.offsetParent.getBoundingClientRect(), cs = getComputedStyle(inp);
      Object.assign(box.style, { left: r.left - pr.left + 'px', right: 'auto', width: r.width + 'px', top: r.bottom - pr.top + 'px', borderRadius: cs.borderRadius, fontFamily: cs.fontFamily, boxSizing: 'border-box' });
    }
    $$('.sg', box).forEach(el => el.onmousedown = e => { e.preventDefault(); pickSuggestion(n, sug.items[+el.dataset.i]); });
  }
  ['l', 'f', 'i'].forEach(k => [1, 2].forEach(n => {
    const inp = form[k + n];
    inp.addEventListener('input', () => {
      sug.inp = inp;
      setKnown(n, null);
      const q = inp.value.trim();
      clearTimeout(sug.timer);
      if (q.length < 2) return closeSug();
      sug.timer = setTimeout(async () => {
        const my = ++sug.seq;
        const d = await A.api('/api/players?q=' + encodeURIComponent(q)).catch(() => ({ players: [] }));
        if (my !== sug.seq) return;
        sug.items = d.players || []; sug.active = sug.items.length ? 0 : -1; showSug(n);
      }, 180);
    });
    inp.addEventListener('keydown', e => {
      if (!sug.open || sug.n !== n) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sug.active = (sug.active + (e.key === 'ArrowDown' ? 1 : -1) + sug.items.length) % sug.items.length; showSug(n); }
      if (e.key === 'Escape') closeSug();
    });
    inp.addEventListener('blur', () => setTimeout(closeSug, 150));
  }));

  /* ---------- fiche joueur : statistiques et historique (tous clubs) ---------- */
  async function openPlayer(pl) {
    let id = pl.playerId;
    if (!id && (pl.licence || pl.last)) {
      const d = await A.api('/api/players?q=' + encodeURIComponent(pl.licence || pl.last)).catch(() => ({ players: [] }));
      const hit = (d.players || []).find(x => (pl.licence && x.licence === pl.licence) || ((x.last || '').toUpperCase() === (pl.last || '').toUpperCase() && (x.first || '').toLowerCase() === (pl.first || '').toLowerCase()));
      if (hit) id = hit.id;
    }
    if (!id) return A.toast('Joueur pas encore dans la base : il y sera ajouté à la clôture du tournoi', 'ok');
    const d = await A.api('/api/players/' + id);
    if (d.error) return A.toast(d.error, 'err');
    openModal(() => playerHtml(d), null, { static: true });
  }
  A.openPlayer = openPlayer;
  function playerHtml(d) {
    const p = d.player, h = d.history;
    const wins = h.filter(x => x.place === 1).length, pts = h.reduce((s, x) => s + (x.points || 0), 0);
    const best = h.length ? Math.min(...h.map(x => x.place)) : null, clubs = new Set(h.map(x => x.club)).size;
    const place = x => (x.place === 1 ? '1er' : x.placeLo && x.placeLo !== x.place ? `${x.placeLo}-${x.place}e` : x.place + 'e');
    return `<span class="eyebrow">Fiche joueur</span><h3>${esc(p.last)} ${esc(p.first)}</h3>
      <div class="muted">${p.licence ? 'Licence ' + esc(p.licence) : 'Licence non renseignée'}${p.rank ? ' · classement ' + esc(p.rank) : ''}${p.club ? ' · ' + esc(p.club) : ''}</div>
      <div class="kpis" style="margin-top:14px"><div><b>${h.length}</b><span>tournois</span></div><div><b>${wins}</b><span>victoire${wins > 1 ? 's' : ''}</span></div>
        <div><b>${best ? best + (best === 1 ? 'er' : 'e') : '-'}</b><span>meilleur résultat</span></div><div><b>${clubs}</b><span>club${clubs > 1 ? 's' : ''}</span></div></div>
      <h4>Historique</h4>
      <table class="tbl"><thead><tr><th>Date</th><th>Tournoi</th><th>Club</th><th>Place</th><th>Points</th><th>Partenaire</th></tr></thead><tbody>
      ${h.map(x => `<tr><td>${x.date ? new Date(x.date).toLocaleDateString('fr-FR') : ''}</td><td>${esc(x.tournament)} <span class="rk">${esc(x.category || '')}</span></td>
        <td>${esc(x.club || '')} ${x.mine ? '' : '<span class="tag ghost">Autre club</span>'}</td><td><b>${place(x)}</b> <span class="rk">/ ${x.pairs}</span></td><td>${x.points ?? '-'}</td><td>${esc(x.partner || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Aucun tournoi clôturé pour l\'instant.</td></tr>'}
      </tbody></table><p class="muted small">Total : ${pts} points FFT estimés sur ces tournois (barème 2027).</p>
      <div class="btns"><button class="accent" data-close>Fermer</button></div>`;
  }

  $('#pasteBtn').onclick = () => {
    const lines = $('#pasteArea').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const list = [];
    lines.forEach(l => {
      const c = l.split(/\t|;|,/).map(x => x.trim());
      if (c.length < 4) return;
      list.push({ p1: { last: c[0], first: c[1], rank: c[2], licence: '' }, p2: { last: c[3], first: c[4] || '', rank: c[5] || '', licence: '' },
        registeredAt: c[6] ? toLocalInput(c[6]) : E.localNow() });
    });
    if (!list.length) return A.toast('Aucune ligne reconnue', 'err');
    send('pairs/import', { list }); $('#pasteArea').value = ''; A.toast(list.length + ' paire(s) importée(s)', 'ok');
  };
  function toLocalInput(s) {
    const m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2})[:h](\d{2}))?/);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T${(m[4] || '00').padStart(2, '0')}:${m[5] || '00'}`; }
    return s.replace(' ', 'T').slice(0, 16);
  }

  const fmtDate = s => s ? new Date(s).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';
  const plCell = (pl, k) => `<span class="pl-link" data-pl="${k}" title="Fiche joueur"><b>${esc((pl.last || '').toUpperCase())}</b> ${esc(pl.first || '')}</span> <span class="rk">${pl.rank ? esc(pl.rank) : 'NC'}</span>${pl.playerId ? ' <span class="known-dot" title="Joueur connu de la base"><svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="4"/></svg></span>' : ''}`;

  function pairRows(list, kind) {
    if (!list.length) return '<tbody><tr><td>' + psVide('Aucune paire', 'Les paires inscrites apparaîtront ici.', 'Ajouter une paire', 'inscriptions') + '</td></tr></tbody>';
    const cv = E.convocState(S);
    return '<tbody>' + list.map((p, i) => {
      const ts = A.seedOf(p.id), nom = [p.p1, p.p2].map(pl => esc([pl.last, pl.first].filter(Boolean).join(' '))).join(' / ');
      return `<tr data-id="${p.id}" tabindex="0" role="button" aria-label="Modifier la paire ${nom}"><td><div class="ps-pair-name">${nom}</div><div class="ps-pair-tags"><span class="tag">${kind === 'main' && ts ? 'TS' + ts : 'N° ' + (i + 1)}</span><span class="tag">Poids ${E.weightLabel(p)}</span><span class="tag">${fmtDate(p.registeredAt)}</span>${cv && cv.suivi[p.id] && !p.withdrawn ? cvTag(cv.suivi[p.id]) : ''}${p.wc ? '<span class="tag">WC</span>' : ''}${E.isFictif(p) ? '<span class="tag pink fic-tag">Fictif</span>' : ''}${p.src ? '<span class="tag">/Buvette</span>' : ''}</div></td><td class="acts"><button class="ps-more" data-a="more" data-kind="${kind}" aria-haspopup="menu" aria-label="Actions de la paire ${nom}">${PSI.more}</button></td></tr>`;
    }).join('') + '</tbody>';
  }

  function renderInscriptions() {
    const sel = E.selection(S);
    $('#mainTitle').textContent = `Paires retenues — ${sel.main.length} / ${S.tournament.maxPairs}` + (S.draw ? ' · tirage effectué' : '');
    $('#selMode').textContent = sel.mode === 'weight' ? 'Sélection au poids (P500 et +)' : 'Sélection par date d\'inscription (P25 à P250)';
    $('#waitTitle').textContent = `Liste d'attente — ${sel.waiting.length}`;
    $('#wdTitle').textContent = `Forfaits / retraits — ${sel.withdrawn.length}`;
    $('#tblMain').innerHTML = pairRows(sel.main, 'main');
    $('#tblWait').innerHTML = pairRows(sel.waiting, 'wait');
    $('#tblWd').innerHTML = pairRows(sel.withdrawn, 'wd');
    $$('#tab-inscriptions tr[data-id]').forEach(tr => {
      const id = tr.dataset.id;
      tr.onclick = e => { if (!e.target.closest('button')) openPairModal(id); };
      tr.onkeydown = e => { if (e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPairModal(id); } };
      // un seul « … » par ligne (maquette, point 6) : Modifier la paire, Déclarer forfait (ou Réintégrer), Retirer
      $$('[data-a="more"]', tr).forEach(b => b.onclick = () => psMenu(b, [
        ['Fiche du premier joueur', PSI.edit, () => openPlayer(A.pairs[id].p1)],
        ['Fiche du second joueur', PSI.edit, () => openPlayer(A.pairs[id].p2)],
        b.dataset.kind === 'wd' ? ['Réintégrer', PSI.undo, () => send('pair/withdraw', { id, value: false })]
          : ['Déclarer forfait', PSI.flag, () => { if (S.draw && S.draw.entrants.includes(id)) openReplaceModal(id); else send('pair/withdraw', { id, value: true }); }],
        ['Retirer', PSI.del, () => annulable('Paire retirée', 'pair/remove', { id }), true]
      ]));
    });
    $$('#tab-inscriptions .etat-vide [data-aller]').forEach(b => b.onclick = () => { const champ = $('#tab-inscriptions .pairform input'); if (champ) { champ.scrollIntoView({ block: 'center' }); champ.focus(); } });
    psInsTabs(sel);
    renderFictifs();
  }

  /* ---------- paires fictives : simulation d'un tirage (aucune trace réelle, clôture impossible tant qu'il en reste) ---------- */
  const FIC_IC = psIc('<circle cx="9" cy="8" r="3" stroke-dasharray="2 2.4"/><path d="M3 20c.6-3.4 3-5 6-5" stroke-dasharray="2 2.4"/><path d="M18 8v6M15 11h6"/>');
  const plur = (n, a, b) => (n > 1 ? b : a);
  function renderFictifs() {
    const btn = $('#btnFictifs'), out = $('#btnFictifsOut'), info = $('#ficInfo'); if (!btn) return;
    const n = E.fictifsMissing(S), nf = S.pairs.filter(E.isFictif).length, max = +S.tournament.maxPairs || 16;
    const inDraw = !!(S.draw && S.pairs.some(p => E.isFictif(p) && S.draw.entrants.includes(p.id)));
    btn.innerHTML = FIC_IC + '<span>Compléter avec des joueurs fictifs</span>';
    btn.disabled = !!S.draw || n === 0 || !!S.tournament.closed;
    btn.title = S.tournament.closed ? 'Tournoi clôturé' : S.draw ? 'Le tirage est fait : annulez-le pour compléter les inscriptions.' : n === 0 ? `Le tableau est déjà complet (${max} paires).` : `Ajoute ${n} ${plur(n, 'paire fictive', 'paires fictives')} sans toucher aux paires inscrites.`;
    out.hidden = !nf;
    out.innerHTML = FIC_IC + '<span>Retirer les joueurs fictifs</span>';
    out.disabled = inDraw || !!S.tournament.closed;
    out.title = inDraw ? 'Annulez d’abord le tirage (onglet Tirage), puis retirez-les.' : '';
    info.textContent = S.tournament.closed ? 'Tournoi clôturé.'
      : S.draw ? 'Tirage fait : on ne complète plus les inscriptions.' + (inDraw ? ' Des fictifs sont dans le tirage : annulez le tirage, retirez-les, puis refaites-le. Les vraies paires sont conservées.' : '')
      : n === 0 ? `Tableau complet (${max} paires).` + (nf ? ` ${nf} ${plur(nf, 'paire fictive', 'paires fictives')} : la clôture reste impossible tant qu’il en reste.` : '')
      : `Ajoute ${n} ${plur(n, 'paire fictive', 'paires fictives')} pour remplir le tableau (${max}) et simuler un tirage. Aucune trace réelle ; clôture impossible tant qu’il en reste.`;
  }
  $('#btnFictifs').onclick = () => {
    const n = E.fictifsMissing(S); if (S.draw || n === 0) return;
    annulable(`${n} ${plur(n, 'paire fictive ajoutée', 'paires fictives ajoutées')} (hors base de joueurs et classements)`, 'pairs/fictifs', {});
  };
  $('#btnFictifsOut').onclick = () => {
    const nf = S.pairs.filter(E.isFictif).length; if (!nf) return;
    annulable(`${nf} ${plur(nf, 'paire fictive retirée', 'paires fictives retirées')}`, 'pairs/fictifs/remove', {});
  };

  function openPairModal(id) {
    const p = A.pairs[id]; if (!p) return;
    openModal(() => `<span class="eyebrow">Paire</span><h3>Modifier la paire</h3>
      <form id="pf" class="form">
        ${[1, 2].map(n => { const pl = p['p' + n]; return `
          <label>NOM ${n}<input name="l${n}" value="${esc(pl.last)}"></label><label>Prénom ${n}<input name="f${n}" value="${esc(pl.first)}"></label>
          <label>Classement ${n}<input name="r${n}" value="${esc(pl.rank)}"></label><label>Licence ${n}<input name="i${n}" value="${esc(pl.licence)}"></label><label>Club ${n}<input name="k${n}" value="${esc(pl.club || '')}"></label><label>Téléphone ${n}<input name="t${n}" type="tel" inputmode="tel" value="${esc(telLisible((TELS[id] || [])[n - 1]))}"></label><label>E-mail ${n}<input name="m${n}" type="email" inputmode="email" value="${esc((MAILS[id] || [])[n - 1] || '')}"></label>`; }).join('')}
        <label>Date d'inscription<input type="datetime-local" name="date" value="${esc(p.registeredAt)}"></label>
        <label class="chk"><input type="checkbox" name="wc" ${p.wc ? 'checked' : ''}> Wild-card</label>
        <label class="span2">Note<input name="note" value="${esc(p.note)}"></label>
        <div class="span2 btns"><button class="accent">Enregistrer</button><button type="button" class="ghost" data-close>Annuler</button></div>
      </form>`, box => {
      $('#pf', box).onsubmit = e => {
        e.preventDefault(); const f = e.target;
        const pl = n => ({ last: f['l' + n].value.trim(), first: f['f' + n].value.trim(), rank: f['r' + n].value.trim(), licence: f['i' + n].value.trim(), club: f['k' + n].value.trim() });
        send('pair/update', { id, fields: { p1: pl(1), p2: pl(2), registeredAt: f.date.value, wc: f.wc.checked, note: f.note.value } });
        const tels = [f.t1.value.trim(), f.t2.value.trim()];
        const mails = [f.m1.value.trim(), f.m2.value.trim()];
        if (tels.join('|') !== [0, 1].map(i => telLisible((TELS[id] || [])[i])).join('|') || mails.join('|') !== [0, 1].map(i => (MAILS[id] || [])[i] || '').join('|')) { TELS[id] = tels.map(x => x.replace(/[^\d+]/g, '')); MAILS[id] = mails; send('pair/tel', { id, tels, mails }); }
        closeModal();
      };
    }, { static: true });
  }

  function openReplaceModal(id) {
    const sel = E.selection(S);
    openModal(() => `<span class="eyebrow">Forfait</span><h3>${esc(A.pairName(id, 'initial'))}</h3>
      <p>Cette paire est engagée dans le tirage. Choisissez :</p>
      <div class="form"><label class="span2">Remplacer par une paire de la liste d'attente (même place)
        <select id="rpSel">${sel.waiting.map(p => `<option value="${p.id}">${esc(A.pairName(p.id, 'initial'))} — poids ${E.weightLabel(p)}</option>`).join('') || '<option value="">Liste d\'attente vide</option>'}</select></label></div>
      <div class="btns"><button class="accent" id="rpGo" ${sel.waiting.length ? '' : 'disabled'}>Remplacer</button>
      <button class="ghost" id="rpWo">Garder et déclarer WO sur le match</button><button class="ghost" data-close>Annuler</button></div>`, box => {
      $('#rpGo', box).onclick = () => { send('draw/replace', { oldId: id, newId: $('#rpSel', box).value }); closeModal(); };
      $('#rpWo', box).onclick = () => { closeModal(); const m = S.matches.find(m => (R[m.id].A === id || R[m.id].B === id) && !['done', 'bye'].includes(R[m.id].state)); if (m) openMatchModal(m.id); };
    }, { static: true });
  }

  /* =====================================================================
     03 · CONVOCATIONS — étape 1 du tirage : qui vient à quelle heure, sans dévoiler les matchs
     ===================================================================== */
  const hFr = ts => A.hhmm(ts).replace(':', ' h ');
  const nomsPaire = id => { const p = S.pairs.find(x => x.id === id); return p ? [p.p1, p.p2].map(j => [j.first, (j.last || '').toUpperCase()].filter(Boolean).join(' ')).join(' / ') : '—'; };
  const triNoms = ids => ids.slice().sort((a, b) => nomsPaire(a).split(' ').slice(1).join(' ').localeCompare(nomsPaire(b).split(' ').slice(1).join(' '), 'fr'));
  // tout le 1er tour au premier créneau : le premier match peut tomber à la rotation suivante
  const aPartir = g => (S.convoc && S.convoc.mode === 'unique' && g.r === 0 ? 'à partir de ' : 'à ');
  function texteConvoc(g) {
    const t = S.tournament, jour = new Date(g.match).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return `${t.name || 'Tournoi'}${t.club ? ', ' + t.club : ''}, ${jour}\nConvocation à ${hFr(g.convoc)}, premier match prévu ${aPartir(g)}${hFr(g.match)} :\n` + triNoms(g.ids).map(id => '- ' + nomsPaire(id)).join('\n');
  }
  // téléphone connu : appeler, ou SMS déjà rédigé pour cette heure
  function telsPaire(id, g) {
    const p = S.pairs.find(x => x.id === id), l = TELS[id] || [], em = MAILS[id] || [], t = S.tournament;
    if (!p || !l.concat(em).some(Boolean)) return '';
    const msg = `${t.name || 'Tournoi'} : vous êtes convoqués à ${hFr(g.convoc)} (premier match prévu ${aPartir(g)}${hFr(g.match)}), ${new Date(g.match).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${t.club ? ', ' + t.club : ''}. Merci de confirmer votre présence.${t.ja ? ' ' + t.ja + ', juge-arbitre.' : ''}`;
    return '<span class="cv-tels">' + [p.p1, p.p2].map((j, i) => (l[i] || em[i] ? `<span>${esc(j.first || j.last)} ${l[i] ? `<a href="tel:${esc(l[i])}">${esc(telLisible(l[i]))}</a> <a class="cv-sms" href="sms:${esc(l[i])}?&body=${encodeURIComponent(msg)}">SMS</a>` : ''} ${em[i] ? `<a class="cv-sms" title="${esc(em[i])}" href="mailto:${esc(em[i])}?subject=${encodeURIComponent('Convocation · ' + (t.name || 'Tournoi'))}&body=${encodeURIComponent(msg)}">E-mail</a>` : ''}</span>` : '')).join('') + '</span>';
  }
  /* envoi groupé (10/12/2026) : un seul texte pour tous les convoqués, toutes les heures dedans.
     E-mail : brouillon Gmail (ou autre messagerie) avec les convoqués en copie cachée ; SMS : message groupé sur le téléphone.
     L'image ou le PDF des convocations s'ajoutent à la main. */
  const vivantsConvoc = C => S.convoc.entrants.filter(id => !C.forfaits.includes(id));
  const attenteTxt = g => (g.attente ? `Selon le tirage au sort, ${g.attente.nb} de ces ${g.ids.length} paires ne commenceront qu'au créneau suivant${g.attente.heures.length ? ' (vers ' + g.attente.heures.map(hFr).join(', ') + ')' : ''} : merci d'être tous présents à l'heure de convocation.` : '');
  function texteGroupe(C, court) {
    const t = S.tournament, g0 = C.groupes[0], jour = new Date(g0.match).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    const lieu = [t.club, t.address].filter(Boolean).join(', '), duree = `Durée moyenne d'un match : environ ${C.duree} min.`;
    if (court) {   // SMS : noms de famille, une ligne par heure
      return [`${t.name || 'Tournoi'}, ${jour}${t.club ? ', ' + t.club : ''}. Convocations :`]
        .concat(C.groupes.map(g => `${hFr(g.convoc)} (match ${aPartir(g)}${hFr(g.match)}) : ${triNoms(g.ids).map(id => A.pairName(id, 'last')).join(', ')}.${g.attente ? ' ' + attenteTxt(g) : ''}`))
        .concat([duree, 'Merci de confirmer votre présence.' + (t.ja ? ' ' + t.ja + ', juge-arbitre.' : '')]).join('\n');
    }
    return [`Bonjour,`, '', `Voici les convocations du tournoi ${t.name || ''}, ${jour}${lieu ? ', ' + lieu : ''}.`, '']
      .concat(C.groupes.flatMap(g => [`Convocation à ${hFr(g.convoc)}, premier match prévu ${aPartir(g)}${hFr(g.match)} :`].concat(triNoms(g.ids).map(id => '- ' + nomsPaire(id)), g.attente ? [attenteTxt(g)] : [], [''])))
      .concat([duree, '', 'Merci de confirmer votre présence en répondant à ce message.', '', 'Sportivement,', [t.ja, t.ja ? 'juge-arbitre' : ''].filter(Boolean).join(', ') + (t.jaPhone ? ' · ' + t.jaPhone : '')].filter(x => x != null)).join('\n').replace(/\n+$/, '');
  }
  function envoiMail(btn, C) {
    lireTels();
    const ct = E.contactsDe(vivantsConvoc(C).map(id => S.pairs.find(p => p.id === id)).filter(Boolean), TELS, MAILS), m = [...new Set(ct.map(x => x.mail).filter(Boolean))], sans = ct.filter(x => !x.mail).length;
    if (!m.length) return lireTels().then(() => A.toast(vivantsConvoc(C).some(id => (MAILS[id] || []).some(Boolean)) ? 'E-mails mis à jour : touchez à nouveau « E-mail à tous »' : 'Aucun e-mail enregistré pour les paires convoquées', 'err'));
    const su = 'Convocation · ' + (S.tournament.name || 'Tournoi'), corps = texteGroupe(C), info = `${m.length} destinataire${m.length > 1 ? 's' : ''} en copie cachée` + (sans ? `, ${sans} joueur${sans > 1 ? 's' : ''} sans e-mail` : '');
    const q = o => Object.keys(o).map(k => k + '=' + encodeURIComponent(o[k])).join('&');
    psMenu(btn, [
      ['Brouillon Gmail', MAIL_PIC, () => { window.open('https://mail.google.com/mail/?' + q({ view: 'cm', fs: 1, bcc: m.join(','), su, body: corps }), '_blank', 'noopener'); A.toast(info, 'ok'); }],
      ['Autre messagerie', MAIL_PIC, () => { location.href = 'mailto:?' + q({ bcc: m.join(','), subject: su, body: corps }); A.toast(info, 'ok'); }],
      ['Copier le texte', COORD_PIC, () => copier(corps, 'Texte copié')]
    ]);
  }
  function envoiSms(C) {
    lireTels();
    const ct = E.contactsDe(vivantsConvoc(C).map(id => S.pairs.find(p => p.id === id)).filter(Boolean), TELS, MAILS), n = [...new Set(ct.map(x => x.tel).filter(Boolean))], sans = ct.filter(x => !x.tel).length;
    if (!n.length) return lireTels().then(() => A.toast(vivantsConvoc(C).some(id => (TELS[id] || []).some(Boolean)) ? 'Téléphones mis à jour : touchez à nouveau « SMS groupé »' : 'Aucun téléphone enregistré pour les paires convoquées', 'err'));
    const corps = texteGroupe(C, true), info = `${n.length} numéro${n.length > 1 ? 's' : ''}` + (sans ? `, ${sans} joueur${sans > 1 ? 's' : ''} sans téléphone` : '');
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod|Macintosh/.test(ua)) location.href = 'sms:/open?addresses=' + n.join(',') + '&body=' + encodeURIComponent(corps);
    else if (/Android/.test(ua)) location.href = 'sms:' + n.join(',') + '?body=' + encodeURIComponent(corps);
    else return copier(n.join(', ') + '\n\n' + corps, `SMS groupé : à ouvrir depuis un téléphone. Numéros et texte copiés (${info})`);
    A.toast('SMS groupé · ' + info, 'ok');
  }
  /* coordonnées : e-mails à coller dans un message, fichier pour Google Contacts (puis WhatsApp) */
  const MAIL_PIC = psIc('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'), COORD_PIC = psIc('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>'), GOOGLE_PIC = psIc('<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>');
  function menuCoord(btn) {
    lireTels();   // au plus frais : le connecteur a pu les compléter depuis l'ouverture de la page
    const sel = E.selection(S), noms = { main: ['retenues', sel.main], wait: ['en attente', sel.waiting], tout: ['retenues et en attente', sel.main.concat(sel.waiting)] };
    const ctc = k => E.contactsDe(noms[k][1], TELS, MAILS);
    const mails = k => {
      const l = ctc(k), m = [...new Set(l.map(x => x.mail).filter(Boolean))], sans = l.filter(x => !x.mail).length;
      if (!m.length) return A.toast('Aucun e-mail enregistré', 'err');
      copier(m.join(', '), `${m.length} e-mail${m.length > 1 ? 's' : ''} copié${m.length > 1 ? 's' : ''}` + (sans ? `, ${sans} joueur${sans > 1 ? 's' : ''} sans e-mail` : ''));
    };
    const google = k => {
      const t = S.tournament, l = ctc(k).filter(x => x.tel || x.mail), sans = l.filter(x => !x.tel).length;
      if (!l.length) return A.toast('Aucun téléphone ni e-mail enregistré', 'err');
      const jour = /^\d{4}-\d\d-\d\d/.test(t.dateStart || '') ? ' ' + t.dateStart.slice(0, 10).split('-').reverse().join('/') : '';
      telecharger('google-contacts', E.googleCsv(l, (t.name || 'Tournoi') + jour));
      A.toast(`${l.length} contact${l.length > 1 ? 's' : ''} dans le fichier` + (sans ? `, ${sans} sans téléphone` : ''), 'ok');
    };
    const att = sel.waiting.length;
    psMenu(btn, [
      ['Copier les e-mails · paires retenues', COORD_PIC, () => mails('main')],
      att && ['Copier les e-mails · liste d’attente', COORD_PIC, () => mails('wait')],
      att && ['Copier les e-mails · tous', COORD_PIC, () => mails('tout')],
      ['Google Contacts · paires retenues', GOOGLE_PIC, () => google('main')],
      att && ['Google Contacts · liste d’attente', GOOGLE_PIC, () => google('wait')],
      att && ['Google Contacts · tous', GOOGLE_PIC, () => google('tout')]
    ]);
  }
  $('#insCoord').onclick = e => menuCoord(e.currentTarget);
  function copier(txt, ok) {
    const fin = () => A.toast(ok, 'ok');
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(fin, () => prompt('Copiez le texte :', txt));
    prompt('Copiez le texte :', txt);
  }
  /* suivi des convocations : à envoyer, envoyée, acceptée, présente (pointage), paire par paire ou sur une sélection */
  const CV_NOMS = { '': 'À envoyer', envoyee: 'Envoyée', acceptee: 'Acceptée', present: 'Présent' };
  const CV_K = ['envoyee', 'acceptee', 'present'];
  const cvTag = x => (x.change ? '<span class="tag pink">Heure changée</span>' : '') + `<span class="tag${x.etat ? ' cv-' + x.etat : ''}">${CV_NOMS[x.etat]}</span>`;
  const CV_PIC = { envoyee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>', get acceptee() { return PSI_COCHE; }, present: psIc('<circle cx="10" cy="7" r="4"/><path d="M3 21c0-4 3-6 7-6 1.5 0 2.8.3 3.9.8M15 19l2 2 4-4"/>') };
  /* trois boutons en bascule, comme l'appel d'une séance de /Dojo ; attr : la paire, le groupe ou toutes */
  const cvBtns = (attr, etat, nom) => `<span class="cv-b" role="group" aria-label="Convocation : ${esc(nom)}">${CV_K.map(k => `<button type="button" class="${etat === k ? 'on ' + k : ''}" ${attr} data-cvk="${k}" aria-pressed="${etat === k}" aria-label="${CV_NOMS[k]} : ${esc(nom)}">${CV_PIC[k]}<span>${CV_NOMS[k]}</span></button>`).join('')}</span>`;
  /* pointage joueur par joueur : un bouton par joueur, en plus du « Présent » de la paire */
  function cvJoueurs(id, x) {
    const p = S.pairs.find(y => y.id === id); if (!p) return '';
    return '<span class="cv-js" role="group" aria-label="Pointage des joueurs">' + [p.p1, p.p2].map((j, k) => {
      const nom = [j.first, j.last].filter(Boolean).join(' ') || 'Joueur ' + (k + 1), on = x.j[k];
      return `<button type="button" class="${on ? 'on' : ''}" data-cvj="${id}" data-j="${k}" aria-pressed="${on}" aria-label="${esc(nom)} : ${on ? 'présent' : 'pas encore là'}">${on ? PSI_COCHE : CV_PIC.present}<span>${esc(j.first || j.last || 'Joueur ' + (k + 1))}</span></button>`;
    }).join('') + '</span>';
  }
  /* état commun d'un ensemble de paires ('' si elles diffèrent) */
  const cvCommun = (C, ids) => (ids.length && ids.every(id => C.suivi[id].etat === C.suivi[ids[0]].etat) ? C.suivi[ids[0]].etat : '');
  /* en bascule : un appui met l'état du bouton, quel que soit l'état d'avant ; si toutes les paires l'ont déjà, il s'éteint
     (« À envoyer »). Heure changée : « Envoyée » note la relance au lieu d'éteindre. */
  const cvDeja = (x, k) => x.etat === k && !(k === 'envoyee' && x.change);
  function cvLot(ids, k) {
    const x = E.convocState(S).suivi, l = ids.filter(id => x[id]);
    if (l.length) send('convoc/suivi', { ids: l, etat: l.every(id => cvDeja(x[id], k)) ? '' : k });
  }
  function cvSuivant(id, k) {
    const x = E.convocState(S).suivi[id]; if (!x) return null;
    return cvDeja(x, k) ? '' : k;
  }
  let cvDrag = null;   // souris : maintenir un bouton et glisser sur les paires suivantes
  function cvPeindre() { $$('[data-cvp]', $('#convocPanel')).forEach(x => x.classList.toggle('sel', !!cvDrag && cvDrag.ids.length > 1 && cvDrag.ids.includes(x.dataset.cvp))); }
  function cvBrancher(el) {
    const l = $$('[data-cvp]', el), ids = l.map(x => x.dataset.cvp);
    l.forEach(x => { x.onpointerenter = e => {
      if (!cvDrag || !(e.buttons & 1)) return;
      const a = ids.indexOf(cvDrag.id), b = ids.indexOf(x.dataset.cvp); if (a < 0) return;
      cvDrag.ids = ids.slice(Math.min(a, b), Math.max(a, b) + 1); cvPeindre();
    }; });
    $$('[data-cvone]', el).forEach(b => {
      const id = b.dataset.cvone, k = b.dataset.cvk;
      b.onpointerdown = e => { if (e.pointerType === 'mouse' && !e.button) cvDrag = { id, ids: [id], etat: cvSuivant(id, k) }; };
      b.onclick = () => { const v = cvSuivant(id, k); if (v !== null) send('convoc/suivi', { ids: [id], etat: v }); };
    });
    $$('[data-cvj]', el).forEach(b => b.onclick = () => { const x = E.convocState(S).suivi[b.dataset.cvj]; if (x) send('convoc/joueur', { id: b.dataset.cvj, j: +b.dataset.j, v: !x.j[+b.dataset.j] }); });
    $$('[data-cvgrp]', el).forEach(b => b.onclick = () => cvLot($$('[data-cvp]', b.closest('.cvc')).map(x => x.dataset.cvp), b.dataset.cvk));
    $$('[data-cvall]', el).forEach(b => b.onclick = () => cvLot(ids, b.dataset.cvk));
  }
  addEventListener('pointerup', () => {
    const d = cvDrag; cvDrag = null; if (!d) return;
    cvPeindre();
    if (d.ids.length < 2 || d.etat === null) return;   // une seule paire : le clic suffit
    const x = E.convocState(S).suivi, l = d.ids.filter(id => x[id]);
    send('convoc/suivi', { ids: l, etat: d.etat });
  });
  addEventListener('pointercancel', () => { cvDrag = null; cvPeindre(); });
  function renderConvoc() {
    const el = $('#convocPanel'), C = E.convocState(S), D = S.draw;
    if (el.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName)) return;
    const enPoules = String(S.tournament.formula || 'tf').startsWith('poules');
    if (!C) {
      const non = enPoules ? E.convocPossible(S) : D ? 'Le tirage est déjà fait. Pour convoquer en deux étapes, annulez-le dans Tirage au sort.' : E.convocPossible(S);
      if (non) { el.innerHTML = psVide('Pas de convocations à préparer', esc(non), D || enPoules ? 'Aller au tirage' : 'Voir les inscriptions', D || enPoules ? 'tirage' : 'inscriptions'); return; }
      if (enPoules) {
        // poules : après le tirage, chaque paire à l'heure de son premier match de poule
        const a = E.apercuConvoc(S), avance = S.tournament.convocAvance == null ? 15 : +S.tournament.convocAvance;
        el.innerHTML = `<div class="card"><div class="row-between"><div><span class="eyebrow">Poules tirées</span><h3>Convocations des poules</h3></div>
          <label class="cv-av">Arriver avant le match (min)<input type="number" min="0" max="180" step="5" id="cvAv" value="${avance}"></label></div>
          <div class="plan" style="margin-bottom:18px"><span><b>${a ? a.n : 0}</b>paires</span><span><b>${S.courts.length}</b>terrain${S.courts.length > 1 ? 's' : ''}</span><span><b>${a ? a.groupes.length : 0}</b>horaire${a && a.groupes.length > 1 ? 's' : ''}</span></div>
          <div class="cvg">${(a ? a.groupes : []).map(g => `<div class="cvg-b"><small>Rotation ${g.r + 1}</small><b>${hFr(g.match - avance * 60000)}</b><span class="ps-nb">convocation de ${g.nb} paire${g.nb > 1 ? 's' : ''}</span><span>premier match de poule à ${hFr(g.match)}</span></div>`).join('')}</div>
          <div class="alert info">Chaque paire est convoquée à l’heure de son premier match de poule, moins l’avance choisie. Si la programmation change ensuite, les paires dont l’heure bouge apparaissent « à relancer ».</div>
          <div class="btns"><button class="accent big" id="cvGo">Préparer les convocations</button></div></div>`;
        $('#cvAv').onchange = e => { const v = +e.target.value; e.target.blur(); send('convoc/avance', { min: v }); };
        $('#cvGo').onclick = () => send('convoc/prepare', {});
        return;
      }
      const a = E.apercuConvoc(S), avance = S.tournament.convocAvance == null ? 15 : +S.tournament.convocAvance;
      el.innerHTML = `<div class="card">${psSteps(1)}<div class="row-between"><div><span class="eyebrow">Étape 1 du tirage</span><h3>Valider l’effectif</h3></div>
        <label class="cv-av">Arriver avant le match (min)<input type="number" min="0" max="180" step="5" id="cvAv" value="${avance}"></label></div>
        <div class="plan" style="margin-bottom:18px"><span><b>${a ? a.n : 0}</b>paires retenues</span><span><b>${S.courts.length}</b>terrain${S.courts.length > 1 ? 's' : ''}</span><span><b>${esc(S.tournament.formatMain || '')}</b>format</span></div>
        <p class="muted small">${a && a.scenario ? `Scénario ${a.scenario.n} paires, ${a.scenario.terrains} terrains, format ${a.scenario.format}.` : 'Aucun scénario pour ce nombre de paires, de terrains et ce format : horaires de l’ordre standard.'}</p>
        ${a && a.doute ? `<div class="seg cv-mode" role="radiogroup" aria-label="Mode de convocation">${[['rotation', 'Convoquer par rotation'], ['unique', 'Tout le 1er tour au premier créneau']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${a.mode === k}" aria-selected="${a.mode === k}" data-cvmode="${k}">${l}</button>`).join('')}</div>` : ''}
        <div class="cvg">${(a ? a.groupes : []).map(g => `<div class="cvg-b"><small>Rotation ${g.r + 1}</small><b>${hFr(g.match - avance * 60000)}</b><span class="ps-nb">convocation de ${g.nb} paire${g.nb > 1 ? 's' : ''}</span><span>${a.mode === 'unique' && g.r === 0 ? 'tout le 1er tour · premier match à ' + hFr(g.match) + ' ou à la rotation suivante' : 'match à ' + hFr(g.match)}</span></div>`).join('')}</div>
        <div class="alert info">${a && a.mode === 'unique' ? 'Toutes les paires du 1er tour sont convoquées au premier créneau : celles que le tirage placera en rotation suivante attendent sur place. Les paires sûres de commencer plus tard gardent leur heure.' : 'Dans chaque chapeau, le hasard répartit les paires entre ces horaires.'} Personne ne sait encore qui joue contre qui : les paires seront placées dans le tableau à l’étape 2, dans Tirage au sort. Vérifiez avant l’effectif, les terrains, le format et la durée prévue des matchs.</div>
        <div class="btns"><button class="accent big" id="cvGo">Valider l’effectif et tirer les horaires</button></div></div>`;
      $('#cvAv').onchange = e => { const v = +e.target.value; e.target.blur(); send('convoc/avance', { min: v }); };
      $$('[data-cvmode]', el).forEach(b => b.onclick = () => send('convoc/mode', { mode: b.dataset.cvmode }));
      $('#cvGo').onclick = () => send('convoc/prepare', {});
      return;
    }
    const att = E.selection(S).waiting;
    const vivantes = S.convoc.entrants.filter(id => !C.forfaits.includes(id)), nbEtat = k => vivantes.filter(id => C.suivi[id].etat === k).length;
    // heure changée (paires ajoutées, durée, terrains…) : la liste de celles à prévenir à nouveau, ancienne → nouvelle heure
    const grDe = id => C.groupes.find(g => g.ids.includes(id));
    const aRelancer = vivantes.filter(id => C.suivi[id].change);
    const relance = aRelancer.length ? `<div class="alert warn cv-rel"><b>${aRelancer.length} paire${aRelancer.length > 1 ? 's' : ''} à relancer : l’heure de convocation a changé.</b> Une fois prévenue, touchez « Envoyée ».<ul>${triNoms(aRelancer).map(id => `<li><span>${esc(nomsPaire(id))}</span><span>${C.suivi[id].heure ? hFr(C.suivi[id].heure) + ' → ' : ''}<b>${grDe(id) ? hFr(grDe(id).convoc) : ''}</b></span></li>`).join('')}</ul></div>` : '';
    // liste d'attente : on peut encore ajouter des paires tant que le tirage n'est pas fait
    const ajout = !D && att.length && !C.perime ? `<div class="cv-att"><div class="row-between"><h4>Liste d’attente · ${att.length} paire${att.length > 1 ? 's' : ''}</h4>${att.length > 1 ? '<button type="button" class="ghost" data-cvadd="*">Ajouter toutes</button>' : ''}</div>
        <p class="muted small">Ajouter une paire recalcule les horaires : les paires déjà convoquées gardent leur heure quand c’est possible, sinon elles apparaissent « à relancer ».</p>
        <ul>${att.map(p => `<li><span>${esc(nomsPaire(p.id))}</span><button type="button" data-cvadd="${p.id}">${psIc('<path d="M12 5v14M5 12h14"/>')}Ajouter aux convocations</button></li>`).join('')}</ul></div>` : '';
    const alertes = (C.perime ? '<div class="alert err">Le scénario, les terrains ou les formats ont changé depuis la validation : les horaires ne correspondent plus. Refaites les convocations.</div>' : '')
      + (D ? '' : C.forfaits.map(id => `<div class="alert warn cv-ff"><span>${esc(nomsPaire(id))} : forfait.${att.length ? ' La remplaçante prend sa place et son horaire.' : ' Liste d’attente vide : sans remplaçante, refaites les convocations avec le nouvel effectif.'}</span>${att.length ? `<label>Remplacer par<select data-cvrep="${id}"><option value="">Choisir…</option>${att.map(p => `<option value="${p.id}">${esc(nomsPaire(p.id))}</option>`).join('')}</select></label>` : ''}</div>`).join(''));
    el.innerHTML = `<div class="card"><div class="row-between"><div><span class="eyebrow">${C.poules ? "Convocations des poules" : "Étape 1 du tirage · effectif validé"}</span><h3>${C.n} paires, ${C.groupes.length} convocation${C.groupes.length > 1 ? 's' : ''}</h3></div>
        <label class="cv-av">Arriver avant le match (min)<input type="number" min="0" max="180" step="5" id="cvAv" value="${C.avance}"></label></div>
      ${alertes}${relance}${ajout}
      ${C.groupes.length ? `<div class="cv-bar"><div><b>${nbEtat('envoyee') + nbEtat('acceptee') + nbEtat('present')} / ${vivantes.length}</b> envoyées · <b>${nbEtat('acceptee') + nbEtat('present')} / ${vivantes.length}</b> acceptées · <b>${nbEtat('present')} / ${vivantes.length}</b> présentes · <b>${vivantes.reduce((n, id) => n + C.suivi[id].j.filter(Boolean).length, 0)} / ${2 * vivantes.length}</b> joueurs là<small class="cv-aide">Souris : maintenez un bouton et glissez pour noter plusieurs paires</small></div>
        <div class="cv-tt"><b>Toutes</b>${cvBtns('data-cvall', cvCommun(C, vivantes), 'toutes les paires')}</div></div>` : ''}
      <div class="cvl">${C.groupes.map(g => {
        const viv = g.ids.filter(id => !C.forfaits.includes(id)), pres = viv.filter(id => C.suivi[id].etat === 'present').length, ok = pres + viv.filter(id => C.suivi[id].etat === 'acceptee').length, env = viv.filter(id => C.suivi[id].etat).length;
        const etiq = pres ? [pres === viv.length ? ' cv-present' : '', `${pres} / ${viv.length} présente${pres > 1 ? 's' : ''}`] : ok ? [ok === viv.length ? ' cv-acceptee' : '', `${ok} / ${viv.length} acceptée${ok > 1 ? 's' : ''}`] : ['', `${env} / ${viv.length} envoyée${env > 1 ? 's' : ''}`];
        return `<section class="cvc"><div class="cvc-h"><div><b>${hFr(g.convoc)}</b><span>${C.mode === 'unique' && g.r === 0 ? 'tout le 1er tour · premier match à ' + hFr(g.match) + ' ou à la rotation suivante' : 'premier match à ' + hFr(g.match) + ' · rotation ' + (g.r + 1)} · ${g.ids.length} paires</span></div>
          <span class="tag${etiq[0]}">${etiq[1]}</span></div>
          <div class="cv-tt"><b>Tout le groupe</b>${cvBtns('data-cvgrp', cvCommun(C, viv), 'groupe de ' + hFr(g.convoc))}</div>
          <ul>${triNoms(g.ids).map(id => (C.forfaits.includes(id) ? `<li>${esc(nomsPaire(id))} <span class="tag">Forfait</span></li>` : `<li class="cv-p" data-cvp="${id}"><div class="cv-n">${esc(nomsPaire(id))}${C.suivi[id].change ? ' <span class="tag pink">Heure changée</span>' : ''}${telsPaire(id, g)}${cvJoueurs(id, C.suivi[id])}</div>${cvBtns(`data-cvone="${id}"`, C.suivi[id].etat, nomsPaire(id))}</li>`)).join('')}</ul>
          <div class="btns"><button type="button" data-cvcop="${g.r}">Copier le message</button></div></section>`;
      }).join('')}</div>
      <div class="btns">${D ? '' : '<button class="accent" id="cvTir">Étape 2 : tirage au sort</button>'}${C.groupes.length ? '<button type="button" id="cvMail">E-mail à tous</button><button type="button" id="cvSms">SMS groupé</button>' : ''}<button type="button" id="cvTout">Copier toutes les convocations</button><button type="button" id="cvCoord">E-mails et contacts</button><button type="button" id="cvPdf">PDF</button><button type="button" id="cvPoint">Feuille de pointage</button>${D && !C.poules ? '' : `<button class="ghost" id="cvX">${C.poules ? "Annuler les convocations" : "Refaire les convocations"}</button>`}</div></div>`;
    $$('[data-cvadd]', el).forEach(b => b.onclick = () => {
      const ids = b.dataset.cvadd === '*' ? att.map(p => p.id) : [b.dataset.cvadd];
      send('convoc/ajouter', { ids });
    });
    $('#cvPoint').onclick = () => window.open(A.page + '/print?doc=pointage', 'padelja-print', 'popup,width=1100,height=800');
    $('#cvAv').onchange = e => { const v = +e.target.value; e.target.blur(); send('convoc/avance', { min: v }); };
    $$('[data-cvrep]', el).forEach(s => s.onchange = () => { const v = s.value; s.blur(); if (v) send('convoc/replace', { oldId: s.dataset.cvrep, newId: v }); });
    const gr = r => C.groupes.find(g => g.r === +r);
    $$('[data-cvcop]', el).forEach(b => b.onclick = () => copier(texteConvoc(gr(b.dataset.cvcop)), 'Message copié'));
    if (C.groupes.length) cvBrancher(el);
    if ($('#cvMail')) { $('#cvMail').onclick = e => envoiMail(e.currentTarget, C); $('#cvSms').onclick = () => envoiSms(C); }
    $('#cvTout').onclick = () => copier(C.groupes.map(texteConvoc).join('\n\n'), 'Convocations copiées');
    $('#cvCoord').onclick = e => menuCoord(e.currentTarget);
    $('#cvPdf').onclick = () => window.open(A.page + '/print?doc=convocations', 'padelja-print', 'popup,width=1100,height=800');
    if ($('#cvTir')) $('#cvTir').onclick = () => setTab('tirage');
    if ($('#cvX')) $('#cvX').onclick = () => annulable('Convocations annulées : il faudra reconvoquer', 'convoc/reset', {});
  }

  /* =====================================================================
     04 · TIRAGE AU SORT (cartes)
     ===================================================================== */
  let drawBuf = '';
  // la carte se retourne tout de suite, l'enregistrement suit derrière
  // pendant la révélation de la dernière carte d'un chapeau, le chapeau suivant n'est pas encore à l'écran
  const tirer = n => { const ps = A.potState(); if (ps && ps.linger) return; const c = E.currentPot(S.draw), k = c && c.pot.cards.find(x => x.n === +n); if (k && k.pos == null) A.sendFast('draw/flip', { n: +n, pot: c.session.key + ':' + c.index }); };
  let psDrawSel = null;
  function renderTirage() {
    const P = E.plan(S), D = S.draw, el = $('#drawPanel');
    if (!D) {
      const seedOpts = []; for (let s = 1; s <= (P.tfSize || 2) / 2; s *= 2) seedOpts.push(s);
      const def = P.formula === 'qualif_tf' ? Math.min(E.defaultSeeds(P.tfEntrants), P.direct) : E.defaultSeeds(P.N);
      const cv = E.convocState(S);
      const cvBloque = cv && (cv.perime ? 'Le scénario, les terrains ou les formats ont changé depuis les convocations : refaites-les.' : cv.forfaits.length ? 'Une paire convoquée est forfait : remplacez-la dans Convocations, ou refaites les convocations.' : '');
      const showSeeds = !cv && (P.formula === 'tf' || P.formula === 'qualif_tf');
      el.innerHTML = `<div class="card">${cv ? psSteps(2) : ''}
        <span class="eyebrow">${esc(E.FORMULAS[P.formula])}</span><h3>${cv ? 'Étape 2 : placer les paires dans le tableau' : 'Préparer le tirage'}</h3>
        ${cv ? `<p class="muted small">Les horaires sont déjà tirés (Convocations). Ici, chaque paire est placée dans le tableau à l’intérieur de son chapeau et de sa rotation : son heure ne change pas.</p>` : P.formula === 'tf' ? '<p class="muted small">Pour convoquer les paires à l’avance sans dévoiler les matchs, passez d’abord par Convocations. Sinon, tout le tirage se fait ici.</p>' : ''}
        ${cvBloque ? `<div class="alert warn">${esc(cvBloque)}</div>` : ''}
        <div class="plan" style="margin-bottom:18px">${planChips(P)}</div>
        <div class="form">
          <label>Méthode<select id="dMethod"><option value="physical">Tirage réel : cartes numérotées</option><option value="auto">Tirage par l'ordinateur</option></select></label>
          ${showSeeds ? `<label>Têtes de série au tableau final<select id="seeds">${seedOpts.map(s => `<option ${s === def ? 'selected' : ''} value="${s}">${s}${s === def ? ' (règle FFT)' : ''}</option>`).join('')}</select></label>` : '<span></span>'}
        </div>
        <div class="alert info" style="margin-top:14px">
          <b>Tirage réel :</b> pour chaque chapeau, des cartes numérotées apparaissent face cachée. Le logiciel a associé au hasard chaque numéro à une paire du chapeau.
          Tirez un numéro dans la vraie vie (papier, balle…), puis cliquez sur la carte ou tapez son numéro au pavé numérique : elle se retourne et la paire prend la place suivante du chapeau.
          <br><b>Tirage par l'ordinateur :</b> les mêmes cartes se retournent seules, une à une, avec la révélation à l'écran et sur la TV.
          ${P.formula.startsWith('poules') && S.tournament.pouleMethod === 'serpentin' ? '<br><b>Poules en serpentin :</b> le placement est imposé ; en tirage réel il n\'y a pas de cartes, par l\'ordinateur les paires sont révélées une à une dans leur poule.' : ''}
        </div>
        <div class="btns"><button class="accent big" id="doDraw" ${P.N < 2 || cvBloque ? 'disabled' : ''}>Lancer le tirage</button></div>
      </div>`;
      $('#doDraw').onclick = () => {
        const method = $('#dMethod').value, seeds = $('#seeds') ? +$('#seeds').value : undefined;
        // tirage par l'ordinateur : les mêmes cartes que le tirage réel, retournées seules une à une (le spectacle reste, 21/12/2026)
        send('draw/prepare', method === 'auto' ? { method, seeds, spectacle: true } : { method, seeds }).then(() => send('display/set', { tv: 'draw', rotate: false }));
      };
      return;
    }
    const ps = A.potState();
    // dernière carte d'un chapeau : son chapeau reste affiché le temps de la révélation
    const cur = (ps && ps.linger ? ps : null) || E.currentPot(D);
    const started = S.matches.some(m => m.points.length || m.status !== 'pending');
    if (!cur) {
      // tirage terminé (maquette, écran 2) : intercalaires par étape (poules, qualifications, tableau final), poules côte à côte avec les têtes de série,
      // à droite les réglages et la liste des têtes de série
      if (!D.sessions.some(s => s.key === psDrawSel)) psDrawSel = D.sessions[0] && D.sessions[0].key;
      const seeds = E.selection(S).main.filter(p => A.seedOf(p.id)).sort((a, b) => A.seedOf(a.id) - A.seedOf(b.id));
      el.innerHTML = `<div class="ps-bento"><div class="ps-bmain">
        ${D.sessions.length > 1 ? `<div class="r-itabs ps-itabs" role="tablist">${D.sessions.map(s => `<button type="button" role="tab" data-ss="${s.key}" aria-selected="${s.key === psDrawSel}">${s.kind === 'poules' ? 'Poules · ' + s.letters.length : esc(s.label)}</button>`).join('')}</div>` : ''}
        <section class="card ps-drawres"><div class="row-between"><span class="muted">Tirage terminé${S.draw.at ? ' le ' + new Date(S.draw.at).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''}</span><span class="tag ps-valid">Tirage validé</span></div>
          ${sessionsPreview(D, D.sessions.length > 1 ? psDrawSel : null)}
          <div class="btns"><button class="accent" id="goTab">Voir les tableaux</button><button id="tvDraw">Récapitulatif sur la TV</button>
            <button id="drawReset" ${started ? 'disabled title="Des matchs ont commencé"' : ''}>Annuler le tirage</button></div></section></div>
        <aside class="ps-bside">
          <section class="card"><h3>${psIc('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>')}Réglages du tirage</h3>
            <p class="muted small">${esc(E.FORMULAS[S.draw.formula || S.tournament.formula] || '')}${S.tournament.pouleMethod && String(S.draw.formula || '').startsWith('poules') ? ' · ' + (S.tournament.pouleMethod === 'serpentin' ? 'poules en serpentin (placement imposé)' : 'poules par rang (tirage)') : ''}</p>
            <p class="muted small">Pour changer ces réglages, annulez le tirage puis modifiez la formule dans la fiche du tournoi.</p></section>
          <section class="card"><h3>${psIc('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>')}Têtes de série</h3>
            <div class="ps-seeds">${seeds.map(p => `<div class="ps-seed"><span class="r-pastille r-pastille--rose">${A.seedOf(p.id)}</span><span>${esc(A.pairName(p.id, 'last'))}</span><b>${E.weightLabel(p)}</b></div>`).join('') || '<p class="muted small">Aucune tête de série.</p>'}</div></section>
        </aside></div>`;
      $$('[data-ss]', el).forEach(b => b.onclick = () => { psDrawSel = b.dataset.ss; renderTirage(); });
      $('#goTab').onclick = () => setTab('tableaux');
      $('#tvDraw').onclick = () => send('display/set', { tv: 'draw', rotate: false });
      $('#drawReset').onclick = () => annulable('Tirage et matchs effacés', 'draw/reset');
      return;
    }
    const { session, pot } = cur;
    const left = pot.cards.length - pot.next;
    if (!$('#potZone')) {
      el.innerHTML = `<div class="draw-live"><div class="card">
          <div class="pot-head"><div><span class="eyebrow" id="potSess"></span><h3 id="potLabel"></h3><div class="muted" id="potHint"></div></div>
            <div class="btns" style="margin:0"><button class="ghost" id="flipRand" title="L'ordinateur choisit une carte">Carte au hasard</button><button class="ghost" id="drawAuto">Terminer par l'ordinateur</button></div></div>
          <div class="pot-zone" id="potZone"></div>
          <div class="dbuffer" id="dBuf"></div>
          <p class="muted small" style="text-align:center">Cliquez sur la carte tirée ou tapez son numéro (pavé numérique). Plusieurs chiffres : tapez-les à la suite, puis Entrée.</p>
          <div class="btns"><button class="ghost" id="tvDraw">Afficher sur la TV</button><button class="ghost danger" id="drawReset">Annuler le tirage</button></div>
        </div>
        <div class="card"><span class="eyebrow">Tirage au sort</span><h3>Progression</h3><ul class="pots" id="potList"></ul><div id="drawPrev" style="margin-top:16px"></div></div></div>`;
      $('#flipRand').onclick = () => { const c = E.currentPot(S.draw); if (!c) return; const l = c.pot.cards.filter(x => x.pos == null); tirer(l[Math.floor(Math.random() * l.length)].n); };
      $('#drawAuto').onclick = () => annulable('Cartes restantes tirées par l’ordinateur', 'draw/auto');
      $('#tvDraw').onclick = () => send('display/set', { tv: 'draw', rotate: false });
      $('#drawReset').onclick = () => annulable('Tirage effacé', 'draw/reset');
    }
    $('#potSess').textContent = `${session.label} · ${D.sessions.length > 1 ? 'étape ' + (D.sessions.indexOf(session) + 1) + '/' + D.sessions.length : ''}`;
    $('#potLabel').innerHTML = `<span class="band lime">${esc(pot.label)}</span>`;
    $('#potHint').textContent = `${pot.hint ? pot.hint + ' · ' : ''}${left} carte${left > 1 ? 's' : ''} à retourner`;
    const zone = $('#potZone');
    A.renderPot(zone, { width: zone.clientWidth - 20 || 700, maxW: 150, onFlip: n => tirer(n), onRefresh: () => tab === 'tirage' && render() });
    $('#dBuf').textContent = drawBuf ? 'Carte n° ' + drawBuf + '…' : '';
    $('#potList').innerHTML = D.sessions.map(s => s.pots.map(p => {
      const st = p.next >= p.cards.length ? 'done' : p === pot ? 'cur' : '';
      return `<li class="${st}"><span>${esc(D.sessions.length > 1 ? s.label + ' · ' : '')}${esc(p.label)}</span><span>${p.next}/${p.cards.length}</span></li>`;
    }).join('')).join('');
    $('#drawPrev').innerHTML = sessionsPreview(D, session.key);
    autoCarte();
  }
  /* tirage par l'ordinateur : une carte au hasard toutes les quelques secondes, après la révélation de la précédente */
  let autoT = null;
  function autoCarte() {
    if (autoT || !S.draw || S.draw.method !== 'auto' || tab !== 'tirage') return;
    autoT = setTimeout(() => {
      autoT = null;
      const ps = A.potState(), c = E.currentPot(S.draw);
      if (!c || tab !== 'tirage') return;
      if (ps && ps.linger) { autoCarte(); return; }
      const l = c.pot.cards.filter(x => x.pos == null);
      if (l.length) tirer(l[Math.floor(Math.random() * l.length)].n);
    }, 2600);
  }

  function sessionsPreview(D, only) {
    return D.sessions.filter(s => !only || s.key === only).map(s => {
      const lastPos = D.last && D.last.session === s.key ? String(D.last.pos) : null;
      if (s.kind === 'poules') {
        return `<h4>${esc(s.label)}</h4><div class="pgrid">${s.letters.map((L, i) => `<div><div class="ps-ph"><b>Poule ${L}</b><small>Poids</small></div>${Array.from({ length: s.sizes[i] }, (_, r) => {
          const tk = s.fill[`${L}:${r}`], pp = tk && A.pairs[tk], ts = tk && A.seedOf(tk);
          return `<p class="ps-pr${tk ? '' : ' empty'}${ts ? ' ts1' : ''}"><i>${r + 1}</i><span>${tk ? esc(A.pairName(tk, 'last')) : '—'}${ts ? '<span class="tag ps-ts">TS</span>' : ''}</span><b>${pp ? (E.weightLabel(pp)) : ''}</b></p>`; }).join('')}</div>`).join('')}</div>`;
      }
      return `<h4>${esc(s.label)} · ${s.size} places</h4><div class="lines">${E.sessionSlots(s).map((tk, i) => {
        const ts = tk && A.seedOf(tk);
        return `<div class="${tk === 'BYE' ? 'bye' : ''} ${lastPos === String(i) ? 'new' : ''}"><b>${i + 1}</b><span>${tk ? (ts ? `<span class="ts">${ts}</span>` : '') + esc(A.pairName(tk, 'last')) : '<span class="muted">—</span>'}</span></div>`;
      }).join('')}</div>`;
    }).join('');
  }

  const drawKeys = A.cardKeys(() => { const c = E.currentPot(S.draw); return c ? c.pot.cards.length : 0; },
    n => tirer(n), b => { drawBuf = b; const d = $('#dBuf'); if (d) d.textContent = b ? 'Carte n° ' + b + '…' : ''; });

  /* =====================================================================
     04 · TABLEAUX
     ===================================================================== */
  function matchMini(m) {
    const r = R[m.id], sc = r.score;
    const row = side => {
      const id = r[side];
      const w = r.winner && r.winner === id && id !== 'BYE';
      const sets = sc ? sc.sets.map(s => `<i class="${s.w === side ? 'w' : ''}">${s.stb ? s.stb[side] : s[side]}</i>`).join('') : '';
      const cur = r.state === 'live' && sc && !sc.manual ? `<i class="cur">${sc.mode === 'game' ? sc.games[side] : sc.points[side]}</i>` : '';
      const ts = m.phase === 'TF' ? A.seedOf(id) : null;
      return `<div class="mrow ${w ? 'win' : ''} ${id === 'BYE' ? 'bye' : ''}">${ts ? `<span class="ts">${ts}</span>` : ''}<span class="nm">${esc(A.sideName(m, side))}</span><span class="sc">${r.woTeam === side ? '<i>WO</i>' : ''}${sets}${cur}</span></div>`;
    };
    if (r.staticBye && r.state !== 'waiting') return `<div class="mm bye-m">${row(r.A === 'BYE' ? 'B' : 'A')}<div class="mrow bye"><span class="nm">Exempt</span></div></div>`;
    return `<div class="mm st-${r.state}" data-m="${m.id}"><div class="mhead"><span>M${m.num}</span><span>${m.court ? esc(A.courtName(m.court)) : ''}</span><span>${r.fk}</span></div>${row('A')}${row('B')}</div>`;
  }

  function bracketCols(list) {
    const sizes = [...new Set(list.map(m => m.size))].sort((a, b) => b - a);
    return sizes.map(sz => {
      const ms = list.filter(m => m.size === sz).sort((a, b) => a.idx - b.idx);
      const title = ms[0].phase === 'Q' ? (ms[0].qfinal ? 'Tour décisif' : 'Tour ' + ms[0].depth) : E.ROUND_NAMES[sz];
      return `<div class="bcol"><h4>${title}</h4><div class="bcol-in">${ms.map(matchMini).join('')}</div></div>`;
    }).join('');
  }

  /* classement en temps réel : blocs de places qui se scindent au fil des tours */
  const ptsTxt = g => (g.ptsHi == null ? '' : g.exact || g.ptsHi === g.ptsLo ? `${g.ptsHi} pts` : `${g.ptsLo} à ${g.ptsHi} pts`);
  function rankBlocks(LS) {
    return LS.groups.map(g => `<div class="rk-block ${g.exact ? 'exact' : ''} ${g.lo === 1 && g.exact ? 'p1' : ''}">
      <div class="rk-h"><b>${g.exact ? g.lo + (g.lo === 1 ? 'er' : 'e') : `Places ${g.lo} – ${g.hi}`}</b><span>${ptsTxt(g)}</span></div>
      ${g.pairs.map(p => `<div class="rk-p">${esc(A.pairName(p, 'initial'))}</div>`).join('')}</div>`).join('');
  }

  function renderTableaux() {
    const has = !!(S.draw && S.draw.built);
    // poules
    $('#tabPoules').innerHTML = has && S.poules.length ? `<div class="card"><span class="eyebrow">Phase de poules</span><h3>Poules</h3><div class="poules-ed">${S.poules.map(P => {
      const st = E.pouleStandings(S, R, P.id);
      const k = S.draw.formula === 'poules_tf' && !P.conso ? (+S.tournament.pouleQualif || 2) : 0;
      const ms = S.matches.filter(m => m.phase === 'P' && m.poule === P.id).sort((a, b) => a.depth - b.depth || a.idx - b.idx);
      return `<div data-pp="${P.id}"><h4>${E.pouleLabel(P)} ${st.complete ? '<span class="tag lime">Terminée</span>' : ''}</h4>
        <table class="tbl ptab"><thead><tr><th>#</th><th>Paire</th><th>J</th><th>V</th><th>Pts</th><th>Sets</th><th>Jeux</th></tr></thead><tbody>
        ${st.rows.map(x => `<tr class="${x.rank <= k ? 'q' : ''}"><td class="rank">${x.rank}</td><td>${esc(A.pairName(x.pair, 'initial'))}</td><td>${x.played}</td><td>${x.won}</td><td class="pts">${x.pts}</td><td>${x.sw - x.sl >= 0 ? '+' : ''}${x.sw - x.sl}</td><td>${x.gw - x.gl >= 0 ? '+' : ''}${x.gw - x.gl}</td></tr>`).join('')}
        </tbody></table><div class="pmatches">${ms.map(matchMini).join('')}</div></div>`;
    }).join('')}</div></div>` : '';
    const q = has ? S.matches.filter(m => m.phase === 'Q') : [];
    $('#cardQualif').hidden = !q.length;
    $('#qualifEd').innerHTML = bracketCols(q);
    const main = has ? S.matches.filter(m => m.phase === 'TF' && m.a === 1) : [];
    $('#cardTf').hidden = has && !main.length;
    $('#bracketEd').innerHTML = has ? bracketCols(main) : (psFantome('tableau') + '<p class="muted">Les tableaux apparaîtront après le tirage au sort.</p>');
    const LS = has ? E.liveStandings(S, R) : { groups: [] };
    $('#liveRank').hidden = !LS.groups.length;
    $('#liveRankEd').innerHTML = rankBlocks(LS);
    const cls = has ? S.matches.filter(m => m.phase === 'TF' && m.a !== 1) : [];
    $('#classCard').hidden = !cls.length;
    const groups = {};
    cls.forEach(m => { const k = m.a + '-' + (m.a + m.size - 1); (groups[k] = groups[k] || []).push(m); });
    $('#classEd').innerHTML = Object.keys(groups).sort((a, b) => parseInt(a) - parseInt(b) || parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]))
      .map(k => `<div class="cgroup"><h4>${E.matchLabel(groups[k][0])}</h4>${groups[k].sort((a, b) => a.idx - b.idx).map(matchMini).join('')}</div>`).join('');
    $$('#tab-tableaux [data-m]').forEach(el => el.onclick = () => openMatchModal(el.dataset.m));
    psTabTabs(has, q, main, cls, LS);
  }
  /* intercalaires des Tableaux (finition 8) : Poule A… Qualifications, Tableau final, Classement, Points FFT ; une seule partie affichée */
  let psTabSel = null;
  function psTabTabs(has, q, main, cls, LS) {
    const sec = $('#tab-tableaux');
    let it = $('#psTabTabs');
    if (!it) { it = document.createElement('div'); it.className = 'r-itabs ps-itabs'; it.id = 'psTabTabs'; it.setAttribute('role', 'tablist'); $('#tabPoules').before(it);
      it.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { psTabSel = b.dataset.t; renderTableaux(); } }); }
    const tabs = (has ? S.poules : []).map(P => ['P' + P.id, E.pouleLabel(P)]);
    if (q.length) tabs.push(['Q', 'Qualifications']);
    if (main.length) tabs.push(['TF', 'Tableau final']);
    if (cls.length) tabs.push(['CL', 'Classement']);
    if (LS.groups.length) tabs.push(['RK', 'Points FFT']);
    const parts = { Q: '#cardQualif', TF: '#cardTf', CL: '#classCard', RK: '#liveRank' };
    sec.classList.toggle('ps-tabbed', tabs.length > 1);
    if (tabs.length < 2) { it.hidden = true; $$('[data-pp]', sec).forEach(d => { d.hidden = false; }); return; }
    if (!tabs.some(t => t[0] === psTabSel)) {
      // par défaut : le tableau final dès que les poules sont jouées ou qu'il a commencé, sinon la première partie
      const tfOn = main.some(m => R[m.id] && R[m.id].state !== 'waiting');
      psTabSel = tfOn && main.length ? 'TF' : tabs[0][0];
    }
    it.hidden = false;
    it.innerHTML = tabs.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === psTabSel}">${l}</button>`).join('');
    const pc = $('#tabPoules > .card'); if (pc) pc.hidden = psTabSel[0] !== 'P';
    $$('[data-pp]', sec).forEach(d => { d.hidden = 'P' + d.dataset.pp !== psTabSel; });
    Object.entries(parts).forEach(([k, s]) => { const el = $(s); if (el && tabs.some(t => t[0] === k)) el.hidden = k !== psTabSel; });
  }

  /* =====================================================================
     MODALE MATCH : score en direct, saisie manuelle, WO, remplacement
     ===================================================================== */
  /* « Saisir un score » (maquette, écran 4) : panneau plein à droite (fenêtre du bas au téléphone).
     Choix du match, grille des sets (cases modifiables), « Pendant le match » : +1 jeu et +1 set par paire,
     Abandon ou forfait, Annuler / Valider le score. Le format et le terrain du match se changent en haut ;
     le point par point, le serveur, l'overlay, les remplacements et la remise à zéro restent dans « Plus d'options ». */
  function openMatchModal(id) {
    const draft = {};   // cases du score en cours de frappe : gardées quand l'état du tournoi se met à jour
    $('#modal').classList.add('ps-side');
    openModal(() => {
      const m = S.matches.find(x => x.id === id); if (!m) return '<p>Match introuvable</p>';
      const r = R[m.id];
      const can = r.A && r.B && r.state !== 'bye';
      const sc = r.score;
      const flags = can && !m.manual && !m.wo ? E.pointFlags(r.fk, m.points, m.firstServer) : {};
      const live = sc && !sc.manual ? sc : null;
      const PS = E.pairsStatus(S, R);
      const off = !can || r.state === 'done';
      // valeurs des cases : saisie en cours, sinon score enregistré (sets finis, puis jeux du set en cours)
      const msets = (m.manual && m.manual.sets) || [];
      const base = side => { const out = (sc ? sc.sets : []).map(s => s.stb ? s.stb[side] : s[side]); if (live && !live.winner && live.mode === 'game' && out.length < 3) out.push(live.games[side]); return out; };
      const vA = base('A'), vB = base('B');
      const val = (side, i) => draft[side + i] != null ? draft[side + i] : msets[i] ? msets[i][side === 'A' ? 0 : 1] : (side === 'A' ? vA : vB)[i] != null ? (side === 'A' ? vA : vB)[i] : '';
      const won = (i, side) => sc && sc.sets[i] && sc.sets[i].w === side;
      const cells = side => [0, 1, 2].map(i => `<input class="ps-set${won(i, side) ? ' w' : ''}" name="${side}${i}" type="number" inputmode="numeric" min="0" max="99" value="${esc(val(side, i))}" aria-label="Set ${i + 1}, ${esc(A.sideName(m, side))}">`).join('');
      const choix = S.matches.filter(x => x.id === id || (R[x.id] && (R[x.id].state === 'live' || R[x.id].state === 'ready') && x.court)).sort((a, b) => a.num - b.num);
      const restWarn = r.state === 'ready' ? ['A', 'B'].filter(s => PS[r[s]] && PS[r[s]].state === 'rest').map(s => `${A.pairName(r[s])} : repos obligatoire jusqu'à ${A.hhmm(PS[r[s]].restUntil)}`) : [];
      const replaceable = side => {
        const src = side === 'A' ? m.srcA : m.srcB;
        if (!src || !src.pair || !E.isPair(src.pair) || r.state === 'done' || m.points.length) return '';
        const w = E.selection(S).waiting; if (!w.length) return '';
        return `<label>Remplacer ${esc(A.pairName(src.pair))} (forfait) par<select data-rep="${src.pair}"><option value="">—</option>${w.map(p => `<option value="${p.id}">${esc(A.pairName(p.id))}</option>`).join('')}</select></label>`;
      };
      const state = ({ waiting: 'En attente', ready: 'Prêt', live: 'En direct', done: 'Terminé', bye: 'Exempt' })[r.state];
      return `
        <div class="ps-mh"><h3>Saisir un score</h3><button type="button" class="ps-ib" data-close aria-label="Fermer (Échap)">${PSI.x}</button></div>
        <label class="ps-mf">Match<select data-pick>${choix.map(x => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${esc(x.court ? A.courtName(x.court) : 'Non programmé')} · M${x.num} · ${esc(E.matchLabel(x))}</option>`).join('')}</select></label>
        <div class="ps-mst"><span class="tag ${r.state === 'live' ? 'ps-st-live' : r.state === 'done' ? 'ps-st-done' : ''}">${state}</span><span class="muted">Format ${r.fk} · ${esc(E.FORMATS[r.fk].name)}${live && live.decisivePoint ? ' · <b class="hot">point décisif</b>' : ''}</span></div>
        <div class="form ps-oform ps-regl">
          <label>Format de ce match<select data-fmt ${r.state === 'done' ? 'disabled' : ''}><option value="">${esc(E.formatOf(S, Object.assign({}, m, { format: null })))} (réglage du tournoi)</option>${E.FORMAT_KEYS.map(k => `<option value="${k}" ${m.format === k ? 'selected' : ''}>${k} — ${esc(E.FORMATS[k].name)}</option>`).join('')}</select></label>
          ${r.state !== 'done' ? `<label>Terrain<select data-court><option value="" ${m.status === 'live' ? 'disabled' : ''}>Non programmé</option>${S.courts.map(c => `<option value="${c.id}" ${m.court === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}
        </div>
        ${restWarn.map(w => `<div class="alert info">${esc(w)}. Le match peut être lancé (règle FFT : accord écrit des 4 joueurs).</div>`).join('')}
        <form class="ps-grid" data-man autocomplete="off">
          <span></span>${[1, 2, 3].map(i => `<small>Set ${i}</small>`).join('')}
          ${['A', 'B'].map(side => `<div class="ps-gn${r.winner && r.winner === r[side] ? ' win' : ''}">${live && live.server === side && !live.winner ? '<i class="ps-srv" aria-label="au service"></i>' : ''}${esc(A.sideName(m, side, 'initial'))}${live && !live.winner ? ` <span class="ps-pts">${live.labels[side]}</span>` : ''}${flags[side] ? `<em class="ps-flag">${flags[side]}</em>` : ''}</div>${cells(side)}`).join('<hr>')}
        </form>
        <h4>Pendant le match</h4>
        <div class="ps-during">${['A', 'B'].map(side => `<span>${esc(A.sideName(m, side, 'initial'))}</span>
          <button type="button" data-gm="${side}" ${off ? 'disabled' : ''} title="Donne le jeu en cours (Maj + ${side === 'A' ? '←' : '→'})">${psIc('<path d="M12 5v14M5 12h14"/>')}+1 jeu</button>
          <button type="button" data-st1="${side}" ${off ? 'disabled' : ''} title="Donne le set en cours">${psIc('<path d="M12 5v14M5 12h14"/>')}+1 set</button>`).join('')}</div>
        <label class="chk ps-ab"><input type="checkbox" data-ab> Abandon ou forfait</label>
        <div class="btns ps-wo" hidden>${['A', 'B'].map(side => `<button type="button" class="danger" data-wo="${side}" ${can ? '' : 'disabled'}>Forfait de ${esc(A.sideName(m, side))}</button>`).join('')}</div>
        <details class="ps-opts"><summary>Plus d'options</summary>
          <div class="ps-pp">${['A', 'B'].map(side => `<button type="button" class="pt" data-pt="${side}" ${off ? 'disabled' : ''}>+ Point ${esc(A.sideName(m, side, 'initial'))} ${side === 'A' ? '(← ou 1)' : '(→ ou 2)'}</button>`).join('')}</div>
          <div class="btns">
            <button type="button" data-undo ${m.points.length ? '' : 'disabled'}>Annuler le point</button>
            ${['A', 'B'].map(side => `<button type="button" data-ugm="${side}" ${can ? '' : 'disabled'}>− Jeu ${esc(A.sideName(m, side, 'initial'))}</button>`).join('')}
            ${['A', 'B'].map(side => `<button type="button" data-win="${side}" ${!can || (r.winner && r.winner === r[side]) ? 'disabled' : ''} title="Désigne le vainqueur sans saisir de score : le tableau avance">Vainqueur : ${esc(A.sideName(m, side, 'initial'))}</button>`).join('')}
          </div>
          <div class="form ps-oform">
            <label>1er serveur<select data-srv><option value="A" ${m.firstServer === 'A' ? 'selected' : ''}>${esc(A.sideName(m, 'A'))}</option><option value="B" ${m.firstServer === 'B' ? 'selected' : ''}>${esc(A.sideName(m, 'B'))}</option></select></label>
            ${replaceable('A')}${replaceable('B')}
          </div>
          <div class="btns"><button type="button" data-stream>Envoyer sur l'overlay</button><button type="button" data-reset>Réinitialiser le score</button></div>
          ${m.manual && m.manual.noScore ? '<p class="muted small">Vainqueur désigné sans score : saisissez le score dans les cases quand vous l\'avez.</p>' : ''}
          <p class="muted small">Super jeu décisif : saisir les points (ex. 10-8). Clavier : ← → pour un point, Maj + ← → pour un jeu.</p>
        </details>
        <div class="btns ps-mact"><button type="button" data-close>Annuler</button><button type="button" class="accent" data-valid ${can ? '' : 'disabled'}>${psIc('<path d="M5 12l5 5 9-10"/>')}Valider le score</button></div>`;
    }, box => {
      const m = S.matches.find(x => x.id === id);
      if (!m) return;
      $$('.ps-set', box).forEach(i => i.oninput = () => { draft[i.name] = i.value; });
      const pk = $('[data-pick]', box); if (pk) pk.onchange = () => { if (pk.value !== id) openMatchModal(pk.value); };
      $$('[data-pt]', box).forEach(b => b.onclick = () => send('match/point', { id, team: b.dataset.pt }));
      $$('[data-gm]', box).forEach(b => b.onclick = () => send('match/game', { id, team: b.dataset.gm }));
      $$('[data-st1]', box).forEach(b => b.onclick = () => send('match/set', { id, team: b.dataset.st1 }));
      $$('[data-ugm]', box).forEach(b => b.onclick = () => send('match/ungame', { id, team: b.dataset.ugm }));
      $$('[data-win]', box).forEach(b => b.onclick = () => {
        const done = R[id].state === 'done';
        if (done) return annulable('Vainqueur remplacé : ' + A.sideName(m, b.dataset.win), 'match/winner', { id, team: b.dataset.win });
        send('match/winner', { id, team: b.dataset.win }).then(() => A.toast('Vainqueur : ' + A.sideName(m, b.dataset.win) + ' — le score reste modifiable dans les cases', 'ok'));
      });
      const ab = $('[data-ab]', box), wo = $('.ps-wo', box);
      if (ab) { ab.checked = !!draft.ab; wo.hidden = !ab.checked; ab.onchange = () => { draft.ab = ab.checked; wo.hidden = !ab.checked; }; }
      const u = $('[data-undo]', box); if (u) u.onclick = () => send('match/undoPoint', { id });
      $('[data-srv]', box).onchange = e => send('match/server', { id, team: e.target.value });
      $('[data-fmt]', box).onchange = e => { if (!changerFormat(id, e.target.value || null)) e.target.value = (S.matches.find(x => x.id === id) || {}).format || ''; };
      const ct = $('[data-court]', box); if (ct) ct.onchange = e => changerTerrain(id, e.target.value || null);
      $('[data-stream]', box).onclick = () => { send('display/set', { stream: id }); A.toast('Match envoyé sur l\'overlay', 'ok'); };
      const valid = () => {
        const f = $('[data-man]', box);
        A.send('match/manual', { id, sets: [0, 1, 2].map(i => [f['A' + i].value, f['B' + i].value]) }).then(() => { Object.keys(draft).forEach(k => delete draft[k]); A.toast('Score validé', 'ok'); closeModal(); }, () => {});
      };
      $('[data-man]', box).onsubmit = e => { e.preventDefault(); valid(); };
      $('[data-valid]', box).onclick = valid;
      $$('[data-wo]', box).forEach(b => b.onclick = () => annulable('Forfait (WO) de ' + A.sideName(m, b.dataset.wo), 'match/wo', { id, team: b.dataset.wo }));
      $('[data-reset]', box).onclick = () => annulable('Score du match effacé', 'match/reset', { id });
      $$('[data-rep]', box).forEach(s => s.onchange = () => s.value && send('draw/replace', { oldId: s.dataset.rep, newId: s.value }));
    }, { matchId: id });
  }

  /* Réglages d'un seul match, à tout moment du tournoi : ni le modèle ni le scénario ne changent.
     Le format règle aussi la durée prévue, donc la hauteur du match dans la programmation et les heures qui suivent. */
  function changerFormat(id, format) {
    const m = S.matches.find(x => x.id === id); if (!m) return false;
    if (m.points.length) annulable('Format changé : score recalculé', 'match/format', { id, format });
    else send('match/format', { id, format });
    return true;
  }
  function changerTerrain(id, court) {
    // un match en cours passe devant ceux qui restent à jouer sur le nouveau terrain
    const m = S.matches.find(x => x.id === id), live = m && m.status === 'live';
    const faits = S.matches.filter(x => x.court === court && x.id !== id && R[x.id].state === 'done').length;
    send('schedule/move', live ? { id, court, index: faits } : { id, court });
  }
  const PSI_COCHE = psIc('<path d="M5 12l5 5 9-10"/>');
  function menuFormat(btn, id) {
    const m = S.matches.find(x => x.id === id); if (!m) return;
    const defaut = E.formatOf(S, Object.assign({}, m, { format: null }));
    psMenu(btn, [[`${defaut} (réglage du tournoi)`, m.format ? '' : PSI_COCHE, () => changerFormat(id, null)],
      ...E.FORMAT_KEYS.map(k => [`${k} — ${E.FORMATS[k].name}`, m.format === k ? PSI_COCHE : '', () => changerFormat(id, k)])]);
  }

  function startMatch(id, ouvrir = true) {
    // le repos ne bloque jamais le lancement : il reste signalé dans la fenêtre du match et dans Direct & repos
    // depuis Direct & repos, la fenêtre du score ne s'ouvre pas : sur tablette elle cacherait les autres terrains à lancer
    send('match/start', { id }).then(() => { if (ouvrir) openMatchModal(id); else A.toast('Match lancé', 'ok'); });
  }

  /* ---------------- modale générique ---------------- */
  function openModal(html, bind, opts) {
    opts = opts || {};
    if (!opts.matchId) $('#modal').classList.remove('ps-side');
    modal = {
      opts,
      render() {
        if (opts.static && $('#modalBox').dataset.ready) return;
        const box = $('#modalBox');
        const focusName = document.activeElement && box.contains(document.activeElement) ? document.activeElement.name : null;
        const det = $$('details', box).map(d => d.open);
        box.innerHTML = html();
        // toute fenêtre a son bouton « Fermer » de 44 px en haut à droite (DA sport) ; la fenêtre du score a déjà le sien
        if (!box.querySelector('[data-close][aria-label]')) box.insertAdjacentHTML('afterbegin', `<button type="button" class="ps-ib ps-mclose" data-close aria-label="Fermer (Échap)">${PSI.x}</button>`);
        $$('details', box).forEach((d, i) => { if (det[i] != null) d.open = det[i]; });
        box.dataset.ready = '1';
        $$('[data-close]', box).forEach(b => b.onclick = closeModal);
        bind && bind(box);
        if (focusName && box.querySelector(`[name="${focusName}"]`)) box.querySelector(`[name="${focusName}"]`).focus();
      }
    };
    delete $('#modalBox').dataset.ready;
    $('#modal').hidden = false;
    modal.render();
  }
  function closeModal() { modal = null; $('#modal').hidden = true; $('#modal').classList.remove('ps-side'); delete $('#modalBox').dataset.ready; }
  $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });

  /* =====================================================================
     05 · PROGRAMMATION
     ===================================================================== */
  $('#schedAuto').onclick = () => send('schedule/auto');
  $('#schedClear').onclick = () => annulable('Matchs non commencés retirés des terrains', 'schedule/clear');

  /* carte de match (maquette, point 4) : ▶ et ✎ visibles en 44 px, Monter / Descendre / Retirer du créneau dans « … » */
  /* heures réelles d'un match : lancé (startedAt) et fini (endedAt) ; rien si le score a été saisi d'un coup
     (début et fin à la même minute) */
  function chrono(m, r) {
    if (!m.startedAt || m.wo || (r.state !== 'live' && r.state !== 'done')) return null;
    const fin = r.state === 'done' ? m.endedAt : Date.now();
    if (!fin) return null;
    const min = Math.max(0, Math.round((fin - m.startedAt) / 60000));
    if (r.state === 'done' && min < 1) return null;
    return { min, txt: min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0') };
  }
  function schedCard(m, tl, PS) {
    const r = R[m.id], t = tl[m.id], ch = chrono(m, r);
    const team = (s, pre) => `<div class="sc-t"><span>${pre}${esc(A.sideName(m, s))}</span>${r.state === 'ready' || r.state === 'waiting' ? A.restBadge(PS[r[s]]) : ''}</div>`;
    const etat = r.state === 'live' ? '<span class="tag ps-st-live">En cours</span>' : r.state === 'done' ? '<span class="tag ps-st-done">Joué · ' + esc(E.scoreText(r)) + '</span>' : '';
    const menu = r.state !== 'done';
    return `<div class="scard st-${r.state}" draggable="${r.state === 'done' ? 'false' : 'true'}" data-id="${m.id}">
      <div class="sc-top"><span>${ch ? (r.state === 'live' ? 'Depuis ' + A.hhmm(m.startedAt) + ' · ' + ch.txt : A.hhmm(m.startedAt) + ' → ' + A.hhmm(m.endedAt) + ' · ' + ch.txt) + ' · ' : t && r.state !== 'done' ? (r.state === 'live' ? 'En cours' : A.hhmm(t.start)) + ' · ' : ''}M${m.num} · ${r.fk}</span><span class="tag ps-sc-lbl">${esc(E.matchLabel(m))}</span></div>
      ${team('A', '')}${team('B', 'contre ')}
      <div class="sc-bot">${etat}
        <span class="sc-acts">
          ${r.state === 'ready' && m.court ? `<button class="accent ps-ib" data-start aria-label="Lancer le match M${m.num}">${PSI.play}</button>` : ''}
          <button class="ps-ib" data-open aria-label="Score du match M${m.num}">${PSI.edit}</button>
          ${menu ? `<button class="ps-more" data-more aria-label="Plus d'actions pour M${m.num}" aria-haspopup="menu">${PSI.more}</button>` : ''}
        </span></div></div>`;
  }

  /* ---------- ordre des matchs (M1, M2…) : glisser-déposer ---------- */
  let orderDrag = null;
  /* sections repliables, repliées par défaut : on voit le titre, un clic les déplie */
  function foldable(card, body, key) {
    const set = open => { body.hidden = !open; card.classList.toggle('open', open); try { localStorage.setItem(key, open ? '1' : '0'); } catch (e) {} };
    let open = false; try { open = localStorage.getItem(key) === '1'; } catch (e) {}
    set(open);
    card.querySelector('.fold-h').addEventListener('click', e => { if (e.target.closest('button:not(.fold-tg), a, input, select')) return; set(body.hidden); });
  }
  foldable($('#orderCard'), $('#orderBody'), 'padelja-order-open');
  foldable($('.tpl-card'), $('#tplBody'), 'padelja-tpl-open');
  (function psFiche() {
    // Fiche (maquette, écran 1) : colonne de droite « Inscriptions sur /Buvette » (choix en cases) et « Formats préenregistrés »
    const tt = $('#tab-tournoi'), fside = document.createElement('aside'); fside.className = 'ps-fside';
    const regSel = $('[data-f="regMode"]'), regLab = regSel && regSel.closest('label'), whereLab = $('[data-f="regWhere"]') && $('[data-f="regWhere"]').closest('label');
    const REG = [['', 'Dans l’appli /Buvette du club'], ['ext', 'Ailleurs (préciser où)'], ['none', 'Ne pas publier sur /Buvette']];
    fside.innerHTML = `<section class="card ps-reg"><h3>${psIc('<path d="M12 15V3M7 8l5-5 5 5M4 15v6h16v-6"/>')}Inscriptions sur /Buvette</h3>
      <div class="ps-radios" role="radiogroup" aria-label="Où les joueurs s'inscrivent">${REG.map(([v, l]) => `<label><input type="radio" name="psReg" value="${v}">${l}</label>`).join('')}</div>
      <div class="ps-where"></div><p class="muted small">Les joueurs du club voient le tournoi et s’inscrivent depuis leur téléphone.</p></section>`;
    tt.appendChild(fside);
    if (regLab) { regLab.hidden = true; [...regSel.options].forEach((o, i) => { o.textContent = REG[i] ? REG[i][1] : o.textContent; }); }
    if (whereLab) $('.ps-where', fside).appendChild(whereLab);
    $$('input[name=psReg]', fside).forEach(r => r.onchange = () => { if (!regSel || !r.checked) return; regSel.value = r.value; regSel.dispatchEvent(new Event('change')); });
    const tplc = $('.tpl-card');
    if (tplc) { fside.appendChild(tplc); $('#tplBody').hidden = false; tplc.classList.add('open'); const h = $('h3', tplc); if (h) { const pc = h.querySelector('.pic'); h.textContent = 'Formats préenregistrés'; if (pc) h.prepend(pc); } const sv = $('#tplSave'); if (sv) sv.innerHTML = psIc('<path d="M12 5v14M5 12h14"/>') + 'Enregistrer comme modèle'; }
  })();

  (function psGroupes() {
    // DA sport (maquette du 10/12) : les informations du tournoi rangées en 4 sous-boîtes
    const f = $('#infosForm'); if (!f) return;
    const lab = k => { const i = $('[data-f="' + k + '"]', f); return i && i.closest('label'); };
    const G = [['Le tournoi', [['name', 'span2'], ['category', 'ps-t3'], ['gender', 'ps-t3'], ['age', 'ps-t3']]],
      ['Dates et lieu', [['dateStart', 'ps-t3'], ['dateEnd', 'ps-t3'], ['deadline', 'ps-t3'], ['club'], ['address']]],
      ['Juge-arbitre', [['ja'], ['jaNumber'], ['jaPhone'], ['jaMail']]], ['Logistique', [['balls'], ['prize'], ['notes', 'span2']]]];
    G.forEach(([t, l]) => {
      const g = document.createElement('div'); g.className = 'ps-grp'; g.innerHTML = '<h4>' + t + '</h4>';
      l.forEach(([k, c]) => { const x = lab(k); if (x) { if (c) x.classList.add(c); g.appendChild(x); } });
      f.appendChild(g);
    });
    f.classList.add('ps-grps');
  })();

  /* RGPD : texte prêt à afficher pour informer les joueurs */
  if ($('#rgpdCopy')) $('#rgpdCopy').onclick = () => {
    const txt = 'Information : vos nom, prénom, numéro de licence, classement, club, téléphone et e-mail (s’ils sont donnés, vus du seul juge-arbitre) et résultats sont enregistrés par le juge-arbitre dans le logiciel /Pista '
      + 'pour organiser ce tournoi, puis conservés dans sa base de joueurs pendant 3 ans après votre dernier tournoi (historique, inscriptions plus rapides). '
      + 'Vous pouvez à tout moment demander à les consulter, les corriger ou les supprimer auprès du juge-arbitre ou de /Pista (' + (/riseandmove\.fr$/.test(location.hostname) ? location.hostname : 'pista.riseandmove.fr') + ').';
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => A.toast('Texte copié : collez-le sur la fiche ou l\'affiche du tournoi', 'ok'))
      .catch(() => window.prompt('Copiez ce texte :', txt));
  };

  /* page Tournoi : chaque section se replie (choix mémorisé sur l'appareil) ;
     sur ordinateur (souris, pavé tactile), une seule carte avec des onglets */
  (function tournSections() {
    const wrap = $('#tsecs'), tabs = $('#tsecTabs');
    if (!wrap) return;
    const secs = $$('.tsec', wrap), KEY = 'padelja-sec-', TAB = 'padelja-sec-tab';
    // onglets : ordinateur, et tout écran assez large (iPad en paysage), même au doigt
    const tabMode = () => matchMedia('(hover: hover) and (pointer: fine) and (min-width: 721px), (min-width: 1101px)').matches;
    // grand écran : ces onglets passent dans la colonne de gauche, sous « Tournoi » (deux niveaux de menu, pas trois)
    const sub = document.createElement('div');
    sub.className = 'subnav'; sub.id = 'tsecNav'; sub.setAttribute('aria-label', 'Parties de la fiche tournoi');
    const navT = $('#nav button[data-tab="tournoi"]');
    if (navT) navT.after(sub);
    const pick = id => {
      secs.forEach(c => c.classList.toggle('cur', c.dataset.sec === id));
      $$('.tsec-tab', tabs).forEach(b => { b.classList.toggle('on', b.dataset.sec === id); b.setAttribute('aria-selected', b.dataset.sec === id); if (b.dataset.sec === id && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: Math.max(0, b.offsetLeft - 24), behavior: 'smooth' }); });
      $$('button', sub).forEach(b => b.classList.toggle('on', b.dataset.sec === id));
      try { localStorage.setItem(TAB, id); } catch (e) {}
    };
    if (window.Pictos) Pictos.decorate(wrap);   // pictogrammes à la place des numéros 01, 02…
    tabs.classList.add('r-itabs');
    secs.forEach((card, ci) => {
      const id = card.dataset.sec, head = document.createElement('div'), title = document.createElement('div'), body = document.createElement('div');
      head.className = 'row-between fold-h'; body.className = 'fold-b';
      card.insertBefore(head, card.firstChild);
      title.append(card.querySelector('.eyebrow'), card.querySelector('h3'));
      head.append(title);
      head.insertAdjacentHTML('beforeend', '<button class="ghost sq fold-tg" type="button" aria-label="Afficher / masquer"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>');
      while (head.nextSibling) body.append(head.nextSibling);
      card.append(body);
      if (id === 'formule') {  // deux colonnes sur grand écran : réglages à gauche, formats et durées à droite
        const cols = document.createElement('div'), l = document.createElement('div'), r = document.createElement('div');
        cols.className = 'fcols'; l.className = 'fcol-l'; r.className = 'fcol-r';
        [...body.children].forEach(n => (n.matches('.form, #planBox') ? l : r).append(n));
        cols.append(l, r); body.append(cols);
      }
      card.classList.add('foldable');
      let open = true; try { open = localStorage.getItem(KEY + id) !== '0'; } catch (e) {}
      card.classList.toggle('open', open);
      head.addEventListener('click', e => {
        if (tabMode() || e.target.closest('button:not(.fold-tg), a, input, select')) return;
        const o = !card.classList.contains('open');
        card.classList.toggle('open', o);
        try { localStorage.setItem(KEY + id, o ? '1' : '0'); } catch (e) {}
      });
      tabs.insertAdjacentHTML('beforeend', `<button type="button" role="tab" class="tsec-tab" data-sec="${id}">${String(ci + 1).padStart(2, '0')} · ${card.dataset.label}</button>`);
      sub.insertAdjacentHTML('beforeend', `<button type="button" data-sec="${id}">${card.dataset.label}</button>`);
    });
    $$('.tsec-tab', tabs).forEach(b => b.onclick = () => pick(b.dataset.sec));
    // la bande d'intercalaires défile : un fondu marque le côté où il en reste (classes lues par /club/ds.css)
    const reste = () => { tabs.classList.toggle('plus-d', tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 2); tabs.classList.toggle('plus-g', tabs.scrollLeft > 2); };
    tabs.addEventListener('scroll', reste, { passive: true }); addEventListener('resize', reste); reste(); setTimeout(reste, 400);
    $$('button', sub).forEach(b => b.onclick = () => { if (tab !== 'tournoi') setTab('tournoi'); pick(b.dataset.sec); scrollTo({ top: 0 }); });
    let cur = ''; try { cur = localStorage.getItem(TAB) || ''; } catch (e) {}
    pick(secs.some(c => c.dataset.sec === cur) ? cur : secs[0].dataset.sec);
  })();

  /* tableaux de données : jamais plus larges que leur carte, on fait défiler à l'intérieur */
  const wrapTables = () => document.querySelectorAll('table.tbl').forEach(t => {
    if (t.parentElement.classList.contains('tbl-wrap')) return;
    const w = document.createElement('div'); w.className = 'tbl-wrap'; t.before(w); w.appendChild(t);
  });
  wrapTables();
  new MutationObserver(wrapTables).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

  /* tableau final : zoom au pincement à deux doigts (le reste de l'interface ne zoome pas) */
  (function bracketZoom() {
    const el = $('#bracketEd'), reset = $('#bzReset');
    if (!el) return;
    let z = 1, start = null;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    function set(nz, cx) {
      nz = Math.min(2.5, Math.max(0.4, nz));
      const mx = cx - el.getBoundingClientRect().left, sl = el.scrollLeft, k = nz / z;
      z = nz; el.style.setProperty('--bz', z);
      el.scrollLeft = (sl + mx) * k - mx; // garde le point entre les doigts sous les doigts
      if (reset) reset.hidden = Math.abs(z - 1) < 0.03;
    }
    el.addEventListener('touchstart', e => { if (e.touches.length === 2) start = { d: dist(e.touches), z }; }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (e.touches.length !== 2 || !start) return;
      e.preventDefault();
      set(start.z * dist(e.touches) / start.d, (e.touches[0].clientX + e.touches[1].clientX) / 2);
    }, { passive: false });
    el.addEventListener('touchend', e => { if (e.touches.length < 2) start = null; });
    if (reset) reset.addEventListener('click', () => set(1, el.getBoundingClientRect().left));
  })();
  $('#orderReset').onclick = () => annulable('Ordre standard rétabli', 'order/reset');
  $('#orderTpl').onclick = () => { setTab('tournoi'); setTimeout(() => $('#tplSave').click(), 50); };

  function renderOrder() {
    const real = !!(S.draw && S.draw.built);
    const X = real ? S : E.previewStructure(S);
    const box = $('#orderList');
    if (!X) { box.innerHTML = '<p class="muted">Ajoutez des paires (ou réglez le nombre de paires) pour voir l\'ordre des matchs.</p>'; $('#orderWarn').innerHTML = ''; return; }
    const RX = real ? R : E.resolve(X);
    const list = E.orderedMatches(X, RX);
    const byId = {}; X.matches.forEach(m => { byId[m.id] = m; });
    const src = s => {
      if (!s) return '';
      if (s.poule) return (s.rank === 1 ? '1er' : s.rank + 'e') + ' poule ' + s.poule;
      if (s.from && RX[s.from].staticBye) return real && RX[s.from].winner ? A.pairName(RX[s.from].winner, 'last') : 'Exempt';
      if (s.from) return (s.take === 'W' ? 'V. M' : 'P. M') + byId[s.from].num;
      return real ? A.pairName(s.pair, 'last') : (s.pair === 'BYE' ? 'Exempt' : 'Tirage');
    };
    const custom = Array.isArray(S.order) && S.order.length;
    const sc = E.scenarioOf(X);
    $('#orderState').textContent = (custom ? '· ordre personnalisé' : sc ? `· scénario ${sc.n} paires, ${sc.terrains} terrains, format ${sc.format}` : '· ordre standard') + (real ? '' : ` · aperçu avant tirage (${list.length} matchs)`);
    $('#orderReset').disabled = !custom;
    $('#orderReset').textContent = E.scenarioPour(S, (X.draw && X.draw.entrants.length) || 0) ? 'Revenir au scénario' : 'Revenir à l’ordre standard';
    const issues = E.orderIssues(X, RX);
    $('#orderWarn').innerHTML = issues.length ? `<div class="alert warn">${issues.map(i => `M${i.num} est placé avant M${i.after.join(', M')} dont il dépend`).join(' · ')} : il sera programmé après eux sur les terrains.</div>` : '';
    const bad = new Set(issues.map(i => i.id));
    const sig = list.map(m => m.id + (RX[m.id].state) + (real ? (RX[m.id].A || '') + (RX[m.id].B || '') : '')).join(',') + custom + (sc ? sc.n : '') + issues.length;
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.innerHTML = list.map((m, i) => {
      const r = RX[m.id];
      const who = real && r.A && r.B ? `${esc(A.pairName(r.A, 'last'))} – ${esc(A.pairName(r.B, 'last'))}` : `${esc(src(m.srcA))} – ${esc(src(m.srcB))}`;
      return `<div class="ord ph-${m.phase} ${m.a === 1 && m.phase === 'TF' ? 'main' : ''} ${bad.has(m.id) ? 'bad' : ''} st-${r.state}" draggable="true" data-k="${E.matchKey(m)}">
        <b>M${m.num}</b><div><span class="ord-l">${esc(E.matchLabel(m))}</span><span class="ord-w">${who}</span></div>
        <span class="ord-btn"><button class="sm ghost" data-mv="-1" title="Avancer" aria-label="Avancer"><svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button><button class="sm ghost" data-mv="1" title="Reculer" aria-label="Reculer"><svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></span></div>`;
    }).join('');
    const keysNow = () => $$('.ord', box).map(el => el.dataset.k);
    const commit = keys => send('order/set', { keys });
    $$('.ord', box).forEach(el => {
      el.ondragstart = e => { orderDrag = el; dragging = true; el.classList.add('drag'); e.dataTransfer.setData('text/plain', el.dataset.k); };
      el.ondragend = () => { dragging = false; el.classList.remove('drag'); $$('.ord.over', box).forEach(x => x.classList.remove('over')); };
      el.ondragover = e => { e.preventDefault(); if (el !== orderDrag) el.classList.add('over'); };
      el.ondragleave = () => el.classList.remove('over');
      el.ondrop = e => {
        e.preventDefault(); el.classList.remove('over');
        if (!orderDrag || orderDrag === el) return;
        const keys = keysNow().filter(k => k !== orderDrag.dataset.k);
        const r = el.getBoundingClientRect();
        const after = e.clientX > r.left + r.width / 2;
        keys.splice(keys.indexOf(el.dataset.k) + (after ? 1 : 0), 0, orderDrag.dataset.k);
        dragging = false; commit(keys);
      };
      $$('[data-mv]', el).forEach(b => b.onclick = () => {
        const keys = keysNow(), i = keys.indexOf(el.dataset.k), j = i + +b.dataset.mv;
        if (j < 0 || j >= keys.length) return;
        [keys[i], keys[j]] = [keys[j], keys[i]]; commit(keys);
      });
    });
  }

  const eteindre = () => $$('#sched .agd-b.echange, #sched .agd-b.avant, #sched .agd-b.apres').forEach(x => x.classList.remove('echange', 'avant', 'apres'));
  function renderSched() {
    renderOrder();
    if (!S.draw || !S.draw.built) { $('#sched').innerHTML = psFantome('prog') + psVide('Rien à programmer pour l’instant', 'Les matchs se placent sur les terrains une fois le tirage au sort fait.', 'Aller au tirage', 'tirage'); $('#schedWarn').innerHTML = ''; return; }
    const tl = E.timeline(S, R), PS = E.pairsStatus(S, R, tl);
    const W = E.dayChecks(S, R, tl);
    $('#schedWarn').innerHTML = W.slice(0, 6).map(w => `<div class="alert ${w.lvl}">${esc(w.msg)}</div>`).join('') + (W.length > 6 ? `<div class="muted small">+ ${W.length - 6} autre(s) alerte(s) — onglet Direct & repos</div>` : '');
    const list = S.matches.filter(m => !R[m.id].staticBye);
    const unsched = list.filter(m => !m.court && R[m.id].state !== 'done').sort((a, b) => a.num - b.num);
    agendaSched(list, unsched, tl, PS);
    $$('#sched .scard').forEach(card => {
      const id = card.dataset.id, m = S.matches.find(x => x.id === id);
      card.ondragstart = e => { dragging = true; e.dataTransfer.setData('text/plain', id); card.classList.add('drag'); };
      card.ondragend = () => { card.classList.remove('drag'); eteindre(); finDrag(); };
      const b = (s, fn) => { const el = $(s, card); if (el) el.onclick = e => { e.stopPropagation(); fn(); }; };
      b('[data-start]', () => startMatch(id));
      b('[data-open]', () => openMatchModal(id));
      const mb = $('[data-more]', card);
      if (mb) mb.onclick = e => { e.stopPropagation(); psMenu(mb, [
        ['Changer le format (' + R[id].fk + ')', PSI.edit, () => menuFormat(mb, id)],
        m.court && m.status !== 'live' && ['Monter', PSI.up, () => send('schedule/move', { id, court: m.court, index: Math.max(0, m.order - 1), at: null })],
        m.court && m.status !== 'live' && ['Descendre', PSI.down, () => send('schedule/move', { id, court: m.court, index: m.order + 1, at: null })],
        m.court && m.status !== 'live' && m.notBefore && ['Enlever l’heure fixe', PSI.x, () => send('schedule/move', { id, court: m.court, index: m.order, at: null })],
        m.court && m.status !== 'live' && ['Retirer du créneau', PSI.x, () => send('schedule/move', { id, court: null })],
        !m.court && ['Ouvrir le match', PSI.edit, () => openMatchModal(id)]
      ]); };
      card.ondblclick = () => openMatchModal(id);
    });
    // « À programmer » : retirer un match de l'agenda
    $$('#sched .agd-side').forEach(side => {
      side.ondragover = e => { e.preventDefault(); side.classList.add('over'); };
      side.ondragleave = () => side.classList.remove('over');
      side.ondrop = e => { e.preventDefault(); side.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id) send('schedule/move', { id, court: null }); finDrag(); };
    });
    // une colonne de terrain : le match est posé à l'heure du dépôt (pas de 5 min), et rangé à sa place dans la file du terrain
    // le match sous le curseur (ou le doigt) avec lequel un échange est possible (ni lui-même, ni un match en cours ou joué)
    const cible = (el, id) => {
      const b = el && el.closest && el.closest('.agd-b');
      if (!b || b.dataset.id === id) return null;
      const m = S.matches.find(x => x.id === b.dataset.id);
      return m && m.status === 'pending' && R[m.id].state !== 'done' ? b : null;
    };
    // la zone de la boîte visée : 15 % du haut = juste avant, 15 % du bas = juste après, le reste = échange
    const zoneDe = (b, y) => { const r = b.getBoundingClientRect(), k = (y - r.top) / (r.height || 1); return k < 0.15 ? 'avant' : k > 0.85 ? 'apres' : 'echange'; };
    const atOf = (colEl, y) => agd.lo + Math.max(0, Math.round((y - colEl.getBoundingClientRect().top - (agdGrab || 0)) / AGD_PX / 5) * 5) * 60000;
    // survol d'une colonne : la ligne de l'heure de dépôt, ou le match à échanger qui s'allume
    const survoler = (colEl, el, y, id) => {
      const guide = $('.agd-drop', colEl), at = atOf(colEl, y);
      colEl.classList.add('over');
      guide.style.top = ((at - agd.lo) / 60000) * AGD_PX + 'px'; guide.dataset.h = A.hhmm(at);
      const b = cible(el, id);
      eteindre(); if (b) b.classList.add(zoneDe(b, y));
      guide.hidden = !!b;
    };
    const quitter = colEl => { colEl.classList.remove('over'); $('.agd-drop', colEl).hidden = true; };
    const deposer = (colEl, el, y, id) => {
      quitter(colEl);
      const court = colEl.dataset.court, at = atOf(colEl, y);
      const index = list.filter(x => x.court === court && x.id !== id && tl[x.id] && tl[x.id].start < at).length;
      const poser = () => send('schedule/move', { id, court, index, at }), b = cible(el, id);
      eteindre();
      if (!b) return poser();
      const n = x => 'M' + S.matches.find(y => y.id === x).num, autre = b.dataset.id, z = zoneDe(b, y);
      if (z !== 'echange') {
        // juste avant ou juste après l'autre match, sur son terrain, sans heure fixe : il s'enchaîne dans la file
        const mb = S.matches.find(x => x.id === autre), file = S.matches.filter(x => x.court === mb.court && x.id !== id).sort((a, c) => a.order - c.order);
        const i = file.indexOf(mb) + (z === 'apres' ? 1 : 0);
        return psMenu(b, [[(z === 'avant' ? 'Placer ' + n(id) + ' juste avant ' : 'Placer ' + n(id) + ' juste après ') + n(autre), PSI.down, () => send('schedule/move', { id, court: mb.court, index: i, at: null })],
          ['Échanger ' + n(id) + ' et ' + n(autre), PSI.swap, () => send('schedule/swap', { a: id, b: autre })], ['Ne rien changer', PSI.x, () => {}]]);
      }
      psMenu(b, [['Échanger ' + n(id) + ' et ' + n(autre), PSI.swap, () => send('schedule/swap', { a: id, b: autre })],
        ['Poser ' + n(id) + ' à ' + A.hhmm(at), PSI.down, poser], ['Ne rien changer', PSI.x, () => {}]]);
    };
    $$('#sched .agd-col').forEach(colEl => {
      colEl.ondragover = e => { e.preventDefault(); survoler(colEl, e.target, e.clientY, agdId); };
      colEl.ondragleave = e => { if (!colEl.contains(e.relatedTarget)) { quitter(colEl); eteindre(); } };
      colEl.ondrop = e => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain'); if (id) deposer(colEl, e.target, e.clientY, id); else quitter(colEl);
        finDrag();
      };
    });
    /* au doigt (iPad, téléphone) : le glisser-déposer du navigateur y marche mal. Appui long sur un match (0,35 s), puis on le
       promène : une copie suit le doigt, l'agenda défile près des bords, et le lâcher suit les mêmes règles qu'à la souris. */
    $$('#sched .agd-b[draggable="true"], #sched .agd-side .scard[draggable="true"]').forEach(card => {
      card.addEventListener('touchstart', e => {
        if (e.touches.length !== 1 || e.target.closest('button')) return;
        const t0 = e.touches[0], x0 = t0.clientX, y0 = t0.clientY;
        card.draggable = false;   // pas de glisser natif en même temps
        let pret = false, copie = null, x = x0, y = y0, sous = null, col = null, side = null, defil = 0;
        const timer = setTimeout(() => {
          pret = true; dragging = true; agdId = card.dataset.id;
          const r = card.getBoundingClientRect();
          agdGrab = card.classList.contains('agd-b') ? y0 - r.top : 0;
          copie = card.cloneNode(true); copie.classList.add('agd-copie');
          Object.assign(copie.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
          copie.dataset.dx = x0 - r.left; copie.dataset.dy = y0 - r.top;
          document.body.appendChild(copie); card.classList.add('drag');
          if (navigator.vibrate) navigator.vibrate(15);
        }, 350);
        const bouger = ev => {
          const t = ev.touches[0]; x = t.clientX; y = t.clientY;
          if (!pret) { if (Math.hypot(x - x0, y - y0) > 10) fin(); return; }   // le doigt glisse avant l'appui long : on fait défiler
          ev.preventDefault();
          copie.style.left = x - copie.dataset.dx + 'px'; copie.style.top = y - copie.dataset.dy + 'px';
          sous = document.elementFromPoint(x, y);
          const c = sous && sous.closest('.agd-col'), s = sous && sous.closest('.agd-side');
          if (col && col !== c) quitter(col);
          if (side && side !== s) side.classList.remove('over');
          col = c; side = s;
          if (col) survoler(col, sous, y, agdId); else eteindre();
          if (side) side.classList.add('over');
          // près du haut ou du bas de l'écran, l'agenda défile
          const h = innerHeight; defil = y < 90 ? -12 : y > h - 70 ? 12 : 0;
        };
        const zone = (() => { for (let z = card.parentElement; z && z !== document.body; z = z.parentElement) if (/auto|scroll/.test(getComputedStyle(z).overflowY) && z.scrollHeight > z.clientHeight) return z; return window; })();
        const tic = setInterval(() => { if (pret && defil) zone.scrollBy(0, defil); }, 30);
        const fin = ev => {
          clearTimeout(timer); clearInterval(tic);
          document.removeEventListener('touchmove', bouger); document.removeEventListener('touchend', fin); document.removeEventListener('touchcancel', fin);
          card.draggable = true;
          if (!pret) return;
          if (ev && ev.cancelable) ev.preventDefault();   // pas de clic fantôme après le lâcher
          copie.remove(); card.classList.remove('drag');
          const id = card.dataset.id, lache = ev && ev.type === 'touchend';
          if (side) side.classList.remove('over');
          if (lache && col) deposer(col, sous, y, id);
          else if (lache && side) send('schedule/move', { id, court: null });
          else { if (col) quitter(col); eteindre(); }
          finDrag();
        };
        document.addEventListener('touchmove', bouger, { passive: false });
        document.addEventListener('touchend', fin); document.addEventListener('touchcancel', fin);
      }, { passive: true });
    });
  }

  /* ---------- Programmation en agenda : une colonne par terrain, l'heure de haut en bas ----------
     Chaque match prend la hauteur de sa durée estimée (onglet Tournoi), à l'heure calculée par le moteur
     (file du terrain, matchs dont il dépend, heure posée). Une ligne marque l'heure actuelle. */
  /* pixels par minute : réglés pour que le match le plus court montre tout (niveau, équipes, score, fin prévue) */
  const AGD_BOITE = 142;
  let AGD_PX = 3.6;
  let agd = { lo: 0, hi: 0 }, agdGrab = 0, agdId = '', agdDay = null;
  const dayOf = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function agdBlock(m, t, suite, avant) {
    const r = R[m.id]; let top = ((t.start - agd.lo) / 60000) * AGD_PX;
    const base = Math.max(26, ((t.end - t.start) / 60000) * AGD_PX - 3);
    // match joué plus vite que prévu : la boîte garde sa place jusqu'au match suivant du terrain
    let h = Math.max(base, Math.min(AGD_BOITE, suite ? ((suite - t.start) / 60000) * AGD_PX - 3 : AGD_BOITE));
    // score saisi d'un coup (durée inconnue) : la boîte remonte dans le temps libre avant elle
    if (r.state === 'done' && h < AGD_BOITE) { const bas = top + h; top = Math.max(avant ? ((avant - agd.lo) / 60000) * AGD_PX + 3 : 0, bas - AGD_BOITE); top = Math.min(top, bas - h); h = bas - top; }
    const taille = h < 46 ? ' agd-xs' : h < 112 ? ' agd-s' : '';
    const sc = r.score, vif = sc && !sc.manual && !sc.winner && r.state === 'live';
    const equipe = s => {
      const sets = r.woTeam === s ? '<i>WO</i>' : (sc ? sc.sets.map(x => `<i class="${x.w === s ? 'w' : ''}">${x.stb ? x.stb[s] : x[s]}</i>`).join('') : '') + (vif ? `<i class="cur">${sc.mode === 'game' ? sc.games[s] : sc.points[s]}</i>` + (sc.mode === 'game' && sc.labels ? `<i class="pts">${sc.labels[s]}</i>` : '') : '');
      return `<div class="agd-tm${r.winner && r.winner === r[s] ? ' win' : ''}"><span>${esc(A.sideName(m, s))}</span>${sets ? `<span class="agd-sets">${sets}</span>` : ''}</div>`;
    };
    const ch = chrono(m, r);
    const quand = r.state === 'live' ? (ch ? 'Depuis ' + A.hhmm(m.startedAt) : 'En cours') : r.state === 'done' ? 'Joué' : A.hhmm(t.start);
    const fin = r.state === 'done' ? (ch ? A.hhmm(m.startedAt) + ' → ' + A.hhmm(m.endedAt) + ' · ' + ch.txt : 'Fini à ' + A.hhmm(t.end)) : (ch ? ch.txt + ' de jeu · fin ~' : 'Fin ~') + A.hhmm(t.end);
    const menu = r.state !== 'done';
    return `<div class="scard agd-b st-${r.state}${taille}" style="top:${top}px;height:${h}px" draggable="${r.state === 'done' || m.status === 'live' ? 'false' : 'true'}" data-id="${m.id}" title="M${m.num} · ${esc(A.sideName(m, 'A'))} contre ${esc(A.sideName(m, 'B'))}">
      <div class="agd-bh"><b>M${m.num}</b><span>${esc(quand)}</span>${m.notBefore && r.state !== 'done' && m.status !== 'live' ? `<i class="agd-pin" title="Heure posée à la souris : ${A.hhmm(m.notBefore)} (dès que le terrain et les joueurs sont libres)">${A.hhmm(m.notBefore)}</i>` : ''}<span class="agd-fk">${fin} · ${r.fk}</span></div>
      <div class="agd-lbl">${esc(E.matchLabel(m))}</div>
      ${equipe('A')}${equipe('B')}
      <span class="sc-acts">${r.state === 'ready' ? `<button class="accent ps-ib" data-start aria-label="Lancer le match M${m.num}">${PSI.play}</button>` : ''}<button class="ps-ib" data-open aria-label="Score du match M${m.num}">${PSI.edit}</button>${menu ? `<button class="ps-more" data-more aria-label="Plus d'actions pour M${m.num}" aria-haspopup="menu">${PSI.more}</button>` : ''}</span>
    </div>`;
  }
  function agendaSched(list, unsched, tl, PS) {
    const placed = list.filter(m => m.court && tl[m.id]);
    // les journées du tournoi (un tournoi sur plusieurs jours : une journée à la fois)
    const days = [...new Set(placed.map(m => dayOf(tl[m.id].start)).concat(S.tournament.dateStart || dayOf(Date.now())))].sort();
    const today = dayOf(Date.now());
    if (!days.includes(agdDay)) agdDay = days.includes(today) ? today : days[0];
    const inDay = m => dayOf(tl[m.id].start) === agdDay;
    const starts = S.courts.map(c => new Date(`${agdDay}T${c.start || S.tournament.startTime || '09:00'}:00`).getTime());
    const ts = placed.filter(inDay).map(m => tl[m.id]);
    const durees = placed.filter(m => inDay(m) && R[m.id].state !== 'done' && m.status !== 'live').map(m => (tl[m.id].end - tl[m.id].start) / 60000);
    AGD_PX = Math.max(1.8, Math.min(7.2, AGD_BOITE / (durees.length ? Math.min(...durees) : 35)));
    const suites = {}, avants = {};
    S.courts.forEach(c => placed.filter(m => m.court === c.id && inDay(m)).sort((a, b) => tl[a.id].start - tl[b.id].start).forEach((m, i, l) => { avants[m.id] = i ? tl[l[i - 1].id].end : 0; suites[m.id] = l[i + 1] ? tl[l[i + 1].id].start : 0; }));
    const H = 3600000;
    let lo = Math.min(...starts, ...ts.map(t => t.start)), hi = Math.max(...ts.map(t => t.end), lo + 4 * H);
    lo = Math.floor(lo / H) * H; hi = Math.ceil(hi / H) * H + H;   // une heure libre en bas pour poser un match à la suite
    agd = { lo, hi };
    const height = ((hi - lo) / 60000) * AGD_PX;
    const hours = []; for (let t = lo; t <= hi; t += H) hours.push(t);
    const now = Date.now(), nowTop = now >= lo && now <= hi ? ((now - lo) / 60000) * AGD_PX : null;
    const dayTabs = days.length > 1 ? `<div class="agd-days" role="tablist">${days.map(d => `<button type="button" role="tab" data-agd-day="${d}" aria-selected="${d === agdDay}">${esc(new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }))}</button>`).join('')}</div>` : '';
    const keep = $('.agd-scroll'), sl = keep ? keep.scrollLeft : 0;
    $('#sched').innerHTML = `${dayTabs}<div class="agd${unsched.length ? '' : ' agd-plein'}">
      <div class="agd-scroll"><div class="agd-grid" style="--n:${S.courts.length};--agd-h:${60 * AGD_PX}px">
        <div class="agd-corner"></div>
        ${S.courts.map(c => { const items = placed.filter(m => m.court === c.id && inDay(m)); const last = items.length ? Math.max(...items.map(m => tl[m.id].end)) : 0; return `<div class="agd-h"><b>${esc(c.name)}</b><small>${items.length} match${items.length > 1 ? 's' : ''}${last ? ' · fin ~' + A.hhmm(last) : ''}</small></div>`; }).join('')}
        <div class="agd-hours" style="height:${height}px">${hours.map(t => `<span style="top:${((t - lo) / 60000) * AGD_PX}px">${A.hhmm(t)}</span>`).join('')}</div>
        ${S.courts.map(c => `<div class="agd-col" data-court="${c.id}" style="height:${height}px">${placed.filter(m => m.court === c.id && inDay(m)).map(m => agdBlock(m, tl[m.id], suites[m.id], avants[m.id])).join('')}<div class="agd-drop" hidden></div></div>`).join('')}
        ${nowTop != null ? `<div class="agd-now" style="top:calc(var(--agd-head) + ${nowTop}px)" data-lo="${lo}" aria-hidden="true"><i></i><span>${A.hhmm(now)}</span></div>` : ''}
      </div></div>
      <aside class="agd-side scol" data-court=""><div class="scol-h"><b>À programmer</b><small>${unsched.length} match(s) · glissez-les sur un terrain</small></div><div class="scol-b">${unsched.map(m => schedCard(m, tl, PS)).join('') || '<div class="drop-hint">Tout est programmé. Déposez ici un match à retirer de l’agenda.</div>'}</div></aside>
    </div>`;
    const sc = $('.agd-scroll'); if (sc) sc.scrollLeft = sl;
    $$('#sched [data-agd-day]').forEach(b => b.onclick = () => { agdDay = b.dataset.agdDay; renderSched(); });
    // la prise du bloc : l'heure de dépôt est celle du haut du bloc, pas celle du curseur
    $$('#sched .agd-b').forEach(b => b.addEventListener('dragstart', e => { agdGrab = e.clientY - b.getBoundingClientRect().top; agdId = b.dataset.id; }));
    $$('#sched .agd-side .scard').forEach(b => b.addEventListener('dragstart', () => { agdGrab = 0; agdId = b.dataset.id; }));
  }
  // la ligne de l'heure actuelle descend toute seule (le reste de l'agenda se redessine toutes les 15 s)
  setInterval(() => {
    const l = document.querySelector('#sched .agd-now'); if (!l) return;
    const now = Date.now(), y = ((now - +l.dataset.lo) / 60000) * AGD_PX;
    l.style.top = `calc(var(--agd-head) + ${y}px)`; const s = l.querySelector('span'); if (s) s.textContent = A.hhmm(now);
  }, 20000);

  /* =====================================================================
     06 · DIRECT & REPOS
     ===================================================================== */
  function renderDirect() {
    if (!S.draw || !S.draw.built) { $('#liveList').innerHTML = psVide('Aucun match pour l’instant', 'Les matchs en cours et à venir apparaissent ici une fois le tirage fait.', 'Aller au tirage', 'tirage'); $('#allMatches').innerHTML = ''; $('#restTbl').innerHTML = ''; $('#dayChecks').innerHTML = ''; psDirect(null, null); return; }
    const tl = E.timeline(S, R), PS = E.pairsStatus(S, R, tl);
    {
      const ms = S.matches.filter(m => !R[m.id].staticBye), nb = st => ms.filter(m => R[m.id].state === st).length;
      let k = $('#psDkpis'); if (!k) { k = document.createElement('div'); k.id = 'psDkpis'; k.className = 'ps-dkpis'; $('#liveList').before(k); }
      k.innerHTML = [[nb('live'), 'En cours'], [nb('ready'), 'Prêts'], [nb('waiting'), 'En attente'], [nb('done') + ' / ' + ms.length, 'Terminés']].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('');
    }
    $('#liveList').innerHTML = S.courts.map(c => {
      const q = S.matches.filter(m => m.court === c.id && !R[m.id].staticBye).sort((a, b) => a.order - b.order);
      const cur = q.find(m => R[m.id].state === 'live') || q.find(m => R[m.id].state === 'ready' || R[m.id].state === 'waiting');
      if (!cur) return `<div class="lcard ps-court"><div class="ps-ch"><b>${esc(c.name)}</b><span class="tag ps-st-free">Libre</span></div><p class="muted">Aucun match programmé</p></div>`;
      return psCourtCard(c, cur, PS);
    }).join('');
    // la carte s'ouvre sur la saisie du score ; ▶ lance un match prêt
    $$('#liveList [data-o]').forEach(b => { b.onclick = e => { if (!e.target.closest('[data-st]')) openMatchModal(b.dataset.o); }; b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); openMatchModal(b.dataset.o); } }; });
    $$('#liveList [data-st]').forEach(b => b.onclick = e => { e.stopPropagation(); startMatch(b.dataset.st, false); });

    const order = { playing: 0, rest: 1, ready: 2, fresh: 3, idle: 4 };
    const rows = Object.values(PS).sort((a, b) => order[a.state] - order[b.state] || (b.waiting || 0) - (a.waiting || 0));
    $('#restTbl').innerHTML = `<thead><tr><th>Paire</th><th>État</th><th>Joués</th><th>Fin dernier match</th><th>Prochain match</th></tr></thead><tbody>` + rows.map(x => {
      const nm = x.next && S.matches.find(m => m.id === x.next);
      return `<tr><td>${esc(A.pairName(x.pair, 'initial'))}</td><td>${A.restBadge(x) || '<span class="muted small">Éliminée / terminé</span>'}</td><td>${x.played}</td>
        <td>${x.lastEnd ? A.hhmm(x.lastEnd) + ' <span class="muted small">(' + x.lastFk + ')</span>' : '-'}</td>
        <td>${nm ? `M${nm.num} · ${nm.court ? esc(A.courtName(nm.court)) + ' ' : ''}${tl[nm.id] ? '~' + A.hhmm(tl[nm.id].start) : ''}` : '-'}</td></tr>`;
    }).join('') + '</tbody>';

    const W = E.dayChecks(S, R, tl).concat(E.restChecks(S, R));
    $('#dayChecks').innerHTML = W.map(w => `<div class="alert ${w.lvl}">${esc(w.msg)}</div>`).join('') || '<div class="alert ok">Aucune infraction détectée sur le nombre de matchs par jour, les horaires et les repos.</div>';

    const all = S.matches.filter(m => !R[m.id].staticBye).sort((a, b) => a.num - b.num);
    $('#allMatches').innerHTML = `<thead><tr><th>N°</th><th>Tour</th><th>Équipe 1</th><th>Équipe 2</th><th>Score</th><th>Terrain</th><th>État</th></tr></thead><tbody>` +
      all.map(m => { const r = R[m.id]; return `<tr data-m="${m.id}" class="click"><td>M${m.num}</td><td>${esc(E.matchLabel(m))}</td>
        <td class="${r.winner && r.winner === r.A ? 'wtxt' : ''}">${esc(A.sideName(m, 'A'))}</td><td class="${r.winner && r.winner === r.B ? 'wtxt' : ''}">${esc(A.sideName(m, 'B'))}</td>
        <td>${esc(E.scoreText(r))}</td><td>${esc(A.courtName(m.court))} ${tl[m.id] && r.state !== 'done' ? '~' + A.hhmm(tl[m.id].start) : ''}</td>
        <td><span class="pill st-${r.state}">${({ waiting: 'Attente', ready: 'Prêt', live: 'En cours', done: 'Terminé' })[r.state] || ''}</span></td></tr>`; }).join('') + '</tbody>';
    $$('#allMatches [data-m]').forEach(tr => tr.onclick = () => openMatchModal(tr.dataset.m));
    psDirect(tl, PS);
  }

  /* =====================================================================
     08 · STATISTIQUES EN DIRECT (07/12/2026) : recalculées à chaque action et toutes les 15 s
     ===================================================================== */
  const dMin = v => { const n = Math.round(v); return n < 60 ? n + ' min' : Math.floor(n / 60) + ' h ' + String(n % 60).padStart(2, '0'); };
  function renderStats() {
    const box = $('#statsBox');
    if (!S.draw || !S.draw.built) { box.innerHTML = psFantome('stats') + psVide('Pas encore de statistiques', 'Elles se remplissent pendant le tournoi, dès le premier match lancé avec le bouton lecture.', 'Aller au tirage', 'tirage'); return; }
    const X = E.liveStats(S, R), cn = id => esc(A.courtName(id) || '');
    const pn = id => esc(A.pairName(id, 'initial'));
    const rien = !X.mesures.length && !X.enCours.length;
    // 1 · avance ou retard
    const ecart = X.ecartFin == null ? '' : X.ecartFin > 0 ? `<span class="st-mal">${dMin(X.ecartFin)} de retard</span>` : X.ecartFin < 0 ? `<span class="st-bien">${dMin(-X.ecartFin)} d’avance</span>` : '<span class="st-bien">pile à l’heure</span>';
    const kpis = `<div class="kpis st-kpis">
      <div><span>Fin estimée</span><b>${X.finEstimee ? A.hhmm(X.finEstimee) : '-'}</b><small>${X.finPrevue ? 'prévue ' + A.hhmm(X.finPrevue) + (ecart ? ' · ' + ecart : '') : 'heure de fin non réglée'}</small></div>
      <div><span>Matchs joués</span><b>${X.faits}/${X.total}</b><small>${X.enJeu ? X.enJeu + ' en cours' : 'aucun en cours'}${X.parHeure ? ' · ' + X.parHeure.toFixed(1).replace('.', ',') + ' par heure' : ''}</small></div>
      <div><span>Entre deux matchs</span><b>${X.battement != null ? dMin(X.battement) : '-'}</b><small>battement moyen sur un terrain</small></div>
      <div><span>Occupation</span><b>${X.occupation != null ? Math.round(X.occupation * 100) + ' %' : '-'}</b><small>des terrains depuis le premier match</small></div>
    </div>`;
    const terrains = `<div class="rd-list">${X.terrains.map(t => `<div class="rd"><b>${esc(t.nom)}</b>
      <span>${t.fin ? 'Fin ~<strong>' + A.hhmm(t.fin) + '</strong>' : 'Aucun match'}${X.finPrevue && t.fin ? ` <small class="${t.fin > X.finPrevue ? 'st-mal' : 'muted'}">(${t.fin > X.finPrevue ? '+' : '−'}${dMin(Math.abs(t.fin - X.finPrevue) / 60000)})</small>` : ''}</span>
      <small class="muted">${t.matchs} match${t.matchs > 1 ? 's' : ''} lancé${t.matchs > 1 ? 's' : ''}${t.battement != null ? ' · battement ' + dMin(t.battement) : ''}${t.occupation != null ? ' · occupé ' + Math.round(t.occupation * 100) + ' %' : ''}</small></div>`).join('')}</div>`;
    // 2 · matchs en cours
    const live = X.enCours.length ? `<div class="st-rows">${X.enCours.map(x => `<button type="button" class="st-row${x.deborde ? ' st-alerte' : ''}" data-m="${x.id}">
      <b>M${x.num}</b><span>${cn(x.court)} · ${esc(x.fk)}</span>
      <span><strong>${dMin(x.min)}</strong> de jeu${x.deborde ? ` · <em>dépasse de ${dMin(x.depasse)}</em>` : ` · moyenne ${dMin(x.ref)}`}</span>
      <span class="muted">fin estimée ~${A.hhmm(x.finEst)}${x.jeux != null ? ' · ' + x.jeux + ' jeux joués' : ''}</span></button>`).join('')}</div>`
      : '<p class="muted small">Aucun match en cours.</p>';
    // 4 · repos, 5 · attente
    const repos = X.repos.length ? `<p class="st-lead">Repos moyen <strong>${dMin(X.reposMoy)}</strong> · plus court <strong>${dMin(X.repos[0].min)}</strong></p>
      ${X.courts.length ? `<ul class="sx-list">${X.courts.slice(0, 8).map(r => `<li class="st-mal"><b>${pn(r.pair)}</b> ${dMin(r.min)} entre M${r.de} et M${r.vers}, lancé à ${A.hhmm(r.at)}</li>`).join('')}</ul>` : '<p class="muted small">Aucune paire relancée avec moins de 10 min de repos.</p>'}`
      : '<p class="muted small">Le repos se mesure dès qu’une paire enchaîne deux matchs lancés avec le bouton lecture.</p>';
    const attente = X.attente.length ? `<table class="tbl"><thead><tr><th>Paire</th><th>Attend depuis</th><th>Prochain</th></tr></thead><tbody>${X.attente.slice(0, 8).map(x => `<tr><td>${pn(x.pair)}</td><td>${dMin(x.min)} <span class="muted small">(${A.hhmm(x.depuis)})</span></td><td>${x.prochain ? 'M' + x.prochain.num + (x.prochain.court ? ' · ' + cn(x.prochain.court) : '') : '-'}</td></tr>`).join('')}</tbody></table>`
      : '<p class="muted small">Aucune paire n’attend son prochain match.</p>';
    // 7 · durées par format, 10 · durée conseillée
    const cur = S.tournament.durations || {};
    const fks = Object.keys(X.formats).sort();
    const formats = fks.length ? `<div class="rd-list">${fks.map(k => { const f = X.formats[k], g = k[0], est = cur[g] || E.DEFAULT_DUR[g]; return `<div class="rd"><b>${esc(k)}</b>
      <span><strong>${dMin(f.moy)}</strong> en moyenne · ${f.n} match${f.n > 1 ? 's' : ''}</span>
      <small class="muted">De ${dMin(f.court.min)} (M${f.court.num}) à ${dMin(f.long.min)} (M${f.long.num})</small>
      ${f.serres != null && f.autres != null ? `<small>Serrés <strong>${dMin(f.serres)}</strong> · autres <strong>${dMin(f.autres)}</strong></small>` : ''}
      <small class="muted">Prévu ${est} min · conseillé ${f.conseil} min</small>${f.conseil !== est ? `<button class="ghost sm" data-rd="${g}" data-v="${f.conseil}">Prévoir ${f.conseil} min</button>` : ''}</div>`; }).join('')}</div>`
      : '<p class="muted small">La durée moyenne de chaque format s’affiche dès le premier match terminé.</p>';
    // 3 et 8 · scores
    const pc = n => X.nScores ? Math.round(n / X.nScores * 100) + ' %' : '-';
    const scores = `<div class="kpis st-kpis">
      <div><span>Minutes par jeu</span><b>${X.minJeu ? X.minJeu.toFixed(1).replace('.', ',') : '-'}</b><small>sert à estimer la fin des matchs en cours</small></div>
      <div><span>Jeux par match</span><b>${X.jeuxParMatch ? X.jeuxParMatch.toFixed(1).replace('.', ',') : '-'}</b><small>en moyenne</small></div>
      <div><span>Matchs serrés</span><b>${pc(X.serres)}</b><small>2 jeux d’écart ou moins</small></div>
      <div><span>Jeu décisif</span><b>${pc(X.decisifs)}</b><small>tie-break ou super tie-break</small></div>
    </div>`;
    const changes = X.changes.length ? `<ul class="sx-list">${X.changes.map(c => `<li class="${c.plus > 0 ? 'st-mal' : ''}"><b>M${c.num}</b> en ${esc(c.fk)} au lieu de ${esc(c.de)} : ${c.plus > 0 ? '+' : c.plus < 0 ? '−' : ''}${Math.abs(c.plus)} min prévues</li>`).join('')}</ul>` : '';
    box.innerHTML = `
      <div class="card"><span class="eyebrow">En direct</span><h3>Avance ou retard</h3>${kpis}${terrains}
        ${changes ? `<h4>Formats changés à la main</h4>${changes}` : ''}</div>
      <div class="card"><span class="eyebrow">Sur les terrains</span><h3>Matchs en cours</h3>${live}</div>
      <div class="grid2">
        <div class="card"><span class="eyebrow">Paires</span><h3>Repos entre deux matchs</h3>${repos}</div>
        <div class="card"><span class="eyebrow">Paires</span><h3>Qui attend le plus</h3>${attente}</div>
      </div>
      <div class="card"><span class="eyebrow">Durées</span><h3>Durée réelle par format</h3>${formats}</div>
      <div class="card"><span class="eyebrow">Scores</span><h3>Rythme et scores</h3>${scores}</div>
      ${rien ? '<p class="muted small">Les durées, repos et scores se mesurent sur les matchs lancés avec le bouton lecture, puis terminés. Un score saisi sans lancement compte dans les matchs joués, pas dans les durées.</p>' : ''}`;
    $$('#statsBox [data-m]').forEach(b => b.onclick = () => openMatchModal(b.dataset.m));
    $$('#statsBox [data-rd]').forEach(b => b.onclick = () => send('tournament/update', { durations: Object.assign({}, S.tournament.durations, { [b.dataset.rd]: +b.dataset.v }) }));
  }

  /* =====================================================================
     07 · DIFFUSION
     ===================================================================== */
  $$('#tvViews [data-tv]').forEach(b => b.onclick = () => send('display/set', { tv: b.dataset.tv, rotate: false }));
  $('#rotate').onchange = e => send('display/set', { rotate: e.target.checked });
  const VIEWS = [['bracket', 'Tableau final'], ['classif', 'Tableau de classement'], ['poules', 'Poules / qualifs'], ['schedule', 'Programmation'], ['live', 'Scores en direct'], ['standings', 'Classement'], ['info', 'Fiche tournoi'], ['stats', 'Stats du club'], ['month', 'Tournois du mois']];
  $('#rotViews').innerHTML = VIEWS.map(([k, l]) => `<label class="chk"><input type="checkbox" value="${k}"> ${l}</label>`).join('');
  $$('#rotViews input').forEach(cb => cb.onchange = () => {
    const sel = $$('#rotViews input').filter(x => x.checked).map(x => x.value);
    if (!sel.length) { cb.checked = true; return A.toast('Gardez au moins un écran dans la rotation', 'err'); }
    send('display/set', { rotateViews: sel, rotateV2: true });
  });
  $('#rotateSec').onchange = e => send('display/set', { rotateSec: +e.target.value || 20 });
  $('#ticker').onchange = e => send('display/set', { ticker: e.target.value });
  $('#streamSel').onchange = e => send('display/set', { stream: e.target.value || null });
  $('#overlayBg').onchange = e => send('display/set', { overlay: e.target.value });
  const openTv = () => window.open(A.page + '/tv', 'padelja-tv-' + A.tid, 'popup,width=1280,height=720');
  const openOverlay = () => window.open(A.page + '/overlay', 'padelja-overlay-' + A.tid, 'popup,width=1280,height=720');
  $('#btnTv').onclick = openTv; $('#btnTv2').onclick = openTv;
  $('#btnOverlay').onclick = openOverlay; $('#btnOverlay2').onclick = openOverlay;

  let info = null;
  fetch(A.base + '/info').then(r => r.json()).then(d => { info = d; if (tab === 'diffusion') render(); });

  function renderDiffusion() {
    const d = S.display;
    $$('#tvViews [data-tv]').forEach(b => b.classList.toggle('on', b.dataset.tv === d.tv && !d.rotate));
    const rv0 = d.rotateViews || ['bracket', 'poules', 'schedule', 'live', 'standings'];
    // rotation réglée avant l'écran « Tableau de classement » : il suit le tableau final
    const rv = !d.rotateV2 && rv0.includes('bracket') && !rv0.includes('classif') ? rv0.flatMap(v => (v === 'bracket' ? ['bracket', 'classif'] : [v])) : rv0;
    $$('#rotViews input').forEach(cb => { cb.checked = rv.includes(cb.value); });
    fill($('#rotate'), d.rotate); fill($('#rotateSec'), d.rotateSec); fill($('#ticker'), d.ticker); fill($('#overlayBg'), d.overlay);
    $$('[data-obg]').forEach(b => b.setAttribute('aria-selected', b.dataset.obg === (d.overlay || 'green')));
    const opts = S.matches.filter(m => R[m.id] && (R[m.id].state === 'live' || R[m.id].state === 'ready' || m.id === d.stream)).sort((a, b) => a.num - b.num);
    const sel = $('#streamSel');
    if (document.activeElement !== sel) sel.innerHTML = `<option value="">— Aucun —</option>` + opts.map(m => `<option value="${m.id}" ${m.id === d.stream ? 'selected' : ''}>M${m.num} · ${esc(A.sideName(m, 'A'))} vs ${esc(A.sideName(m, 'B'))}${m.court ? ' · ' + esc(A.courtName(m.court)) : ''}</option>`).join('');
    const m = d.stream && S.matches.find(x => x.id === d.stream);
    if (m) {
      const r = R[m.id], sc = r.score;
      const fl = sc && !sc.manual ? E.pointFlags(r.fk, m.points, m.firstServer) : {};
      const side = s => `<div class="sp-team ${sc && sc.server === s ? 'srv' : ''}">
        <div class="sp-name">${esc(A.sideName(m, s, 'initial'))}</div>
        <div class="sp-score">${sc ? sc.sets.map(x => `<span>${x.stb ? x.stb[s] : x[s]}</span>`).join('') : ''}${sc && !sc.winner && !sc.manual ? `<span class="g">${sc.mode === 'game' ? sc.games[s] : ''}</span><span class="p">${sc.labels[s]}</span>` : ''}</div>
        ${fl[s] ? `<div class="flag">${fl[s]}</div>` : ''}
        <button class="pt big" data-spt="${s}" ${r.state === 'live' || r.state === 'ready' ? '' : 'disabled'}>+ Point</button>
        <div class="games-row"><button class="ghost" data-sgm="${s}" ${r.state === 'live' || r.state === 'ready' ? '' : 'disabled'}>+ Jeu</button><button class="ghost" data-sugm="${s}">− Jeu</button></div></div>`;
      $('#streamPad').innerHTML = `<div class="sp">${side('A')}${side('B')}</div>
        <div class="btns"><button class="ghost" id="spUndo"><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg> Annuler (Retour arrière)</button><button class="ghost" id="spSrv">Changer 1er serveur (S)</button></div>
        <p class="muted small">Raccourcis : <b>←</b> ou <b>1</b> point équipe 1 · <b>→</b> ou <b>2</b> point équipe 2 · <b>Retour arrière</b> annuler · <b>S</b> serveur.</p>`;
      $$('[data-spt]').forEach(b => b.onclick = () => send('match/point', { id: m.id, team: b.dataset.spt }));
      $$('[data-sgm]').forEach(b => b.onclick = () => send('match/game', { id: m.id, team: b.dataset.sgm }));
      $$('[data-sugm]').forEach(b => b.onclick = () => send('match/ungame', { id: m.id, team: b.dataset.sugm }));
      $('#spUndo').onclick = () => send('match/undoPoint', { id: m.id });
      $('#spSrv').onclick = () => send('match/server', { id: m.id, team: m.firstServer === 'A' ? 'B' : 'A' });
    } else $('#streamPad').innerHTML = '<p class="muted">Choisissez un match à diffuser (« prêt » ou « en cours »).</p>';
    if (info && info.key) {
      const bases = [info.origin].concat(info.online ? [] : info.lan.map(ip => `http://${ip}:${info.port}`));
      const link = (label, path, note) => `<div><b>${label}</b>${note ? ` <span class="muted small">${note}</span>` : ''}<br>${bases.map(b => `<code>${esc(b + A.page + path)}</code>`).join(' ')}</div>`;
      $('#urls').innerHTML = `<div class="ecqr"><h4>Relier une TV sans câble, par QR code</h4>
        <p class="small">1. Sur la TV (smart TV, Chromecast, Fire TV…), ouvrez <code>${esc(info.origin + '/ecran')}</code>.<br>2. Scannez le QR code affiché avec votre téléphone, ou <a href="/ecran/lier" target="_blank" rel="noopener">tapez le code ici</a>, et choisissez ce tournoi.</p></div>
        <h4>Liens à ouvrir sur un autre appareil</h4>
        ${link('Écran TV', '/tv?k=' + info.key, '(smart TV, PC branché à la télé…)')}
        ${link('Overlay OBS', '/overlay?k=' + info.key + '&bg=transparent', '(source navigateur, fond transparent)')}
        ${link('Overlay d\'un terrain', '/overlay?k=' + info.key + '&court=' + (S.courts[0] ? S.courts[0].id : 'c1'))}
        ${link('Télécommande téléphone', '/remote', '(saisie des scores)')}
        <div><b>Code PIN télécommande</b> : <span class="pin">${info.pin}</span></div>
        <p class="muted small">La clé contenue dans ces liens permet seulement d'afficher le tournoi (et de retourner les cartes du tirage). Ne la diffusez pas publiquement.</p>`;
    }
  }

  /* =====================================================================
     IMPRESSIONS / EXPORTS
     ===================================================================== */
  const DOCS = [
    ['convocations', 'Convocations', 'Heures de convocation, sans les matchs'],
    ['tableau', 'Tableau final', 'Arborescence du tableau, scores'],
    ['poules', 'Poules', 'Classements et résultats des poules'],
    ['qualifs', 'Qualifications', 'Tableau de qualification'],
    ['programmation', 'Programmation', 'Ordre des matchs par terrain, horaires'],
    ['resultats', 'Résultats', 'Tous les matchs avec scores'],
    ['classement', 'Classement final', 'Places de chaque paire'],
    ['inscrits', 'Liste des inscrits', 'Paires, classements, poids, dates'],
    ['fiche', 'Fiche tournoi', 'Infos, formats, règlement']
  ];
  $('#btnPrint').onclick = () => openModal(() => `<span class="eyebrow">Impression</span><h3>PDF, image ou story</h3>
    <p class="muted">Le document s’ouvre dans une nouvelle fenêtre : PDF ou impression, image JPEG, ou story Instagram (1080 × 1920) à partager.</p>
    <div class="docs">${DOCS.map(d => `<button class="ghost" data-doc="${d[0]}">${d[1]}<small>${d[2]}</small></button>`).join('')}</div>
    <h4>Exports tableur</h4><div class="btns"><button class="ghost" id="csvRes">Résultats (.csv Excel)</button><button class="ghost" id="csvPairs">Inscrits (.csv Excel)</button><button class="ghost" data-close>Fermer</button></div>`, box => {
    $$('[data-doc]', box).forEach(b => b.onclick = () => window.open(A.page + '/print?doc=' + b.dataset.doc, 'padelja-print', 'popup,width=1100,height=800'));
    $('#csvRes', box).onclick = () => downloadCsv('resultats', resultsRows());
    $('#csvPairs', box).onclick = () => downloadCsv('inscrits', pairsRows());
  }, { static: true });

  function resultsRows() {
    const tl = E.timeline(S, R);
    const rows = [['N°', 'Phase', 'Tour', 'Équipe 1', 'Équipe 2', 'Vainqueur', 'Score', 'Format', 'Terrain', 'Début', 'Fin']];
    S.matches.filter(m => !R[m.id].staticBye).sort((a, b) => a.num - b.num).forEach(m => {
      const r = R[m.id];
      rows.push(['M' + m.num, { P: 'Poules', Q: 'Qualifications', TF: 'Tableau final' }[m.phase], E.matchLabel(m), A.sideName(m, 'A'), A.sideName(m, 'B'),
        r.winner && r.winner !== 'BYE' ? A.pairName(r.winner) : '', E.winnerScoreText(r), r.fk, A.courtName(m.court),
        m.startedAt ? A.hhmm(m.startedAt) : (tl[m.id] ? '~' + A.hhmm(tl[m.id].start) : ''), m.endedAt ? A.hhmm(m.endedAt) : '']);
    });
    return rows;
  }
  function pairsRows() {
    const rows = [['Statut', 'NOM 1', 'Prénom 1', 'Clt 1', 'Licence 1', 'NOM 2', 'Prénom 2', 'Clt 2', 'Licence 2', 'Poids', 'Inscription', 'WC']];
    const sel = E.selection(S);
    [['Retenue', sel.main], ['Attente', sel.waiting], ['Forfait', sel.withdrawn]].forEach(([st, l]) => l.forEach(p => rows.push([st, p.p1.last, p.p1.first, p.p1.rank, p.p1.licence, p.p2.last, p.p2.first, p.p2.rank, p.p2.licence, E.weightLabel(p), p.registeredAt, p.wc ? 'oui' : ''])));
    return rows;
  }
  function downloadCsv(name, rows) {
    telecharger(name, '﻿' + rows.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(';')).join('\r\n'));
  }
  function telecharger(name, csv) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `${(S.tournament.name || 'tournoi').replace(/[^\w\- ]+/g, '').trim()}_${name}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* =====================================================================
     BOUTONS GÉNÉRAUX & RACCOURCIS
     ===================================================================== */
  /* ---------- barre d'application (téléphone) + menu « ⋯ » ---------- */
  const sheet = $('#moreSheet');
  const closeSheet = () => { sheet.classList.remove('open'); setTimeout(() => { sheet.hidden = true; }, 220); };
  const openSheet = () => { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('open')); };
  $('#abMore').onclick = openSheet;
  $$('#nav [data-plus]').forEach(b => b.onclick = openSheet);   // téléphone : « Plus » ouvre les sections rangées
  $('#abTv').onclick = () => $('#btnTv').click();
  sheet.addEventListener('click', e => {
    if (e.target === sheet) return closeSheet();
    const g = e.target.closest('[data-goto]');
    if (g) { closeSheet(); return setTab(g.dataset.goto); }
    const b = e.target.closest('[data-act]'); if (!b) return;
    closeSheet();
    if (b.dataset.act !== 'close') setTimeout(() => $('#' + b.dataset.act).click(), 60);
  });

  $('#btnUndo').onclick = () => A.undo();
  $('#btnExport').onclick = () => { location.href = A.base + '/export'; };
  $('#btnImport').onclick = () => $('#fileImport').click();
  $('#fileImport').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { try { const st = JSON.parse(rd.result); if (!st.tournament) throw 0; send('state/replace', { state: st }); A.toast('Tournoi importé', 'ok'); } catch (_) { A.toast('Fichier invalide', 'err'); } };
    rd.readAsText(f); e.target.value = '';
  };
  $('#btnDemo').onclick = () => annulable('Tournoi rempli avec 16 paires fictives', 'demo/load', { n: 16 });
  fetch('/api/me').then(r => r.json()).then(d => { if (d.user && d.user.guest) $('#guestBar').hidden = false; });
  $('#btnHelp').onclick = showHelp;

  function showHelp() {
    openModal(() => `<span class="eyebrow">Aide</span><h3>Raccourcis clavier</h3>
      <table class="tbl"><tbody>
      <tr><td><kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>8</kbd></td><td>Changer d'onglet</td></tr>
      <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>Annuler la dernière action</td></tr>
      <tr><td><kbd>Entrée</kbd></td><td>Valider une inscription</td></tr>
      <tr><td><kbd>1</kbd>…<kbd>9</kbd> (pavé numérique)</td><td>Tirage au sort : retourner la carte portant ce numéro (plusieurs chiffres puis Entrée)</td></tr>
      <tr><td><kbd>←</kbd> / <kbd>1</kbd> · <kbd>→</kbd> / <kbd>2</kbd></td><td>Point équipe 1 / équipe 2 (fiche match ouverte, ou onglet 7)</td></tr>
      <tr><td><kbd>Maj</kbd>+<kbd>←</kbd> · <kbd>Maj</kbd>+<kbd>→</kbd></td><td>Jeu pour l'équipe 1 / l'équipe 2 (score suivi aux jeux)</td></tr>
      <tr><td><kbd>Retour arrière</kbd></td><td>Annuler le dernier point</td></tr>
      <tr><td><kbd>S</kbd></td><td>Changer le premier serveur</td></tr>
      <tr><td><kbd>T</kbd> <kbd>L</kbd> <kbd>O</kbd> <kbd>P</kbd> <kbd>D</kbd> <kbd>C</kbd> <kbd>I</kbd> <kbd>S</kbd> <kbd>M</kbd> <kbd>G</kbd></td><td>Écran TV : Tableau · Tableau de classement · Poules · Programmation · Direct · Classement · Infos · Stats du club · Tournois du mois · Tirage (onglet 7)</td></tr>
      <tr><td><kbd>R</kbd></td><td>Rotation automatique de l'écran TV (onglet 7)</td></tr>
      <tr><td><kbd>Échap</kbd></td><td>Fermer la fenêtre</td></tr>
      </tbody></table><div class="btns"><button class="accent" data-close>OK</button></div>`, null, { static: true });
  }

  document.addEventListener('keydown', e => {
    const inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.altKey && /^[1-8]$/.test(e.key)) { e.preventDefault(); setTab(TABS[+e.key - 1]); return; }
    if (e.key === 'Escape' && modal) { closeModal(); return; }
    if (inField || !S) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); A.undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?') return showHelp();
    if (!modal && tab === 'tirage' && S.draw && E.currentPot(S.draw)) { if (drawKeys(e)) return; }
    const target = modal && modal.opts.matchId ? modal.opts.matchId : (tab === 'diffusion' ? S.display.stream : null);
    if (target) {
      const m = S.matches.find(x => x.id === target);
      if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return send('match/game', { id: target, team: e.key === 'ArrowLeft' ? 'A' : 'B' }); }
      if (e.key === 'ArrowLeft' || e.key === '1') { e.preventDefault(); return send('match/point', { id: target, team: 'A' }); }
      if (e.key === 'ArrowRight' || e.key === '2') { e.preventDefault(); return send('match/point', { id: target, team: 'B' }); }
      if (e.key === 'Backspace') { e.preventDefault(); return send('match/undoPoint', { id: target }); }
      if (e.key.toLowerCase() === 's' && m) return send('match/server', { id: target, team: m.firstServer === 'A' ? 'B' : 'A' });
    }
    if (modal) return;
    if (tab === 'diffusion') {
      const map = { t: 'bracket', l: 'classif', o: 'poules', p: 'schedule', d: 'live', c: 'standings', i: 'info', s: 'stats', m: 'month', g: 'draw' };
      const k = e.key.toLowerCase();
      if (map[k]) return send('display/set', { tv: map[k], rotate: false });
      if (k === 'r') return send('display/set', { rotate: !S.display.rotate });
    }
  });

  let saved = 'tournoi';
  try { saved = localStorage.getItem('padelja-tab') || 'tournoi'; } catch (e) {}
  setTab(saved);
})();
