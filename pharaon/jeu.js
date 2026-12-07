// Néfertiti : deviner un mot à partir d'indices d'un seul mot qui s'allument sur des écrans cathodiques.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE').replace(/[^A-Z]/g, '');
const PTS = [50, 40, 30, 20, 10, 5];
const ETAGES = [[0, 1, 2, 3], [4, 5, 6], [7, 8], [9]]; // de bas en haut
const VAL = [20, 20, 20, 20, 40, 40, 40, 60, 60, 0];   // le sommet double la finale
const DUREE = 90;
const ORIGINE = new Date(2026, 11, 1, 12);

// ---------- Mémoire (localStorage ousta.pharaon) ----------
const KEY = 'ousta.pharaon';
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
S.jours = S.jours || {}; S.hist = S.hist || []; S.libre = S.libre || { parties: 0, best: 0 }; S.duo = S.duo || { manches: 0, best: 0 };
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const AUJ = iso(new Date());
const NUM = Math.round((new Date(AUJ + 'T12:00:00') - ORIGINE) / 864e5) + 1; // numéro de l'émission

function noter(m, n, ok, mode) {
  S.hist.push({ d: AUJ, m, n, ok: ok ? 1 : 0, mode });
  if (S.hist.length > 800) S.hist = S.hist.slice(-800);
}

// ---------- Tirage ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function melange(n, seed) { const r = rng(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// 15 mots par émission (5 manches + 10 de finale), pris dans un ordre mélangé par cycle pour éviter les redites.
function motsDuJour(num) {
  const N = MOTS.length, out = [];
  for (let k = 0; out.length < 15; k++) {
    const p = (num - 1) * 15 + k, cycle = Math.floor(p / N), i = melange(N, 9001 + cycle)[p % N];
    if (!out.includes(i)) out.push(i);
  }
  return out;
}
const libresVus = [];
function motLibre() {
  let i, essais = 0;
  do { i = Math.floor(Math.random() * MOTS.length); essais++; } while (libresVus.includes(i) && essais < 50);
  libresVus.push(i); if (libresVus.length > 60) libresVus.shift();
  return i;
}

// ---------- Utilitaires d'affichage ----------
const tv = (inner, cls = '', extra = '') => `<div class="tv ${extra}"><div class="sc ${cls}"><span>${inner}</span></div></div>`;
function lettres(mot, montrer, cls) {
  let k = 0;
  return [...mot.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()].map((c) => {
    if (!/[A-Z]/.test(c)) return `<i class="t">${esc(c)}</i>`;
    const vu = montrer || k === 0; k++;
    return `<i class="${vu ? 'l' : ''}" style="--k:${k}">${vu ? c : ''}</i>`;
  }).join('');
}
function bon(prop, mot) {
  const p = norm(prop), m = norm(mot);
  if (!p) return false;
  return p === m || p === m + 'S' || p === m + 'X' || p + 'S' === m || p + 'X' === m;
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); }
function secoue(el) { el.classList.remove('secoue'); void el.offsetWidth; el.classList.add('secoue'); }
function voir(id) {
  for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id;
  document.body.classList.toggle('en-jeu', id !== 'menu');
  scrollTo(0, 0);
}

// ---------- Accueil ----------
function menu() {
  arreterChronos();
  voir('menu');
  const r = (n) => `<div class="rang">${n}</div>`;
  $('#pyr-menu').innerHTML = r(tv('<b class="etoile">★</b><b class="sapin">🎄</b>'))
    + r(tv('N') + tv('?', 'neige'))
    + r(tv('', 'neige') + tv('É') + tv('', 'neige'));
  const j = S.jours[AUJ];
  $('#jour-l').innerHTML = j && j.fini
    ? `L'émission n°${NUM} · ${j.score} pts<small>Déjà jouée aujourd'hui : revoir le générique</small>`
    : j ? `Reprendre l'émission n°${NUM}<small>${j.res.length} mot${j.res.length > 1 ? 's' : ''} sur 5 · ${j.score} pts</small>`
      : `L'émission du jour<small>N°${NUM} · 5 mots puis l'ascension finale · la même pour tous</small>`;
}

