# Inventaire /Buvette et pages publiques (15/12/2026)

Relevé dans le code (lecture seule). Gestes au téléphone depuis l'Accueil. A = adhérent, G = gérant / bureau,
E = enseignant, C = capitaine, V = visiteur. Le menu réel n'est plus `TABBAR` de `club/data.js` : il est remplacé par
`club/app/24-interface.js`, posé par « étapes », puis complété par `25-ecole.js`, `26-tournois.js`, `27-idees.js`,
`28-retro.js`.

## Fonctions par domaine

| Domaine | Fonctions | Où | Gestes |
|---|---|---|---|
| Fil | Mur (Pour moi, favoris, filtres, « Tu es à jour »), aimer, commenter, réagir, menu « … » (modifier, supprimer, épingler, signaler, bloquer), sondages, événements (s'inscrire, .ics), promouvoir, bandeau partenaires, actus | Accueil ; tuile Club › Actus | 0–3 |
| Publier | Feuille courte (partie, résultat, photo, message) ; « Tous les choix » ; Admin › Publier (6 types) | + de l'Accueil ; Admin | 2–3 |
| Idées, formulaires | Boîte à idées ; formulaires du club (remplacent Google Forms) | Tuiles Club | 2–3 |
| Messages | Club / École / Équipes ; écrire, photo, répondre, lu par, sourdine ; créer un groupe (doublon dans Admin) ; suivi privé avec l'enseignant ; vidéo à analyser ; discussion du direct | Onglet Messages ; Moi › Mon suivi | 1–3 |
| Agenda | Mon agenda / Agenda du club ; Événements / Semaine / Jour ; filtres ; présence à un cours (soi ou son enfant) ; stages | Onglet Agenda | 1–2 |
| Jouer | Proposer une partie, je viens / attente ; parties dirigées et collectifs (créés dans /Dojo) ; équipes, rencontres (compo, convocation, direct, scores, clôture) ; répondre à sa convocation ; résultats, palmarès | Onglet Jouer ; Pour moi ; notification | 1–5 |
| Tournois (/Pista) | Tournois à venir, tous les tournois, fiche (direct, résultats, s'inscrire seul / en paire / son enfant), tournoi interne (saisir, confirmer, contester), promouvoir, podium, créer (avec /Pista ou ailleurs), classement des clubs, ligue des animations | Jouer › Tournois ; tuile Club ; Publier ; Admin | 2–5 |
| École (/Dojo) | Enseignants (fiche, tarifs, réserver), réserver un cours (7–8 gestes), stages, collectifs, gestion / mes groupes (appel, annuler, salle / extérieur), Mon suivi (messages, bilans, vidéos, cycles, objectifs, achats et reste à payer, rétroplanning), absence d'un enfant | Tuile Club › École ; Moi › Mon suivi | 2–8 |
| Adhésions | Carte Adhésion, payer ma cotisation (lien externe), compte en attente, rejoindre avec un code, créer un club, faire entrer les adhérents (valider, import CSV), offre du club | Moi ; feuille d'accueil ; Moi › ⚙ | 1–4 |
| Groupes | Groupes d'entraînement, commissions, annuaire des adhérents | Admin ; tuiles Club | 2–4 |
| Bar | Carte par jour et moment, réserver (aussi pour un enfant), points et bons, gestion (commandes, servi, produits), réglages | Tuile Club › Bar | 2–4 |
| Notifications | Cloche, bandeaux, 9 interrupteurs, heures calmes, sons, suivre un adhérent | En-tête ; Moi › Réglages | 1–3 |
| Profil | Moi (adhésion, points, trophées, carte du club, changer de club), Mes infos, Ma famille, espace parent, trophées, favoris, fiche /Pista « Est-ce toi ? », affichage, aide, supprimer le compte | Avatar | 1–4 |
| Administration | Une seule longue page : premiers pas, offre, adhérents, publier, championnats, groupes, aide, signalements, journal, infos du club, commissions, partenaires, apparence, saison | **Seul accès : ⚙ de la carte du club dans Moi** | 2–3 |

## Pages publiques

- **Réservation de cours /Dojo sans compte** : `/r/:club/:enseignant`, `/reservation/:nom` (`public/reserver.html`) ;
  Formule › Jour et créneau › Autres dates › Tes infos › Réservé ; élève connu : « Mes formules en cours », accès par
  lien e-mail, annulation, .ics. 6–10 gestes.
- **Inscription à un collectif / partie dirigée** : `/i/…` (`public/inscrire.html`).
- **Connexion / compte / mot de passe** : `club/connexion.html` pour /Buvette et /Dojo, `public/auth.html` pour /Pista
  (deux pages différentes pour le même compte /RAM).
- **Tournoi /Pista** : pas de page publique de lecture ; seulement l'écran TV par lien avec clé, l'overlay, et la page
  joueur d'une animation.
- **Agenda iCal de l'enseignant** : `/agenda/:jeton`.

## Menu actuel

Accueil, Agenda, Jouer (Parties, Équipes, Résultats, Tournois), Messages (Club, École, Équipes), Club (grille de 10 à
16 tuiles). Hors menu : École (depuis Club), Moi (avatar). En-tête : Publier (téléphone, Accueil seulement), favoris,
cloche, avatar.

## Les 10 incohérences les plus visibles

1. **Jouer › École n'apparaît jamais** (un remplacement de texte vise une barre qui a changé) ; « Mes cours » avec
   « Faire l'appel » n'a plus d'accès direct (à vérifier dans le navigateur).
2. **L'École est éclatée en 5 endroits** (tuile Club, Agenda, Mon suivi, Messages › École, collectifs en double dans
   Jouer).
3. **Tournois : 4 entrées et 2 modèles de données** ; création depuis Publier, Admin ou /Pista.
4. **Trois menus « Publier »** + des boutons de création par page.
5. **Administration enfouie** (⚙ dans Moi) et en une seule longue liste ; le rôle d'un adhérent se change ailleurs.
6. **Des textes renvoient à l'ancienne organisation** (« dans Club, Le club », « École, Mon espace »…).
7. **Ligue des animations et équipe du club cachées** dans « Tarifs et horaires ».
8. **Résultats et palmarès à 3 endroits** ; « Classement des clubs » / « Classement du club » trop proches.
9. **Championnats gérés dans deux applis** (/Pista `/championnats` et /Buvette Admin, équipe, Jouer).
10. **Écrans redéfinis plusieurs fois** (`V.home` ×4, `V.ecole` ×6, `V.chans` ×5, `V.me` ×4) et code mort.

## Liens entre les 3 applis

- **Communs** : un seul compte /RAM, même session, même mot de passe, notifications par appli, annuaire des clubs.
- **/Pista → /Buvette** : tournois, animations et internes publiés et tenus à jour (inscrits, tirage, direct,
  résultats) ; inscriptions de paires ; scores des internes ; classements inter-clubs ; badges JA ; fiche joueur
  reliée au profil ; championnats écrits dans l'espace /Buvette.
- **/Buvette → /Pista** : créer un tournoi ; le club principal devient celui de la fiche /Pista.
- **/Dojo ↔ /Buvette** (même code, même espace) : groupes, séances, un seul appel, présence annoncée ; suivi, bilans,
  objectifs, rétroplanning ; fiche enseignant ; formules publiques ; achats de l'élève ; réservations ; collectifs et
  stages ; « Club + » inclut /Dojo Pro.
- **/Pista ↔ /Dojo** : tournois affichés dans le planning /Dojo ; tournois de préparation dans le rétroplanning.
