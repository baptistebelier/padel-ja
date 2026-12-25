# Carnet de bord — état des chantiers

À lire au début de chaque session (Claude ou Codex), puis à tenir à jour à la fin : ce qui est fait, ce qui reste,
les décisions prises. Court et factuel ; le détail est dans le code et l'historique git.
Dernière mise à jour : 25/12/2026.

## Où on en est (19/12) — à lire en premier

- **La nouvelle /Buvette remplace l’ancienne (accord du 24/12)** : buvette.riseandmove.fr ouvre `club/buvette.html` (`/demo` : club fictif), en local `/club/` et `/club/demo`. Version `2026-12-25-affichages-buvette`.
  Retour : un appareil, buvette.riseandmove.fr/ancienne (24 h) puis /nouvelle ; tout le monde, ANCIENNES_APPLIS=1 (ramène aussi /Dojo et /Pista). L'ancienne est `club/index.html` ;
  ses tests d'écran ouvrent `/club/index.html`. Hors connexion : `sw.js` garde la page neuve dès l'installation. Anciennes notifications (`/index.html#/post/…`) traduites par `BV.lienDe`.
  La présentation publique est neuve (`accueil-buvette.html`, `accueil/accueil.css`, refaite le 25/12) ; `presentation.html` ne sert plus qu’au retour.
  Code neuf dans `club/buvette/` (aucun ancien fichier chargé), mêmes données et mêmes routes que l'ancienne.
  Données : `donnees.js` (`BV.D`) ; calculs : `metier.js` (`BV.M`) ; coque : `coque.js` (écrans `BV.ECRANS`, gestes `BV.A`, formulaires `BV.envoi`) ;
  un fichier par sujet ensuite (fil, publier, agenda, cours, reserver, messages, club, jouer, tournois, bar, vie, adherents, moi, gerer, liens, avis).
  Textes stockés échappés : `BV.net` à la lecture, `BV.sur` à l'écriture. Tests : les contrôles communs de `ecrans/nouvelles.ecran.mjs`,
  plus un parcours à deux comptes. Reste à vérifier : vraies données, vraie notification. Retrait de l'ancienne vers le 08/01/2027, avec son accord.
