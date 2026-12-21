/* =========================================================================
   /Pista — stockage
   - En local (PC du JA) : fichiers JSON dans data/
   - En ligne : Supabase (PostgreSQL), via son API REST, sans dépendance
     → activé dès que SUPABASE_URL et SUPABASE_SERVICE_KEY sont définies
   ========================================================================= */
'use strict';
const fs = require('fs');
const path = require('path');

/* ---------------------------------------------------------------------
   Stockage fichiers
   --------------------------------------------------------------------- */
function fileStore(dir) {
  const D = { users: path.join(dir, 'users'), tours: path.join(dir, 'tournois'), tpl: path.join(dir, 'modeles') };
  const FP = path.join(dir, 'joueurs.json'), FPA = path.join(dir, 'participations.json'), BK = path.join(dir, 'sauvegardes'), FC = path.join(dir, 'referentiel-clubs.json'), FM = path.join(dir, 'adhesions.json'), FG = path.join(dir, 'progression.json'), FGR = path.join(dir, 'groupes.json'), FPS = path.join(dir, 'notifications.json');
  Object.values(D).forEach(d => fs.mkdirSync(d, { recursive: true }));
  const safe = id => String(id).replace(/[^\w-]/g, '');
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const write = (f, o) => { fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
  const list = d => fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => read(path.join(d, f))).filter(Boolean);

  return {
    kind: 'fichiers',
    async getUserByEmail(email) { return list(D.users).find(u => u.email === email) || null; },
    async getUser(id) { return read(path.join(D.users, safe(id) + '.json')); },
    async saveUser(u) { write(path.join(D.users, safe(u.id) + '.json'), u); return u; },
    async deleteUser(id) { try { fs.unlinkSync(path.join(D.users, safe(id) + '.json')); } catch (e) {} },
    async listUsers() { return list(D.users); },

    async listTournaments(owner) {
      return list(D.tours).filter(t => t.owner === owner)
        .map(({ state, ...meta }) => Object.assign(meta, summary(state)))
        .sort((a, b) => b.updated_at - a.updated_at);
    },
    async listShared(email) {
      const e = String(email || '').toLowerCase(); if (!e) return [];
      return list(D.tours).filter(t => (t.adjoints || []).includes(e)).map(({ state, ...meta }) => Object.assign(meta, summary(state))).sort((a, b) => b.updated_at - a.updated_at);
    },
    async getTournament(id) { return read(path.join(D.tours, safe(id) + '.json')); },
    async saveTournament(t) { write(path.join(D.tours, safe(t.id) + '.json'), t); return t; },
    async deleteTournament(id) { try { fs.unlinkSync(path.join(D.tours, safe(id) + '.json')); } catch (e) {} },
    async listAllTournaments() { return list(D.tours).map(({ state, ...meta }) => Object.assign(meta, { summary: summary(state) })); },

    // sauvegardes : export complet de toutes les données, rangé dans data/sauvegardes
    async dumpAll() {
      return { users: list(D.users), tournaments: list(D.tours), templates: fs.readdirSync(D.tpl).filter(f => f.endsWith('.json')).map(f => ({ owner: f.slice(0, -5), data: read(path.join(D.tpl, f)) })),
        players: read(FP) || [], participations: read(FPA) || [], clubs: clubsFile().clubs, club_aliases: clubsFile().aliases, club_members: read(FM) || [], member_progress: read(FG) || [], club_groups: (read(FGR) || {}).groups || [], club_group_members: (read(FGR) || {}).members || [], club_attendance: (read(FGR) || {}).attendance || [] };
    },
    async putBackup(name, text) { fs.mkdirSync(BK, { recursive: true }); fs.writeFileSync(path.join(BK, safeName(name)), text); },
    async listBackups() { try { return fs.readdirSync(BK).filter(f => f.endsWith('.json')).map(f => ({ name: f, size: fs.statSync(path.join(BK, f)).size })).sort((a, b) => b.name.localeCompare(a.name)); } catch (e) { return []; } },
    async getBackup(name) { try { return fs.readFileSync(path.join(BK, safeName(name)), 'utf8'); } catch (e) { return null; } },
    async deleteBackup(name) { try { fs.unlinkSync(path.join(BK, safeName(name))); } catch (e) {} },

    async getAccount(owner) { return accountShape(read(path.join(D.tpl, safe(owner) + '.json'))); },
    async listIdentities() { return fs.readdirSync(D.tpl).filter(f => f.endsWith('.json')).map(f => ({ owner: f.slice(0, -5), identity: accountShape(read(path.join(D.tpl, f))).identity })); },
    async saveAccount(owner, acc) { write(path.join(D.tpl, safe(owner) + '.json'), acc); },
    async deleteAccount(owner) { try { fs.unlinkSync(path.join(D.tpl, safe(owner) + '.json')); } catch (e) {} const f = path.join(dir, 'reglages-coach.json'), all = read(f) || {}; Object.keys(all).filter(k => k.startsWith(owner + '/')).forEach(k => delete all[k]); write(f, all); },

    // base de joueurs + participations
    async searchPlayers(q, limit) { const n = normNom(q); return (read(FP) || []).filter(p => p.search.includes(n)).sort((a, b) => a.last.localeCompare(b.last)).slice(0, limit || 10); },
    async getPlayer(id) { return (read(FP) || []).find(p => p.id === id) || null; },
    async findPlayer(licence, nameKey) { const l = read(FP) || []; return (licence && l.find(p => p.licence === licence)) || l.find(p => p.name_key === nameKey) || null; },
    async savePlayer(p) { playerKeys(p); const l = (read(FP) || []).filter(x => x.id !== p.id); l.push(p); write(FP, l); return p; },
    async deletePlayer(id) { write(FP, (read(FP) || []).filter(x => x.id !== id)); write(FPA, (read(FPA) || []).filter(x => x.player_id !== id)); },
    // réconciliation des fiches : les résultats d'une fiche passent sur une autre ; toutes les fiches
    async moveParticipations(from, to) { write(FPA, (read(FPA) || []).map(x => (x.player_id === from ? Object.assign({}, x, { player_id: to }) : x))); },
    async listAllPlayers() { return read(FP) || []; },
    async addParticipations(rows) { write(FPA, (read(FPA) || []).concat(rows)); },
    async deleteParticipationsForTournament(tid) { write(FPA, (read(FPA) || []).filter(x => x.tournament_id !== tid)); },
    async participationsOf(field, value) { return (read(FPA) || []).filter(x => x[field] === value); },
    async participationsOfPlayers(ids) { const set = new Set(ids); return (read(FPA) || []).filter(x => set.has(x.player_id)); },
    async participationsBetween(from, to) { return (read(FPA) || []).filter(x => x.t_date && x.t_date >= from && x.t_date <= to); },
    async getPlayers(ids) { const set = new Set(ids); return (read(FP) || []).filter(p => set.has(p.id)); },
    // joueurs /Pista d'un club qui ont un compte /RAM (/Dojo : comptes proposés à l'enseignant)
    async playersWithAccountOfClub(clubId) { return (read(FP) || []).filter(p => p.club_id === clubId && p.user_id); },
    // RGPD : dates utiles pour supprimer les joueurs sans tournoi depuis 3 ans
    async playerActivity() {
      return { players: (read(FP) || []).map(p => ({ id: p.id, created_at: p.created_at, user_id: p.user_id || null })), parts: (read(FPA) || []).map(x => ({ player_id: x.player_id, closed_at: x.closed_at })) };
    },
    async setParticipationsClub(tid, clubId) { write(FPA, (read(FPA) || []).map(x => (x.tournament_id === tid ? Object.assign(x, { club_id: clubId }) : x))); },

    // référentiel des clubs (cf. lib/clubs.js)
    async listClubs() { return clubsFile().clubs; },
    async listClubAliases() { return clubsFile().aliases; },
    async saveClub(c) { const f = clubsFile(); f.clubs = f.clubs.filter(x => x.id !== c.id).concat(c); write(FC, f); return c; },
    async saveClubAlias(key, clubId) { const f = clubsFile(); f.aliases = f.aliases.filter(a => a.key !== key).concat({ key, club_id: clubId }); write(FC, f); },
    // fusion de deux clubs : tout ce qui pointe vers « from » passe à « to » (les tables recalculées sont effacées puis refaites)
    async mergeClubRefs(from, to) {
      const re = o => (o && o.club_id === from ? Object.assign(o, { club_id: to }) : o);
      list(D.users).filter(u => u.club_id === from).forEach(u => write(path.join(D.users, safe(u.id) + '.json'), re(u)));
      list(D.tours).filter(t => t.club_id === from).forEach(t => write(path.join(D.tours, safe(t.id) + '.json'), re(t)));
      write(FP, (read(FP) || []).map(re)); write(FPA, (read(FPA) || []).map(re));
      const f = clubsFile(); f.aliases = f.aliases.map(re); write(FC, f);
    },
    async deleteClub(id) {
      const f = clubsFile(); f.clubs = f.clubs.filter(c => c.id !== id); f.aliases = f.aliases.filter(a => a.club_id !== id); write(FC, f);
      write(FM, (read(FM) || []).filter(x => x.club_id !== id)); write(FG, (read(FG) || []).filter(x => x.club_id !== id));
      const g = read(FGR) || {}; write(FGR, { groups: (g.groups || []).filter(x => x.club_id !== id), members: (g.members || []).filter(x => x.club_id !== id) });
    },
    // adhésions (cf. supabase-clubs.sql) ; field : club_id, user_id ou player_id
    async listMemberships(field, value) { return (read(FM) || []).filter(m => m[field] === value); },
    async saveMembership(m) { write(FM, (read(FM) || []).filter(x => x.id !== m.id).concat(m)); return m; },
    async deleteMembership(id) { write(FM, (read(FM) || []).filter(x => x.id !== id)); },
    // progression (trophées, points) ; field : club_id ou user_id
    async listProgress(field, value) { return (read(FG) || []).filter(m => m[field] === value); },
    async saveProgress(p) { write(FG, (read(FG) || []).filter(x => x.id !== p.id).concat(p)); return p; },
    async deleteProgress(id) { write(FG, (read(FG) || []).filter(x => x.id !== id)); },
    // groupes du club (entraînement, équipes) et leurs membres ; t : 'groups' ou 'members', field : club_id, user_id…
    async listGroupRows(t, field, value) { return ((read(FGR) || {})[t] || []).filter(x => x[field] === value); },
    async saveGroupRow(t, row) { const f = read(FGR) || {}; f[t] = (f[t] || []).filter(x => x.id !== row.id).concat(row); if (t === 'groups') f.members = f.members || []; write(FGR, f); return row; },
    async deleteGroupRow(t, id) { const f = read(FGR) || {}; f[t] = (f[t] || []).filter(x => x.id !== id); if (t === 'groups') { f.members = (f.members || []).filter(m => m.group_id !== id); f.attendance = (f.attendance || []).filter(m => m.group_id !== id); } write(FGR, f); },
    // appareils abonnés aux notifications (Web Push)
    async savePushSub(s) { write(FPS, (read(FPS) || []).filter(x => x.id !== s.id).concat(s)); },
    async listPushSubs(userId) { return (read(FPS) || []).filter(x => x.user_id === userId); },
    async listPushSubsOf(ids) { const set = new Set(ids); return (read(FPS) || []).filter(x => set.has(x.user_id)); },
    async deletePushSub(id) { write(FPS, (read(FPS) || []).filter(x => x.id !== id)); },
    // réglages propres au serveur (clés de signature des notifications…), jamais envoyés aux appareils
    // file de tâches (lib/taches.js)
    async tasksAdd(rows) {
      const f = path.join(dir, 'taches.json'), l = read(f) || [];
      rows.forEach(r => { if (r.dedupe_key && l.some(x => x.dedupe_key === r.dedupe_key)) return; l.push(Object.assign({ id: (l.reduce((m, x) => Math.max(m, x.id), 0)) + 1, status: 'pending', attempts: 0, locked_until: null }, r)); });
      write(f, l);
    },
    async tasksClaim(n, lockS) {
      const f = path.join(dir, 'taches.json'), l = read(f) || [], now = Date.now(), out = [];
      for (const t of l) {
        if (out.length >= n) break;
        if ((t.status === 'pending' && Date.parse(t.run_at) <= now) || (t.status === 'running' && Date.parse(t.locked_until) < now)) {
          t.status = 'running'; t.attempts++; t.locked_until = new Date(now + lockS * 1000).toISOString(); out.push(Object.assign({}, t));
        }
      }
      if (out.length) write(f, l);
      return out;
    },
    async tasksDone(ids) { const f = path.join(dir, 'taches.json'), l = read(f) || [], set = new Set(ids); l.forEach(t => { if (set.has(t.id)) { t.status = 'done'; t.payload = {}; t.done_at = new Date().toISOString(); } }); write(f, l); },
    async tasksFail(id, error, runAt, final) { const f = path.join(dir, 'taches.json'), l = read(f) || [], t = l.find(x => x.id === id); if (t) { t.status = final ? 'failed' : 'pending'; if (final) t.payload = {}; t.last_error = error; t.run_at = runAt; t.locked_until = null; write(f, l); } },
    async tasksPurge(before) { const f = path.join(dir, 'taches.json'), l = read(f) || []; write(f, l.filter(x => !(x.status === 'done' && Date.parse(x.done_at) < before))); },
    async tasksStats() { const out = {}; (read(path.join(dir, 'taches.json')) || []).forEach(x => { out[x.status] = (out[x.status] || 0) + 1; }); return out; },
    // formules et échelles d'un enseignant (lib/formules.js, lib/echelles.js)
    async getCoachSetting(owner, key) { return ((read(path.join(dir, 'reglages-coach.json')) || {})[owner + '/' + key]) || null; },
    async saveCoachSetting(owner, key, data) { const f = path.join(dir, 'reglages-coach.json'), all = read(f) || {}; all[owner + '/' + key] = data; write(f, all); },
    // les comptes qui ont ce réglage (par exemple les enseignants qui ont des formules)
    async listCoachOwners(key) { return Object.keys(read(path.join(dir, 'reglages-coach.json')) || {}).filter(k => k.endsWith('/' + key)).map(k => k.slice(0, -key.length - 1)); },
    async getSetting(key) { return ((read(path.join(dir, 'serveur.json')) || {})[key]) || null; },
    async saveSetting(key, data) { const f = path.join(dir, 'serveur.json'), all = read(f) || {}; all[key] = data; write(f, all); }
  };
  function clubsFile() { const f = read(FC) || {}; return { clubs: f.clubs || [], aliases: f.aliases || [] }; }
}