// ---------- Manche ----------
let M = null; // { mode, idx, n (indices allumés), essais, fini }
function lancerJour() {
  let j = S.jours[AUJ];
  if (j && j.fini) return bilan();
  if (!j) { j = S.jours[AUJ] = { num: NUM, score: 0, res: [], fin: null, fini: false }; save(); }
  if (j.fin) return finirFinale(true);           // la finale avait été quittée : elle s'arrête là
  if (j.res.length >= 5) return finale();
  manche('jour', motsDuJour(NUM)[j.res.length]);
}
let L = { score: 0, mots: 0, trouves: 0 };

function manche(mode, idx) {
  M = { mode, idx, n: 1, essais: [], fini: false };
  voir('manche');
  $('#m-in').value = '';
  dessinerManche(true);
}
function dessinerManche(anim) {
  const [mot, ind] = MOTS[M.idx];
  if (M.mode === 'jour') {
    const j = S.jours[AUJ];
    $('#m-pos').innerHTML = `Mot <b>${j.res.length + (M.fini ? 0 : 1)}</b> / 5`;
    $('#m-total').innerHTML = `Total <b>${j.score}</b> pts`;
  } else {
    $('#m-pos').innerHTML = `Trouvés <b>${L.trouves}</b> / ${L.mots + (M.fini ? 0 : 1)}`;
    $('#m-total').innerHTML = `Total <b>${L.score}</b> pts`;
  }
  $('#m-pts span').textContent = M.fini ? (M.gagne ? '+' + M.gagne : '0') : PTS[M.n - 1];
  $('#m-pts em').textContent = M.fini ? 'GAGNÉ' : 'EN JEU';
  const le = $('#m-lettres');
  le.className = 'lettres' + (M.fini ? (M.gagne ? ' gagne' : ' perdu') : '');
  le.innerHTML = lettres(mot, M.fini);
  le.style.setProperty('--w', Math.min(30, Math.floor((Math.min(innerWidth, 480) - 32) / mot.length) - 4) + 'px');
  $('#m-info').textContent = M.fini ? '' : `${norm(mot).length} lettres · la 1re est offerte`;
  $('#m-grille').innerHTML = ind.map((w, i) => {
    const lit = i < M.n || M.fini;
    const html = lit ? tv(esc(w).toUpperCase(), '', (i === M.n - 1 && !M.fini ? 'vise ' : '') + (anim && i === M.n - 1 ? 'allume' : '')) : tv('?', 'neige');
    return html.replace('<div class="sc', `<span class="n${lit ? '' : ' p'}">${i + 1}</span><div class="sc`);
  }).join('');
  $('#m-essais').innerHTML = M.essais.map((e) => `<span>✗ ${esc(e)}</span>`).join('');
  $('#m-indice').disabled = M.n >= 6;
  $('#m-indice').style.opacity = M.n >= 6 ? .4 : 1;
  $('#m-jeu').hidden = M.fini;
  $('#m-fin').hidden = !M.fini;
}
function proposer(e) {
  e.preventDefault();
  if (!M || M.fini) return;
  const inp = $('#m-in'), v = inp.value.trim();
  if (!v) return;
  inp.value = '';
  if (bon(v, MOTS[M.idx][0])) return terminer(PTS[M.n - 1]);
  M.essais.push(v.toUpperCase());
  secoue($('#m-form'));
  if (M.n >= 6) return terminer(0);
  M.n++;
  dessinerManche(true);
}
function indiceSuivant() { if (!M || M.fini || M.n >= 6) return; M.n++; dessinerManche(true); $('#m-in').focus(); }
function terminer(pts) {
  M.fini = true; M.gagne = pts;
  const mot = MOTS[M.idx][0];
  noter(mot, M.n, pts > 0, M.mode);
  if (M.mode === 'jour') {
    const j = S.jours[AUJ];
    j.res.push({ m: mot, n: M.n, p: pts });
    j.score += pts;
    $('#m-suite').textContent = j.res.length >= 5 ? "En route pour l'ascension ▶" : 'Mot suivant ▶';
  } else {
    L.mots++; if (pts) L.trouves++; L.score += pts;
    S.libre.mots = (S.libre.mots || 0) + 1; S.libre.trouves = (S.libre.trouves || 0) + (pts ? 1 : 0);
    if (L.score > S.libre.best) S.libre.best = L.score;
    $('#m-suite').textContent = 'Mot suivant ▶';
  }
  save();
  document.activeElement && document.activeElement.blur();
  const b = $('#m-bandeau');
  b.className = 'bandeau ' + (pts ? 'ok' : 'ko');
  b.textContent = pts ? `✓ Bravo ! +${pts} points` : `✗ C'était « ${mot} »`;
  dessinerManche(false);
}
function suite() {
  if (M.mode === 'jour') return lancerJour();
  manche('libre', motLibre());
}
function quitter() {
  if (M && M.mode === 'libre' && L.mots) { S.libre.parties++; save(); L = { score: 0, mots: 0, trouves: 0 }; }
  M = null;
  if (F && !F.fini && F.on) return finirFinale(false);
  if (D && D.on) { D.on = false; clearInterval(chronoD); }
  menu();
}

