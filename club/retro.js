/* retro.js — rétroplanning d'un élève, partagé par /Dojo (coach/12-retro.js : l'enseignant le construit) et /Buvette
   (app/28-retro.js : l'élève le lit et le valide). Règles tranchées par Baptiste le 01/12/2026 :
   - un rétroplanning par élève et par saison, collection « retro » (serveur : lib/ramclub.js, test/retro.test.js) ;
   - macrocycle = la saison (début, fin) ; mésocycles posés sur une frise ; microcycles = les semaines, calculées ;
   - objectifs techniques, tactiques, de performance ; tournois de préparation ou de performance ;
   - l'enseignant propose (copie figée « pub », version « v ») ; l'élève accepte ou demande une modification (« rep ») ;
     une nouvelle proposition relance la validation. L'élève ne voit jamais les champs de travail, seulement « pub ».
   Ici : ce que les deux applis affichent pareil (frise, objectifs, tournois, état). */
I.retro = '<path d="M3 6h7M3 12h12M3 18h18"/><path d="M10 4v4M15 10v4M21 16v4"/>';
const RT_TYPES = [
  ['tech', 'Techniques'],
  ['tact', 'Tactiques'],
  ['perf', 'Performance']
];
const RT_ETATS = {
  brouillon: 'Brouillon',
  propose: 'Proposé, en attente',
  accepte: 'Accepté',
  modif: 'Modification demandée'
};
const rtEtat = r => RT_ETATS[(r && r.etat) || 'brouillon'] || 'Brouillon';
/* le contenu proposé à l'élève, figé à chaque proposition */
const rtCopie = r =>
  JSON.parse(
    JSON.stringify({
      titre: r.titre || '',
      debut: r.debut,
      fin: r.fin,
      mesos: r.mesos || [],
      objectifs: r.objectifs || [],
      tournois: r.tournois || []
    })
  );
