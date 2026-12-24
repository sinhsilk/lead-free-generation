/* Lead-Free Generation Organization service worker.
   (service-worker-2026-12-20)
   The manifest already declares a standalone PWA with a
   share_target, but no service worker was registered, so the
   installed app had no offline behaviour at all.
   Strategy, deliberately conservative:
   - Navigations: network-first, so live content always wins;
     a successful plain page (200, not redirected, no query
     string) is kept as the offline fallback for that URL.
     Navigation preload (nav-preload-2026-12-20) starts the
     network request in parallel with service-worker startup
     instead of after it; fetch(request) remains the fallback
     when preload is unavailable.
   - Static assets under /assets/: cache-first ONLY when the
     name is hashed or carries ?v= (stale entries unreachable
     after an update); unversioned files (swr-unversioned-2026-12-20,
     e.g. the canonical founder photo) are stale-while-revalidate
     so a same-name replacement reaches returning visitors.
   - A page never visited falls back to the precached
     /offline page (all 12 languages) instead of the
     browser error page.
   - Everything else is left to the network untouched: API
     calls, form posts, the Academy dashboard, press pages,
     feeds, JSON/search indexes and PDFs are never cached. */
"use strict";

var CACHE = "lfg-v6";  /* sw-cache-trim-2026-12-20 */
var MAX_ENTRIES = 120;  /* sw-cache-trim-2026-12-20 */
var OFFLINE = "/offline";  /* offline-fallback-2026-12-20 */
var ASSET_RE = /\.(?:css|js|png|jpe?g|webp|avif|svg|ico|woff2?)$/i;
var IMMUTABLE_RE = /[.-][0-9a-f]{8}\.[a-z0-9]+$/i;
var BYPASS_RE = /^\/(?:[a-z]{2}\/)?(?:api|press)\/|\/academy\/dashboard\//;

/* Bound the cache (sw-cache-trim-2026-12-20): every visited
   page and asset was kept forever, so heavy browsing could
   grow the cache past the origin quota and the browser would
   evict everything, offline fallback included. Keep the
   newest MAX_ENTRIES entries; /offline and the 12 language
   home pages are never trimmed. */
function trimCache(cache) {
  return cache.keys().then(function (keys) {
    var excess = keys.length - MAX_ENTRIES;
    if (excess <= 0) return null;
    var chain = Promise.resolve();
    keys.forEach(function (key) {
      if (excess <= 0) return;
      var path;
      try { path = new URL(key.url).pathname; } catch (e) { return; }
      if (path === OFFLINE || path === "/" ||
          /^\/[a-z]{2}\/$/.test(path)) return;
      excess -= 1;
      chain = chain.then(function () { return cache.delete(key); });
    });
    return chain;
  }).catch(function () {});
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.add(OFFLINE);
    }).catch(function () {}).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    Promise.all([
      caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key.indexOf("lfg-") === 0 && key !== CACHE
            ? caches.delete(key)
            : null;
        }));
      }),
      /* nav-preload-2026-12-20: a preload failure must never
         block activation or clients.claim(). */
      self.registration && self.registration.navigationPreload
        ? self.registration.navigationPreload.enable()
            .catch(function () {})
        : null
    ]).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (BYPASS_RE.test(url.pathname)) return;
  if (request.headers.get("range")) return;
  if (request.headers.get("authorization")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      /* nav-preload-2026-12-20: consume the preloaded response
         when present; preload absent/rejected falls back to a
         plain fetch, then to the offline chain below. */
      Promise.resolve(event.preloadResponse)
        .catch(function () { return null; })
        .then(function (preload) {
          return preload || fetch(request);
        })
        .then(function (response) {
        if (response.ok && !response.redirected && !url.search) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            return cache.put(request, copy).then(function () {
              return trimCache(cache);
            });
          }).catch(function () {});
        }
        return response;
      }).catch(function () {
        var langHome = /^\/([a-z]{2})\//.test(url.pathname)
          ? "/" + url.pathname.split("/")[1] + "/" : "/";
        return caches.match(request, { ignoreSearch: true })
          .then(function (cached) {
            return cached || caches.match(langHome);
          })
          .then(function (fallback) {
            return fallback || caches.match(OFFLINE);
          })
          .then(function (fallback) {
            return fallback || Response.error();
          });
      })
    );
    return;
  }

  if (url.pathname.indexOf("/assets/") === 0 &&
      ASSET_RE.test(url.pathname)) {
    var immutable = IMMUTABLE_RE.test(url.pathname) ||
      url.searchParams.has("v");
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached && immutable) return cached;
        var network = fetch(request).then(function (response) {
          if (response.ok && !response.redirected) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              return cache.put(request, copy).then(function () {
              return trimCache(cache);
            });
            }).catch(function () {});
          }
          return response;
        });
        if (cached) {
          /* stale-while-revalidate: serve now, refresh behind */
          event.waitUntil(network.catch(function () {}));
          return cached;
        }
        return network;
      })
    );
  }
});
