/* Ce que tout le jeu partage. etat : où l'on en est. anim : ce qui est en train de bouger à l'écran. Rien ici n'est sauvegardé (voir sauvegarde/). */

export const etat = {
  /* l'écran affiché : accueil, profil, modes, globe, capitale, decompte, jeu ou fin */
  phase: 'accueil',
  arret: false, // un dialogue est ouvert : tout s'arrête derrière lui
  temps: 0, // secondes depuis l'ouverture de la page
  pas: 0, // secondes depuis l'image précédente

  /* la partie */
  partie: null, // celle que rend le moteur (moteur/partie.js), ou rien
  mot: '', // pourquoi la manche commence : debut, bloque, reprise ou libre
  serie: 0, // casses enchaînées
  sursis: 0, // pièces posées sans ligne depuis la dernière casse
  seconde: -1, // dernière seconde annoncée
  glisse: null, // la pièce sous le doigt
  clavier: null, // la pièce choisie au clavier

  /* la vue globe et les cartes */
  capitale: 0, // rang dans CAPITALES
  lieu: 0, // rang de la localisation dans LOCALISATIONS
  avantLieu: 0, // la précédente, pour le fondu des couleurs
  panneau: false, // le panneau des jeux est ouvert
  camera: null, // au-dessus de la carte : { x, y, u, fy }
  cameraLibre: false, // elle suit le doigt
  voile: null, // le voile lilas des localisations fermées
  voileAvant: null, // le même, avant que la dernière ne s'ouvre
  voyage: null, // entre la vue globe et une carte : { t, s } ; s vaut 1 quand on plonge, -1 quand on remonte
  plonge: null, // vers un jeu : { t, m, n }
  decouvre: false, // première visite : la carte est d'abord toute en couleurs
  patchNeuf: -1, // la localisation qui vient de gagner un meilleur patch

  /* secondes depuis un changement */
  lieuT: 9,
  carteT: 9,
  globeT: 9,
};

export const anim = {
  pose: Array(64).fill(9), // depuis que chaque bloc est posé
  mainsT: 0, // depuis l'arrivée des trois pièces
  annonceT: 9, // du décompte, en chiffres
  bip: -1, // dernier chiffre annoncé
  departT: 9, // depuis « Go ! »
  monteT: 9, // depuis la dernière rangée arrivée par le bas
  decal: 0, // de combien la grille est poussée vers le haut, en pixels
  secousse: 0,
  punch: 0, // la grille grossit d'un coup
  eclair: 0, // l'écran blanchit
  lent: 0, // ralenti de la dernière ligne

  /* en haut de l'écran */
  vuReste: [0, 0], // ce qu'il reste à faire, tel qu'affiché
  chiffreT: [9, 9],
  barre: 1, // longueur affichée de la barre
  barreT: 9,
  bonus: 0, // secondes gagnées ou perdues, affichées près de la barre
  bonusT: 9,

  /* des listes de choses qui bougent, chacune avec son horloge t */
  partants: [], // blocs en train d'éclater
  tombants: [], // blocs qui tombent hors de la grille
  cueillis: [], // objets qui filent vers leur compteur
  cometes: [], // lumières qui filent vers la barre ou le compteur
  mots: [], // « Double ! », « Combo ×3 »
  eclats: [], // copeaux et étincelles
  rayons: [], // traits de lumière des lignes
  faisceaux: [], // ceux des blocs lumière
  traces: [], // ce qui reste un instant à la place d'un bloc
  ondes: [], // les blocs voisins qui s'écartent

  /* mode libre */
  chutes: [], // blocs gris en train de tomber
  vuScore: 0, // score affiché
  scoreT: 9,
  plein: 0, // la barre reste pleine au changement de palier
  geste: 0, // heure du dernier geste

  caleT: 0, // heure du dernier son de cran
  air: 0, // place dans l'air de la localisation
};
