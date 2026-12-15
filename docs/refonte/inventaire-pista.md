# Inventaire /Pista (15/12/2026)

Relevé dans le code (lecture seule). Gestes comptés depuis le tableau de bord : D = ordinateur, T = téléphone.
Éditeur = page d'un tournoi `/t/:id` (`public/editor.html`, `public/js/editor.js`), 9 onglets sur ordinateur ; au
téléphone (≤ 720 px) ces onglets sont cachés : sélecteur « Étape N sur 9 », précédente/suivante, feuille « ⋯ ».

## 1. Avant le tournoi

| Fonction | Où aujourd'hui | Gestes |
|---|---|---|
| Créer un tournoi (modèle officiel, mon modèle, vierge) | Fenêtre « Nouveau tournoi », ouverte depuis 4 endroits | 3 |
| Créer une animation (americano, mexicano, équipes, montée-descente) | Même fenêtre, onglet Animations | 3 |
| Tournoi interne de club (plusieurs semaines) | Même fenêtre, onglet Interne | 3 |
| Importer un tournoi (.json, crée un nouveau) | Tuile du tableau de bord | 2 |
| Dupliquer / supprimer (5 s pour annuler) | Mes tournois › « … » | 3 |
| Fiche (nom, catégorie, dates, club, JA, balles, dotation…) | 01 Tournoi › Informations | 3 |
| Formule (TF, qualifs, poules, TMC, serpentin, horaires) et formats par phase | 01 Tournoi › Formule | 4 |
| Durées réelles mesurées + « Prévoir X min » | 01 Tournoi › Formule (et en doublon dans 08 Stats) | 4 |
| Règles FFT et alertes | 01 Tournoi › Règles FFT | 4 |
| Terrains (nom, heure, logo partenaire) | 01 Tournoi › Terrains | 4 |
| Habillage de l'écran TV | 01 Tournoi › Habillage TV | 4 |
| Sponsor et partenaires ; « mémoriser pour mes prochains tournois » | 01 Tournoi › Sponsor | 4 |
| JA adjoints (5 au plus) | 01 Tournoi › Adjoints | 4 |
| Modèles de format (appliquer, enregistrer, supprimer) | 4 endroits : création, Mes tournois, fiche, Profil | 3–4 |
| Où s'inscrivent les joueurs (/Buvette, ailleurs, pas publié) | 01 Tournoi, colonne de droite | 3 |
| Saisie rapide d'une paire, suggestions /Pista et /Buvette | 02 Inscriptions | 3 |
| Coller une liste Excel / MOJA | 02 Inscriptions, petite icône | 4 |
| Retenues / attente / forfaits, modifier une paire, fiche joueur | 02 Inscriptions | 3–5 |
| Forfait, remplacement, réintégrer, retirer | 02 Inscriptions › « … » | 5 |
| Paires fictives (simulation) ; joueurs démo (doublon) | 02 Inscriptions ; feuille « ⋯ » | 3–4 |
| E-mails, Google Contacts, texte RGPD | 02 Inscriptions (et 03 Convocations) | 4–5 |
| Têtes de série | 04 Tirage, seulement sans convocations et en TF / qualif+TF | 3 |
| Convocations étape 1 : horaires (avance, rotation ou 1er tour) | 03 Convocations (téléphone : Plus / Étape 3) | 3–4 |
| Suivi : à envoyer, envoyée, acceptée, présent ; relances ; remplacer | 03 Convocations | 3+ |
| Envoi : brouillon Gmail, autre messagerie, SMS groupé, appel/SMS par joueur | 03 Convocations, 8 boutons alignés | 4–5 |
| Export des convocations : PDF, JPEG, story 1080×1920 | 03 Convocations › PDF, ou en-tête › PDF | 4–5 |
| Tirage : préparer, retourner les cartes (clic, pavé, hasard), afficher à la TV, annuler | 04 Tirage ; télécommande › Tirage | 3–4 + N |

## 2. Jour J

