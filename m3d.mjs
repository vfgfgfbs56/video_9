// m3d.mjs — a small real 3D polygon renderer for the Obelisco episode (canvas 2D, painter's algorithm).
// World units are metres: X right, Y away from the camera, Z up; the ground is z = 0.
// Lighting: sun (Lambert) + sky/ground hemisphere ambient + optional point lights (night floodlights, street lamps),
// soft contact darkening near the ground (AO), aerial-perspective fog, specular glints, cast shadows on the ground.
// Faces can carry `kids` (decals such as windows, drawn right after the parent) and `paint` (2D drawing mapped onto
// the face: signs, text). Everything returns plain arrays so models compose by concatenation.
import * as TX from './tex3d.mjs';
import { createCanvas } from '@napi-rs/canvas';

export const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const hex = c => { if (Array.isArray(c)) return c; const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mixc = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const css = (c, a = 1) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ------------------------------------------------------------------ camera
/** pos [x,y,z], yaw (rad, + turns right), pitch (rad, + looks up), f focal px, (cx, cy) principal point on the stage */
export function camera(o = {}) {
  const C = o.pos ?? [0, 0, 1], yaw = o.yaw ?? 0, pitch = o.pitch ?? 0, F = o.f ?? 1400, cx = o.cx ?? 960, cy = o.cy ?? 640;
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const toCam = P => { const x = P[0] - C[0], y = P[1] - C[1], z = P[2] - C[2];
    const x1 = x * cyw - y * syw, y1 = x * syw + y * cyw;          // yaw about z
    const d = y1 * cp + z * sp, up = -y1 * sp + z * cp;           // pitch
    return [x1, up, d]; };
  const scr = c => [cx + F * c[0] / c[2], cy - F * c[1] / c[2], c[2]];
  return { C, F, cx, cy, yaw, toCam, scr, proj: P => scr(toCam(P)) };
}

// ------------------------------------------------------------------ primitives (all faces wound counter-clockwise seen from outside)
export const face = (p, col, m = {}) => ({ p, c: hex(col), m });
export const quad = (a, b, c, d, col, m) => face([a, b, c, d], col, m);
/** axis-aligned box from (x0,y0,z0) to (x1,y1,z1). m.bottom to keep the bottom face. Returns faces in order: -y(front), +x, +y(back), -x, top */
export function box(x0, y0, z0, x1, y1, z1, col, m = {}) {
  const P = (x, y, z) => [x, y, z]; const F = [];
  F.push(quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), col, m));   // front (faces -y)
  F.push(quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), col, m));   // right (+x)
  F.push(quad(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), col, m));   // back (+y)
  F.push(quad(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), col, m));   // left (-x)
  F.push(quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), m.topCol ?? col, m));   // top
  if (m.bottom) F.push(quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0), col, m));
  return F;
}
/** box centred on (cx, cy) with base z0: size w (x) × d (y) × h (z) */
export const cbox = (cx, cy, z0, w, d, h, col, m) => box(cx - w / 2, cy - d / 2, z0, cx + w / 2, cy + d / 2, z0 + h, col, m);
/** a tapered square shaft (frustum) centred on (cx, cy): base w0×d0 at z0, top w1×d1 at z1 */
export function frustum(cx, cy, z0, z1, w0, d0, w1, d1, col, m = {}) {
  const b = [[cx - w0 / 2, cy - d0 / 2, z0], [cx + w0 / 2, cy - d0 / 2, z0], [cx + w0 / 2, cy + d0 / 2, z0], [cx - w0 / 2, cy + d0 / 2, z0]];
  const t = [[cx - w1 / 2, cy - d1 / 2, z1], [cx + w1 / 2, cy - d1 / 2, z1], [cx + w1 / 2, cy + d1 / 2, z1], [cx - w1 / 2, cy + d1 / 2, z1]];
  const F = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.push(quad(b[i], b[j], t[j], t[i], col, m)); }
  if (m.cap !== false) F.push(face([t[0], t[1], t[2], t[3]], m.capCol ?? col, m));
  return F;
}
export function pyramid(cx, cy, z0, w, d, h, col, m = {}) {
  const b = [[cx - w / 2, cy - d / 2, z0], [cx + w / 2, cy - d / 2, z0], [cx + w / 2, cy + d / 2, z0], [cx - w / 2, cy + d / 2, z0]], A = [cx, cy, z0 + h];
  return [0, 1, 2, 3].map(i => face([b[i], b[(i + 1) % 4], A], col, m));
}
/** an orthonormal frame around an axis */
function frame(ax) { const a = norm(ax); const t = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; const u = norm(cross(a, t)); const v = cross(a, u); return [a, u, v]; }
/** a cylinder (or cone with r1) between points p0 and p1 */
export function cyl(p0, p1, r0, n = 16, col = '#888888', m = {}) {
  const r1 = m.r1 ?? r0; const [a, u, v] = frame(sub(p1, p0)); const F = [];
  const ring = (c, r) => [...Array(n)].map((_, i) => { const th = (i / n) * TAU; return add(c, add(mul(u, Math.cos(th) * r), mul(v, Math.sin(th) * r))); });
  const R0 = ring(p0, r0), R1 = ring(p1, r1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push(quad(R0[j], R0[i], R1[i], R1[j], col, { ...m, smooth: true })); }
  if (m.caps !== false) { if (r1 > 0) F.push(face(R1.slice(), m.capCol ?? col, m)); if (m.cap0) F.push(face(R0.slice().reverse(), m.capCol ?? col, m)); }
  return F;
}
/** a lathe: profile [[r, z], ...] (bottom → top) swept about the vertical axis through (cx, cy) */
export function lathe(cx, cy, z0, prof, n = 20, col = '#888888', m = {}) {
  const F = []; const P = (r, z, i) => { const th = (i / n) * TAU; return [cx + Math.cos(th) * r, cy + Math.sin(th) * r, z0 + z]; };
  for (let k = 0; k < prof.length - 1; k++) { const [ra, za] = prof[k], [rb, zb] = prof[k + 1]; const cc = m.cols ? hex(m.cols[k] ?? col) : col;
    for (let i = 0; i < n; i++) { const pts = [P(ra, za, i + 1), P(ra, za, i), P(rb, zb, i), P(rb, zb, i + 1)]; F.push(face(rb < 1e-6 ? [pts[0], pts[1], pts[2]] : ra < 1e-6 ? [pts[0], pts[2], pts[3]] : pts, cc, { ...m, smooth: true })); } }
  const top = prof[prof.length - 1]; if (top[0] > 1e-6 && m.cap !== false) F.push(face([...Array(n)].map((_, i) => P(top[0], top[1], i)), m.capCol ?? col, m));
  return F;
}
/** an ellipsoid centred on c with radii [rx, ry, rz] */
export function ellipsoid(c, R, nu = 14, nv = 9, col = '#888888', m = {}) {
  const F = []; const P = (i, j) => { const th = (i / nu) * TAU, ph = -Math.PI / 2 + (j / nv) * Math.PI; return [c[0] + R[0] * Math.cos(ph) * Math.cos(th), c[1] + R[1] * Math.cos(ph) * Math.sin(th), c[2] + R[2] * Math.sin(ph)]; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = P(i, j), b = P(i + 1, j), cc = P(i + 1, j + 1), d = P(i, j + 1); F.push(face(j === 0 ? [a, cc, d] : j === nv - 1 ? [a, b, cc] : [a, b, cc, d], col, { ...m, smooth: true })); }
  return F;
}
export const sphere = (c, r, col, m, n = 14) => ellipsoid(c, [r, r, r], n, Math.max(6, Math.round(n * 0.6)), col, m);
/** a wheel (tyre + rim) on an axle along y at (x, y, z = r): width w */
export function wheel(x, y, r, w, o = {}) {
  const sd = o.side ?? -1, F = [], n = o.n ?? 18; const tyre = cyl([x, y - w / 2, r], [x, y + w / 2, r], r, n, o.tyre ?? '#1a1b1f', { cap0: true, capCol: o.tyre ?? '#1a1b1f', gloss: 0.15 });
  F.push(...tyre); const yy = y + sd * (w / 2 + 0.005);
  F.push(...cyl([x, yy, r], [x, yy + sd * 0.012, r], r * 0.62, Math.max(8, n - 4), o.rim ?? '#b8bec8', { gloss: 0.8, capCol: o.rim ?? '#b8bec8', cap0: true }));
  if (n > 10) F.push(...cyl([x, yy + sd * 0.012, r], [x, yy + sd * 0.03, r], r * 0.18, 8, '#6a707a', { gloss: 0.6 }));
  return F;
}

