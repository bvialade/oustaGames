// Point à la ligne : menu, rendu du plateau sur un canvas, glisser du doigt, sons, sauvegarde et statistiques.
// Les règles sont dans moteur.js, les niveaux dans niveaux.js.
const $ = (id) => document.getElementById(id);
const COUL = ['#ff5a36', '#2154d6', '#ffbf1f', '#0f9d6b', '#9b6bff'];
const NOMS = ['corail', 'bleu', 'soleil', 'menthe', 'lilas'];
const EMOJI = ['🟠', '🔵', '🟡', '🟢', '🟣'];
const CLE = 'ousta.points';
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const fmt = (n) => n.toLocaleString('fr-FR');
const etoilesTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------- Sons (synthétisés, rien à télécharger) ----------
let ac = null;
function audio() {
  if (!data.son) return null;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function note(i, quand = 0, duree = 0.16, vol = 0.18, type = 'sine') {
  const a = audio();
  if (!a) return;
  const gamme = [0, 2, 4, 7, 9];
  const f = 392 * Math.pow(2, gamme[((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));
  const t = a.currentTime + quand;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + duree + 0.02);
}
const sonBoucle = () => [0, 2, 4, 5, 7].forEach((n, k) => note(n + 3, k * 0.05, 0.3, 0.14, 'triangle'));
const sonGagne = () => [0, 2, 4, 5, 7, 10].forEach((n, k) => note(n, k * 0.09, 0.35, 0.15, 'triangle'));
const sonPerdu = () => [4, 2, 0, -3].forEach((n, k) => note(n, k * 0.14, 0.3, 0.12, 'triangle'));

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
    h += `<button class="niv${e ? ' fait' : ''}${ouvert ? '' : ' lock'}${n === suivant ? ' next' : ''}" data-n="${n}" style="animation-delay:${i * 15}ms">
      ${ouvert ? n : '🔒'}<small>${e ? '★'.repeat(e) : ''}</small></button>`;
  });
  box.innerHTML = h;
  const tot = Object.values(data.niv).reduce((t, e) => t + e, 0);
  $('total-etoiles').textContent = `★ ${tot} / ${NIVEAUX.length * 3}`;
  const best = data.defi[aujourdhui()];
  $('defi-tag').textContent = best ? `Ton meilleur : ${fmt(best)} pts` : 'Nouveau défi';
  $('defi-sub').textContent = best ? 'Encore une partie pour battre ton score ? 20 coups, le même plateau pour toute la famille.'
    : '20 coups pour faire le meilleur score. Le même plateau pour toute la famille.';
  $('btn-son').textContent = data.son ? '🔊 Sons activés' : '🔇 Sons coupés';
  scrollTo(0, 0);
}

$('niveaux').onclick = (e) => {
  const b = e.target.closest('.niv');
  if (!b) return;
  const n = +b.dataset.n;
  if (!niveauOuvert(n)) { bandeau('Termine le niveau ' + (n - 1) + ' d’abord', '#1a1a1a'); return; }
  lancer({ type: 'n', n });
};
$('btn-defi').onclick = () => lancer({ type: 'd' });
$('btn-son').onclick = () => { data.son = !data.son; sauver(); menu(); if (data.son) note(4); };
$('btn-menu').onclick = menu;
$('btn-rejouer').onclick = () => lancer(partie.mode);
$('retour').onclick = (e) => { if (!$('partie').hidden) { e.preventDefault(); menu(); } };

// ---------- Partie ----------
const cv = $('jeu'), ctx = cv.getContext('2d');
let partie = null; // { mode, s, niveau }
let cs = 60, dpr = 1;
let chemin = [], doigt = null, boucleFermee = false;
let effets = [], flash = null, raf = 0, aVerifier = false, inactif = 0, indice = null, dernier = 0;

