'use strict';
// Saves every file on the phone so the course works with no internet.
// Bump VERSION whenever any file changes, or phones keep the old copy.
const VERSION = 'ec-0553f1e99d';
const FILES = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'content.js',
  'srs.js',
  'sync.js',
  'py-worker.js',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/Baloo_2-800.ttf',
  'fonts/Quicksand-500.ttf',
  'fonts/Quicksand-700.ttf',
  'pyodide/pyodide.js',
  'pyodide/pyodide.asm.js',
  'pyodide/pyodide.asm.wasm',
  'pyodide/python_stdlib.zip',
  'pyodide/pyodide-lock.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // sync goes straight to the network
  e.respondWith(
    caches.open(VERSION)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((hit) => hit || fetch(e.request)));
});

self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'status') return;
  caches.open(VERSION)
    .then((c) => c.keys())
    .then((keys) => e.source.postMessage({ type: 'status', ready: keys.length >= FILES.length }));
});
