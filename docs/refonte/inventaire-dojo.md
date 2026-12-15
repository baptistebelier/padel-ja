# Inventaire /Dojo (15/12/2026)

Relevé dans le code (lecture seule), interface actuelle `ui=2` + DA sport. Gestes depuis l'accueil (Tableau de bord ›
Aujourd'hui). Tél < 768 px, Ordi ≥ 1024 px.

**Constat de structure** : l'écran final se construit par couches. `club/coach/2-ecrans.js` pose les écrans, puis
`7-refonte.js`, `8-ui2.js`, `13-sport.js` et `14-mobile.js` les réécrivent (remplacement de texte, retouche de la page
affichée). C'est l'empilement que Baptiste ressent, au sens littéral.

## Planning et séances

| Fonction | Où aujourd'hui | Gestes |
|---|---|---|
| Planning Jour / Semaine / Mois, période précédente / suivante | Onglet Planning | 1–2 |
| Statistiques de la période | Bas du Planning | 1 + défiler |
| Choisir le club affiché | Liste dans l'en-tête (Planning, Élèves, Stats) ; intercalaires dans Groupes | 2 |
| Menu « Nouveau » (5 choix + « Aussi ») | « + » au téléphone, bouton « Nouveau » sur ordinateur | 1 |
| Cours individuel / duo / à 4 | Nouveau › Cours individuel (prix seulement) | 2 + formulaire |
| Programmer une séance pour un élève (formule, décompte de pack) | Fiche élève › Programmer une séance | 3–4 |
| Groupe hebdomadaire (discussion /Buvette créée avec) | Nouveau › Groupe ; Groupes › Créer | 2–3 |
| Créneau non réservable (types, couleurs) | Nouveau › Créneau | 2 |
| Partie dirigée ; cours ouvert aux inscriptions ; stage / animation | Nouveau (et en double dans « Autres outils ») | 2–4 |
| Cycle ou dates (« Nouveau cycle ») | Fiche groupe, à **3 endroits** | 4 (Tél 5) |
| Rattacher des séances à un cycle ou à un achat ; réglages du cycle ; séances « à planifier » | Groupe › Formule ; page séance | 2–6 |
| Modifier la séance : salle / extérieur, annuler, reporter (les suivantes glissent), déplacer, supprimer, remplaçant | Séance › « Modifier la séance » | 3 |
| Thème d'une séance | Page séance ; fiche groupe › Séances | 2 |
| Lieu de la saison (salle ↔ extérieur) | Fiche groupe › Formule **et** › Réglages | 4 |
| Terminer / reprendre un groupe | Groupe › Formule ; liste des terminés | 4 |
| Périodes sans cours d'un groupe ; vacances du club | Fiche groupe (en-tête **et** Séances) | 4 |
| Mes vacances ; vacances de chaque club (zones) | Réglages › Agenda | 3 (Tél 4) |
| Cours annulés (rétablir, supprimer en lot) | Ligne sous la grille du Planning, si besoin | 2 + défiler |
| Supprimer une séance de l'historique (bandeau Annuler) | Glisser / survol + Suppr dans les fiches | 4 |
| Historique des séances | Réglages › Historique ; Groupes (ordinateur seulement) | 3 |
| Plages libres, tournois /Pista, collectifs en attente, vacances sur le planning | Planning (lecture) | 1 |
| Minuteur | Nouveau › Autres outils › Minuteur | 3 |

## Appel et présence

| Fonction | Où | Gestes |
|---|---|---|
| Appel Présent / Absent (sans Excusé) | Tableau de bord, carte de la séance du jour | 0–1 |
| Appel complet Présent / Excusé / Absent, « Tout le monde présent » | Page séance | 1–2 |
| Ajouter / retirer un participant pour une séance | Page séance | 2–3 |
| Présence annoncée par l'élève | Page séance | 2 |
| Appel synchronisé avec /Buvette | Automatique | — |

## Élèves