/* ---------------------------------------------------------------------
   Stockage Supabase (tables : users, tournaments, templates — cf. supabase.sql)
   --------------------------------------------------------------------- */
function supabaseStore(url, key) {
  // accepte « https://xxx.supabase.co » comme « https://xxx.supabase.co/rest/v1/ »
  const base = url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '') + '/rest/v1/';
  // clé « service_role » (ancien format, JWT) ou « secret key » (nouveau format sb_secret_…)
  const H = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) H.Authorization = 'Bearer ' + key;
  async function q(method, table, query, body, extra) {
    const r = await fetch(base + table + (query ? '?' + query : ''), { method, headers: Object.assign({}, H, extra || {}), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Supabase ${method} ${table} : ${r.status} ${await r.text()}`);
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }
  const one = rows => (rows && rows[0]) || null;
  // Supabase Storage (fichiers) : même clé secrète que la base
  const sbase = base.replace(/\/rest\/v1\/$/, '/storage/v1/'), BUCKET = 'sauvegardes';
  async function storage(method, p, body, extra, raw) {
    const h = Object.assign({}, H, extra || {});
    const r = await fetch(sbase + p, { method, headers: h, body: body == null ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)), signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`Supabase Storage ${method} ${p} : ${r.status} ${await r.text()}`);
    const txt = await r.text();
    return raw ? txt : (txt ? JSON.parse(txt) : null);
  }
  const upsert = (table, row) => q('POST', table, 'on_conflict=id', row, { Prefer: 'resolution=merge-duplicates,return=minimal' });
  const enc = encodeURIComponent, GT = { groups: 'club_groups', members: 'club_group_members', attendance: 'club_attendance' };
  // table entière, par pages de 1000 lignes
  const all = async (t, query) => { const out = []; for (let o = 0; ; o += 1000) { const rows = await q('GET', t, query, null, { Range: o + '-' + (o + 999) }); out.push(...rows); if (rows.length < 1000) return out; } };

  return {
    kind: 'supabase',
    async getUserByEmail(email) { return one(await q('GET', 'users', 'select=*&email=eq.' + enc(email))); },
    async getUser(id) { return one(await q('GET', 'users', 'select=*&id=eq.' + enc(id))); },
    async saveUser(u) { await upsert('users', u); return u; },
    async deleteUser(id) { await q('DELETE', 'users', 'id=eq.' + enc(id)); },
    async listUsers() { return q('GET', 'users', 'select=*'); },

    async listTournaments(owner) {
      const rows = await q('GET', 'tournaments', 'select=id,owner,key,pin,created_at,updated_at,summary&order=updated_at.desc&owner=eq.' + enc(owner));
      return rows.map(({ summary: s, ...meta }) => Object.assign(meta, s || {}));
    },
    async listShared(email) {
      const e = String(email || '').toLowerCase(); if (!e) return [];
      const rows = await q('GET', 'tournaments', 'select=id,owner,key,pin,created_at,updated_at,summary,adjoints&order=updated_at.desc&adjoints=cs.' + enc(JSON.stringify([e]))).catch(() => []);
      return rows.map(({ summary: s, ...meta }) => Object.assign(meta, s || {}));
    },
    async getTournament(id) { return one(await q('GET', 'tournaments', 'select=*&id=eq.' + enc(id))); },
    async saveTournament(t) { await upsert('tournaments', Object.assign({}, t, { summary: summary(t.state) })); return t; },
    async deleteTournament(id) { await q('DELETE', 'tournaments', 'id=eq.' + enc(id)); },
    async listAllTournaments() { return q('GET', 'tournaments', 'select=id,owner,created_at,updated_at,summary,club_id'); },

    // sauvegardes : export complet de toutes les tables, rangé dans un espace de stockage privé (bucket « sauvegardes »)
    async dumpAll() {
      const ORDER = { templates: 'owner', ram_members: 'club_id,user_id', ram_items: 'club_id,coll,id', club_aliases: 'key', coach_students: 'club_id,id', coach_groups: 'club_id,id', coach_sessions: 'club_id,id', coach_tombstones: 'club_id,coll,id', coach_settings: 'owner,key' };
      const all = async t => { const out = []; for (let o = 0; ; o += 1000) { const rows = await q('GET', t, 'select=*&order=' + (ORDER[t] || 'id').split(',').map(c => c + '.asc').join(','), null, { Range: o + '-' + (o + 999) }); out.push(...rows); if (rows.length < 1000) return out; } };
      const opt = t => all(t).catch(e => (/404|PGRST20|does not exist/.test(e.message) ? [] : Promise.reject(e)));
      // /Buvette (clubs, adhérents, publications…) : dans la même sauvegarde
      return { users: await all('users'), tournaments: await all('tournaments'), templates: await all('templates'), players: await opt('players'), participations: await opt('participations'),
        ram_clubs: await opt('ram_clubs'), ram_members: await opt('ram_members'), ram_items: await opt('ram_items'), coach_students: await opt('coach_students'), coach_groups: await opt('coach_groups'), coach_sessions: await opt('coach_sessions'), coach_tombstones: await opt('coach_tombstones'), coach_settings: await opt('coach_settings'), clubs: await opt('clubs'), club_aliases: await opt('club_aliases'), club_members: await opt('club_members'), member_progress: await opt('member_progress'), club_groups: await opt('club_groups'), club_group_members: await opt('club_group_members'), club_attendance: await opt('club_attendance') };
    },
    async putBackup(name, text) {
      await storage('POST', 'bucket', { id: BUCKET, name: BUCKET, public: false }).catch(e => { if (!/409|already exists|Duplicate/i.test(e.message)) throw e; });
      await storage('POST', 'object/' + BUCKET + '/' + safeName(name), text, { 'Content-Type': 'application/json', 'x-upsert': 'true' });
    },
    async listBackups() {
      const rows = await storage('POST', 'object/list/' + BUCKET, { prefix: '', limit: 500, sortBy: { column: 'name', order: 'desc' } }).catch(() => []);
      return (rows || []).filter(o => /\.json$/.test(o.name)).map(o => ({ name: o.name, size: (o.metadata && o.metadata.size) || 0 }));
    },
    async getBackup(name) { return storage('GET', 'object/' + BUCKET + '/' + safeName(name), null, {}, true).catch(() => null); },
    async deleteBackup(name) { await storage('DELETE', 'object/' + BUCKET, { prefixes: [safeName(name)] }); },

    async getAccount(owner) { const r = one(await q('GET', 'templates', 'select=data&owner=eq.' + enc(owner))); return accountShape(r && r.data); },
    // identités de tous les comptes (prénom, nom, titres de juge-arbitre…), sans le reste des données du compte
    async listIdentities() { return all('templates', 'select=owner,identity:data->identity&order=owner.asc'); },
    async saveAccount(owner, acc) { await q('POST', 'templates', 'on_conflict=owner', { owner, data: acc }, { Prefer: 'resolution=merge-duplicates,return=minimal' }); },
    async deleteAccount(owner) { await q('DELETE', 'templates', 'owner=eq.' + enc(owner)); await q('DELETE', 'coach_settings', 'owner=eq.' + enc(owner)); },

    // base de joueurs + participations (tables players, participations — cf. supabase-v2.sql)
    async searchPlayers(qs, limit) { return q('GET', 'players', 'select=*&order=last.asc&limit=' + (limit || 10) + '&search=ilike.' + enc('*' + normNom(qs).replace(/[*,()]/g, '') + '*')); },
    async getPlayer(id) { return one(await q('GET', 'players', 'select=*&id=eq.' + enc(id))); },
    async findPlayer(licence, nameKey) {
      if (licence) { const p = one(await q('GET', 'players', 'select=*&licence=eq.' + enc(licence))); if (p) return p; }
      return one(await q('GET', 'players', 'select=*&name_key=eq.' + enc(nameKey)));
    },
    async savePlayer(p) { playerKeys(p); await upsert('players', p); return p; },
    async deletePlayer(id) { await q('DELETE', 'participations', 'player_id=eq.' + enc(id)); await q('DELETE', 'players', 'id=eq.' + enc(id)); },
    async moveParticipations(from, to) { await q('PATCH', 'participations', 'player_id=eq.' + enc(from), { player_id: to }, { Prefer: 'return=minimal' }); },
    async listAllPlayers() { return all('players', 'select=*&order=id.asc'); },
    async addParticipations(rows) { if (rows.length) await q('POST', 'participations', '', rows, { Prefer: 'return=minimal' }); },
    async participationsBetween(from, to) { return all('participations', 'select=player_id,tournament_id,place,points,t_date&order=id.asc&t_date=gte.' + enc(from) + '&t_date=lte.' + enc(to)); },
    async deleteParticipationsForTournament(tid) { await q('DELETE', 'participations', 'tournament_id=eq.' + enc(tid)); },
    async participationsOf(field, value) { return q('GET', 'participations', 'select=*&' + field + '=eq.' + enc(value)); },
    async participationsOfPlayers(ids) { return ids.length ? q('GET', 'participations', 'select=*&player_id=in.(' + ids.map(enc).join(',') + ')') : []; },
    async getPlayers(ids) { return ids.length ? q('GET', 'players', 'select=*&id=in.(' + ids.map(enc).join(',') + ')') : []; },
    async playersWithAccountOfClub(clubId) { return q('GET', 'players', 'select=id,first,last,user_id&club_id=eq.' + enc(clubId) + '&user_id=not.is.null&limit=500'); },
    // RGPD : dates utiles pour supprimer les joueurs sans tournoi depuis 3 ans
    async playerActivity() {
      const all = async (t, sel) => { const out = []; for (let o = 0; ; o += 1000) { const rows = await q('GET', t, 'select=' + sel + '&order=id.asc', null, { Range: o + '-' + (o + 999) }); out.push(...rows); if (rows.length < 1000) return out; } };
      return { players: await all('players', 'id,created_at,user_id'), parts: await all('participations', 'player_id,closed_at') };
    },
    async setParticipationsClub(tid, clubId) { await q('PATCH', 'participations', 'tournament_id=eq.' + enc(tid), { club_id: clubId }, { Prefer: 'return=minimal' }); },

    // référentiel des clubs (tables clubs, club_aliases — cf. supabase-clubs.sql)
    async listClubs() { return all('clubs', 'select=*&order=id.asc'); },
    async listClubAliases() { return all('club_aliases', 'select=*&order=key.asc'); },
    async saveClub(c) { await upsert('clubs', c); return c; },
    async saveClubAlias(key, clubId) { await q('POST', 'club_aliases', 'on_conflict=key', { key, club_id: clubId }, { Prefer: 'resolution=merge-duplicates,return=minimal' }); },
    // fusion de deux clubs : tout ce qui pointe vers « from » passe à « to » ; adhésions, progression et groupes
    // (recalculés) disparaissent avec l'ancien club puis sont refaits
    async mergeClubRefs(from, to) {
      for (const t of ['users', 'players', 'tournaments', 'participations', 'club_aliases'])
        await q('PATCH', t, 'club_id=eq.' + enc(from), { club_id: to }, { Prefer: 'return=minimal' });
    },
    async deleteClub(id) { await q('DELETE', 'clubs', 'id=eq.' + enc(id)); },
    // adhésions (table club_members) ; field : club_id, user_id ou player_id
    async listMemberships(field, value) { return all('club_members', 'select=*&order=id.asc&' + field + '=eq.' + enc(value)); },
    async saveMembership(m) { await upsert('club_members', m); return m; },
    async deleteMembership(id) { await q('DELETE', 'club_members', 'id=eq.' + enc(id)); },
    // progression (table member_progress) ; field : club_id ou user_id
    async listProgress(field, value) { return all('member_progress', 'select=*&order=id.asc&' + field + '=eq.' + enc(value)); },
    async saveProgress(p) { await upsert('member_progress', p); return p; },
    async deleteProgress(id) { await q('DELETE', 'member_progress', 'id=eq.' + enc(id)); },
    // groupes du club (tables club_groups, club_group_members) ; t : 'groups' ou 'members'
    async listGroupRows(t, field, value) { return all(GT[t], 'select=*&order=id.asc&' + field + '=eq.' + enc(value)); },
    async saveGroupRow(t, row) { await upsert(GT[t], row); return row; },
    async deleteGroupRow(t, id) { await q('DELETE', GT[t], 'id=eq.' + enc(id)); },
    // appareils abonnés aux notifications (table push_subs)
    async savePushSub(s) { await upsert('push_subs', s); },
    async listPushSubs(userId) { return q('GET', 'push_subs', 'select=*&user_id=eq.' + enc(userId)); },
    async listPushSubsOf(ids) { return ids.length ? q('GET', 'push_subs', 'select=*&user_id=in.(' + ids.map(enc).join(',') + ')') : []; },
    async deletePushSub(id) { await q('DELETE', 'push_subs', 'id=eq.' + enc(id)); },
    // réglages propres au serveur (table server_settings, fermée à tout accès public)
    // file de tâches (lib/taches.js, supabase-taches.sql) : une tâche déjà connue (dedupe_key) est ignorée
    async tasksAdd(rows) { await q('POST', 'tasks', 'on_conflict=dedupe_key', rows, { Prefer: 'resolution=ignore-duplicates,return=minimal' }); },
    async tasksClaim(n, lockS) { return (await q('POST', 'rpc/tasks_claim', '', { p_limit: n, p_lock_seconds: lockS })) || []; },
    // le contenu d'une tâche faite (texte d'un e-mail, lien…) n'est pas gardé
    async tasksDone(ids) { await q('PATCH', 'tasks', 'id=in.(' + ids.map(enc).join(',') + ')', { status: 'done', payload: {}, done_at: new Date().toISOString(), locked_until: null }, { Prefer: 'return=minimal' }); },
    async tasksFail(id, error, runAt, final) { await q('PATCH', 'tasks', 'id=eq.' + enc(id), Object.assign({ status: final ? 'failed' : 'pending', last_error: error, run_at: runAt, locked_until: null }, final ? { payload: {} } : {}), { Prefer: 'return=minimal' }); },
    async tasksPurge(before) { await q('DELETE', 'tasks', 'status=eq.done&done_at=lt.' + enc(new Date(before).toISOString())); },
    async tasksStats() { const out = {}; for (const s of ['pending', 'running', 'failed', 'done']) { const r = await fetch(base + 'tasks?select=id&status=eq.' + s, { method: 'HEAD', headers: Object.assign({ Prefer: 'count=exact' }, H) }); out[s] = +String(r.headers.get('content-range') || '').split('/')[1] || 0; } return out; },
    // formules et échelles d'un enseignant : leur propre ligne, pour qu'une écriture sur le compte ne les écrase jamais
    async getCoachSetting(owner, key) { const r = one(await q('GET', 'coach_settings', 'select=data&owner=eq.' + enc(owner) + '&key=eq.' + enc(key))); return (r && r.data) || null; },
    async saveCoachSetting(owner, key, data) { await q('POST', 'coach_settings', 'on_conflict=owner,key', { owner, key, data, updated_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' }); },
    async listCoachOwners(key) { return ((await q('GET', 'coach_settings', 'select=owner&key=eq.' + enc(key))) || []).map(r => r.owner); },
    async getSetting(key) { const r = one(await q('GET', 'server_settings', 'select=data&key=eq.' + enc(key))); return (r && r.data) || null; },
    async saveSetting(key, data) { await q('POST', 'server_settings', 'on_conflict=key', { key, data, updated_at: Date.now() }, { Prefer: 'resolution=merge-duplicates,return=minimal' }); }
  };
}

/* nom de fichier de sauvegarde sûr (« padel-ja-2026-10-21.json ») */
function safeName(n) { return String(n).replace(/[^\w.-]/g, ''); }

/* texte normalisé pour la recherche (sans accents, minuscules) */
function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
/* nom d'une personne normalisé : en plus, traits d'union, apostrophes et points valent une espace
   (« TORRES-PURREY » = « Torres Purrey », « D'Almeida » = « d almeida ») ; une seule fiche par personne (07/12/2026) */
function normNom(s) { return norm(String(s || '').replace(/[-‐‑–—'’.]+/g, ' ')); }
const nameKey = (last, first) => normNom(last) + '|' + normNom(first);
/* clé du nom et texte de recherche recalculés à chaque enregistrement d'une fiche : toujours la même règle */
const playerKeys = p => Object.assign(p, { name_key: nameKey(p.last, p.first), search: normNom(`${p.last || ''} ${p.first || ''} ${p.licence || ''}`) });

/* données du compte : modèles + réglages (club, terrains, logo, partenaires).
   Anciennes données = simple liste de modèles. */
function accountShape(d) {
  if (Array.isArray(d)) return { templates: d, profile: null, identity: null, billing: null };
  // coachScales : échelles de niveaux de l'enseignant (/Dojo, lib/echelles.js) ; coachOffers : ses formules et tarifs (lib/formules.js)
  return { templates: (d && d.templates) || [], profile: (d && d.profile) || null, identity: (d && d.identity) || null, billing: (d && d.billing) || null, coachScales: (d && d.coachScales) || null, coachOffers: (d && d.coachOffers) || null };
}
function withAccountHelpers(st) {
  /* une écriture à la fois par compte : chacune relit le compte puis le réenregistre en entier. Deux écritures mêlées
     (les terrains mémorisés après un réglage, et un modèle enregistré au même moment) faisaient disparaître l'une des deux */
  const files = new Map();
  const modifier = (owner, fn) => {
    const p = (files.get(owner) || Promise.resolve()).catch(() => {}).then(async () => { const a = await st.getAccount(owner); fn(a); await st.saveAccount(owner, a); });
    files.set(owner, p);
    p.finally(() => { if (files.get(owner) === p) files.delete(owner); }).catch(() => {});
    return p;
  };
  st.getTemplates = async owner => (await st.getAccount(owner)).templates;
  st.saveTemplates = (owner, list) => modifier(owner, a => { a.templates = list; });
  st.getProfile = async owner => (await st.getAccount(owner)).profile;
  // prénom / nom séparés : rangés avec les données du compte (pas de colonne dédiée dans la table users)
  st.getIdentity = async owner => (await st.getAccount(owner)).identity;
  st.saveIdentity = (owner, identity) => modifier(owner, a => { a.identity = identity; });
  // abonnement : date de fin d'accès payée ({ until, source, at })
  st.getBilling = async owner => (await st.getAccount(owner)).billing;
  st.saveBilling = (owner, billing) => modifier(owner, a => { a.billing = billing; });
  st.saveProfile = (owner, profile) => modifier(owner, a => { a.profile = profile; });
  return st;
}

/* résumé affiché dans le tableau de bord, avec le type et le sport de chaque événement (filtres des listes) :
   type : tournoi (FFT), animation, interne ; sport : Padel ou Tennis */
function summary(state) {
  const base = summaryBase(state);
  if (!state) return base;
  const t = state.tournament || {};
  base.type = state.kind === 'animation' ? 'animation' : state.kind === 'interne' ? 'interne' : 'tournoi';
  base.sport = state.kind === 'interne' && state.int ? (state.int.sport === 'Tennis' ? 'Tennis' : 'Padel') : t.sport === 'Tennis' ? 'Tennis' : 'Padel';
  return base;
}
function summaryBase(state) {
  if (!state) return {};
  const t = state.tournament || {};
  // animation (americano…) : joueurs, manches et matchs joués
  if (state.kind === 'animation' && state.ani) {
    const ms = (state.ani.rounds || []).flatMap(r => r.matches || []);
    return { name: t.name, kind: 'animation', format: state.ani.format, example: false, category: t.category, gender: t.gender, dateStart: t.dateStart, dateEnd: t.dateEnd, startTime: t.startTime, endTime: t.endTime || '', club: t.club,
      players: (state.ani.players || []).length, rounds: (state.ani.rounds || []).length, pairs: 0, matches: ms.length, done: ms.filter(m => m.done).length,
      drawn: (state.ani.rounds || []).length > 0, closed: !!t.closed, closedAt: t.closedAt || null };
  }
  // tournoi interne : participants, matchs du tableau joués
  if (state.kind === 'interne' && state.int) {
    // tous les tableaux (tableaux successifs) ; un ancien tournoi n'en a qu'un, rangé dans « bracket »
    const tabs = (state.int.tabs && state.int.tabs.length) ? state.int.tabs : state.int.bracket ? [state.int.bracket] : [];
    const ms = (state.int.poules || []).flatMap(p => p.matches || []).concat(tabs.flatMap(x => x.rounds.flat())).filter(m => !m.bye);
    return { name: t.name, kind: 'interne', example: false, category: t.category, gender: state.int.sport, dateStart: t.dateStart, dateEnd: t.dateEnd, club: t.club,
      players: (state.int.players || []).length, pairs: 0, matches: ms.length, done: ms.filter(m => m.w && m.conf).length,
      drawn: tabs.length > 0 || (state.int.poules || []).length > 0, closed: !!t.closed, closedAt: t.closedAt || null };
  }
  const done = (state.matches || []).filter(m => m.status === 'done').length;
  return { name: t.name, example: !!t.example, category: t.category, gender: t.gender, dateStart: t.dateStart, dateEnd: t.dateEnd, startTime: t.startTime, endTime: t.endTime || '', club: t.club, maxPairs: t.maxPairs,
    pairs: (state.pairs || []).filter(p => !p.withdrawn).length, matches: (state.matches || []).length, done,
    drawn: !!(state.draw && state.draw.built), closed: !!t.closed, closedAt: t.closedAt || null };
}

function createStore(dataDir) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (url && key) return withAccountHelpers(supabaseStore(url, key));
  return withAccountHelpers(fileStore(dataDir));
}

module.exports = { createStore, summary, norm, normNom, nameKey };
