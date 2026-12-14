/* /Dojo — coach/6-groupes.js : ce qui se fait depuis un groupe d'enseignement, et deux outils de l'accueil.
   - Programmer des séances : un pack, un cycle, un abonnement ou une formule à la séance donne le nombre de séances
     et le tarif ; les dates se règlent une par une (déplacer, retirer, ajouter). Les dates hors du créneau du groupe
     sont rangées dans g.extra, celles qu'on retire dans g.skip (comme une séance déplacée, data.js trainOn) ; un
     pack ou un cycle s'arrête après sa dernière date (g.to). Les séances apparaissent aussitôt dans le planning,
     l'Agenda et l'École de /Buvette.
   - La discussion du groupe dans /Buvette : la créer si elle manque (la supprimer : app/14-discussions.js).
   - Messages : conversations et groupes favoris, épinglés en haut (sur cet appareil).
   - Accueil : bilans à écrire sélectionnés comme des mails, puis retirés d'un coup (séance marquée « sans bilan »,
     brouillon effacé). */

/* ---------- favoris des Messages ---------- */
function coFavs() {
  if (!S.coFav) {
    try {
      S.coFav = JSON.parse(localStorage.getItem('coach-favs') || '[]');
    } catch (e) {
      S.coFav = [];
    }
  }
  return S.coFav;
}
const coIsFav = k => coFavs().includes(k);
/* une ligne de conversation avec son étoile : la ligne ouvre la conversation, l'étoile l'épingle en haut */
const coFavRow = (k, open, inner, label) =>
  `<div class="item cofr${coIsFav(k) ? ' fav' : ''}"><button class="cofav" ${open}>${inner}</button><button class="ib costar" data-a="coFav" data-k="${k}" aria-pressed="${coIsFav(k)}" aria-label="${coIsFav(k) ? 'Retirer ' + esc(label) + ' des favoris' : 'Mettre ' + esc(label) + ' en favori'}">${ic('star')}</button></div>`;

/* ---------- accueil : sélection des bilans à écrire ---------- */
/* dans = true : la barre se place dans la carte de la liste (Suivi), sans carte à elle */
function coSelBar(dans) {
  const all = S.coBil || [],
    pick = (S.coPick || []).filter(id => all.includes(id)),
    every = all.length && pick.length === all.length;
  return `<div class="${dans ? 'cosbar cosbar-in' : 'card cosbar'}"><button class="item cosel" data-a="coPickAll" aria-pressed="${!!every}"><span class="cochk" aria-hidden="true">${ic('check')}</span><span class="grow"><span class="nm">Tout sélectionner</span><br><span class="muted small">${pick.length ? plural(pick.length, 'bilan sélectionné', 'bilans sélectionnés') : 'Touche les bilans à retirer'}</span></span></button><button class="btn sm hot full" data-a="coPickDel" ${pick.length ? '' : 'disabled'}>${ic('trash')}Retirer des bilans à traiter</button><p class="muted small">Une séance retirée ne demande plus de bilan ; un brouillon retiré est effacé. Rien n'est envoyé aux élèves.</p></div>`;
}

/* ---------- formule d'un groupe : ce qu'il suit et où il en est ---------- */
const coOfferOf = g => (REGLES.cycleCourant(g, TODAY) || {}).offre || g.offre || '';
const coOfferOpts = () =>
  [['', 'Aucune en particulier']]
    .concat(OFFRES.packs.map(p => ['pack:' + p.id, 'Pack · ' + ofLabel('pack', p.id) + ' · ' + p.seances + ' séances']))
    .concat(OFFRES.formules.map(f => ['f:' + f.id, 'À la séance · ' + ofLabel('f', f.id)]))
    .concat(OFFRES.abos.map(a => ['abo:' + a.id, 'Abonnement · ' + a.nom]));
function coGrpOffer(g) {
  const of = coOfferOf(g),
    [t, ref] = of.split(':'),
    found = !of
      ? null
      : t === 'pack'
        ? OFFRES.packs.find(p => p.id === ref)
        : t === 'abo'
          ? OFFRES.abos.find(a => a.id === ref)
          : foOf(ref);
  return `<button class="cotile cotile-go" data-a="coGrpOf" data-id="${g.id}">${ic('ball')}<b class="cotxt">${found ? esc(ofLabel(t, ref)) : 'À choisir'}</b><span>Formule · modifier</span></button>`;
}
/* la jauge du cycle (ui/7-ecole.js), avec la taille du pack */
const coCycleBar = g => {
  const cur = REGLES.cycleCourant(g, TODAY),
    of = (cur && cur.offre) || g.offre || '',
    pk = of.startsWith('pack:') ? OFFRES.packs.find(p => p.id === of.slice(5)) : null;
  return cycleBar(g, pk ? ' · pack de ' + pk.seances : '');
};
/* ---------- les cycles d'un groupe : chaque séance rattachée à un cycle, même après coup ----------
   g.cycles (regles.js). Un cycle se crée depuis Programmer des séances, qui reprend les séances déjà faites. */
const coCycleSes = g => d => sesFind(g, d);
const coCycleNums = v =>
  String(v || '')
    .split(/[^\d]+/)
    .filter(Boolean)
    .map(Number)
    .filter(n => n > 0);
/* les séances du groupe qui ne sont dans aucun cycle */
function coHorsCycle(g) {
  const from = g.from || isoIn(-365);
  return coDates(g, from, g.to && g.to > isoIn(180) ? g.to : isoIn(180)).filter(
    d => !isCx(g, d) && !REGLES.cycleDe(g, d)
  );
}
function coCyclesHtml(g) {
  if (g.once) return '';
  const l = g.cycles || [],
    hors = coHorsCycle(g).filter(d => d <= TODAY).length,
    ligne = c => {
      const E = REGLES.cycleEtat(g, c, coCycleSes(g), TODAY),
        trop = c.n && E.posees > c.n;
      const qui = c.coach || g.coach,
        ap = REGLES.aPlanifier(g, c);
      return `<div class="cokv"><span class="grow"><b>${esc(c.nom)}</b><br><span class="muted small">${E.faites} faites sur ${E.prevues}${E.sansDate ? ' · ' + plural(E.sansDate, 'date', 'dates') + ' à poser' : ''}${E.aVerifier ? ' · ' + E.aVerifier + ' à vérifier' : ''}${(c.pay || []).length ? ' · paiement aux séances ' + c.pay.join(', ') : ''}${qui && M[qui] ? ' · ' + esc(first(qui)) : ''}${c.theme ? ' · ' + esc(c.theme) : ''}${c.obj ? ' · objectifs fixés' : ''}${c.bilan ? ' · bilan envoyé' : ''}</span>${trop ? `<br><span class="small" style="color:var(--hot)">${E.posees} séances rattachées pour un pack de ${c.n}</span>` : ''}</span><button class="btn sm ghost" data-a="coCycleSeances" data-id="${g.id}" data-c="${c.id}">Séances</button><button class="ib" data-a="coCycleCfg" data-id="${g.id}" data-c="${c.id}" aria-label="Réglages de ${esc(c.nom)} : enseignant, thème, objectifs, bilan">${ic('gear')}</button><button class="ib" data-a="coPlan" data-id="${g.id}" data-c="${c.id}" aria-label="Modifier ${esc(c.nom)}">${ic('edit')}</button></div>${
        ap.length
          ? `<div class="coplan">${ap
              .map(
                x =>
                  `<button class="chip" data-a="open" data-v="seance" data-id="${g.id}.${x.k}">${ic('cal')}Séance ${E.posees + x.rang} · à planifier${x.theme ? ' · ' + esc(x.theme) : ''}</button>`
              )
              .join('')}</div>`
          : ''
      }`;
    };
  return `<span class="kicker" style="margin-top:12px">Cycles</span>${l.map(ligne).join('')}${hors && l.length ? `<p class="muted small">${plural(hors, 'séance passée', 'séances passées')} dans aucun cycle : rattache-les avec « Séances ».</p>` : ''}<button class="btn sm ghost full" data-a="coPlan" data-id="${g.id}" data-c="new">${ic('plus')}${l.length ? 'Nouveau cycle' : hors ? 'Créer le cycle avec les séances déjà faites' : 'Créer un cycle'}</button>`;
}
/* rattacher une date à un cycle : elle quitte l'autre cycle, et devient une séance du groupe si besoin */
function coCycleSet(g, c, list) {
  (g.cycles || []).forEach(x => x !== c && (x.dates = (x.dates || []).filter(d => !list.includes(d))));
  const sans = (c.sans || []).concat((c.dates || []).filter(d => !list.includes(d))).filter(d => !list.includes(d));
  if (sans.length) c.sans = [...new Set(sans)];
  else delete c.sans;
  c.dates = [...new Set(list)].sort();
  c.dates.forEach(d => coDates(g, d, d).length || coDateOn(g, d));
}
/* un paiement par numéro de séance, parts égales */
function coPayPlan(prix, nums, montants) {
  return REGLES.planPaiement(prix, nums, montants);
}
/* la formule du cycle notée pour les élèves du groupe, avec ses numéros de séance ; un élève déjà noté ne change pas,
   et le même produit acheté à un mois près du début du cycle (import, boutique) est relié au cycle plutôt que noté deux fois */
function coCycleAchats(g, c) {
  const [t, ref] = String(c.offre || '').split(':');
  if (t !== 'pack' && t !== 'abo') return 0;
  const o = (t === 'pack' ? OFFRES.packs : OFFRES.abos).find(x => x.id === ref);
  if (!o) return 0;
  const cle = g.id + ':' + c.id,
    d0 = [...(c.dates || [])].sort()[0] || TODAY;
  // l'attribution est rattachée au groupe : un élève qui arrive ensuite la reçoit (coGrpJoin)
  c.attrib = { t, ref };
  let n = 0;
  coStu(g).forEach(k => {
    const e = coElGet(k);
    if ((e.achats || []).some(a => a.cycle === cle)) return;
    const deja = (e.achats || []).find(
      a => !a.cycle && a.t === t && a.ref === ref && a.d >= isoIn(-31, d0) && a.d <= isoIn(31, d0)
    );
    if (deja) {
      deja.cycle = cle;
      deja.groupe = g.id;
      return;
    }
    e.achats = (e.achats || []).concat(coAttribAchat(g, c, o, d0, 0, n));
    n++;
  });
  return n;
}
/* fin d'un abonnement acheté à cette date */
function coAboFin(ab, d) {
  const months = ({ mois: 1, trimestre: 3, '6 mois': 6, an: 12 }[ab.periode] || 1) * (ab.duree || 1),
    [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, dd - 1)).toISOString().slice(0, 10);
}
/* l'achat d'un élève pour l'attribution du cycle ; arrivé en cours de cycle (du) : les séances qui restent, au
   prorata du prix */
function coAttribAchat(g, c, o, d0, du, i) {
  const t = String(c.offre || '').split(':')[0],
    total = t === 'pack' ? o.seances : 0,
    reste = du ? Math.max(0, REGLES.cycleEtat(g, c, coCycleSes(g), du).prevues - coCycleAvant(g, c, du)) : total,
    prix = total && du ? Math.round(((+o.prix || 0) * reste * 100) / total) / 100 : +o.prix || 0,
    nums = (o.ech || []).length ? o.ech : (c.pay || []).length ? c.pay : [1],
    a = {
      id: 'h' + Date.now().toString(36) + (i || 0),
      t,
      ref: o.id,
      d: du || d0,
      nom: ofLabel(t, o.id),
      prix,
      cycle: g.id + ':' + c.id,
      groupe: g.id,
      pay: {
        ech: coPayPlan(
          prix,
          nums.filter(s => !du || s <= reste),
          !du && nums === o.ech ? o.echm : null
        )
      }
    };
  if (!a.pay.ech.length) a.pay.ech = coPayPlan(prix, [1]);
  if (du) a.du = du;
  if (t === 'pack') a.n = du ? reste : o.seances;
  if (t === 'abo') {
    a.fin = coAboFin(o, a.d);
    if (REGLES.parMoisDef(o) > 0) a.pm = REGLES.parMoisDef(o);
  }
  return a;
}
/* séances du cycle déjà passées (non annulées) avant une date */
const coCycleAvant = (g, c, d) => (c.dates || []).filter(x => x < d && !isCx(g, x)).length;
/* un élève rejoint le groupe : il reçoit l'attribution de chaque cycle attribué au groupe qui n'est pas terminé,
   à partir de son arrivée ; s'il l'a déjà (il était parti), elle reprend */
