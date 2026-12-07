// models3d.mjs — real 3D models (metres) for "¿Quién robó el Obelisco?", built from m3d primitives:
// the Obelisco (67,5 m, 6,8 m base, door, top windows, lightning rod), Buenos Aires buildings (window grids, cornices,
// shops, rooftop tanks), cars + taxis, the colectivo (line 60), the extra-long heavy-haul truck, the mobile crane,
// street lamps, traffic lights and people (for the fiesta).
import * as M from './m3d.mjs';
const { face, quad, box, cbox, frustum, pyramid, cyl, lathe, ellipsoid, sphere, wheel, translate, rotZ, rotX, rotY, rotAxis, add, sub, mul, norm, cross, rng, hex, mixc, TAU } = M;
const lerp = (a, b, u) => a + (b - a) * u;

/** a broken stone / concrete chunk: a coarse ellipsoid with jittered vertices (shared corners move together), flat facets,
 *  a slightly varied tone per facet, the underside flattened onto the ground z0 */
export function rockChunk(c, R, col, seed = 1, m = {}) { const r = rng(seed * 7 + 3), J = new Map(), z0 = m.z0 ?? 0; const F = [];
  const jit = p => { const k = p.map(v => v.toFixed(3)).join(','); if (!J.has(k)) J.set(k, [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.4]); const j = J.get(k); return [p[0] + j[0] * R[0], p[1] + j[1] * R[1], Math.max(z0, p[2] + j[2] * R[2])]; };
  for (const f of ellipsoid(c, R, 7, 5, col)) { const P = f.p.map(jit); const tris = P.length === 4 ? [[P[0], P[1], P[2]], [P[0], P[2], P[3]]] : [P];
    for (const T of tris) { if (T.every(q => q[2] <= z0 + 1e-4)) continue; F.push(face(T, shadeHex(col, (r() - 0.5) * 0.16), { tex: 'stone', texSize: 1.2, texA: 0.5, ...m, smooth: false })); } }
  return F; }

/** extrude a side profile [[x, z], ...] (counter-clockwise seen from -y) between y0 and y1. cols[i] colours the strip
 *  from point i to i+1 (glass, paint…), mats[i] its material. Returns { faces, side0, side1 } (side0 faces -y). */
export function extrude(prof, y0, y1, col, o = {}) {
  const F = []; const n = prof.length;
  for (let i = 0; i < n; i++) { const [xa, za] = prof[i], [xb, zb] = prof[(i + 1) % n]; const c = o.cols?.[i] ?? col; const m = { ...(o.m ?? {}), ...(o.mats?.[i] ?? {}) };
    F.push(quad([xb, y0, zb], [xa, y0, za], [xa, y1, za], [xb, y1, zb], c, m)); }
  const side0 = face(prof.map(([x, z]) => [x, y0, z]), o.sideCol ?? col, o.m ?? {});
  const side1 = face(prof.slice().reverse().map(([x, z]) => [x, y1, z]), o.sideCol ?? col, o.m ?? {});
  return { faces: F, side0, side1 };
}
/** a decal polygon [[x, z], ...] on the plane y = y (facing -y if sgn = -1) */
export const decalY = (pts, y, col, m = {}, sgn = -1) => { const P = pts.map(([x, z]) => [x, y, z]); return face(sgn < 0 ? P : P.reverse(), col, m); };
/** a beam (box) along the segment p0→p1 with width w and height h (up vector ~ z) */
export function beam(p0, p1, w, h, col, m = {}) {
  const a = norm(sub(p1, p0)); let up = [0, 0, 1]; if (Math.abs(M.dot(a, up)) > 0.95) up = [1, 0, 0]; const s = norm(cross(a, up)); const u = cross(s, a);
  const c = (p, i, j) => add(p, add(mul(s, i * w / 2), mul(u, j * h / 2)));
  const A = [c(p0, -1, -1), c(p0, 1, -1), c(p0, 1, 1), c(p0, -1, 1)], B = [c(p1, -1, -1), c(p1, 1, -1), c(p1, 1, 1), c(p1, -1, 1)]; const F = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.push(quad(A[i], A[j], B[j], B[i], col, m)); } F.push(face([B[0], B[1], B[2], B[3]], col, m)); F.push(face([A[3], A[2], A[1], A[0]], col, m)); return F;
}

/** paint text on a face of size wM × hM metres (unit square → metres × 100, so fonts are ~100 px) */
export const textPaint = (text, wM, hM, o = {}) => ({ fn: ctx => { ctx.save(); ctx.scale(1 / (wM * 100), 1 / (hM * 100)); ctx.fillStyle = o.col ?? '#ffffff'; ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle';
  let fs = (o.size ?? 0.62) * hM * 100; ctx.font = `${o.weight ?? 900} ${fs}px Nunito`; const mw = ctx.measureText(text).width, lim = wM * 100 * (o.fill ?? 0.9); if (mw > lim) { fs *= lim / mw; ctx.font = `${o.weight ?? 900} ${fs}px Nunito`; }
  const x = (o.align ?? 'center') === 'center' ? wM * 50 : wM * 100 * 0.05; ctx.fillText(text, x, hM * 50 + fs * 0.04); ctx.restore(); } });

