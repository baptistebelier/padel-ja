/* Nouvelle /Pista — pista/metier.js : ce que l'écran a besoin de savoir sur le tournoi ouvert.
   Tous les calculs viennent du moteur partagé avec le serveur (Engine : resolve, timeline, convocState…) ;
   ce fichier ne fait que les mettre en mots (noms des paires, « à suivre », « Vainqueur M12 »). */
(function () {
  const PI = window.PI,
    D = PI.D,
    E = window.Engine;
  const M = (PI.M = {});

  /* ---------- la liste des tournois ---------- */
  const fini = t => t.closed || (t.drawn && t.matches && t.done >= t.matches);
  /* en cours = tirage fait, matchs restants, pas clôturé (une seule définition) */
  M.enCours = () =>
    D.tournois
      .filter(t => t.drawn && !fini(t) && (t.matches || 0) > 0 && (t.dateStart || '') <= PI.auj())
      .sort((a, b) => (b.dateStart || '').localeCompare(a.dateStart || ''))[0] || null;
  M.aVenir = () =>
    D.tournois
      .filter(t => !fini(t) && (!t.dateStart || t.dateStart >= PI.auj()))
      .sort((a, b) => (a.dateStart || '').localeCompare(b.dateStart || ''));
  M.passes = () => D.tournois.filter(t => fini(t) || (t.dateStart && t.dateStart < PI.auj()));
  M.resume = t => {
    const quoi =
      t.type === 'animation' || t.kind === 'animation'
        ? PI.pluriel(t.players || 0, 'joueur')
        : PI.pluriel(t.pairs || 0, 'paire');
    return [t.dateStart ? PI.jourCourt(t.dateStart) : '', quoi].filter(Boolean).join(' · ');
  };
  M.sigle = t =>
    t.type === 'animation' || t.kind === 'animation' ? 'AM' : t.type === 'interne' ? 'IN' : String(t.category || 'T');

  /* ---------- le tournoi ouvert ---------- */
  const T = () => D.T;
  let cacheTl = null;
  /* horaires : début et fin prévus de chaque match (recalculés au plus toutes les 20 s, ou à chaque nouvel état) */
  M.horaires = () => {
    if (!T()) return {};
    if (!cacheTl || cacheTl.T !== T() || Date.now() - cacheTl.at > 20000)
      cacheTl = { T: T(), at: Date.now(), tl: E.timeline(T(), D.R) };
    return cacheTl.tl;
  };
  M.match = id => (T() ? T().matches.find(m => m.id === id) : null);
  M.paire = id => (T() ? T().pairs.find(p => p.id === id) : null);
  /* « Roux – Faure » */
  M.nomPaire = id => {
    const p = M.paire(id);
    if (p && p.fictif) return 'Paire fictive ' + (String(p.p1.last).match(/\d+/) || [''])[0];
    return p ? `${PI.nomJoueur(p.p1)} – ${PI.nomJoueur(p.p2)}` : '';
  };
  /* le nom d'un côté d'un match, même avant qu'on sache qui joue (« Vainqueur M12 », « 2e poule B ») */
  /* personne ne viendra de ce côté : un exempt, ou le perdant d'un match qui a un exempt */
  const vide = (m, s) => {
    const src = m['src' + s] || {};
    if (src.pair === 'BYE') return true;
    const x = src.from && M.match(src.from);
    if (!x || x.num) return false;
    const n = vide(x, 'A') + vide(x, 'B');
    return src.take === 'L' ? n > 0 : n === 2;
  };
  M.cote = (m, s) => {
    const r = D.R[m.id],
      id = r && r[s];
    if (id && id !== 'BYE') return M.nomPaire(id);
    const src = m['src' + s];
    if (!src) return 'À définir';
    if (src.poule) return `${src.rank}${src.rank === 1 ? 'er' : 'e'} poule ${src.poule}`;
    if (src.from) {
      const x = M.match(src.from);
      // un match sans numéro a un exempt : on montre directement qui en sort
      if (x && !x.num && src.take === 'W') {
        if (vide(x, 'B')) return M.cote(x, 'A');
        if (vide(x, 'A')) return M.cote(x, 'B');
      }
      return `${src.take === 'W' ? 'Vainqueur' : 'Perdant'} M${x && x.num ? x.num : '?'}`;
    }
    return 'Exempt';
  };
  M.reel = m => !D.R[m.id].staticBye;
  M.terrain = id => (T() ? T().courts.find(c => c.id === id) : null);
  M.nomTerrain = id => {
    const c = M.terrain(id);
    return c ? c.name : '';
  };
  M.sigleTerrain = id => {
    const c = M.terrain(id),
      i = T().courts.indexOf(c);
    const n = c && String(c.name).match(/\d+/);
    return 'T' + (n ? n[0] : i + 1);
  };

  /* le score d'un match : jeux de chaque set, côté A et côté B ; en direct, le jeu en cours */
  M.score = m => {
    const r = D.R[m.id];
    if (!r || !r.score) return null;
    const sets = r.score.sets.map(s => (s.stb ? { A: s.stb.A, B: s.stb.B, stb: true } : { A: s.A, B: s.B }));
    if (r.state === 'live' && !r.score.manual && !r.score.winner) {
      if (r.score.mode === 'stb')
        sets.push({
          A: r.score.points ? r.score.points.A : 0,
          B: r.score.points ? r.score.points.B : 0,
          enCours: true
        });
      else sets.push({ A: r.score.games.A, B: r.score.games.B, enCours: true });
    }
    return { sets, gagnant: r.score.winner || null };
  };
  M.etat = m => D.R[m.id].state; // waiting | ready | live | done | bye

  /* ---------- les terrains en direct : un match par terrain ---------- */
  M.parTerrain = () => {
    if (!T()) return [];
    const tl = M.horaires();
    return T().courts.map(c => {
      const ms = T()
        .matches.filter(m => m.court === c.id && M.reel(m))
        .sort((a, b) => a.order - b.order);
      const live = ms.find(m => M.etat(m) === 'live');
      const suivant = ms.find(m => M.etat(m) === 'ready' || M.etat(m) === 'waiting');
      return {
        c,
        live,
        suivant,
        pret: suivant && M.etat(suivant) === 'ready',
        heure: suivant && tl[suivant.id] ? tl[suivant.id].start : 0
      };
    });
  };
  /* la programmation, rang par rang : la ligne i réunit le i-ème match de chaque terrain, à l'heure du plus tôt
     (une ligne par heure exacte éparpillerait les matchs déjà joués) */
  M.programme = () => {
    if (!T()) return [];
    const tl = M.horaires(),
      lignes = [];
    T().courts.forEach(c =>
      T()
        .matches.filter(m => m.court === c.id && M.reel(m))
        .sort((a, b) => a.order - b.order)
        .forEach((m, i) => (lignes[i] = lignes[i] || []).push(m))
    );
    return lignes.map((ms, rang) => ({ rang, h: Math.min(...ms.map(m => (tl[m.id] ? tl[m.id].start : 9e15))), ms }));
  };
  M.nonProgrammes = () => (T() ? T().matches.filter(m => !m.court && M.reel(m) && M.etat(m) !== 'done') : []);
  M.finEstimee = () => {
    const tl = M.horaires();
    return Object.values(tl).reduce((x, t) => Math.max(x, t.end || 0), 0);
  };
  /* les matchs à suivre : prêts, pas encore lancés, dans l'ordre des horaires */
  M.aSuivre = () => {
    if (!T()) return [];
    const tl = M.horaires();
    return T()
      .matches.filter(m => M.reel(m) && (M.etat(m) === 'ready' || M.etat(m) === 'waiting') && m.court)
      .sort((a, b) => ((tl[a.id] || {}).start || 9e15) - ((tl[b.id] || {}).start || 9e15));
  };
  M.compte = () => {
    if (!T()) return { faits: 0, total: 0 };
    const l = T().matches.filter(M.reel);
    return { faits: l.filter(m => M.etat(m) === 'done').length, total: l.length };
  };
  /* la ligne du tournoi ouvert, dans la liste, suit son état (clôturé, matchs joués, nom, dates…) */
  D.ecouter(() => {
    const l = T() && D.tournois.find(x => x.id === D.tid);
    if (!l || D.mode === 'demo' || D.simu) return;
    const t = T().tournament,
      c = M.compte();
    ['name', 'category', 'gender', 'dateStart', 'dateEnd', 'startTime', 'club', 'maxPairs'].forEach(k => (l[k] = t[k]));
    l.closed = !!t.closed;
    l.drawn = !!(T().draw && T().draw.built);
    l.pairs = T().pairs.filter(p => !p.withdrawn).length;
    l.matches = c.total;
    l.done = c.faits;
  });
  /* alertes : repos trop court et contrôles du jour (moteur) */
  M.alertes = () => {
    if (!T() || !T().draw) return [];
    let l = [];
    try {
      l = l.concat(E.restChecks(T(), D.R) || []);
    } catch (e) {
      /* tirage incomplet */
    }
    return l;
  };
  /* repos trop court avant un match à venir : minutes de repos qu'il aura, celles qu'il faudrait (0 = rien à dire) */
  let cachePs = null;
  M.repos = m => {
    if (!T() || !T().draw || M.etat(m) === 'done' || M.etat(m) === 'live') return null;
    const tl = M.horaires();
    if (!cachePs || cachePs.tl !== tl) {
      try {
        cachePs = { tl, ps: E.pairsStatus(T(), D.R, tl) };
      } catch (e) {
        cachePs = { tl, ps: {} };
      }
    }
    const debut = tl[m.id] && tl[m.id].start,
      r = D.R[m.id];
    if (!debut) return null;
    let pire = null;
    [r.A, r.B].forEach(p => {
      const x = cachePs.ps[p];
      if (!x || !x.lastEnd) return;
      const faut = E.restMsAfter(x.lastFk, x.eStreak),
        aura = debut - x.lastEnd;
      if (aura < faut && (!pire || aura - faut < pire.aura - pire.faut))
        pire = { aura: PI.minutes(aura), faut: PI.minutes(faut), paire: p };
    });
    return pire;
  };
  M.alerteDe = m => !!M.repos(m);

  /* ---------- le pointage : les paires par heure de convocation ---------- */
  M.pointage = () => {
    const C = T() && T().convoc;
    if (!C) return null;
    const cs = E.convocState(T());
    const groupes = (cs.groupes || []).map(g => ({
      heure: g.convoc,
      paires: g.ids
        .map(id => ({ id, j: cs.suivi[id] ? cs.suivi[id].j : [false, false], p: M.paire(id) }))
        .filter(x => x.p)
    }));
    let la = 0,
      tous = 0;
    groupes.forEach(g =>
      g.paires.forEach(x => {
        tous += 2;
        la += x.j.filter(Boolean).length;
      })
    );
    return { groupes, la, tous };
  };

  /* ---------- l'étape où en est le tournoi (Préparer, Convocations, Jour J, Tableaux, Diffusion) ---------- */
  M.etape = () => {
    const t = T();
    if (!t) return 'preparer';
    if (t.tournament.closed) return 'tableaux';
    if (!t.convoc && !t.draw) return 'preparer';
    if (!t.draw || !t.draw.built) return 'convocations';
    const c = M.compte();
    return c.faits >= c.total ? 'tableaux' : 'jourj';
  };
})();
