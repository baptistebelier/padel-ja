/* Nouvelle /Dojo — dojo/recherche.js : la Recherche, les Notifications et le menu Nouveau
   (maquettes Figma 35:12467, 30:5041 et 32:5279).
   Une séance ponctuelle et un achat s'écrivent comme coach_creer_groupe et coach_attribuer_formule (lib/mcp.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.recherche = { q: '' });

  /* ---------- Recherche ---------- */
  function resultats(q) {
    const t = DJ.plat(q.trim());
    if (t.length < 2)
      return DJ.etat('recherche', 'Cherche un élève, un groupe ou une séance', 'Deux lettres suffisent.');
    const eleves = M.elevesAffiches()
        .filter(e => DJ.plat(e.n).includes(t))
        .slice(0, 6),
      groupes = D.reunir(() => M.groupes().map(g => ({ id: g.id, name: g.name, once: g.once, detail: M.creneau(g) })))
        .filter(g => !g.once && DJ.plat(g.name).includes(t))
        .slice(0, 6),
      cles = new Set(eleves.map(e => e.k)),
      ids = new Set(groupes.map(g => g.id));
    const seances = D.reunir(() => M.seances(DJ.auj(), DJ.plus(DJ.auj(), 30), 'tous'))
      .sort((a, b) => a.d.localeCompare(b.d))
      .filter(
        x => !x.annulee && (ids.has(x.g.id) || M.eleves(x.g).some(k => cles.has(k)) || DJ.plat(x.g.name).includes(t))
      )
      .slice(0, 5);
    if (!eleves.length && !groupes.length && !seances.length)
      return DJ.etat('recherche', 'Rien trouvé', 'Essaie un autre nom.');
    const un = eleves.length === 1 ? eleves[0] : null;
    return (
      (eleves.length
        ? `<h2 class="dj-section">Élèves</h2><div class="liste">${eleves.map(e => `<a class="ligne" href="#/eleve/${encodeURIComponent(D.ref(e, e.k))}">${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span><span class="ligne__detail">${esc([e.sit.txt, D.tous && D.nomDe(e.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</a>`).join('')}</div>`
        : '') +
      (groupes.length
        ? `<h2 class="dj-section">Groupes</h2><div class="liste">${groupes.map(g => `<a class="ligne" href="#/groupe/${encodeURIComponent(D.ref(g, g.id))}">${DJ.avatar(g.name)}<span class="ligne__textes"><span class="ligne__titre">${esc(g.name)}</span><span class="ligne__detail">${esc([g.detail, D.tous && D.nomDe(g.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</a>`).join('')}</div>`
        : '') +
      (seances.length
        ? `<h2 class="dj-section">Séances</h2><div class="liste">${seances.map(x => `<a class="ligne" href="#/seance/${encodeURIComponent(D.ref(x, x.id))}"><span class="dj-pastille">${DJ.date(x.d).getDate()}</span><span class="ligne__textes"><span class="ligne__titre">${esc(`${DJ.jourLong(x.d)}, ${x.h}`)}</span><span class="ligne__detail">${esc([x.g.name, x.lieu, D.tous && D.nomDe(x.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</a>`).join('')}</div>`
        : '') +
      (un
        ? `<h2 class="dj-section">Actions</h2><div class="liste">
            <button class="ligne" type="button" data-a="nouvelleSeance" data-club="${esc(un.dans)}" data-id="${esc(un.k)}">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">Programmer une séance</span></span><span class="t-petit t-second">${esc(un.n)}</span>${P('droite', 'ligne__chevron')}</button>
            <button class="ligne" type="button" data-a="notePaiement" data-club="${esc(un.dans)}" data-id="${esc(un.k)}">${P('argent')}<span class="ligne__textes"><span class="ligne__titre">Noter un paiement</span></span><span class="t-petit t-second">${esc(un.n)}</span>${P('droite', 'ligne__chevron')}</button>
            <button class="ligne" type="button" data-a="eleveEcrire" data-club="${esc(un.dans)}" data-id="${esc(un.k)}">${P('message')}<span class="ligne__textes"><span class="ligne__titre">Écrire</span></span><span class="t-petit t-second">${esc(un.n)}</span>${P('droite', 'ligne__chevron')}</button>
          </div>`
        : '')
    );
  }
  DJ.ECRANS.recherche = {
    titre: () => ['Recherche', ''],
    corps: () =>
      `<div class="pile dj-recherche"><label class="recherche">${P('recherche')}<input type="search" placeholder="Élève, groupe, séance…" value="${esc(S.q)}" data-saisie="rechercheQ" aria-label="Rechercher" autofocus></label><div>${resultats(S.q)}</div></div>`
  };
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'rechercheQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const c = document.querySelector('[data-saisie="rechercheQ"]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });

  /* ---------- Notifications, jour par jour (socle/avis.js) ----------
     Les messages des 14 derniers jours sont lus dans le club ; réservations, absences, paiements et alertes sont gardés 30 jours
     par le serveur. */
  const AV = window.Avis.creer('dojo');
  const cite = t => (t ? `« ${t.length > 120 ? t.slice(0, 119).trimEnd() + '…' : t} »` : '');
  M.notifications = () => {
    const depuis = Date.now() - 14 * 864e5,
      l = [];
    D.liste('suivi').forEach(s => {
      if (s.by === D.moi || !s.at || s.at < depuis) return;
      const video = s.k === 'video';
      l.push({
        at: s.at,
        cle: 's' + s.at,
        picto: video ? 'jouer' : 'message',
        titre: `${M.nom(s.by)} ${video ? 't’envoie une vidéo' : 't’écrit'}`,
        detail: cite(s.txt),
        cid: 'e:' + s.to
      });
    });
    D.liste('msg').forEach(m => {
      if (m.by === D.moi || !m.at || m.at < depuis || !/^c:/.test(m.ref || '')) return;
      const ch = D.get('chan', m.ref.slice(2));
      if (!ch) return;
      l.push({
        at: m.at,
        cle: 'm' + m.at,
        picto: 'groupe',
        titre: ch.name || 'Discussion',
        detail: `${M.nom(m.by)} : ${cite(m.x) || 'une photo'}`,
        cid: m.ref
      });
    });
    return l.sort((a, b) => b.at - a.at).slice(0, 30);
  };
  /* la phrase envoyée au téléphone devient un titre court, son détail et un picto qui dit le sujet */
  const SUJETS = [
    [/^(Nouvelle réservation|Collectif confirmé) : (.+)$/, 'agenda', m => [m[1], m[2]]],
    [/^Séance annulée : (.+)$/, 'interdit', m => ['Séance annulée', m[1]]],
    [/^(.+?) annule : (.+)$/, 'interdit', m => ['Séance annulée', `${m[1]}, ${m[2]}`]],
    [/^Collectif sous le minimum[^:]*: (.+)$/, 'interdit', m => ['Collectif annulé', `Pas assez d’inscrits : ${m[1]}`]],
    [
      /^(.+?) s'inscrit( par le lien)? : (.+)$/,
      'joueur',
      m => ['Nouvelle inscription', `${m[1]}${m[2] || ''}, ${m[3]}`]
    ],
    [/^(.+?) (?:se désinscrit|se retire) : (.+)$/, 'joueur', m => ['Désinscription', `${m[1]}, ${m[2]}`]],
    [/^(.+?) sera absent : (.+)$/, 'joueur', m => ['Absence prévue', `${m[1]}, ${m[2]}`]],
    [/^(.+?) sera (?:finalement là|présent) : (.+)$/, 'joueur', m => ['Présence confirmée', `${m[1]}, ${m[2]}`]],
    [/^(.+?) : paiement attendu de ([^,]+), (.+)$/, 'argent', m => ['Paiement attendu', `${m[1]} : ${m[2]}, ${m[3]}`]],
    [/^(.+?) a terminé son cycle : (.+)$/, 'argent', m => ['Cycle terminé', `${m[1]}, ${m[2]}`]],
    [/^(.+?) a utilisé toutes ses séances : (.+)$/, 'argent', m => ['Pack terminé', `${m[1]}, ${m[2]}`]],
    [
      /^(.+?) accepte son rétroplanning(?: : (.+))?$/,
      'agenda',
      m => ['Rétroplanning accepté', m[1] + (m[2] ? ' : ' + m[2] : '')]
    ],
    [
      /^(.+?) demande une modification de son rétroplanning(?: : (.+))?$/,
      'agenda',
      m => ['Rétroplanning à revoir', m[1] + (m[2] ? ' : ' + m[2] : '')]
    ],
    [/^(Demain : \d+ séances?), (.+)$/, 'agenda', m => [m[1], m[2][0].toUpperCase() + m[2].slice(1)]],
    [
      /^Ton agenda (\d+) est illisible : (.+)$/,
      'attention',
      m => [`Agenda ${m[1]} illisible`, m[2][0].toUpperCase() + m[2].slice(1)]
    ]
  ];
  DJ.sujetAvis = txt => {
    for (const [re, picto, lire] of SUJETS) {
      const m = re.exec(txt || '');
      if (m) {
        const [titre, detail] = lire(m);
        return { picto, titre, detail };
      }
    }
    return Object.assign({ picto: 'cloche' }, window.Avis.couper(txt));
  };
  /* la démonstration montre à quoi ça ressemble ; une vraie connexion la remplace */
  const DEMO = [
    [0.02, 'Nouvelle réservation : Cours individuel ven. à 14 h avec Paul Girard'],
    [2, 'Camille a utilisé toutes ses séances : Cours individuel'],
    [6, 'Demain : 3 séances, la première à 9 h'],
    [8, 'Inès sera absent : Adultes compétition, mardi à 19 h'],
    [12, 'Thomas : paiement attendu de 240 €, Pack 10 séances']
  ].map(([j, body], i) => ({ id: 'demo' + i, at: Date.now() - j * 864e5, body, url: '#/today' }));
  let avis = [];
  DJ.lireAvis = async () => {
    if (D.mode !== 'live') return;
    const lus = await D.api('/api/ram/notifs?app=coach').catch(() => null);
    if (!lus) return;
    const signe = l => l.length + ' ' + (l[0] ? l[0].id : ''),
      avant = signe(avis);
    avis = (lus.items || []).filter(x => !/#\/(dm|chan)\//.test(x.url || ''));
    if (signe(avis) !== avant) DJ.redessiner();
  };
  setInterval(() => document.visibilityState === 'visible' && DJ.lireAvis(), 60000);
  DJ.A.ouvrirAvis = d => DJ.ouvrirLien(d.url);
  const notifs = () =>
    D.reunir(M.notifications)
      .map(n => Object.assign(n, { a: 'ouvrirConv', d: { club: n.dans, id: n.cid } }))
      .concat(
        (D.mode === 'demo' ? DEMO : avis).map(x =>
          Object.assign(
            { at: x.at, cle: 'n' + x.id, a: x.url && 'ouvrirAvis', d: { url: x.url } },
            DJ.sujetAvis(x.body)
          )
        )
      );
  DJ.nNotifs = () => AV.nouvelles(notifs());
  DJ.A.notifications = () => {
    const l = notifs(),
      { sous, outil, corps } = AV.panneau(l);
    if (l.length) return DJ.panneau('Notifications', corps, '', { sous, outil });
    DJ.panneau(
      'Notifications',
      DJ.etat(
        'cloche',
        'Rien de neuf',
        'Les réservations, les paiements et les messages de tes élèves apparaîtront ici.'
      )
    );
  };
  // tout est lu : les points s'éteignent, la liste reste à l'écran
  DJ.A.toutLu = () => {
    AV.toutLu(notifs());
    DJ.A.notifications();
    DJ.redessiner();
  };

  /* ---------- Nouveau ---------- */
  /* depuis une case vide du planning : le jour et l'heure sont déjà choisis */
  DJ.A.nouveau = d => {
    const quand = d && d.jour ? ` data-jour="${esc(d.jour)}" data-h="${esc(d.h || '')}"` : '';
    const ligne = (a, picto, nom, detail) =>
      `<button class="ligne" type="button" data-a="${a}"${quand}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span></span><span class="t-petit t-second">${esc(detail)}</span>${P('droite', 'ligne__chevron')}</button>`;
    DJ.panneau(
      quand ? `${DJ.jourCourt(d.jour)} · ${d.h}` : 'Nouveau',
      `<div class="liste dj-nouveau">
        ${ligne('nouvelleSeance', 'agenda', 'Séance', 'Une date, 1 à 4 élèves')}
        ${ligne('nouveauGroupe', 'groupe', 'Groupe', 'Chaque semaine')}
        ${ligne('nouveauCollectif', 'cours', 'Cours ouvert', 'Inscriptions, stage')}
        ${ligne('nouveauCreneau', 'interdit', 'Créneau bloqué', 'Pas de réservation')}
        ${quand ? '' : ligne('nouvelAchat', 'argent', 'Achat d’un élève', 'Pack, abonnement, séance') + ligne('nouveauMessage', 'message', 'Message', 'Élève ou groupe')}
      </div>`
    );
  };
  const heures = () => {
    const l = [];
    for (let m = 7 * 60; m <= 22 * 60; m += 30) l.push([DJ.heure(m), DJ.heure(m)]);
    return l;
  };
  DJ.A.nouvelleSeance = d => {
    const eleves = M.mesEleves();
    DJ.panneau(
      'Nouvelle séance',
      `${d.id ? '' : DJ.ouCreer('nouvelleSeance', d)}<form class="dj-feuille" data-form="seancePonctuelle">
        ${eleves.length ? `<p class="t-petit-fort">Élèves</p><div class="filtres dj-eleves-choix" data-coche-nom="eleves">${eleves.map(e => `<button class="filtre" type="button" aria-pressed="${e.k === d.id}" data-v="${esc(e.k)}">${e.k === d.id ? P('cocher') : ''}${esc(e.n)}</button>`).join('')}</div>` : ''}
        ${DJ.champ('nouveau', eleves.length ? 'Ou un nouvel élève (prénom et nom)' : 'Élève (prénom et nom)', '', { max: 60 })}
        <div class="dj-champs-2">${DJ.champ('date', 'Date', d.jour || DJ.plus(DJ.auj(), 1), { type: 'date', requis: true })}${DJ.choix('h', 'Heure', heures(), d.h || '18 h')}</div>
        <div class="dj-champs-2">${DJ.choix(
          'dur',
          'Durée',
          [45, 60, 75, 90, 120].map(m => [DJ.duree(m), DJ.duree(m)]),
          '1 h'
        )}${DJ.choix(
          'lieu',
          'Lieu',
          M.lieux().map(l => [l, l]),
          'En salle'
        )}</div>
        ${DJ.choix(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          'Padel'
        )}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('agenda')}<span class="bouton__nom">Programmer la séance</span></button>
      </form>`
    );
  };
  DJ.A.nouvelAchat = d => {
    const eleves = M.mesEleves(),
      O = D.offres || {},
      produits = []
        .concat(
          (O.packs || []).map(p => [
            'pack:' + p.id,
            `${p.nom || 'Pack ' + p.seances + ' séances'} · ${DJ.euros(p.prix)}`
          ])
        )
        .concat((O.abos || []).map(a => ['abo:' + a.id, `${a.nom} · ${DJ.euros(a.prix)}`]))
        .concat((O.formules || []).map(f => ['seance:' + f.id, `${f.nom} (à l’unité) · ${DJ.euros(f.prix)}`]));
    if (!eleves.length || !produits.length)
      return DJ.panneau(
        'Achat d’un élève',
        (d.id ? '' : DJ.ouCreer('nouvelAchat', d)) +
          DJ.etat(
            'argent',
            !eleves.length ? 'Pas encore d’élève' : 'Pas encore de formule',
            !eleves.length
              ? 'Ajoute d’abord un élève à un cours.'
              : 'Tes packs et abonnements apparaîtront ici une fois créés.'
          )
      );
    DJ.panneau(
      'Achat d’un élève',
      `${d.id ? '' : DJ.ouCreer('nouvelAchat', d)}<form class="dj-feuille" data-form="achat">
        ${DJ.choix(
          'eleve',
          'Élève',
          eleves.map(e => [e.k, e.n]),
          d.id || eleves[0].k
        )}
        ${DJ.choix('produit', 'Produit', produits, produits[0][0])}
        ${DJ.champ('date', 'Date de l’achat', DJ.auj(), { type: 'date', requis: true })}
        ${DJ.segments(
          'regle',
          'Paiement',
          [
            ['non', 'À encaisser'],
            ['oui', 'Déjà payé'],
            ['plusieurs', 'Plusieurs fois']
          ],
          'non'
        )}
        ${DJ.segments(
          'moyen',
          'Moyen de paiement',
          [
            ['Carte', 'Carte'],
            ['Espèces', 'Espèces'],
            ['Virement', 'Virement']
          ],
          'Carte'
        )}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('plus')}<span class="bouton__nom">Ajouter l’achat</span></button>
      </form>`
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="seancePonctuelle"], [data-form="achat"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return window.Socle.message({ etat: 'erreur', titre: 'Date à vérifier' });
    if (f.dataset.form === 'seancePonctuelle') {
      const l = (v.eleves || []).slice(0, 4);
      if (v.nouveau) {
        const k = DJ.nouvelId('e');
        D.modifier('eleve', k, e =>
          Object.assign(e, { n: v.nouveau.slice(0, 60), sport: v.sport || 'Padel', parents: [] })
        );
        l.push(k);
      }
      if (!l.length) return window.Socle.message({ etat: 'erreur', titre: 'Choisis au moins un élève' });
      const id = DJ.nouvelId('g'),
        mem = l.filter(M.estMembre),
        ext = l.filter(k => !M.estMembre(k));
      D.modifier('group', id, g =>
        Object.assign(g, {
          type: 'train',
          name: l
            .map(k => DJ.nomCourt(M.nom(k)))
            .join(', ')
            .slice(0, 60),
          sport: v.sport || 'Padel',
          day: DJ.date(v.date).getDay(),
          h: v.h,
          dur: v.dur,
          defLoc: v.lieu || 'En salle',
          locPref: 1,
          coach: D.moi,
          mem,
          ext,
          once: v.date,
          sub: `${v.date.split('-').reverse().join('/')} ${v.h} · ${v.dur}`,
          tarif: { mode: 'seance', prix: 0 },
          at: Date.now()
        })
      );
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Séance programmée', detail: `${DJ.jourLong(v.date)}, ${v.h}` });
      DJ.aller('seance', id + '.' + v.date);
    } else {
      const [t, ref] = String(v.produit).split(':'),
        O = D.offres || {},
        o = (t === 'pack' ? O.packs : t === 'abo' ? O.abos : O.formules).find(x => x.id === ref);
      if (!o || !v.eleve) return;
      const prix = +o.prix || 0,
        h = {
          id: DJ.nouvelId('h'),
          t,
          ref,
          d: v.date,
          nom: t === 'pack' ? o.nom || `Pack ${o.seances} séances` : o.nom,
          prix
        };
      if (t === 'pack') h.n = +o.seances || 0;
      if (t === 'abo') {
        const q = R.parMoisDef(o);
        if (q > 0) h.pm = q;
        const mois = ({ mois: 1, trimestre: 3, '6 mois': 6, an: 12 }[o.periode] || 12) * (o.duree || 1),
          [y, m, j] = v.date.split('-').map(Number);
        h.fin = DJ.iso(new Date(y, m - 1 + mois, j - 1));
      }
      h.pay =
        v.regle === 'oui'
          ? { ech: [{ s: 0, m: prix, ok: v.date }], moyen: v.moyen || 'Carte' }
          : { ech: [{ s: 0, m: prix, ok: '' }] };
      const plusieurs = v.regle === 'plusieurs' && t !== 'seance';
      if (plusieurs) M.planDefaut(h, o);
      D.modifier('eleve', v.eleve, e => {
        if (!e.n) e.n = M.nom(v.eleve);
        e.achats = (e.achats || []).concat(h);
      });
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Achat ajouté', detail: `${M.nom(v.eleve)} · ${h.nom}` });
      // en plusieurs fois : la page de paiement s'ouvre pour ajuster
      if (plusieurs) DJ.aller('paiement', v.eleve + ':' + h.id);
    }
  });
})();
