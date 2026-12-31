/* Le dessin de tout ce qui bouge par-dessus la grille (les listes de « anim », dans etat.js). */
import { anim } from '../etat.js';
import { OR } from '../moteur/index.js';
import { calme } from '../outils/dom.js';
import { adoucit, borne } from '../outils/maths.js';
import { dessineBloc, RELIEF } from './blocs.js';
import { gx, gy, T, X, Y } from './geometrie.js';
import { calque, contour, ctx } from './toile.js';

/* Un rond de lumière. couleur : 0 blanc, 1 doré, 2 rose. */
let halos = null;
function halo(x, y, r, opacite, couleur = 0) {
  halos ||= ['255,255,255', '255,214,92', '255,120,200'].map(rvb => {
    const [c, a] = calque(96, 96),
      d = a.createRadialGradient(48, 48, 0, 48, 48, 48);
    d.addColorStop(0, `rgba(${rvb},1)`);
    d.addColorStop(0.22, `rgba(${rvb},.75)`);
    d.addColorStop(0.5, `rgba(${rvb},.22)`);
    d.addColorStop(1, `rgba(${rvb},0)`);
    a.fillStyle = d;
    a.fillRect(0, 0, 96, 96);
    return c;
  });
  ctx.globalAlpha = opacite;
  ctx.drawImage(halos[couleur], x - r, y - r, 2 * r, 2 * r);
}

