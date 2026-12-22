/* Socle /RAM : comportement commun des composants (version 1, 20/12/2026).
   Sans dépendance. Chaque composant marche par délégation d'évènements : il suffit d'écrire le HTML
   de la vitrine (club/socle/vitrine.html) pour qu'il réagisse. API publique : window.Socle. */
(function () {
  'use strict';
  const doc = document;
  const root = doc.documentElement;
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, el = doc) => Array.from(el.querySelectorAll(sel));
  const vibre = ms => navigator.vibrate && !reduit() && navigator.vibrate(ms);

  /* ---------- Pictos ---------- */
  function picto(nom, classe = 'picto') {
    const p = (window.SoclePictos || {})[nom];
    if (!p) return '';
    return `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true">${p.map(d => `<path d="${d}"/>`).join('')}</svg>`;
  }
  function pictos(el = doc) {
    $$('svg[data-picto]', el).forEach(s => {
      const p = (window.SoclePictos || {})[s.dataset.picto];
      if (!p) return;
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      if (!s.classList.length) s.classList.add('picto');
      s.innerHTML = p.map(d => `<path d="${d}"/>`).join('');
    });
  }

  /* ---------- Jour / nuit : celui de l'appareil par défaut, révélé en cercle depuis le doigt ---------- */
  const CLE_MODE = 'socle-mode';
  function modeAppareil() {
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'nuit' : 'jour';
  }
  function poseMode() {
    const choisi = localStorage.getItem(CLE_MODE);
    root.dataset.mode = choisi === 'jour' || choisi === 'nuit' ? choisi : modeAppareil();
  }
  function mode(m, ev) {
    const applique = () => {
      if (m === 'auto') localStorage.removeItem(CLE_MODE);
      else localStorage.setItem(CLE_MODE, m);
      poseMode();
    };
    if (!doc.startViewTransition || reduit() || !ev) return applique();
    const x = ev.clientX ?? innerWidth / 2;
    const y = ev.clientY ?? innerHeight / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(applique).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  }
  poseMode();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', poseMode);

  /* ---------- Segments, Présent / Absent : le curseur glisse vers le choix ---------- */
  function majSegments(g) {
    const opts = $$('.segment', g);
    g.style.setProperty('--n', opts.length);
    const i = opts.findIndex(o => o.getAttribute('aria-checked') === 'true' || o.querySelector('input:checked'));
    if (i >= 0) g.style.setProperty('--i', i);
  }
  function choisirSegment(seg) {
    const g = seg.closest('.segments');
    if (!g || seg.disabled) return;
    $$('.segment', g).forEach(o => o.setAttribute('aria-checked', String(o === seg)));
    if (g.classList.contains('presence')) {
      g.dataset.etat = seg.dataset.valeur;
      vibre(8);
    }
    majSegments(g);
    g.dispatchEvent(
      new CustomEvent('choix', { bubbles: true, detail: { valeur: seg.dataset.valeur ?? seg.textContent.trim() } })
    );
  }

  /* ---------- Barre du bas : le curseur glisse et s'étire vers l'onglet ouvert ---------- */
  function majBarre(b, anime = true) {
    const cur = b.querySelector('.barre-bas__curseur');
    const actif = b.querySelector('.onglet-bas[aria-current="page"]');
    if (!cur || !actif) return;
    if (!anime) cur.style.transition = 'none';
    cur.style.width = actif.offsetWidth + 'px';
    cur.style.transform = `translateX(${actif.offsetLeft}px)`;
    if (!anime) requestAnimationFrame(() => (cur.style.transition = ''));
  }

  /* ---------- Boutons occupés : un seul appui, « en cours » puis « c'est fait » (règle 14) ---------- */
  async function occupe(btn, travail, textes = {}) {
    if (btn.getAttribute('aria-busy') === 'true') return;
    const nom = btn.querySelector('.bouton__nom') || btn;
    const avant = nom.textContent;
    const largeur = btn.offsetWidth;
    btn.style.minWidth = largeur + 'px'; // le bouton ne change pas de taille sous le doigt
    btn.setAttribute('aria-busy', 'true');
    nom.textContent = textes.enCours || 'En cours…';
    try {
      const r = await travail();
      btn.removeAttribute('aria-busy');
      btn.dataset.etat = 'reussi';
      nom.textContent = textes.reussi || 'C’est fait';
      vibre(12);
      setTimeout(() => {
        delete btn.dataset.etat;
        nom.textContent = avant;
        btn.style.minWidth = '';
      }, textes.duree || 1600);
      return r;
    } catch (e) {
      btn.removeAttribute('aria-busy');
      nom.textContent = avant;
      btn.style.minWidth = '';
      throw e;
    }
  }

  /* ---------- Maintenir 1,2 s pour une action définitive ---------- */
  let maintien = null;
  function debutMaintien(btn) {
    if (btn.dataset.etat === 'fait') return;
    const nom = btn.querySelector('.bouton__nom');
    btn.dataset.etat = 'maintien';
    btn._avant = btn._avant || nom?.textContent;
    if (nom) nom.textContent = btn.dataset.pendant || 'Garde le doigt appuyé…';
    maintien = {
      btn,
      t: setTimeout(() => {
        btn.dataset.etat = 'fait';
        if (nom) nom.textContent = btn.dataset.fait || 'Supprimé';
        const p = btn.querySelector('.picto');
        if (p) p.outerHTML = picto('cocher');
        vibre(20);
        maintien = null;
        btn.dispatchEvent(new CustomEvent('maintenu', { bubbles: true }));
      }, 1200)
    };
  }
  function finMaintien() {
    if (!maintien) return;
    clearTimeout(maintien.t);
    const { btn } = maintien;
    delete btn.dataset.etat;
    const nom = btn.querySelector('.bouton__nom');
    if (nom && btn._avant) nom.textContent = btn._avant;
    maintien = null;
  }

  /* ---------- Champs : erreur qui secoue et explique, réussite ---------- */
  function erreur(champ, texte) {
    champ.dataset.etat = 'erreur';
    const aide = champ.querySelector('.champ__aide');
    if (aide && texte) aide.textContent = texte;
    champ.querySelector('.champ__saisie')?.setAttribute('aria-invalid', 'true');
    delete champ.dataset.secoue;
    void champ.offsetWidth;
    champ.dataset.secoue = '';
    vibre([10, 40, 10]);
  }
  function valide(champ, texte) {
    champ.dataset.etat = 'reussi';
    champ.querySelector('.champ__saisie')?.removeAttribute('aria-invalid');
    const aide = champ.querySelector('.champ__aide');
    if (aide && texte !== undefined) aide.textContent = texte;
  }

  /* Date de naissance : trois cases, on passe seul de l'une à l'autre, l'âge s'affiche */
  function majNaissance(g) {
    const [j, m, a] = $$('input', g).map(i => parseInt(i.value, 10));
    const aide = g.parentElement.querySelector('.champ__aide');
    if (!aide) return;
    if (j && m && a && a > 1900) {
      const n = new Date(a, m - 1, j);
      const auj = new Date();
      let age = auj.getFullYear() - a - (auj < new Date(auj.getFullYear(), m - 1, j) ? 1 : 0);
      aide.textContent = n.getDate() === j ? `${age} ans` : 'Cette date n’existe pas.';
    } else aide.textContent = aide.dataset.defaut || '';
  }

  /* ---------- Listes déroulantes et menus ---------- */
  function fermeTout(sauf) {
    $$('.deroulante[data-ouvert], .menu[data-ouvert]').forEach(e => {
      if (e === sauf) return;
      delete e.dataset.ouvert;
      const b = e.classList.contains('menu')
        ? doc.querySelector(`[aria-controls="${e.id}"]`)
        : e.querySelector('.deroulante__bouton');
      b?.setAttribute('aria-expanded', 'false');
    });
  }
  function ouvreMenu(btn) {
    const m = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!m) return;
    const ouvert = m.hasAttribute('data-ouvert');
    fermeTout();
    if (ouvert) return;
    const r = btn.getBoundingClientRect();
    m.style.position = 'fixed';
    m.dataset.ouvert = '';
    const w = m.offsetWidth;
    const h = m.offsetHeight;
    const aDroite = r.left + w > innerWidth - 8;
    const enHaut = r.bottom + 8 + h > innerHeight - 8;
    m.style.left = Math.max(8, aDroite ? r.right - w : r.left) + 'px';
    m.style.top = (enHaut ? r.top - 8 - h : r.bottom + 8) + 'px';
    m.style.transformOrigin = `${aDroite ? 'right' : 'left'} ${enHaut ? 'bottom' : 'top'}`;
    btn.setAttribute('aria-expanded', 'true');
    m.querySelector('button, a')?.focus({ preventScroll: true });
  }

  /* ---------- Panneaux du bas et fenêtres ---------- */
  function ouvrir(d) {
    if (typeof d === 'string') d = doc.getElementById(d);
    if (!d) return;
    delete d.dataset.sortie; // rouvert pendant sa sortie : il reste ouvert
    if (d.open) return;
    d.showModal();
  }
  function fermer(d) {
    if (!d || !d.open || d.dataset.sortie !== undefined) return;
    if (reduit()) return d.close();
    d.dataset.sortie = '';
    const fin = e => {
      if (e.target !== d) return; // l'animation d'un élément du panneau ne le ferme pas
      d.removeEventListener('animationend', fin);
      if (d.dataset.sortie === undefined) return;
      delete d.dataset.sortie;
      d.style.transform = '';
      d.close();
    };
    d.addEventListener('animationend', fin);
  }
  /* Glisser le panneau vers le bas pour le fermer */
  let tire = null;
  function debutTire(e, p) {
    tire = { p, y0: e.clientY, dy: 0, t0: performance.now() };
    p.style.transition = 'none';
  }
  function suitTire(e) {
    if (!tire) return;
    tire.dy = Math.max(0, e.clientY - tire.y0);
    tire.p.style.transform = `translateY(${tire.dy}px)`;
  }
  function finTire() {
    if (!tire) return;
    const { p, dy, t0 } = tire;
    const vite = dy / (performance.now() - t0) > 0.5;
    p.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
    if (dy > p.offsetHeight / 3 || (vite && dy > 24)) {
      p.style.transform = 'translateY(100%)';
      setTimeout(() => {
        p.style.transition = '';
        p.style.transform = '';
        p.close();
      }, 260);
    } else p.style.transform = '';
    tire = null;
  }

  /* ---------- Messages : un seul à la fois, qui se transforme (règle 18) ---------- */
  const SIGNES = {
    'en-cours': 'chargement',
    reussi: 'cocher',
    erreur: 'fermer',
    attention: 'attention',
    info: 'info',
    annulable: 'annuler',
    'hors-ligne': 'horsligne'
  };
  let courant = null;
  function zoneMessages() {
    let z = doc.querySelector('.messages');
    if (!z) {
      z = doc.createElement('div');
      z.className = 'messages';
      doc.body.appendChild(z);
    }
    return z;
  }
  /* un message peut citer un nom saisi par quelqu'un : toujours du texte, jamais du HTML */
  const texte = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  function message(o) {
    const z = zoneMessages();
    let el = courant?.el;
    const neuf = !el;
    if (neuf) {
      el = doc.createElement('div');
      el.className = 'message';
      z.appendChild(el);
      el.addEventListener('pointerenter', () => courant?.pause());
      el.addEventListener('pointerleave', () => courant?.reprend());
      el.addEventListener('focusin', () => courant?.pause());
      el.addEventListener('focusout', () => courant?.reprend());
    }
    el.dataset.etat = o.etat || 'info';
    el.setAttribute('role', o.etat === 'erreur' ? 'alert' : 'status');
    el.innerHTML =
      `<span class="message__signe">${picto(SIGNES[o.etat] || 'info')}</span>` +
      `<span class="message__textes"><span class="message__titre">${texte(o.titre)}</span>` +
      (o.detail ? `<span class="message__detail">${texte(o.detail)}</span>` : '') +
      '</span>' +
      (o.action
        ? `<button class="bouton bouton--petit message__action" type="button">${texte(o.action.nom)}</button>`
        : '');
    if (o.action) el.querySelector('.message__action').onclick = () => o.action.faire?.(courant);
    if (!reduit()) {
      delete el.dataset.entree;
      delete el.dataset.morph;
      void el.offsetWidth;
      el.dataset[neuf ? 'entree' : 'morph'] = '';
    }
    clearTimeout(courant?.t);
    const duree =
      o.duree ?? (o.etat === 'en-cours' || o.etat === 'erreur' || o.etat === 'hors-ligne' ? 0 : o.action ? 5000 : 3500);
    let reste = duree;
    let debut = Date.now();
    const h = {
      el,
      t: null,
      maj: n => message(Object.assign({}, o, n)),
      fermer: () => {
        clearTimeout(h.t);
        if (courant !== h) return;
        courant = null;
        if (reduit()) return el.remove();
        el.dataset.sortie = '';
        el.addEventListener('animationend', () => el.remove(), { once: true });
      },
      pause: () => {
        clearTimeout(h.t);
        reste -= Date.now() - debut;
      },
      reprend: () => {
        if (!duree) return;
        debut = Date.now();
        h.t = setTimeout(h.fermer, Math.max(1200, reste));
      }
    };
    courant = h;
    if (duree) h.t = setTimeout(h.fermer, duree);
    return h;
  }
  /* Un seul message pour une opération : en cours, puis réussi ou erreur */
  async function promesse(travail, t) {
    const m = message({ etat: 'en-cours', titre: t.enCours });
    try {
      const r = await travail();
      m.maj({ etat: 'reussi', titre: t.reussi, detail: t.detailReussi, duree: undefined });
      return r;
    } catch (e) {
      m.maj({
        etat: 'erreur',
        titre: t.erreur,
        detail: t.detailErreur || 'Rien n’a été perdu.',
        action: t.reessayer ? { nom: 'Réessayer', faire: () => promesse(travail, t) } : null
      });
      throw e;
    }
  }

  /* ---------- Chiffres qui roulent (règle 21) ---------- */
  function roule(el, valeur) {
    const txt = String(valeur);
    el.setAttribute('aria-label', txt);
    el.classList.add('roule');
    const pos = $$('.roule__pos', el);
    if (pos.length !== txt.length) {
      el.innerHTML = [...txt]
        .map(
          () =>
            `<span class="roule__pos" aria-hidden="true"><span class="roule__col">${'0123456789'
              .split('')
              .map(c => `<span>${c}</span>`)
              .join('')}</span></span>`
        )
        .join('');
      void el.offsetWidth;
    }
    $$('.roule__col', el).forEach((c, i) => c.style.setProperty('--d', /\d/.test(txt[i]) ? txt[i] : 0));
  }

  /* ---------- Calendrier ---------- */
  const MOIS = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre'
  ];
  function calendrier(el, o) {
    const etat = (el._cal = Object.assign(el._cal || {}, o));
    const { annee, mois } = etat;
    const premier = (new Date(annee, mois, 1).getDay() + 6) % 7;
    const nb = new Date(annee, mois + 1, 0).getDate();
    const auj = new Date();
    let h = `<div class="calendrier__tete"><button class="bouton-picto bouton-picto--plat" type="button" data-cal="-1" aria-label="Mois précédent">${picto('gauche')}</button><span>${MOIS[mois]} ${annee}</span><button class="bouton-picto bouton-picto--plat" type="button" data-cal="1" aria-label="Mois suivant">${picto('droite')}</button></div><div class="calendrier__grille">`;
    h += ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']
      .map(j => `<span class="calendrier__jour-sem">${j}</span>`)
      .join('');
    h += '<span class="jour jour--vide"></span>'.repeat(premier);
    for (let j = 1; j <= nb; j++) {
      const a = [];
      if (auj.getFullYear() === annee && auj.getMonth() === mois && auj.getDate() === j) a.push('aria-current="date"');
      if (etat.choisi === j) a.push('aria-pressed="true"');
      if (etat.seances?.includes(j)) a.push('data-seance');
      if (etat.indispo?.includes(j)) a.push('aria-disabled="true"');
      h += `<button class="jour" type="button" data-jour="${j}" ${a.join(' ')}>${j}</button>`;
    }
    el.innerHTML = h + '</div>';
  }

  /* ---------- Une ligne retirée garde sa place, le temps d'annuler (règle 19) ---------- */
  function retirer(ligne, o = {}) {
    const h = ligne.offsetHeight;
    const garde = ligne.innerHTML;
    ligne.style.minHeight = h + 'px';
    ligne.dataset.retiree = '';
    ligne.innerHTML = `<span class="ligne__textes"><span class="t-petit">${o.texte || 'Retiré'}</span><span class="t-petit t-second">Encore 5 s pour revenir</span></span><button class="bouton bouton--discret bouton--petit" type="button">${picto('annuler')}<span>Annuler</span></button>`;
    let fini = false;
    const t = setTimeout(() => {
      fini = true;
      const referme = () => {
        ligne.animate(
          [
            { height: h + 'px', opacity: 1 },
            { height: '0px', opacity: 0, marginBlock: '0px', paddingBlock: '0px' }
          ],
          { duration: reduit() ? 1 : 200, easing: 'ease-out' }
        ).onfinish = () => {
          ligne.remove();
          o.fait?.();
        };
      };
      // jamais sous le pointeur : on attend qu'il soit parti
      if (ligne.matches(':hover')) ligne.addEventListener('pointerleave', referme, { once: true });
      else referme();
    }, 5000);
    ligne.querySelector('button').onclick = e => {
      e.stopPropagation();
      if (fini) return;
      clearTimeout(t);
      delete ligne.dataset.retiree;
      ligne.innerHTML = garde;
      ligne.style.minHeight = '';
      o.annule?.();
    };
  }

  /* ---------- Délégation des évènements ---------- */
  doc.addEventListener('click', e => {
    const t = e.target;
    const seg = t.closest('.segment');
    if (seg && !seg.querySelector('input')) choisirSegment(seg);

    const ob = t.closest('.onglet-bas');
    if (ob && ob.closest('.barre-bas')) {
      const b = ob.closest('.barre-bas');
      if (ob.tagName === 'BUTTON' || ob.getAttribute('href') === '#') e.preventDefault();
      $$('.onglet-bas', b).forEach(o =>
        o === ob ? o.setAttribute('aria-current', 'page') : o.removeAttribute('aria-current')
      );
      majBarre(b);
      vibre(6);
    }

    const rep = t.closest('[data-replier]');
    if (rep) {
      const l = rep.closest('.laterale');
      const r = l.toggleAttribute('data-repliee');
      rep.setAttribute('aria-expanded', String(!r));
    }

    const on = t.closest('.dossier__onglet');
    if (on) {
      const d = on.closest('.dossier');
      $$('.dossier__onglet', d).forEach(o => o.setAttribute('aria-selected', String(o === on)));
    }

    const fi = t.closest('.filtre');
    if (fi) {
      const g = fi.closest('.filtres');
      if (g?.hasAttribute('data-un-seul'))
        $$('.filtre', g).forEach(o => o.setAttribute('aria-pressed', String(o === fi)));
      else fi.setAttribute('aria-pressed', String(fi.getAttribute('aria-pressed') !== 'true'));
    }

    const cr = t.closest('.creneau');
    if (cr && !cr.disabled) {
      const g = cr.parentElement;
      $$('.creneau', g).forEach(o => o.setAttribute('aria-pressed', String(o === cr)));
    }

    const eff = t.closest('.recherche__effacer');
    if (eff) {
      const i = eff.closest('.recherche').querySelector('input');
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      i.focus();
    }

    const pm = t.closest('.plus-moins [data-pas]');
    if (pm) {
      const g = pm.closest('.plus-moins');
      const v = g.querySelector('.plus-moins__valeur');
      const n = Math.min(
        +(g.dataset.max ?? 99),
        Math.max(+(g.dataset.min ?? 0), +(v.getAttribute('aria-label') ?? v.textContent) + +pm.dataset.pas)
      );
      roule(v, n);
      g.querySelector('[data-pas="-1"]').disabled = n <= +(g.dataset.min ?? 0);
      g.querySelector('[data-pas="1"]').disabled = n >= +(g.dataset.max ?? 99);
    }

    const dr = t.closest('.deroulante__bouton');
    if (dr) {
      const d = dr.closest('.deroulante');
      const ouvert = d.hasAttribute('data-ouvert');
      fermeTout();
      if (!ouvert) {
        d.dataset.ouvert = '';
        dr.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    const opt = t.closest('.deroulante .option');
    if (opt) {
      const d = opt.closest('.deroulante');
      $$('.option', d).forEach(o => o.setAttribute('aria-selected', String(o === opt)));
      d.querySelector('.champ__saisie').value = opt.dataset.valeur ?? opt.textContent.trim();
      fermeTout();
      d.querySelector('.deroulante__bouton').focus();
      return;
    }

    const mb = t.closest('[aria-haspopup="menu"][aria-controls]');
    if (mb) return ouvreMenu(mb);
    if (t.closest('.menu .action-menu')) return fermeTout();
    if (!t.closest('.menu, .deroulante')) fermeTout();

    const ouv = t.closest('[data-ouvrir]');
    if (ouv) ouvrir(ouv.dataset.ouvrir);
    const fe = t.closest('[data-fermer]');
    if (fe) fermer(fe.closest('dialog'));
    if (t.tagName === 'DIALOG' && t.open) {
      // clic sur le voile, hors du panneau
      const r = t.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) fermer(t);
    }

    const cal = t.closest('[data-cal]');
    if (cal) {
      const el = cal.closest('.calendrier');
      const c = el._cal;
      const m = c.mois + +cal.dataset.cal;
      calendrier(el, { mois: (m + 12) % 12, annee: c.annee + Math.floor(m / 12), choisi: null });
    }
    const jr = t.closest('.calendrier .jour[data-jour]');
    if (jr && jr.getAttribute('aria-disabled') !== 'true')
      calendrier(jr.closest('.calendrier'), { choisi: +jr.dataset.jour });
  });

  doc.addEventListener('change', e => {
    const g = e.target.closest('.segments');
    if (g) majSegments(g);
  });

  doc.addEventListener('input', e => {
    const i = e.target;
    const g = i.closest('.naissance');
    if (g) {
      i.value = i.value.replace(/\D/g, '').slice(0, +i.maxLength || 4);
      if (i.value.length >= (+i.maxLength || 4)) {
        const suiv = $$('input', g)[$$('input', g).indexOf(i) + 1];
        suiv?.focus();
      }
      majNaissance(g);
    }
    const ch = i.closest('.champ[data-etat="erreur"]');
    if (ch && i.closest('.champ__boite')) {
      // pendant la frappe, on retire l'erreur sans punir avant la fin
      delete ch.dataset.etat;
      i.removeAttribute('aria-invalid');
      const aide = ch.querySelector('.champ__aide');
      if (aide) aide.textContent = aide.dataset.defaut || '';
    }
  });
  doc.addEventListener('keydown', e => {
    const i = e.target;
    if (e.key === 'Backspace' && i.closest?.('.naissance') && !i.value) {
      const l = $$('input', i.closest('.naissance'));
      l[l.indexOf(i) - 1]?.focus();
    }
    if (e.key === 'Escape') fermeTout();
    // flèches dans les segments et les onglets dossier
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && i.closest?.('.segments, .dossier__onglets')) {
      const l = $$(i.closest('.segments') ? '.segment' : '.dossier__onglet', i.closest('.segments, .dossier__onglets'));
      const n = l[(l.indexOf(i) + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length];
      n.focus();
      n.click();
    }
    if ((e.key === ' ' || e.key === 'Enter') && i.closest?.('.maintenir') && !e.repeat) {
      e.preventDefault();
      debutMaintien(i.closest('.maintenir'));
    }
  });
  doc.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') finMaintien();
  });

  doc.addEventListener('pointerdown', e => {
    const m = e.target.closest('.maintenir');
    if (m && e.button === 0) {
      m.setPointerCapture?.(e.pointerId);
      debutMaintien(m);
    }
    const p = e.target.closest('.panneau__poignee, .panneau__tete');
    if (p && !e.target.closest('button')) debutTire(e, p.closest('dialog'));
  });
  doc.addEventListener('pointermove', suitTire);
  ['pointerup', 'pointercancel'].forEach(ev =>
    doc.addEventListener(ev, () => {
      finMaintien();
      finTire();
    })
  );
  doc.addEventListener(
    'cancel',
    e => {
      // Échap : fermeture animée plutôt que sèche
      if (e.target.tagName === 'DIALOG') {
        e.preventDefault();
        fermer(e.target);
      }
    },
    true
  );

  function init(el = doc) {
    pictos(el);
    $$('.segments', el).forEach(majSegments);
    $$('.barre-bas', el).forEach(b => majBarre(b, false));
    $$('.roule[data-valeur]', el).forEach(r => roule(r, r.dataset.valeur));
    $$('.champ__aide', el).forEach(a => (a.dataset.defaut = a.dataset.defaut ?? a.textContent));
  }
  addEventListener('resize', () => $$('.barre-bas').forEach(b => majBarre(b, false)));
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => init());
  else init();
  doc.fonts?.ready.then(() => $$('.barre-bas').forEach(b => majBarre(b, false)));

  window.Socle = {
    picto,
    pictos,
    mode,
    occupe,
    erreur,
    valide,
    message,
    promesse,
    roule,
    calendrier,
    retirer,
    ouvrir,
    fermer,
    init,
    majSegments
  };
})();
