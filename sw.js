'use strict';
/*
 * Service worker shell PWA PINTARU INHIL.
 * Hanya meng-cache file shell statis di folder ini.
 * URL aplikasi Apps Script dan data aplikasi TIDAK di-cache:
 * permintaan lintas-origin dibiarkan lewat ke jaringan apa adanya.
 * Naikkan versi cache bila file shell berubah.
 */
var CACHE_NAME = 'pintaru-inhil-shell-v1';
var SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL_FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        return name === CACHE_NAME ? null : caches.delete(name);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  /* Lintas-origin (termasuk aplikasi Apps Script): jangan cache. */
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    /* Navigasi shell: network-first, jatuh ke cache bila offline. */
    event.respondWith(
      fetch(request).then(function (response) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put('./index.html', copy);
        });
        return response;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  /* File shell lain: cache-first, lalu jaringan dan simpan salinannya. */
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
