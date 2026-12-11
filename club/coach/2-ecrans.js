/* /Dojo — coach/2-ecrans.js : les pages de l'enseignant (Aujourd'hui, Planning, Séance, Élèves,
   Messages, École, Profil). Elles s'ajoutent à la table des écrans V du Club ; les discussions de groupe,
   les notifications et la conversation privée (ui/13-suivi.js) sont celles du Club.
   Un logiciel de gestion, pas un réseau social : pas de mur, pas de favoris, pas de palmarès ni de trophées.
   Tout le contenu est posé sur des cartes opaques : titres de section (cohd) et listes (colist) compris. */
/* ---------- aides ---------- */
const fold = s =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
const coAll = () => isBureau() || !!S.super; // bureau du club ou administrateur : toute l'école
/* mes groupes, de tous mes clubs (ma clé n'est pas la même dans chaque club), filtrés par club si demandé */
const coKeyIn = cid => (cid && CO_EXT[cid] && CO_EXT[cid].key) || ME();
const coIsMe = k => k === ME() || Object.values(CO_EXT).some(c => c.key === k);
const coMainId = () => (window.RAM && RAM.live ? RAM.club : 'main');
const coClubOf = o => (o && o._club) || coMainId();
const coClubList = () =>
  [{ id: coMainId(), name: club().name }].concat(Object.keys(CO_EXT).map(id => ({ id, name: CO_EXT[id].name })));
const coInClub = o => !S.coClub || S.coClub === 'all' || coClubOf(o) === S.coClub;
const coGroups = (scope, any) =>
  GROUPS.filter(g => g.type === 'train' && !g.old && g.coach === coKeyIn(g._club) && (any || coInClub(g)));
const coStu = g => g.mem.concat(g.ext || []);
const coEl = id => ELEVES.find(e => e.id === id);
const coDow = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
/* dates d'un groupe entre deux jours (inclus) */
function coDates(g, from, to) {
  const out = [],
    f0 = from,
    t0 = to;
  if (g.once) return g.once >= from && g.once <= to ? [g.once] : []; // séance ponctuelle (cours individuel)
  if (g.from && g.from > from) from = g.from; // un cycle : de sa première à sa dernière séance
  if (g.to && g.to < to) to = g.to;
  for (let d = from; d <= to; d = isoIn(1, d)) if (trainOn(g, d)) out.push(d);
  // séances ajoutées au groupe en dehors de son créneau ou de ses dates (Programmer des séances)
  (g.extra || []).forEach(d => d >= f0 && d <= t0 && !out.includes(d) && out.push(d));
  return out.sort();
}
/* un groupe : des élèves qui jouent ensemble chaque semaine (avec sa discussion) ; une séance ponctuelle n'en est pas un */
const coIsGrp = g => !g.once;
// cycle terminé : sa dernière séance est passée, ou l'enseignant l'a terminé lui-même (fini)
// — mais un cycle dont il reste des séances à poser n'est pas terminé tant que sa dernière date a moins de 3 mois
const coInacheve = g => !!g.to && !g.fini && g.to >= isoIn(-92) && !!REGLES.cycleOuvert(g);
const coOver = g => !!g.to && (!!g.fini || (g.to < TODAY && !coInacheve(g)));
/* créneau d'un groupe : « mardi 18 h » chaque semaine, ou la date d'une séance ponctuelle */
const coSlot = g =>
  g.once ? fmtD(g.once) + ' · ' + g.h : g.libre ? 'Sans créneau, dates une par une' : DAYS[g.day] + ' ' + g.h;
const sesKey = (g, d) => g.id + '.' + d;
/* autres clubs où j'enseigne, lus à part (coach/4-finitions.js) : { id: { name, key, role, groups, seances } }.
   Leurs groupes ont _club ; on les voit dans Aujourd'hui, Planning et Statistiques, on les modifie en ouvrant ce club. */
const CO_EXT = {};
const coMulti = () => Object.keys(CO_EXT).length > 0;
/* à chaque club ouvert (au démarrage ou après un changement), les autres sont relus */
let coExtFor = null;
function coExtCheck() {
  if (window.RAM && RAM.live && coExtFor !== RAM.club && typeof coLoadExt === 'function') {
    coExtFor = RAM.club;
    coLoadExt();
  }
}
const coClubName = g => (g._club ? CO_EXT[g._club].name : club().name);
const sesFind = (g, d) => SEANCES.find(s => s.id === sesKey(g, d) && (s._club || '') === (g._club || ''));
const isCx = (g, d) => (g.cancel || []).includes(d);
const monday = off => {
  const dow = (coDow(TODAY) + 6) % 7;
  return isoIn(-dow + 7 * (off || 0));
};
const coAllGroups = scope => coGroups(scope);
/* toutes les séances d'une période, triées : { g, d, s } ; all : de tous mes clubs */
/* les autres groupes que j'enseigne en partie : enseignant d'un cycle, remplaçant d'une séance (regles.js coachDe) */
const coMentionsMe = g =>
  (g.cycles || []).some(c => coIsMe(c.coach) || (c.coachH || []).some(h => coIsMe(h.coach))) ||
  (g.coachH || []).some(h => coIsMe(h.coach)) ||
  SEANCES.some(s => s.g === g.id && (s._club || '') === (g._club || '') && coIsMe(s.coach));
function coSessions(from, to, scope, all) {
  const mine = all ? coAllGroups(scope) : coGroups(scope),
    autres = GROUPS.filter(
      g => g.type === 'train' && !g.old && !mine.includes(g) && (all || coInClub(g)) && coMentionsMe(g)
    );
  return mine
    .flatMap(g => coDates(g, from, to).map(d => ({ g, d, s: sesFind(g, d) })))
    .concat(
      autres.flatMap(g =>
        coDates(g, from, to)
          .map(d => ({ g, d, s: sesFind(g, d) }))
          .filter(x => coIsMe(REGLES.coachDe(x.g, x.d, x.s)))
      )
    )
    .sort((a, b) => a.d.localeCompare(b.d) || hMin(hAt(a.g, a.d)) - hMin(hAt(b.g, b.d)));
}
/* présence fusionnée d'une séance (appel de /Dojo et de /Buvette : regles.js presDe) */
const coPresOf = x => REGLES.presDe(x.s, x.g, x.d);
/* l'enseignant effectif d'une séance : remplaçant, cycle, groupe */
const coCoachOf = (g, d) => REGLES.coachDe(g, d, sesFind(g, d));
/* un élève abonné (abonnement en cours) : étiquette sur sa fiche et sur ses séances */
const coAbonne = k => !!REGLES.aboEnCours((coEl(k) || {}).achats, TODAY);
const coAboTag = k => (coAbonne(k) ? '<span class="tag coabo">Abonné</span>' : '');
/* élèves suivis : ceux de mes groupes (ou de toute l'école) et les fiches créées à la main */
function coStudents() {
  const ids = new Set();
  coGroups('', true).forEach(g => coStu(g).forEach(k => ids.add(k)));
  ELEVES.forEach(e => ids.add(e.id));
  return [...ids].filter(k => M[k] || coEl(k));
}
const coAv = (id, c = 'sm') =>
  M[id]
    ? av(id, c)
    : `<span class="av ${c}" data-pk="${id}" style="--h:${hue(id)}">${svName(id)
        .split(' ')
        .map(w => w[0])
        .join('')
        .slice(0, 2)}</span>`;
/* avatars d'un petit groupe d'élèves, l'un sur l'autre */
const coStack = (ks, n = 4) =>
  ks.length
    ? `<span class="costack">${ks
        .slice(0, n)
        .map(k => coAv(k))
        .join('')}${ks.length > n ? `<span class="av sm">+${ks.length - n}</span>` : ''}</span>`
    : '';
/* les élèves dans une boîte du planning : photo (ou initiales) et nom ; la boîte reste le seul bouton (l'avatar n'ouvre pas de
   fiche). Autant d'élèves que la hauteur le permet, puis « +3 » ; large (vue Jour) : plusieurs par ligne */
