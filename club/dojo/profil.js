/* Nouvelle /Dojo — dojo/profil.js : mon nom, ma photo et ma fiche d'enseignant (Figma 157:1526).
   Rangés dans ma fiche de membre du club : member.n, member.photo et member.pro (diplôme, coordonnées, tarifs,
   présentation). Publiée, elle se lit dans /Buvette, sur la page de l'enseignant.
   A : la fiche telle qu'on la voit, un crayon par bloc ; B : ce qu'il reste à remplir ; C : la carte à partager.
   A et B portent les mêmes champs, repliés ou non : la barre « Enregistrer » les relève tous. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    esc = DJ.esc,
    F = window.FicheProf,
    R = window.Reglages;
  const moi = () => D.get('member', D.moi) || {};
  // seulement une image rangée sur le serveur ou incluse, jamais une adresse arbitraire
  const sure = u => (/^(\/medias\/[\w./-]+|data:image\/(png|jpeg|webp);base64,[\w+/=]+)$/.test(u || '') ? u : '');
  DJ.maPhoto = () => sure(moi().photo);
  DJ.fichePubliee = () => F.publiee(moi().pro);

  const CHAMPS = ['dip', 'since', 'sports', 'tel', 'mail', 'web', 'book', 'tarifs', 'bio'];
  const depart = () => {
    const p = moi().pro || {},
      o = { nom: M.nom(D.moi), on: F.publiee(p), age: !!p.age };
    CHAMPS.forEach(k => (o[k] = p[k] == null ? '' : String(p[k])));
    return o;
  };
  // les blocs dépliés le restent quand l'écran se redessine
  const ouverts = new Set();

  /* ---------- les blocs : nom, picto, invite, champs, ce qui est rempli ---------- */
  const formules = () => (D.offres || {}).formules || [];
  const BLOCS = {
    qui: {
      nom: 'Nom et diplôme',
      picto: 'joueur',
      invite: 'Ton diplôme et ton année de début',
      fait: v => v.nom && v.dip,
      dit: v => [v.nom, F.phrase(v)].filter(Boolean).join(', '),
      champs: v =>
        `<div class="reglages__large">${DJ.champ('nom', 'Nom affiché', v.nom, { requis: true, max: 60 })}</div>${DJ.champ('dip', 'Diplôme', v.dip, { max: 120 })}${DJ.champ('since', 'Enseigne depuis (année)', v.since, { mode: 'numeric', max: 4 })}`
    },
    bio: {
      nom: 'Présentation',
      picto: 'document',
      invite: 'Deux phrases sur ta façon d’enseigner',
      fait: v => v.bio,
      dit: v => v.bio,
      vue: v => (v.bio ? `<p>${esc(v.bio)}</p>` : '') + F.puces(F.sports(v)),
      champs: v =>
        `<div class="reglages__large">${DJ.champ('bio', 'Présentation', v.bio, { long: true, lignes: 4 })}</div><div class="reglages__large">${DJ.champ('sports', 'Sports et publics, séparés par des virgules', v.sports, { max: 80 })}</div><div class="reglages__large">${DJ.inter('age', 'Montrer mon âge', v.age)}</div>`
    },
    tarifs: {
      nom: 'Tarifs',
      picto: 'argent',
      invite: 'Tes prix, pour éviter la question',
      fait: v => v.tarifs || formules().length,
      dit: v =>
        formules().length
          ? formules()
              .slice(0, 3)
              .map(f => `${f.nom} ${DJ.euros(f.prix)}`)
              .join(', ')
          : v.tarifs,
      vue: v =>
        formules().length
          ? B.tuiles(
              formules()
                .slice(0, 4)
                .map((f, i) =>
                  B.tuile(f.nom || 'Cours', DJ.euros(f.prix), f.duree ? DJ.duree(+f.duree) : '', { fonce: !i })
                )
                .join('')
            )
          : v.tarifs
            ? `<p>${esc(v.tarifs)}</p>`
            : '',
      champs: v =>
        `<div class="reglages__large">${DJ.champ('tarifs', 'Tarifs, un par ligne', v.tarifs, { long: true, lignes: 4 })}</div><button class="bouton bouton--surface" type="button" data-a="voirFormules">${P('argent')}<span class="bouton__nom">Mes formules</span></button>`
    },
    contact: {
      nom: 'Contact',
      picto: 'message',
      invite: 'Comment te joindre',
      fait: v => v.tel || v.mail || v.web || v.book,
      dit: v => [v.tel, v.mail, v.web, v.book].filter(Boolean).join(', '),
      vue: v => {
        const l = [
          [v.tel, 'telephone', 'Téléphone'],
          [v.mail, 'envoyer', 'E-mail'],
          [v.web, 'lien', 'Site internet'],
          [v.book, 'agenda', 'Lien de réservation']
        ].filter(x => x[0]);
        return l.length
          ? `<div class="liste rangs">${l.map(([x, picto, nom]) => `<div class="ligne">${B.vignette(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${esc(x)}</span></span></div>`).join('')}</div>`
          : '';
      },
      champs: v =>
        `${DJ.champ('tel', 'Téléphone', v.tel, { type: 'tel', max: 30 })}${DJ.champ('mail', 'E-mail', v.mail, { type: 'email', max: 120 })}${DJ.champ('web', 'Site internet', v.web, { max: 200 })}${DJ.champ('book', 'Lien de réservation', v.book, { max: 200 })}`
    }
  };

  const boutonPhoto = nom =>
    `<label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${nom}</span><input type="file" accept="image/*" data-photo-moi></label>`;
  const retirer = () =>
    DJ.maPhoto()
      ? '<button class="bouton bouton--discret" type="button" data-a="retirerPhoto">Retirer la photo</button>'
      : '';
  const visible = v =>
    DJ.inter('on', 'Visible dans /Buvette', v.on, 'oeil').replace('ligne-reglage"', 'ligne-reglage carte"');
  const affiche = (v, outil) =>
    F.affiche({
      nom: v.nom || 'Ton nom',
      photo: DJ.maPhoto(),
      initiales: DJ.initiales(v.nom),
      sous: F.phrase(v),
      outil
    });
  const lienPage = (id, picto, titre, detail) =>
    `<a class="ligne" href="#/reglage/${id}">${B.vignette(picto)}<span class="ligne__textes"><span class="ligne__titre">${titre}</span><span class="ligne__detail">${esc(detail)}</span></span>${P('droite', 'ligne__chevron')}</a>`;

  /* ---------- A : la fiche telle qu'on la voit ---------- */
  const vueDe = (b, v) => {
    const h = b.vue ? b.vue(v) : b.dit(v) ? `<p>${esc(b.dit(v))}</p>` : '';
    return h
      ? /^<p>|prof-puces/.test(h)
        ? `<div class="carte dj-bloc-prof__vue">${h}</div>`
        : h
      : `<p class="t-petit t-second">${b.invite}.</p>`;
  };
  const enDirect = v =>
    `${visible(v)}<div data-direct="affiche">${affiche(v, boutonPhoto('Changer'))}</div>${retirer()}${Object.entries(
      BLOCS
    )
      .map(
        ([id, b]) =>
          `<details class="dj-bloc-prof" data-bloc-prof="${id}"${ouverts.has(id) ? ' open' : ''}><summary><h3>${b.nom}</h3><span class="bouton-picto" aria-hidden="true">${P('crayon')}</span></summary><div class="carte reglages__champs">${b.champs(v)}</div></details><div data-direct="${id}">${vueDe(b, v)}</div>`
      )
      .join(
        ''
      )}<div class="liste rangs">${lienPage('reservation', 'agenda', 'Page de réservation', DJ.pageOuverte() ? 'Ouverte à tous' : 'Fermée')}${lienPage('horaires', 'horloge', 'Mes disponibilités', DJ.minutesSemaine() ? DJ.duree(DJ.minutesSemaine()) + ' par semaine' : 'À remplir')}</div>`;

  /* ---------- B : ce qu'il reste à remplir ---------- */
  const aRemplir = v => {
    const l = Object.entries(BLOCS),
      photo = !!DJ.maPhoto(),
      manque = l.filter(([, b]) => !b.fait(v)),
      fait = l.filter(([, b]) => b.fait(v)),
      n = manque.length + (photo ? 0 : 1),
      total = l.length + 1;
    const bloc =
      ok =>
      ([id, b]) =>
        `<details data-bloc-prof="${id}"${ouverts.has(id) ? ' open' : ''}><summary><span class="dj-a-remplir__case"${ok ? ' data-ok' : ''}>${P(ok ? 'cocher' : b.picto)}</span><span class="ligne__textes"><span class="ligne__titre">${b.nom}</span><span class="ligne__detail">${esc(ok ? b.dit(v).slice(0, 80) : b.invite)}</span></span>${ok ? P('droite') : '<span class="dj-ajouter">Ajouter</span>'}</summary><div><div class="reglages__champs">${b.champs(v)}</div></div></details>`;
    const rang = `<details data-bloc-prof="photo"${ouverts.has('photo') ? ' open' : ''}><summary><span class="dj-a-remplir__case"${photo ? ' data-ok' : ''}>${P(photo ? 'cocher' : 'photo')}</span><span class="ligne__textes"><span class="ligne__titre">${photo ? 'Ta photo' : 'Une vraie photo'}</span><span class="ligne__detail">${photo ? 'On te reconnaît' : 'On te reconnaît sur le court'}</span></span>${photo ? P('droite') : '<span class="dj-ajouter">Ajouter</span>'}</summary><div>${boutonPhoto(photo ? 'Changer la photo' : 'Choisir une photo')}${retirer()}</div></details>`;
    const groupe = (titre, x) =>
      x.length
        ? `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">${titre}</h2><span>${x.length}</span></div><div class="dj-a-remplir">${x.join('')}</div></section>`
        : '';
    return `<div class="dj-rempli"><div>${R.visage(v.nom, DJ.maPhoto(), '72')}<div><h2>${n === 0 ? 'Complète' : n < 3 ? 'Presque complète' : 'À compléter'}</h2><div class="progression__piste" role="progressbar" aria-label="Fiche remplie" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total - n}"><span style="--v:${Math.round((100 * (total - n)) / total)}%"></span></div></div></div><p>${n ? `Encore ${DJ.pluriel(n, 'bloc')}, et tes élèves sauront tout.` : 'Tes élèves savent tout de toi.'}</p></div>${groupe('Il manque', manque.map(bloc(false)).concat(photo ? [] : rang))}${groupe('C’est fait', fait.map(bloc(true)).concat(photo ? rang : []))}${visible(v)}`;
  };

  /* ---------- C : la carte à partager ---------- */
  let attente = null;
  const qr = () =>
    window.QR ||
    ((attente =
      attente ||
      new Promise((ok, non) => {
        const s = document.createElement('script');
        s.src = '/js/qr.js';
        s.onload = ok;
        s.onerror = () => {
          attente = null;
          non(new Error('Le code ne s’affiche pas sans réseau.'));
        };
        document.head.append(s);
      }).then(() => DJ.redessiner())),
    attente.catch(() => {}),
    null);
  const ligneA = (a, picto, titre, detail) =>
    `<button class="ligne" type="button" data-a="${a}"${a === 'choisirAffichage' ? ' data-page="profil" data-v="a"' : ''}>${B.vignette(picto)}<span class="ligne__textes"><span class="ligne__titre">${titre}</span><span class="ligne__detail">${detail}</span></span>${P('droite', 'ligne__chevron')}</button>`;
  const carte = v => {
    const Q = qr(),
      u = DJ.adresseResa(),
      ouverte = DJ.pageOuverte() || D.mode === 'demo';
    return `${affiche(v)}${
      ouverte
        ? `<div class="carte dj-code"><div class="dj-code__cadre">${Q ? Q.svg(u, { label: 'Code à scanner vers ma page de réservation' }) : window.Socle.roue('Le code arrive')}</div><h2>Scanne et réserve</h2><p>${esc(u.replace(/^https?:\/\//, ''))}</p></div><div class="liste rangs">${ligneA('imprimerCarte', 'document', 'Affiche à imprimer', 'Une page pour le club-house')}${ligneA('imageCarte', 'photo', 'Image pour les réseaux', 'Format story')}${ligneA('choisirAffichage', 'crayon', 'Modifier ma fiche', 'Photo, tarifs, présentation')}</div><div class="dj-carte-gestes"><button class="bouton bouton--principal" type="button" data-a="partagerCarte">${P('partager')}<span class="bouton__nom">Partager</span></button><button class="bouton bouton--surface" type="button" data-a="copierResa">${P('lien')}<span class="bouton__nom">Copier le lien</span></button></div>`
        : `${DJ.etat('agenda', 'Ta page de réservation est fermée', 'Ouvre-la : le code à scanner s’affichera ici.', `<a class="bouton bouton--principal" href="#/reglage/reservation"><span class="bouton__nom">Ouvrir ma page</span></a>`)}<div class="liste rangs">${ligneA('choisirAffichage', 'crayon', 'Modifier ma fiche', 'Photo, tarifs, présentation')}</div>`
    }`;
  };
  DJ.A.partagerCarte = async () => {
    const url = DJ.adresseResa();
    if (!navigator.share) return DJ.A.copierResa();
    try {
      await navigator.share({ title: M.nom(D.moi), text: 'Réserve ton cours', url });
    } catch (e) {
      if (e.name !== 'AbortError') DJ.A.copierResa();
    }
  };
  const charger = src =>
    new Promise((ok, non) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => non(new Error('Image illisible.'));
      i.src = src;
    });
  /* l'affiche dessinée : ma photo ou mes initiales, mon nom, le code, l'adresse */
  const dessiner = async (l, h) => {
    await (qr() || attente);
    await document.fonts.ready;
    const v = depart(),
      css = getComputedStyle(document.documentElement),
      jeton = (n, d) => css.getPropertyValue(n).trim() || d,
      fond = jeton('--c-structure', '#251d3a'),
      accent = jeton('--c-structure-accent', '#c6ff33'),
      c = document.createElement('canvas'),
      x = c.getContext('2d'),
      cote = Math.round(l * 0.52);
    c.width = l;
    c.height = h;
    x.fillStyle = fond;
    x.fillRect(0, 0, l, h);
    x.textAlign = 'center';
    let y = h * 0.09;
    const rond = l * 0.15,
      photo = DJ.maPhoto() && (await charger(DJ.maPhoto()).catch(() => null));
    x.save();
    x.beginPath();
    x.arc(l / 2, y + rond, rond, 0, 7);
    x.fillStyle = jeton('--c-structure-raised', '#3d3260');
    x.fill();
    x.clip();
    if (photo) x.drawImage(photo, l / 2 - rond, y, 2 * rond, 2 * rond);
    x.restore();
    x.fillStyle = '#fff';
    if (!photo) {
      x.font = `${l * 0.12}px Anton, sans-serif`;
      x.fillText(DJ.initiales(v.nom), l / 2, y + rond * 1.38);
    }
    y += rond * 2 + l * 0.15;
    // le nom rétrécit jusqu'à tenir sur la largeur
    let t = l * 0.13;
    do x.font = `${(t -= 2)}px Anton, sans-serif`;
    while (x.measureText(v.nom.toUpperCase()).width > l * 0.86 && t > 20);
    x.fillText(v.nom.toUpperCase(), l / 2, y);
    x.font = `${l * 0.032}px "Work Sans", sans-serif`;
    if (F.phrase(v)) x.fillText(F.phrase(v), l / 2, (y += l * 0.07), l * 0.86);
    y += l * 0.07;
    x.fillStyle = '#fff';
    x.fillRect((l - cote) / 2, y, cote, cote);
    const svg = window.QR.svg(DJ.adresseResa(), { label: 'Code' })
      .replace(/currentColor/g, '#14101f')
      .replace(
        '<svg',
        `<svg width="${cote}" height="${cote}"${/xmlns=/.test(window.QR.svg('a')) ? '' : ' xmlns="http://www.w3.org/2000/svg"'}`
      );
    x.drawImage(
      await charger('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)),
      (l - cote * 0.92) / 2,
      y + cote * 0.04,
      cote * 0.92,
      cote * 0.92
    );
    y += cote + l * 0.13;
    x.fillStyle = accent;
    x.font = `${l * 0.09}px Anton, sans-serif`;
    x.fillText('SCANNE ET RÉSERVE', l / 2, y);
    x.fillStyle = '#fff';
    x.font = `${l * 0.03}px "Work Sans", sans-serif`;
    x.fillText(DJ.adresseResa().replace(/^https?:\/\//, ''), l / 2, y + l * 0.07, l * 0.9);
    return c;
  };
  const rate = e => window.Socle.message({ etat: 'erreur', titre: 'Carte non créée', detail: e.message });
  DJ.A.imageCarte = () =>
    dessiner(1080, 1920)
      .then(c => new Promise(ok => c.toBlob(ok, 'image/png')))
      .then(b => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'ma-carte.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        window.Socle.message({ etat: 'reussi', titre: 'Image enregistrée' });
      })
      .catch(rate);
  DJ.A.imprimerCarte = () =>
    dessiner(1240, 1754)
      .then(async c => {
        const i = await charger(c.toDataURL('image/png'));
        i.className = 'dj-affiche-imprimee';
        i.alt = 'Affiche de réservation';
        document.body.append(i);
        document.body.classList.add('imprime-carte');
        window.addEventListener(
          'afterprint',
          () => {
            i.remove();
            document.body.classList.remove('imprime-carte');
          },
          { once: true }
        );
        window.print();
      })
      .catch(rate);

  DJ.pageProfil = () => {
    const v = R.valeurs('fichePro', depart()),
      a = DJ.affichage('profil');
    if (a === 'c') return `<div class="dj-profil">${carte(depart())}</div>`;
    return `<form class="dj-profil" data-garde="fichePro" data-form="fichePro">${a === 'b' ? aRemplir(v) : enDirect(v)}${R.barre('fichePro')}</form>`;
  };
  document.addEventListener(
    'toggle',
    ev => {
      const id = ev.target.dataset && ev.target.dataset.blocProf;
      if (id) ouverts[ev.target.open ? 'add' : 'delete'](id);
    },
    true
  );
  /* pendant la saisie, la fiche au-dessus suit */
  document.addEventListener('saisie', ev => {
    if (ev.detail.nom !== 'fichePro') return;
    const v = ev.detail.v;
    ev.target.querySelectorAll('[data-direct]').forEach(z => {
      if (z.dataset.direct !== 'affiche') return (z.innerHTML = vueDe(BLOCS[z.dataset.direct], v));
      z.querySelector('h2').textContent = v.nom || 'Ton nom';
      const a = z.querySelector('article'),
        p = a.querySelector('p') || a.appendChild(document.createElement('p'));
      p.textContent = F.phrase(v);
    });
  });

  R.garder('fichePro', async v => {
    const nom = v.nom.trim().slice(0, 60);
    if (!nom) throw new Error('Écris ton nom.');
    const o = { on: !!v.on, age: !!v.age };
    CHAMPS.forEach(k => (o[k] = v[k].trim()));
    o.since = o.since.replace(/\D/g, '').slice(0, 4);
    ouverts.clear();
    // on complète la fiche : un champ inconnu d'ici reste en place
    D.modifier('member', D.moi, m => {
      m.n = nom;
      m.pro = Object.assign({}, m.pro, o);
    });
    return {
      titre: 'Profil enregistré',
      detail: o.on ? 'Tes élèves le voient dans /Buvette.' : 'Ta fiche n’est pas publiée.'
    };
  });
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-photo-moi]');
    if (!i || !i.files[0]) return;
    try {
      const u = await window.Appareil.image(i.files[0], { carre: 480, type: 'image/jpeg' });
      D.modifier('member', D.moi, m => (m.photo = u));
      window.Socle.message({ etat: 'reussi', titre: 'Photo enregistrée' });
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Photo non enregistrée', detail: e.message });
    }
  });
  DJ.A.retirerPhoto = () => D.modifier('member', D.moi, m => delete m.photo);
})();
