/* /Dojo — coach/12-retro.js : l'enseignant construit le rétroplanning d'un élève (fiche élève, intercalaire « Saison »).
   Frise, objectifs, tournois et état sont dans club/retro.js (partagé avec /Buvette, où l'élève valide).
   - Créer : titre et dates (par défaut la saison sportive en cours, 1er septembre → 31 août).
   - Mésocycles, objectifs, tournois : ajout, modification, suppression dans un panneau.
   - Tournois : choisis parmi les tournois /Pista et internes publiés dans le club pendant la saison, ou saisis à la main.
   - « Proposer à l'élève » fige une copie (pub), passe la version (v) et l'état à « propose » : l'élève est prévenu
     (lib/pushnotif.js). Tant que le travail diffère de la copie, le bouton « Proposer la nouvelle version » revient.
   Un rétroplanning : { id, to, by, coach, at, titre, debut, fin, mesos, objectifs, tournois, etat, v, pub, rep }. */
const rtId = () => 'rt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const rtOpt = (v, label, choisi) =>
  `<option value="${esc(v)}"${v === choisi ? ' selected' : ''}>${esc(label)}</option>`;
const rtCourant = () => RETROS.find(r => r.id === S.rtId);
const rtSaison = () => {
  const an = new Date().getFullYear() - (new Date().getMonth() < 8 ? 1 : 0);
  return { an, debut: an + '-09-01', fin: an + 1 + '-08-31' };
};
/* corps de l'intercalaire Saison */
function retroVue(id) {
  const l = rtDe(id),
    r = l[0];
  S.rtId = r ? r.id : null;
  if (!r)
    return `<div class="etat-vide">${ic('retro')}<b>Pas encore de rétroplanning</b><span>Pose la saison de ${esc(svName(id).split(' ')[0])} : mésocycles, objectifs techniques, tactiques et de performance, tournois. Tu le proposes ensuite à l’élève, qui le valide dans /Buvette.</span><button class="btn" data-a="rtCreer" data-id="${esc(id)}">${ic('plus')}Créer le rétroplanning</button></div>`;
  const change = !r.pub || JSON.stringify(rtCopie(r)) !== JSON.stringify(r.pub),
    rep = rtRepCourante(r) ? r.rep : null;
  const demande =
    r.etat === 'modif' && rep
      ? `<div class="rtsb alerte"><h4 class="rth">${ic('chat')}Demande de l’élève · ${esc(rtFr(new Date(rep.at).toISOString().slice(0, 10), { day: 'numeric', month: 'long' }))}</h4><p style="margin:0;white-space:pre-wrap">${esc(rep.txt || '')}</p></div>`
      : '';
  const action = change
    ? `<div class="rtact"><button class="btn" data-a="rtProposer">${ic('send')}${r.pub ? 'Proposer la nouvelle version' : 'Proposer à l’élève'}</button><span class="note">${r.pub ? `L’élève voit la version ${r.v} ; tes changements lui seront proposés.` : 'L’élève ne voit rien tant que tu ne l’as pas proposé.'}</span></div>`
    : `<div class="rtact"><span class="note">Version ${r.v} proposée${rep && rep.etat === 'ok' ? ', acceptée le ' + esc(rtFr(new Date(rep.at).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })) : ''}.</span></div>`;
  const passees =
    l.length > 1
      ? `<details class="rtpasse"><summary>Saisons passées (${l.length - 1})</summary>${l
          .slice(1)
          .map(
            x =>
              `<div class="rtsb"><b>${esc(x.titre)}</b><span class="muted small">${esc(rtPeriode(x.debut, x.fin))} · ${rtEtat(x)}</span>${rtFrise(x)}</div>`
          )
          .join('')}</details>`
      : '';
  return `<div class="rtbox"><div class="rthd"><div class="grow"><div class="rtti">${esc(r.titre)}</div><span class="muted small">${esc(rtPeriode(r.debut, r.fin))} · ${rtSemaines(r.debut, r.fin).length} semaines</span></div><span class="rtet ${esc(r.etat || 'brouillon')}">${rtEtat(r)}</span><button class="ib" data-a="rtEdit" data-kind="saison" aria-label="Modifier le titre et les dates">${ic('edit')}</button></div>${demande}${rtFrise(r, 'rtEdit')}${rtLegende()}${rtDetails(r, true)}${action}${passees}</div>`;
}
/* panneau : saison (création ou dates), mésocycle, objectif, tournoi */
function rtSaisonForm(r, eleve) {
  const d = r || Object.assign({ titre: 'Saison ' + rtSaison().an + '–' + (rtSaison().an + 1) }, rtSaison());
  return `<form id="rt-form" data-kind="saison" data-eleve="${esc(eleve || '')}" class="pad tbform"><label>Titre<input id="rt-titre" required maxlength="80" value="${esc(d.titre || '')}"></label><label>Début<input id="rt-debut" type="date" required value="${esc(d.debut)}"></label><label>Fin<input id="rt-fin" type="date" required value="${esc(d.fin)}"></label><button class="btn full">${r ? 'Enregistrer' : 'Créer'}</button>${r ? `<button type="button" class="btn ghost full" data-a="rtSupprimer" data-kind="saison">Supprimer ce rétroplanning</button>` : ''}</form>`;
}
A.rtCreer = d => sheet('Créer le rétroplanning', rtSaisonForm(null, d.id));
A.rtEdit = d => {
  const r = rtCourant();
  if (!r) return;
  const k = d.kind;
  if (k === 'saison') return sheet('Saison', rtSaisonForm(r));
  const x = (r[k] || []).find(y => y.id === d.id) || {},
    date = (id, val) =>
      `<input id="${id}" type="date" required min="${esc(r.debut)}" max="${esc(r.fin)}" value="${esc(val || (TODAY >= r.debut && TODAY <= r.fin ? TODAY : r.debut))}">`;
  let champs = '';
  if (k === 'mesos')
    champs = `<label>Nom<input id="rt-nom" required maxlength="40" value="${esc(x.nom || '')}" placeholder="Reprise, Développement, Compétition…"></label><div class="row" style="gap:8px"><label class="grow">Début${date('rt-debut', x.debut)}</label><label class="grow">Fin${date('rt-fin', x.fin)}</label></div><label>Couleur<select id="rt-coul">${TB_ETQ.map(([v, n]) => rtOpt(v, n, x.coul || 'bleu')).join('')}</select></label><label>But<textarea id="rt-but" maxlength="300" rows="3">${esc(x.but || '')}</textarea></label>`;
  else if (k === 'objectifs')
    champs = `<label>Objectif<textarea id="rt-txt" required maxlength="300" rows="3">${esc(x.txt || '')}</textarea></label><label>Type<select id="rt-type">${RT_TYPES.map(([v, n]) => rtOpt(v, n, x.type || d.type || 'tech')).join('')}</select></label><label>Mésocycle<select id="rt-meso">${rtOpt('', 'Toute la saison', x.meso || '')}${(r.mesos || []).map(m => rtOpt(m.id, m.nom, x.meso)).join('')}</select></label>`;
  else {
    const connus = (typeof coTournoisPosts === 'function' ? coTournoisPosts() : posts)
      .filter(p => (p.kind === 'jatour' || p.kind === 'jaint') && !p.arch && p.d >= r.debut && p.d <= r.fin)
      .sort((a, b) => String(a.d).localeCompare(String(b.d)));
    champs = `${connus.length ? `<label>Tournoi du club<select id="rt-source">${rtOpt('', 'Autre tournoi (saisie libre)', '')}${connus.map(p => rtOpt(p.id, (p.title || 'Tournoi') + ' · ' + rtFr(p.d), (x.src || '').split(':').slice(1).join(':'))).join('')}</select></label>` : ''}<label>Nom<input id="rt-nom" maxlength="80" value="${esc(x.nom || '')}"></label><div class="row" style="gap:8px"><label class="grow">Date${date('rt-date', x.date)}</label><label class="grow">Lieu<input id="rt-lieu" maxlength="60" value="${esc(x.lieu || '')}"></label></div><label>Type<select id="rt-type">${rtOpt('prepa', 'Préparation', x.type || 'prepa')}${rtOpt('perf', 'Performance', x.type)}</select></label>`;
  }
  sheet(
    { mesos: 'Mésocycle', objectifs: 'Objectif', tournois: 'Tournoi' }[k],
    `<form id="rt-form" data-kind="${k}" data-id="${esc(x.id || '')}" class="pad tbform">${champs}<button class="btn full">Enregistrer</button>${x.id ? `<button type="button" class="btn ghost full" data-a="rtSupprimer" data-kind="${k}" data-id="${esc(x.id)}">Supprimer</button>` : ''}</form>`
  );
};
A.rtSupprimer = d => {
  const r = rtCourant();
  if (!r) return;
  if (d.kind === 'saison') {
    if (!confirm('Supprimer ce rétroplanning ? L’élève ne le verra plus.')) return;
    RETROS.splice(RETROS.indexOf(r), 1);
  } else {
    r[d.kind] = (r[d.kind] || []).filter(x => x.id !== d.id);
    if (d.kind === 'mesos') (r.objectifs || []).forEach(o => o.meso === d.id && (o.meso = ''));
  }
  closeSheet();
  render(true);
};
A.rtProposer = () => {
  const r = rtCourant();
  if (!r) return;
  Object.assign(r, { pub: rtCopie(r), v: (r.v || 0) + 1, etat: 'propose', coach: ME(), at: Date.now() });
  render(true);
  toast('Proposé à l’élève');
};
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id !== 'rt-form') return;
  e.preventDefault();
  const v = id => ($(id) ? $(id).value.trim() : ''),
    k = f.dataset.kind;
  if (k === 'saison' || k === 'mesos') {
    if (v('rt-debut') > v('rt-fin')) return toast('La fin doit venir après le début');
  }
  if (k === 'saison') {
    let r = f.dataset.eleve ? null : rtCourant();
    if (!r) {
      r = {
        id: rtId(),
        to: f.dataset.eleve,
        by: ME(),
        coach: ME(),
        at: Date.now(),
        mesos: [],
        objectifs: [],
        tournois: [],
        etat: 'brouillon',
        v: 0
      };
      RETROS.push(r);
    }
    Object.assign(r, { titre: v('rt-titre'), debut: v('rt-debut'), fin: v('rt-fin') });
    S.rtId = r.id;
  } else {
    const r = rtCourant();
    if (!r) return;
    r[k] = r[k] || [];
    const x = r[k].find(a => a.id === f.dataset.id) || { id: rtId() };
    if (k === 'mesos')
      Object.assign(x, {
        nom: v('rt-nom'),
        debut: v('rt-debut'),
        fin: v('rt-fin'),
        coul: v('rt-coul'),
        but: v('rt-but')
      });
    else if (k === 'objectifs') Object.assign(x, { txt: v('rt-txt'), type: v('rt-type'), meso: v('rt-meso') });
    else {
      const p =
        v('rt-source') &&
        (typeof coTournoisPosts === 'function' ? coTournoisPosts() : posts).find(p => p.id === v('rt-source'));
      Object.assign(x, {
        nom: p ? p.title || 'Tournoi' : v('rt-nom'),
        date: p ? p.d : v('rt-date'),
        lieu: p ? p.place || p.loc || '' : v('rt-lieu'),
        type: v('rt-type'),
        src: p ? (p.kind === 'jatour' ? 'pista:' : 'club:') + p.id : ''
      });
      if (!x.nom) return toast('Indique le nom du tournoi');
    }
    if (!r[k].includes(x)) r[k].push(x);
  }
  closeSheet();
  render(true);
});
/* démo : la saison d'Inès, proposée et en attente de sa réponse */
if (!RETROS.length) {
  const { an, debut, fin } = rtSaison(),
    a1 = an + 1;
  const ex = {
    id: 'retro-demo',
    to: 'ines',
    by: 'sarah',
    coach: 'sarah',
    at: Date.now(),
    titre: 'Saison ' + an + '–' + a1,
    debut,
    fin,
    mesos: [
      {
        id: 'm1',
        nom: 'Reprise',
        debut,
        fin: an + '-11-30',
        coul: 'bleu',
        but: 'Retrouver les repères et le volume de jeu'
      },
      {
        id: 'm2',
        nom: 'Développement',
        debut: an + '-12-01',
        fin: a1 + '-03-31',
        coul: 'vert',
        but: 'Construire le jeu au filet'
      },
      {
        id: 'm3',
        nom: 'Compétition',
        debut: a1 + '-04-01',
        fin: a1 + '-06-30',
        coul: 'rose',
        but: 'Enchaîner les tournois'
      }
    ],
    objectifs: [
      { id: 'o1', type: 'tech', txt: 'Régulariser le service (7 sur 10 dans la zone)', meso: 'm1' },
      { id: 'o2', type: 'tech', txt: 'Volée basse de revers sous pression', meso: 'm2' },
      { id: 'o3', type: 'tact', txt: 'Monter au filet après une bandeja', meso: 'm2' },
      { id: 'o4', type: 'tact', txt: 'Jouer le centre en défense', meso: '' },
      { id: 'o5', type: 'perf', txt: 'Disputer trois tournois P250', meso: 'm3' },
      { id: 'o6', type: 'perf', txt: 'Atteindre les quarts de finale en P250', meso: 'm3' }
    ],
    tournois: [
      { id: 't1', nom: 'Open d’automne', date: an + '-11-15', lieu: 'Brive', type: 'prepa', src: '' },
      { id: 't2', nom: 'Tournoi de printemps', date: a1 + '-04-12', lieu: 'Tulle', type: 'prepa', src: '' },
      { id: 't3', nom: 'P250 de fin de saison', date: a1 + '-06-14', lieu: 'Brive', type: 'perf', src: '' }
    ],
    etat: 'propose',
    v: 1
  };
  ex.pub = rtCopie(ex);
  RETROS.push(ex);
}
