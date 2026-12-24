/* Nouvelle /Dojo — dojo/messages.js : les Messages et une conversation (maquettes Figma 30:4828 et 30:4896).
   Deux sortes de conversations, les mêmes que /Buvette :
   - avec un élève : le suivi (collection suivi, { to, by, k, txt, at }) ;
   - d'un groupe : sa discussion (collection chan, messages msg { ref: 'c:id', by, x, at }).
   Ce qui est lu est gardé sur l'appareil (dojo-lu) : rien n'est écrit au serveur pour ça. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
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
          nonLu: !!der && der.by !== D.moi && der.at > (vu[c.cid] || 0)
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
  function liste(choisi) {
    const q = DJ.plat(S.q.trim()),
      tous = M.conversationsAffichees();
    const l = tous.filter(
      c =>
        (S.filtre === 'tout' || (S.filtre === 'eleves' ? c.sorte === 'eleve' : c.sorte === 'groupe')) &&
        (!q || DJ.plat(c.nom).includes(q))
    );
    const filtres = [
      ['tout', 'Tout'],
      ['eleves', 'Élèves'],
      ['groupes', 'Groupes']
    ];
    return `<div class="pile dj-messages__liste">
      <label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher une conversation" value="${esc(S.q)}" data-saisie="messagesQ" aria-label="Rechercher une conversation"></label>
      <div class="filtres" data-un-seul role="group" aria-label="Filtrer">${filtres.map(([v, n]) => `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="messagesFiltre" data-id="${v}">${S.filtre === v ? P('cocher') : ''}${n}</button>`).join('')}</div>
      ${
        l.length
          ? `<div class="liste">${l
              .map(
                c =>
                  `<a class="ligne${c.nonLu ? ' dj-non-lu' : ''}" href="#/conversation/${encodeURIComponent(D.ref(c, c.cid))}"${c.cid === choisi && c.dans === D.club ? ' aria-selected="true"' : ''}>${DJ.avatar(c.nom)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.nom)}</span><span class="ligne__detail">${esc(c.der ? `${c.der.txt.slice(0, 60)} · ${DJ.moment(c.der.at)}` : 'Pas encore de message')}</span></span>${c.nonLu ? '<span class="nombre" aria-label="Non lu">1</span>' : P('droite', 'ligne__chevron')}</a>`
              )
              .join('')}</div>`
          : DJ.etat(
              'message',
              tous.length ? 'Aucune conversation trouvée' : 'Pas encore de message',
              tous.length
                ? 'Essaie un autre nom ou un autre filtre.'
                : 'Écris à un élève ou à un groupe : il te répond dans /Buvette.'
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
    return f.length
      ? `<div class="dj-echanges">${f
          .map(m => {
            const moi = m.by === D.moi;
            return `${m === neufs[0] ? `<p class="discussion__neufs">${esc(DJ.pluriel(neufs.length, 'nouveau message', 'nouveaux messages'))}</p>` : ''}<div class="dj-message${moi ? ' dj-message--moi' : ''}"><div class="dj-bulle${moi ? ' dj-bulle--moi' : ''}"><p>${esc(m.txt)}</p></div><span class="t-petit t-second">${esc([moi ? '' : groupe || cid[0] === 'e' ? DJ.prenom(M.nom(m.by)) : '', DJ.moment(m.at)].filter(Boolean).join(' · '))}</span></div>`;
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
    `<form class="dj-composer" data-form="message" data-id="${esc(cid)}"><label class="champ"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" name="txt" placeholder=" " autocomplete="off" maxlength="2000" required><span class="champ__nom">Message</span></span></span></label><button class="bouton-picto bouton-picto--creux" type="submit" aria-label="Envoyer">${P('envoyer')}</button></form>`;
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
      return ['Messages', n ? DJ.pluriel(n, 'non lu', 'non lus') : ''];
    },
    outils: () =>
      `<button class="bouton bouton--principal" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Message</span></button>`,
    corps: () => {
      const fab = DJ.large()
        ? ''
        : `<button class="bouton bouton--principal dj-flottant" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Message</span></button>`;
      if (!grand()) return liste('') + fab;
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
  DJ.A.messagesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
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
