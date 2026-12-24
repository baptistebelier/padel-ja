/* Nouvelle /Dojo — dojo/paiement.js : l'éditeur de paiement d'un achat (#/paiement/élève:achat).
   Un paiement prévu : { s: numéro de la séance qui le demande (0 : à l'achat), j: ou une date, m: montant, ok: date de
   réception, moyen }. Le total des paiements vaut toujours le prix ; ce qui est reçu ne bouge jamais quand on change le plan. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const dire = (titre, detail, action) => window.Socle.message({ etat: 'reussi', titre, detail, action });
  const refus = (titre, detail) => window.Socle.message({ etat: 'erreur', titre, detail });
  const c = m => Math.round((+m || 0) * 100);
  const nombre = v => parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
  const somme = l => l.reduce((s, x) => s + c(x.m), 0) / 100;
  const estDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const MOYENS = ['Carte', 'Espèces', 'Virement', 'Chèque'];
  const etiquette = (genre, picto, txt) => `<span class="etiquette etiquette--${genre}">${P(picto)}${esc(txt)}</span>`;

  /* ---------- le calcul ---------- */
  /* n parts dont la somme fait exactement le total, en euros entiers quand c'est possible */
  M.partager = (total, n) => {
    const t = c(total),
      u = t % 100 === 0 && t / 100 >= n ? 100 : 1,
      base = Math.floor(t / u / n),
      plus = Math.round(t / u) - base * n;
    return Array.from({ length: n }, (_, i) => ((base + (i < plus ? 1 : 0)) * u) / 100);
  };
  /* un achat sans suivi de paiement est compté payé le jour de l'achat, comme partout ailleurs */
  const prevus = a =>
    a.pay && Array.isArray(a.pay.ech) && a.pay.ech.length
      ? a.pay.ech
      : [{ s: 0, m: R.prixAchat(a, D.offres), ok: a.d, moyen: '' }];
  const ordre = (x, y) =>
    !!y.ok - !!x.ok ||
    (x.ok && y.ok ? String(x.ok).localeCompare(String(y.ok)) : 0) ||
    !!x.j - !!y.j ||
    (x.j ? x.j.localeCompare(y.j) : (+x.s || 0) - (+y.s || 0));
  /* où en est le paiement d'un achat */
  M.pointPaiement = (k, a) => {
    const ech = prevus(a),
      r = M.achats(k).achats.find(x => x.id === a.id) || {},
      dus = ech.filter(x => !x.ok);
    return {
      ech,
      prix: somme(ech),
      recu: somme(ech.filter(x => x.ok)),
      reste: somme(dus),
      faites: +r.used || 0,
      suivant: dus[0]
    };
  };
  /* reçoit un montant : les paiements prévus se règlent dans l'ordre ; le dernier touché se coupe en deux s'il n'est pas couvert */
  M.encaisser = (a, montant, jour, moyen, premier) => {
    const dus = a.pay.ech.filter(x => !x.ok).sort((x, y) => (y === premier) - (x === premier));
    let reste = c(montant);
    for (const x of dus) {
      if (reste <= 0) break;
      const m = c(x.m);
      if (m > reste) {
        const suite = Object.assign({}, x, { m: (m - reste) / 100 });
        a.pay.ech.splice(a.pay.ech.indexOf(x) + 1, 0, suite);
        x.m = reste / 100;
      }
      reste -= Math.min(m, reste);
      x.ok = jour;
      if (moyen) x.moyen = moyen;
    }
    if (moyen) a.pay.moyen = moyen;
    a.pay.ech.sort(ordre);
    return reste / 100;
  };

  /* ---------- écrire, avec un retour en arrière ---------- */
  const lireId = id => {
    const [k, a] = String(id).split(':');
    return { k, a: ((D.get('eleve', k) || {}).achats || []).find(x => x.id === a) };
  };
  function changer(id, faire, titre, detail) {
    const { k, a } = lireId(id);
    if (!a) return;
    const avant = JSON.stringify({ pay: a.pay, prix: a.prix }),
      club = D.club;
    D.modifier('eleve', k, e => {
      const h = (e.achats || []).find(x => x.id === a.id);
      if (!h) return;
      h.pay = Object.assign({}, h.pay, { ech: prevus(h).map(x => Object.assign({}, x)) });
      delete h.pay.off;
      faire(h);
      h.pay.ech.sort(ordre);
    });
    if (titre)
      dire(titre, detail, {
        nom: 'Annuler',
        faire: async h => {
          h.fermer();
          if (club !== D.club) await D.ouvrirClub(club);
          D.modifier('eleve', k, e => {
            const b = (e.achats || []).find(x => x.id === a.id);
            if (!b) return;
            const v = JSON.parse(avant);
            ['pay', 'prix'].forEach(q => (v[q] === undefined ? delete b[q] : (b[q] = v[q])));
          });
        }
      });
  }
  /* remplace ce qui n'est pas encore reçu par un nouveau plan : quand = [{ s }] ou [{ s: 0, j }] */
  const replanifier = (h, quand) => {
    const recus = h.pay.ech.filter(x => x.ok),
      reste = somme(h.pay.ech.filter(x => !x.ok)),
      parts = M.partager(reste, quand.length);
    h.pay.ech = recus.concat(quand.map((q, i) => Object.assign({ s: 0 }, q, { m: parts[i], ok: '' })));
  };

  /* ---------- les façons de payer ---------- */
  const S = (DJ.S.paiement = { id: '', mode: '' });
  const FACONS = [
    ['une', 'argent', 'En une fois'],
    ['seances', 'cours', 'Par séances'],
    ['mois', 'agenda', 'Chaque mois'],
    ['libre', 'crayon', 'Sur mesure']
  ];
  const egales = l => l.every(x => Math.abs(c(x.m) - c(l[0].m)) <= 100);
  /* la façon que montrent les paiements déjà notés */
  function facon(ech) {
    const dus = ech.filter(x => !x.ok);
    if (dus.length <= 1) return 'une';
    if (dus.every(x => x.j) && egales(dus) && new Set(dus.map(x => x.j.slice(8))).size === 1) return 'mois';
    return dus.every(x => !x.j) && egales(dus) ? 'seances' : 'libre';
  }
  const FOIS = [2, 3, 4, 5, 6, 10, 12];
  const moisPlus = (d, n) => {
    const [y, m, j] = d.split('-').map(Number),
      fin = new Date(y, m + n, 0).getDate();
    return DJ.iso(new Date(y, m - 1 + n, Math.min(j, fin)));
  };
  /* les paiements par séances possibles : après ce qui est déjà demandé par un paiement reçu */
  const prises = ech => new Set(ech.filter(x => x.ok && !x.j && +x.s > 0).map(x => +x.s));
  const repartir = (a, n) => {
    const pris = prises(prevus(a)),
      libres = Array.from({ length: +a.n }, (_, i) => i + 1).filter(s => !pris.has(s) && s > Math.max(0, ...pris));
    return Array.from({ length: Math.min(n, libres.length) }, (_, i) => ({
      s: libres[Math.floor((i * libres.length) / Math.min(n, libres.length))]
    }));
  };
  const parMois = (a, n) => {
    const auj = DJ.auj(),
      deb = a.d > auj ? a.d : prevus(a).some(x => x.ok) ? moisPlus(auj, 1) : auj;
    return Array.from({ length: n }, (_, i) => ({ s: 0, j: moisPlus(deb, i) }));
  };
  const quand = x => {
    if (x.j) return `Le ${DJ.jourLong(x.j).split(' ').slice(1).join(' ')}`;
    return +x.s > 0 ? `À la ${+x.s === 1 ? '1re' : `${+x.s}e`} séance` : 'À l’achat';
  };
  M.quandPaiement = quand;

  /* ---------- la page ---------- */
  const lien = (id, i) => ` data-id="${esc(id)}"${i == null ? '' : ` data-i="${i}"`}`;
  DJ.ECRANS.paiement = {
    pleinePage: true,
    parent: 'eleves',
    menu: 'eleves',
    retour: id => ['eleve', lireId(id).k],
    titre: id => {
      const { k, a } = lireId(id);
      return ['Paiement', a ? `${M.nom(k)} · ${a.nom || 'Achat'}` : ''];
    },
    corps: id => {
      const { k, a } = lireId(id);
      if (!a) return DJ.etat('argent', 'Achat introuvable', 'Il a peut-être été retiré.');
      const p = M.pointPaiement(k, a);
      if (S.id !== id) Object.assign(S, { id, mode: facon(p.ech) });
      const dus = p.ech.filter(x => !x.ok),
        part = p.prix ? Math.min(100, Math.round((p.recu / p.prix) * 100)) : 100;
      const tete = `<section class="carte dj-regler__total">
        <div><span class="t-petit t-second">Reçu</span><strong class="dj-regler__somme">${esc(DJ.euros(p.recu))}</strong><span class="t-petit t-second">sur ${esc(DJ.euros(p.prix))}</span></div>
        <button class="bouton bouton--surface bouton--petit" type="button" data-a="payPrix"${lien(id)}>${P('crayon')}<span class="bouton__nom">Changer le prix</span></button>
        <div class="dj-regler__jauge" role="img" aria-label="${part} % reçu"><span style="width:${part}%"></span></div>
      </section>`;
      const modes = FACONS.filter(m => m[0] !== 'seances' || (a.t === 'pack' && +a.n > 1)).filter(
        m => m[0] !== 'mois' || a.t !== 'seance'
      );
      const puces = (nom, actif, max) =>
        `<div class="filtres dj-regler__fois" role="group" aria-label="Nombre de paiements">${FOIS.filter(n => n <= max)
          .map(
            n =>
              `<button class="filtre" type="button" data-a="${nom}"${lien(id)} data-n="${n}" aria-pressed="${n === actif}">${n} fois</button>`
          )
          .join('')}</div>`;
      let reglage = '';
      if (S.mode === 'une')
        reglage = `<p class="t-petit t-second">${esc(dus.length ? `${DJ.euros(p.reste)} ${quand(dus[0]).replace(/^./, l => l.toLowerCase())}. Touche ce paiement pour choisir quand.` : '')}</p>`;
      if (S.mode === 'seances') {
        const pris = prises(p.ech),
          voulues = new Set(dus.filter(x => !x.j && +x.s > 0).map(x => +x.s)),
          libres = +a.n - Math.max(0, ...pris);
        reglage =
          (libres > 1 ? puces('payFois', dus.length, libres) : '') +
          `<p class="t-petit t-second">Touche les séances où tu demandes un paiement. Le montant se partage tout seul.</p>
          <div class="dj-cases dj-regler__cases" role="group" aria-label="Séances où un paiement est demandé">${Array.from(
            { length: +a.n },
            (_, i) => {
              const s = i + 1;
              return pris.has(s)
                ? `<span data-faite title="Paiement reçu">${P('cocher')}</span>`
                : `<button type="button" data-a="paySeance"${lien(id)} data-s="${s}" aria-pressed="${voulues.has(s)}" aria-label="Séance ${s}">${s}</button>`;
            }
          ).join('')}</div>`;
      }
      if (S.mode === 'mois')
        reglage =
          puces('payMois', dus.length, 12) +
          '<p class="t-petit t-second">Le même jour chaque mois. Touche un paiement pour changer sa date.</p>';
      if (S.mode === 'libre')
        reglage =
          '<p class="t-petit t-second">Touche un paiement pour changer son montant ou son moment. Le reste se partage sur les suivants.</p>';
      const facons = dus.length
        ? `<section class="carte dj-regler__facon"><h2 class="dj-section">${p.recu ? `Les ${esc(DJ.euros(p.reste))} qui restent` : 'Comment payer'}</h2>
          <div class="dj-regler__modes" role="radiogroup" aria-label="Façon de payer">${modes
            .map(
              ([m, picto, nom]) =>
                `<button type="button" role="radio" aria-checked="${m === S.mode}" data-a="payFacon"${lien(id)} data-mode="${m}">${P(picto)}<span>${nom}</span></button>`
            )
            .join('')}</div>${reglage}</section>`
        : `<section class="carte">${DJ.etat('cocher', 'Tout est payé', 'Touche un paiement pour corriger sa date, ou l’annuler.', '', 'reussi')}</section>`;
      const auj = DJ.auj();
      const ligne = (x, i) => {
        const du = !x.ok && R.echue(x, p.faites, auj),
          detail = x.ok
            ? [`Reçu le ${DJ.jourCourt(estDate(x.ok) ? x.ok : a.d).toLowerCase()}`, x.moyen || (a.pay || {}).moyen]
                .filter(Boolean)
                .join(' · ')
            : quand(x);
        return `<div class="ligne dj-regler__ligne"><button class="dj-regler__quoi" type="button" data-a="${x.ok ? 'payRecu' : 'payModifier'}"${lien(id, i)}><span class="dj-regler__rang"${x.ok ? ' data-recu' : ''}>${x.ok ? P('cocher') : i + 1}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.euros(x.m))}</span><span class="ligne__detail">${esc(detail)}</span>${du ? `<span>${etiquette('attention', 'attention', 'À encaisser')}</span>` : ''}</span></button>${x.ok ? P('droite', 'ligne__chevron') : `<button class="bouton bouton--surface bouton--petit" type="button" data-a="payEncaisser"${lien(id, i)}>${P('cocher')}<span class="bouton__nom">Encaisser</span></button>`}</div>`;
      };
      const liste = `<section class="carte dj-regler__liste"><h2 class="dj-section">Paiements</h2><div class="liste">${p.ech.map(ligne).join('')}</div>
        ${dus.length ? `<button class="bouton bouton--surface bouton--plein" type="button" data-a="payAjouter"${lien(id)}>${P('plus')}<span class="bouton__nom">Ajouter un paiement</span></button>` : ''}</section>`;
      return `<div class="dj-regler"><div class="dj-regler__col">${tete}${facons}</div>${liste}</div>`;
    }
  };
  DJ.A.paiementAchat = d => {
    S.id = '';
    DJ.aller('paiement', d.id + ':' + d.achat);
  };

  /* ---------- changer le plan ---------- */
  DJ.A.payFacon = d => {
    const { a } = lireId(d.id);
    if (!a || d.mode === S.mode) return;
    S.mode = d.mode;
    if (d.mode === 'libre') return DJ.redessiner();
    changer(
      d.id,
      h =>
        replanifier(
          h,
          d.mode === 'une'
            ? [{ s: 0 }]
            : d.mode === 'mois'
              ? parMois(h, 3)
              : repartir(h, 3).length
                ? repartir(h, 3)
                : [{ s: +h.n }]
        ),
      'Paiements répartis',
      FACONS.find(m => m[0] === d.mode)[2]
    );
  };
  DJ.A.payFois = d =>
    changer(d.id, h => replanifier(h, repartir(h, +d.n)), 'Paiements répartis', `${d.n} fois, selon les séances`);
  DJ.A.payMois = d =>
    changer(d.id, h => replanifier(h, parMois(h, +d.n)), 'Paiements répartis', `${d.n} fois, chaque mois`);
  DJ.A.paySeance = d => {
    const { a } = lireId(d.id),
      s = +d.s,
      l = prevus(a)
        .filter(x => !x.ok && !x.j && +x.s > 0)
        .map(x => +x.s),
      suite = l.includes(s) ? l.filter(x => x !== s) : l.concat(s);
    if (!suite.length) return refus('Garde au moins un paiement');
    changer(d.id, h =>
      replanifier(
        h,
        suite.sort((x, y) => x - y).map(x => ({ s: x }))
      )
    );
  };
  DJ.A.payAjouter = d => {
    S.mode = 'libre';
    changer(
      d.id,
      h => {
        // le plus gros paiement prévu se partage en deux
        const dus = h.pay.ech.filter(x => !x.ok),
          gros = dus.reduce((m, x) => (c(x.m) > c(m.m) ? x : m), dus[0]),
          [un, deux] = M.partager(gros.m, 2),
          der = dus[dus.length - 1];
        gros.m = un;
        h.pay.ech.push(
          Object.assign(
            { m: deux, ok: '' },
            der.j ? { s: 0, j: moisPlus(der.j, 1) } : { s: Math.min((+der.s || 0) + 1, +h.n || 1) }
          )
        );
      },
      'Paiement ajouté',
      'Le plus gros a été partagé en deux'
    );
  };

  /* ---------- un paiement ---------- */
  const moyens = (actuel, nom = 'moyen') =>
    DJ.choix(
      nom,
      'Moyen de paiement',
      [...new Set(MOYENS.concat(actuel || []))].map(m => [m, m]),
      actuel || 'Carte'
    );
  const pied = (picto, nom) =>
    `<button class="bouton bouton--principal bouton--plein" type="submit">${P(picto)}<span class="bouton__nom">${nom}</span></button>`;
  const montant = m => String(m).replace('.', ',');
  const lireEch = d => {
    const { a } = lireId(d.id);
    return a ? { a, x: prevus(a)[+d.i] } : {};
  };
  DJ.A.payEncaisser = d => {
    const { a, x } = lireEch(d);
    if (!x) return;
    DJ.panneau(
      'Encaisser',
      `<form class="dj-feuille" data-form="payEncaisser"${lien(d.id, d.i)}>
        <div class="dj-champs-2">${DJ.champ('montant', 'Montant (€)', montant(x.m), { mode: 'decimal', requis: true })}${DJ.champ('jour', 'Reçu le', DJ.auj(), { type: 'date', requis: true })}</div>
        ${moyens((a.pay || {}).moyen)}
        <p class="t-petit t-second">Un montant plus petit laisse le reste à encaisser. Un montant plus grand avance sur les suivants.</p>
        ${pied('cocher', 'Encaisser')}
      </form>`
    );
  };
  DJ.A.payModifier = d => {
    const { a, x } = lireEch(d);
    if (!x) return;
    const n = a.t === 'pack' ? +a.n || 0 : 0,
      seul = prevus(a).filter(y => !y.ok).length < 2,
      type = x.j ? 'date' : +x.s > 0 && n ? 'seance' : 'achat';
    DJ.panneau(
      'Paiement prévu',
      `<form class="dj-feuille" data-form="payModifier"${lien(d.id, d.i)}>
        ${DJ.champ('montant', 'Montant (€)', montant(x.m), { mode: 'decimal', requis: true })}
        ${DJ.segments('type', 'Demandé', [['achat', 'À l’achat'], ...(n ? [['seance', 'À une séance']] : []), ['date', 'À une date']], type)}
        <div data-si="seance"${type === 'seance' ? '' : ' hidden'}>${
          n
            ? DJ.choix(
                's',
                'Quand elle est faite',
                Array.from({ length: n }, (_, i) => [String(i + 1), `Séance ${i + 1} sur ${n}`]),
                String(+x.s || 1)
              )
            : ''
        }</div>
        <div data-si="date"${type === 'date' ? '' : ' hidden'}>${DJ.champ('j', 'Le', x.j || DJ.auj(), { type: 'date' })}</div>
        <p class="t-petit t-second">Le total reste au prix de l’achat : la différence passe sur les autres paiements prévus.</p>
        ${pied('cocher', 'Enregistrer')}
        ${seul ? '' : `<button class="action-panneau action-panneau--danger" type="button" data-fermer data-a="payRetirer"${lien(d.id, d.i)}>${P('corbeille')}<span class="bouton__nom">Retirer ce paiement</span></button>`}
      </form>`
    );
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-form="payModifier"] [data-seg-nom="type"] [data-valeur]');
    if (b)
      b.closest('form')
        .querySelectorAll('[data-si]')
        .forEach(z => (z.hidden = z.dataset.si !== b.dataset.valeur));
  });
  DJ.A.payRecu = d => {
    const { a, x } = lireEch(d);
    if (!x) return;
    DJ.panneau(
      `${DJ.euros(x.m)} reçus`,
      `<form class="dj-feuille" data-form="payRecu"${lien(d.id, d.i)}>
        ${DJ.champ('jour', 'Reçu le', estDate(x.ok) ? x.ok : a.d, { type: 'date', requis: true })}
        ${moyens(x.moyen || (a.pay || {}).moyen)}
        ${pied('cocher', 'Enregistrer')}
        <button class="bouton bouton--discret bouton--plein" type="button" data-fermer data-a="payAnnuler"${lien(d.id, d.i)}>${P('annuler')}<span class="bouton__nom">Pas encore reçu</span></button>
      </form>`
    );
  };
  DJ.A.payAnnuler = d =>
    changer(
      d.id,
      h => {
        const x = h.pay.ech[+d.i];
        if (!x) return;
        x.ok = '';
        delete x.moyen;
      },
      'Paiement à encaisser de nouveau'
    );
  /* la différence de montant passe sur les autres paiements prévus, d'abord sur les suivants */
  const reporter = (h, x, m) => {
    let ecart = c(x.m) - c(m);
    const dus = h.pay.ech.filter(y => !y.ok),
      i = dus.indexOf(x),
      autres = dus.slice(i + 1).concat(dus.slice(0, i));
    x.m = m;
    if (ecart > 0) {
      if (autres.length) {
        M.partager(somme(autres) + ecart / 100, autres.length).forEach((v, j) => (autres[j].m = v));
      } else {
        h.pay.ech.push(
          Object.assign({}, x, x.j ? { j: moisPlus(x.j, 1) } : { s: Math.min((+x.s || 0) + 1, +h.n || 1) }, {
            m: ecart / 100
          })
        );
      }
    } else if (ecart < 0) {
      const reste = c(somme(autres)) + ecart;
      if (reste <= 0) h.pay.ech = h.pay.ech.filter(y => !autres.includes(y));
      else M.partager(reste / 100, autres.length).forEach((v, j) => (autres[j].m = v));
      h.pay.ech = h.pay.ech.filter(y => y.ok || c(y.m) > 0);
    }
  };
  DJ.A.payRetirer = d => {
    S.mode = 'libre';
    changer(
      d.id,
      h => {
        const x = h.pay.ech[+d.i],
          autres = h.pay.ech.filter(y => !y.ok && y !== x);
        if (!x || !autres.length) return;
        M.partager(somme(autres) + x.m, autres.length).forEach((v, j) => (autres[j].m = v));
        h.pay.ech = h.pay.ech.filter(y => y !== x);
      },
      'Paiement retiré',
      'Son montant passe sur les autres'
    );
  };
  DJ.A.payPrix = d => {
    const { a } = lireId(d.id);
    if (!a) return;
    DJ.panneau(
      'Changer le prix',
      `<form class="dj-feuille" data-form="payPrix"${lien(d.id)}>
        ${DJ.champ('prix', 'Prix de l’achat (€)', montant(somme(prevus(a))), { mode: 'decimal', requis: true })}
        <p class="t-petit t-second">La différence se partage sur ce qui n’est pas encore reçu.</p>
        ${pied('cocher', 'Enregistrer')}
      </form>`
    );
  };

  const FORMES = {
    payEncaisser(f, v) {
      const { a, x } = lireEch(f.dataset),
        m = nombre(v.montant),
        reste = a ? somme(prevus(a).filter(y => !y.ok)) : 0;
      if (!x || x.ok) return;
      if (!(m > 0)) return refus('Montant à vérifier');
      if (!estDate(v.jour)) return refus('Date à vérifier');
      if (c(m) > c(reste)) return refus('Montant trop grand', `Il reste ${DJ.euros(reste)} à encaisser sur cet achat.`);
      changer(
        f.dataset.id,
        h => M.encaisser(h, m, v.jour, v.moyen, h.pay.ech[+f.dataset.i]),
        `${DJ.euros(m)} encaissés`,
        M.nom(lireId(f.dataset.id).k)
      );
      return true;
    },
    payModifier(f, v) {
      const { a, x } = lireEch(f.dataset),
        m = nombre(v.montant),
        reste = a ? somme(prevus(a).filter(y => !y.ok)) : 0;
      if (!x || x.ok) return;
      if (!(m > 0)) return refus('Montant à vérifier');
      if (c(m) > c(reste)) return refus('Montant trop grand', `Il reste ${DJ.euros(reste)} sur cet achat.`);
      if (v.type === 'date' && !estDate(v.j)) return refus('Date à vérifier');
      S.mode = 'libre';
      changer(
        f.dataset.id,
        h => {
          const y = h.pay.ech[+f.dataset.i];
          delete y.j;
          y.s = v.type === 'seance' ? +v.s : 0;
          if (v.type === 'date') y.j = v.j;
          reporter(h, y, m);
        },
        'Paiement modifié',
        DJ.euros(m)
      );
      return true;
    },
    payRecu(f, v) {
      if (!estDate(v.jour)) return refus('Date à vérifier');
      changer(
        f.dataset.id,
        h => {
          const x = h.pay.ech[+f.dataset.i];
          x.ok = v.jour;
          x.moyen = v.moyen;
        },
        'Paiement corrigé'
      );
      return true;
    },
    payPrix(f, v) {
      const { a } = lireId(f.dataset.id),
        prix = nombre(v.prix),
        recu = a ? somme(prevus(a).filter(x => x.ok)) : 0;
      if (!(prix >= 0)) return refus('Prix à vérifier');
      if (c(prix) < c(recu))
        return refus('Prix trop bas', `${DJ.euros(recu)} sont déjà reçus : corrige d’abord ce paiement.`);
      changer(f.dataset.id, h => M.changerPrix(h, prix), 'Prix changé', DJ.euros(prix));
      return true;
    }
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form]');
    if (!f || !Object.prototype.hasOwnProperty.call(FORMES, f.dataset.form)) return;
    ev.preventDefault();
    if (FORMES[f.dataset.form](f, DJ.lire(f))) DJ.fermerPanneau();
  });
  /* un nouvel achat payé en plusieurs fois : le calendrier de son pack, sinon trois fois */
  M.planDefaut = (h, produit) => {
    h.pay = { ech: [{ s: 0, m: h.prix, ok: '' }] };
    if (produit && (produit.ech || []).length > 1) h.pay.ech = R.planPaiement(h.prix, produit.ech, produit.echm);
    else replanifier(h, h.t === 'pack' && +h.n > 1 ? repartir(h, 3) : parMois(h, 3));
  };

  /* ---------- sur la carte de l'achat ---------- */
  DJ.lignePaiement = (k, a) => {
    const p = M.pointPaiement(k, a);
    return `<button class="dj-pack" type="button" data-a="paiementAchat" data-id="${esc(k)}" data-achat="${esc(a.id)}"><span class="dj-pack__picto">${P('argent')}</span><span class="ligne__textes"><span class="dj-pack__noms">${esc(p.reste ? `${DJ.euros(p.recu)} reçus sur ${DJ.euros(p.prix)}` : `${DJ.euros(p.prix)} reçus`)}</span><span class="t-petit t-second">${esc(p.suivant ? `Prochain : ${DJ.euros(p.suivant.m)}, ${quand(p.suivant).replace(/^./, l => l.toLowerCase())}` : 'Tout est payé')}</span></span>${P('droite', 'ligne__chevron')}</button>`;
  };
})();
