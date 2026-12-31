/* Ce que l'on voit et entend quand des lignes partent. */
import { teintes } from '../../affichage/blocs.js';
import { gx, gy, haut, T, W, X, Y } from '../../affichage/geometrie.js';
import { avanceParticules, eclate, eclot, gerbe } from '../../affichage/particules.js';
import { anim, etat } from '../../etat.js';
import { CHRONO, GAIN, LUMIERE, MOINS, OR, PLUS } from '../../moteur/index.js';
import { calme, dit, vibre } from '../../outils/dom.js';
import { borne } from '../../outils/maths.js';
import { enLignes, nombre } from '../../outils/textes.js';
import { sauve } from '../../sauvegarde/sauvegarde.js';
import { son } from '../../sons/sons.js';
import { butBarre, compteurs } from './entete.js';
import { resteAFaire } from './partie.js';

const rangee = q => q >> 3,
  colonne = q => q % 8,
  moyenne = l => l.reduce((a, b) => a + b, 0) / l.length;

/* ev : ce que le moteur dit de la pièce posée (moteur/partie.js). */
export function montreEffets(ev) {
  if (ev.lignes) montreLignes(ev);
  if (ev.explose.length) montreExplosions(ev);
}

function montreLignes(ev) {
  const G = etat.partie,
    n = ev.lignes,
    tot = sauve.tot,
    aObjets = G.type === 'objets';
  tot.l += n;
  tot.o += ev.objets.length;
  tot.m = Math.max(tot.m, n);
  const quand = casseLignes(ev),
    aLInstant = q => (quand.get(q) || 0) * (anim.lent > 0 ? 2 : 1); // pour les sons : au ralenti, tout vient deux fois plus tard

  vibre(n > 1 ? [25, 30, 25, 30, 60] : [18, 24, 34]);
  anim.secousse = n > 1 ? 2 + 2.2 * n : 1.6;
  anim.punch = calme() ? 0 : 0.006 + 0.009 * n;
  anim.eclair = n > 1 && !calme() ? Math.min(0.26, 0.09 * n) : 0;
  anim.bonus = tempsRendu(ev);
  anim.bonusT = G.libre ? 9 : aObjets && !calme() ? -0.5 : 0;
  if (aObjets) cueille(ev.objets, quand);

  if (ev.degel.length) {
    son.glace();
    eclate(ev.degel, ['#e8fbff', '#9fe2ff', '#fff'], 9);
  }
  if (ev.chronos.length) {
    son.chrono();
    eclate(ev.chronos, ['#ffb02e', '#fff'], 8);
  }
  if (ev.dores.length) {
    son.dore(aLInstant(ev.dores[0]));
    eclate(ev.dores, ['#ffd84a', '#ffb300', '#fff'], 12, 1.2);
  }
  if (ev.lumieres.length) {
    const cases = ev.lumieres.map(([q]) => q);
    son.lumiere(aLInstant(cases[0]), ev.eclats.length);
    eclate(cases, ['#fff', '#fff6c8', '#ffe27a'], 10, 1.1);
    if (ev.eclats.length > 3) vibre([18, 24, 34, 20, 60]);
  }
  const reste = resteAFaire(G, G.reste);
  dit(
    G.libre
      ? `${enLignes(n)}, plus ${ev.gain} points. Score : ${G.score}.`
      : `${enLignes(n)}. ${reste ? 'Reste : ' + reste : 'But atteint'}.`,
  );
}
const tempsRendu = ev => ev.lignes * GAIN + ev.chronos.length * PLUS;

function montreExplosions(ev) {
  anim.bonus = tempsRendu(ev) - ev.explose.length * MOINS;
  anim.bonusT = 0;
  anim.secousse = 15;
  son.boum();
  vibre([90, 40, 120]);
  eclate(ev.explose, ['#ff8a2e', '#ffe27a', '#ff2456', '#3a1068'], 26, 1.7);
  for (const q of ev.explose) {
    anim.pose[q] = 0;
    anim.rayons.push({ p: Y(q), t: 0 }, { p: X(q), v: 1, t: 0 });
  }
  dit(`Une bombe explose : ${MOINS} secondes perdues.`);
}

