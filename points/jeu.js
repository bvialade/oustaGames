// Point à la ligne : menu, rendu du plateau sur un canvas, glisser du doigt, sons, sauvegarde et statistiques.
// Les règles sont dans moteur.js, les niveaux dans niveaux.js.
const $ = (id) => document.getElementById(id);
// Couleurs choisies pour rester distinctes en cas de daltonisme (palette inspirée d'Okabe et Ito),
// et chacune a son symbole : on peut jouer à la forme seule.
const COUL = ['#ff5a1f', '#2f6bff', '#ffe14a', '#5cc8ff', '#f4f2ff'];
const NOMS = ['orange', 'bleu', 'jaune', 'ciel', 'perle'];
const SYMB = ['triangle', 'carre', 'rond', 'losange', 'etoile'];
const ENCRE = ['#3a1200', '#ffffff', '#4a3a00', '#06334a', '#2a2540'];

// Dessine le symbole d'une couleur, centré en (m, m), dans un rayon r.
function symbole(x, i, m, n, r) {
  x.beginPath();
  const t = SYMB[i];
  if (t === 'triangle') { x.moveTo(m, n - r); x.lineTo(m + r * 0.95, n + r * 0.7); x.lineTo(m - r * 0.95, n + r * 0.7); x.closePath(); }
  else if (t === 'carre') { const a = r * 0.78; x.rect(m - a, n - a, 2 * a, 2 * a); }
  else if (t === 'rond') { x.arc(m, n, r * 0.85, 0, 7); x.moveTo(m + r * 0.4, n); x.arc(m, n, r * 0.4, 0, 7, true); }
  else if (t === 'losange') { x.moveTo(m, n - r * 1.05); x.lineTo(m + r * 0.8, n); x.lineTo(m, n + r * 1.05); x.lineTo(m - r * 0.8, n); x.closePath(); }
  else for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r * 0.45 : r * 1.05; x[k ? 'lineTo' : 'moveTo'](m + Math.cos(a) * q, n + Math.sin(a) * q); }
  x.fillStyle = ENCRE[i]; x.fill('evenodd');
}
// Petite image pour les objectifs et la tuile d'accueil.
function iconePng(i) {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d');
  x.fillStyle = COUL[i]; x.beginPath(); x.arc(24, 24, 23, 0, 7); x.fill();
  symbole(x, i, 24, 24, 11);
  return c.toDataURL();
}
const ICONES = COUL.map((_, i) => iconePng(i));
const EMOJI = ['🔺', '🟦', '🟡', '🔷', '⭐'];
const CLE = 'ousta.points';
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasard = (a, b) => a + Math.random() * (b - a);

// ---------- Sauvegarde ----------
// { niv: { '1': étoiles }, defi: { 'AAAA-MM-JJ': meilleur score }, hist: [{ m: 'n'|'d', n, d, w, s, e, k }],
//   tot: { p: parties, r: pastilles reliées, b: boucles }, son }
function charger() {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(CLE)) || {}; } catch {}
  return { niv: d.niv || {}, defi: d.defi || {}, hist: d.hist || [], tot: d.tot || { p: 0, r: 0, b: 0 }, son: d.son !== false };
}
let data = charger();
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(data)); } catch {} };

const isoDu = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const aujourdhui = () => isoDu(new Date());
const numJour = (iso) => Math.round((new Date(iso + 'T12:00:00') - new Date('2026-01-01T12:00:00')) / 86400000);
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const etoilesTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// Petites étoiles du fond.
(() => {
  let h = '';
  for (let i = 0; i < 46; i++) h += `<b style="left:${hasard(0, 100).toFixed(1)}%;top:${hasard(0, 100).toFixed(1)}%;--t:${hasard(2, 5).toFixed(1)}s;--d:-${hasard(0, 5).toFixed(1)}s"></b>`;
  $('ciel').innerHTML = h;
})();

