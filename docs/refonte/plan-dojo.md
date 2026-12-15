# Plan de /Dojo (15/12/2026, questions tranchées par Baptiste)

Deux applis pensées chacune pour son usage, sur le même serveur et le même design system :
- **/Dojo bureau** (ordinateur, iPad en paysage) : le logiciel complet, pour gérer.
- **/Dojo terrain** (téléphone) : la journée, l'appel, le planning, retrouver un élève. Pas de statistiques ni de
  réglages lourds.

Règles communes :
- **Un seul endroit par chose.** Jamais deux boutons pour la même action dans un écran.
- **Une seule action principale par écran**, toujours au même endroit (en haut à droite sur ordinateur, bouton du bas
  au téléphone).
- **Agir sur place** : une séance se modifie depuis le planning (panneau latéral sur ordinateur, panneau du bas au
  téléphone), sans changer de page.
- **L'appel** : Présent / Absent seulement. Pas d'« Excusé ». Un élève seul qui prévient : on annule la séance.
- **Un seul choix de club**, en haut du menu, valable partout (ou « Tous mes clubs »).

---

## 1. /Dojo bureau

### Menu (barre latérale)

```
[ Club : Chiquita Padel ▾ ]
[ + Nouveau ]
  Aujourd'hui
  Planning
  Élèves
  Groupes
  Messages
  Argent
  Statistiques
  ─────────
  Réglages
  Recherche  (Ctrl+K)
```

**Recherche Ctrl+K** partout : on tape un nom, on tombe sur la fiche de l'élève ou du groupe, ou sur une action
(« nouvelle séance », « reporter »…). C'est le chemin le plus court pour « un élève me demande où il en est ».

### « + Nouveau » (une seule liste, sans tiroir « Aussi »)

| Choix | Remplace aujourd'hui |
|---|---|
| Séance (individuelle, duo, à 4) : élève(s), date, heure, **formule qui décompte le pack** | Les 2 formulaires actuels |
| Groupe (hebdomadaire, avec sa discussion /Buvette) | Inchangé |
| Cours ouvert aux inscriptions (collectif, stage, animation, partie dirigée) | 4 entrées dispersées |
| Créneau bloqué (administratif, réunion) | Inchangé |
| Achat d'un élève | « Noter un achat » caché dans « Aussi » |
| Message (élève ou groupe) | 3 entrées |

Le minuteur est supprimé. Aide : menu « ? ». Formulaires : dans Messages.

### Aujourd'hui (écran d'ouverture)

```
┌───────────────────────────────────────────┬──────────────────────┐
│ Mardi 15 déc · 3 séances                  │ À faire (5)          │
│ ┌ 17 h  Padel loisirs · 6 élèves ───────┐ │  Bilans à écrire (2) │
│ │ appel : Présent / Absent par élève     │ │  À encaisser (2)     │
│ │ [Reporter] [Annuler] [Écrire]          │ │  Vidéo à regarder    │
│ └────────────────────────────────────────┘ │──────────────────────│
│ ┌ 19 h  Adultes compétition ─────────────┐ │ Ce mois-ci           │
│ └────────────────────────────────────────┘ │  séances, heures, €  │
│ Cette semaine : 12 séances ›              │                      │
└───────────────────────────────────────────┴──────────────────────┘
```

- La séance en cours ou la prochaine est ouverte, avec l'appel.
- « À faire » regroupe tout ce qui attend une action : bilans, paiements, formules à choisir, cycles à poser,
  vidéos, messages non lus. Un clic mène à l'endroit exact.
- Le tableau type Trello est gardé : onglet « Mon tableau » de cet écran (ordinateur seulement).

### Planning

- Semaine par défaut (grille), Jour et Mois en intercalaires.
- **Clic sur une séance** : panneau à droite avec tout : élèves et appel, thème, bilan, et les actions
  **Reporter** (les suivantes glissent), **Annuler / Rétablir**, **Déplacer**, **Remplaçant**, **Salle / extérieur**,
  **Supprimer**.
