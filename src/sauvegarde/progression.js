/* Ce que la progression ouvre : médailles, patchs, points, jeux et localisations. */
import { CAPITALES } from '../capitales/index.js';
import { etat } from '../etat.js';
import { LOCALISATIONS, medaille as medailleDe } from '../moteur/index.js';
import { enPoints } from '../outils/textes.js';
import { cleJeu, enregistre, sauve } from './sauvegarde.js';

/* 1 à 5, dans l'ordre des points qu'elles rapportent. Le diamant est secret : on n'en parle qu'à celui qui en a un. */
export const MEDAILLES = ['', 'Bronze', 'Argent', 'Or', 'Platine', 'Diamant'];
export const record = (m, n) => sauve.rec[cleJeu(m, n)] || 0;
export const medaille = (m, n) => (record(m, n) ? medailleDe(m, n, record(m, n)) : 0);
export const secretVu = () => LOCALISATIONS.some((L, m) => L.jeux.some((_, n) => medaille(m, n) === 5));
export const points = () => LOCALISATIONS.reduce((a, L, m) => a + L.jeux.reduce((b, _, n) => b + medaille(m, n), 0), 0);

/* Le patch d'une localisation : quand ses huit jeux sont finis, son nom porte la médaille moyenne, arrondie en dessous. */
export function patch(m) {
  const l = LOCALISATIONS[m].jeux.map((_, n) => medaille(m, n));
  return l.length && l.every(Boolean) ? Math.floor(l.reduce((a, b) => a + b) / l.length) : 0;
}
export const ecusson = m =>
  patch(m) ? `<i class="ecusson${m === etat.patchNeuf ? ' neuf' : ''}" style="--i:${patch(m) - 1}"></i>` : '';

/* Une localisation dessinée dont les jeux ne sont pas encore faits (jeux: []) s'affiche fermée : « Bientôt ». */
export const bientot = m => !LOCALISATIONS[m].jeux.length;
export const localisationOuverte = m => !bientot(m) && points() >= LOCALISATIONS[m].ouvre;
export const jeuOuvert = (m, n) =>
  localisationOuverte(m) && n <= LOCALISATIONS[m].jeux.filter((_, k) => medaille(m, k)).length + 1; // toujours deux jeux au choix

/* Une capitale s'ouvre avec sa première localisation. */
export const localisationsDe = (c = etat.capitale) =>
  Array.from({ length: CAPITALES[c].n }, (_, i) => CAPITALES[c].de + i);
export const capitaleDe = m => CAPITALES.findIndex(C => m >= C.de && m < C.de + C.n);
export const capitaleOuverte = c => localisationOuverte(CAPITALES[c].de);

/* Où l'on en est : la dernière localisation jouée dans la capitale affichée. */
export function localisationActuelle() {
  const m = sauve.par[etat.capitale] ?? sauve.lieu;
  return capitaleDe(m) === etat.capitale && localisationOuverte(m) ? m : CAPITALES[etat.capitale].de;
}
export function retiens(m) {
  sauve.lieu = sauve.par[capitaleDe(m)] = m;
  sauve.ville = capitaleDe(m);
  enregistre();
}

/* Les phrases. */
export const accord = (mot, { feminin }) => (feminin ? mot + 'e' : mot);
export function annonceOuverture(m) {
  const C = CAPITALES.find((C, c) => c && C.de === m) || LOCALISATIONS[m]; // la première localisation d'une capitale annonce la capitale
  return `${C.nom} est ${accord('ouvert', C)}`;
}
export const resteAGagner = c =>
  bientot(CAPITALES[c].de)
    ? 'Bientôt'
    : `Encore ${enPoints(LOCALISATIONS[CAPITALES[c].de].ouvre - points())} pour l’ouvrir`;
