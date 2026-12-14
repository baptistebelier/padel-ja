# Règles de design validées par Baptiste (communes à /Pista, /Buvette, /Dojo)

Ne pas les modifier en appliquant la revue design ni ailleurs, sauf nouvelle demande de Baptiste.
La plupart sont écrites une seule fois dans le moteur commun `club/empilement.js` (chargé par les 3 applis).

## /Pista en DA « sport » (10/12/2026)

Mêmes règles que /Dojo ci-dessous, avec la palette /Pista : tout en rouges et pétrole, jamais de jaune ni de vert-jaune ; boutons principaux rouges au texte blanc ; carte « à la une » noire au trait rouge. Feuille : `public/css/pista-sport.css`.

## /Dojo en DA « sport » (10/12/2026) — prime sur les règles ci-dessous là où elle les contredit
- Cartes translucides, trait fin, ombre douce (plus de contour noir ni d'ombre dure sur les boîtes).
- Contour noir sur tous les boutons ; ombre noire dure seulement sur les boutons d'action principaux (lime).
- Jamais de texte ni de picto clair sur le lime. Champs : contour noir 2 px le jour.
- Jamais deux boîtes collées ni deux boutons collés : toujours un espace (sauf l'intercalaire posé sur sa boîte).
- Suppression immédiate avec « Annuler » 5 s. Nuit selon l'appareil par défaut. Fond au choix de chaque enseignant.
- Barre du bas sur téléphone : pictogrammes seuls, bouts en demi-cercle.

## Coins en squircle (Baptiste, 14/12/2026) — règle commune aux 3 applis
- Tous les coins arrondis sont des squircles (courbe continue, « super-ellipse »), jamais un arc de cercle simple :
  boutons, cartes, boîtes, sections, champs, intercalaires, pastilles de la barre, fenêtres, listes déroulantes.
- Un coin à angle droit voulu reste droit (premier intercalaire collé au bord de sa boîte) ; un cercle reste un cercle
  (avatars, points, ronds d'étapes) ; une pilule reste une pilule (curseur et barre du bas).
- Écrit une seule fois à la fin de `club/ds.css` (feuille commune) par `node tools/coins-squircle.js`, à relancer après
  l'ajout d'un rond ou d'une pilule (exceptions relevées dans les feuilles ; liste EN_PLUS pour les arrondis calculés).
  Safari ne connaît pas encore `corner-shape` : il garde l'arrondi rond, sans rien casser.

## En-tête de page (Baptiste, 14/12/2026) — règle commune aux 3 applis
- Le titre de l'en-tête est posé directement sur l'arrière-plan, jamais dans une boîte (exception à « rien posé sur
  le fond » : `libres` de `club/empilement.js`).
- En haut de l'écran, pas de bande vide : dans le navigateur, la page commence sous la barre de Safari, sans marge en
  plus. La zone de l'heure et de la batterie ne compte que pour l'appli installée (`var(--sat)` dans /Buvette et /Dojo).

## Boîtes et couleurs
- Rien n'est posé directement sur l'arrière-plan de l'appli (Baptiste, 27/11/2026) : aucun texte, titre, bouton ou
  lien en contact avec le fond (le motif et ses illustrations le rendraient illisible). Chaque élément est dans au moins
  une boîte à fond uni et contour noir. Le moteur commun le garantit : un texte ou un bouton qui n'est dans aucune boîte
  reçoit automatiquement la sienne (`data-niv-socle`, fond de carte, contour noir, sans ombre).
- Un seul trait entre deux boîtes : une sous-boîte collée au contour de sa boîte ou à sa voisine perd le trait du côté
  collé (`data-niv-colle`), jamais deux traits superposés.
- Une seule ombre portée : les boîtes principales posées sur le fond de l'appli, et les boutons. Rien d'autre.
- Sous-boîte (boîte dans une boîte) : pas d'ombre, contour noir, fond d'une autre valeur de la même teinte.
  Mode nuit : `color-mix(in srgb, var(--c-surface) 62%, #000)` — gris foncé, plus foncé que la carte, pas noir.
  Mode jour : fond de carte 84 % + couleur du texte 16 %.
- Jamais le même fond sur le même fond : boutons, étiquettes, champs posés dans une boîte prennent l'autre valeur ;
  l'en-tête collé en haut d'une sous-boîte prend le fond de la sous-boîte.
- Contour noir toujours : boutons, étiquettes, éléments de données (jauges, échelles, grilles, barres).
- Le moteur décide chaque élément une seule fois, avant affichage : jamais de recalcul au défilement (aucun clignotement).

## Navigation
- Navigation active ou survolée (menu, sous-menus, barre du bas, élément choisi dans une liste) : fond coloré seul,
  ni contour ni ombre. Le jour en cours d'un calendrier aussi.
- Intercalaires : l'actif a le fond de la boîte à laquelle il est collé, les inactifs sont un peu plus foncés ; contour
  noir toujours ; liseré citron en haut de l'actif ; pictogramme + titre ; à partir de 4, les inactifs ne montrent que le
  pictogramme ; on peut glisser le doigt de l'un à l'autre. Tout sous-menu horizontal est un intercalaire collé à la carte.
- Listes déroulantes : largeur et style exacts de la boîte d'où elles partent.

## Planning (/Dojo)
- Évènements et réservations sans ombre, contour noir, petites marges internes.
- Plages réservables discrètes : sans contour, valeur légèrement différente.
- Jour en cours : sans contour, teinte citron qui ressort ; ligne de l'heure et son rond en rouge.

## Revue design (en cours, voir `docs/etat.md`)
- Un bandeau d'en-tête uniforme sur chaque page, avec un fond, sur toute la largeur disponible.
- Un seul bouton plein par zone ; l'accent pour l'action, la sélection, l'actif et le direct ; état vide standard
  (`.etat-vide` : pictogramme, titre, une phrase, un bouton) ; petits textes 13 px minimum, contraste 4,5:1.

## Toujours
- Français ; pictogrammes SVG, jamais d'emojis ; ne jamais bloquer le zoom ; lisible à 360 px de large.
