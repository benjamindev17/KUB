/* Garde sur l'appareil tout ce que cette visite a chargé, pour que le jeu s'ouvre aussi sans réseau (voir service.js). */
import { ENVIRONNEMENT } from './config.js';

performance.setResourceTimingBufferSize?.(600); // au-delà de 250 fichiers, les navigateurs arrêtent d'en tenir la liste

export async function gardeSurLAppareil() {
  if (ENVIRONNEMENT === 'local' || !navigator.serviceWorker) return;
  try {
    await navigator.serviceWorker.register('service.js');
    const { active } = await navigator.serviceWorker.ready;
    active.postMessage(performance.getEntriesByType('resource').map(r => r.name));
  } catch {}
}
