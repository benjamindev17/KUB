/* Une partie : elle commence, on pose, la grille monte ou se bloque, elle finit. */
import { art } from '../../affichage/images.js';
import { balaie, tombe } from '../../affichage/particules.js';
import { anim, etat } from '../../etat.js';
import { ACIER, bloque, GAIN, LOCALISATIONS, nouvelle, poser, pousse, recommence, total } from '../../moteur/index.js';
import { calme, dit, vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { enLignes, pluriel } from '../../outils/textes.js';
import { capitaleDe, patch, points, record, retiens } from '../../sauvegarde/progression.js';
import { cleJeu, compteStat, enregistre, enregistrePartout, sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { ouvreCapitale } from '../capitale/capitale.js';
import { fermeDialogue, ouvreDialogue, ouvreExplication } from '../dialogues/dialogue.js';
import { ouvreGlobe } from '../globe/globe.js';
import { montreEcran } from '../navigation.js';
import { montreEffets } from './animations.js';
import { ouvreBilan } from './bilan.js';
import { lache, suit } from './gestes.js';
import { apresUnePiece, finitLibre } from './libre.js';
import { effetsDuJeu, NOUVEAUTES } from './nouveautes.js';

/* « 3 lignes », ou « 2 ancres et 1 poisson ». */
export const resteAFaire = ({ type, m }, compte) =>
  type === 'lignes'
    ? compte[0]
      ? enLignes(compte[0])
      : ''
    : compte.flatMap((n, i) => (n ? [`${n} ${pluriel(n, LOCALISATIONS[m].objets[i])}`] : [])).join(' et ');

export function lanceJeu(m, n) {
  etat.plonge = null;
  etat.lieu = m;
  etat.lieuT = 9;
  retiens(m);
  const G = (etat.partie = nouvelle(m, n));
  anim.vuReste = G.reste.slice();
  compteStat(m, n, 'e');
  enregistre();
  commenceManche('debut');
  dit(`Jeu ${n + 1}. ${resteAFaire(G, G.but)}.`);

  const neuf = effetsDuJeu(m, n).find(effet => !sauve.vu[effet]);
  if (neuf) {
    const [titre, texte] = NOUVEAUTES[neuf];
    ouvreExplication(neuf, `<i class="signe ${neuf}"></i><h2 id="ct">${titre}</h2><p>${texte}</p>`);
  } else if (!sauve.vu[G.type]) ouvreExplication(G.type, G.type === 'lignes' ? expliqueLignes(G) : expliqueObjets(G));
}
const expliqueLignes = ({ but }) =>
  `<h2 id="ct">Remplis des lignes</h2><p>Une rangée ou une colonne pleine disparaît et te rend ${GAIN} secondes. Il t’en faut <b>${but[0]}</b> avant la fin du temps.</p>`;
const expliqueObjets = ({ but, m }) =>
  `<h2 id="ct">Ramasse les ${LOCALISATIONS[m].objets[but[0] ? 0 : 1][1]}</h2><p>Remplis la rangée ou la colonne où ils se trouvent. Il t’en faut <b>${but[0] || but[1]}</b>.</p>`;

/* pourquoi : debut, bloque ou libre (voir etat.mot). */
export function commenceManche(pourquoi) {
  const { g } = etat.partie,
    bloquee = pourquoi === 'bloque';
  etat.phase = pourquoi === 'libre' ? 'jeu' : 'decompte';
  etat.mot = pourquoi;
  etat.serie = etat.sursis = 0;
  etat.seconde = -1;
  etat.glisse = etat.clavier = null;
  balaie();
  anim.cueillis = [];
  anim.mainsT = bloquee ? -0.5 : -0.25;
  anim.bonusT = 9;
  anim.chiffreT = [9, 9];
  anim.barre = 1;
  anim.air = 0;
  /* les blocs arrivent en diagonale ; après un blocage, les gris sont déjà là */
  anim.pose = g.map((v, q) => {
    if (calme() || !v || (bloquee && v === ACIER)) return 9;
    return -0.1 - 0.035 * ((q >> 3) + (q % 8)) - (bloquee ? 0.45 : 0);
  });
  fermeDialogue();
  montreEcran();
}

const batLeRecord = G => !record(G.m, G.n) || total(G) < record(G.m, G.n);

/* Pose la pièce i en (r, c). */
export function posePiece(i, r, c) {
  const G = etat.partie,
    ev = poser(G, i, r, c);
  sauve.tot.p++;
  etat.glisse = etat.clavier = null;
  for (const q of ev.poses) anim.pose[q] = 0;
  if (G.libre) etat.serie = G.serie;
  else if (ev.lignes) {
    etat.serie++;
    etat.sursis = 0;
  } else if (++etat.sursis > 1) etat.serie = 0; // un enchaînement survit à une pièce sans ligne

  if (ev.gagne && batLeRecord(G)) anim.lent = 0.9; // la dernière ligne passe au ralenti
  son.pose(ev.poses.length, borne((c + 1 - 4) / 6, -0.6, 0.6), ev.lignes > 0);
  if (!ev.lignes) vibre(12);
  montreEffets(ev);
  if (G.libre) apresUnePiece(ev);
  if (ev.neuf) anim.mainsT = 0;
  enregistre();
  suite(ev);
}

/* La grille monte d'un cran, une rangée à trous arrive par le bas. */
export function faitMonter() {
  const ev = pousse(etat.partie);
  anim.pose = [...anim.pose.slice(8), ...Array(8).fill(9)];
  anim.monteT = 0;
  anim.partants = [];
  tombe(ev.tombes, 1.3);
  son.monte();
  vibre(18);
  if (ev.lignes) {
    etat.serie++;
    etat.sursis = 0;
  }
  montreEffets(ev);
  if (etat.glisse?.ev) suit(etat.glisse.ev);
  dit('La grille monte.');
  suite(ev);
}
function suite(ev) {
  if (ev.gagne) finitJeu(true);
  else if (bloque(etat.partie)) setTimeout(grilleBloquee, 320);
}

/* Plus rien ne rentre : le jeu repart à zéro, sauf en mode libre où c'est la fin. */
export function grilleBloquee() {
  const G = etat.partie;
  if (etat.phase !== 'jeu' || !G || !bloque(G)) return;
  if (etat.arret) return setTimeout(grilleBloquee, 200);
  if (G.libre) return finitLibre();
  lache();
  tombe(blocsPoses(G).filter(([, v]) => v !== ACIER));
  compteStat(G.m, G.n, 'b');
  compteStat(G.m, G.n, 'e');
  enregistrePartout();
  etat.partie = recommence(G);
  anim.vuReste = etat.partie.reste.slice();
  commenceManche('bloque');
  anim.secousse = 9;
  son.bloque();
  vibre([70, 40, 70]);
  dit('Grille bloquée : le jeu repart à zéro.');
}
const blocsPoses = G => G.g.flatMap((v, q) => (v ? [[q, v]] : []));

export function finitJeu(gagne) {
  const G = etat.partie,
    { m, n } = G;
  etat.phase = 'fin';
  etat.glisse = etat.clavier = null;
  compteStat(m, n, 't', Math.round(G.ms / 1e3));
  compteStat(m, n, 'p', G.poses);
  if (gagne) finitGagne(G);
  else finitPerdu(G);
}

function finitPerdu(G) {
  const { m, n } = G;
  enregistrePartout();
  son.perdu();
  vibre(120);
  anim.secousse = 7;
  setTimeout(() => {
    if (etat.partie !== G) return;
    ouvreDialogue(`<h2 id="ct">Temps écoulé</h2><p>Il te manquait <b>${resteAFaire(G, G.reste)}</b>.</p>`, [
      ['Rejouer', () => lanceJeu(m, n)],
      ['Carte', () => ouvreCapitale(m)],
    ]);
  }, 750);
}

function finitGagne(G) {
  const { m, n } = G,
    score = total(G),
    avant = record(m, n), // 0 : jamais fini
    mieux = batLeRecord(G),
    pointsAvant = points(),
    patchAvant = patch(m);
  compteStat(m, n, 'r');
  if (mieux) sauve.rec[cleJeu(m, n)] = score;
  enregistrePartout();
  const cousu = patch(m) > patchAvant;
  if (cousu) etat.patchNeuf = m;

  const attente = calme() ? 260 : mieux ? 820 : 340;
  son.gagne(attente / 1e3 + 0.05);
  vibre([30, 40, 80]);
  /* La grille tombe, puis le bilan arrive. */
  setTimeout(() => {
    if (etat.phase !== 'fin' || etat.partie !== G) return;
    const blocs = blocsPoses(G);
    G.g.fill(0);
    tombe(blocs);
  }, attente);
  const ouvertes = LOCALISATIONS.flatMap((L, i) => (L.ouvre > pointsAvant && L.ouvre <= points() ? [i] : []));
  setTimeout(
    () => {
      if (etat.partie === G)
        ouvreBilan({ m, n, score, avant, mieux, ouvertes, cousu, boutons: apresUnJeu(m, n, ouvertes) });
    },
    attente + (mieux ? 700 : 320),
  );
}

/* Où aller après un jeu gagné : la localisation qui s'ouvre, sinon le jeu suivant, sinon la carte. */
function apresUnJeu(m, n, ouvertes) {
  const nouvelle = ouvertes.find(i => capitaleDe(i) === capitaleDe(m)) ?? ouvertes[0],
    rejouer = ['Rejouer', () => lanceJeu(m, n)],
    carte = ['Carte', () => ouvreCapitale(m)];
  if (nouvelle)
    return [
      ['Voir la carte', () => (art.cartes[capitaleDe(nouvelle)] ? ouvreCapitale(-1, nouvelle) : ouvreGlobe())],
      rejouer,
    ];
  if (LOCALISATIONS[m].jeux[n + 1]) return [[`Jeu ${n + 2}`, () => lanceJeu(m, n + 1)], rejouer, carte];
  return [carte, rejouer];
}
