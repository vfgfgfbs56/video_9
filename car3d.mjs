// car3d.mjs — a real little 3D renderer for the opening: a police car (lofted, smooth-shaded body, glass, wheels that
// spin and steer, roof light bar) drifts in, slides broadside, stops with a suspension rock, the door opens.
// Tyre marks, drift smoke, red/blue strobes with bloom and light spill on the ground. All drawn on the 1920×1080 stage.
//
// World: metres. X right, Y away from the camera, Z up. Ground z = 0. Camera fixed (perspective).

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const v3 = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbS = (c, a = 1) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
const mixc = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ------------------------------------------------------------------ camera
export function makeCam(o = {}) {
  const C = o.pos ?? [0, -8.7, 2.05], p = o.pitch ?? 0.1, F = o.f ?? 1500, X0 = o.x0 ?? 960, Y0 = o.y0 ?? 735;
  const cp = Math.cos(p), sp = Math.sin(p);
  const proj = P => { const r = sub(P, C); const xc = r[0], yc = r[1] * sp + r[2] * cp, zc = r[1] * cp - r[2] * sp; const z = Math.max(0.05, zc); return [X0 + F * xc / z, Y0 - F * yc / z, z]; };
  return { C, F, proj };
}

// ------------------------------------------------------------------ the model (car local: x forward, y left, z up)
const L2 = 2.45;
const xsSt = [-2.45, -2.4, -2.25, -1.95, -1.55, -1.25, -0.8, -0.3, 0.2, 0.7, 1.05, 1.45, 1.85, 2.15, 2.36, 2.45];
const halfW = x => 0.93 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 2.52, 6)), 0.22);
const deckH = x => { if (x > 1.05) { const u = (x - 1.05) / (L2 - 1.05); return 1.0 - 0.13 * u - 0.14 * Math.pow(u, 5); } if (x < -1.3) { const u = (-1.3 - x) / (L2 - 1.3); return 1.03 - 0.04 * u - 0.15 * Math.pow(u, 5); } return 1.0; };
const botZ = x => 0.27 + (Math.abs(x) > 2.2 ? 0.03 : 0);
// section profile from right-bottom over the top to left-bottom: [y, z] (+ a material tag per segment start)
function section(x) {
  const w = halfW(x), h = deckH(x), b = botZ(x);
  const R = [[-w * 0.9, b], [-w, b + 0.14], [-w, 0.6], [-w * 0.995, 0.8], [-w * 0.96, h - 0.06], [-w * 0.8, h], [-w * 0.35, h + 0.03]];
  const Lf = R.slice().reverse().map(([y, z]) => [-y, z]);
  return [...R, [0, h + 0.035], ...Lf];
}
const NP = 15; // points per section
const WHEELS = [[1.5, 1, 'FR'], [1.5, -1, 'FL'], [-1.45, 1, 'RR'], [-1.45, -1, 'RL']];   // [x, side(+1 = left/+y), name]
const WR = 0.37, WWID = 0.24;

// paint per quad: livery black ends / white doors + roof
const PAINT = { white: hex('#eef1f6'), black: hex('#121419'), trim: hex('#2a2d33'), chrome: hex('#c9ced6') };
function quadPaint(x, j) { // j = profile segment index (0..NP-2)
  const sideSeg = (j >= 1 && j <= 3) || (j >= NP - 5 && j <= NP - 3);
  if (j === 0 || j === NP - 2) return PAINT.trim;
  if (sideSeg && x > -1.3 && x < 1.05) return PAINT.white;
  return PAINT.black;
}

// ------------------------------------------------------------------ motion
/** pose of the car at scene time u (seconds since the car's start). Returns { pos, psi, roll, pitch, bounce, spin, steer, moving } */
export function carPose(u, o = {}) {
  const T = o.T ?? 1.75, end = o.end ?? [-1.15, 0.55], start = o.start ?? [-15.5, 3.4];
  const k = clamp(u / T);
  const prog = 1 - Math.pow(1 - k, 2.35);
  const x = lerp(start[0], end[0], prog), y = end[1] + (start[1] - end[1]) * Math.pow(1 - k, 2.2);
  // heading: nose a bit away while arriving, rear swings out (nose to the camera), damped back to the final angle
  const psiEnd = o.psiEnd ?? -0.42;
  let psi;
  if (u < 0) psi = 0.12;
  else if (k < 1) { const a = smooth(k / 0.62); psi = lerp(0.12, -1.25, a); if (k > 0.62) psi = lerp(-1.25, psiEnd - 0.12, smooth((k - 0.62) / 0.38)); }
  else { const v = u - T; psi = psiEnd - 0.12 * Math.exp(-v * 4) * Math.cos(v * 9); }
  // body roll (leans out of the turn) and the rock after the stop
  const v = u - T;
  const roll = k < 1 ? 0.075 * Math.sin(Math.PI * k) : 0.06 * Math.exp(-v * 3.2) * Math.sin(v * 13);
  const pitch = k < 1 ? -0.02 * Math.sin(Math.PI * k) : -0.045 * Math.exp(-v * 3.6) * Math.cos(v * 12);
  const bounce = k < 1 ? 0 : -0.035 * Math.exp(-v * 3.5) * Math.sin(v * 12);
  const dist = (start[0] - end[0]) * -prog; // metres travelled (approx)
  const spin = -Math.abs(dist) / WR + (k < 1 ? 0 : 0);
  const velAng = Math.atan2(-(start[1] - end[1]) * 2.2 * Math.pow(1 - k, 1.2) * 0.2, 1);
  const steer = k < 1 ? clamp((velAng - psi) * 0.55, -0.55, 0.55) : clamp(0.38 * Math.exp(-v * 2), -0.55, 0.55);
  return { pos: [x, y, 0], psi, roll, pitch, bounce, spin, steer, moving: k < 1, k };
}

