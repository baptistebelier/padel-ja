/* Nouvelle /Pista — pista/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const PI = window.PI;
  PI.lancer();
  PI.D.demarrer().then(
    () => PI.dessiner(),
    e => {
      console.error(e);
      PI.D.mode = 'erreur';
      PI.D.erreur = e.message;
      PI.dessiner();
    }
  );
})();
