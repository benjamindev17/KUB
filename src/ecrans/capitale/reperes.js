/* Les étiquettes par-dessus la carte : une grosse épingle là où l'on en est, un cadenas sur les localisations fermées.
   Une localisation hors de l'écran garde son étiquette au bord, avec une flèche. Aucune étiquette n'en couvre une autre. */
import { H, W } from '../../affichage/geometrie.js';
import { DECORS } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { LOCALISATIONS } from '../../moteur/index.js';
import { $, CADENAS, calme } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import {
  bientot,
  capitaleOuverte,
  ecusson,
  localisationActuelle,
  localisationOuverte,
  localisationsDe,
  patch,
  points,
} from '../../sauvegarde/progression.js';

/* Un repère : m sa localisation, e son élément, ici : c'est l'épingle ; zones : les rectangles qu'il occupe autour de son point
   [gauche, haut, droite, bas] ; l, haut, bas : la place qu'il lui faut au bord de l'écran ; p : où il est. */
const reperes = [];
const HAUT_ECRAN = 72; // sous les boutons
const ECART = 4; // entre deux étiquettes
const EPINGLE = `<i class="onde"></i><i class="onde deux"></i><span class="pin"><svg viewBox="0 0 72 96"><path d="M36 91C36 91 6 56 6 34a30 30 0 0 1 60 0c0 22-30 57-30 57z"/><circle cx="36" cy="34" r="13"/></svg></span>`;

/* Crée les étiquettes de la capitale affichée. */
export function poseReperes() {
  const lieux = localisationsDe(),
    actuelle = capitaleOuverte(etat.capitale) ? localisationActuelle() : -1,
    prochaine = lieux.find(m => !localisationOuverte(m)),
    parent = $('#reperes');
  parent.textContent = '';
  reperes.length = 0;
  for (const m of lieux) {
    const { nom, ouvre } = LOCALISATIONS[m],
      ouverte = localisationOuverte(m),
      ici = m === actuelle,
      e = document.createElement('div'),
      ferme = bientot(m) ? nom : m === prochaine ? `${points()}/${ouvre}` : ouvre;
    e.className = 'repere ' + (ici ? 'moi' : ouverte ? 'ouvert' : 'clos');
    e.innerHTML = `${ici ? EPINGLE : ''}<b>${ouverte ? nom + ecusson(m) : CADENAS + ferme}</b><i class="fleche"></i>`;
    parent.append(e);

    const b = e.querySelector('b'),
      l = b.offsetWidth / 2,
      h = b.offsetHeight / 2,
      milieu = ici ? 28 : 0, // sous l'épingle, l'étiquette descend
      cousu = ouverte && patch(m) > 0,
      zones = [[-l, milieu - h, l, milieu + h]];
    if (cousu) zones.push([l - 27, milieu - h - 23, l + 21, milieu - h + 29]);
    if (ici) zones.push([-38, -122, 38, -30], [-16, -30, 16, 0]); // la tête de l'épingle, qui saute, et sa pointe
    reperes.push({
      m,
      e,
      ici,
      zones,
      l: 2 * l + (cousu ? 16 : 0),
      haut: ici ? 94 : cousu ? 32 : 20,
      bas: ici ? 54 : 26,
    });
  }
}

const seTouchent = (A, ax, ay, B, bx, by) =>
  A.some(a =>
    B.some(
      b =>
        ax + a[0] < bx + b[2] + ECART &&
        ax + a[2] > bx + b[0] - ECART &&
        ay + a[1] < by + b[3] + ECART &&
        ay + a[3] > by + b[1] - ECART,
    ),
  );

