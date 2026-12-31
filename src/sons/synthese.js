/* La fabrique des sons. Rien n'est enregistré : des lames de bois, de métal et de verre « frappées » par le calcul, avec un peu de salle autour.
   Chaque son est fabriqué une seule fois, puis rejoué plus aigu ou plus grave. */

const CADENCE = 44100; // échantillons par seconde
const TOUR = 2 * Math.PI;

const silence = duree => new Float32Array(Math.ceil(duree * CADENCE));

/* Un bruit toujours pareil d'une visite à l'autre : de -1 à 1. */
let graine = 7;
const bruit = () => (graine = (graine * 16807) % 2147483647) / 1073741823.5 - 1;

/* ---- les gestes : chacun ajoute au son o, à partir de q secondes ---- */

/* Une lame frappée. modes : ses résonances [fréquence, force, durée]. a : force ; at : attaque.
   glisse : la note part plus haut (ou plus bas), puis se pose en tg secondes. */
function lame(o, modes, { a = 1, q = 0, at = 0.0012, glisse = 0, tg = 0.02 } = {}) {
  const debut = (q * CADENCE) | 0;
  for (const [f, force, tau] of modes) {
    if (f > 17000 || f < 20) continue;
    const n = Math.min(o.length - debut, (tau * 7.5 * CADENCE) | 0),
      amorti = Math.exp(-1 / (tau * CADENCE)),
      retour = Math.exp(-1 / (tg * CADENCE));
    let e = a * force,
      phase = 0,
      ecart = glisse;
    for (let i = 0; i < n; i++) {
      phase += (TOUR * f * (1 + ecart)) / CADENCE;
      ecart *= retour;
      o[debut + i] += Math.sin(phase) * e * (i < at * CADENCE ? i / (at * CADENCE) : 1);
      e *= amorti;
    }
  }
  return o;
}

/* Un souffle filtré autour de f, qui peut glisser jusqu'à f2. r : largeur du filtre ; d : durée ; tau : vitesse à laquelle il s'éteint. */
function souffle(o, { a = 1, q = 0, d = 0.05, f = 2000, f2 = f, r = 1, tau = d / 4, at = 0.0008 }) {
  const debut = (q * CADENCE) | 0,
    n = Math.min(o.length - debut, (d * CADENCE) | 0);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0,
    b0 = 0,
    a1 = 0,
    a2 = 0;
  for (let i = 0; i < n; i++) {
    if (!(i & 31)) {
      const w = (TOUR * Math.min(15000, f * (f2 / f) ** (i / n))) / CADENCE,
        alpha = (Math.sin(w) * r) / 2,
        k = 1 / (1 + alpha);
      b0 = alpha * k;
      a1 = -2 * Math.cos(w) * k;
      a2 = (1 - alpha) * k;
    }
    const t = i / CADENCE,
      x = bruit(),
      y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    o[debut + i] +=
      y * 2.2 * a * Math.min(1, t / at) * Math.exp(-Math.max(0, t - at) / tau) * Math.min(1, (n - i) / 220);
  }
  return o;
}

/* n petits éclats de métal, entre f1 et f2, de plus en plus rares pendant d secondes. */
function grains(o, n, d, f1, f2, t1, t2, a = 0.5) {
  for (let i = 0; i < n; i++) {
    const u = (bruit() + 1) / 2,
      f = f1 * (f2 / f1) ** ((bruit() + 1) / 2),
      force = a * (1 - 0.6 * u);
    lame(o, [[f, force, t1 + ((t2 - t1) * (bruit() + 1)) / 2]], { q: d * u * u, at: 0.0004 });
  }
  return o;
}

const chauffe = (o, k) => {
  for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k);
  return o;
};

