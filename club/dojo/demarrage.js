/* Nouvelle /Dojo — dojo/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const DJ = window.DJ;
  DJ.lancer();
  window.Lancement.bientot(); // le squelette prend la suite si les données tardent
  // l'appli installée : à son adresse à elle seulement (sous /club/, ce mode hors connexion est celui de /Buvette)
  window.Appareil.demarrer({
    app: 'coach',
    sw: /^https?:$/.test(location.protocol) && !location.pathname.startsWith('/club/') ? 'sw.js?app=coach' : '',
    connecte: () => DJ.D.mode === 'live',
    ouvrir: DJ.ouvrirLien,
    redessiner: DJ.redessiner
  });
  DJ.D.demarrer().then(
    () => {
      DJ.lireAdresse(); // une fiche demandée par une notification : son club est connu maintenant
      DJ.dessiner();
      window.Lancement.fini();
      DJ.lireAvis();
    },
    e => {
      console.error(e);
      DJ.D.mode = 'erreur';
      DJ.D.erreur = e.message;
      DJ.dessiner();
      window.Lancement.fini();
    }
  );
})();
