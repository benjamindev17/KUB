/* Les images. L'accueil n'attend que les premières ; la vue globe et les capitales arrivent derrière lui. */
import { CAPITALES } from '../capitales/index.js';
import { EMPREINTES } from '../config.js';

export const PX = 128; // pixels par case dans les images de blocs, d'objets et de plateaux

/* Tout ce qui est chargé, ou null tant que l'accueil n'est pas prêt.
   plateaux, objets : une image par localisation. cartes, masques : une par capitale ; un masque retire ce qui passe devant le vélo.
   globe : null si elle ne viendra pas, et le mode histoire ouvre alors Rotterdam directement. */
export let art = null;

function charge(chemin) {
  const empreinte = EMPREINTES[chemin],
    image = new Image();
  return new Promise((ok, non) => {
    image.onload = () => image.decode().then(ok, ok);
    image.onerror = non;
    image.src =
      new URL(`../../assets/images/${chemin}`, import.meta.url).pathname + (empreinte ? `?v=${empreinte}` : '');
  }).then(() => image);
}

const plateauEtObjets = (C, i) =>
  ['plateau', 'objets'].map(n => charge(`capitales/${C.dossier}/${C.decors[i].image}-${n}.webp`));

export async function chargeAccueil() {
  const C = CAPITALES[0],
    carte = `capitales/${C.dossier}/carte`,
    communes = [
      'logo/logo',
      'logo/cube',
      'blocs/corps',
      'blocs/ombres',
      'blocs/glace',
      'blocs/marques',
      'medailles/medailles',
    ],
    [[logo, cube, corps, ombres, glace, marques, medailles, premiere], lieux] = await Promise.all([
      Promise.all([...communes, carte].map(n => charge(n + '.webp'))),
      Promise.all(C.decors.map((_, i) => Promise.all(plateauEtObjets(C, i)))),
    ]);
  art = {
    logo,
    cube,
    corps,
    ombres,
    glace,
    marques,
    medailles,
    cartes: [premiere],
    masques: [],
    plateaux: lieux.map(([plateau]) => plateau),
    objets: lieux.map(([, objets]) => objets),
  };
}

/* Une image dans art, une seule fois. */
const range = async (nom, chemin) => (art[nom] ??= await charge(chemin));

export async function chargeVelo() {
  const [velo, masque] = await Promise.all([charge('velo.webp'), charge('capitales/rotterdam/masque.webp')]);
  art.velo = velo;
  art.masques[0] = masque;
}
export async function chargeGlobe() {
  try {
    art.globe = await charge('globe/globe.webp');
  } catch {
    art.globe = null;
  }
}
export const chargeVols = () => range('vols', 'globe/vols.webp');

/* La carte, les plateaux et les objets d'une capitale arrivent ensemble, à la première demande. Rotterdam est déjà là. */
const demandes = [Promise.resolve()];
export const chargeCapitale = c =>
  (demandes[c] ||= capitaleEntiere(c).catch(e => {
    demandes[c] = null; // on pourra réessayer
    throw e;
  }));
async function capitaleEntiere(c) {
  const C = CAPITALES[c],
    [carte, masque, , , ...l] = await Promise.all([
      charge(`capitales/${C.dossier}/carte.webp`),
      charge(`capitales/${C.dossier}/masque.webp`).catch(() => null), // sans masque, le vélo ne se montre pas
      range('dore', 'blocs/dore.webp'),
      range('lumiere', 'blocs/lumiere.webp'),
      ...C.decors.flatMap((_, i) => plateauEtObjets(C, i)),
    ]);
  l.forEach((image, i) => (art[i % 2 ? 'objets' : 'plateaux'][C.de + (i >> 1)] = image));
  art.masques[c] = masque;
  art.cartes[c] = carte;
}
