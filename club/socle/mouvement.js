/* Socle /RAM : le mouvement des écrans de /Dojo et /Pista (audit du 23/12/2026, docs/refonte/animations.html).
   Les applis redessinent un écran d'un coup. Ici on regarde ce qui était affiché, puis ce qui l'est, et on relie les
   deux : les écrans n'ont rien à déclarer. Se branche sur Socle.avantDessin, et sur les panneaux (Socle.suivre).
   Trois règles : court (environ 300 ms), jamais d'attente (tout se touche dès le dessin), et un nouveau dessin coupe
   ce qui était en cours. « Réduire les animations » coupe tout. */
(function () {
  'use strict';
  const S = window.Socle,
    doc = document,
    VIF = 'cubic-bezier(0.22, 1, 0.36, 1)',
    DOUX = 'cubic-bezier(0.32, 1.25, 0.5, 1)',
    PAGE = '.dj-page, .pi-page, .bv-page';
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, el) => Array.from(el.querySelectorAll(sel));
  const anime = (el, etapes, duree, o = {}) =>
    el.animate(etapes, { duration: duree, easing: VIF, fill: 'backwards', ...o });
  const visible = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight;

  /* ---------- reconnaître la même chose avant et après ---------- */
  const LIGNES =
    '.liste > .ligne, .liste > .ligne-glisse, .pi-paires > .pi-paire, .pi-terrains > .pi-terrain, .dj-seance, tbody > tr';
  function nomDe(el) {
    if (el.tagName === 'TR') return 'tr ' + (el.cells[1] || el).textContent;
    const x = el.matches('[data-id], a[href]') ? el : el.querySelector('a[href^="#/"], [data-id]');
    if (x) return (x.dataset.id || x.getAttribute('href')) + (x.dataset.club || '');
    const t = el.querySelector('.ligne__titre');
    return t ? t.textContent : '';
  }
  const LIMITE = 300; // au-delà, une liste se redessine sans être suivie ligne à ligne
  function lignesDe(zone) {
    const l = $$(LIGNES, zone),
      vues = new Map(),
      out = new Map();
    if (l.length > LIMITE) return out;
    const haut = zone.getBoundingClientRect().top;
    l.forEach(el => {
      const nom = nomDe(el);
      if (!nom) return;
      const n = vues.get(nom) || 0;
      vues.set(nom, n + 1);
      const r = el.getBoundingClientRect();
      if (r.width) out.set(nom + '#' + n, { el, hote: el.parentElement, r, y: r.top - haut, texte: dire(el) });
    });
    return out;
  }
  // les minutes d'un match qui passent ne sont pas une nouveauté
  const dire = el => el.textContent.replace(/\d+ min\b/g, '');

  const CHIFFRES =
    '.carte-chiffre__valeur, .pi-score-ligne__valeur, .pi-equipe__jeux > span, .dj-seance__pointes, .entete__sous, .progression__tete > span, .nombre';
  function chiffresDe(zone) {
    const out = new Map();
    $$(CHIFFRES, zone).forEach(el => {
      if (el.childElementCount && !el.querySelector('.chiffre-roule')) return;
      const carte = el.closest('.carte-chiffre'),
        ligne = !carte && el.closest(LIGNES + ', .pi-score-ligne');
      const ou = carte ? carte.firstElementChild.textContent : ligne ? nomDe(ligne) : '',
        base = el.classList[0] + '|' + ou;
      let n = 0;
      while (out.has(base + '#' + n)) n++;
      out.set(base + '#' + n, { el, texte: el.textContent });
    });
    return out;
  }
  const choixDe = zone => {
    const out = new Map();
    $$('.presence[data-id]', zone).forEach(g =>
      out.set(g.dataset.id + g.dataset.k, { el: g, v: g.dataset.etat || '' })
    );
    $$('[data-a="pointer"]', zone).forEach(b =>
      out.set(b.dataset.id + b.dataset.j, { el: b, v: b.getAttribute('aria-pressed') === 'true' ? 'oui' : '' })
    );
    return out;
  };
  /* « 6 sur 6 pointés », « 24 arrivés sur 24 » */
  const appelsDe = zone => {
    const out = new Map();
    $$('.dj-seance__pointes, .entete__sous, .pi-choix-tournoi', zone).forEach(el => {
      const t = el.textContent,
        m = /point|arriv/.test(t) && t.match(/(\d+)\D+(\d+)/);
      if (m) out.set(out.size, { el, fini: +m[2] > 0 && m[1] === m[2], total: m[2] });
    });
    return out;
  };
  const onglets = zone =>
    $$('.dossier__onglets, .etapes', zone).map(h => ({
      h,
      i: $$('.dossier__onglet, .etape', h).findIndex(o => o.matches('[aria-selected="true"], [aria-current="step"]'))
    }));

  /* ---------- ce que la personne vient de faire ---------- */
  let depart = null, // la ligne touchée : la fiche s'ouvrira depuis elle
    tri = 0, // onglet, filtre ou recherche : la liste change de sujet, ses lignes ne « partent » pas
    distant = 0; // le serveur vient d'apporter du neuf
  doc.addEventListener(
    'click',
    e => {
      const l = e.target.closest?.('.ligne, .dj-seance, .pi-terrain, .carte');
      depart = l && l.closest(PAGE) ? { r: l.getBoundingClientRect(), t: performance.now() } : null;
      if (e.target.closest?.('.dossier__onglet, .filtre, .etape, .jour-sem, .segments:not(.presence), .recherche'))
        tri = performance.now();
    },
    true
  );
  doc.addEventListener('input', () => (tri = performance.now()), true);
  let pointe = null; // le choix Présent / Absent prend sa couleur au toucher, avant même le dessin
  doc.addEventListener(
    'choix',
    e => {
      const g = e.target.closest?.('.presence[data-id]');
      if (g) pointe = { k: g.dataset.id + g.dataset.k, t: performance.now() };
    },
    true
  );
  const recent = (t, ms) => t && performance.now() - t < ms;

  /* ---------- 4. les chiffres roulent ---------- */
  /* le vrai texte reste en place (lecteurs d'écran, copie) ; les chiffres qui défilent sont dessinés par-dessus */
  function rouler(el, avant, apres) {
    if (!/\d/.test(avant) || !/\d/.test(apres) || avant === apres || apres.length > 40) return;
    const a = avant.match(/\d+/g),
      b = apres.match(/\d+/g);
    if (a.length !== b.length || avant.replace(/\d+/g, '#') !== apres.replace(/\d+/g, '#')) return;
    const encre = getComputedStyle(el).color,
      cols = [];
    let i = 0;
    const frag = doc.createDocumentFragment();
    apres.split(/(\d+)/).forEach(bout => {
      if (!/^\d+$/.test(bout)) return bout && frag.append(bout);
      const vieux = a[i++].padStart(bout.length, '0').slice(-bout.length),
        monte = +bout >= +a[i - 1];
      [...bout].forEach((c, j) => {
        if (c === vieux[j]) return frag.append(c);
        const suite = [];
        for (let x = +vieux[j]; ; x = (x + (monte ? 1 : 9)) % 10) {
          suite.push(x);
          if (x === +c) break;
        }
        if (!monte) suite.reverse();
        const s = doc.createElement('span');
        s.className = 'chiffre-roule';
        s.textContent = c;
        s.dataset.suite = suite.join('\n');
        s.style.setProperty('--encre', encre);
        cols.push([s, `translateY(${(-100 * (suite.length - 1)) / suite.length}%)`, monte]);
        frag.append(s);
      });
    });
    el.replaceChildren(frag);
    const fin = () => el.querySelector('.chiffre-roule') && (el.textContent = apres);
    cols.forEach(([s, bas, monte], k) => {
      const l = [{ transform: 'none' }, { transform: bas }];
      const x = anime(s, monte ? l : l.reverse(), 420, { pseudoElement: '::after', fill: 'both' });
      if (!k) x.finished.then(fin, fin);
    });
  }

  /* ---------- 5. un choix prend sa place, un appel complet le dit ---------- */
  function eclat(el) {
    const r = el.getBoundingClientRect();
    if (!visible(r)) return;
    const z = doc.createElement('div');
    z.className = 'eclat';
    z.setAttribute('aria-hidden', 'true');
    z.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    for (let k = 0; k < 12; k++) {
      const p = doc.createElement('i'),
        a = (k / 12) * 2 * Math.PI;
      z.append(p);
      anime(
        p,
        [
          { transform: 'none', opacity: 1 },
          { transform: `translate(${Math.cos(a) * 56}px, ${Math.sin(a) * 34}px) scale(0.4)`, opacity: 0 }
        ],
        360,
        { fill: 'both' }
      );
    }
    doc.body.append(z);
    setTimeout(() => z.remove(), 380);
  }

  /* ---------- 7. la ligne retirée glisse dehors ---------- */
  function partir(x) {
    if (!visible(x.r)) return;
    const h = x.hote.cloneNode(false);
    h.removeAttribute('id');
    h.className += ' fantome';
    h.setAttribute('aria-hidden', 'true');
    h.inert = true;
    h.style.cssText = `left:${x.r.left}px;top:${x.r.top}px;width:${x.r.width}px;height:${x.r.height}px`;
    h.append(x.el);
    doc.body.append(h);
    anime(h, [{ opacity: 1 }, { transform: 'translateX(-48px)', opacity: 0 }], 200, { fill: 'both' });
    setTimeout(() => h.remove(), 210);
  }

  /* ---------- 1. ce qui vient du serveur s'éclaire un instant ---------- */
  const eclairer = el => {
    const fond = getComputedStyle(el).backgroundColor;
    el.animate(
      [{ backgroundColor: 'color-mix(in srgb, var(--c-primary) 45%, var(--c-surface))' }, { backgroundColor: fond }],
      { duration: 700, easing: 'ease-out' }
    );
  };

  /* même écran : lignes parties, arrivées, déplacées (7 et 9) */
  function suivreLignes(avant, zone) {
    if (!avant.size) return;
    const apres = lignesDe(zone),
      partis = [...avant].filter(([k]) => !apres.has(k)),
      venus = [...apres].filter(([k]) => !avant.has(k)),
      sujet = recent(tri, 700),
      neuf = recent(distant, 400);
    if (neuf)
      apres.forEach((x, k) => {
        const a = avant.get(k);
        if ((!a || a.texte !== x.texte) && visible(x.r) && !x.el.matches('.pi-terrain, .dj-seance, tr')) eclairer(x.el);
      });
    const restes = [...apres].filter(([k]) => avant.has(k)),
      rang = [...avant.keys()].filter(k => apres.has(k)),
      ordre = restes.some(([k], i) => rang[i] !== k),
      peu = partis.length + venus.length > 0 && partis.length <= 2 && venus.length <= 2 && !sujet;
    if (!peu && !(ordre && !partis.length && !venus.length)) return;
    if (peu) {
      // un même geste retire et ajoute (une ligne change de nom) : elle ne part pas, elle a changé
      if (!venus.length) partis.forEach(([, x]) => partir(x));
      if (!partis.length)
        venus.forEach(
          ([, x]) =>
            x.el.tagName !== 'TR' &&
            anime(
              x.el,
              [
                { opacity: 0, transform: 'translateX(-24px)' },
                { opacity: 1, transform: 'none' }
              ],
              240
            )
        );
      if (!apres.size) {
        const vide = zone.querySelector('.etat');
        if (vide)
          anime(
            vide,
            [
              { opacity: 0, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'none' }
            ],
            220
          );
      }
    }
    restes.forEach(([k, x]) => {
      const dy = avant.get(k).y - x.y;
      if (Math.abs(dy) < 1 || Math.abs(dy) > innerHeight || !visible(x.r)) return;
      anime(x.el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 280);
    });
  }

  /* ---------- 2, 3, 8, 10. l'arrivée d'un écran ----------
     L'arrivée continue si l'écran est redessiné pendant ce temps (une réponse du serveur) : elle reprend où elle en est. */
  const FIXES = '.dj-flottant, .dj-composer, .bv-flottant, .bv-composer';
  const visites = new Set();
  let arrivee = null; // { vue, t, jouer(zone, écoulé), duree }
  const blocs = zone =>
    [...zone.children].filter(e => !e.matches(FIXES + ', script, dialog') && !e.querySelector(FIXES));
  const CASCADE =
    '.dj-seance, .bv-fonce, .bv-pub, .liste > *, .pi-paires > *, .pi-terrains > *, .carte-chiffre, .carte, .bandeau, .pi-poule';
  const ENTREES = {
    fondu: {
      duree: 160,
      jouer: (zone, dt) => anime(zone, [{ opacity: 0 }, { opacity: 1 }], 160, { delay: -dt })
    },
    cascade: {
      duree: 440,
      jouer: (zone, dt) =>
        $$(CASCADE, zone)
          .filter(e => !e.parentElement.closest('.dj-seance, .carte, .pi-poule') && visible(e.getBoundingClientRect()))
          .slice(0, 40)
          .forEach((e, i) =>
            anime(
              e,
              [
                { opacity: 0, transform: 'translateY(12px)' },
                { opacity: 1, transform: 'none' }
              ],
              240,
              {
                delay: Math.min(i, 5) * 40 - dt // la suite arrive avec la dernière vague
              }
            )
          )
    },
    avant: { duree: 200, jouer: (zone, dt) => glisse(zone, dt, 24) },
    retour: { duree: 200, jouer: (zone, dt) => glisse(zone, dt, -24) }
  };
  function glisse(zone, dt, x) {
    const l = blocs(zone);
    if (!l.length) return ENTREES.fondu.jouer(zone, dt);
    l.forEach(e =>
      anime(
        e,
        [
          { opacity: 0, transform: `translateX(${x}px)` },
          { opacity: 1, transform: 'none' }
        ],
        200,
        { delay: -dt }
      )
    );
  }
  function entrer(sorte, vue, zone) {
    arrivee = { vue, sorte, t: performance.now() };
    ENTREES[sorte].jouer(zone, 0);
  }
  /* 8. au téléphone, la fiche s'ouvre depuis la ligne touchée */
  function deplier(r, zone) {
    const f = doc.createElement('div'),
      haut = Math.max(0, zone.getBoundingClientRect().top);
    f.className = 'depliee';
    f.setAttribute('aria-hidden', 'true');
    f.style.top = haut + 'px';
    doc.body.append(f);
    const h = innerHeight - haut,
      y = Math.min(Math.max(0, r.top - haut), h);
    anime(
      f,
      [
        {
          clipPath: `inset(${y}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, h - y - r.height)}px ${Math.max(0, r.left)}px round 16px)`,
          opacity: 1
        },
        { opacity: 1, offset: 0.6 },
        { clipPath: 'inset(0 round 0px)', opacity: 0 }
      ],
      280,
      { fill: 'both' }
    );
    setTimeout(() => f.remove(), 290);
    entrer('fondu', '', zone);
  }

  let squeletteDepuis = 0;
  function avant(racine, vue) {
    if (reduit()) return null;
    const zone = racine.querySelector(PAGE) || racine,
      sq = !!zone.querySelector('.squelette');
    return {
      vue,
      sq,
      rempli: zone.childElementCount > 0 && !sq,
      lignes: sq ? new Map() : lignesDe(zone),
      chiffres: chiffresDe(racine),
      choix: choixDe(zone),
      appels: appelsDe(racine),
      onglets: onglets(zone)
    };
  }
  /* o.nouvel : un autre écran ; o.sens : 1 on entre plus loin, -1 on revient, 0 à côté */
  function apres(racine, a, vue, o = {}) {
    if (!a || reduit()) return;
    const zone = racine.querySelector(PAGE) || racine,
      panneau = zone === racine;
    if (zone.querySelector('.squelette')) {
      squeletteDepuis = squeletteDepuis || performance.now();
      return;
    }
    // un squelette à peine posé n'a pas été vu : l'écran arrive comme s'il n'y en avait pas eu
    const attendu = a.sq && squeletteDepuis && performance.now() - squeletteDepuis > 1150;
    squeletteDepuis = 0;
    const premiere = !panneau && !visites.has(vue);
    if (!panneau) visites.add(vue);
    if (!panneau && (o.nouvel || !a.rempli)) {
      const d = depart && recent(depart.t, 900) ? depart.r : null;
      depart = null;
      if (attendu) return entrer('fondu', vue, zone);
      if (o.sens > 0 && d && innerWidth < 768) {
        deplier(d, zone);
        arrivee.vue = vue;
        return;
      }
      return entrer(
        premiere && !(o.sens < 0) ? 'cascade' : o.sens > 0 ? 'avant' : o.sens < 0 ? 'retour' : 'fondu',
        vue,
        zone
      );
    }
    if (a.vue !== vue) return;
    // redessiné pendant son arrivée : elle continue
    if (!panneau && arrivee && arrivee.vue === vue) {
      const dt = performance.now() - arrivee.t,
        e = ENTREES[arrivee.sorte];
      if (dt < e.duree) return e.jouer(zone, dt);
      arrivee = null;
    }
    // 3. d'un onglet ou d'une étape à l'autre : le contenu suit le sens
    const tabs = onglets(zone);
    if (tabs.length === a.onglets.length)
      tabs.forEach(({ h, i }, n) => {
        const de = a.onglets[n].i;
        if (i < 0 || de < 0 || i === de) return;
        const suite = [];
        for (let e = h.nextElementSibling; e; e = e.nextElementSibling) suite.push(e);
        const cibles = h.matches('.dossier__onglets') ? [...(suite[0]?.children || [])] : suite;
        cibles
          .filter(e => !e.matches(FIXES) && !e.querySelector(FIXES))
          .forEach(e =>
            anime(
              e,
              [
                { opacity: 0, transform: `translateX(${i > de ? 16 : -16}px)` },
                { opacity: 1, transform: 'none' }
              ],
              180
            )
          );
      });
    suivreLignes(a.lignes, zone);
    if (!recent(tri, 700) || zone.querySelector('.carte-chiffre'))
      chiffresDe(racine).forEach((x, k) => {
        const v = a.chiffres.get(k);
        if (v && v.texte !== x.texte && visible(x.el.getBoundingClientRect())) rouler(x.el, v.texte, x.texte);
      });
    choixDe(zone).forEach((x, k) => {
      const v = a.choix.get(k);
      const touche = pointe && pointe.k === k && recent(pointe.t, 400);
      if (!v || !x.v || (v.v === x.v && !touche)) return;
      if (touche) pointe = null;
      const cible = x.el.querySelector('.segment[aria-checked="true"] .picto, :scope > .picto');
      if (cible) anime(cible, [{ transform: 'scale(0.4)' }, { transform: 'none' }], 280, { easing: DOUX });
    });
    appelsDe(racine).forEach((x, k) => {
      const v = a.appels.get(k);
      if (v && !v.fini && x.fini && v.total === x.total) eclat(x.el);
    });
  }

  /* ---------- 6. le bouton confirme ---------- */
  let envoi = null; // le dernier formulaire envoyé : { b, nom, t }
  doc.addEventListener(
    'submit',
    e => {
      const b = e.submitter || e.target.querySelector('[type="submit"]');
      envoi = b ? { b, f: e.target, nom: b.textContent.trim(), t: performance.now() } : null;
    },
    true
  );
  function confirmer(b) {
    if (!b.matches('.bouton') || b.getAttribute('aria-busy') === 'true' || b.dataset.etat) return;
    const nom = b.querySelector('.bouton__nom, span') || b,
      avant = nom === b && b.childElementCount ? null : nom.textContent;
    b.style.minWidth = b.offsetWidth + 'px';
    b.dataset.etat = 'reussi';
    if (avant && /^Enregistrer/.test(avant.trim())) nom.textContent = 'Enregistré';
    if (!reduit()) anime(b, [{ transform: 'scale(0.94)' }, { transform: 'none' }], 280, { easing: DOUX });
    setTimeout(() => {
      delete b.dataset.etat;
      b.style.minWidth = '';
      if (avant && nom.isConnected) nom.textContent = avant;
    }, 1400);
  }
  /* le panneau se ferme juste après un envoi : on voit le bouton confirmer, puis il descend */
  const fermer = S.fermer;
  S.fermer = d => {
    if (!d || !d.open || d.dataset.sortie !== undefined || d._attend) return;
    if (reduit() || !envoi || !recent(envoi.t, 1200) || !d.contains(envoi.f)) return fermer(d);
    confirmer(envoi.b);
    envoi = null;
    d._attend = setTimeout(() => {
      d._attend = 0;
      fermer(d);
    }, 220);
  };
  const ouvrir = S.ouvrir;
  S.ouvrir = d => {
    const e = typeof d === 'string' ? doc.getElementById(d) : d;
    if (e && e._attend) {
      clearTimeout(e._attend); // rempli par autre chose entre-temps : il reste ouvert
      e._attend = 0;
    }
    return ouvrir(d);
  };
  /* formulaire posé dans la page : le message « c'est fait » confirme aussi sur son bouton */
  const message = S.message;
  S.message = o => {
    if (o && o.etat === 'reussi' && envoi && recent(envoi.t, 1200) && !envoi.f.closest('dialog')) {
      const { nom } = envoi;
      envoi = null;
      // l'écran se redessine juste après : on cherche le bouton une fois en place
      setTimeout(() => {
        const b = $$('form [type="submit"]', doc).find(x => x.textContent.trim() === nom && !x.closest('dialog'));
        if (b) confirmer(b);
      }, 60);
    }
    return message(o);
  };

  /* ---------- branchement ---------- */
  const base = S.avantDessin;
  S.avantDessin = (racine, vue) => {
    const finir = base(racine, vue),
      a = avant(racine, vue);
    return (v, o) => {
      finir(v);
      try {
        apres(racine, a, v, o);
      } catch (e) {
        console.error(e); // un mouvement raté ne gêne jamais l'écran
      }
    };
  };
  /* un panneau ouvert, rempli à nouveau sous le même titre (la saisie d'un score) : ses chiffres roulent */
  S.suivre = d => {
    const titre = () => (d.querySelector('.panneau__titre') || {}).textContent || '',
      a = d.open ? avant(d, titre()) : null;
    return () => a && apres(d, a, titre());
  };
  S.mouvement = { distant: () => (distant = performance.now()) };
})();
