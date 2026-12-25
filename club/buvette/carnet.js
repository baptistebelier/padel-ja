/* Nouvelle /Buvette — buvette/carnet.js : mon carnet de parties. Noter une partie : avec qui, le score, le ressenti,
   ce qui a marché. Les statistiques : carnet-stats.js.
   Une partie notée (coll « carnet ») n'est lue que par son auteur : le serveur ne l'envoie à personne d'autre, pas même à l'équipe du club.
   { by, at, d: jour, h: heure, lieu, sport, dur: minutes, p: id de la partie de l'appli,
     avec: [joueur], contre: [joueurs], g: 1 gagné | 0 perdu | absent, sc: '6-3 4-6', re: ressenti 0 à 4, plus: [], moins: [], x: note }
   Un joueur : la clé d'un adhérent, ou « ~Prénom » pour quelqu'un hors du club. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    esc = BV.esc;
  BV.RESSENTIS = [
    ['hs', 'Cuit'],
    ['mouais', 'Mouais'],
    ['clin-doeil', 'Bien'],
    ['trop-content', 'Top'],
    ['incroyable', 'En feu']
  ];
  const COUPS = {
    Padel: ['Volée', 'Bandeja', 'Smash', 'Lob', 'Sortie de vitre', 'Service', 'Retour', 'Placement', 'Mental'],
    Tennis: ['Service', 'Retour', 'Coup droit', 'Revers', 'Volée', 'Smash', 'Déplacement', 'Mental']
  };
  const kao = (i, t) =>
    `<img src="buvette/ko/${BV.RESSENTIS[i][0]}.webp" alt="" width="${t}" height="${t}" loading="lazy" decoding="async" draggable="false">`;
  BV.kaoRessenti = kao;
  M.carnet = () =>
    D.uneFois('carnet', () =>
      D.liste('carnet')
        .filter(x => x.by === D.moi && x.d)
        .sort((a, b) => b.d.localeCompare(a.d) || BV.minutes(b.h) - BV.minutes(a.h) || (b.at || 0) - (a.at || 0))
    );
  M.nomJoueur = k => (k === D.moi ? 'Toi' : k[0] === '~' ? k.slice(1) : BV.prenom(M.nom(k)));
  const rond = k => (k[0] === '~' ? window.Reglages.visage(k.slice(1), '') : BV.visage(k));
  BV.rondJoueur = rond;

  /* ---------- les parties de l'appli jouées cette semaine et pas encore notées ---------- */
  const minutesDe = p => window.REGLES.durMin(p.play.dur) || 90;
  const finie = p => {
    const a = BV.auj(),
      t = new Date();
    return (
      p.play.d < a || (p.play.d === a && BV.minutes(p.play.time) + minutesDe(p) <= t.getHours() * 60 + t.getMinutes())
    );
  };
  M.aNoter = () => {
    const deja = new Set(M.carnet().map(x => x.p)),
      non = D.prefs().pasNotees || [],
      depuis = BV.plus(BV.auj(), -7);
    return D.liste('post')
      .filter(
        p =>
          p.kind === 'play' &&
          p.play &&
          p.play.d &&
          p.play.d >= depuis &&
          (p.play.in || []).length &&
          (p.by === D.moi || p.play.in.includes(D.moi)) &&
          !deja.has(p.id) &&
          !non.includes(p.id) &&
          finie(p)
      )
      .sort((a, b) => b.play.d.localeCompare(a.play.d));
  };
  const depuisPartie = p => {
    const autres = [...new Set([p.by, ...p.play.in])].filter(k => k !== D.moi),
      simple = /simple/i.test(p.play.fmt || '') || autres.length === 1;
    return {
      p: p.id,
      d: p.play.d,
      h: p.play.time || '',
      sport: p.play.sport === 'Tennis' ? 'Tennis' : 'Padel',
      dur: minutesDe(p),
      avec: simple ? [] : autres.slice(0, 1),
      contre: simple ? autres.slice(0, 1) : autres.slice(1, 3),
      simple
    };
  };
  BV.carteApresPartie = () => {
    const p = M.aNoter()[0];
    if (!p) return '';
    const autres = [...new Set([p.by, ...p.play.in])].filter(k => k !== D.moi).map(M.nomJoueur);
    return `<section class="bv-fonce bv-apres"><div class="bv-apres__tete"><img src="buvette/ko/high-five.webp" alt="" width="84" height="84"><div><h2>Alors, cette partie\u00a0?</h2><p>${esc([B.jourHeure(p.play.d, p.play.time), autres.length ? 'avec ' + autres.join(', ') : ''].filter(Boolean).join(', '))}</p></div><button class="bouton-picto" type="button" data-a="pasNoter" data-id="${esc(p.id)}" aria-label="Ne pas noter cette partie">${P('fermer')}</button></div><b>Comment tu t’es senti ?</b>${ressentis('ressentiVite', -1, ` data-id="${esc(p.id)}"`)}<span class="bv-fonce__detail">Un toucher suffit. Le reste se complète plus tard.</span></section>`;
  };
  const ressentis = (a, choisi, attr = '') =>
    `<div class="bv-ressentis" role="group" aria-label="Ton ressenti">${BV.RESSENTIS.map(([, nom], i) => `<button type="button" data-a="${a}" data-v="${i}"${attr} aria-pressed="${i === choisi}">${kao(i, 48)}<span>${nom}</span></button>`).join('')}</div>`;
  BV.A.pasNoter = d => D.garderPref(p => (p.pasNotees = (p.pasNotees || []).concat(d.id).slice(-30)));
  const ecrire = (id, o) =>
    D.modifier('carnet', id, x => {
      Object.keys(x).forEach(k => k !== 'id' && delete x[k]);
      Object.assign(x, o, { by: D.moi, at: Date.now() });
    });
  BV.A.ressentiVite = d => {
    const p = D.get('post', d.id);
    if (!p) return;
    const { simple, ...o } = depuisPartie(p),
      id = BV.nouvelId('k');
    // qui était avec qui, l'appli ne le sait pas : ce sera à dire dans la page
    ecrire(id, { ...o, re: +d.v });
    BV.dire('C’est noté', 'Complète le score et les équipes quand tu veux, dans Mon carnet.');
    BV.aller('noter', id);
  };

  /* ---------- la page : une partie en cours de saisie (N) ---------- */
  let N = null,
    cle = '';
  const neuve = () => ({ d: BV.auj(), h: '', sport: 'Padel', dur: 90, avec: [], contre: [], simple: false });
  const ouvrir = id => {
    if (cle === id && N) return;
    cle = id;
    const x = D.get('carnet', id),
      p = D.get('post', id);
    N = x
      ? { ...BV.copie(x), simple: !(x.avec || []).length && (x.contre || []).length === 1 }
      : p && p.play
        ? depuisPartie(p)
        : neuve();
    N.sets = String(N.sc || '')
      .split(' ')
      .filter(Boolean)
      .map(s => s.split('-'));
  };
  const place = (camp, i) => {
    const k = (camp === 'avec' ? N.avec : N.contre)[i];
    return `<button class="bv-joueur" type="button" data-a="placer" data-v="${camp}|${i}" aria-label="${k ? esc(M.nomJoueur(k)) + ', changer' : camp === 'avec' ? 'Choisir ton partenaire' : 'Choisir un adversaire'}">${k ? rond(k) : `<span class="avatar bv-joueur__vide">${P('plus')}</span>`}<span>${k ? esc(M.nomJoueur(k)) : camp === 'avec' ? 'Partenaire' : 'Adversaire'}</span></button>`;
  };
  const choix = (a, l, estLa) =>
    l
      .map(
        ([v, nom]) =>
          `<button class="bv-choix" type="button" data-a="${a}" data-v="${esc(v)}" aria-pressed="${estLa(v)}">${esc(nom)}</button>`
      )
      .join('');
  const set = i => {
    const s = N.sets[i] || ['', ''],
      c = (j, nom) =>
        `<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="${esc(s[j])}" data-set="${i}|${j}" aria-label="Set ${i + 1}, ${nom}">`;
    return `<span class="bv-set">${c(0, 'vos jeux')}<i>-</i>${c(1, 'leurs jeux')}</span>`;
  };
  const coups = (champ, titre) =>
    `<div class="pile"><b class="t-petit-fort">${titre}</b><div class="bv-rangee">${choix(
      'coup',
      (COUPS[N.sport] || COUPS.Padel).map(c => [champ + '|' + c, c]),
      v => (N[champ] || []).includes(v.split('|')[1])
    )}</div></div>`;
  const page = () => `<div class="bv-lecture bv-noter" data-noter>
    <section class="carte pile"><div class="bv-equipes"><span class="bv-camp"><span class="bv-joueur">${rond(D.moi)}<span>Toi</span></span>${N.simple ? '' : place('avec', 0)}</span><span class="t-petit t-second">contre</span><span class="bv-camp">${place('contre', 0)}${N.simple ? '' : place('contre', 1)}</span></div>
      <div class="bv-rangee" role="group" aria-label="Résultat">${choix(
        'issue',
        [
          ['1', 'Gagné'],
          ['0', 'Perdu'],
          ['', 'Pour le plaisir']
        ],
        v => v === (N.g === undefined ? '' : String(N.g))
      )}</div><div class="bv-sets" role="group" aria-label="Score, set par set">${[0, 1, 2].map(set).join('')}</div></section>
    <section class="carte pile"><h2 class="bv-section">Ton ressenti</h2>${ressentis('ressenti', N.re === undefined ? -1 : N.re)}</section>
    <section class="carte pile">${coups('plus', 'Ce qui a marché')}${coups('moins', 'À retravailler')}</section>
    <section class="carte pile"><label class="champ"><span class="t-petit-fort">Un mot pour toi</span><textarea class="champ__saisie" rows="2" maxlength="500" data-note placeholder="Ce que tu veux retenir">${esc(BV.net(N.x))}</textarea></label></section>
    <details class="carte bv-details"${N.p ? '' : ' open'}><summary class="t-corps-fort">${esc([B.jour(N.d), B.heure(N.h), N.sport, BV.duree(N.dur)].filter(Boolean).join(' · '))}</summary><div class="pile"><div class="bv-champs-2"><label class="champ"><span class="t-petit-fort">Jour</span><input class="champ__saisie" type="date" data-quand="d" max="${BV.auj()}" value="${esc(N.d)}"></label><label class="champ"><span class="t-petit-fort">Heure</span><input class="champ__saisie" type="time" data-quand="h" value="${esc(BV.versChamp(N.h))}"></label></div>
      <div class="bv-rangee" role="group" aria-label="Format">${choix(
        'format',
        [
          ['Padel|2', 'Padel'],
          ['Tennis|2', 'Tennis en double'],
          ['Tennis|1', 'Tennis en simple']
        ],
        v => v === `${N.sport}|${N.simple ? 1 : 2}`
      )}</div><div class="bv-rangee" role="group" aria-label="Durée">${choix(
        'dureePartie',
        [60, 90, 120].map(m => [String(m), BV.duree(m)]),
        v => +v === N.dur
      )}</div></div></details>
    <p class="t-petit t-second bv-prive">${P('cadenas', 'picto--petit')} Visible par toi seul. Même le club ne le voit pas.</p>
    ${BV.bouton('Enregistrer', 'garderPartie', { genre: 'principal', plein: true })}
    ${D.get('carnet', cle) ? BV.bouton('Supprimer cette partie', 'oublierPartie', { genre: 'discret', plein: true }) : ''}</div>`;
  const redire = () => {
    const z = document.querySelector('[data-noter]');
    if (z) z.outerHTML = page();
  };
  BV.ECRANS.noter = {
    parent: 'carnet',
    menu: 'reglages',
    pleinePage: true,
    titre: () => ['Ta partie', M.nomClub()],
    corps: id => {
      ouvrir(id || 'neuve');
      return page();
    }
  };
  BV.A.noterPartie = d => {
    N = null;
    BV.aller('noter', d.id || 'neuve');
  };
  BV.A.issue = d => {
    if (d.v === '') delete N.g;
    else N.g = +d.v;
    N.dit = true;
    redire();
  };
  BV.A.ressenti = d => {
    if (N.re === +d.v) delete N.re;
    else N.re = +d.v;
    redire();
  };
  BV.A.coup = d => {
    const [champ, c] = d.v.split('|'),
      autre = champ === 'plus' ? 'moins' : 'plus',
      l = N[champ] || [];
    N[champ] = l.includes(c) ? l.filter(x => x !== c) : l.concat(c);
    N[autre] = (N[autre] || []).filter(x => x !== c);
    redire();
  };
  BV.A.format = d => {
    const [sport, n] = d.v.split('|');
    Object.assign(N, { sport, simple: n === '1' });
    if (N.simple) Object.assign(N, { avec: [], contre: N.contre.slice(0, 1) });
    redire();
  };
  BV.A.dureePartie = d => {
    N.dur = +d.v;
    redire();
  };
  /* le score dit qui gagne, sauf si on l'a déjà dit */
  const issueDuScore = () => {
    const s = N.sets.filter(x => x && x[0] !== '' && x[1] !== '' && x[0] != null && x[1] != null),
      n = s.filter(x => +x[0] > +x[1]).length,
      p = s.filter(x => +x[0] < +x[1]).length;
    if (N.dit || n === p) return false;
    const g = n > p ? 1 : 0;
    if (g === N.g) return false;
    N.g = g;
    return true;
  };
  document.addEventListener('input', ev => {
    const i = ev.target,
      d = i.dataset || {};
    if (!N || !i.closest('[data-noter]')) return;
    if (d.set) {
      const [s, j] = d.set.split('|').map(Number);
      i.value = i.value.replace(/\D/g, '');
      N.sets[s] = N.sets[s] || ['', ''];
      N.sets[s][j] = i.value;
      const champs = [...document.querySelectorAll('[data-set]')],
        suivant = champs[champs.indexOf(i) + 1];
      if (issueDuScore())
        document
          .querySelectorAll('[data-noter] [data-a="issue"]')
          .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(N.g)));
      if (i.value && suivant && !suivant.value) suivant.focus();
    } else if ('note' in d) N.x = i.value;
    else if (d.quand === 'd') N.d = i.value || N.d;
    else if (d.quand === 'h') N.h = BV.deChamp(i.value);
  });

  /* ---------- choisir un joueur ---------- */
  const frequents = () => {
    const n = {};
    M.carnet().forEach(x => (x.avec || []).concat(x.contre || []).forEach(k => (n[k] = (n[k] || 0) + 1)));
    return n;
  };
  BV.A.placer = d => {
    const [camp, i] = d.v.split('|'),
      ici = N[camp][+i],
      n = frequents(),
      p = N.p && D.get('post', N.p),
      dela = p ? [p.by, ...((p.play || {}).in || [])] : [],
      l = [
        ...new Set(
          dela
            .concat(Object.keys(n).sort((a, b) => n[b] - n[a]))
            .concat(M.adherents().map(m => m.id))
            .filter(k => k && k !== D.moi && (k[0] === '~' || D.get('member', k)))
        )
      ];
    BV.panneau(
      camp === 'avec' ? 'Ton partenaire' : 'Ton adversaire',
      `<label class="recherche">${P('recherche')}<input type="search" placeholder="Chercher ou écrire un prénom" aria-label="Chercher ou écrire un prénom" maxlength="40" data-joueur-cherche="${esc(d.v)}"></label><div class="liste" data-joueurs>${ici ? BV.ligne({ a: 'poserJoueur', id: '', picto: 'fermer', titre: 'Personne', chevron: false, attr: ` data-v="${esc(d.v)}" data-fermer` }) : ''}${l
        .map(k =>
          BV.ligne({
            a: 'poserJoueur',
            id: k,
            avant: rond(k),
            titre: k[0] === '~' ? k.slice(1) : M.nom(k),
            detail: n[k] ? BV.pluriel(n[k], 'partie') + ' ensemble' : '',
            choisi: k === ici,
            chevron: false,
            attr: ` data-v="${esc(d.v)}" data-fermer`
          })
        )
        .join(
          ''
        )}</div><button class="bouton bouton--surface bouton--plein" type="button" data-a="poserJoueur" data-v="${esc(d.v)}" data-fermer data-hors hidden></button>`
    );
  };
  document.addEventListener('input', ev => {
    const i = ev.target;
    if (!i.matches || !i.matches('[data-joueur-cherche]')) return;
    const c = BV.plat(i.value.trim()),
      z = i.closest('dialog');
    z.querySelectorAll('[data-joueurs] .ligne').forEach(b => (b.hidden = !!c && !BV.plat(b.textContent).includes(c)));
    const h = z.querySelector('[data-hors]'),
      nom = i.value.trim();
    h.hidden = !nom;
    h.dataset.id = '~' + nom;
    h.textContent = `Ajouter ${nom}, hors du club`;
  });
  BV.A.poserJoueur = d => {
    const [camp, n] = d.v.split('|'),
      i = +n,
      ici = N[camp][i];
    if (!d.id) N[camp].splice(i, 1);
    else {
      // déjà placé ailleurs : les deux échangent leur place
      ['avec', 'contre'].forEach(c => {
        const j = N[c].indexOf(d.id);
        if (j < 0) return;
        if (ici) N[c][j] = ici;
        else N[c].splice(j, 1);
      });
      N[camp][Math.min(i, N[camp].length)] = d.id;
    }
    redire();
  };

  /* ---------- enregistrer, supprimer ---------- */
  BV.A.garderPartie = () => {
    if (!N) return;
    const s = N.sets.filter(x => x && (x[0] !== '' || x[1] !== ''));
    if (s.some(x => x[0] === '' || x[1] === '' || x[0] == null || x[1] == null))
      return BV.dire('Score incomplet', 'Il manque un nombre dans un set.', 'erreur');
    if (N.d > BV.auj()) return BV.dire('Date à vérifier', 'Cette partie n’est pas encore jouée.', 'erreur');
    const ancienne = D.get('carnet', cle),
      id = ancienne ? cle : BV.nouvelId('k'),
      gagnee = N.g === 1 && (ancienne || {}).g !== 1;
    const o = {
      d: N.d,
      h: N.h || '',
      sport: N.sport,
      dur: N.dur,
      avec: N.avec.filter(Boolean),
      contre: N.contre.filter(Boolean),
      sc: s.map(x => x.map(Number).join('-')).join(' '),
      plus: N.plus || [],
      moins: N.moins || [],
      x: BV.sur(BV.net(N.x || '').trim())
    };
    if (N.p) o.p = N.p;
    if (N.g !== undefined) o.g = N.g;
    if (N.re !== undefined) o.re = N.re;
    ecrire(id, o);
    N = null;
    cle = '';
    BV.aller('carnet', '');
    if (gagnee && !D.prefs().fetesNon)
      BV.feterVite('match', {
        score: o.sc,
        suite: M.suiteVictoires(
          M.carnet()
            .filter(x => x.g !== undefined)
            .map(x => x.g)
        ),
        avec: o.avec[0] ? M.nomJoueur(o.avec[0]) : ''
      });
    else BV.dire('Partie notée');
  };
  BV.A.oublierPartie = async () => {
    const id = cle;
    if (
      !(await BV.confirmer({
        titre: 'Supprimer cette partie ?',
        texte: 'Elle disparaît de ton carnet et de tes statistiques.',
        oui: 'Supprimer',
        non: 'Garder',
        danger: true
      }))
    )
      return;
    const p = (D.get('carnet', id) || {}).p;
    N = null;
    cle = '';
    D.supprimer('carnet', id);
    if (p) BV.A.pasNoter({ id: p });
    BV.aller('carnet', '');
    BV.dire('Partie supprimée');
  };
})();
