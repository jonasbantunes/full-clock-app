const CACHE_NAME = "clock-v13";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./src/bootstrap.js",
  "./src/dom.js",
  "./src/constants.js",
  "./src/preferences.js",
  "./src/i18n.js",
  "./src/clock.js",
  "./src/fullscreen-wakelock.js",
  "./src/ui.js",
  "./src/service-worker.js",
  "./manifest.webmanifest",
  "./icons/settings-2.svg",
  "./icons/languages.svg",
  "./icons/maximize.svg",
  "./icons/minimize.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_NAME)
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(event.request);
    })
  );
});