// ======================================================================= THE OBELISCO
/** base centre (x, y), standing on z = z0. o: { night, lit (0..1 floodlights), noPlinth } */
export function obelisco(x, y, o = {}) {
  const z0 = o.z0 ?? 0, pl = o.noPlinth ? 0 : 0.55, zs = z0 + pl, zt = zs + 63.4, ztip = zs + 67.5 - pl; const w0 = 6.8, w1 = 3.45;
  const night = !!o.night, stone = night ? '#d8cdb8' : '#efe9de';
  const gm = night ? { grad: [1.9, 0.75], ao: false } : { grad: [0.86, 1.04], ao: false };
  const F = [];
  const shaft = frustum(x, y, zs, zt, w0, w0, w1, w1, stone, { ...gm, cap: false });
  const wAt = z => lerp(w0, w1, (z - zs) / (zt - zs));
  // per face decals: stone courses, the door (front), the four little windows near the top
  const faceDec = (k) => { const kids = []; const off = 0.03;
    const P = (u, z) => { const w = wAt(z), h = w / 2 + off; const ang = [[-1, 0], [0, 1], [1, 0], [0, -1]][k];   // k=0 front(-y): u along +x
      if (k === 0) return [x + u * w / 2, y - h, z]; if (k === 1) return [x + h, y + u * w / 2, z]; if (k === 2) return [x - u * w / 2, y + h, z]; return [x - h, y - u * w / 2, z]; };
    const dark = night ? '#9a8c78' : '#d4ccbe';
    for (let z = zs + 4.2; z < zt - 2; z += 4.2) kids.push(face([P(-1, z), P(1, z), P(1, z + 0.07), P(-1, z + 0.07)], dark, { ao: false, noShadow: true }));
    if (k === 0) kids.push(face([P(-0.18, zs), P(0.18, zs), P(0.18, zs + 2.6), P(-0.18, zs + 2.6)], night ? '#3a2e22' : '#5e5244', { noShadow: true }));
    const wz = zt - 3.4; kids.push(face([P(-0.14, wz), P(0.14, wz), P(0.14, wz + 1.3), P(-0.14, wz + 1.3)], night ? '#ffd890' : '#3a4660', night ? { emit: 1.1, noShadow: true } : { sky: 0.5, noShadow: true }));
    return kids; };
  shaft.forEach((f, k) => { f.kids = faceDec(k); }); F.push(...shaft);
  F.push(...pyramid(x, y, zt, w1, w1, ztip - zt, stone, { ao: false }));
  F.push(...cyl([x, y, ztip - 0.2], [x, y, ztip + 1.6], 0.05, 6, '#4a4a52', { noShadow: true }));
  if (!o.noPlinth) { F.push(...cbox(x, y, z0, 8.4, 8.4, pl * 0.55, night ? '#8a8070' : '#c9c1b2')); F.push(...cbox(x, y, z0 + pl * 0.55, 7.6, 7.6, pl * 0.45, night ? '#a09480' : '#dad3c5')); }
  return F;
}
/** the night floodlights for env.lights */
export const obeliscoLights = (x, y, I = 1) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ p: [x + a * 9, y + b * 9, 0.6], col: [1.0, 0.82, 0.58], I: 2.2 * I, r: 28 }));
/** the oval garden of the Plaza de la República + the square hole (o.hole) */
export function plaza(x, y, o = {}) {
  const F = []; const n = 40, rx = o.rx ?? 34, ry = o.ry ?? 16; const night = !!o.night;
  const ring = (rxx, ryy, z) => [...Array(n)].map((_, i) => [x + Math.cos(i / n * TAU) * rxx, y + Math.sin(i / n * TAU) * ryy, z]);
  F.push(face(ring(rx + 2, ry + 1.2, 0.01), night ? '#5a5658' : '#bdb6aa', { ao: false }));        // paving ring
  F.push(face(ring(rx, ry, 0.03), night ? '#24402a' : '#5f9a48', { ao: false }));                    // the lawn
  const S = []; if (o.hole) { const P = pit(x, y, { night }); F.push(...P.under); S.push(...P.solids); }
  if (o.tape) S.push(...crimeTape(x, y, 7.4));
  return { ground: F, solids: S };
}

/** the pit left where the Obelisco was torn out: a raw square shaft (walls + floor seen through the opening), broken
 *  concrete rim with chunks, bent rebar, cut cables, scattered rubble on the lawn */
