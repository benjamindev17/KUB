/* Le mode libre : une partie sans fin et sans chrono, des pièces au hasard. Toutes les 10 lignes, un palier : le décor change,
   des blocs gris tombent et les pièces durcissent. La partie s'arrête quand plus rien ne rentre. */
import { LOCALISATIONS } from '../capitales/localisations.js';
import { complete, pleines, possible, rangs, tient } from './grille.js';
import { alea, couleurs, tire } from './hasard.js';
import { FORMES } from './pieces.js';
import { ACIER, PALIER, VIDE } from './reglages.js';
import { secours } from './tirage.js';

const difficulte = palier => Math.min(1, ((palier - 1) / 9) ** 1.25); // de 0 au premier palier à 1 au dixième

/* Poids des pièces classiques au premier palier et au dixième, par rang dans FORMES. Les formes tordues n'arrivent que peu à peu. */
const TRANCHES = [
  [1, 1.4, 1], // le bloc seul
  [3, 2.6, 1.2], // deux blocs
  [5, 4, 2.2], // barres de trois
  [6, 4, 2.4], // carré
  [8, 2, 2], // rectangles
  [9, 0.8, 1.6], // grand carré
  [13, 2, 1.4], // petits angles
  [21, 1.2, 1.5], // L
  [25, 1, 1.6], // T
  [29, 0.4, 1], // S
  [33, 0.5, 1], // grands angles
  [42, -0.5, 1], // diagonales de trois : à partir du cinquième palier
];
const POIDS = FORMES.map((_, i) => TRANCHES.find(([fin]) => i < fin)?.slice(1));

/* Les nouvelles pièces, une famille par ligne, entrent deux par deux du premier au quatrième palier :
   dessins, palier d'entrée, poids de la famille en entrant, puis au dixième palier. */
const FAMILLES = [
  ['10/01 01/10', 1, 5, 5],
  ['010/010/111 111/010/010 001/111/001 100/111/100', 1, 1.8, 2.5],
  ['111/101 101/111 11/10/11 11/01/11', 2, 2, 3],
  ['010/111/010', 2, 1.2, 2],
  ['100/110/011 001/011/110 110/011/001 011/110/100', 3, 1.8, 3],
  ['010/101/010', 3, 1.2, 2],
  ['110/010/011 011/010/110 100/111/001 001/111/100', 4, 1.8, 3],
  ['111/101/111', 4, 0.6, 1.2],
].map(([dessins, palier, debut, fin]) => ({ dessins: dessins.split(' '), palier, debut, fin }));
const FAMILLE = FORMES.map(f => FAMILLES.find(F => F.dessins.includes(f.s)));

function poids(i, palier) {
  const F = FAMILLE[i];
  if (!F) return POIDS[i] ? Math.max(0, POIDS[i][0] + (POIDS[i][1] - POIDS[i][0]) * difficulte(palier)) : 0;
  if (palier < F.palier) return 0;
  return (F.debut + (F.fin - F.debut) * Math.min(1, (palier - F.palier) / (10 - F.palier))) / F.dessins.length;
}

const TOUTES = FORMES.map((_, i) => i);
function tirageLibre(G) {
  const o = rangs(G.g),
    h = alea(G.graine * 7919 + G.tour * 1299709 + 17);
  G.tour++;
  const sur = h() < 1.75 - 0.11 * G.palier, // les trois pièces peuvent être posées
    aide = h() < 0.97 - 0.85 * difficulte(G.palier); // une ligne est possible tout de suite
  let presque, moinsBien;
  for (let essai = 0; essai < 60; essai++) {
    const k = couleurs(h),
      t = [0, 1, 2].map(i => ({ f: tire(TOUTES, f => poids(f, G.palier), h), k: k[i] })),
      formes = t.map(p => FORMES[p.f]);
    if ((t[0].f === t[1].f && t[1].f === t[2].f) || !formes.some(f => tient(o, f))) continue;
    if (sur && !possible(o, formes)) {
      moinsBien ||= t;
      continue;
    }
    if (!aide || formes.some(f => complete(o, f))) return t;
    presque ||= t;
  }
  return presque || moinsBien || secours();
}

/* Les blocs gris tombent sur des cases vides, sans finir de ligne et sans jamais bloquer les pièces en main. */
const combienDeGris = palier => Math.min(8, 1 + (palier >> 1));
function pluieDeGris(G) {
  const h = alea(G.graine * 6101 + G.palier * 15485863 + 99),
    formes = G.mains.filter(Boolean).map(p => FORMES[p.f]);
  for (let n = combienDeGris(G.palier); n > 0; n--)
    for (let essai = 0; essai < 30; essai++) {
      const cases = G.g
          .flatMap((v, q) => (v ? [] : [q]))
          .map(q => [h(), q])
          .sort((a, b) => a[0] - b[0])
          .slice(0, n)
          .map(x => x[1]),
        o = rangs(G.g);
      for (const q of cases) o[q >> 3] |= 1 << (q % 8);
      const p = pleines(o);
      if (p.r.length || p.c.length || (formes.length && !possible(o, formes))) continue;
      for (const q of cases) {
        G.g[q] = ACIER;
        G.e[q] = 0;
      }
      return cases;
    }
  return [];
}

export function libre(graine) {
  const G = {
    libre: true,
    type: 'libre',
    m: 0, // le décor, qui change à chaque palier
    n: 0,
    graine: graine || 1 + ((Math.random() * 1e6) | 0),
    palier: 1,
    score: 0,
    serie: 0,
    sursis: 0,
    but: [],
    reste: [],
    ms: 0,
    sec: 0,
    faites: 0,
    poses: 0,
    tour: 0,
    monte: 0,
    mains: [],
    g: Array(64).fill(0),
    e: Array(64).fill(0),
  };
  G.mains = tirageLibre(G);
  return G;
}

/* Après chaque pièce : un point par bloc, 10 × lignes² par casse, multiplié par l'enchaînement. Il survit à une pièce sans ligne. */
export function avanceLibre(G, ev) {
  if (ev.lignes) {
    G.serie++;
    G.sursis = 0;
  } else if (++G.sursis > 1) G.serie = 0;
  ev.net = ev.lignes > 0 && !G.g.some(Boolean); // la grille est vide
  ev.gain = ev.lignes ? 10 * ev.lignes ** 2 * G.serie + (ev.net ? VIDE : 0) : 0;
  ev.points = ev.poses.length + ev.gain;
  G.score += ev.points;
  const palier = 1 + Math.floor(G.faites / PALIER);
  if (palier > G.palier) {
    G.palier = palier;
    G.m = (palier - 1) % LOCALISATIONS.length;
    ev.palier = palier;
    ev.gris = pluieDeGris(G);
  }
  if (!G.mains.some(Boolean)) {
    G.mains = tirageLibre(G);
    ev.neuf = true;
  }
  return ev;
}