/* À chaque image : x, y des cases vers l'écran, et l'opacité de la carte. */
export function placeReperes(x, y, opacite) {
  $('#reperes').style.opacity = etat.panneau ? 0 : opacite;
  if (etat.panneau) return;
  const vises = reperes.map(r => {
    const [cx, cy] = DECORS[r.m].ici,
      px = x(cx),
      py = y(cy),
      marge = r.l / 2 + 22,
      qx = borne(px, marge, W - marge),
      qy = borne(py, HAUT_ECRAN + r.haut, H - r.bas),
      dehors = Math.hypot(px - qx, py - qy) > 14;
    return { r, px, py, qx, qy, marge, dehors, rang: r.ici ? 0 : dehors ? 2 : 1 };
  });
  /* L'épingle d'abord, puis les étiquettes qui sont à leur place, puis celles retenues au bord : chacune s'écarte des précédentes. */
  const posees = [];
  for (const v of vises.sort((a, b) => a.rang - b.rang)) {
    const [ex, ey] = pasDeCote(v, posees);
    glisse(v.r, ex, ey);
    posees.push({ zones: v.r.zones, x: v.qx + ex, y: v.qy + ey });
    montre(v, v.qx + ex + v.r.rx, v.qy + ey + v.r.ry);
  }
}

/* Le plus petit déplacement [x, y] qui dégage une étiquette de celles déjà posées. */
function pasDeCote({ r, qx, qy, marge }, posees) {
  const libre = (u, v) =>
    qx + u >= marge &&
    qx + u <= W - marge &&
    qy + v >= HAUT_ECRAN + r.haut &&
    qy + v <= H - r.bas &&
    !posees.some(o => seTouchent(r.zones, qx + u, qy + v, o.zones, o.x, o.y));
  let mieux = [0, 0],
    cout = Infinity;
  if (libre(0, 0)) return mieux;
  const essaie = (u, v) => {
    const c = Math.hypot(u, v) * (r.cote === cote(u, v) ? 0.7 : 1); // elle préfère rester du même côté
    if (c < cout && libre(u, v)) {
      cout = c;
      mieux = [u, v];
    }
  };
  const us = [],
    vs = [],
    e = ECART + 0.01;
  for (const o of posees)
    for (const a of r.zones)
      for (const b of o.zones) {
        vs.push(o.y + b[1] - a[3] - qy - e, o.y + b[3] - a[1] - qy + e);
        us.push(o.x + b[0] - a[2] - qx - e, o.x + b[2] - a[0] - qx + e);
      }
  for (const v of vs) essaie(0, v);
  for (const u of us) essaie(u, 0);
  if (cout === Infinity) for (const v of vs) for (const u of us) essaie(u, v);
  return mieux;
}
const cote = (u, v) => Math.sign(u) + 3 * Math.sign(v);

/* Une étiquette reste collée à ce qui la pousse. Quand elle change de côté, elle y glisse : rx, ry est ce qui reste à parcourir. */
function glisse(r, ex, ey) {
  const saute = r.ex !== undefined && Math.hypot(ex - r.ex, ey - r.ey) > 30;
  if (r.ex === undefined || calme()) r.rx = r.ry = 0;
  else if (saute) {
    r.rx += r.ex - ex;
    r.ry += r.ey - ey;
  }
  r.ex = ex;
  r.ey = ey;
  r.cote = cote(ex, ey);
  r.rx *= 0.84;
  r.ry *= 0.84;
}

/* Pose l'étiquette en (X, Y). Sa flèche se montre quand la localisation est ailleurs que sous elle. */
function montre({ r, px, py, dehors }, X, Y) {
  const angle = Math.atan2(py - Y, px - X),
    bord = Math.min(
      r.l / 2 / Math.max(0.01, Math.abs(Math.cos(angle))),
      20 / Math.max(0.01, Math.abs(Math.sin(angle))),
    ),
    fleche = dehors || (!r.ici && Math.hypot(px - X, py - Y) > bord + 14);
  r.p = [X, Y];
  r.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
  r.e.classList.toggle('bord', fleche);
  if (!fleche) return;
  r.e.style.setProperty('--r', angle.toFixed(2) + 'rad');
  r.e.style.setProperty('--d', bord + 11 + 'px');
}

/* La localisation dont l'étiquette est sous ce point de l'écran, ou -1. */
export function repereSous(x, y) {
  const touche = ([g, h, d, b], [px, py]) => x > px + g - 8 && x < px + d + 8 && y > py + h - 8 && y < py + b + 8;
  return reperes.findLast(r => r.p && r.zones.some(z => touche(z, r.p)))?.m ?? -1;
}
