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
  const MODES = { auto: 'Auto', jour: 'Jour', nuit: 'Nuit' };
  /* l'adresse personnalisée si elle est choisie, sinon celle du club et de l'enseignant */
  const adresseResa = () => {
    const nom = (D.offres || {}).nom,
      c = DJ.clubResa();
    return nom
      ? `${location.origin}/reservation/${encodeURIComponent(nom)}`
      : `${location.origin}/r/${encodeURIComponent(c.id || '')}/${encodeURIComponent(c.key || D.moi || '')}`;
  };
  /* « Baptiste Bélier » → « baptiste-belier » : ce que le serveur gardera, montré pendant la saisie */
  const enAdresse = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  const debutAdresse = () => location.host + '/reservation/';

  /* la dernière réservation arrivée de Calendly dans ce club : la preuve que le lien fonctionne.
     (une réservation prise sur la page /RAM a une adresse « ram:… ») */
  const dernierCalendly = () =>
    M.mesGroupes()
      .filter(g => g.cal && !String(g.cal).startsWith('ram:'))
      .sort((a, b) => (b.at || 0) - (a.at || 0))[0];

  /* dans quel club arrivent les cours réservés : demandé seulement si j'enseigne dans plusieurs clubs */
  const choixClubResa = () => {
    const l = D.clubsEnseigne(),
      ici = DJ.clubResa().id;
    return l.length > 1
      ? `<div><p class="t-petit-fort" id="dj-club-resa">Club où vont les réservations</p><div class="liste" role="radiogroup" aria-labelledby="dj-club-resa">${l
          .map(
            c =>
              `<button class="ligne" type="button" role="radio" aria-checked="${c.id === ici}"${c.id === ici ? ' aria-selected="true"' : ''} data-a="clubResa" data-id="${esc(c.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span></span>${c.id === ici ? P('cocher') : ''}</button>`
          )
          .join('')}</div></div>`
      : '';
  };

  const SECTIONS = [
    ['profil', 'joueur', 'Profil', () => DJ.nomCourt(M.nom(D.moi))],
    ['clubs', 'maison', 'Mes clubs', () => DJ.pluriel(D.clubs.length || 1, 'club')],
    ['reservation', 'agenda', 'Réservation', () => (DJ.pageOuverte() ? 'Page ouverte' : 'Page fermée')],
    ['horaires', 'horloge', 'Disponibilités', () => DJ.pluriel(((D.offres || {}).dispos || []).length, 'plage')],
    ['agendas', 'agenda', 'Agendas', () => DJ.resumeAgendas()],
    ['calendly', 'lien', 'Calendly', () => (dernierCalendly() ? 'Relié' : 'À relier')],
    ['notifications', 'cloche', 'Notifications', () => ''],
    ['apparence', 'oeil', 'Apparence', () => MODES[mode()]],
    ['compte', 'cadenas', 'Compte', () => (D.mode === 'demo' ? 'Démonstration' : 'Connecté')]
  ];
  const contenu = {
    profil: () => `<h2 class="dj-section">Profil</h2>
      <form class="dj-feuille carte" data-form="profil">
        ${DJ.champ('nom', 'Nom affiché', M.nom(D.moi), { requis: true, max: 60, aide: 'Tes élèves le voient dans /Buvette.' })}
        <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>${DJ.sectionFiche()}`,
    clubs: () => `<h2 class="dj-section">Mes clubs</h2>
      ${
        D.clubs.length
          ? `<div class="liste">${DJ.lignesClubs()}</div>`
          : `<div class="carte"><p class="t-corps">${esc((D.get('conf', 'main') || {}).name || 'Club de démonstration')}</p><p class="t-petit t-second">Connecte-toi pour retrouver tes clubs.</p></div>`
      }`,
    reservation: () => `<h2 class="dj-section">Réservation</h2>
      <div class="carte pile">
        <p class="t-corps">Tes élèves réservent un cours sur ta page, sans compte.</p>
        <div class="reglages__groupe">${DJ.inter('pagePublique', 'Page ouverte', DJ.pageOuverte(), 'agenda')}</div>
        ${choixClubResa()}
        <p class="t-petit t-second dj-adresse">${esc(adresseResa())}</p>
        <div class="dj-pied"><button class="bouton bouton--surface" type="button" data-a="copierResa">${P('lien')}<span class="bouton__nom">Copier l’adresse</span></button><a class="bouton bouton--surface" href="${esc(adresseResa())}" target="_blank" rel="noopener">${P('oeil')}<span class="bouton__nom">Voir la page</span></a></div>
      </div>
      <form class="dj-feuille carte dj-reglage-suite" data-form="nomResa" autocomplete="off">
        <h3 class="dj-sous-titre">Adresse personnalisée</h3>
        ${DJ.champ('nom', 'Ton nom dans l’adresse', (D.offres || {}).nom || enAdresse(M.nom(D.moi)), { requis: true, max: 60 })}
        <p class="t-petit t-second dj-adresse" data-apercu-adresse aria-live="polite">${esc(debutAdresse() + ((D.offres || {}).nom || enAdresse(M.nom(D.moi))))}</p>
        <button class="bouton bouton--surface" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer l’adresse</span></button>
        <p class="t-petit t-second">Si tu la changes, l’ancienne continue de mener à ta page.</p>
      </form>`,
    horaires: () => DJ.sectionHoraires(),
    agendas: () => DJ.sectionAgendas(),
    calendly: () => {
      const g = dernierCalendly();
      return `<h2 class="dj-section">Calendly</h2>
      <div class="carte pile">
        <p class="t-corps">${
          g
            ? `Tes réservations Calendly arrivent ici. Dernière reçue : ${esc(g.name)}, ${esc(DJ.jourLong(g.once).toLowerCase())} à ${esc(g.h)}.`
            : 'Relie ton compte : chaque réservation Calendly crée la séance dans ton planning, avec la fiche de l’élève. Une annulation la retire.'
        }</p>
        <ol class="dj-etapes-calendly t-petit">
          <li>Ouvre Calendly, puis <strong>Intégrations</strong> et <strong>API et webhooks</strong>.</li>
          <li>Crée un <strong>jeton personnel</strong> et copie-le.</li>
          <li>Colle-le ici.</li>
        </ol>
        <a class="bouton bouton--surface" href="https://calendly.com/integrations/api_webhooks" target="_blank" rel="noopener">${P('lien')}<span class="bouton__nom">Ouvrir Calendly</span></a>
        <form class="dj-feuille" data-form="calendly" autocomplete="off">
          ${DJ.champ('jeton', 'Jeton personnel Calendly', '', { requis: true, type: 'password', aide: 'Il sert une seule fois et n’est pas gardé.' })}
          <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">${g ? 'Relier de nouveau' : 'Relier Calendly'}</span></button>
        </form>
        <p class="t-petit t-second">Les séances vont dans ton club principal. Seules les nouvelles réservations arrivent, pas celles déjà prises.</p>
      </div>`;
    },
    apparence: () => `<h2 class="dj-section">Apparence</h2>
      <div class="carte pile">${DJ.segments(
        'mode',
        'Apparence',
        Object.entries(MODES),
        mode()
      )}<p class="t-petit t-second">Automatique suit le réglage de l’appareil (nuit le soir).</p></div>${window.Ambiance.reglages()}`,
    notifications: () =>
      `<h2 class="dj-section">Notifications</h2><div class="carte pile">${window.Appareil.reglages()}</div>`,
    compte: () => `<h2 class="dj-section">Compte</h2>
      <div class="carte pile">${
        D.mode === 'demo'
          ? `<p class="t-corps">Tu regardes le club de démonstration : rien n’est enregistré.</p><a class="bouton bouton--principal" href="${esc(D.adresseConnexion())}">Se connecter</a>`
          : `<p class="t-corps">Connecté à /RAM.</p><a class="bouton bouton--surface" href="ancienne">Ouvrir l’ancienne version pour 24 h</a>${historique()}<button class="bouton bouton--surface" type="button" data-a="deconnecter">${P('annuler')}<span class="bouton__nom">Se déconnecter</span></button>`
      }</div>`
  };
  function historique() {
    const p = M.passees();
    return `<h3 class="dj-sous-titre">Mon historique</h3><p class="t-corps">${p.n ? `${DJ.pluriel(p.n, 'séance passée', 'séances passées')} depuis le ${esc(DJ.jourLong(p.depuis).toLowerCase())} ${p.depuis.slice(0, 4)}.` : 'Aucune séance passée.'}</p><button class="bouton bouton--surface" type="button" data-a="synchroHisto">${P('recharger')}<span class="bouton__nom">Synchroniser l’historique</span></button>`;
  }
  const liste = choisi =>
    `<div class="liste dj-reglages__liste">${SECTIONS.map(
      ([id, picto, nom, val]) =>
        `<a class="ligne" href="#/reglage/${id}"${id === choisi ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span></span><span class="t-petit t-second">${esc(val())}</span>${P('droite', 'ligne__chevron')}</a>`
    ).join('')}</div>`;

  const grand = () => matchMedia('(min-width: 1100px)').matches;
  DJ.ECRANS.reglages = {
    choisir: id => (S.choisi = id),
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
  /* adresse personnalisée : le serveur vérifie qu'elle est libre et garde l'ancienne */
  document.addEventListener('input', ev => {
    const f = ev.target.closest('[data-form="nomResa"]');
    if (f) f.querySelector('[data-apercu-adresse]').textContent = debutAdresse() + enAdresse(f.nom.value);
  });
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-form="nomResa"]');
    if (!f) return;
    ev.preventDefault();
    const b = f.querySelector('[type="submit"]'),
      dire = window.Socle.message;
    if (b.disabled) return;
    if (D.mode !== 'live')
      return dire({ etat: 'info', titre: 'Démonstration', detail: 'Connecte-toi pour choisir ton adresse.' });
    b.disabled = true;
    try {
      const r = await D.api('/api/coach/nom-reservation', { nom: f.nom.value });
      D.offres = Object.assign({}, D.offres, { nom: r.nom });
      DJ.redessiner();
      dire({ etat: 'reussi', titre: 'Adresse enregistrée', detail: adresseResa() });
    } catch (e) {
      dire({ etat: 'erreur', titre: e.message, detail: e.propose ? `Essaie « ${e.propose} ».` : '' });
    }
    b.disabled = false;
  });
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-form="calendly"]');
    if (!f) return;
    ev.preventDefault();
    const token = f.jeton.value.trim(),
      b = f.querySelector('[type="submit"]');
    if (!token || b.disabled) return;
    if (D.mode !== 'live')
      return window.Socle.message({
        etat: 'info',
        titre: 'Démonstration',
        detail: 'Connecte-toi pour relier ton Calendly.'
      });
    b.disabled = true;
    try {
      await D.api('/api/coach/calendly', { token });
      f.reset();
      window.Socle.message({
        etat: 'reussi',
        titre: 'Calendly relié',
        detail: 'La prochaine réservation arrivera ici.'
      });
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Calendly n’est pas relié', detail: e.message });
    }
    b.disabled = false;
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
  DJ.A.synchroHisto = (d, btn) =>
    window.Socle.occupe(btn, D.relire, { enCours: 'Synchronisation…', reussi: 'Historique à jour' })
      .then(() => {
        const p = M.passees();
        window.Socle.message({
          etat: 'reussi',
          titre: 'Historique à jour',
          detail: p.n ? `${DJ.pluriel(p.n, 'séance passée', 'séances passées')}` : 'Aucune séance passée'
        });
      })
      .catch(e => window.Socle.message({ etat: 'erreur', titre: 'Synchronisation incomplète', detail: e.message }));
  DJ.A.deconnecter = async () => {
    const ok = await DJ.confirmer({
      titre: 'Se déconnecter ?',
      texte: 'Tu pourras te reconnecter à tout moment.',
      oui: 'Se déconnecter',
      non: 'Rester'
    });
    if (!ok) return;
    await window.Appareil.memoire.vider();
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    location.reload();
  };
})();
