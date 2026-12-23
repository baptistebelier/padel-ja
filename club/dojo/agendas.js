/* Nouvelle /Dojo — dojo/agendas.js : relier ses agendas (Réglages › Agendas et Calendly : un index, puis une page par lien).
   - mes séances vers Google Agenda, en temps réel : /api/coach/google-agenda (GET, POST { cal }, PATCH { calendly }, DELETE) ;
   - mes rendez-vous personnels bloquent mes créneaux : adresses iCal gardées dans les offres (icals), essayées d'abord
     par /api/coach/agenda-verifier. Ces adresses sont secrètes : elles ne s'affichent jamais ;
   - pour Outlook et iCloud : le lien d'abonnement à mes cours, /api/coach/agenda-lien. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages,
    GOOGLE = '/api/coach/google-agenda',
    MAX = 5;
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });
  const rate = e => dire('erreur', 'Pas enregistré', e.status ? e.message : 'Vérifie ta connexion, puis réessaie.');
  const E = { google: null, lus: null, charge: false, rate: false };
  const icals = () => (D.offres || {}).icals || [];

  const RAISONS = {
    privee: 'Google refuse cette adresse : prends l’« Adresse secrète au format iCal », pas l’adresse publique.',
    hote: 'Seules les adresses de Google Agenda, Outlook et iCloud sont acceptées.',
    format: 'Cette adresse ne donne pas un agenda : prends celle qui finit par .ics.'
  };
  const raison = r => RAISONS[r] || 'L’agenda ne répond pas pour le moment. Réessaie dans un instant.';

  async function charger() {
    if (E.charge || D.mode !== 'live') return;
    E.charge = true;
    E.rate = false;
    const [g, l] = await Promise.allSettled([
      D.api(GOOGLE),
      icals().length ? D.api('/api/coach/agenda-verifier') : { agendas: [] }
    ]);
    E.google = g.status === 'fulfilled' ? g.value : null;
    E.rate = !E.google;
    E.lus = l.status === 'fulfilled' ? l.value.agendas || [] : null;
    DJ.redessiner();
  }

  /* ---------- mes séances vers Google Agenda ---------- */
  function carteGoogle() {
    const g = E.google;
    if (D.mode !== 'live')
      return `<p class="t-corps">Tes séances arrivent dans Google Agenda dès qu’elles sont posées ou réservées.</p><p class="t-petit t-second">Connecte-toi pour relier ton agenda.</p>`;
    if (E.rate)
      return `<p class="t-corps">Impossible de lire ce réglage.</p><button class="bouton bouton--surface" type="button" data-a="relireAgendas"><span class="bouton__nom">Réessayer</span></button>`;
    if (!g) return `<p class="t-petit t-second" role="status">Lecture de tes agendas…</p>`;
    if (!g.dispo) return `<p class="t-corps">L’envoi vers Google Agenda n’est pas ouvert sur ce serveur.</p>`;
    if (g.cal)
      return `<p class="t-corps">Agenda relié. ${esc(DJ.pluriel(g.seances || 0, 'séance'))} à venir envoyée${g.seances > 1 ? 's' : ''}.</p>
        <p class="t-petit t-second dj-adresse">${esc(g.cal)}</p>
        ${g.erreur ? `<div class="bandeau bandeau--attention">${P('attention')}<span class="bandeau__textes"><span class="bandeau__titre">Dernier envoi manqué</span><span class="bandeau__detail">Un nouvel essai part tout seul.</span></span></div>` : ''}
        <div class="reglages__groupe">${DJ.inter('agendaCalendly', 'Envoyer aussi les cours Calendly', !!g.calendly, 'lien')}</div>
        <p class="t-petit t-second">À allumer seulement si Calendly n’écrit pas déjà dans cet agenda, sinon ces cours y seraient deux fois.</p>
        <button class="bouton bouton--surface" type="button" data-a="delierGoogle">${P('corbeille')}<span class="bouton__nom">Retirer cet agenda</span></button>`;
    return `<p class="t-corps">Tes séances arrivent dans Google Agenda dès qu’elles sont posées ou réservées.</p>
      <ol class="dj-pas">
        <li>Sur ordinateur, dans Google Agenda, crée un agenda « Cours ».</li>
        <li><span>Dans ses paramètres, partage-le avec cette adresse, droit <strong>Apporter des modifications aux événements</strong>.</span>
          <span class="t-petit-fort dj-adresse">${esc(g.compte || '')}</span>
          <button class="bouton bouton--surface" type="button" data-a="copierCompteGoogle">${P('lien')}<span class="bouton__nom">Copier l’adresse</span></button></li>
        <li><span>Plus bas, dans <strong>Intégrer l’agenda</strong>, copie l’<strong>ID de l’agenda</strong> et colle-le ici.</span></li>
      </ol>
      <form class="dj-feuille" data-form="googleAgenda" autocomplete="off">
        ${DJ.champ('cal', 'ID de l’agenda', '', { requis: true, max: 200 })}
        <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">Relier l’agenda</span></button>
      </form>`;
  }

  /* ---------- mes rendez-vous bloquent mes créneaux ---------- */
  function carteOccupe() {
    const l = icals();
    const ligne = (u, i) => {
      const x = (E.lus || [])[i],
        txt = !x ? 'Relié' : x.ok ? `Relié et lu · ${DJ.pluriel(x.evenements || 0, 'événement')}` : raison(x.raison);
      return `<div class="ligne"><span class="ligne__textes"><span class="ligne__titre">Agenda ${i + 1}</span><span class="ligne__detail">${esc(txt)}</span>${x && !x.ok ? `<span><span class="etiquette etiquette--erreur">${P('attention')}Ne bloque rien</span></span>` : ''}</span><button class="bouton-picto bouton-picto--plat" type="button" data-a="retirerIcal" data-id="${i}" aria-label="Retirer l’agenda ${i + 1}">${P('corbeille')}</button></div>`;
    };
    return `<p class="t-corps">Quand tu es pris dans ton agenda, tes élèves ne peuvent pas réserver.</p>
      ${l.length ? `<div class="liste">${l.map(ligne).join('')}</div>` : ''}
      ${
        l.length < MAX
          ? `<form class="dj-feuille" data-form="ical" autocomplete="off">
        ${DJ.champ('url', 'Adresse secrète au format iCal', '', { requis: true, max: 500, aide: 'Google Agenda : Paramètres, ton agenda, Intégrer l’agenda. Outlook et iCloud marchent aussi.' })}
        <button class="bouton bouton--surface" type="submit">${P('plus')}<span class="bouton__nom">Ajouter cet agenda</span></button>
      </form>`
          : ''
      }
      <p class="t-petit t-second">Seules les heures sont lues, jamais les titres. Les journées entières ne bloquent rien.</p>`;
  }

  DJ.pageAgendas = () => {
    charger();
    const g = E.google || {},
      n = icals().length,
      souci = (E.lus || []).some(x => !x.ok);
    return `<p class="t-corps t-second">Quatre liens possibles. Chacun s’allume séparément.</p>
      ${R.bloc(
        'Mes séances partent vers',
        R.rangs([
          R.rang({
            picto: 'agenda',
            titre: 'Google Agenda',
            detail: g.cal
              ? `${DJ.pluriel(g.seances || 0, 'séance envoyée', 'séances envoyées')}, en temps réel`
              : 'En temps réel',
            href: '#/reglage/google',
            plus: g.cal
              ? g.erreur
                ? R.etiquette('erreur', 'Envoi manqué')
                : R.etiquette('reussi', 'Relié')
              : E.google
                ? R.etiquette('neutre', 'À relier')
                : ''
          }),
          R.rang({
            picto: 'partager',
            titre: 'Outlook, iCloud et autres',
            detail: 'Un lien à copier dans ton agenda',
            href: '#/reglage/abonnement'
          })
        ])
      )}
      ${R.bloc(
        'Bloque ou remplit mon planning',
        R.rangs([
          R.rang({
            picto: 'interdit',
            titre: 'Mes rendez-vous personnels',
            detail: 'Tes élèves ne réservent pas quand tu es pris',
            href: '#/reglage/occupe',
            plus: n
              ? souci
                ? R.etiquette('erreur', 'À vérifier')
                : R.etiquette('reussi', DJ.pluriel(n, 'agenda lu', 'agendas lus'))
              : R.etiquette('neutre', 'À relier')
          }),
          R.rang({
            picto: 'lien',
            titre: 'Calendly',
            detail: 'Chaque réservation crée la séance',
            href: '#/reglage/calendly',
            plus: DJ.dernierCalendly() ? R.etiquette('reussi', 'Relié') : R.etiquette('neutre', 'À relier')
          })
        ])
      )}`;
  };
  DJ.pageGoogle = () => {
    charger();
    return `<section class="carte pile dj-agendas">${carteGoogle()}</section>`;
  };
  DJ.pageOccupe = () => {
    charger();
    return `<section class="carte pile dj-agendas">${carteOccupe()}</section>`;
  };
  DJ.pageAbonnement = () => `<section class="carte pile dj-agendas">
      <p class="t-corps">Abonne ton agenda au lien de tes cours. Il se met à jour tout seul, avec parfois plusieurs heures de retard.</p>
      <button class="bouton bouton--principal" type="button" data-a="copierLienCours">${P('lien')}<span class="bouton__nom">Copier le lien de mes cours</span></button>
    </section>`;
  DJ.nIcals = () => icals().length;
  /* combien de liens marchent, pour l'index des Réglages */
  DJ.resumeAgendas = () => {
    charger();
    const n = (E.google && E.google.cal ? 1 : 0) + (icals().length ? 1 : 0) + (DJ.dernierCalendly() ? 1 : 0);
    return n ? DJ.pluriel(n, 'relié') : 'À relier';
  };

  /* ---------- gestes ---------- */
  const copier = (txt, titre) =>
    navigator.clipboard
      .writeText(txt)
      .then(() => dire('reussi', titre))
      .catch(() => dire('erreur', 'Copie impossible', txt));
  const demo = () => D.mode !== 'live' && (dire('info', 'Démonstration', 'Connecte-toi pour relier un agenda.'), true);

  DJ.A.relireAgendas = () => {
    E.charge = false;
    charger();
  };
  DJ.A.copierCompteGoogle = () => copier(E.google.compte, 'Adresse copiée');
  DJ.A.copierLienCours = async () => {
    if (demo()) return;
    try {
      await copier((await D.api('/api/coach/agenda-lien')).lien, 'Lien copié');
    } catch (e) {
      dire('erreur', 'Lien indisponible', 'Vérifie ta connexion, puis réessaie.');
    }
  };
  DJ.A.delierGoogle = async () => {
    const ok = await DJ.confirmer({
      titre: 'Retirer cet agenda ?',
      texte: 'Tes séances à venir y seront effacées. Rien ne change dans /Dojo.',
      oui: 'Retirer',
      danger: true
    });
    if (!ok) return;
    try {
      E.google = await D.api(GOOGLE, null, 'DELETE');
      dire('reussi', 'Agenda retiré');
    } catch (e) {
      rate(e);
    }
    DJ.redessiner();
  };
  DJ.A.retirerIcal = async d => {
    const u = icals()[+d.id];
    if (!u) return;
    const ok = await DJ.confirmer({
      titre: `Retirer l’agenda ${+d.id + 1} ?`,
      texte: 'Ses rendez-vous ne bloqueront plus tes créneaux.',
      oui: 'Retirer',
      danger: true
    });
    if (!ok) return;
    if (await D.modifierOffres(o => (o.icals = (o.icals || []).filter(x => x !== u)))) {
      dire('reussi', 'Agenda retiré');
      DJ.A.relireAgendas();
    }
  };

  document.addEventListener('change', async ev => {
    if (ev.target.name !== 'agendaCalendly') return;
    const oui = ev.target.checked;
    try {
      E.google = await D.api(GOOGLE, { calendly: oui }, 'PATCH');
      dire('reussi', oui ? 'Cours Calendly envoyés aussi' : 'Cours Calendly retirés de l’agenda');
    } catch (e) {
      rate(e);
    }
    DJ.redessiner();
  });
  const FORMS = {
    googleAgenda: async f => {
      E.google = await D.api(GOOGLE, { cal: f.cal.value.trim() });
      dire('reussi', 'Agenda relié', 'Tes séances à venir y arrivent.');
      DJ.redessiner();
    },
    ical: async f => {
      const url = f.url.value.trim();
      if (icals().includes(url)) return dire('info', 'Déjà relié', 'Cet agenda est dans la liste.');
      const x = await D.api('/api/coach/agenda-verifier', { url });
      if (!x.ok) return dire('erreur', 'Agenda pas relié', raison(x.raison));
      if (!(await D.modifierOffres(o => (o.icals = (o.icals || []).concat(url))))) return;
      dire('reussi', 'Agenda relié', `${DJ.pluriel(x.evenements || 0, 'événement')} lu${x.evenements > 1 ? 's' : ''}.`);
      DJ.A.relireAgendas();
    }
  };
  document.addEventListener('submit', async ev => {
    const f = ev.target,
      faire = FORMS[f.dataset.form];
    if (!faire) return;
    ev.preventDefault();
    const b = f.querySelector('[type="submit"]');
    if (b.disabled || demo()) return;
    b.disabled = true;
    try {
      await faire(f);
    } catch (e) {
      dire('erreur', 'Agenda pas relié', e.status ? e.message : 'Vérifie ta connexion, puis réessaie.');
    }
    b.disabled = false;
  });
})();
