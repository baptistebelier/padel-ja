/* /Dojo — coach/11-tableau.js : tableau façon Trello (idée de Baptiste du 23/11/2026, règles tranchées le 30/11).
   - Deux tableaux : celui du club, partagé par toute l'équipe pédagogique, et un tableau perso que seul son auteur voit
     (serveur : collection « tache », lib/ramclub.js authorOf / readable).
   - Des colonnes (À faire, En cours, Fait au départ ; on les renomme, en ajoute, les déplace, supprime une colonne vide)
     et des cartes : titre, description (lisible sur la carte), échéance (date et heure), étiquettes, sport, enseignant
     chargé, élève ou groupe relié, couleur.
   - Les étiquettes appartiennent à un tableau : on les crée, renomme, recolore (couleurs prédéfinies) et supprime.
   - Une carte se glisse d'une colonne à l'autre, ou se range avant une autre carte : à la souris dès qu'on la déplace,
     au doigt après un appui long (un glissement rapide fait défiler le tableau). Sa fiche choisit aussi la colonne.
   - Une colonne est { k: 'col', tab, by, nom, ord } ; une étiquette { k: 'etiq', tab, by, nom, coul } ;
     une carte { k: 'carte', tab, by, col, titre, txt, ech, eh, et: [ids], sp, qui, el, gr, coul, ord }.
   Rangé dans Tableau de bord (intercalaire « Tableau », à côté de Statistiques). */
I.kanban = '<path d="M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z"/>';
I.etiq = '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>';
TITLES.tableau = () => ['Tableau de bord', 'Tableau'];
if (typeof S.tbTab === 'undefined') S.tbTab = 'club';
if (typeof S.tbMes === 'undefined') S.tbMes = false;

const TB_COUL = [
  ['', 'Aucune'],
  ['rose', 'Rose'],
  ['citron', 'Citron'],
  ['bleu', 'Bleu'],
  ['vert', 'Vert'],
  ['orange', 'Orange']
];
/* couleurs prédéfinies des étiquettes */
const TB_ETQ = [
  ['rose', 'Rose'],
  ['orange', 'Orange'],
  ['citron', 'Citron'],
  ['vert', 'Vert'],
  ['bleu', 'Bleu'],
  ['violet', 'Violet'],
  ['bordeaux', 'Bordeaux'],
  ['gris', 'Gris']
];
const TB_SPORTS = ['Padel', 'Tennis'];
const TB_DEF = [
  ['afaire', 'À faire'],
  ['encours', 'En cours'],
  ['fait', 'Fait']
];
const tbNewId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const tbMien = x => x.tab !== 'perso' || x.by === ME();
const tbDuTab = x => !x._club && x.tab === S.tbTab && tbMien(x);
/* colonnes du tableau ouvert ; sans colonne enregistrée, les trois de départ (ids fixes : jamais en double, même si deux
   enseignants commencent en même temps) — elles ne sont enregistrées qu'à la première carte ou au premier changement */
function tbCols() {
  const l = TACHES.filter(x => x.k === 'col' && tbDuTab(x)).sort((a, b) => (a.ord || 0) - (b.ord || 0));
  if (l.length) return l;
  const pre = S.tbTab === 'perso' ? 'tcp' + ME() + '-' : 'tcc-';
  return TB_DEF.map(([k, nom], i) => ({ id: pre + k, k: 'col', tab: S.tbTab, by: ME(), nom, ord: i + 1, _v: 1 }));
}
/* enregistre les colonnes de départ si elles ne le sont pas encore */
function tbFixe() {
  tbCols()
    .filter(c => c._v)
    .forEach(c => {
      delete c._v;
      c.at = Date.now();
      TACHES.push(c);
    });
}
const tbEtiqs = () =>
  TACHES.filter(x => x.k === 'etiq' && tbDuTab(x)).sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
const tbCartes = colId =>
  TACHES.filter(x => x.k === 'carte' && tbDuTab(x) && x.col === colId)
    .filter(x => !S.tbMes || x.qui === ME() || (!x.qui && x.by === ME()))
    .sort((a, b) => (a.ord || 0) - (b.ord || 0));
