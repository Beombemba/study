// 오프라인 캐시: 한 번 열면 이후 네트워크 없이 동작 (파일 처리는 원래부터 기기 안에서만)
const CACHE = "carry-v1.2.0";
const ASSETS = ["./", "index.html", "README.md", "worker.js", "carry.js", "fuzz.js", "lib/mupdf.js", "lib/mupdf-wasm.js", "lib/mupdf-wasm.wasm", "manifest.webmanifest", "icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
