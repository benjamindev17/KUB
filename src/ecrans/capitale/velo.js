/* Le vélo suit la piste rouge de la carte. Il avance toujours droit devant et ne quitte jamais la piste.

   Une piste (capitales/<capitale>/piste.js) est faite de nœuds et de tronçons :
     troncons   [nœud de départ, nœud d'arrivée, [x, y, x, y, …]]
     arrets     devant chaque localisation : [tronçon, distance depuis son départ, sens]
     suites     à chaque nœud, le tronçon que prend la promenade selon celui d'où l'on vient, au hasard s'il y en a plusieurs */
import { art } from '../../affichage/images.js';
import { calque } from '../../affichage/toile.js';
import { CADRE_CARTE, CAPITALES, PISTES } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { calme } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { localisationActuelle } from '../../sauvegarde/progression.js';

/* À chaque point d'un tronçon, la distance depuis son départ. */
const pistes = PISTES.map(P => ({
  ...P,
  distances: P.troncons.map(([, , p]) => {
    const l = [0];
    for (let i = 2; i < p.length; i += 2) l.push(l[l.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    return l;
  }),
}));
let piste = pistes[0];
const longueur = (k, Q = piste) => Q.distances[k][Q.distances[k].length - 1];

/* P : le chemin devant lui, des points [x, y, tronçon, distance, pas jusqu'au suivant, vitesse permise] ; i, f : le point passé, et la distance
   depuis ; v : sa vitesse, vm : la plus grande ; a : sa direction ; sens : celui des distances ; but : une localisation, ou -1 en promenade ;
   roule : les tours de pédale. */
const velo = { P: [], i: 0, f: 0, v: 0, vm: 1, a: 0, sens: 1, but: -1, roule: 0 };

const DEMI_TOUR = 0.5; // ce que coûte un demi-tour, en cases, quand on cherche le plus court chemin

/* Passe à la piste d'une autre capitale. */
export function changeDePiste(c) {
  piste = pistes[c];
  velo.P = [];
  velo.but = -1;
}

/* Les points d'un tronçon entre deux distances, dans un sens ou dans l'autre. */
function portion(k, de, a, Q = piste) {
  const p = Q.troncons[k][2],
    l = Q.distances[k],
    n = Math.max(1, Math.round(Math.abs(a - de) / 0.05)),
    points = [];
  for (let j = 0; j <= n; j++) {
    const s = de + ((a - de) * j) / n;
    let i = 1;
    while (i < l.length - 1 && l[i] < s) i++;
    const q = (s - l[i - 1]) / (l[i] - l[i - 1]);
    points.push([
      p[2 * i - 2] + (p[2 * i] - p[2 * i - 2]) * q,
      p[2 * i - 1] + (p[2 * i + 1] - p[2 * i - 1]) * q,
      k,
      s,
      0,
    ]);
  }
  return points;
}

/* Une place sur une piste, à la part f du tronçon k : [x, y, direction]. */
export function placeSurPiste(c, k, f) {
  const P = portion(k, 0, longueur(k, pistes[c]), pistes[c]),
    i = Math.round(P.length * f),
    [x, y] = P[i],
    [x1, y1] = P[i + 2];
  return [x, y, Math.atan2(y1 - y, x1 - x)];
}

/* Ajoute des points au chemin et arrondit le virage du raccord, sur « rayon » points, sans toucher ce que le vélo a déjà passé. */
function colle(points, rayon = 6) {
  const P = velo.P,
    d = P.length;
  for (const q of d ? points.slice(1) : points) P.push(q);
  if (d && rayon)
    for (let r = 0; r < 9; r++)
      for (let i = Math.max(velo.i + 2, d - rayon); i < Math.min(P.length - 1, d + 5); i++)
        for (const c of [0, 1]) P[i][c] = (P[i - 1][c] + 2 * P[i][c] + P[i + 1][c]) / 4;
  for (let i = Math.max(0, d - 10); i < P.length - 1; i++)
    P[i][4] = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  for (let i = Math.max(1, d - 9); i < P.length; i++) {
    const a = P[i - 1],
      b = P[i],
      c = P[i + 1];
    if (!c) {
      b[5] = 9;
      continue;
    }
    const virage = recale(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    b[5] = Math.max(0.42, Math.sqrt((5 * (a[4] + b[4])) / 2 / Math.max(0.02, Math.abs(virage))));
  }
}
const recale = angle => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI)); // entre -π et π

/* Le plus court chemin d'un point de la piste à un autre : une liste de [tronçon, de, à]. */
function itineraire(k0, s0, sens, k1, s1) {
  let mieux = null;
  const vus = {},
    file = [],
    propose = (d, etapes) => {
      if (!mieux || d < mieux.d) mieux = { d, etapes };
    };
  if (k0 === k1) propose(Math.abs(s1 - s0) + ((s1 - s0) * sens < 0 ? DEMI_TOUR : 0), [[k0, s0, s1]]);
  for (const c of [1, -1]) {
    const bout = c > 0 ? longueur(k0) : 0;
    file.push({
      noeud: piste.troncons[k0][c > 0 ? 1 : 0],
      d: Math.abs(bout - s0) + (c === sens ? 0 : DEMI_TOUR),
      etapes: [[k0, s0, bout]],
    });
  }
  while (file.length) {
    file.sort((a, b) => a.d - b.d);
    const { noeud, d, etapes } = file.shift();
    if (vus[noeud]) continue;
    vus[noeud] = true;
    piste.troncons.forEach(([a, b], k) => {
      const l = longueur(k);
      for (const [depart, arrivee, de, vers] of [
        [a, b, 0, l],
        [b, a, l, 0],
      ]) {
        if (depart !== noeud) continue;
        if (k === k1) propose(d + Math.abs(s1 - de), [...etapes, [k, de, s1]]);
        file.push({ noeud: arrivee, d: d + l, etapes: [...etapes, [k, de, vers]] });
      }
    });
  }
  return mieux.etapes;
}

/* Où il est : [x, y]. */
function surPiste() {
  const { P, i, f } = velo,
    a = P[i],
    b = P[i + 1] || a,
    q = a[4] ? f / a[4] : 0;
  return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
}
const arretDe = m => piste.arrets[m - CAPITALES[etat.capitale].de];

/* Pose le vélo à l'arrêt d'une localisation, tourné dans le sens de la promenade. */
export function gareVelo(m) {
  const [k, s, sens] = arretDe(m);
  Object.assign(velo, { P: portion(k, s, s + 0.1 * sens), i: 0, f: 0, v: 0, sens, but: m });
  colle([velo.P[1]]);
  const [a, b] = velo.P;
  velo.a = Math.atan2(b[1] - a[1], b[0] - a[0]);
  velo.P.length = 1;
}

/* Envoie le vélo vers une localisation, ou le laisse se promener si m vaut -1. */
export function envoieVelo(m) {
  if (velo.but === m && velo.P.length) return;
  if (calme()) return m >= 0 && gareVelo(m);
  if (!velo.P.length) gareVelo(m < 0 ? localisationActuelle() : m);
  velo.but = m;
  const p = velo.P[velo.i],
    q = velo.P[velo.i + 1],
    [x, y] = surPiste(),
    ici = [x, y, p[2], p[3], 0];
  if (q && q[2] === p[2]) ici[3] = p[3] + (q[3] - p[3]) * (p[4] ? velo.f / p[4] : 0);
  velo.P = [ici];
  velo.i = velo.f = 0;
  if (m < 0) {
    velo.vm = 0.62;
    colle(portion(ici[2], ici[3], velo.sens > 0 ? longueur(ici[2]) : 0));
    return;
  }
  const etapes = itineraire(ici[2], ici[3], velo.sens, ...arretDe(m)),
    [k, de, a] = etapes[0];
  velo.vm = borne(1.5 + 0.5 * etapes.reduce((t, [, u, v]) => t + Math.abs(v - u), 0), 1.6, 3.4);
  if ((a - de) * velo.sens < 0) {
    velo.sens = Math.sign(a - de);
    colle(demiTour(ici), 0);
    etapes[0] = [k, de + velo.sens * Math.min(0.24, Math.abs(a - de) * 0.7), a];
    colle([ici, ...portion(...etapes[0])], 1);
  } else colle(portion(k, de, a));
  for (const etape of etapes.slice(1)) colle(portion(...etape));
}

/* Un petit arc sur la gauche, avant de rejoindre la piste dans l'autre sens. */
function demiTour(ici) {
  const [x, y, k, s] = ici,
    r = 0.06,
    cos = Math.cos(velo.a),
    sin = Math.sin(velo.a),
    arc = [ici];
  for (let j = 1; j <= 8; j++) {
    const t = (j * Math.PI) / 8,
      avant = Math.sin(t),
      cote = 1 - Math.cos(t);
    arc.push([x + r * (sin * cote + cos * avant), y + r * (-cos * cote + sin * avant), k, s, 0]);
  }
  return arc;
}

export function avanceVelo(dt) {
  const v = velo;
  if (!v.P.length) return;
  let reste = -v.f; // le chemin devant lui
  for (let i = v.i; i < v.P.length - 1; i++) reste += v.P[i][4];
  if (v.but < 0 && reste < 1) prolonge();

  /* Sa vitesse : il freine avant un virage ou son but, et file quand il sort de l'image. */
  const horsImage = v.P[v.i][1] < -1.15 || v.P[v.i][0] > 8.3;
  let visee = v.but < 0 ? v.vm * (horsImage ? 7 : 1) : Math.min(v.vm, Math.sqrt(7 * Math.max(0, reste)));
  for (let i = v.i, l = -v.f; i < v.P.length - 2 && l < 0.9; i++) {
    l += v.P[i][4];
    visee = Math.min(visee, Math.sqrt(v.P[i + 1][5] ** 2 + 9 * Math.max(0, l)));
  }
  v.v += borne(visee - v.v, -14 * dt, 5.5 * dt);

  /* Il avance d'autant. */
  let d = Math.max(0, v.v) * dt;
  v.roule += Math.min(d / 0.4, 2.4 * dt);
  while (d > 0 && v.i < v.P.length - 1) {
    const l = v.P[v.i][4] - v.f;
    if (d < l) {
      v.f += d;
      d = 0;
    } else {
      d -= l;
      v.f = 0;
      v.i++;
    }
  }
  if (v.i > 60) {
    v.P.splice(0, v.i);
    v.i = 0;
  }
  const p = v.P[v.i],
    q = v.P[v.i + 1];
  if (!q) {
    v.v = 0;
    return;
  }
  if (q[2] === p[2] && q[3] !== p[3]) v.sens = Math.sign(q[3] - p[3]);

  /* Il se tourne vers un point un peu plus loin. */
  let j = v.i + 1,
    l = p[4] - v.f;
  while (l < 0.05 && j < v.P.length - 1) l += v.P[j++][4];
  const [x, y] = surPiste(),
    b = v.P[j];
  if (l > 0.012) v.a += recale(Math.atan2(b[1] - y, b[0] - x) - v.a) * (1 - Math.exp(-dt * 20));
}

/* La promenade continue : un tronçon de plus au bout du chemin. */
function prolonge() {
  const [, , k, s] = velo.P[velo.P.length - 1],
    noeud = piste.troncons[k][s > longueur(k) / 2 ? 1 : 0],
    choix = piste.suites[noeud][k],
    suivant = choix.length ? choix[(Math.random() * choix.length) | 0] : choix,
    l = longueur(suivant);
  colle(piste.troncons[suivant][0] === noeud ? portion(suivant, 0, l) : portion(suivant, l, 0));
}

/* ---- le dessin : vu d'en haut, dans 32 directions et 4 temps de pédalage ---- */
const PLAN = 192, // la toile où l'on prépare le vélo, en pixels
  COTE = 0.56 * 1.22, // et ce qu'elle couvre, en cases
  PIED = [0.22 / 0.56, 0.35 / 0.56], // la place du vélo dedans
  [plan, ctxPlan] = calque(PLAN, PLAN);

/* Dessine un vélo tourné de « angle » en (X, Y) ; x, y, u : des cases vers les pixels de c.
   Le masque de la carte retire ce qui passe devant lui : un pont, des palmiers, des haubans. */
export function dessineUnVelo(c, [X, Y, angle], roule, masque, x, y, u) {
  if (Y < -1.3 || X > 8.4 || X < -0.4 || !art.velo || !masque) return;
  const n = art.velo.width / 16, // seize directions par rangée
    k = ((Math.round((angle / Math.PI) * 16) % 32) + 32) % 32,
    temps = Math.floor(roule * 4) & 3,
    ox = PIED[0] * PLAN,
    oy = PIED[1] * PLAN,
    x0 = X - PIED[0] * COTE,
    y0 = Y - PIED[1] * COTE,
    g = masque.width / 8;
  ctxPlan.setTransform(1, 0, 0, 1, 0, 0);
  ctxPlan.globalCompositeOperation = 'source-over';
  ctxPlan.clearRect(0, 0, PLAN, PLAN);
  ctxPlan.translate(ox, oy);
  ctxPlan.rotate(angle - (k * Math.PI) / 16); // l'image la plus proche, puis le reste de l'angle
  ctxPlan.drawImage(art.velo, (k % 16) * n, (temps * 2 + (k >> 4)) * n, n, n, -ox, -oy, PLAN, PLAN);
  ctxPlan.setTransform(1, 0, 0, 1, 0, 0);
  ctxPlan.globalCompositeOperation = 'destination-out';
  ctxPlan.drawImage(masque, x0 * g, (y0 - CADRE_CARTE[0]) * g, COTE * g, COTE * g, 0, 0, PLAN, PLAN);
  c.drawImage(plan, x(x0), y(y0), COTE * u, COTE * u);
}

export function dessineVelo(c, x, y, u) {
  if (velo.P.length) dessineUnVelo(c, [...surPiste(), velo.a], velo.roule, art.masques[etat.capitale], x, y, u);
}
