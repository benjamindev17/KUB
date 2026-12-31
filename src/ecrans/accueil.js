/* L'accueil : le logo, son cube d'or, et les pièces qui tombent lentement derrière. */
import { dessinePiece } from '../affichage/blocs.js';
import { dpr, H, T, W } from '../affichage/geometrie.js';
import { art } from '../affichage/images.js';
import { balaie, copeau } from '../affichage/particules.js';
import { calque, ctx, toile } from '../affichage/toile.js';
import { DECORS } from '../capitales/index.js';
import { anim, etat } from '../etat.js';
import { FORMES } from '../moteur/index.js';
import { $, calme, teintePage, vibre } from '../outils/dom.js';
import { borne, hasard } from '../outils/maths.js';
import { son } from '../sons/sons.js';
import { fermeDialogue } from './dialogues/dialogue.js';
import { montreEcran } from './navigation.js';

/* Trois lettres de métal, et un cube d'or qui se cale dans le creux du U. En pixels de logo.webp :
   sa taille, la place du cube [x, y, largeur, hauteur], le bas du creux, l'axe des trois lettres,
   et pour chaque lettre où elle commence, où elle finit et ses couleurs. */
const LOGO = {
  largeur: 1191,
  hauteur: 630,
  cube: [498, 204, 162, 216],
  creux: 379,
  milieu: 580.5,
  lettres: [
    [48, 369, ['#35a6ff', '#8ff2ff', '#6a35ff']],
    [414, 744, ['#ff58b6', '#ffb4e8', '#b638f4']],
    [789, 1113, ['#ff8038', '#ffd45c', '#ff2c62']],
  ],
};
const CHUTE = 0.34; // secondes que met le cube à tomber
const SAUT = 0.46; // et à sauter, quand on touche le logo

let place = {}; // le logo à l'écran : x, y, l, h, et k pixels d'écran par pixel d'image
let chuteT = -0.3; // depuis le début de la chute
let sautT = 9; // depuis le début du saut

/* Le logo est à la même place que sur l'écran d'attente : quand le jeu est prêt, seul le cube arrive. */
export function placeLogo() {
  const l = Math.min(W, H * 0.945, 500),
    k = l / LOGO.largeur,
    h = LOGO.hauteur * k;
  pluie = null;
  place = { x: W / 2 - LOGO.milieu * k, y: Math.max(8, H * 0.385 - h / 2), l, h, k };
  Object.assign($('#attente img').style, { left: place.x + 'px', top: place.y + 'px', width: l + 'px' });
}

/* ---- la pluie de pièces : chacune garde son couloir, elles ne se croisent jamais, et s'effacent derrière le logo et les boutons du haut ---- */
const GOUTTES = FORMES.flatMap((F, f) => (F.poids && F.n > 2 && F.n < 6 && F.w < 4 && F.h < 4 ? [f] : []));
let pluie = null;
let teinte = 0;
let presence = 0; // de 0 à 1 : la pluie paraît et s'en va en douceur
export const ilPleut = () => presence > 0;

/* Une nouvelle pièce dans le couloir de g, à la hauteur y ; sans elle, juste au-dessus de l'écran. */
function goutte(g, y) {
  const couloir = W / pluie.couloirs,
    u = [0.6, 0.42, 0.52, 0.38][g.c % 4] * T,
    f = GOUTTES[Math.floor(hasard(0, GOUTTES.length))],
    F = FORMES[f];
  teinte = (teinte + 2) % 5;
  return Object.assign(g, {
    p: { f, k: teinte + 1 },
    u,
    x: g.c * couloir + u / 2 + hasard(0, couloir - F.w * u),
    y: y ?? -(F.h + 0.6) * u,
  });
}

function faitPluie() {
  pluie = [];
  pluie.couloirs = Math.max(4, Math.round(W / T / 2));
  for (let c = 0; c < pluie.couloirs; c++)
    for (const i of [0, 1]) pluie.push(goutte({ c }, ((((c * 0.618) % 1) + i) / 2) * H));
}

export function dessinePluie() {
  presence = borne(presence + (etat.phase === 'accueil' ? 2.4 : -5) * etat.pas, 0, 1);
  if (!pluie) faitPluie();
  for (const g of pluie) {
    g.y += 0.62 * g.u * etat.pas;
    if (g.y > H + g.u) goutte(g);
    const milieu = g.y + ((FORMES[g.p.f].h - 1) / 2) * g.u,
      loinDuLogo = borne((Math.abs(milieu - place.y - 0.52 * place.h) / place.h - 0.44) / 0.26, 0, 1),
      opacite = loinDuLogo * borne((milieu - 60) / 50, 0, 1) * presence;
    if (opacite > 0.01) dessinePiece(g.p, g.x, g.y, g.u, opacite);
  }
}

/* ---- le logo ---- */

