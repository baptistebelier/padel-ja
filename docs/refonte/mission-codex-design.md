# Mission 2 pour Codex : un premier design system sur les maquettes grises (15/12/2026)

À faire **après** la mission 1 (`mission-codex-figma.md`). Réponds et écris en français. But : donner à Baptiste un
**premier aperçu visuel** des nouvelles applis. C'est un essai, qui sera repris et validé ensuite.

## À lire d'abord

1. `docs/regles-design.md` : **les règles de design déjà validées par Baptiste** (DA « sport », squircle, en-têtes,
   boîtes, navigation). Elles priment sur tout le reste.
2. **`docs/refonte/regles-ui-30.md` : les 30 règles d'interface**, avec en tête les décisions de Baptiste qui
   priment. Applique-les toutes à ce qui se voit dans Figma, en particulier : 1 (padding des boutons), 9 (cibles de
   44 px), 10 (grille de 8), 16 (la bonne unité), 17 (squircle), 20 (icônes alignées), 24 (onglets dossier),
   25 et 28 (rayons concentriques), 26 (padding optique des pilules), 29 (profondeur, élévation, couleur).
3. `docs/refonte/plan-*.md` et `docs/refonte/figma-maquettes.md` (ton rendu de la mission 1).

## Étape A : le design system (une nouvelle page Figma `Refonte · Design system`)

Un seul système pour les 3 applis ; chaque appli ne change que sa **couleur d'accent** et son logo.

- **Variables Figma** (collection « Refonte ») avec deux modes **Jour** et **Nuit** :
  - accents : /Pista bordeaux (avec rose pour le P du logo), /Buvette bleu, /Dojo citron (lime) ;
  - pour chaque rôle une **famille de nuances** (fond, surface, surface 2, contour, texte, texte secondaire, accent,
    accent doux), pas une seule couleur. Répartition 60 % fond neutre / 30 % surfaces / 10 % accent : l'accent reste
    rare et ressort ;
  - **jamais de texte ou de pictogramme clair sur le citron** (texte foncé sur lime) ;
  - espacements sur la grille 4 / 8 / 16 / 24 / 32 / 48, rayons concentriques, tailles de texte (12 minimum).
  - **unités** : Figma ne connaît que les pixels ; nomme chaque variable de taille avec son équivalent pour le code
    (base 16 px = 1 rem : « texte-14 = 0,875 rem », « espace-16 = 1 rem »). Dans le code, les textes seront en rem
    et les boutons calculés en em (règles 1 et 16).
- **Composants** à partir de ceux de la mission 1 : boutons (principal, secondaire, discret, danger), champs, listes
  déroulantes (même largeur et même style que la boîte d'où elles partent), cartes, intercalaires, barre latérale,
  barre du bas, panneau latéral, panneau du bas, pastilles, état vide.
- Règles à appliquer partout (détail dans `regles-design.md`) :
  - **coins en squircle** (corner smoothing 60–100 % dans Figma), sauf cercles et pilules ;
  - **contour noir sur tous les boutons ; ombre dure (néo-brutaliste) seulement sur la boîte principale et le bouton
    principal** ; toutes les autres cartes en profondeur douce à trois couches (règle 29) ;
  - une boîte dans une boîte = trait fin + fond d'une autre
    nuance, jamais le même fond sur le même fond ;
  - **onglets « dossier »** collés à la carte qu'ils commandent (règle 24) ;
  - titres d'en-tête posés sur le fond, sans boîte ;
  - barre du bas au téléphone décollée des bords, en pilule ; barre de navigation sur ordinateur et iPad en
    squircle ;
  - pictogrammes au trait simples, **jamais d'emoji**.
- Présente sur la page : la palette Jour / Nuit des 3 applis, l'échelle de texte, les espacements, et tous les
  composants avec leurs états (normal, survol, appuyé, désactivé).

## Étape B : habiller les écrans

- **Duplique** les pages grises en pages `Refonte · Visuel · …` (ne modifie pas les pages grises : elles servent à
  valider l'organisation).
- Habille **d'abord /Dojo** (bureau et terrain), en mode Jour **et** une ou deux maquettes en mode Nuit ; puis /Pista ;
  puis /Buvette. Si le temps manque, mieux vaut /Dojo complet et soigné que tout à moitié.
- Remplace les blocs gris par les composants du design system (instances, pas de copies détachées), les carrés de
  pictogrammes par de vrais pictogrammes au trait.
- Garde exactement l'organisation des maquettes grises : ne déplace rien, n'ajoute ni ne retire de bouton.

## Rendu

1. Les pages Figma ci-dessus.
2. Ajoute à `docs/refonte/figma-maquettes.md` une section « Design system (essai) » : liens, et la liste des choix
   faits quand `regles-design.md` ne disait rien.
3. Commit de ce fichier de docs seulement, message en français, puis
   `git fetch origin && git rebase origin/main && git push origin HEAD:main`.

## Interdits

Aucun fichier de code ; aucune page Figma existante modifiée ou supprimée (les pages grises de la mission 1 non
plus) ; pas d'emoji ; pas de photo ; ne touche pas à Render, Supabase, Shopify ni aux e-mails.
