// sprites3d.mjs — real 3D models rendered once into cached sprites, used by the animated 2D elements (which keep their
// pops, rises and moves): Washington Monument, the Montevideo obelisk with its bronze figures, the Obelisco lying on the
// grass, the llama, the bombo, the long truck carrying the Obelisco, the crane.
import { createCanvas } from '@napi-rs/canvas';
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import { washingtonM } from './pics3d.mjs';
const { face, cbox, cyl, ellipsoid, TAU } = M;
const lerp = (a, b, u) => a + (b - a) * u;

const CACHE = new Map();
/** render faces into a tight sprite. o: { yaw, pitch, dist, ppm (px per metre at the target), at: [x,y,z] target, env, anchors: {name: [x,y,z]} } */
export function spriteOf(key, build, o = {}) {
  if (CACHE.has(key)) return CACHE.get(key);
  const F = build(); const at = o.at ?? [0, 0, 0], dist = o.dist ?? 200, yaw = o.yaw ?? 0, pitch = o.pitch ?? 0, ppm = o.ppm ?? 10;
  const pos = [at[0] - Math.sin(yaw) * Math.cos(pitch) * dist, at[1] - Math.cos(yaw) * Math.cos(pitch) * dist, at[2] - Math.sin(pitch) * dist];
  let cam = M.camera({ pos, yaw, pitch, f: ppm * dist, cx: 0, cy: 0 });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of F) for (const p of f.p) { const q = cam.proj(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const pad = o.pad ?? 8, W = Math.ceil(x1 - x0 + pad * 2), H = Math.ceil(y1 - y0 + pad * 2);
  cam = M.camera({ pos, yaw, pitch, f: ppm * dist, cx: pad - x0, cy: pad - y0 });
  const cv = createCanvas(W, H), g = cv.getContext('2d');
  const env = { ...M.ENV[o.env ?? 'day'], fogMax: 0, ...(o.envOver ?? {}) };
  M.render(g, cam, F, { env, shadows: false });
  o.post?.(g, cam, W, H);
  const anchors = {}; for (const [k, p] of Object.entries(o.anchors ?? {})) anchors[k] = cam.proj(p);
  const base = cam.proj(o.base ?? [at[0], at[1], 0]);
  const S = { cv, W, H, bx: base[0], by: base[1], top: pad, anchors, cam, ppm };
  CACHE.set(key, S); return S;
}
/** draw a sprite with its base point at (0,0), scaled so its full height from base to top is hPx */
export function drawSprite(ctx, S, hPx, o = {}) { const k = hPx / (S.by - S.top); ctx.save(); if (o.flip) ctx.scale(-1, 1);
  if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = `rgba(20,24,34,${o.shadowA ?? 0.3})`; ctx.beginPath(); ctx.ellipse((o.shx ?? 0.1) * S.W * k, 0, S.W * k * (o.shw ?? 0.55), Math.max(6, S.W * k * 0.07), 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.drawImage(S.cv, -S.bx * k, -S.by * k, S.W * k, S.H * k); ctx.restore(); return k; }

// ------------------------------------------------------------------ models
const BRONZE = '#7a5f36';
const bronze = faces => M.withM(M.recolor(faces, () => BRONZE), { gloss: 0.9, sky: 0.25 });
/** Montevideo: Obelisco a los Constituyentes de 1830 — a three-sided granite shaft (~40 m) with three bronze figures at its foot */
export function mvdObeliscoModel(x = 0, y = 0) { const F = [], H = 40, r0 = 3.4, r1 = 1.5, rose = '#d9a69a';
  F.push(...M.lathe(x, y, 0, [[9.5, 0], [9.5, 0.5], [8.6, 0.5], [8.6, 1.0], [7.6, 1.0], [7.6, 1.5]], 3, '#c9b9ac', {}).map(f => ({ ...f, m: { ...f.m, smooth: false } })));
  const tri = (r, z) => [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * TAU / 3 + Math.PI / 3; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
  const ped = (z0, z1, r, col) => { const A = tri(r, z0), B = tri(r, z1); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; F.push(face([A[i], A[j], B[j], B[i]], col, { grad: [0.9, 1.04] })); } F.push(face(B, col)); };
  ped(1.5, 6.5, 5.2, '#cfa496'); ped(6.5, 7.2, 5.8, '#e0b8aa');
  const A = tri(r0, 7.2), B = tri(r1, 7.2 + H - 4);
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; F.push(face([A[i], A[j], B[j], B[i]], rose, { grad: [0.88, 1.06], gloss: 0.4 })); F.push(face([B[i], B[j], [x, y, 7.2 + H]], '#e6b4a6', { gloss: 0.4 })); }
  // three bronze figures, one in front of each face of the pedestal, standing on a ledge
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3, px = x + Math.cos(a) * 7.4, py = y + Math.sin(a) * 7.4;
    F.push(...cbox(px, py, 1.5, 3.4, 3.4, 1.6, '#c4a090'));
    F.push(...bronze(M.translate(MD.person(px, py, { seed: 40 + i, scale: 3.8, t: 0, cheer: i === 1 }), [0, 0, 3.1]))); }
  return F; }
