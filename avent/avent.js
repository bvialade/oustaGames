// Calendrier de l'avent : une case par jour du 1er au 24 décembre.
// Chaque case cache un petit défi (énigme, mot mélangé ou question) et une décoration pour le sapin :
// dorée si on trouve, argentée si on demande la réponse. Progression dans localStorage (ousta.avent).
// Pour tester un autre jour : ?jour=N (simule le N décembre).

const CASES = [
  { t: 'quiz', e: '🍎', q: 'Quelle ville d\'Alsace garde la plus ancienne mention écrite d\'un sapin de Noël, en 1521 ?',
    c: ['Colmar', 'Sélestat', 'Strasbourg', 'Mulhouse'], ok: 1,
    info: 'Un livre de comptes de 1521, conservé à la Bibliothèque humaniste de Sélestat, en parle. On y suspendait des pommes rouges, ancêtres de nos boules.' },
  { t: 'enigme', e: '🔔', q: 'Je tinte au cou des rennes et sur les portes en décembre. On me secoue, mais je ne me fâche jamais. Qui suis-je ?',
    r: ['clochette', 'cloche', 'grelot'], info: 'Les grelots des traîneaux servaient aussi à prévenir de leur arrivée dans la neige.' },
  { t: 'melange', e: '🎀', m: 'DRAGLUINE', q: 'Elle s\'enroule autour du sapin et elle brille.', r: ['guirlande'],
    info: 'Les premières guirlandes électriques datent de 1882, à New York, chez un associé d\'Edison.' },
  { t: 'quiz', e: '🦌', q: 'Combien de rennes tirent le traîneau dans le poème de 1823 qui les a rendus célèbres ?',
    c: ['6', '8', '9', '12'], ok: 1, info: 'Ils sont huit dans « A Visit from St. Nicholas ». Rudolph, au nez rouge, n\'arrive qu\'en 1939.' },
  { t: 'enigme', e: '⛄', q: 'J\'ai un nez en carotte, des yeux en charbon et je n\'aime pas le soleil. Qui suis-je ?',
    r: ['bonhomme de neige', 'bonhomme'], info: 'Le plus grand bonhomme de neige connu mesurait plus de 37 mètres, aux États-Unis en 2008.' },
  { t: 'quiz', e: '🍪', q: 'C\'est la Saint-Nicolas aujourd\'hui ! Dans quelle région est-elle la plus fêtée ?',
    c: ['Bretagne', 'Provence', 'Lorraine', 'Corse'], ok: 2,
    info: 'Saint Nicolas est le saint patron des Lorrains : défilés, chars et pain d\'épices le 6 décembre.' },
  { t: 'melange', e: '🛷', m: 'NARTIEAU', q: 'Le Père Noël s\'en sert pour voyager dans le ciel.', r: ['traineau'],
    info: 'Selon la tradition, il part du pôle Nord. En Finlande, on dit qu\'il vit en Laponie.' },
  { t: 'quiz', e: '💡', q: 'Quel jour Lyon fête-t-elle traditionnellement ses Lumières ?',
    c: ['1er décembre', '8 décembre', '24 décembre', '31 décembre'], ok: 1,
    info: 'Depuis 1852, les Lyonnais posent des lumignons sur leurs fenêtres le 8 décembre.' },
  { t: 'enigme', e: '🍰', q: 'J\'ai la forme d\'un morceau de bois, mais on me mange au dessert du réveillon. Qui suis-je ?',
    r: ['buche', 'buche de noel'], info: 'Elle rappelle la grosse bûche qu\'on faisait brûler dans la cheminée la nuit de Noël.' },
  { t: 'quiz', e: '🌰', q: 'Les 13 desserts de Noël sont une tradition de quelle région ?',
    c: ['Alsace', 'Provence', 'Normandie', 'Savoie'], ok: 1,
    info: 'Ils évoquent le Christ et ses 12 apôtres : nougats, fruits secs, pompe à l\'huile, dattes…' },
  { t: 'melange', e: '💫', m: 'LOITEE', q: 'Elle brille tout en haut du sapin.', r: ['etoile'],
    info: 'Elle rappelle l\'étoile qui a guidé les Rois mages jusqu\'à Bethléem.' },
  { t: 'quiz', e: '🎶', q: 'Dans quel pays a été composé le chant « Douce nuit » ?',
    c: ['Allemagne', 'Autriche', 'Suisse', 'France'], ok: 1,
    info: 'Il a été chanté pour la première fois en 1818 à Oberndorf, près de Salzbourg.' },
  { t: 'enigme', e: '🧦', q: 'Vert toute l\'année, en décembre on m\'habille de boules et de lumières. Qui suis-je ?',
    r: ['sapin', 'sapin de noel'], info: 'En France, on en vend environ six millions chaque année.' },
  { t: 'quiz', e: '🍊', q: 'Quel fruit, autrefois rare et précieux, trouvait-on dans les souliers des enfants ?',
    c: ['Une pomme', 'Une orange', 'Une banane', 'Une poire'], ok: 1,
    info: 'Venue de loin et chère, l\'orange était un vrai cadeau de fête au début du XXe siècle.' },
  { t: 'melange', e: '🍬', m: 'LOPPILATE', q: 'Un chocolat dans un papier qui cache une blague.', r: ['papillote'],
    info: 'La papillote est née à Lyon. On raconte qu\'un apprenti y glissait des mots doux.' },
  { t: 'quiz', e: '👼', q: 'En Provence, comment s\'appellent les petites figurines de la crèche ?',
    c: ['Les pantins', 'Les santons', 'Les poupons', 'Les bibelots'], ok: 1,
    info: '« Santoun » veut dire « petit saint » en provençal.' },
  { t: 'enigme', e: '🌿', q: 'On m\'accroche au-dessus des portes et, sous moi, on s\'embrasse. Qui suis-je ?',
    r: ['gui'], info: 'S\'embrasser sous le gui au Nouvel An porterait bonheur toute l\'année.' },
  { t: 'quiz', e: '🔴', q: 'Quel pays offre chaque année le grand sapin de Trafalgar Square, à Londres ?',
    c: ['Le Danemark', 'La Suède', 'La Norvège', 'Le Canada'], ok: 2,
    info: 'Oslo l\'offre depuis 1947, pour remercier les Britanniques de leur aide pendant la Seconde Guerre mondiale.' },
  { t: 'melange', e: '🥂', m: 'LOVERNELI', q: 'Le grand repas du 24 ou du 31 au soir.', r: ['reveillon'],
    info: 'On l\'appelle ainsi parce qu\'on veille tard, souvent jusqu\'à la messe de minuit.' },
  { t: 'quiz', e: '🕯️', q: 'Quelle sainte fête-t-on en Suède avec une couronne de bougies, le 13 décembre ?',
    c: ['Sainte Lucie', 'Sainte Claire', 'Sainte Anne', 'Sainte Agathe'], ok: 0,
    info: 'Une jeune fille vêtue de blanc, une couronne de bougies sur la tête, ouvre le cortège.' },
  { t: 'enigme', e: '❄️', q: 'Vers le 21 décembre arrive la nuit la plus longue de l\'année : c\'est le solstice d\'… ?',
    r: ['hiver'], info: 'Dès le lendemain, les jours rallongent d\'un peu moins d\'une minute par jour au début.' },
  { t: 'quiz', e: '🍭', q: 'Comment s\'appelle la canne en sucre rayée rouge et blanc qu\'on accroche au sapin ?',
    c: ['Un berlingot', 'Un sucre d\'orge', 'Un calisson', 'Un nougat'], ok: 1,
    info: 'Sa forme de canne rappellerait le bâton des bergers venus voir l\'enfant Jésus.' },
  { t: 'melange', e: '🎁', m: 'DUCAXEA', q: 'On les trouve au pied du sapin le matin de Noël.', r: ['cadeaux', 'cadeau'],
    info: 'La tradition d\'offrir des cadeaux rappelle ceux des Rois mages : l\'or, l\'encens et la myrrhe.' },
  { t: 'enigme', e: '🎅', q: 'Cette nuit, je passe par la cheminée avec ma hotte. Qui suis-je ?',
    r: ['pere noel', 'papa noel', 'saint nicolas'], info: 'Joyeux Noël ! L\'étoile de ton sapin peut s\'allumer.' },
];

