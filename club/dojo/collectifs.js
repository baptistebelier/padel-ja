/* Nouvelle /Dojo — dojo/collectifs.js : les cours ouverts aux inscriptions et les stages.
   Un cours ouvert est une publication (collection post, kind « niveaux ») : l'enseignant propose des dates et un ou
   plusieurs groupes de niveau, les élèves s'inscrivent depuis /Buvette ou la page de réservation. Dès qu'un groupe
   atteint son minimum, c'est le serveur qui pose le cours au planning (lib/reservation.js) : ici on n'écrit jamais
   ce cours soi-même. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });
  const POINTS = Array.from({ length: 10 }, (_, i) => [String(i + 1), 'Niveau ' + (i + 1)]);
  const echelle = sport => (sport === 'Tennis' ? R.RANKS.map(r => [r, r]) : POINTS);

  M.collectifs = () =>
    D.liste('post')
      .filter(p => p.kind === 'niveaux' && p.nv && p.by === D.moi && (p.nv.dates || []).some(d => d >= DJ.auj()))
      .sort((a, b) => prochaine(a).localeCompare(prochaine(b)));
  const prochaine = p => (p.nv.dates || []).filter(d => d >= DJ.auj()).sort()[0] || '';
  const nomDe = p => p.nv.theme || (p.nv.mode === 'partie' ? 'Partie dirigée' : 'Cours collectif');
  const places = t => Math.max(+t.places || 0, +t.max || 0);
  const inscrits = (nv, d, t) => {
    const l = (nv.ins && nv.ins[d + '|' + t.id]) || [],
      at = k => (nv.at && nv.at[k] && nv.at[k][d]) || Infinity;
    return l.slice().sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
  };
  const nomGroupe = t => t.nom || (String(t.lo) === String(t.hi) ? `Niveau ${t.lo}` : `Niveaux ${t.lo} à ${t.hi}`);
  const total = (nv, d) => (nv.tiers || []).reduce((n, t) => n + inscrits(nv, d, t).length, 0);

  DJ.listeCollectifs = () => {
    const l = D.reunir(M.collectifs);
    return l.length
      ? `<div class="liste">${l
          .map(p => {
            const d = prochaine(p);
            return `<a class="ligne" href="#/collectif/${encodeURIComponent(D.ref(p, p.id))}">${P('cours')}<span class="ligne__textes"><span class="ligne__titre">${esc(nomDe(p))}</span><span class="ligne__detail">${esc(`${DJ.jourCourt(d)} · ${p.nv.time} · ${DJ.pluriel(total(p.nv, d), 'inscrit')}`)}</span></span>${P('droite', 'ligne__chevron')}</a>`;
          })
          .join('')}</div>`
      : DJ.etat(
          'cours',
          'Aucun cours ouvert',
          'Propose des dates : tes élèves s’inscrivent eux-mêmes.',
          `<button class="bouton bouton--principal" type="button" data-a="nouveauCollectif">${P('plus')}<span class="bouton__nom">Ouvrir un cours</span></button>`
        );
  };

  /* un stage : marqué comme tel, ou (avant le 25/12/2026) trois à cinq dates en sept jours */
  const joursDe = p => (p.nv.dates || []).slice().sort();
  const estStage = p => {
    const l = joursDe(p);
    return (
      !!p.nv.stage || (p.nv.mode === 'cours' && l.length > 2 && l.length < 6 && DJ.plus(l[0], 6) >= l[l.length - 1])
    );
  };
  window.Programme.installer({
    A: DJ.A,
    ECRANS: DJ.ECRANS,
    parent: 'collectif',
    menu: 'groupes',
    retour: id => ['collectif', id],
    auj: DJ.auj,
    etat: (...a) => DJ.etat(...a),
    champ: (...a) => DJ.champ(...a),
    panneau: (...a) => DJ.panneau(...a),
    fermer: () => DJ.fermerPanneau(),
    dire,
    aller: (...a) => DJ.aller(...a),
    redessiner: () => DJ.redessiner(),
    source: id => {
      const p = D.get('post', id);
      return p && p.nv && estStage(p)
        ? { titre: nomDe(p), jours: joursDe(p), debut: p.nv.time, prog: p.prog, droit: true }
        : null;
    },
    ecrire: (id, prog) => {
      D.modifier('post', id, p => (p.prog = prog));
      dire('reussi', 'Programme enregistré', 'Tes élèves le voient dans /Buvette.');
    },
    fini: () => DJ.retour()
  });

  DJ.ECRANS.collectif = {
    parent: 'groupes',
    menu: 'groupes',
    titre: id => {
      const p = D.get('post', id);
      return p && p.nv
        ? [nomDe(p), [p.nv.sport, p.nv.time, p.nv.dur].filter(Boolean).join(' · ')]
        : ['Cours ouvert', ''];
    },
    corps: id => {
      const p = D.get('post', id);
      if (!p || !p.nv) return DJ.etat('cours', 'Cours introuvable', 'Il a peut-être été retiré.');
      const nv = p.nv,
        dates = (nv.dates || []).filter(d => d >= DJ.auj()).sort();
      return `<div class="pile">${estStage(p) ? window.Programme.ligne(id, p.prog, joursDe(p)) : ''}${dates
        .map(
          d =>
            `<section class="carte"><h2 class="t-carte">${esc(DJ.jourLong(d))}</h2>${(nv.tiers || [])
              .map(t => {
                const l = inscrits(nv, d, t),
                  max = places(t),
                  manque = Math.max(0, (+t.places || 0) - l.length);
                return `<div class="dj-offres__tete"><h3 class="dj-sous-titre">${esc(nomGroupe(t))} · ${l.length} sur ${max}</h3><span class="etiquette ${manque ? 'etiquette--neutre' : 'etiquette--reussi'}">${manque ? `Il manque ${DJ.pluriel(manque, 'élève')}` : `${P('cocher')}Confirmé`}</span></div>${
                  l.length
                    ? `<div class="liste">${l
                        .map(
                          (k, i) =>
                            `<div class="ligne">${DJ.avatar(M.nom(k))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span>${i >= max ? '<span class="ligne__detail">Liste d’attente</span>' : ''}</span><button class="bouton-picto bouton-picto--plat" type="button" data-a="desinscrire" data-id="${esc(p.id)}" data-cle="${esc(d + '|' + t.id)}" data-k="${esc(k)}" aria-label="Désinscrire ${esc(M.nom(k))}">${P('fermer')}</button></div>`
                        )
                        .join('')}</div>`
                    : '<p class="t-petit t-second">Personne pour l’instant.</p>'
                }<div class="dj-pied"><button class="bouton bouton--surface bouton--petit" type="button" data-a="inscrire" data-id="${esc(p.id)}" data-cle="${esc(d + '|' + t.id)}">${P('plus')}<span class="bouton__nom">Inscrire un élève</span></button></div>`;
              })
              .join(
                ''
              )}<div class="dj-pied"><button class="bouton bouton--discret bouton--petit" type="button" data-a="retirerDate" data-id="${esc(p.id)}" data-d="${d}">${P('interdit')}<span class="bouton__nom">Retirer cette date</span></button></div></section>`
        )
        .join('')}
        <button class="bouton bouton--discret" type="button" data-a="fermerCollectif" data-id="${esc(p.id)}">${P('corbeille')}<span class="bouton__nom">Retirer ce cours</span></button></div>`;
    }
  };

  /* ---------- inscrire, désinscrire ---------- */
  const bouge = (id, cle, k, oui) => {
    const d = cle.split('|')[0];
    D.modifier('post', id, p => {
      p.nv.ins = p.nv.ins || {};
      const l = p.nv.ins[cle] || [];
      p.nv.ins[cle] = oui ? l.concat(k) : l.filter(x => x !== k);
      p.nv.at = p.nv.at || {};
      p.nv.at[k] = Object.assign({}, p.nv.at[k]);
      if (oui) p.nv.at[k][d] = Date.now();
      else delete p.nv.at[k][d];
    });
  };
  DJ.A.inscrire = d => {
    const p = D.get('post', d.id),
      jour = d.cle.split('|')[0];
    const deja = new Set((p.nv.tiers || []).flatMap(t => inscrits(p.nv, jour, t)));
    // un cours ouvert ne connaît que les adhérents : le serveur pose leur séance dans leur compte
    const l = M.mesEleves().filter(e => M.estMembre(e.k) && !deja.has(e.k));
    DJ.panneau(
      'Inscrire un élève',
      l.length
        ? `<div class="liste">${l.map(e => `<button class="ligne" type="button" data-a="inscrireEleve" data-id="${esc(d.id)}" data-cle="${esc(d.cle)}" data-k="${esc(e.k)}">${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span></span>${P('plus')}</button>`).join('')}</div>`
        : DJ.etat(
            'joueur',
            'Personne à inscrire',
            'Seuls les élèves avec un compte /Buvette peuvent être inscrits ici.'
          )
    );
  };
  DJ.A.inscrireEleve = d => {
    bouge(d.id, d.cle, d.k, true);
    DJ.fermerPanneau();
    dire('reussi', 'Élève inscrit', M.nom(d.k));
  };
  DJ.A.desinscrire = d => {
    bouge(d.id, d.cle, d.k, false);
    window.Socle.message({
      etat: 'reussi',
      titre: 'Élève désinscrit',
      detail: M.nom(d.k),
      action: { nom: 'Annuler', faire: h => (bouge(d.id, d.cle, d.k, true), h.fermer()) }
    });
  };
  DJ.A.retirerDate = async d => {
    const p = D.get('post', d.id),
      n = total(p.nv, d.d);
    const ok = await DJ.confirmer({
      titre: 'Retirer cette date ?',
      texte: n ? `${DJ.pluriel(n, 'inscrit')} : leur séance sera annulée.` : 'Personne n’est inscrit.',
      oui: 'Retirer',
      danger: true
    });
    if (!ok) return;
    D.modifier('post', d.id, x => (x.nv.dates = x.nv.dates.filter(y => y !== d.d)));
    dire('reussi', 'Date retirée');
    if (!D.get('post', d.id).nv.dates.some(x => x >= DJ.auj())) DJ.aller('groupes');
  };
  DJ.A.fermerCollectif = async d => {
    const p = D.get('post', d.id),
      dates = p.nv.dates.filter(x => x >= DJ.auj()),
      n = dates.reduce((s, x) => s + total(p.nv, x), 0);
    const ok = await DJ.confirmer({
      titre: 'Retirer ce cours ?',
      texte: n
        ? `Les séances à venir sont annulées : ${DJ.pluriel(n, 'inscription')} en tout.`
        : 'Il disparaît de la page de réservation.',
      oui: 'Retirer',
      danger: true
    });
    if (!ok) return;
    // sans date à venir, le serveur annule les cours déjà posés ; la publication reste comme trace
    D.modifier('post', d.id, x => (x.nv.dates = x.nv.dates.filter(y => y < DJ.auj())));
    DJ.aller('groupes');
    dire('reussi', 'Cours retiré');
  };

  /* ---------- ouvrir un cours ou un stage ---------- */
  const O = (DJ.S.ouvrir = { dates: [], sport: 'Padel' });
  const puces = () =>
    O.dates.length
      ? O.dates
          .map(
            d =>
              `<button class="filtre" type="button" data-a="oterDate" data-d="${d}" aria-label="Retirer ${esc(DJ.jourLong(d))}">${esc(DJ.jourCourt(d))}${P('fermer')}</button>`
          )
          .join('')
      : '<span class="t-petit t-second">Aucune date choisie.</span>';
  const majDates = () => {
    const z = document.getElementById('dj-dates');
    if (z) z.innerHTML = puces();
  };
  const choixNiveaux = () => {
    const e = echelle(O.sport),
      v = O.sport === 'Tennis' ? ['30/5', '15/5'] : ['3', '5'];
    return DJ.choix('lo', 'Du niveau', e, v[0]) + DJ.choix('hi', 'Au niveau', e, v[1]);
  };
  DJ.A.nouveauCollectif = d => {
    O.dates = d.jour && d.jour >= DJ.auj() ? [d.jour] : [];
    O.sport = 'Padel';
    const heures = [];
    for (let m = 7 * 60; m <= 22 * 60; m += 30) heures.push([DJ.heure(m), DJ.heure(m)]);
    DJ.panneau(
      'Cours ouvert',
      `${DJ.ouCreer('nouveauCollectif', d)}<form class="dj-feuille" data-form="collectif">
        ${DJ.segments(
          'mode',
          'Type',
          [
            ['cours', 'Cours'],
            ['partie', 'Partie'],
            ['stage', 'Stage']
          ],
          'cours'
        )}
        ${DJ.champ('theme', 'Nom ou thème', '', { max: 60, aide: 'Par exemple : la sortie de vitre.' })}
        ${DJ.segments(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          'Padel'
        )}
        <div class="dj-champs-2" id="dj-niveaux">${choixNiveaux()}</div>
        <div class="dj-champs-2">${DJ.choix('h', 'Heure', heures, d.h || '18 h')}${DJ.choix(
          'dur',
          'Durée',
          [60, 75, 90, 120, 180].map(m => [DJ.duree(m), DJ.duree(m)]),
          '1 h 30'
        )}</div>
        <div class="dj-champs-2">${DJ.champ('mini', 'Minimum pour jouer', '3', { mode: 'numeric', requis: true })}${DJ.champ('maxi', 'Places', '4', { mode: 'numeric', requis: true })}</div>
        ${DJ.champ('prix', 'Prix par personne (€)', '', { mode: 'decimal' })}
        <div><p class="t-petit-fort">Dates</p><div class="dj-ajout-date">${DJ.champ('date', 'Ajouter une date', DJ.plus(DJ.auj(), 7), { type: 'date' })}<button class="bouton bouton--surface" type="button" data-a="ajouterDate">${P('plus')}<span class="bouton__nom">Ajouter</span></button></div><div class="filtres dj-eleves-choix" id="dj-dates">${puces()}</div><p class="t-petit t-second">Un stage : 3 à 5 dates en 7 jours.</p></div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cours')}<span class="bouton__nom">Ouvrir les inscriptions</span></button>
      </form>`
    );
  };
  DJ.A.ajouterDate = (_, b) => {
    const v = b.closest('form').querySelector('[name="date"]').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < DJ.auj()) return dire('erreur', 'Choisis une date à venir');
    if (O.dates.length >= 12) return dire('erreur', '12 dates au plus');
    if (!O.dates.includes(v)) O.dates = O.dates.concat(v).sort();
    majDates();
  };
  DJ.A.oterDate = d => {
    O.dates = O.dates.filter(x => x !== d.d);
    majDates();
  };
  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-form="collectif"] [data-seg-nom="sport"]')) return;
    O.sport = ev.detail.valeur;
    const z = document.getElementById('dj-niveaux');
    z.innerHTML = choixNiveaux();
    window.Socle.init(z);
  });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="collectif"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      mini = parseInt(v.mini, 10),
      maxi = parseInt(v.maxi, 10),
      dates = O.dates.slice(),
      e = echelle(v.sport).map(x => x[0]);
    if (!dates.length) return dire('erreur', 'Ajoute au moins une date');
    if (!(mini >= 1) || !(maxi >= mini) || maxi > 40)
      return dire('erreur', 'Places à vérifier', 'Le minimum ne dépasse pas le nombre de places.');
    if (v.mode === 'stage' && (dates.length < 3 || dates.length > 5 || DJ.plus(dates[0], 6) < dates[dates.length - 1]))
      return dire('erreur', 'Dates du stage à vérifier', 'Un stage compte 3 à 5 dates en 7 jours.');
    const [lo, hi] = [v.lo, v.hi].sort((a, b) => e.indexOf(a) - e.indexOf(b));
    const id = DJ.nouvelId('p');
    const nv = {
      mode: v.mode === 'partie' ? 'partie' : 'cours',
      sport: v.sport,
      theme: v.theme || (v.mode === 'stage' ? 'Stage' : ''),
      body: '',
      time: v.h,
      dur: v.dur,
      place: '',
      price: v.prix.replace(/[^\d.,]/g, ''),
      dates,
      tiers: [{ id: 't1', lo, hi, places: mini, max: maxi }],
      ins: {},
      at: {}
    };
    if (v.mode === 'partie') nv.fmt = 'Double';
    if (v.mode === 'stage') nv.stage = true;
    D.modifier('post', id, p =>
      Object.assign(p, {
        by: D.moi,
        t: 'À l’instant',
        at: Date.now(),
        kind: 'niveaux',
        mur: false,
        likes: 0,
        com: [],
        nv
      })
    );
    DJ.fermerPanneau();
    dire('reussi', 'Inscriptions ouvertes', DJ.pluriel(dates.length, 'date'));
    DJ.aller('collectif', id);
  });
})();
