// photos.mjs — v2 picture cards: every inset picture is a real 3D mini scene rendered once (m3d) with a photographic finish
// (grade, bloom, vignette, grain, slow push-in) instead of a flat vector drawing. Landscapes, buildings, and studio
// "product shots" (objects on a table, shallow depth of field backdrop). Each export is a Pic painter (ctx, t, w, h).
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as D from './dl3d.mjs';
import * as SH from './ship3d.mjs';
import { photo3d, terrain, fbm } from './picsreal.mjs';
import { ptree, pshrub } from './sets3d.mjs';
import { volCloud } from '../engine/sky.mjs';
const { face, box, cbox, cyl, lathe, sphere, ellipsoid, frustum, pyramid, rng, TAU } = M;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const lin = (g, x0, y0, x1, y1, stops) => { const G = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => G.addColorStop(o, c)); return G; };
const rad = (g, x, y, r0, r1, stops) => { const G = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => G.addColorStop(o, c)); return G; };

// ------------------------------------------------------------------ shared pieces
const skyG = (stops, cl = []) => (g, W, H) => { g.fillStyle = lin(g, 0, 0, 0, H, stops); g.fillRect(0, 0, W, H); if (cl.length) { g.save(); g.scale(W / 1920, W / 1920); for (const [x, y, w, sd] of cl) volCloud(g, x, y, w, sd, 'day'); g.restore(); } };
const nightSky = (stops, nStars = 200) => (g, W, H) => { g.fillStyle = lin(g, 0, 0, 0, H, stops); g.fillRect(0, 0, W, H); const r = rng(17); for (let i = 0; i < nStars; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = 1 + r() * 1.8; g.fillRect(r() * W, r() * H * 0.6, s, s); } };
/** studio backdrop: a soft gradient with out-of-focus bokeh lights */
const studio = (a, b, bokeh = ['255,220,170'], n = 18) => (g, W, H) => { g.fillStyle = lin(g, 0, 0, 0, H, [[0, a], [1, b]]); g.fillRect(0, 0, W, H); const r = rng(9);
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * 0.55, R = W * (0.02 + r() * 0.05), c = bokeh[i % bokeh.length]; g.fillStyle = rad(g, x, y, R * 0.6, R, [[0, `rgba(${c},${0.16 + r() * 0.2})`], [1, `rgba(${c},0)`]]); g.fillRect(x - R, y - R, 2 * R, 2 * R); } };
const pill = (g, x, y, s, txt, bg = 'rgba(16,24,48,0.78)') => { g.save(); g.font = `900 ${s}px Nunito`; const w = g.measureText(txt).width + s * 1.2; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - s * 0.8, w, s * 1.6, s * 0.8); g.fill();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + s * 0.04); g.restore(); };
const plate = (x0, y0, x1, y1, z, col, m = {}) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, m);
const water = (col = '#2a5a8a', z = 0, m = {}) => plate(-9000, -2000, 9000, 12000, z, col, { sky: 0.7, gloss: 1, tex: 'water', texSize: 6, ao: false, ...m });
const table = (col = '#8a5a36', z = 0, m = {}) => plate(-60, -40, 60, 60, z, col, { tex: 'plaster', texSize: 1.2, texA: 0.5, gloss: 0.25, ...m });
const snowcap = (z, n, nz, lim) => z > lim && n[2] > 0.45 + (nz - 0.5) * 0.4;
const rockCol = c => { const k = fbm(c[0] * 0.05, c[2] * 0.08, 3); return k > 0.56 ? '#8a7f74' : k > 0.44 ? '#6c6258' : '#4e463f'; };
/** mountains colour: green below g, rock, snow above s */
const mtnCol = (g, s, green = '#4f7a34') => (c, n) => { const z = c[2], nz = fbm(c[0] * 0.03, c[1] * 0.03 + z * 0.01, 3);
  if (snowcap(z, n, nz, s)) return [n[2] > 0.75 ? '#f4f7fb' : '#dde4ee', { gloss: 0.3 }]; if (z < g && n[2] > 0.6) return [green, { tex: 'grass', texSize: 8 }]; return [rockCol(c), { tex: 'rock', texSize: 8 }]; };
const ridge = (x, y, o) => { const r = (fbm(x * o.f + o.s, y * o.f, 5) - 0.3) * o.h; return Math.max(0, r) * clamp((y - o.y0) / o.ramp); };
/** a round tower with a cone roof */
function tower(x, y, z0, r, h, wall, roof, rh = r * 2.4, m = {}) { return [...cyl([x, y, z0], [x, y, z0 + h], r, 16, wall, { tex: m.tex ?? 'plaster', texSize: 2, grad: [0.86, 1.04] }),
  ...lathe(x, y, z0 + h, [[r * 1.18, 0], [r * 0.7, rh * 0.45], [r * 0.25, rh * 0.85], [0, rh]], 16, roof, { gloss: 0.4 })]; }
function windows(x0, x1, y, z0, z1, nx, nz, col, m = {}) { const F = []; const w = (x1 - x0) / nx, h = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + i * w + w * 0.3, b = a + w * 0.4, c = z0 + j * h + h * 0.25, d = c + h * 0.5;
  F.push(face([[a, y, c], [b, y, c], [b, y, d], [a, y, d]], col, { ao: false, noShadow: true, ...m })); } return F; }
const trees = (S, n, seed, area, h, pal) => { const r = rng(seed); for (let i = 0; i < n; i++) { const [x0, x1, y0, y1] = area; S.push(ptree(lerp(x0, x1, r()), lerp(y0, y1, r()), h * (0.7 + r() * 0.6), i + seed, pal)); } return S; };
const P = (key, spec) => photo3d('v2_' + key, spec);

// ================================================================== LANDSCAPES
export const titicaca = P('titicaca', { cam: { pos: [0, -260, 14], pitch: 0.02, f: 950, cyK: 0.56 }, env: { ...M.ENV.day, sun: M.norm([-0.6, -0.3, 0.6]), fogD: [500, 4500], fogMax: 0.45, fog: '#b8cce4' },
  sky: skyG([[0, '#1a4ea8'], [0.65, '#6aa0dc'], [1, '#c8dcf0']], [[300, 380, 420, 4], [1500, 300, 520, 7]]), filter: 'contrast(1.12) saturate(1.15)',
  build: () => { const S = terrain(-2600, 2600, 1500, 3200, 90, 34, (x, y) => ridge(x, y, { f: 0.0016, s: 3, h: 900, y0: 1500, ramp: 700 }), mtnCol(120, 420, '#8a8a4a'));
    const G = [water('#1c4f8c')]; const r = rng(3);
    // reeds along the near shore and a totora reed boat with curled ends
    G.push(plate(-900, -60, 900, -20, 0.05, '#a89a5a', { tex: 'grass', texSize: 3 }));
    for (let i = 0; i < 140; i++) { const x = -300 + r() * 600, y = -50 + r() * 20; S.push(...cyl([x, y, 0], [x + (r() - 0.5) * 0.6, y, 2 + r() * 2.5], 0.06, 4, r() < 0.5 ? '#c8b060' : '#9a8a40', { caps: false })); }
    const bx = 30, by = 60; S.push(...ellipsoid([bx, by, 0.6], [9, 1.8, 1.1], 18, 8, '#d8b866', { tex: 'grass', texSize: 0.8, texA: 0.4 }));
    for (const s of [-1, 1]) S.push(...cyl([bx + s * 8.5, by, 0.9], [bx + s * 10.5, by, 3.2], 0.9, 10, '#d0b060', { r1: 0.35 }));
    S.push(...cyl([bx, by, 1.4], [bx, by, 7], 0.12, 6, '#6a4a2a'), face([[bx + 0.2, by, 2.6], [bx + 4.2, by, 2.4], [bx + 0.2, by, 6.6]], '#f4ead0', { two: true }));
    return { solids: S, ground: G }; } });

export const caspian = P('caspian', { cam: { pos: [0, -10, 9], pitch: -0.03, f: 900, cyK: 0.52 }, env: { ...M.ENV.day, sun: M.norm([-0.5, -0.2, 0.55]), fogD: [400, 4000], fogMax: 0.5, fog: '#d8dce4' },
  sky: skyG([[0, '#3a76c4'], [0.7, '#a8c8e8'], [1, '#eaeef2']], [[1300, 300, 600, 3]]),
  build: () => { const G = [water('#2a6a9a'), plate(-4000, -400, 4000, 30, 0.02, '#e0cc9a', { tex: 'salt', texSize: 3 })];
    const S = terrain(-1500, -200, -400, 1400, 60, 60, (x, y) => Math.max(0, (fbm(x * 0.004, y * 0.004 + 9, 4) - 0.38) * 220) * clamp((-x - 300) / 500), () => ['#c8a878', { tex: 'earth', texSize: 6 }]);
    // foam lines where waves break, an oil platform far out
    for (let k = 0; k < 4; k++) G.push(plate(-4000, 30 + k * 9, 4000, 31.5 + k * 9, 0.06, '#f4f6f8', { ao: false, alpha: 0.7 - k * 0.14 }));
    const ox = 380, oy = 1500; for (const [dx, dy] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) S.push(...cyl([ox + dx, oy + dy, 0], [ox + dx, oy + dy, 30], 1.2, 8, '#d8c040'));
    S.push(...box(ox - 14, oy - 12, 30, ox + 14, oy + 12, 36, '#6a6e78'), ...box(ox - 10, oy - 8, 36, ox + 6, oy + 6, 46, '#e8e8e8'), ...MD.beam([ox + 8, oy, 36], [ox + 10, oy, 80], 2, 2, '#c83a2a'));
    return { solids: S, ground: G }; } });

