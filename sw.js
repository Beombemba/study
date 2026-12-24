// 오프라인 캐시 (BEOMBEMBA): 한 번 열어 본 페이지 · 그림 · 글꼴은 인터넷 없이도 열림.
// 화면 파일(html · json)은 인터넷이 되면 항상 최신을 받고, 실패하거나 3초 넘게 걸리면 저장본을 씀.
// 그림 · 글꼴 · Firebase 스크립트는 저장본 우선. 문제 · 기록 데이터는 Firestore 자체 오프라인 저장(enablePersistence)이 맡음.
// carry/(필기 이전)는 자기 서비스 워커가 따로 있음.
const CACHE = "bmb-v14";
const CORE = ["./", "index.html", "report.js", "manifest.webmanifest", "icon.png", "normal/", "normal/index.html", "b737/", "b737/index.html", "b737/content.json", "b737/schedule.json", "lunch/",
"normal/img/fctm-fma-hdgsel.jpg", "normal/img/fctm-fma-lnav-vnav.jpg", "normal/img/pom-aor-capt.jpg", "normal/img/pom-aor-fo.jpg", "normal/img/pom-ch8-emerdes.jpg", "normal/img/pom-fig1-takeoff.jpg", "normal/img/pom-fig2-ils.jpg", "normal/img/pom-fig3-vnav.jpg", "normal/img/pom-fig4-vs.jpg", "normal/img/pom-fig5-ga.jpg", "normal/img/pom-scanflow.jpg", "normal/img/qrh-mi-00.png", "normal/img/qrh-mi-01.png", "normal/img/qrh-mi-02.png", "normal/img/qrh-mi-03.png", "normal/img/qrh-mi-04.png", "normal/img/qrh-mi-05.png", "normal/img/qrh-mi-06.png", "normal/img/qrh-mi-07.png", "normal/img/qrh-mi-08.png", "normal/img/qrh-mi-09.png", "normal/img/qrh-mi-10.png", "normal/img/qrh-mi-11.png", "normal/img/qrh-mi-12.png"];
const CDN = ["https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })));
    await Promise.all(CDN.map((u) => fetch(u, { mode: "no-cors" }).then((r) => c.put(u, r)).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("bmb-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function networkFirst(req) {
  return caches.open(CACHE).then((c) => {
    const net = fetch(req, { cache: "no-cache" }).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
    const fallback = () => c.match(req, { ignoreSearch: true }).then((r) => r || net);
    const slow = new Promise((ok) => setTimeout(ok, 3000)).then(fallback);
    return Promise.race([net.catch(fallback), slow]);
  });
}
function cacheFirst(req) {
  return caches.open(CACHE).then((c) => c.match(req).then((r) => r || fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") c.put(req, res.clone());
    return res;
  })));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.includes("/carry/")) return;
    if (/\.(jpe?g|png|webp|gif|svg)$/i.test(u.pathname)) { e.respondWith(cacheFirst(req)); return; }
    e.respondWith(networkFirst(req));
    return;
  }
  if (u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) { e.respondWith(cacheFirst(req)); return; }
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com" || u.hostname === "cdn.jsdelivr.net") { e.respondWith(cacheFirst(req)); return; }
  // Firestore 등 나머지는 그대로 (Firestore가 자체 오프라인 저장을 씀)
});
