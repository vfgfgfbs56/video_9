// sets3d.mjs — real 3D backdrops (m3d) for the non-avenue sets: the tribune of the eliminated, Washington's National Mall,
// the salt flat, Montevideo (Parque Batlle + Estadio Centenario), the international bridge over the river Uruguay.
// Each returns { cam, env, sky, ground, solids, after(ctx, cam), dyn?(t) } — bsets.world3d() turns it into layers.
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { canopyTree, shrub } from '../engine/scenes3d.mjs';
const { face, box, cbox, cyl, lathe, ellipsoid, frustum, rng, TAU } = M;
const plane = (x0, y0, x1, y1, z, col, m = {}) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, { ao: false, ...m });
const tree = (x, y, h, col = '#3f6a32', seed = 1) => { const r = rng(seed); const F = [...cyl([x, y, 0], [x, y, h * 0.45], h * 0.035, 6, '#5a4430', { caps: false })];
  for (let k = 0; k < 3; k++) F.push(...ellipsoid([x + (r() - 0.5) * h * 0.25, y + (r() - 0.5) * h * 0.2, h * (0.62 + r() * 0.15)], [h * (0.26 + r() * 0.08), h * 0.24, h * (0.22 + r() * 0.06)], 9, 6, M.mixc ? col : col));
  return F; };

