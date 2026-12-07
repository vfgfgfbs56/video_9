// mam3.mjs — v2 fossil skeleton (mounted, volumetric bones on a plinth), realistic Yakut horse (shaggy cream coat,
// long dark mane and fringe, feathered legs) and a bigger 3D Adélie-style penguin. Same light as mam2: key upper-left.
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeMam3(K, M2) {
  const { rgba, mix, shade, clamp, TAU, rng, rr, ease } = K;
  const { lock, bez, smooth } = M2;
  const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rad = (g, x, y, r0, r1, st, ox = 0, oy = 0) => { const q = g.createRadialGradient(x + ox, y + oy, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const SC = 2;
  /** tube along points with cylindrical shading (lit upper-left side), optional soft cast shadow */
  function tube(g, pts, w0, w1, base, o = {}) {
    const n = pts.length, Lp = [], Rp = [], W = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (n - 1), w = (w0 + (w1 - w0) * u) / 2 * (o.prof ? o.prof(u) : 1); W.push(w); Lp.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); Rp.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
    const path = () => { g.beginPath(); g.moveTo(...Lp[0]); Lp.forEach(p => g.lineTo(...p)); g.arc(pts[n - 1][0], pts[n - 1][1], W[n - 1], 0, 0, false); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rp[i]); g.closePath(); };
    if (o.cast !== false) { g.save(); g.filter = 'blur(5px)'; g.translate(7, 9); path(); g.fillStyle = 'rgba(10,6,2,.32)'; g.fill(); g.restore(); }
    path(); g.fillStyle = base; g.fill();
    g.save(); path(); g.clip();
    const side = (off, col, wd) => { g.beginPath(); pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const sgn = (dy / d) > 0 ? 1 : -1; const X = p[0] - dy / d * W[i] * off * sgn, Y = p[1] + dx / d * W[i] * off * sgn; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    const mw = Math.max(w0, w1);
    side(-0.95, rgba(shade(base, -0.55), 0.85), mw * 0.55); side(0.55, rgba(shade(base, 0.35), 0.7), mw * 0.32); side(0.7, 'rgba(255,248,230,.55)', Math.max(1.5, mw * 0.08));
    g.restore(); return { path, W };
  }
  const knob = (g, x, y, r, base) => { g.save(); g.filter = 'blur(4px)'; g.beginPath(); g.arc(x + 6, y + 8, r, 0, TAU); g.fillStyle = 'rgba(10,6,2,.3)'; g.fill(); g.restore();
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = rad(g, x, y, r * 0.1, r * 1.1, [[0, shade(base, 0.45)], [0.5, base], [1, shade(base, -0.5)]], -r * 0.4, -r * 0.45); g.fill(); };

  // ======================================================================= MOUNTED FOSSIL SKELETON (cached sprite). origin = feet, facing right; ≈ 640 tall
  const FS = new Map();
  function fossilSprite(base = true) { const key = 'f' + base; if (FS.has(key)) return FS.get(key);
    const OX = 470, OY = 760, W = 1200, H = 840, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const B = '#c49a68', BF = shade(B, -0.28), r = rng(9);
    if (base) { // plinth + floor shadow
      g.save(); g.filter = 'blur(16px)'; g.beginPath(); g.ellipse(0, 24, 440, 34, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill(); g.restore();
      g.beginPath(); rr(g, -420, -6, 840, 44, 8); g.fillStyle = lin(g, 0, -6, 0, 38, [[0, '#3a3e48'], [0.2, '#24272e'], [1, '#121418']]); g.fill();
      g.beginPath(); g.moveTo(-420, -6); g.lineTo(-380, -26); g.lineTo(380, -26); g.lineTo(420, -6); g.closePath(); g.fillStyle = lin(g, 0, -26, 0, -6, [[0, '#5a5e6a'], [1, '#30333c']]); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-380, -26, 760, 2);
      // steel support rods
      g.strokeStyle = lin(g, -10, 0, 10, 0, [[0, '#4a4e58'], [0.4, '#c8ccd6'], [1, '#3a3e48']]); g.lineWidth = 7; for (const [x0, y1] of [[-60, -470], [90, -505], [-230, -360]]) { g.beginPath(); g.moveTo(x0, -26); g.lineTo(x0, y1); g.stroke(); } }
    const leg = (P, far, w) => { const col = far ? BF : B; const pts1 = bez(P[0], [P[0][0] + 4, P[0][1] + 40], [P[1][0] - 4, P[1][1] - 40], P[1], 10), pts2 = bez(P[1], [P[1][0], P[1][1] + 40], [P[2][0], P[2][1] - 40], P[2], 10);
      tube(g, pts1, w * 1.15, w * 0.8, col, { prof: u => 1 + 0.35 * Math.exp(-Math.pow((u - 0.02) / 0.1, 2)) + 0.25 * Math.exp(-Math.pow((u - 0.98) / 0.08, 2)) });
      tube(g, pts2, w * 0.85, w * 0.7, col, { prof: u => 1 + 0.2 * Math.exp(-Math.pow((u - 0.98) / 0.1, 2)) });
      knob(g, P[1][0], P[1][1], w * 0.48, col); knob(g, P[0][0], P[0][1], w * 0.55, col);
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(P[2][0] + k * w * 0.22 + 6, P[2][1] + 14, w * 0.2, w * 0.13, 0.2, 0, TAU); g.fillStyle = rad(g, P[2][0] + k * w * 0.22, P[2][1] + 10, 1, w * 0.25, [[0, shade(col, 0.3)], [1, shade(col, -0.4)]]); g.fill(); }
      g.beginPath(); g.ellipse(P[2][0] + 4, P[2][1] + 2, w * 0.55, w * 0.28, 0, 0, TAU); g.fillStyle = rad(g, P[2][0] - 6, P[2][1] - 4, 2, w * 0.6, [[0, shade(col, 0.3)], [1, shade(col, -0.45)]]); g.fill(); };
    // far legs
    leg([[-150, -360], [-140, -190], [-128, -42]], true, 46); leg([[190, -390], [182, -210], [192, -42]], true, 44);
    // spine (vertebrae) and neural spines
    const sp = bez([-330, -340], [-180, -450], [60, -520], [230, -440], 40);
    for (let i = 4; i < 34; i++) { const p = sp[i], hgt = 16 + 46 * Math.exp(-Math.pow((i - 22) / 9, 2)); tube(g, [[p[0], p[1]], [p[0] - 10 - hgt * 0.25, p[1] - hgt]], 16, 7, i % 2 ? B : shade(B, -0.06)); }
    // ribs (curved, going down/forward to the belly)
    for (let i = 10; i < 30; i += 1.6) { const p = sp[Math.floor(i)], dep = 130 + 110 * Math.sin((i - 8) / 24 * Math.PI); const pts = bez(p, [p[0] + 50, p[1] + dep * 0.35], [p[0] + 40, p[1] + dep * 0.85], [p[0] + 6, p[1] + dep], 14);
      tube(g, pts, 18, 8, i % 3 < 1.5 ? B : shade(B, -0.1)); }
    for (let i = 0; i < sp.length - 1; i++) { const p = sp[i]; knob(g, p[0], p[1], 15 - Math.abs(i - 20) * 0.15, B); }
    // tail
    const tl = bez([-330, -340], [-360, -300], [-370, -240], [-366, -180], 10); tl.forEach((p, i) => knob(g, p[0], p[1], 9 - i * 0.6, B));
    // pelvis (ring) and scapula (plate)
    g.save(); g.filter = 'blur(5px)'; g.beginPath(); g.ellipse(-208, -342, 78, 86, 0.25, 0, TAU); g.fillStyle = 'rgba(10,6,2,.3)'; g.fill(); g.restore();
    g.beginPath(); g.ellipse(-214, -350, 78, 86, 0.25, 0, TAU); g.ellipse(-206, -344, 38, 46, 0.25, 0, TAU, true); g.fillStyle = rad(g, -240, -390, 8, 120, [[0, shade(B, 0.4)], [0.5, B], [1, shade(B, -0.45)]]); g.fill('evenodd');
    g.beginPath(); g.moveTo(120, -450); g.quadraticCurveTo(170, -480, 210, -440); g.quadraticCurveTo(200, -380, 160, -330); g.quadraticCurveTo(120, -380, 120, -450); g.closePath(); g.fillStyle = rad(g, 150, -440, 6, 110, [[0, shade(B, 0.4)], [0.55, B], [1, shade(B, -0.45)]]); g.fill();
    // near legs
    leg([[-200, -356], [-192, -190], [-182, -42]], false, 52); leg([[150, -380], [138, -206], [148, -42]], false, 50);
    // far tusk, skull, near tusk
    const tuskB = (root, k, far) => { const pts = bez(root, [root[0] + 90 * k, root[1] + 170 * k], [root[0] + 330 * k, root[1] + 150 * k], [root[0] + 300 * k, root[1] - 70 * k], 30); tube(g, pts, 50 * k, 14 * k, far ? '#a8916a' : '#e2d2b0'); };
    tuskB([300, -396], 0.9, true);
    const SK = [[208, -470], [232, -548], [290, -580], [342, -552], [366, -486], [360, -420], [330, -372], [286, -360], [246, -386], [218, -420]];
    const skP = smooth(SK); g.save(); g.filter = 'blur(6px)'; g.translate(8, 10); g.fillStyle = 'rgba(10,6,2,.35)'; g.fill(skP); g.restore();
    g.fillStyle = rad(g, 270, -520, 10, 170, [[0, shade(B, 0.5)], [0.45, B], [1, shade(B, -0.5)]], -30, -30); g.fill(skP);
    g.save(); g.clip(skP); g.strokeStyle = 'rgba(70,44,20,.35)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(230 + r() * 120, -560 + r() * 80); g.quadraticCurveTo(260 + r() * 60, -500, 250 + r() * 100, -420 + r() * 40); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(300, -478, 24, 20, -0.3, 0, TAU); g.fillStyle = rad(g, 304, -474, 2, 26, [[0, '#120a04'], [0.7, '#2a1a0c'], [1, 'rgba(60,40,20,.6)']]); g.fill();   // eye socket
    g.beginPath(); g.ellipse(346, -520, 14, 22, 0.3, 0, TAU); g.fillStyle = 'rgba(30,18,8,.75)'; g.fill();   // nasal opening
    g.beginPath(); g.moveTo(250, -380); g.quadraticCurveTo(290, -320, 332, -350); g.quadraticCurveTo(320, -380, 290, -386); g.closePath(); g.fillStyle = rad(g, 290, -360, 4, 60, [[0, shade(B, 0.25)], [1, shade(B, -0.45)]]); g.fill();   // lower jaw
    tuskB([316, -380], 1, false);
    // aged patina speckles over everything
    for (let i = 0; i < 900; i++) { g.beginPath(); g.arc(-380 + r() * 760, -600 + r() * 580, 0.6 + r() * 1.6, 0, TAU); g.fillStyle = `rgba(60,36,14,${r() * 0.22})`; g.save(); g.globalCompositeOperation = 'source-atop'; g.fill(); g.restore(); }
    const res = { cv, OX, OY, W, H }; FS.set(key, res); return res; }
  function fossil(ctx, t, o = {}) { const s = o.s ?? 1, sp = fossilSprite(o.base !== false); ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s); ctx.drawImage(sp.cv, -sp.OX, -sp.OY, sp.W, sp.H); ctx.restore(); }

  // ======================================================================= YAKUT HORSE: stocky, shaggy cream/dun coat, dark long mane + fringe, feathered legs. origin = feet; ≈ 380 tall
  const HS = new Map();
  const COAT = { d: '#6e5a44', m: '#b49a78', l: '#dccab0', t: '#f6ecda' };
  function horseBody() { if (HS.has('b')) return HS.get('b');
    const OX = 300, OY = 340, W = 600, H = 380, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const T = [[-200, -200], [-186, -258], [-120, -282], [-20, -282], [70, -290], [130, -300], [160, -276], [168, -220], [140, -168], [60, -150], [-60, -148], [-160, -156], [-200, -176]];
    const P = smooth(T), inside = (x, y) => g.isPointInPath(P, (x + OX) * SC, (y + OY) * SC), r = rng(31);
    g.fillStyle = rad(g, -40, -280, 10, 260, [[0, COAT.l], [0.5, COAT.m], [1, COAT.d]], -40, -20); g.fill(P);
    const L = []; for (let y = -300; y < -140; y += 6) for (let x = -220; x < 180; x += 6) { const jx = x + (r() - 0.5) * 6, jy = y + (r() - 0.5) * 6; if (inside(jx, jy)) L.push([jx, jy, r()]); }
    L.sort((a, b) => b[1] - a[1]);
    for (const [x, y, q] of L) { const v = clamp((y + 290) / 140), lk = clamp(0.95 - Math.hypot(x + 60, y + 330) / 360 - 0.3 * v);
      lock(g, x, y, Math.PI / 2 + 0.25 + (q - 0.5) * 0.5, (10 + 22 * v + q * 10), 7 + q * 4, mix(COAT.d, COAT.m, lk), lk > 0.5 ? mix(COAT.l, COAT.t, (lk - 0.5) * 2) : mix(COAT.m, COAT.l, lk * 2), lk, Math.floor(q * 1e6)); }
    for (let x = -196; x < 150; x += 4) { const q = r(); lock(g, x, -176 + Math.abs(x + 20) * 0.08 - r() * 16, Math.PI / 2 + 0.15, 22 + q * 26, 8, mix(COAT.d, COAT.m, 0.5), mix(COAT.m, COAT.l, 0.3 + q * 0.4), 0.2, Math.floor(q * 1e6)); }   // belly fringe
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lin(g, 0, -300, 0, -120, [[0, 'rgba(255,240,215,.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(30,18,6,.45)']]); g.fillRect(-260, -320, 460, 220);
    g.fillStyle = lin(g, -220, 0, -60, 0, [[0, 'rgba(30,18,6,.35)'], [1, 'rgba(30,18,6,0)']]); g.fillRect(-260, -320, 220, 220); g.restore();
    const res = { cv, OX, OY, W, H }; HS.set('b', res); return res; }
  function horseHead() { if (HS.has('h')) return HS.get('h');
    // head + neck in local space: poll at (0,0); neck goes back-down to the withers, muzzle forward-down
    const OX = 200, OY = 120, W = 360, H = 360, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const NK = [[-150, 150], [-120, 60], [-60, 0], [-10, -16], [30, -6], [70, 30], [104, 76], [112, 100], [96, 116], [64, 110], [30, 84], [0, 70], [-30, 110], [-60, 190], [-130, 210]];
    const P = smooth(NK), inside = (x, y) => g.isPointInPath(P, (x + OX) * SC, (y + OY) * SC), r = rng(77);
    g.fillStyle = rad(g, 0, 10, 5, 200, [[0, COAT.t], [0.4, COAT.l], [1, COAT.d]], -20, -20); g.fill(P);
    const L = []; for (let y = -20; y < 220; y += 5) for (let x = -160; x < 120; x += 5) { const jx = x + (r() - 0.5) * 5, jy = y + (r() - 0.5) * 5; if (inside(jx, jy)) L.push([jx, jy, r()]); }
    L.sort((a, b) => b[1] - a[1]);
    for (const [x, y, q] of L) { const muzzle = x > 50, lk = clamp(0.9 - Math.hypot(x + 10, y + 30) / 300); const len = muzzle ? 5 + q * 4 : 12 + q * 12 + (x < -40 ? 10 : 0);
      lock(g, x, y, Math.PI / 2 + (muzzle ? -0.4 : 0.35) + (q - 0.5) * 0.5, len, 5 + q * 3, mix(COAT.d, COAT.m, lk), lk > 0.5 ? mix(COAT.l, COAT.t, (lk - 0.5) * 2) : mix(COAT.m, COAT.l, lk * 2), lk, Math.floor(q * 1e6)); }
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rad(g, 96, 96, 2, 46, [[0, 'rgba(50,34,24,.75)'], [1, 'rgba(50,34,24,0)']]); g.fillRect(40, 40, 100, 100);   // dark soft muzzle
    g.fillStyle = lin(g, 0, 60, 0, 220, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(30,18,6,.35)']]); g.fillRect(-200, 40, 340, 200); g.restore();
    g.beginPath(); g.ellipse(98, 84, 7, 5, 0.7, 0, TAU); g.fillStyle = '#1e140e'; g.fill();   // nostril
    for (let k = 0; k < 40; k++) lock(g, 40 + r() * 50, 100 + r() * 12, Math.PI / 2 - 0.2, 12 + r() * 12, 4, COAT.m, COAT.l, 0.2, k * 13 + 1);   // chin beard
    const res = { cv, OX, OY, W, H }; HS.set('h', res); return res; }
  function horse(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s); const trot = o.trot ? t * o.trot * TAU : 0, tr = o.trot ? 1 : 0;
    const wk = o.walk ?? 0; const bob = tr ? -Math.abs(Math.sin(trot)) * 10 : wk ? -Math.abs(Math.sin(t * wk * TAU * 2)) * 3.5 : Math.sin(t * 1.7) * 1.5;
    const GAIT = { '-130': 0, '96': 0.25, '-160': 0.5, '70': 0.75 };
    ctx.save(); ctx.filter = 'blur(12px)'; ctx.beginPath(); ctx.ellipse(0, 2, 220, 22, 0, 0, TAU); ctx.fillStyle = 'rgba(8,6,16,.42)'; ctx.fill(); ctx.restore();
    // legs: shaded columns with hairy feathering over the hooves
    for (const [x, ph, far] of [[-130, 0, 1], [96, Math.PI, 1], [-160, Math.PI, 0], [70, 0, 0]]) { ctx.save(); ctx.translate(x + far * 18, -168 + bob); if (wk) { const p = ((t * wk + GAIT[String(x)]) % 1 + 1) % 1; let a, lift = 0; if (p < 0.62) a = 0.3 - (p / 0.62) * 0.6; else { const q = (p - 0.62) / 0.38; a = -0.3 + ease.inOut(q) * 0.6; lift = Math.sin(Math.PI * q); } ctx.rotate(a); ctx.scale(1, 1 - lift * 0.14); } else ctx.rotate(tr ? Math.sin(trot + ph) * 0.42 : 0); const base = far ? '#5a4a38' : '#8a7458';
      { const w0 = far ? 22 : 25; ctx.beginPath(); ctx.moveTo(-w0, -14); ctx.bezierCurveTo(-w0 - 4, 40, -w0 * 0.55, 70, -w0 * 0.6, 96); ctx.quadraticCurveTo(-w0 * 0.75, 104, -w0 * 0.55, 150); ctx.lineTo(w0 * 0.55, 150); ctx.quadraticCurveTo(w0 * 0.7, 104, w0 * 0.6, 96); ctx.bezierCurveTo(w0 * 0.6, 70, w0 + 4, 40, w0, -14); ctx.closePath();
        ctx.fillStyle = lin(ctx, -w0, 0, w0, 0, [[0, shade(base, 0.25)], [0.35, base], [0.8, shade(base, -0.45)], [1, shade(base, -0.3)]]); ctx.fill();
        const rq = rng(Math.round(x) + 3); for (let k = 0; k < 50; k++) lock(ctx, (rq() - 0.5) * w0 * 1.8, -14 + rq() * 60, Math.PI / 2 + (rq() - 0.5) * 0.3, 18 + rq() * 18, 6, shade(base, -0.3), shade(base, 0.2), far ? 0 : 0.3, k * 5 + x); }
      const rr2 = rng(Math.round(x) + 7); for (let k = 0; k < 40; k++) lock(ctx, -18 + rr2() * 36, 108 + rr2() * 22, Math.PI / 2 + (rr2() - 0.5) * 0.4, 18 + rr2() * 14, 6, far ? '#3a2c20' : '#6e5a44', far ? '#5a4a38' : '#e8dcc4', far ? 0 : 0.4, k * 11 + x);
      ctx.beginPath(); rr(ctx, -17, 148, 34, 12, 4); ctx.fillStyle = '#1a1410'; ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(0, bob);
    // tail: long dark locks, swishing
    const sw = Math.sin(t * 2.3) * 0.2; ctx.save(); ctx.translate(-196, -250); ctx.rotate(0.3 + sw); const rt = rng(5); for (let k = 0; k < 70; k++) lock(ctx, (rt() - 0.5) * 16, rt() * 10, Math.PI / 2 + 0.25 + (rt() - 0.5) * 0.35, 110 + rt() * 60, 8, '#2a1e14', mix('#4a3828', '#8a7458', rt()), 0.3, k * 17 + 3); ctx.restore();
    if (o.tail) o.tail(ctx, t);
    const sp = horseBody(); ctx.drawImage(sp.cv, -sp.OX, -sp.OY, sp.W, sp.H);
    if (o.rider) { ctx.save(); ctx.translate(-34, -272); o.rider(ctx, t); ctx.restore(); }
    // neck + head (nods while talking), mane over the crest, long fringe over the eyes
    const nod = Math.sin(t * 1.4) * 0.03 + talk * 0.05; const hd = horseHead(); ctx.save(); ctx.translate(196, -356); ctx.rotate(nod); ctx.drawImage(hd.cv, -hd.OX, -hd.OY, hd.W, hd.H);
    const jaw = clamp(talk) * 14; ctx.beginPath(); ctx.moveTo(40, 92); ctx.quadraticCurveTo(80, 104 + jaw, 108, 104 + jaw * 0.8); ctx.quadraticCurveTo(96, 118 + jaw, 56, 110 + jaw * 0.5); ctx.closePath(); ctx.fillStyle = '#6a5440'; ctx.fill();
    if (jaw > 2) { ctx.beginPath(); ctx.moveTo(60, 100); ctx.quadraticCurveTo(86, 104 + jaw * 0.6, 106, 100 + jaw * 0.4); ctx.lineTo(108, 98); ctx.closePath(); ctx.fillStyle = '#3a1418'; ctx.fill(); }
    if (o.straw && talk < 0.05) { ctx.beginPath(); ctx.moveTo(100, 100); ctx.lineTo(150, 118 + Math.sin(t * 5) * 4); ctx.moveTo(102, 98); ctx.lineTo(146, 90 + Math.sin(t * 5 + 1) * 4); ctx.strokeStyle = '#e8d070'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); }
    const blink = ((t + 0.7) % 3.6) < 0.12 ? 0.15 : 1; ctx.beginPath(); ctx.ellipse(22, 22, 10, 8 * blink, -0.3, 0, TAU); ctx.fillStyle = rad(ctx, 22, 22, 1, 10, [[0, '#4a2c18'], [0.6, '#140c08'], [1, '#080402']]); ctx.fill(); ctx.beginPath(); ctx.arc(19, 19, 2.8, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
    for (const [x, c] of [[-26, '#4a3828'], [-8, '#8a7458']]) { ctx.beginPath(); ctx.moveTo(x, -8); ctx.quadraticCurveTo(x - 14, -52, x - 2, -66); ctx.quadraticCurveTo(x + 16, -42, x + 16, -8); ctx.fillStyle = lin(ctx, x - 10, -60, x + 14, -10, [[0, shade(c, 0.3)], [1, shade(c, -0.3)]]); ctx.fill(); }
    const rf = rng(17); for (let k = 0; k < 60; k++) lock(ctx, -20 + rf() * 34, -12 + rf() * 6, Math.PI / 2 - 0.7 + Math.sin(t * 1.3 + k) * 0.05, 40 + rf() * 30, 7, '#2a1e14', mix('#3a2c20', '#7a644c', rf()), 0.3, k * 19 + 2);   // fringe over the eyes
    const rm = rng(23); for (let k = 0; k < 150; k++) { const u = rm(), x = -30 - u * 170, y = 10 + u * u * 150 - u * 40; lock(ctx, x, y, Math.PI / 2 + 0.5 + (rm() - 0.5) * 0.4 + Math.sin(t * 1.5 + k) * 0.04, 40 + rm() * 50, 8, '#1e140c', mix('#3a2c20', '#6e5a44', rm()), 0.25, k * 23 + 5); }   // mane
    ctx.restore(); ctx.restore(); ctx.restore();
  }

  // ======================================================================= PENGUIN (Adélie-style), bigger, glossy 3D. origin = feet; ≈ 170 tall at s = 1
  function penguin(ctx, t, o = {}, talk = 0) { const s = (o.s ?? 1) * 1.6; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const wave = o.wave ? Math.sin(t * 9) * 0.7 : 0, bob = Math.sin(t * 3 + (o.seed ?? 0)) * 0.8;
    if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(4px)'; ctx.beginPath(); ctx.ellipse(2, 1, 30, 6, 0, 0, TAU); ctx.fillStyle = 'rgba(8,10,24,.4)'; ctx.fill(); ctx.restore(); }
    for (const x of [-11, 11]) { ctx.beginPath(); ctx.moveTo(x - 12, 0); ctx.quadraticCurveTo(x - 10, -8, x, -8); ctx.quadraticCurveTo(x + 12, -7, x + 14, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, -8, 0, 0, [[0, '#ffb05a'], [1, '#d8661a']]); ctx.fill(); }
    ctx.save(); ctx.translate(0, bob);
    // flippers (behind)
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 22, -50); ctx.rotate(sx * (0.28 + (sx > 0 ? wave + (o.wave ? 0.9 : 0) : 0))); if (sx > 0 && o.wave) ctx.rotate(-1.6);
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(sx * 10, 14, sx * 4, 34); ctx.quadraticCurveTo(-2, 20, -4, 0); ctx.ellipse(0, 16, 7, 20, 0, 0, TAU); ctx.fillStyle = lin(ctx, -7, 0, 7, 0, [[0, '#3a4258'], [1, '#0a0c14']]); ctx.fill(); ctx.restore(); }
    // body: black back, white belly, soft volume
    ctx.beginPath(); ctx.ellipse(0, -40, 26, 40, 0, 0, TAU); ctx.fillStyle = rad(ctx, -8, -58, 2, 50, [[0, '#4a5470'], [0.5, '#1a1e2c'], [1, '#05060a']]); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, -33, 19, 31, 0, 0, TAU); ctx.fillStyle = rad(ctx, -2, -42, 2, 36, [[0, '#ffffff'], [0.6, '#eef2f8'], [1, '#a8b4c8']]); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(3, -33, 19, 31, 0, 0, TAU); ctx.clip(); const rf = rng(3); ctx.strokeStyle = 'rgba(120,140,170,.25)'; ctx.lineWidth = 0.8; for (let k = 0; k < 40; k++) { const x = -14 + rf() * 32, y = -60 + rf() * 54; ctx.beginPath(); ctx.arc(x, y, 3, 0.3, 2.8); ctx.stroke(); } ctx.restore();
    // head with the white eye ring
    ctx.beginPath(); ctx.ellipse(1, -86, 19, 18, 0, 0, TAU); ctx.fillStyle = rad(ctx, -6, -94, 2, 24, [[0, '#4a5470'], [0.5, '#1a1e2c'], [1, '#05060a']]); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, -96, 7, 4, -0.5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
    const bl = ((t + (o.seed ?? 0)) % 2.8) < 0.12 ? 0.2 : 1;
    for (const sx of [-1, 1]) { const ex = sx * 7 + 3, ey = -88; ctx.beginPath(); ctx.ellipse(ex, ey, 6.4, 6.4 * bl, 0, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.beginPath(); ctx.ellipse(ex + 0.6, ey, 3.4, 3.4 * bl, 0, 0, TAU); ctx.fillStyle = '#0a0a10'; ctx.fill(); ctx.beginPath(); ctx.arc(ex - 0.6, ey - 1.6, 1.2 * bl, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(4, -82); ctx.quadraticCurveTo(14, -82, 20, -77 + talk * 2); ctx.lineTo(4, -75 + talk * 5); ctx.closePath(); ctx.fillStyle = lin(ctx, 4, -82, 20, -74, [[0, '#2a2028'], [0.5, '#e8762a'], [1, '#b84a10']]); ctx.fill();
    if (o.scarf) { ctx.beginPath(); rr(ctx, -18, -70, 38, 10, 5); ctx.fillStyle = lin(ctx, 0, -70, 0, -60, [[0, '#ff5a5a'], [1, '#b81a26']]); ctx.fill(); ctx.beginPath(); rr(ctx, 10, -64, 9, 22, 4); ctx.fill(); }
    ctx.restore(); ctx.restore(); }
  return { fossil, horse, penguin };
}