function coGrpJoin(g, k) {
  let n = 0;
  (g.cycles || []).forEach(c => {
    if (!c.attrib) return;
    const E = REGLES.cycleEtat(g, c, coCycleSes(g), TODAY);
    if (!E.aVenir && !E.sansDate) return; // cycle terminé
    const [t, ref] = String(c.offre || '').split(':'),
      o = (t === 'pack' ? OFFRES.packs : OFFRES.abos).find(x => x.id === ref);
    if (!o) return;
    const e = coElGet(k),
      cle = g.id + ':' + c.id,
      l = (e.achats || []).filter(a => a.cycle === cle);
    if (l.some(a => !a.sortie)) return;
    e.achats = (e.achats || []).concat(coAttribAchat(g, c, o, TODAY, TODAY, n));
    n++;
  });
  return n;
}
/* un élève quitte le groupe : ses attributions du groupe s'arrêtent aujourd'hui (il garde ce qu'il a consommé) */
function coGrpLeave(g, k) {
  const e = coEl(k);
  let n = 0;
  ((e && e.achats) || []).forEach(a => {
    if (a.sortie || !(a.groupe === g.id || String(a.cycle || '').split(':')[0] === g.id)) return;
    a.sortie = TODAY;
    n++;
  });
  return n;
}
/* séances d'un cycle où cet élève a été présent : c'est elles qui déclenchent ses paiements */
function coCycleUsed(a, k) {
  const [gid, cid] = String(a.cycle || '').split(':'),
    g = grp(gid),
    c = g && (g.cycles || []).find(x => x.id === cid);
  return c
    ? c.dates.filter(
        d =>
          !isCx(g, d) &&
          REGLES.presDe(sesFind(g, d), g, d)[k] === 'P' &&
          (!a.du || d >= a.du) &&
          (!a.sortie || d <= a.sortie)
      ).length
    : 0;
}
/* sur la fiche d'une séance : son cycle, à tout moment */
function coSesCycle(g, d) {
  if (g.once) {
    const l = coGroups('', true).filter(x => !x.once && coClubOf(x) === coClubOf(g) && (x.cycles || []).length);
    // un cours d'un seul élève : ses achats (pack, abonnement, séance à l'unité) avec leur décompte, puis les cycles des groupes
    const st = coStu(g),
      parEl = st.map(k => [k, coPacks(k).slice().reverse()]).filter(x => x[1].length),
      n0 = st.filter(k => REGLES.achatDe(g, k) && coPacks(k).some(a => a.id === REGLES.achatDe(g, k)));
    if (!l.length && !parEl.length) return '';
    const mois = d.slice(0, 7),
      lib = a => {
        const m = a.t === 'abo' ? REGLES.moisAbo(a, d, OFFRES) : null,
          plein = a.t === 'pack' ? a.used >= a.n : a.t === 'seance' ? a.used >= 1 : false;
        return (
          (a.nom || ofLabel(a.t, a.ref)) +
          ' · ' +
          (a.t === 'pack'
            ? a.used + '/' + a.n
            : a.t === 'abo'
              ? m.quota
                ? (a.parMois || {})[mois] || 0
                : 'abonnement'
              : a.used >= 1
                ? 'utilisée'
                : 'à l’unité') +
          (a.t === 'abo' && m.quota ? '/' + m.du + ' ce mois-ci' : '') +
          (plein ? ' · complet' : '')
        );
      };
    return `<form class="card" id="co-s-att" data-id="${g.id}" data-d="${d}"><div class="fld"><label for="co-s-ac">Rattacher cette séance</label><select id="co-s-ac"><option value="">${n0.length ? 'Aucun achat (règle par défaut)' : 'Choisir un achat ou un cycle'}</option>${parEl.map(([k, ach]) => `<optgroup label="${st.length > 1 ? 'Achats de ' + esc(svFirst(k)) : 'Ses achats'}">${ach.map(a => `<option value="a|${k}|${a.id}" ${REGLES.achatDe(g, k) === a.id ? 'selected' : ''}>${esc(lib(a))}</option>`).join('')}<option value="n|${k}" ${REGLES.achatDe(g, k) === '-' ? 'selected' : ''}>${st.length > 1 ? esc(svFirst(k)) + ' : n' : 'N'}e compte dans aucun achat (réglée à part)</option></optgroup>`).join('')}${l.length ? `<optgroup label="Groupes">${l.flatMap(x => x.cycles.map(c => `<option value="${x.id}|${c.id}">${esc(x.name)} · ${esc(c.nom)}</option>`)).join('')}</optgroup>` : ''}</select></div><button class="btn sm ghost full">Rattacher</button><p class="muted small">À un achat : la séance compte dans son décompte (même complet : 11/10), elle garde son nom, son heure et sa durée. À un groupe : elle devient une séance du groupe, à son horaire, avec ses élèves et son appel.</p></form>`;
  }
  if (!(g.cycles || []).length) return '';
  const c = REGLES.cycleDe(g, d),
    x = c && REGLES.cycleEtat(g, c, coCycleSes(g), TODAY).seances.find(s => s.d === d);
  return `<div class="card"><div class="fld" style="margin:0"><label for="co-s-cy">Cycle de cette séance</label><select id="co-s-cy" data-g="${g.id}" data-d="${d}"><option value="">Aucun</option>${g.cycles.map(k => `<option value="${k.id}" ${c === k ? 'selected' : ''}>${esc(k.nom)}</option>`).join('')}</select></div>${x && x.num ? `<p class="muted small">Séance ${x.num} du cycle${(c.pay || []).includes(x.num) ? ' · paiement demandé à cette séance' : ''}</p>` : ''}</div>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-s-att') return;
  e.preventDefault();
  const o = grp(e.target.dataset.id),
    d = e.target.dataset.d,
    val = $('co-s-ac').value,
    [gid, kA, cid0] = val.split('|'),
    cid = gid === 'a' ? cid0 : kA,
    g = grp(gid),
    c = g && (g.cycles || []).find(x => x.id === cid);
  // « ne compte dans aucun achat » : la séance ne se décompte d'aucun pack ni cycle de cet élève (REGLES.couverture, ac « - »)
  if (o && gid === 'n') {
    if (coStu(o).length === 1) {
      o.achat = '-';
      delete o.couvert;
    } else o.achatPar = Object.assign({}, o.achatPar, { [kA]: '-' });
    coSave('Séance retirée des achats de ' + svFirst(kA));
    return;
  }
  // un achat de l'élève (ou plus aucun) : le lien séance → achat (g.achat), que REGLES.couverture lit
  if (o && (gid === 'a' || val === '')) {
    const a = gid === 'a' ? coPacks(kA).find(x => x.id === cid) : null,
      st = coStu(o);
    if (gid === 'a' && !a) return;
    // un seul élève : le lien est g.achat ; un cours de plusieurs élèves : un achat par élève (g.achatPar)
    if (a && st.length === 1) {
      o.achat = a.id;
      o.couvert = a.t;
    } else if (a) o.achatPar = Object.assign({}, o.achatPar, { [kA]: a.id });
    else {
      delete o.achat;
      delete o.couvert;
      delete o.achatPar;
    }
    coSave(a ? 'Séance rattachée à ' + (a.nom || ofLabel(a.t, a.ref)) : 'Séance détachée de son achat');
    return;
  }
  if (!o || !c) return;
  const v = sesFind(o, d),
    t = sesGet(g.id + '.' + d),
    dans = coStu(g);
  if (v) Object.keys(v).forEach(k => !['id', 'g', 'd', '_club'].includes(k) && (t[k] = v[k]));
  t.plus = [...new Set((t.plus || []).concat(coStu(o).filter(k => !dans.includes(k))))];
  if (!t.plus.length) delete t.plus;
  if (v) SEANCES.splice(SEANCES.indexOf(v), 1);
  GROUPS.splice(GROUPS.indexOf(o), 1);
  coCycleSet(g, c, (c.dates || []).concat(d));
  S.stack[S.stack.length - 1] = { v: 'seance', id: g.id + '.' + d };
  coSave('Séance rattachée à ' + c.nom);
});
document.addEventListener('change', e => {
  if (e.target.id !== 'co-s-cy') return;
  const g = grp(e.target.dataset.g),
    d = e.target.dataset.d,
    c = (g.cycles || []).find(x => x.id === e.target.value);
  if (c) coCycleSet(g, c, (c.dates || []).concat(d));
  else
    (g.cycles || []).forEach(x => {
      if ((x.dates || []).includes(d))
        coCycleSet(
          g,
          x,
          x.dates.filter(y => y !== d)
        );
      x.sans = [...new Set((x.sans || []).concat(d))]; // « Aucun » : elle ne se rattache plus toute seule
    });
  coSave(c ? 'Séance rattachée à ' + c.nom : 'Séance retirée du cycle');
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-cy-ses') return;
  e.preventDefault();
  const g = grp(e.target.dataset.id),
    c = g && (g.cycles || []).find(x => x.id === e.target.dataset.c);
  if (!c) return;
  coCycleSet(
    g,
    c,
    [...e.target.querySelectorAll('input:checked')].map(x => x.value)
  );
  closeSheet();
  coSave(plural(c.dates.length, 'séance') + ' dans ' + c.nom);
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-gof') return;
  e.preventDefault();
  const g = grp(e.target.dataset.id);
  if (!g) return;
  const o = $('co-gof-o').value,
    p = coPlanOf(o),
    c = REGLES.cycleCourant(g, TODAY);
  if (o) g.offre = o;
  else delete g.offre;
  if (p.tarif) g.tarif = p.tarif;
  if (c) {
    if (o) c.offre = o;
    else delete c.offre;
    if (p.n) c.n = p.n;
    else delete c.n;
  }
  closeSheet();
  coSave(o ? 'Formule du groupe enregistrée' : 'Le groupe ne suit plus de formule');
});
/* un cycle pas encore complet prend les séances posées ensuite pour ce groupe */
function coCyclesAuto() {
  coGroups('', true)
    .filter(g => !g.once && coIsMe(g.coach) && (g.cycles || []).some(c => c.n))
    .forEach(g => {
      const c = REGLES.cycleOuvert(g);
      if (!c) return;
      const add = REGLES.cycleAjouts(g, c, coHorsCycle(g), TODAY);
      if (add.length) c.dates = [...(c.dates || []), ...add].sort();
    });
}
Object.assign(A, {
  coGrpOf(d) {
    const g = grp(d.id);
    if (!g) return;
    const of = coOfferOf(g),
      [t, ref] = of.split(':');
    sheet(
      'Formule de ' + g.name,
      `<form class="body" id="co-gof" data-id="${g.id}"><p class="muted small">Un pack donne le nombre de séances du cycle et le tarif du groupe.</p>${ofSel('co-gof-o', 'Formule suivie par le groupe', coOfferOpts(), of)}<button class="btn full">Enregistrer</button>${of ? `<button type="button" class="btn ghost full" data-a="${t === 'pack' ? 'coPkEdit' : t === 'abo' ? 'coAbEdit' : 'coFoEdit'}" data-id="${ref}">${ic('edit')}Modifier le tarif de cette formule</button>` : `<button type="button" class="btn ghost full" data-a="open" data-v="formules">${ic('ball')}Formules et tarifs</button>`}</form>`
    );
  },
  coCycleSeances(d) {
    const g = grp(d.id),
      c = g && (g.cycles || []).find(x => x.id === d.c);
    if (!c) return;
    const E = REGLES.cycleEtat(g, c, coCycleSes(g), TODAY),
      lab = { done: 'Faite', vide: 'Pas d’appel', now: "Aujourd'hui", next: 'À venir', cx: 'Annulée' },
      etat = x => {
        const y = E.seances.find(s => s.d === x);
        if (y) return lab[y.etat];
        return x > TODAY
          ? 'À venir'
          : Object.values((sesFind(g, x) || {}).pres || {}).some(v => v === 'P')
            ? 'Faite'
            : 'Pas d’appel';
      },
      autre = x => {
        const k = REGLES.cycleDe(g, x);
        return k && k !== c ? ' · dans ' + esc(k.nom) : '';
      },
      dates = [
        ...new Set(
          coDates(g, g.from || isoIn(-365), g.to && g.to > isoIn(180) ? g.to : isoIn(180)).concat(c.dates || [])
        )
      ].sort();
    sheet(
      c.nom,
      `<form class="body" id="co-cy-ses" data-id="${g.id}" data-c="${c.id}"><p class="muted small">Coche les séances de ce cycle, même celles qui sont déjà passées.</p><div class="list">${dates.map(x => `<label class="chk" for="cs-${x}"><input type="checkbox" id="cs-${x}" value="${x}" ${(c.dates || []).includes(x) ? 'checked' : ''}>${fmtD(x)}<span class="muted small"> · ${etat(x)}${autre(x)}</span></label>`).join('')}</div><button class="btn full">Enregistrer</button></form>`
    );
  }
});

/* ---------- périodes sans cours (vacances scolaires, fermeture du club…) ----------
   g.off = [{ nom, du, au }] : le créneau du groupe ne donne pas de séance ces jours-là (data.js trainOn) ;
   une séance ajoutée à la main pendant une période (g.extra) a lieu quand même */
function coOffHtml(g) {
  if (g.once) return '';
  const hits = coVacHits().filter(x => x.g === g);
  const l = (g.off || []).slice().sort((a, b) => a.du.localeCompare(b.du)),
    past = o => o.au < TODAY;
  return `${hd(ic('ban') + 'Périodes sans cours', `<button class="chip" data-a="coOffAdd" data-id="${g.id}">${ic('plus')}Ajouter</button>`)}${
    l.length
      ? list(
          l
            .map(
              o =>
                `<div class="item"><span class="tile">${ic('cal')}</span><span class="grow${past(o) ? ' muted' : ''}"><span class="nm">${esc(o.nom || 'Pas de cours')}</span><br><span class="muted small">Du ${fmtD(o.du)} au ${fmtD(o.au)}</span></span><button class="ib" data-a="coOffDel" data-id="${g.id}" data-du="${o.du}" data-au="${o.au}" aria-label="Retirer la période ${esc(o.nom || '')}">${ic('x')}</button></div>`
            )
            .join('')
        )
      : `<div class="etat-vide">${ic('ban')}<b>Aucune période sans cours</b><span>Ajoute les vacances ou fermetures pendant lesquelles le groupe ne joue pas.</span><button class="btn ghost" data-a="coOffAdd" data-id="${g.id}">${ic('plus')}Ajouter une période</button></div>`
  }<div class="card"><div class="cokv"><span class="muted">Pendant les vacances du club</span><span class="cocyc"><span class="muted small">${g.vacClub ? 'Le cycle s’arrête' : 'Le cycle continue'}</span><button class="tg" role="switch" aria-checked="${!!g.vacClub}" data-a="coVacFollow" data-id="${g.id}" aria-label="${esc(g.name)} : suivre les vacances du club"></button></span></div>${hits.length ? `<p class="small">${plural(hits.length, 'séance tombe', 'séances tombent')} pendant des vacances : ${hits.map(x => fmtD(x.d)).join(', ')}.</p><button class="btn sm ghost full" data-a="coVacClear" data-id="${g.id}">${ic('trash')}Retirer ces séances</button>` : ''}</div>`;
}

/* ---------- vacances : celles de l'enseignant (OFFRES.conges) et celles de chaque club (OFFRES.vacClubs[club]) ----------
   rangées sur le compte de l'enseignant. Aucune séance n'est proposée pendant ses vacances ; un groupe qui suit les
   vacances du club (g.vacClub) n'en propose pas non plus pendant celles-ci. Une séance déjà programmée n'est jamais
   retirée d'office : elle est signalée, à traiter d'un geste. Copier les vacances du club est fait une fois, sans lien. */
const coVacClub = c => ((OFFRES.vacClubs || {})[c] || []).slice();
const coVacOff = g => (g.off || []).concat(OFFRES.conges || [], g.vacClub ? coVacClub(coClubOf(g)) : []);
/* les séances à venir qui tombent pendant des vacances */
function coVacHits() {
  const out = [],
    in_ = (d, l) => l.find(o => d >= o.du && d <= o.au);
  coGroups('', true)
    .filter(g => coIsGrp(g) && !coOver(g))
    .forEach(g => {
      const me = OFFRES.conges || [],
        cl = g.vacClub ? coVacClub(coClubOf(g)) : [];
      if (!me.length && !cl.length) return;
      coDates(g, isoIn(1), g.to && g.to < isoIn(365) ? g.to : isoIn(365)).forEach(d => {
        const o = !isCx(g, d) && (in_(d, me) || in_(d, cl));
        if (o) out.push({ g, d, o });
      });
    });
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
/* ---------- disponibilités : les périodes où je travaille, par jour et par lieu ----------
   le planning montre ce qui reste libre ; les élèves réservent sur ces plages depuis /Buvette. */
const COJOURS = [1, 2, 3, 4, 5, 6, 0];
const hMinTxt = n => Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + String(n % 60).padStart(2, '0') : '');
const coOccupe = d =>
  coSessions(d, d, 'me', 1)
    .filter(x => !isCx(x.g, x.d))
    .map(x => [hMin(hAt(x.g, x.d)), hMin(hAt(x.g, x.d)) + durMin(durAt(x.g, x.d))])
    // créneaux (administratif, réunion…) : pas libres non plus
    .concat(typeof crDu === 'function' ? crDu(d).map(c => [c.du, c.au]) : []);
/* ce qui reste libre un jour donné (au moins une heure) ; rien pour un jour passé */
const coLibre = d => (d < TODAY ? [] : REGLES.plagesLibres(OFFRES.dispos, d, coOccupe(d), OFFRES.conges, 60));
const coDiCren = (du, au) =>
  `<div class="row codic" style="gap:8px;align-items:flex-end"><div class="fld grow"><label>De<input class="codid" type="time" required value="${du}"></label></div><div class="fld grow"><label>À<input class="codia" type="time" required value="${au}"></label></div><button type="button" class="ib" data-a="coDiMoins" aria-label="Retirer ce créneau">${ic('x')}</button></div>`;
/* ---------- Réglages > Agenda (maquette validée le 23/11/2026) : chaque période se modifie, avec picto et durée ---------- */
if (!I.copy) I.copy = '<rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/>';
if (!I.medal) I.medal = '<path d="M8 3h8l-2 6h-4zM12 9a6 6 0 100 12 6 6 0 000-12zM12 13v4M10 15h4"/>'; // Statistiques du jour : picto « Tournoi »
const coNbJours = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5) + 1;
const coVacPC = (ey, h, body) => coPCard(ey, h, body).replace('class="card copc"', 'class="card copc copc-vac"');
const coVacAttr = (kind, o) => `data-k="${kind}" data-du="${o.du}" data-au="${o.au}"`;
function coVacRow(kind, o) {
  const passe = o.au < TODAY,
    club = kind !== 'me',
    nom = esc(o.nom || 'Vacances');
  return `<div class="covr${passe ? ' passe' : ''}${club ? ' club' : ''}"><span class="covt">${ic(club ? 'flag' : 'sun')}</span><span class="grow"><b>${nom}</b><br><span class="muted small">${fmtD(o.du)} → ${fmtD(o.au)}</span></span><span class="tag covd">${passe ? 'Passées' : plural(coNbJours(o.du, o.au), 'jour')}</span><button class="ib" data-a="coVacAdd" ${coVacAttr(kind, o)} aria-label="Modifier ${nom}">${ic('edit')}</button><button class="ib covx" data-a="coVacDel" ${coVacAttr(kind, o)} aria-label="Supprimer ${nom}">${ic('trash')}</button></div>`;
}
const coVacListe = (kind, l) =>
  l.length
    ? `<div class="covl">${l
        .slice()
        .sort((a, b) => a.du.localeCompare(b.du))
        .map(o => coVacRow(kind, o))
        .join('')}</div>`
    : '<p class="muted small">Aucune période.</p>';
function coVacCard() {
  const clubs = coClubList(),
    hits = coVacHits();
  return (
    coVacPC(
      'Disponibilités',
      'Mes vacances',
      `<p class="muted small">Pas de réservation ni de séance proposée pendant ces périodes.</p>${coVacListe('me', OFFRES.conges || [])}<div class="cotools covtools"><button class="btn sm" data-a="coVacAdd" data-k="me">${ic('plus')}Ajouter des vacances</button>${clubs.length ? `<button class="btn sm ghost" data-a="coVacCopy">${ic('copy')}Calquer sur les vacances du club</button>` : ''}</div>${hits.length ? `<span class="kicker" style="margin-top:12px">${plural(hits.length, 'séance programmée', 'séances programmées')} pendant des vacances</span><div class="list">${hits.map(x => `<button class="item" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}"><span class="tile">${ic('cal')}</span><span class="grow"><span class="nm">${esc(x.g.name)}</span><br><span class="muted small">${fmtD(x.d)} · ${esc(x.o.nom || 'Vacances')}</span></span></button>`).join('')}</div><button class="btn sm ghost full" data-a="coVacClear">${ic('trash')}Retirer ces séances</button>` : ''}`
    ) + coVacClubsCard(clubs)
  );
}
/* les vacances de chaque club, un intercalaire par club */
function coVacClubsCard(clubs) {
  if (!clubs.length) return '';
  const k = clubs.some(c => c.id === S.coVacTab) ? S.coVacTab : clubs[0].id,
    c = clubs.find(x => x.id === k);
  return coVacPC(
    'Mes clubs',
    'Vacances des clubs',
    `<div class="covtabs" role="tablist" aria-label="Clubs">${clubs.map(x => `<button role="tab" aria-selected="${x.id === k}" data-a="coVacTab" data-k="${x.id}">${esc(x.name)} · ${coVacClub(x.id).length}</button>`).join('')}</div>${coVacListe(k, coVacClub(k))}<div class="cotools covtools"><button class="btn sm" data-a="coVacAdd" data-k="${k}">${ic('plus')}Ajouter des périodes</button><button class="btn sm ghost" data-a="coVacZone" data-k="${k}">${ic('cal')}Zone scolaire A, B ou C</button></div><p class="muted small">Ces périodes de ${esc(c.name)} sont les tiennes : un autre enseignant du club règle les siennes. Rien n'est retiré du planning sans ton geste.</p>`
  );
}
const coHm = s => {
  const [h, m] = String(s).split(':').map(Number);
  return h * 60 + (m || 0);
};
function coDispoCard() {
  const l = OFFRES.dispos || [],
    dur = x => coHm(x.au) - coHm(x.du),
    total = l.reduce((n, x) => n + dur(x), 0),
    lieux = new Set(l.map(x => x.lieu).filter(Boolean)).size,
    cols = COJOURS.map(j => {
      const p = l
        .map((x, i) => [x, i])
        .filter(([x]) => +x.jour === j)
        .sort((a, b) => a[0].du.localeCompare(b[0].du));
      const t = p.reduce((n, [x]) => n + dur(x), 0);
      return `<div class="codj${p.length ? '' : ' vide'}"><div class="codjh"><b>${DA[j]}</b><span>${t ? hMinTxt(t) : '—'}</span></div>${p.map(([x, i]) => `<button class="codp" data-a="coDispoEdit" data-i="${i}" aria-label="Modifier ${DAYS[j]} ${esc(x.du)} – ${esc(x.au)}"><span class="codpt"><b>${esc(x.du)} – ${esc(x.au)}</b>${ic('edit')}</span>${x.lieu ? `<span class="codpl">${ic('pin')}<span>${esc(x.lieu)}</span></span>` : ''}</button>`).join('')}<button class="codadd" data-a="coDispoAdd" data-j="${j}" aria-label="Ajouter une période le ${DAYS[j].toLowerCase()}">${ic('plus')}Ajouter</button></div>`;
    });
  return `<section class="card copc codispo"><div class="copch"><div><span class="coey">Réservation en ligne</span><h2 class="coh2">Mes disponibilités</h2></div><div class="cotools">${l.length ? `<button class="btn sm ghost" data-a="coDispoCopy">${ic('copy')}Copier un jour sur la semaine</button>` : ''}<button class="btn sm" data-a="coDispoAdd">${ic('plus')}Ajouter une période</button></div></div><p class="muted small">Les créneaux où tes élèves peuvent réserver un cours. Touche une période pour la modifier.</p><div class="codsem">${cols.join('')}</div>${l.length ? `<p class="muted small codtot">${ic('clock')}Total : ${hMinTxt(total)} de disponibilités par semaine${lieux ? ' · ' + plural(lieux, 'lieu', 'lieux') : ''}</p>` : ''}<p class="muted small">Les élèves réservent sur ces plages depuis ta fiche dans /Buvette : il faut aussi une formule individuelle dans tes tarifs.</p></section>`;
}
const coJourChips = sel =>
  `<div class="chips codij" role="group" aria-label="Jours">${COJOURS.map(j => `<label class="chip codi"><input type="checkbox" value="${j}"${sel(j) ? ' checked' : ''}><span>${DAYS[j].slice(0, 3)}</span></label>`).join('')}</div>`;