| Fonction | Où aujourd'hui | Gestes |
|---|---|---|
| Pointage à l'arrivée (par paire et par joueur) | **Seulement dans 03 Convocations**, et seulement si les convocations ont été faites avant le tirage | D 3 / T 4 |
| Feuille de pointage papier | 03 Convocations (absente de la fenêtre PDF de l'en-tête) | 4 |
| Programmation automatique | 06 Programmation (et action de l'en-tête) | 3 |
| Agenda des terrains : glisser à l'heure, échanger, retirer | 06 Programmation ; appui long 0,35 s au doigt | 3 + glisser |
| Ordre des matchs M1, M2… | 06 Programmation › intercalaire | 4 |
| Vider les matchs non commencés | « ⋯ » de l'en-tête | 4 |
| Alertes (repos, matchs par jour, horaires) | 06 (6 au plus) et 07 (complètes) | 3 |
| Terrains en direct, lancer un match, repos des paires, à suivre, tous les matchs | 07 Direct & repos (téléphone : Plus / Étape 7) | 3–4 |
| Saisir un score (sets, +1 jeu, abandon, forfait) | Panneau ouvert depuis une carte | D 4–5 / **T 5–6** |
| Point par point, serveur, vainqueur, overlay, remettre à zéro | Panneau du score › « Plus d'options » | 6 |
| Télécommande au téléphone : vues TV, rotation, message, scores point par point, tirage | `/t/:id/remote`, ouverte seulement par une icône du tableau de bord ; PIN | T 1–3 |
| Code PIN, liens TV / overlay / télécommande, relier une TV par QR | 09 Diffusion › carte Télécommande › « Afficher le code » | 4 |
| Ouvrir l'écran TV | 6 accès différents | 1 |
| Vue TV (10 vues), rotation, message défilant | 09 Diffusion ; télécommande | 2–4 |
| Overlay pour le stream | 09 Diffusion › Stream | 3–4 |
| Statistiques en direct (fin estimée, retard, occupation, rythme) | 08 Statistiques | 3 |
| Annuler la dernière action (Ctrl+Z, bandeau 5 s) | En-tête, « ⋯ » | 1 |
| Hors ligne (file d'attente) | Partout | — |

## 3. Après le tournoi

| Fonction | Où aujourd'hui | Gestes |
|---|---|---|
| Tableaux : poules, qualifs, tableau final, classement, points FFT | 05 Tableaux, intercalaires | 3 |
| Clôturer / rouvrir | **01 Tournoi › 8e partie « Gestion »** | 4 |
| Remise à zéro (scores, tirage, tout) | 01 Tournoi › Gestion | 4 |
| Documents PDF / JPEG / story (10 documents) | En-tête PDF ou « ⋯ » | 3–4 |
| Exports CSV, export/import .json | Fenêtre PDF ; bas du sous-menu | 2–4 |
| Résultats publiés sur /Buvette | Automatique | — |
| Statistiques de la saison | `/statistiques` | 1–2 |
| Mes joueurs (fidélité, historique, export) | `/joueurs` | 1–2 |
| Championnats par équipes | `/championnats` (bureau ou enseignant d'un club /Buvette) | 1–5 |

## 4. Transversal

Tableau de bord, raccourci « En cours », Mes tournois, Calendrier, Profil (notifications, clubs, Google Agenda,
mot de passe, apparence, préférences, modèles), Administration, mode démo 24 h, bandeau d'accès, thème, aide clavier,
connecteur Claude. Lien /Buvette : publication, inscriptions, championnats. **Aucun lien vers /Dojo.**

## Menus actuels

- Ordinateur : Tableau de bord, En cours, Tournois, Calendrier, Joueurs, Équipes, Stats, (Admin) ; Thème, Profil, Déconnexion.
- Téléphone : Tableau de bord, Tournois, Calendrier, Joueurs, Plus (En direct, Championnats, Statistiques, Profil…).
- Éditeur : 01 Tournoi (8 parties), 02 Inscriptions, 03 Convocations, 04 Tirage, 05 Tableaux, 06 Programmation,
  07 Direct & repos, 08 Statistiques, 09 Écran TV & stream.

## Les 10 incohérences les plus visibles

1. **Tirage coupé en deux** : « 03 Convocations » est l'étape 1 du tirage, « 04 Tirage » l'étape 2 ; têtes de série
   seulement sans convocations ; annuler le tirage à deux endroits sous deux noms.
2. **Pointage enfoui** dans Convocations, absent de Direct ; n'existe pas si on a tiré avant de convoquer ; la feuille
   de pointage manque dans la fenêtre PDF.
3. **Convocations en vrac** : 8 boutons alignés ; « E-mails et contacts » en double ; PDF à deux endroits.
4. **Écran TV : 6 entrées**, mais relier une vraie TV est caché derrière « Afficher le code » de la carte Télécommande.
5. **Télécommande éclatée** : pas de bouton dans l'éditeur ; ni saisie par sets, ni forfait, ni lancer un match.
6. **Score au téléphone trop long** (5–6 gestes) ; 4 systèmes de navigation superposés au téléphone.
7. **Programmation en direct dispersée** : ordre et agenda en intercalaires, « Vider » dans « ⋯ », alertes coupées à 6,
   repos dans un autre onglet, appui long au doigt.
8. **Clôture rangée au début** (8e partie de la fiche) ; préférences en double avec le Profil ; modèles à 4 endroits.
9. **Doublons sous des noms différents** : joueurs démo / fictifs ; « Importer » qui crée ou remplace selon l'endroit ;
   « Statistiques » = 3 choses ; « Classement » / « Points FFT » inversés.
10. **« En cours » a 4 définitions** et 3 libellés ; l'aide clavier ne correspond plus aux onglets.
