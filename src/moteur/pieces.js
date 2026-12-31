import { LOCALISATIONS } from '../capitales/localisations.js';

/* Toutes les pièces : leur dessin, une rangée entre deux « / », et leur fréquence habituelle.
   Une fréquence nulle : la pièce ne sort que dans les localisations qui la demandent (« pieces » dans leurs jeux) et en mode libre.
   L'ordre compte, le tirage s'en sert : une nouvelle pièce s'ajoute toujours à la fin. */
// prettier-ignore
const DESSINS = [
  // barres, carrés, petits angles
  ['1', .8], ['11', 3], ['1/1', 3], ['111', 4], ['1/1/1', 4], ['11/11', 4], ['111/111', 1.6], ['11/11/11', 1.6], ['111/111/111', .9],
  ['10/11', 2], ['01/11', 2], ['11/10', 2], ['11/01', 2],
  // L, T, S, grands angles
  ['100/111', 1.2], ['001/111', 1.2], ['111/100', 1.2], ['111/001', 1.2], ['10/10/11', 1.2], ['01/01/11', 1.2], ['11/10/10', 1.2], ['11/01/01', 1.2],
  ['111/010', 1.2], ['010/111', 1.2], ['10/11/10', 1.2], ['01/11/01', 1.2],
  ['110/011', .7], ['011/110', .7], ['10/11/01', .7], ['01/11/10', .7],
  ['100/100/111', .6], ['001/001/111', .6], ['111/100/100', .6], ['111/001/001', .6],
  // diagonales, croix, arches, losange, grand T, cadre, escaliers, grand Z : une par localisation, du Quartier européen à Beaubourg
  ['10/01', 0], ['01/10', 0], ['100/010/001', 0], ['001/010/100', 0], ['010/111/010', 0], ['101/111', 0], ['111/101', 0], ['11/10/11', 0], ['11/01/11', 0],
  ['010/101/010', 0], ['010/010/111', 0], ['111/010/010', 0], ['001/111/001', 0], ['100/111/100', 0], ['111/101/111', 0],
  ['100/110/011', 0], ['001/011/110', 0], ['110/011/001', 0], ['011/110/100', 0], ['110/010/011', 0], ['011/010/110', 0], ['100/111/001', 0], ['001/111/100', 0],
  // la Bretagne : carré et un cube, cubes séparés, clé, voile, tyrolienne, fourche, X, écu
  ['11/11/10', 0], ['11/11/01', 0], ['10/11/11', 0], ['01/11/11', 0], ['111/110', 0], ['111/011', 0], ['110/111', 0], ['011/111', 0],
  ['101', 0], ['1/0/1', 0], ['101/000/101', 0],
  ['011/110/010', 0], ['110/011/010', 0], ['010/110/011', 0], ['010/011/110', 0], ['010/111/001', 0], ['001/111/010', 0], ['100/111/010', 0], ['010/111/100', 0],
  ['100/110/111', 0], ['001/011/111', 0], ['111/110/100', 0], ['111/011/001', 0],
  ['101/010', 0], ['010/101', 0], ['10/01/10', 0], ['01/10/01', 0],
  ['101/111/010', 0], ['010/111/101', 0], ['110/011/110', 0], ['011/110/011', 0],
  ['101/010/101', 0],
  ['111/111/010', 0], ['010/111/111', 0], ['011/111/011', 0], ['110/111/110', 0],
];

/* s : dessin ; w, h : largeur et hauteur ; n : nombre de blocs ; m : ses rangées, un bit par case ; poids : fréquence. */
export const FORMES = DESSINS.map(([s, poids]) => {
  const rangees = s.split('/');
  return {
    s,
    poids,
    w: rangees[0].length,
    h: rangees.length,
    n: s.split('1').length - 1,
    m: rangees.map(r => [...r].reduce((bits, x, i) => bits | (x << i), 0)),
  };
});

/* Fréquence d'une forme dans une localisation : la sienne si elle la change, sinon l'habituelle. */
const REGLEES = LOCALISATIONS.map(L => L.pieces && new Map(FORMES.map(f => [f, L.pieces[f.s] ?? f.poids])));
export const frequence = m => (REGLEES[m] ? f => REGLEES[m].get(f) : f => f.poids);

/* Chaque bloc d'une pièce, dans l'ordre de lecture : [rangée, colonne, valeur, effet].
   Une pièce p : f sa forme, k sa couleur ; o, t le bloc qui porte un objet et lequel ; c, e le bloc qui porte un effet et lequel. */
export function cases(p) {
  const f = FORMES[p.f],
    l = [];
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++)
      if ((f.m[y] >> x) & 1) l.push([y, x, p.o === l.length ? 7 + p.t : p.k, p.c === l.length ? p.e : 0]);
  return l;
}
