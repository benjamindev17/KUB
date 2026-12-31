/* Ce qui bouge doucement sur la vue globe : un voilier en mer du Nord, une montgolfière portée par le vent, un parapente au-dessus de la campagne. */
import { art } from '../../affichage/images.js';
import { calque, ctx } from '../../affichage/toile.js';
import { borne } from '../../outils/maths.js';

/* Les images de vols.webp, large de 1536 : la ligne où elles commencent, leur largeur, leur hauteur, combien par rangée ;
   puis leur cadre en cases, autour de leur place : gauche, haut, largeur. */
const IMAGES = {
  aile: [0, 192, 176, 8, -0.7, -0.86, 1.4],
  pilote: [704, 48, 56, 32, -0.17, -0.24, 0.34],
  ballon: [760, 192, 240, 8, -0.42, -0.86, 0.84],
  voilier: [1000, 96, 112, 16, -0.4, -0.59, 0.8],
};
const PENTE = 0.513; // une case d'altitude fait monter d'autant à l'écran
const SOLEIL = [0.86, -0.42]; // et décale l'ombre d'autant
const TOUR = 2 * Math.PI;

/* Le temps passé sur la vue globe : ailleurs, rien ne bouge. */
let t = 0;
export const avanceVols = dt => (t += dt);

/* Leurs routes : une place [x, y] à chaque instant. */
const ROUTES = {
  aile(t) {
    const f = t * 0.137 + 3.5,
      r = 1 + 0.15 * Math.sin(f / 3 + 0.6),
      a = 1.42 * r * Math.cos(f),
      b = -0.74 * r * Math.sin(f);
    return [4.45 + a * 0.97 + b * 0.24, 11.92 - a * 0.24 + b * 0.97];
  },
  voilier(t) {
    const f = t * 0.082 + 2.2;
    return [0.76 + 0.46 * Math.cos(f), 2.6 - 1.2 * Math.sin(f)];
  },
};
/* La place à l'instant t, et la direction. */
function cap(route, t) {
  const [x, y] = ROUTES[route](t),
    [x1, y1] = ROUTES[route](t + 0.1);
  return [x, y, Math.atan2(y1 - y, x1 - x)];
}

/* Les ombres : les mêmes images, en petit et en violet, donc floues. */
let ombres = null;
function faitOmbres() {
  const l = 256,
    h = Math.round((l * art.vols.height) / art.vols.width),
    [c, a] = calque(l, h);
  a.drawImage(art.vols, 0, 0, l, h);
  a.globalCompositeOperation = 'source-in';
  a.fillStyle = '#3a1a78';
  a.fillRect(0, 0, l, h);
  return c;
}

export function dessineVols(x, y, u, A) {
  ombres ||= faitOmbres();
  /* L'image n° k d'un vol, posée en (X, Y) et tournée de r autour d'un point plus haut de « axe ». */
  const pose = (planche, nom, k, X, Y, axe, r = 0) => {
    const [ligne, l, h, parRangee, gauche, haut, largeur] = IMAGES[nom],
      e = planche.width / 1536;
    ctx.save();
    ctx.translate(x(X), y(Y + axe));
    ctx.rotate(r);
    ctx.drawImage(
      planche,
      (k % parRangee) * l * e,
      (ligne + Math.floor(k / parRangee) * h) * e,
      l * e,
      h * e,
      gauche * u,
      (haut - axe) * u,
      largeur * u,
      ((largeur * h) / l) * u,
    );
    ctx.restore();
  };
  /* Parmi n directions dessinées, la plus proche de l'angle a, puis on tourne du reste. */
  const oriente = (planche, nom, n, a, X, Y, axe, r = 0) => {
    const k = Math.round((a / TOUR) * n);
    pose(planche, nom, ((k % n) + n) % n, X, Y, axe, a - (k * TOUR) / n + r);
  };
  dessineVoilier(oriente, x, y, u, A);
  dessineBallon(pose, x, y, u, A);
  dessineParapente(oriente, A);
}

