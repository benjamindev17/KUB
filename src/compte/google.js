/* L'aller-retour chez Google. Toute la page y va, puis revient avec un jeton dans l'adresse : ni fenêtre volante ni cadre caché,
   que les navigateurs bloquent. Sur iPhone, depuis l'écran d'accueil, le retour se fait dans une autre fenêtre : voir passage.js. */
import { nouveauSecret } from './passage.js';
import { CLIENT_GOOGLE } from './reglages.js';

const TRACE = 'kub-connexion'; // la demande partie chez Google : { pourquoi, secret, fin }
const DUREE = 10 * 60e3;
const adresse = () => location.origin + location.pathname;

/* pourquoi : jouer, ou effacer son compte (Google confirme alors que c'est bien toi). */
export function versGoogle(pourquoi = 'jouer') {
  const secret = nouveauSecret();
  localStorage.setItem(TRACE, JSON.stringify({ pourquoi, secret, fin: Date.now() + DUREE }));
  location.assign(
    'https://accounts.google.com/o/oauth2/v2/auth?' +
      new URLSearchParams({
        client_id: CLIENT_GOOGLE,
        redirect_uri: adresse(),
        response_type: 'token',
        scope: 'openid email profile',
        state: `${pourquoi}.${secret}`,
        prompt: 'select_account',
      }),
  );
}

/* La demande partie d'ici, tant qu'on attend encore sa réponse. */
export function demandeEnCours() {
  try {
    const demande = JSON.parse(localStorage.getItem(TRACE));
    return demande?.secret && demande.fin > Date.now() ? demande : null;
  } catch {
    return null;
  }
}
export const oublieLaDemande = () => localStorage.removeItem(TRACE);

/* Au chargement : rien, ou { pourquoi, jeton } si l'on revient de chez Google ; le jeton manque si l'on a renoncé.
   Avec un secret en plus, la demande ne vient pas d'ici : le jeu attend dans une autre fenêtre. */
export function retourDeGoogle() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('state')) return null;
  history.replaceState(null, '', adresse()); // le jeton ne reste ni dans l'adresse ni dans l'historique
  const [, pourquoi, secret] = /^(jouer|effacer)\.([\w-]{43})$/.exec(p.get('state')) || [],
    jeton = p.get('access_token');
  if (!secret) return null;
  if (demandeEnCours()?.secret !== secret) return { pourquoi, jeton, secret };
  oublieLaDemande();
  return { pourquoi, jeton };
}
