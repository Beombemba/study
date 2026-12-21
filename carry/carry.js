// 매뉴얼 개정판 필기 이전 엔진 (MuPDF.js) — 브라우저(Web Worker)와 Node 공용
// 구버전 PDF의 하이라이트·밑줄·펜·메모·북마크를 신버전의 "같은 문장" 위치로 옮기고 리포트를 만든다.
// 모든 처리는 이 기기 안에서만 이루어진다 (네트워크 사용 없음).
import { ratio, partialRatioAlignment, opcodes } from "./fuzz.js";

export const VERSION = "1.5.0";

// ---------------------------------------------------------------- 정규화
const MAP = new Map();
for (const c of "‘’‚‛′`´") MAP.set(c, "'");
for (const c of "“”„‟″") MAP.set(c, '"');
for (const c of "‐‑‒–—―−﹘﹣－") MAP.set(c, "-");
for (const c of "•▪●◦‣⁃■□") MAP.set(c, "");
MAP.set("­", ""); MAP.set("�", "");
const SPACE_RE = /[\s\p{Zs}\p{Cc}\p{Cf}]/u;
const normCache = new Map();
function normChar(c) {
  let r = normCache.get(c);
  if (r !== undefined) return r;
  if (MAP.has(c)) r = MAP.get(c);
  else if (SPACE_RE.test(c)) r = " ";
  else {
    const o = c.normalize("NFKC").toLowerCase();
    r = "";
    for (const x of o) r += MAP.has(x) ? MAP.get(x) : x;
  }
  normCache.set(c, r);
  return r;
}
export function normText(s) {
  let out = "";
  for (const c of s) out += normChar(c);
  out = out.replace(/(?<!\S):(?!\S)/g, " ");
  return out.replace(/\s+/g, " ").trim();
}
const WORD_RE = /[a-z0-9가-힣]+/g;
const PAGE_ID_RE = /^(?:[0-9]{1,2}|[A-Z]{1,3})\.[0-9]{1,3}\.[0-9]{1,3}$/;

// ---------------------------------------------------------------- 유틸
const R = {
  of: (a) => [a[0], a[1], a[2], a[3]],
  inter: (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3],
  union: (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])],
  move: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2] + dx, a[3] + dy],
  quadRect: (q) => [Math.min(q[0], q[4]), Math.min(q[1], q[3]), Math.max(q[2], q[6]), Math.max(q[5], q[7])],
  toQuad: (r) => [r[0], r[1], r[2], r[1], r[0], r[3], r[2], r[3]],
};
function freeObj(o) { try { o && o.destroy && o.destroy(); } catch (e) { /* ignore */ } }
function freeAll(list) { for (const o of list || []) freeObj(o); }
// 참조 카운트 없이 넘어오는(빌린) 객체: 정리 대상에서만 빼고 해제하지 않는다
function forget(o) { try { const f = o && o.constructor && o.constructor._finalizer; if (f) f.unregister(o); o.pointer = 0; } catch (e) { /* ignore */ } }
// MuPDF.js는 글자마다 Font 객체를 만들고 FinalizationRegistry로 정리한다.
// 동기 루프가 계속 돌면 정리가 실행되지 않아 메모리가 쌓이므로 주기적으로 이벤트 루프에 양보한다.
const yieldNow = () => new Promise((r) => setTimeout(r, 0));

class GrowF32 {
  constructor(n = 1 << 16) { this.a = new Float32Array(n); this.n = 0; }
  push4(a, b, c, d) {
    if (this.n + 4 > this.a.length) { const t = new Float32Array(this.a.length * 2); t.set(this.a); this.a = t; }
    const x = this.a; x[this.n++] = a; x[this.n++] = b; x[this.n++] = c; x[this.n++] = d;
  }
  done() { return this.a.slice(0, this.n); }
}
class GrowI32 {
  constructor(n = 1 << 16) { this.a = new Int32Array(n); this.n = 0; }
  push(v) {
    if (this.n >= this.a.length) { const t = new Int32Array(this.a.length * 2); t.set(this.a); this.a = t; }
    this.a[this.n++] = v;
  }
  done() { return this.a.slice(0, this.n); }
}

// 페이지 본문(주석 제외)을 한 번만 해석해서 글자와 도형(개정 바) 정보를 함께 얻는다
function pageContentsList(mupdf, page) {
  const dl = new mupdf.DisplayList(page.getBounds());
  const dev = new mupdf.DisplayListDevice(dl);
  page.runPageContents(dev, mupdf.Matrix.identity);
  dev.close(); freeObj(dev);
  return dl;
}

function linesFromDL(dl) {
  const st = dl.toStructuredText("preserve-whitespace");
  const lines = [];
  let cur = null;
  st.walk({
    beginLine(bbox) { cur = { bbox: R.of(bbox), chars: [] }; },
    onChar(c, origin, font, size, q) { freeObj(font); if (cur) cur.chars.push([c, R.quadRect(q)]); },
    endLine() { if (cur) { lines.push(cur); cur = null; } },
  });
  freeObj(st);
  return lines;
}

function pageLines(mupdf, page) {
  const dl = pageContentsList(mupdf, page);
  const lines = linesFromDL(dl);
  freeObj(dl);
  return lines;
}

// ---------------------------------------------------------------- 머리말/꼬리말
export async function detectFurniture(mupdf, doc, samples = 80) {
  const n = doc.countPages();
  const idxs = [...new Set(Array.from({ length: Math.min(samples, n) }, (_, i) => Math.round((i * (n - 1)) / Math.max(1, Math.min(samples, n) - 1))))];
  const sigPages = new Map(), sigBox = new Map();
  let kk = 0;
  for (const pno of idxs) {
    if (++kk % 10 === 0) await yieldNow();
    const page = doc.loadPage(pno);
    const lines = pageLines(mupdf, page).map((l) => [l.bbox, l.chars.map((c) => c[0]).join("").trim()]).filter((x) => x[1]);
    freeObj(page);
    if (!lines.length) continue;
    const e0 = Math.min(...lines.map((x) => x[0][1])), e1 = Math.max(...lines.map((x) => x[0][3]));
    const span = Math.max(e1 - e0, 1);
    for (const [bx, t] of lines) {
      const y0r = (bx[1] - e0) / span, y1r = (bx[3] - e0) / span;
      const zone = y1r < 0.2 ? "top" : y0r > 0.8 ? "bot" : null;
      if (!zone) continue;
      const key = zone + "|" + Math.round(bx[1] / 3) + "|" + (PAGE_ID_RE.test(t) ? "<PAGEID>" : t.replace(/[0-9]+/g, "#").slice(0, 60));
      if (!sigPages.has(key)) { sigPages.set(key, new Set()); sigBox.set(key, []); }
      sigPages.get(key).add(pno); sigBox.get(key).push([bx[1], bx[3]]);
    }
  }
  const thr = Math.max(3, 0.15 * idxs.length);
  let top = -1, bot = 1e9;
  for (const [k, ps] of sigPages) {
    if (ps.size < thr) continue;
    const ys = sigBox.get(k);
    if (k.startsWith("top")) top = Math.max(top, Math.max(...ys.map((y) => y[1])) + 1);
    else bot = Math.min(bot, Math.min(...ys.map((y) => y[0])) - 1);
  }
  return [top, bot];
}

