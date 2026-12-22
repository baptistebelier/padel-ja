/* Offre gratuite de /Pista : elle s'ouvre à la première visite de la nouvelle page, et la place
   se libère dès que le tournoi est supprimé (elle restait prise une minute) */
const test = require('node:test');
const assert = require('node:assert');
const { freePort, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

test('offre gratuite : ouverte par la nouvelle /Pista, libérée à la suppression', async () => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' });
  try {
    const B = `http://127.0.0.1:${PORT}`;
    await serverReady(B);
    const r = await fetch(B + '/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'joueuse@exemple.test', password: 'motdepasse1', first: 'Lou', last: 'Essai', appli: 'buvette' }) });
    const Cookie = [].concat(r.headers.getSetCookie()).map(c => c.split(';')[0]).filter(c => !/=$/.test(c)).join('; ');
    const H = { 'Content-Type': 'application/json', Cookie };
    const creer = name => fetch(B + '/api/tournaments', { method: 'POST', headers: H, body: JSON.stringify({ name }) });

    assert.equal((await creer('Trop tôt')).status, 402, 'jamais venue sur /Pista : pas d’offre');
    assert.equal((await fetch(B + '/club/pista.html', { headers: { Cookie } })).status, 200);
    const un = await creer('Premier');
    assert.equal(un.status, 200, 'la première visite ouvre l’offre gratuite');
    const { id } = await un.json();

    const deux = await creer('Deuxième');
    assert.equal(deux.status, 402);
    const refus = await deux.json();
    assert.ok(refus.error && refus.access.shop, 'le refus s’explique et dit où changer d’offre');

    assert.equal((await fetch(B + '/api/tournaments/' + id, { method: 'DELETE', headers: { Cookie } })).status, 200);
    assert.equal((await creer('Après suppression')).status, 200, 'la place est libre tout de suite');
  } finally {
    srv.kill();
  }
});
