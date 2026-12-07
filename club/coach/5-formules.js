/* /Dojo — coach/5-formules.js : formules, packs et abonnements de l'enseignant, et ce que chaque élève a acheté.
   Les formules sont rangées sur le compte /RAM de l'enseignant (lib/formules.js, /api/coach/formules), les mêmes dans
   tous ses clubs ; elles s'affichent sur sa fiche enseignant de /Buvette et serviront à la prise de rendez-vous.
   Un achat (formule à la séance, pack ou abonnement) est noté dans la fiche de l'élève (e.achats) : les séances
   d'un pack se décomptent toutes seules avec les séances où l'élève est venu, de la même durée et du même format. */
/* formules de démonstration ; remplacées par celles du compte au démarrage */
const OFFRES = {
  formules: [
    { id: 'f1', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 60, prix: 35, par: 'seance' },
    { id: 'f2', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 90, prix: 50, par: 'seance' },
    { id: 'f3', nom: 'Cours duo', sport: 'Padel', joueurs: 2, duree: 60, prix: 30, par: 'personne' },
    { id: 'f4', nom: 'Collectif à 4', sport: 'Padel', joueurs: 4, duree: 90, prix: 25, par: 'personne' }
  ],
  packs: [
    { id: 'p1', formule: 'f1', nom: 'Pack Découverte', seances: 3, prix: 99 },
    { id: 'p2', formule: 'f1', nom: 'Pack Perfectionnement', seances: 5, prix: 160 }
  ],
  abos: [{ id: 'a1', nom: 'Academy Training', formule: 'f1', periode: 'mois', duree: 6, prix: 120, parMois: 4 }]
};
const PERIODES = ['mois', 'trimestre', '6 mois', 'an'];
/* vendu sur Shopify : la référence (SKU) reconnue à la commande payée, et le lien d'achat montré aux élèves */
const ofVente = (id, x) =>
  O(id + '-sku', 'Référence Shopify (SKU, facultatif)', 'PACK-5', (x && x.sku) || '') +
  O(id + '-url', 'Lien d’achat Shopify (facultatif)', 'https://…', (x && x.url) || '');
const ofVenteLue = id => ({ sku: ($(id + '-sku') || {}).value || '', url: ($(id + '-url') || {}).value || '' });
const eur = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €';
const minTxt = n => (n % 60 ? (n >= 60 ? Math.floor(n / 60) + ' h ' + (n % 60) : n + ' min') : n / 60 + ' h');
const foOf = id => OFFRES.formules.find(f => f.id === id);
const foKind = f => (f.joueurs === 1 ? 'Individuel' : f.joueurs === 2 ? 'Duo' : 'Collectif ' + f.joueurs);
/* prix d'une séance pour l'élève qui l'achète (par personne si la formule est par personne) */
const foSeance = f => (f.par === 'personne' ? f.prix : f.prix);
const foPrice = f =>
  f.par === 'personne' && f.joueurs > 1
    ? `${eur(f.prix)} par personne (${eur(f.prix * f.joueurs)} la séance)`
    : `${eur(f.prix)} la séance${f.joueurs > 1 ? ' (' + eur(f.prix / f.joueurs) + ' par personne)' : ''}`;
const pkPrice = p => `${p.seances} séances · ${eur(p.prix)} (${eur(p.prix / p.seances)} la séance)`;
/* abPer et abEng : ui/13-suivi.js, les mêmes mots que sur la fiche enseignant de /Buvette */
const abPrice = a =>
  `${eur(a.prix)} ${abPer(a)}${abEng(a) ? ' · ' + abEng(a) : ''}${REGLES.parMoisDef(a) ? ' · ' + plural(REGLES.parMoisDef(a), 'séance') + ' par mois' : ''}`;
/* le libellé d'un produit, pour un achat ou une liste */
function ofLabel(t, id) {
  if (t === 'pack') {
    const p = OFFRES.packs.find(x => x.id === id),
      f = p && foOf(p.formule);
    return p
      ? `${p.nom || 'Pack ' + p.seances + ' séances'}${f ? ' · ' + foKind(f) + ' ' + minTxt(f.duree) : ''}`
      : 'Pack';
  }
  if (t === 'abo') {
    const a = OFFRES.abos.find(x => x.id === id) || {};
    return (a.ens ? a.ens + ' · ' : '') + (a.nom || 'Abonnement');
  }
  const f = foOf(id);
  return f ? `${f.nom} · ${minTxt(f.duree)}` : 'Séance';
}

/* ---------- enregistrement : sur le compte /RAM (démonstration : en mémoire) ---------- */
function ofSave(msg) {
  render(true);
  if (!(window.RAM && RAM.user)) return toast((msg || 'Formules modifiées') + ' (démonstration : non enregistrées)');
  fetch('/api/coach/formules', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ formules: OFFRES })
  })
    .then(r => r.json())
    .then(d => {
      // limite de /Dojo gratuit (2 formules) : le message de l'offre, et les formules enregistrées reviennent
      if (d.error && !d.formules) {
        toast(d.error);
        return fetch('/api/coach/formules', { credentials: 'include' })
          .then(r => r.json())
          .then(x => {
            if (x.formules) {
              ['formules', 'packs', 'abos'].forEach(k => (OFFRES[k] = x.formules[k] || []));
              render(true);
            }
          });
      }
      if (d.formules) Object.assign(OFFRES, d.formules);
      render(true);
      toast(msg || 'Formules enregistrées');
    })
    .catch(() => toast('Les formules n’ont pas été enregistrées'));
}
addEventListener('load', () =>
  (window.ramReady || Promise.resolve()).then(() => {
    if (!(window.RAM && RAM.user)) return;
    fetch('/api/coach/formules', { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (!d.formules) return;
        Object.assign(OFFRES, d.formules);
        render(true);
      })
      .catch(() => {});
  })
);

/* ---------- page « Formules et tarifs » (maquette validée le 23/11/2026) ----------
   Chiffres clés, puis deux intercalaires collés à la carte : « À la séance et packs » (les formules à gauche, la
   formule choisie à droite avec ses packs en tableau) et « Abonnements » (chaque abonnement en grille : une ligne
   par formule comprise, une colonne par engagement, une case par variante). */
if (!I.eyeOff)
  I.eyeOff =
    '<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.6 3.3M6.6 7.6C4 9.4 2.5 12 2.5 12s3.5 6 9.5 6a9.7 9.7 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';
/* visible ou non sur la page publique de réservation (masque : true) ; reste utilisable dans /Dojo */
const ofVisChk = (id, x) =>
  `<label class="chk fovischk" for="${id}"><input type="checkbox" id="${id}" class="co-vis"${x && x.masque ? '' : ' checked'}>Visible sur ma page de réservation</label>`;
const ofVisBtn = (t, x) =>
  `<button class="ib fovis${x.masque ? ' off' : ''}" data-a="coVis" data-t="${t}" data-id="${x.id}" aria-pressed="${!x.masque}" aria-label="${x.masque ? 'Masqué sur ta page de réservation : rendre visible' : 'Visible sur ta page de réservation : masquer'}" title="${x.masque ? 'Masqué sur ma page de réservation' : 'Visible sur ma page de réservation'}">${ic(x.masque ? 'eyeOff' : 'eye')}</button>`;
