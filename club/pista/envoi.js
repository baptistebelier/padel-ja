/* Nouvelle /Pista — pista/envoi.js : écrire aux paires convoquées, et leurs téléphones (22/12/2026).
   /Pista prépare le message et ouvre l'appli du juge-arbitre (Gmail, e-mail, SMS, téléphone) : c'est lui qui envoie.
   Rien ne part d'ici tout seul. Téléphones et e-mails : GET /api/t/:id/tels (juge-arbitre et adjoints), rangés à part
   par l'action pair/tel, jamais dans le direct. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    P = PI.P,
    esc = PI.esc,
    E = window.Engine;
  const rien = () => {};
  let carnet = { tid: '', tel: {}, mail: {} };
  const lireCarnet = async () => {
    if (D.mode !== 'live') return (carnet = carnet.tid === D.tid ? carnet : { tid: D.tid, tel: {}, mail: {} });
    const r = await fetch('/api/t/' + encodeURIComponent(D.tid) + '/tels', { credentials: 'include' }).catch(
      () => null
    );
    if (r && r.ok) carnet = Object.assign({ tid: D.tid }, await r.json());
    else {
      if (carnet.tid !== D.tid) carnet = { tid: D.tid, tel: {}, mail: {} };
      window.Socle.message({
        etat: 'erreur',
        titre: 'Les téléphones ne se chargent pas',
        detail: 'Réessaie dans un instant.'
      });
    }
    return carnet;
  };
  const chiffres = t => String(t || '').replace(/[^\d+]/g, '');
  const contacts = ids => ({
    tel: [
      ...new Set(
        ids
          .flatMap(id => (carnet.tel || {})[id] || [])
          .map(chiffres)
          .filter(Boolean)
      )
    ],
    mail: [...new Set(ids.flatMap(id => (carnet.mail || {})[id] || []).filter(Boolean))]
  });
  const texte = g => {
    const t = D.T.tournament;
    return [
      'Bonjour,',
      '',
      `Tu es convoqué(e) au tournoi ${t.name} (${[t.category, t.gender].filter(Boolean).join(' ')})${t.dateStart ? ', ' + PI.jourLong(t.dateStart).toLowerCase() : ''} à ${PI.heure(g.convoc)}.`,
      `Premier match à partir de ${PI.heure(g.match)}.`,
      [t.club, t.address].filter(Boolean).join(', '),
      '',
      'Merci de confirmer ta présence en répondant à ce message.',
      t.ja || ''
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  };
  const objet = () => `Convocation · ${D.T.tournament.name}`;
  let enCours = null;
  function liens() {
    const { ids } = enCours,
      c = contacts(ids),
      corps = encodeURIComponent(enCours.texte),
      suj = encodeURIComponent(objet()),
      cci = c.mail.map(encodeURIComponent).join(','),
      nums = c.tel.join(','),
      lien = (href, picto, nom, detail, ok) =>
        ok
          ? `<a class="ligne" href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${esc(detail)}</span></span>${P('droite', 'ligne__chevron')}</a>`
          : `<div class="ligne pi-inactif">${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${esc(detail)}</span></span></div>`;
    const nm = c.mail.length ? PI.pluriel(c.mail.length, 'adresse') + ' en copie cachée' : 'Aucune adresse connue',
      nt = c.tel.length ? PI.pluriel(c.tel.length, 'numéro') : 'Aucun numéro connu';
    return (
      lien(
        `https://mail.google.com/mail/?view=cm&fs=1&bcc=${cci}&su=${suj}&body=${corps}`,
        'envoyer',
        'Gmail',
        nm,
        c.mail.length
      ) +
      lien(`mailto:?bcc=${cci}&subject=${suj}&body=${corps}`, 'message', 'Autre messagerie', nm, c.mail.length) +
      lien(`sms:${nums}?&body=${corps}`, 'joueur', 'SMS', nt, c.tel.length)
    );
  }
  PI.A.ecrireGroupe = async d => {
    const cs = E.convocState(D.T),
      g = cs.groupes.find(x => x.r === +d.r);
    if (!g) return;
    const reste = g.ids.filter(id => !(cs.suivi[id] || {}).etat || cs.suivi[id].change);
    await ecrire(g, reste.length ? reste : g.ids);
  };
  PI.A.convoquerMatch = async d => {
    const r = D.R[d.id],
      ids = [r.A, r.B].filter(p => p && p !== 'BYE'),
      g = E.convocState(D.T).groupes.find(x => ids.some(id => x.ids.includes(id)));
    if (g) await ecrire(g, ids);
    else
      window.Socle.message({
        etat: 'info',
        titre: 'Pas encore de convocation',
        detail: 'Lance d’abord la programmation.'
      });
  };
  PI.A.ecrirePaire = async d => {
    const g = E.convocState(D.T).groupes.find(x => x.ids.includes(d.id));
    if (g) await ecrire(g, [d.id]);
  };
  async function ecrire(g, ids) {
    if (D.simu) return PI.pasEnSimu('En simulation, aucun message ne part');
    await lireCarnet();
    enCours = { ids, texte: texte(g) };
    const sans = ids.filter(id => !contacts([id]).tel.length && !contacts([id]).mail.length);
    PI.panneau(
      'Convoquer',
      PI.form(
        PI.champ('message', 'Message', enCours.texte, { long: true, lignes: 9 }) +
          `<div class="liste" data-liens-envoi>${liens()}</div>${
            sans.length
              ? `<p class="t-petit t-second">Sans téléphone ni e-mail : ${esc(sans.map(M.nomPaire).join(', '))}. Touche leur nom dans la liste pour les ajouter.</p>`
              : ''
          }<button class="bouton bouton--discret bouton--plein" type="button" data-a="copierMessage">Copier le message</button>`
      ),
      `<button class="bouton bouton--principal bouton--plein" type="button" data-a="convoques">${P('cocher')}<span class="bouton__nom">C’est envoyé</span></button>`,
      `${PI.heure(g.convoc)} · ${PI.pluriel(ids.length, 'paire')}`
    );
  }
  document.addEventListener('input', ev => {
    if (!enCours || !ev.target.matches('#pi-panneau [name="message"]')) return;
    enCours.texte = ev.target.value;
    const l = document.querySelector('[data-liens-envoi]');
    if (l) l.innerHTML = liens();
  });
  PI.A.copierMessage = () => PI.A.copierAdresse({ u: enCours.texte, nom: 'Message copié' });
  PI.A.convoques = () => {
    const ids = enCours.ids;
    D.agir('convoc/suivi', { ids, etat: 'envoyee' }).then(() => {
      PI.fermerPanneau();
      PI.fait('Convocations notées envoyées', PI.pluriel(ids.length, 'paire'));
    }, rien);
  };

  /* ---------- téléphones et e-mails d'une paire ---------- */
  PI.A.contactsPaire = async d => {
    if (D.simu) return PI.pasEnSimu('Pas de contacts en simulation');
    await lireCarnet();
    const p = M.paire(d.id),
      t = (carnet.tel || {})[d.id] || [],
      m = (carnet.mail || {})[d.id] || [];
    PI.panneau(
      'Téléphones et e-mails',
      PI.form(
        [p.p1, p.p2]
          .map(
            (j, i) =>
              `<h3 class="t-corps-fort">${esc(PI.nomComplet(j))}</h3>${PI.champ('tel' + i, 'Téléphone', t[i], { type: 'tel', max: 20 })}${PI.champ('mail' + i, 'E-mail', m[i], { type: 'email', max: 120 })}${t[i] ? `<a class="bouton bouton--surface" href="tel:${esc(chiffres(t[i]))}">Appeler</a>` : ''}`
          )
          .join('') + '<p class="t-petit t-second">Visibles seulement par toi et tes adjoints.</p>'
      ),
      PI.pied('garderContacts', 'Enregistrer', ` data-id="${esc(d.id)}"`)
    );
  };
  PI.A.garderContacts = d => {
    const o = PI.lire();
    for (const i of [0, 1])
      if (o['mail' + i] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o['mail' + i]))
        return PI.erreur('mail' + i, 'Cette adresse n’est pas complète.');
    const tels = [o.tel0, o.tel1],
      mails = [o.mail0, o.mail1];
    D.agir('pair/tel', { id: d.id, tels, mails }).then(() => {
      carnet.tel = Object.assign({}, carnet.tel, { [d.id]: tels });
      carnet.mail = Object.assign({}, carnet.mail, { [d.id]: mails });
      PI.fermerPanneau();
      PI.fait('Contacts enregistrés', M.nomPaire(d.id));
    }, rien);
  };
})();
