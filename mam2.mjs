// mam2.mjs — v2 woolly mammoth: a lit 3D-looking model built from thousands of shaded hair locks (key light upper-left,
// cool sky fill on the back, AO under the belly, rim light), domed skull, shoulder hump, long skirt of hair, big spiral
// tusks, wrinkled furry trunk. Kinds: woolly (adult), mom (slightly smaller, shorter tusks), baby (calf, ginger fluff,
// no tusks), columbian (short hair, huge tusks), frozen (inside ice). Bodies are cached sprites; legs, trunk and tusks
// are drawn live so the animal can walk, breathe and swing its trunk.
import { createCanvas, Path2D } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeMam2(K) {
  const { rgba, mix, shade, clamp, TAU, rng } = K;
  const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rad = (g, x, y, r0, r1, st, ox = 0, oy = 0) => { const q = g.createRadialGradient(x + ox, y + oy, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const smooth = P => { const p = new Path2D(), n = P.length; p.moveTo(...P[0]);
    for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    p.closePath(); return p; };
  const bez = (P0, P1, P2, P3, n = 30) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * v * P0[0] + 3 * v * v * u * P1[0] + 3 * v * u * u * P2[0] + u * u * u * P3[0], v * v * v * P0[1] + 3 * v * v * u * P1[1] + 3 * v * u * u * P2[1] + u * u * u * P3[1]]); } return o; };

  const PAL = {
    woolly: { d: '#2a170b', m: '#6a3c1c', l: '#a8703c', t: '#e2b47a', skin: '#2e2420', len: 1, fuzz: 0 },
    mom: { d: '#2e1a0d', m: '#74441f', l: '#b27a44', t: '#e8bc84', skin: '#2e2420', len: 0.95, fuzz: 0 },
    baby: { d: '#4a2a14', m: '#9a6234', l: '#d49a5c', t: '#f6d4a0', skin: '#3e302a', len: 0.55, fuzz: 1 },
    columbian: { d: '#2e2824', m: '#5e544c', l: '#8e8276', t: '#b8ac9e', skin: '#4a423c', len: 0.3, fuzz: 0 },
    frozen: { d: '#1e140c', m: '#4e3220', l: '#7e5a3e', t: '#a88a6a', skin: '#2a221e', len: 1, fuzz: 0 },
  };
  // body outlines (origin = feet, facing right); adult ≈ 590 tall at the skull dome
  const ADULT = [[-262, -246], [-296, -318], [-290, -392], [-236, -446], [-140, -486], [-30, -520], [52, -538], [118, -528], [160, -510], [188, -540], [228, -572], [276, -578], [314, -556], [338, -510], [344, -456], [334, -404], [306, -366], [266, -330], [222, -292], [170, -258], [80, -236], [-40, -232], [-160, -236]];
  const BABY = [[-250, -250], [-282, -320], [-272, -392], [-210, -438], [-110, -466], [-10, -480], [70, -484], [128, -496], [170, -548], [232, -580], [296, -572], [338, -530], [350, -466], [340, -408], [308, -366], [262, -330], [214, -296], [160, -262], [70, -240], [-40, -234], [-160, -238]];
  const SC = 2, SPR = new Map();

  /** one shaded hair lock: tapered wavy strand, gradient root → tip, highlight edge */
  function lock(g, x, y, ang, L, w, c0, c1, hi, seed) {
    const r = rng(seed), n = 7, ca = Math.cos(ang), sa = Math.sin(ang), px = -sa, py = ca, amp = L * (0.06 + r() * 0.08), ph = r() * TAU, fr = 1.2 + r() * 1.2;
    const C = []; for (let i = 0; i <= n; i++) { const u = i / n, wv = Math.sin(u * Math.PI * fr + ph) * amp * u; C.push([x + ca * L * u + px * wv, y + sa * L * u + py * wv]); }
    const Lp = [], Rp = []; for (let i = 0; i <= n; i++) { const u = i / n, ww = w * (u < 0.22 ? Math.pow(u / 0.22, 0.6) : Math.pow((1 - u) / 0.78, 0.75)) * 0.5 + 0.2; Lp.push([C[i][0] + px * ww, C[i][1] + py * ww]); Rp.push([C[i][0] - px * ww, C[i][1] - py * ww]); }
    g.beginPath(); g.moveTo(...Lp[0]); for (let i = 1; i <= n; i++) g.lineTo(...Lp[i]); for (let i = n; i >= 0; i--) g.lineTo(...Rp[i]); g.closePath();
    g.fillStyle = lin(g, x, y, C[n][0], C[n][1], [[0, rgba(c0, 0)], [0.18, c0], [0.6, mix(c0, c1, 0.6)], [1, c1]]); g.fill();
    if (hi > 0.05) { g.beginPath(); g.moveTo(...Lp[1]); for (let i = 2; i < n; i++) g.lineTo(Lp[i][0] * 0.6 + C[i][0] * 0.4, Lp[i][1] * 0.6 + C[i][1] * 0.4); g.strokeStyle = rgba('#fff2dc', 0.28 * hi); g.lineWidth = Math.max(0.6, w * 0.12); g.stroke(); }
  }
  /** cached body sprite (fur, head, eye, ear) for a kind */
  function body(kind) {
    if (SPR.has(kind)) return SPR.get(kind);
    const P = PAL[kind], baby = kind === 'baby', OX = 380, OY = 760, W = 820, H = 800;
    const cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const outline = baby ? ADULT.map(([x, y]) => [x * 0.86 + (x > 150 ? 22 : 0), y < -300 ? y * 1.0 - (x > 150 ? 14 : 0) : y]) : ADULT, path = smooth(outline), inside = (x, y) => g.isPointInPath(path, (x + OX) * SC, (y + OY) * SC);
    const r = rng(kind.length * 13 + 7), key = [-40, -700];
    const lightAt = (x, y) => { const v = clamp((y + 580) / 340); return clamp(0.15 + 0.85 * (1 - Math.hypot(x - key[0], (y - key[1]) * 1.2) / 820) - 0.35 * v); };
    // base volume (fills gaps between locks)
    g.fillStyle = rad(g, 20, -520, 20, 520, [[0, P.l], [0.35, P.m], [1, P.d]], -80, -60); g.fill(path);
    g.save(); g.clip(path); g.fillStyle = lin(g, 0, -560, 0, -220, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(10,4,0,.25)'], [1, 'rgba(10,4,0,.7)']]); g.fillRect(-400, -620, 800, 420); g.restore();
    // ear (small, furry) — behind the head fur
    const EX = baby ? 236 : 226, EY = baby ? -470 : -462;
    g.beginPath(); g.ellipse(EX, EY, baby ? 34 : 26, baby ? 42 : 34, -0.25, 0, TAU); g.fillStyle = rad(g, EX - 6, EY - 8, 2, 44, [[0, shade(P.m, -0.1)], [1, P.d]]); g.fill();
    // locks: sampled on a jittered grid, drawn bottom → top so upper hair hangs over lower hair
    const L0 = []; const step = baby ? 7 : 8;
    for (let y = -600; y < -200; y += step) for (let x = -320; x < 360; x += step) { const jx = x + (r() - 0.5) * step, jy = y + (r() - 0.5) * step; if (!inside(jx, jy)) continue; L0.push([jx, jy, r()]); }
    L0.sort((a, b) => b[1] - a[1]);
    const headX = baby ? 200 : 190;
    for (const [x, y, q] of L0) {
      const v = clamp((y + 580) / 340), onHead = x > headX && y < -330, face = x > (baby ? 300 : 296);
      let ang = Math.PI / 2 + 0.38 + (q - 0.5) * 0.5 - (1 - v) * 0.25; if (onHead) ang = Math.PI / 2 - 0.15 + (q - 0.5) * 0.6; if (x < -230) ang = Math.PI / 2 + 0.15 + (q - 0.5) * 0.4;
      let L = (22 + 70 * v * v + q * 18) * P.len; if (onHead) L *= face ? 0.35 : 0.6; if (baby) L = 14 + q * 14 + 20 * v;
      const lk = lightAt(x, y), w = (baby ? 7 : 9) + q * 6;
      const c0 = mix(P.d, P.m, clamp(lk * 1.1)), c1 = lk > 0.55 ? mix(P.l, P.t, (lk - 0.55) * 2.2) : mix(P.m, P.l, lk / 0.55);
      lock(g, x, y, ang, L, w, c0, shade(c1, (q - 0.5) * 0.15), lk, Math.floor(q * 1e6));
    }
    // skirt: long locks hanging from the belly line over the tops of the legs
    if (!baby && P.len > 0.5) for (let x = -270; x < 250; x += 5) { let yb = -230; for (let y = -220; y > -440; y -= 3) if (inside(x, y)) { yb = y; break; }
      const q = r(), nz = 0.55 + 0.45 * Math.sin(x * 0.04) * Math.sin(x * 0.013 + 2) + (q - 0.5) * 0.5, end = x > 200 || x < -240 ? 0.5 : 1;
      const L = (60 + 110 * clamp(nz)) * end * P.len, y0 = yb - 40 - r() * 50, lk = clamp(0.25 - (x + 300) / 2400);
      lock(g, x, y0, Math.PI / 2 + 0.22 + (r() - 0.5) * 0.25, L, 10 + r() * 6, mix(P.d, P.m, 0.35 + r() * 0.3), mix(P.m, P.l, 0.2 + lk + r() * 0.3), 0.3, Math.floor(r() * 1e6)); }
    // baby fluff halo
    if (P.fuzz) { g.lineCap = 'round'; for (let i = 0; i < 4200; i++) { const x = -300 + r() * 660, y = -600 + r() * 380; if (!inside(x, y) || inside(x, y - 9)) continue; const a = -Math.PI / 2 + (r() - 0.5) * 1.6, L = 6 + r() * 12;
      g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6 + 2, y + Math.sin(a) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.strokeStyle = rgba(mix(P.l, P.t, r()), 0.75); g.lineWidth = 1 + r(); g.stroke(); } }
    // global light: cool sky rim on the back, warm key on the dome + hump, AO under the belly, rump turns away
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = lin(g, 0, -600, 0, -440, [[0, 'rgba(200,225,255,.22)'], [1, 'rgba(200,225,255,0)']]); g.fillRect(-400, -640, 800, 220);
    g.fillStyle = rad(g, baby ? 250 : 250, baby ? -560 : -556, 5, 150, [[0, 'rgba(255,226,180,.28)'], [1, 'rgba(255,226,180,0)']]); g.fillRect(80, -720, 340, 320);
    g.fillStyle = rad(g, 40, -520, 5, 200, [[0, 'rgba(255,226,180,.18)'], [1, 'rgba(255,226,180,0)']]); g.fillRect(-200, -720, 460, 360);
    g.fillStyle = lin(g, 0, -420, 0, -60, [[0, 'rgba(8,3,0,0)'], [0.45, 'rgba(8,3,0,.22)'], [1, 'rgba(8,3,0,.55)']]); g.fillRect(-400, -440, 800, 400);
    g.fillStyle = lin(g, -330, 0, -60, 0, [[0, 'rgba(8,3,0,.42)'], [1, 'rgba(8,3,0,0)']]); g.fillRect(-400, -700, 340, 700);
    g.fillStyle = lin(g, 300, 0, 380, 0, [[0, 'rgba(8,3,0,0)'], [1, 'rgba(8,3,0,.3)']]); g.fillRect(300, -700, 100, 500);
    g.restore();
    // face: eye with a wet highlight under a shaggy brow, a few lashes
    const ex = baby ? 300 : 292, ey = baby ? -478 : -470;
    g.beginPath(); g.ellipse(ex + 2, ey + 3, baby ? 17 : 13, baby ? 14 : 10, -0.15, 0, TAU); g.fillStyle = 'rgba(10,4,0,.55)'; g.fill();
    g.beginPath(); g.ellipse(ex, ey, baby ? 12 : 9, baby ? 11 : 8, -0.15, 0, TAU); g.fillStyle = rad(g, ex, ey, 1, 12, [[0, '#5a3a1e'], [0.5, '#1a0c04'], [1, '#080302']]); g.fill();
    g.beginPath(); g.arc(ex - 3, ey - 3, baby ? 4 : 3, 0, TAU); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); g.beginPath(); g.arc(ex + 4, ey + 3, 1.4, 0, TAU); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill();
    for (let k = 0; k < 18; k++) { const bx = ex - 20 + r() * 34; lock(g, bx, ey - 26 + r() * 8, Math.PI / 2 - 0.5 + r() * 0.4, 18 + r() * 12, 5, mix(P.d, P.m, 0.4), mix(P.m, P.l, 0.6), 0.6, k * 31 + 5); }
    const res = { cv, OX, OY, W, H, path }; SPR.set(kind, res); return res;
  }
  /** cached leg sprite: a column of shaggy hair with a big round foot and toenails */
  const LEG = new Map();
  function legSprite(kind, far) { const k = kind + far; if (LEG.has(k)) return LEG.get(k);
    const P = PAL[kind], baby = kind === 'baby', Lh = baby ? 270 : 290, w = baby ? 80 : 96, OX = 140, OY = 40, W = 280, H = Lh + 80;
    const cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY); const r = rng(k.length * 17 + (far ? 3 : 0));
    const dk = far ? -0.3 : 0, col = c => shade(c, dk), w1 = w * 0.88;
    g.beginPath(); g.moveTo(-w / 2, -30); g.quadraticCurveTo(0, -46, w / 2, -30); g.lineTo(w / 2, 0); g.lineTo(-w / 2, 0); g.closePath(); g.fillStyle = col(P.m); g.fill();
    g.beginPath(); g.moveTo(-w / 2, 0); g.bezierCurveTo(-w / 2 - 6, Lh * 0.4, -w1 / 2, Lh * 0.75, -w1 / 2, Lh - 14); g.quadraticCurveTo(0, Lh + 2, w1 / 2, Lh - 14); g.bezierCurveTo(w1 / 2, Lh * 0.75, w / 2 + 6, Lh * 0.4, w / 2, 0); g.closePath();
    g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, col(P.m)], [0.3, col(P.l)], [0.75, col(P.d)], [1, col(shade(P.d, -0.3))]]); g.fill();
    const N = []; for (let i = 0; i < (baby ? 160 : 230); i++) N.push([(r() - 0.5) * w, -10 + r() * Lh * 0.82, r()]); N.sort((a, b) => b[1] - a[1]);
    for (const [x, y, q] of N) { const lk = clamp(0.65 - (x + w / 2) / w * 0.6 - y / Lh * 0.3); const L = (baby ? 18 : 30) + q * (baby ? 18 : 34) * P.len + 10;
      lock(g, x, y, Math.PI / 2 + (q - 0.5) * 0.4, L * (P.len < 0.5 ? 0.5 : 1), 8 + q * 4, col(mix(P.d, P.m, lk)), col(mix(P.m, P.l, lk)), far ? 0 : lk * 0.7, Math.floor(q * 1e6)); }
    g.beginPath(); g.ellipse(0, Lh - 8, w1 / 2 + 8, 13, 0, 0, TAU); g.fillStyle = lin(g, 0, Lh - 20, 0, Lh + 6, [[0, col('#4a3c32')], [1, col('#1a120c')]]); g.fill();
    for (let j = -1; j <= 1; j++) { g.beginPath(); g.ellipse(j * w1 * 0.28, Lh - 3, 9, 6, 0, 0, TAU); g.fillStyle = far ? '#6a6050' : lin(g, 0, Lh - 9, 0, Lh + 3, [[0, '#f4ead4'], [1, '#a89a80']]); g.fill(); }
    const res = { cv, OX, OY, W, H, Lh }; LEG.set(k, res); return res; }
  /** spiral tusk: emerges down/forward, sweeps out and curls up and back; ivory with growth rings and a specular streak */
  function tusk(g, root, k, far, sway) {
    const [x, y] = root; const pts = bez([x, y], [x + 70 * k, y + 150 * k], [x + 270 * k, y + 140 * k + sway], [x + 250 * k, y - 40 * k + sway], 36);
    const e = pts[pts.length - 1], q = pts[pts.length - 2]; pts.push([e[0] - 6 * k, e[1] - 18 * k]);
    const n = pts.length, Lp = [], Rp = [], w0 = 42 * k, w1 = 13 * k;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * Math.pow(i / (n - 1), 0.85)) / 2; Lp.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); Rp.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
    const path = () => { g.beginPath(); g.moveTo(...Lp[0]); Lp.forEach(p => g.lineTo(...p)); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rp[i]); g.closePath(); };
    path(); g.fillStyle = far ? '#8a7a5e' : '#d8c8a4'; g.fill();
    if (!far) { g.save(); path(); g.clip();
      // cylindrical shading: draw the lit side and the shadow side as strokes along the centreline
      const line = (off, col, wd) => { g.beginPath(); pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * Math.pow(i / (n - 1), 0.85)) / 2; const X = p[0] - dy / d * w * off, Y = p[1] + dx / d * w * off; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.stroke(); };
      line(0.85, 'rgba(120,96,60,.7)', 16 * k); line(0.55, 'rgba(160,136,96,.35)', 10 * k); line(-0.45, 'rgba(255,252,240,.9)', 12 * k); line(-0.62, 'rgba(255,255,255,.85)', 3.5 * k);
      g.strokeStyle = 'rgba(110,88,56,.28)'; g.lineWidth = 1.4; for (let i = 3; i < n - 4; i += 2) { const p = pts[i]; g.beginPath(); g.moveTo(...Lp[i]); g.quadraticCurveTo(p[0] + 3, p[1] + 3, ...Rp[i]); g.stroke(); }
      g.fillStyle = lin(g, x, y, x + 40 * k, y + 80 * k, [[0, 'rgba(40,24,10,.75)'], [1, 'rgba(40,24,10,0)']]); g.fillRect(x - 60 * k, y - 30 * k, 140 * k, 140 * k);   // where it leaves the fur
      g.restore(); }
    else { g.save(); path(); g.clip(); g.fillStyle = 'rgba(20,14,8,.25)'; g.fillRect(x - 100, y - 200, 600 * k, 500 * k); g.restore(); }
  }
  /** trunk: thick wrinkled tube with hair at the root, gentle swing; up ∈ [0,1] lifts it */
  function trunk(g, P, t, o, baby) {
    const sw = Math.sin(t * 1.2 + (o.seed ?? 0)) * (o.trunkUp ? 0.3 : 1), up = o.trunkUp ?? 0;
    const b0 = baby ? [296, -450] : [300, -450], len = baby ? 230 : 300;
    const pts = bez(b0, [b0[0] + 52, b0[1] + 60], [b0[0] + 34 + sw * 14 + up * 150, b0[1] + len * 0.72 - up * 300], [b0[0] + 52 + sw * 24 + up * 170, b0[1] + len - up * 360], 34);
    const e = pts[pts.length - 1], q0 = pts[pts.length - 3]; const dx = e[0] - q0[0], dy = e[1] - q0[1], dd = Math.hypot(dx, dy) || 1;
    for (let k = 1; k <= 4; k++) { const a = Math.atan2(dy, dx) - k * 0.42; pts.push([pts[pts.length - 1][0] + Math.cos(a) * 7, pts[pts.length - 1][1] + Math.sin(a) * 7]); }   // curled tip
    const n = pts.length, w0 = baby ? 86 : 104, w1 = baby ? 26 : 32, Lp = [], Rp = [], WD = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], ddx = b[0] - a[0], ddy = b[1] - a[1], d = Math.hypot(ddx, ddy) || 1, u = i / (n - 1), w = (w1 + (w0 - w1) * Math.pow(1 - u, 1.4)) / 2; WD.push(w); Lp.push([pts[i][0] - ddy / d * w, pts[i][1] + ddx / d * w]); Rp.push([pts[i][0] + ddy / d * w, pts[i][1] - ddx / d * w]); }
    const path = () => { g.beginPath(); g.moveTo(...Lp[0]); Lp.forEach(p => g.lineTo(...p)); const E2 = pts[n - 1], a2 = Math.atan2(E2[1] - pts[n - 2][1], E2[0] - pts[n - 2][0]); g.arc(E2[0], E2[1], WD[n - 1], a2 + Math.PI / 2, a2 - Math.PI / 2, true); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rp[i]); g.closePath(); };
    const sk = mix(P.m, P.skin, 0.15);
    path(); g.fillStyle = lin(g, b0[0] - 40, 0, b0[0] + 90, 0, [[0, shade(sk, 0.25)], [0.4, sk], [0.8, shade(sk, -0.35)], [1, shade(sk, -0.5)]]); g.fill();
    g.save(); path(); g.clip();
    g.strokeStyle = 'rgba(20,8,0,.30)'; g.lineWidth = 2; for (let i = 8; i < n - 5; i += 1) { const p = pts[i]; g.beginPath(); g.moveTo(...Lp[i]); g.quadraticCurveTo(p[0] + 4, p[1] + 6, ...Rp[i]); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,200,.12)'; g.lineWidth = 1.2; for (let i = 8; i < n - 5; i += 1) { const p = pts[i]; g.beginPath(); g.moveTo(Lp[i][0] + 1, Lp[i][1] - 2); g.quadraticCurveTo(p[0] + 3, p[1] + 3, p[0], p[1] - 1); g.stroke(); }
    g.beginPath(); pts.forEach((p, i) => { const X = p[0] * 0.55 + Lp[i][0] * 0.45, Y = p[1] * 0.55 + Lp[i][1] * 0.45; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.strokeStyle = 'rgba(255,225,190,.16)'; g.lineWidth = 8; g.stroke();
    g.fillStyle = lin(g, 0, b0[1], 0, b0[1] + 170, [[0, 'rgba(10,4,0,.55)'], [1, 'rgba(10,4,0,0)']]); g.fillRect(b0[0] - 80, b0[1] - 20, 220, 200); g.restore();
    const r = rng(11); for (let k = 0; k < 150; k++) { const i = Math.floor(Math.pow(r(), 1.5) * (n - 8)), p = pts[i], side = r() - 0.5; lock(g, p[0] + side * WD[i] * 1.6, p[1] - 6, Math.PI / 2 + 0.2 + (r() - 0.5) * 0.5, (14 + r() * 26) * (1 - i / n) * P.len + 6, 7, mix(P.d, P.m, 0.5), mix(P.m, P.l, 0.2 + r() * 0.6), 0.3, k * 7 + 3); }
  }
  /** draw a mammoth. o: { kind, s, walk (cycles/s), seed, tusks:false, flip, trunkUp, shadow:false, breathe:false } */
  function mammoth(ctx, t, o = {}) {
    const kind = o.kind ?? 'woolly', baby = kind === 'baby', P = PAL[kind], sp = body(kind), s = o.s ?? 1;
    ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const ph = (o.walk ?? 0) * t * TAU + (o.seed ?? 0), wk = o.walk ? 1 : 0, bob = wk ? -Math.abs(Math.sin(ph)) * 7 : Math.sin(t * 1.1 + (o.seed ?? 0)) * 1.5;
    if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(14px)'; ctx.beginPath(); ctx.ellipse(10, 2, 340, 30, 0, 0, TAU); ctx.fillStyle = 'rgba(8,6,16,.42)'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.filter = 'blur(5px)'; ctx.beginPath(); ctx.ellipse(10, 0, 280, 12, 0, 0, TAU); ctx.fillStyle = 'rgba(8,6,16,.35)'; ctx.fill(); ctx.restore(); }
    const legs = baby ? [[-150, 0, true], [150, Math.PI, true], [-110, Math.PI, false], [116, 0, false]] : [[-170, 0, true], [150, Math.PI, true], [-130, Math.PI, false], [112, 0, false]];
    for (const [x, p0, far] of legs) { const L = legSprite(kind, far); ctx.save(); ctx.translate(x + (far ? 26 : 0), -L.Lh - 2 + bob * 0.4 - (far ? 6 : 0)); ctx.rotate(wk ? Math.sin(ph + p0) * 0.3 : 0); ctx.drawImage(L.cv, -L.OX, -L.OY, L.W, L.H); ctx.restore(); }
    ctx.save(); ctx.translate(0, bob); const br = 1 + Math.sin(t * 1.6 + (o.seed ?? 0)) * (o.breathe === false ? 0 : 0.006); ctx.translate(0, -230); ctx.scale(1, br); ctx.translate(0, 230);
    const tk = kind === 'columbian' ? 1.35 : kind === 'mom' ? 0.78 : kind === 'frozen' ? 1 : 1.05, sway = Math.sin(t * 1.2 + (o.seed ?? 0)) * 2;
    if (o.tusks !== false && !baby) tusk(ctx, [296, -398], tk * 0.8, true, sway);
    trunk(ctx, P, t, o, baby);
    ctx.drawImage(sp.cv, -sp.OX, -sp.OY, sp.W, sp.H);
    if (o.tusks !== false && !baby) tusk(ctx, [318, -372], tk, false, sway);
    ctx.restore(); ctx.restore();
  }

  /** realistic ice block sprite: bevelled edges, Fresnel rim, depth fog, a mammoth refracted inside, fracture planes, bubbles, frosty top */
  const ICE = new Map();
  function iceSprite(kind, w, h) { const key = kind + w + h; if (ICE.has(key)) return ICE.get(key);
    const d = Math.round(w * 0.15), PAD = 40, CW = w + d + PAD * 2, CH = h + d + PAD * 2, cv = createCanvas(CW * SC, CH * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(PAD, PAD + d);
    const r = rng(w * 7 + h), bv = Math.min(18, w * 0.05);
    const wob = (k, a) => Math.sin(k * 0.05 + a) * 3 + Math.sin(k * 0.13 + a * 2) * 1.5;
    const frontP = () => { g.beginPath(); g.moveTo(bv, wob(0, 1)); for (let x = 0; x <= w - 2 * bv; x += 12) g.lineTo(bv + x, wob(x, 1)); g.quadraticCurveTo(w, 0, w, bv); g.lineTo(w, h - bv); g.quadraticCurveTo(w, h, w - bv, h); g.lineTo(bv, h); g.quadraticCurveTo(0, h, 0, h - bv); g.lineTo(0, bv); g.quadraticCurveTo(0, 0, bv, wob(0, 1)); g.closePath(); };
    const sideP = () => { g.beginPath(); g.moveTo(w, bv); g.quadraticCurveTo(w + 2, -2, w + bv * 0.6, -bv * 0.6); g.lineTo(w + d - bv * 0.4, -d + bv * 0.4); g.quadraticCurveTo(w + d, -d + bv, w + d, -d + bv * 1.6); g.lineTo(w + d, h - d - bv); g.quadraticCurveTo(w + d, h - d, w + d - bv, h - d + bv * 0.4); g.lineTo(w - bv * 0.2, h); g.lineTo(w, h - bv); g.closePath(); };
    const topP = () => { g.beginPath(); g.moveTo(bv, wob(0, 1)); g.lineTo(d + bv, -d + wob(0, 3)); for (let x = 0; x <= w - 2 * bv; x += 12) g.lineTo(d + bv + x, -d + wob(x, 3)); g.quadraticCurveTo(w + d, -d, w + d - bv * 0.4, -d + bv * 0.4); g.lineTo(w + bv * 0.6, -bv * 0.6); g.quadraticCurveTo(w, 0, w - bv, wob(w, 1)); g.closePath(); };
    // ONE monolithic block: the three faces are painted, then the seams are melted together with a soft blur pass, no outlines
    const atop = fn => { g.save(); g.globalCompositeOperation = 'source-atop'; fn(); g.restore(); };
    frontP(); g.fillStyle = rad(g, w * 0.5, h * 0.55, 10, Math.max(w, h) * 0.75, [[0, 'rgba(36,110,168,.97)'], [0.6, 'rgba(70,160,212,.95)'], [1, 'rgba(140,208,242,.95)']]); g.fill();
    sideP(); g.fillStyle = lin(g, w, 0, w + d, 0, [[0, 'rgba(60,140,196,.96)'], [0.5, 'rgba(34,104,166,.97)'], [1, 'rgba(20,74,134,.98)']]); g.fill();
    topP(); g.fillStyle = lin(g, 0, -d, 0, 0, [[0, 'rgba(205,236,252,.97)'], [0.6, 'rgba(150,210,242,.96)'], [1, 'rgba(110,186,232,.96)']]); g.fill();
    // fill the hairline gaps between the faces, then melt the seams (blurred copy drawn over itself)
    { const cp = createCanvas(cv.width, cv.height), cg = cp.getContext('2d'); cg.drawImage(cv, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.filter = `blur(${2 * SC}px)`; g.drawImage(cp, 0, 0); g.restore();
      const cp2 = createCanvas(cv.width, cv.height); cp2.getContext('2d').drawImage(cv, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.7; g.filter = `blur(${7 * SC}px)`; g.drawImage(cp2, 0, 0); g.restore(); }
    // inner structure that runs through ALL faces (so it reads as one solid piece): side bands, frost on top
    atop(() => { for (let k = 0; k < 6; k++) { const y0 = r() * h; g.beginPath(); g.moveTo(w - 30, y0 + 10); g.lineTo(w + d, y0 - d + (r() - 0.5) * 40); g.strokeStyle = 'rgba(200,240,255,.16)'; g.lineWidth = 2 + r() * 4; g.filter = 'blur(2px)'; g.stroke(); g.filter = 'none'; } });
    atop(() => { for (let i = 0; i < 160; i++) { const u = r(), v = Math.pow(r(), 0.6); g.beginPath(); g.arc(u * w + v * d, -v * d + 4, 0.8 + r() * 2.5, 0, TAU); g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`; g.fill(); } });
    // the mammoth inside the front: refracted, tinted, fogged by depth
    g.save(); frontP(); g.clip();
    if (kind !== 'empty') { const mk = kind === 'baby' ? 'baby' : 'frozen'; const sc = Math.min(w / 780, h / 650) * (kind === 'baby' ? 0.98 : 1.02);
      const tmp = createCanvas(w * SC, h * SC), tg = tmp.getContext('2d'); tg.scale(SC, SC); tg.translate(w / 2 - 34 * sc, h - 10);
      mammoth(tg, 0.7, { kind: mk, s: sc, shadow: false, breathe: false });
      tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = 'rgba(40,130,190,.5)'; tg.fillRect(0, 0, tmp.width, tmp.height);
      g.save(); g.filter = 'blur(1.6px)'; g.globalAlpha = 0.9; g.drawImage(tmp, 0, 0, w, h); g.restore();
      g.save(); g.globalAlpha = 0.18; g.drawImage(tmp, 5, -3, w, h); g.restore(); }
    g.fillStyle = rad(g, w * 0.48, h * 0.5, Math.min(w, h) * 0.2, Math.max(w, h) * 0.78, [[0, 'rgba(120,200,240,.06)'], [0.7, 'rgba(150,215,245,.2)'], [1, 'rgba(215,242,255,.42)']]); g.fillRect(0, 0, w, h);
    g.fillStyle = lin(g, 0, 0, 0, h, [[0, 'rgba(225,246,255,.22)'], [0.18, 'rgba(235,250,255,.04)'], [0.85, 'rgba(10,60,120,.06)'], [1, 'rgba(10,50,110,.3)']]); g.fillRect(0, 0, w, h);
    g.restore();
    // cloudy frozen patches, fracture sheets, hairline cracks and bubbles: everywhere, crossing the edges between faces
    atop(() => { g.filter = 'blur(14px)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * (w + d), r() * (h + d) - d, 30 + r() * 80, 14 + r() * 40, r() * 3, 0, TAU); g.fillStyle = `rgba(235,250,255,${0.1 + r() * 0.15})`; g.fill(); } g.filter = 'none'; });
    atop(() => { for (let c = 0; c < 5; c++) { const x0 = r() * (w + d * 0.6), y0 = r() * h - d * 0.4, a = r() * TAU, L = 60 + r() * 150; const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, x2 = x1 + (r() - 0.5) * 60, y2 = y1 + 30 + r() * 30;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x0 + (r() - 0.5) * 30, y0 + 20 + r() * 20); g.closePath(); g.fillStyle = 'rgba(230,250,255,.09)'; g.fill();
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.save(); g.filter = 'blur(3px)'; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 4; g.stroke(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.1; g.stroke(); }
      g.lineCap = 'round'; for (let c = 0; c < 8; c++) { let x = r() * (w + d), y = r() * h - d * 0.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 50; g.lineTo(x, y); } g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 1; g.stroke(); }
      for (let sI = 0; sI < 6; sI++) { const bx0 = r() * (w + d * 0.5), by0 = h * (0.3 + r() * 0.7) - d * 0.3; for (let k = 0; k < 10; k++) { const bx = bx0 + Math.sin(k * 0.9 + sI) * 6, by = by0 - k * (8 + r() * 10), br = 1.2 + r() * 3.2 * (1 - k / 14);
        g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fillStyle = 'rgba(220,245,255,.16)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.stroke(); g.beginPath(); g.arc(bx - br * 0.35, by - br * 0.35, br * 0.3, 0, TAU); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); } } });
    // soft inner glow along the whole silhouette (frosted skin) instead of an outline: the shape's own alpha, blurred, kept inside
    { const m = createCanvas(cv.width, cv.height), mg = m.getContext('2d'); mg.drawImage(cv, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = '#000'; mg.fillRect(0, 0, m.width, m.height);
      const inv = createCanvas(cv.width, cv.height), ig = inv.getContext('2d'); ig.fillStyle = '#dff4ff'; ig.fillRect(0, 0, inv.width, inv.height); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(m, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.5; g.filter = `blur(${9 * SC}px)`; g.drawImage(inv, 0, 0); g.restore(); }
    // speculars: broad soft band + one streak on the front, a soft sheen where the top meets the front (no hard line)
    atop(() => { g.globalCompositeOperation = 'lighter';
      g.beginPath(); g.moveTo(w * 0.06, 0); g.lineTo(w * 0.24, 0); g.lineTo(w * 0.02, h * 0.62); g.lineTo(0, h * 0.5); g.closePath(); g.fillStyle = lin(g, 0, 0, w * 0.25, h * 0.4, [[0, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,.02)']]); g.fill();
      g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.33, 0); g.lineTo(w * 0.12, h * 0.75); g.lineTo(w * 0.1, h * 0.75); g.closePath(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill();
      g.filter = 'blur(6px)'; g.beginPath(); g.moveTo(bv, 2); g.lineTo(w - bv, 2); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 8; g.stroke();
      g.beginPath(); g.moveTo(w - 2, bv); g.lineTo(w - 2, h - bv); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 8; g.stroke(); g.filter = 'none'; });
    atop(() => { g.fillStyle = lin(g, 0, h - 26, 0, h, [[0, 'rgba(0,30,70,0)'], [1, 'rgba(0,30,70,.4)']]); g.fillRect(-10, h - 26, w + d + 20, 30); });
    const res = { cv, CW, CH, PAD, d }; ICE.set(key, res); return res; }
  return { mammoth, body, PAL, iceSprite, lock, bez, smooth };
}
