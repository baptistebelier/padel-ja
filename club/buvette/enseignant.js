/* Nouvelle /Buvette — buvette/enseignant.js : la fiche d'un enseignant (Figma 157:1526).
   A l'affiche, B réserver en trois gestes, C « vous deux ». Ce qu'il a publié depuis /Dojo vient de member.pro. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    F = window.FicheProf,
    R = window.REGLES,
    esc = BV.esc,
    // ce qui est choisi sur la fiche : la formule, le jour, l'heure
    S = { k: '', f: '', d: '', t: '' };

  const prenom = o => BV.prenom(M.nom(o.k));
  const affiche = (o, centre) =>
    F.affiche({
      nom: M.nom(o.k),
      photo: M.photo(o.k),
      initiales: BV.initiales(M.nom(o.k)),
      sous: centre
        ? [M.niveau(o.k), o.pro.since && 'depuis ' + o.pro.since].filter(Boolean).join(', ')
        : F.phrase(o.pro),
      centre
    });
  const reserver = o =>
    `<a class="bouton bouton--principal bouton--plein" href="#/reserver/${esc(o.k)}">${P('agenda')}<span class="bouton__nom">Réserver un cours</span></a>`;
  const presentation = o => {
    const txt = o.pro.bio || o.m.bio,
      p = F.puces(F.sports(o.pro));
    return txt || p ? B.texte(txt, p) : '';
  };
  const chiffres = o =>
    B.tuiles(
      [
        o.m.pl && B.tuile({ valeur: String(o.m.pl), detail: 'Padel' }),
        o.m.r && o.m.r !== 'NC' && B.tuile({ valeur: BV.net(o.m.r), detail: 'Tennis' }),
        F.ans(o.pro) && B.tuile({ valeur: BV.pluriel(F.ans(o.pro), 'an'), detail: 'De cours' })
      ],
      ' bv-tuiles--trois bv-tuiles--prof'
    );

  /* ---------- tarifs ---------- */
  const detailTarif = f =>
    [
      f.duree ? BV.duree(+f.duree) : '',
      f.seances ? BV.pluriel(+f.seances, 'séance') : '',
      +f.joueurs > 1 && f.par === 'personne' ? 'par joueur' : ''
    ]
      .filter(Boolean)
      .join(', ');
  const tarifs = o => {
    const lignes = String(o.pro.tarifs || '')
      .split('\n')
      .map(x => x.trim())
      .filter(Boolean);
    return B.groupe(
      'Tarifs',
      o.tarifs.length
        ? B.tuiles(
            o.tarifs.map((f, i) =>
              B.tuile({ valeur: BV.euros(f.prix), nom: BV.net(f.nom) || 'Cours', detail: detailTarif(f), fonce: !i })
            ),
            ' bv-tuiles--tarifs'
          )
        : o.attente
          ? window.Socle.roue('Chargement des tarifs')
          : lignes.length
            ? BV.liste(lignes.map(x => BV.ligne({ titre: x })))
            : '<p class="bv-libre">Demande-lui ses tarifs : ils ne sont pas publiés.</p>'
    );
  };

  /* ---------- ses places : les jours, puis les heures ---------- */
  const offre = o => {
    if (S.k !== o.k) Object.assign(S, { k: o.k, f: '', d: '', t: '' });
    const p = BV.placesLibres(o.k, S.f),
      jours = p.jours.slice(0, 6),
      j = jours.find(x => x.d === S.d && x.l.length) || p.jours.find(x => x.l.length);
    // rien dans les six prochains jours : on part du premier jour libre
    const vus = !j || jours.includes(j) ? jours : p.jours.slice(p.jours.indexOf(j), p.jours.indexOf(j) + 6);
    return { ...p, vus, j, t: j && j.l.includes(+S.t) && S.t !== '' ? +S.t : null };
  };
  const semaine = p =>
    `<div class="bv-jours-libres" role="group" aria-label="Le jour">${p.vus
      .map(x => {
        const d = BV.date(x.d),
          n = x.l.length;
        return `<button type="button" data-a="profJour" data-d="${x.d}" aria-pressed="${!!p.j && x.d === p.j.d}"${n ? '' : ' disabled'} aria-label="${esc(BV.jourLong(x.d))}, ${n ? BV.pluriel(n, 'heure libre', 'heures libres') : 'complet'}"><span>${BV.maj(BV.JOURS[d.getDay()].slice(0, 3))}.</span><b>${d.getDate()}</b><span>${n ? Math.max(1, Math.floor(x.libre / 60)) + ' h' : '–'}</span></button>`;
      })
      .join('')}</div>`;
  const heure = m => esc(B.heure(BV.heure(m)));
  const rienDeLibre = p =>
    `<p class="bv-libre">${p.attente ? 'On cherche ses heures libres…' : 'Pas d’heure ouverte à la réservation pour l’instant.'}</p>`;
  const places = o => {
    const p = offre(o);
    return B.groupe(
      'Ses prochaines places',
      p.j
        ? `<div class="carte pile">${semaine(p)}<div class="bv-heures">${p.j.l
            .slice(0, 6)
            .map(
              m =>
                `<button type="button" data-a="resaAller" data-k="${esc(o.k)}" data-d="${p.j.d}" data-t="${m}">${heure(m)}</button>`
            )
            .join('')}</div></div>`
        : rienDeLibre(p)
    );
  };

  /* ---------- ce qu'il propose, ses groupes ---------- */
  const enCeMoment = o => {
    const l = M.publications()
      .filter(
        p =>
          (p.by === o.k || p.wr === o.k || p.coach === o.k) &&
          !p.play &&
          (p.nv || p.kind === 'event') &&
          (p.nv ? BV.MUR.seances(p).length : M.finDe(p) >= BV.auj())
      )
      .slice(0, 4);
    return B.bloc(`Avec ${prenom(o)} en ce moment`, [
      ...l.map(p => {
        const d = p.nv ? (BV.MUR.seances(p)[0] || {}).d : p.d;
        return BV.ligne({
          href: BV.lienPub(p),
          ...(d ? { avant: BV.pastilleJour(d) } : { picto: M.sorte(p)[0] }),
          titre: M.titre(p),
          detail: M.sorte(p)[1],
          fin: p.price ? B.puce(BV.net(p.price)) : ''
        });
      }),
      ...o.groupes.map(g =>
        BV.ligne({
          picto: 'groupe',
          titre: BV.net(g.name) || 'Groupe',
          detail: [BV.maj(BV.JOURS[g.day] || ''), B.heure(R.hAt(g, BV.auj()))].filter(Boolean).join(', '),
          fin: M.membres(g).some(M.estMien)
            ? B.puce(M.membres(g).includes(D.moi) ? 'Ton cours' : 'Ta famille', 'oui')
            : ''
        })
      )
    ]);
  };
  const contact = o => {
    const c = o.pro,
      web = F.web(c.web),
      book = F.web(c.book),
      tel = String(c.tel || '').replace(/[^\d+]/g, ''),
      mail = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c.mail || '') ? c.mail : '';
    return B.bloc('Contact', [
      o.ecrire &&
        BV.ligne({
          href: '#/conversation/' + encodeURIComponent('s:' + o.ecrire),
          picto: 'message',
          titre: 'Lui écrire',
          detail: 'Dans l’appli'
        }),
      tel && BV.ligne({ href: 'tel:' + tel, picto: 'telephone', titre: 'L’appeler', detail: c.tel }),
      mail && BV.ligne({ href: 'mailto:' + mail, picto: 'envoyer', titre: 'Son e-mail', detail: mail }),
      web && BV.ligne({ href: web, picto: 'lien', titre: 'Son site', detail: web.replace(/^https?:\/\//, '') }),
      book && BV.ligne({ href: book, picto: 'agenda', titre: 'Sa page de réservation', detail: 'S’ouvre à part' })
    ]);
  };

  /* ---------- B : réserver sans quitter la fiche ---------- */
  const etape = (nom, fait, corps) =>
    `<section class="bv-etape"><h2 class="bv-section"><span class="bv-etape__fait"${fait ? ' data-ok' : ''}>${fait ? P('cocher') : ''}</span>${nom}</h2>${corps}</section>`;
  const enTroisGestes = o => {
    const p = offre(o),
      f = p.f;
    if (!f)
      return B.fiche({
        gauche: `${affiche(o)}${B.groupe('Réserver', rienDeLibre(p))}${tarifs(o)}`,
        droite: `${presentation(o)}${enCeMoment(o)}${contact(o)}`
      });
    const quand = p.j && p.t != null ? `${BV.JOURS[BV.date(p.j.d).getDay()]} ${B.heure(BV.heure(p.t))}` : '';
    return B.fiche({
      gauche: `<button class="carte bv-prof-court" type="button" data-a="choisirAffichage" data-page="enseignant" data-v="a">${BV.visage(o.k)}<span class="ligne__textes"><span class="ligne__titre">${esc(o.pro.dip || M.nom(o.k))}</span><span class="ligne__detail">${esc(o.pro.since ? 'Enseigne depuis ' + o.pro.since : M.niveau(o.k) || 'Enseignant')}</span></span>${P('droite')}</button>${etape(
        'Quel cours ?',
        true,
        B.tuiles(
          p.formules.map(x =>
            B.tuile({
              a: 'profFormule',
              attr: `data-v="${esc(x.id)}" aria-pressed="${x === f}"`,
              fonce: x === f,
              valeur: BV.euros(x.prix),
              nom: BV.net(x.nom) || 'Cours',
              detail: detailTarif(x)
            })
          ),
          ' bv-tuiles--tarifs'
        )
      )}${
        p.j
          ? etape('Quel jour ?', true, `<div class="carte">${semaine(p)}</div>`) +
            etape(
              'Quelle heure ?',
              p.t != null,
              `<div class="carte bv-heures">${p.j.l.map(m => `<button type="button" data-a="profHeure" data-v="${m}" aria-pressed="${m === p.t}">${heure(m)}</button>`).join('')}</div>`
            )
          : rienDeLibre(p)
      }`,
      droite: BV.grand() ? `${presentation(o)}${enCeMoment(o)}${contact(o)}` : '',
      bas: p.j
        ? `<button class="bouton bouton--principal bouton--plein" type="button" data-a="resaDirect" data-k="${esc(o.k)}" data-f="${esc(f.id)}" data-d="${p.j.d}" data-t="${p.t == null ? '' : p.t}"${p.t == null ? ' disabled' : ''}>${P(p.t == null ? 'horloge' : 'cocher')}<span class="bouton__nom">${p.t == null ? 'Choisis une heure' : esc(`${f.joueurs > 1 ? 'Proposer' : 'Réserver'}, ${quand}, ${BV.euros(f.prix)}`)}</span></button>`
        : '',
      ou: 'gauche'
    });
  };
  BV.A.profFormule = d => {
    Object.assign(S, { f: d.v, t: '' });
    BV.redessiner();
  };
  BV.A.profJour = d => {
    Object.assign(S, { d: d.d, t: '' });
    BV.redessiner();
  };
  BV.A.profHeure = d => {
    S.t = d.v;
    BV.redessiner();
  };

  /* ---------- C : vous deux ---------- */
  const ensemble = o => {
    const x = M.prochaines().find(y => y.coach === o.k),
      pour = (x && x.k) || o.ecrire || D.moi,
      mien = pour === D.moi,
      obj = BV.mesCours.objectifs(pour)[0],
      mot = M.suivi(pour)
        .filter(s => s.by === o.k && s.txt)
        .pop(),
      v = x && M.reponse(x.g, x.d, x.k);
    return `${B.groupe(
      mien ? 'Ton prochain cours' : `Le prochain cours de ${BV.prenom(M.nom(pour))}`,
      x
        ? BV.liste([
            BV.ligne({
              href: '#/seance/' + encodeURIComponent(x.id + '|' + x.k),
              avant: BV.pastilleJour(x.d),
              titre: BV.net(x.g.name) || 'Cours',
              detail: [B.jourHeure(x.d, x.h), x.lieu].filter(Boolean).join(', '),
              fin: v ? B.puce(v === 'ok' ? 'Je viens' : 'Absent', v === 'ok' ? 'oui' : '') : ''
            })
          ])
        : '<p class="bv-libre">Pas encore de cours prévu ensemble.</p>'
    )}${obj ? B.groupe(mien ? 'Ton objectif' : 'Son objectif', `<a class="carte bv-objectif" href="#/suivi/${esc(pour)}"><b>${esc(obj.nom)}</b><span>${obj.ok} sur ${obj.total}</span>${B.barre('Exercices acquis', obj.ok, obj.total)}</a>`) : ''}${mot ? B.groupe('Son dernier mot', `<div class="carte pile"><p class="t-corps">${BV.texte(mot.txt)}</p><p class="t-petit t-second">${esc(BV.quand(BV.iso(new Date(mot.at))))}</p></div>`) : ''}${B.bloc(
      '',
      [
        BV.ligne({ href: '#/suivi/' + pour, picto: 'cours', titre: mien ? 'Mon suivi complet' : 'Son suivi complet' }),
        o.ecrire && BV.ligne({ a: 'envoyerVideo', id: o.ecrire, picto: 'jouer', titre: 'Lui envoyer une vidéo' })
      ]
    )}`;
  };
  const ONGLETS = [
    ['ensemble', 'Ensemble'],
    ['tarifs', 'Tarifs'],
    ['apropos', 'À propos']
  ];
  BV.VUES.enseignant = {
    a: o =>
      B.fiche({
        gauche: `${affiche(o)}${chiffres(o)}${presentation(o)}${places(o)}${tarifs(o)}`,
        droite: `${enCeMoment(o)}${contact(o)}`,
        bas: reserver(o),
        ou: 'gauche'
      }),
    b: enTroisGestes,
    c: o => {
      const v = ONGLETS.some(x => x[0] === BV.F.prof) ? BV.F.prof : 'ensemble';
      return B.fiche({
        gauche: `${affiche(o, true)}${BV.onglets('prof', ONGLETS, v)}${
          v === 'tarifs'
            ? tarifs(o) + places(o)
            : v === 'apropos'
              ? (F.phrase(o.pro) ? `<p class="bv-libre bv-dit">${esc(F.phrase(o.pro))}</p>` : '') +
                presentation(o) +
                contact(o)
              : ensemble(o)
        }`,
        droite: enCeMoment(o),
        bas: reserver(o),
        ou: 'gauche'
      });
    }
  };
})();