function xform(pose) {
  const cy = Math.cos(pose.psi), sy = Math.sin(pose.psi), cr = Math.cos(pose.roll), sr = Math.sin(pose.roll), cp = Math.cos(pose.pitch), sp = Math.sin(pose.pitch);
  const body = P => { // pitch about y, roll about x, yaw about z, then translate (pivot at z = 0.55)
    let [x, y, z] = P; z -= 0.55;
    let x1 = x * cp + z * sp, z1 = -x * sp + z * cp; x = x1; z = z1;
    let y1 = y * cr - z * sr; z1 = y * sr + z * cr; y = y1; z = z1;
    x1 = x * cy - y * sy; y1 = x * sy + y * cy;
    return [pose.pos[0] + x1, pose.pos[1] + y1, z + 0.55 + pose.bounce];
  };
  const flat = P => { const [x, y, z] = P; return [pose.pos[0] + x * cy - y * sy, pose.pos[1] + x * sy + y * cy, z]; };
  const dir = D => { let [x, y, z] = D; let x1 = x * cp + z * sp, z1 = -x * sp + z * cp; x = x1; z = z1; let y1 = y * cr - z * sr; z1 = y * sr + z * cr; y = y1; z = z1; return [x * cy - y * sy, x * sy + y * cy, z]; };
  return { body, flat, dir };
}

// ------------------------------------------------------------------ lighting
const SUN = norm([-0.45, -0.55, 0.7]);
const SKY = hex('#9fb4d8'), SKY_HI = hex('#ffd2a8'), GROUND = hex('#5a4636');
function shadeAt(base, n, P, cam, extra = {}) {
  const V = norm(sub(cam.C, P));
  const diff = Math.max(0, dot(n, SUN));
  const H = norm(add(SUN, V)); const spec = Math.pow(Math.max(0, dot(n, H)), extra.gloss ?? 60) * (extra.ks ?? 0.9);
  const fres = Math.pow(1 - Math.max(0, dot(n, V)), 3);
  const up = n[2] * 0.5 + 0.5;
  const env = mixc(GROUND, mixc(SKY, SKY_HI, clamp((n[0] * -0.5 + 0.4))), smooth((up - 0.35) / 0.5));
  let c = mul(base, 0.28 + 0.5 * up * 0.6 + 0.62 * diff);
  c = add(c, mul(env, (extra.refl ?? 0.32) * (0.25 + 0.75 * fres)));
  c = add(c, [255 * spec, 246 * spec, 232 * spec]);
  if (extra.tint) c = add(c, mul(extra.tint, extra.tintK ?? 0));
  return c;
}

// ------------------------------------------------------------------ geometry builders (cached in car-local space)
let MESH = null;
function buildMesh() {
  const S = xsSt.map(x => section(x).map(([y, z]) => [x, y, z]));
  // face normals (outward) per grid cell
  const NS = xsSt.length;
  const fn = [];
  for (let i = 0; i < NS - 1; i++) { fn[i] = []; for (let j = 0; j < NP - 1; j++) { const a = S[i][j], b = S[i + 1][j], c = S[i + 1][j + 1], d = S[i][j + 1]; fn[i][j] = norm(cross(sub(b, a), sub(d, a))); } }
  // orientation check: the right side (y < 0) must point -y
  if (fn[6][2][1] > 0) for (const r of fn) for (let j = 0; j < r.length; j++) r[j] = mul(r[j], -1);
  const vn = []; for (let i = 0; i < NS; i++) { vn[i] = []; for (let j = 0; j < NP; j++) { let s = [0, 0, 0]; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (fn[a] && fn[a][b]) s = add(s, fn[a][b]); vn[i][j] = norm(s); } }
  MESH = { S, fn, vn, NS };
  return MESH;
}

// ------------------------------------------------------------------ drawing
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }

/** lightbar state at time t: { red, blue } intensities 0..1 */
export function strobe(t) {
  const ph = (t * 2.6) % 1; const dbl = p => (p < 0.09 || (p > 0.16 && p < 0.25)) ? 1 : 0;
  return { red: dbl(ph), blue: dbl((ph + 0.5) % 1) };
}

/**
 * Draw the car and its effects.
 * o: { u (seconds since car start), t (scene time for strobes), cam, layer: 'all'|'body'|'door', doorOpen 0..1, lightsOn }
 */
