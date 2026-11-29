const ROWS = 6;
let COLS = 5; // longueur du mot en cours, de 5 à 10
const START = new Date(2026, 0, 1);
const STORE = 'ousta.mot';
// Adresse du relais qui écrit la phrase de fin (voir outils/phrase-worker). Vide = phrases modèles.
const PHRASE_API = 'https://oustagame.bastien-vialade.workers.dev/phrase';

const $ = (id) => document.getElementById(id);
const board = $('board');
const keyboard = $('keyboard');

let data = load();
let mode = 'daily';
let game; // { answer, guesses: [], current: '', done, won, day? }
let words; // Map(MOT SANS ACCENTS -> mot avec accents) pour la longueur en cours
const dicos = {};

// Les mots acceptés sont chargés par longueur, seulement quand on en a besoin.
async function loadDico(len) {
  if (!dicos[len]) {
    const text = await (await fetch(`dico/${len}.txt`)).text();
    const map = new Map();
    for (const w of text.split('\n')) if (w) map.set(plain(w), w);
    dicos[len] = map;
  }
  return dicos[len];
}
const plain = (w) => w.toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function load() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(data)); } catch {}
}

function dayNumber() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - START) / 86400000);
}

const total = SOLUTIONS.length;
const fresh = (idx, extra) => ({ ...extra, num: idx + 1, answer: SOLUTIONS[idx], guesses: [], current: '', done: false });

// num : numéro de partie (1 à total) à jouer en partie libre, pour jouer la même qu'un proche.
async function newGame(m, num) {
  mode = m;
  $('mode-daily').classList.toggle('active', m === 'daily');
  $('mode-free').classList.toggle('active', m === 'free');
  if (m === 'daily') {
    const day = dayNumber();
    const saved = data.daily;
    game = saved && saved.day === day ? saved : fresh(DAILY[((day % total) + total) % total], { day });
  } else {
    const saved = data.free;
    if (num) game = saved && saved.num === num && !saved.done ? saved : fresh(num - 1);
    else game = saved && !saved.done ? saved : fresh(Math.floor(Math.random() * total));
  }
  game.num = SOLUTIONS.indexOf(game.answer) + 1;
  $('game-num').textContent = (m === 'daily' ? 'Mot du jour · ' : '') + `Partie n°${game.num}`;
  game.current = game.answer[0];
  typed = false;
  persist();
  COLS = game.answer.length;
  board.style.setProperty('--cols', COLS);
  words = null;
  board.innerHTML = '';
  words = await loadDico(COLS);
  render();
  if (game.done) setTimeout(showEnd, 300);
}

function persist() {
  data[mode] = game;
  save();
}

