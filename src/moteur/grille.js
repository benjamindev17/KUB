/* La grille, vue comme huit rangées de huit bits : une forme rentre si aucun de ses bits ne touche un bit déjà pris. */
import { COTE, GEL, OR } from './reglages.js';

const enBits = pris =>
  Array.from({ length: COTE }, (_, r) => {
    let bits = 0;
    for (let c = 0; c < COTE; c++) if (pris(r * COTE + c)) bits |= 1 << c;
    return bits;
  });

export const rangs = g => enBits(q => g[q]);
export const gels = e => enBits(q => e[q] === GEL);

export function rentre(o, f, r, c) {
  for (let i = 0; i < f.h; i++) if (o[r + i] & (f.m[i] << c)) return false;
  return true;
}

/* Appelle fait(r, c) à chaque place où la forme rentre, jusqu'à ce qu'il réponde vrai. */
function places(o, f, fait) {
  for (let r = 0; r <= COTE - f.h; r++)
    for (let c = 0; c <= COTE - f.w; c++) if (rentre(o, f, r, c) && fait(r, c)) return true;
  return false;
}

export const tient = (o, f) => places(o, f, () => true);

export function ajoute(o, f, r, c) {
  const a = o.slice();
  for (let i = 0; i < f.h; i++) a[r + i] |= f.m[i] << c;
  return a;
}

/* Les lignes pleines : r les rangées, c les colonnes, col les colonnes en bits. */
export function pleines(o) {
  let col = 255;
  for (const x of o) col &= x;
  return {
    r: o.flatMap((x, i) => (x === 255 ? [i] : [])),
    c: [0, 1, 2, 3, 4, 5, 6, 7].filter(i => (col >> i) & 1),
    col,
  };
}

/* La grille après une pose, lignes pleines enlevées. Un bloc gelé reste. */
export function apres(o, f, r, c, gel) {
  const a = ajoute(o, f, r, c),
    p = pleines(a);
  return a.map((x, i) => x & ~((x === 255 ? 255 : p.col) & ~(gel ? gel[i] : 0)));
}

/* Vrai si la forme peut finir une ligne quelque part. */
export const complete = (o, f) =>
  places(o, f, (r, c) => {
    const p = pleines(ajoute(o, f, r, c));
    return p.r.length + p.c.length > 0;
  });

/* Un bloc doré pris dans une ligne casse aussi l'autre sens, et ainsi de suite.
   croix : chaque ligne ajoutée (v : 1 pour une colonne, i : laquelle) et le bloc q d'où elle part. */
export function etend(e, pl) {
  const R = new Set(pl.r),
    C = new Set(pl.c),
    croix = [];
  let encore = R.size + C.size > 0 && e.includes(OR);
  while (encore) {
    encore = false;
    e.forEach((v, q) => {
      const y = q >> 3,
        x = q % 8;
      if (v !== OR || R.has(y) === C.has(x)) return;
      encore = true;
      if (R.has(y)) {
        C.add(x);
        croix.push({ v: 1, i: x, q });
      } else {
        R.add(y);
        croix.push({ v: 0, i: y, q });
      }
    });
  }
  return { r: [...R], c: [...C], croix };
}

/* Existe-t-il un ordre qui place toutes ces formes ? Le jeu ne distribue que des tirages jouables. */
export function possible(o, formes, gel) {
  let essais = 0;
  const cherche = (o, reste) => {
    if (reste.length === 1) return tient(o, reste[0]);
    for (let i = 0; i < reste.length; i++) {
      const f = reste[i],
        autres = reste.filter((_, j) => j !== i);
      if (reste.indexOf(f) < i) continue; // la même forme a déjà été essayée en premier
      for (let r = 0; r <= COTE - f.h; r++)
        for (let c = 0; c <= COTE - f.w; c++)
          if (rentre(o, f, r, c)) {
            if (++essais > 5000) return false;
            if (cherche(apres(o, f, r, c, gel), autres)) return true;
          }
    }
    return false;
  };
  return cherche(o, formes);
}