// ---------- Finale : l'ascension ----------
let F = null, chronoF = null, chronoD = null;
function arreterChronos() { clearInterval(chronoF); clearInterval(chronoD); }
function finale() {
  const liste = motsDuJour(NUM).slice(5);
  F = { liste, etat: Array(10).fill(0), n: Array(10).fill(1), cur: 0, t: DUREE, on: false, fini: false }; // etat : 0 à jouer, 1 trouvé, -1 raté
  voir('finale');
  $('#f-intro').hidden = false; $('#f-jeu').hidden = true;
  majChrono($('#f-chrono'), DUREE);
  dessinerPyr();
}
function dessinerPyr(anim) {
  const etiq = ['+20', '+40', '+60', '×2'];
  $('#f-pyr').innerHTML = ETAGES.slice().reverse().map((et, r) => {
    const e = 3 - r;
    const ecr = et.map((i) => {
      const mot = MOTS[F.liste[i]][0];
      if (F.etat[i] === 1) return tv(`<b>✓</b>${esc(mot)}`, 'ok');
      if (F.etat[i] === -1) return tv(`<b>✗</b>${F.fini ? esc(mot) : 'raté'}`, 'ko');
      if (F.fini) return tv(`<b>–</b>${esc(mot)}`, 'neige');
      if (F.on && i === F.cur) return tv(`<b>?</b>${norm(mot).length} lettres`, '', 'vise' + (anim ? ' allume' : ''));
      return tv(e === 3 ? '<b>★</b>' : '<b>?</b>', 'neige');
    }).join('');
    const w = [380, 300, 210, 120][e];
    return `<div class="rang">${ecr}</div><div class="palier" style="width:min(${w}px,100%)"><span>${etiq[e]}</span></div>`;
  }).join('');
  if (!F.on || F.fini) return;
  const ind = MOTS[F.liste[F.cur]][1].slice(3);
  const mot = MOTS[F.liste[F.cur]][0];
  $('#f-lab').textContent = `Écran ${F.cur + 1} · ${mot[0]}${'·'.repeat(norm(mot).length - 1)} · ${F.n[F.cur]} indice${F.n[F.cur] > 1 ? 's' : ''} sur 3`;
  $('#f-ind').innerHTML = ind.map((w, k) => k < F.n[F.cur] ? `<span>${esc(w).toUpperCase()}</span>` : '<span class="off">…</span>').join('');
  $('#f-indice').disabled = F.n[F.cur] >= 3; $('#f-indice').style.opacity = F.n[F.cur] >= 3 ? .4 : 1;
}
function majChrono(el, t) {
  el.querySelector('span').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  el.classList.toggle('urgent', t <= 10 && t > 0);
}
function lancerFinale() {
  F.on = true;
  S.jours[AUJ].fin = { etat: F.etat }; save();
  $('#f-intro').hidden = true; $('#f-jeu').hidden = false;
  dessinerPyr(true);
  $('#f-in').focus();
  const fin = Date.now() + DUREE * 1000;
  chronoF = setInterval(() => {
    F.t = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    majChrono($('#f-chrono'), F.t);
    if (F.t <= 0) finirFinale(false);
  }, 250);
}
function prochain() {
  for (let k = 1; k <= 10; k++) { const i = (F.cur + k) % 10; if (F.etat[i] === 0) { F.cur = i; return true; } }
  return false;
}
function avancer() {
  S.jours[AUJ].fin = { etat: F.etat }; save();
  if (!prochain()) return finirFinale(false);
  dessinerPyr(true);
}
function proposerF(e) {
  e.preventDefault();
  if (!F || !F.on || F.fini) return;
  const inp = $('#f-in'), v = inp.value.trim();
  if (!v) return;
  inp.value = '';
  const mot = MOTS[F.liste[F.cur]][0];
  if (bon(v, mot)) { F.etat[F.cur] = 1; noter(mot, F.n[F.cur], true, 'finale'); return avancer(); }
  secoue($('#f-form'));
  if (F.n[F.cur] >= 3) { F.etat[F.cur] = -1; noter(mot, 3, false, 'finale'); toast(`✗ C'était « ${mot} »`); return avancer(); }
  F.n[F.cur]++;
  dessinerPyr(false);
}
function finirFinale(reprise) {
  arreterChronos();
  const j = S.jours[AUJ];
  if (reprise) F = { liste: motsDuJour(NUM).slice(5), etat: j.fin.etat, n: [], on: true };
  F.fini = true; F.on = false;
  let pts = F.etat.reduce((s, x, i) => s + (x === 1 ? VAL[i] : 0), 0);
  if (F.etat[9] === 1) pts *= 2;
  j.fin = { etat: F.etat, pts, trouves: F.etat.filter((x) => x === 1).length };
  j.score += pts; j.fini = true;
  save();
  bilan();
}

