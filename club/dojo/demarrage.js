/* Nouvelle /Dojo — dojo/demarrage.js : les écrans pas encore reconstruits, puis le démarrage. */
(function () {
  const DJ = window.DJ;
  [
    ['eleves', 'Élèves'],
    ['groupes', 'Groupes'],
    ['messages', 'Messages'],
    ['argent', 'Argent'],
    ['statistiques', 'Statistiques'],
    ['recherche', 'Recherche'],
    ['reglages', 'Réglages']
  ].forEach(([v, n]) => {
    if (!DJ.ECRANS[v]) DJ.ECRANS[v] = { titre: () => [n, ''], corps: () => DJ.bientot(n) };
  });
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
