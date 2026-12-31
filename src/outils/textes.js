/* pluriel(3, ['ligne', 'lignes']) rend « lignes ». */
export const pluriel = (n, [un, plusieurs]) => (n > 1 ? plusieurs : un);
export const enPoints = n => `${n} ${pluriel(n, ['point', 'points'])}`;
export const enLignes = n => `${n} ${pluriel(n, ['ligne', 'lignes'])}`;

/* 12345 s'écrit 12 345, sans coupure en fin de ligne. */
export const nombre = n => n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0');

export function duree(s) {
  if (s < 60) return `${Math.round(s)} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
}
