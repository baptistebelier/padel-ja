/* Nouvelle /Buvette — buvette/fiches-jouer.js : les trois affichages d'un tournoi, d'une rencontre et d'une équipe. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    J = BV.jeuEquipe,
    esc = BV.esc,
    t = BV.t;

  /* ================= Tournoi ================= o : { p, j, e (avenir, direct, fini), res, ouvert, unite } ========= */
  const compte = o => `${BV.pluriel(+o.j.count || 0, o.unite)}${+o.j.max ? ` sur ${+o.j.max}` : ''}`;
  const libres = o => (+o.j.max ? Math.max(0, +o.j.max - (+o.j.count || 0)) : null);
  const dates = p =>
    !p.d
      ? 'Date à venir'
      : p.d2 && p.d2 !== p.d
        ? `${BV.date(p.d).getDate()}${p.d.slice(0, 7) === p.d2.slice(0, 7) ? '' : ' ' + BV.moisCourt(BV.date(p.d).getMonth())} et ${BV.date(p.d2).getDate()} ${BV.MOIS[BV.date(p.d2).getMonth()]}`
        : BV.jourLong(p.d);
  const statut = o =>
    o.e === 'fini' ? 'Terminé' : o.e === 'direct' ? 'En ce moment' : o.ouvert ? 'Inscriptions ouvertes' : 'À venir';
  const donnees = (o, k) => `data-id="${esc(o.p.id)}" data-k="${esc(k)}"`;
  const inscrit = (o, k) => M.inscriptionJa(o.p, k);
  const nomInscrire = o => (o.j.ani ? 'S’inscrire' : 'S’inscrire en paire');
  const lien = o =>
    o.j.reg === 'ext' && o.e === 'avenir' && BV.lienSur(o.j.where)
      ? `<a class="bouton bouton--principal bouton--plein" href="${esc(BV.lienSur(o.j.where))}" target="_blank" rel="noopener"><span class="bouton__nom">S’inscrire</span></a>`
      : '';
  /* mon inscription en grand ; vide quand elle ne se fait pas ici */
  const principal = o =>
    lien(o) ||
    (o.ouvert && !inscrit(o, D.moi)
      ? BV.bouton(nomInscrire(o), 'inscrireJa', {
          id: o.p.id,
          genre: 'principal',
          plein: true,
          attr: ` data-k="${esc(D.moi)}"`
        })
      : '');
  /* les autres : moi une fois inscrit, et mes enfants */
  const famille = o =>
    o.ouvert
      ? B.bloc(
          M.enfants().length ? 'Chez toi' : 'Ton inscription',
          M.mes()
            .filter(k => k !== D.moi || inscrit(o, k))
            .map(k =>
              BV.ligne({
                avant: BV.visage(k),
                titre: B.toi(k),
                detail: inscrit(o, k) ? 'Inscrit' : 'Pas inscrit',
                fin: inscrit(o, k)
                  ? B.agir('Se retirer', 'retirerJa', donnees(o, k))
                  : B.agir('Inscrire', 'inscrireJa', donnees(o, k))
              })
            )
        )
      : '';
  const noms = x =>
    BV.net(
      x.n ||
        x.nom ||
        [x.k1, x.k2, x.k]
          .filter(k => k && D.get('member', k))
          .map(M.nom)
          .join(' / ')
    ) || 'Paire inscrite';
  const liste = o => {
    const l = (o.j.list || []).slice(0, 80),
      cle = 'paires ' + o.p.id,
      tout = BV.F[cle] === '1',
      titre = o.j.ani ? 'Les joueurs' : 'Les paires';
    return l.length
      ? B.bloc(
          titre,
          (tout ? l : l.slice(0, 3)).map(x => BV.ligne({ picto: o.j.ani ? 'joueur' : 'groupe', titre: noms(x) })),
          {
            detail: compte(o)
          }
        ) +
          (l.length > 3
            ? BV.bouton(tout ? 'Replier la liste' : `Voir les ${l.length} ${o.unite}s`, 'filtrer', {
                plein: true,
                attr: ` data-de="${esc(cle)}" data-v="${tout ? '' : '1'}"`
              })
            : '')
      : +o.j.count
        ? B.groupe(titre, `<p class="bv-libre">${esc(compte(o))}</p>`)
        : '';
  };
  const resultats = o =>
    B.bloc(
      'Résultats',
      o.res.map(r => BV.ligne({ avant: `<span class="bv-rang">${esc(r.place)}</span>`, titre: BV.net(r.n) }))
    );
  const epreuve = o => [o.j.cat, o.j.gender].filter(Boolean).map(BV.net).join(' · ');
  const infos = o =>
    B.infos([
      o.p.d && ['horloge', BV.dateDe(o.p.d, o.p.d2, BV.heureTournoi(o.j.time), BV.heureTournoi(o.j.fin))],
      B.lieu(o.p.place),
      epreuve(o) && ['trophee', epreuve(o), 'L’épreuve'],
      (o.j.formule || o.j.fmt) && ['tableau', o.j.formule || o.j.fmt, 'La formule'],
      o.j.reg === 'ext' &&
        o.e === 'avenir' &&
        o.j.where &&
        !BV.lienSur(o.j.where) && ['info', o.j.where, 'Pour s’inscrire'],
      o.p.d && o.e === 'avenir' && B.agenda(o.p.id)
    ]);
  const gerer = () =>
    M.enseigne()
      ? `<a class="bouton bouton--surface bouton--plein" href="${esc(M.adressePista())}" target="_blank" rel="noopener">${P('trophee')}<span class="bouton__nom">Gérer dans /Pista</span></a>`
      : '';
  const interne = o => (o.p.kind === 'jaint' ? BV.tournoiInterne(o.p) : '');
  const ref = o => 'p:' + o.p.id;
  const ecrire = o => BV.composer(ref(o), 'Ton commentaire');
  const vainqueur = o => (o.res[0] && +o.res[0].place === 1 ? BV.net(o.res[0].n) : '');
  V.tournoi = {
    a: o => {
      const n = libres(o),
        moi = o.ouvert && !inscrit(o, D.moi);
      return B.fiche({
        gauche: `${B.image(o.p.img)}${B.titre(M.titre(o.p))}${B.fonce({
          sur: `${statut(o)}${o.e === 'avenir' && o.p.d ? ', ' + B.dans(o.p.d) : ''}`,
          quand: vainqueur(o) || dates(o.p),
          nom: vainqueur(o)
            ? 'Vainqueur' + (/[/&]| et /.test(vainqueur(o)) ? 's' : '')
            : o.ouvert && n != null
              ? n
                ? `Encore ${BV.pluriel(n, 'place')}`
                : 'Complet'
              : '',
          detail: compte(o),
          suite: `${+o.j.max && o.e === 'avenir' ? `<div class="bv-fonce__barre">${B.barre('Inscrits', +o.j.count || 0, +o.j.max)}</div>` : ''}${moi ? B.actions(B.surFonce(nomInscrire(o), 'inscrireJa', donnees(o, D.moi), { oui: true })) : ''}`
        })}${lien(o)}${interne(o)}${resultats(o)}${famille(o)}${B.texte(o.p.body)}${infos(o)}${gerer()}`,
        droite: `${liste(o)}${B.mots(ref(o))}`,
        bas: ecrire(o)
      });
    },
    b: o => {
      const rang = { avenir: 0, direct: 1, fini: 2 }[o.e],
        etapes = [
          ['Les inscriptions', o.ouvert ? compte(o) : rang ? compte(o) : 'Pas encore ouvertes'],
          ['Le tournoi', dates(o.p)],
          ['Les résultats', vainqueur(o) ? 'Victoire : ' + vainqueur(o) : 'Après la finale']
        ];
      return B.fiche({
        gauche: `${B.titre(M.titre(o.p))}<ol class="bv-etapes">${etapes
          .map(
            ([nom, detail], i) =>
              `<li data-etat="${i < rang ? 'faite' : i === rang ? 'ici' : ''}"><i>${i < rang ? P('cocher') : i + 1}</i><b>${esc(nom)}</b><span>${esc(detail)}</span></li>`
          )
          .join('')}</ol>${principal(o)}${famille(o)}${B.tuiles([
          epreuve(o) && B.tuile({ sur: 'Épreuve', nom: epreuve(o) }),
          (o.j.formule || o.j.fmt) && B.tuile({ sur: 'Formule', nom: BV.net(o.j.formule || o.j.fmt) })
        ])}${interne(o)}${resultats(o)}`,
        droite: `${B.image(o.p.img)}${B.texte(o.p.body)}${liste(o)}${B.bloc('Infos', [
          o.p.place
            ? BV.ligne({
                picto: 'lieu',
                titre: BV.net(o.p.place),
                detail: 'Voir l’itinéraire',
                href: BV.itineraire(o.p.place)
              })
            : '',
          o.p.d && o.e === 'avenir'
            ? BV.ligne({ picto: 'agenda', titre: 'Ajouter à mon agenda', a: 'icsUn', id: o.p.id })
            : ''
        ])}${gerer()}${B.motsReplies(ref(o), 'mots ' + o.p.id)}`
      });
    },
    c: o => {
      const n = libres(o),
        bas = principal(o);
      return B.fiche({
        gauche: `${B.titre(M.titre(o.p))}${B.tuiles([
          B.tuile({
            fonce: true,
            sur: statut(o),
            valeur: o.p.d ? B.jour(o.p.d) : '–',
            detail:
              o.p.d2 && o.p.d2 !== o.p.d ? 'jusqu’au ' + BV.jourCourt(o.p.d2).toLowerCase() : BV.heureTournoi(o.j.time)
          }),
          B.tuile({
            sur: o.j.ani ? 'Joueurs' : 'Paires',
            valeur: `${+o.j.count || 0}${+o.j.max ? '/' + +o.j.max : ''}`,
            detail: n == null || o.e !== 'avenir' ? '' : n ? BV.pluriel(n, 'place libre', 'places libres') : 'Complet'
          })
        ])}${resultats(o)}${liste(o)}${famille(o)}${interne(o)}`,
        droite: `${B.image(o.p.img)}${B.texte(o.p.body)}${infos(o)}${gerer()}${B.mots(ref(o), { bulles: true })}${bas ? ecrire(o) : ''}`,
        bas: bas || ecrire(o),
        ou: bas ? 'gauche' : 'droite'
      });
    }
  };

  /* ================= Rencontre ================= o : { r, g, e, peut, miens, cles } ================= */
  const conv = (r, k) => (r.conv || {})[k];
  const PUCES = { ok: ['Dispo', 'oui'], no: ['Pas dispo'] };
  const puce = (o, k) => (o.e ? '' : B.puce(...(PUCES[conv(o.r, k)] || ['En attente'])));
  const joueur = o => k =>
    BV.ligne({
      href: '#/adherent/' + k,
      avant: BV.visage(k),
      titre: k === D.moi ? 'Toi' : M.nom(k),
      detail: M.niveau(k),
      chevron: false,
      fin: puce(o, k)
    });
  const donneesConv = (o, k) => `data-id="${esc(o.r.id)}" data-k="${esc(k)}"`;
  const deuxFonce = (o, k) => {
    const v = conv(o.r, k);
    return B.actions(
      [
        ['ok', 'Dispo'],
        ['no', 'Pas dispo']
      ]
        .map(([x, n]) =>
          B.surFonce(n, 'convocation', `${donneesConv(o, k)} data-v="${v === x ? '' : x}"`, {
            oui: v === x || (x === 'ok' && !['ok', 'no'].includes(v)),
            picto: v === x ? 'cocher' : '',
            presse: v === x
          })
        )
        .join('')
    );
  };
  const deuxBas = (o, k) => {
    const v = conv(o.r, k);
    return `<div class="bv-cote">${[
      ['ok', 'Dispo'],
      ['no', 'Pas dispo']
    ]
      .map(([x, n]) =>
        BV.bouton(n, 'convocation', {
          id: o.r.id,
          genre: x === 'ok' && v !== 'no' ? 'principal' : 'surface',
          picto: v === x ? 'cocher' : '',
          attr: ` data-k="${esc(k)}" data-v="${v === x ? '' : x}" aria-pressed="${v === x}"`
        })
      )
      .join('')}</div>`;
  };
  const autresMiens = (o, l) =>
    B.bloc(
      'Chez toi',
      l.map(k =>
        BV.ligne({
          avant: BV.visage(k),
          titre: B.toi(k),
          fin: B.ouiNon('convocation', donneesConv(o, k), conv(o.r, k), 'Dispo', 'Pas dispo')
        })
      )
    );
  const moi = o => (o.miens.includes(D.moi) ? D.moi : '');
  const sets = m =>
    (m.sets || [])
      .filter(s => s && (s[0] != null || s[1] != null))
      .map(s => s.join('-'))
      .join(' ');
  const adverse = m => (m.b || []).filter(Boolean).map(BV.net).join(' / ');
  const matchs = o =>
    B.bloc(
      o.e ? 'Les matchs' : 'La feuille de match',
      (o.r.ms || []).map((m, i) => {
        const fini = m.w != null && m.st === 'done';
        return BV.ligne({
          avant: `<span class="bv-rang"${fini && +m.w === 0 ? ' data-gagne' : ''}>${fini ? (+m.w === 0 ? P('cocher') : i + 1) : i + 1}</span>`,
          titre: BV.net(m.an) || 'À composer',
          detail: [BV.net(m.l), adverse(m) ? 'contre ' + adverse(m) : 'adversaire à venir'].filter(Boolean).join(' · '),
          fin: `<span class="tri-fin"><b>${esc(sets(m))}</b>${fini ? `<span>${+m.w === 0 ? 'Gagné' : 'Perdu'}</span>` : ''}</span>`
        });
      })
    );
  const capitaine = o =>
    o.peut
      ? `${o.r.d >= BV.auj() && !o.e ? BV.bouton('Modifier la composition', 'compo', { id: o.r.id, plein: true, picto: 'groupe' }) : ''}${BV.bouton(o.e ? 'Corriger le score' : 'Saisir le score', 'scoreRec', { id: o.r.id, plein: true, picto: 'crayon' })}`
      : '';
  const role = (o, r) => o.cles.filter(k => ((o.r.lineup || {})[k] || '') === r);
  const equipeDe = o =>
    o.cles.length
      ? B.bloc('Titulaires', role(o, 'T').map(joueur(o))) +
        B.bloc('Remplaçants', role(o, 'R').map(joueur(o))) +
        B.bloc('Convoqués', role(o, '').map(joueur(o)))
      : B.groupe('La composition', '<p class="bv-libre">Pas encore de composition.</p>');
  const quand = o => `${o.r.d ? BV.quand(o.r.d) : BV.net(o.r.when)}${o.r.h && !o.e ? ', ' + B.heure(o.r.h) : ''}`;
  const affiche = (o, suite = '') =>
    `<article class="bv-fonce bv-affiche"><span class="bv-fonce__sur">${esc(quand(o))}</span><div class="bv-affiche__camps"><span>${BV.visages(role(o, 'T').length ? role(o, 'T') : o.cles, 3)}${esc(M.nomEquipe(o.r.tid))}</span><b>${esc(J.score(o.r) || B.heure(o.r.h) || 'contre')}</b><span><span class="avatar avatar--32">${P('club')}</span>${t(o.r.opp) || 'Adversaire'}</span></div>${o.e ? B.puce(o.e[1], o.e[1] === 'Gagné' ? 'repondre' : '') : ''}${suite}</article>`;
  const refR = o => 'r:' + o.r.id;
  const encourager = (o, bulles) =>
    B.mots(refR(o), { titre: 'Encourager', vide: 'Envoie le premier encouragement.', bulles });
  const ecrireR = o => BV.composer(refR(o), 'Un mot pour l’équipe');
  V.rencontre = {
    a: o => {
      const k = moi(o) || o.miens[0];
      return B.fiche({
        gauche: `${affiche(o, k && !o.e ? `${k === D.moi ? '' : `<span class="bv-fonce__detail">Pour ${esc(B.toi(k))}</span>`}${deuxFonce(o, k)}` : '')}${autresMiens(
          o,
          o.miens.filter(x => x !== k)
        )}${o.e ? matchs(o) : equipeDe(o)}${capitaine(o)}`,
        droite: `${o.e ? equipeDe(o) : matchs(o)}${encourager(o)}`,
        bas: ecrireR(o)
      });
    },
    b: o => {
      const k = moi(o),
        gens = B.groupe(
          o.e ? 'L’équipe' : 'Qui est là ?',
          o.cles.length
            ? `<div class="bv-trombi">${o.cles.map(x => `<a href="#/adherent/${esc(x)}"${conv(o.r, x) === 'ok' ? ' data-moi' : ''}>${BV.visage(x)}<span>${esc(B.toi(x))}</span>${o.e ? '' : `<small>${conv(o.r, x) === 'ok' ? 'Dispo' : conv(o.r, x) === 'no' ? 'Absent' : 'En attente'}</small>`}</a>`).join('')}</div>`
            : '<p class="bv-libre">Pas encore de composition.</p>'
        ),
        bas = k && !o.e ? deuxBas(o, k) : '';
      return B.fiche({
        gauche: `${B.tuiles([
          B.tuile({
            fonce: true,
            sur: o.r.d ? BV.quand(o.r.d) : quand(o),
            valeur: J.score(o.r) || B.heure(o.r.h) || '–',
            detail: o.e ? o.e[1] : 'Contre ' + BV.net(o.r.opp)
          }),
          B.tuile({ sur: 'Championnat', nom: BV.net(o.r.comp) || M.nomEquipe(o.r.tid) })
        ])}${
          matchs(o) ||
          B.groupe('La feuille de match', '<p class="bv-libre">Elle se remplit quand les paires sont connues.</p>')
        }${autresMiens(
          o,
          o.miens.filter(x => x !== k)
        )}`,
        droite: `${gens}${capitaine(o)}${encourager(o, true)}${bas ? ecrireR(o) : ''}`,
        bas: bas || ecrireR(o),
        ou: bas ? 'gauche' : 'droite'
      });
    },
    c: o => {
      const par = v => o.cles.filter(k => (['ok', 'no'].includes(conv(o.r, k)) ? conv(o.r, k) : 'wait') === v),
        n = par('ok').length,
        k = moi(o),
        bloc = (titre, v) =>
          B.bloc(
            titre,
            par(v).map(x => joueur(o)(x))
          );
      return B.fiche({
        gauche: `${B.fonce({
          sur: `${quand(o)}, contre ${BV.net(o.r.opp)}`,
          quand: o.e ? J.score(o.r) : BV.pluriel(n, 'dispo'),
          nom: o.e ? o.e[1] : `sur ${BV.pluriel(o.cles.length, 'convoqué')}`,
          suite: o.e
            ? ''
            : `<div class="bv-fonce__barre">${B.barre('Joueurs disponibles', n, o.cles.length)}</div>${k ? deuxFonce(o, k) : ''}`
        })}${autresMiens(
          o,
          o.miens.filter(x => x !== k)
        )}${o.e ? matchs(o) + equipeDe(o) : o.cles.length ? bloc('En attente', 'wait') + bloc('Dispo', 'ok') + bloc('Pas dispo', 'no') : '<p class="bv-libre">Pas encore de composition.</p>'}${capitaine(o)}`,
        droite: `${o.e ? '' : matchs(o)}${encourager(o)}`,
        bas: ecrireR(o)
      });
    }
  };

  /* ================= Équipe ================= o : { g, venir, faites (la dernière d'abord), gens, conv } ============ */
  const membre = o => k =>
    BV.ligne({
      href: '#/adherent/' + k,
      avant: BV.visage(k),
      titre: k === D.moi ? 'Toi' : M.nom(k),
      detail: M.niveau(k),
      chevron: false,
      fin: k === o.g.cap ? B.puce('Capitaine', 'oui') : ''
    });
  const gens = o => B.bloc('L’équipe', o.gens.map(membre(o)), { detail: BV.pluriel(o.gens.length, 'joueur') });
  const gagnees = o => o.faites.filter(r => J.resultat(r)[1] === 'Gagné').length;
  const bilanSaison = o => (o.faites.length ? `${BV.pluriel(gagnees(o), 'gagnée')} sur ${o.faites.length}` : '');
  const res = o => B.bloc('Résultats', o.faites.map(J.ligne), { detail: bilanSaison(o) });
  const aucune = '<p class="bv-libre">Pas de rencontre prévue pour l’instant.</p>';
  V.equipe = {
    a: o =>
      B.fiche({
        gauche: `${o.venir[0] ? J.grande(o.venir[0]) : aucune}${B.bloc('Ensuite', o.venir.slice(1).map(J.ligne))}${res(o)}`,
        droite: gens(o)
      }),
    b: o => {
      const suite = o.faites.slice().reverse().concat(o.venir),
        r = o.venir[0];
      return B.fiche({
        gauche: `${B.tuiles([
          B.tuile({ sur: 'Gagnées', valeur: `${gagnees(o)}/${o.faites.length}`, detail: 'Rencontres jouées' }),
          B.tuile({
            sur: 'À jouer',
            valeur: o.venir.length,
            detail: r ? 'La prochaine ' + B.dans(r.d) : 'Rien de prévu'
          })
        ])}${B.groupe('La saison', suite.map(x => (x === r ? J.grande(x) : `<div class="liste repertoire__bloc">${J.ligne(x)}</div>`)).join('') || aucune)}`,
        droite: B.groupe('L’équipe', B.trombi(o.gens), `<span>${BV.pluriel(o.gens.length, 'joueur')}</span>`)
      });
    },
    c: o =>
      B.fiche({
        gauche: gens(o),
        droite: `${B.bloc('À venir', o.venir.map(J.ligne)) || aucune}${res(o)}`,
        bas: o.conv
          ? `<a class="bouton bouton--principal bouton--plein" href="${esc(o.conv)}">${P('message')}<span class="bouton__nom">Écrire à l’équipe</span></a>`
          : '',
        ou: 'gauche'
      })
  };
})();
