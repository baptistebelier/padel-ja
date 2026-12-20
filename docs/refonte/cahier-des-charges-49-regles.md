# Cahier des charges — Nouveau design system et nouvelles applications

## 49 règles de construction pour les applications, le site internet et la boutique en ligne

*Collectées depuis des reels Instagram envoyés un à un par Baptiste, du 14 au 19 décembre 2026, puis transformées en spécifications de construction le 17 décembre 2026.*

---

## Introduction

Ce guide est le **cahier des charges de construction** du nouvel écosystème numérique de Baptiste. Il ne sert pas à évaluer l'existant : il sert à **construire du neuf, dans le bon ordre**, à partir des **49 règles** collectées reel après reel — d'abord une série de règles d'interface et de design (14 décembre 2026), puis une série serveur/backend, principalement @minutelet (15 décembre), puis deux règles d'interface supplémentaires (17 décembre), une règle de mode sombre (19 décembre) et une règle d'hébergement multi-applications sur un seul serveur (19 décembre).

### Objectif double

1. **Réaliser un tout nouveau design system** commun aux applications, au site internet et à la boutique en ligne : tokens, composants, patterns d'écrans et déclinaisons par surface, définis une fois et réutilisés partout.
2. **Coder depuis zéro les nouvelles versions des applications** — ainsi que le site et la boutique — sur ce design system et sur un socle technique sain dès le premier jour : architecture, données, sécurité, performance et exploitation pensés avant la première fonctionnalité, pas rattrapés après.

### Périmètre

- **Les applications** de Baptiste, recodées depuis zéro, une par une.
- **Le site internet**, qui partage le même design system.
- **La boutique en ligne**, qui partage le même design system et les mêmes exigences de paiement, de fiabilité et de performance.
- **Le backend commun** : authentification, base de données, paiements, tâches de fond, observabilité et déploiement.

### Comment utiliser ce guide

- La **note pour Claude Code** ci-dessous fixe l'ordre de travail et les points de validation. Elle fait partie du cahier des charges.
- La **partie A** transforme les règles d'interface en spécifications du design system : tokens, composants avec leurs états complets, patterns d'écrans, déclinaison site/boutique. Chaque spécification renvoie aux numéros de règles qui la fondent.
- La **partie B** transforme les règles serveur, données, sécurité et exploitation en décisions d'architecture de départ pour le recodage depuis zéro.
- La **partie C** donne les 49 règles détaillées, regroupées par thème, numérotation d'origine et sources conservées : principe, détail complet, valeurs et formules, ce qu'il faut appliquer dès la construction, pièges et renvois. C'est la référence de fond derrière les parties A et B.
- L'**annexe 1** rassemble les doublons et précisions écartés pendant la collecte, rattachés à leur règle.
- L'**annexe 2** est la checklist des 49 règles avec, pour chacune, où elle s'applique : design system, applications, site/boutique, backend.
- L'**annexe 3** propose le plan de réalisation en phases, avec livrables et critères de validation par Baptiste à chaque phase.

## Note pour Claude Code

Claude Code, ce guide est ton **cahier des charges de construction**. Ta mission n'est pas d'évaluer un existant : c'est de **construire**, dans cet ordre strict :

1. **D'abord le design system** (partie A) : tokens, composants, patterns, déclinaisons applications / site / boutique.
2. **Ensuite les applications une par une** (partie B pour le socle, partie C pour le détail des règles), puis le site et la boutique sur les mêmes fondations.

**Points de validation par Baptiste.** Tu t'arrêtes à la fin de chaque phase du plan de l'annexe 3, tu présentes les livrables, et tu n'enchaînes sur la phase suivante qu'après validation explicite de Baptiste. En particulier : aucun composant n'est codé avant validation des tokens, aucune application n'est commencée avant validation du design system, la deuxième application ne démarre qu'après validation de la première.

