// Basic service worker
self.addEventListener('install', event => {
  // Skip waiting to activate immediately
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  // Claim clients to control all open tabs
  event.waitUntil(clients.claim());
});

// Cache files and handle fetch
self.addEventListener('fetch', event => {
  // Just use normal browser fetch for now
  event.respondWith(fetch(event.request));
});