// ------------------------------------------------------------------ transforms
export const mapPts = (faces, f) => faces.map(F => ({ ...F, p: F.p.map(f), kids: F.kids ? mapPts(F.kids, f) : undefined }));
export const translate = (faces, d) => mapPts(faces, p => add(p, d));
export const scale = (faces, s, o = [0, 0, 0]) => mapPts(faces, p => add(o, mul(sub(p, o), s)));
export function rotZ(faces, a, o = [0, 0, 0]) { const c = Math.cos(a), s = Math.sin(a); return mapPts(faces, p => { const x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c, p[2]]; }); }
export function rotX(faces, a, o = [0, 0, 0]) { const c = Math.cos(a), s = Math.sin(a); return mapPts(faces, p => { const y = p[1] - o[1], z = p[2] - o[2]; return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c]; }); }
export function rotY(faces, a, o = [0, 0, 0]) { const c = Math.cos(a), s = Math.sin(a); return mapPts(faces, p => { const x = p[0] - o[0], z = p[2] - o[2]; return [o[0] + x * c + z * s, p[1], o[2] - x * s + z * c]; }); }
/** rotate about an arbitrary axis through o (Rodrigues) */
export function rotAxis(faces, axis, a, o = [0, 0, 0]) { const k = norm(axis), c = Math.cos(a), s = Math.sin(a);
  return mapPts(faces, p => { const v = sub(p, o); const r = add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); return add(o, r); }); }