const tbFin = colId => {
  const l = TACHES.filter(x => x.k === 'carte' && tbDuTab(x) && x.col === colId);
  return l.length ? Math.max(...l.map(x => x.ord || 0)) + 1 : 1;
};
const tbNomDe = k => (k && (M[k] || coEl(k)) ? svName(k) : '');
const tbGrp = id => GROUPS.find(g => g.id === id);
const tbHeure = h =>
  h
    ? h
        .replace(/^0/, '')
        .replace(':', ' h ')
        .replace(/ h 00$/, ' h')
    : '';
const tbMaintenant = () => {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};
const tbChip = e => `<span class="tbetq e-${e.coul || 'gris'}">${esc(e.nom || 'Étiquette')}</span>`;

/* une carte : étiquettes, titre, description, puis échéance, sport, élève ou groupe, enseignant chargé */
function tbCarte(c) {
  const g = c.gr && tbGrp(c.gr),
    retard = c.ech && (c.ech < TODAY || (c.ech === TODAY && c.eh && c.eh < tbMaintenant())),
    bientot = c.ech && !retard && c.ech <= isoIn(2),
    etqs = (c.et || []).map(id => TACHES.find(x => x.id === id && x.k === 'etiq')).filter(Boolean),
    infos = [
      c.ech
        ? `<span class="tbi${retard ? ' retard' : bientot ? ' bientot' : ''}">${ic('clock')}${fmtD(c.ech, 1)}${c.eh ? ' · ' + tbHeure(c.eh) : ''}</span>`
        : '',
      c.sp ? sportTag(c.sp) : '',
      c.el && tbNomDe(c.el) ? `<span class="tbi">${ic('user')}${esc(tbNomDe(c.el))}</span>` : '',
      g ? `<span class="tbi">${ic('users')}${esc(g.name)}</span>` : ''
    ].join(''),
    qui = c.qui && M[c.qui] ? `<span class="tbqui" title="${esc(svName(c.qui))}">${coAv(c.qui, 'sm')}</span>` : '';
  return `<div class="tbcarte${c.coul ? ' c-' + c.coul : ''}" data-tbc="${c.id}" data-a="tbOuvrir" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.titre || 'Carte')}">${etqs.length ? `<div class="tbetqs">${etqs.map(tbChip).join('')}</div>` : ''}<b class="tbtitre">${esc(c.titre || 'Sans titre')}</b>${c.txt ? `<p class="tbdesc">${esc(c.txt)}</p>` : ''}${infos || qui ? `<div class="tbinfos">${infos}${qui}</div>` : ''}</div>`;
}
function tbColonne(c) {
  const l = tbCartes(c.id);
  return `<section class="tbcol" data-tbcol="${c.id}" aria-label="${esc(c.nom)}"><header class="tbcolh"><b>${esc(c.nom)}</b><span class="tbn">${l.length}</span><button class="ib sm" data-a="tbCol" data-id="${c.id}" aria-label="Régler la colonne ${esc(c.nom)}">${ic('more')}</button></header><div class="tbliste" data-tbdrop="${c.id}">${l.map(tbCarte).join('') || '<p class="tbvide small muted">Aucune carte</p>'}</div><form class="tbadd" data-col="${c.id}"><input name="t" maxlength="120" placeholder="Ajouter une carte" aria-label="Nouvelle carte dans ${esc(c.nom)}"><button class="ib sm" aria-label="Ajouter">${ic('plus')}</button></form></section>`;
}
function tbVue() {
  const cols = tbCols(),
    seg = (k, v, l, i) =>
      `<button type="button" data-a="tbVue" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${ic(i)}<span>${l}</span></button>`;
  return `<div class="card tbpage"><div class="tbbarre"><div class="tbseg" role="group" aria-label="Tableau">${seg('tbTab', 'club', 'Club', 'users')}${seg('tbTab', 'perso', 'Perso', 'user')}</div><div class="tbseg" role="group" aria-label="Cartes affichées">${seg('tbMes', false, 'Toutes', 'kanban')}${seg('tbMes', true, 'Les miennes', 'check')}</div><button class="btn ghost sm" data-a="tbEtiqs">${ic('etiq')}Étiquettes</button><button class="btn ghost sm" data-a="tbNouvCol">${ic('plus')}Colonne</button></div><p class="small muted tbaide">${S.tbTab === 'club' ? 'Partagé avec toute l’équipe pédagogique du club.' : 'Visible par vous seul.'} Glissez une carte pour la changer de colonne (au doigt : appui long, puis glisser).</p><div class="tbcols">${cols.map(tbColonne).join('')}</div></div>`;
}
V.tableau = () => (typeof window.u2Sous === 'function' ? window.u2Sous('tableau') : '') + tbVue();

