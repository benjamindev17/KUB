import { AIRS } from './airs.js';
import { DECORS } from './decors.js';
import { LOCALISATIONS } from './jeux.js';
import { PISTE } from './piste.js';

export default {
  dossier: 'paris',
  nom: 'Paris',
  feminin: false,
  pays: 'France',
  ici: [3.55, 9.72],
  vers: [3.55, 8.75],
  voile: [3.55, 8.75, 1.55],
  affiche: [5.6, 1.5, 12, 0.33],
  oiseaux: 3.6,
  reflets: [
    [0.47, 2.44], [0.18, 2.36], [1.33, 1.73], [2.58, 1.81], [1.09, 2.75], [2.58, 2.98], [3.36, 2.67],
    [3.52, 2.44], [4.45, 2.91], [5.62, 3.06], [5.39, 2.87], [6.56, 2.67], [6.88, 2.36], [7.5, 2.28],
    [7.81, 1.81], [1.02, 0.13], [3.16, 4.84], [6.09, 0.17], [4.69, 4.47], [6.64, 4.47],
  ],
  localisations: LOCALISATIONS,
  decors: DECORS,
  airs: AIRS,
  piste: PISTE,
};