function mergeVisualLines(lines) {
  const n = lines.length, parent = Array.from({ length: n }, (_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  // y 시작 순으로 정렬해 세로로 겹칠 수 있는 줄끼리만 비교 (모든 쌍 비교와 같은 결과)
  const ord = Array.from({ length: n }, (_, i) => i).sort((x, y) => lines[x].bbox[1] - lines[y].bbox[1]);
  for (let ii = 0; ii < n; ii++) {
    const i = ord[ii], a = lines[i].bbox, ha = a[3] - a[1];
    for (let jj = ii + 1; jj < n; jj++) {
      const j = ord[jj], b = lines[j].bbox;
      if (b[1] >= a[3]) break;
      const hb = b[3] - b[1];
      const ov = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      if (ov < 0.6 * Math.min(ha, hb)) continue;
      const gap = Math.max(a[0], b[0]) - Math.min(a[2], b[2]);
      if (gap <= 0.8 * Math.min(ha, hb)) parent[find(i)] = find(j);
    }
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
  const out = [];
  for (const g of groups.values()) {
    g.sort((x, y) => x - y);
    let chars = g.length === 1 ? lines[g[0]].chars.slice() : g.flatMap((k) => lines[k].chars).sort((p, q) => (p[1][0] + p[1][2]) / 2 - (q[1][0] + q[1][2]) / 2);
    const fixed = [];
    for (const c of chars) {
      if (fixed.length && !/\s/.test(c[0]) && !/\s/.test(fixed[fixed.length - 1][0])) {
        const pb = fixed[fixed.length - 1][1];
        const h = Math.max(pb[3] - pb[1], 1);
        if (c[1][0] - pb[2] > 0.22 * h) fixed.push([" ", [pb[2], pb[1], c[1][0], pb[3]]]);
      }
      fixed.push(c);
    }
    let bb = lines[g[0]].bbox;
    for (const k of g.slice(1)) bb = R.union(bb, lines[k].bbox);
    out.push({ bbox: bb, chars: fixed, order: g[0] });
  }
  out.sort((x, y) => x.order - y.order);
  return out;
}

function findRevbars(mupdf, page) {
  const W = page.getBounds()[2] - page.getBounds()[0];
  const out = [];
  const dark = (cs, col) => {
    if (!col || !col.length) return false;
    if (col.length === 4) return col[3] > 0.75 || (col[0] > 0.75 && col[1] > 0.75 && col[2] > 0.75);
    return Math.max(...col) <= 0.25;
  };
  const check = (path, ctm, cs, col, stroke) => {
    if (!dark(cs, col)) return;
    let b;
    try { b = path.getBounds(stroke || null, ctm); } catch (e) { return; }
    const w = b[2] - b[0], h = b[3] - b[1];
    if (w > 1.6 || h < 5) return;
    if (!(b[2] < 0.09 * W || b[0] > 0.94 * W)) return;
    out.push([b[1], b[3]]);
  };
  // 선(Path) 콜백만 등록: MuPDF.js는 등록 안 된 콜백의 인자 객체를 만들지 않는다.
  // (이미지·셰이드 인자는 참조 카운트 없이 넘어와서 해제하면 문서가 깨짐 → 절대 등록하지 않음)
  // Path/ColorSpace/StrokeState는 참조가 늘려져 넘어오므로 쓰자마자 해제한다.
  const dev = new mupdf.Device({
    fillPath(path, eo, ctm, cs, col) { check(path, ctm, cs, col, null); freeObj(path); freeObj(cs); },
    strokePath(path, st, ctm, cs, col) { check(path, ctm, cs, col, st); freeObj(path); freeObj(st); freeObj(cs); },
  });
  try { page.runPageContents(dev, mupdf.Matrix.identity); } catch (e) { /* ignore */ }
  dev.close(); freeObj(dev);
  return out;
}

// ---------------------------------------------------------------- 글자 색인
export class TextIndex {
  constructor() {
    this.S = ""; this.pg = null; this.bb = null; this.ln = null;
    this.lines = []; this.pageFirst = new Map(); this.pageLast = new Map();
    this.labels = new Map(); this.revbars = new Map(); this.nPages = 0; this._words = null;
  }
  static async fromPdf(mupdf, doc, { pages = null, furniture = null, onPage = null } = {}) {
    const self = new TextIndex();
    self.nPages = doc.countPages();
    self._doc = doc; self._mupdf = mupdf;
    const [top, bot] = furniture || (await detectFurniture(mupdf, doc));
    const chars = [], pg = new GrowI32(), ln = new GrowI32(), bb = new GrowF32();
    let lastSpace = true;
    const list = pages ? [...pages].sort((a, b) => a - b) : Array.from({ length: self.nPages }, (_, i) => i);
    let prev = null, k = 0;
    const emit = (c, p, b, l) => { chars.push(c); pg.push(p); bb.push4(b[0], b[1], b[2], b[3]); ln.push(l); };
    for (const pno of list) {
      const page = doc.loadPage(pno);
      if (prev !== null && pno !== prev + 1) {
        for (const c of [" ", "\x00", " "]) emit(c, prev, [0, 0, 0, 0], -1);
        lastSpace = true;
      }
      prev = pno;
      self.pageFirst.set(pno, chars.length);
      const labelCands = [];
      const body = [];
      const plines = pageLines(mupdf, page);
      for (const l of plines) {
        const t = l.chars.map((c) => c[0]).join("").trim();
        if (!t) continue;
        if (l.bbox[3] <= top + 0.5 || l.bbox[1] >= bot - 0.5) { if (PAGE_ID_RE.test(t)) labelCands.push(t); continue; }
        body.push({ bbox: l.bbox, chars: l.chars, order: body.length });
      }
      for (const vl of mergeVisualLines(body)) {
        if (!lastSpace) { const b = vl.bbox; emit(" ", pno, [b[0], b[1], b[0], b[3]], -1); lastSpace = true; }
        const lineNo = self.lines.length, lstart = chars.length;
        // 여백의 개정 점(":" 한 글자짜리 단어)은 건너뜀
        const vc = vl.chars, nn = vc.length;
        for (let q = 0; q < nn; q++) {
          const ch = vc[q][0];
          if (ch === ":" && (q === 0 || /\s/.test(vc[q - 1][0])) && (q === nn - 1 || /\s/.test(vc[q + 1][0]))) continue;
          const nc = /\s/.test(ch) ? " " : normChar(ch);
          for (const oc of nc) {
            if (oc === " ") { if (lastSpace) continue; lastSpace = true; } else lastSpace = false;
            emit(oc, pno, vc[q][1], lineNo);
          }
        }
        if (chars.length > lstart) self.lines.push({ page: pno, bbox: vl.bbox, start: lstart, end: chars.length });
      }
      self.pageLast.set(pno, chars.length);
      let lab = labelCands.length ? labelCands[labelCands.length - 1] : "";
      if (!lab) { try { lab = page.getLabel() || ""; } catch (e) { lab = ""; } }
      self.labels.set(pno, lab || String(pno + 1));
      freeObj(page);
      if (++k % 40 === 0 && mupdf.emptyStore) mupdf.emptyStore();
      if (k % 10 === 0) await yieldNow();
      if (onPage) onPage(k, list.length);
    }
    self._finish(chars, pg.done(), bb.done(), ln.done());
    return self;
  }
  _finish(chars, pg, bb, ln) {
    // 점선 리더 "......" → "..."
    const S0 = chars.join("");
    const keep = new Uint8Array(S0.length).fill(1);
    let changed = false;
    for (const m of S0.matchAll(/ ?\.{3,} ?/g)) {
      changed = true;
      let dots = 0;
      for (let k = m.index; k < m.index + m[0].length; k++) {
        if (S0[k] === "." && dots < 3) { dots++; keep[k] = 1; } else keep[k] = 0;
      }
    }
    if (changed) {
      const cum = new Int32Array(S0.length + 1);
      for (let i = 0; i < S0.length; i++) cum[i + 1] = cum[i] + keep[i];
      for (const [p, v] of this.pageFirst) this.pageFirst.set(p, cum[v]);
      for (const [p, v] of this.pageLast) this.pageLast.set(p, cum[v]);
      for (const L of this.lines) { L.start = cum[L.start]; L.end = cum[L.end]; }
      const N = cum[S0.length];
      const c2 = new Array(N), pg2 = new Int32Array(N), ln2 = new Int32Array(N), bb2 = new Float32Array(N * 4);
      let j = 0;
      for (let i = 0; i < S0.length; i++) {
        if (!keep[i]) continue;
        c2[j] = S0[i]; pg2[j] = pg[i]; ln2[j] = ln[i];
        bb2[j * 4] = bb[i * 4]; bb2[j * 4 + 1] = bb[i * 4 + 1]; bb2[j * 4 + 2] = bb[i * 4 + 2]; bb2[j * 4 + 3] = bb[i * 4 + 3];
        j++;
      }
      this.S = c2.join(""); this.pg = pg2; this.ln = ln2; this.bb = bb2;
    } else { this.S = S0; this.pg = pg; this.ln = ln; this.bb = bb; }
  }
  box(i) { const b = this.bb; return [b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]]; }
  words() {
    if (!this._words) {
      const idx = new Map();
      for (const m of this.S.matchAll(WORD_RE)) { let a = idx.get(m[0]); if (!a) { a = []; idx.set(m[0], a); } a.push(m.index); }
      this._words = idx;
    }
    return this._words;
  }
  label(p) { return this.labels.get(p) || String(p + 1); }
  // 개정 바는 필요한 쪽만 나중에 계산 (전체 쪽을 미리 그리면 느림)
  revbarsOf(p) {
    if (!this.revbars.has(p)) {
      let r = [];
      if (this._doc) { const page = this._doc.loadPage(p); r = findRevbars(this._mupdf, page); freeObj(page); }
      this.revbars.set(p, r);
    }
    return this.revbars.get(p);
  }
  relpos(i) { return this.pg[Math.min(Math.max(i, 0), this.pg.length - 1)] / Math.max(1, this.nPages); }
}

// ---------------------------------------------------------------- 추출
const TEXT_MARKUP = ["Highlight", "Underline", "StrikeOut", "Squiggly"];
const USER_BM = ["my bookmarks", "내 책갈피", "내 북마크", "bookmarks", "책갈피"];
const CTX = 90;

function tryGet(f, d = null) { try { return f(); } catch (e) { return d; } }

function has(a, name) { try { return !!a[name](); } catch (e) { return false; } }
// 표시 모양(AP)에만 들어 있는 투명도·혼합 모드 (GoodNotes 형광펜 등은 /CA 없이 AP 안에만 둠)
function apBlend(a) {
  const out = { alpha: 1, bm: null };
  try {
    const ap = a.getObject().get("AP"); if (!ap || ap.isNull()) return out;
    const n = ap.get("N"); if (!n || n.isNull()) return out;
    const res = n.get("Resources"); if (!res || res.isNull()) return out;
    const gs = res.get("ExtGState"); if (!gs || gs.isNull()) return out;
    gs.forEach((v) => {
      if (!v || v.isNull()) return;
      for (const k of ["CA", "ca"]) { const x = v.get(k); if (x && x.isNumber()) out.alpha = Math.min(out.alpha, x.asNumber()); }
      const bm = v.get("BM"); if (bm && bm.isName()) { const nm = bm.asName(); if (nm !== "Normal" && nm !== "Compatible") out.bm = nm; }
    });
  } catch (e) { /* ignore */ }
  return out;
}

function annotProps(doc, a) {
  // 주의: 해당 종류에 없는 속성을 읽으면 MuPDF.js 내부 오류가 쌓여 멈출 수 있어서 has*()로 먼저 확인
  const obj = a.getObject();
  const str = (k) => { const v = obj.get(k); return v && !v.isNull() && v.isString() ? v.asString() : null; };
  return {
    stroke: a.getColor() || [], fill: has(a, "hasInteriorColor") ? a.getInteriorColor() || [] : [],
    opacity: a.getOpacity(), border: has(a, "hasBorder") ? a.getBorderWidth() : null,
    title: has(a, "hasAuthor") ? a.getAuthor() || "" : "", content: a.getContents() || "",
    subject: has(a, "hasSubject") ? a.getSubject() || "" : "", rect: R.of(a.getBounds()),
    da: str("DA"), ds: str("DS"), rc: str("RC"), icon: has(a, "hasIcon") ? a.getIcon() : "Note",
    ...(() => { const g = apBlend(a), op = a.getOpacity(); return { opacity: (op == null || op >= 0.99) && g.alpha < 0.99 ? g.alpha : op, bm: g.bm }; })(),
  };
}

function charsInQuads(idx, pno, quads) {
  const s0 = idx.pageFirst.get(pno), s1 = idx.pageLast.get(pno);
  if (s0 === undefined || s1 <= s0) return [];
  const rects = quads.map(R.quadRect);
  const out = [];
  for (let i = s0; i < s1; i++) {
    if (idx.S[i] === " " || idx.ln[i] < 0) continue;
    const b = idx.box(i);
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, h = Math.max(b[3] - b[1], 0.1);
    for (const r of rects) {
      const ov = Math.min(b[3], r[3]) - Math.max(b[1], r[1]);
      if (cx >= r[0] - 0.5 && cx <= r[2] + 0.5 && ov >= 0.45 * h && cy >= r[1] - h && cy <= r[3] + h) { out.push(i); break; }
    }
  }
  return out;
}

function makeAnchor(idx, s, e, extra = {}) {
  const T = idx.S.slice(s, e);
  let B = idx.S.slice(Math.max(0, s - CTX), s), A = idx.S.slice(e, e + CTX);
  if (B.includes("\x00")) B = B.slice(B.lastIndexOf("\x00") + 1);
  if (A.includes("\x00")) A = A.slice(0, A.indexOf("\x00"));
  const pno = idx.pg[s];
  const a = { T, B, A, s, e, page: pno, label: idx.label(pno), relpos: idx.relpos(s),
    wb_start: s === 0 || idx.S[s - 1] === " ", wb_end: e >= idx.S.length || idx.S[e] === " ", ...extra };
  if (extra.ref) {
    // 크기 비교 기준: 첫 줄에서 같은 줄에 있는 글자 폭 (글꼴 높이 정보는 앱마다 달라 쓰지 않음)
    const b = idx.box(s); a.ref_h = b[3] - b[1];
    let k = s;
    for (let i = s + 1; i < e; i++) { if (idx.pg[i] !== idx.pg[s] || idx.ln[i] !== idx.ln[s]) break; if (idx.S[i] !== " " && idx.ln[i] >= 0) k = i; }
    a.ref_k = k - s; a.ref_w = idx.box(k)[2] - b[0];
  }
  return a;
}

function clusterStrokes(strokes, gap = 9) {
  const rects = strokes.map((s) => [Math.min(...s.map((p) => p[0])), Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[0])), Math.max(...s.map((p) => p[1]))]);
  const n = strokes.length, parent = Array.from({ length: n }, (_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (let i = 0; i < n; i++) {
    const ri = [rects[i][0] - gap, rects[i][1] - gap, rects[i][2] + gap, rects[i][3] + gap];
    for (let j = i + 1; j < n; j++) if (R.inter(ri, rects[j])) parent[find(i)] = find(j);
  }
  const g = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); if (!g.has(r)) g.set(r, []); g.get(r).push(i); }
  const out = [];
  for (const ids of g.values()) { let r = rects[ids[0]]; for (const k of ids.slice(1)) r = R.union(r, rects[k]); out.push([ids.sort((a, b) => a - b), r]); }
  out.sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]);
  return out;
}

