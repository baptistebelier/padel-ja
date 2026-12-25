/* Nouvelle /Dojo — dojo/reglages.js : les Réglages (Figma, page 71:2255 : téléphone 72:123 et suivants, ordinateur
   72:1119 et suivants). L'index et la forme des pages viennent du socle (socle/reglages.js), comme dans /Pista.
   Ici : l'index, mes clubs, ma page de réservation, Calendly, les notifications, l'apparence et le compte.
   Le profil est dans profil.js, les disponibilités dans horaires.js, les agendas dans agendas.js. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages;
  const S = (DJ.S.reglages = { choisi: 'profil' });

  DJ.appliquerMode = () => {
    let m = '';
    try {
      m = localStorage.getItem('dojo-mode');
    } catch (e) {
      /* stockage interdit : le mode de l'appareil */
    }
    if (m === 'jour' || m === 'nuit') document.documentElement.dataset.mode = m;
    else delete document.documentElement.dataset.mode;
  };
  DJ.appliquerMode();
  R.brancher({ redessiner: () => DJ.redessiner(), appliquerMode: DJ.appliquerMode });

  /* ---------- ma page de réservation ---------- */
  /* l'adresse personnalisée si elle est choisie, sinon celle du club et de l'enseignant */
  const adresseResa = (DJ.adresseResa = () => {
    const nom = (D.offres || {}).nom,
      c = DJ.clubResa();
    return nom
      ? `${location.origin}/reservation/${encodeURIComponent(nom)}`
      : `${location.origin}/r/${encodeURIComponent(c.id || '')}/${encodeURIComponent(c.key || D.moi || '')}`;
  });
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

  /* dans quel club arrivent les cours réservés : demandé seulement si j'enseigne dans plusieurs clubs */
  const choixClubResa = () => {
    const l = D.clubsEnseigne(),
      ici = DJ.clubResa().id;
    return l.length > 1
      ? R.bloc(
          'Où vont les réservations',
          `<div role="radiogroup" aria-label="Club où vont les réservations">${R.rangs(
            l.map(c =>
              R.rang({
                picto: 'lieu',
                titre: c.name,
                detail: c.id === ici ? 'Tes réservations arrivent dans ce club' : 'Aucun nouveau rendez-vous ici',
                a: 'clubResa',
                attr: ` role="radio" aria-checked="${c.id === ici}" data-id="${esc(c.id)}"`,
                fleche: '',
                plus: c.id === ici ? P('cocher') : ''
              })
            )
          )}</div>`
        )
      : '';
  };
  const reservation = () => {
    const ouverte = DJ.pageOuverte(),
      o = D.offres || {},
      nom = o.nom || enAdresse(M.nom(D.moi)),
      visibles = ['formules', 'packs', 'abos'].reduce((n, k) => n + (o[k] || []).filter(x => !x.masque).length, 0),
      conges = (o.conges || []).filter(c => c.au >= DJ.auj()).length;
    return `<div class="carte pile">
        <label class="dj-page-resa"><span class="ligne__textes"><span class="t-carte">${ouverte ? 'Ta page est ouverte' : 'Ta page est fermée'}</span><span class="t-petit t-second">${ouverte ? `Tes élèves réservent sans compte${DJ.clubResa().name ? ', à ' + esc(DJ.clubResa().name) : ''}.` : 'Personne ne peut réserver pour le moment.'}</span></span><span class="interrupteur"><input type="checkbox" role="switch" name="pagePublique" aria-label="Page ouverte"${ouverte ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>
        <p class="dj-adresse">${P('lien')}<span>${esc(adresseResa().replace(/^https?:\/\//, ''))}</span></p>
        <div class="dj-pied"><button class="bouton bouton--principal" type="button" data-a="copierResa">${P('lien')}<span class="bouton__nom">Copier l’adresse</span></button><a class="bouton bouton--surface" href="${esc(adresseResa())}" target="_blank" rel="noopener">${P('oeil')}<span class="bouton__nom">Voir la page</span></a></div>
      </div>
      ${choixClubResa()}
      ${R.bloc(
        'Où l’on réserve',
        `<div class="carte pile"><p class="t-petit t-second">Les mêmes formules et les mêmes horaires aux deux endroits : sur ta page, sans compte, et dans /Buvette pour les membres. Choisis ce que les membres voient dans /Buvette.</p>${[
          ['seances', 'Cours à la séance', (o.formules || []).filter(x => !x.masque).length],
          ['packs', 'Packs', (o.packs || []).filter(x => !x.masque).length],
          ['abos', 'Abonnements', (o.abos || []).filter(x => !x.masque).length]
        ]
          .map(
            ([k, titre, n]) =>
              `<label class="dj-page-resa"><span class="ligne__textes"><span class="t-corps-fort">${titre}</span><span class="t-petit t-second">${n ? DJ.pluriel(n, 'offre', 'offres') : 'Aucune pour l’instant'}</span></span><span class="interrupteur"><input type="checkbox" role="switch" name="membres" data-quoi="${k}" aria-label="${titre} dans /Buvette"${(o.membres || {})[k] === false ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`
          )
          .join('')}</div>`
      )}
      ${R.bloc(
        'Adresse personnalisée',
        `<form class="dj-feuille carte" data-form="nomResa" autocomplete="off">
          ${DJ.champ('nom', 'Après « /reservation/ »', nom, { requis: true, max: 60 })}
          <p class="t-petit t-second dj-apercu" data-apercu-adresse aria-live="polite">${esc(debutAdresse() + nom)}</p>
          <button class="bouton bouton--surface" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer l’adresse</span></button>
          <p class="t-petit t-second">L’ancienne adresse continue de marcher.</p>
        </form>`
      )}
      ${R.bloc(
        'Ce que tes élèves peuvent réserver',
        R.rangs([
          R.rang({
            picto: 'horloge',
            titre: 'Créneaux',
            detail: `${DJ.duree(DJ.minutesSemaine())} par semaine${conges ? ', ' + DJ.pluriel(conges, 'vacance prévue', 'vacances prévues') : ''}`,
            href: '#/reglage/horaires'
          }),
          R.rang({
            picto: 'argent',
            titre: 'Formules et tarifs',
            detail: visibles ? DJ.pluriel(visibles, 'offre visible', 'offres visibles') : 'Aucune offre visible',
            a: 'voirFormules'
          }),
          R.rang({
            picto: 'agenda',
            titre: 'Rendez-vous personnels',
            detail: DJ.nIcals()
              ? DJ.pluriel(DJ.nIcals(), 'agenda bloque', 'agendas bloquent') + ' tes créneaux'
              : 'Aucun agenda relié',
            href: '#/reglage/occupe'
          })
        ])
      )}`;
  };

  /* ---------- mes clubs ---------- */
  const clubs = () => {
    if (!D.clubs.length)
      return `<div class="carte"><p class="t-corps">${esc((D.get('conf', 'main') || {}).name || 'Club de démonstration')}</p><p class="t-petit t-second">Connecte-toi pour retrouver tes clubs.</p></div>`;
    const plusieurs = D.plusieurs();
    return `${
      plusieurs
        ? `<p class="t-corps t-second">Choisis ce que /Dojo affiche. Tu peux tout réunir ou ne voir qu’un club.</p>${R.rangs(
            [
              R.rang({
                picto: 'groupe',
                titre: 'Tous les clubs',
                detail: 'Planning, élèves, messages et argent réunis',
                a: 'tousLesClubs',
                attr: ` aria-pressed="${!!D.tous}"`,
                fleche: '',
                plus: D.tous ? P('cocher') : ''
              })
            ]
          )}`
        : ''
    }${R.bloc(
      plusieurs ? 'Un seul club' : 'Mon club',
      R.rangs(
        D.clubs.map(c => {
          const ici = c.id === D.club && !D.tous;
          return R.rang({
            avant: R.visage(c.name),
            titre: c.name,
            detail: [c.main ? 'Club principal' : '', ici ? 'Affiché' : ''].filter(Boolean).join(' · '),
            a: 'ouvrirClub',
            attr: ` data-id="${esc(c.id)}" aria-pressed="${ici}"`,
            fleche: '',
            plus:
              ((D.offres || {}).page === c.id ? R.etiquette('reussi', 'Page ouverte') : '') + (ici ? P('cocher') : '')
          });
        })
      )
    )}<p class="t-petit t-second">Un club manque ? Demande-lui de t’ajouter comme enseignant dans /Buvette.</p>`;
  };

  /* ---------- Calendly ---------- */
  /* la dernière réservation arrivée de Calendly dans ce club : la preuve que le lien fonctionne.
     (une réservation prise sur la page /RAM a une adresse « ram:… ») */
  const dernierCalendly = (DJ.dernierCalendly = () =>
    M.mesGroupes()
      .filter(g => g.cal && !String(g.cal).startsWith('ram:'))
      .sort((a, b) => (b.at || 0) - (a.at || 0))[0]);
  const calendly = () => {
    const g = dernierCalendly();
    return `<div class="carte pile">${
      g
        ? `<p class="t-corps">Tes réservations Calendly arrivent ici. Dernière reçue : ${esc(g.name)}, ${esc(DJ.jourLong(g.once).toLowerCase())} à ${esc(g.h)}.</p>`
        : ''
    }
      <ol class="dj-pas">
        <li><strong>Ouvre Calendly</strong><span class="t-petit t-second">Intégrations, puis API et webhooks.</span><a class="bouton bouton--surface" href="https://calendly.com/integrations/api_webhooks" target="_blank" rel="noopener">${P('lien')}<span class="bouton__nom">Ouvrir Calendly</span></a></li>
        <li><strong>Crée un jeton personnel et copie-le</strong></li>
        <li><strong>Colle-le ici</strong>
          <form class="dj-feuille" data-form="calendly" autocomplete="off">
            ${DJ.champ('jeton', 'Jeton personnel Calendly', '', { requis: true, type: 'password', aide: 'Il sert une seule fois et n’est pas gardé.' })}
            <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">${g ? 'Relier de nouveau' : 'Relier Calendly'}</span></button>
          </form></li>
      </ol></div>
      <div class="bandeau dj-bandeau-info">${P('info')}<span class="bandeau__textes"><span class="bandeau__detail">Les séances vont dans ton club principal. Les réservations déjà prises n’arrivent pas.</span></span></div>`;
  };

  /* ---------- compte ---------- */
  const compte = () => {
    const p = M.passees();
    return R.compte({
      nom: M.nom(D.moi),
      photo: DJ.maPhoto(),
      connecte: D.mode !== 'demo',
      detail: D.mode === 'demo' ? 'Rien n’est enregistré' : 'Compte /RAM',
      connexion: D.adresseConnexion(),
      ancienne: 'ancienne',
      sortir: 'deconnecter',
      plus: R.bloc(
        'Mon historique',
        `<div class="carte pile"><p class="t-corps">${p.n ? `${DJ.pluriel(p.n, 'séance passée', 'séances passées')} depuis le ${esc(DJ.jourLong(p.depuis).toLowerCase())} ${p.depuis.slice(0, 4)}.` : 'Aucune séance passée.'}</p>${
          D.mode === 'demo'
            ? ''
            : `<button class="bouton bouton--surface" type="button" data-a="synchroHisto">${P('recharger')}<span class="bouton__nom">Synchroniser l’historique</span></button>`
        }</div>`
      )
    });
  };

  /* ---------- l'index et les pages ---------- */
  const PAGES = {
    profil: ['Profil et fiche', () => DJ.pageProfil()],
    clubs: ['Mes clubs', clubs],
    reservation: ['Réservation', reservation],
    horaires: ['Disponibilités', () => DJ.pageHoraires()],
    agendas: ['Agendas et Calendly', () => DJ.pageAgendas()],
    google: ['Google Agenda', () => DJ.pageGoogle(), 'agendas'],
    abonnement: ['Outlook, iCloud et autres', () => DJ.pageAbonnement(), 'agendas'],
    occupe: ['Mes rendez-vous personnels', () => DJ.pageOccupe(), 'agendas'],
    calendly: ['Calendly', calendly, 'agendas'],
    notifications: ['Notifications', () => window.Appareil.reglages()],
    apparence: ['Apparence', R.apparence],
    compte: ['Compte', compte]
  };
  const index = choisi => {
    const publiee = DJ.fichePubliee(),
      min = DJ.minutesSemaine();
    return {
      nom: M.nom(D.moi),
      photo: DJ.maPhoto(),
      sous: [DJ.clubResa().name || (D.get('conf', 'main') || {}).name, publiee ? 'Fiche publiée' : '']
        .filter(Boolean)
        .join(' · '),
      groupes: [
        [
          'Moi',
          [
            ['profil', 'joueur', 'Profil et fiche', publiee ? { reussi: 'Publiée' } : 'Non publiée'],
            ['clubs', 'maison', 'Mes clubs', DJ.pluriel(D.clubs.length || 1, 'club')]
          ]
        ],
        [
          'Mes cours',
          [
            ['reservation', 'agenda', 'Réservation', DJ.pageOuverte() ? { reussi: 'Ouverte' } : 'Fermée'],
            ['horaires', 'horloge', 'Disponibilités', min ? DJ.duree(min) : 'À remplir'],
            ['agendas', 'lien', 'Agendas et Calendly', DJ.resumeAgendas()]
          ]
        ],
        [
          'Cette appli',
          [
            ['notifications', 'cloche', 'Notifications', window.Appareil.resume()],
            ['apparence', 'oeil', 'Apparence', R.nomMode()],
            ['compte', 'cadenas', 'Compte', '']
          ]
        ]
      ],
      choisi
    };
  };
  const mere = id => (PAGES[id] || [])[2];

  DJ.ECRANS.reglages = {
    choisir: id => (S.choisi = id),
    titre: () => ['Réglages', ''],
    outils: () => (R.cote.matches && (!PAGES[S.choisi] || S.choisi === 'profil') ? DJ.boutonAffichage('profil') : ''),
    corps: () => {
      if (!R.cote.matches) return `<div class="reglages">${R.index(index())}</div>`;
      const id = PAGES[S.choisi] ? S.choisi : 'profil',
        dessus = mere(id);
      return R.deux(
        index(),
        dessus || id,
        PAGES[id][0],
        (dessus
          ? `<a class="bouton bouton--discret reglages__retour" href="#/reglage/${dessus}">${P('gauche')}<span class="bouton__nom">${PAGES[dessus][0]}</span></a>`
          : '') + PAGES[id][1]()
      );
    }
  };
  DJ.ECRANS.reglage = {
    parent: 'reglages',
    menu: 'reglages',
    retour: id => (mere(id) ? ['reglage', mere(id)] : ['reglages']),
    titre: id => [(PAGES[id] || ['Réglages'])[0], mere(id) ? PAGES[mere(id)][0] : 'Réglages'],
    outilsTel: true,
    outils: id => (id === 'profil' ? DJ.boutonAffichage('profil') : ''),
    corps: id => (PAGES[id] ? R.seul(PAGES[id][1]()) : DJ.etat('reglages', 'Réglage introuvable', ''))
  };

  /* ---------- gestes ---------- */
  DJ.A.voirFormules = () => {
    DJ.S.argent.onglet = 'formules';
    DJ.aller('argent');
  };
  /* adresse personnalisée : le serveur vérifie qu'elle est libre et garde l'ancienne */
  document.addEventListener('input', ev => {
    const f = ev.target.closest('[data-form="nomResa"]');
    if (f) f.querySelector('[data-apercu-adresse]').textContent = debutAdresse() + enAdresse(f.nom.value);
  });
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-form="nomResa"]');
    if (!f) return;
    ev.preventDefault();
    const b = window.Socle.envoi(f),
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
      b = window.Socle.envoi(f);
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
