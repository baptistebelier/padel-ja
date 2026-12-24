/* Bascule vers les applis réécrites (lib/bascule.js) : les adresses habituelles ouvrent les nouvelles, le retour marche.
   Tout passe par le compte invité de la démonstration. */
const test = require('node:test');
const assert = require('node:assert');
const { freePort, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const B = require('../lib/bascule.js');

test('bascule : le choix de version, en bref', () => {
  assert.equal(B.anciennes({ headers: {} }, {}), false);
  assert.equal(B.anciennes({ headers: {} }, { ANCIENNES_APPLIS: '1' }), true);
  assert.equal(B.anciennes({ headers: { cookie: 'a=1; ram_ancien=1' } }, {}), true);
  assert.equal(B.anciennes({ headers: { cookie: 'xram_ancien=1' } }, {}), false);
  assert.equal(B.versPista('/dashboard'), '/club/pista.html');
  assert.equal(B.versPista('/constructor'), '');
  assert.match(B.cookie({ headers: { 'x-forwarded-proto': 'https' } }, true), /HttpOnly.*Secure/);
});

const lancer = async (plus = {}) => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'basc-'));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY', 'ANCIENNES_APPLIS'].forEach(k => delete env[k]);
  Object.assign(env, plus);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'ignore' }), base = `http://127.0.0.1:${PORT}`;
  await serverReady(base);
  const va = (p, headers = {}) => fetch(base + p, { redirect: 'manual', headers });
  const demo = await va('/demo'), Cookie = demo.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  return { srv, va, Cookie, tid: demo.headers.get('location').split('/').pop() };
};

test('bascule : adresses de /Pista et de /Dojo, retour par appareil', async () => {
  const { srv, va, Cookie, tid } = await lancer();
  try {
    const vers = async (p, c = Cookie) => (await va(p, { Cookie: c })).headers.get('location');
    assert.equal(await vers('/dashboard'), '/club/pista.html');
    assert.equal(await vers('/calendrier'), '/club/pista.html#/calendrier');
    assert.equal(await vers('/profil'), '/club/pista.html#/reglages');
    assert.equal(await vers('/t/' + tid), '/club/pista.html#/tournoi/' + tid);
    assert.equal((await va('/t/' + tid + '/tv')).status, 200, 'l’écran TV ne bouge pas');
    assert.equal(await vers('/dashboard', ''), '/connexion?retour=/dashboard', 'sans compte : la connexion');
    assert.equal((await va('/coach/')).headers.get('x-club-page'), 'dojo');
    // l'ancienne version sur cet appareil, 24 h
    const a = await va('/ancienne', { Cookie });
    assert.equal(a.headers.get('location'), '/dashboard');
    const c = a.headers.getSetCookie()[0];
    assert.match(c, /Max-Age=86400/);
    const avec = Cookie + '; ' + c.split(';')[0];
    assert.equal((await va('/dashboard', { Cookie: avec })).status, 200);
    assert.equal((await va('/t/' + tid, { Cookie: avec })).status, 200);
    assert.equal((await va('/coach/', { Cookie: avec })).headers.get('x-club-page'), 'appli');
    assert.match((await va('/nouvelle', { Cookie: avec })).headers.getSetCookie()[0], /Max-Age=0/);
    // /Buvette : ses adresses, celles des applis déjà installées, et l'ancienne pour 24 h
    const BV = { 'X-Forwarded-Host': 'buvette.riseandmove.fr' }, page = async (p, h) => (await va(p, h)).headers.get('x-club-page');
    for (const p of ['/demo', '/index.html', '/buvette.html']) assert.equal(await page(p, BV), 'buvette', p);
    assert.equal(await page('/', BV), null, 'sans compte : la présentation');
    assert.equal(await page('/club/demo', {}), 'buvette');
    const av = await va('/ancienne', BV);
    assert.equal(av.headers.get('location'), '/');
    const vieux = { ...BV, Cookie: av.headers.getSetCookie()[0].split(';')[0] };
    assert.equal(await page('/demo', vieux), 'appli');
    assert.equal((await va('/nouvelle', vieux)).headers.get('location'), '/');
    assert.equal((await va('/club/ancienne?app=buvette')).headers.get('location'), '/club/');
  } finally {
    srv.kill();
  }
});

test('bascule : ANCIENNES_APPLIS=1 rouvre les anciennes pour tout le monde', async () => {
  const { srv, va, Cookie, tid } = await lancer({ ANCIENNES_APPLIS: '1' });
  try {
    assert.equal((await va('/dashboard', { Cookie })).status, 200);
    assert.equal((await va('/t/' + tid, { Cookie })).status, 200);
    assert.equal((await va('/coach/')).headers.get('x-club-page'), 'appli');
    assert.equal((await va('/club/demo')).headers.get('x-club-page'), 'appli');
  } finally {
    srv.kill();
  }
});
