/* La notice : toutes les règles, avec les vrais nombres du jeu. */
import { CAPITALES } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { GAIN, LOCALISATIONS, PALIER, PRIX, TEMPS } from '../../moteur/index.js';
import { $ } from '../../outils/dom.js';
import { enPoints } from '../../outils/textes.js';
import {
  accord,
  bientot,
  localisationOuverte,
  localisationsDe,
  MEDAILLES,
  points,
  secretVu,
} from '../../sauvegarde/progression.js';
import { NOUVEAUTES } from '../jeu/nouveautes.js';
import { fermeDialogue, ouvreDialogue } from './dialogue.js';

const nouveautes = () =>
  Object.entries(NOUVEAUTES)
    .map(([quoi, [titre, texte]]) => `<li><i class="signe ${quoi}"></i><p><b>${titre}</b>. ${texte}</p></li>`)
    .join('');

const medailles = () =>
  MEDAILLES.slice(1, secretVu() ? 6 : 5)
    .map((nom, i) => `<li><i class="med" style="--i:${i}"></i>${nom}<b>${enPoints(i + 1)}</b></li>`)
    .join('');

function ouverture(m) {
  const L = LOCALISATIONS[m],
    quand = localisationOuverte(m) ? accord('ouvert', L) : bientot(m) ? 'bientôt' : enPoints(L.ouvre);
  return `<li>${L.nom}<b>${quand}</b></li>`;
}
const ouvertures = () =>
  CAPITALES.map((C, c) => `<h4>${C.nom}</h4><ul class="rangs">${localisationsDe(c).map(ouverture).join('')}</ul>`).join(
    '',
  );

/* surLesPoints : l'ouvre à la bonne page quand on vient de toucher ses points. */
export function ouvreNotice(surLesPoints) {
  const secret = secretVu() ? '<p>Le diamant est secret : il n’apparaît que si tu l’atteins.</p>' : '',
    carte = ouvreDialogue(
      `<h2 id="ct">Notice</h2>
      <div class="texte" tabindex="0">
        <h3>Jouer</h3>
        <p>Fais glisser les pièces sur la grille. Une rangée ou une colonne pleine se casse. Chaque jeu te demande un nombre de lignes, ou des objets à ramasser.</p>
        <h3>Objets</h3>
        <p class="objets"><i></i><i class="b"></i></p>
        <p>Un objet se ramasse quand la rangée ou la colonne où il se trouve se casse.</p>
        <h3>Nouveautés</h3>
        <ul class="neufs">${nouveautes()}</ul>
        <h3>Temps</h3>
        <p>Tu commences avec <b>${TEMPS} secondes</b>. Chaque ligne cassée t’en rend <b>${GAIN}</b>. Avant chaque manche et après une pause, un décompte 3, 2, 1 te laisse te préparer : le temps ne tourne pas.</p>
        <h3>Grille bloquée</h3>
        <p>Si aucune pièce ne rentre, le jeu repart à zéro. Les blocs gris encore là restent en place.</p>
        <h3>Score</h3>
        <p>Chaque seconde de jeu compte 1, chaque pièce posée compte ${PRIX}. Le plus petit score est le meilleur.</p>
        <p class="exemple">30 secondes et 10 pièces : 30 + 10 × ${PRIX} = <b>${30 + 10 * PRIX}</b></p>
        <p>Les pièces reviennent dans le même ordre à chaque essai, sauf si ta grille est trop pleine pour elles. Tu peux donc apprendre un jeu.</p>
        <h3 id="npoints">Médailles et points</h3>
        <p>Ton score donne une médaille, et la médaille donne des points :</p>
        <ul class="rangs">${medailles()}</ul>
        <p>Chaque jeu compte <b>une seule fois</b>, avec ta meilleure médaille. Si tu passes de l’argent au platine, tu gagnes 2 points.</p>
        <p>Quand les 8 jeux d’une localisation sont finis, son nom porte un patch : ta médaille moyenne.</p>
        ${secret}
        <h3>Mode libre</h3>
        <p>Pas de chrono et des pièces au hasard. Toutes les ${PALIER} lignes, tu passes un palier : le décor change, des blocs gris tombent et les pièces se compliquent. La partie s’arrête quand plus rien ne rentre.</p>
        <p>Un bloc posé vaut 1 point, une ligne 10. Plusieurs lignes d’un coup et les combos rapportent beaucoup plus.</p>
        <h3>Ouvrir les localisations</h3>
        <p>Une localisation s’ouvre quand le total de tes points atteint son nombre. Tu en as <b>${points()}</b>.</p>
        ${ouvertures()}
        <h3>Ton compte</h3>
        <p>Le jeu garde ton compte Google (nom, adresse et photo) et ta progression, pour que tu la retrouves sur tous tes appareils. Rien d’autre. Tu peux tout effacer depuis ton profil, en touchant ta photo.</p>
      </div>`,
      [[etat.partie ? 'Continuer' : 'Fermer', fermeDialogue]],
    );
  carte.classList.add('notice');
  if (!surLesPoints) return;
  const texte = carte.querySelector('.texte');
  texte.scrollTop = $('#npoints').offsetTop - texte.offsetTop - 4;
}
