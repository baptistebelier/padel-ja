/* Nouvelle /Dojo — dojo/messages.js : les Messages et une conversation (maquettes Figma 156:2223 et 124:2).
   Trois affichages : la plus récente en haut avec ses filtres, les groupes en haut, ou dans l'ordre des prochains cours.
   Deux sortes de conversations, les mêmes que /Buvette :
   - avec un élève : le suivi (collection suivi, { to, by, k, txt, at }) ;
   - d'un groupe : sa discussion (collection chan, messages msg { ref: 'c:id', by, x, at }).
   Ce qui est lu est gardé sur l'appareil (dojo-lu) : rien n'est écrit au serveur pour ça. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    esc = DJ.esc;
  const S = (DJ.S.messages = { q: '', filtre: 'tout' });

  /* ---------- lu / non lu ---------- */
  const lus = () => {
    try {
      return JSON.parse(localStorage.getItem('dojo-lu') || '{}');
    } catch (e) {
      return {};
    }
  };
  const marquerLu = (cid, at) => {
    const l = lus();
    if ((l[cid] || 0) >= at) return;
    l[cid] = at;
    try {
      localStorage.setItem('dojo-lu', JSON.stringify(l));
    } catch (e) {
      /* stockage plein ou interdit : tant pis */
    }
  };

  /* ---------- les conversations ---------- */
  M.fil = cid => {
    const [sorte, id] = [cid.slice(0, 1), cid.slice(2)];
    if (sorte === 'e')
      return D.liste('suivi')
        .filter(s => s.to === id && s.txt)
        .map(s => ({ id: s.id, by: s.by, txt: s.txt, at: s.at || 0, k: s.k }))
        .sort((a, b) => a.at - b.at);
    return D.liste('msg')
      .filter(m => m.ref === 'c:' + id && (m.x || m.txt))
      .map(m => ({ id: m.id, by: m.by, txt: m.x || m.txt, at: m.at || 0 }))
      .sort((a, b) => a.at - b.at);
  };
  M.conversations = () => {
    const l = [];
    const eleves = new Set(D.liste('suivi').map(s => s.to));
    eleves.forEach(k => k && l.push({ cid: 'e:' + k, sorte: 'eleve', nom: M.nom(k) }));
    D.liste('chan').forEach(c => l.push({ cid: 'c:' + c.id, sorte: 'groupe', nom: c.name || 'Discussion' }));
    const vu = lus();
    return l
      .map(c => {
        const f = M.fil(c.cid),
          der = f[f.length - 1];
        return Object.assign(c, {
          der,
          at: der ? der.at : 0,
          nonLu: !!der && der.by !== D.moi && der.at > (vu[c.cid] || 0),
          neufs: f.filter(x => x.by !== D.moi && x.at > (vu[c.cid] || 0)).length
        });
      })
      .filter(c => c.der || c.sorte === 'groupe')
      .sort((a, b) => b.at - a.at);
  };
  M.conversationsAffichees = () => D.reunir(M.conversations).sort((a, b) => b.at - a.at);
  DJ.nonLus = () => M.conversationsAffichees().filter(c => c.nonLu).length;
  const titreConv = cid => {
    const id = cid.slice(2);
    return cid[0] === 'e' ? M.nom(id) : (D.get('chan', id) || {}).name || 'Discussion';
  };
  const sousTitreConv = cid => {
    const id = cid.slice(2);
    if (cid[0] === 'e') return M.situation ? M.situation(id).txt : '';
    const g = M.groupe(id);
    return g ? DJ.pluriel(M.eleves(g).length, 'élève') : 'Discussion du club';
  };

  /* ---------- la liste ---------- */
  const lien = c => '#/conversation/' + encodeURIComponent(D.ref(c, c.cid));
  const compte = c =>
    c.nonLu
      ? `<span class="nombre" aria-label="${DJ.pluriel(c.neufs, 'message à lire', 'messages à lire')}">${Math.min(c.neufs, 99)}</span>`
      : '';
  /* quand : le moment du dernier message, ou celui du prochain cours */
  const envoye = () => `<span class="dj-envoye">${P('cocher')}<span class="lecteur">Envoyé</span></span>`;
  const ligne = (c, choisi, quand) =>
    B.ligne({
      href: lien(c),
      classe: c.nonLu ? 'dj-non-lu' : '',
      choisie: c.cid === choisi && c.dans === D.club,
      gauche: c.sorte === 'eleve' ? DJ.avatar(c.nom) : B.vignette('groupe'),
      titre: c.nom,
      detail: c.der ? (c.der.by === D.moi ? 'Toi : ' : '') + c.der.txt.slice(0, 80) : 'Pas encore de message',
      sans: true,
      fin: `<span class="dj-fin"><span>${esc(quand == null ? (c.der ? DJ.moment(c.der.at) : '') : quand)}</span>${compte(c)}</span>`
    });
  const bloc = (titre, detail, l, choisi, quand) =>
    l.length ? B.bloc(titre, detail, l.map(c => ligne(c, choisi, quand && quand(c))).join('')) : '';
  /* la liste façon messagerie : la plus récente en haut, l'heure et le nombre à droite */
  const rang = (c, choisi) =>
    `<a class="ligne dj-conv${c.nonLu ? ' dj-non-lu' : ''}" href="${esc(lien(c))}"${c.cid === choisi && c.dans === D.club ? ' aria-selected="true"' : ''}>${c.sorte === 'eleve' ? DJ.avatar(c.nom) : `<span class="avatar">${P('groupe')}</span>`}<span class="ligne__textes"><span class="dj-conv__haut"><span class="ligne__titre">${esc(c.nom)}</span><time>${esc(c.der ? DJ.moment(c.der.at) : '')}</time></span><span class="dj-conv__bas"><span class="ligne__detail">${c.der ? (c.der.by === D.moi ? envoye() : '') + esc((c.der.by === D.moi ? 'Toi : ' : c.sorte === 'groupe' ? DJ.prenom(M.nom(c.der.by)) + ' : ' : '') + c.der.txt.slice(0, 90)) : 'Pas encore de message'}</span>${compte(c)}</span></span></a>`;
  const FILTRES = [
    ['tout', 'Tout', () => true],
    ['nonlus', 'Non lus', c => c.nonLu],
    ['groupes', 'Groupes', c => c.sorte === 'groupe'],
    ['eleves', 'Élèves', c => c.sorte === 'eleve']
  ];
  const filtres = l =>
    `<div class="filtres" role="group" aria-label="Quelles conversations">${FILTRES.map(([v, nom, garde]) => `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="messagesFiltre" data-id="${v}">${nom} <span class="filtre__nombre">${l.filter(garde).length}</span></button>`).join('')}</div>`;
  DJ.A.messagesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
  function parDate(l, choisi) {
    const f = l.filter(FILTRES.find(x => x[0] === S.filtre)[2]);
    return (
      filtres(l) +
      (f.length
        ? `<div class="liste rangs">${f.map(c => rang(c, choisi)).join('')}</div>`
        : DJ.etat('message', S.filtre === 'nonlus' ? 'Tout est lu' : 'Personne ici', ''))
    );
  }
  function groupesEnHaut(l, choisi) {
    const g = l.filter(c => c.sorte === 'groupe'),
      e = l.filter(c => c.sorte === 'eleve'),
      n = e.filter(c => c.nonLu).length;
    return (
      (g.length
        ? `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">Groupes</h2><span>${g.length}</span></div><div class="dj-ronds">${g
            .map(
              c =>
                `<a href="${esc(lien(c))}"${c.nonLu ? ' data-neuf' : ''}${c.cid === choisi && c.dans === D.club ? ' aria-current="true"' : ''}><span class="dj-rond">${esc(B.sigle(c.nom))}${compte(c)}</span><span>${esc(c.nom)}</span></a>`
            )
            .join('')}</div></section>`
        : '') + bloc('Élèves', n ? `${n} à lire` : String(e.length), e, choisi)
    );
  }
  /* le prochain cours de chaque conversation, dans les trois semaines */
  const avecCours = () =>
    D.reunir(() => {
      const auj = DJ.auj(),
        l = M.seances(auj, DJ.plus(auj, 21)).filter(x => !x.annulee);
      return M.conversations().map(c => {
        const id = c.cid.slice(2);
        return Object.assign(c, {
          cours: l.find(x => (c.sorte === 'eleve' ? M.eleves(x.g).includes(id) : x.g.id === id))
        });
      });
    });
  function parCours(l, choisi) {
    const avec = l
        .filter(c => c.cours)
        .sort((a, b) => a.cours.d.localeCompare(b.cours.d) || DJ.minutes(a.cours.h) - DJ.minutes(b.cours.h)),
      sans = l.filter(c => !c.cours),
      jours = [...new Set(avec.map(c => c.cours.d))],
      premier = jours[0],
      dans = premier ? B.dans(premier) : 9,
      tot =
        premier &&
        (dans === 0 ? 'Tu les vois aujourd’hui' : dans === 1 ? 'Tu les vois demain' : `Tu les vois ${B.jour(premier)}`),
      suite = jours.slice(1, 3),
      nomSuite = suite.map((d, i) => (i ? B.jour(d) : DJ.maj(B.jour(d)))).join(' et '),
      loin = c =>
        (B.dans(c.cours.d) < 7
          ? B.jourCourt(c.cours.d)
          : `${DJ.date(c.cours.d).getDate()} ${DJ.moisCourt(DJ.date(c.cours.d).getMonth())}`) +
        ' ' +
        B.heure(c.cours.h);
    return (
      (premier
        ? bloc(
            tot,
            DJ.jourLong(premier).split(' ').slice(1).join(' '),
            avec.filter(c => c.cours.d === premier),
            choisi,
            c => B.heure(c.cours.h)
          )
        : '') +
      bloc(
        nomSuite,
        '',
        avec.filter(c => suite.includes(c.cours.d)),
        choisi,
        loin
      ) +
      bloc(
        'Ensuite',
        '',
        avec.filter(c => jours.indexOf(c.cours.d) > 2),
        choisi,
        loin
      ) +
      bloc('Pas de cours prévu', '', sans, choisi)
    );
  }
  function liste(choisi) {
    const q = DJ.plat(S.q.trim()),
      v = DJ.affichage('messages'),
      tous = v === 'c' ? avecCours().sort((a, b) => b.at - a.at) : M.conversationsAffichees(),
      // celle qui est ouverte est lue : la liste et le titre disent le même nombre
      l = tous
        .map(c => (c.cid === choisi && c.dans === D.club ? Object.assign(c, { nonLu: false }) : c))
        .filter(c => !q || DJ.plat(c.nom).includes(q));
    return `<div class="pile dj-messages__liste">
      <div class="dj-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Élève ou groupe" value="${esc(S.q)}" data-saisie="messagesQ" aria-label="Rechercher une conversation"></label>${DJ.boutonAffichage('messages', true)}</div>
      ${
        l.length
          ? B.page((v === 'b' ? groupesEnHaut : v === 'c' ? parCours : parDate)(l, choisi))
          : DJ.etat(
              'message',
              tous.length ? 'Aucune conversation trouvée' : 'Pas encore de message',
              tous.length ? 'Essaie un autre nom.' : 'Écris à un élève ou à un groupe : il te répond dans /Buvette.',
              tous.length
                ? ''
                : `<button class="bouton bouton--principal" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Nouveau message</span></button>`
            )
      }
    </div>`;
  }

  /* ---------- une conversation ---------- */
  /* où la lecture s'était arrêtée : retenu tant que la discussion reste à l'écran, pour y poser « nouveaux messages » */
  let reprise = { cid: '', at: 0 };
  DJ.bulles = cid => {
    const f = M.fil(cid),
      groupe = cid[0] === 'c';
    if (reprise.cid !== cid || !document.querySelector('.discussion')) reprise = { cid, at: lus()[cid] || 0 };
    const neufs = reprise.at ? f.filter(m => m.at > reprise.at && m.by !== D.moi) : [];
    if (f.length) marquerLu(cid, f[f.length - 1].at);
    const jour = m => DJ.iso(new Date(m.at || 0)),
      suite = (a, b) => a && b && a.by === b.by && jour(a) === jour(b) && b.at - a.at < 6e5,
      heure = m => {
        const d = new Date(m.at || 0);
        return `${d.getHours()} h${d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''}`;
      },
      SORTES = { bilan: 'Bilan de séance', contenu: 'Contenu envoyé' };
    return f.length
      ? `<div class="dj-echanges">${f
          .map((m, i) => {
            const moi = m.by === D.moi,
              avant = suite(f[i - 1], m),
              apres = suite(m, f[i + 1]);
            return `${i && jour(f[i - 1]) === jour(m) ? '' : `<span class="dj-jour-fil">${esc(jour(m) === DJ.auj() ? 'Aujourd’hui' : DJ.jourLong(jour(m)))}</span>`}${m === neufs[0] ? `<p class="discussion__neufs">${esc(DJ.pluriel(neufs.length, 'nouveau message', 'nouveaux messages'))}</p>` : ''}<div class="dj-message${moi ? ' dj-message--moi' : ''}${avant ? ' dj-message--suite' : ''}">${groupe && !moi ? (apres ? '<span class="dj-message__qui"></span>' : `<span class="dj-message__qui">${DJ.avatar(M.nom(m.by), '32')}</span>`) : ''}<div class="dj-bulle${moi ? ' dj-bulle--moi' : ''}${apres ? '' : ' dj-bulle--fin'}">${groupe && !moi && !avant ? `<b>${esc(M.nom(m.by))}</b>` : ''}${SORTES[m.k] ? `<b>${SORTES[m.k]}</b>` : ''}<p>${esc(m.txt)}</p><span class="dj-bulle__heure">${esc(heure(m))}${moi ? envoye() : ''}</span></div></div>`;
          })
          .join('')}</div>`
      : DJ.etat(
          'message',
          'Pas encore de message',
          groupe ? 'Le premier message lance la discussion du groupe.' : 'Écris-lui : il te répond dans /Buvette.'
        );
  };
  DJ.discussion = (cid, fil) =>
    `<div class="discussion" data-fil="${esc(cid)}"><div class="discussion__fil">${fil || DJ.bulles(cid)}</div>${DJ.composer(cid)}</div>`;
  DJ.composer = cid =>
    `<form class="dj-composer" data-form="message" data-id="${esc(cid)}"><label class="dj-saisie"><span class="lecteur">Message</span><input name="txt" placeholder="Ton message" autocomplete="off" maxlength="2000" required></label><button class="bouton-picto dj-envoyer" type="submit" aria-label="Envoyer">${P('envoyer')}</button></form>`;
  function conversation(cid, enPage) {
    const tete = enPage
      ? ''
      : `<div class="dj-fiche__tete">${DJ.avatar(titreConv(cid))}<div class="entete__titres"><h2 class="entete__titre">${esc(titreConv(cid))}</h2><span class="entete__sous">${esc(sousTitreConv(cid))}</span></div>${cid[0] === 'e' ? `<a class="bouton bouton--surface bouton--petit" href="#/eleve/${encodeURIComponent(cid.slice(2))}">Fiche</a>` : M.groupe(cid.slice(2)) ? `<a class="bouton bouton--surface bouton--petit" href="#/groupe/${encodeURIComponent(cid.slice(2))}">Groupe</a>` : ''}</div>`;
    return enPage ? DJ.discussion(cid) : `<div class="dj-conversation">${tete}${DJ.discussion(cid)}</div>`;
  }

  const grand = () => matchMedia('(min-width: 1100px)').matches;
  DJ.ECRANS.messages = {
    choisir: cid => (S.choisi = cid),
    titre: () => {
      const n = DJ.nonLus();
      return ['Messages', n ? `${n} à lire` : 'Tout est lu'];
    },
    outilsTel: true,
    outils: () =>
      DJ.large()
        ? `<button class="bouton bouton--principal" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Message</span></button>`
        : `<button class="bouton-picto" type="button" data-a="nouveauMessage" aria-label="Nouveau message">${P('plus')}</button>`,
    corps: () => {
      if (!grand()) return liste('');
      const l = M.conversations(),
        cid = S.choisi && l.some(c => c.cid === S.choisi) ? S.choisi : (l[0] || {}).cid;
      return `<div class="colonnes dj-deux">${liste(cid)}${cid ? conversation(cid) : ''}</div>`;
    }
  };
  DJ.ECRANS.conversation = {
    parent: 'messages',
    menu: 'messages',
    titre: cid => [titreConv(cid), sousTitreConv(cid)],
    outils: cid =>
      cid[0] === 'e'
        ? `<a class="bouton-picto" href="#/eleve/${encodeURIComponent(cid.slice(2))}" aria-label="Fiche de l’élève">${P('joueur')}</a>`
        : M.groupe(cid.slice(2))
          ? `<a class="bouton-picto" href="#/groupe/${encodeURIComponent(cid.slice(2))}" aria-label="Le groupe">${P('groupe')}</a>`
          : '',
    corps: cid => conversation(cid, true)
  };

  /* ---------- gestes ---------- */
  DJ.envoyerMessage = (cid, txt) => {
    const id = cid.slice(2),
      at = Date.now();
    if (cid[0] === 'e')
      D.modifier('suivi', DJ.nouvelId('s'), s => Object.assign(s, { to: id, by: D.moi, k: 'msg', txt, at }));
    else D.modifier('msg', DJ.nouvelId('m'), m => Object.assign(m, { ref: 'c:' + id, by: D.moi, x: txt, at }));
    marquerLu(cid, at);
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="message"]');
    if (!f) return;
    ev.preventDefault();
    const txt = f.txt.value.trim();
    if (!txt) return;
    DJ.envoyerMessage(f.dataset.id, txt);
    f.txt.value = '';
    setTimeout(() => {
      const c = document.querySelector('[data-form="message"] input');
      if (c) c.focus();
      window.Colonnes.bas();
    }, 30);
  });
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'messagesQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const c = document.querySelector('[data-saisie="messagesQ"]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
  DJ.ouvrirConversation = cid => {
    S.choisi = cid;
    DJ.aller(grand() ? 'messages' : 'conversation', grand() ? '' : cid);
  };
  DJ.A.nouveauMessage = () => {
    const eleves = M.mesEleves(),
      groupes = M.mesGroupes().filter(g => !M.termine(g) && D.get('chan', g.id)),
      recents = M.conversations()
        .filter(c => c.sorte === 'eleve' && c.der)
        .slice(0, 3);
    const ligne = (cid, nom, fin) =>
      `<button class="ligne" type="button" data-fermer data-a="ouvrirConv" data-id="${esc(cid)}" data-nom="${esc(DJ.plat(nom))}">${DJ.avatar(nom)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span></span>${fin ? `<span class="ligne__fin">${esc(fin)}</span>` : ''}</button>`;
    const bloc = (titre, l, doublon) =>
      l.length
        ? `<section class="dj-destinataires"${doublon ? ' data-doublon' : ''}><h3 class="dj-sous-titre">${titre}</h3><div class="liste">${l.join('')}</div></section>`
        : '';
    DJ.panneau(
      'Nouveau message',
      DJ.ouCreer('nouveauMessage') +
        (eleves.length || groupes.length
          ? `<label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher un nom" data-destinataire aria-label="Rechercher un nom"></label>`
          : '') +
        bloc(
          'Groupes',
          groupes.map(g => ligne('c:' + g.id, g.name, DJ.pluriel(M.eleves(g).length, 'élève')))
        ) +
        bloc(
          'Écrits récemment',
          recents.map(c => ligne(c.cid, c.nom, DJ.moment(c.der.at))),
          true
        ) +
        bloc(
          'Tous les élèves',
          eleves.map(e => ligne('e:' + e.k, e.n))
        ) +
        `<p class="t-corps t-second" data-personne hidden>Personne à ce nom.</p>` +
        (eleves.length
          ? ''
          : DJ.etat('joueur', 'Pas encore d’élève', 'Ajoute des élèves à tes cours pour leur écrire.')),
      '',
      { sous: 'À un groupe ou à un élève' }
    );
  };
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-destinataire]')) return;
    const q = DJ.plat(ev.target.value.trim()),
      p = ev.target.closest('dialog');
    let n = 0;
    p.querySelectorAll('.dj-destinataires').forEach(b => {
      let ici = 0;
      b.querySelectorAll('.ligne').forEach(l => {
        // en cherchant, un élève déjà écrit n'apparaît qu'une fois
        l.hidden = !!q && ('doublon' in b.dataset || !l.dataset.nom.includes(q));
        if (!l.hidden) ici++;
      });
      b.hidden = !ici;
      n += ici;
    });
    p.querySelector('[data-personne]').hidden = !!n;
  });
  DJ.A.ouvrirConv = d => DJ.ouvrirConversation(d.id);
  /* « Écrire » sur une séance : la discussion du groupe, sinon l'élève d'un cours individuel */
  DJ.A.ecrire = d => {
    const x = M.trouver(d.id);
    if (!x) return DJ.aller('messages');
    if (D.get('chan', x.g.id)) return DJ.ouvrirConversation('c:' + x.g.id);
    const l = M.eleves(x.g);
    if (l.length === 1) return DJ.ouvrirConversation('e:' + l[0]);
    DJ.aller('messages');
  };
  DJ.A.eleveEcrire = d => DJ.ouvrirConversation('e:' + d.id);
})();
