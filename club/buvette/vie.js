/* Nouvelle /Buvette — buvette/vie.js : actus, commissions, boîte à idées, formulaires. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;

  /* ---------- actus et commissions ---------- */
  const actus = () =>
    D.liste('art')
      .filter(a => !a.arch)
      .reverse();
  BV.ECRANS.vie = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Vie du club', M.nomClub()],
    corps: () => {
      const a = actus(),
        c = D.liste('comm').filter(x => !x.arch),
        f = M.formulairesOuverts();
      if (!a.length && !c.length && !f.length)
        return BV.etat(
          'document',
          'Pas encore d’actu',
          'Les nouvelles du club et ses commissions s’afficheront ici.',
          M.equipe() ? BV.bouton('Écrire une actu', 'ecrireActu') : ''
        );
      return `<div class="bv-deux"><div class="bv-colonne">${f.length ? BV.section('À remplir', BV.liste(f.map(x => BV.ligne({ href: '#/formulaire/' + x.id, picto: 'crayon', titre: BV.net(x.title), detail: x.fin ? 'Jusqu’au ' + BV.jourCourt(x.fin).toLowerCase() : BV.pluriel((x.qs || []).length, 'question') })))) : ''}${BV.section('Actus', a.map(carteActu).join('') || (M.equipe() ? '' : ''), M.equipe() ? BV.bouton('Écrire', 'ecrireActu', { picto: 'crayon' }) : '')}</div><div class="bv-colonne">${BV.section('Commissions', BV.liste(c.map(x => BV.ligne({ href: '#/commission/' + x.id, avant: `<span class="avatar">${P('groupe')}</span>`, titre: BV.net(x.name), detail: BV.net(x.desc), fin: (x.mem || []).includes(D.moi) ? BV.etiquette('info', 'Membre') : '' }))))}</div></div>`;
    }
  };
  const carteActu = a =>
    `<a class="carte bv-actu" href="#/actu/${esc(a.id)}">${BV.image(a.img) ? `<img src="${esc(BV.image(a.img))}" alt="" loading="lazy">` : ''}<span class="t-petit t-second">${esc([a.cat, a.date].filter(Boolean).map(BV.net).join(' · '))}</span><span class="t-carte">${t(a.title)}</span>${a.lead ? `<span class="t-corps">${t(a.lead)}</span>` : ''}</a>`;
  BV.ECRANS.actu = {
    parent: 'vie',
    menu: 'club',
    titre: () => ['Actu', M.nomClub()],
    corps: id => {
      const a = D.get('art', id);
      if (!a)
        return BV.etat(
          'document',
          'Actu introuvable',
          'Elle a peut-être été retirée.',
          `<a class="bouton bouton--surface" href="#/vie">Vie du club</a>`
        );
      return `<article class="bv-lecture bv-article">${BV.image(a.img) ? `<img class="bv-photo-grande" src="${esc(BV.image(a.img))}" alt="">` : ''}<span class="t-petit t-second">${esc([a.cat, a.date].filter(Boolean).map(BV.net).join(' · '))}</span><h2 class="bv-grand-titre">${t(a.title)}</h2>${a.lead ? `<p class="t-corps-fort">${t(a.lead)}</p>` : ''}${[]
        .concat(a.body || [])
        .map(p => `<p class="t-corps">${BV.texte(p)}</p>`)
        .join(
          ''
        )}${M.equipe() ? `<div class="bv-boutons">${BV.bouton('Modifier', 'ecrireActu', { id, picto: 'crayon' })}${BV.bouton('Supprimer', 'oterActu', { id, picto: 'corbeille' })}</div>` : ''}</article>`;
    }
  };
  BV.A.ecrireActu = d => {
    const a = (d.id && D.get('art', d.id)) || {};
    BV.feuille(d.id ? 'Modifier l’actu' : 'Écrire une actu', {
      nom: 'actu',
      id: d.id || '',
      bouton: d.id ? 'Enregistrer' : 'Publier',
      corps: `${BV.champ('title', 'Titre', BV.net(a.title), { requis: true, max: 120 })}${BV.champ('cat', 'Rubrique', BV.net(a.cat) || 'Vie du club', { max: 40 })}${BV.champ('lead', 'L’essentiel en une phrase', BV.net(a.lead), { max: 240 })}${BV.champ(
        'body',
        'Texte (une ligne vide entre deux paragraphes)',
        []
          .concat(a.body || [])
          .map(BV.net)
          .join('\n\n'),
        { long: true, lignes: 8 }
      )}${BV.fichier('photo', a.img ? 'Changer la photo' : 'Ajouter une photo')}`
    });
  };
  BV.envoi('actu', async (v, f) => {
    const img = await BV.envoyerMedia(BV.fichierDe(f, 'photo')),
      neuve = !f.dataset.id,
      id = f.dataset.id || BV.nouvelId('a');
    D.modifier('art', id, a =>
      Object.assign(
        a,
        {
          title: BV.sur(v.title),
          cat: BV.sur(v.cat),
          lead: BV.sur(v.lead),
          body: v.body
            .split(/\n\s*\n/)
            .map(x => BV.sur(x.trim()))
            .filter(Boolean),
          date: a.date || BV.jourLong(BV.auj())
        },
        img ? { img } : {}
      )
    );
    if (neuve) BV.creerPub({ kind: 'journal', by: 'club', wr: D.moi, art: id });
    BV.dire(neuve ? 'Actu publiée' : 'Actu enregistrée');
  });
  BV.A.oterActu = async d => {
    if (
      !(await BV.confirmer({
        titre: 'Supprimer cette actu ?',
        texte: 'Elle disparaît aussi du mur.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    D.liste('post')
      .filter(p => p.kind === 'journal' && p.art === d.id)
      .forEach(p => D.supprimer('post', p.id));
    D.supprimer('art', d.id);
    BV.aller('vie');
  };

  BV.ECRANS.commission = {
    parent: 'vie',
    menu: 'club',
    titre: id => [BV.net((D.get('comm', id) || {}).name) || 'Commission', 'Commission'],
    corps: id => {
      const c = D.get('comm', id);
      if (!c) return BV.etat('groupe', 'Commission introuvable', 'Elle a peut-être été fermée.');
      const dedans = (c.mem || []).includes(D.moi),
        demande = (c.req || []).includes(D.moi),
        gere = M.equipe() || c.resp === D.moi,
        posts = M.publications().filter(p => p.kind === 'comm' && p.comm === id);
      return `<div class="bv-deux"><div class="bv-colonne">${c.desc ? `<p class="t-corps">${t(c.desc)}</p>` : ''}${dedans ? '' : BV.bouton(demande ? 'Demande envoyée · Annuler' : 'Rejoindre la commission', 'rejoindreComm', { id, genre: demande ? 'surface' : 'principal', plein: true })}${gere && (c.req || []).length ? BV.section('Demandes', `<div class="liste">${c.req.map(k => `<div class="ligne">${BV.visage(k, 32)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span></span>${BV.bouton('Accepter', 'commOui', { id, attr: ` data-k="${esc(k)}"` })}${BV.bouton('Refuser', 'commNon', { id, genre: 'discret', attr: ` data-k="${esc(k)}"` })}</div>`).join('')}</div>`) : ''}${dedans || gere ? BV.bouton('Publier pour la commission', 'commPublier', { id, picto: 'plus', plein: true }) : ''}${posts.length ? BV.section('Ses nouvelles', posts.map(p => BV.publication(p)).join('')) : ''}</div><div class="bv-colonne">${BV.section(BV.pluriel((c.mem || []).length, 'membre'), BV.liste((c.mem || []).filter(k => D.get('member', k)).map(k => BV.ligne({ href: '#/adherent/' + k, avant: BV.visage(k, 32), titre: M.nom(k), detail: k === c.resp ? 'Responsable' : '' }))))}</div></div>`;
    }
  };
  BV.A.rejoindreComm = d =>
    D.modifier('comm', d.id, c => {
      const l = c.req || [];
      c.req = l.includes(D.moi) ? l.filter(k => k !== D.moi) : l.concat(D.moi);
    });
  BV.A.commOui = d =>
    D.modifier('comm', d.id, c => {
      c.req = (c.req || []).filter(k => k !== d.k);
      c.mem = (c.mem || []).filter(k => k !== d.k).concat(d.k);
    });
  BV.A.commNon = d => D.modifier('comm', d.id, c => (c.req = (c.req || []).filter(k => k !== d.k)));
  BV.A.commPublier = d =>
    BV.feuille('Publier pour la commission', {
      nom: 'commPub',
      id: d.id,
      bouton: 'Publier',
      corps: `${BV.champ('title', 'Titre', '', { requis: true, max: 120 })}${BV.champ('body', 'Texte', '', { long: true, lignes: 4 })}${BV.fichier('photo', 'Ajouter une photo')}`
    });
  BV.envoi('commPub', async (v, f) => {
    const img = await BV.envoyerMedia(BV.fichierDe(f, 'photo'));
    BV.creerPub({
      kind: 'comm',
      comm: f.dataset.id,
      title: BV.sur(v.title),
      body: BV.sur(v.body),
      ...(img ? { img } : {})
    });
    BV.dire('Publié');
  });

  /* ---------- boîte à idées ---------- */
  const ETATS = {
    nouvelle: ['neutre', 'Nouvelle'],
    etude: ['info', 'À l’étude'],
    retenue: ['attention', 'Retenue'],
    faite: ['reussi', 'Faite'],
    ecartee: ['neutre', 'Écartée']
  };
  BV.ECRANS.idees = {
    parent: 'club',
    menu: 'club',
    titre: () => ['Boîte à idées', M.nomClub()],
    corps: () => {
      const f = BV.F.idees || 'pop',
        l = M.idees().filter(p => (f === 'faites' ? p.st === 'faite' : p.st !== 'faite' && p.st !== 'ecartee'));
      if (f === 'pop') l.sort((a, b) => (b.likers || []).length - (a.likers || []).length);
      return `<div class="bv-tete-actions">${BV.onglets(
        'idees',
        [
          ['pop', 'Populaires'],
          ['neuves', 'Récentes'],
          ['faites', 'Faites']
        ],
        f
      )}${BV.bouton('Proposer une idée', 'nouvelleIdee', { genre: 'principal', picto: 'plus' })}</div>${l.length ? `<div class="bv-fil bv-fil--grille">${l.map(idee).join('')}</div>` : BV.etat('info', f === 'faites' ? 'Pas encore d’idée réalisée' : 'Pas encore d’idée', 'Lance la première.')}`;
    }
  };
  const idee = p => {
    const n = (p.likers || []).length,
      e = ETATS[p.st] || ETATS.nouvelle,
      oui = M.aime(p);
    return `<article class="carte bv-idee"><button class="bv-voix" type="button" data-a="aimer" data-id="${esc(p.id)}" aria-pressed="${oui}" aria-label="${oui ? 'Retirer mon soutien' : 'Soutenir'}, ${BV.pluriel(n, 'soutien')}">${P('haut')}<b>${n}</b></button><div class="ligne__textes"><span class="t-carte">${t(p.title)}</span>${p.body ? `<p class="t-corps">${BV.texte(p.body)}</p>` : ''}<span class="t-petit t-second">${esc(M.nom(p.by))} · ${esc(BV.depuis(p.at).toLowerCase())}</span><div class="rangee">${BV.etiquette(e[0], e[1])}</div>${p.rep ? `<p class="bv-reponse-club"><b>Le club :</b> ${BV.texte(p.rep)}</p>` : ''}${M.equipe() || (p.by === D.moi && (p.st || 'nouvelle') === 'nouvelle') ? `<div class="bv-boutons">${M.equipe() ? BV.bouton('Répondre', 'repondreIdee', { id: p.id }) : ''}${p.by === D.moi && (p.st || 'nouvelle') === 'nouvelle' ? BV.bouton('Retirer', 'supprimerPub', { id: p.id, genre: 'discret' }) : ''}</div>` : ''}</div></article>`;
  };
  BV.A.nouvelleIdee = () =>
    BV.feuille('Proposer une idée', {
      nom: 'idee',
      bouton: 'Envoyer au club',
      corps: `${BV.champ('title', 'Ton idée en une phrase', '', { requis: true, max: 120 })}${BV.champ('body', 'Plus de détails', '', { long: true, max: 1000 })}`
    });
  BV.envoi('idee', v => {
    BV.creerPub({ kind: 'idee', mur: false, title: BV.sur(v.title), body: BV.sur(v.body), st: 'nouvelle' });
    BV.F.idees = 'neuves';
    BV.dire('Idée envoyée', 'Les adhérents peuvent la soutenir.');
  });
  BV.A.repondreIdee = d => {
    const p = D.get('post', d.id);
    BV.feuille('Répondre à l’idée', {
      nom: 'repIdee',
      id: d.id,
      bouton: 'Enregistrer',
      sous: BV.net(p.title),
      corps: `${BV.choix(
        'st',
        'Où en est-on',
        Object.entries(ETATS).map(([k, v]) => [k, v[1]]),
        p.st || 'nouvelle'
      )}${BV.champ('rep', 'La réponse du club', BV.net(p.rep), { long: true, max: 600 })}`
    });
  };
  BV.envoi('repIdee', (v, f) => {
    D.modifier('post', f.dataset.id, p => Object.assign(p, { st: v.st, rep: BV.sur(v.rep) }));
    BV.dire('Réponse publiée');
  });

  /* ---------- formulaires : une question par écran ---------- */
  const R = {}; // réponses en cours, par formulaire
  const enCours = id => R[id] || (R[id] = { i: 0, a: { ...((D.get('rep', id + '.' + D.moi) || {}).a || {}) } });
  const question = (q, v) => {
    const opts = q.t === 'ouinon' ? ['Oui', 'Non'] : (q.o || []).map(BV.net),
      multi = q.t === 'multi';
    if (['unique', 'multi', 'ouinon'].includes(q.t))
      return `<div class="liste" role="${multi ? 'group' : 'radiogroup'}" aria-label="${t(q.q)}">${opts
        .map(o => {
          const on = multi ? (v || []).includes(o) : v === o;
          return `<button class="ligne" type="button" ${multi ? `aria-pressed="${on}"` : `role="radio" aria-checked="${on}"`}${on ? ' aria-selected="true"' : ''} data-a="repQ" data-v="${esc(o)}"><span class="ligne__textes"><span class="ligne__titre">${esc(o)}</span></span>${on ? P('cocher') : ''}</button>`;
        })
        .join('')}</div>`;
    return BV.champ(
      'rep',
      'Ta réponse',
      v || '',
      q.t === 'long'
        ? { long: true, lignes: 5 }
        : q.t === 'date'
          ? { type: 'date' }
          : q.t === 'nombre'
            ? { mode: 'decimal' }
            : {}
    );
  };
  BV.ECRANS.formulaire = {
    parent: 'vie',
    menu: 'club',
    titre: id => ['Formulaire', BV.net((D.get('form', id) || {}).title)],
    corps: id => {
      const f = D.get('form', id);
      if (!f) return BV.etat('document', 'Formulaire introuvable', 'Il a peut-être été retiré.');
      const deja = D.get('rep', id + '.' + D.moi),
        e = enCours(id),
        clos = f.clos || (f.fin && f.fin < BV.auj()),
        qs = f.qs || [];
      if (clos) return BV.etat('cadenas', 'Ce formulaire est fermé', deja ? 'Ta réponse a bien été gardée.' : '');
      if (deja && !e.refaire)
        return BV.etat(
          'cocher',
          'Merci, c’est envoyé',
          'Tu peux encore changer tes réponses.',
          BV.bouton('Modifier mes réponses', 'refaire', { id }),
          'reussi'
        );
      const q = qs[Math.min(e.i, qs.length - 1)];
      if (!q) return BV.etat('document', 'Ce formulaire est vide', '');
      const dernier = e.i >= qs.length - 1;
      return `<form class="bv-lecture bv-question" data-form="question" data-id="${esc(id)}" data-brouillon="${esc(id + e.i)}" autocomplete="off"><div class="progression"><div class="progression__tete"><span class="t-petit">Question ${e.i + 1} sur ${qs.length}</span></div><div class="progression__piste" role="progressbar" aria-valuemin="0" aria-valuemax="${qs.length}" aria-valuenow="${e.i + 1}" aria-label="Avancement"><span style="--v:${Math.round((100 * (e.i + 1)) / qs.length)}%"></span></div></div>${e.i === 0 && f.desc ? `<p class="t-corps t-second">${t(f.desc)}</p>` : ''}<h2 class="t-section">${t(q.q)}</h2>${q.t === 'multi' ? '<p class="t-petit t-second">Plusieurs réponses possibles.</p>' : ''}${question(q, e.a[q.id])}<div class="bv-boutons">${e.i ? BV.bouton('Retour', 'questionAvant', { id }) : ''}<button class="bouton bouton--principal" type="submit"><span class="bouton__nom">${dernier ? 'Envoyer' : 'Suivant'}</span></button></div>${q.req ? '' : '<p class="t-petit t-second">Réponse facultative.</p>'}${f.anon ? '<p class="t-petit t-second">Les réponses sont anonymes.</p>' : ''}</form>`;
    }
  };
  BV.A.refaire = d => {
    enCours(d.id).refaire = true;
    BV.redessiner();
  };
  BV.A.repQ = d => {
    const id = BV.S.id,
      e = enCours(id),
      q = D.get('form', id).qs[e.i];
    if (q.t === 'multi') {
      const l = e.a[q.id] || [];
      e.a[q.id] = l.includes(d.v) ? l.filter(x => x !== d.v) : l.concat(d.v);
    } else e.a[q.id] = d.v;
    BV.redessiner();
  };
  BV.A.questionAvant = d => {
    enCours(d.id).i--;
    BV.dessiner(true);
  };
  BV.envoi('question', (v, f) => {
    const id = f.dataset.id,
      e = enCours(id),
      qs = D.get('form', id).qs,
      q = qs[e.i];
    if ('rep' in v) e.a[q.id] = v.rep;
    const x = e.a[q.id];
    if (q.req && (x == null || x === '' || (Array.isArray(x) && !x.length)))
      throw Object.assign(new Error('Cette question est obligatoire.'), { titre: 'Il manque ta réponse' });
    if (e.i < qs.length - 1) {
      e.i++;
      BV.dessiner(true);
      return false;
    }
    D.modifier('rep', id + '.' + D.moi, r => Object.assign(r, { f: id, by: D.moi, a: e.a, at: Date.now() }));
    delete R[id];
    BV.dire('Réponses envoyées', 'Merci !');
    return false;
  });

  /* ---------- les réponses (équipe) et la création d'un formulaire ---------- */
  BV.ECRANS.reponses = {
    parent: 'vie',
    menu: 'club',
    titre: id => ['Réponses', BV.net((D.get('form', id) || {}).title)],
    corps: id => {
      const f = D.get('form', id),
        l = D.liste('rep').filter(r => r.f === id);
      if (!f || !(M.equipe() || f.by === D.moi)) return BV.etat('cadenas', 'Réponses réservées à l’équipe', '');
      if (!l.length) return BV.etat('document', 'Pas encore de réponse', 'Elles s’afficheront ici au fur et à mesure.');
      return `<div class="bv-lecture"><div class="bv-tete-actions"><p class="t-corps-fort">${BV.pluriel(l.length, 'réponse')}</p>${BV.bouton('Exporter', 'exporterForm', { id, picto: 'telecharger' })}</div>${(
        f.qs || []
      )
        .map(q => {
          const v = l
            .map(r => (r.a || {})[q.id])
            .filter(x => x != null && x !== '' && !(Array.isArray(x) && !x.length));
          let corps;
          if (['unique', 'multi', 'ouinon'].includes(q.t)) {
            const n = {};
            v.flat().forEach(x => (n[x] = (n[x] || 0) + 1));
            corps = Object.entries(n)
              .sort((a, b) => b[1] - a[1])
              .map(
                ([x, c]) =>
                  `<div class="bv-vote bv-vote--lu"><i style="width:${Math.round((100 * c) / l.length)}%"></i><span>${t(x)}</span><b>${c}</b></div>`
              )
              .join('');
          } else
            corps = v
              .slice(0, 50)
              .map(x => `<p class="t-corps">${BV.texte(x)}</p>`)
              .join('');
          return `<section class="carte pile"><h3 class="t-carte">${t(q.q)}</h3>${corps || '<p class="t-petit t-second">Pas de réponse</p>'}</section>`;
        })
        .join('')}</div>`;
    }
  };
  BV.csv = (nom, lignes) => {
    const u = URL.createObjectURL(
        new Blob(
          [
            '\ufeff' +
              lignes
                .map(l =>
                  l
                    .map(c => {
                      const s = String(c == null ? '' : c);
                      return '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"';
                    })
                    .join(';')
                )
                .join('\r\n')
          ],
          { type: 'text/csv;charset=utf-8' }
        )
      ),
      a = document.createElement('a');
    a.href = u;
    a.download = nom + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  BV.A.exporterForm = d => {
    const f = D.get('form', d.id);
    BV.csv('reponses', [
      [f.anon ? 'Réponse' : 'Nom', ...f.qs.map(q => BV.net(q.q))],
      ...D.liste('rep')
        .filter(r => r.f === d.id)
        .map((r, i) => [
          f.anon ? i + 1 : M.nom(r.by),
          ...f.qs.map(q =>
            []
              .concat((r.a || {})[q.id] ?? '')
              .map(BV.net)
              .join(', ')
          )
        ])
    ]);
  };
  const SORTES = [
    ['court', 'Texte court'],
    ['long', 'Texte long'],
    ['unique', 'Un choix'],
    ['multi', 'Plusieurs choix'],
    ['ouinon', 'Oui ou non'],
    ['nombre', 'Nombre'],
    ['date', 'Date']
  ];
  let creation = null;
  const relever = v => {
    if (!creation) return;
    creation.title = v.title;
    creation.desc = v.desc;
    creation.fin = v.fin;
    creation.anon = v.anon;
    creation.qs.forEach((q, i) =>
      Object.assign(q, {
        q: v['q' + i],
        t: v['t' + i],
        o: String(v['o' + i] || '')
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean),
        req: v['r' + i]
      })
    );
  };
  const feuilleForm = () =>
    BV.feuille(creation.id ? 'Modifier le formulaire' : 'Créer un formulaire', {
      nom: 'formNeuf',
      bouton: creation.id ? 'Enregistrer' : 'Publier',
      autres: BV.bouton('Ajouter une question', 'questionPlus', { picto: 'plus', plein: true }),
      corps: `${BV.champ('title', 'Titre', creation.title, { requis: true, max: 120 })}${BV.champ('desc', 'Présentation', creation.desc, { long: true, lignes: 2 })}${BV.champ('fin', 'Dernier jour pour répondre', creation.fin, { type: 'date' })}${BV.inter('anon', 'Réponses anonymes', creation.anon, 'oeil')}${creation.qs.map((q, i) => `<fieldset class="carte bv-feuille bv-question-neuve"><legend class="t-petit-fort">Question ${i + 1}</legend>${BV.champ('q' + i, 'La question', q.q, { max: 300 })}${BV.choix('t' + i, 'Réponse attendue', SORTES, q.t)}${BV.champ('o' + i, 'Les choix, un par ligne (s’il y en a)', (q.o || []).join('\n'), { long: true, lignes: 2 })}${BV.inter('r' + i, 'Obligatoire', q.req)}${creation.qs.length > 1 ? BV.bouton('Retirer la question', 'questionMoins', { genre: 'discret', attr: ` data-i="${i}"` }) : ''}</fieldset>`).join('')}`
    });
  BV.A.creerForm = d => {
    const f = d.id && D.get('form', d.id);
    creation = f
      ? {
          id: f.id,
          title: BV.net(f.title),
          desc: BV.net(f.desc),
          fin: f.fin || '',
          anon: !!f.anon,
          qs: (f.qs || []).map(q => ({ ...q, q: BV.net(q.q), o: (q.o || []).map(BV.net) }))
        }
      : {
          title: '',
          desc: '',
          fin: '',
          anon: false,
          qs: [{ id: 'q' + Date.now().toString(36), t: 'court', q: '', o: [], req: false }]
        };
    feuilleForm();
  };
  BV.A.questionPlus = () => {
    relever(BV.lire(document.getElementById('bv-f-formNeuf')));
    if (creation.qs.length < 40)
      creation.qs.push({ id: 'q' + Date.now().toString(36), t: 'court', q: '', o: [], req: false });
    feuilleForm();
  };
  BV.A.questionMoins = d => {
    relever(BV.lire(document.getElementById('bv-f-formNeuf')));
    creation.qs.splice(+d.i, 1);
    feuilleForm();
  };
  BV.envoi('formNeuf', v => {
    relever(v);
    const qs = creation.qs.filter(q => q.q);
    if (!qs.length) throw new Error('Écris au moins une question.');
    const vide = qs.find(q => ['unique', 'multi'].includes(q.t) && q.o.length < 2);
    if (vide) throw new Error(`« ${vide.q} » : donne au moins deux choix.`);
    D.modifier('form', creation.id || BV.nouvelId('f'), f =>
      Object.assign(f, {
        title: BV.sur(creation.title),
        desc: BV.sur(creation.desc),
        fin: creation.fin,
        anon: creation.anon,
        by: f.by || D.moi,
        at: f.at || Date.now(),
        qs: qs.map(q => ({ id: q.id, t: q.t, q: BV.sur(q.q), o: q.o.map(BV.sur), req: !!q.req }))
      })
    );
    creation = null;
    BV.dire('Formulaire en ligne');
  });
  BV.A.fermerForm = d => {
    D.modifier('form', d.id, f => (f.clos = !f.clos));
    BV.dire(D.get('form', d.id).clos ? 'Formulaire fermé' : 'Formulaire rouvert');
  };
})();
