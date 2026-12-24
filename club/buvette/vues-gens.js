/* Nouvelle /Buvette — buvette/vues-gens.js : les trois affichages des Adhérents, de Moi et de Gérer le club. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    E = { sport: '', qui: '' };

  /* ================= Adhérents ================= o : { l, li(fiche, detail), choisi, cherche } ================= */
  const repertoire = o =>
    window.Repertoire.html(
      o.l.map(m => ({ nom: M.nom(m.id), html: o.li(m) })),
      { lettres: true }
    );
  const trombi = (titre, l, o) =>
    B.groupe(
      titre,
      l.length
        ? `<div class="bv-trombi">${l
            .map(
              m =>
                `<a href="#/adherent/${esc(m.id)}"${m.id === D.moi ? ' data-moi' : ''}${BV.grand() && m.id === o.choisi ? ' aria-current="true"' : ''}>${BV.visage(m.id)}<span>${esc(m.id === D.moi ? 'Toi' : BV.nomCourt(M.nom(m.id)))}</span></a>`
            )
            .join('')}</div>`
        : '',
      `<span>${l.length}</span>`
    );
  V.adherents = {
    a: repertoire,
    b: o => {
      const R = window.REGLES.RANKS,
        moi = M.fiche(D.moi),
        tennis = E.sport ? E.sport === 'tennis' : !moi.pl && R.indexOf(moi.r) > 0,
        n = m => (tennis ? Math.max(0, R.indexOf(m.r)) : +m.pl || 0),
        nom = v => (tennis ? R[v] : 'padel ' + v),
        mien = n(moi),
        g = new Map(),
        niveaux = [...new Set(o.l.map(n))]
          .filter(Boolean)
          .sort((a, b) => (mien ? Math.abs(a - mien) - Math.abs(b - mien) : 0) || b - a);
      niveaux.forEach(v =>
        g.set(
          v,
          o.l.filter(m => n(m) === v)
        )
      );
      const titre = v =>
        v === mien
          ? `Ton niveau, ${nom(v)}`
          : mien && v === mien - 1
            ? `Juste en dessous, ${nom(v)}`
            : mien && v === mien + 1
              ? `Juste au-dessus, ${nom(v)}`
              : BV.maj(nom(v));
      return `<div class="tri repertoire bv-aff__col"><div class="segments" role="radiogroup" aria-label="Sport" style="--n:2;--i:${tennis ? 1 : 0}">${[
        ['padel', 'Padel'],
        ['tennis', 'Tennis']
      ]
        .map(
          ([v, x]) =>
            `<button class="segment" type="button" role="radio" aria-checked="${tennis === (v === 'tennis')}" data-a="sportAdh" data-v="${v}">${x}</button>`
        )
        .join(
          ''
        )}</div>${mien ? '' : `<a class="bouton bouton--surface bouton--plein" href="#/reglage/jeu"><span class="bouton__nom">Indiquer mon niveau</span></a>`}${[
        ...g
      ]
        .map(([v, l]) =>
          B.bloc(
            titre(v),
            l.map(m => o.li(m)),
            { detail: String(l.length) }
          )
        )
        .join('')}${B.bloc(
        'Niveau pas indiqué',
        o.l.filter(m => !n(m)).map(m => o.li(m))
      )}${BV.bouton('Proposer une partie', 'nouvellePub', { picto: 'plus', plein: true, attr: ' data-v="partie"' })}</div>`;
    },
    c: o => {
      const dans = new Set(M.mesEquipes().flatMap(g => g.mem || [])),
        ens = new Set(M.enseignants().map(m => m.id)),
        eq = o.l.filter(m => dans.has(m.id)),
        pr = o.l.filter(m => ens.has(m.id) && !dans.has(m.id));
      return `<div class="tri repertoire bv-aff__col">${trombi('Ton équipe', eq, o)}${trombi(
        eq.length ? 'Les autres' : 'Les adhérents',
        o.l.filter(m => !eq.includes(m) && !pr.includes(m)),
        o
      )}${trombi('Les enseignants', pr, o)}</div>`;
    }
  };
  BV.A.sportAdh = d => {
    E.sport = d.v;
    BV.redessiner();
  };

  /* ================= Moi ================= o : { ici, ligne(id), raccourcis [lignes], trophees, points, cadre, prochain } ===== */
  const chiffre = (nom, v, href, ici) =>
    `<a href="${href}"${ici ? ' aria-selected="true"' : ''}><b>${esc(v)}</b><span>${nom}</span></a>`;
  const carteMoi = suite => {
    const eq = M.mesEquipes()[0];
    return `<section class="bv-fonce"><div class="bv-fonce__moi">${BV.visage(D.moi)}<div class="ligne__textes"><h2>${esc(M.nom(D.moi))}</h2><span class="ligne__detail">${esc([D.valide ? 'Adhésion à jour' : 'Adhésion à valider', eq ? BV.net(eq.name) : ''].filter(Boolean).join(', '))}</span></div><a class="bouton-picto" href="#/reglage/infos" aria-label="Modifier mes infos">${P('crayon')}</a></div>${suite}</section>`;
  };
  const lignes = (o, l) => l.map(o.ligne);
  const clubDe = o =>
    B.bloc('Mon club', lignes(o, ['jeu', 'famille', 'cotisation', 'favoris', 'infos']).concat(o.raccourcis));
  const appli = o => B.bloc('L’appli', lignes(o, ['notifications', 'apparence', 'compte']));
  const avance = x => x.v / x.s[Math.min(x.n, 3)];
  V.moi = {
    a: o => {
      const m = M.fiche(D.moi);
      return `<div class="tri repertoire bv-aff__col">${carteMoi(
        `<div class="bv-fonce__chiffres">${chiffre('Padel', m.pl ? String(m.pl) : '–', '#/reglage/jeu')}${chiffre('Tennis', BV.net(m.r) || 'NC', '#/reglage/jeu')}${chiffre('Trophées', String(o.trophees.filter(x => x.n).length), '#/reglage/trophees', o.ici === 'trophees')}</div>`
      )}${clubDe(o)}${appli(o)}</div>`;
    },
    b: o => {
      const g = o.trophees.filter(x => x.n),
        presque = o.trophees
          .filter(x => x.n < 4 && x.v)
          .sort((a, b) => avance(b) - avance(a))
          .slice(0, 3);
      return `<div class="tri repertoire bv-aff__col">${carteMoi(
        `<div class="bv-fonce__barre">${o.suivant ? B.barre('Prochain cadre', o.points - o.depuis, o.suivant[1] - o.depuis) : ''}</div><span class="bv-fonce__detail">${BV.pluriel(o.points, 'point')}${o.suivant ? `, encore ${BV.nombre(o.suivant[1] - o.points)} pour ${o.suivant[0]}` : ''}</span>`
      )}${
        g.length
          ? B.groupe(
              'Gagnés',
              `<div class="bv-vitrine">${g
                .slice(0, 9)
                .map(
                  x =>
                    `<a href="#/reglage/trophees"><span class="avatar">${P('trophee')}</span><span>${esc(x.nom)}</span><span>${o.paliers[x.n - 1]}</span></a>`
                )
                .join('')}</div>`,
              `<span>${g.length} sur ${o.trophees.length}</span>`
            )
          : B.groupe(
              'Gagnés',
              '<p class="bv-libre">Ton premier trophée arrive vite : viens en cours, joue, participe.</p>'
            )
      }${B.bloc(
        'Presque',
        presque.map(x => {
          const but = x.s[Math.min(x.n, 3)];
          return `<a class="ligne" href="#/reglage/trophees"><span class="bv-case">${P('trophee')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${x.v} sur ${but} pour ${o.paliers[x.n]}</span>${window.Tris.barre(100 * avance(x))}</span></a>`;
        })
      )}${B.bloc('Réglages', lignes(o, ['trophees', 'jeu', 'famille', 'cotisation', 'favoris', 'infos', 'notifications', 'apparence', 'compte']).concat(o.raccourcis))}</div>`;
    },
    c: o => {
      const l = M.mes(),
        k = l.includes(E.qui) ? E.qui : l.find(x => x !== D.moi) || D.moi,
        x = M.prochaines(k)[0],
        moi = k === D.moi,
        m = M.fiche(k),
        bil = M.suivi(k)
          .filter(s => s.k === 'bilan')
          .pop(),
        cours = M.groupes().filter(g => !g.once && M.membres(g).includes(k)),
        ok = m.valid === M.conf().season;
      return `<div class="tri repertoire bv-aff__col"><div class="bv-famille" role="group" aria-label="Pour qui">${l
        .map(y => {
          const an = M.fiche(y).bd,
            age = an ? Math.floor((Date.parse(BV.auj()) - Date.parse(an)) / 31557600000) : 0;
          return `<button class="bv-prof" type="button" data-a="quiMoi" data-v="${esc(y)}" aria-pressed="${y === k}">${BV.visage(y)}<span>${esc(BV.prenom(M.nom(y)))}<small>${y === D.moi ? 'Moi' : age > 0 ? age + ' ans' : 'Mon enfant'}</small></span></button>`;
        })
        .join('')}</div>${x ? BV.carteSeance(x) : `<p class="bv-libre">Pas de cours prévu pour l’instant.</p>`}${B.bloc(
        moi ? 'Moi au club' : `${BV.prenom(M.nom(k))} au club`,
        [
          BV.ligne({
            href: moi ? '#/suivi' : '#/suivi/' + k,
            picto: 'cours',
            titre: moi ? 'Mon suivi' : 'Ses cours et son suivi',
            detail: cours.map(g => BV.net(g.name)).join(', ') || 'Objectifs et présences'
          }),
          bil
            ? BV.ligne({
                a: 'lireBilan',
                id: bil.id,
                picto: 'document',
                titre: 'Dernier bilan',
                detail: `${M.nom(bil.by)}, ${BV.depuis(bil.at).toLowerCase()}`
              })
            : '',
          moi
            ? o.ligne('cotisation')
            : BV.ligne({
                href: '#/reglage/cotisation',
                picto: 'argent',
                titre: 'Son adhésion',
                detail: ok ? 'Validée par le club' : 'À valider par le bureau'
              }),
          moi
            ? o.ligne('jeu')
            : BV.ligne({ a: 'enfant', id: k, picto: 'crayon', titre: 'Sa fiche', detail: 'Nom, naissance, photos' })
        ]
      )}${BV.bouton('Ajouter un enfant', 'enfant', { picto: 'plus', plein: true })}${B.bloc('Mes réglages', lignes(o, ['trophees', 'famille', 'favoris', 'infos', 'notifications', 'apparence', 'compte'].concat(moi ? [] : ['jeu'])).concat(o.raccourcis))}</div>`;
    }
  };
  BV.A.quiMoi = d => {
    E.qui = d.v;
    BV.redessiner();
  };

  /* ================= Gérer ================= o : { ligne(id), demandes, signales, repas, aValider, forms } ================= */
  const reponses = f => D.liste('rep').filter(r => r.f === f.id);
  const demande = m =>
    `<div class="ligne">${BV.visage(m.id)}<span class="ligne__textes"><span class="ligne__titre">${esc(BV.net(m.n))}</span><span class="ligne__detail">${BV.t(m.via ? 'Par ' + m.via : 'Demande à rejoindre le club')}</span></span><span class="bv-ouinon"><button type="button" data-a="adhOui" data-id="${esc(m.id)}">Accepter</button><button type="button" data-a="adhNon" data-id="${esc(m.id)}">Refuser</button></span></div>`;
  const geste = (a, picto, titre, detail, attr = '') => BV.ligne({ a, picto, titre, detail, attr });
  const publier = () =>
    BV.bouton('Publier une annonce', 'nouvellePub', {
      genre: 'principal',
      picto: 'plus',
      plein: true,
      attr: ' data-v="annonce"'
    });
  const versForm = f =>
    BV.ligne({
      href: '#/reponses/' + f.id,
      picto: 'crayon',
      titre: BV.net(f.title),
      detail: `${BV.pluriel(reponses(f).length, 'réponse')}${f.fin ? ', jusqu’au ' + BV.jourCourt(f.fin).toLowerCase() : ''}`
    });
  const versPage = (id, picto, titre, detail) => BV.ligne({ href: '#/gestion/' + id, picto, titre, detail });
  const TOUTES = [
    'adherents',
    'etiquettes',
    'publications',
    'bar',
    'commissions',
    'formulaires',
    'partenaires',
    'infos',
    'saison'
  ];
  const prochainRepas = o => (o.repas.length ? B.jour(o.repas.map(x => x.date).sort()[0]) : '');
  /* la première question à choix du questionnaire : combien de réponses à chaque choix */
  const barres = f => {
    const l = reponses(f),
      q = (f.qs || []).find(x => ['unique', 'multi', 'ouinon'].includes(x.t)),
      n = {};
    if (!q || !l.length) return '';
    l.map(r => (r.a || {})[q.id])
      .flat()
      .filter(Boolean)
      .forEach(x => (n[x] = (n[x] || 0) + 1));
    return B.groupe(
      'Ils ont répondu',
      `<a class="carte bv-une" href="#/reponses/${esc(f.id)}"><span class="t-corps-fort">${BV.t(q.q)}</span>${Object.entries(
        n
      )
        .sort((a, b) => b[1] - a[1])
        .map(
          ([x, c]) =>
            `<span class="bv-vote bv-vote--lu"><i style="width:${Math.round((100 * c) / l.length)}%"></i><span>${BV.t(x)}</span><b>${c}</b></span>`
        )
        .join('')}</a>`,
      `<span>${BV.pluriel(l.length, 'réponse')}</span>`
    );
  };
  V.gerer = {
    a: o => {
      const l = o.demandes
        .map(demande)
        .concat(
          o.signales.length
            ? versPage('publications', 'attention', BV.pluriel(o.signales.length, 'signalement'), 'À regarder')
            : [],
          o.repas.length
            ? versPage('bar', 'bar', `${BV.pluriel(o.repas.length, 'repas', 'repas')} à servir`, prochainRepas(o))
            : [],
          o.forms.map(versForm),
          o.aValider
            ? versPage('adherents', 'joueur', `${BV.pluriel(o.aValider, 'adhésion')} à valider`, 'Pour cette saison')
            : []
        );
      return `<div class="tri repertoire bv-aff__col">${B.bloc('À traiter', l) || B.groupe('À traiter', '<p class="bv-libre">Tout est à jour.</p>')}${publier()}${B.bloc('Le club', lignes(o, TOUTES))}</div>`;
    },
    b: o => {
      const f = o.forms[0];
      return `<div class="tri repertoire bv-aff__col">${B.tuiles([
        B.tuile({
          href: '#/gestion/adherents',
          fonce: !!o.demandes.length,
          sur: 'Demandes',
          valeur: String(o.demandes.length),
          detail: o.demandes.length ? 'À accepter' : 'Rien à traiter'
        }),
        B.tuile({
          href: '#/gestion/adherents',
          sur: 'Adhérents',
          valeur: String(M.adherents().length),
          detail: o.aValider ? `${o.aValider} à valider` : 'Tous à jour'
        }),
        B.tuile({
          href: f ? '#/reponses/' + f.id : '#/gestion/formulaires',
          sur: 'Réponses',
          valeur: String(f ? reponses(f).length : 0),
          detail: f ? BV.net(f.title) : 'Aucun questionnaire'
        }),
        B.tuile({
          href: '#/gestion/bar',
          sur: 'Repas',
          valeur: String(o.repas.length),
          detail: prochainRepas(o) || 'Aucun réservé'
        })
      ])}${B.bloc('Demandes', o.demandes.map(demande))}${f ? barres(f) : ''}${publier()}${B.bloc('Le reste', lignes(o, TOUTES))}</div>`;
    },
    c: o =>
      `<div class="tri repertoire bv-aff__col">${B.bloc('Les gens', [
        ...o.demandes.map(demande),
        versPage(
          'adherents',
          'joueur',
          'Suivre les adhésions',
          o.aValider ? `${o.aValider} à valider` : 'Tout est à jour'
        ),
        versPage('adherents', 'cadenas', 'Donner un rôle', 'Bureau, enseignant, animateur'),
        versPage('etiquettes', 'etoile', 'Donner une étiquette', 'Bénévole, capitaine…'),
        versPage('commissions', 'groupe', 'Organiser les commissions', 'Membres et responsables')
      ])}${B.bloc('La vie du club', [
        geste('nouvellePub', 'message', 'Publier une annonce', 'Elle arrive sur le mur', ' data-v="annonce"'),
        geste('ecrireActu', 'crayon', 'Écrire une actu', 'Avec une photo'),
        geste('creerForm', 'document', 'Poser des questions', 'Un questionnaire aux adhérents'),
        ...o.forms.map(versForm),
        versPage('formulaires', 'document', 'Voir les questionnaires', 'Réponses et réglages'),
        versPage(
          'bar',
          'bar',
          'Préparer les repas',
          o.repas.length ? BV.pluriel(o.repas.length, 'repas réservé', 'repas réservés') : 'La carte et les commandes'
        ),
        versPage(
          'publications',
          'oeil',
          'Suivre les publications',
          o.signales.length ? BV.pluriel(o.signales.length, 'signalement') : 'Ce qui est sur le mur'
        )
      ])}${B.bloc('Les réglages', [
        versPage('etiquettes', 'etoile', 'Étiquettes des adhérents', 'Bénévole, capitaine…'),
        versPage('infos', 'info', 'Infos, tarifs et couleurs', 'Horaires, contact, logo'),
        versPage('partenaires', 'etoile', 'Partenaires', 'Logos et liens'),
        versPage(
          'saison',
          'agenda',
          'Passer à la saison suivante',
          M.conf().season && M.conf().season !== 'demo' ? 'Saison ' + M.conf().season : ''
        )
      ])}</div>`
  };
})();
