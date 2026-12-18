const CACHE_NAME = "pokemon-shadow-challenge-v3.9.1";
const ARTWORK_CACHE_NAME = "pokemon-artwork-cache-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./pokemon-data.js",
  "./trivia-data.js",
  "./script.js",
  "./manifest.json",
  "./pokemon-logo.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== ARTWORK_CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Cache-first for Pokémon official artwork so Collection & game images never reload
  if (
    url.hostname === "raw.githubusercontent.com" &&
    url.pathname.includes("/PokeAPI/sprites/")
  ) {
    event.respondWith(
      caches.open(ARTWORK_CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached && !(event.request.mode === "cors" && cached.type === "opaque")) {
            return cached;
          }
          return fetch(event.request).then((response) => {
            if (response && (response.status === 200 || response.type === "opaque")) {
              cache.put(event.request, response.clone());
            }
            return response;
          });
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for app shell so GitHub Pages updates appear immediately
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
