# Plan de /Pista (15/12/2026, questions tranchées par Baptiste)

Deux applis pensées chacune pour son usage, sur le même serveur et le même design system :
- **/Pista bureau** (ordinateur, iPad) : préparer le tournoi, le tirage et les convocations, et **piloter la
  programmation en temps réel**.
- **/Pista direct** (téléphone) : le jour J au bord des terrains. Saisir les scores, consulter la programmation,
  pointer les arrivées, piloter la TV.

Règles communes avec /Dojo : un seul endroit par chose, une seule action principale par écran, agir sur place,
« Annuler » 5 s partout.

---

## 1. /Pista bureau

### Menu principal (barre latérale)

```
  Accueil
  Tournois
  Calendrier
  Joueurs
  Championnats
  Statistiques
  ─────────
  Réglages      (profil, mes modèles, préférences reprises dans chaque tournoi, apparence)
  Admin         (administrateurs seulement)
```

- **Accueil** : le tournoi en cours en grand (terrains, matchs restants, bouton « Piloter »), puis les prochains
  tournois, puis les raccourcis (nouveau tournoi, importer).
- **« En cours »** n'est plus un onglet : c'est la carte en tête de l'Accueil. Une seule définition : tirage fait et
  matchs restants.
- **Modèles** : un seul endroit, Réglages › Mes modèles (on les choisit à la création et dans la fiche).

### Le tournoi : 5 étapes au lieu de 9 onglets

L'en-tête du tournoi montre où on en est et **une seule action principale**, qui change selon le moment :

```
 Open /RAM Padel · P250 · sam. 19 déc        ● Préparation ─ Tirage ─ Jour J ─ Résultats
 [Écran TV ▾] [Télécommande (QR)] [Documents]                        [ Action principale ]
```

| Étape | Contenu | Action principale |
|---|---|---|
| **1. Préparer** | Fiche (infos, formule, formats et durées, terrains), alertes FFT affichées à côté du champ concerné, inscriptions (saisie rapide, coller une liste, retenues / attente / forfaits, fiches joueurs). Habillage TV, partenaires et adjoints dans « Réglages du tournoi » (panneau latéral). | « Passer au tirage » |
| **2. Convocations puis tirage** | **Une seule page, dans cet ordre fixe** (Baptiste convoque toujours avant le tirage) : *Convocations* (horaires, rotation ou 1er tour, envoi Gmail / SMS / appel, suivi envoyée / acceptée), puis *Tirage* (têtes de série, cartes réelles ou ordinateur, afficher à la TV). Le pointage du jour J part de ces convocations. | « Envoyer les convocations » puis « Lancer le tirage » |
| **3. Jour J : piloter** | **Un seul écran de pilotage** (détail ci-dessous). | « Programmation automatique » (avant le 1er match) puis aucune |
| **4. Tableaux et résultats** | Poules, qualifs, tableau final, matchs de classement, classement final et points FFT (noms corrigés). | « Clôturer le tournoi » |
| **5. Diffusion** | Écran TV (10 vues, rotation, message), **relier une TV par QR en premier**, overlay pour le stream, code PIN et QR de la télécommande, **QR de la page publique du tournoi** (sans compte, tableaux et résultats en direct). | « Ouvrir l'écran TV » |

