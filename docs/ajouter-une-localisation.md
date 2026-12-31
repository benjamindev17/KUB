# Ajouter une localisation

Exemple : une neuvième localisation en Bretagne. Tout se passe dans `src/capitales/bretagne/`.

1. **Les jeux** (`jeux.js`). Une localisation a un nom, le nombre de points qui l'ouvre, ses deux objets, et huit jeux. Un jeu se dessine en texte, huit rangées de huit lettres. Le mode d'emploi est en haut de `src/capitales/dessin.js`.
2. **Le décor** (`decors.js`). Les couleurs du ciel, le contour de la localisation sur la carte, la place de son étiquette, la zone à toucher. Le détail de chaque mot est en haut de `src/capitales/index.js`.
3. **L'air** (`airs.js`). Les notes jouées quand on pose des pièces.
4. **La piste** (`piste.js`). Le vélo doit savoir où s'arrêter.
5. **Les images** dans `assets/images/capitales/bretagne/` : `<image>-plateau.webp` et `<image>-objets.webp`.
6. `npm test` signale ce qui manque : une image, un jeu mal écrit, une case d'effet sans bloc, des paliers dans le désordre.

Tant que les jeux ne sont pas faits, on peut laisser `jeux: []` : la localisation s'affiche fermée, avec « Bientôt ».

Une localisation s'ajoute toujours **à la fin de la dernière capitale**. Ailleurs, elle décalerait les numéros, et les médailles déjà gagnées changeraient de place. Pour une nouvelle capitale, on ajoute un dossier et une ligne dans `src/capitales/index.js` et `src/capitales/localisations.js`.
