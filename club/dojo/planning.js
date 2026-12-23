/* Nouvelle /Dojo — dojo/planning.js : le Planning (maquettes Figma 19:500, 30:3467 et 20:1872).
   Jour : la bande des 7 jours puis les séances du jour choisi. Semaine : une colonne par jour, même au téléphone. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const S = (DJ.S.plan = { vue: '', jour: '', tous: false });
  const vue = () => S.vue || (DJ.large() ? 'semaine' : 'jour');
  const jour = () => S.jour || DJ.auj();
  const lundi = () => DJ.lundi(jour());
  const qui = () => (S.tous ? 'tous' : 'moi');

  function titre() {
    const l = lundi(),
      fin = DJ.plus(l, 6),
      dl = DJ.date(l),
      df = DJ.date(fin);
    const semaine =
      dl.getMonth() === df.getMonth()
        ? `${dl.getDate()} – ${df.getDate()} ${DJ.MOIS[df.getMonth()]}`
        : `${dl.getDate()} ${DJ.moisCourt(dl.getMonth())} – ${df.getDate()} ${DJ.moisCourt(df.getMonth())}`;
    const l7 = M.partout(l, fin, qui()).filter(x => !x.annulee),
      min = l7.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
    return [
      vue() === 'jour' ? (DJ.large() ? DJ.jourLong : DJ.jourCourt)(jour()) : semaine,
      `${DJ.pluriel(l7.length, 'séance')} · ${DJ.duree(min)}${DJ.large() ? ' cette semaine' : ''}`
    ];
  }

  function barre() {
    const v = vue();
    return `<div class="dj-plan-barre">
      <div class="segments" role="radiogroup" aria-label="Affichage" data-choix="plan-vue">
        <button class="segment" type="button" role="radio" aria-checked="${v === 'jour'}" data-valeur="jour">Jour</button>
        <button class="segment" type="button" role="radio" aria-checked="${v === 'semaine'}" data-valeur="semaine">Semaine</button>
      </div>
      <button class="filtre" type="button" aria-pressed="${S.tous}" data-a="planTous">${S.tous ? P('cocher') : ''}Tout le club</button>
      <div class="dj-plan-barre__nav">
        ${jour() !== DJ.auj() ? `<button class="bouton bouton--discret bouton--petit" type="button" data-a="planAuj">Aujourd’hui</button>` : ''}
        <button class="bouton-picto" type="button" data-a="planPas" data-n="-1" aria-label="${v === 'jour' ? 'Jour' : 'Semaine'} précédent${v === 'jour' ? '' : 'e'}">${P('gauche')}</button>
        <button class="bouton-picto" type="button" data-a="planPas" data-n="1" aria-label="${v === 'jour' ? 'Jour' : 'Semaine'} suivant${v === 'jour' ? '' : 'e'}">${P('droite')}</button>
      </div>
    </div>`;
  }

  function vueJour() {
    const l = lundi(),
      j = jour();
    const bande = `<div class="dj-jours" role="group" aria-label="Jours de la semaine">${[0, 1, 2, 3, 4, 5, 6]
      .map(i => {
        const d = DJ.plus(l, i),
          a = M.partout(d, d, qui()).some(x => !x.annulee) || !!M.tournois(d).length;
        return `<button class="jour-sem" type="button" data-a="planJour" data-id="${d}" aria-pressed="${d === j}"${a ? ' data-seance' : ''}${d === DJ.auj() ? ' aria-current="date"' : ''}><span class="jour-sem__nom">${DJ.JOURS[DJ.date(d).getDay()].slice(0, 3)}</span><span class="jour-sem__num">${DJ.date(d).getDate()}</span></button>`;
      })
      .join('')}</div>`;
    const l1 = M.partout(j, j, qui());
    const conge = DJ.congeDu(j),
      bloques = DJ.creneauxDu(j),
      tournois = M.tournois(j);
    return (
      bande +
      (conge ? `<p class="carte dj-conge">${P('agenda')}${esc(conge.nom || 'Vacances')}</p>` : '') +
      (bloques.length
        ? `<div class="liste dj-bloques">${bloques.map(b => `<button class="ligne" type="button" data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${j}"><span class="dj-heure">${DJ.heure(b.du)}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.nomCreneau(b.c))}</span><span class="ligne__detail">Jusqu’à ${DJ.heure(b.au)}</span></span>${P('interdit')}</button>`).join('')}</div>`
        : '') +
      (l1.length
        ? `<div class="liste">${l1.map(x => DJ.ligneSeance(x)).join('')}</div>`
        : tournois.length
          ? ''
          : DJ.etat('agenda', 'Pas de séance ce jour-là', 'Choisis un autre jour ou pose un nouveau cours.')) +
      (tournois.length
        ? `<h2 class="dj-section">Au club</h2><div class="liste">${tournois.map(DJ.ligneTournoi).join('')}</div>`
        : '')
    );
  }

  /* deux séances au même moment se partagent la largeur du jour : renvoie, pour chacune, son rang et le nombre de rangs */
  const partage = l => {
    const pos = new Map();
    let paquet = [],
      fin = -1;
    const clore = () => {
      const n = Math.max(1, ...paquet.map(x => x.rang + 1));
      paquet.forEach(x =>
        pos.set(x.id, `left:calc(${(x.rang * 100) / n}% + 2px);width:calc(${100 / n}% - 4px);right:auto;`)
      );
      paquet = [];
    };
    l.slice()
      .sort((a, b) => a.m - b.m)
      .forEach(x => {
        if (x.m >= fin) clore();
        const pris = new Set(paquet.filter(y => y.f > x.m).map(y => y.rang));
        let rang = 0;
        while (pris.has(rang)) rang++;
        paquet.push({ id: x.id, f: x.f, rang });
        fin = Math.max(fin, x.f);
      });
    clore();
    return pos;
  };
  function vueSemaine() {
    const l = lundi(),
      jours = [0, 1, 2, 3, 4, 5, 6].map(i => DJ.plus(l, i)),
      tout = M.partout(l, DJ.plus(l, 6), qui());
    // les heures affichées : de la première à la dernière séance de la semaine (au moins 9 h – 21 h)
    let h0 = 9,
      h1 = 21;
    tout.forEach(x => {
      const m = DJ.minutes(x.h);
      h0 = Math.min(h0, Math.floor(m / 60));
      h1 = Math.max(h1, Math.ceil((m + window.REGLES.durMin(x.dur)) / 60));
    });
    jours.forEach(d =>
      [...DJ.creneauxDu(d), ...M.tournois(d).filter(b => b.fixe)].forEach(b => {
        h0 = Math.min(h0, Math.floor(b.du / 60));
        h1 = Math.max(h1, Math.ceil(b.au / 60));
      })
    );
    const haut = `calc(${h1 - h0} * var(--pas))`,
      y = m => `calc(${(m - h0 * 60) / 60} * var(--pas))`;
    const maintenant = new Date(),
      minNow = maintenant.getHours() * 60 + maintenant.getMinutes();
    const tetes =
      '<span></span>' +
      jours
        .map(d => {
          const dd = DJ.date(d);
          const c = DJ.congeDu(d);
          return `<span class="dj-semaine__jour"${c ? ` data-conge title="${esc(c.nom || 'Vacances')}"` : ''}${d === DJ.auj() ? ' aria-current="date"' : ''}>${DJ.JOURS[dd.getDay()].slice(0, 3)} ${dd.getDate()}</span>`;
        })
        .join('');
    const heures = [];
    for (let h = h0; h <= h1; h++)
      heures.push(`<span class="dj-semaine__heure" style="top:${y(h * 60)}">${h} h</span>`);
    const traits = [];
    for (let h = h0; h <= h1; h++) traits.push(`<span class="dj-semaine__trait" style="top:${y(h * 60)}"></span>`);
    const cols = jours
      .map(d => {
        const tournois = M.tournois(d).filter(b => b.fixe);
        const pos = partage(
          tout
            .filter(x => x.d === d)
            .map(x => {
              const m = DJ.minutes(x.h);
              return { id: x.id, m, f: m + (window.REGLES.durMin(x.dur) || 60) };
            })
            .concat(DJ.creneauxDu(d).map(b => ({ id: 'c:' + b.c.id, m: b.du, f: b.au })))
            .concat(tournois.map(b => ({ id: 't:' + b.id, m: b.du, f: b.au })))
        );
        const blocs = tout
          .filter(x => x.d === d)
          .map(x => {
            const m = DJ.minutes(x.h),
              dur = window.REGLES.durMin(x.dur) || 60,
              enCours = d === DJ.auj() && minNow >= m && minNow < m + dur;
            const genre = x.annulee
              ? ' dj-bloc--annule'
              : enCours
                ? ' dj-bloc--maintenant'
                : x.coach !== DJ.D.moi
                  ? ' dj-bloc--autre'
                  : '';
            return `<a class="dj-bloc${genre}" draggable="false"${x.annulee || x.club ? '' : ` data-glisse="${esc(x.id)}"`} href="#/seance/${encodeURIComponent(x.id)}" style="${pos.get(x.id)}top:${y(m)};height:calc(${dur / 60} * var(--pas) - 3px)" title="${esc(x.g.name + ' · ' + x.h)}"><b>${esc(x.g.name)}</b><span>${esc(x.h)}${x.club ? ' · ' + esc(x.club.name) : ''}${x.annulee ? ' · annulée' : ''}</span></a>`;
          })
          .join('');
        const bloques = DJ.creneauxDu(d)
          .map(
            b =>
              `<button class="dj-bloc dj-bloc--bloque" type="button" data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${d}" style="${pos.get('c:' + b.c.id)}top:${y(b.du)};height:calc(${(b.au - b.du) / 60} * var(--pas) - 3px)"><b>${esc(DJ.nomCreneau(b.c))}</b><span>${DJ.heure(b.du)}</span></button>`
          )
          .join('');
        const blocsT = tournois
          .map(
            b =>
              `<button class="dj-bloc dj-bloc--tournoi" type="button" data-a="tournoi" data-id="${esc(b.id)}" data-dans="${esc(b.dans || '')}" style="${pos.get('t:' + b.id)}top:${y(b.du)};height:calc(${(b.au - b.du) / 60} * var(--pas) - 3px)" title="${esc(b.nom)}"><b>${esc(b.nom)}</b><span>${DJ.heure(b.du)} · /Pista${DJ.D.tous ? ' · ' + esc(DJ.D.nomDe(b.dans)) : ''}</span></button>`
          )
          .join('');
        return `<div class="dj-semaine__col" data-jour="${d}" data-h0="${h0}" data-h1="${h1}"${DJ.congeDu(d) ? ' data-conge' : ''} style="height:${haut}">${traits.join('')}${blocsT}${bloques}${blocs}</div>`;
      })
      .join('');
    // tournois sans heure de début (tournois internes sur plusieurs semaines) : au-dessus de la grille
    const longs = jours.map(d => M.tournois(d).filter(b => !b.fixe)),
      bande = longs.some(l => l.length)
        ? '<span></span>' +
          longs
            .map(
              l =>
                `<div class="dj-semaine__longs">${l.map(b => `<button class="dj-long" type="button" data-a="tournoi" data-id="${esc(b.id)}" data-dans="${esc(b.dans || '')}" title="${esc(b.nom)}">${esc(b.nom)}</button>`).join('')}</div>`
            )
            .join('')
        : '';
    return `<div class="dj-semaine" role="grid" aria-label="Semaine">${tetes}${bande}<div class="dj-semaine__heures" style="height:${haut}">${heures.join('')}</div>${cols}</div>`;
  }

  DJ.ECRANS.planning = {
    titre,
    corps: () => barre() + (vue() === 'jour' ? vueJour() : vueSemaine())
  };

  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-choix="plan-vue"]')) return;
    S.vue = ev.detail.valeur;
    DJ.redessiner();
  });
  /* ---------- la grille : toucher une case vide, glisser une séance ---------- */
  /* minutes à la hauteur du doigt, au quart d'heure (ou à la demi-heure pour une case vide) */
  const minutesA = (col, yy, pas) => {
    const r = col.getBoundingClientRect(),
      h0 = +col.dataset.h0,
      h1 = +col.dataset.h1;
    const m = h0 * 60 + ((yy - r.top) / r.height) * (h1 - h0) * 60;
    return Math.max(h0 * 60, Math.min(h1 * 60 - pas, Math.round(m / pas) * pas));
  };
  let vientDeGlisser = false;
  document.addEventListener(
    'click',
    ev => {
      if (!vientDeGlisser) return;
      vientDeGlisser = false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
    },
    true
  );
  document.addEventListener('click', ev => {
    const col = ev.target.closest('.dj-semaine__col');
    if (!col || ev.target.closest('.dj-bloc')) return;
    const m = minutesA(col, ev.clientY - 14, 30);
    DJ.A.nouveau({ jour: col.dataset.jour, h: DJ.heure(m) });
  });
  /* à la souris ou au stylet ; au doigt, la page défile et « Déplacer » se trouve dans la séance */
  document.addEventListener('pointerdown', ev => {
    const bloc = ev.target.closest('[data-glisse]');
    if (!bloc || ev.button || ev.pointerType === 'touch') return;
    const x0 = ev.clientX,
      y0 = ev.clientY,
      prise = y0 - bloc.getBoundingClientRect().top;
    let cible = null;
    const bouge = e => {
      if (!DJ.enGlisse) {
        if (Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
        DJ.enGlisse = true;
        bloc.classList.add('dj-bloc--glisse');
      }
      e.preventDefault();
      const cols = [...document.querySelectorAll('.dj-semaine__col')],
        col = cols.find(c => {
          const r = c.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX < r.right;
        });
      if (!col) return;
      const m = minutesA(col, e.clientY - prise, 15);
      cible = { jour: col.dataset.jour, m };
      if (bloc.parentElement !== col) col.appendChild(bloc);
      bloc.style.left = '2px';
      bloc.style.width = 'calc(100% - 4px)';
      bloc.style.top = `calc(${(m - col.dataset.h0 * 60) / 60} * var(--pas))`;
      bloc.querySelector('span').textContent = DJ.heure(m);
    };
    const fin = annule => {
      removeEventListener('pointermove', bouge);
      removeEventListener('pointerup', lache);
      removeEventListener('pointercancel', stop);
      removeEventListener('keydown', echap);
      if (!DJ.enGlisse) return;
      DJ.enGlisse = false;
      vientDeGlisser = true;
      setTimeout(() => (vientDeGlisser = false), 50);
      const x = M.trouver(bloc.dataset.glisse);
      if (!annule && x && cible && (cible.jour !== x.d || cible.m !== DJ.minutes(x.h)))
        poser(x, cible.jour, DJ.heure(cible.m));
      DJ.dessiner();
    };
    const lache = () => fin(false),
      stop = () => fin(true),
      echap = e => e.key === 'Escape' && fin(true);
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', lache);
    addEventListener('pointercancel', stop);
    addEventListener('keydown', echap);
  });
  function poser(x, jour2, h) {
    if (M.inscriptionsFigees(x.id)) return;
    const refus = t => window.Socle.message({ etat: 'erreur', titre: t });
    if (jour2 !== x.d && M.seances(jour2, jour2, 'tous').some(s => s.g.id === x.g.id))
      return refus('Ce groupe a déjà une séance ce jour-là');
    const m = DJ.minutes(h),
      fin = m + window.REGLES.durMin(x.dur);
    const autre = M.partout(jour2, jour2, 'moi', true).find(
      s => s.id !== x.id && !s.annulee && DJ.minutes(s.h) < fin && DJ.minutes(s.h) + window.REGLES.durMin(s.dur) > m
    );
    // « Annuler » remet le groupe et la séance exactement comme avant
    const coll = M.coll(x.g),
      avant = DJ.copie(DJ.D.get(coll, x.g.id)),
      seance = x.s ? DJ.copie(x.s) : null;
    M.deplacer(x, jour2, h, x.lieu);
    window.Socle.message({
      etat: autre ? 'attention' : 'reussi',
      titre: `${DJ.jourCourt(jour2)}, ${h}`,
      detail: autre ? `En même temps que ${autre.g.name}` : 'Séance déplacée. Tes élèves ne sont pas prévenus.',
      action: {
        nom: 'Annuler',
        faire: msg => {
          DJ.D.modifier(coll, x.g.id, g => {
            Object.keys(g).forEach(k => k in avant || delete g[k]);
            Object.assign(g, avant);
          });
          if (seance && jour2 !== x.d) {
            const s = M.seance(M.groupe(x.g.id), jour2) || DJ.D.get('seance', M.idSeance(x.g, jour2));
            if (s) DJ.D.supprimer('seance', s.id);
            DJ.D.modifier('seance', seance.id, n => Object.assign(n, seance));
          }
          msg.fermer();
        }
      }
    });
  }

  DJ.A.planJour = d => {
    S.jour = d.id;
    DJ.redessiner();
  };
  DJ.A.planPas = d => {
    S.jour = DJ.plus(jour(), (vue() === 'jour' ? 1 : 7) * +d.n);
    DJ.redessiner();
  };
  DJ.A.planAuj = () => {
    S.jour = '';
    DJ.redessiner();
  };
  DJ.A.planTous = () => {
    S.tous = !S.tous;
    DJ.redessiner();
  };
})();
