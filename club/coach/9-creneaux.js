/* /Dojo — coach/9-creneaux.js : créneaux posés à la main dans le planning, autres que des séances ou des cours
   (administratif, réunion pédagogique, autre…). Demande de Baptiste du 28/11/2026.
   - Chaque créneau a un type ; les types et leurs couleurs se règlent (on peut en ajouter), toujours différents de la
     couleur des cours (citron) et de celle des annulations (rose).
   - Rangés avec les réglages de l'enseignant (OFFRES, lib/formules.js), les mêmes dans tous ses clubs ; un créneau peut
     revenir chaque semaine ; il n'est jamais réservable par les élèves (lib/reservation.js).
   - Le calcul des créneaux d'un jour est commun à l'appli et au serveur : REGLES.creneauxDu (club/regles.js). */
const CR_TYPES_DEF = [
  { id: 'adm', nom: 'Administratif', coul: '#6F8FB8' },
  { id: 'reu', nom: 'Réunion pédagogique', coul: '#9A7BD0' },
  { id: 'aut', nom: 'Autre', coul: '#E3893B' }
];
/* couleurs proposées : aucune n'est proche du citron des cours ni du rose des annulations */
const CR_PALETTE = ['#6F8FB8', '#9A7BD0', '#E3893B', '#3FB5A8', '#C8574B', '#B08A5A', '#58A6E0', '#8A9099'];
const crTypes = () => (OFFRES.typesCreneau && OFFRES.typesCreneau.length ? OFFRES.typesCreneau : CR_TYPES_DEF);
const crType = id => (id === 'pista' ? CR_PISTA : crTypes().find(t => t.id === id) || crTypes()[crTypes().length - 1]);
const crListe = () => OFFRES.creneaux || [];
const crDu = d => REGLES.creneauxDu(crListe(), d);
const crRgb = h => [1, 3, 5].map(i => parseInt(String(h).slice(i, i + 2), 16) || 0);
/* texte lisible sur la couleur du type : foncé sur une couleur claire, blanc sur une couleur foncée */
const crEncre = h => {
  const [r, g, b] = crRgb(h);
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#16171A' : '#FFFFFF';
};
/* trop proche du citron des cours (#E0F50A) ou du rose des annulations (#FF3D6B) : refusé */
const crTropProche = h =>
  ['#E0F50A', '#FF3D6B'].some(x => {
    const a = crRgb(h),
      b = crRgb(x);
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 120;
  });
const crId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const crHeure = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const crNom = c => c.titre || crType(c.type).nom;
const crStyle = c => {
  const t = crType(c.type);
  return `--cr:${t.coul};--cr-t:${crEncre(t.coul)}`;
};
/* un créneau dans la grille du planning (jour ou semaine) : la place est donnée par l'appelant */
const crBloc = (x, d, place, petit) =>
  `<button class="cocr${petit ? ' cowb' : ''}${x.pista ? ' cocrp-t' : ''}" ${x.pista ? `data-a="open" data-v="post" data-id="${x.c.id}"` : `data-a="crEdit" data-id="${x.c.id}" data-d="${d}"`} aria-label="${esc(crNom(x.c))}, ${crType(x.c.type).nom}, de ${crHeure(x.du)} à ${crHeure(x.au)}" style="${crStyle(x.c)};${place}"><b>${typeof hMinTxt === 'function' ? hMinTxt(x.du) : crHeure(x.du)}</b> ${esc(crNom(x.c))}</button>`;
/* dans la vue mois : une ligne par créneau */
const crLigneMois = x => `<span class="comev cocrm" style="${crStyle(x.c)}">${esc(x.c.du)} ${esc(crNom(x.c))}</span>`;
/* sur l'accueil (Aujourd'hui) : les créneaux du jour, sous les séances */
const crCartes = d =>
  crAffDu(d)
    .map(
      x =>
        `<button class="item cocri" ${x.pista ? `data-a="open" data-v="post" data-id="${x.c.id}"` : `data-a="crEdit" data-id="${x.c.id}" data-d="${d}"`}><span class="cocrp" style="${crStyle(x.c)}" aria-hidden="true"></span><span class="grow"><span class="nm">${esc(crNom(x.c))}</span><br><span class="co-list-tags"><span class="tag">${crHeure(x.du)} – ${crHeure(x.au)}</span><span class="tag">${esc(crType(x.c.type).nom)}</span>${x.c.rep === 'semaine' ? '<span class="tag">Chaque semaine</span>' : ''}</span></span></button>`
    )
    .join('');

