# Les 30 règles d'interface et d'architecture (audit du 14/12/2026, versionné le 15/12 pour la refonte)

**Décisions de Baptiste qui priment sur le texte de l'audit :**
- **Ombres** : boîtes principales et boutons principaux en néo-brutaliste (ombre dure, contour de la même couleur). Toutes les autres cartes : règle 29 (trois couches : ombre ambiante douce, ombre de contact serrée, reflet de bord ; en nuit, élévation par la clarté).
- **Onglets** : la règle 24 (onglets « dossier », coins inversés à la base) remplace l'ancien coin anguleux du premier intercalaire.
- **Citron de /Dojo** : 60/30/10, l'accent est réservé aux actions et à l'état actif.
- **Unités** : textes en rem, boutons calculés (em), grille de 4 / 8 / 16 / 24 / 32 / 48, cibles tactiles de 44 px (règles 1, 9, 10, 16).

---


Audit du 14/12/2026, **phase 1 : constat seulement, aucun code modifié**.

**Méthode**
- **Lecture du code :** feuilles CSS, scripts `club/app`, `club/ui`, `club/coach`, `public/js`, pages `public/*.html`, serveur, `render.yaml` et workflow GitHub.
- **Mesures dans le navigateur à 360 × 780 px :** /Dojo (Aujourd'hui, Planning, Élèves), /Buvette (démo : Accueil, Publier), /Pista (démo : tournoi en cours, Inscriptions).
- **Métriques Render :** dernières 24 h.

**Statuts :** ✅ conforme · ⚠️ partiel · ❌ non conforme · ➖ sans objet.
**Gravité :** C critique · M majeur · m mineur.
**Effort :** S, M ou L.

---

## 0. Les trois applications

| | /Buvette (club) | /Dojo (coach) | /Pista (juge-arbitre) |
|---|---|---|---|
| Code | `club/index.html`, `club/app/*`, `club/ui/*` | `club/coach.html`, `club/coach/*` + `club/app`, `club/ui` partagés | `public/*.html`, `public/js/*` |
| Pile technique | Scripts classiques sans framework, un seul fichier réuni au build (esbuild), service worker `club/sw.js` | Pareil, même code de base que /Buvette | Pages HTML séparées (rechargées à chaque navigation), scripts sans framework |
| Styles et jetons | `ds.css` (jetons et socle `r-*`), `club.css`, `composants.css`, `buvette-sport.css` | `ds.css`, `dojo.css`, `dojo-ui2.css`, `composants.css`, `dojo-sport.css` | `ds.css`, `pista.css`, `composants.css`, `ko.css`, `pista-sport.css` |
| Plateformes | Web (PWA), téléphone d'abord ; seule appli prévue pour les stores | Web, ordinateur et iPad d'abord, téléphone aussi | Web, ordinateur et iPad d'abord, téléphone aussi |
| Serveur | Un seul `server.js` Node 20 sans dépendance npm, sur Render (plan Starter, Francfort, **1 instance**), base Supabase (via son API HTTP) | idem | idem |

Comme les trois applis partagent le même serveur, les règles 6 et 7 sont évaluées une seule fois pour les trois.

---

## 1. Synthèse

Les nombres entre parenthèses donnent les écarts (C / M / m).

| Règle | /Buvette | /Dojo | /Pista |
|---|---|---|---|
| 1. Padding des boutons calculé | ❌ (0/2/0) | ❌ (0/2/0) | ❌ (0/2/0) |
| 2. 13 micro-animations | ⚠️ (0/3/4) | ⚠️ (0/3/4) | ⚠️ (0/4/3) |
| 3. Réglages et menus lisibles | ⚠️ (0/1/4) | ⚠️ (0/1/1) | ⚠️ (0/1/2) |
| 4. Les 7 états | ⚠️ (1/2/2) | ⚠️ (1/2/2) | ⚠️ (0/2/3) |
| 5. Formulaires mobiles | ⚠️ (0/2/3) | ⚠️ (0/2/2) | ⚠️ (0/2/2) |
| 6. Mise à jour sans coupure | ⚠️ (0/2/2), commun | ⚠️ commun | ⚠️ commun |
| 7. Tenue de la charge | ⚠️ (0/1/2), commun | ⚠️ commun | ⚠️ commun |
| 8. 11 micro-interactions | ⚠️ (0/0/6) | ⚠️ (0/0/6) | ❌ (0/0/7) |
| 9. Zones tactiles | ⚠️ (0/1/2) | ⚠️ (0/1/2) | ⚠️ (0/1/2) |
| 10. Grille de 8 | ❌ (0/1/1) | ❌ (0/1/1) | ❌ (0/1/1) |
| **11. Limite de débit** | ⚠️ (0/3/2), commun | ⚠️ commun | ⚠️ commun |
| **12. Qualité du mouvement** | ⚠️ (0/0/3) | ⚠️ (0/0/3) | ⚠️ (0/0/3) |
| **13. Observabilité, architecture** | ⚠️ (0/2/2), commun | ⚠️ commun | ⚠️ commun |
| **14. Retour immédiat, double clic** | ⚠️ (0/2/2) | ⚠️ (0/2/1) | ⚠️ (0/2/1) |
| **15. Courbes et durées** | ⚠️ (0/0/2) | ⚠️ (0/0/2) | ⚠️ (0/0/2) |
| **16. Bonne unité au bon endroit** | ⚠️ (0/1/0) | ⚠️ (0/1/0) | ⚠️ (0/1/0) |
| **17. Coins squircle** | ⚠️ (0/1/1) | ⚠️ (0/2/1) | ⚠️ (0/0/2) |
| **18. Toasts** | ⚠️ (0/1/2) | ⚠️ (0/1/2) | ❌ (0/1/3) |
| **19. Rien ne bouge sous le pointeur** | ❌ (0/1/1) | ❌ (0/1/1) | ⚠️ (0/1/1) |
| **20. Icônes alignées par le calcul** | ⚠️ (0/0/1) | ⚠️ (0/0/2) | ✅ |
| **21. Chiffres qui roulent** | ❌ (0/0/2) | ❌ (0/0/1) | ❌ (0/0/2) |
| **22. Motifs de fond** | ⚠️ (0/0/1) | ⚠️ (0/1/0) | ⚠️ (0/0/2) |
| **23. Zones mortes entre liens** | ⚠️ (0/0/1) | ⚠️ (0/0/1) | ⚠️ (0/0/1) |
| **24. Onglets dossier** | ⚠️ (0/1/0) | ⚠️ (0/0/1) | ⚠️ (0/0/1) |
| **25 / 28. Rayons concentriques** | ⚠️ (0/0/2) | ⚠️ (0/0/2) | ⚠️ (0/0/2) |
| **26. Pilules : padding optique** | ⚠️ (0/0/1) | ⚠️ (0/0/1) | ⚠️ (0/0/1) |
| **27. Coque stable** | ✅ | ✅ | ❌ (0/1/0) |
| **29. Profondeur, élévation, couleur** | ⚠️ (0/1/1) | ⚠️ (0/1/0) | ⚠️ (0/1/1) |
| **30. Vitesse (31 correctifs)** | ⚠️ (0/2/3) | ⚠️ (0/2/3) | ⚠️ (0/1/2) |

**En une phrase :**
- **Bien en place :** le socle visuel, les animations « marquantes » (pastille à ressort, appui qui rebondit, confettis, tirer pour actualiser) et la réduction des animations.
- **Ce qui manque surtout :**
  - le calcul des espacements (tout est en px, hors grille) ;
  - la lisibilité quand on agrandit le texte (polices en px) ;
  - les états d'erreur, hors ligne et squelette de /Buvette et /Dojo ;
  - les erreurs de formulaire, qui partent en toast au lieu de rester sous le champ.

---

## 2. Détail par règle

Le détail est groupé par règle, puis par appli, parce que la plupart des écarts viennent du socle commun. Une correction faite une fois y vaut souvent pour deux ou trois applis.

### Règle 1 — Padding des boutons

**Constat commun ❌.** Aucune feuille n'utilise `em`, `lh` ni `cap` pour les boutons, et aucune marge d'icône n'est calculée : l'icône est collée par `gap: 8px`. La hauteur est tenue par un `min-height` en px.

**1a. Paddings en px, partout — M, effort M**

| Appli | Règle | Valeurs |
|---|---|---|
| Socle | `club/ds.css:197` `.r-btn` | 12px 20px |
| Socle | `club/ds.css:208` `.r-btn--sm` | 8px 14px |
| /Buvette | `club/club.css:325` `.btn` | 10px 16px, police 17 px |
| /Buvette | `club/club.css:327` `.btn.sm` | 8px 12px |
| /Buvette | `buvette-sport.css:35-36` | hauteurs 44 / 40 px |
| /Dojo | `club/dojo.css:334` `.btn` | 10px 16px |
| /Dojo | `composants.css:89` `.btn.sm` | 6px 12px |
| /Dojo | `dojo-ui2.css:152` `.u2apf .btn` | 4px 12px |
| /Pista | `public/css/pista.css:107-108` (tout `button`) | 8px 14px |
| /Pista | `pista.css:124` `.sm` | 4px 10px |
| /Pista | `pista.css:127` `.btn` | 12px 20px |
| /Pista | `pista.css:131-133` `.pt` | 12px 16px |

- **Mesuré à 360 px :**
  - /Buvette `.btn.sm` : 8 / 12 px à 15 px de police, pour 42 px de haut.
  - /Dojo `.btn.sm` (carte du jour) : 4 / 12 px à 14 px de police, pour 36 px de haut.
  - /Pista bouton « ghost » : 8 / 14 px à 15 px de police, pour 40 px de haut.
- **Calcul de la règle :** `padding-inline = padding-block + (1lh − 1cap)/2`.
  - Pour `.r-btn`, cela donne environ 15 px au lieu de 20 px. Les boutons de /Pista sont donc trop larges d'environ 5 px de chaque côté.
  - Pour `.btn.sm` de /Dojo, environ 9 px au lieu de 12 px.
  - Pour `.btn` de /Buvette, 16 px tombe juste, mais par hasard.

**1b. Polices en px : les boutons ne suivent pas une taille de texte agrandie — M, effort M**
- **Mesure sur /Pista :** racine passée à 125 %, les boutons restent à 15 px de police et à la même hauteur (48 / 44 / 64 / 44 px avant et après).
- **Décompte des `font-size` :**
  - `ds.css` : 15 en px, 0 en rem ;
  - `club.css` : 245 en px ;
  - `dojo-sport.css` : 24 en px ;
  - `pista-sport.css` : 13 en px.
- **Conséquence :** le réglage « taille du texte » du navigateur ou du système n'a aucun effet. Seul le zoom marche, et il n'est heureusement pas bloqué.
- Le padding en `em` exigé par la règle ne servira à rien tant que la police reste en px. Les deux corrections vont ensemble.

**Correction recommandée (une fois dans `ds.css`) :**
```css
--btn-pb: .6em;
padding-block: var(--btn-pb);
padding-inline: calc(var(--btn-pb) + (1lh - 1cap) / 2);
/* icône en tête */
> svg:first-child { margin-inline-start: calc(var(--btn-pb) - (var(--btn-pb) + (1lh - 1cap) / 2)); }
```
- Garder `min-height: 44px` comme plancher tactile.
- Prévoir un repli en px pour les navigateurs sans `lh`/`cap` (Safari < 16.4).
- Passer ensuite les polices des boutons en `rem`.
- Retirer les surcharges de `club.css`, `dojo.css` et `pista.css`.

### Règle 2 — 13 micro-animations

| # | Animation | B | D | P | Preuve |
|---|---|---|---|---|---|
| 1 | Bouton pressé qui rétrécit puis rebondit | ✅ | ✅ | ⚠️ | B/D : `club/app/12-finitions.js:90-108` + `club.css:1756` (scale .93), retour en ressort (`club.css:61`). P : décalage 2 px sans rebond (`pista.css:111,117`) |
| 2 | Indicateur d'onglet qui glisse | ⚠️ | ⚠️ | ⚠️ | Barre du bas ✅ (vrai ressort, `8-demarrage.js:102-248`, `rail.js:146-213`). Intercalaires et segments du haut ❌ : changement sec (`ds.css:633-637`, `composants.css:205-245`) |
| 3 | Compteur qui défile | ❌ | ❌ | ❌ | Badges `.cnt` sans transition (`club.css:785`). Seul l'écran TV a un `.bump` |
| 4 | Carte qui s'étend depuis sa place | ❌ | ❌ | ❌ | Les fiches s'ouvrent en feuille venue du bas ; ni FLIP ni `interpolate-size` |
| 5 | Bouton aimanté (ordinateur) | ❌ | ❌ | ❌ | Rien ne suit la souris |
| 6 | Halo sous le curseur (ordinateur) | ❌ | ❌ | ❌ | idem |
| 7 | Icône qui se transforme | ⚠️ | ⚠️ | ⚠️ | Cloche qui s'agite, like qui fait un pop ; mais l'étoile favori change d'un coup (`club.css:550`). Pas de menu → croix |
| 8 | Bouton qui se déplie au survol | ❌ | ❌ | ❌ | `.seg.ico` ne se déplie qu'une fois sélectionné |
| 9 | Transition d'écran selon le sens | ⚠️ | ⚠️ | ❌ | B/D : glissement gauche/droite entre rubriques au téléphone (`1-affichage.js:307-314`). Sous-pages et ordinateur sans transition. P : `@view-transition { navigation: none }` (`pista-sport.css:322`) |
| 10 | Tri de liste animé | ❌ | ❌ | ❌ | Tout passe par `render()`, sans FLIP |
| 11 | Glisser-déposer qui écarte les autres | ➖ | ⚠️ | ➖ | Seul le tableau /Dojo a du glisser-déposer : la carte suit le doigt, mais les voisines sautent (`club/coach/11-tableau.js:360-418`, `render(true)` l.471) |
| 12 | Animations interruptibles | ⚠️ | ⚠️ | ⚠️ | Seule la pastille repart de sa vitesse ; le reste relance des images clés |
| 13 | Suppression animée + annulation qui fait revenir | ⚠️ | ⚠️ | ❌ | B : toast « Annuler » 5 s (`1-affichage.js:340-361`) mais disparition et retour secs. D : `display:none` (`dojo-sport.css:184`). P : 23 `confirm()` natifs (`public/js/editor.js`) |

**Écarts classés :**

| Écart | Applis | Gravité | Effort |
|---|---|---|---|
| Fermeture des feuilles au téléphone sèche (`closeSheet()` fait un `remove()` immédiat, `1-affichage.js:372-382`) | B, D | M | S |
| Intercalaires et segments sans indicateur glissant | B, D, P | M | M |
| Suppression et annulation sans animation | B, D | M | M |
| `confirm()` natifs pour les destructions | P | M | M |
| Pages sans transition (View Transitions coupées) | P | M | M |
| Compteurs, étoile et cases à cocher qui changent d'un coup | B, D, P | m | S |
| Kanban : les voisines sautent | D | m | M |
| Aimant, halo et dépliement au survol (ordinateur) | B, D, P | m | M |

**Ce qui est déjà conforme :**
- `prefers-reduced-motion` est géré globalement dans B et D (`club.css:1803`, `dojo.css:2109`) et par le JS (`fxCalm`, `tabCalme`, `15-pile.js`).
- P ne le gère que règle par règle : le toast (`pista.css:264`) et le menu (`pista.css:877`) ne sont pas couverts. Écart m, effort S.

### Règle 3 — Réglages et menus

**/Buvette ⚠️**
- **Ce qui va :** sections titrées (`club/ui/6-profil.js:161-191`), chevrons seulement sur les lignes qui ouvrent un écran (`24-interface.js:829,837`), vraies bascules `role=switch`.
- **Écarts :**
  - **M / S** — « Supprimer mon compte » (`6-profil.js:214`) ouvre en fait « Quitter le club » (`ram-sync.js:2309-2313`). Le libellé ne dit pas ce qui se passe.
  - **m / S** — Cette action est rangée avec « Aide » et « Conditions », au-dessus de « Se déconnecter » (`24-interface.js:856`). Il faut un bloc rouge isolé, en dernier.
  - **m / S** — « Notifications sur ce téléphone » montre un bouton « Activer » sans l'état actuel (`6-profil.js:191`).
  - **m / S** — La suppression d'une discussion est une icône de corbeille seule, ni rouge ni isolée (`14-discussions.js:331`).
  - **m / S** — « Supprimer le compte de [enfant] » est rouge et en bas, mais sans séparation (`6-profil.js:258`).

**/Dojo ⚠️**
- **Ce qui va :** cartes de Réglages titrées (`club/coach/2-ecrans.js:1655-1680`). « Supprimer le groupe » est un modèle à suivre : rouge, en bas, sans flèche, avec une confirmation détaillée (`8-ui2.js:1118,1142`).
- **Écarts :**
  - **M / M** — Aucune suppression du compte ; « Se déconnecter » est au même rang que « Aide » (`2-ecrans.js:1679`).
  - **m / S** — Dans le menu « Plus », « Mode jour / nuit » n'affiche pas la valeur actuelle (`14-mobile.js:52`).

**/Pista ⚠️**
- **Ce qui va :** sections du profil titrées (`public/profil.html:32-122`) ; « Mode nuit » en bascule.
- **Écarts :**
  - **M / M** — Aucune suppression du compte.
  - **m / S** — Chevron sur « Se déconnecter » dans la feuille du compte (`public/js/rail.js:298`).
  - **m / S** — « Se déconnecter » en bouton rouge en haut du profil (`profil.html:28`), alors que l'action n'est pas destructrice.

### Règle 4 — Les 7 états

**Points communs aux trois applis**
- **Vide sans action :** le composant `empty()` (`club/ui/1-briques.js:105`), avec la mascotte Kō, n'a pas de paramètre d'action.
- **Pas de squelette :** aucun dans les trois applis. Le chargement est un texte ou une toupie.
- **Erreurs en toast :** 11 `toast(x.message)` dans `ram-sync.js`, 5 dans `11-tournois.js`, 3 dans `16-suivi.js`.

**Couverture des états par écran**

| Écran | Vide | Chargement | Erreur | Succès | Désactivé | Hors ligne | Squelette |
|---|---|---|---|---|---|---|---|
| B Mur, Agenda, Jouer, Club | ⚠️ sans action | ❌ | ❌ | ✅ toast | ⚠️ | ❌ | ❌ |
| B Messages | ⚠️ | ⚠️ | ⚠️ | ✅ | ? | ❌ | ❌ |
| B Réservation | ✅ | ✅ texte | ⚠️ sans Réessayer | ✅ | ✅ | ❌ | ❌ |
| D Aujourd'hui, Planning, Élèves | ⚠️ | ❌ | ❌ | ✅ | ? | ❌ | ❌ |
| D Groupes | ✅ avec bouton | ❌ | ❌ | ✅ | – | ❌ | ❌ |
| D Messages | ⚠️ | ❌ | ❌ envoi sans retour (`8-ui2.js:491-503`) | – | ✅ raison donnée | ❌ | ❌ |
| D Réservation publique (`public/reserver.html`) | ✅ | ✅ | ✅ `role=alert` (`:755`) | ✅ | ✅ | ❌ | ❌ |
| P Tableau de bord | ✅ avec action | ✅ | ✅ + Réessayer (`donnees.js:153-160`) | ✅ | – | ✅ copie + « Réessayer » (`donnees.js:162-170`) | ❌ |
| P Tournoi en cours | ✅ (Kō) | ? | ✅ | ✅ | ? | ✅ pastille + file d'attente (`client.js:24-96`) | ❌ |
| P Tournois, Joueurs | ✅ | ✅ | ⚠️ `alert()`, fetch sans catch (`joueurs.html:83-84`, `app.html:106-107`) | ✅ | – | ✅ | ❌ |
| P Création de tournoi | ⚠️ | ❌ | ❌ | ✅ | ⚠️ « Continuer » grisé sans raison (`creation.js:36`) | – | ❌ |

**Écarts classés**

| Écart | Applis | Gravité | Effort |
|---|---|---|---|
| **Hors ligne à l'ouverture** (détail ci-dessous) | B, D | **C** | L |
| Échecs de synchro silencieux (`console.warn` seulement, `ram-sync.js:1061`) | B, D | M | M |
| Modèles qui ne se chargent pas présentés comme « Vous n'avez pas encore de modèle » (`creation.js:88-89`) | P | M | S |
| Création de tournoi sans `catch` réseau ni chargement (`creation.js:51`) | P | M | S |
| Boutons grisés sans raison affichée (`17-promo.js:28`, `coach/5-formules.js:518,593`, `coach/6-groupes.js:34,571`, `coach/10-annules.js:28`) | B, D | m | S |
| `alert()` et `confirm()` natifs (`dashboard.html:90,92`, `joueurs.html:84,118`, `app.html:106-107`, `statistiques.html:86`) | P | m | M |
| Page non mise en cache : texte brut « Hors ligne » (`public/js/sw.js:19`) | P | m | S |
| Connexion : bouton jamais bloqué pendant l'envoi, fetch sans catch, coupure réseau muette (`club/connexion.html:90`, `public/auth.html:71`) | B, D, P | m | S |
| Vide sans action et squelettes absents | B, D, P | m | M |

**Détail de l'écart critique (hors ligne à l'ouverture)** — vérifié dans le code :
- `ram-sync.js:2762` appelle `/api/me` ; s'il échoue, l'appli passe à `R.user = null` (l. 2779).
- La copie IndexedDB du club n'est donc jamais ouverte.
- `club/sw.js:156` ne met jamais `/api/` en cache.
- Aucun écouteur `online`/`offline`.
- **Résultat :** un adhérent sans réseau au club voit un écran de connexion au lieu de ses données.
- **Correction :** porter le modèle de /Pista (`public/js/donnees.js`) : garder le dernier compte connu, ouvrir la copie, afficher un bandeau « Hors ligne · Réessayer ».