/* page publique, agendas reliés, Calendly : chacun réserve par l'outil qu'il a, le temps de passer à l'appli */
/* l'adresse de sa page : /reservation/<nom> une fois le nom validé, sinon l'adresse d'origine /r/<club>/<clé> (qui marche toujours) */
const coResaUrl = () =>
  location.origin +
  (OFFRES.nom ? '/reservation/' + OFFRES.nom : '/r/' + encodeURIComponent(RAM.club) + '/' + encodeURIComponent(ME()));
/* nom de l'adresse : proposé d'après son nom, modifiable ; disponibilité vérifiée au fil de la saisie ; unicité garantie par le serveur */
let CO_NOM = null;
const coNomPre = () => location.origin + '/reservation/';
function coNomInit() {
  if (CO_NOM || !(window.RAM && RAM.live)) return;
  CO_NOM = { saisie: OFFRES.nom || '', msg: '', propose: '', ok: !!OFFRES.nom };
  fetch('/api/coach/nom-reservation', { credentials: 'include' })
    .then(r => r.json())
    .then(d => {
      /* le nom proposé est déjà vérifié libre par le serveur : il se valide d'un clic (avant, le bouton restait inactif) */
      if (!CO_NOM.saisie && d.propose) {
        CO_NOM.saisie = d.propose;
        CO_NOM.ok = d.propose !== OFFRES.nom;
        CO_NOM.msg = CO_NOM.ok ? 'Libre : ' + coNomPre() + d.propose : '';
      }
      render(true);
    })
    .catch(() => {});
}
function coNomBloc() {
  coNomInit();
  const n = CO_NOM || { saisie: OFFRES.nom || '', msg: '', propose: '', ok: !!OFFRES.nom },
    cur = n.saisie === OFFRES.nom;
  return `<span class="kicker" style="margin-top:12px">Adresse de ma page</span><div class="fld"><label for="co-nom">Nom dans l’adresse</label><input id="co-nom" value="${esc(n.saisie)}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="prenom-nom"></div><p class="muted small" id="co-nom-ap" style="word-break:break-all">${esc(coNomPre())}<b>${esc(n.saisie || '…')}</b></p><p class="small" id="co-nom-msg" role="status">${esc(n.msg || (cur ? 'C’est l’adresse actuelle de ta page.' : ''))}</p><div class="ctl" style="flex-wrap:wrap"><button class="btn sm grow" data-a="coNomOk"${n.ok && !cur ? '' : ' disabled'}>${ic('check')}Valider cette adresse</button>${n.propose ? `<button class="btn sm ghost grow" data-a="coNomVariante">${ic('edit')}Utiliser ${esc(n.propose)}</button>` : ''}</div><p class="muted small">Les anciennes adresses continuent de marcher et te restent réservées.</p>`;
}
let coNomT = 0;
document.addEventListener('input', e => {
  if (e.target.id !== 'co-nom' || !CO_NOM) return;
  const v = e.target.value.trim();
  CO_NOM.saisie = v;
  CO_NOM.ok = false;
  CO_NOM.propose = '';
  const ap = $('co-nom-ap'),
    msg = $('co-nom-msg'),
    ok = document.querySelector('[data-a="coNomOk"]');
  if (ap) ap.innerHTML = esc(coNomPre()) + '<b>' + esc(v || '…') + '</b>';
  if (ok) ok.disabled = true;
  clearTimeout(coNomT);
  coNomT = setTimeout(() => {
    fetch('/api/coach/nom-reservation?nom=' + encodeURIComponent(v), { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (CO_NOM.saisie !== v) return;
        CO_NOM.ok = !!d.libre && d.nom === OFFRES.nom ? false : !!d.libre;
        CO_NOM.propose = d.propose || '';
        CO_NOM.msg = d.libre
          ? d.nom === OFFRES.nom
            ? 'C’est l’adresse actuelle de ta page.'
            : 'Libre : ' + coNomPre() + d.nom
          : d.erreur || '';
        if (d.nom && d.nom !== v) CO_NOM.msg += ' (écrit : ' + d.nom + ')';
        CO_NOM.saisie = v;
        const m = $('co-nom-msg'),
          b = document.querySelector('[data-a="coNomOk"]'),
          ap2 = $('co-nom-ap');
        if (m) m.textContent = CO_NOM.msg;
        if (ap2 && d.nom) ap2.innerHTML = esc(coNomPre()) + '<b>' + esc(d.nom) + '</b>';
        if (b) b.disabled = !CO_NOM.ok;
        const old = document.querySelector('[data-a="coNomVariante"]');
        if (old) old.remove();
        if (CO_NOM.propose && b)
          b.insertAdjacentHTML(
            'afterend',
            `<button class="btn sm ghost grow" data-a="coNomVariante">${ic('edit')}Utiliser ${esc(CO_NOM.propose)}</button>`
          );
      })
      .catch(() => {});
  }, 300);
});
const coCopie = (t, msg) =>
  navigator.clipboard
    ? navigator.clipboard.writeText(t).then(
        () => toast(msg),
        () => toast(t)
      )
    : toast(t);