/* ---------- ajouter ou modifier un créneau ---------- */
function crFormulaire(c, d) {
  const nouveau = !c.id,
    opts = crTypes()
      .map(
        t => `<option value="${t.id}"${t.id === (c.type || crTypes()[0].id) ? ' selected' : ''}>${esc(t.nom)}</option>`
      )
      .join('');
  sheet(
    nouveau ? 'Nouveau créneau' : 'Modifier le créneau',
    `<form class="body" id="cr-form" data-id="${c.id || ''}" data-d="${d || ''}">
<div class="fld"><label for="cr-type">Type</label><div class="row" style="gap:8px"><select id="cr-type" class="grow">${opts}</select><button type="button" class="btn ghost" data-a="crTypes">${ic('edit')}Types</button></div></div>
<div class="fld"><label for="cr-titre">Intitulé (facultatif)</label><input id="cr-titre" maxlength="60" placeholder="Par défaut, le nom du type" value="${esc(c.titre || '')}"></div>
<div class="fld"><label for="cr-d">Date</label><input id="cr-d" type="date" required value="${c.d || d || TODAY}"></div>
<div class="row" style="gap:8px"><div class="fld grow"><label for="cr-du">De</label><input id="cr-du" type="time" required value="${c.du || '12:00'}"></div><div class="fld grow"><label for="cr-au">À</label><input id="cr-au" type="time" required value="${c.au || '13:00'}"></div></div>
<label class="chk" for="cr-rep"><input type="checkbox" id="cr-rep"${c.rep === 'semaine' ? ' checked' : ''}>Chaque semaine, le même jour</label>
<div class="fld"><label for="cr-jusqua">Jusqu’au (facultatif)</label><input id="cr-jusqua" type="date" value="${c.jusqua || ''}"></div>
<div class="fld"><label for="cr-note">Note (facultative)</label><textarea id="cr-note" maxlength="300" rows="2">${esc(c.note || '')}</textarea></div>
${!nouveau && c.rep === 'semaine' ? '<p class="muted small">Les changements valent pour toute la série.</p>' : ''}
<button class="btn full">${nouveau ? 'Ajouter au planning' : 'Enregistrer'}</button>
${
  nouveau
    ? ''
    : c.rep === 'semaine'
      ? `<div class="row" style="gap:8px"><button type="button" class="btn ghost grow" data-a="crDel" data-id="${c.id}" data-d="${d}" data-k="jour">${ic('trash')}Ce jour seulement</button><button type="button" class="btn ghost grow" data-a="crDel" data-id="${c.id}" data-k="serie">${ic('trash')}Toute la série</button></div>`
      : `<button type="button" class="btn ghost full" data-a="crDel" data-id="${c.id}" data-k="serie">${ic('trash')}Supprimer</button>`
}</form>`
  );
}
Object.assign(A, {
  crNew(d) {
    crFormulaire({}, (d && d.d) || (S.pl && S.pl.v === 'jour' && S.pl.j) || TODAY);
  },
  crEdit(d) {
    const c = crListe().find(x => x.id === d.id);
    if (c) crFormulaire(c, d.d);
  },
  crDel(d) {
    const l = crListe(),
      c = l.find(x => x.id === d.id);
    if (!c) return;
    if (d.k === 'jour') c.sauf = [...new Set([...(c.sauf || []), d.d])];
    else OFFRES.creneaux = l.filter(x => x !== c);
    closeSheet();
    ofSave(d.k === 'jour' ? 'Créneau retiré ce jour-là' : 'Créneau supprimé');
  },
  /* types de créneaux : nom et couleur de chacun, on peut en ajouter ou en retirer */
  crTypes() {
    const ligne = (t, i) =>
      `<div class="card cotyp" data-i="${i}" data-id="${t.id}"><div class="fld"><label for="crt-n${i}">Nom</label><input id="crt-n${i}" class="crt-n" maxlength="40" value="${esc(t.nom)}"></div><div class="crt-c" role="radiogroup" aria-label="Couleur de ${esc(t.nom)}">${CR_PALETTE.map(h => `<label class="crt-s" style="--cr:${h}"><input type="radio" name="crt-c${i}" value="${h}"${h === t.coul ? ' checked' : ''}><span class="sr">${h}</span></label>`).join('')}<label class="crt-s crt-libre" title="Autre couleur"><input type="color" class="crt-x" value="${CR_PALETTE.includes(t.coul) ? '#8A9099' : t.coul}"${CR_PALETTE.includes(t.coul) ? '' : ' data-on="1"'}><span class="sr">Autre couleur</span></label></div>${crTypes().length > 1 ? `<button type="button" class="btn ghost sm" data-a="crTypeDel" data-i="${i}">${ic('trash')}Retirer ce type</button>` : ''}</div>`;
    sheet(
      'Types de créneaux',
      `<form class="body" id="crt-form"><p class="muted small">Chaque type a sa couleur dans le planning, toujours différente de celle des cours.</p><div id="crt-l">${crTypes().map(ligne).join('')}</div><button type="button" class="btn ghost full" data-a="crTypeAdd">${ic('plus')}Ajouter un type</button><button class="btn full">Enregistrer les types</button></form>`
    );
  },
  crTypeAdd() {
    const l = crTypesLus();
    l.push({ id: crId('t'), nom: 'Nouveau type', coul: CR_PALETTE.find(h => !l.some(t => t.coul === h)) || '#8A9099' });
    OFFRES.typesCreneau = l;
    A.crTypes();
  },
  crTypeDel(d) {
    const l = crTypesLus();
    if (l.length < 2) return;
    const t = l.splice(+d.i, 1)[0],
      repli = l[l.length - 1];
    // les créneaux de ce type passent au dernier type de la liste (en général « Autre »)
    crListe().forEach(c => c.type === t.id && (c.type = repli.id));
    OFFRES.typesCreneau = l;
    A.crTypes();
  }
});
/* les types tels qu'ils sont dans la fenêtre (avant enregistrement) */
function crTypesLus() {
  return [...document.querySelectorAll('#crt-l .cotyp')].map(b => {
    const x = b.querySelector('.crt-x'),
      r = b.querySelector('input[type="radio"]:checked');
    return {
      id: b.dataset.id,
      nom: (b.querySelector('.crt-n').value || '').trim().slice(0, 40) || 'Sans nom',
      coul: x && x.dataset.on ? x.value.toUpperCase() : r ? r.value : '#8A9099'
    };
  });
}
/* une couleur libre choisie : elle devient la couleur du type (les pastilles se décochent) */
document.addEventListener('input', e => {
  if (!e.target.matches('.crt-x')) return;
  e.target.dataset.on = '1';
  e.target
    .closest('.cotyp')
    .querySelectorAll('input[type="radio"]')
    .forEach(r => (r.checked = false));
});
document.addEventListener('change', e => {
  if (!e.target.matches('#crt-l input[type="radio"]')) return;
  const x = e.target.closest('.cotyp').querySelector('.crt-x');
  if (x) delete x.dataset.on;
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'crt-form') {
    e.preventDefault();
    const l = crTypesLus();
    if (l.some(t => crTropProche(t.coul)))
      return toast('Une couleur est trop proche de celle des cours ou des annulations');
    OFFRES.typesCreneau = l;
    closeSheet();
    ofSave('Types de créneaux enregistrés');
    return;
  }
  if (f.id !== 'cr-form') return;
  e.preventDefault();
  const du = $('cr-du').value,
    au = $('cr-au').value,
    jour = $('cr-d').value,
    rep = $('cr-rep').checked,
    jusqua = $('cr-jusqua').value;
  if (!jour || !du || !au) return toast('Date et horaires sont nécessaires');
  if (au <= du) return toast('La fin doit suivre le début');
  if (rep && jusqua && jusqua < jour) return toast('La date de fin doit suivre la date du créneau');
  const l = crListe(),
    c = l.find(x => x.id === f.dataset.id) || { id: crId('c') },
    nouveau = !l.includes(c);
  Object.assign(c, {
    type: $('cr-type').value,
    titre: $('cr-titre').value.trim().slice(0, 60),
    d: jour,
    du,
    au,
    note: $('cr-note').value.trim().slice(0, 300)
  });
  if (rep) {
    c.rep = 'semaine';
    if (jusqua) c.jusqua = jusqua;
    else delete c.jusqua;
  } else {
    delete c.rep;
    delete c.jusqua;
    delete c.sauf;
  }
  // le type choisi existe : on enregistre aussi les types par défaut s'ils n'ont jamais été réglés
  if (!(OFFRES.typesCreneau && OFFRES.typesCreneau.length)) OFFRES.typesCreneau = CR_TYPES_DEF.map(t => ({ ...t }));
  OFFRES.creneaux = nouveau ? l.concat(c) : l;
  closeSheet();
  ofSave(nouveau ? 'Créneau ajouté au planning' : 'Créneau modifié');
});