// Disposition des portes : dans le désordre, certaines plus grandes (w = 2 colonnes, t = 2 lignes).
const ORDRE = [13, 2, 7, 21, 1, 24, 16, 10, 5, 19, 3, 8, 22, 15, 11, 6, 20, 4, 12, 18, 9, 23, 14, 17];
const GRANDES = { 24: 'w t', 6: 't', 13: 'w', 18: 'w', 9: 't' };
const COULEURS = ['#7a1730', '#0f5132', '#1b2a4a', '#5a1022', '#134e3a', '#6b3410'];

const $ = (id) => document.getElementById(id);
const now = new Date();
const test = parseInt(new URLSearchParams(location.search).get('jour'), 10);
const annee = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
// Jour du calendrier : 1 à 24 en décembre, 25 après Noël (tout est ouvert), 0 avant le 1er décembre.
const jour = test > 0 ? test : now.getMonth() === 11 ? now.getDate() : now.getMonth() === 0 ? 25 : 0;

let data;
try { data = JSON.parse(localStorage.getItem('ousta.avent')) || {}; } catch { data = {}; }
if (data.annee !== annee || !data.cases) data = { annee, cases: {} };
const save = () => { try { localStorage.setItem('ousta.avent', JSON.stringify(data)); } catch {} };

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’-]/g, ' ').trim()
  .replace(/^(le|la|les|un|une|l|du|des|de la|d)\s+/, '').replace(/[^a-z]/g, '');
