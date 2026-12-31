/* La vue globe : toutes les capitales vues de haut. On plonge vers celle qu'on touche ; en revenant, la caméra remonte. */
import { H, W } from '../../affichage/geometrie.js';
import { art, chargeCapitale } from '../../affichage/images.js';
import { dessineNuages } from '../../affichage/nuages.js';
import { calque, ctx, enLilas } from '../../affichage/toile.js';
import { CADRE_CARTE, CADRE_GLOBE, CAPITALES } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { $, CADENAS, calme, dit, vibre } from '../../outils/dom.js';
import { adoucit, borne } from '../../outils/maths.js';
import { accord, capitaleOuverte, resteAGagner } from '../../sauvegarde/progression.js';
import { sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { entreCapitale, ouvreCapitale } from '../capitale/capitale.js';
import { fermeDialogue } from '../dialogues/dialogue.js';
import { refuse } from '../modes.js';
import { montreEcran } from '../navigation.js';
import { dessineVols } from './vols.js';

const [GAUCHE, HAUT, LARGEUR, HAUTEUR] = CADRE_GLOBE;

let vue = { x: 4, y: 4, u: 1 }; // la case au milieu de l'écran, et les pixels par case
export function mesureGlobe() {
  const u = Math.max(H / HAUTEUR, Math.min(W / LARGEUR, (H - 70) / (HAUTEUR - 0.4))),
    dx = W / 2 / u,
    dy = H / 2 / u,
    large = LARGEUR * u > W;
  vue = {
    u,
    x: large ? borne(3.3, GAUCHE + dx, GAUCHE + LARGEUR - dx) : GAUCHE + LARGEUR / 2,
    y: borne(4.9, HAUT + dy, HAUT + HAUTEUR - dy),
  };
  /* Les boutons couvrent chaque capitale et son étiquette. */
  [...$('#capitales').children].forEach((b, i) => {
    const { ici, vers } = CAPITALES[i],
      y = c => H / 2 + (c - vue.y) * u,
      x = W / 2 + (ici[0] - vue.x) * u,
      l = Math.min(2.2 * u, W - 20),
      haut = Math.max(4, y(vers[1] - 1.2)),
      bas = Math.min(H - 10, y(ici[1]) + 24);
    Object.assign(b.style, { left: x - l / 2 + 'px', width: l + 'px', top: haut + 'px', height: bas - haut + 'px' });
  });
}

/* ---- le dessin ---- */

/* Une capitale fermée, en lilas, avec un bord fondu dans le paysage. */
let maquettes = null;
function maquette({ voile, vers }) {
  const [x, y, r] = voile || [...vers, 1.36],
    g = art.globe.width / LARGEUR,
    n = Math.round(2 * r * g),
    [c, a] = calque(n, n),
    d = a.createRadialGradient(n / 2, n / 2, n * 0.34, n / 2, n / 2, n * 0.5);
  a.drawImage(art.globe, -(x - r - GAUCHE) * g, -(y - r - HAUT) * g);
  enLilas(a, n, n);
  d.addColorStop(0, '#000');
  d.addColorStop(1, '#0000');
  a.globalCompositeOperation = 'destination-in';
  a.fillStyle = d;
  a.fillRect(0, 0, n, n);
  return { c, x: x - r, y: y - r, l: 2 * r };
}

/* Sur un écran large, les côtés prolongent les couleurs du bord : l'image en tout petit, très agrandie. */
let flou = null;
function reduit(image) {
  let c = image;
  for (let l = 448, h = 512; l >= 14; l /= 2, h /= 2) {
    const [d, a] = calque(l, h);
    a.drawImage(c, 0, 0, l, h);
    c = d;
  }
  return c;
}
function prolongeLesCotes(gauche, droite, y, h) {
  flou ||= reduit(art.globe);
  ctx.drawImage(flou, 0, 0, 3, 16, 0, y, gauche + 1, h);
  ctx.drawImage(flou, 11, 0, 3, 16, droite - 1, y, W - droite + 1, h);
}

const CIEL = [
  [0.1, 0.3, 2.2, 0.01],
  [0.55, 3.4, 1.9, 0.013],
  [0.8, 4.5, 2.0, 0.008],
];

/* De 0 à 1 : la part du voyage déjà faite vers la capitale. */
function plongee() {
  if (!etat.voyage) return 0;
  const { t, s } = etat.voyage;
  if (s > 0) {
    const k = borne(t / 0.86, 0, 1);
    return k * k * (2.2 - 1.2 * k);
  }
  return (1 - borne(t / 0.62, 0, 1)) ** 2;
}

/* Même près d'un bord, l'image couvre tout l'écran : décale p pour qu'elle aille de p + debut à p + debut + taille. */
const serre = (p, debut, taille, ecran) =>
  taille < ecran ? p : p - Math.max(0, p + debut) + Math.max(0, ecran - (p + debut + taille));

export function dessineGlobe() {
  if (!art.globe) return;
  const k = plongee(),
    arrivee = calme() || etat.voyage ? 1 : adoucit(borne(etat.globeT / 0.55, 0, 1)),
    A = calme() ? 1 : borne(etat.globeT / 0.3, 0, 1),
    u = vue.u * 6.5 ** k * (1.12 - 0.12 * arrivee),
    l = LARGEUR * u,
    h = HAUTEUR * u,
    [vx, vy] = CAPITALES[etat.capitale].vers,
    /* la capitale visée va de sa place au milieu de l'écran */
    x0 = W / 2 + (vx - vue.x) * vue.u,
    y0 = H / 2 + (vy - vue.y) * vue.u,
    px = serre(x0 + (W / 2 - x0) * k, (GAUCHE - vx) * u, l, W),
    py = serre(y0 + (H / 2 - y0) * k, (HAUT - vy) * u, h, H),
    x = c => px + (c - vx) * u,
    y = c => py + (c - vy) * u;
  ctx.save();
  ctx.globalAlpha = A;
  if (x(GAUCHE) > 0) prolongeLesCotes(x(GAUCHE), x(GAUCHE + LARGEUR), y(HAUT), h);
  ctx.drawImage(art.globe, x(GAUCHE), y(HAUT), l, h);
  if (!etat.voyage || k < 0.6) {
    maquettes ||= CAPITALES.filter((_, c) => !capitaleOuverte(c)).map(maquette);
    for (const m of maquettes) ctx.drawImage(m.c, x(m.x), y(m.y), m.l * u, m.l * u);
  }
  if (k < 0.5) {
    const opacite = A * (1 - 2 * k);
    if (!calme()) dessineNuages(CIEL, 0.34 * opacite, part => x(GAUCHE - 2.4 + part * (LARGEUR + 2.8)), y, u);
    if (art.vols) dessineVols(x, y, u, opacite);
  }
  ctx.restore();
  $('#capitales').style.opacity = etat.voyage ? borne(1 - k * 5, 0, 1) : A;
}

/* La carte qu'on quitte s'efface pendant que la caméra remonte. */
export function dessineAdieu() {
  const { t, camera, voile } = etat.voyage,
    opacite = 1 - t / 0.26,
    [haut, hauteur] = CADRE_CARTE;
  if (opacite <= 0) return;
  ctx.globalAlpha = opacite;
  for (const image of [art.cartes[etat.capitale], voile])
    if (image?.width)
      ctx.drawImage(
        image,
        W / 2 - camera.x * camera.u,
        camera.fy + (haut - camera.y) * camera.u,
        8 * camera.u,
        hauteur * camera.u,
      );
  ctx.globalAlpha = 1;
}

/* ---- la navigation ---- */
export const globeAbsent = () => art.globe === null && !art.cartes.some((carte, c) => c && carte);

export function ouvreGlobe() {
  if (globeAbsent()) return ouvreCapitale();
  const { phase, camera, voile } = etat;
  if (phase === 'modes') son.plonge();
  maquettes = null;
  etat.voyage = phase === 'capitale' && camera && !calme() ? { t: 0, s: -1, camera: { ...camera }, voile } : null;
  etat.partie = etat.plonge = null;
  etat.phase = 'globe';
  etat.globeT = etat.voyage ? 9 : 0;
  fermeDialogue();
  montreEcran();
  nommeCapitales();
  mesureGlobe();
  $('#capitales').children[etat.capitale].focus({ preventScroll: true });
  dit('Choisis ta capitale.');
  /* Les cartes qu'on risque d'ouvrir arrivent pendant qu'on choisit. */
  setTimeout(() => {
    if (etat.phase === 'globe') for (let c = 1; c < CAPITALES.length; c++) chargeCapitale(c).catch(() => {});
  }, 500);
}

/* Les étiquettes : fermée, ouverte, ou ouverte et jamais visitée. */
export function nommeCapitales() {
  [...$('#capitales').children].forEach((b, c) => {
    const C = CAPITALES[c],
      ouverte = capitaleOuverte(c),
      allure = !ouverte ? 'clos' : sauve.vus[c] || !c ? 'ouvert' : 'ouvert neuve';
    b.innerHTML = `<b class="${allure}">${ouverte ? '' : CADENAS}${C.nom}<i class="drapeau" data-p="${C.pays}"></i></b>`;
    b.setAttribute(
      'aria-label',
      `${C.nom}, ${C.pays}` + (ouverte ? '' : `, ${accord('fermé', C)}. ${resteAGagner(c)}. Visiter`),
    );
  });
}

/* Une capitale fermée se visite aussi : on la voit en couleurs, puis le voile tombe et ses cadenas disent les points qu'il faut. */
async function visiteCapitale(c) {
  if (etat.voyage?.s > 0) return;
  if (!art.cartes[c]) {
    const b = $('#capitales').children[c];
    b.classList.add('charge');
    const arrivee = await chargeCapitale(c).then(
      () => true,
      () => false,
    );
    b.classList.remove('charge');
    if (etat.phase !== 'globe') return;
    if (!arrivee) return refuse(b, 'Cette capitale ne se charge pas. Vérifie ta connexion.');
    if (etat.voyage) return;
  }
  entreCapitale(c);
  son.plonge();
  vibre(8);
  if (calme() || !art.globe) return ouvreCapitale();
  $('#bulle').hidden = true;
  etat.voyage = { t: 0, s: 1 };
}

export function brancheGlobe() {
  $('#capitales').replaceChildren(
    ...CAPITALES.map((_, c) => {
      const b = document.createElement('button');
      b.className = 'capitale';
      b.addEventListener('click', () => visiteCapitale(c));
      return b;
    }),
  );
}