// ---------- Bilan de l'émission ----------
function bilan() {
  arreterChronos();
  voir('bilan');
  const j = S.jours[AUJ];
  $('#b-score').innerHTML = `<span>${j.score}<small>points</small></span>`;
  $('#b-info').textContent = `Émission n°${j.num} · reviens demain pour la suivante`;
  const rows = j.res.map((r, k) => `<div><span class="m">${k + 1}. ${esc(r.m)}</span><b class="${r.p ? 'o' : 'x'}">${r.p ? `✓ ${r.n} ind. · +${r.p}` : '✗ 0'}</b></div>`);
  rows.push(`<div><span class="m">🔺 L'ascension · ${j.fin.trouves}/10${j.fin.etat[9] === 1 ? ' · sommet ×2' : ''}</span><b class="${j.fin.pts ? 'o' : 'x'}">+${j.fin.pts}</b></div>`);
  $('#b-recap').innerHTML = rows.join('');
}
function partager() {
  const j = S.jours[AUJ];
  const l1 = j.res.map((r) => (r.p ? '🟨' : '⬛')).join('');
  const tours = ETAGES.slice().reverse().map((et) => et.map((i) => (j.fin.etat[i] === 1 ? '🟨' : '⬛')).join('')).join('\n');
  const txt = `📺 Néfertiti n°${j.num} · ${j.score} pts\n${l1}\n${tours}\nhttps://bvialade.github.io/oustaGames/pharaon/`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => {});
  else navigator.clipboard.writeText(txt).then(() => toast('Copié !'));
}