**Ne pas inventer.** Les valeurs, formules et seuils de ce guide font foi : applique-les tels quels. Quand un choix nécessaire n'est pas dans le guide — couleurs de marque exactes, typographies, noms et périmètre précis des applications, stack, hébergeur, fournisseur d'authentification ou de paiement — **propose des options argumentées et fais valider par Baptiste** au lieu de décider seul. Ne retombe jamais sur des valeurs génériques (le 15px et le #3B82F6 de la règle 47) : tout ce qui s'affiche vient d'un token ou d'un composant du design system.

**Construire juste dès le départ.** Les règles backend (partie B) ne sont pas des optimisations à ajouter plus tard : idempotence, opérations atomiques, autorisations côté serveur, webhooks signés, migrations, alertes et sauvegardes testées font partie du socle initial. Proportionne l'infrastructure à la taille et au trafic réels — le guide dit aussi ce qu'il ne faut pas construire trop tôt (microservices, sharding, multi-région, Redis prématuré : annexe 1).

**Preuves de construction.** À chaque phase, montre le résultat : écrans et composants rendus dans tous leurs états, tests qui passent, mesures de performance, restauration de sauvegarde testée. Un livrable non démontré n'est pas un livrable terminé.

## Sommaire des 49 règles

1. Règle 1 — Padding des boutons calculé, pas en pixels fixes
2. Règle 2 — 13 micro-animations à intégrer aux composants
3. Règle 3 — Écran de réglages (et listes de menu) lisible en 4 points
4. Règle 4 — Les 7 états d'interface à toujours concevoir
5. Règle 5 — Formulaires mobiles faciles à remplir
6. Règle 6 — Mettre à jour sans couper le service (zéro interruption)
7. Règle 7 — Architecture qui tient la charge (scalabilité)
8. Règle 8 — 11 micro-interactions supplémentaires pour le ressenti
9. Règle 9 — Zones tactiles (tap targets) assez grandes
10. Règle 10 — Espacements sur une échelle unique (grille de 8)
11. Règle 11 — Rate limiting : protéger le serveur des abus
12. Règle 12 — Qualité du mouvement : easing ressort, stagger, finitions
13. Règle 13 — Observabilité : savoir quel composant est en panne
14. Règle 14 — Feedback immédiat : 5 micro-interactions qui évitent le double-clic
15. Règle 15 — La courbe d'easing fait le produit « cher »
16. Règle 16 — La bonne unité CSS au bon endroit (pas du px partout)
17. Règle 17 — Coins « squircle » : courbure continue plutôt qu'arc brutal
18. Règle 18 — Toasts qui se transforment (morphing liquide, états complets)
19. Règle 19 — Rien ne bouge sous le pointeur (doigt ou curseur)
20. Règle 20 — Aligner les icônes par le calcul, pas avec align-items: center
21. Règle 21 — Chiffres qui roulent (compteurs animés chiffre par chiffre)
22. Règle 22 — Motifs de fond qui suivent la mise en page (pattern + masque)
23. Règle 23 — Aucune zone morte entre les liens (les gaps appartiennent au lien)
24. Règle 24 — Onglets « dossier » : coins inversés qui coulent dans le panneau
25. Règle 25 — Rayons concentriques : le coin intérieur partage le centre
26. Règle 26 — Boutons « pilule » : padding optique corrigé (avec π)
27. Règle 27 — Le bouton de sidebar ne saute pas (app shell stable)
28. Règle 28 — Rayons concentriques : savoir quand NE PAS les appliquer
29. Règle 29 — Fondamentaux visuels : profondeur, élévation, couleur 60:30:10
30. Règle 30 — Vitesse : la checklist des 31 correctifs dès la conception
31. Règle 31 — Race conditions : vérifier et écrire en une seule opération atomique
32. Règle 32 — Bugs silencieux : heartbeat sur chaque tâche planifiée
33. Règle 33 — Type-safety complète : le build attrape les erreurs, pas les clients
34. Règle 34 — Tests de régression ciblés, pas 100 % de couverture
35. Règle 35 — Authentification louée, autorisation maison (RLS)
36. Règle 36 — Code mort supprimé (l'IA le lit encore)
37. Règle 37 — Base de production : jamais d'écriture à l'aveugle
38. Règle 38 — Sauvegardes restaurées pour de vrai
39. Règle 39 — Webhooks pour les paiements, pas la page de succès
40. Règle 40 — Laptop et production : bases séparées, migrations
41. Règle 41 — Alertes de dépenses et plafonds
42. Règle 42 — Injection de prompt : limiter ce que l'IA peut faire
43. Règle 43 — Plan de panne prêt avant la panne
44. Règle 44 — Base normalisée : chaque info à un seul endroit
45. Règle 45 — Abstractions et frontières de modules claires
46. Règle 46 — Safe areas : aucun contrôle sous les gestes système
47. Règle 47 — Design system : tokens et composants, pas de valeurs génériques
48. Règle 48 — Mode sombre : ne pas inverser, reconstruire par tokens
49. Règle 49 — Héberger plusieurs applications sur un seul serveur

---

## Partie A — Le nouveau design system : spécifications de construction

Le design system est le premier livrable, avant toute application. Il couvre les applications, le site internet et la boutique en ligne avec les mêmes tokens et les mêmes composants ; seules les déclinaisons de mise en page changent selon la surface. Principe fondateur (règle 47) : **tout ce qui s'affiche vient d'un token ou d'un composant de la bibliothèque** — aucune valeur générique, aucun hex ni pixel codé en dur dans un écran, aucun composant recréé localement. Un prompt n'est pas une preuve : la conformité se démontre composant par composant, états compris.

### A.1 Tokens

#### A.1.1 Couleurs : rôles 60:30:10, élévation et mode sombre (règles 29 et 48, fondement règle 47)

- Définir les couleurs par **rôle**, jamais par valeur brute dans les écrans : fond dominant (60 %), surfaces secondaires — cartes, structure (30 %), accent réservé aux actions (10 %). L'accent ne sert qu'à ce qui se touche ou se décide ; s'il est partout, il ne signale plus rien.
- Palette minimale à définir et faire valider par Baptiste (phase 0) : `color/background`, `color/surface`, `color/surface-elevated`, `color/overlay`, `color/primary` (accent d'action), `color/on-primary`, `color/text`, `color/text-secondary`, `color/border`, et les couleurs d'état `color/success`, `color/warning`, `color/error`, `color/info` (états des toasts, règle 18 ; erreurs de formulaire, règle 5).
- **Élévation par la luminosité**, surtout en thème sombre : plus clair = plus proche, dans l'ordre base → primaire → élevée → overlay, respecté sur tous les écrans des trois surfaces. La hiérarchie se lit sans empiler les ombres.
- Thèmes clair et sombre définis dès les tokens, pas ajoutés après coup ; le basculement de thème suit la règle 8 (révélation depuis le point de tap/clic).
- **Mode sombre reconstruit, jamais inversé** (règle 48) : chaque token couleur a sa déclinaison claire et sombre, définies ensemble dès la phase 1. Inverser le design clair donne ombres lumineuses, noir pur et couleurs néon ; à la place : pas de noir pur (gris très sombre type `#121417`), élévation par surfaces plus claires (`#1C1F24` → `#262A31`) puisque les ombres disparaissent sur fond sombre, texte adouci (blanc cassé `#E6E8EB` pour les titres, gris `#A0A6AE` pour le reste), couleur de marque désaturée (saturation 76 % → 45 %) pour arrêter la vibration, contraste vérifié ≥ 4,5:1 pour le texte courant (WCAG AA) dans les deux modes. Même design, deux modes, tout par tokens couleur — aucun hex codé en dur dans un écran.
- Les couleurs exactes de marque ne sont pas dans ce guide : les proposer à Baptiste en phase 0, avec déclinaisons clair/sombre et contrastes vérifiés, puis les figer en tokens.

#### A.1.2 Espacements : échelle unique de 8 (règle 10)

- Une seule échelle : **4, 8, 16, 24, 32, 48**. Aucune valeur hors échelle (pas de 13, 15, 19) dans aucun composant ni écran, applications comme site et boutique.
- Trois valeurs suffisent par écran : serré 8, défaut 16, section 32. L'espacement intérieur d'un groupe est toujours plus petit que l'espacement entre groupes.
- Le padding suit la taille du texte qu'il contient (lien règles 1 et 16) ; positions et gaps tombent sur des multiples de 8.
- Tokens nommés : `space/1` = 4, `space/2` = 8, `space/4` = 16, `space/6` = 24, `space/8` = 32, `space/12` = 48.

#### A.1.3 Rayons : concentriques, squircle, pilule (règles 17, 24, 25, 26, 28)

- **Courbure continue (squircle, superellipse n = 4)** sur icônes, cartes, boutons et grandes surfaces, quand la plateforme le permet (coins continus iOS, corner smoothing, approximation CSS/SVG propre). Même style de coin partout, jamais de mélange dans un écran.
- **Rayons concentriques** pour tout élément imbriqué : rayon intérieur = rayon extérieur − bordure − padding (ex. 12 − 1 − 4 = 7). Jamais le même rayon copié sur la carte et son bouton, son image ou son champ.
- **Exception grands paddings** (règle 28) : conteneur serré (popover, menu, carte à faible padding) → formule obligatoire ; grand conteneur (dialogue, padding ≥ ~16px) → les contrôles gardent leur propre rayon, la formule ne doit pas l'écraser vers 0. Implémenter par variables partagées et `calc()`, pas par valeurs recopiées.
- **Boutons pilule** (règle 26) : icône concentrique à l'extrémité ronde par marge négative calculée ; correction optique du texte par la bande coupée, ratio (1 − π/4) : `--edge = r × (1 − π/4) × r / hauteur de la pilule`, appliquée au premier et au dernier enfant. Doit tenir icône à gauche/droite, sans icône, icône seule, et quand padding ou rayon changent.
- **Onglets « dossier »** (règle 24), si ce style est retenu : courbe inverse par dégradé radial sur boîte de la taille du rayon, anneau de bordure d'1px sur le cercle sans rupture de contour, stops adoucis de 0,2px, premier onglet actif géré par `:has()`.

#### A.1.4 Typographie et unités (règles 1, 16, 20, 21)

- Échelle typographique en **rem** (ou dynamic type natif) : le texte suit le réglage de police de l'utilisateur. Largeurs de layout en **% / fluide**, aucun débordement à ~360px ; **px** réservé aux bordures et ombres ; **vw** aux sections plein écran ; **em** au padding des boutons. Attention au piège em qui se cumule à l'imbrication (16 × 1,5³ = 54px).
- Texte des champs de formulaire **≥ 16px**, sinon iOS zoome au tap (règle 5).
- Chiffres en **tabular-nums** partout où ils changent ou s'alignent : compteurs, prix, scores, tableaux (règles 2, 21).
- Les familles de caractères exactes sont un choix de phase 0 à faire valider ; le guide impose en revanche l'auto-hébergement et un nombre de graisses limité (règle 30, point 29).

#### A.1.5 Ombres : profondeur en trois couches (règle 29)

- Chaque niveau d'élévation combine **ombre ambiante douce + ombre de contact serrée + reflet de bord subtil**. Pas d'ombre unique plate.
- Système cohérent entre composants et surfaces : un même niveau d'élévation a la même ombre dans les applications, sur le site et dans la boutique.
- En thème sombre, la hiérarchie passe d'abord par la luminosité des surfaces (A.1.1), les ombres restent discrètes.

#### A.1.6 Motion : ressorts, durées, stagger, reduced-motion (règles 2, 8, 12, 15)

- **Aucun easing linéaire**, aucun ease-in-out par défaut non réfléchi. Deux ressorts de référence : vif **spring(380, 26)** — approximation CSS `transform 280ms cubic-bezier(0.22, 1, 0.36, 1)` — pour les petites entrées (cartes, notifications, modales, morphing bouton → statut) ; doux **spring(170, 21)** pour les grands déplacements.
- Durée de référence des petites entrées : **~280 ms**. Départ rapide, pose douce et nette, léger overshoot (~5 %).
- **Stagger** : les éléments d'une liste ou d'un groupe n'arrivent jamais en bloc ; délai progressif par index (ex. i × 70 ms).
- Toutes les animations sont **interruptibles** : un nouveau tap repart de la position courante, jamais d'un saut.
- **`prefers-reduced-motion` respecté partout** : chaque animation du système a son équivalent réduit ou instantané.
- Motion blur discret sur les déplacements rapides si la fluidité le permet ; son d'atterrissage uniquement discret, désactivable et respectueux du mode silencieux.
- Tokens motion nommés : `motion/spring-vif`, `motion/spring-doux`, `motion/duree-entree`, `motion/stagger`, réutilisés par tous les composants.

### A.2 Composants de base, avec leurs états complets

Chaque composant est livré avec **tous ses états** (règle 4) : repos, pressé, focus, désactivé avec la raison visible, chargement, erreur, succès — et ses animations des règles 2, 8 et 14. Un composant sans ses états n'est pas terminé.

#### A.2.1 Boutons calculés (règles 1, 9, 14, 26)

- Padding latéral calculé, pas fixe : `padding-inline = padding-block + (1lh − 1cap) / 2` ; padding vertical en **em** (ex. 0,5em) pour que le bouton grandisse avec son texte.
- Icône dans le bouton : marge négative calculée `margin-inline-start = padding-block − padding-inline`, espace égal tout autour de l'icône à toutes les tailles.
- Variantes pilule selon A.1.3 (règle 26).
- Zone tactile minimale **44×44 pt iOS / 48×48 dp Android** (≥ 8dp entre cibles voisines), **24×24 px** minimum web — sans grossir l'icône visible : zone invisible centrée autour (règle 9).
- États : pressé = léger rétrécissement puis rebond (règle 2) ; action en cours = état « en cours… » avec spinner puis confirmation, double soumission impossible (règle 14) ; désactivé = raison affichée (règle 4) ; action destructrice = confirmation par maintien ~1,2 s avec remplissage de progression, relâcher tôt annule (règle 8).
- Bouton magnétique et halo spotlight : desktop uniquement, décalage max 10px, jamais au tactile (règles 2 et précisions annexe 1). Bouton dépliant : révélation au hover **et** au `:focus-visible`.

#### A.2.2 Champs de formulaire mobiles (règle 5)

- Labels flottants dans le champ, jamais supprimés : au tap, le label monte et rétrécit.
- Dates proches d'aujourd'hui : calendrier. Date de naissance : un seul champ numérique JJ/MM/AAAA, pavé numérique, âge calculé affiché.
- Pas de petits boutons radio : grands toggles/segments tactiles.
- Texte de saisie ≥ 16px ; action principale (Enregistrer/Payer) épinglée en bas, zone du pouce — au-dessus de la safe area (règle 46).
- Erreur : message inline persistant sous le champ, en mots simples, qui dit quoi corriger ; le champ secoue **et** explique (règle 14). Jamais de bulle ou toast éphémère à la place.
- Feedback en temps réel pendant la frappe quand il aide (règle 8), sans punir l'utilisateur avant la fin de sa saisie.

#### A.2.3 Toasts morphés (règles 18, 20)

- Quatre états distincts : erreur, avertissement, info, succès. Transitions morphées avec physique de ressort (effet liquide), jamais d'apparition sèche.
- Actions dans le toast quand elles ont du sens : annuler, réessayer, partager.
- Opérations asynchrones : un seul toast qui se transforme chargement → succès/erreur (promise toast).
- Garde-fous : durée de lecture suffisante, pause au survol/focus, annonce aux lecteurs d'écran ; le toast ne remplace ni l'erreur inline des formulaires ni une erreur critique exigeant une action.
- Icône alignée par le calcul sur la première ligne (règle 20) : conteneur `align-items: start`, `margin-block: calc((1lh − taille) / 2)`, `margin-inline: calc((1cap − taille) / 2)`, padding horizontal compensé `calc(py + (1lh − 1cap) / 2)`. Même règle pour notifications, lignes de liste et alertes.

#### A.2.4 Toggles, onglets, navigation (règles 2, 3, 23, 27, 46)

- Toggle : le rond glisse, il ne saute pas (règle 14).
- Onglets : l'indicateur/surlignage glisse vers le nouvel onglet ; le sens du glissement suit le sens de navigation (règle 2). Onglets dossier selon A.1.3 si retenus (règle 24).
- Listes de navigation et menus : **aucune zone morte** — chaque gap appartient au lien du dessous (`::before`, hauteur = gap), hover continu, clic dans le gap efficace, au curseur comme au doigt (règle 23).
- App shell : le bouton de repli de sidebar reste **ancré à sa place** dans les deux états pendant que sidebar et contenu glissent autour ; transitions de largeur synchronisées entre sidebar, en-tête, onglets et contenu ; onglets dynamiques animés de la même façon (règle 27).
- **Safe areas** (règle 46) : fonds bord à bord, mais aucun contrôle sous l'indicateur Home (inset bas 34 pt sur iPhone Face ID en portrait) ni sous l'encoche/Dynamic Island ; valeur système (`safeAreaInsets` / `env(safe-area-inset-*)`), jamais un nombre fixe codé en dur.
- Écrans de réglages et menus (règle 3) : groupes sous titres de section, valeur courante affichée dans la ligne (« Langue — Français »), chevron = « cette ligne ouvre un écran », action directe sans flèche, action risquée en rouge, en bas, sans flèche, séparée — avec, si retenu, les rayures de danger de la règle 22.

#### A.2.5 Listes et collections (règles 2, 8, 19, 30)

- Tri animé : chaque ligne glisse à sa nouvelle position. Glisser-déposer : les autres éléments s'écartent. Multi-sélection : les éléments attrapés se rassemblent en une pile (règle 8).
- **Rien ne bouge sous le pointeur** (règle 19) : une ligne supprimée s'estompe mais garde son espace ; l'espace ne se referme, en court ease-out, qu'après le départ du pointeur ou du doigt. Annulation possible. Aucune action destructrice ne doit arriver sous le tap suivant.
- Suppression du dernier élément : repli ~200 ms, état vide qui monte ~220 ms, sans saut (règle 8). Undo animé : l'élément sort et peut revenir (règle 2).
- Barre d'outils flottante sensible à la sélection ; swipe-to-action progressif (glisser → révéler → snap) ; overscroll élastique (règle 8).
- Listes longues virtualisées, pagination par curseur côté données (règle 30 points 5 et 23 ; précisions annexe 1).

#### A.2.6 Compteurs, icônes, motifs (règles 20, 21, 22)

- **Chiffres qui roulent** (règle 21) pour compteurs, statistiques, prix qui changent, scores : colonne 0-9 clippée à une ligne par position, une variable porte la valeur, `round()`/`mod()` extraient les chiffres, `clamp()` replie les positions non atteintes, transition ~0,6 s, tabular-nums, valeur réelle exposée aux lecteurs d'écran, reduced-motion respecté.
- **Icônes alignées par le calcul** (règle 20) dans toutes les rangées icône + texte, y compris multiligne ; morphing d'icône vers l'état suivant (hamburger → X, rotation ±45° en 300 ms).
- **Motifs de fond** (règle 22) : grille/points alignés sur la grille du layout, estompés aux bords par masque, lumière suivant le pointeur en bonus desktop ; états indisponibles/réservés en rayures diagonales lisibles d'un coup d'œil (pas seulement grisés) ; zone de danger en rayures rouges en fondu ; masque en « trou » autour des titres, jamais de motif qui traverse le texte.

### A.3 Patterns d'écrans

#### A.3.1 Les 7 états, sur chaque écran (règle 4)

Chaque écran et chaque flux est conçu dans ses sept états dès la maquette, pas après :

1. **Vide** : dit quoi faire ensuite.
2. **Chargement** : montre la progression.
3. **Erreur** : dit ce qui s'est passé et comment corriger.
4. **Succès** : confirme que ça a marché, pour que personne ne tape deux fois.
5. **Désactivé** : montre pourquoi le bouton est verrouillé.
6. **Hors ligne** : garde ce qui a déjà été vu, dit qu'on est hors ligne, propose de réessayer.
7. **Squelette** : montre la mise en page avant l'arrivée du contenu, aux formes de la page qui arrive ; transition squelette → contenu en fondu, mêmes bornes, aucun saut de mise en page (règles 8, 14 ; précision annexe 1 : la vitesse perçue dépend de ce qu'on voit pendant l'attente).

#### A.3.2 Feedback immédiat, anti-double-clic (règles 2, 8, 14)

- Chaque action répond immédiatement : like/favori qui éclate en particules avec compteur qui défile ; bouton d'envoi/paiement en « en cours… » puis confirmation ; toggle qui glisse ; champ en erreur qui secoue et explique.
- Mise à jour optimiste quand elle est sûre : écran mis à jour en 0 ms, synchronisation en arrière-plan, retour arrière propre et visible si la requête échoue — jamais laisser croire que c'est enregistré (règle 30 point 14, précision annexe 1).
- Particules de tâche accomplie : décoratives, rapides (~360 ms), jamais bloquantes (règle 8).
- Étapes connectées : les indicateurs de progression relient les étapes terminées à la suivante (règle 8).

#### A.3.3 Écrans types à livrer avec le design system

Avant de coder la première application, le design system inclut des écrans types rendus dans tous leurs états, qui serviront de référence : accueil/liste, détail, formulaire complet, réglages, connexion/inscription, écran vide, écran d'erreur, hors ligne. Chaque écran type n'utilise que tokens et composants de la bibliothèque — c'est la démonstration de la règle 47.

### A.4 Déclinaison site internet et boutique en ligne

Le site et la boutique utilisent **les mêmes tokens et composants** ; ce qui change, ce sont les mises en page et les patterns propres au web marchand :

- **Pages du site** : hero avec motif de fond aligné sur la grille et masque autour du titre (règle 22), sections espacées sur l'échelle de 8, typographie fluide, aucun débordement à 360px (règle 16), navigation sans zones mortes (règle 23), zones tactiles respectées au mobile (règle 9).
- **Fiches produit** : prix en tabular-nums, chiffres qui roulent quand le prix change (mensuel/annuel, règle 21), images WebP/AVIF lazy-loadées hors écran (règle 30 points 2 et 15), états de disponibilité en rayures diagonales si indisponible/réservé (règle 22), bouton d'achat avec feedback immédiat et anti-double-clic (règle 14).
- **Panier** : lignes qui ne bougent pas sous le pointeur à la suppression, undo animé (règles 19 et 2), totaux en tabular-nums, état vide qui dit quoi faire (règle 4).
- **Checkout** : formulaire mobile selon A.2.2, action de paiement épinglée en zone du pouce au-dessus de la safe area, état « en cours… » puis confirmation, double soumission impossible (règles 5, 14, 46) ; côté serveur, le paiement est piloté par webhooks signés et idempotents, jamais par la page de succès (règle 39, partie B).
- **Compte client et réglages** : pattern réglages de la règle 3, valeurs courantes affichées, action risquée isolée en bas.
- Performance web dès la conception : rendu serveur/build, JS découpé par page, scripts tiers après la page, statiques sur CDN avec cache navigateur, polices auto-hébergées (règle 30 points 6, 20, 21, 22, 27, 29).

---

## Partie B — Architecture et construction des applications depuis zéro

Le recodage part d'un socle décidé avant la première fonctionnalité. Chaque décision ci-dessous renvoie à sa règle de la partie C. Le fil conducteur, venu de la série serveur : **complexité proportionnée** — construire ce qui protège les utilisateurs et l'argent dès le départ, refuser ce qui ne sert qu'à grande échelle (microservices, sharding, multi-région, Redis prématuré, backend séparé : annexe 1).

### B.1 Forme générale : monolithe modulaire, abstractions nettes (règle 45)

- **Une application déployée une fois**, découpée à l'intérieur en modules à frontières claires (auth, facturation, e-mail, réservations…) derrière des interfaces simples : `sendEmail(user, …)` cache SMTP, authentification et retries. Changer une partie ne touche que cette partie — bon pour les humains et pour l'IA qui lit le code.
- Fonctions serveur de la plateforme plutôt que backend séparé, tant qu'un client mobile ne doit pas partager le backend ou que des jobs ne dépassent pas les limites de la plateforme (annexe 1).
- **Code mort interdit dès le départ** (règle 36) : anciennes implémentations, champs inutilisés et logique dupliquée donnent à l'IA « plus de réponses possibles » — l'ancien champ `price` gardé à côté de `amount` a fini choisi, ventes à perte. Une seule source de vérité par logique métier ; nettoyage périodique relu avant suppression.
- Architecture = décisions et compromis, pas collection de buzzwords (règle 13) : besoins d'abord, responsabilités séparées, complexité justifiée par la taille réelle.

### B.2 Authentification louée, autorisation maison (règle 35)

- **Login délégué à un fournisseur éprouvé** (Supabase Auth, Clerk, Firebase, Auth0 — choix à faire valider) : hashing correct, liens de reset expirants, sessions terminées au logout, limite d'essais ratés, vérification d'e-mail, connexion sociale. Ne pas réécrire ces six sujets de sécurité.
- **L'autorisation reste le travail du code** : l'auth dit qui est l'utilisateur, pas ce qu'il a le droit de voir. Vérification côté serveur/base sur chaque ressource (Row Level Security ou équivalent), jamais seulement masquer dans l'interface. Tests d'accès croisé entre deux comptes dès le socle.

### B.3 Données : normalisées, migrées, environnements séparés (règles 37, 40, 44)

- **Base normalisée** (règle 44) : chaque information stockée exactement une fois, liée par clé étrangère (`users.id` ← `messages.user_id`), contraintes en base. Dénormalisations seulement volontaires et documentées (prix figé au moment de la commande).
- **Environnements séparés** (règle 40) : le code local ne pointe jamais sur la base de production. Base locale ou projet dev séparé ; le schéma n'évolue que par **migrations versionnées** avec le code, testées en local, appliquées au déploiement ; renommages en deux déploiements (ajouter la nouvelle colonne, retirer l'ancienne plus tard).
- **Écritures de production jamais à l'aveugle** (règle 37) : l'IA n'est pas connectée à la prod ; elle écrit la requête, l'humain exécute après trois contrôles — version SELECT d'abord (voir les lignes touchées), explication par une autre IA qui n'a pas vu la conversation, transaction BEGIN…ROLLBACK avec comptages avant/après, COMMIT seulement quand le résultat est le bon. Garde-fous sur DELETE/UPDATE sans WHERE.
- Pagination par curseur et totaux par count exact ; index sur les colonnes filtrées/triées, y compris les clés étrangères que Postgres n'indexe pas ; pool de connexions, pooler transaction si accès direct type Prisma/Drizzle (règle 30 points 5, 17, 25 ; précisions annexe 1).

### B.4 Concurrence et paiements : atomique, idempotent, webhooks (règles 31, 39)

- **Race conditions traitées à la conception** (règle 31) : partout où une ressource limitée ou un état partagé est lu puis modifié — places restantes, réservation du même créneau, paiements, inscriptions, compteurs, soldes — interdire le « lire, vérifier, écrire » en étapes séparées. Vérification + écriture en une seule opération atomique (UPDATE conditionnel, verrou de ligne, contrainte d'unicité). Test de référence : deux requêtes concurrentes sur la dernière place, une seule réussit, l'autre reçoit un refus propre.
- **Idempotence** des soumissions répétées : double-clic et retry réseau ne doublent ni débit ni inscription ; clés d'idempotence sur les paiements et écritures rejouables.
- **Paiements pilotés par webhooks** (règle 39) : la page de succès est informative, le webhook signé est la source de vérité. Signature vérifiée, réponse rapide (200) et traitement en tâche de fond, idempotence car le fournisseur réessaie jusqu'à 3 jours. Renouvellements et cartes refusées gérés par les mêmes webhooks.
- Timeouts sur chaque appel externe (indicatif : paiements 10 s, e-mail 5 s, IA 10 s ou plus) avec plan B ; un timeout ne veut pas dire « ça n'a pas eu lieu » — vérifier avant de re-débiter (règle 30 point 12, annexe 1).

### B.5 Protection des endpoints : rate limiting (règle 11)

- Limite de débit par client/utilisateur/IP sur les endpoints publics et sensibles (authentification, formulaires, recherche, API, et en priorité les endpoints IA payants) : un client abusif ne sature pas le serveur, les utilisateurs légitimes ne tombent pas en 503. Bannir une IP ne suffit pas, elle change en une seconde.
- Surplus rejeté proprement en **429** avec message compréhensible. Limites adaptées à l'usage légitime (IP partagées/NAT, pics après envoi d'e-mails ou ouverture d'inscriptions). Algorithmes possibles : leaky/token bucket, fenêtre fixe ou glissante ; firewall de plateforme accepté (annexe 1).

### B.6 Qualité du code dès le premier commit (règles 33, 34, 36)

- **Type-safety complète** (règle 33) : typage statique strict, types générés depuis le schéma base/API (pas recopiés), vérification de types en CI qui bloque le déploiement, validation à l'exécution aux frontières (formulaires, webhooks, API externes).
- **Tests de régression ciblés** (règle 34) : quelques tests sur ce qui rapporte ou fait perdre des utilisateurs (inscription, connexion, checkout, fonctionnalité payante), assertions sur les résultats métier exacts, variantes critiques (avec/sans promo, deux acheteurs sur le dernier article), lancés à chaque changement en CI. Pas de course aux 100 % de couverture ; ne jamais laisser l'IA modifier les tests pour les faire passer.
- Hygiène continue : dépendances inutilisées supprimées, code mort nettoyé (règles 30 point 11, 36).

### B.7 Observabilité, alertes, heartbeat (règles 13, 32, 43)

- **Error tracking front + back dès le socle**, alertes sur les seuils critiques reçues par quelqu'un qui peut agir ; logs structurés et cherchables, métriques, traces des requêtes lentes. Objectif : identifier le composant coupable en minutes — scénario « 3 h du matin, tout tombe, que sais-tu en 2 minutes ? ». Filtrer secrets et données personnelles des rapports d'erreur.
- **Alertes d'abord, dashboards ensuite** (annexe 1) : trois alertes pour commencer — application down, erreurs qui sautent, checkout en échec ; endpoint `/health` qui ne dit OK que si application **et** base répondent.
- **Heartbeat sur chaque tâche planifiée** (règle 32) : rappels, rapports, nettoyages, synchronisations envoient un ping de fin d'exécution ; alerte si le ping est absent ou en retard. Surveiller l'absence d'événements, pas seulement les erreurs.
- **Plan de panne écrit avant la panne** (règle 43) : confirmer soi-même, page de statut du fournisseur, CPU/mémoire application et base, logs récents ; déploiement récent cassé → rollback d'abord, comprendre après. Ne jamais coller mots de passe, clés ou données clients dans un agent IA pendant le diagnostic.

### B.8 Sauvegardes, dépenses, IA (règles 38, 41, 42)

- **Sauvegardes restaurées pour de vrai** (règle 38) : plan vérifié (quotidien ? point-in-time ? rien ?), fichiers uploadés couverts ou non — en général pas dans la sauvegarde base —, exercice d'incendie : restauration dans un projet test, chronométrée, perte maximale et durée d'indisponibilité connues et notées.
- **Alertes de dépenses et plafonds** (règle 41) sur chaque service payant (hébergeur, base, IA) ; plafond dur au niveau où l'on préfère être down plutôt que payer ; boucles de retry bornées.
- **Si fonction IA lisant du texte externe** (règle 42) : bornes serveur sur chaque action (coupon ≤ 20 %, remboursement = validation humaine), permissions minimales, confirmation humaine sur l'irréversible. Le prompt système n'est pas un verrou.

### B.9 Performance dès la conception (règle 30, règles 7 et 13)

La checklist des 31 points de la règle 30 est une **checklist de construction**, pas de rattrapage : squelettes de chargement ; images WebP/AVIF ; pas d'appel API en double ; debounce recherche/autocomplétion ; pagination des gros résultats ; statiques sur CDN ; travail lent en queue d'arrière-plan (jobs idempotents, car réessayés) ; pas de N+1 ; Brotli/Gzip ; cache des données chaudes le moment venu — CDN d'abord, Redis seulement quand le besoin est prouvé, jamais de cache partagé sur du personnel ; dépendances inutilisées supprimées ; timeout sur chaque API externe ; réponses IA en streaming ; mise à jour optimiste de l'écran ; lazy-load des images hors écran ; requêtes indépendantes en parallèle ; index sur les colonnes requêtées ; traces des requêtes lentes ; serveurs proches de la base (une seule région, fonctions à côté de la base — piège Vercel Washington + base à Francfort) ; rendu serveur/build ; scripts tiers après la page ; JS découpé par page ; listes longues virtualisées ; seules les colonnes nécessaires ; pool de connexions ; re-renders inutiles coupés ; cache navigateur des statiques ; load balancing quand il y a plusieurs instances ; polices auto-hébergées, moins de graisses ; mesure de la vitesse réelle des utilisateurs ; tests sur téléphones et réseaux lents.

Architecture qui tient la charge (règle 7), proportionnée : load balancer et scaling horizontal quand le trafic l'exige, pooler de connexions, cache, CDN — et savoir ce qui casse en premier à 10× et 100× sans construire l'infrastructure de 100× dès le premier jour.

### B.10 Déploiement sans coupure, rollback et hébergement (règles 6 et 49)

- Pipeline CI/CD : tests → build → déploiement → vérification. Déploiement progressif (rolling, blue-green ou canary 5 % → 25 % → 50 % → 100 % selon la taille), health checks, drainage des connexions.
- **Rollback en moins d'une minute**, connu et testé avant d'en avoir besoin ; se rappeler qu'il annule le code, pas la base — d'où les migrations compatibles et additives pendant la coexistence ancien/nouveau code (règles 6 et 40).
- Vérification post-déploiement et alertes branchées sur le déploiement : savoir qu'il faut rollback avant le premier client qui se plaint (règles 13 et 43).
- **Hébergement décidé avant la mise en production** (règle 49) : si les applications, le site et la boutique partagent un seul serveur (VPS unique, une IP publique), chacune vit isolée dans ses conteneurs Docker avec un `docker-compose` par projet, redémarrable sans toucher aux autres. Un enregistrement DNS A par domaine, tous vers la même IP ; un reverse proxy (Traefik par exemple) seul à écouter 80/443, routage par nom de domaine via les labels du compose, HTTPS automatique Let's Encrypt — à condition que le DNS pointe déjà vers le serveur. Isolation réseau : réseau proxy partagé (seul le conteneur web de chaque projet y est branché) et réseau interne propre à chaque projet où vit sa base ; les bases ne se parlent jamais entre projets. Pare-feu ouvert seulement sur 22 (SSH), 80 et 443, et **aucun port publié** pour les applications et les bases — un port publié contourne le pare-feu, seul le reverse proxy publie. Ressources partagées bornées : limites par conteneur (`mem_limit`, `cpus`), rotation des logs (`max-size`/`max-file`), surveillance mémoire/processeur/disque — une application qui s'emballe ne doit pas emporter les autres. Le choix VPS conteneurisé ou plateforme se propose et se valide avec Baptiste (note pour Claude Code) ; dans les deux cas, isolation et limites dès le départ.

---

## Partie C — Les 49 règles détaillées

Le détail de fond, règle par règle, regroupé par thème. La numérotation est celle de la collecte ; chaque règle donne sa source, son principe, le détail complet avec valeurs et formules, ce qu'il faut appliquer dès la construction — dans le design system, dans le code, ou les deux — et les pièges signalés par les sources.

### C.1 Interface, mouvement et micro-interactions

Ce qui bouge, ce qui répond au doigt et au curseur, et la qualité du mouvement : animations présentes, feedback immédiat, courbes d'easing, stabilité de la coquille.

Règles de cette partie : 2, 8, 12, 14, 15, 18, 19, 21, 27.

#### Règle 2 — 13 micro-animations à intégrer aux composants

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dguz5q4OWCC/ (@ibrahima.decode,
  « Joli... mais ça bouge mal », partie 1), reçu le 2026-12-14.
- Principe : chaque interaction des nouveaux composants est
  animée dès leur construction au lieu de changer d'un coup. Les 13 micro-animations :
  1. Bouton pressé : au clic/tap, le bouton rétrécit un peu puis rebondit.
  2. Onglet glissant : le surlignage/indicateur glisse vers le nouvel
     onglet au lieu de sauter.
  3. Compteur animé : quand un nombre change, il défile jusqu'à la
     nouvelle valeur au lieu d'être remplacé d'un coup.
  4. Carte extensible : la carte s'agrandit depuis sa place, sans
     déplacer brutalement les autres.
  5. Bouton aimanté : le bouton se penche/se déplace légèrement vers le
     curseur (desktop, hover).
  6. Projecteur souris : un halo éclaire l'endroit exact sous le curseur
     (desktop, hover).
  7. Icône qui se transforme : l'icône se transforme en la suivante
     (ex. hamburger → croix) au lieu d'être échangée sèchement.
  8. Bouton dépliant : le libellé/l'élément ne s'affiche que quand on en
     a besoin (hover/focus), en se dépliant.
  9. Sens du glissement : les transitions d'écran glissent dans le sens de
     la navigation (avant = vers la gauche/entrée par la droite, retour =
     inverse).
  10. Tri animé : quand l'ordre d'une liste change, chaque ligne se
      déplace visiblement vers sa nouvelle position.
  11. Glisser-déposer : pendant le drag, les autres éléments s'écartent
      pour montrer l'emplacement de dépôt.
  12. Animation interruptible : une nouvelle interaction relance/réoriente
      l'animation immédiatement, sans attendre sa fin.
  13. Annulation animée : à la suppression, l'élément part en glissant et
      peut revenir à sa place si on annule (undo visible).

##### À appliquer dès la construction

- **À construire ainsi :** pour chaque interaction de ce type
  (boutons, onglets, compteurs/statistiques, cartes dépliables, icônes à
  états, navigation avant/retour, listes triables ou réordonnables,
  suppressions), l'animation correspondante est-elle présente, fluide et
  interruptible ? Les points 5, 6 et 8 ne concernent que les contextes
  avec curseur/hover. Éviter aussi les changements d'état encore
  instantanés (« secs ») qui relèvent de cette liste.

#### Règle 8 — 11 micro-interactions supplémentaires pour le ressenti

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dgz3A-WSu2P/ (@shiv.remastered,
  « Your website doesn't look cheap. It moves cheap. Part 2 »),
  reçu le 2026-12-14.
- Principe : design et fonctions identiques, seuls les mouvements changent
  — c'est ce qui fait « premium » plutôt que « cheap ». Les 11 :
  1. Changement de thème animé : le nouveau thème se révèle depuis
     l'endroit exact du clic/tap sur le toggle.
  2. Indicateurs de progression connectés : relier chaque étape terminée
     à la suivante pour que la progression paraisse continue (steppers,
     assistants en plusieurs écrans).
  3. Transition skeleton → contenu : les placeholders fondent dans le
     contenu réel, mêmes dimensions, aucun saut de layout, pas de flash.
  4. Feedback de saisie en temps réel : montrer les critères se valider
     pendant la frappe (ex. exigences de mot de passe), pas après l'envoi.
  5. Overscroll élastique : en fin de liste, une légère résistance puis
     retour en ressort.
  6. Swipe-to-action : révéler l'action progressivement pendant le swipe
     (drag → reveal → snap), pas d'apparition d'un coup.
  7. Maintenir pour confirmer : pour les actions destructrices, maintien
     ~1,2 s avec progression de remplissage ; relâcher trop tôt annule.
  8. Barre d'outils flottante liée à la sélection : amener les contrôles
     au niveau du texte/élément sélectionné.
  9. Feedback en particules : petite célébration discrète quand une
     tâche est terminée (décoratif, s'efface vite, ~360 ms).
  10. Empilement multi-sélection : quand on déplace plusieurs éléments
      sélectionnés, ils se rassemblent en une seule pile sous le doigt/
      curseur.
  11. Transition vers l'état vide : quand le dernier élément disparaît,
      il se replie (collapse ~200 ms) et l'état vide prend sa place
      naturellement (rise ~220 ms), sans saut.

##### À appliquer dès la construction

- **À construire ainsi :** pour chaque interaction de ce type présente
  (thème clair/sombre, steppers, chargements, formulaires, listes,
  swipe, suppressions, sélection de texte/éléments, complétion de
  tâches), l'animation correspondante existe-t-elle et est-elle soignée
  (pas de flash, pas de layout shift, pas d'apparition sèche) ? Complète
  la règle 2 (13 micro-animations) : appliquer les deux listes ensemble dès la construction des composants.

##### Liens avec les autres règles

règle 2 (13 micro-animations à intégrer aux composants).

#### Règle 12 — Qualité du mouvement : easing ressort, stagger, finitions

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfzhhR5FA4A/ (@gamitofx,
  « 3 details that make a UI animation feel premium »), reçu le 2026-12-14.
- Principe : même app, mêmes écrans, seul le mouvement change entre
  « cheap » et « premium ». Trois détails :
  1. Easing : bannir le linéaire (robotique) au profit de courbes ressort
     vivantes — valeurs montrées à l'écran : spring(k 170, c 21)
     (raideur 170, amortissement 21, ou équivalent plateforme).
  2. Stagger : ne pas tout faire bouger en même temps ; chaque élément
     arrive sur son propre temps, délai progressif (ex. i × 70 ms selon
     l'index).
  3. Les petits détails : léger overshoot (~5 % de dépassement), touche de
     motion blur pendant les déplacements rapides, et un son qui « atterrit »
     en synchronisation avec le mouvement.

##### À appliquer dès la construction

- **À construire ainsi :** définir les animations
  (transitions, entrées de listes/cartes, ouvertures de modales…) —
  easings linéaires ou par défaut « robotiques », éléments qui arrivent
  tous en bloc sans stagger, absence d'overshoot là où un ressort serait
  naturel. Garde-fous : motion blur seulement s'il ne coûte pas la
  fluidité, son uniquement s'il est discret, désactivable et respectueux
  du mode silencieux ; tout doit rester interruptible (règle 2) et
  respecter prefers-reduced-motion. Complète les règles 2 et 8 : appliquer
  les trois ensemble (quelles animations existent, et leur qualité).

##### Liens avec les autres règles

règle 2 (13 micro-animations à intégrer aux composants).

#### Règle 14 — Feedback immédiat : 5 micro-interactions qui évitent le double-clic

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg2q46jhs9b/ (@ibrahima.decode,
  « Joli... mais ça bouge mal », partie 2), reçu le 2026-12-14.
- Principe : on clique « Payer », rien ne se passe, on reclique — une
  micro-interaction vaut de l'argent quand elle dit « c'est en cours, ne
  touche à rien ». Cinq détails :
  1. Like qui éclate : le cœur éclate (particules) et le compteur défile,
     au lieu de simplement passer au rouge.
  2. Squelette de chargement : placeholders gris pendant le chargement,
     la place est déjà réservée, au lieu d'une page vide puis d'un saut.
  3. Champ qui secoue : en cas d'erreur, le champ secoue ET explique
     (« Il manque la fin de l'adresse (.com ?) »), pas un simple
     « Erreur ».
  4. Bouton qui charge : au clic, état « en cours… » avec spinner, puis
     « Payé ✓ » — empêche les doubles clics/soumissions.
  5. Interrupteur fluide : le rond de l'interrupteur (ex. mode sombre)
     glisse au lieu de sauter.

##### À appliquer dès la construction

- **À construire ainsi :** chaque action doit donner un feedback
  immédiat et visible — likes/favoris et leurs compteurs, chargements
  (skeleton, pas de page vide), erreurs de champ (secousse + explication
  précise et persistante), boutons d'action/envoi/paiement (état en cours
  + confirmation, double soumission impossible), interrupteurs/toggles
  (glissement). Recoupe les règles 2, 4 et 8 : appliquer en lien, sans les
  refaire ; l'accent ici est l'anti-double-clic et le feedback instantané.

##### Pièges et erreurs signalés par la source

- Champ qui secoue : en cas d'erreur, le champ secoue ET explique (« Il manque la fin de l'adresse (.com ?) »), pas un simple « Erreur ».
- À appliquer dès la construction : chaque action doit donner un feedback immédiat et visible — likes/favoris et leurs compteurs, chargements (skeleton, pas de page vide), erreurs de champ (secousse + explication précise et persistante), boutons d'action/envoi/paiement (état en cours + confirmation, double soumission impossible), interrupteurs/toggles (glissement).

##### Liens avec les autres règles

règle 2 (13 micro-animations à intégrer aux composants).

#### Règle 15 — La courbe d'easing fait le produit « cher »

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg586jXzTJR/ (@ranggaocstar,
  « Same UI. Different curve. »), reçu le 2026-12-14.
- Principe : même layout, mêmes polices, mêmes couleurs — 90 % de la
  différence entre produit à 100 M$ et projet d'école, c'est la courbe
  d'animation. Comparaison sur une carte de notification et un bouton qui
  se transforme en carte de statut :
  1. Linear : robotique, arrêt brutal.
  2. Ease-in-out (défaut CSS) : démarrage mollasson (« sluggish »).
  3. Spring(380, 26) : vif, net, « feels expensive », avec léger
     overshoot. Approximation CSS montrée à l'écran :
     `transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1)`
     (départ rapide, décélération longue et douce, ~280 ms).

##### À appliquer dès la construction

- **À construire ainsi :** définir les courbes utilisées
  — linear et ease-in-out par défaut à traquer, durées trop longues qui
  donnent l'impression de mollesse. Les entrées de cartes/notifications/
  modales et les morphings bouton → statut doivent partir vite et se
  poser en douceur (spring vif type 380/26 ou cubic-bezier(0.22, 1, 0.36, 1)
  ~280 ms). Affinage de la règle 12 (spring 170/21) : choisir la raideur
  selon le contexte — vif pour les petites entrées, plus doux pour les
  grands déplacements — mais jamais de linéaire ni de défaut mollasson.

##### Pièges et erreurs signalés par la source

- Affinage de la règle 12 (spring 170/21) : choisir la raideur selon le contexte — vif pour les petites entrées, plus doux pour les grands déplacements — mais jamais de linéaire ni de défaut mollasson.

##### Liens avec les autres règles

règle 12 (Qualité du mouvement : easing ressort, stagger, finitions).

#### Règle 18 — Toasts qui se transforment (morphing liquide, états complets)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfAElM2tVdE/ (@globbodev,
  présentation de Sileo, composant de toast React gratuit et open source
  MIT, github.com/hiaaryan/sileo), reçu le 2026-12-14.
- Principe : le toast se transforme comme un liquide (SVG « gooey » +
  vraie physique de ressort) au lieu d'apparaître/disparaître sèchement.
  Ce qu'il couvre :
  - Tous les états : erreur, avertissement, info, succès, beaux par
    défaut, zéro configuration.
  - Boutons dans le toast : annuler (undo), partager, réessayer —
    l'action est là où l'information arrive.
  - « Promise toasts » : on lui donne une promesse, il gère seul
    chargement → succès ou erreur (ex. « Réservation en cours… » →
    « Réservation confirmée » / « Paiement échoué »).

##### À appliquer dès la construction

- **À construire ainsi :** système de toasts/notifications éphémères —
  états complets et distincts, transitions morphées en ressort plutôt que
  fondu sec, actions intégrées quand elles ont du sens (undo/retry),
  enchaînement chargement → succès/erreur automatique pour les opérations
  asynchrones. Garde-fous : un toast qui disparaît ne remplace ni
  l'erreur inline persistante d'un formulaire (règle 5) ni une erreur
  critique qui exige une action ; durée de lecture suffisante, pause au
  survol/focus, accessibilité (annonce aux lecteurs d'écran). La
  bibliothèque Sileo est une option si l'app est en React, pas une
  obligation : l'équivalent maison au même niveau convient.

##### Pièges et erreurs signalés par la source

- Ce qu'il couvre : - Tous les états : erreur, avertissement, info, succès, beaux par défaut, zéro configuration.
- - « Promise toasts » : on lui donne une promesse, il gère seul chargement → succès ou erreur (ex.
- À appliquer dès la construction : système de toasts/notifications éphémères — états complets et distincts, transitions morphées en ressort plutôt que fondu sec, actions intégrées quand elles ont du sens (undo/retry), enchaînement chargement → succès/erreur automatique pour les opérations asynchrones.
- Garde-fous : un toast qui disparaît ne remplace ni l'erreur inline persistante d'un formulaire (règle 5) ni une erreur critique qui exige une action ; durée de lecture suffisante, pause au survol/focus, accessibilité (annonce aux lecteurs d'écran).

##### Liens avec les autres règles

règle 5 (Formulaires mobiles faciles à remplir).

#### Règle 19 — Rien ne bouge sous le pointeur (doigt ou curseur)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgY26Ing1Ys/ (@cielowebdesign),
  reçu le 2026-12-14. (La fin promeut des composants payants : hors sujet.)
- Principe : si la liste referme le trou dès qu'on supprime une ligne, les
  lignes sautent vers le haut et le tap suivant tombe sur une ligne qu'on
  voulait garder — on fait supprimer la mauvaise chose. La règle : rien ne
  bouge sous le pointeur.
  1. La ligne supprimée s'estompe (fade out) mais garde son espace : la
     liste conserve sa hauteur, le bouton suivant reste exactement où il
     était.
  2. Attendre que le pointeur quitte la zone.
  3. Refermer alors l'espace avec un court ease-out.
  Généralisé : tout élément qui change de taille au clic — d'abord tenir
  la mise en page, bouger ensuite (« hold the layout first, move it
  after »).

##### À appliquer dès la construction

- **À construire ainsi :** suppressions dans les listes, filtres/boutons
  qui changent de taille, éléments qui apparaissent/disparaissent près du
  point de tap — aucun déplacement de cible sous le doigt/curseur, aucune
  action destructrice qui se retrouve sous le tap suivant. Sur mobile,
  équivalent : différer le repli jusqu'à ce que le doigt ait quitté
  l'écran ou après un court délai sûr, avec annulation possible (lien
  avec l'undo animé de la règle 2 et le toast d'annulation de la règle 18).

##### Liens avec les autres règles

règle 2 (13 micro-animations à intégrer aux composants), règle 18 (Toasts qui se transforment (morphing liquide, états complets)).

#### Règle 21 — Chiffres qui roulent (compteurs animés chiffre par chiffre)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg2_u4BIeNN/ (@ariakitjs,
  « These rolling numbers are pure CSS »), reçu le 2026-12-14.
- Principe : quand un nombre change (abonnés, prix mensuel/annuel,
  likes), chaque chiffre roule vers sa nouvelle valeur comme un compteur
  mécanique, au lieu d'être remplacé d'un coup. Technique montrée, CSS
  pur sans JavaScript d'animation :
  - Chaque position (milliers, centaines, dizaines, unités) est une
    colonne 0-9 clippée à une ligne (overflow: clip, hauteur 1lh).
  - Une seule variable CSS porte la valeur ; round() et mod() extraient
    le chiffre de chaque position et déplacent la colonne en translate.
  - clamp() replie les positions que la valeur n'atteint pas (pas de
    zéros de tête, largeur et opacité suivent, fondu à l'apparition).
  - font-variant-numeric: tabular-nums : chaque chiffre même largeur,
    pas de tremblement horizontal.
  - Transition ~0,6 s sur le translate, désactivée si
    prefers-reduced-motion.

##### À appliquer dès la construction

- **À construire ainsi :** compteurs, statistiques, prix qui changent
  (ex. bascule mensuel/annuel), scores — roulement chiffre par chiffre
  ou équivalent plateforme, chiffres tabulaires, positions de tête qui se
  replient proprement, valeur lisible par les lecteurs d'écran (le vrai
  nombre, pas les colonnes), reduced-motion respecté. Affinage du
  compteur animé de la règle 2.

##### Liens avec les autres règles

règle 2 (13 micro-animations à intégrer aux composants).

#### Règle 27 — Le bouton de sidebar ne saute pas (app shell stable)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgAudA9CJwl/ (@ariakitjs,
  « Stop making your sidebar toggle jump around »), reçu le 2026-12-14.
  Démonstration visuelle sans narration : coquille d'application avec
  sidebar repliable et onglets dynamiques, montrée au ralenti (0,1x,
  transitions ~300 ms, rayon de coin 14px mis en évidence).
- Principe : quand on replie/déplie la sidebar, le bouton de bascule ne
  doit pas sauter d'un endroit à l'autre — il reste ancré à sa place
  pendant que la sidebar et le contenu glissent autour de lui. Même
  exigence pour le reste de la coquille : onglets dynamiques (ouverture,
  fermeture, création) et zones de contenu qui se redimensionnent en
  transition coordonnée et fluide, sans téléportation d'éléments ni
  sauts de mise en page.

##### À appliquer dès la construction

- **À construire ainsi :** sidebar/drawer repliable, panneaux latéraux,
  onglets dynamiques — position du bouton de bascule stable dans les deux
  états, transitions de largeur animées et synchronisées (contenu,
  en-tête, onglets), aucun élément qui saute ou change de place
  brutalement pendant l'animation. Lien avec la règle 19 (rien ne bouge
  sous le pointeur) : le bouton qu'on vient de cliquer doit rester sous
  le curseur/doigt pour pouvoir re-cliquer.

##### Liens avec les autres règles

règle 19 (Rien ne bouge sous le pointeur (doigt ou curseur)).

### C.2 Écrans, états, formulaires et navigation

Ce que l'utilisateur voit et touche : réglages lisibles, les sept états de chaque écran, formulaires mobiles, zones tactiles, zones mortes et safe areas.

Règles de cette partie : 3, 4, 5, 9, 23, 46.

#### Règle 3 — Écran de réglages (et listes de menu) lisible en 4 points

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfrIR-uo4xI/ (@uxy.app,
  « 4 steps to turn a plain settings screen into a clear one »),
  reçu le 2026-12-14.
- La règle, en 4 étapes :
  1. Sections : une longue liste de lignes (ex. 9 réglages d'affilée) est
     dure à balayer ; regrouper les lignes sous des titres de section
     (ex. Compte / Préférences / Assistance).
  2. Valeurs : afficher la valeur actuelle directement dans la ligne
     (ex. « Langue — English », « Apparence — Clair ») pour ne pas avoir
     à ouvrir l'écran juste pour vérifier.
  3. Flèches : une flèche/chevron signale « cette ligne ouvre un écran ».
     Sans elle, impossible de distinguer une ligne navigable d'une action.
     Corollaire : les actions directes qui n'ouvrent pas d'écran
     (ex. « Se déconnecter ») n'ont pas de flèche.
  4. Action risquée isolée : « Supprimer le compte » n'est pas un écran
     mais une action dangereuse — en rouge, tout en bas, sans flèche,
     séparée du reste.

##### À appliquer dès la construction

- **À construire ainsi :** écrans de réglages, profil, menus et listes
  de navigation — regroupement en sections titrées dès que la liste est
  longue, valeur actuelle visible dans la ligne quand elle existe,
  chevrons présents sur toutes les lignes qui ouvrent un écran et absents
  sur les actions directes, actions destructrices en rouge, en bas et
  isolées (jamais au milieu d'actions ordinaires).

##### Pièges et erreurs signalés par la source

- À appliquer dès la construction : écrans de réglages, profil, menus et listes de navigation — regroupement en sections titrées dès que la liste est longue, valeur actuelle visible dans la ligne quand elle existe, chevrons présents sur toutes les lignes qui ouvrent un écran et absents sur les actions directes, actions destructrices en rouge, en bas et isolées (jamais au milieu d'actions ordinaires).

#### Règle 4 — Les 7 états d'interface à toujours concevoir

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg7awift2o6/ (@abubakar_uiux,
  « Your app has 7 screens you never designed »), reçu le 2026-12-14.
- Principe : au-delà de l'écran « plein », chaque écran/flux doit couvrir
  7 états, chacun avec sa règle :
  1. Vide (Empty) : pas encore de données → dire quoi faire ensuite
     (message + action, ex. « Aucune tâche pour l'instant » + bouton).
  2. Chargement (Loading) : montrer la progression pour que l'attente
     paraisse plus courte.
  3. Erreur (Error) : dire ce qui n'a pas marché ET comment le corriger
     (ex. « Numéro de carte : il manque 1 chiffre »), pas un message vague.
  4. Succès (Success) : confirmer que ça a marché, pour que personne ne
     tape deux fois (ex. « Commande passée » + suite possible).
  5. Désactivé (Disabled) : montrer pourquoi un bouton est verrouillé
     (ex. « Se débloque quand l'e-mail est valide »), pas juste le griser.
  6. Hors ligne (Offline) : garder affiché ce que l'utilisateur a déjà vu
     (données en cache) et dire qu'on est hors ligne, avec réessai.
  7. Squelette (Skeleton) : montrer la structure/layout en placeholders
     avant l'arrivée du contenu.

##### À appliquer dès la construction

- **À construire ainsi :** pour chaque écran et chaque flux (listes,
  formulaires, paiements/envois, écrans dépendant du réseau), les 7 états sont conçus et respectent leur règle. Aucun écran ne doit être livré avec seulement l'état « plein », les erreurs sans explication ni correction,
  les boutons désactivés sans raison affichée, les chargements sans
  progression ni skeleton, et les pertes de contenu hors ligne.

##### Pièges et erreurs signalés par la source

- Erreur (Error) : dire ce qui n'a pas marché ET comment le corriger (ex.
- Éviter les écrans qui n'ont que l'état « plein », les erreurs sans explication ni correction, les boutons désactivés sans raison affichée, les chargements sans progression ni skeleton, et les pertes de contenu hors ligne.

#### Règle 5 — Formulaires mobiles faciles à remplir

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgzyYzsh5oY/ (@gadirlabs,
  « Spot the Problem in Claude's design » — formulaire « Your details »),
  reçu le 2026-12-14.
- Les correctifs, point par point :
  1. Labels flottants : mettre le label dans le champ pour gagner de la
     place sur mobile, mais ne pas le supprimer (accessibilité) — au tap,
     il remonte et rétrécit au-dessus de la saisie.
  2. Dates de naissance : les calendriers servent aux dates proches
     d'aujourd'hui, pas aux anniversaires lointains. Utiliser un seul
     champ de saisie (JJ/MM/AAAA) avec pavé numérique, et afficher l'âge
     calculé (« Vous avez 30 ans ») pour qu'une année fausse saute aux yeux.
  3. Choix tactiles : remplacer les petits boutons radio difficiles à
     toucher par de grands toggles/segments faciles à atteindre au doigt.
  4. Texte ≥ 16px dans les champs : en dessous, les iPhone zooment à
     chaque tap dans le champ.
  5. Bouton principal épinglé : « Enregistrer » fixé en bas de l'écran,
     dans la zone du pouce, pas perdu sous le dernier champ au bout du
     scroll.
  6. Erreurs persistantes en ligne : message d'erreur sous le champ, en
     mots simples, qui reste affiché — pas une bulle/toast qui disparaît.

##### À appliquer dès la construction

- **À construire ainsi :** tous les formulaires (profil, inscription,
  réservation, paiement…) — labels présents et accessibles sans gaspiller
  l'espace, saisie des dates adaptée à leur éloignement (naissance =
  saisie numérique + contrôle visible), cibles tactiles généreuses pour
  les choix, taille de texte des inputs ≥ 16px, action principale épinglée
  en bas, erreurs inline persistantes et compréhensibles.

##### Pièges et erreurs signalés par la source

- Erreurs persistantes en ligne : message d'erreur sous le champ, en mots simples, qui reste affiché — pas une bulle/toast qui disparaît.
- À appliquer dès la construction : tous les formulaires (profil, inscription, réservation, paiement…) — labels présents et accessibles sans gaspiller l'espace, saisie des dates adaptée à leur éloignement (naissance = saisie numérique + contrôle visible), cibles tactiles généreuses pour les choix, taille de texte des inputs ≥ 16px, action principale épinglée en bas, erreurs inline persistantes et compréhensibles.

#### Règle 9 — Zones tactiles (tap targets) assez grandes

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgxHNHURDZ_/ (@slavaux.en,
  « Tap targets too small », épisode 01), reçu le 2026-12-14.
- Principe : un doigt est plus large que l'icône (24 pt) ; sans zone
  tactile suffisante, on touche l'icône voisine par erreur. Tailles
  minimales de la zone touchable :
  - iOS : 44×44 pt (Apple HIG).
  - Android : 48×48 dp (≈ 9 mm, recommandation Google), avec au moins
    8 dp d'espace entre zones tactiles voisines.
  - Web : minimum 24×24 px CSS (d'après la légende du reel).
- Point clé : ne pas agrandir l'icône visible — la garder à sa taille
  (ex. 24) et l'entourer d'une zone touchable invisible, centrée, de la
  taille requise (padding / hitSlop / frame sans fond).

##### À appliquer dès la construction

- **À construire ainsi :** toutes les icônes et petits éléments
  interactifs (barres d'outils, cartes, listes, fermetures de modales,
  étoiles, toggles…) — zone touchable réelle mesurée dans le code
  (pas seulement la taille visuelle), espacements entre cibles voisines,
  et cas limites où deux cibles se chevauchent.

##### Pièges et erreurs signalés par la source

- - Principe : un doigt est plus large que l'icône (24 pt) ; sans zone tactile suffisante, on touche l'icône voisine par erreur.

#### Règle 23 — Aucune zone morte entre les liens (les gaps appartiennent au lien)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgpxtjKIS_q/ (@ariakitjs,
  « Day 1 of fixing Claude's mistakes » — la sidebar), reçu le 2026-12-14.
- Principe : dans une liste de liens (sidebar, menu) avec un gap entre
  éléments, l'espace entre deux liens appartient à la liste, pas à un
  lien : en traversant le gap, le hover clignote (s'éteint puis se
  rallume) et un clic dans le gap ne fait rien. Correctif : donner chaque
  gap au lien du dessous — un ::before sur chaque lien sauf le premier,
  positionné au-dessus de lui, de la hauteur exacte du gap :
  `li + li > a::before { content: ""; position: absolute; inset-inline: 0;
  bottom: 100%; height: var(--gap); }` (lien en position: relative).
  Résultat : le hover ne tombe jamais, et cliquer dans le gap ouvre le
  lien du dessous.

##### À appliquer dès la construction

- **À construire ainsi :** sidebars, menus, listes de navigation,
  rangées de boutons/onglets espacées — aucune zone morte entre éléments
  interactifs voisins, hover/focus continu en traversant les gaps, clic
  ou tap dans l'espace intermédiaire qui active l'élément visé (ou au
  minimum ne tombe pas dans le vide). Lien avec les zones tactiles de la
  règle 9 : ici, c'est l'espace entre cibles qui doit aussi répondre.

##### Pièges et erreurs signalés par la source

- Résultat : le hover ne tombe jamais, et cliquer dans le gap ouvre le lien du dessous.

##### Liens avec les autres règles

règle 9 (Zones tactiles (tap targets) assez grandes).

#### Règle 46 — Safe areas : aucun contrôle sous les gestes système

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DhBizCyRkCz/ (@slavaux.en,
  épisode 12), reçu le 2026-12-17.
- Principe : le layout partage l'écran avec les gestes système. Bouton
  collé au bord bas = indicateur Home par-dessus le libellé, swipe-up
  qui part à l'accueil. Safe area entre encoche/Dynamic Island en haut
  et indicateur Home en bas (inset bas 34 pt sur iPhone Face ID en
  portrait, inset haut variable selon modèle). Fond étendu bord à bord,
  contrôles interactifs au-dessus du guide. En code : valeur système
  (safeAreaInsets / env(safe-area-inset-*)), jamais un nombre fixe.

##### À appliquer dès la construction

- **À construire ainsi :** boutons d'action bas, barres de navigation, toasts et
  modales sur mobile ; fonds pleine page vs contenu contraint ; valeur
  système utilisée partout, pas de 34 codé en dur.

##### Pièges et erreurs signalés par la source

- En code : valeur système (safeAreaInsets / env(safe-area-inset-*)), jamais un nombre fixe.

### C.3 Géométrie, espacements et finitions visuelles

Le calcul plutôt que l'à-peu-près : paddings et alignements calculés, échelle d'espacement, unités, coins, motifs, profondeur, couleur et design system.

Règles de cette partie : 1, 10, 16, 17, 20, 22, 24, 25, 26, 28, 29, 47, 48.

#### Règle 1 — Padding des boutons calculé, pas en pixels fixes

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgbZ9n4ResX/ (@ariakitjs,
  « Claude is styling your buttons wrong »), reçu le 2026-12-14.
- La règle, en 3 étapes :
  1. Côtés : le padding horizontal doit compenser l'espace vide que la
     ligne de texte ajoute au-dessus des lettres, sinon l'espace visuel
     haut/bas et côtés est inégal dès que la taille du texte change.
     Formule : `padding-inline = padding-block + (1lh - 1cap) / 2`
     (line-height moins cap-height, divisé par 2), via `calc()` en CSS.
  2. Taille : exprimer le padding vertical en `em` (ex. `0.5em`), pas en
     pixels fixes, pour que tout le bouton scale proportionnellement avec
     la taille du texte.
  3. Icône : quand le bouton contient une icône (ex. pastille ronde à côté
     du texte), lui appliquer une marge négative calculée,
     `margin-inline-start = padding-block - padding-inline`, pour garder
     un espace égal tout autour de l'icône à toutes les tailles, au lieu
     d'ajuster à la main en pixels.

##### À appliquer dès la construction

- **À construire ainsi :** tous les boutons (primaires, secondaires,
  avec/sans icône, toutes tailles) — padding en unités relatives plutôt
  qu'en px fixes, côtés calculés avec la compensation lh/cap (ou
  équivalent plateforme), marges d'icône calculées plutôt que nudgées en
  dur ; tester en augmentant la taille de police : les proportions du
  bouton doivent rester équilibrées.

#### Règle 10 — Espacements sur une échelle unique (grille de 8)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgVo33kB_Tt/ (@designmotionhq,
  « Your layout isn't ugly. Your gaps are random »), reçu le 2026-12-14.
  (La fin du reel promeut un plugin payant : hors sujet, ne pas en tenir
  compte.)
- Principe : des écarts aléatoires (13px ici, 15px là, 19px sous les
  cartes) font « cheap » même si on ne sait pas dire pourquoi. Cinq règles :
  1. Une seule échelle : choisir chaque écart dans une échelle d'espacement
     unique, base 8 : 4, 8, 16, 24, 32, 48. Pas de 13, pas de 15.
  2. L'espace regroupe : l'espace à l'intérieur d'un groupe est plus petit
     que l'espace entre groupes (ex. 8px entre un label et son champ,
     32px entre sections) — l'œil voit les groupes sans séparateurs.
  3. Trois valeurs par écran suffisent : serré (8), par défaut (16),
     section (32). Chaque nouvel écart inventé ressemble à une erreur.
  4. Le padding suit la typographie : un titre de 16px a besoin d'environ
     32px de respiration en dessous ; un bouton à texte de 10px, d'environ
     10px de padding.
  5. Contrôle sur la grille : vérifier que positions et écarts tombent sur
     des multiples de 8.

##### À appliquer dès la construction

- **À construire ainsi :** définir les valeurs d'espacement
  réellement utilisées (marges, paddings, gaps) écran par écran et dans
  les tokens/styles partagés — valeurs hors échelle, nombre de valeurs
  distinctes par écran, hiérarchie intra-groupe < inter-groupes,
  respiration proportionnée à la taille des textes. Aucun écran livré avec des écarts « aléatoires » avec les valeurs fautives.

##### Pièges et erreurs signalés par la source

- Chaque nouvel écart inventé ressemble à une erreur.

#### Règle 16 — La bonne unité CSS au bon endroit (pas du px partout)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfuZApgB38D/
  (@codingwithabdullah, « CSS in 60s » ép. 08, « Stop using px for
  everything »), reçu le 2026-12-14.
- Principe : chaque unité a son rôle ; le px partout casse sur petit écran
  (débordement) et ignore les réglages de taille de police de
  l'utilisateur (accessibilité).
  - rem → tailles de texte : suit la taille de police racine, toujours
    prévisible, grandit quand l'utilisateur agrandit sa police.
  - % → layouts et largeurs : suit le conteneur parent, s'adapte quand
    l'écran rétrécit.
  - px → bordures et ombres : fixe, c'est voulu à cette échelle.
  - vw → sections plein écran : suit la largeur de l'écran.
  - em → padding des boutons : suit la taille du texte du bouton
    (recoupe la règle 1).
- Le piège em : em se cumule à l'imbrication (16 × 1,5 × 1,5 × 1,5 =
  54px) ; rem référence toujours la racine, donc stable.

##### À appliquer dès la construction

- **À construire ainsi :** définir les unités utilisées
  (ou équivalents plateforme : tailles de texte qui suivent le réglage
  système/dynamic type, largeurs fluides plutôt que fixes) — textes en px
  fixes insensibles au réglage utilisateur, largeurs fixes qui débordent
  sur petit écran (~360px), em imbriqués qui explosent. Tester petit écran
  et police système agrandie.

##### Pièges et erreurs signalés par la source

- - Le piège em : em se cumule à l'imbrication (16 × 1,5 × 1,5 × 1,5 = 54px) ; rem référence toujours la racine, donc stable.

##### Liens avec les autres règles

règle 1 (Padding des boutons calculé, pas en pixels fixes).

#### Règle 17 — Coins « squircle » : courbure continue plutôt qu'arc brutal

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg7S_iuE79j/ (@ductuyendesign,
  « Quick design tips » partie 66, « The Squircle »), reçu le 2026-12-14.
- Principe : un rectangle arrondi standard passe d'un bord droit à un arc
  de cercle d'un coup — la courbure saute de zéro à une valeur constante
  en un instant, ce qui donne un coin « dur ». Le squircle (superellipse
  |x|^n + |y|^n = 1, n = 4 ; n = 2 = cercle, plus haut = presque carré)
  commence à plier plus tôt, à « l'épaule » du coin : la courbure monte
  et redescend progressivement, d'où le coin plus doux des icônes
  premium (même taille extérieure, pli différent).

##### À appliquer dès la construction

- **À construire ainsi :** les coins des icônes, cartes, boutons et
  grandes surfaces utilisent-ils une courbure continue quand la plateforme
  le permet (coins continus iOS, corner smoothing type Figma, ou
  approximation propre en CSS/SVG) plutôt que de simples arcs ? Rayons
  cohérents d'un composant à l'autre, pas de mélange de styles de coins
  dans un même écran. Finition visuelle : ne pas en faire un chantier
  disproportionné si la plateforme ne le supporte pas nativement.

#### Règle 20 — Aligner les icônes par le calcul, pas avec align-items: center

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgJCtjkCLIQ/ (@ariakitjs, même
  auteur que la règle 1), reçu le 2026-12-14.
- Principe : `align-items: center` centre l'icône sur tout le bloc de
  texte — dès que le texte passe sur deux lignes, l'icône n'est plus sur
  la première ligne. La boîte flexible correcte aligne icône, texte et
  conteneur par le calcul, à toutes les tailles :
  - Conteneur : `align-items: start`, padding vertical en em
    (ex. --py: 0.75em), padding horizontal compensé
    `--px: calc(var(--py) + (1lh - 1cap) / 2)`, gap = --py.
  - Icône : centrée sur la hauteur de ligne de la première ligne par
    `margin-block: calc((1lh - var(--size)) / 2)`, et espace égal de
    chaque côté par `margin-inline: calc((1cap - var(--size)) / 2)`
    — pas de margin-top en px ajusté à la main, faux dès que la taille
    d'icône change (16/20/24px testés dans la vidéo).
  - Résultat : alignement tenu à chaque taille d'icône, chaque padding,
    chaque largeur de conteneur, texte sur une ou plusieurs lignes.

##### À appliquer dès la construction

- **À construire ainsi :** toutes les rangées icône + texte (toasts,
  notifications, lignes de liste, alertes, boutons avec icône en lien
  avec la règle 1) — icône alignée optiquement sur la première ligne,
  espaces égaux autour, marges calculées plutôt que nudgées en px.
  Tester texte multiligne et plusieurs tailles d'icône/police.

##### Liens avec les autres règles

règle 1 (Padding des boutons calculé, pas en pixels fixes).

#### Règle 22 — Motifs de fond qui suivent la mise en page (pattern + masque)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgtFC80CZwu/ (@ariakitjs,
  « Your UI looks cheap »), reçu le 2026-12-14.
- Principe : un motif de fond peut rendre une interface « chère », mais
  seulement s'il suit la mise en page. Quatre usages d'un même motif avec
  masque CSS :
  1. Hero : grille alignée (snappée) sur la mise en page, estompée sur
     les bords, avec une lumière qui suit le pointeur.
  2. Sélecteur de réservation : rayures diagonales sur les créneaux
     indisponibles — « réservé » doit avoir l'air réservé, pas juste être
     grisé.
  3. Zone de danger : rayures rouges qui s'intensifient en fondu vers le
     bouton de suppression — le danger se voit avant de lire.
  4. Hero sur dégradé : points avec un « trou » (masque) autour du titre,
     pour que le texte respire au lieu d'être traversé par le motif.

##### À appliquer dès la construction

- **À construire ainsi :** fonds et surfaces vides qui font « cheap »,
  motifs alignés sur la grille du layout (pas décoratifs au hasard),
  estompage aux bords, états indisponibles/réservés lisibles d'un coup
  d'œil (rayures ou équivalent, pas seulement une couleur), zones
  destructrices visuellement dangereuses (lien règle 3), texte jamais
  traversé par un motif sans masque de respiration. Sobriété : le motif
  sert la lisibilité, il ne la concurrence pas.

##### Pièges et erreurs signalés par la source

- À appliquer dès la construction : fonds et surfaces vides qui font « cheap », motifs alignés sur la grille du layout (pas décoratifs au hasard), estompage aux bords, états indisponibles/réservés lisibles d'un coup d'œil (rayures ou équivalent, pas seulement une couleur), zones destructrices visuellement dangereuses (lien règle 3), texte jamais traversé par un motif sans masque de respiration.

##### Liens avec les autres règles

règle 3 (Écran de réglages (et listes de menu) lisible en 4 points).

#### Règle 24 — Onglets « dossier » : coins inversés qui coulent dans le panneau

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dgncu2YCZOm/ (@ariakitjs,
  « Claude won't get these corners right unless you teach it »),
  reçu le 2026-12-14.
- Principe : CSS ne sait pas courber un coin vers l'extérieur ; les
  onglets type dossier (l'onglet actif qui se fond dans le panneau avec
  des courbes inverses à sa base) demandent une technique en 4 étapes :
  1. La courbe : petite boîte de la taille du rayon de chaque côté de
     l'onglet, un dégradé radial — transparent dans le cercle, couleur de
     l'onglet à l'extérieur ; en miroir, l'onglet coule dans le panneau.
  2. La bordure : un anneau d'1px pile sur le cercle (un stop de plus
     dans le dégradé), sinon le contour casse là où la courbe commence.
  3. Les pixels : adoucir chaque stop dur de 0,2px (un cinquième de
     pixel), sinon marches d'escalier visibles au zoom.
  4. Le premier onglet : quand il est actif, sa courbe dépasse de la
     carte ; un sélecteur :has() met le coin du panneau au carré et
     retire cette courbe.

##### À appliquer dès la construction

- **À construire ainsi :** onglets rattachés à un panneau (style
  dossier), cartes à encoches, coins inversés — courbe continue sans
  rupture de bordure, pas de marches au zoom ni sur écran haute densité,
  cas du premier/dernier onglet actif géré, fond du panneau et de
  l'onglet parfaitement raccordés. Si les apps n'utilisent pas ce style
  d'onglet, règle non applicable — mais à garder en référence si le style
  est adopté (lien avec les coins squircle de la règle 17).

##### Liens avec les autres règles

règle 17 (Coins « squircle » : courbure continue plutôt qu'arc brutal).

#### Règle 25 — Rayons concentriques : le coin intérieur partage le centre

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgVq7kDSK1N/ (@ariakitjs,
  « Your nested corners look off »), reçu le 2026-12-14.
- Principe : carte et bouton intérieur avec le même rayon (12 et 12)
  donnent un écart de 4px sur les côtés mais presque 6 dans le coin —
  c'est ce qui « sonne faux ». Trois étapes :
  1. Partager le centre (concentric border radius) : rayon intérieur =
     rayon extérieur − padding (12 − 4 = 8) ; l'écart devient constant
     tout autour.
  2. Compter la bordure : tout ce qui est entre les deux bords compte,
     bordure comprise — 12 − 1 − 4 = 7 avec une bordure d'1px.
  3. L'exception : la soustraction ne vaut que pour les petits paddings.
     Quand le padding grandit, ne jamais descendre sous la moitié du
     rayon de la carte (ici 6) ; ensuite, à mesure que les bords
     s'éloignent, l'élément intérieur revient progressivement à son
     propre rayon, atteint quand le padding vaut environ deux fois le
     rayon de la carte.

##### À appliquer dès la construction

- **À construire ainsi :** tous les coins imbriqués (bouton dans carte,
  image dans carte, champ dans panneau, pastille dans conteneur) — rayons
  concentriques calculés (extérieur − bordure − padding) plutôt que
  copiés, plancher à la moitié du rayon extérieur pour les grands
  paddings. Lien avec les coins squircle (règle 17) et les onglets
  dossier (règle 24) : construire la géométrie des coins ensemble.

##### Pièges et erreurs signalés par la source

- Quand le padding grandit, ne jamais descendre sous la moitié du rayon de la carte (ici 6) ; ensuite, à mesure que les bords s'éloignent, l'élément intérieur revient progressivement à son propre rayon, atteint quand le padding vaut environ deux fois le rayon de la carte.

##### Liens avec les autres règles

règle 17 (Coins « squircle » : courbure continue plutôt qu'arc brutal), règle 24 (Onglets « dossier » : coins inversés qui coulent dans le panneau).

#### Règle 26 — Boutons « pilule » : padding optique corrigé (avec π)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgQdaYhCFeA/ (@ariakitjs,
  « You (and Claude) have been styling pill buttons wrong all along »),
  reçu le 2026-12-14.
- Principe : les extrémités rondes d'un bouton pilule volent de l'espace
  au texte et décentrent l'icône. Padding habituel (0,5em vertical, 1em
  sur les côtés) : l'icône n'est pas centrée dans son extrémité ronde, et
  la courbe mange les coins donc le texte paraît plus près du bord que
  son padding — espace optique 12px au lieu de 16. Correctifs :
  - Icône : marge négative qui la tire dans le padding pour la rendre
    concentrique à l'extrémité ronde — même espace tout autour (8px dans
    l'exemple).
  - Texte : ajouter la bande que la courbe a coupée. Les deux coins
    coupés, répartis sur la hauteur, donnent le ratio (1 − π/4) :
    `--edge: calc(var(--r) * (1 - pi / 4) * var(--r) / var(--pill))`
    (r = rayon, pill = hauteur ; pour une pilule pleine, r = moitié de
    la hauteur). Espace optique ramené à 16, en moyenne.
  - Robustesse : chaque élément déclare sa propre marge de bord, appliquée
    au premier et au dernier enfant — ça tient icône à gauche ou à
    droite, sans icône, ou icône seule, et quand padding/rayon changent.

##### À appliquer dès la construction

- **À construire ainsi :** boutons et chips en pilule (rayon = moitié
  de la hauteur) — icône concentrique à l'extrémité ronde, espace optique
  du texte égal au padding annoncé, marges calculées plutôt que nudgées.
  Affinage des règles 1 (padding calculé) et 25 (concentrique) pour le
  cas pilule.

##### Liens avec les autres règles

règle 1 (Padding des boutons calculé, pas en pixels fixes).

#### Règle 28 — Rayons concentriques : savoir quand NE PAS les appliquer

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfNtD_oiZr6/ (@ariakitjs,
  « Everyone building UIs should know about concentric border radius.
  But knowing when NOT to use it is even more important »),
  reçu le 2026-12-14. Précision de la règle 25, même auteur.
- Principe : la formule (intérieur = extérieur − bordure − padding)
  s'applique quand le conteneur est serré — popover et ses items
  (12 − 1 − 4 = 7), carte et son bouton proche du bord. Mais dans un
  grand conteneur type dialogue, avec ~16px de padding, la formule tombe
  à zéro (16 − 16 = 0) : à partir d'environ 16px de distance entre les
  deux bords, les contrôles gardent leur propre rayon indépendant
  (ex. champ 8px, bouton 6px dans un dialogue de rayon 16), parce que
  les coins ne se lisent plus comme une paire.

##### À appliquer dès la construction

- **À construire ainsi :** appliquer la formule aux conteneurs serrés
  (popovers, menus, cartes à faible padding) et le rayon propre aux
  contrôles des grands conteneurs (dialogues, panneaux à padding ≥ ~16px)
  — éviter les deux erreurs symétriques : même rayon copié dans un
  conteneur serré, et rayon écrasé à ~0 par la formule dans un dialogue.
  Implémentation propre : variables CSS partagées
  (--outer-radius, --border, --padding) et calc() côté intérieur.

##### Pièges et erreurs signalés par la source

- À appliquer dès la construction : appliquer la formule aux conteneurs serrés (popovers, menus, cartes à faible padding) et le rayon propre aux contrôles des grands conteneurs (dialogues, panneaux à padding ≥ ~16px) — éviter les deux erreurs symétriques : même rayon copié dans un conteneur serré, et rayon écrasé à ~0 par la formule dans un dialogue.

##### Liens avec les autres règles

règle 25 (Rayons concentriques : le coin intérieur partage le centre).

#### Règle 29 — Fondamentaux visuels : profondeur, élévation, couleur 60:30:10

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgnCFaVy5Zi/ (@shiv.remastered,
  « 5 simple design rules »), reçu le 2026-12-14.
- Principe : mêmes composants, résultat très différent quand les
  fondamentaux sont justes. Cinq règles, dont deux déjà couvertes
  (rayons concentriques = règles 25/28 ; espacements en multiples de 4 =
  compatible avec la grille de 8 de la règle 10, dont l'échelle
  4-8-16-24-32-48 est déjà en multiples de 4). Les trois nouvelles :
  1. Profondeur en trois couches : ombre ambiante douce + ombre de
     contact serrée + léger reflet de bord (edge highlight) pour donner
     du relief aux éléments plats — une seule ombre plate ne suffit pas.
  2. Élévation des surfaces : en interface sombre, les surfaces plus
     claires paraissent plus proches (base → primaire → élevée →
     overlay) ; la hiérarchie vient de la luminosité des surfaces, sans
     empiler les ombres.
  3. Couleur 60:30:10 : 60 % couleur dominante (fond), 30 % secondaire
     (cartes, structure), 10 % accent réservé aux actions — passer de
     « 7 couleurs » à 3 rôles ; l'accent seulement là où ça compte.

##### À appliquer dès la construction

- **À construire ainsi :** système d'ombres (couches ambiante/contact/
  reflet de bord, cohérent entre composants), échelle d'élévation des
  surfaces surtout en mode sombre (plus clair = plus proche, ordre
  respecté partout), répartition des couleurs par rôle ~60:30:10 et
  accent réservé aux actions/états importants — éviter les écrans où
  l'accent est partout (donc nulle part) et les surfaces au même niveau
  visuel alors qu'elles sont hiérarchisées.

##### Liens avec les autres règles

règle 10 (Espacements sur une échelle unique (grille de 8)), règle 25 (Rayons concentriques : le coin intérieur partage le centre).

#### Règle 47 — Design system : tokens et composants, pas de valeurs génériques

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg_Ik38xZap/ (@slavaux.en,
  épisode 11), reçu le 2026-12-17.
- Principe : sans source de tokens, l'IA retombe sur des valeurs
  génériques (15px, #3B82F6) et invente des composants hors bibliothèque.
  Règle de prompt : uniquement composants et variables de la bibliothèque
  — mais un prompt n'est pas une preuve, vérifier : (1) instances de
  composants, pas frames/code ad hoc ; (2) couleurs/espacements liés à
  des variables/tokens, pas de hex/px codés en dur ; (3) texte allongé
  qui déborde révèle les blocs non système.

##### À appliquer dès la construction

- **À construire ainsi :** tokens partagés (couleur, espacement,
  rayon, typo), composants réutilisés plutôt que recréés, valeurs
  codées en dur hors tokens, débordements de texte long. Lien règles
  10/16/28/45.

##### Liens avec les autres règles

règle 10 (Espacements sur une échelle unique (grille de 8)).

#### Règle 48 — Mode sombre : ne pas inverser, reconstruire par tokens

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dgayat5pgPa/ (@ale.uiux),
  reçu le 2026-12-19.
- Principe : inverser un design clair donne ombres lumineuses, noir pur
  et couleurs néon. Le mode sombre se reconstruit, il ne s'inverse pas :
  même design, deux modes, tout par tokens couleur. Cinq règles :
  1. **Pas de noir pur** : fond en gris très sombre, type `#121417`.
  2. **Élévation par surfaces plus claires** (`#1C1F24` → `#262A31`) :
     les ombres disparaissent sur fond sombre, c'est la luminosité de la
     surface qui dit ce qui est proche.
  3. **Texte adouci** : blanc cassé `#E6E8EB` pour les titres, gris
     `#A0A6AE` pour le reste — jamais de blanc pur qui éblouit sur fond
     sombre.
  4. **Couleur de marque désaturée** (saturation 76 % → 45 %) : la même
     couleur qu'en mode clair vibre sur fond sombre, on la calme.
  5. **Contraste vérifié** : au moins 4,5:1 pour le texte courant
     (WCAG AA), mesuré, pas estimé à l'œil.

##### À appliquer dès la construction

- **À construire ainsi :** tokens couleur déclinés clair/sombre dans le
  design system dès la phase 1, définis par rôle (fond, surfaces par
  niveau d'élévation, texte, texte secondaire, accent désaturé en
  sombre) ; aucun hex codé en dur dans un écran ; contraste testé dans
  les deux modes avant validation des tokens. Lien règles 29/47.

##### Liens avec les autres règles

règle 29 (Fondamentaux visuels : profondeur, élévation, couleur 60:30:10), règle 47 (Design system : tokens et composants, pas de valeurs génériques).

### C.4 Performance

La checklist des 31 correctifs de vitesse, à appliquer en mesurant d'abord et en priorisant par impact utilisateur.

Règles de cette partie : 30.

#### Règle 30 — Vitesse : la checklist des 31 correctifs dès la conception

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dgh8EpMzzrx/ (@samigpt.ai,
  « A slow vibe-coded app loses users — Give Claude these 31 fixes »),
  reçu le 2026-12-14. (La checklist complète est derrière un commentaire
  « FAST » : hors sujet, les 31 points sont dans la vidéo.)
- Principe : une app lente perd ses utilisateurs en silence ; les apps
  « vibe-codées » partent souvent sans que personne ait vérifié la
  vitesse de chargement. Trouver ce qui ralentit, corriger un point à la
  fois, tester sur vrais téléphones et vrais réseaux. Les 31 correctifs :
  1. Écrans squelettes pendant le chargement.
  2. Images en WebP ou AVIF.
  3. Empêcher le même appel API de partir deux fois.
  4. Debounce sur recherche et autocomplétion.
  5. Paginer les gros résultats d'API.
  6. Fichiers statiques sur CDN.
  7. Travail lent en file d'arrière-plan (queue).
  8. Corriger les requêtes N+1.
  9. Compression Brotli ou Gzip activée.
  10. Données les plus lues en cache (Redis).
  11. Supprimer les dépendances inutilisées.
  12. Timeout sur chaque appel d'API externe.
  13. Réponses IA en streaming, token par token.
  14. Mise à jour optimiste de l'écran avant la réponse serveur.
  15. Lazy-load des images hors écran.
  16. Requêtes indépendantes en parallèle.
  17. Indexer les colonnes les plus requêtées.
  18. Tracer les requêtes backend lentes (OpenTelemetry).
  19. Serveurs proches de la base de données.
  20. Rendu côté serveur ou au build.
  21. Scripts tiers chargés après la page.
  22. JavaScript découpé par page (code splitting).
  23. Virtualiser les longues listes.
  24. Ne sélectionner que les colonnes nécessaires.
  25. Pool de connexions base de données.
  26. Couper les re-renders inutiles.
  27. Cache navigateur pour les fichiers statiques.
  28. Répartition de charge sur plusieurs instances.
  29. Polices auto-hébergées, moins de graisses.
  30. Mesurer la vitesse réelle des utilisateurs (monitoring).
  31. Tester sur téléphones lents et réseaux lents.

##### À appliquer dès la construction

- **À construire ainsi :** passer la checklist point par point sur
  chaque application, en mesurant d'abord (temps de chargement réels,
  taille des bundles/images, requêtes réseau) plutôt qu'en appliquant
  tout aveuglément ; prioriser ce qui coûte le plus aux utilisateurs.
  Recoupe les règles 4/14 (squelettes), 7 (CDN, cache, pool, load
  balancer), 11 (rate limiting voisin des appels doublés/debounce) et 13
  (traces, mesure) : appliquer en lien, sans les refaire.

##### Liens avec les autres règles

règle 4 (Les 7 états d'interface à toujours concevoir).

### C.5 Architecture et serveur

Déployer sans couper, tenir la charge, protéger des abus, observer les pannes et garder des frontières de modules claires.

Règles de cette partie : 6, 7, 11, 13, 45, 49.

#### Règle 6 — Mettre à jour sans couper le service (zéro interruption)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgzCdtJMSh7/ (@scalabe.tech,
  « La tech, simplement » ép. 03), reçu le 2026-12-14.
  Note : règle d'infrastructure/déploiement, pas d'interface — à appliquer
  côté mise en production de chaque application.
- Principe : une mise en production ne doit pas interrompre le service.
  Stratégies présentées :
  - Rolling deployment : mettre à jour les instances une à une, les
    autres continuent de servir ; health checks / readiness checks avant
    d'ouvrir une instance mise à jour, connection draining (laisser les
    requêtes en cours terminer) avant d'en fermer une.
  - Blue-green : déployer la nouvelle version en parallèle de l'actuelle,
    puis basculer tout le trafic d'un coup.
  - Canary + monitoring : exposer la nouvelle version à une part
    croissante du trafic (5 % → 25 % → 50 % → 100 %), chaque palier
    conditionné au monitoring (temps de réponse, taux d'erreurs,
    disponibilité).
  - Rollback : si les erreurs augmentent, revenir immédiatement à
    l'ancienne version.
  - CI/CD : automatiser la chaîne tests → build → déploiement →
    vérification.
  - Base de données : pendant la transition, ancienne et nouvelle version
    coexistent sur la même base ; migrations compatibles/additives,
    jamais de rupture qui casse l'ancienne version encore en service.
  - Le zéro interruption se conçoit dès le départ : migrations
    compatibles, contrôles de disponibilité, connexions en cours gérées.

##### À appliquer dès la construction

- **À construire ainsi :** pour chaque application, comment se fait
  une mise en production aujourd'hui — y a-t-il une coupure, des health/
  readiness checks, un moyen de rollback rapide, des migrations
  compatibles avec la version précédente, une vérification automatisée
  après déploiement ? Adapter l'exigence à la taille de l'app (pas besoin
  d'un canary complet pour un petit service, mais pas de déploiement qui
  coupe tout sans filet non plus).

##### Pièges et erreurs signalés par la source

- - Canary + monitoring : exposer la nouvelle version à une part croissante du trafic (5 % → 25 % → 50 % → 100 %), chaque palier conditionné au monitoring (temps de réponse, taux d'erreurs, disponibilité).
- - Rollback : si les erreurs augmentent, revenir immédiatement à l'ancienne version.
- - Base de données : pendant la transition, ancienne et nouvelle version coexistent sur la même base ; migrations compatibles/additives, jamais de rupture qui casse l'ancienne version encore en service.

#### Règle 7 — Architecture qui tient la charge (scalabilité)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgVo3FWM58i/ (@cenit.officiel,
  « Ton app vibecodée marche… jusqu'au jour où les utilisateurs
  arrivent »), reçu le 2026-12-14.
  Note : règle d'architecture/infrastructure, pas d'interface.
- Principe : une app sur un seul serveur s'effondre quand les utilisateurs
  arrivent (1 000 → ralentissements, 100 000 → erreur 503). Penser
  l'architecture, pas seulement les fonctionnalités :
  1. Load balancer : répartir les requêtes entre plusieurs serveurs
     backend ; pour plus de puissance, ajouter un serveur (scaling
     horizontal) plutôt que tout faire porter par une seule machine.
  2. Connection pooler : limiter et réutiliser les connexions à la base
     de données pour qu'elle ne sature pas quand les serveurs se
     multiplient.
  3. Cache (ex. Redis) : garder en cache les données les plus demandées
     au lieu de les recalculer/re-requêter à chaque fois.
  4. CDN : servir les fichiers statiques depuis des serveurs proches des
     utilisateurs.

##### À appliquer dès la construction

- **À construire ainsi :** pour chaque application, qu'est-ce qui casse
  en premier si le trafic est multiplié par 10, puis par 100 ? Instance
  unique ou réplicable (état en mémoire locale, fichiers locaux,
  sessions non partagées qui empêcheraient d'ajouter une instance) ?
  Connexions base bornées/poolées ? Données chaudes cachées ? Statiques
  servis efficacement (CDN ou équivalent de la plateforme) ? Adapter
  l'exigence au trafic réel et prévisible de l'app : identifier les goulots dès la conception
  et les points de rupture uniques, sans exiger une infra surdimensionnée.

##### Pièges et erreurs signalés par la source

- - Principe : une app sur un seul serveur s'effondre quand les utilisateurs arrivent (1 000 → ralentissements, 100 000 → erreur 503).

#### Règle 11 — Rate limiting : protéger le serveur des abus

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg0VWa1hcQb/ (@abdelatia_ailab,
  « System Design en 60 s »), reçu le 2026-12-14.
  Note : la légende du reel annonce un autre sujet (queue / cache /
  événements) ; la règle ci-dessous est celle démontrée dans la vidéo.
- Principe : un seul client abusif (robot, 50 000 requêtes/s) peut
  saturer le serveur (CPU 100 %) et faire tomber les vrais utilisateurs
  en erreur 503. Bannir l'IP ne suffit pas : elle change en une seconde.
  La solution est le rate limiting : un « portier » à l'entrée limite
  chaque client à un rythme maximal (ex. 10 requêtes/s par client) ;
  le surplus reçoit une réponse 429 (« reviens plus tard »), les clients
  légitimes passent et la charge retombe.

##### À appliquer dès la construction

- **À construire ainsi :** les endpoints publics et sensibles
  (authentification, envois de formulaires, recherche, API) sont-ils
  protégés par une limite de débit par client/utilisateur/IP, avec
  réponse 429 propre côté client (message compréhensible, pas un crash) ?
  Les limites sont-elles adaptées à l'usage légitime (pas de blocage des
  vrais utilisateurs en usage normal, ex. derrière un NAT partagé) ?
  Proportionner à l'exposition réelle de chaque application.

##### Pièges et erreurs signalés par la source

- - Principe : un seul client abusif (robot, 50 000 requêtes/s) peut saturer le serveur (CPU 100 %) et faire tomber les vrais utilisateurs en erreur 503.

#### Règle 13 — Observabilité : savoir quel composant est en panne

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dg6L1t5Im8_/ (@abdelatia_ailab,
  « System Design en 60 s », épisode final), reçu le 2026-12-14.
  Note : règle d'architecture/infrastructure.
- Principe : quand tout tombe à 3 h du matin sur une app à nombreux
  composants, sans observabilité on redémarre tout au hasard et on fouille
  des millions de lignes de logs à la main. Les trois piliers :
  - Métriques : voir où ça fait mal (ex. chute des cache hits, mémoire,
    taux d'erreurs, latence).
  - Traces : suivre le chemin d'une requête à travers les composants
    pour localiser celui qui casse.
  - Logs : obtenir le message exact de l'erreur (structurés et cherchables,
    pas un tas de texte).
  Résultat visé : identifier le coupable en minutes, pas en heures.
- La légende ajoute le principe général : une architecture n'est pas une
  collection d'outils/buzzwords (microservices, clean archi, cache,
  CI/CD…) mais des décisions et compromis — besoins d'abord,
  responsabilités séparées, sécurité vérifiée, performance mesurée,
  pannes anticipées, automatisation là où ça compte, complexité sous
  contrôle.

##### À appliquer dès la construction

- **À construire ainsi :** en cas de panne en production, peut-on
  répondre vite à « quel composant, depuis quand, quelle erreur » ?
  Logs structurés et consultables, métriques de base (erreurs, latence,
  ressources), alertes sur les seuils critiques, traçage des requêtes si
  plusieurs services. Et côté décisions : complexité justifiée par les
  besoins réels, pas par les buzzwords. Proportionner à la taille de
  chaque application.

##### Pièges et erreurs signalés par la source

- chute des cache hits, mémoire, taux d'erreurs, latence).
- - Logs : obtenir le message exact de l'erreur (structurés et cherchables, pas un tas de texte).
- À appliquer dès la construction : en cas de panne en production, peut-on répondre vite à « quel composant, depuis quand, quelle erreur » ?
- Logs structurés et consultables, métriques de base (erreurs, latence, ressources), alertes sur les seuils critiques, traçage des requêtes si plusieurs services.

#### Règle 45 — Abstractions et frontières de modules claires

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DeHtI4II4jp/ (@minutelet),
  reçu le 2026-12-15.
- Principe : sans abstractions, le code devient spaghetti et l'IA
  « devient plus bête » à mesure que la base grandit — chaque changement
  casse autre chose. Complexité cachée derrière des interfaces simples
  (sendEmail(user, …) sans SMTP/retries visibles), modules à frontières
  nettes (auth, facturation, e-mail) : changer une partie ne touche que
  cette partie. Bon pour les humains et pour l'IA qui lit le code.

##### À appliquer dès la construction

- **À construire ainsi :** modules/domaines identifiables, interfaces simples,
  couplages croisés, fichiers géants multi-responsabilités, logique
  métier éparpillée dans l'interface. Lien règles 13/36.

##### Liens avec les autres règles

règle 13 (Observabilité : savoir quel composant est en panne).

#### Règle 49 — Héberger plusieurs applications sur un seul serveur

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgsjgsvShbY/ (@one_way_groupe),
  reçu le 2026-12-19.
- Principe : un VPS — une IP publique, mémoire/processeur/stockage
  partagés — peut héberger toutes les applications, chacune isolée dans
  ses conteneurs Docker : dépendances, base et fichiers propres,
  `docker-compose` par projet, redémarrage d'une application sans toucher
  aux autres.
- Domaines : un enregistrement DNS A par application, tous vers la même
  IP. Un reverse proxy (Traefik par exemple) est seul à écouter 80/443 ;
  il route par nom de domaine via les labels déclarés dans le compose,
  aucun port d'application n'est publié. HTTPS automatique Let's Encrypt,
  renouvelé avant expiration, à condition que le DNS pointe déjà vers le
  serveur.
- Isolation réseau : deux réseaux par projet — le réseau proxy partagé,
  où seul le conteneur web du projet est branché, et un réseau interne
  propre au projet, où vit sa base. Les bases ne se parlent jamais entre
  projets.
- Pare-feu : ouvrir seulement 22 (SSH), 80 et 443. Un port publié
  contourne le pare-feu — règle d'or : applications et bases, aucun port
  publié ; seul le reverse proxy le fait.
- Ressources partagées : limites par conteneur (`mem_limit`, `cpus`),
  rotation des logs (`max-size`/`max-file`), surveillance
  mémoire/processeur/disque — une application qui s'emballe ne doit pas
  emporter les autres.

##### À appliquer dès la construction

- **À construire ainsi :** décider l'hébergement — VPS unique
  conteneurisé ou plateforme — avant la mise en production, pas après ;
  un `docker-compose` par application dès le premier déploiement,
  isolation réseau et limites de ressources dès le départ, DNS en place
  avant de demander les certificats. Le choix d'hébergeur se propose et
  se valide avec Baptiste.

##### Pièges et erreurs signalés par la source

- Publier le port d'une application ou d'une base « juste pour tester » :
  le port publié contourne le pare-feu et expose le service directement
  sur Internet, hors reverse proxy et hors HTTPS.
- Demander le certificat Let's Encrypt avant que le DNS pointe vers le
  serveur : la validation échoue, le HTTPS automatique ne démarre pas.
- Laisser une application sans limite de mémoire/processeur : sur des
  ressources partagées, celle qui s'emballe emporte toutes les autres.

##### Liens avec les autres règles

règle 6 (Mettre à jour sans couper le service), règle 7 (Architecture qui
tient la charge), règle 13 (Observabilité : savoir quel composant est en
panne), règle 41 (Alertes de dépenses et plafonds), règle 43 (Plan de
panne prêt avant la panne).

### C.6 Données, paiements et sécurité

Atomicité, authentification et autorisation, écritures en production, webhooks, séparation des bases, injection de prompt et normalisation.

Règles de cette partie : 31, 35, 37, 39, 40, 42, 44.

#### Règle 31 — Race conditions : vérifier et écrire en une seule opération atomique

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Det6xAWgLk4/ (@minutelet,
  « Ten things that expose your app before 1000 users », n°1 : race
  conditions), reçu le 2026-12-15, après la fin annoncée de la collecte.
- Principe : deux requêtes simultanées lisent la même valeur avant que
  l'une écrive — le dernier billet est vendu deux fois, double débit,
  inscription en double. Le bug vient du « lire, vérifier, écrire » en
  étapes séparées dans le code. Correctif : laisser la base vérifier et
  écrire en une seule opération atomique, ex.
  `UPDATE tickets SET left = left - 1 WHERE show = 42 AND left > 0` —
  la ligne est verrouillée pendant l'écriture, la seconde requête attend
  puis voit zéro. Pas besoin de gros trafic : un double-clic impatient
  suffit à déclencher le bug.

##### À appliquer dès la construction

- **À construire ainsi :** tout endroit où une ressource limitée ou un
  état partagé est lu puis modifié (places restantes sur un cours,
  réservations simultanées du même créneau, paiements, inscriptions,
  compteurs, soldes de séances) — opération atomique conditionnelle,
  verrou de ligne ou contrainte d'unicité en base, idempotence des
  soumissions répétées (double-clic, retry réseau). Tester en envoyant
  deux requêtes concurrentes sur la dernière place.
- La vidéo annonce une série de 10 points (N+1, error tracking, rate
  limits, background jobs, spend alerts, rollback, base en production,
  webhooks, backups) : plusieurs déjà couverts par les règles 6, 11, 13
  et 30 ; spend alerts, webhooks et backups restent à traiter si
  Baptiste envoie les épisodes suivants.

##### Liens avec les autres règles

règle 6 (Mettre à jour sans couper le service (zéro interruption)).

#### Règle 35 — Authentification louée, autorisation maison (RLS)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfR9e6Nozs0/ (@minutelet,
  « Not before 1,000 users » n°4 : ton propre système de login),
  reçu le 2026-12-15.
- Principe : un login n'est pas un formulaire, c'est six sujets de
  sécurité — mots de passe hashés correctement, liens de reset qui
  expirent, sessions terminées au logout, limite sur les essais ratés,
  vérification d'e-mail, connexion Google. En rater un, et un inconnu est
  connecté comme ton client. « Louer la serrure » : Supabase Auth, Clerk,
  Firebase ou Auth0, gratuits pour les premiers milliers d'utilisateurs,
  cas limites déjà traités. Piège : l'auth dit QUI est l'utilisateur, pas
  ce qu'il a le droit de voir — l'autorisation reste ton travail
  (Row Level Security sur Supabase : chacun ne lit que ses lignes).

##### À appliquer dès la construction

- **À construire ainsi :** authentification déléguée à un fournisseur
  éprouvé (ou, si maison, les six points prouvés un par un), autorisation
  vérifiée côté serveur/base sur chaque ressource (RLS ou équivalent,
  jamais seulement masquer dans l'interface), tests d'accès croisé entre
  deux comptes, sessions et reset conformes.

##### Pièges et erreurs signalés par la source

- Piège : l'auth dit QUI est l'utilisateur, pas ce qu'il a le droit de voir — l'autorisation reste ton travail (Row Level Security sur Supabase : chacun ne lit que ses lignes).
- À appliquer dès la construction : authentification déléguée à un fournisseur éprouvé (ou, si maison, les six points prouvés un par un), autorisation vérifiée côté serveur/base sur chaque ressource (RLS ou équivalent, jamais seulement masquer dans l'interface), tests d'accès croisé entre deux comptes, sessions et reset conformes.

#### Règle 37 — Base de production : jamais d'écriture à l'aveugle

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfHoiOAMrOR/ (@minutelet),
  reçu le 2026-12-15.
- Principe : pas de bouton undo en base. Ne pas connecter l'IA à la
  production : elle écrit la requête, l'humain l'exécute après trois
  contrôles — (1) version SELECT d'abord : voir les lignes touchées
  (80 au lieu des 40 attendues = stop) ; (2) faire expliquer la requête
  par une autre IA qui n'a pas vu la conversation ; (3) transaction
  BEGIN … ROLLBACK avec comptage avant/après, puis COMMIT seulement
  quand le résultat est le bon. Après commit, seule la sauvegarde sauve.

##### À appliquer dès la construction

- **À construire ainsi :** accès IA/outils à la prod, scripts de nettoyage/migration
  de données écrits en transaction avec vérifications, garde-fous sur
  DELETE/UPDATE sans WHERE.

#### Règle 39 — Webhooks pour les paiements, pas la page de succès

##### Principe et détail complet

- Source : https://www.instagram.com/reel/De4gWi5MoJ_/
  (@minutelet, n°9 : webhooks), reçu le 2026-12-15.
- Principe : si l'upgrade de compte se fait sur la page de succès Stripe,
  onglet fermé ou signal perdu = client payé jamais upgradé ; renouvel-
  lements et cartes refusées n'arrivent jamais. Le webhook (Stripe
  appelle le serveur directement) est la source de vérité. Trois
  protections : vérifier la signature, répondre vite (200) et traiter en
  tâche de fond, idempotence (Stripe réessaie jusqu'à 3 jours).

##### À appliquer dès la construction

- **À construire ainsi :** tout flux paiement/abonnement piloté par webhook signé et
  idempotent, échecs de renouvellement gérés, page de succès purement
  informative.

##### Pièges et erreurs signalés par la source

- - Principe : si l'upgrade de compte se fait sur la page de succès Stripe, onglet fermé ou signal perdu = client payé jamais upgradé ; renouvel- lements et cartes refusées n'arrivent jamais.

#### Règle 40 — Laptop et production : bases séparées, migrations

##### Principe et détail complet

- Source : https://www.instagram.com/reel/De2UIHaMzo2/ (@minutelet,
  n°8 : live database), reçu le 2026-12-15.
- Principe : le code local ne doit jamais pointer sur la base de
  production (colonne renommée en local = app live en 500). Base locale
  ou projet dev séparé ; les changements arrivent en prod par migrations
  versionnées avec le code, testées en local, appliquées au déploiement.
  Renommage en deux déploiements : ajouter la nouvelle colonne, retirer
  l'ancienne plus tard (l'ancien code tourne encore un moment).

##### À appliquer dès la construction

- **À construire ainsi :** .env local ≠ prod, migrations versionnées et rejouables,
  aucun changement de schéma manuel en prod. Lien règle 6.

##### Pièges et erreurs signalés par la source

- - Principe : le code local ne doit jamais pointer sur la base de production (colonne renommée en local = app live en 500).

##### Liens avec les autres règles

règle 6 (Mettre à jour sans couper le service (zéro interruption)).

#### Règle 42 — Injection de prompt : limiter ce que l'IA peut faire

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dej4ffusB4f/ (@minutelet),
  reçu le 2026-12-15.
- Principe : si une app a un chatbot/agent IA lisant du texte externe
  (commentaires, pages, e-mails), ce texte peut contenir des instructions
  que l'IA suit comme si elles venaient du propriétaire. Le prompt
  système « ne fais jamais X » aide mais n'est pas un verrou. Vrai
  correctif : le serveur borne chaque action (coupon ≤ 20 %,
  remboursement = validation humaine), permissions minimales.

##### À appliquer dès la construction

- **À construire ainsi (si fonction IA) :** pire action possible si l'IA est piégée,
  bornes serveur sur chaque outil/action, confirmation humaine sur
  l'irréversible. Non applicable sans fonction IA.

##### Pièges et erreurs signalés par la source

- Le prompt système « ne fais jamais X » aide mais n'est pas un verrou.

#### Règle 44 — Base normalisée : chaque info à un seul endroit

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DeMwZhPsrwd/ (@minutelet),
  reçu le 2026-12-15.
- Principe : stocker chaque information exactement une fois et lier par
  clé (users.id ← messages.user_id), au lieu de copier nom/e-mail dans
  chaque ligne. Copier = stockage gaspillé, mises à jour risquées sur
  des milliers de lignes, contradictions si un endroit est oublié, RAM
  gaspillée à charger les doublons. Exception assumée : instantanés
  volontaires (prix au moment de la commande) documentés comme tels.

##### À appliquer dès la construction

- **À construire ainsi :** schéma de chaque app, informations dupliquées entre
  tables, clés étrangères et contraintes, dénormalisations justifiées.

### C.7 Exploitation, fiabilité et qualité du code

Heartbeat, type-safety, tests ciblés, code mort, sauvegardes restaurées, alertes de dépenses et plan de panne.

Règles de cette partie : 32, 33, 34, 36, 38, 41, 43.

#### Règle 32 — Bugs silencieux : heartbeat sur chaque tâche planifiée

##### Principe et détail complet

- Source : https://www.instagram.com/reel/Dgpsm-GKgXj/ (@minutelet,
  « What is a silent bug », sponsorisé par CleverQA), reçu le 2026-12-15.