/** a painted (leaf-by-leaf) tree living in the 3D depth sort: soft contact shadow, aerial haze with distance */
export const ptree = (x, y, h, seed = 1, pal = 'summer') => M.sprite([x, y, 0], (ctx, sx, sy, k, env, d) => { const H = k * h; if (H < 4) return;
  const f = Math.max(0, Math.min(1, (d - env.fogD[0]) / (env.fogD[1] - env.fogD[0]))) * env.fogMax;
  ctx.save(); ctx.fillStyle = `rgba(20,30,10,${0.28 * (1 - f)})`; ctx.beginPath(); ctx.ellipse(sx + H * 0.12, sy + H * 0.01, H * 0.34, H * 0.05, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1 - f * 0.75; canopyTree(ctx, sx, sy, H, seed % 16, pal, { shadow: false }); ctx.restore(); });

export const pshrub = (x, y, w, seed = 1, pal = 'bush') => M.sprite([x, y, 0], (ctx, sx, sy, k, env, d) => { const W = k * w; if (W < 3) return; const f = Math.max(0, Math.min(1, (d - env.fogD[0]) / (env.fogD[1] - env.fogD[0]))) * env.fogMax;
  ctx.save(); ctx.globalAlpha = 1 - f * 0.75; shrub(ctx, sx, sy, W, seed % 12, pal); ctx.restore(); });

// ------------------------------------------------------------------ the tribune (rows of seats on concrete steps; country balls sit on the treads)
export const GRADA_CAM = { pos: [0, 0, 4], pitch: -0.28, f: 1400, cx: 960, cy: 540 };
export function grada() { const ground = [], S = [], r = rng(7);
  const ROW = k => ({ y: 9.4 + 1.6 * k, z: -0.7 + 0.9 * k });
  const seatCols = ['#9a2a2e', '#2c4c8e', '#b08a2a', '#2a6a4a', '#2c4c8e', '#2c4c8e'];
  for (let k = 0; k < 4; k++) { const { y, z } = ROW(k);
    S.push(...box(-16, y - 0.8, z - 0.9, 16, y + 0.8, z, '#8a909a', { topCol: '#d6dce4', tex: 'concrete', texSize: 3 }));   // tread with a dusting of snow
    S.push(...box(-16, y - 0.82, z - 0.03, 16, y - 0.74, z + 0.02, '#f4f8fc'));               // the white nose of the step
    for (let x = -15.6 + (k % 2) * 0.37; x < 15.6; x += 0.75) { const c = seatCols[Math.floor(r() * seatCols.length)];
      S.push(...box(x - 0.24, y + 0.2, z + 0.38, x + 0.24, y + 0.62, z + 0.46, c, { gloss: 0.7 }));
      S.push(...box(x - 0.24, y + 0.58, z + 0.46, x + 0.24, y + 0.68, z + 0.95, c, { gloss: 0.7 }));
      S.push(...box(x - 0.04, y + 0.3, z, x + 0.04, y + 0.5, z + 0.38, '#3a4050')); }
    // front railing of the row
    S.push(...cyl([-16, y - 0.7, z + 0.95], [16, y - 0.7, z + 0.95], 0.03, 6, '#d8dee8', { gloss: 1, caps: false }));
    for (let x = -15; x <= 15; x += 3) S.push(...cyl([x, y - 0.7, z], [x, y - 0.7, z + 0.95], 0.025, 6, '#b8c0cc', { gloss: 1, caps: false })); }
  // back wall + roof edge, floodlight towers
  const B = ROW(4); S.push(...box(-16, B.y - 0.8, B.z - 0.9, 16, B.y + 0.4, B.z + 0.4, '#5a6478', { topCol: '#7a8496' }));
  for (const sx of [-1, 1]) { const x = sx * 15, y = 26; S.push(...cyl([x, y, -3], [x, y, 24], 0.35, 8, '#5a6272', { r1: 0.22 }), ...cbox(x, y - 0.3, 24, 5, 0.6, 2.6, '#2a3040')); }
  // the front wall below row 0 with LED boards
  S.push(...box(-16, 8.55, -3, 16, 8.6, -0.7, '#2a2e3a'));
  return { ground, solids: S, row: ROW };
}
export function gradaAfter(ctx, cam, o = {}) {
  for (const sx of [-1, 1]) { const P = cam.proj([sx * 15, 25.6, 25.3]); for (let i = 0; i < 8; i++) { const q = cam.proj([sx * 15 - 2 + (i % 4) * 1.33, 25.65, 24.6 + Math.floor(i / 4) * 1.2]);
      const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 16); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(220,235,255,0)'); ctx.fillStyle = g; ctx.fillRect(q[0] - 16, q[1] - 16, 32, 32); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(P[0], P[1], 10, P[0], P[1], 420); g.addColorStop(0, 'rgba(210,230,255,.4)'); g.addColorStop(1, 'rgba(210,230,255,0)'); ctx.fillStyle = g; ctx.fillRect(P[0] - 420, P[1] - 420, 840, 840); ctx.restore(); }
  // LED boards on the front wall
  const a = cam.proj([-16, 8.54, -0.75]), b = cam.proj([16, 8.54, -2.2]); const g = ctx.createLinearGradient(0, a[1], 0, b[1]); g.addColorStop(0, '#1a4aa8'); g.addColorStop(1, '#0e2a6a'); ctx.fillStyle = g; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let y = a[1]; y < b[1]; y += 4) ctx.fillRect(a[0], y, b[0] - a[0], 1.5);
}

// ------------------------------------------------------------------ Washington: the National Mall
export const MALL_CAM = { pos: [0, 0, 1.6], f: 1400, cx: 960, cy: 700 };
export function mall() { const G = [], S = [];
  G.push(plane(-3000, 0, 3000, 6000, 0, '#4a6630', { tex: 'grass', amb: 0.66 }), plane(-60, 0, -50, 6000, 0.01, '#9a8f78', { tex: 'earth', texA: 0.5 }), plane(50, 0, 60, 6000, 0.01, '#9a8f78', { tex: 'earth', texA: 0.5 }));
  // rows of American elms along the gravel walks (painted)
  for (const sx of [-1, 1]) for (let y = 140; y < 1400; y += 30) S.push(ptree(sx * 70 + (y % 7) - 3, y, 17 + (y % 5), y | 0, 'summer'), ptree(sx * 92, y + 15, 16, (y | 0) + 7, 'dark'));
  // museums on both sides (low, pale stone)
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 260 + i * 260; S.push(...MD.building(sx * 150, y, sx * 150 + sx * 120, y + 180, 22, { seed: 60 + i * 2 + sx, col: '#d6cfbe', floor: 5.5, bay: 6, tex: 'stone' })); }
  // the Capitol at the far end: wings, drum, dome, lantern
  const cy = 3200; S.push(...box(-110, cy, 0, 110, cy + 60, 26, '#ecebe4', { tex: 'stone' }), ...lathe(0, cy + 30, 26, [[30, 0], [30, 14], [27, 14], [26, 26], [22, 40], [14, 52], [6, 58], [4, 66], [0, 70]], 24, '#f0eee8', { grad: [0.9, 1.04], tex: 'stone' }));
  // the ring of flags (beyond the monument)
  for (let i = 0; i < 25; i++) { const x = -60 + i * 5; S.push(...cyl([x, 120, 0], [x, 120, 9], 0.08, 5, '#d8dce4', { caps: false }), ...box(x, 120, 7.6, x + 1.6, 120.05, 8.6, i % 2 ? '#b02028' : '#24336e', { noShadow: true })); }
  return { ground: G, solids: S };
}

