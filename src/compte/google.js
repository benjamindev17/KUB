/* L'aller-retour chez Google. Toute la page y va, puis revient avec un jeton dans l'adresse : ni fenêtre volante ni cadre caché,
   que les navigateurs bloquent, surtout quand le jeu est sur l'écran d'accueil d'un téléphone. */
import { CLIENT_GOOGLE } from './reglages.js';

const TRACE = 'kub-connexion'; // ce qu'on était parti faire, et de quoi reconnaître notre propre demande
const adresse = () => location.origin + location.pathname;

/* pourquoi : jouer, ou effacer son compte (Google confirme alors que c'est bien toi). */
export function versGoogle(pourquoi = 'jouer') {
  const preuve = crypto.randomUUID();
  localStorage.setItem(TRACE, JSON.stringify({ preuve, pourquoi }));
  location.assign(
    'https://accounts.google.com/o/oauth2/v2/auth?' +
      new URLSearchParams({
        client_id: CLIENT_GOOGLE,
        redirect_uri: adresse(),
        response_type: 'token',
        scope: 'openid email profile',
        state: preuve,
        prompt: 'select_account',
      }),
  );
}

/* Au chargement : { jeton, pourquoi } si l'on revient de chez Google, { refus, pourquoi } si l'on a renoncé, sinon rien. */
export function retourDeGoogle() {
  const p = new URLSearchParams(location.hash.slice(1)),
    preuve = p.get('state');
  if (!preuve) return null;
  history.replaceState(null, '', adresse()); // le jeton ne reste ni dans l'adresse ni dans l'historique
  let trace = null;
  try {
    trace = JSON.parse(localStorage.getItem(TRACE));
    localStorage.removeItem(TRACE);
  } catch {}
  if (!trace || trace.preuve !== preuve) return null; // ce n'est pas nous qui l'avons demandé
  const jeton = p.get('access_token');
  return jeton ? { jeton, pourquoi: trace.pourquoi } : { refus: p.get('error') || 'inconnu', pourquoi: trace.pourquoi };
}
