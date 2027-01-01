/* Tout ce qu'on demande à Firebase : reconnaître le joueur, lire et écrire sa fiche. La bibliothèque n'arrive que si l'on en a besoin. */
import { FICHES, FICHES_LUES, PROJET } from './reglages.js';

const SOURCE = 'https://www.gstatic.com/firebasejs/13.5.1/';

let pret = null;
const outils = () =>
  (pret ||= charge().catch(e => {
    pret = null; // on pourra réessayer
    throw e;
  }));
async function charge() {
  const fichiers = ['app', 'auth', 'firestore-lite'].map(nom => `${SOURCE}firebase-${nom}.js`);
  /* Un import qui échoue reste en échec toute la visite : on s'assure d'abord que les fichiers arrivent. */
  await Promise.all(fichiers.map(f => fetch(f).then(r => r.arrayBuffer())));
  const [{ initializeApp }, A, F] = await Promise.all(fichiers.map(f => import(f)));
  const projet = initializeApp(PROJET),
    auth = A.initializeAuth(projet, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] }),
    base = F.getFirestore(projet);
  await auth.authStateReady();
  return { initializeApp, A, F, auth, fiche: (dossier, id) => F.doc(base, dossier, id) };
}

/* Le joueur déjà reconnu sur cet appareil, ou null. */
export const joueurReconnu = async () => (await outils()).auth.currentUser;

/* Ouvre la session avec le jeton rapporté de chez Google. */
export async function ouvreSession(jeton) {
  const { A, auth } = await outils();
  return (await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(null, jeton))).user;
}
export async function fermeSession() {
  const { A, auth } = await outils();
  await A.signOut(auth);
}

/* Les fiches du joueur : la sienne, et sur staging la vraie aussi. */
export async function lisFiches(id) {
  const { F, fiche } = await outils(),
    lues = await Promise.all(FICHES_LUES.map(dossier => F.getDoc(fiche(dossier, id))));
  return lues.map(l => (l.exists() ? l.data() : null));
}
export async function ecrisFiche(id, contenu) {
  const { F, fiche } = await outils();
  await F.setDoc(fiche(FICHES, id), { ...contenu, maj: F.serverTimestamp() });
}

/* Les boîtes qui passent un jeton d'une fenêtre à l'autre (passage.js). Seul un joueur reconnu peut en poser une : on ouvre donc une session,
   à part et sans rien garder, pour ne pas toucher à celle qui existe peut-être déjà dans ce navigateur. */
export async function poseBoite(nom, contenu, jeton) {
  const { initializeApp, A, F } = await outils(),
    aPart = initializeApp(PROJET, nom);
  await A.signInWithCredential(
    A.initializeAuth(aPart, { persistence: A.inMemoryPersistence }),
    A.GoogleAuthProvider.credential(null, jeton),
  );
  await F.setDoc(F.doc(F.getFirestore(aPart), 'passages', nom), { contenu, depot: F.serverTimestamp() });
}
export async function lisBoite(nom) {
  const { F, fiche } = await outils(),
    boite = await F.getDoc(fiche('passages', nom));
  if (!boite.exists()) return null;
  await F.deleteDoc(boite.ref);
  return boite.data().contenu;
}

/* Efface tout : les fiches, puis le compte. Firebase exige une connexion toute fraîche, d'où le jeton.
   Si l'on a choisi un autre compte chez Google, rien n'est effacé. */
export async function effaceTout(id, jeton) {
  const { A, F, auth, fiche } = await outils(),
    preuve = A.GoogleAuthProvider.credential(null, jeton),
    { user } = auth.currentUser
      ? await A.reauthenticateWithCredential(auth.currentUser, preuve)
      : await A.signInWithCredential(auth, preuve);
  if (user.uid !== id) throw new Error('Un autre compte');
  await Promise.all(['joueurs', 'joueurs-staging'].map(dossier => F.deleteDoc(fiche(dossier, id))));
  await A.deleteUser(user);
}
