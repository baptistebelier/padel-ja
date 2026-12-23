/* Nouvelle /Dojo — dojo/aujourdhui.js : l'écran Aujourd'hui (maquettes Figma 19:182 et 20:1612).
   Toutes les séances du jour, chacune avec son appel et ses actions, puis les prochains jours,
   ce qu'il reste à faire et les chiffres du mois. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;

  /* ---------- briques partagées avec Planning et Séance ---------- */
  /* séance d'un autre de mes clubs : le geste ouvre d'abord ce club (coque.js) */
  const ailleurs = x => (x.dans ? ` data-club="${esc(x.dans)}"` : '');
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
        return `<div class="dj-appel__ligne"><span class="dj-appel__nom">${esc(nom)}</span><div class="segments presence"${etat ? ` data-etat="${etat}"` : ''} role="radiogroup" aria-label="${esc(nom)}" data-choix="presence" data-id="${esc(x.id)}"${ailleurs(x)} data-k="${esc(k)}"><button class="segment" type="button" role="radio" aria-checked="${v === 'P'}" data-valeur="present">${P('cocher')}Présent</button><button class="segment" type="button" role="radio" aria-checked="${v === 'A'}" data-valeur="absent">${P('fermer')}Absent</button></div></div>`;
      })
      .join('')}</div>`;
  };
  DJ.pointes = x => {
    const n = Object.keys(M.presences(x)).filter(k => M.eleves(x.g).includes(k)).length;
    return `${n} sur ${M.eleves(x.g).length} pointés`;
  };
  /* la grande carte sombre d'une séance */
  DJ.carteSeance = (x, titreLien = true) => {
    const detail = [x.club && x.club.name, x.lieu, x.s && x.s.theme].filter(Boolean).join(' · ');
    const titre = esc(x.g.name || 'Cours');
    return `<section class="dj-seance${x.annulee ? ' dj-seance--annulee' : ''}" aria-label="${titre}">
      <div class="dj-seance__tete">
        <span class="dj-seance__heure">${x.d === DJ.auj() ? '' : esc(DJ.quand(x.d)) + ' · '}${esc(DJ.plage(x.h, x.dur))}</span>
        <span class="dj-seance__pointes">${x.annulee ? 'Annulée' : M.eleves(x.g).length ? esc(DJ.pointes(x)) : ''}</span>
        <h2 class="dj-seance__titre">${titreLien ? `<a href="#/seance/${encodeURIComponent(D.ref(x, x.id))}">${titre}</a>` : titre}</h2>
        ${detail ? `<p class="dj-seance__detail">${esc(detail)}</p>` : ''}
      </div>
      ${x.annulee ? '' : DJ.appel(x)}
      <div class="dj-seance__actions">
        <button class="dj-action" type="button" data-a="reporter" data-id="${esc(x.id)}"${ailleurs(x)}>${P('reporter')}Reporter</button>
        <button class="dj-action" type="button" data-a="${x.annulee ? 'retablir' : 'annuler'}" data-id="${esc(x.id)}"${ailleurs(x)}>${P(x.annulee ? 'recharger' : 'interdit')}${x.annulee ? 'Rétablir' : 'Annuler'}</button>
        <button class="dj-action" type="button" data-a="ecrire" data-id="${esc(x.id)}"${ailleurs(x)}>${P('message')}Écrire</button>
        <button class="dj-action" type="button" data-a="bilan" data-id="${esc(x.id)}"${ailleurs(x)}>${P('crayon')}Bilan</button>
      </div>
    </section>`;
  };
  /* la même carte pour une séance d'un autre club : élèves et noms lus dans ce club */
  DJ.carteDuJour = x =>
    x.club
      ? D.dans(x.club.id, () => DJ.carteSeance(Object.assign({}, x, { id: x.id.split('~').pop(), dans: x.club.id })))
      : DJ.carteSeance(x);

  /* ---------- tournois et animations /Pista du club ----------
     /Pista les publie dans le club (publications « jatour » et « jaint ») : ici on les lit, sans rien y écrire */
  M.tournois = jour =>
    D.reunir(() =>
      D.liste('post')
        .filter(p => /^ja(tour|int)$/.test(p.kind) && p.ja && p.d && !p.arch && jour >= p.d && jour <= (p.d2 || p.d))
        .map(p => {
          const lire = window.REGLES.hhmmMin,
            du = lire(p.ja.time) || 9 * 60;
          let au = lire(p.ja.fin);
          if (!au || au <= du) au = Math.min(24 * 60 - 1, du + (p.ja.ani || p.kind === 'jaint' ? 180 : 480));
          return {
            p,
            id: p.id,
            du,
            au,
            fixe: !!lire(p.ja.time), // sans heure de début : un tournoi « de la journée »
            nom: String(p.title || '').replace(/<[^>]*>/g, '') || (p.ja.ani ? 'Animation' : 'Tournoi')
          };
        })
    ).sort((a, b) => a.du - b.du);
  const ETAT_TOURNOI = { open: 'Inscriptions ouvertes', drawn: 'Tirage fait', live: 'En cours', done: 'Terminé' };
  DJ.ligneTournoi = x =>
    `<button class="ligne dj-tournoi" type="button" data-a="tournoi" data-id="${esc(x.id)}" data-dans="${esc(x.dans || '')}"><span class="dj-heure">${x.fixe ? esc(DJ.heure(x.du)) : P('trophee')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${esc(['Tournoi /Pista', ETAT_TOURNOI[x.p.ja.status], D.tous && D.nomDe(x.dans)].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</button>`;
  DJ.A.tournoi = d => {
    const p = D.dans(d.dans || D.club, () => D.get('post', d.id));
    if (!p) return;
    const info = (picto, txt) => (txt ? `<span class="dj-info">${P(picto)}${esc(txt)}</span>` : ''),
      n = +p.ja.count || (p.ja.players || p.ja.list || []).length;
    DJ.panneau(
      String(p.title || 'Tournoi').replace(/<[^>]*>/g, ''),
      `<div class="dj-infos">
        ${info('agenda', DJ.jourLong(p.d) + (p.d2 && p.d2 !== p.d ? ' au ' + DJ.jourLong(p.d2).toLowerCase() : ''))}
        ${info('horloge', p.ja.time ? DJ.heure(window.REGLES.hhmmMin(p.ja.time)) + (p.ja.fin ? ' à ' + DJ.heure(window.REGLES.hhmmMin(p.ja.fin)) : '') : '')}
        ${info('lieu', p.place || D.nomDe(d.dans))}
        ${info('trophee', ETAT_TOURNOI[p.ja.status] || '')}
        ${info('groupe', n ? DJ.pluriel(n, p.ja.ani || p.kind === 'jaint' ? 'inscrit' : 'paire inscrite', p.ja.ani || p.kind === 'jaint' ? 'inscrits' : 'paires inscrites') : '')}
        ${info('joueur', p.ja.jaName ? 'Juge-arbitre : ' + p.ja.jaName : '')}
      </div>`,
      p.ja.tid
        ? `<a class="bouton bouton--principal bouton--plein" href="pista.html#/${p.kind === 'jaint' ? 'interne' : p.ja.ani ? 'animation' : 'tournoi'}/${encodeURIComponent(p.ja.tid)}">${P('trophee')}<span class="bouton__nom">Ouvrir dans /Pista</span></a>`
        : ''
    );
  };

  /* une ligne de séance : « 19 h  Adultes compétition  4 élèves · Salle 1 » */
  DJ.ligneSeance = (x, avecJour) => {
    const etiq = DJ.etiqSeance(x);
    return `<a class="ligne${x.annulee ? ' dj-ligne-annulee' : ''}" href="#/seance/${encodeURIComponent(x.id)}"><span class="dj-heure">${esc(x.h.replace(/\s*h\s*00$/, ' h'))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.g.name || 'Cours')}</span><span class="ligne__detail">${esc(
      [
        avecJour ? DJ.quand(x.d) : '',
        x.annulee ? 'Annulée' : DJ.pluriel(M.eleves(x.g).length, 'élève'),
        x.lieu,
        x.club && x.club.name
      ]
        .filter(Boolean)
        .join(' · ')
    )}</span>${etiq ? `<span>${etiq}</span>` : ''}</span>${P('droite', 'ligne__chevron')}</a>`;
  };

  /* ---------- ce qu'il reste à faire ---------- */
  M.aFaire = () => {
    const auj = DJ.auj(),
      passees = M.partout(DJ.plus(auj, -21), DJ.plus(auj, -1)).filter(x => !x.annulee && M.eleves(x.g).length);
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
      l = M.partout(du, au).filter(x => !x.annulee);
    return { n: l.length, min: l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0) };
  };

  /* ---------- l'écran ---------- */
  function duJour() {
    const auj = DJ.auj();
    return M.partout(auj, auj);
  }
  DJ.ECRANS.aujourdhui = {
    titre: () => {
      const l = duJour().filter(x => !x.annulee),
        min = l.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
      return [
        matchMedia('(min-width: 1100px)').matches ? DJ.jourLong(DJ.auj()) : DJ.jourCourt(DJ.auj()),
        l.length ? `${DJ.pluriel(l.length, 'séance')} · ${DJ.duree(min)}` : 'Pas de séance aujourd’hui'
      ];
    },
    corps: () => {
      // toutes les séances du jour, à égalité et jusqu'au soir : l'appel et le bilan se font souvent en rentrant
      const auj = DJ.auj(),
        jour = duJour(),
        tournois = M.tournois(auj),
        plusTard = M.partout(DJ.plus(auj, 1), DJ.plus(auj, 30)).filter(x => !x.annulee);
      const gauche =
        (jour.length
          ? `<div class="dj-pile-seances">${jour.map(DJ.carteDuJour).join('')}</div>`
          : `<div class="carte">${DJ.etat('agenda', 'Pas de séance aujourd’hui', plusTard.length ? 'Profite de ta journée.' : 'Pose ton premier cours : il apparaîtra ici avec l’appel.', plusTard.length ? '' : `<button class="bouton bouton--principal" type="button" data-a="nouveau">${P('plus')}<span class="bouton__nom">Nouveau cours</span></button>`)}</div>`) +
        (tournois.length
          ? `<h2 class="dj-section">Au club</h2><div class="liste">${tournois.map(DJ.ligneTournoi).join('')}</div>`
          : '') +
        (plusTard.length
          ? `<h2 class="dj-section">Les prochains jours</h2><div class="liste">${plusTard
              .slice(0, 6)
              .map(x => DJ.ligneSeance(x, true))
              .join('')}</div>`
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
          : `<div class="carte">${DJ.etat('cocher', 'Rien en retard', 'Appels et bilans sont à jour.', '', 'reussi')}</div>`) +
        `<h2 class="dj-section">${DJ.maj(DJ.MOIS[d.getMonth()])}</h2>
        <div class="rangee-chiffres dj-chiffres">
          <div class="carte-chiffre"><span class="carte-chiffre__nom">Séances</span><span class="carte-chiffre__valeur">${ce.n}</span><span class="carte-chiffre__detail">${esc(ecart(ce.n, avant.n, ''))}</span></div>
          <div class="carte-chiffre"><span class="carte-chiffre__nom">Heures</span><span class="carte-chiffre__valeur">${Math.round(ce.min / 60)}</span><span class="carte-chiffre__detail">${esc(ecart(Math.round(ce.min / 60), Math.round(avant.min / 60), ' h'))}</span></div>
        </div>`;
      return `<div class="colonnes dj-jour"><div>${gauche}</div><aside>${droite}</aside></div>`;
    }
  };

  /* ---------- gestes ---------- */
  document.addEventListener('choix', async ev => {
    const g = ev.target.closest('[data-choix="presence"]');
    if (!g) return;
    if (g.dataset.club) await D.ouvrirClub(g.dataset.club);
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
    D.modifier(M.coll(x.g), x.g.id, g => {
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
    D.modifier(M.coll(x.g), x.g.id, g => {
      g.cancel = (g.cancel || []).filter(c => c !== x.d);
      if (!g.cancel.length) delete g.cancel;
    });
  };
  DJ.A.bilan = d => DJ.aller('seance', d.id);
})();