export const recolor = (faces, f) => faces.map(F => ({ ...F, c: hex(f(F.c, F) ?? F.c) }));
export const withM = (faces, m) => faces.map(F => ({ ...F, m: { ...F.m, ...m } }));

// ------------------------------------------------------------------ environments
export const ENV = {
  day: { sun: norm([-0.55, -0.6, 0.62]), sunCol: [1.0, 0.96, 0.88], sky: [0.62, 0.72, 0.9], gnd: [0.42, 0.38, 0.34], fog: '#cfdced', fogD: [80, 900], fogMax: 0.75, shadowA: 0.42, spec: 0.5 },
  dawn: { sun: norm([0.7, 0.4, 0.25]), sunCol: [1.0, 0.72, 0.5], sky: [0.55, 0.52, 0.72], gnd: [0.4, 0.32, 0.3], fog: '#e8b8a0', fogD: [60, 700], fogMax: 0.75, shadowA: 0.34, spec: 0.5 },
  dusk: { sun: norm([-0.7, 0.3, 0.2]), sunCol: [1.0, 0.62, 0.4], sky: [0.42, 0.4, 0.62], gnd: [0.3, 0.26, 0.28], fog: '#c890a0', fogD: [60, 700], fogMax: 0.75, shadowA: 0.3, spec: 0.5 },
  storm: { sun: norm([-0.3, -0.4, 0.8]), sunCol: [0.35, 0.38, 0.46], sky: [0.3, 0.34, 0.44], gnd: [0.2, 0.2, 0.22], fog: '#3a4258', fogD: [60, 700], fogMax: 0.7, shadowA: 0.12, spec: 0.3 },
  night: { sun: norm([0.3, -0.5, 0.8]), sunCol: [0.18, 0.22, 0.36], sky: [0.16, 0.19, 0.32], gnd: [0.1, 0.09, 0.1], fog: '#1c2244', fogD: [60, 700], fogMax: 0.72, shadowA: 0.18, spec: 0.35 },
  indoor: { sun: norm([-0.5, -0.7, 0.5]), sunCol: [1.0, 0.92, 0.8], sky: [0.55, 0.56, 0.62], gnd: [0.35, 0.3, 0.28], fog: '#ffffff', fogD: [1e5, 2e5], fogMax: 0, shadowA: 0.38, spec: 0.5 },
};
/** blend two environments (weather change) */
export function envMix(a, b, u) { const o = { ...a }; for (const k of ['sunCol', 'sky', 'gnd']) o[k] = a[k].map((v, i) => lerp(v, b[k][i], u)); o.sun = norm(a.sun.map((v, i) => lerp(v, b.sun[i], u)));
  o.fog = '#' + mixc(hex(a.fog), hex(b.fog), u).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); o.shadowA = lerp(a.shadowA, b.shadowA, u); o.spec = lerp(a.spec, b.spec, u); o.fogD = [lerp(a.fogD[0], b.fogD[0], u), lerp(a.fogD[1], b.fogD[1], u)]; return o; }