function anchorForRegion(idx, pno, r) {
  const s0 = idx.pageFirst.get(pno), s1 = idx.pageLast.get(pno);
  if (s0 === undefined || s1 <= s0) return null;
  const flat = r[3] - r[1] < 7;
  const rr = flat ? [r[0], r[1] - 9, r[2], r[3] + 1] : r;
  let a = -1, b = -1;
  for (let i = s0; i < s1; i++) {
    if (idx.ln[i] < 0 || idx.S[i] === " ") continue;
    const x = idx.box(i), cx = (x[0] + x[2]) / 2, cy = (x[1] + x[3]) / 2;
    if (cx >= rr[0] - 1 && cx <= rr[2] + 1 && cy >= rr[1] - 1 && cy <= rr[3] + 1) { if (a < 0) a = i; b = i + 1; }
  }
  const S = idx.S;
  if (a >= 0) {
    while (a > s0 && S[a - 1] !== " " && S[a - 1] !== "\x00") a--;
    while (b < s1 && S[b] !== " " && S[b] !== "\x00") b++;
    return [a, b, "cover"];
  }
  let best = null, bd = 1e9;
  for (const L of idx.lines) {
    if (L.page !== pno) continue;
    const lb = L.bbox;
    const dx = Math.max(lb[0] - r[2], 0, r[0] - lb[2]), dy = Math.max(lb[1] - r[3], 0, r[1] - lb[3]);
    const d = Math.hypot(dx * 0.6, dy);
    if (d < bd) { bd = d; best = L; }
  }
  if (!best) return null;
  let s = best.start, e = best.end;
  while (e - s < 25 && e < S.length && idx.pg[Math.min(e, idx.pg.length - 1)] === pno) { const nb = S.indexOf(" ", e + 1); if (nb < 0) break; e = nb; }
  return [s, e, "near"];
}

export async function extractItems(doc, idx, onProgress) {
  const items = [];
  let uid = 0;
  const n = doc.countPages();
  for (let pno = 0; pno < n; pno++) {
    const page = doc.loadPage(pno);
    const annots = tryGet(() => page.getAnnotations(), []);
    let aidx = -1;
    for (const a of annots) {
      const t = a.getType();
      if (t === "Popup" || t === "Link" || t === "Widget") continue;
      aidx++;
      const props = annotProps(doc, a);
      props.aidx = aidx;
      uid++;
      if (TEXT_MARKUP.includes(t)) {
        const quads = has(a, "hasQuadPoints") ? a.getQuadPoints() || [] : [];
        props.quads = quads;
        const ids = charsInQuads(idx, pno, quads);
        const it = { kind: "markup", atype: t, page: pno, props, anchors: [], uid };
        if (ids.length) {
          const s = ids[0], e = ids[ids.length - 1] + 1;
          const sel = new Set(ids);
          let inside = 0;
          for (let k = s; k < e; k++) if (sel.has(k) || idx.S[k] === " ") inside++;
          if (inside < 0.8 * (e - s)) {
            const runs = []; let cur = [ids[0]];
            for (const k of ids.slice(1)) { if (k - cur[cur.length - 1] <= 2) cur.push(k); else { runs.push(cur); cur = [k]; } }
            runs.push(cur);
            for (const run of runs) it.anchors.push(makeAnchor(idx, run[0], run[run.length - 1] + 1));
          } else it.anchors.push(makeAnchor(idx, s, e));
        } else {
          it.kind = "positional";
          const anc = anchorForRegion(idx, pno, props.rect);
          if (anc) it.anchors.push(makeAnchor(idx, anc[0], anc[1], { ref: idx.box(anc[0]).slice(0, 2), mode: anc[2], region: props.rect }));
        }
        items.push(it);
      } else if (t === "Ink") {
        const strokes = (has(a, "hasInkList") ? a.getInkList() || [] : []).filter((s) => s.length);
        props.ink = strokes;
        const it = { kind: "ink", atype: t, page: pno, props, anchors: [], uid };
        for (const [g, r] of clusterStrokes(strokes)) {
          const anc = anchorForRegion(idx, pno, r);
          if (anc) it.anchors.push(makeAnchor(idx, anc[0], anc[1], { ref: idx.box(anc[0]).slice(0, 2), mode: anc[2], strokes: g, region: r }));
          else it.anchors.push({ T: "", B: "", A: "", page: pno, label: idx.label(pno), strokes: g, region: r, mode: "none", relpos: 0 });
        }
        items.push(it);
      } else {
        const it = { kind: "positional", atype: t, page: pno, props, anchors: [], uid };
        if (t === "Line" && has(a, "hasLine")) props.vertices = a.getLine();
        if ((t === "Polygon" || t === "PolyLine") && has(a, "hasVertices")) props.vertices = a.getVertices();
        const anc = anchorForRegion(idx, pno, props.rect);
        if (anc) it.anchors.push(makeAnchor(idx, anc[0], anc[1], { ref: idx.box(anc[0]).slice(0, 2), mode: anc[2], region: props.rect }));
        items.push(it);
      }
    }
    freeAll(annots); freeObj(page);
    if (pno % 100 === 0) { await yieldNow(); if (onProgress) onProgress(pno, n); }
  }
  // 북마크 (Documents / PDF Expert: "My Bookmarks")
  const outline = tryGet(() => doc.loadOutline(), []) || [];
  for (const top of outline) {
    const name = (top.title || "").trim().toLowerCase();
    if (!USER_BM.includes(name)) continue;
    uid++;
    items.push({ kind: "bookmark_group", atype: "BookmarkGroup", page: -1, props: { title: top.title }, anchors: [], uid });
    for (const ch of top.down || []) {
      if (ch.page === undefined || ch.page < 0) continue;
      uid++;
      const pno = ch.page;
      let y = 0;
      if (ch.uri) { const d = tryGet(() => doc.resolveLinkDestination(ch.uri)); if (d && isFinite(d.y)) y = d.y; }
      const it = { kind: "bookmark", atype: "Bookmark", page: pno, props: { title: ch.title || "", y }, anchors: [], uid };
      const s0 = idx.pageFirst.get(pno), s1 = idx.pageLast.get(pno);
      if (s0 !== undefined && s1 > s0) {
        const nt = normText(ch.title || "");
        const k = nt.length >= 6 ? idx.S.slice(s0, s1).indexOf(nt) : -1;
        if (k >= 0) it.anchors.push(makeAnchor(idx, s0 + k, s0 + k + nt.length, { mode: "title" }));
        else {
          let s = s0;
          for (let i = s0; i < s1; i++) if (idx.ln[i] >= 0 && idx.bb[i * 4 + 1] >= y - 3) { s = i; break; }
          it.anchors.push(makeAnchor(idx, s, Math.min(s1, s + 160), { mode: "top" }));
        }
      }
      items.push(it);
    }
  }
  return items;
}

// ---------------------------------------------------------------- 매칭
function section(label) { const p = label.split("."); return p.length >= 3 ? [p[0], p.slice(0, 2).join(".")] : [label, label]; }
function findAll(S, T, limit = 5000) { const out = []; let i = S.indexOf(T); while (i >= 0 && out.length < limit) { out.push(i); i = S.indexOf(T, i + 1); } return out; }
function ctxScore(nw, i, j, B, A) {
  let sc = 0, w = 0;
  for (const [L, wt] of [[35, 0.6], [CTX, 0.4]]) {
    const b = B.slice(-L), a = A.slice(0, L);
    if (b) { sc += wt * ratio(b, nw.S.slice(Math.max(0, i - b.length), i)); w += wt; }
    if (a) { sc += wt * ratio(a, nw.S.slice(j, j + a.length)); w += wt; }
  }
  return w ? sc / w : 50;
}
function locBonus(nw, i, anc) {
  const lab = nw.label(nw.pg[Math.min(i, nw.pg.length - 1)]);
  const [co, so] = section(anc.label), [cn, sn] = section(lab);
  let b = 0;
  if (so === sn && so.includes(".")) b += 10; else if (co === cn && co) b += 4;
  b += 6 * Math.max(0, 1 - Math.abs(nw.relpos(i) - anc.relpos) / 0.04);
  return b;
}
function candidateWindows(nw, Q, anc, maxWin = 12) {
  const W = nw.words(), total = nw.S.length || 1;
  const toks = [...new Set((Q.match(WORD_RE) || []).filter((t) => t.length >= 3 || /^\d+$/.test(t)))];
  const scored = toks.map((t) => [(W.get(t) || []).length, t]).filter((x) => x[0] > 0).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
  const pick = scored.slice(0, 8).map((x) => x[1]);
  if (!pick.length) return [];
  const span = Math.max(300, Math.floor(Q.length * 1.6));
  const votes = new Map();
  for (const t of pick) {
    const poss = W.get(t);
    if (poss.length > 4000) continue;
    const seen = new Set();
    for (const p of poss) {
      const b = Math.floor(p / span);
      for (const bb of [b, b + 1]) { if (seen.has(bb)) continue; seen.add(bb); votes.set(bb, (votes.get(bb) || 0) + 1); }
    }
  }
  const c = [...votes].map(([b, v]) => [v + 0.6 * Math.max(0, 1 - Math.abs(nw.relpos(Math.min(b * span, total - 1)) - (anc.relpos || 0.5)) / 0.04), b]);
  c.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return c.slice(0, maxWin).map(([, b]) => [Math.max(0, (b - 1) * span), Math.min(nw.S.length, (b + 2) * span)]);
}
function bestBounds(S, T, s, e, wbs, wbe) {
  const isB = (ch) => ch === " " || ch === "\x00";
  const cs = new Set([s]), ce = new Set([e]);
  if (wbs) {
    let k = s; while (k > 0 && !isB(S[k - 1])) k--; cs.add(k);
    for (let q = s; q < Math.min(e, s + 40); q++) if (q === 0 || isB(S[q - 1])) { cs.add(q); break; }
  }
  if (wbe) {
    let k = e; while (k < S.length && !isB(S[k])) k++; ce.add(k);
    k = e; while (k > s && !isB(S[k - 1])) k--; if (k > s) ce.add(k);
  }
  let best = null;
  for (let a of cs) for (let b of ce) {
    while (b > a && S[b - 1] === " ") b--;
    while (a < b && S[a] === " ") a++;
    if (b <= a) continue;
    let seg = S.slice(a, b), sc = ratio(T, seg);
    while (seg.length > 1 && ").,;:".includes(seg[seg.length - 1]) && !").,;:".includes(T.slice(-1)) && b - 1 > a) { b--; seg = S.slice(a, b); sc = Math.max(sc, ratio(T, seg)); }
    if (!best || sc > best[0]) best = [sc, a, b];
  }
  return best ? [best[1], best[2]] : [s, e];
}
const alnum = (x) => x.replace(/[^0-9a-z가-힣]/g, "");

