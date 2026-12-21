/* Contrôle de santé et en-têtes de sécurité : un vrai serveur sur des données temporaires (guide, règles 6, 13 et 30) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { freePort } = require('./helpers');

let PORT, srv;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'padelja-sante-'));

test.before(async () => {
  PORT = await freePort();
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY', 'SHOPIFY_WEBHOOK_SECRET', 'CALENDLY_TOKEN'].forEach(k => delete env[k]);
  srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' });
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/health`); return; } catch (e) { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('serveur de test non démarré');
});
test.after(() => { srv && srv.kill(); });

test('/health : OK quand le serveur et la base répondent, jamais gardé en cache, aucune donnée', async () => {
  const r = await fetch(`http://127.0.0.1:${PORT}/health`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.base, 'ok');
  assert.deepEqual(Object.keys(j).sort(), ['base', 'ms', 'ok']);
});

test('HTTPS strict seulement derrière le proxy HTTPS, jamais en local', async () => {
  const local = await fetch(`http://127.0.0.1:${PORT}/health`);
  assert.equal(local.headers.get('strict-transport-security'), null);
  const https = await fetch(`http://127.0.0.1:${PORT}/health`, { headers: { 'X-Forwarded-Proto': 'https' } });
  assert.match(https.headers.get('strict-transport-security') || '', /max-age=31536000/);
  assert.equal(https.headers.get('x-content-type-options'), 'nosniff');
});
