// dl3d.mjs — real 3D models and worlds of "¿Quién robó Disneyland?" (m3d: x right, y forward/depth, z up, metres).
//   castle (fairy-tale castle, 23 m, forced perspective: the upper stones are smaller), matterhorn (45 m snowy peak, 1:100),
//   coaster (white steel coaster), steamboat, station, lamps, palms, the anchor ship, the park plate (the "tablecloth"),
//   the empty lot left behind, the Øresund bridge, Copenhagen/Tivoli at night.
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import { ptree, pshrub } from './sets3d.mjs';
const { face, box, cbox, cyl, lathe, frustum, pyramid, rng, TAU } = M;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
/** extrude a closed [x, z] profile between y0 and y1 (all faces, two-sided ends) */
const ext = (prof, y0, y1, col, o = {}) => { const e = MD.extrude(prof, y0, y1, col, o); const tw = f => ({ ...f, m: { ...f.m, two: true } }); return [...e.faces.map(tw), tw(e.side0), tw(e.side1)]; };
export const plane = (x0, y0, x1, y1, z, col, m = {}) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, { ao: false, ...m });

// ------------------------------------------------------------------ palette
export const PAL = { wall: '#efd9cf', wallD: '#d9b8b0', pink: '#f2b8c6', roof: '#3d63c8', roofD: '#2b4a9e', gold: '#f0c24a', stone: '#c9bfb2',
  win: '#26304a', lit: '#ffd890', grass: '#4f7a34', path: '#d8c8a8', asphalt: '#3c3f46', earth: '#b89a74', sea: '#22466e' };

/** a round tower with a cone roof and a gold finial. o: { r, h, roofH, wall, roof, night, wins } */
function tower(x, y, z0, o = {}) { const r = o.r ?? 1.6, h = o.h ?? 10, rh = o.roofH ?? r * 2.6, F = [];
  F.push(...cyl([x, y, z0], [x, y, z0 + h], r, 16, o.wall ?? PAL.wall, { tex: 'plaster', texSize: 2, grad: [0.86, 1.04] }));
  F.push(...cyl([x, y, z0 + h], [x, y, z0 + h + 0.35], r * 1.16, 16, o.wall ?? PAL.wall, {}));                                   // the eave ring
  F.push(...lathe(x, y, z0 + h + 0.35, [[r * 1.2, 0], [r * 0.75, rh * 0.45], [r * 0.3, rh * 0.82], [0, rh]], 16, o.roof ?? PAL.roof, { gloss: 0.55, roofTex: true }));
  F.push(...cyl([x, y, z0 + h + rh - 0.1], [x, y, z0 + h + rh + 0.9], 0.07, 6, PAL.gold, { gloss: 1 }), ...M.sphere([x, y, z0 + h + rh + 0.25], 0.18, PAL.gold, { gloss: 1 }, 8));
  // a gold band under the roof and two windows facing the camera (-y)
  F.push(...cyl([x, y, z0 + h - 0.5], [x, y, z0 + h - 0.25], r * 1.02, 16, PAL.gold, { gloss: 0.8, caps: false }));
  for (const wz of o.wins ?? [h * 0.55, h * 0.25]) { const ww = r * 0.34, wh = Math.min(1.3, r * 0.7), yy = y - r - 0.03;
    F.push(face([[x - ww, yy, z0 + wz], [x + ww, yy, z0 + wz], [x + ww, yy, z0 + wz + wh], [x, yy, z0 + wz + wh + ww], [x - ww, yy, z0 + wz + wh]], o.night ? PAL.lit : PAL.win, o.night ? { emit: 1.1, noShadow: true } : { ao: false, noShadow: true })); }
  return F; }
/** crenellations along a wall top from (x0,y0) to (x1,y1) at height z */
function crenel(x0, y0, x1, y1, z, col, n) { const F = []; for (let i = 0; i < n; i++) { if (i % 2) continue; const u0 = i / n, u1 = (i + 1) / n;
  F.push(...box(lerp(x0, x1, u0), lerp(y0, y1, u0) - 0.25, z, lerp(x0, x1, u1), lerp(y0, y1, u1) + 0.25, z + 0.7, col, { tex: 'plaster', texSize: 2 })); } return F; }