export const everest = P('everest', { cam: { pos: [-100, -1500, 300], pitch: 0.12, f: 900, cyK: 0.66 }, env: { ...M.ENV.day, sun: M.norm([-0.7, -0.4, 0.45]), fogD: [900, 6000], fogMax: 0.35, fog: '#c8d4ea' },
  sky: skyG([[0, '#0c2c78'], [0.55, '#3a72c8'], [1, '#b8d0ec']]), filter: 'contrast(1.15) saturate(1.1)',
  build: () => { const pk = (x, y, cx, cy, h, r) => h * Math.pow(clamp(1 - Math.hypot((x - cx) * 1.1, y - cy) / r), 1.35);
    const hf = (x, y) => { const p = Math.max(pk(x, y, 0, 600, 1650, 900), pk(x, y, 700, 400, 1100, 700), pk(x, y, -800, 500, 1150, 760), pk(x, y, 300, -100, 600, 600));
      return p + (fbm(x * 0.006, y * 0.006, 5) - 0.5) * 220 * clamp(p / 400) + (fbm(x * 0.03, y * 0.03, 3) - 0.5) * 50 * clamp(p / 200) + 60 * fbm(x * 0.002, y * 0.002 + 4, 3); };
    const colf = (c, n) => { const z = c[2], nz = fbm(c[0] * 0.02, c[1] * 0.02 + z * 0.004, 3); if (z > 260 && n[2] > 0.42 + (nz - 0.5) * 0.5) return [n[2] > 0.72 ? '#f6f8fc' : '#d8e0ec', { gloss: 0.3 }];
      if (z < 160) return ['#8a7a64', { tex: 'rock', texSize: 10 }]; return [rockCol(c), { tex: 'rock', texSize: 10 }]; };
    return { solids: terrain(-1800, 1800, -600, 1700, 120, 90, hf, colf), ground: [plate(-9000, -3000, 9000, 9000, 40, '#8a7a64', { tex: 'rock', texSize: 12 })] }; },
  after: (g, cam, W, H) => { const P0 = cam.proj([0, 600, 1700]); g.save(); g.filter = `blur(${W / 120}px)`; g.globalAlpha = 0.6; g.fillStyle = lin(g, P0[0], P0[1], P0[0] + W * 0.25, P0[1], [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
    g.beginPath(); g.moveTo(P0[0], P0[1]); g.quadraticCurveTo(P0[0] + W * 0.12, P0[1] - H * 0.04, P0[0] + W * 0.26, P0[1] + H * 0.01); g.quadraticCurveTo(P0[0] + W * 0.12, P0[1] + H * 0.03, P0[0], P0[1] + H * 0.02); g.fill(); g.restore(); } });

export const fjord = P('fjord', { cam: { pos: [0, -300, 40], pitch: 0.03, f: 820, cyK: 0.55 }, env: { ...M.ENV.day, sun: M.norm([0.5, -0.2, 0.6]), fogD: [500, 4000], fogMax: 0.5, fog: '#b8c8dc' },
  sky: skyG([[0, '#4a7ab8'], [0.7, '#b0c8e0'], [1, '#e0e8f0']], [[800, 260, 700, 5]]),
  build: () => { const hf = (x, y) => { const d = Math.abs(x + Math.sin(y * 0.002) * 80) - 90; return d < 0 ? -6 : Math.min(620, Math.pow(d, 0.9) * 2.3) * (0.75 + 0.35 * fbm(x * 0.004, y * 0.004, 4)) + (fbm(x * 0.02, y * 0.02, 3) - 0.5) * 40; };
    const fc = mtnCol(260, 480, '#3f6a2c'); const S = terrain(-1400, 1400, -200, 3600, 90, 90, hf, (c, n) => c[2] < -1 ? ['#24506a', { sky: 0.7, gloss: 1, tex: 'water', texSize: 6, ao: false }] : fc(c, n)); trees(S, 60, 5, [-500, -150, -100, 400], 14, 'dark'); trees(S, 60, 6, [150, 500, -100, 400], 14, 'dark');
    for (let i = 0; i < 6; i++) { const x = -150 - i * 14, y = -60 + i * 10; S.push(...box(x, y, hf(x, y), x + 8, y + 6, hf(x, y) + 5, '#b8302a'), ...pyramid(x + 4, y + 3, hf(x, y) + 5, 9, 7, 3, '#3a3a3a')); }
    S.push(...D.steamboat(30, 400, {}).map(F => ({ ...F })));
    return { solids: S, ground: [water('#24506a')] }; } });

export const geyser = P('geyser', { cam: { pos: [0, -160, 14], pitch: 0.12, f: 850, cyK: 0.68 }, env: { ...M.ENV.day, fogD: [300, 3000], fogMax: 0.4, fog: '#c8d4e4' },
  sky: skyG([[0, '#3a6ab0'], [0.7, '#a8c0dc'], [1, '#e2e8ee']], [[300, 220, 500, 2]]),
  build: () => { const S = terrain(-1500, 1500, 300, 2200, 70, 50, (x, y) => ridge(x, y, { f: 0.002, s: 1, h: 260, y0: 300, ramp: 900 }), mtnCol(80, 200, '#6a7a3a'));
    const G = [plate(-4000, -400, 4000, 4000, 0, '#7a6a50', { tex: 'earth', texSize: 5 }), plate(-30, -20, 30, 30, 0.03, '#c8b07a', { tex: 'salt', texSize: 2 })];
    G.push(face([...Array(20)].map((_, i) => [Math.cos(i / 20 * TAU) * 7, 8 + Math.sin(i / 20 * TAU) * 5, 0.05]), '#5aa8c0', { sky: 0.6, gloss: 1, ao: false }));
    const r = rng(8); for (let i = 0; i < 14; i++) S.push(...MD.person(-40 + r() * 80, -30 + r() * 10, { seed: i }));
    return { solids: S, ground: G }; },
  after: (g, cam, W, H) => { const B = cam.proj([0, 8, 0]), T = cam.proj([0, 8, 70]); const r = rng(3); g.save();
    for (let k = 0; k < 26; k++) { const u = k / 26, y = lerp(B[1], T[1], u), wid = W * (0.012 + u * u * 0.09), x = B[0] + Math.sin(u * 5) * W * 0.01 * u;
      g.filter = `blur(${Math.round(W * (0.004 + u * 0.012))}px)`; g.fillStyle = `rgba(250,252,255,${0.55 - u * 0.25})`; g.beginPath(); g.ellipse(x + (r() - 0.5) * wid * 0.4, y, wid, H * 0.05, 0, 0, TAU); g.fill(); } g.restore(); } });

export const sheep = P('sheep', { cam: { pos: [0, -40, 6], pitch: -0.02, f: 900, cyK: 0.5 }, env: { ...M.ENV.day, sun: M.norm([-0.6, -0.5, 0.55]), fogD: [300, 3000], fogMax: 0.45, fog: '#c8dcec' },
  sky: skyG([[0, '#2a6ac8'], [0.7, '#9cc4ea'], [1, '#dcebf6']], [[400, 260, 520, 1], [1500, 200, 600, 6]]), filter: 'contrast(1.1) saturate(1.2)',
  build: () => { const hf = (x, y) => 30 * fbm(x * 0.006, y * 0.006, 4) * clamp(y / 200) + Math.max(0, (fbm(x * 0.002 + 4, y * 0.002, 4) - 0.4) * 600) * clamp((y - 600) / 600);
    const S = terrain(-1200, 1200, -60, 2600, 100, 80, hf, (c, n) => c[2] > 220 && n[2] > 0.5 ? ['#e8eef4', {}] : [c[2] > 120 ? '#5a7a3a' : '#4f9a34', { tex: 'grass', texSize: 5 }]);
    const r = rng(12); for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * (30 + i * 6), y = 6 + r() * 120 + i * 2, z = hf(x, y), f = r() < 0.5 ? 1 : -1;
      S.push(...ellipsoid([x, y, z + 0.75], [0.85, 0.5, 0.48], 10, 7, '#eeeae0', { tex: 'stone', texSize: 0.25, texA: 0.35 }), ...ellipsoid([x + f * 0.9, y, z + 0.95], [0.26, 0.17, 0.2], 8, 6, '#2a2624'));
      for (const [dx, dy] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) S.push(...cyl([x + dx, y + dy, z], [x + dx, y + dy, z + 0.4], 0.06, 5, '#2a2624')); }
    for (let i = 0; i < 30; i++) { const x = -40 + i * 3; S.push(...cyl([x, 4, hf(x, 4)], [x, 4, hf(x, 4) + 1.2], 0.07, 5, '#6a5a44')); } S.push(...MD.beam([-40, 4, 1.0], [47, 4, 1.0], 0.04, 0.04, '#c8c8c8'));
    return { solids: S, ground: [plate(-9000, -500, 9000, 9000, 0, '#4f9a34', { tex: 'grass', texSize: 5 })] }; } });

function mooseModel(x, y, s = 1, f = 1) { const C = '#4a3020', CL = '#6a4830', F = []; const X = v => x + v * s * f, Z = v => v * s;
  F.push(...ellipsoid([x, y, Z(1.75)], [1.25 * s, 0.55 * s, 0.6 * s], 14, 8, C), ...ellipsoid([X(0.9), y, Z(2.05)], [0.55 * s, 0.5 * s, 0.6 * s], 10, 7, C));   // body, shoulder hump
  F.push(...cyl([X(1.2), y, Z(2.1)], [X(1.65), y, Z(2.35)], 0.28 * s, 8, C), ...ellipsoid([X(1.95), y, Z(2.25)], [0.45 * s, 0.22 * s, 0.25 * s], 10, 6, CL));   // neck, long head
  F.push(...cyl([X(1.75), y, Z(2.05)], [X(1.72), y, Z(1.7)], 0.1 * s, 6, C));   // the bell
  for (const sy of [-1, 1]) { const b = [X(1.75), y + sy * 0.2 * s, Z(2.45)]; F.push(...MD.beam(b, [X(1.55), y + sy * 0.75 * s, Z(2.75)], 0.08 * s, 0.08 * s, '#c8b48a'));
    F.push(face([[X(1.55), y + sy * 0.6 * s, Z(2.65)], [X(1.2), y + sy * 1.2 * s, Z(2.9)], [X(1.55), y + sy * 1.25 * s, Z(3.05)], [X(1.9), y + sy * 1.15 * s, Z(2.95)]], '#c8b48a', { two: true })); }
  for (const [dx, dy] of [[-0.9, -0.3], [-0.9, 0.3], [0.85, -0.3], [0.85, 0.3]]) F.push(...cyl([X(dx), y + dy * s, 0], [X(dx), y + dy * s, Z(1.3)], 0.1 * s, 6, C, { r1: 0.16 * s }));
  return F; }
export const moose = P('moose', { cam: { pos: [0, -18, 3], pitch: 0.04, f: 880, cyK: 0.56 }, env: { ...M.ENV.day, sun: M.norm([-0.5, -0.6, 0.45]), fogD: [120, 1600], fogMax: 0.45, fog: '#c8d8e4' },
  sky: skyG([[0, '#4a82c8'], [0.7, '#b8d2ea'], [1, '#e8eef4']], [[1200, 260, 600, 2]]),
  build: () => { const S = [...mooseModel(-1, 6, 1.7, 1)]; trees(S, 90, 21, [-160, 160, 40, 220], 18, 'dark'); trees(S, 30, 22, [-60, -12, 14, 40], 14, 'dark');
    const S2 = terrain(-2000, 2000, 900, 2400, 60, 30, (x, y) => ridge(x, y, { f: 0.002, s: 7, h: 420, y0: 900, ramp: 600 }), mtnCol(160, 330, '#3f6a2c'));
    return { solids: [...S, ...S2], ground: [water('#2f5a7a', -0.02), plate(-9000, -200, 9000, 30, 0.05, '#6a8a3a', { tex: 'grass', texSize: 3 })] }; } });

function sunflowerM(x, y, h, seed, face_ = -1) { const r = rng(seed), F = [], c = [x, y, h], R = 0.42 + r() * 0.08, tilt = 0.35;
  F.push(...cyl([x, y, 0], c, 0.035, 5, '#4a7a2a', { caps: false })); for (const k of [0.4, 0.65]) F.push(face([[x, y, h * k], [x + 0.35, y - 0.1, h * k + 0.12], [x + 0.25, y - 0.05, h * k + 0.25]], '#3f7a2a', { two: true }), face([[x, y, h * k + 0.05], [x - 0.35, y - 0.1, h * k + 0.18], [x - 0.25, y - 0.05, h * k + 0.3]], '#3f7a2a', { two: true }));
  const P_ = (a, rr) => [x + Math.cos(a) * rr, y - Math.sin(tilt) * rr * Math.sin(a) * 0 + face_ * 0.05 - Math.cos(tilt) * 0, h + Math.sin(a) * rr];
  const disc = [...Array(14)].map((_, i) => P_(i / 14 * TAU, R * 0.45)); F.push(face(disc.reverse(), '#4a2a10', { tex: 'earth', texSize: 0.1, texA: 0.7 }));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = a + TAU / 32; F.push(face([P_(a - 0.12, R * 0.42), P_(b, R), P_(a + 0.12, R * 0.42)].map(p => [p[0], p[1] + 0.01, p[2]]), i % 2 ? '#f4c010' : '#e8a808', { two: true })); }
  return F; }