export function pit(x, y, o = {}) {
  const U = [], F = [], w = 6.8, hw = w / 2, dep = 3.2, night = !!o.night, r = rng(17);
  const open = [[x - hw, y - hw, 0.06], [x + hw, y - hw, 0.06], [x + hw, y + hw, 0.06], [x - hw, y + hw, 0.06]];
  const raw = night ? '#4a4238' : '#8a7f70', dark = night ? '#14100c' : '#2a2420', mud = night ? '#2a2018' : '#4a3a2a';
  const cl = { clip: open, ao: false, two: true };
  U.push(face([[x - hw, y - hw, -dep], [x + hw, y - hw, -dep], [x + hw, y + hw, -dep], [x - hw, y + hw, -dep]], mud, cl));          // floor
  U.push(face([[x - hw, y + hw, 0.06], [x + hw, y + hw, 0.06], [x + hw, y + hw, -dep], [x - hw, y + hw, -dep]], raw, { ...cl, grad: [0.35, 1.0] }));   // far wall
  U.push(face([[x - hw, y - hw, 0.06], [x - hw, y + hw, 0.06], [x - hw, y + hw, -dep], [x - hw, y - hw, -dep]], shadeHex(raw, -0.25), { ...cl, grad: [0.3, 0.9] }));
  U.push(face([[x + hw, y - hw, 0.06], [x + hw, y + hw, 0.06], [x + hw, y + hw, -dep], [x + hw, y - hw, -dep]], shadeHex(raw, -0.15), { ...cl, grad: [0.3, 0.95] }));
  U.push(face([[x - hw, y - hw, 0.06], [x + hw, y - hw, 0.06], [x + hw, y - hw, -dep], [x - hw, y - hw, -dep]], dark, cl));
  // the formwork lines on the far wall + a puddle on the floor
  for (let k = 1; k < 4; k++) U.push(face([[x - hw, y + hw - 0.01, -k * 0.8], [x + hw, y + hw - 0.01, -k * 0.8], [x + hw, y + hw - 0.01, -k * 0.8 + 0.05], [x - hw, y + hw - 0.01, -k * 0.8 + 0.05]], shadeHex(raw, -0.3), cl));
  U.push(...[...Array(10)].map((_, i) => [x + Math.cos(i / 10 * TAU) * 1.6 + 0.6, y + Math.sin(i / 10 * TAU) * 1.0 + 0.8, -dep + 0.01]).length ? [face([...Array(10)].map((_, i) => [x + Math.cos(i / 10 * TAU) * 1.6 + 0.6, y + Math.sin(i / 10 * TAU) * 1.0 + 0.8, -dep + 0.01]), night ? '#3a4a6a' : '#7a90a8', { ...cl, sky: 0.6, gloss: 1 })] : []);
  // the stump of the plinth: a low stone collar around the opening, broken into uneven slabs
  const stone = night ? '#8a8070' : '#d2cabb';
  const rim = (ax, ay, bx, by, nx, ny) => { const n = 7; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h0 = 0.14 + r() * 0.2, wd = 0.5 + r() * 0.25, L = w / n;
    const cx = lerp(ax, bx, u) + nx * wd * 0.5, cy = lerp(ay, by, u) + ny * wd * 0.5; const R = nx ? [wd * 0.62, L * 0.62, h0] : [L * 0.62, wd * 0.62, h0];
    F.push(...rockChunk([cx, cy, h0 * 0.35], R, i % 2 ? stone : shadeHex(stone, -0.08), 40 + i * 4 + Math.round((nx + 2) * 10 + ny * 3)));
    if (r() < 0.45) { const s2 = 0.12 + r() * 0.15; F.push(...rockChunk([cx + (r() - 0.5) * L * 0.5 + nx * wd * 0.6, cy + (r() - 0.5) * L * 0.5 + ny * wd * 0.6, s2 * 0.4], [s2 * 1.3, s2, s2 * 0.9], shadeHex(stone, -0.1), 90 + i * 3)); } } };
  rim(x - hw, y - hw, x + hw, y - hw, 0, -1); rim(x - hw, y + hw, x + hw, y + hw, 0, 1); rim(x - hw, y - hw, x - hw, y + hw, -1, 0); rim(x + hw, y - hw, x + hw, y + hw, 1, 0);
  // a few bent rebar ends and a cut cable on the far side
  for (let i = 0; i < 9; i++) { const side = i % 3; const u = 0.1 + r() * 0.8; let a, dir;
    if (side === 0) { a = [x - hw + u * w, y + hw - 0.05, 0.15]; dir = [(r() - 0.5) * 0.3, -0.15 - r() * 0.2, 0.35 + r() * 0.3]; } else if (side === 1) { a = [x - hw + 0.05, y - hw + u * w, 0.15]; dir = [0.2 + r() * 0.15, (r() - 0.5) * 0.3, 0.3 + r() * 0.3]; }
    else { a = [x + hw - 0.05, y - hw + u * w, 0.15]; dir = [-0.2 - r() * 0.15, (r() - 0.5) * 0.3, 0.3 + r() * 0.3]; }
    const b = add(a, dir), c = add(b, [dir[0] * 0.8 + (r() - 0.5) * 0.2, dir[1] * 0.8, -0.08]); F.push(...cyl(a, b, 0.02, 5, '#6a4030', { caps: false, noShadow: true }), ...cyl(b, c, 0.02, 5, '#7a4a34', { caps: false, noShadow: true })); }
  F.push(...cyl([x + 1.2, y + hw - 0.1, 0.1], [x + 1.4, y + hw - 0.5, 0.5], 0.04, 6, '#1a1a1a', { caps: false }), ...cyl([x + 1.4, y + hw - 0.5, 0.5], [x + 1.8, y + hw - 0.7, 0.3], 0.04, 6, '#1a1a1a', { caps: false }));
  // small rubble on the grass, mostly near the rim
  for (let i = 0; i < 34; i++) { const a = r() * TAU, d = hw + 0.7 + r() * r() * 3.5; const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * 0.9, sz = 0.08 + r() * 0.22;
    F.push(...rockChunk([cx, cy, sz * 0.35], [sz * (1 + r() * 0.6), sz * (0.8 + r() * 0.4), sz * (0.6 + r() * 0.5)], r() < 0.6 ? stone : shadeHex(stone, -0.15), 200 + i)); }
  return { under: U, solids: F };
}
/** police tape around the pit on four posts + traffic cones */
export function crimeTape(x, y, hw) { const F = []; const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * hw, y + b * hw]);
  for (const [px, py] of P) { F.push(...cyl([px, py, 0], [px, py, 1.1], 0.05, 6, '#e8e8e8', { caps: true })); F.push(...lathe(px + 0.6, py - 0.4, 0, [[0.22, 0], [0.2, 0.06], [0.04, 0.7], [0, 0.72]], 10, '#ff6a1a', { cols: ['#ff6a1a', '#ff6a1a', '#ff6a1a'] })); }
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; const sag = (u) => -Math.sin(u * Math.PI) * 0.12; const n = 6;
    for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n; const A = [lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)], B = [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1)];
      const tp = face([[A[0], A[1], 1.0 + sag(u0)], [B[0], B[1], 1.0 + sag(u1)], [B[0], B[1], 1.09 + sag(u1)], [A[0], A[1], 1.09 + sag(u0)]], k % 2 ? '#ffd21a' : '#1a1a1a', { two: true, noShadow: true, ao: false, emit: 0.95 }); F.push(tp); } }
  return F; }