/** the fairy-tale castle, centred on (cx, cy): 23 m to the tip. o.night lights the windows */
export function castle(cx, cy, o = {}) { const F = [], N = !!o.night, W = PAL.wall;
  // moat ring + bridge
  F.push(plane(cx - 22, cy - 16, cx + 22, cy - 11, 0.03, '#3a6a8a', { sky: 0.5, gloss: 0.9, tex: 'water', texSize: 3 }));
  F.push(...box(cx - 3, cy - 16.5, 0, cx + 3, cy - 10, 0.6, PAL.stone, { tex: 'stone', texSize: 1.5 }));
  // the outer wall with crenellations and the gate
  F.push(...box(cx - 17, cy - 10, 0, cx + 17, cy - 6, 7, W, { tex: 'stone', texSize: 1.4, grad: [0.85, 1.04] }));
  F.push(...crenel(cx - 17, cy - 10.1, cx + 17, cy - 10.1, 7, W, 33));
  F.push(face([[cx - 2.2, cy - 10.04, 0.6], [cx + 2.2, cy - 10.04, 0.6], [cx + 2.2, cy - 10.04, 4.2], [cx, cy - 10.04, 5.6], [cx - 2.2, cy - 10.04, 4.2]], N ? '#ffcf80' : '#2a2430', N ? { emit: 1.0, noShadow: true } : { ao: false, noShadow: true }));
  F.push(face([[cx - 2.6, cy - 10.06, 4.2], [cx + 2.6, cy - 10.06, 4.2], [cx + 2.6, cy - 10.06, 4.5], [cx - 2.6, cy - 10.06, 4.5]], PAL.gold, { gloss: 1, noShadow: true }));
  // the inner keep (pink), stepped: forced perspective = each storey a bit narrower
  F.push(...box(cx - 11, cy - 6, 0, cx + 11, cy + 6, 11, PAL.pink, { tex: 'plaster', texSize: 2, grad: [0.84, 1.03] }), ...crenel(cx - 11, cy - 6.1, cx + 11, cy - 6.1, 11, PAL.pink, 25));
  F.push(...box(cx - 6.5, cy - 4, 11, cx + 6.5, cy + 4, 15.5, W, { tex: 'plaster', texSize: 1.6, grad: [0.84, 1.03] }));
  F.push(...frustum(cx, cy, 15.5, 17.5, 13, 8, 13.6, 8.6, PAL.roofD, { gloss: 0.4 }));
  // the big front gable (blue roof)
  F.push(...ext([[-6.8, 15.5], [6.8, 15.5], [0, 19.5]].map(([x, z]) => [cx + x, z]), cy - 4.4, cy + 3, PAL.roof, { m: { gloss: 0.5 } }));
  // windows of the keep
  for (let i = -3; i <= 3; i++) { if (!i) continue; const x = cx + i * 2.8, yy = cy - 6.03; F.push(face([[x - 0.45, yy, 7.2], [x + 0.45, yy, 7.2], [x + 0.45, yy, 8.6], [x, yy, 9.1], [x - 0.45, yy, 8.6]], N ? PAL.lit : PAL.win, N ? { emit: 1.05, noShadow: true } : { ao: false, noShadow: true })); }
  for (let i = -2; i <= 2; i++) { const x = cx + i * 2.2, yy = cy - 4.03; F.push(face([[x - 0.35, yy, 12.4], [x + 0.35, yy, 12.4], [x + 0.35, yy, 13.6], [x, yy, 14], [x - 0.35, yy, 13.6]], N ? PAL.lit : PAL.win, N ? { emit: 1.05, noShadow: true } : { ao: false, noShadow: true })); }
  // the central spire (tip at 23 m)
  F.push(...tower(cx, cy + 0.5, 15.5, { r: 1.7, h: 1.6, roofH: 5.9, night: N, wins: [0.3] }));
  // corner and side towers (smaller as they go up — the trick)
  for (const [dx, dy, r, h, rh, z0] of [[-17, -8, 2.0, 9.5, 5.2, 0], [17, -8, 2.0, 9.5, 5.2, 0], [-11, -5.5, 1.5, 13.2, 4.2, 0], [11, -5.5, 1.5, 13.2, 4.2, 0], [-6.2, -3.5, 1.05, 3.4, 3.4, 15.5], [6.2, -3.5, 1.05, 3.4, 3.4, 15.5], [-8.5, 4, 1.2, 15.5, 3.6, 0], [8.5, 4, 1.2, 15.5, 3.6, 0], [-3.6, 3.6, 0.8, 4.0, 2.8, 15.5], [3.6, 3.6, 0.8, 4.0, 2.8, 15.5]])
    F.push(...tower(cx + dx, cy + dy, z0, { r, h, roofH: rh, night: N, wall: dy > 0 ? PAL.wallD : W, wins: h > 6 ? [h * 0.6, h * 0.3] : [h * 0.35] }));
  // gold pennants on the tallest tips
  return F; }

