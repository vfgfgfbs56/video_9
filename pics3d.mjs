// pics3d.mjs — the picture cards rendered in real 3D (m3d): Place de la Concorde, the 1938 falling slabs, the 31-day
// construction, the same-scale comparison with the Washington Monument, the river barges, Itaipú, the Christmas-tree
// Obelisco, the 3 AM truck, the thermos close-up. Each returns a Pic painter (ctx, t, w, h) centred on (0, 0).
import { createCanvas } from '@napi-rs/canvas';
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as DRAW from '../engine/draw.mjs';
const { face, box, cbox, cyl, lathe, frustum, pyramid, rng, TAU } = M;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };

/** generic 3D card. o: { sky: [[stop, col]...], cam: { pos, yaw, pitch, f, cy (0..1 of h) }, env, ground(), statics(), dyn(t), after(ctx, t, cam, w, h), R } */
export function scenePic(o) {
  const R = o.R ?? 2.4; const cache = new Map();
  return (ctx, t, w, h) => {
    const cam = lookCam(o.cam, w, h);
    const env = { ...M.ENV[o.env ?? 'day'], ...(o.envOver ?? {}) };
    const key = w + 'x' + h; let img = cache.get(key);
    if (!img) { img = createCanvas(Math.ceil(w * R), Math.ceil(h * R)); const g = img.getContext('2d'); g.scale(R, R);
      const gr = g.createLinearGradient(0, 0, 0, h); for (const [s, c] of o.sky) gr.addColorStop(s, c); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      o.backdrop?.(g, w, h, cam); M.render(g, cam, o.statics ? o.statics() : [], { env, ground: o.ground ? o.ground() : null, shadowBlur: 1.5 }); o.afterStatic?.(g, w, h, cam); cache.set(key, img); }
    ctx.save(); ctx.translate(-w / 2, -h / 2); ctx.drawImage(img, 0, 0, w, h);
    if (o.dyn) M.render(ctx, cam, o.dyn(t), { env, shadowBlur: 0, shadows: o.dynShadows ?? false });
    o.after?.(ctx, t, cam, w, h); ctx.restore();
  };
}
/** camera from { pos, at, f (× card width), cy (0..1) } — aims at the target 'at' */
export function lookCam(c, w, h) { let yaw = c.yaw ?? 0, pitch = c.pitch ?? 0;
  if (c.at) { const dx = c.at[0] - c.pos[0], dy = c.at[1] - c.pos[1], dz = c.at[2] - c.pos[2]; yaw = Math.atan2(dx, dy); pitch = c.level ? 0 : Math.atan2(dz, Math.hypot(dx, dy)); }
  return M.camera({ pos: c.pos, yaw, pitch, f: (c.f ?? 1) * w, cx: w / 2, cy: h * (c.cy ?? 0.5) }); }
const plane = (x0, y0, x1, y1, z, col, m = {}) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, { ao: false, ...m });
const label = (K, ctx, s, x, y, size, col = '#16264f') => K.text(ctx, s, x, y, { size, color: col, ow: 0, shadow: 0 });

// ------------------------------------------------------------------ other monuments
/** the Luxor obelisk (pink granite, 23 m, gold pyramidion) on its tall pedestal */
export function luxor(x, y) { const F = [];
  F.push(...cbox(x, y, 0, 5.2, 5.2, 0.6, '#cfc6b6'), ...cbox(x, y, 0.6, 4.2, 4.2, 4.8, '#b8a890', { gloss: 0.3 }), ...cbox(x, y, 5.4, 4.6, 4.6, 0.5, '#cfc6b6'));
  F.push(...frustum(x, y, 5.9, 26.4, 2.5, 2.5, 1.6, 1.6, '#c89a86', { cap: false, gloss: 0.25, grad: [0.85, 1.05], ao: false }));
  F.push(...pyramid(x, y, 26.4, 1.6, 1.6, 2.4, '#e8b83a', { gloss: 1 }));
  return F; }