- Principe : un bug silencieux peut vivre des semaines sans que rien ne
  casse — pas d'erreur, monitoring au vert. Exemple : le job d'e-mails de
  rappel ne tourne plus depuis 3 semaines parce qu'un nettoyage de config
  a supprimé sa ligne de planification ; rien n'échoue, donc l'error
  tracker n'a rien à signaler, et les utilisateurs ne reçoivent plus
  leurs rappels. Correctif : un heartbeat — chaque tâche planifiée envoie
  un petit ping quand elle termine ; si le ping n'arrive pas à l'heure
  prévue, alerte (e-mail/Slack). Comme un gardien de nuit qui doit
  appeler chaque heure : l'appel manquant EST l'alerte. Un job qui échoue
  fait du bruit ; un job absent n'en fait aucun.

##### À appliquer dès la construction

- **À construire ainsi :** inventorier toutes les tâches planifiées et
  jobs d'arrière-plan (rappels, rapports, nettoyages, synchronisations)
  — chacun pingue-t-il un moniteur à la fin de son exécution, avec alerte
  en cas d'absence ou de retard ? Distinguer « le job a échoué » (erreur
  visible) de « le job n'a pas tourné » (silence). L'outil montré
  (CleverQA) est un sponsor : n'importe quel moniteur de heartbeat
  convient, y compris maison. Affinage de l'observabilité (règle 13) :
  surveiller aussi l'absence d'événements, pas seulement les erreurs.

