/* Nouvelle /Buvette — buvette/gestes-msg.js : ce qu'on fait d'un message.
   Au doigt : glisser vers la droite pour y répondre, glisser le sien vers la gauche pour voir qui l'a reçu et lu,
   appuyer longtemps pour réagir ou choisir. À la souris : un clic. Au clavier : le bouton « Options » de chaque message. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    // la seule place de l'appli où des emojis sont permis
    REACTIONS = ['👍', '❤️', '😂', '🔥', '👏', '😮'],
    AUTRES =
      '😍 🥰 😘 😎 🤩 🥳 😁 😅 🤣 😉 😇 🤗 🤔 🙄 😴 😢 😭 😱 😡 🤯 🥵 🥶 💪 🙏 🤝 👌 ✌️ 🤞 👎 👀 💯 ✅ ❌ ⚡ 🎾 🏆 🥇 🎯 🚀 🎉 🍻 ☕ 🍕 ☀️ 🌧️ 💔'.split(
        ' '
      );

  /* ---------- les options d'un message ---------- */
  const bouton = (m, x) =>
    `<button type="button" data-a="reaction" data-fermer data-id="${esc(m.id)}" data-v="${x}" aria-pressed="${(m.reBy || {})[D.moi] === x}">${x}</button>`;
  const infosPossibles = m => m.by === D.moi && String(m.ref || '')[0] === 'c';
  const quiReagit = m => {
    const l = Object.entries(m.reBy || {}).filter(([, x]) => x);
    return l.length
      ? `<p class="bv-qui-reagit">${l.map(([k, x]) => `<span>${esc(x)} ${esc(k === D.moi ? 'Toi' : BV.prenom(M.nom(k)))}</span>`).join('')}</p>`
      : '';
  };
  BV.A.optionsMsg = d => {
    const m = D.get('msg', d.id);
    if (!m) return;
    const l = (a, picto, titre, attr = '') =>
        BV.ligne({ a, id: m.id, picto, titre, chevron: false, attr: ' data-fermer' + attr }),
      mienne = (m.reBy || {})[D.moi],
      // ma réaction reste visible même si elle n'est pas parmi les six premières
      six = mienne && !REACTIONS.includes(mienne) ? [mienne].concat(REACTIONS.slice(0, 5)) : REACTIONS;
    BV.panneau(
      'Message',
      `<div class="bv-emojis" role="group" aria-label="Réagir">${six.map(x => bouton(m, x)).join('')}<button class="bv-emojis__plus" type="button" data-a="autresReactions" data-id="${esc(m.id)}" aria-label="Plus de réactions">${P('plus')}</button></div>${quiReagit(m)}${BV.liste(
        [
          l('repondre', 'repondre', 'Répondre'),
          infosPossibles(m) ? BV.ligne({ a: 'luPar', id: m.id, picto: 'oeil', titre: 'Qui l’a reçu, qui l’a lu' }) : '',
          BV.peutModifier(m) ? l('modifierMsg', 'crayon', 'Modifier') : '',
          m.x && !m.ko ? l('copierMsg', 'document', 'Copier le texte') : '',
          m.by === D.moi || M.equipe()
            ? l('oterMessage', 'corbeille', 'Supprimer', ' data-danger')
            : l('signalerMsg', 'attention', 'Signaler au bureau', ' data-danger')
        ].filter(Boolean)
      )}`
    );
  };
  BV.A.reagir = d => BV.A.optionsMsg(d);
  BV.A.autresReactions = d => {
    const m = D.get('msg', d.id);
    if (m)
      BV.panneau(
        'Réagir',
        `<div class="bv-emojis bv-emojis--tous" role="group" aria-label="Réagir">${REACTIONS.concat(AUTRES)
          .map(x => bouton(m, x))
          .join('')}</div>`
      );
  };

  /* ---------- qui a reçu, qui a lu ---------- */
  // en démonstration, personne d'autre n'est là : une partie du groupe a lu
  const essai = m => {
    const g = M.groupe(m.ref.slice(2)) || {},
      l = [...new Set([g.coach, g.cap, ...(M.membres(g) || [])])].filter(k => k && k !== D.moi && D.get('member', k)),
      lu = BV.statutDe(m.ref, m) === 'Lu par tous' ? l.length : Math.ceil(l.length / 2);
    return {
      read: l.slice(0, lu).map((key, i) => ({ key, at: m.at + (i + 1) * 4e5 })),
      delivered: l.slice(lu).map(key => ({ key, at: m.at + 6e4 })),
      waiting: []
    };
  };
  BV.A.luPar = async d => {
    const m = D.get('msg', d.id);
    if (!m || !infosPossibles(m)) return;
    const titre = 'Qui l’a lu';
    let r;
    if (D.mode !== 'live') r = essai(m);
    else if (D.enRoute('msg', m.id))
      return BV.panneau(titre, BV.etat('horloge', 'Pas encore parti', 'Ton message partira dès le retour du réseau.'));
    else {
      BV.panneau(titre, window.Socle.roue('Chargement'));
      try {
        r = await D.duClub('msginfo?id=' + encodeURIComponent(m.id));
      } catch (e) {
        return BV.panneau(titre, BV.etat('horsligne', 'Pas de réponse', e.message, '', 'erreur'));
      }
    }
    const n = x => (x || []).length,
      tous = n(r.read) + n(r.delivered) + n(r.waiting),
      bloc = (nom, l) =>
        n(l)
          ? BV.section(
              `${nom} · ${n(l)}`,
              BV.liste(
                l.map(x =>
                  BV.ligne({
                    href: '#/adherent/' + x.key,
                    attr: ' data-fermer',
                    avant: BV.visage(x.key, 32),
                    titre: M.nom(x.key),
                    detail: x.at ? BV.depuis(x.at) : '',
                    chevron: false
                  })
                )
              )
            )
          : '',
      etat = n(r.read) === tous ? 'Lu par tous' : n(r.waiting) ? 'Envoyé' : 'Reçu par tous';
    BV.panneau(
      titre,
      tous
        ? `<p class="bv-etat-msg">${BV.coches(etat)}<span aria-hidden="true">${etat === 'Lu par tous' ? etat : `Lu par ${n(r.read)} sur ${tous}`}</span></p>${bloc('Lu', r.read)}${bloc('Reçu, pas encore lu', r.delivered)}${bloc('Pas encore reçu', r.waiting)}`
        : '<p class="t-petit">Personne d’autre dans cette discussion.</p>'
    );
  };

  /* ---------- les gestes ---------- */
  const SEUIL = 56, // au-delà, lâcher déclenche
    LONG = 420; // ms d'appui
  let g = null,
    avale = 0;
  const vibre = () => navigator.vibrate && navigator.vibrate(10);
  const bouge = (el, x) => (el.style.transform = x ? `translateX(${x}px)` : '');
  const finir = () => {
    if (!g) return;
    const { el, glisse, vers, pret, repere } = g;
    clearTimeout(g.t);
    delete el.dataset.tenu;
    if (repere) repere.remove();
    const id = el.dataset.m;
    g = null;
    if (!glisse) return;
    avale = performance.now();
    [...el.children].forEach(x => {
      x.style.transition = 'transform .22s cubic-bezier(.2,.9,.3,1)';
      bouge(x, 0);
      setTimeout(() => (x.style.transition = ''), 240);
    });
    if (pret) BV.A[vers === 'droite' ? 'repondre' : 'luPar']({ id });
  };
  document.addEventListener('pointerdown', ev => {
    avale = 0;
    if (g) finir();
    const el = ev.pointerType !== 'mouse' && ev.isPrimary && ev.target.closest('[data-m][data-options]');
    if (!el || ev.target.closest('video, audio')) return;
    g = { el, id: ev.pointerId, x: ev.clientX, y: ev.clientY, m: D.get('msg', el.dataset.m) };
    if (!g.m) return void (g = null);
    // un bouton ou une réaction gardent leur propre toucher
    if (ev.target.closest('button:not(.bv-photo)')) return;
    el.dataset.tenu = '';
    g.t = setTimeout(() => {
      if (!g || g.glisse) return;
      delete el.dataset.tenu;
      g = null;
      avale = performance.now() + 1e4; // jusqu'au prochain toucher : le doigt est encore posé
      vibre();
      BV.A.optionsMsg({ id: el.dataset.m });
    }, LONG);
  });
  document.addEventListener('pointermove', ev => {
    if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x,
      dy = ev.clientY - g.y;
    if (!g.glisse) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return finir();
      if (Math.abs(dx) < 10) return;
      clearTimeout(g.t);
      delete g.el.dataset.tenu;
      g.vers = dx > 0 ? 'droite' : 'gauche';
      if (g.vers === 'gauche' && !infosPossibles(g.m)) return finir();
      g.glisse = true;
      g.el.setPointerCapture(g.id);
      g.repere = document.createElement('span');
      g.repere.className = 'bv-geste';
      g.repere.dataset.vers = g.vers;
      g.repere.setAttribute('aria-hidden', 'true');
      g.repere.innerHTML = P(g.vers === 'droite' ? 'repondre' : 'oeil');
      g.el.append(g.repere);
    }
    const sens = g.vers === 'droite' ? 1 : -1,
      loin = Math.max(0, dx * sens),
      x = Math.min(loin, SEUIL + (loin - SEUIL) * 0.25),
      pret = loin >= SEUIL;
    [...g.el.children].forEach(e => e !== g.repere && bouge(e, x * sens));
    g.repere.style.setProperty('--tire', Math.min(1, loin / SEUIL).toFixed(2));
    if (pret !== !!g.pret) {
      g.pret = pret;
      if (pret) g.repere.dataset.pret = '';
      else delete g.repere.dataset.pret;
      if (pret) vibre();
    }
  });
  document.addEventListener('pointerup', ev => g && ev.pointerId === g.id && finir());
  document.addEventListener('pointercancel', ev => {
    if (!g || ev.pointerId !== g.id) return;
    g.pret = false;
    finir();
  });
  // l'appui long d'Android ouvre aussi le menu du navigateur : le nôtre suffit
  document.addEventListener('contextmenu', ev => {
    const el = ev.target.closest && ev.target.closest('[data-m][data-options]');
    if (el && (g || avale)) ev.preventDefault();
  });
  document.addEventListener(
    'click',
    ev => {
      if (!ev.isTrusted || !avale || performance.now() - avale > 400) return;
      avale = 0;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true
  );
  /* à la souris, un clic sur la bulle ouvre les options ; un lien, une photo ou un bouton gardent leur geste */
  document.addEventListener('click', ev => {
    const z = ev.target.closest('[data-options] .bv-bulle');
    if (!z || ev.pointerType === 'touch' || ev.target.closest('a, button, video, audio') || String(getSelection()))
      return;
    BV.A.optionsMsg({ id: z.closest('[data-m]').dataset.m });
  });

  /* ---------- « reçu » : noté quand les messages arrivent sur l'appareil ---------- */
  let attend = 0;
  BV.apresDessin.push(() => {
    if (D.mode !== 'live' || attend) return;
    attend = setTimeout(() => {
      attend = 0;
      if (D.mode === 'live' && D.moi) M.noterRecus();
    }, 1500);
  });
})();
