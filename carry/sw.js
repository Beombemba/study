// 오프라인 캐시: 한 번 열면 이후 네트워크 없이 동작 (파일 처리는 원래부터 기기 안에서만)
const CACHE = "carry-v1.4.0";
const ASSETS = ["./", "index.html", "README.md", "worker.js", "carry.js", "fuzz.js", "lib/mupdf.js", "lib/mupdf-wasm.js", "lib/mupdf-wasm.wasm", "manifest.webmanifest", "icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com" || (u.hostname === "cdn.jsdelivr.net" && u.pathname.includes("/pretendard"))) {
    // 웹폰트: 처음 받을 때 저장해 두고 오프라인에서도 같은 글꼴로
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((res) => { if (res.ok || res.type === "opaque") c.put(e.request, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