export function drawCar(ctx, o) {
  const cam = o.cam, u = o.u, pose = carPose(u, o.motion);
  const M = MESH ?? buildMesh(); const X = xform(pose);
  const st = o.lightsOn === false ? { red: 0, blue: 0 } : strobe(o.t);
  const RED = [255, 40, 48], BLUE = [40, 110, 255];
  const layer = o.layer ?? 'all';
  const faces = [];
  const toW = P => X.body(P);
  const pushFace = (ptsW, color, depthBias = 0, kind = 'solid', extra) => { const pr = ptsW.map(cam.proj); const zc = pr.reduce((s, p) => s + p[2], 0) / pr.length; faces.push({ pr, zc: zc + depthBias, color, kind, extra }); };
  const visible = (P, n) => dot(n, sub(cam.C, P)) > 0;
  const tintTop = n => { const k = Math.max(0, n[2]) * 0.55; return { tint: add(mul(RED, st.red * k), mul(BLUE, st.blue * k)), tintK: 0.16 }; };

  if (layer !== 'door') {
    // ---- body loft (smooth-shaded quads)
    for (let i = 0; i < M.NS - 1; i++) for (let j = 0; j < NP - 1; j++) {
      const a = M.S[i][j], b = M.S[i + 1][j], c = M.S[i + 1][j + 1], d = M.S[i][j + 1];
      const nW = X.dir(M.fn[i][j]); const cW = toW(mul(add(add(a, b), add(c, d)), 0.25));
      if (!visible(cW, nW)) continue;
      const base = quadPaint((a[0] + b[0]) / 2, j);
      const e0 = mul(add(a, b), 0.5), e1 = mul(add(c, d), 0.5);
      const n0 = X.dir(norm(add(M.vn[i][j], M.vn[i + 1][j]))), n1 = X.dir(norm(add(M.vn[i][j + 1], M.vn[i + 1][j + 1])));
      const w0 = toW(e0), w1 = toW(e1);
      const c0 = shadeAt(base, n0, w0, cam, tintTop(n0)), c1 = shadeAt(base, n1, w1, cam, tintTop(n1));
      pushFace([a, b, c, d].map(toW), null, 0, 'grad', { c0, c1, p0: cam.proj(w0), p1: cam.proj(w1) });
    }
    // ---- end caps (front fascia + rear)
    for (const [i, sgn] of [[M.NS - 1, 1], [0, -1]]) {
      const ring = M.S[i]; const nW = X.dir([sgn, 0, 0]); const cW = toW([ring[0][0], 0, 0.6]);
      if (!visible(cW, nW)) continue;
      pushFace(ring.map(toW), shadeAt(PAINT.black, nW, cW, cam, { refl: 0.2 }), 0.02);
      // grille / bumper / lights
      const x = ring[0][0] + sgn * 0.005; const hw = halfW(x);
      pushFace([[x, -hw * 0.88, 0.3], [x, hw * 0.88, 0.3], [x, hw * 0.88, 0.45], [x, -hw * 0.88, 0.45]].map(toW), shadeAt(PAINT.trim, nW, cW, cam, { refl: 0.1, ks: 0.2 }), -0.01);
      for (const s of [-1, 1]) {
        const lp = [[x, s * hw * 0.55, 0.6], [x, s * hw * 0.9, 0.6], [x, s * hw * 0.86, 0.72], [x, s * hw * 0.55, 0.72]].map(toW);
        pushFace(lp, sgn > 0 ? [255, 246, 220] : [230, 20, 30], -0.02, 'emit', { glow: sgn > 0 ? [255, 240, 200] : [255, 30, 40], r: sgn > 0 ? 70 : 40 });
      }
      if (sgn > 0) { // push bar
        const pb = 0.07; for (const s of [-1, 1]) pushFace([[x + pb, s * 0.32, 0.3], [x + pb, s * 0.42, 0.3], [x + pb, s * 0.42, 0.8], [x + pb, s * 0.32, 0.8]].map(toW), [24, 26, 30], -0.05);
        pushFace([[x + pb, -0.45, 0.66], [x + pb, 0.45, 0.66], [x + pb, 0.45, 0.74], [x + pb, -0.45, 0.74]].map(toW), [30, 32, 38], -0.05);
      }
    }
    // ---- cabin (greenhouse): windshield, roof, rear glass, side windows with pillars
    const bF = 1.05, bR = -1.32, rF = 0.32, rR = -0.86, zb = 1.0, zr = 1.47, wb = 0.85, wr = 0.69;
    const glass = (pts, n, extra = {}) => { const nW = X.dir(n); const cW = toW(mul(pts.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / pts.length)); if (!visible(cW, nW)) return;
      const c = shadeAt(hex('#0c1320'), nW, cW, cam, { refl: 0.85, ks: 1.4, gloss: 120 }); pushFace(pts.map(toW), c, -0.03, 'glass', { nW, ...extra }); };
    const solid = (pts, base, n, bias = 0, ex = {}) => { const nW = X.dir(n); const cW = toW(mul(pts.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / pts.length)); if (!visible(cW, nW)) return; pushFace(pts.map(toW), shadeAt(base, nW, cW, cam, { ...tintTop(nW), ...ex }), bias); };
    const ws = [[bF, -wb, zb], [bF, wb, zb], [rF, wr, zr], [rF, -wr, zr]];
    solid(ws, PAINT.black, norm(cross(sub(ws[1], ws[0]), sub(ws[3], ws[0]))).map((v, k) => v), 0);
    glass([[bF - 0.05, -wb + 0.07, zb + 0.03], [bF - 0.05, wb - 0.07, zb + 0.03], [rF + 0.04, wr - 0.06, zr - 0.03], [rF + 0.04, -wr + 0.06, zr - 0.03]], norm([0.55, 0, 0.83]));
    solid([[rF, -wr, zr], [rF, wr, zr], [rR, wr, zr], [rR, -wr, zr]], PAINT.white, [0, 0, 1], 0.01);
    const rw = [[rR, -wr, zr], [rR, wr, zr], [bR, wb, zb + 0.02], [bR, -wb, zb + 0.02]];
    solid(rw, PAINT.black, [-0.6, 0, 0.8], 0);
    glass([[rR - 0.04, -wr + 0.06, zr - 0.03], [rR - 0.04, wr - 0.06, zr - 0.03], [bR + 0.06, wb - 0.08, zb + 0.05], [bR + 0.06, -wb + 0.08, zb + 0.05]], norm([-0.6, 0, 0.8]));
    for (const s of [-1, 1]) {
      const sp = [[bF, s * wb, zb], [rF, s * wr, zr], [rR, s * wr, zr], [bR, s * wb, zb + 0.02]];
      const n = norm([0, s, 0.35]);
      solid(sp, PAINT.black, n, 0.005, { refl: 0.25 });
      const ins = 0.045; const bp = -0.3;
      if (!(o.doorOpen > 0.02 && s < 0)) glass([[bF - 0.12, s * (wb - 0.01), zb + ins], [rF - 0.02, s * (wr + 0.005), zr - ins], [bp + 0.05, s * (wr + 0.005), zr - ins], [bp + 0.05, s * (wb - 0.01), zb + ins]], n);
      glass([[bp - 0.05, s * (wb - 0.01), zb + ins], [bp - 0.05, s * (wr + 0.005), zr - ins], [rR + 0.02, s * (wr + 0.005), zr - ins], [bR + 0.16, s * (wb - 0.01), zb + ins + 0.02]], n);
      // mirror
      solid([[bF - 0.08, s * (wb + 0.02), zb], [bF - 0.24, s * (wb + 0.02), zb], [bF - 0.24, s * (wb + 0.17), zb + 0.11], [bF - 0.1, s * (wb + 0.17), zb + 0.11]], PAINT.black, [0.2, s, 0.3], -0.04);
    }
    // ---- light bar
    const lb = { x0: -0.16, x1: 0.16, y: 0.66, z0: zr + 0.02, z1: zr + 0.13 };
    solid([[lb.x1 + 0.02, -0.5, zr], [lb.x1 + 0.02, 0.5, zr], [lb.x1, 0.5, lb.z0], [lb.x1, -0.5, lb.z0]], [20, 20, 24], [1, 0, 0], -0.05);
    for (let k = 0; k < 6; k++) {
      const y0 = -lb.y + k * (2 * lb.y / 6), y1 = y0 + 2 * lb.y / 6 - 0.01; const isRed = y0 >= 0; const on = isRed ? st.red : st.blue; const col = isRed ? RED : BLUE;
      const dim = mul(col, 0.35);
      const c = on ? mixc(col, [255, 255, 255], 0.35) : dim;
      for (const [pts, n] of [[[[lb.x1, y0, lb.z0], [lb.x1, y1, lb.z0], [lb.x1, y1, lb.z1], [lb.x1, y0, lb.z1]], [1, 0, 0]], [[[lb.x0, y0, lb.z1], [lb.x1, y0, lb.z1], [lb.x1, y1, lb.z1], [lb.x0, y1, lb.z1]], [0, 0, 1]], [[[lb.x0, y1, lb.z0], [lb.x0, y0, lb.z0], [lb.x0, y0, lb.z1], [lb.x0, y1, lb.z1]], [-1, 0, 0]]]) {
        const nW = X.dir(n); const cW = toW(pts[0]); if (!visible(cW, nW)) continue;
        pushFace(pts.map(toW), on ? c : shadeAt(dim, nW, cW, cam, { refl: 0.5 }), -0.08, on ? 'emit' : 'solid', on ? { glow: col, r: 120 } : undefined);
      }
      if (k === 0 || k === 5) { const ys = k === 0 ? y0 : y1, s = k === 0 ? -1 : 1; const pts = [[lb.x0, ys, lb.z0], [lb.x1, ys, lb.z0], [lb.x1, ys, lb.z1], [lb.x0, ys, lb.z1]]; const nW = X.dir([0, s, 0]); if (visible(toW(pts[0]), nW)) pushFace(pts.map(toW), on ? c : dim, -0.08, on ? 'emit' : 'solid', on ? { glow: col, r: 120 } : undefined); }
    }
  }

  // ---- the camera-side front door (right side, y < 0): hinge at its front edge, swings toward the camera
  const door = { faces: [], lines: [], text: null };
  {
    const s = -1, xF = 1.02, xB = -0.3, zt = 0.99, zb = 0.33, dO = clamp(o.doorOpen ?? 0), ang = (dO <= 0 ? 0 : dO >= 1 ? 1 : 1 + 2.7 * Math.pow(dO - 1, 3) + 1.7 * Math.pow(dO - 1, 2)) * 0.6, TH = 0.09;   // swings out with a small spring overshoot
    const sideAt = (x, z) => [x, s * (halfW(x) + 0.006) * (z < 0.45 ? 0.97 : 1), z];          // a point on the body skin
    const hinge = sideAt(xF, 0.6);
    const rotD = P => { const dx = P[0] - hinge[0], dy = P[1] - hinge[1]; const c = Math.cos(ang), sn = Math.sin(ang); return [hinge[0] + dx * c + dy * sn * -s * -1 * 0 - dy * sn * 0 + (dx * 0), 0, 0]; };
    void rotD;
    const R = P => { const dx = P[0] - hinge[0], dy = P[1] - hinge[1]; const a2 = s * ang; const c = Math.cos(a2), sn = Math.sin(a2); return [hinge[0] + dx * c - dy * sn, hinge[1] + dx * sn + dy * c, P[2]]; };
    const nOut = X.dir([0, s, 0]);
    if (ang < 0.01) { // closed: seams + handle + lettering ON the real body surface
      const seam = [[xB, zb + 0.04], [xB, zt], [xF, zt], [xF, zb + 0.04]].map(([x, z]) => cam.proj(toW(sideAt(x, z))));
      door.lines.push(seam);
      const hz = 0.85; door.handle = [[xB + 0.1, hz], [xB + 0.28, hz], [xB + 0.28, hz + 0.035], [xB + 0.1, hz + 0.035]].map(([x, z]) => cam.proj(toW(sideAt(x, z))));
    } else {
      // dark opening in the body, following the body's curvature
      const op = []; for (let k = 0; k <= 8; k++) op.push(sideAt(xF - (xF - xB) * k / 8, zb + 0.03)); for (let k = 8; k >= 0; k--) op.push(sideAt(xF - (xF - xB) * k / 8, zt));
      if (visible(toW(op[0]), nOut)) { faces.push({ pr: op.map(P => cam.proj(toW(P))), zc: cam.proj(toW(op[4]))[2] - 0.6, color: [22, 18, 22], kind: 'opening' });   // drawn over the body skin where the door was
        // the cabin seen through the open door: far door panel + window, floor, seat (cushion, back, headrest), dashboard, steering wheel
        const z0 = cam.proj(toW(op[4]))[2] - 0.6; let dz = 0;
        // everything inside the cabin is clipped to the door opening + the side window, so nothing shows through the fender or hood
        const lean = (x, z) => [x, s * (halfW(x) + 0.006 - Math.max(0, z - zt) * 0.32), z];
        const clipPr = [...op.slice(0, 9), lean(xB, zt), lean(xB, 1.43), lean(0.36, 1.43), lean(xF - 0.1, zt)].map(P => cam.proj(toW(P)));
        const IN = (pts, col, ex) => { dz += 0.001; faces.push({ pr: pts.map(P => cam.proj(toW(P))), zc: z0 - dz, color: col, kind: 'solid', clip: clipPr, ...ex }); };
        const yF = -s * 0.86, yN = s * 0.55;   // far side / near edge of the cabin
        IN([[xB, yF, zb], [xF, yF, zb], [xF, yF, zt], [xB, yF, zt]], [88, 84, 90]);                               // far door trim
        IN([[xB + 0.05, yF, zt - 0.08], [xF - 0.05, yF, zt - 0.08], [xF - 0.05, yF, zt - 0.02], [xB + 0.05, yF, zt - 0.02]], [60, 58, 64]);   // far armrest
        IN([[xB, yN, zb], [xF, yN, zb], [xF, yF, zb], [xB, yF, zb]], [34, 30, 32]);                               // floor
        const sx0 = xB + 0.12, sx1 = xF - 0.42, sy0 = s * 0.5, sy1 = s * 0.05;
        IN([[sx0, sy0, 0.52], [sx1, sy0, 0.52], [sx1, sy1, 0.52], [sx0, sy1, 0.52]], [96, 74, 62]);               // seat cushion top
        IN([[sx0, sy0, 0.36], [sx1, sy0, 0.36], [sx1, sy0, 0.52], [sx0, sy0, 0.52]], [66, 50, 42]);               // cushion front face
        IN([[sx0, sy0, 0.52], [sx0, sy1, 0.52], [sx0 - 0.08, sy1, 1.12], [sx0 - 0.08, sy0, 1.12]], [84, 64, 54]);   // backrest
        IN([[sx0 - 0.08, sy0, 1.12], [sx0 - 0.02, sy0, 1.12], [sx0 + 0.0, sy0, 0.52], [sx0 - 0.0, sy0, 0.52]], [60, 46, 40]);   // backrest side
        IN([[sx0 - 0.1, s * 0.4, 1.16], [sx0 - 0.1, s * 0.15, 1.16], [sx0 - 0.12, s * 0.15, 1.32], [sx0 - 0.12, s * 0.4, 1.32]], [78, 60, 52]);   // headrest
        IN([[xF - 0.2, yN, 0.92], [xF, yN, 0.92], [xF, yF, 0.92], [xF - 0.2, yF, 0.92]], [42, 40, 44]);             // dashboard top
        IN([[xF - 0.2, yN, 0.62], [xF - 0.2, yF, 0.62], [xF - 0.2, yF, 0.92], [xF - 0.2, yN, 0.92]], [30, 28, 32]);   // dashboard face
        { const C_ = [xF - 0.34, s * 0.28, 0.98], RW = 0.16; const ringP = (r, k) => { const a = k / 16 * Math.PI * 2; return [C_[0] + Math.sin(a) * r * 0.35, C_[1] + Math.cos(a) * r, C_[2] + Math.sin(a) * r]; };
          for (let k = 0; k < 16; k++) IN([ringP(RW, k), ringP(RW, k + 1), ringP(RW - 0.035, k + 1), ringP(RW - 0.035, k)], [18, 18, 20]);   // steering wheel rim
          IN([[C_[0] + 0.12, C_[1], C_[2] - 0.02], [C_[0] + 0.2, C_[1], C_[2] - 0.1], [C_[0] + 0.22, C_[1] + 0.02, C_[2] - 0.08], [C_[0] + 0.14, C_[1] + 0.02, C_[2]]], [26, 26, 28]); }   // column
      }
      // the door as a slab: outer skin (white upper / black lower), inner trim, rear edge, window frame + glass
      const dAt = (x, z) => [x, s * (halfW(x) + 0.006 - Math.max(0, z - zt) * 0.32), z];   // straight door skin; above the belt line the window leans in
      const outer = (x, z) => R(dAt(x, z)), inner = (x, z) => { const p = dAt(x, z); return R([p[0], p[1] - s * TH, z]); };
      const quad = (f, x0, x1, z0, z1) => [f(x0, z0), f(x1, z0), f(x1, z1), f(x0, z1)];
      const nD = X.dir(norm(cross(sub(R([xF, 0, 0]), R([xB, 0, 0])), [0, 0, 1]).map(v => v * -s)));
      const outVis = visible(toW(outer(xB, 0.6)), nD);
      const pushQ = (q, col, ex = {}) => { const w = q.map(toW); door.faces.push({ pr: w.map(cam.proj), color: col, ...ex }); };
      const sh = (base, n) => shadeAt(base, n, toW(outer(xB, 0.6)), cam, {});
      const innerCol = sh([92, 86, 84], mul(nD, -1)), edgeCol = [30, 30, 34];
      // outer skin in vertical strips with a slight curvature → a shaded, rounded panel instead of one flat colour
      const nL = norm(cross(sub(R([xF, 0, 0]), R([xB, 0, 0])), [0, 0, 1]).map(v => v * -s)), NS = 10;
      const nStrip = k => { const a = ((k + 0.5) / NS - 0.5) * 0.5, c = Math.cos(a), sn = Math.sin(a); return X.dir([nL[0] * c - nL[1] * sn, nL[0] * sn + nL[1] * c, nL[2] + (0.5 - (k + 0.5) / NS) * 0.0]); };
      const drawOuter = () => { for (let k = 0; k < NS; k++) { const x0 = xB + (xF - xB) * k / NS, x1 = xB + (xF - xB) * (k + 1) / NS, nn = nStrip(k);
          pushQ(quad(outer, x0, x1, zb, 0.47), sh(PAINT.black, nn)); pushQ(quad(outer, x0, x1, 0.47, 0.53), sh([200, 202, 208], nn)); pushQ(quad(outer, x0, x1, 0.53, zt), sh(PAINT.white, nn)); } };
      const drawInner = () => { pushQ(quad(inner, xB, xF, zb, zt), innerCol); pushQ(quad(inner, xB + 0.04, xF - 0.04, zt - 0.1, zt - 0.02), mixc(innerCol, [20, 20, 20], 0.55));   // trim panel, window sill
        pushQ(quad(inner, xB + 0.08, xF - 0.1, 0.62, 0.7), mixc(innerCol, [30, 26, 24], 0.5)); pushQ(quad(inner, xB + 0.1, xB + 0.34, 0.4, 0.56), mixc(innerCol, [12, 12, 14], 0.6));   // armrest, speaker grille
        pushQ(quad(inner, xF - 0.32, xF - 0.18, 0.74, 0.8), [170, 172, 180]); };   // inner handle
      pushQ([outer(xB, zb), inner(xB, zb), inner(xB, zt), outer(xB, zt)], edgeCol);
      pushQ([outer(xB, zt), outer(xF, zt), inner(xF, zt), inner(xB, zt)], [58, 58, 64]);   // top edge (thickness)
      pushQ([outer(xB, zb), outer(xF, zb), inner(xF, zb), inner(xB, zb)], [16, 16, 20]);   // bottom edge
      if (outVis) { drawInner(); drawOuter(); } else { drawOuter(); drawInner(); }
      // window: black frame + tinted glass above the door
      const wz = 1.43; const fr = [outer(xB + 0.02, zt), outer(xF - 0.1, zt), outer(0.36, wz), outer(xB + 0.02, wz)];   // follows the real side-window shape (A-pillar slant)
      pushQ(fr, [18, 18, 22]);
      const gl = [outer(xB + 0.06, zt + 0.03), outer(xF - 0.18, zt + 0.03), outer(0.4, wz - 0.035), outer(xB + 0.06, wz - 0.035)];
      pushQ(gl, shadeAt(hex('#0a1018'), nD, toW(gl[0]), cam, { refl: 0.35, ks: 0.6, gloss: 120 }), { glass: true });
      if (outVis) { door.lines.push([outer(xB, zb), outer(xF, zb), outer(xF, zt), outer(xB, zt)].map(P => cam.proj(toW(P)))); door.handle = [[xB + 0.1, 0.85], [xB + 0.28, 0.85], [xB + 0.28, 0.885], [xB + 0.1, 0.885]].map(([x, z]) => cam.proj(toW(outer(x, z)))); }
    }
    const L = (ang < 0.01) ? (x, z) => toW(sideAt(x, z)) : (x, z) => toW(R(sideAt(x, z)));
    const vis = ang < 0.01 ? visible(toW(sideAt(0, 0.6)), nOut) : visible(L(xB, 0.6), X.dir(norm(cross(sub(R([xF, 0, 0]), R([xB, 0, 0])), [0, 0, 1]).map(v => v * -s))));
    if (vis) door.text = { A: cam.proj(L(xB + 0.12, 0.79)), B: cam.proj(L(xF - 0.1, 0.79)), C: cam.proj(L(xB + 0.12, 0.64)) };
  }

  // ---- wheels (tyre band + face with spinning rim), arches
  const wheelDraw = [];
  for (const [wx, side, name] of WHEELS) {
    const isFront = wx > 0; const steer = isFront ? pose.steer : 0; const yOut = side * (halfW(wx) - 0.02);
    const centerL = [wx, yOut - side * WWID * 0.5, WR];
    const axis = [Math.sin(-steer) * 0 + -Math.sin(steer) * side * 0, side, 0];
    const ax = norm([-Math.sin(steer) * side * 0 + -side * Math.sin(steer), side * Math.cos(steer), 0]);
    const cW = X.flat([wx, yOut, WR]);
    const axW = X.dir(ax); const fwd = norm(cross(axW, [0, 0, 1])); const up = [0, 0, 1];
    void axis;
    const ring = (cen, r, n = 22, rotA = 0) => [...Array(n)].map((_, k) => { const a = rotA + k / n * TAU; return add(cen, add(mul(fwd, Math.cos(a) * r), mul(up, Math.sin(a) * r))); });
    const outerC = add(cW, mul(axW, 0.0)), innerC = add(cW, mul(axW, -WWID));
    const camSide = dot(axW, sub(cam.C, cW)) > 0;
    const O = ring(outerC, WR), I = ring(innerC, WR);
    const zc = cam.proj(cW)[2];
    wheelDraw.push({ zc: zc + (camSide ? -0.3 : 0.6), camSide, O, I, outerC, axW, fwd, up, spin: pose.spin * (side) });
    // arch shadow on the body (behind the tyre)
    if (camSide && layer !== 'door') { const arch = ring(add(outerC, mul(axW, 0.01)), WR + 0.07, 18).filter((_, k) => true); const zt = cam.proj(outerC)[2]; faces.push({ pr: arch.map(P => cam.proj([P[0], P[1], Math.max(P[2], 0.25)])), zc: zt + 0.25, color: [14, 14, 16], kind: 'arch' }); }
  }

  // ---- paint: sort far → near
  if (layer !== 'door') {
    for (const w of wheelDraw) faces.push({ zc: w.zc, kind: 'wheel', w });
    faces.sort((a, b) => b.zc - a.zc);
    for (const f of faces) {
      if (f.kind === 'wheel') { drawWheel(ctx, f.w, cam); continue; }
      if (f.clip) { ctx.save(); poly(ctx, f.clip); ctx.clip(); }
      poly(ctx, f.pr);
      if (f.kind === 'grad') { const g = ctx.createLinearGradient(f.extra.p0[0], f.extra.p0[1], f.extra.p1[0], f.extra.p1[1]); g.addColorStop(0, rgbS(f.extra.c0)); g.addColorStop(1, rgbS(f.extra.c1)); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.stroke(); }
      else { ctx.fillStyle = rgbS(f.color); ctx.fill(); ctx.strokeStyle = rgbS(f.color); ctx.lineWidth = 1; ctx.stroke(); }
      if (f.kind === 'glass') { // reflections: a bright diagonal streak
        ctx.save(); ctx.clip(); const xs = f.pr.map(p => p[0]), ys = f.pr.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,236,220,.32)'); g.addColorStop(0.58, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore(); }
      if (f.clip) ctx.restore();
    }
    // panel lines + POLICÍA on the closed door
    if ((o.doorOpen ?? 0) < 0.01) drawDoor(ctx, door);
    // chrome beltline + panel seams on the camera side
    seams(ctx, X, cam, pose);
  }
  if (layer === 'door' && (o.doorOpen ?? 0) >= 0.01) drawDoor(ctx, door);

  // ---- emissive glows (bloom) — light bar and headlights
  if (layer !== 'door') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const f of faces) if (f.kind === 'emit' && f.extra) { const cx = f.pr.reduce((s, p) => s + p[0], 0) / f.pr.length, cy = f.pr.reduce((s, p) => s + p[1], 0) / f.pr.length; const r = f.extra.r;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgbS(f.extra.glow, 0.55)); g.addColorStop(0.3, rgbS(f.extra.glow, 0.18)); g.addColorStop(1, rgbS(f.extra.glow, 0)); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    // big strobe flares above the roof
    const top = cam.proj(X.body([0, 0, 1.56]));
    for (const [k, col, dy] of [[st.red, RED, 1], [st.blue, BLUE, -1]]) { if (!k) continue; const p = cam.proj(X.body([0, dy * 0.42, 1.56])); const R = 420; const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); g.addColorStop(0, rgbS(mixc(col, [255, 255, 255], 0.5), 0.6)); g.addColorStop(0.12, rgbS(col, 0.28)); g.addColorStop(1, rgbS(col, 0)); ctx.fillStyle = g; ctx.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
      const fl = ctx.createLinearGradient(p[0] - 220, 0, p[0] + 220, 0); fl.addColorStop(0, rgbS(col, 0)); fl.addColorStop(0.5, rgbS(mixc(col, [255, 255, 255], 0.4), 0.7)); fl.addColorStop(1, rgbS(col, 0)); ctx.fillStyle = fl; ctx.fillRect(p[0] - 220, p[1] - 1.5, 440, 3); }
    void top;
    ctx.restore();
  }
  return { pose, X };
}

