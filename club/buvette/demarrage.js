/* Nouvelle /Buvette — buvette/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const BV = window.BV,
    D = BV.D;
  BV.lancer();
  window.Lancement.bientot(); // le squelette prend la suite si les données tardent
  // l'appli installée : à son adresse à elle seulement (sous /club/, elle passerait devant /Pista et /Dojo)
  window.Appareil.demarrer({
    app: 'club',
    sw: /^https?:$/.test(location.protocol) && !location.pathname.startsWith('/club/') ? 'sw.js' : '',
    connecte: () => D.mode === 'live',
    ouvrir: BV.ouvrirLien,
    redessiner: BV.redessiner
  });
  D.demarrer().then(
    () => {
      BV.lireAdresse();
      BV.dessiner();
      window.Lancement.fini();
      BV.lireAvis();
      BV.lireLiens();
    },
    e => {
      console.error(e);
      D.mode = 'erreur';
      D.erreur = e.message;
      BV.dessiner();
      window.Lancement.fini();
    }
  );
})();
