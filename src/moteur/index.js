/* Les règles du jeu, sans aucun affichage : elles tournent aussi bien dans le navigateur que dans les tests. */
export { LOCALISATIONS } from '../capitales/localisations.js';
export * from './reglages.js';
export { FORMES, cases, frequence } from './pieces.js';
export { ajoute, complete, etend, pleines, possible, rangs, rentre, tient } from './grille.js';
export { tirage } from './tirage.js';
export { bloque, grimpe, jeuDe, medaille, nouvelle, poser, pousse, recommence, reste, total } from './partie.js';
export { apercu } from './apercu.js';
export { libre } from './libre.js';
