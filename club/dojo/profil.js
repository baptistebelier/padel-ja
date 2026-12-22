/* Nouvelle /Dojo — dojo/profil.js : ma photo et ma fiche d'enseignant, montrées aux adhérents dans /Buvette.
   Rangées dans ma fiche de membre du club : member.photo et member.pro (diplôme, coordonnées, tarifs, présentation). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const moi = () => D.get('member', D.moi) || {};
  // seulement une image rangée sur le serveur ou incluse, jamais une adresse arbitraire
  const sure = u => (/^(\/medias\/[\w./-]+|data:image\/(png|jpeg|webp);base64,[\w+/=]+)$/.test(u || '') ? u : '');

  DJ.sectionFiche = () => {
    const m = moi(),
      p = m.pro || {},
      photo = sure(m.photo);
    return `<h2 class="dj-section dj-section--suite">Ma photo</h2>
      <div class="carte dj-photo">${
        photo ? `<img class="dj-photo__image" src="${esc(photo)}" alt="Ma photo">` : DJ.avatar(M.nom(D.moi), '72')
      }<label class="bouton bouton--surface bouton-fichier">${P('photo')}<span class="bouton__nom">${photo ? 'Changer' : 'Choisir une photo'}</span><input type="file" accept="image/*" data-photo-moi></label>${
        photo ? '<button class="bouton bouton--discret" type="button" data-a="retirerPhoto">Retirer</button>' : ''
      }</div>
      <h2 class="dj-section dj-section--suite">Ma fiche d’enseignant</h2>
      <form class="dj-feuille carte" data-form="fichePro">
        ${DJ.inter('on', 'Publier ma fiche dans /Buvette', p.on !== undefined && p.on !== false, 'oeil')}
        ${DJ.champ('dip', 'Diplôme', p.dip, { max: 120 })}
        ${DJ.champ('since', 'Enseignant depuis (année)', p.since, { mode: 'numeric', max: 4 })}
        ${DJ.champ('sports', 'Sports enseignés', p.sports, { max: 80 })}
        ${DJ.champ('tel', 'Téléphone', p.tel, { type: 'tel', max: 30 })}
        ${DJ.champ('mail', 'E-mail', p.mail, { type: 'email', max: 120 })}
        ${DJ.champ('web', 'Site internet', p.web, { max: 200 })}
        ${DJ.champ('book', 'Lien de réservation', p.book, { max: 200 })}
        ${DJ.champ('tarifs', 'Tarifs, un par ligne', p.tarifs, { long: true })}
        ${DJ.champ('bio', 'Présentation', p.bio, { long: true, lignes: 4 })}
        ${DJ.inter('age', 'Montrer mon âge', !!p.age, 'joueur')}
        <button class="bouton bouton--principal" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer ma fiche</span></button>
      </form>`;
  };

  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="fichePro"]');
    if (!f) return;
    ev.preventDefault();
    const o = DJ.lire(f);
    o.since = String(o.since || '')
      .replace(/\D/g, '')
      .slice(0, 4);
    // on complète la fiche : un champ inconnu d'ici reste en place
    D.modifier('member', D.moi, m => (m.pro = Object.assign({}, m.pro, o)));
    window.Socle.message({
      etat: 'reussi',
      titre: 'Fiche enregistrée',
      detail: o.on ? 'Visible dans /Buvette, École, Enseignants.' : 'Elle n’est pas publiée.'
    });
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
