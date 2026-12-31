/* La page et le téléphone. */
export const $ = s => document.querySelector(s);

/* Vrai si l'appareil demande moins d'animations. */
export const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const vibre = n => {
  try {
    navigator.vibrate?.(n);
  } catch {}
};

/* Annonce une phrase aux lecteurs d'écran. */
export const dit = t => ($('#dit').textContent = t);

/* La couleur derrière la page, visible autour du jeu sur certains téléphones. */
export const teintePage = couleur => document.documentElement.style.setProperty('--fond', couleur);

export const CADENAS =
  '<svg viewBox="0 0 24 24" class="cadenas" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="3"/></svg>';
