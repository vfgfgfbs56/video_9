// picsreal.mjs — photographic 3D renders for the insert pictures and props of "¿Quién robó Disneyland?"
//   photo3d (render a 3D mini scene once into a cached canvas, slow push-in, photographic finish: grade, bloom, vignette, grain),
//   matterhorn (ridged rock pyramid with snow, alpine meadow, pines), castles (California 23 m vs Tokyo 51 m), lakes (Finland
//   from the air), shipNight (3:00 AM: the freighter, the castle hanging from the lasso), crowd1955 (sepia opening-day photo),
//   cart3d (the detective golf cart, real 3D, wheels turning), finish (a premium photo finish for the painted pictures).
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as D from './dl3d.mjs';
import * as H from './heist.mjs';
import { ptree, pshrub } from './sets3d.mjs';
import { volCloud } from '../engine/sky.mjs';
import { createCanvas } from '@napi-rs/canvas';
const { face, box, cbox, cyl, lathe, sphere, rng, TAU } = M;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };
export const fbm = (x, y, o = 5) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };

/** photographic finish over a w×h rect centred at 0,0 (grade is applied by the caller) */
export function finish(ctx, w, h, o = {}) { ctx.save();
  // vignette
  ctx.fillStyle = rad(ctx, 0, 0, Math.min(w, h) * 0.35, Math.hypot(w, h) * 0.62, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${o.vig ?? 0.38})`]]); ctx.fillRect(-w / 2, -h / 2, w, h);
  // soft light leak from the top-left + glass sheen
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rad(ctx, -w * 0.4, -h * 0.5, 0, w * 0.8, [[0, 'rgba(255,236,200,0.55)'], [1, 'rgba(255,236,200,0)']]); ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w * 0.1, h * 0.2, [[0, 'rgba(255,255,255,0.14)'], [0.45, 'rgba(255,255,255,0.03)'], [0.46, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(-w / 2, -h / 2, w, h);
  // grain
  const r = rng(o.seed ?? 5); ctx.globalAlpha = o.grain ?? 0.07; for (let i = 0; i < w * h / 160; i++) { ctx.fillStyle = r() < 0.5 ? '#000' : '#fff'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 1.2, 1.2); }
  ctx.restore(); }

const CACHE = new Map();
/** spec: { cam: {pos, yaw, pitch, f (for a 1000-px-wide canvas)}, env, sky(g, W, H), build() → {solids, ground, lights}, after(g, cam, W, H, world), filter, post } */
export function photo3d(key, spec) { return (ctx, t, w, h) => { const S = 2.4, id = `${key}:${w}x${h}`; let c = CACHE.get(id);
  if (!c) { const W = Math.round(w * S), Hh = Math.round(h * S); const raw = createCanvas(W, Hh), g = raw.getContext('2d');
    spec.sky?.(g, W, Hh); const cam = M.camera({ ...spec.cam, f: spec.cam.f * W / 1000, cx: W / 2, cy: Hh * (spec.cam.cyK ?? 0.5) });
    const Wd = spec.build(); const env = { ...spec.env, lights: Wd.lights ?? [] }; M.render(g, cam, Wd.solids, { env, ground: Wd.ground, shadowBlur: 1.5 * S }); spec.after?.(g, cam, W, Hh, Wd);
    c = createCanvas(W, Hh); const g2 = c.getContext('2d'); g2.filter = spec.filter ?? 'contrast(1.08) saturate(1.08)'; g2.drawImage(raw, 0, 0); g2.filter = 'none';
    // bloom
    g2.save(); g2.globalCompositeOperation = 'screen'; g2.globalAlpha = spec.bloom ?? 0.22; g2.filter = `blur(${Math.round(W / 90)}px) brightness(1.1)`; g2.drawImage(raw, 0, 0); g2.restore();
    g2.save(); g2.translate(W / 2, Hh / 2); spec.post?.(g2, W, Hh, cam); finish(g2, W, Hh, spec.fin ?? {}); g2.restore(); CACHE.set(id, c); }
  const z = 1.0 + 0.035 * clamp(t / 7); ctx.drawImage(c, -w / 2 * z, -h / 2 * z, w * z, h * z); }; }

const skyGrad = (stops) => (g, W, H) => { g.fillStyle = lin(g, 0, 0, 0, H, stops); g.fillRect(0, 0, W, H); };
const clouds = (g, W, H, list) => { g.save(); g.scale(W / 1920, W / 1920); for (const [x, y, w, sd] of list) volCloud(g, x, y, w, sd, 'day'); g.restore(); };
const pill = (g, x, y, s, txt, bg = 'rgba(16,24,48,0.78)') => { g.save(); g.font = `900 ${s}px Nunito`; const w = g.measureText(txt).width + s * 1.2; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - s * 0.8, w, s * 1.6, s * 0.8); g.fill();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + s * 0.04); g.restore(); };

// ------------------------------------------------------------------ height-field terrain
export function terrain(x0, x1, y0, y1, nx, ny, hf, colf, m = {}) { const F = []; const P = (i, j) => { const x = lerp(x0, x1, i / nx), y = lerp(y0, y1, j / ny); return [x, y, hf(x, y)]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    for (const T of [[a, b, c], [a, c, d]]) { const n = M.norm(M.cross(M.sub(T[1], T[0]), M.sub(T[2], T[0]))); const cen = T.reduce((s, p) => M.add(s, M.mul(p, 1 / 3)), [0, 0, 0]); const [col, mm] = colf(cen, n);
      F.push(face(T, col, { ao: false, noSeam: false, ...m, ...mm })); } }
  return F; }

// ------------------------------------------------------------------ MATTERHORN (Zermatt side, a clear morning)
export const matterhorn = photo3d('matterhorn', { cam: { pos: [-30, -760, 50], pitch: 0.22, yaw: 0.02, f: 980, cyK: 0.62 }, env: { ...M.ENV.day, sun: M.norm([-0.7, -0.3, 0.5]), fogD: [350, 1600], fogMax: 0.3, fog: '#c8d8ec' },
  sky: (g, W, H) => { skyGrad([[0, '#1f58b0'], [0.6, '#6ea6da'], [1, '#d8e6f2']])(g, W, H); clouds(g, W, H, [[250, 640, 520, 2], [1650, 560, 600, 3]]); },
  build: () => { const Hm = 400, R = 250; const pyr = (x, y, cx, cy, h, r) => { const X = x - cx, Y = y - cy, xr = (X + Y) / Math.SQRT2, yr = (Y - X) / Math.SQRT2; return h * clamp(1 - Math.max(Math.abs(xr), Math.abs(yr) * 1.15) / r); };
    const hf = (x, y) => { const lean = clamp((400 - y) / 600) * 0; const p1 = pyr(x + 0.0, y, -20, 0, Hm, R) * (1 + 0.1 * clamp(-x / R)), p2 = pyr(x, y, 140, 40, Hm * 0.5, R * 0.75), p3 = pyr(x, y, -190, 60, Hm * 0.32, R * 0.7);
      const peak = Math.max(p1, p2, p3); const rough = (fbm(x * 0.02, y * 0.02 + 5, 5) - 0.5) * 50 + (fbm(x * 0.08, y * 0.08, 3) - 0.5) * 16; const base = 26 * fbm(x * 0.004 + 3, y * 0.004, 4);
      return peak > 2 ? base + peak + rough * clamp(peak / 60) : base; };
    const colf = (c, n) => { const z = c[2], nz = fbm(c[0] * 0.035, c[1] * 0.035 + c[2] * 0.015, 3); if (z < 34) return [z < 22 ? '#4f8a34' : '#6e8a4a', { tex: 'grass', texSize: 6 }];
      const snow = (z > 60 && n[2] > 0.52 + (nz - 0.5) * 0.5) || (z > 60 && z < 150 && n[2] > 0.38 && nz > 0.45) || (z > 330 && n[2] > 0.3);
      if (snow) return [n[2] > 0.78 ? '#f6f8fc' : '#dde5f0', { gloss: 0.35 }]; const k = fbm(c[0] * 0.06, c[2] * 0.09, 3); return [k > 0.56 ? '#8a7f74' : k > 0.44 ? '#6c6258' : '#4e463f', { tex: 'rock', texSize: 7 }]; };
    const S = terrain(-560, 560, -400, 420, 110, 84, hf, colf); const ground = [face([[-3000, -900, 18], [3000, -900, 18], [3000, 600, 18], [-3000, 600, 18]], '#4f8a34', { tex: 'grass', texSize: 8 })];
    const r = rng(4); for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 520, y = -480 + r() * 170; S.push(ptree(x, y, 16 + r() * 16, i, 'pine')); }
    return { solids: S, ground }; },
  post: (g, W, H) => { g.fillStyle = lin(g, 0, -H / 2, 0, H / 2, [[0.6, 'rgba(255,255,255,0)'], [1, 'rgba(210,225,240,0.16)']]); g.fillRect(-W / 2, -H / 2, W, H); } });

// ------------------------------------------------------------------ the two castles (California 23 m · Tokyo 51 m)
function recolor(F, map) { return F.map(f => { const k = M.hex(f.c).join(','); return map[k] ? { ...f, c: M.hex(map[k]) } : f; }); }
export const castles = photo3d('castles', { cam: { pos: [0, -150, 26], pitch: 0.03, f: 1050, cyK: 0.58 }, env: { ...M.ENV.day, fogD: [200, 1400], fogMax: 0.3 },
  sky: (g, W, H) => { skyGrad([[0, '#3a7ccc'], [0.6, '#9cc4e6'], [1, '#e6eef4']])(g, W, H); clouds(g, W, H, [[400, 300, 500, 1], [1500, 250, 560, 2]]); },
  build: () => { const S = [], G = [face([[-3000, -400, 0], [3000, -400, 0], [3000, 3000, 0], [-3000, 3000, 0]], '#5a8a3a', { tex: 'grass', texSize: 4 })];
    G.push(D.plane(-70, -60, -46, 60, 0.02, '#d8c8a8', { tex: 'paving' }), D.plane(46, -60, 70, 60, 0.02, '#d8c8a8', { tex: 'paving' }));
    S.push(...M.translate(D.castle(0, 0), [-58, 30, 0]));
    const ws = { [M.hex(D.PAL.wall).join(',')]: '#f6f6f8', [M.hex(D.PAL.pink).join(',')]: '#eef0f6', [M.hex(D.PAL.wallD).join(',')]: '#dfe2ea', [M.hex(D.PAL.roof).join(',')]: '#2f5fd0' };
    S.push(...M.scale(M.translate(recolor(D.castle(0, 0), ws), [58 / 2.2, 60 / 2.2, 0]), 2.2, [0, 0, 0]));
    const r = rng(9); for (let i = 0; i < 26; i++) S.push(ptree(-150 + r() * 300, 90 + r() * 60, 10 + r() * 8, i, 'summer')); for (let i = 0; i < 20; i++) S.push(pshrub(-110 + i * 11, -20 + r() * 4, 2.4, i, 'bush'));
    return { solids: S, ground: G }; },
  after: (g, cam, W, H) => { const a = cam.proj([-58, -20, 0]), b = cam.proj([58, -20, 0]); pill(g, W * 0.27, H * 0.9, W * 0.032, 'CALIFORNIA · 23 M'); pill(g, W * 0.73, H * 0.9, W * 0.032, 'TOKIO · 51 M'); } });

// ------------------------------------------------------------------ FINLAND from the air (forest and lakes to the horizon)
export const lakes = photo3d('lakes', { cam: { pos: [0, -900, 520], pitch: -0.5, f: 820, cyK: 0.42 }, env: { ...M.ENV.day, sun: M.norm([-0.5, 0.3, 0.6]), fogD: [900, 4200], fogMax: 0.4, fog: '#a8bcd4' }, filter: 'contrast(1.18) saturate(1.2)',
  sky: skyGrad([[0, '#6a98cc'], [1, '#dfe8f0']]),
  build: () => { const G = [face([[-6000, -1200, 0], [6000, -1200, 0], [6000, 9000, 0], [-6000, 9000, 0]], '#1f3a1c', { tex: 'grass', texSize: 22, amb: 0.8 })], r = rng(31);
    for (let i = 0; i < 170; i++) { const cx = (r() - 0.5) * 4200, cy = -700 + r() * 5200, R = 16 + Math.pow(r(), 2.6) * 220, n = 22, ph = r() * 9; const pts = [];
      for (let k = 0; k < n; k++) { const a = k / n * TAU; const rr = R * (0.55 + 0.6 * fbm(Math.cos(a) * 1.3 + ph, Math.sin(a) * 1.3 + i, 3)); pts.push([cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr, 0.3]); }
      G.push(face(pts, '#2c4c72', { sky: 0.75, gloss: 1, tex: 'water', texSize: 10, ao: false }));
      if (R > 120) { const ip = []; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ip.push([cx + R * 0.2 + Math.cos(a) * R * 0.18, cy + Math.sin(a) * R * 0.12, 0.6]); } G.push(face(ip, '#2a4626', { ao: false })); } }
    for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 3000, y = -650 + r() * 2500; G.push(face([[x, y, 0.2], [x + 60 + r() * 90, y, 0.2], [x + 60 + r() * 90, y + 40 + r() * 70, 0.2], [x, y + 40 + r() * 70, 0.2]], r() < 0.5 ? '#4a6a2e' : '#3a5a2a', { ao: false })); }
    return { solids: [], ground: G }; },
  post: (g, W, H) => { const r = rng(5); g.save(); g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * W, y = (r() - 0.6) * H * 0.7; g.fillStyle = rad(g, x, y, 0, W * 0.16, [[0, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(x - W * 0.2, y - W * 0.2, W * 0.4, W * 0.4); } g.restore();
    pill(g, 0, H * 0.4, W * 0.04, '≈ 188.000 LAGOS'); } });

// ------------------------------------------------------------------ 3:00 AM — the freighter and the castle hanging from the lasso
export const shipNight = photo3d('shipNight', { cam: { pos: [-20, 90, 34], pitch: 0.1, yaw: -0.08, f: 900, cyK: 0.58 }, env: { ...M.ENV.night, fogD: [300, 2500], fogMax: 0.5, fog: '#141a3a' },
  sky: (g, W, H) => { skyGrad([[0, '#03061a'], [0.6, '#141c48'], [1, '#2a2a5a']])(g, W, H); const r = rng(7); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H * 0.6, 1.5 + r() * 1.5, 1.5 + r() * 1.5); }
    const mx = W * 0.82, my = H * 0.16; g.fillStyle = rad(g, mx, my, 0, W * 0.12, [[0, 'rgba(255,248,220,0.5)'], [1, 'rgba(255,248,220,0)']]); g.fillRect(0, 0, W, H); g.fillStyle = '#f4efd8'; g.beginPath(); g.arc(mx, my, W * 0.028, 0, TAU); g.fill(); },
  build: () => { const G = [face([[-6000, -400, 0], [6000, -400, 0], [6000, 9000, 0], [-6000, 9000, 0]], '#0e1a36', { sky: 0.7, gloss: 1, tex: 'water', texSize: 6 })];
    const sx = 30, sy = 420; const S = [...M.scale(D.ship(sx, sy, { len: 260 }), 1.0, [sx, sy, 0])]; const tip = D.shipCraneTip(sx, sy, { len: 260 });
    const cpos = [-60, 320, 58]; const castleF = M.translate(M.rotX(M.scale(D.castle(0, 0, { night: true }), 1.3, [0, 0, 0]), 0.22, [0, 0, 0]), cpos);
    const rb = M.translate(M.rotX(M.scale(M.translate(H.rootBall(), [0, -175, 0]), 0.93, [0, 0, 0]), 0.22, [0, 0, 0]), cpos); S.push(...castleF, ...rb);
    let prev = tip; for (let i = 1; i <= 24; i++) { const u = i / 24, p = [lerp(tip[0], cpos[0] + 4, u), lerp(tip[1], cpos[1], u), lerp(tip[2], cpos[2] + 22, u) + Math.sin(u * Math.PI) * 6]; S.push(...MD.beam(prev, p, 1.2, 1.2, i % 2 ? '#e2c48a' : '#b8925a', { emit: 0.6 })); prev = p; }
    for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; S.push(...MD.beam([cpos[0] + Math.cos(a) * 13, cpos[1] + Math.sin(a) * 9, cpos[2] + 22], [cpos[0] + Math.cos(a + TAU / 28) * 13, cpos[1] + Math.sin(a + TAU / 28) * 9, cpos[2] + 22], 1.1, 1.1, k % 2 ? '#e2c48a' : '#b8925a', { emit: 0.6 })); }
    return { solids: S, ground: G, lights: [{ p: [sx - 100, sy - 20, 40], col: [1, 0.85, 0.6], I: 1.2, r: 120 }, { p: [cpos[0], cpos[1] - 20, cpos[2]], col: [0.7, 0.75, 1], I: 0.6, r: 60 }] }; },
  after: (g, cam, W, H) => { const m = [W * 0.82, H * 0.62]; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const y = H * 0.6 + i * H * 0.01, w = W * (0.02 + i * 0.0015); g.fillStyle = `rgba(255,240,200,${0.18 * (1 - i / 40)})`; g.fillRect(m[0] - w / 2 + Math.sin(i * 2.3) * W * 0.01, y, w, H * 0.004); } g.restore(); },
  bloom: 0.35, post: (g, W, H) => pill(g, W * 0.34, -H * 0.4, W * 0.045, '3:00 AM', 'rgba(200,40,50,0.85)') });

// ------------------------------------------------------------------ 17 July 1955: the opening-day crowd (sepia press photo)
function crowd55World() { const S = [], G = [face([[-3000, -100, 0], [3000, -100, 0], [3000, 3000, 0], [-3000, 3000, 0]], '#c8c0b0', { tex: 'asphalt', texSize: 3 })], r = rng(55);
  S.push(...M.translate(D.castle(0, 0), [0, 150, 0])); S.push(...D.shops(-60, 60, 4, { seed: 3 }), ...D.shops(14, 60, 4, { seed: 8 }));
  const ppl = []; for (let i = 0; i < 520; i++) { const y = 6 + Math.pow(r(), 0.85) * 52, x = (r() - 0.5) * (8 + y * 1.3); const P = H.makePerson(x, y, 900 + i, { facing: r() < 0.7 ? -1 : 1, walk: false, balloon: r() < 0.04 ? '#ffffff' : null }); P.hat = r() < 0.55 ? 'sun' : P.hat; P.hatC = '#e8e0d0'; ppl.push(P); }
  for (const P of ppl) S.push(M.sprite([P.x, P.y, 0], (ctx, sx, sy, k) => H.drawPerson(ctx, sx, sy, k, P, 0.3 + P.seed * 0.01, P.seed % 6 === 0 ? 'cheer' : 'stand', { night: false }), { bias: 0.4 }));
  return { solids: S, ground: G }; }
const crowd55Pic = photo3d('crowd55', { cam: { pos: [0, -4, 4.2], pitch: 0.05, f: 760, cyK: 0.55 }, env: { ...M.ENV.day, fogD: [80, 600], fogMax: 0.45, fog: '#f0e8d8' },
  sky: skyGrad([[0, '#d8d4c8'], [1, '#f4efe4']]), build: crowd55World, filter: 'sepia(0.85) contrast(1.12) brightness(1.02)', bloom: 0.3, fin: { vig: 0.55, grain: 0.13 } });
/** the 1955 photo; o.date draws the date strip; live dust/scratches on top */
export function photo55(ctx, t, w, h, o = {}) { crowd55Pic(ctx, t, w, h); const g = rng(Math.floor(t * 12)); ctx.save(); ctx.globalAlpha = 0.12; for (let i = 0; i < 160; i++) { ctx.fillStyle = g() < 0.5 ? '#000' : '#fff'; ctx.fillRect((g() - 0.5) * w, (g() - 0.5) * h, 2, 2); } ctx.restore();
  ctx.strokeStyle = 'rgba(255,250,235,.22)'; ctx.lineWidth = 1.2; for (let k = 0; k < 2; k++) { const x = (rng(k + Math.floor(t * 3))() - 0.5) * w; ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x + 5, h / 2); ctx.stroke(); }
  if (o.date !== false) { ctx.fillStyle = 'rgba(30,22,12,0.6)'; ctx.fillRect(-w / 2, h / 2 - 44, w, 44); ctx.font = '900 26px Nunito'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4ead0'; ctx.fillText('17 DE JULIO DE 1955', 0, h / 2 - 21); } }

// ------------------------------------------------------------------ the detective golf cart in 3D
function cartModel(spin) { const F = [], W = '#f4f6fa';
  const ext = (prof, y0, y1, col, m) => { const e = MD.extrude(prof, y0, y1, col, { m }); return [...e.faces, e.side0, e.side1]; };
  const bez = (p0, p1, p2, n) => [...Array(n)].map((_, i) => { const u = (i + 1) / n; return [(1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]]; });
  const prof = [[-1.22, 0.3], [1.0, 0.3], ...bez([1.0, 0.3], [1.36, 0.32], [1.34, 0.66], 6), ...bez([1.34, 0.66], [1.3, 0.9], [0.95, 0.92], 5), [0.64, 0.95], [0.5, 0.68], [-0.5, 0.64], ...bez([-0.5, 0.64], [-0.62, 1.0], [-0.9, 1.02], 4), [-1.18, 1.0], ...bez([-1.18, 1.0], [-1.32, 0.95], [-1.3, 0.6], 4)];
  F.push(...ext(prof, -0.6, 0.6, W, { gloss: 0.95 }));
  F.push(...box(-1.26, -0.615, 0.46, 1.3, -0.6, 0.5, '#c8ccd6', { gloss: 1, noShadow: true }), ...box(-1.26, 0.6, 0.46, 1.3, 0.615, 0.5, '#c8ccd6', { gloss: 1, noShadow: true }));
  F.push(...ext([[-0.98, 0.64], [-0.22, 0.64], [-0.2, 0.8], [-0.95, 0.82]], -0.55, 0.55, '#2a2c34', { gloss: 0.5 }), ...ext([[-1.02, 0.8], [-0.88, 0.8], [-0.82, 1.42], [-0.98, 1.42]], -0.55, 0.55, '#2a2c34', { gloss: 0.5 }));
  for (const [x, y] of [[-1.05, -0.56], [-1.05, 0.56], [0.6, -0.56], [0.6, 0.56]]) F.push(...cyl([x, y, x > 0 ? 0.95 : 0.98], [x, y, 2.0], 0.035, 8, '#d8dce4', { gloss: 1 }));
  for (let k = 0; k < 9; k++) { const x0 = -1.22 + k * 0.29; F.push(...box(x0, -0.72, 2.0, x0 + 0.29, 0.72, 2.1, k % 2 ? '#e2323c' : '#ffffff', { gloss: 0.3 })); for (const sy of [-0.73, 0.73]) F.push(face([[x0, sy, 2.0], [x0 + 0.29, sy, 2.0], [x0 + 0.145, sy, 1.88]], k % 2 ? '#e2323c' : '#ffffff', { two: true, noShadow: true })); }
  F.push(face([[0.62, -0.56, 0.96], [0.62, 0.56, 0.96], [0.6, 0.56, 1.98], [0.6, -0.56, 1.98]], '#bcd4ec', { alpha: 0.28, sky: 0.8, gloss: 1, two: true, noShadow: true }));
  F.push(...MD.beam([0.62, 0, 0.66], [0.38, 0, 1.18], 0.05, 0.05, '#2a2a30')); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = (k + 1) / 20 * TAU, c = [0.36, 0, 1.2]; const P = an => [c[0] + Math.sin(an) * 0.07, c[1] + Math.cos(an) * 0.22, c[2] + Math.sin(an) * 0.2]; F.push(...MD.beam(P(a), P(b), 0.05, 0.05, '#1e1e24', { gloss: 0.5 })); }
  F.push(...sphere([1.3, -0.42, 0.68], 0.085, '#fff4c8', { emit: 1.5, noShadow: true }, 10), ...sphere([1.3, 0.42, 0.68], 0.085, '#fff4c8', { emit: 1.5, noShadow: true }, 10));
  const dec = face([[-1.05, -0.605, 0.55], [-0.15, -0.605, 0.55], [-0.15, -0.605, 0.72], [-1.05, -0.605, 0.72]], '#2a5ac8', { noShadow: true }); dec.paint = MD.textPaint('DETECTIVE', 0.9, 0.17, { size: 0.72 }); F.push(dec);
  for (const [x, y] of [[-0.8, -0.6], [-0.8, 0.6], [0.84, -0.6], [0.84, 0.6]]) { const s = y < 0 ? -1 : 1; F.push(...cyl([x, y - s * 0.12, 0.3], [x, y + s * 0.12, 0.3], 0.3, 22, '#16161a', { gloss: 0.25 }), ...cyl([x, y + s * 0.121, 0.3], [x, y + s * 0.126, 0.3], 0.19, 18, '#d8dce4', { gloss: 1 }));
    for (let k = 0; k < 6; k++) { const a = spin + k / 6 * TAU; F.push(...MD.beam([x, y + s * 0.13, 0.3], [x + Math.cos(a) * 0.17, y + s * 0.13, 0.3 + Math.sin(a) * 0.17], 0.035, 0.012, '#7a808a', { gloss: 1 })); } }
  return F; }
const CART_CAM = { pos: [2.6, -7.6, 1.5], pitch: -0.02, yaw: -0.33, f: 2300 };
let CC = null;
/** draw the 3D cart with its contact point at (0, 0), ~380 px long; o.flip mirrors it */
export function cart3d(ctx, t, o = {}) { const S = 2, W = 560 * S, Hh = 420 * S; if (!CC) CC = createCanvas(W, Hh); const g = CC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, Hh);
  const cam = M.camera({ ...CART_CAM, f: CART_CAM.f * S / 2, cx: W / 2, cy: Hh * 0.55 }); const env = { ...(o.night ? { ...M.ENV.night, sky: [0.42, 0.45, 0.62], sunCol: [0.55, 0.6, 0.85] } : M.ENV.day), fogMax: 0 };
  let CF = cartModel(o.spin ?? 0); if (o.part === 'front') CF = CF.filter(f => { const n = f.p.length; let x = 0, y = 0, z = 0; for (const q of f.p) { x += q[0]; y += q[1]; z += q[2]; } x /= n; y /= n; z /= n;
    return y < -0.58 || (y < -0.5 && z > 0.9 && z < 2.0) || (x > 0.2 && x < 0.75 && z > 0.6 && z < 1.99); });
  M.render(g, cam, CF, { env, shadowBlur: o.part === 'front' ? 0 : 3 }); const P = cam.proj([0.02, 0, 0]);
  ctx.save(); if (o.flip) ctx.scale(-1, 1); if (o.part !== 'front') { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 210, 16, 0, 0, TAU); ctx.fill(); } ctx.drawImage(CC, -P[0] / S, -P[1] / S, W / S, Hh / S); ctx.restore(); }
