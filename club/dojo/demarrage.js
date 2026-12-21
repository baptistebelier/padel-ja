/* Nouvelle /Dojo — dojo/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const DJ = window.DJ;
  DJ.lancer();
  DJ.D.demarrer().then(
    () => DJ.dessiner(),
    e => {
      console.error(e);
      DJ.D.mode = 'erreur';
      DJ.D.erreur = e.message;
      DJ.dessiner();
    }
  );
})();
