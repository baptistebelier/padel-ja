/* Nouvelle /Buvette — buvette/fil.js : l'Accueil (« Pour toi » et le mur du club) et une publication ouverte. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    t = BV.t,
    id_ = encodeURIComponent;
  let montrees = 12;

  /* ---------- Pour toi : ce qui attend une réponse de ma part ---------- */
  const deux = (oui, non, a, donnees, reponse, texteOui) =>
    reponse
      ? `<div class="bv-fonce__reponse"><span class="t-corps-fort">${P(reponse === 'no' ? 'fermer' : 'cocher')}${esc(reponse === 'no' ? 'Tu seras absent' : texteOui)}</span><button class="bv-sur-fonce" type="button" data-a="${a}" ${donnees} data-v="">Changer</button></div>`
      : `<div class="bv-fonce__actions"><button class="bv-sur-fonce bv-sur-fonce--oui" type="button" data-a="${a}" ${donnees} data-v="ok">${oui}</button><button class="bv-sur-fonce" type="button" data-a="${a}" ${donnees} data-v="no">${non}</button></div>`;
  const pour = k => (k === D.moi ? '' : ' de ' + BV.prenom(M.nom(k)));
  BV.carteSeance = x => {
    const r = M.reponse(x.g, x.d, x.k);
    return `<article class="bv-fonce"><a class="bv-fonce__corps" href="#/seance/${id_(x.id + '|' + x.k)}"><span class="bv-fonce__sur">${esc(x.k === D.moi ? 'Ton prochain cours' : 'Le prochain cours' + pour(x.k))}</span><span class="bv-fonce__quand">${esc(BV.quand(x.d))} · ${esc(x.h)}</span><span class="bv-fonce__nom">${t(x.g.name || 'Cours')}</span><span class="bv-fonce__detail">${esc([M.nom(x.coach), x.lieu].filter(Boolean).join(' · '))}</span></a>${x.g.coach === D.moi && x.k === D.moi ? '' : deux(x.k === D.moi ? 'Je viens' : 'Présent', 'Absent', 'presence', `data-id="${esc(x.id)}" data-k="${esc(x.k)}"`, r, x.k === D.moi ? 'Tu viens' : BV.prenom(M.nom(x.k)) + ' vient')}</article>`;
  };
  const carteConvocation = ({ r, k }) => {
    const v = (r.conv || {})[k];
    return `<article class="bv-fonce"><a class="bv-fonce__corps" href="#/rencontre/${esc(r.id)}"><span class="bv-fonce__sur">Convocation${esc(pour(k))}</span><span class="bv-fonce__quand">${esc(BV.quand(r.d))} · ${esc(r.h || '')}</span><span class="bv-fonce__nom">Contre ${t(r.opp)}</span><span class="bv-fonce__detail">${esc(M.nomEquipe(r.tid))} · ${(r.lineup || {})[k] === 'R' ? 'Remplaçant' : 'Titulaire'}</span></a>${deux('Dispo', 'Pas dispo', 'convocation', `data-id="${esc(r.id)}" data-k="${esc(k)}"`, v === 'wait' ? '' : v, 'Tu es dispo')}</article>`;
  };
  M.convocations = () => {
    const a = BV.auj();
    return M.rencontres()
      .filter(r => r.d >= a && r.st !== 'done')
      .flatMap(r =>
        M.mes()
          .filter(k => (r.lineup || {})[k] || (r.conv || {})[k] === 'wait')
          .map(k => ({ r, k }))
      );
  };
  const pourToi = () => {
    const vus = new Set(),
      cours = M.prochaines().filter(x => !vus.has(x.k) && vus.add(x.k));
    return M.convocations().slice(0, 2).map(carteConvocation).concat(cours.slice(0, 3).map(BV.carteSeance));
  };
  /* ce qui arrive bientôt et où je suis inscrit */
  const bientot = () => {
    const a = BV.auj(),
      l = M.agenda(a, BV.plus(a, 30), false).filter(x => x.type !== 'cours' || x.seance == null);
    return BV.liste(l.slice(0, 4).map(BV.ligneAgenda));
  };
  const saluer = () => 'Salut' + (D.moi ? ' ' + BV.prenom(M.nom(D.moi)) : '');

  /* ---------- une publication dans le fil ---------- */
  const photo = (u, ou, alt = '') =>
    BV.image(u)
      ? `<button class="bv-photo" type="button" data-a="voirPhoto" data-src="${esc(BV.image(u))}" aria-label="Agrandir la photo"><img src="${esc(BV.image(u))}" alt="${esc(alt)}" loading="lazy"></button>`
      : '';
  const video = u => {
    const x = BV.net(u);
    if (!x) return '';
    if (/\.(mp4|mov|webm)(\?|$)/i.test(x) && BV.lienSur(x))
      return `<video class="bv-photo" src="${esc(x)}" controls preload="metadata" playsinline></video>`;
    return BV.lienSur(x)
      ? `<a class="bouton bouton--surface" href="${esc(BV.lienSur(x))}" target="_blank" rel="noopener">${P('jouer')}<span class="bouton__nom">Voir la vidéo</span></a>`
      : '';
  };
  BV.video = video;
  const images = p => [].concat(p.imgs || [], p.img || []).filter((x, i, l) => x && l.indexOf(x) === i);
  const quand = (d, h) =>
    d
      ? `<span class="bv-pub__date">${BV.pastilleJour(d)}<span><b>${esc(BV.quand(d))}</b>${h ? `<span>${h}</span>` : ''}</span></span>`
      : '';

  /* la partie propre à chaque sorte de publication */
  const partie = p => {
    const y = p.play || {},
      dans = (y.in || []).filter(M.estMien)[0],
      attend = (y.wait || []).includes(D.moi),
      reste = M.reste(p),
      passee = y.d && y.d < BV.auj();
    return `${quand(y.d, esc([y.time, y.dur].filter(Boolean).join(' · ')))}<p class="t-petit t-second">${esc([y.sport, y.fmt, M.niveauPartie(y)].filter(Boolean).join(' · '))}</p>
      <div class="bv-pub__qui">${BV.visages([p.by, ...(y.in || [])])}<span class="t-petit-fort">${passee ? 'Partie passée' : reste ? `Il manque ${BV.pluriel(reste, 'joueur')}` : 'Partie complète'}</span></div>
      ${passee || p.by === D.moi ? '' : dans ? BV.bouton('Tu joues · Me retirer', 'jouer', { id: p.id, picto: 'cocher', plein: true, attr: ' data-v=""' }) : reste ? BV.bouton('Je joue', 'jouer', { id: p.id, plein: true, attr: ' data-v="ok"' }) : BV.bouton(attend ? 'En attente · Me retirer' : 'Me mettre en attente', 'jouer', { id: p.id, plein: true, attr: ` data-v="${attend ? '' : 'wait'}"` })}`;
  };
  const evenement = p => {
    const n = M.inscrits(p),
      moi = (p.myBy || {})[D.moi],
      fini = M.finDe(p) < BV.auj();
    return `${quand(p.d, esc([p.d2 && p.d2 !== p.d ? 'jusqu’au ' + BV.jourCourt(p.d2).toLowerCase() : '', p.h1 ? p.h1 + (p.h2 ? ' – ' + p.h2 : '') : ''].filter(Boolean).join(' · ')))}
      ${p.place ? `<p class="t-petit t-second">${t(p.place)}</p>` : ''}
      ${n.length ? `<div class="bv-pub__qui">${BV.visages(n)}<span class="t-petit-fort">${BV.pluriel(n.length, 'inscrit')}${+p.cap ? ' sur ' + +p.cap : ''}</span></div>` : ''}
      ${fini ? '' : p.reg === 'ext' ? '' : moi === 'yes' ? BV.etiquette('reussi', 'Tu viens', 'cocher') : BV.bouton(M.complet(p) ? 'Complet · Voir' : 'Je viens', M.complet(p) ? 'ouvrirPub' : 'venir', { id: p.id, plein: true })}`;
  };
  const sondage = p => {
    const v = Object.values(p.myBy || {}),
      moi = (p.myBy || {})[D.moi],
      clos = p.close && p.close < BV.auj(),
      vote = moi != null || clos,
      total = v.length || 1;
    return `<div class="bv-votes" role="group" aria-label="Réponses">${(p.opts || [])
      .map((o, i) => {
        const n = v.filter(x => +x === i).length;
        return `<button class="bv-vote" type="button" data-a="voter" data-id="${esc(p.id)}" data-v="${i}" aria-pressed="${+moi === i && moi != null}"${clos ? ' disabled' : ''}>${vote ? `<i style="width:${Math.round((100 * n) / total)}%"></i>` : ''}<span>${t(Array.isArray(o) ? o[0] : o)}</span>${vote ? `<b>${Math.round((100 * n) / total)} %</b>` : ''}</button>`;
      })
      .join(
        ''
      )}</div><p class="t-petit t-second">${BV.pluriel(v.length, 'vote')}${clos ? ' · vote terminé' : p.close ? ' · jusqu’au ' + esc(BV.jourCourt(p.close).toLowerCase()) : ''}</p>`;
  };
  const resultat = p => {
    const r = p.res || {};
    return `<div class="bv-score"><span class="bv-score__sets">${t(r.sc)}</span>${r.perf ? BV.etiquette('reussi', 'Perf', 'etoile') : ''}</div><p class="t-petit t-second">${r.opp ? 'Contre ' + t(r.opp) + (r.or ? ` (${t(r.or)})` : '') : ''}${r.ctx ? ' · ' + t(r.ctx) : ''}</p>`;
  };
  const collectif = p => {
    const nv = p.nv,
      n = M.fiche(D.moi)[nv.sport === 'Tennis' ? 'r' : 'pl'],
      rang = x => (nv.sport === 'Tennis' ? window.REGLES.RANKS.indexOf(x) : +x),
      pourMoi = tr => rang(n) >= rang(tr.lo) && rang(n) <= rang(tr.hi),
      tiers = nv.tiers.filter(tr => M.equipe() || p.by === D.moi || pourMoi(tr)),
      dates = nv.dates.filter(d => d >= BV.auj());
    return `<p class="t-petit t-second">${esc([nv.sport, nv.time, nv.dur, BV.net(nv.place)].filter(Boolean).join(' · '))}${nv.price ? ' · ' + t(nv.price) : ''}</p>${
      tiers.length
        ? dates
            .map(d =>
              tiers
                .map(tr => {
                  const cle = d + '|' + tr.id,
                    ins = (nv.ins || {})[cle] || [],
                    dedans = ins.includes(D.moi),
                    max = Math.max(+tr.places || 0, +tr.max || 0);
                  return `<div class="bv-tranche">${BV.pastilleJour(d)}<span class="ligne__textes"><span class="ligne__titre">${t(tr.nom) || `Niveau ${esc(tr.lo)} à ${esc(tr.hi)}`}</span><span class="ligne__detail">${ins.length >= tr.places ? 'Confirmé · ' : ''}${ins.length} sur ${max || '∞'}</span></span>${pourMoi(tr) || dedans ? BV.bouton(dedans ? 'Inscrit' : 'M’inscrire', 'tranche', { id: p.id, picto: dedans ? 'cocher' : '', attr: ` data-cle="${esc(cle)}"` }) : ''}</div>`;
                })
                .join('')
            )
            .join('')
        : `<p class="t-petit">${n == null ? 'Indique ton niveau dans Moi, Mon jeu, pour voir ta place.' : 'Cette fois, ce n’est pas ton niveau.'}</p>`
    }`;
  };
  const partenaires = p =>
    BV.liste(
      (p.partners || [])
        .map(i => D.get('partner', i))
        .filter(Boolean)
        .map(x =>
          BV.ligne({
            avant: x.logo ? `<img class="bv-logo-partenaire" src="${esc(BV.image(x.logo))}" alt="">` : '',
            picto: 'etoile',
            titre: BV.net(x.name),
            detail: BV.net(x.desc),
            href: BV.lienSur(x.url)
          })
        )
    );
  const CORPS = {
    play: partie,
    event: p => (p.trn ? tournoi(p) : evenement(p)),
    poll: sondage,
    perf: resultat,
    niveaux: collectif,
    ad: partenaires,
    jatour: p => tournoi(p),
    jaint: p => tournoi(p),
    promo: p => BV.evenementsPromus(p),
    cta: p =>
      BV.lienSur(p.url)
        ? `<a class="bouton bouton--surface bouton--plein" href="${esc(BV.lienSur(p.url))}" target="_blank" rel="noopener">${P('lien')}<span class="bouton__nom">${t(p.label) || 'Ouvrir'}</span></a>`
        : '',
    journal: p =>
      `<a class="bouton bouton--surface" href="#/actu/${esc(p.art)}"><span class="bouton__nom">Lire l’actu</span></a>`,
    comm: p =>
      `<a class="bouton bouton--surface" href="#/commission/${esc(p.comm)}"><span class="bouton__nom">Voir la commission</span></a>`,
    match: p =>
      `<a class="bouton bouton--surface" href="#/rencontre/${esc(p.rec || p.match)}"><span class="bouton__nom">Voir la rencontre</span></a>`,
    result: p =>
      `<a class="bouton bouton--surface" href="#/rencontre/${esc(p.rec || p.match)}"><span class="bouton__nom">Voir la rencontre</span></a>`
  };
  const tournoi = p =>
    `${quand(p.d, esc((p.ja || {}).time || p.h1 || ''))}<a class="bouton bouton--surface bouton--plein" href="#/tournoi/${esc(p.id)}"><span class="bouton__nom">Voir le tournoi</span></a>`;
  const texteDe = p =>
    p.kind === 'niveaux' ? p.nv.body : p.kind === 'journal' ? (D.get('art', p.art) || {}).lead : p.body;

  BV.publication = (p, ouverte) => {
    const k = M.auteur(p),
      [picto, sorte] = M.sorte(p),
      titre = M.titre(p),
      n = M.commentaires(p.id).length,
      aime = M.aime(p),
      nl = (p.likers || []).length,
      txt = texteDe(p),
      membre = k !== 'club';
    return `<article class="bv-pub carte" data-pub="${esc(p.id)}">
      <header class="bv-pub__tete">${membre ? `<a class="bv-pub__auteur" href="#/adherent/${esc(k)}">` : '<span class="bv-pub__auteur">'}${BV.visage(k)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}</span><span class="ligne__detail">${esc(BV.depuis(p.at))}${p.pin ? ' · Épinglé' : ''}</span></span>${membre ? '</a>' : '</span>'}<button class="bouton-picto bouton-picto--plat" type="button" data-a="optionsPub" data-id="${esc(p.id)}" aria-label="Options de la publication">${P('plusdoptions')}</button></header>
      <div class="bv-pub__corps">${sorte === 'Message' || (p.kind === 'annonce' && !titre) ? '' : `<span class="bv-pub__sorte">${P(picto)}${esc(sorte)}</span>`}${titre ? `<h3 class="t-carte">${ouverte ? esc(titre) : `<a href="${lienPub(p)}">${esc(titre)}</a>`}</h3>` : ''}
      ${txt ? `<p class="bv-pub__texte${ouverte ? '' : ' bv-pub__texte--court'}">${BV.texte(txt)}</p>` : ''}
      ${images(p)
        .slice(0, ouverte ? 10 : 1)
        .map(u => photo(u, '', titre))
        .join('')}${video(p.video || p.vid)}
      ${CORPS[p.kind] ? CORPS[p.kind](p) : ''}</div>
      <footer class="bv-pub__pied"><button class="bv-geste" type="button" data-a="aimer" data-id="${esc(p.id)}" aria-pressed="${aime}" aria-label="${aime ? 'Ne plus aimer' : 'Aimer'}">${P('coeur')}${nl || ''}</button>${ouverte ? `<span class="t-petit t-second">${BV.pluriel(n, 'commentaire')}</span>` : `<a class="bv-geste" href="#/publication/${esc(p.id)}" aria-label="${n ? BV.pluriel(n, 'commentaire') : 'Commenter'}">${P('message')}${n || ''}</a>`}</footer>
    </article>`;
  };
  const lienPub = p =>
    (M.estTournoi(p) ? '#/tournoi/' : p.kind === 'event' ? '#/evenement/' : '#/publication/') + esc(p.id);

  BV.ECRANS.accueil = {
    titre: () => [saluer(), M.nomClub()],
    corps: () => {
      const l = M.mur(),
        moi = pourToi(),
        proche = bientot(),
        suite = l.length > montrees || D.avant,
        fil = l.length
          ? l
              .slice(0, montrees)
              .map(p => BV.publication(p))
              .join('') + (suite ? BV.bouton('Voir plus', 'plusDeFil', { plein: true }) : '')
          : BV.etat(
              'club',
              'Le mur est encore calme',
              'Lance la première publication du club.',
              BV.bouton('Publier', 'publier', { genre: 'principal', picto: 'plus' })
            );
      return `<div class="bv-accueil"><div class="bv-accueil__toi">${BV.estCeToi()}${BV.autresClubs()}${BV.section('Pour toi', moi.join(''))}${BV.section('Bientôt', proche, `<a class="bouton bouton--discret bouton--petit" href="#/agenda">Agenda</a>`)}${!moi.length && !proche ? `<div class="carte pile"><p class="t-corps">Rien ne t’attend pour l’instant.</p><a class="bouton bouton--surface" href="#/parties"><span class="bouton__nom">Trouver une partie</span></a></div>` : ''}</div><div class="bv-accueil__fil">${BV.section('Au club', `<div class="bv-fil">${fil}</div>`)}</div></div>${flottant()}`;
    }
  };
  const flottant = () =>
    `<button class="bouton bouton--principal bv-flottant" type="button" data-a="publier">${P('plus')}<span class="bouton__nom">Publier</span></button>`;
  BV.A.plusDeFil = async () => {
    montrees += 12;
    if (M.mur().length <= montrees && D.avant && D.mode === 'live')
      await D.lireAnciennes().catch(e => BV.dire('Pas de réseau', e.message, 'erreur'));
    BV.redessiner();
  };

  /* ---------- une publication ouverte, ses commentaires ---------- */
  BV.commentaires = p =>
    `<div class="bv-commentaires">${D.plusAnciens['p:' + p.id] ? BV.bouton('Commentaires plus anciens', 'messagesAnciens', { attr: ` data-ref="p:${esc(p.id)}"`, genre: 'discret' }) : ''}${
      M.commentaires(p.id)
        .map(
          m =>
            `<div class="bv-commentaire">${BV.visage(m.by, 32)}<div class="bv-bulle"><span class="t-petit-fort">${esc(M.nom(m.by))}</span><p>${BV.texte(m.x)}</p>${photo(m.img)}</div><span class="t-petit t-second">${esc(BV.moment(m.at))}</span>${m.by === D.moi || M.equipe() ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="oterMessage" data-id="${esc(m.id)}" aria-label="Supprimer ce commentaire">${P('corbeille')}</button>` : ''}</div>`
        )
        .join('') || '<p class="t-petit t-second">Sois le premier à commenter.</p>'
    }</div>${BV.composer('p:' + p.id, 'Ton commentaire')}`;
  const introuvable = () =>
    BV.etat(
      'recherche',
      'Publication introuvable',
      'Elle a peut-être été retirée.',
      `<a class="bouton bouton--surface" href="#/accueil">Retour à l’accueil</a>`
    );
  BV.ECRANS.publication = {
    parent: 'accueil',
    menu: 'accueil',
    titre: id => [D.get('post', id) ? M.sorte(D.get('post', id))[1] : 'Publication', M.nomClub()],
    corps: id => {
      const p = D.get('post', id);
      return p
        ? `<div class="bv-lecture">${BV.publication(p, true)}${BV.section('Commentaires', BV.commentaires(p))}</div>`
        : introuvable();
    }
  };

  /* ---------- gestes ---------- */
  BV.A.presence = d => {
    const i = d.id.lastIndexOf('.'),
      g = M.groupe(d.id.slice(0, i)),
      jour = d.id.slice(i + 1);
    if (!g) return;
    if (d.v === 'no') return BV.A.prevenirAbsence(d);
    M.repondre(g, jour, d.k, d.v);
    if (d.v) BV.dire('C’est noté', 'Ton enseignant le voit tout de suite.');
  };
  BV.A.convocation = d => {
    M.ecrireConv(d.id, d.k, d.v || 'wait');
    if (d.v) BV.dire('Réponse envoyée', 'Le capitaine est prévenu.');
  };
  BV.A.aimer = d => M.aimer(d.id);
  BV.A.voter = d => M.repondreEvent(d.id, D.moi, +d.v);
  BV.A.ouvrirPub = d => {
    const p = D.get('post', d.id);
    if (p) location.hash = lienPub(p);
  };
  BV.A.jouer = d =>
    D.modifier('post', d.id, p => {
      const y = p.play,
        sans = l => (l || []).filter(k => k !== D.moi);
      y.in = sans(y.in);
      y.wait = sans(y.wait);
      if (d.v === 'ok') y.in.push(D.moi);
      if (d.v === 'wait') y.wait.push(D.moi);
    });
  BV.A.venir = d => {
    M.repondreEvent(d.id, D.moi, 'yes');
    BV.dire('Tu es inscrit', 'L’événement est dans ton agenda.');
  };
  BV.A.tranche = d =>
    D.modifier('post', d.id, p => {
      const nv = p.nv,
        jour = d.cle.split('|')[0];
      nv.ins = nv.ins || {};
      const l = nv.ins[d.cle] || [],
        dedans = l.includes(D.moi);
      nv.ins[d.cle] = dedans ? l.filter(k => k !== D.moi) : l.concat(D.moi);
      nv.at = nv.at || {};
      nv.at[D.moi] = nv.at[D.moi] || {};
      if (dedans) delete nv.at[D.moi][jour];
      else nv.at[D.moi][jour] = Date.now();
    });
  BV.A.voirPhoto = d => BV.panneau('Photo', `<img class="bv-photo-grande" src="${esc(d.src)}" alt="">`);
  BV.A.optionsPub = d => {
    const p = D.get('post', d.id);
    if (!p) return;
    const pr = D.prefs(),
      k = M.auteur(p),
      moi = p.by === D.moi || p.wr === D.moi,
      fav = (pr.favs || []).includes(p.id),
      suivi = (pr.follow || []).includes(k),
      l = (a, picto, titre, attr = '') =>
        BV.ligne({ a, id: p.id, picto, titre, chevron: false, attr: ' data-fermer' + attr });
    BV.panneau(
      'Options',
      BV.liste([
        l('favori', 'etoile', fav ? 'Retirer de mes favoris' : 'Enregistrer dans mes favoris'),
        k !== 'club' && k !== D.moi
          ? BV.ligne({
              a: 'suivre',
              id: k,
              picto: 'joueur',
              titre: `${suivi ? 'Ne plus suivre' : 'Suivre'} ${BV.prenom(M.nom(k))}`,
              chevron: false,
              attr: ' data-fermer'
            })
          : '',
        l('partager', 'partager', 'Partager'),
        M.equipe() ? l('epingler', 'haut', p.pin ? 'Ne plus épingler' : 'Épingler en haut du mur') : '',
        M.equipe() && (M.estTournoi(p) || p.mur === false)
          ? l('promouvoir', 'accueil', p.promo ? 'Retirer du mur' : 'Mettre sur le mur')
          : '',
        (moi || M.equipe()) && ['annonce', 'event'].includes(p.kind) && !p.trn
          ? l('modifierPub', 'crayon', 'Modifier')
          : '',
        moi ? '' : l('masquer', 'oeil', 'Masquer pour moi'),
        moi ? '' : l('signaler', 'attention', 'Signaler au bureau', ' data-danger'),
        (moi || M.bureau()) && !['jatour', 'jaint'].includes(p.kind)
          ? l('supprimerPub', 'corbeille', 'Supprimer', ' data-danger')
          : ''
      ])
    );
  };
  const basculer = (nom, v) =>
    D.garderPref(p => {
      const l = p[nom] || [];
      p[nom] = l.includes(v) ? l.filter(x => x !== v) : l.concat(v);
    });
  BV.basculer = basculer;
  BV.A.favori = d => {
    basculer('favs', d.id);
    BV.dire((D.prefs().favs || []).includes(d.id) ? 'Ajouté à tes favoris' : 'Retiré de tes favoris');
  };
  BV.A.suivre = d => {
    basculer('follow', d.id);
    BV.dire((D.prefs().follow || []).includes(d.id) ? `Tu suis ${M.nom(d.id)}` : `Tu ne suis plus ${M.nom(d.id)}`);
  };
  BV.A.masquer = d => {
    basculer('cachees', d.id);
    BV.dire('Publication masquée', 'Toi seul ne la vois plus.');
    if (BV.S.vue !== 'accueil') BV.aller('accueil');
  };
  BV.A.epingler = d => D.modifier('post', d.id, p => (p.pin ? delete p.pin : (p.pin = true)));
  BV.A.promouvoir = d => D.modifier('post', d.id, p => (p.promo ? delete p.promo : (p.promo = true)));
  BV.A.supprimerPub = async d => {
    if (
      !(await BV.confirmer({
        titre: 'Supprimer cette publication ?',
        texte: 'Ses commentaires disparaissent aussi. On ne peut pas revenir en arrière.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    if (BV.S.id === d.id) BV.aller('accueil');
    D.supprimer('post', d.id);
  };
  BV.A.signaler = d => {
    const p = D.get('post', d.id);
    BV.feuille('Signaler au bureau', {
      nom: 'signaler',
      id: 'post|' + d.id,
      bouton: 'Envoyer',
      corps: `<p class="t-corps t-second">Le bureau du club regarde la publication de ${esc(M.nom(M.auteur(p)))}. Personne d’autre ne sait que tu l’as signalée.</p>${BV.champ('motif', 'Ce qui ne va pas', '', { long: true, max: 400 })}`
    });
  };
  BV.envoi('signaler', (v, f) => {
    const [kind, id] = f.dataset.id.split('|'),
      x = D.get(kind, id) || {};
    D.modifier('report', BV.nouvelId('rp'), r =>
      Object.assign(r, {
        kind,
        author: x.by || 'club',
        by: D.moi,
        excerpt: BV.sur(kind === 'post' ? M.titre(x) || BV.net(x.body) || 'Publication' : BV.net(x.x) || 'Photo').slice(
          0,
          200
        ),
        motif: BV.sur(v.motif),
        at: Date.now(),
        ...(kind === 'post' ? { post: id } : { msg: id, ref: x.ref })
      })
    );
    BV.dire('Signalement envoyé', 'Le bureau va regarder.');
  });
  BV.partager = async (titre, url, texte) => {
    try {
      if (navigator.share) await navigator.share({ title: titre, text: texte, url });
      else {
        await navigator.clipboard.writeText(url);
        BV.dire('Lien copié');
      }
    } catch (e) {
      if (e.name !== 'AbortError') BV.dire('Partage impossible', url, 'erreur');
    }
  };
  BV.A.partager = d => {
    const p = D.get('post', d.id);
    BV.partager(M.titre(p) || M.nomClub(), `${location.origin}${location.pathname}#/post/${id_(d.id)}?club=${D.club}`);
  };
})();