##### Pièges et erreurs signalés par la source

- - Principe : un bug silencieux peut vivre des semaines sans que rien ne casse — pas d'erreur, monitoring au vert.
- Distinguer « le job a échoué » (erreur visible) de « le job n'a pas tourné » (silence).
- Affinage de l'observabilité (règle 13) : surveiller aussi l'absence d'événements, pas seulement les erreurs.

##### Liens avec les autres règles

règle 13 (Observabilité : savoir quel composant est en panne).

#### Règle 33 — Type-safety complète : le build attrape les erreurs, pas les clients

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DgKvMzOMdMV/ (@minutelet,
  TypeScript vs JavaScript), reçu le 2026-12-15.
- Principe : quand l'IA écrit chaque ligne, la question est qui attrape
  ses erreurs en premier — le build ou les clients. Exemple : renommage
  total → amount sur 10 fichiers, un oublié (checkout) ; en JavaScript
  l'app part en production et 50 paiements échouent, en TypeScript le
  build s'arrête (« Property 'total' does not exist »). Pas juste
  « utiliser TypeScript » : app entièrement type-safe, types générés
  depuis la base de données, build qui échoue sur toute erreur de type.

##### À appliquer dès la construction

- **À construire ainsi :** typage statique strict activé (strict mode,
  pas de any sauvage ni d'erreurs ignorées), types générés depuis le
  schéma de base/API plutôt que recopiés à la main, vérification de types
  dans la CI qui bloque le déploiement, frontières validées à l'exécution
  là où les données entrent (formulaires, webhooks, API externes) car le
  typage statique ne voit pas les données réelles.

##### Pièges et erreurs signalés par la source

- - Principe : quand l'IA écrit chaque ligne, la question est qui attrape ses erreurs en premier — le build ou les clients.
- Pas juste « utiliser TypeScript » : app entièrement type-safe, types générés depuis la base de données, build qui échoue sur toute erreur de type.
- À appliquer dès la construction : typage statique strict activé (strict mode, pas de any sauvage ni d'erreurs ignorées), types générés depuis le schéma de base/API plutôt que recopiés à la main, vérification de types dans la CI qui bloque le déploiement, frontières validées à l'exécution là où les données entrent (formulaires, webhooks, API externes) car le typage statique ne voit pas les données réelles.

#### Règle 34 — Tests de régression ciblés, pas 100 % de couverture

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfmnLM4smm1/ (@minutelet,
  « Not before 1,000 users » n°10 : 100 % de couverture), reçu le
  2026-12-15.
- Principe : la couverture mesure les lignes exécutées, pas les lignes
  vérifiées — 400 tests, 100 %, et le checkout facture 0 € parce que le
  test vérifie « ça ne crash pas » sans regarder le total. En plus, des
  centaines de tests fragiles cassent à chaque changement et l'IA répare
  les tests au lieu de l'app, ou les modifie jusqu'à ce qu'ils passent.
  À la place : quelques tests de régression sur ce qui rapporte de
  l'argent ou fait perdre des utilisateurs — inscription, connexion,
  checkout, fonctionnalité payante — qui vérifient les résultats (le total
  exact), avec variantes (avec/sans code promo, deux acheteurs sur le
  dernier article), lancés à chaque changement.

##### À appliquer dès la construction

- **À construire ainsi :** existence de tests de régression sur les
  flux critiques avec assertions sur les résultats métier (montants,
  places restantes, e-mails envoyés), exécution automatique en CI,
  absence de course à la couverture pour elle-même ; éviter les tests
  qui ne vérifient que « pas de crash ».

#### Règle 36 — Code mort supprimé (l'IA le lit encore)

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DfIYjy1I3GS/ (@minutelet),
  reçu le 2026-12-15.
- Principe : l'IA lit tout le code pour comprendre le système ; anciennes
  implémentations, logique dupliquée et champs inutilisés lui donnent
  « plus de réponses possibles » — exemple réel : ancien champ price
  (19 €) gardé à côté de amount (24 €), l'IA a choisi price, ventes à
  perte. Périodiquement : faire lister code mort et doublons, relire la
  liste, puis supprimer.

##### À appliquer dès la construction

- **À construire ainsi :** anciennes implémentations/champs encore présents, logique
  métier dupliquée à plusieurs endroits (une seule source de vérité),
  code commenté « au cas où », feature flags périmés.

#### Règle 38 — Sauvegardes restaurées pour de vrai

##### Principe et détail complet

- Source : https://www.instagram.com/reel/De5AwFWMT75/ (@minutelet,
  « before 1,000 users » n°10 : backups), reçu le 2026-12-15.
- Principe : une sauvegarde jamais restaurée est un espoir, pas une
  sauvegarde (roue de secours jamais vérifiée). Vérifier ce que le plan
  inclut réellement (quotidien ? point-in-time ? rien ?), et que les
  fichiers uploadés (photos, PDF) ne sont en général PAS dans la
  sauvegarde base. Exercice d'incendie : restaurer dans un projet test,
  chronométrer, connaître deux chiffres — perte de données maximale et
  durée d'indisponibilité.

##### À appliquer dès la construction

- **À construire ainsi, par application :** sauvegardes actives et fréquence, rétention,
  fichiers couverts ou non, restauration testée au moins une fois avec
  les deux chiffres notés.

##### Pièges et erreurs signalés par la source

- - Principe : une sauvegarde jamais restaurée est un espoir, pas une sauvegarde (roue de secours jamais vérifiée).

#### Règle 41 — Alertes de dépenses et plafonds

##### Principe et détail complet

- Source : https://www.instagram.com/reel/De0L00rsloZ/ (@minutelet,
  n°6 : spend alerts), reçu le 2026-12-15.
