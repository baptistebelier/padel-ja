/* Nouvelle /Dojo — dojo/reglages.js : les Réglages (maquettes Figma 19:1171 et 20:2659).
   Seulement ce qui marche vraiment : le nom affiché (ma fiche de membre), mes clubs, l'adresse de ma page de
   réservation, l'apparence (gardée sur l'appareil) et la déconnexion. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const S = (DJ.S.reglages = { choisi: 'profil' });

  /* ---------- apparence : jour, nuit ou celle de l'appareil ---------- */
  const mode = () => {
    try {
      return localStorage.getItem('dojo-mode') || 'auto';
    } catch (e) {
      return 'auto';
    }
  };
  DJ.appliquerMode = () => {
    const m = mode();
    if (m === 'auto') delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = m;
  };
  DJ.appliquerMode();
  const MODES = { auto: 'Automatique', jour: 'Jour', nuit: 'Nuit' };
  const adresseResa = () =>
    `${location.origin}/r/${encodeURIComponent(D.club || '')}/${encodeURIComponent(D.moi || '')}`;

  const SECTIONS = [
    ['profil', 'joueur', 'Profil', () => DJ.nomCourt(M.nom(D.moi))],
    ['clubs', 'maison', 'Mes clubs', () => DJ.pluriel(D.clubs.length || 1, 'club')],
    ['reservation', 'agenda', 'Réservation', () => (DJ.pageOuverte() ? 'Page ouverte' : 'Page fermée')],
    ['horaires', 'horloge', 'Disponibilités', () => DJ.pluriel(((D.offres || {}).dispos || []).length, 'plage')],
    ['apparence', 'oeil', 'Apparence', () => MODES[mode()]],
    ['compte', 'cadenas', 'Compte', () => (D.mode === 'demo' ? 'Démonstration' : 'Connecté')]
  ];
  const contenu = {
    profil: () => `<h2 class="dj-section">Profil</h2>
      <form class="dj-feuille carte" data-form="profil">
        ${DJ.champ('nom', 'Nom affiché', M.nom(D.moi), { requis: true, max: 60, aide: 'Tes élèves le voient dans /Buvette.' })}
        <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`,
    clubs: () => `<h2 class="dj-section">Mes clubs</h2>
      ${
        D.clubs.length
          ? `<div class="liste">${D.clubs
              .map(
                c =>
                  `<button class="ligne" type="button" data-a="ouvrirClub" data-id="${esc(c.id)}"${c.id === D.club ? ' aria-selected="true"' : ''}>${DJ.avatar(c.name)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">${c.id === D.club ? 'Ouvert' : 'Ouvrir ce club'}</span></span>${c.id === D.club ? P('cocher') : P('droite', 'ligne__chevron')}</button>`
              )
              .join('')}</div>`
          : `<div class="carte"><p class="t-corps">${esc((D.get('conf', 'main') || {}).name || 'Club de démonstration')}</p><p class="t-petit t-second">Connecte-toi pour retrouver tes clubs.</p></div>`
      }`,
    reservation: () => `<h2 class="dj-section">Réservation</h2>
      <div class="carte pile">
        <p class="t-corps">Tes élèves réservent un cours sur ta page, sans compte.</p>
        <div class="reglages__groupe">${DJ.inter('pagePublique', 'Page ouverte pour ce club', DJ.pageOuverte(), 'agenda')}</div>
        <p class="t-petit t-second dj-adresse">${esc(adresseResa())}</p>
        <div class="dj-pied"><button class="bouton bouton--surface" type="button" data-a="copierResa">${P('lien')}<span class="bouton__nom">Copier l’adresse</span></button><a class="bouton bouton--surface" href="${esc(adresseResa())}" target="_blank" rel="noopener">${P('oeil')}<span class="bouton__nom">Voir la page</span></a></div>
      </div>`,
    horaires: () => DJ.sectionHoraires(),
    apparence: () => `<h2 class="dj-section">Apparence</h2>
      <div class="carte pile">${DJ.segments(
        'mode',
        'Apparence',
        Object.entries(MODES),
        mode()
      )}<p class="t-petit t-second">Automatique suit le réglage de l’appareil (nuit le soir).</p></div>`,
    compte: () => `<h2 class="dj-section">Compte</h2>
      <div class="carte pile">${
        D.mode === 'demo'
          ? `<p class="t-corps">Tu regardes le club de démonstration : rien n’est enregistré.</p><a class="bouton bouton--principal" href="${esc(D.adresseConnexion())}">Se connecter</a>`
          : `<p class="t-corps">Connecté à /RAM.</p><button class="bouton bouton--surface" type="button" data-a="deconnecter">${P('annuler')}<span class="bouton__nom">Se déconnecter</span></button>`
      }</div>`
  };
  const liste = choisi =>
    `<div class="liste dj-reglages__liste">${SECTIONS.map(
      ([id, picto, nom, val]) =>
        `<a class="ligne" href="#/reglage/${id}"${id === choisi ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span></span><span class="t-petit t-second">${esc(val())}</span>${P('droite', 'ligne__chevron')}</a>`
    ).join('')}</div>`;

  const grand = () => matchMedia('(min-width: 1100px)').matches;
  DJ.ECRANS.reglages = {
    titre: () => ['Réglages', M.nom(D.moi)],
    corps: () => {
      if (!grand()) return liste('');
      const id = contenu[S.choisi] ? S.choisi : 'profil';
      return `<div class="dj-deux dj-reglages">${liste(id)}<div>${contenu[id]()}</div></div>`;
    }
  };
  DJ.ECRANS.reglage = {
    parent: 'reglages',
    menu: 'reglages',
    titre: id => [(SECTIONS.find(s => s[0] === id) || [, , 'Réglages'])[2], ''],
    corps: id => {
      if (grand()) {
        S.choisi = id;
        setTimeout(() => DJ.aller('reglages'));
        return '';
      }
      return contenu[id]
        ? contenu[id]().replace(/<h2 class="dj-section">[^<]*<\/h2>/, '')
        : DJ.etat('reglages', 'Réglage introuvable', '');
    }
  };

  /* ---------- gestes ---------- */
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="profil"]');
    if (!f) return;
    ev.preventDefault();
    const n = DJ.lire(f).nom;
    if (!n) return;
    D.modifier('member', D.moi, m => (m.n = n.slice(0, 60)));
    window.Socle.message({ etat: 'reussi', titre: 'Profil enregistré' });
  });
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="mode"]')) return;
    try {
      localStorage.setItem('dojo-mode', ev.detail.valeur);
    } catch (e) {
      /* stockage interdit : le mode vaut pour cette visite */
    }
    DJ.appliquerMode();
    DJ.redessiner();
  });
  DJ.A.copierResa = () => {
    const ok = () => window.Socle.message({ etat: 'reussi', titre: 'Adresse copiée' });
    if (navigator.clipboard)
      navigator.clipboard
        .writeText(adresseResa())
        .then(ok, () => window.Socle.message({ etat: 'erreur', titre: 'Copie impossible', detail: adresseResa() }));
  };
  DJ.A.deconnecter = async () => {
    const ok = await DJ.confirmer({
      titre: 'Se déconnecter ?',
      texte: 'Tu pourras te reconnecter à tout moment.',
      oui: 'Se déconnecter',
      non: 'Rester'
    });
    if (!ok) return;
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    location.reload();
  };
})();
