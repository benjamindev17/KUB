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
import { retourDeGoogle, versGoogle } from './google.js';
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
  $('#google').addEventListener('click', () => {
    occupe(true);
    versGoogle();
  });
  addEventListener('pageshow', e => e.persisted && occupe(false)); // retour en arrière depuis la page de Google
  addEventListener('online', () => (joueur ? synchronise() : reconnais()));

  const retour = retourDeGoogle();
  if (retour?.jeton) return retour.pourquoi === 'effacer' ? efface(retour.jeton) : connecte(retour.jeton);
  if (retour && !sauve.joueur) plusTard(() => refuse($('#google'), 'Connexion annulée.'));
  reconnais();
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

/* ---- la carte « Compte » des options ---- */
export function ouvreCompte() {
  const carte = ouvreDialogue('<h2 id="ct">Compte</h2><p class="adresse"></p>', [
    ['Fermer', fermeDialogue],
    ['Se déconnecter', seDeconnecte],
    ['Supprimer mon compte', demandeLaSuppression],
  ]);
  carte.querySelector('.adresse').textContent = joueur?.email || 'Connecté avec Google';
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
      ['Tout supprimer', () => versGoogle('effacer')],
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
