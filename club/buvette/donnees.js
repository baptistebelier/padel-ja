/* Nouvelle /Buvette — buvette/donnees.js : les données, et seulement elles.
   Lit et écrit les données du club sur le serveur, par les mêmes adresses que /Dojo :
   - GET  /api/ram/clubs                    mes clubs ;
   - GET  /api/ram/c/:club/sync?since=rev   tout (since=0) ou ce qui a changé depuis la révision « rev » ;
   - POST /api/ram/c/:club/ops              { ops: [{ coll, id, op: put|patch|del, data | patch }] } ;
   - GET  /api/ram/events                   le direct : un mot dès que quelque chose change.
   Sans compte connecté, l'appli montre le club de démonstration (demo.js) : les modifications restent sur l'appareil. */
(function () {
  const BV = window.BV;
  const VIDE = () => ({
    mode: 'chargement', // chargement | demo | live | erreur
    moi: '', // ma clé dans le club
    role: '',
    valide: false, // mon adhésion est validée pour la saison
    club: null,
    clubs: [],
    roles: {},
    scores: {},
    comptes: {},
    solde: { earned: 0, rules: {} },
    lus: {}, // par discussion : jusqu'où tous les autres ont lu
    recus: {}, // et jusqu'où leurs appareils ont reçu
    code: '',
    abonnes: {},
    plusAnciens: {}, // discussions qui ont des messages plus anciens sur le serveur
    avant: 0, // publications plus anciennes : à demander avant ce moment
    rev: 0,
    erreur: ''
  });
  const D = (BV.D = VIDE());
  let donnees = new Map();
  const enAttente = new Map(), // clé → opération pas encore acceptée par le serveur
    J = o => JSON.stringify(o),
    cle = (coll, id) => coll + '/' + id;

  /* ---------- lire ---------- */
  D.get = (coll, id) => donnees.get(cle(coll, id)) || null;
  let vus = null;
  D.pendantDessin = f => {
    if (vus) return f();
    vus = new Map();
    try {
      return f();
    } finally {
      vus = null;
    }
  };
  D.uneFois = (nom, f) => {
    if (!vus) return f();
    if (!vus.has(nom)) vus.set(nom, f());
    return vus.get(nom);
  };
  D.liste = coll =>
    D.uneFois('liste ' + coll, () => {
      const out = [];
      donnees.forEach((v, k) => k.startsWith(coll + '/') && out.push(v));
      return out;
    }).slice();
  D.prefs = () => D.get('prefs', D.moi) || {};

  /* ---------- écrire : on modifie une copie, l'écart part au serveur ---------- */
  const cles = l => Array.isArray(l) && l.every(v => typeof v === 'string') && new Set(l).size === l.length;
  const ajoutsRetraits = (x, y) =>
    cles(y) &&
    (x === undefined ? y.length > 0 : cles(x)) &&
    J((x || []).filter(v => y.includes(v)).concat(y.filter(v => !(x || []).includes(v)))) === J(y);
  const objet = o => o && typeof o === 'object' && !Array.isArray(o);
  function ecart(a, b, chemin, out) {
    Object.keys(b).forEach(k => {
      const x = a[k],
        y = b[k];
      if (J(x) === J(y)) return;
      const p = chemin.concat(k);
      if (objet(x) && objet(y)) ecart(x, y, p, out);
      // une liste de clés : seulement ce qui entre et ce qui sort, pour ne pas effacer l'inscription d'un autre
      else if (ajoutsRetraits(x, y)) {
        (x || []).filter(v => !y.includes(v)).forEach(v => out.push({ p, t: 'rm', v }));
        y.filter(v => !(x || []).includes(v)).forEach(v => out.push({ p, t: 'add', v }));
      }
      // ma première réponse dans un tableau qui n'existe pas encore : on n'écrit que ma case
      else if (x === undefined && objet(y) && Object.keys(y).length) ecart({}, y, p, out);
      else out.push({ p, t: 'set', v: y });
    });
    Object.keys(a).forEach(k => {
      if (!(k in b)) out.push({ p: chemin.concat(k), t: 'unset' });
    });
    return out;
  }
  D.modifier = (coll, id, change) => {
    const avant = D.get(coll, id),
      apres = BV.copie(avant) || { id };
    change(apres);
    if (J(avant) === J(apres)) return apres;
    const k = cle(coll, id);
    donnees.set(k, apres);
    if (vus) vus.clear();
    if (D.mode === 'live') {
      const deja = enAttente.get(k);
      if (!avant || (deja && deja.op === 'put')) enAttente.set(k, { coll, id, op: 'put', data: apres });
      else {
        const patch = ecart(avant, apres, [], []);
        enAttente.set(k, {
          coll,
          id,
          op: 'patch',
          patch: deja && deja.op === 'patch' ? deja.patch.concat(patch) : patch
        });
      }
      envoyer();
    }
    BV.redessiner();
    return apres;
  };
  D.supprimer = (coll, id) => {
    donnees.delete(cle(coll, id));
    if (D.mode === 'live') {
      enAttente.set(cle(coll, id), { coll, id, op: 'del' });
      envoyer();
    }
    BV.redessiner();
  };
  D.garderPref = change => D.modifier('prefs', D.moi, change);
  /* encore sur l'appareil : le serveur ne l'a pas reçu */
  D.enRoute = (coll, id) => enAttente.has(cle(coll, id)) || enVol.has(cle(coll, id));

  /* ---------- serveur ---------- */
  async function api(chemin, corps, methode) {
    const r = await fetch(
      chemin,
      corps || methode
        ? {
            method: methode || 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: J(corps || {})
          }
        : { credentials: 'include' }
    );
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Erreur ' + r.status), { status: r.status });
    return d;
  }
  D.api = api;
  D.duClub = (route, corps) => api('/api/ram/c/' + D.club + '/' + route, corps);
  let envoi = null,
    numero = 0, // change quand on ouvre un club : la réponse d'un envoi d'avant ne touche plus à l'écran
    encore = false,
    enVol = new Map();
  /* ce qui n'est pas encore accepté est gardé sur l'appareil : fermer la page hors ligne ne perd rien */
  const cleGarde = () => 'buvette-attente-' + D.club;
  function garder() {
    const ops = [...new Map([...enVol, ...enAttente]).values()];
    try {
      if (ops.length) localStorage.setItem(cleGarde(), J(ops));
      else localStorage.removeItem(cleGarde());
    } catch (e) {
      /* stockage interdit */
    }
  }
  function reprendre(partir = true) {
    let ops = [];
    try {
      ops = JSON.parse(localStorage.getItem(cleGarde()) || '[]');
    } catch (e) {
      /* rien à reprendre */
    }
    ops.forEach(o => enAttente.set(cle(o.coll, o.id), o));
    if (ops.length && partir) envoyer();
  }
  const definitif = e => e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);
  async function envoyer() {
    if (envoi) {
      encore = true;
      garder();
      return;
    }
    if (!enAttente.size) return;
    const partis = new Map(enAttente),
      n = numero;
    enVol = partis;
    enAttente.clear();
    garder();
    envoi = D.duClub('ops', { ops: [...partis.values()] })
      .then(r => {
        if (n !== numero) return;
        enVol = new Map();
        garder();
        (r.rejected || []).forEach(x => {
          donnees.delete(cle(x.coll, x.id)); // refusé : l'écran reprend ce que dit le serveur
          D.rev = 0;
          window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: BV.maj(x.error || '') });
        });
        return synchroniser(true);
      })
      .catch(e => {
        if (n !== numero) return;
        enVol = new Map();
        if (definitif(e)) {
          garder();
          window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: e.message });
          partis.forEach((op, k) => donnees.delete(k));
          D.rev = 0;
          return synchroniser(true).catch(() => {});
        }
        partis.forEach((op, k) => {
          const neuf = enAttente.get(k);
          if (!neuf) enAttente.set(k, op);
          else if (neuf.op === 'patch' && op.op === 'patch')
            enAttente.set(k, { ...neuf, patch: op.patch.concat(neuf.patch) });
          else if (neuf.op === 'patch' && op.op === 'put') enAttente.set(k, { ...op, data: donnees.get(k) });
        });
        garder();
        window.Socle.message({
          etat: 'hors-ligne',
          titre: 'Pas encore enregistré',
          detail: 'Nouvel essai dans un instant'
        });
        setTimeout(envoyer, 8000);
      })
      .finally(() => {
        if (n !== numero) return;
        envoi = null;
        if (encore) {
          encore = false;
          envoyer();
        }
      });
  }
  function appliquer(items) {
    let change = false;
    (items || []).forEach(it => {
      const k = cle(it.coll, it.id);
      if (enAttente.has(k)) return;
      const neuf = it.del ? null : Object.assign({}, it.data, { id: it.id });
      if (it.del) change = donnees.delete(k) || change;
      else if (J(donnees.get(k)) !== J(neuf)) {
        donnees.set(k, neuf);
        change = true;
      }
    });
    return change;
  }
  /* ce que le serveur calcule pour tout le monde : points, solde du bar, messages lus, rôles */
  const CALCULS = {
    roles: 'roles',
    scores: 'scores',
    counts: 'comptes',
    wallet: 'solde',
    reads: 'lus',
    recv: 'recus',
    fol: 'abonnes'
  };
  async function synchroniser(forcer) {
    if (D.mode !== 'live') return;
    const club = D.club,
      depuis = D.rev,
      r = await D.duClub('sync?since=' + D.rev).catch(e => {
        if (!e.status && !D.horsLigne) {
          D.horsLigne = true;
          BV.redessiner();
        }
        throw e;
      });
    if (D.horsLigne) {
      D.horsLigne = false;
      forcer = true;
    }
    if (club !== D.club) return;
    if (r.me) {
      // mon rôle ou mon adhésion a changé : je ne vois plus les mêmes choses, on relit tout
      if (depuis && D.role && (r.me.role !== D.role || !!r.me.valid !== D.valide)) {
        Object.assign(D, { role: r.me.role, valide: !!r.me.valid, rev: 0 });
        donnees = new Map();
        return synchroniser(true);
      }
      Object.assign(D, { moi: r.me.key, role: r.me.role, valide: !!r.me.valid });
    }
    let change = false;
    Object.keys(CALCULS).forEach(k => {
      if (r[k] === undefined || J(D[CALCULS[k]]) === J(r[k])) return;
      D[CALCULS[k]] = r[k];
      change = true;
    });
    if (r.club) D.code = r.club.code || '';
    if (!depuis) {
      D.plusAnciens = r.more || {};
      D.avant = r.postsBefore || 0;
    }
    if (appliquer(r.items)) {
      window.Socle.mouvement.distant();
      change = true;
    }
    D.rev = r.rev || D.rev;
    if (change || forcer) {
      retenir();
      BV.redessiner();
    }
  }
  D.synchroniser = synchroniser;
  D.toutEnvoye = async () => {
    for (let i = 0; i < 40; i++) {
      if (!envoi && !enAttente.size) return true;
      if (!envoi) envoyer();
      await new Promise(ok => setTimeout(ok, 150));
    }
    return false;
  };
  /* la suite, à la demande : messages d'une discussion, publications du mur */
  D.lireAnciens = async ref => {
    const l = D.liste('msg').filter(m => m.ref === ref),
      avant = l.length ? Math.min(...l.map(m => m.at || Infinity)) : '';
    const r = await D.duClub(`older?ref=${encodeURIComponent(ref)}&before=${avant}&n=50`);
    if (r.more) D.plusAnciens[ref] = 1;
    else delete D.plusAnciens[ref];
    appliquer(r.items);
    BV.redessiner();
  };
  D.lireAnciennes = async () => {
    const r = await D.duClub(`posts?before=${D.avant}&n=20`);
    D.avant = r.before || 0;
    appliquer(r.items);
    BV.redessiner();
  };

  /* ---------- le club gardé sur l'appareil : il s'ouvre tout de suite, même sans réseau ---------- */
  const GARDES = [
    'clubs',
    'club',
    'moi',
    'role',
    'valide',
    'roles',
    'scores',
    'comptes',
    'solde',
    'lus',
    'recus',
    'code',
    'abonnes',
    'plusAnciens',
    'avant',
    'rev'
  ];
  let attendu = 0;
  function retenir() {
    if (attendu) return; // des synchros qui se suivent ne repoussent pas la copie
    attendu = setTimeout(() => {
      attendu = 0;
      if (D.mode !== 'live' || !D.rev) return;
      const o = { items: donnees };
      GARDES.forEach(k => (o[k] = D[k]));
      window.Appareil.memoire.ecrire('buvette', o);
    }, 2000);
  }
  const lireChoix = nom => {
    try {
      return localStorage.getItem(nom) || '';
    } catch (e) {
      return '';
    }
  };
  async function rouvrir() {
    const g = await window.Appareil.memoire.lire('buvette'),
      choisi = lireChoix('buvette-club');
    if (D.mode !== 'chargement' || !g || !g.items || !g.club || (choisi && choisi !== g.club)) return false;
    const { items, ...reste } = g;
    donnees = items;
    Object.assign(D, reste, { mode: 'live' });
    reprendre(false);
    BV.redessiner();
    return true;
  }
  function remettreAZero() {
    numero++;
    envoi = null;
    encore = false;
    enVol = new Map();
    enAttente.clear();
    donnees = new Map();
  }
  /* ces données ne sont plus à montrer (déconnecté, ou un autre compte) : on repart de rien */
  function oublier() {
    window.Appareil.memoire.vider();
    clearTimeout(attendu);
    attendu = 0;
    remettreAZero();
    Object.assign(D, VIDE());
  }
  D.ouvrirClub = async id => {
    garder();
    remettreAZero();
    const { clubs } = D;
    Object.assign(D, VIDE(), { clubs, club: id, mode: 'live' });
    try {
      localStorage.setItem('buvette-club', id);
    } catch (e) {
      /* stockage interdit */
    }
    await synchroniser(true);
    reprendre();
  };
  D.relireClubs = async () => (D.clubs = (await api('/api/ram/clubs')).clubs || []);
  D.nomDe = id => (D.clubs.find(c => c.id === id) || {}).name || '';
  function demo() {
    const d = BV.DEMO();
    Object.assign(D, d.etat, { mode: 'demo', clubs: [{ id: 'demo', name: d.club }], club: 'demo', valide: true });
    appliquer(d.items);
  }
  D.adresseConnexion = () =>
    (/^\/club\//.test(location.pathname) ? '/club' : '') +
    '/acces.html?app=buvette&retour=' +
    encodeURIComponent(location.pathname.replace(/demo\/?$/, '') + location.search.replace(/[?&]demo\b/, ''));

  D.demarrer = async () => {
    if (
      !/^https?:$/.test(location.protocol) ||
      /github\.io$/.test(location.hostname) ||
      /[?&]demo\b/.test(location.search) ||
      /\/demo\/?$/.test(location.pathname)
    )
      return demo();
    const memoire = Promise.race([rouvrir(), new Promise(ok => setTimeout(ok, 1000, false))]).catch(() => false),
      lire = async () => (await api('/api/ram/clubs')).clubs || [];
    let clubs;
    try {
      clubs = await lire().catch(async e => {
        if (e.status === 401 || e.status === 404) throw e;
        await new Promise(ok => setTimeout(ok, 1500));
        return lire();
      });
    } catch (e) {
      const montre = await memoire;
      if (e.status === 401 || e.status === 404) {
        oublier();
        return demo();
      }
      if (montre) {
        D.horsLigne = true;
        envoyer();
        return suivre();
      }
      D.mode = 'erreur';
      D.erreur = 'Pas de réseau, ou le serveur ne répond pas. Tes données sont bien gardées.';
      return;
    }
    const montre = await memoire,
      meme = montre && clubs.find(c => c.id === D.club);
    if (montre && (!meme || meme.key !== D.moi)) oublier();
    D.clubs = clubs;
    if (!clubs.length) {
      D.mode = 'sans-club'; // un compte, mais pas encore de club : on lui propose d'en rejoindre un
      return;
    }
    D.mode = 'live';
    const garde = lireChoix('buvette-club') || lireChoix('ram-club'), // le club ouvert dans l'ancienne appli
      c = clubs.find(x => x.id === garde) || clubs.find(x => x.main) || clubs[0];
    try {
      if (D.club === c.id) {
        await synchroniser(true).catch(() => (D.horsLigne = true));
        envoyer();
      } else await D.ouvrirClub(c.id);
    } catch (e) {
      D.mode = 'erreur';
      D.erreur = e.message;
      return;
    }
    suivre();
  };

  /* ---------- le direct ---------- */
  let suivi = false;
  function suivre() {
    if (suivi) return;
    suivi = true;
    const relire = () => document.visibilityState === 'visible' && synchroniser().catch(() => {});
    let direct = false;
    if (window.EventSource) {
      const es = new EventSource('/api/ram/events', { withCredentials: true });
      es.onopen = () => (direct = true);
      es.onerror = () => (direct = false);
      es.onmessage = ev => {
        let d = {};
        try {
          d = JSON.parse(ev.data);
        } catch (e) {
          return;
        }
        if (d.club && d.club !== D.club) return;
        if (d.typing) return BV.ecrit && BV.ecrit(d.typing);
        if (d.rev < 0) {
          window.Socle.message({ etat: 'info', titre: 'Tu ne fais plus partie de ce club' });
          oublier();
          return setTimeout(() => location.reload(), 1500);
        }
        if (d.rev > D.rev) relire();
      };
    }
    // sans direct, on demande toutes les 6 s ; avec, une vérification de temps en temps suffit
    let tour = 0;
    setInterval(() => (!direct || ++tour % 5 === 0) && relire(), 6000);
    document.addEventListener('visibilitychange', relire);
    addEventListener('online', relire);
  }
  D.suivre = suivre;
})();