### Règle 5 — Formulaires mobiles

**/Buvette ⚠️**
- **Ce qui va :**
  - Labels visibles partout via les helpers `F/O/T/Sel/Dt` (`club/app/4-formulaires.js:4-15`).
  - Police des champs forcée à 16 px (`club.css:20`).
  - Choix en tuiles de 48 px (`club.css:479-481`).
- **Écarts :**
  - **M / M — Date de naissance en `input type=date`.** Profil `e-bd` et enfant `k-bd` (`5-actions.js:1342,1348`). Pas de saisie JJ/MM/AAAA, pas d'âge affiché. Défaut à `isoIn(7)` si la date est vide : une naissance dans 7 jours.
  - **M / M — Erreurs en toast.** Exemples : `7-enregistrement.js:80-81,110`, `16-suivi.js:264`, code club erroné (`ram-sync.js:2470`). Le composant `.r-field__err` existe (`ds.css:248`) mais n'est utilisé nulle part.
  - **m / S** — Homme/Femme et Fille/Garçon en `<select>` au lieu de segments.
  - **m / M** — Bouton principal non épinglé dans les feuilles longues (publication).
  - **m / S** — `#err` de la connexion sans `role=alert` (`connexion.html:36`).

**/Dojo ⚠️**
- **Ce qui va :** labels visibles ; `inputmode` numérique posé ; police à 16 px forcée (`dojo.css:20`).
- **Écarts :**
  - **M / S — Page publique de réservation** (`public/reserver.html:238-240`) : champs à **15 px** (zoom automatique sur iPhone), 38 px de haut, labels à 11 px. Vérifié.
  - **M / M — Erreurs en toast** (`coach/3-actions.js:927`, 22 `return toast(` dans `coach/6-groupes.js`).
  - **m / S** — Padel/Tennis et Droitier/Gaucher en `<select>` (`3-actions.js:209,217`).
  - **m / M** — Pas de bouton épinglé dans les feuilles.
  - **Date de naissance ➖ :** aucun champ de ce type dans /Dojo.

