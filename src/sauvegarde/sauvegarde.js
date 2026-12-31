/* La progression, gardée dans le navigateur. Chaque environnement a la sienne : ce qu'on essaie sur staging ne touche jamais la vraie. */
import { ENVIRONNEMENT } from '../config.js';
import { jeuDe } from '../moteur/index.js';

const CLE = ENVIRONNEMENT === 'production' ? 'kub' : `kub-${ENVIRONNEMENT}`;
const lis = cle => {
  try {
    return JSON.parse(localStorage.getItem(cle)) || {};
  } catch {
    return {};
  }
};

const vierge = () => ({
  joueur: null, // le compte auquel appartient cette progression
  vu: {}, // les nouveautés déjà expliquées
  rec: {}, // le meilleur score de chaque jeu : { '4-2': 61 } pour le jeu 3 de la localisation 4
  stat: {}, // par jeu : e essais, r réussites, b blocages, t secondes, p pièces
  tot: {}, // les compteurs du profil : p pièces, l lignes, o objets, t secondes, m le plus de lignes d'un coup
  lieu: 0, // la dernière localisation
  ville: 0, // la dernière capitale
  par: {}, // la dernière localisation de chaque capitale
  vus: {}, // dans chaque capitale, combien de localisations on a déjà vues ouvertes
  libre: { rec: 0, pal: 0, n: 0 }, // mode libre : record, meilleur palier, parties
  cours: null, // la partie libre en cours
});
export const sauve = { son: true, ...vierge(), ...lis(CLE) };

export const enregistre = () => {
  try {
    localStorage.setItem(CLE, JSON.stringify(sauve));
  } catch {}
};
/* À la fin d'une partie, ou quand on s'en va : ici, et sur le compte du joueur (voir compte/). */
let partage = () => {};
export const quandOnPartage = f => (partage = f);
export function enregistrePartout() {
  enregistre();
  partage();
}

export const cleJeu = (m, n) => m + '-' + n;
export const compteStat = (m, n, k, v = 1) => {
  const s = (sauve.stat[cleJeu(m, n)] ||= { e: 0, r: 0, b: 0, t: 0, p: 0 });
  s[k] += v;
};
export const somme = k => Object.values(sauve.stat).reduce((a, s) => a + (s[k] || 0), 0);

/* Ajoute une autre copie de la progression : pour chaque chose, on garde la meilleure des deux.
   Les compteurs ne font que monter ; à défaut, on part de ce que « stat » permet d'affirmer. */
export function fusionne(d = {}) {
  const jeux = o => Object.entries(o || {}).filter(([k, v]) => v && /^\d+-\d$/.test(k) && jeuDe(...k.split('-')));
  for (const [k, v] of jeux(d.rec)) if (typeof v === 'number' && !(sauve.rec[k] <= v)) sauve.rec[k] = v;
  for (const [k, v] of jeux(d.stat)) if (!(sauve.stat[k]?.e >= v.e)) sauve.stat[k] = { ...v };

  const tot = { p: somme('p'), l: 0, o: 0, t: somme('t'), m: 0 };
  for (const [k, s] of jeux(sauve.stat)) {
    const { lignes, objets } = jeuDe(...k.split('-'));
    tot[objets ? 'o' : 'l'] += (s.r || 0) * (objets ? objets[0] + objets[1] : lignes);
  }
  sauve.tot = plusGrand(plusGrand(tot, sauve.tot), d.tot);
  sauve.libre = plusGrand(plusGrand({ rec: 0, pal: 0, n: 0 }, sauve.libre), d.libre);
  Object.assign(sauve.vu, d.vu);
  for (const [c, n] of Object.entries(d.vus || {})) sauve.vus[c] = Math.max(n, sauve.vus[c] || 0);
}
const plusGrand = (a, b = {}) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Math.max(v, +b?.[k] || 0)]));

/* Repart d'une progression vide, pour un autre joueur. */
export function remetAZero() {
  Object.assign(sauve, vierge());
  fusionne();
}

/* Staging part toujours de la vraie progression, si elle n'est pas celle d'un autre. */
const vraie = ENVIRONNEMENT === 'staging' ? lis('kub') : {};
fusionne(!vraie.joueur || vraie.joueur === sauve.joueur ? vraie : {});
