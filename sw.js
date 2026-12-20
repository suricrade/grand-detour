/* Le Grand Détour — fonctionnement hors ligne */
const VERSION = 'gd-v1';
const FICHIERS = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/verif.js', 'js/plateau.js', 'js/app.js',
  'data/estimation.json', 'data/lien.json',
  'assets/fredoka.woff2', 'assets/icone-180.png', 'assets/icone-192.png', 'assets/icone-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (avec délai court), sinon cache : les nouvelles questions arrivent
// dès qu'il y a du réseau, et le jeu marche quand le réseau saute.
function reseauDabord(req) {
  return new Promise((ok) => {
    let fini = false;
    const depuisCache = () => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'));
    const minuteur = setTimeout(() => { if (!fini) { fini = true; depuisCache().then(ok); } }, 2500);
    fetch(req).then((rep) => {
      if (rep && rep.ok) {
        const copie = rep.clone();
        caches.open(VERSION).then((c) => c.put(req, copie));
      }
      if (!fini) { fini = true; clearTimeout(minuteur); ok(rep && rep.ok ? rep : depuisCache()); }
    }).catch(() => {
      if (!fini) { fini = true; clearTimeout(minuteur); depuisCache().then(ok); }
    });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(reseauDabord(req));
});
