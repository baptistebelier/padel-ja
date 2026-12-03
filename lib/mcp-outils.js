/* =========================================================================
   Connecteur MCP /RAM — les outils d'écriture ajoutés à ceux de lib/mcp.js :
   - /Dojo : déplacer ou supprimer une séance, publier un bilan, message à un groupe, collectifs,
     page publique et agendas, vacances d'un club, relier une fiche à un compte, fusionner des doublons ;
   - /Buvette : mur, discussions, adhésions, bar ;
   - /Pista : créer un tournoi, inscrire, lire les matchs, saisir les scores.
   Toutes les écritures du Club passent par ram.ops (mêmes droits que l'appli) ; celles de /Pista ne
   concernent que les tournois du compte et passent par le même moteur que le logiciel.
   ========================================================================= */
'use strict';
const Formules = require('./formules');
const REGLES = require('../club/regles.js');
const { lienIcs } = require('./agenda');

const isoOk = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const needIso = d => { if (!isoOk(d)) throw new Error('Date au format AAAA-MM-JJ : ' + d); };
const copy = o => JSON.parse(JSON.stringify(o));
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fr = d => d.split('-').reverse().join('/');

function createOutils({ S, clubArg, JOURS, rid, hour, dur, today, trainOn, teach, pickClub, clubsOf, content, write, eleveDe, grpOf, store, ram, Engine, Ani, getRoom, newTournament, applyServerAction, accessFor, prodOf, achatDe }) {
  const parLots = async (u, c, ops) => { for (let i = 0; i < ops.length; i += 100) await write(u, c, ops.slice(i, i + 100)); };
  const eleveDuClub = (K, s) => { const k = eleveDe(K, s); if (!k) throw new Error('Élève introuvable : ' + s); return k; };
  const seanceDe = (K, gid, d) => { const g = grpOf(K, gid); needIso(d); if (!trainOn(g, d)) throw new Error('Pas de séance de ce groupe à cette date.'); return g; };
  /* une date du groupe disparaît, une autre apparaît : comme coDateOff et coDateOn de /Dojo */
  const dateOff = (g, d) => {
    (g.cycles || []).forEach(c => (c.dates = (c.dates || []).filter(x => x !== d)));
    if ((g.extra || []).includes(d)) g.extra = g.extra.filter(x => x !== d);
    if (g.hr && g.hr[d]) delete g.hr[d];   // l'heure et la durée réglées pour ce jour-là partent avec lui
    if (g.du && g.du[d]) delete g.du[d];
    if (trainOn(g, d)) g.skip = (g.skip || []).concat(d);
  };
  const dateOn = (g, d) => {
    g.skip = (g.skip || []).filter(x => x !== d);
    if (!trainOn(g, d)) g.extra = (g.extra || []).concat(d).sort();
  };
  const datesPatch = g => ['skip', 'extra', 'cycles', 'from', 'to', 'hr', 'du'].filter(k => g[k] !== undefined).map(k => ({ p: [k], t: 'set', v: g[k] }));

  /* tout ce qui porte la clé d'un élève passe sur une autre : groupes, séances, suivi, publications par niveaux */
  function changeCle(K, de, vers) {
    const ops = [], lui = K.get('member')[vers] ? 'mem' : 'ext';
    Object.entries(K.get('group')).forEach(([id, g]) => {
      if ((g.ext || []).includes(de) || (g.mem || []).includes(de)) ops.push({ coll: 'group', id, op: 'patch', patch: [{ p: ['ext'], t: 'rm', v: de }, { p: ['mem'], t: 'rm', v: de }, { p: [lui], t: 'add', v: vers }] });
    });
    Object.entries(K.get('seance')).forEach(([id, s]) => {
      if (!(s.pres && s.pres[de]) && !(s.plus || []).includes(de)) return;
      const n = copy(s);
      if (n.pres && n.pres[de]) { n.pres[vers] = n.pres[vers] || n.pres[de]; delete n.pres[de]; }
      if (n.plus) n.plus = [...new Set(n.plus.map(x => (x === de ? vers : x)))];
      ops.push({ coll: 'seance', id, op: 'put', data: n });
    });
    Object.entries(K.get('suivi')).forEach(([id, x]) => { if (x.to === de) ops.push({ coll: 'suivi', id, op: 'patch', patch: [{ p: ['to'], t: 'set', v: vers }] }); });
    return ops;
  }
  /* fiche gardée, complétée par l'autre : rien ne se perd (achats, niveaux, notes) */
  function ficheFusionnee(garde, autre, nom) {
    const out = Object.assign({}, autre, garde, { n: nom || garde.n || autre.n });
    const achats = (garde.achats || []).slice();
    (autre.achats || []).forEach(h => { if (!achats.some(x => x.id === h.id || (x.ref === h.ref && x.d === h.d))) achats.push(h); });
    if (achats.length) out.achats = achats;
    if (garde.note && autre.note && garde.note !== autre.note) out.note = (garde.note + '\n' + autre.note).slice(0, 1000);
    if (garde.tech || autre.tech) out.tech = Object.assign({}, autre.tech, garde.tech);
    if (garde.lvlH || autre.lvlH) out.lvlH = [...(autre.lvlH || []), ...(garde.lvlH || [])].sort((a, b) => String(a.d).localeCompare(String(b.d)));
    return out;
  }

  /* un tournoi du compte, ouvert aux modifications */
  async function roomDe(u, id) {
    const room = await getRoom(String(id || ''));
    if (!room || room.row.owner !== u.id) throw new Error('Tournoi introuvable pour ce compte.');
    if ((room.row.state.tournament || {}).closed) throw new Error('Ce tournoi est clôturé : le rouvrir dans /Pista pour le modifier.');
    return room;
  }
  const appliquer = (room, type, payload) => { if (!applyServerAction) throw new Error('Indisponible.'); applyServerAction(room, { type, payload }); };
  const joueur = j => ({ first: String(j.prenom || '').trim().slice(0, 60), last: String(j.nom || '').trim().toUpperCase().slice(0, 60), licence: String(j.licence || '').replace(/\s+/g, '').toUpperCase().slice(0, 20), rank: String(j.classement || '').slice(0, 12), club: String(j.club || '').slice(0, 80) });
  const joueurSchema = { type: 'object', properties: { prenom: { type: 'string' }, nom: { type: 'string' }, licence: { type: 'string' }, classement: { type: 'string' }, club: { type: 'string' }, telephone: { type: 'string' }, email: { type: 'string' } }, required: ['nom'] };

  /* réglages d'un tournoi /Pista donnés par l'assistant (création ou réglage avant le tirage) */
  const REGLAGES_TOURNOI = {
    categorie: { type: 'string', description: 'P25, P50, P100, P250, P500, P1000 ou P2000.' },
    genre: { type: 'string', enum: ['Messieurs', 'Dames', 'Mixte'] },
    date: { type: 'string', description: 'Jour du tournoi, AAAA-MM-JJ (début et fin).' },
    date_fin: { type: 'string', description: 'Dernier jour s’il dure plusieurs jours, AAAA-MM-JJ.' },
    heure: { type: 'string', description: 'Heure de début, HH:MM (aussi celle des terrains).' }, heure_fin: { type: 'string', description: 'Heure de fin prévue, HH:MM (facultatif, vide pour l’effacer).' },
    paires_max: { type: 'integer', minimum: 2, maximum: 128 },
    format_matchs: { type: 'string', description: 'Format FFT de tous les matchs, finale comprise (A1, A2, B1, B2, C1, C2, D1, D2, E, F). D2 : 1 set à 9 jeux, jeu décisif à 8/8, point décisif.' },
    notes: { type: 'string', description: 'Notes du tournoi (numéro d’homologation…).' },
    modele: { type: 'string', description: 'Nom d’un modèle du compte : appliqué s’il existe (avant les autres réglages), sinon enregistré à partir de ce tournoi une fois réglé.' }
  };
  const modeleVu = t => { const f = t.fields || {}; return { id: t.id, nom: t.name, description: t.desc || '', categorie: f.category || '', genre: f.gender || '', paires_max: f.maxPairs || null, format: f.formatMain || '', heure: f.startTime || '', heure_fin: f.endTime || '', terrains: (t.courts || []).length }; };
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  function verifierReglages(a) {
    if (a.categorie != null && !Engine.CATEGORIES[a.categorie]) throw new Error('Catégorie inconnue : ' + a.categorie + '.');
    if (a.date != null && !ISO.test(a.date)) throw new Error('Date au format AAAA-MM-JJ.');
    if (a.date_fin != null && !ISO.test(a.date_fin)) throw new Error('Date de fin au format AAAA-MM-JJ.');
    if (a.heure != null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.heure)) throw new Error('Heure au format HH:MM.');
    if (a.heure_fin != null && a.heure_fin !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.heure_fin)) throw new Error('Heure de fin au format HH:MM.');
    if (a.format_matchs != null && !Engine.FORMATS[a.format_matchs]) throw new Error('Format inconnu : ' + a.format_matchs + '.');
  }
  async function reglerTournoi(u, room, a) {
    const nomModele = a.modele ? String(a.modele).trim().slice(0, 80) : '';
    const modeles = nomModele ? (await store.getTemplates(u.id).catch(() => [])) || [] : [];
    const tpl = nomModele && modeles.find(t => String(t.name || '').trim().toLowerCase() === nomModele.toLowerCase());
    if (tpl) appliquer(room, 'template/apply', { template: tpl });
    const t = room.row.state.tournament, cat = a.categorie || t.category;
    if (a.format_matchs && Engine.CATEGORIES[cat] && !Engine.CATEGORIES[cat].formats.includes(a.format_matchs)) throw new Error(`Le format ${a.format_matchs} n’est pas autorisé en ${cat}.`);
    const f = {};
    if (a.categorie) f.category = a.categorie;
    if (a.genre) f.gender = a.genre;
    if (a.date) { f.dateStart = a.date; f.dateEnd = a.date_fin || a.date; } else if (a.date_fin) f.dateEnd = a.date_fin;
    if (a.heure) f.startTime = a.heure;
    if (a.heure_fin != null) f.endTime = a.heure_fin;
    if (a.paires_max) f.maxPairs = a.paires_max;
    if (a.notes != null) f.notes = String(a.notes).slice(0, 2000);
    // un seul format pour tous les matchs, finale comprise
    if (a.format_matchs) ['formatMain', 'formatClass', 'formatQuarter', 'formatSemi', 'formatFinal', 'formatPoule', 'formatQualif'].forEach(k => (f[k] = a.format_matchs));
    if (Object.keys(f).length) appliquer(room, 'tournament/update', f);
    if (a.heure) room.row.state.courts.forEach(c => appliquer(room, 'court/update', { id: c.id, fields: { start: a.heure } }));
    let modele = tpl ? { nom: tpl.name, applique: true } : null;
    if (nomModele && !tpl) {
      const neuf = Engine.templateFromState(room.row.state, nomModele, 'Enregistré par l’assistant');
      await store.saveTemplates(u.id, modeles.concat(neuf));
      modele = { nom: nomModele, enregistre: true };
    }
    const T = room.row.state.tournament;
    return { categorie: T.category, genre: T.gender, date: T.dateStart, heure: T.startTime, heure_fin: T.endTime || '', paires_max: T.maxPairs, format: T.formatMain, terrains: room.row.state.courts.length, modele };
  }

  const ECRITURE = [
    { name: 'coach_deplacer_seance', title: 'Déplacer une séance', description: "/Dojo : change la date et/ou l'heure d'une seule séance, avec son thème, son appel et sa place dans le cycle. Les autres séances du groupe ne bougent pas (elles gardent l'heure habituelle du groupe).",
      inputSchema: S(Object.assign({ groupe_id: { type: 'string' }, date: { type: 'string', description: 'AAAA-MM-JJ : la séance à déplacer.' }, nouvelle_date: { type: 'string', description: 'AAAA-MM-JJ (la même date pour ne changer que l’heure)' }, heure: { type: 'string', description: 'Nouvelle heure de cette séance, par exemple 18 h 30 (facultatif : sinon elle garde la sienne).' }, duree: { type: 'string', description: 'Nouvelle durée de cette séance seulement, par exemple 1 h 30 ou 45 min (facultatif).' } }, clubArg), ['groupe_id', 'date', 'nouvelle_date']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), g = copy(seanceDe(K, a.groupe_id, a.date)), de = a.date, vers = a.nouvelle_date;
        needIso(vers);
        const h0 = REGLES.hAt(g, de), h = a.heure ? hour(a.heure) : h0;
        if (!h) throw new Error('Heure illisible : écrire par exemple 18 h 30.');
        const du0 = REGLES.durAt(g, de), du = a.duree ? dur(a.duree) : du0;
        if (vers === de && h === h0 && du === du0) throw new Error('Même date, même heure et même durée : rien à changer.');
        if (vers !== de && !g.once && trainOn(g, vers)) throw new Error('Le groupe a déjà une séance ce jour-là.');
        const ops = [], ancienne = K.get('seance')[a.groupe_id + '.' + de];
        if (ancienne && vers !== de) ops.push({ coll: 'seance', id: a.groupe_id + '.' + vers, op: 'put', data: Object.assign({}, ancienne, { g: a.groupe_id, d: vers }) }, { coll: 'seance', id: a.groupe_id + '.' + de, op: 'del' });
        let patch;
        if (g.once) {
          const jour = new Date(vers + 'T12:00:00Z').getUTCDay();
          patch = [{ p: ['once'], t: 'set', v: vers }, { p: ['day'], t: 'set', v: jour }, { p: ['h'], t: 'set', v: h }, { p: ['dur'], t: 'set', v: du }, { p: ['sub'], t: 'set', v: `${fr(vers)} ${h} · ${du}` }];
        } else {
          (g.cycles || []).forEach(x => (x.dates = [...new Set((x.dates || []).map(d => (d === de ? vers : d)))].sort()));
          const cycles = g.cycles;
          g.cycles = undefined;
          g.hr = Object.assign({}, g.hr);
          g.du = Object.assign({}, g.du);
          if (vers !== de && g.du[de]) { g.du[vers] = g.du[de]; delete g.du[de]; }
          if (vers !== de) {
            dateOff(g, de);
            dateOn(g, vers);
          }
          if (g.to && vers > g.to) g.to = vers;
          if (g.from && vers < g.from) g.from = vers;
          // l'heure de ce jour-là seulement (comme /Dojo) : rien à garder si c'est l'heure habituelle du groupe
          if (h === g.h) delete g.hr[vers];
          else g.hr[vers] = h;
          const base = (REGLES.cycleDe(g, vers) || {}).dur || g.dur;
          if (du === base) delete g.du[vers];
          else g.du[vers] = du;
          g.cycles = cycles;
          patch = datesPatch(g);
        }
        ops.push({ coll: 'group', id: a.groupe_id, op: 'patch', patch });
        await write(u, c, ops);
        return { seance: g.name, de, vers, heure: h, duree: du };
      } },
    { name: 'coach_programmer_seance', title: 'Programmer une séance pour un élève', description: "/Dojo : programme une séance (cours individuel) pour un élève, à une date et une heure, et la rattache à un achat en cours (pack ou abonnement non terminé) qui la décompte : la séance n'est alors plus à payer à l'unité. Sans achat_id : s'il n'y a qu'un achat compatible il est choisi ; achat_id « aucun » : séance à payer à l'unité. Si l'élève n'a aucun achat, produit + attribuer crée l'achat (comme coach_attribuer_formule) puis la séance. Si l'achat est celui d'un cycle de groupe, la date est ajoutée à ce cycle. Renvoie les séances restantes de l'achat avant et après.",
      inputSchema: S(Object.assign({ eleve: { type: 'string', description: 'Identifiant, e-mail ou « Prénom Nom ».' }, date: { type: 'string', description: 'AAAA-MM-JJ' }, heure: { type: 'string', description: 'Par exemple 18 h 30 ou 18:30.' }, duree: { type: 'string' }, sport: { type: 'string', enum: ['Padel', 'Tennis'] }, lieu: { type: 'string', enum: ['Extérieur', 'En salle'] }, theme: { type: 'string', description: 'Thème ou objectif de la séance (facultatif).' }, prix: { type: 'number', description: 'Prix à l’unité si aucun achat ne la couvre.' }, achat_id: { type: 'string', description: 'Un achat en cours de l’élève (coach_eleve), ou « aucun ».' }, produit: { type: 'string', description: 'Pack ou abonnement à attribuer si l’élève n’a aucun achat en cours (coach_formules).' }, attribuer: { type: 'boolean', description: 'Vrai : attribuer le produit avant de créer la séance.' }, present: { type: 'boolean', description: 'Séance déjà faite (date passée) : vrai (par défaut) note l’élève présent, la séance est alors décomptée de l’achat ; faux la laisse sans appel. Une date passée est permise ici, pour l’enseignant seulement.' } }, clubArg), ['eleve', 'date', 'heure']),
      run: async (u, a) => {
        needIso(a.date);
        const c = await teach(u, a.club), K = await content(u, c), O = await Formules.get(store, u.id), k = eleveDuClub(K, a.eleve), h = hour(a.heure), ops = [], now = today();
        if (!h) throw new Error('Heure illisible : écrire par exemple 18 h 30.');
        const e = Object.assign({ n: K.nm(k), sport: 'Padel', parents: [] }, copy(K.get('eleve')[k] || {}));
        e.achats = e.achats || [];
        let cree = null;
        if (a.attribuer && a.produit) {
          const p = prodOf(O, a.produit);
          if (!p || p.t === 'seance') throw new Error('Un pack ou un abonnement est attendu : voir coach_formules.');
          cree = achatDe(p, now, { reglement: 'a_payer' });
          e.achats.push(cree);
          ops.push({ coll: 'eleve', id: k, op: 'put', data: e });
        }
        const parId = new Map();
        Object.entries(K.get('group')).concat(Object.entries(K.get('cours') || {})).forEach(([id, g]) => parId.set(id, Object.assign({ id }, g)));   // un cours peut figurer aux deux endroits : une seule fois
        const groupes = [...parId.values()],
          seances = Object.values(K.get('seance') || {}),
          couvre = () => REGLES.couverture(e.achats, REGLES.venuesDe(k, seances, groupes, now), O).achats,
          dispos = () => REGLES.achatsDecomptables(couvre(), now, REGLES.progParAchat(groupes.concat(ops.filter(o => o.coll === 'group').map(o => o.data)), now)),
          avant = dispos();
        let achat = null;
        if (a.achat_id && a.achat_id !== 'aucun') { achat = avant.find(x => x.id === a.achat_id) || (cree && avant.find(x => x.id === cree.id)); if (!achat) throw new Error('Cet achat n’est pas en cours ou n’existe pas : voir coach_eleve.'); }
        else if (!a.achat_id && avant.length === 1) achat = avant[0];
        const m = K.get('member')[k], base = { nom: 'Cours individuel', sport: a.sport || e.sport || 'Padel', date: a.date, h, dur: dur(a.duree || '1 h'), lieu: a.lieu, coach: K.me.key, mem: m ? [k] : [], ext: m ? [] : [k], theme: a.theme, prix: a.prix, achat };
        let id;
        if (achat && achat.cycle) {
          // l'achat est celui d'un cycle de groupe : la date rejoint ce cycle (séance du groupe)
          const [gid, cid] = achat.cycle.split(':'), g = copy(grpOf(K, gid)), cy = (g.cycles || []).find(x => x.id === cid);
          if (!cy) throw new Error('Le cycle de cet achat est introuvable.');
          cy.dates = [...new Set((cy.dates || []).concat(a.date))].sort();
          dateOn(g, a.date);
          if (g.hr === undefined) g.hr = {};
          g.hr[a.date] = h;
          ops.push({ coll: 'group', id: gid, op: 'patch', patch: datesPatch(g) });
          id = gid;
        } else {
          id = rid('g');
          ops.push({ coll: 'group', id, op: 'put', data: REGLES.seanceElevePlan(base) });
        }
        // date passée (permise à l'enseignant seulement) : la séance est déjà faite, l'élève y est noté présent sauf demande contraire
        const passee = a.date < now, fait = passee && a.present !== false;
        if (fait) {
          const nom = (ops.find(o => o.coll === 'group' && o.id === id && o.op === 'put') || {}).data;
          const rec = { id: id + '.' + a.date, g: id, d: a.date, pres: { [k]: 'P' }, gnom: nom ? nom.name : 'Cours individuel', gh: h, gdur: dur(a.duree || '1 h') };
          ops.push({ coll: 'seance', id: rec.id, op: 'put', data: rec });
          seances.push(rec);
          if (nom && !parId.has(id)) groupes.push(Object.assign({ id }, nom));   // pour que le calcul « après » voie ce groupe
        }
        await parLots(u, c, ops);
        const apres = achat ? REGLES.achatsDecomptables(couvre(), now, REGLES.progParAchat(groupes.concat(ops.filter(o => o.coll === 'group' && o.op === 'put').map(o => o.data)), now)).find(x => x.id === achat.id) : null;
        return { cree: true, groupe_id: id, date: a.date, heure: h, eleve: K.nm(k), achat_cree: cree ? { id: cree.id, nom: cree.nom } : undefined,
          achat: achat ? { id: achat.id, nom: achat.nom, restantes: achat.restantes, a_programmer_avant: achat.a_programmer, a_programmer_apres: apres ? apres.a_programmer : null, dans_un_cycle: !!achat.cycle } : null,
          a_payer_a_l_unite: !achat };
      } },
    { name: 'coach_supprimer_groupe', destructive: true, title: 'Supprimer un groupe', description: "/Dojo : supprime un groupe, et SEULEMENT lui. Restent intacts : les formules et achats des élèves, leurs paiements, les séances effectuées avec leurs présences et bilans, l'historique de chaque élève (le nom et l'heure du groupe sont recopiés sur chaque séance passée pour qu'elle reste lisible), la discussion du groupe dans /Buvette. Les séances à venir qui n'ont ni appel ni bilan disparaissent avec le groupe ; celles qui en ont un sont gardées. Le cycle en cours et les dates du groupe partent avec lui. Pour retirer seulement un élève : coach_retirer_du_groupe.",
      inputSchema: S(Object.assign({ groupe_id: { type: 'string' } }, clubArg), ['groupe_id']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), g = grpOf(K, a.groupe_id), now = today();
        const aDesDonnees = s => Object.keys(s.pres || {}).length > 0 || !!s.recap || !!s.noRecap;
        const seances = Object.entries(K.get('seance') || {}).filter(([, s]) => s && s.g === a.groupe_id), ops = [];
        let retirees = 0, gardees = 0;
        seances.forEach(([id, s]) => {
          if (String(s.d) > now && !aDesDonnees(s)) { ops.push({ coll: 'seance', id, op: 'del' }); retirees++; return; }
          // séance gardée : le nom et l'heure du groupe sont recopiés dessus (elle ne dépend plus du groupe pour s'afficher)
          ops.push({ coll: 'seance', id, op: 'patch', patch: [{ p: ['gnom'], t: 'set', v: g.name }, { p: ['gh'], t: 'set', v: g.h || '' }, { p: ['gdur'], t: 'set', v: g.dur || '' }] });
          gardees++;
        });
        ops.push({ coll: 'group', id: a.groupe_id, op: 'del' });
        await parLots(u, c, ops);
        return { supprime: true, groupe: g.name, club: c.nom, seances_a_venir_retirees: retirees, seances_gardees: gardees };
      } },
    { name: 'coach_supprimer_seance', destructive: true, title: 'Supprimer une séance', description: "/Dojo : supprime une séance : elle disparaît du planning, de l'historique et du cycle. Pour la garder visible et prévenir les élèves, préférer coach_annuler_seance. Une séance avec un appel n'est supprimée qu'avec meme_avec_appel. Avec eleve_id, dans une séance de groupe ou à plusieurs : seul cet élève est retiré de la séance (sa présence aussi), les autres la gardent ; une séance où il est seul disparaît entièrement. Les achats de l'élève ne sont jamais modifiés : une séance décomptée d'un pack ou d'un abonnement est recréditée (le décompte se fait sur les séances faites), et un paiement déjà enregistré reste enregistré. Renvoie les séances restantes de ses packs avant et après.",
      inputSchema: S(Object.assign({ groupe_id: { type: 'string', description: 'Le groupe de la séance (peut ne plus exister : séance orpheline de l’historique).' }, date: { type: 'string', description: 'AAAA-MM-JJ' }, seance_id: { type: 'string', description: 'Identifiant de la séance (« groupe.AAAA-MM-JJ », donné par coach_eleve) : remplace groupe_id et date.' }, meme_avec_appel: { type: 'boolean' }, eleve_id: { type: 'string', description: 'Retirer seulement cet élève de la séance (identifiant, e-mail ou « Prénom Nom »). Sans groupe_id : retrouve la séance de cet élève à cette date.' } }, clubArg), []),
      run: async (u, a0) => {
        const c = await teach(u, a0.club), K = await content(u, c), O = await Formules.get(store, u.id), now = today(), a = Object.assign({}, a0);
        // la séance peut être donnée par son identifiant, ou retrouvée par élève et date quand son groupe n'existe plus
        if (a.seance_id) { const j = String(a.seance_id).lastIndexOf('.'); a.groupe_id = a.groupe_id || a.seance_id.slice(0, j); a.date = a.date || a.seance_id.slice(j + 1); }
        if (!a.groupe_id) {
          if (!a.eleve_id || !a.date) throw new Error('Donner groupe_id et date, ou seance_id, ou eleve_id et date.');
          const k0 = eleveDuClub(K, a.eleve_id), trouvees = Object.values(K.get('seance') || {}).filter(x => x.d === a.date && x.pres && x.pres[k0]);
          if (trouvees.length !== 1) throw new Error(trouvees.length ? 'Plusieurs séances à cette date : donner groupe_id (' + trouvees.map(x => x.g).join(', ') + ').' : 'Aucune séance de cet élève à cette date.');
          a.groupe_id = trouvees[0].g;
        }
        needIso(a.date);
        const id = a.groupe_id + '.' + a.date, s = K.get('seance')[id], existe = K.get('group')[a.groupe_id] || (K.get('cours') || {})[a.groupe_id];
        if (!existe) {
          // séance orpheline (son groupe a disparu) : elle ne dépend que d'elle-même
          if (!s) throw new Error('Séance introuvable.');
          const kk = a.eleve_id ? eleveDuClub(K, a.eleve_id) : null, autres = Object.keys(s.pres || {}).filter(e => e !== kk);
          if (kk && !(s.pres || {})[kk]) throw new Error('Cet élève n’est pas dans cette séance.');
          if (Object.values(s.pres || {}).includes('P') && !a.meme_avec_appel) throw new Error('Cette séance a un appel : la supprimer effacerait des présences. Redemander avec meme_avec_appel.');
          if (kk && autres.length) { const pres = Object.assign({}, s.pres); delete pres[kk]; await write(u, c, [{ coll: 'seance', id, op: 'patch', patch: [{ p: ['pres'], t: 'set', v: pres }] }]); return { supprimee: true, seance: s.gnom || 'Séance sans groupe', date: a.date, portee: 'cet élève seulement', orpheline: true }; }
          await write(u, c, [{ coll: 'seance', id, op: 'del' }]);
          return { supprimee: true, seance: s.gnom || 'Séance sans groupe', date: a.date, portee: 'tous les élèves', orpheline: true };
        }
        const g = copy(seanceDe(K, a.groupe_id, a.date));
        const k = a.eleve_id ? eleveDuClub(K, a.eleve_id) : null, tous = [...(g.mem || []), ...(g.ext || [])], plus = (s && s.plus) || [], dedans = k && ((tous.includes(k) && !((s && s.out) || []).includes(k)) || plus.includes(k));
        if (k && !dedans) throw new Error('Cet élève n’est pas dans cette séance.');
        const seul = !k || (g.once ? tous.length <= 1 : false);   // une séance de groupe retire l'élève seul, une séance individuelle disparaît
        const presents = Object.entries((s && s.pres) || {}).filter(([e, v]) => v === 'P' && (!k || seul ? true : e === k));
        if (presents.length && !a.meme_avec_appel) throw new Error('Cette séance a un appel : la supprimer effacerait des présences. Redemander avec meme_avec_appel.');
        const ops = [];
        if (seul) {
          if (s) ops.push({ coll: 'seance', id, op: 'del' });
          if (g.once) ops.push({ coll: 'group', id: a.groupe_id, op: 'del' });
          else {
            dateOff(g, a.date);
            ops.push({ coll: 'group', id: a.groupe_id, op: 'patch', patch: datesPatch(g).concat((g.cancel || []).includes(a.date) ? [{ p: ['cancel'], t: 'rm', v: a.date }] : []) });
          }
        } else if (g.once) {
          // séance à plusieurs : l'élève la quitte (son nom et sa présence)
          ops.push({ coll: 'group', id: a.groupe_id, op: 'patch', patch: [{ p: ['mem'], t: 'rm', v: k }, { p: ['ext'], t: 'rm', v: k }] });
          if (s && s.pres && s.pres[k]) { const pres = Object.assign({}, s.pres); delete pres[k]; ops.push({ coll: 'seance', id, op: 'patch', patch: [{ p: ['pres'], t: 'set', v: pres }] }); }
        } else {
          // séance d'un groupe chaque semaine : l'élève est retiré de cette seule séance (« out »), les autres gardent la leur
          const pres = Object.assign({}, (s && s.pres) || {}); delete pres[k];
          const data = Object.assign({ g: a.groupe_id, d: a.date }, s, { pres, plus: plus.filter(x => x !== k) });
          if (tous.includes(k)) data.out = [...new Set(((s && s.out) || []).concat(k))];
          ops.push({ coll: 'seance', id, op: 'put', data });
        }
        // les séances restantes des packs de l'élève, avant et après : le décompte suit les séances faites (aucun achat n'est modifié)
        const restantes = (groupes, seances) => { const e = K.get('eleve')[k]; return e ? REGLES.achatsDecomptables(REGLES.couverture(e.achats || [], REGLES.venuesDe(k, seances, groupes, now), O).achats, now, {}).filter(x => x.t === 'pack').map(x => ({ achat: x.nom, id: x.id, restantes: x.restantes })) : []; };
        const gAvant = Object.entries(K.get('group')).concat(Object.entries(K.get('cours') || {})).map(([i, v]) => Object.assign({ id: i }, v)), sAvant = Object.values(K.get('seance') || {});
        const avant = k ? restantes(gAvant, sAvant) : [];
        const gApres = seul && g.once ? gAvant.filter(x => x.id !== a.groupe_id) : gAvant.map(x => (x.id === a.groupe_id && k && !seul ? Object.assign({}, x, { mem: (x.mem || []).filter(m => m !== k), ext: (x.ext || []).filter(m => m !== k) }) : x));
        const sApres = sAvant.filter(x => !(seul && x.g === a.groupe_id && x.d === a.date)).map(x => (x.g === a.groupe_id && x.d === a.date && k && !seul ? Object.assign({}, x, { pres: Object.fromEntries(Object.entries(x.pres || {}).filter(([e]) => e !== k)) }) : x));
        const apres = k ? restantes(gApres, sApres) : [];
        await write(u, c, ops);
        return { supprimee: true, seance: g.name, date: a.date, portee: k && !seul ? 'cet élève seulement' : 'tous les élèves', recredit: k ? avant.map(x => ({ achat: x.achat, restantes_avant: x.restantes, restantes_apres: (apres.find(y => y.id === x.id) || {}).restantes })) : undefined };
      } },
    { name: 'coach_publier_bilan', title: 'Publier un bilan de séance', description: "/Dojo : publie le bilan d'une séance aux élèves : le texte pour tout le groupe et les commentaires personnels (ils reçoivent une notification). Sans texte, publie le brouillon préparé pour cette séance (coach_bilan_brouillon).",
      inputSchema: S(Object.assign({ groupe_id: { type: 'string' }, date: { type: 'string', description: 'AAAA-MM-JJ' }, bilan_groupe: { type: 'string' }, personnels: { type: 'object', additionalProperties: { type: 'string' }, description: '{ eleve_id: commentaire }' } }, clubArg), ['groupe_id', 'date']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), g = seanceDe(K, a.groupe_id, a.date), id = a.groupe_id + '.' + a.date, br = K.get('brouillon')[id];
        const recap = String(a.bilan_groupe != null ? a.bilan_groupe : (br && br.recap) || '').slice(0, 4000), perso = Object.assign({}, br && br.perso, a.personnels);
        if (!recap && !Object.keys(perso).length) throw new Error('Rien à publier : donner le texte du bilan, ou préparer un brouillon.');
        const ops = [{ coll: 'seance', id, op: 'put', data: Object.assign({ g: a.groupe_id, d: a.date }, K.get('seance')[id], { recap }) }], envoyes = [];
        for (const [k0, v] of Object.entries(perso)) {
          const k = eleveDuClub(K, k0), txt = String(v || '').trim().slice(0, 2000), old = Object.entries(K.get('suivi')).find(([, x]) => x.k === 'bilan' && x.ses === id && x.to === k);
          if (old) ops.push(txt ? { coll: 'suivi', id: old[0], op: 'patch', patch: [{ p: ['txt'], t: 'set', v: txt }] } : { coll: 'suivi', id: old[0], op: 'del' });
          else if (txt) ops.push({ coll: 'suivi', id: rid('sv'), op: 'put', data: { to: k, by: K.me.key, k: 'bilan', ses: id, txt, at: Date.now() } });
          if (txt) envoyes.push(K.nm(k));
        }
        if (br) ops.push({ coll: 'brouillon', id, op: 'del' });
        await write(u, c, ops);
        return { publie: true, seance: g.name, date: a.date, commentaires_personnels: envoyes };
      } },
    { name: 'coach_message_groupe', title: 'Envoyer un message à un groupe', description: "/Dojo : envoie le même message privé à tous les élèves d'un groupe (ils le reçoivent dans /Buvette avec une notification, leurs parents aussi pour un jeune). Une fiche sans compte le retrouvera en créant son compte.",
      inputSchema: S(Object.assign({ groupe_id: { type: 'string' }, texte: { type: 'string' } }, clubArg), ['groupe_id', 'texte']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), g = grpOf(K, a.groupe_id), l = [...new Set([...(g.mem || []), ...(g.ext || [])])];
        if (!l.length) throw new Error('Ce groupe n’a pas d’élève.');
        await parLots(u, c, l.map(k => ({ coll: 'suivi', id: rid('sv') + k.slice(-3), op: 'put', data: { to: k, by: K.me.key, k: 'msg', txt: String(a.texte).slice(0, 4000), at: Date.now() } })));
        return { envoye: true, groupe: g.name, a: l.map(K.nm), sans_compte: l.filter(k => !K.get('member')[k]).map(K.nm) };
      } },
    { name: 'coach_inscrire_collectif', title: 'Inscrire ou retirer d’un collectif', description: "/Dojo : inscrit un élève à un groupe de niveau d'un collectif ou d'une demande d'élève ouverte (coach_collectifs), ou l'en retire.",
      inputSchema: S(Object.assign({ publication: { type: 'string' }, date: { type: 'string', description: 'AAAA-MM-JJ' }, groupe: { type: 'string', description: 'Identifiant du groupe de niveau (coach_collectifs).' }, eleve: { type: 'string' }, retirer: { type: 'boolean' } }, clubArg), ['publication', 'date', 'groupe', 'eleve']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), p = K.get('post')[a.publication], k = eleveDuClub(K, a.eleve);
        if (!p || p.kind !== 'niveaux') throw new Error('Collectif introuvable : voir coach_collectifs.');
        if (!(p.nv.dates || []).includes(a.date)) throw new Error('Ce collectif n’a pas lieu à cette date.');
        if (!(p.nv.tiers || []).some(t => t.id === a.groupe)) throw new Error('Groupe de niveau inconnu : voir coach_collectifs.');
        const cle = a.date + '|' + a.groupe;
        const patch = a.retirer
          ? [{ p: ['nv', 'ins', cle], t: 'rm', v: k }, { p: ['nv', 'at', k, a.date], t: 'unset' }]
          : [{ p: ['nv', 'ins', cle], t: 'add', v: k }, { p: ['nv', 'at', k, a.date], t: 'set', v: Date.now() }];
        await write(u, c, [{ coll: 'post', id: a.publication, op: 'patch', patch }]);
        return { eleve: K.nm(k), inscrit: !a.retirer, date: a.date, groupe: a.groupe };
      } },
    { name: 'coach_page_reservation', title: 'Ma page publique et mes agendas', description: "/Dojo : ouvre ou ferme ma page publique de réservation dans un club, et remplace les adresses iCal secrètes de mes agendas (Google, Outlook, iCloud : ce qui y est posé n'est plus réservable). Sans argument : l'état actuel, avec le lien de la page et le lien privé à ajouter à mon agenda. Calendly n'est jamais touché.",
      inputSchema: S(Object.assign({ ouvrir: { type: 'boolean' }, adresses_ical: { type: 'array', items: { type: 'string' }, maxItems: 5 } }, clubArg)),
      run: async (u, a) => {
        const c = await teach(u, a.club), o = await Formules.get(store, u.id);
        if (a.ouvrir === true) o.page = c.id;
        if (a.ouvrir === false && o.page === c.id) delete o.page;
        if (a.adresses_ical) o.icals = a.adresses_ical;
        const r = a.ouvrir != null || a.adresses_ical ? await Formules.save(store, u.id, o) : o;
        if (a.adresses_ical && (r.icals || []).length < new Set(a.adresses_ical).size) throw new Error('Seules les adresses de Google Agenda, Outlook et iCloud sont acceptées.');
        return { page_ouverte: r.page === c.id, lien_page: r.page === c.id ? `/r/${c.id}/${c.cle}` : null, agendas_relies: (r.icals || []).length, lien_prive_de_mes_cours: lienIcs(u.id) };
      } },
    { name: 'coach_vacances_club', title: 'Vacances d’un club', description: "/Dojo : remplace les périodes de vacances d'un de mes clubs, telles que je les utilise (sans argument : les renvoie). Pour un groupe précis : coach_modifier_groupe, periodes_sans_cours.",
      inputSchema: S(Object.assign({ periodes: { type: 'array', items: { type: 'object', properties: { nom: { type: 'string' }, du: { type: 'string' }, au: { type: 'string' } }, required: ['du', 'au'] } } }, clubArg)),
      run: async (u, a) => {
        const c = await teach(u, a.club), o = await Formules.get(store, u.id);
        if (!a.periodes) return { club: c.nom, periodes: (o.vacClubs || {})[c.id] || [] };
        (a.periodes).forEach(x => { needIso(x.du); needIso(x.au); if (x.au < x.du) throw new Error('La fin doit suivre le début.'); });
        const r = await Formules.save(store, u.id, Object.assign(o, { vacClubs: Object.assign({}, o.vacClubs, { [c.id]: a.periodes }) }));
        return { club: c.nom, periodes: (r.vacClubs || {})[c.id] || [] };
      } },
    { name: 'coach_recaler_paiements', destructive: true, title: 'Recaler les paiements sur les formules', description: "/Dojo : applique le calendrier de paiement de mes packs (séances et montants, coach_formules) aux achats déjà notés de mes élèves. Ce qui est réglé ne bouge pas. Sans « appliquer » : montre seulement ce qui changerait.",
      inputSchema: S(Object.assign({ appliquer: { type: 'boolean' } }, clubArg)),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), o = await Formules.get(store, u.id), ops = [], changes = [];
        Object.entries(K.get('eleve')).forEach(([k, e]) => {
          let touche = false;
          const achats = (e.achats || []).map(h => {
            const pk = h.t === 'pack' ? o.packs.find(p => p.id === h.ref) : null, ech = REGLES.replanAchat(h, pk);
            if (!ech) return h;
            touche = true;
            changes.push({ eleve: K.nm(k), achat: h.nom, avant: h.pay.ech.map(x => ({ seance: x.s, montant: x.m, regle: !!x.ok })), apres: ech.map(x => ({ seance: x.s, montant: x.m, regle: !!x.ok })) });
            return Object.assign({}, h, { pay: Object.assign({}, h.pay, { ech }) });
          });
          if (touche) ops.push({ coll: 'eleve', id: k, op: 'put', data: Object.assign({}, e, { achats }) });
        });
        if (a.appliquer && ops.length) await parLots(u, c, ops);
        return { club: c.nom, applique: !!a.appliquer, achats: changes.length, changes: changes.slice(0, 60) };
      } },
    { name: 'coach_relier_fiche', title: 'Relier une fiche à un compte', description: "/Dojo : relie une fiche « sans compte » au compte /Buvette de l'élève, même si ce compte est dans un autre de mes clubs : sa fiche, ses achats, ses groupes, ses séances, ses bilans et ses messages passent sur son compte.",
      inputSchema: S(Object.assign({ eleve_id: { type: 'string', description: 'La fiche sans compte (coach_eleves).' }, compte: { type: 'string', description: 'Identifiant, e-mail ou nom de l’adhérent.' } }, clubArg), ['eleve_id', 'compte']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), f = K.get('eleve')[a.eleve_id];
        if (!f || K.get('member')[a.eleve_id]) throw new Error('Cette fiche n’existe pas ou est déjà reliée.');
        // le compte peut être dans un autre de mes clubs : le club qui compte est celui du compte /RAM,
        // la fiche, les groupes et les séances restent rangés dans le club où les cours ont eu lieu
        let k = eleveDe(K, a.compte), m = k && K.get('member')[k];
        if (!m && clubsOf) for (const autre of await clubsOf(u)) {
          if (autre.id === c.id) continue;
          const K2 = await content(u, autre).catch(() => null), k2 = K2 && eleveDe(K2, a.compte), m2 = k2 && K2.get('member')[k2];
          if (m2) { k = k2; m = m2; break; }
        }
        if (!m) throw new Error('Compte introuvable dans tes clubs : l’élève doit d’abord créer son compte /Buvette et rejoindre un club.');
        if (m.mail && !f.mail) f.mail = m.mail;
        await parLots(u, c, [{ coll: 'eleve', id: k, op: 'put', data: ficheFusionnee(K.get('eleve')[k] || {}, f, m.n) }, ...changeCle(K, a.eleve_id, k), { coll: 'eleve', id: a.eleve_id, op: 'del' }]);
        return { relie: true, eleve: m.n, eleve_id: k };
      } },
    { name: 'coach_fusionner_eleves', destructive: true, title: 'Fusionner deux fiches', description: "/Dojo : fusionne deux fiches du même élève (un doublon) : achats, niveaux, notes, groupes, séances, bilans et messages passent sur la fiche gardée, le doublon disparaît.",
      inputSchema: S(Object.assign({ garder: { type: 'string', description: 'Identifiant de la fiche gardée.' }, doublon: { type: 'string', description: 'Identifiant de la fiche qui disparaît.' } }, clubArg), ['garder', 'doublon']),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), F = K.get('eleve'), M = K.get('member');
        if (a.garder === a.doublon) throw new Error('Ce sont les mêmes fiches.');
        if (!F[a.doublon] || (!F[a.garder] && !M[a.garder])) throw new Error('Fiche introuvable : voir coach_eleves.');
        if (M[a.doublon]) throw new Error('Le doublon a un compte : le garder, et fusionner l’autre fiche dedans.');
        await parLots(u, c, [{ coll: 'eleve', id: a.garder, op: 'put', data: ficheFusionnee(F[a.garder] || {}, F[a.doublon], M[a.garder] && M[a.garder].n) }, ...changeCle(K, a.doublon, a.garder), { coll: 'eleve', id: a.doublon, op: 'del' }]);
        return { fusionne: true, eleve: K.nm(a.garder), eleve_id: a.garder };
      } },
    { name: 'club_publier', title: 'Publier sur le mur du club', description: "/Buvette : publie une annonce sur le mur d'un club, visible de tous les adhérents, avec une notification.",
      inputSchema: S(Object.assign({ titre: { type: 'string' }, texte: { type: 'string' }, sport: { type: 'string', enum: ['Padel', 'Tennis'] } }, clubArg), ['titre', 'texte']),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), id = rid('p');
        await write(u, c, [{ coll: 'post', id, op: 'put', data: { by: K.me.key, t: 'À l’instant', at: Date.now(), kind: 'annonce', sport: a.sport || 'Padel', title: escH(String(a.titre).slice(0, 120)), body: escH(String(a.texte).slice(0, 4000)), likes: 0, com: [] } }]);
        return { publie: true, publication: id, club: c.nom };
      } },
    { name: 'club_ecrire_discussion', title: 'Écrire dans une discussion', description: "/Buvette : écrit un message dans une discussion du club (club_discussions). Tout le monde dans cette discussion le voit.",
      inputSchema: S(Object.assign({ discussion_id: { type: 'string' }, texte: { type: 'string' } }, clubArg), ['discussion_id', 'texte']),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), ch = K.get('chan')[a.discussion_id];
        if (!ch) throw new Error('Discussion introuvable : voir club_discussions.');
        await write(u, c, [{ coll: 'msg', id: rid('m'), op: 'put', data: { ref: 'c:' + a.discussion_id, by: K.me.key, at: Date.now(), x: String(a.texte).slice(0, 4000) } }]);
        return { envoye: true, discussion: ch.name };
      } },
    { name: 'club_valider_adhesion', title: 'Valider une adhésion', description: "/Buvette : valide l'adhésion d'un adhérent pour la saison en cours (club_adhesions) : toute l'appli lui est ouverte. Réservé au bureau du club et à l'équipe pédagogique.",
      inputSchema: S(Object.assign({ adherent: { type: 'string', description: 'Identifiant, e-mail ou nom.' } }, clubArg), ['adherent']),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), k = eleveDe(K, a.adherent), m = k && K.get('member')[k], saison = ((K.get('conf').main) || {}).season;
        if (!m) throw new Error('Adhérent introuvable : voir club_adhesions.');
        if (!saison) throw new Error('Ce club n’a pas de saison en cours.');
        await write(u, c, [{ coll: 'member', id: k, op: 'patch', patch: [{ p: ['valid'], t: 'set', v: saison }] }]);
        return { valide: true, adherent: m.n, saison };
      } },
    { name: 'club_bar_servir', title: 'Bar : commande servie', description: "/Buvette : marque une réservation du bar servie, ou non servie avec servie: false (club_bar). Réservé au bureau.",
      inputSchema: S(Object.assign({ commande_id: { type: 'string' }, servie: { type: 'boolean' } }, clubArg), ['commande_id']),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), o = K.get('order')[a.commande_id];
        if (!o) throw new Error('Commande introuvable : voir club_bar.');
        const st = a.servie === false ? 'ok' : 'servi';
        await write(u, c, [{ coll: 'order', id: a.commande_id, op: 'patch', patch: [{ p: ['st'], t: 'set', v: st }] }]);
        return { commande: o.name, adherent: K.nm(o.by), servie: st === 'servi' };
      } },
    { name: 'ja_creer_tournoi', title: 'Créer un tournoi ou une animation', description: "/Pista : crée un tournoi ou une animation (americano, mexicano, par équipes, montée-descente) sur mon compte, dans la limite de mon offre. Pour un tournoi, on peut donner tout de suite sa catégorie, sa date, son heure de début, son nombre de paires, le format de ses matchs et un modèle (réutilisé s'il existe, enregistré sinon). Le tirage se fait ensuite dans le logiciel.",
      inputSchema: S(Object.assign({ nom: { type: 'string' }, type: { type: 'string', enum: ['tournoi', 'animation'], description: 'Tournoi par défaut.' }, format: { type: 'string', enum: ['americano', 'mexicano', 'equipes', 'montee'], description: 'Pour une animation.' } }, REGLAGES_TOURNOI), ['nom']),
      run: async (u, a) => {
        if (!newTournament || !accessFor) throw new Error('Indisponible.');
        const acc = await accessFor(u);
        if (!acc.canCreate) throw new Error('Votre offre /Pista ne permet pas de créer un autre tournoi.');
        const nom = String(a.nom).slice(0, 80), profil = await store.getProfile(u.id).catch(() => null);
        if (a.type !== 'animation') verifierReglages(a);
        const row = await newTournament(u.id, a.type === 'animation' ? { animation: { format: a.format, name: nom, club: (profil && profil.club) || '' } } : { name: nom, profile: profil });
        if (a.type === 'animation') return { cree: true, id: row.id, nom, type: 'animation' };
        const r = await reglerTournoi(u, await roomDe(u, row.id), a);
        return Object.assign({ cree: true, id: row.id, nom, type: 'tournoi' }, r);
      } },
    { name: 'ja_regler_tournoi', title: 'Régler un tournoi', description: "/Pista : change les réglages d'un de mes tournois avant le tirage : nom, catégorie, genre, date, heure de début, heure de fin prévue, nombre maximum de paires, format des matchs, notes, et modèle (réutilisé s'il existe, enregistré sinon). L'id vient de ja_tournois.",
      inputSchema: S(Object.assign({ id: { type: 'string', description: 'Identifiant du tournoi (ja_tournois).' }, nom: { type: 'string' } }, REGLAGES_TOURNOI), ['id']),
      run: async (u, a) => {
        verifierReglages(a);
        const room = await roomDe(u, a.id), T = room.row.state;
        if (Ani.isAnimation(T)) throw new Error('Une animation se règle dans /Pista.');
        if (T.draw && T.draw.built) throw new Error('Le tirage est fait : annuler le tirage dans /Pista avant de changer les réglages.');
        if (a.nom) appliquer(room, 'tournament/update', { name: String(a.nom).slice(0, 80) });
        return Object.assign({ id: a.id, nom: room.row.state.tournament.name }, await reglerTournoi(u, room, a));
      } },
    { name: 'ja_modifier_modele', title: 'Modifier un modèle de tournoi', description: "/Pista : change un modèle de tournoi de mon compte : nom, description, catégorie, genre, nombre de paires, format des matchs, heure de début (aussi celle des terrains) ou heure de fin prévue. Les tournois déjà créés ne changent pas. L'id vient de ja_modeles (le nom exact convient aussi).",
      inputSchema: S({ id: { type: 'string', description: 'Identifiant (ja_modeles) ou nom exact du modèle.' }, nom: { type: 'string' }, description: { type: 'string' },
        categorie: REGLAGES_TOURNOI.categorie, genre: REGLAGES_TOURNOI.genre, heure: REGLAGES_TOURNOI.heure, heure_fin: REGLAGES_TOURNOI.heure_fin, paires_max: REGLAGES_TOURNOI.paires_max, format_matchs: REGLAGES_TOURNOI.format_matchs }, ['id']),
      run: async (u, a) => {
        verifierReglages(a);
        const list = (await store.getTemplates(u.id)) || [], cle = String(a.id || '').trim().toLowerCase();
        const t = list.find(x => x.id === a.id) || list.find(x => String(x.name || '').trim().toLowerCase() === cle);
        if (!t) throw new Error('Modèle introuvable : ' + a.id);
        const f = (t.fields = t.fields || {}), cat = a.categorie || f.category;
        if (a.format_matchs && Engine.CATEGORIES[cat] && !Engine.CATEGORIES[cat].formats.includes(a.format_matchs)) throw new Error(`Le format ${a.format_matchs} n’est pas autorisé en ${cat}.`);
        if (a.nom) t.name = String(a.nom).trim().slice(0, 80);
        if (a.description != null) t.desc = String(a.description).slice(0, 300);
        if (a.categorie) f.category = a.categorie;
        if (a.genre) f.gender = a.genre;
        if (a.paires_max) f.maxPairs = a.paires_max;
        if (a.heure_fin != null) f.endTime = a.heure_fin;
        if (a.heure) { f.startTime = a.heure; (t.courts || []).forEach(c => (c.start = a.heure)); }
        if (a.format_matchs) ['formatMain', 'formatClass', 'formatQuarter', 'formatSemi', 'formatFinal', 'formatPoule', 'formatQualif'].forEach(k => (f[k] = a.format_matchs));
        await store.saveTemplates(u.id, list);
        return modeleVu(t);
      } },
    { name: 'ja_inscrire', title: 'Inscrire une paire ou un joueur', description: "/Pista : inscrit une paire à un de mes tournois (joueur1 et joueur2), ou un joueur à une de mes animations (joueur1).",
      inputSchema: S({ id: { type: 'string', description: 'Identifiant du tournoi (ja_tournois).' }, joueur1: joueurSchema, joueur2: joueurSchema }, ['id', 'joueur1']),
      run: async (u, a) => {
        const room = await roomDe(u, a.id), T = room.row.state;
        if (Ani.isAnimation(T)) {
          const nom = [a.joueur1.prenom, a.joueur1.nom].filter(Boolean).join(' ');
          appliquer(room, 'ani/player/add', { name: nom });
          return { inscrit: nom, joueurs: room.row.state.ani.players.length };
        }
        if (!a.joueur2) throw new Error('Une paire : donner joueur1 et joueur2.');
        if (T.draw && T.draw.built) throw new Error('Le tirage est fait : ajouter cette paire dans /Pista.');
        const js = [a.joueur1, a.joueur2], tels = js.map(j => j.telephone || ''), mails = js.map(j => j.email || '');
        appliquer(room, 'pair/add', Object.assign({ p1: joueur(a.joueur1), p2: joueur(a.joueur2) }, tels.concat(mails).some(Boolean) ? { id: 'p' + Math.random().toString(36).slice(2, 10).padEnd(8, '0'), tels, mails } : {}));
        return { inscrits: `${a.joueur1.nom} / ${a.joueur2.nom}`, paires: room.row.state.pairs.filter(p => !p.withdrawn && !Engine.isFictif(p)).length };
      } },
    { name: 'ja_modifier_inscrits', title: 'Mettre à jour les inscrits', description: "/Pista : met à jour les joueurs déjà inscrits à un de mes tournois (classement, licence, club, téléphone, e-mail). Chaque joueur est retrouvé par sa licence, sinon par nom et prénom (accents et majuscules ignorés) ; un champ absent ne change pas. Téléphones et e-mails restent privés (juge-arbitre seul). Possible tant qu'aucun match n'a commencé.",
      inputSchema: S({ id: { type: 'string', description: 'Identifiant du tournoi (ja_tournois).' }, joueurs: { type: 'array', minItems: 1, maxItems: 300, items: joueurSchema } }, ['id', 'joueurs']),
      run: async (u, a) => {
        const room = await roomDe(u, a.id), T = room.row.state;
        if (Ani.isAnimation(T)) throw new Error('Pour un tournoi seulement.');
        if ((T.matches || []).some(m => m.status !== 'pending' || (m.points || []).length)) throw new Error('Des matchs ont commencé : modifier la paire dans /Pista.');
        const cle = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const lic = x => String(x || '').replace(/\s+/g, '').toUpperCase().replace(/[A-Z]$/, '');
        const places = T.pairs.flatMap(p => [1, 2].map(n => ({ id: p.id, n, j: p['p' + n] || {} })));
        const trouve = j => {
          const l = lic(j.licence), nom = cle(j.nom), pre = cle(j.prenom);
          const memes = places.filter(x => cle(x.j.last) === nom), exact = memes.filter(x => !pre || cle(x.j.first) === pre);
          const parLic = l ? places.filter(x => lic(x.j.licence) === l) : [];
          return parLic.length === 1 ? parLic[0] : exact.length === 1 ? exact[0] : null;
        };
        const faits = [], absents = [], contacts = {};
        for (const j of a.joueurs) {
          const x = trouve(j);
          if (!x) { absents.push([j.prenom, j.nom].filter(Boolean).join(' ')); continue; }
          const f = {};
          if (j.classement != null) f.rank = String(j.classement).replace(/[^\dA-Za-z]/g, '').slice(0, 12);
          if (j.licence) f.licence = String(j.licence).replace(/\s+/g, '').toUpperCase().slice(0, 20);
          if (j.club) f.club = String(j.club).trim().slice(0, 80);
          const avant = x.j.rank || 'NC';
          if (Object.keys(f).length) appliquer(room, 'pair/update', { id: x.id, fields: { ['p' + x.n]: f } });
          if (j.telephone || j.email) {
            const P = room.row.state.prive || {}, c = contacts[x.id] = contacts[x.id] || { tels: ((P.tel || {})[x.id] || ['', '']).slice(), mails: ((P.mail || {})[x.id] || ['', '']).slice() };
            if (j.telephone) c.tels[x.n - 1] = j.telephone;
            if (j.email) c.mails[x.n - 1] = j.email;
          }
          faits.push({ joueur: `${x.j.first || ''} ${x.j.last || ''}`.trim(), classement: f.rank && f.rank !== avant ? avant + ' → ' + f.rank : f.rank || avant, telephone: !!j.telephone, email: !!j.email });
        }
        Object.keys(contacts).forEach(id => appliquer(room, 'pair/tel', Object.assign({ id }, contacts[id])));
        return { mis_a_jour: faits, non_trouves: absents };
      } },
    { name: 'ja_retirer', destructive: true, title: 'Retirer une paire ou un joueur', description: "/Pista : retire une paire d'un de mes tournois avant le tirage, ou un joueur d'une de mes animations. Après le tirage, le remplacement se fait dans le logiciel. Les identifiants viennent de ja_inscrits.",
      inputSchema: S({ id: { type: 'string' }, inscrit_id: { type: 'string' } }, ['id', 'inscrit_id']),
      run: async (u, a) => {
        const room = await roomDe(u, a.id), T = room.row.state;
        appliquer(room, Ani.isAnimation(T) ? 'ani/player/remove' : 'pair/remove', { id: a.inscrit_id });
        return { retire: true };
      } },
    { name: 'ja_saisir_score', title: 'Saisir un score', description: "/Pista : saisit le score d'un match (identifiants : ja_matchs). Tournoi : sets [[6,4],[3,6],[10,7]] du point de vue de l'équipe A. Animation : score_a et score_b.",
      inputSchema: S({ id: { type: 'string' }, match_id: { type: 'string' }, sets: { type: 'array', items: { type: 'array', items: { type: 'integer', minimum: 0 }, minItems: 2, maxItems: 2 } }, manche: { type: 'integer', minimum: 1, description: 'Animation : la manche (la dernière par défaut).' }, score_a: { type: 'integer', minimum: 0 }, score_b: { type: 'integer', minimum: 0 } }, ['id', 'match_id']),
      run: async (u, a) => {
        const room = await roomDe(u, a.id), T = room.row.state;
        if (Ani.isAnimation(T)) {
          if (a.score_a == null || a.score_b == null) throw new Error('Donner score_a et score_b.');
          appliquer(room, 'ani/score', { round: a.manche, match: a.match_id, sa: a.score_a, sb: a.score_b });
          return { note: true, score: `${a.score_a}-${a.score_b}` };
        }
        if (!(a.sets || []).length) throw new Error('Donner les sets, par exemple [[6,4],[6,3]].');
        appliquer(room, 'match/manual', { id: a.match_id, sets: a.sets });
        return { note: true, vainqueur: room.row.state.matches.find(m => m.id === a.match_id).manual.winner };
      } },
    { name: 'ja_manche_suivante', title: 'Lancer la manche suivante', description: "/Pista : lance la manche suivante d'une de mes animations et renvoie ses matchs.",
      inputSchema: S({ id: { type: 'string' } }, ['id']),
      run: async (u, a) => {
        const room = await roomDe(u, a.id);
        if (!Ani.isAnimation(room.row.state)) throw new Error('Réservé aux animations.');
        appliquer(room, 'ani/round/next', {});
        const A = room.row.state.ani, r = A.rounds[A.rounds.length - 1], nm = id => (A.players.find(p => p.id === id) || {}).name || id;
        return { manche: r.n, matchs: r.matches.map(m => ({ match_id: m.id, a: m.a.map(nm), b: m.b.map(nm) })) };
      } }
  ];

  const LECTURE = [
    { name: 'ja_modeles', title: 'Mes modèles de tournoi', description: "/Pista : les modèles de tournoi enregistrés sur mon compte (formats préenregistrés), avec leur identifiant, catégorie, nombre de paires, format, heure de début et heure de fin prévue.",
      inputSchema: S({}),
      run: async u => ((await store.getTemplates(u.id)) || []).map(modeleVu) },
    { name: 'coach_collectifs', title: 'Collectifs et demandes ouverts', description: "/Dojo : les collectifs, parties dirigées et demandes d'élèves à venir dans un de mes clubs, avec leurs groupes de niveau et leurs inscrits, et les listes d'attente de mes créneaux.",
      inputSchema: S(clubArg),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), t = today(), noms = l => (l || []).map(K.nm);
        const collectifs = Object.entries(K.get('post')).filter(([, p]) => p.kind === 'niveaux' && p.nv && !p.arch && (p.nv.dates || []).some(d => d >= t)).map(([id, p]) => ({
          publication: id, type: p.nv.demande ? 'demande d’élève' : p.nv.mode === 'partie' ? 'partie dirigée' : 'collectif', par: K.nm(p.by), sport: p.nv.sport, theme: p.nv.theme || '', heure: p.nv.time, duree: p.nv.dur,
          dates: (p.nv.dates || []).filter(d => d >= t).map(d => ({ date: d, groupes: (p.nv.tiers || []).map(x => ({ groupe: x.id, nom: x.nom || '', de: x.lo, a: x.hi, minimum: x.places, maximum: x.max || null, inscrits: noms((p.nv.ins || {})[d + '|' + x.id]) })) })) }));
        const attente = (await ram.itemsOf(c.id, 'attente')).filter(x => x.data.coach === K.me.key && x.data.d >= t).map(x => ({ date: x.data.d, de: x.data.du, a: x.data.au, eleve: K.nm(x.data.k) }));
        return { club: c.nom, collectifs, listes_d_attente: attente };
      } },
    { name: 'club_discussions', title: 'Discussions du club', description: "/Buvette : les discussions d'un club que je peux lire, avec leur identifiant et leurs derniers messages.",
      inputSchema: S(Object.assign({ discussion_id: { type: 'string', description: 'Pour lire les messages d’une seule discussion.' }, nombre: { type: 'integer', minimum: 1, maximum: 50 } }, clubArg)),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), msgs = Object.values(K.get('msg'));
        const de = id => msgs.filter(m => m.ref === 'c:' + id).sort((x, y) => (y.at || 0) - (x.at || 0));
        return { club: c.nom, discussions: Object.entries(K.get('chan')).filter(([id]) => !a.discussion_id || id === a.discussion_id).map(([id, ch]) => ({ discussion_id: id, nom: ch.name, messages: de(id).length,
          derniers: de(id).slice(0, a.discussion_id ? a.nombre || 20 : 1).map(m => ({ de: K.nm(m.by), le: m.at ? new Date(m.at).toISOString().slice(0, 10) : '', texte: String(m.x || '').slice(0, 500) })) })) };
      } },
    { name: 'club_adhesions', title: 'Adhésions à valider', description: "/Buvette : les adhérents d'un club dont l'adhésion n'est pas validée pour la saison en cours. Réservé au bureau et à l'équipe pédagogique.",
      inputSchema: S(clubArg),
      run: async (u, a) => {
        const c = await teach(u, a.club), K = await content(u, c), saison = ((K.get('conf').main) || {}).season;
        return { club: c.nom, saison: saison || null, a_valider: Object.entries(K.get('member')).filter(([k, m]) => k !== 'club' && !m.parent && m.valid !== saison).map(([k, m]) => ({ adherent_id: k, nom: m.n, derniere_saison: m.valid || null })) };
      } },
    { name: 'club_bar', title: 'Bar du club', description: "/Buvette : la carte du bar d'un club et les réservations d'un jour (aujourd'hui par défaut).",
      inputSchema: S(Object.assign({ date: { type: 'string', description: 'AAAA-MM-JJ' } }, clubArg)),
      run: async (u, a) => {
        const c = await pickClub(u, a.club), K = await content(u, c), d = a.date || today();
        return { club: c.nom, date: d, carte: Object.values(K.get('bar')).filter(x => x.on !== false).map(x => ({ nom: x.name, prix: x.price, reservable: !!x.resa, points: x.pts || undefined })),
          reservations: Object.entries(K.get('order')).filter(([, o]) => o.date === d && o.st !== 'annule').map(([id, o]) => ({ commande_id: id, adherent: K.nm(o.by), article: o.name, moment: o.moment, etat: o.st, note: o.note || undefined })) };
      } },
    { name: 'ja_inscrits', title: 'Inscrits d’un tournoi', description: "/Pista : les paires d'un de mes tournois, ou les joueurs d'une de mes animations, avec leur identifiant.",
      inputSchema: S({ id: { type: 'string' } }, ['id']),
      run: async (u, a) => {
        const room = await getRoom(String(a.id || ''));
        if (!room || room.row.owner !== u.id) throw new Error('Tournoi introuvable pour ce compte.');
        const T = room.row.state;
        if (Ani.isAnimation(T)) return { joueurs: T.ani.players.map(p => ({ inscrit_id: p.id, nom: p.name })) };
        const P = T.prive || {}, detail = p => [1, 2].map(n => ({ joueur: [p['p' + n].first, p['p' + n].last].filter(Boolean).join(' '), classement: p['p' + n].rank || 'NC', licence: p['p' + n].licence || '', club: p['p' + n].club || '', telephone: ((P.tel || {})[p.id] || [])[n - 1] || '', email: ((P.mail || {})[p.id] || [])[n - 1] || '' }));
        return { paires: (T.pairs || []).filter(p => !p.withdrawn && !Engine.isFictif(p)).map(p => ({ inscrit_id: p.id, poids: Engine.weightLabel(p), joueurs: detail(p), paire: `${p.p1.first || ''} ${p.p1.last || ''} / ${p.p2.first || ''} ${p.p2.last || ''}`.replace(/\s+/g, ' ').trim() })) };
      } },
    { name: 'ja_matchs', title: 'Matchs d’un tournoi', description: "/Pista : les matchs d'un de mes tournois ou de la dernière manche d'une de mes animations, avec leur identifiant, pour saisir les scores.",
      inputSchema: S({ id: { type: 'string' } }, ['id']),
      run: async (u, a) => {
        const room = await getRoom(String(a.id || ''));
        if (!room || room.row.owner !== u.id) throw new Error('Tournoi introuvable pour ce compte.');
        const T = room.row.state;
        if (Ani.isAnimation(T)) {
          const A = T.ani, r = A.rounds[A.rounds.length - 1], nm = id => (A.players.find(p => p.id === id) || {}).name || id;
          return { manche: r ? r.n : 0, matchs: r ? r.matches.map(m => ({ match_id: m.id, a: m.a.map(nm), b: m.b.map(nm), score: m.done ? `${m.sa}-${m.sb}` : null })) : [] };
        }
        if (!T.draw || !T.draw.built) return { matchs: [], note: 'Le tirage n’est pas fait : il se fait dans /Pista.' };
        const R = Engine.resolve(T), pn = id => { const p = (T.pairs || []).find(x => x.id === id); return p ? `${p.p1.last || ''} / ${p.p2.last || ''}` : id || null; };
        return { matchs: T.matches.filter(m => !R[m.id].staticBye).map(m => ({ match_id: m.id, tour: Engine.matchLabel(m), equipe_a: pn(R[m.id].A), equipe_b: pn(R[m.id].B), etat: R[m.id].state, score: R[m.id].state === 'done' ? Engine.scoreText(R[m.id]) : null })) };
      } }
  ];
  return { ECRITURE, LECTURE };
}
module.exports = { createOutils };