function coSesEleves(g, h, large) {
  const l = coStu(g)
    .slice()
    .sort((a, b) => svName(a).localeCompare(svName(b), 'fr'));
  if (!l.length) return '';
  const lignes = Math.max(1, Math.floor((h - (large ? 34 : 44)) / 22)),
    max = large ? lignes * 4 : lignes,
    vus = l.slice(0, max),
    plus = l.length - vus.length;
  return `<span class="cogel${large ? ' large' : ''}">${vus.map((k, i) => `<span class="cogk">${coAv(k, 'xs').replace(/ data-pk="[^"]*"/, '')}<span class="cogn">${esc(svName(k))}</span>${plus && i === vus.length - 1 ? `<b class="cogplus">+${plus}</b>` : ''}</span>`).join('')}</span>`;
}
/* élèves d'une séance : les présents si l'appel est fait, sinon les inscrits */
const coWho = x => {
  const p = x.s && x.s.pres ? Object.keys(x.s.pres).filter(k => x.s.pres[k] === 'P') : [];
  return p.length ? p : coStu(x.g);
};
const coNames = ks => (ks.length > 2 ? ks.map(k => svFirst(k)).join(', ') : ks.map(k => svName(k)).join(' et '));
const coSport = id =>
  (coEl(id) || {}).sport || (GROUPS.find(g => g.type === 'train' && coStu(g).includes(id)) || {}).sport || 'Tennis';
const coLvl = id => {
  const e = coEl(id),
    sc = SCALES[coSport(id)];
  return e && e.lvl ? sc.levels.find(l => l.n === e.lvl) : null;
};
const coGroupsOf = id => GROUPS.filter(g => g.type === 'train' && coIsGrp(g) && !coOver(g) && coStu(g).includes(id));
/* séances faites par chaque élève (noté présent) : { clé: { n, h } } */
function coDone() {
  const o = {};
  SEANCES.forEach(s => {
    if (!s.pres || s.d > TODAY) return;
    const g = GROUPS.find(x => x.id === s.g && (x._club || '') === (s._club || '')),
      h = g ? durMin(durAt(g, s.d)) / 60 : 1;
    Object.keys(s.pres).forEach(k => {
      if (s.pres[k] !== 'P') return;
      const x = (o[k] = o[k] || { n: 0, h: 0 });
      x.n++;
      x.h += h;
    });
  });
  return o;
}
const presLbl = { P: 'Présent', E: 'Excusé', A: 'Absent' },
  PRES_IC = { P: 'check', E: 'excuse', A: 'x' };
const plural = (n, w, ws) => n + ' ' + (n > 1 ? ws || w + 's' : w);
const coVideosTodo = () =>
  SUIVI.filter(
    x =>
      x.k === 'video' &&
      !x.re &&
      M[x.by] &&
      x.by === x.to &&
      !SUIVI.some(y => y.re === x.id) &&
      coStudents().includes(x.to)
  );
const coUnread = () => coStudents().reduce((a, k) => a + (svOf(k).length ? svUnread(k) : 0), 0);
/* titre de section sur sa barre opaque ; liste sur sa carte ; message vide dans une carte */
const hd = (t, extra) => `<h2 class="cohd"><span>${t}</span>${extra || ''}</h2>`;
const list = rows => `<div class="card colist">${rows}</div>`;
const none = (i, t, s) => `<div class="card">${empty(i, t, s)}</div>`;
const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');
/* carte d'une séance du planning : la carte commune (ui/1-briques.js) */
/* avecDate : la date en grand dans la boîte de l'heure (Historique, sans en-tête de jour) */
function coSesCard(x, big, avecDate) {
  const { g, d, s } = x,
    cx = isCx(g, d),
    st = coStu(g),
    pr = coPresOf(x),
    nP = Object.keys(pr).length ? Object.values(pr).filter(v => v === 'P').length : null,
    loc = (g.loc || {})[d] || g.defLoc || 'En salle',
    qui = REGLES.coachDe(g, d, s),
    cyTh = (REGLES.cycleDe(g, d) || {}).theme;
  return evCard({
    cat: 'ens',
    t: hAt(g, d),
    dt: avecDate ? d : undefined,
    cx,
    go: `data-a="open" data-v="seance" data-id="${sesKey(g, d)}"`,
    title: esc(g.name),
    lines: [
      g.goal && !g.nv ? ['target', `Objectif : ${esc(g.goal)}`, 'cogoal'] : null,
      st.length
        ? [
            'user',
            `<span class="coppl">${st.map(k => `<span class="copp${pr[k] === 'A' ? ' abs' : ''}">${coAv(k, 'xs')}<span>${esc(svName(k))}</span>${coAboTag(k)}</span>`).join('')}</span>`,
            'costu'
          ]
        : ['user', 'Aucun élève', 'muted'],
      [
        'clock',
        durAt(g, d) + (qui && !coIsMe(qui) && M[qui] ? ' · ' + first(qui) : '') + (s && s.coach ? ' · remplaçant' : ''),
        'muted'
      ],
      s && s.theme
        ? ['ladder', esc(s.theme), 'cotheme']
        : cyTh
          ? ['ladder', 'Cycle : ' + esc(cyTh), 'muted']
          : big && !cx
            ? ['ladder', 'Thème à définir', 'muted']
            : null
    ],
    tags:
      (cx ? evCx('Cours annulé') : evLoc(loc)) +
      sportTag(g.sport) +
      (coMulti() ? `<span class="tag coclub">${ic('club')}${esc(coClubName(g))}</span>` : '') +
      evTag(nP != null && d <= TODAY ? nP + '/' + st.length + ' présents' : plural(st.length, 'élève'))
  });
}
/* ---------- Aujourd'hui : premiers pas, chiffres, cours du jour et du lendemain, ce qui reste à faire ---------- */
function coSetup() {
  const mine = coGroups('me'),
    ses = SEANCES.filter(s => mine.some(g => g.id === s.g)),
    // chaque étape se coche toute seule quand elle est faite, ou à la main en touchant sa case (coOf().setup)
    faits = coOf().setup || [],
    steps = [
      ['Ma fiche enseignant', 'Diplôme, coordonnées, tarifs, réservation', !!proOf(ME()).on, 'data-a="coPro"'],
      ['Mes groupes', 'Créés ici, visibles dans /Buvette', mine.length > 0, 'data-a="coNewGrp"'],
      [
        'Thèmes des séances',
        'Préparer les prochaines séances',
        ses.some(s => s.theme && s.d >= TODAY),
        'data-a="tab" data-t="planning"'
      ],
      [
        'Premier appel',
        'Présent, excusé ou absent',
        ses.some(s => s.pres && Object.keys(s.pres).length),
        'data-a="tab" data-t="planning"'
      ],
      [
        'Premier bilan ou message',
        'Reçu par l’élève dans /Buvette',
        SUIVI.some(x => coIsMe(x.by)),
        'data-a="tab" data-t="msgs"'
      ]
    ],
    ok = (s, i) => s[2] || faits.includes(i),
    n = steps.filter(ok).length;
  if (n === steps.length) return '';
  return `<div class="card setup"><span class="kicker">Premiers pas · ${n} sur ${steps.length}</span><span class="bar"><i style="width:${(n * 100) / steps.length}%"></i></span>${steps.map((s, i) => `<div class="item cosetupl"><span class="chk ${ok(s, i) ? 'on' : ''}" role="checkbox" tabindex="0" aria-checked="${ok(s, i)}" aria-label="${s[0]} : ${ok(s, i) ? 'fait' : 'à faire'}" ${s[2] ? 'aria-disabled="true"' : `data-a="coSetupTick" data-i="${i}"`}>${ok(s, i) ? ic('check') : ''}</span><button class="grow cosetupb" ${s[3]}><span class="nm">${s[0]}</span><br><span class="muted small">${s[1]}</span></button></div>`).join('')}</div>`;
}
/* vrai compte sans club où enseigner, ou adhérent sans rôle d'enseignant : ce qu'il faut faire */
function coNoClub() {
  if (!(window.RAM && RAM.user)) return '';
  if (!RAM.live)
    return `<div class="card"><span class="kicker">Ton club</span><p>Tu n'es encore dans aucun club. Rejoins le club où tu enseignes avec son code : le bureau te donnera ensuite le rôle d'enseignant.</p><button class="btn full" data-a="ramStart">Rejoindre mon club</button></div>`;
  if (!isAdmin())
    return `<div class="card"><span class="kicker">Rôle à demander</span><p>Dans ${esc(club().name)}, ton compte est celui d'un adhérent. Demande au bureau de te donner le rôle <b>Enseignant</b> (Profil de l'adhérent, Accès à l'appli) pour retrouver tes groupes ici.</p></div>`;
  return '';
}
/* les réglages de l'enseignant (OFFRES, coach/5-formules.js) : pas encore là au premier affichage */
const coOf = () => (typeof OFFRES !== 'undefined' ? OFFRES : {});
/* les bilans à écrire : séances faites depuis tant de jours (ou depuis cette date), sans bilan ni brouillon.
   Le bilan d'une séance reste facultatif : ces rappels ne viennent que si l'enseignant les demande (coOf().rappelBilans) ;
   sinon, seuls les bilans et objectifs de cycle sont rappelés (coCycTodo). */
const coBilansTodo = jours =>
  !coOf().rappelBilans
    ? []
    : coSessions(typeof jours === 'string' ? jours : isoIn(-jours), TODAY, 'me').filter(
        x =>
          !isCx(x.g, x.d) &&
          !(x.s && (x.s.recap || x.s.noRecap)) &&
          x.d <= TODAY &&
          !BROUILLONS.some(b => b.id === sesKey(x.g, x.d))
      );
/* les cycles de mes groupes qui attendent leurs objectifs ou leur bilan de fin de cycle (regles.js cycleTodo) */
const coCycTodo = () =>
  coGroups('', true)
    .filter(g => coIsGrp(g) && !g.once)
    .flatMap(g =>
      (g.cycles || [])
        .filter(c => !c.coach || c.coach === g.coach)
        .map(c => ({ g, c, k: REGLES.cycleTodo(g, c, TODAY) }))
        .filter(x => x.k)
    );
const coCycItem = x =>
  `<button class="item" data-a="coCycleCfg" data-id="${x.g.id}" data-c="${x.c.id}"><span class="tile">${ic(x.k === 'obj' ? 'target' : 'doc')}</span><span class="grow"><span class="nm">${x.k === 'obj' ? 'Objectifs du cycle' : 'Bilan de fin de cycle'}</span><br><span class="muted small">${esc(x.g.name)} · ${esc(x.c.nom || 'Cycle')}</span></span><span class="tag">${x.k === 'obj' ? 'À fixer' : 'À écrire'}</span><span class="cochev" aria-hidden="true">${ic('back')}</span></button>`;
/* ---------- Suivi : ce qu'il reste à écrire et à encaisser ---------- */
const CO_SUIVI_J = 30;
/* le début d'une période de filtre ; « tout confondu » : la plus ancienne séance connue, deux ans au moins */
function coDepuis(p) {
  const y = TODAY.slice(0, 4),
    m = +TODAY.slice(5, 7);
  if (p === 'j30') return isoIn(-CO_SUIVI_J);
  if (p === 'mois') return TODAY.slice(0, 8) + '01';
  if (p === 'tri') return y + '-' + String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, '0') + '-01';
  if (p === 'saison') return coSeasonStart();
  if (p === 'an') return y + '-01-01';
  return GROUPS.reduce((d, g) => {
    const x = g.once || g.from || '';
    return x && x < d ? x : d;
  }, isoIn(-730));
}
const coFiltre = (a, cur, l) =>
  l
    .map(([v, t]) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`)
    .join('');
const coSuiviN = () =>
  coBilansTodo(CO_SUIVI_J).length +
  BROUILLONS.length +
  coCycTodo().length +
  (typeof coPayTodo === 'function' ? coPayTodo().length : 0);
function coSuivi() {
  const sel = !!S.coSel,
    pick = S.coPick || [],
    perB = S.suiviB || 'j30',
    perP = S.suiviP || 'saison',
    depP = coDepuis(perP),
    dues = coPayTodo(depP).filter(p => !p.d || p.d >= depP),
    selP = !!S.coSelP,
    pickP = S.coPickP || [],
    total = dues.reduce((a, p) => a + (+p.m || 0), 0),
    cyc = coCycTodo(),
    rap = !!coOf().rappelBilans,
    l = [],
    ids = [],
    bil = (id, icn, t, sub) => {
      ids.push(id);
      l.push(
        sel
          ? `<button class="item cosel" data-a="coPick" data-id="${id}" aria-pressed="${pick.includes(id)}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">${t}</span><br><span class="muted small">${sub}</span></span>${pick.includes(id) ? '<span class="tag ac">Sélectionné</span>' : '<span class="tag">À écrire</span>'}</button>`
          : `<button class="item" data-a="open" data-v="seance" data-id="${id}"><span class="tile">${ic(icn)}</span><span class="grow"><span class="nm">${t}</span><br><span class="muted small">${sub}</span></span><span class="tag">${icn === 'edit' ? 'Brouillon' : 'À écrire'}</span><span class="cochev" aria-hidden="true">${ic('back')}</span></button>`
      );
    };
  BROUILLONS.forEach(b => {
    const g = grp(b.g);
    if (g)
      bil(
        b.id,
        'edit',
        esc(g.name),
        `${fmtD(b.d)} · brouillon à publier${b.src === 'claude' ? ' · préparé par Claude' : ''}`
      );
  });
  coBilansTodo(coDepuis(perB))
    .sort((a, b) => b.d.localeCompare(a.d))
    .forEach(x => bil(sesKey(x.g, x.d), 'doc', esc(x.g.name), fmtD(x.d)));
  S.coBil = ids;
  S.coPayIds = dues.map(p => p.id);
  const tile = (i, n, t) => `<div class="cotile">${ic(i)}<b>${n}</b><span>${t}</span></div>`;
  return `<div class="pad cowide"><div class="cotiles cosuivit">${tile('doc', ids.length + cyc.length, ids.length + cyc.length > 1 ? 'Bilans à écrire' : 'Bilan à écrire')}${tile('euro', dues.length, dues.length > 1 ? 'Paiements à régulariser' : 'Paiement à régulariser')}${tile('euro', eur(total), 'À encaisser')}</div>
${hd(ic('target') + 'Bilans à écrire · cycles')}${cyc.length ? list(cyc.map(coCycItem).join('')) : none('check', 'Rien à faire sur tes cycles', 'Objectifs fixés au début, bilan écrit à la fin.')}
${hd(ic('doc') + 'Bilans de séance', `<button class="chip" data-a="coRappelBil" aria-pressed="${rap}">${rap ? 'Rappels activés' : 'Sans rappel'}</button>${ids.length ? `<button class="chip" data-a="coSelMode" aria-pressed="${sel}">${sel ? 'Terminé' : 'Sélectionner'}</button>` : ''}${rap ? `<button class="btn ghost cofbtn" data-a="coSuiviBO" aria-expanded="${!!S.suiviBO}" aria-label="Filtrer par période">${ic('funnel')}${perB !== 'j30' ? '<i class="codot"></i>' : ''}</button>` : ''}`)}${
    rap && S.suiviBO
      ? `<div class="chips">${coFiltre('coSuiviB', perB, [
          ['j30', '30 derniers jours'],
          ['tri', 'Ce trimestre'],
          ['saison', 'Cette saison'],
          ['tout', 'Tout confondu']
        ])}</div>`
      : ''
  }${l.length ? list((sel ? coSelBar(true) : '') + l.join('')) : rap ? none('check', 'Tous les bilans sont écrits', 'Sur la période choisie.') : `<div class="card"><p class="muted small">Le bilan d’une séance est facultatif : il s’écrit depuis la séance, quand tu veux. Active les rappels pour retrouver ici les séances sans bilan.</p></div>`}
${hd(ic('euro') + 'Paiements à régulariser', `${dues.length ? `<button class="chip" data-a="coSelModeP" aria-pressed="${selP}">${selP ? 'Terminé' : 'Sélectionner'}</button>` : ''}<button class="btn ghost cofbtn" data-a="coSuiviPO" aria-expanded="${!!S.suiviPO}" aria-label="Filtrer par période">${ic('funnel')}${perP !== 'saison' ? '<i class="codot"></i>' : ''}</button>`)}${
    S.suiviPO
      ? `<div class="chips">${coFiltre('coSuiviP', perP, [
          ['mois', 'Ce mois-ci'],
          ['tri', 'Ce trimestre'],
          ['saison', 'Cette saison'],
          ['an', 'Cette année'],
          ['tout', 'Tout confondu']
        ])}</div>`
      : ''
  }${selP ? coSelBarP() : ''}${dues.length ? list(dues.map(p => `<button class="item${selP ? ' cosel' : ''}" ${selP ? `data-a="coPickP" data-id="${esc(p.id)}" aria-pressed="${pickP.includes(p.id)}"` : p.go}><span class="${selP ? 'cochk' : 'tile'}"${selP ? ' aria-hidden="true"' : ''}>${ic(selP ? 'check' : 'euro')}</span><span class="grow"><span class="nm">${p.t}</span><br><span class="muted small">${p.sub}</span></span>${p.m ? `<span class="tag cost todo">${eur(p.m)}</span>` : ''}</button>`).join('')) : none('check', 'Tout est réglé', 'Aucun paiement en attente sur cette période.')}</div>`;
}
function coToday() {
  coExtCheck();
  if (typeof coLocInit === 'function') coLocInit();
  const today = coSessions(TODAY, TODAY, 'me', 1),
    tom = coSessions(isoIn(1), isoIn(1), 'me', 1),
    wk = coSessions(monday(0), isoIn(6, monday(0)), 'me', 1).filter(x => !isCx(x.g, x.d)),
    todoB = coBilansTodo(7),
    vids = coVideosTodo(),
    un = coUnread(),
    todo = [];
  // bilans : à écrire ou en brouillon ; en mode sélection, on les coche comme des mails pour les retirer d'un coup
  const sel = !!S.coSel,
    pick = S.coPick || [],
    bil = (id, icn, t, sub) =>
      sel
        ? `<button class="item cosel" data-a="coPick" data-id="${id}" aria-pressed="${pick.includes(id)}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">${t}</span><br><span class="muted small">${sub}</span></span></button>`
        : `<button class="item" data-a="open" data-v="seance" data-id="${id}"><span class="tile">${ic(icn)}</span><span class="grow"><span class="nm">${t}</span><br><span class="muted small">${sub}</span></span></button>`,
    bilIds = [];
  todoB.forEach(x => {
    bilIds.push(sesKey(x.g, x.d));
    todo.push(bil(sesKey(x.g, x.d), 'doc', 'Bilan à écrire', `${esc(x.g.name)} · ${fmtD(x.d)}`));
  });
  BROUILLONS.forEach(b => {
    const g = grp(b.g);
    if (!g) return;
    bilIds.push(b.id);
    todo.push(
      bil(
        b.id,
        'edit',
        'Bilan en brouillon à publier',
        `${esc(g.name)} · ${fmtD(b.d)}${b.src === 'claude' ? ' · préparé par Claude' : ''}`
      )
    );
  });
  S.coBil = bilIds; // pour « Tout sélectionner »
  // cycles : objectifs à fixer au début, bilan à écrire à la fin
  if (!sel) coCycTodo().forEach(x => todo.push(coCycItem(x)));
  vids.forEach(v =>
    todo.push(
      `<button class="item" data-a="open" data-v="dm" data-id="${v.to}"><span class="tile">${ic('video')}</span><span class="grow"><span class="nm">Vidéo à analyser</span><br><span class="muted small">${esc(svName(v.to))} · ${esc((v.txt || '').slice(0, 60))}</span></span></button>`
    )
  );
  if (un)
    todo.push(
      `<button class="item" data-a="tab" data-t="msgs"><span class="tile">${ic('chat')}</span><span class="grow"><span class="nm">${plural(un, 'message non lu', 'messages non lus')}</span><br><span class="muted small">Réponses de tes élèves</span></span><span class="cnt">${un}</span></button>`
    );
  const dues = typeof coPayTodo === 'function' ? coPayTodo() : [];
  dues
    .slice(0, 4)
    .forEach(p =>
      todo.push(
        `<button class="item" ${p.go}><span class="tile">${ic('euro')}</span><span class="grow"><span class="nm">${p.t} · à régulariser</span><br><span class="muted small">${p.sub}</span></span>${p.m ? `<span class="tag cost todo">${eur(p.m)}</span>` : ''}</button>`
      )
    );
  if (dues.length > 4)
    todo.push(
      `<button class="item" data-a="coPayGo"><span class="tile">${ic('euro')}</span><span class="grow"><span class="nm">Tous les paiements à régulariser</span><br><span class="muted small">${dues.length} au total, dans Suivi</span></span></button>`
    );
  const hrs = wk.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0) / 60;
  // élèves actifs : inscrits à un groupe en cours, ou venus dans les 90 derniers jours
  const actifs = new Set(
    coGroups('', true)
      .filter(g => coIsGrp(g) && !coOver(g))
      .flatMap(coStu)
  );
  SEANCES.forEach(x => {
    if (x.d >= isoIn(-90) && x.pres) Object.keys(x.pres).forEach(k => x.pres[k] === 'P' && actifs.add(k));
  });
  const tile = (i, n, l) => `<div class="cotile">${ic(i)}<b>${n}</b><span>${l}</span></div>`;
  return `<div class="pad cowide">${coNoClub()}${hd('Raccourcis')}<div class="card cotools coshort"><button class="btn ghost" data-a="newPost" data-k="stage">${ic('racket')}Créer un stage</button><button class="btn ghost" data-a="nvNew" data-m="cours">${ic('school')}Créer une séance collective</button><button class="btn ghost" data-a="coPdPick">${ic('racket')}Créer une partie dirigée</button><button class="btn ghost" data-a="newPost" data-k="anim">${ic('users')}Créer une animation</button><button class="btn ghost" data-a="coNewMsg">${ic('chat')}Écrire à un élève</button><button class="btn ghost" data-a="coNewGrpMsg">${ic('chat')}Écrire à un groupe</button><button class="btn ghost" data-a="open" data-v="forms">${ic('poll')}Formulaires</button><button class="btn ghost" data-a="coContentPick">${ic('spark')}Donner du contenu</button><button class="btn ghost" data-a="coTimer">${ic('timer')}Minuteur</button><button class="btn ghost" data-a="open" data-v="aide">${ic('info')}Aide</button></div>${coSetup()}<div class="cotiles">${tile('cal', today.filter(x => !isCx(x.g, x.d)).length, "Séances aujourd'hui")}${tile('clock', fr(hrs), 'Heures cette semaine')}${tile('users', actifs.size, 'Élèves actifs')}${tile('video', vids.length, 'Vidéos à traiter')}</div>
<div class="cobento"><div class="cobmain">${evDay(TODAY, (today.length ? today.map(x => coSesCard(x, 1)).join('') : typeof crAffDu === 'function' && crAffDu(TODAY).length ? '' : none('cal', 'Pas de cours aujourd’hui', '')) + (typeof crCartes === 'function' ? crCartes(TODAY) : ''))}
${tom.length ? evDay(isoIn(1), tom.map(x => coSesCard(x, 1)).join('')) : ''}</div>
<div class="cobside">${hd(ic('check') + 'À traiter', S.coBil.length ? `<button class="chip" data-a="coSelMode" aria-pressed="${sel}">${sel ? 'Terminé' : 'Sélectionner'}</button>` : '')}${sel ? coSelBar() : ''}${todo.length ? list((sel ? todo.slice(0, S.coBil.length) : todo).join('')) : none('check', 'Tout est à jour', 'Bilans écrits, vidéos analysées, messages lus.')}
</div></div>`;
}
/* ---------- Planning : semaine par semaine, mes cours ou toute l'école ---------- */
/* jour affiché sur téléphone : aujourd'hui dans la semaine en cours, sinon le premier de la semaine, ou celui choisi */
function coPlDay() {
  if (Number.isInteger(S.pl.d) && (S.pl.d > 0 || S.pl.w)) return S.pl.d;
  return S.pl.w ? 0 : (coDow(TODAY) + 6) % 7;
}
/* collectifs à moi qui n'ont pas encore leur minimum : ils ne bloquent rien et ne comptent pas comme des cours ;
   pas de rappel une fois la date passée, ni pour un collectif « complet dès le départ » (l'enseignant y ajoute ses élèves lui-même) */
const coCollAtt = d =>
  posts
    .filter(
      p =>
        d >= TODAY &&
        p.kind === 'niveaux' &&
        p.nv &&
        !p.nv.complet &&
        !p.arch &&
        coIsMe(p.by) &&
        (p.nv.dates || []).includes(d)
    )
    .filter(p => !nvState(p.nv, d).win)
    .map(p => ({ p, n: Object.values(nvState(p.nv, d).lists).flat().length }));
const coCollHtml = d =>
  coCollAtt(d)
    .map(
      ({ p, n }) =>
        `<button class="cofree coatt" data-a="open" data-v="post" data-id="${p.id}">${ic('users')}<span>${p.nv.demande ? 'Demande d’élève' : 'Collectif en attente'} · ${esc(p.nv.time)} · ${plural(n, 'inscrit')}</span></button>`
    )
    .join('');
const COVUES = [
  ['jour', 'Jour'],
  ['semaine', 'Semaine'],
  ['mois', 'Mois']
];
const coVueTabs = () =>
  `<div class="chips covue" role="group" aria-label="Vue du planning">${COVUES.map(([v, l]) => `<button class="chip" data-a="coVue" data-k="${v}" aria-pressed="${(S.pl.v || 'semaine') === v}">${l}</button>`).join('')}</div>`;
const coPlanTools = () =>
  `<div class="card cotopact">${[
    ['coNewSes', '', 'plus', 'Séance', 'Ajouter une séance'],
    ['crNew', '', 'clock', 'Créneau', 'Ajouter un créneau (administratif, réunion…)'],
    ['coNewGrp', '', 'users', 'Groupe', 'Créer un groupe'],
    ['nvNew', 'data-m="cours"', 'school', 'Collectif', 'Ouvrir un collectif'],
    ['coPdPick', '', 'racket', 'Partie dirigée', 'Créer une partie dirigée'],
    ['open', 'data-v="histo"', 'cal', 'Historique', 'Historique des séances']
  ]
    .map(
      ([a, x, icn, l, tout], i) =>
        `<button class="btn${i ? ' ghost' : ''}" data-a="${a}" ${x} aria-label="${tout}">${ic(icn)}<span>${l}</span></button>`
    )
    .join('')}</div>${coVueTabs()}`;
/* la sélection du club, dans l'en-tête de Planning, Élèves, Statistiques et Historique (quand j'enseigne dans plusieurs clubs) */
const coTopClub = () =>
  coMulti()
    ? `<label class="cotopclub" title="Club affiché"><span class="sr">Club affiché</span><span class="cotc-i" aria-hidden="true">${ic('club')}${S.coClub && S.coClub !== 'all' ? '<i class="cotc-d"></i>' : ''}</span><select id="co-topclub" data-rl-hote=".cotopclub" data-rl-min="240"><option value="all"${!S.coClub || S.coClub === 'all' ? ' selected' : ''}>Tous mes clubs</option>${coClubList()
        .map(c => `<option value="${c.id}"${S.coClub === c.id ? ' selected' : ''}>${esc(c.name)}</option>`)
        .join('')}</select></label>`
    : '';
/* ---------- vue jour : un quadrillage d'heures ; le libre en fond, les cours dessus ---------- */
const CO_H = 76; // hauteur d'une heure, en pixels
/* ligne de l'heure actuelle, comme dans un agenda : sur le jour d'aujourd'hui, elle descend en temps réel
   (data-lo : première heure de la grille, data-h : hauteur d'une heure en pixels) */
const coMinNow = () => {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
};
const coNow = (lo, hi, h, style) => {
  const m = coMinNow();
  return m < lo * 60 || m > hi * 60
    ? ''
    : `<div class="conow" data-lo="${lo}" data-hi="${hi}" data-h="${h}" style="top:${((m - lo * 60) / 60) * h}px;${style}" aria-hidden="true"><i></i></div>`;
};
setInterval(() => {
  const m = coMinNow();
  document.querySelectorAll('.conow').forEach(el => {
    const lo = +el.dataset.lo,
      hi = +el.dataset.hi;
    el.hidden = m < lo * 60 || m > hi * 60;
    el.style.top = ((m - lo * 60) / 60) * +el.dataset.h + 'px';
  });
}, 30000);
/* placement des événements d'une journée (séances, créneaux, tournois /Pista), recalculé à chaque affichage :
   seuls ceux qui se chevauchent se partagent la largeur (groupe), chacun s'étire sur les colonnes libres à sa droite
   (Baptiste, 29/11/2026 : une boîte prend toute la largeur disponible à son créneau). Pose lane, span et nb. */
function coPlace(items) {
  const l = items.slice().sort((a, b) => a.du - b.du || b.au - a.au);
  let groupe = [],
    fin = -1;
  const ferme = () => {
    const lanes = [];
    groupe.forEach(it => {
      let k = lanes.findIndex(f => f <= it.du);
      if (k < 0) k = lanes.length;
      lanes[k] = it.au;
      it.lane = k;
    });
    const nb = Math.max(1, lanes.length);
    groupe.forEach(it => {
      it.nb = nb;
      it.span = 1;
      for (let k = it.lane + 1; k < nb; k++) {
        if (groupe.some(o => o !== it && o.lane === k && o.du < it.au && o.au > it.du)) break;
        it.span++;
      }
    });
    groupe = [];
  };
  l.forEach(it => {
    if (groupe.length && it.du >= fin) ferme();
    groupe.push(it);
    fin = Math.max(groupe.length > 1 ? fin : -1, it.au);
  });
  if (groupe.length) ferme();
  return items;
}
function coPlanJour() {
  const d = S.pl.j || TODAY,
    l = coSessions(d, d, '', 1),
    libres = typeof coLibre === 'function' ? coLibre(d) : [],
    crs = typeof crAffDu === 'function' ? crAffDu(d) : [],
    bornes = l
      .flatMap(x => [hMin(hAt(x.g, x.d)), hMin(hAt(x.g, x.d)) + durMin(durAt(x.g, x.d))])
      .concat(libres.flatMap(p => [p.du, p.au]))
      .concat(crs.flatMap(c => [c.du, c.au])),
    lo = Math.floor(Math.min(8 * 60, ...bornes) / 60),
    hi = Math.ceil(Math.max(20 * 60, ...bornes) / 60),
    y = m => ((m - lo * 60) / 60) * CO_H;
  // séances, créneaux et tournois placés ensemble : côte à côte seulement s'ils se chevauchent
  const blocs = l.map(x => {
      const du = hMin(hAt(x.g, x.d));
      return { x, du, au: du + durMin(durAt(x.g, x.d)) };
    }),
    crb = crs.map(c => ({ c, du: c.du, au: c.au })),
    place = b =>
      `left:calc(44px + (100% - 48px) * ${b.lane} / ${b.nb});width:calc((100% - 48px) * ${b.span} / ${b.nb} - 2px)`;
  coPlace(blocs.concat(crb));
  let lignes = '';
  for (let h = lo; h < hi; h++)
    lignes += `<div class="cogh" style="top:${(h - lo) * CO_H}px"><span>${h} h</span></div>`;
  return `<div class="pad covuej">${coPlanTools()}<div class="card coweek" style="display:flex"><button class="ib" data-a="coJour" data-n="-1" aria-label="Jour précédent">${ic('back')}</button><span class="grow" style="text-align:center"><b>${DAYS[coDow(d)]} ${+d.slice(8)} ${MO[+d.slice(5, 7) - 1]}</b><br><span class="muted small">${d === TODAY ? "Aujourd'hui · " : ''}${plural(l.filter(x => !isCx(x.g, x.d)).length, 'séance')}</span></span><button class="ib flip" data-a="coJour" data-n="1" aria-label="Jour suivant">${ic('back')}</button></div>${coCollHtml(d)}<div class="card cogrid" style="height:${(hi - lo) * CO_H}px">${lignes}${d === TODAY ? coNow(lo, hi, CO_H, 'left:44px;right:4px') : ''}${libres.map(p => `<div class="cogfree" style="top:${y(p.du)}px;height:${y(p.au) - y(p.du)}px"><span>Libre${p.lieu ? ' · ' + esc(p.lieu) : ''}</span></div>`).join('')}${blocs
    .map(b => [b, b.x, b.du, b.au])
    .map(
      ([b, x, du, au]) =>
        `<button class="cogb${isCx(x.g, x.d) ? ' cx' : ''}" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}" style="top:${y(du)}px;height:${y(au) - y(du)}px;${place(b)}"><span class="cogt"><b>${esc(hAt(x.g, x.d))}${isCx(x.g, x.d) ? ' · annulé' : ''}</b> ${coAboTagSes(x.g, x.d)} ${esc(x.g.name)}</span>${coSesEleves(x.g, y(au) - y(du), 1)}</button>`
    )
    .join(
      ''
    )}${crb.map(b => crBloc(b.c, d, `top:${y(b.du)}px;height:${y(b.au) - y(b.du)}px;${place(b)}`)).join('')}</div></div>`;
}
/* ---------- vue mois : chaque jour, ses cours ; toucher un jour l'ouvre ---------- */
function coPlanMois() {
  const m0 = new Date(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 1 + (S.pl.m || 0), 1),
    iso = REGLES.isoOfAt(m0),
    mois = iso.slice(0, 7),
    de = isoIn(-((coDow(iso) + 6) % 7), iso),
    fin = REGLES.isoOfAt(new Date(m0.getFullYear(), m0.getMonth() + 1, 0)),
    n = Math.ceil(((Date.parse(fin) - Date.parse(de)) / 864e5 + 1) / 7) * 7,
    l = coSessions(de, isoIn(n - 1, de), '', 1),
    cases = [];
  for (let i = 0; i < n; i++) {
    const d = isoIn(i, de),
      x = l.filter(s => s.d === d && !isCx(s.g, s.d)),
      crs = typeof crAffDu === 'function' ? crAffDu(d) : [],
      att = coCollAtt(d).length;
    cases.push(
      `<button class="comc${d.slice(0, 7) === mois ? '' : ' hors'}${d === TODAY ? ' today' : ''}" data-a="coJourOpen" data-d="${d}" aria-label="${DAYS[coDow(d)]} ${+d.slice(8)} ${MO[+d.slice(5, 7) - 1]}, ${plural(x.length, 'séance')}"><b>${+d.slice(8)}</b>${x
        .slice(0, 3)
        .map(s => `<span class="comev">${esc(hAt(s.g, s.d))} ${coAboTagSes(s.g, s.d)} ${esc(s.g.name)}</span>`)
        .join('')}${x.length > 3 ? `<span class="comore">+${x.length - 3}</span>` : ''}${crs
        .slice(0, x.length >= 3 ? 1 : 2)
        .map(crLigneMois)
        .join(
          ''
        )}${x.length ? `<span class="comn">${x.length}</span>` : ''}${att ? `<span class="comatt" title="Collectif en attente"></span>` : ''}</button>`
    );
  }
  const titre = m0.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `<div class="pad covuem">${coPlanTools()}<div class="card coweek" style="display:flex"><button class="ib" data-a="coMois" data-n="-1" aria-label="Mois précédent">${ic('back')}</button><span class="grow" style="text-align:center"><b style="text-transform:capitalize">${titre}</b><br><span class="muted small">${plural(l.filter(s => s.d.slice(0, 7) === mois && !isCx(s.g, s.d)).length, 'séance')}</span></span><button class="ib flip" data-a="coMois" data-n="1" aria-label="Mois suivant">${ic('back')}</button></div><div class="cogm">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<span class="comj">${j}</span>`).join('')}${cases.join('')}</div></div>`;
}
/* ---------- vue semaine : 7 petites colonnes, comme un agenda ; toucher un jour l'ouvre ---------- */
const CO_HW = 92; // hauteur d'une heure, en pixels
/* vacances à afficher : les miennes, et celles du club choisi (ou de tous mes clubs) */
function coVacSemaine(from, to) {
  const clubs = S.coClub && S.coClub !== 'all' ? [S.coClub] : Object.keys(OFFRES.vacClubs || {}),
    vu = new Set();
  return (OFFRES.conges || [])
    .concat(clubs.flatMap(c => (OFFRES.vacClubs || {})[c] || []))
    .filter(o => o.du <= to && o.au >= from && !vu.has(o.nom + o.du + o.au) && vu.add(o.nom + o.du + o.au));
}
function coPlanning() {
  if (S.pl.v === 'jour') return coPlanJour();
  if (S.pl.v === 'mois') return coPlanMois();
  const from = monday(S.pl.w),
    to = isoIn(6, from),
    l = coSessions(from, to, '', 1),
    stages = posts.filter(p => p.stage && !p.arch && (p.date || '') >= from && (p.date || '') <= to),
    n = plural(l.filter(x => !isCx(x.g, x.d)).length, 'séance'),
    jours = Array.from({ length: 7 }, (_, i) => isoIn(i, from)),
    libres = jours.map(d => (typeof coLibre === 'function' ? coLibre(d) : [])),
    crsJ = jours.map(d => (typeof crAffDu === 'function' ? crAffDu(d) : [])),
    bornes = l
      .flatMap(x => [hMin(hAt(x.g, x.d)), hMin(hAt(x.g, x.d)) + durMin(durAt(x.g, x.d))])
      .concat(libres.flat().flatMap(p => [p.du, p.au]))
      .concat(crsJ.flat().flatMap(c => [c.du, c.au])),
    lo = Math.floor(Math.min(8 * 60, ...bornes) / 60),
    hi = Math.ceil(Math.max(20 * 60, ...bornes) / 60),
    y = m => ((m - lo * 60) / 60) * CO_HW,
    pos = (i, a = 0, b = 1, s = 1) =>
      `left:calc(var(--cowg) + (100% - var(--cowg)) * ${(i + a / b) / 7});width:calc((100% - var(--cowg)) * ${s} / ${7 * b} - 2px)`;
  let lignes = '';
  for (let h = lo; h < hi; h++)
    lignes += `<div class="cogh" style="top:${(h - lo) * CO_HW}px"><span>${h} h</span></div>`;
  const fond = jours.map((d, i) => `<div class="cowl${d === TODAY ? ' today' : ''}" style="${pos(i)}"></div>`).join(''),
    tete = jours
      .map(
        (d, i) =>
          `<button class="cowj${d === TODAY ? ' today' : ''}" data-a="coJourOpen" data-d="${d}" aria-label="${DAYS[coDow(d)]} ${+d.slice(8)} ${MO[+d.slice(5, 7) - 1]}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'][i]}<b>${+d.slice(8)}</b>${coCollAtt(d).length ? '<span class="comatt" title="Collectif en attente"></span>' : ''}</button>`
      )
      .join(''),
    vac = coVacSemaine(from, to)
      .map(o => {
        const a = o.du < from ? 0 : jours.indexOf(o.du),
          b = o.au > to ? 6 : jours.indexOf(o.au);
        return `<span class="cowv" style="grid-column:${a + 1} / ${b + 2}">${esc(o.nom || 'Vacances')}</span>`;
      })
      .join(''),
    corps = jours
      .map((d, i) => {
        const blocs = l
            .filter(x => x.d === d)
            .map(x => {
              const du = hMin(hAt(x.g, x.d));
              return { x, du, au: du + durMin(durAt(x.g, x.d)) };
            }),
          crb = crsJ[i].map(c => ({ c, du: c.du, au: c.au }));
        coPlace(blocs.concat(crb));
        return (
          libres[i]
            .map(
              p =>
                `<div class="cowf" title="Libre ${hMinTxt(p.du)} – ${hMinTxt(p.au)}${p.lieu ? ' · ' + esc(p.lieu) : ''}" style="top:${y(p.du)}px;height:${y(p.au) - y(p.du)}px;${pos(i)}"></div>`
            )
            .join('') +
          blocs
            .map(
              ({ x, du, au, lane, nb, span }) =>
                `<button class="cogb cowb${isCx(x.g, x.d) ? ' cx' : ''}" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}" aria-label="${esc(x.g.name)}, ${DAYS[coDow(d)]} ${+d.slice(8)} à ${esc(hAt(x.g, x.d))}${isCx(x.g, x.d) ? ', annulé' : ''}" style="top:${y(du)}px;height:${y(au) - y(du) - 1}px;${pos(i, lane, nb, span)}"><span class="cogt"><b>${esc(hAt(x.g, x.d))}</b> ${coAboTagSes(x.g, x.d)} ${esc(x.g.name)}</span>${coSesEleves(x.g, y(au) - y(du))}</button>`
            )
            .join('') +
          crb
            .map(b =>
              crBloc(b.c, d, `top:${y(b.du)}px;height:${y(b.au) - y(b.du) - 1}px;${pos(i, b.lane, b.nb, b.span)}`, 1)
            )
            .join('')
        );
      })
      .join('');
  return `<div class="pad covues">${coPlanTools()}
<div class="card coweek" style="display:flex"><button class="ib" data-a="coWeek" data-n="-1" aria-label="Semaine précédente">${ic('back')}</button><span class="grow" style="text-align:center"><b>Semaine du ${+from.slice(8)} ${MO[+from.slice(5, 7) - 1]}</b><br><span class="muted small">${n}${S.pl.w ? '' : ' · cette semaine'}</span></span><button class="ib flip" data-a="coWeek" data-n="1" aria-label="Semaine suivante">${ic('back')}</button></div>
<div class="card cowg"><div class="cowh"><div class="cowjs">${tete}</div>${vac ? `<div class="cowvs">${vac}</div>` : ''}</div><div class="cowc" style="height:${(hi - lo) * CO_HW}px">${lignes}${fond}${corps}${jours.includes(TODAY) ? coNow(lo, hi, CO_HW, pos(jours.indexOf(TODAY))) : ''}</div></div>${jours.map(coCollHtml).join('')}${stages.length ? hd('Stages') + list(stages.map(p => `<div class="item"><button class="grow row" data-a="open" data-v="post" data-id="${p.id}" style="gap:10px;text-align:left"><span class="tile">${ic('ball')}</span><span class="grow"><span class="nm">${esc(String(p.title).replace(/<[^>]*>/g, ''))}</span><br><span class="muted small">${esc(p.date || '')}${typeof prixTxt === 'function' && prixTxt(p) ? ' · ' + prixTxt(p) : ''}${typeof ensTxt === 'function' && ensTxt(p) ? ' · avec ' + esc(ensTxt(p)) : ''}</span></span></button><button class="btn sm ghost" data-a="pedit" data-id="${p.id}">${ic('edit')}Modifier</button></div>`).join('')) : ''}</div>`;
}
/* actions d'une séance : une grille de tuiles avec pictogramme (lieu, annuler, reporter, changer la date, supprimer) */
function coActs(g, d, loc, cx) {
  const t = (a, icn, l, sub, extra, cls) =>
      `<button class="coact${cls ? ' ' + cls : ''}" data-a="${a}" ${extra}>${ic(icn)}<b>${l}</b><span>${sub}</span></button>`,
    at = `data-id="${g.id}" data-d="${d}"`;
  return `<div class="coacts">${
    cx
      ? ''
      : loc === 'En salle'
        ? t('loc', 'sun', 'Passer en extérieur', 'Ce jour-là · élèves prévenus', `data-g="${g.id}" data-d="${d}"`)
        : t('loc', 'home', 'Passer en salle', 'S’il pleut · élèves prévenus', `data-g="${g.id}" data-d="${d}"`)
  }${cx ? t('cancelCourse', 'undo', 'Rétablir le cours', 'Élèves prévenus', at, 'on') : t('cancelCourse', 'ban', 'Annuler le cours', 'Reste affiché · élèves prévenus', at)}${coIsGrp(g) && d >= TODAY ? t('coShift', 'forward', 'Reporter', 'Les suivantes glissent', at) : ''}${t('coMove', 'calmove', 'Date, heure, durée', 'Cette séance ou son cycle', at)}${t('delCourse', 'trash', 'Supprimer', 'Personne n’est prévenu', at, 'danger')}</div>`;
}
/* ---------- Séance : thème, appel, bilan du groupe et commentaires personnels ---------- */
/* les enseignants qu'on peut choisir (cycle, remplaçant, groupe) */
const coCoachList = () =>
  Object.keys(M).filter(
    k =>
      k !== 'club' &&
      (window.RAM && RAM.live ? ['coach', 'bureau'].includes(RAM.roles[k]) : GROUPS.some(x => x.coach === k))
  );
