/* Le panneau du bas : une page par localisation, ses huit jeux en grille. On passe de l'une à l'autre en glissant. */
import { H, planCarte, W } from '../../affichage/geometrie.js';
import { CAPITALES, DECORS } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { LOCALISATIONS } from '../../moteur/index.js';
import { $, CADENAS, calme, dit, teintePage, vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { enPoints } from '../../outils/textes.js';
import {
  accord,
  bientot,
  capitaleDe,
  ecusson,
  jeuOuvert,
  localisationOuverte,
  localisationsDe,
  medaille,
  MEDAILLES,
  patch,
  points,
  retiens,
} from '../../sauvegarde/progression.js';
import { son } from '../../sons/sons.js';
import { lanceJeu } from '../jeu/partie.js';
import { centre, tour } from './camera.js';
import { poseReperes } from './reperes.js';
import { envoieVelo } from './velo.js';

const pages = $('#pages');
const JEUX = 8;

export function mesurePanneau() {
  const p = $('#panneau'),
    l = Math.min(W, 460);
  p.style.setProperty('--c', Math.floor(Math.min((l - 66) / 4, (H * 0.52 - 104) / 2)) + 'px');
  p.style.width = l + 'px';
  planCarte.haut = H - p.offsetHeight;
  $('#dezoome').style.height = Math.max(0, planCarte.haut - 76) + 'px';
}

export function remplitPanneau() {
  const p = points();
  $('#points b').textContent = enPoints(p);
  $('#points').setAttribute('aria-label', `${enPoints(p)} de médailles. Voir l’explication`);
  pages.replaceChildren(...localisationsDe().map(page));
  marquePuce();
  mesurePanneau();
  poseReperes();
  if (etat.patchNeuf >= 0 && capitaleDe(etat.patchNeuf) === etat.capitale) {
    const k = patch(etat.patchNeuf);
    etat.patchNeuf = -1;
    const joue = () => {
      if (etat.phase !== 'capitale') return;
      son.palier(Math.min(4, k));
      vibre(28);
    };
    setTimeout(joue, calme() ? 0 : 620);
  }
}

function page(m) {
  const L = LOCALISATIONS[m],
    ouverte = localisationOuverte(m),
    suivant = L.jeux.findIndex((_, n) => jeuOuvert(m, n) && !medaille(m, n)),
    k = patch(m),
    d = document.createElement('div');
  d.className = ouverte ? 'page' : 'page close';
  d.style.setProperty('--a', DECORS[m].ciel[1]);
  d.style.setProperty('--b', DECORS[m].ciel[3]);
  d.setAttribute('role', 'group');
  d.setAttribute('aria-label', L.nom + (k ? `, patch ${MEDAILLES[k].toLowerCase()}` : ''));
  d.innerHTML = `<div class="titre"><h2>${L.nom}${ecusson(m)}</h2></div><div class="grille"></div>`;
  const grille = d.lastChild;
  for (let n = 0; n < JEUX; n++) grille.append(boutonDuJeu(m, n, n === suivant));
  if (!ouverte) {
    const reste = bientot(m) ? 'Bientôt' : `Encore ${enPoints(L.ouvre - points())}`;
    grille.insertAdjacentHTML('beforeend', `<p class="clos manque">${CADENAS}${reste}</p>`);
  }
  return d;
}

function boutonDuJeu(m, n, suivant) {
  const b = document.createElement('button'),
    r = medaille(m, n),
    ouvert = n < LOCALISATIONS[m].jeux.length && jeuOuvert(m, n),
    quoi = r ? `, médaille ${MEDAILLES[r].toLowerCase()}` : ouvert ? '' : ', fermé';
  b.className = 'jeu' + (r ? ' fait' : '') + (suivant ? ' suivant' : '');
  b.disabled = !ouvert;
  b.setAttribute('aria-label', `Jeu ${n + 1}${quoi}`);
  if (r) b.innerHTML = `<small>${n + 1}</small><i class="med" style="--i:${r - 1}"></i>`;
  else if (ouvert) b.textContent = n + 1;
  else b.innerHTML = CADENAS;
  b.addEventListener('click', () => {
    if (etat.plonge) return;
    vibre(8);
    if (calme()) return lanceJeu(m, n);
    son.plonge();
    etat.plonge = { t: 0, m, n }; // la caméra plonge, puis la boucle lance le jeu
  });
  return b;
}

/* La page d'une localisation, et sa puce en bas du panneau. */
const rang = m => m - CAPITALES[etat.capitale].de;
const marquePuce = () =>
  document.querySelectorAll('#puces button').forEach((b, i) => b.setAttribute('aria-current', i === rang(etat.lieu)));
export const recadre = () => {
  pages.scrollLeft = rang(etat.lieu) * pages.clientWidth;
};
export function creePuces() {
  $('#puces').replaceChildren(
    ...localisationsDe().map((m, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', LOCALISATIONS[m].nom);
      b.addEventListener('click', () => {
        son.clic();
        pages.scrollTo({ left: i * pages.clientWidth, behavior: calme() ? 'auto' : 'smooth' });
      });
      return b;
    }),
  );
}

/* La localisation affichée change : le ciel, le vélo et les puces suivent. */
function choisitLocalisation(m) {
  if (m === etat.lieu) return;
  etat.avantLieu = etat.lieu;
  etat.lieu = m;
  etat.lieuT = 0;
  if (localisationOuverte(m)) retiens(m);
  teintePage(DECORS[m].ciel[1]);
  if (etat.panneau) envoieVelo(m);
  marquePuce();
  const L = LOCALISATIONS[m],
    fermee = bientot(m) ? ', bientôt' : `, ${accord('fermé', L)}. ${enPoints(L.ouvre)} pour l’ouvrir`;
  dit(L.nom + (localisationOuverte(m) ? '' : fermee) + '.');
}

/* Ouvre le panneau sur une localisation, ou le ferme et rend toute la carte. */
export function basculePanneau(ouvert, m = etat.lieu) {
  const surCarte = etat.phase === 'capitale';
  if (ouvert) choisitLocalisation(m);
  etat.panneau = ouvert;
  etat.cameraLibre = false;
  if (surCarte) envoieVelo(ouvert ? etat.lieu : -1);
  $('#panneau').classList.toggle('ouvert', ouvert);
  $('#panneau').inert = !ouvert;
  tour.classList.toggle('fixe', ouvert || !surCarte);
  tour.inert = ouvert;
  $('#dezoome').hidden = !ouvert;
  $('#retour').setAttribute('aria-label', ouvert ? 'Revoir toute la capitale' : 'Changer de capitale');
  if (ouvert) recadre();
  else if (surCarte) {
    poseReperes();
    centre(etat.lieu);
  }
}

export function branchePanneau() {
  const glisse = () => {
    if (!etat.panneau || !pages.clientWidth) return;
    const { de, n } = CAPITALES[etat.capitale];
    choisitLocalisation(de + borne(Math.round(pages.scrollLeft / pages.clientWidth), 0, n - 1));
  };
  pages.addEventListener('scroll', glisse, { passive: true });
}
