/* /Dojo — coach/11-tableau.js : tableau façon Trello (idée de Baptiste du 23/11/2026, règles tranchées le 30/11).
   - Deux tableaux : celui du club, partagé par toute l'équipe pédagogique, et un tableau perso que seul son auteur voit
     (serveur : collection « tache », lib/ramclub.js authorOf / readable).
   - Des colonnes (À faire, En cours, Fait au départ ; on les renomme, en ajoute, les déplace, supprime une colonne vide)
     et des cartes : titre, notes, échéance, enseignant chargé, élève ou groupe relié, couleur.
   - Une carte se glisse d'une colonne à l'autre à la souris (ou au doigt sur iPad) ; au téléphone, sa fiche choisit la colonne.
   - Une colonne est { k: 'col', tab, by, nom, ord } ; une carte { k: 'carte', tab, by, col, titre, txt, ech, qui, el, gr, coul, ord }.
   Rangé dans Aujourd'hui (intercalaire « Tableau », à côté de Statistiques). */
I.kanban = '<path d="M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z"/>';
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

/* une carte : liseré de couleur, titre, puis échéance, élève ou groupe, enseignant chargé */
function tbCarte(c) {
  const g = c.gr && tbGrp(c.gr),
    retard = c.ech && c.ech < TODAY,
    bientot = c.ech && !retard && c.ech <= isoIn(2),
    infos = [
      c.ech
        ? `<span class="tbi${retard ? ' retard' : bientot ? ' bientot' : ''}">${ic('clock')}${fmtD(c.ech, 1)}</span>`
        : '',
      c.el && tbNomDe(c.el) ? `<span class="tbi">${ic('user')}${esc(tbNomDe(c.el))}</span>` : '',
      g ? `<span class="tbi">${ic('users')}${esc(g.name)}</span>` : '',
      c.txt ? `<span class="tbi" aria-label="Notes">${ic('edit')}</span>` : ''
    ].join(''),
    qui = c.qui && M[c.qui] ? `<span class="tbqui" title="${esc(svName(c.qui))}">${coAv(c.qui, 'sm')}</span>` : '';
  return `<div class="tbcarte${c.coul ? ' c-' + c.coul : ''}" draggable="true" data-tbc="${c.id}" data-a="tbOuvrir" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.titre || 'Carte')}"><b class="tbtitre">${esc(c.titre || 'Sans titre')}</b>${infos || qui ? `<div class="tbinfos">${infos}${qui}</div>` : ''}</div>`;
}
function tbColonne(c, i, n) {
  const l = tbCartes(c.id);
  return `<section class="tbcol" data-tbcol="${c.id}" aria-label="${esc(c.nom)}"><header class="tbcolh"><b>${esc(c.nom)}</b><span class="tbn">${l.length}</span><button class="ib sm" data-a="tbCol" data-id="${c.id}" aria-label="Régler la colonne ${esc(c.nom)}">${ic('more')}</button></header><div class="tbliste" data-tbdrop="${c.id}">${l.map(tbCarte).join('') || '<p class="tbvide small muted">Aucune carte</p>'}</div><form class="tbadd" data-col="${c.id}"><input name="t" maxlength="120" placeholder="Ajouter une carte" aria-label="Nouvelle carte dans ${esc(c.nom)}"><button class="ib sm" aria-label="Ajouter">${ic('plus')}</button></form></section>`;
}
function tbVue() {
  const cols = tbCols(),
    seg = (k, v, l, i) =>
      `<button type="button" data-a="tbVue" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${ic(i)}<span>${l}</span></button>`;
  return `<div class="card tbpage"><div class="tbbarre"><div class="tbseg" role="group" aria-label="Tableau">${seg('tbTab', 'club', 'Club', 'users')}${seg('tbTab', 'perso', 'Perso', 'user')}</div><div class="tbseg" role="group" aria-label="Cartes affichées">${seg('tbMes', false, 'Toutes', 'kanban')}${seg('tbMes', true, 'Les miennes', 'check')}</div><button class="btn ghost sm" data-a="tbNouvCol">${ic('plus')}Colonne</button></div><p class="small muted tbaide">${S.tbTab === 'club' ? 'Partagé avec toute l’équipe pédagogique du club.' : 'Visible par vous seul.'} Glissez une carte pour la changer de colonne.</p><div class="tbcols">${cols.map((c, i) => tbColonne(c, i, cols.length)).join('')}</div></div>`;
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
  const opt = (v, l, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(l)}</option>`,
    cols = tbCols(),
    coachs = coCoachList(),
    eleves = coStudents()
      .map(k => [k, svName(k)])
      .sort((a, b) => a[1].localeCompare(b[1])),
    groupes = coGroups('', true).filter(g => !coOver(g));
  sheet(
    'Carte',
    `<form id="tb-form" data-id="${c.id}" class="pad tbform"><label class="small" for="tb-t">Titre</label><input id="tb-t" maxlength="120" required value="${esc(c.titre || '')}"><label class="small" for="tb-x">Notes</label><textarea id="tb-x" rows="4" maxlength="2000">${esc(c.txt || '')}</textarea><div class="tbform2"><span><label class="small" for="tb-c">Colonne</label><select id="tb-c">${cols.map(x => opt(x.id, x.nom, x.id === c.col)).join('')}</select></span><span><label class="small" for="tb-e">Échéance</label><input id="tb-e" type="date" value="${esc(c.ech || '')}"></span></div><label class="small" for="tb-q">Enseignant chargé</label><select id="tb-q">${opt('', 'Personne')}${coachs.map(k => opt(k, svName(k), k === c.qui)).join('')}</select><div class="tbform2"><span><label class="small" for="tb-el">Élève</label><select id="tb-el">${opt('', 'Aucun')}${eleves.map(([k, n]) => opt(k, n, k === c.el)).join('')}</select></span><span><label class="small" for="tb-g">Groupe</label><select id="tb-g">${opt('', 'Aucun')}${groupes.map(g => opt(g.id, g.name, g.id === c.gr)).join('')}</select></span></div><span class="small">Couleur</span><div class="tbcouls" role="radiogroup" aria-label="Couleur">${TB_COUL.map(([v, l]) => `<label class="tbcoul${v ? ' c-' + v : ''}"><input type="radio" name="tb-coul" value="${v}"${(c.coul || '') === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div><button class="btn full">${ic('check')}Enregistrer</button><button type="button" class="btn ghost full" data-a="tbSuppr" data-id="${c.id}">${ic('trash')}Supprimer la carte</button></form>`
  );
};
A.tbSuppr = d => {
  const i = TACHES.findIndex(x => x.id === d.id);
  if (i < 0) return;
  const c = TACHES[i];
  TACHES.splice(i, 1);
  closeSheet();
  render(true);
  toast('Carte supprimée', () => {
    TACHES.splice(i, 0, c);
    render(true);
  });
};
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
    const v = id => ($(id) ? $(id).value.trim() : ''),
      set = (k, x) => (x ? (c[k] = x) : delete c[k]);
    c.titre = v('tb-t') || c.titre;
    set('txt', v('tb-x'));
    set('ech', v('tb-e'));
    set('qui', v('tb-q'));
    set('el', v('tb-el'));
    set('gr', v('tb-g'));
    const coul = (f.querySelector('input[name="tb-coul"]:checked') || {}).value || '';
    set('coul', coul);
    const col = v('tb-c');
    if (col && col !== c.col) {
      tbFixe();
      c.col = col;
      c.ord = tbFin(col);
    }
    closeSheet();
    render(true);
    toast('Carte enregistrée');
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
const v2 = id => ($(id) ? $(id).value.trim() : '');

/* ---------- glisser une carte : à la souris (et au doigt sur iPad), vers une colonne, avant une autre carte ---------- */
let tbPris = null;
document.addEventListener('dragstart', e => {
  const c = e.target.closest && e.target.closest('[data-tbc]');
  if (!c) return;
  tbPris = c.dataset.tbc;
  S.tbGlisse = true;
  c.classList.add('glisse');
  try {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tbPris);
  } catch (x) {}
});
document.addEventListener('dragend', e => {
  document.querySelectorAll('.tbcarte.glisse, .tbliste.survol').forEach(x => x.classList.remove('glisse', 'survol'));
  tbPris = null;
  setTimeout(() => (S.tbGlisse = false), 50);
});
document.addEventListener('dragover', e => {
  const z = tbPris && e.target.closest && e.target.closest('[data-tbcol]');
  if (!z) return;
  e.preventDefault();
  document.querySelectorAll('.tbliste.survol').forEach(x => x.classList.remove('survol'));
  z.querySelector('.tbliste').classList.add('survol');
});
document.addEventListener('drop', e => {
  const z = tbPris && e.target.closest && e.target.closest('[data-tbcol]');
  if (!z) return;
  e.preventDefault();
  const c = TACHES.find(x => x.id === tbPris);
  if (!c) return;
  tbFixe();
  const col = z.dataset.tbcol,
    avant = e.target.closest('[data-tbc]'),
    l = tbCartes(col).filter(x => x.id !== c.id);
  let ord;
  if (avant && avant.dataset.tbc !== c.id) {
    const j = l.findIndex(x => x.id === avant.dataset.tbc),
      // au-dessus ou au-dessous de la carte visée, selon la moitié où l'on lâche
      r = avant.getBoundingClientRect(),
      apres = e.clientY > r.top + r.height / 2,
      a = l[apres ? j : j - 1],
      b = l[apres ? j + 1 : j];
    ord = a && b ? (a.ord + b.ord) / 2 : a ? a.ord + 1 : b ? b.ord - 1 : 1;
  } else ord = l.length ? Math.max(...l.map(x => x.ord || 0)) + 1 : 1;
  c.col = col;
  c.ord = ord;
  render(true);
});
/* clavier : Entrée ou Espace ouvre la carte */
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.tbcarte')) {
    e.preventDefault();
    A.tbOuvrir({ id: e.target.dataset.id });
  }
});
