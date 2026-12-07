'use strict';
/* Un tournoi /Pista publié sur /Buvette ne se supprime pas depuis le club, et une publication effacée
   (ancienne version de l'appli) est recréée au démarrage du serveur, même si le tournoi est clôturé. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { freePort, until, serverReady } = require('./helpers');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

test('tournoi clôturé : sa publication /Buvette ne se supprime pas et revient au démarrage', async () => {
  const PORT = await freePort(), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'tr-efface-'));
  const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, RATTRAPAGE_DELAI_MS: '300' });
  ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'BREVO_API_KEY', 'RESEND_API_KEY'].forEach(k => delete env[k]);
  const B = `http://127.0.0.1:${PORT}`;
  const lancer = async () => { const s = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: 'pipe' }); await serverReady(B); return s; };
  let srv = await lancer();
  try {
    const login = async (email, first, club, inscr) => {
      const r = await fetch(B + (inscr ? '/api/auth/signup' : '/api/auth/login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'motdepasse1', first, last: 'Test', club }) });
      const cookie = [].concat(r.headers.getSetCookie()).map(c => c.split(';')[0]).filter(c => !/=$/.test(c)).join('; ');
      const H = { 'Content-Type': 'application/json', Cookie: cookie };
      return (p, body) => fetch(B + p, body ? { method: 'POST', headers: H, body: JSON.stringify(body) } : { headers: H }).then(async x => Object.assign(await x.json().catch(() => ({})), { status: x.status }));
    };
    let bur = await login('b@exemple.test', 'Bea', 'TC Test', true);
    const space = await bur('/api/ram/clubs', { name: 'TC Test', short: 'TCT' });
    const { id: tid } = await bur('/api/tournaments', { name: 'P100 Soirée' });
    await bur(`/api/t/${tid}/action`, { type: 'tournament/update', payload: { club: 'TC Test', dateStart: new Date().toISOString().slice(0, 10), category: 'P100', regMode: 'ext' } });
    const post = async () => (await bur(`/api/ram/c/${space.id}/sync?since=0`)).items.find(i => i.coll === 'post' && i.id === 'ja-' + tid);
    await until(async () => { const p = await post(); return p && !p.del && p.data; }, { msg: 'tournoi jamais publié' });

    // le bureau ne peut pas le supprimer depuis /Buvette
    await bur(`/api/ram/c/${space.id}/ops`, { ops: [{ coll: 'post', id: 'ja-' + tid, op: 'del' }] });
    const p = await post();
    assert.ok(p && !p.del && p.data, 'la publication du tournoi a été supprimée depuis le club');

    // tournoi clôturé ; sa publication effacée à la main (comme par l'ancienne version de l'appli), serveur arrêté
    await bur(`/api/tournaments/${tid}/close`, {});
    await new Promise(r => setTimeout(r, 2500));
    srv.kill(); await new Promise(r => srv.once('exit', r));
    const f = path.join(DATA, 'ramclub', 'items-' + space.id.replace(/[^\w-]/g, '') + '.json');
    const rows = JSON.parse(fs.readFileSync(f, 'utf8'));
    const row = rows.find(r => r.coll === 'post' && r.id === 'ja-' + tid);
    assert.ok(row, 'publication introuvable dans le fichier du club');
    Object.assign(row, { deleted: true, data: null, rev: (row.rev || 0) + 1 });
    fs.writeFileSync(f, JSON.stringify(rows));

    // au redémarrage, la publication revient
    srv = await lancer();
    bur = await login('b@exemple.test', 'Bea', 'TC Test', false);
    const back = await until(async () => { const x = await post(); return x && !x.del && x.data && x; }, { msg: 'publication du tournoi jamais recréée au démarrage' });
    assert.equal(back.data.kind, 'jatour');
    assert.equal(back.data.title, 'P100 Soirée');
  } finally { srv.kill(); }
});
