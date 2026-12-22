/* Nouvelle /Pista — pista/admin.js : l'administration (22/12/2026), écrite de zéro. Comptes et accès, clubs en double,
   sauvegardes. L'entrée du menu n'apparaît qu'aux administrateurs, et chaque adresse /api/admin/… est de toute façon
   refusée aux autres par le serveur. */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc;
  const S = { vue: 'comptes', q: '', offre: '', d: {}, erreur: '' };
  const VUES = [
    ['comptes', 'Comptes'],
    ['clubs', 'Clubs'],
    ['sauvegardes', 'Sauvegardes']
  ];
  const ADRESSES = { comptes: '/api/admin/users', clubs: '/api/admin/clubs', sauvegardes: '/api/admin/backups' };
  const jour = ms => (ms ? PI.jourCourt(PI.iso(new Date(ms))) + ' ' + new Date(ms).getFullYear() : '');
  const lire = async v => {
    S.erreur = '';
    try {
      S.d[v] = await PI.appel(ADRESSES[v]);
    } catch (e) {
      S.erreur = e.message;
      S.d[v] = {};
    }
    PI.redessiner();
  };
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-seg-nom="vueAdmin"]')) return;
    S.vue = ev.detail.valeur;
    PI.redessiner();
  });
  PI.ECRANS.admin = {
    menu: 'admin',
    titre: () => ['Administration', ''],
    corps: () => {
      if (!D.moi || !D.moi.admin)
        return PI.etat(
          'cadenas',
          'Réservé aux administrateurs',
          D.mode === 'live' ? '' : 'Connecte-toi avec ton compte.'
        );
      if (!S.d[S.vue]) {
        S.d[S.vue] = { attente: true };
        lire(S.vue);
      }
      const d = S.d[S.vue];
      return (
        PI.segments('vueAdmin', VUES, S.vue, 'Vue') +
        (d.attente
          ? '<div class="pi-chargement"><div class="squelette"></div><div class="squelette"></div></div>'
          : S.erreur
            ? PI.etat('attention', 'Rien n’a pu être lu', S.erreur, '', 'erreur')
            : { comptes, clubs, sauvegardes }[S.vue](d))
      );
    }
  };

  /* ---------- comptes ---------- */
  const offre = u =>
    u.admin
      ? 'Administrateur'
      : u.free
        ? 'Accès offert'
        : { trial: 'Gratuit', paid: 'Pro', pass: 'Pass tournoi', expired: 'Terminé' }[(u.access || {}).state] ||
          'Sans offre';
  const listeComptes = d => {
    const q = PI.plat(S.q),
      l = d.users.filter(
        u => (!S.offre || offre(u) === S.offre) && (!q || PI.plat([u.name, u.email, u.club].join(' ')).includes(q))
      );
    return l.length
      ? `<div class="liste">${l
          .slice(0, 100)
          .map(
            u =>
              `<button class="ligne" type="button" data-a="ficheCompte" data-id="${esc(u.id)}">${PI.avatar(u.name || u.email)}<span class="ligne__textes"><span class="ligne__titre">${esc(u.name || u.email)}</span><span class="ligne__detail">${esc([u.email, u.club].filter(Boolean).join(' · '))}</span></span><span class="etiquette etiquette--neutre">${esc(offre(u))}</span></button>`
          )
          .join(
            ''
          )}</div>${l.length > 100 ? `<p class="pi-fin">100 comptes montrés sur ${l.length} : précise la recherche.</p>` : ''}`
      : PI.etat('recherche', 'Aucun compte ici', '');
  };
  function comptes(d) {
    const n = {};
    d.users.forEach(u => (n[offre(u)] = (n[offre(u)] || 0) + 1));
    return `<div class="chiffres pi-chiffres pi-chiffres--4">${[
      ['Comptes', d.users.length],
      ['Tournois', d.tournaments],
      ['Pro', n.Pro || 0],
      ['Démonstrations', d.guests]
    ]
      .map(
        ([a, b]) =>
          `<div class="carte-chiffre"><span class="carte-chiffre__nom">${a}</span><span class="carte-chiffre__valeur">${b}</span></div>`
      )
      .join(
        ''
      )}</div><h2 class="pi-section">Comptes</h2><label class="recherche pi-recherche"><span class="lecteur">Rechercher un compte</span>${P('recherche')}<input type="search" placeholder="Nom, e-mail ou club" value="${esc(S.q)}" data-recherche-comptes autocomplete="off"></label><div class="filtres pi-filtres" role="radiogroup" aria-label="Offre">${[
      ['', 'Toutes'],
      ...Object.keys(n).map(k => [k, `${k} · ${n[k]}`])
    ]
      .map(
        ([v, t]) =>
          `<button class="filtre" type="button" role="radio" aria-checked="${S.offre === v}" data-a="filtreOffre" data-v="${esc(v)}">${esc(t)}</button>`
      )
      .join('')}</div><div data-comptes>${listeComptes(d)}</div>`;
  }
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-recherche-comptes]')) return;
    S.q = ev.target.value;
    document.querySelector('[data-comptes]').innerHTML = listeComptes(S.d.comptes);
  });
  PI.A.filtreOffre = d => {
    S.offre = d.v;
    PI.redessiner();
  };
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