// ======================================================================= BUILDINGS
const BA_COLS = ['#d9cdb6', '#c8b9a0', '#b9aea0', '#e2dccd', '#a99c8a', '#cfc4ae', '#8f8a86', '#b8a48a', '#d6c9b2', '#9da3ab'];
/** a city building: footprint x0..x1 × y0..y1, height h. o: { col, night, seed, floor (m), glass (tower), sideVisible: 'left'|'right'|null, sign } */
export function building(x0, y0, x1, y1, h, o = {}) {
  const r = rng(o.seed ?? 1), night = !!o.night, col = o.col ?? BA_COLS[Math.floor(r() * BA_COLS.length)], fl = o.floor ?? 3.3;
  const glass = !!o.glass, F = [];
  const b = box(x0, y0, 0, x1, y1, h, glass ? '#5a6a80' : col, { topCol: night ? '#2a2a34' : '#8a8680', ...(glass ? {} : { tex: o.tex ?? 'plaster', texSize: 4 }) });
  const winOn = () => r() < (o.lit ?? 0.42);
  const winCol = () => night ? (winOn() ? (r() < 0.75 ? '#ffd28a' : '#cfe0ff') : '#1c2030') : (glass ? '#7d93ae' : '#3f4a5c');
  const winM = () => night ? (null) : { sky: glass ? 0.6 : 0.45, gloss: 0.6 };
  const grid = (k, u0, u1) => {   // windows on face k (0 front -y, 1 right +x, 3 left -x) between u0..u1 along the face
    const kids = []; const W = u1 - u0; const nx = Math.max(1, Math.floor(W / (o.bay ?? 3.0))); const bw = W / nx; const ww = bw * (glass ? 0.86 : 0.52), wh = fl * (glass ? 0.8 : 0.58);
    const P = (u, z) => k === 0 ? [u, y0 - 0.04, z] : k === 1 ? [x1 + 0.04, u, z] : [x0 - 0.04, u, z];
    const floors = Math.floor((h - 4.5) / fl);
    for (let f = 0; f < floors; f++) { const z = 4.5 + f * fl + (fl - wh) * 0.45; if (z + wh > h - 0.8) break;
      for (let i = 0; i < nx; i++) { const uc = u0 + (i + 0.5) * bw; const a = uc - ww / 2, c = uc + ww / 2; const c0 = winCol(); const lit = night && c0 !== '#1c2030';
        const pts = k === 3 ? [P(c, z), P(a, z), P(a, z + wh), P(c, z + wh)] : [P(a, z), P(c, z), P(c, z + wh), P(a, z + wh)];
        kids.push(face(pts, c0, lit ? { emit: 0.85 + r() * 0.3, noShadow: true } : { ...(winM() ?? {}), noShadow: true })); } }
    // ground floor: shop fronts (lit at night) + an awning band
    const gz = 0.25, gh = 3.2; const sp = Math.max(1, Math.floor(W / 6));
    for (let i = 0; i < sp; i++) { const a = u0 + (i + 0.08) * W / sp, c = u0 + (i + 0.92) * W / sp; const pts = k === 3 ? [P(c, gz), P(a, gz), P(a, gz + gh), P(c, gz + gh)] : [P(a, gz), P(c, gz), P(c, gz + gh), P(a, gz + gh)];
      kids.push(face(pts, night ? (r() < 0.7 ? '#ffe0a8' : '#a8d0ff') : '#2e3846', night ? { emit: 0.9, noShadow: true } : { sky: 0.5, gloss: 0.5, noShadow: true })); }
    return kids; };
  b[0].kids = grid(0, x0 + 0.6, x1 - 0.6);
  if (o.sideVisible === 'right') b[1].kids = grid(1, y0 + 0.6, y1 - 0.6);
  if (o.sideVisible === 'left') b[3].kids = grid(3, y0 + 0.6, y1 - 0.6);
  F.push(...b);
  if (!glass) F.push(...box(x0 - 0.35, y0 - 0.35, h - 0.6, x1 + 0.35, y1 + 0.35, h, shadeHex(col, -0.12), { ao: false }));   // cornice
  F.push(...box(x0 - 0.15, y0 - 0.25, 3.5, x1 + 0.15, y0, 3.9, shadeHex(col, -0.2), { ao: false }));                            // first-floor band
  // rooftop: water tank on legs, AC units, antenna
  if (r() < 0.7) { const tx = lerp(x0 + 3, x1 - 3, r()), ty = lerp(y0 + 3, y1 - 3, r()); F.push(...cbox(tx, ty, h, 2.6, 2.6, 1.5, '#5a5048')); F.push(...lathe(tx, ty, h + 1.5, [[1.5, 0], [1.5, 2.4], [0, 2.9]], 10, night ? '#3a3632' : '#8a8076')); }
  if (r() < 0.6) for (let i = 0; i < 2; i++) F.push(...cbox(lerp(x0 + 2, x1 - 2, r()), lerp(y0 + 2, y1 - 2, r()), h, 1.4, 1.0, 1.0, '#9a9a9a'));
  if (r() < 0.35) { const ax = lerp(x0 + 2, x1 - 2, r()), ay = lerp(y0 + 2, y1 - 2, r()); F.push(...cyl([ax, ay, h], [ax, ay, h + 9], 0.12, 5, '#3a3a40', { noShadow: true })); }
  // a rooftop billboard
  if (o.sign) { const { text, col: sc, w = (x1 - x0) * 0.8, hh = 7 } = o.sign; const cx = (x0 + x1) / 2, yy = y0 + 1;
    F.push(...beam([cx - w * 0.3, yy + 0.5, h], [cx - w * 0.3, yy + 0.5, h + 2], 0.3, 0.3, '#3a3a3a')); F.push(...beam([cx + w * 0.3, yy + 0.5, h], [cx + w * 0.3, yy + 0.5, h + 2], 0.3, 0.3, '#3a3a3a'));
    const s = face([[cx - w / 2, yy, h + 2], [cx + w / 2, yy, h + 2], [cx + w / 2, yy, h + 2 + hh], [cx - w / 2, yy, h + 2 + hh]], sc, night ? { emit: 1.05 } : { gloss: 0.3 });
    s.paint = textPaint(text, w, hh, { size: 0.62 });
    F.push(s); F.push(...box(cx - w / 2, yy + 0.02, h + 2, cx + w / 2, yy + 0.4, h + 2 + hh, '#2a2a30', { ao: false })); }
  return F;
}
export function shadeHex(c, k) { const a = hex(c); const t = k < 0 ? [0, 0, 0] : [255, 255, 255]; const m = mixc(a, t, Math.abs(k)); return '#' + m.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }

