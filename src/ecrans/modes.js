/* Le choix du mode : l'histoire, sur les cartes, ou la partie libre. */
import { dessineBloc } from '../affichage/blocs.js';
import { W } from '../affichage/geometrie.js';
import { art } from '../affichage/images.js';
import { app, ctx, peintDans } from '../affichage/toile.js';
import { CADRE_CARTE, CAPITALES } from '../capitales/index.js';
import { etat } from '../etat.js';
import { COULEURS } from '../moteur/index.js';
import { $, dit, vibre } from '../outils/dom.js';
import { borne } from '../outils/maths.js';
import { nombre } from '../outils/textes.js';
import { sauve } from '../sauvegarde/sauvegarde.js';
import { son } from '../sons/sons.js';
import { eclateLogo } from './accueil.js';
import { dessineUnVelo, placeSurPiste } from './capitale/velo.js';
import { fermeDialogue } from './dialogues/dialogue.js';
import { montreEcran } from './navigation.js';

export function ouvreModes() {
  const depuisAccueil = etat.phase === 'accueil';
  $('#modes').classList.toggle('depart', depuisAccueil);
  if (depuisAccueil) {
    eclateLogo();
    son.ouverture();
  }
  etat.partie = etat.voyage = null;
  etat.phase = 'modes';
  fermeDialogue();
  montreEcran();
  remplitModes();
  $('#histoire').focus({ preventScroll: true });
  dit('Choisis un mode de jeu.');
}

/* Les deux affiches, et l'état du mode libre. */
export function remplitModes() {
  const [histoire, libre] = document.querySelectorAll('#modes canvas'),
    l = histoire.clientWidth,
    h = histoire.clientHeight;
  if (!l || !h || !art) return;
  peintDans(histoire, l, h, () => peintHistoire(l, h));
  peintDans(libre, l, h, () => peintLibre(l, h));

  const e = $('#infini .etat'),
    { rec } = sauve.libre,
    enCours = !!sauve.cours?.poses;
  e.hidden = !enCours && !rec;
  e.textContent = enCours ? 'Partie en cours' : `Record ${nombre(rec)}`;
  $('#infini').setAttribute(
    'aria-label',
    'Mode libre' + (enCours ? ', partie en cours' : rec ? `, record ${rec} points` : ''),
  );
}

/* La dernière capitale visitée, et le vélo sur sa piste. */
function peintHistoire(l, h) {
  const c = art.cartes[sauve.ville] ? sauve.ville : 0,
    [ax, ay, troncon, part] = CAPITALES[c].affiche,
    [haut, hauteur] = CADRE_CARTE,
    u = Math.max(l / 4.7, h / 4.9),
    x0 = Math.max(0, ax - l / 2 / u),
    y0 = Math.max(haut, ay - (h * 0.52) / u),
    x = cx => (cx - x0) * u,
    y = cy => (cy - y0) * u;
  ctx.drawImage(art.cartes[c], x(0), y(haut), 8 * u, hauteur * u);
  dessineUnVelo(ctx, placeSurPiste(c, troncon, part), 0.3, art.masques[c], x, y, u);
}

/* Le signe infini, en blocs qui changent de couleur en biais. */
const INFINI = [
  '..xxx....xxx..',
  '.xxxxx..xxxxx.',
  'xx...xxxx...xx',
  'xx....xx....xx',
  'xx...xxxx...xx',
  '.xxxxx..xxxxx.',
  '..xxx....xxx..',
].flatMap((rangee, y) =>
  [...rangee].flatMap((c, x) => {
    if (c === '.') return [];
    const couleur = 'pryygb'[Math.min(5, Math.floor(((x + y * 0.55) / 17.4) * 6))];
    return [[COULEURS.indexOf(couleur) + 1, x - 6.5, y - 3]];
  }),
);
function peintLibre(l, h) {
  const g = ctx.createLinearGradient(0, 0, l, h),
    u = Math.min(l / 15.6, h / 10),
    x = c => l / 2 + c * u,
    y = c => h * 0.45 + c * u;
  g.addColorStop(0, '#7a3ff0');
  g.addColorStop(0.55, '#d93a90');
  g.addColorStop(1, '#ffa35c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l, h);
  for (const [v, cx, cy] of INFINI) dessineBloc(v, x(cx), y(cy), u, 'ombres');
  for (const [v, cx, cy] of [...INFINI].reverse()) dessineBloc(v, x(cx), y(cy), u);
}

/* Un choix impossible tremble et dit pourquoi, juste au-dessus de lui. */
let minuteur = 0;
export function refuse(bouton, pourquoi) {
  son.rate();
  vibre([14, 40, 14]);
  dit(pourquoi);
  rejoue(bouton, 'non');
  const bulle = $('#bulle'),
    cible = (bouton.querySelector('.clos') || bouton).getBoundingClientRect(),
    jeu = app.getBoundingClientRect();
  bulle.textContent = pourquoi;
  bulle.hidden = false;
  const demi = bulle.offsetWidth / 2 + 12;
  bulle.style.left = borne(cible.left - jeu.left + cible.width / 2, demi, W - demi) + 'px';
  bulle.style.top = cible.top - jeu.top - 12 + 'px';
  rejoue(bulle, 'parait');
  clearTimeout(minuteur);
  minuteur = setTimeout(() => (bulle.hidden = true), 2200);
}
/* Relance l'animation d'une classe, même si elle vient de se jouer. */
function rejoue(e, classe) {
  e.classList.remove(classe);
  void e.offsetWidth;
  e.classList.add(classe);
}
