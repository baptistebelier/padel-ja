/* Nouvelle /Buvette — buvette/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const BV = window.BV,
    D = BV.D;
  BV.lancer();
  // l'adresse d'essai n'installe rien : le mode hors connexion de /club/ est encore celui de l'appli actuelle
  window.Appareil.demarrer({
    app: 'club',
    sw: '',
    connecte: () => D.mode === 'live',
    ouvrir: BV.ouvrirLien,
    redessiner: BV.redessiner
  });
  D.demarrer().then(
    () => {
      BV.lireAdresse();
      BV.dessiner();
      BV.lireAvis();
      BV.lireLiens();
    },
    e => {
      console.error(e);
      D.mode = 'erreur';
      D.erreur = e.message;
      BV.dessiner();
    }
  );
})();
