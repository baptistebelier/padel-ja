# Refonte des 3 applis : synthèse de l'inventaire (15/12/2026)

Détail : [inventaire-dojo.md](inventaire-dojo.md), [inventaire-pista.md](inventaire-pista.md),
[inventaire-buvette.md](inventaire-buvette.md).

## Le diagnostic en une phrase

Les fonctions sont là et elles marchent, mais chaque appli est construite **par couches successives qui réécrivent les
précédentes** : /Dojo passe par 4 couches de retouches (refonte, ui2, sport, mobile), /Buvette redéfinit l'accueil
4 fois et l'école 6 fois, /Pista est un code à part avec 4 navigations superposées au téléphone. Résultat : doublons,
fonctions enfouies, renvois vers d'anciennes pages, et une navigation qui change selon l'écran.

## Les problèmes communs aux 3 applis

1. **Une même chose à plusieurs endroits** : l'argent à 5 endroits (/Dojo), l'écran TV à 6 entrées (/Pista), l'École à
   5 endroits et trois menus « Publier » (/Buvette).
2. **Les fonctions clés enfouies** : le pointage dans Convocations, la télécommande sans bouton dans le tournoi,
   l'administration du club derrière un ⚙ dans Moi, les formules et échelles dans Réglages.
3. **Une organisation qui change avec la taille de l'écran** au lieu de deux versions pensées chacune pour leur usage.
4. **Des étapes coupées** : le tirage en deux onglets, la clôture au début de la fiche, la programmation éclatée.
5. **Du code mort et des renvois vers d'anciennes pages**, qui embrouillent et ralentissent.
6. **Trois pages de connexion différentes** pour un seul compte /RAM.

## Ce qui doit être au plus près (tes usages)

### /Dojo

| Tâche | Appareil | Aujourd'hui | Cible |
|---|---|---|---|
| Voir ma journée | Téléphone | Accueil, cartes empilées | Écran d'ouverture |
| Faire l'appel | Téléphone | 0–1 geste, sans « Excusé » | 1 geste, avec Excusé, au même endroit |
| Reporter / annuler / déplacer une séance | Les deux | 3 gestes via « Modifier la séance » | Directement depuis le planning (appui, glisser) |
| « Où j'en suis » d'un élève (séances du mois, faites, réservées, restantes sur ce qui est payé, payé ou pas) | Ordinateur | Éparpillé entre Fiche, Séances et la carte Abonné | Un bloc en tête de la fiche qui répond d'un coup |
| Statistiques | Ordinateur | Intercalaire du Tableau de bord | Page à part entière |
| L'argent (à encaisser, payé, prépayé) | Ordinateur | 5 endroits | Un seul endroit, plus le résumé dans la fiche |

### /Pista

| Tâche | Appareil | Aujourd'hui | Cible |
|---|---|---|---|
| Tirage au sort | Les deux | 2 onglets liés à Convocations | Une étape claire, convocations avant ou après |
| Convocations et leurs exports | Ordinateur | 8 boutons en vrac, exports à 2 endroits | Une page, envoi et exports regroupés |
| Pointer les joueurs à l'arrivée | Téléphone | Caché dans Convocations, parfois absent | Toujours là le jour J, en 1 geste |
| Liste des joueurs | Les deux | Inscriptions | Inchangé, mais plus lisible |
| TV + télécommande | Téléphone | Télécommande seulement depuis l'accueil, incomplète | Mode « direct » au téléphone : télécommande, scores, programmation |
| Saisir un score au bord du terrain | Téléphone | 5–6 gestes | 2 gestes |
| Consulter la programmation | Téléphone | Onglet 6 via le sélecteur d'étape | Dans le mode direct |
| Modifier la programmation en temps réel | Ordinateur / iPad | Ordre, agenda, alertes, repos éclatés | Un seul écran de pilotage : terrains, file d'attente, alertes, repos |

### /Buvette

Pas d'usage de terrain (il faut un club). Proposition à valider, inspirée des grands réseaux sociaux sur téléphone et
des liens avec /Pista et /Dojo. Priorités tirées du code : une seule entrée École, une seule entrée Tournois, un seul
« Publier », une administration du club à part entière.

## Prochaines étapes

1. **Plan de chaque appli** (menus, pages, contenu de chaque page) : /Dojo ordinateur et téléphone, /Pista ordinateur
   et téléphone (mode direct), /Buvette téléphone puis ordinateur, pages publiques.
2. **Maquettes de structure en gris dans Figma**, écran par écran, à valider.
3. **Design system commun** (couleurs, espacements, typographie, mouvements, composants).
4. **Maquettes finales**, puis **code**, une appli à la fois, à côté des applis actuelles. Le serveur et Supabase restent.
