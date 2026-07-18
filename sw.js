var CACHE_NAME = 'mafia-v1.0.3';
var CACHED_FILES = [
  './',
  './index.html',
  './css/style.css',
  './js/roles.js',
  './js/validation.js',
  './js/game.js',
  './js/sound.js',
  './js/app.js',
  './js/screens/dashboard.js',
  './js/screens/playerNames.js',
  './js/screens/roleReveal.js',
  './js/screens/night.js',
  './js/screens/day.js',
  './js/screens/gameOver.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './Sounds/night-sleep.m4a',
  './Sounds/night-doctor-wake.m4a',
  './Sounds/night-police-wake.m4a',
  './Sounds/city-wakes.m4a'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CACHED_FILES);
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE_NAME; })
          .map(function (key) { return caches.delete(key); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Network-first: always try to fetch the latest file over the network so
// updates show up immediately, falling back to the cache only when offline.
self.addEventListener('fetch', function (event) {
  event.respondWith(
    fetch(event.request)
      .then(function (response) {
        var responseCopy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, responseCopy);
        });
        return response;
      })
      .catch(function () {
        return caches.match(event.request);
      })
  );
});