/* le remplaçant d'une séance : il reste prioritaire même si l'enseignant du cycle change ensuite */
function coRempl(g, d, s, form) {
  const base = REGLES.coachDe(g, d, null),
    cs = coCoachList().filter(k => k !== base);
  return `<div class="fld" style="margin-top:10px"><label for="co-rp">Enseignant de cette séance</label><select id="co-rp" data-g="${g.id}" data-d="${d}"${form ? ' form="' + form + '"' : ''}><option value="">${esc(M[base] ? name(base) : 'Enseignant du groupe')} (${REGLES.cycleDe(g, d) ? 'cycle' : 'groupe'})</option>${cs.map(k => `<option value="${k}" ${s && s.coach === k ? 'selected' : ''}>${esc(name(k))} · remplaçant</option>`).join('')}</select></div>`;
}
/* une séance à planifier (« groupe.pK-cycle », regles.js aPlanifier) : pas encore de date, déjà son thème et son remplaçant */
function coSeancePlan(P) {
  const g = grp(P.g),
    c = g && (g.cycles || []).find(x => x.id === P.c),
    x = g && c && REGLES.aPlanifier(g, c)[P.rang - 1];
  if (!x)
    return `<div class="pad">${none('cal', 'Séance déjà planifiée', 'Elle a reçu une date : retrouve-la au planning.')}</div>`;
  const num = REGLES.cycleEtat(g, c, coCycleSes(g), TODAY).posees + P.rang;
  return `<div class="pad"><div class="card"><span class="kicker">${esc(c.nom || 'Cycle')} · séance ${num} sur ${REGLES.cycleEtat(g, c, coCycleSes(g), TODAY).prevues}</span><span class="h3">${esc(g.name)}</span><p class="muted small">Cette séance n’a pas encore de date. Dès qu’elle en a une, elle apparaît au planning, dans l’Agenda et l’École de /Buvette.</p><button class="btn sm ghost full cogo" data-a="open" data-v="cgroupe" data-id="${g.id}">${ic('users')}Fiche du groupe · ${esc(g.name)}</button></div><form class="card" id="co-aplan" data-g="${g.id}" data-c="${c.id}" data-r="${P.rang}"><div class="fld"><label for="co-ap-d">Date</label><input id="co-ap-d" type="date" value=""></div><div class="fld"><label for="co-ap-t">Thème</label><input id="co-ap-t" autocomplete="off" value="${esc(x.theme || '')}" placeholder="Thème de la séance"></div><div class="fld"><label for="co-ap-c">Enseignant</label><select id="co-ap-c"><option value="">Enseignant du cycle</option>${coCoachList()
    .map(k => `<option value="${k}" ${x.coach === k ? 'selected' : ''}>${esc(name(k))} · remplaçant</option>`)
    .join(
      ''
    )}</select></div><button class="btn full">Enregistrer</button><p class="muted small">Sans date, le thème et l’enseignant sont gardés pour cette séance.</p></form></div>`;
}
/* une séance dont le groupe n'existe plus (supprimé, ou cours retiré) : lecture seule, avec ce que la séance a gardé (nom, heure, durée, thème, présences) */
function coSeanceOrpheline(id, d) {
  const s = SEANCES.find(x => x.id === id);
  if (!s) return `<div class="pad">${none('cal', 'Séance introuvable', '')}</div>`;
  const pres = Object.entries(s.pres || {});
  return `<div class="pad"><div class="card"><span class="kicker">${esc(fmtD(d))}${s.gh ? ' · ' + esc(s.gh) : ''}${s.gdur ? ' · ' + esc(s.gdur) : ''}</span><span class="h3">${esc(s.gnom || 'Séance')}</span><p class="muted small">Le groupe de cette séance n’existe plus : la séance est gardée dans l’historique.</p>${s.theme ? `<p><b>Thème</b> · ${esc(s.theme)}</p>` : ''}${s.recap ? `<p>${esc(s.recap)}</p>` : ''}</div>${pres.length ? `<div class="card">${pres.map(([k, v]) => `<div class="corow">${coAv(k)}<button class="nm grow" data-a="open" data-v="eleve" data-id="${k}" style="text-align:left">${esc(svName(k))}</button><span class="tag">${presLbl[v] || ''}</span></div>`).join('')}</div>` : ''}<button class="btn full hot" data-a="u2SesDel" data-g="${esc(id.slice(0, id.lastIndexOf('.')))}" data-d="${d}">${ic('trash')}Supprimer cette séance</button></div>`;
}
function coSeance(id) {
  const P = REGLES.planDe(id);
  if (P) return coSeancePlan(P);
  const i = id.lastIndexOf('.'),
    g = grp(id.slice(0, i)),
    d = id.slice(i + 1);
  if (!g) return coSeanceOrpheline(id, d);
  const s = sesFind(g, d) || {},
    cx = isCx(g, d),
    plus = (s.plus || []).filter(k => !coStu(g).includes(k)), // élèves accueillis sur cette seule séance
    st = coStu(g)
      .filter(k => !(s.out || []).includes(k)) // élèves du groupe retirés de cette seule séance
      .concat(plus),
    past = d <= TODAY,
    loc = (g.loc || {})[d] || g.defLoc || 'En salle',
    // bilan préparé en brouillon (par Claude ou par l'enseignant) : relu ici, publié par l'enseignant
    dr = BROUILLONS.find(b => b.id === id && (b._club || '') === (g._club || '')),
    perso = k =>
      dr && dr.perso && dr.perso[k] != null
        ? dr.perso[k]
        : (SUIVI.find(x => x.k === 'bilan' && x.ses === id && x.to === k) || {}).txt || '';
  const roll = st
    .map(k => {
      const v = REGLES.presDe(s, g, d)[k] || '',
        ann = M[k] ? respOf(g, d, k) : '';
      return `<div class="corow">${coAv(k)}<span class="grow"><button class="nm" data-a="open" data-v="eleve" data-id="${k}">${esc(svName(k))}</button>${coAboTag(k)}${ann ? `<br><span class="muted small">A annoncé : ${ann === 'ok' ? 'présent' : 'absent'}</span>` : ''}${plus.includes(k) ? `<br><span class="tag">Ponctuel</span>${v === 'P' && coDue(k, d) ? ' <span class="tag cost todo">À payer</span>' : ''}` : ''}<br><button class="colk" data-a="coSesRm" data-id="${id}" data-k="${k}" aria-label="Retirer ${esc(svName(k))} de cette séance">Retirer de la séance</button></span><span class="pea" role="group" aria-label="Présence de ${esc(svName(k))}">${['P', 'E', 'A'].map(x => `<button class="${v === x ? 'on ' + x : ''}" data-a="coPres" data-id="${id}" data-k="${k}" data-s="${x}" aria-pressed="${v === x}" aria-label="${presLbl[x]}">${ic(PRES_IC[x])}<span>${presLbl[x]}</span></button>`).join('')}</span></div>`;
    })
    .join('');
  const nP = Object.values(REGLES.presDe(s, g, d)).filter(v => v === 'P').length,
    qui = REGLES.coachDe(g, d, s),
    cyc = REGLES.cycleDe(g, d);
  return `<div class="pad">${g.goal && !g.nv ? `<div class="card cogoalc"><span class="kicker">${ic('target')}Objectif de l’élève</span><p>${esc(g.goal)}</p></div>` : ''}${g.nv && posts.some(p => p.id === g.nv) ? `<button class="btn ghost full" data-a="pedit" data-id="${g.nv}">${ic('edit')}Modifier le collectif · dates, récurrence, vacances</button>` : ''}<div class="card"><span class="kicker">${DAYS[coDow(d)]} ${fmtD(d, 1)} · ${hAt(g, d)} · ${durAt(g, d)}</span><span class="h3">${esc(g.name)}</span><span class="tags" style="display:flex;margin-top:6px">${cx ? '<span class="tag" style="background:var(--hot);color:#fff">Cours annulé</span>' : `<span class="tag">${loc}</span>`}${sportTag(g.sport)}${qui && M[qui] ? `<span class="tag">${first(qui)}${s.coach ? ' · remplaçant' : ''}</span>` : ''}</span>${cyc && cyc.theme ? `<p class="muted small">Thème du cycle : ${esc(cyc.theme)}</p>` : ''}
${coIsGrp(g) ? `<button class="btn sm ghost full cogo" data-a="open" data-v="cgroupe" data-id="${g.id}">${ic('users')}Fiche du groupe · ${esc(g.name)}</button>` : ''}${st.length ? `<div class="coppl">${st.map(k => `<button class="copp" data-a="open" data-v="eleve" data-id="${k}" aria-label="Fiche de ${esc(svName(k))}">${coAv(k, 'xs')}<span>${esc(svName(k))}</span></button>`).join('')}</div>` : ''}
<form id="co-theme" data-id="${id}" class="row" style="gap:8px;margin-top:10px"><input id="co-th" class="grow" placeholder="Thème de la séance" value="${esc(s.theme || '')}" aria-label="Thème de la séance" autocomplete="off"><button class="btn sm">OK</button></form>
${coIsGrp(g) ? coRempl(g, d, s) : ''}${coActs(g, d, loc, cx)}</div>
${
  cx
    ? '<div class="card"><p>Les élèves et leurs parents sont prévenus dans /Buvette.</p></div>'
    : `${typeof coSesCycle === 'function' ? coSesCycle(g, d) : ''}${hd(`Appel · ${nP} présent${nP > 1 ? 's' : ''} sur ${st.length}`)}<div class="card">${roll || empty('users', 'Aucun élève', '')}<div class="ctl" style="flex-wrap:wrap"><button class="btn sm ghost grow" data-a="coAllP" data-id="${id}">${ic('check')}Tout le monde présent</button><button class="btn sm ghost grow" data-a="coPlus" data-id="${id}">${ic('plus')}Ajouter un participant</button></div></div>
${coIsGrp(g) ? '' : coSesPay(g, d, id, st, s)}${hd('Bilan de la séance')}${dr ? `<div class="card codraft"><span class="kicker">Brouillon à relire</span><p>Ce bilan a été préparé${dr.src === 'claude' ? ' par Claude' : ''} et n'est pas encore envoyé : relis-le, corrige-le si besoin, puis publie-le.</p></div>` : ''}<form id="co-bilan" data-id="${id}" class="card"><div class="fld"><label for="co-recap">Pour tout le groupe</label><textarea id="co-recap" placeholder="Ce qui a été travaillé, ce qu'on garde pour la prochaine fois">${esc(dr && dr.recap != null ? dr.recap : s.recap || '')}</textarea></div>${st
        .filter(k => !s.pres || s.pres[k] !== 'A')
        .map(
          k =>
            `<div class="fld"><label for="co-p-${k}">Pour ${esc(svFirst(k))} (personnel)</label><textarea id="co-p-${k}" data-k="${k}" class="co-perso" rows="2" placeholder="Facultatif : reçu dans son espace">${esc(perso(k))}</textarea></div>`
        )
        .join(
          ''
        )}<button class="btn full" name="go" value="pub">${ic('send')}${past ? 'Publier le bilan aux élèves' : 'Enregistrer'}</button><button class="btn full ghost" name="go" value="draft">${ic('edit')}Garder en brouillon</button><p class="muted small">Le bilan arrive dans /Buvette, École, Mon espace : celui du groupe pour tous, le commentaire personnel pour l'élève (et ses parents) seulement.</p></form>`
}</div>`;
}
/* le filtre par club est dans l'en-tête (coTopClub) */
const coClubChips = () => '';
const coClubBar = () => '';
/* ---------- Élèves ---------- */
function coEleves() {
  const q = fold(S.elQ || ''),
    f = S.elF,
    dn = coDone(),
    l = coStudents()
      .filter(k => !q || fold(svName(k)).includes(q))
      .filter(k => coInClub(M[k] || coEl(k) || {}))
      .filter(
        k =>
          f === 'all' ||
          (f === 'act'
            ? coEnActivite(k)
            : f === 'abo'
              ? coAbonne(k)
              : f === 'nc'
                ? !M[k]
                : f === 'jeunes'
                  ? M[k] && isMinor(k)
                  : coSport(k) === f)
      )
      .sort((a, b) => svName(a).localeCompare(svName(b)));
  const chip = (v, t, i) =>
      `<button class="chip" data-a="coElF" data-v="${v}" aria-pressed="${f === v}">${ic(i)}${t}</button>`,
    openF = S.elFO || f !== 'all';
  return `<div class="pad">${coClubChips()}<div class="card"><div class="cosearch"><label class="cosq">${ic('search')}<input id="co-q" type="search" placeholder="Rechercher un élève" value="${esc(S.elQ || '')}" aria-label="Rechercher un élève"></label><button class="btn ghost cofbtn" data-a="coElFO" aria-expanded="${!!openF}" aria-label="Filtres">${ic('funnel')}${f !== 'all' ? '<i class="codot"></i>' : ''}</button></div>${openF ? `<div class="chips" style="margin-top:10px">${chip('all', 'Tous', 'users')}${chip('Padel', 'Padel', 'padel')}${chip('Tennis', 'Tennis', 'ball')}${chip('jeunes', 'Jeunes', 'kid')}${chip('nc', 'Sans compte', 'nolink')}</div>` : ''}</div>${hd(plural(l.length, 'élève'))}${
    l.length
      ? list(
          l
            .map(k => {
              const lv = coLvl(k),
                gs = coGroupsOf(k),
                un = svOf(k).length ? svUnread(k) : 0;
              return `<button class="item" data-a="open" data-v="eleve" data-id="${k}">${coAv(k)}<span class="grow"><span class="nm">${esc(svName(k))}</span>${M[k] ? '' : ' <span class="tag">Sans compte</span>'}${coAbonne(k) ? ' ' + coAboTag(k) : ''}<br>${coAbonne(k) ? coAboJauge(coAboMois(k)) : ''}<span class="muted small">${[lv ? esc(lv.t) : '', gs.map(g => esc(g.name)).join(', ')].filter(Boolean).join(' · ')}<span class="coelh">${dn[k] ? ' · ' + plural(dn[k].n, 'séance') + ' · ' + fr(dn[k].h) + ' h de cours' : ''}</span></span></span>${un ? `<span class="cnt">${un}</span>` : ''}${lv ? `<span class="tag ac colv">Niv ${esc(String(lv.n))}</span>` : ''}</button>`;
            })
            .join('')
        )
      : none('users', 'Aucun élève', q ? 'Personne ne correspond à la recherche.' : '')
  }<div class="card"><button class="btn full ghost" data-a="coNewEl">${ic('plus')}Ajouter un élève sans compte</button><p class="muted small">Un élève sans compte /Buvette retrouve sa fiche, ses bilans et ses messages dès qu'il est relié à son compte.</p></div></div>`;
}
/* une tuile : pictogramme, valeur, libellé ; txt : la valeur est un mot, écrit plus petit qu'un chiffre */
const coTile = (i, v, l, txt) =>
  `<div class="cotile">${ic(i)}<b${txt ? ' class="cotxt"' : ''}>${esc(String(v))}</b><span>${l}</span></div>`;