// ---------- Duo ----------
let D = null;
function duo() {
  voir('duo');
  $('#d-intro').hidden = false; $('#d-jeu').hidden = true; $('#d-fin').hidden = true;
}
function lancerDuo() {
  D = { on: true, ok: [], ko: [], idx: motLibre() };
  $('#d-intro').hidden = true; $('#d-fin').hidden = true; $('#d-jeu').hidden = false;
  montrerDuo();
  majChrono($('#d-chrono'), DUREE);
  const fin = Date.now() + DUREE * 1000;
  chronoD = setInterval(() => {
    const t = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    majChrono($('#d-chrono'), t);
    if (t <= 0) finirDuo();
  }, 250);
}
function montrerDuo() {
  const [mot, ind] = MOTS[D.idx];
  const sc = $('#d-mot');
  sc.innerHTML = `<span>${esc(mot)}</span>`;
  sc.parentNode.classList.remove('allume'); void sc.offsetWidth; sc.parentNode.classList.add('allume');
  $('#d-pistes').textContent = `Idées d'indices : ${ind.slice(0, 4).join(', ')}`;
  $('#d-n').textContent = D.ok.length; $('#d-p').textContent = D.ko.length;
}
function duoRep(ok) {
  if (!D || !D.on) return;
  (ok ? D.ok : D.ko).push(MOTS[D.idx][0]);
  D.idx = motLibre();
  montrerDuo();
}
function finirDuo() {
  clearInterval(chronoD);
  if (!D || !D.on) return;
  D.on = false;
  S.duo.manches++; S.duo.best = Math.max(S.duo.best, D.ok.length);
  S.duo.hist = (S.duo.hist || []).concat({ d: AUJ, n: D.ok.length }).slice(-200);
  save();
  $('#d-jeu').hidden = true; $('#d-fin').hidden = false;
  $('#d-score').innerHTML = `<span>${D.ok.length}<small>mot${D.ok.length > 1 ? 's' : ''} trouvé${D.ok.length > 1 ? 's' : ''}</small></span>`;
  $('#d-recap').innerHTML = D.ok.map((m) => `<div><span class="m">${esc(m)}</span><b class="o">✓</b></div>`).join('')
    + D.ko.map((m) => `<div><span class="m">${esc(m)}</span><b class="x">⏭ passé</b></div>`).join('');
}

