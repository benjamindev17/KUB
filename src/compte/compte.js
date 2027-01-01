/* Le compte du joueur. On se connecte une fois par appareil ; ensuite le jeu s'ouvre même sans réseau.
   La progression vit dans le navigateur, et une copie suit le joueur : à l'ouverture, à la fin de chaque partie et quand on quitte la page,
   on lit la copie, on garde le meilleur des deux, puis on la réécrit. */
import { ouvreAccueil } from '../ecrans/accueil.js';
import { ouvreDialogue, fermeDialogue } from '../ecrans/dialogues/dialogue.js';
import { ouvreModes, refuse } from '../ecrans/modes.js';
import { montreEcran, rafraichitEcran } from '../ecrans/navigation.js';
import { etat } from '../etat.js';
import { $, dit } from '../outils/dom.js';
import { enregistre, fusionne, quandOnPartage, remetAZero, sauve } from '../sauvegarde/sauvegarde.js';
import { ecrisFiche, effaceTout, fermeSession, joueurReconnu, lisFiches, ouvreSession } from './firebase.js';
import { demandeEnCours, oublieLaDemande, retourDeGoogle, versGoogle } from './google.js';
import { depose, releve } from './passage.js';
import { COMPTE_DEMANDE } from './reglages.js';

let joueur = null; // celui de Firebase, une fois reconnu
let perdu = false; // l'appareil se souvient d'un joueur que Firebase ne reconnaît plus
let enChemin = false; // on revient de chez Google, la session s'ouvre

export const peutJouer = () => !COMPTE_DEMANDE || (!!sauve.joueur && !perdu && !enChemin);
export const aUnCompte = () => COMPTE_DEMANDE && peutJouer();

/* ---- l'arrivée ---- */

export function ouvreLeCompte() {
  if (!COMPTE_DEMANDE) return;
  quandOnPartage(synchronise);
  $('#google').addEventListener('click', () => vaChezGoogle('jouer'));
  addEventListener('pageshow', e => e.persisted && occupe(false)); // retour en arrière depuis la page de Google
  addEventListener('online', () => (joueur ? synchronise() : reconnais()));

  const retour = retourDeGoogle();
  if (retour?.secret) plusTard(() => rapporte(retour));
  else if (retour?.jeton) return recoit(retour);
  else if (retour && !sauve.joueur) plusTard(() => refuse($('#google'), 'Connexion annulée.'));
  else guette();
  reconnais();
}
const recoit = ({ pourquoi, jeton }) => (pourquoi === 'effacer' ? efface(jeton) : connecte(jeton));

function vaChezGoogle(pourquoi) {
  occupe(true);
  versGoogle(pourquoi);
  /* Toujours là : depuis l'écran d'accueil d'un iPhone, Google s'ouvre par-dessus le jeu, et le jeton revient par une boîte. */
  setTimeout(() => {
    if (!enChemin) occupe(false);
    guette();
  }, 1500);
}

/* Le jeu regarde si sa boîte est arrivée, tant que la demande court. */
let guet = 0;
async function guette() {
  clearTimeout(guet);
  const demande = demandeEnCours();
  if (!demande) return;
  const jeton = await releve(demande.secret).catch(() => null);
  if (demandeEnCours()?.secret !== demande.secret) return; // on a redemandé entre-temps
  if (!jeton) return (guet = setTimeout(guette, 1500));
  oublieLaDemande();
  recoit({ ...demande, jeton });
}

/* Cette fenêtre-ci n'est pas le jeu : c'est celle que l'iPhone a ouverte pour Google. Elle demande l'accord avant de rendre le jeton,
   pour qu'un lien piégé ne puisse pas ouvrir la session de quelqu'un d'autre. */
function rapporte({ pourquoi, jeton, secret }) {
  const annonce = (titre, suite = '') => ouvreDialogue(`<h2 id="ct">${titre}</h2><p>${suite}</p>`, []),
    rentre = 'Ferme cette fenêtre pour retourner dans KUB.';
  if (!jeton) return annonce('Connexion annulée', rentre);
  const quoi = pourquoi === 'effacer' ? 'supprimer ton compte' : 'se connecter avec ton compte Google',
    accepte = async () => {
      annonce('Un instant…');
      await depose(secret, jeton).then(
        () => annonce('C’est fait', rentre),
        () => annonce('Connexion impossible', 'Ferme cette fenêtre, puis réessaie.'),
      );
    };
  ouvreDialogue(
    `<h2 id="ct">C’est bien toi ?</h2><p>KUB, sur ton écran d’accueil, demande à ${quoi}. Continue seulement si tu viens de le demander.</p>`,
    [
      ['Oui, continuer', accepte],
      ['Non', () => annonce('Connexion annulée', rentre)],
    ],
  );
}

/* Le joueur s'est déjà connecté ici : on le retrouve sans rien lui demander. */
async function reconnais() {
  if (!sauve.joueur) return;
  try {
    joueur = await joueurReconnu();
  } catch {
    return; // sans réseau, on joue avec la progression de l'appareil
  }
  perdu = joueur?.uid !== sauve.joueur;
  if (etat.phase === 'profil') poseLaPhoto();
  if (!perdu) return synchronise();
  joueur = null;
  if (etat.phase === 'accueil') montreEcran();
}

async function connecte(jeton) {
  enChemin = true;
  occupe(true);
  try {
    joueur = await ouvreSession(jeton);
  } catch {
    enChemin = false;
    occupe(false);
    return plusTard(() => refuse($('#google'), 'Connexion impossible. Réessaie.'));
  }
  if (sauve.joueur && sauve.joueur !== joueur.uid) remetAZero(); // un autre joueur : on ne mélange pas
  sauve.joueur = joueur.uid;
  enregistre();
  await synchronise();
  perdu = enChemin = false;
  occupe(false);
  plusTard(() => {
    montreEcran();
    if (etat.phase === 'accueil' && !etat.arret) ouvreModes();
  });
}

