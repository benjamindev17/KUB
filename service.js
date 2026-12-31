/* Garde le jeu sur l'appareil, pour qu'il s'ouvre aussi sans réseau.
   La page est toujours demandée au réseau d'abord : une mise à jour arrive donc à l'ouverture suivante, comme avant.
   Tout le reste porte sa version dans son adresse (outils/construit.mjs) : ce qui est gardé est forcément juste. */
const ICI = self.registration.scope;
const ESSAI = ICI + 'staging/'; // l'essai a son propre service
const AILLEURS = ['https://www.gstatic.com/firebasejs/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];
const RESERVE = 'kub ' + new URL(ICI).pathname;

const aNous = adresse =>
  (adresse.startsWith(ICI) && !adresse.startsWith(ESSAI)) || AILLEURS.some(debut => adresse.startsWith(debut));

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const { method, mode, url } = e.request;
  if (method === 'GET' && aNous(url)) e.respondWith(mode === 'navigate' ? laPage(url) : leFichier(e.request));
});

async function laPage(url) {
  const reserve = await caches.open(RESERVE);
  try {
    return await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch {
    return (await reserve.match(ICI)) || Response.error();
  }
}
async function leFichier(demande) {
  const reserve = await caches.open(RESERVE);
  return (await reserve.match(demande.url)) || fetch(demande);
}

/* Le jeu est ouvert : il envoie la liste de tout ce qu'il a chargé (src/hors-ligne.js). La page est gardée en dernier,
   une fois que tout ce qu'elle appelle est là ; puis les versions précédentes s'en vont. */
self.addEventListener('message', e => e.waitUntil(garde(e.data.filter(aNous))));
async function garde(adresses) {
  const reserve = await caches.open(RESERVE),
    sansVersion = adresse => adresse.split('?')[0],
    actuelles = new Map(adresses.map(a => [sansVersion(a), a]));
  const prend = async a => (await reserve.match(a)) || reserve.add(a);
  await Promise.all(adresses.map(a => (a.startsWith(ICI) ? prend(a) : prend(a).catch(() => {})))); // une police qui manque n'empêche rien
  await reserve.add(ICI);
  for (const { url } of await reserve.keys())
    if ((actuelles.get(sansVersion(url)) ?? url) !== url) await reserve.delete(url);
}