/* ---------- tournois et animations /Pista des clubs où j'enseigne (demande de Baptiste, 28/11/2026) ----------
   Lus dans les publications du club (« jatour », posées par /Pista), en lecture seule : un toucher ouvre le tournoi.
   De l'heure de début à l'heure de fin réglées dans le tournoi ; affichés seulement (ni réservation bloquée, ni envoi
   dans l'agenda Google de /Dojo, qui ne prend que les séances). */
const CR_PISTA = { id: 'pista', nom: 'Tournoi /Pista', coul: '#8C1D40' };
function crPistaDu(d) {
  const tous = typeof coTournoisPosts === 'function' ? coTournoisPosts() : typeof posts === 'undefined' ? [] : posts;
  return tous
    .filter(
      p =>
        p.kind === 'jatour' &&
        p.ja &&
        p.d &&
        d >= p.d &&
        d <= (p.d2 || p.d) &&
        !p.arch &&
        (!S.coClub || S.coClub === 'all' || !p._club || p._club === S.coClub)
    )
    .map(p => {
      const du = REGLES.hhmmMin(p.ja.time || '') || 9 * 60;
      let au = REGLES.hhmmMin(p.ja.fin || '');
      if (!au || au <= du) au = Math.min(24 * 60 - 1, du + (p.ja.ani ? 180 : 480));
      return {
        c: {
          id: p.id,
          type: 'pista',
          titre: String(p.title || '').replace(/<[^>]*>/g, '') || (p.ja.ani ? 'Animation' : 'Tournoi')
        },
        du,
        au,
        pista: p
      };
    });
}
/* ce que montre le planning : mes créneaux et les tournois /Pista */
const crAffDu = d =>
  crDu(d)
    .concat(crPistaDu(d))
    .sort((a, b) => a.du - b.du);
