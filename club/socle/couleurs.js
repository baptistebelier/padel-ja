/* Socle /RAM — couleurs.js : l'éditeur de couleurs de l'interface (Réglages, Apparence), commun aux trois applis.
   Trois couleurs au choix (boutons, menu et cartes foncées, fonds) ou une harmonie prête. Le calcul des jetons, de jour
   et de nuit, est dans teintes.js. Le choix reste sur l'appareil, par appli. Rien n'est chargé tant que rien n'est choisi :
   l'appli garde alors exactement ses couleurs d'origine (jetons.css). */
(function () {
  const doc = document,
    T = window.Teintes,
    appli = doc.documentElement.dataset.app || 'ram',
    cle = appli + '-couleurs',
    P = nom => window.Socle.picto(nom),
    TROIS = {
      action: ['Boutons et repères', 'Action principale, onglet choisi, compteurs'],
      structure: ['Menu et cartes foncées', 'Le menu, les cartes mises en avant'],
      fond: ['Fonds', 'La page, les cartes, les textes']
    },
    HARMONIES = [
      ['Terre battue', '#f08a4b', '#5c2413', '#c9825f'],
      ['Gazon', '#d7e34a', '#1d4d2b', '#7aa06f'],
      ['Océan', '#37c6d0', '#0d3f5c', '#5a9bb5'],
      ['Lavande', '#c6a1ff', '#35255f', '#8a78b8'],
      ['Corail', '#ff7d7d', '#4a1f3d', '#c98a9a'],
      ['Soleil', '#ffc629', '#3a2f12', '#b9a468'],
      ['Graphite', '#ffffff', '#26272b', '#808080']
    ];

  /* ---------- les couleurs d'origine, lues dans la feuille des jetons ---------- */
  let origine = null;
  const lireOrigine = () => {
    if (origine) return origine;
    const o = { jour: {}, nuit: {} };
    [...doc.styleSheets].forEach(f => {
      let regles = [];
      try {
        regles = [...f.cssRules];
      } catch (e) {
        /* feuille d'un autre site : pas la nôtre */
      }
      regles.forEach(r => {
        const m =
          r.selectorText && r.selectorText.match(/data-app="?(\w+)"?\]\[data-mode="?(jour|nuit)"?\](?=\s*(,|$))/);
        if (!m || m[1] !== appli || r.parentStyleSheet.ownerNode.id === 'couleurs-choisies') return;
        [...r.style]
          .filter(n => n.startsWith('--c-'))
          .forEach(n => (o[m[2]][n.slice(4)] = r.style.getPropertyValue(n).trim()));
      });
    });
    return (origine = o);
  };

  /* ---------- le choix gardé sur l'appareil ---------- */
  const propre = v =>
    Object.fromEntries(Object.keys(TROIS).map(k => [k, T.valide((v || {})[k]) ? v[k].toLowerCase() : '']));
  let S = propre();
  try {
    S = propre(JSON.parse(localStorage.getItem(cle) || '{}'));
  } catch (e) {
    /* stockage interdit ou abîmé : couleurs d'origine */
  }
  const choisi = () => Object.values(S).some(Boolean);
  const garder = () => {
    try {
      if (choisi()) localStorage.setItem(cle, JSON.stringify(S));
      else localStorage.removeItem(cle);
    } catch (e) {
      /* le choix vaut pour cette visite */
    }
  };
  const calculer = () => T.jetons(S, lireOrigine(), { texteAction: appli === 'pista', infoSuit: appli === 'buvette' });
  const suite = t =>
    Object.entries(t)
      .map(([n, v]) => `--c-${n}:${v}`)
      .join(';');
  function appliquer() {
    let el = doc.getElementById('couleurs-choisies');
    if (!choisi()) return el && el.remove();
    if (!el) {
      el = doc.createElement('style');
      el.id = 'couleurs-choisies';
    }
    const j = calculer(),
      q = `:root[data-app="${appli}"]`;
    el.textContent = `${q},${q}[data-mode="jour"]{${suite(j.jour)}}${q}[data-mode="nuit"]{${suite(j.nuit)}}@media (prefers-color-scheme:dark){${q}:not([data-mode]){${suite(j.nuit)}}}`;
    doc.head.append(el);
  }

  /* ---------- l'éditeur ---------- */
  const actuelle = k =>
    S[k] || (o => ({ action: o.primary, structure: o.structure, fond: o.border })[k])(lireOrigine().jour) || '#808080';
  const apercu = (m, nom) =>
    `<div class="couleurs__vue" role="img" aria-label="Aperçu de ${m}" style="${suite({ ...lireOrigine()[m], ...calculer()[m] }).replace(/"/g, '')}"><span class="couleurs__menu"><i></i><i data-ici></i><i></i></span><span class="couleurs__page"><b>${nom}</b><span class="couleurs__carte"><b></b><u></u></span><span class="couleurs__fonce"><b></b><u></u></span><em>Action</em></span></div>`;
  const vues = () => apercu('jour', 'Jour') + apercu('nuit', 'Nuit');
  const harmonie = ([nom, a, s, f], i) => {
    const d = lireOrigine().jour,
      [x, y, z] = i ? [a, s, f] : [d.primary, d.structure, d.sunken];
    return `<button class="couleurs__harmonie" type="button" role="radio" aria-checked="${i ? S.action === a && S.structure === s && S.fond === f : !choisi()}" data-harmonie="${i}"><span aria-hidden="true"><i style="background:${y}"></i><i style="background:${x}"></i><i style="background:${z}"></i></span>${nom}${P('cocher')}</button>`;
  };
  const TOUTES = [['D’origine', '', '', '']].concat(HARMONIES);
  const reglages =
    () => `<div class="couleurs reglages__bloc"><h3 class="reglages__nom">Couleurs</h3><section class="carte pile" aria-label="Couleurs"><div class="couleurs__vues">${vues()}</div>
    <div class="couleurs__harmonies" role="radiogroup" aria-label="Harmonie">${TOUTES.map(harmonie).join('')}</div>
    <div class="couleurs__trois">${Object.entries(TROIS)
      .map(
        ([k, [nom, detail]]) =>
          `<label class="couleurs__choix"><span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span><input type="color" value="${actuelle(k)}" data-couleur="${k}" aria-label="${nom}"></label>`
      )
      .join('')}</div>
    <p class="t-petit t-second">La clarté s’ajuste toute seule pour que les textes restent lisibles, de jour comme de nuit. Ces couleurs restent sur cet appareil.</p></section></div>`;

  /* l'écran suit sans être redessiné : le sélecteur de couleur de l'appareil reste ouvert */
  function rafraichir(sauf) {
    garder();
    appliquer();
    doc.querySelectorAll('.couleurs').forEach(r => {
      r.querySelector('.couleurs__vues').innerHTML = vues();
      r.querySelectorAll('[data-harmonie]').forEach((b, i) => {
        const [, a, s, f] = TOUTES[i];
        b.setAttribute('aria-checked', String(i ? S.action === a && S.structure === s && S.fond === f : !choisi()));
      });
      r.querySelectorAll('[data-couleur]').forEach(x => x !== sauf && (x.value = actuelle(x.dataset.couleur)));
    });
  }
  doc.addEventListener('input', ev => {
    const k = ev.target.dataset && ev.target.dataset.couleur;
    if (!k || !T.valide(ev.target.value)) return;
    S[k] = ev.target.value.toLowerCase();
    rafraichir(ev.target);
  });
  doc.addEventListener('click', ev => {
    const b = ev.target.closest('[data-harmonie]');
    if (!b) return;
    const [, action, structure, fond] = TOUTES[+b.dataset.harmonie];
    S = { action, structure, fond };
    rafraichir();
  });

  appliquer();
  window.Couleurs = { reglages };
})();
