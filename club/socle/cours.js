/* Choisir un cours (25/12/2026, Figma 188:95) : la même brique sur la page publique de /Dojo et dans /Buvette.
   Un terrain par nombre de joueurs, les variantes dans la carte, une carte à poinçonner par pack, un mois type par abonnement.
   Ici, seulement de l'affichage : celui qui l'utilise donne « attr(type, id) », les attributs du bouton touché. */
(function () {
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = n => window.Socle.picto(n, 'picto');
  const euros = n => (Math.round(+n * 100) / 100).toLocaleString('fr-FR') + ' €';
  const duree = m => (m % 60 ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m} min`) : `${m / 60} h`);

  /* le terrain vu du dessus : les élèves pleins, l'enseignant en cercle */
  const PLACES = [
    [58, 27],
    [58, 73],
    [142, 27],
    [142, 73],
    [22, 50],
    [178, 50],
    [82, 50],
    [118, 50]
  ];
  function terrain(n) {
    const l = n === 1 ? [[58, 50]] : PLACES.slice(0, Math.min(n, 8)),
      prof = n > 2 ? [100, 50] : [142, 50];
    return `<svg class="co-terrain" viewBox="0 0 200 100" aria-hidden="true"><path class="co-lignes" d="M4 4h192v92H4zM36 4v92M164 4v92M36 50h128"/><path class="co-filet" d="M100 0v100"/>${n > 6 ? '' : `<circle class="co-prof" cx="${prof[0]}" cy="${prof[1]}" r="7"/>`}${l
      .map(([x, y], i) => `<circle class="co-joueur" style="--i:${i}" cx="${x}" cy="${y}" r="9"/>`)
      .join('')}</svg>`;
  }

  /* ---------- les formules, rangées par nombre de joueurs ---------- */
  const FAMILLES = [
    ['solo', 'Individuel', 'Toi et ton enseignant', n => n === 1],
    ['duo', 'À deux', 'Avec ton partenaire', n => n === 2],
    ['groupe', 'Collectif', 'En petit groupe', n => n > 2]
  ];
  const familles = l =>
    FAMILLES.map(([cle, nom, detail, ok]) => ({
      cle,
      nom,
      detail,
      l: l
        .filter(f => ok(Math.max(1, +f.joueurs || 1)))
        .sort((a, b) => a.joueurs - b.joueurs || a.duree - b.duree || a.prix - b.prix)
    })).filter(f => f.l.length);
  const chacun = f => f.par === 'personne' && +f.joueurs > 1;
  const prix = f => euros(f.prix) + (chacun(f) ? ' chacun' : '');
  const distincts = (l, k) => new Set(l.map(f => f[k])).size === l.length;
  /* ce qui distingue les variantes d'une carte : la durée, le nombre de joueurs, sinon leur nom */
  function question(l) {
    const memeNom =
      new Set(
        l.map(f =>
          String(f.nom)
            .toLowerCase()
            .replace(/\d+|\bh\b|\bmin\w*|\bheures?\b|[^a-zà-ÿ]+/g, '')
        )
      ).size === 1;
    if (memeNom && distincts(l, 'duree')) return ['Combien de temps ?', f => duree(f.duree), () => ''];
    if (memeNom && distincts(l, 'joueurs'))
      return [
        `Vous serez combien ?${l.every(chacun) ? ' Prix par personne.' : ''}`,
        f => 'À ' + f.joueurs,
        f => duree(f.duree)
      ];
    return ['Quelle séance ?', f => f.nom, f => `${duree(f.duree)}${f.joueurs > 2 ? ', à ' + f.joueurs : ''}`];
  }
  function formules(l, choisi, attr, bouge) {
    return `<div class="co-cartes">${familles(l)
      .map(fam => {
        const f = fam.l.find(x => x.id === choisi),
          moins = fam.l.reduce((a, b) => (b.prix < a.prix ? b : a));
        if (!f)
          return `<button class="co-carte co-carte--pliee" type="button" ${attr('f', fam.l[0].id)}><span class="co-vignette">${terrain(fam.l[0].joueurs)}</span><span class="co-textes"><span class="co-nom">${esc(fam.nom)}</span><span class="co-detail">${esc(fam.detail)}</span></span><span class="co-prix co-prix--petit">${fam.l.length > 1 ? 'dès ' : ''}${esc(prix(moins))}</span></button>`;
        const [q, nom, detail] = question(fam.l);
        return `<section class="co-carte co-carte--ouverte"${bouge ? ' data-neuve' : ''} aria-label="${esc(fam.nom)}"><div class="co-scene">${terrain(f.joueurs)}</div><div class="co-tete"><span class="co-textes"><span class="co-nom">${esc(fam.nom)}</span><span class="co-detail">${esc(fam.l.length > 1 ? fam.detail : `${f.nom}, ${duree(f.duree)}`)}</span></span><span class="co-prix"><span class="co-roule">${esc(euros(f.prix))}</span>${chacun(f) ? '<small>chacun</small>' : ''}</span></div>${
          fam.l.length > 1
            ? `<p class="co-question">${esc(q)}</p><div class="co-variantes" role="radiogroup" aria-label="${esc(q)}">${fam.l
                .map(
                  x =>
                    `<button class="co-variante" type="button" role="radio" aria-checked="${x === f}" ${attr('f', x.id)}><span>${esc(nom(x))}</span><small>${esc([detail(x), euros(x.prix)].filter(Boolean).join(' · '))}</small></button>`
                )
                .join('')}</div>`
            : ''
        }</section>`;
      })
      .join('')}</div>`;
  }

  /* ---------- la carte à poinçonner ---------- */
  function ronds(total, faits, neufs = 0) {
    const n = Math.min(total, 20);
    return `<span class="co-ronds" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<span class="co-rond"${i < faits ? ' data-fait' : i < faits + neufs ? ' data-neuf' : ''} style="--i:${Math.max(0, i - faits)}">${i < faits + neufs ? P('cocher') : i + 1}</span>`).join('')}${total > n ? `<span class="co-rond co-rond--plus">+${total - n}</span>` : ''}</span>`;
  }
  function packs(l, toutes, choisi, attr) {
    return `<div class="co-cartes" role="radiogroup" aria-label="Packs">${l
      .map(p => {
        const f = toutes.find(x => x.id === p.formule),
          gain = f ? Math.round(f.prix * p.seances - p.prix) : 0;
        return `<button class="co-carte co-pack" type="button" role="radio" aria-checked="${p.id === choisi}" ${attr('p', p.id)}><span class="co-tete"><span class="co-textes"><span class="co-nom">${esc(p.nom)}</span><span class="co-detail">${esc([f && f.joueurs > 1 ? 'À ' + f.joueurs : '', duree(p.duree), p.stage ? 'sur une semaine' : p.validite ? `valable ${p.validite} mois` : ''].filter(Boolean).join(', '))}</span></span><span class="co-prix">${esc(euros(p.prix))}</span></span>${ronds(p.seances, 0)}<span class="co-pied"><span>${esc(euros(p.prix / p.seances))} la séance</span>${gain >= 1 ? `<span class="co-gain">${esc(euros(gain))} de moins</span>` : ''}</span></button>`;
      })
      .join('')}</div>`;
  }

  /* ---------- les abonnements : un ensemble par carte, ses durées dedans ---------- */
  const PERIODE = { mois: 'par mois', trimestre: 'par trimestre', '6 mois': 'tous les 6 mois', an: 'par an' };
  const parPeriode = a => PERIODE[a.periode] || 'par mois';
  const nomAbo = a => {
    const i = String(a.nom).indexOf(' · ');
    return i > 0 ? [a.nom.slice(0, i), a.nom.slice(i + 3)] : [a.nom, ''];
  };
  function mois(n) {
    return `<span class="co-mois" aria-hidden="true">${[0, 1, 2, 3]
      .map(i => {
        const k = Math.floor((n * (i + 1)) / 4) - Math.floor((n * i) / 4);
        return `<span class="co-semaine"><span class="co-balles">${'<i></i>'.repeat(Math.min(k, 4))}</span><small>S${i + 1}</small></span>`;
      })
      .join('')}</span>`;
  }
  const engagement = a =>
    a.engagement > 1
      ? `Engagement ${a.periode === 'mois' ? a.engagement + ' mois' : a.periode === 'an' ? a.engagement + ' ans' : `${a.engagement} fois ${a.periode === 'trimestre' ? '3 mois' : '6 mois'}`}`
      : 'Sans engagement';
  function abos(l, choisi, attr) {
    const ens = [];
    l.forEach(a => {
      const [nom] = nomAbo(a),
        e = nomAbo(a)[1] && ens.find(x => x.nom === nom);
      if (e) e.l.push(a);
      else ens.push({ nom, l: [a] });
    });
    return `<div class="co-cartes">${ens
      .map(e => {
        const a = e.l.find(x => x.id === choisi) || e.l[0],
          n = Math.max(1, +a.parMois || 4);
        return `<section class="co-carte co-abo" data-choisi="${a.id === choisi}"><button class="co-abo__haut" type="button" aria-pressed="${a.id === choisi}" ${attr('a', a.id)}><span class="co-tete"><span class="co-textes"><span class="co-nom">${esc(e.nom)}</span><span class="co-detail">${n} ${n > 1 ? 'séances' : 'séance'} par mois, ${esc(duree(a.duree))}</span></span><span class="co-prix">${esc(euros(a.prix))}<small>${parPeriode(a)}</small></span></span>${mois(n)}</button>${
          e.l.length > 1
            ? `<div class="co-variantes" role="radiogroup" aria-label="Durée de l’abonnement">${e.l.map(x => `<button class="co-variante" type="button" role="radio" aria-checked="${x.id === choisi}" ${attr('a', x.id)}><span>${esc(nomAbo(x)[1])}</span><small>${esc(euros(x.prix))}</small></button>`).join('')}</div>`
            : `<p class="co-detail">${esc(engagement(a))}</p>`
        }</section>`;
      })
      .join('')}</div>`;
  }

  /* les trois sortes d'offre, seulement celles qui existent */
  const SORTES = [
    ['f', 'joueur', 'À la séance'],
    ['p', 'cocher', 'Pack'],
    ['a', 'agenda', 'Abonnement']
  ];
  function onglets(dispo, actif, attr) {
    const l = SORTES.filter(s => dispo.includes(s[0]));
    return l.length < 2
      ? ''
      : `<div class="co-onglets" role="tablist" aria-label="Sorte de formule">${l.map(([k, p, nom]) => `<button class="co-onglet" type="button" role="tab" aria-selected="${k === actif}" ${attr(k)}>${P(p)}<span>${nom}</span></button>`).join('')}</div>`;
  }

  window.Cours = { terrain, familles, formules, ronds, packs, abos, mois, onglets, euros, duree, prix, parPeriode };
})();
