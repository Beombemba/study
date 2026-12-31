// 오프라인 캐시 (BEOMBEMBA): 한 번 열어 본 페이지 · 그림 · 글꼴은 인터넷 없이도 열림.
// 화면 파일(html · json)은 인터넷이 되면 항상 최신을 받고, 실패하거나 3초 넘게 걸리면 저장본을 씀.
// 그림 · 글꼴 · Firebase 스크립트는 저장본 우선. 문제 · 기록 데이터는 Firestore 자체 오프라인 저장(enablePersistence)이 맡음.
// carry/(필기 이전)는 자기 서비스 워커가 따로 있음.
const CACHE = "bmb-v30";
const CORE = ["./", "index.html", "study.css", "report.js", "manifest.webmanifest", "icon.png", "normal/", "normal/index.html", "b737/", "b737/index.html", "b737/content.json", "b737/schedule.json", "lunch/",
"normal/img/fctm-fma-hdgsel.jpg", "normal/img/fctm-fma-lnav-vnav.jpg", "normal/img/pom-aor-capt.jpg", "normal/img/pom-aor-fo.jpg", "normal/img/pom-ch8-emerdes.jpg", "normal/img/pom-fig1-takeoff.jpg", "normal/img/pom-fig2-ils.jpg", "normal/img/pom-fig3-vnav.jpg", "normal/img/pom-fig4-vs.jpg", "normal/img/pom-fig5-ga.jpg", "normal/img/pom-scanflow.jpg", "normal/img/qrh-mi-00.png", "normal/img/qrh-mi-01.png", "normal/img/qrh-mi-02.png", "normal/img/qrh-mi-03.png", "normal/img/qrh-mi-04.png", "normal/img/qrh-mi-05.png", "normal/img/qrh-mi-06.png", "normal/img/qrh-mi-07.png", "normal/img/qrh-mi-08.png", "normal/img/qrh-mi-09.png", "normal/img/qrh-mi-10.png", "normal/img/qrh-mi-11.png", "normal/img/qrh-mi-12.png"];
const PICS = ["abrk.webp", "acond.webp", "acp.webp", "aice.webp", "alap.webp", "alat.webp", "alnf.webp", "apug.webp", "apus.webp", "astart.webp", "bpress.webp", "cargo.webp", "cb.webp", "clb.webp", "clock.webp", "dep.webp", "des.webp", "dis1.webp", "dis2.webp", "dsel.webp", "eexit.webp", "efis.webp", "elec.webp", "elt.webp", "emeq.webp", "eng.webp", "engd.webp", "eqc.webp", "expclb.webp", "expn1.webp", "fctl.webp", "fdas.webp", "fire1.webp", "fire2.webp", "fire3.webp", "flap.webp", "flap5.webp", "flow1.webp", "fr.webp", "fuel.webp", "gear.webp", "gearo.webp", "gps.webp", "gpws.webp", "hyd.webp", "hydq.webp", "ident.webp", "ign.webp", "irs.webp", "isdu.webp", "isfd.webp", "legs.webp", "loc00.webp", "loc01.webp", "loc02.webp", "loc03.webp", "loc04.webp", "loc05.webp", "loc06.webp", "loc07.webp", "loc08.webp", "loc09.webp", "loc10.webp", "loc11.webp", "loc12.webp", "loc13.webp", "loc14.webp", "loc15.webp", "loc16.webp", "loc17.webp", "loc18.webp", "loc19.webp", "loc20.webp", "loc21.webp", "loc22.webp", "loc23.webp", "loc24.webp", "loc25.webp", "loc26.webp", "loc27.webp", "loc28.webp", "loc29.webp", "loc30.webp", "loc31.webp", "loc32.webp", "loc33.webp", "loc34.webp", "loc35.webp", "loc36.webp", "loc37.webp", "loc38.webp", "loc39.webp", "loc40.webp", "loc41.webp", "loc42.webp", "ltg.webp", "ltg2.webp", "ltgp.webp", "mach.webp", "mcp.webp", "mlt.webp", "n1lim.webp", "nadp1.webp", "nadp2.webp", "navd.webp", "navr.webp", "nws.webp", "o2.webp", "oilq.webp", "oxy.webp", "panels.json", "paxo.webp", "pbrake.webp", "pfd.webp", "posinit.webp", "press.webp", "probe.webp", "pseu.webp", "recall.webp", "rte.webp", "rtp.webp", "seat.webp", "sign.webp", "sint.webp", "sot.webp", "spdb.webp", "stall.webp", "stc.webp", "sto.webp", "toblp.webp", "toref1.webp", "vr.webp", "wheat.webp", "wip.webp", "wx.webp", "xpdr.webp"].map((n) => "normal/img/pn/" + n);   // 패널 그림: 못 받아도 설치는 된다
const CDN = ["https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })));
    await Promise.all(PICS.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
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
