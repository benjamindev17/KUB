/* La caméra au-dessus d'une carte : toute la capitale, qu'on fait glisser du doigt, ou une localisation de près au-dessus du panneau.
   C'est la page qui défile (#tour), pour garder l'élan et le rebond du téléphone ; la carte est dessinée là où elle en est. */
import { H, planCarte, W } from '../../affichage/geometrie.js';
import { CADRE_CARTE, DECORS } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { $, vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { son } from '../../sons/sons.js';
import { basculePanneau } from './panneau.js';
import { repereSous } from './reperes.js';

export const tour = $('#tour');
const [HAUT, HAUTEUR] = CADRE_CARTE;

/* Amène une localisation au milieu de l'écran. */
export function centre(m) {
  const [x, y] = DECORS[m].ici;
  tour.scrollLeft = x * planCarte.t - W / 2;
  tour.scrollTop = (y - HAUT) * planCarte.t - H * 0.56;
}

/* Ce que la caméra doit montrer : la case (x, y) au milieu de l'écran, à la hauteur fy, avec u pixels par case. */
export function cadrage() {
  const { t } = planCarte;
  if (!etat.panneau)
    return { x: (tour.scrollLeft + W / 2) / t, y: HAUT + (tour.scrollTop + H / 2) / t, u: t, fy: H / 2 };
  const [x, y, largeur] = DECORS[etat.lieu].vue,
    h = planCarte.haut + 26, // ce qui reste au-dessus du panneau
    fy = 30 + h / 2,
    u = Math.max(W / 8, h / HAUTEUR, Math.min(W / largeur, h / 3)),
    l = W / 2 / u;
  return { x: borne(x, l, 8 - l), y: borne(y, HAUT + fy / u, HAUT + HAUTEUR - (h - fy) / u), u, fy };
}

/* À la souris, la carte se tire comme au doigt. */
let tire = null;
export function brancheCamera() {
  tour.addEventListener('pointerdown', e => {
    tire = e.pointerType === 'mouse' && { x: e.clientX, y: e.clientY, l: tour.scrollLeft, t: tour.scrollTop, loin: 0 };
  });
  addEventListener('pointermove', e => {
    if (!tire || !e.buttons) return;
    const dx = e.clientX - tire.x,
      dy = e.clientY - tire.y;
    tire.loin = Math.max(tire.loin, Math.hypot(dx, dy));
    tour.scrollLeft = tire.l - dx;
    tour.scrollTop = tire.t - dy;
  });
  /* Toucher une étiquette, ou la zone d'une localisation, ouvre ses jeux. */
  tour.addEventListener('click', e => {
    if (tire?.loin > 6) return;
    const b = tour.getBoundingClientRect(),
      parEtiquette = e.detail ? repereSous(e.clientX - b.left, e.clientY - b.top) : -1, // detail : 0 au clavier
      m = parEtiquette >= 0 ? parEtiquette : +(e.target.dataset?.i ?? -1);
    if (m < 0) return;
    son.plonge();
    vibre(8);
    basculePanneau(true, m);
  });
}
