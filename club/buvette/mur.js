/* Nouvelle /Buvette — buvette/mur.js : le dessin propre à chaque sorte de publication (Figma 154:2, 25/12/2026).
   Le même dessin sert sur le mur (petit, dans la carte de l'auteur) et en haut de la page ouverte (grand).
   BV.MUR.dessin(p, grand) → HTML ; BV.publication(p) → la carte entière sur le mur. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    X = BV.pub, // images, video, texte : fil.js
    esc = BV.esc;

  /* ---------- outils ---------- */
  const boite = (sorte, grand, corps) =>
    `<div class="bv-fonce bv-d bv-d--${sorte}"${grand ? ' data-grand' : ''}>${corps}</div>`;
  const marque = (texte, picto) => `<span class="bv-d__marque">${picto ? P(picto) : ''}${esc(texte)}</span>`;
  const oui = (nom, a, donnees) => B.surFonce(nom, a, donnees, { oui: true });
  const non = (nom, a, donnees, picto) => B.surFonce(nom, a, donnees, { picto });
  const vers = (nom, href) => `<a class="bv-sur-fonce" href="${href}">${esc(nom)}</a>`;
  const id = p => `data-id="${esc(p.id)}"`;
  const moisDe = d => BV.moisCourt(BV.date(d).getMonth());
  /* ce que je peux répondre, une seule fois pour le mur et la page : { nom, a, donnees, oui, picto } */
  const geste = p => {
    const moi = (p.myBy || {})[D.moi],
      g = (nom, a, plus, o = {}) => ({ nom, a, donnees: `${id(p)} ${plus}`, ...o });
    if (p.kind === 'play' && p.play) {
      const y = p.play,
        jouer = (nom, v, o) => g(nom, 'jouer', `data-v="${v}"`, o);
      if (p.by === D.moi || (y.d && y.d < BV.auj())) return null;
      if ((y.in || []).includes(D.moi)) return jouer('Tu joues · Me retirer', '', { picto: 'cocher' });
      if ((y.wait || []).includes(D.moi)) return jouer('En attente · Me retirer', '', { picto: 'horloge' });
      return M.reste(p) ? jouer('Je joue', 'ok', { oui: true }) : jouer('Me mettre en attente', 'wait');
    }
    if (M.estTournoi(p)) {
      if (!BV.tournoiOuvert(p)) return null;
      const k = `data-k="${esc(D.moi)}"`;
      return M.inscriptionJa(p, D.moi)
        ? g('Inscrit · Me retirer', 'retirerJa', k, { picto: 'cocher' })
        : g('S’inscrire', 'inscrireJa', k, { oui: true });
    }
    if (p.kind !== 'event' || !p.d || p.reg === 'ext' || M.finDe(p) < BV.auj()) return null;
    const venir = (nom, v, o) => g(nom, 'repondreEvent', `data-k="${esc(D.moi)}" data-v="${v}"`, o);
    if (moi === 'yes')
      return venir(p.stage ? 'Inscrit · Me retirer' : 'Tu viens · Me retirer', '', { picto: 'cocher' });
    if (moi === 'wait') return venir('En attente · Me retirer', '', { picto: 'horloge' });
    if (M.complet(p)) return venir('Liste d’attente', 'wait');
    return venir(p.stage ? 'Je m’inscris' : 'Je viens', 'yes', { oui: true });
  };
  /* la même réponse, en bas de la page */
  B.repondre = p => {
    const g = geste(p);
    return g
      ? BV.bouton(g.nom, g.a, {
          genre: g.oui ? 'principal' : 'surface',
          plein: true,
          picto: g.picto || '',
          attr: ' ' + g.donnees
        })
      : '';
  };
  const bouton = g => (g ? B.surFonce(g.nom, g.a, g.donnees, g) : '');
  const jourDe = d => BV.maj(BV.JOURS[BV.date(d).getDay()]);
  const heures = p => (p.h1 ? `${B.heure(p.h1)}${p.h2 ? ' – ' + B.heure(p.h2) : ''}` : '');
  /* une case par place quand on peut les compter d'un regard, sinon une barre */
  const jauge = (n, max, nom = 'Inscrits') =>
    !max
      ? ''
      : max <= 16
        ? `<div class="bv-d__jauge" role="img" aria-label="${esc(nom)} : ${n} sur ${max}">${Array.from({ length: max }, (_, i) => `<i${i < n ? ' data-pris' : ''}></i>`).join('')}</div>`
        : `<div class="bv-fonce__barre">${B.barre(nom, n, max)}</div>`;
  const compte = (n, max, nom = 'inscrit', place = 'place') =>
    `<p class="bv-d__compte"><b>${BV.pluriel(n, nom)}</b>${max ? `<span>${max > n ? `Encore ${BV.pluriel(max - n, place)}` : 'Complet'}</span>` : ''}</p>`;
  const titre = txt => `<strong class="bv-d__titre">${esc(txt)}</strong>`;

  /* ---------- annonce ---------- */
  const annonce = (p, grand) =>
    M.titre(p)
      ? boite(
          'annonce',
          grand,
          `<span class="bv-d__haut">${marque(M.sorte(p)[1], M.sorte(p)[0])}${p.pin ? marque('Épinglé', 'etoile') : ''}</span>${titre(M.titre(p))}`
        )
      : '';

  /* ---------- partie : le terrain vu du dessus ---------- */
  const partie = (p, grand) => {
    const y = p.play || {},
      passee = !!y.d && y.d < BV.auj(),
      reste = M.reste(p),
      prendre = (geste(p) || {}).oui,
      l = [p.by, ...(y.in || [])],
      libres = passee ? 0 : Math.min(reste, 6),
      place = i =>
        prendre && !i
          ? `<button class="bv-d__joueur" type="button" data-a="jouer" ${id(p)} data-v="ok" aria-label="Prendre cette place"><i>${P('plus')}</i><span>Place libre</span></button>`
          : `<span class="bv-d__joueur"><i>${P('plus')}</i><span>Place libre</span></span>`;
    return boite(
      'partie',
      grand,
      `<div class="bv-d__tete"><strong class="bv-d__quand">${esc(y.d ? B.jourHeure(y.d, y.time) : BV.net(y.date) || 'Date à choisir')}</strong><span class="bv-d__detail">${esc([y.sport, y.fmt, y.dur, M.niveauPartie(y)].filter(Boolean).map(BV.net).join(' · '))}</span></div>
      <div class="bv-d__terrain" data-n="${l.length + libres}">${l
        .map(
          k => `<a class="bv-d__joueur" href="#/adherent/${esc(k)}">${BV.visage(k)}<span>${esc(B.toi(k))}</span></a>`
        )
        .concat(Array.from({ length: libres }, (_, i) => place(i)))
        .join('')}</div>
      <p class="bv-d__compte"><b>${passee ? 'Partie passée' : reste ? `Il manque ${BV.pluriel(reste, 'joueur')}` : 'Partie complète'}</b></p>${grand ? '' : B.actions(bouton(geste(p)))}`
    );
  };

  /* ---------- le match d'un joueur : le tableau d'affichage ---------- */
  const setsDe = sc =>
    BV.net(sc)
      .split(/[\s,;]+/)
      .map(s => s.match(/^(\d{1,2})[-/](\d{1,2})/))
      .filter(Boolean)
      .map(m => [+m[1], +m[2]]);
  const perf = (p, grand) => {
    const r = p.res || {},
      s = setsDe(r.sc),
      rang = (nom, avant, i) =>
        `<tr${!!r.w === !i ? ' data-gagne' : ''}><th scope="row"><span>${avant}<span>${esc(nom)}</span></span></th>${s.map(x => `<td${x[i] > x[1 - i] ? ' data-gagne' : ''}>${x[i]}</td>`).join('')}</tr>`;
    return boite(
      'score',
      grand,
      `<span class="bv-d__haut">${marque(r.w ? 'Gagné' : 'Perdu', r.w ? 'cocher' : '')}${r.perf ? marque('Perf', 'etoile') : ''}${r.fin ? marque('Finale', 'trophee') : ''}</span>${
        s.length
          ? `<table class="bv-d__tableau"><caption class="lecteur">Score : ${esc(BV.net(r.sc))}</caption><tbody>${rang(B.toi(p.by), BV.visage(p.by, 32), 0)}${rang(`${BV.net(r.opp) || 'Adversaire'}${r.or ? ` (${BV.net(r.or)})` : ''}`, '', 1)}</tbody></table>`
          : `${titre(BV.net(r.sc) || 'Match joué')}<span class="bv-d__detail">${esc(r.opp ? `Contre ${BV.net(r.opp)}${r.or ? ` (${BV.net(r.or)})` : ''}` : '')}</span>`
      }${r.ctx ? `<span class="bv-d__detail">${esc(BV.net(r.ctx))}</span>` : ''}`
    );
  };

  /* ---------- événement : un billet à souche ---------- */
  const evenement = (p, grand) => {
    const ins = M.inscrits(p),
      cap = +p.cap || 0;
    return boite(
      'billet',
      grand,
      `<div class="bv-d__billet"><span class="bv-d__souche"><span>${esc(jourDe(p.d))}</span><b>${BV.date(p.d).getDate()}</b><span>${esc(moisDe(p.d))}</span></span><div class="bv-d__tete"><strong class="bv-d__quand">${esc(M.titre(p))}</strong><span class="bv-d__detail">${esc([p.d2 && p.d2 !== p.d ? 'jusqu’au ' + BV.jourCourt(p.d2).toLowerCase() : '', heures(p), BV.net(p.place)].filter(Boolean).join(' · '))}</span></div></div>
      <div class="bv-d__qui">${ins.length ? BV.visages(ins, 4) : ''}${compte(ins.length, cap)}</div>${cap ? jauge(ins.length, cap) : ''}${M.finDe(p) < BV.auj() ? marque('Terminé') : grand ? '' : p.reg === 'ext' ? '<span class="bv-d__detail">L’inscription se fait auprès du club.</span>' : B.actions(bouton(geste(p)))}`
    );
  };

  /* ---------- stage : une case par jour ; en grand, le programme du jour choisi ---------- */
  const PR = window.Programme;
  const joursDe = p => {
    const l = [];
    for (let d = p.d; d && d <= M.finDe(p) && l.length < 14; d = BV.plus(d, 1)) l.push(d);
    return l;
  };
  const stage = (p, grand) => {
    const ins = M.inscrits(p),
      cap = +p.cap || 0;
    const carte = boite(
      'stage',
      grand,
      `<div class="bv-d__tete"><strong class="bv-d__quand">${esc(M.titre(p))}</strong><span class="bv-d__detail">${esc([heures(p), BV.net(p.place)].filter(Boolean).join(' · '))}</span></div>
      ${
        grand && PR.existe(p.prog, joursDe(p))
          ? PR.bandeVue(p.id, p.prog, joursDe(p))
          : `<ol class="bv-d__jours">${joursDe(p)
              .map(
                d =>
                  `<li${d < BV.auj() ? ' data-passe' : ''}><span>${esc(jourDe(d).slice(0, 3))}.</span><b>${BV.date(d).getDate()}</b>${P('jouer')}</li>`
              )
              .join('')}</ol>`
      }${compte(ins.length, cap)}${jauge(ins.length, cap)}${
        M.finDe(p) < BV.auj()
          ? marque('Terminé')
          : `<div class="bv-d__fin">${p.price ? `<b class="bv-d__prix">${esc(BV.net(p.price))}</b>` : ''}${grand ? '' : p.reg === 'ext' ? '<span class="bv-d__detail">Inscription auprès du club</span>' : bouton(geste(p))}</div>`
      }`
    );
    return grand ? carte + PR.duJour(p.id, p.prog, joursDe(p)) : carte;
  };

  /* ---------- cours collectif par niveaux ---------- */
  /* les séances ouvertes, la mienne d'abord : [{ d, tr, cle, ins, max, pour, dedans }] */
  const seances = p => {
    const nv = p.nv || {},
      n = M.fiche(D.moi)[nv.sport === 'Tennis' ? 'r' : 'pl'],
      rang = x => (nv.sport === 'Tennis' ? window.REGLES.RANKS.indexOf(x) : +x),
      pour = tr => n != null && rang(n) >= rang(tr.lo) && rang(n) <= rang(tr.hi);
    return (nv.dates || [])
      .filter(d => d >= BV.auj())
      .flatMap(d =>
        (nv.tiers || []).map(tr => {
          const cle = d + '|' + tr.id,
            ins = (nv.ins || {})[cle] || [];
          return {
            d,
            tr,
            cle,
            ins,
            min: +tr.places || 0,
            max: Math.max(+tr.places || 0, +tr.max || 0),
            pour: pour(tr),
            dedans: ins.includes(D.moi)
          };
        })
      )
      .sort((a, b) => b.dedans - a.dedans || b.pour - a.pour || a.d.localeCompare(b.d));
  };
  const nomTranche = tr => BV.net(tr.nom) || `Niveau ${tr.lo} à ${tr.hi}`;
  const ronds = x =>
    `<div class="bv-places">${x.ins
      .slice(0, 12)
      .map(k => BV.visage(k))
      .join(
        ''
      )}${Array.from({ length: Math.min(12, Math.max(0, x.max - x.ins.length)) }, () => `<i>${P('plus')}</i>`).join('')}</div>`;
  const inscrire = (p, x) => {
    const a = `${id(p)} data-cle="${esc(x.cle)}"`;
    return x.dedans
      ? non('Inscrit · Me retirer', 'tranche', a, 'cocher')
      : !x.pour
        ? ''
        : x.max && x.ins.length >= x.max
          ? non('File d’attente', 'tranche', a)
          : oui('Je m’inscris', 'tranche', a);
  };
  const confirme = x =>
    !x.min ? '' : x.ins.length >= x.min ? 'Confirmé' : `Confirmé dès ${BV.pluriel(x.min, 'inscrit')}`;
  const collectif = (p, grand) => {
    const nv = p.nv || {},
      l = seances(p),
      x = l[0];
    if (!x) return boite('collectif', grand, `${titre(M.titre(p))}${marque('Terminé')}`);
    return boite(
      'collectif',
      grand,
      `<span class="bv-d__haut">${marque(BV.quand(x.d), 'agenda')}${marque(nomTranche(x.tr))}</span>
      <div class="bv-d__deux"><strong class="bv-d__heure">${esc(B.heure(nv.time) || '–')}</strong><div class="bv-d__tete"><strong class="bv-d__quand">${esc(M.titre(p))}</strong><span class="bv-d__detail">${esc([nv.sport, nv.dur, BV.net(nv.place)].filter(Boolean).join(' · '))}</span></div></div>
      ${ronds(x)}${compte(x.ins.length, x.max)}<div class="bv-d__fin">${nv.price ? `<b class="bv-d__prix">${esc(BV.net(nv.price))}</b>` : ''}${
        inscrire(p, x) ||
        `<span class="bv-d__detail">${M.fiche(D.moi).pl == null && nv.sport !== 'Tennis' ? 'Indique ton niveau dans Moi, Mon jeu.' : 'Ce n’est pas ton niveau.'}</span>`
      }${!grand && l.length > 1 ? vers('Autre séance', '#/publication/' + esc(p.id)) : ''}</div>${confirme(x) ? `<span class="bv-d__detail">${esc(confirme(x))}</span>` : ''}`
    );
  };

  /* ---------- tournoi ---------- */
  const places = p =>
    ((p.ja || {}).results || [])
      .slice()
      .sort((a, b) => (+a.place || 99) - (+b.place || 99))
      .filter(r => BV.net(r.n));
  const podium = l =>
    `<ol class="bv-d__podium">${[1, 2, 3]
      .map(n => [n, l.find(r => +r.place === n)])
      .filter(x => x[1])
      .map(
        ([n, r]) =>
          `<li data-place="${n}"><span>${esc(BV.net(r.n)).replace(' / ', '<br>')}</span><b><span class="lecteur">Place </span>${n}</b></li>`
      )
      .join('')}</ol>`;
  /* chercher un partenaire : dans un tournoi par paires, tant que je n'y suis pas */
  const cherche = p => !(p.ja || {}).ani && BV.tournoiOuvert(p) && !M.inscriptionJa(p, D.moi);
  const tournoi = (p, grand) => {
    const j = p.ja || {},
      e = M.etatTournoi(p),
      l = places(p),
      n = +j.count || 0,
      max = +j.max || 0,
      unite = j.ani ? 'joueur' : 'paire',
      cat = BV.net(j.cat).match(/^P\s?\d+$/i) ? BV.net(j.cat).toUpperCase() : '',
      sous = [
        p.d ? (p.d2 && p.d2 !== p.d ? `${BV.jourCourt(p.d)} – ${BV.jourCourt(p.d2)}` : BV.jourLong(p.d)) : '',
        BV.heureTournoi(j.time || p.h1),
        BV.net(p.place)
      ]
        .filter(Boolean)
        .join(' · ');
    if (e === 'fini' && l.length)
      return boite(
        'podium',
        grand,
        `<div class="bv-d__tete"><strong class="bv-d__quand">${esc(M.titre(p))}</strong><span class="bv-d__detail">${esc([sous, n ? BV.pluriel(n, unite) : ''].filter(Boolean).join(' · '))}</span></div>${podium(l)}`
      );
    return boite(
      'tournoi',
      grand,
      `<span class="bv-d__haut">${marque(e === 'fini' ? 'Terminé' : e === 'direct' ? 'En ce moment' : BV.tournoiOuvert(p) ? 'Inscriptions ouvertes' : 'À venir')}</span><div class="bv-d__deux">${cat ? `<strong class="bv-d__cat">${esc(cat)}</strong>` : ''}<div class="bv-d__tete"><strong class="bv-d__quand">${esc(cat && BV.net(j.gender) ? BV.net(j.gender) : M.titre(p))}</strong><span class="bv-d__detail">${esc(sous)}</span></div></div>${
        n || max ? compte(n, e === 'avenir' ? max : 0, unite) + (max ? jauge(n, max) : '') : ''
      }${
        !grand && BV.tournoiOuvert(p)
          ? B.actions(bouton(geste(p)) + (cherche(p) ? non('Je cherche', 'chercheJa', id(p), 'joueur') : ''))
          : ''
      }`
    );
  };

  /* ---------- sondage ---------- */
  const sondage = (p, grand) => {
    const v = Object.values(p.myBy || {}),
      moi = (p.myBy || {})[D.moi],
      clos = !!p.close && p.close < BV.auj(),
      vu = moi != null || clos,
      part = n => Math.round((100 * n) / (v.length || 1));
    return boite(
      'sondage',
      grand,
      `${titre(M.titre(p))}<div class="bv-d__votes" role="group" aria-label="Réponses">${(p.opts || [])
        .map((o, i) => {
          const n = v.filter(x => +x === i).length,
            ici = moi != null && +moi === i;
          return `<button class="bv-d__vote" type="button" data-a="voter" ${id(p)} data-v="${i}" aria-pressed="${ici}"${clos ? ' disabled' : ''}>${vu ? `<i style="width:${part(n)}%"></i>` : ''}${ici ? P('cocher') : ''}<span>${BV.t(Array.isArray(o) ? o[0] : o)}</span>${vu ? `<b>${part(n)} %</b>` : ''}</button>`;
        })
        .join(
          ''
        )}</div><span class="bv-d__detail">${esc([BV.pluriel(v.length, 'vote'), clos ? 'vote terminé' : p.close ? 'jusqu’au ' + BV.jourCourt(p.close).toLowerCase() : ''].filter(Boolean).join(' · '))}</span>`
    );
  };

  /* ---------- la rencontre d'une équipe ---------- */
  const setsMatch = m =>
    (m.sets || [])
      .filter(s => s && (s[0] != null || s[1] != null))
      .map(s => s.join('-'))
      .join(' ');
  const cases = r =>
    (r.ms || []).length
      ? `<ol class="bv-d__matchs">${r.ms
          .map((m, i) => {
            const fini = m.w != null && m.st === 'done',
              g = fini && +m.w === 0;
            return `<li${g ? ' data-gagne' : ''}><span>${esc(BV.net(m.l) || 'Match ' + (i + 1))}</span><b>${esc(setsMatch(m) || (fini ? '' : 'À jouer'))}</b><span class="lecteur">${fini ? (g ? 'gagné' : 'perdu') : ''}</span></li>`;
          })
          .join('')}</ol>`
      : '';
  const blason = nom => `<i class="bv-d__blason">${esc(BV.initiales(nom))}</i>`;
  /* suite : la réponse à la convocation, sur la page de la rencontre */
  const rencontre = (r, grand, suite = '') => {
    const e = BV.jeuEquipe.resultat(r),
      nous = M.nomEquipe(r.tid),
      eux = BV.net(r.opp) || 'Adversaire';
    return boite(
      'rencontre',
      grand,
      `<span class="bv-d__detail">${esc([r.d ? BV.quand(r.d) : BV.net(r.when), BV.net(r.comp)].filter(Boolean).join(' · '))}</span><div class="bv-d__camps"><span>${blason(nous)}${esc(nous)}</span><strong>${esc(BV.jeuEquipe.score(r) || B.heure(r.h) || 'contre')}</strong><span>${blason(eux)}${esc(eux)}</span></div>${e ? marque(e[1], e[1] === 'Gagné' ? 'cocher' : '') : ''}${cases(r)}${suite}`
    );
  };
  const deEquipe = (p, grand) => {
    const r = D.get('rec', p.rec || p.match);
    return r ? rencontre(r, grand) : annonce(p, grand);
  };

  /* ---------- le reste : partenaires, lien, mise en avant ---------- */
  const partenaires = p =>
    BV.liste(
      (p.partners || [])
        .map(i => D.get('partner', i))
        .filter(Boolean)
        .map(x =>
          BV.ligne({
            avant: x.logo ? `<img class="bv-logo-partenaire" src="${esc(BV.image(x.logo))}" alt="">` : '',
            picto: 'etoile',
            titre: BV.net(x.name),
            detail: BV.net(x.desc),
            href: BV.lienSur(x.url)
          })
        )
    );
  const PLUS = {
    ad: partenaires,
    promo: p => BV.evenementsPromus(p),
    cta: p =>
      BV.lienSur(p.url)
        ? `<a class="bouton bouton--surface bouton--plein" href="${esc(BV.lienSur(p.url))}" target="_blank" rel="noopener">${P('lien')}<span class="bouton__nom">${BV.t(p.label) || 'Ouvrir'}</span></a>`
        : ''
  };
  const DESSINS = {
    play: p => p.play && partie,
    perf: () => perf,
    poll: () => sondage,
    event: p => (p.trn ? tournoi : p.d ? (p.stage ? stage : evenement) : annonce),
    jatour: () => tournoi,
    jaint: () => tournoi,
    niveaux: p => p.nv && collectif,
    match: () => deEquipe,
    result: () => deEquipe
  };
  const dessin = (p, grand) => ((DESSINS[p.kind] || (() => annonce))(p) || annonce)(p, grand);
  BV.MUR = {
    dessin,
    geste,
    cherche,
    rencontre,
    podium,
    places,
    seances,
    nomTranche,
    confirme,
    ronds,
    inscrire,
    joursDe,
    setsMatch,
    plus: p => (PLUS[p.kind] ? PLUS[p.kind](p) : ''),
    /* un simple message : ni titre, ni date, ni vote */
    estMessage: p => ['annonce', 'msg'].includes(p.kind || 'annonce') && !M.titre(p)
  };

  /* « Je cherche » un partenaire : un commentaire sous le tournoi, que tout le club lit */
  BV.A.chercheJa = async d => {
    const p = D.get('post', d.id);
    if (
      !p ||
      !(await BV.confirmer({
        titre: 'Chercher un partenaire ?',
        texte: `Un commentaire à ton nom s’affiche sous « ${M.titre(p)} » : « Je cherche un partenaire. » Tout le club peut te répondre.`,
        oui: 'Publier',
        non: 'Pas maintenant'
      }))
    )
      return;
    D.modifier('msg', BV.nouvelId('m'), o =>
      Object.assign(o, { ref: 'p:' + p.id, by: D.moi, at: Date.now(), x: 'Je cherche un partenaire.' })
    );
    BV.dire('Message publié', 'Les réponses arrivent sous le tournoi.');
  };

  /* ================= La carte sur le mur ================= */
  BV.tetePub = (p, fin = '') => {
    const k = M.auteur(p),
      msg = BV.MUR.estMessage(p),
      il = BV.depuis(M.surMurLe(p)),
      dedans = `${BV.visage(k)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span><span class="ligne__detail">${esc([msg ? '' : M.sorte(p)[1], msg ? il : il.charAt(0).toLowerCase() + il.slice(1)].filter(Boolean).join(', '))}</span></span>`;
    return `<header class="bv-pub__tete">${k === 'club' ? `<span class="bv-pub__auteur">${dedans}</span>` : `<a class="bv-pub__auteur" href="#/adherent/${esc(k)}">${dedans}</a>`}${fin}</header>`;
  };
  /* le lien du pied : ce qu'on trouve en ouvrant */
  const suite = (p, n) => {
    if (p.kind === 'play') return ['Voir la partie'];
    if (p.kind === 'perf') return ['Voir le match'];
    if (p.kind === 'poll') return [Object.keys(p.myBy || {}).length ? 'Qui a voté ?' : 'Voir le sondage'];
    if (M.estTournoi(p)) return [places(p).length ? 'Tout le classement' : 'Voir le tournoi'];
    if (p.kind === 'event') return [p.stage ? 'Voir le programme' : 'Voir les inscrits'];
    if (p.kind === 'niveaux') return ['Voir les séances'];
    if (['match', 'result'].includes(p.kind) && D.get('rec', p.rec || p.match))
      return ['Voir la rencontre', '#/rencontre/' + esc(p.rec || p.match)];
    if (p.kind === 'journal') return ['Lire l’actu', '#/actu/' + esc(p.art)];
    if (p.kind === 'comm') return ['Voir la commission', '#/commission/' + esc(p.comm)];
    if (['ad', 'promo', 'cta'].includes(p.kind)) return ['Ouvrir'];
    return [BV.MUR.estMessage(p) && n > 1 ? `Voir les ${n} réponses` : BV.MUR.estMessage(p) ? 'Répondre' : 'Lire'];
  };
  const photo = (u, alt) =>
    BV.image(u)
      ? `<button class="bv-photo" type="button" data-a="voirPhoto" data-src="${esc(BV.image(u))}" aria-label="Agrandir la photo"><img src="${esc(BV.image(u))}" alt="${esc(alt)}" loading="lazy"></button>`
      : '';
  BV.publication = p => {
    const l = M.commentaires(p.id),
      n = l.length,
      der = l[n - 1],
      aime = M.aime(p),
      nl = (p.likers || []).length,
      txt = X.texte(p),
      msg = BV.MUR.estMessage(p),
      [nom, href = BV.lienPub(p)] = suite(p, n);
    return `<article class="bv-pub carte" data-pub="${esc(p.id)}">${BV.tetePub(p, `<button class="bouton-picto bouton-picto--plat" type="button" data-a="optionsPub" ${id(p)} aria-label="Options de la publication">${P('plusdoptions')}</button>`)}
      <div class="bv-pub__corps">${dessin(p)}${
        msg && txt
          ? `<div class="bv-pub__bulle"><p class="bv-pub__texte bv-pub__texte--court">${BV.texte(txt)}</p></div>`
          : txt
            ? `<p class="bv-pub__texte bv-pub__texte--court">${BV.texte(txt)}</p>`
            : ''
      }${X.images(p)
        .slice(0, 1)
        .map(u => photo(u, M.titre(p)))
        .join('')}${X.video(p)}${BV.MUR.plus(p)}${
        msg && der
          ? `<a class="bv-pub__reponse" href="${href}">${BV.visage(der.by, 32)}<span><b>${esc(B.toi(der.by))}</b> ${esc(BV.net(der.x).slice(0, 120) || 'Photo')}</span></a>`
          : ''
      }</div>
      <footer class="bv-pub__pied"><button class="bv-geste" type="button" data-a="aimer" ${id(p)} aria-pressed="${aime}" aria-label="${aime ? 'Ne plus aimer' : 'Aimer'}${nl ? ', ' + nl : ''}">${P('coeur')}${nl || ''}</button><button class="bv-geste" type="button" data-a="commenter" ${id(p)} aria-label="${n ? BV.pluriel(n, 'commentaire') : 'Commenter'}">${P('message')}${n || ''}</button><a class="bv-pub__suite" href="${href}">${esc(nom)}${P('droite')}</a></footer>
    </article>`;
  };
})();