// Couleurs façon Wordle, en gérant correctement les lettres en double.
function score(guess, answer) {
  const res = Array(COLS).fill('bad');
  const left = {};
  for (let i = 0; i < COLS; i++) {
    if (guess[i] === answer[i]) res[i] = 'good';
    else left[answer[i]] = (left[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < COLS; i++) {
    if (res[i] !== 'good' && left[guess[i]]) { res[i] = 'close'; left[guess[i]]--; }
  }
  return res;
}

// Comme dans SUTOM : la ligne en cours rappelle la première lettre et les lettres déjà bien placées.
function known() {
  const k = Array(COLS).fill('.');
  k[0] = game.answer[0];
  for (const g of game.guesses) score(g, game.answer).forEach((s, i) => { if (s === 'good') k[i] = g[i]; });
  return k;
}

function render() {
  board.innerHTML = '';
  const hint = known();
  for (let r = 0; r < ROWS; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    const past = r < game.guesses.length;
    const active = r === game.guesses.length && !game.done;
    const word = past ? game.guesses[r] : active ? game.current : '';
    const colors = past ? score(word, game.answer) : null;
    for (let c = 0; c < COLS; c++) {
      const t = document.createElement('div');
      t.className = 'tile' + (colors ? ' ' + colors[c] : '') + (active && !word[c] ? ' hint' : '');
      t.textContent = word[c] || (active ? hint[c] : '');
      row.appendChild(t);
    }
    board.appendChild(row);
  }
  renderKeyboard();
}

function renderKeyboard() {
  const status = {};
  const rank = { bad: 1, close: 2, good: 3 };
  for (const g of game.guesses) {
    score(g, game.answer).forEach((s, i) => {
      if (!status[g[i]] || rank[s] > rank[status[g[i]]]) status[g[i]] = s;
    });
  }
  const layout = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN⌫⏎'];
  keyboard.innerHTML = '';
  for (const line of layout) {
    const row = document.createElement('div');
    row.className = 'krow';
    for (const k of line) {
      const b = document.createElement('button');
      b.className = 'key' + (k === '⏎' || k === '⌫' ? ' wide' : '') + (status[k] ? ' ' + status[k] : '');
      b.textContent = k === '⏎' ? 'Entrée' : k;
      b.onclick = () => press(k);
      row.appendChild(b);
    }
    keyboard.appendChild(row);
  }
}

let typed = false; // a-t-on tapé une lettre depuis le début de la ligne ?

function press(k) {
  if (!words || game.done) return;
  if (k === '⌫') { if (game.current.length > 1) game.current = game.current.slice(0, -1); }
  else if (k === '⏎') return submit();
  // La première lettre est déjà donnée : si on la retape en premier, on l'ignore.
  else if (!typed && game.current.length === 1 && k === game.current[0]) typed = true;
  else if (game.current.length < COLS) { game.current += k; typed = true; }
  render();
}

function submit() {
  const g = game.current;
  if (g.length < COLS) return reject('Pas assez de lettres');
  if (!words.has(g) && !SOLUTIONS.includes(g)) return reject('Mot inconnu');
  game.guesses.push(g);
  game.current = g[0];
  typed = false;
  const won = g === game.answer;
  if (won || game.guesses.length === ROWS) {
    game.done = true;
    game.won = won;
    recordStats(won);
  }
  persist();
  render();
  const row = board.children[game.guesses.length - 1];
  [...row.children].forEach((t, i) => { t.style.animationDelay = i * 0.12 + 's'; t.classList.add('reveal'); });
  if (game.done) setTimeout(showEnd, 1100);
}

function reject(msg) {
  toast(msg);
  const row = board.children[game.guesses.length];
  row.classList.remove('shake');
  void row.offsetWidth;
  row.classList.add('shake');
}

function recordStats(won) {
  const s = data.stats = data.stats || {};
  const st = s[mode] = s[mode] || { played: 0, wins: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0] };
  st.played++;
  if (won) {
    st.wins++;
    st.dist[game.guesses.length - 1]++;
    st.streak = mode === 'daily' && st.lastDay !== undefined && st.lastDay !== game.day - 1 ? 1 : st.streak + 1;
  } else {
    st.streak = 0;
  }
  st.best = Math.max(st.best, st.streak);
  if (mode === 'daily') st.lastDay = game.day;
  logGame(game, mode);
}

// Historique détaillé des parties, pour l'écran de statistiques (les 500 dernières).
function logGame(g, m) {
  const h = (data.hist = data.hist || []);
  h.push({ m, day: g.day, num: g.num, w: (words && words.get(g.answer)) || g.answer, n: g.guesses.length, won: !!g.won, t: Date.now() });
  if (h.length > 500) h.splice(0, h.length - 500);
}
// Première fois : on reprend les dernières parties terminées qui sont encore en mémoire.
if (!data.hist) {
  data.hist = [];
  for (const m of ['daily', 'free']) if (data[m] && data[m].done) logGame(data[m], m);
  save();
}

// Petite phrase souvenir qui reprend les mots essayés et le mot trouvé.
// {list} : les essais ratés ("A, B et C"), {nor} : "A, ni B", {first}/{middle} : premier essai et les suivants.
const PHRASES = [
  'Premier essai : {first}. Puis {middle}. Et enfin… {win} !',
  'Ni {nor} : ce qu’il me fallait, c’était {win} !',
  'J’ai cherché {list} partout, mais je n’ai trouvé que {win}.',
  'Recette du jour : prenez {list}, mélangez bien, et vous obtenez {win}.',
  'Il était une fois {list}, partis ensemble à la recherche de {win}.',
  'Ma tête disait {list}… mais mon cœur disait {win}.',
  'Caché derrière {list}, le mot {win} attendait patiemment.',
  'Dans ma valise pour les vacances : {list}, et surtout {win}.',
  'On m’a proposé {list}. J’ai poliment refusé et j’ai choisi {win}.',
  'Au menu ce soir : {list}, avec {win} en dessert.',
];

function phrase() {
  const pretty = (w) => { const a = words.get(w) || w.toLowerCase(); return a[0].toUpperCase() + a.slice(1); };
  const nice = (w) => `<i>${pretty(w)}</i>`;
  const tries = game.guesses.slice(0, -1).map(nice);
  const and = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : a[0]);
  const vars = {
    win: `<b>${pretty(game.answer)}</b>`,
    list: and(tries),
    nor: tries.join(', ni '),
    first: tries[0],
    middle: and(tries.slice(1)),
  };
  // Même partie, même phrase : le choix dépend du numéro et des essais.
  const seed = [...game.guesses.join('')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, game.num);
  return PHRASES[seed % PHRASES.length].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}

