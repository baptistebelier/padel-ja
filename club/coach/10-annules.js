/* /Dojo — coach/10-annules.js : la liste des cours annulés (demande de Baptiste du 28/11/2026).
   Tous les cours annulés de mes groupes et cours ponctuels, du plus proche au plus ancien ; on en sélectionne un,
   plusieurs ou tous, puis on les rétablit (élèves et parents prévenus, comme « Rétablir le cours ») ou on les supprime
   définitivement (comme « Supprimer » d'une séance : personne n'est prévenu).
   Même motif de sélection que les paiements et les formules (.cosbar, .cosel, .cochk). */
const coAnnId = (g, d) => g.id + '|' + (g._club || '') + '|' + d;
/* les cours annulés : [{ g, d, id }] — à venir d'abord (du plus proche au plus lointain), puis les passés */
function coAnnules() {
  const l = [];
  GROUPS.filter(g => g.type === 'train' && (!S.coClub || S.coClub === 'all' || (g._club || '') === S.coClub)).forEach(
    g => (g.cancel || []).forEach(d => l.push({ g, d, id: coAnnId(g, d) }))
  );
  const avenir = l.filter(x => x.d >= TODAY).sort((a, b) => a.d.localeCompare(b.d)),
    passes = l.filter(x => x.d < TODAY).sort((a, b) => b.d.localeCompare(a.d));
  return avenir.concat(passes);
}
function coAnnulesView() {
  const l = coAnnules(),
    ids = l.map(x => x.id),
    pick = (S.coAnnPick = (S.coAnnPick || []).filter(id => ids.includes(id))),
    tout = l.length && pick.length === l.length;
  if (!l.length)
    return `<div class="pad"><div class="card"><div class="etat-vide">${ic('check')}<b>Aucun cours annulé</b><span>Les cours que tu annules depuis une séance apparaissent ici : tu peux les rétablir ou les supprimer ensemble.</span><button class="btn ghost" data-a="tab" data-t="planning">${ic('cal')}Voir le planning</button></div></div></div>`;
  const ligne = x =>
    `<button class="item cosel" data-a="coAnnPick" data-id="${esc(x.id)}" aria-pressed="${pick.includes(x.id)}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">${esc(x.g.name)}</span><br><span class="co-list-tags"><span class="tag">${DAYS[coDow(x.d)]} ${fmtD(x.d)}</span><span class="tag">${esc(hAt(x.g, x.d))}</span>${x.d < TODAY ? '<span class="tag">Passé</span>' : ''}${(x.g.mem || []).length ? `<span class="tag">${plural(x.g.mem.length, 'élève')}</span>` : ''}</span></span></button>`;
  const avenir = l.filter(x => x.d >= TODAY),
    passes = l.filter(x => x.d < TODAY);
  return `<div class="pad"><div class="card cosbar"><button class="item cosel" data-a="coAnnAll" aria-pressed="${!!tout}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">Tout sélectionner</span><br><span class="muted small">${pick.length ? plural(pick.length, 'cours sélectionné', 'cours sélectionnés') : 'Touche les cours à rétablir ou à supprimer'}</span></span></button><div class="cotools"><button class="btn sm grow" data-a="coAnnRetablir" ${pick.length ? '' : 'disabled'}>${ic('undo')}Rétablir</button><button class="btn sm ghost grow" data-a="coAnnSuppr" ${pick.length ? '' : 'disabled'}>${ic('trash')}Supprimer définitivement</button></div></div>${avenir.length ? hd('À venir · ' + avenir.length) + list(avenir.map(ligne).join('')) : ''}${passes.length ? hd('Passés · ' + passes.length) + list(passes.map(ligne).join('')) : ''}</div>`;
}
V.coannules = coAnnulesView;
TITLES.coannules = () => ['Cours annulés', 'Planning'];
const coAnnChoisis = () => coAnnules().filter(x => (S.coAnnPick || []).includes(x.id));
Object.assign(A, {
  coAnnFermer() {
    closeSheet();
  },
  coAnnPick(d) {
    const l = (S.coAnnPick = S.coAnnPick || []),
      i = l.indexOf(d.id);
    if (i >= 0) l.splice(i, 1);
    else l.push(d.id);
    render(true);
  },
  coAnnAll() {
    const ids = coAnnules().map(x => x.id);
    S.coAnnPick = (S.coAnnPick || []).length === ids.length ? [] : ids;
    render(true);
  },
  /* rétablir : comme « Rétablir le cours », une notification par groupe (pas une par date) */
  coAnnRetablir() {
    const l = coAnnChoisis();
    if (!l.length) return;
    const parGroupe = new Map();
    l.forEach(x => {
      x.g.cancel = (x.g.cancel || []).filter(d => d !== x.d);
      parGroupe.set(x.g, (parGroupe.get(x.g) || []).concat(x.d));
    });
    parGroupe.forEach((dates, g) =>
      NOTIFS.unshift({
        by: g.coach,
        txt: `${g.name} : ${dates.length > 1 ? plural(dates.length, 'cours rétabli', 'cours rétablis') + ' (' + dates.map(d => fmtD(d)).join(', ') + ')' : 'cours du ' + fmtD(dates[0]) + ' rétabli'}`,
        t: "À l'instant",
        n: 1,
        go: { v: 'agenda', ag: 'cours' },
        to: (g.mem || []).slice()
      })
    );
    S.coAnnPick = [];
    render(true);
    toast(`${plural(l.length, 'cours rétabli', 'cours rétablis')} · élèves et parents notifiés`);
  },
  coAnnSuppr() {
    const l = coAnnChoisis();
    if (!l.length) return;
    sheet(
      'Supprimer définitivement',
      `<div class="body"><p><b>${plural(l.length, 'cours annulé', 'cours annulés')}</b> ${l.length > 1 ? 'seront supprimés' : 'sera supprimé'} : ${l.length > 1 ? 'ils disparaissent' : 'il disparaît'} du planning, de l'Agenda et de l'École. <b>Personne n'est prévenu.</b></p><p class="muted small">Ça ne se défait pas.</p><button class="btn full hot" data-a="coAnnSupprOk">${ic('trash')}Supprimer ${l.length > 1 ? 'ces ' + l.length + ' cours' : 'ce cours'}</button><button class="btn full ghost" data-a="coAnnFermer">Garder</button></div>`
    );
  },
  coAnnSupprOk() {
    const l = coAnnChoisis();
    closeSheet();
    // même effet que « Supprimer » sur chaque séance (A.delCourseOk), sans rouvrir de fenêtre à chaque fois
    l.forEach(x => A.delCourseOk({ id: x.g.id, d: x.d }));
    S.coAnnPick = [];
    render(true);
    toast(`${plural(l.length, 'cours supprimé', 'cours supprimés')} · personne n'a été prévenu`);
  }
});
/* accès depuis le planning : une ligne « Cours annulés » sous la grille, seulement s'il y en a */
const coPlanAnn = V.planning;
V.planning = (...a) => {
  const h = coPlanAnn(...a),
    n = coAnnules().length;
  if (!n) return h;
  const lien = `<button class="card item coannl" data-a="open" data-v="coannules">${ic('ban')}<span class="grow"><span class="nm">Cours annulés</span><br><span class="muted small">Rétablir ou supprimer, un par un ou tous ensemble</span></span><span class="cnt">${n}</span></button>`,
    i = h.lastIndexOf('</div>');
  return i < 0 ? h + lien : h.slice(0, i) + lien + h.slice(i);
};