function dessineVoilier(oriente, x, y, u, A) {
  const [X, Y, a] = cap('voilier', t);
  /* le sillage : de chaque côté, quatre traits de plus en plus longs, qui se fondent */
  ctx.strokeStyle = '#fff';
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = u * 0.024;
  ctx.globalAlpha = 0.19 * A;
  for (const cote of [-1, 1])
    for (const longueur of [4, 8, 12, 17]) {
      ctx.beginPath();
      for (let d = 0; d <= longueur; d++) {
        const [xs, ys, as] = cap('voilier', t - 0.8 - d * 0.62),
          ecart = cote * (0.048 + 0.0075 * d);
        ctx.lineTo(x(xs - Math.sin(as) * ecart), y(ys + Math.cos(as) * ecart));
      }
      ctx.stroke();
    }
  ctx.globalAlpha = 0.3 * A;
  oriente(ombres, 'voilier', 64, a, X + 0.16, Y - 0.03, -0.18);
  ctx.globalAlpha = A;
  oriente(art.vols, 'voilier', 64, a, X, Y + 0.01 * Math.sin(t * 1.6), -0.18, 0.035 * Math.sin(t * 1.1));
}

function dessineBallon(pose, x, y, u, A) {
  const X = -1.3 + ((t * 0.075 + 2.6) % 10.6), // il traverse, sort, et revient de l'autre côté
    Y = 8.3 + 0.1 * Math.sin(t * 0.13),
    altitude = 0.42 + 0.1 * Math.sin(t * 0.33),
    opacite = borne((X + 0.5) / 0.8, 0, 1) * borne((7.7 - X) / 0.8, 0, 1) * A;
  if (opacite <= 0) return;
  const ombre = altitude + 0.92,
    haut = Y - altitude * PENTE,
    balance = 0.035 * Math.sin(t * 0.7),
    face = (t / 5.5) % 8, // il tourne sur lui-même : huit faces, qui se fondent l'une dans l'autre
    feu = Math.max(0, Math.sin(t * 0.5 - 0.6)) ** 10;
  ctx.globalAlpha = 0.3 * opacite;
  pose(ombres, 'ballon', 0, X + SOLEIL[0] * ombre, Y + SOLEIL[1] * ombre + 0.47, -0.47);
  ctx.globalAlpha = opacite;
  pose(art.vols, 'ballon', Math.floor(face), X, haut, -0.47, balance);
  ctx.globalAlpha = opacite * (face % 1);
  pose(art.vols, 'ballon', Math.floor(face + 1) % 8, X, haut, -0.47, balance);
  if (feu <= 0.02) return;
  /* le brûleur, de temps en temps */
  const cx = x(X),
    cy = y(Y - (altitude + 0.66) * PENTE),
    d = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.36 * u);
  d.addColorStop(0, '#ffc46a');
  d.addColorStop(1, '#ff8a3a00');
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.42 * feu * opacite;
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(cx, cy, 0.335 * u, 0, 7);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function dessineParapente(oriente, A) {
  const [X, Y, a] = cap('aile', t),
    altitude = 0.34 + 0.07 * Math.sin(t * 0.42) + 0.05 * Math.sin(t * 0.17),
    ombre = altitude + 0.74,
    haut = Y - altitude * PENTE,
    balance = 0.02 * Math.sin(t * 1.25); // le pilote, sous l'aile
  ctx.globalAlpha = 0.3 * A;
  oriente(ombres, 'aile', 32, a, X + SOLEIL[0] * ombre, Y + SOLEIL[1] * ombre + 0.38, -0.38);
  ctx.globalAlpha = A;
  oriente(art.vols, 'pilote', 32, a, X - Math.sin(a) * balance, haut + Math.cos(a) * balance, -0.03);
  oriente(art.vols, 'aile', 32, a, X, haut, -0.38);
}