// Phrase écrite par Claude via le relais ; gardée par partie pour ne pas redemander.
async function aiPhrase() {
  const el = $('end-phrase');
  const key = game.num + ':' + game.guesses.join(',');
  const cache = data.phrases || (data.phrases = {});
  const shown = (t) => { el.textContent = t; };
  if (cache[key]) return shown(cache[key]);
  el.textContent = '✍️ …';
  const pretty = (w) => words.get(w) || w.toLowerCase();
  try {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 15000);
    const r = await fetch(PHRASE_API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ essais: game.guesses.slice(0, -1).map(pretty), mot: pretty(game.answer) }),
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error('Relais ' + r.status + ' : ' + (await r.text()));
    const { phrase: t } = await r.json();
    if (!t) throw new Error('Réponse vide');
    cache[key] = t;
    save();
    shown(t);
  } catch (e) {
    console.warn('Phrase IA indisponible', e);
    el.innerHTML = phrase(); // repli sur les phrases modèles
    // Diagnostic temporaire : affiche la raison en petit sous la phrase.
    const why = document.createElement('small');
    why.style.cssText = 'display:block;margin-top:.6em;font-size:.7em;opacity:.6;font-style:normal';
    why.textContent = 'IA indisponible : ' + (e.name === 'AbortError' ? 'délai dépassé (15 s)' : String(e.message || e)).slice(0, 200);
    el.appendChild(why);
  }
}

function showEnd() {
  const st = (data.stats || {})[mode] || { played: 0, wins: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0] };
  $('end-title').textContent = game.won ? 'Bravo !' : 'Perdu…';
  $('end-answer').innerHTML = `Le mot était <b>${(words.get(game.answer) || game.answer).toUpperCase()}</b>`;
  const story = game.won && game.guesses.length >= 3;
  $('end-phrase').hidden = !story;
  if (story && PHRASE_API) aiPhrase();
  else if (story) $('end-phrase').innerHTML = phrase();
  $('stats').innerHTML = [
    [st.played, 'Parties'],
    [st.played ? Math.round((100 * st.wins) / st.played) : 0, '% gagnées'],
    [st.streak, 'Série'],
    [st.best, 'Record'],
  ].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  const max = Math.max(1, ...st.dist);
  $('dist').innerHTML = st.dist.map((n, i) =>
    `<div>${i + 1}<i class="${game.won && game.guesses.length === i + 1 ? 'now' : ''}" style="width:${Math.max(8, (92 * n) / max)}%">${n}</i></div>`
  ).join('');
  $('again').textContent = mode === 'free' ? 'Rejouer' : 'Faire une partie libre';
  $('end').showModal();
}

// ---------- Écran de statistiques ----------

const dayDate = (day) => new Date(START.getFullYear(), START.getMonth(), START.getDate() + day, 12);
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const triesColor = (h) => (!h.won ? 'orange' : h.n <= 2 ? 'green' : h.n <= 4 ? 'blue' : 'yellow');
const fmt1 = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const nice = (w) => w.toUpperCase();

