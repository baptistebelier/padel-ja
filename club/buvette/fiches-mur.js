/* Nouvelle /Buvette — buvette/fiches-mur.js : les trois affichages d'une publication et d'un événement. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    X = BV.pub, // images, video, texte : fil.js
    MUR = BV.MUR; // le dessin de chaque sorte, la réponse, les séances : mur.js

  /* ================= Publication ================= */
  const aimer = p => {
    const n = (p.likers || []).length,
      oui = M.aime(p);
    return `<button class="bv-coeur" type="button" data-a="aimer" data-id="${esc(p.id)}" aria-pressed="${oui}" aria-label="${oui ? 'Ne plus aimer' : 'Aimer'}">${P('coeur')}${n || 'J’aime'}</button>`;
  };
  const auteur = p => BV.tetePub(p, aimer(p));
  const medias = p =>
    X.images(p)
      .slice(0, 10)
      .map(u => B.image(u, M.titre(p)))
      .join('') + X.video(p);
  const estPartie = p => p.kind === 'play' && p.play;
  const jeuDe = p => [p.play.sport, p.play.fmt, p.play.dur].filter(Boolean).map(BV.net).join(', ');
  const gens = p => [p.by, ...(p.play.in || [])];
  const passee = p => !!p.play.d && p.play.d < BV.auj();
  const etat = p =>
    passee(p) ? 'Partie passée' : M.reste(p) ? `Il manque ${BV.pluriel(M.reste(p), 'joueur')}` : 'Partie complète';
  const quandPartie = p => (p.play.d ? B.jourHeure(p.play.d, p.play.time) : BV.net(p.play.date) || 'Date à choisir');
  const dansPartie = p => (p.play.d ? BV.maj(B.dans(p.play.d)) : 'Partie');
  const joueurs = p => {
    const reste = passee(p) ? 0 : M.reste(p);
    return B.bloc(
      'Les joueurs',
      gens(p)
        .map((k, i) =>
          BV.ligne({
            href: '#/adherent/' + k,
            avant: BV.visage(k),
            titre: B.toi(k) === 'Toi' ? 'Toi' : M.nom(k),
            detail: [i ? '' : 'Propose la partie', M.niveau(k)].filter(Boolean).join(' · '),
            chevron: false
          })
        )
        .concat(
          Array.from({ length: Math.min(reste, 6) }, () =>
            BV.ligne({ avant: `<span class="bv-vide">${P('plus')}</span>`, titre: 'Place libre' })
          )
        ),
      { detail: `${gens(p).length} sur ${gens(p).length + M.reste(p)}` }
    );
  };
  const attente = p => {
    const l = p.play.wait || [];
    return l.length ? B.groupe('En attente', B.gens(l)) : '';
  };
  const mot = (p, avecTitre) => {
    const titre = avecTitre && !p.play && !p.nv ? M.titre(p) : '',
      txt = X.texte(p);
    return `<article class="carte pile bv-lue" data-pub="${esc(p.id)}">${auteur(p)}${titre ? `<h2 class="bv-grand-titre">${esc(titre)}</h2>` : ''}${txt ? `<p class="t-corps bv-pub__texte">${BV.texte(txt)}</p>` : ''}${medias(p)}${MUR.plus(p)}</article>`;
  };
  const ref = p => 'p:' + p.id;
  const ecrire = p => B.ecrire(ref(p));
  /* une réponse attendue : le bouton en bas, et le champ sous les commentaires */
  const avecReponse = (p, gauche, droite) => {
    const g = B.repondre(p);
    return B.fiche({ gauche, droite: droite + (g ? ecrire(p) : ''), bas: g || ecrire(p), ou: g ? 'gauche' : 'droite' });
  };
  const estAnnonce = p => !estPartie(p) && !p.nv && !['poll', 'perf'].includes(p.kind);
  /* qui a voté quoi : les réponses d'un sondage du club sont visibles des adhérents */
  const votants = p => {
    const v = p.myBy || {},
      l = (p.opts || []).map((o, i) => [
        BV.net(Array.isArray(o) ? o[0] : o),
        Object.keys(v).filter(k => +v[k] === i && D.get('member', k))
      ]);
    return l.some(x => x[1].length)
      ? B.groupe(
          'Qui a voté ?',
          l
            .filter(x => x[1].length)
            .map(([nom, qui], i) =>
              B.deplier(
                `votes ${p.id} ${i}`,
                { avant: BV.visages(qui, 3), titre: nom, detail: BV.pluriel(qui.length, 'vote') },
                B.gens(qui)
              )
            )
            .join('')
        )
      : '';
  };
  /* un cours collectif : toutes les séances, chacune avec ses places */
  const seances = p => {
    const l = MUR.seances(p);
    return (
      (l[0] && l[0].ins.length ? B.inscrits('inscrits ' + p.id, l[0].ins) : '') +
      B.bloc(
        l.length > 1 ? 'Les autres séances' : '',
        l.slice(1, 13).map(x =>
          BV.ligne({
            picto: 'agenda',
            titre: `${BV.quand(x.d)}, ${MUR.nomTranche(x.tr).toLowerCase()}`,
            detail: [
              x.max ? `${x.ins.length} sur ${BV.pluriel(x.max, 'place')}` : BV.pluriel(x.ins.length, 'inscrit'),
              MUR.confirme(x)
            ]
              .filter(Boolean)
              .join(' · '),
            fin:
              x.pour || x.dedans
                ? B.agir(
                    x.dedans ? 'Me retirer' : x.max && x.ins.length >= x.max ? 'Attendre' : 'Je m’inscris',
                    'tranche',
                    `data-id="${esc(p.id)}" data-cle="${esc(x.cle)}"`,
                    !x.dedans
                  )
                : ''
          })
        )
      )
    );
  };
  const enseignant = k =>
    M.enseignants().some(m => m.id === k)
      ? B.bloc('Ton enseignant', [
          BV.ligne({ href: '#/enseignant/' + k, avant: BV.visage(k), titre: M.nom(k), detail: M.niveau(k) })
        ])
      : '';
  const infosJeu = p => {
    const y = p.play || p.nv || {};
    return B.infos([B.lieu(y.place), y.price && ['argent', y.price, 'Le prix']]);
  };
  /* tout ce qui est propre à une sorte, sous son dessin */
  const propre = p =>
    estPartie(p)
      ? B.tuiles([
          B.tuile({ sur: 'Niveau', nom: M.niveauPartie(p.play).replace(/^Niveau /, '') || 'Tous niveaux' }),
          B.tuile({ sur: 'Format', nom: jeuDe(p) || 'Padel' })
        ])
      : p.kind === 'poll'
        ? votants(p)
        : p.nv
          ? seances(p) + window.Programme.lecture(p.id, p.prog, p.nv.dates || []) + enseignant(p.nv.k || p.by)
          : '';
  V.publication = {
    a: p =>
      avecReponse(
        p,
        `${MUR.dessin(p, true)}${mot(p)}${propre(p)}${estPartie(p) ? attente(p) : ''}${infosJeu(p)}`,
        B.mots(ref(p))
      ),
    b: p =>
      avecReponse(
        p,
        `${B.titre(estPartie(p) ? etat(p) : M.titre(p) || M.sorte(p)[1])}${
          estPartie(p)
            ? B.tuiles([
                B.tuile({
                  fonce: true,
                  sur: dansPartie(p),
                  valeur: p.play.d ? B.jour(p.play.d) : '–',
                  detail: B.heure(p.play.time) || BV.net(p.play.date)
                }),
                B.tuile({
                  sur: jeuDe(p),
                  valeur: BV.net(p.play.sport) || 'Padel',
                  detail: M.niveauPartie(p.play) || 'Tous niveaux'
                })
              ]) +
              joueurs(p) +
              attente(p)
            : estAnnonce(p)
              ? ''
              : MUR.dessin(p, true) + propre(p)
        }${mot(p)}`,
        B.mots(ref(p), { style: 'lignes' })
      ),
    c: p => {
      const g = MUR.geste(p);
      return B.fiche({
        gauche: `${
          estPartie(p)
            ? `<article class="bv-fonce bv-resume"><div class="bv-resume__textes"><b>${esc(quandPartie(p))}</b><span>${esc([etat(p), M.niveauPartie(p.play)].filter(Boolean).join(' · '))}</span></div>${g ? B.surFonce(g.nom, g.a, g.donnees, g) : ''}</article>`
            : estAnnonce(p)
              ? ''
              : MUR.dessin(p, true)
        }${mot(p, true)}${estPartie(p) ? B.inscrits('joueurs ' + p.id, gens(p), 'joueur') : propre(p)}`,
        droite: B.mots(ref(p), { style: 'rapide' }),
        bas: ecrire(p)
      });
    }
  };

  /* ================= Événement ================= o : { p, ins, att, fini, qui } ================= */
  const prevu = p => BV.maj(B.dans(p.d));
  const heures = p => (p.h1 ? BV.maj(`${B.heure(p.h1)}${p.h2 ? ' – ' + B.heure(p.h2) : ''}`) : '');
  const jourDe = p =>
    p.d2 && p.d2 !== p.d
      ? `Du ${BV.date(p.d).getDate()} au ${BV.date(p.d2).getDate()} ${BV.MOIS[BV.date(p.d2).getMonth()]}`
      : BV.jourLong(p.d);
  const libres = o => (+o.p.cap ? Math.max(0, +o.p.cap - o.ins.length) : null);
  const dejaLa = (o, k) => ['yes', 'wait'].includes((o.p.myBy || {})[k]);
  const pour = (o, k, v) => `data-id="${esc(o.p.id)}" data-k="${esc(k)}" data-v="${v}"`;
  const reponse = o => k => {
    const v = (o.p.myBy || {})[k],
      plein = M.complet(o.p) && v !== 'yes',
      la = dejaLa(o, k);
    return BV.ligne({
      avant: BV.visage(k),
      titre: B.toi(k),
      detail:
        v === 'yes'
          ? 'Inscrit'
          : v === 'wait'
            ? 'En liste d’attente'
            : v === 'maybe'
              ? 'Peut-être'
              : 'Pas encore répondu',
      fin: la
        ? B.agir(k === D.moi ? 'Me retirer' : 'Retirer', 'repondreEvent', pour(o, k, ''))
        : B.agir(
            plein ? 'Liste d’attente' : k === D.moi ? 'Je viens' : 'Inscrire',
            'repondreEvent',
            pour(o, k, plein ? 'wait' : 'yes'),
            k === D.moi
          )
    });
  };
  const famille = o => (o.qui.length ? B.famille(o.qui, reponse(o)) : '');
  const aide = o => {
    const l = o.p.vol || [];
    return l.length || M.equipe()
      ? BV.ligne({
          picto: 'coeur',
          titre: 'Coup de main',
          detail: l.map(k => BV.prenom(M.nom(k))).join(', ') || 'Aider à organiser',
          fin: M.equipe()
            ? B.agir(l.includes(D.moi) ? 'Me retirer' : 'J’aide', 'aider', `data-id="${esc(o.p.id)}"`)
            : ''
        })
      : '';
  };
  const infos = o => {
    const p = o.p;
    return B.infos([
      ['horloge', BV.dateDe(p.d, p.d2, p.h1, p.h2)],
      B.lieu(p.place),
      p.price && ['argent', p.price, 'Le prix'],
      p.tenup && ['info', p.tenup, 'À prévoir'],
      p.pay && ['argent', p.pay, 'Le paiement'],
      p.reg === 'ext' && !o.fini && ['info', 'L’inscription se fait auprès du club'],
      !o.fini && B.agenda(p.id)
    ]);
  };
  const coup = o => (aide(o) ? B.bloc('L’organisation', [aide(o)]) : '');
  const attendent = o => (o.att.length ? B.groupe('Liste d’attente', B.gens(o.att)) : '');
  const compte = o =>
    `${BV.pluriel(o.ins.length, 'inscrit')}${+o.p.cap ? ` sur ${+o.p.cap}` : ''}${o.att.length ? `, ${o.att.length} en attente` : ''}`;
  /* un stage : ses jours, à toute heure ; un événement : son billet */
  const autresChezMoi = o => B.bloc('Chez toi', o.qui.filter(k => k !== D.moi).map(reponse(o)));
  const programme = p => (p.stage ? window.Programme.lecture(p.id, p.prog, MUR.joursDe(p)) : '');
  /* l'organisateur règle le programme depuis la page */
  const regler = o =>
    o.p.stage && !o.fini && BV.peutProgrammer(o.p) ? window.Programme.ligne(o.p.id, o.p.prog, MUR.joursDe(o.p)) : '';
  V.evenement = {
    a: o => {
      const p = o.p,
        n = p.stage ? MUR.joursDe(p).length : 0;
      return avecReponse(
        p,
        `${B.image(p.img)}${MUR.dessin(p, true)}${regler(o)}${B.tuiles([
          p.h1 && B.tuile({ sur: 'Horaires', valeur: B.heure(p.h1), detail: p.h2 ? 'à ' + B.heure(p.h2) : '' }),
          n > 1
            ? B.tuile({ sur: 'Durée', valeur: BV.pluriel(n, 'jour'), detail: prevu(p) || '' })
            : !o.fini && B.tuile({ sur: 'C’est', valeur: prevu(p), detail: BV.jourCourt(p.d) })
        ])}${autresChezMoi(o)}${B.texte(p.body)}${infos(o)}`,
        `${p.stage ? enseignant(p.by) : ''}${B.inscrits('inscrits ' + p.id, o.ins)}${attendent(o)}${coup(o)}${B.mots(ref(p))}`
      );
    },
    b: o => {
      const p = o.p,
        img = BV.image(p.img),
        moi = o.qui.includes(D.moi) && !dejaLa(o, D.moi),
        plein = M.complet(p);
      return B.fiche({
        gauche: `<article class="bv-fonce bv-affichette${img ? ' bv-affichette--photo' : ''}">${img ? `<img src="${esc(img)}" alt="">` : ''}<div class="bv-affichette__haut"><span class="bv-affichette__date"><b>${BV.date(p.d).getDate()}</b>${esc(BV.moisCourt(BV.date(p.d).getMonth()))}</span>${o.fini ? B.puce('Terminé') : libres(o) != null ? B.puce(libres(o) ? BV.pluriel(libres(o), 'place') : 'Complet') : ''}</div><div><h2>${esc(M.titre(p))}</h2><p>${esc([heures(p), BV.net(p.place)].filter(Boolean).join(' · '))}</p></div></article>${programme(p)}${regler(o)}${B.texte(p.body)}${B.bloc(
          'À savoir',
          o.qui
            .filter(k => k !== D.moi || dejaLa(o, k))
            .map(reponse(o))
            .concat(aide(o))
        )}${infos(o)}`,
        droite: `${o.ins.length ? B.deplier('inscrits ' + p.id, { avant: BV.visages(o.ins, 3), titre: compte(o) }, B.gens(o.ins)) : ''}${attendent(o)}${B.motsReplies(ref(p), 'mots ' + p.id)}`,
        bas: moi
          ? BV.bouton(plein ? 'Liste d’attente' : 'Je viens', 'repondreEvent', {
              id: p.id,
              genre: 'principal',
              plein: true,
              attr: ` data-k="${esc(D.moi)}" data-v="${plein ? 'wait' : 'yes'}"`
            })
          : '',
        ou: 'gauche'
      });
    },
    c: o => {
      const p = o.p,
        reste = o.qui.filter(k => !dejaLa(o, k)),
        v = M.complet(p) ? 'wait' : 'yes',
        nom = k => (k === D.moi ? 'Je viens' : 'Inscrire ' + B.toi(k)),
        autre = reste.find(k => k !== D.moi),
        tous =
          reste.length === 2 && reste.includes(D.moi) ? `Je viens avec ${B.toi(autre)}` : 'Inscrire toute la famille';
      return B.fiche({
        gauche: `${B.titre(M.titre(p))}${B.groupe(
          BV.pluriel(o.ins.length, 'inscrit'),
          B.trombi(
            o.ins,
            reste.map(k => ({ nom: B.toi(k) + '\u00a0?', a: 'repondreEvent', donnees: pour(o, k, v) }))
          ) || '<p class="bv-libre">Personne pour l’instant.</p>',
          libres(o) != null
            ? `<span>${libres(o) ? BV.pluriel(libres(o), 'place libre', 'places libres') : 'Complet'}</span>`
            : ''
        )}${
          reste.length > 1
            ? BV.bouton(tous, 'venirTous', {
                id: p.id,
                genre: 'principal',
                plein: true,
                attr: ` data-l="${esc(reste.join('|'))}" data-v="${v}"`
              }) +
              `<div class="bv-cote">${reste.map(k => BV.bouton(k === D.moi ? 'Juste moi' : 'Juste ' + B.toi(k), 'repondreEvent', { id: p.id, attr: ` data-k="${esc(k)}" data-v="${v}"` })).join('')}</div>`
            : reste.length
              ? BV.bouton(v === 'wait' ? 'Liste d’attente' : nom(reste[0]), 'repondreEvent', {
                  id: p.id,
                  genre: 'principal',
                  plein: true,
                  attr: ` data-k="${esc(reste[0])}" data-v="${v}"`
                })
              : ''
        }${B.bloc('Déjà inscrits chez toi', o.qui.filter(k => dejaLa(o, k)).map(reponse(o)))}${attendent(o)}${infos(o)}`,
        droite: `${B.image(p.img)}${programme(p)}${regler(o)}${B.texte(p.body)}${coup(o)}${B.mots(ref(p), { style: 'rapide' })}`,
        bas: ecrire(p)
      });
    }
  };
  BV.A.venirTous = d => {
    // les dernières places partent dans l'ordre ; les suivants vont en liste d'attente
    d.l.split('|').forEach(k => M.repondreEvent(d.id, k, M.complet(D.get('post', d.id)) ? 'wait' : 'yes'));
    BV.dire(d.v === 'wait' ? 'En liste d’attente' : 'Inscriptions faites');
  };
})();
