/* Les nombres du jeu. */

export const COTE = 8; // cases par côté de la grille

/* Valeur d'une case : 0 vide, 1 à 5 une couleur, 6 l'acier gris, 7 ou 8 un bloc nacré qui porte un objet à ramasser. */
export const COULEURS = ['r', 'g', 'b', 'y', 'p', 's', 'n', 'n'];
export const ACIER = 6;
export const OBJET = 7;

/* Le temps, en secondes. */
export const TEMPS = 45; // au départ
export const GAIN = 3; // rendues par ligne
export const PRIX = 3; // comptées dans le score par pièce posée
export const PLUS = 5; // rendues par un bloc chrono
export const MOINS = 10; // perdues quand une bombe explose
export const POUSSE = 20; // entre deux rangées, quand la grille monte
export const MECHE = 8; // pièces à poser avant qu'une bombe explose

/* Effet posé sur une case. Une bombe vaut BOMBE + n : elle explose dans n pièces. */
export const GEL = 1; // il faut deux lignes
export const CHRONO = 2; // rend du temps
export const OR = 3; // casse aussi l'autre sens
export const LUMIERE = 4; // emporte tous les blocs de sa couleur
export const BOMBE = 10;

/* Le mode libre. */
export const PALIER = 10; // lignes par palier
export const VIDE = 200; // points pour une grille vidée
