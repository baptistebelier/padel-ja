/* Nouvelle /Dojo — dojo/profil.js : mon nom, ma photo et ma fiche d'enseignant (Figma 72:225 et 72:1119).
   Rangés dans ma fiche de membre du club : member.n, member.photo et member.pro (diplôme, coordonnées, tarifs,
   présentation). La fiche publiée se lit dans /Buvette, École, Enseignants. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages;
  const moi = () => D.get('member', D.moi) || {};
  // seulement une image rangée sur le serveur ou incluse, jamais une adresse arbitraire
  const sure = u => (/^(\/medias\/[\w./-]+|data:image\/(png|jpeg|webp);base64,[\w+/=]+)$/.test(u || '') ? u : '');
  DJ.maPhoto = () => sure(moi().photo);
  const publiee = p => p.on !== undefined && p.on !== false;
  DJ.fichePubliee = () => publiee(moi().pro || {});

  const CHAMPS = ['dip', 'since', 'sports', 'tel', 'mail', 'web', 'book', 'tarifs', 'bio'];
  const depart = () => {
    const p = moi().pro || {},
      o = { nom: M.nom(D.moi), on: publiee(p), age: !!p.age };
    CHAMPS.forEach(k => (o[k] = p[k] == null ? '' : String(p[k])));
    return o;
  };
  DJ.pageProfil = () => {
    const v = R.valeurs('fichePro', depart()),
      su = depart(),
      photo = DJ.maPhoto();
    return `<form data-garde="fichePro" data-form="fichePro">
      <div class="carte pile"><p class="reglages__nom">Ce que voient tes élèves</p>
        <div class="reglages__fiche">${R.visage(su.nom, photo, '72')}<span class="ligne__textes"><span class="ligne__titre">${esc(su.nom)}</span>${[
          [su.dip, su.since ? 'enseigne depuis ' + su.since : ''].filter(Boolean).join(' · '),
          su.sports
        ]
          .filter(Boolean)
          .map(t => `<span class="ligne__detail">${esc(t)}</span>`)
          .join(
            ''
          )}</span><label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${photo ? 'Changer la photo' : 'Choisir une photo'}</span><input type="file" accept="image/*" data-photo-moi></label>${
          photo ? '<button class="bouton bouton--discret" type="button" data-a="retirerPhoto">Retirer</button>' : ''
        }</div>
        <div class="reglages__separe">${DJ.inter('on', 'Publier dans /Buvette', v.on)}</div></div>
      ${R.bloc(
        'Enseignement',
        `<div class="carte reglages__champs"><div class="reglages__large">${DJ.champ('nom', 'Nom affiché', v.nom, { requis: true, max: 60 })}</div>${DJ.champ('dip', 'Diplôme', v.dip, { max: 120 })}${DJ.champ('since', 'Enseigne depuis (année)', v.since, { mode: 'numeric', max: 4 })}<div class="reglages__large">${DJ.champ('sports', 'Sports enseignés', v.sports, { max: 80 })}</div></div>`
      )}
      ${R.bloc(
        'Contact',
        `<div class="carte reglages__champs">${DJ.champ('tel', 'Téléphone', v.tel, { type: 'tel', max: 30 })}${DJ.champ('mail', 'E-mail', v.mail, { type: 'email', max: 120 })}${DJ.champ('web', 'Site internet', v.web, { max: 200 })}${DJ.champ('book', 'Lien de réservation', v.book, { max: 200 })}</div>`
      )}
      ${R.bloc(
        'Tarifs et présentation',
        `<div class="carte pile"><div class="reglages__champs">${DJ.champ('tarifs', 'Tarifs, un par ligne', v.tarifs, { long: true, lignes: 4 })}${DJ.champ('bio', 'Présentation', v.bio, { long: true, lignes: 4 })}</div>${DJ.inter('age', 'Montrer mon âge', v.age)}</div>`
      )}
      ${R.barre('fichePro')}</form>`;
  };

  R.garder('fichePro', async v => {
    const nom = v.nom.trim().slice(0, 60);
    if (!nom) throw new Error('Écris ton nom.');
    const o = { on: !!v.on, age: !!v.age };
    CHAMPS.forEach(k => (o[k] = v[k].trim()));
    o.since = o.since.replace(/\D/g, '').slice(0, 4);
    // on complète la fiche : un champ inconnu d'ici reste en place
    D.modifier('member', D.moi, m => {
      m.n = nom;
      m.pro = Object.assign({}, m.pro, o);
    });
    return {
      titre: 'Profil enregistré',
      detail: o.on ? 'Visible dans /Buvette, École, Enseignants.' : 'Ta fiche n’est pas publiée.'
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