/* ---- la salle : quatre échos qui se répondent de chaque côté. Rend [gauche, droite], à pleine force. ---- */
const ECHOS = [
  [1309, 1637, 1811, 1931],
  [1361, 1583, 1867, 1999],
];
function salle(m, { mix = 0.2, d = 0.5, sourd = 0.35 } = {}) {
  const fin = Math.min(m.length, 1300);
  for (let i = 0; i < fin; i++) m[m.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fin); // le son s'éteint sans claquer
  const n = m.length + ((d * 0.8 * CADENCE) | 0);
  return aPleineForce(
    ECHOS.map(retards => {
      const o = new Float32Array(n),
        w = new Float32Array(n);
      for (const D of retards) {
        const x = new Float32Array(D),
          g = 10 ** ((-3 * D) / (d * CADENCE));
        let j = 0,
          l = 0;
        for (let i = 0; i < n; i++) {
          const y = x[j];
          l = y * (1 - sourd) + l * sourd;
          x[j] = (i < m.length ? m[i] : 0) + l * g;
          w[i] += y * 0.25;
          if (++j === D) j = 0;
        }
      }
      for (const D of [225, 83]) {
        const x = new Float32Array(D);
        let j = 0;
        for (let i = 0; i < n; i++) {
          const y = x[j],
            v = w[i] + y * 0.55;
          x[j] = v;
          w[i] = y - v * 0.55;
          if (++j === D) j = 0;
        }
      }
      for (let i = 0; i < n; i++) o[i] = ((i < m.length ? m[i] : 0) + w[i] * mix * 2.2) * Math.min(1, (n - i) / 900);
      return o;
    }),
  );
}
function aPleineForce(cotes, crete = 0.9) {
  let max = 1e-9;
  for (const o of cotes) for (const x of o) max = Math.max(max, Math.abs(x));
  for (const o of cotes) for (let i = 0; i < o.length; i++) o[i] *= crete / max;
  return cotes;
}

/* ---- les matières ---- */
const bois = (f, l = 1) => [
  [f, 1, 0.058 * l],
  [2.42 * f, 0.6, 0.03 * l],
  [4.55 * f, 0.26, 0.014 * l],
  [f * 0.5, 0.42, 0.07 * l],
];
const kalimba = f => {
  const s = (440 / f) ** 0.4;
  return [
    [f, 1, 0.36 * s],
    [2 * f, 0.17, 0.2 * s],
    [3.01 * f, 0.05, 0.1 * s],
    [5.93 * f, 0.2, 0.034],
    [11.4 * f, 0.05, 0.012],
  ];
};
const verre = f => {
  const s = (880 / f) ** 0.35;
  return [
    [f * 0.9984, 0.55, 0.48 * s],
    [f * 1.0016, 0.55, 0.48 * s],
    [2 * f, 0.3, 0.32 * s],
    [3 * f, 0.17, 0.18 * s],
    [4.17 * f, 0.1, 0.1],
    [6.8 * f, 0.05, 0.05],
  ];
};
const cloche = f => [
  [f * 0.999, 0.6, 1.0],
  [f * 1.001, 0.6, 1.0],
  [2 * f, 0.55, 0.62],
  [2.76 * f, 0.3, 0.4],
  [3 * f, 0.25, 0.45],
  [5.4 * f, 0.16, 0.2],
  [8.93 * f, 0.07, 0.08],
];

/* ---- les notes : la kalimba pour jouer, le verre et la cloche pour récompenser. Chacune est fabriquée à quelques hauteurs ---- */
const NOTES = {
  kal: { 262: 261.63, 523: 523.25, 1047: 1046.5, 2093: 2093 },
  ver: { 523: 523.25, 1047: 1046.5, 2093: 2093 },
  clo: { 262: 261.63, 523: 523.25 },
};

/* ---- les recettes ---- */

/* Poser une pièce : un « tok » de bois plein, avec un claquement très court et un peu de poids. Trois versions, pour ne pas se répéter. */
const pose = (f, l, glisse, tg, poids, claque) => () =>
  salle(
    souffle(
      lame(lame(silence(0.34), bois(f, l), { glisse, tg }), [[poids, 0.55, 0.055]], { glisse: 0.5, tg: 0.02 }),
      claque,
    ),
    { mix: 0.1, d: 0.28 },
  );