function drawWheel(ctx, w, cam) {
  const P = a => a.map(cam.proj);
  const O = P(w.O), I = P(w.I);
  // tyre band
  for (let k = 0; k < O.length; k++) { const k2 = (k + 1) % O.length; poly(ctx, [O[k], O[k2], I[k2], I[k]]); const sh = 18 + 20 * Math.max(0, Math.sin(k / O.length * TAU)); ctx.fillStyle = `rgb(${sh},${sh},${sh + 3})`; ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke(); }
  const face = w.camSide ? O : I;
  poly(ctx, face); ctx.fillStyle = '#17181b'; ctx.fill();
  if (!w.camSide) return;
  // sidewall + rim
  const cen = cam.proj(w.outerC);
  const ringP = (r, n = 26, rotA = 0) => [...Array(n)].map((_, k) => { const a = rotA + k / n * TAU; return cam.proj(add(add(w.outerC, mul(w.axW, 0.015)), add(mul(w.fwd, Math.cos(a) * r), mul(w.up, Math.sin(a) * r)))); });
  poly(ctx, ringP(WR * 0.93)); ctx.fillStyle = '#222428'; ctx.fill();
  const rim = ringP(WR * 0.62); poly(ctx, rim); const g = ctx.createLinearGradient(rim[0][0], rim[6][1], rim[13][0], rim[19][1]); g.addColorStop(0, '#f2f4f8'); g.addColorStop(0.5, '#8e949e'); g.addColorStop(1, '#dfe3ea'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#3a3d44'; ctx.lineWidth = 2; ctx.stroke();
  // spokes (spin) — motion blur when fast
  const n = 6; for (let k = 0; k < n; k++) { const a0 = w.spin + k / n * TAU; const pts = [0.16, 0.6].flatMap(r => [a0 - 0.18 / r * 0.2, a0 + 0.18 / r * 0.2].map(a => cam.proj(add(add(w.outerC, mul(w.axW, 0.03)), add(mul(w.fwd, Math.cos(a) * WR * r), mul(w.up, Math.sin(a) * WR * r)))))); poly(ctx, [pts[0], pts[2], pts[3], pts[1]]); ctx.fillStyle = 'rgba(40,42,48,.85)'; ctx.fill(); }
  const hub = ringP(WR * 0.15, 14); poly(ctx, hub); ctx.fillStyle = '#5a5f68'; ctx.fill();
  void cen;
}

function drawDoor(ctx, door) {
  for (const f of door.faces) { poly(ctx, f.pr); ctx.fillStyle = rgbS(f.color); ctx.fill(); ctx.strokeStyle = rgbS(f.color); ctx.lineWidth = 1; ctx.stroke();
    if (f.glass) { ctx.save(); ctx.clip(); const xs = f.pr.map(p => p[0]), ys = f.pr.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,236,220,.3)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore(); } }
  for (const l of door.lines) { ctx.beginPath(); l.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = 'rgba(18,20,26,.55)'; ctx.lineWidth = 1.8; ctx.stroke(); }
  if (door.handle) { poly(ctx, door.handle); ctx.fillStyle = '#4a4e58'; ctx.fill(); }
  if (door.text) { const { A, B, C } = door.text; ctx.save(); ctx.transform(B[0] - A[0], B[1] - A[1], C[0] - A[0], C[1] - A[1], A[0], A[1]); ctx.font = '100px "Nunito-Black"'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; const tw = ctx.measureText('POLICÍA').width; ctx.scale(1 / tw, 1 / 100); ctx.fillStyle = '#0d1a3a'; ctx.fillText('POLICÍA', 0, 0); ctx.restore(); }
}

