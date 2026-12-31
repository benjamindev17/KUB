/* La progression : points, patchs, ouvertures, et la fusion de deux copies. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { LOCALISATIONS } from '../src/moteur/index.js';
import { bientot, jeuOuvert, localisationOuverte, patch, points } from '../src/sauvegarde/progression.js';
import { cleJeu, fusionne, sauve } from '../src/sauvegarde/sauvegarde.js';

/* Gagne la médaille r (1 à 5) au jeu n de la localisation m. */
function gagne(m, n, r) {
  const { paliers } = LOCALISATIONS[m].jeux[n];
  sauve.rec[cleJeu(m, n)] = r === 1 ? paliers[0] + 1 : paliers[r - 2];
}
beforeEach(() =>
  Object.assign(sauve, { rec: {}, stat: {}, tot: {}, vu: {}, vus: {}, libre: { rec: 0, pal: 0, n: 0 } }),
);

test('bronze 1, argent 2, or 3, platine 4, diamant 5', () => {
  [1, 2, 3, 4, 5].forEach((r, n) => gagne(0, n, r));
  assert.equal(points(), 15);
});

test('le patch : la médaille moyenne, une fois les huit jeux finis', () => {
  for (let n = 0; n < 7; n++) gagne(0, n, 3);
  assert.equal(patch(0), 0);
  gagne(0, 7, 2);
  assert.equal(patch(0), 2); // 23 / 8, arrondi en dessous
  gagne(0, 7, 3);
  assert.equal(patch(0), 3);
});

test("une localisation s'ouvre avec les points, un jeu avec les précédents", () => {
  assert.ok(localisationOuverte(0));
  assert.equal(localisationOuverte(1), false);
  assert.deepEqual([jeuOuvert(0, 0), jeuOuvert(0, 1), jeuOuvert(0, 2)], [true, true, false]);
  gagne(0, 0, 1);
  assert.ok(jeuOuvert(0, 2));
  for (let n = 0; n < 8; n++) gagne(0, n, 4);
  assert.ok(localisationOuverte(1));
  assert.equal(bientot(1), false);
});

test('deux copies : on garde le meilleur de chacune', () => {
  Object.assign(sauve, {
    rec: { '0-0': 40, '0-1': 90 },
    stat: { '0-0': { e: 5, r: 2, b: 0, t: 100, p: 30 } },
    libre: { rec: 900, pal: 3, n: 4 },
    vus: { 0: 2 },
  });
  fusionne({
    rec: { '0-0': 55, '0-1': 70, '0-2': 80 },
    stat: { '0-0': { e: 2, r: 1, b: 0, t: 40, p: 10 }, '0-2': { e: 1, r: 1, b: 0, t: 50, p: 12 } },
    tot: { p: 500, l: 60, o: 10, t: 999, m: 3 },
    libre: { rec: 400, pal: 6, n: 2 },
    vu: { gel: true },
    vus: { 0: 1, 1: 3 },
  });
  assert.deepEqual(sauve.rec, { '0-0': 40, '0-1': 70, '0-2': 80 });
  assert.equal(sauve.stat['0-0'].e, 5);
  assert.equal(sauve.stat['0-2'].e, 1);
  assert.deepEqual(sauve.libre, { rec: 900, pal: 6, n: 4 });
  assert.equal(sauve.tot.p, 500);
  assert.deepEqual(sauve.vu, { gel: true });
  assert.deepEqual(sauve.vus, { 0: 2, 1: 3 });
});

test("une copie abîmée n'abîme rien", () => {
  sauve.rec['0-0'] = 40;
  for (const copie of [undefined, {}, { rec: { '99-9': 1, x: 2, '0-1': 'dix' }, stat: { '0-0': null }, libre: null }])
    fusionne(copie);
  assert.deepEqual(sauve.rec, { '0-0': 40 });
  assert.deepEqual(sauve.libre, { rec: 0, pal: 0, n: 0 });
});
