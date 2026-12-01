/* /Buvette — app/28-retro.js : l'élève (ou son parent) lit le rétroplanning que son enseignant lui propose dans /Dojo
   et le valide d'un bloc : « J'accepte » ou « Demander une modification » (avec ce qu'il veut changer).
   - Il ne voit que la version proposée (« pub ») ; le brouillon de l'enseignant ne lui est jamais envoyé (serveur).
   - Sa réponse est le seul champ qu'il écrit (« rep », version comprise) ; le serveur en déduit l'état (accepté,
     modification demandée) et prévient l'enseignant. Une nouvelle version de l'enseignant redemande la validation.
   - Rangé dans Moi > Mon suivi, en tête ; la notification ouvre la vue (#/retro/<id>).
   Frise, objectifs et tournois : club/retro.js (communs avec /Dojo). Ce fichier n'est chargé que par index.html. */
TITLES.retro = () => ['Rétroplanning', 'Mon suivi'];
/* rétroplannings proposés à moi ou à mes enfants, le plus récent d'abord */
const rtMiens = () =>
  RETROS.filter(r => r.pub && [ME()].concat((M[ME()] && M[ME()].kids) || []).includes(r.to)).sort((a, b) =>
    String(b.pub.debut || '').localeCompare(String(a.pub.debut || ''))
  );
const rtAValider = r => r.etat === 'propose' && !rtRepCourante(r);
const rtJourFr = at => (at ? new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '');
/* état vu par l'élève : sa réponse à la version en cours, sinon « à valider » */
function rtStatut(r) {
  const rep = rtRepCourante(r) ? r.rep : null;
  if (rep && rep.etat === 'ok') return ['accepte', 'Accepté'];
  if (rep && rep.etat === 'modif') return ['modif', 'Modification demandée'];
  return ['propose', 'À valider'];
}
/* tête de Mon suivi : une ligne par rétroplanning */
function rtCartes() {
  return rtMiens()
    .map(r => {
      const [cls, txt] = rtStatut(r),
        pour = r.to === ME() ? '' : ' · ' + first(r.to);
      return `<button class="item" data-a="open" data-v="retro" data-id="${esc(r.id)}"><span class="tile">${ic('retro')}</span><span class="grow"><span class="nm">${esc(r.pub.titre || 'Rétroplanning')}</span><br><span class="muted small">${esc(rtPeriode(r.pub.debut, r.pub.fin))} · ${esc(name(r.coach || r.by))}${esc(pour)}</span></span><span class="rtet ${cls}">${txt}</span></button>`;
    })
    .join('');
}
const rtPersoBase = persoBody;
persoBody = () => {
  const c = rtCartes();
  return c
    ? `<span class="kicker">Rétroplanning</span>${c}<span class="kicker">Suivi</span>` + rtPersoBase()
    : rtPersoBase();
};
V.retro = () => {
  const r = RETROS.find(x => x.id === view().id && x.pub);
  if (!r)
    return `<div class="pad">${empty('retro', 'Rétroplanning introuvable', 'Ton enseignant l’a peut-être retiré.')}</div>`;
  const p = r.pub,
    [cls, txt] = rtStatut(r),
    rep = rtRepCourante(r) ? r.rep : null;
  const bas = rtAValider(r)
    ? `<div class="rtact"><button class="btn" data-a="rtOk" data-id="${esc(r.id)}">${ic('check')}J’accepte</button><button class="btn ghost" data-a="rtModif" data-id="${esc(r.id)}">${ic('chat')}Demander une modification</button><span class="note">${r.v > 1 ? `Version ${r.v} : ton enseignant a modifié le plan.` : 'Ton enseignant attend ta réponse.'}</span></div>`
    : rep && rep.etat === 'ok'
      ? `<div class="rtact"><span class="note">Tu as accepté la version ${r.v} le ${esc(rtJourFr(rep.at))}.</span></div>`
      : `<div class="rtsb alerte"><h4 class="rth">${ic('chat')}Modification demandée le ${esc(rtJourFr(rep && rep.at))}</h4><p style="margin:0;white-space:pre-wrap">${esc((rep && rep.txt) || '')}</p><span class="muted small">Ton enseignant va te proposer une nouvelle version.</span></div>`;
  return `<div class="pad"><div class="rtbox"><div class="rthd"><div class="grow"><div class="rtti">${esc(p.titre || 'Rétroplanning')}</div><span class="muted small">${esc(rtPeriode(p.debut, p.fin))} · proposé par ${esc(name(r.coach || r.by))}${r.to === ME() ? '' : ' pour ' + esc(first(r.to))}</span></div><span class="rtet ${cls}">${txt}</span></div>${rtFrise(p)}${rtLegende()}${rtDetails(p, false)}${bas}</div></div>`;
};
/* réponse : le seul champ écrit par l'élève ; l'état suit côté serveur */
function rtRepondre(id, etat, txt) {
  const r = RETROS.find(x => x.id === id);
  if (!r || !rtAValider(r)) return;
  r.rep = { etat, v: r.v, by: r.to, at: Date.now(), txt: txt || '' };
  closeSheet();
  render(true);
  toast(etat === 'ok' ? 'Rétroplanning accepté' : 'Demande envoyée à ton enseignant');
}
A.rtOk = d => rtRepondre(d.id, 'ok');
A.rtModif = d =>
  sheet(
    'Demander une modification',
    `<form id="rt-rep" data-id="${esc(d.id)}" class="pad"><label>Qu’aimerais-tu changer ?<textarea id="rt-rep-txt" required maxlength="600" rows="5" placeholder="Un tournoi à ajouter, un objectif à revoir, des dates…"></textarea></label><button class="btn full">${ic('send')}Envoyer à mon enseignant</button></form>`
  );
document.addEventListener('submit', e => {
  if (e.target.id !== 'rt-rep') return;
  e.preventDefault();
  const t = ($('rt-rep-txt').value || '').trim();
  if (!t) return toast('Dis ce que tu veux changer');
  rtRepondre(e.target.dataset.id, 'modif', t);
});
/* démo /Buvette : la même saison qu'Inès reçoit dans la démo /Dojo, proposée au compte de démonstration */
if (!RETROS.length) {
  const an = new Date().getFullYear() - (new Date().getMonth() < 8 ? 1 : 0),
    a1 = an + 1,
    p = {
      titre: 'Saison ' + an + '–' + a1,
      debut: an + '-09-01',
      fin: a1 + '-08-31',
      mesos: [
        {
          id: 'm1',
          nom: 'Reprise',
          debut: an + '-09-01',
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
      ]
    };
  RETROS.push(
    Object.assign(
      {
        id: 'retro-demo',
        to: ME(),
        by: 'sarah',
        coach: 'sarah',
        at: Date.now(),
        etat: 'propose',
        v: 1,
        pub: JSON.parse(JSON.stringify(p))
      },
      p
    )
  );
}
