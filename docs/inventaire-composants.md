# Inventaire des composants — /Pista, /Dojo, /Buvette

Relevé du 12/12/2026, fait par script (extraction des classes dans toutes les feuilles CSS, les pages HTML et les fichiers JS), sans toucher au code.
But : recenser tout ce qui compose l'interface avant de la rendre modulaire (un style, un seul endroit).
Les chiffres sont des mesures, pas des estimations, sauf quand « ≈ » est écrit. Deux limites : les classes fabriquées par concaténation en JS (`'a-' + x`) ne sont pas vues, et deux autres agents modifient `pista-sport.css` et `dojo-sport.css` pendant ce relevé (les tailles peuvent bouger de quelques Ko).

## Fait le 13/12/2026 : socle, lot 3 (composants communs 8 à 15, et Kō)

- `club/composants.css`, sections 8 à 15 : case, radio et interrupteur (`r-check`, `r-radio`, `r-switch`, `.tg`), segments (`r-tabs`, `.seg` hors intercalaires), ligne de liste encadrée (`r-row--boite`), chiffre clé (`r-stat__num`, taille par `--t-stat`), toast avec Annuler (`r-toast`, `r-toast__undo`, /Dojo `.nban.tst .undo`), état vide (`r-empty`, `r-empty--ligne`, emplacement `r-empty__ko`), alerte (`r-alert`, `--warn`, `--err`), avatar (`r-av`, `--xs`).
- Nouveaux jetons (`ds.css`) : `--rad-box` (16), `--rad-row` (14), `--rad-in` (10), `--c-toast`, `--c-on-toast`, `--c-warn-pale`, `--c-on-warn-pale`, `--c-err`, `--c-on-err`.
- États vides : les classes des applis (`.etat-vide`, `.ps-fvide`, `.empty` de /Pista et des cartes /Dojo, `.ch-empty`, `.vide-m`, `.rtvide`, `.rtfr-vide`) prennent le dessin `r-empty`. Les `.vide` des cases, du planning et de l'impression ne sont pas des états vides : laissés tels quels.
- Kō : `/css/ko.css` chargé après `composants.css` dans les 3 applis ; `club/ko-scenes.js` (scènes) et `club/ko-etats.js` (texte de l'état vide → code P/D/B, table tirée de `docs/etats-vides.md`). Kō remplace le picto dans `empty()` (/Buvette, /Dojo), `psVide()` (/Pista), Mes tournois (P01 à P03), joueurs fidèles (P06) et championnats (P29).

## Fait le 13/12/2026 : socle, lot 2 (composants communs 1 à 7)

- Nouvelle feuille `club/composants.css`, chargée par les 3 applis après leurs feuilles et avant leur feuille de DA (/Pista : `theme.js` ; /Dojo : `coach.html` ; /Buvette : `index.html`, aucune règle ne la vise encore). Elle porte, sur les jetons de `ds.css`, un seul dessin pour : bouton (`r-btn` + `--sec`, `--danger`, `--sm`, `--full`, désactivé), bouton-icône (`r-ib`), carte et carte « à la une » (`r-card`, `r-card--une`), sous-boîte et moteur des boîtes (`r-box`, `data-niv*`), fenêtre, panneau du bas et volet (`r-sheet`), étiquette et compteur (`r-tag`, `r-count`), champ, liste déroulante, zone de texte (`r-input`, `r-select`, `r-textarea`). Les classes des applis (`.btn`, `.ib`, `.card`, `.sheet`, `.modal-box`…) y sont groupées à la même spécificité qu'avant.
- Nouveaux jetons (`ds.css`, 1 bis) : `--c-btn-sec`, `--c-btn-edge-sec`, `--bw-fin`, `--c-card`, `--sh-card`, `--c-voile`, `--c-sheet-edge`, `--sh-sheet`, `--sh-panneau`, `--sh-volet`, `--c-field-edge`, `--bw-field`, `--c-focus`.
- Règle de Baptiste du 13/12 : barres et menus de navigation (barre flottante, sous-menus, segments) et intercalaires + leur boîte sans aucun trait (`composants.css` section 0, `ds.css` 5.4).
- Restent : 8 case, radio, interrupteur ; 9 segments ; 10 ligne de liste ; 11 chiffre clé ; 12 toast ; 13 état vide ; 14 alerte ; 15 avatar.

## Fait le 13/12/2026 : retrait des styles de secours et du code mort (rendu inchangé)

Première étape avant le socle commun. Les sections 1 à 6 ci-dessous restent le relevé du 12/12 (avant ce nettoyage).

- **Feuilles orphelines de /Pista supprimées** (aucune page, aucun JS, ni `server.js`, ni service worker ne les citait) : `public/css/shell.css`, `neo.css`, `ui.css`, `editor.css`, `street.css`, `theme.css`. 154 Ko, 317 `!important`.
- **Retour à l'ancien design `?ds=0` supprimé** : `club/app.css`, `club/ram.css`, `club/buvette.css`, `club/coach/coach.css`, `club/coach/dojo.css` (300 Ko, 1 534 `!important`), le script qui lisait `?ds=` dans `club/index.html` et `club/coach.html` (remplacé par deux `<link>` fixes : `ds.css` + `club.css`, `ds.css` + `dojo.css`), leurs 5 entrées de la liste `CORE` de `club/sw.js`. Plus d'attribut `data-ds` (aucune feuille ni aucun script ne le lisait). /Buvette chargeait déjà `ds.css` + `club.css` en usage normal (vérifié à l'écran).
- **Retour à l'ancienne DA `?da=0` supprimé** dans /Pista (`public/js/theme.js` : `data-da="sport"` et `pista-sport.css` toujours posés dans les pages qui chargent `pista.css`) et /Dojo (`club/coach.html` : `data-da="sport"` et `dojo-sport.css` toujours posés). Branches JS de l'ancienne DA retirées : `editor.js` (`psSport`), `app.html`, `joueurs.html`, `statistiques.html`, `profil.html`, `coach/13-sport.js` (`DA_SPORT`), `coach/8-ui2.js` (`U2_SPORT`), `coach/2-ecrans.js` (choix « Style de l'interface » masqué en DA sport). Les sélecteurs `html[data-da="sport"]` restent tels quels (à fondre dans le socle). Aucune règle CSS n'était réservée à l'ancienne DA (`:not([data-da…])` : 0). /Buvette n'a toujours pas `data-da`.
- **`--line` : rien à changer.** Mesuré à l'écran : la variable a bien une valeur, posée par le JS sur `<html>` (/Buvette : `app/2-couleurs.js:112`, palette du club, par ex. `#d3d8e1` ; /Dojo : `coach/13-sport.js`, `#DDD6C8` le jour, `#2C2C31` la nuit). Les filets s'affichent donc ; la remarque « sans valeur » des sections 1.4 et 4.2 était fausse (elle ne regardait que les feuilles). /Pista ne l'emploie pas. À ranger plus tard dans les jetons du socle.
- **Chiffres** : 22 → 11 feuilles CSS, 1 350 Ko → 896 Ko (– 454 Ko), 2 567 → 716 `!important` (– 1 851). Chaînes actives inchangées.
- **Contrôle** : 24 captures (/Pista tableau de bord et éditeur de tournoi, /Dojo Aujourd'hui et fiche élève, /Buvette accueil et agenda ; jour et nuit ; 1440 et 390 px) identiques au pixel près avant / après (`captures-toutes/socle-captures.mjs`, `socle-comparer.mjs`, serveur `serveur-socle.mjs`).
- **Gardé** : le retour à l'ancienne organisation du Dojo `?ui=1` (hors sujet) ; le réglage « Style de l'interface » (`ustyle`, `data-style`) et ses règles dans les feuilles ; dans `theme.js`, la couleur de barre « non sport » des pages sans `pista.css` (connexion, accueil public, écran à lier).

---

## 1. Résumé chiffré

### 1.1 Les trois applis en un coup d'œil

| | /Pista (juge-arbitre) | /Dojo (coach) | /Buvette (club) |
|---|---|---|---|
| Direction artistique en ligne | « sport » (rouge et pétrole) | « sport » (citron et noir) | **ancienne** (néo-brutaliste : ombre dure, coins droits, Anton) |
| Feuilles chargées (chaîne active) | `ds.css` + `pista.css` + `pista-sport.css` | `ds.css` + `dojo.css` + `dojo-ui2.css` + `dojo-sport.css` | `ds.css` + `club.css` |
| Poids de la chaîne active (CSS) | 271 Ko (dont 41 Ko communs) | 397 Ko (dont 41 Ko communs) | 239 Ko (dont 41 Ko communs) |
| `!important` dans la chaîne active | 210 | 406 | 118 |
| Classes CSS distinctes définies | 846 | 1 175 | 890 |
| Classes définies et repérées dans le code | 618 | 923 | 661 |
| Classes définies mais jamais repérées dans le code | 228 | 252 | 229 |
| Noms de classe de 3 lettres ou moins (illisibles) | 105 | 246 | 245 |
| Classes à une seule règle (cas particuliers) | 274 | 323 | 285 |
| Classes redéfinies dans 2 feuilles ou plus | 207 | 270 | 22 |
| Classes redéfinies dans 3 feuilles ou plus | 13 | 64 | 0 |
| Classes « maison » propres à une page (préfixe) | 181 `ps-*` | 212 `co*` + 79 `u2*` | 50 `bv*` |
| Variables CSS définies dans les feuilles actives | 67 + 50 (+55 communes) | 73 + 34 (+55 communes) | 54 (+55 communes) |
| Couleurs `#hex` écrites en dur (chaîne active, ds incluse) | 208 | 327 | 139 |
| Valeurs de `font-size` différentes | 20 | 42 | 31 |
| Valeurs de `border-radius` différentes | 32 | 40 | 13 |
| Valeurs de `box-shadow` différentes | 37 | 88 | 54 |
| Valeurs de `padding` différentes | 119 | 170 | 125 |
| `border-radius` en pixels codés en dur | 88 (tous dans `pista-sport.css`) | 127 (125 dans `dojo-sport.css`) | 2 |
| Pages / écrans HTML | 22 pages | 1 coque (`coach.html`) | 1 coque (`index.html`) |
| Code JS (HTML + JS) | 40 fichiers, 1 099 Ko | 13 fichiers propres (552 Ko) + 60 fichiers partagés avec /Buvette (1 113 Ko) | 60 fichiers partagés (1 113 Ko) |
| `style="…"` écrits dans le HTML/JS | 136 | 91 propres + 210 partagés | 210 partagés |
| Pictogrammes SVG écrits en ligne dans le code | 139 `<svg` dans 27 fichiers | 31 `<svg` + table `I` de 48 pictos (76 noms utilisés) | idem /Dojo |

### 1.2 Les feuilles CSS (22 fichiers, 1 349 Ko, 2 562 `!important`)

| Groupe | Fichiers | Taille | Lignes | `!important` | État |
|---|---|---|---|---|---|
| Socle commun | `club/ds.css` | 41 Ko | 453 | 17 | chargé par les 3 applis |
| /Pista actif | `pista.css` (158 Ko, 17 imp.), `pista-sport.css` (70 Ko, 176 imp.) | 229 Ko | 2 785 | 193 | en ligne |
| /Dojo actif | `dojo.css` (212 Ko, 7 imp.), `dojo-ui2.css` (44 Ko, 76 imp.), `dojo-sport.css` (100 Ko, 306 imp.) | 356 Ko | 4 316 | 389 | en ligne |
| /Buvette actif | `club.css` | 198 Ko | 2 263 | 101 | en ligne |
| Héritage club | `app.css` 106 Ko, `ram.css` (club) 88 Ko, `buvette.css` 38 Ko, `coach/coach.css` 50 Ko, `coach/dojo.css` 18 Ko | 300 Ko | 5 149 | **1 533** | chargé seulement si `?ds=0` (retour arrière) |
| **Feuilles orphelines de /Pista** | `shell.css` 51 Ko, `neo.css` 24 Ko (282 imp.), `ui.css` 22 Ko, `editor.css` 44 Ko, `street.css` 8 Ko, `theme.css` 3 Ko | 153 Ko | 1 837 | 317 | **référencées par aucune page** (`ui.css` n'appelle que `theme.css`) |
| Pages publiques, TV, impression | `site.css` 14 Ko, `tv.css` 47 Ko, `ram.css` (public) 11 Ko, `catalogue.css` 1 Ko | 73 Ko | 867 | 12 | `site.css` : connexion, landing, auth ; `tv.css`/`ram.css` : TV, overlay, impression |

À retenir : 453 Ko de CSS ne servent à rien en usage normal (153 Ko orphelins + 300 Ko d'héritage), soit un tiers du total. Et 1 850 des 2 562 `!important` sont dans ces fichiers morts ou de secours.

À côté des feuilles : 10 pages de /Pista contiennent leur propre `<style>` (≈ 77 Ko en tout : `reserver` 24 Ko, `print` 11 Ko, `animation` 10 Ko, `interne` 9 Ko, `inscrire` 7 Ko, `overlay` 5,5 Ko, `remote` 4 Ko, `championnats` 2,5 Ko, `ecran` 2 Ko, `ecran-lier` 1 Ko). Le moteur `club/empilement.js` (commun aux 3 applis) injecte en plus 23 règles `!important` au chargement.

### 1.3 Les composants

Le tableau transversal (section 2) recense **70 composants**. Présence, d'après ce tableau :

| | /Pista | /Dojo | /Buvette |
|---|---|---|---|
| Composants présents | 67 | 68 | 66 |
| Composants absents | 3 | 2 | 4 |

Plusieurs de ces composants existent en **plusieurs versions** dans une même appli (voir section 4). Le socle `ds.css` en a déjà dessiné la plupart (classes `r-*`, 93 classes), mais : 182 emplois dans /Pista, **2 dans /Dojo, 0 dans /Buvette** (hors `catalogue.js`, qui en compte 195).

### 1.4 Les 5 constats principaux

1. **/Dojo est une copie de /Buvette.** `dojo.css` (212 Ko) et `club.css` (198 Ko) ont 584 classes en commun (sur 842 et 734). Chaque correction de style se fait deux fois. Le Dojo y ajoute 212 classes « co… » qui refont les mêmes composants (`cotile` = `tile`, `cobento` = `bento2`, `corow` = `row`).
2. **Les DA se posent par-dessus au lieu de remplacer.** `pista-sport.css` et `dojo-sport.css` redéfinissent des composants déjà définis (191 classes sur 242 pour Pista, 175 sur 280 pour Dojo) avec 473 et 654 sélecteurs `[data-da="sport"]` et 176 + 306 `!important`. Les rayons y sont écrits en pixels (88 + 125) alors que la même feuille définit déjà `--rad: 24px`. Résultat : un bouton Dojo est défini dans 4 feuilles (≈ 100 règles), une segmentation dans 4 (≈ 130).
3. **Trois jeux de noms de variables pour les mêmes rôles** (`--c-bg` / `--bg` / `--ui-bg`, `--rad` / `--r` / `--ui-r`, `--f-sub` / `--f-label` / `--label`…). Certains noms mentent : dans /Pista `--c-lime` vaut un rouge (#FF3D6B puis #ED254E) ; `--ui-bordeaux` vaut la couleur « à la une ». Et `--line` (78 usages en Dojo, 48 en Buvette) n'est défini que dans la feuille d'héritage `app.css` : dans la chaîne active il n'a pas de valeur, donc ces filets ne s'affichent probablement pas (à vérifier à l'écran).
4. **Chaque page a son vocabulaire.** 1 062 noms de classe utilisés dans /Pista, dont 181 `ps-*` à usage unique ; 246 noms de 3 lettres ou moins dans /Dojo (`ib`, `fld`, `tg`, `nm`, `lb`, `bd`, `st`, `cnt`…) ; des composants à 6 à 11 noms (fenêtres : 6, intercalaires : 11, états vides : 9, alertes : 10). Aucun nom ne dit son rôle.
5. **/Buvette n'a pas la DA sport** : trois applis, deux dessins pour chaque composant (néo-brutaliste d'un côté, sport de l'autre), et le socle `ds.css` (qui annonce « aucun `!important` » en en-tête) en contient 17 et mélange socle et rustines de pages du Dojo (`obj*`, `rtfr-*`, `e-*`).

---

## 2. Tableau transversal : une ligne par composant

Légende : « absent » = aucun équivalent repéré. `×N` = nombre de règles CSS qui visent la classe dans la chaîne active. `P/C/D` = emplois repérés dans le code de /Pista, du code commun club (/Buvette et /Dojo), du code propre au /Dojo. Le dernier column donne le nom proposé pour le socle (section 6).

### Mises en page

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 1 | Coque de l'appli | `body.acct` + `main.page` (`app.html:20`), `.shell` (`editor.html:57`) | `#phone.phone` > `.motif`, `.top`, `#main`, `.foot`, `#tabs`, `#layer` (`dojo.css:26`) | idem (`index.html`, `club.css:26`) | `r-app` |
| 2 | Menu latéral (ordinateur) | `.rail.r-rail` + `.r-rail__it` (`rail.js:42-50`, `pista.css:342`) | `#tabs.tabs` qui devient rail ≥ 1024 px (`--side` 104 px) + `#subnav` en 2e colonne (`--sub` 254 px) (`dojo.css:150`) | idem, 92 px et 224 px | `r-rail` |
| 3 | Barre du bas (téléphone) | `.ps-bottom` + `.r-rail__it` + tiroir « Plus » `[data-drawer-open]` (`rail.js:115-118`) | `nav#tabs.tabs` avec `.plus`, `.cnt` (`dojo.css:38-40`) | idem (`club.css`) | `r-bottom` |
| 4 | En-tête de page | `.phead` + `.phead-act` + `.eyebrow` + `h1 .band` (`admin.html:21`) ; variantes `.page-h`, `.ptitle`, `.top-t`, `.hero-t` | `.top` + `h1` + `.sub` + `.topact` + `.toplogo` (`dojo.css:30`) ; `.cohd` | `.top` (`club.css:30`) ; `.bvh` | `r-head` |
| 5 | Colonne de contenu | `.page` | `#main` + `.pad` (`club.css:36`) + `.stack` | idem | `r-page` |
| 6 | Bento deux colonnes | `.r-bento` + `.r-bento__side` (`admin.html:234`) + `.ps-bmain` / `.ps-bside` | `.cobento` + `.cobmain` / `.cobside` (`coach/2-ecrans.js:460`) | `.bento2` + `.bmain` / `.bside` (`app/23-refonte.js:115`) | `r-bento` |
| 7 | Grille de cartes | `.grid` (30), `.grid2`, `.g-2`, `.ps-grid`, `.form` + `.span2` | `.two` (44), `.grid`, `.cotiles`, `.cotools` | `.two` (44), `.grid` | `r-grid` |
| 8 | Pile et ligne | `.row`, `.rows`, `.row-between`, `.in-row`, `.ch-row` | `.stack`, `.row`, `.ctl`, `.grow` | `.stack`, `.row`, `.ctl`, `.grow` | `r-stack`, `r-row-wrap` |
| 9 | Fond à motif | `[data-fond]` + `--fond`, `--fond-acc` (`pista.css:90`) | `.motif` + `--mk`/`--ma`/`--mi`/`--mc` (`dojo.css:99-104`) + `--motif-op` (`dojo-sport.css:72`) | `.motif` + `--mk`/`--ma` (`club.css:99-104`) | `r-motif` |
| 10 | Écran de lancement | `/js/splash.js` | `.ram-splash` (`coach.html`) | `.ram-splash` (`index.html`) | `r-splash` |

### Conteneurs

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 11 | Carte | `.card` (129 emplois ; `pista.css:186` partagé avec `.tcard, .profile-box, .ucard, .nvdlg`), `.r-card` | `.card` (234 emplois, `dojo.css:170`) | `.card` (122 emplois, `club.css:383`) | `r-card` |
| 12 | Carte « à la une » | `.hero-t` (29 règles), `.r-hero`, `.ps-*` | `.cohero` (`coach/2-ecrans.js:1639`), `.hero`, `.poster`, `.promo-w` | `.phero`, `.hero`, `.poster`, `.story` | `r-card--une` |
| 13 | Sous-boîte | `data-niv="b"`, `data-niv-boite` (`empilement.js`) + `--sp-sous` ; `.r-box` | idem + `--sp-sous` ; `.note`, `.tile`, `.item` | idem avec `--niv-b` ; `.note`, `.tile` | `r-box` |
| 14 | Fenêtre (modale) | `.modal` + `.modal-box` / `.pmodal-box` / `.sheet-box` / `.r-sheet` / `.lg3-box` (`editor.html:35,385`, `editor.js:49`) | `.sheet` via `sheet()` (`app/1-affichage.js:356`) | idem | `r-sheet` |
| 15 | Panneau du bas | `.sheet-box`, `.r-sheet` | `.sheet`, `.menu` via `menuSheet()` (`app/1-affichage.js:378`) | idem | `r-sheet` (même composant) |
| 16 | Intercalaires | `.r-itabs` / `.ps-itabs` (`admin.html:238`), `.tsec-tabs`, `.nvtabs` | `.seg.haut`, `.r-itabs` (`coach/8-ui2.js:922`), `.u2itabs`, `.u2elseg`, `.fotabs`, `.covtabs`, `.me-tabs` | `.seg.haut`, `.bar-tabs`, `.me-tabs` | `r-itabs` |
| 17 | Section repliable | `.fold`, `.ps-fold` / `.ps-unfold` / `.ps-folded`, `.fold-tg` | `.subfold` | `.subfold` | `r-fold` |
| 18 | Jeu de tuiles | `.ps-tpls`, `.tpl` | `.tile` (62 emplois) / `.cotile` (28 règles) / `.cotiles` | `.tile` (47) / `.bvtile` / `.bvtile` | `r-tile` |

### Navigation

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 19 | Segments (choisir une vue) | `.seg` (`pista.css:246`), `.tab`, `.r-tabs` | `.seg` (132 règles sur 4 feuilles), `.segt` | `.seg` (93 règles), `.segt` | `r-tabs` |
| 20 | Sous-menu latéral | `.r-sub` + `.r-sub__it` (25 règles), `.ps-sub` | `#subnav` > `.seg` | `#subnav` > `.seg` | `r-sub` |
| 21 | Bouton retour | `.back` | `.back`, `.swipe-back`, `.ptr-back` | `.back`, `.swipe-back`, `.ptr-back` | `r-back` |
| 22 | Fil et indicateur de page | `.subnav`, `.nav-ind`, `.nav-plus` | absent | absent | `r-fil` (à décider) |

### Actions

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 23 | Bouton principal | `.btn.primary` (`pista.css:225`), `.r-btn` ; variantes `.accent`, `.lime` | `.btn` seul = principal (482 emplois), `.btn.hot` | `.btn` seul (290) | `r-btn` |
| 24 | Bouton secondaire | `.btn.ghost` (103), `.r-btn--sec` | `.btn.ghost` (253), `.btn.sec`, `.btn.line` | `.btn.ghost` (140), `.btn.sec` | `r-btn--sec` |
| 25 | Bouton de suppression | `.btn.danger` (20), `.r-btn--danger` | `.btn.danger` (3), `.logout` | `.btn.danger`, `.logout` | `r-btn--danger` |
| 26 | Taille et largeur de bouton | `.sm` (51), `.lg`, `.r-btn--sm`, `.r-btn--full` | `.sm` (179), `.full` (227), `.xs` | `.sm` (115), `.full` (128) | `r-btn--sm`, `r-btn--full` |
| 27 | Bouton pictogramme | `.ps-ib` (`calendrier.html:32`), `.r-ib`, `.ab-btn`, `.ic` | `.ib` (67 ; `dojo.css:33`) | `.ib` (38 ; `club.css:33`) | `r-ib` |
| 28 | Bouton flottant | `.plus` (`editor.js:1941`) | `.fab`, `.addfab`, `.tabs .plus` | `.fab` (`app/1-affichage.js:283`), `.addfab` | `r-fab` |
| 29 | Lien | `a` nu, `.btnlike` | `.plien` (`ui/1-briques.js:22`) | `.plien` | `r-lien` |
| 30 | Groupe de boutons | `.btns` (37), `.phead-act`, `.acc-btns`, `.side-btns` | `.ctl` (37), `.pbtns` | `.ctl` (38), `.pbtns` | `r-actions` |

### Formulaires

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 31 | Champ (étiquette + saisie) | balises nues `label > input` (`pista.css:160`) + `.form`, `.r-field`, `.r-input` | `.fld` (176 emplois, `dojo.css:75`) | `.fld` (93, `club.css:465`) | `r-field` |
| 32 | Liste déroulante | `select` nu (`pista.css:153`), `.r-select`, `.r-selectw` | `.fld select`, `select` nu | idem | `r-select` |
| 33 | Case à cocher | `.chk` (22) + `input[type=checkbox]`, `.r-check` | `.chk` (39), `.cochk` | `.chk` (28) | `r-check` |
| 34 | Interrupteur | `input[type=checkbox]` dessiné en interrupteur (`pista.css:168-178`), `.r-switch` (`ds.css:132`) | `button.tg role="switch"` (`ds.css:303`), `.r-switch` | `button.tg`, `.r-switch` | `r-switch` |
| 35 | Choix unique (radio) | `input[type=radio]` | `.radio` (5) | `.radio` (3) | `r-radio` |
| 36 | Curseur | `.ps-range` (12 règles) | `.co-range` (12 règles) | `input[type=range]` natif | `r-range` |
| 37 | Recherche | `.psearch`, `.ps-find`, `.ps-q` | `.cosearch` | absent | `r-search` |
| 38 | Filtres (puces de choix) | `.chip` (14 règles), `.ps-quick` | `.chips` + `.chip` (50 emplois), `.fbtn` | `.chips` + `.chip` (39), `.fbtn` | `r-filtres` |
| 39 | Aide et erreur de champ | `input.err`, `[aria-invalid]` (`pista.css:149`), `.r-field--err` | `.r-field--err` (0 emploi) | `.r-field--err` (0 emploi) | `r-field__err` |

### Données

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 40 | Chiffre clé | `.kpi` (29 règles), `.ps-mstat` (8), `.ps-kpi`, `.r-stat`, `.hero-stats` | `.stats` (12), `.big`, `.cotiles`, `.r-stat` (0 emploi) | `.stats`, `.big`, `.bvsc` | `r-stat` |
| 41 | Tableau | `.tbl` (34 règles), `.ptable`, `.utable`, `.an-table` | `.tbetq` (25) | absent | `r-table` |
| 42 | Liste / ligne de liste | `.row`, `.rows`, `.r-row`, `.ps-trow`, `.ps-inslist` (28) | `.item` (90), `.lis`/`.li`, `.colist`/`.corow`, `.menu button`, `.lvl` | `.item` (51), `.lis`/`.li`, `.menu button` | `r-list` + `r-row` |
| 43 | Étiquette | `.tag` (52), `.chip`, `.pill`, `.r-tag` | `.tag` (114), `.bd` (25), `.st`, `.pit`, `.r-tag` | `.tag` (52), `.bd` (29), `.st`, `.pit` | `r-tag` |
| 44 | Pastille d'état (point, direct) | `.live-dot`, `.ps-dot`, `.r-pastille`, `.known-dot` | `.dot`, `.codot`, `.r-pastille` | `.dot`, `.r-pastille` | `r-pastille` |
| 45 | Compteur | `.cnt` (1), `.r-count` | `.cnt` (19), `.un` (4) | `.cnt` (8), `.un` (5) | `r-count` |
| 46 | Avatar | `.avatar` (10 règles), `.r-av` | `.av` (108 règles sur 3 feuilles) + `av()` (`ui/1-briques.js:13`), `.ph` | `.av` (78) + `av()`, `.ph` | `r-av` |
| 47 | Jauge, barre, anneau | `.r-gauge`, `.ps-bar`, `.acc-bar`, `.cv-bar`, `.prog` | `.ring` (33), `.bar`, `.perf`, `.fr-bar`, `.promo-bar` | `.ring` (32), `.bar`, `.perf` | `r-gauge` |
| 48 | Graphique | `.an-*` (9 classes, `statistiques.html`), `.sp-score` | `.ig-bar`, `.rtperf` | `.ig-bar` | `r-chart` (à définir) |
| 49 | Calendrier | `.cal` (47 règles), `.day` (21), `.ev` (19), `.ps-month`, `.agd-*` (21) | `.calh` (24), `.coday`, `.covue`, `.cofut`, `.tl-month` | `.calh`, `.tl-month`, `.dp` | `r-cal` |
| 50 | Frise (rétroplanning) | `.rtfr-*` (ds.css) | `.rtfr-*`, `.rt*` (25 classes) | `.rtfr-*`, `.rt*` | `r-frise` |
| 51 | Médaille, niveau, trophée | `.st-rk`, `.rk` | `.medal` (24), `.lvl`, `.tier`, `.tcard` | `.medal`, `.lvl`, `.tier`, `.tcard` | `r-niveau` |
| 52 | Message (bulle de discussion) | `.msg` (9) | `.msg` (54 règles), `.bub` (45), `.composer`, `.chat` | `.msg`, `.bub`, `.composer`, `.chat` | `r-msg` |

### Retours

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 53 | Message éclair (toast) | `.toast` (`pista.css:264`) ; fonction `toast()` recopiée dans au moins 3 pages (76 appels) | `.toast` + `toast()` (`app/1-affichage.js:334`) | idem | `r-toast` |
| 54 | « Annuler » 5 secondes | absent | `.undo` (`dojo.css:462`) dans le toast | `.undo` | `r-toast__undo` |
| 55 | État vide | `.etat-vide` (17), `.empty` (18), `.ch-empty`, `.ps-fvide`, `.r-empty` | `.etat-vide`, `.empty` + `empty()` / `emptyCard()` (`ui/1-briques.js:104-106`), `.vide`, `.rtvide` | `.empty`, `.vide`, `.etat-vide` | `r-empty` |
| 56 | Alerte, bandeau | `.alert` (16), `.err` (17), `.warn`, `.info`, `.r-alert`, `.ps-bandeau`, `.rgpd-note` | `.nban` (32 règles), `.note` (49), `.alerte`, `.warn` | `.nban`, `.note` (52), `.alerte` | `r-alert` |
| 57 | Chargement | absent (aucun spinner ni squelette) | absent (seulement `.ptr.spin`, tirer pour rafraîchir) | absent | `r-spinner` (à créer) |
| 58 | Cloche de notifications | absent | `.ib` + pictogramme `bell` + `.cnt` | idem | `r-ib` + `r-count` |

### Pictogrammes, logos, fond

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 59 | Pictogramme | `pictos.js` (29), `ICONS` de `rail.js`, 139 `<svg>` en ligne dans 27 fichiers, `.ic` (88 emplois) | table `I` de `data.js:4` (48) + `ic('nom')` (76 noms), `.ico` | idem | `r-ic` + un seul fichier de pictos |
| 60 | Logo | `/img/*.png`, `.logo`, `.logo-img` | `logo.js` (image encodée dans le code), `img/dojo-*.png` | `logo.js`, `img/buvette-*.png` | `r-logo` |
| 61 | Motif de fond | voir ligne 9 | voir ligne 9 | voir ligne 9 | `r-motif` |

### Typographie

| # | Composant | /Pista | /Dojo | /Buvette | Socle proposé |
|---|---|---|---|---|---|
| 62 | Titre de page | `h1` + `.band` + `.lime` | `.top h1` (`dojo.css:31`), `.tilt` | `.top h1`, `.tilt` | `r-titre` |
| 63 | Sur-titre | `.eyebrow` (117 emplois) | `.kicker` (168), `.coey` | `.kicker` (159) | `r-surtitre` |
| 64 | Titre de carte | `.h2s`, `.card h2`, `.ps-lbl` | `.h3` (36), `.coh2` | `.h3` (24) | `r-sous-titre` |
| 65 | Texte atténué | `.muted` (207) | `.muted` (510) | `.muted` (322) | `r-muted` |
| 66 | Petit texte | `.small` (146) | `.small` (522) | `.small` (326) | `r-petit` |
| 67 | Nom propre en gras | `.nm` (15) | `.nm` (137) | `.nm` (97) | `r-nom` |
| 68 | Grand chiffre | `.big` (10), `.sc`, `.sp-score` | `.big` (11), `.sc`, `.tscore` | `.big` (10), `.sc` | `r-chiffre` |
| 69 | Mot surligné dans un titre | `.band.lime` (32 emplois) | `.tilt em` | `.tilt em` | `r-surligne` |
| 70 | État actif | `.on` (63 règles), `[aria-selected]`, `[aria-current]` | `.on` (75 règles), `[aria-selected]` | `.on` (31), `[aria-selected]` | `.is-on` |

---

## 3. Détail par famille

### 3.1 Mises en page

**/Pista (pages classiques, 22 fichiers `public/*.html`)**
- Coque : `body.acct > main.page` ; la navigation est injectée par `public/js/rail.js` (menu latéral `.rail.r-rail` sur ordinateur, barre du bas `.ps-bottom` sur téléphone avec tiroir « Plus »).
- En-tête : `.phead` (admin.html:21, app.html, calendrier, joueurs, profil, statistiques…).
- Bento : `#psBento` + `.r-bento` / `.ps-bmain` / `.ps-bside` (une seule page, `app.html`, et les pages `ps-*`).
- Pages sans coque commune : `landing`, `auth`, `inscrire`, `reserver`, `connecteur`, `ecran-lier` (feuille `site.css`, DA différente) ; `editor` et `animation` (grosses pages d'édition, 35 + 10 `<svg>`, `<style>` de 10 Ko pour `animation`).
- Écrans TV, overlay, impression (à part) : `tv.html` (`tv.css` 47 Ko, 158 classes, familles `look-*`, `lp-*` classement, `bc-*` bandeau, `fr-*`, `st-*`), `overlay.html` (10 Ko, `ram.css` 11 Ko), `print.html` (35 Ko + 2 blocs `<style>` de 11 Ko), `ecran.html`, `remote.html` (télécommande, 17 Ko, utilise `pista.css`). Leurs variantes de style sont des classes `look-style-*`, `look-corners-*`, `look-noborder`, `look-noshadow` : un troisième vocabulaire de « thèmes ».

**/Dojo et /Buvette (coque `#phone`)**
- Un seul gabarit : `.phone` contenant `.motif`, `.top` (en-tête), `#main` (contenu), `.foot`, `#tabs` (menu, barre du bas sur téléphone, rail à gauche ≥ 1024 px) et `#layer` (fenêtres). Voir `dojo.css:26-55`.
- Sur ordinateur, `.seg` placé dans `#main` ou `#subnav` devient la 2e colonne de menu (`dojo.css:134-150`).
- Bento : `.cobento` (Dojo), `.bento2` (Buvette). `ds.css` fournit aussi `.r-bento` qu'aucun des deux n'utilise.
- Largeurs et rupture : `--side` 92 ou 104 px, `--sub` 224 ou 254 px, rupture principale 1024 px (Dojo : 38 règles `min-width:1024` + 25 `max-width:1023`).

### 3.2 Conteneurs

- **Carte** : 3 réalisations (`.card` dans 3 feuilles pour Pista, 4 pour Dojo, 2 pour Buvette). Dans Pista une même règle (`pista.css:186`) sert `.card, .tcard, .profile-box, .ucard, .nvdlg`.
- **Sous-boîte** : règle écrite une seule fois dans `club/empilement.js` (commun) : le moteur pose `data-niv`, `data-niv-boite`, `data-niv-socle`, `data-niv-colle`, `data-niv-donnee` et injecte les règles correspondantes en `!important` (23). Les feuilles lisent `--niv-a` (fond de carte) et `--niv-b` (fond de carte mélangé à 16 % au texte).
- **Fenêtres** : Pista a 6 noms (`.modal`, `.modal-box`, `.pmodal-box`, `.sheet-box`, `.r-sheet`, `.lg3-box`, plus `.nvdlg`). Dojo et Buvette en ont un seul (`.sheet`, créée par `sheet()` dans `app/1-affichage.js:356`, fermée par `closeSheet()`).
- **Intercalaires** : voir 3.3.

### 3.3 Navigation

- Pista : `.seg` (pista.css:246, 7 règles + 13 dans sport), `.r-tabs`, `.r-itabs` (`ds.css:249`), `.ps-itabs`, `.tsec-tabs`, `.nvtabs`, `.tab` (14 emplois, `editor.html:96`).
- Dojo : `.seg` défini dans 4 feuilles (16 + 76 + 15 + 25 règles), plus `.segt`, `.seg.haut` (intercalaires), `.u2itabs`, `.u2elseg`, `.fotabs`, `.covtabs`, `.me-tabs`, `.bar-tabs`.
- Buvette : `.seg` (16 + 77 règles), `.segt`, `.seg.haut`, `.bar-tabs`, `.me-tabs`.
- Variantes et états : `.on`, `[aria-selected="true"]`, `[aria-current="page"]`, `.seg-out`, `.seg-in`, `.haut`.
- Règle de design commune (docs/regles-design.md) : actif = fond de la boîte, contour noir, liseré citron, picto + titre, compact dès 4. Elle est écrite à plusieurs endroits (`ds.css:316-345`, `dojo-ui2.css`, `dojo-sport.css`, `pista-sport.css`).

### 3.4 Actions

| Variante | /Pista | /Dojo | /Buvette |
|---|---|---|---|
| Défaut | `.btn` = neutre | `.btn` = **principal** (fond accent) | `.btn` = **principal** |
| Principal | `.btn.primary`, `.btn.accent`, `.btn.lime` (3 noms) | `.btn` | `.btn` |
| Secondaire | `.btn.ghost` | `.btn.ghost`, `.btn.sec`, `.btn.line` | `.btn.ghost`, `.btn.sec` |
| Danger | `.btn.danger` | `.btn.danger` | `.btn.danger` |
| Tailles | `.sm`, `.lg` | `.sm`, `.xs`, `.full` | `.sm`, `.xs`, `.full` |
| États | `:disabled`, `:active` | `[disabled]`, `:active`, `.on`, `[data-niv]` | idem |
| Icône seule | `.ps-ib`, `.r-ib`, `.ab-btn` | `.ib` | `.ib` |

Même mot, deux sens : `.btn` sans variante est le bouton neutre dans /Pista et le bouton principal dans /Dojo et /Buvette. `.sm` désigne à la fois un bouton petit, un titre petit (`.tilt.sm`) et, voisin, `.small` un texte.

### 3.5 Formulaires

- Pista habille les balises nues (`input`, `select`, `textarea`, `label`, `input[type=checkbox]` en interrupteur) et ajoute `.form`/`.span2` (grille 2 colonnes). C'est la seule appli à styler des balises sans classe.
- Dojo et Buvette passent par `.fld` (étiquette `label`/`.lb` + saisie) ; `club.css:20` impose `font-size: 16px !important` à toutes les saisies (anti-zoom iOS).
- `ds.css` propose `.r-field`, `.r-input`, `.r-select`, `.r-textarea`, `.r-selectw`, `.r-switch`, `.r-check` : adoptés seulement dans les pages d'inscription, de réservation et de compte de Pista (`inscrire`, `reserver`, `compte-public.js`).
- Trois dessins d'interrupteur : case native habillée (Pista), `button.tg` (Dojo/Buvette, `ds.css:303`), `.r-switch` (`ds.css:132`, 0 emploi).

### 3.6 Données

- **Étiquettes** : `.tag` (variantes `.padel`, `.tennis`, `.loc`, `.ac`, `.ok`, `.live`, `.cost`…), `.chip` (filtre cliquable), `.pill`, `.bd` (badge de l'élève, `ui/1-briques.js:62`), `.st` (statut en capitales), `.pit`. 6 mots pour « petite étiquette arrondie ».
- **Listes** : `.item` (ligne de menu/profil, filet bas), `.lis`/`.li` (liste d'écran), `.row` (ligne flex), `.menu button`, `.colist`/`.corow` (Dojo).
- **Calendrier** : Pista (`.cal`, `.day`, `.ev`, `.ps-month`, `.agd-*`) ; club (`.calh`, `.coday`, `.tl-month`, helpers `evCard`, `evDay`, `evDays`, `evHead` dans `ui/1-briques.js:116-160`).
- **Jauges** : `.ring` (anneau, club), `.r-gauge` (ds), `.ps-bar`/`.acc-bar`/`.cv-bar` (Pista).
- **Avatar** : `av(id)` génère la pastille (photo, initiales, teinte `--h`) ; Pista a `.avatar` et `.r-av` séparés.

### 3.7 Retours

- **Toast** : un seul `toast(msg, undo)` côté club (295 appels) ; /Pista recopie `function toast(t){…}` dans `animation.html:141`, `championnats.html:70`, `interne.html:174` (76 appels), sans « Annuler ».
- **Annuler 5 s** (règle DA sport) : seulement club.
- **État vide** : `empty(icn, t, s)` et `emptyCard()` côté club ; côté Pista `.etat-vide` (ds.css:394) et `.empty`.
- **Alertes** : `.alert` + `.err`/`.warn`/`.info` (Pista), `.nban` (bandeau notification club), `.note`.
- **Chargement** : aucun composant. **Cloche** : pas de composant dédié, c'est un `.ib` avec pictogramme et compteur.

### 3.8 Pictogrammes, logos, motif

- Pista : `public/js/pictos.js` (29 pictos décorant les titres de cartes), `rail.js` (`ICONS`), 139 `<svg>` en ligne dans 27 fichiers (`editor.html` 35, `editor.js` 16, `dashboard.html` 10, `landing.html` 9…).
- Club : table `I` (`data.js:4-56`, 48 pictos + 18 ajoutés ailleurs), appel `ic('nom')` (76 noms utilisés), 31 `<svg>` en ligne.
- Logos : `club/logo.js` (une image encodée dans le code), `club/img/*` (Buvette, Dojo), `public/img/*`.
- Motif : trois mécanismes (`--fond` Pista, `.motif` + `--mk/--ma/--mi` club, `--motif-op` des deux feuilles sport).

### 3.9 Typographie

| Rôle | /Pista | /Dojo | /Buvette |
|---|---|---|---|
| Police d'affichage | `--f-display` : Anton puis Barlow Condensed (sport) | `--f-display` : Anton puis Barlow Condensed (sport) | `--f-display` : Anton |
| Police des étiquettes | `--f-label` (146 usages) | `--f-sub` (85) + `--f-label` (32) | `--f-sub` (79) + `--f-label` (36) |
| Police du texte | `--f-body` Work Sans | `--f-body` | `--f-body` |
| Tailles | `font-size` : 20 valeurs, 129 en px dans `pista.css`, aucune variable | 42 valeurs, `--t1/t2/t3` (13/15/17) utilisées 19 fois | 31 valeurs, `--t1..t3` utilisées 18 fois |

### 3.10 Jetons (variables CSS)

Rôle par rôle, les noms rencontrés et le nombre d'usages `var(…)` dans la chaîne active (Pista / Dojo / Buvette) :

| Rôle | Noms différents pour le même rôle | Usages P / D / B |
|---|---|---|
| Fond de l'appli | `--c-bg` (ds), `--bg` (JS et feuilles), `--ui-bg` (alias `pista.css:19`, orphelin) | 24+6 / 59+1 / 55+2 |
| Fond de carte | `--c-surface`, `--card`, `--ui-surface`, `--niv-a`, `--sp-carte` | 81+31+5 / 153+6+8 / 103+2+0 |
| Fond de sous-boîte | `--c-surface-2`, `--card2`, `--ui-surface-2`, `--niv-b`, `--sp-sous`, `--c-surface-sub` | 61+1+38 / 92+1+54+1 / 62+2+0+1 |
| Fond de champ | `--c-field`, `--field`, `--ui-field`, `--ui-sunken` | 2+3 / 3+1 / 2+1 |
| Trait et ombre dure | `--c-ink`, `--ink`, `--ui-ink`, `--ui-border`, `--ui-border-2`, `--ui-hard`, `--sp-noir`, `--sp-contour`, `--dk`, `--c-dark` | 208+49+110 / 232+110+89 / 229+0+64 |
| Texte | `--c-text`, `--fg`, `--ui-text` | 87+57 / 184+3 / 96+4 |
| Texte atténué | `--c-muted`, `--muted`, `--ui-text-mut`, `--ui-text-mut2` | 105+30 / 146+2 / 108+6 |
| Accent (action) | `--c-accent`, `--accent`, `--accent-bg`, `--ui-accent`, `--hot`, `--lime`, `--c-lime`, `--sp-lime`, `--co-lime`, `--sp-rouge`, `--ui-lime`, `--accent2` | `--c-lime` 77, `--sp-rouge` 47 / `--accent` 161, `--hot` 38, `--c-lime` 63, `--sp-lime` 56 / `--accent` 107, `--hot` 29, `--c-lime` 27 |
| Texte d'accent (sur-titres) | `--c-kick`, `--kick`, `--ui-accent-text` | 62+9 / 10+1 / 13+3 |
| Carte « à la une » | `--c-hero`, `--hero`, `--ui-inverse`, `--ui-bordeaux`, `--hero-sh`, `--c-hero-sh` | 10+2 / 2+1 / 2+1 |
| Menu | `--c-menu`, `--menu`, `--c-menu-2`, `--menu2`, `--ui-side-bg`, `--dj-rail`, `--dj-sub`, `--co-rail`, `--co-side`, `--on-menu`, `--menu-act` | 3+14 / 2+3+2+3 / 5+1 |
| Grand rayon | `--rad`, `--r`, `--ui-r` | 18 / 6+15 / 6+9 |
| Petit rayon | `--rad-sm`, `--rb`, `--ui-r-sm` | 35 / 15+30 / 17+31 |
| Rayon pilule | `--rad-pill`, `--rpill`, `--ui-r-pill` | 18 / 10+6 / 10+5 |
| Ombre | `--sh`, `--sh-sm`, `--sh-hero`, `--ui-sh`, `--ui-sh-sm`, `--ui-shadow`, `--sp-ombre`, `--ram-hard` | 33+44+4 / 32+53+8 / 36+51 |
| Épaisseur de trait | `--bw`, `--ui-bw` | 184 / 222 / 201 |
| Polices | `--f-display`/`--display`, `--f-label`/`--f-sub`/`--label`, `--f-body`/`--body` | voir 3.9 |
| Espaces | `--s1..--s6` (ds), `--gut` (ds) | `--s2` 107, `--s3` 70, `--s4` 60 / 20, 19, 10 / 20, 18, 10 |
| Tailles de texte | `--t1`, `--t2`, `--t3` (club seulement) | 0 / 19 / 18 |
| Rose et vert fixes | `--c-pink`/`--pink`/`--ui-pink`/`--accent2`, `--c-green`/`--green`/`--ui-green`/`--ui-switch` | 64 et 31 / 43 et 24 / 38 et 25 |
| Motif | `--fond`/`--fond-acc` (Pista), `--mk`/`--ma`/`--mi`/`--mc` (club), `--motif-op`, `--pct` | — |
| Largeur du menu | `--rail-w`, `--side-w` (Pista), `--side`, `--sub` (club), `--co-side`… | — |
| Palettes de teintes en dur | `--p-*` (3, Pista), `--b-*` (33 dans `dojo.css:13`, 21 dans `club.css:13`, 21 dans `app.css`) | — |

Couches de définition. Au chargement, le JS du club (`app/2-couleurs.js`, `coach/3-actions.js:736-755`) pose `--bg`, `--card`, `--ink`, `--accent`, `--hot`, `--menu`, `--hot-tx`… puis `ds.css` les renomme en `--c-*` (`--c-bg: var(--bg, #F1ECE3)`), puis `pista.css:19-30` les renomme encore en `--ui-*`. Trois noms pour une valeur, avec une valeur de secours codée en dur à chaque étape.

Autres variables : `--lvl`, `--frc` (niveau), `--c-ico`, `--h` (teinte d'avatar), `--cowg`, `--ph`, `--agd-head`, `--bz`.

### 3.11 Surcouches : combien de fois un composant est redéfini

Nombre approximatif de règles CSS qui visent la classe, par feuille (la ligne donne le total et le nombre de feuilles concernées) :

| Composant | /Pista | /Dojo | /Buvette |
|---|---|---|---|
| `.btn` | ds 2 + pista 20 + sport 18 = **40** (3 feuilles) | ds 2 + dojo 57 + ui2 6 + sport 37 = **102** (4) | ds 2 + club 49 = **51** (2) |
| `.card` | 2 + 35 + 10 = **47** (3) | 2 + 47 + 6 + 30 = **85** (4) | 2 + 52 = **54** (2) |
| `.seg` | 16 + 7 + 13 = **36** (3) | 16 + 76 + 15 + 25 = **132** (4) | 16 + 77 = **93** (2) |
| `.tabs` (barre du bas) | — | 71 + 6 + 19 = **96** (3) | **61** (1) |
| `.tag` | 27 + 14 = **41** (2) | 30 + 5 + 6 = **41** (3) | **16** (1) |
| `.chip` | 8 + 4 = **12** | 32 + 4 + 7 = **43** (3) | **34** (1) |
| `.on` (actif) | 7 + 29 + 15 = **51** (3) | 7 + 37 + 5 + 26 = **75** (4) | 7 + 24 = **31** (2) |
| `.sheet` | 4 (1) | 28 + 2 + 35 = **65** (3) | **29** (1) |
| `.av` | **2** | 73 + 2 + 16 = **91** (3) | **66** (1) |
| `.item` | — | 29 + 3 + 10 = **42** (3) | **17** (1) |
| `.ib` | — | 32 + 18 = **50** (2) | **24** (1) |
| `.row` | 15 + 5 = **20** | 9 + 4 = **13** | **7** |

Le Dojo cumule donc 4 couches : `ds.css` (socle) → `dojo.css` (copie de club.css) → `dojo-ui2.css` (nouvelle organisation, 209 sélecteurs `[data-ui]`) → `dojo-sport.css` (DA sport, 654 sélecteurs `[data-da]`). Pista en cumule 3, Buvette 2. S'y ajoutent le moteur `empilement.js` (`!important` injectés) et 17 règles `:root:root` (`ds.css`) + 5 (`dojo.css`) + 8 (`dojo-ui2.css`) + 9 (`club.css`) pour gagner en priorité.

Axes de variation pilotés par attributs sur `<html>` : `data-theme`/`data-mode` (jour/nuit), `data-da` (sport), `data-ds` (nouvelle feuille), `data-ui` (organisation Dojo), `data-style` (épuré / street dosé / full street), `data-coins` (droits / arrondis), `data-fond` (motif), `data-texte` (taille), `data-nuit`, `data-motif`, `data-compact`. Ils se combinent dans les feuilles : une même règle doit parfois être pensée pour 4 ou 5 axes.

---

## 4. Doublons et incohérences

### 4.1 Plusieurs classes pour la même chose

| # | Ce que fait la classe | Noms qui le font | Où |
|---|---|---|---|
| D1 | Fenêtre | `.modal`, `.modal-box`, `.pmodal-box`, `.sheet-box`, `.r-sheet`, `.lg3-box`, `.nvdlg` ; `.sheet` | Pista ×7 ; club ×1 |
| D2 | Intercalaires / onglets | `.r-itabs`, `.ps-itabs`, `.tsec-tabs`, `.nvtabs`, `.seg.haut`, `.u2itabs`, `.u2elseg`, `.fotabs`, `.covtabs`, `.me-tabs`, `.bar-tabs` | 11 noms |
| D3 | État vide | `.etat-vide`, `.empty`, `.vide`, `.vide-m`, `.r-empty`, `.ch-empty`, `.ps-fvide`, `.rtvide`, `.rtfr-vide` | 9 noms |
| D4 | Alerte, bandeau d'info | `.alert`, `.err`, `.warn`, `.info`, `.r-alert`, `.alerte`, `.note`, `.nban`, `.ps-bandeau`, `.rgpd-note` | 10 noms |
| D5 | Petite étiquette arrondie | `.tag`, `.chip`, `.pill`, `.bd`, `.st`, `.pit`, `.r-tag`, `.r-pastille`, `.st-badge` | 9 noms |
| D6 | Bouton pictogramme | `.ib`, `.r-ib`, `.ps-ib`, `.ab-btn`, `.ic` | 5 noms |
| D7 | Bouton principal | `.btn.primary`, `.btn.accent`, `.btn.lime`, `.btn` seul, `.btn.hot`, `.r-btn` | 6 écritures |
| D8 | Bouton secondaire | `.btn.ghost`, `.btn.sec`, `.btn.line`, `.r-btn--sec` | 4 |
| D9 | Carte | `.card`, `.r-card`, `.r-box`, `.tcard`, `.lcard`, `.dcard`, `.pcard`, `.ucard`, `.profile-box` | 9 |
| D10 | Bento | `.r-bento`, `.ps-bmain`, `.cobento`, `.bento2` (+ `cobmain`/`cobside`, `bmain`/`bside`) | 4 versions |
| D11 | Tuile | `.tile`, `.cotile`, `.bvtile`, `.ps-tpls` | 4 |
| D12 | Interrupteur | case native habillée, `button.tg`, `.r-switch` | 3 dessins |
| D13 | Sur-titre | `.eyebrow`, `.kicker`, `.coey`, `.r-surtitre`, `.ps-lbl` | 5 |
| D14 | Grand chiffre | `.big`, `.sc`, `.sp-score`, `.an-sc`, `.tscore`, `.r-chiffre` (0 emploi), `.r-stat__num` | 7 |
| D15 | Avatar | `.avatar`, `.av`, `.r-av` | 3 |
| D16 | Compteur | `.cnt`, `.un`, `.r-count` | 3 |
| D17 | Grille | `.grid`, `.grid2`, `.g-2`, `.two`, `.ps-grid`, `.form`, `.r-grid` (0 emploi) | 7 |
| D18 | En-tête de page | `.phead`, `.page-h`, `.ptitle`, `.top-t`, `.top`, `.cohd`, `.bvh`, `.r-head` | 8 |
| D19 | Toast | fonction `toast()` du club (1) ; `toast()` recopiée dans 3 pages Pista | 4 copies |
| D20 | Texte atténué / petit | `.muted`, `.small`, `.sm`, `.hint`, `.meta`, `.lbl` | `.sm` = bouton petit ET titre petit |

### 4.2 Sens ambigus ou trompeurs

- `.btn` : neutre dans Pista, principal dans Dojo/Buvette.
- `--c-lime` : rouge dans Pista (`#FF3D6B`, puis `#ED254E` en sport), citron `#E0F50A` dans `ds.css`, citron `#C6FF34` dans `dojo-sport.css`.
- `--ui-bordeaux` vaut `--c-hero` (noir en DA sport) ; `--ui-accent2` vaut du rose en Pista rouge.
- `--accent` en Dojo : défini par le JS (couleur du club), puis forcé par `dojo-sport.css:775` à `--sp-second` (lui-même non défini dans les feuilles, posé par `13-sport.js`).
- `.primary` et `.accent` (16 règles chacun dans Pista) : même rôle, deux noms.
- `.on` : 40 contextes différents pour « actif ».
- `.sm` : bouton petit, titre petit (`.tilt.sm`).
- `ds.css` : en-tête « aucun `!important` » mais 17 `!important`, et la section 3 de `ds.css` (lignes 300-453) contient des rustines propres au Dojo (`obj*`, `rtfr-*`, `e-*`, `cohero`).
- `--line` : 78 usages en Dojo, 48 en Buvette, défini uniquement dans `app.css:5` (feuille d'héritage non chargée) → sans valeur dans la chaîne active.

### 4.3 Valeurs codées en dur au lieu de variables

| Mesure | /Pista | /Dojo | /Buvette |
|---|---|---|---|
| Couleurs `#hex` dans les feuilles | 208 (56 différentes) | 327 (69 différentes) | 139 (27 différentes) |
| `border-radius` en px | 88 (sport) | 127 (125 en sport) | 2 |
| `box-shadow` écrits à la main | 234 règles, 37 valeurs | 334, 88 valeurs | 205, 54 valeurs |
| `font-size` en px | 129 (`pista.css`) + 15 | 259 + 28 + 24 | 243 |
| `gap` : valeurs différentes | 53 | 35 | 28 |
| Points de rupture | 720/721, 1024, 1100, 1279, 900, 1000 | 1023/1024, 480, 600, 640, 700, 768, 1100 | 1023/1024, 480, 600, 768, 1100 |

Les feuilles sport définissent les variables (`--rad: 24px`, `--sh: 3px 3px 0 …`) mais continuent d'écrire les valeurs en dur dans leurs règles : changer `--rad` ne suffit donc pas à changer un coin.

### 4.4 Copies entre fichiers

- `dojo.css` ↔ `club.css` : 584 classes communes, ~2 400 lignes dupliquées dans l'esprit.
- `pista-sport.css` ↔ `pista.css` : 191 de ses 242 classes y sont déjà ; `dojo-sport.css` ↔ `dojo.css` : 175 sur 280 ; `dojo-ui2.css` ↔ `dojo.css` : 71 sur 220.
- Fonctions JS : `toast()` copié dans les pages Pista ; markup de modale reconstruit page par page.
- 10 pages Pista avec leurs styles internes (≈ 77 Ko) : mêmes composants redéfinis (`.btn`, `.card`, `.field`…).
- Feuilles d'héritage club : `app.css` + `ram.css` + `buvette.css` + `coach/coach.css` + `coach/dojo.css` redéfinissent presque tout le club avec 1 533 `!important`.

---

## 5. Pistes de nettoyage faciles (sans rien changer au rendu)

1. Retirer ou archiver les 6 feuilles orphelines de /Pista (153 Ko, 317 `!important`) : aucune page ne les charge.
2. Décider du sort de `?ds=0` (retour arrière) : 300 Ko et 1 533 `!important` pour un secours.
3. Définir `--line` dans `ds.css` (ou remplacer ses 126 usages par `--c-off`) : à valider à l'écran.
4. Sortir `toast()` des pages Pista dans un fichier commun.
5. Sortir les 77 Ko de `<style>` des 10 pages Pista vers des feuilles.

---

## 6. Première proposition de socle commun (ne rien coder)

Principe : le socle existe déjà à moitié (`club/ds.css`, 93 classes `r-*`, jetons `--c-*`). Plutôt que d'inventer, le compléter et le faire adopter : une seule feuille de jetons + une seule feuille de composants, la DA (sport, néo-brutaliste, à venir) n'étant qu'un jeu de valeurs de jetons, jamais une feuille qui redéfinit des composants.

### 6.1 Jetons partagés (un nom par rôle)

| Famille | Jetons proposés |
|---|---|
| Fonds | `--c-bg`, `--c-surface`, `--c-surface-2` (sous-boîte), `--c-field`, `--c-off` |
| Textes | `--c-text`, `--c-muted`, `--c-kick` (sur-titre), `--c-on-accent`, `--c-on-hero`, `--c-on-menu` |
| Traits | `--c-ink` (contour noir), `--bw` |
| Accent | `--c-accent` (action, actif, direct), `--c-accent-2` (secondaire) ; plus de `--c-lime` ni `--sp-*` ni `--hot` |
| États | `--c-ok`, `--c-warn`, `--c-danger`, `--c-info` (aujourd'hui `--c-green`, `--c-orange`, `--c-pink`, rien) |
| Carte et menu | `--c-hero`, `--c-menu`, `--c-menu-act` |
| Formes | `--rad` (carte), `--rad-sm` (bouton, champ, puce), `--rad-pill` |
| Ombres | `--sh` (boîte principale), `--sh-sm` (bouton), `--sh-hero` |
| Espaces | `--s1` à `--s6` (4, 8, 12, 16, 22, 28) appliqués partout, `--gut` |
| Texte | `--f-display`, `--f-label`, `--f-body` ; `--t1` à `--t6` (12 à 30 px) |
| Ruptures | 2 seulement : 720 px (téléphone) et 1024 px (ordinateur) |
| Menus | `--rail-w`, `--sub-w` |

Les alias `--ui-*`, `--bg`, `--card`, `--r`, `--rb`, `--rpill`, `--f-sub`, `--display`, `--label`, `--body`, `--sp-*` disparaissent après migration.

### 6.2 Composants du socle (un nom de classe par composant)

| Famille | Composants du socle |
|---|---|
| Mise en page | `r-app` (coque), `r-rail` (menu latéral) + `r-sub`, `r-bottom` (barre du bas), `r-head` (en-tête de page), `r-page`, `r-bento` (+ `__main`, `__side`), `r-grid` (`--2`, `--3`), `r-stack`, `r-row-wrap`, `r-motif`, `r-splash` |
| Conteneurs | `r-card` (+ `--une`, `--flush`, `__head`), `r-box` (sous-boîte, posée par `empilement.js`), `r-sheet` (fenêtre ; sur téléphone panneau du bas), `r-itabs` (intercalaires), `r-fold` (repliable), `r-tile` (tuile) |
| Navigation | `r-tabs` (segments, `--full`), `r-back` |
| Actions | `r-btn` (+ `--sec`, `--danger`, `--sm`, `--full`), `r-ib` (+ `--accent`), `r-fab`, `r-lien`, `r-actions` (groupe) |
| Formulaires | `r-field` (+ `__aide`, `__err`), `r-input`, `r-select`, `r-textarea`, `r-check`, `r-radio`, `r-switch`, `r-range`, `r-search`, `r-filtres` |
| Données | `r-stat` (chiffre clé), `r-list` + `r-row` (`__ic`, `__txt`), `r-table`, `r-tag` (+ `--padel`, `--tennis`, `--live`, `--ok`…), `r-pastille`, `r-count`, `r-av` (+ `--sm`, `--lg`), `r-gauge`, `r-cal`, `r-frise`, `r-niveau`, `r-msg` |
| Retours | `r-toast` (+ `__undo`), `r-empty`, `r-alert` (+ `--warn`, `--err`), `r-spinner` (nouveau) |
| Pictos et logos | `r-ic` (une seule bibliothèque SVG, un fichier), `r-logo` |
| Texte | `r-titre`, `r-sous-titre`, `r-surtitre`, `r-petit`, `r-muted`, `r-nom`, `r-chiffre`, `r-surligne` |
| États | `.is-on` (actif), `.is-open`, `.is-disabled`, `.is-focus` (déjà présents dans `ds.css`) |

Total : une quarantaine de composants, contre 70 lignes dans le tableau transversal et plus de 1 000 classes aujourd'hui.

### 6.3 Règles transversales à écrire une seule fois

1. **Boîtes empilées** (sous-boîte, contour noir, une seule ombre) : déjà dans `club/empilement.js`, à garder commun.
2. **Un seul bouton principal par zone**, contour noir sur tous les boutons, ombre dure seulement sur le principal.
3. **Annuler 5 s** après toute suppression : dans `r-toast`.
4. **État vide** : pictogramme, titre, une phrase, un bouton (`r-empty`).
5. **Intercalaires** : actif au fond de la boîte, liseré, compact dès 4 (`r-itabs`).
6. **Pas de clair sur l'accent** : porté par `--c-on-accent` seulement.
7. **Une DA = un fichier de jetons** (`jetons-sport.css`, `jetons-brutaliste.css`), jamais de règles de composants.

### 6.4 Ordre de migration suggéré (pour plus tard)

1. Poser une feuille de jetons unique et migrer les noms de variables (`--ui-*` d'abord, c'est le plus facile : seules les feuilles orphelines l'utilisent).
2. Retirer les feuilles orphelines et décider du retour arrière `?ds=0`.
3. Choisir pour chaque composant du tableau 2 la version qui gagne, la mettre dans `ds.css`, faire pointer les 3 applis dessus (commencer par les composants à usage élevé : bouton, carte, étiquette, intercalaires, fenêtre, état vide, toast).
4. Fusionner `dojo.css` et `club.css` dans un fichier club commun, ne garder dans le Dojo que les classes réellement propres (planning, élèves, cycles).
5. Fondre `pista-sport.css` et `dojo-sport.css` dans les composants (les valeurs passent dans les jetons), puis supprimer les `!important` devenus inutiles.
