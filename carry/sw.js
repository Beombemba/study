// 오프라인 캐시: 한 번 열면 이후 네트워크 없이 동작 (파일 처리는 원래부터 기기 안에서만)
// 화면·엔진 파일은 인터넷이 되면 항상 최신을 받고(실패하거나 3초 넘게 걸리면 저장본), 큰 lib/는 저장본 우선.
const CACHE = "carry-v1.8.1";
const ASSETS = ["./", "index.html", "../study.css", "README.md", "worker.js", "carry.js", "fuzz.js", "lib/mupdf.js", "lib/mupdf-wasm.js", "lib/mupdf-wasm.wasm", "manifest.webmanifest", "icon.png"];
// cache:"reload" → 브라우저 HTTP 캐시에 남은 예전 파일을 저장하지 않도록
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("carry-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function networkFirst(req) {
  return caches.open(CACHE).then((c) => {
    const net = fetch(req, { cache: "no-cache" }).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
    const fallback = () => c.match(req, { ignoreSearch: true }).then((r) => r || net);
    const slow = new Promise((ok) => setTimeout(ok, 3000)).then(fallback);
    return Promise.race([net.catch(fallback), slow]);
  });
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com" || (u.hostname === "cdn.jsdelivr.net" && u.pathname.includes("/pretendard"))) {
    // 웹폰트: 처음 받을 때 저장해 두고 오프라인에서도 같은 글꼴로
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((res) => { if (res.ok || res.type === "opaque") c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (u.origin === self.location.origin && !u.pathname.includes("/lib/")) { e.respondWith(networkFirst(e.request)); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
