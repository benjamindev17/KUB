/* Ce que chaque écran montre, et où mènent les boutons qui l'entourent. */
import { app } from '../affichage/toile.js';
import { aUnCompte, demandeLaDeconnexion, ouvreCompte, peutJouer } from '../compte/compte.js';
import { etat } from '../etat.js';
import { $, vibre } from '../outils/dom.js';
import { son } from '../sons/sons.js';
import { ouvreAccueil } from './accueil.js';
import { voileFermees } from './capitale/maquettes.js';
import { basculePanneau, recadre, remplitPanneau } from './capitale/panneau.js';
import { quitte } from './dialogues/dialogue.js';
import { ouvreNotice } from './dialogues/notice.js';
import { ouvreOptions } from './dialogues/options.js';
import { nommeCapitales, ouvreGlobe } from './globe/globe.js';
import { lanceLibre } from './jeu/libre.js';
import { ouvreModes, remplitModes } from './modes.js';
import { ouvreProfil, remplitProfil } from './profil.js';

/* Le bouton du haut à gauche. Pendant une partie, il demande si l'on veut quitter. */
const RETOUR = {
  profil: ['Retour à l’accueil', () => rentre('#profil')],
  modes: ['Retour à l’accueil', () => rentre('#jouer')],
  globe: ['Changer de mode', () => ouvreModes()],
  capitale: ['Changer de capitale', () => (etat.panneau ? basculePanneau(false) : ouvreGlobe())],
};
function rentre(bouton) {
  ouvreAccueil();
  $(bouton).focus({ preventScroll: true });
}

/* Montre l'écran de etat.phase, et cache les autres. */
export function montreEcran() {
  const { phase } = etat,
    accueil = phase === 'accueil',
    capitale = phase === 'capitale';
  app.classList.toggle('sur-carte', capitale || phase === 'globe');
  $('#bas').hidden = !accueil;
  $('#jouer').hidden = !peutJouer();
  $('#google').hidden = peutJouer();
  $('#profil').hidden = !accueil || !peutJouer();
  $('#retour').hidden = accueil;
  $('#moi').hidden = phase !== 'profil';
  /* dans le profil, le compte prend la place des options */
  $('#compte').hidden = phase !== 'profil' || !aUnCompte();
  $('#options').hidden = !$('#compte').hidden;
  $('#sortir').hidden = !aUnCompte();
  $('#modes').hidden = phase !== 'modes';
  $('#capitales').hidden = phase !== 'globe';
  $('#bulle').hidden = true;
  for (const e of ['#points', '#tour', '#reperes']) $(e).hidden = !capitale;
  if (capitale) return;
  basculePanneau(false);
  $('#dezoome').hidden = true;
  $('#retour').setAttribute('aria-label', RETOUR[phase]?.[0] || 'Quitter la partie');
}

/* La progression vient de changer sans que l'on joue : l'écran affiché la reprend. */
export function rafraichitEcran() {
  if (etat.phase === 'capitale' && !etat.plonge) {
    remplitPanneau();
    recadre();
    etat.voile = voileFermees();
  }
  if (etat.phase === 'globe') nommeCapitales();
  if (etat.phase === 'profil') remplitProfil();
  if (etat.phase === 'modes') remplitModes();
}

export function brancheNavigation() {
  const au = (bouton, fait) =>
    $(bouton).addEventListener('click', () => {
      son.clic();
      fait();
    });
  au('#retour', () => (RETOUR[etat.phase]?.[1] || quitte)());
  au('#points', () => ouvreNotice(true));
  au('#dezoome', () => basculePanneau(false));
  au('#options', ouvreOptions);
  au('#compte', ouvreCompte);
  au('#sortir', demandeLaDeconnexion);
  $('#jouer').addEventListener('click', ouvreModes);
  $('#profil').addEventListener('click', ouvreProfil);
  $('#histoire').addEventListener('click', ouvreGlobe);
  $('#infini').addEventListener('click', () => {
    son.plonge();
    vibre(8);
    lanceLibre(false);
  });
}
