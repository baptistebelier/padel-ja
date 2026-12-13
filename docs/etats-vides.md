# États vides des trois applis

Inventaire du 13/12/2026 (worktree `da-sport`), établi par recherche dans le code : classes d'état vide (`.empty`, `.etat-vide`, `.r-empty`, `.vide`, `.vide-m`, `.ps-fvide`, `.ch-empty`, `.rtvide`, `.rtfr-vide`), fonctions (`empty()`, `emptyCard()`, `none()`, `psVide()`, `vide()`) et textes typiques (« Aucun », « Pas encore », « Rien », « apparaîtront ici »…). But : illustrer chaque état par une mascotte en situation.

**Chiffres**

| | États vides |
|---|---|
| /Pista | 61 |
| /Dojo | 50 |
| /Buvette | 62 |
| **Total** | **173** |

**Scènes uniques à dessiner : 23** (plus 3 scènes facultatives pour les cas limites, voir plus bas). Soit une scène pour environ 7 états.

Règles de lecture :
- Un « état vide » = une liste, une page, une carte ou un panneau sans contenu, avec un texte à lui. Les phrases d'aide, les toasts, les erreurs et les `<option>Aucun</option>` sont écartés (voir « Limites »).
- /Buvette et /Dojo chargent les mêmes fichiers `club/ui/*.js` et `club/app/*.js` (`coach.html` les charge tous). Les états de ces fichiers sont classés en /Buvette (c'est là qu'ils s'affichent d'abord) ; les états de `club/coach/*.js` sont /Dojo. Le rétroplanning (`club/retro.js`) est partagé : classé /Dojo (l'enseignant le remplit), vu aussi par l'élève dans /Buvette.
- Les numéros de ligne sont ceux du premier affichage ; quand plusieurs endroits disent la même chose, les lignes sont listées dans la colonne fichier.
- Les codes S01 à S23 renvoient à la section « Scènes à dessiner ».
- /Pista : l'overlay (`overlay.html`) et la télécommande (`remote.html`) n'ont aucun état vide. Les écrans TV (`tv.js`) en ont 10 et sont inclus.
- Fichiers non audités : `club/catalogue.js` et `catalogue.html` (catalogue de composants, pas un écran des applis).

---

## /Pista (P01 à P61L)

Fichiers : `public/*.html`, `public/js/*.js`. Les écrans publics `inscrire.html` et `reserver.html` sont des pages /Dojo (classées plus bas).

| n° | Écran › zone | Texte exact | Quand | Bouton | Fichier:ligne | Scène |
|---|---|---|---|---|---|---|
| P01 | Mes tournois › onglet À venir | « Aucun tournoi prévu. » | Aucun tournoi à venir | aucun | public/app.html:86 | S05 : la mascotte polit une étagère à trophées vide, un cadre « à venir » encore blanc |
| P02 | Mes tournois › onglet En cours | « Aucun tournoi en cours. » | Aucun tournoi en cours | aucun | public/app.html:86 | S02 : elle est seule au centre d'un terrain vide, une balle posée au sol |
| P03 | Mes tournois › onglet Clôturés | « Aucun tournoi clôturé. » | Aucun tournoi terminé | aucun | public/app.html:86 | S05 : elle regarde une vitrine sans coupe, un cadenas ouvert sur la porte |
| P04 | Tableau de bord › carte « Tournoi en cours » | Titre « Aucun tournoi ouvert », phrase « Créez votre prochain tournoi en partant d'un modèle. » | Aucun tournoi ouvert | « + Nouveau tournoi » | public/dashboard.html:136-137 | S04 : elle trace à la craie un tableau de tirage vierge, craie tendue vers le visiteur |
| P05 | Tableau de bord › liste des prochains tournois | « Aucun autre tournoi prévu. » | Un seul tournoi ou aucun autre à venir | aucun | public/dashboard.html:146 | S03 : elle feuillette un agenda dont les pages suivantes sont blanches |
| P06 | Tableau de bord › « joueurs les plus fidèles » (visiteur sans compte) | « Vos joueurs les plus fidèles apparaissent ici dès votre premier tournoi clôturé, avec un compte. » | Visiteur sans compte | « Créer mon compte » | public/dashboard.html:169 | S15 : elle tient une étoile vide au-dessus d'un podium sans joueur |
| P07 | Tableau de bord › « joueurs les plus fidèles » (compte, pas de tournoi clos) | « Vos joueurs apparaîtront ici dès votre premier tournoi clôturé. » (ou le message d'erreur du serveur) | Aucun tournoi clôturé | aucun | public/dashboard.html:175 | S15 : même étoile, podium en pointillés |
| P08 | Calendrier › mois | « Aucun tournoi ce mois-ci. » | Mois sans tournoi | aucun | public/calendrier.html:93 | S03 : elle regarde un mois tout blanc, un stylo derrière l'oreille |
| P09 | Éditeur › Inscriptions › tableau des paires | Titre « Aucune paire », phrase « Les paires inscrites apparaîtront ici. » | Aucune paire inscrite | « Ajouter une paire » | public/js/editor.js:723 | S06 : elle attend seule sur un banc de vestiaire, deux sacs de raquettes posés pour les futurs inscrits |
| P10 | Éditeur › Tirage › têtes de série | « Aucune tête de série. » | Aucune paire classée en tête | aucun | public/js/editor.js:1095 | S04 : elle tient un chapeau de tirage vide |
| P11 | Éditeur › Tirage › tableaux | « Les tableaux apparaîtront après le tirage au sort. » (avec un tableau fantôme) | Tirage pas fait | aucun | public/js/editor.js:1202 | S04 : elle contemple un tableau en filigrane et agite le bol du tirage |
| P12 | Éditeur › Convocations | Titre « Pas de convocations à préparer », phrase = la raison (ex. tirage non fait) | Convocations impossibles | « Aller au tirage » ou « Voir les inscriptions » | public/js/editor.js:976 | S14 : elle fixe une imprimante sans papier, un post-it « tirage d'abord » |
| P13 | Éditeur › Programmation | Titre « Rien à programmer pour l'instant », phrase « Les matchs se placent sur les terrains une fois le tirage au sort fait. » | Tirage pas fait | « Aller au tirage » | public/js/editor.js:1635 | S02 : elle range des terrains vides sur un plan, un chronomètre à zéro |
| P14 | Éditeur › En direct › liste des matchs | Titre « Aucun match pour l'instant », phrase « Les matchs en cours et à venir apparaissent ici une fois le tirage fait. » | Tirage pas fait | « Aller au tirage » | public/js/editor.js:1850 | S02 : elle tient un sifflet au bord d'un terrain désert |
| P15 | Éditeur › Stats du tournoi | Titre « Pas encore de statistiques », phrase « Elles se remplissent pendant le tournoi, dès le premier match lancé avec le bouton lecture. » | Tirage pas fait | « Aller au tirage » | public/js/editor.js:1895 | S16 : elle montre du doigt un graphique tout plat avec un gros bouton lecture |
| P16 | Éditeur › En direct › carte d'un terrain | « Aucun match programmé » (étiquette « Libre ») | Terrain sans match | aucun | public/js/editor.js:1860 | S02 : elle fait un dribble solitaire sur un terrain libre |
| P17 | Éditeur › colonne de droite › « Repos » et « Prochains » | « Aucune paire en jeu pour l'instant. » et « Aucun match programmé. » | Aucune paire / aucun match | aucun | public/js/editor.js:250 | S02 : elle regarde un banc de touche sans joueur |
| P18 | Éditeur › colonne de droite › paires au repos | « Aucune paire n'a encore joué. » | Aucun match joué | aucun | public/js/editor.js:261 | S02 : elle s'étire, raquette sous le bras, personne en face |
| P19 | Éditeur › Stats › matchs en cours | « Aucun match en cours. » | Aucun match lancé | aucun | public/js/editor.js:1915 | S20 : elle tient un chrono à l'arrêt |
| P20 | Éditeur › Stats › paires qui attendent | « Aucune paire n'attend son prochain match. » | File d'attente vide | aucun | public/js/editor.js:1921 | S08 : elle fait un pouce levé devant une salle d'attente vide |
| P21 | Éditeur › Historique d'un joueur › tournois | « Aucun tournoi clôturé pour l'instant. » | Joueur sans tournoi clôturé | aucun | public/js/editor.js:696 | S13 : elle ouvre un dossier joueur dont les pages sont vides |
| P22 | Éditeur › Partenaires du tournoi | « Aucun partenaire pour l'instant. » | Aucun partenaire ajouté | aucun | public/js/editor.js:435 | S23 : elle tend la main, personne ne la serre |
| P23 | Éditeur › Réglages | « Aucun réglage mémorisé pour l'instant. » | Aucun réglage enregistré | aucun | public/js/editor.js:454 | S11 : elle tient un carnet vierge et un crayon |
| P24 | Tournoi interne › programmation | « Aucun match programmé. » | Tirage pas fait | aucun | public/interne.html:343 | S02 : terrain désert, la mascotte au filet |
| P25 | Tournoi interne › Tableaux | Titre « Pas encore de tableau », phrase « Les tableaux apparaissent après le tirage. » | Tirage pas fait | « Aller au tirage » | public/interne.html:424 | S04 : tableau vierge à la craie |
| P26 | Animation › carte manche | Titre « Aucune manche » | Aucune manche lancée | aucun | public/animation.html:235 | S20 : elle prépare un chrono, aucun compte à rebours |
| P27 | Championnats › équipes (colonne) | « Aucune équipe. » | Championnat sans équipe | aucun | public/championnats.html:112 | S06 : elle est seule sur un banc d'équipe |
| P28 | Championnats › rencontres (colonne) | « Aucune rencontre programmée. » | Équipe sans rencontre | aucun | public/championnats.html:117, 163 | S03 : elle coche un calendrier de championnat vide |
| P29 | Championnats › liste d'équipes (page entière) | Titre « Aucune équipe », phrase « Créez une équipe pour commencer. » | Aucune équipe créée | « Ajouter une équipe » | public/championnats.html:159, 161 | S06 : elle pose un fanion d'équipe sur un banc vide |
| P30 | Joueurs › fiche joueur (aucun joueur choisi) | « Choisissez un joueur dans la liste pour voir son historique. » | Aucune sélection | aucun | public/joueurs.html:36 | S13 : elle tient un dossier fermé et désigne la liste |
| P31 | Joueurs › liste | « Les joueurs apparaîtront ici dès que vous clôturerez un tournoi (onglet Tournoi, section Gestion). » | Aucun tournoi clôturé | aucun | public/joueurs.html:58 | S13 : elle range un classeur de fiches vierges |
| P32 | Joueurs › historique d'un joueur | « Aucun tournoi clôturé. » | Joueur sans historique | aucun | public/joueurs.html:93 | S13 : même dossier, feuilles blanches |
| P33 | Statistiques › page | « Pas encore de données : elles apparaîtront après vos premiers tournois (tirage fait, matchs joués). » | Aucune donnée | aucun | public/statistiques.html:61 | S16 : graphique plat, loupe à la main |
| P34 | Statistiques › saison | « Aucun tournoi daté cette saison. » | Saison vide | aucun | public/statistiques.html:82 | S16 : barres à zéro |
| P35 | Profil › mes clubs (invité) | « Créez un compte pour rejoindre un club. » | Compte invité | aucun | public/profil.html:169 | S17 : elle montre une porte de club fermée et une clé |
| P36 | Profil › mes clubs | « Aucun club pour l'instant : indiquez le vôtre dans « Mes informations ». » | Aucun club rattaché | aucun | public/profil.html:191 | S17 : elle cherche la porte de son club avec un plan |
| P37 | Profil › préférences | « Aucune préférence enregistrée pour le moment. » | Aucune préférence | aucun | public/profil.html:280, 284 | S11 : carnet vierge |
| P38 | Profil › modèles personnels | « Aucun modèle personnel. Dans un tournoi : « Enregistrer ce format comme modèle ». » | Aucun modèle | aucun | public/profil.html:368 | S11 : elle tient un gabarit en papier calque vide |
| P39 | Création de tournoi › modèles | « Vous n'avez pas encore de modèle : enregistrez un tournoi comme modèle depuis sa fiche (« Enregistrer comme modèle »). » | Aucun modèle | aucun | public/js/creation.js:44 | S11 : même gabarit vide |
| P40 | Adjoints › liste | « Aucun adjoint pour le moment. » | Aucun adjoint invité | aucun (champ d'invitation voisin) | public/js/adjoints.js:17 | S23 : elle attend un coéquipier avec un second sifflet |
| P41 | Relier un écran TV › liste des tournois | « Aucun tournoi ouvert. Créez-en un dans /Pista, puis revenez ici. » | Aucun tournoi ouvert | aucun | public/ecran-lier.html:66 | S19 : elle débranche une prise devant une TV noire |
| P42 | Administration › comptes | « Aucun compte. » | Aucun compte | aucun | public/admin.html:135 | S06 : vestiaire vide |
| P43 | Administration › sauvegardes | « Aucune sauvegarde pour le moment. » | Aucune sauvegarde | aucun | public/admin.html:99 | S09 : elle tient un carton d'archives vide |
| P44 | Administration › fusion de fiches | « Aucune fiche en double à fusionner. » (et « Aucun doublon probable repéré. ») | Aucun doublon | aucun | public/admin.html:78, 201 | S08 : elle lève le pouce, deux fiches identiques absentes |
| P45 | Impression › convocations / pointage | « Pas de convocations : validez d'abord l'effectif dans l'onglet Convocations. » | Effectif non validé | aucun | public/print.html:177, 185 | S14 : imprimante sans papier |
| P46 | Impression › tableau final | « Tirage non effectué. » | Tirage pas fait | aucun | public/print.html:188 | S04 : tableau vierge |
| P47 | Impression › qualifications | « Pas de qualifications. » | Pas de tour de qualification | aucun | public/print.html:197 | S14 : feuille vierge sortie de l'imprimante |
| P48 | Impression › poules | « Pas de poules. » | Pas de poules | aucun | public/print.html:206 | S14 : même feuille |
| P49 | Impression › matchs | « Aucun match » (ligne de tableau) | Aucun match | aucun | public/print.html:213 | S14 : même feuille |
| P50 | Impression › page générale | « Rien à afficher pour l'instant » | Aucun contenu | aucun | public/print.html:313 | S14 : imprimante vide |
| P51 | TV › tableau final | Bandeau « Tableau final », sous-texte « affiché après le tirage au sort » | Tirage pas fait | aucun | public/js/tv.js:162 | S04 : tableau vierge en grand format |
| P52 | TV › tableau de classement | Bandeau « Tableau de classement », « pas de matchs de classement » | Pas de classement | aucun | public/js/tv.js:234 | S04 : tableau de consolante vierge |
| P53 | TV › mois | Bandeau {mois}, « aucun tournoi ce mois-ci » | Mois sans tournoi | aucun | public/js/tv.js:287 | S03 : agenda blanc sur écran |
| P54 | TV › poules | Bandeau « Poules », « pas de poules ni de qualifications » | Pas de poules | aucun | public/js/tv.js:338 | S04 : tableau vierge |
| P55 | TV › programmation | Bandeau « Programmation », « à venir » | Tirage pas fait | aucun | public/js/tv.js:363 | S02 : terrain désert |
| P56 | TV › matchs en cours | Bandeau rose « Aucun match », « en cours pour le moment » | Aucun match en cours | aucun | public/js/tv.js:418 | S02 : terrain désert |
| P57 | TV › classement | Bandeau « Classement », « après le tirage au sort » | Tirage pas fait | aucun | public/js/tv.js:452 | S16 : podium vide |
| P58 | TV › stats du club | Bandeau « Stats du club », « après les premiers tournois » | Aucun joueur | aucun | public/js/tv.js:492 | S16 : graphique plat |
| P59 | TV › colonne de stats | « À venir » | Colonne sans ligne | aucun | public/js/tv.js:495 | S16 : barre vide |
| P60 | TV › tirage au sort | Bandeau rose « Tirage au sort », « à venir · N paires inscrites » | Tirage pas fait | aucun | public/js/tv.js:539 | S04 : bol de tirage fermé |
| P61 | TV › attente de connexion | « En attente du serveur /Pista… » (logo) | Écran pas encore relié | aucun | public/tv.html:31 | S19 : elle tient un câble débranché devant une TV noire |

---

## /Dojo (D01 à D50L)

Fichiers : `club/coach.html`, `club/coach/*.js`, `club/retro.js`, plus les pages publiques `public/reserver.html` et `public/inscrire.html`.

| n° | Écran › zone | Texte exact | Quand | Bouton | Fichier:ligne | Scène |
|---|---|---|---|---|---|---|
| D01 | Accueil › journée | « Pas de cours aujourd'hui » | Aucune séance ce jour | aucun | club/coach/2-ecrans.js:460 | S18 : elle bronze dans un transat sur le court, raquette en éventail |
| D02 | Accueil › 7 prochains jours | « Aucun cours dans les 7 jours » | Aucune séance à 7 jours | aucun | club/coach/8-ui2.js:128 | S03 : elle feuillette un planning de la semaine, cases blanches |
| D03 | Accueil › bilans de cycle | Titre « Rien à faire sur tes cycles », phrase « Objectifs fixés au début, bilan écrit à la fin. » | Aucun cycle à traiter | aucun | club/coach/2-ecrans.js:366 | S08 : elle coche une liste vierge, pouce levé |
| D04 | Bilans › période | Titre « Tous les bilans sont écrits », phrase « Sur la période choisie. » | Aucun bilan à écrire | aucun | club/coach/2-ecrans.js:376 | S08 : elle range un stylo, dossier fermé |
| D05 | Bilans › aucun rappel | « Le bilan d'une séance est facultatif : il s'écrit depuis la séance, quand tu veux. Active les rappels pour retrouver ici les séances sans bilan. » | Rappels désactivés, liste vide | bouton de rappels voisin | club/coach/2-ecrans.js:376 | S11 : elle tient un carnet vierge et une cloche de rappel |
| D06 | Paiements › à régulariser (2 vues) | « Tout est réglé » / « Aucun paiement en attente sur cette période. » ou « Aucun paiement attendu pour le moment. » | Aucun paiement dû | aucun | club/coach/2-ecrans.js:387 ; club/coach/8-ui2.js:258 | S08 : elle tient une tirelire pleine, pouce levé |
| D07 | Paiements › régularisations | Titre « Rien à régulariser », phrase « Les paiements attendus et les séances non réglées apparaissent ici. » | Rien à régler | aucun | club/coach/5-formules.js:570 | S08 : même scène |
| D08 | Élèves › liste | Titre « Aucun élève » (sans phrase) | Aucun élève | aucun | club/coach/2-ecrans.js:863 | S06 : elle est seule sur un court, un panier de balles à ses pieds |
| D09 | Séance › résumé | « Aucun élève » (ligne grise) | Séance sans élève | aucun | club/coach/2-ecrans.js:212 | S06 : même panier de balles |
| D10 | Séance › appel | Titre « Aucun élève » | Séance sans élève | « Tout le monde présent », « Ajouter un participant » (en dessous) | club/coach/2-ecrans.js:811 | S06 : elle tient une feuille d'appel vide |
| D11 | Groupe › élèves | Titre « Aucun élève » | Groupe sans élève | « Ajouter des élèves » | club/coach/2-ecrans.js:1605 ; club/coach/8-ui2.js:1046 | S06 : elle montre un banc vide en tendant le panier |
| D12 | Groupe / journée › élèves | « Aucun élève dans ce groupe. » / « Aucun élève. » | Groupe sans élève | aucun | club/coach/8-ui2.js:105 ; club/coach/7-refonte.js:313 | S06 : même scène |
| D13 | Statistiques › nouveaux élèves | « Aucun élève n'a pris son tout premier cours sur cette période. » | Période sans nouveau | aucun | club/coach/2-ecrans.js:1368 | S16 : graphique plat |
| D14 | Fiche élève › objectifs | « Aucun objectif noté. » / « Aucun objectif pour le moment. » | Aucun objectif | aucun | club/coach/2-ecrans.js:904 ; club/coach/8-ui2.js:1197 | S11 : carnet vierge, cible dessinée au crayon |
| D15 | Fiche élève › note privée | « Aucune note. » (sous le titre « Note privée ») | Aucune note | aucun | club/coach/2-ecrans.js:905 | S11 : carnet vierge, doigt sur la bouche |
| D16 | Fiche élève › achats | « Aucun achat noté. » | Aucun achat | aucun | club/coach/5-formules.js:396 | S21 : elle ouvre une caisse vide |
| D17 | Fiche élève › packs et abonnements | « Aucun pack ni abonnement en cours. » | Aucune formule en cours | aucun | club/coach/5-formules.js:583 | S21 : porte-monnaie vide |
| D18 | Fiche élève › séances | Titre « Aucune séance » | Élève sans séance | aucun | club/coach/2-ecrans.js:926 ; club/coach/8-ui2.js:973 | S20 : chrono et sifflet posés |
| D19 | Fiche élève › séances à venir | Titre « Aucune séance à venir », phrase « Ajoute-le à un groupe ou programme-lui un cours. » | Aucune séance prévue | aucun | club/coach/8-ui2.js:955 | S03 : agenda blanc au nom de l'élève |
| D20 | Groupes › liste | Titre « Aucun groupe », phrase « Un groupe rassemble des élèves qui jouent ensemble chaque semaine. » | Aucun groupe | « Nouveau groupe » (en dessous) | club/coach/8-ui2.js:560 ; club/coach/7-refonte.js:258 ; club/coach/2-ecrans.js:1042 | S06 : elle pose des plots en cercle, personne dedans |
| D21 | Club › mes groupes dans ce club | Titre « Aucun groupe », phrase « Un groupe rassemble des élèves qui jouent ensemble chaque semaine, avec leur discussion dans /Buvette. » | Club sans groupe | aucun | club/coach/2-ecrans.js:1408 | S06 : mêmes plots, bulle de discussion vide |
| D22 | Statistiques › par formule | Titre « Aucune séance » | Période sans séance | aucun | club/coach/2-ecrans.js:1366 | S16 : graphique plat |
| D23 | Statistiques › par groupe | Titre « Aucun groupe » | Période sans groupe | aucun | club/coach/2-ecrans.js:1367 | S16 : graphique plat |
| D24 | Groupe › séances à venir | Titre « Aucune séance à venir », phrase « Programme des séances : un pack, un cycle ou des dates une par une. » | Groupe sans séance prévue | « Programmer » (bouton voisin) | club/coach/2-ecrans.js:1572 ; club/coach/8-ui2.js:1059 | S03 : elle écrit une date au crayon dans un agenda blanc |
| D25 | Groupe › séances faites | Titre « Aucune séance faite », phrase « Après chaque séance : l'appel et le bilan, ici. » | Aucune séance passée | aucun | club/coach/2-ecrans.js:1589 ; club/coach/8-ui2.js:1079 | S20 : elle tient un chrono à zéro |
| D26 | Groupe › historique | Titre « Aucune séance ces 7 derniers jours » (ou « Aucune séance »), phrase « Les séances faites apparaissent ici, de la plus récente à la plus ancienne. » | Aucune séance récente | « Séances plus anciennes » si existantes | club/coach/2-ecrans.js:1483 | S20 : chrono à l'arrêt, journal vide |
| D27 | Accueil › séances récentes | « Aucune séance ces dernières semaines. » | Aucune séance récente | aucun | club/coach/7-refonte.js:231 | S20 : même scène |
| D28 | Groupe › périodes sans cours | Titre « Aucune période sans cours », phrase « Ajoute les vacances ou fermetures pendant lesquelles le groupe ne joue pas. » | Aucune période | « Ajouter une période » | club/coach/6-groupes.js:439 | S18 : transat et parasol, pancarte « fermé » |
| D29 | Vacances › liste | « Aucune période. » | Aucune période | aucun | club/coach/6-groupes.js:498 | S18 : transat vide |
| D30 | Planning de cycle › dates | « Aucune date : ajoute-en une. » | Aucune date saisie | aucun | club/coach/6-groupes.js:1203 | S03 : agenda blanc, punaise à la main |
| D31 | Groupe › cycle | « Pas de cycle en cours » (sous-texte « séances chaque semaine ») | Groupe sans cycle | aucun | club/coach/8-ui2.js:1037 | S18 : la mascotte en pause entre deux cycles, transat |
| D32 | Formule › packs | « Aucun pack pour cette formule : plusieurs séances à un prix d'ensemble, le prix de la séance se calcule tout seul. » | Formule sans pack | aucun | club/coach/5-formules.js:145 | S21 : elle tient un paquet de tickets vide |
| D33 | Formules › liste | Titre « Aucune formule », phrase « Une formule : un nombre de joueurs, une durée, un prix. » | Aucune formule | « Ajouter une formule » (au-dessus) | club/coach/5-formules.js:216 | S21 : étal vide avec ardoise des prix |
| D34 | Formules › abonnements | Titre « Aucun abonnement », phrase « Un prix par mois, par trimestre ou à l'année, avec un engagement si tu veux. » | Aucun abonnement | aucun | club/coach/5-formules.js:218 | S21 : carte d'abonnement vierge |
| D35 | Messages › liste | « Aucune conversation » | Aucune discussion | aucun | club/coach/2-ecrans.js:1023 | S01 : elle est assise sur un banc de padel avec un téléphone silencieux, bulle vide au-dessus |
| D36 | Messages › aperçu d'un élève | « Aucun échange pour le moment » | Aucun message | aucun | club/coach/2-ecrans.js:976 | S01 : même banc, bulle vide |
| D37 | Messages › aperçu d'un groupe | « Aucun message » | Groupe sans message | aucun | club/coach/2-ecrans.js:1036 | S01 : même banc, bulle vide |
| D38 | Cours annulés | Titre « Aucun cours annulé », phrase « Les cours que tu annules depuis une séance apparaissent ici : tu peux les rétablir ou les supprimer ensemble. » | Aucun cours annulé | « Voir le planning » | club/coach/10-annules.js:23 | S09 : elle ferme un carton « annulés » vide, un balai à la main |
| D39 | Rétroplanning › page d'un élève | Titre « Pas encore de rétroplanning », phrase « Pose la saison de {prénom} : mésocycles, objectifs techniques, tactiques et de performance, tournois. Tu le proposes ensuite à l'élève, qui le valide dans /Buvette. » | Élève sans rétroplanning | « Créer le rétroplanning » | club/coach/12-retro.js:23 | S11 : elle dessine une frise sur un tableau blanc |
| D40 | Rétroplanning › frise | « Aucun mésocycle pour l'instant » | Frise vide | aucun | club/retro.js:99 | S11 : frise vide, crayon en main |
| D41 | Rétroplanning › mésocycles | « Aucun mésocycle. » | Liste vide | « Ajouter un mésocycle » | club/retro.js:119 | S11 : même frise |
| D42 | Rétroplanning › objectifs | « Aucun objectif. » | Liste vide | « Ajouter » | club/retro.js:122 | S11 : cible vierge |
| D43 | Rétroplanning › tournois | « Aucun tournoi. » | Liste vide | « Ajouter un tournoi » | club/retro.js:124 | S05 : étagère à trophées vide |
| D44 | Tableau de suivi › colonne | « Aucune carte » | Colonne vide | champ « Ajouter une carte » (à côté) | club/coach/11-tableau.js:109 | S11 : post-it vierge sur un tableau |
| D45 | Tableau de suivi › étiquettes | « Aucune étiquette pour l'instant. » | Aucune étiquette | « Nouvelle étiquette » | club/coach/11-tableau.js:139, 196 | S11 : rouleau d'étiquettes vierge |
| D46 | Créneaux › jour | « Aucun créneau libre indiqué ce jour. » | Jour sans disponibilité | aucun | club/coach/8-ui2.js:1354 | S03 : agenda du jour blanc |
| D47 | Réservation publique › offres | « Aucun cours n'est réservable pour l'instant. » | Aucune offre ouverte | aucun | public/reserver.html:768 | S03 : pancarte « bientôt » devant un court fermé |
| D48 | Réservation publique › calendrier du mois | « Aucun créneau libre ce mois-ci : essaie le mois suivant. » | Mois complet | aucun | public/reserver.html:709 | S03 : calendrier blanc, flèche vers le mois suivant |
| D49 | Réservation publique › jours | « Aucun jour libre ce mois-ci. » | Mois sans jour libre | aucun | public/reserver.html:712 | S03 : même scène |
| D50 | Inscription publique › liste des inscrits | « Aucun inscrit pour l'instant. » | Séance sans inscrit | aucun | public/inscrire.html:195 | S06 : elle attend seule, liste d'appel vierge |

---

## /Buvette (B01 à B62L)

Fichiers : `club/index.html`, `club/ui/*.js`, `club/app/*.js`, `club/trophees.js`. (Les écrans « École », « Mon espace » et « Suivi » sont aussi chargés dans /Dojo.)

| n° | Écran › zone | Texte exact | Quand | Bouton | Fichier:ligne | Scène |
|---|---|---|---|---|---|---|
| B01 | Accueil › mur | Titre « Le mur est vide », phrase « Les annonces et les résultats du club apparaîtront ici. » | Aucune publication | aucun | club/ui/8-ecrans.js:128 | S01 : elle colle une affiche blanche sur un mur de club |
| B02 | Accueil › ma prochaine séance | « Aucune séance prévue dans les deux semaines. » | Pas de séance à 15 jours | aucun | club/ui/8-ecrans.js:53 | S03 : agenda blanc |
| B03 | Accueil › bloc à venir | « Rien de prévu pour le moment. » | Aucun événement | aucun | club/ui/8-ecrans.js:59 | S03 : agenda blanc |
| B04 | Accueil › « pour toi » | « Rien de prévu pour toi ces jours-ci. Propose une partie ou regarde l'agenda du club. » | Rien d'inscrit | aucun | club/app/24-interface.js:305 | S02 : elle lance une balle seule, un panneau « cherche partenaire » |
| B05 | Mur › filtres Annonces, Résultats, Parties | Titre « Rien dans ce fil », phrase « Aucune annonce du club pour l'instant. » / « Aucun résultat publié. » / « Aucune partie proposée. » | Fil filtré vide | aucun | club/app/24-interface.js:333 | S01 : elle tient un porte-voix qui n'émet rien |
| B06 | Actus | Titre « Pas encore d'actu cette saison », phrase « Les actus du club apparaîtront ici. » | Aucune actu | aucun | club/ui/8-ecrans.js:209 | S01 : elle lit un journal blanc |
| B07 | Agenda › Mon agenda | Titre « Rien de prévu », phrase « Inscris-toi à une partie, un cours, un événement ou un tournoi : tout ce où tu te positionnes apparaît ici. » | Aucune inscription | aucun | club/ui/4-agenda.js:405 | S03 : elle remplit un agenda blanc au crayon |
| B08 | Agenda › Club | Titre « Aucun événement à venir », phrase « Les événements, stages, animations, tournois et rencontres du club apparaîtront ici. » | Aucun événement | aucun | club/ui/4-agenda.js:414 | S03 : agenda du club blanc, confettis rangés |
| B09 | Agenda › Mes équipes | « Aucune rencontre programmée. » | Aucune rencontre à venir | aucun | club/ui/4-agenda.js:426 | S03 : calendrier d'équipe blanc |
| B10 | Parties › liste | Titre « Aucune partie ouverte », phrase « Propose la première : les adhérents de ton niveau sont prévenus. » | Aucune partie | « Proposer » (en haut) | club/app/24-interface.js:127, 586 | S02 : elle tient une balle devant un terrain désert, panneau « qui joue ? » |
| B11 | Parties › collectifs à venir | Titre « Aucun collectif à venir », phrase « Les séances collectives et parties dirigées de ton niveau apparaîtront ici. » | Aucun collectif | « Séance collective », « Partie dirigée » (staff) | club/ui/7-ecole.js:208 | S02 : coach-mascotte au sifflet, terrain vide |
| B12 | Messages › liste des discussions | Titre « Aucun groupe ici », phrase « Tes groupes s'ouvrent selon ton entraînement et ton équipe. » | Aucune discussion | aucun | club/ui/8-ecrans.js:146 ; club/app/25-ecole.js:89 | S01 : elle est assise sur un banc de padel, téléphone silencieux, bulle vide |
| B13 | Messages › discussion ouverte | Titre « Aucun message », phrase « Lance la discussion. » | Discussion sans message | champ de saisie | club/ui/8-ecrans.js:161 | S01 : elle écrit une première lettre sur un téléphone, bulle en pointillés |
| B14 | Messages › aperçu | « Aucun message » (sous le nom du groupe) | Groupe sans message | aucun | club/ui/8-ecrans.js:143 | S01 : bulle vide |
| B15 | Publication › commentaires | Titre « Aucun commentaire », phrase « Sois le premier à réagir. » | Aucun commentaire | champ de saisie | club/app/1-affichage.js:389 | S01 : elle tend un micro vers une bulle vide |
| B16 | Notifications | Titre « Aucune notification », phrase « Suis des adhérents pour être prévenu de leurs résultats. » | Aucune notification | aucun | club/app/5-actions.js:154 | S01 : cloche muette dans la main |
| B17 | Profil › abonnés | Titre « Aucun abonné à afficher » | Aucun abonné | aucun | club/app/5-actions.js:746 | S06 : vestiaire vide |
| B18 | Favoris | « Aucun favori. » + « Ajoute une page avec l'étoile en haut de l'écran. » | Aucun favori | aucun | club/app/13-favoris.js:250 | S15 : elle tient une étoile vide |
| B19 | Mon espace › messages de l'enseignant | Titre « Pas encore de message » (ou « Aucun échange »), phrase « Ton enseignant t'écrira ici : messages, bilans de séance, analyses vidéo. » | Aucun message de l'enseignant | aucun | club/ui/13-suivi.js:132 | S01 : banc, téléphone silencieux |
| B20 | Mon espace › accueil | Titre « Ton espace personnel », phrase « Les messages de ton enseignant, tes bilans de séance et les analyses de tes vidéos arriveront ici. » | Aucun enseignant relié | aucun | club/ui/13-suivi.js:182 | S17 : elle ouvre la porte d'une salle personnelle vide |
| B21 | Mon espace › aperçu de l'enseignant | « Aucun message pour le moment » | Aucun message | aucun | club/ui/13-suivi.js:198 ; club/app/25-ecole.js:70 | S01 : bulle vide |
| B22 | Mon espace › achats | « Rien en cours. » | Aucun achat | aucun | club/app/24-achats.js:79 | S21 : porte-monnaie vide |
| B23 | Mon espace › réservation | Titre « Pas encore de réservation », phrase « Cet enseignant n'a pas encore ouvert ses créneaux. » | Enseignant sans créneaux | aucun | club/app/16-suivi.js:164 | S03 : pancarte « bientôt » devant un court fermé |
| B24 | Mon espace › réservation › mois | « Aucun créneau libre ce mois-ci : essaie le mois suivant. » | Mois complet | aucun | club/app/16-suivi.js:223 | S03 : calendrier blanc |
| B25 | École › mes cours | Titre « Aucun cours », phrase « Tu n'es inscrit à aucun groupe d'entraînement. Les formules sont dans Club, Le club. » | Élève sans groupe | aucun | club/ui/7-ecole.js:176 | S06 : elle attend sur un banc de court, panier de balles |
| B26 | École › stages | Titre « Aucun stage prévu » | Aucun stage | aucun | club/ui/7-ecole.js:195 | S22 : elle étale une carte de camp vierge |
| B27 | École › groupes en cours | Titre « Aucun groupe en cours », phrase « Les cours individuels et les cycles terminés sont dans l'historique de /Dojo. » | Aucun groupe actif | aucun | club/ui/7-ecole.js:233 | S06 : plots en cercle, personne dedans |
| B28 | École › enseignants | Titre « Aucun enseignant », phrase « Les enseignants du club apparaîtront ici avec leur fiche. » | Aucun enseignant | aucun | club/ui/13-suivi.js:430 | S23 : elle attend une poignée de main |
| B29 | École › parent › enfants | « Aucun enfant rattaché à ton compte. » | Compte parent sans enfant | aucun | club/app/24-interface.js:780 | S17 : elle tient une clé pour une petite porte |
| B30 | École › élèves du niveau | « Aucun élève pour l'instant : tu pourras les ajouter au planning. » | Aucun élève | aucun | club/app/10-niveaux.js:89 | S06 : banc vide |
| B31 | École › niveaux | « Aucune pour l'instant : règle tes fourchettes ci-dessous, puis enregistre-les pour la prochaine fois. » | Aucune fourchette mémorisée | aucun | club/app/10-niveaux.js:30 | S11 : carnet vierge |
| B32 | Groupe / séance › élèves | « Aucun élève dans ce groupe. » | Groupe sans élève | aucun | club/ui/8-ecrans.js:330 ; club/app/23-refonte.js:348 | S06 : banc vide |
| B33 | Stage / séance › inscrits | « Aucun inscrit pour l'instant. » | Aucun inscrit | aucun | club/app/23-refonte.js:470 | S06 : liste d'appel vierge |
| B34 | Stage › déroulé | « Aucune étape pour l'instant : les adhérents verront le programme de la journée. » | Aucune étape | « Ajouter le déroulé » | club/app/23-refonte.js:825 | S22 : elle dessine un programme de journée sur une affiche vierge |
| B35 | Stage › autres stages | « Aucun autre stage prévu. » | Un seul stage | « Créer un stage » (admin) | club/app/23-refonte.js:833 | S22 : la même affiche, autres stages absents |
| B36 | Profil › cours à venir | « Aucun cours dans les 15 prochains jours. » | Aucun cours | aucun | club/ui/6-profil.js:253 | S03 : agenda blanc |
| B37 | Profil › tournois | Titre « Aucun tournoi de padel cette saison », phrase « Ajoute ton premier résultat avec le bouton +. » | Aucun résultat (soi) | « + » | club/ui/6-profil.js:13 | S05 : étagère vide, bouton + rose |
| B38 | Profil › résultats | Titre « Aucun résultat cette saison », phrase « Ajoute ton premier résultat avec le bouton +. » | Aucun résultat | « + » | club/ui/6-profil.js:34 | S05 : même étagère |
| B39 | Club › saisons archivées | Titre « Aucune saison archivée », phrase « Les saisons clôturées se rangeront ici. » | Aucune archive | aucun | club/ui/5-club.js:31 | S09 : carton d'archives vide |
| B40 | Club › archives › rubrique | Titre « Rien dans cette rubrique », phrase « Pour la saison X. » | Rubrique vide | aucun | club/ui/5-club.js:37 | S09 : carton vide, étiquette de saison |
| B41 | Club › championnats | Titre « Aucun championnat cette saison », phrase (bureau) « Crée les championnats de la nouvelle saison, puis engage les équipes. » ou « Les équipes de la saison ne sont pas encore engagées. » | Aucun championnat | « Créer un championnat » (bureau) | club/ui/5-club.js:98 | S05 : vitrine à trophées vide |
| B42 | Club › rencontres | Titre « Aucune rencontre cette saison », phrase « Le calendrier se remplit depuis la page de chaque équipe. » | Aucune rencontre | aucun | club/ui/5-club.js:131 | S03 : calendrier de saison blanc |
| B43 | Championnat › équipes | Titre « Aucune équipe engagée », phrase « Ajoute la première équipe de ce championnat. » | Aucune équipe | « Ajouter une équipe » (bureau) | club/ui/3-rencontres.js:103 | S06 : fanion sur un banc vide |
| B44 | Équipe › calendrier | Titre « Aucune rencontre programmée », phrase « Ajoute la première ci-dessous. » | Aucune rencontre | aucun | club/ui/3-rencontres.js:158 | S03 : calendrier blanc |
| B45 | Équipe › saison archivée | Titre « Aucune rencontre archivée » | Aucune rencontre | aucun | club/ui/3-rencontres.js:150 | S09 : carton vide |
| B46 | Rencontre › composition | Titre « Compo pas encore publiée », phrase « Le capitaine la publiera avant la rencontre. » | Compo pas publiée | aucun | club/ui/3-rencontres.js:79 | S11 : feuille de compo vierge sur un tableau |
| B47 | Tournois › à venir | Titre « Aucun tournoi à venir », phrase « Les tournois et animations du club créés dans /Pista apparaissent ici. » | Aucun tournoi à venir | « Tous les tournois… » (en dessous) | club/app/26-tournois.js:232 | S05 : étagère vide, panneau « créés dans /Pista » |
| B48 | Tournois › tous | Titre « Aucun tournoi », même phrase | Aucun tournoi | aucun | club/app/26-tournois.js:389 | S05 : même étagère |
| B49 | Tournois › classement de saison | « Pas encore de classement cette saison. » | Aucun classement | aucun | club/app/11-tournois.js:60 | S16 : podium vide |
| B50 | Trophées › demandes en attente | « Aucune demande en attente » | Aucune demande | aucun | club/trophees.js:699 | S08 : pouce levé, bureau rangé |
| B51 | Bureau › demandes d'adhésion | « Aucune demande en attente. » | Aucune demande | aucun | club/ui/8-ecrans.js:388 | S08 : pouce levé |
| B52 | Bureau › membres | « Pas encore d'autre membre. » | Un seul membre | aucun | club/ui/8-ecrans.js:416 | S06 : vestiaire à un seul sac |
| B53 | Bureau › signalements | Titre « Aucun signalement », phrase « Rien à examiner pour le moment. » | Aucun signalement | « Signal-sports » | club/ui/8-ecrans.js:369 | S08 : elle range un sifflet, tout est calme |
| B54 | Bureau › journal du club | « Aucune action enregistrée pour le moment. » | Journal vide | aucun | club/ui/8-ecrans.js:356 | S11 : registre vierge |
| B55 | Partenaires | Titre « Aucun partenaire », phrase « Ajoute le premier partenaire du club. » | Aucun partenaire | aucun | club/ui/8-ecrans.js:422 | S23 : poignée de main tendue |
| B56 | Idées › en cours | Titre « Aucune idée en cours », phrase « Une envie pour le club ? Un tournoi, un horaire, un aménagement… Propose-la. » | Aucune idée | « Proposer une idée » | club/app/27-idees.js:63 | S10 : ampoule éteinte dans une boîte à idées |
| B57 | Idées › faites | Titre « Aucune idée faite pour le moment », phrase « Les idées réalisées par le club arrivent ici. » | Aucune idée réalisée | « Proposer une idée » | club/app/27-idees.js:64 | S10 : boîte à idées, étagère de réalisations vide |
| B58 | Idées › écartées | Titre « Aucune idée écartée », phrase « Les idées que le club ne retient pas arrivent ici, avec sa réponse. » | Aucune idée écartée | « Proposer une idée » | club/app/27-idees.js:65 | S10 : corbeille à idées vide |
| B59 | Formulaires › à remplir | « Aucun formulaire à remplir pour le moment. » | Aucun formulaire | aucun | club/app/19-formulaires.js:55 | S12 : elle tient un clipboard vierge |
| B60 | Formulaires › réponses | Titre « Pas encore de réponse », phrase « Promeus le formulaire sur le mur pour que les adhérents le voient. » | Aucune réponse | « Promouvoir sur le mur » (en dessous) | club/app/19-formulaires.js:185 | S12 : elle place un questionnaire sur un mur vide |
| B61 | Bar › carte | Titre « La carte est vide », phrase « Ajoute les plats et boissons dans l'onglet Gestion. » (bureau) ou « Le bureau ajoutera bientôt la carte du bar. » | Carte sans produit | onglet Gestion (bureau) | club/ui/9-bar.js:81 | S07 : elle se tient derrière le comptoir devant une ardoise vierge |
| B62 | Bar › réservations | Titre « Aucune réservation », phrase « Rien de réservé pour {jour} pour l'instant. » | Aucune réservation de repas | aucun | club/ui/9-bar.js:154 | S07 : table dressée et vide, cloche à la main |

---

## Limites : états proches non comptés

Ils ne sont pas des « vrais » états vides (le contenu existe, mais un filtre, une recherche, une erreur ou un droit le masque). Si Baptiste veut les illustrer, trois scènes facultatives suffiraient : L1 loupe, L2 mascotte perdue avec un plan, L3 câble débranché.

| Cas | Texte | Fichier:ligne | Scène facultative |
|---|---|---|---|
| Recherche sans résultat (aide) | « Rien trouvé » / « Essaie un autre mot : cours, tournoi, bar, notification… » | club/ui/12-aide.js:387 | L1 loupe vide |
| Recherche d'adhérent | « Aucun adhérent trouvé » / « Vérifie l'orthographe ou change le filtre. » | club/ui/5-club.js:197 | L1 |
| Filtre adhérents | « Aucun adhérent ne correspond » / « Élargis à tout le club. » | club/ui/8-ecrans.js:343 | L1 |
| Recherche élève (/Dojo) | « Aucun élève » / « Personne ne correspond à la recherche. » | club/coach/2-ecrans.js:863 | L1 |
| Recherche joueur (/Pista) | « Aucun joueur trouvé. » | public/joueurs.html:78 ; public/admin.html:182 | L1 |
| Filtre de parties | « Aucune partie avec ce filtre » | club/app/24-interface.js:588 | L1 |
| Filtre de tournois | « Aucun tournoi avec ces filtres. » / « Aucun tournoi ce mois-ci avec ces filtres. » | club/app/26-tournois.js:364, 393 | L1 |
| Filtre de formules (public) | « Aucune formule ne correspond » / « Retire un filtre pour voir les autres. » | public/reserver.html:637 | L1 |
| Introuvable ou supprimé | « Discussion supprimée », « Publication supprimée », « Groupe introuvable », « Partenaire introuvable », « Tournoi introuvable », « Rétroplanning introuvable », « Formulaire introuvable », « Championnat clôturé », « Séance introuvable », « Séance déjà planifiée », « Club introuvable » | club/ui/8-ecrans.js:155, 199, 203, 277, 428 ; club/app/20-interne.js:206 ; club/app/28-retro.js:43 ; club/app/19-formulaires.js:94 ; club/coach/2-ecrans.js:758, 769, 1401, 1534 | L2 perdue |
| Réservé (droits) | « Liste réservée aux adultes », « Résultats réservés » | club/ui/5-club.js:174 ; club/app/19-formulaires.js:143 | scène S17 (porte) peut servir |
| Module désactivé | « Pas de bar dans l'appli » | club/app/24-interface.js:646 | L2 |
| Réservation indisponible | « Réservation indisponible » (message d'erreur serveur) | club/app/16-suivi.js:162 | L3 |
| Hors ligne | « Pas de connexion : l… », « En attente du serveur /Pista… » (compté P61) | club/app/8-demarrage.js:487 | L3 câble débranché |
| Tout va bien (liste d'alertes vide) | « Aucune alerte : parties par jour, repos et horaires respectent le règlement (art. 13 et 14). » ; « Aucune infraction détectée… » ; « Aucune paire relancée avec moins de 10 min de repos. » ; « Tu es à jour » | public/interne.html:342 ; public/js/editor.js:1877, 1918 ; club/ui/8-ecrans.js:84 | S08 coche zen |
| Chargement | « Chargement… » | public/dashboard.html:55 | aucune |
| Toasts | « Aucun match en cours », « Aucun cours à venir », « Aucune ligne reconnue », « Aucune ligne lisible… », « Aucun groupe n'a de discussion… » | public/js/editor.js:151, 710 ; club/app/5-actions.js:542 ; club/app/6-gestes.js:431 ; club/coach/3-actions.js:318 | aucune |
| Menu ou liste déroulante | « — Aucun — », « Aucun pour l'instant », « Aucun adhérent : cherche son compte par e-mail » | public/js/editor.js:1990 ; club/coach/5-formules.js:959 ; club/coach/3-actions.js:253 | aucune |
| Textes proches d'une aide | « Aucun autre joueur de padel au club. », « Aucune en particulier », « Aucun achat (règle par défaut) » | club/app/5-actions.js:1284 ; club/coach/5-formules.js:772 ; club/coach/6-groupes.js:259 | aucune |

---

## Doublons

Ce sont des états qui disent la même chose à des endroits différents. Une seule scène sert à tous.

1. **Messages sans contenu** : D35, D36, D37 (/Dojo) ; B12, B13, B14, B15, B16, B19, B21 (/Buvette). Même idée « personne n'a écrit ». Scène S01.
2. **Tirage pas fait** (il suffit de faire le tirage) : P11, P13, P14, P15, P25 (/Pista), P46, P51, P52, P54, P55, P56, P57, P60 (impression et TV). Le texte change (« Aucun match », « à venir », « après le tirage au sort ») mais la cause est la même. Scènes S04 (tableau) et S02 (terrain), selon qu'on attend un tableau ou des matchs.
3. **Agenda ou calendrier vide** : P05, P08, P28, P53 ; D01, D02, D19, D24, D30, D46, D47, D48, D49 ; B02, B03, B07, B08, B09, B23, B24, B36, B42, B44. Scène S03.
4. **Aucun élève / aucune équipe / aucun inscrit** : P09, P27, P29, P42 ; D08 à D12, D20, D21, D50 ; B17, B25, B27, B30, B32, B33, B43, B52. Scène S06.
5. **« Tout est réglé »** (liste de tâches vide) : P20, P44 ; D03, D04, D06, D07 ; B50, B51, B53. Scène S08. D06 et D07 sont deux fois le même texte (club/coach/2-ecrans.js:387, club/coach/8-ui2.js:258, club/coach/5-formules.js:570) ; `club/catalogue.js:136` le reprend aussi en catalogue.
6. **Aucun tournoi ou résultat** : P01, P02, P03 ; D43 ; B37, B38, B41, B47, B48 ; B49. Scènes S05 (étagère) et S16 (podium sans classement).
7. **Séances jamais faites** : D18, D25, D26, D27, P19, P26. Scène S20.
8. **Impressions vides** : P12, P45, P47, P48, P49, P50. Scène S14.
9. **Statistiques sans donnée** : P15, P33, P34, P58, P59, D13, D22, D23, B49. Scène S16.
10. **Carnet à remplir** (notes, objectifs, réglages, étiquettes) : P23, P37, P38, P39, D05, D14, D15, D39, D40 à D42, D44, D45, B31, B46, B54. Scène S11.
11. **Archives** : P43, D38, B39, B40, B45. Scène S09.
12. **Formules, achats, paiements** : D16, D17, D32, D33, D34, B22. Scène S21.
13. **Idées** : B56, B57, B58 (trois variantes du même écran). Scène S10.
14. **Groupes sans élèves** : D12, D20, D21, B27, B32, B30. Un même texte « Aucun élève dans ce groupe. » apparaît 4 fois (club/ui/8-ecrans.js:330, club/app/23-refonte.js:348, club/coach/8-ui2.js:105, club/coach/7-refonte.js:313).
15. **Texte strictement identique à plusieurs endroits** : « Aucun groupe » + « Un groupe rassemble des élèves… » (D20, 3 fichiers), « Aucune séance à venir » + « Programme des séances… » (D24, 2 fichiers), « Aucune séance faite » (D25, 2 fichiers), « Aucun tournoi à venir » / « Aucun tournoi » (B47, B48), « Aucune rencontre programmée » (P28, B09, B44).

---

## Scènes à dessiner

Liste réduite : 23 scènes uniques. Chaque ligne donne la mise en situation et les états couverts. Le décor « padel » (banc, filet, grillage, balle) revient partout pour que l'ensemble reste une seule famille.

| Scène | Mise en situation | États couverts |
|---|---|---|
| S01 | La mascotte assise sur un banc de padel, tenant un téléphone silencieux, une bulle vide au-dessus | D35, D36, D37 ; B01, B05, B06, B12, B13, B14, B15, B16, B19, B21 |
| S02 | Seule sur un terrain de padel désert, une balle au pied, filet tendu et chrono à zéro | P02, P13, P14, P16, P17, P18, P24, P55, P56 ; B04, B10, B11 |
| S03 | Elle feuillette un agenda aux pages blanches (stylo derrière l'oreille) | P05, P08, P28, P53 ; D02, D19, D24, D30, D46, D47, D48, D49 ; B02, B03, B07, B08, B09, B23, B24, B36, B42, B44 |
| S04 | Elle trace à la craie un tableau de tirage vierge, un chapeau de tirage à ses pieds | P04, P10, P11, P25, P46, P51, P52, P54, P60 |
| S05 | Elle polit une étagère à trophées vide, un cadre blanc au mur | P01, P03 ; D43 ; B37, B38, B41, B47, B48 |
| S06 | Vestiaire ou banc de court vide, un panier de balles et un sac de raquettes posés, personne autour | P09, P27, P29, P42 ; D08, D09, D10, D11, D12, D20, D21, D50 ; B17, B25, B27, B30, B32, B33, B43, B52 |
| S07 | Derrière le comptoir du bar, devant une ardoise de carte vierge, torchon à la main | B61, B62 |
| S08 | Pouce levé devant un bureau rangé, liste de tâches toute cochée | P20, P44 ; D03, D04, D06, D07 ; B50, B51, B53 |
| S09 | Elle tient un carton d'archives ouvert et vide, étiquette « saison » blanche | P43 ; D38 ; B39, B40, B45 |
| S10 | Ampoule éteinte à côté d'une boîte à idées vide | B56, B57, B58 |
| S11 | Un carnet blanc, un crayon, un tableau avec un post-it vierge (frise, objectifs, étiquettes) | P23, P37, P38, P39 ; D05, D14, D15, D39, D40, D41, D42, D44, D45 ; B31, B46, B54 |
| S12 | Elle tient un clipboard (questionnaire) vierge, ou l'épingle sur un mur nu | B59, B60 |
| S13 | Un dossier de fiche joueur fermé, un index qui désigne la liste | P21, P30, P31, P32 |
| S14 | Devant une imprimante sans papier, une feuille blanche sortie | P12, P45, P47, P48, P49, P50 |
| S15 | Elle tient une étoile vide au-dessus d'un podium sans joueur | P06, P07 ; B18 |
| S16 | Un graphique tout plat, barres à zéro, loupe à la main | P15, P33, P34, P57, P58, P59 ; D13, D22, D23 ; B49 |
| S17 | Une porte de club fermée, une clé à la main (compte ou rattachement à créer) | P35, P36 ; B20, B29 |
| S18 | Dans un transat sous parasol sur le court, pancarte « fermé » | D01, D28, D29, D31 |
| S19 | Devant une TV noire, un câble débranché dans la main | P41, P61 |
| S20 | Un chrono et un sifflet à l'arrêt sur un banc | P19, P26 ; D18, D25, D26, D27 |
| S21 | Un porte-monnaie ou une caisse vide, un paquet de tickets vide | D16, D17, D32, D33, D34 ; B22 |
| S22 | Une affiche de programme de stage vierge, un plan de journée à dessiner | B26, B34, B35 |
| S23 | Une main tendue pour une poignée de main, personne en face (partenaires, enseignants, adjoints) | P22, P40 ; B28, B55 |

Scènes facultatives pour les cas limites (non comptées dans les 23) : L1 loupe sur un écran vide ; L2 mascotte perdue avec un plan ; L3 câble ou wifi débranché.

Cas utiles pour réduire encore : S08 et S20 (même banc, deux accessoires), S13 et S15 (même dossier, une étoile en plus), S09 et S10 (cartons), S12 et S11 (papier). On peut descendre à environ 18 scènes sans perdre en sens.