/** the snowy peak (1:100 copy of the 4,478 m original → 45 m), centred on (cx, cy) */
export function matterhorn(cx, cy, o = {}) { const F = [], r = rng(o.seed ?? 4), H = o.h ?? 45, R = o.r ?? 26, NA = 18, NK = 9;
  const P = []; for (let k = 0; k <= NK; k++) { P.push([]); for (let i = 0; i < NA; i++) { const a = i / NA * TAU, u = k / NK;
    const twist = Math.sin(a * 3 + 0.6) * 0.18 + Math.sin(a * 5 + 1.3) * 0.08;   // ridges
    const rad = R * Math.pow(1 - u, 0.9) * (0.8 + twist + (r() - 0.5) * 0.2) * (k === NK ? 0 : 1); const lean = u * u * 4;
    P[k].push([cx + Math.cos(a) * rad + lean, cy + Math.sin(a) * rad * 0.85, H * u + (k && k < NK ? (r() - 0.5) * 2.2 : 0)]); } }
  for (let k = 0; k < NK; k++) for (let i = 0; i < NA; i++) { const j = (i + 1) % NA; const zc = (P[k][i][2] + P[k + 1][i][2]) / 2; const snow = zc > H * (0.42 + 0.1 * Math.sin(i * 1.7));
    const col = snow ? '#f2f5fa' : (i % 3 ? '#8a8478' : '#77706a'); const m = snow ? { tex: 'salt', texSize: 2, gloss: 0.2 } : { tex: 'rock', texSize: 3 };
    if (k === NK - 1) F.push(face([P[k][j], P[k + 1][i], P[k][i]].reverse(), col, m)); else F.push(face([P[k][i], P[k][j], P[k + 1][j], P[k + 1][i]], col, m)); }
  // the bobsled track spiralling round it (white rails)
  if (o.track !== false) { let prev = null; for (let s = 0; s <= 60; s++) { const u = s / 60, a = -1.2 + u * TAU * 1.4, z = lerp(H * 0.62, 2.5, u), rad = R * (1 - z / H) * 0.95 + 2.2;
    const p = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.85, z]; if (prev) F.push(...MD.beam(prev, p, 1.3, 0.3, '#f4f4f4', { gloss: 0.4 })); prev = p; } }
  return F; }

/** a white steel coaster loop beside the castle: rails, crossties and supports along a closed curve */
export function coasterRide(cx, cy, o = {}) { const F = [], N = 90, col = o.col ?? '#e8eef4', sup = '#c8d0da';
  const C = u => { const a = u * TAU; return [cx + Math.cos(a) * 26 + Math.sin(a * 2) * 6, cy + Math.sin(a) * 14, 4 + 9 * (0.5 + 0.5 * Math.sin(a * 2 + 0.8)) + 6 * Math.max(0, Math.cos(a))]; };
  for (let i = 0; i < N; i++) { const p = C(i / N), q = C((i + 1) / N); const d = M.norm(M.sub(q, p)), s = M.norm(M.cross(d, [0, 0, 1]));
    for (const sd of [-0.55, 0.55]) F.push(...MD.beam(M.add(p, M.mul(s, sd)), M.add(q, M.mul(s, sd)), 0.18, 0.18, col, { gloss: 0.6 }));
    if (i % 3 === 0) F.push(...MD.beam(M.add(p, M.mul(s, -0.6)), M.add(p, M.mul(s, 0.6)), 0.12, 0.12, '#9aa4b0'));
    if (i % 6 === 0) F.push(...cyl([p[0], p[1], 0], [p[0], p[1], p[2] - 0.15], 0.22, 6, sup, { caps: false })); }
  return F; }

