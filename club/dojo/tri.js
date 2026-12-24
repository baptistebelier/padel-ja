/* Nouvelle /Dojo — dojo/tri.js : classer les listes d'élèves et de groupes (22/12/2026).
   Un bouton à côté de la recherche ouvre un panneau : le sens, puis le critère. Le choix est gardé sur l'appareil.
   Ce qui n'a pas de valeur (pas de niveau, jamais venu) reste toujours en dernier, dans les deux sens.
   Séances : présences notées depuis le 1er septembre. Argent : règlements encaissés depuis le début. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;

  const euros = n => `${Math.round(n).toLocaleString('fr-FR')} €`;
  const seances = n => (n ? DJ.pluriel(n, 'séance') : 'Aucune séance');
  /* critère : [nom, sens de départ, texte croissant, texte décroissant, ce que la ligne montre] */
  const CRITERES = {
    eleves: {
      nom: ['Nom', 1, 'De A à Z', 'De Z à A'],
      niveau: ['Niveau', -1, 'Plus bas d’abord', 'Plus haut d’abord'],
      seances: ['Séances de la saison', -1, 'Moins d’abord', 'Plus d’abord', seances],
      derniere: [
        'Dernière séance',
        -1,
        'Plus ancienne',
        'Plus récente',
        d => (d ? `Venu le ${DJ.jourCourt(d).toLowerCase()}` : 'Jamais venu')
      ],
      argent: ['Argent dépensé', -1, 'Moins d’abord', 'Plus d’abord', euros]
    },
    groupes: {
      jour: ['Jour de la semaine', 1, 'Lundi d’abord', 'Dimanche d’abord'],
      nom: ['Nom', 1, 'De A à Z', 'De Z à A'],
      niveau: [
        'Niveau moyen',
        -1,
        'Plus bas d’abord',
        'Plus haut d’abord',
        v => (v ? `Niveau ${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}` : 'Sans niveau')
      ],
      seances: ['Séances de la saison', -1, 'Moins d’abord', 'Plus d’abord', seances],
      derniere: [
        'Dernière séance',
        -1,
        'Plus ancienne',
        'Plus récente',
        d => (d ? `Séance le ${DJ.jourCourt(d).toLowerCase()}` : 'Pas encore de séance')
      ],
      argent: ['Argent dépensé par ses élèves', -1, 'Moins d’abord', 'Plus d’abord', euros]
    }
  };
  const DEPART = { eleves: 'nom', groupes: 'jour' };

  /* ---------- le choix, gardé sur l'appareil ---------- */
  const etat = {};
  const tri = quoi => {
    if (!etat[quoi]) {
      let c = '',
        s = 0;
      try {
        [c, s] = (localStorage.getItem('dojo-tri-' + quoi) || '').split(':');
      } catch (e) {
        /* stockage interdit */
      }
      if (!CRITERES[quoi][c]) c = DEPART[quoi];
      etat[quoi] = { c, s: +s === 1 || +s === -1 ? +s : CRITERES[quoi][c][1] };
    }
    return etat[quoi];
  };
  const garder = quoi => {
    try {
      localStorage.setItem('dojo-tri-' + quoi, `${etat[quoi].c}:${etat[quoi].s}`);
    } catch (e) {
      /* stockage interdit */
    }
  };

  /* ---------- les chiffres du club ouvert ---------- */
  /* règlements encaissés d'une fiche, entre deux dates si elles sont données */
  M.depense = (f, du, au) =>
    ((f && f.achats) || []).reduce((t, a) => {
      const ech = a.pay && Array.isArray(a.pay.ech) ? a.pay.ech : [{ m: R.prixAchat(a, D.offres), ok: a.d }];
      return t + ech.reduce((s, x) => s + (x.ok && (!du || (x.ok >= du && x.ok <= au)) ? +x.m || 0 : 0), 0);
    }, 0);
  /* toutes les venues notées, en une seule lecture des séances : [{ g, d, venus: [élèves] }] */
  M.venues = () => {
    const auj = DJ.auj(),
      parGroupe = new Map(),
      out = [];
    D.liste('seance').forEach(s => {
      if (!parGroupe.has(s.g)) parGroupe.set(s.g, new Map());
      parGroupe.get(s.g).set(s.d, s);
    });
    M.groupes().forEach(g => {
      const l = parGroupe.get(g.id) || new Map();
      new Set([...l.keys(), ...Object.keys(g.att || {})]).forEach(d => {
        if (!d || d > auj || M.annulee(g, d)) return;
        const p = R.presDe(l.get(d), g, d),
          venus = Object.keys(p).filter(k => p[k] === 'P');
        if (venus.length) out.push({ g: g.id, d, venus });
      });
    });
    return out;
  };
  function activite(quoi) {
    const auj = DJ.auj(),
      an = +auj.slice(0, 4),
      rentree = `${+auj.slice(5, 7) >= 9 ? an : an - 1}-09-01`,
      o = {};
    M.venues().forEach(x =>
      (quoi === 'eleves' ? x.venus : [x.g]).forEach(k => {
        const v = (o[k] = o[k] || { n: 0, der: '' });
        if (x.d >= rentree) v.n++;
        if (x.d > v.der) v.der = x.d;
      })
    );
    return o;
  }
  const niveau = k => +(D.get('eleve', k) || {}).lvl || 0;

  /* à appeler dans le club de la liste (D.reunir) : pose x.tri, la valeur du critère choisi */
  DJ.mesurer = (quoi, l) => {
    const c = tri(quoi).c;
    if (c === 'nom' || c === 'jour') return l;
    const act = c === 'seances' || c === 'derniere' ? activite(quoi) : null;
    return l.map(x => {
      const id = quoi === 'eleves' ? x.k : x.id,
        mem = quoi === 'eleves' ? [x.k] : M.eleves(x.g),
        a = act && (act[id] || { n: 0, der: '' });
      let v;
      if (c === 'niveau') {
        const n = mem.map(niveau).filter(Boolean);
        v = n.length ? n.reduce((s, y) => s + y, 0) / n.length : 0;
      } else if (c === 'argent') v = mem.reduce((s, k) => s + M.depense(D.get('eleve', k)), 0);
      else v = c === 'seances' ? a.n : a.der;
      return Object.assign(x, { tri: v });
    });
  };
  DJ.classer = (quoi, l) => {
    const { c, s } = tri(quoi),
      nom = x => x.n || x.name || '',
      alpha = (a, b) => nom(a).localeCompare(nom(b), 'fr'),
      rang = x => (x.g.day == null ? 7 : (+x.g.day + 6) % 7); // sans jour fixe : à la fin
    if (c === 'nom') return l.sort((a, b) => s * alpha(a, b));
    if (c === 'jour')
      return l.sort((a, b) => s * (rang(a) - rang(b)) || DJ.minutes(a.g.h) - DJ.minutes(b.g.h) || alpha(a, b));
    const sansValeur = x => ((c === 'niveau' || c === 'derniere') && !x.tri ? 1 : 0);
    return l.sort(
      (a, b) => sansValeur(a) - sansValeur(b) || s * (a.tri < b.tri ? -1 : a.tri > b.tri ? 1 : 0) || alpha(a, b)
    );
  };
  DJ.triPar = quoi => tri(quoi).c;
  /* ce que la ligne montre pour le critère choisi (rien quand c'est déjà visible) */
  DJ.detailTri = (quoi, x) => {
    const f = CRITERES[quoi][tri(quoi).c][4];
    return f ? f(x.tri) : '';
  };

  /* ---------- le bouton et le panneau ---------- */
  DJ.boutonTri = quoi => {
    const { c, s } = tri(quoi),
      K = CRITERES[quoi][c],
      nom = `Trier : ${K[0].toLowerCase()}, ${K[s === 1 ? 2 : 3].toLowerCase()}`;
    return `<button class="bouton-picto dj-tri" type="button" data-a="trier" data-quoi="${quoi}" aria-label="${esc(nom)}" title="${esc(nom)}"${c === DEPART[quoi] && s === K[1] ? '' : ' data-actif'}>${P('filtre')}</button>`;
  };
  const sens = quoi => {
    const { c, s } = tri(quoi),
      K = CRITERES[quoi][c],
      ordre = [K[1], -K[1]]; // le sens le plus attendu d'abord
    return `<div class="segments" role="radiogroup" aria-label="Ordre" data-seg-nom="tri-${quoi}">${ordre
      .map(
        v =>
          `<button class="segment" type="button" role="radio" aria-checked="${v === s}" data-valeur="${v}">${esc(K[v === 1 ? 2 : 3])}</button>`
      )
      .join('')}</div>`;
  };
  DJ.A.trier = d => {
    const quoi = d.quoi;
    DJ.panneau(
      quoi === 'eleves' ? 'Trier les élèves' : 'Trier les groupes',
      `<div class="dj-tri__sens">${sens(quoi)}</div><div class="liste" role="radiogroup" aria-label="Trier par">${Object.keys(
        CRITERES[quoi]
      )
        .map(
          c =>
            `<button class="ligne dj-tri__ligne" type="button" role="radio" aria-checked="${c === tri(quoi).c}" data-a="trierPar" data-quoi="${quoi}" data-c="${c}"><span class="ligne__textes"><span class="ligne__titre">${esc(CRITERES[quoi][c][0])}</span></span>${P('cocher')}</button>`
        )
        .join('')}</div>`,
      '<button class="bouton bouton--principal bouton--plein" type="button" data-fermer>Voir la liste</button>'
    );
  };
  DJ.A.trierPar = (d, b) => {
    etat[d.quoi] = { c: d.c, s: CRITERES[d.quoi][d.c][1] };
    garder(d.quoi);
    const p = b.closest('.panneau');
    p.querySelectorAll('.dj-tri__ligne').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    p.querySelector('.dj-tri__sens').innerHTML = sens(d.quoi);
    window.Socle.init(p);
    DJ.redessiner();
  };
  document.addEventListener('choix', ev => {
    const g = ev.target.closest('[data-seg-nom^="tri-"]');
    if (!g) return;
    const quoi = g.dataset.segNom.slice(4);
    etat[quoi] = { c: tri(quoi).c, s: +ev.detail.valeur };
    garder(quoi);
    DJ.redessiner();
  });
})();