/** a two-tier fountain basin (Concorde) */
export function fountain(x, y, s = 1) { return [...lathe(x, y, 0, [[7 * s, 0], [7 * s, 0.7 * s], [6.6 * s, 0.7 * s]], 28, '#cfc6b6', { cap: false }), face([...Array(28)].map((_, i) => [x + Math.cos(i / 28 * TAU) * 6.6 * s, y + Math.sin(i / 28 * TAU) * 6.6 * s, 0.6 * s]), '#6a9ac8', { sky: 0.6, gloss: 1, ao: false }),
  ...lathe(x, y, 0.6 * s, [[0.8 * s, 0], [0.5 * s, 2.4 * s], [2.6 * s, 2.8 * s], [2.6 * s, 3.1 * s], [0.4 * s, 3.2 * s], [0.3 * s, 5 * s], [1.2 * s, 5.3 * s], [0, 5.6 * s]], 18, '#3a5a4a', { gloss: 0.6 })]; }
/** the Washington Monument (169 m, the stone changes colour at ~46 m) */
export function washingtonM(x, y, o = {}) { const F = [], z1 = 152.2, cut = 46;
  const lo = frustum(x, y, 0.5, cut, 16.8, 16.8, lerp(16.8, 10.5, cut / z1), lerp(16.8, 10.5, cut / z1), '#d9d0bf', { cap: false, grad: [0.85, 1.0], ao: false, tex: 'stone', texSize: 5, texA: 0.4 });
  const hi = frustum(x, y, cut, z1, lerp(16.8, 10.5, cut / z1), lerp(16.8, 10.5, cut / z1), 10.5, 10.5, '#ebe4d6', { cap: false, grad: [0.9, 1.03], ao: false, tex: 'stone', texSize: 5, texA: 0.4 });
  F.push(...lo, ...hi, ...pyramid(x, y, z1, 10.5, 10.5, 17, '#ebe4d6', { ao: false }), ...cbox(x, y, 0, 20, 20, 0.5, '#b8b0a2', { tex: 'stone', texSize: 2 }));
  for (const k of [0, 1, 2, 3]) { const P = (u, z) => { const ww = lerp(16.8, 10.5, z / z1) / 2 + 0.05; return [[x + u * ww, y - ww, z], [x + ww, y + u * ww, z], [x - u * ww, y + ww, z], [x - ww, y - u * ww, z]][k]; };
    hi[k].kids = [face([P(-0.15, 139), P(0.15, 139), P(0.15, 142), P(-0.15, 142)], '#2a3446', { noShadow: true })]; }
  return F; }

