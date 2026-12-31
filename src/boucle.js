/* Le battement du jeu : à chaque image, le temps avance, puis l'écran se redessine. */
import { dessineCiel } from './affichage/ciel.js';
import { dessineDebris } from './affichage/effets.js';
import { dpr } from './affichage/geometrie.js';
import { art } from './affichage/images.js';
import { ctx } from './affichage/toile.js';
import { dessineAccueil, dessinePluie, ilPleut } from './ecrans/accueil.js';
import { dessineCapitale, ouvreCapitale } from './ecrans/capitale/capitale.js';
import { avanceVelo } from './ecrans/capitale/velo.js';
import { dessineAdieu, dessineGlobe } from './ecrans/globe/globe.js';
import { avanceVols } from './ecrans/globe/vols.js';
import { avanceAnimations } from './ecrans/jeu/animations.js';
import { CHIFFRES, dessineJeu, DUREE_CHIFFRE } from './ecrans/jeu/dessin.js';
import { butBarre } from './ecrans/jeu/entete.js';
import { avanceLibre } from './ecrans/jeu/libre.js';
import { faitMonter, finitJeu, grilleBloquee, lanceJeu } from './ecrans/jeu/partie.js';
import { anim, etat } from './etat.js';
import { bloque, grimpe, POUSSE, reste } from './moteur/index.js';
import { calme, vibre } from './outils/dom.js';
import { sauve } from './sauvegarde/sauvegarde.js';
import { son } from './sons/sons.js';

let avant = 0;
export function demarre() {
  avant = performance.now();
  requestAnimationFrame(image);
}

function image(maintenant) {
  requestAnimationFrame(image); // demandée d'abord : une erreur de dessin ne fige jamais le jeu
  const dt = Math.min(0.05, (maintenant - avant) / 1e3);
  avant = maintenant;
  etat.pas = dt;
  etat.temps += dt;
  for (const horloge of ['lieuT', 'carteT']) etat[horloge] += dt;
  for (const horloge of ['bonusT', 'departT']) anim[horloge] += dt;

  avanceVoyages(dt);
  if (!etat.arret) {
    if (etat.phase === 'decompte') avanceDecompte(dt);
    if (etat.phase === 'jeu' && etat.partie) avancePartie(dt);
  }
  avanceAnimations(dt);
  if (etat.partie?.libre) avanceLibre(dt);
  avanceBarre(dt);
  dessine();
}

/* ---- le temps qui passe ---- */

/* Entre la vue globe, les cartes et les jeux. */
function avanceVoyages(dt) {
  if (!calme()) {
    if (etat.phase === 'capitale') avanceVelo(dt);
    if (etat.phase === 'globe') avanceVols(dt);
  }
  const { plonge, voyage } = etat;
  if (plonge && !etat.arret) {
    plonge.t += dt;
    if (plonge.t >= 0.42) lanceJeu(plonge.m, plonge.n);
  }
  if (art?.globe) etat.globeT += dt;
  if (voyage) {
    voyage.t += dt;
    if (etat.phase === 'globe' && voyage.s > 0 && voyage.t >= 0.44) ouvreCapitale();
    if (voyage.t > 0.9) etat.voyage = null;
  }
}

function avanceDecompte(dt) {
  const n = Math.floor(anim.annonceT);
  if (n !== anim.bip) {
    anim.bip = n;
    if (n || etat.mot !== 'bloque') son.bip(); // après un blocage, le premier laisse entendre la chute
    vibre(10);
  }
  anim.annonceT += dt / DUREE_CHIFFRE;
  if (anim.annonceT < CHIFFRES) return;
  etat.phase = 'jeu';
  anim.departT = 0;
  son.depart();
  vibre(35);
  if (bloque(etat.partie)) setTimeout(grilleBloquee, 60);
}

function avancePartie(dt) {
  const G = etat.partie;
  /* En mode libre, rien ne presse : le temps n'est qu'une statistique, qui s'arrête quand on pose le téléphone. */
  if (G.libre && etat.temps - anim.geste >= 20) return;
  G.ms += dt * 1e3;
  sauve.tot.t += dt;
  if (G.libre) return;

  const r = Math.ceil(reste(G));
  if (r !== etat.seconde) {
    if (etat.seconde > 0 && r <= 10 && r > 0) son.tic(r);
    etat.seconde = r;
  }
  if (reste(G) <= 0) return finitJeu(false);
  if (!grimpe(G)) return;
  const avantLaPousse = (G.monte + 1) * POUSSE - G.ms / 1e3;
  if (avantLaPousse < 1 && !calme()) anim.secousse = Math.max(anim.secousse, 1.6);
  if (avantLaPousse <= 0) faitMonter();
}

/* La barre rejoint sa longueur en douceur, sauf quand elle se vide d'un coup en changeant de palier. */
function avanceBarre(dt) {
  const but = butBarre(),
    vide = etat.partie?.libre && anim.plein <= 0 && anim.barre > but + 0.3;
  anim.barre += (but - anim.barre) * Math.min(1, dt * (vide ? 30 : 9));
}

/* ---- le dessin ---- */
const ECRANS = {
  accueil: () => {
    dessineAccueil();
    dessineDebris();
  },
  profil: () => {},
  modes: () => {
    if (ilPleut()) dessinePluie();
    dessineDebris();
  },
  globe: () => {
    dessineGlobe();
    if (etat.voyage?.s < 0) dessineAdieu();
  },
  capitale: () => {
    if (etat.voyage) dessineGlobe();
    dessineCapitale(etat.pas);
    dessineDebris();
  },
  decompte: dessineJeu,
  jeu: dessineJeu,
  fin: dessineJeu,
};

function dessine() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  dessineCiel();
  if (art) ECRANS[etat.phase]();
}
