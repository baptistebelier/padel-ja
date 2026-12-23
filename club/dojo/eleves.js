/* Nouvelle /Dojo — dojo/eleves.js : les Élèves et la fiche d'un élève (maquettes Figma 19:943, 19:1085 et 20:2448).
   Sur ordinateur, la liste à gauche et la fiche à droite ; au téléphone, la fiche s'ouvre en sous-page.
   Les packs et ce qu'il reste à payer viennent de REGLES.resumeAchats : le même calcul que le serveur et /Buvette. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.eleves = { q: '', filtre: 'tous', onglet: 'seances' });

  /* ---------- données d'un élève ---------- */
  /* mes élèves : ceux de mes cours, et les fiches d'élèves du club */
  M.mesEleves = () => {
    const cles = new Set(D.liste('eleve').map(e => e.id));
    M.mesGroupes().forEach(g => M.eleves(g).forEach(k => cles.add(k)));
    return [...cles]
      .map(k => ({ k, n: M.nom(k), fiche: D.get('eleve', k) || {} }))
      .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
  };
  /* la liste affichée : celle du club ouvert, ou de tous mes clubs réunis (situation calculée dans son club) */
  M.elevesAffiches = () =>
    DJ.classer(
      'eleves',
      D.reunir(() =>
        DJ.mesurer(
          'eleves',
          M.mesEleves().map(e => Object.assign(e, { sit: M.situation(e.k) }))
        )
      )
    );
  M.groupesDe = k => M.groupes().filter(g => !M.termine(g) && M.eleves(g).includes(k));
  M.achats = k => {
    const r = D.uneFois('achats ' + k, () => resumer(k));
    return Object.assign({}, r, { achats: r.achats.slice() });
  };
  const resumer = k => {
    const f = D.get('eleve', k) || {};
    return R.resumeAchats(k, f.achats || [], D.liste('seance'), M.groupes(), D.offres, DJ.auj());
  };
  /* « 3 séances restantes », « À encaisser », « Abonné », « À jour » */
  M.situation = k => {
    const r = M.achats(k).achats;
    if (r.some(a => a.aPayer > 0)) return { txt: 'À encaisser', filtre: 'encaisser' };
    const abo = r.find(a => a.t === 'abo');
    if (abo) return { txt: 'Abonné', filtre: 'abonnes' };
    const pack = r.find(a => a.t === 'pack');
    if (pack) {
      const reste = Math.max(0, pack.n - pack.used);
      return {
        txt: reste ? `${DJ.pluriel(reste, 'séance restante', 'séances restantes')}` : 'Pack terminé',
        filtre: 'tous'
      };
    }
    return { txt: 'À jour', filtre: 'tous' };
  };

  /* ---------- la liste ---------- */
  function liste(choisi) {
    const q = DJ.plat(S.q.trim());
    const tous = M.elevesAffiches();
    const l = tous.filter(e => (!q || DJ.plat(e.n).includes(q)) && (S.filtre === 'tous' || e.sit.filtre === S.filtre));
    const filtres = [
      ['tous', 'Tous'],
      ['abonnes', 'Abonnés'],
      ['encaisser', 'À encaisser']
    ];
    return `<div class="pile dj-eleves__liste">
      <div class="dj-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher un élève" value="${esc(S.q)}" data-saisie="elevesQ" aria-label="Rechercher un élève"></label>${DJ.boutonTri('eleves')}</div>
      <div class="filtres" data-un-seul role="group" aria-label="Filtrer">${filtres
        .map(
          ([v, n]) =>
            `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="elevesFiltre" data-id="${v}">${S.filtre === v ? P('cocher') : ''}${n}</button>`
        )
        .join('')}</div>
      ${DJ.carteDoublons()}
      ${
        l.length
          ? `<div class="liste">${l
              .map(
                e =>
                  `<a class="ligne" href="#/eleve/${encodeURIComponent(D.ref(e, e.k))}"${e.k === choisi && e.dans === D.club ? ' aria-selected="true"' : ''}>${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span><span class="ligne__detail">${esc([DJ.detailTri('eleves', e) || e.sit.txt, D.tous && D.nomDe(e.dans)].filter(Boolean).join(' · '))}</span></span>${+e.fiche.lvl ? `<span class="etiquette etiquette--neutre dj-niveau">${P('etoile')}<span class="dj-niveau__mot">Niveau </span>${esc(String(e.fiche.lvl))}</span>` : ''}${P('droite', 'ligne__chevron')}</a>`
              )
              .join('')}</div>`
          : DJ.etat(
              'joueur',
              tous.length ? 'Aucun élève trouvé' : 'Pas encore d’élève',
              tous.length
                ? 'Essaie un autre nom ou un autre filtre.'
                : 'Ajoute tes élèves à un cours : ils apparaîtront ici.'
            )
      }
    </div>`;
  }

  /* ---------- la fiche ---------- */
  function carteAchat(k) {
    const a = M.achats(k).achats.find(x => x.t === 'pack' || x.t === 'abo');
    if (!a) return '';
    const cases =
      a.t === 'pack' && a.n
        ? `<div class="dj-cases" role="img" aria-label="${a.used} séances faites sur ${a.n}">${Array.from({ length: a.n }, (_, i) => `<span${i < a.used ? ' data-faite' : i === a.used ? ' data-prochaine' : ''}>${i < a.used ? P('cocher') : ''}</span>`).join('')}</div>`
        : '';
    const prochaine = M.seances(DJ.auj(), DJ.plus(DJ.auj(), 60), 'tous').find(
      x => M.eleves(x.g).includes(k) && !x.annulee
    );
    const reste = a.t === 'pack' ? Math.max(0, a.n - a.used) : 0;
    return `<div class="carte dj-achat">
      <div class="dj-achat__tete"><span class="t-carte">${esc(a.nom || (a.t === 'pack' ? 'Pack' : 'Abonnement'))}</span><span class="t-petit-fort t-second">${a.t === 'pack' ? esc(DJ.pluriel(reste, 'restante')) : esc(R.ETATS[a.etat] || '')}</span></div>
      ${cases}
      <div class="dj-achat__pied"><span class="t-petit t-second">${prochaine ? `Prochaine : ${esc(DJ.quand(prochaine.d).toLowerCase())} ${esc(prochaine.h)}` : 'Aucune séance prévue'}</span>${a.aPayer > 0 ? `<span class="etiquette etiquette--attention">${P('attention')}${a.aPayer} € à encaisser</span>` : a.reste > 0 ? `<span class="etiquette etiquette--neutre">${a.reste} € à venir</span>` : `<span class="etiquette etiquette--reussi">${P('cocher')}Payé</span>`}</div>
    </div>`;
  }
  /* toutes les séances passées d'un élève, la plus récente d'abord. L'appel fait foi : il y a aussi celles d'un groupe
     qu'il a quitté, où il est venu une seule fois, ou dont le groupe n'existe plus (nom et heure gardés sur la séance).
     S'y ajoutent les séances des 60 derniers jours où l'appel n'est pas fait. */
  M.historique = k => {
    const auj = DJ.auj(),
      vues = new Map();
    const ajouter = (gid, d) => {
      const id = gid + '.' + d;
      if (d >= auj || vues.has(id)) return;
      const x = M.trouver(id),
        s = x ? x.s : D.liste('seance').find(v => v.g === gid && v.d === d);
      if (x && x.annulee) return;
      vues.set(
        id,
        x || { id, d, s, g: { id: gid, name: (s && s.gnom) || 'Séance' }, h: (s && s.gh) || '', seule: true }
      );
    };
    D.liste('seance').forEach(s => s.pres && s.pres[k] && s.g && s.d && ajouter(s.g, s.d));
    M.groupes().forEach(g => Object.keys(g.att || {}).forEach(d => (g.att[d] || {})[k] != null && ajouter(g.id, d)));
    M.seances(DJ.plus(auj, -60), DJ.plus(auj, -1), 'tous').forEach(
      x => M.eleves(x.g).includes(k) && ajouter(x.g.id, x.d)
    );
    return [...vues.values()].sort((a, b) => b.d.localeCompare(a.d) || DJ.minutes(b.h) - DJ.minutes(a.h));
  };
  function ongletSeances(k) {
    const auj = DJ.auj(),
      recent = DJ.plus(auj, -60),
      avenir = M.seances(auj, DJ.plus(auj, 30), 'tous')
        .filter(x => M.eleves(x.g).includes(k))
        .slice(0, 4),
      passees = M.historique(k),
      faites = S.tout === k ? passees : passees.slice(0, 8);
    const ligne = x => {
      const p = x.seule ? x.s.pres[k] : M.presences(x)[k],
        etiq =
          x.d < auj
            ? p === 'A'
              ? `<span class="etiquette etiquette--neutre">Absent</span>`
              : p === 'E'
                ? `<span class="etiquette etiquette--neutre">Excusé</span>`
                : !p
                  ? `<span class="etiquette etiquette--attention">${P('attention')}Appel à faire</span>`
                  : x.d >= recent && !(x.s && x.s.recap)
                    ? `<span class="etiquette etiquette--attention">${P('attention')}Bilan à écrire</span>`
                    : ''
            : '';
      const an = x.d.slice(0, 4) === auj.slice(0, 4) ? '' : ' ' + x.d.slice(0, 4),
        [debut, fin] = x.seule
          ? ['<div class="ligne">', '</div>']
          : [`<a class="ligne" href="#/seance/${encodeURIComponent(x.id)}">`, P('droite', 'ligne__chevron') + '</a>'];
      return `${debut}<span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(x.d) + an)}</span><span class="ligne__detail">${esc([x.s && x.s.theme, x.g.name].filter(Boolean).join(' · '))}</span>${etiq ? `<span>${etiq}</span>` : ''}</span>${fin}`;
    };
    if (!avenir.length && !passees.length)
      return DJ.etat('agenda', 'Pas encore de séance', 'Ajoute cet élève à un cours pour suivre ses séances.');
    return (
      (avenir.length
        ? `<h3 class="dj-sous-titre">À venir</h3><div class="liste">${avenir.map(ligne).join('')}</div>`
        : '') +
      (faites.length
        ? `<h3 class="dj-sous-titre">Passées · ${passees.length}</h3><div class="liste">${faites.map(ligne).join('')}</div>${
            passees.length > faites.length
              ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="toutesSeances" data-id="${esc(k)}">${P('horloge')}<span class="bouton__nom">Voir les ${passees.length} séances</span></button>`
              : ''
          }`
        : '')
    );
  }
  function ongletPaiements(k) {
    const r = M.achats(k);
    if (!r.achats.length)
      return DJ.etat(
        'argent',
        'Aucun achat en cours',
        r.termines
          ? `${DJ.pluriel(r.termines, 'achat terminé')}.`
          : 'Les packs, abonnements et séances payées apparaîtront ici.'
      );
    return `<div class="liste">${r.achats
      .map(
        a =>
          `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(a.nom || a.t)}</span><span class="ligne__detail">${esc(`Depuis le ${DJ.jourCourt(a.d).toLowerCase()} · ${R.ETATS[a.etat] || ''}`)}</span></span><span class="t-petit-fort">${a.aPayer > 0 ? `${a.aPayer} € à encaisser` : a.reste > 0 ? `${a.reste} € à venir` : 'Payé'}</span></div>`
      )
      .join(
        ''
      )}</div>${r.termines ? `<p class="t-petit t-second" style="margin-top:var(--space-2)">${esc(DJ.pluriel(r.termines, 'achat terminé'))}</p>` : ''}`;
  }
  function ongletEchanges(k) {
    const l = D.liste('suivi')
      .filter(s => s.to === k)
      .sort((a, b) => (a.at || 0) - (b.at || 0));
    const nom = {
      msg: 'Message',
      bilan: 'Bilan',
      video: 'Vidéo',
      contenu: 'Exercice'
    };
    return `${
      l.length
        ? `<div class="dj-echanges">${l
            .map(s => {
              const moi = s.by === D.moi;
              return `<div class="dj-bulle${moi ? ' dj-bulle--moi' : ''}"><span class="t-petit-fort">${esc(moi ? nom[s.k] || 'Message' : M.nom(s.by))}</span><p>${esc(s.txt || '')}</p>${DJ.lienSur(s.url)}<span class="t-petit t-second">${esc(s.at ? DJ.jourCourt(DJ.iso(new Date(s.at))) : '')}</span></div>`;
            })
            .join('')}</div>`
        : DJ.etat('message', 'Pas encore d’échange', 'Écris à cet élève : il retrouve tes messages dans /Buvette.')
    }
    <form class="dj-ecrire" data-form="suivi" data-id="${esc(k)}"><label class="champ champ--long"><span class="champ__boite"><span class="champ__contenu"><textarea class="champ__saisie" name="txt" rows="2" placeholder=" " required></textarea><span class="champ__nom">Message à ${esc(DJ.prenom(M.nom(k)))}</span></span></span></label><button class="bouton" type="submit">${P('envoyer')}<span class="bouton__nom">Envoyer</span></button></form>`;
  }
  function ongletFiche(k) {
    const f = D.get('eleve', k) || {},
      groupes = M.groupesDe(k);
    const info = (picto, nom, val) =>
      val
        ? `<div class="ligne-reglage">${P(picto)}<span class="ligne-reglage__nom">${esc(nom)}</span><span class="ligne-reglage__valeur">${esc(val)}</span></div>`
        : '';
    return `<div class="reglages__groupe">
      ${info('groupe', 'Cours', groupes.map(g => g.name).join(', ') || 'Aucun')}
      ${info('balle', 'Sport', f.sport)}
      ${info('etoile', 'Niveau', f.lvl ? String(f.lvl) : '')}
      ${info('joueur', 'Main', f.hand === 'G' ? 'Gauche' : f.hand === 'D' ? 'Droite' : '')}
      ${info('lien', 'E-mail', f.mail)}
      ${info('lien', 'Téléphone', f.tel)}
      ${info('agenda', 'Fiche créée le', DJ.dateCreation(k))}
      ${(f.parents || []).map(p => info('maison', 'Parent', [p.n, p.tel].filter(Boolean).join(' · '))).join('')}
    </div>
    <div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton bouton--surface" type="button" data-a="modifierEleve" data-id="${esc(k)}">${P('crayon')}<span class="bouton__nom">Modifier la fiche</span></button>${D.get('eleve', k) || D.get('member', k) ? `<button class="bouton bouton--surface" type="button" data-a="choisirDoublon" data-id="${esc(k)}">${P('groupe')}<span class="bouton__nom">Fusionner</span></button>` : ''}</div>
    <div class="carte dj-champ-bloc" style="margin-top:var(--space-4)">
      <label class="champ champ--long"><span class="champ__boite"><span class="champ__contenu"><textarea class="champ__saisie" rows="2" placeholder=" " data-fiche="goals">${esc(f.goals || '')}</textarea><span class="champ__nom">Objectifs</span></span></span></label>
      <label class="champ champ--long"><span class="champ__boite"><span class="champ__contenu"><textarea class="champ__saisie" rows="3" placeholder=" " data-fiche="note">${esc(f.note || '')}</textarea><span class="champ__nom">Note privée</span></span></span><span class="champ__aide">Visible par toi seulement.</span></label>
      <button class="bouton" type="button" data-a="enregistrerFiche" data-id="${esc(k)}">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
    </div>`;
  }
  const ONGLETS = [
    ['seances', 'Séances', ongletSeances],
    ['paiements', 'Paiements', ongletPaiements],
    ['progression', 'Progression', k => DJ.ongletProgression(k)],
    ['echanges', 'Échanges', ongletEchanges],
    ['saison', 'Saison', k => DJ.ongletSaison(k)],
    ['fiche', 'Fiche', ongletFiche]
  ];
  function fiche(k, enPage) {
    const n = M.nom(k),
      groupes = M.groupesDe(k);
    const o = ONGLETS.find(x => x[0] === S.onglet) || ONGLETS[0];
    return `<div class="pile dj-fiche">
      ${enPage ? '' : `<div class="dj-fiche__tete">${DJ.avatar(n, 72)}<div class="entete__titres"><h2 class="entete__titre">${esc(n)}</h2><span class="entete__sous">${esc(groupes.map(g => g.name).join(', ') || 'Sans cours')}</span></div></div>`}
      ${carteAchat(k)}
      <div class="dj-pied">
        <button class="bouton bouton--surface" type="button" data-a="eleveEcrire" data-id="${esc(k)}">${P('message')}<span class="bouton__nom">Écrire</span></button>
        <button class="bouton bouton--principal" type="button" data-a="notePaiement" data-id="${esc(k)}">${P('argent')}<span class="bouton__nom">Noter un paiement</span></button>
      </div>
      <div class="dossier">
        <div class="dossier__onglets" role="tablist">${ONGLETS.map(([v, nom]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${o[0] === v}" data-a="eleveOnglet" data-id="${v}">${nom}</button>`).join('')}</div>
        <div class="dossier__panneau" role="tabpanel">${o[2](k)}</div>
      </div>
    </div>`;
  }

  DJ.ECRANS.eleves = {
    choisir: k => (S.choisi = k),
    titre: () => ['Élèves', DJ.pluriel(D.reunir(M.mesEleves).length, 'élève')],
    corps: () => {
      if (!DJ.large() || !matchMedia('(min-width: 1100px)').matches) return liste('');
      const l = M.mesEleves(),
        k = S.choisi && l.some(e => e.k === S.choisi) ? S.choisi : (l[0] || {}).k;
      return `<div class="dj-deux">${liste(k)}${k ? fiche(k) : ''}</div>`;
    }
  };
  const connu = k => !!(D.get('eleve', k) || D.get('member', k));
  DJ.ECRANS.eleve = {
    parent: 'eleves',
    menu: 'eleves',
    titre: k => [
      connu(k) ? M.nom(k) : 'Élève',
      M.groupesDe(k)
        .map(g => g.name)
        .join(', ')
    ],
    corps: k =>
      connu(k)
        ? fiche(k, true)
        : DJ.etat('joueur', 'Élève introuvable', 'Sa fiche a peut-être été supprimée ou réunie avec une autre.')
  };

  /* ---------- gestes ---------- */
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'elevesQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const champ = document.querySelector('[data-saisie="elevesQ"]');
    if (champ) {
      champ.focus();
      champ.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="suivi"]');
    if (!f) return;
    ev.preventDefault();
    const txt = f.txt.value.trim();
    if (!txt) return;
    const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    D.modifier('suivi', id, s => Object.assign(s, { to: f.dataset.id, by: D.moi, k: 'msg', txt, at: Date.now() }));
    window.Socle.message({ etat: 'reussi', titre: 'Message envoyé' });
  });
  DJ.A.elevesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
  DJ.A.toutesSeances = d => {
    S.tout = d.id;
    DJ.redessiner();
  };
  DJ.A.eleveOnglet = d => {
    S.onglet = d.id;
    DJ.redessiner();
  };
  /* le nom d'un adhérent vient de son compte /Buvette : il ne se change pas ici */
  DJ.A.modifierEleve = d => {
    const f = D.get('eleve', d.id) || {},
      p = (f.parents || [])[0] || {};
    DJ.panneau(
      M.nom(d.id),
      `<form class="dj-feuille" data-form="ficheEleve" data-id="${esc(d.id)}">
        ${M.estMembre(d.id) ? '' : DJ.champ('n', 'Prénom et nom', M.nom(d.id), { requis: true, max: 60 })}
        <div class="dj-champs-2">${DJ.choix(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          f.sport || 'Padel'
        )}${DJ.choix(
          'hand',
          'Main',
          [
            ['', 'Non précisée'],
            ['D', 'Droite'],
            ['G', 'Gauche']
          ],
          f.hand || ''
        )}</div>
        ${DJ.champ('mail', 'E-mail', f.mail || '', { type: 'email', max: 120 })}
        ${DJ.champ('tel', 'Téléphone', f.tel || '', { type: 'tel', max: 20 })}
        <div class="dj-champs-2">${DJ.champ('pn', 'Parent', p.n || '', { max: 60 })}${DJ.champ('pt', 'Téléphone du parent', p.tel || '', { type: 'tel', max: 20 })}</div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ficheEleve"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      k = f.dataset.id;
    if ('n' in v && !v.n) return window.Socle.message({ etat: 'erreur', titre: 'Écris le nom de l’élève' });
    D.modifier('eleve', k, e => {
      e.n = v.n || M.nom(k);
      ['sport', 'hand', 'mail', 'tel'].forEach(c => {
        if (v[c]) e[c] = v[c];
        else delete e[c];
      });
      const autres = (e.parents || []).slice(1);
      e.parents = v.pn || v.pt ? [Object.assign({}, (e.parents || [])[0], { n: v.pn, tel: v.pt }), ...autres] : autres;
    });
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: 'Fiche enregistrée' });
  });
  DJ.A.enregistrerFiche = (d, btn) => {
    const champs = {};
    document.querySelectorAll('[data-fiche]').forEach(c => (champs[c.dataset.fiche] = c.value.trim()));
    window.Socle.occupe(btn, async () =>
      D.modifier('eleve', d.id, f => {
        Object.keys(champs).forEach(c => {
          if (champs[c]) f[c] = champs[c];
          else delete f[c];
        });
        if (!f.n) f.n = M.nom(d.id);
      })
    );
  };
})();
