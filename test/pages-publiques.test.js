/* Pages publiques réécrites (présentations, connexion, réservation) : servies aux adresses habituelles, fichiers trouvés sur chaque
   domaine, anciennes pages toujours là pour le retour (ANCIENNES_APPLIS=1). */
const test = require('node:test');
const assert = require('node:assert');
const { freePort, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const lancer = async (plus = {}) => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pub-'));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY', 'ANCIENNES_APPLIS', 'NOMS_OFFICIELS'].forEach(k => delete env[k]);
  Object.assign(env, plus);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'ignore' }), base = `http://127.0.0.1:${PORT}`;
  await serverReady(base);
  return { srv, va: (p, host) => fetch(base + p, { redirect: 'manual', headers: host ? { 'X-Forwarded-Host': host } : {} }) };
};
const DOJO = 'dojo.riseandmove.fr', PISTA = 'pista.riseandmove.fr', BUVETTE = 'buvette.riseandmove.fr';

test('pages publiques : la bonne page, à la bonne adresse, avec tous ses fichiers', async () => {
  const { srv, va } = await lancer();
  try {
    const CAS = [
      [PISTA, '/', 'accueil/accueil.css', 'pista'], [DOJO, '/', 'accueil/accueil.css', 'dojo'], [DOJO, '/presentation', 'accueil/accueil.css', 'dojo'],
      [BUVETTE, '/', 'accueil/buvette.css', 'buvette'], [BUVETTE, '/presentation', 'accueil/buvette.css', 'buvette'],
      ...['/connexion', '/inscription', '/mot-de-passe-oublie', '/reinitialiser?t=x'].flatMap(p => [[PISTA, p, 'acces/acces.js', 'pista'], [DOJO, p, 'acces/acces.js', 'dojo'], [BUVETTE, p, 'acces/acces.js', 'buvette']]),
      [PISTA, '/reinitialiser?t=x&retour=%2Fr%2Fc1%2Fk1', 'acces/acces.js', 'dojo'],
      ...['/r/c1/k1', '/r/annuler?c=c1&id=1&t=x', '/reservation/sarah', '/reservation/sarah/mon-club'].flatMap(p => [[PISTA, p, 'reserver/reserver.js', 'dojo'], [DOJO, p, 'reserver/reserver.js', 'dojo']])
    ];
    const vus = new Set();
    for (const [host, p, marque, app] of CAS) {
      const r = await va(p, host), html = await r.text();
      assert.equal(r.status, 200, host + p);
      assert.ok(html.includes((host !== PISTA ? '"/' : '"/club/') + marque), `${host}${p} : ${marque}`);
      assert.match(html, new RegExp(`<html[^>]* data-app="${app}"`), host + p);
      assert.ok(r.headers.get('content-security-policy'), 'règle de contenu');
      for (const [, u] of html.matchAll(/ (?:href|src)="(\/[^"#?]+\.[a-z0-9]+)"/g)) vus.add(host + '|' + u);
    }
    for (const x of vus) {
      const [host, u] = x.split('|'), r = await va(u, host);
      assert.equal(r.status, 200, host + u);
      await r.arrayBuffer();
    }
    assert.ok(vus.size > 20, 'fichiers vérifiés : ' + vus.size);
  } finally { srv.kill(); }
});

test('pages publiques : ANCIENNES_APPLIS=1 rend les anciennes', async () => {
  const { srv, va } = await lancer({ ANCIENNES_APPLIS: '1' });
  try {
    for (const [host, p] of [[PISTA, '/'], [DOJO, '/presentation'], [BUVETTE, '/'], [BUVETTE, '/presentation'], [PISTA, '/connexion'], [DOJO, '/connexion'], [PISTA, '/r/c1/k1']]) {
      const r = await va(p, host), html = await r.text();
      assert.equal(r.status, 200, host + p);
      assert.doesNotMatch(html, /accueil\/(accueil|buvette)\.css|acces\/acces\.js|reserver\/reserver\.js/, host + p);
    }
  } finally { srv.kill(); }
});