// ------------------------------------------------------------------ rendering
function clipNear(pts, near) {   // Sutherland–Hodgman against depth = near (pts in camera space)
  const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const ia = a[2] >= near, ib = b[2] >= near;
    if (ia) out.push(a); if (ia !== ib) { const u = (near - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), near]); } }
  return out;
}
function shadeFace(F, n, cen, env, depth) {
  const m = F.m, base = F.c.map(v => v / 255);
  if (m.emit) { const e = m.emit; let c = base.map(v => v * 255 * e); return applyFog(c, depth, env, m); }
  const L = env.sun; const lam = Math.max(0, dot(n, L)) * (m.noSun ? 0 : 1);
  const h = (n[2] + 1) / 2; const amb = env.sky.map((s, i) => lerp(env.gnd[i], s, h) * (m.amb ?? 1));
  let c = base.map((b, i) => b * (amb[i] * 0.95 + env.sunCol[i] * lam * 1.0));
  for (const P of env.lights ?? []) { const d = sub(P.p, cen); const dist = Math.hypot(...d); const k = Math.max(0, dot(n, mul(d, 1 / dist))) * P.I / (1 + (dist / P.r) ** 2); for (let i = 0; i < 3; i++) c[i] += base[i] * P.col[i] * k; }
  if (m.gloss) { const V = norm(sub(env._cam, cen)); const Hh = norm(add(L, V)); const s = Math.pow(Math.max(0, dot(n, Hh)), 8 + m.gloss * 60) * m.gloss * env.spec * 1.4; for (let i = 0; i < 3; i++) c[i] += s * env.sunCol[i]; }
  if (m.sky) { const V = norm(sub(cen, env._cam)); const R = sub(V, mul(n, 2 * dot(V, n))); const k = m.sky * (0.5 + 0.5 * clamp(R[2] * 2 + 0.3)); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], env.sky[i] * 1.1, k); }
  c = c.map(v => 255 * (v / (1 + v * 0.18)) * 1.12);   // gentle tone curve
  return applyFog(c, depth, env, m);
}
function applyFog(c, depth, env, m) { if (m.noFog) return c; const f = clamp((depth - env.fogD[0]) / (env.fogD[1] - env.fogD[0])) * env.fogMax; return mixc(c, hex(env.fog), f); }

