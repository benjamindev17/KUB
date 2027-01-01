/* Les cartes qui s'ouvrent par-dessus le jeu. Derrière, tout s'arrête et rien ne se touche. */
import { toile } from '../../affichage/toile.js';
import { anim, etat } from '../../etat.js';
import { $ } from '../../outils/dom.js';
import { enregistrePartout, sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { ouvreCapitale } from '../capitale/capitale.js';
import { tour } from '../capitale/camera.js';
import { coupeFilm } from '../jeu/bilan.js';
import { lache } from '../jeu/gestes.js';
import { effetsDuJeu } from '../jeu/nouveautes.js';
import { ouvreModes } from '../modes.js';

/* boutons : [texte, ce qu'il fait], le premier bien visible ; aucun si l'on ne peut que fermer la fenêtre. Rend la carte. */
export function ouvreDialogue(html, boutons) {
  etat.arret = true;
  lache();
  coupeFilm();
  const carte = $('#carte');
  carte.className = 'carte';
  carte.innerHTML = html;
  boutons.forEach(([texte, fait], i) => {
    const b = document.createElement('button');
    b.className = i ? 'lien' : 'gros';
    b.textContent = texte;
    b.addEventListener('click', () => {
      son.clic();
      fait();
    });
    carte.append(b);
  });
  $('#voile').hidden = false;
  figeFond(true);
  (carte.querySelector('.gros') || carte).focus({ preventScroll: true });
  return carte;
}

/* Explique une nouveauté, une seule fois. */
export function ouvreExplication(quoi, html) {
  const compris = () => {
    sauve.vu[quoi] = true;
    enregistrePartout();
    fermeDialogue();
  };
  ouvreDialogue(html, [['C’est parti', compris]]);
}

/* Fermer une carte pendant une partie relance le décompte : le temps ne repart qu'après. */
export function fermeDialogue() {
  $('#voile').hidden = true;
  figeFond(false);
  etat.arret = false;
  anim.geste = etat.temps;
  if (etat.partie && etat.phase === 'jeu' && !etat.partie.libre) {
    etat.phase = 'decompte';
    etat.mot = 'reprise';
  }
  if (etat.phase === 'decompte') {
    anim.annonceT = 0;
    anim.bip = -1;
  }
  if (etat.partie) toile.focus({ preventScroll: true });
}

function figeFond(fige) {
  for (const e of [
    '#scene',
    '#retour',
    '#profil',
    '#moi',
    '#options',
    '#compte',
    '#bas',
    '#points',
    '#dezoome',
    '#modes',
    '#capitales',
  ])
    $(e).inert = fige;
  $('#panneau').inert = fige || !etat.panneau;
  tour.inert = fige || etat.panneau;
}

/* Le bouton retour, pendant une partie. */
export function quitte() {
  if (etat.phase === 'fin') return;
  const [suite, vers] = etat.partie.libre
    ? ['Elle est gardée. Tu la reprendras où tu l’as laissée.', ouvreModes]
    : ['Ce jeu repartira de zéro.', () => ouvreCapitale(etat.partie.m)];
  ouvreDialogue(`<h2 id="ct">Quitter la partie ?</h2><p>${suite}</p>`, [
    ['Continuer', fermeDialogue],
    ['Quitter', vers],
  ]);
}

export function brancheDialogues() {
  /* On quitte l'application : la progression est gardée, et le chrono s'arrête. */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !etat.partie) return;
    enregistrePartout();
    if (etat.partie.libre) return lache();
    if ((etat.phase === 'jeu' || etat.phase === 'decompte') && !etat.arret)
      ouvreDialogue('<h2 id="ct">Pause</h2>', [
        ['Continuer', fermeDialogue],
        ['Quitter', () => ouvreCapitale(etat.partie.m)],
      ]);
  });
  /* Échap ferme une carte, sauf le bilan et une explication qu'on n'a pas encore lue. */
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('#voile').hidden || etat.phase === 'fin') return;
    const G = etat.partie,
      lues = !G || (sauve.vu[G.type] && (G.libre || effetsDuJeu(G.m, G.n).every(e => sauve.vu[e])));
    if (lues) fermeDialogue();
  });
}
