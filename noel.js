// Habillage de Noël « Sapin et or » : tuiles rouge, vert et or qui se balancent (styles dans style.css),
// et sur les pages qui le demandent (data-deco="neige" sur la balise script) des paillettes dorées et un peu de neige.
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

  // Icône de Noël (icons/noel/) : iOS la lit au moment où on ajoute le site à l'écran d'accueil.
  document.querySelectorAll('link[rel="apple-touch-icon"], link[rel="icon"]').forEach((l) => {
    const h = l.getAttribute('href');
    if (h && !h.includes('icons/noel/')) l.setAttribute('href', h.replace('icons/', 'icons/noel/'));
  });
  const man = document.querySelector('link[rel="manifest"]');
  if (man) man.setAttribute('href', man.getAttribute('href').replace('manifest.webmanifest', 'manifest-noel.webmanifest'));
  const deco = script && script.dataset.deco === 'neige';
  if (!deco) return;
  root.classList.add('noel-deco');
  if (script.dataset.sombre !== undefined) root.classList.add('noel-sombre');

  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Paillettes dorées qui scintillent et quelques flocons, derrière le contenu.
  function go() {
    const box = document.createElement('div');
    box.className = 'noel-ciel';
    box.setAttribute('aria-hidden', 'true');
    let html = '';
    for (let i = 0; i < 18; i++) {
      html += `<i class="p" style="left:${rnd(0, 97).toFixed(1)}%;top:${rnd(0, 97).toFixed(1)}%;--s:${rnd(8, 16).toFixed(0)}px;` +
        `--t:${rnd(2, 4).toFixed(1)}s;--dl:-${rnd(0, 4).toFixed(1)}s"></i>`;
    }
    for (let i = 0; i < (calme ? 0 : 16); i++) {
      html += `<i class="f" style="left:${rnd(0, 100).toFixed(1)}%;--s:${rnd(3, 6).toFixed(1)}px;--o:${rnd(.35, .8).toFixed(2)};` +
        `--t:${rnd(12, 22).toFixed(1)}s;--dl:-${rnd(0, 22).toFixed(1)}s;--dx:${rnd(-30, 30).toFixed(0)}px"></i>`;
    }
    box.innerHTML = html;
    document.body.prepend(box);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
