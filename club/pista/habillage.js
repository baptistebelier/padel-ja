/* Nouvelle /Pista — pista/habillage.js : les logos, les partenaires et l'écran TV du tournoi ouvert (action
   tournament/update du moteur), et les modèles de tournoi (/api/templates). Ce que chaque nouveau tournoi reprend se
   règle dans reglages.js, avec les mêmes choix (PI.habillage). */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const image = u =>
    /^(\/(api\/img|medias)\/[\w./?=&-]+|data:image\/[\w.+-]+;base64,[\w+/=]+)$/.test(u || '') ? u : '';
  const probleme = (titre, e) => window.Socle.message({ etat: 'erreur', titre, detail: e.message });
  const bien = (titre, detail) => window.Socle.message({ etat: 'reussi', titre, detail });
  const vers = async (chemin, corps, methode) => {
    const r = await fetch(
      chemin,
      corps || methode
        ? {
            method: methode || 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corps || {})
          }
        : { credentials: 'include' }
    );
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw new Error(d.error || 'Le serveur ne répond pas.');
    return d;
  };

  PI.vers = vers;
  let B = null; // le brouillon ouvert : { p: les valeurs, garder: ce que fait « Enregistrer » }
  const copie = x => JSON.parse(JSON.stringify(x || {}));

  /* ---------- logos, partenaires, habillage de l'écran TV ---------- */
  const LOGOS = [
    ['logo', 'Logo principal', ''],
    ['logoLight', 'Version claire, pour la TV', 'sombre'],
    ['logoDark', 'Version sombre, pour les PDF', '']
  ];
  const COULEURS = [
    ['bg', 'Fond'],
    ['primary', 'Surfaces'],
    ['accent', 'Accent'],
    ['accent2', 'Second accent']
  ];
  const FONDS = [
    ['plain', 'Uni'],
    ['dots', 'Trame de points'],
    ['grid', 'Quadrillage'],
    ['stripes', 'Rayures'],
    ['court', 'Lignes de terrain'],
    ['gradient', 'Dégradé'],
    ['ram-padel', 'Motif padel'],
    ['ram-tennis', 'Motif tennis'],
    ['ram-mixte', 'Motif padel et tennis']
  ];
  const ANGLES = [
    ['square', 'Droits'],
    ['round', 'Arrondis']
  ];
  const TITRES = [
    ['pista', 'Pista'],
    ['street', 'Inclinés et surlignés'],
    ['sobre', 'Droits']
  ];
  PI.habillage = { image, COULEURS, FONDS, ANGLES, TITRES };
  const choisir = (cible, nom, u, sombre) =>
    `<div class="pi-image">${image(u) ? `<span class="pi-image__vue${sombre ? ' pi-image__vue--sombre' : ''}"><img src="${esc(image(u))}" alt=""></span>` : ''}${nom ? `<span class="pi-image__nom">${esc(nom)}</span>` : ''}<label class="bouton bouton--surface bouton--petit bouton-fichier"><span class="bouton__nom">${image(u) ? 'Changer' : 'Choisir'}</span><input type="file" accept="image/*" data-habillage="${cible}" aria-label="Choisir l’image : ${esc(nom || 'partenaire')}"></label>${image(u) ? `<button class="bouton-picto" type="button" data-a="retirerImage" data-cible="${cible}" aria-label="Retirer l’image">${P('corbeille')}</button>` : ''}</div>`;
  const interrupteur = (nom, label, on) =>
    `<label class="ligne-reglage"><span class="ligne-reglage__nom">${label}</span><span class="interrupteur"><input type="checkbox" role="switch" data-look="${nom}"${on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
  function vueHabillage() {
    const p = B.p,
      l = p.look;
    PI.panneau(
      'Logos et écran TV',
      PI.form(
        `<h3 class="t-corps-fort">Logo du club</h3>${LOGOS.map(([k, n, s]) => choisir(k, n, p[k], s)).join('')}
        <h3 class="t-corps-fort">Partenaires</h3>${p.sponsors.map((s, i) => `<div class="pile">${PI.champ('sp' + i, 'Partenaire ' + (i + 1), s.name, { max: 60 })}${choisir('sp:' + i, '', s.logo)}<button class="bouton bouton--discret bouton--petit" type="button" data-a="retirerPartenaire" data-i="${i}">Retirer ce partenaire</button></div>`).join('')}
        <button class="bouton bouton--surface" type="button" data-a="ajouterPartenaire">${P('plus')}<span class="bouton__nom">Ajouter un partenaire</span></button>
        <h3 class="t-corps-fort">Écran TV</h3><div>${COULEURS.map(([k, n]) => `<label class="pi-couleur"><span>${n}</span><input type="color" name="co${k}" value="${esc(p.colors[k])}"></label>`).join('')}</div>
        <div class="pi-deux">${PI.choix('font', 'Police des titres', Object.entries(E.LOOK_FONTS), l.font)}${PI.choix('bg', 'Arrière-plan', FONDS, l.bg)}${PI.choix('corners', 'Angles', ANGLES, l.corners)}${PI.choix('style', 'Titres', TITRES, l.style)}</div>${interrupteur('shadows', 'Ombres', l.shadows)}${interrupteur('borders', 'Contours', l.borders)}${interrupteur('deco', 'Bandes décoratives', l.deco)}`
      ),
      PI.pied('garderHabillage', 'Enregistrer'),
      B.sous
    );
  }
  const releverHabillage = () => {
    const o = PI.lire(),
      p = B.p;
    p.sponsors.forEach((s, i) => (s.name = o['sp' + i] || ''));
    COULEURS.forEach(([k]) => (p.colors[k] = o['co' + k]));
    ['font', 'bg', 'corners', 'style'].forEach(k => (p.look[k] = o[k]));
    document.querySelectorAll('#pi-panneau [data-look]').forEach(i => (p.look[i.dataset.look] = i.checked));
  };
  const ouvrirHabillage = (depart, sous, garder) => {
    const p = copie(depart);
    p.sponsors = Array.isArray(p.sponsors) ? p.sponsors : [];
    p.colors = Object.assign({}, E.RAM_COLORS, p.colors || {});
    p.look = Object.assign({}, E.DEFAULT_LOOK, p.look || {});
    B = { p, sous, garder };
    vueHabillage();
  };
  PI.A.habillageTournoi = () =>
    ouvrirHabillage(D.T.tournament, 'Pour ce tournoi seulement.', async p => {
      const { logo = '', logoLight = '', logoDark = '', sponsors, colors, look } = p;
      await D.agir('tournament/update', { logo, logoLight, logoDark, sponsors, colors, look });
      return 'L’écran TV et les documents suivent.';
    });
  PI.A.garderHabillage = async () => {
    releverHabillage();
    try {
      const detail = await B.garder(B.p);
      PI.fermerPanneau();
      bien('Habillage enregistré', detail);
    } catch (e) {
      probleme('Habillage non enregistré', e);
    }
  };
  const poserImage = (cible, u) => {
    if (cible.startsWith('sp:')) B.p.sponsors[+cible.slice(3)].logo = u;
    else B.p[cible] = u;
    vueHabillage();
  };
  PI.A.retirerImage = d => {
    releverHabillage();
    poserImage(d.cible, '');
  };
  PI.A.ajouterPartenaire = () => {
    releverHabillage();
    if (B.p.sponsors.length < 40) B.p.sponsors.push({ id: 's' + Date.now().toString(36), name: '', logo: '' });
    vueHabillage();
  };
  PI.A.retirerPartenaire = d => {
    releverHabillage();
    B.p.sponsors.splice(+d.i, 1);
    vueHabillage();
  };
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-habillage]');
    if (!i || !i.files[0]) return;
    releverHabillage();
    const c = i.dataset.habillage;
    try {
      poserImage(c, await window.Appareil.image(i.files[0], c.startsWith('sp:') ? { large: 480, haut: 120 } : {}));
    } catch (e) {
      probleme('Image non ajoutée', e);
    }
  });

  /* ---------- mes modèles ---------- */
  const garderModeles = l => {
    D.mesModeles = l || [];
    PI.redessiner();
  };
  PI.A.supprimerModele = async d => {
    const m = (D.mesModeles || []).find(x => x.id === d.id);
    if (!m) return;
    if (!(await PI.confirmer({ titre: 'Supprimer ce modèle ?', texte: m.name, oui: 'Supprimer', danger: true })))
      return;
    try {
      await vers('/api/templates?id=' + encodeURIComponent(m.id), null, 'DELETE');
      garderModeles(D.mesModeles.filter(x => x.id !== m.id));
      bien('Modèle supprimé');
    } catch (e) {
      probleme('Modèle non supprimé', e);
    }
  };
  PI.A.enModele = () =>
    PI.panneau(
      'Garder comme modèle',
      PI.form(PI.champ('nom', 'Nom du modèle', D.T.tournament.name, { max: 60 })),
      PI.pied('garderModele', 'Enregistrer'),
      'La catégorie, la formule, les formats, les terrains et les horaires. Pas les inscrits.'
    );
  PI.A.garderModele = async () => {
    const { nom } = PI.lire();
    if (!nom) return PI.erreur('nom', 'Donne-lui un nom');
    try {
      garderModeles((await vers('/api/templates', { tid: D.tid, name: nom })).mine);
      PI.fermerPanneau();
      bien('Modèle enregistré', nom);
    } catch (e) {
      probleme('Modèle non enregistré', e);
    }
  };
})();