/* Dès que l'accueil est affiché : le retour de Google peut être plus rapide que les images. */
let accueilPret = false;
let enAttente = null;
const plusTard = fait => (accueilPret ? fait() : (enAttente = fait));
export function accueilAffiche() {
  accueilPret = true;
  enAttente?.();
  enAttente = null;
}

function occupe(oui) {
  $('#google').disabled = oui;
  $('#google span').textContent = oui ? 'Connexion…' : 'Continuer avec Google';
}

/* ---- la progression ---- */
const CHAMPS = ['rec', 'stat', 'tot', 'libre', 'vu', 'vus'];
const contenu = source => Object.fromEntries(CHAMPS.map(c => [c, source?.[c] ?? {}]));
const trie = o => (o && typeof o === 'object' ? Object.keys(o).sort().map(k => [k, trie(o[k])]) : o); // prettier-ignore
const pareil = (a, b) => JSON.stringify(trie(a)) === JSON.stringify(trie(b));

/* Une seule synchronisation à la fois. Rend vrai si la copie est à jour. */
let enCours = null;
let encore = false;
export function synchronise() {
  if (!joueur) return false;
  encore = true;
  return (enCours ||= (async () => {
    try {
      while (encore) {
        encore = false;
        await echange();
      }
      return true;
    } catch {
      return false; // sans réseau : la prochaine fin de partie réessaiera
    } finally {
      enCours = null;
    }
  })());
}
async function echange() {
  const fiches = await lisFiches(joueur.uid),
    avant = JSON.stringify(contenu(sauve));
  for (const f of fiches) if (f) fusionne(f);
  if (JSON.stringify(contenu(sauve)) !== avant) {
    enregistre();
    rafraichitEcran();
  }
  if (!pareil(contenu(sauve), contenu(fiches.at(-1)))) await ecrisFiche(joueur.uid, contenu(sauve));
}

/* ---- dans le profil ---- */

/* La photo du compte Google, par-dessus la silhouette qui sert tant qu'on ne l'a pas. */
export function poseLaPhoto() {
  const cadre = $('#compte'),
    source = joueur?.photoURL?.replace(/=s\d+-c$/, '=s256-c'),
    deja = cadre.querySelector('.photo');
  if (deja?.src === source) return;
  if (!source) return deja?.remove();
  const photo = new Image();
  photo.className = 'photo';
  photo.alt = '';
  photo.referrerPolicy = 'no-referrer'; // sinon Google refuse parfois la photo
  photo.onload = () => {
    cadre.querySelector('.photo')?.remove();
    cadre.prepend(photo);
  };
  photo.src = source;
}

export function ouvreCompte() {
  const carte = ouvreDialogue(
    '<i class="portrait" aria-hidden="true"></i><h2 id="ct">Connecté avec Google</h2><p class="adresse"></p>',
    [
      ['Fermer', fermeDialogue],
      ['Supprimer mon compte', demandeLaSuppression],
    ],
  );
  carte.querySelector('.portrait').append(...[...$('#compte').children].map(e => e.cloneNode(true)));
  carte.querySelector('.adresse').textContent = joueur?.email || '';
}

export function demandeLaDeconnexion() {
  ouvreDialogue(
    '<h2 id="ct">Te déconnecter ?</h2><p>Ta progression reste sur ton compte. Tu la retrouveras en te reconnectant.</p>',
    [
      ['Rester connecté', fermeDialogue],
      ['Se déconnecter', seDeconnecte],
    ],
  );
}
async function seDeconnecte() {
  ouvreDialogue('<h2 id="ct">Déconnexion…</h2>', [['Fermer', fermeDialogue]]);
  if (!(await synchronise())) return pasDeReseau('Ta dernière partie n’est pas encore enregistrée sur ton compte.');
  try {
    await fermeSession();
  } catch {
    return pasDeReseau('Réessaie dans un instant.');
  }
  oublie();
}
function demandeLaSuppression() {
  ouvreDialogue(
    '<h2 id="ct">Supprimer ton compte ?</h2><p>Tes médailles, tes records et tes statistiques seront effacés pour toujours, sur tous tes appareils. Google va te demander de confirmer que c’est bien toi.</p>',
    [
      ['Garder mon compte', fermeDialogue],
      ['Tout supprimer', () => vaChezGoogle('effacer')],
    ],
  );
}
async function efface(jeton) {
  occupe(true);
  const fait = await effaceTout(sauve.joueur, jeton).then(
    () => true,
    () => false,
  );
  occupe(false);
  plusTard(() => {
    if (fait) oublie();
    else reconnais();
    ouvreDialogue(
      fait
        ? '<h2 id="ct">Compte supprimé</h2><p>Il ne reste rien de ta progression.</p>'
        : '<h2 id="ct">Rien n’a été supprimé</h2><p>Choisis le même compte Google que celui du jeu, puis réessaie.</p>',
      [['Fermer', fermeDialogue]],
    );
  });
}
const pasDeReseau = pourquoi =>
  ouvreDialogue(`<h2 id="ct">Pas de réseau</h2><p>${pourquoi}</p>`, [['Fermer', fermeDialogue]]);

/* L'appareil redevient neuf, prêt pour un autre joueur. */
function oublie() {
  joueur = null;
  remetAZero();
  enregistre();
  ouvreAccueil();
  dit('Tu es déconnecté.');
}