const RECETTES = {
  pose0: pose(286, 1, 0.3, 0.009, 104, { a: 0.75, d: 0.012, f: 2900, f2: 1500, r: 0.8, tau: 0.003 }),
  pose1: pose(278, 1.08, 0.26, 0.01, 101, { a: 0.68, d: 0.013, f: 2500, f2: 1400, r: 0.9, tau: 0.0035 }),
  pose2: pose(295, 0.94, 0.33, 0.008, 107, { a: 0.8, d: 0.011, f: 3300, f2: 1700, r: 0.8, tau: 0.0028 }),

  kal262: () =>
    salle(souffle(lame(silence(1.5), kalimba(261.63)), { a: 0.22, d: 0.01, f: 2600, tau: 0.0025 }), {
      mix: 0.16,
      d: 0.6,
    }),
  kal523: () =>
    salle(souffle(lame(silence(1.2), kalimba(523.25)), { a: 0.2, d: 0.01, f: 3200, tau: 0.0025 }), {
      mix: 0.16,
      d: 0.6,
    }),
  kal1047: () =>
    salle(souffle(lame(silence(0.9), kalimba(1046.5)), { a: 0.16, d: 0.008, f: 4200, tau: 0.002 }), {
      mix: 0.16,
      d: 0.6,
    }),
  kal2093: () => salle(lame(silence(0.7), kalimba(2093)), { mix: 0.16, d: 0.6 }),
  ver523: () => salle(lame(silence(1.9), verre(523.25), { at: 0.003 }), { mix: 0.28, d: 1.0 }),
  ver1047: () => salle(lame(silence(1.5), verre(1046.5), { at: 0.002 }), { mix: 0.28, d: 1.0 }),
  ver2093: () => salle(lame(silence(1.1), verre(2093), { at: 0.0015 }), { mix: 0.28, d: 1.0 }),
  clo262: () => salle(lame(silence(2.4), cloche(261.63), { at: 0.002 }), { mix: 0.3, d: 1.3 }),
  clo523: () => salle(lame(silence(2.2), cloche(523.25), { at: 0.002 }), { mix: 0.3, d: 1.3 }),

  /* Les petits gestes. */
  bulle: () => {
    const o = lame(
      silence(0.16),
      [
        [860, 1, 0.03],
        [1720, 0.14, 0.018],
      ],
      { glisse: -0.58, tg: 0.024, at: 0.002 },
    );
    return salle(souffle(o, { a: 0.1, d: 0.004, f: 3000, tau: 0.001 }), { mix: 0.08, d: 0.25 });
  },
  cale: () => {
    const o = lame(
      silence(0.05),
      [
        [1650, 0.8, 0.007],
        [3100, 0.35, 0.004],
      ],
      { at: 0.0005 },
    );
    return aPleineForce([souffle(o, { a: 0.3, d: 0.003, f: 4500, tau: 0.001 })]);
  },
  clic: () => {
    const o = lame(silence(0.14), bois(640, 0.5), { glisse: 0.2, tg: 0.006 });
    return salle(souffle(o, { a: 0.4, d: 0.006, f: 3600, tau: 0.0015 }), { mix: 0.08, d: 0.22 });
  },
  tic: () => salle(lame(silence(0.1), bois(1180, 0.42), { glisse: 0.1, tg: 0.004 }), { mix: 0.06, d: 0.2 }),
  tac: () => salle(lame(silence(0.1), bois(900, 0.46), { glisse: 0.1, tg: 0.004 }), { mix: 0.06, d: 0.2 }),

  /* Une ligne part : le choc, le vent, la poudre. */
  choc: () => {
    const o = silence(0.6);
    lame(
      o,
      [
        [54, 0.8, 0.15],
        [108, 0.5, 0.08],
      ],
      { glisse: 1.5, tg: 0.035 },
    );
    lame(
      o,
      [
        [225, 1, 0.055],
        [452, 0.75, 0.034],
        [905, 0.3, 0.018],
      ],
      { glisse: 0.9, tg: 0.014 },
    );
    return salle(souffle(o, { a: 0.8, d: 0.09, f: 1900, f2: 380, r: 0.9, tau: 0.022 }), { mix: 0.14, d: 0.5 });
  },
  vent: () =>
    salle(souffle(silence(0.42), { d: 0.4, f: 620, f2: 6800, r: 0.75, at: 0.16, tau: 0.075 }), {
      mix: 0.25,
      d: 0.7,
      sourd: 0.15,
    }),
  poudre: () => {
    const o = grains(silence(0.8), 34, 0.55, 3400, 9200, 0.02, 0.09, 0.3);
    return salle(souffle(o, { a: 0.3, d: 0.55, f: 7200, r: 0.8, at: 0.05, tau: 0.16 }), {
      mix: 0.35,
      d: 1.0,
      sourd: 0.1,
    });
  },

  /* Les nouveautés des localisations. */
  glace: () => {
    const o = lame(
      grains(silence(0.45), 20, 0.16, 2300, 7600, 0.008, 0.045, 0.6),
      [
        [520, 0.5, 0.022],
        [1240, 0.4, 0.016],
      ],
      { glisse: 0.3, tg: 0.005 },
    );
    return salle(souffle(o, { a: 0.7, d: 0.1, f: 5200, f2: 7800, r: 0.7, tau: 0.018 }), {
      mix: 0.22,
      d: 0.6,
      sourd: 0.1,
    });
  },
  pierre: () => {
    const o = lame(silence(0.6), bois(128, 1.5), { q: 0.2, a: 1.2, glisse: 0.4, tg: 0.015 });
    souffle(o, { a: 1.6, d: 0.3, f: 180, f2: 330, r: 0.5, at: 0.1, tau: 0.12 });
    souffle(o, { a: 0.35, d: 0.26, f: 900, f2: 1500, r: 1, at: 0.09, tau: 0.1 });
    return salle(chauffe(o, 1.4), { mix: 0.15, d: 0.5 });
  },
  boum: () => {
    const o = lame(
      silence(1.2),
      [
        [43, 1.4, 0.3],
        [86, 0.8, 0.16],
      ],
      { glisse: 2.2, tg: 0.055 },
    );
    souffle(o, { a: 2.2, d: 1.0, f: 1500, f2: 90, r: 0.7, tau: 0.17 });
    souffle(o, { a: 1.1, d: 0.16, f: 3600, f2: 1200, r: 0.8, tau: 0.03 });
    return salle(chauffe(o, 1.8), { mix: 0.22, d: 0.9 });
  },
  eboule: () => {
    const o = silence(1.1);
    [0, 0.07, 0.13, 0.2, 0.25, 0.33, 0.39, 0.48, 0.55].forEach((q, i) =>
      lame(o, bois(430 * 0.905 ** i * (1 + 0.05 * bruit()), 0.9), { q, a: 0.8 - 0.05 * i, glisse: 0.25, tg: 0.01 }),
    );
    lame(o, [[62, 1.1, 0.2]], { q: 0.6, glisse: 1.2, tg: 0.04 });
    souffle(o, { q: 0.6, a: 0.7, d: 0.2, f: 420, f2: 140, tau: 0.05 });
    return salle(o, { mix: 0.2, d: 0.6 });
  },

  /* Le bilan. */
  coup: () => {
    const o = silence(0.8);
    lame(
      o,
      [
        [70, 1, 0.2],
        [140, 0.7, 0.11],
      ],
      { glisse: 1.1, tg: 0.04 },
    );
    lame(o, bois(232, 1.2), { a: 0.7, glisse: 0.3, tg: 0.01 });
    return salle(souffle(o, { a: 0.45, d: 0.06, f: 2600, f2: 900, tau: 0.014 }), { mix: 0.26, d: 0.9 });
  },
  battement: () => {
    const modes = [
      [62, 1, 0.085],
      [124, 0.8, 0.06],
      [248, 0.7, 0.042],
      [372, 0.45, 0.03],
    ];
    return salle(lame(silence(0.5), modes, { glisse: 0.5, tg: 0.03, at: 0.004 }), { mix: 0.1, d: 0.4 });
  },
  montee: () => {
    const o = silence(1.05);
    let p = 0,
      p2 = 0;
    for (let i = 0; i < o.length; i++) {
      const u = i / o.length,
        f = 196 * 2 ** (2.6 * u * u),
        force = u * u * Math.min(1, (1 - u) * 90),
        tremble = 0.75 + 0.25 * Math.sin((TOUR * (6 + 16 * u) * i) / CADENCE);
      p += (TOUR * f) / CADENCE;
      p2 += (TOUR * f * 1.506) / CADENCE;
      o[i] = (Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.7 * Math.sin(p2)) * 0.3 * force * tremble;
    }
    for (let i = 0; i < 6; i++)
      souffle(o, {
        q: i * 0.16,
        d: 0.22,
        f: 700 * 1.5 ** i,
        f2: 1000 * 1.5 ** i,
        r: 0.8,
        at: 0.1,
        tau: 0.06,
        a: 0.035 * (i + 1),
      });
    return salle(o, { mix: 0.25, d: 0.8, sourd: 0.15 });
  },
  bris: () => {
    const o = lame(
      grains(silence(1.1), 60, 0.6, 1900, 11000, 0.012, 0.13, 0.55),
      [
        [180, 1.1, 0.06],
        [92, 1, 0.11],
      ],
      { glisse: 0.9, tg: 0.02 },
    );
    return salle(souffle(o, { a: 1.3, d: 0.22, f: 6200, f2: 8800, r: 0.8, tau: 0.035 }), {
      mix: 0.3,
      d: 1.3,
      sourd: 0.08,
    });
  },
};