| Fonction | Où | Gestes |
|---|---|---|
| Liste, recherche, filtres (Tous, En activité, Abonnés, Sans compte, À encaisser ; sport, jeunes) | Onglet Élèves | 1–2 |
| Aperçu à droite (chiffres, groupe, prochaine séance, non-lus) | Ordinateur seulement | 2 |
| Fiche élève : Fiche, Séances (à venir / faites), Progression, Échanges, Saison | Tél : page avec sommaire ; Ordi : intercalaires | 2–3 |
| Ajouter un élève sans compte | Élèves (2 boutons sur ordinateur) | 2 |
| Modifier la fiche ; relier à un compte /Buvette ou /RAM | Fiche › boutons | 3 |
| Ajouter / retirer d'un groupe | Fiche groupe › Élèves | 4–5 |
| Pastilles « Pack x/y » et « À payer » | Listes | — |
| Fusionner, importer des élèves ou des séances | **Absent de l'appli : connecteur Claude seulement** | — |

## Formules, abonnements, cycles, prorata

| Fonction | Où | Gestes |
|---|---|---|
| Formules et tarifs (séance, packs, abonnements, page publique, Shopify) | **Réglages › Offres** | 3–4 |
| Formule d'un groupe | Groupe › Formule ; pastille ; « À faire » | 3–4 |
| Noter / retirer un achat ; groupe d'un pack | Fiche élève ; Nouveau › Aussi ; À encaisser | 3–4 |
| Abonnement : séances par mois, rattrapage, historique (prorata) | Fiche élève › carte Abonné | 4 |
| Formule du cycle attribuée aux élèves, prorata en cours de cycle | Automatique | — |
| Offre gratuite ou Pro | Réglages › Profil | 2–3 |

## Paiements et encaissements (éclatés sur 5 endroits)

| Fonction | Où | Gestes |
|---|---|---|
| À encaisser (qui doit quoi, depuis quand, Régler ; packs bientôt finis) | Élèves › À encaisser | 2 |
| Paiements à régulariser (filtre, retirer en lot) | Bilans et paiements | 2 |
| 4 premiers paiements à régulariser | Tableau de bord › À faire | 0–1 |
| Échéancier d'un achat | Fiche élève › ligne de paiement | 3–4 |
| Marquer payée une séance individuelle | Page séance | 2 |
| Encaissé / à encaisser / prépayé, validation en lot | **Plus joignable** (onglet Paiements des Stats retiré) | — |

## Bilans et progression

| Fonction | Où | Gestes |
|---|---|---|
| Bilan de séance (groupe + mot perso), brouillon ou publié | Page séance | 2 |
| Brouillon préparé par Claude à relire | À faire ; Bilans et paiements | 2 |
| Rappels de bilans ; retirer des bilans de la liste | Bilans et paiements ; À faire | 2–3 |
| Objectifs et bilan de fin de cycle | À faire ; roue du cycle | 2 |
| Niveau (recopié dans /Buvette), grille technique 1–10, radar, résultats en tournoi | Fiche élève › Progression | 3 |
| Échelles de niveaux | **Réglages › Offres** | 4 |
| Objectifs et compétences (élève, groupe) | Fiche élève ; fiche groupe | 3–4 |
| Rétroplanning de saison | Fiche élève › Saison | 3 |
| Trophées | Aucune action coach | — |

## Groupes, messages, statistiques

| Fonction | Où | Gestes |
|---|---|---|
| Liste des groupes par club ; groupes terminés | Ordi : onglet Groupes ; Tél : Plus › Groupes | 1–2 |
| Fiche groupe : Séances, Élèves, Formule, Discussion, Réglages | Groupes › groupe | 2–3 |
| Modifier / supprimer un groupe ; discussion du groupe | Fiche groupe | 3–5 |
| J'enseigne dans un autre club | Réglages › Profil ; Groupes › Autre club | 3 |
| Conversations élèves (favoris), discussions de groupes | Onglet Messages | 1–2 |
| Nouveau message ; envoyer un contenu | « + » de Messages ; Nouveau › Aussi ; carte du jour | 2–3 |
| Vidéos à analyser, non-lus | À faire | 1 |
| Cloche ; réglages des notifications | En-tête ; Réglages › Profil | 1–3 |
| Statistiques (périodes, séances, heures, présence, remplissage…) | Ordi : Tableau de bord › Statistiques ; Tél : Plus | 1–2 |
| « Ce mois-ci » (4 chiffres) | Tableau de bord | 0 |

