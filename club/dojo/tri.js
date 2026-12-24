/* Nouvelle /Dojo — dojo/tri.js : classer les listes d'élèves et de groupes, et les présenter (24/12/2026).
   Chaque façon de trier a sa présentation (maquettes Figma 111:2) ; les briques viennent de socle/tris.js.
   Le bouton à côté de la recherche dit le tri en cours et ouvre le volet. Le choix est gardé sur l'appareil.
   Ce qui n'a pas de valeur (pas de niveau, jamais venu) reste toujours en dernier, dans les deux sens.
   Séances : présences notées depuis le 1er septembre. Argent : règlements encaissés depuis le début. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;

  const euros = n => `${Math.round(n).toLocaleString('fr-FR')} €`;
  const PLUS = ['Moins d’abord', 'Plus d’abord'];
  /* critère : [nom, sens de départ, [texte croissant, texte décroissant], picto, ce qu'on verra, nom court] */
  const CRITERES = {
    eleves: {
      nom: ['Nom', 1, ['A à Z', 'Z à A'], 'document', 'Par lettre, avec l’alphabet'],
      niveau: ['Niveau', -1, ['Débutants', 'Meilleurs'], 'etoile', 'Un bloc par niveau'],
      seances: ['Séances de la saison', -1, PLUS, 'statistiques', 'Du plus au moins assidu', 'Séances'],
      derniere: ['Dernière séance', -1, ['Récents', 'À relancer'], 'horloge', 'Qui n’est pas venu depuis longtemps'],
      argent: ['Argent dépensé', -1, PLUS, 'argent', 'Le total de chacun, et sa part', 'Argent']
    },
    groupes: {
      jour: ['Jour de la semaine', 1, ['Lundi', 'Dimanche'], 'agenda', 'Comme ton planning', 'Jour'],
      nom: ['Nom', 1, ['A à Z', 'Z à A'], 'document', 'De A à Z'],
      niveau: [
        'Niveau moyen',
        -1,
        ['Débutants', 'Meilleurs'],
        'etoile',
        'La moyenne, et l’écart entre élèves',
        'Niveau'
      ],
      seances: ['Séances de la saison', -1, PLUS, 'statistiques', 'Du plus au moins actif', 'Séances'],
      derniere: ['Dernière séance', -1, ['Récents', 'En pause'], 'horloge', 'Les groupes en pause ressortent'],
      argent: ['Argent dépensé', -1, PLUS, 'argent', 'Le total par groupe', 'Argent']
    }
  };
  const DEPART = { eleves: 'nom', groupes: 'jour' };

  /* ---------- le choix, gardé sur l'appareil ---------- */
  const etat = {};
  const tri = quoi => {
    if (!etat[quoi]) {
      let c = '',
        s = 0;
      try {
        [c, s] = (localStorage.getItem('dojo-tri-' + quoi) || '').split(':');
      } catch (e) {
        /* stockage interdit */
      }
      if (!CRITERES[quoi][c]) c = DEPART[quoi];
      etat[quoi] = { c, s: +s === 1 || +s === -1 ? +s : CRITERES[quoi][c][1] };
    }
    return etat[quoi];
  };
  const garder = quoi => {
    try {
      localStorage.setItem('dojo-tri-' + quoi, `${etat[quoi].c}:${etat[quoi].s}`);
    } catch (e) {
      /* stockage interdit */
    }
  };

  /* ---------- les chiffres du club ouvert ---------- */
  /* règlements encaissés d'une fiche, entre deux dates si elles sont données */
  M.depense = (f, du, au) =>
    ((f && f.achats) || []).reduce((t, a) => {
      const ech = a.pay && Array.isArray(a.pay.ech) ? a.pay.ech : [{ m: R.prixAchat(a, D.offres), ok: a.d }];
      return t + ech.reduce((s, x) => s + (x.ok && (!du || (x.ok >= du && x.ok <= au)) ? +x.m || 0 : 0), 0);
    }, 0);
  /* toutes les venues notées, en une seule lecture des séances : [{ g, d, venus: [élèves] }] */
  M.venues = () => {
    const auj = DJ.auj(),
      parGroupe = new Map(),
      out = [];
    D.liste('seance').forEach(s => {
      if (!parGroupe.has(s.g)) parGroupe.set(s.g, new Map());
      parGroupe.get(s.g).set(s.d, s);
    });
    M.groupes().forEach(g => {
      const l = parGroupe.get(g.id) || new Map();
      new Set([...l.keys(), ...Object.keys(g.att || {})]).forEach(d => {
        if (!d || d > auj || M.annulee(g, d)) return;
        const p = R.presDe(l.get(d), g, d),
          venus = Object.keys(p).filter(k => p[k] === 'P');
        if (venus.length) out.push({ g: g.id, d, venus });
      });
    });
    return out;
  };
  function activite(quoi) {
    const auj = DJ.auj(),
      an = +auj.slice(0, 4),
      rentree = `${+auj.slice(5, 7) >= 9 ? an : an - 1}-09-01`,
      o = {};
    M.venues().forEach(x =>
      (quoi === 'eleves' ? x.venus : [x.g]).forEach(k => {
        const v = (o[k] = o[k] || { n: 0, der: '' });
        if (x.d >= rentree) v.n++;
        if (x.d > v.der) v.der = x.d;
      })
    );
    return o;
  }
  const niveau = k => +(D.get('eleve', k) || {}).lvl || 0;

  /* ce qu'il a acheté : « 2 packs, 1 abonnement » */
  const achete = f => {
    const n = { pack: 0, abo: 0, seance: 0 };
    ((f && f.achats) || []).forEach(a => (n[a.t] = (n[a.t] || 0) + 1));
    return [
      [n.pack, 'pack'],
      [n.abo, 'abonnement'],
      [n.seance, 'séance']
    ]
      .filter(x => x[0])
      .map(([k, mot]) => DJ.pluriel(k, mot))
      .join(', ');
  };

  /* à appeler dans le club de la liste (D.reunir) : pose x.tri, la valeur du critère choisi */
  DJ.mesurer = (quoi, l) => {
    const c = tri(quoi).c;
    if (c === 'nom' || c === 'jour') return l;
    const act = c === 'seances' || c === 'derniere' ? activite(quoi) : null;
    return l.map(x => {
      const id = quoi === 'eleves' ? x.k : x.id,
        mem = quoi === 'eleves' ? [x.k] : M.eleves(x.g),
        a = act && (act[id] || { n: 0, der: '' });
      let v;
      if (c === 'niveau') {
        const n = mem.map(niveau).filter(Boolean);
        v = n.length ? n.reduce((s, y) => s + y, 0) / n.length : 0;
        if (n.length) x.ecart = [Math.min(...n), Math.max(...n)];
      } else if (c === 'argent') {
        v = mem.reduce((s, k) => s + M.depense(D.get('eleve', k)), 0);
        x.du = mem.reduce((s, k) => s + (M.situation(k).du || 0), 0);
        x.quoi = quoi === 'eleves' ? achete(D.get('eleve', x.k)) : DJ.pluriel(mem.length, 'élève');
      } else v = c === 'seances' ? a.n : a.der;
      return Object.assign(x, { tri: v });
    });
  };
  DJ.classer = (quoi, l) => {
    const { c, s } = tri(quoi),
      nom = x => x.n || x.name || '',
      alpha = (a, b) => nom(a).localeCompare(nom(b), 'fr'),
      rang = x => (x.g.day == null ? 7 : (+x.g.day + 6) % 7); // sans jour fixe : à la fin
    if (c === 'nom') return l.sort((a, b) => s * alpha(a, b));
    if (c === 'jour')
      return l.sort((a, b) => s * (rang(a) - rang(b)) || DJ.minutes(a.g.h) - DJ.minutes(b.g.h) || alpha(a, b));
    if (c === 'derniere') return l.sort((a, b) => (a.tri < b.tri ? 1 : a.tri > b.tri ? -1 : alpha(a, b))); // le sens range les blocs
    const sansValeur = x => (c === 'niveau' && !x.tri ? 1 : 0);
    return l.sort(
      (a, b) => sansValeur(a) - sansValeur(b) || s * (a.tri < b.tri ? -1 : a.tri > b.tri ? 1 : 0) || alpha(a, b)
    );
  };
  DJ.triPar = quoi => tri(quoi).c;

  /* ---------- une présentation par critère ---------- */
  const T = window.Tris,
    nomDe = x => x.n || x.name;
  const nombre = (quoi, n) => DJ.pluriel(n, quoi === 'eleves' ? 'élève' : 'groupe');
  /* o = { lien(x), choisi(x), ailleurs(x) } */
  DJ.presenter = (quoi, l, o) => {
    const { c, s } = tri(quoi),
      eleves = quoi === 'eleves',
      auj = DJ.auj();
    const attrs = x => ` href="${o.lien(x)}"${o.choisi(x) ? ' aria-selected="true"' : ''}`;
    const textes = (x, detail = '', alerte) =>
      `<span class="ligne__textes"><span class="ligne__titre">${esc(nomDe(x))}</span>${[
        [[detail, o.ailleurs(x)].filter(Boolean).join(' · '), ''],
        [alerte, ' repertoire__alerte']
      ]
        .filter(y => y[0])
        .map(y => `<span class="ligne__detail${y[1]}">${esc(y[0])}</span>`)
        .join('')}</span>`;
    const ligne = (x, avant, corps, fin = '') => `<a class="ligne"${attrs(x)}>${avant}${corps}${fin}</a>`;
    const fin = (v, detail) =>
      `<span class="tri-fin"><b>${esc(v)}</b>${detail ? `<span>${esc(detail)}</span>` : ''}</span>`;
    /* range dans l'ordre d'arrivée : Map clé → lignes */
    const ranger = cle => {
      const m = new Map();
      l.forEach(x => {
        const k = cle(x);
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(x);
      });
      return m;
    };

    const VUES = {
      nom: () =>
        window.Repertoire.html(
          l.map(x => ({ nom: nomDe(x), html: ligne(x, DJ.avatar(nomDe(x)), textes(x, x.detail)) }))
        ),

      jour: () =>
        T.page(
          [...ranger(x => (x.g.day == null || x.g.libre ? '' : x.g.day))]
            .map(([j, m]) =>
              T.bloc({
                titre: j === '' ? 'Sans jour fixe' : esc(DJ.JOURS[j]),
                detail: nombre(quoi, m.length),
                lignes: m
                  .map(x => {
                    const [debut, a] = DJ.plage(x.g.h, x.g.dur).split(' – '),
                      n = M.eleves(x.g).length;
                    return ligne(
                      x,
                      `<span class="tri-heure"><b>${esc(debut || '–')}</b>${a ? `<span>${esc(a)}</span>` : ''}</span>`,
                      textes(
                        x,
                        [x.g.max ? `${DJ.pluriel(n, 'élève')} sur ${x.g.max}` : DJ.pluriel(n, 'élève'), x.g.defLoc]
                          .filter(Boolean)
                          .join(' · ')
                      )
                    );
                  })
                  .join('')
              })
            )
            .join('')
        ),

      niveau: () => {
        if (!eleves)
          return T.page(
            T.bloc({
              lignes: l
                .map(x =>
                  ligne(
                    x,
                    '',
                    textes(
                      x,
                      x.tri
                        ? x.ecart[0] === x.ecart[1]
                          ? `Tous au niveau ${x.ecart[0]}`
                          : `De ${x.ecart[0]} à ${x.ecart[1]}`
                        : 'Aucun niveau noté'
                    ).replace(
                      /<\/span>$/,
                      () => (x.tri ? T.echelle(x.ecart[0], x.ecart[1], Math.max(10, x.ecart[1])) : '') + '</span>'
                    ),
                    x.tri ? fin(x.tri.toLocaleString('fr-FR', { maximumFractionDigits: 1 })) : ''
                  )
                )
                .join('')
            })
          );
        const m = ranger(x => Math.floor(x.tri) || ''),
          vus = [...m.keys()].filter(Boolean),
          bas = Math.min(...vus),
          haut = Math.max(...vus),
          cols = Array.from({ length: vus.length ? haut - bas + 1 : 0 }, (_, i) => bas + i)
            .filter(n => m.has(n))
            .map(n => ({
              cle: n,
              nom: n,
              n: m.get(n).length,
              label: `Niveau ${n} : ${nombre(quoi, m.get(n).length)}`
            }));
        if (m.has(''))
          cols.push({
            cle: 'sans',
            nom: '–',
            n: m.get('').length,
            label: `Sans niveau : ${nombre(quoi, m.get('').length)}`
          });
        return T.page(
          (cols.length > 1 ? T.colonnes(cols, [...m.keys()][0] || 'sans') : '') +
            [...m]
              .map(([n, q]) =>
                T.bloc({
                  titre: n ? `Niveau ${n}` : 'Sans niveau',
                  detail: nombre(quoi, q.length),
                  cle: n || 'sans',
                  classe: 'tri-paires',
                  lignes: q.map(x => ligne(x, DJ.avatar(x.n), textes(x))).join('')
                })
              )
              .join('')
        );
      },

      seances: () => {
        const total = l.reduce((n, x) => n + x.tri, 0),
          venus = l.filter(x => x.tri),
          max = Math.max(1, ...l.map(x => x.tri)),
          rang = T.rangs(l.map(x => x.tri));
        return T.page(
          T.resume([
            [total.toLocaleString('fr-FR'), eleves ? 'présences cette saison' : 'séances cette saison'],
            [venus.length ? Math.round(total / venus.length) : 0, 'en moyenne'],
            [l.length - venus.length, eleves ? 'élèves sans séance' : 'groupes sans séance']
          ]) +
            T.bloc({
              lignes: l
                .map(x =>
                  ligne(
                    x,
                    `<span class="tri-rang">${rang(x.tri)}</span>`,
                    textes(x).replace(/<\/span>$/, () => T.barre((100 * x.tri) / max) + '</span>'),
                    fin(x.tri)
                  )
                )
                .join('')
            })
        );
      },

      derniere: () => {
        const m = ranger(x => {
          if (!x.tri) return 'jamais';
          const n = T.enJours(x.tri, auj);
          return n > 30 ? 'relancer' : n < 7 ? 'semaine' : 'mois';
        });
        const BLOCS = {
          relancer: eleves ? 'À relancer' : 'En pause',
          semaine: 'Cette semaine',
          mois: 'Ce mois-ci',
          jamais: eleves ? 'Jamais venus' : 'Pas encore de séance'
        };
        return T.page(
          (s === -1 ? ['relancer', 'semaine', 'mois', 'jamais'] : ['semaine', 'mois', 'relancer', 'jamais'])
            .filter(k => m.has(k))
            .map(k =>
              T.bloc({
                titre: BLOCS[k],
                detail: nombre(quoi, m.get(k).length),
                alerte: k === 'relancer',
                lignes: m
                  .get(k)
                  .map(x => {
                    const avant = x.tri
                        ? T.date(+x.tri.slice(8), esc(DJ.jourCourt(x.tri).split(' ').pop()))
                        : DJ.avatar(nomDe(x)),
                      quand = x.tri ? T.ilYA(x.tri, auj) : '',
                      corps = k === 'relancer' ? textes(x, '', quand) : textes(x, quand);
                    // écrire se fait dans le club ouvert : ailleurs, la ligne mène à la fiche
                    const conv = eleves ? 'e:' + x.k : 'c:' + x.id,
                      peut =
                        (k === 'relancer' || k === 'jamais') && x.dans === D.club && (eleves || D.get('chan', x.id));
                    if (!peut) return ligne(x, avant, corps);
                    return `<div class="ligne tri-ligne"${o.choisi(x) ? ' aria-selected="true"' : ''}>${avant}${corps
                      .replace(/^<span/, `<a href="${o.lien(x)}"`)
                      .replace(
                        /<\/span>$/,
                        '</a>'
                      )}<button class="bouton-picto" type="button" data-a="ouvrirConv" data-id="${esc(conv)}" aria-label="Écrire à ${esc(nomDe(x))}">${P('message')}</button></div>`;
                  })
                  .join('')
              })
            )
            .join('')
        );
      },

      argent: () => {
        const total = l.reduce((n, x) => n + x.tri, 0),
          du = l.reduce((n, x) => n + x.du, 0),
          tranche = v =>
            v > 500 ? 'Plus de 500 €' : v >= 200 ? 'De 200 à 500 €' : v > 0 ? 'Moins de 200 €' : 'Rien d’encaissé';
        return T.page(
          T.resume([[euros(total), 'encaissés']].concat(du ? [[euros(du), 'à encaisser', true]] : [])) +
            [...ranger(x => tranche(x.tri))]
              .map(([titre, m]) => {
                const part = total ? Math.round((100 * m.reduce((n, x) => n + x.tri, 0)) / total) : 0;
                return T.bloc({
                  titre,
                  detail: nombre(quoi, m.length) + (part ? ` · ${part} %` : ''),
                  lignes: m
                    .map(x =>
                      ligne(
                        x,
                        DJ.avatar(nomDe(x)),
                        x.du ? textes(x, '', `${DJ.euros(x.du)} à encaisser`) : textes(x, x.quoi),
                        x.tri ? fin(euros(x.tri)) : ''
                      )
                    )
                    .join('')
                });
              })
              .join('')
        );
      }
    };
    return VUES[c]();
  };

  /* ---------- le bouton et le volet ---------- */
  const dit = (quoi, k, s) => CRITERES[quoi][k][2][s === 1 ? 0 : 1];
  DJ.boutonTri = quoi => {
    const { c, s } = tri(quoi),
      K = CRITERES[quoi][c];
    return T.bouton({
      nom: K[5] || K[0],
      label: esc(`Trier : ${K[0].toLowerCase()}, ${dit(quoi, c, s).toLowerCase()}`),
      attrs: `data-a="trier" data-quoi="${quoi}"`
    });
  };
  DJ.A.trier = d => {
    const quoi = d.quoi,
      { c, s } = tri(quoi),
      n = quoi === 'eleves' ? D.reunir(M.mesEleves).length : D.reunir(M.listeGroupes).length;
    DJ.panneau(
      quoi === 'eleves' ? 'Trier les élèves' : 'Trier les groupes',
      T.choix(
        Object.entries(CRITERES[quoi]).map(([k, K]) => ({
          nom: K[0],
          detail: K[4],
          picto: K[3],
          sens: k === c ? dit(quoi, k, s) : '',
          attrs: `data-a="trierPar" data-quoi="${quoi}" data-c="${k}"`
        }))
      ),
      '',
      { sous: nombre(quoi, n) }
    );
  };
  /* un autre critère : la liste change et le volet se ferme ; le même : l'ordre s'inverse, le volet reste */
  DJ.A.trierPar = d => {
    const ici = tri(d.quoi),
      meme = ici.c === d.c;
    etat[d.quoi] = { c: d.c, s: meme ? -ici.s : CRITERES[d.quoi][d.c][1] };
    garder(d.quoi);
    if (!meme) DJ.fermerPanneau();
    DJ.redessiner();
    if (meme) {
      DJ.A.trier(d);
      document.querySelector(`#dj-panneau [data-c="${d.c}"]`).focus({ preventScroll: true });
    } else scrollTo({ top: 0, behavior: 'instant' });
  };
})();