/* toile d'araignée du profil technique : une branche par coup, de 0 au centre à 10 au bord */
function coRadar(axes, t) {
  if (!axes.some(x => t[x])) return '<p class="muted small">Note un coup pour dessiner le profil technique.</p>';
  const R = 92,
    cx = 180,
    cy = 140,
    pt = (i, r) => {
      const a = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
      return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)];
    },
    poly = f => axes.map((x, i) => pt(i, f(x)).join(',')).join(' ');
  return `<svg class="coradar" viewBox="0 0 360 280" role="img" aria-label="Profil technique : ${esc(axes.map(x => x + ' ' + (t[x] || 0) + ' sur 10').join(', '))}">${[2.5, 5, 7.5, 10].map(n => `<polygon class="corg" points="${poly(() => (R * n) / 10)}"/>`).join('')}${axes
    .map((x, i) => {
      const [a, b] = pt(i, R),
        [c, d] = pt(i, R + 9),
        pos = c > cx + 4 ? 'start' : c < cx - 4 ? 'end' : 'middle';
      return `<line class="corg" x1="${cx}" y1="${cy}" x2="${a}" y2="${b}"/><text x="${c}" y="${d + 4}" text-anchor="${pos}">${esc(x)}</text>`;
    })
    .join('')}<polygon class="corv" points="${poly(x => (R * (t[x] || 0)) / 10)}"/></svg>`;
}
function coEleve(id) {
  const e = coEl(id) || {},
    sp = coSport(id),
    sc = SCALES[sp],
    lv = coLvl(id),
    gs = coGroupsOf(id),
    tab = S.elTab,
    ct = (M[id] && M[id].ct) || {},
    tel = e.tel || ct.tel || '',
    mail = e.mail || ct.mail || '';
  let b = '';
  if (tab === 'fiche')
    b = `${typeof coAboCard === 'function' ? coAboCard(id) : ''}<div class="cotiles${sp === 'Padel' ? '' : ' n3'}">${coTile(sp === 'Padel' ? 'padel' : 'ball', sp, 'Sport', 1)}<div class="cotile cotile-hi">${ic('ladder')}<b>${lv ? lv.n : '–'}</b><span>${lv ? esc(lv.t) : 'Niveau à donner'}</span></div>${coTile('hand', e.hand === 'G' ? 'Gaucher' : e.hand === 'D' ? 'Droitier' : '–', 'Main', 1)}${sp === 'Padel' ? coTile('side', { G: 'Gauche', D: 'Droite', 2: 'Les deux' }[e.side] || '–', 'Côté', 1) : ''}</div>
<div class="cobento"><div class="cobmain">${hd(ic('users') + 'Groupes')}${gs.length ? list(gs.map(g => `<button class="item" data-a="open" data-v="cgroupe" data-id="${g.id}"><span class="tile">${ic('users')}</span><span class="grow"><span class="nm">${esc(g.name)}</span><br><span class="muted small">${coSlot(g)} · ${g.dur}</span></span></button>`).join('')) : '<div class="card"><p class="muted small">Dans aucun groupe en cours.</p></div>'}
${coAchatsCard(id)}</div>
<div class="cobside">${hd(ic('target') + 'Objectifs')}<div class="card"><p>${esc(e.goals || 'Aucun objectif noté.')}</p></div>
${hd(ic('secret') + 'Note privée')}<div class="card"><p>${esc(e.note || 'Aucune note.')}</p><span class="muted small">Visible par l'équipe pédagogique seulement.</span></div>
${(e.parents || []).length ? hd(ic('kid') + 'Parents') + `<div class="card">${e.parents.map(p => `<div class="cokv"><span>${esc(p.n)}</span><b>${esc(p.tel || p.mail || '')}</b></div>`).join('')}</div>` : ''}</div></div>`;
  if (tab === 'histo') {
    const h = SEANCES.filter(s => s.pres && s.pres[id] && s.d <= TODAY).sort((a, b) => b.d.localeCompare(a.d)),
      nP = h.filter(s => s.pres[id] === 'P').length;
    b =
      `<div class="cotiles">${coTile('cal', h.length, 'Séances')}${coTile('check', (h.length ? Math.round((nP * 100) / h.length) : 0) + ' %', 'Présence')}${coTile('excuse', h.filter(s => s.pres[id] === 'E').length, 'Excusé')}${coTile('x', h.filter(s => s.pres[id] === 'A').length, 'Absent')}</div>` +
      (h.length
        ? evDays(
            h,
            s => s.d,
            s =>
              evCard({
                cat: 'ens',
                t: (grp(s.g) || {}).h || s.gh || '',
                go: `data-a="open" data-v="seance" data-id="${s.id}"`,
                title: esc((grp(s.g) || {}).name || s.gnom || 'Séance'),
                lines: [s.theme && ['ladder', esc(s.theme), 'muted']],
                tags: s.pres[id] === 'P' ? evTag(presLbl[s.pres[id]]) : evCx(presLbl[s.pres[id]])
              })
          )
        : none('cal', 'Aucune séance', ''));
  }
  if (tab === 'prog') {
    const t = e.tech || {},
      res = (M[id] && M[id].res) || [];
    b =
      hd(sc.name + ' · niveau actuel') +
      `<div class="card"><div class="coscale">${sc.levels.map(l => `<button class="${lv && l.n === lv.n ? 'on' : lv && l.n < lv.n ? 'past' : ''}" data-a="coLvl" data-id="${id}" data-n="${l.n}" aria-pressed="${!!lv && l.n === lv.n}" aria-label="Niveau ${l.n} ${l.t}">${l.n}</button>`).join('')}</div>${
        lv
          ? `<span class="h3">${lv.n} · ${lv.t}</span><span class="kicker">Prérequis</span><ul class="coul">${lv.pre.map(x => `<li>${esc(x)}</li>`).join('')}</ul><span class="kicker">Attendus pour valider</span><ul class="coul">${lv.att.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
          : '<p class="muted small">Touche un niveau pour le donner à l’élève.</p>'
      }</div>` +
      `<div class="cobento"><div class="cobmain">${hd('Grille technique · note de 1 à 10')}<div class="card">${TECH[sp]
        .map(
          x =>
            `<div class="cotech"><div class="cotechl">${ic(TECH_IC[x] || 'ball')}<span class="grow">${esc(x)}</span><b>${t[x] || '–'}<small>/10</small></b></div><div class="cogauge" role="group" aria-label="${esc(x)}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="${(t[x] || 0) >= n ? 'on' : ''}" data-a="coTech" data-id="${id}" data-t="${esc(x)}" data-n="${n}" aria-pressed="${t[x] === n}" aria-label="${esc(x)} : ${n} sur 10"></button>`).join('')}</div></div>`
        )
        .join(
          ''
        )}</div></div><div class="cobside">${hd('Profil technique')}<div class="card">${coRadar(TECH[sp], t)}</div></div></div>` +
      ((e.lvlH || []).length
        ? hd('Évolution') +
          `<div class="card">${e.lvlH
            .slice()
            .reverse()
            .map(x => `<div class="cokv"><span class="muted">${fmtD(x.d)}</span><b>Niveau ${x.lvl}</b></div>`)
            .join('')}</div>`
        : '') +
      (res.length
        ? hd('Résultats en tournoi') +
          `<div class="card">${res
            .slice(0, 6)
            .map(
              r =>
                `<div class="cokv"><span>${r.w ? 'Victoire' : 'Défaite'} · ${esc(r.opp)}</span><b>${esc(r.sc)}</b></div>`
            )
            .join('')}</div>`
        : '');
  }
  if (tab === 'suivi') {
    const l = svOf(id),
      un = l.length ? svUnread(id) : 0,
      cards = l
        .filter(x => x.k !== 'msg')
        .reverse()
        .slice(0, 8)
        .map(x => svCard(x, coIsMe(x.by)))
        .join('');
    b =
      list(
        `<button class="item" data-a="open" data-v="dm" data-id="${id}"><span class="tile">${ic('chat')}</span><span class="grow"><span class="nm">Conversation avec ${esc(svFirst(id))}</span><br><span class="muted small">${l.length ? plural(l.length, 'envoi') : 'Aucun échange pour le moment'}</span></span>${un ? `<span class="cnt">${un}</span>` : ''}</button>`
      ) +
      `<div class="card cotools"><button class="btn ghost" data-a="coContent" data-id="${id}">${ic('spark')}Envoyer un contenu</button></div>` +
      (cards ? hd('Bilans, vidéos et contenus') + cards : '');
  }
  if (tab === 'saison' && typeof retroVue === 'function') b = retroVue(id);
  return (
    `<div class="pad"><div class="card coid"><div class="row" style="gap:12px">${coAv(id, 'lg')}<div class="grow"><span class="h3">${esc(svName(id))}</span><br><span class="tag">${M[id] ? 'Compte /Buvette' : (coEl(id) || {}).ramU ? 'Compte /RAM' : 'Sans compte'}</span></div></div><div class="cocontact">${tel ? `<a href="tel:${esc(String(tel).replace(/[^+\d]/g, ''))}">${ic('phone')}${esc(tel)}</a>` : `<button data-a="coEditEl" data-id="${id}">${ic('phone')}Ajouter un téléphone</button>`}${mail ? `<a href="mailto:${esc(mail)}">${ic('mail')}${esc(mail)}</a>` : ''}</div></div><div class="card cotools"><button class="btn ghost" data-a="coEditEl" data-id="${id}">${ic('edit')}Modifier la fiche</button>${M[id] ? (coEl(id) ? `<button class="btn ghost" data-a="coLink" data-id="${id}">${ic('link')}Changer de compte</button>` : '') : `<button class="btn" data-a="coLink" data-id="${id}">${ic('link')}${(coEl(id) || {}).ramU ? 'Changer de compte' : 'Relier à un compte /RAM'}</button>`}</div></div>` +
    segs('elTab', [
      ['fiche', 'Fiche', 'user'],
      ['histo', 'Historique', 'cal'],
      ['prog', 'Progression', 'ladder'],
      ['suivi', 'Suivi', 'chat'],
      ['saison', 'Saison', 'retro']
    ]) +
    `<div class="pad">${b}</div>`
  );
}
/* aperçu coupé à un mot entier, terminé par « … » */
const coApercu = (t, n) => (t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…');
/* ---------- Messages : élèves (conversations privées) et groupes (discussions du Club) ---------- */
function coMsgs() {
  let b = '';
  if (S.msTab === 'eleves') {
    const l = coStudents()
      .filter(k => svOf(k).length)
      .sort((a, b) => (svOf(b).slice(-1)[0].at || 0) - (svOf(a).slice(-1)[0].at || 0))
      .sort((a, b) => coIsFav('e:' + b) - coIsFav('e:' + a)); // favoris en haut
    b =
      (document.documentElement.dataset.ui === '2'
        ? ''
        : `<div class="card"><button class="btn full" data-a="coNewMsg">${ic('plus')}Nouveau message</button></div>`) +
      (l.length
        ? list(
            l
              .map(k => {
                const x = svOf(k).slice(-1)[0],
                  un = svUnread(k);
                return coFavRow(
                  'e:' + k,
                  `data-a="open" data-v="dm" data-id="${k}"`,
                  `${coAv(k)}<span class="grow"><span class="nm">${esc(svName(k))}</span><br><span class="muted small">${esc(coApercu((coIsMe(x.by) ? 'Moi : ' : '') + (x.txt || SV_KIND[x.k][1]), 70))}</span></span><span class="muted small">${fmtD(svDay(x.at), 1)}</span>${un ? `<span class="cnt">${un}</span>` : ''}`,
                  svName(k)
                );
              })
              .join('')
          )
        : `<div class="card"><p class="muted small">Aucune conversation</p></div>`);
  } else {
    const gs = coGroups('', true)
        .filter(coIsGrp)
        .sort((a, b) => coIsFav('c:' + b.id) - coIsFav('c:' + a.id)), // favoris en haut
      rows = gs
        .map(g => {
          const c = chans.find(c => c.id === g.id);
          if (!c) return '';
          const last = (c.msgs || []).slice(-1)[0];
          return coFavRow(
            'c:' + c.id,
            `data-a="open" data-v="chan" data-id="${c.id}"`,
            `<span class="tile">${ic('users')}</span><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="muted small">${last ? esc(String(last.x || 'Photo').slice(0, 60)) : 'Aucun message'}</span></span>${c.un ? `<span class="cnt">${c.un}</span>` : ''}`,
            c.name
          );
        })
        .join('');
    b =
      (rows ? list(rows) : none('users', 'Aucun groupe', '')) +
      `<div class="card"><p class="muted small">Les discussions des groupes sont celles de /Buvette : annonces, changements de lieu, cours annulés.</p></div>`;
  }
  return (
    segs('msTab', [
      ['eleves', 'Élèves', 'user'],
      ['groupes', 'Groupes', 'users']
    ]) + `<div class="pad">${coClubBar()}${b}</div>`
  );
}
/* ---------- Tableau de bord : toutes mes statistiques, sur un club ou tous, au mois, sur la saison ou sur un an ---------- */
const MOIS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
const coSeasonStart = () => (+TODAY.slice(5, 7) >= 9 ? TODAY.slice(0, 4) : +TODAY.slice(0, 4) - 1) + '-09-01';
const coPres = x => (x.s && x.s.pres ? Object.values(x.s.pres).filter(v => v === 'P').length : 0);
// valeur d'une séance selon le tarif réglé sur son groupe (regles.js) : sert au détail par groupe
const coMoney = x => REGLES.valeurGroupe(x.g, coPres(x));
/* chiffre d'affaires réel (regles.js, le même calcul que le serveur) : les achats des élèves de la période,
   et les séances faites sans achat qui les couvre (à encaisser). L'historique remonte au plus ancien achat :
   un pack acheté avant la période se décompte avec ses premières séances. */
function coChiffre(from, to) {
  const el = ELEVES.filter(e => coInClub(e)),
    first = el.reduce((m, e) => (e.achats || []).reduce((m2, a) => (a.d && a.d < m2 ? a.d : m2), m), from),
    seances = coSessions(isoIn(-14, first), to)
      .filter(x => !isCx(x.g, x.d) && Object.keys(coPresOf(x)).length)
      .map(x => ({
        g: x.g,
        d: x.d,
        n: coStu(x.g).length,
        presents: REGLES.presents(x.s, x.g, x.d)
      }));
  return REGLES.chiffre({ eleves: Object.fromEntries(el.map(e => [e.id, e])), seances, offres: OFFRES, from, to });
}
/* chiffres d'une liste de séances faites */
function coFigures(l) {
  const called = l.filter(x => x.s && x.s.pres),
    att = called.reduce((a, x) => a + Object.keys(x.s.pres).length, 0),
    p = called.reduce((a, x) => a + coPres(x), 0);
  return {
    n: l.length,
    h: l.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0) / 60,
    eur: l.reduce((a, x) => a + coMoney(x), 0),
    att: att ? Math.round((p * 100) / att) : null
  };
}
const eurs = n => Math.round(n).toLocaleString('fr-FR') + ' €';
/* données du tableau de bord : calculées par le serveur dans les vraies tables (/api/coach/tableau), gardées 1 min ;
   en démonstration ou si le serveur ne répond pas, calculées ici avec les mêmes règles (regles.js) */