/* ---------- actions ---------- */
A.tbVue = d => {
  S[d.k] = d.k === 'tbMes' ? d.v === 'true' : d.v;
  render(true);
};
A.tbOuvrir = d => {
  if (S.tbGlisse) return; // fin d'un glisser : pas d'ouverture
  const c = TACHES.find(x => x.id === d.id);
  if (!c) return;
  S.tbOuverte = c.id;
  const opt = (v, l, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(l)}</option>`,
    cols = tbCols(),
    coachs = coCoachList(),
    eleves = coStudents()
      .map(k => [k, svName(k)])
      .sort((a, b) => a[1].localeCompare(b[1])),
    groupes = coGroups('', true).filter(g => !coOver(g)),
    etqs = tbEtiqs(),
    choix = etqs.length
      ? `<div class="tbetqchoix" role="group" aria-label="Étiquettes">${etqs.map(e => `<label class="tbetqc"><input type="checkbox" name="tb-et" value="${e.id}"${(c.et || []).includes(e.id) ? ' checked' : ''}>${tbChip(e)}</label>`).join('')}</div>`
      : '<p class="small muted">Aucune étiquette pour l’instant.</p>';
  sheet(
    'Carte',
    `<form id="tb-form" data-id="${c.id}" class="pad tbform"><label class="small" for="tb-t">Titre</label><input id="tb-t" maxlength="120" required value="${esc(c.titre || '')}"><label class="small" for="tb-x">Description</label><textarea id="tb-x" rows="4" maxlength="2000">${esc(c.txt || '')}</textarea><div class="tbform2"><span><label class="small" for="tb-e">Échéance : date</label><input id="tb-e" type="date" value="${esc(c.ech || '')}"></span><span><label class="small" for="tb-h">Heure</label><input id="tb-h" type="time" value="${esc(c.eh || '')}"></span></div><span class="small">Étiquettes</span>${choix}<button type="button" class="btn ghost sm tbgerer" data-a="tbEtiqs" data-retour="1">${ic('etiq')}Créer ou gérer les étiquettes</button><div class="tbform2"><span><label class="small" for="tb-c">Colonne</label><select id="tb-c">${cols.map(x => opt(x.id, x.nom, x.id === c.col)).join('')}</select></span><span><label class="small" for="tb-sp">Sport</label><select id="tb-sp">${opt('', 'Aucun')}${TB_SPORTS.map(s => opt(s, s, s === c.sp)).join('')}</select></span></div><label class="small" for="tb-q">Enseignant chargé</label><select id="tb-q">${opt('', 'Personne')}${coachs.map(k => opt(k, svName(k), k === c.qui)).join('')}</select><div class="tbform2"><span><label class="small" for="tb-el">Élève</label><select id="tb-el">${opt('', 'Aucun')}${eleves.map(([k, n]) => opt(k, n, k === c.el)).join('')}</select></span><span><label class="small" for="tb-g">Groupe</label><select id="tb-g">${opt('', 'Aucun')}${groupes.map(g => opt(g.id, g.name, g.id === c.gr)).join('')}</select></span></div><span class="small">Couleur de la carte</span><div class="tbcouls" role="radiogroup" aria-label="Couleur">${TB_COUL.map(([v, l]) => `<label class="tbcoul${v ? ' c-' + v : ''}"><input type="radio" name="tb-coul" value="${v}"${(c.coul || '') === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div><button class="btn full">${ic('check')}Enregistrer</button><button type="button" class="btn ghost full" data-a="tbSuppr" data-id="${c.id}">${ic('trash')}Supprimer la carte</button></form>`
  );
};
/* recopie la fiche ouverte dans la carte (aussi avant d'aller gérer les étiquettes : rien n'est perdu) */
function tbLireFiche(f, c) {
  const v = id => ($(id) ? $(id).value.trim() : ''),
    set = (k, x) => (x && (!Array.isArray(x) || x.length) ? (c[k] = x) : delete c[k]);
  c.titre = v('tb-t') || c.titre;
  set('txt', v('tb-x'));
  set('ech', v('tb-e'));
  set('eh', v('tb-e') ? v('tb-h') : '');
  set('sp', v('tb-sp'));
  set('qui', v('tb-q'));
  set('el', v('tb-el'));
  set('gr', v('tb-g'));
  set(
    'et',
    [...f.querySelectorAll('input[name="tb-et"]:checked')].map(x => x.value)
  );
  set('coul', (f.querySelector('input[name="tb-coul"]:checked') || {}).value || '');
  const col = v('tb-c');
  if (col && col !== c.col) {
    tbFixe();
    c.col = col;
    c.ord = tbFin(col);
  }
}
A.tbSuppr = d => {
  const i = TACHES.findIndex(x => x.id === d.id);
  if (i < 0) return;
  const c = TACHES[i];
  closeSheet();
  const fait = () => {
    const j = TACHES.indexOf(c);
    if (j < 0) return;
    TACHES.splice(j, 1);
    render(true);
    toast('Carte supprimée', () => {
      TACHES.splice(j, 0, c);
      render(true);
    });
  };
  // la carte s'efface à sa place dans sa colonne, puis la colonne se referme (club/mouvement.js)
  if (window.ramRetire) window.ramRetire(`[data-tbc="${d.id}"]`, fait);
  else fait();
};

/* ---------- étiquettes ---------- */
A.tbEtiqs = d => {
  const r = d && d.retour;
  if (r === '1') {
    // depuis une carte : on garde ce qui a été saisi, et l'on y reviendra
    const f = $('tb-form'),
      c = f && TACHES.find(x => x.id === f.dataset.id);
    if (c) tbLireFiche(f, c);
    S.tbRetour = c ? c.id : null;
  } else if (r !== '') S.tbRetour = null; // depuis la barre du tableau
  const l = tbEtiqs(),
    n = id => TACHES.filter(x => x.k === 'carte' && tbDuTab(x) && (x.et || []).includes(id)).length;
  sheet(
    'Étiquettes',
    `<div class="pad tbform"><p class="small muted">Étiquettes du tableau ${S.tbTab === 'club' ? 'du club' : 'perso'}.</p>${l.length ? `<div class="tbetqliste">${l.map(e => `<button type="button" class="tbetqligne" data-a="tbEtiq" data-id="${e.id}">${tbChip(e)}<span class="small muted">${n(e.id)} carte${n(e.id) > 1 ? 's' : ''}</span>${ic('edit')}</button>`).join('')}</div>` : '<p class="small muted">Aucune étiquette pour l’instant.</p>'}<button type="button" class="btn full" data-a="tbEtiq">${ic('plus')}Nouvelle étiquette</button>${S.tbRetour ? `<button type="button" class="btn ghost full" data-a="tbRevenir">${ic('back')}Revenir à la carte</button>` : ''}</div>`
  );
};
A.tbEtiq = d => {
  const e = d.id && TACHES.find(x => x.id === d.id),
    coul = (e && e.coul) || 'rose';
  sheet(
    e ? 'Étiquette' : 'Nouvelle étiquette',
    `<form id="tbetq-form" data-id="${e ? e.id : ''}" class="pad tbform"><label class="small" for="tbe-n">Nom</label><input id="tbe-n" maxlength="30" required value="${esc((e && e.nom) || '')}" placeholder="Ex. : Urgent"><span class="small">Couleur</span><div class="tbcouls" role="radiogroup" aria-label="Couleur de l’étiquette">${TB_ETQ.map(([v, l]) => `<label class="tbcoul tbcoule"><input type="radio" name="tbe-c" value="${v}"${coul === v ? ' checked' : ''}><span class="tbetq e-${v}">${l}</span></label>`).join('')}</div><button class="btn full">${ic('check')}Enregistrer</button>${e ? `<button type="button" class="btn ghost full" data-a="tbEtiqSuppr" data-id="${e.id}">${ic('trash')}Supprimer l’étiquette</button>` : ''}<button type="button" class="btn ghost full" data-a="tbEtiqs" data-retour="">${ic('back')}Toutes les étiquettes</button></form>`
  );
};
A.tbEtiqSuppr = d => {
  const i = TACHES.findIndex(x => x.id === d.id);
  if (i < 0) return;
  TACHES.splice(i, 1);
  TACHES.forEach(x => {
    if (x.k === 'carte' && (x.et || []).includes(d.id)) {
      x.et = x.et.filter(y => y !== d.id);
      if (!x.et.length) delete x.et;
    }
  });
  render(true);
  A.tbEtiqs({ retour: '' });
  toast('Étiquette supprimée');
};
A.tbRevenir = () => {
  const id = S.tbRetour;
  S.tbRetour = null;
  render(true);
  if (id) A.tbOuvrir({ id });
  else closeSheet();
};

/* ---------- colonnes ---------- */
A.tbNouvCol = () =>
  sheet(
    'Nouvelle colonne',
    `<form id="tbcol-form" class="pad tbform"><label class="small" for="tbc-n">Nom de la colonne</label><input id="tbc-n" maxlength="40" required placeholder="Ex. : À relancer"><button class="btn full">${ic('plus')}Ajouter la colonne</button></form>`
  );
A.tbCol = d => {
  const cols = tbCols(),
    i = cols.findIndex(x => x.id === d.id),
    c = cols[i];
  if (!c) return;
  const vide = !TACHES.some(x => x.k === 'carte' && x.col === c.id && tbDuTab(x));
  sheet(
    'Colonne',
    `<form id="tbcol-form" data-id="${c.id}" class="pad tbform"><label class="small" for="tbc-n">Nom de la colonne</label><input id="tbc-n" maxlength="40" required value="${esc(c.nom)}"><div class="tbform2"><button type="button" class="btn ghost" data-a="tbColBouge" data-id="${c.id}" data-n="-1"${i ? '' : ' disabled'}>${ic('back')}Vers la gauche</button><button type="button" class="btn ghost" data-a="tbColBouge" data-id="${c.id}" data-n="1"${i < cols.length - 1 ? '' : ' disabled'}>Vers la droite${ic('chevD')}</button></div><button class="btn full">${ic('check')}Enregistrer</button>${vide && cols.length > 1 ? `<button type="button" class="btn ghost full" data-a="tbColSuppr" data-id="${c.id}">${ic('trash')}Supprimer la colonne</button>` : '<p class="small muted">Une colonne qui contient des cartes ne se supprime pas : déplacez-les d’abord.</p>'}</form>`
  );
};
A.tbColBouge = d => {
  tbFixe();
  const cols = tbCols(),
    i = cols.findIndex(x => x.id === d.id),
    j = i + Number(d.n);
  if (i < 0 || j < 0 || j >= cols.length) return;
  [cols[i].ord, cols[j].ord] = [cols[j].ord, cols[i].ord];
  if (cols[i].ord === cols[j].ord) cols[i].ord += Number(d.n) * 0.5;
  closeSheet();
  render(true);
};
A.tbColSuppr = d => {
  tbFixe();
  const i = TACHES.findIndex(x => x.id === d.id);
  if (i >= 0) TACHES.splice(i, 1);
  closeSheet();
  render(true);
  toast('Colonne supprimée');
};

const v2 = id => ($(id) ? $(id).value.trim() : '');
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.classList && f.classList.contains('tbadd')) {
    e.preventDefault();
    const t = (f.t.value || '').trim();
    if (!t) return;
    tbFixe();
    TACHES.push({
      id: tbNewId('tk'),
      k: 'carte',
      tab: S.tbTab,
      by: ME(),
      col: f.dataset.col,
      titre: t,
      ord: tbFin(f.dataset.col),
      at: Date.now()
    });
    render(true);
    const inp = document.querySelector(`.tbadd[data-col="${f.dataset.col}"] input`);
    if (inp) inp.focus();
  } else if (f.id === 'tb-form') {
    e.preventDefault();
    const c = TACHES.find(x => x.id === f.dataset.id);
    if (!c) return;
    tbLireFiche(f, c);
    S.tbRetour = null;
    closeSheet();
    render(true);
    toast('Carte enregistrée');
  } else if (f.id === 'tbetq-form') {
    e.preventDefault();
    const nom = v2('tbe-n'),
      coul = (f.querySelector('input[name="tbe-c"]:checked') || {}).value || 'rose';
    if (!nom) return;
    const ex = f.dataset.id && TACHES.find(x => x.id === f.dataset.id);
    if (ex) Object.assign(ex, { nom, coul });
    else {
      const id = tbNewId('te');
      TACHES.push({ id, k: 'etiq', tab: S.tbTab, by: ME(), nom, coul, at: Date.now() });
      // créée depuis une carte : elle lui est aussitôt posée
      const c = S.tbRetour && TACHES.find(x => x.id === S.tbRetour);
      if (c) c.et = [...(c.et || []), id];
    }
    render(true);
    if (S.tbRetour) A.tbRevenir();
    else A.tbEtiqs({ retour: '' });
  } else if (f.id === 'tbcol-form') {
    e.preventDefault();
    const nom = v2('tbc-n');
    if (!nom) return;
    tbFixe();
    if (f.dataset.id) {
      const c = TACHES.find(x => x.id === f.dataset.id);
      if (c) c.nom = nom;
    } else {
      const cols = tbCols();
      TACHES.push({
        id: tbNewId('tc'),
        k: 'col',
        tab: S.tbTab,
        by: ME(),
        nom,
        ord: (cols.length ? Math.max(...cols.map(x => x.ord || 0)) : 0) + 1,
        at: Date.now()
      });
    }
    closeSheet();
    render(true);
  }
});