function seams(ctx, X, cam, pose) {
  const s = -1; const line = (pts, col, w) => { const p = pts.map(P => cam.proj(X.body(P))); ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  const nW = X.dir([0, s, 0]); if (dot(nW, sub(cam.C, X.body([0, -1, 0.6]))) <= 0) return;
  const w = x => s * (halfW(x) + 0.004);
  // rear door seam + sill chrome
  line([[-1.28, w(-1.28), 0.4], [-1.28, w(-1.28), 0.98]], 'rgba(20,22,26,.55)', 1.6);
  line([[2.2, w(2.2), 0.86], [-2.25, w(-2.25), 0.92]].map((p, i) => i ? p : p), 'rgba(255,255,255,.18)', 2);
  // star badge on the rear door
  const c = cam.proj(X.body([-0.8, w(-0.8) * 1.002, 0.72])); ctx.save(); ctx.translate(c[0], c[1]); ctx.fillStyle = '#d8a12a'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.9); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#6a4a10'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  void pose;
}

// ------------------------------------------------------------------ ground effects (drawn under the car)
/** world positions of a wheel contact patch at time u */
function contactAt(u, wx, side, o) { const p = carPose(u, o); const X = xform(p); return X.flat([wx, side * (halfW(wx) - 0.14), 0]); }

