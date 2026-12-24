/* Nouvelle /Dojo — dojo/aujourdhui.js : l'écran Aujourd'hui (maquettes Figma 124:2).
   A : les séances du jour, chacune avec son appel et ses actions, ou le prochain cours en grand ; ce qu'il reste à faire.
   B : une ligne par bilan et par appel. C : la semaine, un jour après l'autre. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    esc = DJ.esc;
  const S = (DJ.S.jour = { touche: '' });

  /* ---------- briques partagées avec Planning et Séance ---------- */
  /* séance d'un autre de mes clubs : le geste ouvre d'abord ce club (coque.js) */
  const ailleurs = x => (x.dans ? ` data-club="${esc(x.dans)}"` : '');
  /* l'appel d'une séance : une ligne par élève, Présent ou Absent */
  DJ.appel = x => {
    const pres = M.presences(x),
      eleves = M.eleves(x.g);
    if (!eleves.length) return `<div class="dj-appel"><p class="dj-appel__vide">Aucun élève dans ce cours.</p></div>`;
    return `<div class="dj-appel">${eleves
      .map(k => {
        const v = pres[k],
          etat = v === 'P' ? 'present' : v === 'A' ? 'absent' : '',
          nom = DJ.nomCourt(M.nom(k));
        return `<div class="dj-appel__ligne"><span class="dj-appel__nom">${esc(nom)}</span><div class="segments presence"${etat ? ` data-etat="${etat}"` : ''} role="radiogroup" aria-label="${esc(nom)}" data-choix="presence" data-id="${esc(x.id)}"${ailleurs(x)} data-k="${esc(k)}"><button class="segment" type="button" role="radio" aria-checked="${v === 'P'}" data-valeur="present">${P('cocher')}Présent</button><button class="segment" type="button" role="radio" aria-checked="${v === 'A'}" data-valeur="absent">${P('fermer')}Absent</button></div></div>`;
      })
      .join('')}</div>`;
  };
  DJ.pointes = x => {
    const n = Object.keys(M.presences(x)).filter(k => M.eleves(x.g).includes(k)).length;
    return `${n} sur ${M.eleves(x.g).length} pointés`;
  };
  /* la grande carte sombre d'une séance */
  DJ.carteSeance = (x, titreLien = true) => {
    const detail = [x.club && x.club.name, x.lieu, x.s && x.s.theme].filter(Boolean).join(' · ');
    const titre = esc(x.g.name || 'Cours');
    return `<section class="dj-seance${x.annulee ? ' dj-seance--annulee' : ''}" aria-label="${titre}">
      <div class="dj-seance__tete">
        <span class="dj-seance__heure">${x.d === DJ.auj() ? '' : esc(DJ.quand(x.d)) + ' · '}${esc(DJ.plage(x.h, x.dur))}</span>
        <span class="dj-seance__pointes">${x.annulee ? 'Annulée' : M.eleves(x.g).length ? esc(DJ.pointes(x)) : ''}</span>
        <h2 class="dj-seance__titre">${titreLien ? `<a href="#/seance/${encodeURIComponent(D.ref(x, x.id))}">${titre}</a>` : titre}</h2>
        ${detail ? `<p class="dj-seance__detail">${esc(detail)}</p>` : ''}
      </div>
      ${x.annulee ? '' : DJ.appel(x)}
      <div class="dj-seance__actions">
        <button class="dj-action" type="button" data-a="reporter" data-id="${esc(x.id)}"${ailleurs(x)}>${P('reporter')}Reporter</button>
        <button class="dj-action" type="button" data-a="${x.annulee ? 'retablir' : 'annuler'}" data-id="${esc(x.id)}"${ailleurs(x)}>${P(x.annulee ? 'recharger' : 'interdit')}${x.annulee ? 'Rétablir' : 'Annuler'}</button>
        <button class="dj-action" type="button" data-a="ecrire" data-id="${esc(x.id)}"${ailleurs(x)}>${P('message')}Écrire</button>
        <button class="dj-action" type="button" data-a="bilan" data-id="${esc(x.id)}"${ailleurs(x)}>${P('crayon')}Bilan</button>
      </div>
    </section>`;
  };
  /* la même carte pour une séance d'un autre club : élèves et noms lus dans ce club */
  DJ.carteDuJour = x =>
    x.club
      ? D.dans(x.club.id, () => DJ.carteSeance(Object.assign({}, x, { id: x.id.split('~').pop(), dans: x.club.id })))
      : DJ.carteSeance(x);

  /* ---------- tournois et animations /Pista du club ----------
     /Pista les publie dans le club (publications « jatour » et « jaint ») : ici on les lit, sans rien y écrire */
  M.tournois = jour =>
    D.reunir(() =>
      D.liste('post')
        .filter(p => /^ja(tour|int)$/.test(p.kind) && p.ja && p.d && !p.arch && jour >= p.d && jour <= (p.d2 || p.d))
        .map(p => {
          const lire = window.REGLES.hhmmMin,
            du = lire(p.ja.time) || 9 * 60;
          let au = lire(p.ja.fin);
          if (!au || au <= du) au = Math.min(24 * 60 - 1, du + (p.ja.ani || p.kind === 'jaint' ? 180 : 480));
          return {
            p,
            id: p.id,
            du,
            au,
            fixe: !!lire(p.ja.time), // sans heure de début : un tournoi « de la journée »
            nom: String(p.title || '').replace(/<[^>]*>/g, '') || (p.ja.ani ? 'Animation' : 'Tournoi')
          };
        })
    ).sort((a, b) => a.du - b.du);
  const ETAT_TOURNOI = { open: 'Inscriptions ouvertes', drawn: 'Tirage fait', live: 'En cours', done: 'Terminé' };
  DJ.ligneTournoi = x =>
    `<button class="ligne dj-tournoi" type="button" data-a="tournoi" data-id="${esc(x.id)}" data-dans="${esc(x.dans || '')}"><span class="dj-heure">${x.fixe ? esc(DJ.heure(x.du)) : P('trophee')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${esc(['Tournoi /Pista', ETAT_TOURNOI[x.p.ja.status], D.tous && D.nomDe(x.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`;
  DJ.A.tournoi = d => {
    const p = D.dans(d.dans || D.club, () => D.get('post', d.id));
    if (!p) return;
    const info = (picto, txt) => (txt ? `<span class="dj-info">${P(picto)}${esc(txt)}</span>` : ''),
      n = +p.ja.count || (p.ja.players || p.ja.list || []).length;
    DJ.panneau(
      String(p.title || 'Tournoi').replace(/<[^>]*>/g, ''),
      `<div class="dj-infos">
        ${info('agenda', DJ.jourLong(p.d) + (p.d2 && p.d2 !== p.d ? ' au ' + DJ.jourLong(p.d2).toLowerCase() : ''))}
        ${info('horloge', p.ja.time ? DJ.heure(window.REGLES.hhmmMin(p.ja.time)) + (p.ja.fin ? ' à ' + DJ.heure(window.REGLES.hhmmMin(p.ja.fin)) : '') : '')}
        ${info('lieu', p.place || D.nomDe(d.dans))}
        ${info('trophee', ETAT_TOURNOI[p.ja.status] || '')}
        ${info('groupe', n ? DJ.pluriel(n, p.ja.ani || p.kind === 'jaint' ? 'inscrit' : 'paire inscrite', p.ja.ani || p.kind === 'jaint' ? 'inscrits' : 'paires inscrites') : '')}
        ${info('joueur', p.ja.jaName ? 'Juge-arbitre : ' + p.ja.jaName : '')}
      </div>`,
      p.ja.tid
        ? `<a class="bouton bouton--principal bouton--plein" href="pista.html#/${p.kind === 'jaint' ? 'interne' : p.ja.ani ? 'animation' : 'tournoi'}/${encodeURIComponent(p.ja.tid)}">${P('trophee')}<span class="bouton__nom">Ouvrir dans /Pista</span></a>`
        : ''
    );
  };

  /* une ligne de séance : « 19 h  Adultes compétition  4 élèves · Salle 1 » */
  DJ.ligneSeance = (x, avecJour) => {
    const etiq = DJ.etiqSeance(x);
    return `<a class="ligne${x.annulee ? ' dj-ligne-annulee' : ''}" href="#/seance/${encodeURIComponent(x.id)}"><span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.g.name || 'Cours')}</span><span class="ligne__detail">${esc(
      [
        avecJour ? DJ.quand(x.d) : '',
        x.annulee ? 'Annulée' : DJ.pluriel(M.eleves(x.g).length, 'élève'),
        x.lieu,
        x.club && x.club.name
      ]
        .filter(Boolean)
        .join(' · ')
    )}</span>${etiq ? `<span>${etiq}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</a>`;
  };

  /* ---------- ce qu'il reste à faire ---------- */
  /* les séances des trois dernières semaines sans appel, ou sans bilan (la plus récente d'abord) */
  M.enRetard = () => {
    const auj = DJ.auj(),
      l = M.partout(DJ.plus(auj, -21), DJ.plus(auj, -1))
        .filter(x => !x.annulee && M.eleves(x.g).length)
        .reverse();
    return {
      appels: l.filter(x => !M.appelFait(x)),
      bilans: l.filter(x => M.appelFait(x) && !(x.s && x.s.recap))
    };
  };
  const ligneRetard = (x, quoi) =>
    B.ligne({
      href: '#/seance/' + encodeURIComponent(x.id),
      gauche: B.vignette(quoi === 'bilans' ? 'crayon' : 'pointage'),
      titre: `${quoi === 'bilans' ? 'Bilan' : 'Appel'} · ${x.g.name || 'Cours'}`,
      detail: [`Séance du ${B.jour(x.d)} ${DJ.date(x.d).getDate()}`, x.club && x.club.name].filter(Boolean).join(', ')
    });
  /* une ligne pour tous les bilans, une pour tous les appels : une seule séance s'ouvre, plusieurs se choisissent */
  const resume = r =>
    [
      ['bilans', 'crayon', 'Bilan à écrire', 'Bilans à écrire'],
      ['appels', 'pointage', 'Appel à faire', 'Appels à faire']
    ]
      .filter(([q]) => r[q].length)
      .map(([q, picto, un, plusieurs]) => {
        const l = r[q],
          noms = [...new Set(l.map(x => x.g.name || 'Cours'))];
        return B.ligne({
          ...(l.length > 1
            ? { attrs: `data-a="enRetard" data-id="${q}"` }
            : { href: '#/seance/' + encodeURIComponent(l[0].id) }),
          gauche: B.vignette(picto),
          titre: l.length > 1 ? plusieurs : un,
          detail: noms.slice(0, 3).join(', ') + (noms.length > 3 ? '…' : ''),
          fin: `<span class="nombre">${l.length}</span>`
        });
      })
      .join('');
  DJ.A.enRetard = d => {
    const r = M.enRetard(),
      blocs = [
        ['bilans', 'Bilans à écrire'],
        ['appels', 'Appels à faire']
      ].filter(([q]) => r[q].length && (!d.id || d.id === q));
    DJ.panneau(
      blocs.length === 1 ? blocs[0][1] : 'À faire',
      blocs
        .map(
          ([q, nom]) =>
            (blocs.length > 1 ? `<h3 class="dj-sous-titre">${nom}</h3>` : '') +
            `<div class="liste" data-fermer-lien>${r[q].map(x => ligneRetard(x, q)).join('')}</div>`
        )
        .join('') || DJ.etat('cocher', 'Rien en retard', 'Appels et bilans sont à jour.', '', 'reussi'),
      '',
      { sous: 'Sur les trois dernières semaines' }
    );
  };
  document.addEventListener('click', ev => {
    if (ev.target.closest('#dj-panneau [data-fermer-lien] a')) DJ.fermerPanneau();
  });
  /* séances et heures d'un mois */
  M.mois = (an, mois) => {
    const du = `${an}-${String(mois + 1).padStart(2, '0')}-01`,
      au = DJ.plus(DJ.iso(new Date(an, mois + 1, 1, 12)), -1),
      l = M.partout(du, au).filter(x => !x.annulee);
    return { n: l.length, min: l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0) };
  };

  /* ---------- l'écran ---------- */
  function duJour() {
    const auj = DJ.auj();
    return M.partout(auj, auj);
  }
  const bientot = () => {
    const auj = DJ.auj();
    return M.partout(DJ.plus(auj, 1), DJ.plus(auj, 60)).filter(x => !x.annulee);
  };
  const ajouter = () => B.principal('plus', 'Ajouter une séance', 'data-a="nouveau"');
  const auClub = d => {
    const l = M.tournois(d);
    return l.length
      ? `<section><h2 class="dj-section">Au club</h2><div class="liste">${l.map(DJ.ligneTournoi).join('')}</div></section>`
      : '';
  };
  const rien = () =>
    `<div class="carte">${DJ.etat('agenda', 'Pas encore de cours', 'Pose ton premier cours : il apparaîtra ici avec l’appel.', `<button class="bouton bouton--principal" type="button" data-a="nouveau">${P('plus')}<span class="bouton__nom">Nouveau cours</span></button>`)}</div>`;
  const aJour = () =>
    `<div class="carte">${DJ.etat('cocher', 'Rien en retard', 'Appels et bilans sont à jour.', '', 'reussi')}</div>`;
  /* le prochain cours, en grand */
  const grand = x => {
    const l = M.eleves(x.g);
    return `<section class="dj-fonce dj-grand" aria-label="Prochain cours"><p class="dj-grand__sur">Prochain cours, ${esc(B.quand(x.d))}</p><h2 class="dj-grand__quand">${esc(B.jourHeure(x))}</h2><div class="dj-grand__qui">${DJ.avatar(l.length === 1 ? M.nom(l[0]) : x.g.name || 'Cours')}<span><b>${esc(x.g.name || 'Cours')}</b><span>${esc([l.length === 1 ? x.g.sport : DJ.pluriel(l.length, 'élève'), x.dur, x.lieu, x.club && x.club.name, M.rang(x)].filter(Boolean).join(', '))}</span></span></div>${B.principalLien('crayon', 'Préparer la séance', '#/seance/' + encodeURIComponent(x.id))}</section>`;
  };
  const chiffres = () => {
    const d = DJ.date(DJ.auj()),
      m = d.getMonth(),
      ce = M.mois(d.getFullYear(), m),
      avant = M.mois(m ? d.getFullYear() : d.getFullYear() - 1, (m + 11) % 12),
      nom = DJ.MOIS[(m + 11) % 12];
    return { m, ce, avant, nom };
  };
  const cours = n => DJ.pluriel(n, 'cours', 'cours');
  /* « 11 cours la semaine prochaine » : la semaine du premier des cours qui suivent */
  const combien = l => {
    const du = DJ.lundi(l[0].d),
      ici = DJ.lundi(DJ.auj()),
      n = l.filter(x => x.d >= du && x.d <= DJ.plus(du, 6)).length;
    return du === ici ? `${cours(n)} d’ici dimanche` : du === DJ.plus(ici, 7) ? `${cours(n)} la semaine prochaine` : '';
  };
  const versTableau = () =>
    `<div class="liste repertoire__bloc">${B.ligne({ href: '#/tableau', gauche: B.vignette('tableau'), titre: 'Mon tableau', detail: DJ.fichesTableau ? DJ.fichesTableau() : 'Tes fiches et celles du club' })}</div>`;

  function vueA() {
    const jour = duJour(),
      suite = bientot(),
      r = M.enRetard(),
      n = r.appels.length + r.bilans.length,
      { m, ce, avant, nom } = chiffres(),
      ensuite = jour.length ? suite : suite.slice(1),
      ecart = (x, y, u) =>
        x === y ? `Autant qu’en ${nom}` : `${Math.abs(x - y)}${u} de ${x > y ? 'plus' : 'moins'} qu’en ${nom}`,
      h = x => Math.round(x.min / 60);
    const tete = jour.length
      ? `<div class="dj-pile-seances">${jour.map(DJ.carteDuJour).join('')}</div>`
      : suite.length
        ? grand(suite[0])
        : rien();
    const faire = n ? B.bloc('À faire', String(n), resume(r)) : suite.length || jour.length ? aJour() : '';
    const apres = ensuite.length
      ? B.bloc(
          'Ensuite',
          combien(ensuite),
          ensuite
            .slice(0, 5)
            .map(x => B.seance(x, B.jourCourt(x.d) + ' ' + DJ.date(x.d).getDate()))
            .join('')
        )
      : '';
    const mois = `<section><h2 class="dj-section">${DJ.maj(DJ.MOIS[m])}</h2>${B.tuiles(B.tuile('Séances', String(ce.n), ecart(ce.n, avant.n, '')) + B.tuile('Heures', String(h(ce)), ecart(h(ce), h(avant), ' h')))}</section>`;
    const club = auClub(DJ.auj());
    return B.grand()
      ? `<div class="colonnes dj-jour"><div>${B.page(tete + club + apres)}</div><aside>${B.page(faire + mois + versTableau())}</aside></div>`
      : B.page(tete + faire + club + apres + mois + versTableau());
  }
  /* le jour qui compte : aujourd'hui s'il y a cours, sinon le prochain */
  const blocJour = () => {
    const auj = duJour(),
      suite = bientot(),
      d = auj.length ? DJ.auj() : suite.length ? suite[0].d : '',
      l = auj.length ? auj : suite.filter(x => x.d === d);
    return d
      ? B.bloc(
          auj.length ? 'Aujourd’hui' : DJ.jourLong(d),
          cours(l.filter(x => !x.annulee).length),
          l.map(x => B.seance(x, x.dur)).join('')
        )
      : rien();
  };
  function vueB() {
    const r = M.enRetard(),
      lignes = r.bilans.map(x => ligneRetard(x, 'bilans')).concat(r.appels.map(x => ligneRetard(x, 'appels'))),
      faire = lignes.length ? B.bloc('À faire', String(lignes.length), lignes.join('')) : aJour(),
      reste = blocJour() + auClub(DJ.auj()) + ajouter();
    return B.grand()
      ? `<div class="colonnes dj-jour"><div>${B.page(faire)}</div><aside>${B.page(reste)}</aside></div>`
      : B.page(faire + reste);
  }
  function vueC() {
    const auj = DJ.auj(),
      ici = DJ.lundi(auj),
      tout = M.partout(ici, DJ.plus(ici, 13)).filter(x => !x.annulee),
      cette = tout.some(x => x.d >= auj && x.d <= DJ.plus(ici, 6)),
      du = cette || !tout.some(x => x.d > DJ.plus(ici, 6)) ? ici : DJ.plus(ici, 7),
      jours = [0, 1, 2, 3, 4, 5, 6].map(i => DJ.plus(du, i)),
      l = tout.filter(x => jours.includes(x.d)),
      depart = l.find(x => x.d >= auj),
      touche = jours.includes(S.touche) ? S.touche : depart ? depart.d : jours.includes(auj) ? auj : du,
      ceJour = M.partout(touche, touche),
      r = M.enRetard(),
      { m, ce } = chiffres();
    const bande = `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${du === ici ? 'Cette semaine' : 'La semaine prochaine'}</h2><span>${cours(l.length)}</span></div><div class="dj-sept" role="group" aria-label="Choisir un jour">${jours
      .map(d => {
        const n = l.filter(x => x.d === d).length;
        return `<button type="button" data-a="jourTouche" data-id="${d}" aria-pressed="${d === touche}"${d === auj ? ' aria-current="date"' : ''} aria-label="${esc(DJ.jourLong(d))}, ${n ? cours(n) : 'pas de cours'}"><span>${DJ.maj(B.jour(d))[0]}</span><i>${DJ.date(d).getDate()}</i><b>${n || '–'}</b></button>`;
      })
      .join('')}</div></section>`;
    const detail = ceJour.length
      ? `<div class="liste repertoire__bloc">${ceJour.map(x => B.seance(x, x.dur)).join('')}</div>`
      : `<p class="dj-libre">${esc(DJ.jourLong(touche))} : pas de cours.</p>`;
    const n = r.appels.length + r.bilans.length,
      tuiles = B.tuiles(
        B.tuile(
          'À faire',
          String(n),
          n
            ? [
                r.bilans.length && DJ.pluriel(r.bilans.length, 'bilan'),
                r.appels.length && DJ.pluriel(r.appels.length, 'appel')
              ]
                .filter(Boolean)
                .join(', ')
            : 'Tout est à jour',
          { fonce: true, attrs: 'data-a="enRetard" data-id=""' }
        ) +
          B.tuile(`En ${DJ.MOIS[m]}`, String(ce.n), `${ce.n > 1 ? 'séances' : 'séance'}, ${Math.round(ce.min / 60)} h`)
      ),
      club = auClub(touche);
    return B.grand()
      ? `<div class="colonnes dj-jour"><div>${B.page(bande + detail + club)}</div><aside>${B.page(tuiles + ajouter())}</aside></div>`
      : B.page(bande + detail + club + tuiles + ajouter());
  }
  DJ.A.jourTouche = d => {
    S.touche = d.id;
    DJ.redessiner();
  };
  DJ.ECRANS.aujourdhui = {
    outilsTel: true,
    outils: () =>
      DJ.large()
        ? `<a class="bouton bouton--surface" href="#/tableau">${P('tableau')}<span class="bouton__nom">Mon tableau</span></a>${DJ.boutonAffichage('aujourdhui')}`
        : `<button class="bouton-picto dj-plus-tel" type="button" data-a="nouveau" aria-label="Nouveau">${P('plus')}</button>${DJ.boutonAffichage('aujourdhui')}`,
    titre: () => {
      const l = duJour().filter(x => !x.annulee),
        min = l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
      return [
        B.grand() ? DJ.jourLong(DJ.auj()) : DJ.jourCourt(DJ.auj()),
        l.length ? `${DJ.pluriel(l.length, 'séance')} · ${DJ.duree(min)}` : 'Pas de cours aujourd’hui'
      ];
    },
    corps: () => ({ a: vueA, b: vueB, c: vueC })[DJ.affichage('aujourdhui')]()
  };

  /* ---------- gestes ---------- */
  document.addEventListener('choix', async ev => {
    const g = ev.target.closest('[data-choix="presence"]');
    if (!g) return;
    if (g.dataset.club) await D.ouvrirClub(g.dataset.club);
    const x = M.trouver(g.dataset.id);
    if (!x) return;
    M.marquer(x, g.dataset.k, ev.detail.valeur === 'absent' ? 'A' : 'P');
  });
  DJ.A.annuler = async d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const ok = await DJ.confirmer({
      titre: 'Annuler la séance ?',
      texte: `${x.g.name}, ${DJ.quand(x.d).toLowerCase()} à ${x.h}. Tu pourras la rétablir.`,
      oui: 'Annuler la séance',
      non: 'Garder la séance',
      danger: true
    });
    if (!ok) return;
    D.modifier(M.coll(x.g), x.g.id, g => {
      g.cancel = (g.cancel || []).filter(c => c !== x.d).concat(x.d);
    });
    window.Socle.message({
      etat: 'reussi',
      titre: 'Séance annulée',
      action: { nom: 'Annuler', faire: h => (DJ.A.retablir({ id: x.id }), h.fermer()) }
    });
  };
  DJ.A.retablir = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    D.modifier(M.coll(x.g), x.g.id, g => {
      g.cancel = (g.cancel || []).filter(c => c !== x.d);
      if (!g.cancel.length) delete g.cancel;
    });
  };
  DJ.A.bilan = d => DJ.aller('seance', d.id);
})();
