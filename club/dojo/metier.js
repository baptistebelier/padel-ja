/* Nouvelle /Dojo — dojo/metier.js : ce que veulent dire les données pour un enseignant (groupes, séances, appel).
   Les calculs qui doivent donner le même résultat que le serveur passent par REGLES (regles.js, partagé). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    R = window.REGLES;
  const M = (DJ.M = {});

  /* ---------- personnes ---------- */
  M.nom = k => (D.get('member', k) || {}).n || (D.get('eleve', k) || {}).n || 'Élève';
  M.estMembre = k => !!D.get('member', k);

  /* ---------- groupes ---------- */
  /* les cours : groupes d'entraînement (collection group, type train) et cours ponctuels (collection cours) */
  M.groupes = () =>
    D.liste('group')
      .filter(g => g.type === 'train' && !g.old)
      .concat(D.liste('cours'));
  M.groupe = id => D.get('group', id) || D.get('cours', id);
  M.mesGroupes = () => M.groupes().filter(g => g.coach === D.moi);
  M.eleves = g => (g.mem || []).concat(g.ext || []);
  /* terminé : sa dernière date est passée (ou l'enseignant l'a terminé) */
  // un groupe dont la période est passée continue s'il a encore des séances posées à la main
  M.termine = g =>
    !!g.fini ||
    (!!g.to && g.to < DJ.auj() && !(g.extra || []).some(d => d >= DJ.auj() && !(g.cancel || []).includes(d))) ||
    (!!g.once && g.once < DJ.auj());
  /* « Mardi 19 h · 1 h 30 » */
  M.creneau = g =>
    g.once
      ? `${DJ.jourCourt(g.once)} · ${g.h || ''}`
      : g.libre
        ? 'Séances à poser'
        : `${DJ.maj(DJ.JOURS[g.day] || '')} ${g.h || ''}${g.dur ? ' · ' + g.dur : ''}`;

  /* ---------- séances ---------- */
  M.idSeance = (g, d) => g.id + '.' + d;
  const parGroupeEtJour = () =>
    D.uneFois('seances rangées', () => {
      const m = new Map();
      D.liste('seance').forEach(s => m.has(s.g + ' ' + s.d) || m.set(s.g + ' ' + s.d, s));
      return m;
    });
  M.seance = (g, d) => D.get('seance', M.idSeance(g, d)) || parGroupeEtJour().get(g.id + ' ' + d) || null;
  M.annulee = (g, d) => (g.cancel || []).includes(d);
  /* toutes les séances d'une période, triées par jour puis par heure.
     qui : 'moi' (celles que j'enseigne) ou 'tous' (tous les cours du club) */
  M.seances = (du, au, qui = 'moi') =>
    D.uneFois(`seances ${du} ${au} ${qui}`, () => compter(du, au, qui)).map(x => Object.assign({}, x));
  /* les jours à regarder pour un cours : le sien s'il est ponctuel, sinon toute la période */
  const joursDe = (du, au) => {
    const tous = [];
    for (let d = du; d <= au; d = DJ.plus(d, 1)) tous.push(d);
    return g => (g.once ? (g.once >= du && g.once <= au ? [g.once] : []) : tous);
  };
  const compter = (du, au, qui) => {
    const out = [],
      jours = joursDe(du, au);
    M.groupes().forEach(g => {
      for (const d of jours(g)) {
        if (!R.trainOn(g, d)) continue;
        const s = M.seance(g, d),
          coach = R.coachDe(g, d, s);
        if (qui === 'moi' && coach !== D.moi) continue;
        out.push({
          g,
          d,
          s,
          id: M.idSeance(g, d),
          h: R.hAt(g, d),
          dur: R.durAt(g, d),
          coach,
          annulee: M.annulee(g, d),
          lieu: (g.loc || {})[d] || g.defLoc || ''
        });
      }
    });
    return out.sort((a, b) => a.d.localeCompare(b.d) || DJ.minutes(a.h) - DJ.minutes(b.h));
  };
  /* mes séances dans tous mes clubs : celles du club ouvert, et celles que j'enseigne ailleurs (x.club : leur club).
     Leur identifiant « club~groupe.date » ouvre la séance dans son club (coque.js). */
  /* « toujours » : même quand un seul club est affiché (deux cours à la même heure, dans deux clubs) */
  M.partout = (du, au, qui = 'moi', toujours = false) => {
    const out = M.seances(du, au, qui);
    if (!D.tous && !toujours) return out;
    const jours = joursDe(du, au);
    D.autres.forEach(a => {
      const parId = new Map(),
        parJour = new Map(),
        cours = [];
      a.items.forEach((v, k) => {
        if (k.startsWith('seance/')) {
          parId.set(v.id, v);
          parJour.set(v.g + '.' + v.d, v);
        } else if (k.startsWith('cours/') || (k.startsWith('group/') && v.type === 'train' && !v.old)) cours.push(v);
      });
      cours.forEach(g => {
        for (const d of jours(g)) {
          if (!R.trainOn(g, d)) continue;
          const id = M.idSeance(g, d),
            s = parId.get(id) || parJour.get(id) || null;
          if (R.coachDe(g, d, s) !== a.moi) continue;
          out.push({
            g,
            d,
            s,
            id: a.id + '~' + id,
            club: a,
            h: R.hAt(g, d),
            dur: R.durAt(g, d),
            coach: D.moi,
            annulee: M.annulee(g, d),
            lieu: (g.loc || {})[d] || g.defLoc || ''
          });
        }
      });
    });
    return out.sort((a, b) => a.d.localeCompare(b.d) || DJ.minutes(a.h) - DJ.minutes(b.h));
  };
  /* mes séances passées, tous clubs réunis : combien, et depuis quand */
  M.passees = () => {
    let debut = '';
    const voir = (v, moi) => {
      const d = v.once || v.from;
      if (d && v.coach === moi && (!debut || d < debut)) debut = d;
    };
    D.liste('group')
      .concat(D.liste('cours'))
      .forEach(g => voir(g, D.moi));
    D.autres.forEach(a => a.items.forEach((v, k) => /^(cours|group)\//.test(k) && voir(v, a.moi)));
    const l = debut ? M.partout(debut, DJ.plus(DJ.auj(), -1), 'moi', true).filter(x => !x.annulee) : [];
    return { n: l.length, depuis: l.length ? l[0].d : '' };
  };
  M.trouver = id => {
    const i = id.lastIndexOf('.'),
      g = M.groupe(id.slice(0, i)),
      d = id.slice(i + 1);
    if (!g) return null;
    const s = M.seance(g, d);
    return {
      g,
      d,
      s,
      id,
      h: R.hAt(g, d),
      dur: R.durAt(g, d),
      coach: R.coachDe(g, d, s),
      annulee: M.annulee(g, d),
      lieu: (g.loc || {})[d] || g.defLoc || ''
    };
  };

  /* ---------- appel : Présent (P) ou Absent (A) ---------- */
  M.presences = x => R.presDe(x.s, x.g, x.d);
  /* l'appel s'écrit dans la séance (pres) et, pour les adhérents, dans le groupe (att), comme le lit /Buvette */
  M.marquer = (x, k, v) => {
    D.modifier('seance', x.s ? x.s.id : x.id, s => {
      s.g = x.g.id;
      s.d = x.d;
      s.pres = s.pres || {};
      if (v) s.pres[k] = v;
      else delete s.pres[k];
    });
    if (M.estMembre(k))
      D.modifier(D.get('group', x.g.id) ? 'group' : 'cours', x.g.id, g => {
        g.att = g.att || {};
        g.att[x.d] = g.att[x.d] || {};
        if (v) g.att[x.d][k] = v === 'P';
        else delete g.att[x.d][k];
      });
  };
  M.tousPresents = x => {
    const p = M.presences(x);
    M.eleves(x.g)
      .filter(k => !p[k])
      .forEach(k => M.marquer(x, k, 'P'));
  };
  M.ecrireSeance = (x, champs) =>
    D.modifier('seance', x.s ? x.s.id : x.id, s => {
      s.g = x.g.id;
      s.d = x.d;
      Object.keys(champs).forEach(k => {
        if (champs[k] === '' || champs[k] == null) delete s[k];
        else s[k] = champs[k];
      });
    });
  /* appel fait : au moins une présence notée */
  M.appelFait = x => Object.keys(M.presences(x)).length > 0;
})();
