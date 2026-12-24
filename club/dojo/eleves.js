/* Nouvelle /Dojo — dojo/eleves.js : les Élèves et la fiche d'un élève (maquettes Figma 19:943 et 124:2).
   Sur ordinateur, la liste à gauche et la fiche à droite ; au téléphone, la fiche s'ouvre en sous-page.
   La fiche a trois affichages (fiches.js) ; son dossier complet, section par section, s'ouvre depuis elle.
   Les packs et ce qu'il reste à payer viennent de REGLES.resumeAchats : le même calcul que le serveur et /Buvette. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.eleves = { q: '', filtre: 'tous' });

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
  /* « Padel loisirs, Adultes compétition » ; les séances posées une à une ne se nomment pas une par une */
  M.sesCours = (k, sans = '') => {
    const l = M.groupesDe(k),
      fixes = l.filter(g => !g.once).map(g => g.name);
    return fixes.join(', ') || (l.length ? 'Cours particuliers' : sans);
  };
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
    const du = r.reduce((n, a) => n + Math.max(0, a.aPayer || 0), 0);
    if (du) return { txt: 'À encaisser', filtre: 'encaisser', du, faire: `${DJ.euros(du)} à encaisser` };
    const abo = r.find(a => a.t === 'abo');
    if (abo) return { txt: 'Abonné', filtre: 'abonnes' };
    const pack = r.find(a => a.t === 'pack');
    if (pack) {
      const reste = Math.max(0, pack.n - pack.used);
      return {
        txt: reste ? `${DJ.pluriel(reste, 'séance restante', 'séances restantes')}` : 'Pack terminé',
        filtre: 'tous',
        faire: reste ? '' : 'Pack terminé'
      };
    }
    return { txt: 'À jour', filtre: 'tous' };
  };

  /* ---------- la liste ---------- */
  function liste(choisi) {
    const q = DJ.plat(S.q.trim());
    const tous = M.elevesAffiches();
    const l = tous.filter(e => (!q || DJ.plat(e.n).includes(q)) && (S.filtre === 'tous' || e.sit.filtre === S.filtre));
    const combien = v => (v === 'tous' ? tous.length : tous.filter(e => e.sit.filtre === v).length);
    // tous mes clubs réunis : le club ne s'écrit que s'il n'est pas celui de presque tout le monde
    const parClub = {};
    tous.forEach(e => (parClub[e.dans] = (parClub[e.dans] || 0) + 1));
    const habituel = Object.keys(parClub).sort((a, b) => parClub[b] - parClub[a])[0];
    // la ligne ne dit que ce qui est utile : un autre club, et ce qu'il y a à faire
    const ailleurs = e => (D.tous && e.dans !== habituel ? D.nomDe(e.dans) : '');
    const detail = e => {
      const t = ailleurs(e);
      return (
        (t ? `<span class="ligne__detail">${esc(t)}</span>` : '') +
        (e.sit.faire ? `<span class="ligne__detail repertoire__alerte">${esc(e.sit.faire)}</span>` : '')
      );
    };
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
            `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="elevesFiltre" data-id="${v}">${n} <span class="filtre__nombre">${combien(v)}</span></button>`
        )
        .join('')}</div>
      ${DJ.carteDoublons()}
      ${
        l.length
          ? DJ.triPar('eleves') !== 'nom'
            ? DJ.presenter('eleves', l, {
                lien: e => '#/eleve/' + encodeURIComponent(D.ref(e, e.k)),
                choisi: e => e.k === choisi && e.dans === D.club,
                ailleurs
              })
            : window.Repertoire.html(
                l.map(e => ({
                  nom: e.n,
                  html: `<a class="ligne" href="#/eleve/${encodeURIComponent(D.ref(e, e.k))}"${e.k === choisi && e.dans === D.club ? ' aria-selected="true"' : ''}>${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span>${detail(e)}</span>${+e.fiche.lvl ? `<span class="repertoire__fin" title="Niveau ${esc(String(e.fiche.lvl))}"><span class="lecteur">Niveau </span>${esc(String(e.fiche.lvl))}</span>` : ''}</a>`
                }))
              )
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
            : '',
        regle = DJ.etiqReglement(x, k);
      const an = x.d.slice(0, 4) === auj.slice(0, 4) ? '' : ' ' + x.d.slice(0, 4),
        [debut, fin] = x.seule
          ? ['<div class="ligne">', '</div>']
          : [`<a class="ligne" href="#/seance/${encodeURIComponent(x.id)}">`, P('droite', 'ligne__chevron') + '</a>'];
      return `${debut}<span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(x.d) + an)}</span><span class="ligne__detail">${esc([x.s && x.s.theme, x.g.name].filter(Boolean).join(' · '))}</span>${etiq || regle ? `<span class="dj-etiquettes">${regle}${etiq}</span>` : ''}</span>${fin}`;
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
    const fil = l.length
      ? `<div class="dj-echanges">${l
          .map(s => {
            const moi = s.by === D.moi;
            return `<div class="dj-bulle${moi ? ' dj-bulle--moi' : ''}"><span class="t-petit-fort">${esc(moi ? nom[s.k] || 'Message' : M.nom(s.by))}</span><p>${esc(s.txt || '')}</p>${DJ.lienSur(s.url)}<span class="t-petit t-second">${esc(s.at ? DJ.jourCourt(DJ.iso(new Date(s.at))) : '')}</span></div>`;
          })
          .join('')}</div>`
      : DJ.etat('message', 'Pas encore d’échange', 'Écris à cet élève : il retrouve tes messages dans /Buvette.');
    return DJ.discussion('e:' + k, fil);
  }
  function ongletFiche(k) {
    const f = D.get('eleve', k) || {};
    const info = (picto, nom, val) =>
      val
        ? `<div class="ligne-reglage">${P(picto)}<span class="ligne-reglage__nom">${esc(nom)}</span><span class="ligne-reglage__valeur">${esc(val)}</span></div>`
        : '';
    return `<div class="reglages__groupe">
      ${info('groupe', 'Cours', M.sesCours(k, 'Aucun'))}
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
    ['paiements', 'Paiements', k => DJ.ongletPaiements(k)],
    ['progression', 'Progression', k => DJ.ongletProgression(k)],
    ['echanges', 'Échanges', ongletEchanges],
    ['saison', 'Saison', k => DJ.ongletSaison(k)],
    ['fiche', 'Fiche', ongletFiche]
  ];
  const tete = (k, outils) => {
    const n = M.nom(k);
    return `<div class="dj-fiche__tete">${DJ.avatar(n, 72)}<div class="entete__titres"><h2 class="entete__titre">${esc(n)}</h2><span class="entete__sous">${esc(M.sesCours(k, 'Sans cours'))}</span></div>${outils}</div>`;
  };
  const fiche = (k, enPage) =>
    `<div class="pile dj-fiche" data-cle="fiche">${enPage ? '' : tete(k, DJ.boutonAffichage('eleve', true))}${DJ.fiches.eleve(k)}</div>`;

  /* ---------- le dossier : « clé/section » ---------- */
  const lireDossier = id => {
    const i = String(id || '').lastIndexOf('/'),
      o = i > 0 && ONGLETS.find(x => x[0] === id.slice(i + 1));
    return o ? { k: id.slice(0, i), o } : { k: id, o: null };
  };
  function dossier(id, enPage) {
    const { k, o } = lireDossier(id);
    return `<div class="pile dj-fiche" data-cle="dossier ${o[0]}">
      ${enPage ? '' : tete(k, `<a class="bouton bouton--surface bouton--petit" href="#/eleve/${encodeURIComponent(k)}">${P('gauche')}<span class="bouton__nom">La fiche</span></a>`)}
      ${o[0] === 'seances' || o[0] === 'paiements' ? DJ.carteAchat(k) : ''}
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
        choisi = lireDossier(S.choisi),
        ici = choisi.k && l.some(e => e.k === choisi.k),
        k = ici ? choisi.k : (l[0] || {}).k;
      return `<div class="colonnes dj-deux">${liste(k)}${k ? (ici && choisi.o ? dossier(S.choisi) : fiche(k)) : ''}</div>`;
    }
  };
  const connu = k => !!(D.get('eleve', k) || D.get('member', k));
  DJ.ECRANS.eleve = {
    parent: 'eleves',
    menu: 'eleves',
    titre: k => [connu(k) ? M.nom(k) : 'Élève', M.sesCours(k)],
    outils: () => DJ.boutonAffichage('eleve', true),
    corps: k =>
      connu(k)
        ? fiche(k, true)
        : DJ.etat('joueur', 'Élève introuvable', 'Sa fiche a peut-être été supprimée ou réunie avec une autre.')
  };

  DJ.ECRANS.dossier = {
    parent: 'eleves',
    menu: 'eleves',
    retour: id => ['eleve', lireDossier(id).k],
    titre: id => {
      const { k, o } = lireDossier(id);
      return [connu(k) ? M.nom(k) : 'Élève', o ? o[1] : ''];
    },
    corps: id => {
      const { k, o } = lireDossier(id);
      return !connu(k)
        ? DJ.etat('joueur', 'Élève introuvable', 'Sa fiche a peut-être été supprimée ou réunie avec une autre.')
        : o
          ? dossier(id, true)
          : fiche(k, true);
    }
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
  DJ.A.elevesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
  DJ.A.toutesSeances = d => {
    S.tout = d.id;
    DJ.redessiner();
  };
  /* depuis la fiche (d.k), une section s'ouvre ; dans le dossier, on change d'onglet sans allonger l'historique */
  DJ.A.eleveOnglet = d => {
    if (d.k) return DJ.aller('dossier', d.k + '/' + d.id);
    const ici = DJ.S.vue === 'dossier',
      id = lireDossier(ici ? DJ.S.id : S.choisi).k + '/' + d.id;
    if (ici) DJ.S.id = id;
    else S.choisi = id;
    DJ.changerAdresse('dossier', id);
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
