/* D'une fenêtre à l'autre, sur iPhone. Un jeu ouvert depuis l'écran d'accueil a sa propre mémoire, et Google s'ouvre par-dessus, dans une fenêtre
   qui en a une autre : c'est elle qui reçoit le jeton, et le jeu n'en sait rien. Alors elle le dépose dans la base, dans une boîte fermée à clé,
   et le jeu vient l'y prendre. La clé est un secret que le jeu a tiré au sort avant de partir, et que Google a rendu sans y toucher. */
import { enLettres, enOctets } from '../outils/base64.js';
import { lisBoite, poseBoite } from './firebase.js';

export const nouveauSecret = () => enLettres(crypto.getRandomValues(new Uint8Array(32)));

/* Le secret donne deux choses sans lien visible : le nom de la boîte, que la base voit, et sa clé, qu'elle ne voit jamais. */
async function serrure(secret) {
  const tire = async mot =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${mot}:${secret}`)));
  return {
    nom: enLettres(await tire('nom')),
    cle: await crypto.subtle.importKey('raw', await tire('cle'), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
}

/* Dans la fenêtre de Google. */
export async function depose(secret, jeton) {
  const { nom, cle } = await serrure(secret),
    iv = crypto.getRandomValues(new Uint8Array(12)),
    ferme = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(jeton));
  await poseBoite(nom, enLettres(iv) + '.' + enLettres(new Uint8Array(ferme)), jeton);
}

/* Dans le jeu : le jeton, ou null s'il n'est pas encore là. Une boîte ne sert qu'une fois. */
export async function releve(secret) {
  const { nom, cle } = await serrure(secret),
    contenu = await lisBoite(nom);
  if (!contenu) return null;
  const [iv, ferme] = contenu.split('.').map(enOctets);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cle, ferme));
}
