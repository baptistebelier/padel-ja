/* Nouvelle /Buvette — buvette/agenda.js : l'agenda (mes événements, celui du club), un événement, une séance. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    R = window.REGLES,
    esc = BV.esc,
    t = BV.t;
  let jour = '';

  BV.ligneAgenda = x =>
    BV.ligne({
      href: x.href,
      avant: BV.pastilleJour(x.d),
      titre: x.titre,
      detail: [x.d === BV.auj() ? 'Aujourd’hui' : '', x.h, x.detail].filter(Boolean).join(' · ')
    });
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
  /* sur ordinateur, la semaine entière au-dessus de la liste ; lire(du, au) : l'agenda déjà filtré */
  BV.semaineAgenda = lire => {
    const l = BV.lundi(jour || BV.auj());
    return `<div class="bv-semaine-nav"><button class="bouton-picto" type="button" data-a="semaine" data-v="-7" aria-label="Semaine d’avant">${P('gauche')}</button><h2 class="bv-section">${esc(titreSemaine(l))}</h2><button class="bouton-picto" type="button" data-a="semaine" data-v="7" aria-label="Semaine d’après">${P('droite')}</button>${l !== BV.lundi(BV.auj()) ? BV.bouton('Aujourd’hui', 'semaine', { attr: ' data-v="0"' }) : ''}</div>${semaine(l, lire(l, BV.plus(l, 6)))}`;
  };
  BV.ECRANS.agenda = {
    titre: () => ['Agenda', M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('agenda'),
    corps: () => BV.vue('agenda')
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
    outilsTel: true,
    outils: id => (D.get('post', id) ? BV.boutonAffichage('evenement') + BV.optionsPub(id) : ''),
    corps: id => {
      const p = D.get('post', id);
      if (!p)
        return BV.etat(
          'agenda',
          'Événement introuvable',
          'Il a peut-être été retiré.',
          `<a class="bouton bouton--surface" href="#/agenda">Retour à l’agenda</a>`
        );
      const fini = M.finDe(p) < BV.auj();
      return BV.vue('evenement', {
        p,
        fini,
        ins: M.inscrits(p),
        att: M.inscrits(p, 'wait'),
        qui: M.mes().filter(() => !fini && p.reg !== 'ext')
      });
    }
  };
  BV.A.repondreEvent = d => {
    M.repondreEvent(d.id, d.k, d.v || null);
    BV.dire(d.v === 'wait' ? 'En liste d’attente' : d.v ? 'Inscription faite' : 'Inscription retirée');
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
    outilsTel: true,
    outils: id => (BV.lireSeance(id) ? BV.boutonAffichage('seance') : ''),
    corps: id => {
      const x = BV.lireSeance(id);
      if (!x)
        return BV.etat(
          'cours',
          'Séance introuvable',
          'Elle a peut-être été déplacée.',
          `<a class="bouton bouton--surface" href="#/cours">Mes cours</a>`
        );
      const chan = D.get('chan', x.g.id);
      return BV.vue('seance', {
        x,
        bilan: M.suivi(x.k)
          .filter(s => s.k === 'bilan' && x.s && s.ses === x.s.id)
          .pop(),
        gens: [x.k, ...M.membres(x.g).filter(k => k !== x.k)].filter(
          k => M.membres(x.g).includes(k) && D.get('member', k)
        ),
        ouverte: M.aVenir(x) && !x.annulee && !(x.g.coach === D.moi && x.k === D.moi),
        conv: chan && M.canalOuvert(chan) ? 'c:' + x.g.id : ''
      });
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
