/* /Pista — bandeau « Annuler » de 5 secondes, à la place des fenêtres « Êtes-vous sûr ? » du navigateur
   (lot V4, 15/12/2026 : même geste que /Buvette et /Dojo).
   - ramAnnuler.apres(message, annuler) : l'action est déjà faite ; « Annuler » appelle annuler() pendant 5 s.
   - ramAnnuler.plusTard(message, faire, { cacher, montrer }) : pour ce qui ne se défait pas côté serveur (supprimer un
     tournoi, un modèle, une rencontre…). cacher() tout de suite, faire() au bout de 5 s ; « Annuler » appelle montrer()
     et rien n'est envoyé. Si la page se ferme avant, faire() part aussitôt (fetch avec keepalive).
   Un seul bandeau à la fois : un nouveau valide le précédent. Un fil de 5 s montre le temps qui reste. */
(function () {
  'use strict';
  if (window.ramAnnuler) return;
  const DUREE = 5000;
  let actuel = null;

  function boite() {
    let b = document.getElementById('ram-annul');
    if (!b) {
      b = document.createElement('div');
      b.id = 'ram-annul';
      b.setAttribute('role', 'status');
      b.setAttribute('aria-live', 'polite');
      document.body.appendChild(b);
    }
    return b;
  }
  function ferme(sansFaire) {
    const a = actuel;
    if (!a) return;
    actuel = null;
    clearTimeout(a.t);
    a.el.classList.add('out');
    setTimeout(() => a.el.remove(), 220);
    if (!sansFaire && a.faire) a.faire();
  }
  function montre(msg, onAnnule, faire) {
    ferme(false);
    const el = document.createElement('div');
    el.className = 'ram-annul r-toast';
    el.innerHTML = '<span class="ram-annul-t"></span><button type="button" class="ram-annul-b r-toast__undo">Annuler</button><i class="ram-annul-fil" aria-hidden="true"></i>';
    el.querySelector('.ram-annul-t').textContent = msg;
    el.querySelector('.ram-annul-fil').style.animationDuration = DUREE + 'ms';
    const a = { el, faire, t: setTimeout(() => ferme(false), DUREE) };
    el.querySelector('button').onclick = () => {
      if (actuel !== a) return;
      ferme(true);
      onAnnule();
    };
    // la souris posée sur le bandeau ne le fait pas disparaître sous le curseur
    el.onmouseenter = () => clearTimeout(a.t);
    el.onmouseleave = () => {
      if (actuel === a) a.t = setTimeout(() => ferme(false), 2000);
    };
    boite().appendChild(el);
    actuel = a;
  }
  function petit(msg) {
    const el = document.createElement('div');
    el.className = 'ram-annul r-toast ram-annul--info';
    el.textContent = msg;
    boite().appendChild(el);
    setTimeout(() => el.classList.add('out'), 2200);
    setTimeout(() => el.remove(), 2450);
  }
  window.ramAnnuler = {
    apres(msg, annuler) {
      montre(msg, () => {
        Promise.resolve(annuler()).then(
          r => petit(r === false ? 'Impossible d’annuler' : 'Annulé'),
          e => petit((e && e.message) || 'Impossible d’annuler')
        );
      });
    },
    plusTard(msg, faire, o) {
      o = o || {};
      if (o.cacher) o.cacher();
      montre(
        msg,
        () => {
          if (o.montrer) o.montrer();
          petit('Annulé');
        },
        faire
      );
    },
    info: petit
  };
  // page quittée pendant les 5 s : ce qui devait partir part maintenant
  addEventListener('pagehide', () => ferme(false));
})();
