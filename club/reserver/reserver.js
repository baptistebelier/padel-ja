/* Pages publiques de /Dojo (21/12/2026), écrites de zéro — maquettes Figma 52:927, 26:284, 52:994, 52:1040, 52:1148,
   52:1243, 52:1336, 52:1428, 52:1471. Aucun ancien code : le socle et ce fichier, qui parle à /api/public/resa/*.
   Les règles (créneaux libres, droits d'un pack, preuve de l'adresse, 24 h pour annuler) restent au serveur ; la page
   ne fait qu'afficher et envoyer. Sans adresse : démonstration (rien n'est envoyé). */
(function () {
  const S = window.Socle;
  /* L'adresse dit quoi ouvrir. Adresses publiques (celles des e-mails et des liens déjà partagés) :
     /r/<club>/<enseignant>, /reservation/<nom>[/<club>], /r/annuler?…, /i/<club>/<séance>/<jeton>, /i/annuler?…
     Elles deviennent les mêmes paramètres que reserver.html?c=&k=… */
  const q = new URLSearchParams(location.search);
  const morceaux = location.pathname.split('/').filter(Boolean).map(decoder);
  const PROPRE = /^(r|i|reservation)$/.test(morceaux[0] || '');
  const [genre, un, deux, trois] = PROPRE ? morceaux : [];
  if (genre === 'r' && un === 'annuler') q.set('annuler', '');
  else if (genre === 'i' && un === 'annuler') q.set('desinscrire', '');
  else if (genre === 'r') {
    q.set('c', un || '');
    q.set('k', deux || '');
  } else if (genre === 'reservation') {
    q.set('n', un || '');
    if (deux) q.set('club', deux);
  } else if (genre === 'i') {
    q.set('c', un || '');
    q.set('p', deux || '');
    q.set('t', trois || '');
  }
  function decoder(x) {
    try {
      return decodeURIComponent(x);
    } catch (e) {
      return x;
    }
  }
  /* l'adresse d'une page personnalisée, sous la même forme que celle qui est ouverte */
  const adressePerso = (nom, club) =>
    PROPRE
      ? `/reservation/${encodeURIComponent(nom)}${club ? '/' + encodeURIComponent(club) : ''}`
      : `${location.pathname}?n=${encodeURIComponent(nom)}${club ? '&club=' + encodeURIComponent(club) : ''}`;
  const $ = s => document.querySelector(s);
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = (n, c) => S.picto(n, c ? 'picto ' + c : 'picto');
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ];
  const maj = s =>
    String(s || '')
      .charAt(0)
      .toUpperCase() + String(s || '').slice(1);
  const iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dt = s => {
    const [a, m, j] = String(s).split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  };
  const plus = (s, n) => {
    const d = dt(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const jourLong = s => `${maj(JOURS[dt(s).getDay()])} ${dt(s).getDate()} ${MOIS[dt(s).getMonth()]}`;
  const hTxt = m => `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  const durTxt = m => (m % 60 ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m} min`) : `${m / 60} h`);
  const euros = n => (Math.round(+n * 100) / 100).toLocaleString('fr-FR') + ' €';
  const initiales = n =>
    String(n || '?')
      .split(/\s+/)
      .slice(0, 2)
      .map(m => m[0] || '')
      .join('')
      .toUpperCase();
  const prenomDe = n => String(n || '').split(/\s+/)[0];

  async function appel(chemin, corps) {
    let r;
    try {
      r = await fetch('/api/public/resa/' + chemin, {
        method: corps ? 'POST' : 'GET',
        headers: corps ? { 'Content-Type': 'application/json' } : {},
        body: corps ? JSON.stringify(corps) : undefined,
        credentials: 'same-origin'
      });
    } catch (e) {
      throw new Error('Pas de connexion internet : réessaie dans un instant.');
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok)
      throw Object.assign(new Error(d.error || 'Une erreur est survenue : réessaie.'), {
        statut: r.status,
        pris: d.pris
      });
    return d;
  }

  /* ---------- l'état de la page ---------- */
  const E = {
    c: q.get('c') || '',
    k: q.get('k') || '',
    demo: false,
    fin: '', // premier jour pas encore demandé au serveur
    o: null, // { coach, club, photo, formules, packs, abos, jours }
    choix: null, // { type: f|p|a, id, nom, duree, max, ... }
    droit: null, // droit d'une formule déjà prise (Poser mes dates)
    jour: '',
    pris: [], // [{ d, t }]
    moi: null,
    fait: null,
    sem: '', // le lundi de la semaine affichée
    objectifs: new Set()
  };
  const mode = q.has('annuler') ? 'annuler' : q.has('desinscrire') ? 'desinscrire' : q.get('p') ? 'collectif' : 'resa';

  /* ---------- briques ---------- */
  const entete = (titre, sous, retour) =>
    ($('#rs-entete').innerHTML =
      `${retour ? `<button class="bouton-picto" type="button" data-aller="${esc(retour)}" aria-label="Retour">${P('gauche')}</button>` : ''}<div class="entete__titres"><h1 class="entete__titre">${esc(
        titre
      )}</h1>${sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''}</div>`);
  const champ = (nom, libelle, o = {}) =>
    `<label class="champ" data-nom="${nom}"><span class="champ__boite"><span class="champ__contenu">${
      o.long
        ? `<textarea class="champ__saisie" name="${nom}" placeholder=" " rows="3">${esc(o.valeur || '')}</textarea>`
        : `<input class="champ__saisie" name="${nom}" type="${o.type || 'text'}" placeholder=" "${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''} value="${esc(o.valeur || '')}">`
    }<span class="champ__nom">${esc(libelle)}</span></span><span class="champ__etat"></span></span><span class="champ__aide">${esc(o.aide || '')}</span></label>`;
  const bouton = (nom, picto, o = {}) =>
    `<button class="bouton${o.classe ? ' ' + o.classe : ''}" type="${o.type || 'button'}"${o.a ? ` data-a="${o.a}"` : ''}${o.v ? ` data-v="${esc(o.v)}"` : ''}>${
      picto ? P(picto) : ''
    }<span class="bouton__nom">${esc(nom)}</span></button>`;
  const action = c => `<div class="rs-action">${c}</div>`;
  const vide = (picto, titre, texte, plus) =>
    `<div class="rs-vide">${P(picto)}<p class="rs-titre">${esc(titre)}</p><p class="rs-texte">${esc(texte)}</p>${plus || ''}</div>`;
  const fait = (titre, texte) =>
    `<div class="rs-fait"><span class="rs-fait__rond">${P('cocher')}</span><h2 class="rs-titre">${esc(titre)}</h2><p class="rs-texte">${esc(texte)}</p></div>`;
  const page = html => {
    const p = $('#rs-page');
    p.innerHTML = html;
    S.init(p);
    p.focus({ preventScroll: true });
    scrollTo(0, 0);
  };
  const charge = () => page(S.squelette('choix'));
  const erreurChamp = (f, nom, texte) => {
    const c = f.querySelector(`.champ[data-nom="${nom}"]`);
    if (c) {
      S.erreur(c, texte);
      (c.querySelector('input,textarea') || {}).focus?.();
    } else S.message({ etat: 'erreur', titre: texte });
  };

  /* ---------- démonstration ---------- */
  function demo() {
    const auj = iso(new Date());
    return {
      coach: 'Marc Lemoine',
      club: 'Tennis Club des Pins',
      photo: false,
      formules: [
        { id: 'f1', nom: 'Cours individuel 1 h', joueurs: 1, duree: 60, prix: 35, par: 'seance' },
        { id: 'f2', nom: 'Cours individuel 1 h 30', joueurs: 1, duree: 90, prix: 50, par: 'seance' },
        { id: 'f3', nom: 'Cours à deux', joueurs: 2, duree: 60, prix: 25, par: 'personne' },
        { id: 'f4', nom: 'Collectif à 3', joueurs: 3, duree: 60, prix: 20, par: 'personne' },
        { id: 'f5', nom: 'Collectif à 4', joueurs: 4, duree: 60, prix: 16, par: 'personne' }
      ],
      packs: [
        { id: 'p1', nom: 'Pack 5 séances', formule: 'f1', seances: 5, prix: 160, duree: 60, validite: 3 },
        { id: 'p2', nom: 'Pack 10 séances', formule: 'f1', seances: 10, prix: 300, duree: 60, validite: 6 }
      ],
      abos: [
        {
          id: 'a1',
          nom: 'Saison · 6 mois',
          formule: 'f3',
          periode: 'mois',
          engagement: 6,
          prix: 90,
          parMois: 4,
          duree: 60
        },
        {
          id: 'a2',
          nom: 'Saison · 12 mois',
          formule: 'f3',
          periode: 'mois',
          engagement: 12,
          prix: 80,
          parMois: 4,
          duree: 60
        }
      ],
      jours: Array.from({ length: 84 }, (_, i) => {
        const d = plus(auj, i),
          w = dt(d).getDay();
        return {
          d,
          libres:
            w === 0
              ? []
              : w === 6
                ? [{ du: 540, au: 720 }]
                : [
                    { du: 540, au: 660 },
                    { du: 1020, au: 1200 }
                  ]
        };
      })
    };
  }

  /* ---------- réservation : chargement ---------- */
  const PAS = 28; // quatre semaines à la fois, quatre fois au plus
  const encore = () => !E.demo && E.fin && E.fin < plus(iso(new Date()), PAS * 4);
  async function suite() {
    const r = await appel(`creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${E.fin}&n=${PAS}`);
    const connus = new Set(E.o.jours.map(j => j.d));
    const neufs = (r.jours || []).filter(j => !connus.has(j.d));
    E.o.jours = E.o.jours.concat(neufs);
    E.fin = plus(E.fin, PAS);
    return neufs;
  }
  const boutonSuite = () =>
    encore()
      ? bouton('Voir les 4 semaines suivantes', 'droite', { classe: 'bouton--discret rs-large', a: 'suite' })
      : '';
  async function demarrerResa() {
    charge();
    try {
      if (!E.c && q.get('n')) {
        const r = await appel(
          'nom?n=' +
            encodeURIComponent(q.get('n')) +
            (q.get('club') ? '&club=' + encodeURIComponent(q.get('club')) : '')
        );
        if (r.redirect)
          return location.replace(
            adressePerso(decoder(r.redirect.split('/')[2] || ''), decoder(r.redirect.split('/')[3] || '')) +
              location.hash
          );
        if (r.ferme) return ferme();
        if (r.clubs) return choixClub(r.clubs);
        E.c = r.c;
        E.k = r.k;
      }
      if (!E.c) {
        E.demo = true;
        E.o = demo();
      } else {
        E.o = await appel(
          `creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${iso(new Date())}&n=${PAS}`
        );
        E.fin = plus(iso(new Date()), PAS);
        E.moi = await appel(`moi?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}`).catch(() => null);
        reprendreChoix();
      }
    } catch (e) {
      entete('Réserver un cours', '');
      return page(vide('attention', 'Page indisponible', e.message));
    }
    dessiner();
  }
  const ferme = () => {
    entete('Réserver un cours', '');
    page(
      vide(
        'cadenas',
        'Page fermée',
        'Cet enseignant ne prend pas de réservation en ligne pour l’instant. Contacte-le directement.'
      )
    );
  };
  const choixClub = l => {
    entete('Réserver un cours', 'Choisis le club');
    page(
      `<div class="liste">${l
        .map(
          c =>
            `<a class="ligne" href="${esc(adressePerso(q.get('n'), c.slug))}"><span class="avatar">${esc(initiales(c.nom))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(
              c.nom
            )}</span></span>${P('droite', 'ligne__chevron')}</a>`
        )
        .join('')}</div>`
    );
  };

  /* offres proposées : formules, packs, abonnements */
  const C = window.Cours;
  const offres = () => {
    const o = E.o;
    return [
      ...(o.formules || []).map(f => ({
        type: 'f',
        id: f.id,
        nom: f.nom,
        duree: f.duree,
        max: 1,
        joueurs: f.joueurs,
        prix: C.prix(f)
      })),
      ...(o.packs || []).map(p => ({
        type: 'p',
        id: p.id,
        nom: p.nom,
        duree: p.duree,
        max: +p.seances || 1,
        stage: !!p.stage,
        prix: euros(p.prix)
      })),
      ...(o.abos || []).map(a => ({
        type: 'a',
        id: a.id,
        nom: a.nom,
        duree: a.duree,
        max: Math.max(1, +a.parMois || 4),
        prix: `${euros(a.prix)} ${C.parPeriode(a)}`
      }))
    ];
  };
  const photo = () =>
    `<span class="avatar rs-avatar">${
      E.o.photo
        ? `<img src="/api/public/resa/photo?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}" alt="">`
        : esc(initiales(E.o.coach))
    }</span>`;
  const resume = (x, plus = '', lien = '') =>
    `<div class="rs-resume"><span class="ligne__textes"><span class="rs-resume__titre">${esc(x.nom)}</span><span class="rs-resume__detail">${plus || `${esc(durTxt(x.duree || 60))} avec ${esc(prenomDe(E.o.coach))}`}</span></span>${x.prix ? `<span class="rs-resume__prix">${esc(x.prix)}</span>` : ''}${lien ? `<button class="rs-resume__lien" type="button" data-aller="${lien}">Changer</button>` : ''}</div>`;

  /* ---------- semaines ---------- */
  const lundi = d => plus(d, -((dt(d).getDay() + 6) % 7));
  const duJour = d => E.o.jours.find(j => j.d === d);
  const libresLe = (d, x) => {
    const j = duJour(d);
    return j && permis(d) ? creneaux(j, x.duree) : [];
  };
  const parSemaine = () => (E.droit ? E.droit.t === 'abo' : E.choix.type === 'a');
  /* ce que le droit de l'élève autorise déjà : sa date de fin, une séance par semaine */
  const permis = d =>
    !E.droit ||
    ((!E.droit.fin || d <= E.droit.fin) &&
      (E.droit.t !== 'abo' ||
        (d >= E.droit.semaines.du && d <= E.droit.semaines.au && !(E.droit.semaines.prises || []).includes(lundi(d)))));
  const intervalle = a => {
    const b = plus(a, 6),
      m = d => MOIS[dt(d).getMonth()];
    return `${dt(a).getDate()}${m(a) === m(b) ? '' : ' ' + m(a)} au ${dt(b).getDate()} ${m(b)}`;
  };
  const dernier = () => (E.o.jours.length ? E.o.jours[E.o.jours.length - 1].d : iso(new Date()));
  const maxDates = () => (E.droit ? E.droit.reste : E.choix.max || 1);
  const triees = () => E.pris.slice().sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);

  /* ---------- étapes ---------- */
  let ouverte = ''; // la carte déjà ouverte : son terrain ne se rejoue pas à chaque toucher
  const ETAPES = {
    formule() {
      const o = E.o,
        l = offres();
      entete('Réserver un cours', 'Étape 1 sur 3 · ta formule');
      if (!l.length)
        return page(
          vide('cours', 'Aucune formule en ligne', `${prenomDe(o.coach)} n’a pas encore mis de formule en ligne.`)
        );
      if (!E.choix) E.choix = l[0];
      const x = E.choix,
        attr = (type, id) => `data-formule="${type}:${esc(id)}"`,
        fam = x.type + (x.type === 'f' ? Math.min(3, +x.joueurs || 1) : ''),
        neuve = fam !== ouverte;
      ouverte = fam;
      page(
        `${E.demo ? bandeauDemo() : ''}<div class="rs-carte rs-coach">${photo()}<span class="ligne__textes"><span class="ligne__titre">${esc(o.coach)}</span><span class="ligne__detail">${esc(o.club)}</span></span></div>
        ${C.onglets(
          ['f', 'p', 'a'].filter(t => l.some(y => y.type === t)),
          x.type,
          t => `data-formule="${t}:${esc(l.find(y => y.type === t).id)}"`
        )}${
          x.type === 'f'
            ? C.formules(o.formules, x.id, attr, neuve)
            : x.type === 'p'
              ? C.packs(o.packs, o.formules, x.id, attr)
              : C.abos(o.abos, x.id, attr)
        }${bouton('J’ai déjà une formule', 'cadenas', { classe: 'bouton--discret rs-large', a: 'mesFormules' })}${action(
          bouton(
            `${x.type === 'f' ? 'Choisir ma date' : x.type === 'p' ? 'Poser mes dates' : 'Choisir mon jour'}, ${x.prix}`,
            '',
            { classe: 'bouton--principal', a: 'versDates' }
          )
        )}`
      );
    },
    dates() {
      const o = E.o,
        x = E.droit || E.choix,
        max = maxDates(),
        multi = !!E.droit || max > 1,
        n = E.pris.length;
      const ouverts = o.jours.filter(j => libresLe(j.d, x).length);
      if (!E.jour || !libresLe(E.jour, x).length)
        E.jour = (ouverts.find(j => lundi(j.d) === E.sem) || (E.sem ? null : ouverts[0]) || {}).d || '';
      if (!E.sem) E.sem = lundi(E.jour || iso(new Date()));
      entete(
        multi ? 'Mes dates' : 'Ma date',
        E.droit ? E.droit.nom : 'Étape 2 sur 3',
        E.droit ? 'mesFormules' : 'formule'
      );
      if (!ouverts.length)
        return page(
          `${E.droit ? '' : resume(x, '', 'formule')}${vide(
            'agenda',
            'Aucun créneau libre',
            'Reviens dans quelques jours : de nouveaux créneaux s’ouvrent chaque semaine.',
            boutonSuite()
          )}`
        );
      const sept = Array.from({ length: 7 }, (_, i) => {
          const d = plus(E.sem, i);
          return { d, n: libresLe(d, x).length };
        }),
        haut = Math.max(1, ...sept.map(s => s.n)),
        hs = E.jour ? libresLe(E.jour, x) : [],
        choisi = t => E.pris.some(p => p.d === E.jour && p.t === t),
        glisse = E.semaineDessinee !== E.sem;
      E.semaineDessinee = E.sem;
      const moments = [
        ['Matin', t => t < 720],
        ['Après-midi', t => t >= 720 && t < 1080],
        ['Soir', t => t >= 1080]
      ];
      const premier = E.pris[0],
        total = E.droit ? E.droit.total || 0 : max,
        faits = E.droit ? Math.max(0, total - E.droit.reste) : 0,
        dernierPris = triees()[n - 1];
      const frappes = n > (E.frappes || 0);
      E.frappes = n;
      page(
        `${
          multi
            ? `<div class="rs-resume rs-resume--pack"><span class="rs-resume__titre">${esc(x.nom)}</span><span class="rs-resume__detail" aria-live="polite">${total ? `${faits + n} sur ${total}` : `${n} ${n > 1 ? 'dates choisies' : 'date choisie'}`}</span>${total ? C.ronds(total, faits, n) : ''}${E.droit ? '' : '<button class="rs-resume__lien" type="button" data-aller="formule">Changer de formule</button>'}</div>`
            : resume(x, '', 'formule')
        }
        <div class="rs-carte rs-semaine"><div class="rs-semaine__tete"><button class="bouton-picto bouton-picto--plat" type="button" data-a="semaine" data-v="-7" aria-label="Semaine d’avant"${E.sem <= lundi(iso(new Date())) ? ' disabled' : ''}>${P('gauche')}</button><h2 class="rs-semaine__titre" aria-live="polite">${esc(intervalle(E.sem))}</h2><button class="bouton-picto bouton-picto--plat" type="button" data-a="semaine" data-v="7" aria-label="Semaine d’après"${plus(E.sem, 7) <= dernier() || encore() ? '' : ' disabled'}>${P('droite')}</button></div>
        <div class="rs-jours" role="tablist" aria-label="Jour"${glisse ? ' data-neuve' : ''}>${sept
          .map(
            ({ d, n: k }, i) =>
              `<button class="rs-jour" type="button" role="tab" data-jour="${d}" aria-selected="${d === E.jour}"${k ? '' : ' disabled'} aria-label="${esc(jourLong(d))}, ${
                k ? `${k} ${k > 1 ? 'horaires libres' : 'horaire libre'}` : 'complet'
              }"><span class="rs-jour__jauge"><i style="--h:${k ? Math.max(0.18, k / haut).toFixed(2) : 0};--i:${i}"></i></span><span class="rs-jour__nom">${JOURS[dt(d).getDay()].slice(0, 3)}</span><span class="rs-jour__num">${dt(d).getDate()}</span>${E.pris.some(p => p.d === d) ? '<span class="rs-jour__pris"></span>' : ''}</button>`
          )
          .join('')}</div><p class="rs-texte rs-petit">Plus la barre est haute, plus il reste d’horaires.</p></div>
        ${
          E.jour
            ? `<h2 class="rs-section">${esc(jourLong(E.jour))}</h2>${moments
                .map(([nom, ok]) => {
                  const l = hs.filter(ok);
                  return l.length
                    ? `<div class="rs-moment"><h3 class="rs-moment__nom">${nom}</h3><div class="rs-heures">${l
                        .map(
                          t =>
                            `<button class="rs-heure" type="button" data-heure="${t}" aria-pressed="${choisi(t)}">${hTxt(t)}</button>`
                        )
                        .join('')}</div></div>`
                    : '';
                })
                .join('')}`
            : `<p class="rs-texte">Rien de libre cette semaine. Regarde la suivante.</p>`
        }${
          multi && n && n < max && !(E.droit ? E.droit.t === 'stage' : x.stage)
            ? `<button class="ligne rs-repeter" type="button" data-a="repeter">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">Répéter chaque ${JOURS[dt(dernierPris.d).getDay()]}</span><span class="ligne__detail">${max - n > 1 ? `Pose les ${max - n} dates restantes d’un coup, à ${hTxt(dernierPris.t)}` : `Pose la dernière date, à ${hTxt(dernierPris.t)}`}</span></span></button>`
            : ''
        }${
          multi && n
            ? `<h2 class="rs-section">Tes dates</h2><div class="liste">${triees()
                .map(
                  p =>
                    `<button class="ligne" type="button" data-retirer="${p.d}|${p.t}" aria-label="Retirer ${esc(jourLong(p.d))} à ${hTxt(p.t)}"><span class="avatar rs-avatar">${dt(p.d).getDate()}</span><span class="ligne__textes"><span class="ligne__titre">${esc(
                      jourLong(p.d)
                    )}</span><span class="ligne__detail">${hTxt(p.t)}</span></span>${P('fermer', 'ligne__chevron')}</button>`
                )
                .join(
                  ''
                )}</div>${max > n ? '<p class="rs-texte rs-petit">Tu poseras les autres plus tard si tu préfères.</p>' : ''}`
            : `<p class="rs-texte rs-petit">Annulation gratuite jusqu’à 24 h avant le cours.</p>`
        }${action(
          bouton(
            !n
              ? multi
                ? 'Choisis tes dates'
                : 'Choisis un horaire'
              : multi
                ? E.droit
                  ? `Réserver ${n} ${n > 1 ? 'séances' : 'séance'}`
                  : `Continuer avec ${n} ${n > 1 ? 'dates' : 'date'}`
                : `Choisir ${JOURS[dt(premier.d).getDay()]} à ${hTxt(premier.t)}`,
            '',
            { classe: 'bouton--principal', a: n ? (E.droit ? 'poser' : 'versInfos') : '' }
          )
        )}`
      );
      const b = $('.rs-action .bouton');
      if (b && !n) b.disabled = true;
      if (frappes)
        $('#rs-page')
          .querySelectorAll('.co-rond[data-neuf]')
          .forEach((r, i, l) => i === l.length - 1 && r.setAttribute('data-frappe', ''));
    },
    infos() {
      const x = E.choix,
        o = E.o,
        f = (E.moi && E.moi.fiches) || [],
        f0 = f[0] || {};
      const [pre, ...reste] = String(f0.nom || (E.moi && E.moi.nom) || '').split(' ');
      const t = triees(),
        quand =
          t.length === 1
            ? `${jourLong(t[0].d)} à ${hTxt(t[0].t)}`
            : `${t.length} séances, dès le ${jourLong(t[0].d).toLowerCase()}`;
      entete('Mes coordonnées', 'Étape 3 sur 3', 'dates');
      const tete = resume(x, esc(quand), 'dates');
      if (E.moi && E.moi.membre && o.buvette && !E.formulaire)
        return page(
          `${tete}<div class="rs-carte rs-membre"><p class="rs-titre rs-gauche">Salut ${esc(prenomDe(E.moi.nom) || 'toi')}</p><p class="rs-texte">Tu es membre de ${esc(o.club)} : pas de formulaire à remplir. Ton choix te suit dans /Buvette, il reste à confirmer.</p></div>${bouton('Réserver ici sans /Buvette', '', { classe: 'bouton--discret rs-large', a: 'formulaire' })}${action(
            `<a class="bouton bouton--principal" href="${esc(versBuvette())}"><span class="bouton__nom">Continuer dans /Buvette</span></a>`
          )}`
        );
      page(
        `<form class="rs-champs" id="f" novalidate>${tete}${
          !E.demo && !(E.moi && E.moi.connecte)
            ? `<a class="ligne rs-repeter" href="/acces.html?app=buvette&retour=${encodeURIComponent(location.pathname + location.search)}" data-garder>${P('joueur')}<span class="ligne__textes"><span class="ligne__titre">Membre du club ?</span><span class="ligne__detail">Connecte-toi, tout se remplit seul.</span></span>${P('droite', 'ligne__chevron')}</a>`
            : ''
        }${
          f.length > 1
            ? `<label class="champ"><span class="champ__boite"><span class="champ__contenu"><select class="champ__saisie" name="fiche">${f
                .map(y => `<option value="${esc(y.id)}">${esc(y.nom)}</option>`)
                .join('')}</select><span class="champ__nom">Pour qui</span></span></span></label>`
            : ''
        }<div class="rs-deux">${champ('prenom', 'Prénom', { auto: 'given-name', valeur: pre })}${champ('nom', 'Nom', { auto: 'family-name', valeur: reste.join(' ') })}</div>${champ(
          'email',
          'E-mail',
          {
            type: 'email',
            auto: 'email',
            mode: 'email',
            valeur: (E.moi && E.moi.verifie && E.moi.email) || '',
            aide: 'Le lien pour annuler arrive à cette adresse.'
          }
        )}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel', valeur: f0.tel || '' })}<fieldset class="rs-objectif"><legend class="rs-section">Ton objectif</legend><div class="rs-puces">${[
          'Débuter',
          'Volée',
          'Service',
          'Tactique',
          'Préparer un tournoi',
          'Reprendre'
        ]
          .map(
            b =>
              `<button class="rs-puce" type="button" data-objectif="${b}" aria-pressed="${E.objectifs.has(b)}">${b}</button>`
          )
          .join('')}</div></fieldset>${champ('objectif', `Un mot pour ${prenomDe(o.coach)} (facultatif)`, {
          long: true,
          aide: 'Ton niveau, une blessure à signaler…'
        })}<input type="text" name="site" tabindex="-1" autocomplete="off" class="rs-cache" aria-hidden="true"><label class="case"><input type="checkbox" name="accord">J’accepte que ${esc(
          prenomDe(o.coach)
        )} garde ces informations pour mes cours, et l’annulation jusqu’à 24 h avant.</label>${action(bouton('Réserver', '', { classe: 'bouton--principal', type: 'submit' }))}<p class="rs-texte rs-petit rs-centre">Tu règles avec ${esc(prenomDe(o.coach))}, rien n’est débité ici.</p></form>`
      );
      $('#f').addEventListener('submit', reserver);
    },
    reserve() {
      const r = E.fait,
        o = E.o,
        x = E.choix,
        plusieurs = r.cours.length > 1,
        premier = r.cours[0],
        court = d =>
          `${JOURS[dt(d).getDay()]} ${dt(d).getDate()} ${['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][dt(d).getMonth()]}`;
      entete('C’est réservé', 'À bientôt sur le terrain');
      page(
        `<article class="rs-billet"><div class="rs-billet__haut"><div class="rs-billet__ligne"><span>${esc(x.nom)}</span><span class="rs-billet__tampon">Réservé</span></div><p class="rs-billet__date">${esc(plusieurs ? `${r.cours.length} séances` : court(premier.d))}</p>${
          plusieurs
            ? `<ul class="rs-billet__dates">${r.cours.map(c => `<li><span>${esc(maj(court(c.d)))}</span><span>${hTxt(c.t)}</span></li>`).join('')}</ul>`
            : `<p class="rs-billet__heure">${hTxt(premier.t)} <small>${esc(durTxt(x.duree || 60))}</small></p>`
        }</div><div class="rs-billet__bas">${photo()}<span class="ligne__textes"><span class="ligne__titre">${esc(o.coach)}</span><span class="rs-billet__detail">${esc(o.club)}</span></span><span class="rs-billet__prix">${esc(x.prix || '')}</span></div></article>
        <p class="rs-texte rs-petit rs-centre">${
          E.demo
            ? 'Démonstration : rien n’a été envoyé.'
            : `Confirmation envoyée à ${esc(r.mail)}, avec le lien pour annuler${plusieurs ? ' chaque séance' : ''}.`
        }</p>
        <div class="rs-deux">${bouton('Agenda', 'agenda', { classe: 'bouton--surface', a: 'agenda' })}${bouton('Partager', 'partager', { classe: 'bouton--surface', a: 'partager' })}</div>${
          o.buvette && !(E.moi && E.moi.membre)
            ? `<div class="rs-carte"><p class="rs-carte__titre">Ton club est dans /Buvette</p><p class="rs-carte__sous">Tes cours, l’agenda et les joueurs du club au même endroit.</p><a class="bouton bouton--surface" href="${esc(o.buvette)}#/rejoindre"><span class="bouton__nom">Rejoindre ${esc(o.club)}</span></a></div>`
            : ''
        }${bouton('Réserver une autre date', 'plus', { classe: 'bouton--discret rs-large', a: 'autre' })}`
      );
    }
  };
  const bandeauDemo = () =>
    `<div class="bandeau">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Démonstration</span><span class="bandeau__detail">La vraie page s’ouvre avec le lien de l’enseignant. Rien n’est envoyé.</span></span></div>`;

  /* ---------- /Buvette : le choix y continue, sans formulaire ---------- */
  const versBuvette = () =>
    `${E.o.buvette}#/reserver/${encodeURIComponent([E.k, E.choix.type + ':' + E.choix.id, ...triees().map(p => p.d + '@' + p.t)].join('~'))}?club=${encodeURIComponent(E.c)}`;
  /* parti se connecter : le choix attend sur l'appareil, le temps de revenir */
  const cleChoix = () => 'resa-choix|' + E.c + '|' + E.k;
  function garderChoix() {
    try {
      sessionStorage.setItem(cleChoix(), JSON.stringify({ x: E.choix.type + ':' + E.choix.id, pris: E.pris }));
    } catch (e) {
      /* stockage interdit : il choisira de nouveau */
    }
  }
  function reprendreChoix() {
    try {
      const s = JSON.parse(sessionStorage.getItem(cleChoix()) || 'null');
      sessionStorage.removeItem(cleChoix());
      const x = s && offres().find(y => y.type + ':' + y.id === s.x),
        pris = x ? (s.pris || []).filter(p => duJour(p.d) && creneaux(duJour(p.d), x.duree).includes(p.t)) : [];
      if (!pris.length) return;
      Object.assign(E, { choix: x, pris });
      etape = 'infos';
    } catch (e) {
      /* rien à reprendre */
    }
  }
  /* la même heure, semaine après semaine, tant que c'est libre */
  async function repeter() {
    const x = E.droit || E.choix,
      p = triees().pop(),
      max = maxDates();
    let d = p.d,
      passees = 0;
    while (E.pris.length < max) {
      d = plus(d, 7);
      if (E.droit && E.droit.fin && d > E.droit.fin) break;
      if (d > dernier()) {
        if (!encore()) break;
        await suite();
      }
      if (libresLe(d, x).includes(p.t)) E.pris.push({ d, t: p.t });
      else passees++;
    }
    if (passees || E.pris.length < max)
      S.message({
        etat: 'info',
        titre: `${E.pris.length} ${E.pris.length > 1 ? 'dates posées' : 'date posée'}`,
        detail: passees
          ? `${passees} ${passees > 1 ? 'semaines étaient prises' : 'semaine était prise'} à cette heure.`
          : 'Les suivantes ne sont pas encore ouvertes.'
      });
  }
  async function partager() {
    const c = E.fait.cours[0],
      texte = `${E.choix.nom} avec ${prenomDe(E.o.coach)}, ${jourLong(c.d).toLowerCase()} à ${hTxt(c.t)}, ${E.o.club}`;
    try {
      if (navigator.share) return await navigator.share({ text: texte });
      await navigator.clipboard.writeText(texte);
      S.message({ etat: 'reussi', titre: 'Copié' });
    } catch (e) {
      if (e.name !== 'AbortError') S.message({ etat: 'erreur', titre: 'Le partage ne marche pas ici' });
    }
  }

  /* les heures de début possibles d'un jour, toutes les 30 min, pour une séance de cette durée */
  function creneaux(j, duree) {
    const l = [],
      maintenant = new Date(),
      auj = iso(maintenant),
      m = maintenant.getHours() * 60 + maintenant.getMinutes();
    (j.libres || []).forEach(p => {
      for (let t = p.du; t + (duree || 60) <= p.au; t += 30) if (j.d > auj || t > m + 60) l.push(t);
    });
    return l;
  }

  let etape = 'formule';
  function aller(e) {
    etape = e;
    if (e === 'mesFormules') return mesFormules();
    dessiner();
  }
  function dessiner() {
    ETAPES[etape]();
  }

  /* ---------- envoyer la réservation ---------- */
  async function reserver(ev) {
    ev.preventDefault();
    const f = ev.target,
      v = n => (f[n] ? f[n].value.trim() : '');
    f.querySelectorAll('.champ[data-etat="erreur"]').forEach(c => delete c.dataset.etat);
    if (!v('prenom')) return erreurChamp(f, 'prenom', 'Écris ton prénom.');
    if (!v('nom')) return erreurChamp(f, 'nom', 'Écris ton nom.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
      return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
    if (v('tel').replace(/\D/g, '').length < 6) return erreurChamp(f, 'tel', 'Écris ton numéro de téléphone.');
    const objectif = [[...E.objectifs].join(', '), v('objectif')].filter(Boolean).join('. ');
    if (objectif.length < 3) return erreurChamp(f, 'objectif', 'Choisis un objectif ou écris quelques mots.');
    if (!f.accord.checked) return S.message({ etat: 'erreur', titre: 'Coche la case pour accepter les conditions.' });
    const corps = {
      c: E.c,
      k: E.k,
      prenom: v('prenom'),
      nom: v('nom'),
      email: v('email'),
      tel: v('tel'),
      objectif,
      accord: true,
      site: v('site'),
      ...(f.fiche ? { fiche: f.fiche.value } : {})
    };
    const btn = f.querySelector('[type=submit]');
    try {
      await S.occupe(btn, async () => {
        const x = E.choix;
        if (E.demo) E.fait = { mail: corps.email, cours: E.pris.slice() };
        else if (x.type === 'f') {
          const p = E.pris[0];
          const r = await appel('reserver', { ...corps, formule: x.id, type: 'f', d: p.d, t: p.t });
          E.fait = { mail: r.mail, cours: [{ d: r.d, t: p.t, annuler: r.annuler }], dur: r.dur };
        } else {
          const r = await appel('reserver-plusieurs', { ...corps, formule: x.id, type: x.type, creneaux: E.pris });
          E.fait = { mail: r.mail, cours: r.cours, dur: r.dur };
        }
      });
    } catch (e) {
      return refus(e);
    }
    E.pris = [];
    aller('reserve');
  }
  /* un créneau pris entre-temps : retiré des choix, les autres sont gardés */
  function refus(e) {
    if (e.pris) {
      E.pris = E.pris.filter(p => !e.pris.some(x => x.d === p.d && x.t === p.t));
      S.message({ etat: 'erreur', titre: e.message });
      return aller('dates');
    }
    S.message({ etat: 'erreur', titre: e.message });
  }

  /* ---------- fichier d'agenda (.ics), fait sur l'appareil ---------- */
  function agenda() {
    const r = E.fait,
      o = E.o,
      dur = E.choix.duree || 60;
    const f = (d, t) =>
      d.replace(/-/g, '') + 'T' + String(Math.floor(t / 60)).padStart(2, '0') + String(t % 60).padStart(2, '0') + '00';
    const ev = r.cours
      .map(
        (c, i) =>
          `BEGIN:VEVENT\r\nUID:resa-${Date.now()}-${i}@riseandmove\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\r\nDTSTART;TZID=Europe/Paris:${f(c.d, c.t)}\r\nDTEND;TZID=Europe/Paris:${f(
            c.d,
            c.t + dur
          )}\r\nSUMMARY:${E.choix.nom} avec ${prenomDe(o.coach)}\r\nLOCATION:${o.club}\r\n${c.annuler ? `DESCRIPTION:Annuler : ${location.origin}${c.annuler}\r\n` : ''}END:VEVENT`
      )
      .join('\r\n');
    const blob = new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//RAM//Dojo//FR\r\n${ev}\r\nEND:VCALENDAR\r\n`], {
      type: 'text/calendar'
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cours.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- Mes formules (élève connecté, adresse prouvée) ---------- */
  function mesFormules() {
    etape = 'mesFormules';
    const o = E.o,
      m = E.moi;
    entete(
      'Mes formules',
      m && m.verifie ? `${(m.fiches[0] || {}).nom || m.email} · ${m.email}` : `Avec ${prenomDe(o.coach)}`,
      'formule'
    );
    if (E.demo)
      return page(
        vide(
          'cadenas',
          'Mes formules',
          'Dans la vraie page, l’élève reçoit un lien par e-mail pour retrouver ses formules et poser ses dates.'
        )
      );
    if (!m || !m.connecte)
      return (
        page(
          `<form class="rs-champs" id="f" novalidate><p class="rs-texte">Donne l’adresse que ${esc(
            prenomDe(o.coach)
          )} connaît : on t’envoie un lien pour retrouver tes formules et poser tes dates.</p>${champ('email', 'E-mail', { type: 'email', auto: 'email', mode: 'email' })}${action(
            bouton('Recevoir le lien', 'envoyer', { classe: 'bouton--principal', type: 'submit' })
          )}</form>`
        ) || lienParMail()
      );
    if (!m.verifie)
      return page(
        `${vide('cadenas', 'Confirme ton adresse', `Pour voir tes formules, confirme que ${m.email} est bien à toi : un lien part à cette adresse.`)}${action(
          bouton('Recevoir le lien', 'envoyer', { classe: 'bouton--principal', a: 'confirmation' })
        )}`
      );
    const droits = [];
    (m.fiches || []).forEach(f => (f.droits || []).forEach(d => droits.push({ f, d })));
    if (!droits.length)
      return page(
        `${vide('cours', 'Aucune formule en cours', `${prenomDe(o.coach)} n’a pas de pack ni d’abonnement en cours à ton nom.`)}${action(
          bouton('Choisir une formule', 'droite', { classe: 'bouton--principal', a: 'formule' })
        )}`
      );
    const aVenir = droits
      .flatMap(x => (x.d.aVenir || []).map(s => ({ ...s, nom: x.d.nom })))
      .sort((a, b) => a.d.localeCompare(b.d) || String(a.h).localeCompare(String(b.h)));
    page(
      `${droits
        .map(({ f, d }) => {
          const total = d.total || d.faites + (d.aVenir || []).length + d.reste;
          const cases =
            d.t === 'abo'
              ? ''
              : `<div class="rs-cases" aria-hidden="true">${Array.from({ length: Math.min(total, 30) }, (_, i) => `<span class="rs-case${i < d.faites ? ' rs-case--faite' : i < d.faites + (d.aVenir || []).length ? ' rs-case--prevue' : ''}">${i < d.faites ? P('cocher') : ''}</span>`).join('')}</div>`;
          return `<article class="rs-carte rs-droit"><div class="rs-droit__tete"><p class="rs-carte__titre">${esc(d.nom)}</p><p class="rs-droit__reste">${d.reste} ${
            d.reste > 1 ? 'à placer' : 'à placer'
          }</p></div>${cases}<p class="rs-carte__sous">${
            (m.fiches || []).length > 1 ? esc(f.nom) + ' · ' : ''
          }${d.faites} faite${d.faites > 1 ? 's' : ''}${(d.aVenir || []).length ? ` · ${(d.aVenir || []).length} prévue${(d.aVenir || []).length > 1 ? 's' : ''}` : ''}${d.fin ? ` · jusqu’au ${esc(jourLong(d.fin).toLowerCase())}` : ''}</p>${
            d.reste > 0
              ? bouton('Poser mes dates', 'agenda', {
                  classe: 'bouton--discret rs-large',
                  a: 'poser1',
                  v: f.id + '|' + d.k
                })
              : ''
          }</article>`;
        })
        .join('')}${
        aVenir.length
          ? `<h2 class="rs-section">Mes prochaines séances</h2><div class="liste">${aVenir
              .map(
                s =>
                  `<div class="ligne"><span class="avatar rs-avatar">${dt(s.d).getDate()}</span><span class="ligne__textes"><span class="ligne__titre">${esc(jourLong(s.d))}</span><span class="ligne__detail">${esc(s.h)} · ${esc(
                    s.nom
                  )}</span></span></div>`
              )
              .join(
                ''
              )}</div><p class="rs-texte rs-petit">Pour annuler une séance, ouvre le lien de son e-mail de confirmation, jusqu’à 24 h avant.</p>`
          : ''
      }`
    );
  }
  function lienParMail() {
    const f = $('#f');
    if (!f) return;
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const email = f.email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
      try {
        await S.occupe(f.querySelector('[type=submit]'), () =>
          appel('acces', { c: E.c, k: E.k, email, chemin: location.pathname })
        );
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
      page(
        fait(
          'Regarde tes e-mails',
          'Si cette adresse est connue de ton enseignant, un lien t’attend. Il est valable une heure.'
        )
      );
    });
  }
  async function poser() {
    const m = E.moi,
      fiche = m.fiches.find(f => f.id === E.droitFiche);
    const btn = $('.rs-action .bouton');
    const [pre, ...reste] = String(fiche.nom || '').split(' ');
    try {
      await S.occupe(btn, async () => {
        await appel('reserver-plusieurs', {
          c: E.c,
          k: E.k,
          droit: E.droit.k,
          fiche: fiche.id,
          prenom: pre || 'Élève',
          nom: reste.join(' ') || pre || 'Élève',
          email: m.email,
          tel: fiche.tel || '000000',
          objectif: 'Suite de ma formule : ' + E.droit.nom,
          accord: true,
          creneaux: E.pris
        });
      });
    } catch (e) {
      return refus(e);
    }
    S.message({
      etat: 'reussi',
      titre: `${E.pris.length} ${E.pris.length > 1 ? 'séances réservées' : 'séance réservée'}`,
      detail: 'Un e-mail de confirmation part pour chacune.'
    });
    E.pris = [];
    E.droit = null;
    E.moi = await appel(`moi?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}`).catch(() => E.moi);
    mesFormules();
  }

  /* ---------- confirmer son adresse par le lien de l'e-mail (?v=) ----------
     Session ouverte sur ce compte : confirmé aussitôt. Sinon, une preuve : le mot de passe, ou un nouveau. */
  async function confirmer(preuve) {
    const r = await appel('confirmer', { t: q.get('v'), ...preuve });
    if (r.besoin) return r;
    q.delete('v');
    history.replaceState(null, '', location.pathname);
    S.message({ etat: 'reussi', titre: 'Adresse confirmée', detail: 'Tes formules et tes séances sont là.' });
    if (mode === 'collectif') await collectif();
    else {
      await demarrerResa();
      if (E.moi && E.moi.verifie) mesFormules();
    }
    return null;
  }
  async function lienConfirmation() {
    entete('Confirme ton adresse', '');
    charge();
    let r;
    try {
      r = await confirmer({});
    } catch (e) {
      return page(
        vide(
          'attention',
          'Lien expiré ou déjà utilisé',
          'Ouvre « J’ai déjà une formule » et demande un nouveau lien.'
        ) +
          action(
            `<a class="bouton bouton--principal" href="${esc(location.pathname)}"><span class="bouton__nom">Aller à la page</span></a>`
          )
      );
    }
    if (r) preuve();
  }
  function preuve() {
    page(
      `<form class="rs-champs" id="f" novalidate><p class="rs-texte">Pour protéger ton compte, prouve que c’est bien toi avec ton mot de passe.</p>${champ('password', 'Mot de passe', { type: 'password', auto: 'current-password' })}${bouton('Confirmer', 'cocher', { classe: 'bouton--principal rs-large', type: 'submit' })}</form>
      <form class="rs-champs" id="g" novalidate><h2 class="rs-section">Pas de mot de passe ?</h2><p class="rs-texte">Choisis-en un nouveau. Les autres appareils connectés à ce compte seront déconnectés.</p>${champ('nouveau', 'Nouveau mot de passe', { type: 'password', auto: 'new-password', aide: '8 caractères au moins.' })}${bouton('Choisir et confirmer', 'cadenas', { classe: 'bouton--discret rs-large', type: 'submit' })}</form>`
    );
    const branche = (id, nom, verifie) =>
      $(id).addEventListener('submit', async ev => {
        ev.preventDefault();
        const f = ev.target,
          v = f[nom].value,
          souci = verifie(v);
        if (souci) return erreurChamp(f, nom, souci);
        try {
          const r = await S.occupe(f.querySelector('[type=submit]'), () => confirmer({ [nom]: v }));
          if (r) erreurChamp(f, nom, 'Mot de passe incorrect.');
        } catch (e) {
          S.message({ etat: 'erreur', titre: e.message });
        }
      });
    branche('#f', 'password', v => (v ? '' : 'Écris ton mot de passe.'));
    branche('#g', 'nouveau', v => (v.length < 8 ? '8 caractères au moins.' : ''));
  }

  /* ---------- annuler par le lien de l'e-mail ---------- */
  function annulation() {
    entete('Annuler un cours', '');
    page(
      `${vide('agenda', 'Annuler ce cours ?', 'Gratuit jusqu’à 24 h avant. Ton enseignant est prévenu et le créneau se libère.')}${action(
        bouton('Annuler le cours', 'interdit', { classe: 'bouton--danger', a: 'annulerCours' })
      )}`
    );
  }

  /* ---------- collectif : inscription par le lien ---------- */
  async function collectif() {
    charge();
    const c = q.get('c'),
      p = q.get('p'),
      t = q.get('t');
    let d;
    try {
      d = await appel(`collectif?c=${encodeURIComponent(c)}&p=${encodeURIComponent(p)}&t=${encodeURIComponent(t)}`);
    } catch (e) {
      entete('Inscription', '');
      return page(vide('attention', 'Lien indisponible', e.message));
    }
    E.nv = d;
    E.moi = await appel(
      `moi-collectif?c=${encodeURIComponent(c)}&p=${encodeURIComponent(p)}&t=${encodeURIComponent(t)}`
    ).catch(() => null);
    dessinerCollectif();
  }
  function dessinerCollectif() {
    const d = E.nv;
    entete(d.titre, `Inscription · ${d.club}`);
    if (d.etat === 'annule') return page(vide('interdit', 'Séance annulée', `${d.coach} a annulé cette séance.`));
    if (d.etat === 'coupe') return page(vide('cadenas', 'Inscriptions fermées', `Contacte ${d.coach} pour une place.`));
    const dates = (d.dates || []).filter(x => x.etat !== 'passe');
    if (!dates.length)
      return page(vide('agenda', 'Plus de date à venir', `Toutes les dates de cette séance sont passées.`));
    if (!E.nvDate || !dates.some(x => x.d === E.nvDate)) E.nvDate = dates[0].d;
    const jd = dates.find(x => x.d === E.nvDate);
    const tiers = jd.tiers || [];
    if (!E.nvTier || !tiers.some(x => x.id === E.nvTier)) E.nvTier = (tiers.find(x => !x.complet) || tiers[0] || {}).id;
    const tier = tiers.find(x => x.id === E.nvTier) || {};
    const f0 = ((E.moi && E.moi.fiches) || [])[0] || {};
    const [pre, ...reste] = String(f0.nom || '').split(' ');
    const niveau = x =>
      x.nom
        ? x.nom
        : x.lo != null
          ? `Niveau ${x.lo}${x.hi != null && x.hi !== x.lo ? ' à ' + x.hi : ''}`
          : 'Tous niveaux';
    page(
      `<div class="rs-pastilles">${tier.restant != null ? `<span class="rs-pastille">${P('groupe')}${tier.restant} ${tier.restant > 1 ? 'places' : 'place'}</span>` : ''}${
        d.price ? `<span class="rs-pastille">${P('argent')}${esc(d.price)}</span>` : ''
      }</div>${d.body ? `<p class="rs-texte">${esc(d.body)}</p>` : ''}<div class="liste"><div class="ligne">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">${esc(
        jourLong(E.nvDate)
      )}</span></span><span class="ligne__detail">${esc(d.time || '')}${d.dur ? ' · ' + esc(d.dur) : ''}</span></div><div class="ligne">${P('lieu')}<span class="ligne__textes"><span class="ligne__titre">${esc(
        d.place || d.club
      )}</span></span></div><div class="ligne">${P('joueur')}<span class="ligne__textes"><span class="ligne__titre">${esc(d.coach)}</span></span><span class="ligne__detail">Enseignant</span></div></div>${
        dates.length > 1
          ? `<h2 class="rs-section">Date</h2><div class="rs-heures">${dates
              .map(
                x =>
                  `<button class="rs-heure" type="button" data-nvdate="${x.d}" aria-pressed="${x.d === E.nvDate}">${esc(jourLong(x.d).replace(/^\w+ /, ''))}</button>`
              )
              .join('')}</div>`
          : ''
      }${
        tiers.length > 1
          ? `<h2 class="rs-section">Ton niveau</h2><div class="rs-heures">${tiers
              .map(
                x =>
                  `<button class="rs-heure" type="button" data-nvtier="${esc(x.id)}" aria-pressed="${x.id === E.nvTier}">${esc(niveau(x))}${x.complet ? ' · attente' : ''}</button>`
              )
              .join('')}</div>`
          : ''
      }<form class="rs-champs" id="f" novalidate>${champ('prenom', 'Prénom', { auto: 'given-name', valeur: pre })}${champ('nom', 'Nom', { auto: 'family-name', valeur: reste.join(' ') })}${champ(
        'email',
        'E-mail',
        { type: 'email', auto: 'email', mode: 'email', valeur: (E.moi && E.moi.verifie && E.moi.email) || '' }
      )}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel', valeur: f0.tel || '' })}<input type="text" name="site" tabindex="-1" autocomplete="off" class="rs-cache" aria-hidden="true"><label class="case"><input type="checkbox" name="accord">J’accepte que ${esc(
        prenomDe(d.coach)
      )} garde ces informations pour ses séances.</label>${action(bouton(tier.complet ? 'M’inscrire en liste d’attente' : 'M’inscrire', 'cocher', { classe: 'bouton--principal', type: 'submit' }))}</form>`
    );
    $('#f').addEventListener('submit', inscrire);
  }
  async function inscrire(ev) {
    ev.preventDefault();
    const f = ev.target,
      v = n => f[n].value.trim();
    if (!v('prenom')) return erreurChamp(f, 'prenom', 'Écris ton prénom.');
    if (!v('nom')) return erreurChamp(f, 'nom', 'Écris ton nom.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
      return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
    if (v('tel').replace(/\D/g, '').length < 6) return erreurChamp(f, 'tel', 'Écris ton numéro de téléphone.');
    if (!f.accord.checked) return S.message({ etat: 'erreur', titre: 'Coche la case pour accepter.' });
    let r;
    try {
      r = await S.occupe(f.querySelector('[type=submit]'), () =>
        appel('inscrire', {
          c: q.get('c'),
          p: q.get('p'),
          t: q.get('t'),
          d: E.nvDate,
          tier: E.nvTier,
          prenom: v('prenom'),
          nom: v('nom'),
          email: v('email'),
          tel: v('tel'),
          accord: true,
          site: v('site')
        })
      );
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    E.inscrit = r;
    entete(E.nv.titre, E.nv.club);
    page(
      `${fait(
        r.statut === 'wait' ? 'Tu es en liste d’attente' : 'C’est noté',
        `${jourLong(r.d)}, ${r.h}. ${
          r.statut === 'ok'
            ? 'La séance est confirmée.'
            : r.statut === 'wait'
              ? 'Tu es prévenu si une place se libère.'
              : 'Elle est confirmée dès qu’il y a assez d’inscrits.'
        } ${prenomDe(r.coach)} te prévient s’il y a un changement. Le lien pour te désinscrire est dans l’e-mail envoyé à ${r.mail}.`
      )}${bouton('Ajouter à mon agenda', 'agenda', { classe: 'bouton--discret rs-large', a: 'agendaNv' })}`
    );
  }
  function agendaNv() {
    const r = E.inscrit,
      m = /^(\d{1,2})\s*[h:]\s*(\d{0,2})/.exec(r.h || '') || [0, 12, 0];
    const t = +m[1] * 60 + (+m[2] || 0),
      dur =
        (/(\d+)\s*h\s*(\d*)/.exec(r.dur || '') || [0, 1, 0])
          .slice(1)
          .reduce((a, x, i) => a + (+x || 0) * (i ? 1 : 60), 0) || 60;
    E.fait = { cours: [{ d: r.d, t, annuler: r.annuler }] };
    E.choix = { nom: r.titre, duree: dur };
    E.o = { coach: r.coach, club: E.nv.club };
    agenda();
  }
  function desinscription() {
    entete('Me désinscrire', '');
    page(
      `${vide('agenda', 'Te désinscrire de cette séance ?', 'Ta place revient à la liste d’attente, et ton enseignant est prévenu.')}${action(
        bouton('Me désinscrire', 'fermer', { classe: 'bouton--danger', a: 'desinscrire' })
      )}`
    );
  }

  /* ---------- gestes ---------- */
  document.addEventListener('click', async ev => {
    const t = ev.target;
    const fo = t.closest('[data-formule]');
    if (fo) {
      const [ty, id] = fo.dataset.formule.split(':');
      E.choix = offres().find(x => x.type === ty && x.id === id);
      E.pris = [];
      E.jour = E.sem = '';
      return dessiner();
    }
    const j = t.closest('[data-jour]');
    if (j) {
      E.jour = j.dataset.jour;
      return dessiner();
    }
    const h = t.closest('[data-heure]');
    if (h) {
      const x = E.droit || E.choix,
        tm = +h.dataset.heure,
        i = E.pris.findIndex(p => p.d === E.jour && p.t === tm);
      if (i >= 0) E.pris.splice(i, 1);
      else if (parSemaine() && E.pris.some(p => lundi(p.d) === lundi(E.jour)))
        E.pris = E.pris.filter(p => lundi(p.d) !== lundi(E.jour)).concat({ d: E.jour, t: tm }); // une séance par semaine
      else if ((x.max || 1) === 1 && !E.droit) E.pris = [{ d: E.jour, t: tm }];
      else if (E.pris.length < (E.droit ? E.droit.reste : x.max)) E.pris.push({ d: E.jour, t: tm });
      else
        S.message({
          etat: 'erreur',
          titre: 'Toutes les dates sont choisies',
          detail: 'Retire-en une pour en choisir une autre.'
        });
      return dessiner();
    }
    const rt = t.closest('[data-retirer]');
    if (rt) {
      const [d, tm] = rt.dataset.retirer.split('|');
      E.pris = E.pris.filter(p => !(p.d === d && p.t === +tm));
      return dessiner();
    }
    const nd = t.closest('[data-nvdate]');
    if (nd) {
      E.nvDate = nd.dataset.nvdate;
      return dessinerCollectif();
    }
    const nt = t.closest('[data-nvtier]');
    if (nt) {
      E.nvTier = nt.dataset.nvtier;
      return dessinerCollectif();
    }
    const ob = t.closest('[data-objectif]');
    if (ob) {
      const v = ob.dataset.objectif;
      if (!E.objectifs.delete(v)) E.objectifs.add(v);
      return ob.setAttribute('aria-pressed', E.objectifs.has(v));
    }
    if (t.closest('[data-garder]')) return garderChoix();
    const al = t.closest('[data-aller]');
    if (al) {
      if (al.dataset.aller === 'formule') E.droit = null;
      return aller(al.dataset.aller);
    }
    const a = t.closest('[data-a]');
    if (!a || a.disabled) return;
    const quoi = a.dataset.a;
    if (quoi === 'versDates') return aller('dates');
    if (quoi === 'versInfos') return aller('infos');
    if (quoi === 'mesFormules') return mesFormules();
    if (quoi === 'formule') return ((E.droit = null), aller('formule'));
    if (quoi === 'agenda') return agenda();
    if (quoi === 'partager') return partager();
    if (quoi === 'formulaire') return ((E.formulaire = true), dessiner());
    if (quoi === 'semaine' || quoi === 'repeter')
      try {
        if (quoi === 'repeter') await S.occupe(a, repeter);
        else {
          const vers = plus(E.sem, +a.dataset.v);
          if (plus(vers, 6) > dernier() && encore()) await S.occupe(a, suite);
          E.sem = vers;
          E.jour = '';
        }
        return dessiner();
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'agendaNv') return agendaNv();
    if (quoi === 'autre') return aller('dates');
    if (quoi === 'suite')
      try {
        const x = E.droit || E.choix;
        const libre = (await S.occupe(a, suite)).find(y => creneaux(y, x.duree).length);
        if (libre) {
          E.jour = libre.d;
          E.sem = lundi(libre.d);
        } else S.message({ etat: 'info', titre: 'Aucun créneau libre sur ces quatre semaines' });
        dessiner();
        return;
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'poser') return poser();
    if (quoi === 'poser1') {
      const [fid, k] = a.dataset.v.split('|');
      E.droitFiche = fid;
      E.droit = E.moi.fiches.find(f => f.id === fid).droits.find(d => d.k === k);
      const fo = (E.o.formules || []).find(x => x.id === E.droit.formule);
      E.droit = { ...E.droit, duree: (fo && fo.duree) || 60, max: E.droit.reste };
      E.pris = [];
      E.jour = E.sem = '';
      return aller('dates');
    }
    if (quoi === 'confirmation')
      try {
        await S.occupe(a, () => appel('confirmation', { c: E.c, k: E.k, chemin: location.pathname }), {
          reussi: 'Lien envoyé'
        });
        S.message({ etat: 'reussi', titre: 'Regarde tes e-mails', detail: 'Le lien est valable une heure.' });
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'annulerCours')
      try {
        const r = await S.occupe(a, () => appel('annuler', { c: q.get('c'), id: q.get('id'), t: q.get('t') }));
        page(
          fait(
            r.deja ? 'Déjà annulé' : 'Cours annulé',
            r.deja ? 'Ce cours était déjà annulé.' : 'Ton enseignant est prévenu. Le créneau est de nouveau libre.'
          )
        );
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'desinscrire')
      try {
        const r = await S.occupe(a, () =>
          appel('desinscrire', { c: q.get('c'), p: q.get('p'), k: q.get('k'), d: q.get('d'), t: q.get('t') })
        );
        page(
          fait(
            r.deja ? 'Déjà désinscrit' : 'C’est fait',
            r.deja ? 'Tu n’étais plus inscrit à cette séance.' : 'Tu es désinscrit. Ton enseignant est prévenu.'
          )
        );
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
  });

  if (q.get('v') && (mode === 'resa' || mode === 'collectif')) lienConfirmation();
  else if (mode === 'annuler') annulation();
  else if (mode === 'desinscrire') desinscription();
  else if (mode === 'collectif') collectif();
  else
    demarrerResa().then(() => {
      // retour par le lien de l'e-mail (adresse confirmée) : directement Mes formules
      if (q.has('formules') && E.moi && E.moi.verifie) mesFormules();
    });
})();