**/Pista ⚠️**
- **Ce qui va :**
  - Labels englobants dans le profil et la connexion.
  - Police à 16 px au téléphone (`pista.css:874`) : mesuré, les 16 champs de l'inscription sont à 16 px et 48 px de haut.
  - Barre d'actions épinglée dans les préférences (`pista.css:508`).
- **Écarts :**
  - **M / S — Inscription de paires : champs avec placeholder seul**, sans label (`public/editor.html:237-242` : NOM, Prénom, Téléphone, E-mail). Vérifié : le libellé disparaît dès qu'on tape. Le `datetime-local` n'a aucun label (`:245`).
  - **M / S — Création de tournoi :** pas d'état de chargement ni de `catch` (`creation.js:51`).
  - **m / S** — `.copy input` à 15 px (`site.css:156`).
  - **m / S** — `#err` de la connexion sans `role=alert` (`auth.html:36`).

### Règle 6 — Mettre à jour sans couper le service (commune aux trois)

Sources : réglages du service Render, `render.yaml`, `.github/workflows/tests.yml`, `server.js`.

**Ce qui va :**
- Render lance la nouvelle version et attend son health check avant de basculer le trafic : déploiement sans coupure en mode « bleu-vert ».
- Les tests unitaires bloquent la mise en ligne (`buildCommand: npm test`).
- Les migrations de données sont idempotentes et notées une fois faites (`Migrations.run`, `server.js:2348`).
- Les fichiers SQL n'ajoutent que des objets ; seuls des triggers sont recréés (`supabase-coach.sql:224-227`).
- Rollback possible en un clic depuis Render, vers une version précédente.

**Écarts :**

