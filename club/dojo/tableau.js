/* Nouvelle /Dojo — dojo/tableau.js : Mon tableau, à côté de Ma journée (maquette Figma 32:5006).
   Les fiches et les colonnes sont celles du tableau du club (collection tache), lues par tous les enseignants :
   colonne { k: 'col', tab, by, nom, ord } ; fiche { k: 'carte', tab, by, col, titre, txt, ech, ord, at }.
   « Perso » (tab perso) n'est lu que par son auteur, comme le veut le serveur (lib/ramclub.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    esc = DJ.esc;
  const S = (DJ.S.tableau = { vue: 'jour', tab: 'club' });
  const DEPART = [
    ['afaire', 'À faire'],
    ['encours', 'En cours'],
    ['fait', 'Fait']
  ];
  const duTab = x => x.tab === S.tab && (x.tab !== 'perso' || x.by === D.moi);
  /* colonnes du tableau ouvert ; sans colonne enregistrée, les trois de départ (identifiants fixes : jamais en double) */
  const colonnes = () => {
    const l = D.liste('tache')
      .filter(x => x.k === 'col' && duTab(x))
      .sort((a, b) => (a.ord || 0) - (b.ord || 0));
    if (l.length) return l;
    const pre = S.tab === 'perso' ? 'tcp' + D.moi + '-' : 'tcc-';
    return DEPART.map(([k, nom], i) => ({ id: pre + k, k: 'col', tab: S.tab, by: D.moi, nom, ord: i + 1, _depart: 1 }));
  };
  const fixer = () =>
    colonnes()
      .filter(c => c._depart)
      .forEach(c =>
        D.modifier('tache', c.id, x => Object.assign(x, { k: 'col', tab: c.tab, by: c.by, nom: c.nom, ord: c.ord }))
      );
  const fiches = col =>
    D.liste('tache')
      .filter(x => x.k === 'carte' && duTab(x) && x.col === col)
      .sort((a, b) => (a.ord || 0) - (b.ord || 0));

  const etiquette = c => {
    if (!c.ech) return '';
    const auj = DJ.auj(),
      urgent = c.ech <= DJ.plus(auj, 2);
    return `<span class="etiquette ${urgent ? 'etiquette--attention' : 'etiquette--info'}">${P(urgent ? 'attention' : 'horloge')}${esc(c.ech < auj ? 'En retard' : DJ.quand(c.ech) === DJ.jourLong(c.ech) ? DJ.jourCourt(c.ech) : DJ.quand(c.ech))}</span>`;
  };
  function tableau() {
    const cols = colonnes(),
      n = cols.reduce((s, c) => s + fiches(c.id).length, 0);
    return `<div class="dj-tableau-barre"><div class="filtres" data-un-seul role="group" aria-label="Tableau">${[
      ['club', 'Club'],
      ['perso', 'Perso']
    ]
      .map(
        ([v, t]) =>
          `<button class="filtre" type="button" aria-pressed="${S.tab === v}" data-a="tableauTab" data-id="${v}">${S.tab === v ? P('cocher') : ''}${t}</button>`
      )
      .join(
        ''
      )}</div><span class="t-petit t-second">${S.tab === 'club' ? 'Partagé avec l’équipe du club' : 'Visible par toi seul'} · ${DJ.pluriel(n, 'fiche')}</span></div>
      <div class="dj-tableau">${cols
        .map(c => {
          const l = fiches(c.id);
          return `<section class="dj-colonne" aria-label="${esc(c.nom)}"><header class="dj-colonne__tete"><h2 class="dj-section">${esc(c.nom)}</h2><span class="t-petit-fort t-second">${l.length}</span></header>
            <div class="dj-colonne__fiches">${l
              .map(
                f =>
                  `<button class="dj-fiche-tache" type="button" data-a="ficheTache" data-id="${esc(f.id)}"><span class="t-corps-fort">${esc(f.titre || 'Sans titre')}</span>${f.txt ? `<span class="t-petit t-second">${esc(f.txt.slice(0, 80))}</span>` : ''}${etiquette(f)}</button>`
              )
              .join('')}</div>
            <form class="dj-ajout-fiche" data-form="ajoutFiche" data-col="${esc(c.id)}"><label class="champ"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" name="t" placeholder=" " maxlength="120" autocomplete="off"><span class="champ__nom">Ajouter une fiche</span></span></span></label><button class="bouton-picto bouton-picto--plat" type="submit" aria-label="Ajouter dans ${esc(c.nom)}">${P('plus')}</button></form>
          </section>`;
        })
        .join('')}</div>`;
  }

  /* ---------- la bascule Ma journée / Mon tableau ---------- */
  const bascule = () =>
    `<div class="segments dj-bascule" role="radiogroup" aria-label="Vue" data-seg-nom="vueJour"><button class="segment" type="button" role="radio" aria-checked="${S.vue === 'jour'}" data-valeur="jour">Ma journée</button><button class="segment" type="button" role="radio" aria-checked="${S.vue === 'tableau'}" data-valeur="tableau">Mon tableau</button></div>`;
  const E = DJ.ECRANS.aujourdhui,
    corpsJour = E.corps,
    titreJour = E.titre;
  E.outils = () => (DJ.large() ? bascule() : '');
  E.titre = () => {
    const t = titreJour();
    if (S.vue !== 'tableau') return t;
    const n = colonnes().reduce((s, c) => s + fiches(c.id).length, 0);
    return [t[0], DJ.pluriel(n, 'fiche')];
  };
  E.corps = () => (DJ.large() ? '' : bascule()) + (S.vue === 'tableau' ? tableau() : corpsJour());
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueJour"]')) return;
    S.vue = ev.detail.valeur;
    DJ.redessiner();
  });

  /* ---------- gestes ---------- */
  DJ.A.tableauTab = d => {
    S.tab = d.id;
    DJ.redessiner();
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ajoutFiche"]');
    if (!f) return;
    ev.preventDefault();
    const t = f.t.value.trim();
    if (!t) return;
    fixer();
    const l = fiches(f.dataset.col);
    D.modifier('tache', DJ.nouvelId('tk'), c =>
      Object.assign(c, {
        k: 'carte',
        tab: S.tab,
        by: D.moi,
        col: f.dataset.col,
        titre: t.slice(0, 120),
        ord: (l.length ? Math.max(...l.map(x => x.ord || 0)) : 0) + 1,
        at: Date.now()
      })
    );
    setTimeout(
      () => document.querySelector(`[data-form="ajoutFiche"][data-col="${f.dataset.col}"] input`)?.focus(),
      30
    );
  });
  DJ.A.ficheTache = d => {
    const c = D.get('tache', d.id);
    if (!c) return;
    DJ.panneau(
      'Fiche',
      `<form class="dj-feuille" data-form="ficheTache" data-id="${esc(c.id)}">
        ${DJ.champ('titre', 'Titre', c.titre || '', { requis: true, max: 120 })}
        ${DJ.champ('txt', 'Description', c.txt || '', { long: true, lignes: 3 })}
        <div class="dj-champs-2">${DJ.choix(
          'col',
          'Colonne',
          colonnes().map(x => [x.id, x.nom]),
          c.col
        )}${DJ.champ('ech', 'Échéance', c.ech || '', { type: 'date' })}</div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
        <button class="action-panneau action-panneau--danger" type="button" data-a="supprimerFiche" data-id="${esc(c.id)}">${P('corbeille')}<span class="bouton__nom">Supprimer la fiche</span></button>
      </form>`
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ficheTache"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f);
    if (!v.titre) return;
    fixer();
    D.modifier('tache', f.dataset.id, c => {
      if (v.col && v.col !== c.col) {
        const l = fiches(v.col);
        c.col = v.col;
        c.ord = (l.length ? Math.max(...l.map(x => x.ord || 0)) : 0) + 1;
      }
      c.titre = v.titre.slice(0, 120);
      if (v.txt) c.txt = v.txt.slice(0, 2000);
      else delete c.txt;
      if (/^\d{4}-\d{2}-\d{2}$/.test(v.ech)) c.ech = v.ech;
      else delete c.ech;
    });
    DJ.fermerPanneau();
  });
  DJ.A.supprimerFiche = d => {
    const avant = DJ.copie(D.get('tache', d.id));
    D.supprimer('tache', d.id);
    DJ.fermerPanneau();
    window.Socle.message({
      etat: 'reussi',
      titre: 'Fiche supprimée',
      duree: 5000,
      action: {
        nom: 'Annuler',
        faire: h => {
          const copie = Object.assign({}, avant);
          delete copie.id;
          D.modifier('tache', d.id, c => Object.assign(c, copie));
          h.fermer();
        }
      }
    });
  };
})();
