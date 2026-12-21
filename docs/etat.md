# Carnet de bord — état des chantiers

À lire au début de chaque session (Claude ou Codex), puis à tenir à jour à la fin : ce qui est fait, ce qui reste,
les décisions prises. Court et factuel ; le détail est dans le code et l'historique git.
Dernière mise à jour : 20/12/2026.

## Où on en est (19/12) — à lire en premier
**Chantier principal : refonte complète des 3 applis** (organisation, écrans, design system commun), décidée le 15/12.
On garde le serveur, Supabase et Render. Les applis actuelles restent en ligne ; on n'y corrige que les vrais bugs et
les demandes directes de Baptiste. Les lots V5 et V6 de l'audit sont donc remplacés par la refonte.
1. Fait : inventaires et plans (`docs/refonte/00-synthese.md`, `plan-dojo.md`, `plan-pista.md`, `plan-buvette.md`),
   avec les décisions de Baptiste. Les 30 règles d'interface (textes en rem, boutons en em, grille de 8, cibles de
   44 px, onglets dossier…) sont dans `docs/refonte/regles-ui-30.md` ; ses décisions en tête priment.
2. **Reboot du 19/12** : Baptiste a fourni un cahier des charges de 49 règles
   (`docs/refonte/cahier-des-charges-49-regles.md`), qui prime sur les anciennes règles en cas de contradiction. Il
   avance par phases, avec arrêt et validation de Baptiste à chaque fin de phase. Refonte du visuel, du squelette et de
   l'UX, **pas des fonctionnalités**. Dans Figma seulement pour l'instant : aucun code.
