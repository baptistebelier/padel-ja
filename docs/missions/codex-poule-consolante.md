# Mission pour Codex : poule de consolante dans /Pista (18/12/2026)

Rédigée par Claude pour Baptiste. Réponds et écris en français. Lis d'abord `AGENTS.md` et `CLAUDE.md`.

## La demande de Baptiste (juge-arbitre)

Dans un tournoi /Pista avec un scénario de programmation (8 à 16 paires, 4 terrains), par exemple **11 paires** :
le tableau de consolante (perdants du 1er tour) peut avoir un nombre impair de paires. Aujourd'hui, avec 3 perdants,
l'appli fait un mini-tableau où une paire est exempte et attend le vainqueur des deux autres. Règle FFT : chaque paire
doit jouer **au moins 3 matchs**. Baptiste veut :

1. **Une poule à la place du tableau avec exempt** quand une partie de la consolante a un nombre impair de paires
   (cas clé : 3 paires → poule de 3, chacun contre chacun, 3 matchs, 2 matchs par paire). Par défaut pour 3 paires si
   c'est cohérent avec le code ; sinon une option bien visible dans les réglages de formule / scénario.
2. **Clair dans la programmation** : les matchs portent le libellé « Consolante · Poule » partout (agenda des
   terrains, cartes de match, écran TV, PDF), programmés comme les autres (créneaux, terrains, repos).
3. **Classement de la poule** : victoires, puis point-average aux **sets** (sets gagnés − perdus), puis aux **jeux**
   (jeux gagnés − perdus), puis confrontation directe. Si un classement de poule existe déjà (formule « poules + TF »),
   réutilise-le, vérifie cet ordre et corrige-le pour toutes les poules. Affiche le classement de cette poule dans
   l'onglet Tableaux comme les autres poules.

## Où chercher

`public/js/editor.js`, `public/editor.html`, `public/js/*.js`, `public/print.html`, `public/js/tv.js`, et `lib/`
(cherche « scénario », « scenario », « consolante », « TMC », « exempt », « bye », « poule »). Voir aussi
`docs/etat.md`.

## Règles

- Changements minimaux, style du code existant (compact ; Prettier seulement dans `club/`). Aucune dépendance npm.
  Pas d'emoji. Ne touche pas à `club/`.
- Tests unitaires dans `test/` : 3 perdants → poule de 3 matchs ; classement (victoires, sets, jeux, confrontation) ;
  11 paires → chaque paire joue au moins 3 matchs (ou explique précisément le cas qui ne le permet pas).
- `npm test` doit passer à 100 %. Puis tests d'écran de /Pista :
  `node --test --test-timeout=90000 --test-name-pattern="Pista|tournoi|programmation|scénario" ecrans/*.ecran.mjs`
  (plusieurs minutes, sans `timeout` autour).
- Si tout est vert : commit en français, puis `git fetch origin && git rebase origin/main && git push origin HEAD:main`
  (le hook relance `npm test`). **Ne pousse pas si un test échoue.**
- Ajoute 3 lignes dans `docs/etat.md` : ce qui a été fait, à vérifier par Claude.

## Rapport à Baptiste (court)

Ce qui change à l'écran, où se trouve l'option, la règle de classement, les résultats des tests, le commit envoyé.
