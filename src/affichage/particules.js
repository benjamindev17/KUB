/* Ce qui vole en éclats. Chaque morceau a une place, une vitesse, une rotation o qui tourne de vo par seconde, une horloge t.
   Les vitesses sont en cases par seconde, multipliées par T. Rien de tout cela si l'appareil demande moins d'animations. */
import { anim } from '../etat.js';
import { calme } from '../outils/dom.js';
import { hasard } from '../outils/maths.js';
import { teintes } from './blocs.js';
import { H, T, X, Y } from './geometrie.js';

const TOUR = 6.28;

/* Un copeau : un petit triangle de couleur c et de taille l, qui vit d secondes. */
export const copeau = c => anim.eclats.push({ t: 0, ...c });
/* Une étincelle : un point de lumière sans rotation. h : 1 blanche, 2 dorée. */
const etincelle = e => anim.eclats.push({ t: 0, o: 0, vo: 0, ...e });

/* Un bloc éclate : des morceaux de sa couleur et deux ou trois étincelles. force : combien de lignes partent ensemble. */
export function eclot(q, v, force = 1) {
  if (calme()) return;
  const c = teintes(v);
  for (let i = 0; i < 5 + force; i++) {
    const a = hasard(0, TOUR),
      s = hasard(3, 8.5) * T;
    copeau({
      x: X(q) + 0.3 * T * Math.cos(a),
      y: Y(q) + 0.3 * T * Math.sin(a),
      vx: s * Math.cos(a),
      vy: s * Math.sin(a) - 3.5 * T,
      o: a,
      vo: hasard(-15, 15),
      l: hasard(0.06, 0.17) * T,
      c: c[i & 1],
      d: hasard(0.32, 0.62),
    });
  }
  for (let i = 0; i < (force > 1 ? 3 : 2); i++) {
    const a = hasard(0, TOUR),
      s = hasard(2, 6) * T;
    etincelle({
      x: X(q),
      y: Y(q),
      vx: s * Math.cos(a),
      vy: s * Math.sin(a) - 2 * T,
      l: hasard(0.1, 0.2) * T,
      h: 1 + (i % 2),
      d: hasard(0.35, 0.7),
    });
  }
}

/* Une gerbe d'étincelles dorées. */
export function gerbe(x, y) {
  if (calme()) return;
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + hasard(-0.2, 0.2),
      s = hasard(2.5, 5) * T;
    etincelle({
      x,
      y,
      vx: s * Math.cos(a),
      vy: s * Math.sin(a),
      l: hasard(0.09, 0.16) * T,
      h: 2,
      d: hasard(0.25, 0.45),
    });
  }
}

/* n morceaux de ces couleurs sur chacune de ces cases. */
export function eclate(cases, couleurs, n, force = 1) {
  if (calme()) return;
  for (const q of cases)
    for (let i = 0; i < n; i++)
      copeau({
        x: X(q) + hasard(-0.4, 0.4) * T,
        y: Y(q) + hasard(-0.4, 0.4) * T,
        vx: hasard(-6, 6) * T * force,
        vy: hasard(-9, 3) * T * force,
        o: hasard(0, 6),
        vo: hasard(-16, 16),
        l: hasard(0.07, 0.2) * T * force,
        c: couleurs[i % couleurs.length],
        d: hasard(0.35, 0.8),
      });
}

/* Des blocs entiers, [case, valeur], tombent hors de l'écran. */
export function tombe(blocs, force = 1) {
  if (calme()) return;
  blocs.forEach(([q, v], i) =>
    anim.tombants.push({
      v,
      x: X(q),
      y: Y(q),
      vx: hasard(-2.4, 2.4) * T,
      vy: -hasard(2, 6) * T * force,
      o: 0,
      vo: hasard(-4, 4),
      t: -i * 0.008,
    }),
  );
}

/* Efface tout ce qui se passe sur la grille. */
export function balaie() {
  for (const liste of ['chutes', 'partants', 'faisceaux', 'traces', 'ondes', 'cometes', 'mots']) anim[liste] = [];
  anim.lent = anim.punch = anim.eclair = 0;
}

const bouge = (e, dt, poids) => {
  e.vy += poids * T * dt;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.o += e.vo * dt;
};
const avance = (nom, dt, duree) => {
  for (const e of anim[nom]) e.t += dt;
  anim[nom] = anim[nom].filter(e => e.t < (e.d || 0) + duree);
};

/* dt : le temps écoulé ; ralenti : le même, deux fois plus court pendant la dernière ligne. */
export function avanceParticules(dt, ralenti) {
  avance('traces', ralenti, 0.42);
  avance('faisceaux', ralenti, 0.17);
  avance('ondes', ralenti, 0.52);
  avance('rayons', ralenti, 0.42);
  for (const b of anim.tombants) {
    b.t += dt;
    if (b.t > 0) bouge(b, dt, 40);
  }
  anim.tombants = anim.tombants.filter(b => b.y < H + 2 * T);
  avance('eclats', ralenti, 0);
  for (const e of anim.eclats) bouge(e, ralenti, e.h ? 9 : 26);
}
