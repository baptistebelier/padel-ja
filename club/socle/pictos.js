/* Pictogrammes du design system /RAM (page « Pictos, logos et Kō » du Figma, 24 × 24, trait de 2).
   Usage : <svg class="picto" data-picto="cloche" aria-hidden="true"></svg>, rempli par Socle.pictos(),
   ou Socle.picto('cloche') qui renvoie le SVG en texte. Jamais d'emoji à la place. */
(function () {
  const C = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  window.SoclePictos = {
    /* les coups de la grille technique (/Dojo, onglet Progression) */
    'coup-droit': [C(15.5, 8.5, 5), 'M12 12L5 19', C(5, 7, 1.5)],
    'coup-revers': [C(8.5, 8.5, 5), 'M12 12L19 19', C(19, 7, 1.5)],
    'coup-volee-droit': [C(16, 7, 4), 'M13 10L9 14', C(6, 7, 1.5), 'M3 21V17H21V21M9 17V21M15 17V21'],
    'coup-volee-revers': [C(8, 7, 4), 'M11 10L15 14', C(18, 7, 1.5), 'M3 21V17H21V21M9 17V21M15 17V21'],
    'coup-bandeja': [C(12, 6, 2.5), 'M3 12H21M7 12C7 16 17 16 17 12M12 15V21'],
    'coup-vibora': [
      'M3 18C6 21 10 19 10 15.5C10 12 14 11 16 13.5C18.5 16.5 21.5 13 20 9C18.5 5 14 5 12.5 7.5L9 5M12.5 7.5L8.5 9.5'
    ],
    'coup-smash': [C(7, 6, 3), 'M9.5 8.5L18 17M18 10.5V17H11.5M4 21H20'],
    'coup-lob': ['M3 19C5 1 17 1 19 15M15 12L19 15.5L22 11.5', C(3.5, 20, 1)],
    'coup-vitre': ['M20 3V21M4 5L20 11L7 18M12 19L7 18L8.5 13'],
    'coup-service': [C(6, 18, 2.5), 'M9 15L19 5M12 5H19V12'],
    'coup-retour': ['M9 4L4 9L9 14M4 9H14A5.5 5.5 0 0 1 14 20H9'],
    'coup-echange': ['M4 8H20L16 4M20 16H4L8 20'],
    'coup-placement': ['M4 3H20V21H4V3ZM4 10H20', C(8.5, 15.5, 1.5), C(15.5, 15.5, 1.5)],
    'coup-jambes': ['M3 6V16H21C21 13 18.5 12 16 11.5L11 5.5C9 8 6 8 3 6ZM3 20H21'],
    'coup-tactique': [C(6, 6, 2), 'M15 4L20 9M20 4L15 9M6 11C6 17 12 19 20 18M17 15L20 18L17 21'],
    accueil: ['M3 11L12 4L21 11V20H15V14H9V20H3V11Z'],
    agenda: ['M4 10H20M8 3V8M16 3V8M4 6H20V20H4V6Z'],
    joueur: [C(12, 8, 4), 'M4 21C4 17 8 15 12 15C16 15 20 17 20 21'],
    groupe: [
      C(9, 8, 4),
      'M2 21C2 17 5 15 9 15C13 15 16 17 16 21M16 4.5A4 4 0 0 1 16 11.5M18.5 15.5C20.7 16.3 22 18.1 22 21'
    ],
    message: ['M4 5H20V16H9L4 20V5Z'],
    telephone: [
      'M5 4H9L11 9L8.5 10.5C9.5 12.5 11.5 14.5 13.5 15.5L15 13L20 15V19C20 19.6 19.6 20 19 20C11.3 20 4 12.7 4 5C4 4.4 4.4 4 5 4Z'
    ],
    argent: ['M18 6A7 7 0 1 0 18 18M4 10H14M4 14H14'],
    statistiques: ['M4 20V10H9V20V4H15V20V13H20V20M2 20H22'],
    reglages: ['M4 7H14M18 7H20M4 17H6M10 17H20', C(16, 7, 2), C(8, 17, 2)],
    recherche: [C(11, 11, 6.5), 'M16 16L21 21'],
    cloche: ['M10 21H14M6 17V11A6 6 0 0 1 18 11V17L20 19H4L6 17Z'],
    terrain: ['M4 12H20M12 7V17M4 7H20M4 17H20M4 3H20V21H4V3Z'],
    pointage: [C(9, 8, 4), 'M2 21C2 17 5 15 9 15C11 15 12.5 15.5 13.5 16.2M15 18L17.5 20.5L22 15'],
    tv: ['M8 21H16M12 17V21M3 5H21V17H3V5Z'],
    cours: ['M6 11V16C6 17.5 9 19 12 19C15 19 18 17.5 18 16V11M2 9L12 4L22 9L12 14L2 9Z'],
    club: ['M5 21V4H18L15 8L18 12H5'],
    trophee: [
      'M17 6V4H7V6M17 6V10A5 5 0 0 1 12 15M17 6H21C21 9 19.5 11 17 11M12 15A5 5 0 0 1 7 10V6M12 15V20M7 6H3C3 9 4.5 11 7 11M12 20H8M12 20H16'
    ],
    tableau: ['M3 5H9V9M9 9H15V15H21M9 9V13H3M3 19H9'],
    bar: ['M6.5 9H17.5M14 4L16 1M6 4H18L16.5 20H7.5L6 4Z'],
    coeur: ['M12 20C12 20 4 14.5 4 9A4.2 4.2 0 0 1 12 7.2A4.2 4.2 0 0 1 20 9C20 14.5 12 20 12 20Z'],
    plus: ['M12 5V19M5 12H19'],
    moins: ['M5 12H19'],
    fermer: ['M6 6L18 18M18 6L6 18'],
    cocher: ['M5 12L10 17L19 7'],
    bas: ['M6 9L12 15L18 9'],
    haut: ['M6 15L12 9L18 15'],
    droite: ['M9 5L16 12L9 19'],
    gauche: ['M15 5L8 12L15 19'],
    fleche: ['M5 12H19M13 18L19 12L13 6'],
    reporter: ['M5 5L12 12L5 19M13 5L20 12L13 19'],
    interdit: [C(12, 12, 9), 'M5.6 5.6L18.4 18.4'],
    crayon: ['M13 7L17 11M4 20H8L19 9L15 5L4 16V20Z'],
    corbeille: ['M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V17M14 11V17'],
    annuler: ['M9 4L4 9L9 14M4 9H14.5A5.5 5.5 0 0 1 14.5 20H11'],
    recharger: ['M20 11A8 8 0 1 0 18 17M13 11H20V4'],
    lieu: ['M12 21C12 21 19 14.5 19 9.5A7 7 0 0 0 5 9.5C5 14.5 12 21 12 21Z', C(12, 9.5, 2.5)],
    echange: ['M7 12L3 8L7 4M3 8H17M17 20L21 16L17 12M21 16H7'],
    cadenas: ['M8 11V7A4 4 0 0 1 16 7V11M5 11H19V21H5V11Z'],
    horloge: [C(12, 12, 9), 'M12 7V12L15 14'],
    attention: ['M12 10V15M12 18V18.1M12 3L22 21H2L12 3Z'],
    info: [C(12, 12, 9), 'M12 11V17M12 7.5V7.6'],
    horsligne: [
      'M3 3L21 21M2 9C4 7.3 6 6.2 8 5.6M13 5.2C16.3 5.4 19.3 6.7 22 9M6 13C7 12.2 8.2 11.6 9.5 11.2M15 11.5C16 11.9 17 12.4 18 13M9.5 17C11 15.8 13 15.8 14.5 17M12 20.5V20.6'
    ],
    partager: ['M12 15V3M16 7L12 3L8 7M5 12V20H19V12'],
    envoyer: ['M3 11L21 3L13 21L11 13L3 11Z'],
    photo: ['M3 7H8L10 4H14L16 7H21V20H3V7Z', C(12, 13, 4)],
    lien: [
      'M10 14A4 4 0 0 0 15.7 14L18.7 11A4 4 0 0 0 13 5.3L12 6.3M14 10A4 4 0 0 0 8.3 10L5.3 13A4 4 0 0 0 11 18.7L12 17.7'
    ],
    telecharger: ['M12 3V15M16 11L12 15L8 11M4 20H20'],
    filtre: ['M3 5H21L14 13V19L10 21V13L3 5Z'],
    autocollant: [
      'M20 13V7A3 3 0 0 0 17 4H7A3 3 0 0 0 4 7V17A3 3 0 0 0 7 20H13L20 13H16A3 3 0 0 0 13 16V20',
      'M8.5 9.5V9.6M14 9V9.1M8.5 13A3.5 3.5 0 0 0 12 13.6'
    ],
    repondre: ['M9 6L4 11L9 16', 'M4 11H14A6 6 0 0 1 20 17V19'],
    plusdoptions: ['M5 12V12.1M12 12V12.1M19 12V12.1'],
    deplacer: ['M9 5V5.1M15 5V5.1M9 12V12.1M15 12V12.1M9 19V19.1M15 19V19.1'],
    oeil: ['M2 12C2 12 6 5 12 5C18 5 22 12 22 12C22 12 18 19 12 19C6 19 2 12 2 12Z', C(12, 12, 3)],
    soleil: [C(12, 12, 4), 'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.4 6.4M17.6 17.6L19 19M5 19L6.4 17.6M17.6 6.4L19 5'],
    lune: ['M20 14.5A8.5 8.5 0 1 1 9.5 4A7 7 0 0 0 20 14.5Z'],
    menu: ['M4 7H20M4 12H20M4 17H20'],
    jouer: ['M7 4L20 12L7 20V4Z'],
    chargement: ['M12 3A9 9 0 1 0 21 12'],
    etoile: ['M12 3L14.8 8.8L21 9.7L16.5 14.1L17.5 20.3L12 17.3L6.5 20.3L7.5 14.1L3 9.7L9.2 8.8L12 3Z'],
    document: ['M18 7L14 3H6V21H18V7ZM14 3V7H18M9 12H15M9 16H15'],
    balle: [C(12, 12, 9), 'M5 6C9 8 11 13 9 20M19 18C15 16 13 11 15 4'],
    maison: ['M4 21V9L12 3L20 9V21M9 21V15H15V21'],
    qr: ['M14 14H16V16M20 14V20H14M18 17V17.1M4 4H10V10H4V4ZM14 4H20V10H14V4ZM4 14H10V20H4V14Z']
  };
})();
