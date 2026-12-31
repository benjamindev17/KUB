/* Les mesures de l'écran, en pixels. Elles changent quand la fenêtre change ; tout le dessin en part. */
import { CADRE_CARTE } from '../capitales/index.js';
import { app, toile } from './toile.js';

export let W = 0; // largeur du jeu
export let H = 0; // hauteur
export let T = 0; // côté d'une case de la grille
export let gx = 0; // coin en haut à gauche de la grille
export let gy = 0;
export let dpr = 1; // pixels de l'appareil par pixel de la page
export let haut = {}; // ce qui s'affiche au-dessus de la grille : milieu y, taille t
export let bas = {}; // les trois pièces : milieu y, côté t d'une de leurs cases
export let planCarte = {}; // la carte d'une capitale : t pixels par case, haut la place qu'elle garde au-dessus du panneau

/* Rend faux si le jeu n'a pas encore de place à l'écran. */
export function mesureEcran() {
  W = app.clientWidth;
  H = app.clientHeight;
  if (!W || !H) return false;
  dpr = Math.min(window.devicePixelRatio || 1, 2.625);
  toile.width = Math.round(W * dpr);
  toile.height = Math.round(H * dpr);

  T = Math.min(W / 8, H / 12.9);
  gx = (W - 8 * T) / 2;
  gy = 2.35 * T + Math.min((H - 12.9 * T) * 0.3, 1.3 * T);
  haut = { y: (gy - 0.3 * T) * 0.46, t: Math.min(1.3 * T, (gy - 0.3 * T) * 0.53) };
  const y0 = gy + 8.3 * T,
    reste = H - y0;
  bas = { y0, h: reste, y: y0 + reste * 0.48, t: Math.min(0.82 * T, (reste - 0.14 * T) / 3.2) };
  planCarte = { t: Math.max(W / 8, H / CADRE_CARTE[1], Math.min(W / 4.9, H / 6.5)) };
  return true;
}

/* Milieu de la case q de la grille, de 0 à 63. */
export const X = q => gx + ((q % 8) + 0.5) * T;
export const Y = q => gy + ((q >> 3) + 0.5) * T;

/* Milieu de la place i, de 0 à 2, sous la grille. */
export const placeX = i => gx + (8 * T * (i + 0.5)) / 3;
