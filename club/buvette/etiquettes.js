/* Nouvelle /Buvette — buvette/etiquettes.js : les étiquettes des adhérents (Bénévole, Capitaine, Nouveau…).
   Le bureau les crée (nom, couleur, picto) dans la fiche du club (conf.tags) et les donne (champ « tags » de l'adhérent,
   que le serveur n'accepte que du bureau). Tout le club les voit : répertoire, profil, filtres, recherche. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    COULEURS = [
      ['bleu', 'Bleu'],
      ['vert', 'Vert'],
      ['jaune', 'Jaune'],
      ['orange', 'Orange'],
      ['rouge', 'Rouge'],
      ['rose', 'Rose'],
      ['violet', 'Violet'],
      ['gris', 'Gris']
    ],
    PICTOS = [
      ['etoile', 'Étoile'],
      ['coeur', 'Cœur'],
      ['trophee', 'Trophée'],
      ['club', 'Club'],
      ['groupe', 'Groupe'],
      ['balle', 'Balle'],
      ['terrain', 'Terrain'],
      ['cours', 'Cours'],
      ['bar', 'Bar'],
      ['info', 'Info']
    ],
    IDEES = [
      ['Bénévole', 'vert', 'coeur'],
      ['Capitaine', 'bleu', 'trophee'],
      ['Nouveau', 'jaune', 'etoile'],
      ['Parent', 'rose', 'groupe'],
      ['Partenaire de jeu', 'violet', 'balle']
    ],
    MAX = 30,
    MAX_PAR_ADHERENT = 8;

  /* ---------- lire ---------- */
  M.etiquettes = () =>
    (M.conf().tags || [])
      .filter(x => x && x.id && x.nom)
      .map(x => ({
        id: String(x.id),
        nom: BV.net(x.nom),
        coul: COULEURS.some(c => c[0] === x.coul) ? x.coul : 'gris',
        picto: PICTOS.some(p => p[0] === x.picto) ? x.picto : 'etoile'
      }));
  M.etiquettesDe = k => {
    const l = M.fiche(k).tags;
    return Array.isArray(l) && l.length ? M.etiquettes().filter(x => l.includes(x.id)) : [];
  };
  const porteurs = id => M.adherents().filter(m => (m.tags || []).includes(id));
  const html = x => `<span class="bv-tag" data-coul="${x.coul}">${P(x.picto)}<span>${esc(x.nom)}</span></span>`;
  /* en rangée : toutes, ou les premières et « +2 » */
  BV.etiquettesDe = (k, max = 99) => {
    const l = M.etiquettesDe(k);
    return l.length
      ? `<span class="bv-tags">${l.slice(0, max).map(html).join('')}${l.length > max ? `<span class="bv-tag" data-coul="gris" aria-label="et ${l.length - max} de plus">+${l.length - max}</span>` : ''}</span>`
      : '';
  };
  BV.filtresEtiquettes = () => M.etiquettes().map(x => ['tag:' + x.id, x.nom]);
  BV.porteEtiquette = (m, f) => (m.tags || []).includes(String(f).slice(4));

  /* ---------- donner : dans la fiche d'un adhérent, ou depuis l'étiquette ---------- */
  BV.choixEtiquettes = k => {
    const l = M.etiquettes(),
      a = M.fiche(k).tags || [];
    return `<div class="reglages__bloc"><h3 class="reglages__nom">Étiquettes</h3>${
      l.length
        ? `<div class="bv-tags bv-tags--choix" role="group" aria-label="Étiquettes" data-coche-nom="tags">${l.map(x => `<button class="bv-tag" type="button" data-coul="${x.coul}" data-v="${esc(x.id)}" aria-pressed="${a.includes(x.id)}" data-bascule>${P(x.picto)}<span>${esc(x.nom)}</span>${P('cocher', 'bv-tag__oui')}</button>`).join('')}</div>`
        : '<p class="t-petit t-second">Crée d’abord une étiquette dans Gérer le club, Étiquettes.</p>'
    }</div>`;
  };
  BV.poserEtiquettes = (m, l) => {
    const propres = l.slice(0, MAX_PAR_ADHERENT);
    if (propres.length) m.tags = propres;
    else delete m.tags;
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-bascule]');
    if (b) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    const c = ev.target.closest('[data-un-de] > button');
    if (!c) return;
    const g = c.parentElement;
    [...g.children].forEach(x => x.setAttribute('aria-checked', String(x === c)));
    const f = c.closest('form');
    f.elements[g.dataset.unDe].value = c.dataset.v;
    apercu(f);
  });
  /* la liste des adhérents d'une étiquette se filtre en tapant, sans perdre les coches */
  document.addEventListener('input', ev => {
    if (ev.target.name === 'nomTag') return apercu(ev.target.form);
    if (!ev.target.matches('[data-cherche-porteur]')) return;
    const q = BV.plat(ev.target.value);
    ev.target
      .closest('form')
      .querySelectorAll('[data-nom]')
      .forEach(b => (b.hidden = !!q && !b.dataset.nom.includes(q)));
  });

  /* ---------- gérer (bureau) ---------- */
  const carte = x => {
    const l = porteurs(x.id);
    return `<article class="carte pile bv-tag-carte"><div class="bv-bloc__tete">${html(x)}<span class="t-petit t-second">${l.length ? BV.pluriel(l.length, 'adhérent') : 'Personne encore'}</span></div>${l.length ? BV.visages(l.map(m => m.id)) : ''}<div class="bv-boutons">${BV.bouton('Donner', 'tagQui', { id: x.id, picto: 'joueur' })}${BV.bouton('Modifier', 'tagEdit', { id: x.id, picto: 'crayon', genre: 'discret' })}</div></article>`;
  };
  BV.pageEtiquettes = () => {
    const l = M.etiquettes(),
      reste = IDEES.filter(([n]) => !l.some(x => BV.plat(x.nom) === BV.plat(n)));
    return `<p class="t-corps">Tout le club voit les étiquettes, dans le répertoire et sur les profils. Seul le bureau les donne.</p>${BV.bouton('Nouvelle étiquette', 'tagEdit', { picto: 'plus', genre: 'principal', plein: true })}${l.length ? `<div class="bv-tag-cartes">${l.map(carte).join('')}</div>` : ''}${
      reste.length
        ? `<div class="reglages__bloc"><h3 class="reglages__nom">Idées à ajouter</h3><div class="bv-tags bv-tags--choix">${reste.map(([n, c, p]) => `<button class="bv-tag" type="button" data-coul="${c}" data-a="tagIdee" data-v="${esc(n)}">${P('plus')}<span>${esc(n)}</span></button>`).join('')}</div></div>`
        : ''
    }`;
  };
  const enregistrer = x =>
    D.modifier('conf', 'main', c => {
      const l = Array.isArray(c.tags) ? c.tags : [],
        i = l.findIndex(y => y.id === x.id);
      c.tags = i < 0 ? l.concat(x) : l.map((y, j) => (j === i ? x : y));
    });
  const plein = () => {
    if (M.etiquettes().length < MAX) return false;
    BV.dire('Trop d’étiquettes', `Le club en a déjà ${MAX}. Supprimes-en une d’abord.`, 'attention');
    return true;
  };
  BV.A.tagIdee = d => {
    const i = IDEES.find(x => x[0] === d.v);
    if (!i || plein()) return;
    enregistrer({ id: BV.nouvelId('t'), nom: i[0], coul: i[1], picto: i[2] });
    BV.dire(`« ${i[0]} » ajoutée`);
  };
  const unDe = (nom, titre, options, valeur, dedans) =>
    `<div class="reglages__bloc"><h3 class="reglages__nom">${titre}</h3><input type="hidden" name="${nom}" value="${valeur}"><div class="bv-un-de" role="radiogroup" aria-label="${titre}" data-un-de="${nom}">${options.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === valeur}" aria-label="${n}" title="${n}" data-v="${v}"${nom === 'coulTag' ? ` data-coul="${v}"` : ''}>${dedans(v)}</button>`).join('')}</div></div>`;
  function apercu(f) {
    const z = f.querySelector('[data-apercu-tag]');
    if (z)
      z.innerHTML = html({
        nom: f.elements.nomTag.value.trim() || 'Aperçu',
        coul: f.elements.coulTag.value,
        picto: f.elements.pictoTag.value
      });
  }
  BV.A.tagEdit = d => {
    const x = M.etiquettes().find(y => y.id === d.id);
    if (!x && plein()) return;
    const v = x || { nom: '', coul: 'bleu', picto: 'etoile' };
    BV.feuille(x ? 'Modifier l’étiquette' : 'Nouvelle étiquette', {
      nom: 'tag',
      id: x ? x.id : '',
      bouton: x ? 'Enregistrer' : 'Créer',
      autres: x ? BV.bouton('Supprimer', 'tagSuppr', { id: x.id, genre: 'danger', plein: true }) : '',
      corps: `<div class="bv-tag-apercu" data-apercu-tag>${html({ ...v, nom: v.nom || 'Aperçu' })}</div>${BV.champ('nomTag', 'Nom', v.nom, { requis: true, max: 24 })}${unDe('coulTag', 'Couleur', COULEURS, v.coul, () => P('cocher'))}${unDe('pictoTag', 'Picto', PICTOS, v.picto, P)}`
    });
  };
  BV.envoi('tag', (v, f) => {
    const nom = v.nomTag.trim(),
      id = f.dataset.id;
    if (!nom) throw new Error('Donne un nom à l’étiquette.');
    if (M.etiquettes().some(x => x.id !== id && BV.plat(x.nom) === BV.plat(nom)))
      throw new Error('Une étiquette porte déjà ce nom.');
    enregistrer({ id: id || BV.nouvelId('t'), nom: BV.sur(nom.slice(0, 24)), coul: v.coulTag, picto: v.pictoTag });
    BV.dire(id ? 'Étiquette modifiée' : 'Étiquette créée');
  });
  BV.A.tagSuppr = async d => {
    const x = M.etiquettes().find(y => y.id === d.id),
      l = porteurs(d.id);
    if (
      !x ||
      !(await BV.confirmer({
        titre: `Supprimer « ${x.nom} » ?`,
        texte: l.length
          ? `${BV.pluriel(l.length, 'adhérent')} ne l’aura plus.`.replace(
              /^(\d+ adhérents) ne l’aura/,
              '$1 ne l’auront'
            )
          : 'Personne ne la porte.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    l.forEach(m =>
      D.modifier('member', m.id, o =>
        BV.poserEtiquettes(
          o,
          o.tags.filter(y => y !== d.id)
        )
      )
    );
    D.modifier('conf', 'main', c => (c.tags = (c.tags || []).filter(y => y.id !== d.id)));
    BV.fermerPanneau();
    BV.dire('Étiquette supprimée');
  };
  BV.A.tagQui = d => {
    const x = M.etiquettes().find(y => y.id === d.id);
    if (!x) return;
    BV.feuille(`Qui porte « ${x.nom} » ?`, {
      nom: 'tagQui',
      id: x.id,
      bouton: 'Enregistrer',
      corps: `<label class="recherche">${P('recherche')}<input type="search" placeholder="Chercher un adhérent" aria-label="Chercher un adhérent" data-cherche-porteur></label><div class="liste" role="group" aria-label="Adhérents" data-coche-nom="qui">${[
        ...M.adherents()
      ]
        .sort((a, b) => (b.tags || []).includes(x.id) - (a.tags || []).includes(x.id))
        .map(
          m =>
            `<button class="ligne" type="button" data-bascule data-v="${esc(m.id)}" data-nom="${esc(BV.plat(M.nom(m.id)))}" aria-pressed="${(m.tags || []).includes(x.id)}">${BV.visage(m.id)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(m.id))}</span></span>${P('cocher', 'bv-tag__oui')}</button>`
        )
        .join('')}</div>`
    });
  };
  BV.envoi('tagQui', (v, f) => {
    const id = f.dataset.id;
    let pleins = 0;
    M.adherents().forEach(m => {
      const a = (m.tags || []).includes(id),
        veut = v.qui.includes(m.id);
      if (a === veut) return;
      // les étiquettes supprimées ailleurs ne prennent pas de place
      const l = M.etiquettesDe(m.id).map(x => x.id);
      if (veut && l.length >= MAX_PAR_ADHERENT) return pleins++;
      D.modifier('member', m.id, o => BV.poserEtiquettes(o, veut ? l.concat(id) : l.filter(y => y !== id)));
    });
    if (pleins)
      BV.dire(
        'Presque tout est fait',
        `${BV.pluriel(pleins, 'adhérent')} a déjà ${MAX_PAR_ADHERENT} étiquettes.`,
        'attention'
      );
    else BV.dire('Étiquette donnée', BV.pluriel(porteurs(id).length, 'adhérent'));
  });
})();
