/* /Pista — Profil : relier un agenda Google à part pour ses tournois et animations (lib/google-agenda.js, canal pista).
   Même parcours que /Dojo (club/coach/6-groupes.js, coGoogleSheet) : dans la page, une phrase et un bouton
   « Envoyer en temps réel » ; le bouton ouvre un panneau avec les trois étapes, l'adresse du compte /RAM à copier
   et l'ID de l'agenda à coller. Une fois relié, le même panneau montre l'agenda, les événements à venir et « Retirer ». */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pic = d => `<svg class="pic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const CAL = '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>', COPIE = '<rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/>', X = '<path d="M6 6l12 12M18 6L6 18"/>';
  const msg = (t, ok) => { const m = $('#gaMsg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'err'); } };
  const api = (method, body) => fetch('/api/pista/google-agenda', { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
    .then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || 'Erreur'); return j; }));
  let etat = null;

  // panneau : au téléphone il remonte du bas (règle commune des fenêtres /Pista), au centre sur ordinateur
  let fen = null;
  function ouvrir(html) {
    if (!fen) {
      fen = document.createElement('div'); fen.className = 'modal ps-gafen'; fen.hidden = true;
      fen.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="gaTitre"></div>';
      fen.addEventListener('click', e => { if (e.target === fen) fermer(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && fen && !fen.hidden) fermer(); });
      document.body.appendChild(fen);
    }
    fen.firstChild.innerHTML = `<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px"><h3 id="gaTitre" style="margin:0">Google Agenda en temps réel</h3><button class="ghost sq" type="button" data-ga="fermer" aria-label="Fermer">${pic(X)}</button></div><p class="msg" id="gaPMsg"></p>` + html;
    fen.hidden = false;
    fen.querySelector('[data-ga="fermer"]').onclick = fermer;
  }
  function fermer() { if (fen) fen.hidden = true; }
  const pmsg = (t, ok) => { const m = $('#gaPMsg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'err'); } };

  function panneau() {
    const e = etat || {};
    if (!e.dispo) return ouvrir('<p class="muted small">Cet envoi n’est pas encore activé sur /RAM.</p>');
    if (e.cal) {
      ouvrir(`<p><b>Agenda relié</b></p><p class="muted small" style="word-break:break-all">${esc(e.cal)}</p><p class="muted small">${e.evenements} événement${e.evenements > 1 ? 's' : ''} à venir dans l’agenda. Chaque changement d’un tournoi y arrive en quelques secondes.</p>${e.erreur ? `<p class="msg err">Dernier envoi en échec, il sera retenté : ${esc(e.erreur)}</p>` : ''}<div class="btns"><button class="btn ghost" type="button" id="gaOff">${pic(X)}Retirer cet agenda</button></div>`);
      $('#gaOff').onclick = () => api('DELETE').then(x => { etat = x; peindre(); fermer(); msg('Agenda retiré : ses tournois à venir y ont été effacés.', true); }).catch(x => pmsg(x.message));
      return;
    }
    ouvrir(`<form id="gaForm"><p class="muted small">1. Dans Google Agenda sur ordinateur : Autres agendas, Créer un agenda (par exemple « Tournois »). Sa couleur sera celle de vos tournois.</p><p class="muted small">2. Dans les paramètres de cet agenda, Partager avec des personnes : ajoutez l’adresse ci-dessous, droit « Apporter des modifications aux événements ».</p><p class="small" style="word-break:break-all"><b>${esc(e.compte)}</b></p><div class="btns"><button class="btn ghost sm" type="button" id="gaCopie">${pic(COPIE)}Copier cette adresse</button></div><p class="muted small">3. Plus bas dans les mêmes paramètres, Intégrer l’agenda : copiez l’ID de l’agenda et collez-le ici.</p><label>ID de l’agenda<input id="gaCal" required autocomplete="off" placeholder="…@group.calendar.google.com"></label><div class="btns"><button class="btn primary">Relier</button></div></form>`);
    $('#gaCopie').onclick = () => {
      const fait = () => pmsg('Adresse copiée.', true);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(e.compte).then(fait).catch(() => pmsg('Copie impossible : sélectionnez l’adresse à la main.'));
      else pmsg('Copie impossible : sélectionnez l’adresse à la main.');
    };
    $('#gaForm').onsubmit = ev => {
      ev.preventDefault();
      pmsg('Essai d’écriture…', true);
      api('POST', { cal: $('#gaCal').value.trim() }).then(x => { etat = x; peindre(); fermer(); msg('Agenda relié : vos tournois y arrivent.', true); }).catch(x => pmsg(x.message));
    };
  }

  // dans la page : une phrase d'état et le bouton, comme la carte « Mes outils de réservation » de /Dojo
  function peindre() {
    const b = $('#gaBody'), e = etat || {};
    if (!b) return;
    if (e.invite) { const c = $('#gaCard'); if (c) c.hidden = true; return; }
    const lien = e.cal
      ? `<p class="small"><b>Agenda relié</b> · ${e.evenements} événement${e.evenements > 1 ? 's' : ''} à venir${e.erreur ? ' · <span class="ps-gaerr">dernier envoi en échec, nouvel essai automatique</span>' : ''}</p><button class="btn ghost" type="button" data-ga="ouvrir">${pic(CAL)}Gérer l’agenda relié</button>`
      : `<button class="btn" type="button" data-ga="ouvrir">${pic(CAL)}Envoyer en temps réel</button>`;
    b.innerHTML = e.dispo === false ? '<p class="muted small">L’envoi vers Google Agenda n’est pas encore activé sur /RAM.</p>' : lien;
    const o = b.querySelector('[data-ga="ouvrir"]'); if (o) o.onclick = panneau;
  }
  function lancer() {
    if (!$('#gaCard')) return;
    api('GET').then(x => { etat = x; peindre(); }).catch(() => { const c = $('#gaCard'); if (c) c.hidden = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer);
  else lancer();
})();
