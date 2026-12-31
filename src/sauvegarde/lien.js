/* Une progression qui voyage dans un lien : …/#sauvegarde=<code>. Elle s'ajoute à celle du navigateur, qui garde le meilleur des deux.
   Le code est le JSON de la progression en base64, avec - et _ à la place de + et /. Rien n'est envoyé : ce qui suit le # ne quitte pas l'appareil. */
import { $ } from '../outils/dom.js';
import { enregistre, fusionne } from './sauvegarde.js';

export function reprendDuLien() {
  const code = new URLSearchParams(location.hash.slice(1)).get('sauvegarde');
  if (!code) return;
  try {
    fusionne(JSON.parse(atob(code.replace(/-/g, '+').replace(/_/g, '/'))));
    enregistre();
  } catch {}
  /* Sur iPhone, un jeu ajouté à l'écran d'accueil a sa propre mémoire. Sans manifeste, il s'ouvre à l'adresse affichée au moment
     de l'ajout : on y laisse le code, et la progression suit. Ailleurs, l'adresse redevient propre. */
  if ('standalone' in navigator) $('link[rel=manifest]')?.remove();
  else history.replaceState(null, '', location.pathname);
}
