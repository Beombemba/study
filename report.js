// 문제 신고 · 오류 자동 알림 (BEOMBEMBA)
// - 오른쪽 아래 버튼 → 증상 고르기 + 직접 적기 → 운영자 폰으로 ntfy 푸시
// - 화면에서 난 자바스크립트 오류는 자동으로 알림 (같은 오류는 하루 한 번, 한 화면에서 최대 3번)
// - 인터넷이 없으면 기기에 모아 뒀다가 다음에 연결될 때 보냄
// 페이지에서 직접 부르기: BMBReport.open(미리 적을 내용) · BMBReport.error(제목, 내용)
(function () {
  if (window.BMBReport) return;
  var TOPIC = "bmb-study-8ll608wfl13h";
  var NTFY = "https://ntfy.sh/";
  var QKEY = "bmb_rpt_q", DKEY = "bmb_rpt_seen", NKEY = "bmb_rpt_name", RKEY = "bmb_rpt_sent";
  var MAX_AUTO = 3, autoSent = 0, recent = [];

  function appName() {
    var p = location.pathname;
    if (p.indexOf("/carry/") >= 0) return "필기 이전";
    if (p.indexOf("/normal/") >= 0) return "노말 연습";
    if (p.indexOf("/b737/") >= 0) return "기종교육";
    return "문제은행";
  }
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 공간 없음 */ } }
  function standalone() { try { return navigator.standalone || matchMedia("(display-mode: standalone)").matches; } catch (e) { return false; } }
  function device() {
    var ua = navigator.userAgent, d = "기기 모름";
    if (/iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1) d = "iPad"; else if (/iPhone/.test(ua)) d = "iPhone"; else if (/Android/.test(ua)) d = "Android"; else if (/Mac/.test(ua)) d = "Mac"; else if (/Windows/.test(ua)) d = "Windows";
    var os = (ua.match(/OS (\d+[_\d]*)/) || [])[1]; if (os) d += " iOS " + os.replace(/_/g, ".");
    return d + " · " + (standalone() ? "홈 화면 앱" : "브라우저") + " · " + innerWidth + "×" + innerHeight;
  }
  function where() {
    var h = location.pathname.replace(/^.*\/study\//, "/") + location.search + location.hash;
    var t = document.title || "";
    var act = document.querySelector("[aria-current=page], .on[data-t], [aria-pressed=true][data-t]");
    var a = act && act.textContent ? act.textContent.trim().replace(/\s+/g, " ").slice(0, 30) : "";
    return appName() + " " + h + (a ? " · " + a : "") + (t && t !== a ? " · " + t.slice(0, 40) : "");
  }
  function now() { try { return new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }); } catch (e) { return new Date().toISOString(); } }
  function cut(s, n) { s = String(s == null ? "" : s); return s.length > n ? s.slice(0, n) + "…" : s; }

  // ---- 보내기 (실패하면 대기열)
  function post(m) {
    return fetch(NTFY, { method: "POST", body: JSON.stringify(m), keepalive: true }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  function queue(m) { var q = ls(QKEY, []); q.push(m); lsSet(QKEY, q.slice(-20)); }
  function flush() {
    var q = ls(QKEY, []); if (!q.length || !navigator.onLine) return;
    lsSet(QKEY, []);
    q.forEach(function (m) { post(m).catch(function () { queue(m); }); });
  }
  function send(m) {
    m.topic = TOPIC;
    m.message = cut(m.message, 3500);
    if (!navigator.onLine) { queue(m); return Promise.resolve("queued"); }
    return post(m).then(function () { return "sent"; }, function () { queue(m); return "queued"; });
  }

  // ---- 자동 오류
  function autoReport(title, detail) {
    if (autoSent >= MAX_AUTO) return;
    var key = appName() + "|" + cut(title, 120), seen = ls(DKEY, {}), t = Date.now();
    for (var k in seen) if (t - seen[k] > 864e5) delete seen[k];
    if (seen[key]) { lsSet(DKEY, seen); return; }
    seen[key] = t; lsSet(DKEY, seen); autoSent++;
    send({ title: "⚠️ 오류 · " + appName(), tags: ["warning"], priority: 3,
      message: cut(title, 400) + (detail ? "\n" + cut(detail, 1200) : "") + "\n\n📍 " + where() + "\n📱 " + device() + "\n🕒 " + now() });
  }
  function remember(s) { recent.push(now().slice(-8) + " " + cut(s, 300)); if (recent.length > 5) recent.shift(); }
  addEventListener("error", function (e) {
    if (e.target && e.target !== window) return; // 그림 · 파일 로드 실패는 제외 (오프라인일 때 흔함)
    var msg = e.message || "";
    if (!msg || /^Script error\.?$/i.test(msg) || /ResizeObserver loop/i.test(msg) || /firebase not loaded/i.test(msg)) return; // 인터넷 없이 처음 연 경우는 화면에 이미 안내가 나옴
    var at = (e.filename || "").split("/").pop() + ":" + (e.lineno || 0) + ":" + (e.colno || 0);
    remember(msg + " @" + at);
    autoReport(msg, "위치: " + at + (e.error && e.error.stack ? "\n" + e.error.stack.split("\n").slice(0, 4).join("\n") : ""));
  });
  addEventListener("unhandledrejection", function (e) {
    var r = e.reason, msg = r && (r.message || r.code) ? (r.code ? r.code + " " : "") + (r.message || "") : String(r);
    if (/AbortError|NotAllowedError|share/i.test(msg)) return; // 공유 취소 등
    remember("Promise: " + msg);
    autoReport("처리되지 않은 오류: " + msg, r && r.stack ? r.stack.split("\n").slice(0, 4).join("\n") : "");
  });
  addEventListener("online", flush);

  // ---- 화면
  var CSS = "body::after{content:\"\";display:block;height:calc(64px + env(safe-area-inset-bottom))}html[data-rpt-nofab] body::after{display:none}@media print{body::after{display:none}}.bmbr-fab{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom) + var(--bmbr-lift,0px));z-index:9000;width:40px;height:40px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;cursor:pointer;background:var(--card,#fff);color:var(--t2,#5A5E76);box-shadow:0 1px 3px rgba(10,12,40,.18),0 6px 18px rgba(10,12,40,.12);opacity:.88;-webkit-tap-highlight-color:transparent}" +
    ".bmbr-fab:hover{opacity:1}.bmbr-fab svg{width:20px;height:20px}" +
    ".bmbr-ov{position:fixed;inset:0;z-index:9001;background:rgba(10,12,24,.42);display:flex;align-items:flex-end;justify-content:center;padding:12px}" +
    "@media (min-width:600px){.bmbr-ov{align-items:center}}" +
    ".bmbr-card{width:100%;max-width:440px;max-height:calc(100dvh - 24px);overflow:auto;background:var(--card,#fff);color:var(--t,#11131F);border-radius:22px;padding:20px 18px calc(16px + env(safe-area-inset-bottom));font-family:inherit;box-shadow:0 20px 60px rgba(0,0,0,.25)}" +
    ".bmbr-card h3{margin:0 0 4px;font-size:20px;font-weight:800;letter-spacing:-.02em}.bmbr-card p{margin:0 0 14px;font-size:14px;color:var(--t2,#5A5E76);line-height:1.5}" +
    ".bmbr-lb{display:block;font-size:13px;font-weight:700;color:var(--t2,#5A5E76);margin:14px 0 6px}" +
    ".bmbr-chips{display:flex;flex-wrap:wrap;gap:6px}.bmbr-chip{font:inherit;font-size:14.5px;font-weight:600;border:0;border-radius:999px;padding:9px 13px;background:var(--raised,rgba(17,19,34,.06));color:var(--t,#11131F);cursor:pointer}" +
    ".bmbr-chip[aria-pressed=true]{background:var(--sp,#33415E);color:#fff}" +
    ".bmbr-card textarea,.bmbr-card input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;color:var(--t,#11131F);background:var(--raised,rgba(17,19,34,.05));border:0;border-radius:12px;padding:11px 12px;outline:none}" +
    ".bmbr-card textarea{min-height:96px;resize:vertical}.bmbr-card textarea:focus,.bmbr-card input[type=text]:focus{box-shadow:0 0 0 2px var(--sp,#33415E)}" +
    ".bmbr-ck{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;color:var(--t2,#5A5E76);margin-top:12px;line-height:1.45}.bmbr-ck input{margin-top:2px}" +
    ".bmbr-row{display:flex;gap:8px;margin-top:16px}.bmbr-btn{flex:1;text-align:center;font:inherit;font-size:16px;font-weight:700;border:0;border-radius:14px;padding:13px;cursor:pointer;background:var(--raised,rgba(17,19,34,.06));color:var(--t,#11131F)}" +
    ".bmbr-btn.pri{background:var(--sp,#33415E);color:#fff}.bmbr-btn:disabled{opacity:.45}" +
    ".bmbr-msg{margin-top:10px;font-size:14px;font-weight:600;min-height:1.2em}" +
    "@media print{.bmbr-fab,.bmbr-ov{display:none!important}}";
  var SYM = ["화면이 이상하게 보여요", "버튼 · 링크가 안 돼요", "느리거나 멈춰요", "내용이 틀렸어요", "저장 · 기록이 안 돼요", "로그인 · 동기화 문제", "오프라인에서 안 열려요", "기타"];
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.1A8.5 8.5 0 1 1 21 12z"/><path d="M12 8v4"/><path d="M12 15.5h.01"/></svg>';
  var fab = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function open(prefill) {
    if (document.querySelector(".bmbr-ov")) return;
    var ov = el("div", "bmbr-ov"), card = el("div", "bmbr-card");
    card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", "문제 신고");
    card.innerHTML = "<h3>문제 신고</h3><p>어떤 문제인지 알려 주면 바로 확인할게요. 지금 보고 있는 화면 위치와 기기 정보가 같이 가요.</p>" +
      '<span class="bmbr-lb">증상 (여러 개 골라도 돼요)</span><div class="bmbr-chips">' +
      SYM.map(function (s) { return '<button type="button" class="bmbr-chip" aria-pressed="false">' + esc(s) + "</button>"; }).join("") + "</div>" +
      '<label class="bmbr-lb" for="bmbr-t">자세히</label><textarea id="bmbr-t" placeholder="예: 노말 연습에서 Go-around 탭을 누르면 화면이 하얗게 돼요"></textarea>' +
      '<label class="bmbr-lb" for="bmbr-n">이름 (선택)</label><input type="text" id="bmbr-n" autocomplete="name" placeholder="답을 받고 싶으면 적어 주세요">' +
      (recent.length ? '<label class="bmbr-ck"><input type="checkbox" id="bmbr-e" checked>방금 난 오류 기록 ' + recent.length + "개도 같이 보내기</label>" : "") +
      '<div class="bmbr-msg" aria-live="polite"></div><div class="bmbr-row"><button type="button" class="bmbr-btn" data-x>닫기</button><button type="button" class="bmbr-btn pri" data-s>보내기</button></div>';
    ov.appendChild(card); document.body.appendChild(ov);
    var ta = card.querySelector("#bmbr-t"), nm = card.querySelector("#bmbr-n"), msg = card.querySelector(".bmbr-msg"), sb = card.querySelector("[data-s]");
    nm.value = ls(NKEY, "") || ""; if (prefill) ta.value = prefill;
    card.querySelectorAll(".bmbr-chip").forEach(function (b) { b.onclick = function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); }; });
    var close = function () { ov.remove(); document.removeEventListener("keydown", onKey); if (fab) fab.focus(); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    card.querySelector("[data-x]").onclick = close;
    sb.onclick = function () {
      var sy = [].slice.call(card.querySelectorAll(".bmbr-chip[aria-pressed=true]")).map(function (b) { return b.textContent; });
      var txt = ta.value.trim(), who = nm.value.trim();
      if (!sy.length && !txt) { msg.textContent = "증상을 고르거나 내용을 적어 주세요."; msg.style.color = "var(--bad,#D2372C)"; return; }
      var sent = ls(RKEY, []).filter(function (t) { return Date.now() - t < 36e5; });
      if (sent.length >= 5) { msg.textContent = "한 시간에 5번까지 보낼 수 있어요. 조금 뒤에 다시 보내 주세요."; msg.style.color = "var(--bad,#D2372C)"; return; }
      lsSet(NKEY, who);
      var ck = card.querySelector("#bmbr-e");
      var body = (sy.length ? "증상: " + sy.join(", ") + "\n" : "") + (txt ? txt + "\n" : "") + (who ? "\n👤 " + who : "") +
        "\n📍 " + where() + "\n📱 " + device() + "\n🕒 " + now() + (ck && ck.checked && recent.length ? "\n\n최근 오류:\n" + recent.join("\n") : "");
      sb.disabled = true; msg.style.color = ""; msg.textContent = "보내는 중…";
      send({ title: "📝 문제 신고 · " + appName(), tags: ["speech_balloon"], priority: 4, message: body }).then(function (r) {
        sent.push(Date.now()); lsSet(RKEY, sent);
        msg.style.color = "var(--ok,#13804F)";
        msg.textContent = r === "sent" ? "보냈어요. 알려 줘서 고마워요!" : "인터넷이 없어서 기기에 저장해 뒀어요. 연결되면 자동으로 보내요.";
        sb.textContent = "보냄"; setTimeout(close, 1800);
      });
    };
    setTimeout(function () { (card.querySelector(".bmbr-chip") || ta).focus(); }, 30);
  }

  // 화면 아래에 붙은 막대(퀴즈 하단 버튼, 연습 단계 막대 등)가 있으면 그 위로 버튼을 올린다
  function lift() {
    if (!fab) return;
    var h = 0, x = innerWidth - 34, y = innerHeight - 34;
    var seen = [];
    var check = function (e) {
      for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        if (e === fab || seen.indexOf(e) >= 0) return;
        seen.push(e);
        var cs = getComputedStyle(e);
        if (cs.position === "fixed" || cs.position === "sticky") {
          var r = e.getBoundingClientRect();
          if (cs.visibility !== "hidden" && cs.display !== "none" && r.height > 0 && r.bottom >= innerHeight - 4 && r.height < innerHeight * 0.5) h = Math.max(h, innerHeight - r.top);
          return;
        }
      }
    };
    var cur = fab.style.pointerEvents; fab.style.pointerEvents = "none";
    (document.elementsFromPoint ? document.elementsFromPoint(x, y) : []).forEach(check);
    fab.style.pointerEvents = cur;
    document.querySelectorAll(".stepbar, [data-rpt-avoid]").forEach(check);
    fab.style.setProperty("--bmbr-lift", h ? Math.round(h) + "px" : "0px");
  }
  function mount() {
    var st = el("style"); st.textContent = CSS; document.head.appendChild(st);
    if (!document.documentElement.hasAttribute("data-rpt-nofab")) {
      fab = el("button", "bmbr-fab", ICON);
      fab.type = "button"; fab.title = "문제 신고"; fab.setAttribute("aria-label", "문제 신고");
      fab.onclick = function () { open(); };
      document.body.appendChild(fab);
      lift(); setInterval(lift, 800); addEventListener("resize", lift); addEventListener("scroll", lift, { passive: true });
    }
    flush();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  window.BMBReport = {
    open: open,
    error: function (title, detail) { remember(title); autoReport(title, detail); },
  };
})();