const coDashCache = {};
function coDashServer(from) {
  const k = from + '|' + (S.coClub || 'all'),
    c = coDashCache[k] || (coDashCache[k] = { at: 0 });
  if (Date.now() - c.at > 60000) {
    c.at = Date.now();
    const club = S.coClub && S.coClub !== 'all' ? '&club=' + encodeURIComponent(S.coClub) : '',
      redraw = () => {
        if (view().v === 'dash') window.ramSafeRender ? ramSafeRender() : render(true);
      };
    fetch(`/api/coach/tableau?du=${isoIn(-400)}&au=${TODAY}&de=${from}${club}`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(d => {
        c.data = d;
        c.err = 0;
        redraw();
      })
      .catch(() => {
        c.err = 1;
        // calcul sur place : il lui faut tout l'historique
        if (typeof coLoadHisto === 'function') coLoadHisto();
        redraw();
      });
  }
  return c;
}
/* une ligne du serveur → { g, d, s } comme coSessions ; le groupe de l'appli s'il est connu, sinon reconstitué */
function coDashRow(r) {
  const ext = r.club !== coMainId() ? r.club : '';
  const g = GROUPS.find(x => x.id === r.groupe && (x._club || '') === ext) || {
    id: r.groupe,
    type: 'train',
    name: r.nom,
    sport: r.sport,
    dur: r.duree,
    h: r.heure,
    mem: [],
    ext: r.eleves,
    tarif: r.tarif,
    _club: ext || undefined,
    once: r.cours ? r.date : undefined
  };
  return { g, d: r.date, s: { theme: r.theme, pres: r.appel } };
}
/* la période choisie : ce mois, le mois dernier, le trimestre en cours, la saison ; ou 3 derniers mois, 12 derniers
   mois, un trimestre passé (« Autre période ») */
function coPeriod(per) {
  const [y, m] = TODAY.split('-').map(Number),
    iso = (a, b) => a + '-' + String(b).padStart(2, '0') + '-01';
  if (per === 'mois') return [TODAY.slice(0, 8) + '01', TODAY];
  if (per === 'mprec') {
    const debut = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
    return [debut, isoIn(-1, TODAY.slice(0, 8) + '01')];
  }
  if (per === 'tcur') per = coQuarters()[0][0];
  if (per === 't3') return [new Date(Date.UTC(y, m - 3, 1)).toISOString().slice(0, 10), TODAY];
  if (per === 'an') return [isoIn(-364), TODAY];
  if (per.startsWith('q:')) {
    const [qy, q] = per.slice(2).split('-').map(Number),
      end = isoIn(-1, new Date(Date.UTC(qy, q * 3, 1)).toISOString().slice(0, 10));
    return [iso(qy, q * 3 - 2), end < TODAY ? end : TODAY];
  }
  return [coSeasonStart(), TODAY];
}
/* « Autre période » : 3 derniers mois, 12 derniers mois, les trimestres passés */
const CO_AUTRES = () =>
  [
    ['t3', '3 derniers mois'],
    ['an', '12 derniers mois']
  ].concat(coQuarters().slice(1));
function coAutrePer(per) {
  const on = CO_AUTRES().find(x => x[0] === per);
  return `<button class="chip${on ? ' on' : ''}" data-a="coDashAutre" aria-pressed="${!!on}">${on ? esc(on[1]) : 'Autre période'} ${ic('chevD')}</button>`;
}
/* les quatre derniers trimestres */
function coQuarters() {
  const [y, m] = TODAY.split('-').map(Number),
    cur = y * 4 + Math.floor((m - 1) / 3);
  return [0, 1, 2, 3].map(i => {
    const v = cur - i,
      a = Math.floor(v / 4),
      q = (v % 4) + 1;
    return ['q:' + a + '-' + q, 'T' + q + ' ' + a];
  });
}
/* courbe du mois : séances cumulées jour après jour, le mois précédent en arrière-plan. L'axe montre tout le mois ;
   la courbe pleine s'arrête aujourd'hui, puis la prévision (séances déjà au planning, non annulées) continue en pointillés
   jusqu'à la fin du mois (demande de Baptiste, 23/11/2026). On compare le 12 avec le 12. */
function coMonthCurve(histo) {
  const finMois = (() => {
      const [a, b] = TODAY.split('-').map(Number);
      return TODAY.slice(0, 8) + String(new Date(a, b, 0).getDate()).padStart(2, '0');
    })(),
    prevues = TODAY < finMois ? coSessions(isoIn(1), finMois).filter(x => !isCx(x.g, x.d)) : [];
  return coMonthCurveDe(histo, prevues);
}
function coMonthCurveDe(histo, prevues) {
  const [y, m] = TODAY.split('-').map(Number),
    nD = new Date(y, m, 0).getDate(),
    pD = new Date(y, m - 1, 0).getDate(),
    prevKey = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 8),
    now = +TODAY.slice(8),
    cum = (pref, n) => {
      const by = Array(n + 1).fill(0);
      histo.forEach(x => {
        if (x.d.startsWith(pref)) by[+x.d.slice(8)]++;
      });
      let c = 0;
      return by.map(v => (c += v));
    },
    cur = cum(TODAY.slice(0, 8), nD),
    prev = cum(prevKey, pD),
    last = Math.min(nD, pD),
    // prévision : à partir du total d'aujourd'hui, chaque séance prévue s'ajoute à son jour
    fut = (() => {
      const by = Array(nD + 1).fill(0);
      prevues.forEach(x => {
        if (x.d.startsWith(TODAY.slice(0, 8)) && +x.d.slice(8) > now) by[+x.d.slice(8)]++;
      });
      const out = [];
      let c = cur[now];
      for (let d = now; d <= nD; d++) out.push(d === now ? c : (c += by[d]));
      return out;
    })(),
    max = Math.max(1, cur[now], prev[last], fut[fut.length - 1]),
    W = 420,
    H = 190,
    L = 30,
    R = 10,
    T = 12,
    B = 26,
    X = d => +(L + ((d - 1) * (W - L - R)) / (nD - 1)).toFixed(1),
    Y = v => +(H - B - (v * (H - T - B)) / max).toFixed(1),
    line = (l, n) => Array.from({ length: n }, (_, i) => X(i + 1) + ',' + Y(l[i + 1])).join(' '),
    ticks = [1, 8, 15, 22, nD];
  const futLine = now < nD ? fut.map((v, i) => X(now + i) + ',' + Y(v)).join(' ') : '';
  return `<div class="cocurvew" data-c="${cur.slice(1, now + 1).join()}" data-p="${prev.slice(1, last + 1).join()}" data-f="${fut.join()}" data-now="${now}" data-n="${nD}" data-max="${max}" data-g="${[W, H, L, R, T, B].join()}"><svg class="cocurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${cur[now]} séances ce mois à ce jour, ${prev[Math.min(now, pD)]} à la même date le mois dernier">${[
    0,
    Math.round(max / 2),
    max
  ]
    .map(
      v =>
        `<line class="cogrid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`
    )
    .join(
      ''
    )}${ticks.map(d => `<text x="${X(d)}" y="${H - 8}" text-anchor="middle">${d}</text>`).join('')}<line class="conow" x1="${X(now)}" x2="${X(now)}" y1="${T}" y2="${H - B}"/><polyline class="coprev" points="${line(prev, last)}"/>${futLine ? `<polyline class="cofut" points="${futLine}"/>` : ''}<polyline class="cocur" points="${line(cur, now)}"/><g class="coscrub" hidden><line y1="${T}" y2="${H - B}"/><circle class="coprev" r="4"/><circle class="cocur" r="5"/></g></svg><div class="cotip" hidden></div></div><div class="cocycl"><span><i class="cocur"></i>Ce mois : ${plural(cur[now], 'séance')}</span><span><i class="coprev"></i>Le mois dernier à la même date : ${prev[Math.min(now, pD)]}</span>${now < nD ? `<span><i class="cofut"></i>Prévu fin du mois : ${plural(fut[fut.length - 1], 'séance')}</span>` : ''}</div>`;
}
/* une ligne d'activité avec sa barre : le graphique dit la part de chacun */
const coActRows = (rows, sort) => {
  const l = sort === false ? rows : rows.slice().sort((a, b) => b.n - a.n),
    max = Math.max(1, ...l.map(r => r.n));
  return l
    .map(
      r =>
        `<${r.go ? 'button ' + r.go + ' class="coact2"' : 'div class="coact2"'}><span class="cokv2">${r.av || ''}<span class="grow">${r.t}</span>${r.pct != null ? `<span class="tag copct">${r.pct} %</span>` : ''}<b>${plural(r.n, 'séance')}${r.h != null ? ' · ' + fr(r.h) + ' h' : ''}</b></span><span class="cobarre" aria-hidden="true"><i style="width:${Math.round((r.n * 100) / max)}%"></i></span>${r.sub ? `<span class="muted small">${r.sub}</span>` : ''}</${r.go ? 'button' : 'div'}>`
    )
    .join('');
};
function coDash() {
  const live = !!(window.RAM && RAM.live),
    srv = live ? coDashServer(coSeasonStart()) : null,
    // sur ordinateur, onglets en haut de la page (et non un second menu de côté, après le rail)
    tabs = segs('dashTab', [
      ['act', 'Activité', 'chart'],
      ['pay', 'Paiements', 'euro']
    ]).replace('class="seg', 'class="seg haut');
  if (srv && !srv.data && !srv.err)
    return `${tabs}<div class="pad cowide">${coClubChips()}<div class="card"><p class="muted small">Calcul des statistiques…</p></div></div>`;
  const fromServer = !!(srv && srv.data),
    histo = fromServer
      ? srv.data.seances.filter(r => !r.annule).map(coDashRow)
      : coSessions(isoIn(-400), TODAY).filter(x => !isCx(x.g, x.d));
  if (S.dashTab === 'pay')
    return (
      tabs +
      `<div class="pad cowide">${coClubChips()}${coPayPage(fromServer ? srv.data.chiffres[0] : coChiffre(coSeasonStart(), TODAY))}</div>`
    );
  const per = S.dashP || 'mois',
    [from, to] = coPeriod(per),
    done = histo.filter(x => x.d >= from && x.d <= to),
    F = coFigures(done),
    gs = coGroups(),
    act = gs.filter(g => coIsGrp(g) && !coOver(g)),
    fillG = act.filter(g => g.max),
    fill = fillG.length
      ? Math.round((fillG.reduce((a, g) => a + coStu(g).length / g.max, 0) * 100) / fillG.length)
      : null,
    venus = {},
    appels = {},
    // qui a pris des cours : les présents quand l'appel est fait, sinon les inscrits de la séance
    eleves = x => {
      const p = (x.s && x.s.pres) || {};
      return Object.keys(p).length ? Object.keys(p).filter(k => p[k] === 'P') : coStu(x.g);
    },
    premier = {},
    pris = new Set();
  // le tout premier cours de chaque élève, sur tout l'historique connu
  histo.forEach(x => eleves(x).forEach(k => (!premier[k] || x.d < premier[k]) && (premier[k] = x.d)));
  done.forEach(x => eleves(x).forEach(k => pris.add(k)));
  const nouveaux = [...pris]
    .filter(k => premier[k] >= from && premier[k] <= to)
    .sort((a, b) => premier[a].localeCompare(premier[b]));
  // présences et appels de chaque élève sur la période (pour son pourcentage de présence)
  done.forEach(x =>
    Object.keys((x.s && x.s.pres) || {}).forEach(k => {
      appels[k] = (appels[k] || 0) + 1;
      if (x.s.pres[k] === 'P') venus[k] = (venus[k] || 0) + 1;
    })
  );
  const chip = (v, t) =>
      `<button class="chip" data-a="coDashP" data-v="${v}" aria-pressed="${per === v}">${t}</button>`,
    sum = (l, t, extra) => ({ t, n: l.length, h: l.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0) / 60, ...extra });
  // par formule : celle qui correspond à la durée et au nombre d'élèves, sinon le format lui-même
  const byF = {};
  done.forEach(x => {
    const n = Math.max(1, coStu(x.g).length),
      min = durMin(durAt(x.g, x.d)),
      f = REGLES.formuleDe(OFFRES, n, min, x.g.sport, x.g.name),
      k = f ? ofLabel('f', f.id) : foKind({ joueurs: n }) + ' · ' + minTxt(min) + ' · ' + x.g.sport;
    (byF[k] = byF[k] || []).push(x);
  });
  const rowsF = Object.keys(byF).map(k => sum(byF[k], esc(k))),
    rowsG = gs
      .filter(g => coIsGrp(g) && (!coOver(g) || done.some(x => x.g === g)))
      .map(g => {
        const l = done.filter(x => x.g === g),
          f = coFigures(l);
        return sum(l, esc(g.name) + (coMulti() ? ' · ' + esc(coClubName(g)) : ''), {
          sub: `${plural(coStu(g).length, 'élève')}${g.max ? ' sur ' + g.max : ''}${f.att != null ? ' · ' + f.att + ' % de présence' : ''}`,
          go: `data-a="open" data-v="cgroupe" data-id="${g.id}"`
        });
      }),
    rowsC = coMulti()
      ? coClubList().map(c =>
          sum(
            done.filter(x => coClubOf(x.g) === c.id),
            esc(c.name)
          )
        )
      : [],
    rowsS = ['Tennis', 'Padel']
      .map(sp =>
        sum(
          done.filter(x => x.g.sport === sp),
          sp
        )
      )
      .filter(r => r.n),
    rowsE = Object.keys(venus)
      .sort((a, b) => venus[b] - venus[a])
      .slice(0, 8)
      .map(k => ({
        t: esc(svName(k)),
        n: venus[k],
        av: coAv(k, 'sm'),
        pct: Math.round((100 * venus[k]) / Math.max(1, appels[k])),
        go: `data-a="open" data-v="eleve" data-id="${k}"`
      }));
  // évolution mois par mois de la période (la vue du mois a sa courbe)
  const months = [];
  if (per !== 'mois') {
    const [y0, m0] = from.split('-').map(Number);
    for (let i = 0; i < 13; i++) {
      const a = new Date(Date.UTC(y0, m0 - 1 + i, 1)).toISOString().slice(0, 10);
      if (a > to) break;
      const l = done.filter(x => x.d.startsWith(a.slice(0, 7)));
      months.push([MOIS[+a.slice(5, 7) - 1], l.length, l.reduce((s, x) => s + durMin(durAt(x.g, x.d)), 0) / 60]);
    }
  }
  const mx = Math.max(1, ...months.map(m => m[2]));
  return (
    tabs +
    `<div class="pad cowide">${coClubChips()}<div class="card"><div class="chips">${chip('mois', 'Mois en cours')}${chip('mprec', 'Mois dernier')}${chip('tcur', 'Trimestre en cours')}${chip('saison', 'Saison en cours')}${coAutrePer(per)}</div></div>