const juste = (rep, liste) => {
  const r = norm(rep);
  return r && liste.some((x) => { const n = norm(x); return r === n || r === n + 's' || r + 's' === n; });
};

// ---------- Sapin ----------
// 24 emplacements répartis en rangées dans le cône, remplis dans un ordre mélangé pour garder un sapin équilibré.
const PLACES = (() => {
  const rangs = [[46, 2], [60, 3], [74, 4], [89, 5], [104, 5], [118, 5]], out = [];
  for (const [y, n] of rangs) {
    const demi = (y - 14) * 50 / 114 * .78;
    for (let i = 0; i < n; i++) out.push([60 - demi + (n === 1 ? demi : (2 * demi * i) / (n - 1)), y]);
  }
  return out;
})();
const MELANGE = [9, 2, 16, 6, 21, 0, 12, 18, 4, 14, 23, 7, 1, 19, 10, 15, 3, 22, 13, 5, 17, 8, 20, 11];

function sapin(nouvelle) {
  const ok = data.cases;
  let s = `<polygon points="60,10 88,52 32,52" fill="#0f7a4a"/><polygon points="60,30 98,88 22,88" fill="#0d6b41"/>
    <polygon points="60,58 110,128 10,128" fill="#0b5e39"/><rect x="52" y="128" width="16" height="16" rx="2" fill="#6b3410"/>
    <path d="M38 50 Q60 58 84 48 M30 86 Q60 96 94 84 M18 124 Q60 134 104 122" stroke="#e0b04a" stroke-width="1.5" fill="none" opacity=".7"/>`;
  // Petites lumières le long des guirlandes, qui clignotent en décalé.
  [[38, 50, 84, 48, 58], [30, 86, 94, 84, 96], [18, 124, 104, 122, 134]].forEach(([x1, y1, x2, y2, yc], g) => {
    for (let k = 1; k < 6; k++) {
      const t = k / 6, x = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * 60 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * yc + t * t * y2;
      s += `<circle class="lum" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${['#ffd23f', '#ff6b6b', '#fff'][(k + g) % 3]}" style="animation-delay:-${((k * 0.37 + g * 0.5) % 1.8).toFixed(2)}s"/>`;
    }
  });
  for (let n = 1; n <= 24; n++) {
    const [x, y] = PLACES[MELANGE[n - 1]];
    if (ok[n]) s += `<text x="${x.toFixed(1)}" y="${y + 4}" font-size="12" text-anchor="middle"${n === nouvelle ? ` class="nouvelle" style="--y:-${y + 20}px"` : ''}${ok[n].argent ? ' opacity=".75"' : ''}>${CASES[n - 1].e}</text>`;
    else s += `<circle cx="${x.toFixed(1)}" cy="${y}" r="2.2" fill="#fff" opacity=".18"/>`;
  }
  const etoile = !!ok[24];
  s += `<text class="etoile${etoile ? ' on' : ''}${etoile && nouvelle === 24 ? ' allume' : ''}" x="60" y="13" font-size="18" text-anchor="middle" opacity="${etoile ? 1 : .25}">⭐</text>`;
  $('sapin').innerHTML = s;
  if (nouvelle) {
    const carte = document.querySelector('.sapin');
    carte.classList.remove('fete'); void carte.offsetWidth; carte.classList.add('fete');
  }
  const nb = Object.keys(ok).length;
  $('sapin-t').textContent = `Mon sapin · ${nb}/24`;
  $('sapin-p').textContent = etoile && nb === 24 ? 'Il est complet, et l\'étoile brille. Joyeux Noël !'
    : etoile ? 'L\'étoile brille ! Les cases manquées peuvent encore être ouvertes.'
    : 'Chaque case ouverte ajoute une décoration : dorée si tu trouves, argentée si tu demandes la réponse. L\'étoile s\'allume le 24.';
}

