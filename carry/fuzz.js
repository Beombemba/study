// 유사 문자열 비교 (rapidfuzz의 ratio / partial_ratio_alignment / Indel.opcodes 대응)
// 비트 병렬 LCS (Hyyrö) — 긴 문자열도 빠르게

function buildPM(a) {
  const W = Math.max(1, Math.ceil(a.length / 32));
  const pm = new Map();
  for (let i = 0; i < a.length; i++) {
    const c = a.charCodeAt(i);
    let v = pm.get(c);
    if (!v) { v = new Uint32Array(W); pm.set(c, v); }
    v[i >>> 5] |= (1 << (i & 31)) >>> 0;
  }
  return { pm, W, m: a.length };
}

function popcount32(x) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

const ZERO = new Uint32Array(64);

// LCS 길이: P = buildPM(a), b 문자열의 [b0, b1) 구간
function lcsWithPM(P, b, b0 = 0, b1 = b.length) {
  const { pm, W, m } = P;
  if (m === 0 || b1 <= b0) return 0;
  const V = new Uint32Array(W).fill(0xffffffff);
  for (let j = b0; j < b1; j++) {
    const M = pm.get(b.charCodeAt(j));
    if (!M) continue;
    let carry = 0;
    for (let w = 0; w < W; w++) {
      const v = V[w];
      const u = (v & M[w]) >>> 0;
      const sum = v + u + carry;
      carry = sum > 0xffffffff ? 1 : 0;
      V[w] = ((sum >>> 0) | (v & ~M[w])) >>> 0;
    }
  }
  let zeros = 0;
  for (let w = 0; w < W; w++) {
    let v = V[w];
    const bits = Math.min(32, m - w * 32);
    if (bits < 32) v |= (0xffffffff << bits) >>> 0;
    zeros += 32 - popcount32(v >>> 0);
  }
  return zeros;
}

export function lcs(a, b) {
  if (a.length > b.length) [a, b] = [b, a];
  return lcsWithPM(buildPM(a), b);
}

export function ratio(a, b) {
  const t = a.length + b.length;
  if (t === 0) return 100;
  return (200 * lcs(a, b)) / t;
}

// s1(짧은 쪽)과 가장 비슷한 s2의 부분 구간
export function partialRatioAlignment(s1, s2, cutoff = 0) {
  let swapped = false;
  if (s1.length > s2.length) { [s1, s2] = [s2, s1]; swapped = true; }
  const m = s1.length, n = s2.length;
  if (m === 0) return null;
  const P = buildPM(s1);
  // 글자 개수 상한으로 가지치기
  const need = new Map();
  for (let i = 0; i < m; i++) { const c = s1.charCodeAt(i); need.set(c, (need.get(c) || 0) + 1); }
  const have = new Map();
  let common = 0;
  const add = (c, d) => {
    const n0 = need.get(c);
    if (n0 === undefined) return;
    const h = have.get(c) || 0;
    const before = Math.min(h, n0);
    const after = Math.min(h + d, n0);
    have.set(c, h + d);
    common += after - before;
  };
  let best = { score: -1, ds: 0, de: 0 };
  // 창: s2[lo, hi), 시작 i는 -(m-1) .. n-1, 길이 최대 m
  let lo = 0, hi = 0;
  for (let i = -(m - 1); i < n; i++) {
    const nlo = Math.max(0, i), nhi = Math.min(n, i + m);
    while (hi < nhi) { add(s2.charCodeAt(hi), 1); hi++; }
    while (lo < nlo) { add(s2.charCodeAt(lo), -1); lo++; }
    const len = nhi - nlo;
    if (len <= 0) continue;
    const ub = (200 * common) / (m + len);
    if (ub <= best.score || ub < cutoff) continue;
    const l = lcsWithPM(P, s2, nlo, nhi);
    const sc = (200 * l) / (m + len);
    if (sc > best.score) {
      best = { score: sc, ds: nlo, de: nhi };
      if (sc >= 100) break;
    }
  }
  if (best.score < cutoff || best.score < 0) return null;
  if (swapped) return { score: best.score, src_start: best.ds, src_end: best.de, dest_start: 0, dest_end: m };
  return { score: best.score, src_start: 0, src_end: m, dest_start: best.ds, dest_end: best.de };
}

// 편집 연산 (equal / delete / insert) — 배열 또는 문자열
export function opcodes(a, b) {
  const la = a.length, lb = b.length;
  const W = lb + 1;
  const dp = new Uint16Array((la + 1) * (lb + 1));
  for (let i = la - 1; i >= 0; i--) {
    for (let j = lb - 1; j >= 0; j--) {
      dp[i * W + j] = a[i] === b[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    }
  }
  const ops = [];
  const push = (tag, i1, i2, j1, j2) => {
    const last = ops[ops.length - 1];
    if (last && last[0] === tag && last[2] === i1 && last[4] === j1) { last[2] = i2; last[4] = j2; }
    else ops.push([tag, i1, i2, j1, j2]);
  };
  let i = 0, j = 0;
  while (i < la || j < lb) {
    if (i < la && j < lb && a[i] === b[j]) { push("equal", i, i + 1, j, j + 1); i++; j++; }
    else if (j < lb && (i >= la || dp[i * W + j + 1] >= dp[(i + 1) * W + j])) { push("insert", i, i, j, j + 1); j++; }
    else { push("delete", i, i + 1, j, j); i++; }
  }
  return ops;
}
