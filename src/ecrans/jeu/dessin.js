/* L'écran de jeu : la grille, les trois pièces, et tout ce qui vole au-dessus. */
import { dessineBloc, dessineObjet, dessinePiece, plateauDe, RELIEF, teintes } from '../../affichage/blocs.js';
import { dessineComete, dessineDebris, dessineMot, dessinePartant, eclaire, houle } from '../../affichage/effets.js';
import { bas, gx, gy, H, placeX, T, W, X, Y } from '../../affichage/geometrie.js';
import { PX } from '../../affichage/images.js';
import { contour, ctx } from '../../affichage/toile.js';
import { anim, etat } from '../../etat.js';
import { ACIER, apercu, cases, FORMES, grimpe, POUSSE, rangs, tient } from '../../moteur/index.js';
import { calme } from '../../outils/dom.js';
import { adoucit, borne, hasard } from '../../outils/maths.js';
import { dessineBarre, dessineEntete } from './entete.js';
import { cible } from './gestes.js';

export const CHIFFRES = 3; // 3, 2, 1 avant chaque manche et après une pause
export const DUREE_CHIFFRE = 0.8; // secondes par chiffre

export function dessineJeu() {
  trembleEtGrossit();
  dessineEntete();
  dessinePlateau();
  dessineBarre();
  dessineGrille();
  if (etat.phase !== 'fin' || etat.partie.libre) dessineMains();
  dessineDebris();
  if (etat.phase === 'decompte') dessineDecompte();
  else if (etat.phase === 'jeu' && anim.departT < 0.45) dessineDepart();
  anim.cueillis.forEach(dessineCueilli);
  if (anim.eclair > 0.01) {
    ctx.fillStyle = `rgba(255,250,235,${anim.eclair})`;
    ctx.fillRect(-9, -9, W + 18, H + 18);
  }
  anim.cometes.forEach(dessineComete);
  anim.mots.forEach(dessineMot);
  if (etat.glisse)
    dessinePiece(etat.partie.mains[etat.glisse.i], etat.glisse.px, etat.glisse.py, etat.glisse.t, 1, true);
}

function trembleEtGrossit() {
  if (calme()) return;
  const { secousse: s, punch } = anim;
  if (s > 0.3) ctx.translate(hasard(-s, s), hasard(-s, s));
  if (punch > 0.0008) {
    ctx.translate(W / 2, gy + 4 * T);
    ctx.scale(1 + punch, 1 + punch);
    ctx.translate(-W / 2, -gy - 4 * T);
  }
}

/* En mode libre, le plateau d'un palier se fond dans le suivant. */
function dessinePlateau() {
  const pose = image => ctx.drawImage(image, 0, 0.15 * PX, 8 * PX, 8.6 * PX, gx, gy - 0.25 * T, 8 * T, 8.6 * T),
    part = etat.partie.libre && !calme() ? borne(etat.lieuT / 0.35, 0, 1) : 1;
  if (part < 1) pose(plateauDe(etat.avantLieu));
  ctx.globalAlpha = part;
  pose(plateauDe(etat.partie.m));
  ctx.globalAlpha = 1;
}

/* De combien la grille est poussée vers le haut : elle monte d'un coup, et frémit juste avant. */
function poussee() {
  const G = etat.partie,
    joue = etat.phase === 'jeu' || (etat.phase === 'decompte' && etat.mot === 'reprise'),
    avant = (G.monte + 1) * POUSSE - G.ms / 1e3;
  if (!grimpe(G) || calme()) return 0;
  if (anim.monteT < 0.26) return -0.76 * T * (1 - adoucit(anim.monteT / 0.26));
  return joue && avant < 2.5 ? 0.24 * T * adoucit(borne(1 - avant / 2.5, 0, 1)) : 0;
}

function dessineGrille() {
  const G = etat.partie,
    monte = grimpe(G),
    vise = cible();
  anim.decal = poussee();
  if (vise) dessineCible(vise);
  if (monte) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx - 2, gy - 0.5 * T, 8 * T + 4, 8.5 * T);
    ctx.clip();
    ctx.translate(0, -anim.decal);
    if (anim.decal > 0.5) for (let c = 7; c >= 0; c--) if (G.suite[c]) dessineBloc(G.suite[c], X(c), gy + 8.5 * T, T); // la rangée qui pointe
  }
  dessineTraces();
  dessineBlocs(vise);
  if (monte) ctx.restore();
  for (const { q, t } of anim.chutes) {
    const k = 1 + t / 0.24; // un bloc gris tombe du haut de l'écran
    if (k > 0 && G.g[q]) dessineBloc(ACIER, X(q), Y(q) - (1 - k * k) * (Y(q) + T), T);
  }
}