const ofMasqueTag = x => (x.masque ? '<span class="tag fomasq">Masqué</span>' : '');
if (!I.pack) I.pack = '<rect x="4" y="7" width="16" height="13"/><path d="M9 7V4h6v3M4 12h16"/>';
/* les abonnements, une entrée par abonnement : ses variantes (une seule pour un abonnement simple) */
const abGroupes = () => {
  const vus = {};
  return OFFRES.abos
    .filter(a => !a.ens || (vus[a.ens] ? false : (vus[a.ens] = 1)))
    .map(a => (a.ens ? OFFRES.abos.filter(x => x.ens === a.ens) : [a]));
};
const abParCourt = a => '/ ' + (a.periode || 'mois');
const abMoisDe = a => ({ mois: 1, trimestre: 3, '6 mois': 6, an: 12 })[a.periode] || 1;
const abColTxt = a => {
  const e = abEng(a);
  return (
    (e ? e.charAt(0).toUpperCase() + e.slice(1) : 'Sans engagement') + (a.periode !== 'mois' ? ' · ' + abPer(a) : '')
  );
};
const foParTxt = f => (f.par === 'personne' && f.joueurs > 1 ? 'par pers.' : 'la séance');
function coFoSeance(sel) {
  const pk = OFFRES.packs.filter(p => p.formule === sel.id),
    ab = OFFRES.abos.filter(a => a.formule === sel.id),
    u = foSeance(sel),
    rows = pk.map(p => {
      const nom = esc(p.nom || 'Pack ' + p.seances + ' séances'),
        x = p.prix / p.seances,
        r = u > 0 ? Math.round((1 - x / u) * 100) : 0,
        n = (p.ech || []).length;
      return `<tr${p.masque ? ' class="fooff"' : ''}><td><b>${nom}</b>${p.stage ? ' <span class="tag">Stage 7 jours</span>' : ''}${p.validite ? ` <span class="muted small">valable ${p.validite} mois</span>` : ''}</td><td>${p.seances}</td><td>${eur(p.prix)}</td><td class="foacc">${eur(x)}</td><td>${r > 0 ? `<span class="tag">−${r} %</span>` : '—'}</td><td class="muted">${n > 1 ? 'en ' + n + ' fois' : 'en 1 fois'}</td><td>${ofVisBtn('packs', p)}</td><td><button class="ib" data-a="coPkEdit" data-id="${p.id}" aria-label="Modifier ${nom}">${ic('edit')}</button></td></tr>`;
    });
  return `<div class="fod"><div class="fodh"><span class="tile">${ic(sel.joueurs > 1 ? 'users' : 'user')}</span><div class="grow"><h2 class="foh">${esc(sel.nom)}</h2>${ofMasqueTag(sel)}<span class="muted small">${sel.sport} · ${plural(sel.joueurs, 'joueur')} · ${minTxt(sel.duree)}</span></div><div class="fobig"><b>${eur(sel.prix)}</b><span class="muted small">${foParTxt(sel)}${sel.par === 'personne' && sel.joueurs > 1 ? ' · ' + eur(sel.prix * sel.joueurs) + ' la séance' : ''}</span></div>${ofVisBtn('formules', sel)}<button class="ib" data-a="coFoEdit" data-id="${sel.id}" aria-label="Modifier la formule">${ic('edit')}</button></div>${
    rows.length
      ? `<div class="fotw"><table class="fot"><thead><tr><th>Pack</th><th>Séances</th><th>Prix</th><th>La séance</th><th>Remise</th><th>Paiement</th><th>Page</th><th><span class="sr">Modifier</span></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
      : '<p class="muted small">Aucun pack pour cette formule : plusieurs séances à un prix d’ensemble, le prix de la séance se calcule tout seul.</p>'
  }<div class="cotools"><button class="btn sm" data-a="coPkEdit" data-f="${sel.id}">${ic('plus')}Créer un pack de séances</button></div>${ab.length ? `<p class="muted small folien">${ic('cal')}<span>Comprise dans : ${ab.map(a => esc((a.ens ? a.ens + ' · ' : '') + a.nom)).join(', ')}</span></p>` : ''}</div>`;
}
/* un abonnement en grille : lignes = formule comprise (et séances par mois si elles varient), colonnes = engagement */
function coAbGrille(l) {
  const nom = l[0].ens || l[0].nom,
    pms = [...new Set(l.map(a => REGLES.parMoisDef(a)))],
    rk = a => (a.formule || '') + '|' + (pms.length > 1 ? REGLES.parMoisDef(a) : ''),
    ck = a => a.periode + '|' + a.duree,
    rows = [...new Set(l.map(rk))],
    cols = [...new Set(l.map(ck))].sort((x, y) => {
      const a = l.find(v => ck(v) === x),
        b = l.find(v => ck(v) === y);
      return abMoisDe(a) * a.duree - abMoisDe(b) * b.duree || abMoisDe(a) - abMoisDe(b);
    }),
    min = l.reduce((m, a) => (+a.prix < +m.prix ? a : m), l[0]),
    body = rows
      .map(r => {
        const dans = l.filter(a => rk(a) === r),
          f = foOf(dans[0].formule),
          pm = REGLES.parMoisDef(dans[0]),
          tete = `<th scope="row"><span class="fogf">${ic(f && f.joueurs > 1 ? 'users' : 'user')}<span><b>${f ? esc(f.nom) : 'Sans formule précise'}</b><span class="muted small">${f ? foKind(f) + ' · ' + minTxt(f.duree) : 'Toute formule'}${pms.length > 1 ? ' · ' + (pm ? plural(pm, 'séance') + ' par mois' : 'sans limite') : ''}</span></span></span></th>`;
        return `<tr>${tete}${cols
          .map(c => {
            const v = dans.filter(a => ck(a) === c);
            if (!v.length) return '<td class="muted">—</td>';
            return `<td class="${v.every(a => a.masque) ? 'fooff' : ''}">${v
              .map(a => {
                const max = Math.max(...dans.filter(x => x.periode === a.periode).map(x => +x.prix || 0)),
                  eco = max - (+a.prix || 0),
                  p = REGLES.parMoisDef(a);
                return `<button class="foc" data-a="coAbEdit" data-id="${a.id}" data-v="${a.id}" aria-label="Modifier ${esc(a.nom)}"><span class="focp"><b>${eur(a.prix)}</b><span class="muted">${abParCourt(a)}</span>${eco > 0 ? `<span class="tag">−${eur(eco)} ${abParCourt(a).slice(2) === 'mois' ? 'par mois' : abParCourt(a)}</span>` : ''}</span><span class="muted small">${a.periode === 'mois' && p ? eur(a.prix / p) + ' la séance' : esc(a.nom)}</span>${ofMasqueTag(a)}</button><span class="focv">${ofVisBtn('abos', a)}</span>`;
              })
              .join('')}</td>`;
          })
          .join('')}</tr>`;
      })
      .join('');
  return `<section class="foab"><div class="fodh"><span class="tile">${ic('cal')}</span><div class="grow"><h2 class="foh">${esc(nom)}</h2><span class="muted small">${plural(l.length, 'variante')}${pms.length === 1 && pms[0] ? ' · ' + plural(pms[0], 'séance') + ' par mois' : ''}${l[0].moyen ? ' · ' + esc(l[0].moyen) : ''}</span></div><div class="fobig"><b>${l.length > 1 && l.some(a => +a.prix !== +min.prix) ? 'dès ' : ''}${eur(min.prix)}</b><span class="muted small">${abPer(min)}</span></div><button class="ib" data-a="coAbEdit" data-id="${l[0].id}" aria-label="Modifier ${esc(nom)}">${ic('edit')}</button></div><div class="fotw"><table class="fog"><thead><tr><th>Formule comprise</th>${cols.map(c => `<th>${abColTxt(l.find(a => ck(a) === c))}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><div class="cotools"><button class="btn sm ghost" data-a="coAbEdit" data-id="${l[0].id}" data-plus="1" data-pp="${l[0].periode}" data-pd="${l[0].duree}">${ic('plus')}Ajouter une formule à l’abonnement</button><button class="btn sm ghost" data-a="coAbEdit" data-id="${l[0].id}" data-plus="1" data-pf="${esc(l[0].formule || '')}" data-pp="${l[0].periode}">${ic('plus')}Ajouter un engagement</button></div></section>`;
}
function coFormules() {
  const tab = S.foTab === 'abo' ? 'abo' : 'seance',
    grs = abGroupes(),
    px = OFFRES.formules.map(f => +f.prix).filter(n => n > 0),
    mn = Math.min(...px),
    mx = Math.max(...px),
    kpi = [
      [OFFRES.formules.length, (OFFRES.formules.length > 1 ? 'formules' : 'formule') + ' à la séance', 'user'],
      [OFFRES.packs.length, (OFFRES.packs.length > 1 ? 'packs' : 'pack') + ' de séances', 'pack'],
      [
        grs.length,
        (grs.length > 1 ? 'abonnements' : 'abonnement') +
          (OFFRES.abos.length > grs.length ? ' · ' + plural(OFFRES.abos.length, 'variante') : ''),
        'cal'
      ],
      [px.length ? (mn === mx ? eur(mn) : mn + ' à ' + eur(mx)) : '—', 'la séance', 'euro']
    ],
    tabs = [
      ['seance', 'À la séance et packs', 'user', OFFRES.formules.length],
      ['abo', 'Abonnements', 'cal', grs.length]
    ];
  let corps;
  if (tab === 'seance') {
    const sel = OFFRES.formules.find(f => f.id === S.foSel) || OFFRES.formules[0];
    corps = `<div class="fos"><div class="fol"><span class="kicker">Mes formules</span>${OFFRES.formules
      .map(f => {
        const n = OFFRES.packs.filter(p => p.formule === f.id).length;
        return `<button class="foi${f === sel ? ' on' : ''}${f.masque ? ' fooff' : ''}" data-a="coFoSel" data-id="${f.id}" aria-pressed="${f === sel}"><span class="foit">${ic(f.joueurs > 1 ? 'users' : 'user')}</span><span class="grow"><b>${esc(f.nom)}${f.masque ? ' · masquée' : ''}</b><span class="small">${foKind(f)} · ${minTxt(f.duree)}${n ? ' · ' + plural(n, 'pack') : ''}</span></span><span class="foip"><b>${eur(f.prix)}</b><span class="small">${foParTxt(f)}</span></span></button>`;
      })
      .join(
        ''
      )}<button class="codadd foadd" data-a="coFoEdit" data-id="new">${ic('plus')}Ajouter une formule</button></div>${sel ? coFoSeance(sel) : `<div class="fod">${none('ball', 'Aucune formule', 'Une formule : un nombre de joueurs, une durée, un prix.')}</div>`}</div>`;
  } else
    corps = `${grs.map(coAbGrille).join('') || none('cal', 'Aucun abonnement', 'Un prix par mois, par trimestre ou à l’année, avec un engagement si tu veux.')}${grs.length ? `<p class="muted small folien">${ic('edit')}<span>Touche un prix pour modifier sa variante : formule, séances par mois, prix, engagement, vente sur Shopify.</span></p>` : ''}<button class="codadd foadd" data-a="coAbEdit" data-id="new">${ic('plus')}${grs.length ? 'Créer un autre abonnement' : 'Créer un abonnement'}</button>`;
  return `<div class="pad fopage u2f"><div class="fokpi">${kpi.map(([n, l, i]) => `<div class="fok">${ic(i)}<span><b>${n}</b><span class="muted small">${l}</span></span></div>`).join('')}</div><div class="fotabs" role="tablist" aria-label="Formules et tarifs">${tabs.map(([k, l, i, n]) => `<button role="tab" aria-selected="${k === tab}" data-a="coFoTab" data-k="${k}">${ic(i)}<span>${l}</span><span class="fon">${n}</span></button>`).join('')}</div><div class="card fobox">${corps}</div></div>`;
}
V.formules = coFormules;
TITLES.formules = () => ['Formules et tarifs', 'Séances, packs et abonnements'];

/* ---------- ce que l'élève a acheté (fiche élève) ---------- */
/* séances faites par l'élève (cours ponctuels et séances de ses groupes : cycles, duos, collectifs), de la plus
   ancienne : elles se décomptent des packs, du plus ancien au plus récent. Une séance compte pour un pack si elle a
   la durée de sa formule et le même format (individuel, duo, collectif) ; un pack payé un peu après sa première
   séance (« payé au mois ») la compte aussi : jusqu'à 14 jours avant la date d'achat. La règle est dans regles.js
   (REGLES.couverture), la même que celle du serveur et du chiffre d'affaires. */
/* séances faites où l'élève était présent : { d, min, n (inscrits : le format), sport } */
/* une seule source de présence (regles.js presDe) : l'appel fait dans /Buvette (g.att) compte comme celui de Coach ;
   chaque venue dit son groupe (gid) et son cycle (cy) : une attribution du groupe s'y rattache */
const coVenues = id => {
  const out = [],
    vu = new Set();
  const add = (g, d) => {
    const k = (g._club || '') + '|' + g.id + '|' + d;
    if (vu.has(k) || d > TODAY || isCx(g, d)) return;
    vu.add(k);
    if (REGLES.presDe(sesFind(g, d), g, d)[id] !== 'P') return;
    out.push({
      d,
      min: durMin(g.dur),
      n: coStu(g).length,
      sport: g.sport,
      gid: g.id,
      cy: (REGLES.cycleDe(g, d) || {}).id,
      ac: REGLES.achatDe(g, id),
      ses: sesKey(g, d)
    });
  };
  SEANCES.forEach(s => {
    if (!s.pres || !s.pres[id]) return;
    const g = GROUPS.find(x => x.id === s.g && (x._club || '') === (s._club || ''));
    if (g) add(g, s.d);
  });
  GROUPS.forEach(g => Object.keys(g.att || {}).forEach(d => (g.att[d] || {})[id] === true && add(g, d)));
  return out;
};
/* cette présence n'est couverte par aucun achat de l'élève (le pack ne correspond pas, ou il n'en a pas) */
function coDue(id, d) {
  const vs = coVenues(id),
    v = vs.find(x => x.d === d);
  return !!v && !REGLES.couverture((coEl(id) || {}).achats || [], vs, OFFRES).couvre.has(v);
}
function coPacks(id) {
  return REGLES.couverture((coEl(id) || {}).achats || [], coVenues(id), OFFRES).achats;
}
/* « En activité » : l'élève a un pack ou un cycle en cours, c'est-à-dire une attribution dont l'état est « En cours » (des séances restent à consommer :
   REGLES.etatAchat, le même calcul que la carte « Formules achetées » et les jauges de cycle). Un abonnement n'y figure que s'il porte un cycle. */
const coEnActivite = id =>
  coPacks(id).some(a => REGLES.etatAchat(a, TODAY) === 'encours' && (a.t === 'pack' || (a.t === 'abo' && a.cycle)));
/* état d'une attribution (regles.js etatAchat) : En cours, Utilisé, Terminé */
const coEtatTag = (et, plus) =>
  `<span class="tag coetat ${et}${et === 'encours' ? ' copink' : ''}">${REGLES.ETATS[et]}${plus || ''}</span>`;
/* le compteur du mois civil d'un abonné (regles.js moisAbo) : { a, fait, quota, depasse }, ou null sans abonnement en cours */
function coAboMois(id) {
  const a = coPacks(id).find(x => x.t === 'abo' && REGLES.aboEnCours([x], TODAY));
  return a ? Object.assign({ a }, REGLES.moisAbo(a, TODAY, OFFRES)) : null;
}
/* sa jauge « 2/4 ce mois-ci », comme celle d'un pack ; en couleur d'alerte au-delà du quota (la séance reste possible) */
const coAboJauge = m =>
  m && m.quota
    ? `<span class="coabm${m.depasse ? ' depasse' : ''}"><span class="cobarre" role="img" aria-label="${m.fait} séances sur ${m.du} ce mois-ci"><i style="width:${Math.min(100, Math.round((m.fait * 100) / m.du))}%"></i></span><span class="small">${m.fait}/${m.du} ce mois-ci${m.report ? ' · ' + m.report + ' à rattraper' : ''}</span></span>`
    : '';
/* jauge sectionnée du mois : un segment par séance du quota, les séances faites remplies ; au-delà du quota tout est rempli et passe en alerte */
const coMoisNom = d =>
  [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ][+String(d).slice(5, 7) - 1] || '';
const coAboSegs = m =>
  m && m.quota
    ? `<div class="coabsg${m.depasse ? ' depasse' : ''}"><div class="coabs" role="img" aria-label="${m.fait} séances sur ${m.du} en ${coMoisNom(TODAY)}${m.report ? ', dont ' + m.report + ' à rattraper' : ''}">${Array.from({ length: Math.min(m.du || m.quota, 31) }, (_, i) => `<i class="${i < m.fait ? 'on' : ''}${i >= m.quota ? ' rat' : ''}"></i>`).join('')}</div><b class="coabt">${m.fait}/${m.du || m.quota} ce mois-ci</b> <span class="muted small">${coMoisNom(TODAY)}${m.report ? ' · ' + plural(m.report, 'séance') + ' à rattraper des mois d’avant' : ''}</span></div>`
    : '';
/* l'historique mois par mois des abonnements de l'élève (l'actuel et les précédents) : heures et séances faites, séances dues, report */
function coAboHisto(id) {
  const l = coPacks(id)
      .filter(a => a.t === 'abo')
      .sort((x, y) => String(y.d).localeCompare(String(x.d))),
    an = TODAY.slice(0, 4),
    ligne = h => {
      const y = h.m.slice(0, 4),
        etat = !h.du
          ? ''
          : h.enCours
            ? h.reste
              ? '<span class="tag">' + h.reste + ' à faire</span>'
              : '<span class="tag ok">Complet</span>'
            : h.reste
              ? '<span class="tag hot">' + h.reste + ' reportée' + (h.reste > 1 ? 's' : '') + '</span>'
              : '<span class="tag ok">Complet</span>';
      return `<li><span class="grow"><b>${coMoisNom(h.m)}${y === an ? '' : ' ' + y}</b><span class="muted small">${plural(h.fait, 'séance')}${h.du ? ' sur ' + h.du : ''}${h.report ? ' (dont ' + h.report + ' à rattraper)' : ''}</span></span><b class="coabhh">${fr(Math.round((h.min / 60) * 100) / 100)} h</b>${etat}</li>`;
    };
  return l
    .map(a => {
      const h = REGLES.histoAbo(a, TODAY, OFFRES);
      if (!h.length) return '';
      const min = h.reduce((s, x) => s + x.min, 0),
        n = h.reduce((s, x) => s + x.fait, 0);
      return `<details class="coabhist"${REGLES.aboEnCours([a], TODAY) ? ' open' : ''}><summary><span class="grow">Historique${l.length > 1 ? ' · ' + esc(a.nom || ofLabel('abo', a.ref)) : ''}</span><span class="muted small">${fr(Math.round((min / 60) * 100) / 100)} h · ${plural(n, 'séance')}</span></summary><ul>${h.map(ligne).join('')}</ul></details>`;
    })
    .join('');
}
/* l'abonnement en cours : l'étiquette « Abonné », avec ses séances par mois */
function coAboCard(id) {
  const a = REGLES.aboEnCours((coEl(id) || {}).achats, TODAY);
  if (!a) {
    // plus abonné : l'historique des abonnements passés reste consultable
    const h = coAboHisto(id);
    return h ? `<div class="card coabopasse">${h}</div>` : '';
  }
  return `<div class="card coabocard"><div class="coabh"><span class="tag coabo">Abonné</span><b>${esc(a.nom || ofLabel('abo', a.ref))}</b></div><span class="muted small">${REGLES.quotaAffiche(a, OFFRES) ? plural(REGLES.quotaAffiche(a, OFFRES), 'séance') + ' par mois' : 'Séances par mois sans limite'}${a.fin ? ' · jusqu’au ' + fmtD(a.fin) : ''}</span>${coAboSegs(coAboMois(id))}<button class="colk" data-a="coFreq" data-id="${id}" data-x="${a.id}">Séances par mois et rattrapage</button>${coAboHisto(id)}</div>`;
}
Object.assign(A, {
  /* séances par mois d'un abonnement, enregistrées sur l'achat de l'élève (a.pm) */
  coFreq(d) {
    const a = ((coEl(d.id) || {}).achats || []).find(x => x.id === d.x);
    if (!a) return;
    sheet(
      'Abonnement · ' + (a.nom || 'Séances'),
      `<form class="body" id="co-freq" data-id="${d.id}" data-x="${d.x}"><div class="fld"><label for="co-fq">Séances par mois</label><input id="co-fq" type="number" min="0" max="31" step="1" inputmode="numeric" value="${REGLES.quotaAffiche(a, OFFRES) || ''}"></div><div class="fld"><label for="co-fr">Séances à rattraper ce mois-ci</label><input id="co-fr" type="number" min="0" max="60" step="1" inputmode="numeric" value="${(coAboMois(d.id) || {}).report || 0}" data-v="${(coAboMois(d.id) || {}).report || 0}"></div><p class="muted small">Une séance pas faite dans le mois se reporte sur le mois suivant, toute seule. Change ce nombre seulement pour corriger le report (0 : repartir à zéro). Le mois de départ compte au prorata.</p><button class="btn full">Enregistrer</button></form>`
    );
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-freq') return;
  e.preventDefault();
  const a = ((coEl(e.target.dataset.id) || {}).achats || []).find(x => x.id === e.target.dataset.x),
    n = Math.round(+$('co-fq').value || 0);
  if (!a) return;
  if (n > 0) a.pm = n;
  else delete a.pm;
  delete a.freq;
  // report corrigé à la main : le calcul repart de ce mois-ci
  const fr = $('co-fr');
  if (fr && fr.value !== fr.dataset.v) a.rat = { m: TODAY.slice(0, 7), n: Math.max(0, Math.round(+fr.value || 0)) };
  closeSheet();
  coSave(n ? 'Enregistré : ' + plural(n, 'séance') + ' par mois' : 'Abonnement sans quota mensuel');
});
/* le groupe d'un achat : son cycle, ses dates et ses réglages sont dans la fiche du groupe ; un pack en cours sans groupe peut
   créer le sien (cycle prêt, dates à poser une par une) */
const coAchatGrpBtn = (id, a, g, et) =>
  g
    ? `<button class="btn sm ghost" data-a="open" data-v="cgroupe" data-id="${g.id}">${ic('users')}Ouvrir le groupe et son cycle</button>`
    : a.t === 'pack' && a.n > 1 && et === 'encours'
      ? `<button class="btn sm ghost" data-a="coPackGrp" data-id="${id}" data-x="${a.id}">${ic('plus')}Créer le groupe de ce cycle</button>`
      : '';
function coAchatsCard(id) {
  const l = coPacks(id).reverse();
  return (
    hd(ic('euro') + 'Formules achetées') +
    `<div class="card">${
      l
        .map(a => {
          const pct = a.t === 'pack' && a.n ? Math.min(100, Math.round((a.used * 100) / a.n)) : 0,
            fin = a.t === 'abo' && a.fin,
            et = REGLES.etatAchat(a, TODAY),
            g = a.groupe || a.cycle ? grp(a.groupe || String(a.cycle).split(':')[0]) : null,
            reste =
              a.t === 'pack' && et === 'encours'
                ? ' · ' + (a.n - a.used) + ' restante' + (a.n - a.used > 1 ? 's' : '')
                : '';
          return `<div class="coach-a"><div class="row" style="gap:10px;align-items:center"><div class="grow"><b>${esc(a.nom || ofLabel(a.t, a.ref))}</b><br><span class="muted small">Acheté le ${fmtD(a.d)}${a.prix ? ' · ' + eur(a.prix) : ''}${fin ? (fin < TODAY ? ' · terminé le ' : ' · jusqu’au ') + fmtD(fin) : ''}${g ? ' · ' + esc(g.name) : ''}${a.du ? ' · arrivé le ' + fmtD(a.du) : ''}${a.sortie ? ' · parti le ' + fmtD(a.sortie) : ''}${a.note ? ' · ' + esc(a.note) : ''}</span>${a.t === 'abo' ? `<br><button class="colk" data-a="coFreq" data-id="${id}" data-x="${a.id}">${a.freq ? plural(+a.freq, 'séance') + ' par semaine' : 'Fréquence à régler'} · modifier</button>` : ''}</div>${coEtatTag(et, reste)}<button class="ib" data-a="coAchatDel" data-id="${id}" data-x="${a.id}" aria-label="Retirer cet achat">${ic('x')}</button></div><button class="copayb" data-a="coPay" data-id="${id}" data-x="${a.id}">${coPayTag(coPayState(a))}<span class="muted small">${coPayLine(a)}</span></button>${a.t === 'pack' ? `<div class="cobarre" role="img" aria-label="${a.used} séances sur ${a.n}"><i style="width:${pct}%"></i></div><span class="muted small">${a.used} séance${a.used > 1 ? 's' : ''} sur ${a.n}</span>` : ''}${coAchatGrpBtn(id, a, g, et)}</div>`;
        })
        .join('') || '<p class="muted small">Aucun achat noté.</p>'
    }<button class="btn sm full" data-a="coAchat" data-id="${id}">${ic('plus')}Noter un achat</button></div>`
  );
}

/* ---------- suivi des paiements : consommer une séance et la régler sont deux choses ----------
   a.pay = { moyen, ech: [{ s: séance à laquelle le paiement est attendu (0 : tout de suite), m: montant, ok: date du
   règlement ou '' }] }. Un achat sans a.pay est réglé. Aucun rappel n'est envoyé aux élèves, aucune facture n'est faite. */
const coPayEch = a => (a.pay && Array.isArray(a.pay.ech) ? a.pay.ech : null);
function coPayState(a) {
  const e = coPayEch(a);
  if (!e) return { etat: 'paye', regle: +a.prix || 0, total: +a.prix || 0, reste: 0 };
  const total = e.reduce((s, x) => s + (+x.m || 0), 0),
    regle = e.filter(x => x.ok).reduce((s, x) => s + (+x.m || 0), 0);
  return {
    etat: e.every(x => x.ok) ? 'paye' : e.some(x => x.ok) ? 'partiel' : 'due',
    regle,
    total,
    reste: total - regle
  };
}
const PAY_LBL = { paye: 'Payé', partiel: 'Payé en partie', due: 'À payer' };
const coPayTag = st => `<span class="tag copay ${st.etat}">${PAY_LBL[st.etat]}</span>`;
/* en une fois ou en plusieurs fois, plus le moyen */
function coPayLine(a) {
  const e = coPayEch(a),
    st = coPayState(a),
    nb = e && e.length > 1 ? 'En ' + e.length + ' fois' : 'En une fois';
  return [
    nb,
    st.etat === 'partiel' ? eur(st.regle) + ' sur ' + eur(st.total) : '',
    a.pay && a.pay.moyen ? esc(a.pay.moyen) : ''
  ]
    .filter(Boolean)
    .join(' · ');
}
/* répartit ce qui reste à régler ; un pack reprend les séances réglées sur le pack, sinon elles sont étalées */
function coPaySplit(a, n, paid) {
  const kept = paid || [],
    k = Math.max(1, n - kept.length),
    total = +a.prix || 0,
    rest = Math.max(0, total - kept.reduce((s, x) => s + (+x.m || 0), 0)),
    part = Math.floor((rest * 100) / k) / 100,
    pk = a.t === 'pack' ? OFFRES.packs.find(p => p.id === a.ref) : null,
    preset = pk && (pk.ech || []).length === n ? pk.ech : null,
    span = +a.n || 4 * n;
  const out = [];
  for (let i = 0; i < k; i++) {
    const r = i + kept.length;
    out.push({
      s: preset ? preset[r] : Math.round((r * span) / n) + 1,
      m:
        preset && (pk.echm || []).length === n && !kept.length && pk.prix === total
          ? pk.echm[r]
          : i === k - 1
            ? Math.round((rest - part * (k - 1)) * 100) / 100
            : part,
      ok: ''
    });
  }
  return kept.concat(out);
}
/* ce qu'il faut régulariser : les échéances atteintes, les séances individuelles faites sans achat qui les couvre */
/* une ligne du calendrier de paiement d'un pack */
const coKeRow = (s, m) =>
  `<div class="copech co-ker"><div class="fld"><label>Séance n°</label><input class="co-kes" type="number" min="1" inputmode="numeric" value="${s || ''}"></div><div class="fld"><label>Montant en euros</label><input class="co-kem" type="number" min="0" step="0.01" inputmode="decimal" value="${m != null ? m : ''}"></div><button type="button" class="ib" data-a="coKeDel" aria-label="Retirer ce paiement">${ic('x')}</button></div>`;
Object.assign(A, {
  coKeAdd() {
    $('co-kr').insertAdjacentHTML('beforeend', coKeRow());
  },
  coKeDel(d, el) {
    el.closest('.co-ker').remove();
  }
});
function coPayTodo(depuis) {
  const out = [];
  ELEVES.filter(e => coInClub(e) && (e.achats || []).some(a => a.pay)).forEach(e =>
    coPacks(e.id).forEach(a => {
      if ((a.pay || {}).off) return; // retiré de la liste par l'enseignant
      const faites = a.cycle ? coCycleUsed(a, e.id) : a.used || 0,
        due = (coPayEch(a) || []).filter(x => !x.ok && faites >= (+x.s || 0));
      if (due.length)
        out.push({
          id: 'a|' + e.id + '|' + a.id,
          t: esc(svName(e.id)),
          d: a.d,
          sub: esc(a.nom || ofLabel(a.t, a.ref)) + ' · ' + plural(due.length, 'paiement attendu', 'paiements attendus'),
          m: due.reduce((s, x) => s + (+x.m || 0), 0),
          go: `data-a="coPay" data-id="${e.id}" data-x="${a.id}"`
        });
    })
  );
  coSessions(depuis || isoIn(-90), TODAY, 'me', 1)
    .filter(x => !coIsGrp(x.g) && !isCx(x.g, x.d) && x.s && x.s.pres)
    .forEach(x =>
      Object.keys(x.s.pres)
        .filter(k => x.s.pres[k] === 'P' && coDue(k, x.d) && !((coEl(k) || {}).payIgn || []).includes(x.d))
        .forEach(k => {
          const f = REGLES.formuleDe(
            OFFRES,
            Math.max(1, coStu(x.g).length),
            durMin(durAt(x.g, x.d)),
            x.g.sport,
            x.g.name
          );
          out.push({
            id: 's|' + k + '|' + x.d,
            t: esc(svName(k)),
            d: x.d,
            sub: 'Séance du ' + fmtD(x.d),
            m: f ? REGLES.prixEleve(f, Math.max(1, coStu(x.g).length)) : 0,
            go: `data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}"`
          });
        })
    );
  return out;
}
/* Suivi : sélection des paiements à régulariser, comme les bilans ; les retirer ne touche ni à l'achat ni aux séances */
function coSelBarP() {
  const all = S.coPayIds || [],
    pick = (S.coPickP || []).filter(id => all.includes(id)),
    every = all.length && pick.length === all.length;
  return `<div class="card cosbar"><button class="item cosel" data-a="coPickAllP" aria-pressed="${!!every}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">Tout sélectionner</span><br><span class="muted small">${pick.length ? plural(pick.length, 'paiement sélectionné', 'paiements sélectionnés') : 'Touche les paiements à supprimer'}</span></span></button><button class="btn sm hot full" data-a="coPickDelP" ${pick.length ? '' : 'disabled'}>${ic('trash')}Supprimer de la liste</button></div>`;
}
Object.assign(A, {
  coSelModeP() {
    S.coSelP = !S.coSelP;
    S.coPickP = [];
    render(true);
  },
  coPickP(d) {
    const l = (S.coPickP = S.coPickP || []),
      i = l.indexOf(d.id);
    if (i >= 0) l.splice(i, 1);
    else l.push(d.id);
    render(true);
  },
  coPickAllP() {
    const all = S.coPayIds || [];
    S.coPickP = (S.coPickP || []).length === all.length ? [] : all.slice();
    render(true);
  },
  coPickDelP() {
    const l = (S.coPickP || []).filter(id => (S.coPayIds || []).includes(id));
    if (!l.length) return;
    l.forEach(id => {
      const [t, k, x] = id.split('|'),
        e = coElGet(k);
      if (t === 's') e.payIgn = (e.payIgn || []).concat(x);
      else {
        const a = (e.achats || []).find(h => h.id === x);
        if (a && a.pay) a.pay.off = 1;
      }
    });
    S.coSelP = false;
    S.coPickP = [];
    coSave(plural(l.length, 'paiement supprimé', 'paiements supprimés') + ' de la liste');
  }
});
/* la partie « suivi pratique » de la page Statistiques */
function coPayPage(C) {
  const todo = coPayTodo(),
    enCours = [];
  ELEVES.filter(coInClub).forEach(e =>
    coPacks(e.id).forEach(a => {
      // en cours et utilisées (consommées, pas encore réglées) : il reste quelque chose à suivre
      if ((a.t === 'pack' || a.t === 'abo') && REGLES.etatAchat(a, TODAY) !== 'termine') enCours.push([e, a]);
    })
  );
  const cycles = coGroups().filter(g => coIsGrp(g) && !coOver(g) && g.offre),
    selF = !!S.coSelF,
    pickF = S.coPickF || [];
  S.coFIds = enCours.map(([e, a]) => e.id + '|' + a.id);
  return `<div class="cotiles n3">${coTile('euro', eurs(C.encaisse), 'Encaissé cette saison')}${coTile('timer', eurs(C.aEncaisser), 'À encaisser')}${coTile('ball', eurs(C.prepaye), 'Packs pas encore utilisés')}</div>
${hd(ic('euro') + 'À régulariser · ' + todo.length)}${todo.length ? list(todo.map(p => `<button class="item" ${p.go}><span class="tile">${ic('euro')}</span><span class="grow"><span class="nm">${p.t}</span><br><span class="muted small">${p.sub}</span></span>${p.m ? `<span class="tag cost todo">${eur(p.m)}</span>` : ''}</button>`).join('')) : none('check', 'Rien à régulariser', 'Les paiements attendus et les séances non réglées apparaissent ici.')}
${hd(ic('ball') + 'Formules en cours · ' + enCours.length, enCours.length ? `<button class="chip" data-a="coSelModeF" aria-pressed="${selF}">${selF ? 'Terminé' : 'Sélectionner'}</button>` : '')}${
    enCours.length
      ? list(
          (selF ? coSelBarF() : '') +
            enCours
              .map(([e, a]) => {
                const fid = e.id + '|' + a.id,
                  on = pickF.includes(fid);
                return `<button class="item${selF ? ' cosel' : ''}" ${selF ? `data-a="coPickF" data-id="${esc(fid)}" aria-pressed="${on}"` : `data-a="coPay" data-id="${e.id}" data-x="${a.id}"`}><span class="${selF ? 'cochk' : 'tile'}"${selF ? ' aria-hidden="true"' : ''}>${ic(selF ? 'check' : a.t === 'pack' ? 'ball' : 'cal')}</span><span class="grow"><span class="nm">${esc(svName(e.id))}</span><br><span class="muted small">${esc(a.nom || ofLabel(a.t, a.ref))}${a.t === 'pack' ? ' · ' + a.used + ' sur ' + a.n + ' séances' : ''} · ${coPayLine(a)}</span><span class="cotags">${coEtatTag(REGLES.etatAchat(a, TODAY))}${coPayTag(coPayState(a))}</span></span></button>`;
              })
              .join('')
        )
      : '<div class="card"><p class="muted small">Aucun pack ni abonnement en cours.</p></div>'
  }
${cycles.length ? hd(ic('cal') + 'Cycles en cours') + `<div class="card">${cycles.map(g => `<button class="coact2" data-a="open" data-v="cgroupe" data-id="${g.id}"><span class="cokv2"><span class="grow">${esc(g.name)}</span></span>${coCycleBar(g)}</button>`).join('')}</div>` : ''}
<div class="card"><p class="muted small">Encaissé : les règlements notés dans les fiches des élèves. À encaisser : les paiements attendus, et ${plural(C.nonCouvertes, 'présence')} sans achat qui la couvre, au prix de ta formule correspondante. Aucun rappel n'est envoyé aux élèves.</p></div>`;
}
/* Statistiques : sélection des formules en cours, pour valider leur paiement ou les supprimer d'un coup */
function coSelBarF() {
  const all = S.coFIds || [],
    pick = (S.coPickF || []).filter(id => all.includes(id)),
    every = all.length && pick.length === all.length;
  return `<div class="card cosbar"><button class="item cosel" data-a="coPickAllF" aria-pressed="${!!every}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">Tout sélectionner</span><br><span class="muted small">${pick.length ? plural(pick.length, 'formule sélectionnée', 'formules sélectionnées') : 'Touche les formules à valider ou à supprimer'}</span></span></button><div class="cotools"><button class="btn sm grow" data-a="coPickOkF" ${pick.length ? '' : 'disabled'}>${ic('check')}Valider le paiement</button><button class="btn sm hot grow" data-a="coPickDelF" ${pick.length ? '' : 'disabled'}>${ic('trash')}Supprimer</button></div></div>`;
}
const coPickedF = () =>
  (S.coPickF || [])
    .filter(id => (S.coFIds || []).includes(id))
    .map(id => {
      const [k, x] = id.split('|'),
        e = coEl(k);
      return { e, a: e && (e.achats || []).find(h => h.id === x) };
    })
    .filter(o => o.a);
Object.assign(A, {
  coSelModeF() {
    S.coSelF = !S.coSelF;
    S.coPickF = [];
    render(true);
  },
  coPickF(d) {
    const l = (S.coPickF = S.coPickF || []),
      i = l.indexOf(d.id);
    if (i >= 0) l.splice(i, 1);
    else l.push(d.id);
    render(true);
  },
  coPickAllF() {
    const all = S.coFIds || [];
    S.coPickF = (S.coPickF || []).length === all.length ? [] : all.slice();
    render(true);
  },
  // valider : chaque paiement attendu est noté réglé aujourd'hui (un achat sans calendrier est déjà réglé)
  coPickOkF() {
    const l = coPickedF();
    if (!l.length) return;
    l.forEach(({ a }) => (coPayEch(a) || []).forEach(x => x.ok || (x.ok = TODAY)));
    S.coSelF = false;
    S.coPickF = [];
    coSave(plural(l.length, 'formule validée', 'formules validées') + ' : paiement réglé');
  },
  coPickDelF() {
    const l = coPickedF();
    if (!l.length) return;
    sheet(
      'Supprimer des formules',
      `<div class="body"><p>${plural(l.length, 'formule')} ${l.length > 1 ? 'seront retirées' : 'sera retirée'} de la fiche de ${l.length > 1 ? 'leurs élèves' : 'son élève'} : ${l.map(o => `<b>${esc(svName(o.e.id))}</b> (${esc(o.a.nom || ofLabel(o.a.t, o.a.ref))})`).join(', ')}. Les séances faites restent, sans achat qui les couvre.</p><button class="btn full hot" data-a="coPickDelFOk">${ic('trash')}Supprimer</button><button class="btn full ghost" data-a="closeSheet">Annuler</button></div>`
    );
  },
  coPickDelFOk() {
    const l = coPickedF();
    l.forEach(({ e, a }) => (e.achats = e.achats.filter(h => h !== a)));
    closeSheet();
    S.coSelF = false;
    S.coPickF = [];
    coSave(plural(l.length, 'formule supprimée', 'formules supprimées'));
  }
});
/* séance individuelle : payée ou non. « Payée » note un achat à la séance : le reste des calculs suit tout seul */
function coSesPay(g, d, id, st, s) {
  const row = st
    .map(k => {
      const ach = ((coEl(k) || {}).achats || []).find(a => a.ses === id),
        p = (s.pres || {})[k] === 'P',
        state = ach
          ? coPayTag({ etat: 'paye' }) +
            `<button class="btn sm ghost" data-a="coSesPaid" data-id="${id}" data-k="${k}" data-v="0">Annuler</button>`
          : !p
            ? '<span class="muted small">Après l’appel</span>'
            : coDue(k, d)
              ? coPayTag({ etat: 'due' }) +
                `<button class="btn sm" data-a="coSesPaid" data-id="${id}" data-k="${k}" data-v="1">Marquer payée</button>`
              : '<span class="muted small">Couverte par un achat</span>';
      return `<div class="corow"><span class="grow">${esc(svName(k))}</span><span class="copayr">${state}</span></div>`;
    })
    .join('');
  return row ? hd(ic('euro') + 'Paiement de la séance') + `<div class="card">${row}</div>` : '';
}
Object.assign(A, {
  coSesPaid(d) {
    const s = sesGet(d.id),
      g = grp(s.g),
      e = coElGet(d.k);
    if (d.v === '1') {
      const n = Math.max(1, coStu(g).length),
        f = REGLES.formuleDe(OFFRES, n, durMin(g.dur), g.sport, g.name),
        prix = f ? REGLES.prixEleve(f, n) : +tarifOf(g).prix || 0;
      e.achats = (e.achats || []).concat({
        id: 'h' + Date.now().toString(36),
        t: 'seance',
        ref: f ? f.id : '',
        d: s.d,
        nom: f ? ofLabel('f', f.id) : g.name,
        prix,
        ses: d.id
      });
    } else e.achats = (e.achats || []).filter(a => a.ses !== d.id);
    coSave(d.v === '1' ? 'Séance marquée payée' : 'Paiement retiré');
  },
  /* le détail d'un achat : ses échéances, modifiables */
  coPay(d) {
    const a = ((coEl(d.id) || {}).achats || []).find(x => x.id === d.x);
    if (!a) return;
    const ech = d.ech || coPayEch(a) || [{ s: 0, m: +a.prix || 0, ok: a.d }],
      row = (x, i) =>
        `<div class="copech"><div class="fld"><label for="co-es${i}">Séance</label><input id="co-es${i}" class="co-es" type="number" min="0" value="${+x.s || 0}" data-ok="${esc(x.ok || '')}"></div><div class="fld"><label for="co-em${i}">Montant</label><input id="co-em${i}" class="co-em" type="number" min="0" step="any" value="${+x.m || 0}"></div><label class="copok"><input type="checkbox" class="co-eo" ${x.ok ? 'checked' : ''}>Payé</label></div>`;
    // un pack ou un abonnement rattaché à un cycle ne compte que les séances de ce cycle (pas un collectif thématique à côté)
    const cycles =
        a.t === 'pack' || a.t === 'abo'
          ? coGroups('', true).filter(
              g =>
                !g.once &&
                (g.cycles || []).length &&
                (coStu(g).includes(d.id) || String(a.cycle || '').startsWith(g.id + ':'))
            )
          : [],
      cyc = cycles.length
        ? `<div class="fld"><label for="co-pcy">Cycle</label><select id="co-pcy"><option value="">Aucun : toute séance du même format compte</option>${cycles
            .flatMap(g =>
              g.cycles.map(
                c =>
                  `<option value="${g.id}:${c.id}" ${a.cycle === g.id + ':' + c.id ? 'selected' : ''}>${esc(g.name)} · ${esc(c.nom)}</option>`
              )
            )
            .join(
              ''
            )}</select><p class="muted small">Rattaché à un cycle, l’achat ne compte que les séances de ce cycle.</p></div>`
        : '';
    sheet(
      'Paiement · ' + (a.nom || 'Achat'),
      `<form class="body" id="co-pay" data-id="${d.id}" data-x="${d.x}"><p class="muted small">${esc(svName(d.id))} · acheté le ${fmtD(a.d)}${a.prix ? ' · ' + eur(a.prix) : ''}. Séance : à quelle séance le paiement est attendu (0 : tout de suite).</p>${cyc}${ech.map(row).join('')}<div class="row" style="gap:8px;align-items:flex-end"><div class="fld grow"><label for="co-pn">Nombre de paiements</label><input id="co-pn" type="number" min="1" max="12" value="${ech.length}"></div><button type="button" class="btn ghost" data-a="coPayN" data-id="${d.id}" data-x="${d.x}">Répartir</button></div>${O('co-pmo', 'Moyen de paiement (facultatif)', 'Espèces, virement, Shopify', (a.pay || {}).moyen)}<button class="btn full">Enregistrer</button></form>`
    );
  },
  /* nouvelle répartition : ce qui est déjà payé ne bouge pas */
  coPayN(d) {
    const a = ((coEl(d.id) || {}).achats || []).find(x => x.id === d.x),
      paid = coPayRead().filter(x => x.ok),
      n = Math.max(paid.length || 1, Math.min(12, parseInt($('co-pn').value, 10) || 1));
    A.coPay({
      id: d.id,
      x: d.x,
      ech: n === 1 && !paid.length ? [{ s: 0, m: +a.prix || 0, ok: '' }] : coPaySplit(a, n, paid)
    });
  }
});
const coPayRead = () =>
  [...document.querySelectorAll('#co-pay .copech')].map(r => {
    const on = r.querySelector('.co-eo').checked,
      was = r.querySelector('.co-es').dataset.ok;
    return {
      s: +r.querySelector('.co-es').value || 0,
      m: +r.querySelector('.co-em').value || 0,
      ok: on ? was || TODAY : ''
    };
  });
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-pay') return;
  e.preventDefault();
  const f = e.target,
    a = ((coEl(f.dataset.id) || {}).achats || []).find(x => x.id === f.dataset.x);
  if (!a) return;
  const moyen = $('co-pmo').value.trim().slice(0, 60);
  a.pay = { ech: coPayRead() };
  if (moyen) a.pay.moyen = moyen;
  const cy = $('co-pcy');
  if (cy) {
    if (cy.value) {
      a.cycle = cy.value;
      a.groupe = cy.value.split(':')[0];
    } else if (a.cycle) {
      delete a.cycle;
      delete a.groupe;
    }
  }
  closeSheet();
  coSave('Paiement enregistré');
});

