/* Socle — appareil.js : l'appli installée sur cet appareil, commun à /Pista et /Dojo.
   - mode hors connexion et mises à jour (service worker) ;
   - notifications : abonnement de l'appareil, essai, heures calmes, catégories du compte.
   Appareil.demarrer({ app, sw, connecte, ouvrir, redessiner }) une fois, puis Appareil.reglages() dans les Réglages.
   app : « coach » (/Dojo) ou « ja » (/Pista), les noms que connaît le serveur (lib/webpush.js). */
(function () {
  let C = null, // la configuration donnée au démarrage
    R = { etat: '', categories: null, calme: null, abonne: false };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ios = () =>
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const possible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const lire = async (chemin, corps) => {
    const r = await fetch(
      '/api/ram/push/' + chemin,
      corps
        ? {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corps)
          }
        : { credentials: 'include' }
    );
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Le serveur ne répond pas.');
    return d;
  };
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });

  /* ---------- hors connexion et mises à jour ---------- */
  function installer() {
    if (!C.sw || !('serviceWorker' in navigator)) return;
    const avant = !!navigator.serviceWorker.controller;
    let fait = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!avant || fait) return;
      fait = true;
      // nouvelle version : la page se recharge, jamais pendant une saisie ni un panneau ouvert
      const recharger = () => {
        const a = document.activeElement;
        if ((a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) || document.querySelector('dialog[open]'))
          return setTimeout(recharger, 4000);
        location.reload();
      };
      recharger();
    });
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.type === 'open') C.ouvrir(String(e.data.url || ''));
    });
    const poser = () =>
      navigator.serviceWorker
        .register(C.sw)
        .then(reg => {
          C.reg = reg;
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) reg.update().catch(() => {});
          });
          // déjà autorisées ici : l'abonnement est renouvelé et rattaché au compte connecté
          setTimeout(() => C.connecte() && abonner(false).catch(() => {}), 4000);
        })
        .catch(() => {});
    if (document.readyState === 'complete') poser();
    else addEventListener('load', poser);
  }

  /* ---------- abonnement ---------- */
  const octets = s =>
    Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c =>
      c.charCodeAt(0)
    );
  async function abonner(demander) {
    if (!possible() || !C.sw) return null;
    if (Notification.permission !== 'granted') {
      // la question se pose dans le geste même : Safari refuse après une attente
      if (!demander || (await Notification.requestPermission()) !== 'granted') return null;
    }
    const cle = octets((await lire('key')).key || '');
    if (!cle.length) return null;
    const reg = C.reg && C.reg.active ? C.reg : await navigator.serviceWorker.ready;
    let ab = await reg.pushManager.getSubscription();
    const vieille =
      ab && ab.options && ab.options.applicationServerKey && new Uint8Array(ab.options.applicationServerKey);
    if (vieille && (vieille.length !== cle.length || vieille.some((x, i) => x !== cle[i]))) {
      await ab.unsubscribe();
      ab = null;
    }
    ab = ab || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle }));
    await lire('subscribe', { subscription: ab.toJSON(), app: C.app });
    R.abonne = true;
    return ab;
  }
  const refus = () =>
    ios() && !installee()
      ? dire(
          'info',
          'Ajoute d’abord l’appli à l’écran d’accueil',
          'Dans Safari : Partager, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis son icône.'
        )
      : !possible() || !C.sw
        ? dire('info', 'Notifications indisponibles', 'Ce navigateur ne les gère pas à cette adresse.')
        : Notification.permission === 'denied'
          ? dire('erreur', 'Notifications bloquées', 'Autorise-les dans les réglages de ton appareil, puis réessaie.')
          : dire('erreur', 'Les notifications ne sont pas activées', 'Réessaie dans un instant.');

  document.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-appareil]');
    if (!b || !C || b.disabled) return;
    b.disabled = true;
    try {
      const ab = await abonner(true);
      if (!ab) refus();
      else if (b.dataset.appareil === 'essai') {
        const r = await lire('essai', { endpoint: ab.endpoint, app: C.app });
        if (r.n) dire('reussi', 'Notification d’essai envoyée', 'Elle arrive dans quelques secondes.');
        else dire('erreur', 'L’essai n’est pas parti', 'Réessaie dans un instant.');
      } else dire('reussi', 'Notifications activées', 'Tu seras prévenu sur cet appareil, même appli fermée.');
      if (ab) C.redessiner();
    } catch (e) {
      dire('erreur', 'Les notifications ne sont pas activées', e.message);
    }
    b.disabled = false;
  });
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-notif]');
    if (!i || !C) return;
    const k = i.dataset.notif;
    try {
      if (k === 'calme') {
        R.calme = await lire('calme', { on: i.checked });
        C.redessiner();
      } else {
        await lire('reglages', { app: C.app, k, on: i.checked });
        const c = (R.categories || []).find(x => x.k === k);
        if (c) c.on = i.checked;
      }
    } catch (e) {
      i.checked = !i.checked;
      dire('erreur', 'Réglage non enregistré', e.message);
    }
  });
  document.addEventListener('change', ev => {
    const i = ev.target.closest('[data-calme]');
    if (!i || !C || !i.value) return;
    lire('calme', { [i.dataset.calme]: +i.value })
      .then(c => (R.calme = c))
      .catch(e => dire('erreur', 'Réglage non enregistré', e.message));
  });

  /* ---------- la partie Notifications des Réglages ---------- */
  const inter = (nom, label, on) =>
    `<label class="ligne-reglage"><span class="ligne-reglage__nom">${esc(label)}</span><span class="interrupteur"><input type="checkbox" role="switch" data-notif="${esc(nom)}"${on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
  const heures = (nom, label, val) =>
    `<label class="appareil__heure"><span class="t-petit t-second">${label}</span><select data-calme="${nom}" aria-label="${label} des heures calmes">${Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === +val ? ' selected' : ''}>${h} h</option>`).join('')}</select></label>`;
  function charger() {
    if (R.etat) return;
    R.etat = 'lecture';
    Promise.all([lire('reglages?app=' + C.app), lire('calme')]).then(
      ([r, c]) => {
        R.categories = r.categories || [];
        R.calme = c;
        R.etat = 'lu';
        C.redessiner();
      },
      () => {
        R.etat = 'erreur';
        C.redessiner();
      }
    );
  }
  function reglages() {
    if (!C || !C.connecte()) return '<p class="t-petit t-second">Connecte-toi pour choisir tes notifications.</p>';
    charger();
    const ici = possible() && Notification.permission === 'granted';
    return `<p class="t-petit t-second">${ici ? 'Autorisées sur cet appareil.' : 'Pour être prévenu même quand l’appli est fermée.'}</p>
      <div class="appareil__boutons"><button class="bouton ${ici ? 'bouton--surface' : 'bouton--principal'}" type="button" data-appareil="activer">${ici ? 'Renouveler' : 'Activer sur cet appareil'}</button><button class="bouton bouton--surface" type="button" data-appareil="essai">Envoyer un essai</button></div>
      ${
        R.etat === 'erreur'
          ? '<p class="t-petit t-second">Tes choix ne se chargent pas pour l’instant.</p>'
          : R.etat !== 'lu'
            ? '<p class="t-petit t-second" aria-busy="true">Lecture de tes choix…</p>'
            : `<div>${R.categories.map(c => inter(c.k, c.l, c.on)).join('')}${inter('calme', 'Heures calmes : rien ne sonne, tout arrive au réveil', R.calme.on)}</div>${R.calme.on ? `<div class="appareil__boutons">${heures('de', 'Début', R.calme.de)}${heures('a', 'Fin', R.calme.a)}</div>` : ''}`
      }`;
  }

  /* image choisie sur l'appareil, réduite : { max large, max haut, carre } → adresse « data: » */
  const image = (fichier, { large = 700, haut = 260, carre = 0, type = 'image/png' } = {}) =>
    new Promise((ok, ko) => {
      if (!fichier || !/^image\//.test(fichier.type)) return ko(new Error('Choisis une image (PNG, JPG ou SVG).'));
      const lecteur = new FileReader();
      lecteur.onerror = () => ko(new Error('Image illisible.'));
      lecteur.onload = () => {
        const img = new Image();
        img.onerror = () => ko(new Error('Image illisible.'));
        img.onload = () => {
          const c = document.createElement('canvas'),
            x = c.getContext('2d'),
            cote = Math.min(img.width, img.height),
            k = Math.min(1, haut / img.height, large / img.width);
          c.width = carre || Math.max(1, Math.round(img.width * k));
          c.height = carre || Math.max(1, Math.round(img.height * k));
          if (carre) x.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, carre, carre);
          else x.drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL(type, 0.85));
        };
        img.src = lecteur.result;
      };
      lecteur.readAsDataURL(fichier);
    });

  /* dernières données vues, gardées sur l'appareil pour ouvrir l'appli sans réseau (vidées à la déconnexion).
     Un appareil qui refuse ce stockage fonctionne quand même, avec le réseau. */
  const base = () =>
    new Promise((ok, ko) => {
      const q = indexedDB.open('ram-memoire', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('m');
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ko(q.error);
    });
  const ranger = async (mode, faire) => {
    try {
      const b = await base();
      return await new Promise((ok, ko) => {
        const t = b.transaction('m', mode),
          q = faire(t.objectStore('m'));
        t.oncomplete = () => (b.close(), ok(q.result));
        t.onerror = t.onabort = () => (b.close(), ko(t.error));
      });
    } catch (e) {
      return undefined;
    }
  };
  const memoire = {
    lire: cle => ranger('readonly', m => m.get(cle)),
    ecrire: (cle, valeur) => ranger('readwrite', m => m.put(valeur, cle)),
    vider: () => ranger('readwrite', m => m.clear())
  };

  window.Appareil = {
    memoire,
    demarrer(c) {
      C = c;
      installer();
    },
    reglages,
    image
  };
})();
