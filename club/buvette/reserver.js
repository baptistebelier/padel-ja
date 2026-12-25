/* Nouvelle /Buvette — buvette/reserver.js : réserver un cours particulier, proposer une séance à plusieurs, annuler.
   Les créneaux et les règles sont ceux du serveur (/api/reservation) ; ici on choisit et on confirme. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    esc = BV.esc,
    // ce qui est affiché : enseignant, formule, jour, créneau, réponses déjà lues
    E = { k: '', f: '', d: '', t: null, pour: '', lus: {}, mes: null, page: 0 };
  BV.FORMULES_DEMO = [
    { id: 'i', nom: 'Cours individuel', sport: 'Padel', joueurs: 1, duree: 60, prix: 40, par: 'seance' },
    { id: 'd', nom: 'Cours à deux', sport: 'Padel', joueurs: 2, duree: 90, prix: 30, par: 'personne' }
  ];
  const demo = () => ({
    ouvert: true,
    formules: BV.FORMULES_DEMO.filter(f => f.joueurs === 1),
    demandes: BV.FORMULES_DEMO.filter(f => f.joueurs > 1),
    jours: Array.from({ length: 14 }, (x, i) => ({
      d: BV.plus(BV.auj(), i + 1),
      libres:
        i % 3 === 1
          ? []
          : [
              { du: 540 + (i % 2) * 60, au: 720 },
              { du: 1020, au: 1200 }
            ],
      pris: i % 3 === 1 ? [{ du: 600, au: 660 }] : []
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
  };
  const profs = () => M.enseignants().filter(m => m.id !== D.moi);
  const toutes = o => (o.formules || []).map(f => ({ ...f, joueurs: 1 })).concat(o.demandes || []);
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
        E.vu = E.k = id;
        E.f = E.d = '';
        E.t = null;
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
      const f = toutes(o),
        fo = f.find(x => x.id === E.f) || f[0];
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
      const jours = (o.jours || []).map(x => ({ ...x, l: creneaux(x, +fo.duree) })),
        j = jours.find(x => x.d === E.d) || jours.find(x => x.l.length) || jours[0],
        file = Array.isArray(o.attente) ? o.attente : [];
      E.fo = fo;
      E.jour = j && j.d;
      if (!j || !j.l.includes(E.t)) E.t = null;
      return BV.vue('reserver', {
        k: E.k,
        profs: l.map(m => m.id),
        f: fo,
        formules: f,
        prix: `${BV.euros(fo.prix)}${fo.par === 'personne' && fo.joueurs > 1 ? ' par joueur' : ''}`,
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
    Object.assign(E, { vu: d.k, k: d.k, f: '', d: d.d, jour: d.d, t: +d.t, page: 0 });
    BV.aller('reserver', d.k);
  };
  /* depuis la fiche d'un enseignant : tout est choisi, il reste à confirmer */
  BV.A.resaDirect = d => {
    const fo = BV.placesLibres(d.k, d.f).f;
    if (!fo || d.t === '') return;
    Object.assign(E, { vu: d.k, k: d.k, f: fo.id, fo, d: d.d, jour: d.d, t: +d.t, page: 0 });
    BV.A.resaSuite();
  };
  BV.A.resaPage = d => {
    E.page = Math.max(0, E.page + +d.v);
    BV.redessiner();
  };
  BV.A.resa = d => {
    E[d.n] = d.n === 't' ? +d.v : d.v;
    if (d.n !== 't') E.t = null;
    if (d.n === 'k') E.f = E.d = '';
    if (d.n !== 't') E.page = 0;
    BV.redessiner();
  };
  BV.A.resaRelire = () => {
    oublier();
    BV.redessiner();
  };
  BV.A.resaSuite = () => {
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