// ------------------------------------------------------------------ the salt flat
export const SALAR_CAM = { pos: [0, 0, 1.6], f: 1400, cx: 960, cy: 600 };
export function salar() { const G = [plane(-20000, 0, 20000, 40000, 0, '#e8ecf0', { sky: 0.3, gloss: 0.5, tex: 'salt' })], S = [];
  return { ground: G, solids: S };
}
export function salarAfter(ctx, cam) { ctx.save(); ctx.strokeStyle = 'rgba(150,160,190,.42)'; ctx.lineWidth = 1.6; const s = 1.4;
  for (let j = 0; j < 70; j++) for (let i = -40; i <= 40; i++) { const cx = (i + (j % 2) * 0.5) * s * 1.732, cyy = 2.2 + j * s * 1.5; if (cyy > 120) continue; const pts = [...Array(7)].map((_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return cam.proj([cx + Math.cos(a) * s, cyy + Math.sin(a) * s, 0.01]); });
    if (pts.some(p => p[2] <= 0.2)) continue; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  ctx.restore(); }

// ------------------------------------------------------------------ Montevideo: Parque Batlle with the Estadio Centenario and its Torre de los Homenajes
export const MVD_CAM = { pos: [0, 0, 1.6], f: 1400, cx: 960, cy: 650 };
export function mvd() { const G = [plane(-3000, 0, 3000, 6000, 0, '#4a6630', { tex: 'grass', amb: 0.66 }), plane(-3000, 30, 60, 34, 0.01, '#b8ab94', { tex: 'paving', texSize: 1.6 })], S = [];
  // the stadium (to the right, ~260 m away): a continuous concrete facade in two tiers, a dark band of entrances, upper stand rim, floodlights
  const sx = 150, sy = 240, R = 120, N = 72;
  S.push(...lathe(sx, sy, 0, [[R, 0], [R, 8.5], [R - 2.5, 9.2], [R - 2.5, 19], [R - 6, 21.5]], N, '#c2b9a6', { grad: [0.8, 1.02], tex: 'concrete', texSize: 4 }));
  for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 0.55) / N * TAU; if (Math.sin(a0) > 0.3) continue; const P = (a, z, rr = R + 0.06) => [sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, z];
    S.push(face([P(a0, 2.2), P(a1, 2.2), P(a1, 6.4), P(a0, 6.4)], '#2a2a2c', { ao: false, noShadow: true, two: true }));                         // entrance openings
    S.push(face([P(a0, 11, R - 2.44), P(a1, 11, R - 2.44), P(a1, 12.2, R - 2.44), P(a0, 12.2, R - 2.44)], '#3a3c42', { ao: false, noShadow: true, two: true })); }   // ribbon window
  for (const a of [-2.3, -0.85, 2.3, 0.85].map(v => v - Math.PI / 2 + Math.PI / 2)) { const x = sx + Math.cos(a) * (R + 8), y = sy + Math.sin(a) * (R + 8); if (y > sy + 60) continue;
    S.push(...cyl([x, y, 0], [x, y, 46], 0.7, 8, '#7a7e86', { caps: false, r1: 0.45 }), ...box(x - 5, y - 0.4, 44, x + 5, y + 0.4, 50, '#4a4e58'));
    for (let k = 0; k < 4; k++) S.push(face([[x - 4.6 + k * 2.3, y - 0.42, 45], [x - 2.6 + k * 2.3, y - 0.42, 45], [x - 2.6 + k * 2.3, y - 0.42, 49], [x - 4.6 + k * 2.3, y - 0.42, 49]], '#f4f0e2', { emit: 1.0, noShadow: true })); }
  // the Torre de los Homenajes: a slim white concrete tower with vertical fins
  const tx = sx - 30, ty = sy - 125; S.push(...cbox(tx, ty, 0, 14, 10, 6, '#ddd8cc', { tex: 'concrete', texSize: 3 }), ...M.frustum(tx, ty, 6, 100, 7, 7, 5, 5, '#ebe6dc', { cap: true, grad: [0.85, 1.03], tex: 'plaster', texSize: 3 }));
  for (const d of [-1, 1]) S.push(...M.frustum(tx + d * 4.2, ty, 6, 96, 1.2, 4.5, 0.8, 3, '#d8d2c6', { tex: 'plaster', texSize: 3 }));
  S.push(...cbox(tx, ty, 100, 9, 9, 2, '#e0dbd0'));
  // Parque Batlle: big painted trees (eucalyptus / plane trees), a row of benches along the path
  const r = rng(12); for (const [x, y, h, sd] of [[-38, 60, 17, 1], [-62, 112, 20, 2], [-22, 165, 16, 3], [30, 92, 15, 4], [64, 72, 18, 5], [-95, 58, 19, 6], [98, 145, 17, 7], [-140, 205, 22, 8], [255, 150, 19, 9], [-12, 265, 17, 10], [-180, 120, 20, 11], [-230, 70, 18, 12]]) S.push(ptree(x, y, h, sd, sd % 3 ? 'summer' : 'dark'));
  for (let i = 0; i < 40; i++) S.push(ptree(-420 + i * 22 + r() * 10, 420 + r() * 80, 15 + r() * 6, 20 + i, i % 2 ? 'dark' : 'summer'));
  for (let i = 0; i < 52; i++) S.push(pshrub(-120 + i * 4.5 + r() * 3, 44 + r() * 6, 2.6 + r() * 1.6, i, i % 3 ? 'bush' : 'dark'));
  for (const x of [-30, -12, 6]) S.push(...box(x, 35.2, 0.42, x + 1.8, 35.7, 0.5, '#6a4a30'), ...box(x, 35.6, 0.5, x + 1.8, 35.7, 0.95, '#6a4a30'), ...box(x + 0.1, 35.25, 0, x + 0.2, 35.65, 0.42, '#2a2a2a'), ...box(x + 1.6, 35.25, 0, x + 1.7, 35.65, 0.42, '#2a2a2a'));
  for (let i = 0; i < 9; i++) S.push(...MD.building(-400 + i * 70, 700, -340 + i * 70, 740, 14 + (i % 3) * 8, { seed: 200 + i }));
  return { ground: G, solids: S, label: [tx + 60, sy - 120, 26] };
}

