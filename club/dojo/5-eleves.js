/* Nouvelle /Dojo — dojo/5-eleves.js : Élèves et fiche élève (Figma « Élèves » 19:943, « Fiche élève » 19:1085,
   « Ordinateur · Élèves et fiche » 20:2448).
   Les filtres (S.elF, S.elQ, action coElF), la sélection sur ordinateur (S.elSel, A.open de coach/7-refonte.js) et les
   actions (coAchat, u2Prog, coEditEl, coLink, coNewEl, open dm) sont ceux de l'appli. Le contenu des rubriques de la
   fiche (Séances, Progression, Échanges, Saison, Fiche) vient encore des écrans de coach/, habillé par la passerelle. */
(function () {
  const P = DJ.P;
  const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const hTxt = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const dansClub = () => coStudents().filter(k => coInClub(M[k] || coEl(k) || {}));

  /* ce qui reste à encaisser, par élève (la même source que « À encaisser » : coPayTodo) */
  function dus() {
    const m = {};
    (typeof coPayTodo === 'function' ? coPayTodo(isoIn(-400)) : []).forEach(p => {
      const k = String(p.id || '').split('|')[1];
      if (k) m[k] = (m[k] || 0) + (p.m || 0);
    });
    return m;
  }
  /* la prochaine séance de chaque élève, sur deux mois */
  function prochaines() {
    const m = {};
    coSessions(TODAY, isoIn(60), '', 1)
      .filter(x => !isCx(x.g, x.d))
      .sort((a, b) => a.d.localeCompare(b.d) || hMin(hAt(a.g, a.d)) - hMin(hAt(b.g, b.d)))
      .forEach(x =>
        coStu(x.g)
          .concat((x.s && x.s.plus) || [])
          .forEach(k => m[k] || (m[k] = x))
      );
    return m;
  }
  const quand = x => {
    const d = new Date(x.d + 'T12:00'),
      h = hTxt(hMin(hAt(x.g, x.d)));
    if (x.d === TODAY) return 'Aujourd’hui ' + h;
    if (x.d === isoIn(1)) return 'Demain ' + h;
    return (
      (x.d <= isoIn(6) ? JOURS[d.getDay()] : `${JOURS[d.getDay()].slice(0, 3)}. ${d.getDate()} ${MOIS[d.getMonth()]}`) +
      ' ' +
      h
    );
  };
  const packEnCours = k => coPacks(k).find(a => a.t === 'pack' && a.n && REGLES.etatAchat(a, TODAY) === 'encours');
  /* l'état d'un élève en quelques mots : à encaisser, séances restantes, abonné, à jour */
  function etat(k, du) {
    if (du[k]) return { t: 'À encaisser ' + eur(du[k]), c: 'attention' };
    const pk = packEnCours(k);
    if (pk) {
      const r = pk.n - pk.used;
      return {
        t: r > 1 ? `${r} séances restantes` : r === 1 ? '1 séance restante' : 'Pack terminé',
        c: r <= 1 ? 'attention' : ''
      };
    }
    if (coAbonne(k)) return { t: 'Abonné', c: '' };
    return { t: M[k] ? 'À jour' : 'Sans compte', c: '' };
  }

  /* ---------- la liste ---------- */
  const FILTRES = [
    ['all', 'Tous'],
    ['act', 'En activité'],
    ['abo', 'Abonnés'],
    ['nc', 'Sans compte'],
    ['pay', 'À encaisser']
  ];
  function liste(sel) {
    const tous = dansClub(),
      du = dus(),
      pro = prochaines(),
      q = fold(S.elQ || ''),
      f = S.elF || 'all',
      garde =
        {
          all: () => true,
          act: coEnActivite,
          abo: coAbonne,
          nc: k => !M[k],
          pay: k => !!du[k]
        }[f] || (() => true),
      l = tous
        .filter(garde)
        .filter(k => !q || fold(svName(k)).includes(q))
        .sort((a, b) => svName(a).localeCompare(svName(b), 'fr')),
      nb = {
        all: tous.length,
        act: tous.filter(coEnActivite).length,
        abo: tous.filter(coAbonne).length,
        nc: tous.filter(k => !M[k]).length,
        pay: tous.filter(k => du[k]).length
      },
      filtres = `<div class="filtres dj-defile" role="group" aria-label="Filtrer les élèves">${FILTRES.filter(
        ([k]) => k === 'all' || nb[k] || f === k
      )
        .map(
          ([k, n]) =>
            `<button class="filtre" type="button" aria-pressed="${f === k}" data-a="coElF" data-v="${k}">${f === k ? P('cocher') : ''}${n}${k !== 'all' ? ` <span class="t-second">${nb[k]}</span>` : ''}</button>`
        )
        .join('')}</div>`,
      lignes = l
        .map(k => {
          const e = etat(k, du),
            x = pro[k],
            detail = [x ? quand(x) : '', e.t].filter(Boolean).join(' · ');
          return `<a class="ligne" href="#" data-a="open" data-v="eleve" data-id="${k}"${k === sel ? ' aria-current="true" aria-selected="true"' : ''}>${DJ.avatar(k, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(k))}</span><span class="ligne__detail${e.c ? ' dj-' + e.c : ''}">${DJ.esc(detail)}</span></span>${P('droite', 'ligne__chevron')}</a>`;
        })
        .join('');
    return `<label class="recherche">${P('recherche')}<input id="co-q" type="search" placeholder="Rechercher un élève" aria-label="Rechercher un élève" value="${DJ.esc(S.elQ || '')}" autocomplete="off"></label>${filtres}
<div class="dj-carte__tete"><span class="t-petit t-second">${plural(l.length, 'élève')}</span></div>
${l.length ? `<div class="liste">${lignes}</div>` : `<div class="dj-carte">${DJ.etat('joueur', q ? 'Personne ne correspond' : 'Aucun élève ici', q ? 'Essaie un autre nom.' : 'Change de filtre ou ajoute un élève.')}</div>`}
<button class="bouton bouton--discret bouton--plein" type="button" data-a="coNewEl">${P('plus')}Ajouter un élève sans compte</button>`;
  }

  /* ---------- la fiche ---------- */
  const RUBRIQUES = [
    ['histo', 'Séances'],
    ['prog', 'Progression'],
    ['suivi', 'Échanges'],
    ['saison', 'Saison'],
    ['fiche', 'Fiche']
  ];
  S.djElRub = S.djElRub || 'histo';
  A.djElRub = d => {
    S.djElRub = d.k;
    render(true);
  };
  /* le corps d'une rubrique, tel que l'écrit coach/ (une seule rubrique à la fois sur ordinateur, toutes au téléphone) */
  function corps(id, k) {
    const garde = S.elTab;
    try {
      S.elTab = k;
      const t = document.createElement('template');
      t.innerHTML = V.eleve(id);
      const c = t.content.querySelector('#tel-' + k + ' .u2fb') || t.content.querySelector('.u2fb');
      return c ? c.innerHTML : '';
    } finally {
      S.elTab = garde;
    }
  }
  /* la rubrique Séances : à venir, puis faites, mois par mois */
  const MOIS_L = [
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
  ];
  const jourLong = d => {
    const x = new Date(d + 'T12:00');
    return `${JOURS[x.getDay()]} ${x.getDate()} ${MOIS_L[x.getMonth()]}`;
  };
  S.djElTout = S.djElTout || {};
  A.djElTout = d => {
    S.djElTout[d.id] = 1;
    render(true);
  };
  function seances(id) {
    const av = coSessions(TODAY, isoIn(120), '', 1)
        .filter(
          x =>
            coStu(x.g)
              .concat((x.s && x.s.plus) || [])
              .includes(id) && !(x.s && x.s.pres && x.s.pres[id])
        )
        .sort((a, b) => a.d.localeCompare(b.d) || hMin(hAt(a.g, a.d)) - hMin(hAt(b.g, b.d)))
        .slice(0, 4),
      faites = SEANCES.filter(s => s.pres && s.pres[id] && s.d <= TODAY).sort((a, b) => b.d.localeCompare(a.d)),
      tout = S.djElTout[id],
      vues = tout ? faites : faites.slice(0, 8),
      nP = faites.filter(s => s.pres[id] === 'P').length,
      ligne = (go, h, titre, detail, tags) =>
        `<a class="ligne" href="#" ${go}><span class="dj-heure">${h}</span><span class="ligne__textes"><span class="ligne__titre">${titre}</span>${detail ? `<span class="ligne__detail">${detail}</span>` : ''}${tags || ''}</span>${P('droite', 'ligne__chevron')}</a>`,
      lieu = x => (x.g.loc || {})[x.d] || x.g.defLoc || 'En salle',
      PRES = { P: ['Présent', 'reussi', 'cocher'], E: ['Excusé', '', 'horloge'], A: ['Absent', '', 'fermer'] };
    let h = `<div class="dj-chiffres dj-chiffres--trois"><div class="carte-chiffre"><span class="carte-chiffre__nom">Séances faites</span><span class="carte-chiffre__valeur">${faites.length}</span></div><div class="carte-chiffre"><span class="carte-chiffre__nom">Présence</span><span class="carte-chiffre__valeur">${faites.length ? Math.round((nP * 100) / faites.length) : 0} %</span></div><div class="carte-chiffre"><span class="carte-chiffre__nom">À venir</span><span class="carte-chiffre__valeur">${av.length}${av.length === 4 ? '+' : ''}</span></div></div>`;
    h +=
      `<h3 class="dj-sous-titre">À venir</h3>` +
      (av.length
        ? `<div class="liste">${av.map(x => ligne(`data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}"`, hTxt(hMin(hAt(x.g, x.d))).replace(/ 00$/, ''), jourLong(x.d), DJ.esc([coIsGrp(x.g) ? x.g.name : 'Individuelle', (x.s && x.s.theme) || lieu(x)].join(' · ')))).join('')}</div>`
        : `<p class="t-petit t-second">Aucune séance prévue. <button class="lien" type="button" data-a="u2Prog" data-id="${id}">Programmer une séance</button></p>`);
    let mois = '';
    vues.forEach(s => {
      const m = s.d.slice(0, 7);
      if (m !== mois) {
        h +=
          (mois ? '</div>' : '') +
          `<h3 class="dj-sous-titre">Faites en ${MOIS_L[+m.slice(5) - 1]}${m.slice(0, 4) !== TODAY.slice(0, 4) ? ' ' + m.slice(0, 4) : ''}</h3><div class="liste">`;
        mois = m;
      }
      const g = grp(s.g),
        p = PRES[s.pres[id]] || PRES.A,
        bilan = !s.recap && !s.noRecap && s.pres[id] === 'P';
      h += ligne(
        `data-a="open" data-v="seance" data-id="${s.id}"`,
        (g ? hTxt(hMin(hAt(g, s.d))) : s.gh || '').replace(/ 00$/, ''),
        jourLong(s.d),
        DJ.esc([(g || {}).name || s.gnom || 'Séance', s.theme].filter(Boolean).join(' · ')),
        `<span class="dj-rangee"><span class="etiquette${p[1] ? ' etiquette--' + p[1] : ''}">${P(p[2])}${p[0]}</span>${bilan ? `<span class="etiquette">${P('attention')}Bilan à écrire</span>` : ''}</span>`
      );
    });
    if (mois) h += '</div>';
    if (!faites.length)
      h += `<h3 class="dj-sous-titre">Faites</h3><p class="t-petit t-second">Aucune séance faite pour le moment.</p>`;
    if (!tout && faites.length > vues.length)
      h += `<button class="bouton bouton--discret bouton--plein" type="button" data-a="djElTout" data-id="${id}">Voir les ${faites.length} séances</button>`;
    return `<div class="dj-pile dj-pile--nu">${h}</div>`;
  }
  /* la carte du pack en cours : une case par séance, les faites cochées */
  function carteFormule(id, pro) {
    const pk = packEnCours(id),
      ab = !pk && typeof coAboMois === 'function' ? coAboMois(id) : null,
      x = pro[id];
    if (!pk && !ab) return '';
    const st = typeof coPayState === 'function' ? coPayState(pk || ab.a) : { etat: 'paye' },
      payeTag =
        st.etat === 'paye'
          ? `<span class="etiquette etiquette--reussi">${P('cocher')}Payé</span>`
          : `<button class="etiquette dj-etiquette-bouton" type="button" data-a="coAchat" data-id="${id}">${P('argent')}${st.etat === 'partiel' ? 'Payé en partie' : 'À payer'}</button>`,
      cases = pk
        ? Array.from(
            { length: pk.n },
            (_, i) =>
              `<span class="dj-case${i < pk.used ? ' dj-case--faite' : i === pk.used ? ' dj-case--suivante' : ''}">${i < pk.used ? P('cocher') : ''}</span>`
          ).join('')
        : ab.quota
          ? Array.from(
              { length: ab.quota },
              (_, i) =>
                `<span class="dj-case${i < ab.fait ? ' dj-case--faite' : ''}">${i < ab.fait ? P('cocher') : ''}</span>`
            ).join('')
          : '',
      nom = pk ? pk.nom || ofLabel(pk.t, pk.ref) : ab.a.nom || 'Abonnement',
      reste = pk
        ? plural(pk.n - pk.used, 'restante', 'restantes').replace(/^(\d+) /, '$1 ')
        : ab.quota
          ? `${ab.fait} sur ${ab.quota} ce mois-ci`
          : '';
    return `<section class="dj-carte dj-pile dj-formule"><div class="dj-carte__tete"><span class="t-carte">${DJ.esc(nom)}</span><span class="t-petit t-second">${reste}</span></div>${cases ? `<div class="dj-cases" role="img" aria-label="${pk ? `${pk.used} séances faites sur ${pk.n}` : reste}">${cases}</div>` : ''}<div class="dj-carte__tete"><span class="t-petit t-second">${x ? 'Prochaine : ' + DJ.esc(quand(x).replace(/^./, c => c.toLowerCase())) : 'Pas de séance prévue'}</span>${payeTag}</div></section>`;
  }
  function fiche(id, plein) {
    if (!id || !(M[id] || coEl(id)))
      return `<div class="dj-carte">${DJ.etat('joueur', 'Choisis un élève', 'Sa fiche s’affiche ici.')}</div>`;
    const pro = prochaines(),
      gs = coGroupsOf(id),
      lv = coLvl(id),
      sous = [lv ? 'Niveau ' + (lv.n || '') + (lv.name ? ' · ' + lv.name : '') : '', gs.map(g => g.name).join(', ')]
        .filter(Boolean)
        .join(' · '),
      tete = `<div class="dj-fiche__tete">${DJ.avatar(id, 56)}<div class="dj-fiche__nom"><h2 class="t-ecran dj-maj">${DJ.esc(svName(id))}</h2>${sous ? `<span class="t-petit t-second">${DJ.esc(sous)}</span>` : ''}</div><div class="dj-rangee dj-fiche__actions"><button class="bouton-picto bouton-picto--creux" type="button" data-a="djElPlus" data-id="${id}" aria-label="Plus d’options">${P('plusdoptions')}</button><button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="dm" data-id="${id}">${P('message')}Écrire</button><button class="bouton bouton--surface bouton--petit" type="button" data-a="u2Prog" data-id="${id}">${P('agenda')}Programmer</button>${DJ.large() ? `<button class="bouton bouton--principal bouton--petit" type="button" data-a="coAchat" data-id="${id}">${P('argent')}Noter un paiement</button>` : ''}</div></div>`,
      rubs = RUBRIQUES.filter(([k]) => k !== 'saison' || typeof retroVue === 'function'),
      r = rubs.some(([k]) => k === S.djElRub) ? S.djElRub : 'histo',
      onglets = `<div class="dossier__onglets" role="tablist" aria-label="Rubriques de la fiche">${rubs.map(([k, n]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${k === r}" data-a="djElRub" data-k="${k}">${n}</button>`).join('')}</div>`,
      contenu =
        r === 'histo'
          ? seances(id)
          : `<div class="dj-ancien dj-rubrique">${corps(id, r) || DJ.etat('info', 'Rien à afficher', '')}</div>`;
    return `<div class="dj-fiche${plein ? ' dj-fiche--pleine' : ''}">${tete}${carteFormule(id, pro)}<div class="dossier">${onglets}<div class="dossier__panneau">${contenu}</div></div>${DJ.large() ? '' : `<button class="bouton bouton--principal dj-flottant" type="button" data-a="coAchat" data-id="${id}">${P('argent')}<span class="bouton__nom">Noter un paiement</span></button>`}</div>`;
  }
  /* « … » : modifier la fiche, relier ou changer de compte */
  A.djElPlus = d => {
    const id = d.id,
      lien = M[id]
        ? coEl(id)
          ? `<button data-a="coLink" data-id="${id}">${ic('link')}Changer de compte</button>`
          : ''
        : `<button data-a="coLink" data-id="${id}">${ic('link')}${(coEl(id) || {}).ramU ? 'Changer de compte' : 'Relier à un compte /RAM'}</button>`;
    sheet(
      esc(svName(id)),
      `<div class="body"><div class="menu"><button data-a="coEditEl" data-id="${id}">${ic('edit')}Modifier la fiche</button>${lien}<button data-a="coAchat" data-id="${id}">${ic('euro')}Noter un paiement</button></div></div>`
    );
  };

  DJ.V.eleves = () => {
    if (S.elF === 'pay' && !DJ.large()) {
      // À encaisser : l'écran de coach/ (qui doit quoi, packs bientôt finis), sous les filtres
      const t = document.createElement('template');
      t.innerHTML = V.eleves();
      t.content.querySelectorAll('.seg[role="tablist"]').forEach(e => e.remove());
      return `<div class="dj-page">${liste('')}<div class="dj-ancien">${t.content.querySelector('.u2enc') ? t.content.querySelector('.u2enc').outerHTML : ''}</div></div>`;
    }
    if (!DJ.large()) return `<div class="dj-page">${liste('')}</div>`;
    const tous = dansClub(),
      sel = tous.includes(S.elSel) ? S.elSel : tous.sort((a, b) => svName(a).localeCompare(svName(b), 'fr'))[0];
    S.elSel = sel;
    return `<div class="dj-page dj-eleves"><div class="dj-col dj-eleves__liste">${liste(sel)}</div><div class="dj-col">${fiche(sel)}</div></div>`;
  };
  DJ.T.eleves = () => [
    DJ.large() || S.elF !== 'pay' ? 'Élèves' : 'À encaisser',
    (() => {
      const t = dansClub(),
        n = t.filter(coEnActivite).length;
      return plural(t.length, 'élève') + (n ? ` · ${n} en activité` : '');
    })()
  ];
  DJ.Tx.eleves = () =>
    DJ.large()
      ? `<div class="dj-rangee"><button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="formules">${P('argent')}Formules et tarifs</button><button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="niveaux">${P('filtre')}Échelles de niveaux</button></div>`
      : '';

  DJ.V.eleve = id => `<div class="dj-page">${fiche(id, true)}</div>`;
  DJ.T.eleve = id => {
    const gs = coGroupsOf(id);
    return [svName(id), gs.length ? gs.map(g => g.name).join(', ') : M[id] ? 'Compte /Buvette' : 'Sans compte'];
  };
  render();
})();
