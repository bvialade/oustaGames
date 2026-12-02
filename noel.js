// Habillage de Noël : tuiles enneigées, bonnet sur les titres, et sur les pages qui le demandent
// (data-deco="neige" sur la balise script) une guirlande lumineuse et de la neige qui tombe derrière le contenu.
//
// Interrupteur général : 'auto' = du 1er décembre au 6 janvier, 'off' = jamais, 'on' = toute l'année.
// Pour couper l'habillage sans retirer le code, passer NOEL à 'off'.
// Chaque joueur peut aussi le couper chez lui (lien en bas de l'accueil, mémorisé dans ousta.noel).
(function () {
  const NOEL = 'auto';

  const script = document.currentScript;
  let mode = NOEL;
  if (NOEL !== 'off') {
    try {
      const url = new URLSearchParams(location.search).get('noel');
      if (url === 'on' || url === 'off') localStorage.setItem('ousta.noel', url);
      if (url === 'auto') localStorage.removeItem('ousta.noel');
      mode = localStorage.getItem('ousta.noel') || NOEL;
    } catch {}
  }
  const d = new Date();
  const saison = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  window.NOEL = { saison: NOEL !== 'off' && saison, actif: mode === 'on' || (mode === 'auto' && saison) };
  if (!window.NOEL.actif) return;

  const root = document.documentElement;
  root.classList.add('noel');
  const deco = script && script.dataset.deco === 'neige';
  if (!deco) return;
  root.classList.add('noel-deco');
  if (script.dataset.sombre !== undefined) root.classList.add('noel-sombre');

  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function neige() {
    const box = document.createElement('div');
    box.className = 'noel-neige';
    box.setAttribute('aria-hidden', 'true');
    const n = calme ? 14 : Math.min(40, Math.round(innerWidth / 14));
    let html = '';
    for (let i = 0; i < n; i++) {
      const size = rnd(6, 16).toFixed(1);
      html += `<i style="left:${rnd(0, 100).toFixed(1)}%;--s:${size}px;--o:${rnd(.45, .95).toFixed(2)};` +
        `--t:${rnd(9, 18).toFixed(1)}s;--dl:-${rnd(0, 18).toFixed(1)}s;--dx:${rnd(-30, 30).toFixed(0)}px;` +
        (calme ? `top:${rnd(0, 100).toFixed(1)}%;` : '') + `">${size > 11 ? '❄' : ''}</i>`;
    }
    box.innerHTML = html;
    document.body.prepend(box);
  }

  function guirlande() {
    let el = document.querySelector('.noel-guirlande');
    if (!el) {
      el = document.createElement('div');
      el.className = 'noel-guirlande';
      el.setAttribute('aria-hidden', 'true');
      document.body.prepend(el);
    }
    const w = Math.max(320, document.documentElement.clientWidth);
    const pas = 38, creux = 15, haut = 3;
    const couleurs = ['#ff3b3b', '#ffd23f', '#22c55e', '#3b82f6', '#f472b6'];
    let fil = `M0 ${haut}`, ampoules = '';
    for (let x = 0, i = 0; x < w + pas; x += pas, i++) {
      fil += ` Q${x + pas / 2} ${creux * 2 - haut} ${x + pas} ${haut}`;
      const bx = x + pas / 2, by = creux;
      ampoules += `<g class="b b${i % 3}" transform="translate(${bx} ${by})">` +
        `<rect x="-2.5" y="-1" width="5" height="4" rx="1" fill="#6b7280"/>` +
        `<ellipse cx="0" cy="8" rx="4.6" ry="6.4" fill="${couleurs[i % couleurs.length]}"/>` +
        `<ellipse cx="-1.4" cy="6" rx="1.2" ry="2.2" fill="#fff" opacity=".55"/></g>`;
    }
    el.innerHTML = `<svg width="${w}" height="34" viewBox="0 0 ${w} 34"><path d="${fil}" fill="none" stroke="var(--noel-fil)" stroke-width="1.6"/>${ampoules}</svg>`;
  }

  function go() {
    neige();
    guirlande();
    let t;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(guirlande, 150); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
