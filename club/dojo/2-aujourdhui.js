/* Nouvelle /Dojo — dojo/2-aujourdhui.js : Aujourd'hui (Figma « Aujourd’hui » 19:182, « Ordinateur · Aujourd’hui » 20:1612).
   La séance en cours ou la prochaine, avec l'appel sous le pouce ; ensuite les autres séances du jour ; à droite (ou dessous)
   ce qu'il reste à faire et les chiffres du mois. Les données et les actions sont celles de coach/ (coPres, open seance…). */
(function () {
  const P = DJ.P;
  const MOIS = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre'
  ];
  const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const hTxt = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const debut = x => hMin(hAt(x.g, x.d));
  const fin = x => debut(x) + durMin(durAt(x.g, x.d));
  const maintenant = () => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  };
  const lieu = x => (x.g.loc || {})[x.d] || x.g.defLoc || 'En salle';
  const eleves = x => {
    const s = x.s || {};
    return coStu(x.g)
      .filter(k => !(s.out || []).includes(k))
      .concat(s.plus || [])
      .sort((a, b) => svName(a).localeCompare(svName(b), 'fr'));
  };
  const nomCourt = k => {
    const n = String(svName(k)).trim().split(/\s+/);
    return n.length > 1 ? n[0] + ' ' + n[n.length - 1][0] + '.' : n[0];
  };

  /* la séance à l'écran : celle en cours, sinon la prochaine, sinon la dernière du jour */
  function laSeance(l) {
    const t = maintenant();
    return l.find(x => debut(x) <= t && t < fin(x)) || l.find(x => debut(x) > t) || l[l.length - 1];
  }

  /* la carte de la séance : heure, nom, lieu, appel, quatre actions */
  function carteSeance(x) {
    const id = sesKey(x.g, x.d),
      pr = coPresOf(x),
      l = eleves(x),
      faits = l.filter(k => pr[k]).length,
      theme = (x.s && x.s.theme) || (REGLES.cycleDe(x.g, x.d) || {}).theme || '',
      appel = l.length
        ? l
            .map(k => {
              const v = pr[k] === 'P' ? 'present' : pr[k] === 'A' || pr[k] === 'E' ? 'absent' : '';
              return `<div class="dj-appel__ligne"><span class="dj-appel__nom">${DJ.esc(nomCourt(k))}</span><div class="segments presence"${v ? ` data-etat="${v}"` : ''} role="radiogroup" aria-label="${DJ.esc(svName(k))}"><button class="segment" type="button" role="radio" aria-checked="${v === 'present'}" data-a="coPres" data-id="${id}" data-k="${k}" data-s="P" data-valeur="present">${P('cocher')}Présent</button><button class="segment" type="button" role="radio" aria-checked="${v === 'absent'}" data-a="coPres" data-id="${id}" data-k="${k}" data-s="A" data-valeur="absent">${P('fermer')}Absent</button></div></div>`;
            })
            .join('')
        : `<p class="t-petit t-second dj-appel__vide">Aucun élève dans ce groupe.</p>`;
    return `<article class="dj-seance" aria-label="${DJ.esc(x.g.name)}">
<div class="dj-seance__tete"><div class="dj-seance__haut"><span class="dj-seance__heure">${hTxt(debut(x))} – ${hTxt(fin(x))}</span>${l.length ? `<span>${faits} sur ${l.length} pointés</span>` : ''}</div>
<a class="dj-seance__nom" href="#" data-a="open" data-v="seance" data-id="${id}">${DJ.esc(x.g.name)}</a>
<span class="dj-seance__lieu">${DJ.esc(lieu(x))}${theme ? ' · ' + DJ.esc(theme) : ''}</span></div>
<div class="dj-appel">${appel}</div>
<div class="dj-seance__actions">
<button class="bouton bouton--barre" type="button" data-a="coShift" data-id="${x.g.id}" data-d="${x.d}">${P('reporter')}Reporter</button>
<button class="bouton bouton--barre" type="button" data-a="cancelCourse" data-id="${x.g.id}" data-d="${x.d}">${P('interdit')}Annuler</button>
<button class="bouton bouton--barre" type="button" data-a="coNewGrpMsg" data-id="${x.g.id}">${P('message')}Écrire</button>
<button class="bouton bouton--barre" type="button" data-a="open" data-v="seance" data-id="${id}">${P('crayon')}Bilan</button>
</div></article>`;
  }

  /* une ligne « Ensuite » : l'heure en gros, le nom, les élèves et le lieu */
  const ligneSeance = x => {
    const n = eleves(x).length,
      cx = isCx(x.g, x.d);
    return `<a class="ligne" href="#" data-a="open" data-v="seance" data-id="${sesKey(x.g, x.d)}"><span class="dj-heure">${hTxt(debut(x)).replace(/ 00$/, '')}</span><span class="ligne__textes"><span class="ligne__titre">${DJ.esc(x.g.name)}</span><span class="ligne__detail">${cx ? 'Annulée' : n === 1 ? 'Séance individuelle' : plural(n, 'élève')} · ${DJ.esc(lieu(x))}</span></span>${cx ? `<span class="etiquette etiquette--erreur">${P('interdit')}Annulée</span>` : ''}${P('droite', 'ligne__chevron')}</a>`;
  };

  /* « À faire » : une ligne par sorte de tâche, le nombre dans la pastille */
  function aFaire() {
    const l = [],
      ligne = (n, titre, detail, go) =>
        `<a class="ligne" href="#" ${go}><span class="avatar avatar--32" aria-hidden="true">${n}</span><span class="ligne__textes"><span class="ligne__titre">${titre}</span><span class="ligne__detail">${detail}</span></span>${P('droite', 'ligne__chevron')}</a>`,
      noms = a => [...new Set(a)].slice(0, 2).join(', ') + (new Set(a).size > 2 ? '…' : '');
    const bil = coBilansTodo(7),
      br = BROUILLONS.filter(b => grp(b.g)),
      nb = bil.length + br.length;
    if (nb)
      l.push(
        ligne(
          nb,
          nb > 1 ? `Écrire ${nb} bilans` : 'Écrire 1 bilan',
          DJ.esc(noms(bil.map(x => x.g.name).concat(br.map(b => grp(b.g).name)))),
          bil.length === 1 && !br.length
            ? `data-a="open" data-v="seance" data-id="${sesKey(bil[0].g, bil[0].d)}"`
            : 'data-a="tab" data-t="asuivi"'
        )
      );
    const pay = typeof coPayTodo === 'function' ? coPayTodo() : [];
    if (pay.length)
      l.push(
        ligne(
          pay.length,
          pay.length > 1 ? `Encaisser ${pay.length} paiements` : 'Encaisser 1 paiement',
          noms(pay.map(p => p.t)),
          'data-a="coPayGo"'
        )
      );
    coVideosTodo().forEach(v =>
      l.push(ligne(1, 'Regarder une vidéo', DJ.esc(svName(v.to)), `data-a="open" data-v="dm" data-id="${v.to}"`))
    );
    coCycTodo().forEach(x =>
      l.push(
        ligne(
          1,
          x.k === 'obj' ? 'Fixer les objectifs du cycle' : 'Écrire le bilan du cycle',
          DJ.esc(x.g.name),
          `data-a="coCycleCfg" data-id="${x.g.id}" data-c="${x.c.id}"`
        )
      )
    );
    const un = coUnread();
    if (un)
      l.push(
        ligne(
          un,
          un > 1 ? `Lire ${un} messages` : 'Lire 1 message',
          'Réponses de tes élèves',
          'data-a="tab" data-t="msgs"'
        )
      );
    return l.length
      ? `<div class="liste dj-afaire">${l.join('')}</div>`
      : `<div class="dj-carte">${DJ.etat('cocher', 'Tout est à jour', 'Bilans écrits, paiements encaissés, messages lus.', '', 'reussi')}</div>`;
  }

  /* les chiffres du mois, comparés au mois d'avant */
  function chiffres() {
    const m0 = TODAY.slice(0, 8) + '01',
      fin0 = isoIn(
        -1,
        (+TODAY.slice(5, 7) === 12
          ? +TODAY.slice(0, 4) + 1 + '-01'
          : TODAY.slice(0, 5) + String(+TODAY.slice(5, 7) + 1).padStart(2, '0')) + '-01'
      ),
      dAvant = new Date(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 2, 1),
      m1 = dAvant.getFullYear() + '-' + String(dAvant.getMonth() + 1).padStart(2, '0') + '-01',
      fin1 = isoIn(-1, m0),
      compte = (a, b) => coSessions(a, b, 'me', 1).filter(x => !isCx(x.g, x.d)),
      l0 = compte(m0, fin0),
      l1 = compte(m1, fin1),
      h = l => Math.round(l.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0) / 60),
      mois = MOIS[+TODAY.slice(5, 7) - 1],
      moisAvant = MOIS[dAvant.getMonth()].toLowerCase(),
      ecart = (a, b, u) =>
        a === b
          ? `Autant qu’en ${moisAvant}`
          : `${Math.abs(a - b)} ${u}${Math.abs(a - b) > 1 ? 's' : ''} de ${a > b ? 'plus' : 'moins'} qu’en ${moisAvant}`,
      carte = (nom, v, d) =>
        `<div class="carte-chiffre"><span class="carte-chiffre__nom">${nom}</span><span class="carte-chiffre__valeur roule" data-valeur="${v}">${v}</span><span class="carte-chiffre__detail">${d}</span></div>`;
    return `<h2 class="dj-titre">${mois}</h2><div class="dj-chiffres">${carte('Séances', l0.length, ecart(l0.length, l1.length, 'séance'))}${carte('Heures', h(l0), ecart(h(l0), h(l1), 'heure'))}</div>`;
  }

  DJ.carteSeance = carteSeance; // aussi pour la séance ouverte et le planning
  DJ.V.today = () => {
    coExtCheck();
    const l = coSessions(TODAY, TODAY, 'me', 1),
      actives = l.filter(x => !isCx(x.g, x.d)),
      x = laSeance(actives),
      autres = l.filter(y => y !== x && (!x || debut(y) >= debut(x) || isCx(y.g, y.d))),
      gauche = x
        ? carteSeance(x) +
          (autres.length
            ? `<h2 class="dj-titre">Ensuite</h2><div class="liste">${autres.map(ligneSeance).join('')}</div>`
            : '')
        : `<div class="dj-carte">${DJ.etat('agenda', 'Pas de séance aujourd’hui', 'Pose une séance, elle apparaîtra ici.', `<button class="bouton bouton--petit" type="button" data-a="u2New">${P('plus')}Nouvelle séance</button>`)}</div>`;
    return `<div class="dj-page"><div class="dj-deux"><div class="dj-col">${gauche}</div><div class="dj-col"><h2 class="dj-titre">À faire</h2>${aFaire()}${chiffres()}</div></div></div>`;
  };

  /* titre : la date du jour ; sur ordinateur, le résumé de la journée et le choix Ma journée / Mon tableau */
  DJ.T.today = () => {
    const l = coSessions(TODAY, TODAY, 'me', 1).filter(x => !isCx(x.g, x.d)),
      h = l.reduce((a, x) => a + durMin(durAt(x.g, x.d)), 0);
    return [
      (() => {
        const d = new Date(TODAY + 'T12:00');
        return DJ.large()
          ? `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()].toLowerCase()}`
          : `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]
              .slice(0, 4)
              .replace(/(.{3}).*/, '$1')
              .toLowerCase()}.`;
      })(),
      l.length ? `${plural(l.length, 'séance')} · ${hTxt(h)}` : 'Aucune séance'
    ];
  };
  DJ.Tx = DJ.Tx || {};
  DJ.Tx.today = () =>
    DJ.large() && V.tableau
      ? `<div class="segments dj-vue" role="radiogroup" aria-label="Vue"><button class="segment" type="button" role="radio" aria-checked="true">Ma journée</button><button class="segment" type="button" role="radio" aria-checked="false" data-a="tab" data-t="tableau">Mon tableau</button></div>`
      : '';
  render();
})();
