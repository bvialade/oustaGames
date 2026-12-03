// Teste et règle les niveaux de Point à la ligne (points/) sous Node : node outils/test_points.js [parties] [niveau]
// Un joueur automatique « raisonnable » (il cherche les boucles et vise les objectifs) joue chaque niveau
// sans limite de coups, et on note combien de coups il lui a fallu. Le nombre de coups proposé est un centile
// de ces parties : facile au début (presque toujours gagné), plus serré à la fin.
const M = require('../points/moteur.js');
const { NIVEAUX, DEFI_PLANS, DEFI_COUPS } = require('../points/niveaux.js');

function valeur(s, ch, boucle) {
  const c = M.couleur(s, ...ch[0]);
  const cibles = boucle ? M.cases(s).filter(([x, y]) => M.couleur(s, x, y) === c) : ch;
  let v = 0, nc = 0;
  const vus = new Set();
  for (const [x, y] of cibles) {
    const k = x + ',' + y;
    if (vus.has(k)) continue;
    vus.add(k);
    nc++;
    if (s.g[y][x].givre && s.buts.givre > 0) v += 1.6;
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const cell = s.g[b] && s.g[b][a];
      if (cell && cell.it && cell.it.t === 'r' && s.buts.r > 0 && !vus.has('r' + a + ',' + b)) { vus.add('r' + a + ',' + b); v += 2.5; }
    }
  }
  if (s.buts[c] > 0) v += Math.min(nc, s.buts[c]);
  return v + nc * 0.05;
}

function coup(s) {
  const { traits, boucles } = M.traits(s, 7);
  let best = null, bv = -1;
  for (const b of boucles) { const v = valeur(s, b, true); if (v > bv) { bv = v; best = b; } }
  for (const t of traits) { const v = valeur(s, t, false); if (v > bv) { bv = v; best = t; } }
  return best;
}

function partie(niv, seed, limite = 200) {
  const s = M.creer({ ...niv, coups: limite }, seed);
  while (!M.gagne(s) && s.coups > 0) {
    const ch = coup(s);
    if (!ch || !M.jouer(s, ch)) throw new Error('coup refusé');
  }
  return M.gagne(s) ? limite - s.coups : Infinity;
}

const N = +process.argv[2] || 150;
const seul = process.argv[3] ? +process.argv[3] : null;
const centile = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const out = [];
NIVEAUX.forEach((niv, i) => {
  if (seul && seul !== i + 1) return;
  const r = [];
  for (let k = 0; k < N; k++) r.push(partie(niv, 1000 * i + k + 7));
  r.sort((a, b) => a - b);
  // Objectif de réussite du joueur automatique : 95 % au niveau 1, 55 % au niveau 30.
  const vise = 0.95 - (0.4 * i) / (NIVEAUX.length - 1);
  const coups = centile(r, vise);
  const gagne = r.filter((x) => x <= niv.coups).length / N;
  out.push(coups);
  console.log(`${String(i + 1).padStart(2)} ${niv.nom.padEnd(18)} médiane ${centile(r, .5)}  min ${r[0]}  proposé ${coups} (${Math.round(vise * 100)} %)` +
    (niv.coups ? `  actuel ${niv.coups} → ${Math.round(gagne * 100)} % gagnés` : ''));
});
console.log('coups proposés :', out.join(', '));

// Défi du jour : score moyen du joueur automatique en 20 coups.
if (!seul) {
  const sc = [];
  for (let k = 0; k < 60; k++) {
    const s = M.creer({ plan: DEFI_PLANS[k % DEFI_PLANS.length], couleurs: 5, coups: DEFI_COUPS, buts: {} }, k);
    while (s.coups > 0) M.jouer(s, coup(s));
    sc.push(s.score);
  }
  sc.sort((a, b) => a - b);
  console.log('défi du jour : score médian', centile(sc, .5), 'min', sc[0], 'max', sc[sc.length - 1]);
}
