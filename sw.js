// Garde les fichiers en cache pour jouer hors connexion.
// Les fichiers sont toujours redemandés au réseau d'abord, donc les mises à jour arrivent seules.
const VERSION = 'v32';
const CORE = [
  './', 'index.html', 'style.css', 'stats.js', 'noel.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/apple-touch-icon.png', 'manifest-noel.webmanifest',
  'icons/noel/icon-192.png', 'icons/noel/apple-touch-icon.png',
  'mot/', 'mot/index.html', 'mot/mot.js', 'mot/words.js', 'mot/dico/5.txt',
  'geo/', 'geo/index.html', 'geo/geo.js', 'geo/countries.js', 'geo/indices.js',
  'frontieres/', 'frontieres/index.html', 'frontieres/frontieres.js', 'frontieres/data.js',
  'quiz/', 'quiz/index.html', 'quiz/quiz.js',
  'revue/', 'revue/index.html', 'revue/revue.js',
  'droit/', 'droit/index.html', 'droit/droit.js', 'droit/themes.js',
  'droit/q/penal.js', 'droit/q/civil.js', 'droit/q/social.js', 'droit/q/affaires.js', 'droit/q/societes.js',
  'droit/q/suretes.js', 'droit/q/administratif.js', 'droit/q/dip.js', 'droit/q/europeen.js', 'droit/q/constitutionnel.js', 'droit/q/libertes.js',
  'code/', 'code/index.html', 'code/code.js', 'code/themes.js', 'code/panneaux.js', 'code/scenes.js',
  'code/s/circulation.js', 'code/s/conducteur.js', 'code/s/route.js', 'code/s/usagers.js', 'code/s/divers.js', 'code/s/secours.js', 'code/s/vehicule.js', 'code/s/mecanique.js', 'code/s/equipements.js', 'code/s/environnement.js',
  'code/q/circulation.js', 'code/q/conducteur.js', 'code/q/route.js', 'code/q/usagers.js', 'code/q/divers.js',
  'code/q/secours.js', 'code/q/vehicule.js', 'code/q/mecanique.js', 'code/q/equipements.js', 'code/q/environnement.js',
  'sens/', 'sens/index.html', 'sens/sens.js', 'sens/secrets.js', 'sens/vocab.txt',
  'cartes/', 'cartes/index.html', 'cartes/cartes.css', 'cartes/moteur.js', 'cartes/solitaire.js', 'cartes/spider.js',
  'elections/', 'elections/index.html', 'elections/jeu.js', 'elections/data.js',
  'couleurs/', 'couleurs/index.html', 'couleurs/palette.js', 'couleurs/data.js',
  'cartes/freecell.js', 'cartes/dame.js', 'cartes/app.js',
  'avent/', 'avent/index.html', 'avent/avent.js',
  'points/', 'points/index.html', 'points/moteur.js', 'points/niveaux.js', 'points/jeu.js',
  'pharaon/', 'pharaon/index.html', 'pharaon/jeu.js', 'pharaon/mots.js',
  'pousse/', 'pousse/index.html', 'pousse/pousse.css', 'pousse/physique.js', 'pousse/jeu.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Réseau d'abord (pour avoir la dernière version), cache si hors ligne.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(VERSION).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
