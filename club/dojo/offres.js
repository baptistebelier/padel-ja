/* Nouvelle /Dojo — dojo/offres.js : ce que l'enseignant propose et quand il travaille.
   Formules, packs et abonnements ; disponibilités, vacances et créneaux bloqués ; page publique ouverte ou fermée.
   Tout vit dans un seul réglage du compte (GET et POST /api/coach/formules) : avant d'écrire, on relit la version du
   serveur, on n'y change que ce qui est demandé, et le serveur nettoie et vérifie la limite de l'offre. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const O = () => D.offres || {};
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });

  /* change(o) modifie la copie ; renvoie vrai si c'est enregistré */
  let file = Promise.resolve();
  D.modifierOffres = change => {
    const tour = file.then(async () => {
      try {
        const base = D.mode === 'live' ? (await D.api('/api/coach/formules')).formules : O();
        const o = DJ.copie(base || {});
        change(o);
        D.offres = D.mode === 'live' ? (await D.api('/api/coach/formules', { formules: o })).formules : o;
        DJ.redessiner();
        return true;
      } catch (e) {
        dire('erreur', 'Pas enregistré', e.status ? e.message : 'Vérifie ta connexion, puis réessaie.');
        return false;
      }
    });
    file = tour.catch(() => {});
    return tour;
  };
  const enregistrer = async (change, titre, detail) => {
    if (!(await D.modifierOffres(change))) return false;
    DJ.fermerPanneau();
    dire('reussi', titre, detail);
    return true;
  };
  const poser = (l, x) => {
    const i = l.findIndex(y => y.id === x.id);
    if (i < 0) l.push(x);
    else l[i] = Object.assign({}, l[i], x);
  };
  const nombre = v => parseFloat(String(v || '').replace(',', '.'));
  const bouton = (nom, picto = 'cocher') =>
    `<button class="bouton bouton--principal bouton--plein" type="submit">${P(picto)}<span class="bouton__nom">${nom}</span></button>`;
  const supprimer = (sorte, id) =>
    `<button class="bouton bouton--discret bouton--plein" type="button" data-a="supprimerOffre" data-sorte="${sorte}" data-id="${esc(id)}">${P('corbeille')}<span class="bouton__nom">Supprimer</span></button>`;

  /* ---------- formules, packs, abonnements ---------- */
  const PERIODES = { mois: 'mois', trimestre: 'trimestre', '6 mois': '6 mois', an: 'an' };
  const nomPack = p => p.nom || `Pack ${p.seances} séances`;
  DJ.ongletFormules = () => {
    const o = O(),
      ligne = (sorte, x, nom, detail, prix) =>
        `<button class="ligne" type="button" data-a="offre" data-sorte="${sorte}" data-id="${esc(x.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${esc([detail, x.masque ? 'Masquée sur la page publique' : ''].filter(Boolean).join(' · '))}</span></span><b class="dj-montant">${esc(prix)}</b>${P('droite', 'ligne__chevron')}</button>`;
    const bloc = (sorte, titre, l, vide, ajout) =>
      `<div class="dj-offres__tete"><h3 class="dj-sous-titre">${titre}</h3>${ajout ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="offre" data-sorte="${sorte}">${P('plus')}<span class="bouton__nom">Ajouter</span></button>` : ''}</div>${l.length ? `<div class="liste">${l.join('')}</div>` : `<p class="t-petit t-second">${vide}</p>`}`;
    const f = o.formules || [],
      nomF = id => (f.find(x => x.id === id) || {}).nom || '';
    return (
      bloc(
        'formules',
        'Formules',
        f.map(x =>
          ligne(
            'formules',
            x,
            x.nom,
            [x.sport, DJ.pluriel(x.joueurs || 1, 'joueur'), DJ.duree(x.duree || 60)].join(' · '),
            `${DJ.euros(x.prix)}${x.par === 'personne' ? ' / pers.' : ''}`
          )
        ),
        'Une formule : un nombre de joueurs, une durée, un prix.',
        true
      ) +
      bloc(
        'packs',
        'Packs',
        (o.packs || []).map(x =>
          ligne(
            'packs',
            x,
            nomPack(x),
            [
              nomF(x.formule),
              DJ.pluriel(x.seances || 0, 'séance'),
              x.stage ? 'stage' : '',
              x.validite ? `valable ${x.validite} mois` : ''
            ]
              .filter(Boolean)
              .join(' · '),
            DJ.euros(x.prix)
          )
        ),
        f.length ? 'Plusieurs séances d’une même formule, à un prix d’ensemble.' : 'Crée d’abord une formule.',
        f.length
      ) +
      bloc(
        'abos',
        'Abonnements',
        (o.abos || []).map(x =>
          ligne(
            'abos',
            x,
            x.nom,
            [nomF(x.formule), x.parMois ? `${x.parMois} séances par mois` : ''].filter(Boolean).join(' · '),
            `${DJ.euros(x.prix)} / ${PERIODES[x.periode] || 'mois'}`
          )
        ),
        'Un prix par période, avec un nombre de séances par mois.',
        true
      )
    );
  };
  DJ.A.offre = d => {
    const sorte = d.sorte,
      x = (O()[sorte] || []).find(y => y.id === d.id) || {},
      neuf = !x.id,
      formules = (O().formules || []).map(f => [f.id, f.nom]);
    const visible = DJ.inter('visible', 'Proposée sur ma page de réservation', !x.masque, 'oeil');
    const prix = DJ.champ('prix', 'Prix (€)', x.prix == null ? '' : String(x.prix).replace('.', ','), {
      requis: true,
      mode: 'decimal'
    });
    const corps = {
      formules: () =>
        DJ.champ('nom', 'Nom', x.nom || '', { requis: true, max: 60 }) +
        `<div class="dj-champs-2">${DJ.choix(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          x.sport || 'Padel'
        )}${DJ.choix(
          'joueurs',
          'Joueurs',
          Array.from({ length: 12 }, (_, i) => [String(i + 1), DJ.pluriel(i + 1, 'joueur')]),
          String(x.joueurs || 1)
        )}</div><div class="dj-champs-2">${DJ.choix(
          'duree',
          'Durée',
          [...new Set([30, 45, 60, 75, 90, 120, 180, x.duree || 60])]
            .sort((a, b) => a - b)
            .map(m => [String(m), DJ.duree(m)]),
          String(x.duree || 60)
        )}${prix}</div>` +
        DJ.segments(
          'par',
          'Le prix est',
          [
            ['seance', 'Pour la séance'],
            ['personne', 'Par personne']
          ],
          x.par || 'seance'
        ),
      packs: () =>
        DJ.champ('nom', 'Nom', x.nom || '', { max: 60, aide: 'Vide : « Pack 10 séances ».' }) +
        DJ.choix('formule', 'Formule', formules, x.formule || (formules[0] || [])[0]) +
        `<div class="dj-champs-2">${DJ.champ('seances', 'Nombre de séances', x.seances || 10, { requis: true, mode: 'numeric' })}${prix}</div>` +
        DJ.champ('validite', 'Valable combien de mois', x.validite || '', {
          mode: 'numeric',
          aide: 'Vide : sans limite.'
        }) +
        DJ.inter('stage', 'Stage : 3 à 5 séances en 7 jours', !!x.stage, 'agenda'),
      abos: () =>
        DJ.champ('nom', 'Nom', x.nom || '', { requis: true, max: 60 }) +
        DJ.choix('formule', 'Formule', [['', 'Toutes']].concat(formules), x.formule || '') +
        `<div class="dj-champs-2">${prix}${DJ.choix(
          'periode',
          'Payé chaque',
          Object.entries(PERIODES),
          x.periode || 'mois'
        )}</div><div class="dj-champs-2">${DJ.champ('parMois', 'Séances par mois', x.parMois == null ? 4 : x.parMois, { mode: 'numeric' })}${DJ.champ('duree', 'Engagement (périodes)', x.duree || 1, { mode: 'numeric' })}</div>`
    }[sorte]();
    const titres = {
      formules: ['Nouvelle formule', 'Formule'],
      packs: ['Nouveau pack', 'Pack'],
      abos: ['Nouvel abonnement', 'Abonnement']
    };
    DJ.panneau(
      titres[sorte][neuf ? 0 : 1],
      `<form class="dj-feuille" data-offre="${sorte}" data-id="${esc(x.id || '')}">${corps}<div class="reglages__groupe">${visible}</div>${bouton('Enregistrer')}${neuf ? '' : supprimer(sorte, x.id)}</form>`
    );
  };
  DJ.A.supprimerOffre = async d => {
    const lies = d.sorte === 'formules' ? (O().packs || []).filter(p => p.formule === d.id).length : 0;
    const ok = await DJ.confirmer({
      titre: 'Supprimer ?',
      texte: lies
        ? `${DJ.pluriel(lies, 'pack')} de cette formule ${lies > 1 ? 'seront supprimés' : 'sera supprimé'} aussi. Les achats déjà faits restent.`
        : 'Les achats déjà faits par tes élèves restent.',
      oui: 'Supprimer',
      danger: true
    });
    if (!ok) return;
    enregistrer(o => {
      o[d.sorte] = (o[d.sorte] || []).filter(x => x.id !== d.id);
      if (d.sorte === 'formules') o.packs = (o.packs || []).filter(p => p.formule !== d.id);
    }, 'Supprimé');
  };

  /* ---------- disponibilités, vacances, créneaux bloqués ---------- */
  const SEM = [1, 2, 3, 4, 5, 6, 0];
  const hm = s => DJ.heure(R.hhmmMin(s));
  const periode = c => `Du ${DJ.jourCourt(c.du).toLowerCase()} au ${DJ.jourCourt(c.au).toLowerCase()}`;
  const retirer = (sorte, i, nom) =>
    `<button class="bouton-picto" type="button" data-a="retirerHoraire" data-sorte="${sorte}" data-id="${i}" aria-label="Retirer ${esc(nom)}">${P('fermer')}</button>`;
  DJ.sectionHoraires = () => {
    const o = O(),
      dispos = (o.dispos || []).map((x, i) => Object.assign({ i }, x)),
      conges = (o.conges || []).map((x, i) => Object.assign({ i }, x)),
      creneaux = (o.creneaux || []).filter(c => (c.rep ? !c.jusqua || c.jusqua >= DJ.auj() : c.d >= DJ.auj()));
    const tete = (t, a) =>
      `<div class="dj-offres__tete"><h3 class="dj-sous-titre">${t}</h3><button class="bouton bouton--surface bouton--petit" type="button" data-a="${a}">${P('plus')}<span class="bouton__nom">Ajouter</span></button></div>`;
    return `<h2 class="dj-section">Disponibilités</h2><div class="carte">
      ${tete('Mes heures de cours', 'nouvelleDispo')}
      ${
        dispos.length
          ? `<div class="liste">${SEM.flatMap(j =>
              dispos.filter(x => x.jour === j).sort((a, b) => a.du.localeCompare(b.du))
            )
              .map(
                x =>
                  `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${DJ.maj(DJ.JOURS[x.jour])}</span><span class="ligne__detail">${esc([`${hm(x.du)} – ${hm(x.au)}`, x.lieu].filter(Boolean).join(' · '))}</span></span>${retirer('dispos', x.i, DJ.JOURS[x.jour])}</div>`
              )
              .join('')}</div>`
          : '<p class="t-petit t-second">Sans heures de cours, personne ne peut réserver sur ta page.</p>'
      }
      ${tete('Mes vacances', 'nouveauConge')}
      ${
        conges.length
          ? `<div class="liste">${conges
              .slice()
              .sort((a, b) => a.du.localeCompare(b.du))
              .map(
                x =>
                  `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom || 'Vacances')}</span><span class="ligne__detail">${esc(periode(x))}</span></span>${retirer('conges', x.i, x.nom || 'ces vacances')}</div>`
              )
              .join('')}</div>`
          : '<p class="t-petit t-second">Aucune réservation n’est possible pendant tes vacances.</p>'
      }
      ${tete('Créneaux bloqués', 'nouveauCreneau')}
      ${
        creneaux.length
          ? `<div class="liste">${creneaux
              .map(
                c =>
                  `<button class="ligne" type="button" data-a="creneau" data-id="${esc(c.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.nomCreneau(c))}</span><span class="ligne__detail">${esc(`${c.rep ? 'Chaque ' + DJ.JOURS[DJ.date(c.d).getDay()] : DJ.jourLong(c.d)} · ${hm(c.du)} – ${hm(c.au)}`)}</span></span>${P('droite', 'ligne__chevron')}</button>`
              )
              .join('')}</div>`
          : '<p class="t-petit t-second">Une réunion, de l’administratif : ces heures ne sont plus réservables.</p>'
      }</div>`;
  };
  DJ.nomCreneau = c => c.titre || ((O().typesCreneau || []).find(t => t.id === c.type) || {}).nom || 'Créneau bloqué';
  /* créneaux bloqués d'un jour, en minutes ; vacances comprises (toute la journée) */
  DJ.creneauxDu = iso => R.creneauxDu(O().creneaux, iso);
  DJ.congeDu = iso => (O().conges || []).find(c => iso >= c.du && iso <= c.au) || null;

  const deuxHeures = (du, au) =>
    `<div class="dj-champs-2">${DJ.champ('du', 'De', du, { type: 'time', requis: true })}${DJ.champ('au', 'À', au, { type: 'time', requis: true })}</div>`;
  DJ.A.nouvelleDispo = () =>
    DJ.panneau(
      'Heures de cours',
      `<form class="dj-feuille" data-offre="dispo"><p class="t-petit-fort">Jours</p><div class="filtres" data-coche-nom="jours">${SEM.map(j => `<button class="filtre" type="button" aria-pressed="false" data-v="${j}">${DJ.maj(DJ.JOURS[j])}</button>`).join('')}</div>${deuxHeures('09:00', '12:00')}${DJ.choix('lieu', 'Lieu', [['', 'Non précisé']].concat(DJ.M.lieux().map(l => [l, l])), '')}${bouton('Ajouter', 'plus')}</form>`
    );
  DJ.A.nouveauConge = () =>
    DJ.panneau(
      'Vacances',
      `<form class="dj-feuille" data-offre="conge">${DJ.champ('nom', 'Nom', '', { max: 60, aide: 'Par exemple : vacances de Noël.' })}<div class="dj-champs-2">${DJ.champ('du', 'Du', DJ.auj(), { type: 'date', requis: true })}${DJ.champ('au', 'Au (inclus)', DJ.plus(DJ.auj(), 7), { type: 'date', requis: true })}</div>${bouton('Ajouter', 'plus')}</form>`
    );
  const feuilleCreneau = (c, jour) =>
    DJ.panneau(
      c.id ? 'Créneau bloqué' : 'Bloquer un créneau',
      `<form class="dj-feuille" data-offre="creneau" data-id="${esc(c.id || '')}">${DJ.champ('titre', 'Nom', c.id ? DJ.nomCreneau(c) : '', { requis: true, max: 60, aide: 'Toi seul le vois.' })}${DJ.champ('d', 'Date', c.d || jour || DJ.auj(), { type: 'date', requis: true })}${deuxHeures(c.du || '12:00', c.au || '13:00')}<div class="reglages__groupe">${DJ.inter('rep', 'Chaque semaine', c.rep === 'semaine', 'recharger')}</div>${DJ.champ('jusqua', 'Jusqu’au (si chaque semaine)', c.jusqua || '', { type: 'date' })}${DJ.champ('note', 'Note', c.note || '', { long: true, lignes: 2 })}${bouton('Enregistrer')}${c.id && c.rep && jour ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="sauterCreneau" data-id="${esc(c.id)}" data-jour="${jour}">${P('interdit')}<span class="bouton__nom">Retirer seulement ce jour</span></button>` : ''}${c.id ? supprimer('creneaux', c.id) : ''}</form>`
    );
  DJ.A.nouveauCreneau = d => feuilleCreneau({}, d.jour);
  DJ.A.creneau = d => {
    const c = (O().creneaux || []).find(x => x.id === d.id);
    if (c) feuilleCreneau(c, d.jour);
  };
  DJ.A.sauterCreneau = d =>
    enregistrer(o => {
      const c = (o.creneaux || []).find(x => x.id === d.id);
      if (c) c.sauf = (c.sauf || []).concat(d.jour);
    }, 'Créneau retiré ce jour-là');
  DJ.A.retirerHoraire = d => {
    const x = (O()[d.sorte] || [])[+d.id];
    if (!x) return;
    const cle = JSON.stringify(x);
    enregistrer(o => {
      const i = (o[d.sorte] || []).findIndex(y => JSON.stringify(y) === cle);
      if (i >= 0) o[d.sorte].splice(i, 1);
    }, 'Retiré');
  };
  /* la page publique réserve dans UN club, choisi ici : pas forcément celui qui est affiché */
  let clubPrefere = ''; // choisi avant d'ouvrir la page
  DJ.pageOuverte = () => D.clubsEnseigne().some(c => c.id === O().page);
  DJ.clubResa = () => {
    const l = D.clubsEnseigne(),
      de = id => l.find(c => c.id === id);
    return de(O().page) || de(clubPrefere) || l.find(c => c.main) || de(D.club) || l[0] || { id: D.club, name: '' };
  };
  DJ.A.clubResa = async d => {
    const c = D.clubsEnseigne().find(x => x.id === d.id);
    if (!c || c.id === DJ.clubResa().id) return;
    clubPrefere = c.id;
    if (!DJ.pageOuverte()) return DJ.redessiner();
    if (await D.modifierOffres(o => (o.page = c.id)))
      dire('reussi', 'Club changé', `Les prochaines réservations vont dans ${c.name}.`);
  };
  document.addEventListener('change', ev => {
    if (ev.target.name !== 'pagePublique') return;
    const oui = ev.target.checked,
      club = DJ.clubResa().id;
    clubPrefere = club; // refermée puis rouverte : le même club
    D.modifierOffres(o => {
      if (oui) o.page = club;
      else delete o.page;
    }).then(ok =>
      ok
        ? dire(
            'reussi',
            oui ? 'Page ouverte' : 'Page fermée',
            oui && !(O().dispos || []).length ? 'Ajoute tes heures de cours pour qu’on puisse réserver.' : ''
          )
        : DJ.redessiner()
    );
  });

  /* ---------- envoi ---------- */
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-offre]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      sorte = f.dataset.offre,
      id = f.dataset.id;
    const refus = t => dire('erreur', t);
    if (['formules', 'packs', 'abos'].includes(sorte)) {
      const prix = nombre(v.prix);
      if (!(prix >= 0)) return refus('Prix à vérifier');
      const x = { id: id || DJ.nouvelId(sorte[0]).slice(0, 24), nom: v.nom, prix, masque: !v.visible };
      if (sorte === 'formules')
        Object.assign(x, { sport: v.sport, joueurs: +v.joueurs, duree: +v.duree, par: v.par || 'seance' });
      if (sorte === 'packs') {
        const n = nombre(v.seances);
        if (!(n >= 2)) return refus('Un pack compte au moins 2 séances');
        if (v.stage && (n < 3 || n > 5)) return refus('Un stage compte 3 à 5 séances');
        Object.assign(x, { formule: v.formule, seances: n, validite: nombre(v.validite) || 0, stage: !!v.stage });
      }
      if (sorte === 'abos')
        Object.assign(x, {
          formule: v.formule,
          periode: v.periode,
          parMois: nombre(v.parMois) || 0,
          duree: nombre(v.duree) || 1
        });
      return enregistrer(o => {
        o[sorte] = o[sorte] || [];
        poser(o[sorte], x);
      }, 'Enregistré');
    }
    if (sorte === 'conge') {
      if (v.du > v.au) return refus('La fin vient avant le début');
      return enregistrer(
        o => (o.conges = (o.conges || []).concat({ nom: v.nom, du: v.du, au: v.au })),
        'Vacances ajoutées'
      );
    }
    if (v.du >= v.au) return refus('L’heure de fin vient avant le début');
    if (sorte === 'dispo') {
      if (!v.jours.length) return refus('Choisis au moins un jour');
      return enregistrer(
        o =>
          (o.dispos = (o.dispos || []).concat(
            v.jours.map(j => Object.assign({ jour: +j, du: v.du, au: v.au }, v.lieu ? { lieu: v.lieu } : {}))
          )),
        'Heures ajoutées'
      );
    }
    const c = { id: id || DJ.nouvelId('c').slice(0, 24), titre: v.titre, d: v.d, du: v.du, au: v.au, note: v.note };
    c.rep = v.rep ? 'semaine' : '';
    c.jusqua = v.rep ? v.jusqua : '';
    enregistrer(o => {
      o.creneaux = o.creneaux || [];
      poser(o.creneaux, c);
    }, 'Créneau bloqué');
  });
})();
