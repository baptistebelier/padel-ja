/* Nouvelle /Dojo — dojo/fiches.js : la fiche d'un élève et celle d'un groupe, trois affichages chacune (Figma 124:2).
   Élève — A : sa formule en grand ; B : son suivi d'abord ; C : séances, paiements et bilans sur un seul fil.
   Groupe — A : tout sur une page ; B : le carnet, une case par séance ; C : qui est venu, qui a payé.
   Le détail complet (toutes les séances, les achats, la progression…) reste dans « Le dossier » (eleves.js, groupes.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    R = window.REGLES,
    esc = DJ.esc;
  const F = (DJ.fiches = {});
  const S = (DJ.S.fiches = { fil: 'tout' });
  /* deux colonnes dès que la fiche a la place, une seule au téléphone */
  const colonnes = (gauche, droite) =>
    `<div class="dj-cote"><div class="dj-cote__grille">${B.page(gauche)}${B.page(droite)}</div></div>`;
  const id = k => `data-id="${esc(k)}"`;
  const seance = x => '#/seance/' + encodeURIComponent(x.id);
  const le = d => `${DJ.date(d).getDate()} ${DJ.moisCourt(DJ.date(d).getMonth())}`;

  /* ---------- les séances, dans les deux fiches ---------- */
  const themeDe = x => (x.s && x.s.theme) || '';
  /* k : celles d'un élève (ce qui manque et ce qui reste à régler) */
  const ligneSeance = (x, k) => {
    const passe = x.d < DJ.auj(),
      p = k && passe ? (x.seule ? (x.s.pres || {})[k] : M.presences(x)[k]) : '',
      r = k ? M.reglement(x, k) : null,
      an = !passe || x.d.slice(0, 4) === DJ.auj().slice(0, 4) ? '' : ', ' + x.d.slice(0, 4),
      manque = [M.manque(x, k), passe && r && !r.ok && (r.t === 'du' || r.t === 'seance') ? r.txt : ''].filter(Boolean);
    return B.ligne({
      ...(x.seule ? {} : { href: seance(x) }),
      classe: x.annulee ? 'dj-ligne-annulee' : '',
      gauche: B.date(x.d),
      titre: themeDe(x) || (k ? x.g.name || 'Séance' : passe ? 'Sans thème' : 'Thème à choisir'),
      detail: [
        B.jourHeure(x) + an,
        x.annulee ? 'annulée' : p === 'A' ? 'absent' : p === 'E' ? 'excusé' : '',
        !passe && M.rang(x)
      ]
        .filter(Boolean)
        .join(', '),
      alerte: manque.join(', ')
    });
  };
  const seancesAVenir = (test, n = 4) => M.seances(DJ.auj(), DJ.plus(DJ.auj(), 60), 'tous').filter(test).slice(0, n);
  const passeesDe = g =>
    M.seances(DJ.plus(DJ.auj(), -120), DJ.plus(DJ.auj(), -1), 'tous')
      .filter(x => x.g.id === g.id)
      .reverse();
  const bloc = (titre, detail, l, rendu) => (l.length ? B.bloc(titre, detail, l.map(rendu).join('')) : '');

  /* ================= l'élève ================= */
  const deLui = k => x => M.eleves(x.g).includes(k) && !x.annulee;
  const versDossier = (k, section, picto, titre, detail) =>
    B.ligne({
      attrs: `data-a="eleveOnglet" data-id="${section}" data-k="${esc(k)}"`,
      gauche: B.vignette(picto),
      titre,
      detail
    });
  function dossier(k) {
    const f = D.get('eleve', k) || {},
      n = M.historique(k).length,
      echanges = D.liste('suivi')
        .filter(s => s.to === k)
        .sort((a, b) => (b.at || 0) - (a.at || 0)),
      notes = Object.values(f.tech || {}).filter(v => +v).length;
    return B.bloc(
      'Le dossier',
      '',
      versDossier(k, 'seances', 'agenda', 'Séances', n ? DJ.pluriel(n, 'passée') : 'Pas encore de séance') +
        versDossier(k, 'paiements', 'argent', 'Paiements', M.situation(k).txt) +
        versDossier(
          k,
          'progression',
          'statistiques',
          'Progression',
          [f.lvl ? `Niveau ${f.lvl}` : '', notes ? DJ.pluriel(notes, 'coup noté', 'coups notés') : '']
            .filter(Boolean)
            .join(', ') || 'Pas encore évalué'
        ) +
        versDossier(
          k,
          'echanges',
          'message',
          'Échanges',
          echanges.length ? (echanges[0].txt || 'Exercice envoyé').slice(0, 60) : 'Pas encore de message'
        ) +
        versDossier(k, 'saison', 'trophee', 'Saison', 'Présence, heures et bilans') +
        versDossier(k, 'fiche', 'joueur', 'Fiche', 'Coordonnées, objectifs et note privée')
    );
  }
  const actions = (k, seancePlus) =>
    `<div class="dj-actions">${[
      ['eleveEcrire', 'message', 'Écrire'],
      ['notePaiement', 'argent', 'Paiement']
    ]
      .concat(seancePlus ? [['nouvelleSeance', 'agenda', 'Séance']] : [])
      .map(
        ([a, picto, nom]) =>
          `<button class="bouton bouton--surface" type="button" data-a="${a}" ${id(k)}>${P(picto)}<span class="bouton__nom">${nom}</span></button>`
      )
      .join('')}</div>`;
  /* la formule en cours : le compte, un tiret par séance, l'argent */
  function formule(k) {
    const f = DJ.formuleDe(k),
      boutons = `<div class="dj-grand__actions">${B.surFonce('message', 'Écrire', `data-a="eleveEcrire" ${id(k)}`)}${B.surFonce('argent', 'Paiement', `data-a="notePaiement" ${id(k)}`)}${f ? B.surFoncePicto('plusdoptions', 'Actions sur cet achat', `data-a="achatMenu" ${id(k)} data-achat="${esc(f.a.id)}"`) : ''}</div>`;
    if (!f) {
      const n = M.historique(k).length;
      return `<section class="dj-fonce dj-grand dj-formule"><p class="dj-grand__sur">Pas de formule en cours</p><p class="dj-grand__compte"><b>${n}</b> ${n > 1 ? 'séances faites' : 'séance faite'}</p>${boutons}${B.principal('plus', 'Nouvel achat', `data-a="nouvelAchat" ${id(k)}`)}</section>`;
    }
    const detail = [
      f.posees.length ? DJ.pluriel(f.posees.length, 'déjà posée', 'déjà posées') : '',
      f.reste ? `${f.reste} à poser` : '',
      f.paiement
    ]
      .filter(Boolean)
      .join(', ');
    return `<section class="dj-fonce dj-grand dj-formule" aria-label="${esc(f.nom)}"><p class="dj-grand__sur">${esc(f.abo ? `${f.nom}, en ${DJ.MOIS[DJ.date(DJ.auj()).getMonth()]}` : f.nom)}</p><p class="dj-grand__compte"><b>${f.faites}${f.n ? `<i>/${f.n}</i>` : ''}</b> ${f.faites > 1 ? 'séances faites' : 'séance faite'}</p>${B.tirets(f.n, f.faites, f.posees.length)}<p class="dj-grand__detail">${esc(DJ.maj(detail))}</p>${boutons}${
      f.reste
        ? B.principal(
            'agenda',
            f.reste > 1 ? `Poser les ${f.reste} séances` : 'Poser la dernière séance',
            `data-a="poserSeances" ${id(k)} data-achat="${esc(f.a.id)}"`
          )
        : ''
    }</section>`;
  }
  const toutVoir = (k, n) =>
    `<button class="bouton bouton--surface bouton--plein" type="button" data-a="eleveOnglet" data-id="seances" data-k="${esc(k)}">${P('horloge')}<span class="bouton__nom">Voir les ${n} séances</span></button>`;

  function eleveA(k) {
    const avenir = seancesAVenir(deLui(k)),
      passees = M.historique(k),
      vide =
        avenir.length || passees.length
          ? ''
          : `<div class="carte">${DJ.etat('agenda', 'Pas encore de séance', 'Pose une séance ou ajoute cet élève à un groupe.', `<button class="bouton" type="button" data-a="nouvelleSeance" ${id(k)}>${P('plus')}<span class="bouton__nom">Nouvelle séance</span></button>`)}</div>`;
    return colonnes(
      formule(k) + bloc('À venir', '', avenir, x => ligneSeance(x, k)) + vide,
      bloc('Passées', String(passees.length), passees.slice(0, 5), x => ligneSeance(x, k)) +
        (passees.length > 5 ? toutVoir(k, passees.length) : '') +
        dossier(k)
    );
  }

  /* le suivi : l'objectif, le prochain cours, ce qu'on travaille */
  function objectif(k) {
    const o = R.objDe(
        D.liste('objectif'),
        k,
        M.groupesDe(k).map(g => g.id)
      ).find(x => {
        const p = R.objProgres(x, k);
        return !p.total || p.ok < p.total;
      }),
      f = D.get('eleve', k) || {},
      p = o && R.objProgres(o, k),
      suite = o && (o.comps || []).find(c => !(o.ok && o.ok[c.id] && o.ok[c.id][k]));
    if (!o && !f.goals)
      return `<section class="dj-fonce dj-grand"><p class="dj-grand__sur">Son objectif</p><p class="dj-grand__nom">Pas encore d’objectif</p><p class="dj-grand__detail">Choisis ce que vous travaillez ensemble, puis valide chaque étape.</p><div class="dj-grand__actions">${B.surFonce('plus', 'Fixer un objectif', `data-a="nouvelObjectif" ${id(k)}`)}</div></section>`;
    return `<section class="dj-fonce dj-grand" aria-label="Son objectif"><p class="dj-grand__sur">Son objectif</p><p class="dj-grand__nom">${esc(o ? o.nom : f.goals)}</p>${p && p.total ? `${window.Tris.barre((100 * p.ok) / p.total)}<p class="dj-grand__detail">${esc(`${p.ok} sur ${p.total} ${p.total > 1 ? 'compétences validées' : 'compétence validée'}${suite ? `. Ensuite : ${suite.nom}` : ''}`)}</p>` : ''}</section>`;
  }
  function eleveB(k) {
    const avenir = seancesAVenir(deLui(k), 1),
      passees = M.historique(k),
      sansBilan = passees.find(x => M.manque(x, k) === 'Bilan à écrire'),
      bilan = passees.find(x => x.s && x.s.recap),
      notes = Object.entries((D.get('eleve', k) || {}).tech || {})
        .filter(([, v]) => +v)
        .sort((a, b) => a[1] - b[1]);
    const technique = notes.length
      ? B.bloc(
          'On travaille',
          'sur 10',
          notes
            .slice(0, 5)
            .map(
              ([nom, v]) =>
                `<button class="ligne" type="button" data-a="noterTechnique" ${id(k)}><span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span>${window.Tris.barre(v * 10)}</span><span class="tri-fin"><b>${esc(String(v))}</b></span></button>`
            )
            .join('')
        )
      : B.bloc(
          'On travaille',
          '',
          B.ligne({
            attrs: `data-a="noterTechnique" ${id(k)}`,
            gauche: B.vignette('balle'),
            titre: 'Noter ses coups',
            detail: 'De 1 à 10, pour voir quoi travailler'
          })
        );
    return colonnes(
      objectif(k) +
        bloc('Prochain cours', '', avenir, x => ligneSeance(x, k)) +
        (sansBilan
          ? B.principalLien('crayon', `Écrire le bilan du ${le(sansBilan.d)}`, seance(sansBilan))
          : avenir[0]
            ? B.principalLien('crayon', 'Préparer la séance', seance(avenir[0]))
            : B.principal('agenda', 'Nouvelle séance', `data-a="nouvelleSeance" ${id(k)}`)) +
        technique,
      (bilan
        ? `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">Dernier bilan</h2><span>${esc(le(bilan.d))}</span></div><p class="dj-citation">${esc(bilan.s.recap)}</p></section>`
        : '') +
        actions(k) +
        dossier(k)
    );
  }

  /* un seul fil : séances, paiements, bilans */
  const FIL = [
    ['tout', 'Tout'],
    ['seances', 'Séances'],
    ['paiements', 'Paiements'],
    ['bilans', 'Bilans']
  ];
  function evenements(k) {
    const l = [],
      jour = /^\d{4}-\d{2}-\d{2}$/;
    seancesAVenir(deLui(k), 4)
      .concat(M.historique(k))
      .forEach(x => {
        const recap = x.d <= DJ.auj() && x.s && x.s.recap;
        l.push({ d: x.d, sorte: 'seances', html: ligneSeance(x, k) });
        if (recap)
          l.push({
            d: x.d,
            sorte: 'bilans',
            html: B.ligne({
              href: seance(x),
              gauche: B.date(x.d),
              titre: 'Bilan de séance',
              detail: recap.slice(0, 120)
            })
          });
      });
    ((D.get('eleve', k) || {}).achats || []).forEach(a => {
      const nom = a.nom || (a.t === 'pack' ? 'Pack' : a.t === 'abo' ? 'Abonnement' : 'Séance à l’unité'),
        ligne = (d, titre, alerte) =>
          l.push({
            d,
            sorte: 'paiements',
            html: B.ligne({
              attrs: `data-a="eleveOnglet" data-id="paiements" data-k="${esc(k)}"`,
              gauche: B.date(d),
              titre,
              detail: nom,
              alerte
            })
          });
      ((a.pay && !a.pay.off && a.pay.ech) || []).forEach(e => {
        if (!(+e.m > 0)) return;
        if (jour.test(e.ok)) ligne(e.ok, `${DJ.euros(+e.m)} reçus`);
        else if (!e.ok && jour.test(e.j)) ligne(e.j, `${DJ.euros(+e.m)} à recevoir`, e.j < DJ.auj() ? 'En retard' : '');
      });
    });
    return l;
  }
  function eleveC(k) {
    const auj = DJ.auj(),
      lundi = DJ.lundi(auj),
      tous = evenements(k),
      l = tous.filter(e => S.fil === 'tout' || e.sorte === S.fil),
      avenir = l.filter(e => e.d > auj).sort((a, b) => a.d.localeCompare(b.d)),
      semaine = l.filter(e => e.d <= auj && e.d >= lundi).sort((a, b) => b.d.localeCompare(a.d)),
      avant = l.filter(e => e.d < lundi).sort((a, b) => b.d.localeCompare(a.d)),
      n = M.historique(k).length;
    const filtres = `<div class="filtres" data-un-seul role="group" aria-label="Filtrer le fil">${FIL.map(([v, nom]) => `<button class="filtre" type="button" aria-pressed="${S.fil === v}" data-a="ficheFil" data-id="${v}">${nom}</button>`).join('')}</div>`;
    const html = e => e.html;
    return colonnes(
      actions(k, true) +
        filtres +
        (l.length
          ? bloc('À venir', '', avenir, html) +
            bloc('Cette semaine', '', semaine, html) +
            bloc('Avant', '', avant.slice(0, 15), html) +
            (avant.length > 15 && (S.fil === 'tout' || S.fil === 'seances') ? toutVoir(k, n) : '')
          : `<div class="carte">${DJ.etat('horloge', 'Rien ici pour l’instant', S.fil === 'bilans' ? 'Les bilans que tu écris après une séance se rangent ici.' : 'Son histoire se remplit au fil des séances.')}</div>`),
      dossier(k)
    );
  }
  DJ.A.ficheFil = d => {
    S.fil = d.id;
    DJ.redessiner();
  };
  F.eleve = k => ({ a: eleveA, b: eleveB, c: eleveC })[DJ.affichage('eleve')](k);

  /* ================= le groupe ================= */
  const etatCycle = g => {
    const c = R.cycleCourant(g, DJ.auj());
    return c
      ? Object.assign(
          { c },
          R.cycleEtat(g, c, d => M.seance(g, d), DJ.auj())
        )
      : null;
  };
  const poser = (g, e) =>
    e && e.sansDate
      ? B.principal(
          'agenda',
          e.sansDate > 1 ? `Poser ${e.sansDate} séances` : 'Poser la séance',
          `data-a="poserGroupe" ${id(g.id)}`
        )
      : '';
  const ajouterSeances = g =>
    `<button class="bouton bouton--surface bouton--plein" type="button" data-a="poserGroupe" ${id(g.id)}>${P('plus')}<span class="bouton__nom">Ajouter des séances</span></button>`;
  const modifier = (g, e) =>
    B.surFonce('crayon', 'Modifier', `data-a="formuleGroupe" ${id(g.id)} data-cycle="${esc(e.c.id)}"`);
  const versDossierG = (g, section, picto, titre, detail) =>
    B.ligne({
      attrs: `data-a="groupeOnglet" data-id="${section}" data-g="${esc(g.id)}"`,
      gauche: B.vignette(picto),
      titre,
      detail
    });
  function dossierG(g) {
    const n = passeesDe(g).length,
      chan = D.get('chan', g.id),
      conv = chan && M.conversations().find(c => c.cid === 'c:' + g.id),
      der = conv && conv.der;
    return B.bloc(
      'Le dossier',
      '',
      versDossierG(g, 'seances', 'agenda', 'Séances', n ? DJ.pluriel(n, 'passée') : 'Rien de passé') +
        versDossierG(g, 'eleves', 'groupe', 'Élèves', 'Ajouter ou retirer un élève') +
        versDossierG(
          g,
          'discussion',
          'message',
          'Discussion',
          der ? der.txt.slice(0, 60) : chan ? 'Pas encore de message' : 'À créer'
        )
    );
  }
  const elevesDe = g =>
    M.eleves(g)
      .map(k => ({ k, n: M.nom(k), sit: M.situation(k) }))
      .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
  const lesEleves = g => {
    const l = elevesDe(g);
    return (
      (l.length
        ? B.bloc(
            'Les élèves',
            g.max ? `${l.length} sur ${g.max}` : String(l.length),
            l
              .map(e =>
                B.ligne({
                  href: '#/eleve/' + encodeURIComponent(e.k),
                  gauche: DJ.avatar(e.n),
                  titre: e.n,
                  detail: e.sit.du ? '' : e.sit.txt,
                  alerte: e.sit.du ? e.sit.faire : ''
                })
              )
              .join('')
          )
        : `<div class="carte">${DJ.etat('joueur', 'Aucun élève', 'Ajoute les élèves qui viennent à ce cours.')}</div>`) +
      `<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterEleves" ${id(g.id)}>${P('plus')}<span class="bouton__nom">Ajouter des élèves</span></button>`
    );
  };
  const pasDeSeance = () =>
    `<div class="carte">${DJ.etat('agenda', 'Pas de séance', 'Ce groupe n’a pas de séance dans les semaines qui viennent.')}</div>`;
  const deCeGroupe = g => x => x.g.id === g.id;

  function groupeA(g) {
    const e = etatCycle(g),
      avenir = seancesAVenir(deCeGroupe(g), 5),
      faites = passeesDe(g);
    const carte = e
      ? `<section class="dj-fonce dj-grand" aria-label="${esc(e.c.nom || 'Formule')}"><p class="dj-grand__sur">${esc(e.c.nom || 'Formule')}</p><p class="dj-grand__compte"><b>${e.faites}<i>/${e.prevues}</i></b> ${e.faites > 1 ? 'séances faites' : 'séance faite'}</p>${B.tirets(e.prevues, e.faites, e.aVenir + e.aVerifier)}<p class="dj-grand__detail">${esc(
          DJ.maj(
            [
              e.aVenir ? `${e.aVenir} à venir` : '',
              e.aVerifier ? `${DJ.pluriel(e.aVerifier, 'appel', 'appels')} à faire` : '',
              e.sansDate ? `${e.sansDate} sans date` : ''
            ]
              .filter(Boolean)
              .join(', ') || 'Toutes les séances sont faites'
          )
        )}</p><div class="dj-grand__actions">${modifier(g, e)}</div>${poser(g, e)}</section>`
      : '';
    return colonnes(
      carte +
        bloc('À venir', '', avenir, x => ligneSeance(x)) +
        (avenir.length || faites.length ? '' : pasDeSeance()) +
        (e ? '' : ajouterSeances(g)) +
        bloc('Faites', '', faites.slice(0, 5), x => ligneSeance(x)),
      lesEleves(g) + dossierG(g)
    );
  }

  /* le carnet : une case par séance de la formule, sinon les séances autour d'aujourd'hui */
  function groupeB(g) {
    const e = etatCycle(g),
      avenir = seancesAVenir(deCeGroupe(g), 6),
      liste = e
        ? e.seances
        : passeesDe(g)
            .slice(0, 6)
            .reverse()
            .concat(avenir)
            .map((x, i) => ({ d: x.d, num: i + 1, etat: x.annulee ? 'cx' : x.d < DJ.auj() ? 'done' : 'next' })),
      mot = { cx: 'Annulée', vide: 'Appel', done: 'Faite', now: 'Ce jour', next: 'Posée' };
    const cases = liste
      .map(
        s =>
          `<a class="dj-carnet__case" data-etat="${s.etat}" href="#/seance/${encodeURIComponent(M.idSeance(g, s.d))}" aria-label="${esc(`${DJ.jourLong(s.d)}, ${{ cx: 'annulée', vide: 'appel à faire', done: 'faite', now: 'aujourd’hui', next: 'posée' }[s.etat]}`)}"><i>${s.num || P('fermer')}</i><b>${DJ.date(s.d).getDate()}</b><span>${DJ.moisCourt(DJ.date(s.d).getMonth())}</span><em>${mot[s.etat]}</em></a>`
      )
      .concat(
        Array.from(
          { length: e ? e.sansDate : 0 },
          (_, i) =>
            `<button class="dj-carnet__case" type="button" data-etat="libre" data-a="poserGroupe" ${id(g.id)} aria-label="Poser une séance"><i>${e.posees + i + 1}</i>${P('plus')}<em>Poser</em></button>`
        )
      )
      .join('');
    const prochaine = avenir.filter(x => !x.annulee).slice(0, 1);
    return colonnes(
      (cases
        ? `<section class="dj-carnet"><div class="dj-carnet__tete"><h2 class="t-carte">${esc(e ? e.c.nom || 'Formule' : 'Les séances')}</h2>${e ? `<span class="tri-fin"><b>${e.faites}/${e.prevues}</b></span><button class="bouton-picto" type="button" data-a="formuleGroupe" ${id(g.id)} data-cycle="${esc(e.c.id)}" aria-label="Modifier la formule">${P('crayon')}</button>` : ''}</div><div class="dj-carnet__cases">${cases}</div></section>`
        : pasDeSeance()) +
        poser(g, e) +
        (e ? '' : ajouterSeances(g)) +
        bloc('La prochaine', prochaine[0] ? DJ.maj(B.quand(prochaine[0].d)) : '', prochaine, x => ligneSeance(x)),
      lesEleves(g) + dossierG(g)
    );
  }

  /* élève par élève : ses présences aux dernières séances, et ce qu'il doit */
  function groupeC(g) {
    const e = etatCycle(g),
      faites = passeesDe(g)
        .filter(x => !x.annulee && M.appelFait(x) && (!e || !e.seances.length || e.seances.some(s => s.d === x.d)))
        .slice(0, 8)
        .reverse(),
      avenir = seancesAVenir(deCeGroupe(g), 3),
      nom = { P: 'présent', A: 'absent', E: 'excusé' },
      l = elevesDe(g);
    const ligne = el => {
      const pr = faites.map(x => M.presences(x)[el.k] || ''),
        venu = pr.filter(p => p === 'P').length;
      return `<div class="ligne dj-present">${DJ.avatar(el.n)}<span class="ligne__textes"><a class="dj-lien-plat ligne__titre" href="#/eleve/${encodeURIComponent(el.k)}">${esc(el.n)}</a>${
        faites.length
          ? `<span class="dj-points-appel" role="img" aria-label="${esc(faites.map((x, i) => `${le(x.d)} ${nom[pr[i]] || 'pas pointé'}`).join(', '))}">${pr.map(p => `<i data-p="${p}">${p === 'P' ? P('cocher') : p || '–'}</i>`).join('')}</span>`
          : ''
      }${el.sit.du ? `<span class="ligne__detail" data-alerte>${esc(el.sit.faire)}</span>` : ''}</span>${faites.length ? `<span class="tri-fin"><b>${venu}/${faites.length}</b></span>` : ''}<button class="bouton-picto" type="button" data-a="eleveEcrire" ${id(el.k)} aria-label="Écrire à ${esc(el.n)}">${P('message')}</button></div>`;
    };
    const du = l.reduce((s, el) => s + (el.sit.du || 0), 0);
    return colonnes(
      (l.length
        ? B.bloc(
            'Qui est venu',
            faites.length > 1
              ? `Les ${faites.length} dernières`
              : faites.length
                ? 'La dernière séance'
                : 'Pas encore d’appel',
            l.map(ligne).join('')
          )
        : lesEleves(g)) +
        (D.get('chan', g.id)
          ? B.principalLien('message', 'Écrire au groupe', '#/conversation/' + encodeURIComponent('c:' + g.id))
          : B.principal('message', 'Créer la discussion', `data-a="creerDiscussion" ${id(g.id)}`)),
      B.tuiles(
        B.tuile('À encaisser', DJ.euros(du), du ? 'Tous les achats de ces élèves' : 'Tout est réglé', { fonce: true }) +
          (e
            ? B.tuile('Séances faites', `${e.faites}/${e.prevues}`, e.c.nom || 'Formule')
            : B.tuile('Élèves', String(l.length), g.max ? `sur ${g.max} places` : 'inscrits'))
      ) +
        bloc('À venir', '', avenir, x => ligneSeance(x)) +
        (e && !e.sansDate
          ? ''
          : `<button class="bouton bouton--surface bouton--plein" type="button" data-a="poserGroupe" ${id(g.id)}>${P('plus')}<span class="bouton__nom">${e ? (e.sansDate > 1 ? `Poser ${e.sansDate} séances` : 'Poser la séance') : 'Ajouter des séances'}</span></button>`) +
        dossierG(g)
    );
  }
  F.groupe = g => ({ a: groupeA, b: groupeB, c: groupeC })[DJ.affichage('groupe')](g);
})();
