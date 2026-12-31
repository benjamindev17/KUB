/* Les règles du jeu. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ACIER,
  bloque,
  BOMBE,
  CHRONO,
  FORMES,
  GAIN,
  GEL,
  libre,
  LOCALISATIONS,
  LUMIERE,
  medaille,
  MOINS,
  nouvelle,
  OR,
  PALIER,
  PLUS,
  poser,
  possible,
  pousse,
  PRIX,
  rangs,
  recommence,
  reste,
  TEMPS,
  total,
} from '../src/moteur/index.js';

/* Une partie dont on choisit la grille : 64 lettres, x pour un bloc rose, un point pour une case vide. */
function partie(grille, piece = '1') {
  const G = nouvelle(0, 0);
  G.g = [...grille.replace(/\s/g, '')].map(c => (c === 'x' ? 1 : 0));
  G.e = Array(64).fill(0);
  const f = FORMES.findIndex(F => F.s === piece);
  G.mains = [0, 1, 2].map(() => ({ f, k: 2 }));
  return G;
}
const VIDE = '........';
const presqueUneRangee = 'xxxxxxx.' + VIDE.repeat(7);

test('une rangée pleine se casse, rend du temps et compte dans le but', () => {
  const G = partie(presqueUneRangee),
    { lignes, partis, poses } = poser(G, 0, 0, 7);
  assert.equal(lignes, 1);
  assert.equal(partis.length, 8);
  assert.deepEqual(poses, [7]);
  assert.ok(G.g.every(v => !v));
  assert.equal(G.reste[0], G.but[0] - 1);
  assert.equal(reste(G), TEMPS + GAIN);
});

test('une rangée et une colonne partent ensemble', () => {
  const G = partie('xxxxxxx.' + '.......x'.repeat(7));
  assert.equal(poser(G, 0, 0, 7).lignes, 2);
  assert.ok(G.g.every(v => !v));
});

test('un bloc gelé demande deux lignes', () => {
  const G = partie(presqueUneRangee);
  G.e[3] = GEL;
  assert.deepEqual(poser(G, 0, 0, 7).degel, [3]);
  assert.equal(G.g[3], 1);
  assert.equal(G.e[3], 0);
});

test('un bloc chrono rend du temps en plus', () => {
  const G = partie(presqueUneRangee);
  G.e[2] = CHRONO;
  poser(G, 0, 0, 7);
  assert.equal(reste(G), TEMPS + GAIN + PLUS);
});

test("un bloc doré casse aussi l'autre sens", () => {
  const G = partie('xxxxxxx.' + 'x.......'.repeat(4) + VIDE.repeat(3));
  G.e[0] = OR;
  assert.equal(poser(G, 0, 0, 7).lignes, 2);
  assert.ok(G.g.every(v => !v));
});

test('un bloc lumière emporte tous les blocs de sa couleur', () => {
  const G = partie(presqueUneRangee);
  G.e[0] = LUMIERE;
  G.g[60] = 1;
  G.g[61] = 3;
  const { eclats } = poser(G, 0, 0, 7);
  assert.deepEqual(eclats, [[60, 0]]);
  assert.equal(G.g[60], 0);
  assert.equal(G.g[61], 3);
});

test('une bombe oubliée explose : du temps perdu et un bloc gris', () => {
  const G = partie('x.......' + VIDE.repeat(7));
  G.e[0] = BOMBE + 1;
  assert.deepEqual(poser(G, 0, 5, 5).explose, [0]);
  assert.equal(G.g[0], ACIER);
  assert.equal(reste(G), TEMPS - MOINS);
});

test('grille bloquée : on repart à zéro, et les blocs gris encore là restent', () => {
  const G = nouvelle(0, 0);
  G.g = G.g.map((_, q) => (q === 5 ? ACIER : (q + (q >> 3)) % 2));
  G.mains = [{ f: FORMES.findIndex(F => F.s === '11'), k: 1 }, null, null];
  assert.ok(bloque(G));
  const suite = recommence(G);
  assert.equal(suite.g[5], ACIER);
  assert.equal(suite.poses, 0);
  assert.equal(suite.ms, 0);
  assert.equal(bloque(suite), false);
});

test('la grille monte : une rangée à trous arrive par le bas', () => {
  const m = LOCALISATIONS.findIndex(L => L.jeux.some(j => j.trous)),
    n = LOCALISATIONS[m].jeux.findIndex(j => j.trous),
    G = nouvelle(m, n),
    { suite } = G,
    avant = G.g.slice(8);
  if (pousse(G).lignes) return; // une rangée a pu se compléter
  assert.deepEqual(G.g.slice(0, 56), avant);
  assert.deepEqual(G.g.slice(56), suite);
});

test('le score : une par seconde, trois par pièce ; plus il est petit, meilleure est la médaille', () => {
  const G = nouvelle(0, 0),
    { paliers } = LOCALISATIONS[0].jeux[0];
  Object.assign(G, { ms: 30_000, poses: 10 });
  assert.equal(total(G), 30 + 10 * PRIX);
  assert.equal(medaille(0, 0, paliers[0] + 1), 1);
  paliers.forEach((p, i) => assert.equal(medaille(0, 0, p), i + 2));
});

test('chaque jeu donne toujours les mêmes pièces, et on peut les poser', () => {
  LOCALISATIONS.forEach((L, m) =>
    L.jeux.forEach((_, n) => {
      const G = nouvelle(m, n),
        gel = G.e.includes(GEL) ? rangs(G.e.map(e => +(e === GEL))) : null;
      assert.deepEqual(G.mains, nouvelle(m, n).mains);
      assert.ok(
        possible(
          rangs(G.g),
          G.mains.map(p => FORMES[p.f]),
          gel,
        ),
        `${L.nom}, jeu ${n + 1}`,
      );
    }),
  );
});

test('le mode libre passe un palier toutes les dix lignes', () => {
  const G = libre(7),
    un = FORMES.findIndex(F => F.s === '1');
  let paliers = 0;
  for (let i = 0; i < PALIER; i++) {
    G.g = Array(64).fill(0);
    G.g.fill(1, 0, 7);
    G.mains = [
      { f: un, k: 1 },
      { f: un, k: 1 },
      { f: un, k: 1 },
    ];
    if (poser(G, 0, 0, 7).palier) paliers++;
  }
  assert.equal(G.faites, PALIER);
  assert.equal(paliers, 1);
  assert.equal(G.palier, 2);
});