export function makePics(K) {
  const OB = (x, y, o) => MD.obelisco(x, y, o);
  // ---------------------------------------------------------------- PARÍS · Place de la Concorde
  const concorde = scenePic({ sky: [[0, '#5d93dc'], [0.7, '#cfe0f2'], [1, '#eef3f8']], env: 'day', cam: { pos: [-4, -78, 2.2], at: [0, 0, 12], f: 0.95 },
    ground: () => [plane(-200, -80, 200, 400, 0, '#c9bfae'), ...[...Array(14)].map((_, i) => plane(-200, -40 + i * 9, 200, -39.7 + i * 9, 0.01, '#b2a894'))],
    statics: () => { const F = [...luxor(0, 0), ...fountain(-26, 6, 1), ...fountain(26, 6, 1)];
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const x = sx * (12 + k * 14), y = -14 + k * 6; F.push(...cyl([x, y, 0], [x, y, 7], 0.25, 10, '#2e3e38', { gloss: 0.6 }), ...cbox(x, y, 7, 1, 1, 0.9, '#c8a040', { gloss: 1 })); }
      for (let i = -3; i <= 3; i++) F.push(...MD.building(i * 34 - 17, 120, i * 34 + 15, 140, 22, { seed: 900 + i, col: '#e4dccb', floor: 4, bay: 3.6 }));
      // the Eiffel tower far away to the right (lattice beams)
      const ex = 330, ey = 1100; const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of legs) { F.push(...MD.beam([ex + a * 24, ey + b * 24, 0], [ex + a * 6, ey + b * 6, 115], 3, 3, '#8a6a4a')); F.push(...MD.beam([ex + a * 6, ey + b * 6, 115], [ex + a * 2, ey + b * 2, 290], 1.6, 1.6, '#8a6a4a')); }
      F.push(...cbox(ex, ey, 57, 36, 36, 3, '#7a5a3a'), ...cbox(ex, ey, 115, 16, 16, 3, '#7a5a3a'), ...cbox(ex, ey, 276, 6, 6, 8, '#7a5a3a'));
      for (let i = 0; i < 4; i++) F.push(...MD.car(-30 + i * 16, -30 + (i % 2) * 5, { dir: i % 2 ? -1 : 1, seed: 70 + i }));
      return F; },
    after: (ctx, t, cam, w, h) => { const r = rng(4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const fx of [-26, 26]) { const P = cam.proj([fx, 6, 5.8]); for (let i = 0; i < 18; i++) { const a = r() * TAU, ph = (t * 1.3 + r()) % 1; ctx.fillStyle = `rgba(220,240,255,${0.5 * (1 - ph)})`; ctx.beginPath(); ctx.arc(P[0] + Math.cos(a) * 18 * ph, P[1] - 14 * Math.sin(ph * Math.PI) + 18 * ph * ph, 1.6, 0, TAU); ctx.fill(); } } ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; K.rr(ctx, w / 2 - 150, h - 46, 300, 34, 17); ctx.fill(); label(K, ctx, 'PLACE DE LA CONCORDE', w / 2, h - 28, 20, '#1a2a6a'); } });

  // ---------------------------------------------------------------- 1938: the slabs (lajas) come off the Obelisco
  const SL = (() => { const r = rng(12); return [...Array(10)].map((_, i) => ({ side: i % 2 ? 1 : -1, z: 14 + r() * 40, t0: (i * 0.37) % 2.6, sp: 0.6 + r() * 0.5, rx: r() * 2 - 1, rz: r() * 2 - 1 })); })();
  const lajas = scenePic({ sky: [[0, '#8fb0d6'], [1, '#e6ecf2']], env: 'day', envOver: { sunCol: [1, 0.93, 0.82] }, cam: { pos: [-14, -112, 2.2], at: [0, 0, 0], level: true, f: 0.75, cy: 0.84 },
    ground: () => [plane(-200, -200, 200, 400, 0, '#9a968e'), ...MD.plaza(0, 0, { rx: 22, ry: 12 }).ground],
    statics: () => [...OB(0, 0, {}), ...[-1, 1].map(s => MD.building(s * 70 - 18, 90, s * 70 + 18, 110, 26, { seed: s + 5, col: '#cdbfa6' })).flat()],
    dyn: t => { const F = []; for (const s of SL) { const u = ((t * 0.55 + s.t0) % 2.6) / 1.6; if (u > 1) continue; const z = s.z * (1 - u * u), x = s.side * (3.4 - 0.025 * s.z + u * 5 * s.sp), y = -2 - u * 3;
      F.push(...M.rotAxis(cbox(x, y, z, 1.6, 0.25, 1.1, '#ddd5c4'), [s.rx, 1, s.rz], u * 6, [x, y, z + 0.5])); } return F; },
    dynShadows: false,
    after: (ctx, t, cam, w, h) => { label(K, ctx, '1938', w - 64, 40, 30); } });

  /** the 31 days: the shaft rises inside its scaffolding */
  const grow = (t0, dur) => { let FULL = null; return scenePic({ sky: [[0, '#5f8fcc'], [0.75, '#e8c8a0'], [1, '#f2d6b0']], env: 'day', envOver: { sun: M.norm([-0.6, -0.5, 0.5]), sunCol: [1, 0.88, 0.7] }, cam: { pos: [-14, -112, 2.2], at: [0, 0, 0], level: true, f: 0.75, cy: 0.84 },
    ground: () => [plane(-200, -200, 200, 400, 0, '#b8a684')],
    statics: () => [...[-1, 1].map(s => MD.building(s * 70 - 18, 90, s * 70 + 18, 110, 26, { seed: s + 9, col: '#cdbfa6' })).flat()],
    dyn: t => { const u = clamp((t - t0) / dur); FULL ??= OB(0, 0, {}); const H = 0.6 + u * 67; const F = FULL.filter(f => Math.min(...f.p.map(p => p[2])) < H).map(f => ({ ...f, p: f.p.map(p => [p[0], p[1], Math.min(p[2], H)]), kids: f.kids?.filter(k => Math.max(...k.p.map(p => p[2])) < H) }));
      if (u < 1) { const S = 5.2; for (let z = 0; z < H + 3; z += 4) for (const [a, b] of [[-1, -1], [1, -1]]) F.push(...MD.beam([a * S, b * S, z], [a * S, b * S, z + 4], 0.25, 0.25, '#8a5a2a'));
        for (let z = 2; z < H + 3; z += 4) F.push(...MD.beam([-S, -S, z], [S, -S, z + 2], 0.18, 0.18, '#7a4a22'), ...MD.beam([-S, -S, z], [S, -S, z], 0.2, 0.2, '#6a4020'));
        F.push(...MD.beam([6, -2, 0], [6, -2, H + 10], 0.5, 0.5, '#d8a020'), ...MD.beam([6, -2, H + 10], [-6, -2, H + 10], 0.4, 0.4, '#d8a020')); }
      return F; },
    after: (ctx, t, cam, w, h) => { const u = clamp((t - t0) / dur); const d = Math.max(1, Math.round(u * 31)); label(K, ctx, `DÍA ${d}`, 96, 40, 36, u >= 1 ? '#e8323c' : '#16264f'); } }); };

  // ---------------------------------------------------------------- the same scale: Buenos Aires 67,5 m vs Washington 169 m
  const sameScale = scenePic({ sky: [[0, '#7fb0e6'], [1, '#e8f0f8']], env: 'day', envOver: { fogD: [300, 3000], fogMax: 0.4 }, cam: { pos: [15, -400, 30], at: [15, 0, 82], f: 1.0 },
    ground: () => [plane(-400, -400, 400, 600, 0, '#9cc078'), plane(-60, -30, 120, 30, 0.01, '#c8c2b4')],
    statics: () => { const F = [...OB(-30, 0, {}), ...washingtonM(60, 0)]; for (let i = 0; i < 12; i++) F.push(...MD.person(-48 + i * 1.6 + (i > 5 ? 90 : 0), -12, { seed: i, scale: 1 })); return F; },
    afterStatic: (g, w, h, cam) => { g.strokeStyle = 'rgba(22,38,79,.18)'; g.lineWidth = 1.5; for (let m = 0; m <= 175; m += 25) { const y = cam.proj([0, 0, m])[1]; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } },
    after: (ctx, t, cam, w, h) => { const a = cam.proj([-30, 0, 72]), b = cam.proj([60, 0, 176]); label(K, ctx, '67,5 M', a[0], a[1] - 4, 30, '#2a6ad8'); label(K, ctx, '169 M', b[0], b[1] - 4, 30, '#e8323c');
      const c = cam.proj([-30, -25, 0]), d = cam.proj([60, -25, 0]); label(K, ctx, 'BUENOS AIRES', c[0], Math.min(h - 20, c[1] + 26), 20); label(K, ctx, 'WASHINGTON', d[0], Math.min(h - 20, d[1] + 26), 20); } });

  // ---------------------------------------------------------------- BARCAZAS: a pusher tug and its barges on the muddy Paraná
  const BX = t => -150 + (t * 2.4) % 60;
  const barge = scenePic({ sky: [[0, '#6fa6df'], [0.7, '#cfe2f2'], [1, '#e8f0f6']], env: 'day', cam: { pos: [-70, -150, 16], at: [-80, 30, 0], f: 1.0 },
    ground: () => [plane(-900, -300, 900, 330, 0, '#8a6c48', { sky: 0.08, gloss: 0.3 }), plane(-900, 330, 900, 1400, 0.4, '#5f7d3e')],
    statics: () => { const F = []; const r = rng(3); for (let i = 0; i < 70; i++) { const x = -500 + i * 15 + r() * 6; F.push(...M.ellipsoid([x, 345 + r() * 20, 7], [8, 6, 7 + r() * 4], 8, 5, r() < 0.5 ? '#3f6a32' : '#4f7a3a')); } return F; },
    dyn: t => { const x0 = BX(t), F = [];
      for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const x = x0 + k * 36, y = 20 + j * 11.2; F.push(...box(x, y, -0.6, x + 35, y + 11, 1.4, '#2e4a6a', { topCol: '#24384e', gloss: 0.3 }));
        F.push(...box(x + 1, y + 0.6, 1.4, x + 34, y + 10.4, 2.4, '#3a5878', { topCol: '#d8b860' })); }
      const tx = x0 + 108; F.push(...box(tx, 20, -0.6, tx + 24, 42.4, 2.2, '#e8e8ea', { topCol: '#c8c8cc' }), ...box(tx + 10, 25, 2.2, tx + 21, 37, 6.5, '#f4f4f6', { topCol: '#d0d0d4' }), ...box(tx + 11, 26, 6.5, tx + 20, 36, 9.5, '#f4f4f6', { topCol: '#c8c8cc' }));
      F.push(...box(tx + 10.9, 24.9, 7.4, tx + 20.1, 25, 9, '#22303e', { sky: 0.6, gloss: 0.9 }), ...cyl([tx + 18, 33, 9.5], [tx + 18, 33, 12.5], 0.5, 8, '#c8302a'), ...cyl([tx + 18, 29, 9.5], [tx + 18, 29, 12.5], 0.5, 8, '#c8302a'));
      return F; },
    after: (ctx, t, cam, w, h) => { const x0 = BX(t); ctx.save(); ctx.strokeStyle = 'rgba(255,250,235,.55)'; ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) { const u = ((t * 0.6 + k / 10) % 1); const P = cam.proj([x0 + 132 + u * 30, 18 - u * 6, 0.05]), Q = cam.proj([x0 + 132 + u * 30, 44 + u * 6, 0.05]); ctx.globalAlpha = 0.6 * (1 - u); ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(Q[0], Q[1]); ctx.stroke(); }
      ctx.globalAlpha = 0.18; for (let k = 0; k < 16; k++) { const y = cam.proj([0, -40 + k * 22, 0])[1]; ctx.beginPath(); for (let x = 0; x <= w; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.05 + t * 2 + k) * 1.4); ctx.stroke(); } ctx.restore(); } });

  // ---------------------------------------------------------------- ITAIPÚ: the dam wall with the spillway in action
  const dam = scenePic({ sky: [[0, '#6aa6e2'], [1, '#dcecfa']], env: 'day', envOver: { fogD: [700, 4000], fogMax: 0.5 }, cam: { pos: [-260, -850, 50], at: [30, 0, 95], f: 0.95 },
    ground: () => [plane(-2000, -2000, 2000, 0, 0, '#2f6276', { sky: 0.25, gloss: 0.5 }), plane(-2000, 30, 2000, 3000, 185, '#5a8eaa', { sky: 0.4 }), plane(-2000, -2000, -420, 3000, 1, '#4f7a3a'), plane(420, -2000, 2000, 3000, 1, '#4f7a3a')],
    statics: () => { const F = [];
      for (let k = 0; k < 14; k++) { const x = -420 + k * 36; F.push(...box(x, 0, 0, x + 34, 30, 196, '#878c95', { topCol: '#767b84' }), ...box(x + 10, -26, 0, x + 24, 0, 150, '#7c818a', { topCol: '#6c717a' })); }
      for (let k = 0; k < 14; k++) F.push(...cyl([-403 + k * 36, -4, 160], [-403 + k * 36, -40, 60], 4.5, 10, '#6a6e76'));
      F.push(...box(-420, -6, 0, 84, 0, 60, '#9a9ea6', { topCol: '#8a8e96' }), ...box(-420, -10, 196, 420, 32, 200, '#b8bcc2'));
      // the spillway: a concrete chute on the right
      F.push(face([[110, 0, 180], [400, 0, 180], [400, -260, 8], [110, -260, 8]], '#a4a8ae'), ...box(100, -260, 0, 110, 0, 186, '#bfc2c8'), ...box(400, -260, 0, 410, 0, 186, '#bfc2c8'), ...box(110, 0, 0, 400, 30, 186, '#c8cacf'));
      F.push(...box(-2000, 40, 0, -420, 600, 190, '#557f3e', { topCol: '#4f7a3a' }), ...box(420, 40, 0, 2000, 600, 190, '#557f3e', { topCol: '#4f7a3a' }));
      return F; },
    after: (ctx, t, cam, w, h) => { ctx.save(); const P = (u, x) => cam.proj([x, -u * 260, 181 - u * 172]);
      for (let j = 0; j < 26; j++) { const x = 115 + j * 11; for (let i = 0; i < 8; i++) { const u0 = ((t * 0.45 + i / 8 + j * 0.037) % 1), u1 = Math.min(1, u0 + 0.09); const a = P(u0, x), b = P(u1, x); ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.4 * u0})`; ctx.lineWidth = 2 + u0 * 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
      const r = rng(2); for (let i = 0; i < 46; i++) { const ph = (t * 0.25 + r()) % 1; const Q = cam.proj([110 + r() * 300, -260 - r() * 80 - ph * 60, 4 + ph * 50]); ctx.globalAlpha = 0.45 * (1 - ph); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(Q[0], Q[1], 5 + ph * 16, 0, TAU); ctx.fill(); }
      ctx.restore(); label(K, ctx, 'ITAIPÚ', w / 2, 40, 36); } });

  // ---------------------------------------------------------------- NAVIDAD: the Obelisco dressed as a lit Christmas tree
  const CONE = (() => { const F = []; const n = 22; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; F.push(face([[Math.cos(a0) * 15, Math.sin(a0) * 15, 0.5], [Math.cos(a1) * 15, Math.sin(a1) * 15, 0.5], [0, 0, 70]], '#1e7a44', { alpha: 0.4, two: false, noShadow: true, emit: 0.25 })); } return F; })();
  const BULBS = (() => { const r = rng(8); return [...Array(150)].map((_, i) => { const z = r() * 66 + 1, rr = 15 * (1 - z / 70) + 0.2, a = r() * TAU; return { p: [Math.cos(a) * rr, Math.sin(a) * rr, z], c: ['#ffd23f', '#ff4a5a', '#4ad0ff', '#ffffff'][i % 4], ph: r() * TAU }; }); })();
  const xmas = scenePic({ sky: [[0, '#081028'], [1, '#26305c']], env: 'night', cam: { pos: [-6, -112, 2.2], at: [0, 0, 0], level: true, f: 0.75, cy: 0.84 },
    ground: () => [plane(-300, -300, 300, 400, 0, '#3a3640'), ...MD.plaza(0, 0, { rx: 22, ry: 12, night: true }).ground],
    statics: () => [...OB(0, 0, { night: true }), ...CONE],
    after: (ctx, t, cam, w, h) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const b of BULBS) { const P = cam.proj(b.p); const v = Math.sin(t * 3 + b.ph) > -0.3; const g = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], v ? 7 : 3); g.addColorStop(0, b.c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(P[0] - 8, P[1] - 8, 16, 16); }
      const S = cam.proj([0, 0, 72]); ctx.translate(S[0], S[1]); ctx.rotate(Math.sin(t) * 0.05); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 5 : 12; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fill(); ctx.restore(); } });

  // ---------------------------------------------------------------- 3 AM: the extra-long truck crossing the empty avenue
  const TX = t => 8 - (t * 4.5) % 70;
  const truckNight = scenePic({ sky: [[0, '#0c1434'], [0.6, '#2a2c5a'], [1, '#3a3050']], env: 'dusk', cam: { pos: [-4, -24, 1.8], at: [-4, 4, 3], f: 0.8 },
    ground: () => [plane(-300, -60, 300, 22, 0, '#26262e', { gloss: 0.4, sky: 0.2 }), ...[...Array(30)].map((_, i) => plane(-150 + i * 10, 7.9, -147 + i * 10, 8.1, 0.01, '#9a9a9a')), plane(-300, 22, 300, 400, 0.15, '#34323a')],
    statics: () => { const F = []; for (let i = -6; i <= 6; i++) F.push(...MD.building(i * 24 - 11, 30, i * 24 + 11, 46, 18 + ((i * 7 + 21) % 3) * 9, { seed: 300 + i, night: true }));
      for (let i = -4; i <= 4; i++) F.push(...MD.streetLamp(i * 22, 21, { night: true, side: -1 })); return F; },
    afterStatic: (g, w, h, cam) => { for (let i = -4; i <= 4; i++) M.glowAt(g, cam, [i * 22, 19.2, 8], 7, '#ffd9a0', 0.6); },
    dyn: t => MD.longTruck(TX(t), 4, { len: 46, night: true, spin: -t * 18 }), dynShadows: false,
    after: (ctx, t, cam) => { const x = TX(t); for (const sd of [-0.85, 0.85]) M.glowAt(ctx, cam, [x - 0.2, 4 + sd, 1.0], 1.1, '#fff2c8', 0.7);
      const a = cam.proj([x - 0.5, 4, 0.02]), b = cam.proj([x - 22, 4, 0.02]); const g = ctx.createLinearGradient(a[0], 0, b[0], 0); g.addColorStop(0, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse((a[0] + b[0]) / 2, a[1], Math.abs(a[0] - b[0]) / 2, 12, 0, 0, TAU); ctx.fill(); } });

  return { concorde, lajas, grow, sameScale, barge, dam, xmas, truckNight };
}

// ---------------------------------------------------------------- a real 3D mate thermos (steel, dented), rendered once as a sprite
const TERMO = new Map();
export function termoSprite(dent = true) { const key = String(dent); if (TERMO.has(key)) return TERMO.get(key);
  const W = 260, H = 700, R = 1; const cv = createCanvas(W, H), g = cv.getContext('2d');
  const cam = M.camera({ pos: [0, -4, 0.17], yaw: 0, pitch: 0, f: 8000, cx: W / 2, cy: H * 0.5 });
  const steel = '#b8c0ca', F = [];
  F.push(...lathe(0, 0, 0, [[0.0, 0], [0.046, 0], [0.05, 0.006], [0.05, 0.04]], 32, '#7a828c', { gloss: 1, sky: 0.7 }));
  F.push(...lathe(0, 0, 0.04, [[0.05, 0], [0.05, 0.19]], 48, steel, { gloss: 1, sky: 0.8 }));
  F.push(...lathe(0, 0, 0.23, [[0.05, 0], [0.048, 0.012], [0.04, 0.03], [0.034, 0.045]], 32, '#9aa2ac', { gloss: 1, sky: 0.7 }));
  F.push(...lathe(0, 0, 0.275, [[0.036, 0], [0.036, 0.03], [0.03, 0.036], [0, 0.038]], 24, '#2a2e36', { gloss: 0.6 }));
  F.push(...lathe(0, 0, 0.255, [[0.0365, 0], [0.0365, 0.008]], 24, '#3a3e48', {}));
  // pico vertedor (pouring spout) on the cap
  F.push(...M.cbox(0.03, -0.006, 0.29, 0.03, 0.02, 0.014, '#2a2e36'));
  const env = { ...M.ENV.day, sun: M.norm([-0.6, -0.7, 0.5]) };
  M.render(g, cam, F.map(f => ({ ...f, m: { ...f.m, ao: false } })), { env, shadows: false });
  // brushed-steel sheen: vertical highlight bands over the rendered body only
  g.globalCompositeOperation = 'source-atop'; const x0 = W / 2 - 0.05 * 2000, x1 = W / 2 + 0.05 * 2000; const gr = g.createLinearGradient(x0, 0, x1, 0);
  for (const [u, c] of [[0, 'rgba(10,14,22,.55)'], [0.12, 'rgba(255,255,255,.15)'], [0.24, 'rgba(255,255,255,.75)'], [0.32, 'rgba(255,255,255,.1)'], [0.62, 'rgba(0,0,0,0)'], [0.8, 'rgba(255,255,255,.28)'], [0.88, 'rgba(10,14,22,.2)'], [1, 'rgba(10,14,22,.6)']]) gr.addColorStop(u, c);
  g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const out = { cv, W, H, px: 8000 / 4 }; TERMO.set(key, out); return out; }

export const PICS = makePics(DRAW);
