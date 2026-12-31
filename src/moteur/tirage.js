/* Les trois pièces en main. Le hasard d'un jeu est toujours le même : comme une piste, on peut l'apprendre et comparer ses temps. */
import { LOCALISATIONS } from '../capitales/localisations.js';
import { gels, possible, rangs, tient } from './grille.js';
import { alea, couleurs, tire } from './hasard.js';
import { FORMES, frequence } from './pieces.js';
import { BOMBE, CHRONO, GEL, LUMIERE, MECHE, OBJET, OR } from './reglages.js';

const EFFET = { gel: GEL, chrono: CHRONO, or: OR, lumiere: LUMIERE, bombe: BOMBE + MECHE };
const SECOURS = [0, 1, 2].map(i => ({ f: 0, k: i + 1 })); // trois blocs seuls, si rien d'autre ne va
export const secours = () => SECOURS.map(p => ({ ...p }));

export function tirage(G) {
  const jeu = LOCALISATIONS[G.m].jeux[G.n],
    o = rangs(G.g),
    gel = G.e.includes(GEL) ? gels(G.e) : null,
    freq = frequence(G.m),
    h = alea((G.graine || 1) * 7919 + (G.m * 8 + G.n + 1) * 104729 + G.tour * 1299709);
  G.tour++;
  let choix, moinsBien;
  for (let essai = 0; essai < 40 && !choix; essai++) {
    const k = couleurs(h),
      t = [0, 1, 2].map(i => ({ f: FORMES.indexOf(tire(FORMES, freq, h)), k: k[i] })),
      formes = t.map(p => FORMES[p.f]);
    if (possible(o, formes, gel)) choix = t;
    else if (!moinsBien && formes.some(f => tient(o, f))) moinsBien = t;
  }
  choix ||= moinsBien || secours();
  if (G.type === 'objets') donneObjets(G, choix, h);
  if (jeu.part) donneEffets(jeu, LOCALISATIONS[G.m].effet, choix, h);
  return choix;
}

/* Une pièce sur deux porte un objet, tant qu'il en manque encore sur la grille. */
function donneObjets(G, choix, h) {
  const manque = G.reste.map((r, t) => r - G.g.filter(v => v === OBJET + t).length),
    sorts = choix.map(() => [h(), h(), h()]),
    porte = sorts.map(s => s[0] < 0.5);
  if (!porte.some(Boolean)) porte[(h() * 3) | 0] = true;
  choix.forEach((p, i) => {
    if (!porte[i]) return;
    const l = [0, 1].filter(t => manque[t] > 0);
    if (!l.length) return;
    const t = l[(sorts[i][1] * l.length) | 0];
    p.o = (sorts[i][2] * FORMES[p.f].n) | 0;
    p.t = t;
    manque[t]--;
  });
}

/* Certaines pièces portent un effet sur un de leurs blocs, jamais celui de l'objet. */
function donneEffets(jeu, effet, choix, h) {
  const lesquels = jeu.porte || [effet];
  choix.forEach(p => {
    const a = h(),
      bloc = (h() * FORMES[p.f].n) | 0;
    if (a >= jeu.part || bloc === p.o) return;
    p.c = bloc;
    p.e = EFFET[lesquels[((a / jeu.part) * lesquels.length) | 0]];
  });
}
