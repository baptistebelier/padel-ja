/* « Annuler » du bandeau de 5 s (lot V4, 15/12/2026) : il défait exactement son action ; si une autre action est passée
   entre-temps, le serveur refuse (409) au lieu de défaire la mauvaise. Le bouton « Annuler la dernière action » (sans
   numéro d'état) défait toujours la dernière. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { freePort, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

test('annuler une action précise : refus si une autre est passée entre-temps', async () => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'annuler-'));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' });
  try {
    const B = `http://127.0.0.1:${PORT}`;
    await serverReady(B);
    const r = await fetch(B + '/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'ja@exemple.test', password: 'motdepasse1', first: 'Jules', last: 'Test', club: 'TC Annuler' }) });
    const H = { 'Content-Type': 'application/json', Cookie: [].concat(r.headers.getSetCookie()).map(c => c.split(';')[0]).filter(c => !/=$/.test(c)).join('; ') };
    const ja = (p, body) => fetch(B + p, { method: 'POST', headers: H, body: body === undefined ? undefined : JSON.stringify(body) }).then(async x => Object.assign(await x.json().catch(() => ({})), { status: x.status }));
    const lire = p => fetch(B + p, { headers: H }).then(x => x.json());
    const { id: tid } = await ja('/api/tournaments', { name: 'Tournoi annuler' });
    const terrains = async () => (await lire(`/api/t/${tid}/export`)).courts.length;
    const n0 = await terrains();
    const a1 = await ja(`/api/t/${tid}/action`, { type: 'court/add', payload: {} });
    const a2 = await ja(`/api/t/${tid}/action`, { type: 'court/add', payload: {} });
    assert.ok(a1.rev && a2.rev > a1.rev, JSON.stringify([a1, a2]));
    // le bandeau de la première action arrive trop tard : refusé, rien n'est défait
    const trop = await ja(`/api/t/${tid}/undo`, { rev: a1.rev });
    assert.equal(trop.status, 409);
    assert.equal(await terrains(), n0 + 2);
    // celui de la dernière : accepté
    const bon = await ja(`/api/t/${tid}/undo`, { rev: a2.rev });
    assert.equal(bon.status, 200);
    assert.equal(await terrains(), n0 + 1);
    // le bouton « Annuler la dernière action » : sans numéro, toujours accepté
    const libre = await ja(`/api/t/${tid}/undo`);
    assert.equal(libre.status, 200);
    assert.equal(await terrains(), n0);
  } finally {
    srv.kill();
  }
});
