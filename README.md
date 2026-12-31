# KUB

Un jeu de blocs à jouer seul, dans le navigateur. On pose des pièces sur une grille de 8 × 8, on casse des lignes, on gagne des médailles, et les médailles ouvrent des capitales vues du ciel : Rotterdam, Bruxelles, Paris, la Bretagne.

|             | Adresse                                      | Branche   |
| ----------- | -------------------------------------------- | --------- |
| **Le jeu**  | https://benjamindev17.github.io/KUB/         | `main`    |
| **L'essai** | https://benjamindev17.github.io/KUB/staging/ | `staging` |

Sur téléphone, « Ajouter à l'écran d'accueil » l'installe comme une application.

## Changer quelque chose

1. On travaille sur `staging`. Chaque envoi est vérifié, puis paraît à l'adresse d'essai en deux minutes environ.
2. On essaie sur son téléphone. La progression de l'essai est à part : elle ne touche jamais la vraie.
3. Quand c'est bon, on fusionne `staging` dans `main`. Le vrai jeu se met à jour.

Rien n'arrive dans `main` sans être passé par `staging`.

## Sur son ordinateur

Il faut [Node](https://nodejs.org) 22 ou plus récent, et rien d'autre : le jeu n'a aucune dépendance.

```sh
npm run jeu        # http://localhost:8080
npm test           # les règles, les données, la progression
npm run verifie    # tout ce que GitHub vérifie
```

## Où trouver quoi

```
index.html             la page
service.js             garde le jeu sur l'appareil, pour jouer sans réseau
src/
  main.js              le départ
  boucle.js            ce qui se passe à chaque image
  etat.js              ce que tout le jeu partage
  moteur/              les règles, sans aucun affichage
  capitales/           une capitale par dossier : ses jeux, ses décors, ses airs, sa piste cyclable
  ecrans/              un dossier ou un fichier par écran
  affichage/           les images, les blocs, les étincelles
  sons/                les sons, fabriqués par le calcul
  sauvegarde/          la progression et ce qu'elle ouvre
  compte/              la connexion Google et la progression en ligne
  outils/              petites fonctions communes
styles/                une feuille par écran
assets/                les images et les icônes
tests/                 node --test
outils/                le serveur local et la mise en ligne
firebase/              les règles de la base de données
```

Pour aller plus loin : [comment c'est construit](docs/architecture.md), [les comptes](docs/comptes.md), [ajouter une localisation](docs/ajouter-une-localisation.md).
