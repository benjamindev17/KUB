/* Le doigt, la souris, le clavier : prendre une pièce, la promener, la poser. */
import { RELIEF } from '../../affichage/blocs.js';
import { bas, gx, gy, T } from '../../affichage/geometrie.js';
import { toile } from '../../affichage/toile.js';
import { anim, etat } from '../../etat.js';
import { apercu, FORMES, rangs, rentre } from '../../moteur/index.js';
import { vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { son } from '../../sons/sons.js';
import { toucheLogo } from '../accueil.js';
import { posePiece } from './partie.js';

const formeDe = i => FORMES[etat.partie.mains[i].f];
const surLaToile = e => {
  const b = toile.getBoundingClientRect();
  return [e.clientX - b.left, e.clientY - b.top];
};

/* Où la pièce se poserait : { i, r, c }, avec ok au clavier. Rien si elle ne vise aucune case. */
export function cible() {
  const { glisse, clavier, partie } = etat;
  if (glisse) return glisse.cible && { i: glisse.i, ...glisse.cible };
  return clavier && partie?.mains[clavier.i] ? clavier : null;
}

/* La place libre la plus proche, à moins d'une case du doigt. */
function vise(f, x, y) {
  const c0 = (x - gx) / T - 0.5,
    r0 = (y - gy) / T - 0.5,
    o = rangs(etat.partie.g);
  let place = null,
    proche = 0.95;
  for (let r = Math.floor(r0) - 1; r <= r0 + 2; r++)
    for (let c = Math.floor(c0) - 1; c <= c0 + 2; c++) {
      const loin = Math.hypot(r - r0, c - c0);
      if (r < 0 || c < 0 || r + f.h > 8 || c + f.w > 8 || loin >= proche || !rentre(o, f, r, c)) continue;
      proche = loin;
      place = { r, c };
    }
  return place;
}

/* La pièce suit le doigt, une case au-dessus de lui pour rester visible. */
export function suit(e) {
  const g = etat.glisse,
    f = formeDe(g.i),
    [x, y] = surLaToile(e);
  g.ev = { clientX: e.clientX, clientY: e.clientY };
  g.loin ||= Math.hypot(x - g.x0, y - g.y0) > 0.45 * T;
  g.px = x - ((f.w - 1) * T) / 2;
  g.py = (g.doigt ? y - (f.h + 0.5) * T : y - ((f.h - 1) * T) / 2) - RELIEF * T;
  g.cible = g.loin ? vise(f, g.px, g.py + RELIEF * T * 0.5 + anim.decal) : null;
  changeDeCase(g);
}
/* Un cran à chaque case, plus clair si une ligne va partir. */
function changeDeCase(g) {
  const ici = g.cible ? g.cible.r * 8 + g.cible.c : -1;
  if (ici === g.vu) return;
  g.vu = ici;
  if (ici < 0) return;
  const { r, c } = apercu(etat.partie, etat.partie.mains[g.i], g.cible.r, g.cible.c),
    lignes = r.length + c.length;
  if (etat.temps - anim.caleT > 0.045) {
    anim.caleT = etat.temps;
    son.cale(lignes);
  }
  vibre(lignes ? 9 : 4);
}

export function lache() {
  etat.glisse = null;
}

function prend(e) {
  if (etat.phase === 'accueil' && !etat.arret) return toucheLogo(e);
  if (etat.phase !== 'jeu' || etat.arret || etat.glisse || e.button) return;
  const [x, y] = surLaToile(e),
    i = borne(Math.floor((x - gx) / ((8 * T) / 3)), 0, 2);
  if (y < gy + 8.1 * T || x < gx || x > gx + 8 * T || !etat.partie.mains[i]) return;
  e.preventDefault();
  try {
    toile.setPointerCapture(e.pointerId);
  } catch {}
  anim.geste = etat.temps;
  etat.glisse = {
    i,
    id: e.pointerId,
    doigt: e.pointerType !== 'mouse',
    x0: x,
    y0: y,
    loin: false, // elle a quitté sa place
    t: bas.t, // sa taille, qui rejoint celle de la grille
    cible: null,
  };
  etat.clavier = null;
  son.prend(formeDe(i).n);
  vibre(5);
  suit(e);
}
function pose(e) {
  if (e.pointerId !== etat.glisse?.id) return;
  suit(e);
  const { i, cible } = etat.glisse;
  if (cible) return posePiece(i, cible.r, cible.c);
  son.rate();
  lache();
}

/* Au clavier : 1, 2 ou 3 choisit une pièce, les flèches la déplacent, Entrée la pose. */
const FLECHES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
function touche(e) {
  if (etat.phase !== 'jeu' || etat.arret) return;
  const { mains, g } = etat.partie,
    choix = ['1', '2', '3'].indexOf(e.key),
    va = (i, r, c) => {
      const f = formeDe(i);
      r = borne(r, 0, 8 - f.h);
      c = borne(c, 0, 8 - f.w);
      etat.clavier = { i, r, c, ok: rentre(rangs(g), f, r, c) };
    };
  if (choix >= 0 && mains[choix]) return va(choix, etat.clavier?.r ?? 3, etat.clavier?.c ?? 3);
  if (!etat.clavier || !mains[etat.clavier.i]) return;
  const { i, r, c, ok } = etat.clavier,
    fleche = FLECHES[e.key];
  if (fleche) {
    e.preventDefault();
    va(i, r + fleche[0], c + fleche[1]);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (ok) posePiece(i, r, c);
    else son.rate();
  } else if (e.key === 'Escape') etat.clavier = null;
}

export function brancheGestes() {
  toile.addEventListener('pointerdown', prend);
  toile.addEventListener('pointermove', e => e.pointerId === etat.glisse?.id && suit(e));
  toile.addEventListener('pointerup', pose);
  toile.addEventListener('pointercancel', lache);
  toile.addEventListener('keydown', touche);
  bloqueLeZoom();
}

/* Le jeu garde toujours sa taille : ni défilement de la page, ni pincement (Safari compris), ni double tap, ni zoom au pavé tactile. */
function bloqueLeZoom() {
  const actif = { passive: false },
    empeche = e => e.preventDefault();
  document.addEventListener(
    'touchmove',
    e => (e.touches.length > 1 || !e.target.closest?.('#pages, #carte, #tour, #moi')) && empeche(e),
    actif,
  );
  for (const geste of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'])
    document.addEventListener(geste, empeche, actif);
  addEventListener('wheel', e => e.ctrlKey && empeche(e), actif);
}
