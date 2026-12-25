/* Nouvelle /Buvette — buvette/fiches-cours.js : les trois affichages d'une séance et de mon suivi. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    C = BV.mesCours,
    R = window.REGLES,
    esc = BV.esc;
  const versSeance = (x, k) => '#/seance/' + encodeURIComponent(x.id + '|' + (k || x.k));

  /* ================= Séance ================= o : { x, bilan, gens, ouverte, conv } ================= */
  const PUCES = { ok: ['Vient', 'oui'], no: ['Absent'] };
  const etat = (x, k) => M.reponse(x.g, x.d, k);
  const quand = x => `${BV.maj(BV.JOURS[BV.date(x.d).getDay()])}, ${B.heure(x.h)}`;
  const sur = o =>
    o.x.annulee
      ? 'Séance annulée'
      : !M.aVenir(o.x)
        ? `Séance passée, ${B.dans(o.x.d)}`
        : `${o.x.k === D.moi ? 'Ton cours' : 'Le cours de ' + BV.prenom(M.nom(o.x.k))}, ${B.dans(o.x.d)}`;
  const avec = x => ['Avec ' + M.nom(x.coach), x.lieu].filter(Boolean).join(', ');
  const theme = o => {
    const th = BV.net((o.x.s || {}).theme);
    return th ? B.groupe('Le thème', `<p class="bv-libre bv-dit">${esc(th)}</p>`) : '';
  };
  const bilan = o =>
    o.bilan ? B.groupe('Bilan', `<div class="carte pile"><p class="t-corps">${BV.texte(o.bilan.txt)}</p></div>`) : '';
  const groupe = o => {
    const n = o.gens.filter(k => etat(o.x, k) === 'ok').length;
    return B.bloc(
      'Le groupe',
      o.gens.map(k =>
        BV.ligne({
          href: '#/adherent/' + k,
          avant: BV.visage(k),
          titre: k === D.moi ? 'Toi' : M.nom(k),
          chevron: false,
          fin: o.x.annulee ? '' : B.puce(...(PUCES[etat(o.x, k)] || ['Pas de réponse']))
        })
      ),
      { detail: o.x.annulee ? '' : `${n} sur ${o.gens.length} ${n > 1 ? 'viennent' : 'vient'}` }
    );
  };
  const suite = o =>
    B.bloc('Aussi', [
      o.conv
        ? BV.ligne({
            href: '#/conversation/' + encodeURIComponent(o.conv),
            picto: 'message',
            titre: 'Écrire au groupe'
          })
        : '',
      o.x.coach
        ? BV.ligne({
            href: '#/enseignant/' + o.x.coach,
            avant: BV.visage(o.x.coach),
            titre: M.nom(o.x.coach),
            detail: 'Enseignant du cours'
          })
        : ''
    ]);
  const deuxBoutons = o => {
    const x = o.x,
      v = etat(x, x.k),
      b = (val, nom, genre) =>
        BV.bouton(nom, 'presence', {
          id: x.id,
          genre,
          picto: v === val ? 'cocher' : '',
          attr: ` data-k="${esc(x.k)}" data-v="${v === val ? '' : val}" aria-pressed="${v === val}"`
        });
    return `<div class="bv-cote">${b('ok', x.k === D.moi ? 'Je viens' : 'Présent', v === 'no' ? 'surface' : 'principal')}${b('no', 'Absent', 'surface')}</div>`;
  };
  const etape = (etatE, picto, titre, sousTitre, corps) =>
    `<li data-etat="${etatE}"><i>${P(picto)}</i><div><b>${esc(titre)}</b>${sousTitre ? `<span>${esc(sousTitre)}</span>` : ''}${corps}</div></li>`;
  V.seance = {
    a: o =>
      B.fiche({
        gauche: `${B.fonce({
          sur: sur(o),
          quand: quand(o.x),
          nom: avec(o.x),
          detail: `${BV.jourLong(o.x.d)}, ${BV.plage(o.x.h, o.x.dur)}`,
          suite: o.ouverte ? BV.repondreSeance(o.x) : ''
        })}${theme(o)}${bilan(o)}`,
        droite: `${groupe(o)}${suite(o)}`
      }),
    b: o => {
      const x = o.x,
        passe = !M.aVenir(x),
        limite = BV.date(x.d).getTime(),
        dernier = M.suivi(x.k)
          .filter(s => !M.estMien(s.by) && s.txt && s.at < limite && s !== o.bilan)
          .pop(),
        th = BV.net((x.s || {}).theme),
        viennent = o.gens.filter(k => etat(x, k) === 'ok');
      return B.fiche({
        gauche: `<ol class="bv-frise">${etape(
          'faite',
          'message',
          'Avant',
          dernier ? `${M.nom(dernier.by)}, ${BV.depuis(dernier.at).toLowerCase()}` : '',
          `<p>${dernier ? BV.texte(dernier.txt) : 'Pas encore de mot de l’enseignant.'}</p>`
        )}${etape(
          passe || x.annulee ? 'faite' : 'ici',
          x.annulee ? 'interdit' : 'cours',
          quand(x),
          x.annulee ? 'Séance annulée' : `${avec(x)} · ${BV.plage(x.h, x.dur)}`,
          `${th ? `<p><b>Au programme :</b> ${esc(th)}</p>` : ''}${viennent.length ? `<div class="bv-pub__qui">${BV.visages(viennent, 5)}<span class="t-petit-fort">${BV.pluriel(viennent.length, 'vient', 'viennent')}</span></div>` : ''}${o.ouverte ? deuxBoutons(o) : ''}`
        )}${etape(
          o.bilan ? 'faite' : '',
          'document',
          'Après',
          o.bilan ? 'Le bilan' : '',
          `<p>${o.bilan ? BV.texte(o.bilan.txt) : 'Le bilan de ton enseignant s’affichera ici.'}</p>`
        )}</ol>`,
        droite: `${groupe(o)}${suite(o)}`
      });
    },
    c: o => {
      const x = o.x;
      return B.fiche({
        gauche: `<article class="bv-fonce bv-piste"><div class="bv-fonce__corps"><span class="bv-fonce__sur">${esc(sur(o))}</span><span class="bv-fonce__quand">${esc(quand(x))}</span><span class="bv-fonce__detail">${esc(avec(x))}</span></div><div class="bv-terrain">${o.gens
          .map(k => {
            const v = etat(x, k);
            return `<a href="#/adherent/${esc(k)}" data-v="${v || 'wait'}">${BV.visage(k)}<b>${esc(B.toi(k))}</b><span>${v === 'ok' ? 'Vient' : v === 'no' ? 'Absent' : 'Pas de réponse'}</span></a>`;
          })
          .join('')}</div></article>`,
        droite: `${theme(o)}${bilan(o)}${suite(o)}`,
        bas: o.ouverte ? deuxBoutons(o) : '',
        ou: 'gauche'
      });
    }
  };

  /* ================= Mon suivi ================= o : { k, faites, venu, obj, bil } ================= */
  const faite = o => x =>
    BV.ligne({
      href: versSeance(x, o.k),
      avant: BV.pastilleJour(x.d),
      titre: BV.net(x.s.theme) || BV.net(x.g.name) || 'Cours',
      detail: M.nom(x.coach),
      chevron: false,
      fin: B.puce({ P: 'Présent', E: 'Excusé' }[x.s.pres[o.k]] || 'Absent', x.s.pres[o.k] === 'P' ? 'oui' : '')
    });
  const seances = (o, n) =>
    B.bloc('Séances faites', o.faites.slice(0, n).map(faite(o)), {
      detail: o.faites.length ? `Présent à ${o.venu} sur ${o.faites.length}, en trois mois` : ''
    });
  const exercices = x =>
    x.comps.map(c =>
      BV.ligne({
        avant: `<span class="bv-case"${c.ok ? ' data-ok' : ''}>${P(c.ok ? 'cocher' : 'horloge')}</span>`,
        titre: c.nom,
        detail: c.le
          ? `Acquis ${BV.quand(c.le) === BV.jourLong(c.le) ? 'le ' + BV.jourLong(c.le).toLowerCase() : BV.quand(c.le).toLowerCase()}`
          : '',
        fin: B.puce(c.ok ? 'Acquis' : 'En cours', c.ok ? 'oui' : '')
      })
    );
  const objectif = (x, i) =>
    (i
      ? ''
      : B.fonce({
          sur: 'L’objectif du moment',
          quand: x.nom,
          suite: `<div class="bv-fonce__barre">${B.barre(x.nom, x.ok, x.total)}</div><span class="bv-fonce__detail">${x.ok} sur ${BV.pluriel(x.total, 'exercice')} acquis</span>`
        })) + B.bloc(i ? x.nom : 'Les exercices', exercices(x));
  const carteBilan = s =>
    `<article class="carte pile"><div class="bv-pub__tete">${BV.visage(s.by)}<span class="ligne__textes"><span class="ligne__titre">${esc(M.nom(s.by))}</span><span class="ligne__detail">${esc(BV.depuis(s.at))}</span></span></div><p class="t-corps">${BV.texte(s.txt)}</p>${s.url ? BV.video(s.url) : ''}</article>`;
  V.suivi = {
    a: o =>
      B.fiche({
        gauche: `${o.obj.map(objectif).join('')}${o.obj.length ? '' : '<p class="bv-libre">Pas encore d’objectif.</p>'}`,
        droite: `${o.bil[0] ? B.groupe('Dernier bilan', carteBilan(o.bil[0])) : ''}${B.bloc('Bilans plus anciens', C.bilans(o.k, 50).slice(1))}${seances(o, 30)}`
      }),
    b: o => {
      const jours = new Map(),
        note = d => (jours.has(d) ? jours.get(d) : jours.set(d, { bilans: [], acquis: [] }).get(d));
      o.faites.forEach(x => (note(x.d).x = x));
      o.bil.forEach(s => note(BV.iso(new Date(s.at))).bilans.push(s));
      o.obj.forEach(x => x.comps.forEach(c => c.le && note(c.le).acquis.push(c.nom)));
      const l = [...jours].sort((a, b) => b[0].localeCompare(a[0])),
        mois = [...new Set(l.map(([d]) => d.slice(0, 7)))];
      return B.fiche({
        gauche:
          mois
            .map(m =>
              B.groupe(
                `${BV.MOIS[+m.slice(5) - 1]} ${m.slice(0, 4)}`,
                `<div class="bv-carnet">${l
                  .filter(([d]) => d.startsWith(m))
                  .map(
                    ([d, n]) =>
                      `<article class="carte">${BV.pastilleJour(d)}<div>${n.x ? `<a href="${versSeance(n.x, o.k)}">${esc(BV.net(n.x.s.theme) || BV.net(n.x.g.name) || 'Cours')}</a><span class="t-petit t-second">${esc([M.nom(n.x.coach), { P: 'présent', E: 'excusé' }[n.x.s.pres[o.k]] || 'absent'].join(', '))}</span>` : `<b>${n.bilans.length ? 'Bilan' : 'Exercice acquis'}</b>`}${n.bilans.map(s => `<p>${BV.texte(s.txt)}</p>${s.url ? BV.video(s.url) : ''}`).join('')}${n.acquis.length ? `<ul>${n.acquis.map(a => `<li>${P('cocher')}${esc(a)}</li>`).join('')}</ul>` : ''}</div></article>`
                  )
                  .join('')}</div>`
              )
            )
            .join('') || '<p class="bv-libre">Le carnet se remplit après chaque séance.</p>',
        droite: B.groupe(
          'En ce moment',
          o.obj
            .map(
              x =>
                `<div class="carte pile"><div class="bv-bloc__tete"><b>${esc(x.nom)}</b><span class="t-petit">${x.ok} sur ${x.total}</span></div>${B.barre(x.nom, x.ok, x.total)}</div>`
            )
            .join('')
        )
      });
    },
    c: o => {
      const v = BV.F.suivi || 'objectifs',
        ok = o.obj.reduce((s, x) => s + x.ok, 0),
        total = o.obj.reduce((s, x) => s + x.total, 0),
        rien = x => `<p class="bv-libre">${x}</p>`,
        corps = {
          objectifs: () =>
            o.obj.map(x => B.bloc(x.nom, exercices(x), { detail: `${x.ok} sur ${x.total}` })).join('') ||
            rien('Pas encore d’objectif.'),
          bilans: () => o.bil.map(carteBilan).join('') || rien('Pas encore de bilan.'),
          seances: () => seances(o, 30) || rien('Pas encore de séance pointée.')
        };
      return `<div class="tri repertoire bv-aff__col">${B.tuiles(
        [
          B.tuile({
            fonce: true,
            sur: 'Présences',
            valeur: o.faites.length ? `${o.venu}/${o.faites.length}` : '–',
            detail: 'En trois mois'
          }),
          B.tuile({ sur: 'Exercices', valeur: `${ok}/${total}`, detail: 'Acquis' }),
          B.tuile({ sur: 'Bilans', valeur: o.bil.length, detail: 'Reçus' })
        ],
        ' bv-tuiles--trois bv-tuiles--egales'
      )}${BV.onglets(
        'suivi',
        [
          ['objectifs', 'Objectifs'],
          ['bilans', 'Bilans'],
          ['seances', 'Séances']
        ],
        v
      )}${corps[v]()}</div>`;
    }
  };
})();
