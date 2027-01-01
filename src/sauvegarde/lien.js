/* Une progression qui voyage dans un lien : …/#sauvegarde=<code>. Elle s'ajoute à celle du navigateur, qui garde le meilleur des deux.
   Le code est la progression en JSON, comprimée (gzip, qui signale un lien abîmé), puis écrite en base64 avec - et _ à la place de + et /.
   Rien n'est envoyé : ce qui suit le # ne quitte pas l'appareil. Pour en fabriquer un : outils/lien.mjs. */
import { enOctets } from '../outils/base64.js';
import { enregistre, fusionne } from './sauvegarde.js';

export async function reprendDuLien() {
  const code = new URLSearchParams(location.hash.slice(1)).get('sauvegarde');
  if (!code) return;
  history.replaceState(null, '', location.pathname);
  try {
    const texte = new Blob([enOctets(code)]).stream().pipeThrough(new DecompressionStream('gzip'));
    fusionne(await new Response(texte).json());
    enregistre();
  } catch {}
}