// ---------- Calendrier ----------
function calendrier(nouvelle) {
  $('cal').hidden = false; $('case').hidden = true;
  $('sub').textContent = jour === 0 ? 'Rendez-vous le 1er décembre pour ouvrir la première case !'
    : jour > 24 ? 'Noël est passé, mais toutes les cases restent ouvertes jusqu\'au 6 janvier.'
    : 'Une case par jour, jusqu\'au 24 décembre';
  $('grid').innerHTML = ORDRE.map((n, i) => {
    const c = COULEURS[(n * 5) % COULEURS.length], ok = data.cases[n];
    if (ok) return `<button class="d done ${ok.argent ? 'argent ' : ''}${GRANDES[n] || ''}" data-n="${n}" style="--i:${i}"><small>${n}</small>${CASES[n - 1].e}</button>`;
    const etat = n === jour ? 'today' : n > jour ? 'lock' : '';
    return `<button class="d ${etat} ${GRANDES[n] || ''}" style="--c:${c};--i:${i}" data-n="${n}" aria-label="Case ${n}">${n === jour ? '<span class="noeud" aria-hidden="true">🎀</span>' : ''}${n}</button>`;
  }).join('');
  sapin(nouvelle);
}

$('grid').addEventListener('click', (ev) => {
  const b = ev.target.closest('.d'); if (!b) return;
  const n = +b.dataset.n;
  if (n > jour) {
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    const k = document.createElement('span'); k.className = 'cadenas'; k.textContent = '🔒'; b.append(k);
    setTimeout(() => k.remove(), 900);
    toast(jour === 0 ? 'Patience, le calendrier commence le 1er décembre !' : `Patience ! Cette case s'ouvre le ${n} décembre.`);
    return;
  }
  if (data.cases[n] || matchMedia('(prefers-reduced-motion: reduce)').matches) { location.hash = n; return; }
  // Les deux battants s'ouvrent sur une lumière dorée, puis la case grandit jusqu'à remplir l'écran.
  const c = b.style.getPropertyValue('--c');
  b.classList.remove('today'); b.classList.add('ouvre');
  b.innerHTML = `<i class="rayons"></i><span class="b-g" style="--c:${c}"></span><span class="b-d" style="--c:${c}"></span>`;
  vibre(15);
  setTimeout(() => {
    const r = b.getBoundingClientRect(), z = document.createElement('div');
    z.className = 'zoom';
    z.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.append(z);
    requestAnimationFrame(() => requestAnimationFrame(() => z.classList.add('plein')));
    setTimeout(() => { location.hash = n; z.classList.add('fin'); setTimeout(() => z.remove(), 450); }, 420);
  }, 620);
});

// ---------- Une case ----------
function ouvrir(n) {
  const c = CASES[n - 1], fait = data.cases[n];
  $('cal').hidden = true; $('case').hidden = false;
  scrollTo(0, 0);
  const date = new Date(annee, 11, n).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const titre = { quiz: 'Question de Noël', enigme: 'Qui suis-je ?', melange: 'Mot mélangé' }[c.t];
  let corps = '';
  if (c.t === 'quiz') {
    corps = `<p>${c.q}</p><div class="choix">${c.c.map((x, i) => `<button data-i="${i}">${x}</button>`).join('')}</div>`;
  } else {
    corps = (c.t === 'melange' ? `<p>Remets les lettres dans l'ordre. Indice : ${c.q}</p><div class="melange">${c.m}</div>` : `<p>${c.q}</p>`) +
      `<form class="rep" id="rep"><input id="rep-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ta réponse…" aria-label="Ta réponse"><button>OK</button></form>
       <button class="aide" id="aide" hidden>Je donne ma langue au chat</button>`;
  }
  $('case').innerHTML = `<div class="porte${fait ? ' gagne' : ''}" id="porte"><i class="rayons"></i><span class="cadeau">${fait ? c.e : '🎁'}</span><div class="battant">${n}</div></div>
    <div class="card monte"><div class="k">${date} · ${titre}</div><h2>Case n°${n}</h2>${corps}<div id="fin"></div></div>`;
  $('case').querySelector('.k').textContent = $('case').querySelector('.k').textContent.replace(/^./, (x) => x.toUpperCase());

  if (fait) { fin(n, fait.argent, true); return; }
  if (c.t === 'quiz') {
    $('case').querySelectorAll('.choix button').forEach((b) => b.onclick = () => {
      const i = +b.dataset.i, bon = i === c.ok;
      $('case').querySelectorAll('.choix button').forEach((x) => { x.disabled = true; if (+x.dataset.i === c.ok) x.classList.add('bon'); });
      if (!bon) { b.classList.add('mauvais'); vibre([30, 40, 30]); }
      gagne(n, !bon);
    });
  } else {
    let essais = 0;
    $('rep').onsubmit = (ev) => {
      ev.preventDefault();
      const v = $('rep-in').value;
      if (!v.trim()) return;
      if (juste(v, c.r)) { gagne(n, false); return; }
      essais++;
      $('rep').classList.remove('faux'); void $('rep').offsetWidth; $('rep').classList.add('faux');
      vibre([30, 40, 30]);
      toast(essais === 1 ? 'Pas tout à fait… essaie encore !' : 'Toujours pas. Tu peux demander la réponse.');
      $('aide').hidden = false;
    };
    $('aide').onclick = () => gagne(n, true);
    if (!matchMedia('(pointer: coarse)').matches) $('rep-in').focus();
  }
}

