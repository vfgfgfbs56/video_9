// mam.mjs — the characters of "¿Quién robó los mamuts?", drawn from code with volume (key light upper-left, AO, rim light):
// woolly mammoths (adult / medium / baby, walking, frozen inside ice blocks, empty mammoth-shaped holes), Columbian
// mammoths, a fossil skeleton, the Yakut horse, the tiny lost penguin, and the thief (USA silhouette head, same family as
// the previous episode's thief: glossy black head, striped shirt, boots — now with hood, scarf and goggles, shivering).
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '../engine/node_modules/@napi-rs/canvas/index.js';
import { C } from './lib.mjs';
import { makeArt3 } from './art3.mjs';
import { makeMam2 } from './mam2.mjs';
import { makeMam3 } from './mam3.mjs';
import { makeElephant } from './elephant.mjs';
const USA = JSON.parse(readFileSync(new URL('./usa_outline.json', import.meta.url), 'utf8'));   // contiguous USA, centred, height 1

export function makeMam(K, A) {
  const { rr, circ, ell, rgba, mix, shade, clamp, TAU, rng, ease, text, slab, stroke } = K;
  const E = A.E, soft = A.soft;
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops, ox = 0, oy = 0) => { const g = ctx.createRadialGradient(x + ox, y + oy, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const shadowE = (ctx, x, y, w, h = 14, a = 0.4) => { ctx.save(); ctx.filter = `blur(${Math.max(4, h * 0.6)}px)`; ell(ctx, x, y, w, h); ctx.fillStyle = `rgba(8,10,24,${a})`; ctx.fill(); ctx.restore(); };
  const talkOf = (S, t, key) => (S?.talkAt ? S.talkAt(t, key) : 0);
  const speakingOf = (S, t, key) => { let sp = 0; if (S?.talkAt) for (let k = 0; k < 8; k++) sp = Math.max(sp, S.talkAt(t - k * 0.08, key) > 0.03 ? 1 - k / 10 : 0); return sp; };
  const nameTag = (ctx, nm, y, a = 1) => { if (a <= 0.02) return; ctx.save(); ctx.globalAlpha *= a; const w = K.measure(ctx, nm, 30) + 34; slab(ctx, () => rr(ctx, -w / 2, y - 22, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2, y - 22, w, 44] }); text(ctx, nm, 0, y + 1, { size: 30, color: C.navy, ow: 0, shadow: 0 }); ctx.restore(); };
  /** smooth closed path (Catmull-Rom → Bézier) */
  const smooth = (P, path = null) => { const p = path ?? new Path2D(); const n = P.length; p.moveTo(...P[0]);
    for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    p.closePath(); return p; };
  const smoothCtx = (ctx, P) => { const n = P.length; ctx.beginPath(); ctx.moveTo(...P[0]);
    for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); } ctx.closePath(); };
  /** tapered tube along sampled points (w0 → w1), cylindrical shading across */
  function tube(ctx, pts, w0, w1, cols, o = {}) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      L.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); R.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
    const path = () => { ctx.beginPath(); L.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); const e = pts[n - 1], q = pts[n - 2]; const ang = Math.atan2(e[1] - q[1], e[0] - q[0]); ctx.arc(e[0], e[1], w1 / 2, ang + Math.PI / 2, ang - Math.PI / 2, true); for (let i = n - 1; i >= 0; i--) ctx.lineTo(...R[i]); ctx.closePath(); };
    path(); const m = pts[Math.floor(n / 2)], [c0, c1, c2] = cols; ctx.fillStyle = lin(ctx, m[0] - w0 * 0.5, m[1] - w0 * 0.5, m[0] + w0 * 0.5, m[1] + w0 * 0.5, [[0, c0], [0.45, c1], [1, c2]]); ctx.fill();
    if (o.edge) { ctx.strokeStyle = o.edge; ctx.lineWidth = o.edgeW ?? 2; ctx.stroke(); }
    return { L, R, path };
  }
  const bez = (P0, P1, P2, P3, n = 28) => { const out = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([v * v * v * P0[0] + 3 * v * v * u * P1[0] + 3 * v * u * u * P2[0] + u * u * u * P3[0], v * v * v * P0[1] + 3 * v * v * u * P1[1] + 3 * v * u * u * P2[1] + u * u * u * P3[1]]); } return out; };

  // ======================================================================= WOOLLY MAMMOTH
  // origin = feet (ground), facing right. Adult: shoulder hump ≈ 480, head dome ≈ 530 px tall at s = 1.
  const PALS = {
    woolly: { fur: '#6b3f22', furL: '#b27a46', furD: '#2e1a0e', tip: '#d6a46a', skin: '#3a2a22', n: 5200, skirt: 1 },
    baby: { fur: '#8a5a34', furL: '#cf9a62', furD: '#4a2c18', tip: '#ecc08a', skin: '#4a3428', n: 4200, skirt: 0.7 },
    columbian: { fur: '#6e625a', furL: '#a2968a', furD: '#3a322e', tip: '#b8aca0', skin: '#5e544e', n: 900, skirt: 0 },
    frozen: { fur: '#5a3a28', furL: '#9a7050', furD: '#2a1a10', tip: '#c49a70', skin: '#3a2a22', n: 4200, skirt: 0.9 },
  };
  const BODY = [[-292, -298], [-276, -372], [-182, -428], [-46, -452], [64, -480], [146, -466], [190, -512], [238, -534], [290, -510], [320, -452], [326, -392], [306, -344], [270, -304], [222, -268], [168, -232], [40, -214], [-100, -214], [-222, -230], [-286, -258]];
  const BABYBODY = [[-282, -290], [-266, -360], [-176, -414], [-40, -440], [60, -458], [140, -456], [174, -520], [236, -552], [300, -526], [334, -460], [336, -392], [310, -340], [272, -300], [222, -262], [168, -228], [40, -212], [-100, -212], [-218, -226], [-278, -252]];
  const SPR = new Map(); const SC = 2;   // sprites cached at 2× (crisp in 4K)
  const M2 = makeMam2(K); const M3 = makeMam3(K, M2); const { elephant } = makeElephant(K, M2); const bodySprite = k => M2.body(k);
  function bodySpriteOld(kind) {
    if (SPR.has(kind)) return SPR.get(kind);
    const P = PALS[kind], baby = kind === 'baby', OX = 360, OY = 600, W = 760, H = 640;
    const cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const body = smooth(baby ? BABYBODY : BODY); const r = rng(kind.length * 7 + 3);
    // shaggy skirt: irregular long locks of thin hairs hanging below the belly, over the upper legs
    if (P.skirt > 0) { g.lineCap = 'round';
      for (let x = -286; x < 236; x += 2 + r() * 3) { let yb = -214; for (let y = -200; y > -430; y -= 3) if (g.isPointInPath(body, (x + OX) * SC, (y + OY) * SC)) { yb = y; break; }
        const nz = 0.55 + 0.45 * Math.sin(x * 0.045) * Math.sin(x * 0.017 + 1.3) + (r() - 0.5) * 0.6; const end = Math.abs(x) > 240 ? 0.55 : 1;
        const len = (36 + 100 * clamp(nz)) * P.skirt * end, y0 = yb - 30 - r() * 70, sw = (r() - 0.5) * 30 - 8; const k2 = r();
        const nS = 3 + Math.floor(r() * 3);
        for (let j = 0; j < nS; j++) { const ox = (r() - 0.5) * 8, l2 = len * (0.7 + r() * 0.35); g.beginPath(); g.moveTo(x + ox, y0); g.bezierCurveTo(x + ox + sw * 0.2, y0 + l2 * 0.35, x + ox - sw * 0.5, y0 + l2 * 0.7, x + ox * 0.5 + sw, y0 + l2);
          g.strokeStyle = rgba(mix(P.furD, P.fur, 0.2 + k2 * 0.6 + (r() - 0.5) * 0.3), 0.55 + r() * 0.35); g.lineWidth = 0.9 + r() * 1.2; g.stroke(); }
        if (r() < 0.45) { g.beginPath(); g.moveTo(x + sw * 0.4, y0 + len * 0.55); g.quadraticCurveTo(x - sw * 0.2, y0 + len * 0.8, x + sw, y0 + len); g.strokeStyle = rgba(P.tip, 0.35); g.lineWidth = 1; g.stroke(); } } }
    // base volume
    g.fillStyle = rad(g, -20, -420, 20, 430, [[0, P.furL], [0.45, P.fur], [1, P.furD]], -60, -40); g.fill(body);
    g.save(); g.clip(body);
    g.fillStyle = lin(g, 0, -540, 0, -200, [[0, 'rgba(255,230,190,.10)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(10,5,0,.45)']]); g.fillRect(-340, -560, 700, 380);   // AO under the belly
    g.fillStyle = rad(g, 250, -470, 5, 120, [[0, 'rgba(255,220,170,.18)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(120, -600, 260, 260);   // lit forehead
    // head mass: neck crease shadow, lit dome, darker face toward the front
    g.fillStyle = rad(g, 150, -380, 10, 130, [[0, 'rgba(10,4,0,.45)'], [1, 'rgba(10,4,0,0)']]); g.fillRect(20, -540, 260, 330);
    g.fillStyle = rad(g, baby ? 236 : 226, baby ? -516 : -500, 8, baby ? 120 : 105, [[0, rgba(P.tip, 0.55)], [0.5, rgba(P.furL, 0.25)], [1, 'rgba(0,0,0,0)']]); g.fillRect(100, -640, 280, 300);
    g.fillStyle = lin(g, 250, 0, 340, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(15,6,0,.35)']]); g.fillRect(250, -560, 100, 300);
    g.fillStyle = rad(g, -60, -330, 30, 260, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.25)']]); g.fillRect(-340, -560, 700, 380);
    // ear first (the fur grows over it)
    const ex = baby ? 262 : 258, ey = baby ? -452 : -440;
    g.beginPath(); g.ellipse(ex - 78, ey + 10, baby ? 26 : 22, baby ? 34 : 28, -0.3, 0, TAU); g.fillStyle = rad(g, ex - 84, ey, 2, 36, [[0, shade(P.fur, -0.1)], [1, P.furD]]); g.fill();
    // fur: a soft blurred under-layer for depth, then many thin hairs grouped in locks (wavy, longer and darker toward the belly)
    const col0 = kind === 'columbian';
    const hairPass = (count, blur, wMul, aMul) => { g.save(); if (blur) g.filter = `blur(${blur}px)`; g.lineCap = 'round';
      for (let i = 0; i < count; i++) { const x = -300 + r() * 640, y = -560 + r() * 360; if (!g.isPointInPath(body, (x + OX) * SC, (y + OY) * SC)) continue;
        const top = clamp((-y - 210) / 330), lightK = clamp(1 - Math.hypot(x + 30, y + 470) / 560);
        const len = col0 ? 5 + r() * 7 : 14 + r() * 22 + (1 - top) * 34;
        const head = x > 170 && y < -330; const ang = head ? Math.PI / 2 + 0.3 + (r() - 0.5) * 0.5 : Math.PI / 2 + (x < 160 ? 0.3 : -0.1) + (r() - 0.5) * 0.4;
        const k = clamp(0.18 + lightK * 0.78 + (r() - 0.5) * 0.34); const base = k > 0.72 ? mix(P.furL, P.tip, (k - 0.72) * 3.5) : k > 0.38 ? mix(P.fur, P.furL, (k - 0.38) / 0.34) : mix(P.furD, P.fur, k / 0.38);
        const ex2 = x + Math.cos(ang) * len, ey2 = y + Math.sin(ang) * len, wv = (r() - 0.5) * len * 0.6; const nS = col0 ? 1 : 2 + Math.floor(r() * 3);
        for (let j = 0; j < nS; j++) { const ox = (r() - 0.5) * 7, oy = (r() - 0.5) * 4; g.beginPath(); g.moveTo(x + ox, y + oy); g.bezierCurveTo(x + ox + wv, y + oy + len * 0.3, ex2 + ox * 0.5 - wv, ey2 - len * 0.3, ex2 + ox * 0.4 + (r() - 0.5) * 4, ey2 + (r() - 0.5) * 4);
          g.strokeStyle = rgba(shade(base, (r() - 0.5) * 0.3), (0.45 + r() * 0.4) * aMul); g.lineWidth = (0.8 + r() * 1.1) * wMul; g.stroke(); } }
      g.restore(); };
    hairPass(Math.round(P.n * 0.35), 2.5, 2.4, 0.8);
    hairPass(P.n, 0, 1, 1);
    if (col0) { g.strokeStyle = 'rgba(30,24,20,.22)'; g.lineWidth = 2; for (let k = 0; k < 40; k++) { const x = -260 + r() * 520, y = -440 + r() * 210; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + 6 - r() * 12, x + 30, y + (r() - 0.5) * 10); g.stroke(); } }
    g.fillStyle = lin(g, 0, -560, 0, -380, [[0, 'rgba(190,215,255,.12)'], [1, 'rgba(190,215,255,0)']]); g.fillRect(-340, -560, 700, 200);   // cool sky light on the back
    g.fillStyle = lin(g, 0, -470, 0, -200, [[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(12,5,0,.12)'], [1, 'rgba(12,5,0,.5)']]); g.fillRect(-340, -560, 700, 380);   // core shadow under the belly
    g.fillStyle = lin(g, -300, 0, 40, 0, [[0, 'rgba(12,5,0,.38)'], [1, 'rgba(12,5,0,0)']]); g.fillRect(-340, -560, 380, 380);   // rump turns away from the light
    g.fillStyle = rad(g, -10, -450, 10, 200, [[0, rgba(P.tip, 0.22)], [1, 'rgba(0,0,0,0)']]); g.fillRect(-240, -560, 460, 260);   // key light on the hump
    g.restore();
    // long hair falling over the belly line: each lock fades in from inside the body, so there is no comb edge
    if (P.skirt > 0) { g.lineCap = 'round';
      for (let x = -284; x < 232; x += 1.6 + r() * 2.4) { let yb = -214; for (let y = -200; y > -430; y -= 3) if (g.isPointInPath(body, (x + OX) * SC, (y + OY) * SC)) { yb = y; break; }
        const nz = 0.5 + 0.5 * Math.sin(x * 0.05 + 2) * Math.sin(x * 0.021) + (r() - 0.5) * 0.7; const end = Math.abs(x) > 240 ? 0.5 : 1;
        const y0 = yb - 20 - r() * 70, len = (yb - y0) + (20 + 80 * clamp(nz)) * P.skirt * end, sw = (r() - 0.5) * 26 - 6;
        const gr = g.createLinearGradient(0, y0, 0, y0 + len); const c = mix(P.furD, P.fur, 0.25 + r() * 0.6); gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(0.45, rgba(c, 0.85)); gr.addColorStop(1, rgba(mix(c, P.tip, 0.25), 0.9));
        for (let j = 0; j < 2 + Math.floor(r() * 3); j++) { const ox = (r() - 0.5) * 6, l2 = len * (0.8 + r() * 0.25); g.beginPath(); g.moveTo(x + ox, y0); g.bezierCurveTo(x + ox + sw * 0.15, y0 + l2 * 0.4, x + ox - sw * 0.4, y0 + l2 * 0.75, x + ox * 0.5 + sw, y0 + l2); g.strokeStyle = gr; g.lineWidth = 0.9 + r() * 1.3; g.stroke(); } } }
    // stray hairs breaking the silhouette (no hard outline)
    g.lineCap = 'round';
    for (let i = 0; i < 9000; i++) { const x = -300 + r() * 640, y = -560 + r() * 360; if (!g.isPointInPath(body, (x + OX) * SC, (y + OY) * SC) || g.isPointInPath(body, (x + OX) * SC, (y - 7 + OY) * SC)) continue;
      const lightK = clamp(1 - Math.hypot(x + 30, y + 470) / 560); const L = 6 + r() * 12, a = -Math.PI / 2 + (x < 200 ? -0.9 : 0.7) * r() + (r() - 0.5) * 0.6;
      g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6 + 2, y + Math.sin(a) * L * 0.6, x + Math.cos(a + 1.2) * L, y + Math.sin(a + 0.6) * L * 0.6 + 4);
      g.strokeStyle = rgba(mix(P.fur, P.tip, lightK * 0.8), 0.7); g.lineWidth = 0.9 + r(); g.stroke(); }
    // eye under a shaggy brow
    g.beginPath(); g.ellipse(ex, ey, baby ? 12 : 9, baby ? 10 : 7, -0.2, 0, TAU); g.fillStyle = '#120a06'; g.fill(); g.beginPath(); g.arc(ex - 3, ey - 3, baby ? 3.5 : 2.6, 0, TAU); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    for (let k = 0; k < 26; k++) { const bx = ex - 22 + r() * 44; g.beginPath(); g.moveTo(bx, ey - 22 + r() * 6); g.quadraticCurveTo(bx + 6, ey - 16, bx + 10 + r() * 6, ey - 8 + r() * 6); g.strokeStyle = rgba(mix(P.furD, P.fur, r()), 0.85); g.lineWidth = 1.2 + r(); g.stroke(); }
    const res = { cv, OX, OY, W, H, body }; SPR.set(kind, res); return res;
  }
  /** one leg: tapered furry column (long "trousers" of hair on top), foot pad with toenails; drawn live so it can swing */
  function leg(ctx, P, x, y0, len, w, ang, far, baby) {
    ctx.save(); ctx.translate(x, y0); ctx.rotate(ang);
    const col = far ? shade(P.fur, -0.42) : shade(P.fur, -0.05), w1 = w * 0.86;
    ctx.beginPath(); ctx.moveTo(-w / 2, -20); ctx.bezierCurveTo(-w / 2 - 8, len * 0.35, -w1 / 2 - 2, len * 0.7, -w1 / 2, len - 12); ctx.quadraticCurveTo(0, len + 4, w1 / 2, len - 12); ctx.bezierCurveTo(w1 / 2 + 2, len * 0.7, w / 2 + 8, len * 0.35, w / 2, -20); ctx.closePath();
    ctx.fillStyle = lin(ctx, -w / 2, 0, w / 2, 0, [[0, shade(col, 0.22)], [0.35, col], [0.8, shade(col, -0.4)], [1, shade(col, -0.25)]]); ctx.fill();
    const r = rng(Math.round(x * 3) + (far ? 5 : 0)); ctx.lineCap = 'round';
    for (let k = 0; k < (baby ? 90 : 140); k++) { const hx = (r() - 0.5) * w * 1.05, hy = -10 + r() * len * 0.8, L = 16 + r() * 40 * (1 - hy / len); const c = far ? mix(P.furD, P.fur, r() * 0.4) : mix(P.furD, P.furL, 0.2 + r() * 0.6);
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(hx + j * 2, hy); ctx.quadraticCurveTo(hx + j * 2 + (r() - 0.5) * 10, hy + L * 0.5, hx + j * 1.5 + (r() - 0.5) * 10, hy + L); ctx.strokeStyle = rgba(shade(c, -j * 0.08), 0.7); ctx.lineWidth = 0.9 + r() * 1.1; ctx.stroke(); } }
    ctx.beginPath(); ctx.ellipse(0, len - 7, w1 / 2 + 7, 12, 0, 0, TAU); ctx.fillStyle = lin(ctx, 0, len - 19, 0, len + 5, [[0, far ? '#1c1410' : '#3a2e26'], [1, '#120c08']]); ctx.fill();
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(k * w1 * 0.27, len - 3, 8, 5, 0, 0, TAU); ctx.fillStyle = far ? '#6a6050' : lin(ctx, 0, len - 8, 0, len + 2, [[0, '#efe4cc'], [1, '#a89a80']]); ctx.fill(); }
    ctx.restore(); }
  function tusk(ctx, P0, s, far, big, sway, lk = 1) {
    const k = (big ? 1.12 : 1) * lk; const pts = bez(P0, [P0[0] + 60 * k, P0[1] + 120 * k], [P0[0] + 220 * k, P0[1] + 110 * k + sway], [P0[0] + 200 * k, P0[1] - 10 * k + sway]);
    const cols = far ? ['#a89a7a', '#8a7c60', '#5a4e3a'] : ['#fffaf0', '#e8dcc0', '#9c8a66'];
    tube(ctx, pts, 36 * k, 9, cols, { edge: far ? 'rgba(40,30,20,.5)' : 'rgba(80,60,30,.45)', edgeW: 2 });
    if (!far) { ctx.save(); ctx.globalAlpha *= 0.55; ctx.beginPath(); pts.slice(2, 18).forEach((p, i) => (i ? ctx.lineTo(p[0] - 6, p[1] - 6) : ctx.moveTo(p[0] - 6, p[1] - 6))); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
      ctx.strokeStyle = 'rgba(120,100,70,.35)'; ctx.lineWidth = 1.5; for (let i = 4; i < 24; i += 3) { const p = pts[i], q = pts[i + 1]; const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, w = (34 - i) * 0.5; ctx.beginPath(); ctx.moveTo(p[0] - dy / d * w, p[1] + dx / d * w); ctx.lineTo(p[0] + dy / d * w, p[1] - dx / d * w); ctx.stroke(); } }
  }
  function trunk(ctx, P, t, o, baby) {
    const sw = Math.sin(t * 1.25 + (o.seed ?? 0)) * (o.trunkUp ? 0 : 1), up = o.trunkUp ?? 0;
    const b0 = baby ? [298, -400] : [284, -404];
    const pts = bez(b0, [b0[0] + 40, b0[1] + 70], [b0[0] + 26 + sw * 18 + up * 120, b0[1] + 170 - up * 260], [b0[0] + 50 + sw * 26 + up * 140, b0[1] + 236 - up * 300], 30);
    const end = pts[pts.length - 1]; pts.push([end[0] + 12 + up * 10, end[1] + 4 - up * 20], [end[0] + 20 + up * 10, end[1] - 6 - up * 30]);   // curled tip
    tube(ctx, pts, baby ? 70 : 84, 20, [mix(P.furL, P.skin, 0.25), mix(P.fur, P.skin, 0.35), mix(P.furD, P.skin, 0.5)], { edge: rgba(P.furD, 0.4) });
    ctx.strokeStyle = rgba('#000000', 0.22); ctx.lineWidth = 1.6; for (let i = 6; i < 30; i += 2) { const p = pts[i], q = pts[i + 1]; const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, w = (84 - i * 2) * 0.45; ctx.beginPath(); ctx.moveTo(p[0] - dy / d * w, p[1] + dx / d * w); ctx.quadraticCurveTo(p[0] + 3, p[1] + 3, p[0] + dy / d * w, p[1] - dx / d * w); ctx.stroke(); }
    const r = rng(7); ctx.lineCap = 'round'; for (let k = 0; k < 220; k++) { const i = Math.floor(Math.pow(r(), 1.6) * 26), p = pts[i], w = (84 - i * 2.2) * 0.42; ctx.beginPath(); const hx = p[0] + (r() - 0.5) * 2 * w, hy = p[1] + (r() - 0.5) * 10; ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + 3, hy + 6, hx + (r() - 0.3) * 6, hy + 8 + r() * 12 * (1 - i / 30)); ctx.strokeStyle = rgba(mix(P.furD, P.furL, r()), 0.6); ctx.lineWidth = 0.9 + r(); ctx.stroke(); }
  }
  /** draw a mammoth. o: { kind: woolly|baby|columbian|frozen, s, walk (cycles/s), seed, tusks:false, flip, breathe } */
  function mammoth(ctx, t, o = {}) { return M2.mammoth(ctx, t, o); }
  function mammothOld(ctx, t, o = {}) {
    const kind = o.kind ?? 'woolly', baby = kind === 'baby', P = PALS[kind], sp = bodySprite(kind);
    const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const ph = (o.walk ?? 0) * t * TAU, wk = o.walk ? 1 : 0; const bob = wk ? Math.abs(Math.sin(ph)) * -8 : Math.sin(t * 1.1 + (o.seed ?? 0)) * 1.5;
    if (o.shadow !== false) shadowE(ctx, 0, 0, 330, 26, 0.45);
    const L = baby ? 200 : 230, Wd = baby ? 70 : 80, hipY = -L - 6;
    const legs = [[-168, 0, true], [196, Math.PI, true], [-120, Math.PI, false], [150, 0, false]];
    for (const [x, p0, far] of legs) leg(ctx, P, x + (far ? 22 : 0), hipY + bob - (far ? 4 : 0), L + 6, Wd, wk ? Math.sin(ph + p0) * 0.32 : 0, far, baby);
    ctx.save(); ctx.translate(0, bob); const br = 1 + Math.sin(t * 1.6 + (o.seed ?? 0)) * (o.breathe === false ? 0 : 0.006); ctx.scale(1, br);
    if (o.tusks !== false && !baby) tusk(ctx, [276, -350], s, true, kind === 'columbian', Math.sin(t * 1.25) * 2, 0.9);
    trunk(ctx, P, t, o, baby);
    ctx.drawImage(sp.cv, -sp.OX, -sp.OY, sp.W, sp.H);
    if (o.tusks !== false && !baby) tusk(ctx, [300, -324], s, false, kind === 'columbian', Math.sin(t * 1.25) * 2);
    ctx.restore(); ctx.restore();
  }
  /** silhouette of a mammoth body (for holes in the ice / ghosts), cached per kind+colour */
  const SIL = new Map();
  function silhouette(kind, col) { const key = kind + col; if (SIL.has(key)) return SIL.get(key);
    const sp = bodySprite(kind); const cv = createCanvas(sp.W * SC, sp.H * SC), g = cv.getContext('2d'); g.drawImage(sp.cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height);
    const res = { cv, OX: sp.OX, OY: sp.OY, W: sp.W, H: sp.H }; SIL.set(key, res); return res; }
  /** a mammoth-shaped hollow in an ice wall: deep blue, inner bevel light */
  function hole(ctx, t, o = {}) { const kind = o.kind ?? 'woolly', s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    const dk = silhouette(kind, '#0b2a52'), lt = silhouette(kind, '#b8ecff');
    ctx.save(); ctx.globalAlpha *= 0.9; ctx.drawImage(lt.cv, -lt.OX - 6, -lt.OY - 8, lt.W, lt.H); ctx.restore();
    ctx.drawImage(dk.cv, -dk.OX + 4, -dk.OY + 4, dk.W, dk.H);
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.restore();
    // the outline of legs too (simple columns)
    ctx.fillStyle = '#0b2a52'; for (const x of [-140, 160]) { rr(ctx, x - 40, -236, 80, 236, 30); ctx.fill(); }
    ctx.restore(); }

  // ======================================================================= ICE BLOCK with something frozen inside
  const ICE = new Map();
  const iceSprite = (k, w, h) => M2.iceSprite(k, w, h);
  function iceSpriteOld(kind, w, h) { const key = kind + w + h; if (ICE.has(key)) return ICE.get(key);
    const d = Math.round(w * 0.16), PAD = 30, CW = w + d + PAD * 2, CH = h + d + PAD * 2, cv = createCanvas(CW * SC, CH * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(PAD, PAD + d);
    // local frame: front face = (0,0)-(w,h); depth goes up-right by (d, -d)
    const front = () => { g.beginPath(); g.rect(0, 0, w, h); };
    // back + side + top
    g.beginPath(); g.moveTo(w, 0); g.lineTo(w + d, -d); g.lineTo(w + d, h - d); g.lineTo(w, h); g.closePath(); g.fillStyle = lin(g, w, 0, w + d, 0, [[0, 'rgba(70,150,210,.92)'], [1, 'rgba(30,90,160,.95)']]); g.fill();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(d, -d); g.lineTo(w + d, -d); g.lineTo(w, 0); g.closePath(); g.fillStyle = lin(g, 0, -d, 0, 0, [[0, 'rgba(240,252,255,.98)'], [1, 'rgba(180,230,255,.95)']]); g.fill();
    // body of ice behind the content
    front(); g.fillStyle = lin(g, 0, 0, w, h, [[0, 'rgba(160,220,250,.95)'], [0.5, 'rgba(90,170,225,.95)'], [1, 'rgba(40,110,180,.97)']]); g.fill();
    // content: a mammoth tinted by the ice
    if (kind !== 'empty') { const mk = kind === 'baby' ? 'baby' : 'frozen'; const sc = kind === 'baby' ? Math.min(w / 720, h / 640) * 1.05 : Math.min(w / 760, h / 600) * 1.02;
      const tmp = createCanvas(w * SC, h * SC), tg = tmp.getContext('2d'); tg.scale(SC, SC); tg.translate(w / 2 - 10 * sc, h - 14);
      mammoth(tg, 0.7, { kind: mk, s: sc, shadow: false, breathe: false });
      tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = 'rgba(60,150,210,.48)'; tg.fillRect(0, 0, tmp.width, tmp.height);
      g.save(); g.globalAlpha = 0.92; g.drawImage(tmp, 0, 0, w, h); g.restore(); }
    // front face: frosted glass, inner glow, cracks, bubbles, highlights
    g.save(); front(); g.clip();
    g.fillStyle = rad(g, w * 0.35, h * 0.3, 10, Math.max(w, h) * 0.8, [[0, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, w, h);
    g.fillStyle = lin(g, 0, 0, 0, h, [[0, 'rgba(230,248,255,.30)'], [0.25, 'rgba(230,248,255,.06)'], [0.8, 'rgba(10,60,120,.10)'], [1, 'rgba(10,50,110,.35)']]); g.fillRect(0, 0, w, h);
    const r = rng(w + h); // frost noise at the edges
    for (let i = 0; i < 900; i++) { const ex = r(), ey = r(); const edgeD = Math.min(ex, 1 - ex, ey, 1 - ey); if (edgeD > 0.14 && r() > 0.08) continue; g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.25})`; g.beginPath(); g.arc(ex * w, ey * h, 1 + r() * 4, 0, TAU); g.fill(); }
    g.lineCap = 'round'; for (let c = 0; c < 6; c++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += (r() - 0.3) * 60; g.lineTo(x, y); } g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = 'rgba(20,70,130,.25)'; g.lineWidth = 1; g.stroke(); }
    for (let i = 0; i < 60; i++) { const bx = r() * w, by = r() * h, br = 1.5 + r() * 5; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.arc(bx - br * 0.3, by - br * 0.3, br * 0.3, 0, TAU); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); }
    g.beginPath(); g.moveTo(w * 0.08, 0); g.lineTo(w * 0.22, 0); g.lineTo(w * 0.02, h * 0.5); g.lineTo(0, h * 0.42); g.closePath(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
    g.beginPath(); g.moveTo(w * 0.27, 0); g.lineTo(w * 0.31, 0); g.lineTo(w * 0.06, h * 0.7); g.lineTo(w * 0.04, h * 0.66); g.closePath(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill();
    g.restore();
    // bevelled edges
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(240,252,255,.9)'; g.lineWidth = 3; front(); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(d, -d); g.lineTo(w + d, -d); g.lineTo(w + d, h - d); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(w + d, -d); g.strokeStyle = 'rgba(220,245,255,.75)'; g.lineWidth = 2.4; g.stroke();
    const res = { cv, CW, CH, PAD, d }; ICE.set(key, res); return res; }
  /** ice block; origin = bottom centre of the front face. o: { kind: 'woolly'|'baby'|'empty', w, h, s, glint } */
  function iceBlock(ctx, t, o = {}) { const w = o.w ?? 560, h = o.h ?? 460, s = o.s ?? 1, sp = iceSprite(o.kind ?? 'woolly', w, h); ctx.save(); ctx.scale(s, s);
    if (o.shadow !== false) shadowE(ctx, sp.d * 0.5, 0, w * 0.62, 22, 0.5);
    if (o.puddle !== false) { ctx.save(); ctx.beginPath(); ctx.ellipse(sp.d * 0.35, 6, w * 0.66, 26, 0, 0, TAU); ctx.fillStyle = rad(ctx, sp.d * 0.35, 6, 4, w * 0.66, [[0, 'rgba(150,220,255,.38)'], [0.7, 'rgba(120,200,245,.2)'], [1, 'rgba(120,200,245,0)']]); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sp.d * 0.2 - w * 0.2, 8, w * 0.18, 4, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); ctx.restore(); }
    ctx.drawImage(sp.cv, -w / 2 - sp.PAD, -h - sp.PAD - sp.d, sp.CW, sp.CH);
    // moving glint
    const u = ((t * 0.18 + (o.seed ?? 0) * 0.37) % 1.6) - 0.3; if (u > 0 && u < 1) { ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h, w, h); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const gx = -w / 2 + u * (w + h); ctx.beginPath(); ctx.moveTo(gx, -h); ctx.lineTo(gx + 60, -h); ctx.lineTo(gx + 60 - h * 0.6, 0); ctx.lineTo(gx - h * 0.6, 0); ctx.closePath(); ctx.fillStyle = 'rgba(200,240,255,.16)'; ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const st = (t * 0.7 + (o.seed ?? 0)) % 3; if (st < 0.5) { const a = Math.sin(st / 0.5 * Math.PI); ctx.translate(-w / 2 + 10, -h + 8); ctx.fillStyle = `rgba(255,255,255,${a})`; for (const r_ of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(r_ + 0.3); ctx.beginPath(); ctx.ellipse(0, 0, 26 * a, 2.5, 0, 0, TAU); ctx.fill(); ctx.restore(); } }
    ctx.restore(); ctx.restore(); }

  // ======================================================================= FOSSIL SKELETON (brown bones; Columbian mammoth in a vitrine)
  function fossil(ctx, t, o = {}) { return M3.fossil(ctx, t, o); }
  function fossilOld(ctx, t, o = {}) { const s = o.s ?? 1; ctx.save(); ctx.scale(s, s); const bone = (pathFn, w = 1) => { pathFn(); ctx.fillStyle = lin(ctx, -300, -500, 300, 0, [[0, '#d8a870'], [0.5, '#9a6a3a'], [1, '#5a3a1c']]); ctx.fill(); ctx.strokeStyle = 'rgba(50,30,10,.7)'; ctx.lineWidth = 2.5 * w; ctx.stroke(); };
    shadowE(ctx, 0, 0, 300, 20, 0.4);
    for (const [x, far] of [[-150, 1], [170, 1], [-110, 0], [130, 0]]) { bone(() => { ctx.beginPath(); rr(ctx, x - 14 + far * 22, -250, 28, 120, 12); rr(ctx, x - 12 + far * 22, -128, 24, 124, 10); }); circ(ctx, x + far * 22, -130, 16); ctx.fillStyle = '#8a5a2a'; ctx.fill(); }
    bone(() => { ctx.beginPath(); ctx.moveTo(-250, -300); ctx.quadraticCurveTo(-40, -470, 180, -420); ctx.lineTo(180, -400); ctx.quadraticCurveTo(-40, -450, -250, -284); ctx.closePath(); });   // spine
    ctx.strokeStyle = '#a8763e'; ctx.lineCap = 'round'; for (let k = 0; k < 11; k++) { const x = -190 + k * 34; const yt = -330 - Math.sin((k + 2) / 13 * Math.PI) * 110; ctx.beginPath(); ctx.moveTo(x, yt); ctx.quadraticCurveTo(x + 30, yt + 80, x + 6, -230); ctx.lineWidth = 11; ctx.strokeStyle = '#5a3a1c'; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#b8864e'; ctx.stroke(); }
    bone(() => { ctx.beginPath(); ctx.ellipse(-240, -280, 60, 70, 0.3, 0, TAU); });   // pelvis
    bone(() => { ctx.beginPath(); ctx.moveTo(170, -440); ctx.quadraticCurveTo(220, -540, 300, -500); ctx.quadraticCurveTo(330, -430, 300, -330); ctx.quadraticCurveTo(240, -330, 200, -380); ctx.closePath(); });   // skull
    circ(ctx, 262, -446, 18); ctx.fillStyle = '#2a1608'; ctx.fill();
    tusk(ctx, [292, -340], 1, false, true, 0); ctx.restore(); }

  // ======================================================================= YAKUT HORSE (small, very furry, fringe). origin = feet, facing right
  const HSPR = new Map();
  function horseBody() { if (HSPR.has('b')) return HSPR.get('b');
    const OX = 260, OY = 330, W = 520, H = 360, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const P = [[-170, -196], [-150, -250], [-60, -262], [40, -262], [96, -276], [120, -246], [122, -186], [90, -150], [-20, -138], [-140, -150], [-180, -168]];
    const body = smooth(P); g.fillStyle = rad(g, -30, -250, 10, 220, [[0, '#d8c2a0'], [0.5, '#a88a64'], [1, '#5a4430']], -40, -30); g.fill(body);
    g.save(); g.clip(body); const r = rng(31); g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) { const x = -190 + r() * 330, y = -280 + r() * 150; if (!g.isPointInPath(body, (x + OX) * SC, (y + OY) * SC)) continue; const top = clamp((-y - 140) / 130), len = 10 + r() * 16 + (1 - top) * 14;
      const col = mix('#5a4430', '#efe0c4', clamp(top * 0.7 + (r() - 0.5) * 0.5 + (x < 0 ? 0.1 : 0))); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 4 + r() * 8, y + len * 0.5, x - 6 + r() * 6, y + len); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 1.3 + r() * 1.6; g.stroke(); }
    g.fillStyle = lin(g, 0, -280, 0, -130, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,0,.4)']]); g.fillRect(-200, -280, 340, 160); g.restore();
    for (let x = -176; x < 100; x += 3 + r() * 3) { const y0 = -150 - Math.abs(x + 40) * 0.05, len = 10 + r() * 22 * (0.5 + 0.5 * Math.sin(x * 0.07)); g.beginPath(); g.moveTo(x, y0 - 8); g.quadraticCurveTo(x + (r() - 0.5) * 8, y0 + len * 0.5, x + (r() - 0.5) * 12, y0 + len); g.strokeStyle = rgba(mix('#4a3828', '#c8b090', r()), 0.85); g.lineWidth = 1.6 + r() * 1.6; g.stroke(); }
    const res = { cv, OX, OY, W, H }; HSPR.set('b', res); return res; }
  function horse(ctx, t, o = {}, talk = 0) { return M3.horse(ctx, t, o, talk); }
  function horseOld(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s); const trot = o.trot ? t * o.trot * TAU : 0, tr = o.trot ? 1 : 0;
    const bob = tr ? -Math.abs(Math.sin(trot)) * 10 : Math.sin(t * 1.7) * 1.5;
    shadowE(ctx, 0, 0, 200, 16, 0.42);
    // legs (short, hairy fetlocks)
    for (const [x, ph, far] of [[-120, 0, 1], [80, Math.PI, 1], [-150, Math.PI, 0], [60, 0, 0]]) { ctx.save(); ctx.translate(x + far * 18, -150 + bob); ctx.rotate(tr ? Math.sin(trot + ph) * 0.4 : 0); const col = far ? '#4a3a2a' : '#6a5440';
      tube(ctx, [[0, -10], [3, 60], [0, 100], [1, 140]], far ? 40 : 46, 24, [shade(col, 0.25), col, shade(col, -0.4)]);
      const r = rng(x + 7); for (let k = 0; k < 30; k++) { const hx = -18 + r() * 36, hy = 100 + r() * 24; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + (r() - 0.5) * 8, hy + 18 + r() * 8); ctx.strokeStyle = rgba(far ? '#3a2c20' : '#d8c4a0', 0.8); ctx.lineWidth = 1.8; ctx.stroke(); }
      ctx.beginPath(); rr(ctx, -16, 136, 32, 12, 4); ctx.fillStyle = '#1a1410'; ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(0, bob);
    // tail
    const sw = Math.sin(t * 2.3) * 0.2; ctx.save(); ctx.translate(-176, -230); ctx.rotate(0.35 + sw); const rt = rng(5); for (let k = 0; k < 60; k++) { const a = (rt() - 0.5) * 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-20 + rt() * 10, 60, -14 + Math.sin(a) * 60 + rt() * 10, 150 + rt() * 40); ctx.strokeStyle = rgba(mix('#2e2418', '#7a6450', rt()), 0.85); ctx.lineWidth = 2 + rt() * 2; ctx.stroke(); } ctx.restore();
    if (o.tail) o.tail(ctx, t);   // something hooked on the tail (the penguin)
    const sp = horseBody(); ctx.drawImage(sp.cv, -sp.OX, -sp.OY, sp.W, sp.H);
    // mane + neck + head in body space (no detached pieces); the head nods around the poll while talking
    const crest = [[30, -252], [70, -300], [120, -336], [172, -354]];
    ctx.beginPath(); ctx.moveTo(20, -246); ctx.bezierCurveTo(70, -300, 120, -340, 176, -356); ctx.lineTo(206, -292); ctx.bezierCurveTo(170, -250, 140, -200, 118, -160); ctx.lineTo(60, -170); ctx.closePath();
    ctx.fillStyle = lin(ctx, 40, -340, 180, -180, [[0, '#e2ceb0'], [0.5, '#b49470'], [1, '#6e563c']]); ctx.fill();
    { const rn = rng(41); ctx.save(); ctx.clip(); for (let k = 0; k < 260; k++) { const x = 30 + rn() * 190, y = -350 + rn() * 190; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3, y + 8, x - 6 + rn() * 4, y + 16 + rn() * 10); ctx.strokeStyle = rgba(mix('#6a5038', '#f0e2c8', rn()), 0.55); ctx.lineWidth = 1.4; ctx.stroke(); } ctx.restore(); }
    const nod = Math.sin(t * 1.4) * 0.035 + talk * 0.05; ctx.save(); ctx.translate(180, -330); ctx.rotate(nod); ctx.translate(-180, 330);
    const HP = [[168, -356], [206, -354], [242, -320], [270, -284], [278, -264], [266, -248], [238, -246], [210, -262], [184, -292], [164, -324]];
    smoothCtx(ctx, HP); ctx.fillStyle = rad(ctx, 200, -330, 4, 100, [[0, '#f0e2c8'], [0.55, '#bea07a'], [1, '#7a5e42']], -10, -10); ctx.fill(); ctx.strokeStyle = 'rgba(40,28,18,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); smoothCtx(ctx, HP); ctx.clip(); ctx.fillStyle = rad(ctx, 262, -262, 2, 40, [[0, 'rgba(60,40,30,.55)'], [1, 'rgba(60,40,30,0)']]); ctx.fillRect(220, -300, 70, 70); ctx.restore();   // dark soft muzzle
    const jaw = clamp(talk) * 14;
    ctx.beginPath(); ctx.moveTo(214, -258); ctx.quadraticCurveTo(244, -250 + jaw, 268, -250 + jaw * 0.8); ctx.quadraticCurveTo(258, -236 + jaw, 226, -240 + jaw * 0.5); ctx.closePath(); ctx.fillStyle = '#8a6c4e'; ctx.fill();
    if (jaw > 2) { ctx.beginPath(); ctx.moveTo(232, -252); ctx.quadraticCurveTo(252, -248 + jaw * 0.6, 268, -252 + jaw * 0.4); ctx.lineTo(270, -254); ctx.closePath(); ctx.fillStyle = '#3a1418'; ctx.fill(); }
    ell(ctx, 268, -274, 7, 5, 0.6); ctx.fillStyle = '#2a1a12'; ctx.fill();
    if (o.straw && talk < 0.05) { ctx.beginPath(); ctx.moveTo(262, -250); ctx.lineTo(316, -232 + Math.sin(t * 5) * 4); ctx.moveTo(264, -252); ctx.lineTo(310, -262 + Math.sin(t * 5 + 1) * 4); ctx.moveTo(260, -250); ctx.lineTo(300, -244); ctx.strokeStyle = '#e8d070'; ctx.lineWidth = 3; ctx.stroke(); }
    const blink = ((t + 0.7) % 3.6) < 0.12 ? 0.15 : 1; ell(ctx, 206, -318, 8, 7 * blink); ctx.fillStyle = '#140c08'; ctx.fill(); circ(ctx, 204, -321, 2.4); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
    for (const [x, c] of [[170, '#5a4430'], [184, '#8a6e50']]) { ctx.beginPath(); ctx.moveTo(x, -350); ctx.quadraticCurveTo(x - 12, -392, x - 2, -404); ctx.quadraticCurveTo(x + 14, -380, x + 14, -352); ctx.fillStyle = c; ctx.fill(); }
    const rf = rng(17); for (let k = 0; k < 80; k++) { const x0 = 172 + rf() * 24, sw2 = Math.sin(t * 1.3 + k) * 2.5; ctx.beginPath(); ctx.moveTo(x0, -356); ctx.quadraticCurveTo(x0 + 18, -340, x0 + 22 + rf() * 16 + sw2, -306 + rf() * 16); ctx.strokeStyle = rgba(mix('#2e2216', '#8a7050', rf()), 0.92); ctx.lineWidth = 1.5 + rf() * 1.5; ctx.stroke(); }
    ctx.restore();
    const rm = rng(23); for (let k = 0; k < 160; k++) { const u = rm(); const i = Math.min(2, Math.floor(u * 3)), f = u * 3 - i; const x = crest[i][0] + (crest[i + 1][0] - crest[i][0]) * f, y = crest[i][1] + (crest[i + 1][1] - crest[i][1]) * f;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 16, y + 10, x - 26 - rm() * 14 + Math.sin(t * 1.5 + k) * 3, y + 34 + rm() * 26); ctx.strokeStyle = rgba(mix('#2a1e14', '#6a5440', rm()), 0.9); ctx.lineWidth = 1.8 + rm() * 1.6; ctx.stroke(); }
    ctx.restore(); ctx.restore();
  }

  // ======================================================================= THE LOST PENGUIN (tiny). origin = feet
  function penguin(ctx, t, o = {}, talk = 0) { return M3.penguin(ctx, t, o, talk); }
  function penguinOld(ctx, t, o = {}, talk = 0) { const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const wave = o.wave ? Math.sin(t * 9) * 0.7 : 0;
    if (o.shadow !== false) shadowE(ctx, 0, 0, 26, 5, 0.35);
    for (const x of [-10, 10]) { ell(ctx, x, -3, 10, 4); ctx.fillStyle = '#ff9a1e'; ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, -36, 24, 36, 0, 0, TAU); ctx.fillStyle = rad(ctx, -6, -50, 2, 44, [[0, '#3a4258'], [1, '#0a0c14']]); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, -30, 16, 27, 0, 0, TAU); ctx.fillStyle = rad(ctx, 0, -36, 2, 30, [[0, '#ffffff'], [1, '#c8d2e0']]); ctx.fill();
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 22, -46); ctx.rotate(sx * (0.3 + (sx > 0 ? wave + (o.wave ? 0.9 : 0) : 0))); if (sx > 0 && o.wave) ctx.rotate(-1.6); ctx.beginPath(); ctx.ellipse(0, 14, 6, 18, 0, 0, TAU); ctx.fillStyle = '#141824'; ctx.fill(); ctx.restore(); }
    ctx.beginPath(); ctx.ellipse(0, -76, 17, 16, 0, 0, TAU); ctx.fillStyle = rad(ctx, -5, -82, 2, 20, [[0, '#3a4258'], [1, '#0a0c14']]); ctx.fill();
    const bl = ((t + (o.seed ?? 0)) % 2.8) < 0.12 ? 0.2 : 1; for (const sx of [-1, 1]) { ell(ctx, sx * 7 + 2, -79, 5, 5.5 * bl); ctx.fillStyle = '#fff'; ctx.fill(); circ(ctx, sx * 7 + 3, -79, 2.4 * bl); ctx.fillStyle = '#000'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-2, -72); ctx.lineTo(18, -69 + talk * 3); ctx.lineTo(-2, -66 + talk * 6); ctx.closePath(); ctx.fillStyle = '#ff9a1e'; ctx.fill();
    if (o.scarf) { rr(ctx, -16, -64, 32, 8, 4); ctx.fillStyle = '#e8323c'; ctx.fill(); }
    ctx.restore(); }

  // ======================================================================= THE THIEF: USA-silhouette head, hood, scarf, goggles, shivering
  // every thief drawn anywhere (scenes, panels, pictures) = the video-6 thief with sunglasses + scarf
  function thief(ctx, t, o = {}, talk = 0) { const lit = typeof o.lit === 'function' ? o.lit(t) : (o.lit ?? 0); A3.thief(ctx, t, { s: (o.s ?? 1) * 1.05, glasses: o.glasses ?? true, scarf: o.scarf ?? true, lit }, talk); }
  function thiefOld(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1, shiv = o.shiver ?? 1; ctx.save(); ctx.scale(s, s);
    const jit = shiv * (Math.sin(t * 61) * 2.2 + Math.sin(t * 43) * 1.4);
    const INK = '#0a0a10', D = [7, 9];
    const slab3 = (path, base, o2 = {}) => { const [bx, by, bw, bh] = o2.box; const cx = bx + bw * 0.38, cy = by + bh * 0.3, R = Math.max(bw, bh);
      ctx.save(); ctx.translate(D[0], D[1]); path(); ctx.fillStyle = shade(base, -0.55); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
      path(); ctx.fillStyle = rad(ctx, cx, cy, R * 0.04, R * 0.85, [[0, shade(base, o2.hi ?? 0.5)], [0.45, base], [1, shade(base, -0.45)]]); ctx.fill();
      ctx.save(); path(); ctx.clip(); ctx.translate(-4, -5); path(); ctx.lineWidth = 7; ctx.strokeStyle = rgba(shade(base, 0.7), 0.45); ctx.stroke(); ctx.restore();
      path(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); };
    const gloss = (x, y, rx, ry, a = 0.5, rot = -0.5) => { ctx.save(); ctx.beginPath(); ell(ctx, x, y, rx, ry, rot); ctx.fillStyle = rad(ctx, x, y, 0, Math.max(rx, ry), [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]); ctx.fill(); ctx.restore(); };
    shadowE(ctx, 0, 2, 150, 18, 0.55);
    for (const sx of [-1, 1]) { const x = sx * 70;
      slab3(() => { ctx.beginPath(); rr(ctx, x - 24, -150, 48, 120, 18); }, '#26252e', { box: [x - 24, -150, 48, 120], hi: 0.35 });
      ctx.fillStyle = '#16151c'; ctx.beginPath(); rr(ctx, x - 30, -82, 60, 16, 6); ctx.fill();
      ctx.save(); ctx.translate(x, 0); ctx.scale(sx, 1);
      slab3(() => { ctx.beginPath(); ctx.moveTo(-34, -2); ctx.bezierCurveTo(-40, -60, 18, -78, 30, -44); ctx.bezierCurveTo(70, -40, 80, -4, 60, 0); ctx.closePath(); }, '#1c1b22', { box: [-40, -78, 120, 78], hi: 0.55 });
      gloss(30, -36, 20, 10, 0.7, -0.2); ctx.restore(); }
    ctx.save(); ctx.translate(jit, Math.sin(t * 2.6) * 3); ctx.rotate(Math.sin(t * 1.4) * 0.02 + shiv * Math.sin(t * 57) * 0.006);
    // arms: hugging himself when cold (shiver ≥ 0.5), else fists on hips
    const hug = shiv >= 0.5;
    for (const sx of [-1, 1]) { const S_ = [sx * 78, -318], E_ = hug ? [sx * 132, -250] : [sx * 150, -240], H_ = hug ? [-sx * 46 + jit * 0.5, -290] : [sx * 92, -176];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const path_ = () => { ctx.beginPath(); ctx.moveTo(...S_); ctx.lineTo(...E_); ctx.lineTo(...H_); };
      if (hug) continue; path_(); ctx.lineWidth = 50; ctx.strokeStyle = INK; ctx.stroke(); path_(); ctx.lineWidth = 40; ctx.strokeStyle = '#2a2932'; ctx.stroke();
      slab3(() => { ctx.beginPath(); ell(ctx, H_[0], H_[1], 30, 26); }, '#25242c', { box: [H_[0] - 30, H_[1] - 26, 60, 52] }); }
    // shirt (lilac / black stripes, scalloped hem) — the family look
    const shirt = () => { ctx.beginPath(); ctx.moveTo(-86, -350); ctx.quadraticCurveTo(0, -372, 86, -350); ctx.quadraticCurveTo(112, -250, 104, -146);
      for (let k = 0; k <= 10; k++) { const x = 104 - k * 20.8; ctx.quadraticCurveTo(x - 10.4, -128 + (k % 2 ? 0 : 4), x - 20.8, -146); } ctx.quadraticCurveTo(-112, -250, -86, -350); ctx.closePath(); };
    ctx.save(); ctx.translate(D[0], D[1]); shirt(); ctx.fillStyle = '#3a2e48'; ctx.fill(); ctx.restore();
    shirt(); ctx.fillStyle = '#b8a6cc'; ctx.fill(); ctx.save(); shirt(); ctx.clip();
    ctx.fillStyle = '#2a2632'; for (let y = -360; y < -120; y += 46) { ctx.beginPath(); ctx.moveTo(-130, y + 23); ctx.quadraticCurveTo(0, y + 33, 130, y + 23); ctx.lineTo(130, y + 46); ctx.quadraticCurveTo(0, y + 56, -130, y + 46); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = lin(ctx, -110, 0, 110, 0, [[0, 'rgba(0,0,0,.55)'], [0.28, 'rgba(255,255,255,.18)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.6)']]); ctx.fillRect(-130, -380, 260, 260); ctx.restore();
    shirt(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    if (hug) for (const sx of [-1, 1]) { const S_ = [sx * 78, -318], E_ = [sx * 120, -236], H_ = [-sx * 40 + jit * 0.4, -268]; const path_ = () => { ctx.beginPath(); ctx.moveTo(...S_); ctx.quadraticCurveTo(...E_, ...H_); };
      path_(); ctx.lineWidth = 50; ctx.strokeStyle = INK; ctx.stroke(); path_(); ctx.lineWidth = 40; ctx.strokeStyle = '#2a2932'; ctx.stroke(); slab3(() => { ctx.beginPath(); ell(ctx, H_[0], H_[1], 28, 24); }, '#25242c', { box: [H_[0] - 28, H_[1] - 24, 56, 48] }); }
    // HOOD behind the head (parka hood, fur rim)
    const HS = 300, AW = 2.05 * HS; const hy = -350 - 0.5 * HS + 20;
    if (o.hood !== false) { ctx.save(); ctx.translate(0, hy - 30);   // close-fitting parka hood framing the head, short fur rim
      const hood = () => { ctx.beginPath(); ctx.ellipse(0, 0, AW * 0.5, HS * 0.6, 0, Math.PI * 0.97, Math.PI * 2.03); ctx.closePath(); };
      hood(); ctx.fillStyle = rad(ctx, -80, -80, 20, AW * 0.6, [[0, '#4a5068'], [1, '#161924']]); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      const rf = rng(3); ctx.lineCap = 'round'; for (let k = 0; k < 260; k++) { const a = Math.PI * 0.99 + rf() * Math.PI * 1.02, rx = AW * 0.5, ry = HS * 0.6; const x = Math.cos(a) * rx, y = Math.sin(a) * ry, L = 7 + rf() * 9;
        ctx.beginPath(); ctx.moveTo(x * 0.97, y * 0.97); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.strokeStyle = rgba(mix('#8a8070', '#f4eee2', rf()), 0.95); ctx.lineWidth = 2.5 + rf() * 2; ctx.stroke(); }
      ctx.restore(); }
    // the head IS the USA silhouette (glossy black, extruded)
    ctx.save(); ctx.translate(0, hy); ctx.rotate(Math.sin(t * 1.4) * 0.03);
    const usa = () => { ctx.beginPath(); USA.forEach(([x, y], i) => (i ? ctx.lineTo(x * HS, y * HS) : ctx.moveTo(x * HS, y * HS))); ctx.closePath(); };
    slab3(usa, '#2e2d38', { box: [-AW / 2, -HS / 2, AW, HS], hi: 0.6 });
    ctx.save(); usa(); ctx.clip(); gloss(-0.45 * HS, -0.22 * HS, 90, 26, 0.22, -0.2); ctx.restore();
    if (o.lit) { ctx.save(); ctx.globalAlpha *= clamp(o.lit); usa(); ctx.clip(); K.flagBadge?.(ctx, 'USA', 0, 0, AW * 0.55, { lw: 0 }); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-AW, -HS, 2 * AW, 2 * HS); ctx.restore(); usa(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
    // goggles pushed up on the forehead (strap across the head)
    if (o.goggles !== false) { const gy = -0.24 * HS, gx = 0.02 * HS; ctx.save(); usa(); ctx.clip(); ctx.fillStyle = '#e8323c'; ctx.fillRect(-AW, gy - 9, 2 * AW, 18); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-AW, gy - 9, 2 * AW, 4); ctx.restore();
      for (const sx of [-1, 1]) { ctx.save(); ctx.translate(gx + sx * 58, gy); ctx.beginPath(); rr(ctx, -50, -30, 100, 60, 26); ctx.fillStyle = '#16171f'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath(); rr(ctx, -42, -22, 84, 44, 20); ctx.fillStyle = lin(ctx, -42, -22, 42, 22, [[0, '#ffd27a'], [0.4, '#ff7a3a'], [0.7, '#8a3aff'], [1, '#2a4aff']]); ctx.fill(); ctx.beginPath(); ell(ctx, -16, -10, 18, 7, -0.3); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.restore(); } }
    // eyes, nose, grin with chattering teeth
    const X_ = v => v * HS, blink = ((t + 1.3) % 4.2) < 0.1 ? 0.12 : 1, cx0 = 0.02;
    for (const [cx, sx] of [[cx0 - 0.2, -1], [cx0 + 0.2, 1]]) { const ex = X_(cx), ey = X_(0.02);
      ctx.save(); ctx.beginPath(); ctx.moveTo(ex - sx * 30, ey - 4 * blink); ctx.quadraticCurveTo(ex, ey - 24 * blink, ex + sx * 30, ey - 16 * blink); ctx.quadraticCurveTo(ex + sx * 6, ey + 18 * blink, ex - sx * 30, ey - 4 * blink); ctx.closePath();
      ctx.fillStyle = rad(ctx, ex, ey, 2, 32, [[0, '#ffffff'], [0.55, '#ffe6c8'], [1, '#f08a3a']]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.clip();
      ctx.beginPath(); circ(ctx, ex - sx * 2, ey - 2, 11); ctx.fillStyle = rad(ctx, ex - sx * 2, ey - 2, 1, 12, [[0, '#ffd23f'], [1, '#b8680a']]); ctx.fill(); ctx.beginPath(); circ(ctx, ex - sx * 2, ey - 2, 5); ctx.fillStyle = '#0a0604'; ctx.fill(); ctx.beginPath(); circ(ctx, ex - sx * 2 - 3, ey - 6, 2.4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(ex - sx * 36, ey - 4); ctx.quadraticCurveTo(ex - sx * 4, ey - 24, ex + sx * 34, ey - 40); ctx.lineWidth = 14; ctx.strokeStyle = '#08080c'; ctx.stroke(); }
    const NY = X_(0.12); slab3(() => { ctx.beginPath(); ell(ctx, X_(cx0), NY, 16, 12); }, '#c8485a', { box: [X_(cx0) - 16, NY - 12, 32, 24], hi: 0.7 }); gloss(X_(cx0) - 5, NY - 4, 6, 4, 0.8, 0);   // red cold nose
    const chatter = shiv * Math.abs(Math.sin(t * 34)) * 5; const open = 3 + clamp(talk) * 14 + chatter, mx = X_(cx0), my = X_(0.21), MW = 70;
    const mouth = () => { ctx.beginPath(); ctx.moveTo(mx - MW, my); ctx.quadraticCurveTo(mx, my + 12 + open * 0.3, mx + MW, my - 4); ctx.quadraticCurveTo(mx + MW * 0.7, my + 30 + open, mx, my + 34 + open); ctx.quadraticCurveTo(mx - MW * 0.7, my + 30 + open, mx - MW, my); ctx.closePath(); };
    mouth(); ctx.fillStyle = '#2a0810'; ctx.fill(); ctx.save(); mouth(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, my, 0, my + 50, [[0, '#ffffff'], [1, '#d8d4cc']]); ctx.fillRect(mx - MW - 4, my - 10, 2 * MW + 8, 22 + open * 0.2); ctx.fillRect(mx - MW - 4, my + 18 + open * 0.75, 2 * MW + 8, 40);
    ctx.strokeStyle = 'rgba(40,30,30,.7)'; ctx.lineWidth = 2; for (let x = -MW + 10; x < MW; x += 14) { ctx.beginPath(); ctx.moveTo(mx + x, my - 10); ctx.lineTo(mx + x, my + 12 + open * 0.2); ctx.moveTo(mx + x + 7, my + 18 + open * 0.75); ctx.lineTo(mx + x + 7, my + 60); ctx.stroke(); }
    ctx.restore(); mouth(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
    // scarf (stars-and-stripes knit) around the neck, end blowing in the wind
    if (o.scarf !== false) { const wv = Math.sin(t * 5) * 10; ctx.save(); ctx.translate(0, -338); ctx.scale(0.8, 0.8);
      ctx.beginPath(); ctx.ellipse(0, 0, 104, 30, 0, 0, TAU); ctx.fillStyle = '#c8202c'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 104, 30, 0, 0, TAU); ctx.clip(); ctx.fillStyle = '#f4f4f4'; for (let x = -110; x < 110; x += 36) ctx.fillRect(x, -32, 14, 64); ctx.restore();
      ctx.beginPath(); ctx.moveTo(40, 10); ctx.quadraticCurveTo(80, 60, 120 + wv, 110); ctx.lineTo(150 + wv, 96); ctx.quadraticCurveTo(108, 50, 74, 6); ctx.closePath(); ctx.fillStyle = '#1f3a8a'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      for (let k = 0; k < 4; k++) { const u = 0.3 + k * 0.17; const x = 40 + (120 + wv - 40) * u + 14, y = 10 + 100 * u; K.star ? null : null; ctx.beginPath(); circ(ctx, x, y, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      ctx.restore(); }
    ctx.restore();
    // breath puffs in the cold
    if (o.breath !== false) for (let k = 0; k < 3; k++) { const u = ((t * 0.7 + k / 3) % 1); ctx.save(); ctx.globalAlpha *= (1 - u) * 0.5; ctx.filter = 'blur(6px)'; circ(ctx, 120 + u * 120, hy + 60 - u * 40, 14 + u * 30); ctx.fillStyle = '#e8f2ff'; ctx.fill(); ctx.restore(); }
    // shadow mode: the thief as a dark shape with only the eyes glowing
    ctx.restore(); }

  // ======================================================================= ELEMENTS
  const Mammoth = (o = {}) => E({ h: 560 * (o.s ?? 1), in: o.in ?? 'none', sfx: o.sfx ?? { in: false }, character: true, ...o , s: 1}, (ctx, t) => mammoth(ctx, t, { ...o, trunkUp: typeof o.trunkUp === 'function' ? o.trunkUp(t) : o.trunkUp }));
  const IceBlock = (o = {}) => E({ h: (o.h ?? 460) * (o.s ?? 1) + 80, in: o.in ?? 'none', sfx: o.sfx ?? { in: false }, ...o , s: 1}, (ctx, t) => { if (o.rot) ctx.rotate(typeof o.rot === 'function' ? o.rot(t) : 0); iceBlock(ctx, t, o); });
  const Hole = (o = {}) => E({ h: 560 * (o.s ?? 1), in: o.in ?? 'none', sfx: { in: false }, qa: false, ...o , s: 1}, (ctx, t) => hole(ctx, t, o));
  const Fossil = (o = {}) => E({ h: 660 * (o.s ?? 1), in: o.in ?? 'rise', ...o , s: 1}, (ctx, t) => fossil(ctx, t, o));
  const Horse = (o = {}) => E({ h: 420 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o , s: 1}, (ctx, t, me, st, S) => { const sp = speakingOf(S, t, 'caballo');
    horse(ctx, t, o, talkOf(S, t, 'caballo')); if (o.name !== false) { ctx.save(); nameTag(ctx, 'CABALLO YAKUTO', -400 * (o.s ?? 1), clamp(sp * 1.6)); ctx.restore(); } });
  /** penguin that peeks: o.peek = [t0, t1] (scene refs) rises from behind a clip line at y=0 and sinks back */
  const Penguin = (o = {}) => E({ h: 175 * (o.s ?? 1), in: 'none', sfx: { in: false }, qa: false, ...o, onBake: (me, S, T, cues) => { if (o.peek) { me._p0 = T(o.peek[0]); me._p1 = T(o.peek[1]); cues?.push?.({ t: S.start + me._p0, kind: 'pop', gain: -10, x: o.x }); } }, s: 1 },
    (ctx, t, me, st, S) => { let up = 1; if (me._p0 !== undefined) { const a = clamp((t - me._p0) / 0.35), b = clamp((me._p1 - t) / 0.35); up = ease.out(Math.min(a, b)); if (up <= 0) return; }
      ctx.save(); if (o.peek) { ctx.beginPath(); ctx.rect(-120, -330, 240, 330 + (o.clipY ?? 0)); ctx.clip(); } ctx.translate(0, (1 - up) * 175 * (o.s ?? 1)); penguin(ctx, t, { ...o, wave: o.wave && up > 0.9 }, talkOf(S, t, 'pinguino')); ctx.restore(); });
  /** a family herd: dad, moms, a young bull and calves, staggered in depth (front row on top); o: { x (leader), y, s, n, walk, travel, dur, at, flip, gap } */
  const HERD = [['woolly', 0.78, 0, 0], ['baby', 0.40, -330, 36], ['mom', 0.66, -560, -44], ['baby', 0.36, -800, 40], ['mom', 0.62, -1040, 6], ['woolly', 0.56, -1310, -60], ['mom', 0.58, -1560, -24], ['baby', 0.33, -1790, 34]];
  const Herd = (o = {}) => HERD.slice(0, o.n ?? 8).map(([kind, s, dx, dy], i) => { const d = o.flip ? -1 : 1, g = o.gap ?? 1, x = o.x + dx * d * g * (o.s ?? 1);
    return Mammoth({ x, y: o.y + dy * (o.s ?? 1), s: s * (o.s ?? 1), kind, flip: o.flip, walk: o.walk === 0 ? 0 : (o.walk ?? 0.4) * (kind === 'baby' ? 1.45 : 1), seed: i * 1.7 + 1, at: o.at, in: o.in ?? 'none', z: 10 + dy * 0.1 + i * 0.01,
      moves: o.travel ? [{ t: o.at ?? 0, dur: o.dur ?? 9, x: x + o.travel * d }] : undefined }); });
  const A3 = makeArt3(K, A);
  // THE THIEF = exactly the video-6 thief (art3.thief: India-shaped glossy head, striped shirt, fists on hips, boots); only sunglasses added; lit → USA flag on the head
  const Thief = (o = {}) => E({ h: 600 * (o.s ?? 1), in: o.in ?? 'fade', character: true, ...o, s: 1 }, (ctx, t, me, st, S) => {
    const lit = typeof o.lit === 'function' ? o.lit(t) : (o.lit ?? 0);
    A3.thief(ctx, t, { s: (o.s ?? 1) * 1.05, glasses: o.glasses ?? true, scarf: o.scarf ?? true, lit }, talkOf(S, t, o.key ?? 'ladron')); });

  return { elephant, lock: M2.lock, mammoth, Mammoth, Herd, iceBlock, IceBlock, hole, Hole, fossil, Fossil, horse, Horse, penguin, Penguin, thief, Thief, bodySprite, tube, bez, smoothCtx, lin, rad, shadowE, talkOf, speakingOf, nameTag, PALS };
}
