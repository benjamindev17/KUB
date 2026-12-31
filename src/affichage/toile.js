/* Où l'on dessine, et avec quoi. ctx est la toile du jeu, sauf le temps d'un dessin fait ailleurs (peintDans, vignette). */
import { $ } from '../outils/dom.js';
import { dpr } from './geometrie.js';

export const app = $('#app');
export const toile = $('#scene');
export let ctx = toile.getContext('2d');

const POLICE = 'Unbounded,Montserrat,system-ui,sans-serif';
export const police = (taille, graisse = 800) => `${graisse} ${taille}px ${POLICE}`;

export function texte(t, x, y, taille, couleur = '#fff', graisse = 800, opacite = ctx.globalAlpha) {
  const avant = ctx.globalAlpha;
  ctx.globalAlpha = opacite;
  ctx.font = police(taille, graisse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = couleur;
  ctx.fillText(t, x, y);
  ctx.globalAlpha = avant;
}

/* Un gros texte cerné de violet, lisible par-dessus la grille. */
export function contour(t, x, y, taille, couleur, opacite) {
  ctx.save();
  ctx.globalAlpha = opacite;
  ctx.font = police(taille);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3a1068';
  ctx.lineWidth = Math.max(5, taille * 0.17);
  ctx.strokeText(t, x, y);
  ctx.fillStyle = couleur;
  ctx.fillText(t, x, y);
  ctx.restore();
}

/* Nouvelle toile en mémoire, et de quoi y dessiner. */
export function calque(l, h) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')];
}

/* Fait passer tous les dessins par une autre toile, le temps de peindre(). echelle : pixels de cette toile par unité. */
function ailleurs(c, echelle, x, y, peindre) {
  const avant = ctx;
  ctx = c.getContext('2d');
  ctx.setTransform(echelle, 0, 0, echelle, x, y);
  ctx.imageSmoothingQuality = 'high';
  try {
    peindre();
  } finally {
    ctx = avant;
  }
}

/* Peint une toile de la page, large de l et haute de h. */
export function peintDans(c, l, h, peindre) {
  const echelle = Math.min(dpr, 2);
  c.width = Math.round(l * echelle);
  c.height = Math.round(h * echelle);
  ailleurs(c, echelle, 0, 0, peindre);
}

/* Une petite image carrée de 88 de côté, (0, 0) au milieu : ce qu'on y dessine tient dans 52, le reste est pour les ombres. */
export function vignette(peindre) {
  const [c] = calque(264, 264);
  ailleurs(c, 3, 132, 132, peindre);
  return c;
}

/* Passe une image en lilas : la couleur de ce qui est encore fermé. */
export function enLilas(a, l, h) {
  const couches = [
    ['saturation', '#808080'],
    ['screen', '#5a3aa8'],
    ['multiply', '#e4d2ff'],
  ];
  for (const [melange, couleur] of couches) {
    a.globalCompositeOperation = melange;
    a.fillStyle = couleur;
    a.fillRect(0, 0, l, h);
  }
  a.globalCompositeOperation = 'source-over';
}
