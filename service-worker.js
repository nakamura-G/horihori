// オフライン用。ページ本体はつながっていれば必ず新しいものを取り、切れていれば保存ぶんを出す。
// 版を出すたびに VERSION を1つ上げる（上げ忘れると古い版が残る）。
const VERSION = 'horihori-v3';
const FILES = ['./', './index.html', './styles.css', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png',
  './src/main.js', './src/ui.js', './src/surface.js', './src/render.js', './src/textures.js', './src/art.js', './src/audio.js', './src/input.js', './src/data.js', './src/rng.js', './src/terrain.js', './src/player.js', './src/tools.js', './src/creatures.js', './src/contracts.js', './src/museum.js', './src/game-state.js', './src/save-data.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(q => q.startsWith('horihori-') && q !== VERSION).map(q => caches.delete(q)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL(self.registration.scope).pathname; if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(root) || e.request.headers.has('range')) return;
  const p = './' + u.pathname.slice(root.length); if (!FILES.includes(p)) return; const isPage = p === './' || p === './index.html';
  if (isPage) return e.respondWith(fetch(e.request.url, { cache: 'no-store' }).then(r => r.ok ? r : Promise.reject()).catch(() => caches.open(VERSION).then(c => c.match('./index.html'))));
  e.respondWith(caches.open(VERSION).then(c => c.match(p)).then(h => h || fetch(e.request)));
});
