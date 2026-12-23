/* Nouvelle /Pista — pista/organiser.js : le calendrier des tournois, l'agenda Google et les juges-arbitres adjoints
   (22/12/2026). Données : /api/tournaments, /api/pista/google-agenda (GET, POST { cal }, DELETE),
   /api/t/:id/adjoints (GET, POST { email, remove }). */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc;
  /* une requête simple : rend la réponse, ou l'erreur en clair */
  PI.appel = async (url, methode = 'GET', corps) => {
    // en simulation, rien de ce qui touche au tournoi ouvert ne part au serveur
    if (D.simu && methode !== 'GET' && url.includes(encodeURIComponent(D.tid)))
      throw new Error('Tu es en simulation : quitte-la pour le faire vraiment.');
    const r = await fetch(url, {
      method: methode,
      credentials: 'include',
      headers: corps ? { 'Content-Type': 'application/json' } : {},
      body: corps ? JSON.stringify(corps) : undefined
    }).catch(() => null);
    if (!r) throw new Error('Pas de réseau : réessaie dans un instant.');
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Le serveur a refusé.'), { donnees: d });
    return d;
  };
  /* un refus lié à l'offre s'explique et montre où en changer ; les autres se disent en un message */
  PI.rate = e => {
    const a = e.donnees && e.donnees.access;
    if (!a) return window.Socle.message({ etat: 'erreur', titre: e.message });
    PI.panneau(
      'Ton offre',
      `<p class="t-corps">${esc(e.donnees.error || 'Ton offre ne permet pas de le faire.')}</p>`,
      /^https:/.test(a.shop || '')
        ? `<a class="bouton bouton--principal bouton--plein" href="${esc(a.shop)}" target="_blank" rel="noopener">Voir les offres</a>`
        : ''
    );
  };

  /* ---------- le calendrier ---------- */
  const SC = (PI.S.calendrier = { mois: '' });
  const decaler = (m, n) => {
    const [a, b] = m.split('-').map(Number),
      d = new Date(a, b - 1 + n, 1, 12);
    return PI.iso(d).slice(0, 7);
  };
  PI.ECRANS.calendrier = {
    info: () => PI.maj(PI.MOIS[+PI.auj().slice(5, 7) - 1]),
    menu: 'calendrier',
    titre: () => {
      const m = SC.mois || PI.auj().slice(0, 7);
      return [PI.maj(PI.MOIS[+m.slice(5) - 1]) + ' ' + m.slice(0, 4), ''];
    },
    outils: () =>
      `<button class="bouton-picto" type="button" data-a="moisCal" data-n="-1" aria-label="Mois précédent">${P('gauche')}</button><button class="bouton-picto" type="button" data-a="moisCal" data-n="1" aria-label="Mois suivant">${P('droite')}</button>`,
    corps: () => {
      const m = SC.mois || PI.auj().slice(0, 7),
        [a, b] = m.split('-').map(Number),
        debut = new Date(a, b - 1, 1, 12),
        vide = (debut.getDay() + 6) % 7,
        nb = new Date(a, b, 0).getDate(),
        duMois = D.tournois
          .filter(t => t.dateStart && t.dateStart.slice(0, 7) <= m && (t.dateEnd || t.dateStart).slice(0, 7) >= m)
          .sort((x, y) => x.dateStart.localeCompare(y.dateStart)),
        court = duMois.filter(t => t.type !== 'interne');
      const cases = Array.from({ length: vide }, () => '<div class="pi-jour pi-jour--vide"></div>').concat(
        Array.from({ length: nb }, (_, i) => {
          const d = m + '-' + String(i + 1).padStart(2, '0'),
            l = court.filter(t => t.dateStart <= d && (t.dateEnd || t.dateStart) >= d);
          return `<div class="pi-jour"${d === PI.auj() ? ' data-auj' : ''}><span class="pi-jour__num">${i + 1}</span>${l
            .map(
              t =>
                `<button class="pi-jour__tournoi" type="button" data-a="ouvrirTournoi" data-id="${esc(t.id)}" title="${esc(t.name)}"><b>${esc(M.sigle(t))}</b><span>${esc(t.name)}</span></button>`
            )
            .join('')}</div>`;
        })
      );
      return `<div class="pi-mois"><div class="pi-mois__tete">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(j => `<span>${j}</span>`).join('')}</div><div class="pi-mois__jours">${cases.join('')}</div></div>
        <h2 class="pi-section">Ce mois-ci</h2>${
          duMois.length
            ? `<div class="liste">${duMois.map(PI.ligneTournoi).join('')}</div>`
            : `<p class="t-corps t-second">Aucun tournoi ce mois-ci.</p>`
        }${D.mode === 'live' ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="agendaGoogle">${P('agenda')}<span class="bouton__nom">Envoyer vers Google Agenda</span></button>` : ''}`;
    }
  };
  PI.A.moisCal = d => {
    SC.mois = decaler(SC.mois || PI.auj().slice(0, 7), +d.n);
    PI.redessiner();
  };
  PI.A.agendaGoogle = async () => {
    let e;
    try {
      e = await PI.appel('/api/pista/google-agenda');
    } catch (x) {
      return PI.rate(x);
    }
    if (!e.dispo)
      return PI.panneau(
        'Google Agenda',
        PI.etat('agenda', 'Pas encore activé', 'L’envoi vers Google Agenda n’est pas ouvert sur ce serveur.')
      );
    if (e.cal)
      return PI.panneau(
        'Google Agenda',
        `<p class="t-corps-fort">Agenda relié</p><p class="t-petit t-second pi-long">${esc(e.cal)}</p><p class="t-corps">${esc(PI.pluriel(e.evenements || 0, 'tournoi'))} à venir envoyés.</p>${e.erreur ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Dernier envoi manqué</span><span class="bandeau__detail">Un nouvel essai part tout seul.</span></span></div>` : ''}`,
        `<button class="bouton bouton--danger bouton--plein" type="button" data-a="delierAgenda">Retirer cet agenda</button>`
      );
    PI.panneau(
      'Google Agenda',
      PI.form(
        `<ol class="pi-pas"><li>Dans Google Agenda, crée un agenda « Tournois ».</li><li>Dans ses paramètres, partage-le avec cette adresse, avec le droit de modifier les événements :<br><b class="pi-long">${esc(e.compte || '')}</b><br><button class="bouton bouton--surface bouton--petit" type="button" data-a="copierAdresse" data-u="${esc(e.compte || '')}">Copier l’adresse</button></li><li>Colle ici son « ID de l’agenda ».</li></ol>${PI.champ('cal', 'ID de l’agenda', '', { max: 200 })}`
      ),
      PI.pied('relierAgenda', 'Relier l’agenda')
    );
  };
  PI.A.relierAgenda = async (d, b) => {
    const { cal } = PI.lire();
    if (!cal) return PI.erreur('cal', 'Colle l’ID de l’agenda.');
    try {
      await window.Socle.occupe(b, () => PI.appel('/api/pista/google-agenda', 'POST', { cal }));
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Agenda relié', detail: 'Tes tournois y arrivent.' });
    } catch (e) {
      PI.erreur('cal', e.message);
    }
  };
  PI.A.delierAgenda = async () => {
    if (
      !(await PI.confirmer({
        titre: 'Retirer cet agenda ?',
        texte: 'Les tournois à venir y seront effacés. Rien ne change dans /Pista.',
        oui: 'Retirer',
        danger: true
      }))
    )
      return;
    PI.appel('/api/pista/google-agenda', 'DELETE').then(() => {
      PI.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Agenda retiré' });
    }, PI.rate);
  };

  /* ---------- les actions rares : copier, clôturer, supprimer ---------- */
  PI.A.plusTournoi = () => {
    if (D.simu) return PI.A.bilanSimu();
    const t = D.tournois.find(x => x.id === D.tid) || {},
      vue = PI.vueDe(D.T),
      l = (a, picto, nom, detail) =>
        `<button class="ligne" type="button" data-a="${a}">${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span></button>`;
    PI.panneau(
      'Autres actions',
      `<div class="liste">${vue === 'tournoi' ? l('versDocuments', 'document', 'Documents', 'Imprimer, images, tableur') + (D.T.tournament.closed ? '' : l('simuler', 'jouer', 'Simuler', 'Essayer tirage et horaires, sans rien changer')) : ''}${
        t.adjoint ? '' : l('adjoints', 'joueur', 'Juges-arbitres adjoints', 'Gérer le tournoi à plusieurs')
      }${l('habillageTournoi', 'tv', 'Logos et écran TV', 'Logos, partenaires, couleurs')}${D.mode === 'live' && vue === 'tournoi' ? l('enModele', 'etoile', 'Garder comme modèle', 'Pour tes prochains tournois') : ''}${l('dupliquer', 'plus', 'Dupliquer', 'Mêmes réglages, sans les inscrits')}${
        D.T.tournament.closed
          ? l(
              { animation: 'rouvrirAnim', interne: 'rouvrirInt' }[vue] || 'rouvrir',
              'recharger',
              'Rouvrir',
              'Pour corriger un résultat'
            )
          : l(
              { animation: 'finirAnim', interne: 'finirInt' }[vue] || 'cloturer',
              'cadenas',
              'Clôturer',
              'Les résultats partent sur les fiches des joueurs'
            )
      }${t.adjoint ? '' : l('supprimerTournoi', 'corbeille', 'Supprimer', 'Définitif')}</div>`,
      '',
      D.T.tournament.name
    );
  };
  PI.A.versDocuments = () => {
    PI.fermerPanneau();
    PI.aller('documents');
  };
  const pasEnDemo = () => {
    if (D.mode === 'live') return false;
    window.Socle.message({
      etat: 'info',
      titre: 'Démonstration',
      detail: 'Connecte-toi pour le faire sur un vrai tournoi.'
    });
    return true;
  };
  PI.pasEnSimu = titre => window.Socle.message({ etat: 'info', titre, detail: 'Le vrai tournoi, lui, n’a pas bougé.' });
  const adresse = suite => '/api/tournaments/' + encodeURIComponent(D.tid) + suite;
  /* clôturer passe par le serveur : c'est lui qui écrit les résultats sur les fiches des joueurs */
  PI.cloture = async oui => {
    if (D.simu) return PI.pasEnSimu('La simulation ne se clôture pas');
    if (D.mode !== 'live')
      return D.agir('tournament/setClosed', { closed: oui }).then(
        () => PI.fait(oui ? 'Tournoi clôturé' : 'Tournoi rouvert', ''),
        () => {}
      );
    try {
      await PI.appel(adresse(oui ? '/close' : '/reopen'), 'POST', {});
      PI.fermerPanneau();
      window.Socle.message({
        etat: 'reussi',
        titre: oui ? 'Tournoi clôturé' : 'Tournoi rouvert',
        detail: oui ? 'Les résultats sont enregistrés' : ''
      });
      D.relire();
    } catch (e) {
      PI.rate(
        e.donnees && e.donnees.fictifs
          ? new Error('Des joueurs fictifs sont encore inscrits : retire-les avant de clôturer.')
          : e
      );
    }
  };
  PI.A.dupliquer = async () => {
    if (pasEnDemo()) return;
    try {
      const d = await PI.appel(adresse('/duplicate'), 'POST', {});
      PI.fermerPanneau();
      await D.relire();
      await D.ouvrir(d.id);
      PI.aller(PI.vueDe(D.T), d.id);
      window.Socle.message({ etat: 'reussi', titre: 'Tournoi dupliqué', detail: 'Tu es sur la copie' });
    } catch (e) {
      PI.rate(e);
    }
  };
  PI.A.supprimerTournoi = async () => {
    if (
      pasEnDemo() ||
      !(await PI.confirmer({
        titre: 'Supprimer ce tournoi ?',
        texte: `« ${D.T.tournament.name} », ses inscrits et ses résultats disparaissent pour toujours.`,
        oui: 'Supprimer définitivement',
        danger: true
      }))
    )
      return;
    try {
      await PI.appel(adresse(''), 'DELETE');
      PI.fermerPanneau();
      D.fermer();
      PI.aller('tournois');
      await D.relire();
      window.Socle.message({ etat: 'reussi', titre: 'Tournoi supprimé' });
    } catch (e) {
      PI.rate(e);
    }
  };

  /* ---------- les adjoints ---------- */
  const montrer = d =>
    PI.panneau(
      'Juges-arbitres adjoints',
      `<p class="t-petit t-second">Un adjoint gère le tournoi comme toi, avec son propre compte. Il ne peut ni le supprimer, ni choisir les adjoints.</p>${
        d.adjoints.length
          ? `<div class="liste">${d.adjoints
              .map(
                e =>
                  `<div class="ligne">${PI.avatar(e)}<span class="ligne__textes"><span class="ligne__titre pi-long">${esc(e)}</span></span>${d.proprio ? `<button class="bouton-picto" type="button" data-a="retirerAdjoint" data-e="${esc(e)}" aria-label="Retirer ${esc(e)}">${P('fermer')}</button>` : ''}</div>`
              )
              .join('')}</div>`
          : `<p class="t-corps">Aucun adjoint pour l’instant.</p>`
      }${d.proprio && d.adjoints.length < 5 ? PI.form(PI.champ('email', 'E-mail de l’adjoint', '', { type: 'email', max: 120, aide: 'Il reçoit une invitation par e-mail.' })) : ''}`,
      d.proprio && d.adjoints.length < 5 ? PI.pied('ajouterAdjoint', 'Inviter') : ''
    );
  const url = () => '/api/t/' + encodeURIComponent(D.tid) + '/adjoints';
  PI.A.adjoints = () => {
    if (D.mode !== 'live')
      return window.Socle.message({
        etat: 'info',
        titre: 'Démonstration',
        detail: 'Connecte-toi pour inviter un adjoint.'
      });
    PI.appel(url()).then(montrer, PI.rate);
  };
  PI.A.ajouterAdjoint = () => {
    const { email } = PI.lire();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return PI.erreur('email', 'Cette adresse n’est pas complète.');
    PI.appel(url(), 'POST', { email }).then(
      d => {
        montrer(d);
        window.Socle.message({ etat: 'reussi', titre: 'Adjoint invité', detail: email });
      },
      e => PI.erreur('email', e.message)
    );
  };
  PI.A.retirerAdjoint = async d => {
    if (
      await PI.confirmer({
        titre: 'Retirer cet adjoint ?',
        texte: `${d.e} n’aura plus accès à ce tournoi.`,
        oui: 'Retirer',
        danger: true
      })
    )
      PI.appel(url(), 'POST', { email: d.e, remove: true }).then(montrer, PI.rate);
  };
})();
