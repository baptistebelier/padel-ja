/* Nouvelle /Buvette — buvette/vues-cours.js : les trois affichages de Mes cours et de Réserver un cours. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    C = BV.mesCours,
    esc = BV.esc;

  /* ================= Mes cours ================= */
  const versSeance = x => '#/seance/' + encodeURIComponent(x.id + '|' + x.k);
  const seance = x => {
    const r = M.reponse(x.g, x.d, x.k);
    return BV.ligne({
      href: versSeance(x),
      avant: BV.pastilleJour(x.d),
      titre: BV.net(x.g.name) || 'Cours',
      detail: [BV.maj(BV.JOURS[BV.date(x.d).getDay()]) + ', ' + B.heure(x.h), M.nom(x.coach)].join(' · '),
      chevron: false,
      fin:
        r === 'no'
          ? B.puce('Absent')
          : r
            ? B.puce('Tu viens', 'oui')
            : M.attentes().some(y => y.href === versSeance(x))
              ? B.puce('Tu viens ?', 'repondre')
              : ''
    });
  };
  const reserver = () =>
    `<a class="bouton bouton--principal bouton--plein" href="#/reserver">${P('plus')}<span class="bouton__nom">Réserver un cours</span></a>`;
  const objectif = o =>
    `<a class="ligne" href="#/suivi">${`<span class="bv-case">${P('etoile')}</span>`}<span class="ligne__textes"><span class="ligne__titre">${esc(o.nom)}</span><span class="ligne__detail">${o.ok} exercice${o.ok > 1 ? 's' : ''} acquis sur ${o.total}</span><span class="tri-barre" aria-hidden="true"><i style="width:${o.total ? Math.round((100 * o.ok) / o.total) : 0}%"></i></span></span>${P('droite', 'ligne__chevron')}</a>`;
  /* ce qui ne dépend pas de l'affichage : enfants, programme, stages, enseignants */
  const suite = () =>
    B.groupe('Mes enfants', M.enfants().map(C.enfant).join('')) +
    B.bloc(
      'Ma saison',
      M.saisons().map(r =>
        BV.ligne({
          href: '#/saison/' + r.id,
          picto: 'agenda',
          titre: BV.net(r.pub.titre) || 'Programme de la saison',
          detail: M.nom(r.to !== D.moi ? r.to : r.coach || r.by),
          fin: r.etat === 'propose' ? B.puce('À valider', 'repondre') : ''
        })
      )
    ) +
    B.bloc('Stages', C.stages()) +
    B.bloc('Les enseignants', C.profs().map(C.ligneProf));
  const rien = () => BV.etat('cours', 'Pas encore de cours', 'Réserve une séance avec un enseignant du club.', '');
  V.cours = {
    a: () => {
      const moi = M.prochaines(D.moi),
        obj = C.objectifs(D.moi),
        bil = C.bilans(D.moi, 1),
        pack = C.formules(D.moi);
      return B.page(
        `${moi[0] ? BV.carteSeance(moi[0]) : rien()}${pack}${reserver()}${B.bloc('Ensuite', moi.slice(1, 5).map(seance))}`,
        B.bloc(
          'Mon suivi',
          obj.map(objectif).concat(
            bil,
            obj.length || bil.length
              ? BV.ligne({
                  href: '#/suivi',
                  picto: 'statistiques',
                  titre: 'Tout mon suivi',
                  detail: 'Objectifs, bilans et présences'
                })
              : ''
          )
        ) + suite()
      );
    },
    b: () => {
      const moi = M.prochaines(D.moi),
        [o, ...autres] = C.objectifs(D.moi),
        s = M.suivi(D.moi)
          .filter(x => x.k === 'bilan')
          .pop();
      return B.page(
        `${
          o
            ? B.fonce({
                href: '#/suivi',
                sur: 'Ton objectif',
                quand: o.nom,
                suite: `<div class="bv-fonce__barre">${B.barre(o.nom, o.ok, o.total)}</div><ul class="bv-fonce__liste">${o.comps.map(c => `<li${c.ok ? ' data-ok' : ''}>${P(c.ok ? 'cocher' : 'horloge')}<span>${esc(c.nom)}</span><span>${c.ok ? 'Acquis' : 'En cours'}</span></li>`).join('')}</ul>`
              })
            : BV.etat('etoile', 'Pas encore d’objectif', 'Ton enseignant le choisira avec toi pendant un cours.')
        }${reserver()}${
          s
            ? B.groupe(
                'Le mot de ' + BV.prenom(M.nom(s.by)),
                `<div class="carte pile"><p class="t-corps">${BV.texte(BV.net(s.txt).slice(0, 220) + (BV.net(s.txt).length > 220 ? '…' : ''))}</p><div class="bv-boutons"><span class="t-petit t-second">${esc(BV.depuis(s.at))}</span>${BV.bouton('Lire en entier', 'lireBilan', { id: s.id, genre: 'discret' })}</div></div>`
              )
            : ''
        }${B.bloc('Aussi en cours', autres.map(objectif))}`,
        `${B.bloc('Prochain cours', moi.slice(0, 3).map(seance))}${B.groupe('Ma formule', C.formules(D.moi))}${suite()}`
      );
    },
    c: () => {
      const a = BV.auj(),
        moi = M.prochaines(D.moi),
        faites = M.seances(BV.plus(a, -90), a, D.moi)
          .filter(x => !M.aVenir(x) && !x.annulee && x.coach !== D.moi)
          .reverse();
      return B.page(
        `${C.formules(D.moi)}${reserver()}${B.bloc('À venir', moi.slice(0, 8).map(seance)) || rien()}`,
        `${B.bloc(
          'Déjà faites',
          faites.slice(0, 8).map(x => {
            const pres = ((x.s || {}).pres || {})[D.moi];
            return BV.ligne({
              href: versSeance(x),
              avant: BV.pastilleJour(x.d),
              titre: BV.net((x.s || {}).theme) || BV.net(x.g.name) || 'Cours',
              detail: M.nom(x.coach),
              chevron: false,
              fin: pres ? B.puce(pres === 'P' ? 'Présent' : pres === 'E' ? 'Excusé' : 'Absent') : ''
            });
          }),
          { detail: faites.length > 8 ? `${faites.length} en trois mois` : '' }
        )}${B.bloc('Mon suivi', [BV.ligne({ href: '#/suivi', picto: 'statistiques', titre: 'Tout mon suivi', detail: 'Objectifs, bilans et présences' })])}${suite()}`
      );
    }
  };

  /* ================= Réserver ================= o : ce que reserver.js a déjà lu et trié ================= */
  const profs = o =>
    `<div class="bv-profs" role="group" aria-label="Enseignant">${o.profs.map(k => `<button class="bv-prof" type="button" data-a="resa" data-n="k" data-v="${esc(k)}" aria-pressed="${k === o.k}">${BV.visage(k)}<span>${esc(BV.prenom(M.nom(k)))}</span>${k === o.k ? P('cocher') : ''}</button>`).join('')}</div>`;
  V.reserver = { profs };
  const formules = o =>
    o.formules.length > 3
      ? B.bloc(
          'Quel cours',
          o.formules.map(f => ligneFormule(f, o))
        )
      : `<div class="segments" role="radiogroup" aria-label="Formule" style="--n:${o.formules.length};--i:${o.formules.indexOf(o.f)}">${o.formules
          .map(
            f =>
              `<button class="segment" type="button" role="radio" aria-checked="${f === o.f}" data-a="resa" data-n="f" data-v="${esc(f.id)}">${esc(f.joueurs > 1 ? `À ${f.joueurs}` : 'Individuel')}, ${esc(BV.duree(+f.duree))}</button>`
          )
          .join(
            ''
          )}</div><p class="t-petit t-second">${esc(`${BV.net(o.f.nom)}, ${o.prix}${o.f.joueurs > 1 ? '. Les joueurs de ton niveau sont prévenus.' : ''}`)}</p>`;
  const ligneFormule = (f, o) =>
    `<button class="ligne" type="button" data-a="resa" data-n="f" data-v="${esc(f.id)}"${f === o.f ? ' aria-selected="true"' : ''} aria-pressed="${f === o.f}"><span class="ligne__textes"><span class="ligne__titre">${BV.t(f.nom)}</span><span class="ligne__detail">${esc([BV.duree(+f.duree), f.joueurs > 1 ? `${f.joueurs} joueurs` : ''].filter(Boolean).join(', '))}</span></span><span class="tri-fin"><b>${esc(BV.euros(f.prix))}</b></span></button>`;
  /* le créneau choisi, prêt à réserver */
  const recap = o =>
    o.t == null
      ? ''
      : `<div class="carte pile"><p class="t-corps-fort">${esc(BV.quand(o.d))} à ${esc(BV.heure(o.t))} avec ${esc(M.nom(o.k))}</p><p class="t-petit t-second">${esc(BV.net(o.f.nom))}, ${esc(o.prix)}. Annulation gratuite jusqu’à 24 h avant.</p>${BV.bouton(o.f.joueurs > 1 ? 'Proposer ce cours' : 'Réserver ce cours', 'resaSuite', { genre: 'principal', plein: true })}</div>`;
  const creneau = (d, m, o, libelle) =>
    `<button class="creneau" type="button" data-a="resaCreneau" data-d="${d}" data-t="${m}" aria-pressed="${o.t === m && o.d === d}" aria-label="${esc(`${BV.jourLong(d)} à ${BV.heure(m)}`)}">${esc(libelle || BV.heure(m))}</button>`;
  const pris = o =>
    o.pris
      .slice(0, 6)
      .map(
        p =>
          `<div class="carte bv-reponse"><span class="ligne__textes"><span class="ligne__titre">${esc(BV.heure(p.du))} – ${esc(BV.heure(p.au))}</span><span class="ligne__detail">${p.attend ? 'On te prévient si la place se libère' : 'Déjà pris'}</span></span>${BV.bouton(p.attend ? 'Ne plus attendre' : 'Me prévenir', 'resaAttendre', { attr: ` data-d="${o.d}" data-du="${p.du}" data-au="${p.au}"` })}</div>`
      )
      .join('');
  const jours = o =>
    `<div class="bv-jours bv-jours--long carte" role="group" aria-label="Jours">${o.jours
      .map(x => {
        const dt = BV.date(x.d);
        return `<button class="jour-sem" type="button" data-a="resa" data-n="d" data-v="${x.d}" aria-pressed="${x.d === o.d}" aria-label="${esc(BV.jourLong(x.d))}, ${x.l.length ? BV.pluriel(x.l.length, 'créneau', 'créneaux') : 'complet'}"${x.l.length ? ' data-seance' : ''}><span class="jour-sem__nom">${BV.JOURS[dt.getDay()].slice(0, 3)}</span><span class="jour-sem__num">${dt.getDate()}</span></button>`;
      })
      .join('')}</div>`;
  const heures = o => {
    const j = o.jours.find(x => x.d === o.d);
    return j
      ? B.groupe(
          BV.quand(j.d),
          j.l.length
            ? `<div class="bv-heures">${j.l.map(m => creneau(j.d, m, o)).join('')}</div>`
            : `<p class="bv-libre">Complet ce jour-là.</p>${pris(o)}`,
          j.l.length ? `<span>${BV.pluriel(j.l.length, 'heure libre', 'heures libres')}</span>` : ''
        )
      : '';
  };
  Object.assign(V.reserver, {
    a: o => B.page(`${profs(o)}${formules(o)}${jours(o)}`, `${heures(o)}${recap(o)}${o.deja}`),
    b: o => {
      const l = o.jours.flatMap(x => x.l.map(m => ({ d: x.d, m }))),
        // un créneau par demi-journée : sinon la liste répète la même heure tous les quarts
        vus = new Set(),
        suivants = l.filter(x => !vus.has(x.d + (x.m < 780)) && vus.add(x.d + (x.m < 780))),
        p = suivants[0];
      return B.page(
        `${profs(o)}${formules(o)}${
          p
            ? B.fonce({
                sur: `Le plus tôt, ${B.dans(p.d)}`,
                quand: B.jourHeure(p.d, BV.heure(p.m)),
                nom: 'Avec ' + M.nom(o.k),
                detail: `${BV.duree(+o.f.duree)}, ${o.prix}`,
                suite: `<div class="bv-fonce__actions"><button class="bv-sur-fonce bv-sur-fonce--oui" type="button" data-a="resaCreneau" data-suite="1" data-d="${p.d}" data-t="${p.m}">${o.f.joueurs > 1 ? 'Proposer' : 'Réserver'}</button></div>`
              })
            : BV.etat('agenda', 'Pas de place pour l’instant', 'Change de formule ou d’enseignant.')
        }`,
        `${B.bloc(
          'Ensuite',
          suivants.slice(1, 7).map(x =>
            BV.ligne({
              a: 'resaCreneau',
              avant: BV.pastilleJour(x.d),
              titre: B.jourHeure(x.d, BV.heure(x.m)),
              detail: `Jusqu’à ${BV.heure(x.m + +o.f.duree)}`,
              attr: ` data-suite="1" data-d="${x.d}" data-t="${x.m}"`
            })
          )
        )}${B.groupe('Choisir un autre jour', jours(o))}${o.choisi ? heures(o) + recap(o) : ''}${o.deja}`
      );
    },
    c: o => {
      const avec = o.jours.filter(x => x.l.length),
        i = Math.min(o.page * 3, Math.max(0, Math.ceil(avec.length / 3) - 1) * 3),
        trois = avec.slice(i, i + 3);
      return B.page(
        `${profs(o)}${
          o.formules.length > 1
            ? B.bloc(
                'Quel cours',
                o.formules.map(f => ligneFormule(f, o))
              )
            : formules(o)
        }`,
        `${
          trois.length
            ? B.groupe(
                'Où il reste de la place',
                `<div class="bv-table">${trois.map(x => `<div><h3>${esc(B.jour(x.d).replace(/^(\w+\.) (\d+).*/, '$1 $2'))}</h3>${x.l.map(m => creneau(x.d, m, o)).join('')}</div>`).join('')}</div>`,
                avec.length > 3
                  ? `<span class="bv-boutons">${[
                      [-1, 'gauche', 'Jours d’avant', i > 0],
                      [1, 'droite', 'Jours d’après', i + 3 < avec.length]
                    ]
                      .map(
                        ([n, p, nom, ok]) =>
                          `<button class="bouton-picto bouton-picto--plat" type="button" data-a="resaPage" data-v="${n}" aria-label="${nom}"${ok ? '' : ' disabled'}>${P(p)}</button>`
                      )
                      .join('')}</span>`
                  : ''
              )
            : BV.etat('agenda', 'Pas de place pour l’instant', 'Change de formule ou d’enseignant.')
        }${recap(o)}${o.deja}`
      );
    }
  });
})();
