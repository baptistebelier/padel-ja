/* Programmation en agenda : un match posé à une heure ne commence pas avant, la programmation automatique efface l'heure */
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../public/js/engine.js');
const { demoTournament } = require('./helpers.js');

test('heure posée sur l’agenda : arrondie à 5 min, respectée par les horaires, effacée par la programmation automatique', () => {
  const T = demoTournament({ fields: { dateStart: '2030-06-01', startTime: '09:00' } });
  if (!T.matches.some(m => m.court)) E.reduce(T, { type: 'schedule/auto' });
  const m = T.matches.find(x => x.court && !x.srcA && !x.srcB) || T.matches.find(x => x.court);
  const at = new Date('2030-06-01T15:32:00').getTime();
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: m.court, index: 99, at } });
  assert.equal(m.notBefore, new Date('2030-06-01T15:30:00').getTime(), 'arrondi au pas de 5 min');
  const tl = E.timeline(T);
  assert.ok(tl[m.id].start >= m.notBefore, 'ne commence pas avant l’heure posée');
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: m.court, index: 0, at: null } });
  assert.equal(m.notBefore, null, 'heure enlevée');
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: m.court, index: 0, at } });
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: null } });
  assert.equal(m.notBefore, null, 'retiré de l’agenda : plus d’heure');
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: T.courts[0].id, index: 0, at } });
  E.reduce(T, { type: 'schedule/auto' });
  assert.ok(T.matches.every(x => !x.notBefore), 'programmation automatique : heures effacées');
});

test('déplacement libre : un match posé sur une place libre commence exactement à l’heure posée, le terrain occupé repousse', () => {
  const T = demoTournament({ fields: { dateStart: '2030-06-01', startTime: '09:00' } });
  if (!T.matches.some(m => m.court)) E.reduce(T, { type: 'schedule/auto' });
  // un match sans dépendance, posé tard sur un terrain : il y est exactement, même loin après le précédent
  const m = T.matches.find(x => x.court && !(x.srcA && (x.srcA.from || x.srcA.poule)) && !(x.srcB && (x.srcB.from || x.srcB.poule)));
  const tard = new Date('2030-06-01T20:00:00').getTime();
  E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: m.court, index: 99, at: tard } });
  assert.equal(E.timeline(T)[m.id].start, tard, 'commence à l’heure posée');
  // posé à l'heure où un autre match occupe déjà le terrain : il passe juste après, jamais par-dessus
  const autre = T.matches.find(x => x.court === m.court && x.id !== m.id);
  if (autre) {
    const tl = E.timeline(T), pendant = tl[autre.id].start + 5 * 60000;
    E.reduce(T, { type: 'schedule/move', payload: { id: m.id, court: m.court, index: T.matches.filter(x => x.court === m.court && x.id !== m.id && tl[x.id].start < pendant).length, at: pendant } });
    const t2 = E.timeline(T);
    assert.ok(t2[m.id].start >= t2[autre.id].end, 'jamais deux matchs en même temps sur un terrain');
  }
});
