// 무거운 처리는 이 Web Worker 안에서. 파일은 기기 밖으로 나가지 않는다.
// 엔진(웹어셈블리) 로딩 중에 도착한 메시지가 사라지지 않도록 먼저 받아 둔다
const pending = [];
self.onmessage = (e) => pending.push(e);
const mupdf = await import("./lib/mupdf.js");
const { carry, prepareNew, VERSION } = await import("./carry.js");
if (mupdf.disableICC) mupdf.disableICC();
let prep = null;

const PHASE = { open: [0, 2], scan: [2, 8], old: [8, 16], extract: [16, 18], new: [18, 78], match: [78, 88], write: [88, 94], report: [94, 100] };

async function handle(e) {
  const m = e.data;
  try {
    if (m.cmd === "authors") {
      // 구버전 PDF의 작성자별 주석 개수 (회사 표시 구분용)
      const doc = mupdf.Document.openDocument(new Uint8Array(m.old), "application/pdf");
      const count = {};
      const n = doc.countPages();
      for (let p = 0; p < n; p++) {
        const page = doc.loadPage(p);
        const an = page.getAnnotations();
        for (const a of an) {
          const t = a.getType();
          if (t === "Link" || t === "Popup" || t === "Widget") continue;
          let au = "";
          try { au = a.hasAuthor() ? a.getAuthor() : ""; } catch (err) { au = ""; }
          count[au || "(작성자 없음)"] = (count[au || "(작성자 없음)"] || 0) + 1;
        }
        for (const a of an) a.destroy();
        page.destroy();
        if (p % 200 === 0) { self.postMessage({ type: "scan", done: p, total: n }); await new Promise((r) => setTimeout(r, 0)); }
      }
      let bm = 0;
      try { for (const o of doc.loadOutline() || []) if (/bookmark|책갈피|북마크/i.test(o.title || "")) bm += (o.down || []).length; } catch (err) { /* */ }
      doc.destroy();
      self.postMessage({ type: "authors", count, bookmarks: bm, pages: n });
      return;
    }
    if (m.cmd === "prep") {
      // 신버전 미리 읽기
      prep = prepareNew(mupdf, new Uint8Array(m.new));
      prep.onPage = (d, t) => self.postMessage({ type: "prep", done: d, total: t });
      prep.idx.then(() => self.postMessage({ type: "prepDone" }), (err) => self.postMessage({ type: "prepError", message: String(err && err.message || err) }));
      return;
    }
    if (m.cmd === "run") {
      const opts = { ...m.opts };
      if (prep) opts.prepared = prep;
      const res = await carry(mupdf, new Uint8Array(m.old), m.new ? new Uint8Array(m.new) : null, opts, (ph, d, t, msg) => {
        const [a, b] = PHASE[ph] || [0, 0];
        const pct = t ? a + ((b - a) * d) / t : a;
        self.postMessage({ type: "progress", phase: ph, pct, msg: msg || null });
      });
      const pdf = res.pdf.buffer.byteLength === res.pdf.byteLength ? res.pdf.buffer : res.pdf.slice().buffer;
      self.postMessage({ type: "done", pdf, report: res.report, summary: res.summary, json: res.json, version: VERSION }, [pdf]);
    }
  } catch (err) {
    self.postMessage({ type: "error", message: String((err && err.message) || err), stack: String((err && err.stack) || "") });
  }
}
self.onmessage = handle;
for (const e of pending.splice(0)) handle(e);
