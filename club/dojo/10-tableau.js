/* Nouvelle /Dojo — dojo/10-tableau.js : Mon tableau (Figma « Mon tableau » 32:5006), à côté de Ma journée.
   Les colonnes et les cartes restent celles de coach/11-tableau.js (tbVue), habillées par l'ancien style limité au bloc. */
(function () {
  DJ.V.tableau = () => `<div class="dj-page dj-tableau"><div class="dj-ancien">${tbVue()}</div></div>`;
  DJ.T.tableau = () => ['Mon tableau', 'Les tâches de l’équipe et les miennes'];
  DJ.Tx.tableau = () =>
    `<div class="segments dj-vue" role="radiogroup" aria-label="Vue"><button class="segment" type="button" role="radio" aria-checked="false" data-a="tab" data-t="today">Ma journée</button><button class="segment" type="button" role="radio" aria-checked="true">Mon tableau</button></div>`;
  render();
})();