3. **Maquettes de Codex abandonnées** (Baptiste n'était pas convaincu) : ne pas les relire ni s'en servir
   (`docs/refonte/figma-maquettes.md`, pages « Refonte · … » de l'ancien Figma). Les inventaires et plans restent valables.
4. Nouveau fichier Figma, seul à utiliser : « /RAM · Reboot des 3 applis », clé `AhFugFLRkHHh4KjuEyNTs2`.
   **Phase 0 validée par Baptiste le 20/12** (six choix conseillés) : nuances par appli, /Pista bordeaux, ombre douce en
   trois couches, squircle, onglets dossier sur ordinateur, nom sur l'onglet actif de la barre du bas, 194 écrans.
   Décidé le 20/12 : Anton pour les titres d'écran et de section, les scores et les terrains (Work Sans pour tout le
   reste, Barlow Condensed retirée) ; contour et ombre dure **seulement sur le bouton principal** (un par écran au plus, jamais sur une carte), avec une ombre **de la même couleur que le contour** (`color/relief-shadow` = `color/relief-outline` : foncé le jour, gris doux la nuit).
   **Phase 1 validée le 20/12** (page « Phase 1 · Réglages du design system »).
   **Phase 2 validée le 20/12** (page « Phase 2 · Composants » : 15 planches, 49 familles de composants avec leurs
   états, 6 téléphones d'essai cliquables ; page « Pictos, logos et Kō »).
   À retenir pour le code : le bouton de repli de la barre latérale est à gauche (il ne bouge pas) ; au-delà de
   120 % de taille de texte, les 4 actions de la carte de séance passent sur deux lignes.
   **Phase 3 validée le 20/12** (design system figé en version 1) : écrans types, pages « /Dojo · écrans » (19:2),
   « /Pista · écrans » (21:2), « /Buvette · écrans » (24:2), « Pages publiques, site et boutique » (26:2).
   Liste, détail, formulaire, réglages, vide, chargement, erreur, hors ligne, réussi, rien trouvé, verrouillé ;
   ordinateur et iPad ; 4 écrans de nuit par appli ; connexion, site et boutique. Écrans reliés par des calques
   transparents « clic → écran ». Non testé : lecture du prototype, texte agrandi à 130 %.
   Décidé le 20/12 : le site et la boutique sont déjà codés, hors du chantier (rien à faire).
5. **/Dojo complet VALIDÉ le 20/12** : 92 cadres page 19:2 (téléphone, ordinateur, iPad,
   4 nuits), 727 zones cliquables, trois départs de prototype (téléphone, ordinateur, iPad). Contrôlé : liaisons
   valides, un seul bouton principal par écran, téléphones à 360 px, échantillon à 130 % et de nuit. iPad : 3 écrans
   seulement. Non relié : les écrans d'attente, d'erreur, hors ligne et verrouillé, des boutons secondaires
   (exporter, modifier, filtres). Non testé : mode Lecture.
6. **/Pista et /Buvette complets livrés le 20/12, à tester par Baptiste** (version Figma « /Pista et /Buvette complets
   cliquables · à tester »). /Pista : 106 cadres page 21:2 (téléphone, ordinateur, iPad, TV, bandeau de stream),
   848 zones, départs téléphone, ordinateur, iPad, écran TV et télécommande. /Buvette : page 24:2, téléphone d’abord
   (Publier, agenda, Mes cours, messages, club, tournois, équipe, bar, Moi, Gérer le club), ordinateur avec « Gérer le
   club » en 8 rubriques à gauche, iPad 2 écrans ; 669 zones. Audits : aucun lien cassé, aucun débordement à 360 px,
   échantillons de nuit et à 130 % bons. Non reliés : les écrans d’état. Calques cachés « temporaire · … » de la page
   pictos (scripts) à supprimer à la toute fin.
7. **Pages publiques des applis livrées le 20/12** (page 26:2, version « Pages publiques des applis cliquables ») :
   réservation sans compte en 3 étapes et « Mes formules » (poser ses dates, annuler), inscription à un collectif,
   mot de passe oublié, connexion aux couleurs de l’appli d’origine (téléphone /Dojo, /Pista, /Buvette ; ordinateur
   /Pista), création de compte en 2 étapes, page publique d’un tournoi (terrains, tableau, poules, programme, fiche
   d’une paire) au téléphone et sur ordinateur. Site et boutique non touchés.
8. **Contrôle d’ensemble fait le 20/12** (version « Contrôle d’ensemble des 3 applis · prêt pour le test ») : polices,
   couleurs liées aux variables, pas d’emoji, cibles ≥ 40 px, 117 couples texte/fond vérifiés jour et nuit, 2 316 liens
   sans casse. Corrigé : « Me déconnecter » et « M’inscrire » partout, têtes de page vides de /Dojo, écrans TV ramenés à
   9 styles (TV/Titre 28 à 88, TV/Texte 20 à 40). Contraste /Pista corrigé : texte secondaire #445c64 (jour) et
   #abb8bc (nuit), rouge d’erreur #9e3708 ; tous les couples texte/fond au-dessus de 4,5. Non relié partout : les écrans d’état ; mode Lecture non testé.
9. **Prototypes VALIDÉS par Baptiste le 20/12** (/Dojo, /Pista, /Buvette, pages publiques).
   Ordre du code fixé par Baptiste : /Dojo, puis /Pista, puis les pages publiques, puis /Buvette. Les nouvelles applis
   se construisent à côté des actuelles en gardant serveur, base et fonctions.
10. **Socle commun codé et VALIDÉ le 20/12** : `club/socle/` (servi sous `/club/socle/…`), en CSS et JS
   classique sans framework. `jetons.css` est généré depuis les réglages Figma par `node tools/socle-jetons.cjs` (ne pas
   l’éditer à la main) ; `base.css`, `composants.css` (tous les composants de la page « Phase 2 · Composants »),
   `pictos.js` (58 pictos), `logos.js`, `socle.js` (comportements, API `window.Socle`). Vitrine de tous les états :
   `/club/socle/vitrine.html?app=dojo|pista|buvette|petrole&mode=jour|nuit&texte=130`. Prochaine étape après
   validation : /Dojo. Supprimer les calques cachés « temporaire · … » du Figma (page 7:2) quand le code n’en aura plus besoin.
11. **Nouvelle /Dojo EN COURS (20/12)** : `club/dojo.html` (à côté de `coach.html`, qui reste intacte jusqu’à la
   bascule) charge le socle et tout le moteur de `coach/` (données, enregistrement, actions `A`), sans l’ancien CSS.
   Fichiers `club/dojo/` : `0-avant.js`, `1-coque.js` (barre latérale, barre du bas, en-tête ; `DJ.V`/`DJ.T` = écrans
   et titres redessinés, qui remplacent `V`/`TITLES` à l’affichage), `2-aujourdhui.js`, `3-planning.js` (jour, semaine,
   mois), `4-seance.js` (séance ouverte + écran Bilan `djBilan`, mêmes formulaires `co-theme`/`co-bilan`),
   `pont.css` (passerelle : habille l’ancien vocabulaire .card/.btn/.item/.sheet des écrans pas encore redessinés),
   `5-eleves.js` (liste, fiche ; rubrique Séances redessinée, les autres rubriques via la passerelle),
   `6-messages.js` (liste unique élèves + groupes ; sur ordinateur la conversation à droite ; en page, la barre de
   saisie #foot réaffichée), `dojo.css`. Faits : coque, Aujourd’hui, Planning, Séance, Bilan, Élèves, fiche, Messages.
   EN LIGNE le 21/12 (4070738) à côté de l’ancienne : https://coach.riseandmove.fr/dojo.html (vraies données une fois
   connecté ; coach.html inchangé). Chaque envoi : changer VERSION de sw.js (le service worker de /Dojo garde les
   fichiers en cache).
   Reste : rubriques Progression/Échanges/Fiche à redessiner,
   Groupes, Argent, Statistiques, Réglages, Notifications, Nouveau, feuilles (Reporter, Annuler, Déplacer,
   Remplaçant, Noter un paiement), iPad, nuit ; puis tests d’écran pour dojo.html, `CORE` de `sw.js`, bascule.

**/Pista, fait le 21/12 (tournoi de 7 paires de Baptiste)** : les horaires posent les matchs un par un, au plus tôt,
tous terrains confondus (avant : un terrain entier, puis le suivant ; la poule de 4 ne jouait pas 2 matchs à la fois) ;
tirage par l'ordinateur = les cartes du tirage réel retournées seules toutes les 2,6 s (en serpentin, un chapeau par rang,
chaque carte porte sa place) ; poule des non-qualifiés en poules + TF (3 à 5 paires, places suivantes ; par défaut en
P25 et P50, réglage « Non-qualifiés » dans Formule) ; convocations des poules après le tirage, à l'heure du premier match
de poule (annulées avec le tirage). Tests : `test/poules7.test.js`.

**À vérifier sur /Pista** : à l'écran, la poule de consolante du 18/12 (Tableaux, TV, PDF) ; seuls les tests l'ont
contrôlée.

## Comment on travaille
- Applis : /Pista (juges-arbitres, `public/`), /Buvette (club, `club/index.html`), /Dojo (enseignants, `club/coach.html`).
  Un seul serveur `server.js` (Render, service `srv-dbb2bpm7bikc73bfu7s0`), données Supabase.
- Copie de travail de Claude : `padel-ja/.claude/worktrees/da-sport`. Mise en ligne :
  `git fetch -q origin && git rebase -q origin/main && git push -q origin HEAD:main` (Render déploie tout seul).
- Avant chaque envoi : `npm test` ; si changement de fonctionnement, aussi
  `SUPABASE_URL=https://exemple.invalid SUPABASE_SERVICE_KEY=sb_secret_essai npm test` et `npm run test:ecrans`.
- Après une modification de `club/`, changer `VERSION` dans `club/sw.js`. Prettier seulement sur les JS de `club/` modifiés.
- En local : serveur de prévisualisation « post-prod » (port 4877) ; démos : `/coach/` (Dojo), `/club/demo` (Buvette),
  `/demo` (Pista). Le service worker garde l'ancienne version : le désinscrire avant de vérifier.
- Le module de confidentialité bloque le shell sur les fichiers qui contiennent l'e-mail de Baptiste
  (`server.js`, `ecrans/ecrans.ecran.mjs`) : les lire et les modifier avec les outils Read / Edit / Grep.
- Économie de jetons (décision du 27/11) : sessions courtes (une par sujet) ; Codex fait le travail mécanique
  (chercher, modifier, tester) sur une consigne précise de Claude, Claude relit, vérifie et met en ligne ;
  vérifier par des mesures en texte, une seule capture réduite par écran modifié.

## Fait le 15/12 — lots V2, V3 et V4 de l'audit (couleurs, texte, mouvement)
- **V2 couleurs (en ligne)** : /Dojo la nuit, barre et boîte principale violet très sombre `#221A33` (le citron reste
  sur l'actif et les actions) ; /Buvette, le citron posé en dur devient l'accent clair du club (`--c-lime` =
  `--c-hero-sh`). Restent pour V5 : rayures du motif et zone danger.
- **V3 texte** : tailles en rem partout (`tools/polices-rem.cjs`, 1 477 conversions, rendu identique) ; marges des
  boutons calculées sur la hauteur des lettres (`1lh`/`1cap`, `composants.css` 20) ; cibles de 44 px au téléphone.
  Restent sous 44 px : boutons de tableau et de score de /Pista, icônes de l'agenda.
- **V4 mouvement** : jetons `--ease-in` / `--ease-out` / `--ease-ressort` / `--dur-1..3` (`ds.css`), posés sur les
  85 transitions sans courbe (`tools/courbes.cjs`) ; interrupteurs en ressort ; feuilles qui redescendent à la
  fermeture (`closeSheet`, sauf remplacement). `club/mouvement.js` (3 applis) : chiffres qui roulent, indicateur qui
  glisse sur `.seg` / `.r-tabs` / `.plan-modes` / `[role=tablist]` (pas les intercalaires ni la barre du bas), cascade
  des cartes au changement d'écran (`ramCascade`), suppression qui garde sa place puis se referme (`ramRetire`) et
  retour à l'annulation (`ramRevient`) — branché sur publication, idée, carte du tableau /Dojo. /Pista : colonne du
  tournoi repliée par un seul bouton fixe (`aria-expanded`), bande de pictos ; fondu entre pages sur grand écran
  seulement (au téléphone la barre d'adresse le cassait) ; « réduire les animations » partout.
  Suite du V4 (même jour) :
  - **/Pista « Annuler 5 s »** : plus aucun `confirm()` dans `public/`. `public/js/annuler.js` (`ramAnnuler.apres` :
    fait puis défaisable ; `plusTard` : fait au bout de 5 s si on n'annule pas — suppressions définitives, tirage qui
    prévient les joueurs, fusions admin). Le serveur refuse `/undo` avec un `rev` périmé (409), pour ne jamais
    défaire l'action d'un autre (`test/annuler.test.js`).
  - `club/mouvement.js` parties 5 à 10 : listes triées qui glissent à leur place (`ramAvant` / `ramApres`, appelés
    par `render` de /Buvette et /Dojo et par `show` de /Pista ; place mesurée dans le contenu, pas à l'écran) ;
    au glisser du tableau /Dojo les voisines s'écartent (`tbEcarte`) ; case cochée et bouton allumé (`aria-pressed`)
    qui rebondissent ; picto « Plus » de /Pista qui devient une croix ; feuille qui part du bloc touché (`ramDepuis`,
    aussi les fenêtres /Pista) ; ordinateur : aimant sur les boutons principaux, halo sous le curseur, nom des boutons
    à picto déplié dans une bulle ; thème jour/nuit révélé en cercle depuis le doigt (`ramRevele`, View
    Transitions) ; critères vérifiés pendant la frappe (`aria-invalid`) ; barre de sélection qui monte ; état vide
    qui arrive en douceur ; confettis `ramBurst` ; /Pista au téléphone : élastique en haut et en bas.
  - /Pista éditeur : trait continu sous les 9 étapes. Boutons « Sauvegarde… » / « Préparation… » à largeur fixe.
  - Cascade : jamais sur une boîte collée sous ses intercalaires ni sur ce qui reste collé en haut. Feuille qui se
    ferme : plus d'identifiants ni de clic pendant sa sortie (une nouvelle peut s'ouvrir aussitôt).
  - Laissés de côté, sans objet depuis « Annuler 5 s » partout : maintenir 1,2 s pour détruire, sélection qui se
    range en pile. Écran squelette : règle 4, va au V5.
- Suite : V5 et V6 remplacés par la refonte (voir « Où on en est ») ; serveur S1–S3 toujours à faire.

## Fait le 15/12 — lot V1 de l'audit des 30 règles : formes et profondeur (3 applis)
Décisions de Baptiste (14/12) : ombre dure néo-brutaliste (contour du même jeton) seulement pour les boîtes et boutons
principaux ; les autres cartes en trois couches ; onglets « dossier » à la place du coin anguleux ; le visuel d'abord,
le serveur ensuite. Rapport et plan : `AUDIT-REGLES-UI.md` (racine du worktree da-sport, non versionné).
- Ombres (`club/ds.css`) : `--sh-card` = reflet de bord + ombre de contact + ombre ambiante (`--sh-card-ombre` par appli) ;
  boîte principale `--sh-hero` 5 px dure + contour `--c-hero-sh` (/Pista tournoi en cours, /Dojo prochaine séance,
  /Buvette en-tête du club).
- Onglets dossier (`ds.css` 5.4 + `club/empilement.js`) : maintenant aussi dans /Buvette ; coins inversés de l'actif
  (dégradé radial du fond de la boîte) ; le moteur pose `data-ong-g` / `data-ong-d` quand l'actif est le premier ou le
  dernier d'une barre pleine : ce coin de la boîte devient droit, les autres restent arrondis.
- Plus de boîtes carrées : /Buvette (modes de l'agenda en rail, bandeau du jour, encart bénévoles, étiquette de sport,
  direct) ; page publique de réservation de /Dojo (rayons par rôle et squircle à la place du verrou `border-radius:0`).
- Rayons concentriques des menus « … » de /Pista ; marge optique des pilules de /Buvette.
- Captures avant / après : `node tools/captures-lot.mjs <dossier>` (3 applis, téléphone et ordinateur, jour et nuit).

## Fait le 14/12 (nuit, fin) — /Dojo : séances du jour en pile de cartes

- **Aujourd'hui** (téléphone et tablette) : chaque carte de séance se colle en haut (sticky), un liseré de 14 px de plus
  par carte, la suivante se pose dessus ; la carte recouverte rétrécit (0,95) et s'assombrit (0,85) selon le défilement.
  `club/coach/15-pile.js` (réglages `PILE`) + `dojo-sport.css` (« Pile de cartes »). Pas d'effet sous 3 séances, si
  la liste tient dans l'écran, sur ordinateur ou avec « réduire les animations ». Carte plus haute que l'écran : collée
  par le bas, rien n'est caché.

## Fait le 14/12 (nuit, suite) — pastille de la barre du bas à vrai ressort (3 applis)

- **Ressort physique** calculé image par image (Web Animations) : la pastille part de sa position vue et de sa vitesse
  (clics rapides sans saut), s'étire avec la vitesse, se tasse en freinant, dépasse puis revient, s'écrase contre le
  bout de la barre ; picto atteint : couleur en 200 ms + pop, vibration brève (Android). Premier affichage, rotation :
  posée net. « Réduire les animations » : saut direct. Réglages `RESSORT` dans `club/app/8-demarrage.js` (/Buvette,
  /Dojo) et `public/js/rail.js` (/Pista), mêmes valeurs.
- **/Buvette** : les cases hors menu (École, Moi) ne sont plus créées puis retirées : la pastille visait une barre à 7.
- **/Pista** : la barre capture le doigt, le clic natif tombait sur la barre ; l'entrée touchée est retrouvée au lâcher,
  la pastille glisse et la page s'ouvre à l'arrivée.

## Fait le 14/12 (nuit) — /Buvette en DA sport bleue, barre du bas retirée quand on écrit

- **/Buvette bleue** (maquette Figma « Buvette · DA sport bleue », page 196:2, validée) : `club/buvette-sport.css` chargée
  en dernier (`<html data-app="buvette" data-da="sport">`), jetons du socle `club/ds.css` ouverts à Buvette (jour/nuit
  par `data-mode`, posé par `setTheme`). Club sans couleur réglée : bleus de la maquette (`BLEU` dans
  `app/2-couleurs.js`) ; un club avec ses couleurs les garde. Cartes translucides au trait fin, ombre douce ; boutons à
  contour, ombre dure seulement sur les principaux ; sur-titre noir sur les affiches lime ; intercalaires descendus de
  1 px (trait fin de la boîte).
- **Barre du bas** (`club/composants.css`, section 18) : cachée quand on écrit. Conversation /Dojo (la barre restait
  par-dessus la zone de texte) et panneau des commentaires au téléphone.

## Fait le 14/12 (soir) — en-tête de /Dojo sur iPad, titre sans boîte, podium sur l'écran TV de /Pista

- **Bande vide au-dessus de l'en-tête de /Dojo sur iPad (Safari)** : Safari annonçait une zone réservée en haut
  (`env(safe-area-inset-top)`, environ 50 px) alors que la page commence déjà sous sa barre. /Buvette et /Dojo utilisent
  maintenant `var(--sat)` (`club/composants.css`, section 16) : 0 dans le navigateur, la vraie zone seulement pour
  l'appli installée sur l'écran d'accueil. Dans ce cas, la bande `.phone::before` couvre la zone et se fond sur 24 px.
  /Pista n'est pas touché (il se calait déjà bien). À vérifier sur le vrai iPad, et sur iPhone avec l'appli installée.
- **Titre de l'en-tête directement sur le fond, sans boîte** (Baptiste) : `club/empilement.js`, `libres` ajoute
  `.top h1, .appbar h1` ; vaut pour les 3 applis.
- **Écran TV /Pista, vue Classement** : dès que la 1re et la 2e place sont connues, podium à gauche (trophée doré pour
  les vainqueurs, médailles d'argent et de bronze en SVG maison, marches 1 / 2 / 3), le reste du classement listé à
  droite sur deux colonnes. Le titre devient « Classement final » quand toutes les places sont connues
  (`public/js/tv.js` `renderStandings`, `public/css/tv.css` « podium »).
- **Statistiques /Dojo, sélecteur « Tous mes clubs »** : une seule bordure, même cadre que la barre des périodes, flèche.
- **Google Agenda /Pista** : un tournoi clôturé reste dans l'agenda (avant : clôturé le jour même, il disparaissait) ;
  le « P100 Hommes Après-midi » du 14/12 a été remis. `lib/google-agenda.js` `synchroniserPista`, test ajouté.
- **Club principal de Baptiste** : Chiquita Padel (changé dans /Buvette le 14/12 ; TC Test devient secondaire).
- **Suppression de séance de collectif** : le chemin serveur marche (vérifié par le connecteur : séances des 2
  collectifs du 14/12 supprimées, date retirée). Depuis l'iPad, la suppression n'était pas partie (ancienne version en
  cache, probablement). À revérifier par Baptiste sur l'iPad après deux rechargements.
- **Reste à faire, par ordre** : refontes téléphone (Pista :
  calendrier, joueurs, Mes tournois ; Dojo : Statistiques, Tableau, Messages, Bilans, Séance, Formules) ; décalage de
  4 px des intercalaires « Tableaux » ; Kō (écrans vides /Pista, impression, succès du contact Shopify) ; socle commun ;
  périodes administratives et éditeur de séance /Dojo.

## Fait le 14/12 — deux règles communes, tournois des autres clubs dans /Dojo

- **Boîte principale = couleur de la barre** (règle de Baptiste) : `--c-hero` = `--c-menu` dans `club/ds.css`
  (/Pista bordeaux #74102A, #A30F35 la nuit ; /Dojo noir le jour, lime la nuit avec contenu noir ; /Buvette : couleur
  du menu dans `app/2-couleurs.js`). /Pista : terrains en rouge plus sombre, pictos en rose pâle (`pista-sport.css`, fin) ;
  /Dojo : carte « prochaine séance » (`.spnext`, fin de `dojo-sport.css`). Commit e4766c5.
- **En-têtes ni figées ni colorées** : section 16 de `club/composants.css` (/Pista : `.top`, `.appbar`, `.acct .phead`,
  `.acct .page-h` dans le flux, transparentes) ; /Buvette et /Dojo : `#top` reste posée sur `#main` et monte avec lui
  (fin de `app/8-demarrage.js`). Le test d'écran des en-têtes vérifie la nouvelle règle.
- **Tournois /Pista absents de /Dojo** : /Dojo ouvre le club principal (TC Test) et jetait les publications des autres
  clubs ; les tournois de Chiquita Padel n'apparaissaient plus. `coApply` garde les « jatour »/« jaint » des autres clubs
  (`CO_EXT[club].tours`, `coTournoisPosts`), lus par le planning, le rétroplanning et l'écran publication (lecture seule). Commit 2306ebe.
- /Dojo (3e0344c) : drapeau du choix de club et boutons Présent / Absent arrondis ; séance de la carte d'appel qui ne
  dépasse plus ; **planning Semaine au téléphone : grille d'une colonne par jour rétablie** (Baptiste préfère l'ancienne vue ;
  la liste « agenda » de 14-mobile.js, ajoutée le 13/12, est retirée).
- **En-tête dans la page** (/Buvette, /Dojo) : #top n'est plus posée au-dessus de #main ; elle devient son premier bloc
  (app/8-demarrage.js : TOP_EL remis en tête à chaque réécriture de #main.innerHTML). Plus de bordure transparente en haut de
  #main, donc plus de bandeau qui coupait le contenu sur iPhone.
- **Barre du bas façon Instagram** (/Dojo : dojo-sport.css section 25 ; /Pista : pista-sport.css fin + js/rail.js) : barre à
  22 px des bords, cases égales, curseur ovale de la largeur d'une case (6 px de marge), voile dégradé couleur du fond
  sous la barre (#phone::after dans /Dojo et /Buvette, .ps-voile dans /Pista). /Buvette : composants.css section 17 (pictos seuls). Règle
  commune aux 3 applis (Baptiste, 14/12).
- Tests d'écran : 125/125 au vert (14/12). Les anciens échecs suivaient des choix déjà faits (filtres sans compteur
  « (0) », titres d'étape en capitales) ; le test « outils de réservation » attend la mise en page téléphone avant de vérifier.
- Prévisualisation : un ancien serveur d'une autre copie occupe le port 4877 ; config `da-sport` dans `.claude/launch.json`.

- Kō sur le site /RiseAndMove (14/12) : copie NON PUBLIÉE « FullStack /RAM — Kō 12 illustrations (14/12) »
  (thème 206855373147). 12 WebP dans Fichiers Shopify ; bloc modifiable `blocks/ram-ko.liquid` (image, largeurs, alignement,
  marges) dans 404, À propos (modèle manifeste, « Qui je suis »), Coaching padel (« Je débute »), Coaching (formats),
  Academy (analyses vidéo), Créneau des profs, Studio (sous la méthode), Partenariat (contact), accueil (newsletter) ;
  `snippets/ram-ko-etat.liquid` pour panier vide (tiroir et page), recherche et collection vides, T-shirt Hashiru.
  Publié (thème en ligne) le 14/12 à la demande de Baptiste. Reste : « succès du formulaire de contact » non fait.
- Revue design /Dojo et /Pista (14/12) : intercalaires de Programmation /Pista décalés de 410 px sur le menu (empilement.js
  ne prend plus une boîte masquée), picto « Tournoi » vide des statistiques du jour /Dojo, heures collées au bord en vue Jour,
  semaine au téléphone (noms coupés à la syllabe, pile d'avatars masquée), cadre de la photo du profil.
- Coins en squircle (14/12) dans les 3 applis : bloc généré à la fin de club/ds.css (tools/coins-squircle.js), ronds et
  pilules exclus ; vérifié page par page à 390 et 1280 px. Safari garde l'arrondi rond.
- Suppression d'une séance /Dojo (14/12) : les groupes, cours et séances retirés partent enfin au serveur (coPush, les miens
  seulement) ; une séance de collectif supprimée retire aussi sa date du collectif (lib/reservation.js retireDate), sinon le
  cours était recréé.

## Fait du 11 au 13/12 — socle commun, Kō, version téléphone

- Revues ordinateur /Pista (bbc01f6) et /Dojo (5e388e5) ; anciens styles `?ds=0`/`?da=0` supprimés (e07757c).
- Socle commun (planche Figma « Socle commun », page 160:2) : jetons dans `club/ds.css` (par `data-app` et `data-mode`),
  15 composants `r-*` dans `club/composants.css` (lots 1141736, 371fb39, 7060ff2). Inventaire : `docs/inventaire-composants.md`.
- Règles tranchées : navigation flottante en pictos seuls, curseur rond, barre = curseur + 2 × marge (52 + 2×8) ;
  aucune bordure sur navigation, sous-menus, intercalaires et leur boîte ; intercalaire actif à liseré, inactifs bien contrastés ;
  premier onglet collé au bord (coin anguleux) ; contour = couleur de l'ombre dure (boutons principaux, cartes néo-brutalistes), jour et nuit.
- Mascotte Kō (23 scènes) dans tous les états vides : `public/css/ko.css` + `ko/`, `club/ko-scenes.js`, `club/ko-etats.js`
  (liste `docs/etats-vides.md`, 173 états). Pinceau à la couleur de l'appli, liseré crème la nuit. Absent de la démo GitHub Pages.
- Version téléphone /Pista et /Dojo (3630ccb) : barre du bas flottante, curseur glissable au doigt, menus « … » / « Plus »,
  étapes du tournoi /Pista, fiches /Dojo en une page avec sommaire collant ; `club/coach/14-mobile.js`.

### Reste à faire
- /Buvette en DA sport bleu (#2467D6, menu #0B2A5C, ciel #6FB7FF ; nuit #6FB7FF texte foncé) + contour = ombre.
- Passer dans le socle : barre du bas (`--nav-cur/-gap/-h`, geste `public/js/rail.js` et `club/app/8-demarrage.js` à fusionner),
  sommaire collant, tuiles « Plus »/« Nouveau », panneau d'étapes. (Bouton drapeau carré de /Dojo : fait le 14/12.)
- Mobile : refontes non faites (agenda du calendrier /Pista, liste alphabétique des joueurs, cartes de Mes tournois ;
  /Dojo Statistiques, Tableau, Messages, Bilans, Séance, Formules) ; décalage de 4 px des intercalaires « Tableaux » de l'éditeur.
- Kō sur les `p.empty` du tableau de bord / profil /Pista et l'impression. Planche Figma du socle : règle « sans contour » à reporter.
- Bouton drapeau carré (sans arrondi) dans l'en-tête Élèves de /Dojo à harmoniser.

## Fait le 10/12 — /Pista dans la DA « sport » (rouges, pétrole, sans jaune)

- Code : `public/css/pista-sport.css`, injectée par `public/js/theme.js` après `pista.css` (attribut `data-da="sport"`). `?da=0` revient à l'ancien style (mémorisé), `?da=1` le remet.
- Palette Figma /Pista (fichier IjMK608…, collection Applis, mode Pista) : fond #E8EDEE / #00161B, accent #ED254E / #FF3D62, pétrole #0B5563 / #63C7D3, barre #74102A / #A30F35, curseur #ED254E / #F6DDE3.
- Barre latérale flottante en pictos seuls (nom en info-bulle), sous-menu du tournoi en colonne translucide, barre du téléphone en pastille de pictos ; cartes translucides au trait fin ; boutons au contour noir, ombre dure sur les principaux ; vert « tout va bien » remplacé par le pétrole clair ; calendrier aux cases séparées ; aucune carte ni aucun bouton collés.

## Fait le 10/12 — /Dojo dans la direction artistique « sport » (noir, lime, violet)
- Maquette Figma IjMK608… (page « Dojo · Tableau de bord · 3 pistes », planche des éléments, palettes des 3 applis).
- Code : `club/dojo-sport.css` (chargée en dernier) et `club/coach/13-sport.js` (couleurs jour / nuit, 10 fonds au choix
  mémorisés sous `dojo-fond`, suppression immédiate + « Annuler » 5 s à la place des fenêtres de confirmation).
  Active par défaut ; `?da=0` revient à l'ancien style (mémorisé), `?da=1` y revient.
- Barre de navigation flottante : noire le jour (curseur lime), lime la nuit (curseur noir, picto actif violet) ; logo
  détouré en masque (`img/dojo-picto-masque.svg`). Téléphone : pastille aux bouts en demi-cercle, pictogrammes seuls.
- Jamais deux boîtes ni deux boutons collés : le tableau de bord est en cartes séparées ; les boîtes collées par le moteur reprennent un espace.
- Reste : /Buvette et /Pista dans la même DA (palettes validées dans Figma), puis passe fine écran par écran de /Dojo.

## Fait le 08/12 (soir) — réservation : écran de lancement de /Dojo
- `public/reserver.html` montre l’écran de lancement de /Dojo (fond citron #E0F50A, `img/dojo-detoure-noir.png`) au chargement et à chaque actualisation, à la place de « Chargement… » ; il part au premier vrai affichage (0,7 s au moins, 8 s au plus).

## Fait le 08/12 (soir) — /Dojo : corbeille des séances cachée jusqu’au glissement
- Dans la fiche groupe, la règle des boîtes imbriquées rend la carte d’une séance transparente : la corbeille rangée dessous se voyait d’emblée. Elle est maintenant cachée tant que la carte n’est pas glissée (ou survolée à la souris), et la carte prend le fond opaque de sa boîte pendant le glissement (`club/coach/8-ui2.js`, `club/dojo-ui2.css`).

## Fait le 08/12 (soir) — /Dojo : intercalaires des fiches groupe et élève sur téléphone
- `club/dojo-ui2.css` cachait les pictos des intercalaires (.u2itabs) sous 700 px et étirait l’actif : désormais chaque inactif garde son picto, l’actif (picto + titre) ne prend que la place qu’il lui faut.

## Fait le 08/12 (soir) — page de réservation : retouches de Baptiste
- Plus aucun coin arrondi (DA /RAM) : tout est carré sur `public/reserver.html`, y compris la liste déroulante ; seuls les ronds (étapes, avatar, point des jours) restent ronds.
- Le motif de fond de /Dojo est revenu (`club/motifs/w30`), choisi d’après le sport des formules : padel, tennis ou les deux.
- Filtres (au-delà de 6 formules) : le titre de chaque rangée est écrit au-dessus, hors des boutons ; le premier bouton dit « Tout » ; plus de chiffres entre parenthèses.
- Une formule choisie affiche un picto coche dans sa boîte, à droite du prix.

## Fait le 08/12 (fin d’après-midi) — /Dojo : changer le compte relié à un élève
- Fiche d’un élève relié à un compte : bouton « Changer de compte » (coLink en mode changement, club/coach/3-actions.js). La fiche, les groupes (membres ou extérieurs), les séances (appel, ajouts, retraits) et le suivi passent du mauvais compte au bon ; fiches réunies si le bon compte en avait déjà une. Limite connue : si le mauvais compte était lui-même élève dans un groupe, il est déplacé aussi.
- Liste déroulante maison (club/liste.js, commune aux 3 applis) : une <option> avec data-ini / data-img / data-h / data-sub s’affiche avec photo (ou initiales) et une seconde ligne. Utilisé par « Relier à un compte /RAM » : photo et e-mail de chaque compte proposé.
- Comptes hors club (choix 1 de Baptiste) : « Relier » propose aussi les comptes /RAM qui ont un lien avec l’enseignant — adresse d’une fiche élève de ses clubs (réservation), joueurs /Pista de ses clubs avec compte — par lib/comptes-proches.js (GET /api/coach/comptes-proches, 80 au plus), et tout autre compte par son adresse exacte (POST /api/coach/compte-par-mail, 30 recherches par heure). Jamais toute la plateforme. Relier à un compte hors club = la fiche reste une fiche élève et prend son adresse (ramU, ramN) : étiquette « Compte /RAM », la page de réservation la reconnaît. Une fiche posée par erreur sur un adhérent peut repasser sur un compte hors club (nouvelle clé e…). Store : playersWithAccountOfClub. Test : test/comptes-proches.test.js.
- Règle : quand Baptiste a validé la maquette Figma à l’avance, mettre en ligne sans redemander.

## Fait le 08/12 (après-midi) — apparence de la réservation /Dojo refaite à l’identique de la maquette B
- public/reserver.html : la première version gardait l’ancien habillage (grand titre, gros carrés, cartes séparées, fond à motifs, accents roses). Refaite d’après les mesures Figma (B1 à B5, B2 ordinateur 1280) : palette sombre de la maquette fixe (fond #191A17, surface #23261D, relief #2C3026, creux #15170F, trait #414638, citron #E0F500, olive #4F6200), coins 4 px, ombres 4/3 px. Carte de l’enseignant en tête ; une seule carte « carnet » avec rail de ronds reliés (32 px, 40 px pour l’étape en cours, trait citron sous les étapes faites) ; l’étape ouverte se déroule dans le carnet au téléphone, à droite du carnet (360 px) sur ordinateur avec « Étape N sur M » et la validation au pied. Formules en lignes (nom, détail, prix) ; filtres en pastilles seulement au-delà de 6 formules ; bande de 4 jours, horaires 80 × 34 (96 × 42 par moment de la journée sur ordinateur) ; jauge en segments ; « Ajouter une autre date » / « Plus tard » ; champs en creux ; confirmation en liste avec « Annuler ». Logique inchangée. Tests d’écran adaptés (carteOk, pastilles de filtres) — à lancer par Baptiste : le module de confidentialité bloque le shell sur ecrans.ecran.mjs.
- Cas particuliers de la maquette, refaits ensuite :
  - **B0 · élève connectée** : écran d’accueil à la place du carnet dès qu’elle a des formules en cours. « Bonjour Léa », une carte par formule (étiquette Pack / Stage / Abonnement, jauge olive = effectuée, citron = à venir, « Poser mes dates »), puis « Ou choisir une nouvelle formule ». La liste des formules propose « Revenir à mes formules en cours ». Pastille ronde du compte (34 px), « Se déconnecter » masqué au téléphone (il reste dans le menu).
  - **B3 · créneau pris** : bandeau rose au-dessus du carnet. La date prise reste dans la liste, barrée, avec « Autre horaire ». La barre affiche « N dates gardées sur M · Remplace celle du jeudi ». « Continuer » retire la date prise.
  - **B5** : « + Poser mes autres dates » quand il reste des séances (compte connecté) ; il revient sur la formule rechargée, ou sur l’accueil B0.
- Remarque, données d’essai locales : un pack neuf réservé par Léa s’ajoute aux « à venir » de son pack déjà complet (8 à venir sur 5). À regarder côté serveur (droits / regleDroit) si ça se reproduit en vrai.

## Fait le 08/12 (mis en ligne avec l'accord de Baptiste)
- /Dojo, page publique « Réserver un cours » refaite en « carnet de route » (maquette B validée, Figma IjMK608…, page « Dojo · Réservation en étapes ») : frise verticale à pictos, une seule étape ouverte, les faites repliées en résumé avec « Modifier », les suivantes en gris. Étapes : Formule → Jour et créneau → Autres dates (seulement si la formule ou le droit compte plus d'une séance) → Tes infos → C'est réservé. Validation dans la barre du bas (téléphone) ou sous l'étape (ordinateur : carnet à gauche, étape en grand à droite, calendrier et horaires côte à côte dès 1100 px). Olive #4F6200 = fait, citron = en cours. Logique inchangée (reserver, reserver-plusieurs, droits, « Poser mes dates » qui saute directement au créneau ; créneau pris → retour à « Autres dates » ou « Jour et créneau » avec le message). Essayé en local à 375 px et 1280 px : pack d'élève connectée, pack neuf, cours à l'unité (4 étapes), créneau pris.

## Fait le 08/12 (mis en ligne)
- Fusions des fiches lancées aussi 2 s après chaque inscription (server.js, /api/auth/signup) : un nouveau compte retrouve tout de suite les tournois saisis à son nom. Corrige l'échec sur Render de test/personne-unique.test.js (l'inscription arrivait après la fusion de démarrage, à 6 s, sur la machine chargée). Délai réglable (FUSIONS_INSCRIPTION_MS) : test/fiche-joueur.test.js le coupe, car sur Render l'inscription dépassait les 2 s et la fiche partait au premier compte du même nom.

## Fait le 07/12 (mis en ligne le 08/12)
- /Dojo, réserver plusieurs séances d'une formule (page publique public/reserver.html et espace élève connecté). Après le premier créneau d'un pack, stage ou abonnement : liste « Mes dates » (Modifier remplace une seule date, Retirer), « Ajouter une autre date » ou « Je poserai les autres dates plus tard ». Cours à l'unité : parcours inchangé. Élève connecté : « Mes formules en cours » (ex. « Pack 5 séances : 1 effectuée · 2 à venir · 2 à programmer », abonnement en semaines) avec « Poser mes dates », sans racheter. Règles : stage (case « Stage intensif » des packs dans /Dojo, 3 à 5 séances) dans 7 jours à partir de la première séance, y compris en plusieurs fois ; pack = séances restantes et validité (nouveau champ « Validité en mois ») ; abonnement = une séance par semaine (lundi-dimanche) dans la période payée, sans horaire fixe. Serveur : `droitsDe` et `regleDroit` (lib/reservation.js), route `POST /api/public/resa/reserver-plusieurs` (tout ou rien, sous le même verrou, droits recomptés : pas de double réservation ni de double décompte ; créneau pris → 400 { pris } et les autres choix restent à l'écran). Une séance posée sur un achat porte `cours.achat` ; une formule prise sur la page sans achat enregistré porte `cours.lot` / `lotRef` / `lotAt` (repris par l'achat de même formule noté ensuite). resumeAchats décompte maintenant chaque séance de l'achat auquel elle est rattachée. Un e-mail par séance. Test test/plusieurs-seances.test.js ; essayé au téléphone (375 px) sur un serveur local.
- Reste connu (déjà avant) : le parcours à l'unité d'un élève abonné rattache tout seul la séance à l'abonnement, sans limite par semaine (lib/reservation.js, pubReserver, aboFiche).

## Fait le 07/12 (mis en ligne)
- Tournoi clôturé absent de /Buvette (P100 du 04/12) : sa publication « ja-… » avait été supprimée depuis /Buvette (journal du club, 07/12 15 h 00), et un tournoi clôturé n'étant plus enregistré, `jaclub.sync` ne la refaisait jamais. Désormais : « Supprimer » retiré du menu d'un tournoi (club/app/5-actions.js) et suppression refusée par le serveur (lib/ramclub.js, kinds jatour / jaint : « un tournoi se retire depuis /Pista ») ; `jaClub.rattraper` réécrit au démarrage (100 s, `RATTRAPAGE_DELAI_MS`) la publication de chaque tournoi ou animation des 120 derniers jours, internes exclus (recréés, ils préviendraient tout le club). Test test/tournoi-efface.test.js.
- /Pista Programmation : chaque match montre ses heures réelles (chrono dans editor.js, agdBlock et schedCard) : en cours « Depuis 18:26 » et « 34 min de jeu · fin ~19:16 » ; joué « 18:26 → 19:17 · 51 min ». Rien si le score a été saisi d'un coup (début = fin). Mis à jour toutes les 15 s.
- /Pista onglet 08 « Statistiques » dans le tournoi (entre Direct et Écran TV, rangé dans « Plus » au téléphone) : E.liveStats (engine.js, test/stats-direct.test.js), renderStats (editor.js), styles .st-* en fin de pista.css. Recalculé à chaque action et toutes les 15 s : fin estimée contre l'heure de fin réglée (avance / retard, par terrain), matchs joués et par heure, battement moyen entre deux matchs, occupation des terrains, formats changés à la main (minutes en plus), matchs en cours (dépassement de la moyenne du format, fin estimée au rythme minutes par jeu si le score est suivi point par point), repos entre deux matchs (moins de 10 min signalés), paires qui attendent le plus, durée réelle par format (plus court, plus long, serrés / autres, durée conseillée arrondie à 5 min avec bouton « Prévoir »), minutes par jeu, jeux par match, part de matchs serrés et de jeux décisifs. Seuls les matchs lancés avec le bouton lecture sont mesurés.
- Une personne = une fiche (cas de Pablo Torres Purrey : « TORRES-PURREY » saisi au P100 avec sa licence, « Torres Purrey » pour son compte → deux fiches, tournoi absent de /Buvette). Clé du nom commune `nameKey` (lib/store.js : traits d'union, apostrophes, points = espace), recalculée par `store.savePlayer` à chaque enregistrement (recherche comprise) ; recalcul unique des fiches existantes (réglage `nameKeys2`). Fusions sûres d'office (`reconciliation.fusionsSures`, `fusionsAuto` dans server.js : 75 s après le démarrage, toutes les 6 h, 2 s après chaque clôture) : même licence, ou fiches sans compte au même nom qu'une fiche de compte ; sauvegarde complète avant ; la fiche gardée reprend licence, classement, club… des doublons. Homonymes sans compte, ou à licences / comptes différents : toujours à l'Administration. Test test/personne-unique.test.js.
- /Buvette, tournois sur le mur (app/26-tournois.js) : le bouton « Mettre sur le mur » (champ promo de la publication jatour) est remplacé par deux publications à part, figées. « Promouvoir » (tournoi pas terminé, à refaire autant de fois qu'on veut, « Promu le … » dans la liste) → post `trpromo` { tid, tr : affiche figée (titre, dates, lieu, ja sans list/direct/results), body, img } ; seule l'inscription y reste vivante (`jaReg`, sortie de jaBody dans ui/11-tournois.js, lue dans le tournoi tenu à jour par /Pista) + « Voir le tournoi ». « Publier le résultat » (tournoi homologué ou animation terminé) → post `trres` { tid, tr, res : classement complet, body, img } : podium 2-1-3 (.trpod, club.css), « Tout le classement (N) » repliable ; ensuite « Résultat publié » ouvre la publication. Le serveur envoie maintenant le classement complet dans ja.results (lib/jaclub.js : plus de limite à 8 ; la publication vivante en montre 8). Les anciens tournois promus (promo) restent sur le mur. Test d'écran « le bureau promeut un tournoi puis publie son résultat ».
- Analyse du P100 Soirée du 04/12 (12 paires, 4 terrains, scénario 12-4-D) : 19 matchs en D2, 50 min en moyenne (31 à 71) ; finale passée en B2 (92 min) → fin 23:52 au lieu de 23:30 ; terrains occupés à 90 % ; trois matchs relancés avec 2 min de repos (M9, M10, M19).

## Fait le 04/12 (mis en ligne)
- /Pista : le compteur « N/M matchs joués » ne compte plus les exempts (12 paires en tableau de 16 : 20 matchs, plus 32).
- Programmation /Pista : en glissant un match sur un autre, le haut de la boîte (15 %) propose « juste avant », le bas (15 %) « juste après », le centre (70 %) l’échange ; un trait ou un cadre montre la zone pendant le survol.
- /Pista Programmation : glisser-déposer au doigt (iPad) : appui long 0,35 s, copie qui suit le doigt, défilement près des bords, mêmes règles de dépôt qu’à la souris (survoler / deposer partagés). Plus de redessin pendant un glisser (finDrag, aRedessiner) : une sauvegarde reçue en cours de route ne fait plus lâcher le match.
- /Pista Direct & repos : « Lancer » ne fait que lancer le match (message « Match lancé ») ; la fenêtre du score ne s’ouvre plus, elle cachait sur iPad la colonne de droite des terrains et empêchait d’en lancer plusieurs. Toucher la carte ouvre toujours le score.
- /Pista Convocations : pointage joueur par joueur (un bouton par joueur sous la paire, action convoc/joueur, suivi[id].j). Les deux là : la paire passe Présent ; l’un repart : elle reprend son état d’avant (avant). Compteur « joueurs là », feuille de pointage cochée par joueur.
- /Pista Convocations : « Heure changée » ne s’effaçait jamais en ligne (serveur en UTC, tablette à Paris : une heure d’écart). L’heure envoyée est gardée « au mur » (auMur / duMur dans engine.js) ; test dans convocations.test.js.
- /Pista Convocations : trois boutons en bascule Envoyée / Acceptée / Présent (pointage), par paire, groupe ou toutes ; un appui met l’état quel qu’il soit, rappuyer l’éteint (le bouton « Envoyée » de Toutes ne faisait rien quand toutes avaient accepté). État « present » dans convoc/suivi (l’heure changée ne compte plus).
- /Pista Convocations : ajouter des paires de la liste d’attente après validation (convoc/ajouter, ajouterConvoc dans engine.js) : horaires recalculés, les convoquées gardent leur heure si elle existe encore dans leur chapeau, sinon bloc « à relancer » (ancienne → nouvelle heure) ; forfaits non remplacés retirés. Tests dans test/convocations.test.js.
- /Pista Convocations, mode « Tout le 1er tour au premier créneau » (10/12/2026) : proposé seulement quand un chapeau joue sur plusieurs rotations (plus de matchs au 1er tour que de terrains). Toutes les paires d'un tel chapeau sont convoquées à la rotation la plus tôt ; une paire sûre de commencer plus tard (têtes de série exemptées) garde sa vraie heure. Le tirage se fait ensuite par chapeau, sans coupure par rotation. Réglage `tournament.convocMode` (action convoc/mode), gardé dans `convoc.mode` ; textes « premier match à partir de ». Tests dans test/convocations.test.js.
- /Pista Tirage au sort (10/12/2026) : à chaque carte retournée, la paire tirée s'affiche en grand au-dessus des cartes (prénom et nom des deux joueurs, place, TS), animation d'environ 4 s (App.revealPair dans client.js, styles .dreveal dans pista.css et tv.css). La dernière carte d'un chapeau reste 4,5 s à l'écran (App.LINGER), avec l'en-tête de son chapeau ; pendant ce temps on ne peut pas retourner de carte.
- /Pista Convocations, envoi groupé (10/12/2026) : boutons « E-mail à tous » (brouillon Gmail ou autre messagerie, convoqués en copie cachée, texte prêt ; l'image ou le PDF s'ajoutent à la main) et « SMS groupé » (iPhone/Mac : sms:/open?addresses=… ; Android : sms:n1,n2?body= ; ordinateur Windows : numéros et texte copiés). Texte commun : toutes les heures, phrase « N de ces M paires ne commenceront qu'au créneau suivant (vers …) » en mode premier créneau (convocState → groupes[0].attente), durée moyenne prévue d'un match (convocState.duree). Fonctions texteGroupe / envoiMail / envoiSms dans editor.js.
- /Pista Feuille de pointage (bouton dans Convocations, doc=pointage de print.html) : par heure de convocation, une case par joueur, cochée si la paire est pointée Présent, colonne Remarque.
- /Dojo Réglages > Historique : 7 derniers jours d’abord, bouton « Séances plus anciennes » (+30 jours, S.hiJ) ; tout afficher ramait avec 185 séances. Le total et le nombre par mois restent calculés sur toute la saison. Plus d’en-têtes de jour : la date est dans la boîte de l’heure (coSesCard(x, 0, 1) → evCard dt) ; les étiquettes à picto tiennent sur une ligne (fin de dojo-ui2.css).
- Écrans de chargement aux couleurs des applis (couleurs validées le 22/11) : /Dojo citron #E0F50A + logo noir, /Buvette bleu #2467D6, /Pista bordeaux #74102A (public/js/splash.js) ; background_color des 3 manifestes (lancement Android) et SplashScreen de natif/capacitor.config.json (au prochain build Codemagic).
- /Dojo barre de navigation : picto du Tableau de bord identique à /Pista (I.bord, quatre tuiles) ; libellé centré au téléphone (fin de dojo-ui2.css).
- Pictos trop gros : /Dojo Réglages > Historique (picto des en-têtes de jour sans taille, fixé à 20 px en fin de dojo-ui2.css) ; /Pista menu « E-mails et contacts » (pictos sans la classe ic, passent par psIc comme les autres menus).

## Fait le 03/12 (mis en ligne)
- /Pista, suivi des convocations présenté comme l’appel de /Dojo : boutons Envoyée / Acceptée par paire, par groupe et pour toutes (cvBtns, cvLot) ; maintenir et glisser à la souris note plusieurs paires. Remplace la sélection par cases.
- /Pista, Convocations : suivi par paire (T.convoc.suivi, action convoc/suivi : à envoyer, envoyée, acceptée) ; sélection au clic, en glissant la souris, avec Maj, par groupe ou toutes ; état repris dans Inscriptions. L’ancien suivi par groupe (T.convoc.envoye) reste lu.
- /Pista, bouton « E-mails et contacts » (Inscriptions et Convocations) : copie des e-mails, fichier Google Contacts (E.contactsDe, E.googleCsv : numéros en +33, libellé au nom du tournoi) pour les paires retenues, la liste d’attente ou tous.
- /Pista : le repos obligatoire n'entre plus dans les horaires (timeline, autoSchedule) et ne demande plus de confirmation au lancement ; il reste signalé (fenêtre du match, Direct & repos) et E.restChecks garde les heures réelles des repos écourtés.
- /Pista : scénarios de programmation (SCENARIOS, engine.js ; test/scenarios.test.js) pour 8, 10, 12, 14, 16 paires, valables seulement en tableau direct TMC, sur 4 terrains, tout en format D. Choisis à la numérotation des matchs (T.draw.scn) ; un ordre fait à la main passe avant ; rien ne change une fois le tournoi commencé ; les tirages déjà faits gardent leur ordre. Réglage « Ordre des matchs » dans Formule (t.scenario : auto / non). 10 paires : tableau à entrées échelonnées (D.tee10, 17 matchs, 3 ou 4 par paire).
- /Pista, pendant le tournoi : format et terrain d'un match en haut de sa fenêtre (tous les onglets, même match en cours) ; « Changer le format » dans le menu « … » d'un match de la programmation ; la boîte prend la hauteur de la nouvelle durée. Glisser un match ou changer son format ne touche ni au scénario ni aux modèles.
- /Pista, Convocations (nouvel onglet entre Inscriptions et Tirage ; tableau direct) : tirage en deux étapes. Étape 1 (T.convoc, actions convoc/*, engine.js ; test/convocations.test.js) : l'effectif validé, le hasard répartit chaque chapeau entre les rotations du premier match (heures calculées sur un squelette du tableau) ; messages à copier, PDF, « convoqués », avance réglable (15 min), remplaçante à la même heure. Étape 2 : le tirage existant, chapeaux coupés par rotation. Sans convocations, le tirage reste en une fois. Pas d'envoi automatique (pas de coordonnées dans les paires).
- /Pista TV : Programmation, boîtes de nom de piste toutes à 98 px (et ligne « Dernier » réservée) ; Scores en direct, logo de terrain borné en px dans sa plaque. Onglet Programmation : échelle de temps réglée sur le match le plus court (AGD_BOITE), chaque boîte montre le niveau, les équipes et le score ; tout programmé → « À programmer » en bande au-dessus.
- /Pista tirage fluide : App.sendFast (client.js) retourne la carte tout de suite et envoie derrière, dans l'ordre (file hors ligne si coupure) ; attente après chaque chapeau 4 s → 0,8 s, animation 0,9 → 0,35 s ; serveur : droit du propriétaire gardé 60 s (une lecture de base par action en moins). TV Scores en direct : logo de terrain sans plaque.
- /Pista fluide : les actions sans hasard (RAPIDES, client.js) s'affichent tout de suite et partent derrière ; cid par action (serveur : jamais appliquée deux fois, renvoyé dans le flux). Tableau de bord : copie gardée pendant une action de tournoi, relecture toutes les 15 s et au retour, premier essai 4 s (donnees.js).
- /Dojo groupes : un cycle dont il reste des séances à poser n'est plus « terminé » (coInacheve, 92 jours) ; « Groupes terminés » replié sous la liste ; formule achetée → « Ouvrir le groupe et son cycle » ou « Créer le groupe de ce cycle » (coPackGrp) ; étiquette « Dates à poser ».
- /Dojo abonnés : étiquette Abonné (et Rattrapage) dans le planning (coAboSeances) ; report automatique des séances non faites (REGLES.reportAbo, du = quota + report, prorata le mois de départ, a.rat = correction à la main), repris dans /Buvette et la réservation.
- /Pista Convocations : heure de convocation et avance réglable dès l'aperçu.
- /Dojo glissement : l'appui sur la corbeille moins de 350 ms après le glissement était ignoré (vrai défaut, et cause du test intermittent) ; corrigé le 03/12.
- À décider : navigation /Pista sans rechargement entre le tableau de bord et un tournoi.
- /Pista documents (print.html, js/affiche.js) : le logo du club en grand en tête (son nom à défaut), /Pista discret en pied (décision de Baptiste du 03/12 : communication du club avant tout ; remplace « encre seule »), partenaires ; Image JPEG et Story 1080 × 1920 pour chaque document (peinture du DOM sur canvas, sans dépendance ; feuille de partage sur iPad et téléphone). srcLabel ne dit plus jamais « M0 ».
- /Pista arrière-plan de l’habillage TV visible aussi dans le style /Pista (tv.css), et repris en discret dans les documents et stories (Affiche.fond).
- /Pista télécommande : onglet Tirage (lancer, retourner les cartes, terminer ; le code PIN y donne droit, l’annulation reste au juge-arbitre). TV : logo du club à gauche, /Pista discret à gauche de l’heure, tous les écrans.
- /Dojo abonnés : historique mois par mois dans le cadre Abonné (REGLES.histoAbo, coAboHisto) : heures, séances sur dues, report ; abonnements passés gardés.
- /Dojo planning : élèves (photo ou initiales, nom) dans chaque boîte, vues Jour et Semaine (coSesEleves) ; heures plus hautes (CO_H 76, CO_HW 92) ; au téléphone en Semaine, avatars seuls.
- /Dojo jauge de cycle : une graduation par séance prévue, vide à poser, citron foncé posée, citron faite.
- /Pista stories : marges 240 / 300 px, logos sans fond posés sur l’arrière-plan, contenu réduit (--k) pour tenir dans une story ; convocations sur deux colonnes, une seule story, sinon une par heure entière.
- /Pista téléphones des participants : T.prive.tel (action pair/tel, pair/add tels), jamais dans le direct (etatPublic, server.js), lus par GET /tels (juge-arbitre) ; formulaire, fiche de paire, Convocations (appel, SMS prérédigé). Stories : bandeaux pleins haut et bas (le bas passe en citron si un logo est sombre), coordonnées du juge-arbitre (jaMail, à défaut l’e-mail du compte propriétaire).
- /Pista programmation : un match lâché sur un autre propose l’échange de place (schedule/swap), de le poser là, ou rien.
- /Pista inscrits : e-mail (T.prive.mail, comme le téléphone) ; connecteur ja_modifier_inscrits (classement, licence, club, téléphone, e-mail, par licence ou nom), ja_inscrits détaille ; après les convocations, l’ordre au poids est repris si chacun garde son heure (convocCompatible).
- Durée : les rotations sont de 35 min si la durée du format D est réglée à 35 (55 par défaut dans /Pista).
- Éditeur de séance /Dojo : mis de côté par Baptiste le 03/12 ; les périodes administratives existent (créneaux hors cours).

## Fait le 01/12 (mis en ligne)
- /Pista, Inscriptions : poids « NC » à tort pour deux joueurs mal classés (seuil 99 999 dépassé par la somme). NC_RANK passe à 1 000 000 et E.weightLabel affiche NC seulement si un joueur n'a pas de classement (test/poids-paire.test.js). Intercalaires Retenues / Attente / Forfaits recollés à la liste sur ordinateur et iPad : la colonne de saisie, plus haute, étirait la ligne des intercalaires (grid-template-rows: auto 1fr).
- /Pista : survol à la souris des menus visible sur iPad avec souris ou pavé tactile (`any-hover` au lieu de `hover`, qui y est faux), voile 12 % et picto un peu agrandi, animation courte (fin de pista.css).
- Rétroplanning /Dojo → /Buvette (règles tranchées le 01/12 : un par élève, frise par dates, validation d'un bloc, tournois du club ou saisis). Serveur : collection « retro » (lib/ramclub.js : l'élève ne lit que la version proposée et n'écrit que `rep` ; test/retro.test.js), notifications (lib/pushnotif.js : proposition → élève `#/retro/<id>`, réponse → enseignant `#/eleve/<id>`). Commun : club/retro.js (frise par semaines, mésocycles en bandes, tournois en repères, trait du jour, objectifs, tournois) + styles .rt* en fin de ds.css. /Dojo : coach/12-retro.js, fiche élève > intercalaire Saison (créer, modifier, proposer ; copie figée `pub`, version `v`). /Buvette : app/28-retro.js, Moi > Mon suivi > Rétroplanning (J'accepte / Demander une modification). Test d'écran « Rétroplanning ». Pas encore d'outil dans le connecteur /RAM.

## Fait le 30/11 (mis en ligne)
- Menu pleine largeur validé par Baptiste et étendu : dans le menu vertical (ordinateur, iPad en paysage ; /Pista dès 721 px) et le sous-menu, la section active prend toute la largeur de la barre, bord à bord, sans ombre ni contour (fin de club.css pour /Buvette, fin de pista.css pour /Pista ; /Dojo dans dojo-ui2.css).
- /Buvette Boîte à idées (club/app/27-idees.js, tuile dans Club) : tout adhérent propose (titre + détails), tous voient et soutiennent (likers), intercalaires En cours / Faites / Écartées, les plus soutenues d'abord ; le bureau et l'équipe donnent un statut (Nouvelle, À l'étude, Retenue, Faite, Écartée) et une réponse ; commentaires des publications ; l'auteur retire son idée tant qu'elle est Nouvelle. Publication kind « idee », mur: false. Notifications : nouvelle idée → bureau seulement ; statut ou réponse → l'auteur ; soutien → l'auteur.
- Page de réservation /Dojo (public/reserver.html) : le dernier jour du mois, plus aucun jour libre dans le mois → la page passe toute seule au mois suivant (5 tests d'écran tombaient le 30/11 pour cette raison).
- /Dojo : l'affiche d'un tournoi ou d'un événement (.poster) prend la hauteur de son contenu comme dans /Buvette (plus de format 16/10 pleine largeur) ; avec photo, 200 à 280 px (fin de dojo-ui2.css).
- Test d'écran « Réservation : l'élève voit la semaine » : réserve dans deux mois (le mois prochain tombait à moins de 24 h le 30/11).
- /Dojo Élèves > Abonnés : la jauge du mois (séances faites / quota de l'abonnement) est une petite barre de 96 px sur la ligne « 3/4 ce mois-ci » ; c'était un trait vertical sur sa propre ligne (élément en ligne sans largeur ; fin de dojo-ui2.css).
- /Dojo Tableau façon Trello (coach/11-tableau.js ; Aujourd'hui > intercalaire Tableau) : tableau Club (toute l'équipe pédagogique) et Perso (son auteur seul) ; colonnes À faire / En cours / Fait au départ (ids fixes, enregistrées à la première carte), ajout, renommage, déplacement, suppression d'une colonne vide ; cartes avec titre, notes, échéance (en rose si dépassée), enseignant chargé, élève, groupe, couleur ; glisser-déposer, ou colonne choisie dans la fiche au téléphone ; filtre « Les miennes ». Serveur : collection « tache » (lib/ramclub.js, test/tableau.test.js). Pas encore d'outil dans le connecteur /RAM.
- /Pista : le bandeau d'en-tête des pages sans sous-menu (.phead, .page-h) va jusqu'aux deux bords même sur grand écran (fond prolongé par une ombre pleine coupée en haut et en bas ; fin de pista.css).
- /Dojo fiche élève > Séances : sur ordinateur et iPad en paysage, À venir et Faites côte à côte (les boutons deviennent des titres non cliquables, chiffres en 2×2) ; au téléphone et iPad en portrait, une colonne à la fois. Étiquette (Présent…) juste à droite du titre dans toutes les cartes de séance (u2HistCarte). Corbeille : glisse depuis l'intérieur de la carte au survol (souris), glissement de la carte au doigt (déjà en place). Les séances à venir n'ont plus l'enveloppe de glissement (u2swx). Sur iPad avec souris ou pavé tactile, le survol décale aussi la carte et montre la corbeille (événements pointer de type souris, classe « souris », fin de 8-ui2.js).
- Liseré en haut de l'écran (ordinateur, iPad) : le sous-menu vertical de /Buvette et /Dojo (#subnav > .seg) avait le cadre d'une boîte (trait en haut, à gauche, en bas, ombre) ; il ne garde que son trait à droite (fin de club.css et dojo-ui2.css). /Pista n'était pas touché.
- /Dojo : l'entrée « Aujourd'hui » du menu devient « Tableau de bord » (comme /Pista) ; titre « Tableau de bord » sur ses trois intercalaires Aujourd'hui, Statistiques, Tableau (surtitre : la date, Statistiques ou Tableau).
- /Dojo Tableau, suite : description lisible sur les cartes (4 lignes), échéance en date + heure (rose si dépassée, à l'heure près le jour même), étiquettes par tableau (k:'etiq', 8 couleurs prédéfinies ; bouton Étiquettes de la barre, ou « Créer ou gérer » depuis une carte sans perdre la saisie), sport (Padel/Tennis), glisser-déposer maison aux pointeurs : souris dès 6 px, doigt après appui long 300 ms (sinon défilement), emplacement en pointillé, défilement auto près des bords. Testé en simulation tactile, pas sur un vrai iPad.
- Liseré au-dessus du sous-menu vertical (/Buvette, /Dojo, ordinateur et iPad), vraie cause : la bande .phone::before (10 px + zone de sécurité, couleur du fond, z-index 7) passait au-dessus du sous-menu (z-index 6) ; sous-menu remonté en z-index 8 dès 1024 px, menu principal (#phone .tabs) en z-index 9 pour que le sous-menu glisse dessous en arrivant.
- Exceptions à « rien posé sur l'arrière-plan » (empilement.js, cfg.libres = .story, .ajour) : les raccourcis colorés des favoris et le repère « Tu es à jour » du mur restent sans boîte autour.
- En-tête des publications /Buvette (01/12/2026) : nom et étiquettes (rôle, classement) sur le moins de lignes possible. Deux réserves pour le coin du sport s'additionnaient (66 px + 84 px) : retirées, le bouton « … » occupe déjà cette colonne ; seul le coin à deux sports garde 52 px sur la ligne du nom.
- Jouer > Parties (/Buvette) : la liste des parties dirigées et collectifs est dans la même boîte (.bvjouer) que les parties ouvertes, sans marge propre (.feed.bvcoll padding 0) : même largeur que les cartes du dessus.
- Listes de tournois /Buvette (Jouer > Tournois, Club > Tournois, page filtrée) : chaque tournoi dans sa propre boîte (.card.trl, en ligne : la règle des cartes les mettait en colonne), plus de séparateur.
- Tests rendus indépendants de l'heure et du jour : réglages de notifications sans heures calmes (échouait la nuit), courbes /Dojo à horloge fixée au 18 / 28 du mois (échouaient le 1er).
- /Pista : statistiques du tableau de bord avec le pictogramme sur la ligne du titre, sans boîte (comme les tuiles Club de /Buvette) ; survol à la souris des menus (rail, sous-menu, barre du bas) : voile clair 8 %, comme /Buvette et /Dojo.
- Revue design : « Réglages du groupe regroupés » tranché par Baptiste le 30/11 → on garde la fiche groupe validée telle quelle. Revue close.

## Fait le 29/11 (mis en ligne)
- /Buvette Agenda : un collectif n'apparaît plus en double (sa publication + la séance créée par le serveur, cours.nv) ; séance au planning → la séance seule, séance annulée faute de minimum → la ligne du collectif seule (ui/4-agenda.js).
- Notifications /Dojo et /Pista réglables par appli et par compte (lib/webpush.js CATEGORIES, route /api/ram/push/reglages) : /Dojo 7 catégories (Réglages > Mes notifications), /Pista 3 (Profil > Sur cet appareil). Une catégorie coupée ne sonne plus, la cloche la garde. Les notifications enseignant ne dépendent plus des réglages club de /Buvette (lib/pushnotif.js). Diagnostic : elles partaient déjà vers /Dojo (étiquette coach, Apple les accepte).
- /Dojo : les notifications restent 7 jours, lues ou non (marque « coach » gardée dans l'historique, les 7 derniers jours du serveur relus au lancement).
- /Dojo Planning : boîte Statistiques sous chaque vue (séances, heures, élèves différents, nouveaux, formules, tournois, autres créneaux ; u2PlStats dans coach/8-ui2.js).
- /Buvette : chaque carte dans la grande boîte est une sous-boîte (plus de trait séparateur) ; Agenda : jours avec marges et picto, Événements/Semaine/Jour en barre segmentée, boîte sans contour intérieur (intercalaires comme Jouer) ; page Club : logo entier en sous-en-tête, picto et titre des tuiles dans la même boîte.
- Panneaux du bas au téléphone : toujours 88 % de hauteur (3 applis). /Pista : bouton réduire centré (seule la flèche tourne), « Partir de » en liste déroulante dans Nouveau tournoi, titre de « Équipes du club » à 30 px au téléphone.
- /Pista Google Agenda (Profil > Agenda) : même parcours que /Dojo, bouton « Envoyer en temps réel » qui ouvre un panneau (3 étapes, « Copier cette adresse », ID de l'agenda, Relier ; une fois relié : état et « Retirer ») ; public/js/agenda-pista.js. Au téléphone, les fenêtres /Pista passent au-dessus de la barre du bas et sans décalage du menu latéral.
- /Pista Profil refait sur le modèle des Réglages /Dojo : une colonne, boîte collée aux intercalaires (Profil, Mes modèles, Agenda, Reprises) ; onglet Profil = identité en sous-boîte (photo, nom, étiquettes), 4 tuiles (tournois, ouverts, clôturés, joueurs), puis Mes informations, Mes clubs, Apparence, Sur cet appareil, Mon compte (mot de passe, déconnexion), séparés par un trait (script de fin de profil.html, .ps-pf* dans pista.css).
- /Pista tableau de bord : pictogrammes devant les chiffres du tournoi en cours (paires, matchs, terrains ; .hs-ic).
- /Pista tableau de bord, tournoi en cours : « Ouvrir le tournoi » en grand, « Saisir un score » et « Écran TV » en pictogrammes sur la même ligne (.ps-curact).
- /Pista Administration : les intercalaires restent collés à leur boîte (écart de la colonne .ps-bmain annulé sous la barre).
- Règle commune des intercalaires (club/empilement.js, 3 applis) : une barre de moins de 4 intercalaires passe aussi en compact quand elle déborde de sa largeur (Statistiques /Pista au téléphone) ; pictos « matchs » (balle) et « points » (courbe).
- /Pista au téléphone : toutes les fenêtres (Nouveau tournoi, fiche du compte, fenêtres du tournoi interne, match…) remontent du bas comme /Buvette, 88 % de l'écran au plus (fin de pista.css).
- /Pista, Équipes du club : le texte « Tout ce que vous réglez ici… » sort de l'en-tête et passe juste dessous (.ch-note).
- /Pista, fiche tournoi au téléphone : plus d'intercalaires (Informations, Tarifs…), les parties s'empilent et se replient ; ils restent sur ordinateur et iPad en paysage (pista.css, #tsecTabs).
- /Dojo, Élèves au téléphone : les 5 intercalaires suivent la règle commune (picto seul sur les inactifs, picto + titre + compteur sur l'actif) ; « À encaisser » n'est plus une case vide et garde la même barre ; sa vue est une seule boîte collée aux intercalaires, tuiles et listes en sous-boîtes.
- Échelle d'espacement commune appliquée aux 3 applis (blocs en fin de club.css, dojo.css, pista.css).
- Lot 3 par Codex : états vides, rangées cliquables à pastilles (Groupes /Dojo, Mes tournois et Inscriptions /Pista),
  menus « … » (/Pista), fil d'Ariane cliquable et coches d'étapes (/Pista), étoiles des Messages /Dojo rentrées.
  Retiré car contraire à des écrans validés : réglages déplacés hors de l'identité de la fiche groupe, nouvelle ligne
  d'élève (cassait l'aperçu à droite). « Réglages du groupe regroupés » reste donc à trancher avec Baptiste.
- Plus de glissement depuis un intercalaire (`window.__ramOngletClic`, app/1-affichage.js) ; filtre ouvert gardé dans
  sa boîte (coMergeHd, coach/7-refonte.js).
- /Dojo : créneaux hors cours (`coach/9-creneaux.js`, types et couleurs, chaque semaine, jamais réservables ;
  `REGLES.creneauxDu` ; rangés dans OFFRES via lib/formules.js ; outil `coach_creneaux` du connecteur) ; liste des
  cours annulés (`coach/10-annules.js` : sélection, rétablir, supprimer).
- /Pista : un match posé à la souris dans la programmation part exactement à l'heure posée si terrain et joueurs sont
  libres (engine.js, le repos devient une alerte).
- Tournois et animations /Pista : dans le planning /Dojo (bordeaux, lecture seule), durée réelle dans l'agenda
  /Buvette, et agenda Google à part réglé dans le Profil /Pista (`googleAgenda.pista`, `/api/pista/google-agenda`).
- Vérifié le 29/11 au soir : les 121 tests d'écran et les 418 tests passent sur main. Le test /Pista (12 px, 360 px)
  passe ; le test « Intercalaires collés » a échoué une fois au hasard (« S is not defined », page rechargée en cours
  de route) puis passe : son message d'erreur nomme désormais l'appli, l'onglet et la largeur.

## Prochaines fonctions (ordre choisi le 30/11)
1. Boîte à idées /Buvette — faite le 30/11.
2. Tableau façon Trello /Dojo — fait le 30/11.
3. Rétroplanning /Dojo — fait le 01/12.
4. Reste des idées du 23/11 : périodes de travail administratif au planning /Dojo, éditeur de séance et d'exercice.

## Revue design des 3 applis (close le 30/11)
Revue (page privée) : https://claude.ai/artifact/LsVW48RwUKLzoEbUwsa1bt — règles figées : `docs/regles-design.md`.
- **Lot 1 — fait** (commit b594878) : titre Statistiques (Dojo), « À faire » regroupé, doublon « Lancer le tirage »
  retiré (Pista), état vide standard `.etat-vide` (ds.css) dans Direct et Programmation, teinte du jour en vue Mois
  (Dojo) et calendrier (Pista), bandeaux de notification sous l'en-tête, « Envoyer un contenu » en contour.
- **Lot 2 — en partie fait** (27/11) : bandeau d'en-tête /Pista sur toute la largeur (éditeur de tournoi, « Équipes
  du club » `.page-h`), heures du planning en 13 px, nom non répété dans les fiches élève et groupe (Dojo),
  pictogrammes décoratifs en contour (Dojo `.tile`, Buvette `.bvtile`, Pista `.kpi .ico`), pastilles de niveau
  neutres, bandeau « adhérents » neutre et Agenda moins rose (Buvette).
  Reste (mis de côté par Baptiste le 27/11) : échelle d'espacement commune (4·8·12·16·24·32 ; carte 20 px, 16 au
  téléphone ; 16 entre cartes ; 24 entre sections). Relevé actuel : cartes /Buvette 14 px, /Dojo 10 à 18, /Pista 22 ;
  écarts entre cartes surtout 12. Un essai /Buvette seule a été retiré pour ne pas l'envoyer à moitié.
  Fait le 28/11 : bandeau d'en-tête vérifié sur les 3 applis (même hauteur, même fond, jusqu'au bord ; Programmation
  /Pista passe à deux lignes à 1024 px seulement) ; un seul bouton plein par zone vérifié ; par Codex : nombre
  d'élèves en pastille à 8 px de l'horaire (Groupes /Dojo), prochaine séance en citron et séances faites neutres
  (fiche groupe /Dojo), bandeau « Mode démo » neutre et fin (/Pista), choix d'apparence segmentés neutres (Profil /Pista).
  Nouvelle règle de Baptiste (28/11) : rien posé directement sur l'arrière-plan (voir regles-design.md) — moteur
  commun : `data-niv-socle` (bloc naturel encadré, sinon l'élément seul) ; un seul trait entre boîtes collées
  (`data-niv-colle`) ; ligne choisie d'une liste à plat. Agenda /Buvette : la grande boîte `.bvbox.bvagb` a retrouvé
  son fond (contour en ombre intérieure pour garder les largeurs testées).
  Fait le 27/11 (après-midi) : Bar /Buvette (bureau) — Carte / Gestion en intercalaires collés à une boîte
  `.bar-corps` (`.bar-tabs` ajouté au moteur des intercalaires) ; Groupes /Buvette — le « … » de chaque ligne laisse
  place à l'appui long (ou clic droit) sur la ligne (`data-lp-tout` dans `app/6-gestes.js`), « … » visible seulement
  au survol de la souris. Le serveur local et le service worker gardent l'ancien CSS : relancer et désinscrire.
- **Lot 3 — à faire** : état vide standard partout (Pista Joueurs, Équipes ; Dojo Réglages de groupe) ; listes à deux
  lignes et rangées entièrement cliquables (élèves, inscriptions, tournois, Groupes) ; menus « … » pour les actions
  secondaires (Pista Mes tournois, Inscriptions) ; réglages du groupe regroupés dans leur intercalaire (Dojo) ;
  fil d'Ariane cliquable et coches d'étapes 01→07 (Pista) ; Messages Dojo : étoiles rentrées dans la ligne.
- À la fin : mettre la revue à jour (marquer fait / reste). Générateur : `fabrique.js` dans le dossier temporaire
  de la session précédente — sinon reconstruire la page depuis ce carnet.

## En attente
- **Club de démo pour les testeurs d'Apple** : route `POST /api/admin/club-demo` et script `tools/club-demo.js`
  prêts ; `DEMO_APPLE_PASSWORD` posé sur Render. Reste à lancer le script dans un navigateur connecté en
  administrateur sur https://buvette.riseandmove.fr/demo (Baptiste doit être devant son ordinateur).
- **Appli iOS /Buvette** : coque Capacitor `natif/`, compilation Codemagic (`codemagic.yaml`). Restent côté Baptiste :
  compte Apple Developer, clés APNs et API, compte Codemagic ; mode d'emploi `natif/LISEZMOI.md`.
- **Bascule des noms de domaine** : code prêt ; DNS, Render et `NOMS_OFFICIELS` à faire.

## Fait récemment (repères)
- 18/12 : consolante à 3 paires (TMC, ex. 11 paires) = poule de 3 « Consolante · Poule » à la place du tableau avec exempt
  (`consolante3` : poule par défaut, « tableau » en option dans Formule ; `engine.js` buildAll/pouleStandings). Classement de poule :
  points (victoire 2, défaite 1, WO −2), puis diff. sets, diff. jeux, confrontation directe, tirage au sort. En ligne (a49966c).
  Décision de Baptiste : seulement pour 3 perdants ; à 5 ou 7 (13 ou 15 paires), le tableau avec exempt reste.
- 15/12 : barre de navigation en squircle sur iPad et ordinateur (pilule au téléphone) ; curseur de la barre /Dojo calmé
  (la pastille `#tpill` est gardée quand la barre se redessine) ; menu « Plus » de /Dojo sous la barre, toujours visible.
- 25/11 : section Tournois de /Buvette (`club/app/26-tournois.js`) ; panneau de notifications réparé (notification
  d'une personne absente du club) ; heure de fin des tournois /Pista ; outils `ja_modeles` / `ja_modifier_modele`.
- 25–26/11 : moteur commun `club/empilement.js` (boîtes imbriquées, éléments de données, navigation à plat,
  intercalaires) chargé par les 3 applis.
