/* Nouvelle /Dojo — dojo/argent.js : l'Argent (maquette Figma 35:10416).
   Les chiffres viennent de REGLES.chiffre et REGLES.resumeAchats : le même calcul que le serveur et /Buvette.
   « Réglé » marque payées les échéances dues, comme coach_marquer_paye (lib/mcp.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.argent = { onglet: 'encaisser' });

  /* ---------- les comptes ---------- */
  const elevesMap = () => {
    const o = {};
    M.mesEleves().forEach(e => (o[e.k] = e.fiche));
    return o;
  };
  /* les séances d'une période, au format de REGLES.chiffre (présents, nombre d'élèves) */
  M.seancesChiffre = (du, au) =>
    M.seances(du, au, 'moi')
      .filter(x => !x.annulee)
      .map(x => {
        const p = M.presences(x);
        return { d: x.d, g: x.g, n: M.eleves(x.g).length, presents: Object.keys(p).filter(k => p[k] === 'P') };
      });
  M.chiffreMois = (du, au) =>
    R.chiffre({
      eleves: elevesMap(),
      seances: M.seancesChiffre(DJ.plus(du, -400), au),
      offres: D.offres,
      from: du,
      to: au
    });
  const debutMois = d => d.slice(0, 8) + '01';
  const finMoisAvant = d => DJ.plus(debutMois(d), -1);

  /* à encaisser : une ligne par achat qui a une échéance due */
  M.aEncaisser = () => {
    const l = [];
    M.mesEleves().forEach(e => {
      M.achats(e.k).achats.forEach(a => {
        if (a.aPayer > 0) l.push({ k: e.k, n: e.n, a });
      });
    });
    return l.sort((x, y) => (x.a.d || '').localeCompare(y.a.d || ''));
  };
  const bientotFini = () => {
    const l = [];
    M.mesEleves().forEach(e => {
      M.achats(e.k).achats.forEach(a => {
        if (a.t === 'pack' && a.n && a.n - a.used <= 3 && a.n - a.used >= 0 && !a.aPayer)
          l.push({ k: e.k, n: e.n, a, reste: a.n - a.used });
      });
    });
    return l.sort((x, y) => x.reste - y.reste);
  };
  /* les règlements notés sur une période */
  M.encaisse = (du, au) => {
    const l = [];
    M.mesEleves().forEach(e =>
      (e.fiche.achats || []).forEach(a => {
        const ech = a.pay && Array.isArray(a.pay.ech) ? a.pay.ech : [{ m: R.prixAchat(a, D.offres), ok: a.d }];
        ech.forEach(x => {
          if (x.ok && x.ok >= du && x.ok <= au && +x.m > 0)
            l.push({ k: e.k, n: e.n, nom: a.nom || 'Achat', d: x.ok, m: +x.m, moyen: (a.pay || {}).moyen || '' });
        });
      })
    );
    return l.sort((a, b) => b.d.localeCompare(a.d));
  };
  /* à vérifier : séances passées sans appel (elles ne comptent dans aucun pack tant que l'appel n'est pas fait) */
  const aVerifier = () =>
    M.seances(DJ.plus(DJ.auj(), -30), DJ.plus(DJ.auj(), -1), 'moi')
      .filter(x => !x.annulee && M.eleves(x.g).length && !M.appelFait(x))
      .reverse();

  /* ---------- l'écran ---------- */
  const ligneEncaisser = x =>
    `<div class="ligne dj-ligne-argent">${DJ.avatar(x.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.n)} · ${esc(x.a.nom || 'Achat')}</span><span class="ligne__detail">${esc(x.a.d ? `Depuis ${DJ.quand(x.a.d) === DJ.jourLong(x.a.d) ? 'le ' + DJ.jourCourt(x.a.d).toLowerCase() : DJ.quand(x.a.d).toLowerCase()}` : '')}</span></span><span class="dj-montant"><b>${esc(DJ.euros(x.a.aPayer))}</b><span class="t-petit dj-du">À encaisser</span></span><button class="bouton bouton--surface bouton--petit" type="button" data-a="regle" data-id="${esc(x.k)}" data-achat="${esc(x.a.id)}">${P('cocher')}<span class="bouton__nom">Réglé</span></button></div>`;
  function ongletEncaisser() {
    const l = M.aEncaisser(),
      b = bientotFini();
    return (
      (l.length
        ? `<div class="liste">${l.map(ligneEncaisser).join('')}</div>`
        : DJ.etat('cocher', 'Tout est encaissé', 'Aucun paiement en attente.', '', 'reussi')) +
      (b.length
        ? `<h3 class="dj-sous-titre">Bientôt fini</h3><div class="liste">${b
            .map(
              x =>
                `<a class="ligne" href="#/eleve/${encodeURIComponent(x.k)}">${DJ.avatar(x.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.n)}</span><span class="ligne__detail">${esc(`${x.a.nom || 'Pack'} · ${x.reste ? DJ.pluriel(x.reste, 'restante') : 'terminé'}`)}</span></span>${P('droite', 'ligne__chevron')}</a>`
            )
            .join('')}</div>`
        : '')
    );
  }
  function ongletVerifier() {
    const l = aVerifier();
    if (!l.length) return DJ.etat('cocher', 'Rien à vérifier', 'Tous les appels du mois sont faits.', '', 'reussi');
    return `<p class="t-petit t-second" style="margin-bottom:var(--space-2)">Sans appel, ces séances ne se décomptent d’aucun pack et ne se facturent pas.</p><div class="liste">${l
      .map(
        x =>
          `<a class="ligne" href="#/seance/${encodeURIComponent(x.id)}"><span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.g.name)}</span><span class="ligne__detail">${esc(DJ.jourLong(x.d))}</span><span><span class="etiquette etiquette--attention">${P('attention')}Appel à faire</span></span></span>${P('droite', 'ligne__chevron')}</a>`
      )
      .join('')}</div>`;
  }
  function ongletEncaisse() {
    const auj = DJ.auj(),
      l = M.encaisse(debutMois(auj), auj);
    if (!l.length) return DJ.etat('argent', 'Rien d’encaissé ce mois-ci', 'Les paiements notés apparaîtront ici.');
    return `<div class="liste">${l
      .map(
        x =>
          `<a class="ligne" href="#/eleve/${encodeURIComponent(x.k)}">${DJ.avatar(x.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.n)} · ${esc(x.nom)}</span><span class="ligne__detail">${esc([DJ.jourCourt(x.d), x.moyen].filter(Boolean).join(' · '))}</span></span><b class="dj-montant">${esc(DJ.euros(x.m))}</b></a>`
      )
      .join('')}</div>`;
  }
  function ongletFormules() {
    const O = D.offres || {},
      ligne = (nom, detail, prix) =>
        `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${esc(detail)}</span></span><b class="dj-montant">${esc(prix)}</b></div>`;
    const f = O.formules || [],
      p = O.packs || [],
      a = O.abos || [];
    if (!f.length && !p.length && !a.length)
      return DJ.etat('document', 'Pas encore de formule', 'Tes formules, packs et abonnements apparaîtront ici.');
    return (
      (f.length
        ? `<h3 class="dj-sous-titre">Formules</h3><div class="liste">${f
            .map(x =>
              ligne(
                x.nom,
                [x.sport, x.joueurs ? DJ.pluriel(x.joueurs, 'joueur') : '', x.duree ? DJ.duree(x.duree) : '']
                  .filter(Boolean)
                  .join(' · '),
                `${DJ.euros(x.prix)}${x.par === 'personne' ? ' / pers.' : ''}`
              )
            )
            .join('')}</div>`
        : '') +
      (p.length
        ? `<h3 class="dj-sous-titre">Packs</h3><div class="liste">${p.map(x => ligne(x.nom || `Pack ${x.seances} séances`, DJ.pluriel(x.seances || 0, 'séance'), DJ.euros(x.prix))).join('')}</div>`
        : '') +
      (a.length
        ? `<h3 class="dj-sous-titre">Abonnements</h3><div class="liste">${a.map(x => ligne(x.nom, x.periode || '', DJ.euros(x.prix))).join('')}</div>`
        : '')
    );
  }
  const ONGLETS = [
    ['encaisser', 'À encaisser', ongletEncaisser],
    ['verifier', 'À vérifier', ongletVerifier],
    ['encaisse', 'Encaissé', ongletEncaisse],
    ['formules', 'Formules', ongletFormules]
  ];
  const carte = (nom, valeur, detail) =>
    `<div class="carte-chiffre"><span class="carte-chiffre__nom">${esc(nom)}</span><span class="carte-chiffre__valeur">${esc(valeur)}</span>${detail ? `<span class="carte-chiffre__detail">${esc(detail)}</span>` : ''}</div>`;

  DJ.ECRANS.argent = {
    titre: () => {
      const d = DJ.date(DJ.auj());
      return ['Argent', `${DJ.maj(DJ.MOIS[d.getMonth()])} ${d.getFullYear()}`];
    },
    outils: () =>
      `<button class="bouton bouton--surface" type="button" data-a="exporterArgent">${P('telecharger')}<span class="bouton__nom">Exporter</span></button>`,
    corps: () => {
      const auj = DJ.auj(),
        ce = M.chiffreMois(debutMois(auj), auj),
        avant = M.chiffreMois(debutMois(finMoisAvant(auj)), finMoisAvant(auj)),
        ecart = Math.round(ce.encaisse - avant.encaisse),
        dus = M.aEncaisser(),
        nEleves = new Set(dus.map(x => x.k)).size,
        du = dus.reduce((s, x) => s + x.a.aPayer, 0);
      const o = ONGLETS.find(x => x[0] === S.onglet) || ONGLETS[0];
      return `<div class="dj-chiffres dj-chiffres--3">
          ${carte('Encaissé', DJ.euros(ce.encaisse), ecart ? `${DJ.euros(Math.abs(ecart))} de ${ecart > 0 ? 'plus' : 'moins'} qu’en ${DJ.MOIS[DJ.date(finMoisAvant(auj)).getMonth()]}` : `Comme en ${DJ.MOIS[DJ.date(finMoisAvant(auj)).getMonth()]}`)}
          ${carte('À encaisser', DJ.euros(du), nEleves ? DJ.pluriel(nEleves, 'élève') : 'Personne')}
          ${carte('Payé d’avance', DJ.euros(Math.round(ce.prepaye)), 'Séances de packs à donner')}
        </div>
        <div class="dossier" style="margin-top:var(--space-6)">
          <div class="dossier__onglets" role="tablist">${ONGLETS.map(([v, nom]) => `<button class="dossier__onglet" type="button" role="tab" aria-selected="${o[0] === v}" data-a="argentOnglet" data-id="${v}">${nom}</button>`).join('')}</div>
          <div class="dossier__panneau" role="tabpanel">${o[2]()}</div>
        </div>
        ${DJ.large() ? '' : `<div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton bouton--surface" type="button" data-a="exporterArgent">${P('telecharger')}<span class="bouton__nom">Exporter le mois</span></button></div>`}`;
    }
  };

  /* ---------- gestes ---------- */
  DJ.A.argentOnglet = d => {
    S.onglet = d.id;
    DJ.redessiner();
  };
  DJ.A.regle = d => {
    const r = M.achats(d.id).achats.find(a => a.id === d.achat);
    if (!r) return;
    let reste = r.aPayer;
    const faits = [];
    D.modifier('eleve', d.id, e => {
      const a = (e.achats || []).find(x => x.id === d.achat);
      if (!a || !a.pay || !Array.isArray(a.pay.ech)) return;
      a.pay.ech.forEach((x, i) => {
        if (x.ok || reste + 0.001 < (+x.m || 0)) return;
        reste -= +x.m || 0;
        x.ok = DJ.auj();
        faits.push(i);
      });
    });
    window.Socle.message({
      etat: 'reussi',
      titre: `${DJ.euros(r.aPayer)} encaissé`,
      detail: M.nom(d.id),
      action: {
        nom: 'Annuler',
        faire: h => {
          D.modifier('eleve', d.id, e => {
            const a = (e.achats || []).find(x => x.id === d.achat);
            if (a && a.pay) faits.forEach(i => a.pay.ech[i] && (a.pay.ech[i].ok = ''));
          });
          h.fermer();
        }
      }
    });
  };
  /* le mois en tableur (CSV) : ce qui a été encaissé, puis ce qui reste dû */
  DJ.A.exporterArgent = () => {
    const auj = DJ.auj(),
      q = s => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
    const lignes = [['Date', 'Élève', 'Achat', 'Montant', 'Moyen', 'État'].map(q).join(';')];
    M.encaisse(debutMois(auj), auj).forEach(x =>
      lignes.push([x.d, x.n, x.nom, String(x.m).replace('.', ','), x.moyen, 'Encaissé'].map(q).join(';'))
    );
    M.aEncaisser().forEach(x =>
      lignes.push([x.a.d, x.n, x.a.nom, String(x.a.aPayer).replace('.', ','), '', 'À encaisser'].map(q).join(';'))
    );
    const url = URL.createObjectURL(new Blob(['\ufeff' + lignes.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `argent-${auj.slice(0, 7)}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
})();
