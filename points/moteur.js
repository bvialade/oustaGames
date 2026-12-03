// Point à la ligne : règles du jeu, sans DOM (testable sous Node avec outils/test_points.js).
//
// Plateau : grille de cases. Une case vaut null (trou) ou { it, givre } :
//   it    : l'objet posé sur la case, { t: 'p', c } pour une pastille de couleur c, { t: 'r' } pour un caillou ;
//   givre : 0, 1 ou 2 couches de givre sous la pastille, cassées une à une quand on retire une pastille posée dessus.
// On relie des pastilles voisines (haut, bas, gauche, droite) de même couleur. Si le trait revient sur
// une pastille déjà reliée, la boucle est fermée et toutes les pastilles de cette couleur disparaissent.
// Un caillou ne se relie pas : il se brise quand on retire une pastille à côté de lui.
// Ensuite tout tombe, et de nouvelles pastilles arrivent par le haut.
(function (root) {
  // Générateur pseudo-aléatoire reproductible (même graine = même suite, pour le défi du jour).
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let ids = 0;
  const pastille = (s) => ({ t: 'p', c: Math.floor(s.rnd() * s.nc), id: ++ids });

  // niveau : { plan: ['......', ...], couleurs, coups, buts: { 0: 12, givre: 'tout', r: 'tout' } }
  //   plan : '.' case, ' ' trou, '*' givre, '#' givre épais, 'o' caillou.
  function creer(niveau, seed) {
    const plan = niveau.plan;
    const s = {
      h: plan.length, w: Math.max(...plan.map((l) => l.length)), nc: niveau.couleurs,
      coups: niveau.coups, coupsMax: niveau.coups, score: 0, boucles: 0, relies: 0,
      rnd: rng(seed === undefined ? 1 : seed), g: [], buts: {},
    };
    for (let y = 0; y < s.h; y++) {
      const row = [];
      for (let x = 0; x < s.w; x++) {
        const ch = plan[y][x] || ' ';
        if (ch === ' ') { row.push(null); continue; }
        row.push({ givre: ch === '*' ? 1 : ch === '#' ? 2 : 0, it: ch === 'o' ? { t: 'r', id: ++ids } : pastille(s) });
      }
      s.g.push(row);
    }
    for (const k in niveau.buts) {
      let v = niveau.buts[k];
      if (v === 'tout' && k === 'givre') v = cases(s).reduce((t, [x, y]) => t + s.g[y][x].givre, 0);
      if (v === 'tout' && k === 'r') v = cases(s).filter(([x, y]) => s.g[y][x].it.t === 'r').length;
      s.buts[k] = v;
    }
    // Pas de boucle toute faite au départ, et au moins un coup possible.
    for (let n = 0; n < 50 && (carre(s) || !coupPossible(s)); n++) melanger(s);
    return s;
  }

  function cases(s) {
    const out = [];
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.g[y][x]) out.push([x, y]);
    return out;
  }
  const at = (s, x, y) => (x >= 0 && y >= 0 && x < s.w && y < s.h ? s.g[y][x] : null);
  const couleur = (s, x, y) => { const c = at(s, x, y); return c && c.it && c.it.t === 'p' ? c.it.c : -1; };
  const voisins = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];

  // Y a-t-il un carré de 4 pastilles de même couleur (boucle toute faite) ?
  function carre(s) {
    for (let y = 0; y < s.h - 1; y++) for (let x = 0; x < s.w - 1; x++) {
      const c = couleur(s, x, y);
      if (c >= 0 && c === couleur(s, x + 1, y) && c === couleur(s, x, y + 1) && c === couleur(s, x + 1, y + 1)) return true;
    }
    return false;
  }

  function coupPossible(s) {
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const c = couleur(s, x, y);
      if (c >= 0 && (c === couleur(s, x + 1, y) || c === couleur(s, x, y + 1))) return true;
    }
    return false;
  }

  // Redistribue les couleurs des pastilles en place (quand plus aucun coup n'est possible).
  function melanger(s) {
    const ps = cases(s).filter(([x, y]) => s.g[y][x].it.t === 'p');
    for (let n = 0; n < 100; n++) {
      const cs = ps.map(([x, y]) => s.g[y][x].it.c);
      for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; }
      if (n > 20) for (let i = 0; i < cs.length; i++) cs[i] = Math.floor(s.rnd() * s.nc);
      ps.forEach(([x, y], i) => { s.g[y][x].it.c = cs[i]; });
      if (coupPossible(s) && !carre(s)) return;
    }
  }

  // Vérifie un trait : liste de [x, y]. Renvoie { ok, boucle } ; boucle = le dernier point revient sur un point du trait.
  function verifier(s, chemin) {
    if (chemin.length < 2) return { ok: false };
    const c = couleur(s, ...chemin[0]);
    if (c < 0) return { ok: false };
    const vus = new Map();
    for (let i = 0; i < chemin.length; i++) {
      const [x, y] = chemin[i];
      if (couleur(s, x, y) !== c) return { ok: false };
      if (i && Math.abs(x - chemin[i - 1][0]) + Math.abs(y - chemin[i - 1][1]) !== 1) return { ok: false };
      const k = x + ',' + y;
      if (vus.has(k)) return i === chemin.length - 1 && i - vus.get(k) >= 4 ? { ok: true, boucle: true, c } : { ok: false };
      vus.set(k, i);
    }
    return { ok: true, boucle: false, c };
  }

  // Joue un trait. Renvoie ce qui s'est passé, pour l'animation :
  // { retires: [{ x, y, it }], boucle, c, casses: [{ x, y, it }], givre: [{ x, y, reste }], nouveaux: [it] }.
  // Les objets restent les mêmes en tombant : l'affichage garde leur position et les fait glisser vers la nouvelle case.
  function jouer(s, chemin) {
    const v = verifier(s, chemin);
    if (!v.ok) return null;
    const cibles = new Map();
    if (v.boucle) {
      for (const [x, y] of cases(s)) if (couleur(s, x, y) === v.c) cibles.set(x + ',' + y, [x, y]);
    } else {
      for (const [x, y] of chemin) cibles.set(x + ',' + y, [x, y]);
    }
    const res = { retires: [], boucle: v.boucle, c: v.c, casses: [], givre: [], nouveaux: [], gain: 0 };
    for (const [x, y] of cibles.values()) {
      const cell = s.g[y][x];
      res.retires.push({ x, y, it: cell.it });
      cell.it = null;
      if (cell.givre) { cell.givre--; res.givre.push({ x, y, reste: cell.givre }); if (s.buts.givre !== undefined) s.buts.givre = Math.max(0, s.buts.givre - 1); }
    }
    // Les cailloux voisins se brisent.
    for (const [x, y] of cibles.values()) {
      for (const [a, b] of voisins(x, y)) {
        const cell = at(s, a, b);
        if (cell && cell.it && cell.it.t === 'r') {
          res.casses.push({ x: a, y: b, it: cell.it });
          cell.it = null;
          if (s.buts.r !== undefined) s.buts.r = Math.max(0, s.buts.r - 1);
        }
      }
    }
    const n = res.retires.length;
    if (s.buts[v.c] !== undefined) s.buts[v.c] = Math.max(0, s.buts[v.c] - n);
    res.gain = n * 10 * (v.boucle ? 2 : 1) + (n >= 6 ? (n - 5) * 10 : 0) + res.casses.length * 30;
    s.score += res.gain;
    s.relies += n;
    if (v.boucle) s.boucles++;
    s.coups--;
    tomber(s, res);
    res.melange = false;
    if (!coupPossible(s)) { melanger(s); res.melange = true; }
    return res;
  }

  // Gravité : dans chaque colonne, les objets descendent en sautant les trous ; des pastilles neuves arrivent en haut.
  function tomber(s, res) {
    for (let x = 0; x < s.w; x++) {
      const col = [];
      for (let y = s.h - 1; y >= 0; y--) if (s.g[y][x]) col.push(y);
      const its = col.map((y) => s.g[y][x].it).filter(Boolean);
      let k = 0;
      col.forEach((y, i) => {
        if (i < its.length) s.g[y][x].it = its[i];
        else { const p = pastille(s); p.spawn = ++k; s.g[y][x].it = p; res.nouveaux.push(p); }
      });
    }
  }

  const gagne = (s) => Object.values(s.buts).every((v) => v <= 0);
  const fini = (s) => gagne(s) || s.coups <= 0;

  // Étoiles : 1 pour la victoire, 2 s'il reste au moins 20 % des coups, 3 à partir de 40 %.
  const etoiles = (s) => (!gagne(s) ? 0 : s.coups >= s.coupsMax * 0.4 ? 3 : s.coups >= s.coupsMax * 0.2 ? 2 : 1);

  // Tous les traits « simples » jusqu'à une longueur donnée, et les boucles trouvées en chemin (pour l'indice et les tests).
  function traits(s, max = 7) {
    const out = [];
    const boucles = new Map();
    const dfs = (ch, vus) => {
      const [x, y] = ch[ch.length - 1];
      const c = couleur(s, x, y);
      for (const [a, b] of voisins(x, y)) {
        if (couleur(s, a, b) !== c) continue;
        const k = a + ',' + b;
        if (vus.has(k)) {
          if (ch.length >= 4 && !(a === ch[ch.length - 2][0] && b === ch[ch.length - 2][1]) && !boucles.has(c)) boucles.set(c, [...ch, [a, b]]);
          continue;
        }
        const nch = [...ch, [a, b]];
        out.push(nch);
        if (nch.length < max) { vus.add(k); dfs(nch, vus); vus.delete(k); }
      }
    };
    for (const [x, y] of cases(s)) if (couleur(s, x, y) >= 0) dfs([[x, y]], new Set([x + ',' + y]));
    return { traits: out, boucles: [...boucles.values()] };
  }

  const api = { rng, creer, verifier, jouer, coupPossible, melanger, gagne, fini, etoiles, traits, couleur, cases };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Moteur = api;
})(this);