// ======================================================================= CARS (driving along x; nose towards +x, dir flips)
const CAR_COLS = ['#c9ced6', '#2a3a5a', '#8a1c1c', '#f2f2ee', '#3a3d42', '#1c1c20', '#6a7a8a', '#b0a48a'];
/** a car at (x, y) (centre of the footprint on the ground). o: { col, dir ±1, taxi, night, spin (wheel angle), seed } */
export function car(x, y, o = {}) {
  const r = rng(o.seed ?? 3), taxi = !!o.taxi, col = taxi ? '#151517' : (o.col ?? CAR_COLS[Math.floor(r() * CAR_COLS.length)]), night = !!o.night, L = 4.4, W = 1.8;
  const glass = night ? '#141824' : '#2a3442', gM = { sky: 0.55, gloss: 0.9 };
  const prof = [[-2.2, 0.32], [2.2, 0.32], [2.24, 0.62], [2.12, 0.82], [1.0, 0.95], [0.35, 1.42], [-0.95, 1.44], [-1.65, 1.0], [-2.2, 0.92], [-2.26, 0.6]];
  const cols = { 4: glass, 5: taxi ? '#f2c21a' : col, 6: glass }; const mats = { 4: gM, 6: gM, 3: { gloss: 0.7 }, 7: { gloss: 0.7 }, 5: { gloss: 0.6 } };
  const e = extrude(prof, -W / 2, W / 2, col, { cols, mats, m: { gloss: 0.6 } });
  // side windows as decals on both sides
  const win = [[-0.85, 1.0], [0.85, 1.0], [0.36, 1.36], [-0.9, 1.38]], win2 = [[-1.55, 1.0], [-0.95, 1.0], [-0.95, 1.38], [-1.45, 1.05]];
  e.side0.kids = [decalY(win, -W / 2 - 0.01, glass, gM), decalY(win2, -W / 2 - 0.01, glass, gM), decalY([[-2.2, 0.55], [2.2, 0.55], [2.2, 0.6], [-2.2, 0.6]], -W / 2 - 0.012, shadeHex(col, -0.3))];
  e.side1.kids = [decalY(win, W / 2 + 0.01, glass, gM, 1), decalY(win2, W / 2 + 0.01, glass, gM, 1)];
  let F = [...e.faces, e.side0, e.side1];
  if (taxi) F.push(...cbox(-0.3, 0, 1.44, 0.6, 0.3, 0.18, '#f2c21a', { emit: night ? 1 : 0 }));
  // lights: headlights at +x, tail lights at -x
  F.push(face([[2.245, -0.75, 0.62], [2.245, -0.45, 0.62], [2.18, -0.45, 0.78], [2.18, -0.75, 0.78]].map(p => p), '#fff6d8', { emit: night ? 1.6 : 0.95, noShadow: true }));
  F.push(face([[2.245, 0.45, 0.62], [2.245, 0.75, 0.62], [2.18, 0.75, 0.78], [2.18, 0.45, 0.78]], '#fff6d8', { emit: night ? 1.6 : 0.95, noShadow: true }));
  F.push(face([[-2.265, -0.55, 0.65], [-2.265, -0.85, 0.65], [-2.22, -0.85, 0.85], [-2.22, -0.55, 0.85]], '#d01c1c', { emit: night ? 1.4 : 0.8, noShadow: true }));
  F.push(face([[-2.265, 0.85, 0.65], [-2.265, 0.55, 0.65], [-2.22, 0.55, 0.85], [-2.22, 0.85, 0.85]], '#d01c1c', { emit: night ? 1.4 : 0.8, noShadow: true }));
  for (const [wx, sd] of [[1.35, -1], [-1.35, -1], [1.35, 1], [-1.35, 1]]) F.push(...wheel(wx, sd * (W / 2 - 0.08), 0.33, 0.24, { side: sd, n: sd < 0 ? 14 : 8 }));
  if (o.dir === -1) F = rotZ(F, Math.PI);
  return translate(F, [x, y, 0]);
}