/** draw faces. o: { env, ground: faces drawn first unsorted (in given order), ao: metres of contact darkening, shadows: true, shadowCasters, near } */
/** a 2D-painted object living in the depth sort: draw(ctx, sx, sy, pxPerMetre, env) at world point p */
export function sprite(p, draw, o = {}) { return { p: [p, p, p], c: [0, 0, 0], m: { noShadow: true, bias: o.bias ?? 0 }, sprite: (ctx, cam, d, env) => { const S = cam.proj(p); draw(ctx, S[0], S[1], cam.F / S[2], env, S[2]); } }; }
export function render(ctx, cam, faces, o = {}) {
  const env = { ...(o.env ?? ENV.day), _cam: cam.C }; const near = o.near ?? 0.3; const aoH = o.ao ?? 1.2;
  if (o.ground) for (const F of o.ground) drawFace(ctx, cam, F, env, near, 0, true);
  if (o.shadows !== false && env.shadowA > 0.02) drawShadows(ctx, cam, o.shadowCasters ?? faces, env, near, o.shadowBlur ?? 2, o.groundZ ?? 0);
  const list = []; for (const F of faces) { const cp = F.p.map(cam.toCam); let dsum = 0, dmax = -1e9; for (const q of cp) { dsum += q[2]; dmax = Math.max(dmax, q[2]); } if (dmax < near) continue; list.push([F, cp, F.m.depth ?? (dsum / cp.length) + (F.m.bias ?? 0)]); }
  list.sort((a, b) => b[2] - a[2]);
  for (const [F, cp] of list) { if (F.sprite) { if (cp[0][2] > near) F.sprite(ctx, cam, cp[0][2], env); continue; } drawFace(ctx, cam, F, env, near, aoH, false, cp); }
}
function drawFace(ctx, cam, F, env, near, aoH, isGround, cp0) {
  const cp = cp0 ?? F.p.map(cam.toCam); const n0 = norm(cross(sub(F.p[1], F.p[0]), sub(F.p[F.p.length - 1], F.p[0])));
  let n = n0; const cen = F.p.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / F.p.length);
  const toEye = sub(cam.C, cen); if (dot(n, toEye) < 0) { if (!F.m.two) return; n = mul(n, -1); }
  const pts = clipNear(cp, near); if (pts.length < 3) return; const S = pts.map(cam.scr);
  // big faces (ground planes, water, long walls): fog per pixel (a screen gradient) instead of at the face centre
  let dmn = 1e9, dmx = 0; for (const q of cp) { dmn = Math.min(dmn, q[2]); dmx = Math.max(dmx, q[2]); } const bigFog = !F.m.noFog && !F.m.emit && dmx > env.fogD[0] && dmx > 3 * Math.max(near, dmn) && dmx - dmn > 60;
  const depth = bigFog ? 0 : Math.hypot(...toEye); const col = shadeFace(F, n, cen, env, depth); const a = F.m.alpha ?? 1;
  let clipped = false; if (F.m.clip) { const C2 = F.m.clip.map(p => cam.proj(p)); if (C2.every(q => q[2] > near)) { ctx.save(); ctx.beginPath(); C2.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); clipped = true; } }
  ctx.beginPath(); S.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  // contact darkening (ambient occlusion) on faces that touch the ground
  let zmin = 1e9, zmax = -1e9; for (const p of F.p) { zmin = Math.min(zmin, p[2]); zmax = Math.max(zmax, p[2]); }
  if (!isGround && aoH > 0 && zmin < aoH * 0.5 && zmax - zmin > 0.05 && !F.m.emit && F.m.ao !== false && Math.abs(n[2]) < 0.7) {
    const lo = F.p.find(p => p[2] === zmin); const A = cam.proj(lo), B = cam.proj([lo[0], lo[1], lo[2] + aoH]);
    if (A[2] > near && B[2] > near && Math.hypot(B[0] - A[0], B[1] - A[1]) > 1) { const g = ctx.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, css(mul(col, 0.55), a)); g.addColorStop(1, css(col, a)); ctx.fillStyle = g; }
    else ctx.fillStyle = css(col, a);
  } else if (F.m.grad) {   // vertical gradient within the face (e.g. sky reflections on glass): grad = [bottomMul, topMul]
    const lo = F.p.reduce((p, q) => (q[2] < p[2] ? q : p)), hi = F.p.reduce((p, q) => (q[2] > p[2] ? q : p)); const A = cam.proj(lo), B = cam.proj([lo[0], lo[1], hi[2]]);
    const g = ctx.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, css(mul(col, F.m.grad[0]), a)); g.addColorStop(1, css(mul(col, F.m.grad[1]), a)); ctx.fillStyle = g;
  } else ctx.fillStyle = css(col, a);
  ctx.fill(); if (a >= 1 && !F.m.noSeam) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; ctx.lineJoin = 'round'; ctx.stroke(); }
  if (F.m.tex && TEXON) drawTex(ctx, cam, F, near, n, S);
  if (bigFog) { const fw = [Math.sin(cam.yaw ?? 0), Math.cos(cam.yaw ?? 0), 0]; const z = cen[2]; const P = d => cam.proj([cam.C[0] + fw[0] * d, cam.C[1] + fw[1] * d, z]);
    const A = P(Math.max(env.fogD[0], near * 2)), B = P(env.fogD[1]); if (A[2] > near && B[2] > near && Math.hypot(B[0] - A[0], B[1] - A[1]) > 0.5) { const fc = hex(env.fog); const g = ctx.createLinearGradient(A[0], A[1], B[0], B[1]);
      for (let k = 0; k <= 6; k++) { const u = k / 6; g.addColorStop(u, css(fc, env.fogMax * u)); }
      ctx.save(); ctx.beginPath(); S.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(-3000, -3000, 9000, 9000); ctx.restore(); } }
  if (clipped) ctx.restore();
  if (F.m.edge) { ctx.strokeStyle = css(mixc(col, [255, 255, 255], 0.25), 0.5); ctx.lineWidth = F.m.edge; ctx.stroke(); }
  if (F.paint) paintOn(ctx, cam, F, near);
  if (F.kids) for (const K of F.kids) drawFace(ctx, cam, K, env, near, 0, true);
  if (F.m.glow && env.night) { /* handled by callers */ }
}

