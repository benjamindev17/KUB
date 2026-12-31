/* Les sons du jeu : à chaque moment, quels sons partent ensemble. Les notes suivent la gamme de la localisation, sur cinq degrés :
   le degré 5 est la première note une octave plus haut, le degré 10 deux octaves plus haut, et ainsi de suite. */
import { AIRS } from '../capitales/index.js';
import { anim, etat } from '../etat.js';
import { hasard } from '../outils/maths.js';
import { sauve } from '../sauvegarde/sauvegarde.js';
import * as Synthese from './synthese.js';

/* Les téléphones ne laissent sortir le son qu'après un premier geste. */
let ac;
function reveille() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    if (ac.state !== 'running') ac.resume();
  } catch {}
}
export function brancheSons() {
  for (const geste of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(geste, reveille, true);
}

const air = () => AIRS[(etat.partie ? etat.partie.m : 0) % AIRS.length];
/* La fréquence d'un degré, décalé de quelques demi-tons. */
const hz = (degre, decalage = 0) => {
  const { base, gamme } = air(),
    dansLaGamme = ((degre % 5) + 5) % 5,
    demiTons = base + gamme[dansLaGamme] + 12 * Math.floor(degre / 5) + decalage;
  return 440 * 2 ** ((demiTons - 69) / 12);
};

/* v : force ; r : hauteur ; q : retard en secondes ; p : côté, de -1 à 1. */
const joue = (nom, options) => {
  if (sauve.son && ac)
    try {
      Synthese.joue(ac, nom, options);
    } catch {}
};
/* timbre : kal la kalimba, ver le verre, clo la cloche. */
const note = (timbre, f, options) => {
  if (sauve.son && ac)
    try {
      Synthese.note(ac, timbre, f, options);
    } catch {}
};
const alterne = (i, x) => (i % 2 ? x : -x); // une note à droite, une note à gauche

let bois = 0; // lequel des trois sons de bois vient de servir

export const son = {
  /* ---- les pièces ; n : leur nombre de blocs ---- */
  prend: n => joue('bulle', { v: 0.26, r: 1.14 - 0.035 * n }),
  rate: () => {
    joue('tac', { v: 0.26, r: 0.56 });
    joue('bulle', { v: 0.14, r: 0.62, q: 0.03 });
  },
  /* La pièce change de case ; lignes : ce qu'elle ferait partir ici. */
  cale: lignes => {
    joue('cale', { v: lignes ? 0.16 : 0.085, r: lignes ? 1.35 : 1 });
    if (lignes) note('ver', hz(9 + lignes), { v: 0.045 });
  },
  /* Chaque pose joue la note suivante de l'air ; muet : une ligne part, elle a sa propre musique. */
  pose: (n, x, muet) => {
    bois = (bois + 1 + ((Math.random() * 2) | 0)) % 3;
    joue('pose' + bois, { v: 0.6, r: (1.2 - 0.05 * (n - 1)) * hasard(0.98, 1.02), p: x });
    if (!muet) note('kal', hz(air().air[anim.air % 16]), { v: 0.155, p: x });
    anim.air++;
  },

  /* ---- les lignes ---- */

  /* n lignes d'un coup, au rang « serie » de l'enchaînement ; eclats : [instant, côté] de chaque bloc qui part. */
  lignes: (n, serie, eclats) => {
    const h = 2 * Math.min(serie - 1, 6),
      fin = eclats.length ? eclats.at(-1)[0] : 0.1;
    joue('choc', { v: 0.5 + 0.12 * Math.min(n, 3), r: 1 + 0.02 * serie, q: eclats[0]?.[0] || 0 });
    joue('vent', { v: 0.15 + 0.05 * n, r: 0.95 + 0.05 * serie });
    eclats.forEach(([q, p], i) => {
      note('kal', hz(5 + i, h), { v: 0.31, q, p });
      joue('bulle', { v: 0.2, r: 1.05 + 0.1 * i, q, p });
      if (n > 1) note('ver', hz(7 + i, h), { v: 0.1, q: q + 0.012, p: -p });
    });
    air().accord.forEach((d, i) => {
      note('ver', hz(5 + d, h), { v: 0.17, q: fin + 0.05 + i * 0.022, p: (i - 1.5) * 0.3 });
      if (n > 1) note('ver', hz(10 + d, h), { v: 0.09, q: fin + 0.09 + i * 0.03, p: (1.5 - i) * 0.4 });
    });
    if (n > 1 || serie > 2) joue('poudre', { v: 0.07 + 0.06 * n, q: fin });
    if (n > 2) note('clo', hz(0, h), { v: 0.22, q: fin + 0.04 });
  },
  arrivee: i => {
    note('ver', hz(10 + i), { v: 0.15 });
    joue('cale', { v: 0.16, r: 1.5 });
  },
  objet: i => {
    note('ver', hz(8 + i), { v: 0.16 });
    note('ver', hz(10 + i), { v: 0.19, q: 0.065 });
    joue('bulle', { v: 0.16, r: 1.4 + 0.1 * i });
  },

  /* ---- les nouveautés ---- */
  glace: () => joue('glace', { v: 0.42, r: hasard(0.94, 1.06) }),
  chrono: () => {
    ['tic', 'tac', 'tic'].forEach((n, i) => joue(n, { v: 0.3, q: i * 0.045, r: 1 + 0.12 * i }));
    note('ver', hz(10), { v: 0.15, q: 0.13 });
    note('ver', hz(12), { v: 0.15, q: 0.19 });
  },
  monte: () => joue('pierre', { v: 0.55 }),
  dore: (q = 0) => {
    [7, 10, 12, 14].forEach((d, i) => note('ver', hz(d), { v: 0.17, q: q + i * 0.045, p: alterne(i, 0.35) }));
    joue('poudre', { v: 0.16, q });
    note('clo', hz(5), { v: 0.13, q });
  },
  lumiere: (q = 0, n = 0) => {
    joue('vent', { v: 0.2, r: 1.5, q: Math.max(0, q - 0.1) });
    [5, 9, 12, 15, 17]
      .slice(0, 3 + Math.min(2, n >> 2))
      .forEach((d, i) => note('ver', hz(d), { v: 0.15, q: q + i * 0.032, p: alterne(i, -0.4) }));
    joue('poudre', { v: 0.12 + 0.012 * Math.min(n, 12), r: 1.25, q });
  },
  boum: () => joue('boum', { v: 0.95 }),

  /* ---- la manche ---- */
  bloque: () => {
    joue('eboule', { v: 0.6 });
    [4, 2, 0].forEach((d, i) => note('kal', hz(d), { v: 0.17, q: 0.5 + i * 0.15 }));
  },
  bip: () => {
    note('kal', hz(3), { v: 0.3 });
    joue('tac', { v: 0.3 });
  },
  depart: () => {
    [5, 8, 10].forEach((d, i) => note(i ? 'ver' : 'kal', hz(d), { v: 0.24 - 0.04 * i, q: i * 0.012 }));
    joue('vent', { v: 0.16, r: 1.2 });
    joue('choc', { v: 0.3 });
  },
  /* Les dix dernières secondes ; r : celles qui restent. */
  tic: r => {
    joue(r % 2 ? 'tic' : 'tac', { v: 0.18 + 0.025 * (10 - r) });
    if (r < 6) joue('battement', { v: 0.26 + 0.05 * (5 - r) });
  },

  /* ---- l'accueil et les cartes ---- */
  clic: () => joue('clic', { v: 0.3 }),
  cube: () => {
    joue('coup', { v: 0.42, r: 1.12 });
    joue('cale', { v: 0.26, r: 1.25 });
    note('ver', hz(7), { v: 0.1 });
    note('ver', hz(10), { v: 0.07, q: 0.05 });
  },
  plonge: () => {
    joue('vent', { v: 0.24, r: 0.8 });
    joue('bulle', { v: 0.22, r: 0.75 });
  },
  ouverture: () =>
    son.lignes(
      2,
      1,
      Array.from({ length: 8 }, (_, i) => [0.02 + 0.04 * i, 0.1 * i - 0.35]),
    ),

  /* ---- la fin d'un jeu ; r : la médaille, de 1 à 5 ---- */
  gagne: (q = 0) => {
    const t = air().accord;
    [0, 1, 2, 3].forEach(i => note('kal', hz(5 + t[i]), { v: 0.24, q: q + i * 0.07 }));
    t.forEach((d, i) => note('ver', hz(10 + d), { v: 0.12, q: q + 0.3 + i * 0.02 }));
    joue('poudre', { v: 0.14, q: q + 0.28 });
  },
  medaille: r => {
    const t = air().accord,
      n = 3 + r;
    for (let i = 0; i < n; i++)
      note('ver', hz(5 + t[i % 3] + 5 * Math.floor(i / 3)), { v: 0.17, q: i * 0.085, p: alterne(i, 0.3) });
    const q = n * 0.085 + 0.05;
    joue('coup', { v: 0.45, q });
    note('clo', hz(0), { v: 0.2 + 0.03 * r, q });
    t.forEach((d, i) => note('ver', hz(5 + d), { v: 0.17, q: q + i * 0.015 }));
    if (r > 2) joue('poudre', { v: 0.1 * (r - 1), q });
  },
  cran: x => joue('cale', { v: 0.22, r: 0.75 + 1.0 * x }),
  coeur: () => {
    joue('battement', { v: 0.75 });
    joue('battement', { v: 0.5, q: 0.17, r: 0.94 });
  },
  compte: k => joue('tic', { v: 0.11, r: 0.85 + 0.03 * k }),
  palier: r => {
    joue('coup', { v: 0.62, r: 0.94 + 0.05 * r });
    const h = [0, 0, 2, 5, 7][r];
    air().accord.forEach((d, i) => note('ver', hz(5 + d, h), { v: 0.16, q: i * 0.018, p: (i - 1.5) * 0.3 }));
    note('clo', hz(0, h), { v: 0.13 + 0.03 * r });
    if (r > 2) joue('poudre', { v: 0.05 * r });
  },

  /* ---- le mode libre ---- */
  etage: () => {
    joue('vent', { v: 0.3, r: 0.9 });
    joue('coup', { v: 0.42 });
    air().accord.forEach((d, i) => {
      note('ver', hz(5 + d), { v: 0.18, q: i * 0.06 });
      note('ver', hz(10 + d), { v: 0.1, q: 0.1 + i * 0.06, p: alterne(i, 0.4) });
    });
    note('clo', hz(0), { v: 0.24, q: 0.02 });
    joue('poudre', { v: 0.16, q: 0.12 });
  },
  gris: i => {
    joue('coup', { v: 0.3, r: 1.25 + 0.06 * i });
    joue('pose' + (i % 3), { v: 0.4, r: 0.7 });
  },
  eteint: i => joue('cale', { v: 0.2, r: 1.15 - 0.08 * i }),
  battu: () => {
    [5, 7, 8, 10, 12].forEach((d, i) => note('ver', hz(d), { v: 0.19, q: i * 0.06, p: alterne(i, 0.35) }));
    note('clo', hz(0), { v: 0.26, q: 0.24 });
    joue('poudre', { v: 0.24, q: 0.2 });
  },

  /* ---- le diamant ---- */
  secret: () => {
    joue('montee', { v: 0.62 });
    [0, 0.3, 0.54, 0.72, 0.86].forEach(q => joue('battement', { v: 0.5, q }));
  },
  diamant: () => {
    joue('bris', { v: 0.6 });
    joue('coup', { v: 0.7, r: 0.84 });
    note('clo', hz(0), { v: 0.34 });
    note('clo', hz(5), { v: 0.2, q: 0.03 });
    [5, 7, 8, 10, 12, 13, 15, 17].forEach((d, i) =>
      note('ver', hz(d), { v: 0.17, q: 0.06 + i * 0.055, p: alterne(i, 0.45) }),
    );
    joue('poudre', { v: 0.34, q: 0.1 });
    joue('poudre', { v: 0.22, q: 0.55, r: 1.2 });
  },
  presque: () => {
    note('kal', hz(6), { v: 0.22 });
    note('kal', hz(4), { v: 0.22, q: 0.19 });
    joue('battement', { v: 0.4, q: 0.19 });
  },
  perdu: () => {
    [5, 3, 2, 0].forEach((d, i) => note('kal', hz(d), { v: 0.24 - 0.02 * i, q: i * 0.17 }));
    joue('choc', { v: 0.35, r: 0.8 });
  },
};
