/* Nouvelle /Dojo — dojo/aujourdhui.js : l'écran Aujourd'hui (maquettes Figma 19:182 et 20:1612).
   La séance en cours (ou la prochaine) avec l'appel Présent / Absent, la suite de la journée,
   ce qu'il reste à faire et les chiffres du mois. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;

  /* ---------- briques partagées avec Planning et Séance ---------- */
  /* l'appel d'une séance : une ligne par élève, Présent ou Absent */
  DJ.appel = x => {
    const pres = M.presences(x),
      eleves = M.eleves(x.g);
    if (!eleves.length) return `<div class="dj-appel"><p class="dj-appel__vide">Aucun élève dans ce cours.</p></div>`;
    return `<div class="dj-appel">${eleves
      .map(k => {
        const v = pres[k],
          etat = v === 'P' ? 'present' : v === 'A' ? 'absent' : '',
          nom = DJ.nomCourt(M.nom(k));
        return `<div class="dj-appel__ligne"><span class="dj-appel__nom">${esc(nom)}</span><div class="segments presence"${etat ? ` data-etat="${etat}"` : ''} role="radiogroup" aria-label="${esc(nom)}" data-choix="presence" data-id="${esc(x.id)}" data-k="${esc(k)}"><button class="segment" type="button" role="radio" aria-checked="${v === 'P'}" data-valeur="present">${P('cocher')}Présent</button><button class="segment" type="button" role="radio" aria-checked="${v === 'A'}" data-valeur="absent">${P('fermer')}Absent</button></div></div>`;
      })
      .join('')}</div>`;
  };
  DJ.pointes = x => {
    const n = Object.keys(M.presences(x)).filter(k => M.eleves(x.g).includes(k)).length;
    return `${n} sur ${M.eleves(x.g).length} pointés`;
  };
  /* la grande carte sombre d'une séance */
  DJ.carteSeance = (x, titreLien = true) => {
    const detail = [x.lieu, x.s && x.s.theme].filter(Boolean).join(' · ');
    const titre = esc(x.g.name || 'Cours');
    return `<section class="dj-seance${x.annulee ? ' dj-seance--annulee' : ''}" aria-label="${titre}">
      <div class="dj-seance__tete">
        <span class="dj-seance__heure">${x.d === DJ.auj() ? '' : esc(DJ.quand(x.d)) + ' · '}${esc(DJ.plage(x.h, x.dur))}</span>
        <span class="dj-seance__pointes">${x.annulee ? 'Annulée' : esc(DJ.pointes(x))}</span>
        <h2 class="dj-seance__titre">${titreLien ? `<a href="#/seance/${encodeURIComponent(x.id)}">${titre}</a>` : titre}</h2>
        ${detail ? `<p class="dj-seance__detail">${esc(detail)}</p>` : ''}
      </div>
      ${x.annulee ? '' : DJ.appel(x)}
      <div class="dj-seance__actions">
        <button class="dj-action" type="button" data-a="reporter" data-id="${esc(x.id)}">${P('reporter')}Reporter</button>
        <button class="dj-action" type="button" data-a="${x.annulee ? 'retablir' : 'annuler'}" data-id="${esc(x.id)}">${P(x.annulee ? 'recharger' : 'interdit')}${x.annulee ? 'Rétablir' : 'Annuler'}</button>
        <button class="dj-action" type="button" data-a="ecrire" data-id="${esc(x.id)}">${P('message')}Écrire</button>
        <button class="dj-action" type="button" data-a="bilan" data-id="${esc(x.id)}">${P('crayon')}Bilan</button>
      </div>
    </section>`;
  };
  /* une ligne de séance : « 19 h  Adultes compétition  4 élèves · Salle 1 » */
  DJ.ligneSeance = (x, avecJour) =>
    `<a class="ligne${x.annulee ? ' dj-ligne-annulee' : ''}" href="#/seance/${encodeURIComponent(x.id)}"><span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.g.name || 'Cours')}</span><span class="ligne__detail">${esc(
      [avecJour ? DJ.quand(x.d) : '', x.annulee ? 'Annulée' : DJ.pluriel(M.eleves(x.g).length, 'élève'), x.lieu]
        .filter(Boolean)
        .join(' · ')
    )}</span></span>${P('droite', 'ligne__chevron')}</a>`;

  /* ---------- ce qu'il reste à faire ---------- */
  M.aFaire = () => {
    const auj = DJ.auj(),
      passees = M.seances(DJ.plus(auj, -21), DJ.plus(auj, -1)).filter(x => !x.annulee && M.eleves(x.g).length);
    const sansAppel = passees.filter(x => !M.appelFait(x)),
      sansBilan = passees.filter(x => M.appelFait(x) && !(x.s && x.s.recap));
    const out = [];
    const noms = l => [...new Set(l.map(x => x.g.name))].slice(0, 2).join(', ');
    if (sansAppel.length)
      out.push({
        n: sansAppel.length,
        titre: `Faire ${DJ.pluriel(sansAppel.length, 'appel')}`,
        detail: noms(sansAppel),
        id: sansAppel[sansAppel.length - 1].id
      });
    if (sansBilan.length)
      out.push({
        n: sansBilan.length,
        titre: `Écrire ${DJ.pluriel(sansBilan.length, 'bilan')}`,
        detail: noms(sansBilan),
        id: sansBilan[sansBilan.length - 1].id
      });
    return out;
  };
  /* séances et heures d'un mois */
  M.mois = (an, mois) => {
    const du = `${an}-${String(mois + 1).padStart(2, '0')}-01`,
      au = DJ.plus(DJ.iso(new Date(an, mois + 1, 1, 12)), -1),
      l = M.seances(du, au).filter(x => !x.annulee);
    return { n: l.length, min: l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0) };
  };

  /* ---------- l'écran ---------- */
  function duJour() {
    const auj = DJ.auj();
    return M.seances(auj, auj);
  }
  DJ.ECRANS.aujourdhui = {
    titre: () => {
      const l = duJour().filter(x => !x.annulee),
        min = l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
      return [
        DJ.large() ? DJ.jourLong(DJ.auj()) : DJ.jourCourt(DJ.auj()),
        l.length ? `${DJ.pluriel(l.length, 'séance')} · ${DJ.duree(min)}` : 'Pas de séance aujourd’hui'
      ];
    },
    corps: () => {
      const auj = DJ.auj(),
        maintenant = new Date().getHours() * 60 + new Date().getMinutes(),
        jour = duJour();
      // la séance mise en avant : celle qui se joue (ou la prochaine) aujourd'hui, sinon la prochaine des 14 jours
      let vedette = jour.find(x => !x.annulee && DJ.minutes(x.h) + window.REGLES.durMin(x.dur) > maintenant);
      const avenir = M.seances(DJ.plus(auj, 1), DJ.plus(auj, 14)).filter(x => !x.annulee);
      if (!vedette) vedette = jour.filter(x => !x.annulee).pop() || avenir[0];
      const ensuite = jour.filter(
        x => x !== vedette && (!vedette || x.d !== vedette.d || DJ.minutes(x.h) >= DJ.minutes(vedette.h))
      );
      const plusTard = avenir.filter(x => x !== vedette).slice(0, ensuite.length ? 3 : 5);

      const gauche =
        (vedette
          ? DJ.carteSeance(vedette)
          : DJ.etat(
              'agenda',
              'Aucune séance à venir',
              'Pose ton premier cours : il apparaîtra ici avec l’appel.',
              `<button class="bouton bouton--principal" type="button" data-a="nouveau">${P('plus')}<span class="bouton__nom">Nouveau cours</span></button>`
            )) +
        (ensuite.length
          ? `<h2 class="dj-section">Ensuite</h2><div class="liste">${ensuite.map(x => DJ.ligneSeance(x)).join('')}</div>`
          : '') +
        (plusTard.length
          ? `<h2 class="dj-section">Plus tard</h2><div class="liste">${plusTard.map(x => DJ.ligneSeance(x, true)).join('')}</div>`
          : '');

      const af = M.aFaire();
      const d = DJ.date(auj),
        ce = M.mois(d.getFullYear(), d.getMonth()),
        avant = M.mois(d.getMonth() ? d.getFullYear() : d.getFullYear() - 1, (d.getMonth() + 11) % 12),
        ecart = (a, b, u) =>
          a === b
            ? `Autant qu’en ${DJ.MOIS[(d.getMonth() + 11) % 12]}`
            : `${Math.abs(a - b)}${u} de ${a > b ? 'plus' : 'moins'} qu’en ${DJ.MOIS[(d.getMonth() + 11) % 12]}`;
      const droite =
        `<h2 class="dj-section">À faire</h2>` +
        (af.length
          ? `<div class="liste dj-afaire">${af
              .map(
                t =>
                  `<a class="ligne" href="#/seance/${encodeURIComponent(t.id)}"><span class="dj-pastille">${t.n}</span><span class="ligne__textes"><span class="ligne__titre">${esc(t.titre)}</span><span class="ligne__detail">${esc(t.detail)}</span></span>${P('droite', 'ligne__chevron')}</a>`
              )
              .join('')}</div>`
          : `<div class="carte carte--creuse"><p class="t-petit t-second">Rien en retard : appels et bilans sont à jour.</p></div>`) +
        `<h2 class="dj-section">${DJ.maj(DJ.MOIS[d.getMonth()])}</h2>
        <div class="dj-chiffres">
          <div class="carte-chiffre"><span class="carte-chiffre__nom">Séances</span><span class="carte-chiffre__valeur">${ce.n}</span><span class="carte-chiffre__detail">${esc(ecart(ce.n, avant.n, ''))}</span></div>
          <div class="carte-chiffre"><span class="carte-chiffre__nom">Heures</span><span class="carte-chiffre__valeur">${Math.round(ce.min / 60)}</span><span class="carte-chiffre__detail">${esc(ecart(Math.round(ce.min / 60), Math.round(avant.min / 60), ' h'))}</span></div>
        </div>`;
      return `<div class="dj-jour"><div>${gauche}</div><aside>${droite}</aside></div>`;
    }
  };

  /* ---------- gestes ---------- */
  document.addEventListener('choix', ev => {
    const g = ev.target.closest('[data-choix="presence"]');
    if (!g) return;
    const x = M.trouver(g.dataset.id);
    if (!x) return;
    M.marquer(x, g.dataset.k, ev.detail.valeur === 'absent' ? 'A' : 'P');
  });
  DJ.A.annuler = async d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const ok = await DJ.confirmer({
      titre: 'Annuler la séance ?',
      texte: `${x.g.name}, ${DJ.quand(x.d).toLowerCase()} à ${x.h}. Tu pourras la rétablir.`,
      oui: 'Annuler la séance',
      non: 'Garder la séance',
      danger: true
    });
    if (!ok) return;
    D.modifier(x.g.once ? 'cours' : 'group', x.g.id, g => {
      g.cancel = (g.cancel || []).filter(c => c !== x.d).concat(x.d);
    });
    window.Socle.message({
      etat: 'reussi',
      titre: 'Séance annulée',
      action: { nom: 'Annuler', faire: h => (DJ.A.retablir({ id: x.id }), h.fermer()) }
    });
  };
  DJ.A.retablir = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    D.modifier(x.g.once ? 'cours' : 'group', x.g.id, g => {
      g.cancel = (g.cancel || []).filter(c => c !== x.d);
      if (!g.cancel.length) delete g.cancel;
    });
  };
  DJ.A.bilan = d => DJ.aller('seance', d.id);
  DJ.A.reporter = () => DJ.panneau('Reporter', DJ.bientot('Le report'));
  DJ.A.ecrire = () => DJ.aller('messages');
})();
