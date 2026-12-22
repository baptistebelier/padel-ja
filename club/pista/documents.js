/* Nouvelle /Pista — pista/documents.js : les documents du tournoi (22/12/2026), écrits de zéro.
   Un seul écran : on choisit le document, on voit la feuille, on l'imprime (ou PDF), on en fait des images
   verticales (story, WhatsApp) ou un tableur. Le club est en grand en haut, /Pista reste discret en pied.
   Chaque document est décrit une fois (sections : titre, colonnes, lignes) ; la feuille, l'image et le tableur
   se servent de la même description. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const SD = (PI.S.documents = { doc: '' });
  const reels = () => D.T.matches.filter(M.reel);
  const inverse = r => (r.state === 'done' ? E.winnerScoreText(r) : r.state === 'live' ? 'En cours' : '');
  const lignePaire = (p, i) => [
    i + 1,
    PI.nomComplet(p.p1),
    p.p1.rank || 'NC',
    PI.nomComplet(p.p2),
    p.p2.rank || 'NC',
    E.weightLabel(p)
  ];
  const COL_PAIRE = ['N°', 'Joueur 1', 'Classement', 'Joueur 2', 'Classement', 'Poids'];

  /* chaque document : [clé, nom, { portrait, sections() }] ; section = { titre, colonnes, lignes } */
  const DOCS = {
    convocations: {
      nom: 'Convocations',
      portrait: true,
      sections: () => {
        const c = E.convocState(D.T);
        return c
          ? c.groupes.map(g => ({
              titre: `${PI.heure(g.convoc)} · premier match ${PI.heure(g.match)}`,
              colonnes: ['Paire'],
              lignes: g.ids.map(id => [M.nomPaire(id)]).sort((a, b) => a[0].localeCompare(b[0], 'fr'))
            }))
          : [];
      }
    },
    pointage: {
      nom: 'Feuille de pointage',
      portrait: true,
      sections: () => {
        const c = E.convocState(D.T);
        return c
          ? c.groupes.map(g => ({
              titre: `Convoqués à ${PI.heure(g.convoc)}`,
              colonnes: ['Là', 'Joueur 1', 'Là', 'Joueur 2'],
              lignes: g.ids
                .map(id => ({ p: M.paire(id), j: (c.suivi[id] || {}).j || [] }))
                .filter(x => x.p)
                .map(x => [x.j[0] ? '✓' : '☐', PI.nomComplet(x.p.p1), x.j[1] ? '✓' : '☐', PI.nomComplet(x.p.p2)])
                .sort((a, b) => a[1].localeCompare(b[1], 'fr'))
            }))
          : [];
      }
    },
    tableau: { nom: 'Tableau', libre: () => PI.vueArbre(), sections: () => parTour(m => m.phase !== 'P') },
    poules: {
      nom: 'Poules',
      libre: () => PI.vuePoules(),
      si: () => D.T.poules.length,
      sections: () =>
        D.T.poules.map(p => ({
          titre: E.pouleLabel(p),
          colonnes: ['Place', 'Paire', 'Joués', 'Gagnés', 'Points'],
          lignes: E.pouleStandings(D.T, D.R, p.id).rows.map(x => [x.rank, M.nomPaire(x.pair), x.played, x.won, x.pts])
        }))
    },
    programmation: {
      nom: 'Programme',
      sections: () => {
        const tl = M.horaires();
        return D.T.courts.map(c => ({
          titre: c.name,
          colonnes: ['Heure', 'Match', 'Tour', 'Équipe 1', 'Équipe 2', 'Format', 'Score'],
          lignes: reels()
            .filter(m => m.court === c.id)
            .sort((a, b) => a.order - b.order)
            .map(m => [
              m.startedAt ? PI.heure(m.startedAt) : tl[m.id] ? PI.heure(tl[m.id].start) : '',
              'M' + m.num,
              E.matchLabel(m),
              M.cote(m, 'A'),
              M.cote(m, 'B'),
              D.R[m.id].fk,
              inverse(D.R[m.id])
            ])
        }));
      }
    },
    resultats: { nom: 'Résultats', sections: () => parTour(m => M.etat(m) === 'done') },
    classement: {
      nom: 'Classement',
      portrait: true,
      sections: () => {
        const l = E.finalResults(D.T, D.R).filter(r => r.exact);
        return l.length
          ? [
              {
                titre: '',
                colonnes: ['Place', 'Paire', 'Points FFT'],
                lignes: l.map(r => [r.place, M.nomPaire(r.pair), r.points || 0])
              }
            ]
          : [];
      }
    },
    inscrits: {
      nom: 'Inscrits',
      portrait: true,
      sections: () => {
        const s = E.selection(D.T);
        return [
          ['Paires retenues', s.main],
          ['Liste d’attente', s.waiting],
          ['Forfaits', s.withdrawn]
        ]
          .filter(x => x[1].length)
          .map(([titre, l]) => ({ titre, colonnes: COL_PAIRE, lignes: l.map(lignePaire) }));
      }
    }
  };
  function parTour(garder) {
    const g = {};
    reels()
      .filter(garder)
      .sort((a, b) => a.num - b.num)
      .forEach(m => {
        const r = D.R[m.id],
          ok = r.state === 'done';
        (g[E.matchLabel(m)] = g[E.matchLabel(m)] || []).push([
          'M' + m.num,
          ok ? M.nomPaire(r.winner) : M.cote(m, 'A'),
          ok ? M.nomPaire(r.loser) : M.cote(m, 'B'),
          inverse(r)
        ]);
      });
    return Object.entries(g).map(([titre, lignes]) => ({
      titre,
      colonnes: ['Match', 'Vainqueur', 'Battu', 'Score'],
      lignes
    }));
  }
  const liste = () => Object.entries(DOCS).filter(([, d]) => !d.si || d.si());
  const choisi = () => {
    if (!DOCS[SD.doc] || (DOCS[SD.doc].si && !DOCS[SD.doc].si()))
      SD.doc =
        { preparer: 'inscrits', convocations: 'convocations', jourj: 'programmation', tableaux: 'classement' }[
          M.etape()
        ] || 'inscrits';
    return DOCS[SD.doc];
  };
  const infos = () => {
    const t = D.T.tournament;
    return [
      (D.simu ? 'Prévision · ' : '') + [t.category, t.gender].filter(Boolean).join(' '),
      t.dateStart ? PI.jourLong(t.dateStart) : ''
    ]
      .filter(Boolean)
      .join(' · ');
  };
  // un logo sûr : une image rangée sur le serveur ou incluse, jamais une adresse arbitraire
  const image = u =>
    /^(\/api\/img\/|\/api\/medias\/|data:image\/(png|jpe?g|webp|svg\+xml)[;,])/.test(u || '') ? u : '';
  const logo = () => image(D.T.tournament.logo) || image(D.T.tournament.logoDark);

  function table(s) {
    return `${s.titre ? `<h3>${esc(s.titre)}</h3>` : ''}<table><thead><tr>${s.colonnes.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.lignes.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  PI.ECRANS.documents = {
    menu: 'tournoi',
    parent: 'tournoi',
    tournoi: true,
    titre: () => ['Documents', D.T ? D.T.tournament.name : ''],
    outils: () =>
      `<button class="bouton bouton--principal" type="button" data-a="imprimer">${P('document')}<span class="bouton__nom">Imprimer ou PDF</span></button>`,
    corps: () => {
      const d = choisi(),
        s = d.sections(),
        t = D.T.tournament,
        l = logo(),
        plein = s.some(x => x.lignes.length);
      return `<div class="filtres pi-filtres" role="radiogroup" aria-label="Document">${liste()
        .map(
          ([k, x]) =>
            `<button class="filtre" type="button" role="radio" aria-checked="${k === SD.doc}" data-a="document" data-v="${k}">${x.nom}</button>`
        )
        .join('')}</div>
        ${
          plein
            ? `<div class="pi-docs-actions"><button class="bouton bouton--surface" type="button" data-a="imagesDoc">${P('photo')}<span>Images</span></button><button class="bouton bouton--surface" type="button" data-a="tableur">${P('tableau')}<span>Tableur</span></button></div>
        <article class="pi-feuille${d.portrait ? ' pi-feuille--portrait' : ''}" data-mode="jour"><header class="pi-feuille__tete">${l ? `<img src="${esc(l)}" alt="${esc(t.club || '')}">` : `<strong>${esc(t.club || '')}</strong>`}<div><h2>${esc(d.nom)}</h2><p>${esc(t.name)}</p><p>${esc(infos())}</p></div></header>${d.libre ? d.libre() : s.map(table).join('')}<footer class="pi-feuille__pied"><span>${esc(t.ja ? 'Juge-arbitre : ' + t.ja : '')}</span><span>/Pista</span></footer></article>`
            : PI.etat('document', 'Rien à imprimer pour l’instant', `« ${d.nom} » se remplit au fil du tournoi.`)
        }
        ${D.mode === 'live' && !D.simu ? `<a class="bouton bouton--discret bouton--plein" href="/api/t/${encodeURIComponent(D.tid)}/export" download>${P('telecharger')}<span class="bouton__nom">Fichier complet du tournoi</span></a>` : ''}`;
    }
  };
  PI.A.documents = () => PI.aller('documents');
  PI.A.document = d => {
    SD.doc = d.v;
    PI.redessiner();
  };
  PI.A.imprimer = () => {
    if (!document.querySelector('.pi-feuille'))
      return window.Socle.message({ etat: 'info', titre: 'Rien à imprimer pour l’instant' });
    let s = document.getElementById('pi-sens');
    if (!s) {
      s = document.createElement('style');
      s.id = 'pi-sens';
      document.head.append(s);
    }
    s.textContent = `@page { size: A4 ${choisi().portrait ? 'portrait' : 'landscape'}; margin: 12mm; }`;
    print();
  };
  const nomFichier = () =>
    PI.plat(D.T.tournament.name + ' ' + choisi().nom)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  const telecharger = (blob, nom) => {
    const u = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = u;
    a.download = nom;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  };
  /* tableur : une cellule qui commence par = + - @ serait lue comme une formule par Excel, on la neutralise */
  const cellule = v => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t]/.test(s) && !/^[+-]?\d+([.,]\d+)?$/.test(s)) s = '’' + s;
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  PI.A.tableur = () => {
    const txt = choisi()
      .sections()
      .map(s =>
        [s.titre ? [s.titre] : null, s.colonnes, ...s.lignes]
          .filter(Boolean)
          .map(l => l.map(cellule).join(';'))
          .join('\r\n')
      )
      .join('\r\n\r\n');
    telecharger(new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' }), nomFichier() + '.csv');
  };

  /* ---------- images 1080 × 1920, dessinées une à une ---------- */
  async function images() {
    const W = 1080,
      H = 1920,
      css = getComputedStyle(document.documentElement),
      c = n => css.getPropertyValue(n).trim(),
      fond = c('--c-structure') || '#4a1524',
      encre = c('--c-on-structure') || '#ffffff',
      doux = c('--c-on-structure-secondary') || encre,
      titre = c('--font-titre') || 'Anton, sans-serif',
      corps = c('--font-texte') || 'Work Sans, sans-serif',
      t = D.T.tournament;
    await document.fonts.ready;
    let img = null;
    if (logo()) {
      img = new Image();
      img.src = logo();
      await img.decode().catch(() => (img = null));
    }
    const pages = [];
    let x, y;
    const coupe = (s, max) => {
      let v = String(s);
      while (v.length > 1 && x.measureText(v).width > max) v = v.slice(0, -2).trimEnd() + '…';
      return v;
    };
    const page = () => {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      x = cv.getContext('2d');
      x.fillStyle = fond;
      x.fillRect(0, 0, W, H);
      x.textBaseline = 'alphabetic';
      if (img) {
        const k = Math.min(420 / img.width, 170 / img.height);
        x.fillStyle = '#ffffff';
        x.fillRect(80, 110, img.width * k + 40, img.height * k + 40);
        x.drawImage(img, 100, 130, img.width * k, img.height * k);
      } else {
        x.fillStyle = encre;
        x.font = `64px ${titre}`;
        x.fillText(coupe((t.club || '').toUpperCase(), W - 160), 80, 230);
      }
      x.fillStyle = encre;
      x.font = `112px ${titre}`;
      x.fillText(coupe(choisi().nom.toUpperCase(), W - 160), 80, 470);
      x.font = `600 40px ${corps}`;
      x.fillText(coupe(t.name, W - 160), 80, 540);
      x.fillStyle = doux;
      x.font = `34px ${corps}`;
      x.fillText(coupe(infos(), W - 160), 80, 592);
      x.fillText('/Pista', W - 180, H - 90);
      pages.push(cv);
      y = 680;
    };
    const HAUT = 66;
    page();
    for (const s of choisi().sections()) {
      const entete = suite => {
        if (!s.titre) return;
        x.fillStyle = encre;
        x.font = `48px ${titre}`;
        x.fillText(coupe((s.titre + (suite ? ' (suite)' : '')).toUpperCase(), W - 160), 80, y + 48);
        y += 84;
      };
      if (y + 84 + 2 * HAUT > H - 160) page();
      entete();
      for (const l of s.lignes) {
        if (y + HAUT > H - 160) {
          page();
          entete(true);
        }
        // la dernière cellule (score, points, poids) à droite, le reste à gauche
        const der = l.length > 1 ? String(l[l.length - 1]) : '',
          reste = (l.length > 1 ? l.slice(0, -1) : l).filter(v => v !== '').join('  ·  ');
        x.fillStyle = encre;
        x.font = `600 34px ${corps}`;
        const lg = der ? x.measureText(der).width : 0;
        if (der) x.fillText(der, W - 80 - lg, y + 42);
        x.font = `34px ${corps}`;
        x.fillText(coupe(reste, W - 180 - lg), 80, y + 42);
        y += HAUT;
      }
      y += 30;
    }
    return Promise.all(pages.map(p => new Promise(ok => p.toBlob(ok, 'image/jpeg', 0.92))));
  }
  PI.A.imagesDoc = async (d, bouton) => {
    await window.Socle.occupe(bouton, async () => {
      const l = (await images()).map((b, i) => new File([b], `${nomFichier()}-${i + 1}.jpg`, { type: 'image/jpeg' }));
      if (!PI.large() && navigator.canShare && navigator.canShare({ files: l }))
        await navigator.share({ files: l }).catch(() => {});
      else l.forEach(f => telecharger(f, f.name));
      window.Socle.message({
        etat: 'reussi',
        titre: l.length > 1 ? l.length + ' images prêtes' : 'Image prête',
        duree: 3000
      });
    }).catch(e => {
      console.error(e);
      window.Socle.message({ etat: 'erreur', titre: 'L’image n’a pas pu être créée', detail: 'Utilise le PDF.' });
    });
  };
})();
