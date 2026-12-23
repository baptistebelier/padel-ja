/* Nouvelle /Pista — pista/donnees.js : les données, et seulement elles.
   Mêmes adresses que le serveur sert depuis toujours :
   - GET  /api/tournaments              mes tournois (résumés) ; 401 = pas connecté → démonstration ;
   - GET  /api/t/:id/events?diff=1      le tournoi en direct (premier état complet, puis seulement les changements) ;
   - POST /api/t/:id/action             { type, payload } : une action du moteur (Engine.reduce, public/js/engine.js) ;
   - POST /api/t/:id/undo               { rev } : défaire la dernière action (bouton « Annuler » de 5 s).
   Une action est jouée tout de suite sur l'appareil par le même moteur que le serveur, puis envoyée : l'écran ne
   l'attend pas. Sans réseau, elle est gardée dans l'ordre et repart au retour de la connexion.
   Sans compte, l'appli montre un tournoi de démonstration fabriqué par le moteur : rien n'est enregistré. */
(function () {
  const PI = window.PI,
    E = window.Engine;
  /* le moteur du tournoi ouvert : animation, tournoi interne, ou tournoi homologué */
  const moteur = T => (T && T.kind === 'animation' ? window.Ani : T && T.kind === 'interne' ? window.Int : E),
    migrer = T => (moteur(T) === E ? E.migrate(T) : T),
    resoudre = T => (moteur(T) === E ? E.resolve(T) : {});
  const D = (PI.D = {
    mode: 'chargement', // chargement | demo | live | erreur
    tournois: [],
    tid: '', // tournoi ouvert
    T: null, // son état (celui du serveur + mes actions pas encore confirmées)
    R: null, // qui joue quoi (Engine.resolve), recalculé à chaque état
    rev: 0,
    canUndo: false,
    simu: null, // simulation ouverte : { reel, histo } ; D.T est alors une copie, et rien ne part au serveur
    connecte: false,
    enRoute: false, // le direct est demandé, pas encore là : ce n'est pas « hors ligne »
    erreur: ''
  });
  const ecoutes = [];
  D.ecouter = f => ecoutes.push(f);
  const prevenir = () => ecoutes.forEach(f => f());

  /* ---------- la file hors ligne ---------- */
  const cleFile = () => 'pista-file-' + D.tid;
  const lire = (k, d) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  };
  const ecrire = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* stockage plein ou interdit : la file vit en mémoire */
    }
  };
  let file = [], // actions pas encore parties (sans réseau)
    envoyees = [], // actions parties, pas encore dans l'état du serveur
    serveur = null; // dernier état reçu du serveur

  function poser(etat) {
    const T = PI.copie(etat);
    file.concat(envoyees).forEach(a => {
      try {
        moteur(T).reduce(T, a);
      } catch (e) {
        /* refusée par le serveur entre-temps : sans effet */
      }
    });
    if (D.simu) {
      D.simu.reel = T; // le vrai tournoi continue de se mettre à jour derrière la simulation
      return prevenir();
    }
    D.T = T;
    D.R = resoudre(T);
    prevenir();
  }

  /* ---------- la liste des tournois ---------- */
  D.demarrer = async () => {
    if (!/^https?:$/.test(location.protocol)) return demo(); // ouverte depuis un fichier : pas de serveur
    // ce que cet appareil a vu la dernière fois s'affiche tout de suite, sans attendre le serveur
    let repondu = false,
      auto = '';
    const ouvrirDuJour = () => {
      const t = PI.M.enCours();
      if (!t || D.tid) return;
      auto = t.id;
      // le tournoi du jour s'ouvre en direct à côté : la page ne reste jamais figée s'il tarde ou échoue
      D.ouvrir(t.id).then(prevenir, e => {
        console.error(e);
        prevenir();
      });
    };
    const memoire = Promise.race([
      window.Appareil.memoire.lire('pista').then(g => {
        if (!g || repondu) return g;
        D.mode = 'live';
        poserListe(g);
        ouvrirDuJour();
        return g;
      }),
      new Promise(ok => setTimeout(ok, 1000, null))
    ]).catch(() => null);
    const lireListe = () => fetch('/api/tournaments', { credentials: 'include' }).catch(() => null);
    let r = await lireListe();
    if (!r || r.status >= 500) {
      await new Promise(ok => setTimeout(ok, 1500)); // réseau qui accroche : un second essai
      r = await lireListe();
    }
    repondu = !!r;
    if (r && (r.status === 401 || r.status === 404)) {
      D.fermer();
      file = [];
      window.Appareil.memoire.vider(); // plus de compte ici : rien de lui ne reste sur l'appareil
      return demo();
    }
    const garde = r && r.ok ? null : await memoire; // sans réseau : la dernière liste vue
    if (!garde && (!r || !r.ok)) {
      // une panne n'est pas une démonstration : on le dit, sinon on croit ses données perdues
      D.mode = 'erreur';
      D.erreur = 'Pas de réseau, ou le serveur ne répond pas. Tes tournois sont bien gardés.';
      return prevenir();
    }
    const d = garde || (await r.json());
    if (!garde) window.Appareil.memoire.ecrire('pista', d);
    D.mode = 'live';
    poserListe(d);
    // le compte connecté : montré dans les réglages et quand la liste est vide (on voit tout de suite un mauvais compte)
    fetch('/api/me', { credentials: 'include' })
      .then(x => x.json())
      .then(x => {
        D.moi = x.user || null;
        D.compte = (x.user && x.user.email) || '';
        prevenir();
      })
      .catch(() => {});
    // le tournoi ouvert d'après la mémoire n'est plus celui du jour (fini, supprimé, autre compte)
    const jour = PI.M.enCours();
    if (auto && D.tid === auto && !D.simu && (!jour || jour.id !== auto)) D.fermer();
    ouvrirDuJour();
    prevenir();
  };
  function poserListe(d) {
    D.modeles = d.presets || [];
    D.mesModeles = d.mine || [];
    D.tournois = (d.tournaments || []).filter(t => !t.example);
    prevenir(); // la liste s'affiche tout de suite, sans attendre le direct
  }

  /* relire la liste (après une création, une copie, une suppression) */
  D.relire = async () => {
    if (D.mode !== 'live') return;
    const d = await fetch('/api/tournaments', { credentials: 'include' })
      .then(x => x.json())
      .catch(() => ({}));
    if (d.tournaments) {
      window.Appareil.memoire.ecrire('pista', d);
      D.tournois = d.tournaments.filter(t => !t.example);
    }
    prevenir();
  };
  D.fermer = () => {
    if (flux) flux.close();
    flux = null;
    D.tid = '';
    D.T = D.R = D.simu = null;
  };

  /* ---------- la simulation : une copie du tournoi, sur cet appareil seulement ---------- */
  const cleSimu = () => 'pista-simu-' + D.tid;
  const jouerSimu = T => {
    D.T = T;
    D.R = resoudre(T);
    ecrire(cleSimu(), { at: Date.now(), T });
    prevenir();
  };
  D.simuGardee = () => lire(cleSimu(), null);
  D.simuler = T => {
    D.simu = { reel: D.simu ? D.simu.reel : D.T, histo: [] };
    jouerSimu(T);
  };
  D.quitterSimu = () => {
    if (!D.simu) return;
    D.T = D.simu.reel;
    D.simu = null;
    D.R = resoudre(D.T);
    prevenir();
  };
  /* attendre que le serveur ait confirmé les actions parties (5 s au plus) */
  D.confirme = async () => {
    for (let i = 0; i < 50 && envoyees.length; i++) await new Promise(ok => setTimeout(ok, 100));
  };

  /* ---------- ouvrir un tournoi en direct ---------- */
  let flux = null,
    attendu = 0;
  function retenir(id) {
    clearTimeout(attendu);
    attendu = setTimeout(
      () => D.tid === id && serveur && window.Appareil.memoire.ecrire('pista-tournoi', { id, etat: serveur }),
      1500
    );
  }
  addEventListener('online', () => D.relire());
  D.ouvrir = id => {
    if (D.tid === id && D.T) return Promise.resolve();
    if (flux) flux.close();
    D.tid = id;
    D.T = D.simu = null;
    if (D.mode === 'demo') {
      if (id === PI.DEMO.ID) poser(PI.DEMO.etat());
      else prevenir(); // les autres tournois de démonstration n'ont que leur résumé
      return Promise.resolve();
    }
    file = lire(cleFile(), []);
    envoyees = [];
    serveur = null;
    D.connecte = false;
    D.enRoute = true;
    return new Promise(ok => {
      let brut = null;
      // le tournoi tel que cet appareil l'a vu la dernière fois, en attendant le direct
      window.Appareil.memoire
        .lire('pista-tournoi')
        .then(g => {
          if (!g || g.id !== id || D.tid !== id || D.T) return;
          serveur = g.etat;
          poser(serveur);
          ok();
        })
        .catch(() => {});
      const ouvrir = () => {
        flux = new EventSource('/api/t/' + encodeURIComponent(id) + '/events?diff=1');
        flux.onopen = () => {
          D.connecte = true;
          vider();
        };
        flux.onmessage = ev => {
          try {
            recevoir(ev);
          } catch (e) {
            console.error(e);
            D.erreurDirect = e.message;
            prevenir();
          }
          ok();
        };
        const recevoir = ev => {
          const d = JSON.parse(ev.data);
          if (d.patch) {
            if (!brut || brut.rev !== d.base) {
              flux.close();
              brut = null;
              return ouvrir();
            }
            brut = { rev: d.rev, state: E.applyDiff(brut.state, d.patch) };
          } else brut = { rev: d.rev, state: d.state };
          serveur = migrer(PI.copie(brut.state));
          if (!envoyees.some(a => a.cid === d.cid)) window.Socle.mouvement.distant();
          D.rev = d.rev;
          D.canUndo = !!d.canUndo;
          envoyees = envoyees.filter(a => a.cid !== d.cid && (!a.rev || a.rev > d.rev));
          D.connecte = true;
          D.enRoute = false;
          retenir(id);
          poser(serveur);
        };
        flux.onerror = () => {
          D.connecte = D.enRoute = false;
          prevenir();
          ok();
        };
      };
      ouvrir();
      setTimeout(() => {
        // pas de réponse du direct : la page continue quand même
        if (D.tid === id && D.enRoute) {
          D.enRoute = false;
          prevenir();
        }
        ok();
      }, 8000);
    });
  };

  /* ---------- agir ---------- */
  let nCid = 0;
  const moi = Math.random().toString(36).slice(2, 8);
  D.agir = (type, payload) => {
    if (!D.T) return Promise.reject(new Error('Aucun tournoi ouvert'));
    const essai = PI.copie(D.T);
    try {
      moteur(essai).reduce(essai, { type, payload }); // refusée ici = refusée au serveur : on le dit tout de suite
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: e.message });
      return Promise.reject(e);
    }
    if (D.simu) {
      D.simu.histo = D.simu.histo.slice(-29).concat([D.T]);
      jouerSimu(essai);
      return Promise.resolve({ ok: true });
    }
    if (D.mode === 'demo') {
      PI.DEMO.historique.push(PI.copie(D.T));
      D.T = essai;
      D.R = resoudre(essai);
      prevenir();
      return Promise.resolve({ ok: true });
    }
    const a = { type, payload, cid: moi + ++nCid };
    envoyees.push(a);
    poser(serveur || D.T);
    return partir(a);
  };
  async function partir(a) {
    let r = null;
    try {
      r = await fetch('/api/t/' + encodeURIComponent(D.tid) + '/action', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(a)
      });
    } catch (e) {
      r = null;
    }
    if (!r || (r.status >= 502 && r.status <= 504)) {
      envoyees = envoyees.filter(x => x !== a);
      file.push(a);
      ecrire(cleFile(), file);
      window.Socle.message({
        etat: 'hors-ligne',
        titre: 'Hors ligne',
        detail: 'L’action est gardée et partira au retour du réseau.',
        duree: 4000
      });
      poser(serveur || D.T);
      return { file: true };
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      envoyees = envoyees.filter(x => x !== a);
      window.Socle.message({ etat: 'erreur', titre: d.error || 'Action refusée' });
      if (serveur) poser(serveur);
      throw new Error(d.error || 'refusée');
    }
    a.rev = d.rev || 1;
    return d;
  }
  async function vider() {
    while (file.length && D.connecte) {
      const a = file.shift();
      ecrire(cleFile(), file);
      envoyees.push(a);
      await partir(a).catch(() => {});
    }
  }
  addEventListener('online', vider);

  /* défaire la dernière action (bandeau « Annuler ») */
  D.annuler = async () => {
    if (D.simu) {
      const avant = D.simu.histo.pop();
      if (avant) jouerSimu(avant);
      return;
    }
    if (D.mode === 'demo') {
      const avant = PI.DEMO.historique.pop();
      if (avant) {
        D.T = avant;
        D.R = resoudre(avant);
        prevenir();
      }
      return;
    }
    await fetch('/api/t/' + encodeURIComponent(D.tid) + '/undo', { method: 'POST', credentials: 'include' }).catch(
      () => {}
    );
  };

  D.adresseConnexion = () => '/club/acces.html?app=pista&retour=' + encodeURIComponent(location.pathname);

  function demo() {
    D.mode = 'demo';
    D.tournois = PI.DEMO.tournois();
    return D.ouvrir(PI.DEMO.ID).then(prevenir);
  }
})();