// ======================================================================= THE COLECTIVO (line 60, Constitución)
/** bus centred at (x, y); nose towards +x (dir -1 flips). o: { night, sign, num, driver (draw fn on the windshield) } */
export function colectivo(x, y, o = {}) {
  const L = 11.6, W = 2.55, night = !!o.night, red = '#c8202a', cream = '#f2ead8';
  const prof = [[-L / 2, 0.35], [L / 2, 0.35], [L / 2 + 0.05, 1.05], [L / 2 + 0.1, 2.75], [L / 2 - 0.1, 3.08], [-L / 2 + 0.1, 3.1], [-L / 2, 2.9]];
  const glass = night ? '#1c2232' : '#34404e', gM = { sky: 0.5, gloss: 0.9 };
  const e = extrude(prof, -W / 2, W / 2, cream, { cols: { 0: '#2a2a2e', 1: red, 2: glass, 3: '#e8e2d2', 4: '#e8e2d2' }, mats: { 2: gM, 4: { gloss: 0.4 } }, m: { gloss: 0.45 } });
  const kids = (sgn) => { const yy = sgn * (W / 2 + 0.01), K = [];
    K.push(decalY([[-L / 2, 0.35], [L / 2, 0.35], [L / 2 + 0.05, 1.05], [-L / 2, 1.1]], yy, red, { gloss: 0.5 }, sgn));                 // red skirt
    K.push(decalY([[-L / 2, 1.1], [L / 2 + 0.05, 1.05], [L / 2 + 0.05, 1.18], [-L / 2, 1.22]], yy, '#ffd23f', { gloss: 0.5 }, sgn));      // yellow line
    K.push(decalY([[-L / 2, 2.62], [L / 2 + 0.1, 2.62], [L / 2 + 0.1, 2.75], [-L / 2, 2.75]], yy, red, {}, sgn));
    for (let i = 0; i < 6; i++) { const x0 = -L / 2 + 0.5 + i * 1.62; if (sgn < 0 && i === 5) continue; K.push(decalY([[x0, 1.45], [x0 + 1.45, 1.45], [x0 + 1.45, 2.5], [x0, 2.5]], yy * 1.0005, glass, gM, sgn)); }
    if (sgn < 0) { K.push(decalY([[L / 2 - 1.75, 0.4], [L / 2 - 0.55, 0.4], [L / 2 - 0.55, 2.55], [L / 2 - 1.75, 2.55]], yy * 1.0008, glass, gM, sgn));   // front door
      K.push(decalY([[L / 2 - 1.17, 0.4], [L / 2 - 1.13, 0.4], [L / 2 - 1.13, 2.55], [L / 2 - 1.17, 2.55]], yy * 1.001, '#9aa0a8', {}, sgn));
      K.push(decalY([[-1.2, 0.4], [0.0, 0.4], [0.0, 2.55], [-1.2, 2.55]], yy * 1.0008, glass, gM, sgn)); }
    return K; };
  e.side0.kids = kids(-1); e.side1.kids = kids(1);
  // destination sign above the side windows + route number
  const sign = face([[-1.5, -W / 2 - 0.02, 2.78], [3.5, -W / 2 - 0.02, 2.78], [3.5, -W / 2 - 0.02, 3.02], [-1.5, -W / 2 - 0.02, 3.02]], '#141416', {});
  sign.paint = textPaint(o.sign ?? 'CONSTITUCIÓN', 5, 0.24, { col: '#ffb020', size: 0.8, weight: 800 });
  const num = face([[3.7, -W / 2 - 0.02, 2.78], [4.4, -W / 2 - 0.02, 2.78], [4.4, -W / 2 - 0.02, 3.02], [3.7, -W / 2 - 0.02, 3.02]], '#ffd23f', {});
  num.paint = textPaint(String(o.num ?? 60), 0.7, 0.24, { col: '#1a1a1a', size: 0.85 });
  let F = [...e.faces, e.side0, e.side1, sign, num];
  // headlights + bumper + mirrors
  F.push(...box(L / 2 - 0.05, -W / 2 + 0.1, 0.3, L / 2 + 0.2, W / 2 - 0.1, 0.62, '#2a2a2e'));
  for (const sd of [-1, 1]) { F.push(face([[L / 2 + 0.07, sd * 0.9 - 0.2, 0.75], [L / 2 + 0.07, sd * 0.9 + 0.2, 0.75], [L / 2 + 0.07, sd * 0.9 + 0.2, 0.95], [L / 2 + 0.07, sd * 0.9 - 0.2, 0.95]].map(p => sd > 0 ? p : [p[0], p[1], p[2]]), '#fff6d8', { emit: night ? 1.6 : 1.0, two: true, noShadow: true }));
    F.push(...beam([L / 2 - 0.1, sd * (W / 2), 2.6], [L / 2 + 0.35, sd * (W / 2 + 0.35), 2.4], 0.05, 0.05, '#1a1a1a')); F.push(...cbox(L / 2 + 0.38, sd * (W / 2 + 0.38), 1.95, 0.08, 0.22, 0.45, '#1a1a1a')); }
  F.push(face([[-L / 2 - 0.01, -0.95, 0.7], [-L / 2 - 0.01, -0.65, 0.7], [-L / 2 - 0.01, -0.65, 1.0], [-L / 2 - 0.01, -0.95, 1.0]].map(p => p).reverse(), '#d01c1c', { emit: night ? 1.4 : 0.8 }));
  for (const [wx, sd] of [[3.4, -1], [-2.9, -1], [3.4, 1], [-2.9, 1]]) F.push(...rotAxis(wheel(0, 0, 0.5, 0.32, { side: sd }), [0, 1, 0], o.spin ?? 0, [0, 0, 0.5]).map(f => ({ ...f, p: f.p.map(p => add(p, [wx, sd * (W / 2 - 0.15), 0])) })));
  if (o.dir === -1) F = rotZ(F, Math.PI);
  return translate(F, [x, y, 0]);
}

// ======================================================================= THE EXTRA-LONG HEAVY-HAUL TRUCK
/** tractor cab nose at x (towards -x: drives left), trailer deck behind it. o: { len (deck length), night, spin, load (z of deck) } */
export function longTruck(x, y, o = {}) {
  const len = o.len ?? 62, night = !!o.night, W = 2.6, F = []; const red = o.col ?? '#2a5aa8';
  // tractor (cab-over), nose towards -x
  const cab = extrude([[0, 0.9], [3.0, 0.9], [3.0, 3.6], [0.35, 3.7], [0.05, 3.3], [-0.05, 2.0]], -W / 2, W / 2, red, { cols: { 4: night ? '#1a2030' : '#34404e', 3: shadeHex(red, 0.1) }, mats: { 4: { sky: 0.5, gloss: 0.9 } }, m: { gloss: 0.5 } });
  cab.side0.kids = [decalY([[0.45, 2.3], [1.8, 2.3], [1.8, 3.3], [0.45, 3.25]], -W / 2 - 0.01, night ? '#1a2030' : '#34404e', { sky: 0.5, gloss: 0.9 })];
  F.push(...cab.faces, cab.side0, cab.side1);
  F.push(...box(-0.1, -W / 2 + 0.1, 0.4, 7.0, W / 2 - 0.1, 0.95, '#2a2a2e'));      // chassis
  F.push(...box(3.0, -W / 2 + 0.15, 0.95, 3.3, W / 2 - 0.15, 3.4, '#3a3a40'));      // exhaust stacks / back of cab
  F.push(...cyl([3.25, -W / 2 + 0.2, 1], [3.25, -W / 2 + 0.2, 4.2], 0.12, 8, '#c8ccd2', { gloss: 0.9 }));
  for (const sd of [-1, 1]) F.push(face([[-0.06, sd * 0.85 - 0.22, 1.05], [-0.06, sd * 0.85 + 0.22, 1.05], [-0.06, sd * 0.85 + 0.22, 1.3], [-0.06, sd * 0.85 - 0.22, 1.3]], '#fff6d8', { emit: night ? 1.7 : 1.0, two: true, noShadow: true }));
  // gooseneck + the long low deck with many axle lines
  F.push(...box(5.2, -W / 2, 1.0, 8.5, W / 2, 1.5, '#d8a020'));
  F.push(...box(8.5, -W / 2 - 0.2, 0.9, 8.5 + len, W / 2 + 0.2, 1.3, '#d8a020', { topCol: '#6a5a40' }));
  F.push(...box(8.5, -W / 2 - 0.22, 0.9, 8.5 + len, -W / 2 - 0.2, 1.05, '#1a1a1a'));
  const spin = o.spin ?? 0;
  const wh = (wx, sd, r) => rotAxis(wheel(0, 0, r, 0.3, { side: sd, n: r > 0.5 ? 14 : 10, rim: '#5a5e66' }), [0, 1, 0], spin, [0, 0, r]).map(f => ({ ...f, p: f.p.map(p => add(p, [wx, sd * (W / 2 - 0.1), 0])) }));
  for (const wx of [0.9, 4.6, 5.9]) for (const sd of [-1, 1]) F.push(...wh(wx, sd, 0.52));
  for (let wx = 10; wx < 8.5 + len - 1; wx += len / 9) for (const d of [0, 1.1]) for (const sd of [-1, 1]) F.push(...wh(wx + d, sd, 0.42));
  // orange side marker lights along the deck (readable at night)
  for (let mx = 9; mx < 8.5 + len; mx += 4) F.push(face([[mx, -W / 2 - 0.23, 1.05], [mx + 0.25, -W / 2 - 0.23, 1.05], [mx + 0.25, -W / 2 - 0.23, 1.2], [mx, -W / 2 - 0.23, 1.2]], '#ffa21a', { emit: night ? 1.8 : 0.9, noShadow: true }));
  // warning flags at the end
  F.push(face([[8.5 + len, -0.4, 1.3], [8.5 + len, 0.4, 1.3], [8.5 + len, 0.4, 2.0], [8.5 + len, -0.4, 2.0]], '#ff7a1a', { two: true, emit: night ? 0.8 : 0 }));
  return translate(F, [x, y, 0]);
}
/** deck height of the long truck (for placing the load) */
export const TRUCK_DECK = 1.3;

