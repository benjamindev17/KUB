/* Quand la taille du jeu change, chaque écran reprend sa place. */
import { prepareCiels } from './affichage/ciel.js';
import { bas, mesureEcran } from './affichage/geometrie.js';
import { app } from './affichage/toile.js';
import { placeLogo } from './ecrans/accueil.js';
import { centre } from './ecrans/capitale/camera.js';
import { poseZones } from './ecrans/capitale/capitale.js';
import { mesurePanneau, recadre } from './ecrans/capitale/panneau.js';
import { mesureGlobe } from './ecrans/globe/globe.js';
import { remplitModes } from './ecrans/modes.js';
import { etat } from './etat.js';
import { $ } from './outils/dom.js';

export function metEnPage() {
  if (!mesureEcran()) return;
  Object.assign($('#bas').style, { top: bas.y0 + 'px', height: bas.h + 'px' });
  mesurePanneau();
  placeLogo();
  poseZones();
  if (etat.panneau) recadre();
  else centre(etat.lieu);
  etat.camera = null;
  mesureGlobe();
  if (etat.phase === 'modes') remplitModes();
  prepareCiels();
}

export function suitLaTaille() {
  new ResizeObserver(metEnPage).observe(app);
  metEnPage();
  /* Rien ne décale l'écran, même sur un vieux navigateur. */
  for (const e of [app, $('#capitales'), $('#reperes')])
    e.addEventListener('scroll', () => {
      e.scrollTop = e.scrollLeft = 0;
    });
}