// ------------------------------------------------------------------ textures (tex3d.mjs): perspective-correct by subdividing the face into small affine cells
const PATC = new WeakMap(); let TEXON = true; export const setTextures = v => { TEXON = !!v; };
function drawTex(ctx, cam, F, near, n, S) {
  const kind = F.m.tex, def = TX.TEXDEF[kind]; if (!def) return; const size = F.m.texSize ?? def[0], A0 = (F.m.texA ?? def[1]), psz = size * (def[2] ?? 20);
  const p0 = F.p[0]; const eu = norm(sub(F.p[1], p0)); const ev = norm(cross(n, eu));
  let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; for (const p of F.p) { const d = sub(p, p0); const s = dot(d, eu), t = dot(d, ev); s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
  const W = (s, t) => add(p0, add(mul(eu, s), mul(ev, t)));
  ctx.save(); ctx.beginPath(); S.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  const T1 = TX.texOf(kind), T2 = TX.patchOf(kind); let PC = PATC.get(ctx); if (!PC) { PC = new Map(); PATC.set(ctx, PC); } let pp = PC.get(kind); if (!pp) { pp = [ctx.createPattern(T1, 'repeat'), ctx.createPattern(T2, 'repeat')]; PC.set(kind, pp); } const [pat1, pat2] = pp;
  let budget = 30000; let nDraw = 0; const so = dot(p0, eu), to_ = dot(p0, ev);
  const draw1 = (c0, c1, c3, sa, ta, du, dv, pat, img, tsz, a, op) => { if (a <= 0.01) return; const k = tsz / img.width; ctx.save(); ctx.globalCompositeOperation = op; ctx.globalAlpha = a;
    ctx.transform((c1[0] - c0[0]) / du * k, (c1[1] - c0[1]) / du * k, (c3[0] - c0[0]) / dv * k, (c3[1] - c0[1]) / dv * k, c0[0] - ((c1[0] - c0[0]) / du * sa + (c3[0] - c0[0]) / dv * ta), c0[1] - ((c1[1] - c0[1]) / du * sa + (c3[1] - c0[1]) / dv * ta));
    ctx.fillStyle = pat; ctx.fillRect(sa / k - 2, ta / k - 2, du / k + 4, dv / k + 4); ctx.restore(); };
  // adaptive quadtree: split cells that are big on screen, strongly foreshortened or cut by the near plane
  const cell = (sa, ta, du, dv, lv) => { if (budget <= 0) return;
    const P = [W(sa, ta), W(sa + du, ta), W(sa + du, ta + dv), W(sa, ta + dv)]; const D = P.map(p => cam.toCam(p)[2]); const dmx = Math.max(...D), dmn = Math.min(...D);
    if (dmx < near) return; if (dmn > near && cam.F * psz / dmn < 4 && cam.F * size / dmn < 6) return;
    if (dmn <= near) { const q = clipNear(P.map(cam.toCam), near * 1.01).map(cam.scr); if (q.length < 3) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); } if (x1 < -400 || x0 > 2320 || y1 < -400 || y0 > 1480) return; }
    const c = P.map(cam.proj); const ext = dmn > near ? Math.max(Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]), Math.hypot(c[3][0] - c[1][0], c[3][1] - c[1][1])) : 1e9;
    // off-screen cull
    if (dmn > near) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of c) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } if (x1 < -400 || x0 > 2320 || y1 < -400 || y0 > 1480) return; }
    if (lv < 24 && ((dmn <= near && Math.max(du, dv) > 0.6) || ext > 140 || (dmx / dmn > 1.3 && ext > 24))) { const hu = du / 2, hv = dv / 2; if (du > 2 * dv) { cell(sa, ta, hu, dv, lv + 1); cell(sa + hu, ta, hu, dv, lv + 1); } else if (dv > 2 * du) { cell(sa, ta, du, hv, lv + 1); cell(sa, ta + hv, du, hv, lv + 1); } else { cell(sa, ta, hu, hv, lv + 1); cell(sa + hu, ta, hu, hv, lv + 1); cell(sa, ta + hv, hu, hv, lv + 1); cell(sa + hu, ta + hv, hu, hv, lv + 1); } return; }
    if (dmn <= near) return; budget--; nDraw++;
    const dep = (D[0] + D[2]) / 2; const px = cam.F * size / dep; const fade = Math.min(1, Math.max(0, (px - 6) / 30)); const fade2 = Math.min(1, Math.max(0, (cam.F * psz / dep - 4) / 20)); if (fade <= 0 && fade2 <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(c[0][0], c[0][1]); ctx.lineTo(c[1][0], c[1][1]); ctx.lineTo(c[2][0], c[2][1]); ctx.lineTo(c[3][0], c[3][1]); ctx.closePath(); ctx.clip();
    draw1(c[0], c[1], c[3], sa + so, ta + to_, du, dv, pat2, T2, psz, 0.55 * fade2 * (F.m.patchA ?? 1), 'soft-light'); draw1(c[0], c[1], c[3], sa + so, ta + to_, du, dv, pat1, T1, size, A0 * fade, 'overlay');
    ctx.restore(); };
  const _t = Date.now(); cell(s0, t0, s1 - s0, t1 - t0, 0); if (process.env.TEXDBG && Date.now() - _t > 300) console.log('tex', kind, nDraw, Date.now() - _t, 'ms', F.p.length);
  ctx.restore();
}

