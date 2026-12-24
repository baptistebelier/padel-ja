/* Nouvelle /Buvette — buvette/agenda.js : l'agenda (mes événements, celui du club), un événement, une séance. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    R = window.REGLES,
    esc = BV.esc,
    t = BV.t,
    GENRES = { cours: 'cours', partie: 'jouer', tournoi: 'trophee', event: 'agenda' };
  let jour = '';

  BV.ligneAgenda = x =>
    BV.ligne({
      href: x.href,
      avant: BV.pastilleJour(x.d),
      titre: x.titre,
      detail: [x.d === BV.auj() ? 'Aujourd’hui' : '', x.h, x.detail].filter(Boolean).join(' · ')
    });
  const carte = x => {
    const dedans = `<span class="bv-heure">${esc(x.h || 'Journée')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(x.titre)}</span><span class="ligne__detail">${esc([x.qui && x.qui !== D.moi ? BV.prenom(M.nom(x.qui)) : '', x.dur, x.detail].filter(Boolean).join(' · '))}</span></span>${x.annule ? BV.etiquette('erreur', 'Annulé') : x.moi === 'no' ? BV.etiquette('neutre', 'Absent') : x.moi ? BV.etiquette('reussi', 'Inscrit', 'cocher') : P(GENRES[x.type])}`;
    return x.href
      ? `<a class="ligne bv-agenda-ligne" href="${esc(x.href)}">${dedans}</a>`
      : `<div class="ligne bv-agenda-ligne">${dedans}</div>`;
  };
  const filtre = l => {
    const f = BV.F.agenda || 'tout';
    return f === 'tout' ? l : l.filter(x => (f === 'tournoi' ? x.type === 'tournoi' : x.type === f));
  };
  const titreSemaine = l => {
    const a = BV.lundi(BV.auj());
    if (l === a) return 'Cette semaine';
    if (l === BV.plus(a, 7)) return 'La semaine prochaine';
    return `Du ${BV.date(l).getDate()} ${BV.moisCourt(BV.date(l).getMonth())} au ${BV.date(BV.plus(l, 6)).getDate()} ${BV.moisCourt(BV.date(BV.plus(l, 6)).getMonth())}`;
  };
  const semaine = (l, lignes) =>
    `<div class="bv-semaine">${Array.from({ length: 7 }, (x, i) => BV.plus(l, i))
      .map(
        d =>
          `<section class="bv-semaine__jour"${d === BV.auj() ? ' data-auj' : ''}><h3>${BV.maj(BV.JOURS[BV.date(d).getDay()].slice(0, 3))}. <b>${BV.date(d).getDate()}</b></h3>${lignes
            .filter(x => x.d === d)
            .map(x => {
              const c = `<b>${esc(x.h || 'Journée')}</b><span>${esc(x.titre)}</span>`;
              return x.href
                ? `<a class="bv-creneau" data-type="${x.type}" href="${esc(x.href)}">${c}</a>`
                : `<div class="bv-creneau" data-type="${x.type}">${c}</div>`;
            })
            .join('')}</section>`
      )
      .join('')}</div>`;
  BV.ECRANS.agenda = {
    titre: () => ['Agenda', M.nomClub()],
    outils: () =>
      (M.equipe() ? BV.bouton('Mettre en avant', 'mettreEnAvant', { picto: 'haut' }) : '') +
      BV.bouton('Ajouter à mon agenda', 'icsTout', { picto: 'agenda' }),
    corps: () => {
      const a = BV.auj(),
        tout = BV.F.portee === 'club',
        choisi = jour || a,
        l = BV.lundi(choisi),
        sem = filtre(M.agenda(l, BV.plus(l, 6), tout)),
        tete = `${BV.onglets(
          'portee',
          [
            ['moi', 'Mes événements'],
            ['club', 'Agenda du club']
          ],
          tout ? 'club' : 'moi'
        )}${BV.filtres(
          'agenda',
          [
            ['tout', 'Tout'],
            ['cours', 'Cours'],
            ['partie', 'Parties'],
            ['tournoi', 'Tournois'],
            ['event', 'Événements']
          ],
          BV.F.agenda || 'tout'
        )}`,
        nav = `<div class="bv-semaine-nav"><button class="bouton-picto" type="button" data-a="semaine" data-v="-7" aria-label="Semaine d’avant">${P('gauche')}</button><h2 class="bv-section">${esc(titreSemaine(l))}</h2><button class="bouton-picto" type="button" data-a="semaine" data-v="7" aria-label="Semaine d’après">${P('droite')}</button>${l !== BV.lundi(a) ? BV.bouton('Aujourd’hui', 'semaine', { attr: ' data-v="0"' }) : ''}</div>`,
        vide = BV.etat(
          'agenda',
          tout ? 'Rien de prévu au club' : 'Rien de prévu pour toi',
          tout ? 'Les prochains rendez-vous s’afficheront ici.' : 'Trouve une partie ou un événement du club.',
          tout ? '' : `<a class="bouton bouton--surface" href="#/parties">Voir les parties</a>`
        );
      if (BV.grand()) return tete + nav + semaine(l, sem) + (sem.length ? '' : vide);
      // au téléphone : la bande des jours, puis tout ce qui suit, semaine par semaine
      const bande = `<div class="bv-jours" role="group" aria-label="Jours">${Array.from({ length: 7 }, (x, i) =>
          BV.plus(l, i)
        )
          .map(
            d =>
              `<button class="jour-sem" type="button" data-a="jour" data-d="${d}" aria-pressed="${d === choisi}" aria-label="${esc(BV.jourLong(d))}"${sem.some(x => x.d === d) ? ' data-seance' : ''}><span class="jour-sem__nom">${BV.JOURS[BV.date(d).getDay()].slice(0, 1).toUpperCase()}</span><span class="jour-sem__num">${BV.date(d).getDate()}</span></button>`
          )
          .join('')}</div>`,
        suite = filtre(M.agenda(choisi, BV.plus(choisi, 45), tout)),
        groupes = new Map();
      suite.forEach(x => {
        const k =
          x.d <= BV.plus(l, 6)
            ? BV.quand(x.d)
            : BV.lundi(x.d) === BV.plus(l, 7)
              ? titreSemaine(BV.plus(l, 7))
              : 'En ' + BV.MOIS[BV.date(x.d).getMonth()];
        groupes.set(k, (groupes.get(k) || []).concat(x));
      });
      return (
        tete +
        nav +
        bande +
        (suite.length
          ? [...groupes]
              .map(([k, g]) =>
                BV.section(
                  k,
                  `<div class="liste">${g.map(x => (/^(En |La semaine)/.test(k) ? BV.ligneAgenda(x) : carte(x))).join('')}</div>`
                )
              )
              .join('')
          : vide) +
        `<div class="bv-boutons">${M.equipe() ? BV.bouton('Mettre en avant', 'mettreEnAvant', { picto: 'haut' }) : ''}${BV.bouton('Ajouter à mon agenda', 'icsTout', { picto: 'agenda' })}</div>`
      );
    }
  };
  BV.A.jour = d => {
    jour = d.d;
    BV.redessiner();
  };
  BV.A.semaine = d => {
    jour = +d.v ? BV.plus(jour || BV.auj(), +d.v) : BV.auj();
    BV.redessiner();
  };

  /* ---------- un fichier d'agenda (.ics) ---------- */
  const icsTexte = s =>
    BV.net(s)
      .replace(/([\\,;])/g, '\\$1')
      .replace(/\n/g, '\\n');
  function ics(l, nom) {
    const h = (d, x) =>
        `${d.replace(/-/g, '')}T${String(Math.floor(x / 60) % 24).padStart(2, '0')}${String(x % 60).padStart(2, '0')}00`,
      ev = l
        .filter(x => !x.annule)
        .map((x, i) => {
          const m = BV.minutes(x.h),
            fin = x.fin ? BV.minutes(x.fin) : m + R.durMin(x.dur);
          return [
            'BEGIN:VEVENT',
            `UID:${x.d}-${i}-${D.club}@ram`,
            `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
            ...(x.h
              ? [`DTSTART:${h(x.d, m)}`, `DTEND:${h(x.d, Math.min(fin, 1439))}`]
              : [`DTSTART;VALUE=DATE:${x.d.replace(/-/g, '')}`]),
            `SUMMARY:${icsTexte(x.titre)}`,
            x.detail ? `DESCRIPTION:${icsTexte(x.detail)}` : '',
            x.lieu ? `LOCATION:${icsTexte(x.lieu)}` : '',
            'END:VEVENT'
          ]
            .filter(Boolean)
            .join('\r\n');
        }),
      u = URL.createObjectURL(
        new Blob(
          [['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RAM//Buvette//FR', ...ev, 'END:VCALENDAR'].join('\r\n')],
          { type: 'text/calendar' }
        )
      ),
      a = document.createElement('a');
    a.href = u;
    a.download = nom + '.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  BV.A.icsTout = () => {
    const l = M.agenda(BV.auj(), BV.plus(BV.auj(), 60), false);
    if (!l.length) return BV.dire('Rien à ajouter', 'Tu n’as rien de prévu.', 'info');
    ics(l, 'mon-agenda');
    BV.dire('Fichier prêt', 'Ouvre-le pour l’ajouter à ton agenda.');
  };
  BV.A.icsUn = d => {
    const p = D.get('post', d.id);
    ics(
      [
        {
          d: p.d,
          h: p.h1 || (p.ja || {}).time,
          fin: p.h2,
          dur: '2 h',
          titre: M.titre(p),
          detail: BV.net(p.body),
          lieu: p.place
        }
      ],
      'evenement'
    );
  };
  const itineraire = lieu => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BV.net(lieu))}`;
  BV.itineraire = itineraire;

  /* ---------- un événement ---------- */
  BV.fiche = l =>
    `<dl class="bv-infos carte">${l
      .filter(x => x && x[1])
      .map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${v}</dd></div>`)
      .join('')}</dl>`;
  BV.ECRANS.evenement = {
    parent: 'agenda',
    menu: 'agenda',
    titre: id => [(D.get('post', id) || {}).stage ? 'Stage' : 'Événement', M.nomClub()],
    corps: id => {
      const p = D.get('post', id);
      if (!p)
        return BV.etat(
          'agenda',
          'Événement introuvable',
          'Il a peut-être été retiré.',
          `<a class="bouton bouton--surface" href="#/agenda">Retour à l’agenda</a>`
        );
      const ins = M.inscrits(p),
        att = M.inscrits(p, 'wait'),
        fini = M.finDe(p) < BV.auj(),
        qui = M.mes().filter(k => !fini && p.reg !== 'ext'),
        img = BV.image(p.img);
      return `<div class="bv-deux bv-deux--fiche"><div class="bv-colonne">${img ? `<img class="bv-photo-grande" src="${esc(img)}" alt="">` : ''}<h2 class="bv-grand-titre">${esc(M.titre(p))}</h2><div class="rangee">${p.price ? BV.etiquette('info', BV.net(p.price)) : ''}${+p.cap ? BV.etiquette(M.complet(p) ? 'attention' : 'neutre', M.complet(p) ? 'Complet' : `${BV.pluriel(+p.cap - ins.length, 'place')}`) : ''}${fini ? BV.etiquette('neutre', 'Terminé') : ''}</div>${p.body ? `<p class="t-corps">${BV.texte(p.body)}</p>` : ''}
        ${BV.fiche([
          ['Quand', esc(BV.dateDe(p.d, p.d2, p.h1, p.h2))],
          [
            'Où',
            p.place
              ? `${t(p.place)} <a href="${esc(itineraire(p.place))}" target="_blank" rel="noopener">Itinéraire</a>`
              : ''
          ],
          ['À prévoir', t(p.tenup)],
          ['Paiement', t(p.pay)]
        ])}
        ${qui.map(k => reponse(p, k)).join('')}${p.reg === 'ext' && !fini ? '<p class="t-petit t-second">L’inscription se fait auprès du club.</p>' : ''}
        ${p.vol || M.equipe() ? benevoles(p) : ''}${fini ? '' : BV.bouton('Ajouter à mon agenda', 'icsUn', { id, picto: 'agenda', plein: true })}</div>
        <div class="bv-colonne">${BV.section(`${BV.pluriel(ins.length, 'inscrit')}${att.length ? ` · ${att.length} en attente` : ''}`, ins.length ? BV.liste(ins.map(k => BV.ligne({ href: '#/adherent/' + k, avant: BV.visage(k, 32), titre: M.nom(k), detail: M.niveau(k) }))) : '<p class="t-petit t-second">Personne pour l’instant.</p>')}${BV.section('Commentaires', BV.commentaires(p))}</div></div>`;
    },
    outils: id =>
      `<button class="bouton-picto" type="button" data-a="optionsPub" data-id="${esc(id)}" aria-label="Options">${P('plusdoptions')}</button>`,
    outilsTel: true
  };
  const reponse = (p, k) => {
    const v = (p.myBy || {})[k],
      nom = k === D.moi ? 'Toi' : BV.prenom(M.nom(k)),
      plein = M.complet(p) && v !== 'yes';
    return `<div class="carte bv-reponse">${BV.visage(k, 32)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${v === 'yes' ? 'Inscrit' : v === 'wait' ? 'En liste d’attente' : v === 'maybe' ? 'Peut-être' : 'Pas encore répondu'}</span></span>${v === 'yes' || v === 'wait' ? BV.bouton('Me retirer', 'repondreEvent', { id: p.id, attr: ` data-k="${esc(k)}" data-v=""` }).replace('Me retirer', k === D.moi ? 'Me retirer' : 'Retirer') : BV.bouton(plein ? 'Liste d’attente' : k === D.moi ? 'Je viens' : 'Inscrire', 'repondreEvent', { id: p.id, genre: k === D.moi ? 'principal' : 'surface', attr: ` data-k="${esc(k)}" data-v="${plein ? 'wait' : 'yes'}"` })}</div>`;
  };
  BV.A.repondreEvent = d => {
    M.repondreEvent(d.id, d.k, d.v || null);
    BV.dire(d.v === 'wait' ? 'En liste d’attente' : d.v ? 'Inscription faite' : 'Inscription retirée');
  };
  const benevoles = p => {
    const l = p.vol || [],
      moi = l.includes(D.moi);
    return `<div class="carte bv-reponse">${P('coeur')}<span class="ligne__textes"><span class="ligne__titre">Coup de main</span><span class="ligne__detail">${l.length ? esc(l.map(k => BV.prenom(M.nom(k))).join(', ')) : 'Aider à organiser'}</span></span>${M.equipe() ? BV.bouton(moi ? 'Me retirer' : 'J’aide', 'aider', { id: p.id }) : ''}</div>`;
  };
  BV.A.aider = d =>
    D.modifier('post', d.id, p => {
      const l = p.vol || [];
      p.vol = l.includes(D.moi) ? l.filter(k => k !== D.moi) : l.concat(D.moi);
    });

  /* ---------- une séance : « groupe.date|élève » ---------- */
  BV.lireSeance = id => {
    const [cle, k = D.moi] = String(id).split('|'),
      i = cle.lastIndexOf('.'),
      g = M.groupe(cle.slice(0, i)),
      d = cle.slice(i + 1);
    return g ? M.seances(d, d, k).find(x => x.g.id === g.id) : null;
  };
  BV.ECRANS.seance = {
    parent: 'cours',
    menu: 'cours',
    titre: id => {
      const x = BV.lireSeance(id);
      return [x ? BV.net(x.g.name) || 'Cours' : 'Cours', x ? BV.quand(x.d) : ''];
    },
    corps: id => {
      const x = BV.lireSeance(id);
      if (!x)
        return BV.etat(
          'cours',
          'Séance introuvable',
          'Elle a peut-être été déplacée.',
          `<a class="bouton bouton--surface" href="#/cours">Mes cours</a>`
        );
      const bilan = M.suivi(x.k)
          .filter(s => s.k === 'bilan' && x.s && s.ses === x.s.id)
          .pop(),
        amis = M.membres(x.g).filter(k => k !== x.k && D.get('member', k));
      return `<div class="bv-lecture">${M.aVenir(x) && !x.annulee ? BV.carteSeance(x) : ''}${x.annulee ? BV.etiquette('erreur', 'Séance annulée') : ''}
        ${BV.fiche([
          ['Quand', esc(`${BV.jourLong(x.d)}, ${BV.plage(x.h, x.dur)}`)],
          ['Où', esc(x.lieu)],
          ['Avec', x.coach ? `<a href="#/enseignant/${esc(x.coach)}">${esc(M.nom(x.coach))}</a>` : ''],
          ['Thème', t((x.s || {}).theme)]
        ])}
        ${bilan ? BV.section('Bilan', `<p class="carte t-corps">${BV.texte(bilan.txt)}</p>`) : ''}
        ${BV.section('Le groupe', BV.liste(amis.map(k => BV.ligne({ href: '#/adherent/' + k, avant: BV.visage(k, 32), titre: M.nom(k), fin: M.reponse(x.g, x.d, k) === 'no' ? BV.etiquette('neutre', 'Absent') : M.reponse(x.g, x.d, k) ? BV.etiquette('reussi', 'Vient') : '' }))))}</div>`;
    }
  };
  BV.A.prevenirAbsence = d => {
    const x = BV.lireSeance(d.id + '|' + d.k);
    if (!x) return;
    BV.feuille('Prévenir d’une absence', {
      nom: 'absence',
      id: d.id + '|' + d.k,
      bouton: 'Prévenir',
      sous: `${BV.net(x.g.name)} · ${BV.quand(x.d)} à ${x.h}`,
      corps: `${BV.champ('motif', 'Un mot pour l’enseignant (facultatif)', '', { long: true, lignes: 2, max: 300 })}<p class="t-petit t-second">${esc(M.nom(x.coach))} voit l’absence tout de suite.</p>`
    });
  };
  BV.envoi('absence', (v, f) => {
    const x = BV.lireSeance(f.dataset.id);
    M.repondre(x.g, x.d, x.k, 'no');
    // le mot part dans la conversation avec l'enseignant, si elle est ouverte
    if (v.motif && M.suivi(x.k).some(s => !M.estMien(s.by)))
      BV.ecrireSuivi(x.k, `Absence du ${BV.jourLong(x.d).toLowerCase()} : ${v.motif}`);
    BV.dire('Absence notée', 'Ton enseignant est prévenu.');
  });
})();
