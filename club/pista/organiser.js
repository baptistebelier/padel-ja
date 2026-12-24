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
  const SC = (PI.S.calendrier = { mois: '', saison: 0, ouvert: false }),
    B = PI.B,
    G = window.GRAPHES;
  const decaler = (m, n) => {
    const [a, b] = m.split('-').map(Number),
      d = new Date(a, b - 1 + n, 1, 12);
    return PI.iso(d).slice(0, 7);
  };
  const ceMois = () => PI.auj().slice(0, 7);
  const moisVu = () => SC.mois || ceMois();
  const jourDe = (m, j) => m + '-' + String(j).padStart(2, '0');
  const nbJours = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
  /* cases vides avant le 1er : la semaine commence le lundi */
  const decalage = m => (PI.date(m + '-01').getDay() + 6) % 7;
  const entreDates = (du, au) =>
    D.tournois
      .filter(t => t.dateStart && t.dateStart <= au && (t.dateEnd || t.dateStart) >= du)
      .sort((x, y) => x.dateStart.localeCompare(y.dateStart));
  const duMois = m => entreDates(m + '-01', jourDe(m, nbJours(m)));
  /* un tournoi interne dure des semaines : il reste dans la liste, pas dans les cases */
  const enCases = l => l.filter(t => PI.vueDe(t) !== 'interne');
  const laSaison = () => G.saisonDe(PI.auj()) + SC.saison;
  const detail = t => [PI.hm(t.startTime), B.places(t), B.etat(t).toLowerCase()].filter(Boolean).join(' · ');
  const fleches = (action, avant, apres) =>
    `<button class="bouton-picto" type="button" data-a="${action}" data-n="-1" aria-label="${avant}">${P('gauche')}</button><button class="bouton-picto" type="button" data-a="${action}" data-n="1" aria-label="${apres}">${P('droite')}</button>`;
  const CAL = {
    a() {
      const m = moisVu(),
        l = duMois(m),
        c = enCases(l),
        jours = Array.from({ length: nbJours(m) }, (_, i) => {
          const d = jourDe(m, i + 1),
            x = c.filter(t => t.dateStart <= d && (t.dateEnd || t.dateStart) >= d);
          return B.jour(
            d,
            x,
            `<span>${i + 1}</span>${x.length ? `<b>${esc(M.sigle(x[0]))}${x.length > 1 ? '+' : ''}</b><em>${esc(PI.hm(x[0].startTime) || x[0].name)}</em>` : ''}`,
            'pi-cal__jour'
          );
        });
      return B.page(
        `<section class="pi-cal"><div class="pi-cal__tete"><span aria-live="polite">${esc(PI.maj(PI.MOIS[+m.slice(5) - 1]))} ${m.slice(0, 4)}</span>${fleches('moisCal', 'Mois précédent', 'Mois suivant')}</div><div class="pi-cal__jours">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<span aria-hidden="true">${j}</span>`).join('')}${'<div></div>'.repeat(decalage(m))}${jours.join('')}</div></section>${
          l.length
            ? B.bloc(
                m === ceMois() ? 'Ce mois-ci' : B.mois(m),
                PI.pluriel(
                  l.reduce((n, t) => n + (t.pairs || 0), 0),
                  'paire'
                ),
                l.map(t => B.ligne(t, detail(t), { jour: true })).join('')
              )
            : '<p class="pi-libre">Aucun tournoi ce mois-ci.</p>'
        }`,
        'pi-aff--cal'
      );
    },
    b() {
      const m = moisVu(),
        fin = nbJours(m),
        semaines = [];
      for (let j = 1; j <= fin;) {
        const au = Math.min(fin, j + 6 - ((decalage(m) + j - 1) % 7));
        semaines.push([j, au]);
        j = au + 1;
      }
      const nom = PI.MOIS[+m.slice(5) - 1];
      return (
        `<div class="pi-bande pi-vues" role="group" aria-label="Mois">${Array.from(
          { length: PI.large() ? 9 : 5 },
          (_, i) => decaler(m, i - 1)
        )
          .map(x => {
            const n = enCases(duMois(x)).length;
            return `<button type="button" data-a="moisCal" data-m="${x}"${x === m ? ' aria-current="true"' : ''} aria-label="${esc(PI.MOIS[+x.slice(5) - 1] + ' ' + x.slice(0, 4) + ', ' + PI.pluriel(n, 'tournoi'))}">${PI.maj(B.COURTS[+x.slice(5) - 1])}<span>${n || '–'}</span></button>`;
          })
          .join('')}</div>` +
        B.page(
          semaines
            .map(([du, au]) => {
              const l = entreDates(jourDe(m, du), jourDe(m, au)),
                titre = `${du === 1 ? '1er' : du}${au > du ? ' au ' + au : ''} ${nom}`;
              return l.length
                ? B.bloc(
                    titre,
                    '',
                    l.map(t => B.ligne(t, B.places(t), { jour: true, fin: PI.hm(t.startTime) })).join('')
                  )
                : `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${esc(titre)}</h2></div><p class="pi-libre">Semaine libre</p></section>`;
            })
            .join(''),
          'pi-aff--2'
        )
      );
    },
    c() {
      if (SC.ouvert)
        return `<button class="bouton bouton--surface pi-vues" type="button" data-a="saisonCal" data-n="0">${P('gauche')}<span class="bouton__nom">Toute la saison</span></button>${CAL.a()}`;
      const s = G.saison(laSaison()),
        un = M.aVenir().find(t => t.dateStart && t !== M.enCours());
      return B.page(
        `<div class="pi-saison pi-saison--fin"><h2 class="pi-section">${s.nom}</h2>${fleches('saisonCal', 'Saison précédente', 'Saison suivante')}</div><div class="pi-annee">${Array.from(
          { length: 12 },
          (_, i) => decaler(s.du.slice(0, 7), i)
        )
          .map(m => {
            const l = enCases(duMois(m)),
              points = Array.from({ length: nbJours(m) }, (_, i) => {
                const d = jourDe(m, i + 1),
                  k = decalage(m) + i,
                  plein = l.some(t => t.dateStart <= d && (t.dateEnd || t.dateStart) >= d);
                return `<circle cx="${(k % 7) * 13 + 6}" cy="${Math.floor(k / 7) * 13 + 6}" r="${plein ? 5.5 : 2}"${plein ? ' data-plein' : ''}/>`;
              });
            return `<button type="button" data-a="moisCal" data-m="${m}" data-ouvre="1"${m === ceMois() ? ' aria-current="date"' : ''} aria-label="${esc(PI.MOIS[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + ', ' + PI.pluriel(l.length, 'tournoi'))}"><span>${PI.maj(B.COURTS[+m.slice(5) - 1])}<b>${l.length || ''}</b></span><svg viewBox="0 0 90 77" aria-hidden="true">${points.join('')}</svg></button>`;
          })
          .join(
            ''
          )}</div>${un ? B.bloc('Prochain', B.quand(un.dateStart), B.ligne(un, [PI.hm(un.startTime), B.places(un)].filter(Boolean).join(' · '))) : ''}`
      );
    }
  };
  PI.ECRANS.calendrier = {
    info: () => PI.maj(PI.MOIS[+PI.auj().slice(5, 7) - 1]),
    menu: 'calendrier',
    titre: () => {
      if (PI.affichage('calendrier') === 'c' && !SC.ouvert) {
        const s = G.saison(laSaison());
        return ['Calendrier', PI.pluriel(enCases(entreDates(s.du, s.au)).length, 'tournoi')];
      }
      const m = moisVu();
      return [
        'Calendrier',
        `${PI.maj(PI.MOIS[+m.slice(5) - 1])}${PI.large() ? ' ' + m.slice(0, 4) : ''}, ${PI.pluriel(duMois(m).length, 'tournoi')}`
      ];
    },
    outils: () => PI.boutonAffichage('calendrier'),
    corps: () =>
      CAL[PI.affichage('calendrier')]() +
      (D.mode === 'live'
        ? `<button class="bouton bouton--surface bouton--plein pi-agenda" type="button" data-a="agendaGoogle">${P('agenda')}<span class="bouton__nom">Envoyer vers Google Agenda</span></button>`
        : '')
  };
  PI.A.moisCal = d => {
    SC.mois = d.m || decaler(moisVu(), +d.n);
    if (d.ouvre) {
      SC.ouvert = true;
      scrollTo(0, 0);
    }
    PI.redessiner();
  };
  /* n = 0 : retour à la saison entière */
  PI.A.saisonCal = d => {
    SC.saison += +d.n;
    SC.ouvert = false;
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
