# Comment c'est construit

## Pas d'outil entre le code et le jeu

Le navigateur lit directement les fichiers de `src/` : ce sont des modules JavaScript ordinaires. Il n'y a ni bibliothèque, ni étape de fabrication pour jouer sur son ordinateur. La mise en ligne copie les fichiers et ajoute une version à chaque adresse, pour que les mises à jour arrivent tout de suite (`outils/construit.mjs`).

## Le chemin d'une image

`boucle.js` tourne soixante fois par seconde. Elle fait avancer le temps, puis redessine l'écran indiqué par `etat.phase` :

| `etat.phase` | Ce qu'on voit                                  | Où                    |
| ------------ | ---------------------------------------------- | --------------------- |
| `accueil`    | le logo et les pièces qui tombent              | `ecrans/accueil.js`   |
| `profil`     | les points et les compteurs                    | `ecrans/profil.js`    |
| `modes`      | mode histoire ou mode libre                    | `ecrans/modes.js`     |
| `globe`      | toutes les capitales vues de haut              | `ecrans/globe/`       |
| `capitale`   | la carte d'une capitale et le panneau des jeux | `ecrans/capitale/`    |
| `decompte`   | 3, 2, 1                                        | `ecrans/jeu/`         |
| `jeu`        | la partie                                      | `ecrans/jeu/`         |
| `fin`        | la grille qui tombe, puis le bilan             | `ecrans/jeu/bilan.js` |

Ce qui bouge est dessiné sur une seule toile. Les boutons, les étiquettes et les cartes de texte sont du HTML posé par-dessus.

## Deux objets partagés

`etat.js` contient `etat` (où l'on en est) et `anim` (ce qui est en train de bouger). Tous les modules les lisent et les modifient. Rien n'y est sauvegardé : la progression est dans `sauvegarde/`.

## Le moteur ne sait rien de l'écran

`moteur/` ne contient que les règles. Chaque geste rend la liste de ce qui vient de se passer : cases remplies, blocs partis, objets ramassés, bombes explosées. `ecrans/jeu/animations.js` en fait des images et des sons. C'est ce qui permet de tester les règles sans navigateur.

Les pièces d'un jeu viennent toujours dans le même ordre : le hasard part d'une graine écrite dans le jeu (`graine`). On peut donc apprendre un jeu, comme une piste.

## Les blocs

Une case vaut 0 si elle est vide, 1 à 5 pour une couleur, 6 pour l'acier gris, 7 ou 8 pour un bloc nacré qui porte un objet. À côté, un second tableau de 64 cases dit quel effet elle porte : gel, chrono, bloc doré, bloc lumière, bombe. Tous les nombres du jeu sont dans `moteur/reglages.js`.

## La progression

`sauvegarde/sauvegarde.js` la garde dans le navigateur. `main`, `staging` et l'ordinateur ont chacun la leur. Celle de `staging` part de la vraie, sans jamais y toucher.

Quand deux copies se rencontrent, `fusionne` garde le meilleur de chacune : on ne peut pas perdre une médaille. C'est ainsi que la progression suit le joueur d'un appareil à l'autre ([les comptes](comptes.md)).

Le numéro d'une localisation sert de clé dans la progression. **On n'insère donc jamais une localisation au milieu de la liste**, et on ne change pas l'ordre des jeux.

## Les images

Elles sont dessinées en 3D puis rangées dans `assets/images/`. Les capitales ont chacune une carte, un masque (ce qui passe devant le vélo) et, pour chaque localisation, un plateau et une planche de deux objets. L'accueil n'attend que Rotterdam ; le reste arrive derrière.

## Le plein écran sur iPhone

Ouvert depuis l'écran d'accueil, le jeu occupe tout l'écran. Le ciel passe derrière l'heure et la batterie, mais rien d'utile n'y est placé : `body` garde la marge de sécurité que donne iOS. Une règle de `styles/base.css` contourne un défaut d'iOS qui laissait une bande vide en bas. Elle ne peut se vérifier que sur un vrai iPhone.

## Sans réseau

Une fois le jeu ouvert, `src/hors-ligne.js` envoie à `service.js` la liste de tout ce que la visite a chargé, et le navigateur le garde. La page elle-même est toujours demandée au réseau d'abord : une mise à jour arrive donc à l'ouverture suivante. Les capitales jamais ouvertes ont encore besoin du réseau la première fois.
