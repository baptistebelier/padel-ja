# Mission pour Codex : maquettes de structure en gris dans Figma (15/12/2026)

Rédigée par Claude pour Baptiste. Réponds et écris tout en français.

## Le but

Dessiner dans Figma les **maquettes de structure** (« wireframes ») des 3 applis refondues, à partir des plans validés
par Baptiste. On valide ici l'**organisation** : menus, pages, ce qui est en haut, ce qui est en dessous, où sont les
boutons. **Pas de couleurs, pas de décor, pas de design final.** Le design system viendra après.

## À lire d'abord (dans ce dépôt, dossier `docs/refonte/`)

1. `00-synthese.md` : le diagnostic et les tâches clés de Baptiste.
2. `plan-dojo.md`, `plan-pista.md`, `plan-buvette.md` : **la source de vérité**. Chaque écran que tu dessines doit
   suivre ces plans à la lettre. Si un plan ne dit pas quelque chose, choisis le plus simple et note-le (voir
   « Rendu »).
3. Les inventaires (`inventaire-*.md`) pour connaître les vraies fonctions et les vraies données (noms des champs,
   intitulés).

## Le fichier Figma

- Fichier existant de Baptiste : clé `IjMK608nhnzoq0pxl7TnJO`.
- **Crée de nouvelles pages, ne modifie ni ne supprime aucune page existante.** Pages à créer, dans cet ordre :
  1. `Refonte · Dojo bureau`
  2. `Refonte · Dojo terrain`
  3. `Refonte · Pista bureau`
  4. `Refonte · Pista direct`
  5. `Refonte · Buvette téléphone`
  6. `Refonte · Buvette ordinateur`
  7. `Refonte · Pages publiques`
- **Commence par /Dojo (pages 1 et 2)** et termine-les entièrement avant de passer à /Pista, puis /Buvette.

## Conventions des maquettes

- **Tailles de cadre** : ordinateur 1440 × 900 ; iPad paysage 1180 × 820 (pour l'écran de pilotage /Pista) ;
  téléphone 390 × 844. Les pages longues peuvent dépasser en hauteur.
- **Uniquement des gris** : fond `#F5F5F5`, blocs `#E4E4E4`, contours `#BDBDBD`, texte secondaire `#7A7A7A`,
  texte principal `#1F1F1F`. L'**action principale** de chaque écran en noir `#1F1F1F` avec texte blanc, pour qu'on la
  repère d'un coup d'œil. Rien d'autre en couleur.
- **Police** : Inter (Regular, Medium, Bold). Tailles : titre 24, sous-titre 18, texte 14, petit texte 12 (jamais
  moins de 12).
- **Pictogrammes** : un carré gris de 20 × 20 avec une étiquette courte à côté si besoin. Pas d'emoji.
- **Données réalistes** en français (élèves, séances, tournois), cohérentes d'un écran à l'autre : club « Chiquita
  Padel », élèves Camille Roux, Inès Faure, Thomas Leroy, Nathan Colin, groupe « Adultes compétition », tournoi
  « Open /RAM Padel P250 ».
- **Auto-layout partout**. Crée des **composants** pour ce qui se répète : barre latérale, barre du bas, en-tête,
  carte de séance, ligne d'élève, carte de match, panneau latéral, panneau du bas.
- **Nommage** : chaque cadre porte le nom de l'écran (« Dojo bureau · Élèves · fiche »). À côté de chaque cadre, un
  petit texte d'annotation (2–3 lignes) : ce que fait l'écran et quelle tâche de Baptiste il sert.
- Règles communes des plans à respecter visiblement : un seul endroit par chose, **une seule action principale par
  écran**, actions sur place (panneau latéral sur ordinateur, panneau du bas au téléphone).

## Écrans à dessiner

### /Dojo bureau (ordinateur)
1. Aujourd'hui (séance en cours avec l'appel Présent / Absent, À faire, Ce mois-ci) ; onglet « Mon tableau ».
2. Menu « + Nouveau » ouvert (les 6 choix du plan).
3. Planning Semaine ; Planning Semaine avec le **panneau d'une séance** ouvert à droite (Reporter, Annuler, Déplacer,
   Remplaçant, Salle / extérieur, Supprimer) ; Planning Jour ; Planning Mois.
