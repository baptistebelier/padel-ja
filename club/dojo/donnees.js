/* Nouvelle /Dojo — dojo/donnees.js : les données, et seulement elles.
   Lit et écrit les données du club sur le serveur, par les mêmes adresses que les autres applis :
   - GET  /api/ram/clubs                       mes clubs ;
   - GET  /api/ram/c/:club/sync?since=rev      tout (since=0) ou ce qui a changé depuis la révision « rev » ;
   - POST /api/ram/c/:club/ops                 { ops: [{ coll, id, op: put|patch|del, data | patch }] }
     (patch = [{ p: [chemin], t: set|unset, v }], voir lib/ramclub.js applyPatch) ;
   - GET  /api/coach/formules                  mes formules, packs et abonnements.
   Sans compte connecté (ou sans serveur), l'appli montre le club de démonstration (dojo/demo.js) : les modifications
   y restent sur l'appareil. Chaque élément est rangé sous « collection/identifiant ». */
(function () {
  const DJ = window.DJ;
  const D = (DJ.D = {
    mode: 'chargement', // chargement | demo | live | erreur
    moi: '', // ma clé dans le club
    role: '',
    club: null, // identifiant de l'espace du club ouvert
    clubs: [],
    rev: 0,
    offres: { formules: [], packs: [], abos: [] },
    erreur: ''
  });
  let donnees = new Map(); // ce que l'appli affiche (celles du club ouvert, sauf le temps d'un D.dans)
  const enAttente = new Map(), // clé → opération pas encore acceptée par le serveur
    J = o => JSON.stringify(o);
  const cle = (coll, id) => coll + '/' + id;

  /* ---------- lire ---------- */
  D.get = (coll, id) => donnees.get(cle(coll, id)) || null;
  /* le temps d'un dessin, un même calcul n'est fait qu'une fois (toutes les séances étaient relues pour chaque élève) */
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
    const k = D.club + '|' + nom;
    if (!vus.has(k)) vus.set(k, f());
    return vus.get(k);
  };
  D.liste = coll => D.uneFois('liste ' + coll, () => lister(coll)).slice();
  const lister = coll => {
    const out = [],
      deb = coll + '/';
    donnees.forEach((v, k) => k.startsWith(deb) && out.push(v));
    return out;
  };

  /* ---------- écrire : on modifie une copie, l'écart part au serveur ---------- */
  const cles = l => Array.isArray(l) && l.every(v => typeof v === 'string') && new Set(l).size === l.length;
  /* vrai si on passe de x à y en retirant des clés puis en ajoutant à la fin (l'ordre du reste ne change pas) */
  const ajoutsRetraits = (x, y) =>
    cles(y) &&
    (x === undefined ? y.length > 0 : cles(x)) &&
    J((x || []).filter(v => y.includes(v)).concat(y.filter(v => !(x || []).includes(v)))) === J(y);
  function ecart(a, b, chemin, out) {
    Object.keys(b).forEach(k => {
      const x = a[k],
        y = b[k];
      if (J(x) === J(y)) return;
      const p = chemin.concat(k);
      const objet = o => o && typeof o === 'object' && !Array.isArray(o);
      if (objet(x) && objet(y)) ecart(x, y, p, out);
      // une liste de clés (élèves, inscrits) : seulement ce qui entre et ce qui sort, pour ne pas effacer
      // l'inscription qu'un autre appareil vient de faire
      else if (ajoutsRetraits(x, y)) {
        (x || []).filter(v => !y.includes(v)).forEach(v => out.push({ p, t: 'rm', v }));
        y.filter(v => !(x || []).includes(v)).forEach(v => out.push({ p, t: 'add', v }));
      } else out.push({ p, t: 'set', v: y });
    });
    Object.keys(a).forEach(k => {
      if (!(k in b)) out.push({ p: chemin.concat(k), t: 'unset' });
    });
    return out;
  }
  /* modifier(coll, id, o => { o.x = … }) : crée l'élément s'il n'existe pas */
  D.modifier = (coll, id, change) => {
    const avant = D.get(coll, id),
      apres = DJ.copie(avant) || { id };
    change(apres);
    if (J(avant) === J(apres)) return apres;
    donnees.set(cle(coll, id), apres);
    if (vus) vus.clear();
    if (D.mode === 'live') {
      const deja = enAttente.get(cle(coll, id));
      // une création pas encore partie reste une création, avec son contenu à jour
      if (!avant || (deja && deja.op === 'put')) enAttente.set(cle(coll, id), { coll, id, op: 'put', data: apres });
      else {
        const patch = ecart(avant, apres, [], []);
        enAttente.set(cle(coll, id), {
          coll,
          id,
          op: 'patch',
          patch: deja && deja.op === 'patch' ? deja.patch.concat(patch) : patch
        });
      }
      envoyer();
    }
    DJ.redessiner();
    return apres;
  };
  D.supprimer = (coll, id) => {
    donnees.delete(cle(coll, id));
    if (D.mode === 'live') {
      enAttente.set(cle(coll, id), { coll, id, op: 'del' });
      envoyer();
    }
    DJ.redessiner();
  };

  /* ---------- serveur ---------- */
  /* sans corps : GET ; avec : POST ; methode pour PATCH et DELETE */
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
    if (!r.ok)
      throw Object.assign(new Error(d.error || 'Erreur ' + r.status), { status: r.status, propose: d.propose });
    return d;
  }
  D.api = api;
  let envoi = null,
    numero = 0, // change quand on ouvre un club : la réponse d'un envoi d'avant ne touche plus à l'écran
    encore = false,
    enVol = new Map();
  /* ce qui n'est pas encore accepté est gardé sur l'appareil : fermer la page hors ligne ne perd rien */
  const cleGarde = () => 'dojo-attente-' + D.club;
  function garder() {
    const ops = [...new Map([...enVol, ...enAttente]).values()];
    try {
      if (ops.length) localStorage.setItem(cleGarde(), J(ops));
      else localStorage.removeItem(cleGarde());
    } catch (e) {}
  }
  function reprendre(partir = true) {
    let ops = [];
    try {
      ops = JSON.parse(localStorage.getItem(cleGarde()) || '[]');
    } catch (e) {}
    ops.forEach(o => enAttente.set(cle(o.coll, o.id), o));
    if (ops.length && partir) envoyer();
  }
  /* un autre club a des modifications restées en attente : elles repartent vers ce club, sans l'ouvrir */
  const renvois = new Set();
  async function renvoyer(club) {
    const nom = 'dojo-attente-' + club;
    let avant = null;
    try {
      avant = localStorage.getItem(nom);
    } catch (e) {}
    if (!avant || renvois.has(club) || club === D.club) return;
    renvois.add(club);
    const oter = () => {
      try {
        if (localStorage.getItem(nom) === avant) localStorage.removeItem(nom);
      } catch (e) {}
    };
    try {
      await api('/api/ram/c/' + club + '/ops', { ops: JSON.parse(avant) });
      oter();
    } catch (e) {
      // refus définitif : on le dit et on n'insiste pas ; sinon, nouvel essai à la prochaine lecture
      if (e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status)) {
        oter();
        window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: e.message });
      }
    } finally {
      renvois.delete(club);
    }
  }
  async function envoyer() {
    if (envoi) {
      encore = true;
      garder();
      return;
    }
    const ops = [...enAttente.values()];
    if (!ops.length) return;
    const partis = new Map(enAttente);
    enVol = partis;
    enAttente.clear();
    garder();
    const n = numero;
    envoi = api('/api/ram/c/' + D.club + '/ops', { ops })
      .then(r => {
        if (n !== numero) return; // club quitté : ce qui restait est reparti par renvoyer()
        enVol = new Map();
        garder();
        (r.rejected || []).forEach(x => {
          // refusé : l'écran reprend ce que dit le serveur
          donnees.delete(cle(x.coll, x.id));
          D.rev = 0;
          console.warn('/Dojo : refusé par le serveur', x);
          window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: x.error || '' });
        });
        return synchroniser(true);
      })
      .catch(e => {
        if (n !== numero) return;
        enVol = new Map();
        if (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {
          // refus définitif : renvoyer la même chose n'y changerait rien
          garder();
          window.Socle.message({ etat: 'erreur', titre: 'Pas enregistré', detail: e.message });
          partis.forEach((op, k) => donnees.delete(k));
          D.rev = 0;
          return synchroniser(true).catch(() => {});
        }
        // hors ligne ou serveur indisponible : on garde les opérations pour le prochain essai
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
        console.warn(e);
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
  /* appliquer ce qui arrive du serveur (sauf ce qu'on est en train de modifier soi-même) */
  function appliquer(items) {
    let change = false;
    (items || []).forEach(it => {
      const k = cle(it.coll, it.id);
      if (enAttente.has(k)) return;
      if (it.del) change = donnees.delete(k) || change;
      else if (J(donnees.get(k)) !== J(it.data)) {
        donnees.set(k, Object.assign({}, it.data, { id: it.id }));
        change = true;
      }
    });
    return change;
  }
  async function synchroniser(forcer) {
    if (D.mode !== 'live') return;
    const club = D.club,
      depuis = D.rev,
      r = await api('/api/ram/c/' + club + '/sync?since=' + D.rev + (D.rev ? '' : '&fenetre=1')).catch(e => {
        if (!e.status && !D.horsLigne) {
          D.horsLigne = true;
          DJ.redessiner();
        }
        throw e;
      });
    if (D.horsLigne) {
      D.horsLigne = false;
      forcer = true;
    }
    if (club !== D.club) return; // un autre club a été ouvert entre-temps : cette réponse n'est pas pour lui
    if (r.me) {
      // mon rôle a changé depuis la dernière fois : je ne vois plus les mêmes choses, on relit tout
      if (D.rev && D.role && r.me.role !== D.role) {
        D.role = r.me.role;
        D.rev = 0;
        donnees = new Map();
        return synchroniser(true);
      }
      D.moi = r.me.key;
      D.role = r.me.role;
    }
    if (r.roles) D.roles = r.roles;
    const change = appliquer(r.items);
    D.rev = r.rev || D.rev;
    if (!depuis) D.histo = !r.histoAvant;
    completer();
    if (change) window.Socle.mouvement.distant();
    if (change || forcer) {
      retenir();
      DJ.redessiner();
    }
  }
  /* À l'ouverture, le serveur n'envoie que les cours et les séances des 90 derniers jours, pour s'afficher vite.
     Les plus anciens arrivent juste après, une seule fois (D.histo : ils sont là) : sans eux, le planning, les
     statistiques, les fiches et le décompte des packs seraient incomplets. On n'ajoute que ce qui manque : ce qui
     est déjà ici est au moins aussi récent. La date garde dix jours de marge avec la limite du serveur. */
  const lireHisto = async id => (await api('/api/ram/c/' + id + '/histo?avant=' + DJ.plus(DJ.auj(), -80))).items || [];
  let histoDe = '',
    histoApres = 0;
  async function completer() {
    if (D.mode !== 'live' || D.histo || !D.rev || histoDe === D.club || Date.now() < histoApres) return;
    const n = numero;
    histoDe = D.club;
    try {
      const items = await lireHisto(D.club);
      if (n !== numero) return; // un autre club a été ouvert entre-temps
      const change = appliquer(items.filter(it => !donnees.has(cle(it.coll, it.id))));
      D.histo = true;
      retenir();
      if (change) DJ.redessiner();
    } catch (e) {
      histoApres = Date.now() + 30000; // nouvel essai à une prochaine lecture
    } finally {
      histoDe = '';
    }
  }
  /* mes clubs tels que je les vois, gardés sur l'appareil : le planning s'ouvre même sans réseau */
  let attendu = 0;
  function retenir() {
    if (attendu) return; // des synchros qui se suivent ne repoussent pas la copie
    attendu = setTimeout(() => {
      attendu = 0;
      if (D.mode !== 'live' || !D.rev) return;
      const { clubs, club, moi, role, roles, rev, histo, offres, autres } = D;
      window.Appareil.memoire.ecrire('dojo', {
        clubs,
        club,
        moi,
        role,
        roles,
        rev,
        histo,
        offres,
        autres,
        items: donnees
      });
    }, 2000);
  }
  /* au démarrage : ce que cet appareil a vu la dernière fois s'affiche tout de suite, sans attendre le serveur.
     Rien ne part avant qu'il ait confirmé le compte (demarrer). */
  async function rouvrir() {
    const g = await window.Appareil.memoire.lire('dojo'),
      choisi = lireChoix('dojo-club');
    if (D.mode !== 'chargement' || !g || !g.items || !g.club || (choisi && choisi !== g.club)) return false;
    const { items, ...reste } = g;
    donnees = items;
    Object.assign(D, reste, { mode: 'live' });
    D.tous = D.plusieurs() && lireChoix('dojo-tous') !== '0';
    reprendre(false);
    DJ.redessiner();
    return true;
  }
  /* ces données ne sont plus à montrer (déconnecté, ou un autre compte) : on repart de rien */
  function oublier() {
    window.Appareil.memoire.vider();
    clearTimeout(attendu);
    attendu = 0;
    numero++;
    envoi = null;
    encore = false;
    enVol = new Map();
    enAttente.clear();
    donnees = new Map();
    D.autres = new Map();
    Object.assign(D, {
      mode: 'chargement',
      club: null,
      clubs: [],
      moi: '',
      role: '',
      rev: 0,
      histo: false,
      tous: false
    });
  }
  D.synchroniser = synchroniser;
  /* attendre que mes dernières modifications soient enregistrées (avant une opération faite par le serveur) */
  D.toutEnvoye = async () => {
    for (let i = 0; i < 40; i++) {
      if (!envoi && !enAttente.size) return true;
      if (!envoi) envoyer();
      await new Promise(ok => setTimeout(ok, 150));
    }
    return false;
  };

  /* ---------- mes autres clubs : lus à part, pour voir toutes mes séances au même endroit ----------
     { id → { id, name, moi, role, roles, rev, items: Map } }. On les lit ici ; on les modifie en ouvrant leur club. */
  D.autres = new Map();
  /* « Tous les clubs » : les listes, le planning et les chiffres réunissent mes clubs ; une fiche ouvre le sien */
  D.tous = false;
  D.plusieurs = () => D.mode === 'live' && D.clubs.filter(enseigne).length > 1;
  D.nomDe = id => (D.clubs.find(c => c.id === id) || {}).name || '';
  /* lire comme si ce club était ouvert, le temps d'un calcul (jamais pour écrire) */
  D.dans = (id, lire) => {
    const a = D.autres.get(id);
    if (!a || id === D.club) return lire();
    const ici = { club: D.club, moi: D.moi, role: D.role, roles: D.roles },
      miennes = donnees;
    donnees = a.items;
    Object.assign(D, { club: a.id, moi: a.moi, role: a.role, roles: a.roles });
    try {
      return lire();
    } finally {
      donnees = miennes;
      Object.assign(D, ici);
    }
  };
  /* la même lecture dans chaque club affiché ; chaque ligne garde son club (x.dans) pour s'ouvrir au bon endroit */
  D.reunir = lire =>
    (D.tous ? [D.club, ...D.autres.keys()] : [D.club]).flatMap(id =>
      D.dans(id, lire).map(x => Object.assign({}, x, { dans: id }))
    );
  /* adresse d'un élément : « club~identifiant » dès que j'ai plusieurs clubs */
  D.ref = (x, id) => (D.plusieurs() ? (x.dans || D.club) + '~' : '') + id;
  D.choisirTous = oui => {
    D.tous = !!oui && D.plusieurs();
    try {
      localStorage.setItem('dojo-tous', D.tous ? '1' : '0');
    } catch (e) {}
    DJ.redessiner();
  };
  D.clubsEnseigne = () => (D.mode === 'live' ? D.clubs.filter(enseigne) : D.clubs);
  function enseigne(c) {
    return c.role === 'coach' || c.role === 'bureau';
  }
  async function lireAutres() {
    if (D.mode !== 'live') return;
    const l = D.clubs.filter(c => c.id !== D.club && enseigne(c));
    await Promise.all(l.map(c => renvoyer(c.id)));
    const faits = await Promise.all(
      l.map(async c => {
        const a = D.autres.get(c.id) || { id: c.id, name: c.name, rev: 0, items: new Map() },
          depuis = a.rev,
          r = await api('/api/ram/c/' + c.id + '/sync?since=' + a.rev + (a.rev ? '' : '&fenetre=1')).catch(() => null);
        if (!r || c.id === D.club) return false;
        if (r.me) Object.assign(a, { moi: r.me.key, role: r.me.role });
        if (r.roles) a.roles = r.roles;
        (r.items || []).forEach(it => {
          if (it.del) a.items.delete(cle(it.coll, it.id));
          else a.items.set(cle(it.coll, it.id), Object.assign({}, it.data, { id: it.id }));
        });
        a.rev = r.rev || a.rev;
        if (!depuis) a.histo = !r.histoAvant;
        const neuf = !D.autres.has(c.id);
        D.autres.set(c.id, a);
        return neuf || !!(r.items || []).length;
      })
    );
    if (faits.some(Boolean)) {
      retenir();
      DJ.redessiner();
    }
    // leurs séances de plus de 90 jours, une seule fois
    await Promise.all(
      [...D.autres.values()]
        .filter(a => a.rev && !a.histo)
        .map(async a => {
          const items = await lireHisto(a.id).catch(() => null);
          if (!items || D.autres.get(a.id) !== a) return;
          items.forEach(it => {
            const k = cle(it.coll, it.id);
            if (!a.items.has(k)) a.items.set(k, Object.assign({}, it.data, { id: it.id }));
          });
          a.histo = true;
          retenir();
          DJ.redessiner();
        })
    );
  }

  /* « Synchroniser l'historique » (Réglages, Compte) : tout relire, dans tous mes clubs, sans rien effacer de l'écran */
  D.relire = async avance => {
    if (!(await D.toutEnvoye())) throw new Error('Des modifications attendent encore le réseau.');
    D.rev = 0;
    D.histo = false;
    histoApres = 0;
    D.autres.forEach(a => Object.assign(a, { rev: 0, histo: false }));
    const lus = () => [D, ...D.autres.values()].flatMap(a => [!!a.rev, !!a.histo]),
      fini = () => lus().every(Boolean),
      dire = () => avance && avance(lus().filter(Boolean).length, lus().length),
      suivi = setInterval(dire, 250);
    try {
      await Promise.all([synchroniser(true), lireAutres()]);
      for (let i = 0; i < 100 && !fini(); i++) await new Promise(ok => setTimeout(ok, 150));
    } finally {
      clearInterval(suivi);
    }
    if (!fini()) throw new Error('Le serveur n’a pas tout envoyé.');
  };

  /* ---------- ouvrir un club ---------- */
  D.ouvrirClub = async id => {
    // le club quitté reste lu à côté ; celui qu'on ouvre s'affiche tout de suite s'il l'était déjà
    const quitte = D.clubs.find(c => c.id === D.club);
    if (quitte && quitte.id !== id && enseigne(quitte) && D.rev)
      D.autres.set(quitte.id, {
        id: quitte.id,
        name: quitte.name,
        moi: D.moi,
        role: D.role,
        roles: D.roles,
        rev: D.rev,
        histo: D.histo,
        items: new Map(donnees)
      });
    garder(); // ce qui n'est pas encore accepté reste rangé au nom du club quitté
    numero++;
    envoi = null;
    encore = false;
    enVol = new Map();
    const deja = D.autres.get(id);
    D.autres.delete(id);
    donnees = new Map();
    enAttente.clear();
    D.club = id;
    D.rev = 0;
    D.histo = false;
    histoApres = 0;
    if (deja) {
      deja.items.forEach((v, k) => donnees.set(k, v));
      Object.assign(D, { moi: deja.moi, role: deja.role, roles: deja.roles, rev: deja.rev, histo: deja.histo });
    }
    try {
      localStorage.setItem('dojo-club', id);
    } catch (e) {}
    await synchroniser(true);
    reprendre();
    lireAutres();
  };
  function demo() {
    const d = DJ.DEMO();
    D.mode = 'demo';
    D.moi = d.moi;
    D.role = 'coach';
    D.roles = d.roles;
    D.offres = d.offres;
    D.clubs = [{ id: 'demo', name: d.club }];
    D.club = 'demo';
    appliquer(d.items);
  }
  D.adresseConnexion = () =>
    (/^\/(club|coach)\//.test(location.pathname) ? '/club' : '') +
    '/acces.html?app=dojo&retour=' +
    encodeURIComponent(location.pathname + location.search);

  const lireChoix = nom => {
    try {
      return localStorage.getItem(nom) || '';
    } catch (e) {
      return '';
    }
  };
  D.demarrer = async () => {
    const servi = /^https?:$/.test(location.protocol) && !/github\.io$/.test(location.hostname);
    if (!servi || /\/demo$/.test(location.pathname)) return demo();
    let clubs;
    // une mémoire de l'appareil qui ne répond pas ne retient jamais l'ouverture
    const memoire = Promise.race([rouvrir(), new Promise(ok => setTimeout(ok, 1000, false))]).catch(() => false);
    const lireClubs = async () => (await api('/api/ram/clubs')).clubs || [];
    try {
      clubs = await lireClubs().catch(async e => {
        if (e.status === 401 || e.status === 404) throw e;
        await new Promise(ok => setTimeout(ok, 1500)); // réseau qui accroche : un second essai
        return lireClubs();
      });
    } catch (e) {
      const montre = await memoire;
      if (e.status === 401 || e.status === 404) {
        oublier(); // plus de compte ici : rien de lui ne reste sur l'appareil
        return demo(); // la démonstration
      }
      if (montre) {
        D.horsLigne = true;
        envoyer();
        return suivre();
      }
      // une panne n'est pas une démonstration : on le dit, sinon on croit ses données perdues
      D.mode = 'erreur';
      D.erreur = 'Pas de réseau, ou le serveur ne répond pas. Tes données sont bien gardées.';
      return;
    }
    const montre = await memoire,
      meme = montre && clubs.find(c => c.id === D.club);
    // le compte connecté n'est pas celui dont on montrait les données
    if (montre && (!meme || meme.key !== D.moi)) oublier();
    if (!clubs.length) return demo();
    D.clubs = clubs;
    D.mode = 'live';
    const garde = lireChoix('dojo-club');
    D.tous = D.plusieurs() && lireChoix('dojo-tous') !== '0'; // plusieurs clubs : tous réunis, tant qu'on n'en choisit pas un
    const c = clubs.find(x => x.id === garde) || clubs.find(x => x.main) || clubs[0];
    if (D.club === c.id) {
      // déjà à l'écran : seulement ce qui a changé depuis
      try {
        await synchroniser(true);
      } catch (e) {
        D.horsLigne = true;
      }
      envoyer();
      lireAutres();
      return suivre();
    }
    try {
      await D.ouvrirClub(c.id);
    } catch (e) {
      D.mode = 'erreur';
      D.erreur = e.message;
      return;
    }
    suivre();
  };
  function suivre() {
    D.tous = D.plusieurs() && lireChoix('dojo-tous') !== '0';
    api('/api/coach/formules')
      .then(r => {
        if (r.formules) D.offres = r.formules;
        DJ.redessiner();
      })
      .catch(() => {});
    // les changements des autres : toutes les 6 s quand l'appli est à l'écran, et en revenant dessus
    setInterval(() => document.visibilityState === 'visible' && synchroniser().catch(() => {}), 6000);
    setInterval(() => document.visibilityState === 'visible' && lireAutres(), 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      synchroniser().catch(() => {});
      lireAutres();
    });
    addEventListener('online', () => synchroniser().catch(() => {}));
  }
})();
