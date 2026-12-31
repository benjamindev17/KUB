import { AIRS } from './airs.js';
import { DECORS } from './decors.js';
import { LOCALISATIONS } from './jeux.js';
import { PISTE } from './piste.js';

export default {
  dossier: 'rotterdam',
  nom: 'Rotterdam',
  feminin: true,
  pays: 'Pays-Bas',
  ici: [4.6, 2.62],
  vers: [4.6, 1.4],
  affiche: [4.62, 2.72, 5, 0.55],
  oiseaux: 6.9,
  reflets: [
    [0.5, 7.75], [1.4, 7.6], [3.1, 7.55], [4.6, 7.2], [5.2, 7.85], [5.9, 6.75], [6.5, 7.35], [7.2, 7.8],
    [7.7, 7.1], [4.35, 7.8], [5.1, 6.85], [6.95, 7.02], [2.2, 7.85], [7.45, 6.72], [6.15, 7.75], [0.2, 7.6],
  ],
  localisations: LOCALISATIONS,
  decors: DECORS,
  airs: AIRS,
  piste: PISTE,
};
