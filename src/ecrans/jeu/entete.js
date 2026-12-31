/* Au-dessus de la grille : ce qu'il reste à faire, ou le score du mode libre, et la barre de temps. */
import { dessineObjet } from '../../affichage/blocs.js';
import { dpr, gx, gy, haut, T, W } from '../../affichage/geometrie.js';
import { ctx, police, texte } from '../../affichage/toile.js';
import { anim, etat } from '../../etat.js';
import { PALIER, reste, TEMPS } from '../../moteur/index.js';
import { calme } from '../../outils/dom.js';
import { adoucit, borne } from '../../outils/maths.js';
import { nombre, pluriel } from '../../outils/textes.js';
import { sauve } from '../../sauvegarde/sauvegarde.js';

const JAUNE = '#ffe27a',
  ROUGE = '#ff3d5e';

/* Un nombre qui vient de changer bat une fois ; t : depuis le changement. */
const battement = t => (t < 0.3 && !calme() ? 1 + 0.3 * (1 - t / 0.3) ** 2 : 1);

/* La place de chaque objet à ramasser : seulement ceux que le jeu demande. */
export function compteurs() {
  const demandes = [0, 1].filter(i => etat.partie.but[i]);
  return demandes.map((quoi, i) => ({
    quoi,
    x: W / 2 + (i - (demandes.length - 1) / 2) * 1.75 * T,
    y: haut.y - haut.t * 0.16,
  }));
}

/* La longueur que la barre rejoint, de 0 à 1 : le temps qui reste ou, en mode libre, les lignes du palier. */
export function butBarre() {
  const G = etat.partie;
  if (!G) return 1;
  if (!G.libre) return borne(reste(G) / TEMPS, 0, 1);
  return anim.plein > 0 ? 1 : (G.faites % PALIER) / PALIER;
}

export function dessineEntete() {
  if (etat.partie.libre) dessineScore();
  else if (etat.partie.type === 'lignes') dessineLignes();
  else compteurs().forEach(dessineCompteur);
}
const legende = (mot, couleur) => texte(mot, W / 2, haut.y + haut.t * 0.74, Math.max(14, T * 0.29), couleur, 600);

function dessineScore() {
  const { bat } = etat.partie,
    { rec } = sauve.libre,
    couleur = bat ? JAUNE : '#fff',
    score = nombre(Math.round(anim.vuScore)),
    taille = haut.t * 0.94;
  ctx.font = police(taille);
  const serre = Math.min(1, (W - 150) / ctx.measureText(score).width); // les boutons gardent leur place
  texte(score, W / 2, haut.y, taille * serre * battement(anim.scoreT), couleur);
  legende(bat ? 'Nouveau record' : rec ? `Record ${nombre(rec)}` : 'points', couleur);
}

function dessineLignes() {
  const [n] = anim.vuReste;
  texte(String(n), W / 2, haut.y, haut.t * battement(anim.chiffreT[0]));
  legende(pluriel(n, ['ligne', 'lignes']), '#fff');
}

function dessineCompteur({ quoi, x, y }) {
  const n = anim.vuReste[quoi],
    z = battement(anim.chiffreT[quoi]),
    bas = haut.y + haut.t * 0.66;
  dessineObjet(quoi, x, y, 1.34 * T * z);
  if (n) return texte(String(n), x, haut.y + haut.t * 0.68, T * 0.54 * z);
  ctx.strokeStyle = '#fff'; // tous ramassés : une coche
  ctx.lineWidth = T * 0.1;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 0.17 * T, bas);
  ctx.lineTo(x - 0.04 * T, bas + 0.13 * T);
  ctx.lineTo(x + 0.19 * T, bas - 0.13 * T);
  ctx.stroke();
}

/* Sur l'arête du plateau. Les dix dernières secondes, elle passe au rouge et palpite. */
export function dessineBarre() {
  const urgent = !etat.partie.libre && reste(etat.partie) <= 10,
    y = gy - 0.19 * T,
    enfle = anim.barreT < 0.3 && !calme() ? 1 + 1.1 * (1 - anim.barreT / 0.3) ** 2 : 1,
    e = Math.max(6, 0.14 * T) * enfle;
  let couleur = ROUGE;
  if (!urgent) {
    couleur = ctx.createLinearGradient(gx, 0, gx + 8 * T, 0);
    couleur.addColorStop(0, '#fff');
    couleur.addColorStop(1, JAUNE);
  }
  ctx.fillStyle = 'rgba(28,8,66,.62)';
  ctx.fillRect(gx, y - e / 2, 8 * T, e);
  ctx.save();
  ctx.shadowColor = urgent ? ROUGE : '#fff3c4';
  ctx.shadowBlur = 10 * dpr;
  if (urgent && etat.phase === 'jeu' && !calme()) ctx.globalAlpha = 0.72 + 0.28 * Math.sin(etat.temps * 13);
  ctx.fillStyle = couleur;
  ctx.fillRect(gx, y - e / 2, 8 * T * anim.barre, e);
  ctx.restore();
  if (anim.bonusT >= 0 && anim.bonusT < 0.95) dessineBonus(y);
}

/* « +6 s », au bout de la barre. */
function dessineBonus(y) {
  const { bonus, bonusT } = anim,
    monte = calme() ? 0 : adoucit(borne(bonusT / 0.3, 0, 1));
  texte(
    `${bonus > 0 ? '+' : '−'}${Math.abs(bonus)} s`,
    borne(gx + 8 * T * anim.barre, gx + 0.9 * T, gx + 7.1 * T),
    y - 0.42 * T - 0.16 * T * monte,
    (bonus < 0 || bonus > 6 ? 0.44 : 0.36) * T,
    bonus < 0 ? '#ff6b80' : JAUNE,
    800,
    borne((0.95 - bonusT) / 0.3, 0, 1),
  );
}