export function matchAnchor(nw, anc) {
  const { T, B, A } = anc;
  if (!T || !T.trim()) return { status: "notfound", reason: "기준 글자 없음" };
  const S = nw.S;
  const occ = T.length >= 2 ? findAll(S, T) : [];
  let best = null;
  if (occ.length) {
    const scored = occ.map((i) => {
      const j = i + T.length;
      const ctx = ctxScore(nw, i, j, B, A);
      let pen = 0;
      if (anc.wb_start && i > 0 && S[i - 1] !== " " && S[i - 1] !== "\x00") pen += 25;
      if (anc.wb_end && j < S.length && S[j] !== " " && S[j] !== "\x00") pen += 25;
      return [ctx - pen + locBonus(nw, i, anc), ctx - pen, i, j];
    }).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
    const [, ctx, i, j] = scored[0];
    const second = scored[1];
    best = { s: i, e: j, sim: 100, ctx, n_occ: occ.length, ambiguous: !!(second && second[1] >= ctx - 2 && ctx < 99) };
    const longUnique = occ.length === 1 && T.length >= 18;
    if (ctx >= 55 || longUnique) { best.status = ctx >= 75 || (longUnique && ctx >= 50) ? "same" : "same_ctx"; return best; }
  }
  const Q = B + T + A;
  let fz = null;
  for (const [wa, we] of candidateWindows(nw, Q, anc)) {
    const al = partialRatioAlignment(Q, S.slice(wa, we), 40);
    if (!al) continue;
    const qa = wa + al.dest_start;
    const score = al.score + 0.5 * locBonus(nw, qa, anc);
    if (!fz || score > fz.score) fz = { score, qscore: al.score, qa, qe: wa + al.dest_end };
  }
  if (!fz || fz.qscore < 52) {
    if (best) { best.status = "same_ctx"; best.weak = true; return best; }
    return { status: "notfound", reason: "비슷한 문단 없음", q: fz ? fz.qscore : 0, guess: fz ? fz.qa : null };
  }
  const pad = 15 + Math.floor(T.length / 3);
  const ra = Math.max(0, fz.qa - pad), re = Math.min(S.length, fz.qe + pad);
  const sub = S.slice(ra, re);
  let bt = null;
  for (const [left, right] of [[B.slice(-25), A.slice(0, 25)], ["", ""]]) {
    const q2 = left + T + right;
    const al2 = partialRatioAlignment(q2, sub, 30);
    if (!al2) continue;
    const seg = sub.slice(al2.dest_start, al2.dest_end);
    if (q2.length * seg.length > 4e6) continue;
    const ops = opcodes(q2, seg);
    const ts = left.length, te = left.length + T.length;
    const mapq = (qpos, preferEnd = false) => {
      for (const [tag, i1, i2, j1, j2] of ops) {
        if ((i1 <= qpos && qpos < i2) || (preferEnd && qpos === i2)) return tag === "equal" ? j1 + (qpos - i1) : preferEnd ? j2 : j1;
      }
      return ops.length ? ops[ops.length - 1][4] : 0;
    };
    const ns = ra + al2.dest_start + mapq(ts), ne = ra + al2.dest_start + mapq(te - 1) + 1;
    if (ne <= ns) continue;
    const cand = [ratio(T, S.slice(ns, ne)), ns, ne];
    if (!bt || cand[0] > bt[0]) bt = cand;
    if (left && cand[0] >= 85) break;
  }
  if (!bt) return { status: "notfound", reason: "대상 문구 삭제", q: fz.qscore, guess: fz.qa };
  let [, ns, ne] = bt;
  [ns, ne] = bestBounds(S, T, ns, ne, anc.wb_start, anc.wb_end);
  const sim = ratio(T, S.slice(ns, ne));
  const ctx = ctxScore(nw, ns, ne, B, A);
  const punct = alnum(T) === alnum(S.slice(ns, ne));
  if (sim >= 99.5 || punct) {
    const st = ctx >= 75 ? "same" : "same_ctx";
    return { status: st, s: ns, e: ne, sim, ctx, q: fz.qscore, punct: punct && sim < 99.5 };
  }
  if (sim >= 55) return { status: "changed", s: ns, e: ne, sim, ctx, q: fz.qscore };
  return { status: "notfound", reason: "대상 문구 삭제/대폭 변경", q: fz.qscore, guess: ns, sim, ctx };
}

const ORDER = { same: 0, same_ctx: 1, changed: 2, split: 2, notfound: 3 };

function spanLines(idx, s, e) {
  const out = new Map();
  for (let k = s; k < e; k++) {
    if (idx.S[k] === " " || idx.S[k] === "\x00" || idx.ln[k] < 0) continue;
    const key = idx.pg[k] + ":" + idx.ln[k];
    const b = idx.box(k);
    out.set(key, out.has(key) ? R.union(out.get(key), b) : b);
  }
  const res = [];
  for (const [key, r] of out) {
    const [p, li] = key.split(":").map(Number);
    const L = idx.lines[li];
    res.push([p, [r[0], Math.min(r[1], L.bbox[1]), r[2], Math.max(r[3], L.bbox[3])]]);
  }
  return res;
}

export async function resolve(items, nw, onProgress) {
  let k = 0;
  // GoodNotes처럼 획마다 주석이 따로면 같은 기준 문장이 수천 번 나옴 → 한 번만 찾기
  const cache = new Map();
  const match = (a) => {
    const key = [a.T, a.B, a.A, a.wb_start ? 1 : 0, a.wb_end ? 1 : 0, a.label, a.relpos].join("\u0001");
    let r = cache.get(key);
    if (!r) { r = matchAnchor(nw, a); cache.set(key, r); }
    return { ...r };
  };
  for (const it of items) {
    k++;
    if (k % 20 === 0) { await yieldNow(); if (onProgress) onProgress(k, items.length); }
    it.notes = it.notes || [];
    if (it.kind === "bookmark_group") { it.status = "same"; continue; }
    if (!it.anchors.length) { it.status = "notfound"; it.notes.push("기준이 될 글자를 찾지 못함"); continue; }
    it.results = it.anchors.map(match);
    const sts = it.results.map((r) => r.status);
    it.status = sts.reduce((a, b) => (ORDER[b] > ORDER[a] ? b : a));
    if (it.kind === "markup" && it.anchors.length > 1 && it.status === "notfound" && sts.some((s) => s !== "notfound")) { it.status = "changed"; it.notes.push("일부 구간만 남음"); }
    if (it.results.some((r) => r.ambiguous)) it.notes.push("같은 문장이 여러 곳에 있음 — 문맥상 가장 비슷한 곳에 배치");
    if (it.results.some((r) => r.punct)) it.notes.push("문장부호(마침표 등)만 달라짐");
    if (it.results.some((r) => r.weak)) it.notes.push("문구는 같지만 주변 문단이 많이 달라 위치 확인 권장");
    const found = it.results.filter((r) => r.status !== "notfound");
    it.new_page = found.length ? nw.pg[found[0].s] : null;
    outer: for (const r of found) {
      for (const [p, rect] of spanLines(nw, r.s, r.e)) {
        for (const [y0, y1] of nw.revbarsOf(p)) {
          if (y0 - 2 <= rect[3] && y1 + 2 >= rect[1]) { it.notes.push("신버전에서 개정 표시(revision bar)가 있는 문단"); break outer; }
        }
      }
    }
    it.notes = [...new Set(it.notes)];
  }
  return items;
}

// ---------------------------------------------------------------- 쓰기
export const NOTE_AUTHOR = "필기이전";

function applyCommon(an, p) {
  if (p.stroke && p.stroke.length) an.setColor(p.stroke);
  if (p.fill && p.fill.length && has(an, "hasInteriorColor")) an.setInteriorColor(p.fill);
  if (p.opacity !== null && p.opacity !== undefined && p.opacity >= 0) an.setOpacity(p.opacity);
  if (p.title && has(an, "hasAuthor")) an.setAuthor(p.title);
  if (p.content) an.setContents(p.content);
  if (p.subject && has(an, "hasSubject")) an.setSubject(p.subject);
  if (p.border && p.border > 0 && has(an, "hasBorder")) an.setBorderWidth(p.border);
}

function clampShift(r, pr) {
  let dx = 0, dy = 0;
  if (r[0] < 0) dx = -r[0]; if (r[2] + dx > pr[2]) dx -= r[2] + dx - pr[2];
  if (r[1] < 0) dy = -r[1]; if (r[3] + dy > pr[3]) dy -= r[3] + dy - pr[3];
  return [dx, dy];
}

// 펜 · 형광펜은 곱하기(Multiply)로 그려서 아래 글자가 비치게 (흰 바탕에선 색이 그대로라 일반 펜도 똑같아 보임)
function setBlend(doc, an, bm = "Multiply") {
  try {
    const ap = an.getObject().get("AP"); if (!ap || ap.isNull()) return;
    const n = ap.get("N"); if (!n || n.isNull() || !n.isStream()) return;
    let res = n.get("Resources"); if (!res || res.isNull()) { res = doc.newDictionary(); n.put("Resources", res); }
    let gs = res.get("ExtGState"); if (!gs || gs.isNull()) { gs = doc.newDictionary(); res.put("ExtGState", gs); }
    let found = false;
    gs.forEach((v) => { if (v && v.isDictionary()) { v.put("BM", doc.newName(bm)); found = true; } });
    if (!found) {
      const g = doc.newDictionary(); g.put("Type", doc.newName("ExtGState")); g.put("BM", doc.newName(bm));
      gs.put("CarryBM", g);
      n.writeStream("/CarryBM gs\n" + n.readStream().asString());
    }
  } catch (e) { /* ignore */ }
}