## Réservation publique et réglages

| Fonction | Où | Gestes |
|---|---|---|
| Disponibilités par jour et par lieu | Réglages › Agenda | 3 |
| Page publique de réservation (ouvrir, adresse, lien, bloc Shopify) | Réglages › Agenda › Outils | 3–4 |
| Réserver sans compte ; depuis /Buvette (liste d'attente) | Page publique ; /Buvette | — |
| Google Agenda, iCal, Calendly | Réglages › Agenda › Outils | 3–4 |
| Profil, fiche enseignant /Buvette, clubs, apparence, compte | Réglages › Profil | 1–3 |
| Tableau type Trello | Tableau de bord › Tableau (Tél : Plus) | 1–2 |
| Formulaires, Aide | Nouveau › Autres outils | 3 |
| Connecteur Claude (une quarantaine d'outils coach) | Hors appli | — |

## Liens avec les autres applis

Groupes = discussions /Buvette ; bilans, objectifs, thèmes et niveau arrivent dans /Buvette (École, Mon espace) ; fiche
enseignant publiée dans /Buvette ; collectifs et parties dirigées : inscriptions dans /Buvette ; tournois /Pista
affichés dans le planning ; comptes /Pista proposés pour relier un élève ; le gérant donne le rôle Enseignant.

## Menus actuels

- Ordinateur : Tableau de bord (Aujourd'hui / Statistiques / Tableau), Planning, Élèves, Groupes, Messages ; Réglages en bas.
- Téléphone : Tableau de bord, Planning, Élèves, Messages, Plus (Groupes, Statistiques, Tableau, Bilans et paiements, Réglages).
- Hors menu : Bilans et paiements, pages Séance, Fiche élève, Fiche groupe, Formules, Échelles, Historique, Cours annulés.

## Les 10 incohérences les plus visibles

1. **L'argent est à 5 endroits** (À encaisser, Bilans et paiements, À faire, fiche élève, page séance), et la vue
   d'ensemble (encaissé / à encaisser / prépayé) n'est plus joignable.
2. **Deux formulaires pour créer une séance individuelle** : l'un sans formule ni décompte de pack, l'autre complet.
3. **Outils de travail rangés dans Réglages** : formules et tarifs, échelles techniques, historique des séances.
4. **Doublons dans la fiche groupe** : « Nouveau cycle » ×3, « Périodes sans cours » ×2, interrupteur de lieu ×2.
5. **L'appel diffère** : Présent / Absent sur l'accueil, Présent / Excusé / Absent dans la séance.
6. **La navigation change entre téléphone et ordinateur** : Groupes, Statistiques, Tableau et Réglages ne sont pas au
   même endroit ; Réglages a 3 places selon la largeur.
7. **« Bilans et paiements » n'a pas d'entrée fixe** sur ordinateur (une tâche en bas de « À faire »).
8. **« Nouveau » est un fourre-tout** : « Aussi » et « Autres outils » mélangent achats, messages, contenus, minuteur,
   formulaires, aide, et des doublons des choix principaux.
9. **Le choix du club se fait de deux façons** (liste déroulante / intercalaires) avec deux mémoires différentes.
10. **Boutons en vrac et restes morts** : « Ajouter un élève » ×2, champ tarif masqué mais présent, états sans bouton
    (« Toute l'école », ancien volet), fusion et import seulement par le connecteur.

## Ce qui manque pour les usages de Baptiste

- **Fiche élève « où j'en suis »** : les éléments existent (séances à venir / faites, formules achetées, échéancier,
  pastilles « Pack x/y » et « À payer », abonnement mois par mois) mais sont répartis entre les intercalaires Fiche et
  Séances et la carte Abonné. Aucun bloc ne répond d'un coup à « combien il m'en reste sur ce que j'ai payé ».
- **Appel au téléphone** : rapide depuis l'accueil, mais sans « Excusé ».
- **Reporter / annuler / déplacer** : derrière « Modifier la séance » (3 gestes), pas directement depuis le planning.
