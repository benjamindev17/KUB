/* Le bilan d'un jeu gagné. Sous la médaille, une jauge sans un seul chiffre : elle file vers le palier, ralentit, hésite,
   puis franchit ou cale, et la pièce du haut se soulève avec elle. Le score n'arrive qu'à la fin, avec la dernière médaille.
   Sous la prochaine à attraper, son score, et aucun autre. Un score de diamant fait éclater le platine : personne ne l'annonce avant.
   L'animation ne se joue qu'au premier passage, ou quand le record tombe. */
import { jeuDe, LOCALISATIONS, medaille } from '../../moteur/index.js';
import { $, calme, vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { enPoints } from '../../outils/textes.js';
import { annonceOuverture, MEDAILLES, patch } from '../../sauvegarde/progression.js';
import { son } from '../../sons/sons.js';
import { ouvreDialogue } from '../dialogues/dialogue.js';

const CRANS = [0.09, 0.3933, 0.6967, 1]; // bronze, argent, or, platine : leur place sur la jauge
const PLATINE = 4,
  DIAMANT = 5;

/* L'animation en cours : l'appeler la termine tout de suite. */
let film = null;
export const coupeFilm = () => (film = null);
export const brancheBilan = () => $('#voile').addEventListener('pointerdown', () => film?.());

/* score : celui qu'on vient de faire ; avant : l'ancien record, ou 0 ; mieux : il est battu ;
   ouvertes : les localisations qui viennent de s'ouvrir ; cousu : celle-ci gagne un meilleur patch. */
export function ouvreBilan({ m, n, score, avant, mieux, ouvertes, cousu, boutons }) {
  const { paliers } = jeuDe(m, n), // argent, or, platine, diamant
    obtenue = medaille(m, n, score),
    ancienne = avant ? medaille(m, n, avant) : 0,
    meilleure = Math.max(obtenue, ancienne),
    points = Math.max(0, obtenue - ancienne),
    vue = Math.min(obtenue, PLATINE), // celle que la jauge atteint
    secret = obtenue === DIAMANT,
    seuils = [paliers[0] * 1.55, ...paliers.slice(0, 3)], // le score de chaque cran
    ecart = seuils[vue - 1] - seuils[vue],
    chemin = vue < PLATINE ? borne((seuils[vue - 1] - score) / ecart, 0, 0.985) : 0, // fait vers la médaille suivante
    arrivee = vue < PLATINE ? CRANS[vue - 1] + (CRANS[vue] - CRANS[vue - 1]) * chemin : 1;

  const carte = ouvreDialogue(page({ m, n, score, obtenue, meilleure, points, cousu, ouvertes, paliers }), boutons);
  rangeLesBoutons(carte);
  carte.classList.add('bilan', 'attend');
  if (!mieux) carte.classList.add('fixe');

  const podium = carte.querySelector('.podium'),
    barre = carte.querySelector('.barre'),
    crans = [...carte.querySelectorAll('.cran')],
    va = p => barre.style.setProperty('--p', (p * 100).toFixed(2) + '%'),
    montre = (r, classe = '') => {
      podium.innerHTML = `<i class="med ${classe}" style="--i:${r - 1}"></i>`;
      return podium.firstChild;
    };

  let revele = false;
  const finit = () => {
    if (film !== finit) return;
    film = null;
    va(arrivee);
    crans.forEach((c, i) => {
      if (i < (mieux ? vue : meilleure)) c.classList.add('ok');
      else if (i === meilleure) c.classList.add('but');
    });
    if (!secret) montre(vue);
    else if (!revele) {
      montreDiamant(carte, mieux);
      if (mieux) son.diamant();
    }
    carte.classList.remove('attend');
    carte.classList.add('fini');
    if (points) carte.classList.add('mieux');
    const presque = mieux && vue < PLATINE && chemin > 0.8;
    if (mieux && !secret && (points || vue === PLATINE)) son.medaille(obtenue);
    else if (presque) son.presque();
    if (presque) carte.classList.add('presque');
    if (mieux) vibre(points ? [30, 40, 90] : 20);
    carte.querySelector('.gros').focus({ preventScroll: true });
  };
  film = finit;
  if (calme() || !mieux) return finit();

  /* On croit avoir fini avec le platine : il se met à trembler et à briller, puis éclate. */
  const secoue = () => {
    if (film !== finit) return;
    carte.classList.add('charge');
    son.secret();
    vibre([12, 70, 14, 55, 16, 42, 20, 30, 24, 20, 30, 12, 40]);
    setTimeout(() => {
      if (film !== finit) return;
      revele = true;
      montreDiamant(carte, true);
      son.diamant();
      vibre([70, 30, 180]);
      setTimeout(finit, 950);
    }, 1040);
  };

  /* Les étapes : la médaille en main, la part du chemin parcourue vers la suivante (1 : elle est gagnée), et la durée. */
  const etapes = [{ main: 0, part: 1, duree: 0.42 }];
  for (let r = 1; r < vue; r++) etapes.push({ main: r, part: 1, duree: 0.54 + 0.17 * r });
  if (vue < PLATINE) etapes.push({ main: vue, part: chemin, duree: 0.7 + 0.15 * vue });

  let debut = performance.now() + 300,
    dernierCran = 0,
    coeur = false,
    piece = null;
  const image = maintenant => {
    if (film !== finit) return;
    const t = (maintenant - debut) / 1e3,
      { main, part } = etapes[0];
    if (t < 0) return requestAnimationFrame(image);
    const pas = avancee(etapes[0], t),
      depart = main ? CRANS[main - 1] : 0,
      p = depart + (CRANS[main] - depart) * pas.q;
    va(p);
    if (Math.abs(p - dernierCran) > 0.021) {
      dernierCran = p;
      son.cran(p);
    }
    if (main && !coeur && pas.q > 0.82) {
      coeur = true;
      son.coeur();
      vibre(12);
    }
    if (piece) penche(piece, main, part, t, pas);
    if (!pas.finie) return requestAnimationFrame(image);

    if (part >= 1) {
      piece = montre(main + 1, 'clac');
      crans[main].classList.add('ok');
      son.palier(main + 1);
      vibre(28);
    }
    etapes.shift();
    coeur = false;
    debut = maintenant + (part >= 1 ? 110 : 0);
    if (etapes.length) requestAnimationFrame(image);
    else if (secret) setTimeout(secoue, 460);
    else setTimeout(finit, part >= 1 ? 260 : 60);
  };
  requestAnimationFrame(image);
}

/* Où en est une étape au bout de t secondes. q : le chemin fait vers le palier, qui est à 1 ; doute : la jauge tremble juste devant ;
   chute : la pièce, soulevée pour rien, retombe. */
function avancee({ main, part, duree }, t) {
  const elan = u => 0.9 * (1 - (1 - borne(u, 0, 1)) ** 2.7),
    hesite = main ? 0.16 + 0.08 * main : 0.04;
  if (part <= 0.9) {
    const d = duree * (0.5 + (0.5 * part) / 0.9); // elle cale avant même d'hésiter
    return { q: (part / 0.9) * elan(t / d), doute: 0, chute: borne((t - d - 0.05) / 0.26, 0, 1), finie: t > d + 0.36 };
  }
  if (t < duree) return { q: elan(t / duree), doute: 0, chute: 0 };
  if (t < duree + hesite) return { q: 0.9 + 0.004 * Math.sin(t * 60), doute: 1, chute: 0 };
  const suite = t - duree - hesite;
  if (part >= 1) {
    const k = borne(suite / 0.13, 0, 1);
    return { q: 0.9 + 0.1 * k * k, doute: 0, chute: 0, finie: k >= 1 };
  }
  const k = borne(suite / 0.9, 0, 1),
    chute = borne((suite - 0.98) / 0.3, 0, 1);
  return {
    q: 0.9 + (part - 0.9) * (1 - (1 - k) ** 2) + 0.003 * Math.sin(t * 70) * (1 - k),
    doute: 1 - k,
    chute,
    finie: chute >= 1,
  };
}

/* La pièce penche à mesure que la jauge approche ; elle ne se retourne que si le palier est franchi. */
function penche(piece, main, part, t, { q, doute, chute }) {
  const doux = k => k * k * (3 - 2 * k),
    leve = doux(borne((q - 0.48) / 0.42, 0, 1)) * (1 - doux(chute)),
    bascule = q > 0.9 ? (part >= 1 ? 5.8 : 0.6) * (q - 0.9) * (1 - chute) : 0,
    tour = 0.42 * leve + bascule + 0.02 * doute * Math.sin(t * 62), // en demi-tours
    large = Math.max(0.07, Math.abs(Math.cos(tour * Math.PI)));
  piece.style.setProperty('--i', tour > 0.5 ? main : main - 1);
  piece.style.transform = `translateY(${(-13 * leve).toFixed(1)}px) scale(${(1 + 0.07 * leve).toFixed(3)}) scaleX(${large.toFixed(3)})`;
  piece.style.filter = `brightness(${(1 + 0.4 * Math.sin(Math.min(1, tour) * Math.PI)).toFixed(2)})`;
}

function montreDiamant(carte, enFanfare) {
  const brin = (_, i) => {
      const [angle, loin, retard] = [i * 25.7 + 8 * (i % 3), 92 + 26 * (i % 4), (i % 5) * 0.03];
      return `<i class="brin" style="--a:${angle}deg;--l:${loin}px;--d:${retard}s"></i>`;
    },
    fete = enFanfare ? '<i class="flash"></i>' + Array.from({ length: 14 }, brin).join('') : '';
  carte.querySelector('.podium').innerHTML =
    `<i class="halo"></i>${fete}<i class="med${enFanfare ? ' nait' : ''}" style="--i:${DIAMANT - 1}"></i>`;
  carte.classList.remove('charge');
  carte.classList.add('secret');
}

/* ---- la page ---- */
function page({ m, n, score, obtenue, meilleure, points, cousu, ouvertes, paliers }) {
  const prochaine = meilleure < PLATINE ? paliers[meilleure - 1] : 0,
    cran = (x, i) =>
      `<span class="cran" style="--x:${x * 100}%"><i class="med" style="--i:${i}"></i>${prochaine && i === meilleure ? `<b>${prochaine}</b>` : ''}</span>`,
    nouveau = patch(m),
    lignes = [
      points ? `<p><b>+${enPoints(points)}</b></p>` : '',
      cousu
        ? `<p class="nom"><b>${LOCALISATIONS[m].nom}<i class="ecusson neuf" style="--i:${nouveau - 1}"></i></b><span class="sr">Patch ${MEDAILLES[nouveau].toLowerCase()}</span></p>`
        : '',
      ...ouvertes.map(i => `<p><b>${annonceOuverture(i)} !</b></p>`),
    ];
  return `<h2 id="ct" class="sr">Jeu ${n + 1} réussi : ${MEDAILLES[obtenue]}, score ${score}${prochaine ? `. Prochaine médaille, ${MEDAILLES[meilleure + 1]} : ${prochaine}` : ''}</h2>
    <div class="podium" aria-hidden="true"><i class="vide"></i></div>
    <div class="suite" aria-hidden="true"><div><p class="total">${score}</p></div></div>
    <div class="barre${prochaine ? '' : ' pleine'}" aria-hidden="true"><div class="rail"><i></i></div><i class="tete"></i>${CRANS.map(cran).join('')}</div>
    <div class="suite"><div><div class="verdict"><strong>${MEDAILLES[obtenue]}</strong>${lignes.join('')}</div></div></div>`;
}

/* Les boutons arrivent avec le verdict : le premier en grand, les autres côte à côte. */
function rangeLesBoutons(carte) {
  const [premier, ...autres] = carte.querySelectorAll(':scope > button'),
    cote = document.createElement('div');
  cote.className = 'cote';
  cote.append(...autres);
  [...carte.querySelectorAll('.suite > div')].pop().append(premier, cote);
}
