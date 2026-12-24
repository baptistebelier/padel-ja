/* Nouvelle /Buvette — buvette/reserver.js : réserver un cours particulier, proposer une séance à plusieurs, annuler.
   Les créneaux et les règles sont ceux du serveur (/api/reservation) ; ici on choisit et on confirme. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    // ce qui est affiché : enseignant, formule, jour, créneau, réponses déjà lues
    E = { k: '', f: '', d: '', t: null, pour: '', lus: {}, mes: null, profs: null };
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
        choixProf = BV.section(
          'Avec qui',
          `<div class="bv-gens" role="group" aria-label="Enseignant">${l.map(m => `<button class="bv-gens__un" type="button" data-a="resa" data-n="k" data-v="${esc(m.id)}" aria-pressed="${m.id === E.k}">${BV.visage(m.id)}<span>${esc(BV.prenom(M.nom(m.id)))}</span></button>`).join('')}</div>`
        ),
        deja = mes.length
          ? BV.section(
              'Déjà réservé',
              BV.liste(
                mes.map(c =>
                  BV.ligne({
                    avant: BV.pastilleJour(c.d),
                    titre: `${BV.quand(c.d)} à ${c.h}`,
                    detail: `${M.nom(c.coach)}${c.pour && c.pour !== D.moi ? ' · ' + BV.prenom(M.nom(c.pour)) : ''}`,
                    fin: c.annulable
                      ? BV.bouton('Annuler', 'annulerCours', {
                          id: c.id,
                          genre: 'surface',
                          attr: ` data-quand="${esc(BV.quand(c.d) + ' à ' + c.h)}"`
                        })
                      : ''
                  })
                )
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
      const jours = o.jours || [],
        j = jours.find(x => x.d === E.d) || jours.find(x => creneaux(x, fo.duree).length) || jours[0],
        libres = creneaux(j, fo.duree),
        file = Array.isArray(o.attente) ? o.attente : [],
        prix = `${BV.euros(fo.prix)}${fo.par === 'personne' && fo.joueurs > 1 ? ' par joueur' : ''}`;
      E.fo = fo;
      E.jour = j && j.d;
      return `<div class="bv-deux"><div class="bv-colonne">${choixProf}${BV.section('Quel cours', `<div class="liste" role="radiogroup" aria-label="Formule">${f.map(x => `<button class="ligne" type="button" role="radio" aria-checked="${x.id === fo.id}"${x.id === fo.id ? ' aria-selected="true"' : ''} data-a="resa" data-n="f" data-v="${esc(x.id)}"><span class="ligne__textes"><span class="ligne__titre">${BV.t(x.nom)}</span><span class="ligne__detail">${esc([BV.duree(+x.duree), x.joueurs > 1 ? `${x.joueurs} joueurs, ouvert à ton niveau` : ''].filter(Boolean).join(' · '))}</span></span><span class="t-corps-fort">${esc(BV.euros(x.prix))}</span>${x.id === fo.id ? P('cocher') : ''}</button>`).join('')}</div>`)}${deja}</div>
        <div class="bv-colonne">${BV.section(
          'Quel jour',
          `<div class="bv-jours bv-jours--long" role="group" aria-label="Jours">${jours
            .map(x => {
              const n = creneaux(x, fo.duree).length,
                dt = BV.date(x.d);
              return `<button class="jour-sem" type="button" data-a="resa" data-n="d" data-v="${x.d}" aria-pressed="${j && x.d === j.d}" aria-label="${esc(BV.jourLong(x.d))}, ${n ? BV.pluriel(n, 'créneau', 'créneaux') : 'complet'}"${n ? ' data-seance' : ''}><span class="jour-sem__nom">${BV.JOURS[dt.getDay()].slice(0, 3)}</span><span class="jour-sem__num">${dt.getDate()}</span></button>`;
            })
            .join('')}</div>`
        )}
        ${
          j
            ? BV.section(
                BV.quand(j.d),
                libres.length
                  ? `<div class="bv-creneaux">${libres.map(m => `<button class="creneau" type="button" data-a="resa" data-n="t" data-v="${m}" aria-pressed="${E.t === m}">${esc(BV.heure(m))}</button>`).join('')}</div>`
                  : `<p class="t-corps t-second">Complet ce jour-là.</p>${(j.pris || [])
                      .slice(0, 6)
                      .map(p => {
                        const on = file.some(a => a.d === j.d && a.du === p.du);
                        return `<div class="carte bv-reponse"><span class="ligne__textes"><span class="ligne__titre">${esc(BV.heure(p.du))} – ${esc(BV.heure(p.au))}</span><span class="ligne__detail">${on ? 'On te prévient si la place se libère' : 'Déjà pris'}</span></span>${BV.bouton(on ? 'Ne plus attendre' : 'Me prévenir', 'resaAttendre', { attr: ` data-d="${j.d}" data-du="${p.du}" data-au="${p.au}"` })}</div>`;
                      })
                      .join('')}`
              )
            : ''
        }
        ${E.t != null && libres.includes(E.t) ? `<div class="carte pile"><p class="t-corps-fort">${esc(BV.quand(j.d))} à ${esc(BV.heure(E.t))} avec ${esc(M.nom(E.k))}</p><p class="t-petit t-second">${esc(BV.net(fo.nom))} · ${esc(prix)}</p>${BV.bouton('Continuer', 'resaSuite', { genre: 'principal', plein: true })}<p class="t-petit t-second">Annulation gratuite jusqu’à 24 h avant.</p></div>` : ''}</div></div>`;
    }
  };
  BV.A.resa = d => {
    E[d.n] = d.n === 't' ? +d.v : d.v;
    if (d.n !== 't') E.t = null;
    if (d.n === 'k') E.f = E.d = '';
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