<div class="cotiles">${coTile('cal', F.n, F.n > 1 ? 'Séances réalisées' : 'Séance réalisée')}${coTile('clock', fr(F.h), 'Heures d’enseignement')}${coTile('users', pris.size, pris.size > 1 ? 'Élèves ont pris des cours' : 'Élève a pris des cours')}${coTile('star', nouveaux.length, nouveaux.length > 1 ? 'Nouveaux élèves' : 'Nouvel élève')}</div>
<div class="cobento"><div class="cobmain">${per === 'mois' ? hd(ic('chart') + 'Séances cumulées du mois') + `<div class="card">${coMonthCurve(histo)}</div>` : hd(ic('chart') + 'Heures mois par mois') + `<div class="card"><div class="cobars comonths">${months.map(([l, n, h]) => `<div title="${l} : ${fr(h)} h, ${plural(n, 'séance')}"><em><i style="height:${((h / mx) * 100).toFixed(1)}%">${h ? `<b>${fr(h)}</b>` : ''}</i></em><span>${l}</span><small>${n}</small></div>`).join('')}</div><p class="cobarsleg">Au-dessus : heures d’enseignement · sous le mois : nombre de séances</p></div>`}
${hd(ic('ball') + 'Par formule')}<div class="card">${coActRows(rowsF) || empty('ball', 'Aucune séance', '')}</div>
${hd(ic('users') + 'Par groupe')}<div class="card">${coActRows(rowsG) || empty('users', 'Aucun groupe', '')}</div></div>
<div class="cobside">${hd(ic('star') + 'Nouveaux élèves · ' + nouveaux.length)}<div class="card">${nouveaux.length ? nouveaux.map(k => `<button class="item" data-a="open" data-v="eleve" data-id="${k}">${coAv(k, 'sm')}<span class="grow"><span class="nm">${esc(svName(k))}</span><br><span class="muted small">Premier cours le ${fmtD(premier[k])}</span></span></button>`).join('') : '<p class="muted small">Aucun élève n’a pris son tout premier cours sur cette période.</p>'}</div>
${hd(ic('check') + 'Élèves les plus présents' + (F.att == null ? '' : ' · ' + F.att + ' % de présence'))}<div class="card">${coActRows(rowsE, false) || '<p class="muted small">L\u2019appel n\u2019a pas encore été fait sur cette période.</p>'}</div>
${rowsC.length ? hd(ic('clubs') + 'Par club') + `<div class="card">${coActRows(rowsC)}</div>` : ''}${rowsS.length ? hd(ic('padel') + 'Par sport') + `<div class="card">${coActRows(rowsS)}</div>` : ''}
${fill != null ? hd(ic('users') + 'Remplissage') + `<div class="card"><p>${fill} % des places occupées dans tes groupes en cours.</p></div>` : ''}</div></div></div>`
  );
}
/* ---------- Mes groupes : un onglet par club où j'enseigne ; dans chacun, mes groupes et ses élèves ---------- */
function coClubs() {
  const l = coClubList();
  if (!l.some(c => c.id === S.coClubTab)) S.coClubTab = coMainId();
  return (
    segs(
      'coClubTab',
      l.map(c => [c.id, c.name, 'club'])
    ) +
    coClubPage(S.coClubTab) +
    `<div class="pad" style="padding-top:0"><div class="card cotools"><button class="btn ghost" data-a="coOtherClub">${ic('plus')}J'enseigne dans un autre club</button><button class="btn ghost" data-a="open" data-v="niveaux">${ic('ladder')}Échelles de niveaux</button><button class="btn ghost" data-a="open" data-v="formules">${ic('ball')}Formules et tarifs</button></div></div>`
  );
}
/* un groupe dans la liste : la ligne ouvre le groupe ; l'interrupteur le remet en cours ou termine son cycle */
const coGrpRow = g =>
  `<div class="item cofr"><button class="cofav" data-a="open" data-v="cgroupe" data-id="${g.id}"><span class="tile">${ic('users')}</span><span class="grow"><span class="nm">${esc(g.name)}</span><br><span class="muted small">${coOver(g) ? (g.from ? 'Du ' + fmtD(g.from) + ' au ' : 'Jusqu’au ') + fmtD(g.to) : coSlot(g) + ' · ' + g.dur} · ${plural(coStu(g).length, 'élève')}${g.max ? ' sur ' + g.max : ''}${g.coach && M[g.coach] ? ' · ' + esc(first(g.coach)) : ''}</span></span>${coStack(coStu(g))}</button>${coCycleTg(g)}</div>`;
