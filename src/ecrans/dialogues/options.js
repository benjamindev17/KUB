/* Les options : le son, la notice, le compte. */
import { aUnCompte, ouvreCompte } from '../../compte/compte.js';
import { ENVIRONNEMENT, VERSION } from '../../config.js';
import { etat } from '../../etat.js';
import { $ } from '../../outils/dom.js';
import { enregistre, sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { lanceLibre } from '../jeu/libre.js';
import { lanceJeu } from '../jeu/partie.js';
import { fermeDialogue, ouvreDialogue } from './dialogue.js';
import { ouvreNotice } from './notice.js';

const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

export function ouvreOptions() {
  const G = etat.partie;
  if (etat.phase === 'fin') return;
  ouvreDialogue(
    `<h2 id="ct">Options</h2>
    <div class="ligne"><span id="ls">Son</span><button class="bascule" id="osn" role="switch" aria-labelledby="ls" aria-checked="${sauve.son}"></button></div>
    <button class="ligne" id="ono">Notice${CHEVRON}</button>
    ${aUnCompte() && !G ? `<button class="ligne" id="oco">Compte${CHEVRON}</button>` : ''}
    ${ENVIRONNEMENT === 'staging' ? `<p>Version d’essai ${VERSION}</p>` : ''}`,
    G
      ? [
          ['Continuer', fermeDialogue],
          ['Recommencer', () => (G.libre ? lanceLibre(true) : lanceJeu(G.m, G.n))],
        ]
      : [['Fermer', fermeDialogue]],
  );
  $('#ono').addEventListener('click', () => {
    son.clic();
    ouvreNotice();
  });
  $('#oco')?.addEventListener('click', () => {
    son.clic();
    ouvreCompte();
  });
  $('#osn').addEventListener('click', e => {
    sauve.son = !sauve.son;
    enregistre();
    e.currentTarget.setAttribute('aria-checked', sauve.son);
    son.clic();
  });
}