// ------------------------------------------------------------------ the international bridge over the river Uruguay, side-on (like the
// approved layout): the deck runs straight across the frame on concrete piers, the river below, the far Argentine bank on the horizon.
export const BRIDGE_CAM = { pos: [0, -120, 26], yaw: 0, pitch: 0, f: 1400, cx: 960, cy: 590 };
const BZ = 11, BT = 14, BW = 13;   // girder bottom, road level, deck width
export function bridge(time = 'day') { const G = [], S = [];
  const water = time === 'dawn' ? '#5a6068' : '#4d6670';
  G.push(plane(-6000, -400, 6000, 900, 0, water, { sky: 0.45, gloss: 0.9, tex: 'water', texA: 0.5, texSize: 7, patchA: 0.6 }));
  S.push(...box(-6000, 900, -0.5, 6000, 2600, 2.2, '#6a5a44', { topCol: '#5e7a3c', tex: 'grass', texSize: 6 }));   // far bank
  bridgeSolids(S); return { ground: G, solids: S, waterY: 0 };
}
/** the near kerb + railing between xa and xb (re-drawn over a vehicle on the road so it stays behind the railing) */
export function nearRail(xa, xb) { const S = [], yy = -BW / 2 + 0.22; S.push(...box(xa, -BW / 2, BT, xb, -BW / 2 + 0.45, BT + 0.75, '#c9c3b8', { tex: 'concrete', texSize: 3, ao: false }));
  for (let x = Math.ceil(xa / 2.5) * 2.5; x <= xb; x += 2.5) S.push(...box(x - 0.06, yy - 0.06, BT + 0.75, x + 0.06, yy + 0.06, BT + 1.7, '#6c727c', { gloss: 0.6, ao: false }));
  for (const z of [BT + 1.25, BT + 1.7]) S.push(...cyl([xa, yy, z], [xb, yy, z], 0.07, 6, '#8a909a', { gloss: 0.9, caps: false })); return S; }
