/* Tout ce qu'il faut savoir d'une capitale est dans son dossier : sa fiche (index.js), ses jeux, ses décors, ses airs, sa piste cyclable.
   Les mesures sont en cases : une case est le huitième de la largeur d'une carte.

   La fiche
     dossier        le nom du dossier, ici et dans assets/images/capitales
     pays           le drapeau à côté du nom
     ici            la place de l'étiquette sur la vue globe
     vers           le point où la caméra plonge
     voile          ce qui passe en lilas tant que la capitale est fermée : [x, y, rayon]
     affiche        ce qu'on voit d'elle sur le bouton du mode histoire : [x, y, tronçon où se tient le vélo, place sur ce tronçon]
     oiseaux        la ligne qu'ils survolent
     reflets        les éclats sur l'eau

   Le décor d'une localisation
     image          le début du nom de ses images : <image>-plateau.webp et <image>-objets.webp
     ciel, lueur    les couleurs du fond, du haut vers le bas, et la lueur du bas
     zone           son contour sur la carte
     ici            la place de son étiquette
     cadre          la zone à toucher : gauche, haut, droite, bas
     vue            la vue rapprochée : [x, y, cases visibles en largeur] */
import rotterdam from './rotterdam/index.js';
import bruxelles from './bruxelles/index.js';
import paris from './paris/index.js';
import bretagne from './bretagne/index.js';

/* Ce que couvrent les images, en cases : la vue globe (gauche, haut, largeur, hauteur) et la carte d'une capitale (haut, hauteur ; toujours 8 de large). */
export const CADRE_GLOBE = [-0.4, -0.35, 8, 14.35];
export const CADRE_CARTE = [-1, 9.25];

/* de, n : la première localisation de la capitale, et combien elle en a. */
let suivante = 0;
export const CAPITALES = [rotterdam, bruxelles, paris, bretagne].map(C => {
  const n = C.localisations.length,
    de = suivante;
  suivante += n;
  return { ...C, de, n };
});

export const DECORS = CAPITALES.flatMap(C => C.decors);
export const AIRS = CAPITALES.flatMap(C => C.airs);
export const PISTES = CAPITALES.map(C => C.piste);
