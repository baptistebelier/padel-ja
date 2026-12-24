/* Nouvelle /Pista — pista/championnats.js : les championnats par équipes du club (22/12/2026), écrits de zéro.
   Trois niveaux : le club (championnats, équipes, prochaines rencontres), l'équipe (rencontres, effectif), la rencontre
   (convocations, résultats). Ce sont les données de /Buvette : GET /api/ram/clubs, GET /api/ram/c/:id/sync, et chaque
   geste est une petite opération POST /api/ram/c/:id/ops. Réservé au bureau et aux enseignants (vérifié par le serveur). */
(function () {
  const PI = window.PI,
    D = PI.D,
    P = PI.P,
    esc = PI.esc;
  const S = { etat: '', clubs: [], club: null, items: new Map(), q: '' };
  const tous = c => [...S.items.values()].filter(i => i.coll === c).map(i => Object.assign({ id: i.id }, i.data));
  const un = (c, id) => {
    const i = S.items.get(c + '/' + id);
    return i ? Object.assign({ id }, i.data) : null;
  };
  const adherent = k => (un('member', k) || {}).n || 'Adhérent';
  const equipes = c => tous('group').filter(g => g.type === 'team' && g.champ === c);
  const rencontres = t =>
    tous('rec')
      .filter(r => r.tid === t && !r.arch)
      .sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
  const chezNous = r => (r.dom != null ? !!r.dom : /domicile/.test(r.when || ''));
  const score = r => {
    if (Array.isArray(r.fin)) return r.fin;
    const f = (r.ms || []).filter(m => m.st === 'done'),
      a = f.filter(m => m.w === 0).length;
    return [a, f.length - a];
  };
  const neuf = p => p + Date.now().toString(36);

  async function charger(id) {
    const d = await PI.appel('/api/ram/c/' + encodeURIComponent(id || S.club.id) + '/sync?since=0');
    S.items = new Map(d.items.filter(i => !i.del && i.data).map(i => [i.coll + '/' + i.id, i]));
  }
  async function demarrer() {
    S.etat = 'chargement';
    try {
      const d = await PI.appel('/api/ram/clubs');
      S.clubs = (d.clubs || []).filter(c => c.role === 'bureau' || c.role === 'coach' || c.super);
      S.club = S.clubs.find(c => c.main) || S.clubs[0] || null;
      if (S.club) await charger();
      S.etat = 'pret';
    } catch (e) {
      S.etat = 'erreur';
      S.erreur = e.message;
    }
    PI.redessiner();
  }
  /* une ou plusieurs opérations ; `inverse` les défait (bouton « Annuler » de 5 s) */
  async function faire(ops, titre, detail, inverse) {
    let r;
    try {
      r = await PI.appel('/api/ram/c/' + encodeURIComponent(S.club.id) + '/ops', 'POST', { ops });
      if (r.rejected && r.rejected.length) throw new Error(r.rejected[0].error || 'Le serveur a refusé.');
      await charger();
    } catch (e) {
      PI.rate(e);
      return false;
    }
    PI.redessiner();
    if (titre)
      window.Socle.message({
        etat: 'reussi',
        titre,
        detail,
        duree: 5000,
        action: inverse
          ? {
              nom: 'Annuler',
              faire: h => {
                h.fermer();
                faire(inverse);
              }
            }
          : undefined
      });
    return true;
  }
  /* rend ce qu'il faut montrer tant que les données ne sont pas là, sinon '' */
  function attente() {
    if (D.mode !== 'live')
      return PI.etat(
        'club',
        'Connecte-toi',
        'Les championnats sont ceux de ton club dans /Buvette.',
        `<a class="bouton bouton--principal" href="${esc(D.adresseConnexion())}">Se connecter</a>`
      );
    if (!S.etat) demarrer();
    if (S.etat === 'chargement') return window.Socle.squelette('liste');
    if (S.etat === 'erreur')
      return PI.etat(
        'attention',
        'Les championnats ne s’ouvrent pas',
        S.erreur,
        `<button class="bouton" type="button" data-a="relireChamp">Réessayer</button>`,
        'erreur'
      );
    if (!S.club)
      return PI.etat(
        'club',
        'Aucun club à gérer',
        'Les championnats se gèrent avec le compte d’un membre du bureau ou d’un enseignant du club.'
      );
    return '';
  }
  PI.A.relireChamp = () => {
    S.etat = '';
    PI.redessiner();
  };

  /* ---------- le club ---------- */
  const lieu = r => (chezNous(r) ? 'à domicile' : 'à l’extérieur');
  const ligneRencontre = (r, avecEquipe) => {
    const [a, b] = score(r),
      t = un('group', r.tid);
    return `<button class="ligne" type="button" data-a="ouvrirRencontre" data-id="${esc(r.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc((avecEquipe && t ? t.name + ' – ' : 'Contre ') + r.opp)}</span><span class="ligne__detail">${esc([r.d ? PI.jourCourt(r.d) : '', r.h, lieu(r)].filter(Boolean).join(' · '))}</span></span>${r.st === 'done' ? `<span class="etiquette etiquette--${a > b ? 'reussi' : a < b ? 'erreur' : 'neutre'}">${a} – ${b}</span>` : P('droite', 'ligne__chevron')}</button>`;
  };
  PI.ECRANS.championnats = {
    menu: 'championnats',
    titre: () => ['Championnats', S.club ? S.club.name : ''],
    info: () => (S.club ? S.club.name : ''),
    outils: () =>
      S.club
        ? `<button class="bouton bouton--principal" type="button" data-a="nouvelleEquipe">${P('plus')}<span class="bouton__nom">Ajouter une équipe</span></button>`
        : '',
    corps: () => {
      const att = attente();
      if (att) return att;
      const ch = tous('champ').filter(c => !c.arch),
        pro = tous('rec')
          .filter(r => !r.arch && r.st !== 'done' && String(r.d || '') >= PI.auj() && un('group', r.tid))
          .sort((a, b) => a.d.localeCompare(b.d))
          .slice(0, 6);
      return `${S.clubs.length > 1 ? `<button class="bouton bouton--surface pi-filtres" type="button" data-a="changerClub">${P('club')}<span class="bouton__nom">${esc(S.club.name)}</span></button>` : ''}<div class="colonnes pi-bureau"><div class="pi-bureau__principal">${
        ch.length
          ? ch
              .map(
                c =>
                  `<div class="pi-titre-ligne"><h2 class="pi-section">${esc(c.name)}</h2><button class="bouton-picto" type="button" data-a="reglerChamp" data-id="${esc(c.id)}" aria-label="Régler ${esc(c.name)}">${P('reglages')}</button></div><p class="t-petit t-second">${esc([c.sport, c.age, c.div, c.season].filter(Boolean).join(' · '))}</p>${
                    equipes(c.id).length
                      ? `<div class="liste">${equipes(c.id)
                          .map(t => {
                            const f = rencontres(t.id).filter(r => r.st === 'done'),
                              v = f.filter(r => score(r)[0] > score(r)[1]).length,
                              d = f.filter(r => score(r)[0] < score(r)[1]).length;
                            return `<button class="ligne" type="button" data-a="ouvrirEquipe" data-id="${esc(t.id)}">${PI.avatar(t.name)}<span class="ligne__textes"><span class="ligne__titre">${esc([t.name, t.gen].filter(Boolean).join(' · '))}</span><span class="ligne__detail">${esc([PI.pluriel((t.mem || []).length, 'joueur'), t.cap ? 'capitaine ' + adherent(t.cap) : ''].filter(Boolean).join(' · '))}</span></span>${f.length ? `<span class="etiquette etiquette--neutre">${v} V · ${d} D</span>` : ''}${P('droite', 'ligne__chevron')}</button>`;
                          })
                          .join('')}</div>`
                      : `<p class="t-corps t-second">Aucune équipe inscrite.</p>`
                  }`
              )
              .join('')
          : PI.etat('trophee', 'Aucun championnat', 'Ajoute une première équipe : son championnat se crée avec elle.')
      }</div><aside class="pi-bureau__cote"><h2 class="pi-section">Prochaines rencontres</h2>${pro.length ? `<div class="liste">${pro.map(r => ligneRencontre(r, true)).join('')}</div>` : '<p class="t-petit t-second">Rien de prévu.</p>'}</aside></div>`;
    }
  };
  PI.A.changerClub = () =>
    PI.panneau(
      'Choisir le club',
      `<div class="liste">${S.clubs.map(c => `<button class="ligne" type="button" data-a="poserClub" data-id="${esc(c.id)}" aria-pressed="${c === S.club}"><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span></span>${c === S.club ? P('cocher') : ''}</button>`).join('')}</div>`
    );
  PI.A.poserClub = async d => {
    PI.fermerPanneau();
    try {
      await charger(d.id);
      S.club = S.clubs.find(c => c.id === d.id);
    } catch (e) {
      PI.rate(e);
    }
    PI.redessiner();
  };
  const L = l => l.map(x => [String(x), String(x)]);
  const GENRES = L(['Hommes', 'Dames', 'Mixte']);
  const MATCHS = [
    '2 sets gagnants, super tie-break au 3e',
    '2 sets gagnants, 3e set classique',
    '1 set de 9 jeux',
    'Format court (sets de 4 jeux)',
    'Autre (voir le règlement)'
  ];
  PI.A.nouvelleEquipe = () => {
    const ch = tous('champ').filter(c => !c.arch);
    PI.panneau(
      'Ajouter une équipe',
      PI.form(
        PI.champ('name', 'Nom de l’équipe', '', { max: 60 }) +
          PI.choix('gen', 'Équipe', GENRES, 'Hommes') +
          PI.choix(
            'champ',
            'Championnat',
            ch.map(c => [c.id, c.name]).concat([['', 'Nouveau championnat']]),
            ch.length ? ch[0].id : ''
          ) +
          PI.champ('nouveau', 'Nom du nouveau championnat', '', { aide: 'Seulement pour un nouveau championnat.' }) +
          PI.choix('sport', 'Sport du nouveau championnat', L(['Tennis', 'Padel']), 'Padel')
      ),
      PI.pied('creerEquipe', 'Créer l’équipe')
    );
  };
  PI.A.creerEquipe = async () => {
    const o = PI.lire(),
      ops = [],
      id = neuf('eq');
    let champ = o.champ;
    if (!o.name) return PI.erreur('name', 'Donne un nom à l’équipe.');
    if (!champ) {
      if (!o.nouveau) return PI.erreur('nouveau', 'Donne un nom au championnat.');
      champ = neuf('c');
      ops.push({
        coll: 'champ',
        id: champ,
        op: 'put',
        data: {
          name: o.nouveau,
          sport: o.sport,
          age: 'Adultes',
          season: '',
          fmt: { s: o.sport === 'Padel' ? 0 : 4, d: o.sport === 'Padel' ? 3 : 1, match: MATCHS[0], pv: 3, pn: 2, pd: 1 }
        }
      });
    }
    ops.push({
      coll: 'group',
      id,
      op: 'put',
      data: {
        type: 'team',
        champ,
        name: o.name,
        gen: o.gen,
        sub: (un('champ', champ) || {}).div || '',
        cap: '',
        mem: [],
        roster: {}
      }
    });
    if (await faire(ops, 'Équipe créée', o.name)) {
      PI.fermerPanneau();
      PI.aller('equipe', id);
    }
  };
  PI.A.reglerChamp = d => {
    const c = un('champ', d.id),
      f = Object.assign({ s: 4, d: 1, match: MATCHS[0], pv: 3, pn: 2, pd: 1 }, c.fmt),
      n = L(Array.from({ length: 11 }, (_, i) => i));
    PI.panneau(
      c.name,
      PI.form(
        PI.champ('name', 'Nom', c.name) +
          `<div class="pi-deux">${PI.champ('div', 'Division', c.div, { max: 60 })}${PI.champ('season', 'Saison', c.season, { max: 40 })}</div>` +
          PI.choix('age', 'Catégorie', L(['Adultes', 'Jeunes', '+35', '+45', '+55']), c.age || 'Adultes') +
          `<div class="pi-deux">${PI.choix('s', 'Simples', n, String(f.s))}${PI.choix('d', 'Doubles', n, String(f.d))}</div>` +
          PI.choix('match', 'Format des matchs', L([...new Set([...MATCHS, f.match])]), f.match) +
          `<div class="pi-trois">${PI.choix('pv', 'Victoire', n, String(f.pv))}${PI.choix('pn', 'Nul', n, String(f.pn))}${PI.choix('pd', 'Défaite', n, String(f.pd))}</div>` +
          PI.champ('regle', 'Règlement, lu par les joueurs', c.regle, { long: true, lignes: 5 })
      ),
      PI.pied('garderChamp', 'Enregistrer', ` data-id="${esc(c.id)}"`) +
        `<button class="bouton bouton--discret bouton--plein" type="button" data-a="archiverChamp" data-id="${esc(c.id)}">Archiver ce championnat</button>`
    );
  };
  PI.A.garderChamp = async d => {
    const o = PI.lire();
    if (!o.name) return PI.erreur('name', 'Donne un nom au championnat.');
    const set = (k, v) => ({ p: [].concat(k), t: 'set', v });
    if (
      await faire(
        [
          {
            coll: 'champ',
            id: d.id,
            op: 'patch',
            patch: [
              ...['name', 'div', 'season', 'age', 'regle'].map(k => set(k, o[k])),
              set('fmt', { s: +o.s, d: +o.d, match: o.match, pv: +o.pv, pn: +o.pn, pd: +o.pd })
            ]
          }
        ],
        'Championnat enregistré',
        o.name
      )
    )
      PI.fermerPanneau();
  };
  PI.A.archiverChamp = async d => {
    const c = un('champ', d.id),
      p = patch => [{ coll: 'champ', id: d.id, op: 'patch', patch: [patch] }];
    if (
      await faire(
        p({ p: ['arch'], t: 'set', v: c.season || String(new Date().getFullYear()) }),
        'Championnat archivé',
        'Les résultats sont gardés',
        p({ p: ['arch'], t: 'unset' })
      )
    )
      PI.fermerPanneau();
  };

  /* ---------- l'équipe ---------- */
  PI.A.ouvrirEquipe = d => PI.aller('equipe', d.id);
  PI.A.ouvrirRencontre = d => PI.aller('rencontre', d.id);
  PI.ECRANS.equipe = {
    menu: 'championnats',
    parent: 'championnats',
    titre: id => {
      const t = un('group', id) || {};
      return [t.name || 'Équipe', (un('champ', t.champ) || {}).name || ''];
    },
    outils: id =>
      un('group', id)
        ? `<button class="bouton-picto" type="button" data-a="modifierEquipe" data-id="${esc(id)}" aria-label="Modifier l’équipe">${P('crayon')}</button>`
        : '',
    corps: id => {
      const att = attente();
      if (att) return att;
      const t = un('group', id);
      if (!t) return PI.etat('groupe', 'Équipe introuvable', '');
      const l = rencontres(id),
        mem = t.mem || [];
      return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal"><h2 class="pi-section">Rencontres</h2>${l.length ? `<div class="liste">${l.map(r => ligneRencontre(r)).join('')}</div>` : PI.etat('agenda', 'Aucune rencontre', 'Programme la première : l’équipe la voit aussitôt dans son agenda.')}<button class="bouton bouton--principal bouton--plein" type="button" data-a="nouvelleRencontre" data-id="${esc(id)}">${P('plus')}<span class="bouton__nom">Programmer une rencontre</span></button></div>
        <aside class="pi-bureau__cote"><h2 class="pi-section">Effectif · ${mem.length}</h2>${
          mem.length
            ? `<div class="liste">${mem
                .map(
                  k =>
                    `<button class="ligne" type="button" data-a="ficheEffectif" data-t="${esc(id)}" data-k="${esc(k)}">${PI.avatar(adherent(k))}<span class="ligne__textes"><span class="ligne__titre">${esc(adherent(k))}</span><span class="ligne__detail">${[(t.roster || {})[k] === 'R' ? 'Remplaçant' : 'Titulaire', t.cap === k ? 'capitaine' : ''].filter(Boolean).join(' · ')}</span></span>${P('droite', 'ligne__chevron')}</button>`
                )
                .join('')}</div>`
            : '<p class="t-petit t-second">Personne pour l’instant.</p>'
        }<button class="bouton bouton--surface bouton--plein" type="button" data-a="ajouterEffectif" data-id="${esc(id)}">${P('plus')}<span class="bouton__nom">Ajouter un joueur</span></button></aside></div>`;
    }
  };
  PI.A.modifierEquipe = d => {
    const t = un('group', d.id);
    PI.panneau(
      'Modifier l’équipe',
      PI.form(
        PI.champ('name', 'Nom de l’équipe', t.name, { max: 60 }) + PI.choix('gen', 'Équipe', GENRES, t.gen || 'Hommes')
      ),
      PI.pied('garderEquipe', 'Enregistrer', ` data-id="${esc(d.id)}"`) +
        `<button class="bouton bouton--discret bouton--plein" type="button" data-a="supprimerEquipe" data-id="${esc(d.id)}">Supprimer l’équipe</button>`
    );
  };
  PI.A.garderEquipe = async d => {
    const o = PI.lire();
    if (!o.name) return PI.erreur('name', 'Donne un nom à l’équipe.');
    if (
      await majEquipe(
        d.id,
        ['name', 'gen'].map(k => ({ p: [k], t: 'set', v: o[k] })),
        'Équipe enregistrée',
        o.name
      )
    )
      PI.fermerPanneau();
  };
  PI.A.supprimerEquipe = async d => {
    const g = S.items.get('group/' + d.id).data;
    if (rencontres(d.id).length)
      return window.Socle.message({
        etat: 'attention',
        titre: 'Cette équipe a des rencontres',
        detail: 'Supprime-les d’abord, ou archive le championnat.'
      });
    PI.fermerPanneau();
    if (
      await faire([{ coll: 'group', id: d.id, op: 'del' }], 'Équipe supprimée', g.name, [
        { coll: 'group', id: d.id, op: 'put', data: g }
      ])
    )
      PI.aller('championnats');
  };
  const majEquipe = (id, patch, titre, detail, inverse) =>
    faire(
      [{ coll: 'group', id, op: 'patch', patch }],
      titre,
      detail,
      inverse && [{ coll: 'group', id, op: 'patch', patch: inverse }]
    );
  PI.A.ficheEffectif = d => {
    const t = un('group', d.t),
      r = (t.roster || {})[d.k] === 'R',
      b = (a, n, x = '') =>
        `<button class="bouton bouton--surface bouton--plein" type="button" data-a="${a}" data-t="${esc(d.t)}" data-k="${esc(d.k)}"${x}>${n}</button>`;
    PI.panneau(
      adherent(d.k),
      '',
      (t.cap === d.k ? '' : b('nommerCapitaine', 'Nommer capitaine')) +
        b('changerRole', r ? 'Passer titulaire' : 'Passer remplaçant', ` data-v="${r ? 'T' : 'R'}"`) +
        b('retirerEffectif', 'Retirer de l’équipe'),
      t.name
    );
  };
  PI.A.nommerCapitaine = d => {
    PI.fermerPanneau();
    majEquipe(d.t, [{ p: ['cap'], t: 'set', v: d.k }], 'Capitaine choisi', adherent(d.k));
  };
  PI.A.changerRole = d => {
    PI.fermerPanneau();
    majEquipe(d.t, [{ p: ['roster', d.k], t: 'set', v: d.v }], d.v === 'R' ? 'Remplaçant' : 'Titulaire', adherent(d.k));
  };
  PI.A.retirerEffectif = d => {
    const t = un('group', d.t),
      role = (t.roster || {})[d.k] || 'T';
    PI.fermerPanneau();
    majEquipe(
      d.t,
      [
        { p: ['mem'], t: 'rm', v: d.k },
        { p: ['roster', d.k], t: 'unset' }
      ].concat(t.cap === d.k ? [{ p: ['cap'], t: 'set', v: '' }] : []),
      'Joueur retiré',
      adherent(d.k),
      [
        { p: ['mem'], t: 'add', v: d.k },
        { p: ['roster', d.k], t: 'set', v: role }
      ].concat(t.cap === d.k ? [{ p: ['cap'], t: 'set', v: d.k }] : [])
    );
  };
  const listeAdherents = id => {
    const dans = new Set((un('group', id) || {}).mem || []),
      q = PI.plat(S.q),
      l = tous('member')
        .filter(m => m.n && !dans.has(m.id) && (!q || PI.plat(m.n).includes(q)))
        .sort((a, b) => a.n.localeCompare(b.n, 'fr'))
        .slice(0, 15);
    return l.length
      ? `<div class="liste">${l.map(m => `<button class="ligne" type="button" data-a="mettreEffectif" data-t="${esc(id)}" data-k="${esc(m.id)}">${PI.avatar(m.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(m.n)}</span><span class="ligne__detail">${esc([m.pl ? 'Niveau ' + m.pl : '', m.r && m.r !== 'NC' ? m.r : '', m.lic ? 'Licence ' + m.lic : ''].filter(Boolean).join(' · '))}</span></span>${P('plus')}</button>`).join('')}</div>`
      : '<p class="t-corps t-second">Aucun adhérent à ce nom. Ajoute-le d’abord dans /Buvette.</p>';
  };
  PI.A.ajouterEffectif = d => {
    S.q = '';
    PI.panneau(
      'Ajouter un joueur',
      `<label class="recherche pi-recherche"><span class="lecteur">Rechercher un adhérent</span>${P('recherche')}<input type="search" placeholder="Rechercher un adhérent" data-recherche-adherent="${esc(d.id)}" autocomplete="off"></label><div data-adherents>${listeAdherents(d.id)}</div>`
    );
  };
  document.addEventListener('input', ev => {
    const id = ev.target.dataset && ev.target.dataset.rechercheAdherent;
    if (!id) return;
    S.q = ev.target.value;
    document.querySelector('[data-adherents]').innerHTML = listeAdherents(id);
  });
  PI.A.mettreEffectif = async d => {
    const ok = await majEquipe(
      d.t,
      [
        { p: ['mem'], t: 'add', v: d.k },
        { p: ['roster', d.k], t: 'set', v: 'T' }
      ],
      'Joueur ajouté',
      adherent(d.k)
    );
    const z = document.querySelector('[data-adherents]');
    if (ok && z) z.innerHTML = listeAdherents(d.t);
  };
  const HEURES = L(Array.from({ length: 31 }, (_, i) => `${7 + Math.floor(i / 2)} h${i % 2 ? ' 30' : ''}`));
  PI.A.nouvelleRencontre = d => formRencontre({ tid: d.id });
  PI.A.modifierRencontre = d => formRencontre(un('rec', d.id));
  const formRencontre = r =>
    PI.panneau(
      r.id ? 'Modifier la rencontre' : 'Nouvelle rencontre',
      PI.form(
        PI.champ('opp', 'Club adverse', r.opp) +
          PI.champ('comp', 'Journée', r.comp, { max: 60 }) +
          `<div class="pi-deux">${PI.champ('d', 'Jour', r.d, { type: 'date' })}${PI.choix('h', 'Heure', HEURES, r.h || '14 h')}</div>` +
          PI.choix(
            'dom',
            'Où',
            [
              ['1', 'À domicile'],
              ['', 'À l’extérieur']
            ],
            r.id && !chezNous(r) ? '' : '1'
          ) +
          PI.champ('lieu', 'Adresse', r.lieu, { max: 160 })
      ),
      PI.pied(
        'garderRencontre',
        r.id ? 'Enregistrer' : 'Programmer',
        ` data-id="${esc(r.id || '')}" data-t="${esc(r.tid)}"`
      )
    );
  PI.A.garderRencontre = async d => {
    const o = PI.lire();
    if (!o.opp) return PI.erreur('opp', 'Écris le club adverse.');
    if (!o.d) return PI.erreur('d', 'Choisis le jour.');
    const dom = !!o.dom,
      x = {
        opp: o.opp,
        comp: o.comp,
        d: o.d,
        h: o.h,
        dom,
        lieu: o.lieu,
        when: `${PI.jourCourt(o.d).toLowerCase()} · ${o.h} · ${dom ? 'à domicile' : "à l'extérieur"}`
      },
      id = d.id || neuf('r'),
      op = d.id
        ? { coll: 'rec', id, op: 'patch', patch: Object.entries(x).map(([k, v]) => ({ p: [k], t: 'set', v })) }
        : {
            coll: 'rec',
            id,
            op: 'put',
            data: Object.assign({ tid: d.t, st: 'soon', lineup: {}, conv: {}, ms: [] }, x)
          };
    if (await faire([op], d.id ? 'Rencontre modifiée' : 'Rencontre programmée', 'L’équipe la voit dans son agenda')) {
      PI.fermerPanneau();
      PI.aller('rencontre', id);
    }
  };

  /* ---------- la rencontre ---------- */
  const lignesMatchs = c => {
    const f = Object.assign({ s: 4, d: 1 }, c && c.fmt);
    return Array.from({ length: +f.s }, (_, i) => ['Simple ' + (i + 1), 1]).concat(
      Array.from({ length: +f.d }, (_, i) => ['Double ' + (i + 1), 2])
    );
  };
  const REPONSES = { ok: ['reussi', 'Présent'], no: ['erreur', 'Absent'], wait: ['neutre', 'Sans réponse'] };
  PI.ECRANS.rencontre = {
    menu: 'championnats',
    parent: 'championnats',
    titre: id => {
      const r = un('rec', id) || {};
      return [
        r.opp ? 'Contre ' + r.opp : 'Rencontre',
        [(un('group', r.tid) || {}).name, r.d ? PI.jourCourt(r.d) : '', r.h].filter(Boolean).join(' · ')
      ];
    },
    corps: id => {
      const att = attente();
      if (att) return att;
      const r = un('rec', id),
        t = r && un('group', r.tid);
      if (!t) return PI.etat('agenda', 'Rencontre introuvable', '');
      const lu = r.lineup || {},
        conv = r.conv || {},
        [a, b] = score(r),
        ms = r.ms || [];
      return `<div class="colonnes pi-bureau"><div class="pi-bureau__principal"><h2 class="pi-section">Résultats · ${a} – ${b}</h2><div class="liste">${lignesMatchs(
        un('champ', t.champ)
      )
        .map(([l]) => {
          const m = ms.find(x => x.l === l),
            nous = m ? [].concat(m.a).filter(Boolean).map(adherent).join(' et ') : '';
          return `<button class="ligne" type="button" data-a="saisirMatchChamp" data-id="${esc(id)}" data-l="${esc(l)}"><span class="ligne__textes"><span class="ligne__titre">${esc(l)}</span><span class="ligne__detail">${esc(m ? [nous, (m.b || []).filter(Boolean).join(' et ')].filter(Boolean).join(' contre ') : 'À remplir')}${m && m.sets && m.sets.length ? ' · ' + esc(m.sets.map(s => s.join('-')).join(' ')) : ''}</span></span>${m && m.st === 'done' ? `<span class="etiquette etiquette--${m.w === 0 ? 'reussi">Gagné' : 'erreur">Perdu'}</span>` : P('droite', 'ligne__chevron')}</button>`;
        })
        .join(
          ''
        )}</div></div><aside class="pi-bureau__cote"><h2 class="pi-section">Convocations · ${Object.keys(lu).length}</h2>${
        (t.mem || []).length
          ? `<div class="liste">${t.mem
              .map(k => {
                const e = lu[k] ? REPONSES[conv[k]] || REPONSES.wait : null;
                return `<button class="ligne" type="button" data-a="convoquerChamp" data-id="${esc(id)}" data-k="${esc(k)}">${PI.avatar(adherent(k))}<span class="ligne__textes"><span class="ligne__titre">${esc(adherent(k))}</span><span class="ligne__detail">${lu[k] ? (lu[k] === 'R' ? 'Remplaçant' : 'Titulaire') : 'Pas convoqué'}</span></span>${e ? `<span class="etiquette etiquette--${e[0]}">${e[1]}</span>` : ''}</button>`;
              })
              .join('')}</div>`
          : '<p class="t-petit t-second">Ajoute d’abord des joueurs à l’équipe.</p>'
      }<button class="bouton bouton--surface bouton--plein" type="button" data-a="modifierRencontre" data-id="${esc(id)}">${P('crayon')}<span class="bouton__nom">Modifier la rencontre</span></button><button class="bouton bouton--discret bouton--plein" type="button" data-a="supprimerRencontre" data-id="${esc(id)}">Supprimer la rencontre</button></aside></div>`;
    }
  };
  PI.A.convoquerChamp = d => {
    const v = (un('rec', d.id).lineup || {})[d.k] || '';
    PI.panneau(
      adherent(d.k),
      `<p class="t-petit t-second">Un joueur convoqué est prévenu dans /Buvette et répond présent ou absent.</p><div class="liste">${[
        ['T', 'Convoquer comme titulaire'],
        ['R', 'Convoquer comme remplaçant'],
        ['', 'Ne pas convoquer']
      ]
        .map(
          ([x, n]) =>
            `<button class="ligne" type="button" data-a="poserConvocChamp" data-id="${esc(d.id)}" data-k="${esc(d.k)}" data-v="${x}" aria-pressed="${x === v}"><span class="ligne__textes"><span class="ligne__titre">${n}</span></span>${x === v ? P('cocher') : ''}</button>`
        )
        .join('')}</div>`
    );
  };
  PI.A.poserConvocChamp = d => {
    const conv = (un('rec', d.id).conv || {})[d.k];
    PI.fermerPanneau();
    faire(
      [
        {
          coll: 'rec',
          id: d.id,
          op: 'patch',
          patch: d.v
            ? [
                { p: ['lineup', d.k], t: 'set', v: d.v },
                { p: ['conv', d.k], t: 'set', v: conv || 'wait' }
              ]
            : [
                { p: ['lineup', d.k], t: 'unset' },
                { p: ['conv', d.k], t: 'unset' }
              ]
        }
      ],
      d.v ? 'Joueur convoqué' : 'Convocation retirée',
      adherent(d.k)
    );
  };
  PI.A.saisirMatchChamp = d => {
    const r = un('rec', d.id),
      m = (r.ms || []).find(x => x.l === d.l) || {},
      nous = [].concat(m.a || []),
      conv = Object.keys(r.lineup || {}),
      l = [['', 'À choisir']].concat([...new Set(conv.concat(nous.filter(Boolean)))].map(k => [k, adherent(k)]));
    PI.panneau(
      d.l,
      PI.form(
        PI.choix('a1', 'Notre joueur', l, nous[0] || '') +
          (/^Double/.test(d.l) ? PI.choix('a2', 'Son partenaire', l, nous[1] || '') : '') +
          PI.champ('b', 'Adversaire', (m.b || []).join(' et ')) +
          PI.champ('sets', 'Score, de notre côté', (m.sets || []).map(s => s.join('-')).join(' '), {
            aide: 'Exemple : 6-3 4-6 10-7'
          }) +
          PI.choix(
            'w',
            'Résultat',
            [
              ['', 'Pas encore joué'],
              ['0', 'Gagné'],
              ['1', 'Perdu']
            ],
            m.st === 'done' ? String(m.w) : ''
          )
      ),
      PI.pied('garderMatchChamp', 'Enregistrer', ` data-id="${esc(d.id)}" data-l="${esc(d.l)}"`)
    );
  };
  PI.A.garderMatchChamp = async d => {
    const o = PI.lire(),
      r = un('rec', d.id),
      lignes = lignesMatchs(un('champ', (un('group', r.tid) || {}).champ)).map(x => x[0]),
      sets = o.sets
        .split(/\s+/)
        .filter(Boolean)
        .map(x => x.split(/[-/]/).map(Number));
    if (sets.some(x => x.length !== 2 || x.some(isNaN))) return PI.erreur('sets', 'Écris les sets comme 6-3 4-6 10-7.');
    if (o.a2 && o.a2 === o.a1)
      return window.Socle.message({ etat: 'attention', titre: 'Choisis deux joueurs différents' });
    const m = Object.assign(
        { l: d.l, a: o.a2 ? [o.a1, o.a2] : o.a1, b: [o.b], sets },
        o.w === '' ? { st: 'soon' } : { st: 'done', w: +o.w }
      ),
      ms = (r.ms || [])
        .filter(x => x.l !== d.l)
        .concat(o.a1 || o.w !== '' ? [m] : [])
        .sort((a, b) => lignes.indexOf(a.l) - lignes.indexOf(b.l)),
      fini = lignes.every(l => ms.some(x => x.l === l && x.st === 'done'));
    if (
      await faire(
        [
          {
            coll: 'rec',
            id: d.id,
            op: 'patch',
            patch: [
              { p: ['ms'], t: 'set', v: ms },
              { p: ['st'], t: 'set', v: fini ? 'done' : 'soon' }
            ]
          }
        ],
        'Match enregistré',
        fini ? 'La rencontre est terminée' : d.l
      )
    )
      PI.fermerPanneau();
  };
  PI.A.supprimerRencontre = async d => {
    const i = S.items.get('rec/' + d.id),
      t = i.data.tid;
    if (
      await PI.confirmer({
        titre: 'Supprimer cette rencontre ?',
        texte: 'Les convocations et les résultats partent avec elle.',
        oui: 'Supprimer',
        danger: true
      })
    )
      if (
        await faire([{ coll: 'rec', id: d.id, op: 'del' }], 'Rencontre supprimée', '', [
          { coll: 'rec', id: d.id, op: 'put', data: i.data }
        ])
      )
        PI.aller('equipe', t);
  };
})();
