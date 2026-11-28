/* /Pista — Profil : relier un agenda Google à part pour ses tournois et animations (lib/google-agenda.js, canal pista).
   Même principe que /Dojo : on partage l'agenda avec le compte de service de /RAM et on colle son identifiant. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const msg = (t, ok) => { const m = $('#gaMsg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'err'); } };
  const api = (method, body) => fetch('/api/pista/google-agenda', { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
    .then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || 'Erreur'); return j; }));
  function peindre(e) {
    const b = $('#gaBody'); if (!b) return;
    if (e.invite) { const c = $('#gaCard'); if (c) c.hidden = true; return; }
    if (!e.dispo) { b.innerHTML = '<p class="muted small">L’envoi vers Google Agenda n’est pas encore activé sur /RAM.</p>'; return; }
    if (e.cal) {
      b.innerHTML = `<dl class="dl"><dt>Agenda relié</dt><dd>${esc(e.cal)}</dd><dt>Événements à venir</dt><dd>${e.evenements}</dd>${e.at ? `<dt>Dernière mise à jour</dt><dd>${esc(new Date(e.at).toLocaleString('fr-FR'))}</dd>` : ''}</dl>${e.erreur ? `<p class="msg err">${esc(e.erreur)} : nouvel essai automatique.</p>` : ''}<button class="btn ghost sm" type="button" id="gaOff">Délier cet agenda</button>`;
      $('#gaOff').onclick = () => api('DELETE').then(x => { peindre(x); msg('Agenda délié : ses tournois à venir y ont été retirés.', true); }).catch(x => msg(x.message));
      return;
    }
    b.innerHTML = `<ol class="small" style="padding-left:18px;margin:0 0 12px"><li>Dans Google Agenda, créez un agenda (par exemple « Tournois »).</li><li>Partagez-le avec <b>${esc(e.compte)}</b>, droit « Apporter des modifications aux événements ».</li><li>Copiez son identifiant (Paramètres de l’agenda › Intégrer l’agenda) et collez-le ici.</li></ol><form class="form2" id="gaForm"><label class="span2">Identifiant de l’agenda<input id="gaCal" placeholder="…@group.calendar.google.com" autocomplete="off" required></label><div class="span2"><button class="btn primary">Relier cet agenda</button></div></form>`;
    $('#gaForm').onsubmit = ev => {
      ev.preventDefault();
      msg('Essai d’écriture…', true);
      api('POST', { cal: $('#gaCal').value }).then(x => { peindre(x); msg('Agenda relié : vos tournois y arrivent.', true); }).catch(x => msg(x.message));
    };
  }
  function lancer() {
    if (!$('#gaCard')) return;
    api('GET').then(peindre).catch(() => { const c = $('#gaCard'); if (c) c.hidden = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer);
  else lancer();
})();
