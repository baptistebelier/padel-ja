/* Deux fiches pour le même élève : les trouver et les réunir (écran /Dojo et serveur, même calcul).
   La fiche gardée reçoit tout ce que porte l'autre : coordonnées, achats, groupes, séances, bilans, messages.
   Rien n'est perdu : une coordonnée différente de celle qu'on garde est recopiée dans la note de la fiche. */
(function (racine, faire) {
  if (typeof module === 'object' && module.exports) module.exports = faire();
  else racine.FUSION = faire();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const copie = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  const objet = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const vide = v =>
    v === undefined ||
    v === null ||
    v === '' ||
    (Array.isArray(v) && !v.length) ||
    (objet(v) && !Object.keys(v).length);

  /* ---------- date de création ----------
     « cree » est posé par le serveur ; les fiches d'avant portent leur date dans leur identifiant (une lettre, puis l'heure) */
  function creation(id, fiche) {
    if (fiche && +fiche.cree) return +fiche.cree;
    const m = /^[a-z]([a-z0-9]{8})[a-z0-9]{0,8}$/.exec(String(id || '')),
      t = m ? parseInt(m[1], 36) : 0;
    return t > Date.UTC(2025, 0, 1) && t <= Date.now() + 864e5 ? t : 0;
  }
  const jour = t => {
    const d = new Date(t);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  /* ---------- chercher ----------
     fiches : [{ k, n, fiche, compte }] d'un même club. Même nom (dans n'importe quel ordre), même e-mail ou même téléphone. */
  const mots = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .sort()
      .join(' ');
  const chiffres = s => {
    const c = String(s || '').replace(/\D/g, '');
    return c.length >= 9 ? c.slice(-9) : '';
  };
  function chercher(fiches) {
    const out = [];
    for (let i = 0; i < fiches.length; i++)
      for (let j = i + 1; j < fiches.length; j++) {
        const a = fiches[i],
          b = fiches[j],
          fa = a.fiche || {},
          fb = b.fiche || {};
        if (a.compte && b.compte) continue; // deux comptes : deux personnes, ou à voir avec l'élève
        if ((fa.distinct || []).includes(b.k) || (fb.distinct || []).includes(a.k)) continue;
        const memeNom = mots(a.n) && mots(a.n) === mots(b.n),
          mail = String(fa.mail || '')
            .trim()
            .toLowerCase(),
          memeMail =
            !!mail &&
            mail ===
              String(fb.mail || '')
                .trim()
                .toLowerCase(),
          tel = chiffres(fa.tel),
          memeTel = !!tel && tel === chiffres(fb.tel);
        // un e-mail ou un téléphone seul peut être celui d'un parent : il faut aussi un mot du nom en commun
        const commun = mots(a.n)
          .split(' ')
          .some(m => m.length > 1 && mots(b.n).split(' ').includes(m));
        if (!memeNom && !((memeMail || memeTel) && commun)) continue;
        const [garder, doublon] = conseiller(a, b);
        out.push({ garder, doublon, raison: memeNom ? 'Même nom' : memeMail ? 'Même e-mail' : 'Même téléphone' });
      }
    return out;
  }
  /* la fiche conseillée : celle qui a un compte, sinon la plus ancienne ; sans date connue, la plus remplie */
  function conseiller(a, b) {
    if (!!a.compte !== !!b.compte) return a.compte ? [a, b] : [b, a];
    const ca = creation(a.k, a.fiche),
      cb = creation(b.k, b.fiche);
    if (ca && cb && ca !== cb) return ca < cb ? [a, b] : [b, a];
    const poids = x => JSON.stringify(x.fiche || {}).length;
    return poids(b) > poids(a) ? [b, a] : [a, b];
  }

  /* ---------- réunir deux fiches ---------- */
  const NOMS = { mail: 'E-mail', tel: 'Téléphone', lic: 'Licence', hand: 'Main', sport: 'Sport', goals: 'Objectifs' };
  function fiches(garde, autre, ids, nom) {
    const out = Object.assign({}, garde),
      notes = [garde.note, autre.note].filter((x, i, l) => x && l.indexOf(x) === i);
    Object.keys(autre).forEach(c => {
      if (['id', 'n', 'note', 'cree', 'achats', 'tech', 'lvlH', 'parents', 'distinct', '_ja'].includes(c)) return;
      if (vide(out[c])) out[c] = copie(autre[c]);
      else if (NOMS[c] && !vide(autre[c]) && String(out[c]) !== String(autre[c]))
        notes.push(`${NOMS[c]} de l’autre fiche : ${autre[c]}`);
    });
    out.n = nom || garde.n || autre.n;
    const deja = new Set((garde.achats || []).map(h => h.id).filter(Boolean)),
      achats = (garde.achats || []).concat((autre.achats || []).filter(h => !h.id || !deja.has(h.id)));
    if (achats.length) out.achats = copie(achats);
    const cleParent = p => JSON.stringify([mots(p.n), chiffres(p.tel), p.mail || '']),
      parents = (garde.parents || []).slice();
    (autre.parents || []).forEach(p => {
      if (!parents.some(x => cleParent(x) === cleParent(p))) parents.push(p);
    });
    if (parents.length || garde.parents) out.parents = copie(parents);
    if (garde.tech || autre.tech) out.tech = Object.assign({}, autre.tech, garde.tech);
    if (garde.lvlH || autre.lvlH)
      out.lvlH = [...(autre.lvlH || []), ...(garde.lvlH || [])].sort((a, b) => String(a.d).localeCompare(String(b.d)));
    const cg = creation(ids.garder, garde),
      ca = creation(ids.doublon, autre);
    if (cg || ca) out.cree = Math.min(cg || Infinity, ca || Infinity);
    notes.push(
      `Fiche réunie le ${jour(Date.now())} avec une autre fiche${autre.n && autre.n !== out.n ? ` (${autre.n})` : ''}${ca ? `, créée le ${jour(ca)}` : ''}.`
    );
    out.note = notes.join('\n');
    return out;
  }

  /* partout où l'ancienne clé est écrite (valeur ou nom de case), la nouvelle la remplace */
  function remplacer(v, de, vers) {
    if (v === de) return vers;
    if (Array.isArray(v)) {
      if (!JSON.stringify(v).includes(de)) return v;
      const l = v.map(x => remplacer(x, de, vers));
      return l.filter((x, i) => x !== vers || l.indexOf(x) === i);
    }
    if (!objet(v)) return v;
    const out = {};
    Object.keys(v).forEach(c => {
      if (c !== de) out[c] = remplacer(v[c], de, vers);
    });
    if (de in v) {
      const venu = remplacer(v[de], de, vers),
        la = out[vers];
      // la case existe des deux côtés : la fiche gardée l'emporte ; deux textes différents se suivent
      if (vide(la)) out[vers] = venu;
      else if (objet(la) && objet(venu)) out[vers] = Object.assign({}, venu, la);
      else if (typeof la === 'string' && typeof venu === 'string' && la.length > 2 && venu.length > 2 && la !== venu)
        out[vers] = la + '\n' + venu;
    }
    return out;
  }

  /* items : [{ coll, id, data }] du club → { ops: [{ coll, id, data | null }], bilan } */
  function preparer(items, garder, doublon) {
    const par = (coll, id) => (items.find(x => x.coll === coll && x.id === id) || {}).data;
    const fg = par('eleve', garder),
      fd = par('eleve', doublon),
      membre = par('member', garder);
    if (!garder || !doublon || garder === doublon) throw new Error('Choisis deux fiches différentes.');
    if (!fd || (!fg && !membre)) throw new Error('Une des deux fiches n’existe plus.');
    if (par('member', doublon)) throw new Error('Cette fiche a un compte /Buvette : c’est elle qu’il faut garder.');
    const bilan = { achats: (fd.achats || []).length, groupes: 0, seances: 0, messages: 0 },
      ops = [
        {
          coll: 'eleve',
          id: garder,
          data: fiches(fg || {}, fd, { garder, doublon }, (membre && membre.n) || '')
        }
      ];
    // les autres élèves d'un pack à plusieurs (achat.avec) suivent la fiche gardée
    const reliee = ops[0].data;
    (reliee.achats || []).forEach(a => {
      if (a.avec) a.avec = a.avec.filter(k => k !== garder && k !== doublon);
    });
    items.forEach(x => {
      if (x.coll !== 'eleve' || x.id === garder || x.id === doublon || !x.data) return;
      if (!(x.data.achats || []).some(a => (a.avec || []).includes(doublon))) return;
      const data = copie(x.data);
      data.achats.forEach(a => {
        if (a.avec) a.avec = remplacer(a.avec, doublon, garder);
      });
      ops.push({ coll: 'eleve', id: x.id, data });
    });
    items.forEach(x => {
      if (['eleve', 'journal', 'member'].includes(x.coll) || !x.data || !JSON.stringify(x.data).includes(doublon))
        return;
      const data = remplacer(copie(x.data), doublon, garder);
      if (x.coll === 'group' || x.coll === 'cours') {
        // un adhérent est parmi les membres, une fiche sans compte parmi les extérieurs ; jamais dans les deux
        if ((data.mem || []).includes(garder) || (data.ext || []).includes(garder)) {
          const ici = membre ? 'mem' : 'ext',
            autre = membre ? 'ext' : 'mem';
          data[autre] = (data[autre] || []).filter(k => k !== garder);
          data[ici] = (data[ici] || []).filter(k => k !== garder).concat(garder);
        }
      }
      if (JSON.stringify(data) === JSON.stringify(x.data)) return;
      if (x.coll === 'group' || x.coll === 'cours') bilan.groupes++;
      else if (x.coll === 'seance') bilan.seances++;
      else if (x.coll === 'suivi') bilan.messages++;
      ops.push({ coll: x.coll, id: x.id, data });
    });
    ops.push({ coll: 'eleve', id: doublon, data: null });
    return { ops, bilan };
  }

  return { creation, chercher, conseiller, preparer, mots };
});