class Writer {
  constructor(mupdf, doc) { this.mupdf = mupdf; this.doc = doc; this.pages = new Map(); this.noteSlots = new Map(); this.made = []; this.pend = new Map(); }
  // 표시 모양은 쪽마다 한 번에 만들기 (주석마다 update()하면 쪽에 주석이 많을수록 느려짐)
  later(p, an, bm) { if (!this.pend.has(p)) this.pend.set(p, []); this.pend.get(p).push([an, bm]); }
  async flush(onProgress) {
    let k = 0; const n = this.pend.size;
    for (const [p, list] of this.pend) {
      try { this.page(p).update(); } catch (e) { for (const [an] of list) { try { an.update(); } catch (e2) { /* ignore */ } } }
      for (const [an, bm] of list) if (bm) setBlend(this.doc, an, bm);
      if (++k % 10 === 0) { await yieldNow(); if (onProgress) onProgress(k, n); }
    }
    this.pend.clear();
  }
  create(p, type) { const an = this.page(p).createAnnotation(type); this.made.push(an); return an; }
  page(p) { if (!this.pages.has(p)) this.pages.set(p, this.doc.loadPage(p)); return this.pages.get(p); }
  rect(p) { return R.of(this.page(p).getBounds()); }
  note(p, x, y, text, kind) {
    const pg = this.page(p), pr = this.rect(p);
    y = Math.max(4, Math.min(y, pr[3] - 24));
    const used = this.noteSlots.get(p) || [];
    while (used.some((u) => Math.abs(y - u) < 17)) y += 17;
    used.push(y); this.noteSlots.set(p, used);
    const an = this.create(p, "Text");
    an.setRect([4, y, 20, y + 16]);
    if (has(an, "hasIcon")) an.setIcon(kind === "changed" ? "Comment" : "Help");
    an.setContents(text);
    an.setColor(kind === "notfound" ? [0.85, 0.1, 0.1] : [1, 0.55, 0]);
    an.setAuthor(NOTE_AUTHOR);
    if (has(an, "hasSubject")) an.setSubject("개정 확인");
    an.update();
  }
  freeSpot(p, r) {
    // 글자·이미지·선(표 테두리 등)과 겹치지 않는 가장 가까운 위치
    const pg = this.page(p), mupdf = this.mupdf, pr = this.rect(p);
    const boxes = pageLines(mupdf, pg).filter((l) => l.chars.some((c) => !/\s/.test(c[0]))).map((l) => l.bbox);
    const dl = pageContentsList(mupdf, pg);
    const st = dl.toStructuredText("preserve-images");
    st.walk({ onImageBlock(bbox, m, img) { boxes.push(R.of(bbox)); forget(img); } });
    freeObj(st); freeObj(dl);
    const area = (pr[2] - pr[0]) * (pr[3] - pr[1]);
    const dev = new mupdf.Device({
      fillPath(path, eo, ctm, cs) { const b = path.getBounds(null, ctm); if ((b[2] - b[0]) * (b[3] - b[1]) < 0.5 * area) boxes.push(R.of(b)); freeObj(path); freeObj(cs); },
      strokePath(path, stt, ctm, cs) { const b = path.getBounds(stt, ctm); if ((b[2] - b[0]) * (b[3] - b[1]) < 0.5 * area) boxes.push(R.of(b)); freeObj(path); freeObj(stt); freeObj(cs); },
    });
    try { pg.runPageContents(dev, mupdf.Matrix.identity); } catch (e) { /* ignore */ }
    dev.close(); freeObj(dev);
    const H = pr[3];
    for (let k = 0; k < H / 6; k++) for (const dy of k ? [k * 6, -k * 6] : [0]) {
      const q = R.move(r, 0, dy);
      if (q[1] < 0 || q[3] > H) continue;
      if (!boxes.some((b) => R.inter(q, b))) return q;
    }
    return r;
  }
  // 사진 · 스탬프 등: 구버전 주석의 표시 모양(AP)을 그대로 복사하고 위치만 옮김
  copyAppearance(p, it, nr) {
    if (!this.oldDoc || it.props.aidx == null) return false;
    let pg = null, ans = [];
    try {
      pg = this.oldDoc.loadPage(it.page); ans = pg.getAnnotations();
      const src = ans.filter((a) => { const t = a.getType(); return t !== "Popup" && t !== "Link" && t !== "Widget"; })[it.props.aidx];
      if (!src) return false;
      const so = src.getObject(), ap = so.get("AP");
      if (!ap || ap.isNull()) return false;
      const t = src.getType();
      const an = this.create(p, t === "Stamp" ? "Stamp" : "Square");
      an.setRect(nr);
      if (it.props.title && has(an, "hasAuthor")) an.setAuthor(it.props.title);
      if (it.props.content) an.setContents(it.props.content);
      an.update();
      const o = an.getObject();
      o.put("AP", this.doc.graftObject(ap));
      for (const k of ["CA", "ca", "BM", "Name"]) { const v = so.get(k); if (v && !v.isNull()) o.put(k, this.doc.graftObject(v)); }
      return true;
    } catch (e) { it.notes.push("사진 · 스탬프 복사 실패: " + e.message); return false; }
    finally { freeAll(ans); freeObj(pg); }
  }
  close() { freeAll(this.made); this.made = []; for (const p of this.pages.values()) freeObj(p); this.pages.clear(); }
}

function noteText(it, r, nw) {
  const st = { changed: "문구가 바뀜", notfound: "원래 문구가 없어짐", split: "펜 필기가 나뉘어 옮겨짐" }[it.status] || it.status;
  const L = [`[개정 확인] ${st}`, `구버전 ${it.anchors[0] ? it.anchors[0].label : ""} (p.${it.page + 1})`];
  if (it.kind === "markup") {
    L.push("이전: " + it.anchors.map((a) => a.T).join(" / ").slice(0, 500));
    if (r && r.s != null) L.push("현재: " + nw.S.slice(r.s, r.e).slice(0, 500));
  } else L.push(`${it.atype} 기준 문장: ` + (it.anchors[0] ? it.anchors[0].T.slice(0, 200) : ""));
  if (it.props.content) L.push("내 메모: " + it.props.content.slice(0, 300));
  return L.join("\n");
}

function pageFallback(it, items, old, nw, nPages) {
  const lab = old.label(it.page);
  const pages = [...nw.labels].filter(([, l]) => l === lab).map(([p]) => p);
  if (pages.length === 1 && PAGE_ID_RE.test(lab)) return pages[0];
  if (it.page === 0) return 0;
  const near = items.filter((o) => o !== it && o.new_page != null && o.page >= 0);
  if (!near.length) return null;
  const o = near.reduce((a, b) => (Math.abs(b.page - it.page) < Math.abs(a.page - it.page) ? b : a));
  if (Math.abs(o.page - it.page) > 3) return null;
  const p = o.new_page + (it.page - o.page);
  return p >= 0 && p < nPages ? p : null;
}

function shiftFor(anc, r, nw) {
  const [ox, oy] = anc.ref;
  const b = nw.box(r.s);
  // 크기 변화는 같은 글자들의 실제 폭으로만 판단. GoodNotes 등에서 내보낸 PDF는 글꼴 높이(ascent) 값이
  // 달라 높이로 비교하면 필기가 줄어들거나 커짐.
  let sc = 1;
  const j = r.s + (anc.ref_k || 0);
  if (anc.ref_w > 15 && j < r.e && nw.pg[j] === nw.pg[r.s] && nw.ln[j] === nw.ln[r.s] && nw.S[j] === anc.T[anc.ref_k]) {
    const nwid = nw.box(j)[2] - b[0];
    if (nwid > 15 && Math.abs(nwid / anc.ref_w - 1) > 0.04) sc = nwid / anc.ref_w;
  }
  return { dx: b[0] - ox, dy: b[1] - oy, page: nw.pg[r.s], sc, ox, oy };
}
const tf = (x, y, m) => [(x - m.ox) * m.sc + m.ox + m.dx, (y - m.oy) * m.sc + m.oy + m.dy];

function placeGeometric(it, nw, W, reviewNotes) {
  const p = it.props;
  const moves = it.anchors.map((a, i) => {
    const r = it.results[i];
    if (r.fallback_page != null) return { dx: 0, dy: 0, page: r.fallback_page, sc: 1, ox: 0, oy: 0, fb: true };
    if (r.status === "notfound" || !a.ref) return null;
    return shiftFor(a, r, nw);
  });
  const good = moves.filter(Boolean);
  if (!good.length) return 0;
  const pages = new Set(good.map((m) => m.page));
  const dxs = good.map((m) => m.dx).sort((a, b) => a - b), dys = good.map((m) => m.dy).sort((a, b) => a - b);
  const sc = good.map((m) => m.sc).sort((a, b) => a - b)[Math.floor(good.length / 2)];
  const rigid = pages.size === 1 && dxs[dxs.length - 1] - dxs[0] <= 4 * sc && dys[dys.length - 1] - dys[0] <= 4 * sc;
  let placed = 0;
  if (it.kind === "ink") {
    const groups = new Map();
    if (rigid) {
      const m0 = good[0];
      const pts = p.ink.flatMap((s) => s.map(([x, y]) => tf(x, y, m0)));
      const reg = [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))];
      const [cx, cy] = clampShift(reg, W.rect(m0.page));
      groups.set(m0.page, p.ink.map((s) => s.map(([x, y]) => { const q = tf(x, y, m0); return [q[0] + cx, q[1] + cy]; })));
    } else {
      it.notes.push("펜 필기 일부가 서로 다른 곳으로 나뉘어 옮겨짐");
      if (it.status === "same" || it.status === "same_ctx") it.status = "split";
      it.anchors.forEach((a, i) => {
        const m = moves[i]; if (!m) return;
        if (!groups.has(m.page)) groups.set(m.page, []);
        for (const k of a.strokes) groups.get(m.page).push(p.ink[k].map(([x, y]) => tf(x, y, m)));
      });
      const miss = moves.filter((m) => !m).length;
      if (miss) it.notes.push(`펜 필기 ${miss}덩어리는 기준 문장을 못 찾아 옮기지 않음`);
    }
    for (const [pg, ss] of groups) {
      const an = W.create(pg, "Ink");
      an.setInkList(ss);
      applyCommon(an, p);
      W.later(pg, an, p.bm || "Multiply"); placed++;
    }
  } else {
    const m0 = good[0];
    const page = W.page(m0.page);
    const a0 = tf(p.rect[0], p.rect[1], m0), a1 = tf(p.rect[2], p.rect[3], m0);
    let nr = [a0[0], a0[1], a1[0], a1[1]];
    const [cx, cy] = clampShift(nr, W.rect(m0.page)); nr = R.move(nr, cx, cy);
    const t = it.atype;
    try {
      let an = null;
      if (t === "FreeText") {
        let fs = 12, fc = [0, 0, 0];
        const m1 = /([\d.]+)\s+Tf/.exec(p.da || ""); if (m1) fs = parseFloat(m1[1]);
        const m2 = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/.exec(p.da || ""); if (m2) fc = [1, 2, 3].map((k) => parseFloat(m2[k]));
        const m3 = /color:\s*#([0-9a-fA-F]{6})/.exec(p.ds || p.rc || ""); if (m3) fc = [0, 2, 4].map((k) => parseInt(m3[1].slice(k, k + 2), 16) / 255);
        if (m0.fb) nr = W.freeSpot(m0.page, nr);
        an = W.create(m0.page, "FreeText");
        an.setRect(nr);
        an.setContents(p.content || "");
        an.setDefaultAppearance("Helv", fs, fc);
        if (has(an, "hasBorder")) an.setBorderWidth(0);
        if (p.title) an.setAuthor(p.title);
        an.update();
        const obj = an.getObject();
        if (p.ds) obj.put("DS", W.doc.newString(p.ds));
        if (p.rc) obj.put("RC", W.doc.newString(p.rc));
      } else if (t === "Text") {
        an = W.create(m0.page, "Text");
        an.setRect([nr[0], nr[1], nr[0] + 20, nr[1] + 20]);
        if (has(an, "hasIcon")) an.setIcon(p.icon || "Note");
        applyCommon(an, p);
      } else if (t === "Square" || t === "Circle") {
        an = W.create(m0.page, t); an.setRect(nr); applyCommon(an, p);
      } else if (t === "Line" && p.vertices && p.vertices.length >= 2) {
        an = W.create(m0.page, "Line");
        an.setLine(tf(...p.vertices[0], m0), tf(...p.vertices[1], m0)); applyCommon(an, p);
      } else if (TEXT_MARKUP.includes(t)) {
        an = W.create(m0.page, t); an.setQuadPoints([R.toQuad(nr)]); applyCommon(an, p);
      } else if (W.copyAppearance(m0.page, it, nr)) {
        an = null; placed++; it.placedRect = nr;
      } else {
        an = W.create(m0.page, "Square"); an.setRect(nr); applyCommon(an, p);
        an.setContents(`[${t}] ` + (p.content || "")); it.notes.push(`${t} 주석은 사각형으로 대체`);
      }
      if (an) { an.update(); placed++; it.placedRect = nr; }
    } catch (e) { it.notes.push("쓰기 실패: " + e.message); }
  }
  if (reviewNotes && (it.status === "changed" || it.status === "split")) {
    const i0 = moves.findIndex(Boolean);
    const q = tf(it.anchors[i0].region[0], it.anchors[i0].region[1], moves[i0]);
    W.note(moves[i0].page, q[0], q[1], noteText(it, null, nw), it.status);
  }
  return placed;
}

