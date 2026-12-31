/* Les données : ce qu'une faute de frappe casserait sans bruit. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { AIRS, CAPITALES, DECORS, PISTES } from '../src/capitales/index.js';
import { FORMES, LOCALISATIONS } from '../src/moteur/index.js';

const image = chemin => new URL(`../assets/images/${chemin}.webp`, import.meta.url);

test('chaque localisation a ses jeux, son décor et son air', () => {
  assert.equal(DECORS.length, LOCALISATIONS.length);
  assert.equal(AIRS.length, LOCALISATIONS.length);
  assert.equal(PISTES.length, CAPITALES.length);
  assert.equal(
    CAPITALES.reduce((somme, C) => somme + C.n, 0),
    LOCALISATIONS.length,
  );
});

test('une localisation dont les jeux sont faits en a huit', () => {
  for (const { nom, jeux } of LOCALISATIONS) assert.ok([0, 8].includes(jeux.length), nom);
});

test("dans une capitale, chaque localisation s'ouvre après la précédente ; une capitale, jamais avant celle d'avant", () => {
  LOCALISATIONS.forEach((L, m) => {
    if (!m) return assert.equal(L.ouvre, 0);
    const premiere = CAPITALES.some(C => C.de === m),
      avant = LOCALISATIONS[m - 1].ouvre;
    assert.ok(premiere ? L.ouvre >= avant : L.ouvre > avant, L.nom);
  });
});

test('chaque jeu est bien écrit', () => {
  for (const L of LOCALISATIONS)
    L.jeux.forEach((jeu, n) => {
      const ou = `${L.nom}, jeu ${n + 1}`,
        porteurs = [...jeu.effets].filter((c, q) => c !== '.' && jeu.grille[q] === '.');
      assert.match(jeu.grille, /^[rgbypsAB.]{64}$/, ou);
      assert.match(jeu.effets, /^[#+*!1-9.]{64}$/, ou);
      assert.equal(porteurs.length, 0, `${ou} : un effet sur une case vide`);
      assert.ok(!!jeu.lignes !== !!jeu.objets, `${ou} : un but, et un seul`);
      assert.equal(jeu.paliers.length, 4, ou);
      jeu.paliers.forEach((p, i) => i && assert.ok(p < jeu.paliers[i - 1], `${ou} : paliers ${jeu.paliers}`));
    });
});

test('les pièces demandées par une localisation existent', () => {
  for (const L of LOCALISATIONS)
    for (const dessin of Object.keys(L.pieces || {}))
      assert.ok(
        FORMES.some(F => F.s === dessin),
        `${L.nom} : ${dessin}`,
      );
});

test('toutes les images sont là', () => {
  for (const C of CAPITALES) {
    const dossier = `capitales/${C.dossier}/`,
      noms = ['carte', 'masque', ...C.decors.flatMap(d => [`${d.image}-plateau`, `${d.image}-objets`])];
    for (const nom of noms) assert.ok(existsSync(image(dossier + nom)), dossier + nom);
  }
});
