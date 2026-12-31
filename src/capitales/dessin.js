/* Un jeu : ses réglages, puis son dessin de 8 rangées sur 8 colonnes.

   Réglages
     lignes ou objets   le but : n lignes à casser, ou [a, b] objets de chaque sorte à ramasser
     graine             le tirage des pièces : la même graine donne toujours la même suite
     paliers            le score à atteindre pour l'argent, l'or, le platine et le diamant
     part, porte        part des pièces qui portent un effet, et lesquels (sans « porte » : l'effet de la localisation)
     trous              la grille monte toutes les 20 secondes, avec ce nombre de cases vides dans la rangée qui arrive

   Dessin, à gauche : les blocs
     r g b y p          rose, vert, bleu, jaune, violet
     s                  acier gris
     A B                bloc nacré qui porte le premier ou le second objet de la localisation
     .                  case vide
   Dessin, à droite, s'il y en a : les effets posés sur ces blocs
     #  gelé            +  chrono            *  doré            !  lumière            1 à 9  bombe, et son compteur */
export function jeu(reglages, dessin) {
  const rangees = dessin
    .trim()
    .split('\n')
    .map(r => r.trim().split(/\s+/));
  return {
    ...reglages,
    grille: rangees.map(r => r[0]).join(''),
    effets: rangees.map(r => r[1] || '........').join(''),
  };
}