async function writeOutput(mupdf, items, old, nw, doc, reviewNotes, oldDoc, onProgress) {
  const W = new Writer(mupdf, doc);
  W.oldDoc = oldDoc || null;
  let placed = 0, k = 0;
  for (const it of items) {
    if (++k % 100 === 0) { await yieldNow(); if (onProgress) onProgress(k, items.length * 1.25, `필기 쓰는 중 ${k}/${items.length}`); }
    if (it.kind === "bookmark_group" || it.kind === "bookmark") continue;
    let rs = it.results;
    if ((it.kind === "ink" || it.kind === "positional") && rs && rs.length && rs.every((r) => r.status === "notfound")) {
      const fp = pageFallback(it, items, old, nw, doc.countPages());
      if (fp !== null) {
        it.results = rs = rs.map(() => ({ status: "changed", fallback_page: fp, s: null, e: null }));
        it.status = "changed"; it.new_page = fp;
        it.notes.push("기준 문장이 바뀌어 같은 쪽의 같은 위치에 둠 — 위치 확인 필요");
      }
    }
    if (!rs || rs.every((r) => r.status === "notfound")) {
      if (reviewNotes) {
        const g = (rs || []).map((r) => r.guess).find((x) => x != null);
        if (g != null) {
          const pno = nw.pg[g], b = nw.box(g);
          W.note(pno, b[0] - 18, b[1], noteText(it, null, nw), "notfound");
          it.notes.push(`비슷한 문단 근처(p.${pno + 1})에 안내 메모만 남김`);
        }
      }
      continue;
    }
    if (it.kind === "markup") {
      it.anchors.forEach((a, i) => {
        const r = rs[i];
        if (r.status === "notfound") return;
        const byPage = new Map();
        for (const [pno, rect] of spanLines(nw, r.s, r.e)) { if (!byPage.has(pno)) byPage.set(pno, []); byPage.get(pno).push(R.toQuad(rect)); }
        for (const [pno, quads] of byPage) {
          const an = W.create(pno, it.atype);
          an.setQuadPoints(quads);
          applyCommon(an, it.props);
          W.later(pno, an, null); placed++;
        }
      });
      if (reviewNotes && it.status === "changed") {
        const r0 = rs.find((r) => r.status !== "notfound");
        const b = nw.box(r0.s);
        W.note(nw.pg[r0.s], b[0] - 18, b[1], noteText(it, r0, nw), "changed");
      }
    } else placed += placeGeometric(it, nw, W, reviewNotes);
  }
  await W.flush((d, t) => onProgress && onProgress(items.length + (items.length * 0.25 * d) / t, items.length * 1.25, "표시 모양 만드는 중"));
  writeBookmarks(items, nw, doc);
  W.close();
  return placed;
}

function writeBookmarks(items, nw, doc) {
  const groups = items.filter((i) => i.kind === "bookmark_group");
  const bms = items.filter((i) => i.kind === "bookmark" && i.results && i.results[0] && i.results[0].status !== "notfound");
  if (!groups.length && !bms.length) return;
  const title = groups.length ? groups[0].props.title : "My Bookmarks";
  const it = doc.outlineIterator();
  // 같은 이름의 기존 그룹이 있으면 지움
  let guard = 0;
  while (guard++ < 100000) {
    const cur = it.item();
    if (!cur) break;
    if (cur.title === title) { it.delete(); continue; }
    if (it.next() !== 0) break;
  }
  const it2 = doc.outlineIterator();
  it2.insert({ title, uri: undefined, open: true });
  it2.prev();
  const kids = bms.map((b) => {
    const r = b.results[0];
    const pno = nw.pg[r.s];
    const y = Math.max(0, nw.box(r.s)[1] - 4);
    return { title: b.props.title, uri: doc.formatLinkURI({ type: "XYZ", chapter: 0, page: pno, x: 0, y, width: 0, height: 0, zoom: 0 }), open: false };
  });
  if (kids.length) {
    it2.down();
    for (const k of kids) { it2.insert(k); }
  }
}

