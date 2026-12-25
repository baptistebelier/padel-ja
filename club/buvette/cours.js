/* Nouvelle /Buvette — buvette/cours.js : Mes cours (formule, prochain cours, bilans, objectifs, enfants, enseignants),
   mon suivi complet, ma saison (rétroplanning), un enseignant. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    R = window.REGLES,
    esc = BV.esc,
    t = BV.t;

  /* ---------- mes formules : le décompte vient du serveur, le même que chez l'enseignant ---------- */
  let achats = null,
    lu = '';
  const lireAchats = () => {
    if (D.mode === 'demo') return D.achats || { eleves: [] };
    const cle = D.club + D.rev;
    if (lu !== cle && D.mode === 'live') {
      const club = D.club;
      lu = cle;
      D.duClub('achats')
        .then(r => {
          if (club !== D.club) return;
          const change = JSON.stringify(achats) !== JSON.stringify(r);
          achats = r;
          if (change) BV.redessiner();
        })
        .catch(() => (lu = ''));
    }
    return achats || { eleves: [] };
  };
  const formule = (a, nom) => {
    const pack = a.t === 'pack' && +a.n,
      reste = Math.max(0, (+a.n || 0) - (+a.used || 0));
    return `<article class="carte bv-pack"><div class="bv-bloc__tete"><span class="ligne__textes"><span class="ligne__titre">${t(a.nom)}</span><span class="ligne__detail">${esc([nom, a.fin ? 'jusqu’au ' + BV.jourCourt(a.fin).toLowerCase() : ''].filter(Boolean).join(' · '))}</span></span>${+a.aPayer > 0 ? BV.etiquette('attention', `À payer ${BV.euros(a.aPayer)}`) : BV.etiquette('reussi', 'Payé', 'cocher')}</div>${pack ? `<div class="bv-cases" role="img" aria-label="${+a.used} séances faites sur ${+a.n}">${Array.from({ length: Math.min(+a.n, 40) }, (x, i) => (i < +a.used ? `<span data-faite>${P('cocher')}</span>` : '<span></span>')).join('')}</div><p class="t-corps-fort">${reste ? `Il te reste ${BV.pluriel(reste, 'séance')}` : 'Toutes les séances sont faites'}</p>` : a.t === 'abo' && a.used != null ? `<p class="t-corps">${BV.pluriel(+a.used, 'séance')} ce mois-ci${+a.freq ? ' sur ' + +a.freq : ''}</p>` : ''}</article>`;
  };
  const formules = k => {
    const e = lireAchats().eleves.find(x => x.key === k);
    return e ? (e.achats || []).map(a => formule(a, k === D.moi ? '' : BV.prenom(M.nom(k)))).join('') : '';
  };

  /* ---------- objectifs, bilans ---------- */
  const objectifs = k => {
    const gs = M.groupes()
      .filter(g => M.membres(g).includes(k))
      .map(g => g.id);
    return R.objDe(D.liste('objectif'), k, gs).map(o => {
      const p = R.objProgres(o, [k]);
      return {
        nom: BV.net(o.nom),
        ok: p.ok,
        total: p.total,
        comps: (o.comps || []).map(c => {
          const le = ((o.ok || {})[c.id] || {})[k];
          return { nom: BV.net(c.nom), ok: !!le, le: /^\d{4}-\d\d-\d\d/.test(le) ? le.slice(0, 10) : '' };
        })
      };
    });
  };
  const bilans = (k, n) =>
    M.suivi(k)
      .filter(s => s.k === 'bilan')
      .reverse()
      .slice(0, n)
      .map(s =>
        BV.ligne({
          avant: BV.visage(s.by),
          titre: BV.net(s.txt).slice(0, 90) + (BV.net(s.txt).length > 90 ? '…' : ''),
          detail: `${M.nom(s.by)} · ${BV.depuis(s.at).toLowerCase()}`,
          a: 'lireBilan',
          id: s.id
        })
      );
  BV.A.lireBilan = d => {
    const s = D.get('suivi', d.id);
    if (s)
      BV.panneau('Bilan', `<p class="t-corps">${BV.texte(s.txt)}</p>${s.url ? BV.video(s.url) : ''}`, '', {
        sous: `${M.nom(s.by)} · ${BV.depuis(s.at)}`
      });
  };
  M.saisons = () => D.liste('retro').filter(r => M.estMien(r.to) && r.pub && r.etat !== 'brouillon');
  const mesProfs = () => {
    const s = new Set(M.seances(BV.plus(BV.auj(), -30), BV.plus(BV.auj(), 60)).map(x => x.coach));
    return M.enseignants().sort((a, b) => s.has(b.id) - s.has(a.id));
  };

  BV.ECRANS.cours = {
    titre: () => {
      const x = M.prochaines(D.moi)[0];
      return ['Mes cours', x && x.coach !== D.moi ? 'Avec ' + M.nom(x.coach) : M.nomClub()];
    },
    outilsTel: true,
    outils: () => BV.boutonAffichage('cours'),
    corps: () => BV.vue('cours')
  };
  const enfant = k => {
    const x = M.prochaines(k)[0];
    return `<div class="bv-enfant">${BV.liste([BV.ligne({ href: '#/suivi/' + k, avant: BV.visage(k), titre: M.nom(k), detail: x ? `${BV.quand(x.d)} à ${x.h} · ${BV.net(x.g.name)}` : 'Aucun cours prévu' })])}${formules(k)}${x && M.reponse(x.g, x.d, k) !== 'no' ? BV.bouton('Prévenir d’une absence', 'prevenirAbsence', { id: x.id, picto: 'interdit', plein: true, attr: ` data-k="${esc(k)}"` }) : x ? BV.etiquette('neutre', 'Absence prévenue') : ''}</div>`;
  };
  const stages = () =>
    M.stages().map(p =>
      BV.ligne({
        href: '#/evenement/' + p.id,
        avant: BV.pastilleJour(p.d),
        titre: M.titre(p),
        detail: [BV.net(p.price), M.complet(p) ? 'Complet' : ''].filter(Boolean).join(' · ') || BV.net(p.place)
      })
    );
  const ligneProf = m =>
    BV.ligne({
      href: '#/enseignant/' + m.id,
      avant: BV.visage(m.id),
      titre: M.nom(m.id),
      detail: BV.net(m.team) || 'Enseignant'
    });
  BV.mesCours = { formules, objectifs, bilans, enfant, stages, profs: mesProfs, ligneProf };

  /* ---------- mon suivi complet ---------- */
  BV.ECRANS.suivi = {
    parent: 'cours',
    menu: 'cours',
    titre: k => [k && k !== D.moi ? 'Le suivi de ' + BV.prenom(M.nom(k)) : 'Mon suivi', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('suivi'),
    corps: id => {
      const k = M.estMien(id) ? id : D.moi,
        a = BV.auj(),
        faites = M.seances(BV.plus(a, -90), a, k)
          .filter(x => x.s && (x.s.pres || {})[k])
          .reverse(),
        obj = objectifs(k),
        bil = M.suivi(k)
          .filter(s => s.k === 'bilan')
          .reverse();
      if (!faites.length && !obj.length && !bil.length)
        return BV.etat(
          'cours',
          'Pas encore de suivi',
          'Les bilans et les objectifs de ton enseignant s’afficheront ici.'
        );
      return BV.vue('suivi', { k, faites, obj, bil, venu: faites.filter(x => x.s.pres[k] === 'P').length });
    }
  };

  /* ---------- ma saison : le programme proposé par l'enseignant ---------- */
  const ETATS = {
    propose: ['attention', 'À valider'],
    accepte: ['reussi', 'Validé'],
    modif: ['info', 'Modification demandée']
  };
  BV.ECRANS.saison = {
    parent: 'cours',
    menu: 'cours',
    titre: id => {
      const r = D.get('retro', id);
      return ['Ma saison', r ? M.nom(r.coach || r.by) : ''];
    },
    corps: id => {
      const r = D.get('retro', id);
      if (!r || !r.pub) return BV.etat('agenda', 'Programme introuvable', 'Ton enseignant l’a peut-être retiré.');
      const p = r.pub,
        a = BV.auj(),
        rep = r.rep && r.rep.v === r.v ? r.rep.etat : '',
        etat = ETATS[rep === 'ok' ? 'accepte' : rep === 'modif' ? 'modif' : r.etat] || ETATS.propose,
        aFaire = r.etat === 'propose' && !rep;
      return `<div class="bv-deux"><div class="bv-colonne"><div class="carte pile"><div class="bv-bloc__tete"><h2 class="t-section">${t(p.titre) || 'Ma saison'}</h2>${BV.etiquette(etat[0], etat[1])}</div><p class="t-petit t-second">${esc(p.debut ? `Du ${BV.jourCourt(p.debut).toLowerCase()} au ${BV.jourCourt(p.fin).toLowerCase()}` : '')}</p>${aFaire ? `<div class="pile">${BV.bouton('Valider le programme', 'saisonOk', { id, genre: 'principal', plein: true, picto: 'cocher' })}${BV.bouton('Demander un changement', 'saisonModif', { id, plein: true })}</div>` : ''}${r.rep && r.rep.txt ? `<p class="t-petit">Ton mot : ${t(r.rep.txt)}</p>` : ''}</div>
        ${BV.section(
          'Les périodes',
          `<ol class="bv-periodes">${(p.mesos || [])
            .map(m => {
              const ob = (p.objectifs || []).filter(o => o.meso === m.id),
                la = m.debut <= a && a <= m.fin;
              return `<li class="carte"${la ? ' data-la' : ''}><div class="bv-bloc__tete"><span class="t-corps-fort">${t(m.nom)}</span>${la ? BV.etiquette('info', 'En ce moment') : m.fin < a ? BV.etiquette('neutre', 'Passé') : ''}</div><span class="t-petit t-second">${esc(BV.jourCourt(m.debut))} – ${esc(BV.jourCourt(m.fin))}</span>${m.but ? `<p class="t-corps">${t(m.but)}</p>` : ''}${ob.map(o => `<p class="t-petit">${t(o.txt)}</p>`).join('')}</li>`;
            })
            .join('')}</ol>`
        )}</div>
        <div class="bv-colonne">${BV.section('Objectifs', BV.liste((p.objectifs || []).map(o => BV.ligne({ picto: { tech: 'crayon', tact: 'terrain', perf: 'trophee' }[o.type] || 'etoile', titre: BV.net(o.txt), detail: { tech: 'Technique', tact: 'Tactique', perf: 'Résultat' }[o.type] || '' }))))}${BV.section('Tournois', BV.liste((p.tournois || []).map(x => BV.ligne({ avant: x.date ? BV.pastilleJour(x.date) : '', titre: BV.net(x.nom), detail: BV.net(x.lieu) }))))}</div></div>`;
    }
  };
  const repondreSaison = (id, etat, txt) => {
    const r = D.get('retro', id);
    D.modifier('retro', id, o => (o.rep = { etat, v: r.v, by: D.moi, at: Date.now(), txt }));
  };
  BV.A.saisonOk = d => {
    repondreSaison(d.id, 'ok', '');
    BV.dire('Programme validé', 'Ton enseignant est prévenu.');
  };
  BV.A.saisonModif = d =>
    BV.feuille('Demander un changement', {
      nom: 'saison',
      id: d.id,
      bouton: 'Envoyer',
      corps: BV.champ('txt', 'Ce que tu voudrais changer', '', { long: true, requis: true, max: 600 })
    });
  BV.envoi('saison', (v, f) => {
    if (!v.txt) throw new Error('Explique ce que tu voudrais changer.');
    repondreSaison(f.dataset.id, 'modif', v.txt);
    BV.dire('Demande envoyée');
  });

  /* ---------- envoyer une vidéo à mon enseignant ---------- */
  BV.A.envoyerVideo = d =>
    BV.feuille('Envoyer une vidéo', {
      nom: 'video',
      id: d.id,
      bouton: 'Envoyer',
      corps: `<p class="t-corps t-second">Colle un lien (YouTube, Google Photos, iCloud…) ou choisis une vidéo courte.</p>${BV.champ('url', 'Lien de la vidéo', '', { type: 'url' })}${BV.fichier('video', 'Choisir une vidéo', 'video/mp4,video/quicktime')}${BV.champ('txt', 'Ce que tu veux travailler', '', { long: true, max: 500 })}`
    });
  BV.envoi('video', async (v, f) => {
    const m = BV.fichierDe(f, 'video'),
      url = m ? await BV.envoyerMedia(m) : BV.lienSur(v.url);
    if (!url) throw new Error('Colle un lien ou choisis une vidéo.');
    BV.ecrireSuivi(f.dataset.id, v.txt, '', { k: 'video', url });
    BV.dire('Vidéo envoyée', 'Ton enseignant peut l’analyser.');
  });

  /* ---------- un enseignant ---------- */
  const tarifs = {};
  BV.ECRANS.enseignants = {
    parent: 'cours',
    menu: 'cours',
    titre: () => ['Les enseignants', M.nomClub()],
    corps: () =>
      BV.liste(
        mesProfs().map(m =>
          BV.ligne({
            href: '#/enseignant/' + m.id,
            avant: BV.visage(m.id),
            titre: M.nom(m.id),
            detail: BV.net(m.team) || 'Enseignant'
          })
        )
      ) || BV.etat('joueur', 'Pas encore d’enseignant', 'Le club n’a pas encore ajouté ses enseignants.')
  };
  BV.ECRANS.enseignant = {
    parent: 'cours',
    menu: 'cours',
    titre: k =>
      BV.affichage('enseignant') === 'b' ? [M.nom(k), M.niveau(k) || 'Enseignant'] : ['Enseignant', M.nomClub()],
    outilsTel: true,
    outils: k => (D.get('member', k) ? BV.boutonAffichage('enseignant') : ''),
    corps: k => {
      if (!D.get('member', k))
        return BV.etat('joueur', 'Enseignant introuvable', 'Il ne fait peut-être plus partie du club.');
      if (!tarifs[k]) {
        tarifs[k] = { attente: true };
        const fini = r => {
          tarifs[k] = r;
          BV.redessiner();
        };
        if (D.mode === 'live')
          D.api(`/api/coach/formules/public?c=${encodeURIComponent(D.club)}&k=${encodeURIComponent(k)}`).then(
            fini,
            () => fini({})
          );
        else tarifs[k] = { formules: BV.FORMULES_DEMO };
      }
      const o = tarifs[k].formules || tarifs[k];
      return BV.vue('enseignant', {
        k,
        m: M.fiche(k),
        // seulement ce qu'il a choisi de publier depuis /Dojo
        pro: window.FicheProf.publiee(M.fiche(k).pro) ? M.fiche(k).pro : {},
        tarifs: Array.isArray(o) ? o : (o.formules || []).concat(o.packs || [], o.abos || []),
        attente: !!tarifs[k].attente,
        groupes: M.groupes().filter(g => !g.once && g.coach === k && (M.membres(g).some(M.estMien) || M.equipe())),
        ecrire: M.mes().find(x => M.suivi(x).some(s => s.by === k))
      });
    }
  };
})();