- Principe : l'app ne tombe pas, c'est la carte qui tombe — boucle de
  retry qui appelle l'IA toute la nuit, bot sur la fonction IA, jour
  viral : 20 € → 3 000 € sans prévenir. Alerte de dépense sur chaque
  service payant (hébergeur, base, IA), plafond dur au niveau où l'on
  préfère être down plutôt que payer. Dix minutes de réglage.

##### À appliquer dès la construction

- **À construire ainsi :** liste des services payants par app, alerte + plafond sur
  chacun, boucles de retry bornées (lien timeouts).

#### Règle 43 — Plan de panne prêt avant la panne

##### Principe et détail complet

- Source : https://www.instagram.com/reel/DePv3I5MkWr/ (@minutelet),
  reçu le 2026-12-15.
- Principe : la panne arrivera ; le pire moyen de l'apprendre est un
  client. Alertes pour être le premier informé, puis procédure écrite :
  confirmer soi-même (pas le wifi du copain), page de statut du
  fournisseur, CPU/mémoire app et base, logs d'erreurs récents. Trois
  causes fréquentes : déploiement cassé → rollback d'abord, comprendre
  après ; mémoire saturée → redémarrer puis paginer ce qui charge tout ;
  CPU base à 100 % → index manquant, requêtes, ou base trop petite.
  Ne jamais coller mots de passe/clés/données clients dans un agent IA
  pendant le diagnostic.

