/* /Dojo — coach/15-pile.js : Aujourd'hui, les séances du jour en pile de cartes au défilement (téléphone et tablette).
   Chaque carte de séance (.u2ap, dans .u2apw) se colle en haut de la zone qui défile (#main), un peu plus bas que la
   précédente, et la suivante vient se poser dessus ; la carte recouverte rétrécit et s'assombrit à mesure, selon la
   position du défilement (aucun déclenchement d'un coup, et le défilement inverse rejoue tout à l'envers).
   Le design des cartes ne change pas : seul le comportement au défilement s'ajoute (dojo-sport.css, « Pile de cartes »).
   Pas d'effet (liste normale) : moins de PILE.min séances, liste qui tient dans l'écran, ordinateur (menu latéral),
   « réduire les animations ».
   Réglages : PILE.lisere (px de la carte précédente qui dépassent au-dessus), PILE.haut (px sous le haut de l'écran pour
   la première carte collée), PILE.echelle (réduction de la carte recouverte : 0,05 → 0,95), PILE.ombre
   (assombrissement : 0,15 → luminosité 0,85), PILE.course (part de la hauteur visible sur laquelle l'effet progresse). */
(() => {
  const PILE = { lisere: 14, haut: 10, echelle: 0.05, ombre: 0.15, course: 0.6, min: 3 };
  const main = $('main'),
    calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    bureau = () => matchMedia('(min-width:1024px)').matches;
  let cartes = [],
    hauts = [],
    dispo = 0,
    image = 0;
  /* la hauteur visible de la liste : l'écran moins la barre du bas (le bas de #main lui est réservé) */
  const zone = () => main.clientHeight - (parseFloat(getComputedStyle(main).paddingBottom) || 0);
  function defaire() {
    cartes.forEach(c => {
      c.classList.remove('pile');
      c.style.removeProperty('--pile-top');
      c.style.transform = '';
      c.style.filter = '';
    });
    const w = main.querySelector('.u2apw.pile-on');
    if (w) w.classList.remove('pile-on');
    cartes = [];
  }
  /* après chaque affichage : la pile se monte (ou non) sur la liste du jour */
  function armer() {
    defaire();
    const w = main.querySelector('.u2auj .u2apw');
    if (!w || bureau() || calme()) return;
    const cs = [...w.querySelectorAll(':scope > .u2ap')];
    dispo = zone();
    // 0, 1 ou 2 séances, ou une liste qui tient dans l'écran : la liste reste normale, sans espace ajouté
    if (cs.length < PILE.min || w.getBoundingClientRect().height <= dispo - PILE.haut) return;
    const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    // une carte plus haute que l'écran se colle par le bas (haut négatif) : elle défile d'abord en entier, rien n'est caché
    hauts = cs.map((c, i) => Math.min(sat + PILE.haut + i * PILE.lisere, dispo - c.offsetHeight - 8));
    cs.forEach((c, i) => {
      c.style.setProperty('--pile-top', hauts[i] + 'px');
      c.classList.add('pile');
    });
    w.classList.add('pile-on');
    cartes = cs;
    maj();
  }
  /* une image : on lit toutes les positions, puis on n'écrit que transform et filter */
  function maj() {
    image = 0;
    if (!cartes.length) return;
    const haut0 = main.getBoundingClientRect().top,
      tops = cartes.map(c => c.getBoundingClientRect().top - haut0),
      course = dispo * PILE.course;
    const p = cartes.map((c, i) =>
      i === cartes.length - 1 ? 0 : Math.min(1, Math.max(0, 1 - (tops[i + 1] - hauts[i + 1]) / course))
    );
    cartes.forEach((c, i) => {
      c.style.transform = p[i] ? `scale(${(1 - PILE.echelle * p[i]).toFixed(4)})` : '';
      c.style.filter = p[i] ? `brightness(${(1 - PILE.ombre * p[i]).toFixed(4)})` : '';
    });
  }
  main.addEventListener(
    'scroll',
    () => {
      if (cartes.length && !image) image = requestAnimationFrame(maj);
    },
    { passive: true }
  );
  let large = innerWidth;
  addEventListener('resize', () => {
    // la barre d'adresse qui se replie change la hauteur : on recalcule aussi la zone visible
    if (innerWidth !== large || Math.abs(zone() - dispo) > 40) {
      large = innerWidth;
      armer();
    }
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', armer);
  const rendu = render;
  render = function () {
    const r = rendu.apply(this, arguments);
    armer();
    return r;
  };
  window.pileArmer = armer;
  armer();
})();
