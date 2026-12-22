/* Nouvelle /Dojo — dojo/doublons.js : trouver deux fiches du même élève et les réunir.
   Le calcul est dans club/fusion.js ; en ligne, le serveur l'applique en une seule écriture (/api/coach/fusionner). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    F = window.FUSION,
    esc = DJ.esc;

  /* les fiches du club ouvert (ou lu par D.dans) ; compte : la personne est adhérente du club */
  const lignes = () =>
    M.mesEleves()
      .filter(e => D.get('eleve', e.k) || D.get('member', e.k))
      .map(e => Object.assign(e, { compte: !!D.get('member', e.k) }));
  /* comparer tous les noms deux à deux est long : on ne recommence que si les fiches ont changé */
  const deja = new Map(); // club → [les fiches comparées, le résultat]
  const chercher = () => {
    const l = lignes(),
      sig = JSON.stringify(l);
    if ((deja.get(D.club) || [])[0] !== sig) deja.set(D.club, [sig, F.chercher(l)]);
    return deja.get(D.club)[1];
  };
  const trouver = () => D.reunir(chercher);
  const longue = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  DJ.dateCreation = k => {
    const f = D.get('eleve', k),
      t = f ? F.creation(D.get('member', k) ? '' : k, f) : 0;
    return t ? longue(t) : '';
  };

  DJ.carteDoublons = () => {
    const n = trouver().length;
    return n
      ? `<button class="ligne dj-doublons" type="button" data-a="doublons">${P('groupe')}<span class="ligne__textes"><span class="ligne__titre">${n > 1 ? `${n} élèves en double ?` : 'Un élève en double ?'}</span><span class="ligne__detail">Vérifie et réunis les fiches</span></span>${P('droite', 'ligne__chevron')}</button>`
      : '';
  };
  DJ.A.doublons = () => {
    const l = trouver();
    DJ.panneau(
      'Élèves en double',
      l.length
        ? `<div class="liste">${l
            .map(
              x =>
                `<button class="ligne" type="button" data-a="voirDoublon" data-club="${esc(x.dans)}" data-garder="${esc(x.garder.k)}" data-doublon="${esc(x.doublon.k)}">${DJ.avatar(x.garder.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.garder.n)}</span><span class="ligne__detail">${esc([x.raison, D.tous && D.nomDe(x.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : DJ.etat('cocher', 'Aucun doublon', 'Chaque élève a une seule fiche.')
    );
  };

  /* depuis une fiche : choisir l'autre à la main, même si les noms ne se ressemblent pas */
  DJ.A.choisirDoublon = d => {
    const moi = lignes().find(e => e.k === d.id),
      l = lignes().filter(e => e.k !== d.id && !(moi && moi.compte && e.compte));
    DJ.panneau(
      'Quelle est l’autre fiche ?',
      moi && l.length
        ? `<div class="liste">${l
            .map(e => {
              const [g, x] = F.conseiller(moi, e);
              return `<button class="ligne" type="button" data-a="voirDoublon" data-garder="${esc(g.k)}" data-doublon="${esc(x.k)}">${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span><span class="ligne__detail">${esc(detail(e))}</span></span>${P('droite', 'ligne__chevron')}</button>`;
            })
            .join('')}</div>`
        : DJ.etat('joueur', 'Aucune autre fiche', 'Il n’y a pas d’autre élève à réunir dans ce club.')
    );
  };
  const detail = e => {
    const t = F.creation(e.compte ? '' : e.k, e.fiche);
    return [
      e.compte ? 'Compte /Buvette' : '',
      t ? `Créée le ${longue(t)}` : 'Date de création inconnue',
      e.fiche.mail || e.fiche.tel || ''
    ]
      .filter(Boolean)
      .join(' · ');
  };

  /* comparer les deux fiches ; celle qui est cochée reste */
  DJ.A.voirDoublon = d => {
    const l = lignes(),
      g = l.find(e => e.k === d.garder),
      x = l.find(e => e.k === d.doublon);
    if (!g || !x) return DJ.A.doublons();
    const conseil = F.conseiller(g, x)[0].k,
      carte = (e, garde, autre) =>
        `<button class="ligne" type="button" role="radio" aria-checked="${garde}"${garde ? ' aria-selected="true"' : ''} ${autre.compte ? 'disabled' : ''} data-a="voirDoublon" data-garder="${esc(e.k)}" data-doublon="${esc(autre.k)}">${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span><span class="ligne__detail">${esc(detail(e))}</span><span class="ligne__detail">${esc(
          [
            (e.fiche.achats || []).length ? DJ.pluriel(e.fiche.achats.length, 'achat') : 'Aucun achat',
            M.groupesDe(e.k)
              .map(y => y.name)
              .join(', ') || 'Aucun cours'
          ].join(' · ')
        )}</span>${e.k === conseil ? `<span><span class="etiquette etiquette--reussi">${P('cocher')}Conseillée</span></span>` : ''}</span>${garde ? P('cocher') : ''}</button>`;
    // toujours dans le même ordre : la conseillée d'abord, quel que soit mon choix
    const [a, b] = conseil === g.k ? [g, x] : [x, g];
    DJ.panneau(
      'Quelle fiche garder ?',
      `<div class="liste" role="radiogroup" aria-label="Fiche à garder">${carte(a, a === g, b)}${carte(b, b === g, a)}</div>
      <p class="t-petit t-second">Les coordonnées, les achats, les cours, les séances et les messages de l’autre fiche passent sur celle que tu gardes. L’autre fiche est ensuite supprimée.</p>`,
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="fusionner" data-garder="${esc(g.k)}" data-doublon="${esc(x.k)}">${P('groupe')}<span class="bouton__nom">Réunir les deux fiches</span></button>
      <button class="bouton bouton--discret bouton--plein" type="button" data-a="pasDoublon" data-garder="${esc(g.k)}" data-doublon="${esc(x.k)}">Ce sont deux personnes</button>`
    );
  };
  DJ.A.pasDoublon = d => {
    D.modifier('eleve', d.garder, e => {
      if (!e.n) e.n = M.nom(d.garder);
      e.distinct = [...new Set((e.distinct || []).concat(d.doublon))];
    });
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: 'C’est noté', detail: 'Ces deux fiches restent séparées' });
  };
  DJ.A.fusionner = async d => {
    const nom = M.nom(d.garder),
      club = D.club;
    const ok = await DJ.confirmer({
      titre: 'Réunir les deux fiches ?',
      texte: `Tout passe sur la fiche de ${nom}. L’autre fiche est supprimée : on ne peut pas revenir en arrière.`,
      oui: 'Réunir',
      non: 'Annuler',
      danger: true
    });
    if (!ok || club !== D.club) return;
    try {
      let bilan;
      if (D.mode === 'live') {
        if (!(await D.toutEnvoye())) throw new Error('Tes dernières modifications ne sont pas encore enregistrées.');
        bilan = (await D.api('/api/coach/fusionner', { club, garder: d.garder, doublon: d.doublon })).bilan;
        await D.synchroniser(true);
      } else {
        const items = ['eleve', 'member', 'group', 'cours', 'seance', 'suivi', 'objectif', 'brouillon'].flatMap(coll =>
            D.liste(coll).map(x => ({ coll, id: x.id, data: x }))
          ),
          r = F.preparer(items, d.garder, d.doublon);
        bilan = r.bilan;
        r.ops.forEach(o => {
          if (!o.data) return D.supprimer(o.coll, o.id);
          D.modifier(o.coll, o.id, x => {
            Object.keys(x).forEach(c => delete x[c]);
            Object.assign(x, o.data, { id: o.id });
          });
        });
      }
      DJ.fermerPanneau();
      DJ.aller('eleve', D.ref({ dans: club }, d.garder));
      window.Socle.message({
        etat: 'reussi',
        titre: 'Fiches réunies',
        detail:
          [bilan.seances && DJ.pluriel(bilan.seances, 'séance'), bilan.achats && DJ.pluriel(bilan.achats, 'achat')]
            .filter(Boolean)
            .join(' et ') || nom
      });
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Fiches pas réunies', detail: e.message });
    }
  };
})();
