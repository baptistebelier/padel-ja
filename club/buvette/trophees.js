/* Nouvelle /Buvette — buvette/trophees.js : les trophées, en autocollants à collectionner (Figma 166:1091, version C).
   Mêmes seuils que le serveur ; les compteurs viennent de lui, pour tout le club. La forme et la couleur disent la
   famille ; le liseré de métal et les étoiles disent le palier. Trois autocollants se montrent sur la fiche. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    B = BV.B,
    P = BV.P,
    esc = BV.esc;
  const PALIERS = (BV.PALIERS = ['Bronze', 'Argent', 'Or', 'Platine']);
  const TROPHEES = [
    ['like', 'Supporter', 'Aimer les publications du club', [10, 100, 400, 1000], 'coeur'],
    ['com', 'Commentateur', 'Commenter les publications', [5, 50, 200, 500], 'message'],
    ['msg', 'Pilier des groupes', 'Écrire dans les discussions', [20, 250, 1000, 3000], 'groupe'],
    ['react', 'Expressif', 'Réagir aux messages', [10, 100, 400, 1000], 'visage'],
    ['evt', 'Toujours partant', 'S’inscrire aux événements du club', [1, 5, 15, 30], 'agenda'],
    ['volu', 'Coup de main', 'Aider à organiser un événement', [1, 3, 8, 15], 'club'],
    ['stage', 'Stagiaire', 'S’inscrire à des stages', [1, 3, 6, 10], 'soleil'],
    ['train', 'Assidu', 'Confirmer sa présence aux cours', [5, 25, 60, 120], 'cours'],
    ['streak', 'Sur sa lancée', 'Des cours d’affilée sans absence', [4, 10, 20, 40], 'flamme'],
    ['team', 'Esprit d’équipe', 'Répondre présent à son équipe', [1, 5, 15, 40], 'joueur'],
    ['live', 'Tribune', 'Encourager son équipe', [5, 50, 200, 500], 'megaphone'],
    ['palm', 'Palmarès', 'Ajouter ses résultats', [1, 10, 30, 75], 'statistiques'],
    ['rank', 'Classement à jour', 'Mettre à jour son classement', [1, 3, 6, 10], 'marches'],
    ['poll', 'Citoyen', 'Voter aux sondages', [1, 10, 25, 50], 'cocher'],
    ['follow', 'Réseau', 'Suivre d’autres adhérents', [3, 15, 40, 100], 'lien'],
    ['fidele', 'Fidèle', 'Ancienneté au club, décernée par le bureau', [1, 3, 5, 10], 'maison'],
    ['pres', 'Toujours sur le court', 'Être pointé présent aux cours', [5, 20, 50, 100], 'balle'],
    ['match', 'Compétiteur', 'Jouer des rencontres par équipe', [1, 5, 15, 30], 'terrain'],
    ['tourn', 'Habitué des tournois', 'Finir des tournois du club', [1, 3, 8, 15], 'trophee']
  ];
  /* quatre dessins propres aux trophées, en plus des pictos du socle */
  const DESSINS = {
    visage: ['M4 13C6 20.5 18 20.5 20 13', 'M8 5V8', 'M16 5V8'],
    flamme: ['M12 3C13 7 18 9 18 15A6 6 0 0 1 6 15C6 12 8 11 8 8C10 9 11 10 11 12C13 10 12.5 6 12 3Z'],
    megaphone: ['M3 10V14H7L16 19V5L7 10H3Z', 'M19.5 9C21 11 21 13 19.5 15'],
    marches: ['M3 20H9V15H15V10H21', 'M5 11L11 5M7 5H11V9']
  };
  /* quatre familles : une forme et une couleur chacune */
  const FAMILLES = [
    ['La vie du club', '#ff8c1a', ['like', 'com', 'msg', 'react', 'follow']],
    ['Les cours', '#2f74e0', ['train', 'streak', 'stage', 'pres']],
    ['Coups de main', '#17a673', ['evt', 'volu', 'poll', 'fidele']],
    ['La compétition', '#e5484d', ['team', 'live', 'palm', 'rank', 'match', 'tourn']]
  ];
  const familleDe = id => FAMILLES.findIndex(f => f[2].includes(id));
  const avance = x => x.v / x.s[Math.min(x.n, 3)];
  M.trophees = k => {
    const c = (D.comptes || {})[k] || {};
    return TROPHEES.map(([id, nom, d, s, picto]) => {
      const v = +c[id] || 0;
      return { id, nom, d, s, picto, v, n: s.filter(y => v >= y).length };
    }).sort((a, b) => b.n - a.n || avance(b) - avance(a));
  };

  /* ---------- l'autocollant, dans une case de 100 ---------- */
  const METAUX = [null, ['#cf7d45', '#47220f'], ['#c3cedb', '#333f50'], ['#ffc22f', '#553800'], ['#92dbe9', '#0e3b4a']],
    PENCHES = [-5, 4, -3, 6, -4, 3];
  const coins = (n, r, de = 0) =>
    `M${Array.from({ length: n }, (_, i) => {
      const a = ((de + (360 * i) / n) * Math.PI) / 180,
        q = r(i);
      return `${(50 + q * Math.sin(a)).toFixed(1)} ${(47 - q * Math.cos(a)).toFixed(1)}`;
    }).join('L')}Z`;
  const FORMES = [
    r => coins(32, i => (i % 2 ? r * 0.87 : r)),
    r => coins(6, () => r * 1.02),
    r => coins(4, () => r * 1.22, 45),
    r => `M${50 - r} 47a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`
  ];
  const ETOILE = 'M0-5.6L1.5-2.1L5.3-1.7L2.4.8L3.3 4.5L0 2.6L-3.3 4.5L-2.4.8L-5.3-1.7L-1.5-2.1Z';
  const trace = (d, fond, trait, e = 0, plus = '') =>
    `<path d="${d}" style="fill:${fond}${trait ? `;stroke:${trait};stroke-width:${e}` : ''}" stroke-linejoin="round" stroke-linecap="round"${plus}/>`;
  BV.autocollant = (x, n = x.n, taille = 82) => {
    const fam = familleDe(x.id),
      forme = FORMES[fam],
      trait = DESSINS[x.picto] || window.SoclePictos[x.picto],
      picto = (c, e) => trait.map(d => trace(d, 'none', c, e)).join(''),
      svg = dedans =>
        `<svg class="bv-autocollant" viewBox="0 0 100 100" width="${taille}" height="${taille}" aria-hidden="true">${dedans}</svg>`;
    if (!n)
      return svg(
        `${trace(forme(42), 'none', 'var(--c-text-secondary)', 2, ' stroke-dasharray="4 5"')}<g transform="translate(32 29) scale(1.5)">${picto('var(--c-text-secondary)', 1.6)}</g>`
      );
    const [metal, bord] = METAUX[n];
    return svg(
      `<g transform="rotate(${PENCHES[TROPHEES.findIndex(t => t[0] === x.id) % 6]} 50 50)">${trace(forme(45), '#fff', '#fff', 7)}${trace(forme(43), metal, bord, 2.6)}${trace(forme(35), FAMILLES[fam][1], bord, 2.6)}<g transform="translate(31 26.5) scale(1.58)">${picto(bord, 5.4)}${picto('#fff', 2.3)}</g><rect x="${46 - n * 6.5}" y="80" width="${n * 13 + 8}" height="17" rx="8.5" style="fill:${bord};stroke:#fff;stroke-width:2.5"/>${Array.from({ length: n }, (_, i) => trace(ETOILE, metal, '', 0, ` transform="translate(${50 - (n - 1) * 6.5 + i * 13} 88.8)"`)).join('')}</g>`
    );
  };
  const etat = x => (x.n === 4 ? 'Platine' : `${BV.nombre(x.v)} sur ${BV.nombre(x.s[x.n])}`);
  const jauge = (nom, v, max) =>
    `<div class="progression__piste" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}" aria-label="${esc(nom)}"><span style="--v:${Math.min(100, Math.round((100 * v) / max))}%"></span></div>`;
  BV.jauge = jauge;

  /* ---------- la page Trophées de Moi ---------- */
  const grille = l =>
    `<div class="carte bv-ecus">${l
      .map(
        x =>
          `<a class="bv-ecu" href="#/trophee/${x.id}">${BV.autocollant(x)}<b>${esc(x.nom)}</b><span class="t-petit t-second">${x.n ? `<span class="lecteur">${PALIERS[x.n - 1]}, </span>` : ''}${etat(x)}</span></a>`
      )
      .join('')}</div>`;
  BV.pageTrophees = () => {
    const l = M.trophees(D.moi),
      g = l.filter(x => x.n),
      proche = l.filter(x => x.n < 4 && x.v).sort((a, b) => avance(b) - avance(a))[0];
    return `<div class="bv-fonce bv-solde"><div class="bv-bloc__tete"><span class="bv-solde__n">${g.length} sur ${l.length}</span><b class="bv-solde__fin">${BV.pluriel(M.points(D.moi), 'point')}</b></div>${jauge('Autocollants gagnés', g.length, l.length)}${proche ? `<span class="bv-fonce__detail">Le plus proche : ${esc(proche.nom)} en ${PALIERS[proche.n]}, ${etat(proche)}</span>` : ''}</div>${FAMILLES.map(
      ([nom, , ids]) => {
        const page = l.filter(x => ids.includes(x.id));
        return B.groupe(nom, grille(page), `<span>${page.filter(x => x.n).length} sur ${page.length}</span>`);
      }
    ).join('')}`;
  };

  /* ---------- la page d'un trophée ---------- */
  const trouve = id => M.trophees(D.moi).find(x => x.id === id);
  BV.ECRANS.trophee = {
    parent: 'reglages',
    pleinePage: true,
    menu: 'reglages',
    retour: () => ['reglage', 'trophees'],
    titre: id => [(trouve(id) || { nom: 'Trophée' }).nom, (FAMILLES[familleDe(id)] || ['Trophée'])[0]],
    corps: id => {
      const x = trouve(id);
      if (!x) return BV.etat('trophee', 'Trophée introuvable', 'Il n’existe plus.');
      const autres = D.liste('member')
        .filter(m => m.id !== D.moi && !m.noRank)
        .map(m => [m.id, M.trophees(m.id).find(y => y.id === id)])
        .filter(([, y]) => y.n)
        .sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v);
      const montre = M.vitrine(D.moi).some(y => y.id === id);
      return `<div class="pile bv-page-trophee"><section class="bv-fonce bv-page-trophee__tete">${BV.autocollant(x, x.n, 176)}<h2>${esc(x.nom)}${x.n ? ` en ${PALIERS[x.n - 1]}` : ''}</h2><p>${esc(x.d)}.</p></section>${B.groupe(
        'Les paliers',
        `<ol class="carte bv-paliers">${x.s.map((s, i) => `<li>${BV.autocollant(x, x.n > i ? i + 1 : 0, 62)}<b>${PALIERS[i]}</b><span class="t-petit t-second">${BV.nombre(s)}</span></li>`).join('')}</ol>`,
        `<span>${x.n === 4 ? 'Tous gagnés' : etat(x)}</span>`
      )}${x.n < 4 ? `<div class="carte pile bv-page-trophee__suite"><b>Encore ${BV.nombre(x.s[x.n] - x.v)} pour ${PALIERS[x.n]}</b>${jauge(PALIERS[x.n], x.v, x.s[x.n])}</div>` : ''}${
        x.n
          ? BV.bouton(montre ? 'Retirer de ma fiche' : 'Montrer sur ma fiche', 'montrerTrophee', {
              id,
              picto: montre ? 'fermer' : 'cocher',
              genre: montre ? 'surface' : 'principal',
              plein: true
            })
          : ''
      }${B.bloc(
        'Ils l’ont aussi',
        autres.slice(0, 10).map(([k, y]) =>
          BV.ligne({
            href: '#/adherent/' + k,
            avant: BV.visage(k),
            titre: M.nom(k),
            fin: `<b>${PALIERS[y.n - 1]}</b>`
          })
        ),
        { detail: autres.length > 10 ? BV.pluriel(autres.length, 'adhérent') : '' }
      )}</div>`;
    }
  };

  /* ---------- trois autocollants sur la fiche : ses choix, sinon ses plus hauts paliers ---------- */
  M.vitrine = k => {
    const l = M.trophees(k).filter(x => x.n),
      choix = M.fiche(k).vitrine;
    if (Array.isArray(choix))
      return choix
        .map(id => l.find(x => x.id === id))
        .filter(Boolean)
        .slice(0, 3);
    return M.fiche(k).noRank && k !== D.moi ? [] : l.slice(0, 3);
  };
  BV.vitrine = k => {
    const l = M.vitrine(k);
    return l.length
      ? `<div class="bv-trois">${l
          .map(x => {
            const nom = `${x.nom}, ${PALIERS[x.n - 1]}`;
            return `<a href="#/trophee/${x.id}" aria-label="${esc(nom)}" title="${esc(nom)}">${BV.autocollant(x, x.n, 56)}</a>`;
          })
          .join('')}</div>`
      : '';
  };
  BV.A.montrerTrophee = d => {
    const ici = M.vitrine(D.moi).map(x => x.id),
      deja = ici.includes(d.id),
      sort = !deja && ici.length > 2 ? trouve(ici[2]) : null;
    D.modifier('member', D.moi, m => {
      m.vitrine = deja ? ici.filter(x => x !== d.id) : ici.slice(0, 2).concat(d.id);
    });
    BV.dire(
      deja ? 'Retiré de ta fiche' : 'Montré sur ta fiche',
      sort ? `Il prend la place de ${sort.nom} : trois trophées au plus.` : ''
    );
  };
})();
