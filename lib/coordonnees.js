/* =========================================================================
   « Est-ce toi ? » : de quoi reconnaître une fiche joueur sans compte.
   Le téléphone et l'e-mail ne sont pas sur la fiche partagée : ils sont là où quelqu'un les a notés, le profil
   d'adhérent ou la fiche élève du club, ou le tournoi du juge-arbitre qui a créé la fiche.
   La fiche est peut-être celle d'un homonyme : ses coordonnées sortent toujours masquées, assez pour reconnaître
   les siennes, pas assez pour joindre quelqu'un d'autre. L'e-mail n'est entier que si c'est celui de mon compte.
   Rien pour un enfant rattaché à un parent.
   ========================================================================= */
'use strict';
const net = s => String(s || '').trim().toLowerCase();
const chiffres = s => String(s || '').replace(/\D/g, '');

/* « 06 12 34 56 78 » → « •• •• •• 56 78 » */
function masquerTel(t) {
  const c = chiffres(t);
  return c.length < 8 ? '' : '•• •• •• ' + c.slice(-4, -2) + ' ' + c.slice(-2);
}
/* « camille.roux@exemple.fr » → « ca•••@exemple.fr » ; un nom trop court ne montre que sa première lettre */
function masquerMail(m) {
  const x = /^([^@\s]+)@([^@\s]+\.[^@\s]+)$/.exec(net(m));
  return x ? x[1].slice(0, x[1].length > 4 ? 2 : 1) + '•••@' + x[2] : '';
}

/* pl : la fiche ; compte : le mien. Rend { tel, mail, aMoi, ou } ; ou : là où la fiche a été notée */
function createCoordonnees({ store, ram, joueurs }) {
  async function duClub(pl) {
    if (!pl.club_id) return null;
    for (const sp of (await ram.spaces()).filter(s => s.club_id === pl.club_id)) {
      const m = (await ram.memberItems(sp.id) || []).find(x => x.data && x.data._ja === pl.id && !x.user_id);
      if (m) return m.data.parent ? { ou: 'Adhérent de ' + sp.name } : { tel: (m.data.ct || {}).tel, mail: (m.data.ct || {}).mail, ou: 'Adhérent de ' + sp.name };
      const e = (await ram.itemsOf(sp.id, 'eleve')).find(x => x.data._ja === pl.id);
      if (e) return (e.data.parents || []).length ? { ou: 'Élève à ' + sp.name } : { tel: e.data.tel, mail: e.data.mail, ou: 'Élève à ' + sp.name };
    }
    return null;
  }
  async function duTournoi(pl) {
    if (!pl.created_by || pl.created_by === 'ramclub' || pl.created_by === 'compte') return null;
    return joueurs.contact(pl.created_by, pl);
  }
  return async function coordonnees(pl, compte) {
    const l = (await Promise.all([duClub(pl), duTournoi(pl)].map(p => p.catch(() => null)))).filter(Boolean),
      tel = l.map(x => x.tel).find(Boolean) || '', mail = l.map(x => x.mail).find(Boolean) || '',
      aMoi = !!mail && net(mail) === net(compte && compte.email);
    return { tel: masquerTel(tel), mail: aMoi ? net(mail) : masquerMail(mail), aMoi, ou: l.map(x => x.ou).filter(Boolean).join(', ') };
  };
}
module.exports = { createCoordonnees, masquerTel, masquerMail };