export function drawGround(ctx, o) {
  const cam = o.cam, u = o.u, mo = o.motion; const pose = carPose(u, mo); const X = xform(pose);
  const st = o.lightsOn === false ? { red: 0, blue: 0 } : strobe(o.t);
  // tyre marks (all four, rear darker)
  const t0 = 0.12, t1 = Math.min(u, (mo?.T ?? 1.75) + 0.05);
  if (t1 > t0) for (const [wx, side] of WHEELS) {
    const pts = []; for (let tt = t0; tt <= t1 + 1e-6; tt += 1 / 45) pts.push(cam.proj(contactAt(tt, wx, side, mo)));
    if (pts.length < 2) continue;
    const rear = wx < 0; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const wpx = 1500 * 0.2 / pts[pts.length - 1][2] * 0.75;
    for (const [lw, a] of [[wpx * 1.25, rear ? 0.18 : 0.1], [wpx * 0.75, rear ? 0.42 : 0.22]]) { ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = `rgba(18,12,10,${a})`; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  }
  // soft car shadow (footprint, offset along the sun)
  const fp = [[2.4, 0.9, 0], [2.4, -0.9, 0], [-2.4, -0.9, 0], [-2.4, 0.9, 0]].map(P => cam.proj(add(X.flat(P), [0.25, 0.25, 0])));
  ctx.save(); ctx.filter = 'blur(14px)'; poly(ctx, fp); ctx.fillStyle = 'rgba(10,8,12,.55)'; ctx.fill(); ctx.restore();
  const fp2 = [[2.2, 0.8, 0], [2.2, -0.8, 0], [-2.2, -0.8, 0], [-2.2, 0.8, 0]].map(P => cam.proj(X.flat(P)));
  ctx.save(); ctx.filter = 'blur(5px)'; poly(ctx, fp2); ctx.fillStyle = 'rgba(6,4,6,.6)'; ctx.fill(); ctx.restore();
  // light spill of the strobes on the ground + headlight pools
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [k, col, dy] of [[st.red, [255, 40, 48], 1], [st.blue, [40, 110, 255], -1]]) { if (!k) continue; const c = cam.proj(X.flat([0, dy * 2.2, 0])); ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, 0.22); const R = 900; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, rgbS(col, 0.35)); g.addColorStop(1, rgbS(col, 0)); ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore(); }
  { const c = cam.proj(X.flat([5.2, 0, 0])); ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, 0.25); const R = 520; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(255,236,190,.28)'); g.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore(); }
  ctx.restore();
}

