/* Nouvelle /Buvette — buvette/gerer.js : Gérer le club (bureau). Adhérents, publications, bar, commissions, partenaires,
   formulaires, infos, saison. Même structure que Moi : un index, une page par rubrique. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    R = window.Reglages,
    esc = BV.esc,
    t = BV.t;

  /* ---------- ce qui attend le bureau ---------- */
  const saison = () => M.conf().season;
  const demandes = () => D.liste('member').filter(m => m.n && m.req && +m.req !== 0 && m.valid !== saison());
  const signales = () => D.liste('report').filter(r => !r.ok);
  const commandes = () => D.liste('order').filter(o => o.st === 'ok' && o.date >= BV.auj());
  BV.aGerer = () => (M.bureau() ? demandes().length + signales().length : 0);

  /* ---------- adhérents ---------- */
  const ROLES = [
      ['mem', 'Adhérent'],
      ['president', 'Président'],
      ['gerant', 'Gérant'],
      ['tresorier', 'Trésorier'],
      ['secretaire', 'Secrétaire'],
      ['bureau', 'Bureau'],
      ['bureauens', 'Bureau et enseignant'],
      ['coach', 'Enseignant'],
      ['animateur', 'Animateur']
    ],
    NOMS = { mem: 'Adhérent', bureau: 'Bureau', coach: 'Enseignant', anim: 'Animateur' };
  const adherents = () => {
    const d = demandes(),
      q = BV.plat(BV.F.gererAdh),
      l = M.adherents().filter(m => !q || BV.plat(M.nom(m.id)).includes(q)),
      lien = D.code ? `${location.origin}/club/acces.html?app=buvette&code=${encodeURIComponent(D.code)}` : '';
    return `${d.length ? R.bloc(`${BV.pluriel(d.length, 'demande')}`, `<div class="liste">${d.map(m => `<div class="ligne bv-demande">${BV.visage(m.id)}<span class="ligne__textes"><span class="ligne__titre">${esc(BV.net(m.n))}</span><span class="ligne__detail">${t(m.via ? 'Par ' + m.via : 'Demande à rejoindre le club')}</span></span><span class="bv-boutons">${BV.bouton('Accepter', 'adhOui', { id: m.id })}${BV.bouton('Refuser', 'adhNon', { id: m.id, genre: 'discret' })}</span></div>`).join('')}</div>`) : ''}
      ${R.bloc('Inviter', `<div class="carte pile"><p class="t-corps">Donne ce code aux adhérents : <b class="bv-code">${esc(D.code || (D.mode === 'demo' ? 'PINS42' : ''))}</b></p>${BV.bouton('Partager l’invitation', 'inviter', { picto: 'partager', attr: ` data-url="${esc(lien)}"` })}</div>`)}
      ${R.bloc(
        'Tous les adhérents',
        `${BV.recherche('gererAdh', 'Chercher un adhérent')}${window.Repertoire.html(
          l.map(m => ({
            nom: M.nom(m.id),
            html: BV.ligne({
              a: 'gererAdh',
              id: m.id,
              avant: BV.visage(m.id),
              titre: M.nom(m.id),
              detail: NOMS[M.roleDe(m.id)] || '',
              plus: BV.etiquettesDe(m.id, 2),
              chevron: false,
              fin: m.valid !== saison() && M.roleDe(m.id) === 'mem' ? BV.etiquette('attention', 'À valider') : ''
            })
          })),
          { lettres: true }
        )}`
      )}
      ${BV.bouton('Exporter la liste', 'exporterAdh', { picto: 'telecharger' })}`;
  };
  BV.A.adhOui = d => {
    D.modifier('member', d.id, m => Object.assign(m, { valid: saison(), req: 0 }));
    BV.dire('Adhésion validée', `${M.nom(d.id)} a accès au club.`);
  };
  BV.A.adhNon = async d => {
    if (
      !(await BV.confirmer({
        titre: `Refuser ${M.nom(d.id)} ?`,
        texte: 'Sa demande est retirée du club.',
        oui: 'Refuser',
        non: 'Annuler',
        danger: true
      }))
    )
      return;
    retirer(d.id);
  };
  async function retirer(k) {
    try {
      if (D.mode === 'live') {
        await D.duClub('remove', { key: k });
        await D.synchroniser(true);
      } else D.supprimer('member', k);
      BV.fermerPanneau();
      BV.dire('Retiré du club');
    } catch (e) {
      BV.dire('Pas retiré', e.message, 'erreur');
    }
  }
  BV.A.inviter = d =>
    BV.partager('Rejoins ' + M.nomClub(), d.url || location.origin, `Le code du club : ${D.code || 'PINS42'}`);
  BV.A.gererAdh = d => {
    const m = M.fiche(d.id),
      ok = m.valid === saison();
    BV.feuille(M.nom(d.id), {
      nom: 'gererAdh',
      id: d.id,
      bouton: 'Enregistrer',
      sous: NOMS[M.roleDe(d.id)],
      autres:
        d.id === D.moi ? '' : BV.bouton('Retirer du club', 'retirerAdh', { id: d.id, genre: 'danger', plein: true }),
      corps: `${BV.inter('valid', 'Adhésion validée pour la saison', ok, 'cocher')}${d.id === D.moi ? '' : BV.choix('role', 'Rôle', [['', 'Garder : ' + (NOMS[M.roleDe(d.id)] || 'Adhérent')], ...ROLES], '')}${BV.champsNiveau(m)}${BV.choixEtiquettes(d.id)}`
    });
  };
  BV.envoi('gererAdh', async (v, f) => {
    const k = f.dataset.id;
    D.modifier('member', k, m => {
      if (v.valid && m.valid !== saison()) Object.assign(m, { valid: saison(), req: 0 });
      if (!v.valid && m.valid === saison()) m.valid = '';
      m.r = v.r;
      if (v.pl) m.pl = +v.pl;
      else delete m.pl;
      if (v.tags) BV.poserEtiquettes(m, v.tags);
    });
    if (v.role && D.mode === 'live') {
      await D.duClub('role', { key: k, role: v.role });
      await D.synchroniser(true);
    } else if (v.role)
      D.roles[k] =
        {
          president: 'bureau',
          gerant: 'bureau',
          tresorier: 'bureau',
          secretaire: 'bureau',
          bureauens: 'bureau',
          animateur: 'anim'
        }[v.role] || v.role;
    BV.dire('Adhérent enregistré');
  });
  BV.A.retirerAdh = async d => {
    if (
      await BV.confirmer({
        titre: `Retirer ${M.nom(d.id)} du club ?`,
        texte: 'Il n’a plus accès au club. Son compte /RAM reste ouvert.',
        oui: 'Retirer',
        danger: true
      })
    )
      retirer(d.id);
  };
  BV.A.exporterAdh = () =>
    BV.csv('adherents', [
      ['Nom', 'Rôle', 'Étiquettes', 'Padel', 'Tennis', 'Licence', 'Adhésion'],
      ...M.adherents().map(m => [
        M.nom(m.id),
        NOMS[M.roleDe(m.id)] || '',
        M.etiquettesDe(m.id)
          .map(x => x.nom)
          .join(', '),
        m.pl || '',
        m.r || '',
        BV.net(m.lic),
        m.valid === saison() ? 'Validée' : 'À valider'
      ])
    ]);

  /* ---------- publications ---------- */
  const publications = () => {
    const s = signales(),
      j = D.liste('journal')
        .sort((a, b) => (b.at || 0) - (a.at || 0))
        .slice(0, 30);
    return `${R.bloc('Signalements', s.length ? s.map(r => `<article class="carte pile"><p class="t-corps">« ${t(r.excerpt)} »</p>${r.motif ? `<p class="t-petit">${t(r.motif)}</p>` : ''}<p class="t-petit t-second">${esc(M.nom(r.author))} · signalé par ${esc(M.nom(r.by))}</p><div class="bv-boutons">${BV.bouton('Supprimer', 'signalOter', { id: r.id, genre: 'danger' })}${BV.bouton('Garder', 'signalGarder', { id: r.id })}</div></article>`).join('') : '<p class="t-corps t-second">Rien à regarder.</p>')}${R.bloc('Publier au nom du club', BV.liste([BV.ligne({ a: 'nouvellePub', picto: 'agenda', titre: 'Annonce ou événement', attr: ' data-v="annonce"' }), BV.ligne({ a: 'ecrireActu', picto: 'document', titre: 'Actu du club' }), BV.ligne({ a: 'pubPartenaires', picto: 'etoile', titre: 'Mettre les partenaires en avant', detail: 'Une publication sur le mur' }), BV.ligne({ a: 'pubLien', picto: 'lien', titre: 'Un lien à suivre', detail: 'Boutique, inscription, site' })]))}${j.length ? R.bloc('Journal', BV.liste(j.map(x => BV.ligne({ picto: 'horloge', titre: BV.net(x.txt || x.x || x.act) || 'Action', detail: `${x.by ? M.nom(x.by) + ' · ' : ''}${BV.depuis(x.at)}` })))) : ''}`;
  };
  BV.A.signalOter = async d => {
    const r = D.get('report', d.id);
    if (
      !(await BV.confirmer({
        titre: 'Supprimer ce contenu ?',
        texte: 'Il disparaît pour tout le club.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    if (r.kind === 'post') D.supprimer('post', r.post || r.pid);
    else if (r.msg) D.supprimer('msg', r.msg);
    D.supprimer('report', d.id);
    BV.dire('Contenu supprimé');
  };
  BV.A.signalGarder = d => {
    D.supprimer('report', d.id);
    BV.dire('Signalement classé');
  };
  BV.A.pubPartenaires = () => {
    const l = D.liste('partner');
    if (!l.length) return BV.dire('Pas encore de partenaire', 'Ajoute-les dans Partenaires.', 'info');
    BV.creerPub({ kind: 'ad', by: 'club', wr: D.moi, title: 'Nos partenaires', partners: l.map(x => x.id) });
    BV.dire('Publié sur le mur');
  };
  BV.A.pubLien = () =>
    BV.feuille('Un lien à suivre', {
      nom: 'pubLien',
      bouton: 'Publier',
      corps: `${BV.champ('title', 'Titre', '', { requis: true, max: 120 })}${BV.champ('body', 'Texte', '', { long: true })}${BV.champ('url', 'Adresse du lien', '', { requis: true })}${BV.champ('label', 'Texte du bouton', 'Ouvrir', { max: 30 })}`
    });
  BV.envoi('pubLien', v => {
    const url = BV.lienSur(v.url);
    if (!url) throw new Error('Cette adresse n’est pas un lien.');
    BV.creerPub({
      kind: 'cta',
      by: 'club',
      wr: D.moi,
      title: BV.sur(v.title),
      body: BV.sur(v.body),
      url,
      label: BV.sur(v.label)
    });
    BV.dire('Publié');
  });

  /* ---------- bar ---------- */
  const bar = () => {
    const c = commandes(),
      jours = [...new Set(c.map(o => o.date))].sort(),
      bons = D.liste('redeem').filter(r => r.st === 'ok'),
      carte = D.liste('bar'),
      v = R.valeurs('bar', { on: M.active('bar'), barCut: String(M.info().barCut ?? 20) });
    return `${
      jours
        .map(d =>
          R.bloc(
            BV.quand(d),
            `<div class="liste">${c
              .filter(o => o.date === d)
              .sort((a, b) => a.moment.localeCompare(b.moment))
              .map(
                o =>
                  `<div class="ligne">${BV.visage(o.by, 32)}<span class="ligne__textes"><span class="ligne__titre">${o.qty > 1 ? o.qty + ' × ' : ''}${t(o.name)}</span><span class="ligne__detail">${esc([M.nom(o.by), o.moment === 'soir' ? 'Soir' : 'Midi', BV.net(o.note)].filter(Boolean).join(' · '))}</span></span>${BV.bouton('Servi', 'servir', { id: o.id, picto: 'cocher' })}</div>`
              )
              .join('')}</div>`
          )
        )
        .join('') || R.bloc('Commandes', '<p class="t-corps t-second">Aucun repas réservé.</p>')
    }
      ${bons.length ? R.bloc('Bons à remettre', BV.liste(bons.map(r => BV.ligne({ avant: BV.visage(r.by, 32), titre: BV.net(r.name), detail: M.nom(r.by), fin: BV.bouton('Remis', 'remettre', { id: r.id }) })))) : ''}
      ${R.bloc('La carte', `${BV.liste(carte.map(b => BV.ligne({ a: 'produit', id: b.id, picto: 'bar', titre: BV.net(b.name), detail: [b.cat, BV.net(b.price), +b.pts ? b.pts + ' points' : ''].filter(Boolean).join(' · '), fin: b.on === false ? BV.etiquette('neutre', 'Masqué') : b.resa ? BV.etiquette('info', 'Réservable') : '' }))) || '<p class="t-petit t-second">La carte est vide.</p>'}${BV.bouton('Ajouter un produit', 'produit', { picto: 'plus' })}`)}
      <form class="reglages" data-garde="bar">${R.bloc(
        'Réglages',
        `<div class="reglages__groupe">${BV.inter('on', 'Montrer le bar aux adhérents', v.on)}</div>${BV.choix(
          'barCut',
          'Réserver jusqu’à la veille à',
          Array.from({ length: 24 }, (x, h) => [String(h), h + ' h']),
          v.barCut
        )}`
      )}${R.barre('bar')}</form>`;
  };
  R.garder('bar', v => {
    ecrireInfo(i => {
      i.barCut = +v.barCut;
      i.mods = Object.assign({}, i.mods, { bar: v.on });
    });
    return { titre: 'Réglages du bar enregistrés' };
  });
  const ecrireInfo = f => D.modifier('conf', 'main', c => f((c.info = c.info || {}), c));
  BV.A.servir = d => {
    D.modifier('order', d.id, o => (o.st = 'servi'));
    BV.dire('Servi');
  };
  BV.A.remettre = d => {
    D.modifier('redeem', d.id, r => (r.st = 'remis'));
    BV.dire('Bon remis');
  };
  BV.A.produit = d => {
    const b = (d.id && D.get('bar', d.id)) || { moments: ['midi', 'soir'], resa: true, on: true };
    BV.feuille(d.id ? 'Modifier le produit' : 'Ajouter un produit', {
      nom: 'produit',
      id: d.id || '',
      bouton: d.id ? 'Enregistrer' : 'Ajouter',
      autres: d.id ? BV.bouton('Supprimer', 'produitOter', { id: d.id, genre: 'danger', plein: true }) : '',
      corps: `${BV.champ('name', 'Nom', BV.net(b.name), { requis: true, max: 60 })}<div class="bv-champs-2">${BV.choix(
        'cat',
        'Sorte',
        ['Plat', 'Formule', 'Dessert', 'Boisson', 'Snack'].map(x => [x, x]),
        b.cat || 'Plat'
      )}${BV.champ('price', 'Prix (6 €)', BV.net(b.price), { max: 12 })}</div>${BV.champ('desc', 'Détail', BV.net(b.desc), { max: 140 })}${BV.champ('pts', 'Points pour l’échanger (0 : non)', b.pts || '', { mode: 'numeric', max: 5 })}${BV.inter('on', 'Sur la carte', b.on !== false)}${BV.inter('resa', 'Réservable la veille', !!b.resa)}${BV.inter('midi', 'Le midi', (b.moments || []).includes('midi'))}${BV.inter('soir', 'Le soir', (b.moments || []).includes('soir'))}${BV.fichier('photo', b.img ? 'Changer la photo' : 'Ajouter une photo')}`
    });
  };
  BV.envoi('produit', async (v, f) => {
    const img = await BV.envoyerMedia(BV.fichierDe(f, 'photo'), { large: 700, haut: 700 });
    D.modifier('bar', f.dataset.id || BV.nouvelId('b'), b =>
      Object.assign(
        b,
        {
          name: BV.sur(v.name),
          cat: v.cat,
          price: BV.sur(/^\d+([.,]\d+)?$/.test(v.price) ? v.price + ' €' : v.price),
          desc: BV.sur(v.desc),
          pts: +v.pts || 0,
          on: v.on,
          resa: v.resa,
          moments: ['midi', 'soir'].filter(x => v[x])
        },
        img ? { img } : {}
      )
    );
    BV.dire('Produit enregistré');
  });
  BV.A.produitOter = async d => {
    if (
      !(await BV.confirmer({
        titre: 'Supprimer ce produit ?',
        texte: 'Les repas déjà réservés sont gardés.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    D.supprimer('bar', d.id);
    BV.fermerPanneau();
  };

  /* ---------- commissions, partenaires, formulaires ---------- */
  const commissions = () =>
    `${
      BV.liste(
        D.liste('comm')
          .filter(c => !c.arch)
          .map(c =>
            BV.ligne({
              a: 'commission',
              id: c.id,
              picto: 'groupe',
              titre: BV.net(c.name),
              detail: `${BV.pluriel((c.mem || []).length, 'membre')} · ${c.resp ? M.nom(c.resp) : 'sans responsable'}`,
              fin: (c.req || []).length ? `<span class="nombre">${c.req.length}</span>` : ''
            })
          )
      ) || BV.etat('groupe', 'Pas encore de commission', 'Crée la première : animations, jeunes, travaux…')
    }${BV.bouton('Créer une commission', 'commission', { picto: 'plus' })}`;
  BV.A.commission = d => {
    const c = (d.id && D.get('comm', d.id)) || {};
    BV.feuille(d.id ? 'Modifier la commission' : 'Créer une commission', {
      nom: 'commission',
      id: d.id || '',
      bouton: d.id ? 'Enregistrer' : 'Créer',
      autres: d.id
        ? `<a class="bouton bouton--surface bouton--plein" href="#/commission/${esc(d.id)}" data-fermer><span class="bouton__nom">Ouvrir sa page</span></a>` +
          BV.bouton('Supprimer', 'commissionOter', { id: d.id, genre: 'danger', plein: true })
        : '',
      corps: `${BV.champ('name', 'Nom', BV.net(c.name), { requis: true, max: 60 })}${BV.champ('desc', 'Son rôle', BV.net(c.desc), { long: true, max: 300 })}${BV.choix(
        'resp',
        'Responsable',
        M.adherents().map(m => [m.id, M.nom(m.id)]),
        c.resp || D.moi
      )}`
    });
  };
  BV.envoi('commission', (v, f) => {
    D.modifier('comm', f.dataset.id || BV.nouvelId('cm'), c => {
      Object.assign(c, { name: BV.sur(v.name), desc: BV.sur(v.desc), resp: v.resp, req: c.req || [] });
      c.mem = [...new Set((c.mem || []).concat(v.resp))];
    });
    BV.dire('Commission enregistrée');
  });
  BV.A.commissionOter = async d => {
    if (!(await BV.confirmer({ titre: 'Supprimer cette commission ?', oui: 'Supprimer', danger: true }))) return;
    D.supprimer('comm', d.id);
    BV.fermerPanneau();
  };
  const partenaires = () =>
    `${BV.liste(D.liste('partner').map(x => BV.ligne({ a: 'partenaire', id: x.id, avant: BV.image(x.logo) ? `<img class="bv-logo-partenaire" src="${esc(BV.image(x.logo))}" alt="">` : '', picto: 'etoile', titre: BV.net(x.name), detail: BV.net(x.desc) }))) || BV.etat('club', 'Pas encore de partenaire', 'Ajoute ceux qui soutiennent le club.')}${BV.bouton('Ajouter un partenaire', 'partenaire', { picto: 'plus' })}`;
  BV.A.partenaire = d => {
    const x = (d.id && D.get('partner', d.id)) || {};
    BV.feuille(d.id ? 'Modifier le partenaire' : 'Ajouter un partenaire', {
      nom: 'partenaire',
      id: d.id || '',
      bouton: d.id ? 'Enregistrer' : 'Ajouter',
      autres: d.id ? BV.bouton('Supprimer', 'partenaireOter', { id: d.id, genre: 'danger', plein: true }) : '',
      corps: `${BV.champ('name', 'Nom', BV.net(x.name), { requis: true, max: 80 })}${BV.champ('desc', 'Son offre aux adhérents', BV.net(x.desc), { long: true, max: 240 })}${BV.champ('url', 'Site', BV.net(x.url))}<div class="bv-champs-2">${BV.champ('tel', 'Téléphone', BV.net(x.tel), { type: 'tel' })}${BV.champ('mail', 'E-mail', BV.net(x.mail), { type: 'email' })}</div>${BV.fichier('logo', x.logo ? 'Changer le logo' : 'Ajouter le logo')}`
    });
  };
  BV.envoi('partenaire', async (v, f) => {
    if (v.url && !BV.lienSur(v.url)) throw new Error('L’adresse du site n’est pas un lien.');
    const logo = await BV.envoyerMedia(BV.fichierDe(f, 'logo'), { large: 500, haut: 300, type: 'image/png' });
    D.modifier('partner', f.dataset.id || BV.nouvelId('pa'), x =>
      Object.assign(
        x,
        {
          name: BV.sur(v.name),
          desc: BV.sur(v.desc),
          url: BV.lienSur(v.url),
          tel: BV.sur(v.tel),
          mail: BV.sur(v.mail)
        },
        logo ? { logo } : {}
      )
    );
    BV.dire('Partenaire enregistré');
  });
  BV.A.partenaireOter = async d => {
    if (!(await BV.confirmer({ titre: 'Supprimer ce partenaire ?', oui: 'Supprimer', danger: true }))) return;
    D.supprimer('partner', d.id);
    BV.fermerPanneau();
  };
  const formulaires = () => {
    const l = D.liste('form').sort((a, b) => (b.at || 0) - (a.at || 0));
    return `${
      l
        .map(f => {
          const n = D.liste('rep').filter(r => r.f === f.id).length;
          return `<article class="carte pile"><div class="bv-bloc__tete"><span class="ligne__textes"><span class="ligne__titre">${t(f.title)}</span><span class="ligne__detail">${BV.pluriel(n, 'réponse')}${f.fin ? ' · jusqu’au ' + esc(BV.jourCourt(f.fin).toLowerCase()) : ''}</span></span>${f.clos ? BV.etiquette('neutre', 'Fermé') : BV.etiquette('reussi', 'Ouvert')}</div><div class="bv-boutons"><a class="bouton bouton--surface" href="#/reponses/${esc(f.id)}"><span class="bouton__nom">Réponses</span></a>${n ? '' : BV.bouton('Modifier', 'creerForm', { id: f.id })}${BV.bouton(f.clos ? 'Rouvrir' : 'Fermer', 'fermerForm', { id: f.id, genre: 'discret' })}</div></article>`;
        })
        .join('') ||
      BV.etat('document', 'Pas encore de formulaire', 'Inscriptions, sondages longs, avis : crée le premier.')
    }${BV.bouton('Créer un formulaire', 'creerForm', { picto: 'plus' })}`;
  };

  /* ---------- infos du club ---------- */
  const CHAMPS = [
    ['addr', 'Adresse'],
    ['house', 'Horaires'],
    ['secr', 'Secrétariat'],
    ['tel', 'Téléphone'],
    ['mail', 'E-mail'],
    ['courts', 'Terrains de tennis'],
    ['pistes', 'Pistes de padel'],
    ['book', 'Lien pour réserver un terrain'],
    ['pay', 'Lien pour payer la cotisation'],
    ['shop', 'Boutique du club']
  ];
  const infos = () => {
    const c = M.conf(),
      i = M.info(),
      d = { name: BV.net(c.name), short: BV.net(c.short) };
    CHAMPS.forEach(([k]) => (d[k] = BV.net(i[k])));
    const v = R.valeurs('infosClub', d),
      tarifs = c.form || [];
    return `<div class="carte bv-identite">${BV.visage('club', 72)}<label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">Changer le logo</span><input type="file" accept="image/*" data-logo-club></label></div><form class="reglages" data-garde="infosClub" autocomplete="off"><div class="carte pile">${BV.champ('name', 'Nom du club', v.name, { requis: true, max: 80 })}${BV.champ('short', 'Nom court', v.short, { max: 20 })}${CHAMPS.map(([k, n]) => BV.champ(k, n, v[k], { max: 240 })).join('')}</div>${R.barre('infosClub')}</form>${R.bloc('Tarifs', `${BV.liste(tarifs.map(([n, de, p], j) => BV.ligne({ a: 'tarif', id: String(j), titre: BV.net(n), detail: BV.net(de), fin: `<b>${t(p)}</b>` })))}${BV.bouton('Ajouter un tarif', 'tarif', { picto: 'plus' })}`)}`;
  };
  R.garder('infosClub', v => {
    ecrireInfo((i, c) => {
      c.name = BV.sur(v.name.trim());
      c.short = BV.sur(v.short.trim());
      CHAMPS.forEach(([k]) => (i[k] = BV.sur(v[k].trim())));
    });
    return { titre: 'Infos du club enregistrées' };
  });
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-logo-club]');
    if (!i || !i.files[0]) return;
    try {
      const u = await BV.envoyerMedia(i.files[0], { large: 500, haut: 500, type: 'image/png' });
      D.modifier('conf', 'main', c => (c.logo = u));
      BV.dire('Logo changé');
    } catch (e) {
      BV.dire('Logo pas enregistré', e.message, 'erreur');
    }
  });
  BV.A.tarif = d => {
    const x = d.id ? M.conf().form[+d.id] : ['', '', ''];
    BV.feuille(d.id ? 'Modifier le tarif' : 'Ajouter un tarif', {
      nom: 'tarif',
      id: d.id || '',
      bouton: 'Enregistrer',
      autres: d.id ? BV.bouton('Supprimer', 'tarifOter', { id: d.id, genre: 'danger', plein: true }) : '',
      corps: `${BV.champ('n', 'Nom', BV.net(x[0]), { requis: true, max: 60 })}${BV.champ('d', 'Détail', BV.net(x[1]), { max: 140 })}${BV.champ('p', 'Prix', BV.net(x[2]), { requis: true, max: 20 })}`
    });
  };
  BV.envoi('tarif', (v, f) => {
    D.modifier('conf', 'main', c => {
      const l = (c.form || []).slice(),
        x = [BV.sur(v.n), BV.sur(v.d), BV.sur(/^\d+([.,]\d+)?$/.test(v.p) ? v.p + ' €' : v.p)];
      if (f.dataset.id) l[+f.dataset.id] = x;
      else l.push(x);
      c.form = l;
    });
    BV.dire('Tarif enregistré');
  });
  BV.A.tarifOter = d => {
    D.modifier('conf', 'main', c => (c.form = c.form.filter((x, i) => i !== +d.id)));
    BV.fermerPanneau();
  };

  /* ---------- saison ---------- */
  const suivante = () => {
    const m = /^(\d{4})-(\d{4})$/.exec(saison() || '');
    const y = m ? +m[2] : new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
    return `${y}-${y + 1}`;
  };
  const vieSaison = () => {
    const ch = (n, v) =>
      `<div class="carte-chiffre"><span class="carte-chiffre__nom">${n}</span><span class="carte-chiffre__valeur">${BV.nombre(v)}</span></div>`;
    return `${BV.offreClub()}<div class="rangee-chiffres">${ch('Adhérents', M.adherents().length)}${ch('Validés', M.adherents().filter(m => m.valid === saison()).length)}${ch('Publications', D.liste('post').filter(p => !p.arch).length)}${ch('Rencontres', M.rencontres().filter(r => !r.arch && r.st === 'done').length)}</div>${BV.bouton('Exporter le bilan', 'exporterSaison', { picto: 'telecharger' })}<section class="zone-risquee carte pile"><h3 class="t-carte">Passer à la saison ${esc(suivante())}</h3><p class="t-corps">Les équipes, les publications et les actus partent aux archives. Chaque adhésion est à valider de nouveau. Les profils, les trophées et les points restent.</p>${BV.bouton('Clôturer la saison', 'cloturer', { genre: 'danger' })}</section>`;
  };
  BV.A.exporterSaison = () =>
    BV.csv('bilan-saison', [
      ['Rencontre', 'Date', 'Score'],
      ...M.rencontres()
        .filter(r => r.fin)
        .map(r => [`${M.nomEquipe(r.tid)} – ${BV.net(r.opp)}`, r.d, r.fin.join(' - ')]),
      [],
      ['Événement', 'Date', 'Inscrits'],
      ...M.evenements().map(p => [M.titre(p), p.d, M.inscrits(p).length]),
      [],
      ['Adhérent', 'Points', 'Adhésion'],
      ...M.adherents().map(m => [M.nom(m.id), M.points(m.id), m.valid === saison() ? 'Validée' : 'À valider'])
    ]);
  BV.A.cloturer = () =>
    BV.feuille('Clôturer la saison', {
      nom: 'cloturer',
      bouton: 'Clôturer',
      corps: `<p class="t-corps">Tout le club passe à la saison ${esc(suivante())}. Pour confirmer, écris ce nom de saison.</p>${BV.champ('mot', suivante(), '', { requis: true })}`
    });
  BV.envoi('cloturer', v => {
    const neuve = suivante(),
      old = saison() || 'avant';
    if (v.mot !== neuve) throw new Error(`Écris ${neuve} pour confirmer.`);
    D.liste('post')
      .filter(
        p => !p.arch && p.kind !== 'jatour' && p.kind !== 'jaint' && p.kind !== 'idee' && !(M.finDe(p) >= BV.auj())
      )
      .forEach(p => D.modifier('post', p.id, x => (x.arch = old)));
    D.liste('art')
      .filter(a => !a.arch)
      .forEach(a => D.modifier('art', a.id, x => (x.arch = old)));
    D.liste('rec')
      .filter(r => !r.arch && r.st === 'done')
      .forEach(r => D.modifier('rec', r.id, x => (x.arch = old)));
    D.liste('group')
      .filter(g => g.type === 'team' && !g.old)
      .forEach(g => D.modifier('group', g.id, x => (x.old = true)));
    D.liste('champ')
      .filter(c => !c.old)
      .forEach(c => D.modifier('champ', c.id, x => (x.old = true)));
    D.modifier('conf', 'main', c => (c.season = neuve));
    D.modifier('member', D.moi, m => (m.valid = neuve));
    BV.dire(`Saison ${neuve} ouverte`, 'Valide les adhésions au fur et à mesure.');
  });

  /* ---------- l'index et les pages ---------- */
  const PAGES = {
    adherents: ['Adhérents', adherents],
    publications: ['Publications', publications],
    bar: ['Bar', bar],
    etiquettes: ['Étiquettes', BV.pageEtiquettes],
    commissions: ['Commissions', commissions],
    formulaires: ['Formulaires', formulaires],
    partenaires: ['Partenaires', partenaires],
    infos: ['Infos du club', infos],
    saison: ['Saison', vieSaison]
  };
  let choisi = 'adherents';
  /* une rubrique : [picto, nom, valeur] */
  const VALEURS = {
    adherents: () => ['joueur', 'Adhérents', BV.pluriel(M.adherents().length, 'adhérent')],
    publications: () => [
      'message',
      'Publications',
      signales().length ? BV.pluriel(signales().length, 'signalement') : 'Annonces et événements'
    ],
    bar: () => ['bar', 'Bar', commandes().length ? BV.pluriel(commandes().length, 'repas', 'repas') : 'Carte et repas'],
    etiquettes: () => [
      'etoile',
      'Étiquettes',
      M.etiquettes().length ? BV.pluriel(M.etiquettes().length, 'étiquette') : 'Bénévole, capitaine…'
    ],
    commissions: () => ['groupe', 'Commissions', 'Membres et responsables'],
    formulaires: () => ['document', 'Formulaires', 'Questions et réponses'],
    partenaires: () => ['etoile', 'Partenaires', BV.pluriel(D.liste('partner').length, 'partenaire')],
    infos: () => ['info', 'Infos et tarifs', 'Horaires, contact, logo'],
    saison: () => ['agenda', 'Saison', saison() === 'demo' ? '' : saison() || '']
  };
  const vue = () =>
    BV.vue('gerer', {
      ligne: id => BV.ligneReglage('gestion', id, VALEURS[id](), choisi),
      demandes: demandes(),
      signales: signales(),
      repas: commandes(),
      aValider: M.adherents().filter(m => m.valid !== saison() && M.roleDe(m.id) === 'mem').length,
      forms: D.liste('form').filter(f => !f.clos && (!f.fin || f.fin >= BV.auj()))
    });
  const reserve = f =>
    M.bureau()
      ? f()
      : BV.etat(
          'cadenas',
          'Réservé au bureau',
          'Demande à un responsable du club.',
          `<a class="bouton bouton--surface" href="#/club">Retour au club</a>`
        );
  BV.ECRANS.gerer = {
    menu: 'gerer',
    titre: () => ['Gérer le club', 'Réservé au bureau'],
    outilsTel: true,
    outils: () => (M.bureau() ? BV.boutonAffichage('gerer') : ''),
    choisir: id => (choisi = PAGES[id] ? id : 'adherents'),
    corps: () => reserve(() => (BV.grand() ? BV.deuxReglages(vue(), PAGES[choisi][0], PAGES[choisi][1]()) : vue()))
  };
  BV.ECRANS.gestion = {
    parent: 'gerer',
    menu: 'gerer',
    titre: id => [(PAGES[id] || PAGES.adherents)[0], M.nomClub()],
    corps: id => reserve(() => R.seul((PAGES[id] || PAGES.adherents)[1]()))
  };
})();