/* ---------- glisser une carte (souris, doigt, stylet) ----------
   Souris : la carte part dès qu'on la déplace de quelques pixels. Doigt : appui long (300 ms) sans bouger, sinon c'est
   un défilement. Une copie suit le pointeur, un emplacement montre où la carte tombera ; le tableau défile tout seul
   près des bords. Au lâcher, la carte prend la colonne et la place de l'emplacement. */
let tbG = null;
const tbFinGlisse = () => {
  if (!tbG) return;
  clearTimeout(tbG.tempo);
  cancelAnimationFrame(tbG.raf);
  if (tbG.copie) tbG.copie.remove();
  if (tbG.place) tbG.place.remove();
  if (tbG.el) tbG.el.classList.remove('glisse', 'appui');
  document.documentElement.classList.remove('tbglisse');
  const parti = tbG.parti;
  tbG = null;
  if (parti) setTimeout(() => (S.tbGlisse = false), 80);
};
function tbDebut() {
  const g = tbG,
    r = g.el.getBoundingClientRect();
  g.parti = true;
  S.tbGlisse = true;
  g.dx = g.x - r.left;
  g.dy = g.y - r.top;
  g.copie = g.el.cloneNode(true);
  g.copie.classList.add('tbcopie');
  g.copie.removeAttribute('data-a');
  g.copie.style.width = r.width + 'px';
  document.body.appendChild(g.copie);
  g.place = document.createElement('div');
  g.place.className = 'tbplace';
  g.place.style.height = r.height + 'px';
  g.el.after(g.place);
  g.el.classList.remove('appui');
  g.el.classList.add('glisse');
  document.documentElement.classList.add('tbglisse');
  if (navigator.vibrate && g.type !== 'mouse') {
    try {
      navigator.vibrate(15);
    } catch (x) {}
  }
  tbBouge();
  const defile = () => {
    if (!tbG) return;
    const cols = document.querySelector('.tbcols'),
      b = cols && cols.getBoundingClientRect(),
      m = 48;
    if (b) {
      if (tbG.x < b.left + m) cols.scrollLeft -= 12;
      else if (tbG.x > b.right - m) cols.scrollLeft += 12;
    }
    if (tbG.y < m) window.scrollBy(0, -12);
    else if (tbG.y > innerHeight - m) window.scrollBy(0, 12);
    tbPlace();
    tbG.raf = requestAnimationFrame(defile);
  };
  g.raf = requestAnimationFrame(defile);
}
function tbBouge() {
  const g = tbG;
  g.copie.style.transform = `translate(${g.x - g.dx}px, ${g.y - g.dy}px) rotate(2deg)`;
  tbPlace();
}
/* l'emplacement change de place : à l'ancienne, un double se referme ; à la nouvelle, l'emplacement s'ouvre. Les cartes
   voisines s'écartent donc en glissant au lieu de sauter (lot V4, 15/12/2026). Rien avec « réduire les animations ». */