4. Élèves : liste à gauche + fiche à droite avec le **bloc « Où il en est »** en tête, onglet Séances ouvert ; la même
   fiche onglet Paiements.
5. Groupes : liste + groupe ouvert (onglet Séances avec cycles).
6. Messages : liste + conversation.
7. Argent : À encaisser ; Encaissé ; Formules et tarifs.
8. Statistiques.
9. Réglages (Profil) et Réglages › Agenda et réservation.
10. Recherche Ctrl+K ouverte.

### /Dojo terrain (téléphone)
1. Aujourd'hui avec l'appel en un geste.
2. Panneau du bas d'une séance (appel + Reporter, Annuler, Déplacer, Remplaçant).
3. Planning Jour ; Planning Semaine en grille (une colonne par jour).
4. Élèves : liste ; fiche avec « Où il en est ».
5. Messages : liste ; conversation.
6. Menu de l'avatar (réglages légers).

### /Pista bureau (ordinateur, et iPad pour le pilotage)
1. Accueil (tournoi en cours en grand).
2. Tournois (liste) ; Calendrier ; Joueurs ; Championnats ; Statistiques.
3. Tournoi homologué, étape 1 Préparer (fiche + inscriptions) avec l'en-tête des étapes.
4. Étape 2 Convocations puis tirage (une seule page, convocations en haut, tirage dessous).
5. Étape 3 **Écran de pilotage** en 1440 × 900 **et** en iPad 1180 × 820 : terrains en haut, agenda glisser-déposer
   au centre, onglets à droite (À suivre, Repos, Alertes, Pointage, Rythme) ; avec le panneau de saisie de score.
6. Étape 4 Tableaux et résultats (avec « Clôturer le tournoi »).
7. Étape 5 Diffusion (relier une TV par QR, vues, télécommande, QR de la page publique).
8. Fenêtre Documents.
9. Animation en 3 étapes (Joueurs, Jouer, Classement).

### /Pista direct (téléphone)
1. Terrains (une carte par terrain) ; saisie du score (2 gestes).
2. Programme ; menu « Déplacer un match d'urgence ».
3. Pointage (compteur d'arrivées).
4. TV (télécommande complète).
5. Accueil hors tournoi.

### /Buvette téléphone
1. Accueil (« Pour moi » + mur) ; menu Publier ouvert.
2. Agenda « Mes événements » ; Agenda du club.
3. **Mes cours** (prochains cours, Où j'en suis, Mon suivi, Réserver, Enseignants) ; version parent avec choix de
   l'enfant.
4. Messages (Club / Cours / Équipes) ; conversation.
5. Club (sections Jouer, Le club, Bar, Vie du club) ; Tournois ; Bar.
6. Moi.
7. Gérer le club (accueil de l'espace bureau).

### /Buvette ordinateur
1. Accueil (menu à gauche, mur centré, Pour moi à droite).
2. Messages (liste + conversation).
3. Gérer le club (rubriques à gauche).

### Pages publiques
1. Connexion unique (3 variantes : /Pista, /Dojo, /Buvette, seul le nom change).
2. Réserver un cours (les 4 étapes).
3. Page publique d'un tournoi (tableaux, programmation, résultats en direct) en téléphone et en ordinateur.

## Rendu attendu

1. Les pages Figma ci-dessus remplies.
2. Un fichier `docs/refonte/figma-maquettes.md` dans le dépôt, avec :
   - le lien Figma de chaque page (et des cadres principaux) ;
   - la liste des **choix que tu as faits** quand le plan ne disait rien (une ligne chacun) ;
   - ce qui n'a **pas** été fait, s'il en reste.
3. Ajoute 3 lignes dans `docs/etat.md` (section la plus récente) : « Maquettes de structure Figma faites par Codex le
   …, à relire par Claude et à valider par Baptiste ».
4. Commit des **deux fichiers de docs seulement** (aucun fichier de code), message en français, puis
   `git fetch origin && git rebase origin/main && git push origin HEAD:main`. Le hook lance `npm test` : il doit passer.

## Interdits

- Ne modifie **aucun fichier de code** (`club/`, `public/`, `server.js`, `lib/`, `ecrans/`, `test/`).
- Ne modifie ni ne supprime **aucune page Figma existante**.
- Pas de couleurs, pas d'images, pas d'emoji, pas de design final.
- Ne touche pas à Render, Supabase, Shopify, ni aux e-mails.