/** a Victorian-style row of little shops (Main Street) — fronts face -y */
export function shops(x0, y0, n, o = {}) { const F = [], r = rng(o.seed ?? 9), N = !!o.night; const cols = ['#e8c6a0', '#c8dcd0', '#f0d8a8', '#d8c0d8', '#c0d0e8', '#ecd0b8'];
  let x = x0; for (let i = 0; i < n; i++) { const w = 7 + r() * 4, h = 7 + r() * 5, c = cols[Math.floor(r() * cols.length)];
    F.push(...box(x, y0, 0, x + w, y0 + 9, h, c, { tex: 'plaster', texSize: 2 }));
    F.push(...ext([[x - 0.3, h], [x + w + 0.3, h], [x + w / 2, h + 2.2]], y0 - 0.3, y0 + 9.3, i % 2 ? '#8a3a3a' : '#3a5a8a', { m: { gloss: 0.3 } }));
    F.push(...box(x + 0.4, y0 - 1.6, 3.0, x + w - 0.4, y0, 3.25, i % 2 ? '#c84040' : '#ffffff'));   // awning
    for (let k = 0; k < 3; k++) { const wx = x + 1 + k * (w - 2) / 3; F.push(face([[wx, y0 - 0.02, 0.4], [wx + (w - 2) / 3 - 0.6, y0 - 0.02, 0.4], [wx + (w - 2) / 3 - 0.6, y0 - 0.02, 2.7], [wx, y0 - 0.02, 2.7]], N ? '#ffe0a0' : '#4a5468', N ? { emit: 0.95, noShadow: true } : { sky: 0.4, gloss: 0.8, ao: false, noShadow: true }));
      F.push(face([[wx, y0 - 0.02, 4.4], [wx + (w - 2) / 3 - 0.6, y0 - 0.02, 4.4], [wx + (w - 2) / 3 - 0.6, y0 - 0.02, 6], [wx, y0 - 0.02, 6]], N && k !== 1 ? '#ffd890' : '#4a5468', N && k !== 1 ? { emit: 0.9, noShadow: true } : { sky: 0.4, gloss: 0.8, ao: false, noShadow: true })); }
    x += w + 0.4; }
  return F; }

/** the entrance railway station on its berm: red brick, clock tower */
export function station(cx, cy, o = {}) { const F = [], N = !!o.night;
  F.push(...box(cx - 40, cy - 4, 0, cx + 40, cy + 6, 2.2, '#5a8a3a', { tex: 'grass', texSize: 3 }));   // the berm
  F.push(...box(cx - 12, cy - 3, 2.2, cx + 12, cy + 5, 8, '#b8584a', { tex: 'stone', texSize: 1.2 }), ...ext([[cx - 13, 8], [cx + 13, 8], [cx, 11]], cy - 3.5, cy + 5.5, '#3a4a5a', { m: { gloss: 0.3 } }));
  F.push(...cbox(cx, cy + 1, 8, 3.6, 3.6, 7, '#c8685a', { tex: 'stone', texSize: 1.2 }), ...pyramid(cx, cy + 1, 15, 4.4, 4.4, 3.4, '#3a4a5a', { gloss: 0.4 }));
  F.push(...cyl([cx, cy - 0.85, 12.6], [cx, cy - 0.95, 12.6], 1.2, 16, '#fff8e8', N ? { emit: 1.0 } : {}));
  for (let k = -4; k <= 4; k++) { if (!k) continue; const x = cx + k * 2.6; F.push(face([[x - 0.6, cy - 3.03, 3.2], [x + 0.6, cy - 3.03, 3.2], [x + 0.6, cy - 3.03, 6.2], [x - 0.6, cy - 3.03, 6.2]], N ? '#ffdca0' : '#2a3040', N ? { emit: 1.0, noShadow: true } : { sky: 0.4, gloss: 0.7, ao: false, noShadow: true })); }
  // rails on the berm
  for (const dy of [-1.2, 0.3]) F.push(...box(cx - 40, cy - 3.6 + dy, 2.2, cx + 40, cy - 3.45 + dy, 2.38, '#6a6a70', { gloss: 0.6 }));
  return F; }