function lancer(mode) {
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
  chemin = []; doigt = null; boucleFermee = false; effets = []; flash = null; aVerifier = false; indice = null; inactif = 0;
  $('menu').hidden = true; $('partie').hidden = false;
  $('nom').innerHTML = mode.type === 'd'
    ? `<b>Défi du jour</b>${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
    : `<b>Niveau ${mode.n}</b>${niveau.nom}`;
  // Les pastilles du départ tombent en cascade.
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.g[y][x];
    if (c && c.it) { c.it.py = y - s.h - 0.5 - (s.w - x) * 0.15; c.it.vy = 0; }
  }
  if (calme) for (const [x, y] of Moteur.cases(s)) s.g[y][x].it.py = y;
  taille();
  hud();
  scrollTo(0, 0);
  if (!raf) { dernier = performance.now(); raf = requestAnimationFrame(boucle); }
}

function arreter() { if (raf) cancelAnimationFrame(raf); raf = 0; partie = null; }

function taille() {
  if (!partie) return;
  const s = partie.s;
  const dispo = Math.min($('plateau').clientWidth || 360, 460);
  const hauteurDispo = Math.max(280, innerHeight - 260);
  cs = Math.floor(Math.min(dispo / s.w, hauteurDispo / s.h, 74));
  dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = cs * s.w * dpr; cv.height = cs * s.h * dpr;
  cv.style.width = cs * s.w + 'px'; cv.style.height = cs * s.h + 'px';
}
addEventListener('resize', taille);

function hud(bump) {
  const s = partie.s, defi = partie.mode.type === 'd';
  $('coups-n').textContent = s.coups;
  $('coups').classList.toggle('alerte', s.coups <= 3 && s.coups > 0 && !Moteur.gagne(s));
  $('score').textContent = fmt(s.score);
  if (defi) {
    const best = data.defi[partie.mode.iso];
    $('buts').innerHTML = `<div class="but"><i style="--c:#ffbf1f">★</i><span>${best ? 'Ton meilleur du jour : ' + fmt(best) : 'Fais le plus de points possible'}</span></div>`;
    return;
  }
  const b = s.buts, init = partie.niveau.buts;
  let h = '';
  for (const k in init) {
    const v = b[k];
    const ic = k === 'givre' ? '<i class="givre"></i>' : k === 'r' ? '<i class="roc"></i>' : `<i style="--c:${COUL[k]}"></i>`;
    h += `<div class="but${v <= 0 ? ' ok' : ''}${bump && bump.has(k) ? ' bump' : ''}" data-k="${k}">${ic}<span>${Math.max(0, v)}</span></div>`;
  }
  $('buts').innerHTML = h;
  if (bump) setTimeout(() => document.querySelectorAll('.but.bump').forEach((e) => e.classList.remove('bump')), 180);
}

// ---------- Glisser du doigt ----------
function caseSous(e, strict) {
  const r = cv.getBoundingClientRect();
  const fx = (e.clientX - r.left) / cs, fy = (e.clientY - r.top) / cs;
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
  if (!partie || Moteur.fini(partie.s) && partie.mode.type === 'n' || partie.s.coups <= 0 || enMouvement()) return;
  audio();
  const c = caseSous(e, false);
  if (!c || Moteur.couleur(partie.s, c[0], c[1]) < 0) return;
  cv.setPointerCapture(e.pointerId);
  chemin = [[c[0], c[1]]]; boucleFermee = false; doigt = [c[2], c[3]]; indice = null; inactif = 0;
  note(0, 0, 0.1, 0.1);
});

cv.addEventListener('pointermove', (e) => {
  if (!chemin.length) return;
  const c = caseSous(e, true);
  const r = cv.getBoundingClientRect();
  doigt = [(e.clientX - r.left) / cs, (e.clientY - r.top) / cs];
  if (!c) return;
  const [x, y] = c, s = partie.s;
  const der = chemin[chemin.length - 1], avant = chemin[chemin.length - 2];
  if (x === der[0] && y === der[1]) return;
  // Retour en arrière : on défait le dernier segment.
  if (avant && x === avant[0] && y === avant[1]) {
    chemin.pop();
    if (boucleFermee) boucleFermee = false;
    note(chemin.length - 1, 0, 0.08, 0.08);
    return;
  }
  if (boucleFermee) return;
  if (Math.abs(x - der[0]) + Math.abs(y - der[1]) !== 1) return;
  if (Moteur.couleur(s, x, y) !== Moteur.couleur(s, ...chemin[0])) return;
  const deja = chemin.findIndex(([a, b]) => a === x && b === y);
  if (deja >= 0) {
    if (chemin.length - deja < 4) return;
    chemin.push([x, y]); boucleFermee = true; sonBoucle();
    return;
  }
  chemin.push([x, y]);
  note(chemin.length - 1);
});

function lacher() {
  if (!chemin.length) return;
  const ch = chemin;
  chemin = []; doigt = null;
  if (ch.length < 2) { boucleFermee = false; return; }
  const s = partie.s;
  const avant = { ...s.buts };
  const res = Moteur.jouer(s, ch);
  boucleFermee = false;
  if (!res) return;
  const t = performance.now();
  for (const r of res.retires) effets.push({ t, x: r.x, y: r.y, c: COUL[r.it.c], type: 'pop' });
  for (const r of res.casses) effets.push({ t, x: r.x, y: r.y, type: 'roc' });
  for (const g of res.givre) effets.push({ t, x: g.x, y: g.y, type: 'givre' });
  if (res.boucle) { flash = { t, c: COUL[res.c] }; bandeau(res.retires.length >= 12 ? 'Razzia !' : 'Boucle !', COUL[res.c]); }
  else if (res.retires.length >= 7) bandeau(['Bien vu !', 'Joli trait !', 'Superbe !'][Math.floor(Math.random() * 3)], COUL[res.c]);
  if (res.casses.length) note(-5, 0.02, 0.2, 0.15, 'square');
  // Les pastilles neuves partent d'au-dessus de leur colonne.
  for (const p of res.nouveaux) p.vy = 0;
  for (let x = 0; x < s.w; x++) {
    let haut = -1;
    for (let y = 0; y < s.h; y++) if (s.g[y][x]) { haut = y; break; }
    for (let y = 0; y < s.h; y++) {
      const c = s.g[y][x];
      if (c && c.it && c.it.spawn && c.it.py === undefined) { c.it.py = haut - c.it.spawn; delete c.it.spawn; }
    }
  }
  if (res.melange) setTimeout(() => bandeau('Plus de coup : on mélange', '#1a1a1a'), 500);
  data.tot.r += res.retires.length; if (res.boucle) data.tot.b++;
  const bump = new Set(Object.keys(s.buts).filter((k) => s.buts[k] !== avant[k]));
  hud(bump);
  aVerifier = true;
}
cv.addEventListener('pointerup', lacher);
cv.addEventListener('pointercancel', () => { chemin = []; doigt = null; boucleFermee = false; });

// ---------- Dessin ----------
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
      it.vy = (it.vy || 0) + 55 * dt;
      it.py += it.vy * dt;
      if (it.py >= y) { it.py = y; it.vy = it.vy > 4 ? -it.vy * 0.22 : 0; }
      bouge = true;
    }
  }
  effets = effets.filter((f) => now - f.t < 600);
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

function rond(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
function carreArrondi(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const sombre = matchMedia('(prefers-color-scheme: dark)');

function dessiner(now) {
  const s = partie.s;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cs * s.w, cs * s.h);
  const fond = sombre.matches ? '#2e2b27' : '#efe9dd';
  // Cases : un léger creux par case, et le givre.
  for (const [x, y] of Moteur.cases(s)) {
    const c = s.g[y][x];
    carreArrondi(x * cs + 3, y * cs + 3, cs - 6, cs - 6, cs * 0.26);
    ctx.fillStyle = fond; ctx.fill();
    if (c.givre) {
      const g = ctx.createLinearGradient(x * cs, y * cs, (x + 1) * cs, (y + 1) * cs);
      g.addColorStop(0, c.givre > 1 ? '#a9d2f7' : '#e2f2ff'); g.addColorStop(1, c.givre > 1 ? '#6aa9e6' : '#a8d2f6');
      carreArrondi(x * cs + 3, y * cs + 3, cs - 6, cs - 6, cs * 0.26);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x * cs + cs * 0.18, y * cs + cs * 0.34); ctx.lineTo(x * cs + cs * 0.34, y * cs + cs * 0.18);
      ctx.moveTo(x * cs + cs * 0.66, y * cs + cs * 0.84); ctx.lineTo(x * cs + cs * 0.84, y * cs + cs * 0.66);
      if (c.givre > 1) { ctx.moveTo(x * cs + cs * 0.18, y * cs + cs * 0.52); ctx.lineTo(x * cs + cs * 0.52, y * cs + cs * 0.18); }
      ctx.stroke();
    }
  }
  // Boucle fermée en cours : le plateau se teinte de la couleur.
  const cChemin = chemin.length ? COUL[Moteur.couleur(s, ...chemin[0])] : null;
  if (boucleFermee) {
    ctx.globalAlpha = 0.16 + 0.06 * Math.sin(now / 90);
    ctx.fillStyle = cChemin; ctx.fillRect(0, 0, cs * s.w, cs * s.h);
    ctx.globalAlpha = 1;
  }
  if (flash) {
    const a = 1 - (now - flash.t) / 500;
    if (a <= 0) flash = null;
    else { ctx.globalAlpha = a * 0.35; ctx.fillStyle = flash.c; ctx.fillRect(0, 0, cs * s.w, cs * s.h); ctx.globalAlpha = 1; }
  }
  // Trait en cours.
  if (chemin.length) {
    ctx.strokeStyle = cChemin; ctx.lineWidth = cs * 0.13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    chemin.forEach(([x, y], i) => { const px = (x + 0.5) * cs, py = (y + 0.5) * cs; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    if (doigt && !boucleFermee) ctx.lineTo(doigt[0] * cs, doigt[1] * cs);
    ctx.stroke();
  }
  // Pastilles et pierres.
  const dans = new Set(chemin.map(([x, y]) => x + ',' + y));
  const r0 = cs * 0.22;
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
      if (it.t === 'r') {
        ctx.beginPath();
        ctx.moveTo(cx - r0 * 1.2, cy + r0 * 0.6); ctx.lineTo(cx - r0 * 0.9, cy - r0 * 0.7); ctx.lineTo(cx + r0 * 0.1, cy - r0 * 1.15);
        ctx.lineTo(cx + r0 * 1.15, cy - r0 * 0.5); ctx.lineTo(cx + r0 * 1.2, cy + r0 * 0.7); ctx.lineTo(cx, cy + r0 * 1.1); ctx.closePath();
        const g = ctx.createRadialGradient(cx - r0 * 0.4, cy - r0 * 0.5, r0 * 0.1, cx, cy, r0 * 1.4);
        g.addColorStop(0, '#b9b0a6'); g.addColorStop(1, '#6a6158');
        ctx.fillStyle = g; ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }
      let r = r0;
      if (dans.has(x + ',' + y)) r *= 1.18;
      if (boucleFermee && it.c === Moteur.couleur(s, ...chemin[0])) r *= 1.08 + 0.06 * Math.sin(now / 80);
      if (indice && indice.some(([a, b]) => a === x && b === y)) r *= 1 + 0.12 * Math.max(0, Math.sin(now / 180));
      rond(cx, cy, r, COUL[it.c]);
      rond(cx - r * 0.32, cy - r * 0.35, r * 0.28, 'rgba(255,255,255,.35)');
      ctx.globalAlpha = 1;
    }
  }
  // Effets : pastilles qui éclatent, pierres et givre qui se brisent.
  for (const f of effets) {
    const k = (now - f.t) / 600, cx = (f.x + 0.5) * cs, cy = (f.y + 0.5) * cs;
    if (f.type === 'pop') {
      ctx.globalAlpha = Math.max(0, 1 - k * 1.6);
      rond(cx, cy, r0 * (1 - k), f.c);
      ctx.globalAlpha = Math.max(0, 0.7 - k);
      ctx.strokeStyle = f.c; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r0 * (1 + k * 1.6), 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.fillStyle = f.type === 'roc' ? '#857b70' : '#cfe8ff';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + f.x, d = cs * 0.15 + k * cs * 0.45;
        ctx.fillRect(cx + Math.cos(a) * d - 3, cy + Math.sin(a) * d + k * k * cs * 0.5 - 3, 6, 6);
      }
    }
    ctx.globalAlpha = 1;
  }
}

function bandeau(texte, c) {
  const el = document.createElement('div');
  el.className = 'bandeau'; el.textContent = texte; el.style.setProperty('--c', c);
  ($('partie').hidden ? document.body : $('plateau')).appendChild(el);
  if ($('partie').hidden) { el.style.position = 'fixed'; }
  setTimeout(() => el.remove(), 1150);
}

// ---------- Fin de partie ----------
function verifierFin() {
  const { s, mode } = partie;
  const defi = mode.type === 'd';
  if (defi ? s.coups > 0 : !Moteur.fini(s)) return;
  const gagne = !defi && Moteur.gagne(s);
  const e = gagne ? Moteur.etoiles(s) : 0;
  if (gagne) s.score += s.coups * 50;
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
    sonGagne();
    $('fin-haut').innerHTML = `<div class="gros">${fmt(s.score)}</div>`;
    $('fin-titre').textContent = record ? 'Record du jour\u00a0!' : 'Défi terminé';
    $('fin-texte').textContent = `${s.relies} pastilles reliées, ${s.boucles} boucle${s.boucles > 1 ? 's' : ''}. Ton meilleur du jour : ${fmt(data.defi[mode.iso])} points.`;
    $('fin-boutons').innerHTML = '<button class="btn" data-f="partager">Partager mon score</button><button class="btn secondary" data-f="rejouer">Rejouer le défi</button><button class="btn secondary" data-f="menu">Menu</button>';
  } else if (gagne) {
    sonGagne();
    $('fin-haut').innerHTML = `<div class="etoiles">${[1, 2, 3].map((i) => `<span class="${i <= e ? 'on' : ''}">★</span>`).join('')}</div>`;
    $('fin-titre').textContent = ['', 'Réussi !', 'Bravo !', 'Parfait !'][e];
    $('fin-texte').textContent = `Niveau ${mode.n} terminé avec ${s.coups} coup${s.coups > 1 ? 's' : ''} d'avance. ${fmt(s.score)} points.`;
    const suite = mode.n < NIVEAUX.length;
    $('fin-boutons').innerHTML = (suite ? `<button class="btn" data-f="suivant">Niveau ${mode.n + 1} ›</button>` : '<p>🎉 Tu as fini tous les niveaux !</p>') +
      '<button class="btn secondary" data-f="rejouer">Rejouer</button><button class="btn secondary" data-f="menu">Niveaux</button>';
  } else {
    sonPerdu();
    $('fin-haut').innerHTML = '<div class="gros">😬</div>';
    $('fin-titre').textContent = 'Plus de coups !';
    const reste = Object.entries(s.buts).filter(([, v]) => v > 0)
      .map(([k, v]) => `${v} ${k === 'givre' ? (v > 1 ? 'couches de givre' : 'couche de givre') : k === 'r' ? (v > 1 ? 'pierres' : 'pierre') : NOMS[k]}`);
    $('fin-texte').textContent = `Il manquait : ${reste.join(', ')}.`;
    $('fin-boutons').innerHTML = '<button class="btn" data-f="rejouer">Réessayer</button><button class="btn secondary" data-f="menu">Niveaux</button>';
  }
  setTimeout(() => d.showModal(), gagne || defi ? 450 : 300);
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