// ---------------------------------------------------------------- 리포트
const STATUS_KO = { same: ["✅", "그대로 옮김"], same_ctx: ["✅", "옮김 (주변 문장 변경)"], changed: ["⚠️", "옮김 — 문구 바뀜, 확인 필요"], split: ["⚠️", "옮김 — 펜 필기 나뉨, 확인 필요"], notfound: ["❌", "원래 문구 없음 — 옮기지 않음"] };
const TYPE_KO = { Highlight: "하이라이트", Underline: "밑줄", StrikeOut: "취소선", Squiggly: "물결 밑줄", Ink: "펜", FreeText: "텍스트 상자", Text: "메모", Bookmark: "북마크", Square: "사각형", Circle: "원", Line: "선" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function diffHtml(a, b) {
  const wa = a.split(" "), wb = b.split(" ");
  return opcodes(wa, wb).map(([tag, i1, i2, j1, j2]) => tag === "equal" ? esc(wa.slice(i1, i2).join(" ")) : (i2 > i1 ? `<del>${esc(wa.slice(i1, i2).join(" "))}</del>` : "") + (j2 > j1 ? `<ins>${esc(wb.slice(j1, j2).join(" "))}</ins>` : "")).join(" ");
}
function b64(u8) {
  if (typeof Buffer !== "undefined" && Buffer.from) return Buffer.from(u8).toString("base64");
  let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function crop(mupdf, doc, pno, rect, pad = 25, dpi = 110) {
  const padX = Math.max(pad, 60);
  if (!doc || pno == null || pno < 0 || !rect) return null;
  try {
    const page = doc.loadPage(pno);
    const pb = page.getBounds();
    const r = [Math.max(pb[0], rect[0] - padX), Math.max(pb[1], rect[1] - pad), Math.min(pb[2], rect[2] + padX), Math.min(pb[3], rect[3] + pad)];
    if (r[2] <= r[0] || r[3] <= r[1]) { freeObj(page); return null; }
    const z = dpi / 72;
    const bbox = [Math.floor(r[0] * z), Math.floor(r[1] * z), Math.ceil(r[2] * z), Math.ceil(r[3] * z)];
    const pix = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, bbox, false);
    pix.clear(255);
    const dev = new mupdf.DrawDevice(mupdf.Matrix.identity, pix);
    page.run(dev, [z, 0, 0, z, 0, 0]);
    dev.close(); freeObj(dev);
    const png = pix.asPNG(); freeObj(pix); freeObj(page);
    return b64(png);
  } catch (e) { return null; }
}
function firstRect(idx, a) {
  if (!a || a.s == null) return null;
  const rs = spanLines(idx, a.s, a.e); if (!rs.length) return null;
  let r = rs[0][1]; for (const [p, x] of rs.slice(1)) if (p === rs[0][0]) r = R.union(r, x);
  return r;
}
function newRect(it, nw) {
  const found = it.anchors.map((a, i) => [a, it.results[i]]).filter(([, r]) => r && r.status !== "notfound");
  if (!found.length) return null;
  const [a, r] = found[0];
  if (it.kind === "ink" || it.kind === "positional") {
    if (it.placedRect) return it.placedRect;
    if (r.fallback_page != null) return it.props.rect;
    if (a.ref && r.s != null) { const m = shiftFor(a, r, nw); const p0 = tf(it.props.rect[0], it.props.rect[1], m), p1 = tf(it.props.rect[2], it.props.rect[3], m); return [p0[0], p0[1], p1[0], p1[1]]; }
    return null;
  }
  return firstRect(nw, r);
}

const SG = { "✅": "ok", "⚠️": "warn", "❌": "bad" };
export async function buildReport(mupdf, items, old, nw, oldDoc, outDoc, meta) {
  const op = meta.outPage || ((p) => p);
  // 그림은 확인이 필요한 항목은 모두, 그대로 옮긴 항목은 앞쪽 일부만 (필기가 수천 개면 메모리가 모자람)
  const OK_IMG = 150; let okImg = 0, k = 0;
  const cnt = { "✅": 0, "⚠️": 0, "❌": 0 };
  for (const it of items) if (it.kind !== "bookmark_group") cnt[STATUS_KO[it.status][0]]++;
  const order = items.filter((i) => i.kind !== "bookmark_group").sort((a, b) => ORDER[b.status] - ORDER[a.status] || a.page - b.page || a.uid - b.uid);
  const rows = [];
  for (const it of order) {
    if (++k % 200 === 0) { await yieldNow(); if (meta.onProgress) meta.onProgress(k, order.length); }
    const [icon, label] = STATUS_KO[it.status];
    const oldLab = it.anchors[0] ? it.anchors[0].label : "";
    const newLab = it.new_page != null ? nw.label(it.new_page) : "—";
    let body;
    const res = it.results || [];
    if (it.kind === "markup" || it.kind === "bookmark") {
      const olds = it.anchors.map((a) => a.T).join(" / ");
      const news = res.filter((r) => r.status !== "notfound" && r.s != null).map((r) => nw.S.slice(r.s, r.e)).join(" / ");
      body = it.kind === "bookmark" ? `<b>${esc(it.props.title)}</b>` : it.status === "changed" && news ? diffHtml(olds, news) : esc(olds);
    } else {
      body = "기준 문장: " + it.anchors.map((a, i) => {
        if (!a.T) return null;
        const r = res[i] || {};
        const o = a.T.slice(0, 160);
        return r.s != null && r.status !== "notfound" && (r.sim || 100) < 99.5 ? diffHtml(o, nw.S.slice(r.s, r.e).slice(0, 160)) : esc(o);
      }).filter(Boolean).join(" | ");
    }
    if (it.props.content && it.kind !== "bookmark") body += `<div class="memo">메모: ${esc(it.props.content)}</div>`;
    let imgs = "";
    const review = ["changed", "notfound", "split"].includes(it.status);
    if (review || ((it.kind === "ink" || it.kind === "positional") && okImg++ < OK_IMG)) {
      const a = crop(mupdf, oldDoc, it.page, it.kind === "bookmark" ? firstRect(old, it.anchors[0]) : (it.props.rect || firstRect(old, it.anchors[0])));
      const nr = it.new_page != null ? newRect(it, nw) : null;
      const b = nr ? crop(mupdf, outDoc, op(it.new_page), nr) : null;
      if (a) imgs += `<figure><img src="data:image/png;base64,${a}"><figcaption>구버전</figcaption></figure>`;
      if (b) imgs += `<figure><img src="data:image/png;base64,${b}"><figcaption>신버전</figcaption></figure>`;
    }
    const notes = it.notes.map((n) => `<li>${esc(n)}</li>`).join("");
    rows.push(`<tr class="st-${it.status}"><td class="ic"><i class="sg ${SG[icon] || ""}" title="${label}"></i></td><td class="ty">${TYPE_KO[it.atype] || it.atype}</td>
<td class="pg">${esc(oldLab)}<br><small>p.${it.page >= 0 ? it.page + 1 : "-"}</small></td>
<td class="pg">${esc(newLab)}<br><small>p.${it.new_page != null ? op(it.new_page) + 1 : "-"}</small></td>
<td><div class="lbl">${label}</div><div class="txt">${body}</div>${notes ? "<ul>" + notes + "</ul>" : ""}<div class="imgs">${imgs}</div></td></tr>`);
  }
  const css = `:root{--fn:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif;color-scheme:light;--bg:#E7EBF1;--card:#FFFFFF;--raised:rgba(17,19,34,.045);--sp:#33415E;--spf:#36486B;--t:#11131F;--t2:#5A5E76;--t3:#646880;--bd:rgba(17,19,34,.07);--ok:#13804F;--okm:rgba(19,128,79,.10);--bad:#D2372C;--badm:rgba(210,55,44,.09);--warn:#A86400;--warnm:rgba(214,138,0,.13)}
[data-theme=night]{color-scheme:dark;--bg:#0D1016;--card:#181C26;--raised:rgba(255,255,255,.06);--sp:#9DB2D8;--spf:#4A64A0;--t:#ECEDF4;--t2:#A7AAC0;--t3:#8084A0;--bd:rgba(255,255,255,.07);--ok:#3FCB8A;--okm:rgba(63,203,138,.13);--bad:#FF6B5E;--badm:rgba(255,107,94,.13);--warn:#F2B53C;--warnm:rgba(242,181,60,.14)}
*{box-sizing:border-box}body{font-family:var(--fn);margin:0;background:var(--bg);color:var(--t);font-variant-numeric:tabular-nums;letter-spacing:-.01em;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased;padding:0 0 32px}
::selection{background:var(--spf);color:#fff}
header{padding:22px 18px 4px}header h1{margin:4px 0 6px;font-size:26px;font-weight:800;letter-spacing:-.035em}header p{margin:0;font-size:13px;color:var(--t2);overflow-wrap:anywhere}header p span{white-space:nowrap}
.sum{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin:14px 14px 0}.card{background:var(--card);border-radius:16px;padding:13px 15px;font-size:13px;font-weight:600;color:var(--t2);line-height:1.35}.card b{display:block;font-size:24px;font-weight:800;letter-spacing:-.03em;color:var(--t);margin-bottom:4px}.card.ok b{color:var(--ok)}.card.warn b{color:var(--warn)}.card.bad b{color:var(--bad)}.card small{font-weight:500;color:var(--t3)}
.filters{display:inline-flex;gap:2px;margin:16px 14px 10px;padding:3px;border-radius:999px;background:var(--raised)}.filters button{font-family:var(--fn);border:0;background:none;color:var(--t2);padding:7px 14px;border-radius:999px;cursor:pointer;font-size:13.5px;font-weight:600}.filters button.on{background:var(--card);color:var(--t);box-shadow:0 1px 3px rgba(17,19,34,.12)}
.wrap{overflow-x:auto;margin:0 14px;background:var(--card);border-radius:18px}table{border-collapse:collapse;width:100%}
td{padding:14px 10px;vertical-align:top;font-size:14.5px}tbody tr+tr td{box-shadow:inset 0 1px 0 var(--bd)}th{text-align:left;padding:12px 10px 8px;font-size:12.5px;font-weight:600;color:var(--t3)}
td.ic{width:24px;padding-right:0;padding-left:14px}.sg{display:block;width:10px;height:10px;border-radius:50%;margin-top:6px;background:var(--t3)}.sg.ok{background:var(--ok)}.sg.warn{background:var(--warn)}.sg.bad{background:var(--bad)}
td.pg{white-space:nowrap;font-size:13px;font-weight:600;color:var(--t2)}td.pg small{color:var(--t3);font-weight:500}.lbl{font-size:12.5px;font-weight:700;color:var(--t2);margin-bottom:4px}tr.st-changed .lbl,tr.st-split .lbl{color:var(--warn)}tr.st-notfound .lbl{color:var(--bad)}.txt{line-height:1.6}
del{background:var(--badm);color:var(--bad);border-radius:3px}ins{background:var(--okm);color:var(--ok);text-decoration:none;border-radius:3px}.memo{margin-top:6px;color:var(--warn);font-size:13.5px}ul{margin:6px 0 0 18px;padding:0;font-size:13px;color:var(--t2)}
.imgs{display:flex;gap:10px;margin-top:10px;flex-wrap:wrap}figure{margin:0;flex:1 1 240px;max-width:360px;min-width:0}figure img{display:block;width:100%;height:auto;border-radius:10px;background:#fff;box-shadow:0 0 0 1px var(--bd)}figcaption{font-size:12px;font-weight:600;color:var(--t3);margin-top:5px}
td.ty{white-space:nowrap;font-size:13.5px;font-weight:700}@media (max-width:700px){thead{display:none}tbody tr{display:grid;grid-template-columns:22px auto auto 1fr;align-items:baseline;column-gap:10px;padding:12px 14px}tbody tr+tr{box-shadow:inset 0 1px 0 var(--bd)}tbody tr+tr td{box-shadow:none}td{padding:0}td.ic{padding:0}td.pg{font-size:12.5px}td.pg br{display:none}td.pg small{margin-left:3px}td:last-child{grid-column:1/-1;padding-top:8px}}`;
  const js = `document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');const f=b.dataset.f;document.querySelectorAll('tbody tr').forEach(tr=>{tr.style.display=(f==='all'||f.split(',').some(s=>tr.classList.contains('st-'+s)))?'':'none';});});document.querySelector('.filters button.on').click();`;
  const total = cnt["✅"] + cnt["⚠️"] + cnt["❌"];
  const skipped = meta.skipped ? `<div class="card"><b>${meta.skipped}</b>회사 배포 표시 (건너뜀)<br><small>${esc((meta.skippedAuthors || []).join(", "))}</small></div>` : "";
  return { counts: cnt, html: `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>필기 이전 리포트</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><style>${css}</style></head><body>
<header><h1>필기 이전 리포트</h1><p>${esc(meta.old || "")} → ${esc(meta.new || "")} · <span>${esc(meta.when || "")}</span></p></header>
<div class="sum"><div class="card"><b>${total}</b>전체</div><div class="card ok"><b>${cnt["✅"]}</b>그대로 옮김</div><div class="card warn"><b>${cnt["⚠️"]}</b>옮김·확인 필요</div><div class="card bad"><b>${cnt["❌"]}</b>원문 없음</div>${skipped}${meta.added ? `<div class="card"><b>${meta.added}</b>끼워 넣은 쪽 (노트 · 사진)<br><small>앞 쪽 다음에 통째로 옮김</small></div>` : ""}</div>
<div class="filters"><button data-f="changed,split,notfound" class="on">확인할 것만</button><button data-f="all">전체</button></div>
<div class="wrap"><table><thead><tr><th></th><th>종류</th><th>구버전</th><th>신버전</th><th>내용</th></tr></thead><tbody>${rows.join("")}</tbody></table></div><script>${js}</script></body></html>` };
}

// ---------------------------------------------------------------- 실행
// 사용자가 끼워 넣은 쪽 (GoodNotes 등의 노트 · 사진 쪽): 글꼴이 하나도 없고 글자도 거의 없는 쪽
function hasFonts(obj, depth = 0) {
  if (!obj || obj.isNull() || depth > 3) return false;
  const f = obj.get("Font");
  let n = 0;
  if (f && !f.isNull() && f.isDictionary()) f.forEach(() => { n++; });
  if (n) return true;
  const xo = obj.get("XObject");
  let found = false;
  if (xo && !xo.isNull() && xo.isDictionary()) xo.forEach((x) => {
    if (found || !x || x.isNull()) return;
    const st = x.get("Subtype");
    if (st && st.isName() && st.asName() === "Form" && hasFonts(x.get("Resources"), depth + 1)) found = true;
  });
  return found;
}
export async function userPages(doc) {
  const pdf = doc.asPDF ? doc.asPDF() : doc;
  if (!pdf) return new Set();
  const out = new Set();
  const n = doc.countPages();
  for (let p = 0; p < n; p++) {
    let res = null;
    try {
      let o = pdf.findPage(p), g = 0;
      while (o && !o.isNull() && g++ < 30) { const r = o.get("Resources"); if (r && !r.isNull()) { res = r; break; } o = o.get("Parent"); }
    } catch (e) { continue; }
    if (hasFonts(res)) continue;
    const page = doc.loadPage(p);
    const t = tryGet(() => page.toStructuredText().asText(), "") || "";
    freeObj(page);
    if (t.replace(/\s/g, "").length < 10) out.add(p);
    if (p % 200 === 0) await yieldNow();
  }
  // 거의 모든 쪽이 그렇다면 매뉴얼이 아님(스캔본 등) — 끼워 넣은 쪽으로 보지 않음
  return out.size > n * 0.5 ? new Set() : out;
}

// 쪽을 복사할 때 주석(펜 · 사진 등)도 함께. /P는 새 쪽으로, 팝업 · 부모 연결은 끊음
function copyAnnots(pdfDoc, gm, to, oldPdf, from) {
  try {
    const src = oldPdf.findPage(from), dst = pdfDoc.findPage(to);
    const arr = src.get("Annots");
    if (!arr || arr.isNull() || !arr.isArray()) return;
    const out = pdfDoc.newArray();
    for (let i = 0; i < arr.length; i++) {
      const a = arr.get(i);
      if (!a || a.isNull() || !a.isDictionary()) continue;
      const st = a.get("Subtype");
      if (st && st.isName() && st.asName() === "Popup") continue;
      const d = pdfDoc.newDictionary();
      a.forEach((v, k) => { if (k !== "P" && k !== "Popup" && k !== "Parent" && k !== "IRT") d.put(k, gm.graftObject(v)); });
      d.put("P", dst);
      out.push(pdfDoc.addObject(d));
    }
    if (out.length) dst.put("Annots", out);
  } catch (e) { /* ignore */ }
}

// 끼워 넣은 쪽을 신버전의 같은 자리(바로 앞 매뉴얼 쪽 다음)에 통째로 복사. 반환: 신버전 쪽 번호 → 결과 쪽 번호
function insertUserPages(pdfDoc, oldDoc, ups, items, nPagesNew) {
  if (!ups.size) return { map: (p) => p, list: [] };
  const oldPdf = oldDoc.asPDF();
  const sorted = [...ups].sort((a, b) => a - b);
  const before = (p) => sorted.filter((q) => q < p).length;        // p 앞에 끼워 넣은 쪽 수
  const ord = (p) => p - before(p);                                  // 매뉴얼 쪽 순번
  const pairs = items.filter((it) => it.page >= 0 && !ups.has(it.page) && it.new_page != null && it.status !== "notfound")
    .map((it) => [ord(it.page), it.new_page]);
  const plan = [];
  for (const q of sorted) {
    let m = q - 1; while (m >= 0 && ups.has(m)) m--;                // 바로 앞 매뉴얼 쪽
    let after;
    if (m < 0) after = -1;
    else {
      const om = ord(m);
      let best = null;
      for (const pr of pairs) if (!best || Math.abs(pr[0] - om) < Math.abs(best[0] - om) || (Math.abs(pr[0] - om) === Math.abs(best[0] - om) && pr[0] <= om)) best = pr;
      after = best ? best[1] + (om - best[0]) : om;
      after = Math.max(-1, Math.min(nPagesNew - 1, after));
    }
    plan.push([after, q]);
  }
  // 같은 자리 여러 쪽은 원래 순서대로, 뒤쪽부터 넣어야 번호가 안 밀림
  const byPos = new Map();
  for (const [a, q] of plan) { if (!byPos.has(a)) byPos.set(a, []); byPos.get(a).push(q); }
  const positions = [...byPos.keys()].sort((a, b) => b - a);
  const gm = pdfDoc.newGraftMap();
  for (const a of positions) {
    const qs = byPos.get(a);
    for (let k = qs.length - 1; k >= 0; k--) { gm.graftPage(a + 1, oldPdf, qs[k]); copyAnnots(pdfDoc, gm, a + 1, oldPdf, qs[k]); }
  }
  freeObj(gm);
  const asc = [...byPos.entries()].sort((x, y) => x[0] - y[0]);
  const map = (p) => { let add = 0; for (const [a, qs] of asc) if (a < p) add += qs.length; return p + add; };
  return { map, list: plan.map(([a, q]) => ({ oldPage: q, after: a })) };
}

async function annotatedPages(doc) {
  const ps = new Set();
  const n = doc.countPages();
  for (let p = 0; p < n; p++) {
    const page = doc.loadPage(p);
    const an = tryGet(() => page.getAnnotations(), []);
    if (an.some((a) => { const t = a.getType(); return t !== "Link" && t !== "Popup" && t !== "Widget"; })) ps.add(p);
    freeAll(an); freeObj(page);
    if (p % 200 === 0) await yieldNow();
  }
  // 북마크는 사용자 그룹(My Bookmarks 등)만 — 매뉴얼 원래 목차까지 넣으면 거의 전 쪽을 읽게 됨
  for (const top of tryGet(() => doc.loadOutline(), []) || []) {
    if (!USER_BM.includes((top.title || "").trim().toLowerCase())) continue;
    for (const ch of top.down || []) if (ch.page >= 0) ps.add(ch.page);
  }
  const out = new Set();
  for (const p of ps) for (const q of [p - 1, p, p + 1]) if (q >= 0 && q < n) out.add(q);
  return out;
}
async function authorsIn(doc) {
  const s = new Set();
  const n = doc.countPages();
  for (let p = 0; p < n; p++) {
    const page = doc.loadPage(p);
    const an = tryGet(() => page.getAnnotations(), []);
    for (const a of an) { const au = has(a, "hasAuthor") ? a.getAuthor() : ""; if (au) s.add(au); }
    freeAll(an); freeObj(page);
    if (p % 200 === 0) await yieldNow();
  }
  return s;
}

/**
 * 신버전 PDF를 미리 열고 글자 색인을 만들기 시작한다 (파일을 고르자마자 호출).
 * 반환: { doc, idx: Promise<TextIndex>, onPage: 진행 콜백(교체 가능) }
 */
export function prepareNew(mupdf, newBytes) {
  if (mupdf.disableICC) mupdf.disableICC();
  const prep = { doc: mupdf.Document.openDocument(newBytes, "application/pdf"), onPage: null };
  prep.idx = (async () => {
    const furn = await detectFurniture(mupdf, prep.doc);
    return TextIndex.fromPdf(mupdf, prep.doc, { furniture: furn, onPage: (d, t) => prep.onPage && prep.onPage(d, t) });
  })();
  return prep;
}

/**
 * @param mupdf  import * as mupdf from "mupdf"
 * @param oldBytes/newBytes  Uint8Array
 * @param opts { skipAuthors:[], keepCompany:false, reviewNotes:true, oldName, newName, report:true }
 * @param progress (phase, done, total, message)
 */
export async function carry(mupdf, oldBytes, newBytes, opts = {}, progress = () => {}) {
  const t0 = Date.now();
  if (mupdf.disableICC) mupdf.disableICC();
  const oldDoc = mupdf.Document.openDocument(oldBytes, "application/pdf");
  // opts.prepared: prepareNew()로 미리 읽기 시작한 신버전 (없으면 여기서 시작)
  const prep = opts.prepared || prepareNew(mupdf, newBytes);
  const newDoc = prep.doc;
  prep.onPage = (d, t) => progress("new", d, t);
  progress("open", 1, 1, `구버전 ${oldDoc.countPages()}쪽 / 신버전 ${newDoc.countPages()}쪽`);
  const pages = await annotatedPages(oldDoc);
  progress("open", 1, 1, "끼워 넣은 노트 · 사진 쪽 찾는 중");
  const ups = opts.userPages === false ? new Set() : await userPages(oldDoc);
  for (const p of ups) pages.delete(p);
  progress("old", 0, 1, "구버전 필기 주변 글자 읽는 중");
  const oldIdx = await TextIndex.fromPdf(mupdf, oldDoc, { pages, onPage: (d, t) => progress("old", d, t) });
  let items = await extractItems(oldDoc, oldIdx, (d, t) => progress("scan", d, t));
  const skip = new Set(opts.skipAuthors || []);
  if (!opts.keepCompany) for (const a of await authorsIn(newDoc)) skip.add(a);
  const skipped = items.filter((it) => skip.has(it.props.title) && it.kind !== "bookmark" && it.kind !== "bookmark_group");
  items = items.filter((it) => !skipped.includes(it));
  // 끼워 넣은 쪽의 필기는 쪽째로 옮기니 문장 찾기에서 뺌
  const onUser = items.filter((it) => ups.has(it.page));
  items = items.filter((it) => !ups.has(it.page));
  const nAnn = items.filter((i) => i.kind !== "bookmark" && i.kind !== "bookmark_group").length;
  const nBm = items.filter((i) => i.kind === "bookmark").length;
  progress("extract", 1, 1, `필기 ${nAnn}개, 북마크 ${nBm}개` + (skipped.length ? ` (회사 표시 ${skipped.length}개 제외)` : ""));
  const newIdx = await prep.idx;
  if (mupdf.emptyStore) mupdf.emptyStore();
  progress("match", 0, items.length, "같은 문장 찾는 중");
  await resolve(items, newIdx, (d, t) => progress("match", d, t));
  await yieldNow();
  progress("write", 0, 1, "신버전에 필기 쓰는 중");
  const pdfDoc = newDoc.asPDF();
  const placed = await writeOutput(mupdf, items, oldIdx, newIdx, pdfDoc, opts.reviewNotes !== false, oldDoc, (d, t, msg) => progress("write", d, t, msg));
  const ins = insertUserPages(pdfDoc, oldDoc, ups, items, newDoc.countPages());
  const buf = pdfDoc.saveToBuffer("garbage=compact,compress=yes");
  const pdf = buf.asUint8Array().slice();
  freeObj(buf);
  let report = null;
  if (opts.report !== false) {
    progress("report", 0, 1, "리포트 만드는 중");
    const outDoc = mupdf.Document.openDocument(pdf, "application/pdf");
    report = await buildReport(mupdf, items, oldIdx, newIdx, oldDoc, outDoc, {
      onProgress: (d, t) => progress("report", d, t, `리포트 ${d}/${t}`),
      old: opts.oldName || "구버전", new: opts.newName || "신버전", when: new Date().toLocaleString("ko-KR"),
      skipped: skipped.length, skippedAuthors: [...new Set(skipped.map((i) => i.props.title))],
      outPage: ins.map, added: ins.list.length, addedNotes: onUser.length,
    });
    freeObj(outDoc);
  }
  const summary = { placed, addedPages: ins.list.length, items: items.length, skipped: skipped.length, seconds: (Date.now() - t0) / 1000, counts: report ? report.counts : null };
  const json = items.map((it) => ({ uid: it.uid, kind: it.kind, type: it.atype, page: it.page, status: it.status, new_page: it.new_page,
    notes: it.notes, old: it.anchors.map((a) => a.T || ""), new: (it.results || []).map((r) => (r.s != null && r.status !== "notfound" ? newIdx.S.slice(r.s, r.e) : null)) }));
  freeObj(oldDoc); freeObj(newDoc);
  return { pdf, report: report ? report.html : null, summary, json };
}
