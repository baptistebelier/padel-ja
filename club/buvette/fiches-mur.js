/* Nouvelle /Buvette — buvette/fiches-mur.js : les trois affichages d'une publication et d'un événement. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    X = BV.pub; // corps, images, video, texte : ce que fil.js sait d'une publication

  /* ================= Publication ================= */
  const aimer = p => {
    const n = (p.likers || []).length,
      oui = M.aime(p);
    return `<button class="bv-coeur" type="button" data-a="aimer" data-id="${esc(p.id)}" aria-pressed="${oui}" aria-label="${oui ? 'Ne plus aimer' : 'Aimer'}">${P('coeur')}${n || 'J’aime'}</button>`;
  };
  const auteur = p => {
    const k = M.auteur(p),
      dedans = `${BV.visage(k)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span><span class="ligne__detail">${esc(BV.depuis(p.at))}${p.pin ? ' · Épinglé' : ''}</span></span>`;
    return `<div class="bv-pub__tete">${k === 'club' ? `<span class="bv-pub__auteur">${dedans}</span>` : `<a class="bv-pub__auteur" href="#/adherent/${esc(k)}">${dedans}</a>`}${aimer(p)}</div>`;
  };
  const medias = p =>
    X.images(p)
      .slice(0, 10)
      .map(u => B.image(u, M.titre(p)))
      .join('') + X.video(p);
  const estPartie = p => p.kind === 'play' && p.play;
  const jeuDe = p => [p.play.sport, p.play.fmt, p.play.dur].filter(Boolean).map(BV.net).join(', ');
  const gens = p => [p.by, ...(p.play.in || [])];
  const passee = p => !!p.play.d && p.play.d < BV.auj();
  /* ce que je peux faire d'une partie : [nom, valeur, orange] */
  const geste = p => {
    const y = p.play;
    if (passee(p) || p.by === D.moi) return null;
    if ((y.in || []).includes(D.moi)) return ['Me retirer', ''];
    if ((y.wait || []).includes(D.moi)) return ['Ne plus attendre', ''];
    return M.reste(p) ? ['Je joue', 'ok', true] : ['Me mettre en attente', 'wait'];
  };
  const etat = p =>
    passee(p) ? 'Partie passée' : M.reste(p) ? `Il manque ${BV.pluriel(M.reste(p), 'joueur')}` : 'Partie complète';
  const donnees = (p, g) => `data-id="${esc(p.id)}" data-v="${g[1]}"`;
  const jeuFonce = p => {
    const g = geste(p);
    return g ? B.surFonce(g[0], 'jouer', donnees(p, g), { oui: g[2] }) : '';
  };
  const jeuBas = p => {
    const g = geste(p);
    return g
      ? BV.bouton(g[0], 'jouer', {
          id: p.id,
          plein: true,
          genre: g[2] ? 'principal' : 'surface',
          attr: ` data-v="${g[1]}"`
        })
      : '';
  };
  const quandPartie = p => (p.play.d ? B.jourHeure(p.play.d, p.play.time) : BV.net(p.play.date) || 'Date à choisir');
  const dansPartie = p => (p.play.d ? BV.maj(B.dans(p.play.d)) : 'Partie');
  const partieFoncee = p =>
    B.fonce({
      sur: dansPartie(p),
      quand: quandPartie(p),
      nom: etat(p),
      detail: [jeuDe(p), M.niveauPartie(p.play)].filter(Boolean).join(' · '),
      suite: `${B.places(gens(p), passee(p) ? 0 : M.reste(p))}${B.actions(jeuFonce(p))}`
    });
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
  const sondageFonce = p => {
    const clos = p.close && p.close < BV.auj();
    return B.fonce({
      sur: clos ? 'Vote terminé' : 'Ton avis compte',
      quand: M.titre(p),
      suite: X.votes(p)
    });
  };
  const scoreFonce = p => {
    const r = p.res || {};
    return B.fonce({
      sur: [r.w ? 'Gagné' : 'Perdu', r.perf ? 'Perf' : ''].filter(Boolean).join(', '),
      quand: BV.net(r.sc),
      nom: r.opp ? `Contre ${BV.net(r.opp)}${r.or ? ` (${BV.net(r.or)})` : ''}` : '',
      detail: BV.net(r.ctx)
    });
  };
  /* la carte foncée ne sert qu'à ce qui se répond ou se compte ; une annonce reste une carte blanche */
  const tete = p =>
    estPartie(p) ? partieFoncee(p) : p.kind === 'poll' ? sondageFonce(p) : p.kind === 'perf' ? scoreFonce(p) : '';
  const mot = (p, grand) => {
    const dit = tete(p),
      titre = dit ? '' : M.titre(p),
      txt = X.texte(p);
    return `<article class="carte pile bv-lue" data-pub="${esc(p.id)}">${auteur(p)}${titre && !grand ? `<h2 class="bv-grand-titre">${esc(titre)}</h2>` : ''}${txt ? `<p class="t-corps bv-pub__texte">${BV.texte(txt)}</p>` : ''}${medias(p)}${dit ? '' : `<div class="bv-pub__corps">${X.corps(p)}</div>`}</article>`;
  };
  const ref = p => 'p:' + p.id;
  const ecrire = p => BV.composer(ref(p), 'Ton commentaire');
  V.publication = {
    a: p =>
      B.fiche({ gauche: tete(p) + mot(p) + (estPartie(p) ? attente(p) : ''), droite: B.mots(ref(p)), bas: ecrire(p) }),
    b: p => {
      const y = p.play || {},
        jeu = estPartie(p),
        g = jeu && geste(p);
      return B.fiche({
        gauche: `${B.titre(jeu ? etat(p) : M.titre(p) || M.sorte(p)[1])}${
          jeu
            ? B.tuiles([
                B.tuile({
                  fonce: true,
                  sur: dansPartie(p),
                  valeur: y.d ? B.jour(y.d) : '–',
                  detail: B.heure(y.time) || BV.net(y.date)
                }),
                B.tuile({
                  sur: jeuDe(p),
                  valeur: BV.net(y.sport) || 'Padel',
                  detail: M.niveauPartie(y) || 'Tous niveaux'
                })
              ]) +
              joueurs(p) +
              attente(p)
            : p.kind === 'poll'
              ? `<div class="carte pile">${X.corps(p)}</div>`
              : p.kind === 'perf'
                ? scoreFonce(p)
                : ''
        }${mot(p, true)}`,
        droite: B.mots(ref(p)) + (g ? ecrire(p) : ''),
        bas: g ? jeuBas(p) : ecrire(p),
        ou: g ? 'gauche' : 'droite'
      });
    },
    c: p =>
      B.fiche({
        gauche: `${
          estPartie(p)
            ? `<article class="bv-fonce bv-resume"><div class="bv-resume__textes"><b>${esc(quandPartie(p))}</b><span>${esc([etat(p), M.niveauPartie(p.play)].filter(Boolean).join(' · '))}</span></div>${jeuFonce(p)}</article>`
            : tete(p)
        }${mot(p)}${estPartie(p) ? B.inscrits('joueurs ' + p.id, gens(p), 'joueur') : ''}`,
        droite: B.mots(ref(p), { bulles: true }),
        bas: ecrire(p)
      })
  };

  /* ================= Événement ================= o : { p, ins, att, fini, qui } ================= */
  const prevu = p => p.p && BV.maj(B.dans(p.p.d));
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
  V.evenement = {
    a: o => {
      const p = o.p;
      return B.fiche({
        gauche: `${B.image(p.img)}${B.titre(M.titre(p))}${B.fonce({
          sur: o.fini ? 'Terminé' : prevu(o),
          quand: jourDe(p),
          nom: heures(p),
          detail: BV.net(p.place),
          suite: `${+p.cap ? `<div class="bv-fonce__barre">${B.barre('Inscrits', o.ins.length, +p.cap)}</div>` : ''}<p class="bv-fonce__compte"><b>${esc(compte(o))}</b>${libres(o) != null && !o.fini ? `<span>${libres(o) ? BV.pluriel(libres(o), 'place') : 'Complet'}</span>` : ''}</p>`
        })}${famille(o)}${B.texte(p.body)}${infos(o)}`,
        droite: `${B.inscrits('inscrits ' + p.id, o.ins)}${attendent(o)}${coup(o)}${B.mots(ref(p))}`,
        bas: ecrire(p)
      });
    },
    b: o => {
      const p = o.p,
        img = BV.image(p.img),
        moi = o.qui.includes(D.moi) && !dejaLa(o, D.moi),
        plein = M.complet(p);
      return B.fiche({
        gauche: `<article class="bv-fonce bv-affichette${img ? ' bv-affichette--photo' : ''}">${img ? `<img src="${esc(img)}" alt="">` : ''}<div class="bv-affichette__haut"><span class="bv-affichette__date"><b>${BV.date(p.d).getDate()}</b>${esc(BV.moisCourt(BV.date(p.d).getMonth()))}</span>${o.fini ? B.puce('Terminé') : libres(o) != null ? B.puce(libres(o) ? BV.pluriel(libres(o), 'place') : 'Complet') : ''}</div><div><h2>${esc(M.titre(p))}</h2><p>${esc([heures(p), BV.net(p.place)].filter(Boolean).join(' · '))}</p></div></article>${B.texte(p.body)}${B.bloc(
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
        droite: `${B.image(p.img)}${B.texte(p.body)}${coup(o)}${B.mots(ref(p), { bulles: true })}`,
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