/** draw 2D content on a face: F.paint(ctx) is called with a transform mapping the unit square (0..1, 0..1; v down) onto
 *  the face's corners p[3] (top-left), p[2] (top-right), p[0] (bottom-left) — affine, fine for small/flat-on faces */
function paintOn(ctx, cam, F, near) {
  const [p0, p1, p2, p3] = F.paint.corners ?? F.p; const A = cam.proj(p3), B = cam.proj(p2), D = cam.proj(p0); if (A[2] < near || B[2] < near || D[2] < near) return;
  ctx.save(); ctx.beginPath(); cam && F.p.map(cam.proj).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  ctx.transform(B[0] - A[0], B[1] - A[1], D[0] - A[0], D[1] - A[1], A[0], A[1]); F.paint.fn(ctx); ctx.restore();
}

/** cast shadows on the ground plane z = gz: all casters projected along the sun, drawn into one mask (no double darkening) */
let SHC = null;
function drawShadows(ctx, cam, faces, env, near, blur, gz) {
  const L = env.sun; if (L[2] < 0.05) return; const tr = ctx.getTransform(); const W = Math.ceil(ctx.canvas.width), H = Math.ceil(ctx.canvas.height);
  if (!SHC || SHC.width !== W || SHC.height !== H) SHC = createCanvas(W, H); const g = SHC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(tr);
  g.fillStyle = '#000'; let any = false;
  for (const F of faces) { if (F.m.noShadow || F.m.emit || (F.m.alpha ?? 1) < 0.5) continue; let zmax = -1e9; for (const p of F.p) zmax = Math.max(zmax, p[2]); if (zmax <= gz + 0.02) continue;
    const pr = F.p.map(p => { const h = Math.max(0, p[2] - gz); return [p[0] - L[0] / L[2] * h, p[1] - L[1] / L[2] * h, gz]; }).map(cam.toCam); const pts = clipNear(pr, near); if (pts.length < 3) continue;
    g.beginPath(); pts.map(cam.scr).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); any = true; }
  if (!any) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = env.shadowA; if (blur) ctx.filter = `blur(${Math.max(1, blur * tr.a)}px)`; ctx.drawImage(SHC, 0, 0); ctx.restore();
}

/** soft round glow (lights at night) at a world point */
export function glowAt(ctx, cam, P, rM, col, a = 0.6) { const S = cam.proj(P); if (S[2] < 0.3) return; const r = cam.F * rM / S[2]; if (r < 0.5) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(S[0], S[1], 0, S[0], S[1], r); const c = hex(col); g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.fillRect(S[0] - r, S[1] - r, 2 * r, 2 * r); ctx.restore(); }
/** screen-space helpers */
export const at = (cam, P) => cam.proj(P);
export const pxPerM = (cam, d) => cam.F / d;