/* Google Agenda en temps réel : l'enseignant partage un agenda avec le compte de /RAM, et colle son identifiant */
function coGoogleSheet(x) {
  const titre = 'Google Agenda en temps réel';
  if (!x.dispo)
    return sheet(
      titre,
      `<div class="body"><p class="muted small">Cet envoi n’est pas encore activé sur /RAM. Le lien de tes cours reste disponible.</p></div>`
    );
  if (x.cal)
    return sheet(
      titre,
      `<div class="body"><p><b>Agenda relié</b></p><p class="muted small">${esc(x.cal)}</p><p class="muted small">${x.seances} séance${x.seances > 1 ? 's' : ''} à venir dans l’agenda. Chaque changement y arrive en quelques secondes.</p>${x.erreur ? `<p class="small" style="color:var(--danger,#c0392b)">Dernier envoi en échec, il sera retenté : ${esc(x.erreur)}</p>` : ''}<div class="fld"><label class="chk" for="co-gcal"><input type="checkbox" id="co-gcal" data-a="coGoogleCal"${x.calendly ? ' checked' : ''}>Ajouter aussi les cours pris sur Calendly</label></div><p class="muted small">Calendly pose déjà ses rendez-vous dans l’agenda que tu lui as relié. Coche cette case s’ils n’arrivent pas dans celui-ci, sinon ils apparaîtraient deux fois.</p><p class="muted small">Si tu as aussi ajouté le lien de tes cours dans Google Agenda, retire-le, sinon chaque séance apparaît deux fois.</p><button type="button" class="btn full ghost" data-a="coGoogleDel">${ic('x')}Retirer cet agenda</button></div>`
    );
  sheet(
    titre,
    `<form class="body" id="co-gag"><p class="muted small">1. Dans Google Agenda sur ordinateur : Autres agendas, Créer un agenda. Sa couleur sera celle de tes séances.</p><p class="muted small">2. Dans les paramètres de cet agenda, Partager avec des personnes : ajoute l’adresse ci-dessous, droit « Apporter des modifications aux événements ».</p><p class="small" style="word-break:break-all">${esc(x.compte)}</p><button type="button" class="btn sm ghost full" data-a="coGoogleCopie" data-v="${esc(x.compte)}">${ic('edit')}Copier cette adresse</button><p class="muted small">3. Plus bas dans les mêmes paramètres, Intégrer l’agenda : copie l’ID de l’agenda et colle-le ici.</p><div class="fld"><label for="co-gc">ID de l’agenda</label><input id="co-gc" required autocomplete="off" placeholder="…@group.calendar.google.com"></div><button class="btn full">Relier</button></form>`
  );
}
/* l'état réel de ses agendas : une adresse enregistrée mais illisible ne bloque aucun créneau, il doit le voir */
let CO_CAL = null;
function coCalEtats(cals) {
  if (CO_CAL || !cals.length || !(window.RAM && RAM.live)) return;
  CO_CAL = [];
  fetch('/api/coach/agenda-verifier', { credentials: 'include' })
    .then(r => r.json())
    .then(x => {
      CO_CAL = x.agendas || [];
      render(true);
    })
    .catch(() => {});
}
function coCalTxt(i) {
  const e = (CO_CAL || [])[i];
  if (e && !e.ok)
    return `<strong>Agenda ${i + 1} illisible : il ne bloque aucun créneau.</strong> ${coCalRaison(e.raison)}`;
  return e ? `Agenda ${i + 1} relié et lu` : `Agenda ${i + 1} relié`;
}
function coCalRaison(r) {
  if (r === 'privee')
    return 'Google refuse cette adresse : prends l’« Adresse secrète au format iCal » de ton agenda, pas l’adresse publique.';
  if (r === 'hote') return 'Seules les adresses de Google Agenda, Outlook et iCloud sont acceptées.';
  if (r === 'format') return 'Cette adresse ne donne pas un agenda : prends celle qui finit par .ics.';
  return 'L’agenda ne répond pas pour le moment : réessaie dans un instant.';
}
function coOutilsCard() {
  const live = !!(window.RAM && RAM.live),
    ouverte = live && OFFRES.page === RAM.club,
    cals = OFFRES.icals || [];
  coCalEtats(cals);
  return coPCard(
    'Réservation',
    'Mes outils de réservation',
    `<span class="kicker">Page publique, sans compte</span>${
      ouverte
        ? `<p class="muted small">Ta page est ouverte. Pour le site ou la boutique Shopify, colle le bloc dans une section « Liquid personnalisé ».</p>${coNomBloc()}<a class="btn sm ghost full" href="${esc(coResaUrl())}" target="_blank" rel="noopener" style="margin-bottom:8px">${ic('globe')}Page de réservation</a><div class="ctl" style="flex-wrap:wrap"><button class="btn sm grow" data-a="coResaLien">${ic('cal')}Copier le lien</button><button class="btn sm ghost grow" data-a="coResaBloc">${ic('edit')}Copier le bloc</button><button class="btn sm ghost grow" data-a="coResaPage" data-v="0">${ic('x')}Fermer la page</button></div>`
        : `<p class="muted small">Quelqu’un sans compte réserve un cours individuel sur tes plages libres : questionnaire, confirmation par e-mail, annulation jusqu’à 24 h avant.</p><button class="btn sm ghost full" data-a="coResaPage" data-v="1">${ic('cal')}Ouvrir ma page dans ce club</button>`
    }<span class="kicker" style="margin-top:12px">Google Agenda</span><p class="muted small">Tes séances arrivent dans Google Agenda dès qu’elles sont posées ou réservées, avec le nom de l’élève.</p><button class="btn sm full" data-a="coGoogle">${ic('cal')}Envoyer en temps réel</button><p class="muted small">Pour Outlook ou iCloud, ou sans cet envoi : le lien de tes cours. Google ne le relit qu’environ toutes les 12 h.</p><button class="btn sm ghost full" data-a="coAgendaLien">${ic('cal')}Copier le lien de mes cours</button><p class="muted small">Dans l’autre sens, ce qui est posé dans ton agenda n’est plus réservable dans l’appli : ajoute son adresse secrète au format iCal.</p>${cals.map((u, i) => `<div class="cokv"><span class="muted small">${coCalTxt(i)}</span><button class="ib" data-a="coIcalDel" data-i="${i}" aria-label="Retirer l’agenda ${i + 1}">${ic('x')}</button></div>`).join('')}${cals.length < 5 ? `<button class="btn sm ghost full" data-a="coIcalAdd">${ic('plus')}Relier un agenda</button>` : ''}<span class="kicker" style="margin-top:12px">Calendly</span><p class="muted small">Il reste en service : ton lien (« Lien de réservation » de ta fiche) est proposé à côté de la réservation dans l’appli, et chaque réservation Calendly arrive à ton planning. Par défaut, Calendly la pose lui-même dans son agenda ; sinon, coche la case « Ajouter aussi les cours pris sur Calendly » dans Google Agenda.</p><button class="btn sm ghost full" data-a="coCalendly">${ic('plus')}Relier mon compte Calendly</button>`
  );
}
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'co-gag') {
    e.preventDefault();
    fetch('/api/coach/google-agenda', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cal: $('co-gc').value.trim() })
    })
      .then(r => r.json())
      .then(x => {
        if (x.error) return toast(x.error);
        closeSheet();
        toast('Agenda relié : tes séances arrivent');
      })
      .catch(() => toast('Connexion impossible'));
  }
  if (f.id === 'co-ical') {
    e.preventDefault();
    const adresse = $('co-ic').value.trim();
    if (!(window.RAM && RAM.live)) {
      OFFRES.icals = (OFFRES.icals || []).concat(adresse);
      closeSheet();
      return ofSave('Agenda relié');
    }
    fetch('/api/coach/agenda-verifier', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: adresse })
    })
      .then(r => r.json())
      .then(x => {
        if (x.error) return toast(x.error);
        if (!x.ok) {
          $('co-ic-err').textContent = coCalRaison(x.raison);
          return;
        }
        OFFRES.icals = (OFFRES.icals || []).concat(adresse);
        CO_CAL = null;
        closeSheet();
        ofSave(
          `Agenda relié : ${x.evenements} événement${x.evenements > 1 ? 's' : ''} lu${x.evenements > 1 ? 's' : ''}`
        );
      })
      .catch(() => toast('Connexion impossible'));
  }
  if (f.id === 'co-cal') {
    e.preventDefault();
    if (!(window.RAM && RAM.live)) return toast('Démonstration : rien n’est relié');
    fetch('/api/coach/calendly', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: $('co-ct').value })
    })
      .then(r => r.json().then(x => (r.ok ? x : Promise.reject(new Error(x.error)))))
      .then(x => {
        closeSheet();
        toast('Calendly relié' + (x.email ? ' : ' + x.email : ''));
      })
      .catch(x => toast(x.message || 'Calendly indisponible'));
  }
});
Object.assign(A, {
  coResaPage(d) {
    if (!(window.RAM && RAM.live)) return toast('Démonstration : la page s’ouvre depuis ton compte');
    if (d.v === '1') OFFRES.page = RAM.club;
    else delete OFFRES.page;
    ofSave(d.v === '1' ? 'Page ouverte' : 'Page fermée');
  },
  coResaLien() {
    coCopie(coResaUrl(), 'Lien copié');
  },
  /* valider le nom de l'adresse : le serveur garantit l'unicité (même si deux enseignants valident en même temps) */
  coNomOk() {
    if (!CO_NOM || !CO_NOM.ok) return;
    fetch('/api/coach/nom-reservation', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nom: CO_NOM.saisie })
    })
      .then(r => r.json().then(d => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          CO_NOM.ok = false;
          CO_NOM.propose = d.propose || '';
          CO_NOM.msg = d.error || 'Adresse refusée.';
          return render(true);
        }
        OFFRES.nom = d.nom;
        CO_NOM = null;
        render(true);
        toast('Adresse enregistrée : ' + coResaUrl());
      })
      .catch(() => toast('Connexion impossible'));
  },
  coNomVariante() {
    if (!CO_NOM || !CO_NOM.propose) return;
    CO_NOM.saisie = CO_NOM.propose;
    CO_NOM.propose = '';
    CO_NOM.ok = true;
    CO_NOM.msg = 'Libre : ' + coNomPre() + CO_NOM.saisie;
    render(true);
  },
  coResaBloc() {
    coCopie(
      `<iframe src="${coResaUrl()}" title="Réserver un cours" style="width:100%;height:1100px;border:0" loading="lazy"></iframe>`,
      'Bloc copié'
    );
  },
  coAgendaLien() {
    if (!(window.RAM && RAM.live)) return toast('Démonstration : le lien vient de ton compte');
    fetch('/api/coach/agenda-lien', { credentials: 'include' })
      .then(r => r.json())
      .then(x => coCopie(x.lien, 'Lien copié : il est privé, ne le partage pas'))
      .catch(() => toast('Lien indisponible'));
  },
  coGoogle() {
    if (!(window.RAM && RAM.live)) return toast('Démonstration : rien n’est relié');
    fetch('/api/coach/google-agenda', { credentials: 'include' })
      .then(r => r.json())
      .then(coGoogleSheet)
      .catch(() => toast('Réglage indisponible'));
  },
  coGoogleCopie(d) {
    coCopie(d.v, 'Adresse copiée');
  },
  coGoogleCal(d, el) {
    const oui = !!el.checked;
    fetch('/api/coach/google-agenda', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ calendly: oui })
    })
      .then(r => r.json())
      .then(x => {
        if (x.error) {
          el.checked = !oui;
          return toast(x.error);
        }
        toast(
          oui ? 'Les cours Calendly arrivent aussi dans cet agenda' : 'Les cours Calendly sont retirés de cet agenda'
        );
      })
      .catch(() => {
        el.checked = !oui;
        toast('Connexion impossible');
      });
  },
  coGoogleDel() {
    fetch('/api/coach/google-agenda', { method: 'DELETE', credentials: 'include' })
      .then(r => r.json())
      .then(() => {
        closeSheet();
        toast('Agenda retiré, ses séances à venir sont effacées');
      })
      .catch(() => toast('Connexion impossible'));
  },
  coIcalAdd() {
    sheet(
      'Relier un agenda',
      `<form class="body" id="co-ical"><div class="fld"><label for="co-ic">Adresse secrète au format iCal</label><input id="co-ic" required autocomplete="off" placeholder="https://calendar.google.com/calendar/ical/…"></div><p class="small" id="co-ic-err" role="alert"></p><button class="btn full">Relier</button><p class="muted small">Dans Google Agenda sur ordinateur : Paramètres, ton agenda, Intégrer l’agenda, Adresse secrète au format iCal. Pas l’adresse publique : Google la refuse tant que l’agenda est privé, et il vaut mieux qu’il le reste. Un ajout dans ton agenda compte ici sous 10 minutes. Seules les heures sont lues, jamais les titres. Les journées entières ne bloquent rien. Google, Outlook et iCloud seulement.</p></form>`
    );
  },
  coIcalDel(d) {
    OFFRES.icals = (OFFRES.icals || []).filter((x, i) => i !== +d.i);
    CO_CAL = null;
    ofSave('Agenda retiré');
  },
  coCalendly() {
    sheet(
      'Relier mon compte Calendly',
      `<form class="body" id="co-cal"><div class="fld"><label for="co-ct">Jeton personnel Calendly</label><input id="co-ct" type="password" required autocomplete="off"></div><button class="btn full">Relier</button><p class="muted small">Dans Calendly : Intégrations, API et webhooks. Le jeton sert une seule fois, à inscrire /RAM auprès de Calendly : il n’est pas gardé.</p></form>`
    );
  }
});
Object.assign(A, {
  coDispoAdd(d) {
    sheet(
      'Périodes de travail',
      `<form class="body" id="co-dispo"><div class="fld"><span class="lbl">Jours</span>${coJourChips(j => (d.j != null && d.j !== '' ? +d.j === j : j >= 1 && j <= 5))}</div><div class="fld"><span class="lbl">Créneaux</span><div id="co-di-cr">${coDiCren('09:00', '12:00')}${coDiCren('14:00', '18:00')}</div><button type="button" class="btn sm ghost full" data-a="coDiPlus">${ic('plus')}Ajouter un créneau</button></div>${O('co-di-l', 'Lieu (facultatif)', 'Le club, le nom d’un site…')}<button class="btn full">Enregistrer</button></form>`
    );
  },
  coDiPlus() {
    $('co-di-cr').insertAdjacentHTML('beforeend', coDiCren('18:00', '20:00'));
  },
  coDiMoins(d, el) {
    const l = document.querySelectorAll('#co-di-cr .codic');
    if (l.length > 1 && el) el.closest('.codic').remove();
  },
  coDispoDel(d) {
    OFFRES.dispos = (OFFRES.dispos || []).filter((x, i) => i !== +d.i);
    closeSheet();
    ofSave('Période retirée');
  },
  /* modifier une période : jours, heures, lieu ; d'autres jours cochés reçoivent la même période */
  coDispoEdit(d) {
    const x = (OFFRES.dispos || [])[+d.i];
    if (!x) return;
    sheet(
      'Modifier la période',
      `<form class="body" id="co-dispoe" data-i="${d.i}"><div class="fld"><span class="lbl">Jours</span>${coJourChips(j => j === +x.jour)}<p class="muted small">Coche d’autres jours pour y créer la même période.</p></div><div class="row" style="gap:8px"><div class="fld grow"><label for="co-de-d">De</label><input id="co-de-d" type="time" required value="${esc(x.du)}"></div><div class="fld grow"><label for="co-de-a">À</label><input id="co-de-a" type="time" required value="${esc(x.au)}"></div></div>${O('co-de-l', 'Lieu (facultatif)', 'Le club, le nom d’un site…', x.lieu || '')}<div class="cotools"><button class="btn">${ic('check')}Enregistrer</button><button type="button" class="btn ghost" data-a="coDispoDel" data-i="${d.i}">${ic('trash')}Supprimer</button></div></form>`
    );
  },
  /* copier les périodes d'un jour sur d'autres jours (celles de ces jours sont remplacées) */
  coDispoCopy() {
    const l = OFFRES.dispos || [],
      avec = COJOURS.filter(j => l.some(x => +x.jour === j));
    if (!avec.length) return toast('Ajoute d’abord une période');
    sheet(
      'Copier un jour sur la semaine',
      `<form class="body" id="co-dispoc"><div class="fld"><label for="co-dc-j">Jour à copier</label><select id="co-dc-j">${avec
        .map(
          j =>
            `<option value="${j}">${DAYS[j]} · ${l
              .filter(x => +x.jour === j)
              .map(x => x.du + '–' + x.au)
              .join(', ')}</option>`
        )
        .join(
          ''
        )}</select></div><div class="fld"><span class="lbl">Sur les jours</span>${coJourChips(j => j >= 1 && j <= 5 && j !== avec[0])}</div><p class="muted small">Les périodes des jours cochés sont remplacées par celles du jour copié.</p><button class="btn full">${ic('copy')}Copier</button></form>`
    );
  },
  /* ajouter des vacances, ou modifier une période (d.du et d.au : la période d'origine) */
  coVacAdd(d) {
    const l = d.k === 'me' ? OFFRES.conges || [] : coVacClub(d.k),
      o = d.du ? l.find(x => x.du === d.du && x.au === d.au) : null,
      n = o ? coVacHits().filter(x => x.d >= o.du && x.d <= o.au).length : 0;
    sheet(
      o ? 'Modifier les vacances' : d.k === 'me' ? 'Mes vacances' : 'Vacances du club',
      `<form class="body" id="co-vac" data-k="${d.k}" data-old="${o ? o.du + '|' + o.au : ''}">${O('co-va-n', 'Nom', 'Vacances de Noël, stage, fermeture…', o ? o.nom || '' : '')}<div class="row" style="gap:8px"><div class="fld grow"><label for="co-va-d">Du</label><input id="co-va-d" type="date" required value="${o ? o.du : isoIn(1)}"></div><div class="fld grow"><label for="co-va-a">Au</label><input id="co-va-a" type="date" required value="${o ? o.au : isoIn(8)}"></div></div>${o ? `<p class="muted small covinfo">${ic('cal')}${plural(coNbJours(o.du, o.au), 'jour')}${n ? ' · ' + plural(n, 'séance de groupe concernée', 'séances de groupe concernées') : ''}</p>` : ''}<div class="cotools"><button class="btn">${ic('check')}Enregistrer</button>${o ? `<button type="button" class="btn ghost" data-a="coVacDel" ${coVacAttr(d.k, o)}>${ic('trash')}Supprimer</button>` : ''}</div></form>`
    );
  },
  coVacDel(d) {
    const keep = l => (l || []).filter(o => !(o.du === d.du && o.au === d.au));
    if (d.k === 'me') OFFRES.conges = keep(OFFRES.conges);
    else OFFRES.vacClubs = Object.assign({}, OFFRES.vacClubs, { [d.k]: keep(coVacClub(d.k)) });
    closeSheet();
    ofSave('Période retirée');
  },
  coVacTab(d) {
    S.coVacTab = d.k;
    render(true);
  },
  /* les vacances scolaires d'une zone, lues sur le serveur (données de l'Éducation nationale) */
  coVacZone(d) {
    sheet(
      'Zone scolaire',
      `<div class="body"><p class="muted small">Ajoute à ce club les vacances scolaires de l’année en cours et de la suivante. Les périodes déjà notées ne sont pas doublées.</p><div class="covzone">${['A', 'B', 'C'].map(z => `<button class="btn" data-a="coVacZoneGo" data-k="${d.k}" data-z="${z}">Zone ${z}</button>`).join('')}</div></div>`
    );
  },
  coVacZoneGo(d) {
    if (!(window.RAM && RAM.user)) return toast('Démonstration : calendrier scolaire indisponible');
    fetch('/api/vacances-scolaires?zone=' + d.z, { credentials: 'include' })
      .then(r => r.json())
      .then(x => {
        if (!x.periodes) return toast(x.error || 'Le calendrier scolaire n’a pas pu être lu');
        const l = coVacClub(d.k),
          neuves = x.periodes.filter(p => !l.some(o => o.du <= p.au && p.du <= o.au));
        closeSheet();
        if (!neuves.length) return toast('Ces vacances sont déjà notées');
        OFFRES.vacClubs = Object.assign({}, OFFRES.vacClubs, { [d.k]: l.concat(neuves) });
        ofSave(plural(neuves.length, 'période ajoutée', 'périodes ajoutées') + ' · zone ' + d.z);
      })
      .catch(() => toast('Le calendrier scolaire n’a pas pu être lu'));
  },
  /* la copie : une fois, à refaire si besoin. Plusieurs clubs : on choisit lequel */
  coVacCopy(d) {
    const clubs = coClubList();
    if (!d.c && clubs.length > 1)
      return sheet(
        'Quel club copier ?',
        `<div class="body"><div class="list">${clubs.map(c => `<button class="item" data-a="coVacCopy" data-c="${c.id}"><span class="tile">${ic('club')}</span><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="muted small">${plural(coVacClub(c.id).length, 'période')}</span></span></button>`).join('')}</div></div>`
      );
    const c = d.c || clubs[0].id,
      l = coVacClub(c);
    if (!l.length) return toast('Ce club n’a aucune période de vacances');
    const seen = new Set((OFFRES.conges || []).map(o => o.du + o.au));
    OFFRES.conges = (OFFRES.conges || []).concat(l.filter(o => !seen.has(o.du + o.au)));
    closeSheet();
    ofSave('Vacances du club copiées dans les tiennes');
  },
  coVacFollow(d) {
    const g = grp(d.id);
    if (g.vacClub) delete g.vacClub;
    else g.vacClub = true;
    coSave(g.vacClub ? 'Le groupe suit les vacances du club' : 'Le groupe continue pendant les vacances du club');
  },
  /* le geste : retirer les séances concernées (d'un groupe, ou toutes). Personne n'est prévenu, comme « Supprimer » */
  coVacClear(d) {
    const l = coVacHits().filter(x => !d.id || x.g.id === d.id);
    if (
      !confirm(
        plural(l.length, 'séance', 'séances') +
          ' retirée' +
          (l.length > 1 ? 's' : '') +
          ' du planning. Les élèves ne sont pas prévenus. Continuer ?'
      )
    )
      return;
    l.forEach(x => coDateOff(x.g, x.d));
    coSave(plural(l.length, 'séance retirée', 'séances retirées'));
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-dispo') return;
  e.preventDefault();
  const jours = [...e.target.querySelectorAll('.codij input:checked')].map(x => +x.value),
    cren = [...e.target.querySelectorAll('.codic')].map(r => ({
      du: r.querySelector('.codid').value,
      au: r.querySelector('.codia').value
    })),
    lieu = $('co-di-l').value.trim().slice(0, 60);
  if (!jours.length) return toast('Choisis au moins un jour');
  if (cren.some(x => !x.du || !x.au || x.au <= x.du)) return toast('La fin de chaque créneau doit suivre son début');
  const l = OFFRES.dispos || [],
    neufs = jours
      .flatMap(jour => cren.map(x => Object.assign({ jour, du: x.du, au: x.au }, lieu ? { lieu } : {})))
      .filter(n => !l.some(x => +x.jour === n.jour && x.du === n.du && x.au === n.au));
  if (!neufs.length) return (closeSheet(), toast('Ces créneaux sont déjà enregistrés'));
  OFFRES.dispos = l.concat(neufs);
  closeSheet();
  ofSave(plural(neufs.length, 'période enregistrée', 'périodes enregistrées'));
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-vac') return;
  e.preventDefault();
  const k = e.target.dataset.k,
    nom = $('co-va-n').value.trim().slice(0, 60),
    du = $('co-va-d').value,
    au = $('co-va-a').value;
  if (!du || !au || au < du) return toast('La fin doit suivre le début');
  const o = { nom, du, au },
    [od, oa] = (e.target.dataset.old || '').split('|'),
    sans = l => (od ? l.filter(x => !(x.du === od && x.au === oa)) : l);
  if (k === 'me') OFFRES.conges = sans(OFFRES.conges || []).concat(o);
  else OFFRES.vacClubs = Object.assign({}, OFFRES.vacClubs, { [k]: sans(coVacClub(k)).concat(o) });
  closeSheet();
  ofSave(od ? 'Période modifiée' : 'Période enregistrée');
});
/* une période modifiée, ou les périodes d'un jour copiées sur d'autres */
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id !== 'co-dispoe' && f.id !== 'co-dispoc') return;
  e.preventDefault();
  const l = OFFRES.dispos || [],
    jours = [...f.querySelectorAll('.codij input:checked')].map(x => +x.value);
  if (!jours.length) return toast('Choisis au moins un jour');
  if (f.id === 'co-dispoe') {
    const du = $('co-de-d').value,
      au = $('co-de-a').value,
      lieu = $('co-de-l').value.trim().slice(0, 60);
    if (!du || !au || au <= du) return toast('La fin doit suivre le début');
    const reste = l.filter((x, i) => i !== +f.dataset.i),
      neufs = jours
        .map(jour => Object.assign({ jour, du, au }, lieu ? { lieu } : {}))
        .filter(n => !reste.some(x => +x.jour === n.jour && x.du === n.du && x.au === n.au));
    OFFRES.dispos = reste.concat(neufs);
    closeSheet();
    return ofSave('Période modifiée');
  }
  const src = +$('co-dc-j').value,
    cibles = jours.filter(j => j !== src),
    modele = l.filter(x => +x.jour === src);
  if (!cibles.length) return toast('Choisis un autre jour que celui copié');
  OFFRES.dispos = l
    .filter(x => !cibles.includes(+x.jour))
    .concat(cibles.flatMap(jour => modele.map(x => Object.assign({}, x, { jour }))));
  closeSheet();
  ofSave('Périodes copiées sur ' + plural(cibles.length, 'jour'));
});