/** the paddle steamboat (white, two black stacks, red wheel) */
export function steamboat(x, y, o = {}) { const F = [], L = 26;
  F.push(...ext([[x - L / 2, 0.2], [x + L / 2 - 2, 0.2], [x + L / 2 + 1.5, 1.6], [x + L / 2, 2.4], [x - L / 2, 2.4]], y - 3.2, y + 3.2, '#f4f0e8', { m: { gloss: 0.3 } }));
  F.push(...box(x - L / 2 + 1, y - 2.8, 2.4, x + L / 2 - 4, y + 2.8, 5, '#ffffff'), ...box(x - L / 2 + 3, y - 2.2, 5, x + L / 2 - 7, y + 2.2, 7.4, '#ffffff'), ...box(x - 4, y - 1.6, 7.4, x + 2, y + 1.6, 9, '#f0ece4'));
  for (const z of [3.2, 5.8]) F.push(face([[x - L / 2 + 1, y - 2.82, z], [x + L / 2 - 4, y - 2.82, z], [x + L / 2 - 4, y - 2.82, z + 0.25], [x - L / 2 + 1, y - 2.82, z + 0.25]], '#c8a050', { noShadow: true }));
  for (const dx of [-1.6, 1.6]) F.push(...cyl([x + dx, y, 9], [x + dx, y, 15], 0.45, 10, '#1e1e24', { gloss: 0.3 }), ...cyl([x + dx, y, 15], [x + dx, y, 15.6], 0.75, 10, '#1e1e24'));
  F.push(...cyl([x - L / 2 - 0.5, y - 2.4, 2.6], [x - L / 2 - 0.5, y + 2.4, 2.6], 2.6, 14, '#b8302e', { cap0: true }));
  if (o.night) for (let k = 0; k < 9; k++) F.push(face([[x - L / 2 + 2 + k * 2, y - 2.83, 3.8], [x - L / 2 + 3 + k * 2, y - 2.83, 3.8], [x - L / 2 + 3 + k * 2, y - 2.83, 4.6], [x - L / 2 + 2 + k * 2, y - 2.83, 4.6]], '#ffe0a0', { emit: 1.0, noShadow: true }));
  return F; }

/** a palm tree */
export function palm(x, y, h = 12, seed = 1) { const F = [], r = rng(seed); let p = [x, y, 0];
  for (let k = 0; k < 6; k++) { const q = [x + Math.sin(k * 0.4 + seed) * 0.5 * k / 6 * 2, y, h * (k + 1) / 6]; F.push(...cyl(p, q, 0.32 - k * 0.025, 8, '#8a7050', { caps: false, tex: 'rock', texSize: 0.6 })); p = q; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + r() * 0.3, L = 4 + r(); const tip = [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L, p[2] - 1.6 - r()];
    const mid = [p[0] + Math.cos(a) * L * 0.5, p[1] + Math.sin(a) * L * 0.5, p[2] + 0.6]; const s = [-Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0];
    F.push(face([p, M.add(mid, s), tip], i % 2 ? '#3a7a3a' : '#2e6a32', { two: true, noShadowRecv: true }), face([p, tip, M.sub(mid, s)], i % 2 ? '#2e6a32' : '#3a7a3a', { two: true })); }
  return F; }

/** a lamp post with a warm globe (night: emissive) */
export function lamp(x, y, night, h = 4.2) { return [...cyl([x, y, 0], [x, y, h], 0.09, 6, '#2a3a30', { gloss: 0.4 }), ...M.sphere([x, y, h + 0.25], 0.3, night ? '#fff0c0' : '#f4f4f0', night ? { emit: 1.2, noShadow: true } : { gloss: 0.5 }, 8)]; }