/* ---------- fenêtres de saisie ---------- */
/* une variante d'abonnement (libellé, fréquence, prix, période, engagement, vente en ligne) */
let coAbN = 0;
const ofFoOpts = () =>
  [['', 'Aucune en particulier']].concat(OFFRES.formules.map(f => [f.id, ofLabel('f', f.id) + ' · ' + foKind(f)]));
function coAbVRow(a, nom) {
  const k = 'co-av' + ++coAbN,
    f = (c, l, v, step, req) =>
      `<div class="fld"><label for="${k}-${c}">${l}</label><input id="${k}-${c}" class="co-av${c}" type="number" inputmode="decimal" min="0" step="${step || 'any'}" value="${v == null ? '' : v}"${req ? ' required' : ''}></div>`;
  return `<div class="card coabv" data-id="${a.id || ''}"><div class="row" style="gap:8px;align-items:flex-end"><div class="fld grow"><label for="${k}-n">Libellé de la variante</label><input id="${k}-n" class="co-avn" maxlength="60" placeholder="1 fois par semaine, formule annuelle…" value="${esc(nom || '')}"></div><button type="button" class="ib" data-a="coAbVDel" aria-label="Retirer cette variante">${ic('x')}</button></div><div class="fld"><label for="${k}-f">Formule comprise</label><select id="${k}-f" class="co-avf">${ofFoOpts()
    .map(([v, t]) => `<option value="${esc(v)}" ${v === (a.formule || '') ? 'selected' : ''}>${esc(t)}</option>`)
    .join(
      ''
    )}</select></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:0 8px">${f('w', 'Séances par mois', REGLES.parMoisDef(a), 1)}${f('p', 'Prix en euros', a.prix, 0, 1)}<div class="fld"><label for="${k}-e">Par</label><select id="${k}-e" class="co-ave">${PERIODES.map(x => `<option ${x === a.periode ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${f('d', 'Engagement', a.duree, 1)}</div>${ofVisChk(k + '-m', a)}<details class="coabvs"${a.sku || a.url ? ' open' : ''}><summary class="muted small">Vente sur Shopify (facultatif)</summary><div class="fld"><label for="${k}-s">Référence Shopify (SKU)</label><input id="${k}-s" class="co-avs" value="${esc(a.sku || '')}" placeholder="ABO-1"></div><div class="fld"><label for="${k}-u">Lien d’achat Shopify</label><input id="${k}-u" class="co-avu" value="${esc(a.url || '')}" placeholder="https://…"></div></details></div>`;
}
const ofSel = (id, l, opts, sel) =>
  `<div class="fld"><label for="${id}">${l}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
const ofNum = (id, l, v, step) =>
  `<div class="fld"><label for="${id}">${l}</label><input id="${id}" type="number" inputmode="decimal" min="0" step="${step || 'any'}" value="${v == null ? '' : v}" required></div>`;
const ofDel = (a, id) =>
  `<button type="button" class="btn ghost" data-a="${a}" data-id="${id}">${ic('trash')}Supprimer</button>`;
Object.assign(A, {
  coFoEdit(d) {
    const f = foOf(d.id) || { nom: '', sport: 'Padel', joueurs: 1, duree: 60, prix: 35, par: 'seance' };
    sheet(
      d.id === 'new' ? 'Nouvelle formule' : 'Formule',
      `<form class="body" id="co-fo" data-id="${d.id}">${F('co-fn', 'Nom', 'Cours individuel, duo, collectif…', f.nom)}${ofSel(
        'co-fs',
        'Sport',
        [
          ['Padel', 'Padel'],
          ['Tennis', 'Tennis']
        ],
        f.sport
      )}${ofNum('co-fj', 'Nombre de joueurs', f.joueurs, 1)}${ofSel(
        'co-fd',
        'Durée',
        [30, 45, 60, 90, 120].map(n => [String(n), minTxt(n)]),
        String(f.duree)
      )}${ofNum('co-fp', 'Prix en euros', f.prix)}${ofSel(
        'co-fpp',
        'Ce prix est',
        [
          ['seance', 'Pour la séance'],
          ['personne', 'Par personne']
        ],
        f.par
      )}${ofVente('co-fv', f)}${ofVisChk('co-fvis', f)}<div class="cotools"><button class="btn">Enregistrer</button>${d.id === 'new' ? '' : ofDel('coFoDel', d.id)}</div></form>`
    );
  },
  coFoDel(d) {
    OFFRES.formules = OFFRES.formules.filter(f => f.id !== d.id);
    OFFRES.packs = OFFRES.packs.filter(p => p.formule !== d.id);
    OFFRES.abos.forEach(a => a.formule === d.id && (a.formule = ''));
    closeSheet();
    ofSave('Formule supprimée');
  },
  coPkEdit(d) {
    const p = OFFRES.packs.find(x => x.id === d.id) || { formule: d.f, nom: '', seances: 5, prix: '' },
      f = foOf(p.formule);
    sheet(
      p.id ? 'Pack de séances' : 'Nouveau pack',
      `<form class="body" id="co-pk" data-id="${p.id || 'new'}" data-f="${p.formule}"><p class="muted small">${f ? esc(f.nom) + ' · ' + foKind(f) + ' · ' + minTxt(f.duree) + ' · à l’unité : ' + foPrice(f) : ''}</p>${O('co-kn', 'Nom du pack (facultatif)', 'Pack Découverte, Perfectionnement…', p.nom)}${ofNum('co-ks', 'Nombre de séances', p.seances, 1)}<label class="chk" for="co-kst"><input type="checkbox" id="co-kst"${p.stage ? ' checked' : ''}>Stage intensif : 3, 4 ou 5 séances, toutes dans les 7 jours qui suivent la première</label>${ofNum('co-kva', 'Validité en mois (0 : sans limite)', p.validite || 0, 1)}${ofNum('co-kp', 'Prix du pack en euros', p.prix)}<p class="muted small" id="co-kx"></p><span class="kicker">Paiement en plusieurs fois</span><div id="co-kr" class="stack">${(p.ech || []).map((s, i) => coKeRow(s, (p.echm || [])[i])).join('')}</div><button type="button" class="btn sm ghost full" data-a="coKeAdd">${ic('plus')}Ajouter un paiement</button><p class="muted small">À quelle séance chaque paiement est dû, et son montant. Vaut pour tous les élèves qui prennent ce pack. Sans montant : à parts égales. Sans ligne : tout d’un coup.</p>${ofVente('co-kv', p)}${ofVisChk('co-kvis', p)}<div class="cotools"><button class="btn">Enregistrer</button>${p.id ? ofDel('coPkDel', p.id) : ''}</div></form>`
    );
    const upd = () => {
      const n = +$('co-ks').value,
        x = parseFloat($('co-kp').value);
      $('co-kx').textContent =
        n > 0 && x > 0
          ? `Soit ${eur(x / n)} la séance${f ? ' (au lieu de ' + eur(foSeance(f)) + ' : ' + Math.round((1 - x / n / foSeance(f)) * 100) + ' % de remise)' : ''}`
          : '';
    };
    $('co-ks').oninput = $('co-kp').oninput = upd;
    upd();
  },
  coPkDel(d) {
    OFFRES.packs = OFFRES.packs.filter(p => p.id !== d.id);
    closeSheet();
    ofSave('Pack supprimé');
  },
  /* un abonnement et ses variantes, dans une seule fenêtre : le nom, la formule et le moyen de paiement sont
     communs ; chaque variante a son libellé, sa fréquence, son prix, sa période et son engagement.
     Enregistrement : une variante = un abonnement de OFFRES.abos (les achats des élèves y renvoient), réunies par
     leur ensemble (ens = nom de l'abonnement) dès qu'il y en a deux ; une seule variante = un abonnement simple. */
  coAbEdit(d) {
    const a0 = d.id !== 'new' && OFFRES.abos.find(x => x.id === d.id),
      ens = (a0 ? a0.ens : d.ens) || '',
      l = ens ? OFFRES.abos.filter(x => x.ens === ens) : a0 ? [a0] : [],
      base = l[0] || { formule: '', moyen: '' },
      // une variante ajoutée depuis la grille : la formule (pf), la période (pp) ou l'engagement (pd) d'une ligne ou d'une colonne
      vide = { periode: d.pp || 'mois', duree: d.pd ? +d.pd : 1, parMois: 4, prix: '', formule: d.pf || '' },
      rows = (l.length ? l : [vide]).concat(d.plus ? [vide] : []);
    sheet(
      l.length ? 'Abonnement' : 'Nouvel abonnement',
      `<form class="body" id="co-ab" data-ids="${l.map(x => x.id).join(',')}">${F('co-an', 'Nom de l’abonnement', 'Academy, abonnement performance…', ens || base.nom || '')}${O('co-amy', 'Moyen de paiement (facultatif)', 'Espèces, virement, Shopify', base.moyen)}<span class="kicker">Variantes</span><p class="muted small">Une ou plusieurs : individuel ou duo, 1 h ou 1 h 30, 6 ou 12 mois… Chacune a sa formule et son prix ; l’engagement se compte en périodes (6 par mois : 6 mois).</p><div id="co-avl">${rows.map((x, i) => coAbVRow(x, rows.length > 1 || l.length > 1 ? x.nom : '')).join('')}</div><button type="button" class="btn sm ghost full" data-a="coAbVAdd">${ic('plus')}Ajouter une variante</button><div class="cotools"><button class="btn">Enregistrer</button>${l.length ? `<button type="button" class="btn ghost" data-a="coAbDel" data-ids="${l.map(x => x.id).join(',')}">${ic('trash')}Supprimer</button>` : ''}</div></form>`
    );
    // la variante touchée dans la grille (ou la nouvelle) : à l'écran, son prix prêt à changer
    const v = d.plus
      ? [...document.querySelectorAll('#co-avl .coabv')].pop()
      : d.v && document.querySelector(`#co-avl .coabv[data-id="${d.v}"]`);
    if (v) {
      v.classList.add('coabv-on');
      v.scrollIntoView({ block: 'center' });
      const p = v.querySelector('.co-avp');
      if (p) p.focus({ preventScroll: true });
    }
  },
  /* visible ou non sur la page de réservation, d'un geste */
  coVis(d) {
    const x = (OFFRES[d.t] || []).find(y => y.id === d.id);
    if (!x) return;
    x.masque = !x.masque;
    ofSave(x.masque ? 'Masqué sur ta page de réservation' : 'Visible sur ta page de réservation');
  },
  coFoTab(d) {
    S.foTab = d.k;
    render(true);
  },
  coFoSel(d) {
    S.foSel = d.id;
    render(true);
  },
  coAbVAdd() {
    const der = [...document.querySelectorAll('#co-avl .co-avf')].pop();
    $('co-avl').insertAdjacentHTML(
      'beforeend',
      coAbVRow({ periode: 'mois', duree: 1, parMois: 4, prix: '', formule: der ? der.value : '' }, '')
    );
    const l = document.querySelectorAll('#co-avl .coabv');
    l[l.length - 1].querySelector('.co-avn').focus();
  },
  coAbVDel(d, el) {
    if (document.querySelectorAll('#co-avl .coabv').length < 2) return toast('Il faut au moins une variante');
    el.closest('.coabv').remove();
  },
  coAbDel(d) {
    const ids = String(d.ids || d.id || '').split(',');
    OFFRES.abos = OFFRES.abos.filter(a => !ids.includes(a.id));
    closeSheet();
    ofSave('Abonnement supprimé');
  },
  /* noter un achat dans la fiche d'un élève (une séance, un pack, un abonnement) */
  coAchat(d) {
    const opts = OFFRES.packs
      .map(p => ['pack:' + p.id, ofLabel('pack', p.id) + ' · ' + eur(p.prix)])
      .concat(OFFRES.abos.map(a => ['abo:' + a.id, a.nom + ' · ' + abPrice(a)]))
      .concat(
        OFFRES.formules.map(f => ['f:' + f.id, ofLabel('f', f.id) + ' · ' + foKind(f) + ' · ' + eur(foSeance(f))])
      );
    if (!opts.length) return A.open({ v: 'formules' });
    sheet(
      'Noter un achat',
      `<form class="body" id="co-ac" data-id="${d.id}">${ofSel('co-ao', 'Produit', opts, opts[0][0])}${Dt('co-ad2', 'Date d’achat', true, TODAY)}${O('co-ax', 'Prix payé en euros (facultatif)', 'Prix du produit')}${ofSel(
        'co-ast',
        'Règlement',
        [
          ['paye', 'Payé'],
          ['due', 'À payer'],
          ['plus', 'En plusieurs fois']
        ],
        'paye'
      )}${O('co-aps', 'Paiement demandé aux séances n° (facultatif)', '4  ou 1, 4, 8')}${O('co-apn', 'Nombre de paiements (en plusieurs fois)', '3')}${O('co-amo', 'Moyen de paiement (facultatif)', 'Espèces, virement, Shopify')}${O('co-an2', 'Note (facultatif)', 'Payé en 2 fois, offert…')}<button class="btn full">Enregistrer</button></form>`
    );
  },
  /* créer le groupe d'un pack acheté (duo, individuel, collectif) ; si un groupe sans cycle lié existe déjà, on le propose */
  coPackGrp(d) {
    const e = coEl(d.id),
      a = e && (e.achats || []).find(x => x.id === d.x);
    if (!a) return;
    const p = OFFRES.packs.find(x => x.id === a.ref) || {},
      f = OFFRES.formules.find(x => x.id === p.formule) || {},
      n = Math.max(1, +f.joueurs || 1),
      cid = (M[d.id] && M[d.id]._club) || e._club || coMainId(),
      autres = coStudents()
        .filter(k => k !== d.id)
        .sort((x, y) => svName(x).localeCompare(svName(y), 'fr')),
      // partenaire probable : le même pack acheté, sans groupe
      meme = autres.filter(k =>
        ((coEl(k) || {}).achats || []).some(x => x.t === 'pack' && x.ref === a.ref && !x.groupe && !x.cycle)
      ),
      dur = { 45: '45 min', 60: '1 h', 90: '1 h 30', 120: '2 h' }[+f.duree] || '1 h',
      mes = coGroups('', true).filter(g => coIsGrp(g) && coStu(g).includes(d.id));
    sheet(
      'Groupe du cycle',
      `<form class="body" id="co-packgrp" data-id="${d.id}" data-x="${a.id}" data-c="${cid}"><p class="muted small">${esc(a.nom || ofLabel(a.t, a.ref))} · ${a.n} séances. Les dates se posent ensuite une par une dans le groupe ; sa discussion est créée dans /Buvette.</p>${
        mes.length
          ? `<div class="fld"><label for="co-pg">Groupe</label><select id="co-pg"><option value="">Créer un nouveau groupe</option>${mes.map(g => `<option value="${g.id}">Relier à ${esc(g.name)}</option>`).join('')}</select></div>`
          : ''
      }${F('co-pgn', 'Nom du groupe', 'Duo Mikael et Olivier', [first(d.id)].concat(n === 2 && meme.length === 1 ? first(meme[0]) : []).join(' et '))}${Array.from(
        { length: Math.max(0, Math.min(n, 4) - 1) },
        (_, i) =>
          `<div class="fld"><label for="co-pgs${i}">Élève ${i + 2}</label><select id="co-pgs${i}"><option value="">Aucun pour l’instant</option>${autres.map(k => `<option value="${k}" ${meme[i] === k && meme.length <= n - 1 ? 'selected' : ''}>${esc(svName(k))}</option>`).join('')}</select></div>`
      ).join(
        ''
      )}${Sel('co-pgh', 'Heure habituelle', HOURS, '18 h')}${Sel('co-pgd', 'Durée', ['45 min', '1 h', '1 h 30', '2 h'], dur)}<button class="btn full">Valider</button></form>`
    );
  },
  coAchatDel(d) {
    const e = coEl(d.id);
    if (!e) return;
    e.achats = (e.achats || []).filter(a => a.id !== d.x);
    coSave('Achat retiré');
  }
});
document.addEventListener('submit', e => {
  const f = e.target,
    v = id => ($(id) ? $(id).value.trim() : ''),
    n = id => parseFloat(v(id).replace(',', '.')) || 0,
    nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  if (f.id === 'co-fo') {
    e.preventDefault();
    const x = {
      nom: v('co-fn') || 'Formule',
      sport: v('co-fs'),
      joueurs: Math.max(1, Math.round(n('co-fj'))),
      duree: +v('co-fd'),
      prix: n('co-fp'),
      par: v('co-fpp'),
      masque: !$('co-fvis').checked,
      ...ofVenteLue('co-fv')
    };
    if (f.dataset.id === 'new') OFFRES.formules.push(Object.assign({ id: nid('f') }, x));
    else Object.assign(foOf(f.dataset.id), x);
    closeSheet();
    ofSave('Formule enregistrée');
  }
  if (f.id === 'co-pk') {
    e.preventDefault();
    const x = {
        formule: f.dataset.f,
        nom: v('co-kn'),
        seances: Math.max(2, Math.round(n('co-ks'))),
        stage: $('co-kst').checked,
        validite: Math.max(0, Math.round(n('co-kva')) || 0),
        prix: n('co-kp'),
        masque: !$('co-kvis').checked,
        ...ofVenteLue('co-kv')
      },
      lignes = [...document.querySelectorAll('#co-kr .co-ker')]
        .map(l => [Math.round(+l.querySelector('.co-kes').value), l.querySelector('.co-kem').value])
        .filter(l => l[0] > 0)
        .sort((a, b) => a[0] - b[0]),
      montants = lignes.every(l => l[1] !== '') ? lignes.map(l => +l[1]) : [];
    if (montants.length && Math.abs(montants.reduce((a, b) => a + b, 0) - x.prix) >= 0.01)
      return toast('Les paiements doivent faire ' + eur(x.prix) + ' au total');
    if (x.stage && (x.seances < 3 || x.seances > 5)) return toast('Un stage intensif compte 3, 4 ou 5 séances');
    if (!x.stage) delete x.stage;
    if (!x.validite) delete x.validite;
    x.ech = lignes.map(l => l[0]);
    x.echm = montants;
    if (f.dataset.id === 'new') OFFRES.packs.push(Object.assign({ id: nid('p') }, x));
    else {
      const pk = OFFRES.packs.find(p => p.id === f.dataset.id);
      delete pk.stage;
      delete pk.validite;
      Object.assign(pk, x);
    }
    closeSheet();
    ofSave('Pack enregistré');
  }
  if (f.id === 'co-ab') {
    e.preventDefault();
    const nom = (v('co-an') || 'Abonnement').slice(0, 60),
      vs = [...f.querySelectorAll('#co-avl .coabv')],
      num = (r, c) => +(r.querySelector('.co-av' + c).value || 0),
      plusieurs = vs.length > 1,
      old = String(f.dataset.ids || '')
        .split(',')
        .filter(Boolean),
      neuf = vs.map(r => {
        const w = Math.round(num(r, 'w')),
          x = {
            formule: r.querySelector('.co-avf').value,
            moyen: v('co-amy'),
            parMois: w,
            parSemaine: 0,
            prix: num(r, 'p'),
            periode: r.querySelector('.co-ave').value,
            duree: Math.max(1, Math.round(num(r, 'd'))),
            sku: r.querySelector('.co-avs').value.trim(),
            url: r.querySelector('.co-avu').value.trim(),
            masque: !r.querySelector('.co-vis').checked
          },
          lib = r.querySelector('.co-avn').value.trim().slice(0, 60);
        // plusieurs variantes : chacune porte son libellé, l'abonnement est leur ensemble
        x.nom = plusieurs ? lib || (w ? plural(w, 'séance') + ' par mois' : eur(x.prix) + ' ' + abPer(x)) : nom;
        x.ens = plusieurs ? nom : '';
        const a = (r.dataset.id && OFFRES.abos.find(y => y.id === r.dataset.id)) || { id: nid('a') };
        return Object.assign(a, x);
      });
    // l'abonnement garde sa place dans la liste ; une variante retirée disparaît
    const i = OFFRES.abos.findIndex(a => old.includes(a.id)),
      reste = OFFRES.abos.filter(a => !old.includes(a.id) && !neuf.includes(a));
    reste.splice(
      i < 0 ? reste.length : OFFRES.abos.slice(0, i).filter(a => !old.includes(a.id) && !neuf.includes(a)).length,
      0,
      ...neuf
    );
    OFFRES.abos = reste;
    closeSheet();
    ofSave(plusieurs ? `Abonnement enregistré · ${plural(neuf.length, 'variante')}` : 'Abonnement enregistré');
  }
  if (f.id === 'co-ac') {
    e.preventDefault();
    const el = coEl(f.dataset.id),
      [t, ref] = v('co-ao').split(':'),
      d = v('co-ad2') || TODAY;
    if (!el) return;
    const a = { id: nid('h'), t: t === 'f' ? 'seance' : t, ref, d, nom: ofLabel(t === 'f' ? 'f' : t, ref) };
    if (t === 'pack') a.n = (OFFRES.packs.find(p => p.id === ref) || {}).seances || 0;
    if (t === 'abo') {
      const ab = OFFRES.abos.find(x => x.id === ref) || {},
        months = { mois: 1, trimestre: 3, '6 mois': 6, an: 12 }[ab.periode] * (ab.duree || 1),
        [y, m, dd] = d.split('-').map(Number);
      a.fin = new Date(Date.UTC(y, m - 1 + months, dd - 1)).toISOString().slice(0, 10);
      // fréquence de l'abonnement, enregistrée sur l'achat (modifiable depuis la fiche)
      if (REGLES.parMoisDef(ab) > 0) a.pm = REGLES.parMoisDef(ab);
    }
    const prix =
      n('co-ax') ||
      (t === 'pack'
        ? (OFFRES.packs.find(p => p.id === ref) || {}).prix
        : t === 'abo'
          ? (OFFRES.abos.find(x => x.id === ref) || {}).prix
          : foSeance(foOf(ref) || { prix: 0 }));
    if (prix) a.prix = prix;
    if (v('co-an2')) a.note = v('co-an2').slice(0, 120);
    const reg = v('co-ast'),
      moy = v('co-amo').slice(0, 60);
    // des numéros de séance : le paiement est demandé à ces séances-là ; sinon ceux prévus par le pack
    const pk0 = t === 'pack' ? OFFRES.packs.find(p => p.id === ref) : null,
      nums = coCycleNums(v('co-aps')),
      prevus = nums.length ? nums : reg !== 'paye' && pk0 && (pk0.ech || []).length ? pk0.ech : [];
    const mont = pk0 && prevus === pk0.ech ? pk0.echm : null;
    if (reg === 'due')
      a.pay = { ech: prevus.length ? coPayPlan(a.prix, prevus, mont) : [{ s: 0, m: a.prix || 0, ok: '' }] };
    if (reg === 'plus')
      a.pay = {
        ech:
          prevus.length > 1 ? coPayPlan(a.prix, prevus, mont) : coPaySplit(a, Math.max(2, Math.round(n('co-apn')) || 3))
      };
    if (reg === 'paye' && nums.length) a.pay = { ech: coPayPlan(a.prix, nums) };
    if (moy) a.pay = Object.assign(a.pay || { ech: [{ s: 0, m: a.prix || 0, ok: d }] }, { moyen: moy });
    el.achats = (el.achats || []).concat(a);
    closeSheet();
    coSave('Achat noté');
  }
});
/* rappels des bilans de séance : facultatifs, coupés par défaut (les bilans et objectifs de cycle restent rappelés) */
A.coRappelBil = () => {
  if (OFFRES.rappelBilans) delete OFFRES.rappelBilans;
  else OFFRES.rappelBilans = true;
  ofSave(OFFRES.rappelBilans ? 'Rappels des bilans de séance activés' : 'Plus de rappel pour les bilans de séance');
};
/* « Premiers pas » : une étape se coche (ou se décoche) à la main en touchant sa case */
A.coSetupTick = d => {
  const i = +d.i,
    l = (OFFRES.setup = (OFFRES.setup || []).slice()),
    j = l.indexOf(i);
  if (j >= 0) l.splice(j, 1);
  else l.push(i);
  if (!l.length) delete OFFRES.setup;
  ofSave(j >= 0 ? 'Étape à faire' : 'Étape cochée');
};
// la case des « Premiers pas » au clavier : Espace ou Entrée la coche
document.addEventListener('keydown', e => {
  const c = e.target.closest && e.target.closest('.card.setup .chk[data-a]');
  if (!c || (e.key !== ' ' && e.key !== 'Enter')) return;
  e.preventDefault();
  A.coSetupTick(c.dataset);
});

/* le groupe d'un pack acheté : créé ou relié, l'achat de chaque élève compte alors les séances de ce cycle */
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-packgrp') return;
  e.preventDefault();
  const f = e.target,
    v = id => ($(id) ? $(id).value.trim() : ''),
    el = coEl(f.dataset.id),
    a = el && (el.achats || []).find(x => x.id === f.dataset.x);
  if (!a) return closeSheet();
  let g = v('co-pg') ? grp(v('co-pg')) : null;
  const ks = [f.dataset.id].concat([0, 1, 2].map(i => v('co-pgs' + i))).filter((k, i, l) => k && l.indexOf(k) === i);
  if (!g) {
    const cid = f.dataset.c,
      ext = CO_EXT[cid] ? cid : null,
      id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      key = coKeyIn(ext);
    g = {
      id,
      type: 'train',
      name: v('co-pgn') || 'Groupe',
      sport: coSport(f.dataset.id),
      libre: 1,
      day: new Date(TODAY + 'T12:00:00').getDay(),
      h: v('co-pgh'),
      dur: v('co-pgd'),
      defLoc: 'En salle',
      coach: key,
      mem: ks.filter(k => M[k]),
      ext: ks.filter(k => !M[k]),
      sub: `Dates une par une · ${v('co-pgd')} · ${first(key)}`,
      offre: 'pack:' + a.ref,
      tarif: { mode: 'seance', prix: 0 }
    };
    const ch = { id, g: 'train', sport: g.sport, name: g.name, desc: g.sub, kid: 0 };
    if (ext) {
      g._club = ext;
      if (CO_EXT[ext].base)
        fetch('/api/ram/c/' + ext + '/ops', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ops: [{ coll: 'chan', id, op: 'put', data: Object.assign({ at: Date.now() }, ch) }] })
        }).catch(() => {});
    } else chans.push(Object.assign({ msgs: [], un: 0 }, ch));
    GROUPS.push(g);
  }
  // le cycle de ce pack : celui qui attend encore des dates, sinon un nouveau
  g.cycles = g.cycles || [];
  let c = g.cycles.find(x => x.offre === 'pack:' + a.ref && REGLES.cycleOuvert(g) === x);
  if (!c) {
    c = {
      id: 'c' + Date.now().toString(36),
      nom: a.nom || ofLabel('pack', a.ref),
      offre: 'pack:' + a.ref,
      n: +a.n || 0,
      dates: []
    };
    g.cycles.push(c);
  }
  const lier = x => ((x.cycle = g.id + ':' + c.id), (x.groupe = g.id));
  lier(a);
  coStu(g).forEach(k => {
    if (k === f.dataset.id) return;
    const x = ((coEl(k) || {}).achats || []).find(y => y.t === 'pack' && y.ref === a.ref && !y.cycle && !y.groupe);
    if (x) lier(x);
  });
  closeSheet();
  S.stack.push({ v: 'cgroupe', id: g.id });
  coSave(g.name + ' : cycle relié, ' + plural(Math.max(0, (c.n || 0) - c.dates.length), 'date') + ' à poser');
});