/* ---------- lieu : en salle par défaut, un interrupteur pour la saison en extérieur ----------
   g.defLoc : lieu des prochaines séances ; g.loc[date] : un jour précis (« Passer en salle » s'il pleut).
   g.locPref : le lieu a été choisi par l'enseignant. Les groupes créés avant la règle « en salle par défaut »
   (où « Extérieur » n'était qu'une valeur par défaut) passent une fois en salle (coLocInit). */
const coLocTg = g => {
  const out = g.defLoc === 'Extérieur';
  return `<div class="cokv"><span class="muted coki">${ic(out ? 'sun' : 'home')}${out ? 'Saison en extérieur · « Passer en salle » s’il pleut' : 'En salle · saison en extérieur au printemps'}</span><span class="cocyc"><span class="muted small">Extérieur</span><button class="tg" role="switch" aria-checked="${out}" data-a="coLocSeason" data-id="${g.id}" aria-label="${esc(g.name)} : ${out ? 'repasser en salle' : 'passer la saison en extérieur'}"></button></span></div>`;
};
function coLocInit() {
  coGroups('', true).forEach(g => {
    if (g.locPref || g.old) return;
    if (g.defLoc !== 'En salle') g.defLoc = 'En salle';
    g.locPref = 1;
  });
}

/* renommer un groupe : sa discussion dans /Buvette suit (dans ce club, ou dans le club du groupe s'il est ailleurs) */
function coGrpRename(g, nom) {
  const avant = g.name;
  g.name = nom;
  const c = chans.find(x => x.id === g.id && !g._club);
  if (c && (!c.name || c.name === avant)) c.name = nom;
  const X = g._club && CO_EXT[g._club];
  if (X && X.base && X.chans && X.chans.has(g.id))
    fetch('/api/ram/c/' + g._club + '/ops', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ops: [{ coll: 'chan', id: g.id, op: 'patch', patch: [{ p: ['name'], t: 'set', v: nom }] }]
      })
    }).catch(() => {});
}

