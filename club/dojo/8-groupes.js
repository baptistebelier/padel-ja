/* Nouvelle /Dojo — dojo/8-groupes.js : Groupes (liste) et fiche du groupe.
   Même principe que les Élèves : sur ordinateur, la liste à gauche et le groupe choisi à droite ; au téléphone, la liste
   puis le groupe en page. La fiche reprend ses élèves et ses séances ; tout le reste de l'ancienne page du groupe
   (discussion, cycle, formules, thèmes, séances faites) reste dans l'onglet « Réglages du groupe », par la passerelle. */
(function () {
  const P = DJ.P,
    ancien = V.cgroupe,
    JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
    MOIS = [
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
    ],
    hTxt = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''),
    jourLong = d => {
      const x = new Date(d + 'T12:00');
      return `${JOURS[x.getDay()].replace(/^./, c => c.toUpperCase())} ${x.getDate()} ${MOIS[x.getMonth()]}`;
    },
    places = g => coStu(g).length + (g.max ? '/' + g.max : '') + ' élève' + (coStu(g).length > 1 ? 's' : '');
  S.djGrQ = S.djGrQ || '';
  A.djGrSel = d => {
    S.djGrSel = d.id;
    S.djGrOng = 'eleves';
    render(true);
  };
  A.djGrOng = d => {
    S.djGrOng = d.k;
    render(true);
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'dj-gr-q') return;
    S.djGrQ = e.target.value;
    const p = e.target.selectionStart;
    render(true);
    const n = $('dj-gr-q');
    if (n) {
      n.focus();
      n.setSelectionRange(p, p);
    }
  });
  const tous = () => coGroups('', true).filter(coIsGrp);
  function ligne(g, sel) {
    const go = DJ.large() ? `data-a="djGrSel" data-id="${g.id}"` : `data-a="open" data-v="cgroupe" data-id="${g.id}"`;
    return `<a class="ligne" href="#" ${go}${g.id === sel ? ' aria-selected="true" aria-current="true"' : ''}><span class="avatar avatar--40 dj-avatar-groupe" aria-hidden="true">${P('groupe')}</span><span class="ligne__textes"><span class="ligne__titre">${DJ.esc(g.name)}</span><span class="ligne__detail">${DJ.esc(coSlot(g))} · ${places(g)}</span></span>${coOver(g) ? '<span class="etiquette">Terminé</span>' : P('droite', 'ligne__chevron')}</a>`;
  }
  function liste(sel) {
    const q = fold(S.djGrQ),
      clubs = coClubList(),
      l = tous().filter(g => !q || fold(g.name).includes(q)),
      bloc = gs => `<div class="liste">${gs.map(g => ligne(g, sel)).join('')}</div>`;
    let h = `<label class="recherche">${P('recherche')}<input id="dj-gr-q" type="search" placeholder="Rechercher un groupe" aria-label="Rechercher un groupe" value="${DJ.esc(S.djGrQ)}" autocomplete="off"></label>`;
    if (!l.length)
      h += `<div class="dj-carte">${DJ.etat('groupe', q ? 'Aucun groupe trouvé' : 'Aucun groupe', q ? 'Essaie un autre nom.' : 'Un groupe rassemble des élèves qui jouent ensemble chaque semaine, avec leur discussion dans /Buvette.')}</div>`;
    clubs.forEach(c => {
      const gs = l.filter(g => coClubOf(g) === c.id),
        cours = gs.filter(g => !coOver(g)),
        finis = gs.filter(coOver);
      if (!gs.length && clubs.length > 1) return;
      if (clubs.length > 1) h += `<h3 class="dj-sous-titre">${DJ.esc(c.name)}</h3>`;
      if (cours.length) h += bloc(cours);
      if (finis.length)
        h += `<details class="dj-replie"${q ? ' open' : ''}><summary class="dj-sous-titre">${P('bas', 'picto--petit')}Groupes terminés · ${finis.length}</summary>${bloc(finis)}</details>`;
    });
    return (
      h +
      `<div class="dj-rangee dj-groupes__outils"><button class="bouton bouton--surface" type="button" data-a="coNewGrp" data-c="${coMainId()}">${P('plus')}Créer un groupe</button><button class="bouton bouton--discret" type="button" data-a="coOtherClub">${P('club')}J’enseigne dans un autre club</button></div>`
    );
  }
  const ONGLETS = [
    ['eleves', 'Élèves'],
    ['seances', 'Séances'],
    ['plus', 'Réglages du groupe']
  ];
  function fiche(id, plein) {
    const g = grp(id);
    if (!g) return `<div class="dj-carte">${DJ.etat('groupe', 'Groupe introuvable', '')}</div>`;
    const st = coStu(g),
      up = coDates(g, TODAY, g.to && g.to > TODAY ? g.to : isoIn(180)).filter(d => !isCx(g, d)),
      c = chans.find(x => x.id === g.id),
      o = ONGLETS.some(([k]) => k === S.djGrOng) ? S.djGrOng : 'eleves',
      enseignant = g.coach && M[g.coach] ? svName(g.coach) : '';
    let panneau = '';
    if (o === 'eleves')
      panneau = st.length
        ? `<div class="liste">${st
            .map(k => {
              const lv = coLvl(k);
              return `<a class="ligne" href="#" data-a="open" data-v="eleve" data-id="${k}">${DJ.avatar(k, 40)}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(svName(k))}</span><span class="ligne__detail">${lv ? 'Niveau ' + DJ.esc(String(lv.n || '')) + (lv.name ? ' · ' + DJ.esc(lv.name) : '') : M[k] ? 'Compte /Buvette' : 'Sans compte'}</span></span>${P('droite', 'ligne__chevron')}</a>`;
            })
            .join('')}</div>`
        : DJ.etat('joueur', 'Aucun élève', 'Ajoute les élèves depuis les réglages du groupe.');
    else if (o === 'seances') {
      const faites = coDates(g, g.from || isoIn(-365), isoIn(-1))
        .reverse()
        .slice(0, 6);
      const row = d =>
        `<a class="ligne" href="#" data-a="open" data-v="seance" data-id="${sesKey(g, d)}"><span class="dj-heure">${hTxt(hMin(hAt(g, d))).replace(/ 00$/, '')}</span><span class="ligne__textes"><span class="ligne__titre">${jourLong(d)}</span><span class="ligne__detail">${DJ.esc((sesFind(g, d) || {}).theme || (g.loc || {})[d] || g.defLoc || 'En salle')}</span></span>${isCx(g, d) ? '<span class="etiquette">Annulée</span>' : P('droite', 'ligne__chevron')}</a>`;
      panneau =
        `<h3 class="dj-sous-titre">À venir · ${up.length}</h3>` +
        (up.length
          ? `<div class="liste">${up.slice(0, 6).map(row).join('')}</div>`
          : `<p class="t-petit t-second">Aucune séance à venir.</p>`) +
        `<button class="bouton bouton--surface" type="button" data-a="coPlan" data-id="${g.id}">${P('plus')}Ajouter des séances</button>` +
        (faites.length
          ? `<h3 class="dj-sous-titre">Dernières séances</h3><div class="liste">${faites.map(row).join('')}</div>`
          : '');
    } else {
      const h = ancien(id),
        t = document.createElement('template');
      t.innerHTML = h;
      // la carte du haut (nom, créneau) est déjà dans la nouvelle tête
      const premiere = t.content.querySelector('.pad > .card');
      if (premiere) premiere.remove();
      panneau = `<div class="dj-ancien dj-rubrique">${t.innerHTML}</div>`;
    }
    return `<div class="dj-fiche${plein ? ' dj-fiche--pleine' : ''}"><div class="dj-fiche__tete"><span class="avatar avatar--56 dj-avatar-groupe" aria-hidden="true">${P('groupe')}</span><div class="dj-fiche__nom"><h2 class="t-ecran dj-maj">${DJ.esc(g.name)}</h2><span class="t-petit t-second">${DJ.esc([coSlot(g), g.dur, g.defLoc || 'En salle'].filter(Boolean).join(' · '))}</span></div><div class="dj-rangee dj-fiche__actions">${c ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="chan" data-id="${c.id}">${P('message')}Écrire au groupe</button>` : ''}<button class="bouton bouton--principal bouton--petit" type="button" data-a="coPlan" data-id="${g.id}">${P('plus')}Séances</button></div></div>