// ------------------------------------------------------------------ smoke (drawn in two passes: behind / in front of the car)
const SMOKE = (() => { const r = rng(77); const out = []; for (let tb = 0.15; tb < 1.95; tb += 1 / 38) for (const [wx, side] of [[-1.45, 1], [-1.45, -1], [1.5, -1]]) { if (wx > 0 && r() < 0.6) continue; out.push({ tb: tb + r() * 0.02, wx, side, vx: (r() - 0.3) * 1.2, vy: (r() - 0.7) * 1.4, vz: 0.3 + r() * 0.6, r0: 0.2 + r() * 0.2, gr: 0.7 + r() * 0.8, life: 1.4 + r() * 1.3, sh: 0.82 + r() * 0.18 }); } return out; })();
export function drawSmoke(ctx, o, front) {
  const cam = o.cam, u = o.u, mo = o.motion; const st = o.lightsOn === false ? { red: 0, blue: 0 } : strobe(o.t);
  const carC = cam.proj(carPose(u, mo).pos)[2];
  const wind = [1.6, 0.9, 0];
  ctx.save();
  for (const p of SMOKE) {
    const age = u - p.tb; if (age < 0 || age > p.life) continue;
    const base = contactAt(p.tb, p.wx, p.side, mo);
    const P = add(base, [(p.vx + wind[0]) * age, (p.vy + wind[1]) * age, 0.2 + p.vz * age]);
    const pr = cam.proj(P); const isFront = pr[2] < carC - 0.3; if (isFront !== front) continue;
    const R = 1500 * (p.r0 + p.gr * Math.sqrt(age)) / pr[2];
    const a = (front ? 0.2 : 0.36) * Math.pow(1 - age / p.life, 1.8) * Math.min(1, age * 8);
    const lit = 0.25 * (st.red + st.blue);
    const col = mixc([228 * p.sh, 222 * p.sh, 226 * p.sh], st.red ? [255, 120, 130] : st.blue ? [120, 160, 255] : [228, 222, 226], lit * Math.exp(-age));
    const g = ctx.createRadialGradient(pr[0], pr[1], 0, pr[0], pr[1], R); g.addColorStop(0, rgbS(col, a)); g.addColorStop(0.55, rgbS(col, a * 0.55)); g.addColorStop(1, rgbS(col, 0)); ctx.fillStyle = g; ctx.fillRect(pr[0] - R, pr[1] - R, 2 * R, 2 * R);
  }
  ctx.restore();
}

/** screen position (stage px) of a car-local point at time u (for placing the panda at the door) */
export function screenOf(local, u, o = {}) { const cam = o.cam ?? makeCam(); const X = xform(carPose(u, o.motion)); return cam.proj(X.body(local)); }
