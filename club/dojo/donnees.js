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
  const donnees = new Map(), // ce que l'appli affiche
    enAttente = new Map(), // clé → opération pas encore acceptée par le serveur
    J = o => JSON.stringify(o);
  const cle = (coll, id) => coll + '/' + id;

  /* ---------- lire ---------- */
  D.get = (coll, id) => donnees.get(cle(coll, id)) || null;
  D.liste = coll => {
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
  async function api(chemin, corps) {
    const r = await fetch(
      chemin,
      corps
        ? {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: J(corps)
          }
        : { credentials: 'include' }
    );
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Erreur ' + r.status), { status: r.status });
    return d;
  }
  D.api = api;
  let envoi = null,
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
  function reprendre() {
    let ops = [];
    try {
      ops = JSON.parse(localStorage.getItem(cleGarde()) || '[]');
    } catch (e) {}
    ops.forEach(o => enAttente.set(cle(o.coll, o.id), o));
    if (ops.length) envoyer();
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
    envoi = api('/api/ram/c/' + D.club + '/ops', { ops })
      .then(r => {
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
    const r = await api('/api/ram/c/' + D.club + '/sync?since=' + D.rev + (D.rev ? '' : '&fenetre=1'));
    if (r.me) {
      D.moi = r.me.key;
      D.role = r.me.role;
    }
    if (r.roles) D.roles = r.roles;
    const change = appliquer(r.items);
    D.rev = r.rev || D.rev;
    if (change || forcer) DJ.redessiner();
  }
  D.synchroniser = synchroniser;

  /* ---------- ouvrir un club ---------- */
  D.ouvrirClub = async id => {
    donnees.clear();
    enAttente.clear();
    D.club = id;
    D.rev = 0;
    try {
      localStorage.setItem('dojo-club', id);
    } catch (e) {}
    await synchroniser(true);
    reprendre();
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
    (location.pathname.startsWith('/club/') ? '/club' : '') +
    '/acces.html?app=dojo&retour=' +
    encodeURIComponent(location.pathname + location.search);

  D.demarrer = async () => {
    const servi = /^https?:$/.test(location.protocol) && !/github\.io$/.test(location.hostname);
    if (!servi) return demo();
    let clubs;
    try {
      clubs = (await api('/api/ram/clubs')).clubs || [];
    } catch (e) {
      return demo(); // pas connecté (401) ou pas de serveur : la démonstration
    }
    if (!clubs.length) return demo();
    D.clubs = clubs;
    D.mode = 'live';
    let garde = '';
    try {
      garde = localStorage.getItem('dojo-club') || '';
    } catch (e) {}
    const c = clubs.find(x => x.id === garde) || clubs.find(x => x.main) || clubs[0];
    try {
      await D.ouvrirClub(c.id);
    } catch (e) {
      D.mode = 'erreur';
      D.erreur = e.message;
      return;
    }
    api('/api/coach/formules')
      .then(r => {
        if (r.formules) D.offres = r.formules;
        DJ.redessiner();
      })
      .catch(() => {});
    // les changements des autres : toutes les 6 s quand l'appli est à l'écran, et en revenant dessus
    setInterval(() => document.visibilityState === 'visible' && synchroniser().catch(() => {}), 6000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') synchroniser().catch(() => {});
    });
  };
})();