| Écart | Gravité | Effort | Correction |
|---|---|---|---|
| Les tests d'écran (Playwright, GitHub Actions) tournent **en parallèle** de la mise en ligne : Render déploie à chaque commit (`autoDeployTrigger: commit`) sans attendre la CI | M | S | Passer le déclencheur en « après succès des vérifications » (`checksPass`) |
| Pas de surveillance après mise en ligne : pas de suivi d'erreurs, pas de handler `uncaughtException`/`unhandledRejection`, alertes Render par défaut (`notifyOnFail: default`) | M | M | Une route `/api/sante`, une alerte e-mail Render en cas d'échec, un relevé des 5xx (1 seul 500 en 24 h aujourd'hui) |
| Health check sur `/` (page statique) : la nouvelle version peut être déclarée saine alors que Supabase ne répond pas | m | S | `healthCheckPath: /api/sante`, qui interroge Supabase avec un délai court |
| Pas de vidange des connexions : à `SIGTERM`, le serveur enregistre les tournois ouverts puis fait `process.exit(0)` aussitôt (`server.js:2358-2361`). Les connexions en direct (SSE) sont coupées net | m | S | `server.close()` puis attente courte avant de quitter. Les clients /Pista se reconnectent déjà avec une file d'attente |
| Pendant le chevauchement de deux versions, chacune garde ses tournois ouverts en mémoire (`rooms`, `server.js:362`) ; l'ancienne réenregistre son état en s'arrêtant | ? | – | **À vérifier** : un tournoi modifié pendant le basculement peut-il perdre une écriture ? |
| Rollback jamais essayé | m | S | Un essai à blanc documenté dans `GUIDE-MISE-EN-LIGNE.md` |

### Règle 7 — Tenue de la charge (commune, proportionnée au trafic réel)

**Trafic mesuré sur Render (24 h) :** environ 4 000 requêtes, mémoire de 146 à 175 Mo sur 512 Mo, processeur proche de 0. Les 1 651 réponses 404 entre 2 h et 8 h ressemblent à un robot qui balaie le site.

**Ce qui va :**
- **Base :** passage par l'API HTTP de Supabase. Le pool de connexions est géré par Supabase : pas de risque d'épuiser les connexions depuis Node.
- **Cache :** caches en mémoire adaptés au trafic (compte 20 s `server.js:340`, classements 10 min `:739`, statistiques `:852`).
- **Fichiers statiques :** compression brotli/gzip (`lib/compress.js`), noms à empreinte gardés un an (`immutable`, `server.js:222`), service worker côté client. Sans CDN, mais largement suffisant à ce trafic.
- **Charge :** un test de charge existe (`charge/charge-http.js`, jusqu'à 2 000 téléphones).

**Écarts :**

| Écart | Gravité | Effort | Correction |
|---|---|---|---|
| **Pas de délai sur les appels à Supabase** (`lib/store.js:161,171`). Si Supabase ralentit, chaque requête attend sans fin et le serveur se bloque | M | S | `AbortSignal.timeout(8000)`, déjà utilisé pour le mail et l'agenda |
| **État en mémoire qui empêche d'ajouter une instance** : tournois en direct (`rooms`), clients SSE, limites anti-abus (`limites`, `accessFails`), codes d'appairage des écrans TV, cache d'images (`IMG`). Une 2ᵉ instance donnerait deux versions d'un même tournoi | m | L | Pas nécessaire aujourd'hui. Le jour venu : affinité de session par tournoi, ou diffusion des changements via Supabase Realtime |
| **Point unique de défaillance** : une seule instance Starter. Un plantage coupe les trois applis jusqu'au redémarrage automatique | m | S | Accepter tant que le trafic reste à ce niveau. Plan au-dessus si un club important arrive |

**Si le trafic augmente :**
- **× 10 (environ 40 000 requêtes par jour) :** rien ne casse. Premier signe probable : la mémoire, à cause des connexions en direct ouvertes par les téléphones.
- **× 100 :** limite des 512 Mo, et un seul processus Node pour tous les flux en direct. Il faudra une instance plus grosse avant de penser à plusieurs instances. Le délai Supabase manquant deviendrait alors le risque principal.
- **À vérifier :** relancer `charge/charge-http.js` avec les vraies variables, en isolé.

### Règle 8 — 11 micro-interactions

| # | Micro-interaction | B | D | P | Preuve |
|---|---|---|---|---|---|
| 1 | Thème révélé depuis le point de tap | ❌ m | ❌ m | ❌ m | Bascule instantanée (`coach/13-sport.js:91-99`, `rail.js:297,312`) |
| 2 | Stepper continu | ➖ | ⚠️ | ⚠️ m | P : « Étape 2 sur 9 » avec étape précédente / suivante (vu à l'écran), sans trait de progression continu. Réservation D : **à vérifier** |
| 3 | Squelette qui fond dans le contenu | ❌ m | ❌ m | ❌ m | Aucun squelette (voir règle 4) |
| 4 | Critères validés pendant la frappe | ❌ m | ❌ m | ❌ m | Ni `aria-invalid` ni `setCustomValidity` |
| 5 | Overscroll élastique | ✅ | ✅ | ❌ m | Tirer pour actualiser (`8-demarrage.js:974-1008`) |
| 6 | Swipe-to-action | ✅ | ⚠️ | ➖ | B : répondre en glissant, supprimer révélé par glissement (`club.css:1748`) |
| 7 | Maintenir 1,2 s pour détruire | ❌ m | ❌ m | ❌ m | Confirmation, toast « Annuler » ou `confirm()` |
| 8 | Barre d'outils flottante sur sélection | ⚠️ m | ⚠️ m | ? | `.promo-bar` collante qui apparaît d'un coup (`17-promo.js:28`) |
| 9 | Mini-célébration en particules | ✅ | ✅ | ⚠️ m | `fxBurst` (`12-finitions.js:20-72`) ; P : seulement le dévoilement du tirage |
| 10 | Multi-sélection qui se rassemble en pile | ❌ m | ❌ m | ? | |
| 11 | Transition vers l'état vide | ❌ m | ❌ m | ❌ m | L'état vide est rendu d'un coup |

Ces écarts sont tous mineurs : ils relèvent de la finition, à faire après les règles 4 et 5.

### Règle 9 — Zones tactiles

**Mesure à 360 px**

| Écran | Éléments interactifs | Sous 24 px | Entre 24 et 44 px |
|---|---|---|---|
| /Dojo Aujourd'hui | 32 | 0 | 10 (puces de présence 46 × 40, boutons de la carte du jour à 36 px) |
| /Dojo Planning | 25 | 0 | 13 (blocs de séance de 35 à 39 px de large) |
| /Buvette Accueil | 35 | 0 | 8 (boutons Présent / Absent à 42 px) |
| /Pista Inscriptions | 76 | 1 (lien dans le texte, admis) | 6 (boutons à 40 px, un 42 × 35) |

Le minimum web de 24 px est donc tenu partout. Le confort de 44 px ne l'est pas sur les petits boutons.

**/Buvette ⚠️**
- **Ce qui va :** `.ib` 44 × 44, barre du bas de 48 px, bouton d'envoi de 46 px, bouton flottant de 58 px.
- **Écarts :**
  - **M / S** — `.btn.sm` et `.chip` à 40 px (`buvette-sport.css:36`, `club.css:358`), `.chip.rsa` à 36 px (`:576`), suppression glissée `.del` à 40 px (`:1774`).
  - **m / S** — L'appareil photo `.cam` (34 px) chevauche l'avatar (`club.css:334`).
  - **m / S** — Puces `.plan-modes` avec seulement 6 px d'écart (`:552`).

**/Dojo ⚠️**
- **Ce qui va :** plancher de 44 px sur `.btn.sm` et `.chip` (`composants.css:86`, `dojo.css:370`) ; barre du bas en ronds de 52 px.
- **Écarts :**
  - **M / S** — Les boutons de la carte du jour restent à 36 px, car `.u2apf .btn` est plus spécifique que le plancher (`dojo-ui2.css:152`, mesuré). `button.copp` à 36 px (`dojo.css:242`). Filtres `.spfiltres .chip` à 36 px avec 4 px d'écart (`dojo-sport.css:611,619`).
  - **m / S** — `.cam` à 34 px chevauche l'avatar (`dojo.css:344`).
  - **m / S** — Barre du bas : 4 px entre les ronds.

**/Pista ⚠️**
- **Ce qui va :** `.ps-ib`, `.ab-btn` et les croix de fermeture à 44 px.
- **Écarts :**
  - **M / S** — Le plancher de 44 px n'est appliqué **qu'au-dessus de 721 px** (`pista-sport.css:727`). Au téléphone :
    - `button` à 40 px (`pista.css:108`) ;
    - boutons de tableau `td button` et `.acts` à 34 px (`:136`) ;
    - `.sc-acts button` à 30 px (`:771`).
  - **m / M** — La croix `.c-logo-rm` (22 × 22) chevauche le logo, lui aussi cliquable (`pista.css:602`). Les boutons-icônes de l'agenda sont à 24 × 24 avec 2 px d'écart (`pista.css:1121`).
  - **m / S** — Liens téléphone `.cv-tels a` à 32 px.

### Règle 10 — Grille de 8

**Jetons ❌ (M / S puis L).** `club/ds.css:55` définit `--s1` 4, `--s2` 8, `--s3` **12**, `--s4` 16, `--s5` **22**, `--s6` **28**. Les valeurs 24, 32 et 48 manquent.

**Inventaire des margin, padding et gap en px** (décompte par grep, approximatif) :

| Feuille | Valeurs en px | Hors grille | Plus fréquentes |
|---|---|---|---|
| ds.css | 112 | 73 | 6 ×26, 10 ×18, 12 ×9, 14 ×9 |
| club.css (/Buvette) | 1 060 | 639 (60 %) | 10 ×157, 12 ×143, 6 ×126, 14 ×72, 18 ×31 |
| dojo.css | 1 163 | 688 (59 %) | 10 ×168, 6 ×157, 12 ×144, 14 ×64 |
| dojo-ui2.css | 220 | 141 | 12 ×42, 10 ×33, 6 ×28 |
| dojo-sport.css | 305 | 194 | 10 ×60, 12 ×37, 14 ×29 |
| pista.css | 685 | 457 (67 %) | 6 ×118, 10 ×111, 14 ×67, 12 ×66 |
| pista-sport.css | 170 | 101 | 14 ×26, 10 ×21, 12 ×20 |

- **Ce qui est hors compte :** les styles écrits dans le JS (par exemple `style="gap:14px"` dans `club/coach/2-ecrans.js`).
- **Pires exemples :**
  - `ds.css:220` `.r-card { padding: 22px }` ;
  - `ds.css:330` `.r-section { padding: 6px 8px 6px 14px; margin: 22px 0 12px }` ;
  - `club.css:1110-1111` `.ecacts` / `.ecact` à 10 / 12 / 14 / 6 px ;
  - `pista.css:228` `.prog { margin: 14px 0 6px }`.
- **Regroupement :** l'espace dans un groupe reste plus petit qu'entre deux groupes. Mais l'écart est parfois trop faible pour se voir :
  - champ : 6 px entre label et champ, 8 px entre deux champs ;
  - actions : 6 px dans un groupe, 10 px entre groupes.
- **Nombre de valeurs par écran :** bien au-delà de trois.
- **Écart m :** `club.css` et `dojo.css` sont presque identiques, donc chaque correction est à faire deux fois.

---

## 2 bis. Complément : règles 11 à 30

Complément du 14/12/2026 au soir, avec la même méthode.

**Sources :**
- **Code :** feuilles CSS, scripts, `server.js`, `lib/`.
- **Mesures dans le navigateur :** poids des pages, requêtes, coins rendus.
- **Configuration réelle :**
  - service Render : 1 instance, métriques sur 24 h, journaux d'erreurs ;
  - conseils automatiques de Supabase (performance et sécurité).

### Règle 11 — Limite de débit (serveur commun)

**Ce qui va :**
- **Connexion :** 12 essais par adresse e-mail et par IP en 15 min (`lib/auth.js:118-123`, `server.js:1117`).
- **Mot de passe oublié :** limité par IP (`:1187`).
- **Codes PIN des tournois :** 10 erreurs bloquent l'appareil 15 min (`:495-500`).
- **Écrans TV :** 40 codes par IP en 10 min, 20 essais par compte (`:1020,1029`).
- **Réservation publique :** limitée (`:1943-2057`).
- **Réponses 429 :** toutes en mots simples (« Trop de demandes : réessaie dans 15 minutes. »).

**Écarts :**

| Écart | Gravité | Effort | Correction |
|---|---|---|---|
| **Création de compte sans aucune limite** (`server.js:1092-1113`). Chaque appel calcule un hachage scrypt (coûteux), crée un tournoi d'exemple et envoie un e-mail de bienvenue par Brevo. Un script peut vider le quota d'e-mails et charger le processeur | M | S | Limite par IP (5 par heure) et par domaine d'e-mail ; 429 avec message |
| **Réservation publique : un seul compteur par IP pour toutes les réservations** (`resa-pub|ip`, 12 en 15 min, `:2006,2019,2038`). Au club, tout le monde passe par la même box internet (NAT). Après un lien d'inscription envoyé à 30 parents, ceux qui réservent depuis le Wi-Fi du club sont bloqués dès le 13ᵉ | M | S | Compter par IP **et** par adresse e-mail du réservant ; seuil plus haut par IP (60 en 15 min) |
| **IP du client prise sur le premier élément de `X-Forwarded-For`** (`server.js:471`). Ce premier élément peut être écrit par le client lui-même, donc toutes les limites par IP peuvent être contournées en changeant cet en-tête | M | S | Prendre le **dernier** élément ajouté par le proxy de Render. **À vérifier :** le format exact de l'en-tête chez Render |
| **Corps de requête accepté jusqu'à 20 Mo sur toutes les routes** (`readBody`, `server.js:183`), avant même de vérifier le compte. Quelques envois simultanés suffisent à remplir les 512 Mo de mémoire | m | S | 1 Mo par défaut ; plus seulement sur les routes d'images et d'import |
| Aucune limite globale par client sur l'API connectée. Le compteur `attempts` de `lib/auth.js` n'est jamais vidé (fuite lente) | m | S | Limite large par compte (300 par minute) ; purge du compteur toutes les 15 min comme `limites` |

**Côté écran :** les 429 arrivent en toast. C'est compréhensible, mais le message n'est pas gardé à l'écran (voir règles 5 et 18).

### Règles 12 et 15 — Qualité du mouvement, courbes et durées

**Courbes relevées (inventaire par feuille) :**

| Feuille | Courbes |
|---|---|
| club.css (B) | `ease` ×12, 17 transitions sans courbe (donc `ease` par défaut), `cubic-bezier(.2,.8,.2,1)` ×6, ressorts `(.3,1.6,.5,1)` `(.25,1.2,.4,1)` `(.2,.9,.3,1.2)` `(.2,1.35,.4,1)`…, `ease-in-out` ×2, `linear` ×1 |
| dojo.css (D) | même profil, 19 transitions sans courbe |
| dojo-ui2.css | `ease` ×4 |
| pista.css (P) | `(.2,.9,.3,1)` ×6, `ease` ×4, 10 transitions sans courbe, ressorts `(.2,.9,.3,1.3)` et voisins |

- **`linear` :** seulement sur des boucles (toupie, défilant) ✅.
- **Pastille de la barre du bas :** passe par WAAPI en `linear`, mais sur des images clés tirées d'un vrai ressort ✅.

**Constats :**
- **Rebond (overshoot) présent ✅** dans les trois applis : appui `.press`, bulles, pastille, dévoilement du tirage.
- **Son :** B et D ont des sons de synthèse discrets (`club/sons.js:61-97`) et de courtes vibrations ✅. P n'a que des vibrations, ce qui suffit.
- **Mode silencieux :** non vérifié.

**Écarts :**

| Écart | Où | Gravité | Effort |
|---|---|---|---|
| Entrées avec la courbe par défaut | B/D : toast et messages `fade .25s` (`club.css:938`, `dojo.css:1159`), voile `fade .2s` (`club.css:1753`). P : fenêtres `pop .2s` (`pista.css:302`), onglet `fade .25s` (`:412`), sortie du toast `.4s` sans courbe (`:264`) | m | S |
| Aucun décalage d'apparition (stagger) dans les listes : tout arrive d'un bloc. Seul le tirage de /Pista en a un (`--i`, `public/js/client.js:322`) | B, D, P | m | S |
| Petites entrées un peu longues : rebond d'icône d'onglet `bnc .5s` (`club.css:62`), bulles `bubPop .42s` (`:969`) | B, D | m | S |
| Interrupteurs en `transform .2s ease` (`ds.css:430`) : glissent bien, mais sans ressort | B, D, P | m | S |

**Correction commune :**
- Deux jetons dans `ds.css` : `--ease-in: cubic-bezier(.22,1,.36,1)` (entrée vive, 280 ms) et `--ease-out: cubic-bezier(.4,0,.9,.6)`, à poser sur toutes les transitions sans courbe.
- Un `animation-delay: calc(min(var(--i),8) * 40ms)` sur les listes.
- Pas d'effet de flou de mouvement : ce n'est pas utile à ce niveau.

### Règle 13 — Observabilité et décisions d'architecture (serveur commun)

**Scénario « il est 3 h, tout tombe, que sais-tu en 2 minutes ? »**
- **Ce qu'on sait :**
  - Render montre si le service est en ligne, et donne la mémoire, le processeur et le nombre de requêtes par code HTTP ;
  - les journaux sont cherchables par texte.
- **Ce qu'on ne sait pas :**
  - aucune alerte ne prévient quelqu'un ;
  - les journaux ne disent pas quelle requête a échoué : pas d'identifiant, pas de route, pas de compte ;
  - on ne voit pas si Supabase est lent ;
  - aucune latence par route : la métrique Render `http_latency` est vide sur 24 h.

**Preuve réelle :** une erreur se répète dans les journaux depuis le 13/12 sans que personne ne l'ait vue.
- Message : `Supabase POST players : 409 duplicate key players_user_id_key`, à 14:07 le 13/12, deux fois, puis à 19:41 le 14/12.
- Probablement `ensureAccountPlayer` appelé deux fois pour le même compte.

**Écarts :**

| Écart | Gravité | Effort | Correction |
|---|---|---|---|
| **Aucune alerte reçue par quelqu'un qui peut agir** : ni suivi d'erreurs, ni handler `uncaughtException`/`unhandledRejection`, alertes Render par défaut | M | S | Alerte e-mail Render (échec de déploiement, service en panne) ; un relevé quotidien des erreurs envoyé par la file `taches` |
| **Journaux en texte libre** : `console.error('Fusions :', e.message)` (48 `console.error` dans `server.js`), sans identifiant de requête, route ni durée | M | M | Une ligne JSON par requête lente ou en erreur `{t, route, statut, ms, compte}` ; durée des appels Supabase |
| Health check sur `/` (déjà noté, règle 6) : ne dit pas si la base répond | m | S | `/api/sante` qui interroge Supabase et rend sa latence |
| **Complexité sans bénéfice clair** : `club.css` et `dojo.css` presque identiques ; les DA « sport » empilées par-dessus les anciennes feuilles (191 classes redéfinies pour Pista, 175 pour Dojo, `docs/inventaire-composants.md:95`) ; CSS mort `.subfold` ; deux sources pour le planning de /Dojo, comparées au démarrage (`coachTables.verify`, `server.js:2346`) | m | L | Garder le serveur tel quel. Simplifier les feuilles au fil des lots CSS. Retirer la double source de /Dojo quand la comparaison est stable |

**Ce qui va (architecture proportionnée) :**
- Un seul serveur Node sans dépendance.
- File d'attente persistante pour les e-mails et les notifications (`lib/taches.js`).
- Base Supabase verrouillée : RLS active sans politique sur les 27 tables, accès par la clé serveur seulement. Les 27 avis de sécurité de Supabase sont **voulus**.
- Pas de microservices ni de cache externe inutiles : c'est le bon niveau pour le trafic actuel.

### Règle 14 — Retour immédiat, anti double clic

| # | Point | B | D | P | Preuve |
|---|---|---|---|---|---|
| 1 | Like qui éclate + compteur qui défile | ⚠️ | ➖ | ➖ | 9 cœurs `fxBurst`, rebond, son et vibration (`12-finitions.js:20-57`), mais le chiffre change d'un coup (`render(true)`) |
| 2 | Squelettes | ❌ | ❌ | ❌ | Déjà noté (règle 4) |
| 3 | Champ qui secoue et explique, message gardé | ❌ | ❌ | ⚠️ | Aucune secousse. Erreurs en toast de 2,6 s (`11-tournois.js:136`, `ram-sync.js:2523`). P garde l'erreur à l'écran dans `creation.js:56` et `compte-public.js:96` |
| 4 | Bouton « en cours… », double envoi impossible | ⚠️ | ⚠️ | ⚠️ | Détail ci-dessous |
| 5 | Interrupteur dont le rond glisse | ✅ | ✅ | ✅ | `.tg::after` et `.r-switch::after` en `transform .2s` (`ds.css:252,430`) |

**Point 4 en détail.**

Protégés :
- B : réservation et demande de cours (`16-suivi.js:265,289,307,324`). Bouton désactivé seulement, sans libellé « en cours ».
- P : sauvegarde admin, impression, inscription, réservation, télécommande, Réessayer.

**Sans protection (M, effort S)** — on peut recliquer pendant l'envoi :
- B :
  - inscription d'une paire à un tournoi (`11-tournois.js:130-148`) ;
  - création de tournoi depuis /Buvette (`:152`) ;
  - changement de mot de passe (`ram-sync.js:2518-2531`).
- D : Google Agenda, Calendly, nom de la page de réservation (`coach/6-groupes.js:687,709,734,761,837`).
- P :
  - création de tournoi (`creation.js:49-58`) ;
  - clôture et réouverture d'un tournoi (`editor.js:447,452`) ;
  - modèle (`:521`) ;
  - profil (`:507`) ;
  - adjoints (`adjoints.js:29`).

Atténué par l'écriture optimiste : publications et messages de B, réglages de D, scores de P (file `client.js:43-47`).

**Correction commune :** un utilitaire `occupe(btn, promesse)` qui pose `disabled`, `aria-busy` et « Envoi… » à largeur fixe, puis affiche « Fait » quelques instants.

### Règle 16 — La bonne unité au bon endroit

- **Texte :** aucun `rem` dans les 11 feuilles.
  - `font-size` en px : club.css 245, dojo.css 261, pista.css 130, dojo-ui2 28, dojo-sport 24, site 18, ds 15, pista-sport 13, composants 5.
  - Taille la plus fréquente : 12 px (304 fois).
  - **Conséquence :** la taille de texte choisie par l'utilisateur est ignorée (mesuré, règle 1). **M dans les trois applis, effort M.**
  - **Correction :** jetons `--t1…--t6` (`ds.css:64`, `club.css:16`, `dojo.css:16`) en `rem`, puis remplacement des `font: … NNpx`.
- **Largeurs :** pas de débordement trouvé à 360 px ✅. Les largeurs fixes de plus de 300 px sont dans des zones qui défilent ou derrière `@media ≥1024` : `dojo-ui2.css:318`, `pista.css:481` dans `.ptable{overflow-x:auto}`, `pista.css:731` ramené à `1fr` en `:979`.
- **`vw` :** seulement dans des `clamp()` de titres ✅.
- **`em` imbriqués :** un seul cas, voulu (`pista.css:1897-1901`, dévoilement du tirage) ✅.
- **Padding des boutons en `em` :** absent (règle 1).

### Règle 17 — Coins squircle

**Ce qui va :**
- `ds.css:656-776`, généré par `tools/coins-squircle.js` : `@supports (corner-shape: squircle) { :where(*,*::before,*::after) { corner-shape: squircle } }`.
- Exceptions en `round` pour les pilules, avatars et radios.
- Repli : arrondi classique sous Safari.
- **Mesuré :** les cartes de /Buvette rendent `border-radius: 24px` avec `corner-shape: superellipse(2)` ✅.

**Écarts :**

| Écart | Applis | Gravité | Effort |
|---|---|---|---|
| **Remise à zéro globale `*, *::before, *::after { border-radius: 0 }`** (`club.css:78`, `dojo.css:79`) : toute boîte sans rayon explicite reste carrée. Exemples : `.rtbox`/`.rtsb` (rétroplanning, `ds.css:522,530`), `.objc`/`.objs`/`.objr` (objectifs, `:474-487`), `.etat-vide` (`:513`), `.idcarte` (`club.css:2238`). Un même écran mélange des cartes arrondies et des boîtes carrées | B, D | M | M |
| **Page publique de réservation de /Dojo entièrement carrée** (`public/reserver.html:35,112`, 30 `border-radius:0`), contraire à la décision du 14/12 | D | M | M |
| Même rayon en squircle qu'en rond (`--rad:24px`…, `ds.css:89-90`) : un squircle au même rayon paraît plus anguleux, donc le rendu diffère entre Chrome et Safari | B, D, P | m | S |
| Puces de /Pista et /Dojo à 12 px `!important` (`ds.css:585-589`) alors que `composants.css:169` et la liste squircle les veulent en pilule | P, D | m | S |
| Rayons en dur dans les feuilles de DA : dojo-sport 12/14/10/16/20/6/8 px, pista-sport 14/16/12/10/6/24/38/9/4/3 px, au lieu des jetons `--rad-*` | D, P | m | M |

### Règle 18 — Toasts

**/Buvette et /Dojo** (`toast(msg, undo)`, `club/app/1-affichage.js:340-361`)
- **Ce qui va :**
  - `role="status"` ;
  - pile de 2 toasts au plus ;
  - entrée en `transform .35s cubic-bezier(.2,.8,.2,1)`, sortie en `scale(.96)` ;
  - action « Annuler » de 5 s.
- **Écarts :**
  - **M / S — un seul type de toast :** les erreurs (`toast(x.message)`) ressemblent aux succès et jouent même le son « ok » (`club/sons.js:128-131`). Ajouter un type (`err`, `warn`, `info`, `ok`), `role="alert"` pour les erreurs, et aucun son de réussite sur une erreur.
  - **m / S** — pas de pause au survol ou au focus (`setTimeout` simple, `:353`).
  - **m / M** — pas d'action « Réessayer » ni de toast « en cours → fait / échec ». Le passage d'un état à l'autre en morphing liquide est une finition (lot 3).

**/Pista** (`A.toast(msg, kind)`, `public/js/editor.js:12-19`)
- Types `ok` et `err`.
- **Écarts :**
  - **M / S — `#toasts` sans `aria-live`** (`editor.html:386`) : les lecteurs d'écran n'annoncent rien.
  - **m / S** — aucune animation d'entrée ; sortie `.4s` sans courbe.
  - **m / S** — « Annuler » existe (`client.js:157`) mais n'est pas proposé dans le toast.
  - **m / M** — toasts maison différents dans `animation.html:141`, `interne.html:174` et `championnats.html:70` (3,2 s, sans rôle).
- **Sileo :** sans objet, aucune appli n'est en React. Un composant maison partagé suffit.

### Règle 19 — Rien ne bouge sous le pointeur

- **M / M, B et D ❌ — la liste se referme aussitôt après une suppression :** `splice` puis `render(true)`, la ligne disparaît et tout remonte sous le doigt. Cas concernés :
  - B : publication (`5-actions.js:790-794`), commentaire (`:328-332`), partenaire (`:199-203`), palmarès (`:1236,1295`), formulaire (`19-formulaires.js:322-326`), idée (`27-idees.js:94-98`) ;
  - D : carte, étiquette et colonne du tableau (`coach/11-tableau.js:173,217,260`), retrait d'un participant (`display:none`, `dojo-sport.css:184`).
- **P ⚠️ :** retrait d'une paire (`editor.js:835`) ; la plupart des suppressions passent par `confirm()`, qui coupe le geste.
- **m / S — tailles qui changent au tap :**
  - B/D : l'onglet `.seg.ico` actif s'élargit (`flex-grow .3s`, `club.css:666`, `dojo.css:687`) et pousse ses voisins ;
  - P : les boutons « Sauvegarde… », « Préparation… » changent de largeur.
- **Correction :** la ligne s'estompe en gardant sa place (200 ms), et l'espace se referme ensuite (200 ms, `--ease-out`) une fois le doigt levé. À faire avec le toast « Annuler » (règles 2 et 18).

### Règle 20 — Icônes alignées par le calcul

- **Ce qui va :** les rangées d'une ligne utilisent `align-items:center` sans problème (`.r-row`, `.r-alert`, `.r-menu`, `.nban`, `.toast`).
- **Rangées multilignes en `flex-start` avec marge d'icône en px** (icône environ 1 px trop basse) :
  - `.evl` (`club.css:1040`, `dojo.css:1254`) ;
  - `.coline` (`dojo.css:1727`) ;
  - `.fogf` (`dojo.css:2340`) ;
  - `.alerte` (`reserver.html:151`).
  - Gravité m, effort S. Correction : `margin-top: calc((1lh - 16px) / 2)`.
- **`lh` et `cap` :** utilisés nulle part.
- **/Pista ✅ :** aucun cas trouvé.

### Règle 21 — Chiffres qui roulent

- **❌ dans les trois applis :** aucun compteur ne roule. Concernés :
  - statistiques (`.stats b`) ;
  - indicateurs /Pista (`.kpi b`) ;
  - scores (`.vs .n`, `.tscore`, `.agd-sets i`) ;
  - likes ;
  - pastilles `.tabs .cnt`.
  - Gravité m, effort M (un seul utilitaire partagé).
- **`tabular-nums` :**
  - B et D bien couverts (une quinzaine de règles dans `club.css`, minuteur `dojo.css:1652`) ;
  - manque sur la pastille `.tabs .cnt` (`club.css:38`) ;
  - P partiel : présent sur `.rest`, `.agd-*`, `.ps-range-t` ; **à vérifier** sur `.kpi b` et les scores de l'éditeur (m / S).

### Règle 22 — Motifs de fond

| Appli | Constat | Statut |
|---|---|---|
| /Dojo | Motifs `dots` (14 px), `bloc` (grille de 24 px), `trame` avec masque radial sur les bords, opacité réglable `--motif-op` (`dojo-sport.css:61-109`) ; derrière des cartes translucides, jamais sur le texte | ✅ |
| /Pista | Masque PNG répété (`pista.css:93-99`), opacité réglable (`pista-sport.css:66`) | ⚠️ m : pas de fondu aux bords |
| /Buvette | Motifs `dots`, `grid`, `stripes` (`club.css:99-109`), sans réglage d'opacité (curseur demandé pour Pista et Dojo seulement) | ⚠️ m, opportunité |

**États réservés :**
- **M / S, D — sur la page publique de réservation, un créneau pris est seulement grisé** (`reserver.html:205` `.slot:disabled { opacity: .35 }`, `:192` `.dj.off`). Même chose pour les jours fermés `.rsj.off` (`club.css:575`). Ajouter des rayures diagonales `repeating-linear-gradient(-45deg, …)` en plus.
- **m, P** — terrains et tableaux pleins signalés par la couleur seulement (`pista-sport.css:449`).

**Zone de danger rayée :** absente. C'est une opportunité à joindre au bloc « Compte » (règle 3).

### Règle 23 — Zones mortes entre les liens

- **Espaces non cliquables entre éléments voisins (m / S, trois applis) :**
  - `.r-rail` 6 px (`ds.css:389`) ;
  - `.r-sub` et `.r-strip` 6 px (`:394,408`) ;
  - `nav#nav` et `.rail-group` (`pista.css:346,389`) ;
  - colonne latérale du club ≥ 1024 px 6 px (`club.css:135`), `.rbot` 4 px (`:149`) ;
  - `.r-menu.ps-pop` 2 px (`pista-sport.css:649`).
- **Conformes (éléments collés) :** `.r-menu`, barre du bas, feuille « Plus » de /Pista.
- **Correction :** `gap: 0` avec un `padding-block` sur chaque item, ou un `::before` qui couvre l'espace.

### Règle 24 — Onglets dossier

- **Pista et Dojo** (`ds.css:596-654`) :
  - onglets collés à la boîte ;
  - premier onglet qui prolonge le bord, coin anguleux voulu (règle maison du 13/12) ✅ ;
  - **pas de coins inversés à la base** : opportunité de finition (m / M), à décider en même temps que la règle maison.
- **M / S, /Buvette — à vérifier à l'écran :** les règles d'intercalaires 5.4 visent seulement `[data-app="pista"]` et `[data-app="dojo"]`. /Buvette reçoit donc les onglets carrés à contour de `ds.css:446-452`, avec un liseré en `--c-lime`, qui vaut `#E0F50A` en dur pour /Buvette (`ds.css:36`). Ils se posent sur une boîte à coins de 24 px (`buvette-sport.css:23-24`).
- **Mesuré sur la démo de /Buvette :** le citron n'apparaît que sur les étiquettes « tennis », et aucun intercalaire actif n'a été trouvé sur Agenda.

### Règles 25 et 28 — Rayons concentriques

| Paire | Ext. | Bord | Padding | Int. réel | Attendu | Verdict |
|---|---|---|---|---|---|---|
| Segment `.seg` > bouton (`composants.css:213-227`) | 14 | 0 | 3 | 10 | 11 | ✅ |
| Barre du bas > curseur (`composants.css:373-390`) | 30 (calc) | 0 | 6 | 24 | 24 | ✅ |
| Menu `.r-menu.ps-pop` > item (`pista-sport.css:649-651`) | 16 | 2 | 6 | 10 | 8 | ⚠️ m, conteneur serré |
| Feuille « Plus » > `.sh-item` (`pista-sport.css:657-659`) | 20 | 2 | 6 | 10 | 12 | ⚠️ m, conteneur serré |
| Carte > sous-boîte collée au coin (padding 14 px au téléphone, `pista.css:968`) | 24 | 1 | 14 | 16 | 9 | ⚠️ m, rayon copié |
| Feuille > champ (padding 22) | 28 | 1 | 22 | 12 | — | ✅, grand conteneur : le champ garde son rayon (règle 28) |
| Carte > bouton (padding 20) | 24 | 1 | 20 | 12 | — | ✅, règle 28 |

- `calc()` de rayon : seulement `calc(var(--nav-h)/2)`.
- **Correction :** un jeton `--rad-in: max(calc(var(--rad) / 2), calc(var(--rad) - var(--pad)))` pour les conteneurs serrés.

### Règle 26 — Pilules : padding optique

- **m / S** — `.chip` de /Buvette : 40 px de haut, rayon de 20 px, padding de 12 px (`club.css:358`). Le texte entre dans la courbe ; correction optique : environ 16 px.
- **m / S** — `.r-pastille` de 22 px avec un padding de 7 px (`ds.css:376`).
- **Conformes :** `.r-tag` et `.sppil` de /Dojo.
- **Icône concentrique à l'extrémité :** aucune règle dédiée (non vérifié à l'écran).

### Règle 27 — Coque stable

- **/Buvette et /Dojo ✅ :**
  - la colonne latérale reste toujours dépliée (bouton de repli retiré, `8-demarrage.js:1116-1119`) ;
  - les volets glissent `ramSlideL .26s cubic-bezier(.2,.9,.3,1)` (`club.css:1780-1782`) ;
  - reste du CSS mort `.subfold` à supprimer (m).
- **/Pista ❌ M / M — le repli de la colonne 2 de l'éditeur :**
  - le bouton `.ps-fold` est dans la colonne et disparaît avec elle (`display:none`, `pista.css:1027`) ;
  - un autre bouton `.ps-unfold` apparaît ailleurs dans l'en-tête (`editor.js:179-183`) ;
  - la mise en page saute, sans animation de largeur.
  - **Correction :** un seul bouton fixe avec `aria-expanded`, et une colonne animée en `grid-template-columns` (.26 s).
- **Tiroir mobile et feuilles de /Pista ✅** (`pista.css:877-879,918,959`).

### Règle 29 — Profondeur, élévation, couleur

- **Ombres :**
  - jetons à une seule couche (`--sh-card: 0 12px 32px`, `ds.css:112-117`), ce qui respecte la règle maison « une seule ombre par boîte principale » ;
  - la règle 29 demande trois couches (ambiante, contact, reflet de bord). **Opportunité** à décider, pas un défaut : les deux règles se contredisent sur ce point.
  - Restes d'anciennes ombres : 18 ombres multicouches dans club.css, 19 dans dojo.css, dont l'actif de la colonne latérale de /Buvette tourné de -1,5° avec ombre colorée (`club.css:137`, style « street » encore visible ≥ 1024 px) (m).
- **Élévation de nuit ✅ :** plus clair = plus proche, partout.
  - Pista : `#00161B` < `#03272E` < `#0A333B` ;
  - Dojo : `#0A0A0B` < `#17171A` < `#202024` ;
  - Buvette : couleurs du club, **à vérifier**.
- **Rôles 60/30/10 :**
  - **D, M / S, à confirmer :** de nuit, le citron d'action colore aussi le héros et toute la barre (`--c-hero` et `--c-menu: #C6FF34`, `ds.css:180-181`). C'est cohérent avec la règle maison « boîte principale = couleur de la barre », mais l'accent n'est plus réservé aux actions.
  - **P, M / M :** `--c-lime` renvoie à l'accent rouge `#ED254E`, utilisé 63 fois dans pista.css pour des surfaces décoratives (`::selection`, `.kpi .ico`, `.avatar`, `.alert.warn`, `.tag.lime`).
  - **B, m / S :** les briques `r-*` gardent le citron en dur (`ds.css:307,315,325,331,345,452`).

### Règle 30 — Vitesse : les 31 correctifs

**Mesures**

| Mesure | Résultat |
|---|---|
| /Buvette (démo, service worker chaud) | DOMContentLoaded 548 ms ; un fichier JS de **1 147 Ko** (**333 Ko** en brotli) ; club.css 198 Ko (42 Ko en brotli) ; masque de motif `mixte-base.png` de **520 Ko**, PNG sans compression |
| /Pista `/app` | DOMContentLoaded 179 ms ; 8 scripts de 2 à 47 Ko ; 343 Ko de CSS empilés (pista.css 158 Ko + pista-sport.css 77 Ko qui en redéfinit une grande partie) ; 2 appels API, aucun en double |
| Serveur | Render Francfort, Supabase `eu-central-1` (Francfort) |

| # | Correctif | Statut | Preuve, mesure | Gain attendu |
|---|---|---|---|---|
| 1 | Squelettes | ❌ B D P | Aucun (règle 4) | Attente ressentie plus courte |
| 2 | Images WebP/AVIF | ⚠️ | Photos envoyées converties en WebP par le téléphone (`club/app/3-direct.js`, `5-actions.js`) ✅ ; masques de motif en PNG (`club/motifs/w30/*.png`, 520 Ko pour `mixte-base`) ❌ | −300 à −400 Ko au premier chargement de B/D |
| 3 | Pas d'appel API en double | ✅ P · ? B D | `/app` : 0 doublon ; B/D à mesurer avec un compte connecté | — |
| 4 | Debounce de la recherche | ? | Aucun `debounce` dans le code ; les recherches filtrent en local (à vérifier) | Faible |
| 5 | Pagination | ⚠️ B D | Synchro par révision (incrémentale) ✅, mais le mur et les messages gardent tout l'historique d'un club | Utile au-delà de quelques milliers d'éléments |
| 6 | Statiques sur CDN | ➖ | Trafic d'environ 4 000 requêtes par jour ; cache navigateur et service worker suffisent | — |
| 7 | Travail lent en file d'attente | ✅ | `lib/taches.js` (e-mails, notifications, persistants) | — |
| 8 | Pas de N+1 | ⚠️ ? | 8 boucles `for … await store` dans `server.js` ; à mesurer sur les grosses listes | Variable |
| 9 | Brotli/Gzip | ✅ | `lib/compress.js` ; mesuré : bundle 1 147 → 333 Ko | — |
| 10 | Cache des données chaudes | ✅ ➖ | Caches en mémoire (compte 20 s, classements 10 min) ; Redis inutile à ce trafic | — |
| 11 | Dépendances inutilisées | ✅ / ⚠️ | Serveur sans aucune dépendance npm ✅ ; CSS mort et feuilles empilées (règle 13) ⚠️ | −100 à −150 Ko de CSS pour P |
| 12 | Timeout sur chaque API externe | ⚠️ | Mail, agenda, Google : oui ; **Supabase : non** (`lib/store.js:161,171`) | Pas de blocage en cas de lenteur |
| 13 | Réponses IA en streaming | ➖ | Pas de réponse IA dans les applis | — |
| 14 | Mise à jour optimiste | ✅ | B/D en local d'abord (`7-enregistrement.js:25-50`) ; P par file (`client.js:43-47`) | — |
| 15 | Lazy-load des images hors écran | ❌ | 0 `loading="lazy"` dans club et public (photos du mur, avatars) | Moins de données sur le mur |
| 16 | Requêtes indépendantes en parallèle | ✅ | 23 `Promise.all` côté serveur | — |
| 17 | Index sur les colonnes requêtées | ⚠️ m | Supabase : 1 clé étrangère sans index (`club_groups.coach_user_id`), 7 index jamais utilisés | Faible |
| 18 | Traces des requêtes lentes | ❌ | Aucune (règle 13) | Diagnostic |
| 19 | Serveur proche de la base | ✅ | Francfort / Francfort | — |
| 20 | Rendu au build | ✅ | Bundle esbuild ; pages HTML statiques pour P | — |
| 21 | Scripts tiers après la page | ✅ | Aucun script tiers | — |
| 22 | JS découpé par page | ✅ P · ❌ B D | P : un script par page ; B/D : un seul fichier de 1,15 Mo pour toute l'appli | Démarrage plus rapide sur petit téléphone (analyse du JS) |
| 23 | Listes longues virtualisées | ➖ / m | Listes courtes, sauf le mur et l'historique des messages | Faible |
| 24 | Seules les colonnes nécessaires | ⚠️ m | 22 `select=*` contre 19 sélections explicites (`lib/*.js`) | Faible |
| 25 | Pool de connexions | ✅ | API HTTP Supabase (PostgREST) | — |
| 26 | Re-renders inutiles coupés | ⚠️ m | B/D : `render(true)` redessine toute la page à chaque action | Fluidité sur petit téléphone |
| 27 | Cache navigateur des statiques | ✅ | `immutable` sur les fichiers à empreinte (`server.js:222`) ; service worker en cache d'abord | — |
| 28 | Répartition multi-instances | ➖ | Une instance suffit (règle 7) | — |
| 29 | Polices auto-hébergées, moins de graisses | ✅ / ⚠️ m | woff2 locaux ✅ ; 14 variantes chargées sur /Buvette | −50 à −100 Ko |
| 30 | Mesure de la vitesse réelle des utilisateurs | ❌ m | Aucun relevé (web-vitals) | Savoir où agir |
| 31 | Tests sur téléphone et réseau lent | ⚠️ m | Tests d'écran dans Chromium de bureau, sans ralentissement réseau | — |

**Écarts majeurs de la règle 30 :**
1. B/D : un seul fichier JS de 1,15 Mo, sans découpage.
2. B/D : masques PNG de 520 Ko.
3. Squelettes absents (déjà dans le lot de la règle 4).

---

## 3. Points communs et divergences

**À corriger une fois pour toutes, dans le socle `ds.css` et `club/app` partagé :**
1. **Jetons d'espacement** sur la grille 4 / 8 / 16 / 24 / 32 / 48, et un jeton de cible tactile `--tap: 44px`.
2. **Bouton calculé** (`em`, `lh`, `cap`) et **polices en `rem`**.
3. **Composant d'erreur sous le champ** : `.r-field__err` existe déjà, il faut l'utiliser, avec `aria-invalid`, à la place des toasts.
4. **`empty()` avec une action**, et un **squelette** générique.
5. **Hors ligne :** porter le modèle de /Pista (`donnees.js`, `client.js`) dans `ram-sync.js`.
6. **Suppression du compte :** un bloc « Compte » identique dans les trois applis (une vraie suppression /RAM, distincte de « quitter le club »).
7. **Ajouts du complément (règles 11 à 30) :**
   - jetons d'animation `--ease-in` / `--ease-out` et durées ;
   - utilitaire `occupe(btn)` contre le double clic ;
   - toast typé partagé (erreur, avertissement, info, succès), avec `aria-live` ;
   - utilitaire « chiffres qui roulent » ;
   - suppression qui garde la place de la ligne ;
   - jetons de rayon intérieur ;
   - polices en `rem`.

   Tout cela tient dans `ds.css`, `composants.css` et `club/app/1-affichage.js`. /Pista peut charger le même toast.
8. **Serveur (commun aux trois) :** limites par IP fiables (dernier élément de `X-Forwarded-For`), limite sur la création de compte, délai Supabase, journaux structurés et alerte.

**Divergences**

| Sujet | /Buvette et /Dojo | /Pista |
|---|---|---|
| Hors ligne et erreurs de page | Faibles | Bonne gestion (copie locale, Réessayer, file d'attente) |
| Formulaire faible | Champs corrects | Inscription de paires sans labels |
| Micro-animations | Riches (appui, confettis, tirer pour actualiser, glissements) | Plus sobre, par choix (pages sans transition, appui par décalage) |
| Réduction des animations | Coupure globale | Règle par règle, incomplète |
| Cibles de 44 px | Plancher partiel (/Dojo l'a, avec une exception) | Seulement au-dessus de 721 px |

---

## 4. Quick wins (fort impact, effort S)

1. **/Pista inscription de paires :** labels visibles (ou `aria-label` plus label flottant) sur NOM, Prénom, Téléphone, E-mail et date (`editor.html:237-245`).
2. **Réservation publique /Dojo :** champs à 16 px et 44 px de haut, labels à 12 px au moins (`reserver.html:238-240`).
3. **Délai sur les appels à Supabase** (`lib/store.js:161,171`).
4. **Render :** déployer seulement quand les vérifications GitHub sont passées (`checksPass`).
5. **/Pista :** étendre le plancher de 44 px au téléphone (retirer le `@media (min-width:721px)`, `pista-sport.css:727`).
6. **/Dojo :** retirer le `min-height: 36px` de `.u2apf .btn` (`dojo-ui2.css:152`).
7. **/Buvette :** renommer « Supprimer mon compte » en « Quitter le club » tant que la vraie suppression n'existe pas.
8. **/Buvette :** date de naissance vide qui vaut aujourd'hui + 7 jours, à corriger (`5-actions.js:1342,1348`).
9. **/Pista :** « Se déconnecter » sans chevron ni rouge (`rail.js:298`, `profil.html:28`).
10. **/Buvette et /Dojo :** fermeture animée des feuilles au téléphone (`1-affichage.js:372-382`).
11. **/Pista création de tournoi :** `catch` réseau, état de chargement, et un vrai message quand les modèles ne se chargent pas (`creation.js:43,51,88`).

**Quick wins ajoutés par le complément**

12. **Serveur :**
    - limite sur la création de compte ;
    - IP lue sur le dernier élément de `X-Forwarded-For` ;
    - corps de requête plafonné à 1 Mo hors images ;
    - compteur de réservation publique par IP **et** par e-mail (`server.js:471,1092,183,2006`).
13. **Erreur 409 `players_user_id_key`** qui se répète dans les journaux depuis le 13/12 : trouver le double appel de `ensureAccountPlayer`.
14. **`aria-live` sur `#toasts` de /Pista** et type « erreur » distinct pour les toasts de /Buvette et /Dojo (sans le son de réussite).
15. **Courbe explicite** sur les entrées sans courbe (toasts, voile, fenêtres de /Pista) : 2 jetons, environ 15 lignes.
16. **Masques de motif en WebP** (`club/motifs/w30`, environ −350 Ko) et `loading="lazy"` sur les photos du mur et les avatars.
17. **Créneaux pris rayés** sur la page publique de réservation (`reserver.html:205`).
18. **`tabular-nums`** sur la pastille `.tabs .cnt` et les indicateurs de /Pista.

---

## 5. Plan de correction en lots

### Plan retenu le 14/12/2026 : le visuel d'abord

**Décisions de Baptiste (14/12) :**
- **Ombres :** les boîtes principales et les boutons principaux gardent le style néo-brutaliste (ombre dure, contour de la même couleur). Les autres cartes passent à la profondeur en trois couches de la règle 29.
- **Onglets :** la règle 24 (onglets « dossier » à coins inversés) remplace la règle maison du coin anguleux.
- **Citron de /Dojo :** 60/30/10 strict. L'accent est réservé aux actions et à l'actif ; le héros et la barre de nuit repassent sur la couleur secondaire.
- **Ordre :** toutes les règles visuelles d'abord (produit fini à montrer). Les lots serveur et hors ligne viennent après : pas encore d'utilisateurs.

| Lot | Contenu | Règles | Durée |
|---|---|---|---|
| **V1 — Formes et profondeur** | Squircle partout (fin de la remise à zéro `border-radius: 0`, page publique de réservation arrondie, rayons ajustés), onglets dossier à coins inversés dans les 3 applis, rayons concentriques, padding optique des pilules, ombres (dure pour les principales, trois couches ailleurs), élévation de nuit | 17, 24, 25, 26, 28, 29 (ombres) | ≈ 2 j |
| **V2 — Couleurs 60/30/10** | /Dojo : citron réservé aux actions et à l'actif ; /Pista : accent rouge retiré des surfaces décoratives ; /Buvette : citron des briques remplacé par sa famille bleue et orange ; motifs (rayures des états réservés, zone de danger, fondu aux bords) | 29 (couleur), 22 | ≈ 1,5 j |
| **V3 — Typographie, unités, alignements** | Polices en `rem`, boutons calculés (`em`, `lh`, `cap`), icônes centrées sur la 1ʳᵉ ligne, cibles de 44 px, zones mortes comblées | 1, 9, 16, 20, 23 | ≈ 2 j |
| **V4 — Mouvement** | Jetons de courbe et durées, décalage d'apparition, feuilles qui glissent à la fermeture, suppression qui garde la place, indicateurs d'onglet glissants, chiffres qui roulent, interrupteurs à ressort, repli de colonne /Pista, transitions de page | 2, 8, 12, 15, 19, 21, 27 | ≈ 3 j |
| **V5 — États et retours visibles** | Squelettes, état vide avec action, boutons « en cours… » contre le double clic, erreurs sous le champ qui secouent, toasts typés et animés (Réessayer, Annuler), labels de l'inscription de paires, champs de réservation à 16 px | 4, 5, 14, 18 | ≈ 3 j |
| **V6 — Grille de 8 et vitesse visible** | Jetons d'espacement et conversion feuille par feuille ; motifs en WebP, images chargées à la demande | 10, 30 (partie visible) | ≈ 2-3 j |
| **S1 — Serveur et pannes** | Hors ligne à l'ouverture, délai Supabase, `/api/sante`, déploiement après vérifications, alertes, journaux structurés, erreur 409 `players` | 4, 6, 7, 13 | ≈ 2 j |
| **S2 — Sécurité et limites** | Création de compte limitée, IP fiable, corps de requête à 1 Mo, compteur de réservation par e-mail, suppression du compte (RGPD) | 3, 11 | ≈ 1,5 j |
| **S3 — Vitesse de fond** | Découpage du JS de /Buvette et /Dojo, colonnes nécessaires, index, mesure réelle | 30 | ≈ 2 j |

**Méthode pour chaque lot visuel :**
- captures avant et après à 360 px et sur ordinateur, dans les 3 applis, jour et nuit ;
- `npm test` et `npm run test:ecrans` ;
- mise en ligne, vérification sur Render, point à la fin du lot.

Les couleurs (lot V2) touchent une décision déjà refusée une fois (09/12). Les captures avant et après sont donc montrées avant la mise en ligne.

---

### Plan précédent (avant les décisions du 14/12)

> **Mis à jour après le complément (règles 11 à 30).** Le plan ci-dessous **remplace** celui des règles 1 à 10, conservé plus bas pour mémoire. Les corrections d'animation des règles 2, 8, 12, 15, 19 et 21 sont réunies dans un seul lot ; celles d'unités et de coins (règles 1, 16, 17, 20, 25, 26, 28) dans un autre.

**Lot 1 — critique, sécurité et pannes (environ 2 jours)**
1. Hors ligne à l'ouverture de /Buvette et /Dojo (règle 4, critique, L).
2. Serveur, tout en S :
   - délai Supabase ;
   - `/api/sante` comme health check ;
   - déploiement après les vérifications GitHub ;
   - alerte e-mail Render ;
   - limite sur la création de compte ;
   - IP fiable ;
   - corps à 1 Mo ;
   - compteur de réservation par e-mail (règles 6, 7, 11, 13).
3. Erreur 409 répétée sur `players` (règle 13).
4. Labels de l'inscription de paires /Pista ; champs de la réservation publique /Dojo à 16 px (règle 5).
5. Libellé « Supprimer mon compte » de /Buvette ; date de naissance par défaut (règles 3 et 5).

**Lot 2 — formulaires et retours immédiats (environ 3 jours)** : règles 4, 5, 9, 14, 18
1. `occupe(btn)` sur toutes les actions sans protection (liste de la règle 14).
2. Erreur sous le champ avec secousse et message précis, à la place des toasts.
3. Toast typé partagé : erreur avec `role="alert"`, pause au survol, Réessayer, `aria-live` dans /Pista.
4. États d'erreur et de chargement (création de tournoi, synchro), `alert()`/`confirm()` de /Pista remplacés.
5. Cibles de 44 px ; date de naissance en JJ/MM/AAAA ; bloc « Compte » avec suppression et zone de danger.

**Lot 3 — socle typographique et formes (environ 3 jours)** : règles 1, 16, 17, 20, 24, 25, 26, 28
1. Polices en `rem` (jetons `--t*`), boutons calculés (`em`, `lh`, `cap`), icônes centrées sur la première ligne.
2. Retirer la remise à zéro `border-radius: 0` (`club.css:78`, `dojo.css:79`) et arrondir la page publique de réservation.
3. Jeton de rayon intérieur (conteneurs serrés) ; padding optique des pilules ; puces à une seule forme.
4. Intercalaires de /Buvette alignés sur ceux de Pista et Dojo (à vérifier à l'écran d'abord).

*Risque :* débordements à 360 px et texte agrandi. Captures avant et après, `npm run test:ecrans`.

**Lot 4 — mouvement (environ 3 jours)** : règles 2, 8, 12, 15, 19, 21, 27, en un seul passage
1. Jetons `--ease-in` / `--ease-out` posés sur toutes les transitions sans courbe ; décalage d'apparition des listes ; interrupteurs à ressort.
2. Feuilles qui se ferment en glissant ; suppression qui garde la place de la ligne, puis se referme ; retour animé par « Annuler ».
3. Indicateur glissant sous les intercalaires et segments ; chiffres qui roulent (statistiques, pastilles, likes, scores).
4. Repli de la colonne de l'éditeur /Pista avec un bouton fixe et une largeur animée.

**Lot 5 — vitesse (environ 2 jours)** : règle 30
1. Masques en WebP, `loading="lazy"`, moins de graisses de police.
2. Découpage du fichier JS de /Buvette et /Dojo (L : chargement différé des rubriques rares, tableau, statistiques, palmarès).
3. Colonnes nécessaires seulement, index de `club_groups.coach_user_id`, mesure de la vitesse réelle (web-vitals vers le serveur).

**Lot 6 — finition (à étaler)**
1. Grille de 8 (L), squelettes, état vide avec action.
2. Motifs : rayures des états réservés et de la zone de danger, fondu aux bords pour /Pista.
3. Zones mortes entre les liens ; restes de styles « street » (ombres et rotation de la colonne latérale de /Buvette).
4. Couleurs : accent rouge de /Pista et citron des briques de /Buvette remis à leur rôle.
5. Micro-interactions ordinateur (aimant, halo, dépliement), thème révélé depuis le point de tap, toasts « liquides ».
6. Journaux structurés complets ; simplification des feuilles empilées.

---

### Ancien plan (règles 1 à 10 seulement), remplacé ci-dessus

**Lot 1 — critique et risques réels (environ 1 à 2 jours)**
1. Hors ligne à l'ouverture de /Buvette et /Dojo : copie conservée, bandeau, Réessayer (L).
2. Délai Supabase, puis route `/api/sante` comme health check, puis déploiement après les vérifications (S).
3. Labels de l'inscription de paires /Pista et champs de la réservation publique /Dojo (S).
4. Libellé « Supprimer mon compte » de /Buvette et date de naissance par défaut (S).

*Risque :* le hors ligne touche le démarrage de /Buvette. Il faut le tester avec le réseau coupé, sans compte et avec deux clubs.

**Lot 2 — majeur, friction au quotidien (environ 3 à 5 jours)**
1. Erreurs sous le champ (`.r-field__err`) à la place des toasts, dans les formulaires des trois applis.
2. Cibles de 44 px : jeton `--tap`, plancher au téléphone pour /Pista, exceptions de /Dojo et /Buvette.
3. Date de naissance en saisie JJ/MM/AAAA avec l'âge affiché (/Buvette).
4. Bloc « Compte » avec suppression dans les trois applis. Demande aussi une route serveur et une vérification RGPD.
5. États d'erreur et de chargement : création de tournoi /Pista, échecs de synchro de /Buvette et /Dojo, `alert()`/`confirm()` de /Pista remplacés.
6. Boutons calculés et polices en `rem` dans le socle. Cela change légèrement la largeur des boutons de /Pista : vérifier les captures.
7. Intercalaires et segments avec indicateur glissant ; suppression et annulation animées.

*Risque :* passer les polices en `rem` peut faire déborder des écrans serrés à 360 px. Il faut relancer `npm run test:ecrans` et prendre des captures avant et après.

**Lot 3 — finition**
1. Grille de 8 : nouveaux jetons, puis conversion mécanique feuille par feuille, puis un test qui refuse les valeurs hors grille. Effort L, à étaler. C'est le lot qui touche le plus le rendu : une feuille à la fois, avec captures.
2. Squelettes, état vide avec action, transition vers l'état vide.
3. Micro-interactions restantes : thème révélé depuis le point de tap, compteurs qui défilent, étoile, cases à cocher, kanban qui écarte, aimant, halo et dépliement au survol (ordinateur), transitions de page de /Pista, maintenir pour détruire.
4. Réduction des animations globale dans /Pista ; vidange des connexions à l'arrêt ; essai de rollback.

---

## 6. À vérifier à la main

1. **Basculement Render :** une écriture sur un tournoi en direct peut-elle être perdue pendant le chevauchement des deux versions ?
2. **Hors ligne à l'ouverture de /Buvette :** déduit du code, pas observé (mode avion sur un vrai téléphone).
3. **Hauteur réelle de `.ord-btn button` dans /Pista** (22 px dans `pista.css:785`, peut-être remontée par `composants.css:85`).
4. **Parcours de réservation de /Dojo** (stepper, états) et pages `interne.html`, `championnats.html`, `animation.html` de /Pista : non parcourus.
5. **Test de charge** `charge/charge-http.js` : non relancé.
6. **Rendu sur un vrai iPhone** (zoom des champs à 15 px, taille du texte du système).
7. **Choix à trancher :** les absences d'animation de /Pista (pas de transition de page, intercalaires figés) sont des choix notés dans le code. Faut-il les garder ou appliquer la règle 2 ?

**Ajouts du complément**

8. **Format de `X-Forwarded-For` chez Render :** quel élément est la vraie IP du client ?
9. **Intercalaires de /Buvette :** forme et couleur du liseré à l'écran (l'audit du code les donne carrés et citron, sans intercalaire actif vu sur la démo).
10. **Mode silencieux du téléphone :** les sons de /Buvette et /Dojo le respectent-ils ?
11. **Couleurs de nuit de /Buvette** avec les couleurs d'un vrai club (élévation).
12. **Appels API en double et N+1** avec un compte connecté et un gros club.

**Contradictions avec des règles maison (à trancher avant le lot 6)**

13. **Ombres :** la règle 29 veut trois couches, la règle maison « boîtes imbriquées » une seule ombre.
14. **Onglets :** la règle 24 décrit des coins inversés, la règle maison des intercalaires veut un premier onglet à coin anguleux qui prolonge le bord.
15. **Citron de /Dojo :** de nuit, il colore aussi le héros et la barre. C'est voulu par « boîte principale = couleur de la barre », mais contraire au 60/30/10.