export const BRIDGE_ROAD = BT;
export function bridgeSolids(S = []) { const X0 = -700, X1 = 700;
  for (let x = X0; x < X1; x += 40) { const x2 = x + 40;
    S.push(face([[x, -BW / 2, BZ], [x2, -BW / 2, BZ], [x2, -BW / 2, BT], [x, -BW / 2, BT]], '#b8b2a6', { tex: 'concrete', texSize: 5, grad: [0.72, 1.0], ao: false }));                // girder side
    S.push(face([[x, -BW / 2 + 1.2, BZ - 0.01], [x, BW / 2 - 1.2, BZ - 0.01], [x2, BW / 2 - 1.2, BZ - 0.01], [x2, -BW / 2 + 1.2, BZ - 0.01]], '#5e5b57', { tex: 'concrete', two: true }));
    S.push(face([[x, -BW / 2, BT], [x2, -BW / 2, BT], [x2, BW / 2, BT], [x, BW / 2, BT]], '#3e3f44', { tex: 'asphalt' }));
    S.push(...box(x, -BW / 2, BT, x2, -BW / 2 + 0.45, BT + 0.75, '#c9c3b8', { tex: 'concrete', texSize: 3, ao: false }));      // near parapet kerb
    S.push(...box(x, BW / 2 - 0.45, BT, x2, BW / 2, BT + 0.75, '#c9c3b8', { tex: 'concrete', texSize: 3, ao: false })); }
  // the metal railing on both parapets: posts + two rails
  for (const yy of [-BW / 2 + 0.22, BW / 2 - 0.22]) { for (let x = X0; x <= X1; x += 2.5) S.push(...box(x - 0.06, yy - 0.06, BT + 0.75, x + 0.06, yy + 0.06, BT + 1.7, '#6c727c', { gloss: 0.6, ao: false }));
    for (const z of [BT + 1.25, BT + 1.7]) S.push(...cyl([X0, yy, z], [X1, yy, z], 0.07, 6, '#8a909a', { gloss: 0.9, caps: false })); }
  // lamp posts (far side), slim with an arm over the road
  for (let x = X0 + 20; x < X1; x += 36) { const yy = BW / 2 - 0.3; S.push(...cyl([x, yy, BT + 0.75], [x, yy, BT + 9], 0.16, 6, '#4e535c', { caps: false }), ...box(x - 0.1, yy - 2.6, BT + 8.8, x + 0.1, yy, BT + 9.1, '#4e535c'), ...box(x - 0.45, yy - 3.2, BT + 8.55, x + 0.45, yy - 2.2, BT + 8.95, '#3a3e46')); }
  // piers: a tapered column + a cap under the girder + a rounded cutwater footing with a wet stain
  for (let x = X0 + 10; x < X1; x += 46) {
    S.push(...box(x - 2.6, -4.2, BZ - 1.4, x + 2.6, 4.2, BZ, '#aaa498', { tex: 'concrete', texSize: 4, ao: false }));
    S.push(...frustum(x, 0, 1.4, BZ - 1.4, 3.0, 2.6, 2.4, 2.0, '#b0aa9e', { tex: 'concrete', texSize: 4, grad: [0.62, 1.0], cap: false, ao: false }));
    S.push(...frustum(x, 0, -0.5, 1.4, 4.4, 4.6, 4.2, 4.4, '#6e6a60', { tex: 'concrete', texSize: 3, grad: [0.55, 0.9], ao: false })); }
  return S;
}
/** after the cached render: the far bank's trees, the bridge's reflection in the river, ripples, glitter, haze */
export function bridgeAfter(ctx, cam, W, o = {}) { const S3 = o.S3; const r = rng(4);
  // water depth: the river is darker and browner close by, reflects the pale sky towards the far bank (fresnel)
  const hz = cam.proj([0, 900, 0]); const wb = ctx.createLinearGradient(0, hz[1], 0, 1080); wb.addColorStop(0, 'rgba(214,226,236,.35)'); wb.addColorStop(0.25, 'rgba(120,140,150,.0)'); wb.addColorStop(1, 'rgba(40,52,48,.38)');
  ctx.fillStyle = wb; ctx.fillRect(-600, hz[1], 3120, 1400);
  // far bank: a continuous forest edge (many overlapping painted trees, back rows darker), a sandy strip at the waterline
  { const a = cam.proj([-4000, 900, 0.3]), b = cam.proj([4000, 900, 0.3]); ctx.fillStyle = '#b8a882'; ctx.fillRect(-600, a[1] - 3, 3120, 4); }
  for (let row = 3; row >= 0; row--) for (let i = 0; i < 150; i++) { const x = -1300 + i * 17 + r() * 14, y = 930 + row * 60 + r() * 20; const P = cam.proj([x, y, 2.2]); if (P[2] < 1 || P[0] < -200 || P[0] > 2120) continue;
    const h = cam.F * (14 + r() * 10) / P[2]; S3.canopyTree(ctx, P[0], P[1], h, (i * 5 + row) % 14, row >= 2 ? 'dark' : 'summer', { shadow: false }); }
  S3.haze(ctx, hz[1] - 70, hz[1] + 2, '#d6e2ec', 0.45);
  // reflection: the bridge mirrored in the water (z -> -z), blurred, darkened and broken up by ripples
  const wl = cam.proj([0, -4.6, 0])[1];
  const c = ctx.canvas; const R = createCanvas(c.width, c.height), g = R.getContext('2d'); g.setTransform(ctx.getTransform());
  const mir = M.mapPts(bridgeSolids(), p => [p[0], p[1], -p[2]]).map(f => ({ ...f, m: { ...f.m, two: true, tex: null } }));
  M.render(g, cam, mir, { env: o.env ?? M.ENV.day, shadows: false });
  ctx.save(); ctx.beginPath(); ctx.rect(-500, wl, 2920, 1200); ctx.clip(); const sc = ctx.getTransform().a; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.42; ctx.filter = `blur(${Math.max(1, 2.5 * sc)}px)`; ctx.drawImage(R, 0, 0); ctx.filter = 'none'; ctx.restore();
  // ripples across the reflection and the open water (thin light/dark horizontal strokes, thinner far away)
  ctx.save(); for (let i = 0; i < 2600; i++) { const x = -160 + r() * 320, y = -110 + Math.pow(r(), 1.6) * 1000; const P = cam.proj([x, y, 0]); if (P[2] < 1 || P[1] < hz[1] + 2) continue; const w = cam.F * (0.8 + r() * 3) / P[2];
    ctx.fillStyle = r() < 0.5 ? `rgba(225,236,244,${0.10 + r() * 0.16})` : `rgba(20,34,44,${0.08 + r() * 0.12})`; ctx.fillRect(P[0] - w / 2, P[1], w, Math.max(0.7, w * 0.06)); } ctx.restore();
}