- **Accent orange de /Buvette (24/12)** : `--c-primary` et `--c-structure-accent` = orange (#ff8c1a, nuit #ff9b33), texte foncé dessus. Le bleu reste l’appli :
  liens et textes de couleur en `--c-info` (l’orange est illisible en texte sur fond clair), logo en `--c-logo`, Kō et motif bleus, grandes dates en blanc.
- **Mur du club, commentaires, discussions, fiche enseignant (25/12) : validés et codés** (Figma page 154:2), A par défaut, B et C par « Affichage ». Version `2026-12-27-mur-discussions`.
  /Buvette : `mur.js` (publications en deux formats), `mots.js` (commentaires), `discussions.js` (listes, conversations, partage d’une publication en carte), `enseignant.js`. /Dojo : `messages.js` + `discussions.css`, `profil.js` + `profil.css`.
  La fiche enseignant est commune (`socle/fiche-prof.js`, donnée `member.pro`) : ce que l’enseignant publie dans /Dojo, Réglages, Profil et fiche, se lit enfin dans /Buvette. Carte à partager : `/js/qr.js`, servi aussi sur les domaines /Dojo et /Buvette.
  Lecture gardée : « résultat de rencontre » = le match d’un joueur ; « score équipes » = la rencontre entre clubs.
- **Programme d’un stage en étapes (25/12)** : version A validée et codée. `club/socle/programme.js` et `.css`, partagés par /Buvette (`publier.js`, `mur.js`, `fiches-mur.js`) et /Dojo (`collectifs.js`). Donnée : `post.prog = { 'AAAA-MM-JJ': [{ h, f, t, x, p }] }`, sans changement de serveur ; un stage /Dojo porte `nv.stage`. Tests : `test/programme.test.js` et deux essais d’écran.
- **Écran de lancement, version A (25/12)** : couleur de l’icône plein cadre, logo, nom ; jour et nuit. Version `2026-12-31-ecran-lancement`. `club/socle/lancement.css` et `.js`, écrit dans les trois pages AVANT les scripts
  (les scripts du socle sont passés du `<head>` à la fin du `<body>` : seul `lancement.js` reste en haut, ne rien y remettre). Retiré par `Lancement.fini()` dès que l’appli est prête, 1 s au plus après son démarrage. L’image d’iOS est dessinée sur l’appareil
  (`imagesIos`), à la taille de son écran, dans Safari seulement ; Android utilise le manifeste. TV : `#waiting` de `public/tv.html`. Reste à vérifier sur un vrai iPhone. Figma 179:2.
- **Discussions, agenda, mur de /Buvette (25/12)**, version `2027-01-02-autocollants`. Gestes d’un message dans `buvette/gestes-msg.js` : glisser à droite répond, glisser le sien à gauche montre qui l’a reçu et lu, appui long = réactions et options (à la souris : un clic).
  Une coche = envoyé, deux = reçu par tous, deux en couleur = lu par tous. L’appli note `prefs.dl` et `prefs.rdl` (30 repères par discussion) ; le serveur renvoie `reads` et `recv` (`readsOf`, `lib/ramclub.js`). 50 autocollants Kō fournis par Baptiste (« Kō V2 », `buvette/ko/*.webp`, liste dans `autocollants.js`) ; un message en porte le nom dans `ko`.
  Agenda : « Pour moi / Le club / Tout » au-dessus du calendrier. Mur : une publication partagée porte `murAt`, qui la date et la range (création inchangée dans `at`) ; celles partagées avant le 25/12 gardent leur ancienne date.
- **Récompenses animées (/Buvette, 25/12) : codé.** Douze scènes plein écran (`club/buvette/fetes.js`, `fetes.css`), déclenchées par `fetes-moments.js` : sur l’accueil, une à la fois, jamais deux fois la même (`prefs.fetes`), rien à la première ouverture. Série du club comptée à la semaine, une semaine sans venir pardonnée. Réglage et relecture dans Moi, Trophées. Stickers Kō : 90 (50 « V2 » et 40 « Plus »).
- **Notification d’après partie (/Buvette, 26/12)**, version `2027-01-07-apres-partie`. Dès qu’un joueur rejoint une partie, `lib/pushnotif.js` range une tâche `apres-partie` dans la file (une par partie et par horaire), pour 15 minutes après la fin prévue. `apresPartie` relit tout à ce moment-là : rien ne part si la partie est supprimée, déplacée, déjà notée ou écartée. Le lien `#/noter/<partie>` ouvre les questions, ou la note si elle existe. Réglage à part : « Carnet de parties » (`nset.carnet`).
- **Carnet, stickers, « Est-ce toi ? » (25/12)**, version `2027-01-06-carnet-questions`. Après une partie, le carnet demande le ressenti (`re`), la difficulté (`dif`) et l’intensité (`int`) de 0 à 4, si on a bien joué (`jeu` 0 à 2) et, si on a compté, les sets avec le partenaire de chacun (`sa`, une clé par set) ; les duos se comptent alors set par set. Les stickers sont rangés en 13 catégories, avec recherche et catégories à soi (`prefs.koCats`). « Est-ce toi ? » montre le téléphone et l’e-mail **masqués** (`lib/coordonnees.js`) : la fiche peut être celle d’un homonyme. Répondre « oui » réunit l’ancienne fiche du compte à la nouvelle (`reunir`, `lib/reconciliation.js`) ; la laisser sans compte la faisait proposer à nouveau, sans fin.
- **Carnet de parties (/Buvette, 25/12) : codé, version A** (Figma 193:394). `carnet.js` (carte d’accueil après une partie, saisie), `carnet-stats.js` (statistiques), collection `carnet` : lue et écrite par son auteur seul (`lib/ramclub.js`, `test/carnet.test.js`), effacée quand l’adhérent quitte le club. Aucune table à créer.
- **Réservation d’un cours (25/12) : codée, version A**, version `2027-01-05-reservation` (Figma 188:2). Brique commune `club/socle/cours.js` et `cours.css` (terrain, familles et variantes, packs à poinçonner, mois type), lue par la page publique (`club/reserver/`) et par /Buvette (`buvette/reserver.js`, `vues-cours.js`).
  Lien : la page publique envoie vers `/Buvette#/reserver/<enseignant>~<f|p|a>:<offre>~<jour>@<minute>…?club=…` ; un membre reconnu (`membre` dans `/api/public/resa/moi`) n’a pas de formulaire. Serveur : `reserverPlusieurs` (`/api/reservation/reserver-plusieurs`) partage `poserSeances` avec la page publique ; `offres.membres` cache séances, packs ou abonnements aux membres (réglage « Où l’on réserve » de /Dojo). L’enseignant reçoit une notification quand un membre réserve.
- **« Est-ce toi ? » (/Buvette, 25/12)** : la carte montre la fiche /Pista proposée (nom, club, fin de licence, classements, date, 3 derniers tournois). Le serveur masque la licence et tait l’année de naissance des fiches proposées : ce peut être un homonyme. Version `2027-01-02-est-ce-toi`.
- **Barre du bas de /Buvette (25/12)** : pictos seuls, même actif, cases égales (`.barre-bas--pictos`) ; le curseur se glisse au doigt, l’écran s’ouvre quand on lâche (`socle/barre-glissee.js`). Version `2027-01-01-barre-pictos`. /Dojo et /Pista gardent le nom sur l’onglet ouvert.
- **Voile de la barre du bas (téléphone, 25/12)** : z-index 29 ; tout bouton fixe ou collant au-dessus de la barre passe à 30 (liste dans `composants.css`), et chaque page finit plus haut que le voile (4rem). Essai d’écran dans les trois applis.
- **Trophées et cadres de photo (25/12)** : trophées en autocollants (version C ; `buvette/trophees.js`), album par famille, page d’un trophée (`#/trophee/…`), trois autocollants sur la fiche (`member.vitrine`) ; cadres simplifiés (`buvette/cadres.js`). Figma 171:1091 et 171:2394. Cadres : anneau nu, couleur et épaisseur par rang, couronne pour Légende seule. En ligne le 25/12 (version 2026-12-29-ecussons-cadres).
- **Éditeur de couleurs, commun aux trois applis (24/12)** : Réglages, Apparence. Sept harmonies ou trois couleurs à soi (boutons, menu, fonds), jour et nuit ; « D’origine » remet tout. Choix gardé sur l’appareil (`<appli>-couleurs`).
  `socle/teintes.js` = calcul pur (texte à 4,5 de contraste au moins, vérifié par `test/couleurs.test.js`) ; `socle/couleurs.js` = l’écran. Sans choix, rien n’est ajouté : `jetons.css` reste seul maître. Version `2026-12-26-couleurs-etiquettes`.
- **Étiquettes des adhérents, /Buvette (24/12)** : Gérer le club, Étiquettes (nom, huit couleurs, dix pictos). Liste dans `conf.main.tags`, attribution dans `member.tags` ; le serveur ne l’accepte que du bureau (`lib/ramclub.js`, `test/etiquettes.test.js`), huit par adhérent. Visibles de tout le club : répertoire, profil, filtre, recherche, export.
- **Cadres de photo, /Buvette (24/12)** : six cadres dessinés (`buvette/cadres.js`), autour du visage partout sauf dans les petites piles. Galerie dans Moi, Trophées ; `member.cadre` = cadre choisi parmi les gagnés, sinon le plus haut. Un cadre pas gagné ne s’affiche jamais.
- **Dix fiches de détail /Buvette, en ligne (24/12)** : Figma 144:2, A par défaut, B et C par « Affichage ». `buvette/fiches*.js`, `fiches.css`.
- **Quatorze pages /Buvette, trois affichages chacune (24/12)**, Figma 133:2 : A par défaut, B et C par le bouton « Affichage » de l’en-tête, retenu page par page
  sur l’appareil (`buvette-affichages`). `affichages.js` : choix, volet, filtres de la page (`BV.affichagePlus`), briques communes (`BV.B`) et `M.attentes()` (ce qui
  attend ma réponse). `vues-jour.js` (Accueil, Agenda, Messages), `vues-cours.js`, `vues-club.js` (Club, Bar, Vie), `vues-jouer.js`, `vues-equipes.js`, `vues-gens.js`
  (Adhérents, Moi, Gérer). Les écrans gardent données et gestes, et n’affichent plus que `BV.vue(page, …)`. Un cours chaque semaine : seule la prochaine séance demande une réponse.
- **Finition de /Dojo et /Pista avant /Buvette (23/12)** (« Avant /Buvette on peaufine les deux autres »). Codé : statistiques sans
  débordement (`rangee-chiffres`, `nbCourt`), noms coupés, pointage, calendrier, barre du bas, états « introuvable » ; réservation :
  adresse personnalisée et choix du club (le serveur ne garde qu'UN club ouvert, `offres.page`).
- **En-tête, colonnes, discussions (23/12)**, dans /Dojo et /Pista. En-tête fixe en haut, voile seulement quand du contenu passe dessous
  (`data-defile`), avec la photo et le nom du compte connecté côte à côte (`Reglages.quiEstLa`, ouvre la page Compte ; prénom seul sous
  1100 px, absent des fiches au téléphone). Dès 1100 px, chaque colonne de `.colonnes` défile seule. Discussions (`.discussion`) :
  ouvertes sur les derniers messages lus, saisie toujours en bas, brouillon gardé. Tout est dans `club/socle/colonnes.js`, à reprendre
  pour /Buvette. Interrupteurs, filtres, étiquettes et jauges : bouts en demi-cercle, jamais en squircle (`base.css`).
- **En-tête sans fond (23/12)** : le contenu qui passe dessous devient invisible, jamais recouvert d'un aplat. `.effaceur` (posé par `ambiance.js`)
  redessine le motif et les effets exactement au même endroit que le fond de la page, avec un bord bas fondu. À garder dans /Buvette.
- **Téléphone (23/12)** : l'en-tête disparaissait sur l'accueil, car le graphique en barres et la mise en page à deux colonnes portaient la même
  classe `.colonnes` ; le graphique s'appelle maintenant `.histo`. Une étiquette trop longue passe à la ligne dans sa carte. Voile léger derrière
  la barre du bas (`composants.css`), à reprendre dans /Buvette. En-tête : la photo de profil seule, à la taille de la cloche.
- **Menu « Plus » du téléphone (23/12), version C choisie par Baptiste** (Figma 103:2). Brique commune `Socle.menuTel` + `Reglages.compteMenu` :
  compte en haut, rubriques en blocs, écran ouvert plein, Jour/Nuit en bas, sans défiler dès 375 × 667. Chaque écran donne son chiffre
  par `info()` (vide s'il n'est pas connu). À reprendre dans /Buvette. Un panneau s'ouvre sur son titre : plus de contour autour de la croix.
- **Longues listes en répertoire (24/12), version A choisie par Baptiste** (Figma 107:2). Brique commune `socle/repertoire.js`
  (`Repertoire.html`) : un bloc par lettre, lignes de 52 px, alphabet à droite (toucher, glisser, flèches du clavier). Sous 12
  personnes, ou triée par autre chose que le nom : un seul bloc sans lettres. Élèves (/Dojo) et Joueurs (/Pista, tri par nom
  d'office). La ligne ne dit que ce qui est à faire (« 60 € à encaisser », classement périmé d'un inscrit). À reprendre dans /Buvette.
  L'alphabet est fixe : il ne bouge ni au défilement ni au lâcher, et prend le toucher dès `touchstart` (sinon l'iPhone fait défiler la page).
- **Six pages /Dojo (24/12)** : trois versions A, B, C dans Figma (page 124:2), en attente du choix de Baptiste ; rien n’est codé.
- **Formule d’un groupe, /Dojo (24/12)** : la carte de la fiche groupe permet de poser les séances sans date (écran `poserGroupe`, le même que pour un élève)
  et de changer le nom ou le nombre de séances (le pack lié de chaque élève suit, pas son prix). Une date posée entre dans `g.cycles[].dates` et dans
  `g.extra` ; la période du groupe ne bouge pas. Un groupe dont la période est finie reste « en cours » tant qu’il a une date posée à venir.
- **Six pages /Dojo (24/12) : trois affichages par page, codés** (Figma page 124:2). Version `2026-12-24-affichages-dojo`. Même règle que
  /Pista : la A par défaut, B et C par le bouton « Affichage », choix retenu page par page sur l'appareil (`dojo-affichages`).
  Aujourd'hui, Planning, Messages, fiche élève, fiche groupe, Statistiques. Liste, bouton et briques (`DJ.B`) : `dojo/affichages.js` et
  `.css` ; les deux fiches : `dojo/fiches.js`.
  Ce qui change aussi : les onglets d'une fiche sont maintenant le « dossier », ouvert depuis le bas de la fiche
  (`#/dossier/<élève>/<section>`, `#/dossiergroupe/<groupe>/<section>`) ; « Mon tableau » est un écran à part (`#/tableau`) ; le
  planning s'ouvre sur la semaine, aussi au téléphone ; les statistiques comparent deux périodes arrêtées à la même date.
  Tablette debout : les outils de l'en-tête deviennent des pictos.
- **Cinq pages /Pista (24/12) : trois affichages par page, codés** (Figma page 117:2). Version `2026-12-24-affichages`. Choix de Baptiste : la A
  par défaut, la B et la C en option par le bouton « Affichage » de l'en-tête, choix retenu page par page sur l'appareil (`pista-affichages`).
  Accueil, Tournois, Calendrier, Statistiques, Administration. Liste des affichages, bouton et briques communes (`PI.B`) dans
  `pista/affichages.js` et `.css` ; Accueil et Tournois dans `pista/accueil.js`. Un tournoi en cours reste toujours en tête de l'accueil.
  « À remplir » = moins d'un tiers des places, dans les 30 jours. Un nouvel affichage s'ajoute dans `PAGES`.
- **Défauts vus sur ses captures (24/12)**, version `2026-12-24-volets-2` : le titre descend un peu plus bas sur iPhone (iOS estompe sous la
  barre d'état), un e-mail long se coupe avant son étiquette, écart sous les flèches de saison, pastille du tri accrochée à son bouton.
- **Volets et tris (24/12) : validés et codés dans /Dojo et /Pista** (Figma page 111:2). Version `2026-12-24-volets`.
  Modèle commun des volets dans `socle/composants.css` et `Socle.volet()` (`socle/socle.js`) : fond de l'appli, blocs blancs, champs qui se
  suivent réunis dans `.champs`, bouton d'enregistrement déplacé dans `.panneau__pied` (toujours visible), un seul style « choisi »
  (`aria-pressed`, `aria-selected` ou `aria-checked`), action risquée en `.action-panneau--danger`. Un volet neuf en profite sans rien faire ;
  pour trouver le bouton d'un formulaire de volet : `Socle.envoi(form)`, pas `form.querySelector`.
  Tris : briques dans `socle/tris.js` (`Tris` : bouton, choix, bloc, resume, barre, echelle, colonnes, podium, ilYA), présentations dans
  `dojo/tri.js` (`DJ.presenter`) et `pista/joueurs.js` (`presenter`). Toucher le tri actif inverse l'ordre. À reprendre dans /Buvette.
  Écart avec la maquette : « Contacter » vide n'a pas de bouton « Compléter sa fiche », car la fiche n'a ni téléphone ni e-mail (ils se
  notent dans un tournoi) ; le volet l'explique.
- **Notifications jour par jour (24/12), version A choisie par Baptiste** (Figma 106:2). Brique commune `socle/avis.js` (`Avis.creer`) :
  blocs par jour, picto du sujet, point des nouvelles, « Tout lu » ; toucher une ligne la marque lue. Les phrases du serveur deviennent
  titre + détail par `DJ.sujetAvis` (`dojo/recherche.js`) et `PI.sujetAvis` (`pista/avis.js`) : nouvelle phrase = l'y ajouter.
  /Pista a maintenant la cloche sur tous ses écrans principaux, et lit ses notifications du serveur. À reprendre dans /Buvette.
- **Panneau ouvert = appli figée (24/12)**, `figer` dans `socle.js` : la page derrière ne défile plus, le doigt ne déborde plus, et le
  geste « retour » ferme le panneau. Vaut pour tous les panneaux et fenêtres ouverts par `Socle.ouvrir`.
- **Attentes (23/12)**, règle donnée par Baptiste, dans /Dojo et /Pista : rien sous 1 s ; ensuite un squelette de la taille des vraies cartes
  (`Socle.squelette(forme)`), une roue quand une seule carte attend (`Socle.roue`) ou sur le bouton (`Socle.occupe`) ; au-delà de 10 s, une barre et
  son pourcentage si le travail sait le dire (`travail(avance)`, branché sur « Synchroniser l’historique »), sinon une phrase. À reprendre dans /Buvette.
- **Coins imbriqués (23/12)** : rayon de dedans = dehors − bordure − marge, jamais moins de la moitié du rayon de dehors ; loin du bord, la pièce
  reprend son rayon (`--r-dedans`). Deux tests d’écran contrôlent les attentes et les coins.
- **Logo en haut du menu (23/12), codé dans /Dojo et /Pista**. Dès 768 px, le logo réduit est en haut de la barre ; le bouton réduire ou agrandir
  est dans l'en-tête, avec une flèche dans le sens du mouvement de la barre, qui se retourne (`coque.js`, `composants.css`). À reprendre dans /Buvette.
- **Packs et séances payées (23/12), codé dans /Dojo** (`club/dojo/reglements.js`, maquettes Figma page 85:2). Carte de l'achat case par case,
  terminer et rouvrir, rattacher, poser les prochaines séances (écran `poser`), règlement de chaque élève sur chaque séance.
  Calcul dans `club/regles.js`, partagé avec le serveur : `clos` (date de fin à la main), `ses` (achat d'une seule séance), `seance.ac[élève]`
  (`'-'` = aucun achat : offerte ou à l'unité). Aucune table ni colonne ajoutée.
- **Paiements de /Dojo (23/12)** : élèves d'un pack duo, trio ou quatuor visibles et modifiables ; éditeur de paiement (une ou plusieurs fois,
  montants libres ou par séances, chaque paiement prévu se valide).
- **Section Joueurs de /Pista (23/12), codée d'après Figma 86:6000**. Calcul partagé serveur et navigateur : `club/pista/palmares.js` ; écrans
  `joueurs.js` et `classements.js` ; serveur `lib/joueurs.js` et route `/api/joueurs` (réservée à ses propres tournois). Une personne = une licence,
  sinon un nom ; deux fiches se réunissent à la main. Perf = la paire bat une paire mieux classée ce jour-là (classements additionnés ; rien si un
  classement manque). Historique mensuel, notes et fiches réunies : réglage `joueurs` du compte, donc aucune table ajoutée. Enregistrer les
  classements met à jour la fiche et les tournois à venir ni tirés ni convoqués, jamais les tournois joués. Rappel le 1er du mois à 9 h, réglable.
- **/Dojo : séances de plus de 90 jours (23/12)**. Le serveur n'envoie à l'ouverture que 90 jours (`HISTO_DAYS`) ; la nouvelle /Dojo ne
  demandait jamais le reste (`/histo`). Corrigé dans `club/dojo/donnees.js` (`completer`, `D.histo`, aussi pour les autres clubs et les
  appareils déjà ouverts) ; bouton « Synchroniser l'historique » dans Réglages, Compte (`D.relire`). Gardé dans la refonte des réglages.
- **Réglages refaits dans /Dojo et /Pista (23/12)**, maquettes validées par Baptiste (Figma AhFugFLRkHHh4KjuEyNTs2, page 71:2255). Même
  structure : identité, Moi, Mes cours ou Mes tournois, Cette appli ; une page par réglage, à côté de la liste dès 1100 px. Le commun est
  dans `club/socle/reglages.js` (index, lignes, thème, compte, barre « n changements, Annuler, Enregistrer » avec saisie gardée :
  `data-garde`, `Reglages.valeurs`, `Reglages.garder`), à reprendre pour /Buvette. /Dojo : `reglages.js`, `profil.js`, `agendas.js`
  et `horaires.js` (semaine en barres, un jour se copie sur d'autres). /Pista : `reglages.js` (page) et `habillage.js` (logos et écran TV
  du tournoi ouvert, modèles).
- **Pages publiques réécrites (23/12)** : présentations (`club/accueil-dojo.html`, `club/accueil-pista.html`, `club/accueil/` : DA du site
  et de la boutique, plus street), connexion (`club/acces.html`) et réservation (`club/reserver.html`), aux adresses habituelles
  (/, /presentation, /connexion, /inscription, /mot-de-passe-oublie, /reinitialiser, /r/…, /reservation/…). Serveur : `sendPublique`
  dans server.js ; mêmes retours que la bascule (ANCIENNES_APPLIS=1, /ancienne). Dans ces pages, écrire les anciens noms de domaine
  (coach., ja.) : le serveur les traduit. **Encore anciennes** : /i/… (inscription à un collectif, montre les inscrits), /club, tournoi
  public /t/…. Tests : test/pages-publiques.test.js et ecrans/nouvelles.ecran.mjs. Réservation : quatre semaines de plus à la fois.
- **/Pista : télécommande TV complète (23/12)** : dix vues, défilement, stream.
- **Animations codées dans /Dojo et /Pista (23/12)** : les dix de l'audit (`docs/refonte/animations.html`), acceptées par Baptiste.
  Tout est dans `club/socle/mouvement.js`, qui compare l'écran avant et après chaque dessin : les écrans n'ont rien à déclarer (une
  liste `.liste > .ligne` avec `data-id` ou lien suffit). Ouverture instantanée : `rouvrir` (dojo/donnees.js) et `D.demarrer`
  (pista/donnees.js) montrent la mémoire de l'appareil, puis le serveur confirme le compte et n'envoie que les changements ; autre
  compte ou déconnexion : tout est effacé. À reprendre dans la nouvelle /Buvette, prochaine étape.
- **Présentation publique de /Buvette refaite le 25/12/2026** : même direction artistique que /Dojo et /Pista (`accueil/accueil.css` commune, couleurs orange et bleu de `data-app='buvette'`) ; l'ancienne feuille `accueil/buvette.css` est supprimée.
- **Prix de /Pista tranché le 25/12/2026** : 15 €/mois (appli déjà juste ; boutique Shopify encore à 19 € ce jour-là). Annuel et Pass à confirmer. Accord donné pour retirer les anciennes /Dojo et /Pista vers le 05/01/2027, l'ancienne /Buvette vers le 08/01/2027.
- **Bascule du 22/12 : les adresses habituelles ouvrent les nouvelles /Dojo et /Pista** (« Tu bascule tout dès que c'est possible »).
  Serveur : `lib/bascule.js` (/, /demo et /coach/ → dojo.html ; /dashboard, /app, /calendrier, /joueurs, /championnats,
  /statistiques, /profil et /t/<id> → club/pista.html). Écrans TV, pages publiques, connexion, /admin et /Buvette inchangés.
  **Retour en arrière** : tout le monde, variable Render ANCIENNES_APPLIS=1 ; un appareil, /ancienne (24 h) et /nouvelle,
  lien dans Réglages. Mêmes données des deux côtés. Anciennes pages à retirer vers le 05/01/2027.
  Ajouté pour la bascule : `club/socle/appareil.js` (installation, mises à jour, notifications, mémoire hors connexion),
  `club/dojo/profil.js` (photo, fiche d'enseignant), `club/pista/profil.js` (devenu reglages.js et habillage.js ; profil, mot de passe, réglages repris dans
  chaque tournoi, logos et écran TV, modèles). Sans réseau, les deux applis rouvrent les dernières données vues.
  Les anciens tests d'écran tournent avec ANCIENNES_APPLIS=1 ; les nouveaux dans ecrans/nouvelles.ecran.mjs et test/bascule.test.js.
- **Serveur et guide des 50 règles (21/12)** : délais maximaux sur la base (20 s), le stockage, Calendly et les notifications ; /health vérifie la base (Render : healthCheckPath /health) ; HTTPS strict ; erreurs non rattrapées journalisées. Déjà en place : compression, limites 429, webhooks signés, file de tâches, sauvegardes. À trancher par Baptiste : chemin de santé dans le tableau Render, essai de restauration réel, alertes de dépense, service de suivi des erreurs, hébergement (VPS Docker de la règle 49 ou Render).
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
11. **Nouvelle /Dojo : RECONSTRUITE DE ZÉRO (21/12 soir)** — décision de Baptiste : aucun ancien code (ni coach/,
   ui/, app/, ram-sync.js, data.js, ni les anciennes feuilles, ni passerelle pont.css/ancien.css). L’essai « habillage
   de l’ancien moteur » (commits 4070738 en ligne et 7a39587 local) est abandonné ; `club/dojo/` a été vidé puis réécrit.
   `club/dojo.html` charge SEULEMENT : socle/ (jetons, base, composants, pictos, logos, socle.js), `regles.js`
   (calculs partagés avec le serveur, gardé à la demande de Baptiste) et les fichiers neufs de `club/dojo/` :
   `outils.js` (texte, dates, noms ; espace window.DJ), `demo.js` (club de démonstration, dates relatives),
   `donnees.js` (DJ.D : GET /api/ram/clubs, /api/ram/c/:club/sync?since=, POST /ops put/patch/del, relecture
   toutes les 6 s ; sans compte connecté = démonstration), `metier.js` (DJ.M : groupes, séances, appel P/A écrit
   dans seance.pres ET group.att comme le lit /Buvette), `coque.js` (adresse #/écran/id, barre latérale, barre du
   bas, en-tête, panneau, fenêtre de confirmation), `aujourdhui.js`, `planning.js` (Jour / Semaine en grille,
   « Tout le club »), `seance.js` (appel, thème, bilan, panneau Reporter/Déplacer/Remplaçant/Annuler),
   `demarrage.js`, `dojo.css`. Faits et vérifiés (ordi 1440, téléphone 375) : Aujourd’hui, Planning, Séance, Élèves + fiche (`eleves.js` : Séances, Paiements via REGLES.resumeAchats, Échanges, Fiche),
   annuler/rétablir une séance. 21/12 nuit : TOUS LES AUTRES ÉCRANS FAITS (non poussés) — `formulaires.js` (champs, listes, interrupteurs, DJ.lire), `feuilles.js` (Reporter de 1 à 3 semaines, Déplacer = sous-page jours + créneaux, Remplaçant = seance.coach, Noter un paiement), `messages.js` (liste + conversation côte à côte à 1100 px, élève = suivi, groupe = msg c:chan), `groupes.js` (liste, page avec cycle, onglets Séances/Élèves/Discussion, Nouveau groupe + sa discussion, Modifier, Terminer en maintenant), `argent.js` (REGLES.chiffre, À encaisser/À vérifier/Encaissé/Formules, Réglé + Annuler, export CSV), `statistiques.js` (Mois/Saison/Année, 5 chiffres, barres par mois, par format, export CSV), `tableau.js` (Ma journée / Mon tableau, collection tache, Club/Perso), `reglages.js` (profil, clubs, adresse de réservation, apparence jour/nuit/auto, déconnexion), `recherche.js` (Recherche, Notifications, Nouveau : séance ponctuelle, groupe, achat, message). Vérifiés au navigateur 1440 et 375, sans erreur ni débordement ; npm test 492/492. Pas de reçu par e-mail ni de suppression de compte (aucun circuit serveur). Chaque envoi : changer VERSION de sw.js.
12. **Nouvelle /Pista : ÉCRITE DE ZÉRO (21/12, en ligne)** — même règle que /Dojo : aucun
   ancien fichier (ni public/*.html, editor.js, client.js, tv.js, anciennes feuilles). `club/pista.html` (adresse
   `/club/pista.html`, à côté de l’ancienne appli qui reste en place) charge SEULEMENT le socle, le moteur de tournoi
   `/js/engine.js` (celui que server.js charge lui-même : mêmes calculs que le serveur) et `club/pista/` :
   `outils.js` (window.PI), `donnees.js` (GET /api/tournaments ; direct par /api/t/:id/events?diff=1 ; action jouée
   tout de suite par Engine.reduce puis POST /action ; Annuler = POST /undo ; file hors ligne en localStorage ;
   401 = démonstration), `demo.js` (tournoi fabriqué par le moteur, 12 paires, 4 terrains, commencé 2 h plus tôt),
   `metier.js` (noms, « Vainqueur M12 », terrains en direct, programme rang par rang, repos par Engine.pairsStatus,
   pointage par convocState, étape du tournoi), `coque.js` (barre latérale ordi/iPad ; barre du bas du jour J au
   téléphone : Terrains, Programme, Pointage, TV, Plus), `terrains.js` (cartes de terrain + saisie du score : En direct,
   Par sets, Par point, Abandon/Forfait), `programme.js` (par heure / par terrain au téléphone ; grille à glisser sur
   ordi : schedule/move et schedule/swap ; avancer, reculer, changer de terrain, échanger), `pointage.js` (pointage par
   joueur + télécommande TV : vue, défilement, message), `bureau.js` (Accueil, Tournois, Nouveau tournoi, tournoi en
   5 étapes Préparer / Convocations / Jour J (pilotage) / Tableaux / Diffusion, Joueurs, Statistiques, Réglages,
   Recherche, Alertes), `pista.css`. Vérifiée au navigateur 1440 et 375 (sans erreur ni débordement, aucun ancien
   global). Reste pour plus tard : Championnats, Calendrier, Admin, Documents/PDF, édition complète de Préparer
   (catégorie, formule, import des inscrits), tirage pas à pas, animations (americano), poules détaillées.
   Correctif du 21/12 au soir : avec un vrai compte, la page restait figée sur « 0 tournoi », car le démarrage
   attendait l’ouverture en direct du tournoi du jour. Désormais, la liste s’affiche tout de suite et le direct s’ouvre
   à côté (8 s au plus). Une erreur dans le direct ou dans un écran affiche un message au lieu de figer la page.
13. **Pages publiques : ÉCRITES DE ZÉRO (21/12)** — socle + fichiers neufs seulement, ancien code non repris :
   - `club/acces.html` (+ `acces/`) : connexion, création de compte en 2 étapes (compte, puis club par code ou
     annuaire), mot de passe oublié, lien envoyé, nouveau mot de passe (`?t=`). `?app=dojo|pista|buvette` donne les
     couleurs et la destination ; `?retour=` n’accepte qu’un chemin local.
     Serveur : l’inscription envoie `appli`, et seul « pista » ouvre l’essai /Pista.
   - `club/suivre.html` (+ `suivre/`) : le tournoi en public, `?t=&k=` (démonstration sans paramètre), avec trois vues :
     Terrains, Tableau (et poules), Programme. On y trouve aussi la fiche d’une paire et « Suivre cette paire »
     (gardé sur l’appareil seulement). Sur ordinateur, trois colonnes. Le direct passe par SSE diff.
   - `club/reserver.html` (+ `reserver/`) : réservation sans compte en 3 étapes (formule, date, mes infos), puis
     confirmation et fichier d’agenda .ics fait sur l’appareil. On y trouve aussi :
     - « J’ai déjà une formule » : un lien par e-mail, puis Mes formules et Poser mes dates (reserver-plusieurs avec droit) ;
     - les liens d’e-mail `?annuler&c&id&t` et `?desinscrire&c&p&k&d&t` ;
     - le collectif `?c&p&t` (date, fourchette, liste d’attente) ;
     - les adresses `?c&k` ou `?n=<nom>`, et la démonstration sans paramètre.
     Toutes les règles restent au serveur (/api/public/resa/*).
   - À décider par Baptiste :
     - à l’inscription, le choix Joueur ou Parent, le téléphone et la date de naissance de la maquette ne sont pas
       faits (aucun champ serveur, données personnelles) ;
     - les adresses `/connexion`, `/r/…`, `/reservation/…`, `/i/…` et `/t/…` servent encore les anciennes pages
       jusqu’à la bascule ;
     - les e-mails envoyés pointent donc encore vers les anciennes pages.
14. **Vérification complète de /Pista et /Dojo (22/12)** : chaque fonction jouée par de vrais clics, avec un compte local,
   à 1440 et 390 px, sans erreur JavaScript ni débordement.
   - /Pista, ajouté : `preparer.js` (réglages du tournoi, modèles, paires, import par collage, terrains, liste d’attente,
     suivi des convocations, remise à zéro d’un match, annuler convocations ou tirage, rouvrir, adresses publiques et TV).
     Corrigé : un appui sur + en super jeu décisif donnait 10–0 ; filtres ; barre du bas sans tournoi ouvert.
   - /Dojo, ajouté : « Modifier la fiche » d’un élève. Corrigé : opérations hors ligne gardées sur l’appareil et renvoyées
     une seule fois ; refus du serveur définitif avec retour à l’état réel ; mois abrégés (« juin » et « juil. »).
   - Socle : un panneau rouvert pendant sa fermeture reste ouvert. Avant, au téléphone, Reporter et Remplaçant
     disparaissaient aussitôt. Un double appui n’envoie un formulaire qu’une fois.
15. **Fonctions manquantes codées (22/12)**, de zéro, sans l’ancien moteur.
   - /Dojo, EN LIGNE (86d5e92) : `offres.js`, `collectifs.js` (stages et parties), `progression.js`, `saison.js`, créneau
     bloqué, vacances, glisser une séance. Pas essayés à l’écran : création d’un stage et d’une partie, suppression d’un
     cours entier.
   - /Pista, EN LIGNE (2ce7038) : `tirage.js` (convocations, tirage d’un coup ou par carte, format par match, tableau, poules), `envoi.js`
     (messages et contacts), `documents.js` (impression, tableur, images), `organiser.js` (calendrier, Google Agenda,
     adjoints, dupliquer, clôturer, supprimer, refus d’offre expliqué), `animation.js`, `interne.js`, `championnats.js`,
     `admin.js`. Le type du tournoi (`T.kind`) choisit le moteur dans `donnees.js` ; `PI.vueDe(t)` choisit l’écran.
     Clôturer passe par `/api/tournaments/:id/close` : c’est le serveur qui écrit les résultats des joueurs.
   - Serveur : la première visite de `/club/pista.html` ouvre l’offre gratuite (avant : seulement les anciennes pages) ;
     supprimer un tournoi libère sa place tout de suite. Test : `test/offre-gratuite.test.js`.
   - Essayé par clics à 390 px avec un compte local, puis tous les écrans à 360 et 1440 px en démonstration.
     L’administration n’a été essayée qu’avec des réponses simulées (aucun compte administrateur en local).
   - RESTE dans /Pista : réconciliation des fiches (administration) ; envoi réel vers Google Agenda non essayé (pas de clé
     en local).
16. **Deuxième vague de /Pista et /Dojo (22/12)**. Ordre fixé par Baptiste : **/Pista et /Dojo entièrement prêtes AVANT de
    commencer /Buvette**, qui récupère leurs données.
    - Les deux : bouton jour/nuit (soleil et lune toujours visibles, petit interrupteur quand la barre est réduite),
      squelettes, sélection qui glisse, graphiques communs `club/socle/graphes.js`, Kō dans les états vides.
    - /Pista : barre réductible, paires fictives, simulation (`simulation.js` : une copie locale, le vrai tournoi ne bouge
      pas), statistiques du compte (`statistiques.js`) avec la durée réelle des matchs par format et catégorie
      (`dureesReelles` dans `engine.js`, champ `durees` de /api/stats).
    - /Dojo : « Tous les clubs », cartes de tous les cours du jour et des suivants, tournois /Pista publiés dans le club,
      fusion de deux fiches d'un même club (`fusion.js`, `doublons.js`), étiquettes de niveau, tri des élèves et groupes
      (`tri.js`), statistiques des élèves et de la saison, toile d'araignée et pictos des coups dans Progression.
    - Essais : `test/fusion-eleves`, `test/durees-reelles`, `ecrans/nouvelles.ecran.mjs` (tri, toile, simulation).
    - Ouverture sans réseau ou serveur en panne : écran d’erreur avec « Réessayer » (après un second essai), jamais la
      démonstration, réservée aux appareils non connectés.
    - Toucher : l’élément s’active sur place, le navigateur le montre, puis l’appli dessine (`Socle.dessinerApres`) ;
      un écran long à dessiner (> 50 ms) montre un squelette le temps de la glisse. /Dojo ne refait plus deux fois un
      même calcul pendant un dessin (`D.uneFois`).
    - Menu d’ordinateur : survol puis actif, sans pastille qui glisse ; listes : la ligne ouverte a la couleur du menu
      (`--c-structure-raised`), bien distincte du survol, et la pastille y glisse toujours.
    - Clic sous la souris : l’élément garde sa couleur de survol jusqu’à ce que la pastille le recouvre, sans état « cliqué »
      (socle.js, `touche`) ; largeur de page stable d’un onglet à l’autre (`scrollbar-gutter: stable`, base.css).
    - Curseurs (22/12 au soir) : la pastille qui glisse laisse place au vrai fond sans fondu (plus de clignotement) ;
      l'onglet garde ses deux courbes en route, et les coins hauts de la carte suivent (`coinsPoses`, `coinsDuPanneau`).
    - /Dojo, fiche élève : `M.historique` montre toutes les séances passées (avant : 60 jours et ses seuls groupes).
    - /Dojo, Réglages › Calendly : relier par jeton personnel. Le lien lui-même est au serveur (`lib/calendly.js`) et
      n'a jamais été coupé.
    - /Dojo, Réglages › Agendas (`dojo/agendas.js`) : séances vers Google Agenda, agendas iCal qui bloquent les créneaux
      (adresses secrètes, jamais affichées), lien d'abonnement pour Outlook et iCloud.
    - Arrière-plan et effets (/Pista et /Dojo, Réglages › Apparence) : `club/socle/ambiance.js` et `ambiance.css`. Neuf
      motifs ton sur ton et six effets cumulables, chacun avec interrupteur et visibilité de 0 à 100 %. Gardé sur
      l'appareil. Les plafonds (`--plafond`, `--ambiance-doux`) sont vérifiés par un essai d'écran qui mesure le contraste :
      ne pas les monter sans le relancer. /Buvette pourra le reprendre tel quel.