/* ---------- reporter une séance, ou changer la date d'une seule ----------
   Reporter : la séance glisse à l'occurrence suivante du groupe (une semaine, deux pour un groupe une semaine sur
   deux, en sautant les périodes sans cours) et toutes les suivantes glissent avec elle, thèmes compris : la suite
   des thèmes prévus est gardée ; un cycle ou un pack se termine une occurrence plus tard.
   Changer la date : seule cette séance change de jour (avec son thème, son appel et son bilan). */
/* prochaine occurrence du créneau après une date, sans tenir compte de la fin du cycle */
function coNextOcc(g, after) {
  const free = Object.assign({}, g, { to: null });
  for (let i = 1; i <= 120; i++) {
    const d = isoIn(i, after);
    if (trainOn(free, d) && !(g.extra || []).includes(d)) return d;
  }
  return isoIn(7 * (g.every || 1), after);
}
/* une séance (thème, appel, bilan) passe d'une date à une autre */
function coSesMove(g, from, to) {
  (g.cycles || []).forEach(c => (c.dates = [...new Set((c.dates || []).map(x => (x === from ? to : x)))].sort()));
  // une heure réglée pour ce jour-là suit la séance
  ['hr', 'du'].forEach(k => {
    if (g[k] && g[k][from] && from !== to) {
      g[k][to] = g[k][from];
      delete g[k][from];
    }
  });
  const s = SEANCES.find(x => x.id === g.id + '.' + from && (x._club || '') === (g._club || ''));
  if (!s) return;
  const t = sesGet(g.id + '.' + to);
  Object.keys(s).forEach(k => !['id', 'g', 'd', '_club'].includes(k) && (t[k] = s[k]));
  SEANCES.splice(SEANCES.indexOf(s), 1);
}
/* une date du groupe disparaît, une autre apparaît (séance déplacée : skip et extra, comme data.js trainOn) */
function coDateOff(g, d) {
  (g.cycles || []).forEach(c => (c.dates = (c.dates || []).filter(x => x !== d)));
  if ((g.extra || []).includes(d)) g.extra = g.extra.filter(x => x !== d);
  ['hr', 'du'].forEach(k => {
    if (g[k] && g[k][d]) {
      delete g[k][d];
      if (!Object.keys(g[k]).length) delete g[k];
    }
  });
  if (trainOn(g, d)) g.skip = (g.skip || []).concat(d);
}
function coDateOn(g, d) {
  g.skip = (g.skip || []).filter(x => x !== d);
  if (!trainOn(g, d)) g.extra = (g.extra || []).concat(d).sort();
}

/* heures proposées pour une séance : de 7 h à 23 h 45, tous les quarts d'heure (l'heure actuelle en plus si besoin) */
function coHeures(cur) {
  const l = [];
  for (let m = 7 * 60; m <= 23 * 60 + 45; m += 15) l.push(hMinTxt(m));
  if (cur && !l.includes(cur)) l.push(cur);
  return l.sort((a, b) => hMin(a) - hMin(b));
}

/* durées proposées : de 30 min à 3 h, tous les quarts d'heure (la durée actuelle en plus si besoin) */
function coDurees(cur) {
  const l = [];
  for (let m = 30; m <= 180; m += 15) l.push(m < 60 ? m + ' min' : hMinTxt(m));
  if (cur && !l.includes(cur)) l.push(cur);
  return l.sort((a, b) => durMin(a) - durMin(b));
}

/* ---------- Programmer des séances ---------- */
/* les dates proposées : à partir d'une date, chaque semaine ou une semaine sur deux */
function coPlanDates(start, n, step, off) {
  const out = [],
    shut = d => (off || []).some(o => d >= o.du && d <= o.au);
  for (let d = start, k = 0; out.length < Math.min(n, 60) && k < 200; d = isoIn(step, d), k++)
    if (!shut(d)) out.push(d);
  return out;
}
/* les dates d'un cycle : les séances du groupe à partir de cette date (faites ou non), puis celles à proposer */
function coPlanDetect(g, start, n, step) {
  const deja = coDates(g, start, g.to && g.to > isoIn(180) ? g.to : isoIn(180)).filter(
    d => !isCx(g, d) && !REGLES.cycleDe(g, d)
  );
  const out = deja.slice(0, n);
  if (out.length >= n || g.libre) return out; // groupe sans créneau : seulement les dates déjà posées, jamais de dates inventées
  const suite = out.length ? isoIn(step || 7, out[out.length - 1]) : start;
  return out.concat(coPlanDates(suite, n - out.length, step || 7, coVacOff(g)));
}
/* première date utile : la prochaine séance du créneau du groupe */
function coPlanStart(g) {
  for (let i = 1; i < 15; i++) if (trainOn(g, isoIn(i)) && !(g.to && isoIn(i) > g.to)) return isoIn(i);
  for (let i = 1; i < 8; i++) if (coDow(isoIn(i)) === g.day) return isoIn(i);
  return isoIn(1);
}
/* nombre de séances et tarif d'un produit (formule, pack, abonnement) */
function coPlanOf(v) {
  const [t, ref] = String(v || '').split(':');
  if (t === 'pack') {
    const p = OFFRES.packs.find(x => x.id === ref);
    return p ? { n: p.seances, tarif: { mode: 'eleve', prix: Math.round((p.prix / p.seances) * 100) / 100 } } : {};
  }
  if (t === 'f') {
    const f = OFFRES.formules.find(x => x.id === ref);
    return f ? { n: 0, tarif: { mode: f.par === 'personne' ? 'eleve' : 'seance', prix: f.prix } } : {};
  }
  if (t === 'abo') {
    const a = OFFRES.abos.find(x => x.id === ref);
    return a ? { n: 0, abo: a } : {};
  }
  return {};
}
const coPlanRow = (d, i) =>
  `<div class="row coplr" style="gap:8px"><span class="muted small" style="width:28px">${i + 1}</span><input type="date" class="co-pd grow" value="${d}" aria-label="Date de la séance ${i + 1}"><button type="button" class="ib" data-a="coPlanRm" aria-label="Retirer cette date">${ic('x')}</button></div>`;
function coPlanPaint(dates) {
  const box = $('co-pl-dates');
  if (!box) return;
  box.innerHTML = dates.map(coPlanRow).join('') || '<p class="muted small">Aucune date : ajoute-en une.</p>';
  const n = $('co-pl-cnt');
  if (n) n.textContent = plural(dates.length, 'séance');
}
const coPlanRead = () =>
  [...document.querySelectorAll('#co-plan .co-pd')].map(i => i.value).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d));

