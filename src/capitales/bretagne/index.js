import { AIRS } from './airs.js';
import { DECORS } from './decors.js';
import { LOCALISATIONS } from './jeux.js';
import { PISTE } from './piste.js';

export default {
  dossier: 'bretagne',
  nom: 'Bretagne',
  feminin: true,
  pays: 'France',
  ici: [2.05, 13.42],
  vers: [2.05, 11.95],
  voile: [2.42, 12.05, 2.15],
  affiche: [4.2, 6.3, 9, 0.55],
  oiseaux: 7.4,
  reflets: [
    [0.35, 7.6], [1.8, 7.55], [3.3, 7.45], [4.7, 7.6], [0.7, 8.1], [2.4, 8.12], [4.1, 8.1], [5.9, 4.95],
    [6.7, 5.36], [5.55, 5.8], [7, 5.75], [0.3, 0.62], [1.4, 0.3], [6.6, -0.2], [5.27, 3.3], [5.44, 2.5],
  ],
  localisations: LOCALISATIONS,
  decors: DECORS,
  airs: AIRS,
  piste: PISTE,
};
