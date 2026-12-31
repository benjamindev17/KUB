/* Le projet Firebase et l'accès Google du jeu. Rien de secret ici : toute page web montre ces valeurs.
   Ce qui protège les joueurs, ce sont les règles de la base (firebase/firestore.rules) et la liste des adresses où Google accepte de revenir. */
import { ENVIRONNEMENT } from '../config.js';

export const PROJET = {
  apiKey: 'AIzaSyAetVdTY9AKcW6L4ctkF2vexOlqgSkCrTs',
  authDomain: 'tkub-e5cd9.firebaseapp.com',
  projectId: 'tkub-e5cd9',
  storageBucket: 'tkub-e5cd9.firebasestorage.app',
  messagingSenderId: '69065381459',
  appId: '1:69065381459:web:3554e1e65588dca433d8a6',
};
export const CLIENT_GOOGLE = '69065381459-5bv6ukaf0bsunbh1ilrn37kgifd4euo3.apps.googleusercontent.com';

/* Sur ton ordinateur, on joue sans compte. */
export const COMPTE_DEMANDE = ENVIRONNEMENT !== 'local';

/* Une fiche par joueur. Celles de staging sont à part ; elles partent des vraies, qu'elles ne modifient jamais. */
export const FICHES = ENVIRONNEMENT === 'staging' ? 'joueurs-staging' : 'joueurs';
export const FICHES_LUES = [...new Set(['joueurs', FICHES])];