// ------------------------------------------------------------------ THE PARK (everything that rides away on the tablecloth)
/** returns { solids, plate, lights, glows }. The plate is a grid so it can ripple like a cloth. */
export function park(o = {}) { const N = !!o.night, S = [], r = rng(31);
  const castleF = M.scale(castle(0, 175, { night: N }), 1.4, [0, 175, 0]); if (!o.noCastle) S.push(...castleF);
  S.push(...matterhorn(78, 250, { seed: 4 }));
  S.push(...coasterRide(-72, 230));
  S.push(...station(-62, 78, { night: N }));
  S.push(...shops(-58, 112, 3, { night: N, seed: 3 }), ...shops(24, 112, 3, { night: N, seed: 8 }));
  // strings of bulbs along the main avenue to the castle
  for (const sd of [-1, 1]) for (let i = 0; i < 18; i++) S.push(...M.sphere([sd * 14, 80 + i * 4.6, 5.2 + Math.sin(i * 0.9) * 0.3], 0.22, N ? (i % 3 ? '#ffe6a0' : '#ffb0c8') : '#f4f0e8', N ? { emit: 1.3, noShadow: true } : {}, 6));
  S.push(...steamboat(-70, 150, { night: N }));
  S.push(plane(-100, 135, -40, 165, 0.05, '#2f5a78', { sky: 0.6, gloss: 0.9, tex: 'water', texSize: 3 }));   // the river
  for (let i = 0; i < 16; i++) S.push(...lamp(-30 + (i % 8) * 8.5, i < 8 ? 120 : 140, N));
  for (const [x, y, h, s] of [[-30, 85, 14, 1], [30, 86, 13, 2], [-52, 120, 15, 3], [52, 118, 12, 4], [-90, 95, 14, 5], [92, 100, 13, 6], [-110, 200, 15, 7], [118, 190, 14, 8]]) S.push(...palm(x, y, h, s));
  for (let i = 0; i < 24; i++) S.push(ptree(-120 + i * 10 + r() * 4, 260 + r() * 20, 10 + r() * 6, 40 + i, N ? 'dark' : 'summer'));
  for (let i = 0; i < 30; i++) S.push(pshrub(-40 + i * 2.8, 150 + r() * 2, 2 + r(), i, 'bush'));
  // the plate: green grass with a paved hub, as a grid of patches (rippled by the hook)
  const plate = []; const X0 = -130, X1 = 130, Y0 = 62, Y1 = 300, NX = 13, NY = 12;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x0 = lerp(X0, X1, i / NX), x1 = lerp(X0, X1, (i + 1) / NX), y0 = lerp(Y0, Y1, j / NY), y1 = lerp(Y0, Y1, (j + 1) / NY);
    const hub = Math.abs((x0 + x1) / 2) < 30 && (y0 + y1) / 2 < 170; plate.push(plane(x0, y0, x1, y1, 0.02, hub ? PAL.path : PAL.grass, { tex: hub ? 'paving' : 'grass', texSize: hub ? 1.6 : 3, amb: 0.7 })); }
  const lights = N ? [{ p: [0, 160, 8], col: [1.0, 0.8, 0.55], I: 0.7, r: 30 }, { p: [0, 110, 5], col: [1.0, 0.85, 0.6], I: 0.5, r: 22 }, { p: [70, 220, 10], col: [0.6, 0.7, 1.0], I: 1.2, r: 40 }] : [];
  const glows = N ? [[0, 165.8, 2.2, 6, '#ffd890', 0.5], [0, 66.9, 4.5, 8, '#ffcf8a', 0.35], [0, 174, 26, 10, '#9ab4ff', 0.18]] : [];
  return { solids: S, plate, lights, glows, castle: castleF }; }

/** the empty ground left behind: bare earth with the ghost outline of the paths, the parking lot in front */
export function lot(o = {}) { const G = [], S = [], r = rng(5), N = !!o.night;
  const SH0 = o.shore ?? 462; G.push(plane(-3000, -200, 3000, 56, 0, PAL.asphalt, { tex: 'asphalt', texSize: 3 }), plane(-3000, 56, 3000, SH0 - 8, 0, '#9a9a72', { tex: 'grass', texSize: 4 }), plane(-3000, SH0 - 60, 3000, SH0 + 4, 0.005, '#e8d8b0', { tex: 'salt', texSize: 4 }));
  G.push(plane(-140, 58, 140, 305, 0.01, PAL.earth, { tex: 'earth', texSize: 2.5 }));
  for (let k = 0; k < 16; k++) G.push(plane(-60 + k * 7.5, 14, -59.6 + k * 7.5, 26, 0.012, '#d8d8cc', { ao: false }));   // parking lines
  for (let k = 0; k < 16; k++) G.push(plane(-60 + k * 7.5, 34, -59.6 + k * 7.5, 46, 0.012, '#d8d8cc', { ao: false }));
  // the ghost paths (lighter, compacted earth where the walkways were)
  const ghost = '#d4bc96'; G.push(plane(-4, 60, 4, 170, 0.02, ghost, { tex: 'earth', texSize: 1.5 }), plane(-30, 118, 30, 126, 0.02, ghost, { tex: 'earth', texSize: 1.5 }));
  if (!o.crater) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, b = (i + 1) / 40 * TAU; const R0 = 22, R1 = 26; const P = (aa, R) => [Math.cos(aa) * R, 175 + Math.sin(aa) * R * 0.8, 0.021];
    G.push(face([P(a, R0), P(b, R0), P(b, R1), P(a, R1)], ghost, { ao: false })); }
  if (o.crater) { G.push(...o.crater.under); S.push(...o.crater.solids); }
  // a few lost things: a lamp post knocked over, some cones, a "CLOSED" barrier, a sea far behind
  if (o.sea !== false) G.push(plane(-6000, SH0, 6000, 9000, 0, PAL.sea, { sky: 0.55, gloss: 0.9, tex: 'water', texSize: 8, patchA: 0.5 }));
  for (const [x, y, h, s] of [[-150, 40, 14, 1], [-170, 90, 13, 2], [160, 50, 15, 3], [190, 110, 12, 4], [-210, 160, 14, 5], [230, 170, 13, 6]]) S.push(...palm(x, y, h, s));
  if (o.cars !== false) for (let i = 0; i < 8; i++) S.push(...MD.car(-70 + i * 18 + r() * 4, 20 + (i % 2) * 20, { seed: i + 2, night: N }));
  for (let i = 0; i < 6; i++) S.push(...lamp2(-90 + i * 36, 8, N));
  if (o.tape) for (let i = 0; i < 9; i++) S.push(...cyl([-48 + i * 12, 56, 0], [-48 + i * 12, 56, 1.0], 0.06, 6, '#ff8a2a'));
  return { ground: G, solids: S }; }
