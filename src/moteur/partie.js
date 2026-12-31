/* Une partie, de la première pièce à la dernière ligne. Rien ne s'affiche ici : chaque geste rend ce qui vient de se passer.

   G, la partie : m la localisation, n le jeu, g les 64 cases, e leurs effets, mains les trois pièces ;
   but et reste : lignes [n] ou objets [a, b] ; ms le temps joué, sec les secondes gagnées ou perdues ;
   faites les lignes cassées, poses les pièces posées, tour les tirages faits, monte les rangées arrivées par le bas. */
import { LOCALISATIONS } from '../capitales/localisations.js';
import { etend, pleines, rangs, tient } from './grille.js';
import { alea } from './hasard.js';
import { avanceLibre } from './libre.js';
import { cases, FORMES } from './pieces.js';
import { ACIER, BOMBE, CHRONO, COTE, GAIN, GEL, LUMIERE, MOINS, OBJET, OR, PLUS, PRIX, TEMPS } from './reglages.js';
import { tirage } from './tirage.js';

/* Le réglage d'un jeu : but, grille, tirage, paliers des médailles. */
export const jeuDe = (m, n) => LOCALISATIONS[m]?.jeux[n];

/* Les lettres des dessins : les blocs, puis les effets. Un chiffre est une bombe qui explose dans autant de pièces. */
const BLOCS = { r: 1, g: 2, b: 3, y: 4, p: 5, s: ACIER, A: OBJET, B: OBJET + 1 },
  EFFETS = { '#': GEL, '+': CHRONO, '*': OR, '!': LUMIERE };

export function nouvelle(m, n, graine) {
  const jeu = jeuDe(m, n),
    G = {
      m,
      n,
      graine: graine || jeu.graine || 1,
      type: jeu.objets ? 'objets' : 'lignes',
      but: jeu.objets ? jeu.objets.slice() : [jeu.lignes],
      reste: null,
      ms: 0,
      sec: 0,
      faites: 0,
      poses: 0,
      tour: 0,
      monte: 0,
      mains: [],
      g: [...jeu.grille].map(c => BLOCS[c] || 0),
      e: [...jeu.effets].map(c => EFFETS[c] || (+c ? BOMBE + +c : 0)),
    };
  G.reste = G.but.slice();
  if (jeu.trous) G.suite = rangee(G);
  G.mains = tirage(G);
  return G;
}

/* Grille bloquée : le jeu repart à zéro. Les blocs gris encore là restent en place, ceux qui étaient cassés ne reviennent pas. */
export function recommence(avant) {
  const G = nouvelle(avant.m, avant.n, avant.graine);
  G.g = G.g.map((v, q) => {
    if (avant.g[q] !== ACIER) return v === ACIER ? 0 : v;
    G.e[q] = 0;
    return ACIER;
  });
  G.tour = 0;
  G.mains = tirage(G);
  return G;
}

export const grimpe = G => !G.libre && !!jeuDe(G.m, G.n)?.trous; // une rangée pousse par le bas
export const reste = G => TEMPS + G.sec - G.ms / 1e3; // secondes à jouer
export const total = G => Math.round(G.ms / 1e3) + PRIX * G.poses; // score : le plus petit gagne
export const medaille = (m, n, score) => 1 + (jeuDe(m, n).paliers || []).filter(p => score <= p).length; // 1 bronze, 2 argent, 3 or, 4 platine, 5 diamant

export function bloque(G) {
  const o = rangs(G.g);
  return !G.mains.some(p => p && tient(o, FORMES[p.f]));
}

const rienPasse = () => ({
  poses: [], // cases remplies
  partis: [], // [case, valeur] des blocs partis
  lignes: 0,
  objets: [], // [case, lequel]
  degel: [],
  chronos: [],
  dores: [],
  lumieres: [], // [case, couleur]
  eclats: [], // [case, bloc lumière qui l'emporte]
  sauves: [], // bombes parties à temps
  explose: [],
  pl: { r: [], c: [], croix: [] },
  gagne: false,
});

/* Casse les lignes pleines. Un bloc gelé perd sa glace et reste ; un chrono rend du temps ; un objet est ramassé ;
   une lumière emporte tous les blocs de sa couleur, où qu'ils soient. */