/* Blanchit le bloc de la case q, qui peut être agrandi z fois. */
export function eclaire(q, opacite, z = 1) {
  if (opacite <= 0.01) return;
  const [dx, dy] = houle(q),
    u = z * T;
  ctx.globalAlpha = opacite;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(X(q) + dx - 0.465 * u, Y(q) + dy - 0.465 * u + RELIEF * u, 0.93 * u, 0.93 * u, 0.09 * u);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/* Un bloc qui part : il blanchit et gonfle, puis éclate. */
export function dessinePartant({ q, v, e, t }) {
  if (t < 0) {
    const a = calme() ? 0 : borne(1 + t / 0.08, 0, 1);
    dessineBloc(v, X(q), Y(q), T * (1 + 0.1 * a), 'corps', 1, e);
    eclaire(q, 0.88 * a, 1 + 0.1 * a);
    return;
  }
  const k = t / 0.14;
  dessineBloc(v, X(q), Y(q), T * (1.1 + 0.3 * k), 'corps', 1 - k, e === OR ? e : -1);
  eclaire(q, 0.88 * (1 - k), 1.1 + 0.3 * k);
}

/* De combien le bloc de la case q s'écarte des lignes qui cassent : la vague passe de proche en proche, puis il revient. */
export function houle(q) {
  let x = 0,
    y = 0;
  for (const o of anim.ondes) {
    const loin = o.v ? (q % 8) - o.i : (q >> 3) - o.i,
      u = (o.t - Math.abs(loin) * 0.03) / 0.26;
    if (!loin || u <= 0 || u >= 1) continue;
    const f = Math.sign(loin) * o.f * T * Math.sin(Math.PI * u) * (1 - 0.1 * Math.abs(loin));
    if (o.v) x += f;
    else y += f;
  }
  return [x, y];
}

/* Une lumière qui file vers le compteur, avec sa traîne. */
export function dessineComete(c) {
  if (c.t <= 0) return;
  const ici = k => {
    const e = k * k * (1.35 - 0.35 * k),
      u = 1 - e;
    return [u * u * c.x + 2 * u * e * c.cx + e * e * c.x1, u * u * c.y + 2 * u * e * c.cy + e * e * c.y1];
  };
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let j = 11; j >= 0; j--) {
    const k = c.t / c.d - j * 0.028,
      z = 1 - j / 12;
    if (k >= 0) halo(...ici(Math.min(1, k)), T * (0.16 + 0.34 * z), 0.75 * z * z, 1);
  }
  halo(...ici(borne(c.t / c.d, 0, 1)), T * 0.34, 1);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/* « Double ! », et « Combo ×2 » en dessous. */
export function dessineMot(m) {
  if (m.t < 0) return;
  const duree = m.d || 0.8,
    k = calme() ? 1 : borne(m.t / 0.17, 0, 1),
    z = k < 1 ? 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 : 1, // il dépasse un peu sa taille, puis s'y pose
    opacite = m.t < duree - 0.28 ? Math.min(1, k * 1.6) : 1 - (m.t - duree + 0.28) / 0.28,
    y = m.y - (calme() ? 0 : 0.55 * T * m.t);
  if (z <= 0.02) return;
  const ecrit = (mot, y, taille, [clair, vif]) => {
    const g = ctx.createLinearGradient(0, y - taille * 0.5, 0, y + taille * 0.5);
    g.addColorStop(0, clair);
    g.addColorStop(1, vif);
    contour(mot, m.x, y, taille, g, opacite);
  };
  if (m.s) ecrit(m.s, y, 0.98 * T * z, ['#fffbe0', '#ffb224']);
  if (m.c) ecrit(m.c, y + (m.s ? 0.86 * T : 0), (m.s ? 0.58 : 0.84) * T * z, ['#ffffff', '#ff8fd0']);
}

/* Le trait de lumière d'une ligne : il part de la pièce et s'affine en filant vers les bords. */
function dessineRayon({ p, c, v, t, or }) {
  if (t < 0) return;
  const e = (0.95 - 0.72 * adoucit(borne(t / 0.42, 0, 1))) * T,
    debut = v ? gy : gx,
    milieu = c ?? debut + 4 * T,
    l = c === undefined ? 8 * T : 8 * T * adoucit(borne(t / 0.26, 0, 1)),
    d0 = Math.max(debut, milieu - l),
    d1 = Math.min(debut + 8 * T, milieu + l),
    g = v ? ctx.createLinearGradient(p - e, 0, p + e, 0) : ctx.createLinearGradient(0, p - e, 0, p + e),
    bord = or ? '#ffc93bcc' : '#fff3c499';
  g.addColorStop(0, '#fff0');
  g.addColorStop(0.38, bord);
  g.addColorStop(0.5, '#fff');
  g.addColorStop(0.62, bord);
  g.addColorStop(1, '#fff0');
  ctx.globalAlpha = (1 - t / 0.42) ** 1.4;
  ctx.fillStyle = g;
  if (v) ctx.fillRect(p - e, d0, 2 * e, d1 - d0);
  else ctx.fillRect(d0, p - e, d1 - d0, 2 * e);
  ctx.globalAlpha = 1;
}

/* Le trait qu'un bloc lumière tire vers un bloc de sa couleur. */
function dessineFaisceau(f) {
  if (f.t < 0) return;
  const tete = borne(f.t / f.d, 0, 1),
    queue = borne((f.t - 0.07) / (f.d + 0.1), 0, 1),
    x = k => f.x + (f.x1 - f.x) * k,
    y = k => f.y + (f.y1 - f.y) * k;
  for (const [l, couleur, opacite] of [
    [0.3, f.c, 0.55],
    [0.1, '#fff', 0.95],
  ]) {
    ctx.globalAlpha = opacite * (1 - 0.6 * queue);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = l * T;
    ctx.beginPath();
    ctx.moveTo(x(queue), y(queue));
    ctx.lineTo(x(tete), y(tete));
    ctx.stroke();
  }
  halo(x(tete), y(tete), 0.42 * T, 0.9 * (1 - queue));
}

function dessineEclat(e) {
  const reste = 1 - e.t / e.d;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.o);
  if (e.h) {
    ctx.globalCompositeOperation = 'lighter';
    halo(0, 0, e.l * (1 + 1.6 * reste), 0.9 * reste, e.h - 1);
  } else {
    ctx.globalAlpha = Math.min(1, reste * 1.6);
    ctx.fillStyle = e.c;
    ctx.beginPath();
    ctx.moveTo(-e.l, -e.l * 0.5);
    ctx.lineTo(e.l, -e.l * 0.2);
    ctx.lineTo(e.l * 0.1, e.l * 0.8);
    ctx.fill();
  }
  ctx.restore();
}

export function dessineDebris() {
  anim.rayons.forEach(dessineRayon);
  if (anim.faisceaux.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    anim.faisceaux.forEach(dessineFaisceau);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  anim.eclats.forEach(dessineEclat);
  for (const b of anim.tombants)
    if (b.t > 0) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.o);
      dessineBloc(b.v, 0, 0, T);
      ctx.restore();
    }
}