function gagne(n, argent) {
  data.cases[n] = { e: CASES[n - 1].e, ...(argent ? { argent: 1 } : {}) };
  save();
  const porte = $('porte'), cadeau = porte.querySelector('.cadeau');
  porte.classList.add('gagne');
  cadeau.classList.remove('pop'); void cadeau.offsetWidth; cadeau.classList.add('pop');
  setTimeout(() => { cadeau.textContent = CASES[n - 1].e; }, 180);
  confettis(porte, argent);
  vibre(argent ? 20 : [20, 60, 40]);
  fin(n, argent, false);
}

// Pluie de confettis qui part du cadeau : or, rouge, vert et blanc (argent et blanc si la réponse a été donnée).
function confettis(el, argent) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), box = document.createElement('div');
  box.className = 'confettis';
  box.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
  const cols = argent ? ['#d9d9d9', '#ffffff', '#a8b3bd'] : ['#e0b04a', '#ffd23f', '#c8102e', '#1f7a4d', '#ffffff'];
  let h = '';
  for (let i = 0; i < (argent ? 28 : 60); i++) {
    const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 170;
    h += `<i style="--x:${(Math.cos(a) * v).toFixed(0)}px;--y:${(Math.sin(a) * v - 80).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;` +
      `--d:${(0.9 + Math.random() * 0.7).toFixed(2)}s;background:${cols[i % cols.length]};${i % 3 ? '' : 'border-radius:50%;'}` +
      `width:${(5 + Math.random() * 5).toFixed(0)}px;height:${(7 + Math.random() * 7).toFixed(0)}px"></i>`;
  }
  box.innerHTML = h;
  document.body.append(box);
  setTimeout(() => box.remove(), 1800);
}

const vibre = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

function fin(n, argent, deja) {
  const c = CASES[n - 1];
  const rep = c.t === 'quiz' ? c.c[c.ok] : c.r[0].replace(/^./, (x) => x.toUpperCase());
  if (c.t !== 'quiz') {
    $('rep').hidden = true; $('aide').hidden = true;
  } else if (deja) {
    $('case').querySelectorAll('.choix button').forEach((x) => { x.disabled = true; if (+x.dataset.i === c.ok) x.classList.add('bon'); });
  }
  const msg = argent ? `La réponse était « ${rep} ». ${c.e} rejoint quand même ton sapin, en argent.`
    : deja ? `Réponse : « ${rep} ». ${c.e} est sur ton sapin.` : `Bravo ! « ${rep} », c'est ça. ${c.e} rejoint ton sapin, en or.`;
  $('fin').innerHTML = `<div class="bilan${deja ? '' : ' entre'}${argent ? ' argent' : ''}">${msg}<br><span style="font-weight:400">${c.info}</span></div>
    <div class="suite"><button id="voir">🎄 Voir mon sapin</button></div>`;
  $('voir').onclick = () => { history.replaceState(null, '', location.pathname + location.search); calendrier(deja ? 0 : n); setTimeout(() => document.querySelector('.sapin').scrollIntoView({ behavior: 'smooth', block: 'center' }), deja ? 0 : 250); };
}

function route() {
  const n = parseInt(location.hash.slice(1), 10);
  if (n >= 1 && n <= 24 && n <= jour) ouvrir(n); else calendrier();
}
addEventListener('hashchange', route);
$('back').onclick = (ev) => { if (!$('case').hidden) { ev.preventDefault(); history.replaceState(null, '', location.pathname + location.search); calendrier(); } };
route();