<div class="dj-chiffres dj-chiffres--trois"><div class="carte-chiffre"><span class="carte-chiffre__nom">Élèves</span><span class="carte-chiffre__valeur">${st.length}${g.max ? '<small>/' + g.max + '</small>' : ''}</span></div><div class="carte-chiffre"><span class="carte-chiffre__nom">À venir</span><span class="carte-chiffre__valeur">${up.length}</span></div><div class="carte-chiffre"><span class="carte-chiffre__nom">Enseignant</span><span class="carte-chiffre__valeur dj-chiffre-texte">${DJ.esc(enseignant || 'À choisir')}</span></div></div>
${coOver(g) ? `<div class="dj-bandeau">${P('info')}<span>Cycle terminé le ${fmtD(g.to)}.</span></div>` : ''}
<div class="dossier"><div class="dossier__onglets" role="tablist" aria-label="Rubriques du groupe">${ONGLETS.map(([k, n]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${k === o}" data-a="djGrOng" data-k="${k}">${n}</button>`).join('')}</div><div class="dossier__panneau">${panneau}</div></div></div>`;
  }
  DJ.V.clubs = () => {
    if (!DJ.large()) return `<div class="dj-page">${liste('')}</div>`;
    const l = tous(),
      sel = l.some(g => g.id === S.djGrSel) ? S.djGrSel : (l.find(g => !coOver(g)) || l[0] || {}).id;
    S.djGrSel = sel;
    return `<div class="dj-page dj-eleves"><div class="dj-col dj-eleves__liste">${liste(sel)}</div><div class="dj-col">${sel ? fiche(sel) : `<div class="dj-carte">${DJ.etat('groupe', 'Aucun groupe', '')}</div>`}</div></div>`;
  };
  DJ.T.clubs = () => {
    const n = tous().filter(g => !coOver(g)).length;
    return ['Groupes', plural(n, 'groupe en cours', 'groupes en cours')];
  };
  DJ.Tx.clubs = () =>
    DJ.large()
      ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="niveaux">${P('filtre')}Échelles de niveaux</button>`
      : '';
  DJ.V.cgroupe = id => `<div class="dj-page">${fiche(id, true)}</div>`;
  DJ.T.cgroupe = id => {
    const g = grp(id);
    return [g ? g.name : 'Groupe', g ? coSlot(g) : ''];
  };
  render();
})();
