/* Toutes les localisations, capitale après capitale. Leur rang sert de numéro dans les sauvegardes :
   on n'insère rien au milieu, une nouvelle localisation s'ajoute toujours à la fin. */
import { LOCALISATIONS as rotterdam } from './rotterdam/jeux.js';
import { LOCALISATIONS as bruxelles } from './bruxelles/jeux.js';
import { LOCALISATIONS as paris } from './paris/jeux.js';
import { LOCALISATIONS as bretagne } from './bretagne/jeux.js';

export const LOCALISATIONS = [...rotterdam, ...bruxelles, ...paris, ...bretagne];
