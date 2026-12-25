/* Nouvelle /Buvette — buvette/carnet-stats.js : Mon carnet, les statistiques de mes parties libres (Figma 193:394, version A). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    B = BV.B,
    esc = BV.esc;
  const NOTE = { l: 12 };
  /* du 1er septembre au 31 août */
  const debutSaison = () => {
    const a = BV.auj(),
      y = +a.slice(0, 4) - (a.slice(5, 7) < '09' ? 1 : 0);
    return y + '-09-01';
  };
  /* tout ce que montre la page, à partir des parties : aucun nombre n'est gardé, tout se recalcule */
  M.statsParties = l => {
    const jouees = l.filter(x => x.g !== undefined),
      gagnees = jouees.filter(x => x.g).length,
      i = jouees.findIndex(x => !x.g),
      duos = new Map(),
      coups = c => {
        const n = {};
        l.forEach(x => (x[c] || []).forEach(k => (n[k] = (n[k] || 0) + 1)));
        return Object.entries(n).sort((a, b) => b[1] - a[1])[0];
      };
    const duo = (k, v, g) => {
      const d = duos.get(k) || { k, n: 0, v: 0, g: 0 };
      d.n++;
      if (v) d.v++;
      if (g) d.g++;
      duos.set(k, d);
    };
    l.forEach(x => {
      if (!x.sa) return (x.avec || []).forEach(k => duo(k, x.g !== undefined, x.g));
      // les équipes ont tourné : avec chacun, le compte de ses propres sets
      const n = {};
      String(x.sc || '')
        .split(' ')
        .forEach((s, i) => {
          const [a, b] = s.split('-').map(Number),
            k = x.sa[i];
          if (k) n[k] = (n[k] || 0) + Math.sign(a - b);
        });
      Object.entries(n).forEach(([k, e]) => duo(k, e !== 0, e > 0));
    });
    const moyenne = c => {
      const v = l.filter(x => x[c] !== undefined).map(x => x[c]);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    const jeux = l.filter(x => x.jeu !== undefined),
      dures = jouees.filter(x => x.dif >= 3);
    const bien = jouees.filter(x => x.re >= 3);
    return {
      n: l.length,
      jouees: jouees.length,
      gagnees,
      minutes: l.reduce((s, x) => s + (+x.dur || 0), 0),
      suite: i < 0 ? jouees.length : i,
      duos: [...duos.values()].sort((a, b) => b.g / (b.v || 1) - a.g / (a.v || 1) || b.n - a.n),
      fort: coups('plus'),
      faible: coups('moins'),
      dif: moyenne('dif'),
      int: moyenne('int'),
      jeu: jeux.length ? [jeux.filter(x => x.jeu === 2).length, jeux.length] : null,
      dures: dures.length > 2 ? [dures.filter(x => x.g).length, dures.length] : null,
      bien: bien.length > 2 ? [bien.filter(x => x.g).length, bien.length] : null
    };
  };
  const semaines = l => {
    const ici = BV.lundi(BV.auj());
    return Array.from({ length: 8 }, (_, i) => {
      const d = BV.plus(ici, (i - 7) * 7);
      return { d, n: l.filter(x => BV.lundi(x.d) === d).length };
    });
  };
  const chiffre = (v, nom) => `<span><b>${esc(v)}</b>${esc(nom)}</span>`;
  /* une moyenne sur l'échelle de cinq barres */
  const jauge = (champ, titre, v) =>
    v === null
      ? ''
      : `<div class="bv-jauge"><span>${titre}</span><b>${BV.ECHELLES[champ][Math.round(v)]}</b><span class="bv-jauge__barres" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i style="--n:${i + 1}"${i <= Math.round(v) ? ' data-plein' : ''}></i>`).join('')}</span></div>`;
  const nomEntier = k => (k[0] === '~' ? k.slice(1) : M.nom(k));
  const equipes = x =>
    [
      (x.avec || []).length ? 'Avec ' + x.avec.map(M.nomJoueur).join(' et ') : '',
      (x.contre || []).length ? 'contre ' + x.contre.map(M.nomJoueur).join(' et ') : ''
    ]
      .filter(Boolean)
      .join(', ');
  const ligne = x =>
    BV.ligne({
      a: 'noterPartie',
      id: x.id,
      avant:
        x.re === undefined ? BV.pastilleJour(x.d) : `<span class="bv-carnet__ko">${BV.kaoRessenti(x.re, 44)}</span>`,
      titre: `${B.jour(x.d)} · ${x.g === undefined ? 'Pour le plaisir' : x.g ? 'Gagné' : 'Perdu'}${x.sc ? ' ' + x.sc.replace(/-/g, '\u2011') : ''}`,
      detail:
        BV.maj(x.sa ? 'Avec ' + [...new Set(x.sa)].filter(Boolean).map(M.nomJoueur).join(', puis ') : equipes(x)) ||
        (x.re !== undefined ? BV.RESSENTIS[x.re][1] : 'À compléter')
    });
  const noter = () => BV.bouton('Noter une partie', 'noterPartie', { genre: 'principal', picto: 'plus', plein: true });
  const prof = () => (M.suivi(D.moi).length ? '#/conversation/' + encodeURIComponent('s:' + D.moi) : '');
  BV.ECRANS.carnet = {
    parent: 'reglages',
    menu: 'reglages',
    pleinePage: true,
    titre: () => ['Mon carnet', 'Toi seul vois cette page'],
    corps: () => {
      const tout = M.carnet(),
        saison = tout.filter(x => x.d >= debutSaison()),
        periode = BV.F.carnet || 'saison',
        l = periode === 'saison' ? saison : tout;
      if (!tout.length)
        return `<div class="bv-lecture">${BV.etat('jouer', 'Ton carnet est vide', 'Note ta première partie : avec qui, le score, comment tu t’es senti. Tes statistiques arrivent toutes seules.', noter())}</div>`;
      const s = M.statsParties(l),
        sem = semaines(tout),
        max = Math.max(1, ...sem.map(x => x.n)),
        duos = s.duos.filter(x => x.v).slice(0, 3),
        re = l
          .filter(x => x.re !== undefined)
          .slice(0, 6)
          .reverse(),
        moyenne = sem.reduce((a, x) => a + x.n, 0) / 8;
      return B.page(
        `${BV.onglets(
          'carnet',
          [
            ['saison', 'Cette saison'],
            ['tout', 'Depuis le début']
          ],
          periode
        )}<section class="bv-fonce bv-carnet__tete"><div><b class="bv-solde__n">${s.n}</b><span>${s.n > 1 ? 'parties jouées' : 'partie jouée'}</span></div><img src="buvette/ko/vamos.webp" alt="" width="128" height="128"><div class="bv-carnet__chiffres">${chiffre(String(s.gagnees), s.gagnees > 1 ? 'gagnées' : 'gagnée')}${chiffre(BV.duree(s.minutes), 'sur la piste')}${s.suite > 1 ? chiffre(String(s.suite), 'de suite') : s.jouees ? chiffre(Math.round((100 * s.gagnees) / s.jouees) + ' %', 'de victoires') : ''}</div></section>
        <section class="carte pile"><h2 class="bv-section">Tes huit dernières semaines</h2><div class="bv-barres" role="img" aria-label="${esc(sem.map(x => `semaine du ${BV.jourCourt(x.d)} : ${BV.pluriel(x.n, 'partie')}`).join(', '))}">${sem.map((x, i) => `<span${i === 7 ? ' data-ici' : ''}><b>${x.n || ''}</b><i style="--h:${Math.round((100 * x.n) / max)}%"></i><small>${BV.date(x.d).getDate()}/${BV.date(x.d).getMonth() + 1}</small></span>`).join('')}</div><p class="t-petit t-second">${moyenne >= 1 ? `En moyenne, ${moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} par semaine.` : 'Joue quand tu veux, ton carnet attend.'}</p></section>
        ${duos.length ? `<section class="carte pile"><h2 class="bv-section">Avec qui ça marche</h2>${duos.map(x => `<div class="bv-duo">${BV.rondJoueur(x.k)}<span><b>${esc(nomEntier(x.k))} · ${x.g} ${x.g > 1 ? 'gagnées' : 'gagnée'} sur ${x.v}</b>${B.barre('Victoires avec ' + nomEntier(x.k), x.g, x.v)}</span></div>`).join('')}</section>` : ''}
        ${re.length > 1 ? `<section class="carte pile"><h2 class="bv-section">Comment tu te sens</h2><ol class="bv-carnet__ressentis">${re.map(x => `<li>${BV.kaoRessenti(x.re, 48)}<small>${BV.RESSENTIS[x.re][1]}</small></li>`).join('')}</ol>${s.bien ? `<p class="t-corps">Quand tu te sens bien, tu gagnes ${s.bien[0]} fois sur ${s.bien[1]}.</p>` : ''}</section>` : ''}
        ${s.dif !== null || s.int !== null || s.jeu ? `<section class="carte pile"><h2 class="bv-section">Tes parties</h2>${jauge('dif', 'Difficulté', s.dif)}${jauge('int', 'Intensité', s.int)}${s.jeu ? `<p class="t-corps">Bien joué <b>${s.jeu[0]} fois sur ${s.jeu[1]}</b>.</p>` : ''}${s.dures ? `<p class="t-corps">Dans les parties dures, tu gagnes ${s.dures[0]} fois sur ${s.dures[1]}.</p>` : ''}</section>` : ''}
        ${s.fort || s.faible ? `<section class="carte pile"><h2 class="bv-section">Ton jeu</h2>${s.fort ? `<p class="t-corps">Point fort : <b>${esc(s.fort[0].toLowerCase())}</b>, ${BV.pluriel(s.fort[1], 'fois', 'fois')}</p>` : ''}${s.faible ? `<p class="t-corps">À travailler : <b>${esc(s.faible[0].toLowerCase())}</b>, ${BV.pluriel(s.faible[1], 'fois', 'fois')}</p>` : ''}${prof() ? `<a class="bouton bouton--surface bouton--plein" href="${esc(prof())}"><span class="bouton__nom">En parler à mon enseignant</span></a>` : ''}</section>` : ''}`,
        `${noter()}${B.bloc('Mes parties', l.slice(0, NOTE.l).map(ligne), { detail: String(l.length) })}${l.length > NOTE.l ? BV.bouton('Voir plus', 'plusCarnet', { genre: 'surface', plein: true }) : ''}`
      );
    }
  };
  BV.A.plusCarnet = () => {
    NOTE.l += 20;
    BV.dessiner();
  };
})();
