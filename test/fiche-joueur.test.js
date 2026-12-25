/* Fiche joueur des comptes /RAM : créée à l'inscription, elle suit le profil (nom, licence, classement padel) */
const test = require('node:test');
const assert = require('node:assert');
const { freePort, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

test('compte /RAM : une fiche joueur par compte, qui suit le profil', async () => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'fiche-joueur-'));
  // une fiche saisie par un juge-arbitre, avec une licence, à personne
  fs.writeFileSync(path.join(DATA, 'joueurs.json'), JSON.stringify([{ id: 'jref', licence: 'A123456', birth_year: 1990, created_at: 1764590400000, last: 'MARTIN', first: 'Paul', rank: '300', name_key: 'martin|paul', search: 'martin paul a123456', created_by: 'ja', user_id: null }]));
  // les fusions automatiques (lancées après chaque inscription) sont testées ailleurs : ici, la fiche telle que l'inscription la crée
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, FUSIONS_INSCRIPTION_MS: '3600000' });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' });
  const players = () => JSON.parse(fs.readFileSync(path.join(DATA, 'joueurs.json'), 'utf8'));
  try {
    const B = `http://127.0.0.1:${PORT}`;
    await serverReady(B);
    const signup = async email => {
      const r = await fetch(B + '/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'motdepasse1', first: 'Paul', last: 'Martin' }) });
      assert.equal(r.status, 200);
      const cookie = [].concat(r.headers.getSetCookie()).map(c => c.split(';')[0]).filter(c => !/=$/.test(c)).join('; ');
      const H = { 'Content-Type': 'application/json', Cookie: cookie };
      return (p, body) => fetch(B + p, body ? { method: 'POST', headers: H, body: JSON.stringify(body) } : { headers: H }).then(x => x.json().then(j => Object.assign(j, { status: x.status })));
    };
    const a = await signup('a@exemple.test'), b = await signup('b@exemple.test');
    // homonymes : chacun sa fiche, la fiche du juge-arbitre leur est seulement proposée
    const fa = (await a('/api/me/player')).linked, fb = (await b('/api/me/player')).linked;
    assert.ok(fa && fb && fa.id !== fb.id && fa.id !== 'jref');
    assert.deepEqual((await a('/api/me/player')).candidates.map(p => p.id), ['jref']);
    // de quoi se reconnaître, sans donner la licence entière ni l'année de naissance d'un homonyme
    const [c] = (await a('/api/me/player')).candidates;
    assert.deepEqual([c.first, c.last, c.licence, c.rank, c.birthYear, c.since, c.history], ['Paul', 'MARTIN', '… 456', '300', undefined, 1764590400000, []]);
    // changer son nom puis son classement met la fiche à jour
    await a('/api/me', { first: 'Paulo', last: 'Martini' });
    await a('/api/me/player', { rank: '152' });
    const pa = players().find(p => p.id === fa.id);
    assert.equal(pa.last, 'MARTINI'); assert.equal(pa.first, 'Paulo'); assert.equal(pa.rank, '152'); assert.equal(pa.name_key, 'martini|paulo');
    // sa licence est celle de la fiche du juge-arbitre : le compte la reprend, sa fiche vide disparaît
    await b('/api/me/player', { licence: 'a123456' });
    assert.equal((await b('/api/me/player')).linked.id, 'jref');
    assert.equal(players().find(p => p.id === fb.id), undefined);
    // une fiche n'appartient qu'à un compte
    assert.equal((await a('/api/me/player', { player: 'jref' })).status, 409);
    // « Est-ce toi ? » se termine : après « oui », mon ancienne fiche est réunie à la nouvelle, jamais proposée à son tour
    const ligne = (id, licence = '') => ({ id, licence, created_at: 1764590400000, last: 'MARTINI', first: 'Paulo', rank: '', name_key: 'martini|paulo', search: 'martini paulo ' + licence.toLowerCase(), created_by: 'ramclub', user_id: null });
    fs.writeFileSync(path.join(DATA, 'joueurs.json'), JSON.stringify(players().map(p => (p.id === fa.id ? { ...p, created_by: 'ja' } : p)).concat(ligne('jx'), ligne('jy'), ligne('jz'))));
    fs.writeFileSync(path.join(DATA, 'participations.json'), JSON.stringify([{ id: 'r1', player_id: fa.id, tournament_id: 't1', t_name: 'P100', place: 2 }]));
    const oui = await a('/api/me/player', { player: 'jx' });
    assert.equal(oui.linked.id, 'jx');
    assert.deepEqual(oui.linked.history.map(x => x.tournament), ['P100'], 'mes résultats suivent');
    assert.equal(oui.linked.rank, '152', 'mon classement aussi');
    assert.deepEqual(oui.candidates.map(p => p.id).sort(), ['jy', 'jz']);
    assert.equal(players().find(p => p.id === fa.id), undefined);
    // « ce n'est pas moi » est retenu, même après un autre réglage du profil
    await a('/api/me/player', { dismiss: 'jy' });
    await a('/api/me/player', { rank: '140' });
    assert.deepEqual((await a('/api/me/player')).candidates.map(p => p.id), ['jz']);
    // une fiche d'une autre licence que la mienne : un homonyme, elle n'est pas proposée
    fs.writeFileSync(path.join(DATA, 'joueurs.json'), JSON.stringify(players().map(p => (p.id === 'jz' ? ligne('jz', 'Z999999') : p))));
    await a('/api/me/player', { licence: 'B777777' });
    assert.deepEqual((await a('/api/me/player')).candidates, []);
  } finally { srv.kill(); }
});