function statsHtml(m) {
  const st = (data.stats || {})[m];
  if (!st || !st.played) {
    return Stats.empty(m === 'daily' ? 'Termine un mot du jour pour voir tes statistiques ici.' : 'Termine une partie libre pour voir tes statistiques ici.');
  }
  const hist = (data.hist || []).filter((h) => h.m === m);
  const wins = st.dist.reduce((a, b) => a + b, 0);
  const avg = wins ? st.dist.reduce((t, v, i) => t + v * (i + 1), 0) / wins : 0;
  const losses = st.played - st.wins;
  const now = game && game.done && mode === m ? game : null;

  const tiles = Stats.tiles([
    { v: st.played, l: st.played > 1 ? 'parties jouées' : 'partie jouée', c: 'blue' },
    { v: Stats.pct(st.wins, st.played) + ' %', l: 'de victoires', c: 'green' },
    { v: wins ? fmt1(avg) : '–', l: 'essais en moyenne', c: 'yellow' },
    { v: '🔥 ' + st.streak, l: m === 'daily' ? 'jours d’affilée' : 'victoires d’affilée', c: 'orange' },
    { v: st.best, l: 'meilleure série', c: 'lilac' },
    { v: st.wins, l: st.wins > 1 ? 'mots trouvés' : 'mot trouvé', c: 'pink' },
  ]);

  const rows = st.dist.map((v, i) => ({
    label: i + 1, value: v, text: `${v} <small>· ${Stats.pct(v, st.played)} %</small>`,
    c: now && now.won && now.guesses.length === i + 1 ? 'red' : 'blue', hi: now && now.won && now.guesses.length === i + 1,
  }));
  rows.push({ label: '✗', value: losses, text: `${losses} <small>· ${Stats.pct(losses, st.played)} %</small>`, c: 'orange', hi: now && !now.won });
  const dist = Stats.card('En combien d’essais', Stats.bars(rows), now ? 'Le cadre montre la partie que tu viens de finir.' : '');

  let cal = '';
  if (m === 'daily' && hist.length) {
    const days = {};
    for (const h of hist) if (h.day !== undefined) days[isoDay(dayDate(h.day))] = { c: triesColor(h), text: h.won ? h.n : '✗' };
    const today = new Date();
    const first = dayDate(Math.min(...hist.map((h) => h.day)));
    const from = new Date(Math.min(first, new Date(today.getFullYear(), today.getMonth(), 1, 12)));
    cal = Stats.card('Calendrier du mot du jour', Stats.cal(days, isoDay(from), isoDay(today))
      + Stats.legend([['green', '1 ou 2 essais'], ['blue', '3 ou 4'], ['yellow', '5 ou 6'], ['orange', 'perdu']]),
    'Chaque case indique en combien d’essais tu as trouvé le mot ce jour-là.');
  }

  let byLen = '';
  const lens = {};
  for (const h of hist) {
    const L = (lens[h.w.length] = lens[h.w.length] || { p: 0, w: 0, n: 0 });
    L.p++;
    if (h.won) { L.w++; L.n += h.n; }
  }
  const keys = Object.keys(lens).map(Number).sort((a, b) => a - b);
  if (keys.length) {
    byLen = Stats.card('Selon la longueur du mot', Stats.bars(keys.map((k) => {
      const L = lens[k];
      const p = Stats.pct(L.w, L.p);
      return { label: `${k} l.`, value: p, max: 100, text: `${p} % <small>· ${L.w ? fmt1(L.n / L.w) + ' ess.' : '–'}</small>`, c: p >= 80 ? 'green' : p >= 50 ? 'yellow' : 'orange' };
    }), 100), 'Part de mots trouvés et nombre moyen d’essais, selon le nombre de lettres.');
  }

  const recent = hist.slice(-10).reverse();
  const list = recent.length ? Stats.card('Dernières parties', Stats.list(recent.map((h) => ({
    left: nice(h.w),
    sub: (h.day !== undefined ? dayDate(h.day).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' : '') + `n°${h.num}`,
    right: h.won ? `${h.n}/6` : 'Perdu', c: triesColor(h),
  })))) : '';

  const note = hist.length < st.played
    ? `<p class="st-note" style="text-align:center">Le calendrier et l’historique détaillé se remplissent à partir du 23 novembre 2026. Les chiffres du haut comptent toutes tes parties.</p>` : '';
  return tiles + dist + cal + byLen + list + note;
}

function openStats() {
  Stats.open({
    title: '📊 SUTOM',
    tabs: [{ id: 'daily', label: 'Mot du jour' }, { id: 'free', label: 'Parties libres' }],
    tab: mode,
    render: statsHtml,
  });
}
$('stats-btn').onclick = openStats;
$('end-stats').onclick = () => { $('end').close(); openStats(); };

async function share() {
  const lines = game.guesses.map((g) =>
    score(g, game.answer).map((s) => ({ good: '🟥', close: '🟡', bad: '🟦' })[s]).join('')
  );
  const head = `SUTOM n°${game.num}${mode === 'daily' ? ' (mot du jour)' : ''}`;
  const link = location.href.split(/[?#]/)[0] + '?partie=' + game.num;
  const text = `OustaGames · ${head} ${game.won ? game.guesses.length : 'X'}/6\n\n${lines.join('\n')}\n\nJoue la même partie : ${link}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('Copié !'); }
  } catch {}
}

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1500);
}

document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey) return;
  if (e.key === 'Enter') press('⏎');
  else if (e.key === 'Backspace') press('⌫');
  else if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase());
});

$('mode-daily').onclick = () => newGame('daily');
$('mode-free').onclick = () => newGame('free');
$('help-btn').onclick = () => $('help').showModal();
$('share').onclick = share;
$('close-end').onclick = () => $('end').close();
$('again').onclick = () => { $('end').close(); data.free = null; newGame('free'); };

$('pick-btn').onclick = () => {
  $('pick-input').max = total;
  $('pick-input').value = '';
  $('pick-total').textContent = total;
  $('pick').showModal();
  $('pick-input').focus();
};
$('pick-form').onsubmit = (e) => {
  e.preventDefault();
  const n = parseInt($('pick-input').value, 10);
  if (!(n >= 1 && n <= total)) return toast(`Choisis un numéro entre 1 et ${total}`);
  $('pick').close();
  newGame('free', n);
};
$('pick-cancel').onclick = () => $('pick').close();

if (!data.seenHelp) { data.seenHelp = true; save(); $('help').showModal(); }
// Un lien partagé ?partie=12 ouvre directement cette partie.
const shared = parseInt(new URLSearchParams(location.search).get('partie'), 10);
if (shared >= 1 && shared <= total) {
  history.replaceState(null, '', location.pathname);
  newGame('free', shared);
} else {
  newGame('daily');
}
