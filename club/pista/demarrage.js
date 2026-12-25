/* Nouvelle /Pista — pista/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const PI = window.PI;
  PI.lancer();
  window.Lancement.bientot(); // le squelette prend la suite si les données tardent
  // le mode hors connexion de /Pista est servi à la racine de son adresse (pas depuis celle de /Dojo ou de /Buvette)
  window.Appareil.demarrer({
    app: 'ja',
    sw: /^https?:$/.test(location.protocol) && location.pathname.startsWith('/club/') ? '/sw.js' : '',
    connecte: () => PI.D.mode === 'live' && !(PI.D.moi && PI.D.moi.guest),
    ouvrir: url => (location.href = url),
    redessiner: PI.redessiner
  });
  PI.D.demarrer().then(
    () => {
      PI.dessiner();
      window.Lancement.fini();
      PI.lireAvis();
    },
    e => {
      console.error(e);
      PI.D.mode = 'erreur';
      PI.D.erreur = e.message;
      PI.dessiner();
      window.Lancement.fini();
    }
  );
})();