function tbEcarte(place) {
  if (!place.isConnected || !place.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const h = place.offsetHeight,
    st = getComputedStyle(place),
    double = place.cloneNode(false);
  double.style.margin = st.margin;
  place.after(double);
  const fin = { duration: 180, easing: 'cubic-bezier(.22, 1, .36, 1)' };
  double.animate(
    [
      { height: h + 'px', opacity: 1 },
      { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }
    ],
    fin
  ).onfinish = () => double.remove();
  setTimeout(() => double.remove(), 400);
  place.animate(
    [
      { height: '0px', opacity: 0 },
      { height: h + 'px', opacity: 1 }
    ],
    fin
  );
}
/* pose l'emplacement dans la colonne sous le pointeur, avant la première carte dont le milieu est plus bas */
function tbPlace() {
  const g = tbG,
    sous = document.elementFromPoint(g.x, g.y),
    col = sous && sous.closest && sous.closest('[data-tbcol]');
  if (!col) return;
  const liste = col.querySelector('.tbliste'),
    cartes = [...liste.querySelectorAll('.tbcarte:not(.glisse)')],
    avant = cartes.find(x => {
      const r = x.getBoundingClientRect();
      return g.y < r.top + r.height / 2;
    });
  const bouge = avant ? g.place.nextElementSibling !== avant : liste.lastElementChild !== g.place;
  if (bouge) tbEcarte(g.place);
  if (avant) {
    if (g.place.nextElementSibling !== avant) liste.insertBefore(g.place, avant);
  } else if (liste.lastElementChild !== g.place) liste.appendChild(g.place);
  document.querySelectorAll('.tbliste.survol').forEach(x => x !== liste && x.classList.remove('survol'));
  liste.classList.add('survol');
}
function tbLache() {
  const g = tbG,
    liste = g.place.closest('[data-tbdrop]'),
    c = TACHES.find(x => x.id === g.id);
  if (!liste || !c) return;
  const voisin = (el, sens) => {
      let x = el[sens];
      while (x && !(x.dataset && x.dataset.tbc && x.dataset.tbc !== g.id)) x = x[sens];
      return x && TACHES.find(t => t.id === x.dataset.tbc);
    },
    a = voisin(g.place, 'previousElementSibling'),
    b = voisin(g.place, 'nextElementSibling');
  tbFixe();
  c.col = liste.dataset.tbdrop;
  c.ord = a && b ? ((a.ord || 0) + (b.ord || 0)) / 2 : a ? (a.ord || 0) + 1 : b ? (b.ord || 0) - 1 : 1;
}
document.addEventListener('pointerdown', e => {
  const el = e.button === 0 && e.target.closest && e.target.closest('.tbcarte[data-tbc]');
  if (!el || e.target.closest('a,button,input,select,textarea')) return;
  tbFinGlisse();
  tbG = {
    el,
    id: el.dataset.tbc,
    type: e.pointerType,
    pid: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    x0: e.clientX,
    y0: e.clientY
  };
  if (e.pointerType !== 'mouse') {
    el.classList.add('appui');
    tbG.tempo = setTimeout(() => tbG && !tbG.parti && tbDebut(), 300);
  }
});
document.addEventListener('pointermove', e => {
  if (!tbG || e.pointerId !== tbG.pid) return;
  tbG.x = e.clientX;
  tbG.y = e.clientY;
  const loin = Math.hypot(e.clientX - tbG.x0, e.clientY - tbG.y0);
  if (tbG.parti) {
    e.preventDefault();
    tbBouge();
  } else if (tbG.type === 'mouse') {
    if (loin > 6) tbDebut();
  } else if (loin > 10) tbFinGlisse(); // le doigt a bougé avant l'appui long : c'est un défilement
});
document.addEventListener('pointerup', e => {
  if (!tbG || e.pointerId !== tbG.pid) return;
  if (tbG.parti) {
    tbLache();
    tbFinGlisse();
    render(true);
  } else tbFinGlisse();
});
document.addEventListener('pointercancel', e => {
  if (tbG && e.pointerId === tbG.pid) tbFinGlisse();
});
/* pendant un glisser au doigt, le tableau ne défile pas sous la carte ; pas de menu contextuel sur l'appui long */
document.addEventListener(
  'touchmove',
  e => {
    if (tbG && tbG.parti) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener('contextmenu', e => {
  if (tbG && e.target.closest && e.target.closest('.tbcarte')) e.preventDefault();
});
document.addEventListener('dragstart', e => {
  if (e.target.closest && e.target.closest('.tbcarte')) e.preventDefault();
});
/* clavier : Entrée ou Espace ouvre la carte */
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.tbcarte')) {
    e.preventDefault();
    A.tbOuvrir({ id: e.target.dataset.id });
  } else if (e.key === 'Escape' && tbG && tbG.parti) tbFinGlisse();
});