/* Les objets ramassés filent vers leur compteur. */
function cueille(objets, quand) {
  const places = compteurs();
  objets.forEach(([q, quoi], i) => {
    const la = places.find(c => c.quoi === quoi);
    if (la)
      anim.cueillis.push({
        quoi,
        i,
        x: X(q),
        y: Y(q) + 0.14 * T,
        x1: la.x,
        y1: la.y,
        t: -Math.max(quand.get(q) || 0, i * 0.07),
        d: calme() ? 0.01 : 0.55,
      });
  });
}

/* Des lignes partent. Leurs blocs éclatent l'un après l'autre en s'éloignant de la pièce posée, la grille ondule, et une lumière file vers
   le compteur. Rend l'instant où chaque case éclate. v vaut 1 pour une colonne, 0 pour une rangée ; i est son rang. */
function casseLignes(ev) {
  const { croix } = ev.pl,
    bouge = calme() ? 0 : 1,
    quand = new Map(),
    rang = l => croix.findIndex(x => x.v === l.v && x.i === l.i), // dans les lignes ajoutées par des blocs dorés ; -1 pour les autres
    lignes = [...ev.pl.r.map(i => ({ i, v: 0 })), ...ev.pl.c.map(i => ({ i, v: 1 }))].sort((a, b) => rang(a) - rang(b));

  for (const l of lignes) {
    const dore = croix[rang(l)], // le bloc doré d'où part cette ligne, s'il y en a un
      place = q => (l.v ? rangee(q) : colonne(q)), // la place d'une case le long de la ligne
      dedans = q => (l.v ? colonne(q) : rangee(q)) === l.i,
      posees = dore ? [place(dore.q)] : ev.poses.filter(dedans).map(place),
      departs = posees.length ? posees : [3, 4],
      retard = dore ? (quand.get(dore.q) || 0) + 0.05 * bouge : 0,
      milieu = moyenne(departs);
    for (let k = 0; k < 8; k++) {
      const q = l.v ? k * 8 + l.i : l.i * 8 + k,
        d = retard + (0.045 + 0.034 * Math.min(...departs.map(x => Math.abs(x - k)))) * bouge;
      if (!(quand.get(q) <= d)) quand.set(q, d);
    }
    anim.rayons.push({
      p: (l.v ? gx : gy) + (l.i + 0.5) * T,
      c: (l.v ? gy : gx) + (milieu + 0.5) * T,
      v: l.v,
      t: -retard,
      or: !!dore,
    });
    if (bouge) anim.ondes.push({ i: l.i, v: l.v, f: 0.085 + 0.02 * Math.min(3, ev.lignes), t: -0.05 - retard });
  }
  faitPartir(ev, quand, tireFaisceaux(ev, quand, bouge));
  son.lignes(ev.lignes, etat.serie, instants(quand));
  if (bouge) envoieCometes(lignes, ev.lignes, Math.max(...quand.values()));
  else if (etat.partie.type === 'lignes') {
    anim.vuReste[0] = etat.partie.reste[0];
    anim.chiffreT[0] = 0;
  }
  ecritMots(ev, quand);
  return quand;
}

/* Un bloc lumière tire un trait vers chaque bloc de sa couleur, le plus proche d'abord. Rend l'instant où chacun éclate. */
function tireFaisceaux(ev, quand, bouge) {
  const loin = new Map();
  for (const [q, source] of ev.eclats) {
    const depart = quand.get(source) || 0,
      d = 0.09 + 0.032 * Math.hypot(colonne(q) - colonne(source), rangee(q) - rangee(source)),
      [, v] = ev.partis.find(p => p[0] === q);
    loin.set(q, (depart + d) * bouge);
    if (bouge) anim.faisceaux.push({ x: X(source), y: Y(source), x1: X(q), y1: Y(q), c: teintes(v)[0], t: -depart, d });
  }
  return loin;
}

function faitPartir(ev, quand, loin) {
  const lumieres = ev.lumieres.map(([q]) => q),
    effet = q => (ev.chronos.includes(q) ? CHRONO : ev.dores.includes(q) ? OR : lumieres.includes(q) ? LUMIERE : 0);
  for (const [q, v] of ev.partis)
    anim.partants.push({ q, v, e: effet(q), force: ev.lignes, t: -(quand.get(q) ?? loin.get(q) ?? 0) });
}

/* Pour le son : chaque instant où des blocs éclatent, et de quel côté, de -1 à 1. */
function instants(quand) {
  const pas = anim.lent > 0 ? 2 : 1,
    tous = [...new Set(quand.values())].sort((a, b) => a - b);
  return tous.map(d => {
    const cases = [...quand].filter(([, t]) => t === d).map(([q]) => q);
    return [d * pas, borne((moyenne(cases.map(colonne)) - 3.5) / 5, -0.7, 0.7)];
  });
}