/* les groupes au cycle terminé d'un club : jamais introuvables, repliés sous les groupes en cours */
const coFinis = id => {
  const l = coGroups('', true).filter(g => coClubOf(g) === id && coIsGrp(g) && coOver(g));
  return l.length
    ? `<details class="card cofinis"><summary>${ic('check')}<span class="grow">Groupes terminés</span><span class="cnt">${l.length}</span></summary>${list(l.map(coGrpRow).join(''))}</details>`
    : '';
};
const coCycleTg = g =>
  `<button class="ib cogon" data-a="coCycle" data-id="${g.id}" aria-pressed="${!coOver(g)}" title="${coOver(g) ? 'Cycle terminé' : 'Groupe actif'}" aria-label="${esc(g.name)} : ${coOver(g) ? 'cycle terminé, remettre le groupe en cours' : 'groupe actif, terminer le cycle'}">${ic('actif')}</button>`;
function coClubPage(id) {
  const c = coClubList().find(x => x.id === id);
  if (!c) return `<div class="pad">${none('club', 'Club introuvable', '')}</div>`;
  const all = coGroups('', true).filter(g => coClubOf(g) === id && coIsGrp(g)),
    gs = all.filter(g => !coOver(g)),
    over = all.filter(coOver),
    mem = Object.keys(M).filter(k => k !== 'club' && (M[k]._club || coMainId()) === id && !M[k].kids),
    el = new Set(gs.flatMap(coStu));
  return `<div class="pad"><div class="card"><span class="coey">${id === coMainId() ? 'Club principal' : 'Club'}</span><span class="h3">${esc(c.name)}</span><div class="cokv"><span class="muted">Mes groupes</span><b>${gs.length}</b></div><div class="cokv"><span class="muted">Mes élèves</span><b>${el.size}</b></div><div class="cokv"><span class="muted">Adhérents du club</span><b>${mem.length}</b></div></div>
${hd('Mes groupes dans ce club')}${gs.length ? list(gs.map(coGrpRow).join('')) : none('users', 'Aucun groupe', 'Un groupe rassemble des élèves qui jouent ensemble chaque semaine, avec leur discussion dans /Buvette.')}${over.length ? hd('Cycles terminés') + list(over.map(coGrpRow).join('')) : ''}
<div class="card cotools"><button class="btn" data-a="coNewGrp" data-c="${id}">${ic('plus')}Créer un groupe dans ce club</button><button class="btn ghost" data-a="newPost" data-k="stage">${ic('ball')}Créer un stage</button><button class="btn ghost" data-a="coSeeEl" data-c="${id}">${ic('users')}Voir mes élèves de ce club</button><button class="btn ghost" data-a="open" data-v="histo">${ic('cal')}Historique des séances</button></div>
<div class="card"><p class="muted small">Les élèves se proposent d'eux-mêmes : ce sont les adhérents de ce club dans /Buvette. Un élève qui n'a pas encore de compte s'ajoute à la main, puis se relie à son compte.</p></div></div>`;
}
/* échelles de niveaux de l'enseignant (sur son compte /RAM, pour tous ses clubs) : modifiables, autant de niveaux que voulu */
const coLevels = () =>
  `<div class="pad"><div class="card"><p class="muted small">Tes échelles, pour tous tes clubs. Le niveau donné à un élève se recopie dans sa fiche /Buvette (niveau padel ou niveau tennis). Changer l'ordre ou supprimer un niveau change le numéro des niveaux suivants.</p></div>${Object.keys(
    SCALES
  )
    .map(
      sp =>
        hd(
          SCALES[sp].name,
          `<button class="ib" data-a="coScName" data-s="${sp}" aria-label="Renommer l'échelle">${ic('edit')}</button>`
        ) +
        SCALES[sp].levels
          .map(
            (l, i, all) =>
              `<div class="card colvl"><div class="row" style="gap:10px;align-items:flex-start"><span class="dblk"><b>${i + 1}</b>niv.</span><div class="grow"><span class="h3" style="font-size:18px">${esc(l.t)}</span><p class="small"><b>Prérequis :</b> ${l.pre.map(esc).join(' · ') || '–'}</p><p class="small"><b>Attendus :</b> ${l.att.map(esc).join(' · ') || '–'}</p></div></div><div class="cotools"><button class="btn sm ghost" data-a="coLvlEdit" data-s="${sp}" data-i="${i}">${ic('edit')}Modifier</button><button class="btn sm ghost" data-a="coLvlMove" data-s="${sp}" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'} aria-label="Monter">Monter</button><button class="btn sm ghost" data-a="coLvlMove" data-s="${sp}" data-i="${i}" data-n="1" ${i < all.length - 1 ? '' : 'disabled'} aria-label="Descendre">Descendre</button><button class="btn sm ghost" data-a="coLvlDel" data-s="${sp}" data-i="${i}">${ic('trash')}Supprimer</button></div></div>`
          )
          .join('') +
        `<div class="card"><button class="btn full" data-a="coLvlEdit" data-s="${sp}" data-i="new">${ic('plus')}Ajouter un niveau ${sp.toLowerCase()}</button></div>`
    )
    .join('')}</div>`;
/* ---------- Historique des séances : toutes mes séances faites, de la plus récente, mois par mois ----------
   la date d'abord, puis le type de séance et les élèves (avatars) : un groupe ou un cours ponctuel */
const MOISL = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre'
];
function coHisto() {
  const f = S.hiF || 'all',
    start = SEANCES.map(s => s.d)
      .concat(GROUPS.map(g => g.once || g.from))
      .filter(Boolean)
      .sort()[0],
    l = coSessions(start && start < TODAY ? start : coSeasonStart(), TODAY, '', 1)
      .filter(x => !isCx(x.g, x.d) && (f === 'all' || (f === 'grp' ? coIsGrp(x.g) : !coIsGrp(x.g))))
      .reverse(),
    months = [],
    /* 7 derniers jours d'abord, puis un mois de plus à chaque appui : tout afficher d'un coup ramait */
    jours = S.hiJ || 7,
    cut = new Date(Date.parse(TODAY + 'T12:00:00Z') - (jours - 1) * 864e5).toISOString().slice(0, 10),
    vus = l.filter(x => x.d >= cut),
    reste = l.length - vus.length,
    parMois = {};
  l.forEach(x => (parMois[x.d.slice(0, 7)] = (parMois[x.d.slice(0, 7)] || 0) + 1));
  vus.forEach(x => {
    const k = x.d.slice(0, 7);
    if (!months.length || months[months.length - 1][0] !== k) months.push([k, []]);
    months[months.length - 1][1].push(x);
  });
  const chip = (v, t) => `<button class="chip" data-a="coHiF" data-v="${v}" aria-pressed="${f === v}">${t}</button>`;
  return `<div class="pad">${coClubChips()}<div class="card"><div class="chips">${chip('all', 'Toutes')}${chip('once', 'Cours ponctuels')}${chip('grp', 'Groupes')}</div><span class="muted small">${plural(l.length, 'séance')} · ${fr(l.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0) / 60)} h</span></div>${
    months
      .map(
        ([k, xs]) =>
          hd(
            MOISL[+k.slice(5) - 1] + ' ' + k.slice(0, 4),
            `<span class="muted small">${plural(parMois[k], 'séance')}</span>`
          ) + `<section class="plc cohij">${xs.map(x => coSesCard(x, 0, 1)).join('')}</section>`
      )
      .join('') ||
    none(
      'cal',
      reste ? 'Aucune séance ces 7 derniers jours' : 'Aucune séance',
      'Les séances faites apparaissent ici, de la plus récente à la plus ancienne.'
    )
  }${reste ? `<button class="btn ghost full cohiplus" data-a="coHiPlus">${ic('clock')}Séances plus anciennes · ${plural(reste, 'séance')}</button>` : ''}</div>`;
}
/* ---------- page d'un groupe vue par l'enseignant ----------
   ses séances à venir (thème, date déplacée, séance ajoutée) et ses séances faites (appel, bilan), sa formule
   (pack, cycle, abonnement : coach/6-groupes.js), sa discussion dans /Buvette et ses élèves */
function coSesRow(g, d) {
  const s = sesFind(g, d),
    cx = isCx(g, d),
    past = d <= TODAY,
    id = sesKey(g, d),
    dr = BROUILLONS.some(b => b.id === id && (b._club || '') === (g._club || '')),
    pr = REGLES.presDe(s, g, d),
    nP = Object.keys(pr).length ? Object.values(pr).filter(v => v === 'P').length : null,
    tag = cx
      ? ['Annulée', 'cx']
      : !past
        ? s && s.theme
          ? null
          : ['Thème à définir', '']
        : s && s.recap
          ? ['Bilan envoyé', 'ok']
          : dr
            ? ['Brouillon', '']
            : s && s.noRecap
              ? ['Sans bilan', '']
              : coOf().rappelBilans
                ? ['Bilan à écrire', 'todo']
                : null;
  const sub = past
    ? [nP != null ? nP + '/' + coStu(g).length + ' présents' : 'Appel à faire', s && s.theme ? esc(s.theme) : '']
        .filter(Boolean)
        .join(' · ')
    : [durAt(g, d), s && s.theme ? esc(s.theme) : ''].filter(Boolean).join(' · ');
  return evDay(
    d,
    evCard({
      cat: 'ens',
      t: hAt(g, d),
      cx,
      go: `data-a="open" data-v="seance" data-id="${id}"`,
      title: esc(g.name),
      lines: [['clock', sub, 'muted']],
      tags: tag ? `<span class="tag cost ${tag[1]}">${tag[0]}</span>` : ''
    })
  );
}
function coGroupe(id) {
  const g = grp(id);
  if (!g) return `<div class="pad">${none('users', 'Groupe introuvable', '')}</div>`;
  const t = tarifOf(g),
    st = coStu(g),
    up = coDates(g, isoIn(1), g.to && g.to > isoIn(1) ? g.to : isoIn(180)),
    next = up.slice(0, 5),
    past = coDates(g, g.from || isoIn(-365), TODAY).reverse(),
    // un groupe d'un autre club : sa discussion est dans ce club (vue à la lecture du club, coach/4-finitions.js)
    c = g._club
      ? CO_EXT[g._club] && CO_EXT[g._club].chans && CO_EXT[g._club].chans.has(g.id)
        ? { id: g.id, name: g.name, ext: g._club }
        : null
      : chans.find(x => x.id === g.id),
    todo = past.filter(d => {
      const s = sesFind(g, d);
      return !isCx(g, d) && !(s && (s.recap || s.noRecap)) && !BROUILLONS.some(b => b.id === sesKey(g, d));
    }).length,
    recaps = past.map(d => ({ d, s: sesFind(g, d) })).filter(x => x.s && x.s.recap);
  return `<div class="pad"><div class="card"><span class="kicker">${coSlot(g)} · ${g.dur} · ${g.defLoc || 'En salle'}</span><span class="h3">${esc(g.name)}</span><div class="ctl" style="flex-wrap:wrap"><button class="btn sm grow cogrpbtn" data-a="coPlan" data-id="${g.id}">${ic('cal')}Programmer des séances</button><button class="btn sm grow ghost cogrpbtn" data-a="coGrpEdit" data-id="${g.id}">${ic('edit')}Modifier</button></div></div>