// ---------- Sons (synthétisés, rien à télécharger) ----------
let ac = null, master = null;
function audio() {
  if (!data.son) return null;
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A();
    master = ac.createGain(); master.gain.value = 0.9;
    // Un peu d'écho pour un son plus rond.
    const delay = ac.createDelay(), fb = ac.createGain(), wet = ac.createGain();
    delay.delayTime.value = 0.16; fb.gain.value = 0.25; wet.gain.value = 0.22;
    master.connect(ac.destination); master.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function note(i, quand = 0, duree = 0.18, vol = 0.16, type = 'sine') {
  const a = audio();
  if (!a) return;
  const gamme = [0, 2, 4, 7, 9];
  const f = 392 * Math.pow(2, gamme[((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));
  const t = a.currentTime + quand;
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = type; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.005; g2.gain.value = 0.25;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  o.connect(g); o2.connect(g2).connect(g); g.connect(master);
  o.start(t); o2.start(t); o.stop(t + duree + 0.02); o2.stop(t + duree + 0.02);
}
function souffle(quand = 0, duree = 0.35, vol = 0.12) {
  const a = audio();
  if (!a) return;
  const n = Math.floor(a.sampleRate * duree), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; g.gain.value = vol;
  src.connect(f).connect(g).connect(master); src.start(a.currentTime + quand);
}
const sonBoucle = () => { [0, 2, 4, 5, 7, 9].forEach((n, k) => note(n + 3, k * 0.045, 0.35, 0.12, 'triangle')); souffle(0, 0.5, 0.08); };
const sonGagne = () => [0, 2, 4, 5, 7, 10, 12].forEach((n, k) => note(n, k * 0.08, 0.45, 0.13, 'triangle'));
const sonPerdu = () => [4, 2, 0, -3].forEach((n, k) => note(n, k * 0.15, 0.35, 0.11, 'triangle'));

// ---------- Menu ----------
function niveauOuvert(n) { return n === 1 || !!data.niv[n - 1]; }

function menu() {
  arreter();
  $('menu').hidden = false; $('partie').hidden = true;
  const box = $('niveaux');
  let h = '', suivant = 0;
  NIVEAUX.forEach((_, i) => {
    const n = i + 1, e = data.niv[n] || 0, ouvert = niveauOuvert(n);
    if (!suivant && ouvert && !e) suivant = n;
    h += `<button class="niv verre${e ? ' fait' : ''}${ouvert ? '' : ' lock'}${n === suivant ? ' next' : ''}" data-n="${n}" style="animation-delay:${i * 18}ms${n === suivant ? `, ${i * 18 + 500}ms` : ''}">
      ${ouvert ? n : '🔒'}<small>${e ? '★'.repeat(e) : ''}</small></button>`;
  });
  box.innerHTML = h;
  const tot = Object.values(data.niv).reduce((t, e) => t + e, 0);
  $('total-etoiles').textContent = `★ ${tot} / ${NIVEAUX.length * 3}`;
  requestAnimationFrame(() => { $('progres').style.width = Math.max(2, (100 * tot) / (NIVEAUX.length * 3)) + '%'; });
  const best = data.defi[aujourdhui()];
  $('defi-tag').textContent = best ? `Ton meilleur : ${fmt(best)} pts` : '✨ Nouveau défi';
  $('defi-sub').textContent = best ? 'Encore une partie pour battre ton score ? Même plateau pour toute la famille.'
    : '20 coups pour faire le meilleur score. Le même plateau pour toute la famille.';
  $('btn-son').textContent = data.son ? '🔊 Sons activés' : '🔇 Sons coupés';
  scrollTo(0, 0);
  heros();
}

// Animation du défi : des pastilles qui se relient toutes seules en boucle puis éclatent.
let herosRaf = 0;
function heros() {
  const c = $('defi-anim'), x = c.getContext('2d');
  const r = c.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
  if (!r.width) return;
  c.width = r.width * d; c.height = r.height * d;
  const pts = [], n = 3, pas = Math.min(r.width, r.height) / 3.3;
  const ox = r.width - pas * n - 8, oy = (r.height - pas * n) / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push({ x: ox + (i + 0.5) * pas, y: oy + (j + 0.5) * pas, c: (i * 2 + j * 3 + 1) % 4 });
  const tour = [0, 1, 4, 3, 0];
  for (const k of tour) pts[k].c = 4;
  cancelAnimationFrame(herosRaf);
  const t0 = performance.now();
  const anim = (now) => {
    if ($('menu').hidden) return;
    if (!calme) herosRaf = requestAnimationFrame(anim);
    const t = ((now - t0) / 1000) % 4;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.clearRect(0, 0, r.width, r.height);
    const k = Math.min(4, Math.floor(t / 0.4));
    const eclat = t > 2 ? Math.min(1, (t - 2) / 0.5) : 0;
    if (!eclat && k > 0) {
      x.strokeStyle = COUL[4]; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = COUL[4]; x.shadowBlur = 16;
      x.beginPath(); tour.slice(0, k + 1).forEach((q, i) => (i ? x.lineTo(pts[q].x, pts[q].y) : x.moveTo(pts[q].x, pts[q].y))); x.stroke();
      x.shadowBlur = 0;
    }
    pts.forEach((p, i) => {
      const dans = tour.includes(i);
      let rad = pas * 0.2 * (1 + 0.05 * Math.sin(now / 500 + i));
      let a = 1;
      if (dans && k >= 4 && !eclat) rad *= 1.1 + 0.08 * Math.sin(now / 60);
      if (dans && eclat) { rad *= 1 + eclat; a = 1 - eclat; }
      if (dans && t > 3) { a = Math.min(1, (t - 3) / 0.6); rad = pas * 0.2 * a; }
      x.globalAlpha = Math.max(0, a);
      x.shadowColor = COUL[p.c]; x.shadowBlur = 18;
      x.fillStyle = COUL[p.c]; x.beginPath(); x.arc(p.x, p.y, Math.max(0, rad), 0, 7); x.fill();
      x.shadowBlur = 0;
      if (rad > 3) symbole(x, p.c, p.x, p.y, rad * 0.5);
      x.globalAlpha = 1;
    });
  };
  anim(calme ? t0 + 1000 : t0);
}

$('niveaux').onclick = (e) => {
  const b = e.target.closest('.niv');
  if (!b) return;
  const n = +b.dataset.n;
  if (!niveauOuvert(n)) { b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 260); return; }
  lancer({ type: 'n', n });
};
$('btn-defi').onclick = () => lancer({ type: 'd' });
$('btn-son').onclick = () => { data.son = !data.son; sauver(); menu(); if (data.son) note(4); };
$('btn-menu').onclick = menu;
$('btn-rejouer').onclick = () => lancer(partie.mode);
$('retour').onclick = (e) => { if (!$('partie').hidden) { e.preventDefault(); menu(); } };

// ---------- Partie ----------
const cv = $('jeu'), ctx = cv.getContext('2d');
const B = 6; // marge autour du plateau dans le canvas, pour les halos
let partie = null; // { mode, s, niveau }
let cs = 60, dpr = 1, sprites = [];
let chemin = [], doigt = null, boucleFermee = false;
let parts = [], ondes = [], textes = [], flash = null, raf = 0, aVerifier = false, inactif = 0, indice = null, dernier = 0;
let secousse = 0, scoreAff = 0, coupsAff = -1;

function lancer(mode) {
  cancelAnimationFrame(herosRaf);
  let niveau, seed;
  if (mode.type === 'd') {
    const iso = aujourdhui(), j = numJour(iso);
    mode.iso = iso;
    niveau = { plan: DEFI_PLANS[((j % DEFI_PLANS.length) + DEFI_PLANS.length) % DEFI_PLANS.length], couleurs: 5, coups: DEFI_COUPS, buts: {} };
    seed = 20260000 + j;
  } else {
    niveau = NIVEAUX[mode.n - 1];
    seed = Math.floor(Math.random() * 1e9);
  }
  const s = Moteur.creer(niveau, seed);
  partie = { mode, s, niveau };
  chemin = []; doigt = null; boucleFermee = false; parts = []; ondes = []; textes = []; flash = null;
  aVerifier = false; indice = null; inactif = 0; secousse = 0; scoreAff = 0; coupsAff = -1;
  $('score').textContent = '0';
  $('menu').hidden = true; $('partie').hidden = false;
  $('nom').innerHTML = mode.type === 'd'
    ? `<b>Défi du jour</b>${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
    : `<b>Niveau ${mode.n}</b>${niveau.nom}`;
  // Les pastilles du départ tombent en cascade, colonne après colonne.
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.g[y][x];
    if (c && c.it) { c.it.py = y - s.h - 0.6 - x * 0.45 - (s.h - y) * 0.08; c.it.vy = 0; }
  }
  if (calme) for (const [x, y] of Moteur.cases(s)) s.g[y][x].it.py = y;
  taille();
  hud();
  scrollTo(0, 0);
  if (!raf) { dernier = performance.now(); raf = requestAnimationFrame(boucle); }
}

function arreter() { if (raf) cancelAnimationFrame(raf); raf = 0; partie = null; }

// Une image par couleur, dessinée une fois : halo, corps en dégradé, reflet. Plus rapide que de tout redessiner.
function sprite(c, i) {
  const S = Math.ceil(cs * dpr), o = document.createElement('canvas');
  o.width = o.height = S;
  const x = o.getContext('2d'), m = S / 2, r = S * 0.22;
  const halo = x.createRadialGradient(m, m, r * 0.6, m, m, r * 2.1);
  halo.addColorStop(0, c + '66'); halo.addColorStop(1, c + '00');
  x.fillStyle = halo; x.fillRect(0, 0, S, S);
  const corps = x.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r * 1.05);
  corps.addColorStop(0, ombre(c, 1.25)); corps.addColorStop(0.35, c); corps.addColorStop(1, ombre(c, 0.8));
  x.fillStyle = corps; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.5)';
  x.beginPath(); x.ellipse(m - r * 0.32, m - r * 0.42, r * 0.32, r * 0.17, -0.6, 0, 7); x.fill();
  // Contour net et symbole, pour distinguer les couleurs sans compter sur la teinte.
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = Math.max(1.5, S * 0.018); x.beginPath(); x.arc(m, m, r, 0, 7); x.stroke();
  symbole(x, i, m, m + r * 0.04, r * 0.5);
  return o;
}
function ombre(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.min(255, (v * k) | 0);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function taille() {
  if (!partie) return;
  const s = partie.s;
  const dispo = Math.min($('plateau').clientWidth || 360, 460) - 2 * B;
  const hauteurDispo = Math.max(280, innerHeight - 290);
  cs = Math.floor(Math.min(dispo / s.w, hauteurDispo / s.h, 74));
  dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = (cs * s.w + 2 * B) * dpr; cv.height = (cs * s.h + 2 * B) * dpr;
  cv.style.width = cs * s.w + 2 * B + 'px'; cv.style.height = cs * s.h + 2 * B + 'px';
  $('cadre').style.width = cv.style.width;
  sprites = COUL.map((c, i) => sprite(c, i));
}
addEventListener('resize', () => { taille(); if (!$('menu').hidden) heros(); });

function hud(bump) {
  const s = partie.s, defi = partie.mode.type === 'd';
  const co = $('coups');
  if (coupsAff !== s.coups) {
    if (coupsAff >= 0) { co.classList.remove('tic'); void co.offsetWidth; co.classList.add('tic'); }
    coupsAff = s.coups;
  }
  $('coups-n').textContent = s.coups;
  co.style.setProperty('--pc', (100 * s.coups) / s.coupsMax);
  co.classList.toggle('alerte', s.coups <= 3 && s.coups > 0 && !(!defi && Moteur.gagne(s)));
  if (defi) {
    const best = data.defi[partie.mode.iso];
    $('buts').innerHTML = `<div class="but verre"><i style="--c:#ffd23f"></i><span>${best ? 'Ton meilleur du jour : ' + fmt(best) : 'Fais le plus de points possible'}</span></div>`;
    return;
  }
  const b = s.buts, init = partie.niveau.buts;
  let h = '';
  for (const k in init) {
    const v = b[k];
    const ic = k === 'givre' ? '<i class="givre"></i>' : k === 'r' ? '<i class="roc"></i>' : `<i class="pa" style="--c:${COUL[k]};background-image:url(${ICONES[k]})"></i>`;
    h += `<div class="but verre${v <= 0 ? ' ok' : ''}${bump && bump.has(k) ? ' bump' : ''}" data-k="${k}">${ic}<span>${Math.max(0, v)}</span></div>`;
  }
  $('buts').innerHTML = h;
  if (bump) setTimeout(() => document.querySelectorAll('.but.bump').forEach((e) => e.classList.remove('bump')), 220);
}

// Des petites pastilles s'envolent du plateau vers l'objectif qu'elles remplissent.
function envol(cells, k, couleur) {
  if (calme) return;
  const cible = document.querySelector(`.but[data-k="${k}"] i`);
  if (!cible) return;
  const r = cv.getBoundingClientRect(), t = cible.getBoundingClientRect();
  cells.slice(0, 8).forEach(([x, y], i) => {
    const el = document.createElement('div');
    el.className = 'vol'; el.style.setProperty('--c', couleur);
    const sx = r.left + B + (x + 0.5) * cs - 7, sy = r.top + B + (y + 0.5) * cs - 7;
    const tx = t.left + t.width / 2 - 7, ty = t.top + t.height / 2 - 7;
    el.style.left = sx + 'px'; el.style.top = sy + 'px';
    document.body.appendChild(el);
    const mx = (sx + tx) / 2 + hasard(-60, 60), my = Math.min(sy, ty) - hasard(20, 80);
    el.animate([
      { transform: 'translate(0,0) scale(1.2)', opacity: 1 },
      { transform: `translate(${mx - sx}px,${my - sy}px) scale(1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.5)`, opacity: 0.6 },
    ], { duration: 650 + i * 40, delay: i * 30, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => el.remove();
  });
}

// ---------- Glisser du doigt ----------
function caseSous(e, strict) {
  const r = cv.getBoundingClientRect();
  const fx = (e.clientX - r.left - B) / cs, fy = (e.clientY - r.top - B) / cs;
  const x = Math.floor(fx), y = Math.floor(fy);
  // Il faut viser assez près du centre pour ne pas attraper une case en diagonale par erreur.
  const d = Math.hypot(fx - x - 0.5, fy - y - 0.5);
  if (strict && d > 0.42) return null;
  return [x, y, fx, fy];
}
const enMouvement = () => {
  const s = partie.s;
  for (const [x, y] of Moteur.cases(s)) { const it = s.g[y][x].it; if (it && (it.py !== y || it.vy)) return true; }
  return false;
};

cv.addEventListener('pointerdown', (e) => {
  if (!partie || (Moteur.fini(partie.s) && partie.mode.type === 'n') || partie.s.coups <= 0 || enMouvement()) return;
  audio();
  const c = caseSous(e, false);
  if (!c || Moteur.couleur(partie.s, c[0], c[1]) < 0) return;
  cv.setPointerCapture(e.pointerId);
  chemin = [[c[0], c[1]]]; boucleFermee = false; doigt = [c[2], c[3]]; indice = null; inactif = 0;
  onde(c[0] + 0.5, c[1] + 0.5, COUL[Moteur.couleur(partie.s, c[0], c[1])], 0.6, 260);
  note(0, 0, 0.12, 0.09);
});

cv.addEventListener('pointermove', (e) => {
  if (!chemin.length) return;
  const c = caseSous(e, true);
  const r = cv.getBoundingClientRect();
  doigt = [(e.clientX - r.left - B) / cs, (e.clientY - r.top - B) / cs];
  if (!c) return;
  const [x, y] = c, s = partie.s;
  const der = chemin[chemin.length - 1], avant = chemin[chemin.length - 2];
  if (x === der[0] && y === der[1]) return;
  // Retour en arrière : on défait le dernier segment.
  if (avant && x === avant[0] && y === avant[1]) {
    chemin.pop();
    if (boucleFermee) { boucleFermee = false; document.body.classList.remove('teinte'); }
    note(chemin.length - 1, 0, 0.08, 0.07);
    return;
  }
  if (boucleFermee) return;
  if (Math.abs(x - der[0]) + Math.abs(y - der[1]) !== 1) return;
  const coul = Moteur.couleur(s, ...chemin[0]);
  if (Moteur.couleur(s, x, y) !== coul) return;
  const deja = chemin.findIndex(([a, b]) => a === x && b === y);
  if (deja >= 0) {
    if (chemin.length - deja < 4) return;
    chemin.push([x, y]); boucleFermee = true; sonBoucle();
    document.body.classList.add('teinte');
    for (const [a, b] of chemin) onde(a + 0.5, b + 0.5, COUL[coul], 0.9, 380);
    return;
  }
  chemin.push([x, y]);
  onde(x + 0.5, y + 0.5, COUL[coul], 0.7, 300);
  note(chemin.length - 1);
});

function lacher() {
  if (!chemin.length) return;
  document.body.classList.remove('teinte');
  const ch = chemin;
  chemin = []; doigt = null;
  if (ch.length < 2) { boucleFermee = false; return; }
  const s = partie.s;
  const avant = { ...s.buts };
  const res = Moteur.jouer(s, ch);
  boucleFermee = false;
  if (!res) return;
  const now = performance.now(), coul = COUL[res.c];
  for (const r of res.retires) eclat(r.x, r.y, coul, res.boucle ? 12 : 9);
  for (const r of res.casses) { debris(r.x, r.y, ['#d2c9bf', '#958b80', '#5e564e'], 12); onde(r.x + 0.5, r.y + 0.5, '#d2c9bf', 0.8, 400); }
  for (const g of res.givre) debris(g.x, g.y, ['#ffffff', '#d6efff', '#9cd1ff'], 10);
  // Les points gagnés s'envolent du milieu du trait.
  const mx = ch.reduce((t, p) => t + p[0], 0) / ch.length + 0.5, my = ch.reduce((t, p) => t + p[1], 0) / ch.length + 0.5;
  textes.push({ x: mx, y: my, t: now, txt: '+' + res.gain, c: coul, gros: res.boucle || res.retires.length >= 7 });
  if (res.boucle) {
    flash = { t: now, c: coul };
    onde(mx, my, coul, Math.max(s.w, s.h) * 1.1, 700, 6);
    secousse = 9;
    bandeau(res.retires.length >= 12 ? 'Razzia !' : 'Boucle !', coul);
  } else if (res.retires.length >= 6) {
    secousse = 3;
    bandeau(['Bien vu !', 'Joli trait !', 'Superbe !', 'Quelle ligne !'][Math.floor(Math.random() * 4)], coul);
  }
  if (res.casses.length) { note(-5, 0.02, 0.25, 0.14, 'square'); souffle(0, 0.25, 0.1); }
  if (res.givre.length) souffle(0.03, 0.2, 0.06);
  // Les pastilles neuves partent d'au-dessus de leur colonne.
  for (let x = 0; x < s.w; x++) {
    let haut = -1;
    for (let y = 0; y < s.h; y++) if (s.g[y][x]) { haut = y; break; }
    for (let y = 0; y < s.h; y++) {
      const c = s.g[y][x];
      if (c && c.it && c.it.spawn && c.it.py === undefined) { c.it.py = haut - c.it.spawn - 0.2; c.it.vy = 0; delete c.it.spawn; }
    }
  }
  if (res.melange) setTimeout(() => bandeau('On mélange !', '#b18cff'), 500);
  data.tot.r += res.retires.length; if (res.boucle) data.tot.b++;
  const bump = new Set(Object.keys(s.buts).filter((k) => s.buts[k] !== avant[k]));
  if (bump.has(String(res.c))) envol(res.retires.map((r) => [r.x, r.y]), String(res.c), coul);
  if (bump.has('givre')) envol(res.givre.map((g) => [g.x, g.y]), 'givre', '#bfe3ff');
  if (bump.has('r')) envol(res.casses.map((g) => [g.x, g.y]), 'r', '#b3aba2');
  // Le compteur des coups baisse tout de suite, les objectifs quand les pastilles arrivent.
  const co = $('coups');
  coupsAff = s.coups; $('coups-n').textContent = s.coups; co.style.setProperty('--pc', (100 * s.coups) / s.coupsMax);
  co.classList.remove('tic'); void co.offsetWidth; co.classList.add('tic');
  setTimeout(() => { if (partie && partie.s === s) hud(bump); }, calme ? 0 : 550);
  aVerifier = true;
}
cv.addEventListener('pointerup', lacher);
cv.addEventListener('pointercancel', () => { chemin = []; doigt = null; boucleFermee = false; document.body.classList.remove('teinte'); });

// ---------- Effets ----------
function eclat(x, y, c, n) {
  if (calme) n = 0;
  for (let i = 0; i < n; i++) {
    const a = hasard(0, Math.PI * 2), v = hasard(2, 7);
    parts.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, vie: 0, max: hasard(0.4, 0.8), c, r: hasard(0.03, 0.08), type: i % 3 ? 'rond' : 'etin' });
  }
  onde(x + 0.5, y + 0.5, c, 0.75, 380);
}
function debris(x, y, couleurs, n) {
  if (calme) return;
  for (let i = 0; i < n; i++) {
    const a = hasard(0, Math.PI * 2), v = hasard(2, 6);
    parts.push({ x: x + 0.5 + hasard(-0.2, 0.2), y: y + 0.5 + hasard(-0.2, 0.2), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, vie: 0,
      max: hasard(0.5, 0.9), c: couleurs[i % couleurs.length], r: hasard(0.04, 0.09), rot: hasard(0, 6), vr: hasard(-10, 10), type: 'eclat' });
  }
}
function onde(x, y, c, r, duree, ep = 3) { if (!calme) ondes.push({ x, y, c, r, duree, t: performance.now(), ep }); }

// ---------- Boucle d'animation ----------
function boucle(now) {
  raf = requestAnimationFrame(boucle);
  if (!partie) return;
  const dt = Math.min(0.05, (now - dernier) / 1000);
  dernier = now;
  const s = partie.s;
  let bouge = false;
  for (const [x, y] of Moteur.cases(s)) {
    const it = s.g[y][x].it;
    if (!it) continue;
    if (it.py === undefined) it.py = y;
    if (it.py < y || it.vy) {
      it.vy = (it.vy || 0) + 60 * dt;
      it.py += it.vy * dt;
      if (it.py >= y) {
        it.py = y;
        if (it.vy > 3) it.sq = Math.min(1, it.vy / 14);
        it.vy = it.vy > 4 ? -it.vy * 0.2 : 0;
      }
      bouge = true;
    }
    if (it.sq) { it.sq *= Math.exp(-dt * 9); if (it.sq < 0.01) it.sq = 0; }
  }
  for (const p of parts) { p.vie += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; p.vx *= 0.97; if (p.rot !== undefined) p.rot += p.vr * dt; }
  parts = parts.filter((p) => p.vie < p.max);
  ondes = ondes.filter((o) => now - o.t < o.duree);
  textes = textes.filter((t) => now - t.t < 1000);
  // Étincelles au bout du doigt pendant le tracé.
  if (chemin.length && doigt && !calme && Math.random() < 0.6) {
    const c = COUL[Moteur.couleur(s, ...chemin[0])];
    parts.push({ x: doigt[0], y: doigt[1], vx: hasard(-2, 2), vy: hasard(-3, 0), vie: 0, max: hasard(0.25, 0.5), c, r: hasard(0.02, 0.05), type: 'etin' });
  }
  // Secousse du plateau après une boucle.
  if (secousse > 0.2) {
    secousse *= Math.exp(-dt * 10);
    $('plateau').style.transform = `translate(${hasard(-1, 1) * secousse}px,${hasard(-1, 1) * secousse}px)`;
  } else if (secousse) { secousse = 0; $('plateau').style.transform = ''; }
  // Le score défile jusqu'à sa vraie valeur.
  if (scoreAff !== s.score) {
    scoreAff += Math.max(1, (s.score - scoreAff) * Math.min(1, dt * 8));
    if (scoreAff > s.score) scoreAff = s.score;
    $('score').textContent = fmt(scoreAff);
  }
  if (!bouge && aVerifier && !chemin.length) { aVerifier = false; verifierFin(); }
  if (!bouge && !chemin.length && !Moteur.fini(s) && s.coups > 0) {
    inactif += dt;
    if (inactif > 9 && !indice) {
      const { traits, boucles } = Moteur.traits(s, 4);
      indice = boucles[0] || traits.sort((a, b) => b.length - a.length)[0] || null;
    }
  }
  dessiner(now);
}

function carreArrondi(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function dessiner(now) {
  const s = partie.s, W = cs * s.w, H = cs * s.h;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W + 2 * B, H + 2 * B);
  ctx.translate(B, B);
  const cChemin = chemin.length ? COUL[Moteur.couleur(s, ...chemin[0])] : null;
  // Boucle fermée en cours : le plateau se teinte de la couleur.
  if (boucleFermee) {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, cChemin + '55'); g.addColorStop(1, cChemin + '11');
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 90);
    carreArrondi(-B, -B, W + 2 * B, H + 2 * B, 28); ctx.fillStyle = g; ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (flash) {
    const a = 1 - (now - flash.t) / 600;
    if (a <= 0) flash = null;
    else { ctx.globalAlpha = a * a * 0.5; carreArrondi(-B, -B, W + 2 * B, H + 2 * B, 28); ctx.fillStyle = flash.c; ctx.fill(); ctx.globalAlpha = 1; }
  }
  // Emplacements vides et givre.
  for (const [x, y] of Moteur.cases(s)) {
    const c = s.g[y][x];
    if (c.givre) {
      const g = ctx.createLinearGradient(x * cs, y * cs, (x + 1) * cs, (y + 1) * cs);
      g.addColorStop(0, c.givre > 1 ? 'rgba(170,215,255,.75)' : 'rgba(225,243,255,.5)');
      g.addColorStop(1, c.givre > 1 ? 'rgba(90,150,230,.75)' : 'rgba(150,200,245,.4)');
      carreArrondi(x * cs + 3, y * cs + 3, cs - 6, cs - 6, cs * 0.24);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
      // Reflet qui passe lentement sur la glace.
      const k = ((now / 2600 + (x + y) * 0.13) % 1.6) - 0.3;
      if (k > 0 && k < 1 && !calme) {
        ctx.save(); carreArrondi(x * cs + 3, y * cs + 3, cs - 6, cs - 6, cs * 0.24); ctx.clip();
        const sx = x * cs + k * cs * 1.6 - cs * 0.3;
        const rg = ctx.createLinearGradient(sx - cs * 0.2, 0, sx + cs * 0.2, 0);
        rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.5, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(x * cs, y * cs, cs, cs); ctx.restore();
      }
      if (c.givre > 1) {
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath();
        ctx.moveTo(x * cs + cs * 0.2, y * cs + cs * 0.3); ctx.lineTo(x * cs + cs * 0.38, y * cs + cs * 0.18);
        ctx.moveTo(x * cs + cs * 0.62, y * cs + cs * 0.82); ctx.lineTo(x * cs + cs * 0.82, y * cs + cs * 0.66); ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.beginPath(); ctx.arc((x + 0.5) * cs, (y + 0.5) * cs, cs * 0.3, 0, 7); ctx.fill();
    }
  }
  // Trait en cours : halo lumineux puis cœur clair.
  if (chemin.length) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      chemin.forEach(([x, y], i) => { const px = (x + 0.5) * cs, py = (y + 0.5) * cs; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      if (doigt && !boucleFermee) ctx.lineTo(doigt[0] * cs, doigt[1] * cs);
    };
    ctx.shadowColor = cChemin; ctx.shadowBlur = 22;
    ctx.strokeStyle = cChemin; ctx.lineWidth = cs * 0.15; trace(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = cs * 0.045; trace(); ctx.stroke();
  }
  // Pastilles et pierres.
  const dans = new Set(chemin.map(([x, y]) => x + ',' + y));
  const r0 = cs * 0.22, coulBoucle = boucleFermee ? Moteur.couleur(s, ...chemin[0]) : -1;
  for (let x = 0; x < s.w; x++) {
    let haut = -1;
    for (let y = 0; y < s.h; y++) if (s.g[y][x]) { haut = y; break; }
    for (let y = 0; y < s.h; y++) {
      const c = s.g[y][x];
      if (!c || !c.it) continue;
      const it = c.it, py = it.py === undefined ? y : it.py;
      const alpha = Math.max(0, Math.min(1, py - haut + 1));
      if (!alpha) continue;
      ctx.globalAlpha = alpha;
      const cx = (x + 0.5) * cs, cy = (py + 0.5) * cs;
      const sq = it.sq || 0;
      if (it.t === 'r') {
        ctx.save(); ctx.translate(cx, cy + sq * r0 * 0.2); ctx.scale(1 + sq * 0.15, 1 - sq * 0.15);
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.moveTo(-r0 * 1.25, r0 * 0.6); ctx.lineTo(-r0 * 0.95, -r0 * 0.75); ctx.lineTo(r0 * 0.1, -r0 * 1.2);
        ctx.lineTo(r0 * 1.2, -r0 * 0.5); ctx.lineTo(r0 * 1.25, r0 * 0.75); ctx.lineTo(0, r0 * 1.15); ctx.closePath();
        const g = ctx.createLinearGradient(-r0, -r0, r0, r0);
        g.addColorStop(0, '#d2c9bf'); g.addColorStop(0.5, '#958b80'); g.addColorStop(1, '#4f4841');
        ctx.fillStyle = g; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(40,34,30,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
        ctx.moveTo(-r0 * 0.2, -r0 * 0.9); ctx.lineTo(r0 * 0.05, -r0 * 0.1); ctx.lineTo(-r0 * 0.35, r0 * 0.5); ctx.stroke();
        ctx.restore(); ctx.globalAlpha = 1;
        continue;
      }
      let k = 1 + (calme ? 0 : 0.025 * Math.sin(now / 650 + x * 0.9 + y * 1.7));
      const sel = dans.has(x + ',' + y);
      if (sel) k *= 1.22;
      if (it.c === coulBoucle) k *= 1.1 + 0.08 * Math.sin(now / 70 + x + y);
      if (indice && indice.some(([a, b]) => a === x && b === y)) k *= 1 + 0.15 * Math.max(0, Math.sin(now / 170));
      const S = cs * k, sx = 1 + sq * 0.22, sy = 1 - sq * 0.22;
      ctx.drawImage(sprites[it.c], cx - (S * sx) / 2, cy - (S * sy) / 2 + sq * r0 * 0.25, S * sx, S * sy);
      if (sel) {
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r0 * k + 4, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  // Ondes, particules et points gagnés.
  for (const o of ondes) {
    const k = (now - o.t) / o.duree, e = 1 - Math.pow(1 - k, 3);
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = o.c; ctx.lineWidth = o.ep * (1 - k) + 0.5;
    ctx.beginPath(); ctx.arc(o.x * cs, o.y * cs, Math.max(0, o.r * cs * e), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of parts) {
    const a = 1 - p.vie / p.max;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.c;
    if (p.type === 'eclat') {
      ctx.save(); ctx.translate(p.x * cs, p.y * cs); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.moveTo(-p.r * cs, -p.r * cs * 0.6); ctx.lineTo(p.r * cs, -p.r * cs * 0.2); ctx.lineTo(0, p.r * cs * 0.8); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (p.type === 'etin') {
      const r = p.r * cs * (0.5 + a);
      ctx.fillStyle = '#fff'; ctx.shadowColor = p.c; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(p.x * cs, p.y * cs - r * 2); ctx.lineTo(p.x * cs + r * 0.5, p.y * cs); ctx.lineTo(p.x * cs, p.y * cs + r * 2);
      ctx.lineTo(p.x * cs - r * 0.5, p.y * cs); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    } else {
      ctx.beginPath(); ctx.arc(p.x * cs, p.y * cs, p.r * cs * (0.4 + a * 0.6), 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const t of textes) {
    const k = (now - t.t) / 1000, e = 1 - Math.pow(1 - Math.min(1, k * 1.4), 3);
    ctx.globalAlpha = Math.max(0, k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
    ctx.font = `italic 900 ${Math.round(t.gros ? cs * 0.55 : cs * 0.4)}px -apple-system, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - Math.min(0.1, k - 0.15);
    ctx.save(); ctx.translate(Math.min(W - cs, Math.max(cs, t.x * cs)), Math.max(cs * 1.4, t.y * cs) - e * cs * 0.9); ctx.scale(sc, sc);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(13,11,26,.7)'; ctx.strokeText(t.txt, 0, 0);
    ctx.shadowColor = t.c; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.fillText(t.txt, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function bandeau(texte, c) {
  const el = document.createElement('div');
  el.className = 'bandeau'; el.textContent = texte; el.style.setProperty('--c', c);
  $('plateau').appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

// ---------- Confettis de victoire ----------
function confettis() {
  if (calme) return;
  const c = $('confettis'), x = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  c.hidden = false; c.width = innerWidth * d; c.height = innerHeight * d;
  const ps = [];
  for (let i = 0; i < 140; i++) {
    const gauche = i % 2;
    ps.push({ x: gauche ? -10 : innerWidth + 10, y: innerHeight * hasard(0.55, 0.85), vx: (gauche ? 1 : -1) * hasard(4, 13), vy: -hasard(10, 20),
      r: hasard(0, 6), vr: hasard(-12, 12), w: hasard(6, 11), h: hasard(3, 6), c: COUL[i % 5], rond: Math.random() < 0.3 });
  }
  const t0 = performance.now();
  let last = t0;
  const anim = (now) => {
    const dt = (Math.min(0.05, (now - last) / 1000) || 0.016) * 60; last = now;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.35 * dt; p.vx *= Math.pow(0.985, dt); p.vy *= Math.pow(0.99, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * 0.016 * dt;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 2));
      x.fillStyle = p.c;
      if (p.rond) { x.beginPath(); x.arc(0, 0, p.h, 0, 7); x.fill(); } else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      x.restore();
    }
    if (now - t0 < 3800) requestAnimationFrame(anim); else c.hidden = true;
  };
  requestAnimationFrame(anim);
}

// ---------- Fin de partie ----------
function verifierFin() {
  const { s, mode } = partie;
  const defi = mode.type === 'd';
  if (defi ? s.coups > 0 : !Moteur.fini(s)) return;
  const gagne = !defi && Moteur.gagne(s);
  const e = gagne ? Moteur.etoiles(s) : 0;
  if (gagne && s.coups) {
    // Les coups restants deviennent des points.
    textes.push({ x: s.w / 2, y: s.h / 2, t: performance.now(), txt: `+${s.coups * 50} bonus`, c: '#ffd23f', gros: true });
    s.score += s.coups * 50;
  }
  hud();
  data.tot.p++;
  data.hist.push({ m: mode.type, n: mode.n, d: aujourdhui(), w: defi || gagne ? 1 : 0, s: s.score, e, k: s.coupsMax - s.coups });
  if (data.hist.length > 400) data.hist = data.hist.slice(-400);
  let record = false;
  if (defi) { record = s.score > (data.defi[mode.iso] || 0); if (record) data.defi[mode.iso] = s.score; }
  else if (gagne && e > (data.niv[mode.n] || 0)) data.niv[mode.n] = e;
  sauver();

  const d = $('fin');
  if (defi) {
    $('fin-haut').innerHTML = `<div class="gros">${fmt(s.score)}</div>`;
    $('fin-titre').textContent = record ? 'Record du jour !' : 'Défi terminé';
    $('fin-texte').textContent = `${s.relies} pastilles reliées, ${s.boucles} boucle${s.boucles > 1 ? 's' : ''}. Ton meilleur du jour : ${fmt(data.defi[mode.iso])} points.`;
    $('fin-boutons').innerHTML = '<button class="btn" data-f="partager">Partager mon score</button><button class="btn secondary" data-f="rejouer">Rejouer le défi</button><button class="btn secondary" data-f="menu">Menu</button>';
  } else if (gagne) {
    $('fin-haut').innerHTML = `<div class="etoiles">${[1, 2, 3].map((i) => `<span class="${i <= e ? 'on' : ''}">★</span>`).join('')}</div>`;
    $('fin-titre').textContent = ['', 'Réussi !', 'Bravo !', 'Parfait !'][e];
    $('fin-texte').textContent = `Niveau ${mode.n} terminé avec ${s.coups} coup${s.coups > 1 ? 's' : ''} d'avance. ${fmt(s.score)} points.`;
    const suite = mode.n < NIVEAUX.length;
    $('fin-boutons').innerHTML = (suite ? `<button class="btn" data-f="suivant">Niveau ${mode.n + 1} ›</button>` : '<p>🎉 Tu as fini tous les niveaux !</p>') +
      '<button class="btn secondary" data-f="rejouer">Rejouer</button><button class="btn secondary" data-f="menu">Niveaux</button>';
  } else {
    $('fin-haut').innerHTML = '<div style="font-size:3rem">😬</div>';
    $('fin-titre').textContent = 'Plus de coups !';
    const reste = Object.entries(s.buts).filter(([, v]) => v > 0)
      .map(([k, v]) => `${v} ${k === 'givre' ? (v > 1 ? 'couches de givre' : 'couche de givre') : k === 'r' ? (v > 1 ? 'pierres' : 'pierre') : NOMS[k]}`);
    $('fin-texte').textContent = `Il manquait : ${reste.join(', ')}.`;
    $('fin-boutons').innerHTML = '<button class="btn" data-f="rejouer">Réessayer</button><button class="btn secondary" data-f="menu">Niveaux</button>';
  }
  setTimeout(() => {
    if (!partie || partie.s !== s) return;
    if (gagne || record) { sonGagne(); confettis(); } else if (defi) sonGagne(); else sonPerdu();
    d.showModal();
  }, gagne ? 900 : defi ? 500 : 350);
}

$('fin').onclick = async (e) => {
  const b = e.target.closest('[data-f]');
  if (!b) return;
  const f = b.dataset.f, mode = partie && partie.mode;
  if (f === 'partager') {
    const s = partie.s;
    const jour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const text = `Point à la ligne · défi du ${jour}\n${EMOJI.join('')} ${fmt(data.defi[mode.iso])} points en ${DEFI_COUPS} coups (${s.boucles} boucle${s.boucles > 1 ? 's' : ''})\n${location.origin}${location.pathname}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); b.textContent = 'Copié ✓'; }
    } catch {}
    return;
  }
  $('fin').close();
  if (f === 'menu') menu();
  if (f === 'rejouer') lancer(mode);
  if (f === 'suivant') lancer({ type: 'n', n: mode.n + 1 });
};

// ---------- Statistiques ----------
function statsHtml(tab) {
  const h = data.hist;
  if (tab === 'niv') {
    const parts = h.filter((x) => x.m === 'n');
    const faits = Object.keys(data.niv).length, etoiles = Object.values(data.niv).reduce((t, e) => t + e, 0);
    let html = Stats.tiles([
      { v: `${faits}<small>/${NIVEAUX.length}</small>`, l: 'niveaux réussis', c: 'blue' },
      { v: `★ ${etoiles}`, l: `étoiles sur ${NIVEAUX.length * 3}`, c: 'yellow' },
      { v: parts.length, l: parts.length > 1 ? 'parties jouées' : 'partie jouée', c: 'lilac' },
      { v: Stats.pct(parts.filter((x) => x.w).length, parts.length) + ' %', l: 'de victoires', c: 'green' },
      { v: fmt(data.tot.r), l: 'pastilles reliées', c: 'orange' },
      { v: fmt(data.tot.b), l: 'boucles fermées', c: 'pink' },
    ]);
    const grille = NIVEAUX.map((n, i) => {
      const e = data.niv[i + 1] || 0, essais = parts.filter((x) => x.n === i + 1).length;
      return `<div style="background:${e ? 'var(--st-plain)' : 'transparent'};border:1.5px ${e ? 'solid' : 'dashed'} var(--st-track);border-radius:12px;padding:6px 2px;text-align:center">
        <b style="display:block;font-size:.95rem">${i + 1}</b><span style="font-size:.62rem;color:#e0a800">${e ? etoilesTxt(e) : essais ? essais + ' ess.' : ''}</span></div>`;
    }).join('');
    html += Stats.card('Étoiles par niveau', `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${grille}</div>`);
    if (parts.length) {
      html += Stats.card('Dernières parties', Stats.list(parts.slice(-10).reverse().map((x) => ({
        left: `Niveau ${x.n} · ${NIVEAUX[x.n - 1].nom}`,
        sub: `${new Date(x.d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · ${x.k} coups · ${fmt(x.s)} pts`,
        right: x.w ? etoilesTxt(x.e) : 'Perdu', c: x.w ? (x.e === 3 ? 'yellow' : 'green') : 'orange',
      }))));
    }
    return html;
  }
  const jours = Object.keys(data.defi).sort();
  if (!jours.length) return Stats.empty('Joue le défi du jour pour voir tes scores ici. 🎯');
  const scores = jours.map((j) => data.defi[j]);
  // Série : jours d'affilée jusqu'à aujourd'hui (ou hier si le défi du jour n'est pas encore joué).
  let serie = 0;
  const d = new Date();
  if (!data.defi[isoDu(d)]) d.setDate(d.getDate() - 1);
  while (data.defi[isoDu(d)]) { serie++; d.setDate(d.getDate() - 1); }
  const niveau = (v) => (v >= 1500 ? 'red' : v >= 1000 ? 'orange' : v >= 600 ? 'yellow' : 'lilac');
  let html = Stats.tiles([
    { v: fmt(Math.max(...scores)), l: 'meilleur score', c: 'yellow', wide: true, sub: new Date(jours[scores.indexOf(Math.max(...scores))] + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) },
    { v: fmt(Math.round(scores.reduce((t, x) => t + x, 0) / scores.length)), l: 'score moyen', c: 'blue' },
    { v: jours.length, l: jours.length > 1 ? 'défis joués' : 'défi joué', c: 'green' },
    { v: '🔥 ' + serie, l: 'jours d’affilée', c: 'orange' },
    { v: fmt(h.filter((x) => x.m === 'd').length), l: 'parties de défi', c: 'pink' },
  ]);
  const days = {};
  for (const j of jours) days[j] = { c: niveau(data.defi[j]) };
  const today = new Date();
  const from = new Date(Math.min(new Date(jours[0] + 'T12:00:00'), new Date(today.getFullYear(), today.getMonth(), 1, 12)));
  html += Stats.card('Calendrier des défis', Stats.cal(days, isoDu(from), aujourdhui())
    + Stats.legend([['lilac', 'moins de 600'], ['yellow', '600 à 999'], ['orange', '1 000 à 1 499'], ['red', '1 500 et plus']]), 'Ton meilleur score de chaque jour.');
  const last = jours.slice(-14);
  html += Stats.card('Deux dernières semaines', Stats.cols(last.map((j) => ({
    label: String(+j.slice(8)), value: data.defi[j], text: data.defi[j] >= 1000 ? (data.defi[j] / 1000).toFixed(1).replace('.', ',') + 'k' : data.defi[j],
    c: niveau(data.defi[j]), hi: j === aujourdhui(),
  }))));
  return html;
}

$('btn-stats').onclick = () => Stats.open({
  title: '📊 Point à la ligne',
  tabs: [{ id: 'niv', label: 'Niveaux' }, { id: 'defi', label: 'Défi du jour' }],
  tab: partie && partie.mode.type === 'd' ? 'defi' : 'niv',
  render: statsHtml,
});

// ?niveau=N ouvre directement un niveau (pratique pour tester), ?defi ouvre le défi du jour.
const q = new URLSearchParams(location.search);
if (q.has('defi')) lancer({ type: 'd' });
else if (q.get('niveau')) lancer({ type: 'n', n: Math.max(1, Math.min(NIVEAUX.length, +q.get('niveau'))) });
else menu();
