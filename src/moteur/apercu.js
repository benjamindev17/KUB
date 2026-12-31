/* Ce qu'une pièce ferait partir si on la posait là : on l'éclaire sous le doigt. */
import { ajoute, etend, pleines, rangs } from './grille.js';
import { cases, FORMES } from './pieces.js';
import { COTE, LUMIERE, OR } from './reglages.js';

/* r, c : les rangées et les colonnes, blocs dorés compris. l : les cases qu'emporterait un bloc lumière, en dehors d'elles. */
export function apercu(G, piece, r, c) {
  const pl = pleines(ajoute(rangs(G.g), FORMES[piece.f], r, c)),
    ilYA = effet => piece.e === effet || G.e.includes(effet);
  if (!(pl.r.length + pl.c.length) || !(ilYA(OR) || ilYA(LUMIERE))) return pl;

  const g = G.g.slice(),
    e = G.e.slice();
  for (const [y, x, v, effet] of cases(piece)) {
    const q = (r + y) * COTE + c + x;
    g[q] = v;
    e[q] = effet;
  }
  const tout = etend(e, pl);
  if (!ilYA(LUMIERE)) return tout;
  const part = q => tout.r.includes(q >> 3) || tout.c.includes(q % COTE),
    couleurs = new Set(g.filter((v, q) => e[q] === LUMIERE && part(q)));
  return { ...tout, l: g.flatMap((v, q) => (v && couleurs.has(v) && e[q] !== OR && !part(q) ? [q] : [])) };
}