- **Glisser une séance** dans la grille = la déplacer (avec « Annuler » 5 s).
- **Clic dans une case vide** = nouvelle séance à cette heure.
- Filtres en haut : « Séances annulées », « Passées » (remplace l'Historique et « Cours annulés »), tournois /Pista,
  vacances, plages libres.
- Statistiques de la période : un résumé d'une ligne, le détail est dans Statistiques.

### Élèves (liste à gauche, fiche à droite)

Liste avec recherche et filtres (En activité, Abonnés, Sans compte, À encaisser, sport, jeunes).

**La fiche commence par le bloc « Où il en est »**, qui répond d'un coup à la question qu'on te pose :

```
┌ Camille Roux · Abonnée « 4 séances / mois » · Groupe Adultes compétition ─────┐
│ Décembre :  2 faites · 1 réservée · 1 à poser      Payé jusqu'à fin décembre ✓ │
│ Pack 10 séances :  7 faites · 3 restantes                Reste à payer : 0 €  │
│ Prochaine séance : jeudi 17 h                                                  │
│ [Programmer une séance]  [Noter un paiement]  [Écrire]                         │
└────────────────────────────────────────────────────────────────────────────────┘
 Séances | Paiements | Progression | Échanges | Saison | Fiche
```

- **Séances** : à venir et faites, mois par mois.
- **Paiements** : achats, échéancier, payé ou non.
- **Progression** : niveau, grille technique, objectifs et compétences, résultats en tournoi.
- **Échanges** : messages, contenus, vidéos.
- **Saison** : rétroplanning.
- **Fiche** : coordonnées, parent, compte /Buvette relié, note privée.
- Actions rares dans « … » : relier un compte, fusionner avec un autre élève, retirer d'un groupe.
- En haut de la liste : **Importer des élèves**, et **Échelles de niveaux** (sortie des Réglages).

### Groupes (liste à gauche, groupe à droite)

- En-tête du groupe : créneau, lieu (salle / extérieur), places, formule, cycle en cours.
- Onglets : **Séances** (cycles et dates, thèmes, périodes sans cours, **un seul** bouton « Nouveau cycle »),
  **Élèves** (avec objectifs du groupe), **Discussion**.
- « … » : modifier, terminer le groupe, supprimer.
- Groupes terminés : filtre en haut de la liste.

### Messages

Conversations à gauche (Élèves / Groupes), conversation à droite. Contenus et vidéos dans la conversation.
Formulaires du club ici aussi.

### Argent (nouveau, regroupe les 5 endroits actuels)

- **À encaisser** : qui doit quoi, depuis quand, « Régler ».
- **À régulariser** : paiements à vérifier, retrait en lot.
- **Encaissé** : par mois, par formule, par moyen de paiement ; prépayé (packs non consommés).
- **Formules et tarifs** (sortis des Réglages).
- La fiche élève garde son résumé « Reste à payer », qui renvoie ici.

### Statistiques

Page entière : périodes, séances, heures, élèves, nouveaux, présence, remplissage, par formule, groupe, club, sport.

### Réglages (vraiment des réglages)

Profil et fiche enseignant · Mes clubs · Agenda et réservation (disponibilités, vacances, page publique, Google,
iCal, Calendly) · Notifications · Apparence · Compte et offre.

---

## 2. /Dojo terrain (téléphone)

### Barre du bas (4 onglets, sans « Plus »)

```
  Aujourd'hui   Planning   Élèves   Messages
```

En haut : choix du club, cloche, avatar (Réglages légers : apparence, notifications, compte).

### Aujourd'hui

- La séance en cours ou la prochaine en grand, **l'appel en un geste** : chaque élève, Présent / Absent.
- En dessous : les autres séances du jour.
- Sur chaque séance : **Reporter · Annuler · Écrire au groupe · Bilan**.
- « À faire » réduit : seulement ce qui se règle au téléphone (bilan rapide, vidéo, message).

### Planning

- Jour par défaut (on glisse d'un jour à l'autre), Semaine en grille (une colonne par jour, comme validé).
- **Toucher une séance** : panneau du bas avec l'appel et les actions Reporter, Annuler, Déplacer, Remplaçant.
- **Appui long sur une séance** : la déplacer.
- « + » : nouvelle séance (même formulaire simple, formule qui décompte le pack), créneau bloqué.

### Élèves

- Recherche en haut, liste dessous.
- Fiche : **le même bloc « Où il en est »** en tête, puis séances à venir et faites, puis Écrire / Appeler.
- Noter un paiement : oui (on te paie souvent sur place). Le reste de la gestion se fait sur ordinateur.

### Messages

Comme une messagerie de téléphone : liste, conversation, photo, vidéo.

### Ce qui reste sur ordinateur seulement

Statistiques, Argent complet, formules et tarifs, échelles, **création et réglages des groupes et des cycles**
(confirmé : pas au téléphone), page de réservation, imports, Mon tableau.

---

## 3. Ce qui disparaît

« Excusé » ; le minuteur ; « Bilans et paiements » (réparti entre À faire et Argent) ; « Aussi » et « Autres outils » du menu
Nouveau ; Historique et « Cours annulés » comme pages (filtres du Planning) ; le second formulaire de séance ; les
doublons de la fiche groupe ; le menu qui change selon la largeur ; le sélecteur de club en double.

## 4. Décisions de Baptiste (15/12)

- Tableau type Trello : gardé (pas encore utilisé).
- Minuteur : supprimé.
- Pas de création de groupe ni de cycle au téléphone.
- Appel : Présent / Absent seulement.
- /Dojo est le seul endroit où l'on **gère** l'enseignement (appel, groupes, annulations, bilans) : /Buvette affiche
  et permet de réserver, mais ne gère plus.