export const sunflower = P('sunflower', { cam: { pos: [0, -6, 1.9], pitch: 0.02, f: 820, cyK: 0.5 }, env: { ...M.ENV.day, sun: M.norm([-0.4, -0.7, 0.6]), fogD: [40, 400], fogMax: 0.55, fog: '#d8e4ee' },
  sky: skyG([[0, '#2a64c0'], [0.7, '#8cb8e6'], [1, '#d8e8f4']], [[500, 240, 560, 3], [1500, 300, 500, 8]]), filter: 'contrast(1.08) saturate(1.25)',
  build: () => { const S = [], r = rng(4); for (let j = 0; j < 26; j++) for (let i = 0; i < 9 + j; i++) { const y = 1 + j * j * 0.18 + r() * 0.3, x = (i - (9 + j) / 2) * (0.7 + j * 0.06) + (r() - 0.5) * 0.3; if (y > 60) continue; S.push(...sunflowerM(x, y, 1.5 + r() * 0.4, i * 31 + j)); }
    return { solids: S, ground: [plate(-9000, -100, 9000, 9000, 0, '#4a7a2a', { tex: 'grass', texSize: 2 })] }; },
  post: (g, W, H) => { g.fillStyle = lin(g, 0, H * 0.05, 0, H * 0.15, [[0, 'rgba(240,190,20,0)'], [1, 'rgba(240,190,20,0.18)']]); g.fillRect(-W / 2, H * 0.05, W, H * 0.45); } });

