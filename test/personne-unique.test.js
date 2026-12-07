/* Une personne = une fiche (07/12/2026) : un joueur saisi dans /Pista « TORRES-PURREY », avec sa licence, et le compte
   « Pablo Torres Purrey » sont la même personne : les fiches sont réunies d'office (traits d'union ignorés), le tournoi
   suit le compte (profil /Buvette, fiche /Dojo) et la licence passe sur la fiche du compte.
   Deux homonymes sans compte ni licence ne sont pas réunis d'office : ils restent proposés à l'Administration. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { freePort, serverReady, until } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const { nameKey } = require('../lib/store.js');

test('clé du nom : traits d’union, apostrophes, accents et majuscules ignorés', () => {
  assert.equal(nameKey('TORRES-PURREY', 'Pablo'), nameKey('Torres Purrey', 'pablo'));
  assert.equal(nameKey("D'ALMEIDA", 'Jean-Marc'), nameKey('d almeida', 'Jean Marc'));
  assert.equal(nameKey('Bélier', 'Éloïse'), 'belier|eloise');
  assert.notEqual(nameKey('TORRES', 'Pablo'), nameKey('TORRES PURREY', 'Pablo'));
});

test('fiche saisie par le juge-arbitre et fiche du compte : réunies d’office avec le tournoi', async () => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'personne-unique-'));
  // fiches enregistrées avant la nouvelle règle (anciennes clés)
  fs.writeFileSync(path.join(DATA, 'joueurs.json'), JSON.stringify([
    { id: 'jpista', licence: '828570', last: 'TORRES-PURREY', first: 'Pablo', rank: '', name_key: 'torres-purrey|pablo', search: 'torres-purrey pablo 828570', created_by: 'ja', user_id: null, created_at: 1 },
    { id: 'jroux1', licence: '', last: 'ROUX', first: 'Lucie', rank: '', name_key: 'roux|lucie', search: 'roux lucie', created_by: 'ja', user_id: null, created_at: 2 },
    { id: 'jroux2', licence: '', last: 'ROUX', first: 'Lucie', rank: '', name_key: 'roux|lucie', search: 'roux lucie', created_by: 'ramclub', user_id: null, created_at: 3 }
  ]));
  fs.writeFileSync(path.join(DATA, 'participations.json'), JSON.stringify([
    { id: 'pa1', player_id: 'jpista', tournament_id: 't1', owner: 'uja', t_name: 'P100 Soirée', t_club: 'Club test', t_category: 'P100', t_date: '2026-12-04', place: 7, partner: 'BOULOGNE Hugo', n_pairs: 12, closed_at: 5 }
  ]));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, FUSIONS_DELAI_MS: '6000' });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' });
  const fiches = () => JSON.parse(fs.readFileSync(path.join(DATA, 'joueurs.json'), 'utf8'));
  try {
    const B = `http://127.0.0.1:${PORT}`;
    await serverReady(B);
    const r = await fetch(B + '/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'pablo@exemple.test', password: 'motdepasse1', first: 'Pablo', last: 'Torres Purrey' }) });
    assert.equal(r.status, 200);
    const H = { Cookie: [].concat(r.headers.getSetCookie()).map(c => c.split(';')[0]).filter(c => !/=$/.test(c)).join('; ') };
    const moi = () => fetch(B + '/api/me/player', { headers: H }).then(x => x.json());
    await until(() => !fiches().some(p => p.id === 'jpista'), { msg: 'la fiche du juge-arbitre n’a jamais été réunie à celle du compte', timeout: 30000 });
    const pablo = fiches().filter(p => /torres/i.test(p.last));
    assert.equal(pablo.length, 1, 'une seule fiche pour Pablo');
    assert.ok(pablo[0].user_id, 'c’est celle du compte');
    assert.equal(pablo[0].licence, '828570', 'la licence saisie par le juge-arbitre passe sur la fiche du compte');
    const m = await moi();
    assert.equal(m.linked && m.linked.id, pablo[0].id);
    assert.deepEqual(m.linked.history.map(h => h.tournament), ['P100 Soirée'], 'le tournoi suit le compte');
    // homonymes sans compte ni licence : jamais réunis d'office
    assert.equal(fiches().filter(p => p.last === 'ROUX').length, 2);
    assert.ok(fs.readdirSync(path.join(DATA, 'sauvegardes')).some(f => /^reconciliation-/.test(f)), 'sauvegarde faite avant la fusion');
  } finally { srv.kill(); }
});
