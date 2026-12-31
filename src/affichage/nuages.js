/* Des nuages qui passent, au-dessus de la vue globe comme des cartes. */
import { etat } from '../etat.js';
import { calque, ctx } from './toile.js';

/* Un seul nuage, fait de cinq ronds flous [x, y, rayon, opacité], dessiné en plusieurs tailles. */
const RONDS = [
  [90, 100, 62, 0.55],
  [150, 80, 76, 0.6],
  [212, 102, 58, 0.5],
  [120, 122, 50, 0.45],
  [180, 126, 52, 0.45],
];
let nuage = null;
function faitNuage() {
  const [c, a] = calque(300, 180);
  for (const [x, y, r, o] of RONDS) {
    const g = a.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,240,250,${o})`);
    g.addColorStop(0.55, `rgba(255,232,246,${o * 0.55})`);
    g.addColorStop(1, 'rgba(255,230,245,0)');
    a.fillStyle = g;
    a.fillRect(0, 0, 300, 180);
  }
  return c;
}

/* liste : [départ, hauteur, taille, vitesse] ; x reçoit la part du trajet déjà faite, de 0 à 1 ; y et u : des cases vers l'écran. */
export function dessineNuages(liste, opacite, x, y, u) {
  nuage ||= faitNuage();
  for (const [depart, haut, taille, vitesse] of liste) {
    ctx.globalAlpha = opacite;
    ctx.drawImage(nuage, x((depart + etat.temps * vitesse) % 1), y(haut), taille * u, taille * 0.6 * u);
  }
}
