/* Lead-Free Generation Organization service worker.
   (service-worker-2026-12-20)
   The manifest already declares a standalone PWA with a
   share_target, but no service worker was registered, so the
   installed app had no offline behaviour at all.
   Strategy, deliberately conservative:
   - Navigations: network-first, so live content always wins;
     a successful plain page (200, not redirected, no query
     string) is kept as the offline fallback for that URL.
   - Static assets under /assets/ (hashed CSS/JS, images,
     fonts): cache-first; hashed names and ?v= versions make
     stale entries unreachable after an update.
   - A page never visited falls back to the precached
     /offline page (all 12 languages) instead of the
     browser error page.
   - Everything else is left to the network untouched: API
     calls, form posts, the Academy dashboard, press pages,
     feeds, JSON/search indexes and PDFs are never cached. */
"use strict";

var CACHE = "lfg-v2";
var OFFLINE = "/offline";  /* offline-fallback-2026-12-20 */
var ASSET_RE = /\.(?:css|js|png|jpe?g|webp|avif|svg|ico|woff2?)$/i;
var BYPASS_RE = /^\/(?:[a-z]{2}\/)?(?:api|press)\/|\/academy\/dashboard\//;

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
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key.indexOf("lfg-") === 0 && key !== CACHE
          ? caches.delete(key)
          : null;
      }));
    }).then(function () { return self.clients.claim(); })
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
      fetch(request).then(function (response) {
        if (response.ok && !response.redirected && !url.search) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            return cache.put(request, copy);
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
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          if (response.ok && !response.redirected) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              return cache.put(request, copy);
            }).catch(function () {});
          }
          return response;
        });
      })
    );
  }
});
