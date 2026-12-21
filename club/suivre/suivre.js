/* Page publique d'un tournoi (21/12/2026), écrite de zéro — maquettes Figma 26:397, 53:1511, 53:1624, 53:1700,
   53:1759, 53:2219. Sans compte : le direct arrive par /api/t/:id/events?k=<clé de diffusion> (état public, sans
   les téléphones) ; les calculs viennent du moteur partagé (Engine) et des mots de pista/metier.js (PI.M).
   Téléphone : Terrains / Tableau / Programme ; ordinateur (≥ 1100 px) : trois colonnes. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    S = window.Socle,
    esc = PI.esc,
    P = PI.P;
  const q = new URLSearchParams(location.search);
  const TID = q.get('t') || '',
    CLE = q.get('k') || '';
  const V = { vue: 'terrains', sous: 'final', etat: 'charge', erreur: '' };
  const SUIVIE = 'suivre-paire-' + (TID || 'demo');
  const large = () => matchMedia('(min-width: 1100px)').matches;
  const T = () => D.T;

  /* ---------- données ---------- */
  function poser(state) {
    D.T = E.migrate(state);
    D.R = E.resolve(D.T);
    V.etat = 'pret';
    dessiner();
  }
  async function demarrer() {
    if (!TID) {
      V.demo = true;
      poser(PI.copie(PI.DEMO.etat()));
      setInterval(dessiner, 30000);
      return;
    }
    const base = '/api/t/' + encodeURIComponent(TID);
    const r = await fetch(base + '/info?k=' + encodeURIComponent(CLE)).catch(() => null);
    if (!r || !r.ok) {
      V.etat = 'erreur';
      V.erreur = !r
        ? 'Pas de connexion internet : la page se recharge dès que le réseau revient.'
        : r.status === 404
          ? 'Ce tournoi n’existe plus, ou l’adresse est incomplète.'
          : 'Cette adresse n’ouvre plus le tournoi : demande le lien au juge-arbitre.';
      dessiner();
      if (!r) addEventListener('online', () => location.reload(), { once: true });
      return;
    }
    let brut = null;
    const ouvrir = () => {
      const f = new EventSource(base + '/events?diff=1&k=' + encodeURIComponent(CLE));
      f.onmessage = ev => {
        const d = JSON.parse(ev.data);
        if (d.patch) {
          if (!brut || brut.rev !== d.base) {
            f.close();
            brut = null;
            return ouvrir();
          }
          brut = { rev: d.rev, state: E.applyDiff(brut.state, d.patch) };
        } else if (d.state) brut = { rev: d.rev, state: d.state };
        else return;
        V.horsLigne = false;
        poser(PI.copie(brut.state));
      };
      f.onerror = () => {
        V.horsLigne = true;
        if (V.etat === 'pret') dessiner();
      };
    };
    ouvrir();
    setInterval(() => V.etat === 'pret' && dessiner(), 30000);
  }

  /* ---------- mots ---------- */
  const reels = () => (T() ? T().matches.filter(M.reel) : []);
  const etatTournoi = () => {
    const t = T().tournament,
      c = M.compte();
    if (t.closed || (c.total && c.faits === c.total)) return 'Terminé';
    if (reels().some(m => M.etat(m) === 'live')) return 'En direct';
    if (t.dateStart && t.dateStart > PI.auj()) return PI.jourLong(t.dateStart);
    return c.faits ? 'En cours' : 'À venir';
  };
  const libelle = m => {
    const l = E.matchLabel(m);
    return l.replace(/^1\/2 finale$/, 'Demi-finale').replace(/^1\/4 de finale$/, 'Quart de finale');
  };
  const heureDe = m => {
    const tl = M.horaires();
    return tl[m.id] ? PI.heure(tl[m.id].start) : '';
  };
  /* score vu d'un côté : « 6/3 3/2 » */
  const scoreDe = (m, s) => {
    const sc = M.score(m),
      o = s === 'A' ? 'B' : 'A';
    if (D.R[m.id] && D.R[m.id].woTeam) return D.R[m.id].woTeam === s ? 'Forfait' : 'Gagné par forfait';
    return sc ? sc.sets.map(x => `${x[s]}/${x[o]}`).join(' ') : '';
  };
  const lienPaire = (id, texte) =>
    id && id !== 'BYE' ? `<a class="sv-lien" href="#/paire/${esc(id)}">${esc(texte)}</a>` : esc(texte);
  const suivie = () => localStorage.getItem(SUIVIE) || '';

  /* deux lignes d'équipe et leurs jeux */
  const equipes = (m, avecLiens) => {
    const sc = M.score(m),
      g = sc && sc.gagnant,
      r = D.R[m.id] || {};
    return ['A', 'B']
      .map(
        s =>
          `<div class="sv-equipe${g === s ? ' sv-equipe--gagne' : ''}${r[s] && r[s] === suivie() ? ' sv-equipe--suivie' : ''}"><span class="sv-equipe__nom">${
            avecLiens ? lienPaire(r[s], M.cote(m, s)) : esc(M.cote(m, s))
          }</span>${sc ? `<span class="sv-equipe__jeux">${sc.sets.map(x => `<span${x.enCours ? ' class="sv-en-cours"' : ''}>${x[s]}</span>`).join('')}</span>` : ''}</div>`
      )
      .join('');
  };

  /* ---------- briques ---------- */
  const carteTerrain = x => {
    const sig = `<span class="sv-terrain__sigle${x.live ? '' : ' sv-terrain__sigle--libre'}">${esc(M.sigleTerrain(x.c.id))}</span>`;
    if (x.live) {
      const m = x.live,
        min = m.startedAt ? PI.minutes(Date.now() - m.startedAt) : 0;
      return `<article class="sv-terrain">${sig}<div class="sv-terrain__corps"><span class="sv-terrain__etat sv-rouge">Match ${m.num} · ${min} min</span>${equipes(m, true)}</div></article>`;
    }
    return `<article class="sv-terrain sv-terrain--libre">${sig}<div class="sv-terrain__corps"><span class="sv-terrain__etat">Libre</span><span>${
      x.suivant ? `Match ${x.suivant.num} prévu à ${esc(PI.heure(x.heure))}` : 'Plus de match prévu'
    }</span></div></article>`;
  };
  const terrains = () => {
    const l = M.parTerrain().filter(x => x.live || x.suivant);
    return l.length
      ? `<div class="sv-terrains">${l.map(carteTerrain).join('')}</div>`
      : vide('terrain', 'Aucun match sur les terrains', 'Les scores s’affichent ici dès qu’un match commence.');
  };
  const resultat = m =>
    `<div class="sv-resultat"><p class="sv-resultat__titre">Match ${m.num}${m.endedAt ? ' · ' + esc(PI.heure(m.endedAt)) : ''}</p><div class="sv-resultat__table">${[
      'A',
      'B'
    ]
      .map(s => {
        const r = D.R[m.id],
          g = r.winner && r.winner === r[s];
        const sc = M.score(m);
        return `<div class="sv-resultat__ligne${g ? ' sv-resultat__ligne--gagne' : ''}"><span>${lienPaire(r[s], M.cote(m, s))}</span><span class="sv-chiffres">${
          r.woTeam ? (r.woTeam === s ? 'WO' : '') : sc ? sc.sets.map(x => x[s]).join(' ') : ''
        }</span></div>`;
      })
      .join('')}</div></div>`;
  const resultats = n => {
    const l = reels()
      .filter(m => M.etat(m) === 'done' && D.R[m.id].A !== 'BYE' && D.R[m.id].B !== 'BYE')
      .sort((a, b) => (b.endedAt || 0) - (a.endedAt || 0))
      .slice(0, n || 6);
    return `<h2 class="sv-section">Résultats</h2>${
      l.length
        ? `<div class="sv-resultats">${l.map(resultat).join('')}</div>`
        : `<p class="sv-vide-texte">Aucun match terminé pour l’instant.</p>`
    }`;
  };
  const vide = (picto, titre, texte) =>
    `<div class="sv-vide">${P(picto)}<p class="sv-vide__titre">${esc(titre)}</p><p class="sv-vide-texte">${esc(texte)}</p></div>`;

  /* tableau final : un groupe par tour, dans l'ordre du tableau */
  const tableau = () => {
    const ms = reels().filter(m => m.phase !== 'P' && m.phase !== 'Q' && !m.conso);
    if (!ms.length) return vide('tableau', 'Le tableau n’est pas encore tiré', 'Il s’affiche ici dès le tirage fait.');
    const groupes = [];
    ms.slice()
      .sort((a, b) => a.a - b.a || b.size - a.size || a.num - b.num)
      .forEach(m => {
        const l = libelle(m),
          g = groupes.find(x => x.l === l);
        g ? g.ms.push(m) : groupes.push({ l, ms: [m] });
      });
    return groupes
      .map(
        g =>
          `<h2 class="sv-section">${esc(g.l)}</h2><div class="sv-cartes">${g.ms
            .map(m => {
              const st = M.etat(m),
                connu = D.R[m.id].A && D.R[m.id].B;
              if (st === 'done' || st === 'live' || connu)
                return `<article class="sv-carte">${equipes(m, true)}${st !== 'done' && st !== 'live' ? `<p class="sv-carte__detail">${esc(prevu(m))}</p>` : ''}</article>`;
              return `<article class="sv-carte"><p class="sv-carte__titre">${esc(M.cote(m, 'A'))} contre ${esc(M.cote(m, 'B'))}</p><p class="sv-carte__detail">${esc(prevu(m))}</p></article>`;
            })
            .join('')}</div>`
      )
      .join('');
  };
  const prevu = m =>
    [heureDe(m) ? 'À ' + heureDe(m) : 'Horaire à venir', m.court ? M.nomTerrain(m.court).toLowerCase() : '']
      .filter(Boolean)
      .join(' · ');

  const poules = () =>
    (T().poules || [])
      .map(p => {
        const st = E.pouleStandings(T(), D.R, p.id);
        return `<h2 class="sv-section">Poule ${esc(p.id)}</h2><table class="sv-poule"><thead><tr><th scope="col"><span class="lecteur">Rang</span></th><th scope="col">Paire</th><th scope="col">Joués</th><th scope="col">Gagnés</th></tr></thead><tbody>${st.rows
          .map(
            x =>
              `<tr${x.pair === suivie() ? ' class="sv-ligne-suivie"' : ''}><td>${x.rank}</td><td>${lienPaire(x.pair, M.nomPaire(x.pair))}</td><td>${x.played}</td><td><strong>${x.won}</strong></td></tr>`
          )
          .join('')}</tbody></table>`;
      })
      .join('');

  /* programme : en ce moment, puis heure par heure */
  const ligneMatch = (m, detail) => {
    const r = D.R[m.id];
    const titre = r.A && r.B && r.A !== 'BYE' && r.B !== 'BYE' ? `${M.nomPaire(r.A)} / ${M.nomPaire(r.B)}` : libelle(m);
    const sous =
      detail ||
      (r.A && r.B ? libelle(m) : `${M.cote(m, 'A')} contre ${M.cote(m, 'B')}`) +
        (M.etat(m) === 'live' && scoreDe(m, 'A') ? ' · ' + scoreDe(m, 'A') : '');
    const cible = [r.A, r.B].find(x => x && x !== 'BYE' && x === suivie()) || (r.A && r.A !== 'BYE' ? r.A : '');
    const corps = `<span class="avatar sv-avatar">${esc(m.court ? M.sigleTerrain(m.court) : '–')}</span><span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span><span class="ligne__detail">${esc(sous)}</span></span>`;
    return cible
      ? `<a class="ligne" href="#/paire/${esc(cible)}">${corps}${P('droite', 'ligne__chevron')}</a>`
      : `<div class="ligne">${corps}</div>`;
  };
  const programme = () => {
    const live = reels().filter(m => M.etat(m) === 'live');
    const tl = M.horaires();
    const aVenir = reels()
      .filter(m => (M.etat(m) === 'ready' || M.etat(m) === 'waiting') && m.court)
      .sort((a, b) => ((tl[a.id] || {}).start || 9e15) - ((tl[b.id] || {}).start || 9e15));
    const parHeure = [];
    aVenir.forEach(m => {
      const h = heureDe(m) || 'Horaire à venir',
        g = parHeure.find(x => x.h === h);
      g ? g.ms.push(m) : parHeure.push({ h, ms: [m] });
    });
    if (!live.length && !parHeure.length)
      return vide(
        'agenda',
        'Plus aucun match prévu',
        T().tournament.closed ? 'Le tournoi est terminé.' : 'Le programme se remplit au fil du tournoi.'
      );
    return (
      (live.length
        ? `<h2 class="sv-section">En ce moment</h2><div class="liste">${live.map(m => ligneMatch(m)).join('')}</div>`
        : '') +
      parHeure
        .map(
          g =>
            `<h2 class="sv-section">${esc(g.h)}</h2><div class="liste">${g.ms.map(m => ligneMatch(m)).join('')}</div>`
        )
        .join('')
    );
  };

  /* fiche d'une paire */
  const fichePaire = id => {
    const p = M.paire(id);
    if (!p) return vide('groupe', 'Paire introuvable', 'Elle a peut-être été retirée du tournoi.');
    const ses = reels()
      .filter(m => D.R[m.id].A === id || D.R[m.id].B === id)
      .sort((a, b) => (a.startedAt || 9e15) - (b.startedAt || 9e15));
    const cote = m => (D.R[m.id].A === id ? 'A' : 'B');
    const autre = m => (cote(m) === 'A' ? 'B' : 'A');
    const live = ses.find(m => M.etat(m) === 'live');
    const prochain = ses.find(m => M.etat(m) === 'ready' || M.etat(m) === 'waiting');
    let tete;
    if (live)
      tete = `<p class="sv-tete__sur">Maintenant · ${esc(M.nomTerrain(live.court).toLowerCase())}</p><p class="sv-tete__titre">${esc(libelle(live))} contre ${esc(
        M.cote(live, autre(live))
      )}</p><p class="sv-tete__score">${esc(scoreDe(live, cote(live)) || '0/0')}</p>`;
    else if (prochain)
      tete = `<p class="sv-tete__sur">Prochain match${heureDe(prochain) ? ' · ' + esc(heureDe(prochain)) : ''}${prochain.court ? ' · ' + esc(M.nomTerrain(prochain.court).toLowerCase()) : ''}</p><p class="sv-tete__titre">${esc(
        libelle(prochain)
      )} contre ${esc(M.cote(prochain, autre(prochain)))}</p>`;
    else {
      const f = (E.finalResults(T(), D.R) || []).find(x => x.pair === id);
      tete = `<p class="sv-tete__sur">Tournoi terminé pour cette paire</p><p class="sv-tete__titre">${
        f && f.place ? `Classement : ${f.place}${f.place === 1 ? 're' : 'e'} place` : 'Plus de match prévu'
      }</p>`;
    }
    const faits = ses.filter(m => M.etat(m) === 'done');
    const liste = faits.length
      ? `<div class="liste">${faits
          .map(m => {
            const g = D.R[m.id].winner === id;
            return `<a class="ligne" href="#/paire/${esc(D.R[m.id][autre(m)])}"><span class="avatar sv-avatar${g ? '' : ' sv-avatar--perdu'}" aria-label="${g ? 'Victoire' : 'Défaite'}">${g ? 'V' : 'D'}</span><span class="ligne__textes"><span class="ligne__titre">Contre ${esc(
              M.cote(m, autre(m))
            )}</span><span class="ligne__detail">${esc([libelle(m), scoreDe(m, cote(m))].filter(Boolean).join(' · '))}</span></span>${P('droite', 'ligne__chevron')}</a>`;
          })
          .join('')}</div>`
      : `<p class="sv-vide-texte">Pas encore de match joué.</p>`;
    const estSuivie = suivie() === id;
    return `<section class="sv-tete">${tete}</section><h2 class="sv-section">Leurs matchs</h2>${liste}<div class="sv-action"><button class="bouton bouton--discret" type="button" data-suivre="${esc(id)}" aria-pressed="${estSuivie}">${P(
      estSuivie ? 'cocher' : 'cloche'
    )}<span class="bouton__nom">${estSuivie ? 'Paire suivie' : 'Suivre cette paire'}</span></button><p class="sv-vide-texte">${
      estSuivie
        ? 'Ses matchs sont mis en avant sur cet appareil.'
        : 'Ses matchs seront mis en avant sur cet appareil, sans compte.'
    }</p></div>`;
  };

  /* « à suivre » sur ordinateur */
  const aSuivre = () => {
    const l = M.aSuivre().slice(0, 4);
    return `<h2 class="sv-section">À suivre</h2>${l.length ? `<div class="liste">${l.map(m => ligneMatch(m, [libelle(m), heureDe(m)].filter(Boolean).join(' · '))).join('')}</div>` : `<p class="sv-vide-texte">Rien de prévu pour l’instant.</p>`}`;
  };
  const surTelephone = () =>
    `<div class="sv-telephone">${P('partager')}<p class="sv-telephone__titre">Suis le tournoi sur ton téléphone</p><p class="sv-vide-texte">Sans compte, scores en direct. Ouvre cette adresse :</p><p class="sv-adresse">${esc(
      location.host + location.pathname + location.search
    )}</p></div>`;

  /* ---------- page ---------- */
  const segments = (nom, choix, actuel) =>
    `<div class="segments" role="radiogroup" aria-label="${nom === 'vue' ? 'Affichage' : 'Tableau'}" data-seg="${nom}" style="--n:${choix.length}">${choix
      .map(
        ([v, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${v === actuel}" data-valeur="${v}">${esc(n)}</button>`
      )
      .join('')}</div>`;

  function entete(titre, sous, retour) {
    return `${retour ? `<a class="bouton-picto" href="#/" aria-label="Retour au tournoi">${P('gauche')}</a>` : ''}<div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${
      sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''
    }</div><button class="bouton${large() ? ' bouton--discret' : '-picto'} sv-partager" type="button" data-partager aria-label="Partager">${P('partager')}${
      large() ? '<span class="bouton__nom">Partager</span>' : ''
    }</button>`;
  }

  function dessiner() {
    const page = document.getElementById('sv-page'),
      tete = document.getElementById('sv-entete');
    if (V.etat !== 'pret') {
      tete.innerHTML = `<div class="entete__titres"><h1 class="entete__titre">Tournoi</h1></div>`;
      page.innerHTML =
        V.etat === 'erreur'
          ? vide('attention', 'Tournoi indisponible', V.erreur)
          : vide('chargement', 'Chargement du tournoi', 'Les scores arrivent…');
      S.init(page);
      return;
    }
    const t = T().tournament;
    const route = location.hash.match(/^#\/paire\/([\w-]+)/);
    const bandeau =
      (V.demo
        ? `<div class="bandeau">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Tournoi de démonstration</span><span class="bandeau__detail">La vraie page s’ouvre avec le lien donné par le juge-arbitre.</span></span></div>`
        : '') +
      (V.horsLigne
        ? `<div class="bandeau">${P('horsligne')}<span class="bandeau__textes"><span class="bandeau__titre">Connexion perdue</span><span class="bandeau__detail">Les scores reprennent dès que le réseau revient.</span></span></div>`
        : '');
    if (route) {
      const p = M.paire(route[1]);
      const pl = p && (T().poules || []).find(x => (x.pairs || []).includes(p.id));
      let sous = '';
      if (pl) {
        const r = E.pouleStandings(T(), D.R, pl.id).rows.find(x => x.pair === p.id);
        sous = `Poule ${pl.id}${r ? ` · ${r.rank}${r.rank === 1 ? 're' : 'e'}` : ''}`;
      }
      tete.innerHTML = entete(
        p ? M.nomPaire(p.id) : 'Paire',
        sous || [t.category, t.name].filter(Boolean).join(' · '),
        true
      );
      tete.classList.add('entete--sous-page');
      page.innerHTML = bandeau + `<div class="sv-colonne sv-colonne--etroite">${fichePaire(route[1])}</div>`;
    } else {
      tete.classList.remove('entete--sous-page');
      const sous = [
        t.category,
        large() && t.dateStart ? PI.jourLong(t.dateStart).toLowerCase() : '',
        large() ? t.club : '',
        etatTournoi().toLowerCase()
      ]
        .filter(Boolean)
        .join(' · ');
      tete.innerHTML = entete(t.name || 'Tournoi', PI.maj(sous), false);
      const aPoules = (T().poules || []).length > 0;
      const blocTableau = () =>
        (aPoules
          ? segments(
              'sous',
              [
                ['final', 'Tableau final'],
                ['poules', 'Poules']
              ],
              V.sous
            )
          : '') + (aPoules && V.sous === 'poules' ? poules() : tableau());
      if (large())
        page.innerHTML =
          bandeau +
          `<div class="sv-colonnes"><section><h2 class="sv-section">Terrains</h2>${terrains()}${resultats(4)}</section><section>${
            aPoules ? blocTableau() : `<h2 class="sv-section sv-section--tete">Tableau final</h2>${tableau()}`
          }</section><section>${aSuivre()}${surTelephone()}</section></div>`;
      else
        page.innerHTML =
          bandeau +
          segments(
            'vue',
            [
              ['terrains', 'Terrains'],
              ['tableau', 'Tableau'],
              ['programme', 'Programme']
            ],
            V.vue
          ) +
          `<div class="sv-colonne">${V.vue === 'terrains' ? terrains() + resultats() : V.vue === 'tableau' ? blocTableau() : programme()}</div>`;
    }
    document.title = `${t.name || 'Tournoi'} · en direct`;
    S.init(page);
  }

  /* ---------- gestes ---------- */
  document.addEventListener('click', async ev => {
    const seg = ev.target.closest('[data-seg] .segment');
    if (seg) {
      V[seg.closest('[data-seg]').dataset.seg] = seg.dataset.valeur;
      dessiner();
      return;
    }
    const s = ev.target.closest('[data-suivre]');
    if (s) {
      const id = s.dataset.suivre;
      if (suivie() === id) localStorage.removeItem(SUIVIE);
      else localStorage.setItem(SUIVIE, id);
      dessiner();
      S.message({ etat: 'reussi', titre: suivie() ? 'Paire suivie' : 'Tu ne suis plus cette paire' });
      return;
    }
    if (ev.target.closest('[data-partager]')) {
      const url = location.href.replace(/#.*$/, '');
      if (navigator.share) navigator.share({ title: T() ? T().tournament.name : 'Tournoi', url }).catch(() => {});
      else {
        try {
          await navigator.clipboard.writeText(url);
          S.message({ etat: 'reussi', titre: 'Adresse copiée', detail: 'Colle-la dans un message.' });
        } catch (e) {
          S.message({ etat: 'erreur', titre: 'Copie impossible', detail: url });
        }
      }
    }
  });
  addEventListener('hashchange', () => {
    dessiner();
    scrollTo(0, 0);
  });
  let largeAvant = large();
  addEventListener('resize', () => {
    if (large() !== largeAvant) {
      largeAvant = large();
      dessiner();
    }
  });
  dessiner();
  demarrer();
})();