/* Une bande de lumière traverse les lettres en biais ; u : de 0 à 1. */
let lustre = null;
function dessineReflet(u, y) {
  const { x, l, h } = place,
    w = Math.round(l * dpr),
    z = Math.round(h * dpr);
  if (lustre?.[0].width !== w || lustre[0].height !== z) lustre = calque(w, z);
  const [c, a] = lustre,
    milieu = (-0.2 + 1.4 * u) * w,
    d = a.createLinearGradient(milieu - 0.12 * w, 0, milieu + 0.12 * w, 0.1 * w);
  d.addColorStop(0, '#fff0');
  d.addColorStop(0.42, '#ffffff8c');
  d.addColorStop(0.58, '#ffffff8c');
  d.addColorStop(1, '#fff0');
  a.globalCompositeOperation = 'copy';
  a.drawImage(art.logo, 0, 0, w, z);
  a.globalCompositeOperation = 'source-in';
  a.fillStyle = d;
  a.fillRect(0, 0, w, z);
  ctx.drawImage(c, x, y, l, h);
}

function choc() {
  son.cube();
  vibre(16);
}
/* Quand le cube touche le fond du U, le logo encaisse ; t : depuis le choc. */
const encaisse = t => (t < 0 ? 0 : 5 * Math.exp(-9 * t) * Math.cos(30 * t));

/* Hauteur du cube au-dessus de sa place : il tombe, rebondit une fois, puis ne bouge que si l'on touche le logo. */
function hauteurDuCube(y) {
  const { k } = place,
    [, b, , ch] = LOGO.cube,
    t = chuteT - CHUTE;
  if (calme()) return 0;
  if (t < 0) return (1 - (Math.max(0, chuteT) / CHUTE) ** 2) * (y + (b + ch) * k);
  if (sautT < SAUT) return Math.sin((Math.PI * sautT) / SAUT) * 150 * k;
  if (t < 0.22) return Math.sin((Math.PI * t) / 0.22) * 22 * k;
  return 0;
}

export function dessineAccueil() {
  const { x, l, h, k } = place,
    [a, b, cl, ch] = LOGO.cube,
    enChute = chuteT < CHUTE,
    fixe = calme();
  chuteT += etat.pas;
  sautT += etat.pas;
  const t = chuteT - CHUTE;
  if (!fixe) dessinePluie();
  if (!fixe && enChute && t >= 0) {
    choc();
    for (let i = 0; i < 12; i++)
      copeau({
        x: x + (a + cl * hasard(0.1, 0.9)) * k,
        y: place.y + (b + ch * 0.8) * k,
        vx: hasard(-6, 6) * T,
        vy: hasard(-9, -2) * T,
        o: hasard(0, 6),
        vo: hasard(-14, 14),
        l: hasard(0.05, 0.12) * T,
        c: ['#ffd84a', '#ffb300', '#fff'][i % 3],
        d: hasard(0.3, 0.6),
      });
  }
  const y = place.y + (fixe ? 0 : encaisse(t) + encaisse(sautT - SAUT) + 2.5 * Math.sin(Math.max(0, t) * 1.2)),
    haut = hauteurDuCube(y);
  ctx.drawImage(art.logo, x, y, l, h);
  if (!haut) ctx.drawImage(art.cube, 0, 0, cl, ch, x + a * k, y + b * k, cl * k, ch * k);
  else {
    /* en l'air, une autre image du cube, et le bas du U passe devant lui */
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, -9, l, y + LOGO.creux * k + 9);
    ctx.clip();
    ctx.drawImage(art.cube, cl, 0, cl, ch, x + a * k, y + b * k - haut, cl * k, ch * k);
    ctx.restore();
  }
  const u = ((t - 0.3) % 6) / 0.95;
  if (!fixe && u > 0 && u < 1) dessineReflet(u * u * (3 - 2 * u), y);
}

/* Au départ, le logo éclate en copeaux de ses couleurs. */
export function eclateLogo() {
  if (calme()) return;
  const { x, y, k } = place;
  for (const [debut, fin, couleurs] of LOGO.lettres)
    for (let i = 0; i < 38; i++)
      copeau({
        x: x + hasard(debut, fin) * k,
        y: y + hasard(40, 530) * k,
        vx: hasard(-6, 6) * T,
        vy: hasard(-10, 1) * T,
        o: hasard(0, 6),
        vo: hasard(-14, 14),
        l: hasard(0.08, 0.27) * T,
        c: couleurs[i % 3],
        d: hasard(0.4, 0.85),
      });
}

/* Toucher le logo fait sauter le cube. */
export function toucheLogo(e) {
  if (sautT <= 0.7 || chuteT <= 1 || calme()) return;
  const b = toile.getBoundingClientRect(),
    dx = e.clientX - b.left - W / 2,
    dy = e.clientY - b.top - place.y - place.h / 2;
  if (Math.abs(dx) >= place.l / 2 || Math.abs(dy) >= place.h / 2) return;
  sautT = 0;
  son.clic();
  setTimeout(() => etat.phase === 'accueil' && choc(), SAUT * 1000);
}

export function ouvreAccueil() {
  etat.partie = null;
  etat.phase = 'accueil';
  etat.glisse = etat.clavier = etat.plonge = null;
  etat.lieu = 0;
  balaie();
  anim.tombants = [];
  anim.eclats = [];
  anim.cueillis = [];
  anim.rayons = [];
  teintePage(DECORS[0].ciel[1]);
  fermeDialogue();
  montreEcran();
}
