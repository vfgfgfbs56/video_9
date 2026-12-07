// elephant.mjs — v2 realistic Asian elephant (key light upper-left, like the mammoths).
// One solid silhouette (body + head + near legs) lit as a volume: barrel shading, shoulder/thigh muscles, cylindrical
// legs, twin head domes, rim light, crackled skin, blotchy pigment, pink depigmented freckles, dust on the legs.
// Far legs sit behind in shade; the ear (small, folded top edge), trunk (tapered, ringed, curled tip), tail, eye and
// mouth are drawn live. Origin = ground under the body centre, facing right. o.s scale, o.flip faces left.
import { createCanvas, Path2D } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeElephant(K, M2) {
  const { clamp, TAU, rng } = K;
  const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const rad = (g, x, y, r0, r1, st, ox = 0, oy = 0) => { const q = g.createRadialGradient(x + ox, y + oy, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const smooth = P => { const p = new Path2D(), n = P.length; p.moveTo(...P[0]);
    for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    p.closePath(); return p; };
  const SC = 2, CACHE = new Map();
  const SK = { hi: '#aaa29b', l: '#958c85', m: '#7a716a', d: '#57504a', dd: '#38322e' };

  // fine crackled skin + blotchy pigment inside the current clip
  function skinTex(g, x0, y0, x1, y1, seed, o = {}) { const r = rng(seed);
    g.save(); g.filter = 'blur(10px)';
    for (let i = 0; i < (o.blot ?? 60); i++) { g.beginPath(); g.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 14 + r() * 40, 8 + r() * 26, r() * 3, 0, TAU);
      g.fillStyle = r() < 0.5 ? `rgba(40,30,24,${0.05 + r() * 0.07})` : `rgba(255,245,235,${0.04 + r() * 0.05})`; g.fill(); }
    g.restore();
    for (let i = 0; i < (o.n ?? 3000); i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), L = 2 + r() * 4, a = (o.dir ?? 0) + (r() - 0.5) * 3.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.strokeStyle = `rgba(28,22,18,${0.05 + r() * 0.08})`; g.lineWidth = 0.5 + r() * 0.5; g.stroke();
      if (r() < 0.5) { g.beginPath(); g.moveTo(x + 0.8, y - 1); g.lineTo(x + Math.cos(a) * L + 0.8, y + Math.sin(a) * L - 1); g.strokeStyle = `rgba(255,248,240,${0.05 + r() * 0.05})`; g.lineWidth = 0.6; g.stroke(); } } }
  // a soft skin fold: dark crease with a lit lip above it
  const fold = (g, pts, a = 0.3, w = 2.2) => { const tr = () => { g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else pts.slice(1).forEach(p => g.lineTo(...p)); };
    g.save(); g.filter = 'blur(0.8px)'; tr(); g.strokeStyle = `rgba(26,20,16,${a})`; g.lineWidth = w; g.stroke();
    g.translate(1.2, -2.2); tr(); g.strokeStyle = `rgba(255,246,236,${a * 0.45})`; g.lineWidth = w * 0.7; g.stroke(); g.restore(); };
  const freckles = (g, x, y, rx, ry, n, seed, a = 0.5) => { const r = rng(seed); g.save(); g.filter = 'blur(2px)';
    for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * rx * 2, y + (r() - 0.5) * ry * 2, 2 + r() * 6, 1.5 + r() * 4, r() * 3, 0, TAU); g.fillStyle = `rgba(208,156,140,${a * (0.4 + r() * 0.6)})`; g.fill(); } g.restore(); };
  const softBlob = (g, x, y, rx, ry, col) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = rad(g, 0, 0, 0, rx, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]); g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };

  // near silhouette: back → head → jaw → chest → front leg → belly → hind leg → rump
  const SIL = [[-262, -200], [-252, -250], [-222, -292], [-170, -320], [-100, -336], [-20, -340], [60, -332], [118, -320], [158, -318],
    [188, -338], [216, -356], [244, -362], [262, -354], [282, -364], [304, -356], [322, -332], [332, -298], [336, -264], [334, -236],
    [320, -208], [298, -194], [270, -188], [246, -190], [224, -182], [210, -164],
    [206, -126], [203, -80], [201, -40], [204, -16], [210, -5], [214, 0], [176, 0], [136, 0], [128, -4], [131, -16], [135, -42], [138, -84], [136, -124],
    [116, -144], [60, -138], [0, -134], [-60, -136], [-108, -146],
    [-120, -120], [-124, -74], [-127, -38], [-124, -15], [-118, -5], [-114, 0], [-160, 0], [-206, 0], [-212, -5], [-216, -18], [-219, -46], [-226, -96], [-240, -140], [-256, -172]];
  const LEGS = [[133, 212, -150], [-218, -120, -150]];   // near legs: x range + top

  function bodySprite() { if (CACHE.has('b')) return CACHE.get('b');
    const OX = 300, OY = 390, W = 680, H = 410, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const P = smooth(SIL);
    g.fillStyle = lin(g, 0, -360, 0, 0, [[0, '#b2a89e'], [0.22, '#9a9088'], [0.5, '#7a7069'], [0.6, '#4e4741'], [0.68, '#6e655e'], [1, '#544c45']]); g.fill(P);
    g.save(); g.clip(P);
    // barrel: lit upper-left, falls off to the belly
    softBlob(g, -70, -290, 240, 100, 'rgba(255,250,242,.3)'); softBlob(g, 40, -170, 280, 60, 'rgba(14,10,8,.28)');
    g.save(); g.beginPath(); g.ellipse(-20, -238, 260, 118, 0, 0, TAU); g.clip(); g.fillStyle = lin(g, 0, -300, 0, -120, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(24,18,14,.12)'], [1, 'rgba(24,18,14,.45)']]); g.fillRect(-300, -360, 600, 260); g.restore();
    softBlob(g, -30, -136, 170, 22, 'rgba(18,12,10,.45)');          // belly AO between legs
    // shoulder and thigh muscles
    softBlob(g, 170, -250, 70, 80, 'rgba(255,250,242,.16)'); softBlob(g, -190, -250, 70, 80, 'rgba(255,250,242,.13)');
    softBlob(g, 118, -220, 16, 80, 'rgba(20,14,10,.22)'); softBlob(g, -132, -220, 16, 80, 'rgba(20,14,10,.2)');
    // legs: cylinders (light left, dark right), knee bags, dust at the feet
    for (const [a, b, top] of LEGS) { const w = b - a;
      g.fillStyle = lin(g, a, 0, b, 0, [[0, 'rgba(255,248,240,.05)'], [0.25, 'rgba(255,248,240,.14)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(20,14,10,.42)']]); g.fillRect(a - 4, top, w + 8, -top);
      for (let j = 0; j < 7; j++) fold(g, [[a + 2, -88 + j * 6], [a + w / 2, -84 + j * 6 + (j % 2) * 2], [b - 2, -88 + j * 6]], 0.16, 1.6);
      for (let j = 0; j < 4; j++) fold(g, [[a + 2, -26 + j * 5], [a + w / 2, -23 + j * 5], [b - 2, -26 + j * 5]], 0.14, 1.4);
      g.fillStyle = lin(g, 0, -60, 0, 0, [[0, 'rgba(120,92,62,0)'], [1, 'rgba(120,92,62,.38)']]); g.fillRect(a - 4, -60, w + 8, 60); }
    // neck and head: dark neck under the ear, twin domes lit, deep temple, face folds
    softBlob(g, 200, -240, 60, 70, 'rgba(20,14,10,.35)');
    softBlob(g, 242, -338, 40, 26, 'rgba(255,250,242,.3)'); softBlob(g, 290, -342, 34, 22, 'rgba(255,250,242,.28)');
    softBlob(g, 268, -300, 26, 20, 'rgba(20,14,10,.22)');
    softBlob(g, 330, -280, 30, 60, 'rgba(20,14,10,.18)');
    skinTex(g, -280, -380, 350, 10, 11, { n: 9000, blot: 110 });
        for (let k = 0; k < 5; k++) fold(g, [[274 + k * 2, -262 + k * 8], [296, -258 + k * 8], [318, -262 + k * 8]], 0.2, 1.4);  // under the eye
    freckles(g, 316, -280, 18, 50, 46, 3, 0.6); freckles(g, 280, -350, 30, 12, 26, 4, 0.45); freckles(g, 220, -230, 16, 30, 18, 6, 0.35);
    // rim light along the back
    g.save(); g.translate(-3, 4); g.lineWidth = 10; g.strokeStyle = lin(g, 0, -362, 0, -240, [[0, 'rgba(255,250,240,.32)'], [1, 'rgba(255,250,240,0)']]); g.filter = 'blur(3px)'; g.stroke(P); g.restore();
    g.restore();
    g.save(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(30,24,20,.45)'; g.stroke(P); g.restore();
    // toenails
    for (const [a, b] of LEGS) for (let k = 0; k < 3; k++) { const x = a + 14 + k * (b - a - 28) / 2; g.beginPath(); g.ellipse(x, -1, 9, 7, 0, Math.PI, 0); g.fillStyle = lin(g, 0, -8, 0, 0, [[0, 'rgba(226,214,192,.85)'], [1, 'rgba(170,150,124,.85)']]); g.fill(); g.strokeStyle = 'rgba(60,48,36,.35)'; g.lineWidth = 0.8; g.stroke(); }
    const res = { cv, OX, OY, W, H }; CACHE.set('b', res); return res; }

  // far legs (behind the body, in shade)
  function farLeg() { if (CACHE.has('f')) return CACHE.get('f');
    const OX = 50, OY = 220, W = 100, H = 230, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const P = smooth([[-38, -215], [36, -215], [36, -100], [34, -50], [36, -18], [42, -4], [44, 0], [0, 0], [-42, 0], [-40, -4], [-36, -18], [-37, -50], [-39, -100]]);
    g.fillStyle = lin(g, -40, 0, 40, 0, [[0, '#615952'], [0.4, '#544c46'], [1, '#2e2925']]); g.fill(P);
    g.save(); g.clip(P); skinTex(g, -45, -220, 45, 0, 41, { n: 500, blot: 10 }); g.fillStyle = lin(g, 0, -215, 0, -110, [[0, 'rgba(10,8,6,.6)'], [1, 'rgba(10,8,6,0)']]); g.fillRect(-45, -220, 90, 110);
    for (let j = 0; j < 6; j++) fold(g, [[-36, -86 + j * 6], [0, -82 + j * 6], [36, -86 + j * 6]], 0.14, 1.4); g.restore();
    const res = { cv, OX, OY, W, H }; CACHE.set('f', res); return res; }

  // ear: anchored at its front edge, folded lighter top rim, pink freckles
  function earSprite() { if (CACHE.has('e')) return CACHE.get('e');
    const OX = 130, OY = 20, W = 150, H = 200, cv = createCanvas(W * SC, H * SC), g = cv.getContext('2d'); g.scale(SC, SC); g.translate(OX, OY);
    const P = smooth([[0, 0], [-30, -9], [-70, -7], [-100, 10], [-114, 42], [-110, 82], [-96, 120], [-72, 150], [-44, 166], [-22, 156], [-10, 122], [-4, 80], [2, 40]]);
    g.fillStyle = rad(g, -50, 50, 6, 140, [[0, '#857c74'], [0.6, '#6c635c'], [1, '#4a433e']]); g.fill(P);
    g.save(); g.clip(P); skinTex(g, -120, -15, 10, 170, 21, { n: 900, blot: 16, dir: 1.3 });
    for (let k = 0; k < 5; k++) fold(g, [[-26 - k * 16, 4], [-34 - k * 18, 70], [-28 - k * 12, 146]], 0.13, 1.6);
    g.lineWidth = 12; g.strokeStyle = 'rgba(190,146,130,.2)'; g.stroke(P); freckles(g, -96, 80, 18, 70, 40, 7, 0.55);
    g.fillStyle = lin(g, 0, 0, -120, 0, [[0, 'rgba(10,8,6,.38)'], [0.35, 'rgba(10,8,6,0)']]); g.fillRect(-120, -15, 130, 190);
    g.beginPath(); g.moveTo(-4, 2); g.bezierCurveTo(-40, -16, -96, -6, -112, 36); g.lineTo(-102, 40); g.bezierCurveTo(-88, 10, -44, 2, -6, 14); g.closePath();
    g.fillStyle = 'rgba(255,248,238,.10)'; g.fill(); fold(g, [[-6, 14], [-60, 4], [-102, 40]], 0.22, 1.4);
    g.restore();
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(30,24,20,.45)'; g.stroke(P);
    const res = { cv, OX, OY, W, H }; CACHE.set('e', res); return res; }

  // trunk: tapered tube hanging along a swaying spine; ring wrinkles, freckled base, finger tip curling forward
  function trunk(ctx, t, talk) { const sw = Math.sin(t * 0.9) * 0.1 + Math.sin(t * 2.3) * 0.025 + talk * 0.05; const pts = []; let x = 296, y = -290, a = Math.PI / 2 - 0.14; const N = 30, step = 9.2;
    for (let i = 0; i <= N; i++) { pts.push([x, y, a]); const u = i / N; a += (0.006 + sw * 0.05) * (1 - u) + (u > 0.78 ? -0.17 * (u - 0.78) * 4.5 : 0); x += Math.cos(a) * step; y += Math.sin(a) * step; }
    const wd = u => 78 * Math.pow(1 - u, 1.25) + 17 * u;
    const L = [], R = []; pts.forEach(([px, py, pa], i) => { const w = wd(i / N) / 2, nx = Math.cos(pa + Math.PI / 2), ny = Math.sin(pa + Math.PI / 2); L.push([px + nx * w, py + ny * w]); R.push([px - nx * w, py - ny * w]); });
    const path = () => { ctx.beginPath(); ctx.moveTo(...L[0]); for (let i = 1; i < L.length; i++) { const m = [(L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2]; ctx.quadraticCurveTo(...L[i - 1], ...m); } ctx.lineTo(...L[L.length - 1]);
      const tp = pts[N]; ctx.quadraticCurveTo(tp[0] + Math.cos(tp[2]) * 12, tp[1] + Math.sin(tp[2]) * 12, ...R[R.length - 1]);
      for (let i = R.length - 2; i >= 0; i--) { const m = [(R[i + 1][0] + R[i][0]) / 2, (R[i + 1][1] + R[i][1]) / 2]; ctx.quadraticCurveTo(...R[i + 1], ...m); } ctx.lineTo(...R[0]); ctx.closePath(); };
    path(); ctx.fillStyle = lin(ctx, 0, -300, 0, -60, [[0, '#8e857e'], [0.35, '#857c75'], [1, SK.m]]); ctx.fill();
    ctx.save(); path(); ctx.clip(); const ramp = i => clamp((pts[Math.min(i, N)][1] + 232) / 46);
    for (let i = 0; i < N; i++) { const q = L[i], r = R[i]; const gr = ctx.createLinearGradient(r[0], r[1], q[0], q[1]);
      gr.addColorStop(0, 'rgba(255,248,240,.20)'); gr.addColorStop(0.35, 'rgba(255,248,240,.06)'); gr.addColorStop(0.7, 'rgba(20,14,10,.12)'); gr.addColorStop(1, 'rgba(20,14,10,.5)');
      ctx.globalAlpha = ramp(i); ctx.beginPath(); ctx.moveTo(...L[i]); ctx.lineTo(...L[i + 1]); ctx.lineTo(...R[i + 1]); ctx.lineTo(...R[i]); ctx.closePath(); ctx.fillStyle = gr; ctx.fill(); } ctx.globalAlpha = 1;
    for (let i = 1; i < N; i++) for (let k = 0; k < 3; k++) { const f = k / 3, p0 = L[i - 1], p1 = R[i - 1], q0 = L[i], q1 = R[i]; const ax = p0[0] + (q0[0] - p0[0]) * f, ay = p0[1] + (q0[1] - p0[1]) * f, bx = p1[0] + (q1[0] - p1[0]) * f, by = p1[1] + (q1[1] - p1[1]) * f;
      const al = (0.1 + 0.16 * Math.abs(Math.sin(i * 1.7 + k * 2.1))) * ramp(i);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2 + 2, (ay + by) / 2 + 4, bx, by); ctx.strokeStyle = `rgba(28,22,18,${al})`; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax, ay - 1.6); ctx.quadraticCurveTo((ax + bx) / 2 + 2, (ay + by) / 2 + 2.4, bx, by - 1.6); ctx.strokeStyle = `rgba(255,246,236,${al * 0.4})`; ctx.lineWidth = 0.9; ctx.stroke(); }
    const r = rng(5); ctx.filter = 'blur(1.5px)'; for (let i = 0; i < 40; i++) { const p = pts[Math.floor(9 + r() * 8)]; ctx.beginPath(); ctx.ellipse(p[0] + (r() - 0.5) * 44, p[1] + (r() - 0.5) * 16, 2 + r() * 4, 1.5 + r() * 3, 0, 0, TAU); ctx.fillStyle = 'rgba(210,158,142,.5)'; ctx.fill(); } ctx.filter = 'none';
    ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(150, -205, 300, 400); ctx.clip(); path(); ctx.strokeStyle = 'rgba(30,24,20,.42)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    const tp = pts[N]; ctx.beginPath(); ctx.ellipse(tp[0] + Math.cos(tp[2]) * 6, tp[1] + Math.sin(tp[2]) * 6, 6, 4, tp[2], 0, TAU); ctx.fillStyle = '#3e3732'; ctx.fill(); }

  const TX = 200, TY = -310, TW = 240, TH = 330, TS = 3; let TCV = null;
  function elephant(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const breathe = Math.sin(t * 1.2) * 1.4;
    ctx.save(); ctx.filter = 'blur(16px)'; ctx.beginPath(); ctx.ellipse(30, 4, 330, 24, 0, 0, TAU); ctx.fillStyle = 'rgba(10,8,6,.38)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.filter = 'blur(5px)'; for (const x of [-168, 174, -120, 214]) { ctx.beginPath(); ctx.ellipse(x, 1, 52, 8, 0, 0, TAU); ctx.fillStyle = 'rgba(8,6,4,.5)'; ctx.fill(); } ctx.restore();
    const F = farLeg(); for (const x of [-132, 190]) ctx.drawImage(F.cv, x - F.OX, -F.OY, F.W, F.H);
    { const sw = Math.sin(t * 1.6) * 0.12; ctx.save(); ctx.translate(-256, -222); ctx.rotate(0.16 + sw); ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-7, 70, -3, 132); ctx.lineTo(3, 132); ctx.quadraticCurveTo(4, 70, 6, 0); ctx.fillStyle = lin(ctx, -6, 0, 6, 0, [[0, SK.m], [1, SK.dd]]); ctx.fill();
      for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.moveTo(0, 124); ctx.quadraticCurveTo(-6 + k * 0.8, 140, -9 + k * 1.2, 152 + (k % 3) * 4); ctx.strokeStyle = '#1e1a16'; ctx.lineWidth = 1.3; ctx.stroke(); } ctx.restore(); }
    ctx.save(); ctx.translate(0, breathe * 0.25);
    const B = bodySprite(); ctx.drawImage(B.cv, -B.OX, -B.OY, B.W, B.H);
    { const op = clamp(talk) * 12; ctx.beginPath(); ctx.moveTo(262, -200); ctx.quadraticCurveTo(278, -190 + op, 294, -196 + op * 0.5); ctx.quadraticCurveTo(280, -176 + op, 258, -186); ctx.closePath(); ctx.fillStyle = op > 2 ? '#5a2c28' : SK.d; ctx.fill(); ctx.strokeStyle = 'rgba(30,20,16,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    // trunk grows out of the face: painted offscreen, its root faded into the head so there is no seam
    { if (!TCV) TCV = createCanvas(TW * TS, TH * TS); const g = TCV.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, TW * TS, TH * TS);
      g.setTransform(TS, 0, 0, TS, -TX * TS, -TY * TS); trunk(g, t, clamp(talk));
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = lin(g, 0, -300, 0, -214, [[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,1)']]); g.fillRect(TX, TY, TW, TH); g.globalCompositeOperation = 'source-over';
      ctx.drawImage(TCV, TX, TY, TW, TH); }
    const fl = 1 - 0.1 * (0.5 + 0.5 * Math.sin(t * 1.4));
    ctx.save(); ctx.filter = 'blur(8px)'; ctx.beginPath(); ctx.ellipse(186, -250, 44 * fl, 70, 0.1, 0, TAU); ctx.fillStyle = 'rgba(10,8,6,.35)'; ctx.fill(); ctx.restore();
    { const E_ = earSprite(); ctx.save(); ctx.translate(234, -336); ctx.scale(fl, 1); ctx.rotate(-0.04); ctx.drawImage(E_.cv, -E_.OX, -E_.OY, E_.W, E_.H); ctx.restore(); }
    { const blink = ((t + 0.4) % 4.4) < 0.12 ? 0.15 : 1; const ex = 300, ey = -286;
      ctx.save(); ctx.filter = 'blur(3px)'; ctx.beginPath(); ctx.ellipse(ex, ey, 17, 12, -0.15, 0, TAU); ctx.fillStyle = 'rgba(20,14,10,.35)'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex, ey, 8, 5.6 * blink, -0.15, 0, TAU); ctx.fillStyle = rad(ctx, ex - 1, ey - 1, 1, 8, [[0, '#8a5424'], [0.55, '#2e1708'], [1, '#0c0604']]); ctx.fill(); ctx.strokeStyle = 'rgba(40,28,20,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
      if (blink > 0.5) { ctx.beginPath(); ctx.arc(ex - 3, ey - 2, 1.8, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(ex - 11, ey - 5); ctx.quadraticCurveTo(ex, ey - 11, ex + 10, ey - 4); ctx.strokeStyle = 'rgba(30,22,18,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = '#1e1814'; ctx.lineWidth = 1; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(ex - 7 + k * 3, ey - 5); ctx.lineTo(ex - 9 + k * 3.6, ey - 11); ctx.stroke(); } }
    ctx.restore();
    ctx.restore(); }
  return { elephant };
}
