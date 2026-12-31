/* Les localisations fermées, sur la carte : une maquette lilas, pas encore peinte. */
import { art } from '../../affichage/images.js';
import { calque, enLilas } from '../../affichage/toile.js';
import { CADRE_CARTE, DECORS } from '../../capitales/index.js';
import { etat } from '../../etat.js';
import { localisationOuverte, localisationsDe } from '../../sauvegarde/progression.js';

/* Chaque voile est aussi grand que la carte : on ne garde que ceux de la carte affichée. */
const voiles = {};
export function jetteVoiles() {
  for (const cle in voiles) {
    voiles[cle].width = 0; // rend sa mémoire tout de suite
    delete voiles[cle];
  }
}

/* Le voile de la capitale affichée, ou null si tout est ouvert. sauf : une localisation à montrer fermée, juste avant qu'elle ne s'ouvre. */
export function voileFermees(sauf = -1) {
  const fermees = localisationsDe().filter(m => !localisationOuverte(m) || m === sauf),
    cle = etat.capitale + ':' + fermees;
  if (!fermees.length) return null;
  if (voiles[cle]) return voiles[cle];

  const carte = art.cartes[etat.capitale],
    { width: l, height: h } = carte,
    u = l / 8,
    [c, a] = calque(l, h),
    [zones, z] = calque(l, h);
  a.drawImage(carte, 0, 0);
  enLilas(a, l, h);

  /* On ne garde que les zones fermées, avec un bord flou : leur forme est dessinée hors de la toile, seule son ombre s'y pose. */
  z.shadowColor = '#000';
  z.shadowBlur = u * 0.1;
  z.shadowOffsetX = 9000;
  z.beginPath();
  for (const m of fermees) {
    DECORS[m].zone.forEach(([x, y], i) => z[i ? 'lineTo' : 'moveTo'](x * u - 9000, (y - CADRE_CARTE[0]) * u));
    z.closePath();
  }
  z.fill();
  a.globalCompositeOperation = 'destination-in';
  a.drawImage(carte, 0, 0);
  a.drawImage(zones, 0, 0);
  zones.width = 0;

  if (sauf < 0) jetteVoiles();
  return (voiles[cle] = c);
}
