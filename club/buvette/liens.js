/* Nouvelle /Buvette — buvette/liens.js : ce qui relie le club au reste du compte /RAM.
   Mes autres clubs (nouveautés, club principal), ma fiche joueur /Pista (« Est-ce toi ? », tournois joués),
   les discussions déjà lues ailleurs, l'offre du club, et les événements mis en avant sur le mur (publication « promo »). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    enLigne = () => D.mode === 'live' && !D.horsLigne;

  /* ---------- mes autres clubs ---------- */
  let badges = {};
  const ouvertures = () => {
    try {
      return JSON.parse(localStorage.getItem('buvette-ouvertures') || '{}') || {};
    } catch (e) {
      return {};
    }
  };
  BV.nouveautes = id => (id === D.club ? 0 : +badges[id] || 0);
  async function lireBadges() {
    if (!enLigne() || D.clubs.length < 2) return;
    const s = ouvertures();
    // un club jamais ouvert sur cet appareil : on compte à partir de maintenant
    D.clubs.forEach(c => (s[c.id] = c.id === D.club ? Date.now() : s[c.id] || Date.now()));
    try {
      localStorage.setItem('buvette-ouvertures', JSON.stringify(s));
    } catch (e) {
      /* stockage interdit */
    }
    const b = (await D.api('/api/ram/badges', { since: s })).badges || {};
    if (JSON.stringify(b) === JSON.stringify(badges)) return;
    badges = b;
    BV.redessiner();
  }
  BV.autresClubs = () =>
    BV.section(
      'Dans tes autres clubs',
      BV.liste(
        D.clubs
          .filter(c => BV.nouveautes(c.id))
          .map(c =>
            BV.ligne({
              a: 'ouvrirClub',
              id: c.id,
              picto: 'club',
              titre: c.name,
              detail: BV.pluriel(BV.nouveautes(c.id), 'nouveauté')
            })
          )
      )
    );
  BV.A.clubPrincipal = d =>
    D.api('/api/ram/main', { id: d.id }).then(
      () => BV.dire('Club principal enregistré', 'Il apparaît sur ta fiche joueur /Pista.'),
      e => BV.dire('Pas enregistré', e.message, 'erreur')
    );

  /* ---------- discussions avec mes enseignants déjà lues dans une autre appli ou sur un autre appareil ---------- */
  let vu = {};
  const luIci = M.luAt,
    marquerIci = M.marquerLu;
  M.luAt = cid => Math.max(luIci(cid), cid[0] === 's' ? +vu[cid.slice(2)] || 0 : 0);
  M.marquerLu = (cid, at) => {
    const neuf = at && M.luAt(cid) < at;
    marquerIci(cid, at);
    if (!neuf || cid[0] !== 's' || !enLigne()) return;
    const k = cid.slice(2);
    vu[k] = at;
    D.api('/api/ram/suivi-vu', { vu: { [k]: at } }).catch(() => {});
  };

  /* ---------- ma fiche joueur /Pista ---------- */
  let fiche = null,
    repondu = false; // j'ai répondu : la question suivante attend la prochaine ouverture de l'appli
  const place = x =>
    x.place
      ? (x.place === 1 ? '1er' : x.place + 'e') + (x.placeLo && x.placeLo !== x.place ? `–${x.placeLo}e` : '')
      : '';
  const jour = d => (/^\d{4}-\d\d-\d\d/.test(d || '') ? BV.jourCourt(d.slice(0, 10)) : d || '');
  const tournois = (h, n) =>
    BV.liste(
      (h || []).slice(0, n).map(x =>
        BV.ligne({
          picto: 'trophee',
          titre: x.tournament || 'Tournoi',
          detail: [jour(x.date), x.club, x.partner ? 'avec ' + x.partner : ''].filter(Boolean).join(' · '),
          fin: `<b>${esc(place(x))}</b>`
        })
      )
    );
  const ecrireFiche = corps =>
    D.api('/api/me/player', corps).then(f => {
      fiche = f;
      BV.redessiner();
    });
  BV.fichePista = () => (fiche && fiche.linked ? tournois(fiche.linked.history, 12) : '');
  /* « Est-ce toi ? » : tout ce qui permet de reconnaître la fiche, et ce que change la réponse */
  const quand = d => {
    const x = new Date(+d || d);
    return isNaN(x) ? '' : `${x.getDate()} ${BV.moisCourt(x.getMonth())} ${x.getFullYear()}`;
  };
  const resultat = x =>
    BV.ligne({
      picto: 'trophee',
      titre: x.tournament || 'Tournoi',
      detail: [
        /^\d{4}-\d\d-\d\d/.test(x.date || '') ? quand(x.date.slice(0, 10) + 'T12:00') : x.date,
        x.club,
        x.partner && 'avec ' + x.partner
      ]
        .filter(Boolean)
        .join(' · '),
      fin: `<b>${esc(place(x))}</b>`
    });
  BV.estCeToi = () => {
    const l = (fiche && fiche.candidates) || [],
      p = l[0];
    if (!p || repondu) return '';
    const h = p.history || [],
      nom = [p.first, p.last].filter(Boolean).join(' '),
      absent = '<span class="t-second">Non renseigné</span>';
    return `<article class="carte pile bv-toi"><div class="bv-bloc__tete"><h2 class="t-section">Est-ce toi ?</h2>${l.length > 1 ? `<span class="t-petit t-second">1 sur ${l.length}</span>` : ''}</div>
      <div class="bv-toi__qui">${window.Reglages.visage(nom, '', 48)}<div><p class="t-carte">${esc(nom)}</p><p class="t-petit t-second">Fiche joueur /Pista, reliée à aucun compte</p></div></div>
      ${BV.fiche([
        ['Téléphone', p.tel ? esc(p.tel) : absent],
        [
          'E-mail',
          p.mail
            ? `<span class="bv-toi__mail">${esc(p.mail)}</span>${p.aMoi ? '<br><b class="t-petit-fort">Le même que ton compte</b>' : ''}`
            : absent
        ],
        ['Club', p.club ? esc(p.club) : absent],
        ['Notée où', p.ou ? esc(p.ou) : ''],
        ['Licence', p.licence ? `Se termine par ${esc(p.licence.replace(/^… /, ''))}` : absent],
        ['Padel', p.rank ? `Classement ${esc(p.rank)}` : absent],
        ['Tennis', p.tennisRank ? `Classement ${esc(p.tennisRank)}` : ''],
        ['Créée le', p.since ? esc(quand(p.since)) : '']
      ]).replace('bv-infos carte', 'bv-infos')}
      ${
        h.length
          ? `<div><p class="t-petit-fort t-second">${BV.pluriel(h.length, 'tournoi terminé', 'tournois terminés')}${h.length > 3 ? ', les 3 derniers' : ''}</p>${BV.liste(h.slice(0, 3).map(resultat))}</div>`
          : '<p class="t-petit t-second">Aucun tournoi terminé sur cette fiche pour l’instant.</p>'
      }
      <p class="t-petit">Si c’est toi, elle est reliée à ton compte et ses tournois arrivent dans Mon jeu.</p>
      <div class="bv-boutons">${BV.bouton('Oui, c’est moi', 'fichePista', { genre: 'surface', attr: ` data-id="${esc(p.id)}"` })}${BV.bouton('Ce n’est pas moi', 'pasMaFiche', { genre: 'discret', attr: ` data-id="${esc(p.id)}"` })}</div></article>`;
  };
  /* la carte part tout de suite ; elle ne revient que si la réponse n'a pas pu être enregistrée */
  const repondre = (corps, titre, texte) => {
    repondu = true;
    BV.redessiner();
    return ecrireFiche(corps).then(
      () => BV.dire(titre, texte),
      e => {
        repondu = false;
        BV.redessiner();
        BV.dire('Réponse pas enregistrée', e.message, 'erreur');
      }
    );
  };
  BV.A.fichePista = d => repondre({ player: d.id }, 'Fiche reliée', 'Tes tournois apparaissent dans Mon jeu.');
  BV.A.pasMaFiche = d => repondre({ dismiss: d.id }, 'C’est noté', 'Cette fiche ne te sera plus proposée.');
  /* mes réglages suivent sur le compte et la fiche /Pista : nom, licence, classement */
  BV.suivreJeu = v =>
    D.mode === 'live' && ecrireFiche({ licence: v.lic.trim(), rank: /^\d+$/.test(v.pl) ? v.pl : '' }).catch(() => {});
  BV.suivreNom = nom => {
    if (D.mode !== 'live') return;
    const [first, ...reste] = nom.trim().split(/\s+/);
    D.api('/api/me', { first, last: reste.join(' ') })
      .then(() => ecrireFiche({}))
      .catch(() => {});
  };

  /* ---------- l'offre du club (bureau) ---------- */
  let offre = null;
  BV.offreClub = () => {
    if (D.mode !== 'live' || !M.bureau()) return '';
    if (!offre || offre.club !== D.club) {
      const club = D.club;
      offre = { club };
      D.api('/api/offres/club?c=' + encodeURIComponent(club)).then(
        d => {
          offre = { club, d };
          BV.redessiner();
        },
        () => {}
      );
    }
    const o = offre.d;
    if (!o) return '';
    const libre = o.niveau === 'decouverte',
      date = o.until
        ? new Date(o.until).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
        : '';
    return BV.section(
      'Offre du club',
      `<div class="carte pile"><div class="bv-bloc__tete"><span class="t-corps-fort">/Buvette ${esc(o.nom)}</span>${BV.etiquette(libre ? 'neutre' : 'reussi', libre ? 'Gratuite' : 'Active')}</div><p class="t-petit t-second">${
        libre
          ? `${o.adherents} adhérents validés sur ${o.limites.adherents}`
          : `${BV.pluriel(o.adherents, 'adhérent validé', 'adhérents validés')}${date ? ` · jusqu’au ${esc(date)}` : ''}`
      }</p>${libre && BV.lienSur(o.boutique) ? `<a class="bouton bouton--surface" href="${esc(BV.lienSur(o.boutique))}" target="_blank" rel="noopener">${P('lien')}<span class="bouton__nom">Voir les offres</span></a>` : ''}</div>`
    );
  };

  /* ---------- mettre des événements en avant ---------- */
  /* ce que désigne une ligne { v, id, d } de la publication : un cours du club ou une publication datée */
  const cleDe = x => (x.type === 'cours' && x.seance ? null : (x.href || '').split('/').pop());
  const aVenir = () => {
    const a = BV.auj();
    return M.agenda(a, BV.plus(a, 45), true).filter(x => cleDe(x) && !x.annule && x.type !== 'partie');
  };
  BV.evenementsPromus = p => {
    const l = (p.ev || [])
      .filter(e => e.d >= BV.auj())
      .map(e => M.agenda(e.d, e.d, true).find(x => cleDe(x) === e.id))
      .filter(Boolean);
    return BV.liste(l.map(BV.ligneAgenda)) || '<p class="t-petit t-second">Ces événements sont passés.</p>';
  };
  BV.A.mettreEnAvant = () => {
    const l = aVenir().slice(0, 30);
    if (!l.length) return BV.dire('Rien à mettre en avant', 'Aucun événement prévu dans les 45 jours.', 'info');
    BV.feuille('Mettre en avant', {
      nom: 'enAvant',
      bouton: 'Publier',
      sous: 'Les adhérents sont prévenus comme pour une annonce',
      corps: `${BV.champ('titre', 'Titre', 'À l’agenda du club', { max: 120, requis: true })}${BV.champ('mot', 'Message', '', { long: true, max: 600 })}<div class="liste">${l
        .map(x => BV.inter(`ev|${cleDe(x)}|${x.d}`, `${x.titre} · ${BV.jourCourt(x.d)}`, false))
        .join('')}</div>`
    });
  };
  BV.envoi('enAvant', (v, f) => {
    const ev = [...f.querySelectorAll('input[type="checkbox"]:checked')].map(i => {
      const [, id, d] = i.name.split('|');
      return { v: 'post', id, d };
    });
    if (!ev.length) throw new Error('Choisis au moins un événement.');
    BV.creerPub({ by: 'club', wr: D.moi, kind: 'promo', title: BV.sur(v.titre), body: BV.sur(v.mot), ev });
    BV.dire(ev.length > 1 ? `${ev.length} événements mis en avant` : 'Événement mis en avant');
  });

  /* ---------- au démarrage, puis toutes les deux minutes ---------- */
  BV.lireLiens = () => {
    if (!enLigne()) return;
    lireBadges().catch(() => {});
    ecrireOuLire();
    D.api('/api/ram/suivi-vu').then(
      d => {
        vu = d.vu || {};
        BV.redessiner();
      },
      () => {}
    );
  };
  const ecrireOuLire = () =>
    D.api('/api/me/player').then(
      f => {
        fiche = f;
        BV.redessiner();
      },
      () => {}
    );
  setInterval(() => document.visibilityState === 'visible' && lireBadges().catch(() => {}), 120000);
})();