/* L'ombre de la pièce, là où elle se poserait ; rouge si elle n'y rentre pas (au clavier seulement). */
function dessineCible({ i, r, c, ok = true }) {
  const piece = etat.partie.mains[i],
    [clair, vif] = ok ? teintes(piece.k) : ['#ff4d4d', '#ff4d4d'];
  for (const [y, x] of cases(piece)) {
    ctx.globalAlpha = ok ? 0.42 : 0.25;
    ctx.fillStyle = clair;
    ctx.beginPath();
    ctx.roundRect(gx + (c + x + 0.06) * T, gy + (r + y + 0.06) * T - anim.decal, 0.88 * T, 0.88 * T, 0.09 * T);
    ctx.fill();
    ctx.globalAlpha = ok ? 0.9 : 0.5;
    ctx.strokeStyle = vif;
    ctx.lineWidth = Math.max(1.5, 0.035 * T);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/* Ce qui reste un instant à la place d'un bloc parti. */
function dessineTraces() {
  for (const { q, c, t } of anim.traces) {
    ctx.globalAlpha = 0.5 * (1 - t / 0.42) ** 2;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(X(q) - 0.47 * T, Y(q) - 0.47 * T, 0.94 * T, 0.94 * T, 0.08 * T);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/* Toutes les ombres d'abord, puis les blocs, du bas vers le haut : chacun recouvre l'épaisseur du suivant. */
function dessineBlocs(vise) {
  const { g, e, mains } = etat.partie,
    pose = q => g[q] && anim.pose[q] >= 0,
    partants = [];
  for (const p of anim.partants) if (p.t < 0.14 && !g[p.q]) partants[p.q] = p;
  for (let q = 0; q < 64; q++)
    if (pose(q)) {
      const [x, y] = houle(q);
      dessineBloc(g[q], X(q) + x, Y(q) + y, T, 'ombres');
    } else if (partants[q]?.t < 0) dessineBloc(partants[q].v, X(q), Y(q), T, 'ombres');

  const part = vise && vise.ok !== false && apercu(etat.partie, mains[vise.i], vise.r, vise.c),
    vaPartir = q => part && (part.r.includes(q >> 3) || part.c.includes(q % 8) || part.l?.includes(q));
  for (let q = 63; q >= 0; q--) {
    if (partants[q]) dessinePartant(partants[q]);
    if (partants[q] || !pose(q)) continue;
    const t = anim.pose[q],
      z = t < 0.16 && !calme() ? 1 + 0.16 * (1 - t / 0.16) ** 2 : 1,
      [x, y] = houle(q);
    dessineBloc(g[q], X(q) + x, Y(q) + y, T * z, 'corps', 1, e[q]);
    if (t < 0.3) eclaire(q, 0.55 * (1 - t / 0.3));
    if (vaPartir(q)) eclaire(q, 0.3 + 0.14 * Math.sin(etat.temps * 14));
  }
}

/* Les trois pièces du bas. Celle qui ne rentre plus nulle part pâlit. */
function dessineMains() {
  const o = rangs(etat.partie.g);
  etat.partie.mains.forEach((piece, i) => {
    const z = calme() ? 1 : adoucit(borne((anim.mainsT - i * 0.05) / 0.24, 0, 1));
    if (!piece || etat.glisse?.i === i || z <= 0) return;
    const f = FORMES[piece.f],
      t = bas.t * (0.7 + 0.3 * z),
      x = placeX(i) - ((f.w - 1) * t) / 2,
      y = bas.y - ((f.h - 1) * t) / 2 - RELIEF * t * 0.5;
    dessinePiece(piece, x, y, t, (tient(o, f) ? 1 : 0.28) * z);
    if (etat.clavier?.i === i) {
      ctx.strokeStyle = '#f3f4f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(placeX(i) - T * 0.5, bas.y + bas.t * 1.8);
      ctx.lineTo(placeX(i) + T * 0.5, bas.y + bas.t * 1.8);
      ctx.stroke();
    }
  });
}

/* 3, 2, 1 : on voit la grille et les pièces, mais rien ne bouge et le temps ne tourne pas. */
function dessineDecompte() {
  const u = anim.annonceT % 1,
    k = calme() ? 1 : adoucit(borne(u / 0.2, 0, 1)),
    opacite = calme() ? 1 : Math.min(k, borne((1 - u) / 0.16, 0, 1)),
    voile = borne(anim.annonceT / 0.15, 0, 1),
    ecrit = (mot, y, taille, couleur = '#fff') => contour(mot, W / 2, gy + y * T, taille * T, couleur, voile);
  ctx.fillStyle = `rgba(40,10,84,${0.36 * voile})`;
  ctx.fillRect(gx, gy, 8 * T, 8 * T);
  if (etat.mot === 'debut') ecrit(`Jeu ${etat.partie.n + 1}`, 1.35, 0.8);
  if (etat.mot === 'bloque') {
    ecrit('Bloqué', 1.15, 0.84, '#ffe27a');
    ecrit('On repart à zéro', 2.05, 0.42);
  }
  const chiffre = Math.max(1, CHIFFRES - Math.floor(anim.annonceT));
  contour(String(chiffre), W / 2, gy + 4.4 * T, 3.1 * T * (1.55 - 0.55 * k), '#fff', opacite);
}
function dessineDepart() {
  const grossit = calme() ? 1 : 1 + anim.departT;
  contour('Go !', W / 2, gy + 4.4 * T, 1.7 * T * grossit, '#ffe27a', 1 - anim.departT / 0.45);
}

/* Un objet ramassé file vers son compteur en décrivant un arc. */
function dessineCueilli(c) {
  if (c.t <= 0) return;
  const k = borne(c.t / c.d, 0, 1),
    e = k * k * (3 - 2 * k),
    arc = Math.sin(Math.PI * k);
  dessineObjet(
    c.quoi,
    c.x + (c.x1 - c.x) * e,
    c.y + (c.y1 - c.y) * e - arc * T * 0.5,
    T * (1.15 + 0.55 * arc - 0.05 * k),
  );
}
