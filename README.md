# OustaGames

Petits jeux à jouer sur téléphone, sous forme de web app installable (PWA).

- **SUTOM** : un jeu de mot à deviner en 6 essais, avec un mot du jour commun à tous et des parties libres.
- **Mot chaud, mot froid** : trouver un mot secret grâce à la proximité de sens des mots proposés, avec 10 énigmes à débloquer.
- **Géographie** : quiz drapeaux, capitales et capitale → pays, par continent.
- **Passe-frontières** : relier deux pays tirés au sort en citant les pays à traverser, sur une carte qui se colore. Défi du jour par zone (Europe, Monde, Afrique, Asie, Amériques) et parties numérotées à partager.
- **Quiz de l'actu** : 10 questions sur l'actualité du jour, avec les sources.
- **Revue de presse** (`revue/`) : une trentaine d'articles du jour résumés par rubrique, avec le lien vers chaque article, les éditions précédentes et le lien vers le quiz du jour. Rédigée chaque matin selon `outils/revue_presse.md`.
- **OustaCards** : quatre jeux de cartes classiques (Solitaire, Spider, FreeCell, Dame de pique contre trois adversaires), avec des cartes dessinées pour le site.
- **Quiz du droit** : 10 questions de droit français, au niveau Citoyen, Juge ou Goat, sur une ou plusieurs matières, avec l'article ou l'arrêt de référence.
- **Code de la route** (`code/`) : révision de l'examen théorique sur ses 10 thèmes, au format de l'examen (situations dessinées vues du conducteur, carrefours vus de dessus, tableau de bord, questions A/B + C/D en tout ou rien), entraînement par thème, examen blanc de 40 questions chronométrées (20 s, 35 pour réussir) et révision des erreurs. Questions originales, rédigées pour le site.
- **Isoloir 2027** (`elections/`) : 15 ou 40 affirmations à glisser (d'accord / pas d'accord) pour savoir de quel candidat à la présidentielle 2027 on est le plus proche, avec classement en direct, hémicycle, carte politique, détail sourcé par candidat et duel entre proches par lien.
- **Palette** (`couleurs/`) : test de personnalité en quatre couleurs (rouge, jaune, vert, bleu), inspiré du modèle de William Marston. 24 situations où l'on choisit la réponse qui nous ressemble le plus et le moins, résultat animé (mélange des couleurs, profil dominant et secondaire, boussole), partage en image et par lien pour se comparer entre proches. Questions et textes originaux dans `couleurs/data.js`.
- **Point à la ligne** (`points/`) : relier des pastilles voisines de même couleur, fermer des boucles pour faire disparaître toute une couleur, casser le givre et briser les pierres. 30 niveaux dessinés pour le site (coups limités, 1 à 3 étoiles) et un défi du jour en 20 coups, le même plateau pour tout le monde. Règles dans `points/moteur.js` (sans DOM), niveaux dans `points/niveaux.js`, nombre de coups réglé par `node outils/test_points.js`.
- **Néfertiti** (`pharaon/`) : jeu de mots façon plateau télé des années 90. Des indices d'un seul mot s'allument sur des écrans cathodiques (50 points au 1er indice, puis 10 de moins à chaque indice). Émission du jour (5 mots puis « l'ascension », pyramide de 10 écrans en 90 secondes), partie libre et mode à deux. Mots et indices écrits pour le site dans `pharaon/mots.js`.
- **Pousse-pièces** (`pousse/`) : la machine à pièces des fêtes foraines. Un poussoir va et vient et pousse un tapis de pièces vers le bord ; on lance ses pièces du bout du doigt pour faire tomber les autres. Physique maison (empilements, pièces qui chevauchent, glissent et basculent du bord), porte bonus à viser, roue des lots, pièces géantes, capsules de trésors à collectionner, missions, niveaux et machine sauvegardée telle quelle. Moteur dans `pousse/physique.js` (sans DOM, testable sous Node), rendu en perspective et sons synthétisés dans `pousse/jeu.js`.

## Jouer

Ouvrir le site dans Safari sur iPhone, puis Partager → « Sur l'écran d'accueil ».
L'app fonctionne ensuite hors connexion. Scores et statistiques restent sur chaque appareil.

## Développer

Aucun outil de build : ce sont des fichiers HTML, CSS et JavaScript statiques.
Pour tester en local : `python3 -m http.server` puis ouvrir http://localhost:8000.

Chaque jeu vit dans son dossier (`mot/`, `sens/`, `geo/`, `frontieres/`, `quiz/`, `droit/`, `code/`, `cartes/`, `elections/`, `couleurs/`, `points/`, `pousse/`) et réutilise `style.css`.
Le menu n'a qu'une entrée « Quiz » (`quiz/`) : son accueil propose Actu (`quiz/#actu`), Droit (`droit/`) ou Code de la route (`code/`).
Pour ajouter un jeu, créer un dossier, l'ajouter au menu dans `index.html` et à la liste `CORE` de `sw.js`.

## Données

- Dictionnaire : [an-array-of-french-words](https://github.com/words/an-array-of-french-words) (MIT).
- Pays et drapeaux : [world-countries](https://github.com/mledoze/countries) (ODbL), capitales traduites en français.
- Frontières terrestres entre pays : [world-countries](https://github.com/mledoze/countries) (ODbL). Contours des pays : [Natural Earth](https://www.naturalearthdata.com/) 1:50m et 1:10m (domaine public).
  `frontieres/data.js` est généré par `outils/build_frontieres.py` (instructions en tête du script) ; les frontières qui n'existent que par une enclave (Ceuta, Melilla, Gibraltar) ou l'outre-mer sont ignorées.
- Proximité de sens : vecteurs de mots fastText d'Explosion (CC0), extraits du modèle spaCy `fr_core_news_md`.
  Les fichiers `sens/vocab.txt` et `sens/data/*.bin` sont générés à l'avance (score de similarité cosinus × 10 000, en entiers 16 bits).

Pour ajouter des mots secrets au jeu de proximité de sens : les ajouter à la fin de `outils/sens_indices.json` puis lancer `outils/build_sens.py` (instructions en tête du script).

Dans `cartes/`, `moteur.js` gère le rendu, le glisser-déposer, l'annulation et la sauvegarde ; chaque jeu (`solitaire.js`, `spider.js`, `freecell.js`, `dame.js`) ne décrit que ses règles.

Isoloir 2027 : positions des candidats d'après les synthèses de [France-Vote](https://www.france-vote.fr) (programmes, votes, déclarations), au 21 novembre 2026. Photos des candidats : [Wikimedia Commons](https://commons.wikimedia.org) (licences libres, chargées depuis Commons ; auteur et licence sur la page de chaque fichier, liée dans le jeu, liste dans `PHOTOS` de `outils/build_elections.py`). `elections/data.js` et la grille à relire `elections/grille.md` sont générés par `outils/build_elections.py` (questions, positions et instructions dans le script ; ne jamais réordonner les questions, les liens de duel en dépendent).

Pour ajouter des questions au quiz du droit : les écrire dans `droit/q/<matière>.js` (format décrit en tête de `droit/themes.js`, bonne réponse en premier), et les ajouter à la fin de la liste du niveau.

Pour ajouter des questions au code de la route : les écrire à la fin de `code/q/<thème>.js` (format décrit en tête de `code/themes.js`, bonne(s) réponse(s) en premier). Les panneaux sont dessinés en SVG dans `code/panneaux.js`. Les questions de situation sont dans `code/s/<thème>.js` (ajoutées à la suite de `Q.<thème>`), leurs scènes sont décrites par des options lues par `code/scenes.js` (documentées en tête du fichier). Pour retirer une question sans décaler les autres, lui ajouter `off: true`.
