/* Nouvelle /Buvette — buvette/messages.js : les discussions (club, cours, équipes) et mes échanges avec mes enseignants.
   cid = c:<discussion> ou s:<élève>. Les messages se lisent dans « msg » (ref c:…) et dans « suivi » (to = l'élève). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    // les mêmes réactions que dans l'appli actuelle : la seule place où des emojis sont permis
    REACTIONS = ['👍', '❤️', '😂', '🔥', '👏', '😮'];
  let choisi = '',
    ecrivent = {};
  BV.nonLus = () =>
    M.conversations()
      .filter(c => !c.muet)
      .reduce((s, c) => s + c.neufs, 0);

  const SORTES = { club: 'club', cours: 'cours', equipe: 'groupe' };
  const visageConv = (BV.visageConv = c =>
    c.prive ? BV.visage(c.qui) : `<span class="avatar">${P(SORTES[c.sorte])}</span>`);
  const FILTRES = [
    ['tout', 'Tout'],
    ['nonlus', 'Non lus'],
    ['cours', 'Cours'],
    ['equipe', 'Équipes'],
    ['club', 'Club']
  ];
  const liste = () => {
    const f = BV.F.messages || 'tout',
      q = BV.plat(BV.F.chercherMsg),
      l = M.conversations().filter(
        c =>
          (f === 'tout' || (f === 'nonlus' ? c.neufs || c.cid === choisi : c.sorte === f)) &&
          (!q || BV.plat(c.nom + ' ' + c.txt).includes(q))
      ),
      n = M.conversations().filter(c => c.neufs).length;
    return `<div class="bv-aff__col bv-discussions">${BV.recherche('chercherMsg', 'Personne ou groupe')}${BV.filtres(
      'messages',
      FILTRES.map(([v, nom]) => [v, v === 'nonlus' && n ? `${nom} ${n}` : nom]),
      f
    )}${
      l.length
        ? BV.vue('messages', l, choisi)
        : BV.etat(
            q ? 'recherche' : 'message',
            q ? 'Rien trouvé' : f === 'nonlus' ? 'Tout est lu' : 'Pas encore de discussion',
            q
              ? 'Essaie un autre mot.'
              : f === 'nonlus'
                ? ''
                : 'Les discussions du club, de tes cours et de ton équipe s’afficheront ici.'
          )
    }</div>`;
  };

  /* ---------- le fil ---------- */
  const luParTous = m => D.mode === 'live' && m.ref && (D.lus || {})[m.ref.slice(2)] >= m.at;
  const statut = (coll, m, mien) =>
    !mien
      ? ''
      : D.enRoute(coll, m.id)
        ? D.horsLigne
          ? 'Partira au retour du réseau'
          : 'Envoi…'
        : coll === 'msg'
          ? luParTous(m)
            ? 'Lu'
            : 'Envoyé'
          : 'Envoyé';
  BV.statutDe = (cid, m) => statut(cid[0] === 's' ? 'suivi' : 'msg', m, true);
  const reactions = m => {
    const l = Object.values(m.reBy || {}).filter(Boolean),
      u = [...new Set(l)];
    return u.length
      ? `<button class="bv-reactions" type="button" data-a="reagir" data-id="${esc(m.id)}" aria-label="Réactions">${u.map(x => esc(x)).join('')}${l.length > 1 ? `<b>${l.length}</b>` : ''}</button>`
      : '';
  };
  const TITRES = { bilan: 'Bilan de séance', contenu: 'De ton enseignant' };
  /* ce que contient un message, prêt pour la bulle ou pour la ligne (fiches-gens.js) */
  const lire = (cid, m, avant) => {
    const suivi = cid[0] === 's',
      mien = m.by === D.moi || (suivi && M.estMien(m.by)),
      txt = suivi ? m.txt : m.x,
      rep = m.rep && D.get('msg', m.rep),
      sorte = suivi && m.k === 'video' ? (m.re ? 'Analyse vidéo' : 'Vidéo') : suivi ? TITRES[m.k] : '',
      img = photoDe(cid, m),
      carte = BV.cartePartagee(txt),
      dit = carte ? carte.reste : txt,
      d = new Date(m.at || 0);
    return {
      mien,
      suite: !!avant && avant.by === m.by && m.at - avant.at < 6e5,
      heure: BV.B.heure(BV.heure(d.getHours() * 60 + d.getMinutes())),
      statut: statut(suivi ? 'suivi' : 'msg', m, mien),
      options: !suivi,
      reactions: suivi ? '' : reactions(m),
      corps: `${rep ? `<span class="bv-citation"><b>${esc(rep.by === D.moi ? 'Toi' : BV.prenom(M.nom(rep.by)))}</b><span>${esc(BV.net(rep.x).slice(0, 80) || 'Photo')}</span></span>` : ''}${sorte ? `<span class="t-petit-fort">${sorte}</span>` : ''}${img ? `<button class="bv-photo" type="button" data-a="voirPhoto" data-src="${esc(img)}" aria-label="Agrandir la photo"><img src="${esc(img)}" alt="" loading="lazy"></button>` : ''}${carte ? carte.html : ''}${dit ? `<p>${BV.texte(dit)}</p>` : ''}${suivi && m.url && !img ? BV.video(m.url) : ''}`
    };
  };
  const photoDe = (cid, m) =>
    BV.image(
      m.img ||
        (cid[0] === 's' && m.k !== 'video' && /^\/medias\//.test(m.url || '') && !/\.(mp4|mov|webm)/i.test(m.url)
          ? m.url
          : '')
    );
  const gensDe = id => {
    const g = M.groupe(id);
    return g ? [...new Set([g.coach, g.cap, ...M.membres(g)].filter(k => k && D.get('member', k)))] : [];
  };
  const vus = {};
  const conversation = cid => {
    const suivi = cid[0] === 's',
      id = cid.slice(2),
      chan = suivi ? null : D.get('chan', id);
    if (suivi ? !M.estMien(id) : !chan || !M.canalOuvert(chan))
      return BV.etat(
        'message',
        'Discussion introuvable',
        'Tu n’y as peut-être plus accès.',
        `<a class="bouton bouton--surface" href="#/messages">Mes messages</a>`
      );
    const tout = suivi ? M.suivi(id) : M.fil(cid),
      cherche = BV.F.dansConv === cid,
      mot = cherche ? BV.plat(BV.F.motConv) : '',
      l = mot ? tout.filter(m => BV.plat(suivi ? m.txt : m.x).includes(mot)) : tout;
    // le repère « nouveaux messages » reste où il était à l'ouverture
    if (vus.cid !== cid) Object.assign(vus, { cid, at: M.luAt(cid) });
    let vu = false;
    if (tout.length && document.visibilityState === 'visible') M.marquerLu(cid, tout[tout.length - 1].at);
    const ferme = chan && chan.ro && !M.equipe(),
      e = ecrivent[cid] && ecrivent[cid].at > Date.now() - 5000 ? `${BV.prenom(M.nom(ecrivent[cid].k))} écrit…` : '',
      peut = !suivi || M.suivi(id).some(s => !M.estMien(s.by));
    const bas = `${e ? `<p class="bv-ecrit t-petit t-second" role="status">${esc(e)}</p>` : ''}${BV.reponseA(cid)}${ferme ? '<p class="bv-ecrit t-petit t-second">Seule l’équipe du club écrit ici.</p>' : peut ? BV.composer(cid, 'Ton message', true) : '<p class="bv-ecrit t-petit t-second">Ton enseignant doit t’écrire en premier.</p>'}`,
      neuf = m => !!vus.at && m.at > vus.at && !M.estMien(m.by);
    return BV.vue('conversation', {
      cid,
      l,
      bas,
      lire: (m, avant) => lire(cid, m, avant),
      // vrai une seule fois : au premier message pas encore lu
      neufs: m => !vu && neuf(m) && (vu = true),
      nNeufs: l.filter(neuf).length,
      groupe: !suivi,
      haut: cherche
        ? `<div class="bv-chercher">${BV.recherche('motConv', 'Chercher dans la discussion')}<button class="bouton-picto" type="button" data-a="chercherDans" data-id="${esc(cid)}" aria-label="Fermer la recherche">${P('fermer')}</button></div>`
        : '',
      anciens: D.plusAnciens[cid]
        ? BV.bouton('Messages plus anciens', 'messagesAnciens', { genre: 'discret', attr: ` data-ref="${esc(cid)}"` })
        : '',
      rdv: BV.rendezVous({ cid, qui: infoDe(cid).qui })
    });
  };
  const infoDe = cid => M.conversations().find(c => c.cid === cid) || {};
  const outilsConv = cid =>
    BV.boutonAffichage('conversation', true) +
    `<button class="bouton-picto" type="button" data-a="infosConv" data-id="${esc(cid)}" aria-label="Infos de la discussion">${P('info')}</button>`;
  BV.ECRANS.messages = {
    titre: () => ['Messages', BV.nonLus() ? `${BV.nonLus()} à lire` : M.nomClub()],
    outils: () => BV.boutonAffichage('messages') + BV.bouton('Nouveau message', 'nouvelleConv', { picto: 'plus' }),
    outilsTel: true,
    choisir: id => (choisi = id),
    corps: () => {
      if (!BV.grand()) return liste();
      const l = M.conversations();
      if (!l.some(c => c.cid === choisi)) choisi = (l[0] || {}).cid || '';
      const c = infoDe(choisi);
      return `<div class="colonnes bv-deux bv-deux--liste"><div class="bv-colonne">${liste()}</div>${choisi ? `<section class="bv-conversation carte"><header class="bv-conversation__tete">${visageConv(c)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.nom)}</span><span class="ligne__detail">${esc(c.sous || '')}</span></span>${outilsConv(choisi)}</header>${conversation(choisi)}</section>` : BV.etat('message', 'Choisis une discussion', '')}</div>`;
    }
  };
  BV.ECRANS.conversation = {
    parent: 'messages',
    menu: 'messages',
    titre: cid => {
      const c = infoDe(cid),
        g = cid[0] === 'c' && M.groupe(cid.slice(2));
      return [c.nom || 'Discussion', c.sous || (g ? BV.pluriel(M.membres(g).length, 'membre') : M.nomClub())];
    },
    outils: outilsConv,
    outilsTel: true,
    corps: conversation
  };

  /* ---------- écrire ---------- */
  BV.ecrireSuivi = (to, txt, img, plus = {}) =>
    D.modifier('suivi', BV.nouvelId('sv'), s =>
      Object.assign(s, { to, by: D.moi, k: 'msg', txt, at: Date.now(), ...(img ? { url: img } : {}) }, plus)
    );
  let ditA = 0;
  BV.jEcris = ref => {
    if (D.mode !== 'live' || Date.now() - ditA < 3000 || ref[0] !== 'c') return;
    ditA = Date.now();
    D.duClub('typing', { ref }).catch(() => {});
  };
  BV.ecrit = t => {
    if (!t || t.key === D.moi) return;
    ecrivent = { [t.ref]: { k: t.key, at: Date.now() } };
    if (['conversation', 'messages'].includes(BV.S.vue)) {
      BV.redessiner();
      setTimeout(BV.redessiner, 5200);
    }
  };
  BV.A.optionsMsg = d => {
    const m = D.get('msg', d.id);
    if (!m) return;
    const moi = m.by === D.moi,
      l = (a, picto, titre, attr = '') =>
        BV.ligne({ a, id: m.id, picto, titre, chevron: false, attr: ' data-fermer' + attr });
    BV.panneau(
      'Message',
      `<div class="bv-emojis" role="group" aria-label="Réagir">${REACTIONS.map(x => `<button type="button" data-a="reaction" data-fermer data-id="${esc(m.id)}" data-v="${x}" aria-pressed="${(m.reBy || {})[D.moi] === x}">${x}</button>`).join('')}</div>${BV.liste([l('repondre', 'gauche', 'Répondre'), BV.peutModifier(m) ? l('modifierMsg', 'crayon', 'Modifier') : '', m.x ? l('copierMsg', 'document', 'Copier le texte') : '', moi && D.mode === 'live' ? BV.ligne({ a: 'luPar', id: m.id, picto: 'oeil', titre: 'Qui l’a lu' }) : '', moi || M.equipe() ? l('oterMessage', 'corbeille', 'Supprimer', ' data-danger') : l('signalerMsg', 'attention', 'Signaler au bureau', ' data-danger')])}`
    );
  };
  BV.A.reagir = d => BV.A.optionsMsg(d);
  BV.A.reaction = d =>
    D.modifier('msg', d.id, m => {
      m.reBy = m.reBy || {};
      if (m.reBy[D.moi] === d.v) delete m.reBy[D.moi];
      else m.reBy[D.moi] = d.v;
    });
  BV.A.repondre = d => {
    BV.repondA = D.get('msg', d.id);
    BV.dessiner();
    const z = document.querySelector('#bv-panneau[open] .bv-saisie, #bv-page .bv-composer .bv-saisie');
    if (z) z.focus();
    // le panneau des commentaires s'est effacé devant les options : le rouvrir sur la réponse
    else if (BV.repondA && BV.repondA.ref[0] === 'p')
      setTimeout(() => BV.A.commenter({ id: BV.repondA.ref.slice(2) }), 300);
  };
  BV.A.plusRepondre = () => {
    BV.repondA = null;
    BV.redessiner();
  };
  BV.A.copierMsg = d =>
    navigator.clipboard.writeText(BV.net((D.get('msg', d.id) || {}).x)).then(
      () => BV.dire('Texte copié'),
      () => BV.dire('Copie impossible', '', 'erreur')
    );
  BV.A.signalerMsg = d =>
    setTimeout(
      () =>
        BV.feuille('Signaler au bureau', {
          nom: 'signaler',
          id: 'msg|' + d.id,
          bouton: 'Envoyer',
          corps: `<p class="t-corps t-second">Le bureau du club regarde ce message. Personne d’autre ne sait que tu l’as signalé.</p>${BV.champ('motif', 'Ce qui ne va pas', '', { long: true, max: 400 })}`
        }),
      250
    );
  BV.A.luPar = async d => {
    BV.panneau('Qui l’a lu', window.Socle.roue('Chargement'));
    try {
      const r = await D.duClub('msginfo?id=' + encodeURIComponent(d.id)),
        l = (n, x) =>
          BV.section(n, BV.liste((x || []).map(k => BV.ligne({ avant: BV.visage(k, 32), titre: M.nom(k) }))));
      BV.panneau(
        'Qui l’a lu',
        l('Lu', r.read) + l('Reçu', r.delivered) + l('Pas encore reçu', r.waiting) ||
          '<p class="t-petit">Personne d’autre dans cette discussion.</p>'
      );
    } catch (e) {
      BV.panneau('Qui l’a lu', BV.etat('horsligne', 'Pas de réponse', e.message, '', 'erreur'));
    }
  };

  /* ---------- infos d'une discussion ---------- */
  BV.A.infosConv = d => {
    const cid = d.id,
      c = infoDe(cid);
    if (cid[0] === 's')
      return BV.panneau(
        c.nom,
        BV.liste([
          BV.ligne({ href: '#/suivi/' + cid.slice(2), picto: 'cours', titre: 'Mon suivi', attr: ' data-fermer' }),
          BV.ligne({
            a: 'chercherDans',
            id: cid,
            picto: 'recherche',
            titre: 'Chercher dans la discussion',
            attr: ' data-fermer'
          }),
          BV.ligne({ a: 'envoyerVideo', id: cid.slice(2), picto: 'jouer', titre: 'Envoyer une vidéo' })
        ])
      );
    const id = cid.slice(2),
      chan = D.get('chan', id) || {},
      g = M.groupe(id),
      mem = gensDe(id),
      photos = M.fil(cid)
        .filter(m => m.img)
        .reverse();
    BV.panneau(
      c.nom,
      `${chan.desc ? `<p class="t-corps t-second">${BV.t(chan.desc)}</p>` : ''}${BV.liste([BV.ligne({ a: 'chercherDans', id: cid, picto: 'recherche', titre: 'Chercher dans la discussion', attr: ' data-fermer' })])}<label class="ligne-reglage carte">${P('cloche')}<span class="ligne-reglage__nom">Notifications</span><span class="interrupteur"><input type="checkbox" role="switch" data-muet="${esc(id)}"${M.muet(id) ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>${
        photos.length
          ? BV.section(
              'Photos',
              `<div class="bv-galerie">${photos
                .slice(0, 12)
                .map(
                  m =>
                    `<button type="button" data-a="voirPhoto" data-src="${esc(BV.image(m.img))}" aria-label="Photo de ${esc(M.nom(m.by))}"><img src="${esc(BV.image(m.img))}" alt="" loading="lazy"></button>`
                )
                .join('')}</div>`
            )
          : ''
      }${BV.section(BV.pluriel(mem.length, 'membre'), BV.liste(mem.map(k => BV.ligne({ href: '#/adherent/' + k, attr: ' data-fermer', avant: BV.visage(k, 32), titre: M.nom(k), detail: k === g.coach ? 'Enseignant' : k === g.cap ? 'Capitaine' : M.niveau(k) }))))}`
    );
  };
  document.addEventListener('change', ev => {
    const id = ev.target.dataset && ev.target.dataset.muet;
    if (id) BV.basculer('mute', id);
  });

  /* ---------- nouveau message : une discussion existante, ou une nouvelle (équipe du club) ---------- */
  BV.A.nouvelleConv = () => {
    const l = M.conversations();
    BV.panneau(
      'À qui veux-tu écrire ?',
      (M.equipe() ? BV.bouton('Créer une discussion', 'creerConv', { picto: 'plus', plein: true }) : '') +
        BV.liste(
          l.map(c =>
            BV.ligne({
              href: '#/conversation/' + encodeURIComponent(c.cid),
              attr: ' data-fermer',
              avant: visageConv(c),
              titre: c.nom,
              detail: c.sous || { club: 'Tout le club', cours: 'Ton cours', equipe: 'Ton équipe' }[c.sorte]
            })
          )
        )
    );
  };
  BV.A.creerConv = () =>
    BV.feuille('Créer une discussion', {
      nom: 'conv',
      bouton: 'Créer',
      corps: `${BV.champ('name', 'Nom', '', { requis: true, max: 60 })}${BV.champ('desc', 'De quoi on y parle', '', { max: 120 })}${BV.inter('ro', 'Seule l’équipe du club écrit', false, 'cadenas')}`
    });
  BV.envoi('conv', v => {
    const id = BV.nouvelId('ch');
    D.modifier('chan', id, c =>
      Object.assign(c, { g: 'club', name: BV.sur(v.name), desc: BV.sur(v.desc), ro: v.ro, at: Date.now() })
    );
    BV.dire('Discussion créée', 'Tout le club la voit.');
    BV.aller('conversation', 'c:' + id);
  });
})();
