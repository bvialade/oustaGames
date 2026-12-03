// Niveaux de Point à la ligne (dessinés pour le site).
// plan : '.' case, ' ' trou, '*' givre, '#' givre épais (2 couches), 'o' caillou.
// buts : nombre de pastilles à retirer par couleur (0 orange ▲, 1 bleu ■, 2 jaune ◎, 3 ciel ◆, 4 perle ★),
//        givre : couches à casser, r : cailloux à briser ('tout' = tous ceux du plan).
// coups : réglés avec outils/test_points.js (un joueur automatique joue chaque niveau quelques centaines de fois).
const NIVEAUX = [
  // 1 à 5 : apprendre à relier, puis à fermer une boucle.
  { nom: 'Premiers traits', couleurs: 3, coups: 11, buts: { 0: 12, 1: 12 },
    plan: ['......', '......', '......', '......', '......', '......'] },
  { nom: 'Trois couleurs', couleurs: 3, coups: 13, buts: { 0: 20, 1: 20, 2: 20 },
    plan: ['......', '......', '......', '......', '......', '......'] },
  { nom: 'La boucle', couleurs: 4, coups: 26, buts: { 2: 20, 3: 20 },
    plan: ['......', '......', '......', '......', '......', '......'] },
  { nom: 'Losange', couleurs: 4, coups: 26, buts: { 0: 15, 1: 15, 3: 15 },
    plan: ['  ..  ', ' .... ', '......', '......', ' .... ', '  ..  '] },
  { nom: 'Grand plateau', couleurs: 4, coups: 32, buts: { 0: 30, 1: 30, 2: 30, 3: 30 },
    plan: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'] },

  // 6 à 10 : le givre.
  { nom: 'Premières gelées', couleurs: 4, coups: 14, buts: { givre: 'tout', 1: 12 },
    plan: ['......', '......', '..**..', '..**..', '......', '......'] },
  { nom: 'Lac gelé', couleurs: 4, coups: 22, buts: { givre: 'tout', 0: 20 },
    plan: ['......', '.****.', '.*..*.', '.*..*.', '.****.', '......'] },
  { nom: 'Fenêtres', couleurs: 4, coups: 33, buts: { givre: 'tout' },
    plan: ['**..**', '**..**', '......', '......', '**..**', '**..**'] },
  { nom: 'Banquise', couleurs: 4, coups: 24, buts: { givre: 'tout', 1: 25, 3: 25 },
    plan: ['.......', '.......', '.......', '*******', '*******', '*******', '*******'] },
  { nom: 'Givre épais', couleurs: 4, coups: 18, buts: { givre: 'tout' },
    plan: ['......', '.#..#.', '......', '......', '.#..#.', '......'] },

  // 11 à 15 : les cailloux.
  { nom: 'Cailloux', couleurs: 4, coups: 14, buts: { r: 'tout' },
    plan: ['o....o', '......', '......', '......', '......', 'o....o'] },
  { nom: 'Muret', couleurs: 4, coups: 20, buts: { r: 'tout', 2: 20 },
    plan: ['......', '......', 'oooooo', '......', '......', '......'] },
  { nom: 'Sablier', couleurs: 4, coups: 28, buts: { r: 'tout', 0: 18, 3: 18 },
    plan: ['......', ' .... ', '  oo  ', '  oo  ', ' .... ', '......'] },
  { nom: 'Pluie de pierres', couleurs: 4, coups: 19, buts: { r: 'tout', 1: 25 },
    plan: ['o.o.o.o', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { nom: 'Le pont', couleurs: 5, coups: 36, buts: { r: 'tout', 1: 15, 4: 15 },
    plan: ['..  ..', '..  ..', '......', '..oo..', '..  ..', '..  ..'] },

  // 16 à 20 : cinq couleurs et formes nouvelles.
  { nom: 'Arc-en-ciel', couleurs: 5, coups: 30, buts: { 0: 15, 1: 15, 2: 15, 3: 15, 4: 15 },
    plan: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { nom: 'Croix', couleurs: 5, coups: 34, buts: { givre: 'tout', 2: 15 },
    plan: ['  ..  ', '  **  ', '..**..', '..**..', '  **  ', '  ..  '] },
  { nom: 'Les deux tours', couleurs: 5, coups: 41, buts: { 0: 18, 3: 18 },
    plan: ['..  ..', '..  ..', '..  ..', '......', '......', '......'] },
  { nom: 'Damier gelé', couleurs: 5, coups: 25, buts: { givre: 'tout' },
    plan: ['......', '.*.*..', '..*.*.', '.*.*..', '..*.*.', '......'] },
  { nom: 'Carrière', couleurs: 5, coups: 34, buts: { r: 'tout', givre: 'tout', 0: 20 },
    plan: ['......', '.o..o.', '.*..*.', '.*..*.', '.o..o.', '......'] },

  // 21 à 25 : tout mélangé.
  { nom: 'Cœur', couleurs: 5, coups: 39, buts: { 0: 15, givre: 'tout' },
    plan: [' .. .. ', '.......', '.*****.', '.*****.', ' ***** ', '  ...  ', '   .   '] },
  { nom: 'Escalier', couleurs: 5, coups: 28, buts: { r: 'tout', 1: 15 },
    plan: ['.     ', '..    ', 'o..   ', '.o..  ', '..o.. ', '...o..'] },
  { nom: 'Grand froid', couleurs: 4, coups: 21, buts: { givre: 'tout' },
    plan: ['*******', '*.....*', '*.....*', '*.....*', '*.....*', '*.....*', '*******'] },
  { nom: 'Éboulis', couleurs: 5, coups: 31, buts: { r: 'tout', 2: 20, 4: 20 },
    plan: ['.o.o.o.', '.......', 'o.o.o.o', '.......', '.o.o.o.', '.......', '.......'] },
  { nom: 'Le sapin', couleurs: 5, coups: 56, buts: { givre: 'tout', 3: 12 },
    plan: ['   .   ', '  ***  ', ' ..... ', '  ***  ', ' ..... ', ' ***** ', '   .   '] },

  // 26 à 30 : pour les champions.
  { nom: 'Forteresse', couleurs: 5, coups: 29, buts: { r: 'tout', givre: 'tout' },
    plan: ['o.o.o.o', '.*****.', 'o*...*o', '.*...*.', 'o*...*o', '.*****.', 'o.o.o.o'] },
  { nom: 'Constellation', couleurs: 5, coups: 37, buts: { 0: 20, 1: 20, 2: 20, 3: 20, 4: 20 },
    plan: ['.. .. ..', '........', ' ...... ', '........', '........', ' ...... ', '........', '.. .. ..'] },
  { nom: 'Glacier', couleurs: 5, coups: 47, buts: { givre: 'tout', r: 'tout' },
    plan: ['********', '*......*', '*.o..o.*', '*......*', '*......*', '*.o..o.*', '*......*', '********'] },
  { nom: 'Labyrinthe', couleurs: 5, coups: 41, buts: { givre: 'tout', 0: 12, 1: 12 },
    plan: ['.......', '. *** .', '. * * .', '. *.* .', '. *** .', '.     .', '.......'] },
  { nom: 'Point final', couleurs: 5, coups: 41, buts: { givre: 'tout', r: 'tout', 2: 20 },
    plan: ['o******o', '*......*', '*.#..#.*', '*..oo..*', '*..oo..*', '*.#..#.*', '*......*', 'o******o'] },
];

// Défi du jour : un plateau et des pastilles tirés de la date, les mêmes pour toute la famille. 20 coups, le meilleur score.
const DEFI_PLANS = [
  ['......', '......', '......', '......', '......', '......'],
  ['.......', '.......', '.......', '.......', '.......', '.......', '.......'],
  ['  ..  ', ' .... ', '......', '......', ' .... ', '  ..  '],
  ['..  ..', '..  ..', '......', '......', '..  ..', '..  ..'],
  [' .. .. ', '.......', '.......', '.......', ' ..... ', '  ...  ', '   .   '],
  ['.......', '.......', '..   ..', '..   ..', '..   ..', '.......', '.......'],
];
const DEFI_COUPS = 20;

if (typeof module !== 'undefined' && module.exports) module.exports = { NIVEAUX, DEFI_PLANS, DEFI_COUPS };