const rtJour = iso => new Date(iso + 'T12:00:00');
const rtIso = d =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const rtFr = (iso, o) => (iso ? rtJour(iso).toLocaleDateString('fr-FR', o || { day: 'numeric', month: 'short' }) : '');
const rtPeriode = (a, b) => `${rtFr(a)} → ${rtFr(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
/* microcycles : les semaines (lundi) qui couvrent la saison */
function rtSemaines(debut, fin) {
  const d = rtJour(debut),
    f = rtJour(fin),
    out = [];
  if (isNaN(d) || isNaN(f) || d > f) return out;
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  while (d <= f && out.length < 120) {
    out.push(rtIso(d));
    d.setDate(d.getDate() + 7);
  }
  return out;
}
/* frise : une colonne par semaine, mésocycles en bandes, tournois en repères, trait « aujourd'hui ».
   act : action à poser sur les bandes et repères (édition dans /Dojo), sinon simple lecture. */
function rtFrise(p, act) {
  const sem = rtSemaines(p.debut, p.fin);
  if (!sem.length) return '';
  const col = iso => Math.max(0, Math.min(sem.length - 1, Math.floor((rtJour(iso) - rtJour(sem[0])) / 604800000))) + 1,
    btn = (kind, x, cls, inner, pos) =>
      act
        ? `<button class="${cls}" style="${pos}" data-a="${act}" data-kind="${kind}" data-id="${esc(x.id)}" title="${esc(x.nom)}">${inner}</button>`
        : `<span class="${cls}" style="${pos}" title="${esc(x.nom)}">${inner}</span>`;
  const mois = sem
      .map(
        (s, i) =>
          `<span>${i === 0 || s.slice(5, 7) !== sem[i - 1].slice(5, 7) ? esc(rtFr(s, { month: 'short' })) : ''}</span>`
      )
      .join(''),
    num = sem
      .map(
        (s, i) =>
          `<span${TODAY >= s && TODAY < rtIso(new Date(rtJour(s).getTime() + 604800000)) ? ' class="on"' : ''}>S${i + 1}</span>`
      )
      .join(''),
    bandes = (p.mesos || [])
      .slice()
      .sort((a, b) => String(a.debut).localeCompare(String(b.debut)))
      .map(
        m =>
          `<div class="rtfr-l">${btn('mesos', m, 'rtfr-b e-' + esc(m.coul || 'rose'), esc(m.nom), `grid-column:${col(m.debut)}/${col(m.fin) + 1}`)}</div>`
      )
      .join(''),
    tours = (p.tournois || []).length
      ? `<div class="rtfr-l rtfr-t">${p.tournois
          .map(t =>
            btn(
              'tournois',
              t,
              'rtfr-m' + (t.type === 'perf' ? ' rtperf' : ''),
              ic('trophy'),
              `grid-column:${col(t.date)}`
            )
          )
          .join('')}</div>`
      : '',
    auj =
      TODAY >= p.debut && TODAY <= p.fin
        ? `<i class="rtfr-auj" style="--p:${col(TODAY) - 1}" aria-hidden="true"></i>`
        : '';
  return `<div class="rtfr" role="img" aria-label="Frise de la saison, ${sem.length} semaines"><div class="rtfr-in" style="--n:${sem.length}"><div class="rtfr-l rtfr-mo">${mois}</div><div class="rtfr-l rtfr-se">${num}</div>${bandes || '<div class="rtfr-l rtfr-vide">Aucun mésocycle pour l’instant</div>'}${tours}${auj}</div></div>`;
}
/* légende des tournois sous la frise */
const rtLegende = () =>
  `<div class="rtleg"><span><span class="rtfr-m rtperf">${ic('trophy')}</span>Performance</span><span><span class="rtfr-m">${ic('trophy')}</span>Préparation</span></div>`;
/* sous-boîtes en lecture : mésocycles (but), objectifs par type, tournois par date */
function rtDetails(p, edit) {
  const ligne = (kind, x, titre, sous) =>
    edit
      ? `<button class="rtli" data-a="rtEdit" data-kind="${kind}" data-id="${esc(x.id)}"><span class="grow"><b>${esc(titre)}</b>${sous ? `<br><span class="muted small">${esc(sous)}</span>` : ''}</span>${ic('edit')}</button>`
      : `<div class="rtli"><span class="grow"><b>${esc(titre)}</b>${sous ? `<br><span class="muted small">${esc(sous)}</span>` : ''}</span></div>`;
  const ajout = (kind, txt, extra) =>
    edit
      ? `<button class="btn ghost sm" data-a="rtEdit" data-kind="${kind}"${extra || ''}>${ic('plus')}${txt}</button>`
      : '';
  const nomMeso = id => ((p.mesos || []).find(m => m.id === id) || {}).nom || '';
  const mesos = (p.mesos || []).slice().sort((a, b) => String(a.debut).localeCompare(String(b.debut)));
  const tours = (p.tournois || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const vide = t => `<p class="muted small rtvide">${t}</p>`;
  return (
    `<div class="rtsb"><h4 class="rth">${ic('retro')}Mésocycles</h4>${mesos.map(m => ligne('mesos', m, m.nom, rtPeriode(m.debut, m.fin) + (m.but ? ' · ' + m.but : ''))).join('') || vide('Aucun mésocycle.')}${ajout('mesos', 'Ajouter un mésocycle')}</div>` +
    `<div class="rtsb"><h4 class="rth">${ic('flag')}Objectifs</h4>${RT_TYPES.map(([k, n]) => {
      const l = (p.objectifs || []).filter(o => o.type === k);
      return `<div class="rtgr"><span class="rtgt">${n}</span>${l.map(o => ligne('objectifs', o, o.txt, nomMeso(o.meso))).join('') || vide('Aucun objectif.')}${ajout('objectifs', 'Ajouter', ` data-type="${k}"`)}</div>`;
    }).join('')}</div>` +
    `<div class="rtsb"><h4 class="rth">${ic('trophy')}Tournois</h4>${tours.map(t => ligne('tournois', t, t.nom, [rtFr(t.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), t.lieu, t.type === 'perf' ? 'Performance' : 'Préparation'].filter(Boolean).join(' · '))).join('') || vide('Aucun tournoi.')}${ajout('tournois', 'Ajouter un tournoi')}</div>`
  );
}
/* rétroplannings d'un élève, le plus récent d'abord */
const rtDe = id =>
  RETROS.filter(r => r.to === id).sort((a, b) => String(b.debut || '').localeCompare(String(a.debut || '')));
/* la réponse de l'élève porte-t-elle sur la version proposée ? */
const rtRepCourante = r => !!(r && r.rep && r.rep.v === r.v);
/* la frise s'ouvre sur la semaine en cours (une fois par frise affichée) */
if (typeof MutationObserver !== 'undefined')
  new MutationObserver(() => {
    document.querySelectorAll('.rtfr:not([data-vu])').forEach(f => {
      f.dataset.vu = '1';
      const a = f.querySelector('.rtfr-auj');
      if (a) f.scrollLeft = Math.max(0, a.offsetLeft - f.clientWidth / 3);
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
