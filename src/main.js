/* Le départ : on branche tout, l'accueil s'ouvre dès que ses images sont là, et le reste arrive derrière. */
import { art, chargeAccueil, chargeCapitale, chargeGlobe, chargeVelo, chargeVols } from './affichage/images.js';
import { app } from './affichage/toile.js';
import { demarre } from './boucle.js';
import { CAPITALES } from './capitales/index.js';
import { accueilAffiche, ouvreLeCompte } from './compte/compte.js';
import { brancheCamera } from './ecrans/capitale/camera.js';
import { entreCapitale, ouvreCapitale } from './ecrans/capitale/capitale.js';
import { branchePanneau } from './ecrans/capitale/panneau.js';
import { brancheDialogues } from './ecrans/dialogues/dialogue.js';
import { brancheGlobe, globeAbsent } from './ecrans/globe/globe.js';
import { brancheBilan } from './ecrans/jeu/bilan.js';
import { brancheGestes } from './ecrans/jeu/gestes.js';
import { remplitModes } from './ecrans/modes.js';
import { brancheNavigation, montreEcran } from './ecrans/navigation.js';
import { etat } from './etat.js';
import { gardeSurLAppareil } from './hors-ligne.js';
import { suitLaTaille } from './mise-en-page.js';
import { $ } from './outils/dom.js';
import { reprendDuLien } from './sauvegarde/lien.js';
import { capitaleOuverte } from './sauvegarde/progression.js';
import { sauve } from './sauvegarde/sauvegarde.js';
import { brancheSons } from './sons/sons.js';
import { prepare as prepareLesSons } from './sons/synthese.js';

await reprendDuLien();
brancheSons();
brancheNavigation();
brancheGlobe();
brancheCamera();
branchePanneau();
brancheDialogues();
brancheBilan();
brancheGestes();
entreCapitale(0);
suitLaTaille();
ouvreLeCompte();

chargeAccueil().then(ouvre, () => ($('#attente p').textContent = 'Images indisponibles. Recharge la page.'));

function ouvre() {
  prepareLesSons();
  $('#attente').hidden = true;
  app.classList.add('premier'); // le bouton « Jouer » attend que le cube tombe
  setTimeout(() => app.classList.remove('premier'), 1500);
  montreEcran();
  demarre();
  accueilAffiche();
  chargeLaSuite();
}

/* Rien de tout cela ne retarde l'accueil. Une image qui manque n'empêche pas de jouer. */
async function chargeLaSuite() {
  chargeVols().catch(() => {});
  chargeGlobe().then(() => {
    if (etat.phase !== 'globe') return;
    if (globeAbsent()) ouvreCapitale();
    else etat.globeT = 0;
  });
  await chargeVelo().catch(() => {});
  if (etat.phase === 'modes') remplitModes();
  await chargeCapitale(sauve.ville || 1).catch(() => {});
  if (etat.phase === 'modes' && sauve.ville) remplitModes();
  for (let c = 1; c < CAPITALES.length; c++)
    if (capitaleOuverte(c) && !art.cartes[c]) await chargeCapitale(c).catch(() => {});
  gardeSurLAppareil();
}
