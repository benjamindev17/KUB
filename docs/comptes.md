# Les comptes et la progression en ligne

## Ce que vit le joueur

Il touche « Continuer avec Google » une fois par appareil. Ensuite le jeu s'ouvre directement, même sans réseau. Dans le profil, sa photo Google est en haut à droite ; en la touchant, il voit son adresse et peut tout supprimer. « Se déconnecter » est tout en bas de la page.

Sur ton ordinateur (`npm run jeu`), on joue sans compte.

## Ce qui se passe

1. `src/compte/google.js` emmène toute la page chez Google, qui la renvoie avec un jeton. Pas de fenêtre volante : les téléphones les bloquent souvent, surtout quand le jeu est sur l'écran d'accueil.
2. `src/compte/firebase.js` échange ce jeton contre une session Firebase, gardée sur l'appareil.
3. `src/compte/compte.js` tient la progression à jour : à l'ouverture, à la fin de chaque partie et quand on quitte la page, il lit la copie en ligne, garde le meilleur des deux, puis la réécrit. Une médaille ne peut pas se perdre.

### Sur iPhone, depuis l'écran d'accueil

Le jeu a alors sa propre mémoire, séparée de Safari. iOS ouvre Google dans une fenêtre à part, qui a encore une autre mémoire : c'est elle qui reçoit le jeton, et le jeu n'en sait rien. `src/compte/passage.js` fait le pont :

1. avant de partir, le jeu tire un secret au sort ; Google le rend sans y toucher ;
2. la fenêtre de Google demande « C'est bien toi ? », chiffre le jeton avec ce secret et le dépose dans la base, dans `passages` ;
3. le jeu regarde toutes les secondes et demie si sa boîte est arrivée, la prend, l'efface et ouvre la session.

La question n'est pas une politesse : sans elle, un lien piégé pourrait ouvrir la session de quelqu'un d'autre. Conséquence pour le joueur : se connecter dans Safari ne connecte pas l'icône de l'écran d'accueil. Il faut le faire une fois dans chacun.

### Sans réseau

La progression vit d'abord dans le navigateur. Sans réseau, rien ne change pour le joueur, et l'envoi se fait à la prochaine occasion.

## Ce qui est gardé

- Par Firebase Authentication : le nom, l'adresse et la photo du compte Google.
- Dans la base Firestore : une fiche par joueur, avec ses records, ses compteurs et les explications déjà lues. Les fiches du vrai jeu sont dans `joueurs`, celles de l'essai dans `joueurs-staging`.
- Dans `passages`, quelques instants, un jeton chiffré que la base ne peut pas lire.

La base est en Belgique (`europe-west1`). Cet emplacement ne peut plus changer. Les comptes eux-mêmes sont gérés par Google aux États-Unis.

## Les réglages, si l'adresse du jeu change

Le projet s'appelle `tkub-e5cd9`.

- **Google** ne renvoie que vers des adresses connues. Dans la [console Google Cloud](https://console.cloud.google.com/auth/clients?project=tkub-e5cd9), le client « Web client » liste les « URI de redirection autorisés ». Il faut y ajouter la nouvelle adresse exacte, barre oblique finale comprise.
- **Les règles de la base** sont dans `firebase/firestore.rules`. Ce fichier est une copie : après une modification, il faut aussi la publier dans la [console Firebase](https://console.firebase.google.com/project/tkub-e5cd9/firestore/rules). Une nouvelle information dans la fiche demande de changer les règles **avant** le jeu, sinon la base refuse l'écriture.

La clé visible dans `src/compte/reglages.js` n'est pas un secret : toute application web montre la sienne. Ce sont les règles qui protègent les joueurs. Chacun ne peut lire, écrire et effacer que sa propre fiche.
