/* =========================================================================
   /RAM — comptes /RAM proposés à un enseignant de /Dojo pour relier une fiche élève (décision de Baptiste, 08/12/2026)
   Jamais tous les comptes de la plateforme : seulement ceux qui ont un lien avec l'enseignant, dans ses clubs
   (enseignant ou bureau) :
   - les comptes dont l'adresse est celle d'une fiche élève du club (élève qui a réservé, fiche avec e-mail) ;
   - les joueurs /Pista du club qui ont un compte (inscrits aux tournois et animations du club).
   Les adhérents /Buvette n'y sont pas : /Dojo les connaît déjà.
   Tout autre compte : l'enseignant tape son adresse exacte (parMail), avec une limite de recherches par heure.
   ========================================================================= */
'use strict';

const MAX = 80, PAR_HEURE = 30;
const mailOk = m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);

function createComptesProches({ store, ram }) {
  const recherches = new Map();   // uid de l'enseignant → instants de ses recherches par adresse (dernière heure)

  async function clubsEnseignant(uid) {
    return ((await ram.myClubs(uid)) || []).filter(c => c.role === 'coach' || c.role === 'bureau');
  }
  /* ce que /Dojo montre d'un compte : nom, adresse, photo ; rien d'autre */
  const vue = (u, src) => ({ u: u.id, n: String(u.name || u.email || '').slice(0, 80), mail: String(u.email || '').toLowerCase(), photo: /^data:image\/(png|jpeg|webp);base64,/.test(u.avatar || '') || /^https:\/\//.test(u.avatar || '') ? u.avatar : '', src });

  async function proches(uid) {
    const clubs = await clubsEnseignant(uid);
    if (!clubs.length) return { comptes: [] };
    const spaces = await ram.spaces(), out = new Map(), adherents = new Set();
    const ajoute = (u, src) => { if (u && !u.guest && u.email && u.id !== uid && !adherents.has(u.id) && !out.has(u.id) && out.size < MAX) out.set(u.id, vue(u, src)); };
    for (const c of clubs) {
      const au = await ram.audience(c.id).catch(() => null);
      Object.values((au && au.user) || {}).forEach(x => adherents.add(x));
    }
    for (const c of clubs) {
      if (out.size >= MAX) break;
      // fiches élèves avec une adresse : le compte qui porte cette adresse
      const mails = [...new Set(((await ram.itemsOf(c.id, 'eleve')) || []).map(x => String((x.data && x.data.mail) || '').trim().toLowerCase()).filter(mailOk))];
      for (const m of mails) { if (out.size >= MAX) break; ajoute(await store.getUserByEmail(m).catch(() => null), 'resa'); }
      // joueurs /Pista du club qui ont un compte
      const sp = spaces.find(s => s.id === c.id);
      if (sp && sp.club_id && store.playersWithAccountOfClub) {
        const pl = await store.playersWithAccountOfClub(sp.club_id).catch(() => []);
        for (const p of pl) { if (out.size >= MAX) break; if (!out.has(p.user_id)) ajoute(await store.getUser(p.user_id).catch(() => null), 'pista'); }
      }
    }
    return { comptes: [...out.values()].sort((a, b) => a.n.localeCompare(b.n, 'fr')) };
  }

  /* un compte par son adresse exacte ; null s'il n'existe pas */
  async function parMail(uid, mail) {
    if (!(await clubsEnseignant(uid)).length) return { compte: null, refus: 'Réservé aux enseignants d’un club' };
    const m = String(mail || '').trim().toLowerCase();
    if (!mailOk(m)) return { compte: null, refus: 'Adresse e-mail incomplète' };
    const now = Date.now(), l = (recherches.get(uid) || []).filter(t => now - t < 3600e3);
    if (l.length >= PAR_HEURE) return { compte: null, refus: 'Trop de recherches : réessaie dans une heure' };
    l.push(now); recherches.set(uid, l);
    const u = await store.getUserByEmail(m).catch(() => null);
    return { compte: u && !u.guest ? vue(u, 'mail') : null };
  }
  return { proches, parMail };
}

module.exports = { createComptesProches };