<div class="cotiles">${coTile('user', g.coach && M[g.coach] ? first(g.coach) : 'À choisir', 'Enseignant', 1)}<div class="cotile">${ic('users')}<b>${st.length}${g.max ? '<small>/' + g.max + '</small>' : ''}</b><span>${g.max ? 'Places occupées' : plural(st.length, 'élève')}</span>${g.max ? `<span class="cobarre" aria-hidden="true"><i style="width:${Math.min(100, Math.round((st.length * 100) / g.max))}%"></i></span>` : ''}</div>${coTile('euro', t.prix ? t.prix + ' €' : '–', t.prix ? TARIF_MODES[t.mode] : 'Tarif à renseigner')}${coGrpOffer(g)}</div>
<div class="card">${coCycleBar(g)}<div class="cokv"><span class="muted">${coOver(g) ? 'Cycle terminé le ' + fmtD(g.to) : g.to ? 'Cycle en cours, jusqu’au ' + fmtD(g.to) : 'En cours, chaque semaine'}</span>${coCycleTg(g)}</div>${coLocTg(g)}${typeof coCyclesHtml === 'function' ? coCyclesHtml(g) : ''}</div>
${hd(ic('chat') + 'Discussion du groupe')}${
    c
      ? list(
          `${c.ext ? `<div class="item"><span class="tile">${ic('chat')}</span><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="muted small">Dans /Buvette, ${esc(coClubName(g))}</span></span></div>` : `<button class="item" data-a="open" data-v="chan" data-id="${c.id}"><span class="tile">${ic('chat')}</span><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="muted small">Dans /Buvette pour les élèves et les parents</span></span></button>`}<button class="item" data-a="coChanDel" data-id="${g.id}"><span class="tile">${ic('x')}</span><span class="grow"><span class="nm">Supprimer la discussion</span><br><span class="muted small">Le groupe et ses séances restent</span></span></button>`
        )
      : `<div class="card"><p class="muted small">Ce groupe n'a pas de discussion dans /Buvette.</p><button class="btn sm full ghost" data-a="coChanNew" data-id="${g.id}">${ic('plus')}Créer la discussion du groupe</button></div>`
  }
${hd(ic('cal') + 'Séances à venir · ' + up.length, `<button class="chip" data-a="coPlan" data-id="${g.id}">${ic('plus')}Ajouter</button>`)}${
    up.length
      ? `<div class="coevs">${
          up
            .slice(0, 6)
            .map(d => coSesRow(g, d))
            .join('') +
          (up.length > 6
            ? `<p class="muted small" style="padding:8px 0">Et ${plural(up.length - 6, 'autre séance', 'autres séances')}.</p>`
            : '')
        }</div>`
      : none('cal', 'Aucune séance à venir', 'Programme des séances : un pack, un cycle ou des dates une par une.')
  }
${coOffHtml(g)}
${next.length ? `<details class="card cothm"><summary><b>Thèmes des prochaines séances</b><span class="muted small"> · les élèves les voient dans leurs cours</span></summary><form id="co-themes" data-id="${g.id}">${next.map(d => `<div class="fld"><label for="co-t-${d}">${fmtD(d)}${isCx(g, d) ? ' · annulé' : ''}</label><input id="co-t-${d}" data-d="${d}" class="co-t" autocomplete="off" placeholder="Thème" value="${esc((sesFind(g, d) || {}).theme || '')}"></div>`).join('')}<button class="btn full">Enregistrer les thèmes</button></form></details>` : ''}
${hd(ic('check') + 'Séances effectuées · ' + past.length, todo && coOf().rappelBilans ? `<span class="tag cost todo">${plural(todo, 'bilan à écrire', 'bilans à écrire')}</span>` : '')}${
    past.length
      ? `<div class="coevs">${past
          .slice(0, 6)
          .map(d => coSesRow(g, d))
          .join('')}${
          past.length > 6
            ? `<details class="coplus"><summary>Voir les ${plural(past.length - 6, 'autre séance', 'autres séances')}</summary>${past
                .slice(6)
                .map(d => coSesRow(g, d))
                .join('')}</details>`
            : ''
        }</div>`
      : none('check', 'Aucune séance faite', 'Après chaque séance : l’appel et le bilan, ici.')
  }
${
  recaps.length
    ? hd('Bilans du groupe') +
      list(
        recaps
          .slice(0, 6)
          .map(
            x =>
              `<button class="item" data-a="open" data-v="seance" data-id="${sesKey(g, x.d)}"><span class="tile">${ic('doc')}</span><span class="grow"><span class="nm">${fmtD(x.d)}</span><br><span class="muted small">${esc(String(x.s.recap).slice(0, 110))}</span></span></button>`
          )
          .join('')
      )
    : ''
}
${hd(ic('users') + 'Élèves')}<div class="card">${st.map(k => `<div class="corow">${coAv(k)}<button class="nm grow" data-a="open" data-v="eleve" data-id="${k}" style="text-align:left">${esc(svName(k))}</button><button class="ib" data-a="coRm" data-g="${g.id}" data-k="${k}" aria-label="Retirer ${esc(svName(k))} du groupe">${ic('x')}</button></div>`).join('') || empty('users', 'Aucun élève', '')}<button class="btn sm full" data-a="coAdd" data-id="${g.id}">${ic('plus')}Ajouter des élèves</button></div></div>`;
}
/* ---------- Profil : la page de l'enseignant, sur le modèle du profil /Pista ----------
   carte d'identité bordeaux, puis des cartes titrées : fiche enseignant, clubs (pour information : on n'y
   change pas de club), apparence, notifications, compte /RAM. Rien du réseau social du Club. */
const coPCard = (ey, h, body) =>
  `<section class="card copc"><span class="coey">${ey}</span><h2 class="coh2">${h}</h2>${body}</section>`;
function coMyClubs() {
  if (window.RAM && RAM.live)
    return RAM.clubs
      .filter(c => c.role === 'coach' || c.role === 'bureau' || S.super)
      .sort((a, b) => Number(b.main) - Number(a.main) || String(a.name).localeCompare(b.name))
      .map(c => ({
        name: c.name,
        main: c.main,
        role: S.super ? 'Administrateur' : c.role === 'bureau' ? 'Bureau et enseignant' : 'Enseignant'
      }));
  return [{ name: club().name, main: true, role: 'Enseignante' }].concat(
    Object.keys(CO_EXT).map(id => ({ name: CO_EXT[id].name, main: false, role: 'Enseignante' }))
  );
}
function coProfile() {
  const me = ME(),
    m = M[me] || { n: 'Moi' },
    p = proOf(me),
    mine = coAllGroups('me').filter(g => coIsGrp(g) && !coOver(g)),
    hrs = mine.reduce((a, g) => a + durMin(g.dur), 0) / 60,
    nEl = new Set(mine.flatMap(coStu)).size,
    clubs = coMyClubs(),
    [fn, ...ln] = String(m.n).split(' '),
    role = S.super ? 'Administrateur' : S.role === 'admin' ? 'Bureau et enseignant' : 'Enseignant',
    seg = (a, val, l) =>
      `<div class="coseg">${l.map(([k, t, i]) => `<button data-a="${a}" data-k="${k}" aria-pressed="${val === k}">${i ? ic(i) : ''}${t}</button>`).join('')}</div>`,
    user = window.RAM && RAM.user;
  const hero = `<section class="card cohero"><span class="coey">Mon compte enseignant</span><div class="row" style="gap:16px;align-items:center">${M[me] ? `<label class="avedit" aria-label="Changer ma photo">${av(me, 'xl')}<span class="cam">${ic('image')}</span><input type="file" id="me-photo" accept="image/*"></label>` : ''}<div class="grow" style="min-width:0"><h1 class="coname"><span>${esc(fn)}</span> <span>${esc(ln.join(' '))}</span></h1><div class="tags" style="display:flex;margin-top:8px"><span class="tag copink">${role}</span><span class="tag coghost">${plural(clubs.length, 'club')}</span></div></div></div></section>`;
  const fiche = coPCard(
    'Profil public',
    'Ma fiche enseignant',
    `${p.on ? profCard(me, true) : '<p>Ta fiche n’est pas encore publiée. Remplis-la pour apparaître dans /Buvette, École, Enseignants, avec ton diplôme, tes coordonnées, tes tarifs et ton lien de réservation.</p>'}<button class="btn full ${p.on ? 'ghost' : ''}" data-a="coPro">${ic('edit')}${p.on ? 'Modifier ma fiche' : 'Remplir ma fiche'}</button>`
  );
  const mesClubs = coPCard(
    'Clubs',
    'Mes clubs',
    `<div class="colist">${clubs.map(c => `<div class="item"><span class="tile">${ic('club')}</span><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="muted small">${c.role}</span></span>${c.main ? '<span class="tag copink">Club principal</span>' : ''}</div>`).join('')}</div><p class="muted small">Tous tes groupes et tous tes élèves, de tous tes clubs, sont dans /Dojo. Le club principal est celui de ta licence, choisi dans /Buvette.</p><button class="btn full ghost" data-a="coOtherClub">${ic('plus')}J'enseigne dans un autre club</button>`
  );
  const tarifs = coPCard(
    'Tarifs',
    'Formules et tarifs',
    `<p class="muted small">${plural(OFFRES.formules.length, 'formule')} · ${plural(OFFRES.packs.length, 'pack')} · ${plural(OFFRES.abos.length, 'abonnement')}. Ils s'affichent sur ta fiche enseignant dans /Buvette.</p><button class="btn full" data-a="open" data-v="formules">${ic('ball')}Mes formules et tarifs</button>`
  );
  const look = coPCard(
    'Affichage',
    'Apparence',
    `${seg('mode', S.mode || 'systeme', [
      ['jour', 'Jour', 'sun'],
      ['nuit', 'Nuit', 'moon'],
      ['systeme', 'Système', 'screen']
    ])}${
      document.documentElement.dataset.da === 'sport'
        ? ''
        : `<h3 class="coh3">Style de l'interface</h3>${seg('ustyle', S.ustyle || '', [
            ['epure', 'Épuré'],
            ['', 'Street dosé'],
            ['street', 'Full street']
          ])}`
    }<h3 class="coh3">Fond de l'interface</h3><div class="motifs">${MOTIFS.map(([k, l]) => `<button data-a="motif" data-k="${k}" aria-pressed="${S.motif === k}"><i class="${k}"></i>${l}</button>`).join('')}</div>${
      document.documentElement.dataset.da === 'sport' && window.dojoMotifOp
        ? (v =>
            `<div class="co-range"><div class="co-range-t"><label for="motifOp">Intensité du motif de fond</label><output id="motifOpVal" for="motifOp" aria-hidden="true">${v} %</output></div><input type="range" id="motifOp" min="0" max="100" step="5" value="${v}" style="--pct:${v}%" aria-label="Intensité du motif de fond" aria-valuetext="${v} %"></div>`)(
            window.dojoMotifOp()
          )
        : ''
    }<p class="muted small">Choix mémorisé sur cet appareil.</p>`
  );
  const notifs = coPCard(
    'Notifications',
    'Mes notifications',
    `${coNotifReglages()}<div class="ct"><span class="grow">Notifications sur ce téléphone<br><span class="muted small">Même quand l'appli est fermée</span></span><button class="btn sm ghost" data-a="pushOn">Activer</button></div>`
  );
  const compte = coPCard(
    'Compte /RAM',
    'Mon compte',
    `<div class="colist"><div class="cokv"><span class="muted">E-mail</span><b>${user ? esc(user.email || '') : 'Démonstration'}</b></div><div class="cokv"><span class="muted">Applis</span><b>/Dojo · /Buvette · /Pista</b></div></div><p class="muted small">Un seul compte /RAM pour les trois applis. Le mot de passe changé ici vaut aussitôt dans les trois.</p><div class="cotools">${user ? `<button class="btn ghost" data-a="ramPw">${ic('shield')}${user.hasPassword ? 'Changer le mot de passe' : 'Choisir un mot de passe'}</button>` : ''}<button class="btn ghost" data-a="open" data-v="aide">${ic('info')}Aide</button><button class="btn ghost" data-a="open" data-v="legal">${ic('shield')}Conditions</button>${user ? `<button class="btn ghost" data-a="logout">${ic('logout')}Se déconnecter</button>` : ''}</div>`
  );
  const stats = `<div class="stats"><div><b>${mine.length}</b><span>Groupes</span></div><div><b>${nEl}</b><span>Élèves</span></div><div><b>${fr(hrs)}</b><span>Heures / sem.</span></div><div><b>${p.since ? +TODAY.slice(0, 4) - +p.since : '–'}</b><span>Ans d'expérience</span></div></div>`;
  return `<div class="pad coprof">${hero}${stats}${fiche}${tarifs}${coDispoCard()}${typeof coOutilsCard === 'function' ? coOutilsCard() : ''}${coVacCard()}${mesClubs}${look}${notifs}${compte}</div>`;
}
/* Réglages > Mes notifications : ce qui fait sonner le téléphone dans /Dojo, par catégorie et pour tout le compte
   (lib/webpush.js, CATEGORIES.coach) ; /Buvette garde ses propres réglages, club par club. La cloche garde tout. */
let CO_NOTIF = null;
const CO_NOTIF_DEMO = [
  ['resa', 'Réservations, inscriptions et annulations de séances'],
  ['abs', 'Absences et présences annoncées par mes élèves'],
  ['suivi', 'Messages, réponses et vidéos de mes élèves'],
  ['chan', 'Messages dans mes groupes'],
  ['pay', 'Paiements attendus et packs terminés'],
  ['veille', 'Programme du lendemain'],
  ['agenda', 'Alertes de mes agendas reliés']
].map(([k, l]) => ({ k, l, on: true }));
function coNotifReglages() {
  if (!CO_NOTIF) {
    CO_NOTIF = CO_NOTIF_DEMO;
    if (window.RAM && RAM.live)
      fetch('/api/ram/push/reglages?app=coach', { credentials: 'include' })
        .then(r => (r.ok ? r.json() : null))
        .then(x => {
          if (x && Array.isArray(x.categories)) {
            CO_NOTIF = x.categories;
            render(true);
          }
        })
        .catch(() => {});
  }
  return CO_NOTIF.map(
    c =>
      `<div class="ct"><span class="grow">${esc(c.l)}</span><button class="tg" role="switch" aria-checked="${!!c.on}" aria-label="${esc(c.l)}" data-a="coNotif" data-k="${esc(c.k)}"></button></div>`
  ).join('');
}
Object.assign(V, {
  today: coToday,
  dash: coDash,
  planning: coPlanning,
  seance: coSeance,
  eleves: coEleves,
  eleve: coEleve,
  msgs: coMsgs,
  asuivi: coSuivi,
  clubs: coClubs,
  cclub: coClubPage,
  niveaux: coLevels,
  cgroupe: coGroupe,
  histo: coHisto,
  me: coProfile
});
