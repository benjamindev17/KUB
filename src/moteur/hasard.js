/* Un hasard qu'on peut rejouer : la même graine donne toujours la même suite. */
export function alea(graine) {
  let s = graine;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Tire un élément de la liste, selon son poids. */
export function tire(liste, poids, h) {
  let x = h() * liste.reduce((somme, e) => somme + poids(e), 0);
  for (const e of liste) if ((x -= poids(e)) < 0) return e;
  return liste[liste.length - 1];
}

/* Les cinq couleurs dans un ordre au hasard : les trois pièces d'un tirage n'ont jamais la même. */
export const couleurs = h =>
  [1, 2, 3, 4, 5]
    .map(k => [h(), k])
    .sort((a, b) => a[0] - b[0])
    .map(x => x[1]);
