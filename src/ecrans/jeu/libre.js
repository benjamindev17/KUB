/* Le mode libre : une partie sans fin, gardée d'une fois à l'autre. */
import { dessineMotif } from '../../affichage/blocs.js';
import { gy, haut, T, W } from '../../affichage/geometrie.js';
import { chargeCapitale } from '../../affichage/images.js';
import { eclate, gerbe } from '../../affichage/particules.js';
import { vignette } from '../../affichage/toile.js';
import { DECORS } from '../../capitales/index.js';
import { anim, etat } from '../../etat.js';
import { ACIER, bloque, libre, PALIER } from '../../moteur/index.js';
import { calme, dit, teintePage, vibre } from '../../outils/dom.js';
import { adoucit, borne } from '../../outils/maths.js';
import { nombre } from '../../outils/textes.js';
import { enregistre, enregistrePartout, sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { ouvreDialogue, ouvreExplication } from '../dialogues/dialogue.js';
import { ouvreModes } from '../modes.js';
import { butBarre } from './entete.js';
import { lache } from './gestes.js';
import { commenceManche } from './partie.js';

export const COURONNE = ['y.y.y', 'yyyyy', 'yryby'];

/* neuve : on repart de zéro ; sinon, on reprend la partie laissée. */
export function lanceLibre(neuve) {
  if (neuve) rangeLaPartie();
  const { cours } = sauve,
    reprise = !!cours?.libre && !!cours.mains?.length && !bloque(cours);
  etat.plonge = etat.voyage = null;
  etat.partie = sauve.cours = reprise ? cours : libre();
  const G = etat.partie;
  anim.vuReste = [];
  anim.vuScore = G.score;
  commenceManche('libre');
  etat.serie = G.serie;
  anim.plein = 0;
  anim.barre = butBarre();
  etat.lieu = etat.avantLieu = G.m;
  etat.lieuT = 9;
  anim.geste = etat.temps;
  teintePage(DECORS[G.m].ciel[1]);
  enregistre();
  dit(reprise ? `Partie reprise. Score : ${G.score}.` : 'Mode libre. Nouvelle partie.');
  if (!sauve.vu.libre)
    ouvreExplication(
      'libre',
      `<h2 id="ct">Mode libre</h2><p>Pas de chrono. Casse des lignes le plus longtemps possible.</p>
      <p>Toutes les <b>${PALIER} lignes</b>, des blocs gris tombent et ça se complique. La partie s’arrête quand plus rien ne rentre.</p>`,
    );
}

/* Dans s secondes, si la partie est toujours la même. */
function plusTard(s, fait) {
  const G = etat.partie;
  setTimeout(() => etat.partie === G && fait(), s * 1e3);
}
const annonce = (s, retard, d) => anim.mots.push({ s, c: '', x: W / 2, y: gy + 3.9 * T, t: -retard, d });

/* Après chaque pièce : le palier suivant, puis le record s'il vient de tomber. */
export function apresUnePiece(ev) {
  const G = etat.partie;
  anim.geste = etat.temps;
  if (ev.gain) anim.scoreT = 0;
  if (ev.palier) passeLePalier(ev);
  if (G.bat || !sauve.libre.rec || G.score <= sauve.libre.rec) return;

  G.bat = true;
  const retard = ev.palier ? 1.7 : ev.gain ? 0.75 : 0;
  annonce('Record !', retard, 1.1);
  plusTard(retard, () => {
    son.battu();
    vibre([30, 40, 30, 40, 90]);
    for (const i of [-1, 0, 1]) gerbe(W / 2 + i * 1.6 * T, haut.y);
  });
  dit('Record battu.');
}

/* La barre se remplit, le décor change, puis des blocs gris tombent un par un. */
function passeLePalier({ palier, gris }) {
  const { m } = etat.partie,
    retard = calme() ? 0 : 0.62;
  /* les décors de Paris puis de Bretagne ne servent que loin dans la partie */
  if (palier > 8) chargeCapitale(2).catch(() => {});
  if (palier > 14) chargeCapitale(3).catch(() => {});
  anim.plein = retard + 0.25;
  etat.avantLieu = etat.lieu;
  etat.lieu = m;
  etat.lieuT = -retard;
  teintePage(DECORS[m].ciel[1]);
  annonce(`Palier ${palier}`, retard, 1.15);
  plusTard(retard, () => {
    son.etage();
    vibre([20, 40, 50]);
  });
  if (calme()) for (const q of gris) anim.pose[q] = 0;
  else
    anim.chutes = gris.map((q, i) => {
      const t = -(retard + 0.55 + i * 0.075);
      anim.pose[q] = t - 0.5;
      return { q, i, t };
    });
  dit(`Palier ${palier}. ${gris.length} blocs gris tombent.`);
}

/* À chaque image. */
export function avanceLibre(dt) {
  const G = etat.partie;
  anim.plein -= dt;
  anim.scoreT += dt;
  anim.vuScore += (G.score - anim.vuScore) * Math.min(1, dt * 7);
  if (G.score - anim.vuScore < 0.6) anim.vuScore = G.score;
  for (const c of anim.chutes) {
    const avant = c.t;
    c.t += dt;
    if (avant >= 0 || c.t < 0 || !G.g[c.q]) continue;
    anim.pose[c.q] = 0;
    son.gris(c.i);
    vibre(14);
    anim.secousse = Math.max(anim.secousse, 3);
    eclate([c.q], ['#a9aebb', '#747a88', '#fff'], 5, 0.7);
  }
  anim.chutes = anim.chutes.filter(c => c.t < 0);
}

/* Range le score de la partie en cours, et rend l'ancien record. */
function rangeLaPartie() {
  const { cours, libre: L } = sauve,
    avant = L.rec;
  sauve.cours = null;
  if (cours?.libre && cours.poses) {
    L.n++;
    L.rec = Math.max(L.rec, cours.score);
    L.pal = Math.max(L.pal, cours.palier);
    enregistrePartout();
  }
  return avant;
}

export function finitLibre() {
  const G = etat.partie,
    { score } = G;
  etat.phase = 'fin';
  lache();
  etat.clavier = null;
  sauve.cours = G;
  const avant = rangeLaPartie(),
    mieux = score > avant;
  son.bloque();
  vibre([70, 40, 70]);
  anim.secousse = 6;
  anim.mots = [{ s: '', c: 'Plus de place', x: W / 2, y: gy + 3.9 * T, t: 0, d: calme() ? 0.9 : 1.5 }];
  dit(`Plus de place. Partie finie : ${score} points${mieux && avant ? ', nouveau record' : ''}.`);

  /* La grille s'éteint rangée par rangée, du bas vers le haut. */
  const encore = () => etat.partie === G && etat.phase === 'fin',
    eteint = i => {
      if (!encore()) return;
      son.eteint(i);
      for (let q = (7 - i) * 8; q < (8 - i) * 8; q++)
        if (G.g[q]) {
          G.g[q] = ACIER;
          anim.pose[q] = 0;
        }
    };
  for (let i = 0; i < 8; i++) setTimeout(() => eteint(i), calme() ? 0 : 420 + i * 85);
  setTimeout(() => encore() && ouvreBilanLibre(score, avant, mieux), calme() ? 500 : 1650);
}

function ouvreBilanLibre(score, avant, mieux) {
  const fete = mieux && score > 0,
    compte = fete && !calme(),
    carte = ouvreDialogue(
      `<h2 id="ct" class="sr">${fete ? 'Nouveau record' : 'Partie finie'} : ${score} points</h2>
      <div class="podium" aria-hidden="true">${fete ? '<i class="halo"></i>' : ''}</div>
      <p class="total" aria-hidden="true"><span>${compte ? 0 : nombre(score)}</span></p>
      <p class="mention">${fete ? 'Nouveau record' : `Record ${nombre(Math.max(avant, score))}`}</p>`,
      [
        ['Rejouer', () => lanceLibre(true)],
        ['Quitter', ouvreModes],
      ],
    );
  carte.classList.add('bilan', 'libre', fete ? 'fete' : 'simple');
  carte.querySelector('.podium').append(vignette(() => dessineMotif(COURONNE, 15.5)));
  if (compte) compteJusque(score, carte);
}

/* Le score défile jusqu'à sa valeur. */
function compteJusque(score, carte) {
  const chiffres = carte.querySelector('.total span'),
    debut = performance.now();
  let cran = 0;
  const image = t => {
    if (!chiffres.isConnected) return;
    const k = borne((t - debut) / 780, 0, 1),
      ici = Math.floor(k * 14);
    chiffres.textContent = nombre(Math.round(score * adoucit(k)));
    if (ici !== cran) {
      cran = ici;
      son.compte(cran);
    }
    if (k < 1) return requestAnimationFrame(image);
    carte.classList.add('ok');
    son.battu();
    vibre([30, 40, 90]);
  };
  requestAnimationFrame(image);
}
