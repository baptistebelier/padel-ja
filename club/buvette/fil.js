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
  /* ma réponse à une séance, sur la carte foncée ; rien pour l'enseignant du cours */
  BV.repondreSeance = x =>
    x.g.coach === D.moi && x.k === D.moi
      ? ''
      : deux(
          x.k === D.moi ? 'Je viens' : 'Présent',
          'Absent',
          'presence',
          `data-id="${esc(x.id)}" data-k="${esc(x.k)}"`,
          M.reponse(x.g, x.d, x.k),
          x.k === D.moi ? 'Tu viens' : BV.prenom(M.nom(x.k)) + ' vient'
        );
  BV.carteSeance = x => {
    return `<article class="bv-fonce"><a class="bv-fonce__corps" href="#/seance/${id_(x.id + '|' + x.k)}"><span class="bv-fonce__sur">${esc((x.k === D.moi ? 'Ton prochain cours' : 'Le prochain cours' + pour(x.k)) + ', ' + BV.B.dans(x.d))}</span><span class="bv-fonce__quand">${esc(BV.maj(BV.JOURS[BV.date(x.d).getDay()]))}, ${esc(BV.B.heure(x.h))}</span><span class="bv-fonce__nom">${t(x.g.name || 'Cours')}</span><span class="bv-fonce__detail">${esc(['Avec ' + M.nom(x.coach), x.lieu].filter(Boolean).join(', '))}</span></a>${BV.repondreSeance(x)}</article>`;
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
  const saluer = () => 'Salut' + (D.moi ? ' ' + BV.prenom(M.nom(D.moi)) : '');

  /* ---------- ce que contient une publication (son dessin est dans mur.js) ---------- */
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
  const texteDe = p =>
    p.kind === 'niveaux' ? p.nv.body : p.kind === 'journal' ? (D.get('art', p.art) || {}).lead : p.body;

  BV.pub = { images, video: p => video(p.video || p.vid), texte: texteDe };
  const lienPub = p =>
    (M.estTournoi(p) ? '#/tournoi/' : p.kind === 'event' ? '#/evenement/' : '#/publication/') + esc(p.id);

  BV.lienPub = lienPub;
  /* le mur : ce qui est montré, la suite, le mur vide (les trois affichages de l'accueil s'en servent) */
  BV.montrees = () => montrees;
  BV.murSuite = () =>
    M.mur().length > montrees || D.avant ? BV.bouton('Voir plus', 'plusDeFil', { plein: true }) : '';
  BV.murVide = () =>
    BV.etat(
      'club',
      'Le mur est encore calme',
      'Lance la première publication du club.',
      BV.bouton('Publier', 'publier', { genre: 'principal', picto: 'plus' })
    );
  BV.murEnFil = titre => {
    const l = M.mur();
    return BV.B.groupe(
      titre,
      l.length
        ? `<div class="bv-fil">${l
            .slice(0, montrees)
            .map(p => BV.publication(p))
            .join('')}${BV.murSuite()}</div>`
        : BV.murVide()
    );
  };
  BV.flottant = () =>
    `<button class="bouton bouton--principal bv-flottant" type="button" data-a="publier">${P('plus')}<span class="bouton__nom">Publier</span></button>`;
  BV.ECRANS.accueil = {
    titre: () => [saluer(), M.nomClub()],
    outilsTel: true,
    outils: () => BV.boutonAffichage('accueil'),
    corps: () => BV.vue('accueil')
  };
  BV.A.plusDeFil = async () => {
    montrees += 12;
    if (M.mur().length <= montrees && D.avant && D.mode === 'live')
      await D.lireAnciennes().catch(e => BV.dire('Pas de réseau', e.message, 'erreur'));
    BV.redessiner();
  };

  /* ---------- une publication ouverte ---------- */
  BV.optionsPub = id =>
    `<button class="bouton-picto" type="button" data-a="optionsPub" data-id="${esc(id)}" aria-label="Options">${P('plusdoptions')}</button>`;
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
    outilsTel: true,
    outils: id => (D.get('post', id) ? BV.boutonAffichage('publication') + BV.optionsPub(id) : ''),
    corps: id => {
      const p = D.get('post', id);
      return p ? BV.vue('publication', p) : introuvable();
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
  /* mettre sur le mur, c'est publier maintenant : l'heure du partage compte, pas celle de la création */
  BV.A.epingler = d => {
    const dejaLa = M.mur().some(p => p.id === d.id);
    D.modifier('post', d.id, p => {
      if (p.pin) return void delete p.pin;
      p.pin = true;
      if (!dejaLa) p.murAt = Date.now();
    });
  };
  BV.A.promouvoir = d => {
    const p = D.get('post', d.id);
    if (!p) return;
    const retire = !!p.promo;
    D.modifier('post', d.id, x => {
      delete x.promo;
      delete x.murAt;
      if (!retire) Object.assign(x, { promo: true, murAt: Date.now() });
    });
    BV.dire(retire ? 'Retiré du mur' : 'Partagé sur le mur', retire ? '' : 'Tout en haut, à l’instant.');
  };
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
