/* Nouvelle /Dojo — dojo/feuilles.js : Reporter, Déplacer, Remplaçant et Noter un paiement
   (maquettes Figma 30:3826, 30:4345, 30:4481, 30:4648).
   Chaque changement s'écrit comme l'écrit le serveur (lib/mcp-outils.js, coach_deplacer_seance ; lib/mcp.js,
   coach_marquer_paye) : skip, extra, hr, du, loc et cycles dans le groupe, la séance déplacée avec son thème et son appel. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;

  /* ---------- règles d'écriture ---------- */
  /* la date d'un cours ouvert appartient à ses inscriptions : le serveur annulerait un cours déplacé à la main */
  M.inscriptionsFigees = id => {
    const x = M.trouver(id);
    if (!x || !x.g.nv) return false;
    window.Socle.message({
      etat: 'info',
      titre: 'Cours ouvert aux inscriptions',
      detail: 'Retire cette date dans Groupes, puis propose-en une autre.',
      action: { nom: 'Voir', faire: h => (h.fermer(), DJ.aller('collectif', x.g.nv)) }
    });
    return true;
  };
  M.coll = g => (D.get('group', g.id) ? 'group' : 'cours');
  M.lieux = () => {
    const l = new Set(['En salle', 'Extérieur']);
    M.groupes().forEach(g => {
      if (g.defLoc) l.add(g.defLoc);
      Object.values(g.loc || {}).forEach(v => v && l.add(v));
    });
    return [...l];
  };
  M.enseignants = () => {
    const l = new Set(Object.keys(D.roles || {}).filter(k => /coach|prof|ens/.test(D.roles[k])));
    M.groupes().forEach(g => g.coach && l.add(g.coach));
    return [...l].sort((a, b) => M.nom(a).localeCompare(M.nom(b), 'fr'));
  };
  /* prévient les élèves d'un cours : dans la discussion du groupe s'il en a une, sinon un message à chacun */
  M.prevenir = (g, txt) => {
    const at = Date.now();
    if (D.get('chan', g.id))
      D.modifier('msg', DJ.nouvelId('m'), m => Object.assign(m, { ref: 'c:' + g.id, by: D.moi, x: txt, at }));
    else
      M.eleves(g).forEach(k =>
        D.modifier('suivi', DJ.nouvelId('s'), s => Object.assign(s, { to: k, by: D.moi, k: 'msg', txt, at }))
      );
  };
  const retire = (g, d) => {
    (g.cycles || []).forEach(c => (c.dates = (c.dates || []).filter(x => x !== d)));
    if ((g.extra || []).includes(d)) g.extra = g.extra.filter(x => x !== d);
    if (g.hr) delete g.hr[d];
    if (g.du) delete g.du[d];
    if (R.trainOn(g, d)) g.skip = (g.skip || []).concat(d);
  };
  const pose = (g, d) => {
    g.skip = (g.skip || []).filter(x => x !== d);
    if (!R.trainOn(g, d)) g.extra = (g.extra || []).concat(d).sort();
  };
  const nettoie = g => {
    ['hr', 'du', 'loc'].forEach(k => g[k] && !Object.keys(g[k]).length && delete g[k]);
    ['skip', 'extra'].forEach(k => g[k] && !g[k].length && delete g[k]);
  };
  /* la séance (thème, appel, bilan) suit sa date */
  const suitSeance = (g, de, vers) => {
    const s = M.seance(g, de);
    if (!s || de === vers) return;
    const copie = DJ.copie(s);
    delete copie.id;
    D.modifier('seance', M.idSeance(g, vers), n => Object.assign(n, copie, { g: g.id, d: vers }));
    D.supprimer('seance', s.id || M.idSeance(g, de));
  };
  /* une seule séance change de jour, d'heure ou de lieu ; les autres gardent le créneau du groupe */
  M.deplacer = (x, vers, h, lieu) => {
    const g0 = x.g,
      de = x.d;
    suitSeance(g0, de, vers);
    D.modifier(M.coll(g0), g0.id, g => {
      if (g.once) {
        g.once = vers;
        g.day = DJ.date(vers).getDay();
        g.h = h;
        g.sub = `${vers.split('-').reverse().join('/')} ${h}${g.dur ? ' · ' + g.dur : ''}`;
      } else {
        (g.cycles || []).forEach(c => (c.dates = [...new Set((c.dates || []).map(d => (d === de ? vers : d)))].sort()));
        g.hr = Object.assign({}, g.hr);
        g.du = Object.assign({}, g.du);
        const du = g.du[de];
        if (vers !== de) {
          retire(g, de);
          pose(g, vers);
          if (du) g.du[vers] = du;
        }
        if (g.to && vers > g.to) g.to = vers;
        if (g.from && vers < g.from) g.from = vers;
        if (h === g.h) delete g.hr[vers];
        else g.hr[vers] = h;
      }
      g.loc = Object.assign({}, g.loc);
      if (vers !== de) delete g.loc[de];
      if (!lieu || lieu === g.defLoc) delete g.loc[vers];
      else g.loc[vers] = lieu;
      nettoie(g);
    });
  };
  /* reporter de n semaines : cette séance et les suivantes glissent d'autant (thèmes et cycles compris) */
  M.reporter = (x, semaines) => {
    const g0 = x.g,
      pas = 7 * semaines;
    if (g0.once) return M.deplacer(x, DJ.plus(x.d, pas), x.h, x.lieu);
    const fin = DJ.plus(DJ.auj(), 400),
      suivantes = M.seances(x.d, fin, 'tous')
        .filter(y => y.g.id === g0.id && !y.annulee)
        .map(y => y.d);
    // les séances enregistrées glissent, de la plus lointaine à la plus proche (aucune n'écrase l'autre)
    [...suivantes].reverse().forEach(d => suitSeance(g0, d, DJ.plus(d, pas)));
    D.modifier(M.coll(g0), g0.id, g => {
      const glisse = d => (d >= x.d ? DJ.plus(d, pas) : d);
      (g.cycles || []).forEach(c => (c.dates = (c.dates || []).map(glisse).sort()));
      ['hr', 'du', 'loc'].forEach(k => {
        if (!g[k]) return;
        const o = {};
        Object.keys(g[k]).forEach(d => (o[glisse(d)] = g[k][d]));
        g[k] = o;
      });
      if (g.extra) g.extra = g.extra.map(glisse).sort();
      // le jour reporté n'a plus de cours ; une semaine de plus au bout de la période
      if (R.trainOn(g, x.d)) g.skip = (g.skip || []).concat(x.d);
      if (g.to) g.to = DJ.plus(g.to, pas);
      nettoie(g);
    });
  };

  /* ---------- Reporter ---------- */
  DJ.A.reporter = d => {
    if (M.inscriptionsFigees(d.id)) return;
    const x = M.trouver(d.id);
    if (!x) return;
    const n = M.eleves(x.g).length,
      opts = [1, 2, 3].map(s => [String(s), `${DJ.jourLong(DJ.plus(x.d, 7 * s))}, ${x.h}`]);
    DJ.panneau(
      'Reporter',
      `<form class="dj-feuille" data-feuille="reporter" data-id="${esc(x.id)}">
        <p class="t-corps t-second">Séance du ${esc(DJ.jourLong(x.d).toLowerCase())}, ${esc(x.h)}.${x.g.once ? '' : ' Les séances suivantes glissent d’autant.'}</p>
        ${DJ.choix('semaines', 'Reporter au', opts, '1')}
        ${n ? `<div class="reglages__groupe">${DJ.inter('prevenir', `Prévenir ${n > 1 ? 'les ' + n + ' élèves' : 'l’élève'}`, true, 'message')}</div>` : ''}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('reporter')}<span class="bouton__nom">Reporter</span></button>
      </form>`
    );
  };

  /* ---------- Déplacer : une sous-page (jour, heure, lieu) ---------- */
  const SD = (DJ.S.deplacer = { id: '', jour: '', h: '', lieu: '' });
  const occupe = (d, h, dur, sauf) => {
    const a = DJ.minutes(h),
      b = a + R.durMin(dur);
    return M.partout(d, d, 'moi', true).some(y => {
      if (y.id === sauf || y.annulee) return false;
      const c = DJ.minutes(y.h);
      return c < b && a < c + R.durMin(y.dur);
    });
  };
  DJ.ECRANS.deplacer = {
    parent: 'planning',
    menu: 'planning',
    titre: id => {
      const x = M.trouver(id);
      return ['Déplacer', x ? `${x.g.name} · ${DJ.jourCourt(x.d)} ${x.h}` : ''];
    },
    corps: id => {
      const x = M.trouver(id);
      if (!x) return DJ.etat('agenda', 'Séance introuvable', 'Elle a peut-être déjà été déplacée.');
      if (SD.id !== id) Object.assign(SD, { id, jour: x.d, h: x.h, lieu: x.lieu || x.g.defLoc || 'En salle' });
      const debut = DJ.lundi(x.d < DJ.auj() ? DJ.auj() : x.d),
        jours = Array.from({ length: 14 }, (_, i) => DJ.plus(debut, i)),
        heures = new Set();
      for (let m = 8 * 60; m <= 21 * 60; m += 30) heures.add(DJ.heure(m));
      heures.add(x.h);
      const liste = [...heures].sort((a, b) => DJ.minutes(a) - DJ.minutes(b));
      const deja = d => !x.g.once && d !== x.d && R.trainOn(x.g, d);
      const n = M.eleves(x.g).length,
        change = SD.jour !== x.d || SD.h !== x.h || SD.lieu !== (x.lieu || x.g.defLoc || 'En salle');
      return `<form class="dj-feuille dj-deplacer" data-feuille="deplacer" data-id="${esc(id)}">
        <div class="dj-jours" role="group" aria-label="Jour">${jours
          .map(d => {
            const j = DJ.date(d);
            return `<button class="jour-sem" type="button" data-a="depJour" data-id="${d}" aria-pressed="${d === SD.jour}"${d < DJ.auj() || deja(d) ? ' disabled' : ''}${M.seances(d, d, 'moi').length ? ' data-seance' : ''}><span class="jour-sem__nom">${DJ.JOURS[j.getDay()].slice(0, 3)}</span><span class="jour-sem__num">${j.getDate()}</span></button>`;
          })
          .join('')}</div>
        <h2 class="dj-section">${esc(DJ.jourLong(SD.jour))}</h2>
        <div class="dj-creneaux" role="group" aria-label="Heure">${liste
          .map(h => {
            const pris = occupe(SD.jour, h, x.dur, x.id);
            return `<button class="creneau" type="button" data-a="depHeure" data-id="${esc(h)}" aria-pressed="${h === SD.h}"${pris ? ' disabled' : ''}>${esc(h)}</button>`;
          })
          .join('')}</div>
        ${DJ.choix(
          'lieu',
          'Lieu',
          M.lieux().map(l => [l, l]),
          SD.lieu
        )}
        ${n ? `<div class="reglages__groupe">${DJ.inter('prevenir', `Prévenir ${n > 1 ? 'les ' + n + ' élèves' : 'l’élève'}`, true, 'message')}</div>` : ''}
        <button class="bouton bouton--principal bouton--plein" type="submit"${change ? '' : ' disabled'}>${P('agenda')}<span class="bouton__nom">${change ? `Déplacer à ${esc(DJ.jourLong(SD.jour).split(' ')[0].toLowerCase())} ${esc(SD.h)}` : 'Choisis un autre moment'}</span></button>
      </form>`;
    }
  };
  DJ.A.deplacer = d => M.inscriptionsFigees(d.id) || DJ.aller('deplacer', d.id);
  DJ.A.depJour = d => {
    SD.jour = d.id;
    DJ.redessiner();
  };
  DJ.A.depHeure = d => {
    SD.h = d.id;
    DJ.redessiner();
  };
  document.addEventListener('click', ev => {
    const o = ev.target.closest('[data-feuille="deplacer"] [data-choix-nom="lieu"] .option');
    if (o) setTimeout(() => ((SD.lieu = o.dataset.v), DJ.redessiner()));
  });

  /* ---------- Remplaçant ---------- */
  DJ.A.remplacant = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const fin = DJ.minutes(x.h) + R.durMin(x.dur);
    const l = M.enseignants().filter(k => k !== x.coach);
    const dispo = k => {
      const conflit = M.partout(x.d, x.d, 'tous', true).find(
        y => y.coach === k && !y.annulee && DJ.minutes(y.h) < fin && DJ.minutes(x.h) < DJ.minutes(y.h) + R.durMin(y.dur)
      );
      return conflit
        ? { libre: false, txt: `En cours jusqu’à ${DJ.heure(DJ.minutes(conflit.h) + R.durMin(conflit.dur))}` }
        : { libre: true, txt: `Libre à ${x.h}` };
    };
    const habituel = x.g.coach && x.coach !== x.g.coach ? x.g.coach : '';
    DJ.panneau(
      'Remplaçant',
      `<form class="dj-feuille" data-feuille="remplacant" data-id="${esc(x.id)}">
        <p class="t-petit t-second">${esc(x.g.name)} · ${esc(DJ.jourCourt(x.d))} ${esc(x.h)}</p>
        ${
          l.length
            ? `<div class="liste dj-choix-liste" data-coche-nom="qui">${l
                .map(k => {
                  const s = dispo(k);
                  return `<button class="ligne" type="button" aria-pressed="false" data-v="${esc(k)}"${s.libre ? '' : ' data-occupe'}>${DJ.avatar(M.nom(k))}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(k))}${k === habituel ? ' (habituel)' : ''}</span><span class="ligne__detail">${esc(s.txt)}</span></span>${P('cocher', 'dj-coche')}</button>`;
                })
                .join('')}</div>
               <button class="bouton bouton--principal bouton--plein" type="submit">${P('echange')}<span class="bouton__nom">Choisir ce remplaçant</span></button>`
            : DJ.etat(
                'joueur',
                'Aucun autre enseignant',
                'Ajoute un enseignant au club pour pouvoir te faire remplacer.'
              )
        }
      </form>`
    );
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.dj-choix-liste [data-v]');
    if (!b) return;
    b.parentElement.querySelectorAll('[data-v]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  });

  /* ---------- Noter un paiement ---------- */
  /* les achats qui ont encore une échéance à régler */
  M.aRegler = k => {
    const f = D.get('eleve', k) || {},
      r = M.achats(k).achats;
    return (f.achats || [])
      .map(a => ({ a, r: r.find(x => x.id === a.id) || {} }))
      .filter(({ a }) => a.pay && Array.isArray(a.pay.ech) && !a.pay.off && a.pay.ech.some(e => !e.ok));
  };
  DJ.A.notePaiement = d => {
    const k = d.id,
      l = M.aRegler(k);
    if (!l.length)
      return DJ.panneau(
        'Noter un paiement',
        DJ.etat('cocher', 'Rien à encaisser', `${M.nom(k)} est à jour de ses paiements.`, '', 'reussi')
      );
    const du = x => x.r.aPayer || x.a.pay.ech.filter(e => !e.ok).reduce((s, e) => s + (+e.m || 0), 0);
    const jours = [0, -1, -2, -3, -7].map(n => DJ.plus(DJ.auj(), n));
    DJ.panneau(
      'Noter un paiement',
      `<form class="dj-feuille" data-feuille="paiement" data-id="${esc(k)}">
        <p class="t-petit t-second">${esc(M.nom(k))}</p>
        ${DJ.choix(
          'achat',
          'Pour',
          l.map(x => [x.a.id, `${x.a.nom || 'Achat'} · ${DJ.euros(du(x))}`]),
          l[0].a.id
        )}
        ${DJ.champ('montant', 'Montant (€)', String(du(l[0])), { mode: 'decimal', requis: true })}
        ${DJ.segments(
          'moyen',
          'Moyen de paiement',
          [
            ['Carte', 'Carte'],
            ['Espèces', 'Espèces'],
            ['Virement', 'Virement']
          ],
          'Carte'
        )}
        ${DJ.choix(
          'jour',
          'Payé le',
          jours.map(j => [
            j,
            DJ.quand(j) === DJ.jourLong(j) ? DJ.jourLong(j) : `${DJ.quand(j)}, ${DJ.jourLong(j).toLowerCase()}`
          ]),
          jours[0]
        )}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('argent')}<span class="bouton__nom">Noter le paiement</span></button>
      </form>`
    );
  };

  /* ---------- envoi des feuilles ---------- */
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-feuille]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      id = f.dataset.id;
    const sorte = f.dataset.feuille;
    if (sorte === 'reporter') {
      const x = M.trouver(id),
        s = +v.semaines || 1,
        vers = DJ.plus(x.d, 7 * s);
      M.reporter(x, s);
      if (v.prevenir)
        M.prevenir(
          x.g,
          `${x.g.name} : la séance du ${DJ.jourLong(x.d).toLowerCase()} est reportée au ${DJ.jourLong(vers).toLowerCase()}, ${x.h}.`
        );
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: 'Séance reportée', detail: `${DJ.jourLong(vers)}, ${x.h}` });
      if (DJ.S.vue === 'seance') DJ.aller('seance', M.idSeance(x.g, vers));
    } else if (sorte === 'deplacer') {
      const x = M.trouver(id),
        lieu = v.lieu || SD.lieu;
      M.deplacer(x, SD.jour, SD.h, lieu);
      if (v.prevenir)
        M.prevenir(
          x.g,
          `${x.g.name} : la séance du ${DJ.jourLong(x.d).toLowerCase()} est déplacée au ${DJ.jourLong(SD.jour).toLowerCase()}, ${SD.h}${lieu ? ' (' + lieu + ')' : ''}.`
        );
      window.Socle.message({ etat: 'reussi', titre: 'Séance déplacée', detail: `${DJ.jourLong(SD.jour)}, ${SD.h}` });
      SD.id = '';
      DJ.aller('seance', M.idSeance(x.g, SD.jour));
    } else if (sorte === 'remplacant') {
      const x = M.trouver(id),
        k = (v.qui || [])[0];
      if (!k) return window.Socle.message({ etat: 'erreur', titre: 'Choisis un enseignant' });
      M.ecrireSeance(x, { coach: k === x.g.coach ? '' : k });
      DJ.fermerPanneau();
      window.Socle.message({ etat: 'reussi', titre: `${M.nom(k)} remplace`, detail: `${DJ.jourCourt(x.d)} ${x.h}` });
    } else if (sorte === 'paiement') {
      const montant = parseFloat(String(v.montant).replace(',', '.'));
      if (!(montant > 0)) return window.Socle.message({ etat: 'erreur', titre: 'Montant à vérifier' });
      let reste = montant;
      D.modifier('eleve', id, e => {
        const a = (e.achats || []).find(x => x.id === v.achat);
        if (!a) return;
        // les échéances se règlent dans l'ordre, tant que le montant les couvre entièrement
        a.pay.ech.forEach(x => {
          if (x.ok || reste + 0.001 < (+x.m || 0)) return;
          reste -= +x.m || 0;
          x.ok = v.jour || DJ.auj();
        });
        a.pay.moyen = v.moyen || 'Carte';
      });
      DJ.fermerPanneau();
      const note = montant - reste;
      window.Socle.message(
        note > 0
          ? { etat: 'reussi', titre: `${DJ.euros(note)} noté`, detail: M.nom(id) }
          : { etat: 'erreur', titre: 'Montant trop faible', detail: 'Il ne couvre aucune échéance entière.' }
      );
    }
  });
})();
