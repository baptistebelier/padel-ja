/* Nouvelle /Buvette — buvette/publier.js : une seule entrée, « Publier », et ses formulaires
   (partie, message, résultat, sondage ; annonce ou événement pour l'équipe du club). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t;

  /* ---------- photos et vidéos ---------- */
  BV.fichier = (nom, label, type = 'image/*') =>
    `<label class="bouton bouton--surface bouton-fichier">${P(type.includes('video') ? 'jouer' : 'photo')}<span class="bouton__nom">${esc(label)}</span><input type="file" name="${nom}" accept="${type}"></label><span class="t-petit t-second" data-fichier-de="${nom}"></span>`;
  document.addEventListener('change', ev => {
    const i = ev.target;
    if (i.type !== 'file' || !i.closest('.bv, #bv-panneau')) return;
    const z = i.closest('form') && i.closest('form').querySelector(`[data-fichier-de="${i.name}"]`);
    if (z) z.textContent = i.files[0] ? i.files[0].name : '';
  });
  const lireBrut = f =>
    new Promise((ok, ko) => {
      const l = new FileReader();
      l.onload = () => ok(l.result);
      l.onerror = () => ko(new Error('Fichier illisible.'));
      l.readAsDataURL(f);
    });
  /* un fichier choisi → son adresse chez nous ('' s'il n'y en a pas) */
  BV.envoyerMedia = async (f, o = {}) => {
    if (!f) return '';
    let data;
    if (/^image\//.test(f.type))
      data = await window.Appareil.image(f, { large: 1400, haut: 1400, type: 'image/jpeg', ...o });
    else {
      if (f.size > 2.8e6) throw new Error('Cette vidéo est trop lourde (3 Mo au plus). Colle plutôt un lien.');
      data = await lireBrut(f);
    }
    return D.mode === 'live' ? (await D.duClub('media', { data })).url : data;
  };
  const fichierDe = (f, nom) => ((f.querySelector(`input[type="file"][name="${nom}"]`) || {}).files || [])[0];
  BV.fichierDe = fichierDe;

  const publier = p => {
    const id = 'p' + Date.now();
    D.modifier('post', id, o => Object.assign(o, { by: D.moi, at: Date.now(), likers: [] }, p, { id }));
    return id;
  };
  BV.creerPub = publier;

  /* ---------- le choix ---------- */
  const SORTES = () =>
    [
      ['partie', 'jouer', 'Proposer une partie', 'Trouver des joueurs de ton niveau'],
      ['message', 'photo', 'Message ou photo', 'Pour tout le club'],
      ['resultat', 'trophee', 'Résultat d’un match', 'Il s’ajoute à ton palmarès'],
      ['sondage', 'statistiques', 'Sondage', 'Demander l’avis du club']
    ].concat(M.equipe() ? [['annonce', 'agenda', 'Annonce ou événement', 'Au nom du club']] : []);
  BV.A.publier = () =>
    BV.panneau(
      'Publier',
      BV.liste(
        SORTES()
          .map(([v, p, n, d]) => BV.ligne({ a: 'nouvellePub', picto: p, titre: n, detail: d, attr: ` data-v="${v}"` }))
          .concat(
            M.enseigne()
              ? [
                  BV.ligne({
                    href: M.adressePista(),
                    picto: 'trophee',
                    titre: 'Créer un tournoi',
                    detail: 'Dans /Pista'
                  })
                ]
              : []
          )
      )
    );
  M.adressePista = () => {
    const h = location.hostname.match(/^(?:buvette|club)\.(.+\..+)$/);
    return h ? `https://pista.${h[1]}/` : location.origin + '/club/pista.html';
  };
  BV.A.nouvellePub = d => FEUILLES[d.v]();

  /* ---------- une partie ---------- */
  const heures = (de = 8, a = 22) => {
    const l = [];
    for (let m = de * 60; m <= a * 60; m += 30) l.push([BV.heure(m), BV.heure(m)]);
    return l;
  };
  BV.heures = heures;
  const jours = n => Array.from({ length: n }, (x, i) => BV.plus(BV.auj(), i)).map(d => [d, BV.quand(d)]);
  const niveaux = sport =>
    sport === 'Tennis'
      ? window.REGLES.RANKS.map(r => [r, r])
      : Array.from({ length: 10 }, (x, i) => [String(i + 1), 'Niveau ' + (i + 1)]);
  const niveauxPartie = (sport, v = {}) => {
    const m = M.fiche(D.moi),
      l = niveaux(sport),
      i = Math.max(
        0,
        l.findIndex(x => x[0] === String(sport === 'Tennis' ? m.r : m.pl || 4))
      );
    return `<div class="bv-champs-2">${BV.choix('lo', 'De', l, v.lo || l[Math.max(0, i - 1)][0])}${BV.choix('hi', 'À', l, v.hi || l[Math.min(l.length - 1, i + 1)][0])}</div>`;
  };
  const FEUILLES = {
    partie: (sport = 'Padel') =>
      BV.feuille('Proposer une partie', {
        nom: 'partie',
        bouton: 'Proposer la partie',
        corps: `${BV.segments(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          sport
        )}<div class="bv-champs-2">${BV.choix('d', 'Jour', jours(21), BV.plus(BV.auj(), 1))}${BV.choix('time', 'Heure', heures(), '18 h 30')}</div>${BV.choix(
          'dur',
          'Durée',
          [
            ['1 h', '1 h'],
            ['1 h 30', '1 h 30'],
            ['2 h', '2 h']
          ],
          '1 h 30'
        )}<div data-niveaux>${niveauxPartie(sport)}</div>${BV.segments(
          'fmt',
          'Format',
          [
            ['Double', 'Double'],
            ['Simple', 'Simple']
          ],
          sport === 'Tennis' ? 'Simple' : 'Double'
        )}${BV.choix(
          'avec',
          'Déjà avec toi',
          [
            ['0', 'Personne'],
            ['1', '1 joueur'],
            ['2', '2 joueurs']
          ],
          '0'
        )}${BV.champ('body', 'Un mot (facultatif)', '', { max: 200 })}`
      }),
    message: () =>
      BV.feuille('Message ou photo', {
        nom: 'message',
        bouton: 'Publier',
        corps: `${BV.champ('body', 'Ton message', '', { long: true, lignes: 4 })}${BV.fichier('photo', 'Ajouter une photo ou une vidéo', 'image/*,video/mp4,video/quicktime')}${qui()}`
      }),
    resultat: () =>
      BV.feuille('Résultat d’un match', {
        nom: 'resultat',
        bouton: 'Publier le résultat',
        corps: `${BV.segments(
          'w',
          'Issue',
          [
            ['1', 'Gagné'],
            ['0', 'Perdu']
          ],
          '1'
        )}${BV.champ('avec', 'Avec (ton partenaire, en double)', '', { max: 60 })}<div class="bv-champs-2">${BV.champ('opp', 'Contre', '', { requis: true, max: 80 })}${BV.champ('or', 'Leur niveau', '', { max: 12 })}</div><fieldset class="bv-sets"><legend class="t-petit-fort">Score</legend><span></span><span class="t-petit-fort">Vous</span><span class="t-petit-fort">Eux</span>${[1, 2, 3].map(n => `<span class="t-petit">Set ${n}</span><input class="bv-set" type="text" inputmode="numeric" maxlength="2" name="a${n}" aria-label="Set ${n}, vous"><input class="bv-set" type="text" inputmode="numeric" maxlength="2" name="b${n}" aria-label="Set ${n}, eux">`).join('')}</fieldset>${BV.champ('ctx', 'Où (tournoi, rencontre…)', '', { max: 80 })}${BV.inter('perf', 'C’est une perf', false, 'etoile')}${BV.inter('fin', 'C’était une finale', false, 'trophee')}`
      }),
    sondage: () =>
      BV.feuille('Sondage', {
        nom: 'sondage',
        bouton: 'Lancer le sondage',
        corps: `${BV.champ('q', 'Ta question', '', { requis: true, max: 160 })}${[1, 2, 3, 4, 5, 6].map(n => BV.champ('o' + n, 'Réponse ' + n + (n > 2 ? ' (facultatif)' : ''), '', { requis: n < 3, max: 80 })).join('')}${BV.choix('close', 'Fin du vote', [['', 'Sans limite'], ...[3, 7, 14, 30].map(n => [BV.plus(BV.auj(), n), `Dans ${n} jours`])], BV.plus(BV.auj(), 7))}`
      }),
    annonce: p => annonce(p)
  };
  /* qui le voit : les mêmes règles que le serveur applique */
  const VISE = {
    tous: ['Tout le club', null],
    bureau: ['Le bureau', { pub: 'Bureau uniquement' }],
    profs: ['L’équipe pédagogique', { pub: 'Équipe pédagogique' }],
    parents: ['Les parents', { pub: 'Parents' }],
    jeunes: ['Les jeunes', { age: 'Jeunes' }],
    adultes: ['Les adultes', { age: 'Adultes' }],
    femmes: ['Les femmes', { gen: 'Femmes' }],
    hommes: ['Les hommes', { gen: 'Hommes' }]
  };
  const qui = () =>
    M.equipe()
      ? BV.choix(
          'qui',
          'Qui le voit',
          Object.entries(VISE).map(([k, v]) => [k, v[0]]),
          'tous'
        )
      : '';
  const vise = v => {
    const [nom, rule] = VISE[v.qui] || VISE.tous;
    return rule ? { rule, vis: [nom] } : {};
  };

  BV.envoi('partie', v => {
    const l = niveaux(v.sport).map(x => x[0]);
    if (l.indexOf(v.lo) > l.indexOf(v.hi)) [v.lo, v.hi] = [v.hi, v.lo];
    const places = (v.fmt === 'Simple' ? 1 : 3) - +v.avec;
    if (places < 1) throw new Error('La partie est déjà complète : il faut au moins une place à prendre.');
    const n = x => (v.sport === 'Tennis' ? x : +x);
    publier({
      kind: 'play',
      sport: v.sport,
      body: BV.sur(v.body),
      play: {
        sport: v.sport,
        d: v.d,
        date: BV.jourLong(v.d),
        time: v.time,
        dur: v.dur,
        fmt: v.fmt,
        lo: n(v.lo),
        hi: n(v.hi),
        places,
        in: [],
        wait: []
      }
    });
    BV.dire('Partie proposée', `Il reste ${BV.pluriel(places, 'place')}.`);
  });
  BV.envoi('message', async (v, f) => {
    const m = fichierDe(f, 'photo');
    if (!v.body && !m) throw new Error('Écris un message ou choisis une photo.');
    const url = await BV.envoyerMedia(m);
    publier({
      kind: 'annonce',
      title: '',
      body: BV.sur(v.body),
      ...(url ? (/^video/.test(m.type) ? { video: url } : { img: url }) : {}),
      ...vise(v)
    });
    BV.dire('Publié');
  });
  /* un set de tennis ou de padel : 6-0 à 6-4, 7-5, 7-6 */
  const setBon = (a, b) => {
    const h = Math.max(a, b),
      p = Math.min(a, b);
    return (h === 6 && p <= 4) || (h === 7 && (p === 5 || p === 6));
  };
  M.setBon = setBon;
  /* les sets saisis dans un formulaire → [[6,4],[7,5]] ; une erreur dit ce qui manque */
  BV.sets = v => {
    const s = [1, 2, 3]
      .map(n => [v['a' + n], v['b' + n]])
      .filter(x => x[0] !== '' || x[1] !== '')
      .map(x => x.map(Number));
    if (s.length < 2) throw new Error('Note au moins deux sets.');
    if (!s.every(([a, b]) => setBon(a, b))) throw new Error('Un set se finit 6-0 à 6-4, 7-5 ou 7-6.');
    const g = s.filter(([a, b]) => a > b).length;
    if (s.length === 2 && g === 1) throw new Error('Un set partout : il manque le troisième.');
    return { s, gagne: g > s.length / 2 };
  };
  BV.envoi('resultat', v => {
    const { s, gagne } = BV.sets(v);
    if (gagne !== (v.w === '1')) throw new Error(`Avec ce score, le match est ${gagne ? 'gagné' : 'perdu'}. Vérifie.`);
    const res = {
      w: gagne ? 1 : 0,
      opp: BV.sur(v.opp),
      or: BV.sur(v.or),
      sc: s.map(x => x.join('-')).join(' '),
      ctx: BV.sur([v.ctx, v.avec ? 'avec ' + v.avec : ''].filter(Boolean).join(' · ')),
      perf: v.perf,
      fin: v.fin,
      at: Date.now()
    };
    publier({ kind: 'perf', res });
    D.modifier('member', D.moi, m => (m.res = [res].concat(m.res || [])));
    BV.dire(gagne ? 'Bravo !' : 'C’est noté', 'Ton match est dans ton palmarès.');
  });
  BV.envoi('sondage', v => {
    const o = [1, 2, 3, 4, 5, 6].map(n => v['o' + n]).filter(Boolean);
    publier({ kind: 'poll', q: BV.sur(v.q), opts: o.map(x => [BV.sur(x), 0]), close: v.close || '', myBy: {} });
    BV.dire('Sondage lancé');
  });

  /* ---------- annonce ou événement (équipe) ---------- */
  function annonce(p) {
    const e = p || {},
      ev = e.kind === 'event';
    BV.feuille(p ? 'Modifier la publication' : 'Annonce ou événement', {
      nom: 'annonce',
      id: e.id || '',
      bouton: p ? 'Enregistrer' : 'Publier',
      corps: `${
        p
          ? ''
          : BV.segments(
              'sorte',
              'Sorte',
              [
                ['annonce', 'Annonce'],
                ['event', 'Événement'],
                ['stage', 'Stage']
              ],
              'annonce'
            )
      }${BV.champ('title', 'Titre', BV.net(e.title), { max: 120, requis: ev })}${BV.champ('body', 'Texte', BV.net(e.body), { long: true, lignes: 4 })}<div class="bv-si" data-si-event${ev ? '' : ' hidden'}><div class="bv-champs-2">${BV.champ('d', 'Date', e.d, { type: 'date' })}${BV.champ('d2', 'Jusqu’au', e.d2, { type: 'date' })}</div><div class="bv-champs-2">${BV.champ('h1', 'De', BV.versChamp(e.h1), { type: 'time' })}${BV.champ('h2', 'À', BV.versChamp(e.h2), { type: 'time' })}</div>${BV.champ('place', 'Lieu', BV.net(e.place), { max: 120 })}<div class="bv-champs-2">${BV.champ('cap', 'Places', e.cap || '', { mode: 'numeric', max: 4 })}${BV.champ('price', 'Prix', BV.net(e.price), { max: 30 })}</div>${BV.inter('reg', 'Inscription dans l’appli', e.reg !== 'ext', 'cocher')}</div>${BV.fichier('photo', e.img ? 'Changer la photo' : 'Ajouter une photo')}${p ? '' : qui()}`
    });
  }
  document.addEventListener('click', ev => {
    const s = ev.target.closest('[data-seg-nom="sorte"] .segment'),
      sp = ev.target.closest('#bv-f-partie [data-seg-nom="sport"] .segment');
    if (s) {
      const z = s.closest('form').querySelector('[data-si-event]');
      z.hidden = s.dataset.valeur === 'annonce';
    }
    if (sp) sp.closest('form').querySelector('[data-niveaux]').innerHTML = niveauxPartie(sp.dataset.valeur);
  });
  BV.A.modifierPub = d => {
    const p = D.get('post', d.id);
    if (p) annonce(p);
  };
  BV.envoi('annonce', async (v, f) => {
    const id = f.dataset.id,
      e = id && D.get('post', id),
      ev = e ? e.kind === 'event' : v.sorte !== 'annonce';
    if (!v.title && !v.body) throw new Error('Écris un titre ou un texte.');
    if (ev && (!v.title || !v.d)) throw new Error('Un événement a besoin d’un titre et d’une date.');
    if (ev && v.d2 && v.d2 < v.d) throw new Error('La date de fin est avant le début.');
    const img = await BV.envoyerMedia(fichierDe(f, 'photo')),
      o = { title: BV.sur(v.title), body: BV.sur(v.body) };
    if (img) o.img = img;
    if (ev) {
      const h1 = BV.deChamp(v.h1),
        h2 = BV.deChamp(v.h2);
      Object.assign(o, {
        d: v.d,
        d2: v.d2 || '',
        h1,
        h2,
        date: BV.dateDe(v.d, v.d2, h1, h2),
        place: BV.sur(v.place),
        cap: +v.cap || '',
        price: BV.sur(v.price),
        reg: v.reg ? 'int' : 'ext'
      });
    }
    if (e) D.modifier('post', id, p => Object.assign(p, o));
    else
      publier({
        by: 'club',
        wr: D.moi,
        kind: ev ? 'event' : 'annonce',
        ...(ev ? { myBy: {} } : {}),
        ...(v.sorte === 'stage' ? { stage: true } : {}),
        ...o,
        ...vise(v)
      });
    BV.dire(e ? 'Modifié' : 'Publié');
  });
  BV.annonce = annonce;

  /* ---------- écrire : le champ du bas d'une discussion ou de commentaires ---------- */
  BV.composer = (ref, invite, partage) =>
    `<form class="bv-composer" data-form="ecrire" data-id="${esc(ref)}" data-brouillon="${esc(ref)}" autocomplete="off">${partage ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="partagerDans" data-id="${esc(ref)}" aria-label="Partager une partie ou un événement">${P('plus')}</button>` : ''}<span class="bv-champ-msg"><textarea class="bv-saisie" name="x" rows="1" placeholder="${esc(invite)}" aria-label="${esc(invite)}"></textarea><label class="bouton-picto bouton-picto--plat bv-joindre" aria-label="Joindre une photo">${P('photo')}<input type="file" name="photo" accept="image/*"></label></span><button class="bouton-picto bv-envoyer" type="submit" aria-label="Envoyer">${P('envoyer')}</button></form>`;
  BV.envoi('ecrire', async (v, f) => {
    const m = fichierDe(f, 'photo');
    if (!v.x && !m) return false;
    const img = await BV.envoyerMedia(m),
      ref = f.dataset.id,
      zone = f.querySelector('textarea');
    zone.value = '';
    f.reset();
    if (ref.startsWith('s:')) BV.ecrireSuivi(ref.slice(2), v.x, img);
    else
      D.modifier('msg', BV.nouvelId('m'), o =>
        Object.assign(o, {
          ref,
          by: D.moi,
          at: Date.now(),
          x: v.x,
          ...(img ? { img } : {}),
          ...(BV.repondA && BV.repondA.ref === ref ? { rep: BV.repondA.id } : {})
        })
      );
    BV.repondA = null;
    window.Colonnes.bas();
    return false;
  });
  // Entrée envoie, Maj + Entrée va à la ligne (au clavier d'un ordinateur seulement)
  document.addEventListener('keydown', ev => {
    if (
      ev.key !== 'Enter' ||
      ev.shiftKey ||
      ev.isComposing ||
      !ev.target.matches('.bv-saisie') ||
      !matchMedia('(pointer: fine)').matches
    )
      return;
    ev.preventDefault();
    ev.target.form.requestSubmit();
  });
  document.addEventListener('input', ev => {
    if (!ev.target.matches('.bv-saisie')) return;
    ev.target.style.height = 'auto';
    ev.target.style.height = Math.min(ev.target.scrollHeight, 160) + 'px';
    if (BV.jEcris) BV.jEcris(ev.target.form.dataset.id);
  });
  BV.A.oterMessage = async d => {
    if (
      await BV.confirmer({
        titre: 'Supprimer ce message ?',
        texte: 'Il disparaît pour tout le monde.',
        oui: 'Supprimer',
        danger: true
      })
    )
      D.supprimer('msg', d.id);
  };
  BV.A.messagesAnciens = d => D.lireAnciens(d.ref).catch(e => BV.dire('Pas de réseau', e.message, 'erreur'));
})();