// ---------- Statistiques ----------
function stats() {
  const jours = Object.entries(S.jours).filter(([, j]) => j.fini).sort((a, b) => a[0].localeCompare(b[0]));
  Stats.open({
    title: '📺 Néfertiti',
    tabs: [{ id: 'jour', label: 'Émissions' }, { id: 'mots', label: 'Mots' }, { id: 'duo', label: 'À deux' }],
    render(tab) {
      if (tab === 'jour') {
        if (!jours.length) return Stats.empty("Termine une émission du jour pour voir tes statistiques ici. 📺");
        const scores = jours.map(([, j]) => j.score);
        const tiles = Stats.tiles([
          { v: jours.length, l: 'émissions', c: 'blue' },
          { v: Math.max(...scores), l: 'record', c: 'yellow' },
          { v: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), l: 'points en moyenne', c: 'plain' },
          { v: jours.filter(([, j]) => j.fin && j.fin.etat[9] === 1).length, l: 'sommets atteints', c: 'pink' },
        ]);
        const last = jours.slice(-10);
        const cols = Stats.card('Dernières émissions', Stats.cols(last.map(([d, j]) => ({ label: d.slice(8) + '/' + d.slice(5, 7), value: j.score, c: 'yellow' }))));
        const days = {};
        for (const [d, j] of jours) days[d] = { c: j.score >= 500 ? 'yellow' : j.score >= 250 ? 'blue' : 'plain', text: undefined };
        const cal = Stats.card('Calendrier', Stats.cal(days, jours[0][0], AUJ) + Stats.legend([['yellow', '500 pts et plus'], ['blue', '250 à 499'], ['plain', 'moins de 250']]));
        return tiles + cols + cal;
      }
      if (tab === 'mots') {
        const h = S.hist.filter((x) => x.mode !== 'finale');
        if (!h.length) return Stats.empty('Joue quelques mots pour voir tes statistiques ici.');
        const ok = h.filter((x) => x.ok);
        const tiles = Stats.tiles([
          { v: h.length, l: 'mots joués', c: 'blue' },
          { v: Stats.pct(ok.length, h.length) + ' %', l: 'trouvés', c: 'yellow' },
          { v: S.libre.best || 0, l: 'record en partie libre', c: 'plain' },
          { v: ok.filter((x) => x.n === 1).length, l: 'trouvés au 1er indice', c: 'pink' },
        ]);
        const rows = [1, 2, 3, 4, 5, 6].map((n) => { const v = ok.filter((x) => x.n === n).length; return { label: `${n} indice${n > 1 ? 's' : ''}`, value: v, text: `${v} <small>· ${Stats.pct(v, h.length)} %</small>`, c: 'yellow' }; });
        const lost = h.length - ok.length;
        rows.push({ label: 'Raté', value: lost, text: `${lost} <small>· ${Stats.pct(lost, h.length)} %</small>`, c: 'ink' });
        const recent = h.slice(-12).reverse();
        return tiles + Stats.card('Trouvé avec combien d’indices', Stats.bars(rows))
          + Stats.card('Derniers mots', Stats.list(recent.map((x) => ({ left: x.m, sub: x.mode === 'jour' ? 'Émission' : 'Partie libre', right: x.ok ? `✓ ${x.n}` : '✗', c: x.ok ? 'yellow' : 'soft' }))));
      }
      if (!S.duo.manches) return Stats.empty('Joue une manche à deux pour voir tes statistiques ici. 👥');
      const dh = S.duo.hist || [];
      return Stats.tiles([
        { v: S.duo.manches, l: 'manches à deux', c: 'blue' },
        { v: S.duo.best, l: 'record de mots en 90 s', c: 'yellow' },
      ]) + (dh.length ? Stats.card('Dernières manches', Stats.cols(dh.slice(-10).map((x) => ({ label: x.d.slice(8) + '/' + x.d.slice(5, 7), value: x.n, c: 'yellow' })))) : '');
    },
  });
}

// ---------- Branchements ----------
$('#go-jour').onclick = lancerJour;
$('#go-libre').onclick = () => { L = { score: 0, mots: 0, trouves: 0 }; manche('libre', motLibre()); };
$('#go-duo').onclick = duo;
$('#go-regles').onclick = () => $('#regles').showModal();
for (const b of document.querySelectorAll('.aide')) b.onclick = () => $('#regles').showModal();
for (const b of document.querySelectorAll('.quitter')) b.onclick = quitter;
$('#stats-btn').onclick = stats; $('#stats-btn2').onclick = stats;
$('#m-form').onsubmit = proposer;
$('#m-indice').onclick = indiceSuivant;
$('#m-passe').onclick = () => { if (M && !M.fini) terminer(0); };
$('#m-suite').onclick = suite;
$('#f-go').onclick = lancerFinale;
$('#f-form').onsubmit = proposerF;
$('#f-indice').onclick = () => { if (F && F.on && F.n[F.cur] < 3) { F.n[F.cur]++; dessinerPyr(false); $('#f-in').focus(); } };
$('#f-passe').onclick = () => { if (!F || !F.on) return; const c = F.cur; if (!prochain() || F.cur === c) { toast('C\'est le dernier écran !'); } dessinerPyr(true); $('#f-in').focus(); };
$('#d-go').onclick = lancerDuo; $('#d-encore').onclick = lancerDuo;
$('#d-ok').onclick = () => duoRep(true); $('#d-skip').onclick = () => duoRep(false);
$('#b-partage').onclick = partager;
$('#b-libre').onclick = () => { L = { score: 0, mots: 0, trouves: 0 }; manche('libre', motLibre()); };

// Guirlande de Noël (affichée seulement quand noel.js active la saison).
$('.guirlande').innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--c:${['#ffd60a', '#38e1ff', '#ff3d9a', '#fff'][i % 4]};--d:${(i % 5) * -.3}s"></i>`).join('');

menu();
