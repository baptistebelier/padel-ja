/* Nouvelle /Dojo — dojo/reglements.js : par quoi chaque séance est réglée, et la vie d'un achat
   (maquettes Figma, page « Packs et séances payées »).
   - la couverture vient de REGLES.couverture : le même calcul que le serveur, /Buvette et la page de réservation ;
   - un cours ponctuel garde son lien dans le cours (g.achat, ou g.achatPar par élève), une séance d'un cours de chaque
     semaine dans la séance (s.ac par élève) ; « - » : ne compte dans aucun achat ;
   - un achat terminé à la main garde sa date (a.clos) ; l'effacer le rouvre. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const dire = (titre, detail, action) => window.Socle.message({ etat: 'reussi', titre, detail, action });
  const refus = (titre, detail) => window.Socle.message({ etat: 'erreur', titre, detail });
  const le = d => DJ.jourCourt(d).toLowerCase();
  const etiquette = (genre, picto, txt) => `<span class="etiquette etiquette--${genre}">${P(picto)}${esc(txt)}</span>`;

  /* ---------- le calcul ---------- */
  /* les séances à venir (pas encore pointées) de chaque élève, sur quatre mois */
  const aVenir = k =>
    D.uneFois('a venir par eleve', () => {
      const m = new Map(),
        auj = DJ.auj();
      M.seances(auj, DJ.plus(auj, 120), 'tous').forEach(x => {
        if (x.annulee) return;
        const p = M.presences(x);
        M.eleves(x.g).forEach(e => p[e] || (m.has(e) ? m.get(e).push(x) : m.set(e, [x])));
      });
      return m;
    }).get(k) || [];
  /* ce que les achats d'un élève couvrent : séances faites, puis séances déjà posées */
  M.reglements = k =>
    D.uneFois('reglements ' + k, () => {
      const f = D.get('eleve', k) || {},
        faites = R.venuesDe(k, D.liste('seance'), M.groupes(), DJ.auj()),
        posees = aVenir(k).map(x => Object.assign(R.venueDe(x.g, x.d, x.s, k), { posee: x })),
        cov = R.couverture(f.achats || [], faites.concat(posees), D.offres),
        parAchat = new Map(),
        parSeance = new Map();
      [...cov.couvre.entries()]
        .sort((a, b) => a[0].d.localeCompare(b[0].d))
        .forEach(([v, a]) => {
          const l = parAchat.get(a.id) || { faites: [], posees: [] };
          parAchat.set(a.id, l);
          (v.posee ? l.posees : l.faites).push(v);
          parSeance.set(v.ses, { a, rang: l.faites.length + l.posees.length });
        });
      return { parAchat, parSeance };
    });
  const lesDe = (k, a) => M.reglements(k).parAchat.get(a.id) || { faites: [], posees: [] };
  const paye = (a, rang) => {
    const ech = a.pay && Array.isArray(a.pay.ech) && !a.pay.off ? a.pay.ech : [];
    return ech.filter(e => R.echue(e, rang, DJ.auj())).every(e => e.ok);
  };
  const nomAchat = a => a.nom || (a.t === 'pack' ? 'Pack' : a.t === 'abo' ? 'Abonnement' : 'Séance à l’unité');
  const prixSeance = x => {
    const n = M.eleves(x.g).length;
    return R.prixEleve(R.formuleDe(D.offres, n, R.durMin(x.dur), x.g.sport, x.g.name), n);
  };
  /* le règlement d'une séance pour un élève : { t, ok, txt, court, a } ; null quand il n'y a rien à régler
     (absent, séance annulée, ou cours que l'enseignant ne facture pas) */
  M.reglement = (x, k) => {
    if (x.annulee || x.seule) return null;
    const p = M.presences(x)[k];
    if (p ? p !== 'P' : x.d < DJ.auj()) return null;
    const f = D.get('eleve', k) || {},
      c = M.reglements(k).parSeance.get(M.idSeance(x.g, x.d));
    if (c) {
      const a = c.a,
        ok = paye(a, c.rang);
      if (a.t === 'seance') {
        const prix = DJ.euros(R.prixAchat(a, D.offres));
        return { t: 'seance', a, ok, txt: ok ? `Réglée · ${prix}` : `À régler · ${prix}` };
      }
      const nom = nomAchat(a);
      return {
        t: a.t,
        a,
        ok,
        txt: (a.t === 'pack' && +a.n ? `${nom} · ${c.rang} sur ${a.n}` : nom) + (ok ? '' : ' · à encaisser'),
        court: ok ? `Réglée · ${nom}` : `À encaisser · ${nom}`
      };
    }
    if ((f.payIgn || []).includes(x.d)) return { t: 'offerte', ok: true, txt: 'Offerte' };
    const prix = prixSeance(x);
    if (prix > 0) return { t: 'du', ok: false, txt: `À régler · ${DJ.euros(prix)}` };
    return R.achatDe(x.g, k, x.s) === '-' ? { t: 'du', ok: false, txt: 'À régler' } : null;
  };
  const etiqReglement = (r, court) =>
    r
      ? etiquette(
          r.t === 'offerte' ? 'neutre' : r.ok ? 'reussi' : 'attention',
          r.t === 'offerte' ? 'horloge' : r.ok ? 'cocher' : 'attention',
          (court && r.court) || r.txt
        )
      : '';
  DJ.etiqReglement = (x, k) => etiqReglement(M.reglement(x, k));
  const compte = x => {
    const l = M.eleves(x.g)
      .map(k => M.reglement(x, k))
      .filter(Boolean);
    return { l, ok: l.filter(r => r.ok).length };
  };
  /* une séance entière : « Réglée · Pack 10 », « 2 sur 4 réglés », « Tous réglés » */
  DJ.etiqSeance = x => {
    const lire = () => {
      const c = compte(x);
      if (!c.l.length) return '';
      if (c.l.length === 1) {
        const r = c.l[0],
          dit = r.a && r.court && String(x.g.name || '').includes(nomAchat(r.a)); // le titre nomme déjà l'achat
        return etiqReglement(dit ? { ...r, court: r.ok ? 'Réglée' : 'À encaisser' } : r, true);
      }
      return c.ok === c.l.length
        ? etiquette('reussi', 'cocher', 'Tous réglés')
        : etiquette('attention', 'attention', `${c.ok} sur ${c.l.length} réglés`);
    };
    return x.club ? D.dans(x.club.id, lire) : lire();
  };

  /* ---------- changer le règlement d'une séance ---------- */
  const lier = (x, k, val) => {
    if (x.g.once) {
      const seul = M.eleves(x.g).length === 1;
      D.modifier(M.coll(x.g), x.g.id, g => {
        if (g.achatPar) {
          delete g.achatPar[k];
          if (!Object.keys(g.achatPar).length) delete g.achatPar;
        }
        if (seul) {
          delete g.achat;
          delete g.couvert;
          if (val) g.achat = val;
          const a = val && ((D.get('eleve', k) || {}).achats || []).find(h => h.id === val);
          if (a) g.couvert = a.t;
        } else if (val) g.achatPar = Object.assign({}, g.achatPar, { [k]: val });
      });
      if (!x.s || !x.s.ac) return;
    }
    D.modifier('seance', x.s ? x.s.id : x.id, s => {
      s.g = x.g.id;
      s.d = x.d;
      s.ac = Object.assign({}, s.ac);
      if (val && !x.g.once) s.ac[k] = val;
      else delete s.ac[k];
      if (!Object.keys(s.ac).length) delete s.ac;
    });
  };
  /* choix : l'identifiant d'un achat, « offerte » ou « unite » (o : { prix, paye }) */
  M.regler = (x, k, choix, o = {}) => {
    const ses = M.idSeance(x.g, x.d),
      hors = choix === 'offerte' || choix === 'unite';
    lier(x, k, hors ? '-' : choix);
    D.modifier('eleve', k, e => {
      if (!e.n) e.n = M.nom(k);
      if (e.achats) e.achats = e.achats.filter(a => a.ses !== ses);
      if (e.payIgn) e.payIgn = e.payIgn.filter(d => d !== x.d);
      if (choix === 'offerte') e.payIgn = (e.payIgn || []).concat(x.d);
      if (choix === 'unite') {
        const n = M.eleves(x.g).length,
          f = R.formuleDe(D.offres, n, R.durMin(x.dur), x.g.sport, x.g.name);
        e.achats = (e.achats || []).concat({
          id: DJ.nouvelId('h'),
          t: 'seance',
          ref: f ? f.id : '',
          d: x.d,
          nom: `Séance du ${le(x.d)}`,
          prix: o.prix,
          ses,
          pay: { ech: [{ s: 0, m: o.prix, ok: o.paye ? DJ.auj() : '' }] }
        });
      }
      if (e.payIgn && !e.payIgn.length) delete e.payIgn;
    });
  };
  /* l'achat à l'unité déjà payé d'une séance : le changer efface ce paiement, on le demande donc d'abord */
  const payeAPart = (x, k) =>
    ((D.get('eleve', k) || {}).achats || []).find(
      a => a.ses === M.idSeance(x.g, x.d) && a.pay && (a.pay.ech || []).some(e => e.ok)
    );

  /* ---------- la carte de l'achat en cours ---------- */
  const total = a => (a.t === 'pack' ? +a.n || 0 : (a.mois && a.mois.du) || 0);
  /* faites, posées et à poser : sur tout le pack, ou sur le mois en cours d'un abonnement */
  const point = (k, a) => {
    const l = lesDe(k, a),
      mois = DJ.auj().slice(0, 7),
      n = total(a),
      faites = a.t === 'pack' ? a.used : (a.mois && a.mois.fait) || 0,
      posees = (a.t === 'pack' ? l.posees : l.posees.filter(v => v.d.slice(0, 7) === mois)).slice(
        0,
        n ? Math.max(0, n - faites) : undefined
      );
    return { n, faites, posees, reste: Math.max(0, n - faites - posees.length) };
  };
  const achatPrincipal = k => M.achats(k).achats.find(a => a.t === 'pack' || a.t === 'abo');
  /* la formule en cours, résumée pour la fiche : faites, posées, à poser, et où en est le paiement */
  DJ.formuleDe = k => {
    const a = achatPrincipal(k);
    if (!a) return null;
    return Object.assign(point(k, a), {
      a,
      nom: nomAchat(a),
      abo: a.t === 'abo',
      paiement:
        a.aPayer > 0
          ? `${DJ.euros(a.aPayer)} à encaisser`
          : a.reste > 0
            ? `${DJ.euros(a.reste)} à venir`
            : 'tout est payé'
    });
  };
  const etatPaiement = a =>
    a.aPayer > 0
      ? etiquette('attention', 'attention', `${DJ.euros(a.aPayer)} à encaisser`)
      : a.reste > 0
        ? etiquette('neutre', 'horloge', `${DJ.euros(a.reste)} à venir`)
        : etiquette('reussi', 'cocher', 'Payé');
  const lienAchat = (k, a) => ` data-id="${esc(k)}" data-achat="${esc(a.id)}"`;
  /* des rangées égales : 6 → une de 6, 8 → deux de 4, 10 → deux de 5 */
  const colonnes = n => (n <= 6 ? n : n <= 12 && n % 2 === 0 ? n / 2 : 5);
  DJ.carteAchat = k => {
    const a = achatPrincipal(k);
    if (!a) return '';
    const brut = ((D.get('eleve', k) || {}).achats || []).find(x => x.id === a.id) || {},
      c = point(k, a),
      mois = DJ.MOIS[DJ.date(DJ.auj()).getMonth()],
      prix = R.prixAchat(brut, D.offres);
    const cases =
      c.n && c.n <= 20
        ? `<div class="dj-cases" style="--col:${colonnes(c.n)}" role="group" aria-label="${esc(`${DJ.pluriel(c.faites, 'séance faite', 'séances faites')} sur ${c.n}`)}">${Array.from(
            { length: c.n },
            (_, i) => {
              if (i < c.faites) return `<span data-faite>${P('cocher')}</span>`;
              const v = c.posees[i - c.faites];
              return v
                ? `<a data-posee href="#/seance/${encodeURIComponent(v.ses)}" aria-label="${esc(`Séance posée le ${DJ.jourLong(v.d).toLowerCase()}`)}">${DJ.date(v.d).getDate()}</a>`
                : `<button data-libre type="button" data-a="poserSeances"${lienAchat(k, a)} aria-label="Poser une séance">${P('plus')}</button>`;
            }
          ).join('')}</div>`
        : '';
    const faites = DJ.pluriel(c.faites, 'faite'),
      bilan =
        a.t === 'pack'
          ? [faites, c.posees.length && DJ.pluriel(c.posees.length, 'posée'), c.reste && `${c.reste} à poser`]
              .filter(Boolean)
              .join(', ')
          : `${DJ.maj(mois)} · ${faites}${c.n ? ` sur ${c.n}` : ''}${c.posees.length ? `, ${DJ.pluriel(c.posees.length, 'posée')}` : ''}`;
    const sous =
      a.t === 'abo' && a.fin
        ? `Jusqu’au ${DJ.jourLong(a.fin).split(' ').slice(1).join(' ')}`
        : `Acheté le ${DJ.jourLong(a.d).split(' ').slice(1).join(' ')}${prix ? ` · ${DJ.euros(prix).replace(' €', '\u00a0€')}` : ''}`;
    const poser =
      c.reste > 0
        ? a.t === 'pack'
          ? c.reste > 1
            ? `Poser les ${c.reste} séances`
            : 'Poser la dernière séance'
          : `Poser les séances ${/^[ao]/.test(mois) ? 'd’' : 'de '}${mois}`
        : '';
    return `<section class="carte dj-achat" aria-label="${esc(nomAchat(a))}">
      <div class="dj-achat__tete"><div class="dj-achat__nom"><h3 class="t-carte">${esc(nomAchat(a))}</h3><span class="t-petit t-second">${esc(sous)}</span></div>${etatPaiement(a)}<button class="bouton-picto" type="button" data-a="achatMenu"${lienAchat(k, a)} aria-label="Actions sur cet achat">${P('plusdoptions')}</button></div>
      ${DJ.elevesPack(k, a.id)}
      ${cases}
      ${DJ.lignePaiement(k, brut)}
      <div class="dj-achat__pied"><span class="t-petit t-second">${esc(bilan)}</span>${poser ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="poserSeances"${lienAchat(k, a)}>${P('agenda')}<span class="bouton__nom">${esc(poser)}</span></button>` : ''}</div>
    </section>`;
  };

  /* ---------- l'onglet Paiements ---------- */
  DJ.ongletPaiements = k => {
    const r = M.achats(k),
      ouverts = new Set(r.achats.map(a => a.id)),
      finis = ((D.get('eleve', k) || {}).achats || [])
        .filter(a => !ouverts.has(a.id))
        .sort((a, b) => String(b.clos || b.d).localeCompare(String(a.clos || a.d)));
    const nouveau = `<div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton bouton--surface" type="button" data-a="nouvelAchat" data-id="${esc(k)}">${P('plus')}<span class="bouton__nom">Nouvel achat</span></button></div>`;
    if (!r.achats.length && !finis.length)
      return DJ.etat('argent', 'Aucun achat', 'Les packs, abonnements et séances payées apparaîtront ici.') + nouveau;
    const ligne = a =>
      `<button class="ligne" type="button" data-a="achatMenu"${lienAchat(k, a)}><span class="ligne__textes"><span class="ligne__titre">${esc(nomAchat(a))}</span><span class="ligne__detail">${esc(`Depuis le ${le(a.d)}${a.t === 'pack' && a.n ? ` · ${a.used} sur ${a.n}` : a.etat === 'utilise' && a.t !== 'seance' ? ' · séances faites' : ''}${a.clos ? ' · terminé' : ''}`)}</span><span>${etatPaiement(a)}</span></span>${P('plusdoptions')}</button>`;
    const fini = a =>
      `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(nomAchat(a))}</span><span class="ligne__detail">${esc(a.clos ? `Terminé le ${le(a.clos)}` : `Acheté le ${le(a.d)}`)}</span></span>${a.clos ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="rouvrirAchat"${lienAchat(k, a)}>${P('recharger')}<span class="bouton__nom">Rouvrir</span></button>` : `<span class="t-petit t-second">${esc(DJ.euros(R.prixAchat(a, D.offres)))}</span>`}</div>`;
    return (
      (r.achats.length
        ? `<h3 class="dj-sous-titre">En cours</h3><div class="liste">${r.achats.map(ligne).join('')}</div>`
        : '') +
      (finis.length
        ? `<h3 class="dj-sous-titre">Achats terminés</h3><div class="liste">${finis.map(fini).join('')}</div>`
        : '') +
      nouveau
    );
  };

  /* ---------- les actions d'un achat ---------- */
  const trouverAchat = d => M.achats(d.id).achats.find(a => a.id === d.achat);
  /* les séances de l'élève qu'on peut rattacher : venues ou posées, que rien ne règle déjà */
  const aRattacher = k => {
    const auj = DJ.auj();
    return M.historique(k)
      .filter(x => !x.seule && M.presences(x)[k] === 'P')
      .concat(aVenir(k).filter(x => x.d <= DJ.plus(auj, 31)))
      .filter((x, i, l) => l.findIndex(y => y.id === x.id) === i)
      .filter(x => {
        const r = M.reglement(x, k);
        return !r || r.t === 'offerte' || r.t === 'du' || (r.t === 'seance' && !r.ok);
      })
      .sort((a, b) => (a.d < auj) - (b.d < auj) || (a.d < auj ? b.d.localeCompare(a.d) : a.d.localeCompare(b.d)));
  };
  DJ.A.achatMenu = d => {
    const a = trouverAchat(d);
    if (!a) return;
    const k = d.id,
      suivi = a.t !== 'seance',
      c = point(k, a),
      libres = suivi && !a.clos ? aRattacher(k).length : 0,
      vues = lesDe(k, a).faites.length + lesDe(k, a).posees.length;
    const action = (nom, picto, titre, detail, off) =>
      `<button class="action-panneau" type="button" data-fermer data-a="${nom}"${lienAchat(k, a)}${off ? ' disabled' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span><span class="ligne__detail">${esc(detail)}</span></span>${P('droite', 'ligne__chevron')}</button>`;
    DJ.panneau(
      nomAchat(a),
      `<div class="panneau__actions">
        ${suivi && !a.clos ? action('poserSeances', 'agenda', 'Poser les prochaines séances', c.n ? `${c.reste} à poser` : 'Choisis les jours et l’heure', a.t === 'pack' && !c.reste) : ''}
        ${suivi && !a.clos ? action('rattacher', 'lien', 'Rattacher des séances', libres ? DJ.pluriel(libres, 'séance possible', 'séances possibles') : 'Toutes ses séances ont un règlement', !libres) : ''}
        ${M.elevesPack(k, a.id) ? action('elevesPack', 'groupe', 'Élèves du pack', [k].concat(M.elevesPack(k, a.id).autres).map(M.nom).join(', ')) : ''}
        ${suivi && vues ? action('seancesAchat', 'horloge', vues > 1 ? `Voir les ${vues} séances` : 'Voir la séance', 'Faites et déjà posées') : ''}
        ${action('paiementAchat', 'argent', 'Paiement', a.reste > 0 ? `${DJ.euros(a.reste)} à encaisser` : 'Tout est payé')}
        ${action('modifierAchat', 'crayon', 'Modifier l’achat', a.t === 'pack' ? 'Nom, prix, nombre de séances' : 'Nom et prix')}
        ${a.clos ? action('rouvrirAchat', 'recharger', 'Rouvrir', 'Il reprend ses séances') : suivi ? action('terminerAchat', 'cocher', a.t === 'pack' ? 'Terminer le pack' : 'Terminer l’abonnement', 'Même s’il reste des séances') : ''}
      </div>`
    );
  };
  DJ.A.seancesAchat = d => {
    const a = trouverAchat(d);
    if (!a) return;
    const l = lesDe(d.id, a),
      ligne = v => {
        const x = M.trouver(v.ses),
          h = (x && x.h) || '';
        return `<a class="ligne" data-fermer href="#/seance/${encodeURIComponent(v.ses)}"><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(v.d))}</span><span class="ligne__detail">${esc([h, x && x.g.name].filter(Boolean).join(' · '))}</span></span>${v.posee ? etiquette('neutre', 'horloge', 'Posée') : etiquette('reussi', 'cocher', 'Faite')}</a>`;
      };
    DJ.panneau(
      nomAchat(a),
      `<div class="liste">${l.posees
        .concat([...l.faites].reverse())
        .map(ligne)
        .join('')}</div>`
    );
  };

  /* ---------- terminer, rouvrir ---------- */
  DJ.A.terminerAchat = d => {
    const a = trouverAchat(d);
    if (!a) return;
    const c = point(d.id, a),
      posees = lesDe(d.id, a).posees.filter(v => v.d > DJ.auj()),
      // on n'annule d'ici que ses séances à lui seul : un cours de groupe continue sans son pack
      seul = posees.filter(v => v.posee.g.once && M.eleves(v.posee.g).length === 1),
      pack = a.t === 'pack';
    const info = (nom, val) =>
      `<div class="ligne-reglage"><span class="ligne-reglage__nom">${esc(nom)}</span><span class="ligne-reglage__valeur">${esc(val)}</span></div>`;
    DJ.panneau(
      pack ? 'Terminer ce pack ?' : 'Terminer cet abonnement ?',
      `<form class="dj-feuille" data-form="terminerAchat"${lienAchat(d.id, a)}>
        <div class="reglages__groupe">
          ${pack ? info('Séances faites', `${a.used} sur ${a.n}`) + info('Séances perdues', String(Math.max(0, a.n - a.used))) : info('Séances faites ce mois-ci', String(c.faites))}
          ${info('Reste à encaisser', DJ.euros(a.aPayer))}
        </div>
        ${
          seul.length
            ? `<p class="dj-sous-titre">${esc(seul.length > 1 ? `Les ${seul.length} séances déjà posées` : `La séance déjà posée du ${DJ.jourLong(seul[0].d).split(' ').slice(1).join(' ')}`)}</p>
               <div class="liste dj-choix-liste" data-coche-nom="posees">
                 <button class="ligne" type="button" aria-pressed="true" data-v="garder"><span class="ligne__textes"><span class="ligne__titre">${seul.length > 1 ? 'Les garder' : 'La garder'}</span><span class="ligne__detail">${seul.length > 1 ? 'Elles passeront' : 'Elle passera'} « À régler »</span></span>${P('cocher', 'dj-coche')}</button>
                 <button class="ligne" type="button" aria-pressed="false" data-v="annuler"><span class="ligne__textes"><span class="ligne__titre">${seul.length > 1 ? 'Les annuler' : 'L’annuler'}</span><span class="ligne__detail">L’élève sera prévenu dans /Buvette</span></span>${P('cocher', 'dj-coche')}</button>
               </div>`
            : ''
        }
        <p class="t-petit t-second">Tu pourras le rouvrir dans l’onglet Paiements.</p>
        <div class="dj-pied"><button class="bouton bouton--surface" type="button" data-fermer><span class="bouton__nom">Garder</span></button><button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">Terminer</span></button></div>
      </form>`
    );
  };
  const clore = (k, id, jour) =>
    D.modifier('eleve', k, e => {
      const a = (e.achats || []).find(x => x.id === id);
      if (!a) return;
      if (jour) a.clos = jour;
      else delete a.clos;
    });
  DJ.A.rouvrirAchat = d => {
    clore(d.id, d.achat, '');
    dire('Achat rouvert', M.nom(d.id));
  };

  /* ---------- modifier un achat ---------- */
  DJ.A.modifierAchat = d => {
    const a = ((D.get('eleve', d.id) || {}).achats || []).find(x => x.id === d.achat);
    if (!a) return;
    DJ.panneau(
      'Modifier l’achat',
      `<form class="dj-feuille" data-form="modifierAchat"${lienAchat(d.id, a)}>
        ${DJ.champ('nom', 'Nom', nomAchat(a), { requis: true, max: 60 })}
        <div class="dj-champs-2">${DJ.champ('prix', 'Prix (€)', String(R.prixAchat(a, D.offres)).replace('.', ','), { mode: 'decimal', requis: true })}${a.t === 'pack' ? DJ.champ('n', 'Séances', String(a.n || ''), { mode: 'numeric', requis: true }) : ''}</div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`
    );
  };
  /* un nouveau prix se répartit sur les échéances pas encore payées ; ce qui est payé ne bouge jamais */
  M.changerPrix = (a, prix) => {
    a.prix = prix;
    if (!a.pay || !Array.isArray(a.pay.ech)) return;
    const c = n => Math.round(n * 100),
      payees = a.pay.ech.filter(e => e.ok),
      dues = a.pay.ech.filter(e => !e.ok),
      reste = c(prix) - payees.reduce((s, e) => s + c(+e.m || 0), 0);
    if (reste <= 0) return void (a.pay.ech = payees.length ? payees : [{ s: 0, m: 0, ok: a.d }]);
    if (!dues.length) return void a.pay.ech.push({ s: 0, m: reste / 100, ok: '' });
    const part = Math.floor(reste / dues.length);
    dues.forEach((e, i) => (e.m = (i === dues.length - 1 ? reste - part * i : part) / 100));
  };

  /* ---------- rattacher des séances ---------- */
  const detailSeance = (x, k) => {
    const r = M.reglement(x, k);
    return [x.h, x.g.name, r ? r.txt : x.d < DJ.auj() ? 'Sans règlement' : 'Posée, sans règlement'].join(' · ');
  };
  DJ.A.rattacher = d => {
    const a = trouverAchat(d);
    if (!a) return;
    const c = point(d.id, a),
      l = aRattacher(d.id).slice(0, 40);
    DJ.panneau(
      'Rattacher des séances',
      `<form class="dj-feuille" data-form="rattacher"${lienAchat(d.id, a)} data-places="${a.t === 'pack' ? c.reste : 999}">
        <p class="t-corps t-second">${esc(nomAchat(a))}${a.t === 'pack' ? ` : ${esc(DJ.pluriel(c.reste, 'place libre', 'places libres'))} sur ${a.n}.` : ''}</p>
        <div class="liste dj-plusieurs" data-coche-nom="seances">${l
          .map(
            x =>
              `<button class="ligne" type="button" aria-pressed="false" data-v="${esc(x.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(x.d))}</span><span class="ligne__detail">${esc(detailSeance(x, d.id))}</span></span>${P('cocher', 'dj-coche')}</button>`
          )
          .join('')}</div>
        <p class="t-petit t-second" data-apres aria-live="polite">Touche les séances à compter dans cet achat.</p>
        <button class="bouton bouton--principal bouton--plein" type="submit" disabled>${P('lien')}<span class="bouton__nom">Rattacher</span></button>
      </form>`
    );
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.dj-plusieurs [data-v]');
    if (!b) return;
    const f = b.closest('form'),
      actif = b.getAttribute('aria-pressed') === 'true',
      n = f.querySelectorAll('.dj-plusieurs [aria-pressed="true"]').length + (actif ? -1 : 1);
    if (n > +f.dataset.places)
      return refus('Plus de place dans ce pack', 'Augmente son nombre de séances dans « Modifier l’achat ».');
    b.setAttribute('aria-pressed', String(!actif));
    const a = trouverAchat(f.dataset),
      c = a && point(f.dataset.id, a),
      ids = [...f.querySelectorAll('.dj-plusieurs [aria-pressed="true"]')].map(x => M.trouver(x.dataset.v)),
      futures = ids.filter(x => x && !M.presences(x)[f.dataset.id]).length;
    window.Socle.envoi(f).disabled = !n;
    window.Socle.envoi(f).querySelector('.bouton__nom').textContent = n
      ? `Rattacher ${DJ.pluriel(n, 'séance')}`
      : 'Rattacher';
    f.querySelector('[data-apres]').textContent =
      !n || !c || a.t !== 'pack'
        ? 'Touche les séances à compter dans cet achat.'
        : `Après : ${DJ.pluriel(c.faites + n - futures, 'faite')}, ${DJ.pluriel(c.posees.length + futures, 'posée')}, ${Math.max(0, c.reste - n)} à poser.`;
  });

  /* ---------- le règlement d'une séance ---------- */
  DJ.blocReglements = x => {
    const l = M.eleves(x.g);
    if (x.annulee || !l.length) return '';
    const c = compte(x);
    if (!c.l.length && x.d < DJ.auj() && !l.some(k => M.presences(x)[k] === 'P')) return '';
    return `<section class="carte dj-reglements"><h2 class="dj-section">Règlements${c.l.length ? `<span class="t-petit t-second">${c.ok} sur ${c.l.length} ${c.l.length > 1 ? 'réglés' : 'réglé'}</span>` : ''}</h2>
      <div class="liste">${l
        .map(k => {
          const p = M.presences(x)[k],
            absent = p ? p !== 'P' : x.d < DJ.auj();
          return `<button class="ligne" type="button" data-a="reglement" data-id="${esc(x.id)}" data-k="${esc(k)}"${absent ? ' disabled' : ''}><span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span><span>${absent ? etiquette('neutre', 'interdit', p ? 'Absent' : 'Appel à faire') : etiqReglement(M.reglement(x, k)) || etiquette('neutre', 'horloge', 'Pas de règlement')}</span></span>${absent ? '' : P('droite', 'ligne__chevron')}</button>`;
        })
        .join('')}</div>
      <p class="t-petit t-second">Touche un élève pour changer son règlement.</p></section>`;
  };
  DJ.A.reglement = d => {
    const x = M.trouver(d.id),
      k = d.k;
    if (!x) return;
    const r = M.reglement(x, k),
      actuel = !r ? '' : r.t === 'offerte' ? 'offerte' : r.t === 'seance' && r.a.ses ? 'unite' : r.a ? r.a.id : 'unite',
      prix = r && r.t === 'seance' ? R.prixAchat(r.a, D.offres) : prixSeance(x);
    const achats = M.achats(k)
      .achats.filter(a => a.t !== 'seance' && !a.clos)
      .map(a => {
        const c = point(k, a);
        return {
          a,
          reste: c.reste,
          detail:
            a.id === actuel
              ? 'Règlement actuel'
              : a.t === 'pack'
                ? c.reste
                  ? `${DJ.pluriel(c.reste, 'restante')}, il en restera ${c.reste - 1}`
                  : 'Complet'
                : c.n
                  ? `${c.faites + c.posees.length} sur ${c.n} ce mois-ci`
                  : 'Sans limite'
        };
      })
      .filter(o => o.a.t !== 'pack' || o.reste || o.a.id === actuel);
    const option = (v, titre, detail) =>
      `<button class="ligne" type="button" aria-pressed="${v === actuel}" data-v="${esc(v)}"><span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span><span class="ligne__detail">${esc(detail)}</span></span>${P('cocher', 'dj-coche')}</button>`;
    DJ.panneau(
      'Règlement',
      `<form class="dj-feuille" data-form="reglement" data-id="${esc(x.id)}" data-k="${esc(k)}">
        <h3 class="dj-sous-titre">Réglée avec</h3>
        <div class="liste dj-choix-liste" data-coche-nom="choix">
          ${achats.map(o => option(o.a.id, nomAchat(o.a), o.detail)).join('')}
          ${option('unite', 'Séance à l’unité', prix ? `${DJ.euros(prix)} à encaisser` : 'Son prix se note dessous')}
          ${option('offerte', 'Offerte', 'Ne compte dans aucun achat')}
        </div>
        <div class="dj-unite" data-unite${actuel === 'unite' ? '' : ' hidden'}>${DJ.champ('prix', 'Prix (€)', prix ? String(prix).replace('.', ',') : '', { mode: 'decimal' })}<div class="reglages__groupe">${DJ.inter('paye', 'Déjà payée', !!(r && r.t === 'seance' && r.ok), 'argent')}</div></div>
        <button class="bouton bouton--surface bouton--plein" type="button" data-fermer data-a="nouvelAchat" data-id="${esc(k)}">${P('plus')}<span class="bouton__nom">Nouvel achat</span></button>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`,
      '',
      { sous: `${M.nom(k)}, ${DJ.jourLong(x.d).toLowerCase()} à ${x.h}` }
    );
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-form="reglement"] [data-v]');
    if (b) b.closest('form').querySelector('[data-unite]').hidden = b.dataset.v !== 'unite';
  });

  /* ---------- poser les prochaines séances ---------- */
  const SP = (DJ.S.poser = { id: '' });
  /* un groupe se pose avec le même écran : « groupe~ » puis son identifiant. Sa formule (g.cycles) compte par dates. */
  const GROUPE = 'groupe~';
  const lireId = id => {
    if (String(id).startsWith(GROUPE)) {
      const g = M.groupe(String(id).slice(GROUPE.length));
      return g && !g.once ? { g, c: M.formuleAPoser(g), a: { t: 'groupe' } } : {};
    }
    const [k, a] = String(id).split(':');
    return { k, a: M.achats(k).achats.find(x => x.id === a && !x.clos) };
  };
  const DUREES = ['45 min', '1 h', '1 h 30', '2 h'];
  function preparerGroupe(id, g, c) {
    const auj = DJ.auj(),
      der = ((c || {}).dates || [])
        .filter(d => R.trainOn(g, d))
        .sort()
        .pop();
    Object.assign(SP, {
      id,
      jours: [der ? DJ.date(der).getDay() : g.day == null ? 1 : +g.day],
      h: (der && R.hAt(g, der)) || g.h || '18 h',
      dur: (der && R.durAt(g, der)) || (c && c.dur) || g.dur || '1 h 30',
      lieu: (der && (g.loc || {})[der]) || g.defLoc || 'En salle',
      du: DJ.plus(der && der > auj ? der : auj, 1),
      n: c ? Math.min(20, M.sansDate(g, c)) : 1,
      liste: null
    });
  }
  function preparer(id, k, a) {
    const O = D.offres || {},
      ref = (((D.get('eleve', k) || {}).achats || []).find(x => x.id === a.id) || {}).ref,
      p = ((a.t === 'pack' ? O.packs : O.abos) || []).find(x => x.id === ref) || {},
      f = (O.formules || []).find(x => x.id === p.formule) || {},
      // ses habitudes : le jour, l'heure et le lieu de la dernière séance de cet achat, sinon de son dernier cours particulier
      vues = lesDe(k, a),
      derniere = vues.posees.concat(vues.faites).sort((x, y) => y.d.localeCompare(x.d))[0],
      der =
        (derniere && M.trouver(derniere.ses)) ||
        M.historique(k).find(x => !x.seule && M.eleves(x.g).length === 1) ||
        {},
      auj = DJ.auj();
    Object.assign(SP, {
      id,
      jours: [der.d ? DJ.date(der.d).getDay() : 1],
      h: der.h || '18 h',
      dur: f.duree ? DJ.heure(+f.duree).replace(/^0 h /, '') + (+f.duree < 60 ? ' min' : '') : der.dur || '1 h',
      lieu: der.lieu || 'En salle',
      // à la suite de ce qui est déjà posé
      du: a.t === 'pack' && derniere && derniere.d > auj ? DJ.plus(derniere.d, 1) : DJ.plus(auj, 1),
      n: Math.min(20, point(k, a).reste || 1),
      liste: null
    });
  }
  /* un groupe n'a qu'une séance par jour : celle déjà comptée dans une formule, ou annulée, ne se repose pas */
  const dejaCompte = (g, d) => M.annulee(g, d) || (g.cycles || []).some(c => (c.dates || []).includes(d));
  /* les dates proposées : les jours choisis, à partir du jour demandé, vacances sautées */
  function proposer(a, g) {
    const fin = a.t === 'abo' ? [SP.du.slice(0, 7) + '-31', a.fin || '9999'].sort()[0] : DJ.plus(SP.du, 366),
      l = [],
      sautes = [];
    for (let d = SP.du; d <= fin && l.length < SP.n && SP.jours.length; d = DJ.plus(d, 1)) {
      if (!SP.jours.includes(DJ.date(d).getDay()) || (g && dejaCompte(g, d))) continue;
      if (DJ.congeDu(d)) sautes.push(d);
      else l.push({ d, h: SP.h });
    }
    SP.liste = l;
    SP.sautes = sautes;
  }
  const pris = x => {
    const a = DJ.minutes(x.h),
      b = a + R.durMin(SP.dur);
    return M.partout(x.d, x.d, 'moi', true).find(
      y => !y.annulee && DJ.minutes(y.h) < b && a < DJ.minutes(y.h) + R.durMin(y.dur)
    );
  };
  DJ.ECRANS.poser = {
    pleinePage: true, // même sur ordinateur : elle ne s'ouvre pas à côté de la liste
    parent: 'eleves',
    menu: 'eleves',
    retour: id => ['eleve', lireId(id).k],
    titre: id => {
      const { k, a, g, c } = lireId(id);
      if (g) return ['Poser les séances', [g.name, c && c.nom].filter(Boolean).join(' · ')];
      return ['Poser les séances', a ? `${M.nom(k)} · ${nomAchat(a)}` : ''];
    },
    corps: id => {
      const { k, a, g, c } = lireId(id);
      if (!a) return DJ.etat('argent', 'Achat introuvable', 'Il est peut-être terminé.');
      if (SP.id !== id) g ? preparerGroupe(id, g, c) : preparer(id, k, a);
      if (!SP.liste) proposer(a, g);
      const l = SP.liste,
        heures = [...new Set(Array.from({ length: 29 }, (_, i) => DJ.heure(480 + i * 30)).concat(SP.h))].sort(
          (x, y) => DJ.minutes(x) - DJ.minutes(y)
        ),
        nb = Array.from(
          { length: Math.max(SP.n, a.t === 'pack' ? point(k, a).reste : c ? Math.min(20, M.sansDate(g, c)) : 12) },
          (_, i) => String(i + 1)
        );
      const reglages = `<div class="carte dj-poser__reglages">
        <div class="dj-jours dj-poser__jours" role="group" aria-label="Jours">${[1, 2, 3, 4, 5, 6, 0]
          .map(
            j =>
              `<button class="jour-sem" type="button" data-a="poserJour" data-id="${j}" aria-pressed="${SP.jours.includes(j)}" aria-label="${DJ.JOURS[j]}"><span class="jour-sem__num">${DJ.maj(DJ.JOURS[j].slice(0, 3))}</span></button>`
          )
          .join('')}</div>
        <div class="dj-champs-2">${DJ.choix(
          'h',
          'Heure',
          heures.map(h => [h, h]),
          SP.h
        )}${DJ.choix(
          'dur',
          'Durée',
          [...new Set(DUREES.concat(SP.dur))].map(v => [v, v]),
          SP.dur
        )}</div>
        ${DJ.choix(
          'lieu',
          'Lieu',
          [...new Set(M.lieux().concat(SP.lieu))].map(v => [v, v]),
          SP.lieu
        )}
        <div class="dj-champs-2">${DJ.champ('du', 'À partir du', SP.du, { type: 'date' })}${DJ.choix(
          'n',
          'Séances',
          nb.map(v => [v, v]),
          String(SP.n)
        )}</div>
      </div>`;
      const saute = (SP.sautes || []).filter(d => !l.length || d < l[l.length - 1].d);
      const dates = `<div class="pile"><h2 class="dj-section">${esc(DJ.pluriel(l.length, 'séance'))} à poser</h2>
        ${
          l.length
            ? `<div class="liste">${l
                .map((x, i) => {
                  const sienne = g && R.trainOn(g, x.d),
                    autre = !sienne && pris(x);
                  return `<button class="ligne" type="button" data-a="poserDate" data-i="${i}"><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.jourLong(x.d))}</span><span class="ligne__detail${autre ? ' dj-pris' : ''}">${esc(DJ.plage(x.h, SP.dur))} · ${autre ? esc('déjà ' + (autre.g.name || 'un cours')) : sienne ? 'déjà au planning' : 'libre'}</span></span>${P('crayon')}</button>`;
                })
                .join('')}</div>`
            : DJ.etat('agenda', 'Aucune date', 'Choisis au moins un jour de la semaine, ou ajoute une date.')
        }
        ${l.length ? `<p class="t-petit t-second">${saute.length ? esc(saute.length > 1 ? `${saute.length} dates sont sautées : tu es en vacances. ` : `Le ${DJ.jourLong(saute[0]).split(' ').slice(1).join(' ')} est sauté : tu es en vacances. `) : ''}Touche une date pour la changer.</p>` : ''}
        <button class="bouton bouton--surface bouton--plein" type="button" data-a="poserDate" data-i="">${P('plus')}<span class="bouton__nom">Ajouter une date à la main</span></button>
        ${l.length ? `<button class="bouton bouton--principal bouton--plein" type="submit">${P('agenda')}<span class="bouton__nom">Poser ${esc(DJ.pluriel(l.length, 'séance'))}</span></button>` : ''}
      </div>`;
      return `<form class="dj-poser" data-form="poser" data-id="${esc(id)}">${reglages}${dates}</form>`;
    }
  };
  DJ.ECRANS.poserGroupe = {
    pleinePage: true,
    parent: 'groupes',
    menu: 'groupes',
    retour: id => ['groupe', id],
    titre: id => DJ.ECRANS.poser.titre(GROUPE + id),
    corps: id => DJ.ECRANS.poser.corps(GROUPE + id)
  };
  DJ.A.poserGroupe = d => {
    SP.id = '';
    DJ.aller('poserGroupe', d.id);
  };
  DJ.A.poserSeances = d => {
    SP.id = '';
    DJ.aller('poser', d.id + ':' + d.achat);
  };
  const refaire = change => {
    Object.assign(SP, change, { liste: null });
    DJ.redessiner();
  };
  DJ.A.poserJour = d => {
    const j = +d.id;
    refaire({ jours: SP.jours.includes(j) ? SP.jours.filter(x => x !== j) : SP.jours.concat(j) });
  };
  document.addEventListener('click', ev => {
    const o = ev.target.closest('[data-form="poser"] .option');
    if (!o) return;
    const nom = o.closest('[data-choix-nom]').dataset.choixNom,
      v = o.dataset.v;
    // le lieu et la durée ne changent aucune date : la liste corrigée à la main reste
    setTimeout(() => {
      if (nom === 'lieu' || nom === 'dur') {
        SP[nom] = v;
        DJ.redessiner();
      } else refaire({ [nom]: nom === 'n' ? +v : v });
    });
  });
  document.addEventListener('change', ev => {
    const c = ev.target.closest('[data-form="poser"] input[name="du"]');
    if (c && /^\d{4}-\d{2}-\d{2}$/.test(c.value)) refaire({ du: c.value < DJ.auj() ? DJ.auj() : c.value });
  });
  DJ.A.poserDate = d => {
    const x = d.i === '' ? null : SP.liste[+d.i],
      der = SP.liste[SP.liste.length - 1];
    DJ.panneau(
      x ? 'Changer la date' : 'Ajouter une date',
      `<form class="dj-feuille" data-form="poserDate" data-i="${esc(d.i)}">
        ${DJ.champ('d', 'Jour', x ? x.d : DJ.plus(der ? der.d : DJ.auj(), der ? 7 : 1), { type: 'date', requis: true })}
        ${DJ.choix(
          'h',
          'Heure',
          Array.from({ length: 57 }, (_, i) => DJ.heure(480 + i * 15)).map(h => [h, h]),
          x ? x.h : SP.h
        )}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">${x ? 'Changer' : 'Ajouter'}</span></button>
        ${x ? `<button class="action-panneau action-panneau--danger" type="button" data-fermer data-a="poserRetirer" data-i="${esc(d.i)}">${P('corbeille')}<span class="bouton__nom">Retirer cette date</span></button>` : ''}
      </form>`
    );
  };
  DJ.A.poserRetirer = d => {
    SP.liste.splice(+d.i, 1);
    DJ.redessiner();
  };
  function creer(k, a) {
    const f = D.get('eleve', k) || {},
      membre = M.estMembre(k),
      autres = (M.elevesPack(k, a.id) || { autres: [] }).autres.map(e => [e, (M.achatJumeau(k, a.id, e) || {}).id]);
    SP.liste.forEach(x => {
      const id = DJ.nouvelId('c');
      D.modifier('cours', id, g =>
        Object.assign(
          g,
          R.seanceElevePlan({
            date: x.d,
            h: x.h,
            dur: SP.dur,
            lieu: SP.lieu,
            coach: D.moi,
            mem: membre ? [k] : [],
            ext: membre ? [] : [k],
            achat: a,
            sport: f.sport,
            nom: [k]
              .concat(autres.map(e => e[0]))
              .map(e => DJ.nomCourt(M.nom(e)))
              .join(', ')
              .slice(0, 60)
          })
        )
      );
      autres.forEach(([e, h]) => M.rejoindreCours(M.groupe(id), k, a.id, e, h));
    });
  }

  /* ---------- envoi ---------- */
  const nombre = v => parseFloat(String(v).replace(',', '.'));
  const FORMES = {
    terminerAchat(f, v) {
      const k = f.dataset.id,
        a = trouverAchat(f.dataset),
        seul = lesDe(k, a).posees.filter(p => p.d > DJ.auj() && p.posee.g.once && M.eleves(p.posee.g).length === 1);
      clore(k, a.id, DJ.auj());
      if ((v.posees || [])[0] === 'annuler')
        seul.forEach(p =>
          D.modifier(M.coll(p.posee.g), p.posee.g.id, g => {
            g.cancel = (g.cancel || []).filter(c => c !== p.d).concat(p.d);
          })
        );
      DJ.fermerPanneau();
      dire(a.t === 'pack' ? 'Pack terminé' : 'Abonnement terminé', M.nom(k), {
        nom: 'Rouvrir',
        faire: h => (clore(k, a.id, ''), h.fermer())
      });
    },
    modifierAchat(f, v) {
      const prix = nombre(v.prix),
        n = 'n' in v ? parseInt(v.n, 10) : 0,
        a = trouverAchat(f.dataset);
      if (!v.nom) return refus('Écris un nom');
      if (!(prix >= 0)) return refus('Prix à vérifier');
      if ('n' in v && !(n >= 1 && n <= 200)) return refus('Nombre de séances à vérifier');
      if (a && a.t === 'pack' && n < a.used)
        return refus(
          'Trop peu de séances',
          `${DJ.pluriel(a.used, 'séance est déjà faite', 'séances sont déjà faites')}.`
        );
      D.modifier('eleve', f.dataset.id, e => {
        const h = (e.achats || []).find(x => x.id === f.dataset.achat);
        if (!h) return;
        h.nom = v.nom;
        if ('n' in v) h.n = n;
        if (prix !== R.prixAchat(h, D.offres)) M.changerPrix(h, prix);
      });
      DJ.fermerPanneau();
      dire('Achat modifié', v.nom);
    },
    rattacher(f, v) {
      const k = f.dataset.id,
        l = (v.seances || []).map(M.trouver).filter(Boolean);
      if (!l.length) return;
      l.forEach(x => M.regler(x, k, f.dataset.achat));
      DJ.fermerPanneau();
      dire(DJ.pluriel(l.length, 'séance rattachée', 'séances rattachées'), M.nom(k));
    },
    async reglement(f, v) {
      const x = M.trouver(f.dataset.id),
        k = f.dataset.k,
        choix = (v.choix || [])[0],
        prix = nombre(v.prix);
      if (!choix) return refus('Choisis un règlement');
      if (choix === 'unite' && !(prix > 0)) return refus('Prix à vérifier');
      const deja = payeAPart(x, k);
      if (
        deja &&
        (choix !== 'unite' || !v.paye) &&
        !(await DJ.confirmer({
          titre: 'Effacer ce paiement ?',
          texte: `${DJ.euros(R.prixAchat(deja, D.offres))} sont déjà notés pour cette séance.`,
          oui: 'Effacer',
          danger: true
        }))
      )
        return;
      M.regler(x, k, choix, { prix, paye: v.paye });
      DJ.fermerPanneau();
      dire('Règlement enregistré', M.nom(k));
    },
    poser(f) {
      const { k, a, g, c } = lireId(f.dataset.id),
        n = SP.liste.length;
      if (!a || !n) return;
      if (g) {
        M.poserAuGroupe(g, c, SP.liste, SP);
        SP.id = '';
        DJ.ouvrirGroupe(g.id);
        return dire(DJ.pluriel(n, 'séance posée', 'séances posées'), g.name);
      }
      creer(k, a);
      SP.id = '';
      DJ.aller('eleve', k);
      dire(DJ.pluriel(n, 'séance posée', 'séances posées'), M.nom(k));
    },
    poserDate(f, v) {
      // un groupe accepte aussi une séance déjà faite, oubliée dans sa formule
      const { g, c } = lireId(SP.id);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.d) || (!g && v.d < DJ.auj())) return refus('Choisis un jour à venir');
      if (g && (dejaCompte(g, v.d) || SP.liste.some((y, i) => y.d === v.d && String(i) !== f.dataset.i)))
        return refus('Ce jour est déjà pris', 'Un groupe a une seule séance par jour.');
      if (g && c && f.dataset.i === '' && SP.liste.length >= M.sansDate(g, c))
        return refus('La formule est complète', 'Augmente d’abord son nombre de séances, depuis la page du groupe.');
      const x = { d: v.d, h: v.h };
      if (f.dataset.i === '') SP.liste.push(x);
      else SP.liste[+f.dataset.i] = x;
      SP.liste.sort((p, q) => p.d.localeCompare(q.d) || DJ.minutes(p.h) - DJ.minutes(q.h));
      DJ.fermerPanneau();
      DJ.redessiner();
    }
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form]');
    if (!f || !Object.prototype.hasOwnProperty.call(FORMES, f.dataset.form)) return;
    ev.preventDefault();
    FORMES[f.dataset.form](f, DJ.lire(f));
  });
})();
