/* La carte d'une capitale, vue de haut : ses localisations, le vélo, les oiseaux, les nuages. */
import { H, planCarte, W } from '../../affichage/geometrie.js';
import { art } from '../../affichage/images.js';
import { dessineNuages } from '../../affichage/nuages.js';
import { balaie } from '../../affichage/particules.js';
import { ctx } from '../../affichage/toile.js';
import { CADRE_CARTE, CAPITALES, DECORS } from '../../capitales/index.js';
import { anim, etat } from '../../etat.js';
import { LOCALISATIONS } from '../../moteur/index.js';
import { $, calme, dit } from '../../outils/dom.js';
import { adoucit, borne } from '../../outils/maths.js';
import {
  accord,
  capitaleDe,
  capitaleOuverte,
  localisationActuelle,
  localisationOuverte,
  localisationsDe,
  resteAGagner,
} from '../../sauvegarde/progression.js';
import { enregistre, sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { fermeDialogue } from '../dialogues/dialogue.js';
import { montreEcran } from '../navigation.js';
import { cadrage, centre } from './camera.js';
import { jetteVoiles, voileFermees } from './maquettes.js';
import { basculePanneau, creePuces, remplitPanneau } from './panneau.js';
import { placeReperes } from './reperes.js';
import { changeDePiste, dessineVelo, envoieVelo, gareVelo } from './velo.js';

const [HAUT, HAUTEUR] = CADRE_CARTE;

/* ---- les zones à toucher, invisibles, posées sur le sol qui défile ---- */
function creeZones() {
  $('#sol').replaceChildren(
    ...localisationsDe().map(m => {
      const b = document.createElement('button');
      b.dataset.i = m;
      b.setAttribute('aria-label', LOCALISATIONS[m].nom);
      b.addEventListener('focus', () => b.matches(':focus-visible') && centre(m));
      return b;
    }),
  );
}
export function poseZones() {
  const { t } = planCarte,
    px = n => n * t + 'px';
  Object.assign($('#sol').style, { width: px(8), height: px(HAUTEUR) });
  for (const b of $('#sol').children) {
    const [gauche, haut, droite, bas] = DECORS[b.dataset.i].cadre;
    Object.assign(b.style, {
      left: px(gauche),
      top: px(haut - HAUT),
      width: px(droite - gauche),
      height: px(bas - haut),
    });
  }
}

/* Passe d'une capitale à l'autre : ses pages, ses zones à toucher, sa piste. */
let construite = -1;
export function entreCapitale(c) {
  if (c === etat.capitale && c === construite) return;
  etat.capitale = construite = c;
  jetteVoiles();
  changeDePiste(c);
  creeZones();
  creePuces();
  if (capitaleDe(etat.lieu) !== c) etat.lieu = etat.avantLieu = localisationActuelle();
  poseZones();
}

/* Ouvre la carte. m : la localisation dont on ouvre tout de suite les jeux ; nouvelle : celle qui vient de s'ouvrir. */
export function ouvreCapitale(m = -1, nouvelle = -1) {
  if (etat.partie && etat.phase !== 'fin') enregistre();
  balaie();
  etat.partie = null;
  etat.phase = 'capitale';
  etat.glisse = etat.clavier = etat.plonge = etat.camera = null;
  etat.cameraLibre = etat.decouvre = false;
  etat.carteT = 0;
  etat.lieuT = 9;
  anim.tombants = [];
  anim.cueillis = [];
  anim.rayons = [];
  entreCapitale(m >= 0 ? capitaleDe(m) : nouvelle > 0 ? capitaleDe(nouvelle) : etat.capitale);

  const c = etat.capitale,
    { de, nom } = CAPITALES[c];
  if (m < 0) {
    const ouvertes = localisationsDe().filter(localisationOuverte).length,
      vues = sauve.vus[c] ?? (c ? 0 : 1); // la toute première est ouverte dès le début
    if (nouvelle < 0 && ouvertes > vues) nouvelle = de + ouvertes - 1;
    etat.decouvre = c > 0 && !vues && !calme();
    sauve.vus[c] = ouvertes;
    if (ouvertes) sauve.ville = c;
    enregistre();
    etat.lieu = nouvelle > 0 ? nouvelle : localisationActuelle();
  }
  etat.voile = voileFermees();
  etat.voileAvant = nouvelle > 0 && !etat.decouvre ? voileFermees(nouvelle) : null;
  gareVelo(nouvelle > 0 ? Math.max(de, nouvelle - 1) : m >= 0 ? m : etat.lieu);
  fermeDialogue();
  remplitPanneau();
  montreEcran();
  basculePanneau(m >= 0, m >= 0 ? m : etat.lieu);
  if (nouvelle > 0) {
    envoieVelo(nouvelle);
    setTimeout(() => etat.phase === 'capitale' && son.medaille(4), etat.decouvre ? 2700 : 900);
  }
  if (m >= 0) dit(`${LOCALISATIONS[m].nom}. Choisis un jeu.`);
  else if (capitaleOuverte(c)) dit('Carte de la capitale. Choisis une localisation.');
  else dit(`${nom}, ${accord('fermé', CAPITALES[c])}. ${resteAGagner(c)}.`);
}

/* ---- le dessin ---- */

/* La caméra rejoint ce qu'elle doit montrer ; une fois arrivée au-dessus de la carte, elle suit le doigt au pixel près. */
function suitLaCamera(dt) {
  const vise = cadrage();
  if (!etat.camera || calme() || etat.cameraLibre) {
    etat.camera = vise;
    return;
  }
  const cam = etat.camera,
    k = 1 - Math.exp(-dt * 7.5);
  for (const c in vise) cam[c] += (vise[c] - cam[c]) * k;
  if (!etat.panneau && Math.abs(vise.u - cam.u) < 0.15 && Math.hypot(vise.x - cam.x, vise.y - cam.y) < 0.01)
    etat.cameraLibre = true;
}

export function dessineCapitale(dt) {
  suitLaCamera(dt);
  const cam = etat.camera,
    C = CAPITALES[etat.capitale],
    arrivee = calme() ? 1 : adoucit(borne(etat.carteT / 0.6, 0, 1)),
    plongee = etat.plonge ? borne(etat.plonge.t / 0.42, 0, 1) : 0,
    A = (calme() ? 1 : borne(etat.carteT / 0.4, 0, 1)) * (1 - plongee * plongee), // opacité
    plein =
      Math.max(W / 2 / cam.x, W / 2 / (8 - cam.x), cam.fy / (cam.y - HAUT), (H - cam.fy) / (HAUT + HAUTEUR - cam.y)) /
      cam.u, // le plus petit zoom où la carte couvre encore l'écran
    zoom = etat.voyage ? Math.max(Math.min(1, plein), 0.72 + 0.28 * arrivee) : 1.16 - 0.16 * arrivee,
    u = cam.u * zoom * (1 + 1.3 * plongee * plongee),
    x = c => W / 2 + (c - cam.x) * u,
    y = c => cam.fy + (c - cam.y) * u;
  ctx.save();
  dessineCarte(x, y, u, A);
  if (!calme()) dessineReflets(C.reflets, x, y, u, A);
  ctx.globalAlpha = A;
  if (capitaleOuverte(etat.capitale)) dessineVelo(ctx, x, y, u);
  if (!calme()) {
    dessineOiseaux(C.oiseaux, x, y, u, A);
    dessineNuages(CIEL, 0.42 * A * (etat.panneau ? 0.4 : 1), part => x(part * 13 - 3), y, u);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  placeReperes(x, y, A);
}
const CIEL = [
  [0.15, 0.1, 3.0, 0.01],
  [0.62, 4.9, 2.5, 0.014],
  [0.88, 2.6, 2.8, 0.008],
];

function dessineCarte(x, y, u, A) {
  const pose = (image, opacite) => {
      if (!image || opacite <= 0) return;
      ctx.globalAlpha = A * opacite;
      ctx.drawImage(image, x(0), y(HAUT), 8 * u, HAUTEUR * u);
    },
    t = etat.carteT;
  pose(art.cartes[etat.capitale], 1);
  if (etat.decouvre) return pose(etat.voile, borne((t - 2.4) / 1.3, 0, 1)); // première visite : tout en couleurs, puis le voile tombe
  pose(etat.voile, 1);
  if (t < 2.4) pose(etat.voileAvant, borne((2.2 - t) / 1.2, 0, 1)); // celle qui s'ouvre perd son voile
}

/* Des éclats à quatre branches sur l'eau, chacun à son rythme. */
function dessineReflets(reflets, x, y, u, A) {
  reflets.forEach(([cx, cy], i) => {
    const a = Math.max(0, Math.sin(etat.temps * (1.6 + (i % 4) * 0.5) + i * 0.73 * 5)) ** 6;
    if (a < 0.02) return;
    const l = 0.1 * u * a,
      px = x(cx),
      py = y(cy);
    ctx.globalAlpha = a * A;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(px - l, py);
    ctx.quadraticCurveTo(px, py, px, py - l);
    ctx.quadraticCurveTo(px, py, px + l, py);
    ctx.quadraticCurveTo(px, py, px, py + l);
    ctx.quadraticCurveTo(px, py, px - l, py);
    ctx.fill();
  });
}

/* Quatre oiseaux traversent la carte, chacun avec son ombre. */
function dessineOiseaux(ligne, x, y, u, A) {
  for (let i = 0; i < 4; i++) {
    const q = ((etat.temps * 0.045 + i * 0.035) % 1.25) - 0.1,
      px = x(8.6 - 9.2 * q - (i % 2) * 0.3),
      py = y(ligne - 1.1 * Math.sin(q * 3.4) + 0.22 * i),
      aile = Math.sin(etat.temps * 7 + i * 1.7) * 0.035 * u,
      l = 0.085 * u;
    for (const [opacite, couleur, d] of [
      [0.22, '#3a1068', 0.2 * u],
      [0.95, '#fff', 0],
    ]) {
      ctx.globalAlpha = opacite * A;
      ctx.strokeStyle = couleur;
      ctx.lineWidth = Math.max(1.2, 0.028 * u);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - l + d, py - aile + d);
      ctx.quadraticCurveTo(px - l * 0.4 + d, py - 0.05 * u + d, px + d, py + d);
      ctx.quadraticCurveTo(px + l * 0.4 + d, py - 0.05 * u + d, px + l + d, py - aile + d);
      ctx.stroke();
    }
  }
}