##### À appliquer dès la construction

- **À construire ainsi :** alertes down/erreurs actives, procédure de panne écrite et
  accessible (rollback en < 1 min, où sont les graphes et logs, statut
  fournisseur), error tracking en place. Lien règles 6/13/32.

##### Pièges et erreurs signalés par la source

- Alertes pour être le premier informé, puis procédure écrite : confirmer soi-même (pas le wifi du copain), page de statut du fournisseur, CPU/mémoire app et base, logs d'erreurs récents.
- Ne jamais coller mots de passe/clés/données clients dans un agent IA pendant le diagnostic.
- **À construire ainsi :** alertes down/erreurs actives, procédure de panne écrite et accessible (rollback en < 1 min, où sont les graphes et logs, statut fournisseur), error tracking en place.

##### Liens avec les autres règles

règle 6 (Mettre à jour sans couper le service (zéro interruption)).

---

## Annexe 1 — Doublons et précisions écartés

Pendant la collecte, chaque reel a été confronté au registre avant numérotation. Les reels ci-dessous reprenaient une règle déjà enregistrée : ils n'ont pas reçu de numéro, et leurs précisions chiffrées ou techniques ont été notées sous la règle existante.

- Note 2026-12-14 : reel DgsEoveSQFd (@shiv.remastered, « 13 microinteractions », partie 1) reçu après la règle 28 — même liste de 13 que la règle 2 (la partie 2 de ce compte est la règle 8). Pas de nouvelle règle ; précisions chiffrées à retenir : bouton magnétique décalage max 10px, desktop uniquement ; morphing d'icône rotation ±45° en 300 ms ; bouton dépliant au hover ET au :focus-visible ; compteur en tabular-nums.
- Note 2026-12-14 : reel De7CN1WIxnF (@mhmdnabdev, « Invisible details » partie 1, skeleton screens) reçu après la règle 30 — déjà couvert par les règles 4 (état squelette), 8 (transition skeleton → contenu), 14 (squelette plutôt que page vide) et 30 point 1. Pas de nouvelle règle ; précision à retenir : à temps de chargement égal (2,0 s dans la vidéo), un spinner donne « rien à regarder » et on compte les secondes, alors qu'un squelette aux formes de la page qui arrive (avatar, nom, photo, texte, bouton) fait commencer la lecture avant l'arrivée du contenu — la vitesse perçue dépend de ce qu'on voit pendant l'attente.
- Note 2026-12-14 : reel Dg0HQK5I4qd (@zentiogrid, Optimistic UI type Linear) reçu après la fin de la collecte — déjà couvert par le point 14 de la règle 30 (mise à jour optimiste) et la règle 14 (feedback immédiat). Précisions à retenir : interface mise à jour en 0 ms, sync en arrière-plan, rollback propre et visible si la requête échoue (revenir à l'état précédent + signaler l'échec, jamais laisser croire que c'est enregistré) ; à 500 ms de latence mobile, l'app standard paraît cassée, l'optimiste reste instantanée. Exemple React : useOptimistic.
- Note 2026-12-15 : reel DgsbLU9qM8x (@minutelet, série 10k utilisateurs n°5 : timeouts) — déjà couvert par le point 12 de la règle 30. Précisions : limites indicatives paiements 10 s, e-mail 5 s, IA 10 s ou plus, toute API 10 s ; plan B obligatoire (l'inscription réussit, l'e-mail part en background job) ; timeout ≠ « ça n'a pas eu lieu » — un paiement en timeout a pu passer, vérifier avant de re-débiter (lien idempotence règle 31). Sans timeout, les requêtes pendent, les utilisateurs recliquent, les fonctions restent ouvertes jusqu'au 504 : l'app n'est pas down, elle est « en attente ».
- Note 2026-12-15 : reel DgfS3DjM9TA (@minutelet, série 10k n°4 : cache CDN) — déjà couvert par la règle 7 (cache, CDN) et les points 6/10/27 de la règle 30. Précisions : le CDN ne garde que ce qu'on lui dit de garder ; en-tête Cache-Control: public, s-maxage=60 sur pages et réponses API publiques identiques pour tous (accueil, tarifs, blog) ; JAMAIS de cache partagé sur du personnel (page compte d'un client servie au suivant). Avant ~1 000 utilisateurs pas besoin de Redis ; à 10 000, cache oui mais d'abord celui du CDN.
- Notes 2026-12-15, série @minutelet « 10 things that break at 10,000 users », trois épisodes déjà couverts, pas de nouvelles règles : - N°3 pagination (Dgdju81Ka1O) = point 5 de la règle 30. Précisions : l'API Supabase plafonne à 1 000 lignes par défaut SANS erreur (dashboard faux, « e-mail à tous » qui en saute 2 400) ; totaux par count exact en base ; pagination par curseur (id > dernier vu) plutôt que par offset, qui lit et saute des milliers de lignes. - N°2 index manquants (DgXjnr4s5gS) = point 17 de la règle 30. Précisions : Postgres indexe les clés primaires mais PAS les colonnes de clé étrangère (customer_id sur orders) ; indexer ce qu'on filtre et trie, pas tout (coût disque et écriture) ; rapport Query Performance de Supabase pour les repérer. - N°1 connection pooling (DgU9nU0syGI) = règle 7 et point 25 de la règle 30. Précisions : en serverless, chaque copie de fonction ouvre sa connexion (200 copies pour 60 slots = 500 too many connections) ; pooler transaction Supabase port 6543 / RDS Proxy ; le client JS Supabase est déjà poolé, le risque est le code direct type Prisma ou Drizzle dont le DATABASE_URL doit pointer sur le pooler.
- Notes 2026-12-15, série @minutelet « Not before 1,000 users », trois épisodes déjà couverts par les règles 7/13/30 (complexité proportionnée), pas de nouvelles règles : - N°9 sharding (DfiHv5asWhM) : dire « pass » même à grande échelle ; d'abord requêtes lentes + index + cache + scale vertical, upgrade du plan base ensuite. Requêtes cross-shard, migrations ×N, backups par shard, équilibrage. - N°8 four nines (Dffot2gMl5n) : 99,99 % coûte standby multi-datacenter + failover + astreinte ; à petite échelle, remarquer et réparer vite vaut mieux — uptime checker sur un endpoint /health qui ne dit OK que si app ET base répondent, error tracking, rollback facile. - N°7 langage plus rapide (Dfc8o4psUQR) : sur 800 ms de requête, 5 ms de code et 795 ms d'attente (base, Stripe, IA) ; réécrire en Rust sauve 4 ms pour un mois de travail. Mesurer par traces d'abord ; langage rapide seulement pour le job CPU-bound isolé, déplacé en worker.
- Notes 2026-12-15, série @minutelet « Not before 1,000 users », épisodes déjà couverts (complexité proportionnée, règles 7/13/30) : - N°6 multi-région (DfZg3TFsfkI) : une seule région proche des utilisateurs, fonctions à côté de la base — piège Vercel Washington par défaut + Supabase Francfort = chaque requête traverse l'Atlantique (~0,5 s pour 5 requêtes en série). Images/pages déjà distribuées par la plateforme. - N°5 dashboards (DfXL4dAscAA) : alertes d'abord, dashboards ensuite — 40 graphiques ont regardé le checkout casser à 2 h sans prévenir personne. Trois alertes pour commencer : app down, erreurs qui sautent, checkout en échec ; error tracking + page /health. Attention au coût des outils facturés au volume de logs. - N°3 Redis (DfQJALHI-sg) : pas avant d'en avoir besoin ; deux copies de la donnée = prix faux si l'invalidation est ratée, chaque fonctionnalité doit « aussi mettre à jour le cache ». Page lente = d'abord N+1, index manquant, bots sans rate limiting. Le cache masque le symptôme.
- Notes 2026-12-15, épisodes déjà couverts : - Backend séparé (DfNjBEUIPLJ) et microservices (DfK_wV6IDMc) : complexité proportionnée (règles 7/13) — monolithe modulaire, fonctions serveur de la plateforme ; séparer seulement quand un client mobile partage le backend ou jobs trop longs. - Rollback (De1nG1ysUml) : règle 6 — préciser que le rollback annule le code, pas la base ; error tracking pour savoir qu'il faut rollback. - Background jobs (DezDx7aM6xT) : règle 30 point 7 — répondre d'abord, file ensuite ; jobs idempotents car réessayés. - Rate limiting (DexMyZHMkQT) : règle 11 — endpoints IA payants en priorité, firewall plateforme possible. - Error tracking (DewbxEfMU7r) : règle 13 — front + back, alertes, filtrer secrets/données perso des rapports. - N+1 (DeukQOYseNV) : règle 30 point 8 — invisible en local, 20 ms par aller-retour en prod. - Race conditions (Det6xAWgLk4) : déjà règle 31, renvoi du même reel. - Régressions (DemJpnvsFwB) : règle 34 — ne jamais laisser l'IA modifier les tests pour les faire passer.
- Note 2026-12-15 : idempotence expliquée (DeKNxtvsEUB, @minutelet, bouton d'ascenseur) — déjà règles 31/39 ; préciser clés d'idempotence sur paiements et écritures rejouables.
- Note 2026-12-15 : sharding approfondi (DeB4EprI88c, @minutelet) — déjà noté (complexité proportionnée) ; ordre avant sharding : requêtes, index, pooling, réplicas de lecture, vertical, partitionnement, cache, analytics hors base transactionnelle.
- Note 2026-12-15 : leaky bucket (Dd4hqGsICuf, @minutelet) — règle 11 ; algorithmes possibles : leaky/token bucket, fenêtre fixe/glissante ; identification client par IP, user, clé API ou endpoint.
- Note 2026-12-17 : 31 correctifs performance (DfMYnLZyQOE, @breakingbreach) — doublon exact de la règle 30.
- Note 2026-12-19 : microservices vs monolithe modulaire (Df9qFk5MbYX, @limplementeur) — déjà couvert (complexité proportionnée, règles 7/13/45) ; exemples à retenir : Pennylane, 120 devs et ~30 déploiements par jour sur un monolithe bien découpé ; Prime Video, retour d'un service au monolithe en 2023, coût d'infra −90 %. On ne paie les microservices que le jour où les équipes n'arrivent plus à livrer sans s'attendre.
- Note 2026-12-19 : partitionnement / réplication / sharding / clustering (De9iWfIsOyE, @_devoops) — déjà couvert (règles 7/13/30, complexité proportionnée, sharding en dernier recours). Diagnostic à retenir : table énorme → partitionner (par mois, même machine) ; trop de lectures → répliquer (primaire + réplicas, failover) ; trop d'écritures ou de données → sharder (chaque shard ses écritures, requêtes cross-shard lentes, donc en dernier) ; trop de machines à gérer → cluster (une seule adresse, failover automatique).
- Note 2026-12-19 : monolithe ou microservices (DhGSy2VS_9x, @one_way_groupe) — doublon, déjà couvert (règles 7/13/45). Les trois prix des microservices : le réseau peut tomber (délais, nouvelles tentatives, pannes à gérer), les transactions deviennent incohérentes entre services (paiement validé, commande échouée), le débogage sans traçage ne retrouve plus l'origine d'une erreur ; piège du monolithe distribué si les services restent dépendants. Extraire un service seulement pour une vraie raison : besoin de mise à l'échelle différent, déploiement en autonomie, responsabilité clairement indépendante.

## Annexe 2 — Checklist des 49 règles et où elles s'appliquent

| N° | Règle | Domaine | Où elle s'applique |
|---|---|---|---|
| 1 | Padding des boutons calculé, pas en pixels fixes | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 2 | 13 micro-animations à intégrer aux composants | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 3 | Écran de réglages (et listes de menu) lisible en 4 points | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 4 | Les 7 états d'interface à toujours concevoir | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 5 | Formulaires mobiles faciles à remplir | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 6 | Mettre à jour sans couper le service (zéro interruption) | Architecture et serveur | Backend, applications, site/boutique |
| 7 | Architecture qui tient la charge (scalabilité) | Architecture et serveur | Backend |
| 8 | 11 micro-interactions supplémentaires pour le ressenti | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 9 | Zones tactiles (tap targets) assez grandes | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 10 | Espacements sur une échelle unique (grille de 8) | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 11 | Rate limiting : protéger le serveur des abus | Architecture et serveur | Backend |
| 12 | Qualité du mouvement : easing ressort, stagger, finitions | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 13 | Observabilité : savoir quel composant est en panne | Architecture et serveur | Backend |
| 14 | Feedback immédiat : 5 micro-interactions qui évitent le double-clic | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 15 | La courbe d'easing fait le produit « cher » | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 16 | La bonne unité CSS au bon endroit (pas du px partout) | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 17 | Coins « squircle » : courbure continue plutôt qu'arc brutal | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 18 | Toasts qui se transforment (morphing liquide, états complets) | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 19 | Rien ne bouge sous le pointeur (doigt ou curseur) | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 20 | Aligner les icônes par le calcul, pas avec align-items: center | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 21 | Chiffres qui roulent (compteurs animés chiffre par chiffre) | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 22 | Motifs de fond qui suivent la mise en page (pattern + masque) | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 23 | Aucune zone morte entre les liens (les gaps appartiennent au lien) | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 24 | Onglets « dossier » : coins inversés qui coulent dans le panneau | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 25 | Rayons concentriques : le coin intérieur partage le centre | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 26 | Boutons « pilule » : padding optique corrigé (avec π) | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 27 | Le bouton de sidebar ne saute pas (app shell stable) | Interface, mouvement et micro-interactions | Design system, applications, site/boutique |
| 28 | Rayons concentriques : savoir quand NE PAS les appliquer | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 29 | Fondamentaux visuels : profondeur, élévation, couleur 60:30:10 | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 30 | Vitesse : la checklist des 31 correctifs dès la conception | Performance | Applications, site/boutique, backend |
| 31 | Race conditions : vérifier et écrire en une seule opération atomique | Données, paiements et sécurité | Backend, applications, site/boutique |
| 32 | Bugs silencieux : heartbeat sur chaque tâche planifiée | Exploitation, fiabilité et qualité du code | Backend |
| 33 | Type-safety complète : le build attrape les erreurs, pas les clients | Exploitation, fiabilité et qualité du code | Applications, site/boutique, backend |
| 34 | Tests de régression ciblés, pas 100 % de couverture | Exploitation, fiabilité et qualité du code | Applications, site/boutique, backend |
| 35 | Authentification louée, autorisation maison (RLS) | Données, paiements et sécurité | Backend, applications, site/boutique |
| 36 | Code mort supprimé (l'IA le lit encore) | Exploitation, fiabilité et qualité du code | Applications, site/boutique, backend |
| 37 | Base de production : jamais d'écriture à l'aveugle | Données, paiements et sécurité | Backend |
| 38 | Sauvegardes restaurées pour de vrai | Exploitation, fiabilité et qualité du code | Backend |
| 39 | Webhooks pour les paiements, pas la page de succès | Données, paiements et sécurité | Backend, site/boutique, applications |
| 40 | Laptop et production : bases séparées, migrations | Données, paiements et sécurité | Backend |
| 41 | Alertes de dépenses et plafonds | Exploitation, fiabilité et qualité du code | Backend |
| 42 | Injection de prompt : limiter ce que l'IA peut faire | Données, paiements et sécurité | Backend, applications, site/boutique |
| 43 | Plan de panne prêt avant la panne | Exploitation, fiabilité et qualité du code | Backend |
| 44 | Base normalisée : chaque info à un seul endroit | Données, paiements et sécurité | Backend |
| 45 | Abstractions et frontières de modules claires | Architecture et serveur | Applications, site/boutique, backend |
| 46 | Safe areas : aucun contrôle sous les gestes système | Écrans, états, formulaires et navigation | Design system, applications, site/boutique |
| 47 | Design system : tokens et composants, pas de valeurs génériques | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 48 | Mode sombre : ne pas inverser, reconstruire par tokens | Géométrie, espacements et finitions visuelles | Design system, applications, site/boutique |
| 49 | Héberger plusieurs applications sur un seul serveur | Architecture et serveur | Backend, applications, site/boutique |

## Annexe 3 — Plan de réalisation en phases, avec validations

Ordre imposé : le design system d'abord, les applications ensuite, une par une. Chaque phase se termine par une présentation à Baptiste et n'enchaîne sur la suivante qu'après sa validation explicite. Un livrable non démontré (écrans rendus, tests, mesures) n'est pas terminé.

### Phase 0 — Choix de marque et de périmètre, à valider

- **Livrables** : propositions argumentées pour les couleurs de marque (rôles 60:30:10, thèmes clair et sombre, contrastes), les typographies, le style de coins (squircle, pilule, onglets dossier ou non) ; liste précise des applications à recoder, de leurs noms et périmètres ; choix de stack, d'hébergeur, de fournisseur d'authentification et de paiement.
- **Validation Baptiste** : choix arrêtés et écrits. Rien n'est codé avant cette validation, hormis des maquettes de proposition.

### Phase 1 — Tokens du design system

- **Livrables** : tokens de couleur par rôle et élévation, déclinés clair et sombre selon la règle 48 (règles 29, 48), échelle d'espacement de 8 (règle 10), rayons concentriques/squircle/pilule en variables et formules (règles 17, 25, 26, 28), échelle typographique et unités (règles 1, 16), ombres trois couches (règle 29), tokens motion — ressorts 380/26 et 170/21, durée ~280 ms, stagger i × 70 ms, reduced-motion (règles 12, 15) —, safe areas en valeur système (règle 46). Documentation des tokens avec exemples rendus, clair et sombre.
- **Validation Baptiste** : les tokens rendus sont approuvés visuellement. Aucun composant n'est codé avant.

### Phase 2 — Composants de base, états complets

- **Livrables** : boutons calculés et pilule (règles 1, 9, 14, 26), champs de formulaire mobiles (règle 5), toasts morphés (règles 18, 20), toggles et onglets (règles 2, 14, 24), navigation et app shell stable (règles 23, 27, 46), listes avec tri/drag/undo sans mouvement sous le pointeur (règles 2, 8, 19), compteurs qui roulent (règle 21), motifs de fond (règle 22), écrans de réglages (règle 3). Chaque composant livré dans tous ses états (règle 4), avec ses micro-animations (règles 2, 8, 14) et son équivalent reduced-motion. Bibliothèque consultable, un écran par composant, états visibles.
- **Validation Baptiste** : chaque composant approuvé dans ses états, au tactile et au curseur, petit écran (~360px) et police agrandie.

### Phase 3 — Écrans types et déclinaison site / boutique

- **Livrables** : écrans types des applications (accueil/liste, détail, formulaire, réglages, connexion, vide, erreur, hors ligne) n'utilisant que tokens et composants (règles 4, 47) ; déclinaison site (pages, hero, navigation) et boutique (fiche produit, panier, checkout, compte client) selon A.4, mêmes tokens et composants.
- **Validation Baptiste** : les écrans types et les déclinaisons sont approuvés. Le design system est alors figé en version 1 ; toute évolution ultérieure passe par les tokens et composants, jamais par des valeurs locales dans un écran.

### Phase 4 — Socle technique

- **Livrables** : monolithe modulaire et frontières de modules (règle 45) ; authentification louée + autorisations serveur/RLS avec tests d'accès croisé (règle 35) ; schéma normalisé, environnements séparés, migrations versionnées (règles 40, 44) ; opérations atomiques et idempotence sur les flux sensibles (règle 31) ; webhooks paiements signés (règle 39) ; rate limiting (règle 11) ; type-safety et CI bloquante (règle 33) ; premiers tests de régression ciblés (règle 34) ; error tracking, alertes, heartbeat, endpoint /health (règles 13, 32) ; sauvegardes avec restauration testée et chiffres notés (règle 38) ; alertes de dépenses (règle 41) ; pipeline de déploiement avec rollback testé (règle 6).
- **Validation Baptiste** : démonstration du socle — inscription, connexion, paiement de test par webhook, restauration de sauvegarde, rollback — avant la première vraie fonctionnalité.

### Phase 5 — Première application

- **Livrables** : la première application recodée entièrement sur le design system et le socle, écrans dans leurs sept états (règle 4), performance mesurée selon la checklist de la règle 30, tests de régression sur ses flux critiques (règle 34).
- **Validation Baptiste** : parcours complets testés par Baptiste sur téléphone et desktop. La deuxième application ne démarre qu'après cette validation ; les retours alimentent le design system (tokens/composants), pas des rustines locales.

### Phase 6 — Applications suivantes, site et boutique

- **Livrables** : les autres applications, une par une, puis le site internet et la boutique en ligne, tous sur le même design system et le même socle. Chaque surface réutilise les composants existants ; un besoin nouveau devient un composant du système, validé comme tel.
- **Validation Baptiste** : à chaque surface livrée, comme en phase 5.

### Phase 7 — Mise en production et exploitation

- **Livrables** : décision d'hébergement arrêtée et mise en place avant la première mise en production — si VPS unique partagé, conteneurs isolés par application, reverse proxy seul sur 80/443, aucun port publié pour applications et bases, limites de ressources et rotation des logs (règle 49) ; déploiements sans coupure vérifiés (règle 6), plan de panne écrit et accessible (règle 43), alertes et heartbeat actifs (règles 13, 32), sauvegardes restaurées en exercice d'incendie (règle 38), plafonds de dépenses en place (règle 41), mesure de la vitesse réelle des utilisateurs (règle 30 point 30), procédure d'écriture en production selon la règle 37.
- **Validation Baptiste** : mise en production de chaque surface approuvée une à une, avec les chiffres de fiabilité connus : perte de données maximale, durée d'indisponibilité en cas de restauration, temps de rollback.
