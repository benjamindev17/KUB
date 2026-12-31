/* Les blocs : tout ce qui se pose sur la grille, et les pièces. x, y : le milieu ; u : le côté d'une case à l'écran. */
import { etat } from '../etat.js';
import { BOMBE, cases, CHRONO, COULEURS, GEL, LUMIERE, OBJET, OR } from '../moteur/index.js';
import { calme } from '../outils/dom.js';
import { dpr } from './geometrie.js';
import { art, PX } from './images.js';
import { ctx, texte } from './toile.js';

export const RELIEF = 0.145; // épaisseur visible d'un bloc, en cases
export const TEINTES = {
  r: ['#ff6f98', '#ffb08c'],
  g: ['#58ecb4', '#7be0fa'],
  b: ['#6fb8ff', '#a994ff'],
  y: ['#ffe26a', '#ffb676'],
  p: ['#b287ff', '#ff93d6'],
  s: ['#747a88', '#a9aebb'],
  n: ['#fff', '#e8d6ff'],
};
export const teintes = v => TEINTES[COULEURS[v - 1]]; // celles d'une case de valeur v

/* Dans l'image, un bloc toutes les deux cases, et son cadre [gauche, haut] et [largeur, hauteur], ombre comprise. */
const RANG = COULEURS.map(c => 'rgbypsn'.indexOf(c)),
  ANCRE = [0.72, 0.62],
  BOITE = [1.86, 1.62];

/* quoi : 'corps' ou 'ombres'. v : la valeur de la case. effet : celui posé dessus ; -1 pour cacher aussi l'objet. */
export function dessineBloc(v, x, y, u, quoi = 'corps', opacite = 1, effet = 0) {
  const echelle = quoi === 'ombres' ? PX / 2 : PX, // les ombres sont floues : leur image est deux fois plus petite
    or = effet === OR && quoi === 'corps' && art.dore,
    sx = or ? 0 : (1.2 + 2 * RANG[v - 1] - ANCRE[0]) * echelle,
    sy = or ? 0 : (1.2 - 0.121 - ANCRE[1]) * echelle,
    [l, h] = BOITE;
  if (opacite !== 1) ctx.globalAlpha = opacite;
  ctx.drawImage(or || art[quoi], sx, sy, l * echelle, h * echelle, x - ANCRE[0] * u, y - ANCRE[1] * u, l * u, h * u);
  if (quoi === 'corps') {
    if (v >= OBJET && effet >= 0) dessineObjet(v - OBJET, x, y + 0.142 * u, 0.94 * u);
    if (effet > 0) {
      dessineEffet(effet, x, y, u);
      if (opacite !== 1) ctx.globalAlpha = opacite;
    }
  }
  if (opacite !== 1) ctx.globalAlpha = 1;
}

/* Un décor pas encore arrivé en emprunte un à Rotterdam. */
const decor = (images, m) => images[m] || images[m % 5];
export const plateauDe = m => decor(art.plateaux, m);
const vignetteDe = (image, i, x, y, u) => ctx.drawImage(image, i * PX, 0, PX, PX, x - u / 2, y - u / 2, u, u);
export const dessineObjet = (i, x, y, u) => vignetteDe(decor(art.objets, etat.partie ? etat.partie.m : 0), i, x, y, u);
export const dessineChrono = (x, y, u) => vignetteDe(art.marques, 0, x, y, u);

function dessineEffet(effet, x, y, u) {
  if (effet === GEL) ctx.drawImage(art.glace, x - 0.5 * u, y - 0.5 * u, u, 1.12 * u);
  else if (effet === CHRONO) dessineChrono(x, y + 0.142 * u, 0.92 * u);
  else if (effet === LUMIERE) {
    if (!art.lumiere) return;
    const z = u * (calme() ? 0.86 : 0.84 + 0.07 * Math.sin(etat.temps * 3.4 + x * 0.045 + y * 0.03));
    ctx.drawImage(art.lumiere, x - z / 2, y + 0.142 * u - z / 2, z, z);
  } else if (effet > BOMBE) {
    const n = effet - BOMBE,
      urgent = n < 3,
      z = urgent && !calme() ? 1 + 0.09 * Math.sin(etat.temps * 13) : 1;
    vignetteDe(art.marques, 1, x + 0.02 * u, y + 0.125 * u, 0.98 * u * z);
    texte(String(n), x - 0.035 * u, y + 0.2 * u, 0.4 * u * z, urgent ? '#ff5a6e' : '#fff');
  }
}

/* Une pièce, le milieu de sa case en haut à gauche en (x, y). levee : elle est sous le doigt, son ombre s'éloigne. */
export function dessinePiece(p, x, y, u, opacite = 1, levee = false) {
  const blocs = cases(p);
  if (levee) {
    ctx.save();
    ctx.shadowColor = 'rgba(52,10,84,.58)';
    ctx.shadowBlur = u * 0.5 * dpr;
    ctx.shadowOffsetX = (4000 + u * 0.26) * dpr; // la forme est dessinée hors de l'écran : on n'en voit que l'ombre
    ctx.shadowOffsetY = u * 0.66 * dpr;
    ctx.beginPath();
    for (const [r, c] of blocs) ctx.rect(x + (c - 0.47) * u - 4000, y + (r - 0.47) * u, 0.94 * u, 0.94 * u);
    ctx.fill();
    ctx.restore();
  } else for (const [r, c, v] of blocs) dessineBloc(v, x + c * u, y + r * u, u, 'ombres', opacite);
  for (const [r, c, v, e] of blocs.reverse()) dessineBloc(v, x + c * u, y + r * u, u, 'corps', opacite, e);
}

/* Un petit dessin en blocs, centré en (0, 0) : une chaîne par rangée, une lettre de couleur par bloc, un point pour une case vide. */
export function dessineMotif(rangees, u, ombre = 0.55) {
  const l = rangees[0].length,
    h = rangees.length,
    blocs = rangees.flatMap((rangee, y) =>
      [...rangee].flatMap((c, x) =>
        c === '.' ? [] : [[COULEURS.indexOf(c) + 1, (x - (l - 1) / 2) * u, (y - (h - 1) / 2) * u - 0.06 * u]],
      ),
    );
  for (const [v, x, y] of blocs) dessineBloc(v, x, y, u, 'ombres', ombre);
  for (const [v, x, y] of blocs.reverse()) dessineBloc(v, x, y, u);
}
