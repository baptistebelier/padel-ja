/* Nouvelle /Buvette — buvette/fiches-cours.js : les trois affichages d'une séance, d'un enseignant et de mon suivi. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    C = BV.mesCours,
    R = window.REGLES,
    esc = BV.esc;
  const versSeance = (x, k) => '#/seance/' + encodeURIComponent(x.id + '|' + (k || x.k));

  /* ================= Séance ================= o : { x, bilan, gens, ouverte, conv } ================= */
  const PUCES = { ok: ['Vient', 'oui'], no: ['Absent'] };
  const etat = (x, k) => M.reponse(x.g, x.d, k);
  const quand = x => `${BV.maj(BV.JOURS[BV.date(x.d).getDay()])}, ${B.heure(x.h)}`;
  const sur = o =>
    o.x.annulee
      ? 'Séance annulée'
      : !M.aVenir(o.x)
        ? `Séance passée, ${B.dans(o.x.d)}`
        : `${o.x.k === D.moi ? 'Ton cours' : 'Le cours de ' + BV.prenom(M.nom(o.x.k))}, ${B.dans(o.x.d)}`;
  const avec = x => ['Avec ' + M.nom(x.coach), x.lieu].filter(Boolean).join(', ');
  const theme = o => {
    const th = BV.net((o.x.s || {}).theme);
    return th ? B.groupe('Le thème', `<p class="bv-libre bv-dit">${esc(th)}</p>`) : '';
  };
  const bilan = o =>
    o.bilan ? B.groupe('Bilan', `<div class="carte pile"><p class="t-corps">${BV.texte(o.bilan.txt)}</p></div>`) : '';
  const groupe = o => {
    const n = o.gens.filter(k => etat(o.x, k) === 'ok').length;
    return B.bloc(
      'Le groupe',
      o.gens.map(k =>
        BV.ligne({
          href: '#/adherent/' + k,
          avant: BV.visage(k),
          titre: k === D.moi ? 'Toi' : M.nom(k),
          chevron: false,
          fin: o.x.annulee ? '' : B.puce(...(PUCES[etat(o.x, k)] || ['Pas de réponse']))
        })
      ),
      { detail: o.x.annulee ? '' : `${n} sur ${o.gens.length} ${n > 1 ? 'viennent' : 'vient'}` }
    );
  };
  const suite = o =>
    B.bloc('Aussi', [
      o.conv
        ? BV.ligne({
            href: '#/conversation/' + encodeURIComponent(o.conv),
            picto: 'message',
            titre: 'Écrire au groupe'
          })
        : '',
      o.x.coach
        ? BV.ligne({
            href: '#/enseignant/' + o.x.coach,
            avant: BV.visage(o.x.coach),
            titre: M.nom(o.x.coach),
            detail: 'Enseignant du cours'
          })
        : ''
    ]);
  const deuxBoutons = o => {
    const x = o.x,
      v = etat(x, x.k),
      b = (val, nom, genre) =>
        BV.bouton(nom, 'presence', {
          id: x.id,
          genre,
          picto: v === val ? 'cocher' : '',
          attr: ` data-k="${esc(x.k)}" data-v="${v === val ? '' : val}" aria-pressed="${v === val}"`
        });
    return `<div class="bv-cote">${b('ok', x.k === D.moi ? 'Je viens' : 'Présent', v === 'no' ? 'surface' : 'principal')}${b('no', 'Absent', 'surface')}</div>`;
  };
  const etape = (etatE, picto, titre, sousTitre, corps) =>
    `<li data-etat="${etatE}"><i>${P(picto)}</i><div><b>${esc(titre)}</b>${sousTitre ? `<span>${esc(sousTitre)}</span>` : ''}${corps}</div></li>`;
  V.seance = {
    a: o =>
      B.fiche({
        gauche: `${B.fonce({
          sur: sur(o),
          quand: quand(o.x),
          nom: avec(o.x),
          detail: `${BV.jourLong(o.x.d)}, ${BV.plage(o.x.h, o.x.dur)}`,
          suite: o.ouverte ? BV.repondreSeance(o.x) : ''
        })}${theme(o)}${bilan(o)}`,
        droite: `${groupe(o)}${suite(o)}`
      }),
    b: o => {
      const x = o.x,
        passe = !M.aVenir(x),
        limite = BV.date(x.d).getTime(),
        dernier = M.suivi(x.k)
          .filter(s => !M.estMien(s.by) && s.txt && s.at < limite && s !== o.bilan)
          .pop(),
        th = BV.net((x.s || {}).theme),
        viennent = o.gens.filter(k => etat(x, k) === 'ok');
      return B.fiche({
        gauche: `<ol class="bv-frise">${etape(
          'faite',
          'message',
          'Avant',
          dernier ? `${M.nom(dernier.by)}, ${BV.depuis(dernier.at).toLowerCase()}` : '',
          `<p>${dernier ? BV.texte(dernier.txt) : 'Pas encore de mot de l’enseignant.'}</p>`
        )}${etape(
          passe || x.annulee ? 'faite' : 'ici',
          x.annulee ? 'interdit' : 'cours',
          quand(x),
          x.annulee ? 'Séance annulée' : `${avec(x)} · ${BV.plage(x.h, x.dur)}`,
          `${th ? `<p><b>Au programme :</b> ${esc(th)}</p>` : ''}${viennent.length ? `<div class="bv-pub__qui">${BV.visages(viennent, 5)}<span class="t-petit-fort">${BV.pluriel(viennent.length, 'vient', 'viennent')}</span></div>` : ''}${o.ouverte ? deuxBoutons(o) : ''}`
        )}${etape(
          o.bilan ? 'faite' : '',
          'document',
          'Après',
          o.bilan ? 'Le bilan' : '',
          `<p>${o.bilan ? BV.texte(o.bilan.txt) : 'Le bilan de ton enseignant s’affichera ici.'}</p>`
        )}</ol>`,
        droite: `${groupe(o)}${suite(o)}`
      });
    },
    c: o => {
      const x = o.x;
      return B.fiche({
        gauche: `<article class="bv-fonce bv-piste"><div class="bv-fonce__corps"><span class="bv-fonce__sur">${esc(sur(o))}</span><span class="bv-fonce__quand">${esc(quand(x))}</span><span class="bv-fonce__detail">${esc(avec(x))}</span></div><div class="bv-terrain">${o.gens
          .map(k => {
            const v = etat(x, k);
            return `<a href="#/adherent/${esc(k)}" data-v="${v || 'wait'}">${BV.visage(k)}<b>${esc(B.toi(k))}</b><span>${v === 'ok' ? 'Vient' : v === 'no' ? 'Absent' : 'Pas de réponse'}</span></a>`;
          })
          .join('')}</div></article>`,
        droite: `${theme(o)}${bilan(o)}${suite(o)}`,
        bas: o.ouverte ? deuxBoutons(o) : '',
        ou: 'gauche'
      });
    }
  };

  /* ================= Enseignant ================= o : { k, m, tarifs, attente, groupes, ecrire } ================= */
  const reserver = (o, plein = true) =>
    `<a class="bouton bouton--principal${plein ? ' bouton--plein' : ''}" href="#/reserver/${esc(o.k)}">${P('agenda')}<span class="bouton__nom">Réserver un cours</span></a>`;
  const lienEcrire = o =>
    o.ecrire
      ? `<a class="bouton bouton--surface bouton--plein" href="#/conversation/${encodeURIComponent('s:' + o.ecrire)}">${P('message')}<span class="bouton__nom">Lui écrire</span></a>`
      : '';
  const formuleDe = f =>
    [
      f.duree ? BV.duree(+f.duree) : '',
      f.seances ? BV.pluriel(+f.seances, 'séance') : '',
      +f.joueurs > 1 ? f.joueurs + ' joueurs' : ''
    ]
      .filter(Boolean)
      .join(' · ');
  const sansTarif = o =>
    o.attente
      ? window.Socle.roue('Chargement des tarifs')
      : '<p class="bv-libre">Demande-lui ses tarifs : ils ne sont pas publiés.</p>';
  const tarifs = o =>
    B.bloc(
      'Tarifs',
      o.tarifs.map(f =>
        BV.ligne({
          titre: BV.net(f.nom) || 'Cours',
          detail: formuleDe(f),
          fin: `<span class="tri-fin"><b>${esc(BV.euros(f.prix))}</b></span>`
        })
      )
    ) || B.groupe('Tarifs', sansTarif(o));
  const groupes = o =>
    B.bloc(
      'Ses groupes',
      o.groupes.map(g =>
        BV.ligne({
          picto: 'groupe',
          titre: BV.net(g.name) || 'Groupe',
          detail: [BV.maj(BV.JOURS[g.day] || ''), B.heure(R.hAt(g, BV.auj()))].filter(Boolean).join(', '),
          fin: M.membres(g).some(M.estMien)
            ? B.puce(M.membres(g).includes(D.moi) ? 'Le tien' : 'Ta famille', 'oui')
            : ''
        })
      )
    );
  const presentation = o => (o.m.bio ? B.groupe('En quelques mots', B.texte(o.m.bio)) : '');
  const portrait = o =>
    `<div class="carte bv-identite">${BV.visage(o.k, 72)}<div class="ligne__textes"><h2 class="t-section">${esc(M.nom(o.k))}</h2><span class="ligne__detail">${esc(['Enseignant', M.niveau(o.k)].filter(Boolean).join(' · '))}</span></div></div>`;
  V.enseignant = {
    a: o => {
      const p = BV.placesLibres(o.k),
        l = p.l.slice(0, 3);
      return B.fiche({
        gauche: `<article class="bv-fonce"><div class="bv-fonce__moi">${BV.visage(o.k)}<span class="ligne__textes"><span class="bv-fonce__nom">${esc(M.nom(o.k))}</span><span class="ligne__detail">${esc(M.niveau(o.k) || 'Enseignant')}</span></span></div>${
          l.length
            ? `<div><span class="bv-fonce__sur">Ses prochaines heures libres</span><div class="bv-libres">${l
                .map(
                  x =>
                    `<button class="bv-sur-fonce" type="button" data-a="resaAller" data-k="${esc(o.k)}" data-d="${x.d}" data-t="${x.m}"><span>${esc(B.jour(x.d))}</span><b>${esc(BV.heure(x.m))}</b></button>`
                )
                .join('')}</div></div>`
            : `<span class="bv-fonce__detail">${p.attente ? 'On cherche ses heures libres…' : 'Pas d’heure ouverte à la réservation pour l’instant.'}</span>`
        }<div class="bv-fonce__actions"><a class="bv-sur-fonce bv-sur-fonce--oui" href="#/reserver/${esc(o.k)}">Voir tous ses créneaux</a></div></article>${tarifs(o)}`,
        droite: `${groupes(o)}${presentation(o)}${lienEcrire(o)}`
      });
    },
    b: o =>
      B.fiche({
        gauche: `${portrait(o)}${o.m.bio ? B.texte(o.m.bio) : ''}${
          o.tarifs.length
            ? B.groupe(
                'Tarifs',
                B.tuiles(
                  o.tarifs.map(f =>
                    B.tuile({ sur: BV.net(f.nom) || 'Cours', valeur: BV.euros(f.prix), detail: formuleDe(f) })
                  )
                )
              )
            : B.groupe('Tarifs', sansTarif(o))
        }`,
        droite: `${groupes(o)}${lienEcrire(o)}`,
        bas: reserver(o),
        ou: 'gauche'
      }),
    c: o => {
      const x = M.prochaines().find(y => y.coach === o.k),
        pour = (x && x.k) || o.ecrire || D.moi,
        obj = C.objectifs(pour)[0],
        bil = M.suivi(pour)
          .filter(s => s.k === 'bilan' && s.by === o.k)
          .pop();
      return B.fiche({
        gauche: `${portrait(o)}${
          x
            ? B.fonce({
                href: versSeance(x),
                sur: x.k === D.moi ? 'Votre prochain cours' : 'Le prochain cours de ' + BV.prenom(M.nom(x.k)),
                quand: B.jourHeure(x.d, x.h),
                nom: BV.net(x.g.name) || 'Cours',
                detail: x.lieu
              })
            : '<p class="bv-libre">Pas encore de cours prévu ensemble.</p>'
        }${B.bloc('Entre vous', [
          obj &&
            BV.ligne({
              href: '#/suivi/' + pour,
              picto: 'etoile',
              titre: obj.nom,
              detail: `${obj.ok} sur ${BV.pluriel(obj.total, 'exercice')}`
            }),
          bil &&
            BV.ligne({
              a: 'lireBilan',
              id: bil.id,
              picto: 'document',
              titre: 'Dernier bilan',
              detail: `${BV.net(bil.txt).slice(0, 80)}${BV.net(bil.txt).length > 80 ? '…' : ''}`
            }),
          o.ecrire &&
            BV.ligne({
              href: '#/conversation/' + encodeURIComponent('s:' + o.ecrire),
              picto: 'message',
              titre: 'Votre discussion'
            })
        ])}${reserver(o)}`,
        droite: `${tarifs(o)}${groupes(o)}${presentation(o)}`
      });
    }
  };

  /* ================= Mon suivi ================= o : { k, faites, venu, obj, bil } ================= */
  const faite = o => x =>
    BV.ligne({
      href: versSeance(x, o.k),
      avant: BV.pastilleJour(x.d),
      titre: BV.net(x.s.theme) || BV.net(x.g.name) || 'Cours',
      detail: M.nom(x.coach),
      chevron: false,
      fin: B.puce({ P: 'Présent', E: 'Excusé' }[x.s.pres[o.k]] || 'Absent', x.s.pres[o.k] === 'P' ? 'oui' : '')
    });
  const seances = (o, n) =>
    B.bloc('Séances faites', o.faites.slice(0, n).map(faite(o)), {
      detail: o.faites.length ? `Présent à ${o.venu} sur ${o.faites.length}, en trois mois` : ''
    });
  const exercices = x =>
    x.comps.map(c =>
      BV.ligne({
        avant: `<span class="bv-case"${c.ok ? ' data-ok' : ''}>${P(c.ok ? 'cocher' : 'horloge')}</span>`,
        titre: c.nom,
        detail: c.le
          ? `Acquis ${BV.quand(c.le) === BV.jourLong(c.le) ? 'le ' + BV.jourLong(c.le).toLowerCase() : BV.quand(c.le).toLowerCase()}`
          : '',
        fin: B.puce(c.ok ? 'Acquis' : 'En cours', c.ok ? 'oui' : '')
      })
    );
  const objectif = (x, i) =>
    (i
      ? ''
      : B.fonce({
          sur: 'L’objectif du moment',
          quand: x.nom,
          suite: `<div class="bv-fonce__barre">${B.barre(x.nom, x.ok, x.total)}</div><span class="bv-fonce__detail">${x.ok} sur ${BV.pluriel(x.total, 'exercice')} acquis</span>`
        })) + B.bloc(i ? x.nom : 'Les exercices', exercices(x));
  const carteBilan = s =>
    `<article class="carte pile"><div class="bv-pub__tete">${BV.visage(s.by)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(s.by))}</span><span class="ligne__detail">${esc(BV.depuis(s.at))}</span></span></div><p class="t-corps">${BV.texte(s.txt)}</p>${s.url ? BV.video(s.url) : ''}</article>`;
  V.suivi = {
    a: o =>
      B.fiche({
        gauche: `${o.obj.map(objectif).join('')}${o.obj.length ? '' : '<p class="bv-libre">Pas encore d’objectif.</p>'}`,
        droite: `${o.bil[0] ? B.groupe('Dernier bilan', carteBilan(o.bil[0])) : ''}${B.bloc('Bilans plus anciens', C.bilans(o.k, 50).slice(1))}${seances(o, 30)}`
      }),
    b: o => {
      const jours = new Map(),
        note = d => (jours.has(d) ? jours.get(d) : jours.set(d, { bilans: [], acquis: [] }).get(d));
      o.faites.forEach(x => (note(x.d).x = x));
      o.bil.forEach(s => note(BV.iso(new Date(s.at))).bilans.push(s));
      o.obj.forEach(x => x.comps.forEach(c => c.le && note(c.le).acquis.push(c.nom)));
      const l = [...jours].sort((a, b) => b[0].localeCompare(a[0])),
        mois = [...new Set(l.map(([d]) => d.slice(0, 7)))];
      return B.fiche({
        gauche:
          mois
            .map(m =>
              B.groupe(
                `${BV.MOIS[+m.slice(5) - 1]} ${m.slice(0, 4)}`,
                `<div class="bv-carnet">${l
                  .filter(([d]) => d.startsWith(m))
                  .map(
                    ([d, n]) =>
                      `<article class="carte">${BV.pastilleJour(d)}<div>${n.x ? `<a href="${versSeance(n.x, o.k)}">${esc(BV.net(n.x.s.theme) || BV.net(n.x.g.name) || 'Cours')}</a><span class="t-petit t-second">${esc([M.nom(n.x.coach), { P: 'présent', E: 'excusé' }[n.x.s.pres[o.k]] || 'absent'].join(', '))}</span>` : `<b>${n.bilans.length ? 'Bilan' : 'Exercice acquis'}</b>`}${n.bilans.map(s => `<p>${BV.texte(s.txt)}</p>${s.url ? BV.video(s.url) : ''}`).join('')}${n.acquis.length ? `<ul>${n.acquis.map(a => `<li>${P('cocher')}${esc(a)}</li>`).join('')}</ul>` : ''}</div></article>`
                  )
                  .join('')}</div>`
              )
            )
            .join('') || '<p class="bv-libre">Le carnet se remplit après chaque séance.</p>',
        droite: B.groupe(
          'En ce moment',
          o.obj
            .map(
              x =>
                `<div class="carte pile"><div class="bv-bloc__tete"><b>${esc(x.nom)}</b><span class="t-petit">${x.ok} sur ${x.total}</span></div>${B.barre(x.nom, x.ok, x.total)}</div>`
            )
            .join('')
        )
      });
    },
    c: o => {
      const v = BV.F.suivi || 'objectifs',
        ok = o.obj.reduce((s, x) => s + x.ok, 0),
        total = o.obj.reduce((s, x) => s + x.total, 0),
        rien = x => `<p class="bv-libre">${x}</p>`,
        corps = {
          objectifs: () =>
            o.obj.map(x => B.bloc(x.nom, exercices(x), { detail: `${x.ok} sur ${x.total}` })).join('') ||
            rien('Pas encore d’objectif.'),
          bilans: () => o.bil.map(carteBilan).join('') || rien('Pas encore de bilan.'),
          seances: () => seances(o, 30) || rien('Pas encore de séance pointée.')
        };
      return `<div class="tri repertoire bv-aff__col">${B.tuiles(
        [
          B.tuile({
            fonce: true,
            sur: 'Présences',
            valeur: o.faites.length ? `${o.venu}/${o.faites.length}` : '–',
            detail: 'En trois mois'
          }),
          B.tuile({ sur: 'Exercices', valeur: `${ok}/${total}`, detail: 'Acquis' }),
          B.tuile({ sur: 'Bilans', valeur: o.bil.length, detail: 'Reçus' })
        ],
        ' bv-tuiles--trois bv-tuiles--egales'
      )}${BV.onglets(
        'suivi',
        [
          ['objectifs', 'Objectifs'],
          ['bilans', 'Bilans'],
          ['seances', 'Séances']
        ],
        v
      )}${corps[v]()}</div>`;
    }
  };
})();
