/* Le fond de l'écran : le ciel de la localisation affichée, et la lueur du bas. D'une localisation à l'autre, les couleurs se fondent. */
import { DECORS } from '../capitales/index.js';
import { etat } from '../etat.js';
import { calme } from '../outils/dom.js';
import { borne } from '../outils/maths.js';
import { H, W } from './geometrie.js';
import { ctx } from './toile.js';

const ETAPES = [0, 0.26, 0.52, 0.78, 1];
let ciels = DECORS.map(() => ['#a03fc6']);

/* Les dégradés, à la taille de l'écran. */
export function prepareCiels() {
  ciels = DECORS.map(({ ciel, lueur }) => {
    const fond = ctx.createLinearGradient(0, 0, 0, H),
      soleil = ctx.createRadialGradient(W / 2, H * 1.06, 0, W / 2, H * 1.06, Math.max(W * 0.75, H * 0.34));
    ciel.forEach((couleur, i) => fond.addColorStop(ETAPES[i], couleur));
    soleil.addColorStop(0, lueur + '8c');
    soleil.addColorStop(0.35, lueur + '40');
    soleil.addColorStop(1, lueur + '00');
    return [fond, soleil];
  });
}

function peint(couches) {
  for (const couche of couches) {
    ctx.fillStyle = couche;
    ctx.fillRect(0, 0, W, H);
  }
}

export function dessineCiel() {
  const surCarte = etat.phase === 'capitale',
    part = calme() ? 1 : borne(etat.lieuT / 0.35, 0, 1);
  if (part < 1 && (surCarte || etat.partie?.libre)) {
    peint(ciels[etat.avantLieu]);
    ctx.globalAlpha = part;
  }
  peint(ciels[surCarte || etat.partie ? etat.lieu : 0]);
  ctx.globalAlpha = 1;
}
