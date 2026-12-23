/* Nouvelle /Dojo — dojo/packs.js : les élèves associés à un achat duo, trio ou quatuor.
   Chaque élève garde son propre achat (les prix sont par personne) : a.avec, la liste des autres élèves du pack, relie
   ces achats entre eux et ne compte rien. Sans ce lien, les élèves se déduisent des séances du pack faites à plusieurs. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const achatsDe = k => (D.get('eleve', k) || {}).achats || [];
  const brutDe = (k, id) => achatsDe(k).find(a => a.id === id);
  const existe = k => !!(D.get('eleve', k) || D.get('member', k));
  const suivi = a => a.t === 'pack' || a.t === 'abo';

  /* le nombre de joueurs de l'achat : celui de sa formule, sinon ce que dit son nom */
  function joueurs(a) {
    const O = D.offres || {},
      p = ((a.t === 'pack' ? O.packs : O.abos) || []).find(x => x.id === a.ref),
      f = p && (O.formules || []).find(x => x.id === p.formule);
    if (f) return +f.joueurs || 1;
    const nom = String(a.nom || '').toLowerCase();
    if (/quatuor|(collectif|à) 4/.test(nom)) return 4;
    if (/trio|(collectif|à) 3/.test(nom)) return 3;
    return /\bduo\b/.test(nom) ? 2 : 1;
  }
  const seancesDe = (k, id) => M.reglements(k).parAchat.get(id) || { faites: [], posees: [] };
  /* { places, autres } : combien de joueurs, et les autres élèves du pack ; null pour un achat individuel */
  M.elevesPack = (k, id) => {
    const a = brutDe(k, id);
    if (!a || !suivi(a)) return null;
    const places = joueurs(a);
    if (places < 2 && !(a.avec || []).length) return null;
    if (Array.isArray(a.avec)) return { places, autres: a.avec.filter(x => x !== k && existe(x)) };
    const vus = new Map(),
      l = seancesDe(k, id);
    l.faites.concat(l.posees).forEach(v => {
      const g = M.groupe(v.gid);
      // un cours plus grand que le pack ne dit pas avec qui il a été acheté
      if (g && M.eleves(g).length <= places)
        M.eleves(g).forEach(e => e !== k && existe(e) && vus.set(e, (vus.get(e) || 0) + 1));
    });
    return {
      places,
      autres: [...vus]
        .sort((x, y) => y[1] - x[1])
        .slice(0, places - 1)
        .map(x => x[0])
    };
  };
  /* l'achat d'un autre élève du pack : même formule et pas terminé ; d'abord celui déjà relié, puis le plus proche en date */
  M.achatJumeau = (k, id, autre) => {
    const a = brutDe(k, id),
      ecart = h => Math.abs(DJ.date(h.d) - DJ.date(a.d));
    return achatsDe(autre)
      .filter(h => h.t === a.t && !h.clos && (a.ref ? h.ref === a.ref : h.nom === a.nom))
      .sort((x, y) => (y.avec || []).includes(k) - (x.avec || []).includes(k) || ecart(x) - ecart(y))[0];
  };
  /* écrit le lien dans l'achat de chacun */
  function relier(k, id, autres) {
    const tous = [k].concat(autres),
      cibles = [[k, id]].concat(autres.map(e => [e, (M.achatJumeau(k, id, e) || {}).id]));
    cibles.forEach(
      ([e, h]) =>
        h &&
        D.modifier('eleve', e, f => {
          const a = (f.achats || []).find(x => x.id === h);
          if (a) a.avec = tous.filter(x => x !== e);
        })
    );
  }
  /* les cours ponctuels à venir de ce pack ; ceux d'un groupe de chaque semaine suivent la composition du groupe */
  const aVenir = (k, id) => seancesDe(k, id).posees.filter(v => v.posee.g.once && v.d >= DJ.auj());
  const changerCours = (g, f) =>
    D.modifier(M.coll(g), g.id, x => {
      f(x);
      if (x.achatPar && !Object.keys(x.achatPar).length) delete x.achatPar;
    });
  /* dans un cours à plusieurs, chaque élève a son achat (achatPar) */
  M.rejoindreCours = (g, k, idK, e, idE) =>
    changerCours(g, x => {
      const c = M.estMembre(e) ? 'mem' : 'ext';
      x[c] = (x[c] || []).filter(y => y !== e).concat(e);
      x.achatPar = Object.assign({}, x.achatPar, { [k]: idK }, idE ? { [e]: idE } : {});
      delete x.achat;
      delete x.couvert;
    });

  /* ---------- sur la carte de l'achat ---------- */
  const lien = (k, id) => ` data-id="${esc(k)}" data-achat="${esc(id)}"`;
  const noms = l => l.map(M.nom).join(', ');
  DJ.elevesPack = (k, id) => {
    const p = M.elevesPack(k, id);
    if (!p) return '';
    const tous = [k].concat(p.autres),
      libres = Math.max(0, p.places - tous.length);
    return `<button class="dj-pack" type="button" data-a="elevesPack"${lien(k, id)} aria-label="${esc(`Élèves du pack : ${noms(tous)}`)}">
      <span class="dj-pack__avatars">${tous.map(e => DJ.avatar(M.nom(e), '32')).join('')}${`<span class="dj-pack__libre">${P('plus')}</span>`.repeat(libres)}</span>
      <span class="ligne__textes"><span class="dj-pack__noms">${esc(tous.map(e => DJ.nomCourt(M.nom(e))).join(', '))}</span><span class="t-petit t-second">${libres ? DJ.pluriel(libres, 'élève à associer', 'élèves à associer') : DJ.pluriel(tous.length, 'élève')}</span></span>${P('droite', 'ligne__chevron')}</button>`;
  };

  /* ---------- le panneau ---------- */
  DJ.A.elevesPack = d => {
    const k = d.id,
      a = brutDe(k, d.achat),
      p = M.elevesPack(k, d.achat);
    if (!a || !p) return;
    const pris = new Set([k].concat(p.autres)),
      libres = p.places - pris.size,
      n = aVenir(k, a.id).length,
      groupes = [
        ...new Set(
          seancesDe(k, a.id)
            .posees.filter(v => !v.posee.g.once)
            .map(v => v.gid)
        )
      ]
        .map(M.groupe)
        .filter(g => g && M.eleves(g).length <= p.places);
    const ligne = e => {
      const h = e === k ? a : M.achatJumeau(k, a.id, e),
        du = h && h.pay && !h.pay.off ? (h.pay.ech || []).filter(x => !x.ok).reduce((s, x) => s + (+x.m || 0), 0) : 0;
      return `<div class="ligne">${DJ.avatar(M.nom(e))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(e))}</span><span class="ligne__detail">${esc(!h ? 'Pas d’achat à son nom' : du ? `Son achat : ${DJ.euros(du)} à encaisser` : 'Son achat est payé')}</span></span>${e === k ? '' : `<button class="bouton-picto" type="button" data-a="retirerDuPack"${lien(k, a.id)} data-eleve="${esc(e)}" aria-label="${esc(`Retirer ${M.nom(e)} du pack`)}">${P('corbeille')}</button>`}</div>`;
    };
    const choix = M.mesEleves().filter(e => !pris.has(e.k));
    DJ.panneau(
      'Élèves du pack',
      `<div class="dj-feuille"><p class="t-corps t-second">${esc(`${a.nom || 'Pack'} · ${pris.size} sur ${p.places}`)}</p>
      <div class="liste">${[...pris].map(ligne).join('')}</div>
      ${
        libres > 0
          ? `<form class="dj-feuille" data-form="associerPack"${lien(k, a.id)}>
        <p class="dj-sous-titre">Associer un élève</p>
        ${DJ.choix('eleve', 'Élève', [['', 'Choisir']].concat(choix.map(e => [e.k, e.n])), '')}
        ${DJ.champ('nouveau', 'Ou un nouvel élève (prénom et nom)', '', { max: 60 })}
        <div class="reglages__groupe">${DJ.inter('achat', 'Noter le même achat à son nom', true, 'argent')}${n ? DJ.inter('seances', n > 1 ? `L’ajouter aux ${n} séances posées` : 'L’ajouter à la séance posée', true, 'agenda') : ''}</div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('plus')}<span class="bouton__nom">Associer</span></button>
      </form>`
          : '<p class="t-petit t-second">Pour changer d’élève, retire d’abord celui qui part.</p>'
      }
      ${groupes.map(g => `<p class="t-petit t-second">Ses séances de chaque semaine suivent le groupe <a data-fermer href="#/groupe/${encodeURIComponent(g.id)}">${esc(g.name)}</a> : change aussi sa composition.</p>`).join('')}</div>`
    );
  };
  DJ.A.retirerDuPack = async d => {
    const k = d.id,
      e = d.eleve,
      a = brutDe(k, d.achat),
      p = M.elevesPack(k, d.achat);
    if (!a || !p) return;
    const l = aVenir(k, a.id).filter(v => M.eleves(v.posee.g).includes(e)),
      h = M.achatJumeau(k, a.id, e);
    if (
      !(await DJ.confirmer({
        titre: `Retirer ${DJ.prenom(M.nom(e))} du pack ?`,
        texte: [
          h && 'Son achat reste sur sa fiche.',
          l.length &&
            (l.length > 1
              ? `Cet élève ne sera plus inscrit aux ${l.length} séances à venir de ce pack.`
              : 'Cet élève ne sera plus inscrit à la séance à venir de ce pack.')
        ]
          .filter(Boolean)
          .join(' '),
        oui: 'Retirer',
        danger: true
      }))
    )
      return;
    l.forEach(v =>
      changerCours(v.posee.g, x => {
        x.mem = (x.mem || []).filter(y => y !== e);
        x.ext = (x.ext || []).filter(y => y !== e);
        if (x.achatPar) delete x.achatPar[e];
      })
    );
    if (h)
      D.modifier('eleve', e, f => {
        const b = (f.achats || []).find(x => x.id === h.id);
        if (b) b.avec = [];
      });
    relier(
      k,
      a.id,
      p.autres.filter(x => x !== e)
    );
    DJ.A.elevesPack(d);
    window.Socle.message({ etat: 'reussi', titre: 'Élève retiré du pack', detail: M.nom(e) });
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="associerPack"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      k = f.dataset.id,
      a = brutDe(k, f.dataset.achat),
      p = M.elevesPack(k, f.dataset.achat),
      nouveau = String(v.nouveau || '').trim();
    if (!a || !p) return;
    if (!v.eleve && !nouveau) return window.Socle.message({ etat: 'erreur', titre: 'Choisis un élève' });
    const e = nouveau ? DJ.nouvelId('e') : v.eleve,
      l = v.seances ? aVenir(k, a.id) : [];
    if (nouveau)
      D.modifier('eleve', e, x =>
        Object.assign(x, { n: nouveau, sport: (D.get('eleve', k) || {}).sport || 'Padel', parents: [] })
      );
    if (v.achat && !M.achatJumeau(k, a.id, e)) {
      // le même achat, avec ses échéances, encore à encaisser
      const h = JSON.parse(JSON.stringify(a));
      h.id = DJ.nouvelId('h');
      ['clos', 'ses', 'cycle', 'groupe', 'du', 'sortie', 'note', 'rat', 'avec'].forEach(c => delete h[c]);
      if (h.pay && Array.isArray(h.pay.ech)) {
        h.pay = { ech: h.pay.ech.map(x => Object.assign({ s: x.s, m: x.m, ok: '' }, x.j ? { j: x.j } : {})) };
      } else h.pay = { ech: [{ s: 0, m: window.REGLES.prixAchat(a, D.offres), ok: '' }] };
      D.modifier('eleve', e, x => {
        if (!x.n) x.n = M.nom(e);
        x.achats = (x.achats || []).concat(h);
      });
    }
    relier(k, a.id, p.autres.concat(e));
    const jumeau = (M.achatJumeau(k, a.id, e) || {}).id;
    l.forEach(s => M.rejoindreCours(s.posee.g, k, a.id, e, jumeau));
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: 'Élève associé au pack', detail: M.nom(e) });
  });
})();