Object.assign(A, {
  /* saison en extérieur : les prochaines séances changent de lieu (un jour déjà réglé à la main l'est encore) ;
     élèves et parents prévenus */
  coLocSeason(d) {
    const g = grp(d.id);
    if (!g) return;
    const nl = g.defLoc === 'Extérieur' ? 'En salle' : 'Extérieur';
    g.defLoc = nl;
    g.locPref = 1;
    if (g.loc) Object.keys(g.loc).forEach(k => k > TODAY && g.loc[k] === nl && delete g.loc[k]);
    NOTIFS.unshift({
      by: g.coach,
      txt: `${g.name} : les prochains cours auront lieu ${nl === 'En salle' ? 'en salle' : 'en extérieur'}`,
      t: "À l'instant",
      n: 1,
      go: { v: 'agenda', ag: 'cours' },
      to: g.mem.slice()
    });
    coSave(`${g.name} : prochaines séances ${nl === 'En salle' ? 'en salle' : 'en extérieur'} · élèves prévenus`);
  },
  coShift(d) {
    const g = grp(d.id);
    if (!g) return;
    const L = coDates(g, d.d, g.to || isoIn(365)),
      next = coNextOcc(g, L[L.length - 1] || d.d);
    sheet(
      'Reporter la séance',
      `<div class="body"><p>La séance du <b>${fmtD(d.d)}</b> est reportée à la suivante, le <b>${fmtD(L[1] || next)}</b>. Les ${plural(L.length - 1, 'séance suivante', 'séances suivantes')} glissent aussi d'une occurrence, avec leurs thèmes${g.to ? ` : le cycle se termine le <b>${fmtD(next)}</b> au lieu du ${fmtD(g.to)}` : ''}.</p><p class="muted small">Les élèves et leurs parents sont prévenus dans /Buvette.</p><button class="btn full" data-a="coShiftOk" data-id="${g.id}" data-d="${d.d}">${ic('cal')}Reporter</button><button class="btn full ghost" data-a="coMove" data-id="${g.id}" data-d="${d.d}">Changer seulement la date ou l’heure de cette séance</button></div>`
    );
  },
  coShiftOk(d) {
    const g = grp(d.id);
    closeSheet();
    if (!g) return;
    const L = coDates(g, d.d, g.to || isoIn(365)).filter(x => !isCx(g, x)),
      next = coNextOcc(g, L[L.length - 1] || d.d),
      N = L.slice(1).concat(next);
    // les séances glissent d'une occurrence, de la dernière à la première (sans écraser la suivante)
    for (let i = L.length - 1; i >= 0; i--) coSesMove(g, L[i], N[i]);
    coDateOff(g, d.d);
    if (g.to) g.to = next;
    else if (!trainOn(g, next)) coDateOn(g, next);
    NOTIFS.unshift({
      by: g.coach,
      txt: `${g.name} : la séance du ${fmtD(d.d)} est reportée au ${fmtD(N[0])}, les suivantes sont décalées`,
      t: "À l'instant",
      n: 1,
      go: { v: 'agenda', ag: 'cours' },
      to: g.mem.slice()
    });
    const top = S.stack[S.stack.length - 1];
    if (top && top.v === 'seance' && top.id === g.id + '.' + d.d) top.id = g.id + '.' + N[0];
    coSave(`Séance reportée au ${fmtD(N[0])} · ${plural(N.length, 'séance décalée', 'séances décalées')}`);
  },
  coMove(d) {
    const g = grp(d.id);
    if (!g) return;
    const c = !g.once && REGLES.cycleDe(g, d.d),
      du0 = durAt(g, d.d);
    sheet(
      'Date, heure ou durée',
      `<form class="body" id="co-move" data-id="${g.id}" data-d="${d.d}"><p class="muted small">Seule la séance du ${fmtD(d.d)} à ${esc(hAt(g, d.d))} change, avec son thème, son appel et son bilan. Les autres séances${g.once ? '' : ' du groupe'} ne bougent pas.</p><div class="row" style="gap:8px;flex-wrap:wrap"><div class="fld grow co-mvd"><label for="co-mv-d">Nouvelle date</label><input id="co-mv-d" type="date" required value="${d.d}"></div><div class="fld grow"><label for="co-mv-h">Heure</label><select id="co-mv-h">${coHeures(
        hAt(g, d.d)
      )
        .map(h => `<option ${h === hAt(g, d.d) ? 'selected' : ''}>${h}</option>`)
        .join(
          ''
        )}</select></div><div class="fld grow"><label for="co-mv-du">Durée</label><select id="co-mv-du">${coDurees(du0)
        .map(x => `<option ${x === du0 ? 'selected' : ''}>${x}</option>`)
        .join(
          ''
        )}</select></div></div>${c ? `<div class="fld"><label class="chk" for="co-mv-cy"><input type="checkbox" id="co-mv-cy">Cette durée pour toutes les séances du cycle « ${esc(c.nom || 'Cycle')} »</label></div>` : ''}${g.once || !g.h ? '' : `<p class="muted small">Habituellement : ${esc(g.h)}, ${esc(c && c.dur ? c.dur : g.dur || '')}.</p>`}<button class="btn full">Enregistrer</button></form>`
    );
  },
  coOffAdd(d) {
    const g = grp(d.id);
    if (!g) return;
    const n = coGroups('', true).filter(x => coIsGrp(x) && x.id !== g.id && coClubOf(x) === coClubOf(g)).length;
    sheet(
      'Période sans cours',
      `<form class="body" id="co-off" data-id="${g.id}">${O('co-of-n', 'Nom', 'Vacances de Noël, fermeture du club…')}<div class="row" style="gap:8px"><div class="fld grow"><label for="co-of-d">Du</label><input id="co-of-d" type="date" required value="${isoIn(1)}"></div><div class="fld grow"><label for="co-of-a">Au (inclus)</label><input id="co-of-a" type="date" required value="${isoIn(14)}"></div></div>${n ? `<div class="fld"><label class="chk" for="co-of-all"><input type="checkbox" id="co-of-all">Aussi pour mes ${plural(n, 'autre groupe', 'autres groupes')} de ce club</label></div>` : ''}<button class="btn full">Enregistrer la période</button><p class="muted small">Les séances de cette période disparaissent du planning, de l'Agenda et de l'École de /Buvette. Un cycle ou un pack se décale tout seul si tu reprogrammes ses dates.</p></form>`
    );
  },
  coOffDel(d) {
    const g = grp(d.id);
    if (!g) return;
    g.off = (g.off || []).filter(o => !(o.du === d.du && o.au === d.au));
    if (!g.off.length) delete g.off;
    coSave('Période retirée : les cours reprennent ces jours-là');
  },
  /* cycle terminé ↔ en cours : un groupe en cours reprend son créneau (chaque semaine, ou une sur deux) ;
     un groupe qu'on termine s'arrête à sa dernière séance passée */
  coCycle(d) {
    const g = grp(d.id);
    if (!g) return;
    if (coOver(g)) {
      delete g.to;
      delete g.fini;
      const n = coDates(g, isoIn(1), isoIn(42))[0];
      coSave(`${g.name} est de nouveau en cours${n ? ' · prochaine séance le ' + fmtD(n) : ''}`);
    } else {
      g.to = coDates(g, g.from || isoIn(-365), TODAY).pop() || TODAY;
      g.fini = 1;
      coSave(g.name + ' : cycle terminé le ' + fmtD(g.to));
    }
  },
  coFav(d) {
    const l = coFavs(),
      i = l.indexOf(d.k);
    if (i >= 0) l.splice(i, 1);
    else l.unshift(d.k);
    try {
      localStorage.setItem('coach-favs', JSON.stringify(l));
    } catch (e) {}
    render(true);
    toast(i >= 0 ? 'Retiré des favoris' : 'En favori : tout en haut de la liste');
  },
  coSelMode() {
    S.coSel = !S.coSel;
    S.coPick = [];
    render(true);
  },
  coPick(d) {
    const l = (S.coPick = S.coPick || []),
      i = l.indexOf(d.id);
    if (i >= 0) l.splice(i, 1);
    else l.push(d.id);
    render(true);
  },
  coPickAll() {
    const all = S.coBil || [];
    S.coPick = (S.coPick || []).length === all.length ? [] : all.slice();
    render(true);
  },
  coPickDel() {
    const l = (S.coPick || []).filter(id => (S.coBil || []).includes(id));
    if (!l.length) return;
    l.forEach(id => {
      const dr = BROUILLONS.find(b => b.id === id);
      if (dr) BROUILLONS.splice(BROUILLONS.indexOf(dr), 1);
      else sesGet(id).noRecap = 1;
    });
    S.coSel = false;
    S.coPick = [];
    coSave(plural(l.length, 'bilan retiré', 'bilans retirés') + ' de la liste');
  },
  /* la discussion d'un groupe qui n'en a pas (ou plus) : la même que celle créée avec le groupe */
  coChanNew(d) {
    const g = grp(d.id);
    if (!g || (!g._club && chans.some(c => c.id === g.id))) return;
    const ch = { id: g.id, g: 'train', sport: g.sport, name: g.name, desc: g.sub || coSlot(g), kid: 0 };
    if (g._club) {
      const X = CO_EXT[g._club];
      if (X) (X.chans = X.chans || new Set()).add(g.id);
      render(true);
      if (X && X.base)
        fetch('/api/ram/c/' + g._club + '/ops', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ops: [{ coll: 'chan', id: g.id, op: 'put', data: Object.assign({ at: Date.now() }, ch) }]
          })
        }).catch(() => {});
      return toast('Discussion créée dans ' + coClubName(g));
    }
    chans.push(Object.assign({ msgs: [{ by: 'club', x: 'Groupe ouvert. Bienvenue !', t: "À l'instant" }], un: 0 }, ch));
    coSave('Discussion du groupe créée dans /Buvette');
  },
  /* supprimer la discussion d'un groupe depuis /Dojo (pas seulement depuis l'administration du Club) ;
     le groupe et ses séances restent, la discussion se recrée depuis cette page */
  coChanDel(d) {
    const g = grp(d.id);
    if (!g) return;
    sheet(
      'Supprimer la discussion',
      `<div class="body"><p>La discussion <b>${esc(g.name)}</b> et tous ses messages seront supprimés pour tout le monde. Le groupe, ses élèves et ses séances restent ; tu peux recréer la discussion ensuite.</p><button class="btn full hot" data-a="coChanDelOk" data-id="${g.id}">${ic('trash')}Supprimer la discussion</button><button class="btn full ghost" data-a="closeSheet">Annuler</button></div>`
    );
  },
  coChanDelOk(d) {
    const g = grp(d.id);
    closeSheet();
    if (!g) return;
    if (g._club) {
      const X = CO_EXT[g._club];
      if (X && X.chans) X.chans.delete(g.id);
      if (X && X.base)
        fetch('/api/ram/c/' + g._club + '/ops', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ops: [{ coll: 'chan', id: g.id, op: 'del' }] })
        }).catch(() => {});
    } else {
      const i = chans.findIndex(x => x.id === g.id);
      if (i >= 0) chans.splice(i, 1);
    }
    coSave('Discussion supprimée : tu peux la recréer depuis la page du groupe');
  },
  /* Programmer des séances : produit, nombre, rythme, puis chaque date modifiable */
  coPlan(d) {
    const g = grp(d.id);
    if (!g) return;
    const courant =
        d.c === 'new' ? null : d.c ? (g.cycles || []).find(x => x.id === d.c) : REGLES.cycleCourant(g, TODAY),
      debutNew = (() => {
        const hors = coHorsCycle(g);
        return hors[0] || coPlanStart(g);
      })(),
      cur = courant
        ? courant.dates.slice().sort()
        : d.c === 'new'
          ? coPlanDetect(
              g,
              debutNew,
              (g.offre || '').startsWith('pack:')
                ? (OFFRES.packs.find(p => p.id === g.offre.slice(5)) || {}).seances || 10
                : 10
            )
          : coDates(g, isoIn(1), g.to && g.to > isoIn(1) ? g.to : isoIn(120)),
      opts = [['', 'Aucune en particulier']]
        .concat(
          OFFRES.packs.map(p => ['pack:' + p.id, 'Pack · ' + ofLabel('pack', p.id) + ' · ' + p.seances + ' séances'])
        )
        .concat(OFFRES.formules.map(f => ['f:' + f.id, 'À la séance · ' + ofLabel('f', f.id)]))
        .concat(OFFRES.abos.map(a => ['abo:' + a.id, 'Abonnement · ' + a.nom])),
      cyc = g.libre ? !!g.to : !!g.to || !!d.c || !!courant || (g.offre || '').startsWith('pack:');
    sheet(
      'Séances de ' + g.name,
      `<form class="body" id="co-plan" data-id="${g.id}" data-c="${courant ? courant.id : d.c === 'new' ? 'new' : ''}"><p class="muted small">Choisis une formule : un pack donne le nombre de séances et le tarif. Les séances déjà faites à partir de cette date sont reprises dans le cycle.</p>${O('co-pl-nom', 'Nom du cycle', 'Cycle automne, Pack 10 séances…', courant ? courant.nom : '')}${ofSel('co-pl-o', 'Formule suivie par le groupe', opts, (courant && courant.offre) || g.offre || '')}${O('co-pl-pay', 'Paiement demandé aux séances n° (facultatif)', '4  ou 1, 4, 8', ((courant && courant.pay) || []).join(', '))}<div class="fld"><label class="chk" for="co-pl-att"><input type="checkbox" id="co-pl-att">Noter ce pack ou cet abonnement pour les élèves du groupe</label></div><div class="row" style="gap:8px"><div class="fld grow"><label for="co-pl-s">À partir du</label><input id="co-pl-s" type="date" value="${cur[0] || coPlanStart(g)}"></div><div class="fld" style="width:96px"><label for="co-pl-n">Séances</label><input id="co-pl-n" type="number" inputmode="numeric" min="1" max="60" value="${(courant && courant.n) || cur.length || 10}"></div></div>${ofSel(
        'co-pl-r',
        'Rythme',
        [
          ['7', 'Chaque semaine'],
          ['14', 'Une semaine sur deux'],
          ['0', 'Sans récurrence · dates libres']
        ],
        g.libre ? '0' : g.every > 1 ? '14' : '7'
      )}<button type="button" class="btn sm ghost full" data-a="coPlanGen">${ic('cal')}Proposer les dates</button><span class="kicker" style="margin-top:12px">Dates · <span id="co-pl-cnt">${plural(cur.length, 'séance')}</span></span><div id="co-pl-dates" class="copl"></div><button type="button" class="btn sm ghost full" data-a="coPlanAdd">${ic('plus')}Ajouter une date</button><div class="fld"><label class="chk" for="co-pl-c"><input type="checkbox" id="co-pl-c" ${cyc ? 'checked' : ''}>Le groupe s'arrête après la dernière date (pack ou cycle)</label></div><button class="btn full">Enregistrer les séances</button><p class="muted small">Les séances apparaissent dans ton planning et dans l'Agenda et l'École de /Buvette.</p></form>`
    );
    coPlanPaint(cur);
  },
  coPlanGen() {
    // sans récurrence : pas de dates proposées, seulement celles posées une à une
    if ($('co-pl-r').value === '0') return coPlanPaint(coPlanRead());
    const o = coPlanOf($('co-pl-o').value),
      n = parseInt($('co-pl-n').value, 10) || o.n || 10,
      s = $('co-pl-s').value || TODAY;
    coPlanPaint(coPlanDetect(grp($('co-plan').dataset.id), s, n, +$('co-pl-r').value || 7));
  },
  coPlanAdd() {
    const l = coPlanRead(),
      last = l.slice().sort().pop();
    l.push(last ? isoIn(+$('co-pl-r').value || 7, last) : $('co-pl-s').value || isoIn(1));
    coPlanPaint(l);
  },
  coPlanRm(d, el) {
    const l = coPlanRead(),
      rows = [...document.querySelectorAll('#co-plan .coplr')],
      i = rows.indexOf(el && el.closest ? el.closest('.coplr') : null);
    if (i >= 0) l.splice(i, 1);
    coPlanPaint(l);
  }
});
/* choisir un pack remplit le nombre de séances ; le cycle s'arrête alors après la dernière date */
document.addEventListener('change', e => {
  if (e.target.id !== 'co-pl-o') return;
  const o = coPlanOf(e.target.value);
  if (o.n) {
    $('co-pl-n').value = o.n;
    $('co-pl-c').checked = true;
    A.coPlanGen();
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-move') return;
  e.preventDefault();
  const f = e.target,
    g = grp(f.dataset.id),
    from = f.dataset.d,
    to = $('co-mv-d').value;
  if (!g || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return;
  const h0 = hAt(g, from),
    h = ($('co-mv-h') && $('co-mv-h').value) || h0,
    du0 = durAt(g, from),
    du = ($('co-mv-du') && $('co-mv-du').value) || du0,
    c = !g.once && REGLES.cycleDe(g, from),
    toutCycle = !!(c && $('co-mv-cy') && $('co-mv-cy').checked);
  if (to === from && h === h0 && du === du0 && !toutCycle) return closeSheet();
  if (to !== from && !g.once && coDates(g, to, to).length) return toast('Le groupe a déjà une séance ce jour-là');
  coSesMove(g, from, to);
  // la durée : de cette séance seulement (g.du[date]), ou de tout son cycle (c.dur, les réglages d'un jour s'effacent)
  if (g.once) g.dur = du;
  else if (toutCycle) {
    if (du === g.dur) delete c.dur;
    else c.dur = du;
    if (g.du) (c.dates || []).forEach(x => delete g.du[x]);
  } else {
    const base = (REGLES.cycleDe(g, to) || {}).dur || g.dur;
    g.du = g.du || {};
    if (du === base) delete g.du[to];
    else g.du[to] = du;
  }
  if (g.du && !Object.keys(g.du).length) delete g.du;
  if (g.once) {
    g.once = to;
    g.day = coDow(to);
    g.h = h;
    g.sub = `${fmtD(to)} ${g.h} · ${g.dur}`;
  } else {
    if (to !== from) {
      coDateOff(g, from);
      coDateOn(g, to);
      if (g.to && to > g.to) g.to = to;
      if (g.from && to < g.from) g.from = to;
    }
    // l'heure de ce jour-là seulement : rien à garder si c'est l'heure habituelle du groupe
    g.hr = g.hr || {};
    if (h === g.h) delete g.hr[to];
    else g.hr[to] = h;
    if (!Object.keys(g.hr).length) delete g.hr;
  }
  NOTIFS.unshift({
    by: g.coach,
    txt:
      to === from && h === h0
        ? `${g.name} : ${toutCycle ? `les séances du cycle « ${c.nom || 'Cycle'} » durent` : `la séance du ${fmtD(to)} dure`} ${du}`
        : `${g.name} : la séance du ${fmtD(from)} à ${h0} est déplacée au ${fmtD(to)} à ${h}${du !== du0 ? ' (' + du + ')' : ''}`,
    t: "À l'instant",
    n: 1,
    go: { v: 'agenda', ag: 'cours' },
    to: (g.mem || []).slice()
  });
  closeSheet();
  const top = S.stack[S.stack.length - 1];
  if (top && top.v === 'seance') top.id = g.id + '.' + to;
  coSave(
    to === from && h === h0
      ? `${toutCycle ? 'Toutes les séances du cycle' : 'Cette séance'} : ${du} · élèves prévenus`
      : `Séance déplacée au ${fmtD(to)} à ${h} · élèves prévenus`
  );
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-off') return;
  e.preventDefault();
  const g = grp(e.target.dataset.id),
    nom = ($('co-of-n').value || '').trim().slice(0, 60),
    du = $('co-of-d').value,
    au = $('co-of-a').value;
  if (!g || !du || !au || au < du) return toast('Choisis une date de début et une date de fin après elle');
  const gs = [g].concat(
    $('co-of-all') && $('co-of-all').checked
      ? coGroups('', true).filter(x => coIsGrp(x) && x.id !== g.id && coClubOf(x) === coClubOf(g))
      : []
  );
  gs.forEach(x => {
    x.off = (x.off || []).filter(o => !(o.du === du && o.au === au)).concat({ nom, du, au });
  });
  closeSheet();
  coSave(`Pas de cours du ${fmtD(du)} au ${fmtD(au)}${gs.length > 1 ? ' · ' + plural(gs.length, 'groupe') : ''}`);
});
/* applique la liste des dates à venir au groupe : séances ajoutées (extra) et retirées (skip) */
function coPlanApply(g, list, cycle) {
  const keep = new Set(list),
    fut = d => d > TODAY;
  g.extra = (g.extra || []).filter(d => !fut(d) || keep.has(d));
  g.skip = (g.skip || []).filter(d => !keep.has(d));
  delete g.fini;
  if (cycle) g.to = list.length ? list[list.length - 1] : TODAY;
  else if (g.to && g.to >= TODAY) delete g.to;
  // un groupe sans séance faite (ni appel ni bilan) commence à sa première date programmée
  const used = SEANCES.some(x => x.g === g.id && (x._club || '') === (g._club || '') && (x.pres || x.recap));
  if (list.length && (g.from ? g.from > list[0] : !used)) g.from = list[0];
  // jusqu'à la dernière date choisie : après elle, un groupe sans fin reprend son créneau chaque semaine
  const end = list.length ? list[list.length - 1] : TODAY;
  // des dates passées choisies (cycle commencé avant d'être programmé) sont reprises ; une séance passée déjà
  // faite (appel ou bilan) n'est jamais retirée
  const done = d =>
    SEANCES.some(x => x.id === g.id + '.' + d && (x._club || '') === (g._club || '') && (x.pres || x.recap));
  for (let d = list.length && list[0] < isoIn(1) ? list[0] : isoIn(1); d <= end; d = isoIn(1, d)) {
    if (keep.has(d)) {
      if (!trainOn(g, d)) g.extra.push(d);
    } else if (trainOn(g, d) && (fut(d) || !done(d))) g.skip.push(d);
  }
  g.extra.sort();
  g.skip.sort();
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'co-plan') return;
  e.preventDefault();
  const g = grp(e.target.dataset.id);
  if (!g) return;
  const list = [...new Set(coPlanRead())].sort(),
    o = $('co-pl-o').value,
    p = coPlanOf(o);
  if (o) g.offre = o;
  else delete g.offre;
  if (p.tarif) g.tarif = p.tarif;
  const cid = e.target.dataset.c,
    garder = $('co-pl-c').checked || !!cid,
    // les séances des autres cycles restent
    autres = (g.cycles || []).filter(x => x.id !== cid).flatMap(x => x.dates || []);
  coPlanApply(g, [...new Set(list.concat(autres))].sort(), $('co-pl-c').checked && !g.libre);
  let note = '';
  if (garder) {
    g.cycles = g.cycles || [];
    let c = g.cycles.find(x => x.id === cid);
    if (!c) g.cycles.push((c = { id: 'c' + Date.now().toString(36), dates: [] }));
    const pk = o.startsWith('pack:') ? OFFRES.packs.find(x => x.id === o.slice(5)) : null;
    c.nom = $('co-pl-nom').value.trim().slice(0, 60) || (pk ? ofLabel('pack', pk.id) : 'Cycle ' + g.cycles.length);
    if (o) c.offre = o;
    else delete c.offre;
    // un cycle de N séances : N séances, datées ou « à planifier » (regles.js aPlanifier)
    const nIn = parseInt($('co-pl-n').value, 10) || 0;
    if (pk) c.n = pk.seances;
    else if (nIn > list.length) c.n = nIn;
    else delete c.n;
    c.pay = coCycleNums($('co-pl-pay').value);
    coCycleSet(g, c, list);
    if ($('co-pl-att').checked) {
      const n = coCycleAchats(g, c);
      note = n ? ' · noté pour ' + plural(n, 'élève') : '';
    }
  }
  closeSheet();
  coSave(plural(list.length, 'séance programmée', 'séances programmées') + ' pour ' + g.name + note);
});

