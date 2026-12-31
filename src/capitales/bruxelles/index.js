import { AIRS } from './airs.js';
import { DECORS } from './decors.js';
import { LOCALISATIONS } from './jeux.js';
import { PISTE } from './piste.js';

export default {
  dossier: 'bruxelles',
  nom: 'Bruxelles',
  feminin: true,
  pays: 'Belgique',
  ici: [4.18, 6.74],
  vers: [4.18, 5.86],
  affiche: [2.35, 2.05, 6, 0.42],
  oiseaux: 4.2,
  reflets: [
    [1.31, -0.06], [1.85, -0.1], [2.43, -0.05], [1.38, 0.82], [2.42, 0.82], [1.92, 0.8], [0.35, 2.62],
    [2.75, 2.55], [3.92, 0.9], [3.86, 1.5], [2.28, 2.42], [4.6, 2.55], [6.5, 4.42], [7.86, 2.02],
    [3.5, 6.3], [1.98, 6.86],
  ],
  localisations: LOCALISATIONS,
  decors: DECORS,
  airs: AIRS,
  piste: PISTE,
};
