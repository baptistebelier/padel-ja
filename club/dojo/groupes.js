/* Nouvelle /Dojo — dojo/groupes.js : les Groupes, la page d'un groupe et la création d'un groupe
   (maquettes Figma 34:10020, 34:10252, 34:10465 et 32:5880).
   Un groupe s'écrit comme coach_creer_groupe (lib/mcp.js) : type train, jour, heure, durée, lieu, élèves (mem pour les
   adhérents, ext pour les autres), et sa discussion /Buvette (collection chan, même identifiant). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.groupes = { q: '', filtre: 'encours', onglet: 'seances' });

  /* mes groupes d'entraînement (pas les séances ponctuelles) */
  M.listeGroupes = () =>
    M.groupes()
      .filter(
        g => !g.once && (g.coach === D.moi || M.seances(DJ.auj(), DJ.plus(DJ.auj(), 60)).some(x => x.g.id === g.id))
      )
      .sort((a, b) => a.day - b.day || DJ.minutes(a.h) - DJ.minutes(b.h) || a.name.localeCompare(b.name, 'fr'));
  const detail = g => `${M.creneau(g).split(' · ')[0]} · ${DJ.pluriel(M.eleves(g).length, 'élève')}`;

  M.groupesAffiches = () =>
    DJ.classer(
      'groupes',
      D.reunir(() =>
        DJ.mesurer(
          'groupes',
          M.listeGroupes().map(g => ({ id: g.id, name: g.name, g, fini: M.termine(g), detail: detail(g) }))
        )
      )
    );
  /* ---------- la liste ---------- */
  function liste(choisi) {
    const q = DJ.plat(S.q.trim()),
      tous = M.groupesAffiches(),
      l = tous.filter(g => (S.filtre === 'encours' ? !g.fini : g.fini) && (!q || DJ.plat(g.name).includes(q)));
    return `<div class="pile dj-groupes__liste">
      <div class="dj-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher un groupe" value="${esc(S.q)}" data-saisie="groupesQ" aria-label="Rechercher un groupe"></label>${DJ.boutonTri('groupes')}</div>
      <div class="filtres" data-un-seul role="group" aria-label="Filtrer">${[
        ['encours', 'En cours'],
        ['termines', 'Terminés'],
        ['ouverts', 'Ouverts aux inscriptions']
      ]
        .map(
          ([v, n]) =>
            `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="groupesFiltre" data-id="${v}">${S.filtre === v ? P('cocher') : ''}${n}</button>`
        )
        .join('')}</div>
      ${
        S.filtre === 'ouverts'
          ? DJ.listeCollectifs()
          : l.length
            ? DJ.presenter('groupes', l, {
                lien: g => '#/groupe/' + encodeURIComponent(D.ref(g, g.id)),
                choisi: g => g.id === choisi && g.dans === D.club,
                ailleurs: g => (D.tous ? D.nomDe(g.dans) : '')
              })
            : DJ.etat(
                'groupe',
                tous.length ? 'Aucun groupe ici' : 'Pas encore de groupe',
                tous.length
                  ? 'Essaie l’autre filtre ou un autre nom.'
                  : 'Crée ton premier groupe : sa discussion /Buvette est créée avec.',
                tous.length
                  ? ''
                  : `<button class="bouton bouton--principal" type="button" data-a="nouveauGroupe">${P('plus')}<span class="bouton__nom">Nouveau groupe</span></button>`
              )
      }
    </div>`;
  }

  /* ---------- la formule d'un groupe : ses séances comptées, et celles à poser ---------- */
  M.sansDate = (g, c) => R.cycleEtat(g, c, d => M.seance(g, d), DJ.auj()).sansDate;
  M.formuleAPoser = g => {
    const c = R.cycleCourant(g, DJ.auj());
    return c && M.sansDate(g, c) > 0 ? c : null;
  };
  /* pose des séances [{ d, h }] : la date entre dans la formule, avec son heure, sa durée et son lieu s'ils changent */
  M.poserAuGroupe = (g0, c0, liste, { dur, lieu }) =>
    D.modifier(M.coll(g0), g0.id, g => {
      const c = c0 && (g.cycles || []).find(x => x.id === c0.id),
        jours = liste.map(x => x.d);
      if (c) c.dates = [...new Set((c.dates || []).concat(jours))].sort();
      ['hr', 'du', 'loc'].forEach(k => (g[k] = Object.assign({}, g[k])));
      liste.forEach(({ d, h }) => {
        g.skip = (g.skip || []).filter(x => x !== d);
        if (!R.trainOn(g, d)) g.extra = (g.extra || []).concat(d).sort();
        if (h === g.h) delete g.hr[d];
        else g.hr[d] = h;
        if (dur === ((c && c.dur) || g.dur)) delete g.du[d];
        else g.du[d] = dur;
        if (lieu === g.defLoc) delete g.loc[d];
        else g.loc[d] = lieu;
      });
      ['hr', 'du', 'loc'].forEach(k => Object.keys(g[k]).length || delete g[k]);
      ['skip', 'extra'].forEach(k => g[k] && !g[k].length && delete g[k]);
      // un groupe terminé qui reprend des séances n'est plus terminé
      if (g.fini && jours.some(d => d >= DJ.auj())) delete g.fini;
    });
  DJ.ouvrirGroupe = id => {
    S.choisi = id;
    if (grand()) S.filtre = M.termine(M.groupe(id)) ? 'termines' : 'encours';
    DJ.aller(grand() ? 'groupes' : 'groupe', grand() ? '' : id);
  };
  DJ.A.formuleGroupe = d => {
    const g = M.groupe(d.id),
      c = g && (g.cycles || []).find(x => x.id === d.cycle);
    if (!c) return;
    DJ.panneau(
      'Modifier la formule',
      `<form class="dj-feuille" data-form="formuleGroupe" data-id="${esc(g.id)}" data-cycle="${esc(c.id)}">
        ${DJ.champ('nom', 'Nom', c.nom || '', { requis: true, max: 60 })}
        ${DJ.champ('n', 'Nombre de séances', String(R.cycleEtat(g, c, x => M.seance(g, x), DJ.auj()).prevues || ''), { type: 'number', mode: 'numeric', requis: true })}
        <p class="t-petit t-second">Le pack de chaque élève suit ce nombre. Les prix ne changent pas.</p>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`,
      '',
      g.name
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="formuleGroupe"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      n = parseInt(v.n, 10),
      g = M.groupe(f.dataset.id),
      c = (g.cycles || []).find(x => x.id === f.dataset.cycle),
      e = R.cycleEtat(g, c, d => M.seance(g, d), DJ.auj()),
      refus = (titre, detail) => window.Socle.message({ etat: 'erreur', titre, detail });
    if (!v.nom) return refus('Donne un nom à la formule');
    if (!(n >= 1 && n <= 200)) return refus('Nombre de séances à vérifier');
    if (n < e.posees)
      return refus(
        'Trop peu de séances',
        `${DJ.pluriel(e.posees, 'séance est déjà posée', 'séances sont déjà posées')}.`
      );
    if (n !== e.prevues)
      M.eleves(g).forEach(k => {
        const lie = a => a.t === 'pack' && a.cycle === g.id + ':' + c.id && !a.clos && +a.n === e.prevues;
        if (((D.get('eleve', k) || {}).achats || []).some(lie))
          D.modifier('eleve', k, x => x.achats.filter(lie).forEach(a => (a.n = n)));
      });
    D.modifier(M.coll(g), g.id, x =>
      Object.assign(
        x.cycles.find(y => y.id === c.id),
        { nom: v.nom.slice(0, 60), n }
      )
    );
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: 'Formule modifiée', detail: v.nom });
  });

  /* ---------- la page d'un groupe ---------- */
  function carteCycle(g) {
    const c = R.cycleCourant(g, DJ.auj());
    if (!c) return '';
    const e = R.cycleEtat(g, c, d => M.seance(g, d), DJ.auj()),
      total = Math.max(e.prevues, 1);
    const cases = Array.from({ length: total }, (_, i) => `<span${i < e.faites ? ' data-faite' : ''}></span>`).join('');
    return `<div class="dj-cycle"><div class="dj-cycle__tete"><span class="t-carte">${esc(c.nom || 'Cycle')}</span><span class="t-petit-fort">${e.faites} séance${e.faites > 1 ? 's' : ''} sur ${e.prevues}</span></div><div class="dj-cycle__barre" role="img" aria-label="${e.faites} séances faites sur ${e.prevues}">${cases}</div><p class="t-petit">${esc(
      [
        e.aVenir ? `${e.aVenir} à venir` : '',
        e.aVerifier ? `${DJ.pluriel(e.aVerifier, 'appel', 'appels')} à faire` : '',
        e.sansDate ? `${e.sansDate} sans date` : e.aVenir || e.aVerifier ? '' : 'Toutes les séances sont posées'
      ]
        .filter(Boolean)
        .join(' · ')
    )}</p><div class="dj-cycle__pied">${
      e.sansDate
        ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="poserGroupe" data-id="${esc(g.id)}">${P('agenda')}<span class="bouton__nom">${e.sansDate > 1 ? `Poser ${e.sansDate} séances` : 'Poser la séance'}</span></button>`
        : ''
    }<button class="bouton bouton--surface bouton--petit" type="button" data-a="formuleGroupe" data-id="${esc(g.id)}" data-cycle="${esc(c.id)}">${P('crayon')}<span class="bouton__nom">Modifier</span></button></div></div>`;
  }
  /* sans formule en cours : une séance de plus s'ajoute quand même au groupe */
  const ajouter = g =>
    R.cycleCourant(g, DJ.auj())
      ? ''
      : `<div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton bouton--surface" type="button" data-a="poserGroupe" data-id="${esc(g.id)}">${P('plus')}<span class="bouton__nom">Ajouter des séances</span></button></div>`;
  function ongletSeances(g) {
    const auj = DJ.auj(),
      l = M.seances(DJ.plus(auj, -90), DJ.plus(auj, 60), 'tous').filter(x => x.g.id === g.id);
    const avenir = l.filter(x => x.d >= auj).slice(0, 5),
      faites = l
        .filter(x => x.d < auj)
        .reverse()
        .slice(0, 8);
    const ligne = x => {
      const passe = x.d < auj,
        etiq = x.annulee
          ? `<span class="etiquette etiquette--neutre">Annulée</span>`
          : passe && !M.appelFait(x)
            ? `<span class="etiquette etiquette--attention">${P('attention')}Appel à faire</span>`
            : passe && !(x.s && x.s.recap)
              ? `<span class="etiquette etiquette--attention">${P('attention')}Bilan à écrire</span>`
              : '';
      return `<a class="ligne${x.annulee ? ' dj-ligne-annulee' : ''}" href="#/seance/${encodeURIComponent(x.id)}"><span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(x.d))}</span><span class="ligne__detail">${esc((x.s && x.s.theme) || (passe ? 'Sans thème' : 'Thème à choisir'))}</span>${etiq ? `<span>${etiq}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</a>`;
    };
    if (!l.length)
      return (
        DJ.etat('agenda', 'Pas de séance', 'Ce groupe n’a pas de séance dans les semaines qui viennent.') + ajouter(g)
      );
    return (
      (avenir.length
        ? `<h3 class="dj-sous-titre">À venir</h3><div class="liste">${avenir.map(ligne).join('')}</div>`
        : '') +
      (faites.length
        ? `<h3 class="dj-sous-titre">Faites</h3><div class="liste">${faites.map(ligne).join('')}</div>`
        : '') +
      ajouter(g)
    );
  }
  function ongletEleves(g) {
    const l = M.eleves(g)
      .map(k => ({ k, n: M.nom(k) }))
      .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
    return `${
      l.length
        ? `<div class="liste">${l
            .map(
              e =>
                `<div class="ligne">${DJ.avatar(e.n)}<a class="ligne__textes dj-lien-plat" href="#/eleve/${encodeURIComponent(e.k)}"><span class="ligne__titre">${esc(e.n)}</span><span class="ligne__detail">${esc(M.situation(e.k).txt)}</span></a><button class="bouton-picto bouton-picto--plat" type="button" data-a="retirerEleve" data-id="${esc(g.id)}" data-k="${esc(e.k)}" aria-label="Retirer ${esc(e.n)} du groupe">${P('fermer')}</button></div>`
            )
            .join('')}</div>`
        : DJ.etat('joueur', 'Aucun élève', 'Ajoute les élèves qui viennent à ce cours.')
    }
    <div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton bouton--surface" type="button" data-a="ajouterEleves" data-id="${esc(g.id)}">${P('plus')}<span class="bouton__nom">Ajouter des élèves</span></button></div>`;
  }
  function ongletDiscussion(g) {
    if (!D.get('chan', g.id))
      return DJ.etat(
        'message',
        'Pas de discussion',
        'Ce groupe n’a pas de discussion /Buvette.',
        `<button class="bouton" type="button" data-a="creerDiscussion" data-id="${esc(g.id)}">${P('plus')}<span class="bouton__nom">Créer la discussion</span></button>`
      );
    return DJ.discussion('c:' + g.id);
  }
  const ONGLETS = [
    ['seances', 'Séances', ongletSeances],
    ['eleves', 'Élèves', ongletEleves],
    ['discussion', 'Discussion', ongletDiscussion]
  ];
  const sousTitre = g =>
    [
      DJ.plage(g.h, g.dur) && !g.libre ? `${DJ.maj(DJ.JOURS[g.day] || '')} ${DJ.plage(g.h, g.dur)}` : M.creneau(g),
      g.defLoc,
      g.max ? `${M.eleves(g).length} élèves sur ${g.max}` : DJ.pluriel(M.eleves(g).length, 'élève')
    ]
      .filter(Boolean)
      .join(' · ');
  function page(g, enPage) {
    const o = ONGLETS.find(x => x[0] === S.onglet) || ONGLETS[0];
    return `<div class="pile dj-fiche">
      ${enPage ? '' : `<div class="dj-fiche__tete"><div class="entete__titres"><h2 class="entete__titre">${esc(g.name)}</h2><span class="entete__sous">${esc(sousTitre(g))}</span></div><button class="bouton-picto" type="button" data-a="groupeMenu" data-id="${esc(g.id)}" aria-label="Modifier le groupe">${P('plusdoptions')}</button></div>`}
      ${carteCycle(g)}
      <div class="dossier">
        <div class="dossier__onglets" role="tablist">${ONGLETS.map(([v, nom]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${o[0] === v}" data-a="groupeOnglet" data-id="${v}">${nom}</button>`).join('')}</div>
        <div class="dossier__panneau" role="tabpanel">${o[2](g)}</div>
      </div>
    </div>`;
  }

  const grand = () => matchMedia('(min-width: 1100px)').matches;
  DJ.ECRANS.groupes = {
    choisir: id => {
      const g = M.groupe(id);
      S.choisi = id;
      if (g) S.filtre = M.termine(g) ? 'termines' : 'encours';
    },
    info: () => `${M.listeGroupes().filter(g => !M.termine(g)).length} en cours`,
    titre: () => {
      const l = M.listeGroupes();
      const fin = l.filter(M.termine).length;
      return ['Groupes', `${l.length - fin} en cours${fin ? ` · ${fin} terminé${fin > 1 ? 's' : ''}` : ''}`];
    },
    outils: () =>
      `<button class="bouton bouton--principal" type="button" data-a="nouveauGroupe">${P('plus')}<span class="bouton__nom">Nouveau groupe</span></button>`,
    corps: () => {
      if (!grand()) return liste('');
      if (S.filtre === 'ouverts') return liste('');
      const l = M.listeGroupes().filter(g => (S.filtre === 'encours' ? !M.termine(g) : M.termine(g)));
      const g = (S.choisi && M.groupe(S.choisi)) || l[0];
      return `<div class="colonnes dj-deux">${liste(g ? g.id : '')}${g ? page(g) : ''}</div>`;
    }
  };
  DJ.ECRANS.groupe = {
    parent: 'groupes',
    menu: 'groupes',
    titre: id => {
      const g = M.groupe(id);
      return g ? [g.name, sousTitre(g)] : ['Groupe', ''];
    },
    outils: id =>
      `<button class="bouton-picto" type="button" data-a="groupeMenu" data-id="${esc(id)}" aria-label="Modifier le groupe">${P('plusdoptions')}</button>`,
    corps: id => {
      const g = M.groupe(id);
      if (!g) return DJ.etat('groupe', 'Groupe introuvable', 'Il a peut-être été supprimé.');
      return page(g, true);
    }
  };

  /* ---------- créer un groupe ---------- */
  const heures = () => {
    const l = [];
    for (let m = 7 * 60; m <= 22 * 60; m += 30) l.push(DJ.heure(m));
    return l.map(h => [h, h]);
  };
  const durees = [45, 60, 75, 90, 120].map(m => [DJ.duree(m), DJ.duree(m)]);
  const jours = [1, 2, 3, 4, 5, 6, 0].map(j => [String(j), DJ.maj(DJ.JOURS[j])]);
  DJ.A.nouveauGroupe = d => {
    const eleves = M.mesEleves();
    DJ.panneau(
      'Nouveau groupe',
      `${DJ.ouCreer('nouveauGroupe', d)}<form class="dj-feuille" data-form="groupe">
        <p class="t-petit t-second">Sa discussion /Buvette est créée avec.</p>
        ${DJ.champ('nom', 'Nom du groupe', '', { requis: true, max: 60 })}
        <div class="dj-champs-2">${DJ.choix('jour', 'Jour', jours, d.jour ? String(DJ.date(d.jour).getDay()) : '2')}${DJ.choix('h', 'Heure', heures(), d.h || '18 h')}</div>
        <div class="dj-champs-2">${DJ.choix('dur', 'Durée', durees, '1 h 30')}${DJ.choix(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          'Padel'
        )}</div>
        <div class="dj-champs-2">${DJ.choix(
          'lieu',
          'Lieu',
          M.lieux().map(l => [l, l]),
          'En salle'
        )}${DJ.champ('max', 'Places', '', { type: 'number', mode: 'numeric' })}</div>
        ${
          eleves.length
            ? `<p class="t-petit-fort">Élèves</p><div class="filtres dj-eleves-choix" data-coche-nom="eleves">${eleves.map(e => `<button class="filtre" type="button" aria-pressed="false" data-v="${esc(e.k)}">${esc(e.n)}</button>`).join('')}</div>`
            : ''
        }
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('groupe')}<span class="bouton__nom">Créer le groupe</span></button>
      </form>`
    );
  };
  DJ.creerGroupe = v => {
    const id = DJ.nouvelId('g'),
      day = +v.jour,
      mem = [],
      ext = [];
    (v.eleves || []).forEach(k => (M.estMembre(k) ? mem : ext).push(k));
    let d0 = DJ.auj();
    while (DJ.date(d0).getDay() !== day) d0 = DJ.plus(d0, 1);
    const g = {
      type: 'train',
      name: v.nom.slice(0, 60),
      sport: v.sport || 'Padel',
      day,
      h: v.h,
      dur: v.dur,
      defLoc: v.lieu || 'En salle',
      locPref: 1,
      coach: D.moi,
      mem,
      ext,
      sub: `${DJ.JOURS[day]} ${v.h} · ${v.dur}`,
      tarif: { mode: 'seance', prix: 0 },
      from: d0,
      at: Date.now()
    };
    if (+v.max > 0) g.max = Math.min(60, Math.round(+v.max));
    D.modifier('group', id, x => Object.assign(x, g));
    D.modifier('chan', id, c =>
      Object.assign(c, { g: 'train', sport: g.sport, name: g.name, desc: g.sub, kid: 0, at: Date.now() })
    );
    return id;
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="groupe"], [data-form="groupeModif"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f);
    if (!v.nom) return window.Socle.message({ etat: 'erreur', titre: 'Donne un nom au groupe' });
    if (f.dataset.form === 'groupe') {
      const id = DJ.creerGroupe(v);
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Groupe créé', detail: v.nom });
      S.choisi = id;
      DJ.aller(grand() ? 'groupes' : 'groupe', grand() ? '' : id);
    } else {
      const id = f.dataset.id;
      D.modifier(M.coll(M.groupe(id)), id, g => {
        g.name = v.nom.slice(0, 60);
        g.defLoc = v.lieu || g.defLoc;
        g.locPref = 1;
        if (+v.max > 0) g.max = Math.min(60, Math.round(+v.max));
        else delete g.max;
      });
      if (D.get('chan', id)) D.modifier('chan', id, c => (c.name = v.nom.slice(0, 60)));
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Groupe enregistré' });
    }
  });

  /* ---------- modifier, terminer ---------- */
  DJ.A.groupeMenu = d => {
    const g = M.groupe(d.id);
    if (!g) return;
    DJ.panneau(
      'Modifier le groupe',
      `<form class="dj-feuille" data-form="groupeModif" data-id="${esc(g.id)}">
        ${DJ.champ('nom', 'Nom du groupe', g.name, { requis: true, max: 60 })}
        <div class="dj-champs-2">${DJ.choix(
          'lieu',
          'Lieu habituel',
          M.lieux().map(l => [l, l]),
          g.defLoc || 'En salle'
        )}${DJ.champ('max', 'Places', g.max ? String(g.max) : '', { type: 'number', mode: 'numeric' })}</div>
        <p class="t-petit t-second">Pour changer le jour ou l’heure d’une séance, ouvre-la puis « Déplacer ».</p>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>
      ${
        M.termine(g)
          ? ''
          : `<div class="zone-risquee"><p class="zone-risquee__titre">${P('attention')}Terminer le groupe</p><p class="zone-risquee__texte">Les séances passées, l’appel et les paiements sont gardés. Il n’y a plus de séance à venir.</p><button class="bouton maintenir bouton--plein" type="button" data-maintenu="terminerGroupe" data-id="${esc(g.id)}" data-fait="Groupe terminé">${P('corbeille')}<span class="bouton__nom">Maintenir pour terminer</span></button></div>`
      }`
    );
  };
  document.addEventListener('maintenu', ev => {
    const b = ev.target.closest('[data-maintenu="terminerGroupe"]');
    if (!b) return;
    const id = b.dataset.id,
      hier = DJ.plus(DJ.auj(), -1);
    D.modifier(M.coll(M.groupe(id)), id, g => {
      g.to = g.from && g.from > hier ? g.from : hier;
      g.fini = 1;
      if (g.extra) g.extra = g.extra.filter(d => d <= hier);
    });
    setTimeout(() => {
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Groupe terminé' });
    }, 600);
  });

  /* ---------- élèves du groupe ---------- */
  DJ.A.retirerEleve = async d => {
    const g = M.groupe(d.id);
    const ok = await DJ.confirmer({
      titre: `Retirer ${M.nom(d.k)} ?`,
      texte: `${DJ.prenom(M.nom(d.k))} ne sera plus dans ${g.name}. Ses séances passées et ses paiements sont gardés.`,
      oui: 'Retirer',
      danger: true
    });
    if (!ok) return;
    D.modifier(M.coll(g), g.id, x => {
      x.mem = (x.mem || []).filter(k => k !== d.k);
      x.ext = (x.ext || []).filter(k => k !== d.k);
    });
  };
  DJ.A.ajouterEleves = d => {
    const g = M.groupe(d.id),
      deja = new Set(M.eleves(g)),
      l = M.mesEleves().filter(e => !deja.has(e.k));
    DJ.panneau(
      'Ajouter des élèves',
      `<form class="dj-feuille" data-form="ajoutEleves" data-id="${esc(g.id)}">${
        l.length
          ? `<div class="filtres dj-eleves-choix" data-coche-nom="eleves">${l.map(e => `<button class="filtre" type="button" aria-pressed="false" data-v="${esc(e.k)}">${esc(e.n)}</button>`).join('')}</div>`
          : `<p class="t-petit t-second">Tous tes élèves sont déjà dans ce groupe.</p>`
      }
      ${DJ.champ('nouveau', 'Ou un nouvel élève (prénom et nom)', '', { max: 60 })}
      <button class="bouton bouton--principal bouton--plein" type="submit">${P('plus')}<span class="bouton__nom">Ajouter</span></button></form>`
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ajoutEleves"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      g = M.groupe(f.dataset.id),
      l = (v.eleves || []).slice();
    if (v.nouveau) {
      const k = DJ.nouvelId('e');
      D.modifier('eleve', k, e => Object.assign(e, { n: v.nouveau, sport: g.sport || 'Padel', parents: [] }));
      l.push(k);
    }
    if (!l.length) return window.Socle.message({ etat: 'erreur', titre: 'Choisis au moins un élève' });
    D.modifier(M.coll(g), g.id, x => {
      l.forEach(k => {
        const c = M.estMembre(k) ? 'mem' : 'ext';
        x[c] = (x[c] || []).filter(y => y !== k).concat(k);
      });
    });
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: l.length > 1 ? `${l.length} élèves ajoutés` : 'Élève ajouté' });
  });
  DJ.A.creerDiscussion = d => {
    const g = M.groupe(d.id);
    D.modifier('chan', g.id, c =>
      Object.assign(c, { g: 'train', sport: g.sport, name: g.name, desc: g.sub || '', kid: 0, at: Date.now() })
    );
  };

  /* ---------- gestes ---------- */
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.dj-eleves-choix .filtre');
    if (b)
      setTimeout(
        () => (b.innerHTML = (b.getAttribute('aria-pressed') === 'true' ? P('cocher') : '') + esc(b.textContent))
      );
  });
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'groupesQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const c = document.querySelector('[data-saisie="groupesQ"]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
  DJ.A.groupesFiltre = d => {
    S.filtre = d.id;
    S.choisi = '';
    DJ.redessiner();
  };
  DJ.A.groupeOnglet = d => {
    S.onglet = d.id;
    DJ.redessiner();
  };
})();