/** the Buenos Aires Obelisco lying on its side (pivoted onto the ground, tip towards +x) */
export function lyingObeliscoModel() { return M.translate(M.rotY(MD.obelisco(0, 0, { noPlinth: true }), Math.PI / 2, [0, 0, 0]), [0, 0, 3.4]); }
/** a llama (≈1.8 m to the ears): cream wool, brown face, long neck, banana ears */
export function llamaModel(o = {}) { const F = [], wool = '#e9d7b3', woolD = '#cdb38a', face_ = '#7a5a3e', dark = '#2a1e16';
  F.push(...ellipsoid([0, 0, 1.0], [0.68, 0.34, 0.38], 18, 10, wool));
  F.push(...ellipsoid([-0.1, 0, 1.12], [0.55, 0.3, 0.26], 14, 8, '#efe0c0'));   // fluffy back
  for (const [lx, ly] of [[-0.42, -0.15], [-0.42, 0.15], [0.42, -0.15], [0.42, 0.15]]) { F.push(...cyl([lx, ly, 0.95], [lx, ly, 0.42], 0.12, 10, wool, { r1: 0.085 }), ...cyl([lx, ly, 0.42], [lx + 0.02, ly, 0.05], 0.065, 8, woolD, { r1: 0.055 }), ...ellipsoid([lx + 0.05, ly, 0.035], [0.08, 0.055, 0.035], 8, 4, dark)); }
  F.push(...cyl([0.5, 0, 1.12], [0.7, 0, 1.78], 0.2, 14, wool, { r1: 0.14 }));
  F.push(...ellipsoid([0.75, 0, 1.86], [0.19, 0.14, 0.15], 14, 9, wool));
  F.push(...ellipsoid([0.92, 0, 1.82], [0.13, 0.085, 0.085], 12, 7, face_));
  F.push(...ellipsoid([1.03, 0, 1.82], [0.035, 0.055, 0.045], 8, 5, dark));
  for (const s of [-1, 1]) { F.push(...ellipsoid([0.82, s * 0.115, 1.9], [0.035, 0.025, 0.035], 6, 4, dark, { gloss: 1 })); F.push(...M.rotAxis(ellipsoid([0.68, s * 0.085, 2.07], [0.035, 0.025, 0.1], 8, 5, woolD), [1, 0, 0], s * 0.25, [0.68, s * 0.085, 1.98])); }
  F.push(...ellipsoid([-0.68, 0, 1.15], [0.1, 0.08, 0.14], 8, 5, wool));
  return F; }
/** the bombo legüero: wooden shell, two white skins, zig-zag ropes, red-and-white rims */
export function bomboModel() { const F = [], R = 0.33, L = 0.36, zc = R + 0.05;
  F.push(...cyl([-L / 2, 0, zc], [L / 2, 0, zc], R, 28, '#8a4a22', { gloss: 0.6, caps: false, two: true }));
  F.push(...cyl([L / 2, 0, zc], [L / 2 + 0.04, 0, zc], R + 0.025, 28, '#c8202c', { gloss: 0.6, capCol: '#f4ecdc', cap0: false }));
  F.push(...cyl([-L / 2, 0, zc], [-L / 2 - 0.04, 0, zc], R + 0.025, 28, '#c8202c', { gloss: 0.6, capCol: '#f4ecdc' }));
  for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU, a1 = (i + 0.5) / 12 * TAU; const P = (a, x) => [x, Math.cos(a) * (R + 0.012), zc + Math.sin(a) * (R + 0.012)];
    F.push(...MD.beam(P(a0, -L / 2 + 0.01), P(a1, L / 2 - 0.01), 0.014, 0.012, '#f0e6c8'), ...MD.beam(P(a1, L / 2 - 0.01), P(a0 + TAU / 12, -L / 2 + 0.01), 0.014, 0.012, '#f0e6c8')); }
  return F; }
/** the long truck with the Obelisco strapped on its deck, seen from the side */
export function truckLoadedModel(o = {}) { const F = [...MD.longTruck(0, 0, { len: 62, spin: 0 })];
  if (o.load !== false) F.push(...M.translate(M.rotY(MD.obelisco(0, 0, { noPlinth: true }), Math.PI / 2, [0, 0, 0]), [3.5, 0, MD.TRUCK_DECK + 3.45]));
  return F; }

// ------------------------------------------------------------------ ready sprites
export const SPR = {
  washington: () => spriteOf('wash', () => washingtonM(0, 0), { yaw: 0.35, pitch: 0.05, dist: 900, ppm: 6, at: [0, 0, 80] }),
  mvd: () => spriteOf('mvd', () => mvdObeliscoModel(), { yaw: 0.5, pitch: 0.04, dist: 260, ppm: 22, at: [0, 0, 20] }),
  lying: () => spriteOf('lying', lyingObeliscoModel, { yaw: 0.25, pitch: 0.16, dist: 300, ppm: 18, at: [33, 0, 2], base: [0, 0, 0], anchors: { tip: [67.5, 0, 3.4] } }),
  llama: () => spriteOf('llama', llamaModel, { yaw: 0.35, pitch: 0.06, dist: 18, ppm: 300, at: [0.1, 0, 1], base: [0.1, 0, 0], anchors: { mouth: [1.0, -0.04, 1.77], eye: [0.82, -0.115, 1.9], top: [0.68, 0, 2.15] } }),
  bombo: () => spriteOf('bombo', bomboModel, { yaw: 0.8, pitch: 0.18, dist: 8, ppm: 400, at: [0, 0, 0.38], base: [0, 0, 0] }),
  truck: (load = true) => spriteOf('truck' + load, () => truckLoadedModel({ load }), { yaw: 0.0, pitch: 0.06, dist: 300, ppm: 14, at: [30, 0, 2], base: [30, 0, 0] }),
};
/** draw a sprite scaled so the distance from its base to anchor 'a' is lenPx along x */
export function drawSpriteLen(ctx, S, a, lenPx, o = {}) { const A = S.anchors[a]; const k = lenPx / Math.abs(A[0] - S.bx); ctx.save();
  if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = 'rgba(20,24,34,.3)'; ctx.beginPath(); ctx.ellipse(lenPx / 2, 4, lenPx * 0.55, 18, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.drawImage(S.cv, -S.bx * k, -S.by * k, S.W * k, S.H * k); ctx.restore(); return k; }
