/* Nouvelle /Buvette — buvette/fetes-moments.js : quand jouer une fête (les scènes : fetes.js).
   En arrivant sur l'accueil, l'appli compare ce que dit le club à ce qui est déjà fêté : une seule fête à la fois,
   jamais deux fois la même, sur aucun appareil. À la première ouverture, tout ce qui est déjà acquis est noté sans rien jouer.
   prefs.fetes = { tr: {trophée: palier}, ca: cadre, pt: points, co: cours, an: années, vu: dernier jour d'ouverture,
                   vs: [publications et rencontres déjà fêtées], se: [lundis des semaines actives], sn: série fêtée, h: [mes fêtes] } */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    B = BV.B;
  const COURS = [10, 30, 75, 150, 250],
    POINTS = [100, 300, 800, 2000, 3500, 7500],
    SERIES = [3, 5, 8, 12, 16, 20, 26, 36, 52],
    JOURS_FRAIS = 21, // un tournoi, une rencontre ou un coup de main se fête dans les trois semaines
    ENTRE = 10 * 60e3; // dix minutes au moins entre deux fêtes
  const palier = (l, n) => l.filter(x => n >= x).pop() || 0;

  /* ---------- la série : les semaines où je suis venu au club ---------- */
  /* une séance où j'étais présent, une partie, une rencontre, un tournoi ou une partie notée dans mon carnet */
  const joursActifs = () => {
    const a = BV.auj(),
      l = [];
    D.liste('seance').forEach(s => (s.pres || {})[D.moi] === 'P' && l.push(s.d));
    D.liste('post').forEach(p => {
      if (
        p.kind === 'play' &&
        p.play &&
        (p.by === D.moi || (p.play.in || []).includes(D.moi)) &&
        (p.play.in || []).length
      )
        l.push(p.play.d);
      if (p.kind === 'jatour' && (p.ja || {}).status === 'done' && M.inscriptionJa(p, D.moi)) l.push(p.d);
    });
    M.rencontres().forEach(r => aJoue(r) && l.push(r.d));
    if (M.carnet) M.carnet().forEach(x => l.push(x.d));
    return l.filter(d => /^\d{4}-\d\d-\d\d$/.test(d || '') && d <= a);
  };
  const aJoue = r =>
    r.st === 'done' && ((r.lineup || {})[D.moi] === 'T' || (r.ms || []).some(m => m.a === D.moi && m.st === 'done'));
  const semaines = (gardees = []) => [...new Set(gardees.concat(joursActifs().map(BV.lundi)))].sort().slice(-80);
  /* on remonte depuis cette semaine ; une semaine sans venir est pardonnée, deux de suite arrêtent la série */
  const longueur = l => {
    const s = new Set(l),
      ici = BV.lundi(BV.auj());
    let n = 0,
      trous = 0;
    for (let d = ici; trous < 2; d = BV.plus(d, -7)) {
      if (s.has(d)) {
        n++;
        trous = 0;
      } else if (d !== ici) trous++;
    }
    return n;
  };
  M.serieClub = () => longueur(semaines((D.prefs().fetes || {}).se));

  /* ---------- ce qui attend d'être fêté : [scène, ce qu'elle montre, noter que c'est fait] ---------- */
  const attente = f => {
    const a = BV.auj(),
      frais = d => !!d && d <= a && d >= BV.plus(a, -JOURS_FRAIS),
      c = (D.comptes || {})[D.moi] || {},
      vues = new Set(f.vs || []),
      out = [],
      une = (id, nom, d) =>
        vues.has(id) ||
        out.push([
          nom,
          d,
          g =>
            (g.vs = (g.vs || [])
              .filter(x => x !== id)
              .concat(id)
              .slice(-60))
        ]);
    if (f.vu && f.vu <= BV.plus(a, -JOURS_FRAIS)) {
      const p = M.parties().find(x => M.reste(x) && x.by !== D.moi && !(x.play.in || []).includes(D.moi) && x.play.d);
      const txt = p
        ? `${BV.quand(p.play.d)}${p.play.time ? ' à ' + BV.net(p.play.time) : ''}, il manque ${BV.pluriel(M.reste(p), 'joueur')} pour une partie.`
        : 'Voici ce qui a bougé au club pendant ton absence.';
      out.push(['retour', { txt }, g => (g.vu = a)]);
    }
    D.liste('post').forEach(p => {
      const r = p.kind === 'jatour' && (p.ja || {}).status === 'done' && frais(M.finDe(p)) && p.ja.results;
      const g = r && r.find(x => +x.place === 1 && (x.k || []).includes(D.moi));
      if (g) {
        const autre = g.k.find(k => k && k !== D.moi);
        une(p.id, 'tournoi', { nom: M.titre(p), avec: autre ? BV.prenom(M.nom(autre)) : '' });
      }
    });
    M.rencontres().forEach(r => {
      if (!frais(r.d) || !aJoue(r) || !r.fin || !(+r.fin[0] > +r.fin[1])) return;
      const qui = new Set(Object.keys(r.lineup || {}).filter(k => r.lineup[k] === 'T'));
      (r.ms || []).forEach(m => typeof m.a === 'string' && qui.add(m.a));
      une(r.id, 'equipe', {
        nom: M.nomEquipe(r.tid),
        score: r.fin.join(' à '),
        contre: BV.net(r.opp) || 'l’équipe d’en face',
        qui: [...qui].slice(0, 5)
      });
    });
    const cadre = BV.rang(M.points(D.moi));
    if (cadre > (f.ca || 0)) out.push(['cadre', { n: cadre }, g => (g.ca = cadre)]);
    M.trophees(D.moi).forEach(x => {
      if (x.n > ((f.tr || {})[x.id] || 0))
        out.push(['trophee', { id: x.id, n: x.n }, g => (g.tr = { ...g.tr, [x.id]: x.n })]);
    });
    const n = longueur(semaines(f.se)),
      s = palier(SERIES, n);
    if (s > (f.sn || 0)) out.push(['serie', { n }, g => (g.sn = s)]);
    if ((+c.fidele || 0) > (f.an || 0)) out.push(['an', { n: +c.fidele }, g => (g.an = +c.fidele)]);
    const cours = palier(COURS, +c.pres || 0);
    if (cours > (f.co || 0)) out.push(['cinq', { n: cours }, g => (g.co = cours)]);
    D.liste('post').forEach(
      p =>
        (p.vol || []).includes(D.moi) &&
        frais(M.finDe(p)) &&
        M.finDe(p) < a &&
        une('v:' + p.id, 'aide', { nom: M.titre(p) || 'Cet événement' })
    );
    const tot = M.points(D.moi),
      pts = palier(POINTS, tot),
      suite = BV.CADRES[cadre + 1];
    if (pts > (f.pt || 0))
      out.push([
        'points',
        { n: tot, reste: suite ? suite[1] - tot : 0, cadre: suite ? suite[0] : '' },
        g => (g.pt = pts)
      ]);
    return out;
  };

  /* ---------- jouer ---------- */
  const garder = (f, nom, d) => (f.h = [{ n: nom, d, at: Date.now() }].concat(f.h || []).slice(0, 12));
  let derniere = 0,
    minuterie = 0;
  const libre = () => !BV.enFete() && !document.querySelector('dialog[open]') && document.visibilityState === 'visible';
  const examiner = () => {
    if (!D.moi || !D.valide || BV.S.vue !== 'accueil' || !libre() || !D.scores) return;
    const f = D.prefs().fetes,
      a = BV.auj(),
      g = BV.copie(f || {});
    const l = attente(g);
    if (!f) l.forEach(x => x[2](g));
    g.se = semaines(g.se);
    // la série a été coupée : la prochaine se fêtera à nouveau
    g.sn = Math.min(g.sn || 0, palier(SERIES, longueur(g.se)));
    const une = f && !D.prefs().fetesNon && Date.now() - derniere > ENTRE && l[0];
    if (une) {
      une[2](g);
      garder(g, une[0], une[1]);
      derniere = Date.now();
    }
    if (!une || une[0] === 'retour' || !(f.vu <= BV.plus(a, -JOURS_FRAIS))) g.vu = a;
    if (JSON.stringify(g) !== JSON.stringify(f)) D.garderPref(p => (p.fetes = g));
    if (une) BV.feter(une[0], une[1]);
  };
  BV.apresDessin.push(() => {
    clearTimeout(minuterie);
    minuterie = setTimeout(examiner, 900);
  });
  document.addEventListener('visibilitychange', () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(examiner, 900);
  });
  /* tout de suite, après un geste (match gagné) : dès que le panneau est refermé */
  BV.feterVite = (nom, d) => {
    let n = 0;
    const essai = () => {
      if (!libre()) return ++n < 20 && setTimeout(essai, 150);
      derniere = Date.now();
      D.garderPref(p => garder((p.fetes = p.fetes || {}), nom, d));
      BV.feter(nom, d);
    };
    setTimeout(essai, 250);
  };
  /* mes victoires d'affilée, la plus récente d'abord */
  M.suiteVictoires = () => {
    const l = M.carnet
      ? M.carnet().filter(x => x.g !== undefined)
      : (M.fiche(D.moi).res || []).map(r => ({ g: r.w ? 1 : 0 }));
    const i = l.findIndex(x => !x.g);
    return i < 0 ? l.length : i;
  };

  /* ---------- dans Trophées : revoir mes fêtes, ou ne plus en avoir ---------- */
  const NOMS = {
    serie: ['flamme', d => `${d.n} semaines d’affilée`],
    trophee: [
      'trophee',
      d => `${(M.trophees(D.moi).find(x => x.id === d.id) || {}).nom || 'Trophée'}, ${BV.PALIERS[d.n - 1]}`
    ],
    tournoi: ['trophee', d => 'Tournoi gagné, ' + d.nom],
    perf: ['etoile', d => 'Perf contre ' + (d.contre || 'mieux classé')],
    match: ['jouer', d => 'Match gagné' + (d.score ? ' ' + d.score : '')],
    cinq: ['cours', d => `${d.n} cours suivis`],
    aide: ['coeur', d => 'Coup de main, ' + d.nom],
    points: ['statistiques', d => BV.nombre(d.n) + ' points'],
    an: ['maison', d => BV.pluriel(d.n, 'an') + ' au club'],
    equipe: ['groupe', d => `${d.nom} gagne ${d.score}`],
    retour: ['club', () => 'De retour au club'],
    cadre: ['joueur', d => 'Cadre ' + (BV.CADRES[d.n] || [''])[0]]
  };
  BV.mesFetes = () => {
    const h = ((D.prefs().fetes || {}).h || []).filter(x => NOMS[x.n]),
      serie = M.serieClub();
    return `${serie > 1 ? `<div class="carte bv-serie"><img src="buvette/ko/trop-content.webp" alt="" width="72" height="72" loading="lazy"><span class="ligne__textes"><b class="t-carte">${serie} semaines d’affilée au club</b><span class="t-petit t-second">Une semaine sans venir ne casse pas ta série.</span></span></div>` : ''}<div class="reglages__groupe"><label class="ligne-reglage"><span class="ligne-reglage__nom"><b class="t-corps-fort">Écrans de récompense</b><span class="t-petit t-second appareil__detail">Une animation quand tu franchis un cap.</span></span><span class="interrupteur"><input type="checkbox" role="switch" data-fetes${D.prefs().fetesNon ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label></div>${B.bloc(
      'Revoir mes fêtes',
      h.map((x, i) =>
        BV.ligne({
          a: 'revoirFete',
          id: String(i),
          picto: window.SoclePictos[NOMS[x.n][0]] ? NOMS[x.n][0] : 'etoile',
          titre: NOMS[x.n][1](x.d || {}),
          detail: BV.depuis(x.at),
          chevron: false,
          fin: BV.P('jouer')
        })
      )
    )}`;
  };
  document.addEventListener('change', ev => {
    if (ev.target.matches && ev.target.matches('[data-fetes]'))
      D.garderPref(p => {
        if (ev.target.checked) delete p.fetesNon;
        else p.fetesNon = 1;
      });
  });
  BV.A.revoirFete = d => {
    const x = ((D.prefs().fetes || {}).h || []).filter(y => NOMS[y.n])[+d.id];
    if (!x) return;
    if (D.prefs().fetesNon) return BV.dire('Écrans de récompense coupés', 'Rallume-les juste au-dessus.', 'info');
    BV.feter(x.n, x.d || {});
  };
})();