// ======================================================================= MOBILE CRANE
/** carrier along x centred at (x, y); boom from the turntable at (x+2, y) with slew (rad about z), luff (rad from horizontal)
 *  and length; returns { faces, tip } (tip = world point at the boom head). */
export function crane(x, y, o = {}) {
  const night = !!o.night, yel = '#f2b21a', F = [], W = 2.7;
  F.push(...box(x - 6.5, y - W / 2, 0.9, x + 6.5, y + W / 2, 1.9, yel));
  F.push(...box(x - 6.5, y - W / 2 - 0.05, 1.5, x + 6.5, y - W / 2, 1.62, '#1a1a1a'));
  F.push(...extrude([[5.2, 1.9], [7.4, 1.9], [7.4, 3.3], [5.6, 3.4], [5.2, 2.8]], y - W / 2, y - 0.2, yel, { cols: { 2: '#34404e' }, mats: { 2: { sky: 0.5, gloss: 0.8 } } }).faces);
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) F.push(...translate(wheel(0, 0, 0.6, 0.45, { side: sd }), [x - 4.6 + i * 2.6 + (i > 1 ? 1.2 : 0), y + sd * (W / 2 - 0.2), 0]));
  // outriggers with pads
  for (const sx of [-5.8, 5.4]) for (const sd of [-1, 1]) { F.push(...beam([x + sx, y + sd * W / 2, 1.2], [x + sx, y + sd * (W / 2 + 2.6), 1.2], 0.35, 0.3, yel)); F.push(...cbox(x + sx, y + sd * (W / 2 + 2.6), 0, 0.9, 0.9, 1.1, '#3a3a3a')); }
  // superstructure on the turntable
  const tx = x - 1.5, ty = y, slew = o.slew ?? 0, luff = o.luff ?? 0.9, blen = o.len ?? 40;
  let sup = [...cbox(tx, ty, 1.9, 4.6, 2.6, 1.6, yel), ...extrude([[-1.2, 3.5], [0.6, 3.5], [0.6, 5.2], [-0.9, 5.2]], -1.3, -0.4, yel, { cols: { 2: '#34404e' } }).faces.map(f => ({ ...f, p: f.p.map(p => add(p, [tx, ty, 0])) }))];
  const piv = [tx + 1.2, ty, 3.4]; const dir = [Math.cos(luff), 0, Math.sin(luff)]; const tip0 = add(piv, mul(dir, blen));
  const secs = 4; for (let i = 0; i < secs; i++) { const a = add(piv, mul(dir, blen * i / secs)), b = add(piv, mul(dir, blen * (i + 1) / secs + (i < secs - 1 ? 0.6 : 0))); const s = 1.1 - i * 0.18; sup.push(...beam(a, b, s, s, i % 2 ? '#f6c22a' : yel, { gloss: 0.4 })); }
  sup.push(...beam([tx - 2.3, ty, 2.2], [tx - 3.4, ty, 2.2], 2.4, 1.6, '#5a5a5a'));   // counterweight
  sup = rotZ(sup, slew, [tx, ty, 0]); F.push(...sup);
  const rotP = p => { const c = Math.cos(slew), s = Math.sin(slew); const dx = p[0] - tx, dy = p[1] - ty; return [tx + dx * c - dy * s, ty + dx * s + dy * c, p[2]]; };
  return { faces: F, tip: rotP(tip0) };
}
/** steel cable from a to b (thin line drawn in screen space after the faces) */
export function cable(ctx, cam, a, b, w = 2, col = '#1a1a1a') { const A = cam.proj(a), B = cam.proj(b); if (A[2] < 0.3 || B[2] < 0.3) return; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * cam.F / ((A[2] + B[2]) / 2) * 0.03); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }

