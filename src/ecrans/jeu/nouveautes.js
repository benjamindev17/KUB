/* Les effets qu'un jeu peut réserver : leur nom et leur explication, montrée la première fois et dans la notice. */
import { GAIN, jeuDe, LOCALISATIONS, MOINS, PLUS, POUSSE } from '../../moteur/index.js';

export const NOUVEAUTES = {
  gel: ['Blocs gelés', 'Il faut deux lignes pour les effacer. La première casse la glace, la seconde emporte le bloc.'],
  chrono: ['Blocs chrono', `Efface-les pour gagner ${PLUS} secondes de plus.`],
  monte: [
    'La grille monte',
    `Toutes les ${POUSSE} secondes, une rangée à trous pousse par le bas. Complète-la vite. Ce qui dépasse en haut tombe.`,
  ],
  bombe: [
    'Bombes',
    `Leur compteur baisse à chaque pièce posée. À zéro, la bombe explose : tu perds ${MOINS} secondes et il reste un bloc gris.`,
  ],
  or: [
    'Blocs dorés',
    `Quand sa rangée casse, un bloc doré casse aussi sa colonne. Et l’inverse. Chaque ligne compte et rend ${GAIN} secondes.`,
  ],
  lumiere: [
    'Blocs lumière',
    'Quand sa ligne casse, un bloc lumière emporte tous les blocs de sa couleur, partout sur la grille.',
  ],
};

/* Ceux d'un jeu, en commençant par la nouveauté de sa localisation, puis ceux que portent les pièces, puis ceux déjà sur la grille. */
export function effetsDuJeu(m, n) {
  const { effet } = LOCALISATIONS[m],
    jeu = jeuDe(m, n),
    surLaGrille = [
      ['or', '*'],
      ['lumiere', '!'],
      ['gel', '#'],
      ['chrono', '+'],
    ].filter(([, signe]) => jeu.effets.includes(signe));
  return [
    ...new Set([
      effet,
      jeu.trous && 'monte',
      ...(jeu.part ? jeu.porte || [effet] : []),
      ...surLaGrille.map(([nom]) => nom),
      /\d/.test(jeu.effets) && 'bombe',
    ]),
  ].filter(nom => NOUVEAUTES[nom]);
}
