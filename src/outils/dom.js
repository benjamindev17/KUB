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

/* Les couleurs derrière le jeu : on les voit autour de l'encoche d'un téléphone, et dans la barre du navigateur. */
export function teintePage(ciel) {
  const { style } = document.documentElement;
  style.setProperty('--ciel-haut', ciel[0]);
  style.setProperty('--ciel-bas', ciel.at(-1));
  style.setProperty('--ciel', `linear-gradient(${ciel.map((couleur, i) => `${couleur} ${26 * i}%`).join()})`);
  $('meta[name=theme-color]').content = ciel[0];
}

export const CADENAS =
  '<svg viewBox="0 0 24 24" class="cadenas" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="3"/></svg>';
