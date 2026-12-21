/* Nouvelle /Dojo — dojo/4-seance.js : la séance ouverte et son bilan (Figma « Séance · panneau » 19:369,
   « Ordinateur · Planning, séance ouverte » 20:2179, « Bilan » 30:4579).
   L'appel (coPres, coAllP, coPlus, coSesRm), les actions (coShift, coMove, loc, cancelCourse, delCourse, u2Mod pour le
   remplaçant) et les formulaires (co-theme, co-bilan, enregistrés par coach/3-actions.js) sont ceux de l'appli.
   Une séance à planifier ou dont le groupe n'existe plus garde l'écran d'origine (habillé par la passerelle). */
(function () {
  const P = DJ.P;
  const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const hTxt = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const quand = d => {
    const x = new Date(d + 'T12:00');
    return `${JOURS[x.getDay()]} ${x.getDate()} ${MOIS[x.getMonth()]}`;
  };
  /* la séance derrière un identifiant « groupe.date » ; null pour une séance à planifier ou orpheline */
  function laSeance(id) {
    if (!id || REGLES.planDe(id)) return null;
    const i = id.lastIndexOf('.'),
      g = grp(id.slice(0, i)),
      d = id.slice(i + 1);
    if (!g) return null;
    const s = sesFind(g, d) || {},
      plus = (s.plus || []).filter(k => !coStu(g).includes(k)),
      st = coStu(g)
        .filter(k => !(s.out || []).includes(k))
        .concat(plus);
    return { id, g, d, s, st, plus, cx: isCx(g, d), lieu: (g.loc || {})[d] || g.defLoc || 'En salle' };
  }
  const horaire = x => {
    const a = hMin(hAt(x.g, x.d));
    return `${hTxt(a)} – ${hTxt(a + durMin(durAt(x.g, x.d)))}`;
  };

  /* ---------- l'appel ---------- */
  function appel(x) {
    const pr = REGLES.presDe(x.s, x.g, x.d),
      seg = (k, s, val, nom, v) =>
        `<button class="segment" type="button" role="radio" aria-checked="${v === val}" data-a="coPres" data-id="${x.id}" data-k="${k}" data-s="${s}" data-valeur="${val}">${P(val === 'present' ? 'cocher' : 'fermer')}${nom}</button>`,
      lignes = x.st
        .map(k => {
          const v = pr[k] === 'P' ? 'present' : pr[k] === 'A' ? 'absent' : '',
            ann = M[k] && typeof respOf === 'function' ? respOf(x.g, x.d, k) : '',
            notes = [
              ann ? `A annoncé : ${ann === 'ok' ? 'présent' : 'absent'}` : '',
              x.plus.includes(k) ? 'Sur cette séance seulement' : '',
              pr[k] === 'P' && typeof coDue === 'function' && coDue(k, x.d) ? 'À payer' : ''
            ].filter(Boolean);
          return `<div class="dj-appel__ligne dj-appel__ligne--fiche"><button class="dj-appel__qui" type="button" data-a="open" data-v="eleve" data-id="${k}">${DJ.avatar(k, 32)}<span class="dj-appel__textes"><span class="dj-appel__nom">${DJ.esc(DJ.large() ? svName(k) : String(svName(k)).replace(/^(\S+)\s+.*?(\S)\S*$/, '$1 $2.'))}</span>${notes.length ? `<span class="dj-appel__note">${notes.join(' · ')}</span>` : ''}</span></button><div class="segments presence"${v ? ` data-etat="${v}"` : ''} role="radiogroup" aria-label="Présence de ${DJ.esc(svName(k))}">${seg(k, 'P', 'present', 'Présent', v)}${seg(k, 'A', 'absent', 'Absent', v)}</div><button class="bouton-picto bouton-picto--plat dj-appel__retirer" type="button" data-a="coSesRm" data-id="${x.id}" data-k="${k}" aria-label="Retirer ${DJ.esc(svName(k))} de cette séance">${P('fermer')}</button></div>`;
        })
        .join(''),
      nP = Object.values(pr).filter(v => v === 'P').length;
    return `<section class="dj-carte dj-pile"><div class="dj-carte__tete"><h2 class="dj-titre">Appel</h2><span class="t-petit t-second">${nP} présent${nP > 1 ? 's' : ''} sur ${x.st.length}</span></div>${lignes ? `<div class="dj-appel dj-appel--clair">${lignes}</div>` : DJ.etat('joueur', 'Aucun élève', 'Ajoute un participant à cette séance.')}<div class="dj-rangee"><button class="bouton bouton--discret bouton--petit" type="button" data-a="coAllP" data-id="${x.id}">${P('cocher')}Tout le monde présent</button><button class="bouton bouton--discret bouton--petit" type="button" data-a="coPlus" data-id="${x.id}">${P('plus')}Ajouter un participant</button></div></section>`;
  }

  /* ---------- la séance : thème et actions ---------- */
  function actions(x) {
    const at = `data-id="${x.g.id}" data-d="${x.d}"`,
      b = (a, picto, nom, extra, cl) =>
        `<button class="bouton bouton--discret${cl ? ' ' + cl : ''}" type="button" data-a="${a}" ${extra}>${P(picto)}${nom}</button>`;
    return `<section class="dj-carte dj-pile"><h2 class="dj-titre">Séance</h2>
<form id="co-theme" data-id="${x.id}" class="dj-theme"><label class="champ"><span class="champ__nom">Thème</span><span class="champ__boite"><input id="co-th" class="champ__saisie" value="${DJ.esc(x.s.theme || '')}" placeholder="Ce qu’on travaille" autocomplete="off"></span></label><button class="bouton bouton--surface bouton--petit">Enregistrer</button></form>
<div class="dj-actions">${x.cx ? '' : (coIsGrp(x.g) && x.d >= TODAY ? b('coShift', 'reporter', 'Reporter', at) : '') + b('coMove', 'deplacer', 'Déplacer', at)}${!x.cx && coIsGrp(x.g) ? b('u2Mod', 'echange', 'Remplaçant', at) : ''}${x.cx ? '' : b('loc', x.lieu === 'En salle' ? 'lieu' : 'maison', x.lieu === 'En salle' ? 'Extérieur' : 'En salle', `data-g="${x.g.id}" data-d="${x.d}"`)}
${x.cx ? b('cancelCourse', 'annuler', 'Rétablir la séance', at, 'dj-large') : b('cancelCourse', 'interdit', 'Annuler la séance', at, 'dj-large')}
${b('delCourse', 'corbeille', 'Supprimer', at, 'dj-large dj-danger')}</div>
<p class="t-petit t-second">Reporter fait glisser les séances suivantes ; annuler et déplacer préviennent les élèves dans /Buvette ; supprimer ne prévient personne.</p></section>`;
  }

  DJ.V.seance = id => {
    const x = laSeance(id);
    if (!x) return `<div class="dj-page">${V.seance(id)}</div>`;
    const qui = REGLES.coachDe(x.g, x.d, x.s),
      cyc = REGLES.cycleDe(x.g, x.d),
      bandeau = x.cx
        ? `<div class="dj-bandeau dj-bandeau--attention">${P('interdit')}<span>Séance annulée : les élèves et leurs parents sont prévenus dans /Buvette.</span></div>`
        : '',
      infos = [
        coIsGrp(x.g)
          ? `<button class="filtre" type="button" data-a="open" data-v="cgroupe" data-id="${x.g.id}">${P('groupe')}Fiche du groupe</button>`
          : '',
        qui && !coIsMe(qui) ? `<span class="etiquette">${P('echange')}${DJ.esc(name(qui))}</span>` : '',
        cyc ? `<span class="etiquette">${DJ.esc(cyc.nom || 'Cycle')}</span>` : ''
      ].join(''),
      dr = BROUILLONS.find(b => b.id === id && (b._club || '') === (x.g._club || '')),
      bilanFait = x.s.recap || SUIVI.some(s => s.k === 'bilan' && s.ses === id),
      bouton = x.cx
        ? ''
        : `<button class="bouton bouton--principal bouton--plein" type="button" data-a="open" data-v="djBilan" data-id="${id}">${P('crayon')}${dr ? 'Relire le brouillon du bilan' : bilanFait ? 'Modifier le bilan' : 'Écrire le bilan'}</button>`,
      extra =
        (coIsGrp(x.g) ? '' : typeof coSesPay === 'function' ? coSesPay(x.g, x.d, id, x.st, x.s) : '') +
        (typeof coSesCycle === 'function' ? coSesCycle(x.g, x.d) : ''),
      objectif =
        x.g.goal && !x.g.nv
          ? `<section class="dj-carte dj-pile"><h2 class="dj-titre">Objectif de l’élève</h2><p>${DJ.esc(x.g.goal)}</p></section>`
          : '';
    return `<div class="dj-page dj-seance-page">${bandeau}${infos ? `<div class="dj-rangee">${infos}</div>` : ''}<div class="dj-deux"><div class="dj-col">${x.cx ? '' : appel(x)}${objectif}${extra ? `<div class="dj-ancien">${extra}</div>` : ''}</div><div class="dj-col">${actions(x)}${bouton}</div></div></div>`;
  };
  DJ.T.seance = id => {
    const x = laSeance(id);
    if (!x) return TITLES.seance ? TITLES.seance(id) : ['Séance', ''];
    return [x.g.name, `${quand(x.d)} · ${horaire(x)} · ${x.lieu}`];
  };

  /* ---------- le bilan ---------- */
  DJ.V.djBilan = id => {
    const x = laSeance(id);
    if (!x) return DJ.erreur('Séance introuvable', 'Elle a peut-être été supprimée.');
    const dr = BROUILLONS.find(b => b.id === id && (b._club || '') === (x.g._club || '')),
      perso = k =>
        dr && dr.perso && dr.perso[k] != null
          ? dr.perso[k]
          : (SUIVI.find(s => s.k === 'bilan' && s.ses === id && s.to === k) || {}).txt || '',
      passe = x.d <= TODAY,
      pr = REGLES.presDe(x.s, x.g, x.d),
      qui = x.st.filter(k => pr[k] !== 'A'),
      recap = dr && dr.recap != null ? dr.recap : x.s.recap || '';
    return `<form id="co-bilan" data-id="${id}" class="dj-page dj-bilan">${dr ? `<div class="dj-bandeau">${P('crayon')}<span>Brouillon${dr.src === 'claude' ? ' préparé par Claude' : ''}, pas encore envoyé : relis-le, corrige-le si besoin, puis envoie-le.</span></div>` : ''}
<div class="dj-deux"><div class="dj-col">
<label class="champ champ--long"><span class="champ__nom">Pour le groupe</span><span class="champ__boite"><textarea id="co-recap" class="champ__saisie" rows="5" placeholder="Ce qui a été travaillé, ce qu’on garde pour la prochaine fois">${DJ.esc(recap)}</textarea></span></label>
</div><div class="dj-col">
<h2 class="dj-titre">Un mot pour chacun</h2>
${qui.length ? `<div class="dj-carte dj-pile">${qui.map(k => `<label class="champ champ--long dj-mot"><span class="champ__nom">${DJ.avatar(k, 24)}${DJ.esc(svName(k))}</span><span class="champ__boite"><textarea id="co-p-${k}" data-k="${k}" class="co-perso champ__saisie" rows="2" placeholder="Facultatif : il le reçoit dans son espace">${DJ.esc(perso(k))}</textarea></span></label>`).join('')}</div>` : `<p class="t-petit t-second">Aucun élève présent.</p>`}
</div></div>
<div class="dj-bilan__pied"><button class="bouton bouton--surface" name="go" value="draft">${P('crayon')}Garder en brouillon</button><button class="bouton bouton--principal" name="go" value="pub">${P('envoyer')}${passe ? (x.st.length ? `Envoyer aux ${plural(x.st.length, 'élève')}` : 'Enregistrer') : 'Enregistrer'}</button></div>
<p class="t-petit t-second">Le bilan arrive dans /Buvette, École, Mon espace : le mot du groupe pour tous, le mot personnel pour l’élève (et ses parents) seulement.</p></form>`;
  };
  DJ.T.djBilan = id => {
    const x = laSeance(id);
    return ['Bilan', x ? `${x.g.name} · ${quand(x.d)}` : ''];
  };
  /* l'ancien rendu passe aussi par V[v] : un écran vide lui suffit pour le bilan */
  V.djBilan = () => '';
  TITLES.djBilan = () => ['Bilan', ''];
  render();
})();