**Documents** (bouton de l'en-tête, une seule fenêtre) : convocations (PDF, image, story), **feuille de pointage**,
tableaux, poules, programmation, résultats, classement, inscrits, exports tableur, fichier du tournoi.

**Statistiques du tournoi** (fin estimée, retard, rythme, durées réelles) : dans l'écran de pilotage, pas dans un
onglet à part. Les durées réelles servent directement à la programmation.

### L'écran de pilotage (ordinateur et iPad)

```
┌ Terrains en direct ──────────────────────────────────────────────────────┐
│ T1 M12 4/6 3/2 ▶  │ T2 M13 en attente [Lancer] │ T3 libre │ T4 M14 ...  │
├ Programmation (glisser-déposer) ────────────────────┬ À côté ────────────┤
│ 9 h    T1 M1 ✓   T2 M2 ✓   T3 M3 ✓   T4 M4 ✓        │ [À suivre]        │
│ 9 h 35 T1 M5 ✓   T2 M6 ✓   ...                       │ [Repos]           │
│ 10 h 10 T1 M9 ●  T2 M10    ...                       │ [Alertes (3)]     │
│ ...                                                  │ [Pointage 18/24]  │
│                                                      │ [Fin estimée 19h] │
└──────────────────────────────────────────────────────┴───────────────────┘
```

- **En haut** : les terrains en direct. Un clic sur un match = saisir le score (panneau), le lancer, changer son
  terrain ou son format.
- **Au centre** : l'agenda des terrains, glisser-déposer à la souris ou au doigt sur iPad (sans appui long), avec
  l'ordre des matchs intégré, « Vider les non commencés » dans le « … » de l'agenda.
- **À droite**, des onglets : *À suivre*, *Repos* (jauges), *Alertes* (toutes, sans limite à 6), *Pointage*
  (arrivées, par paire et par joueur), *Rythme* (fin estimée, retard, durées réelles).
- Raccourcis clavier recalés sur les nouvelles étapes.

---

## 2. /Pista direct (téléphone)

On choisit le tournoi en haut (le tournoi en cours est ouvert d'office). La barre du bas :

```
  Terrains   Programme   Pointage   TV
```

| Onglet | Contenu |
|---|---|
| **Terrains** | Une carte par terrain avec le match en cours. **Toucher la carte = saisir le score** (2 gestes au total) : gros boutons +1 jeu / +1 set ou saisie des sets, abandon, forfait, Valider. Lancer le match suivant depuis la carte. Point par point dans un second niveau. |
| **Programme** | La programmation par terrain et par heure, « à suivre » mis en avant. **Déplacer un match d'urgence** : toucher le match, puis « Changer de terrain / d'heure », « Avancer / Reculer », « Échanger avec… » (avec Annuler 5 s). La programmation automatique et les gros remaniements restent sur ordinateur et iPad. |
| **Pointage** | La liste des paires de la journée par heure de convocation : un toucher par joueur arrivé. Compteur « 18 / 24 arrivés ». |
| **TV** | La télécommande complète : vue affichée, rotation, message défilant, tirage au sort en direct, relier une TV par QR. Remplace la page télécommande séparée, mais reste ouvrable seule par lien + code PIN pour un adjoint. |

En dehors d'un tournoi, l'appli téléphone montre : tournois en cours et à venir, joueurs (recherche, fiche), et un
accès « Préparer sur ordinateur ». La création et la configuration d'un tournoi restent sur ordinateur (à confirmer :
la saisie rapide des inscriptions au téléphone peut rester).

---

## 3. Ce qui disparaît

Les 9 onglets numérotés ; le sélecteur « Étape N sur 9 » et les 4 navigations du téléphone ; « Convocations = étape 1
du tirage » ; le pointage caché ; les 6 entrées de l'écran TV ; la télécommande incomplète ; la clôture au début de la
fiche ; les préférences en double ; les modèles à 4 endroits ; « Joueurs démo » et « joueurs fictifs » en double
(un seul « Simulation ») ; « Importer » au double sens ; les 3 sens de « Statistiques » ; les 4 définitions de
« En cours ».

## 4. Trois types d'événements

| Type | Organisation |
|---|---|
| **Tournoi homologué** (FFT, y compris le **tournoi interne**, qui est homologué) | Les 5 étapes complètes, vrais tableaux conformes aux règles FFT. Le tournoi interne ajoute seulement son calendrier sur plusieurs semaines et la saisie / confirmation des scores par les joueurs. |
| **Animation** (americano, mexicano, par équipes, montée-descente) | Version simple en 3 étapes : Joueurs › Jouer (manches, terrains, scores, y compris par les joueurs) › Classement. Pas de convocations ni de règles FFT. |
| **Championnat par équipes** | Géré **seulement dans /Pista** (page Championnats) : règlement, équipes, rencontres, compositions, convocations, résultats. /Buvette ne fait qu'afficher et permettre aux joueurs de répondre à leur convocation. |

## 5. Décisions de Baptiste (15/12)

- Convocations toujours avant le tirage : ordre fixe.
- Déplacer un match d'urgence au téléphone : oui.
- Animations : version plus simple. Tournoi interne : homologué, étapes complètes.
- Championnats par équipes : gérés dans /Pista seulement.
