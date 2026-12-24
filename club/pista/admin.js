/* Nouvelle /Pista — pista/admin.js : l'administration (22/12/2026), écrite de zéro. Comptes et accès, clubs en double,
   sauvegardes. L'entrée du menu n'apparaît qu'aux administrateurs, et chaque adresse /api/admin/… est de toute façon
   refusée aux autres par le serveur. */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc;
  const B = PI.B,
    Tris = window.Tris;
  // porte : la rubrique ouverte depuis le sommaire (affichage B)
  const S = { vue: 'comptes', porte: '', q: '', d: {}, erreurs: {} };
  const VUES = [
    ['comptes', 'Comptes'],
    ['clubs', 'Clubs'],
    ['sauvegardes', 'Sauvegardes']
  ];
  const ADRESSES = { comptes: '/api/admin/users', clubs: '/api/admin/clubs', sauvegardes: '/api/admin/backups' };
  const jour = ms => {
    const d = new Date(ms);
    return ms ? `${d.getDate()} ${B.COURTS[d.getMonth()]} ${d.getFullYear()}` : '';
  };
  const lire = async v => {
    delete S.erreurs[v];
    try {
      S.d[v] = await PI.appel(ADRESSES[v]);
    } catch (e) {
      S.erreurs[v] = e.message;
      S.d[v] = {};
    }
    PI.redessiner();
  };
  const demander = v => {
    if (S.d[v]) return;
    S.d[v] = { attente: true };
    lire(v);
  };
  const lu = v => S.d[v] && !S.d[v].attente && !S.erreurs[v];
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueAdmin"]')) return;
    S.vue = ev.detail.valeur;
    PI.redessiner();
  });
  const sommaire = () => PI.affichage('admin') === 'b' && !S.porte;
  PI.ECRANS.admin = {
    menu: 'admin',
    titre: () => [
      'Administration',
      lu('comptes') && D.moi && D.moi.admin
        ? `${PI.pluriel(S.d.comptes.users.length, 'compte')}, ${PI.pluriel(S.d.comptes.tournaments, 'tournoi')}`
        : ''
    ],
    outils: () => (D.moi && D.moi.admin ? PI.boutonAffichage('admin') : ''),
    corps: () => {
      if (!D.moi || !D.moi.admin)
        return PI.etat(
          'cadenas',
          'Réservé aux administrateurs',
          D.mode === 'live' ? '' : 'Connecte-toi avec ton compte.'
        );
      if (sommaire()) return accueil();
      const b = PI.affichage('admin') === 'b',
        vue = b ? S.porte : S.vue;
      demander(vue);
      const d = S.d[vue];
      return (
        (b
          ? `<button class="bouton bouton--surface pi-vues" type="button" data-a="porteAdmin" data-v="">${P('gauche')}<span class="bouton__nom">Sommaire</span></button>`
          : PI.segments('vueAdmin', VUES, S.vue, 'Vue')) +
        (d.attente
          ? window.Socle.squelette('liste')
          : S.erreurs[vue]
            ? PI.etat('attention', 'Rien n’a pu être lu', S.erreurs[vue], '', 'erreur')
            : { comptes, clubs, sauvegardes }[vue](d))
      );
    }
  };
  PI.A.porteAdmin = d => {
    S.porte = d.v;
    scrollTo(0, 0);
    PI.redessiner();
  };

  /* ---------- le sommaire : trois portes qui disent si tout va bien ---------- */
  function accueil() {
    VUES.forEach(([v]) => demander(v));
    const { comptes: c, clubs: k, sauvegardes: b } = S.d,
      attend = v => (S.erreurs[v] ? 'Rien n’a pu être lu' : 'Lecture…');
    let doubles = 0,
      derniere = 0;
    if (lu('clubs')) {
      const noms = k.clubs.map(x => PI.plat(x.name).trim());
      doubles = noms.length - new Set(noms).size;
    }
    if (lu('sauvegardes')) derniere = Math.max(0, ...b.backups.map(x => +new Date(x.at) || 0));
    const vieille = lu('sauvegardes') && Date.now() - derniere > 8 * 864e5,
      parOffre = lu('comptes') ? grouper(c.users) : [];
    const porte = (v, picto, nom, detail, n, alerte) =>
      `<button class="ligne" type="button" data-a="porteAdmin" data-v="${v}">${B.picto(picto, alerte)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail"${alerte ? ' data-alerte' : ''}>${esc(detail)}</span></span><span class="tri-fin"><b>${n}</b></span>${P('droite', 'ligne__chevron')}</button>`;
    const fins = lu('comptes') ? c.users.filter(finit) : [];
    return B.page(
      `<div class="pi-aff__col"><div class="liste repertoire__bloc">${
        porte(
          'comptes',
          'joueur',
          'Comptes',
          lu('comptes') ? parOffre.map(([o, l]) => `${l.length} ${o.toLowerCase()}`).join(', ') : attend('comptes'),
          lu('comptes') ? c.users.length : '–'
        ) +
        porte(
          'clubs',
          'club',
          'Clubs',
          !lu('clubs')
            ? attend('clubs')
            : doubles
              ? `${PI.pluriel(doubles, 'club')} en double à réunir`
              : 'Aucun club en double',
          lu('clubs') ? k.clubs.length : '–',
          doubles > 0
        ) +
        porte(
          'sauvegardes',
          'telecharger',
          'Sauvegardes',
          !lu('sauvegardes')
            ? attend('sauvegardes')
            : derniere
              ? `La dernière : ${jour(derniere)}, ${PI.heure(derniere)}`
              : 'Aucune copie gardée',
          lu('sauvegardes') ? b.backups.length : '–',
          vieille
        )
      }</div></div><div class="pi-aff__col">${
        lu('comptes')
          ? (fins.length ? B.bloc('Offre qui se termine', '', fins.map(u => ligneCompte(u)).join(''), true) : '') +
            B.bloc(
              'Derniers inscrits',
              '',
              c.users
                .slice()
                .sort((x, y) => new Date(y.created_at || 0) - new Date(x.created_at || 0))
                .slice(0, 5)
                .map(u => ligneCompte(u, u.created_at ? 'Inscrit le ' + jour(u.created_at) : ''))
                .join('')
            )
          : ''
      }</div>`,
      'pi-aff--2'
    );
  }

  /* ---------- comptes ---------- */
  const offre = u =>
    u.admin
      ? 'Administrateur'
      : u.free
        ? 'Accès offert'
        : { trial: 'Gratuit', paid: 'Pro', pass: 'Pass tournoi', expired: 'Terminé' }[(u.access || {}).state] ||
          'Sans offre';
  /* offre terminée, ou payée jusqu'à moins de trente jours */
  const finit = u => {
    const fin = u.billing && +new Date(u.billing.until);
    return !u.admin && !u.free && (offre(u) === 'Terminé' || (fin > Date.now() && fin - Date.now() < 30 * 864e5));
  };
  const ORDRE = ['Terminé', 'Pro', 'Pass tournoi', 'Gratuit', 'Accès offert', 'Sans offre', 'Administrateur'];
  const TEINTES = {
    Terminé: 'warning',
    Pro: 'success',
    'Pass tournoi': 'info',
    Gratuit: 'primary',
    'Accès offert': 'structure',
    'Sans offre': 'structure-raised',
    Administrateur: 'text-secondary'
  };
  const grouper = l => ORDRE.map(o => [o, l.filter(u => offre(u) === o)]).filter(x => x[1].length);
  const parActivite = (x, y) =>
    (y.tournaments || 0) - (x.tournaments || 0) || PI.plat(x.name || x.email).localeCompare(PI.plat(y.name || y.email));
  const ouvreCompte = u => `type="button" data-a="ficheCompte" data-id="${esc(u.id)}"`;
  const nbTournois = u =>
    `<span class="tri-fin"${u.tournaments ? '' : ' data-vide'}><b>${u.tournaments || 0}</b>${u.tournaments > 1 ? 'tournois' : 'tournoi'}</span>`;
  const ligneCompte = (u, plus) => {
    const fin = u.billing && u.billing.until,
      alerte = finit(u)
        ? fin
          ? (new Date(fin) < Date.now() ? 'Terminé le ' : 'Payé jusqu’au ') + jour(fin)
          : 'Offre terminée'
        : '';
    return `<button class="ligne" ${ouvreCompte(u)}>${PI.avatar(u.name || u.email)}<span class="ligne__textes"><span class="ligne__titre">${esc(u.name || u.email)}</span><span class="ligne__detail">${esc([u.name ? u.email : '', u.club].filter(Boolean).join(' · '))}</span>${alerte ? `<span class="ligne__detail" data-alerte>${esc(alerte)}</span>` : plus ? `<span class="ligne__detail">${esc(plus)}</span>` : ''}</span>${nbTournois(u)}</button>`;
  };
  const listeComptes = d => {
    const q = PI.plat(S.q),
      l = d.users
        .filter(u => !q || PI.plat([u.name, u.email, u.club, offre(u)].join(' ')).includes(q))
        .sort(parActivite),
      vus = l.slice(0, 100),
      max = Math.max(1, ...l.map(u => u.tournaments || 0));
    if (!l.length) return PI.etat('recherche', 'Aucun compte ici', '');
    const html =
      PI.affichage('admin') === 'c'
        ? B.bloc(
            'Les plus actifs',
            'Tournois créés',
            vus
              .map(
                u =>
                  `<button class="ligne" ${ouvreCompte(u)}>${PI.avatar(u.name || u.email)}<span class="ligne__textes"><span class="ligne__titre">${esc(u.name || u.email)}</span>${Tris.barre((100 * (u.tournaments || 0)) / max)}<span class="ligne__detail"${finit(u) ? ' data-alerte' : ''}>${esc(offre(u) === 'Terminé' ? 'Offre terminée' : offre(u))}</span></span><span class="tri-fin"${u.tournaments ? '' : ' data-vide'}><b>${u.tournaments || 0}</b></span></button>`
              )
              .join('')
          )
        : grouper(vus)
            .map(([o, x]) =>
              B.bloc(
                o === 'Terminé' ? 'À relancer' : o,
                PI.pluriel(x.length, 'compte'),
                x.map(u => ligneCompte(u)).join(''),
                o === 'Terminé'
              )
            )
            .join('');
    return `${html}${l.length > 100 ? `<p class="pi-fin">100 comptes montrés sur ${l.length} : précise la recherche.</p>` : ''}`;
  };
  function comptes(d) {
    const g = grouper(d.users);
    return B.page(
      `${
        PI.affichage('admin') === 'c'
          ? ''
          : `<section class="pi-offres" aria-label="Comptes par offre"><div class="pi-offres__barre" aria-hidden="true">${g.map(([o, l]) => `<i style="flex:${l.length};--teinte:var(--c-${TEINTES[o]})"></i>`).join('')}</div><div class="pi-offres__noms">${g.map(([o, l]) => `<span style="--teinte:var(--c-${TEINTES[o]})"><i></i>${l.length} ${esc(o.toLowerCase())}</span>`).join('')}</div></section>`
      }<label class="recherche"><span class="lecteur">Rechercher un compte</span>${P('recherche')}<input type="search" placeholder="Nom, e-mail, club ou offre" value="${esc(S.q)}" data-recherche-comptes autocomplete="off"></label><div data-comptes>${listeComptes(d)}</div>${d.guests ? `<p class="pi-fin">${PI.pluriel(d.guests, 'démonstration')} sans compte.</p>` : ''}`
    );
  }
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-comptes]')) return;
    S.q = ev.target.value;
    document.querySelector('[data-comptes]').innerHTML = listeComptes(S.d.comptes);
  });
  const compte = id => S.d.comptes.users.find(u => u.id === id);
  PI.A.ficheCompte = d => {
    const u = compte(d.id),
      a = u.access || {},
      fin = u.billing && u.billing.until,
      b = (x, n, plus = '', genre = 'surface') =>
        `<button class="bouton bouton--${genre} bouton--plein" type="button" data-a="${x}" data-id="${esc(u.id)}"${plus}>${n}</button>`;
    PI.panneau(
      u.name || u.email,
      `<p class="t-corps pi-long">${esc(u.email)}</p><p class="t-petit t-second">${esc(['Inscrit le ' + jour(u.created_at), PI.pluriel(u.tournaments, 'tournoi'), offre(u), fin ? 'payé jusqu’au ' + jour(fin) : ''].filter(Boolean).join(' · '))}</p>${
        u.free
          ? ''
          : PI.form(PI.champ('until', 'Accès payé jusqu’au', fin ? PI.iso(new Date(fin)) : '', { type: 'date' }))
      }`,
      u.free
        ? ''
        : PI.pied('garderAcces', 'Enregistrer la date', ` data-id="${esc(u.id)}"`) +
            b('prolongerAcces', 'Ajouter 1 mois', ' data-m="1"') +
            b('prolongerAcces', 'Ajouter 1 an', ' data-m="12"') +
            (a.state === 'trial'
              ? b('essaiCompte', 'Retirer l’essai', ' data-v="sans"')
              : b('essaiCompte', 'Accorder un essai', ' data-v="essai"')) +
            (u.admin ? '' : b('supprimerCompte', 'Supprimer ce compte…', '', 'discret')),
      offre(u)
    );
  };
  const acces = (id, corps, titre) =>
    PI.appel('/api/admin/users/' + encodeURIComponent(id) + '/access', 'POST', corps).then(async () => {
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre, detail: compte(id).name || compte(id).email });
      await lire('comptes');
    }, PI.rate);
  PI.A.garderAcces = d => {
    const { until } = PI.lire();
    return acces(d.id, { until }, until ? 'Accès payé jusqu’au ' + PI.jourCourt(until) : 'Accès payé retiré');
  };
  PI.A.prolongerAcces = d => {
    const u = compte(d.id),
      x = new Date(Math.max(Date.now(), (u.billing && u.billing.until) || 0));
    x.setMonth(x.getMonth() + +d.m);
    return acces(d.id, { until: PI.iso(x) }, 'Accès prolongé');
  };
  PI.A.essaiCompte = d => acces(d.id, { [d.v]: true }, d.v === 'sans' ? 'Essai retiré' : 'Essai accordé');
  /* suppression définitive : l'administrateur retape l'e-mail, le serveur le vérifie */
  PI.A.supprimerCompte = d => {
    const u = compte(d.id);
    PI.panneau(
      'Supprimer ce compte ?',
      `<p class="t-corps">Le compte, ses tournois et ses réglages disparaissent pour toujours. Ses fiches restent dans les clubs, sans compte.</p>${PI.form(PI.champ('email', 'Retape son e-mail', '', { type: 'email', max: 120, aide: u.email }))}`,
      `<button class="bouton bouton--danger bouton--plein" type="button" data-a="supprimerCompteOui" data-id="${esc(u.id)}">Supprimer définitivement</button>`,
      u.name || ''
    );
  };
  PI.A.supprimerCompteOui = d => {
    const { email } = PI.lire(),
      u = compte(d.id);
    if (email.toLowerCase() !== u.email.toLowerCase()) return PI.erreur('email', 'Ce n’est pas la même adresse.');
    PI.appel('/api/admin/users/' + encodeURIComponent(d.id), 'DELETE', { email }).then(() => {
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Compte supprimé' });
      lire('comptes');
    }, PI.rate);
  };

  /* ---------- clubs ---------- */
  function clubs(d) {
    return `<p class="t-corps t-second">${esc(PI.pluriel(d.clubs.length, 'club'))}. Un club écrit deux fois se fusionne : ses comptes, tournois et espaces passent dans celui que tu gardes.</p><button class="bouton bouton--surface" type="button" data-a="fusionnerClubs"${d.clubs.length < 2 ? ' disabled' : ''}>${P('echange')}<span class="bouton__nom">Fusionner deux clubs</span></button><h2 class="pi-section">Référentiel</h2><div class="liste">${d.clubs.map(c => `<div class="ligne">${PI.avatar(c.name)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">${esc([c.city, PI.pluriel(c.users, 'compte'), PI.pluriel(c.tournaments, 'tournoi'), c.spaces.length ? 'dans /Buvette' : ''].filter(Boolean).join(' · '))}</span></span></div>`).join('')}</div>`;
  }
  PI.A.fusionnerClubs = () => {
    const l = S.d.clubs.clubs.map(c => [c.id, [c.name, c.city].filter(Boolean).join(' · ')]);
    PI.panneau(
      'Fusionner deux clubs',
      PI.form(PI.choix('from', 'Club à faire disparaître', l, l[0][0]) + PI.choix('to', 'Club à garder', l, l[1][0])),
      PI.pied('fusionnerClubsOui', 'Fusionner')
    );
  };
  PI.A.fusionnerClubsOui = async (x, bouton) => {
    const o = PI.lire(),
      nom = id => S.d.clubs.clubs.find(c => c.id === id).name;
    if (o.from === o.to) return window.Socle.message({ etat: 'attention', titre: 'Choisis deux clubs différents' });
    if (
      !(await PI.confirmer({
        titre: 'Fusionner ces clubs ?',
        texte: `« ${nom(o.from)} » disparaît au profit de « ${nom(o.to)} ». Une sauvegarde complète est faite juste avant.`,
        oui: 'Fusionner',
        danger: true
      }))
    )
      return;
    // la sauvegarde d'abord : si elle échoue, rien n'est fusionné
    window.Socle.occupe(bouton, async () => {
      await PI.appel('/api/admin/backups', 'POST', {});
      await PI.appel('/api/admin/clubs/merge', 'POST', o);
    }).then(() => {
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Clubs fusionnés', detail: nom(o.to) });
      lire('clubs');
    }, PI.rate);
  };

  /* ---------- sauvegardes ---------- */
  function sauvegardes(d) {
    return `<p class="t-corps t-second">Une copie complète part chaque semaine ; les ${d.keep} dernières sont gardées, à l’abri des regards.</p><button class="bouton bouton--principal" type="button" data-a="sauvegarder">${P('telecharger')}<span class="bouton__nom">Sauvegarder maintenant</span></button><h2 class="pi-section">Copies gardées</h2>${d.backups.length ? `<div class="liste">${d.backups.map(b => `<a class="ligne" href="/api/admin/backups/${encodeURIComponent(b.name)}" download><span class="ligne__textes"><span class="ligne__titre">${esc(jour(b.at))} · ${esc(PI.heure(b.at))}</span><span class="ligne__detail">${b.size ? (b.size / 1048576).toFixed(1).replace('.', ',') + ' Mo' : ''}</span></span>${P('telecharger')}</a>`).join('')}</div>` : PI.etat('document', 'Aucune copie', '')}`;
  }
  PI.A.sauvegarder = (d, bouton) =>
    window.Socle.occupe(bouton, () => PI.appel('/api/admin/backups', 'POST', {})).then(() => {
      window.Socle.message({ etat: 'reussi', titre: 'Sauvegarde faite' });
      lire('sauvegardes');
    }, PI.rate);
})();
