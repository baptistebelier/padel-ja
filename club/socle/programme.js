/* Socle — le programme d'un stage, jour par jour (Figma 162:1530, version A). Partagé par /Buvette et /Dojo.
   Donnée : post.prog = { '2027-02-15': [{ h: '10 h', f: '10 h 20', t: intitulé, x: détail, p: picto }] }, textes échappés.
   Chaque appli l'installe avec ses briques (panneau, champ, message…) et dit où lire et où écrire :
   source(id) → { titre, jours, debut, prog, droit } ou null ; ecrire(id, prog) ; retour(id) → écran d'où l'on vient. */
(function () {
  const MAX = 20,
    DUREES = [15, 30, 45, 60],
    PICTOS = [
      ['balle', 'Balle'],
      ['jouer', 'Échauffement'],
      ['cours', 'Leçon'],
      ['bar', 'Pause'],
      ['trophee', 'Match'],
      ['etoile', 'Temps fort']
    ],
    JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  let H = null; // l'appli qui s'en sert
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const sur = s =>
    String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const net = s =>
    String(s == null ? '' : s)
      .replace(/<\/?[a-z][^>]*>/gi, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, '’')
      .replace(/&amp;/g, '&');
  const P = nom => window.Socle.picto(nom, 'picto');
  /* ---------- heures et jours ---------- */
  const min = h => {
    const m = /^(\d{1,2})\s*(?:h|:)\s*(\d{1,2})?/.exec(String(h || '').trim());
    return m ? +m[1] * 60 + (+m[2] || 0) : null;
  };
  const deux = n => String(n).padStart(2, '0');
  const heure = m => Math.floor(m / 60) + '\u00a0h' + (m % 60 ? '\u00a0' + deux(m % 60) : '');
  const range = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + deux(m % 60) : '');
  const champ = m => deux(Math.floor(m / 60)) + ':' + deux(m % 60);
  const duree = m => (m < 60 ? m + '\u00a0min' : heure(m));
  const date = d => new Date(d + 'T12:00:00');
  const nomJour = d => `${JOURS[date(d).getDay()]} ${date(d).getDate()}`;
  const court = d => JOURS[date(d).getDay()].slice(0, 3) + '.';
  const decaleJour = (d, n) => {
    const x = date(d);
    x.setDate(x.getDate() + n);
    return `${x.getFullYear()}-${deux(x.getMonth() + 1)}-${deux(x.getDate())}`;
  };
  const plur = (n, x) => `${n} ${x}${n > 1 ? 's' : ''}`;

  /* ---------- calculs ---------- */
  const copie = p => JSON.parse(JSON.stringify(p || {}));
  const trie = l => l.sort((a, b) => min(a.h) - min(b.h));
  /* les étapes d'un jour, lues avec prudence */
  const etapes = (prog, d) =>
    trie(((prog && Array.isArray(prog[d]) && prog[d]) || []).filter(e => e && min(e.h) != null && e.t).slice(0, MAX));
  const finDe = e => (min(e.f) == null ? min(e.h) : min(e.f));
  const total = (prog, jours) => jours.reduce((n, d) => n + etapes(prog, d).length, 0);
  const resume = (prog, jours) => {
    const n = total(prog, jours),
      vides = jours.filter(d => !etapes(prog, d).length).length;
    return !n
      ? 'Facultatif, à remplir quand tu veux'
      : plur(n, 'étape') + (vides ? `, ${plur(vides, 'jour')} à remplir` : ', tous les jours remplis');
  };
  /* les dates du stage changent : le programme suit, jour pour jour */
  const decaler = (prog, de, vers) => {
    if (!de || !vers || de === vers) return copie(prog);
    const n = Math.round((date(vers) - date(de)) / 864e5),
      o = {};
    Object.keys(prog || {}).forEach(d => (o[decaleJour(d, n)] = prog[d]));
    return o;
  };
  /* une étape change de place : les durées suivent l'étape, les pauses et l'heure de début restent */
  const deplacer = (liste, de, vers) => {
    const l = liste.map(e => ({ ...e, m: Math.max(0, finDe(e) - min(e.h)) })),
      trous = l.map((e, i) => (i ? Math.max(0, min(liste[i].h) - finDe(liste[i - 1])) : 0));
    let t = min(liste[0].h);
    l.splice(vers, 0, l.splice(de, 1)[0]);
    return l.map(({ m, ...e }, i) => {
      t += trous[i];
      const r = { ...e, h: range(t), f: range(t + m) };
      t += m;
      return r;
    });
  };
  const jourDefaut = (prog, jours) => {
    const auj = H.auj();
    return jours.includes(auj) ? auj : jours.find(d => etapes(prog, d).length) || jours[0];
  };

  /* ---------- lecture : ce que voit l'adhérent ---------- */
  const VU = {};
  const vu = (id, prog, jours) => (jours.includes(VU[id]) ? VU[id] : jourDefaut(prog, jours));
  const bande = (id, prog, jours, jour, mode) =>
    `<div class="prog-bande" role="group" aria-label="Les jours du stage">${jours
      .map(d => {
        const n = etapes(prog, d).length;
        return `<button type="button" data-a="progJour" data-id="${esc(id)}" data-mode="${mode}" data-d="${d}" aria-pressed="${d === jour}" aria-label="${esc(nomJour(d))}, ${n ? plur(n, 'étape') : 'pas de programme'}"><span>${court(d)}</span><b>${date(d).getDate()}</b><span>${mode === 'vu' ? (n ? P('balle') : '–') : n || '–'}</span></button>`;
      })
      .join('')}</div>`;
  const deroule = (prog, d) => {
    const l = etapes(prog, d);
    return `<div class="tri-bloc__tete"><h2 class="repertoire__titre">${nomJour(d)}</h2>${l.length ? `<span>${heure(min(l[0].h))} à ${heure(Math.max(...l.map(finDe)))}</span>` : ''}</div>${
      l.length
        ? `<ol class="carte prog-fil">${l
            .map(
              e =>
                `<li><span class="prog-fil__picto">${P(PICTOS.some(p => p[0] === e.p) ? e.p : 'balle')}</span><span class="prog-fil__texte"><span class="prog-fil__heure">${heure(min(e.h))}${finDe(e) > min(e.h) ? ' – ' + heure(finDe(e)) : ''}</span><b>${esc(net(e.t))}</b>${e.x ? `<span class="prog-fil__detail">${esc(net(e.x))}</span>` : ''}</span></li>`
            )
            .join('')}</ol>`
        : '<p class="t-petit t-second prog-vide">Le programme de ce jour arrive.</p>'
    }`;
  };
  const existe = (prog, jours) => total(prog, jours) > 0;
  /* le jour choisi, sans la bande (elle est déjà dans la carte du stage) */
  const duJour = (id, prog, jours) =>
    existe(prog, jours) ? `<section class="tri-bloc prog-jour">${deroule(prog, vu(id, prog, jours))}</section>` : '';
  const bandeVue = (id, prog, jours) => bande(id, prog, jours, vu(id, prog, jours), 'vu');
  const lecture = (id, prog, jours) =>
    existe(prog, jours)
      ? `<section class="prog-lecture"><div class="prog-carte">${bandeVue(id, prog, jours)}</div>${duJour(id, prog, jours)}</section>`
      : '';

  /* ---------- l'éditeur ---------- */
  const BROUILLONS = {};
  const brouillon = id => {
    const s = H.source(id);
    if (!s || !s.droit || !s.jours.length) return null;
    let e = BROUILLONS[id];
    if (!e || !e.change) e = BROUILLONS[id] = { prog: copie(s.prog), jour: e && e.jour, change: false };
    if (!s.jours.includes(e.jour)) e.jour = jourDefaut(e.prog, s.jours);
    return Object.assign(e, { titre: s.titre, jours: s.jours, debut: s.debut });
  };
  const change = (id, faire) => {
    const e = brouillon(id);
    faire(e);
    e.change = true;
    H.redessiner();
  };
  const bouton = (nom, a, id, picto, genre = 'surface') =>
    `<button class="bouton bouton--${genre} bouton--plein" type="button" data-a="${a}" data-id="${esc(id)}">${P(picto)}<span class="bouton__nom">${esc(nom)}</span></button>`;
  const page = id => {
    const e = brouillon(id);
    if (!e) return H.etat('horloge', 'Programme introuvable', 'Ouvre le stage, puis son programme.');
    const l = etapes(e.prog, e.jour),
      m = l.reduce((n, x) => n + finDe(x) - min(x.h), 0);
    return `<div class="prog"><div class="prog-carte">${bande(id, e.prog, e.jours, e.jour, 'edite')}</div>
      <section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${nomJour(e.jour)}</h2><span>${l.length ? `${plur(l.length, 'étape')}, ${duree(m)}` : 'Rien pour l’instant'}</span></div>${
        l.length
          ? `<ol class="prog-liste" data-prog-liste data-id="${esc(id)}">${l
              .map((x, i) => {
                const croise = i && min(x.h) < finDe(l[i - 1]);
                return `<li data-i="${i}"><button class="prog-etape" type="button" data-a="progEtape" data-id="${esc(id)}" data-i="${i}"><span class="prog-heure">${heure(min(x.h))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(net(x.t))}</span>${croise ? '<span class="ligne__detail prog-croise">Commence avant la fin de l’étape précédente</span>' : x.x ? `<span class="ligne__detail">${esc(net(x.x))}</span>` : ''}</span></button>${l.length > 1 ? `<button class="prog-poignee" type="button" data-prog-poignee aria-label="Déplacer ${esc(net(x.t))} : glisse, ou flèches haut et bas">${P('deplacer')}</button>` : ''}</li>`;
              })
              .join('')}</ol>`
          : ''
      }</section>
      ${l.length < MAX ? bouton('Ajouter une étape', 'progEtape', id, 'plus') : ''}${l.length && e.jours.length > 1 ? bouton(`Copier ${JOURS[date(e.jour).getDay()].toLowerCase()} sur d’autres jours`, 'progCopier', id, 'document') : ''}
      ${l.length ? `<p class="t-petit t-second">Touche une étape pour la modifier.${l.length > 1 ? ' Glisse-la pour changer l’ordre : les heures suivent.' : ''}</p>` : ''}
      ${bouton('Enregistrer le programme', 'progGarder', id, 'cocher', 'principal')}</div>`;
  };

  /* ---------- une étape, dans le panneau du bas ---------- */
  const puce = (nom, attr, oui) =>
    `<button class="filtre" type="button" aria-pressed="${!!oui}" ${attr}>${P('cocher')}${esc(nom)}</button>`;
  const memes = (a, b) => a.h === b.h && a.t === b.t;
  const ouvrirEtape = (id, i) => {
    const e = brouillon(id),
      l = etapes(e.prog, e.jour),
      x = i == null ? null : l[i],
      dernier = l[l.length - 1],
      h = x ? min(x.h) : dernier ? finDe(dernier) : min(e.debut) == null ? 540 : min(e.debut),
      f = Math.min(1439, x ? finDe(x) : h + 30),
      autres = e.jours.filter(d => d !== e.jour);
    H.panneau(
      x ? 'Une étape' : 'Nouvelle étape',
      `<form class="prog-form" id="prog-f" data-form="progEtape" data-id="${esc(id)}"${x ? ` data-i="${i}"` : ''} autocomplete="off">
        <div class="prog-deux">${H.champ('de', 'De', champ(Math.min(h, 1438)), { type: 'time', requis: true })}${H.champ('a', 'À', champ(f), { type: 'time', requis: true })}</div>
        <div class="prog-puces" data-prog-durees role="group" aria-label="Durée">${durees(f - h)}</div>
        ${H.champ('t', 'Intitulé', x ? net(x.t) : '', { max: 80, requis: true })}${H.champ('x', 'Détail (facultatif)', x ? net(x.x) : '', { max: 140 })}
        <div class="prog-groupe"><p class="t-petit-fort">Le picto</p><div class="prog-pictos" role="radiogroup" aria-label="Le picto">${PICTOS.map(([p, nom]) => `<label><input type="radio" name="p" value="${p}"${p === ((x && x.p) || 'balle') ? ' checked' : ''}><span>${P(p)}<span class="lecteur">${nom}</span></span></label>`).join('')}</div></div>
        ${autres.length ? `<div class="prog-groupe"><p class="t-petit-fort">Aussi ces jours-là</p><div class="prog-puces">${autres.map(d => puce(e.jours.length > 7 ? `${court(d)} ${date(d).getDate()}` : court(d), `data-prog-aussi="${d}"`, x && etapes(e.prog, d).some(y => memes(x, y)))).join('')}</div></div>` : ''}
      </form>`,
      `<button class="bouton bouton--principal bouton--plein" type="submit" form="prog-f">${P('cocher')}<span class="bouton__nom">${x ? 'Enregistrer l’étape' : 'Ajouter l’étape'}</span></button>${x ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="progSupprimer" data-id="${esc(id)}" data-i="${i}">${P('corbeille')}<span class="bouton__nom">Supprimer cette étape</span></button>` : ''}`,
      { sous: nomJour(e.jour) }
    );
    if (!x && matchMedia('(pointer: fine)').matches) document.querySelector('#prog-f [name="t"]').focus();
  };
  const durees = m =>
    (DUREES.includes(m) || m < 5 ? DUREES : DUREES.concat(m).sort((a, b) => a - b))
      .map(n => puce(duree(n), `data-prog-duree="${n}"`, n === m))
      .join('');
  const majDurees = f => {
    const a = min(f.elements.de.value),
      b = min(f.elements.a.value);
    f.querySelector('[data-prog-durees]').innerHTML = durees(a == null || b == null ? 0 : b - a);
  };
  document.addEventListener('focusin', ev => {
    if (ev.target.matches('#prog-f [name="de"]')) ev.target.dataset.avant = ev.target.value;
  });
  document.addEventListener('change', ev => {
    const f = ev.target.closest('#prog-f');
    if (!f || !['de', 'a'].includes(ev.target.name)) return;
    // l'étape commence plus tard : elle garde sa durée
    if (ev.target.name === 'de') {
      const avant = min(ev.target.dataset.avant || ev.target.defaultValue),
        fin = min(f.elements.a.value),
        de = min(ev.target.value);
      if (de != null && fin != null && avant != null && fin > avant)
        f.elements.a.value = champ(Math.min(1439, de + fin - avant));
      ev.target.dataset.avant = ev.target.value;
    }
    majDurees(f);
  });
  document.addEventListener('click', ev => {
    const n = ev.target.closest('[data-prog-duree]'); // les autres pastilles basculent seules (socle.js)
    if (n) {
      const f = n.closest('form'),
        de = min(f.elements.de.value);
      if (de == null) return;
      f.elements.a.value = champ(Math.min(1439, de + +n.dataset.progDuree));
      majDurees(f);
    }
  });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="progEtape"]');
    if (!f) return;
    ev.preventDefault();
    const v = n => f.elements[n].value.trim(),
      de = min(v('de')),
      a = min(v('a'));
    if (!v('t')) return H.dire('erreur', 'Écris un intitulé');
    if (de == null || a == null || a <= de)
      return H.dire('erreur', 'Heures à vérifier', 'La fin vient après le début.');
    const x = { h: range(de), f: range(a), t: sur(v('t')), x: sur(v('x')), p: f.elements.p.value || 'balle' },
      jours = [...f.querySelectorAll('[data-prog-aussi]')].map(b => [
        b.dataset.progAussi,
        b.getAttribute('aria-pressed') === 'true'
      ]);
    let plein = '';
    change(f.dataset.id, e => {
      const l = etapes(e.prog, e.jour),
        ancien = f.dataset.i === undefined ? null : l[+f.dataset.i];
      const poser = (d, garde) => {
        const m = etapes(e.prog, d).filter(y => !(ancien && memes(ancien, y)) && !memes(x, y));
        if (garde && m.length >= MAX) plein = d;
        else if (garde) m.push({ ...x });
        e.prog[d] = trie(m);
      };
      poser(e.jour, true);
      jours.forEach(([d, oui]) => poser(d, oui));
    });
    H.fermer();
    if (plein) H.dire('erreur', 'Journée pleine', `${nomJour(plein)} a déjà ${MAX} étapes.`);
  });

  /* ---------- glisser une étape ---------- */
  let G = null;
  document.addEventListener('pointerdown', ev => {
    const p = ev.target.closest('[data-prog-poignee]');
    if (!p || ev.button) return;
    ev.preventDefault();
    p.focus({ preventScroll: true });
    p.setPointerCapture(ev.pointerId);
    const li = p.closest('li'),
      tous = [...li.parentElement.children];
    G = { li, tous, y: ev.clientY, de: tous.indexOf(li), rects: tous.map(x => x.getBoundingClientRect()) };
    G.vers = G.de;
    li.dataset.tenue = '';
    li.parentElement.dataset.glisse = '';
  });
  document.addEventListener('pointermove', ev => {
    if (!G) return;
    const r = G.rects,
      dy = Math.max(r[0].top - r[G.de].top, Math.min(r[r.length - 1].bottom - r[G.de].bottom, ev.clientY - G.y)),
      haut = r[G.de].top + dy,
      bas = r[G.de].bottom + dy;
    G.vers = G.de;
    r.forEach((x, i) => {
      const milieu = x.top + x.height / 2;
      if (i < G.de && haut < milieu) G.vers = Math.min(G.vers, i);
      if (i > G.de && bas > milieu) G.vers = i;
    });
    G.li.style.transform = `translateY(${dy}px)`;
    G.tous.forEach((x, i) => {
      if (i === G.de) return;
      const s = i > G.de && i <= G.vers ? -1 : i < G.de && i >= G.vers ? 1 : 0;
      x.style.transform = s ? `translateY(${s * r[G.de].height}px)` : '';
    });
  });
  const bouge = (id, de, vers) => change(id, e => (e.prog[e.jour] = deplacer(etapes(e.prog, e.jour), de, vers)));
  const lacher = ev => {
    if (!G) return;
    const { li, tous, de, vers } = G,
      ol = li.parentElement;
    G = null;
    delete li.dataset.tenue;
    delete ol.dataset.glisse;
    tous.forEach(x => (x.style.transform = ''));
    if (ev.type === 'pointerup' && de !== vers) bouge(ol.dataset.id, de, vers);
  };
  document.addEventListener('pointerup', lacher);
  document.addEventListener('pointercancel', lacher);
  document.addEventListener('keydown', ev => {
    const p = ev.target.closest && ev.target.closest('[data-prog-poignee]');
    if (!p || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
    ev.preventDefault();
    const li = p.closest('li'),
      ol = li.parentElement,
      de = +li.dataset.i,
      vers = de + (ev.key === 'ArrowUp' ? -1 : 1);
    if (vers < 0 || vers >= ol.children.length) return;
    bouge(ol.dataset.id, de, vers);
    setTimeout(() => {
      const x = document.querySelector(`[data-prog-liste] > [data-i="${vers}"] [data-prog-poignee]`);
      if (x) x.focus();
    }, 60);
  });

  /* ---------- installer dans une appli ---------- */
  const installer = appli => {
    H = appli;
    const A = H.A;
    H.ECRANS.programme = {
      parent: H.parent,
      menu: H.menu,
      retour: id => H.retour(id),
      titre: id => {
        const e = brouillon(id);
        return ['Le programme', e ? `${net(e.titre)}, ${plur(e.jours.length, 'jour')}` : ''];
      },
      outilsTel: true,
      outils: id =>
        brouillon(id)
          ? `<button class="bouton-picto" type="button" data-a="progApercu" data-id="${esc(id)}" aria-label="Voir comme un adhérent">${P('oeil')}</button>`
          : '',
      corps: page
    };
    const apercu = id => {
      const e = brouillon(id);
      return (
        lecture(id, e.prog, e.jours) ||
        '<p class="t-petit t-second">Ajoute une première étape : le programme s’affichera ici.</p>'
      );
    };
    A.progJour = d => {
      if (d.mode === 'edite') brouillon(d.id).jour = d.d;
      else VU[d.id] = d.d;
      const z = document.querySelector('[data-prog-apercu]');
      if (d.mode === 'vu' && z && z.closest('dialog[open]')) z.innerHTML = apercu(d.id);
      else H.redessiner();
    };
    A.progApercu = d => {
      VU[d.id] = brouillon(d.id).jour;
      H.panneau('Vu par l’adhérent', `<div data-prog-apercu>${apercu(d.id)}</div>`);
    };
    A.progEtape = d => ouvrirEtape(d.id, d.i === undefined ? null : +d.i);
    A.progSupprimer = d => {
      const avant = copie(brouillon(d.id).prog);
      change(d.id, e => (e.prog[e.jour] = etapes(e.prog, e.jour).filter((_, i) => i !== +d.i)));
      H.fermer();
      window.Socle.message({
        etat: 'reussi',
        titre: 'Étape supprimée',
        action: { nom: 'Annuler', faire: h => (change(d.id, e => (e.prog = avant)), h.fermer()) }
      });
    };
    A.progCopier = d => {
      const e = brouillon(d.id),
        autres = e.jours.filter(x => x !== e.jour);
      H.panneau(
        `Copier ${nomJour(e.jour).toLowerCase()}`,
        `<div class="prog-form"><div class="prog-puces">${autres.map(x => puce(nomJour(x), `data-prog-aussi="${x}"`, !etapes(e.prog, x).length)).join('')}</div><p class="t-petit t-second">Un jour choisi qui a déjà un programme est remplacé.</p></div>`,
        `<button class="bouton bouton--principal bouton--plein" type="button" data-a="progColler" data-id="${esc(d.id)}">${P('cocher')}<span class="bouton__nom">Copier</span></button>`
      );
    };
    A.progColler = (d, b) => {
      const l = [...b.closest('dialog').querySelectorAll('[data-prog-aussi][aria-pressed="true"]')].map(
        x => x.dataset.progAussi
      );
      if (!l.length) return H.dire('erreur', 'Choisis au moins un jour');
      change(d.id, e => l.forEach(x => (e.prog[x] = copie(etapes(e.prog, e.jour)))));
      H.fermer();
      H.dire('reussi', 'Programme copié', plur(l.length, 'jour'));
    };
    A.progGarder = d => {
      const e = brouillon(d.id);
      H.ecrire(d.id, propre(e.prog));
      e.change = false;
      H.fini(d.id);
    };
    A.progOuvrir = d => H.aller('programme', d.id);
    // on quitte l'éditeur sans enregistrer : le brouillon attend, et on le dit
    let ici = '';
    const suivre = () => {
      const m = /^#\/programme\/([^?]+)/.exec(location.hash),
        id = m ? decodeURIComponent(m[1]) : '',
        avant = ici;
      ici = id;
      if (!avant || avant === id) return;
      if (H.quitte && H.quitte(avant, BROUILLONS[avant] && propre(BROUILLONS[avant].prog)))
        return delete BROUILLONS[avant];
      if (BROUILLONS[avant] && BROUILLONS[avant].change)
        window.Socle.message({
          etat: 'info',
          titre: 'Programme pas enregistré',
          action: { nom: 'Reprendre', faire: h => (H.aller('programme', avant), h.fermer()) }
        });
    };
    addEventListener('hashchange', suivre);
    suivre();
  };
  const ligne = (id, prog, jours, attr = `data-a="progOuvrir" data-id="${esc(id)}"`) =>
    `<button class="prog-ligne" type="button" ${attr}><span>${P('horloge')}</span><span class="ligne__textes"><span class="ligne__titre">Le programme</span><span class="ligne__detail">${resume(prog, jours)}</span></span>${P('droite')}</button>`;
  /* ce qu'on enregistre : les jours remplis seulement */
  const propre = prog => {
    const o = {};
    Object.keys(prog || {}).forEach(d => {
      const l = etapes(prog, d);
      if (l.length) o[d] = l;
    });
    return o;
  };

  window.Programme = { installer, etapes, existe, resume, decaler, deplacer, propre, ligne, bandeVue, duJour, lecture };
})();