// ======================================================================= STREET FURNITURE
export function streetLamp(x, y, o = {}) { const F = [], sd = o.side ?? 1, h = o.h ?? 8;
  F.push(...cyl([x, y, 0], [x, y, h], 0.12, 8, '#3a4050', { r1: 0.08, gloss: 0.4 })); F.push(...cbox(x, y, 0, 0.5, 0.5, 0.6, '#2e3440'));
  F.push(...beam([x, y, h], [x, y + sd * 1.6, h + 0.4], 0.12, 0.12, '#3a4050')); F.push(...cbox(x, y + sd * 1.8, h + 0.15, 0.5, 0.9, 0.3, '#2a2e38'));
  F.push(face([[x - 0.22, y + sd * 1.8 - 0.4, h + 0.14], [x + 0.22, y + sd * 1.8 - 0.4, h + 0.14], [x + 0.22, y + sd * 1.8 + 0.4, h + 0.14], [x - 0.22, y + sd * 1.8 + 0.4, h + 0.14]].reverse(), o.night ? '#fff0c8' : '#d8dce4', { emit: o.night ? 1.6 : 0.9, two: true, noShadow: true }));
  return F; }
export function trafficLight(x, y, o = {}) { const F = []; F.push(...cyl([x, y, 0], [x, y, 3.2], 0.07, 8, '#2a2e36'));
  F.push(...cbox(x, y, 3.2, 0.36, 0.3, 1.0, '#1e2228')); const on = o.on ?? 2;
  for (let k = 0; k < 3; k++) F.push(face([[x - 0.1, y - 0.16, 3.95 - k * 0.3], [x + 0.1, y - 0.16, 3.95 - k * 0.3], [x + 0.1, y - 0.16, 4.13 - k * 0.3], [x - 0.1, y - 0.16, 4.13 - k * 0.3]], ['#e8323c', '#ffb02a', '#2ad86a'][k], { emit: k === on ? 1.6 : 0.25, noShadow: true }));
  return F; }

// ======================================================================= PEOPLE (low-poly, shaded)
const SHIRTS = ['#74acdf', '#ffffff', '#e8323c', '#2a4a8a', '#f2c21a', '#3a8a4a', '#74acdf', '#1a1a22', '#c86a2a'], SKINS = ['#f0c8a0', '#d8a878', '#b88058', '#8a5a3a', '#f4d0b0'];
/** a person standing at (x, y), facing the camera (-y). o: { seed, t (anim time), jump, cheer (arms up), flag, scale } */
export function person(x, y, o = {}) {
  const r = rng((o.seed ?? 1) + 11), s = (o.scale ?? 1) * (0.92 + r() * 0.16), sh = o.shirt ?? SHIRTS[Math.floor(r() * SHIRTS.length)], sk = SKINS[Math.floor(r() * SKINS.length)];
  const pants = ['#2a3448', '#3a3a3e', '#5a4a3a', '#1e2430'][Math.floor(r() * 4)], hair = ['#2a1a10', '#4a3020', '#1a1a1a', '#8a6a3a', '#c8a060'][Math.floor(r() * 5)];
  const t = o.t ?? 0, ph = r() * TAU, jump = o.jump ? Math.max(0, Math.sin(t * 6.5 + ph)) * 0.35 : 0, z = jump; const F = [];
  const leg = (sd) => cyl([x + sd * 0.11 * s, y, z + 0.05], [x + sd * 0.12 * s, y, z + 0.86 * s], 0.075 * s, 7, pants, { r1: 0.09 * s, caps: false });
  F.push(...leg(-1), ...leg(1)); for (const sd of [-1, 1]) F.push(...ellipsoid([x + sd * 0.11 * s, y - 0.05, z + 0.05], [0.07 * s, 0.13 * s, 0.05 * s], 7, 4, '#1a1a1a'));
  F.push(...lathe(x, y, z + 0.82 * s, [[0.17, 0], [0.2, 0.25], [0.21, 0.45], [0.19, 0.56], [0.08, 0.62]].map(([a, b]) => [a * s, b * s]), 10, sh, { cap: false }));
  F.push(...cyl([x, y, z + 1.42 * s], [x, y, z + 1.5 * s], 0.055 * s, 6, sk, { caps: false }));
  F.push(...sphere([x, y, z + 1.6 * s], 0.115 * s, sk, {}, 10));
  F.push(...ellipsoid([x, y + 0.015, z + 1.64 * s], [0.12 * s, 0.12 * s, 0.09 * s], 10, 5, hair));
  const cheer = o.cheer ? 0.6 + 0.4 * Math.sin(t * 6.5 + ph) : 0;
  for (const sd of [-1, 1]) { const sh0 = [x + sd * 0.21 * s, y, z + 1.36 * s]; const up = cheer > 0 && (sd > 0 || r() < 0.6);
    const el = up ? add(sh0, [sd * 0.18 * s, -0.04, 0.26 * s]) : add(sh0, [sd * 0.06 * s, 0, -0.3 * s]); const hd = up ? add(el, [sd * 0.05 * s, -0.04, 0.3 * s * (0.8 + 0.2 * cheer)]) : add(el, [sd * 0.02 * s, -0.08, -0.26 * s]);
    F.push(...cyl(sh0, el, 0.055 * s, 6, sh, { caps: false }), ...cyl(el, hd, 0.045 * s, 6, sk, { caps: false }), ...sphere(hd, 0.05 * s, sk, {}, 6));
    if (o.flag && sd > 0 && up) { const p0 = hd, p1 = add(hd, [0, 0, 0.9 * s]); F.push(...cyl(p0, p1, 0.015, 4, '#e0e0e0', { caps: false })); const wv = Math.sin(t * 8 + ph) * 0.08;
      for (let k = 0; k < 3; k++) F.push(face([add(p1, [0.0, 0, -0.18 * k * s]), add(p1, [0.62 * s, wv, -0.18 * k * s]), add(p1, [0.62 * s, wv, -0.18 * (k + 1) * s]), add(p1, [0, 0, -0.18 * (k + 1) * s])], o.flag === 'URY' ? (k === 1 ? '#5aa0e0' : '#ffffff') : (k === 1 ? '#ffffff' : '#74acdf'), { two: true, noShadow: false })); } }
  return F;
}