/* ---- fabriquer, une seule fois ---- */
const faits = {};
export const matiere = nom => (faits[nom] ||= RECETTES[nom]());

/* Tout préparer, un son à la fois, sans bloquer l'écran. */
export function prepare() {
  const noms = Object.keys(RECETTES),
    suivant = () => {
      const nom = noms.shift();
      if (!nom) return;
      matiere(nom);
      setTimeout(suivant, 12);
    };
  setTimeout(suivant, 200);
}

/* ---- jouer. ac : l'AudioContext de la page ---- */
let sortie = null;
const tampons = {};
function sortieDe(ac) {
  if (sortie) return sortie;
  const compresseur = ac.createDynamicsCompressor(),
    volume = ac.createGain();
  compresseur.threshold.value = -13;
  compresseur.knee.value = 10;
  compresseur.ratio.value = 6;
  compresseur.attack.value = 0.002;
  compresseur.release.value = 0.11;
  volume.gain.value = 0.92;
  compresseur.connect(volume);
  volume.connect(ac.destination);
  return (sortie = compresseur);
}
function tamponDe(ac, nom) {
  if (tampons[nom]) return tampons[nom];
  const cotes = matiere(nom),
    b = ac.createBuffer(cotes.length, cotes[0].length, CADENCE);
  cotes.forEach((o, i) => (b.copyToChannel ? b.copyToChannel(o, i) : b.getChannelData(i).set(o)));
  return (tampons[nom] = b);
}

/* v : force ; r : vitesse, donc hauteur ; q : retard en secondes ; p : côté, de -1 à 1. */
export function joue(ac, nom, { v = 0.3, r = 1, q = 0, p = 0 } = {}) {
  const source = ac.createBufferSource(),
    force = ac.createGain();
  source.buffer = tamponDe(ac, nom);
  source.playbackRate.value = r;
  force.gain.value = v;
  source.connect(force);
  if (p && ac.createStereoPanner) {
    const cote = ac.createStereoPanner();
    cote.pan.value = p;
    force.connect(cote);
    cote.connect(sortieDe(ac));
  } else force.connect(sortieDe(ac));
  source.start(ac.currentTime + q);
}

/* Une note juste, de fréquence f, jouée à partir de la hauteur fabriquée la plus proche. timbre : kal, ver ou clo. */
export function note(ac, timbre, f, options = {}) {
  const loin = ([, vraie]) => Math.abs(Math.log2(f / vraie)),
    [nom, vraie] = Object.entries(NOTES[timbre]).reduce((a, b) => (loin(b) < loin(a) ? b : a));
  joue(ac, timbre + nom, { ...options, r: f / vraie });
}
