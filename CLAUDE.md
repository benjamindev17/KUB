# KUB : consignes pour travailler sur ce dépôt

## Règles

- **Jamais de changement dans `main` sans l'accord du propriétaire du dépôt.** On travaille sur `staging` ; il essaie ; il décide.
- Simplicité d'abord : à l'écran comme dans le code. Très peu d'informations affichées. Aucune dépendance sans une vraie raison.
- Ce dépôt est public : aucune donnée personnelle, aucune clé secrète, aucune progression réelle de joueur.
- Ne pas changer l'aspect des blocs. Une nouvelle disposition de pièce arrive sans annonce, ni en jeu, ni dans la notice.
- Le diamant est secret : rien ne le montre à un joueur qui n'en a pas. Le platine est l'objectif visible.

## Les mots du jeu

À l'écran, dans le code et dans les textes :

- une **capitale** (Rotterdam, Bruxelles, Paris, Bretagne) contient des **localisations**, qui contiennent huit **jeux** ;
- la **vue globe** montre toutes les capitales ;
- **mode histoire**, **mode libre** ;
- médailles : bronze, argent, or, platine, diamant (1 à 5 points) ; le **patch** est la médaille moyenne d'une localisation finie.

On n'écrit ni « monde », ni « niveau », ni « ville ».

## Le code

- En français, avec les mots du jeu. Modules JavaScript natifs, sans bibliothèque ni compilation.
- `npm run range` met en page, `npm run relis` cherche les erreurs, `npm test` vérifie les règles. `npm run verifie` fait tout.
- Les commentaires disent **pourquoi**, ou ce qu'une fonction promet. Pas ce que la ligne fait déjà.
- `moteur/` ne touche jamais à la page. Ce qui est partagé passe par `etat.js`. Les importations circulaires entre écrans sont permises, car rien ne s'appelle pendant le chargement des modules.
- Tous les nombres d'équilibrage sont dans `moteur/reglages.js` ou dans le fichier du jeu concerné.
- Le numéro d'une localisation et le rang d'un jeu sont des clés de sauvegarde : ne jamais les décaler.
- Une forme de pièce s'ajoute toujours à la fin de `moteur/pieces.js`, sinon tous les tirages changent.

## Les comptes

- On joue avec un compte Google, sauf sur l'ordinateur de développement. Le jeu doit rester jouable sans réseau une fois connecté.
- La fiche d'un joueur ne contient que sa progression. Y ajouter un champ demande de changer `firebase/firestore.rules` et de publier ces règles d'abord. Voir `docs/comptes.md`.

## Mettre en ligne

`staging` et `main` partent ensemble sur GitHub Pages par `.github/workflows/mise-en-ligne.yml`. Un envoi sur `staging` suffit pour mettre à jour l'adresse d'essai. Voir `README.md`.
