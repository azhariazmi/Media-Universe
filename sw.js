const CACHE_NAME = "your-universe-v3";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./favicon.svg",
  "./assets/css/style.css",
  "./assets/js/app.js",
  "./assets/js/tv.js",
  "./assets/js/radio.js",
  "./assets/js/player.js",
  "./assets/js/playlist.js",
  "./assets/js/favorites.js",
  "./assets/images/logo.svg"
];

/* ---------------------------------
   INSTALL
--------------------------------- */

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        // Cache files individually so one missing file
        // does not prevent the entire service worker installing.
        await Promise.all(
          APP_FILES.map(async file => {
            try {
              await cache.add(file);
            } catch (error) {
              console.warn("Unable to cache:", file, error);
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

/* ---------------------------------
   ACTIVATE
--------------------------------- */

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => {
        return Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        );
      })
      .then(() => self.clients.claim())
  );
});

/* ---------------------------------
   FETCH
--------------------------------- */

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // Only handle GET requests from this website.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Do not cache live TV or radio stream URLs.
  // Only handle the application's own files and playlists.

  if (url.pathname.endsWith(".m3u")) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy))
              .catch(error => {
                console.warn("Playlist cache failed:", error);
              });
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);

          if (cached) return cached;

          return new Response(
            "Playlist is unavailable while offline.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain"
              }
            }
          );
        })
    );

    return;
  }

  // Application shell: cache first, then network.
  event.respondWith(
    caches.match(request)
      .then(cached => {
        if (cached) return cached;

        return fetch(request)
          .then(response => {
            if (response.ok) {
              const copy = response.clone();

              caches.open(CACHE_NAME)
                .then(cache => cache.put(request, copy))
                .catch(error => {
                  console.warn("Asset cache failed:", error);
                });
            }

            return response;
          });
      })
      .catch(() => {
        // Fallback for navigation requests while offline.
        if (request.mode === "navigate") {
          return caches.match("./index.html");
        }

        return new Response("Resource unavailable.", {
          status: 503,
          headers: {
            "Content-Type": "text/plain"
          }
        });
      })
  );
});
