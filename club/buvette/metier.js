/* Nouvelle /Buvette — buvette/metier.js : ce que veulent dire les données pour un adhérent
   (personnes, cours, publications, tournois, agenda, discussions). Les calculs partagés avec le serveur passent par REGLES. */
(function () {
  const BV = window.BV,
    D = BV.D,
    R = window.REGLES;
  const M = (BV.M = {});

  /* ---------- personnes et droits ---------- */
  const EQUIPE = ['bureau', 'coach', 'anim'];
  M.fiche = k => D.get('member', k) || {};
  M.conf = () => D.get('conf', 'main') || {};
  M.info = () => M.conf().info || {};
  M.nomClub = () => D.nomDe(D.club) || BV.net(M.conf().name) || 'Mon club';
  M.nom = k => (k === 'club' ? M.nomClub() : BV.net(M.fiche(k).n) || 'Adhérent');
  M.photo = k => BV.image(k === 'club' ? M.conf().logo || M.conf().logoL : M.fiche(k).photo);
  M.roleDe = k => (k === D.moi ? D.role : (D.roles || {})[k]) || 'mem';
  M.bureau = () => D.role === 'bureau';
  M.equipe = () => EQUIPE.includes(D.role);
  M.enseigne = () => D.role === 'bureau' || D.role === 'coach';
  M.enfants = () => (M.fiche(D.moi).kids || []).filter(k => D.get('member', k));
  M.mes = () => [D.moi, ...M.enfants()];
  M.estMien = k => M.mes().includes(k);
  M.adherents = () =>
    D.uneFois('adherents', () =>
      D.liste('member')
        .filter(m => m.n && !m.req && !m.parti)
        .sort((a, b) => BV.plat(BV.net(a.n)).localeCompare(BV.plat(BV.net(b.n))))
    );
  M.enseignants = () =>
    M.adherents().filter(m => M.roleDe(m.id) === 'coach' || D.liste('group').some(g => g.coach === m.id && !g.old));
  M.niveau = k => {
    const m = M.fiche(k);
    return [m.pl ? 'Padel ' + m.pl : '', m.r && m.r !== 'NC' ? 'Tennis ' + m.r : ''].filter(Boolean).join(' · ');
  };
  M.bloque = k => (D.prefs().blocked || []).includes(k);
  M.points = k => (D.scores || {})[k] || 0;

  /* ---------- mes cours ---------- */
  M.groupes = () =>
    D.liste('group')
      .filter(g => g.type === 'train' && !g.old)
      .concat(D.liste('cours'));
  M.groupe = id => D.get('group', id) || D.get('cours', id);
  M.membres = g => (g.mem || []).concat(g.ext || []);
  M.idSeance = (g, d) => g.id + '.' + d;
  M.reponse = (g, d, k) => ((g.resp || {})[d] || {})[k] || (((g.abs || {})[d] || []).includes(k) ? 'no' : '');
  const seance = (g, d) =>
    D.get('seance', M.idSeance(g, d)) || D.liste('seance').find(s => s.g === g.id && s.d === d) || null;
  /* toutes les séances d'une période : les miennes et celles de mes enfants (x.k : pour qui) */
  M.seances = (du, au, qui) =>
    D.uneFois(`seances ${du} ${au} ${qui || ''}`, () => {
      const out = [],
        cles = qui ? [qui] : M.mes();
      M.groupes().forEach(g => {
        const miens = cles.filter(k => M.membres(g).includes(k) || (g.coach === k && k === D.moi));
        if (!miens.length) return;
        for (let d = g.once || du; d <= (g.once || au); d = BV.plus(d, 1)) {
          if (d < du || d > au || !R.trainOn(g, d)) continue;
          const s = seance(g, d);
          miens.forEach(k =>
            out.push({
              g,
              d,
              k,
              s,
              id: M.idSeance(g, d),
              h: R.hAt(g, d),
              dur: R.durAt(g, d),
              coach: R.coachDe(g, d, s),
              annulee: (g.cancel || []).includes(d),
              lieu: BV.net((g.loc || {})[d] || g.defLoc || '')
            })
          );
        }
      });
      return out.sort((a, b) => a.d.localeCompare(b.d) || BV.minutes(a.h) - BV.minutes(b.h));
    });
  /* pas encore finie : la séance de ce matin n'est plus « ta prochaine » */
  M.aVenir = x => {
    const a = BV.auj(),
      t = new Date();
    return x.d > a || (x.d === a && BV.minutes(x.h) + R.durMin(x.dur) > t.getHours() * 60 + t.getMinutes());
  };
  M.prochaines = qui => {
    const a = BV.auj();
    return M.seances(a, BV.plus(a, 60), qui).filter(x => M.aVenir(x) && !x.annulee);
  };
  M.repondre = (g, d, k, v) =>
    D.modifier(D.get('group', g.id) ? 'group' : 'cours', g.id, o => {
      o.resp = o.resp || {};
      o.resp[d] = o.resp[d] || {};
      if (v) o.resp[d][k] = v;
      else delete o.resp[d][k];
      // une absence notée à l'ancienne ne doit pas survivre à un « je viens »
      if (v !== 'no' && o.abs && (o.abs[d] || []).includes(k)) o.abs[d] = o.abs[d].filter(x => x !== k);
    });

  /* ---------- publications ---------- */
  M.auteur = p => (p.by && p.by !== 'club' && D.get('member', p.by) ? p.by : 'club');
  const cachees = () => D.prefs().cachees || [];
  M.publications = () =>
    D.uneFois('publications', () =>
      D.liste('post')
        .filter(p => !p.arch && !M.bloque(p.by) && !cachees().includes(p.id))
        .sort((a, b) => (b.at || 0) - (a.at || 0))
    );
  const HORS_MUR = ['jatour', 'jaint', 'idee'];
  /* quand une publication est arrivée sur le mur : le jour du partage s'il y en a eu un (un tournoi, un événement
     mis sur le mur plus tard), sinon celui où elle a été écrite */
  M.surMurLe = p => Math.max(+p.murAt || 0, +p.at || 0);
  M.mur = () =>
    M.publications()
      .filter(p => (p.promo || p.pin || (p.mur !== false && !HORS_MUR.includes(p.kind))) && p.kind !== 'idee')
      .sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || M.surMurLe(b) - M.surMurLe(a));
  M.commentaires = id => M.fil('p:' + id);
  M.fil = ref => D.uneFois('fil ' + ref, () => (parRef().get(ref) || []).filter(m => !M.bloque(m.by)));
  const parRef = () =>
    D.uneFois('messages par discussion', () => {
      const m = new Map();
      D.liste('msg').forEach(x => (m.has(x.ref) ? m.get(x.ref).push(x) : m.set(x.ref, [x])));
      m.forEach(l => l.sort((a, b) => (a.at || 0) - (b.at || 0)));
      return m;
    });
  M.aime = p => (p.likers || []).includes(D.moi);
  M.aimer = id =>
    D.modifier('post', id, p => {
      const l = p.likers || [];
      p.likers = l.includes(D.moi) ? l.filter(k => k !== D.moi) : l.concat(D.moi);
    });
  /* qui a répondu quoi à un événement */
  M.inscrits = (p, v = 'yes') => Object.keys(p.myBy || {}).filter(k => p.myBy[k] === v);
  M.complet = p => +p.cap > 0 && M.inscrits(p).length >= +p.cap;
  M.repondreEvent = (id, k, v) =>
    D.modifier('post', id, p => {
      p.myBy = p.myBy || {};
      if (v == null) delete p.myBy[k];
      else p.myBy[k] = v;
    });
  const TOURNOI = p => p.kind === 'jatour' || p.kind === 'jaint' || (p.kind === 'event' && !!p.trn);
  M.estTournoi = TOURNOI;
  M.finDe = p => p.d2 || p.d || (p.play && p.play.d) || '';
  M.evenements = () => M.publications().filter(p => p.kind === 'event' && !p.trn && p.d);
  M.stages = () =>
    M.evenements()
      .filter(p => p.stage && M.finDe(p) >= BV.auj())
      .sort((a, b) => a.d.localeCompare(b.d));
  M.parties = () =>
    M.publications()
      .filter(p => p.kind === 'play' && p.play && (!p.play.d || p.play.d >= BV.auj()))
      .sort(
        (a, b) =>
          String(a.play.d || '9').localeCompare(String(b.play.d || '9')) ||
          BV.minutes(a.play.time) - BV.minutes(b.play.time)
      );
  M.reste = p => Math.max(0, (+p.play.places || 0) - (p.play.in || []).length);
  M.niveauPartie = y =>
    y.lo == null
      ? ''
      : y.sport === 'Tennis'
        ? y.lo === y.hi
          ? `Classement ${y.lo}`
          : `${y.lo} à ${y.hi}`
        : `Niveau ${y.lo}${y.hi && y.hi !== y.lo ? ' à ' + y.hi : ''}`;
  M.collectifs = () =>
    M.publications().filter(p => p.kind === 'niveaux' && p.nv && (p.nv.dates || []).some(d => d >= BV.auj()));
  M.tournois = () =>
    M.publications()
      .filter(TOURNOI)
      .sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
  M.idees = () => M.publications().filter(p => p.kind === 'idee');

  /* ce qu'une publication raconte, en court : pour une ligne, une notification, un partage */
  const SORTES = {
    event: ['agenda', 'Événement'],
    play: ['jouer', 'Partie'],
    perf: ['trophee', 'Résultat'],
    padel: ['trophee', 'Résultat'],
    poll: ['statistiques', 'Sondage'],
    match: ['groupe', 'Rencontre'],
    result: ['groupe', 'Rencontre'],
    teamfinal: ['trophee', 'Fin de championnat'],
    journal: ['document', 'Actu'],
    comm: ['groupe', 'Commission'],
    cta: ['lien', 'Lien'],
    ad: ['etoile', 'Partenaires'],
    niveaux: ['cours', 'Cours par niveaux'],
    jatour: ['trophee', 'Tournoi'],
    jaint: ['trophee', 'Tournoi interne'],
    idee: ['info', 'Idée'],
    annonce: ['message', 'Annonce'],
    msg: ['message', 'Message']
  };
  M.sorte = p =>
    p.kind === 'event' && p.stage
      ? ['cours', 'Stage']
      : p.kind === 'niveaux' && p.nv && p.nv.mode === 'partie'
        ? ['jouer', 'Partie par niveaux']
        : SORTES[p.kind] || SORTES.annonce;
  M.titre = p => {
    const y = p.play || {},
      r = p.res || {};
    if (p.kind === 'play')
      return `${y.sport || 'Padel'} ${y.d ? BV.quand(y.d).toLowerCase() : BV.net(y.date)}${y.time ? ' à ' + y.time : ''}`;
    if (p.kind === 'perf') return r.w ? `Victoire ${BV.net(r.sc)}` : `Match joué ${BV.net(r.sc)}`;
    if (p.kind === 'padel')
      return `${BV.net((p.pres || {}).place) || 'Tournoi joué'} · ${BV.net((p.pres || {}).t || (p.pres || {}).name || 'tournoi de padel')}`;
    if (p.kind === 'poll') return BV.net(p.q);
    if (p.kind === 'journal') return BV.net((D.get('art', p.art) || {}).title) || 'Actu du club';
    if (p.kind === 'match' || p.kind === 'result') {
      const x = D.get('rec', p.rec || p.match) || {};
      return `${M.nomEquipe(x.tid)} – ${BV.net(x.opp) || 'adversaire'}${x.fin ? ' : ' + x.fin.join(' à ') : ''}`;
    }
    if (p.kind === 'teamfinal')
      return `${M.nomEquipe(p.tid)} : ${BV.net((p.final || {}).out) || 'championnat terminé'}`;
    if (p.kind === 'niveaux')
      return BV.net(p.title || p.nv.theme) || (p.nv.mode === 'cours' ? 'Cours par niveaux' : 'Partie par niveaux');
    if (p.kind === 'jatour' || p.kind === 'jaint') return BV.net(p.title || (p.ja || {}).jaName) || 'Tournoi';
    if (p.kind === 'comm') return BV.net(p.title || (D.get('comm', p.comm) || {}).name);
    return BV.net(p.title);
  };

  /* ---------- équipes et rencontres ---------- */
  M.equipes = () => D.liste('group').filter(g => g.type === 'team' && !g.old);
  M.champ = g => D.get('champ', (g || {}).champ) || {};
  M.nomEquipe = id => {
    const g = D.get('group', id);
    return g ? BV.net(g.name) || BV.net(M.champ(g).name) || 'Équipe' : M.nomClub();
  };
  M.dansEquipe = g => (g.mem || []).some(M.estMien) || M.estMien(g.cap);
  M.mesEquipes = () => M.equipes().filter(M.dansEquipe);
  M.gereEquipe = g => !!g && (M.equipe() || g.cap === D.moi);
  M.rencontres = () => D.liste('rec').sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
  M.ecrireConv = (id, k, v) => D.modifier('rec', id, r => ((r.conv = r.conv || {})[k] = v));

  /* ---------- tournois /Pista ---------- */
  M.inscriptionJa = (p, k) => ((p.ja || {}).list || []).find(x => x.k1 === k || x.k2 === k || x.k === k || x.kid === k);
  M.etatTournoi = p => {
    const j = p.ja || {},
      a = BV.auj();
    if (j.status === 'done' || M.finDe(p) < a) return 'fini';
    if (j.status === 'live' || j.status === 'playing' || (p.d && p.d <= a)) return 'direct';
    return 'avenir';
  };

  /* ---------- agenda : tout ce qui a une date ---------- */
  M.agenda = (du, au, tout) =>
    D.uneFois(`agenda ${du} ${au} ${!!tout}`, () => {
      const out = [];
      M.seances(du, au).forEach(x =>
        out.push({
          type: 'cours',
          d: x.d,
          h: x.h,
          dur: x.dur,
          titre: BV.net(x.g.name) || 'Cours',
          detail: [M.nom(x.coach), x.lieu].filter(Boolean).join(' · '),
          qui: x.k,
          seance: x,
          annule: x.annulee,
          moi: M.reponse(x.g, x.d, x.k),
          href: '#/seance/' + encodeURIComponent(x.id + '|' + x.k)
        })
      );
      if (tout)
        M.groupes()
          .filter(g => !g.once && !M.membres(g).some(M.estMien) && g.coach !== D.moi)
          .forEach(g => {
            for (let d = du; d <= au; d = BV.plus(d, 1))
              if (R.trainOn(g, d))
                out.push({
                  type: 'cours',
                  d,
                  h: R.hAt(g, d),
                  dur: R.durAt(g, d),
                  titre: BV.net(g.name) || 'Cours',
                  detail: M.nom(g.coach),
                  annule: (g.cancel || []).includes(d)
                });
          });
      M.publications().forEach(p => {
        const y = p.play;
        if (p.kind === 'play' && y && y.d >= du && y.d <= au) {
          const mien = p.by === D.moi || (y.in || []).some(M.estMien);
          if (mien || tout)
            out.push({
              type: 'partie',
              d: y.d,
              h: y.time,
              dur: y.dur,
              titre: `Partie de ${String(y.sport || 'padel').toLowerCase()}`,
              detail: mien
                ? `Avec ${
                    [p.by, ...(y.in || [])]
                      .filter(k => k !== D.moi)
                      .map(k => BV.prenom(M.nom(k)))
                      .join(', ') || 'personne pour l’instant'
                  }`
                : `${BV.pluriel(M.reste(p), 'place')} · ${M.niveauPartie(y)}`,
              moi: mien ? 'ok' : '',
              href: '#/publication/' + p.id
            });
          return;
        }
        if (!p.d || p.d > au || M.finDe(p) < du || !(p.kind === 'event' || TOURNOI(p))) return;
        const mien = M.mes().some(k => (p.myBy || {})[k] === 'yes' || M.inscriptionJa(p, k));
        if (!mien && !tout) return;
        const t = TOURNOI(p);
        for (let d = p.d < du ? du : p.d; d <= M.finDe(p) && d <= au; d = BV.plus(d, 1))
          out.push({
            type: t ? 'tournoi' : 'event',
            d,
            h: p.h1 || (p.ja || {}).time || '',
            fin: p.h2,
            titre: M.titre(p),
            detail: BV.net(p.place),
            moi: mien ? 'ok' : '',
            href: (t ? '#/tournoi/' : '#/evenement/') + p.id
          });
      });
      M.collectifs().forEach(p =>
        (p.nv.dates || [])
          .filter(d => d >= du && d <= au)
          .forEach(d => {
            const mien = (p.nv.tiers || []).some(t => ((p.nv.ins || {})[d + '|' + t.id] || []).some(M.estMien));
            if (mien || tout)
              out.push({
                type: 'cours',
                d,
                h: p.nv.time,
                dur: p.nv.dur,
                titre: M.titre(p),
                detail: BV.net(p.nv.place),
                moi: mien ? 'ok' : '',
                href: '#/publication/' + p.id
              });
          })
      );
      M.rencontres().forEach(r => {
        const g = D.get('group', r.tid);
        if (!r.d || r.d < du || r.d > au || !g || !(tout || M.dansEquipe(g))) return;
        out.push({
          type: 'tournoi',
          d: r.d,
          h: r.h,
          titre: `${M.nomEquipe(r.tid)} – ${BV.net(r.opp)}`,
          detail: BV.net(r.comp),
          moi: M.mes().some(k => (r.conv || {})[k] === 'ok') ? 'ok' : '',
          href: '#/rencontre/' + r.id
        });
      });
      return out.sort((a, b) => a.d.localeCompare(b.d) || BV.minutes(a.h) - BV.minutes(b.h));
    });

  /* ---------- discussions : c:<canal>, s:<élève> (son suivi avec ses enseignants) ---------- */
  M.canalOuvert = c => M.equipe() || R.chanOuvert(c, D.get('group', c.id), M.mes());
  const suivis = () => {
    const m = new Map();
    D.liste('suivi').forEach(s => (m.has(s.to) ? m.get(s.to).push(s) : m.set(s.to, [s])));
    return m;
  };
  M.suivi = k => D.uneFois('suivi ' + k, () => (suivis().get(k) || []).sort((a, b) => (a.at || 0) - (b.at || 0)));
  M.luAt = cid => +((D.prefs().read || {})[cid[0] === 's' ? 'suivi-' + cid.slice(2) : cid.slice(2)] || 0);
  M.marquerLu = (cid, at) => {
    if (!at || M.luAt(cid) >= at) return;
    setTimeout(() =>
      D.garderPref(p => {
        (p.read = p.read || {})[cid[0] === 's' ? 'suivi-' + cid.slice(2) : cid.slice(2)] = at;
        if (cid[0] === 'c') ['dl', 'rdl'].forEach(n => repere(p, n, cid.slice(2), at));
      })
    );
  };
  /* « reçu » (dl) et « lu » (rdl) : jusqu'à quel message, et à quelle heure ; les 30 derniers repères par discussion */
  const repere = (p, nom, id, at) => {
    const l = ((p[nom] = p[nom] || {})[id] = p[nom][id] || []);
    if (at <= (l.length ? l[l.length - 1][0] : 0)) return;
    l.push([at, Date.now()]);
    if (l.length > 30) l.splice(0, l.length - 30);
  };
  const recuJusque = id => {
    const l = (D.prefs().dl || {})[id] || [],
      lu = +((D.prefs().read || {})[id] || 0);
    return Math.max(lu, l.length ? l[l.length - 1][0] : 0);
  };
  /* les messages arrivés sur cet appareil : leurs auteurs voient deux coches */
  M.noterRecus = () => {
    const l = D.liste('chan')
      .filter(M.canalOuvert)
      .map(c => [
        c.id,
        Math.max(
          0,
          ...M.fil('c:' + c.id)
            .filter(m => m.by !== D.moi)
            .map(m => m.at || 0)
        )
      ])
      .filter(([id, at]) => at > recuJusque(id));
    if (l.length) D.garderPref(p => l.forEach(([id, at]) => repere(p, 'dl', id, at)));
  };
  M.muet = id => (D.prefs().mute || []).includes(id);
  M.conversations = () =>
    D.uneFois('conversations', () => {
      const out = D.liste('chan')
        .filter(c => M.canalOuvert(c) && !c.arch)
        .map(c => {
          const l = M.fil('c:' + c.id),
            der = l[l.length - 1];
          return {
            cid: 'c:' + c.id,
            sorte: c.g === 'train' ? 'cours' : c.g === 'team' ? 'equipe' : 'club',
            nom: BV.net(c.name) || 'Discussion',
            at: (der && der.at) || c.at || 0,
            der,
            txt: der
              ? (der.by && der.by !== 'club' ? (der.by === D.moi ? 'Toi' : BV.prenom(M.nom(der.by))) + ' : ' : '') +
                (BV.net(der.x) || 'Photo')
              : BV.net(c.desc) || 'Pas encore de message',
            neufs: l.filter(m => m.by !== D.moi && (m.at || 0) > M.luAt('c:' + c.id)).length,
            muet: M.muet(c.id)
          };
        });
      M.mes().forEach(k => {
        const l = M.suivi(k);
        if (!l.length) return;
        const der = l[l.length - 1],
          profs = [...new Set(l.filter(x => x.by !== k && !M.estMien(x.by)).map(x => x.by))];
        out.push({
          cid: 's:' + k,
          sorte: 'cours',
          prive: true,
          qui: profs[0],
          nom: profs.map(M.nom).join(', ') || 'Mon enseignant',
          sous: k === D.moi ? 'Enseignant' : 'Pour ' + BV.prenom(M.nom(k)),
          at: der.at || 0,
          der,
          txt: (M.estMien(der.by) ? 'Toi : ' : '') + (BV.net(der.txt) || (der.k === 'video' ? 'Vidéo' : 'Bilan')),
          neufs: l.filter(m => !M.estMien(m.by) && (m.at || 0) > M.luAt('s:' + k)).length
        });
      });
      return out.sort((a, b) => b.at - a.at);
    });

  /* ---------- bar ---------- */
  M.carte = () => D.liste('bar').filter(b => b.on !== false);
  M.commandes = () => D.liste('order').filter(o => M.estMien(o.by) && o.st !== 'annule');
  /* jusqu'à quand réserver pour ce jour : la veille à l'heure choisie par le club */
  M.limiteBar = d => {
    const h =
        Number.isInteger(+M.info().barCut) && M.info().barCut !== '' && M.info().barCut != null ? +M.info().barCut : 20,
      x = BV.date(BV.plus(d, -1));
    x.setHours(h, 0, 0, 0);
    return x.getTime();
  };
  M.solde = () =>
    ((D.solde || {}).earned || 0) -
    D.liste('redeem')
      .filter(r => r.by === D.moi && r.st !== 'annule')
      .reduce((s, r) => s + (+r.pts || 0), 0);
  M.prix = t => parseFloat(String(t || '').replace(',', '.')) || 0;
  M.active = nom => (M.info().mods || {})[nom] !== false;
})();