function lamp2(x, y, N) { return [...cyl([x, y, 0], [x, y, 9], 0.14, 8, '#4a5060', { r1: 0.09 }), ...MD.beam([x, y, 9], [x, y + 1.4, 9.3], 0.12, 0.12, '#4a5060'), ...cbox(x, y + 1.6, 9.0, 0.5, 0.9, 0.3, N ? '#fff2c8' : '#c8d0dc', N ? { emit: 1.1 } : {})]; }

// ------------------------------------------------------------------ THE SHIP (dark freighter, a crane on the bow; the flag is only a shape)
export function ship(x, y, o = {}) { const F = [], L = o.len ?? 190, H = 18, B = 30; const hull = o.hull ?? '#1c2232';
  const prof = [[-L / 2, -2], [L / 2 - 18, -2], [L / 2, 6], [L / 2 + 3, H], [-L / 2 + 2, H], [-L / 2 - 2, 6]];
  F.push(...ext(prof.map(([px, pz]) => [x + px, pz]), y - B / 2, y + B / 2, hull, { m: { gloss: 0.3, tex: 'metal', texSize: 4 } }));
  F.push(face([[x - L / 2 - 1, y - B / 2 - 0.05, 1.2], [x + L / 2 - 14, y - B / 2 - 0.05, 1.2], [x + L / 2 - 13, y - B / 2 - 0.05, 3.2], [x - L / 2 - 1.5, y - B / 2 - 0.05, 3.2]], '#8a2a2a', { noShadow: true }));
  F.push(...box(x - L / 2 + 4, y - B / 2 + 2, H, x - L / 2 + 34, y + B / 2 - 2, H + 20, '#d8dce4', { tex: 'metal', texSize: 3 }), ...box(x - L / 2 + 8, y - B / 2 + 4, H + 20, x - L / 2 + 30, y + B / 2 - 4, H + 26, '#c8ccd4'));
  for (let k = 0; k < 6; k++) F.push(face([[x - L / 2 + 6 + k * 4.6, y - B / 2 + 1.95, H + 14], [x - L / 2 + 9 + k * 4.6, y - B / 2 + 1.95, H + 14], [x - L / 2 + 9 + k * 4.6, y - B / 2 + 1.95, H + 17], [x - L / 2 + 6 + k * 4.6, y - B / 2 + 1.95, H + 17]], '#ffe8b0', { emit: 1.1, noShadow: true }));
  F.push(...cyl([x - L / 2 + 22, y, H + 26], [x - L / 2 + 22, y, H + 36], 2.4, 10, '#2a2a30'));
  // deck cargo (containers) and the anchor crane at the bow
  const cc = ['#b83a2e', '#2a5a8a', '#d89a2a', '#3a7a4a', '#7a3a7a']; for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) F.push(...box(x - L / 2 + 42 + i * 13, y - B / 2 + 3 + k * 12, H, x - L / 2 + 54 + i * 13, y - B / 2 + 13 + k * 12, H + 5 + ((i + k) % 3) * 5, cc[(i * 2 + k) % 5], { tex: 'metal', texSize: 2 }));
  F.push(...cyl([x + L / 2 - 10, y, H], [x + L / 2 - 10, y, H + 28], 1.0, 8, '#e8b02a'), ...MD.beam([x + L / 2 - 10, y, H + 27], [x + L / 2 + 14, y, H + 34], 1.0, 1.0, '#e8b02a'));
  // the stern mast with the flag (only its silhouette at night)
  F.push(...cyl([x - L / 2 + 1, y, H], [x - L / 2 + 1, y, H + 52], 0.4, 6, '#2a2a30'));
  return F; }
