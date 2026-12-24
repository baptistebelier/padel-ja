/* Nouvelle /Buvette — buvette/vues-club.js : les trois affichages du Club, du Bar et de la Vie du club. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    T = window.Tris,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc;

  /* ================= Club ================= */
  /* « 22 h » quand l'horaire du club est simple (un seul créneau, tous les jours) ; sinon rien : on ne devine pas */
  const fermeture = () => {
    const h = BV.net(M.info().house),
      x = h.match(/^\D*(\d{1,2})\s*h\s*(\d{2})?\s*(?:–|-|à)\s*(\d{1,2})\s*h\s*(\d{2})?\D*$/);
    if (!x || /lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|sauf|semaine/i.test(h)) return null;
    const t = new Date(),
      m = t.getHours() * 60 + t.getMinutes(),
      de = x[1] * 60 + +(x[2] || 0),
      a = x[3] * 60 + +(x[4] || 0);
    return a <= de ? null : { ouvert: m >= de && m < a, de: BV.heure(de), a: BV.heure(a) };
  };
  const infos = () => {
    const i = M.info(),
      f = fermeture();
    return {
      quand: f ? (f.ouvert ? `Ouvert jusqu’à ${B.heure(f.a)}` : `Ouvre à ${B.heure(f.de)}`) : M.nomClub(),
      detail:
        [BV.net(i.addr), BV.net(i.courts), BV.net(i.pistes)].filter(Boolean).join(', ') ||
        BV.net(i.house) ||
        'Horaires, tarifs et contact'
    };
  };
  const compte = () => {
    const c = M.convocations().find(({ r, k }) => !['ok', 'no'].includes((r.conv || {})[k])),
      eq = M.mesEquipes()[0],
      r = eq && M.rencontres().find(x => x.tid === eq.id && x.d >= BV.auj() && x.st !== 'done'),
      form = M.formulairesOuverts().length;
    return {
      attend: !!c,
      equipe: {
        href: c ? '#/rencontre/' + c.r.id : '#/equipes',
        picto: 'groupe',
        nom: eq || c ? 'Mon équipe' : 'Équipes',
        detail: c ? `${B.jour(c.r.d)}, dispo ?` : r ? B.jourHeure(r.d, r.h) : BV.pluriel(M.equipes().length, 'équipe')
      },
      parties: M.parties().filter(p => M.reste(p)).length,
      tournois: M.tournois().filter(p => M.etatTournoi(p) !== 'fini').length,
      form,
      idees: M.idees().filter(p => p.st !== 'faite' && p.st !== 'ecartee').length
    };
  };
  const nombre = n => (n ? `<span class="tri-fin"><b>${n}</b></span>` : '');
  const l = (href, picto, titre, detail, fin = '') => BV.ligne({ href, picto, titre, detail, fin });
  const vivre = c => [
    M.active('bar') ? l('#/bar', 'bar', 'Bar et repas', `Tu as ${BV.pluriel(M.solde(), 'point')}`) : '',
    l(
      '#/vie',
      'document',
      'Vie du club',
      c.form ? `${BV.pluriel(c.form, 'questionnaire')} à remplir` : 'Actus et commissions'
    ),
    l('#/idees', 'info', 'Boîte à idées', BV.pluriel(c.idees, 'idée')),
    l('#/adherents', 'joueur', 'Adhérents', BV.pluriel(M.adherents().length, 'adhérent')),
    l('#/enseignants', 'cours', 'Enseignants', BV.pluriel(M.enseignants().length, 'enseignant'))
  ];
  const itineraire = () => {
    const i = M.info();
    return i.addr
      ? `<a class="bv-sur-fonce" href="${esc(BV.itineraire(i.addr))}" target="_blank" rel="noopener">Itinéraire</a>`
      : '';
  };
  V.club = {
    a: () => {
      const c = compte(),
        i = infos();
      return B.page(
        `${B.fonce({ href: '#/leclub', quand: i.quand, detail: i.detail })}${B.bloc('Jouer', [
          l(
            '#/parties',
            'jouer',
            'Parties',
            c.parties ? 'Il manque des joueurs' : 'Proposer ou rejoindre',
            nombre(c.parties)
          ),
          l(
            '#/tournois',
            'trophee',
            'Tournois',
            c.tournois ? 'À venir' : 'Calendrier et résultats',
            nombre(c.tournois)
          ),
          l(c.equipe.href, 'groupe', c.equipe.nom, c.equipe.detail, c.attend ? B.puce('Dispo ?', 'repondre') : '')
        ])}`,
        B.bloc('Vivre au club', vivre(c))
      );
    },
    b: () => {
      const c = compte(),
        i = infos();
      return `<div class="tri repertoire bv-aff__col">${B.fonce({ href: '#/leclub', quand: i.quand, detail: i.detail })}${B.tuiles(
        [
          B.tuile({ ...c.equipe, fonce: c.attend }),
          B.tuile({
            href: '#/parties',
            picto: 'jouer',
            nom: 'Parties',
            detail: c.parties ? BV.pluriel(c.parties, 'ouverte') : 'Proposer la tienne'
          }),
          B.tuile({
            href: '#/tournois',
            picto: 'trophee',
            nom: 'Tournois',
            detail: c.tournois ? `${c.tournois} à venir` : 'Les résultats'
          }),
          M.active('bar') &&
            B.tuile({ href: '#/bar', picto: 'bar', nom: 'Bar', detail: BV.pluriel(M.solde(), 'point') }),
          B.tuile({
            href: '#/vie',
            picto: 'document',
            nom: 'Vie du club',
            detail: c.form ? `${c.form} à remplir` : 'Actus'
          }),
          B.tuile({ href: '#/adherents', picto: 'joueur', nom: 'Adhérents', detail: String(M.adherents().length) }),
          B.tuile({
            href: '#/enseignants',
            picto: 'cours',
            nom: 'Enseignants',
            detail: String(M.enseignants().length)
          }),
          B.tuile({
            href: '#/idees',
            picto: 'info',
            nom: 'Idées',
            detail: c.idees ? BV.pluriel(c.idees, 'idée') : 'Propose la tienne'
          })
        ],
        ' bv-tuiles--large'
      )}</div>`;
    },
    c: () => {
      const f = fermeture(),
        i = M.info(),
        a = BV.auj(),
        vus = new Set(),
        venir = M.agenda(a, BV.plus(a, 45), true)
          .filter(x => ['event', 'tournoi'].includes(x.type) && !vus.has(x.href) && vus.add(x.href))
          .slice(0, 3);
      return B.page(
        `${B.fonce({
          sur: f ? (f.ouvert ? 'Le club est ouvert jusqu’à' : 'Le club ouvre à') : 'Ton club',
          quand: f ? B.heure(f.ouvert ? f.a : f.de).replace(/\u00a0h$/, ' heures') : M.nomClub(),
          detail: i.secr ? 'Secrétariat : ' + BV.net(i.secr) : BV.net(i.house) || BV.net(i.addr),
          suite: `<div class="bv-fonce__actions">${itineraire()}<a class="bv-sur-fonce" href="#/leclub">Tarifs et contact</a></div>`
        })}${B.bloc(
          'À ne pas rater',
          venir.map(x =>
            BV.ligne({
              href: x.href,
              avant: BV.pastilleJour(x.d),
              titre: x.titre,
              detail: [B.heure(x.h), x.detail].filter(Boolean).join(' · ')
            })
          )
        )}`,
        B.groupe(
          'Aller à',
          B.tuiles(
            [
              ['parties', 'jouer', 'Parties'],
              ['tournois', 'trophee', 'Tournois'],
              ['equipes', 'groupe', 'Équipes'],
              ...(M.active('bar') ? [['bar', 'bar', 'Bar']] : []),
              ['vie', 'document', 'Vie du club'],
              ['idees', 'info', 'Idées'],
              ['adherents', 'joueur', 'Adhérents'],
              ['enseignants', 'cours', 'Enseignants']
            ].map(([h, picto, nom]) => B.tuile({ href: '#/' + h, picto, nom })),
            ' bv-tuiles--trois'
          )
        )
      );
    }
  };

  /* ================= Bar ================= o : jours ouverts, moment, produits et commandes déjà triés par bar.js ===== */
  const compteur = (b, o) => {
    const n = o.n[b.id] || 0;
    return `<div class="bv-compte">${n ? `<button class="bouton-picto" type="button" data-a="barMoins" data-id="${esc(b.id)}" aria-label="Un ${BV.t(b.name)} de moins">${P('moins')}</button><b>${n}</b>` : ''}<button class="bouton-picto" type="button" data-a="barPlus" data-id="${esc(b.id)}" aria-label="Un ${BV.t(b.name)} de plus">${P('plus')}</button></div>`;
  };
  const produit = (b, fin) =>
    `<div class="ligne bv-produit">${BV.image(b.img) ? `<img class="bv-produit__photo" src="${esc(BV.image(b.img))}" alt="" loading="lazy">` : ''}<span class="ligne__textes"><span class="ligne__titre">${BV.t(b.name)}</span>${b.desc || !fin ? `<span class="ligne__detail">${BV.t(b.desc)}</span>` : ''}</span><span class="tri-fin"><b>${BV.t(b.price)}</b></span>${fin}</div>`;
  const parSorte = (l, o, fin) =>
    o.sortes
      .concat('')
      .map(c => {
        const x = l.filter(b => (o.sortes.includes(b.cat) ? b.cat : '') === c);
        return B.bloc(
          c ? c + (x.length > 1 ? 's' : '') : 'Autres',
          x.map(b => produit(b, fin(b)))
        );
      })
      .join('');
  const jours = o =>
    `<div class="filtres" role="group" aria-label="Pour quand">${o.jours.map(d => `<button class="filtre" type="button" aria-pressed="${d === o.d}" data-a="jourBar" data-v="${d}">${P('cocher')}${esc(B.jour(d))}</button>`).join('')}</div>`;
  const moment = o => BV.onglets('moment', o.moments, o.moment, 'momentBar');
  const panier = o =>
    o.combien
      ? `<div class="bv-panier bv-aff__col" data-brouillon="bar">${BV.champ('note', 'Une précision (allergie, cuisson…)', '', { max: 140 })}${B.fonce({ sur: 'Ton repas', quand: BV.euros(o.total), nom: `${BV.quand(o.d)}, ${o.moment}`, detail: `${BV.pluriel(o.combien, 'produit')}, tu règles sur place` })}<button class="bouton bouton--principal bouton--plein" type="button" data-a="barReserver"><span class="bouton__nom">Réserver, je paie au bar</span></button></div>`
      : '';
  const limite = o => (o.d ? `<p class="t-petit t-second">${esc(o.limite)}</p>` : '');
  const commander = o =>
    o.jours.length && o.aReserver
      ? `${moment(o)}${parSorte(o.resa, o, b => compteur(b, o)) || '<p class="bv-libre">Rien à réserver pour ce moment.</p>'}${limite(o)}${panier(o)}`
      : '';
  const reserves = o =>
    B.bloc(
      'Réservé',
      o.mes.map(x =>
        BV.ligne({
          avant: BV.pastilleJour(x.date),
          titre: `${x.qty > 1 ? x.qty + ' × ' : ''}${BV.net(x.name)}`,
          detail: [x.moment === 'soir' ? 'Soir' : 'Midi', BV.net(x.note)].filter(Boolean).join(' · '),
          fin:
            x.st === 'servi'
              ? B.puce('Servi', 'oui')
              : o.ouvert(x.date)
                ? BV.bouton('Annuler', 'barAnnuler', { id: x.id })
                : B.puce('Réservé')
        })
      )
    );
  const surPlace = o =>
    o.place.length
      ? B.bloc(
          'Sur place',
          o.place.map(b => produit(b, ''))
        )
      : '';
  V.bar = {
    a: o => B.page(`${o.aReserver ? jours(o) : ''}${commander(o)}`, `${reserves(o)}${surPlace(o)}`),
    b: o => {
      // une idée de repas les jours où je viens déjà au club
      const la = new Map(
        M.agenda(BV.auj(), BV.plus(BV.auj(), 8), false)
          .filter(x => !x.annule && x.moi !== 'no')
          .map(x => [
            x.d,
            /^#\/rencontre\//.test(x.href || '')
              ? 'Après la rencontre'
              : { cours: 'Après ton cours', partie: 'Après ta partie' }[x.type]
          ])
      );
      return B.page(
        `${reserves(o)}${B.bloc(
          'Ajouter un repas',
          o.aReserver
            ? o.jours.map(d =>
                BV.ligne({
                  a: 'jourBar',
                  attr: ` data-v="${d}" data-voir="1" aria-pressed="${o.voir && d === o.d}"`,
                  choisi: o.voir && d === o.d,
                  avant: BV.pastilleJour(d),
                  titre: BV.quand(d),
                  detail: la.get(d) || 'Midi ou soir',
                  chevron: false,
                  fin: la.get(d) ? B.puce('Idée') : ''
                })
              )
            : []
        )}`,
        `${o.voir ? `<div class="bv-commande bv-aff__col"><h2 class="bv-section">${esc(BV.quand(o.d))}</h2>${commander(o)}</div>` : ''}${parSorte(o.voir ? o.place : o.carte, o, () => '')}`
      );
    },
    c: o => {
      const s = M.solde(),
        l = o.carte.filter(b => +b.pts > 0).sort((a, b) => a.pts - b.pts),
        p = l[0];
      return B.page(
        `${B.fonce({
          href: '#/points',
          sur: 'Ton solde',
          quand: BV.pluriel(s, 'point'),
          detail: p
            ? s >= p.pts
              ? `De quoi prendre : ${BV.net(p.name)} (${Math.floor(s / p.pts)} fois)`
              : `Encore ${p.pts - s} pour : ${BV.net(p.name)}`
            : 'À dépenser au bar'
        })}${B.groupe(
          'Échanger',
          B.tuiles(
            l.map(b =>
              B.tuile({
                a: 'bonPrendre',
                attr: `data-id="${esc(b.id)}"`,
                eteinte: s < b.pts,
                sur: BV.pluriel(+b.pts, 'point'),
                nom: BV.net(b.name),
                detail: s < b.pts ? `Encore ${b.pts - s}` : ''
              })
            )
          )
        )}<a class="bouton bouton--surface bouton--plein" href="#/points">${P('etoile')}<span class="bouton__nom">Mes bons</span></a>`,
        `${o.aReserver ? B.groupe('Réserver un repas', jours(o)) : ''}${commander(o)}${reserves(o)}${surPlace(o)}`
      );
    }
  };

  /* ================= Vie du club ================= o : { actus, comms, forms, idees } ================= */
  const quandActu = a => [a.cat, a.date].filter(Boolean).map(BV.net).join(', ');
  const ligneActu = a =>
    BV.ligne({
      href: '#/actu/' + a.id,
      avant: BV.image(a.img)
        ? `<img class="bv-produit__photo" src="${esc(BV.image(a.img))}" alt="" loading="lazy">`
        : '',
      picto: 'document',
      titre: BV.net(a.title),
      detail: quandActu(a)
    });
  const lignesComm = o =>
    o.comms.map(x =>
      BV.ligne({
        href: '#/commission/' + x.id,
        picto: 'groupe',
        titre: BV.net(x.name),
        detail: BV.pluriel((x.mem || []).length, 'membre'),
        fin: (x.mem || []).includes(D.moi) ? B.puce('Tu en es', 'oui') : ''
      })
    );
  const versIdees = o =>
    BV.ligne({
      href: '#/idees',
      picto: 'info',
      titre: 'Boîte à idées',
      detail: o.idees.length ? BV.pluriel(o.idees.length, 'idée') : 'Propose la première'
    });
  const grandForm = f =>
    B.fonce({
      href: '#/formulaire/' + f.id,
      sur: f.fin ? `À remplir avant le ${BV.jourLong(f.fin).toLowerCase()}` : 'À remplir',
      quand: BV.net(f.title),
      detail: BV.pluriel((f.qs || []).length, 'question'),
      suite: `<div class="bv-fonce__actions"><a class="bv-sur-fonce bv-sur-fonce--oui" href="#/formulaire/${esc(f.id)}">Répondre</a></div>`
    });
  const soutien = p => {
    const n = (p.likers || []).length,
      oui = M.aime(p);
    return `<button class="bv-coeur" type="button" data-a="aimer" data-id="${esc(p.id)}" aria-pressed="${oui}" aria-label="${oui ? 'Retirer mon soutien' : 'Soutenir'}, ${BV.pluriel(n, 'soutien')}">${P('coeur')}${n}</button>`;
  };
  V.vie = {
    a: o =>
      B.page(
        `${o.forms[0] ? grandForm(o.forms[0]) : ''}${B.bloc('Aussi à remplir', o.forms.slice(1).map(B.ligneForm))}${B.bloc('Actus', o.actus.map(ligneActu))}`,
        `${B.bloc('Commissions', lignesComm(o))}${B.bloc('Et toi ?', [versIdees(o)])}`
      ),
    b: o => {
      const [a, ...reste] = o.actus;
      return B.page(
        a
          ? B.groupe(
              'À la une',
              `<a class="carte bv-une" href="#/actu/${esc(a.id)}">${BV.image(a.img) ? `<img src="${esc(BV.image(a.img))}" alt="">` : ''}<span class="t-petit t-second">${esc(quandActu(a))}</span><h2>${BV.t(a.title)}</h2>${a.lead ? `<span class="t-corps">${BV.t(a.lead)}</span>` : ''}<span class="bouton bouton--surface"><span class="bouton__nom">Lire la suite</span></span></a>`
            )
          : '',
        `${B.bloc('Aussi', reste.map(ligneActu))}${B.bloc('Participer', o.forms.map(B.ligneForm).concat(versIdees(o)))}${B.bloc('Commissions', lignesComm(o))}`
      );
    },
    c: o => {
      const l = o.idees.slice().sort((a, b) => (b.likers || []).length - (a.likers || []).length),
        max = Math.max(1, ...l.map(p => (p.likers || []).length));
      return B.page(
        `${B.bloc(
          'Les idées du moment',
          l
            .slice(0, 6)
            .map(
              p =>
                `<div class="ligne"><a class="ligne__textes" href="#/idees"><span class="ligne__titre">${BV.t(p.title)}</span><span class="ligne__detail">${esc(BV.nomCourt(M.nom(p.by)))}</span>${T.barre((100 * (p.likers || []).length) / max)}</a>${soutien(p)}</div>`
            )
        )}${BV.bouton('Proposer une idée', 'nouvelleIdee', { genre: 'principal', picto: 'plus', plein: true })}${l.length ? '<a class="bouton bouton--surface bouton--plein" href="#/idees"><span class="bouton__nom">Toutes les idées</span></a>' : ''}`,
        `${B.bloc('À remplir', o.forms.map(B.ligneForm))}${B.bloc('Actus', o.actus.map(ligneActu))}${B.bloc('Commissions', lignesComm(o))}`
      );
    }
  };
})();