export const santa = P('santa', { cam: { pos: [0, -60, 6], pitch: 0.06, f: 860, cyK: 0.6 }, env: { ...M.ENV.night, sky: [0.3, 0.38, 0.52], sunCol: [0.35, 0.45, 0.6], fogD: [100, 1600], fogMax: 0.5, fog: '#1a2a4a' },
  sky: (g, W, H) => { nightSky([[0, '#040a1e'], [0.6, '#0e2246'], [1, '#2a3a66']], 260)(g, W, H); g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${W / 70}px)`;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const x = i / 40 * W, y = H * (0.18 + 0.1 * k) + Math.sin(i * 0.4 + k * 2) * H * 0.05; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = k === 1 ? 'rgba(160,80,220,0.35)' : 'rgba(60,240,150,0.45)'; g.lineWidth = H * (0.09 - k * 0.02); g.stroke(); } g.restore(); },
  build: () => { const S = [], G = [plate(-9000, -200, 9000, 9000, 0, '#e8eef8', { tex: 'salt', texSize: 2, gloss: 0.3 })];
    const cx = 6, cy = 30; S.push(...box(cx - 6, cy - 4, 0, cx + 6, cy + 4, 4.5, '#9a2a22', { tex: 'plaster', texSize: 1 }));
    S.push(face([[cx - 6.6, cy - 4.6, 4.3], [cx + 6.6, cy - 4.6, 4.3], [cx + 6.6, cy, 7.4], [cx - 6.6, cy, 7.4]], '#f4f6fa', {}), face([[cx + 6.6, cy + 4.6, 4.3], [cx - 6.6, cy + 4.6, 4.3], [cx - 6.6, cy, 7.4], [cx + 6.6, cy, 7.4]], '#f4f6fa', {}));
    S.push(...windows(cx - 5, cx + 5, cy - 4.02, 1.2, 3.6, 3, 1, '#ffc870', { emit: 1.4 }), ...box(cx + 3, cy, 6, cx + 4, cy + 1, 8.5, '#5a3a2a'));
    trees(S, 60, 9, [-120, 120, 40, 300], 14, 'dark'); trees(S, 14, 10, [-60, -10, 10, 40], 11, 'dark');
    return { solids: S, ground: G, lights: [{ p: [cx, cy - 8, 2], col: [1, 0.75, 0.45], I: 1.4, r: 16 }] }; },
  after: (g, cam, W, H) => { const P0 = cam.proj([6, 26, 2.4]); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, P0[0], P0[1], 0, W * 0.15, [[0, 'rgba(255,200,120,0.35)'], [1, 'rgba(255,200,120,0)']]); g.fillRect(0, 0, W, H); g.restore();
    const r = rng(4); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(r() * W, r() * H, 0.8 + r() * 2.2, 0, TAU); g.fill(); } } });

export const skane = P('skane', { cam: { pos: [0, -300, 70], pitch: -0.1, f: 900, cyK: 0.45 }, env: { ...M.ENV.day, sun: M.norm([-0.5, -0.4, 0.6]), fogD: [500, 5000], fogMax: 0.45, fog: '#c8d8ea' },
  sky: skyG([[0, '#3a74c4'], [0.7, '#a8c8e8'], [1, '#e2eaf2']], [[300, 200, 600, 2], [1400, 160, 520, 4]]), filter: 'contrast(1.1) saturate(1.2)',
  build: () => { const G = [water('#2f6a9a', -0.2)], r = rng(6); const cols = ['#e8d020', '#5a8a2e', '#9aa83a', '#e8d020', '#7a9a3a', '#b8a060'];
    for (let j = 0; j < 14; j++) for (let i = -8; i < 8; i++) { const x0 = i * 120 + (j % 2) * 40, y0 = -200 + j * 110; if (y0 > 1200) continue; G.push(plate(x0, y0, x0 + 116, y0 + 106, 0.02, cols[Math.floor(r() * cols.length)], { tex: 'grass', texSize: 4 })); }
    const S = []; for (let i = 0; i < 40; i++) { const x = -800 + r() * 1600, y = -100 + Math.floor(r() * 12) * 110 - 2; S.push(ptree(x, y, 10 + r() * 6, i, 'summer')); }
    // a white windmill and a farm, the long bridge on the sea far away
    const wx = 60, wy = 60; S.push(...frustum(wx, wy, 0, 18, 7, 7, 4, 4, '#f2f0ea'), ...pyramid(wx, wy, 18, 5, 5, 4, '#5a3a2a')); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; S.push(...MD.beam([wx, wy - 3, 18], [wx + Math.cos(a) * 12, wy - 3, 18 + Math.sin(a) * 12], 1.6, 0.2, '#e8e4da')); }
    S.push(...box(-120, 40, 0, -90, 52, 6, '#b8302a'), ...pyramid(-105, 46, 6, 31, 13, 6, '#3a3a3a'), ...box(-80, 44, 0, -66, 60, 5, '#f2f0ea'));
    for (let i = 0; i < 40; i++) { const x = -1600 + i * 80; S.push(...box(x - 2, 1500, 0, x + 2, 1504, 12, '#c8ccd4')); } S.push(...box(-1700, 1498, 12, 1600, 1506, 15, '#d8dce4')); S.push(...cyl([200, 1502, 15], [200, 1502, 90], 2.5, 6, '#e8eaee'), ...cyl([-200, 1502, 15], [-200, 1502, 90], 2.5, 6, '#e8eaee'));
    G.push(plate(-9000, 1300, 9000, 1310, 0.03, '#e8d8b0', {}));
    return { solids: S, ground: G }; } });

export const lakes = P('lakes2', { cam: { pos: [0, -700, 260], pitch: -0.2, f: 900, cyK: 0.45 }, env: { ...M.ENV.day, sun: M.norm([-0.5, 0.2, 0.55]), fogD: [700, 5000], fogMax: 0.45, fog: '#b8c8dc' }, filter: 'contrast(1.12) saturate(1.15)',
  sky: skyG([[0, '#5a8ccc'], [1, '#e0e8f0']], [[500, 120, 520, 4], [1500, 90, 600, 6]]),
  build: () => { const G = [water('#2c5480', 0)], S = [], r = rng(31); const land = (x, y) => fbm(x * 0.0022 + 3, y * 0.0022, 5) - 0.47;
    const T = terrain(-3000, 3000, -1500, 4500, 140, 130, (x, y) => Math.max(-1, land(x, y) * 60), (c, n) => c[2] < 0 ? ['#2c5480', { sky: 0.8, gloss: 1, ao: false }] : [c[2] < 2 ? '#3a4a2a' : '#1f3a1c', { tex: 'grass', texSize: 18, amb: 0.8 }]);
    for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 3000, y = -600 + Math.pow(r(), 1.4) * 3000; if (land(x, y) < 0.02) continue; S.push(ptree(x, y, 18 + r() * 10, i, 'dark')); }
    return { solids: [...T, ...S], ground: G }; },
  post: (g, W, H) => { const r = rng(5); g.save(); g.globalAlpha = 0.4; for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * W, y = -H * 0.45 + r() * H * 0.2; g.fillStyle = rad(g, x, y, 0, W * 0.16, [[0, 'rgba(255,255,255,0.7)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(x - W * 0.2, y - W * 0.2, W * 0.4, W * 0.4); } g.restore();
    pill(g, 0, H * 0.4, W * 0.04, '≈ 188.000 LAGOS'); } });

function locomotive(x, y) { const F = []; F.push(...box(x - 7, y - 1.4, 0.9, x + 5, y + 1.4, 3.6, '#c8302a', { gloss: 0.6 }), ...box(x + 1, y - 1.5, 3.6, x + 5, y + 1.5, 4.6, '#2a2a30'), ...cyl([x - 7.5, y, 2.6], [x + 1, y, 2.6], 1.35, 14, '#2a2a30', { gloss: 0.5, cap0: true }));
  F.push(...cyl([x - 5, y, 3.8], [x - 5, y, 5.6], 0.45, 10, '#1a1a1e')); for (const dx of [-5.5, -2.5, 0.5, 3.5]) for (const sy of [-1, 1]) F.push(...cyl([x + dx, y + sy * 1.45, 0.9], [x + dx, y + sy * 1.65, 0.9], 0.9, 14, '#1a1a1e', { cap0: true }));
  return F; }
export const train = P('train', { cam: { pos: [0, -38, 5], pitch: 0.03, f: 900, cyK: 0.56 }, env: { ...M.ENV.day, sun: M.norm([0.5, -0.4, 0.5]), fogD: [200, 3000], fogMax: 0.45, fog: '#c8d4e2' },
  sky: skyG([[0, '#5a86c0'], [0.7, '#b8cce0'], [1, '#e6ecf2']], [[500, 280, 700, 3]]),
  build: () => { const S = terrain(-1500, 1500, 300, 2200, 80, 50, (x, y) => ridge(x, y, { f: 0.0025, s: 4, h: 420, y0: 300, ramp: 600 }), mtnCol(60, 260, '#6a7a3a'));
    const G = [plate(-9000, -200, 9000, 9000, 0, '#5a6a3a', { tex: 'grass', texSize: 3 })]; const r = rng(4); for (let i = 0; i < 70; i++) S.push(...MD.rockChunk([(r() - 0.5) * 160, 10 + r() * 140, 0], [1 + r() * 2, 1 + r() * 2, 0.6 + r()], '#3a3634', i));
    S.push(...locomotive(0, 14)); return { solids: S, ground: G }; },
  after: (g, cam, W, H) => { const C = cam.proj([-1, 14, 2.6]), R = W * 0.16; g.save(); g.lineWidth = W * 0.022; g.strokeStyle = 'rgba(220,30,40,0.92)'; g.beginPath(); g.arc(C[0], C[1], R, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(C[0] - R * 0.7, C[1] - R * 0.7); g.lineTo(C[0] + R * 0.7, C[1] + R * 0.7); g.stroke(); g.restore(); },
  post: (g, W, H) => pill(g, 0, -H * 0.4, W * 0.038, 'ISLANDIA: 0 TRENES') });

// ================================================================== BUILDINGS
const castleCol = (wall, roof, wallD) => { const ws = { [M.hex(D.PAL.wall).join(',')]: wall, [M.hex(D.PAL.pink).join(',')]: wall, [M.hex(D.PAL.wallD).join(',')]: wallD ?? wall, [M.hex(D.PAL.roof).join(',')]: roof };
  return F => F.map(f => { const k = M.hex(f.c).join(','); return ws[k] ? { ...f, c: M.hex(ws[k]) } : f; }); };
function blossom(S, x, y, h, seed, col = '#f4b8cc') { const r = rng(seed); S.push(...cyl([x, y, 0], [x, y, h * 0.55], h * 0.04, 6, '#4a3226')); for (let k = 0; k < 7; k++) S.push(...ellipsoid([x + (r() - 0.5) * h * 0.6, y + (r() - 0.5) * h * 0.3, h * (0.6 + r() * 0.3)], [h * 0.28, h * 0.24, h * 0.2], 9, 6, r() < 0.5 ? col : '#f8d0dc')); }
export const tokyo = P('tokyo', { cam: { pos: [0, -110, 14], pitch: 0.12, f: 900, cyK: 0.62 }, env: { ...M.ENV.day, fogD: [200, 1600], fogMax: 0.35, fog: '#f0dce4' },
  sky: skyG([[0, '#5a86c8'], [0.6, '#c8d4ea'], [1, '#f4e4e8']], [[400, 260, 500, 1], [1500, 200, 560, 5]]),
  build: () => { const S = M.scale(castleCol('#f8f8fa', '#2f5fd0', '#e2e6ee')(D.castle(0, 0)), 1.9, [0, 0, 0]); const G = [plate(-3000, -400, 3000, 3000, 0, '#5a8a3a', { tex: 'grass', texSize: 4 })];
    G.push(plate(-80, -48, 80, -32, 0.03, '#3a6a8a', { sky: 0.6, gloss: 1, tex: 'water', texSize: 3 })); const r = rng(5);
    for (let i = 0; i < 12; i++) blossom(S, -70 + i * 13 + r() * 4, -60 - r() * 10, 7 + r() * 3, i); for (let i = 0; i < 10; i++) blossom(S, (r() < 0.5 ? -1 : 1) * (50 + r() * 40), 0 + r() * 40, 8, 40 + i);
    return { solids: S, ground: G }; },
  after: (g, cam, W, H) => { const r = rng(8); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(250,${190 + r() * 40},${210 + r() * 30},${0.5 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 4, 2 + r() * 2, r() * 3, 0, TAU); g.fill(); } } });

export const paris = P('paris', { cam: { pos: [0, -95, 10], pitch: 0.12, f: 900, cyK: 0.62 }, env: { ...M.ENV.day, sun: M.norm([0.5, -0.5, 0.55]), fogD: [200, 1400], fogMax: 0.35, fog: '#e0e6f0' },
  sky: skyG([[0, '#4a82d0'], [0.6, '#a8c6ea'], [1, '#eef2f8']], [[300, 240, 520, 2], [1600, 220, 500, 3]]),
  build: () => { const S = M.scale(castleCol('#f6dce2', '#3a62d0', '#ecc8d2')(D.castle(0, 0)), 1.5, [0, 0, 0]); const G = [plate(-3000, -400, 3000, 3000, 0, '#5a8a3a', { tex: 'grass', texSize: 4 }), plate(-6, -200, 6, -20, 0.02, '#d8c8a8', { tex: 'paving' })];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.push(pshrub(s * 12, -90 + i * 8, 3.2, i, 'bush')); trees(S, 30, 7, [-140, 140, 20, 160], 14, 'summer');
    return { solids: S, ground: G }; } });
export const shanghai = P('shanghai', { cam: { pos: [0, -130, 12], pitch: 0.16, f: 900, cyK: 0.66 }, env: { ...M.ENV.day, fogD: [200, 1400], fogMax: 0.35 },
  sky: skyG([[0, '#3a74c8'], [0.6, '#a8c6ea'], [1, '#eef2f8']], [[500, 220, 560, 4]]),
  build: () => { const S = M.scale(castleCol('#f8f8fa', '#2a5ac8', '#e4e8f0')(D.castle(0, 0)), 2.6, [0, 0, 0]); trees(S, 40, 8, [-180, 180, 40, 200], 14, 'summer');
    return { solids: S, ground: [plate(-3000, -400, 3000, 3000, 0, '#5a8a3a', { tex: 'grass', texSize: 4 }), plate(-10, -300, 10, -26, 0.02, '#d8c8a8', { tex: 'paving' })] }; },
  post: (g, W, H) => pill(g, W * 0.34, -H * 0.38, W * 0.038, '≈ 60 M') });

export const neuschwanstein = P('neuschwanstein', { cam: { pos: [-40, -190, 125], pitch: -0.04, f: 1000, cyK: 0.58 }, env: { ...M.ENV.day, sun: M.norm([-0.6, -0.3, 0.55]), fogD: [300, 4000], fogMax: 0.45, fog: '#c8d6e6' },
  sky: skyG([[0, '#3a72c0'], [0.7, '#a8c4e2'], [1, '#e2eaf2']], [[300, 220, 520, 2], [1300, 260, 600, 6]]),
  build: () => { const hill = (x, y) => 80 * Math.exp(-((x * x) / 9000 + ((y - 40) * (y - 40)) / 6000)) + 10 * fbm(x * 0.01, y * 0.01, 3);
    const S = terrain(-500, 500, -200, 400, 70, 50, hill, (c, n) => n[2] < 0.55 && c[2] > 20 ? [rockCol(c), { tex: 'rock', texSize: 4 }] : ['#3f6a2c', { tex: 'grass', texSize: 5 }]);
    S.push(...terrain(-2500, 2500, 700, 2600, 80, 40, (x, y) => ridge(x, y, { f: 0.0018, s: 2, h: 900, y0: 700, ramp: 500 }), mtnCol(200, 520, '#3f6a2c')));
    const z0 = hill(0, 40) - 2, W = '#f0eee8', Rf = '#4a5a78'; S.push(...box(-22, 30, z0, 20, 46, z0 + 26, W, { tex: 'plaster', texSize: 2 }), face([[-22.5, 29.5, z0 + 26], [20.5, 29.5, z0 + 26], [20.5, 38, z0 + 36], [-22.5, 38, z0 + 36]], Rf, { gloss: 0.4 }), face([[20.5, 46.5, z0 + 26], [-22.5, 46.5, z0 + 26], [-22.5, 38, z0 + 36], [20.5, 38, z0 + 36]], Rf, {}));
    S.push(...windows(-20, 18, 29.95, z0 + 6, z0 + 24, 9, 3, '#3a4458')); S.push(...tower(26, 36, z0 - 4, 4.5, 44, W, Rf, 14), ...tower(-26, 36, z0, 3.2, 34, W, Rf, 10), ...tower(8, 28, z0 + 20, 2, 20, W, Rf, 7), ...tower(-8, 28, z0 + 22, 1.6, 16, W, Rf, 6));
    S.push(...box(-40, 40, z0 - 6, -22, 52, z0 + 14, '#e8e2d6', { tex: 'plaster', texSize: 2 }), ...pyramid(-31, 46, z0 + 14, 19, 13, 8, Rf)); trees(S, 140, 3, [-400, 400, -180, 300], 16, 'dark');
    return { solids: S, ground: [plate(-9000, -800, 9000, 9000, 0, '#3f6a2c', { tex: 'grass', texSize: 6 })] }; } });

export const malbork = P('malbork', { cam: { pos: [-30, -240, 10], pitch: 0.06, yaw: 0.04, f: 900, cyK: 0.58 }, env: { ...M.ENV.day, sun: M.norm([-0.6, -0.5, 0.5]), fogD: [300, 2400], fogMax: 0.4, fog: '#d0dae6' },
  sky: skyG([[0, '#3a70b8'], [0.7, '#a8c2de'], [1, '#e2e8ee']], [[400, 200, 520, 3], [1500, 260, 600, 1]]),
  build: () => { const B = '#9a3e2c', B2 = '#86341f', Rf = '#6a2a1e', S = []; const G = [water('#3a5a6a'), plate(-3000, -20, 3000, 3000, 1.5, '#5a7a3a', { tex: 'grass', texSize: 4 })];
    S.push(...box(-80, 0, 1.5, 60, 40, 24, B, { tex: 'stone', texSize: 1.2 }), ...box(-40, 10, 24, 30, 36, 40, B2, { tex: 'stone', texSize: 1.2 }));
    for (let i = 0; i < 28; i++) if (i % 2 === 0) S.push(...box(-80 + i * 5, -0.5, 24, -77 + i * 5, 2, 26, B));
    S.push(face([[-40.5, 9.5, 40], [30.5, 9.5, 40], [30.5, 23, 52], [-40.5, 23, 52]], Rf, { gloss: 0.3 }), face([[30.5, 36.5, 40], [-40.5, 36.5, 40], [-40.5, 23, 52], [30.5, 23, 52]], Rf, {}));
    S.push(...box(-6, 4, 24, 6, 16, 64, B, { tex: 'stone', texSize: 1.2 }), ...pyramid(0, 10, 64, 14, 14, 16, Rf)); for (const x of [-80, 60]) S.push(...tower(x, 6, 1.5, 6, 34, B, Rf, 14, { tex: 'stone' }));
    S.push(...windows(-76, 56, -0.05, 6, 22, 22, 2, '#2a2228'), ...windows(-38, 28, 9.95, 26, 38, 10, 1, '#2a2228')); trees(S, 30, 4, [-200, 200, 50, 200], 14, 'summer');
    return { solids: S, ground: G }; } });

function ferrisRing(cx, cy, cz, R, n, cab = '#c8302a') { const F = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, b = (i + 1) / 40 * TAU; for (const dy of [-1.5, 1.5]) F.push(...MD.beam([cx + Math.cos(a) * R, cy + dy, cz + Math.sin(a) * R], [cx + Math.cos(b) * R, cy + dy, cz + Math.sin(b) * R], 0.5, 0.5, '#d8d8de')); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; F.push(...MD.beam([cx, cy, cz], [cx + Math.cos(a) * R, cy - 1.5, cz + Math.sin(a) * R], 0.15, 0.15, '#c8c8d0')); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; F.push(...box(x - 1.6, cy - 2.2, z - 3.4, x + 1.6, cy + 2.2, z - 0.6, cab, { gloss: 0.4 })); }
  F.push(...MD.beam([cx - R * 0.5, cy, 0], [cx, cy, cz], 1, 1, '#b8b8c2'), ...MD.beam([cx + R * 0.5, cy, 0], [cx, cy, cz], 1, 1, '#b8b8c2')); return F; }
export const vienna = P('vienna', { cam: { pos: [0, -120, 8], pitch: 0.2, f: 900, cyK: 0.7 }, env: { ...M.ENV.day, fogD: [200, 1600], fogMax: 0.35 },
  sky: skyG([[0, '#3a74c8'], [0.6, '#a8c6ea'], [1, '#eef2f8']], [[300, 200, 600, 2]]),
  build: () => { const S = ferrisRing(0, 20, 34, 30, 15); trees(S, 40, 5, [-160, 160, -10, 140], 14, 'summer');
    return { solids: S, ground: [plate(-3000, -400, 3000, 3000, 0, '#5a8a3a', { tex: 'grass', texSize: 4 })] }; } });

function onion(x, y, z, r, col) { return lathe(x, y, z, [[r * 0.8, 0], [r * 1.15, r * 0.5], [r, r * 1.1], [r * 0.4, r * 1.6], [0.05, r * 2.2]], 16, col, { gloss: 0.6 }); }
function tivoliWorld(night = true) { const S = [], G = [plate(-3000, -400, 3000, 3000, 0, night ? '#24321e' : '#4f7a34', { tex: 'grass', texSize: 4 })];
  G.push(face([...Array(28)].map((_, i) => [Math.cos(i / 28 * TAU) * 46, 22 + Math.sin(i / 28 * TAU) * 14, 0.05]), '#1a2a4a', { sky: 0.8, gloss: 1, ao: false }));
  const W = '#f2e8d4', Rd = '#c8302a', Gd = '#d8b048'; S.push(...box(-30, 50, 0, 30, 62, 12, W, { tex: 'plaster', texSize: 2 }), ...box(-8, 48, 0, 8, 64, 18, W, { tex: 'plaster', texSize: 2 }));
  S.push(...onion(0, 56, 18, 5, Gd)); for (const x of [-30, -15, 15, 30]) S.push(...cyl([x, 50, 0], [x, 50, 16], 1.3, 10, W), ...onion(x, 50, 16, 1.8, Rd));
  S.push(...windows(-28, 28, 49.95, 2, 11, 10, 2, night ? '#ffd890' : '#3a4458', night ? { emit: 1.3 } : {})); trees(S, 30, 12, [-120, 120, 60, 160], 14, night ? 'dark' : 'summer');
  const L = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 30; i++) { const u = i / 30, x = -70 + u * 140, y = 4 + k * 14, z = 7 - Math.sin(u * Math.PI) * 2; L.push([x, y, z]); }
  return { solids: S, ground: G, bulbs: L }; }
const bulbGlow = (g, cam, W, H, Wd) => { g.save(); g.globalCompositeOperation = 'lighter'; for (const [i, p] of Wd.bulbs.entries()) { const C = cam.proj(p); if (C[2] < 1) continue; const R = Math.max(2, W * 0.5 / C[2]);
  g.fillStyle = rad(g, C[0], C[1], 0, R * 4, [[0, i % 3 ? 'rgba(255,224,150,0.9)' : 'rgba(255,150,180,0.9)'], [0.25, 'rgba(255,200,120,0.25)'], [1, 'rgba(255,200,120,0)']]); g.fillRect(C[0] - R * 4, C[1] - R * 4, R * 8, R * 8); }
  g.restore(); };
export const tivoli = P('tivoli', { cam: { pos: [0, -70, 7], pitch: 0.06, f: 900, cyK: 0.6 }, env: { ...M.ENV.night, sky: [0.3, 0.3, 0.5], fogD: [100, 1200], fogMax: 0.4, fog: '#1a1a3a' }, bloom: 0.4,
  sky: nightSky([[0, '#060a24'], [0.6, '#1c1e4a'], [1, '#3a2a5a']], 160), build: () => tivoliWorld(true), after: bulbGlow,
  post: (g, W, H) => { g.save(); g.globalCompositeOperation = 'lighter'; const r = rng(3); for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * W * 0.8, y = -H * 0.3 + r() * H * 0.15; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.strokeStyle = ['rgba(255,120,160,0.6)', 'rgba(255,220,120,0.6)', 'rgba(140,200,255,0.6)'][i % 3]; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + Math.cos(a) * W * 0.01, y + Math.sin(a) * W * 0.01); g.lineTo(x + Math.cos(a) * W * 0.05, y + Math.sin(a) * W * 0.05); g.stroke(); } } g.restore(); } });

export const grona = P('grona', { cam: { pos: [0, -180, 12], pitch: 0.06, f: 900, cyK: 0.58 }, env: { ...M.ENV.day, sun: M.norm([-0.5, -0.4, 0.55]), fogD: [300, 2600], fogMax: 0.4, fog: '#d0dce8' },
  sky: skyG([[0, '#3a70b8'], [0.7, '#a8c4e2'], [1, '#e6ecf2']], [[400, 220, 560, 2], [1500, 240, 520, 7]]),
  build: () => { const S = [], G = [water('#2f5a7a'), plate(-3000, 40, 3000, 3000, 1.5, '#6a7a5a', { tex: 'paving', texSize: 3 })]; const r = rng(7);
    for (let i = 0; i < 14; i++) { const x = -260 + i * 38; S.push(...MD.building(x, 120, x + 34, 140, 16 + r() * 14, { seed: 90 + i })); }
    S.push(...ferrisRing(-40, 70, 26, 20, 12, '#2a6ad8'), ...cyl([60, 70, 1.5], [60, 70, 70], 2.2, 10, '#d8d8de'), ...cyl([60, 70, 60], [60, 70, 64], 7, 16, '#e8323c'));
    for (let i = 0; i < 6; i++) S.push(...box(-160 + i * 22, 50, 1.5, -146 + i * 22, 60, 7, ['#f2e8d4', '#f4d0d8', '#d8ecf4'][i % 3]), ...pyramid(-153 + i * 22, 55, 7, 16, 12, 5, '#c8302a'));
    S.push(...D.steamboat(-40, -20, {})); return { solids: S, ground: G }; } });

export const bakken = P('bakken', { cam: { pos: [0, -46, 4], pitch: 0.08, f: 900, cyK: 0.62 }, env: { ...M.ENV.day, sun: M.norm([-0.4, -0.6, 0.5]), fogD: [80, 900], fogMax: 0.45, fog: '#c8d8c0' },
  sky: skyG([[0, '#5a8ac8'], [0.7, '#c0d4e6'], [1, '#e6eef0']]),
  build: () => { const S = [], G = [plate(-3000, -400, 3000, 3000, 0, '#4a7a34', { tex: 'grass', texSize: 3 }), plate(-4, -100, 4, 40, 0.02, '#c8b48a', { tex: 'earth', texSize: 2 })]; const Wd = '#f2e6cc';
    for (const s of [-1, 1]) S.push(...box(s * 9 - 1.4, 0, 0, s * 9 + 1.4, 2.8, 9, Wd, { tex: 'plaster', texSize: 1 }), ...pyramid(s * 9, 1.4, 9, 3.6, 3.6, 3, '#2a6a3a'));
    const sign = box(-10, 0.4, 9, 10, 2.4, 12.4, '#c8302a', { gloss: 0.3 }); sign[0].paint = MD.textPaint('BAKKEN', 20, 3.4, { size: 0.7 }); S.push(...sign);
    // a wooden roller coaster through the trees
    for (let i = 0; i < 40; i++) { const x = -80 + i * 4, z = 10 + 8 * Math.sin(i * 0.3) + 4 * Math.sin(i * 0.9); S.push(...MD.beam([x, 60, 0], [x, 60, z], 0.4, 0.4, '#8a6a44'), ...MD.beam([x, 60, z], [x + 4, 60, 10 + 8 * Math.sin((i + 1) * 0.3) + 4 * Math.sin((i + 1) * 0.9)], 1.2, 0.5, '#6a4a2c')); }
    trees(S, 70, 11, [-150, 150, 20, 200], 16, 'summer'); for (let i = 0; i < 10; i++) S.push(...MD.person(-12 + i * 2.6, -14 - (i % 3) * 4, { seed: 50 + i }));
    return { solids: S, ground: G }; },
  post: (g, W, H) => pill(g, W * 0.36, -H * 0.38, W * 0.04, '1583') });

function mermaidM(x, y, z) { const B = '#5a7a62', F = []; F.push(...ellipsoid([x, y, z + 1.6], [0.32, 0.26, 0.5], 10, 7, B, { gloss: 0.7 }), ...sphere([x + 0.05, y - 0.05, z + 2.35], 0.22, B, { gloss: 0.7 }, 10));
  F.push(...ellipsoid([x + 0.08, y + 0.1, z + 2.3], [0.2, 0.14, 0.42], 8, 6, '#4a6a52', { gloss: 0.5 }));   // hair down her back
  for (let i = 0; i < 14; i++) { const u = i / 14; F.push(...ellipsoid([x + 0.25 + u * 1.3, y - 0.2 - u * 0.35, z + 1.05 - Math.sin(u * 2.2) * 0.45], [0.36 - u * 0.24, 0.27 - u * 0.15, 0.22 - u * 0.12], 12, 7, B, { gloss: 0.8 })); }
  F.push(face([[x + 1.5, y - 0.5, z + 0.5], [x + 2.1, y - 0.7, z + 0.85], [x + 1.95, y - 0.6, z + 0.35]], B, { two: true, gloss: 0.6 }), ...cyl([x - 0.2, y - 0.1, z + 1.8], [x - 0.15, y - 0.25, z + 1.2], 0.08, 6, B), ...cyl([x + 0.25, y - 0.1, z + 1.8], [x + 0.3, y - 0.3, z + 1.25], 0.08, 6, B));
  return F; }
export const mermaid = P('mermaid', { cam: { pos: [-2, -11, 2.6], pitch: 0.04, yaw: 0.08, f: 900, cyK: 0.56 }, env: { ...M.ENV.day, sun: M.norm([-0.6, -0.5, 0.5]), fogD: [100, 1600], fogMax: 0.4, fog: '#c8d8e6' },
  sky: skyG([[0, '#4a80c4'], [0.7, '#b0cce6'], [1, '#e6eef4']], [[400, 240, 520, 2], [1500, 220, 560, 9]]),
  build: () => { const S = [...MD.rockChunk([0.6, 0, 0], [2.2, 1.6, 1.1], '#6a6660', 3), ...MD.rockChunk([-1.8, 0.8, 0], [1.4, 1.2, 0.6], '#5e5a54', 8), ...mermaidM(0.2, 0, 0.9)];
    const r = rng(6); for (let i = 0; i < 10; i++) { const x = -300 + i * 60; S.push(...MD.building(x, 400, x + 50, 430, 14 + r() * 10, { seed: 30 + i })); } S.push(...ferrisRing(160, 380, 12, 0.1, 0));
    return { solids: S, ground: [water('#3a6a8a')] }; } });

// ================================================================== SHIPS
export const shipDay = P('shipDay', { cam: { pos: [-60, -620, 22], pitch: 0.02, f: 900, cyK: 0.56 }, env: { ...M.ENV.day, sun: M.norm([-0.5, -0.5, 0.55]), fogD: [600, 5000], fogMax: 0.4, fog: '#c8d8ea' },
  sky: skyG([[0, '#3a72c0'], [0.6, '#a8c6e6'], [1, '#e4ecf4']], [[400, 220, 600, 2], [1500, 260, 520, 5]]), filter: 'contrast(1.1) saturate(1.12)',
  build: () => { const sh = SH.shipFaces(0, 0, { night: false }); return { solids: sh.F, ground: [water('#1f5a8a')] }; },
  after: (g, cam, W, H) => { const a = cam.proj([-SH.SHIP3.L / 2, -SH.SHIP3.B / 2, 0]), b = cam.proj([SH.SHIP3.L / 2 + 20, -SH.SHIP3.B / 2, 0]); g.save(); g.filter = `blur(${W / 250}px)`; g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath(); g.ellipse(b[0], b[1], W * 0.03, H * 0.012, 0, 0, TAU); g.fill(); g.fillRect(a[0], a[1] - 2, b[0] - a[0], 4); g.restore(); } });
export const steamboat = P('steamboat', { cam: { pos: [-6, -60, 6], pitch: 0.04, f: 900, cyK: 0.58 }, env: { ...M.ENV.day, fogD: [200, 2000], fogMax: 0.4 },
  sky: skyG([[0, '#4a80c8'], [0.7, '#b0cce8'], [1, '#e8eef4']], [[500, 240, 560, 3]]),
  build: () => { const S = [...D.steamboat(0, 0, {})]; trees(S, 60, 3, [-200, 200, 60, 140], 14, 'summer'); return { solids: S, ground: [water('#2f6a8a'), plate(-3000, 50, 3000, 3000, 0.5, '#5a8a3a', { tex: 'grass', texSize: 4 })] }; },
  after: (g, cam, W, H) => { for (const dx of [-1.6, 1.6]) { const C = cam.proj([dx, 0, 16]); g.save(); for (let k = 0; k < 8; k++) { g.filter = `blur(${4 + k * 2}px)`; g.fillStyle = `rgba(80,80,90,${0.35 - k * 0.035})`; g.beginPath(); g.arc(C[0] + k * W * 0.012, C[1] - k * H * 0.03, W * (0.012 + k * 0.004), 0, TAU); g.fill(); } g.restore(); } } });

// ================================================================== STUDIO "PRODUCT SHOTS" (objects on a table)
const STUDIO_ENV = { ...M.ENV.indoor, sun: M.norm([-0.5, -0.6, 0.6]), shadowA: 0.45 };
const cupM = (x, y, col = '#ffffff', liquid = '#3a1e0e', crema = '#a8703a') => { const F = [...lathe(x, y, 0.06, [[0.0, 0], [0.26, 0], [0.33, 0.04], [0.4, 0.36], [0.42, 0.42]], 24, col, { gloss: 0.9, cap: false })];
  F.push(face([...Array(24)].map((_, i) => [x + Math.cos(i / 24 * TAU) * 0.39, y + Math.sin(i / 24 * TAU) * 0.39, 0.39]), liquid, { gloss: 0.8, ao: false }));
  if (crema) F.push(face([...Array(24)].map((_, i) => [x + Math.cos(i / 24 * TAU) * 0.22, y - 0.03 + Math.sin(i / 24 * TAU) * 0.18, 0.392]), crema, { ao: false }));
  const h = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; h.push([x + 0.4 + Math.cos(a) * 0.14 * 1.1, y, 0.24 + Math.sin(a) * 0.12]); } for (let i = 0; i < 10; i++) F.push(...cyl(h[i], h[i + 1], 0.03, 6, col, { gloss: 0.9 }));
  F.push(...lathe(x, y, 0, [[0, 0], [0.55, 0.005], [0.66, 0.04], [0.7, 0.06]], 28, col, { gloss: 0.9 })); return F; };
const steam = (cam, x, y, z) => (g, W, H) => { const B = cam.proj([x, y, z]); g.save(); for (let k = 0; k < 3; k++) { g.filter = `blur(${W / 160}px)`; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = W * 0.012; g.beginPath(); g.moveTo(B[0] + (k - 1) * W * 0.03, B[1]);
  g.bezierCurveTo(B[0] + (k - 1) * W * 0.03 + W * 0.04, B[1] - H * 0.12, B[0] + (k - 1) * W * 0.02 - W * 0.04, B[1] - H * 0.22, B[0] + (k - 1) * W * 0.03, B[1] - H * 0.34); g.stroke(); } g.restore(); };
const STUDIO_CAM = { pos: [0, -2.6, 1.4], pitch: -0.42, f: 1500, cyK: 0.55 };
export const coffee = P('coffee', { cam: STUDIO_CAM, env: STUDIO_ENV, sky: studio('#3a2a20', '#7a5a44', ['255,210,150', '255,240,210']),
  build: () => ({ solids: [...cupM(0, 0.2), ...MD.beam([0.55, 0.0, 0.07], [0.95, -0.25, 0.08], 0.05, 0.015, '#c8ccd4', { gloss: 1 })], ground: [table('#6a4228')] }),
  after: (g, cam, W, H) => steam(cam, 0, 0.2, 0.45)(g, W, H) });
export const tea = P('tea', { cam: { pos: [0.2, -4.0, 2.0], pitch: -0.38, f: 1400, cyK: 0.55 }, env: STUDIO_ENV, sky: studio('#2a2a3a', '#6a5a5a', ['255,200,140']),
  build: () => { const S = [...cupM(0.35, 0.1, '#f4f0ea', '#9a4a14', null), ...lathe(-0.6, 0.6, 0, [[0.3, 0], [0.5, 0.15], [0.55, 0.4], [0.42, 0.65], [0.15, 0.72]], 24, '#2a4a8a', { gloss: 0.9 }), ...sphere([-0.6, 0.6, 0.8], 0.08, '#2a4a8a', { gloss: 0.9 }, 10)];
    S.push(...cyl([-0.1, 0.55, 0.3], [0.15, 0.4, 0.62], 0.06, 8, '#2a4a8a', { r1: 0.035, gloss: 0.9 }), ...lathe(1.1, 1.1, 0, [[0.18, 0], [0.12, 0.05], [0.04, 0.1], [0.04, 1.0]], 12, '#c8a060', { gloss: 0.7 }), ...lathe(1.1, 1.1, 1.0, [[0.35, 0], [0.22, 0.4]], 16, '#f4e8c8', { emit: 1.1, cap: false }));
    return { solids: S, ground: [table('#5a3a24')], lights: [{ p: [1.1, 1.1, 0.9], col: [1, 0.8, 0.5], I: 1.3, r: 3 }] }; },
  after: (g, cam, W, H) => { const L = cam.proj([1.1, 1.1, 1.1]); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, L[0], L[1], 0, W * 0.3, [[0, 'rgba(255,200,120,0.45)'], [1, 'rgba(255,200,120,0)']]); g.fillRect(0, 0, W, H); g.restore(); steam(cam, 0.35, 0.1, 0.45)(g, W, H); } });
export const fries = P('fries', { cam: { pos: [0, -4.6, 2.4], pitch: -0.3, f: 1500, cyK: 0.6 }, env: STUDIO_ENV, sky: studio('#5a2a20', '#c88a5a', ['255,220,160']),
  build: () => { const S = [...frustum(0, 0, 0, 0.9, 0.55, 0.32, 0.75, 0.42, '#d82a2a', { gloss: 0.5, cap: false })], r = rng(5);
    for (let i = 0; i < 36; i++) { const x = (r() - 0.5) * 0.6, y = (r() - 0.5) * 0.3, a = (r() - 0.5) * 0.5, h = 0.8 + r() * 0.35; S.push(...MD.beam([x, y, 0.3], [x + Math.sin(a) * h * 0.5, y + (r() - 0.5) * 0.2, 0.3 + h], 0.08, 0.08, r() < 0.2 ? '#c88a2a' : '#eac050', { gloss: 0.3 })); }
    for (let i = 0; i < 4; i++) S.push(...MD.beam([0.6 + i * 0.12, -0.5 + i * 0.1, 0.04], [1.1 + i * 0.1, -0.3 + i * 0.05, 0.04], 0.08, 0.08, '#eac050'));
    return { solids: S, ground: [table('#e8e0d0', 0, { tex: 'concrete' })] }; } });
export const meatballs = P('meatballs', { cam: { pos: [0, -2.4, 2.1], pitch: -0.62, f: 1400, cyK: 0.5 }, env: STUDIO_ENV, sky: studio('#3a2a20', '#8a6a50'),
  build: () => { const S = [...lathe(0, 0, 0, [[0, 0], [0.7, 0.01], [1.0, 0.06], [1.15, 0.12]], 32, '#f6f4ee', { gloss: 0.8 })], r = rng(3);
    S.push(face([...Array(24)].map((_, i) => [0.15 + Math.cos(i / 24 * TAU) * 0.55, -0.05 + Math.sin(i / 24 * TAU) * 0.42, 0.075]), '#7a4a1e', { gloss: 0.9, ao: false }));
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; S.push(...sphere([0.15 + Math.cos(a) * 0.3 + (r() - 0.5) * 0.05, -0.05 + Math.sin(a) * 0.24, 0.17], 0.13, '#6a3a1a', { gloss: 0.5, tex: 'earth', texSize: 0.15, texA: 0.5 }, 12)); }
    S.push(...ellipsoid([-0.55, 0.3, 0.12], [0.32, 0.26, 0.16], 12, 7, '#f2e4b8', { gloss: 0.2 })); for (let i = 0; i < 14; i++) S.push(...sphere([-0.5 + (r() - 0.5) * 0.25, -0.35 + (r() - 0.5) * 0.15, 0.09], 0.035, '#c8102e', { gloss: 0.9 }, 6));
    return { solids: S, ground: [table('#d8d4cc', 0, { tex: 'concrete' })] }; } });
export const slicer = P('slicer', { cam: { pos: [0, -2.6, 1.5], pitch: -0.42, f: 1400, cyK: 0.55 }, env: STUDIO_ENV, sky: studio('#2a3a3a', '#7a8a80', ['220,240,230']),
  build: () => { const S = [...box(-1.2, -0.6, 0, 1.2, 0.8, 0.08, '#b88a5a', { tex: 'plaster', texSize: 0.5, gloss: 0.3 }), ...box(-0.7, -0.1, 0.08, 0.1, 0.5, 0.5, '#f0c850', { gloss: 0.4, tex: 'salt', texSize: 0.3, texA: 0.3 })];
    S.push(...box(0.12, -0.2, 0.08, 0.5, 0.3, 0.1, '#f4d470'), ...MD.beam([0.25, -0.15, 0.55], [0.9, -0.45, 0.2], 0.06, 0.06, '#5a3a24', { gloss: 0.4 }), face([[0.1, -0.1, 0.52], [0.36, -0.22, 0.56], [0.36, 0.05, 0.6], [0.1, 0.18, 0.56]], '#d0d4dc', { gloss: 1, two: true }));
    return { solids: S, ground: [table('#e4e0d8', 0, { tex: 'concrete' })] }; } });
export const bricks = P('bricks', { cam: { pos: [0, -3.2, 2.2], pitch: -0.45, f: 1400, cyK: 0.52 }, env: STUDIO_ENV, sky: studio('#e8eef6', '#c8d4e4', ['255,255,255']),
  build: () => { const S = [], r = rng(8), cols = ['#e8323c', '#2a6ad8', '#f0c020', '#2a9a4a', '#f4f4f4'];
    const brick = (x, y, z, w, d, c, a = 0) => { let F = [...box(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + 0.24, c, { gloss: 0.8 })]; for (let i = 0; i < Math.round(w / 0.2); i++) for (let j = 0; j < Math.round(d / 0.2); j++) F.push(...cyl([x - w / 2 + 0.1 + i * 0.2, y - d / 2 + 0.1 + j * 0.2, z + 0.24], [x - w / 2 + 0.1 + i * 0.2, y - d / 2 + 0.1 + j * 0.2, z + 0.3], 0.06, 10, c, { gloss: 0.9 }));
      return a ? M.rotZ(F, a, [x, y, z]) : F; };
    for (let k = 0; k < 4; k++) S.push(...brick(-0.2 + (k % 2) * 0.2, 0.2, k * 0.24, 0.8, 0.4, cols[k]));
    for (let i = 0; i < 16; i++) S.push(...brick(-1.4 + r() * 2.8, -0.6 + r() * 1.4, 0, [0.4, 0.8, 0.6][i % 3], 0.4, cols[i % 5], r() * 3));
    return { solids: S, ground: [table('#f4f4f2', 0, { tex: 'concrete' })] }; } });
export const flatbox = P('flatbox', { cam: { pos: [0, -3.4, 2.6], pitch: -0.55, f: 1400, cyK: 0.5 }, env: STUDIO_ENV, sky: studio('#d8dce4', '#aab0bc', ['255,255,255']),
  build: () => { const bx = box(-1.3, -0.2, 0, 0.9, 0.7, 0.16, '#c8a070', { tex: 'plaster', texSize: 0.6 }); const S = [...bx];
    S.push(...box(-1.2, -0.9, 0, 0.3, -0.75, 0.05, '#e8d4b0', { tex: 'plaster', texSize: 0.4 }), ...box(-0.9, -1.2, 0, 0.6, -1.05, 0.05, '#e8d4b0', { tex: 'plaster', texSize: 0.4 }));
    for (let i = 0; i < 8; i++) S.push(...cyl([0.6 + i * 0.08, -0.9, 0.02], [0.6 + i * 0.08, -0.9, 0.12], 0.025, 8, '#c8ccd4', { gloss: 1 }));
    S.push(...MD.beam([0.9, -0.6, 0.03], [1.25, -0.8, 0.03], 0.04, 0.04, '#2a2a30', { gloss: 0.8 }), ...MD.beam([1.25, -0.8, 0.03], [1.25, -0.8, 0.18], 0.04, 0.04, '#2a2a30', { gloss: 0.8 }));
    const sheet = face([[-0.2, -0.55, 0.17], [0.7, -0.55, 0.17], [0.7, 0.05, 0.17], [-0.2, 0.05, 0.17]], '#ffffff', { ao: false }); sheet.paint = MD.textPaint('INSTRUCCIONES', 0.9, 0.6, { size: 0.16, col: '#1c2236' }); S.push(sheet);
    return { solids: S, ground: [table('#b8a890', 0, { tex: 'concrete' })] }; } });
export const clover = P('clover', { cam: { pos: [0, -1.9, 1.3], pitch: -0.5, f: 1500, cyK: 0.5 }, env: { ...M.ENV.day, fogD: [100, 900], fogMax: 0 }, sky: studio('#3a6a2a', '#8ab86a', ['220,255,200', '255,255,220']),
  build: () => { const S = [], G = [plate(-50, -50, 50, 50, 0, '#3f7a2a', { tex: 'grass', texSize: 0.5 })]; S.push(...cyl([0, 0.1, 0], [0, 0.1, 0.5], 0.03, 6, '#5a9a3a'));
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + Math.PI / 2; for (const s of [-1, 1]) { const c = [Math.cos(a) * 0.32 + Math.cos(a + s * 1.57) * 0.11, 0.1 + Math.sin(a) * 0.32 + Math.sin(a + s * 1.57) * 0.11, 0.52];
        S.push(...ellipsoid(c, [0.2, 0.2, 0.025], 14, 5, '#3f9a2a', { gloss: 0.5 })); } S.push(...MD.beam([0, 0.1, 0.55], [Math.cos(a) * 0.5, 0.1 + Math.sin(a) * 0.5, 0.55], 0.015, 0.01, '#8ad06a')); }
    const r = rng(3); for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 3, y = 0.6 + r() * 2.5; S.push(...ellipsoid([x, y, 0.2], [0.14, 0.14, 0.02], 10, 4, '#357a24')); }
    return { solids: S, ground: G }; } });
export const puppet = P('puppet', { cam: { pos: [0, -5.2, 1.7], pitch: -0.04, f: 1500, cyK: 0.6 }, env: STUDIO_ENV, sky: studio('#3a2a1e', '#8a6a4a', ['255,200,140', '255,230,190']),
  build: () => { const Wd = '#d8a070', S = [], z = 0.2; S.push(...box(-1.5, -0.5, 0, 1.5, 0.6, 0.2, '#6a4228', { tex: 'plaster', texSize: 0.5 }));
    S.push(...box(-0.25, -0.12, z + 0.55, 0.25, 0.14, z + 1.25, '#2a6ac8', { gloss: 0.3 }), ...box(-0.27, -0.14, z + 0.45, 0.27, 0.16, z + 0.62, '#c8302a'));
    S.push(...sphere([0, 0, z + 1.5], 0.24, Wd, { gloss: 0.6 }, 14), ...cyl([0.05, -0.2, z + 1.5], [0.1, -0.95, z + 1.52], 0.045, 8, Wd, { r1: 0.01, gloss: 0.6 }), ...cyl([0, 0, z + 1.68], [0, 0.05, z + 2.15], 0.2, 12, '#c8302a', { r1: 0.02 }));
    for (const s of [-1, 1]) { S.push(...sphere([s * 0.09, -0.21, z + 1.56], 0.035, '#1a1a1e', { gloss: 1 }, 8), ...cyl([s * 0.32, 0, z + 1.18], [s * 0.42, -0.05, z + 0.72], 0.05, 8, Wd, { gloss: 0.5 }), ...sphere([s * 0.43, -0.06, z + 0.68], 0.07, Wd, {}, 8));
      S.push(...cyl([s * 0.12, -0.05, z + 0.5], [s * 0.15, -0.45, z + 0.42], 0.06, 8, Wd), ...cyl([s * 0.15, -0.45, z + 0.42], [s * 0.16, -0.5, 0], 0.055, 8, Wd), ...box(s * 0.16 - 0.07, -0.62, 0, s * 0.16 + 0.07, -0.42, 0.06, '#5a3220')); }
    return { solids: S, ground: [table('#4a3020')] }; },
  after: (g, cam, W, H) => { g.save(); g.strokeStyle = 'rgba(240,235,220,0.55)'; g.lineWidth = 1.4; for (const p of [[0, 0, 2.3], [-0.43, -0.06, 0.9], [0.43, -0.06, 0.9], [-0.16, -0.5, 0.7], [0.16, -0.5, 0.7]]) { const A = cam.proj(p); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (p[0]) * W * 0.05, 0); g.stroke(); } g.restore(); } });
export const efteling = P('efteling', { cam: { pos: [0, -9, 2.2], pitch: 0.06, f: 1200, cyK: 0.6 }, env: { ...M.ENV.day, sun: M.norm([-0.4, -0.6, 0.5]), fogD: [30, 300], fogMax: 0.5, fog: '#c8d8c0' }, sky: skyG([[0, '#4a7a4a'], [1, '#a8c8a0']]),
  build: () => { const S = [], G = [plate(-300, -100, 300, 300, 0, '#4a7a34', { tex: 'grass', texSize: 2 }), plate(-1.5, -40, 1.5, 4, 0.02, '#c8b48a', { tex: 'earth', texSize: 1 })];
    // a fairy-tale talking bin figure: fat painted body, round head with an open mouth, a red cap
    S.push(...lathe(0, 2, 0, [[0.7, 0], [0.9, 0.6], [0.95, 1.4], [0.7, 2.0]], 20, '#2a6a3a', { gloss: 0.5 }), ...sphere([0, 2, 2.55], 0.62, '#e8b896', { gloss: 0.4 }, 16));
    S.push(...ellipsoid([0, 1.42, 2.35], [0.26, 0.05, 0.2], 12, 5, '#1a0a0a', {}), ...cyl([0, 2, 3.0], [0, 2, 3.5], 0.55, 16, '#c8302a', { r1: 0.45, gloss: 0.4 }));
    for (const s of [-1, 1]) S.push(...sphere([s * 0.2, 1.46, 2.75], 0.09, '#ffffff', { gloss: 1 }, 8), ...sphere([s * 0.2, 1.39, 2.75], 0.045, '#1a1a1e', {}, 6));
    trees(S, 60, 7, [-40, 40, 6, 80], 12, 'summer'); for (let i = 0; i < 14; i++) S.push(pshrub(-6 + i, 4 + (i % 3), 1.6, i));
    return { solids: S, ground: G }; } });