/** the hook tip of the ship's crane (where the chain starts) */
export const shipCraneTip = (x, y, o = {}) => [x + (o.len ?? 190) / 2 + 14, y, 18 + 34];
export const shipFlag = (x, y, o = {}) => [x - (o.len ?? 190) / 2 + 1, y, 18 + 52];

// ------------------------------------------------------------------ ØRESUND: the cable-stayed bridge + the tunnel island, Denmark left, Sweden right
export function oresund(o = {}) { const G = [], S = [];
  G.push(plane(-9000, -4000, 9000, 20000, 0, '#2c5470', { sky: 0.55, gloss: 0.95, tex: 'water', texSize: 9, patchA: 0.55 }));
  const deck = 58, z = 30; // deck runs along x across the frame at y = deck
  S.push(...box(-2600, deck - 12, z, 1900, deck + 12, z + 3, '#d0d4da', { tex: 'concrete', texSize: 3 }), ...box(-2600, deck - 12, z - 4, 1900, deck + 12, z, '#9aa0a8'));
  for (let x = -2500; x <= 1900; x += 140) if (Math.abs(x - 300) > 230) S.push(...cbox(x, deck, 0, 7, 14, z - 4, '#bfc4ca', { tex: 'concrete', texSize: 3 }));
  for (const px of [55, 545]) { for (const dy of [-11, 11]) S.push(...frustum(px, deck + dy, 0, 204, 7, 7, 4, 4, '#d4d8de', { tex: 'concrete', texSize: 3 }));
    for (let k = 1; k <= 9; k++) for (const dy of [-11, 11]) for (const sd of [-1, 1]) { const a = [px, deck + dy, 200 - k * 15], b = [px + sd * (22 + k * 24), deck + dy, z + 3];
      S.push(...MD.beam(a, b, 0.6, 0.6, '#eef0f2')); } }
  // the artificial island (Peberholm) where it dives into the tunnel
  G.push(face([[-2750, -60, 0.2], [-2300, -100, 0.2], [-2250, 160, 0.2], [-2780, 200, 0.2]], '#8a9a6a', { tex: 'grass', texSize: 4 }));
  // the shores: Denmark (left horizon) and Sweden (right horizon), low with towns
  G.push(face([[-9000, 1800, 0.3], [-600, 1800, 0.3], [-1500, 3600, 0.3], [-9000, 3600, 0.3]], '#6a8a5a', { tex: 'grass', texSize: 8 }));
  G.push(face([[1200, 1700, 0.3], [9000, 1700, 0.3], [9000, 3600, 0.3], [2600, 3600, 0.3]], '#6a8a5a', { tex: 'grass', texSize: 8 }));
  const r = rng(3); for (let i = 0; i < 26; i++) S.push(...MD.building(-5200 + i * 170, 1900 + r() * 300, -5100 + i * 170, 1990 + r() * 300, 20 + r() * 50, { seed: 50 + i }));
  for (let i = 0; i < 20; i++) S.push(...MD.building(1900 + i * 160, 1850 + r() * 260, 1990 + i * 160, 1930 + r() * 260, 18 + r() * 40, { seed: 90 + i }));
  // the twisting tower on the Swedish side
  for (let k = 0; k < 9; k++) S.push(...M.rotZ(cbox(2600, 2000, k * 20, 26, 26, 19.4, '#eef0f4', { gloss: 0.6, sky: 0.3 }), k * 0.11, [2600, 2000, 0]));
  return { ground: G, solids: S, deck, z }; }
export const ORESUND_CAM = { pos: [300, -1250, 170], pitch: -0.07, f: 1500, cx: 960, cy: 560 };

// ------------------------------------------------------------------ cameras
export const PARK_CAM = { pos: [0, -30, 30], pitch: -0.12, f: 1650, cx: 960, cy: 560 };
export const LOT_CAM = { pos: [0, -22, 12], pitch: -0.1, f: 1400, cx: 960, cy: 560 };