/* ---------- réglages propres à un cycle : enseignant, thème, bilan de fin de cycle ----------
   c.coach : l'enseignant du cycle (par défaut celui du groupe) ; le changer vaut pour les séances à venir du cycle,
   sauf celles qui ont un remplaçant (regles.js coachDe, historique c.coachH). c.theme : le thème du cycle, montré
   sur les séances qui n'ont pas le leur. c.bilan : le bilan de fin de cycle, lu par les élèves dans /Buvette
   (École, Mon espace) comme les bilans de séance. */
Object.assign(A, {
  coCycleCfg(d) {
    const g = grp(d.id),
      c = g && (g.cycles || []).find(x => x.id === d.c);
    if (!c) return;
    const cs = coCoachList();
    sheet(
      'Réglages · ' + c.nom,
      `<form class="body" id="co-cyc" data-id="${g.id}" data-c="${c.id}"><div class="fld"><label for="co-cy-co">Enseignant du cycle</label><select id="co-cy-co"><option value="">${esc(M[g.coach] ? name(g.coach) : 'Enseignant du groupe')} (celui du groupe)</option>${cs
        .filter(k => k !== g.coach)
        .map(k => `<option value="${k}" ${c.coach === k ? 'selected' : ''}>${esc(name(k))}</option>`)
        .join(
          ''
        )}</select></div><p class="muted small">Le changement vaut pour les séances à venir du cycle, pas pour celles déjà passées ni pour celles qui ont un remplaçant.</p><div class="fld"><label for="co-cy-th">Thème du cycle</label><input id="co-cy-th" autocomplete="off" maxlength="80" value="${esc(c.theme || '')}" placeholder="Jeu au filet, préparation tournoi…"></div><div class="fld"><label for="co-cy-ob">Objectifs du cycle</label><textarea id="co-cy-ob" rows="3" placeholder="Ce que les élèves sauront faire à la fin du cycle">${esc(c.obj || '')}</textarea></div><div class="fld"><label for="co-cy-bi">Bilan de fin de cycle</label><textarea id="co-cy-bi" rows="4" placeholder="Ce qui a été travaillé, les progrès, la suite">${esc(c.bilan || '')}</textarea></div><p class="muted small">Les objectifs et le bilan sont lus par les élèves du groupe dans /Buvette, comme les bilans de séance. Les élèves sont prévenus d’un nouvel enseignant ou d’un nouveau thème.</p><button class="btn full">Enregistrer</button></form>`
    );
  }
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'co-cyc') {
    e.preventDefault();
    const g = grp(f.dataset.id),
      c = g && (g.cycles || []).find(x => x.id === f.dataset.c);
    if (!c) return;
    const k = $('co-cy-co').value,
      th = $('co-cy-th').value.trim().slice(0, 80),
      bi = $('co-cy-bi').value.trim().slice(0, 4000),
      ob = $('co-cy-ob').value.trim().slice(0, 2000);
    const chg = REGLES.changeCoach(c, k, coCoupure(g));
    if (th) c.theme = th;
    else delete c.theme;
    if (bi) c.bilan = bi;
    else delete c.bilan;
    if (ob) c.obj = ob;
    else delete c.obj;
    closeSheet();
    coSave(chg ? 'Cycle enregistré · nouvel enseignant pour les séances à venir' : 'Cycle enregistré');
  }
  // une séance à planifier : sa date (elle devient une séance du planning), son thème, son remplaçant
  if (f.id === 'co-aplan') {
    e.preventDefault();
    const g = grp(f.dataset.g),
      c = g && (g.cycles || []).find(x => x.id === f.dataset.c),
      r = +f.dataset.r;
    if (!c) return;
    const d = $('co-ap-d').value,
      info = { theme: $('co-ap-t').value.trim().slice(0, 80), coach: $('co-ap-c').value };
    Object.keys(info).forEach(k => !info[k] && delete info[k]);
    c.aplan = (c.aplan || []).slice();
    while (c.aplan.length < r) c.aplan.push({});
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      c.aplan[r - 1] = info;
      while (c.aplan.length && !Object.keys(c.aplan[c.aplan.length - 1]).length) c.aplan.pop();
      if (!c.aplan.length) delete c.aplan;
      return coSave('Séance à planifier enregistrée');
    }
    if ((c.dates || []).includes(d) || (!g.libre && coDates(g, d, d).length && REGLES.cycleDe(g, d)))
      return toast('Le groupe a déjà une séance ce jour-là');
    c.aplan.splice(r - 1, 1);
    if (!c.aplan.length) delete c.aplan;
    coCycleSet(g, c, (c.dates || []).concat(d));
    if (g.to && d > g.to) g.to = d;
    if (g.from && d < g.from) g.from = d;
    if (info.theme || info.coach) Object.assign(sesGet(g.id + '.' + d), info);
    S.stack[S.stack.length - 1] = { v: 'seance', id: g.id + '.' + d };
    coSave('Séance planifiée le ' + fmtD(d));
  }
});
/* le remplaçant d'une séance (fiche séance) */
document.addEventListener('change', e => {
  if (e.target.id !== 'co-rp') return;
  const g = grp(e.target.dataset.g),
    d = e.target.dataset.d;
  if (!g) return;
  const s = sesGet(g.id + '.' + d),
    k = e.target.value;
  if (k) s.coach = k;
  else delete s.coach;
  coSave(k ? first(k) + ' remplace pour cette séance · élèves prévenus' : 'Séance rendue à l’enseignant du cycle');
});