/* Une lumière par ligne file vers le nombre de lignes ; quand le but est ailleurs, une seule va vers la barre. */
function envoieCometes(lignes, cassees, fin) {
  const G = etat.partie,
    versBarre = G.type !== 'lignes',
    combien = G.libre ? cassees : versBarre ? 1 : Math.min(anim.vuReste[0] - anim.cometes.length, cassees),
    x1 = versBarre ? gx + 8 * T * borne(butBarre(), 0.06, 0.97) : W / 2,
    y1 = versBarre ? gy - 0.19 * T : haut.y;
  lignes.slice(0, combien).forEach((l, i) => {
    const x = l.v ? gx + (l.i + 0.5) * T : gx + 4 * T,
      y = l.v ? gy + 4 * T : gy + (l.i + 0.5) * T,
      cote = (i % 2 ? -1 : 1) * (x < W / 2 ? -1 : 1);
    anim.cometes.push({
      x,
      y,
      x1,
      y1,
      cx: (x + x1) / 2 + cote * 2.1 * T, // son virage
      cy: (y + y1) / 2 + 0.5 * T,
      i,
      versBarre,
      t: -(fin * 0.55 + i * 0.09),
      d: 0.46,
    });
  });
}

/* « Double ! » et « Combo ×2 », ou les points gagnés en mode libre, au milieu des blocs qui partent. */
function ecritMots(ev, quand) {
  const multiple = ['', '', 'Double !', 'Triple !', 'Quadruple !'][Math.min(4, ev.lignes)],
    combo = etat.serie > 1 ? `Combo ×${etat.serie}` : '',
    [s, c] = etat.partie.libre
      ? ['+' + nombre(ev.gain), ev.net ? 'Grille vide !' : combo || multiple]
      : [multiple, combo];
  if (!s && !c) return;
  const cases = ev.partis.length ? ev.partis.map(p => p[0]) : [...quand.keys()];
  anim.mots = [
    {
      s,
      c,
      x: borne(moyenne(cases.map(X)), gx + 3 * T, gx + 5 * T),
      y: borne(moyenne(cases.map(Y)), gy + 1.1 * T, gy + 6.6 * T),
      t: 0,
    },
  ];
}

/* À chaque image. */
export function avanceAnimations(dt) {
  const ralenti = anim.lent > 0 ? dt * 0.5 : dt;
  anim.lent -= dt;
  anim.monteT += dt;
  anim.mainsT += dt;
  anim.barreT += dt;
  anim.chiffreT[0] += dt;
  anim.chiffreT[1] += dt;
  for (let q = 0; q < 64; q++) anim.pose[q] += dt;
  anim.secousse *= Math.exp(-dt * 11);
  anim.punch *= Math.exp(-dt * 10);
  anim.eclair *= Math.exp(-dt * 13);

  for (const p of anim.partants) {
    const avant = p.t;
    p.t += ralenti;
    if (avant >= 0 || p.t < 0) continue;
    anim.traces.push({ q: p.q, c: teintes(p.v)[0], t: 0 });
    eclot(p.q, p.v, p.force);
  }
  anim.partants = anim.partants.filter(p => p.t < 0.14);

  for (const c of anim.cometes) {
    c.t += ralenti;
    if (c.t < c.d) continue;
    if (c.versBarre) anim.barreT = 0;
    else compteUn(0);
    son.arrivee(c.i);
    vibre(8);
    gerbe(c.x1, c.y1);
  }
  anim.cometes = anim.cometes.filter(c => c.t < c.d);

  for (const m of anim.mots) m.t += dt;
  anim.mots = anim.mots.filter(m => m.t < (m.d || 0.8));
  avanceParticules(dt, ralenti);

  for (const c of anim.cueillis) {
    c.t += ralenti;
    if (c.t < c.d) continue;
    compteUn(c.quoi);
    son.objet(c.i);
  }
  anim.cueillis = anim.cueillis.filter(c => c.t < c.d);

  if (etat.glisse) etat.glisse.t += (T - etat.glisse.t) * Math.min(1, dt * 28); // la pièce prise grandit
}
/* Un de moins à faire, en haut de l'écran. */
function compteUn(i) {
  anim.vuReste[i] = Math.max(0, anim.vuReste[i] - 1);
  anim.chiffreT[i] = 0;
}
