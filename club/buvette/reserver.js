/* Nouvelle /Buvette — buvette/reserver.js : réserver un cours particulier, proposer une séance à plusieurs, annuler.
   Les créneaux et les règles sont ceux du serveur (/api/reservation) ; ici on choisit et on confirme. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    esc = BV.esc,
    C = window.Cours,
    // ce qui est affiché : enseignant, offre (y : f séance, p pack, a abonnement, d formule en cours ; f : son id), jour, créneau,
    // dates posées d'un coup, réponses déjà lues
    E = { k: '', y: '', f: '', pris: [], d: '', t: null, pour: '', lus: {}, mes: null, page: 0 };
  BV.FORMULES_DEMO = [
    { id: 'i', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 60, prix: 40, par: 'seance' },
    { id: 'd', nom: 'Cours à deux', sport: 'Padel', joueurs: 2, duree: 90, prix: 30, par: 'personne' }
  ];
  const offresDemo = () => ({
    formules: BV.FORMULES_DEMO.concat(
      { id: 'i2', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 90, prix: 55, par: 'seance' },
      { id: 'g3', nom: 'Collectif à 3', sport: 'Padel', joueurs: 3, duree: 60, prix: 20, par: 'personne' },
      { id: 'g4', nom: 'Collectif à 4', sport: 'Padel', joueurs: 4, duree: 60, prix: 16, par: 'personne' }
    ),
    packs: [
      { id: 'p5', nom: 'Pack 5 séances', formule: 'i', seances: 5, prix: 185, duree: 60, validite: 3 },
      { id: 'p10', nom: 'Pack 10 séances', formule: 'i', seances: 10, prix: 350, duree: 60, validite: 6 }
    ],
    abos: [
      {
        id: 'a6',
        nom: 'Saison · 6 mois',
        formule: 'd',
        periode: 'mois',
        engagement: 6,
        prix: 90,
        parMois: 4,
        duree: 90
      },
      {
        id: 'a12',
        nom: 'Saison · 12 mois',
        formule: 'd',
        periode: 'mois',
        engagement: 12,
        prix: 80,
        parMois: 4,
        duree: 90
      }
    ]
  });
  const demo = () => ({
    ouvert: true,
    offres: offresDemo(),
    droits: [
      {
        k: 'h:demo',
        src: 'achat',
        t: 'pack',
        nom: 'Pack 10 séances',
        formule: 'i',
        total: 10,
        faites: 3,
        aVenir: [],
        reste: 7,
        pour: D.moi
      }
    ],
    formules: BV.FORMULES_DEMO.filter(f => f.joueurs === 1),
    demandes: BV.FORMULES_DEMO.filter(f => f.joueurs > 1),
    jours: Array.from({ length: 28 }, (x, i) => ({
      d: BV.plus(BV.auj(), i + 1),
      libres:
        (i % 7) % 3 === 1
          ? []
          : [
              { du: 540 + ((i % 7) % 2) * 60, au: 720 },
              { du: 1020, au: 1200 }
            ],
      pris: (i % 7) % 3 === 1 ? [{ du: 600, au: 660 }] : []
    })),
    attente: []
  });
  const lire = k => {
    if (E.lus[k]) return E.lus[k];
    if (D.mode !== 'live') return (E.lus[k] = demo());
    E.lus[k] = { attente: true };
    const club = D.club;
    D.api(`/api/reservation/creneaux?c=${encodeURIComponent(club)}&k=${encodeURIComponent(k)}&n=28`).then(
      r => {
        if (club === D.club) E.lus[k] = r;
        BV.redessiner();
      },
      e => {
        E.lus[k] = { erreur: e.message };
        BV.redessiner();
      }
    );
    return E.lus[k];
  };
  const lireMes = () => {
    if (E.mes && E.mes.club === D.club) return E.mes.l;
    E.mes = { club: D.club, l: [] };
    if (D.mode === 'live')
      D.api('/api/reservation/mes?c=' + encodeURIComponent(D.club)).then(
        r => {
          E.mes.l = r.cours || [];
          if (E.mes.l.length) BV.redessiner();
        },
        () => {}
      );
    return [];
  };
  const oublier = () => {
    E.lus = {};
    E.mes = null;
    E.t = null;
    E.pris = [];
  };
  const profs = () => M.enseignants().filter(m => m.id !== D.moi);
  const toutes = o =>
    o.offres ? o.offres.formules : (o.formules || []).map(f => ({ ...f, joueurs: 1 })).concat(o.demandes || []);
  /* tout ce qui se choisit : mes formules en cours, puis les offres de l'enseignant */
  const choix = o => {
    const v = o.offres || {},
      f = toutes(o),
      duree = id => (f.concat(o.tarifs || []).find(x => x.id === id) || {}).duree || 60;
    return [
      ...(o.droits || [])
        .filter(d => d.reste > 0)
        .map(d => ({ ...d, y: 'd', id: d.pour + '|' + d.k, duree: duree(d.formule), max: d.reste })),
      ...f.map(x => ({ ...x, y: 'f', max: 1 })),
      ...(v.packs || []).map(x => ({ ...x, y: 'p', max: x.seances })),
      ...(v.abos || []).map(x => ({ ...x, y: 'a', max: Math.max(1, +x.parMois || 4) }))
    ];
  };
  const lundi = d => BV.plus(d, -((BV.date(d).getDay() + 6) % 7));
  const parSemaine = x => x.y === 'a' || x.t === 'abo';
  /* une formule en cours : ses dates s'arrêtent à sa fin, un abonnement compte une séance par semaine */
  const permis = (x, d) =>
    x.y !== 'd' ||
    ((!x.fin || d <= x.fin) &&
      (x.t !== 'abo' || (d >= x.semaines.du && d <= x.semaines.au && !(x.semaines.prises || []).includes(lundi(d)))));
  const attr = (y, id) => `data-a="resa" data-n="f" data-y="${y}" data-v="${esc(id)}"`;
  /* ce qu'on choisit : la formule en cours d'abord, puis les mêmes cartes que sur la page publique de l'enseignant */
  const quoi = (o, l, x) => {
    const sorte = x.y === 'd' ? 'f' : x.y,
      v = o.offres || {},
      f = toutes(o),
      neuve = E.dessinee !== x.y + (x.joueurs || '');
    E.dessinee = x.y + (x.joueurs || '');
    const siennes = l.filter(y => y.y === 'd'),
      sortes = ['f', 'p', 'a'].filter(y => l.some(z => z.y === y)),
      prof = BV.prenom(M.nom(E.k));
    return `${siennes
      .map(
        d =>
          `<button class="co-carte co-pack" type="button" aria-pressed="${d === x}" aria-checked="${d === x}" role="radio" ${attr('d', d.id)}><span class="co-tete"><span class="co-textes"><span class="co-nom">${esc(d.nom)}</span><span class="co-detail">${esc(`${d.pour === D.moi ? '' : BV.prenom(M.nom(d.pour)) + ', '}avec ${prof}`)}</span></span><span class="co-prix">${d.reste}<small>${d.t === 'abo' ? (d.reste > 1 ? 'semaines' : 'semaine') : d.reste > 1 ? 'restantes' : 'restante'}</small></span></span>${d.total ? C.ronds(d.total, d.total - d.reste, d === x ? E.pris.length : 0) : ''}<span class="co-pied"><span>${d.src === 'achat' ? 'Le prochain cours est déjà payé' : `À régler avec ${esc(prof)}`}</span></span></button>`
      )
      .join(
        ''
      )}${siennes.length && sortes.length ? '<h2 class="bv-ou">Ou autre chose</h2>' : ''}${C.onglets(sortes, sorte, y => attr(y, l.find(z => z.y === y).id))}${
      sorte === 'f'
        ? C.formules(f, x.y === 'f' ? x.id : '', attr, neuve)
        : sorte === 'p'
          ? C.packs(v.packs, o.tarifs || f, x.id, attr)
          : C.abos(v.abos, x.id, attr)
    }`;
  };
  const creneaux = (j, duree) => {
    const l = [];
    ((j || {}).libres || []).forEach(p => {
      for (let m = p.du; m + duree <= p.au; m += 30) if (!l.includes(m)) l.push(m);
    });
    return l.sort((a, b) => a - b);
  };

  BV.ECRANS.reserver = {
    parent: 'cours',
    menu: 'cours',
    titre: () => ['Réserver un cours', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('reserver'),
    corps: id => {
      const l = profs();
      if (id && id !== E.vu) {
        // depuis la page publique : enseignant~sorte:offre~jour@heure…, le choix est déjà fait
        const [k, offre = '', ...dates] = id.split('~'),
          i = offre.indexOf(':'),
          pris = dates.map(x => x.split('@')).map(([d, t]) => ({ d, t: +t }));
        E.vu = id;
        E.k = k;
        E.y = i > 0 ? offre.slice(0, i) : '';
        E.f = i > 0 ? offre.slice(i + 1) : '';
        E.pris = pris;
        E.d = pris.length ? pris[0].d : '';
        E.t = pris.length ? pris[0].t : null;
      }
      if (!l.length)
        return BV.etat('cours', 'Pas encore de réservation', 'Aucun enseignant du club n’a ouvert ses créneaux.');
      if (!l.some(m => m.id === E.k))
        E.k =
          ((D.mode === 'demo' && D.profs) || []).find(k => l.some(m => m.id === k)) ||
          (M.prochaines()[0] || {}).coach ||
          l[0].id;
      const o = lire(E.k),
        mes = lireMes(),
        choixProf = BV.VUES.reserver.profs({ k: E.k, profs: l.map(m => m.id) }),
        deja = mes.length
          ? BV.B.bloc(
              'Déjà réservé',
              mes.map(c =>
                BV.ligne({
                  avant: BV.pastilleJour(c.d),
                  titre: `${BV.quand(c.d)} à ${c.h}`,
                  detail: `${M.nom(c.coach)}${c.pour && c.pour !== D.moi ? ' · ' + BV.prenom(M.nom(c.pour)) : ''}`,
                  fin: c.annulable
                    ? BV.bouton('Annuler', 'annulerCours', {
                        id: c.id,
                        attr: ` data-quand="${esc(BV.quand(c.d) + ' à ' + c.h)}"`
                      })
                    : ''
                })
              )
            )
          : '';
      if (o.attente === true) return choixProf + window.Socle.squelette('choix');
      if (o.erreur)
        return (
          choixProf +
          BV.etat(
            'horsligne',
            'Les créneaux ne s’affichent pas',
            o.erreur,
            BV.bouton('Réessayer', 'resaRelire'),
            'erreur'
          )
        );
      const f = choix(o),
        fo = f.find(x => (x.id === E.f || (x.y === 'd' && x.k === E.f)) && (!E.y || x.y === E.y)) || f[0];
      if (!o.ouvert || !fo)
        return (
          choixProf +
          deja +
          BV.etat(
            'agenda',
            `${BV.prenom(M.nom(E.k))} n’a pas ouvert la réservation`,
            'Choisis un autre enseignant ou écris-lui.',
            `<a class="bouton bouton--surface" href="#/messages">Mes messages</a>`
          )
        );
      const jours = (o.jours || []).map(x => ({ ...x, l: permis(fo, x.d) ? creneaux(x, +fo.duree) : [] })),
        j = jours.find(x => x.d === E.d) || jours.find(x => x.l.length) || jours[0],
        file = Array.isArray(o.attente) ? o.attente : [];
      const multi = fo.y !== 'f';
      E.fo = fo;
      E.jours = jours;
      E.pris = multi ? E.pris.filter(p => (jours.find(x => x.d === p.d) || { l: [] }).l.includes(p.t)) : [];
      E.jour = j && j.d;
      if (!j || !j.l.includes(E.t)) E.t = null;
      return BV.vue('reserver', {
        k: E.k,
        profs: l.map(m => m.id),
        f: fo,
        quoi: quoi(o, f, fo),
        multi,
        choisies: E.pris,
        prix:
          fo.y === 'd'
            ? fo.src === 'achat'
              ? 'déjà payé'
              : 'à régler avec ' + BV.prenom(M.nom(E.k))
            : fo.y === 'a'
              ? `${C.euros(fo.prix)} ${C.parPeriode(fo)}`
              : fo.y === 'p'
                ? C.euros(fo.prix)
                : C.prix(fo),
        jours,
        d: E.jour,
        t: E.t,
        choisi: !!E.d,
        page: E.page,
        pris: ((j || {}).pris || []).map(p => ({ ...p, attend: file.some(a => a.d === j.d && a.du === p.du) })),
        deja
      });
    }
  };
  /* un créneau touché dans la liste ou le tableau : le jour et l'heure d'un coup */
  BV.A.resaCreneau = d => {
    E.d = E.jour = d.d;
    if (E.fo && E.fo.y !== 'f') {
      const t = +d.t,
        i = E.pris.findIndex(p => p.d === d.d && p.t === t);
      if (i >= 0) E.pris.splice(i, 1);
      else {
        if (parSemaine(E.fo)) E.pris = E.pris.filter(p => lundi(p.d) !== lundi(d.d)); // une séance par semaine
        if (E.pris.length < E.fo.max) E.pris.push({ d: d.d, t });
        else BV.dire('Toutes les dates sont choisies', 'Retire-en une pour en choisir une autre.', 'info');
      }
      E.pris.sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);
      return BV.redessiner();
    }
    E.t = +d.t;
    BV.redessiner();
    if (d.suite) BV.A.resaSuite();
  };
  /* les prochaines heures libres d'un enseignant (première formule, ou celle demandée), pour sa fiche */
  BV.placesLibres = (k, id) => {
    const o = k === D.moi ? {} : lire(k),
      formules = o.ouvert ? toutes(o) : [],
      f = formules.find(x => x.id === id) || formules[0];
    return {
      attente: o.attente === true,
      formules,
      f,
      jours: f
        ? (o.jours || []).map(j => ({
            d: j.d,
            l: creneaux(j, +f.duree),
            libre: (j.libres || []).reduce((n, p) => n + p.au - p.du, 0)
          }))
        : []
    };
  };
  BV.A.resaAller = d => {
    Object.assign(E, {
      vu: d.k,
      k: d.k,
      y: 'f',
      f: (BV.placesLibres(d.k).f || {}).id || '',
      d: d.d,
      jour: d.d,
      t: +d.t,
      page: 0
    });
    BV.aller('reserver', d.k);
  };
  /* depuis la fiche d'un enseignant : tout est choisi, il reste à confirmer */
  BV.A.resaDirect = d => {
    const fo = BV.placesLibres(d.k, d.f).f;
    if (!fo || d.t === '') return;
    Object.assign(E, {
      vu: d.k,
      k: d.k,
      y: 'f',
      f: fo.id,
      fo: { ...fo, y: 'f', max: 1 },
      d: d.d,
      jour: d.d,
      t: +d.t,
      page: 0
    });
    BV.A.resaSuite();
  };
  BV.A.resaPage = d => {
    E.page = Math.max(0, E.page + +d.v);
    BV.redessiner();
  };
  BV.A.resa = d => {
    E[d.n] = d.n === 't' ? +d.v : d.v;
    if (d.n === 'f') E.y = d.y || 'f';
    if (d.n !== 't') E.t = null;
    if (d.n !== 't' && d.n !== 'd') E.pris = [];
    if (d.n === 'k') E.y = E.f = E.d = '';
    if (d.n !== 't') E.page = 0;
    BV.redessiner();
  };
  BV.A.resaRelire = () => {
    oublier();
    BV.redessiner();
  };
  /* la même heure chaque semaine, tant que c'est libre dans les semaines ouvertes */
  BV.A.resaRepeter = () => {
    const p = E.pris[E.pris.length - 1];
    if (!p) return;
    const avant = E.pris.length;
    for (let d = BV.plus(p.d, 7); E.pris.length < E.fo.max; d = BV.plus(d, 7)) {
      const j = E.jours.find(x => x.d === d);
      if (!j) break;
      if (j.l.includes(p.t)) E.pris.push({ d, t: p.t });
    }
    const n = E.pris.length - avant;
    BV.redessiner();
    // les dates ajoutées se voient dans la liste : un message seulement quand rien ne s'ajoute
    if (!n) BV.dire('Rien de libre à cette heure', 'Choisis une autre date.', 'info');
  };
  const confirmerDates = () => {
    const fo = E.fo,
      n = E.pris.length,
      prof = BV.prenom(M.nom(E.k)),
      reste = fo.max - n;
    if (!n) return;
    BV.feuille(n > 1 ? `Confirmer ${n} séances` : 'Confirmer la séance', {
      nom: 'reserverDates',
      bouton: n > 1 ? `Réserver ${n} séances` : 'Réserver',
      sous: `${BV.net(fo.nom)} avec ${prof}`,
      corps: `${
        fo.y !== 'd' && M.enfants().length
          ? BV.choix(
              'pour',
              'Pour qui',
              M.mes().map(k => [k, k === D.moi ? 'Moi' : M.nom(k)]),
              D.moi
            )
          : ''
      }<ul class="bv-dates">${E.pris.map(p => `<li><span>${esc(BV.quand(p.d))}</span><b>${esc(BV.heure(p.t))}</b></li>`).join('')}</ul><p class="t-corps">${
        fo.y === 'd'
          ? `${fo.src === 'achat' ? 'Payé avec' : 'Compté sur'} ton ${fo.t === 'abo' ? 'abonnement' : 'pack'}${fo.t === 'abo' ? '' : `, il restera ${BV.pluriel(reste, 'séance', 'séances')}`}.`
          : `${esc(C.euros(fo.prix))}${fo.y === 'a' ? ' ' + C.parPeriode(fo) : ''}, à régler avec ${esc(prof)}. Rien n’est débité ici.`
      }</p>${BV.champ('objectif', `Un mot pour ${prof} (facultatif)`, '', { long: true, max: 300 })}`
    });
  };
  BV.envoi('reserverDates', async v => {
    if (!BV.enLigne('réserver un cours')) return;
    const fo = E.fo,
      n = E.pris.length;
    await D.api('/api/reservation/reserver-plusieurs', {
      c: D.club,
      k: E.k,
      ...(fo.y === 'd' ? { droit: fo.k, pour: fo.pour } : { type: fo.y, formule: fo.id, pour: v.pour || D.moi }),
      creneaux: E.pris,
      objectif: v.objectif
    });
    oublier();
    await D.synchroniser(true).catch(() => {});
    BV.dire(BV.pluriel(n, 'séance réservée', 'séances réservées'), BV.net(fo.nom));
    BV.aller('cours');
  });
  BV.A.resaSuite = () => {
    if (E.fo.y !== 'f') return confirmerDates();
    const fo = E.fo,
      plusieurs = fo.joueurs > 1,
      enf = M.enfants();
    BV.feuille(plusieurs ? 'Proposer la séance' : 'Confirmer la réservation', {
      nom: 'reserver',
      bouton: plusieurs ? 'Proposer' : 'Réserver',
      sous: `${BV.quand(E.jour)} à ${BV.heure(E.t)} · ${M.nom(E.k)}`,
      corps: `${
        enf.length
          ? BV.choix(
              'pour',
              'Pour qui',
              M.mes().map(k => [k, k === D.moi ? 'Moi' : M.nom(k)]),
              D.moi
            )
          : ''
      }${
        plusieurs
          ? BV.segments(
              'mode',
              'Sorte',
              [
                ['cours', 'Cours'],
                ['partie', 'Partie dirigée']
              ],
              'cours'
            )
          : ''
      }${BV.champ('objectif', plusieurs ? 'Le thème (facultatif)' : 'Ce que tu veux travailler', '', { long: !plusieurs, requis: !plusieurs, max: plusieurs ? 80 : 300 })}${plusieurs ? `<p class="t-petit t-second">Les joueurs de ton niveau sont prévenus. La séance est confirmée quand vous êtes ${fo.joueurs}.</p>` : ''}`
    });
  };
  BV.envoi('reserver', async v => {
    if (!BV.enLigne('réserver un cours')) return;
    const fo = E.fo,
      base = { c: D.club, k: E.k, d: E.jour, t: E.t, formule: fo.id, pour: v.pour || D.moi };
    if (fo.joueurs > 1) await D.api('/api/reservation/demander', { ...base, mode: v.mode, theme: v.objectif });
    else {
      if (v.objectif.length < 3) throw new Error('Dis en quelques mots ce que tu veux travailler.');
      await D.api('/api/reservation/reserver', { ...base, objectif: v.objectif });
    }
    oublier();
    await D.synchroniser(true).catch(() => {});
    BV.dire(fo.joueurs > 1 ? 'Séance proposée' : 'Cours réservé', `${BV.quand(base.d)} à ${BV.heure(base.t)}`);
    BV.aller('cours');
  });
  BV.A.resaAttendre = async d => {
    if (!BV.enLigne('être prévenu')) return;
    try {
      const r = await D.api('/api/reservation/attendre', { c: D.club, k: E.k, d: d.d, du: +d.du, au: +d.au });
      delete E.lus[E.k];
      BV.redessiner();
      BV.dire(r.attente ? 'On te prévient' : 'Alerte retirée');
    } catch (e) {
      BV.dire('Pas enregistré', e.message, 'erreur');
    }
  };
  BV.A.annulerCours = async d => {
    if (
      !(await BV.confirmer({
        titre: 'Annuler ce cours ?',
        texte: `${d.quand}. Ton enseignant est prévenu et le créneau se libère.`,
        oui: 'Annuler le cours',
        danger: true
      }))
    )
      return;
    try {
      await D.api('/api/reservation/annuler', { c: D.club, id: d.id });
      oublier();
      await D.synchroniser(true).catch(() => {});
      BV.redessiner();
      BV.dire('Cours annulé');
    } catch (e) {
      BV.dire('Pas annulé', e.message, 'erreur');
    }
  };
})();