/* ---------- séances d'abonnés dans le planning ----------
   Pour chaque abonné : ses séances faites et prévues que son abonnement couvre (REGLES.couverture, la même règle que le
   décompte). Celles du mois au-delà de son quota, tant qu'il lui reste des séances reportées, sont des rattrapages.
   Renvoie Map(clé de séance → { abo: [élèves], rat: [élèves] }), gardée une seconde (un affichage du planning). */
let coAboCache = { at: 0, m: new Map() };
function coAboSeances() {
  if (Date.now() - coAboCache.at < 1000) return coAboCache.m;
  const out = new Map(),
    plan = coSessions(isoIn(-62), isoIn(93), '', 1).filter(x => !isCx(x.g, x.d));
  coStudents()
    .filter(coAbonne)
    .forEach(k => {
      const faites = coVenues(k),
        vu = new Set(faites.map(v => v.ses)),
        prev = plan
          .filter(x => coStu(x.g).includes(k) && !vu.has(sesKey(x.g, x.d)))
          // absent ou excusé à l'appel : ce n'est pas une séance de son abonnement
          .filter(x => !REGLES.presDe(x.s, x.g, x.d)[k])
          .map(x => ({
            d: x.d,
            min: durMin(x.g.dur),
            n: coStu(x.g).length,
            sport: x.g.sport,
            gid: x.g.id,
            cy: (REGLES.cycleDe(x.g, x.d) || {}).id,
            ac: REGLES.achatDe(x.g, k),
            ses: sesKey(x.g, x.d)
          })),
        achats = (coEl(k) || {}).achats || [],
        a = REGLES.aboEnCours(achats, TODAY),
        o = REGLES.couverture(achats, faites.concat(prev), OFFRES).achats.find(x => a && x.id === a.id),
        reel = coPacks(k).find(x => a && x.id === a.id);
      if (!o) return;
      const n = {},
        mois = TODAY.slice(0, 7),
        q = REGLES.quotaAffiche(o, OFFRES);
      o.vues
        .slice()
        .sort((x, y) => x.d.localeCompare(y.d))
        .forEach(v => {
          const m = v.d.slice(0, 7);
          n[m] = (n[m] || 0) + 1;
          const e = out.get(v.ses) || { abo: [], rat: [] };
          e.abo.push(k);
          // le report d'un mois à venir n'est pas encore connu : rien n'y est marqué
          if (q && m <= mois && n[m] > q && n[m] <= q + REGLES.reportAbo(reel, m + '-28', OFFRES)) e.rat.push(k);
          out.set(v.ses, e);
        });
    });
  coAboCache = { at: Date.now(), m: out };
  return out;
}
const coAboTagSes = (g, d) => {
  const x = coAboSeances().get(sesKey(g, d));
  return x
    ? `<span class="coabos">${x.abo.length > 1 ? x.abo.length + ' abonnés' : 'Abonné'}</span>${x.rat.length ? '<span class="coabos rat">Rattrapage</span>' : ''}`
    : '';
};