function casse(G, ev) {
  const pl = etend(G.e, pleines(rangs(G.g)));
  ev.pl = pl;
  ev.lignes = pl.r.length + pl.c.length;
  if (!ev.lignes) return ev;

  const touchees = new Set(),
    lumieres = new Map(); // couleur -> premier bloc lumière de cette couleur
  for (const y of pl.r) for (let x = 0; x < COTE; x++) touchees.add(y * COTE + x);
  for (const x of pl.c) for (let y = 0; y < COTE; y++) touchees.add(y * COTE + x);

  const degele = q => {
    G.e[q] = 0;
    ev.degel.push(q);
  };
  const part = q => {
    if (G.e[q] === CHRONO) {
      ev.chronos.push(q);
      G.sec += PLUS;
    }
    if (G.e[q] >= BOMBE) ev.sauves.push(q);
    G.g[q] = G.e[q] = 0;
  };

  for (const q of touchees) {
    const v = G.g[q];
    if (!v) continue; // une ligne ouverte par un bloc doré n'est pas forcément pleine
    if (G.e[q] === GEL) {
      degele(q);
      continue;
    }
    ev.partis.push([q, v]);
    if (v >= OBJET) ev.objets.push([q, v - OBJET]);
    if (G.e[q] === OR) ev.dores.push(q);
    if (G.e[q] === LUMIERE) {
      ev.lumieres.push([q, v]);
      if (!lumieres.has(v)) lumieres.set(v, q);
    }
    part(q);
  }
  if (lumieres.size)
    G.g.forEach((v, q) => {
      if (!v || !lumieres.has(v) || G.e[q] === OR) return; // les blocs dorés ont leur propre couleur : ils restent
      if (G.e[q] === GEL) return degele(q);
      ev.partis.push([q, v]);
      ev.eclats.push([q, lumieres.get(v)]);
      part(q);
    });

  G.faites += ev.lignes;
  G.sec += GAIN * ev.lignes;
  if (G.type === 'lignes') G.reste[0] = Math.max(0, G.reste[0] - ev.lignes);
  else for (const [, t] of ev.objets) G.reste[t] = Math.max(0, G.reste[t] - 1);
  ev.gagne = !G.libre && !G.reste.some(Boolean);
  return ev;
}

/* Pose la pièce i, son coin en haut à gauche sur la case (r, c). */
export function poser(G, i, r, c) {
  const p = G.mains[i],
    ev = rienPasse(),
    bombes = G.e.flatMap((v, q) => (v >= BOMBE ? [q] : []));
  for (const [y, x, v, e] of cases(p)) {
    const q = (r + y) * COTE + c + x;
    G.g[q] = v;
    G.e[q] = e;
    ev.poses.push(q);
  }
  G.mains[i] = null;
  G.poses++;
  casse(G, ev);
  if (G.libre) return avanceLibre(G, ev);
  if (ev.gagne) return ev;
  for (const q of bombes)
    if (G.e[q] >= BOMBE && --G.e[q] === BOMBE) {
      G.e[q] = 0;
      G.g[q] = ACIER;
      G.sec -= MOINS;
      ev.explose.push(q);
    }
  if (!G.mains.some(Boolean)) {
    G.mains = tirage(G);
    ev.neuf = true;
  }
  return ev;
}

/* La grille monte : une rangée à trous arrive par le bas ; ce qui dépasse en haut tombe. */
function rangee(G) {
  const trous = jeuDe(G.m, G.n).trous || 3,
    h = alea((G.graine || 1) * 6101 + G.n * 7717 + G.monte * 15485863 + 99),
    couleurs = Array.from({ length: COTE }, () => 1 + ((h() * 5) | 0)),
    debut = (h() * (COTE - trous + 1)) | 0;
  return couleurs.map((v, x) => (x >= debut && x < debut + trous ? 0 : v));
}
export function pousse(G) {
  const ev = rienPasse();
  ev.tombes = G.g.slice(0, COTE).flatMap((v, q) => (v ? [[q, v]] : []));
  G.g = [...G.g.slice(COTE), ...G.suite];
  G.e = [...G.e.slice(COTE), ...Array(COTE).fill(0)];
  G.monte++;
  G.suite = rangee(G);
  return casse(G, ev);
}
