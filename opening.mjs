// opening.mjs — the cold open in real 3D (≈ 10.5 s), seen from the sidewalk across the plaza:
//   0–2 s calm night: the floodlit Obelisco, traffic behind it;
//   2–4.4 s the weather turns: storm clouds roll in from both sides, the sky and the city darken, rain starts;
//   4.2 s a sly face opens on the cloud right above the Obelisco and LAUGHS;
//   5.75 s a lightning bolt from that cloud hits the foot of the Obelisco (flash, sparks, the floodlights die);
//   5.9–8.0 s the Obelisco topples sideways — and an extra-long truck that came racing along the road stops right under
//   it: it lands on the trailer (suspension dips, dust); 8.35 s the truck drives off to the left, taking it away.
// Exports the timeline, the cloud-face drawing (reused by L001 and the flashback) and the element builders.
import * as M from './m3d.mjs';
import * as CITY from './city.mjs';
import * as MD from './models3d.mjs';
import { volCloud } from '../engine/sky.mjs';
import { createCanvas } from '@napi-rs/canvas';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const OT = { dark0: 2.0, dark1: 4.4, face: 4.2, laugh0: 4.5, laugh1: 5.6, bolt: 5.75, fall0: 5.95, land: 8.0, truckIn: 4.7, leave: 8.4, end: 10.6 };
const PIVX = CITY.OBX - 3.4, NOSE_REST = -58, LEN = 72, DECK = MD.TRUCK_DECK;

/** storm amount 0..1 */
export const stormOf = (t, T = OT) => sm((t - T.dark0) / (T.dark1 - T.dark0));
/** truck nose x at time t */
export function truckX(t, T = OT) {
  if (t < T.truckIn) return 170;
  if (t < T.land) { const u = (t - T.truckIn) / (T.land - T.truckIn); return lerp(170, NOSE_REST, 1 - Math.pow(1 - u, 2.6)); }
  if (t < T.leave) return NOSE_REST;
  const v = t - T.leave; return NOSE_REST - 9 * v * v - 6 * v;
}
/** fall angle (rad) of the Obelisco */
export function fallOf(t, T = OT) { const u = clamp((t - T.fall0) / (T.land - T.fall0)); const k = 3.0; return (Math.PI / 2 + 0.027) * (Math.exp(k * u) - 1) / (Math.exp(k) - 1); }

let OBF = null, OBN = null;
/** the Obelisco faces at time t (standing → falling → riding on the truck) */
export function obeliscoAt(t, T = OT) {
  OBF ??= MD.obelisco(CITY.OBX, CITY.OBY, { night: true, noPlinth: true, z0: 0.2 });
  if (t < T.fall0) return OBF;
  const th = fallOf(t, T), u = clamp((t - T.fall0) / (T.land - T.fall0));
  let F = M.rotY(OBF, -th, [PIVX, CITY.OBY, 0.2]);
  const dz = lerp(0, DECK - 0.2, sm(u)), dy = lerp(0, CITY.RING - CITY.OBY, sm(u * 1.2));
  let dx = 0, bounce = 0; if (t >= T.land) { dx = truckX(t, T) - NOSE_REST; const v = t - T.land; bounce = -0.3 * Math.exp(-v * 5) * Math.sin(v * 16); }
  return M.translate(F, [dx, dy, dz + bounce]);
}
/** the truck faces at time t */
export function truckAt(t, T = OT, o = {}) {
  const x = truckX(t, T); if (x > 160) return [];
  const v = t - T.land; const bounce = t >= T.land ? -0.22 * Math.exp(-v * 5) * Math.sin(v * 16 + 0.3) : 0;
  let F = MD.longTruck(x, CITY.RING, { len: LEN, night: true, spin: -(170 - x) / 0.5 }); if (bounce) F = M.translate(F, [0, 0, bounce]);
  return F;
}

/** a dark, wind-blown cloud bank across the top of the frame (amount a = 0..1) */
// ---- realistic storm clouds: tileable fbm noise rendered once into a cloud deck (dense dark core, thin bright ragged edges,
// the underside warmed by the city lights), plus a lit copy used where lightning flashes inside the cloud.
function vnoise2(seed, P) { const r = M.rng(seed), g = new Float32Array(P * P).map(() => r()); const f = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = f(x - xi), fy = f(y - yi); const at = (i, j) => g[((j % P + P) % P) * P + ((i % P + P) % P)];
    const A = at(xi, yi), B = at(xi + 1, yi), C = at(xi, yi + 1), D = at(xi + 1, yi + 1); return A + (B - A) * fx + (C - A) * fy + (A - B - C + D) * fx * fy; }; }
function fbm2(seed, oct = 4) { const N = [...Array(oct)].map((_, i) => vnoise2(seed + i * 31, 64)); return (x, y) => { let s = 0, a = 0.5, n = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * N[i](x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }; }
const CLOUDTEX = new Map();
/** shape(u, v) -> base density bias (u,v in 0..1); returns { dark, lit } canvases of size W x H */
function cloudTex(key, W, H, shape, seed) { if (CLOUDTEX.has(key)) return CLOUDTEX.get(key);
  const sc = 0.5, w = Math.round(W * sc), h = Math.round(H * sc); const fb = fbm2(seed), fw = fbm2(seed + 500, 3);
  const mk = lit => { const c = createCanvas(w, h), g = c.getContext('2d'), id = g.createImageData(w, h), D = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h;
      const wx = fw(u * 3, v * 3) * 0.6, n = fb(u * 7 + wx, v * 4.2 + wx * 0.7), d = n + shape(u, v) - 0.5;   // density
      if (d <= 0) continue; const a = Math.min(1, d * 3.2), core = Math.min(1, d * 1.6);
      const n2 = fb(u * 7 + wx + 0.012, v * 4.2 + wx * 0.7 + 0.03); const relief = Math.max(-1, Math.min(1, (n - n2) * 18));   // lit from below/front: bumps facing down are brighter
      let L = 0.42 - core * 0.3 + relief * 0.1 + (1 - a) * 0.22 + v * 0.08; if (lit) L = 0.65 + (1 - core) * 0.3 + relief * 0.12;
      L = Math.max(0.04, Math.min(1, L)); const warm = lit ? 0 : Math.max(0, v - 0.55) * 0.5 * (1 - core * 0.5);
      const i4 = (y * w + x) * 4; D[i4] = 255 * Math.min(1, L * (lit ? 0.92 : 0.86) + warm * 0.28); D[i4 + 1] = 255 * Math.min(1, L * (lit ? 0.94 : 0.88) + warm * 0.16); D[i4 + 2] = 255 * Math.min(1, L * (lit ? 1.0 : 1.02) + warm * 0.06); D[i4 + 3] = 255 * a; }
    g.putImageData(id, 0, 0); return c; };
  const out = { dark: mk(false), lit: mk(true), W, H }; CLOUDTEX.set(key, out); return out; }
const deckShape = (u, v) => { const e = Math.min(u, 1 - u); return deckShape0(u, v) - (e < 0.06 ? (0.06 - e) * 10 : 0); };
const deckShape0 = (u, v) => 0.62 - Math.pow(v, 1.5) * 0.75 + Math.sin(u * 9.4) * 0.04 + Math.sin(u * 23 + 1) * 0.03;
/** the storm deck rolling in over the top of the frame (a = amount 0..1); o.flash 0..1 and o.fx = flash centre x */
export function stormClouds(ctx, t, a, o = {}) {
  if (a <= 0.01) return; const n = 13;
  for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2); const fx = 960 + side * (60 + k * 300); const x = lerp(960 + side * 1500, fx, sm(a * 1.25 - k * 0.05)) + Math.sin(t * 0.5 + i) * 14;
    const y = -40 + (k % 3) * 55 + (i % 3) * 18, w = 640 + (i % 4) * 120;
    ctx.save(); ctx.globalAlpha = clamp(a * 1.6 - k * 0.05); volCloud(ctx, x, y, w, 1 + (i % 6), i % 3 ? 'squall' : 'night'); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a; const g = ctx.createLinearGradient(0, -100, 0, 520); g.addColorStop(0, 'rgb(70,74,104)'); g.addColorStop(0.6, 'rgb(150,154,180)'); g.addColorStop(1, 'rgb(255,255,255)'); ctx.fillStyle = g; ctx.fillRect(-200, -300, 2400, 820); ctx.restore();
}
let FM = null; function flashMask(fx, r) { return { fx, r }; }
function maskedLit(C, x, y, m) { FM ??= createCanvas(1920, 1080); const g = FM.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080);
  g.drawImage(C.lit, x, y, 2600, 640); g.globalCompositeOperation = 'destination-in'; const rg = g.createRadialGradient(m.fx, 160, 0, m.fx, 160, 900); rg.addColorStop(0, 'rgba(0,0,0,0.75)'); rg.addColorStop(0.4, 'rgba(0,0,0,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1920, 1080);
  g.globalCompositeOperation = 'source-over'; return FM; }
/** the cloud mass of the face (same material as the deck) */
function faceMass(ctx, w) { const C = cloudTex('face', 1300, 760, (u, v) => { const dx = (u - 0.5) / 0.5, dy = (v - 0.45) / 0.5; const e = Math.min(u, 1 - u, v, 1 - v); return 0.8 - (dx * dx * 0.75 + dy * dy * 1.3) * 0.62 - (e < 0.12 ? (0.12 - e) * 8 : 0); }, 33);
  ctx.save(); ctx.globalAlpha *= 0.88; ctx.drawImage(C.dark, -w * 0.66, -w * 0.32, w * 1.32, w * 0.77); ctx.restore(); return C; }

/** the thief's cloud: a big storm cloud with a sly face (eyes narrow, wide grin; laugh 0..1 opens the mouth and shakes it).
 *  o: { x, y, w, appear 0..1, laugh 0..1, talk 0..1 (mouth for a spoken line), glow (eyes lit by the inner lightning) } */
export function cloudFace(ctx, t, o = {}) {
  const ap = clamp(o.appear ?? 1), L = clamp(o.laugh ?? 0), tk = clamp(o.talk ?? 0); const sh = L > 0 ? Math.sin(t * 34) * 5 * L : 0;
  const x = o.x ?? 1000, y = (o.y ?? 150) + sh * 0.6, w = o.w ?? 900, s = w / 900;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + L * 0.03 * Math.sin(t * 34), 1 - L * 0.03 * Math.sin(t * 34));
  // one big cumulonimbus mass the face lives in
  for (const [dx, dy, ww, sd, st] of [[-0.36, 0.2, 0.62, 5, 'squall'], [0.36, 0.22, 0.62, 1, 'squall'], [-0.3, 0.06, 0.72, 2, 'squall'], [0.3, 0.08, 0.72, 4, 'squall'], [0, -0.04, 0.95, 3, 'squall'], [-0.06, 0.3, 0.9, 6, 'squall']])
    volCloud(ctx, dx * w, dy * w, ww * w, sd, st);
  if (ap > 0.01) {   // the face is sculpted IN the cloud mass: deep soft cavities, brow ridges and lips made of billows, light from inside
    const ey = 30 * s, ex = 125 * s, open = lerp(0.3, 1, ap), gl = o.glow ? 1 : 0, fl = 0.75 + 0.25 * Math.sin(t * 9.3) * Math.sin(t * 4.1);
    const mo = Math.max(L * (0.55 + 0.45 * Math.abs(Math.sin(t * 17))), Math.min(1, tk * 1.4)) ;
    const soft = (r, fn) => { ctx.save(); ctx.filter = `blur(${Math.max(1, r * s)}px)`; fn(); ctx.restore(); };
    ctx.globalAlpha = ap;
    // 1) cavities: eye sockets and the mouth are deep, soft-edged hollows in the cloud (multiply = shadowed vapour)
    ctx.save();
    for (const sd of [-1, 1]) soft(16, () => { const g = ctx.createRadialGradient(sd * ex, ey + 6 * s, 4 * s, sd * ex, ey + 6 * s, 95 * s); g.addColorStop(0, 'rgba(8,9,20,.97)'); g.addColorStop(0.5, 'rgba(16,18,34,.85)'); g.addColorStop(1, 'rgba(30,32,52,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sd * ex, ey + 6 * s, 98 * s, 64 * s * (0.7 + 0.3 * open), sd * 0.15, 0, Math.PI * 2); ctx.fill(); });
    const my = 150 * s, mw = 190 * s, mh = (40 + 120 * mo) * s;
    soft(12, () => { const g = ctx.createRadialGradient(10 * s, my, 6 * s, 10 * s, my, mw * 1.1); g.addColorStop(0, 'rgba(6,6,16,.98)'); g.addColorStop(0.55, 'rgba(14,14,30,.92)'); g.addColorStop(1, 'rgba(30,32,52,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-mw, my - 22 * s); ctx.bezierCurveTo(-mw * 0.5, my + mh * 1.25, mw * 0.6, my + mh * 1.25, mw * 1.05, my - 32 * s); ctx.bezierCurveTo(mw * 0.4, my + 6 * s, -mw * 0.4, my + 10 * s, -mw, my - 22 * s); ctx.fill(); });
    // the sly grin crease (always there, the mouth opens below it)
    soft(5, () => { ctx.strokeStyle = 'rgba(8,8,20,.92)'; ctx.lineWidth = 16 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-mw * 0.95, my - 30 * s); ctx.quadraticCurveTo(0, my + 40 * s + mh * 0.5, mw * 1.0, my - 44 * s); ctx.stroke(); });
    // the shadow under the brow ridges and the cheek folds
    for (const sd of [-1, 1]) soft(22, () => { ctx.fillStyle = 'rgba(24,26,44,.55)'; ctx.beginPath(); ctx.ellipse(sd * (ex + 20 * s), ey - 46 * s, 120 * s, 22 * s, sd * (sd > 0 ? -0.22 : 0.3), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sd * 190 * s, my - 30 * s, 30 * s, 70 * s, sd * -0.5, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    // 2) relief: the brow ridges (sly: one raised), cheekbones and lips are bulges of vapour catching the light from above
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const hl = (x0, y0, rx, ry, rot, a) => soft(14, () => { const g = ctx.createRadialGradient(x0, y0 - ry * 0.4, 0, x0, y0, Math.max(rx, ry)); g.addColorStop(0, `rgba(215,222,245,${Math.min(1, a * 1.5)})`); g.addColorStop(1, 'rgba(215,222,245,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x0, y0, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); });
    for (const sd of [-1, 1]) { hl(sd * (ex + 10 * s), ey - (sd > 0 ? 64 : 80) * s, 125 * s, 26 * s, sd * (sd > 0 ? -0.2 : 0.28), 0.5); hl(sd * 185 * s, my - 62 * s, 70 * s, 40 * s, sd * -0.3, 0.35); }
    hl(10 * s, my - 44 * s, mw * 0.9, 18 * s, -0.03, 0.3); hl(10 * s, my + mh + 34 * s, mw * 0.6, 18 * s, 0, 0.22 * (0.4 + mo)); hl(0, ey - 20 * s, 26 * s, 50 * s, 0, 0.2);   // upper lip, lower lip, nose bridge
    ctx.restore();
    // 3) light from inside: the eyes glow like lightning trapped in the vapour (pupils follow), the throat flickers
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const sd of [-1, 1]) { const px = sd * ex + (sd * 10 + Math.sin(t * 1.3) * 7) * s, py = ey + 8 * s; const col = gl ? [255, 246, 200] : [190, 210, 255];
      soft(10, () => { const g = ctx.createRadialGradient(px, py, 0, px, py, 80 * s); g.addColorStop(0, `rgba(${col},${0.95 * fl * open})`); g.addColorStop(0.3, `rgba(${col},${0.3 * fl * open})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, 80 * s, 40 * s * open, sd * 0.12, 0, Math.PI * 2); ctx.fill(); });
      soft(2, () => { ctx.fillStyle = `rgba(255,255,255,${0.9 * open})`; ctx.beginPath(); ctx.ellipse(px, py, 46 * s, 16 * s * open, sd * 0.12, 0, Math.PI * 2); ctx.fill(); }); }
    if (mo > 0.05) soft(14, () => { const g = ctx.createRadialGradient(10 * s, my + mh * 0.55, 0, 10 * s, my + mh * 0.55, mw * 0.45); const c = gl ? '255,230,170' : '150,170,255'; g.addColorStop(0, `rgba(${c},${0.5 * mo * fl})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(-mw, my - 40 * s, mw * 2.2, mh * 1.6); });
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; for (const sd of [-1, 1]) { const px = sd * ex + (sd * 10 + Math.sin(t * 1.3) * 7) * s; soft(3, () => { ctx.fillStyle = 'rgba(10,12,30,.85)'; ctx.beginPath(); ctx.ellipse(px, ey + 8 * s, 8 * s, 17 * s * open, 0, 0, Math.PI * 2); ctx.fill(); }); } ctx.restore();
    ctx.globalAlpha = 1; }
  ctx.restore();
}

/** lightning: a fractal channel (midpoint displacement) from a to b with tapering side branches; u = 0..1 life with the
 *  real strike rhythm (leader, return stroke, a dim gap, a re-strike); thin white-violet core inside a wide soft glow */
export function boltIntensity(u) { if (u <= 0 || u >= 1) return 0; return u < 0.12 ? 1 : u < 0.3 ? 0.25 + 0.2 * Math.sin(u * 90) : u < 0.42 ? 0.9 : Math.max(0, 1 - (u - 0.42) / 0.58) * 0.5; }
function fractal(a, b, r, rough, depth) { let P = [a, b]; for (let d = 0; d < depth; d++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, k = (r() - 0.5) * L * rough; Q.push([(p[0] + q[0]) / 2 + nx * k, (p[1] + q[1]) / 2 + ny * k], q); } P = Q; } return P; }
export function bolt(ctx, a, b, seed, u) {
  const I = boltIntensity(u); if (I <= 0) return; const r = M.rng(seed); const main = fractal(a, b, r, 0.42, 7);
  const branches = []; for (let k = 0; k < 7; k++) { const i0 = Math.floor((0.08 + r() * 0.6) * main.length); const p = main[i0]; const dir = (r() < 0.5 ? -1 : 1);
    const len = 90 + r() * 220 * (1 - i0 / main.length); const q = [p[0] + dir * len * (0.5 + r() * 0.6), p[1] + len * (0.6 + r() * 0.5)]; const br = fractal(p, q, r, 0.5, 5); branches.push([br, 0.5 - k * 0.04]);
    if (r() < 0.6) { const j = Math.floor(br.length * (0.3 + r() * 0.4)); const p2 = br[j]; const q2 = [p2[0] + dir * (40 + r() * 90), p2[1] + 50 + r() * 90]; branches.push([fractal(p2, q2, r, 0.55, 4), 0.28]); } }
  const path = P => { ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // glow (blurred), then the core
  ctx.save(); ctx.filter = 'blur(14px)'; ctx.strokeStyle = `rgba(150,140,255,${0.5 * I})`; ctx.lineWidth = 26; path(main); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.filter = 'blur(4px)'; ctx.strokeStyle = `rgba(200,195,255,${0.7 * I})`; ctx.lineWidth = 9; path(main); ctx.stroke(); for (const [B, w] of branches) { ctx.lineWidth = 9 * w; path(B); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = `rgba(255,255,255,${I})`; ctx.lineWidth = 3.2; path(main); ctx.stroke();
  for (const [B, w] of branches) { ctx.strokeStyle = `rgba(235,235,255,${I * (0.5 + w)})`; ctx.lineWidth = 3.2 * w + 0.6; path(B); ctx.stroke(); }
  // the impact: a hot white bloom where it hits
  const g = ctx.createRadialGradient(b[0], b[1], 0, b[0], b[1], 120); g.addColorStop(0, `rgba(255,255,255,${I})`); g.addColorStop(0.2, `rgba(210,200,255,${0.5 * I})`); g.addColorStop(1, 'rgba(160,150,255,0)'); ctx.fillStyle = g; ctx.fillRect(b[0] - 120, b[1] - 120, 240, 240);
  ctx.restore();
}
/** rain: three depth layers (far = fine and faint, near = long, soft streaks), slanted by the wind, plus splashes on the road */
export function rain(ctx, t, a) { if (a <= 0.01) return; const r = M.rng(77); ctx.save(); ctx.lineCap = 'round';
  for (const [n, len, lw, al, sp] of [[420, 22, 1, 0.16, 1300], [240, 44, 1.6, 0.2, 1700], [70, 110, 3, 0.12, 2400]]) { ctx.strokeStyle = `rgba(200,212,240,${al * a})`; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i < Math.round(n * a); i++) { const x = r() * 2300 - 200, v = sp * (0.85 + r() * 0.3), y = ((r() * 1300 + t * v) % 1300) - 100; ctx.moveTo(x + y * 0.18, y); ctx.lineTo(x + (y + len) * 0.18, y + len); } ctx.stroke(); }
  ctx.fillStyle = `rgba(210,220,245,${0.22 * a})`; for (let i = 0; i < Math.round(90 * a); i++) { const x = r() * 1920, y = 900 + r() * 170, ph = (t * 3 + r()) % 1; if (ph > 0.25) continue; const w = 3 + ph * 30; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore(); }

/** element builders (K = engine kit). Returns the list of elements for the opening scene. */
export function openingEls(K, o = {}) {
  const T = { ...OT, ...(o.T ?? {}) }; const cam = CITY.camOf('opening'); const env0 = { ...M.ENV.night }, env1 = { ...M.ENV.storm };
  const lights = MD.obeliscoLights(CITY.OBX, CITY.OBY); const E = (z, draw, ex = {}) => K.el({ x: 0, y: 0, h: 1080, z, in: 'none', sfx: { in: false }, qa: false, bleed: true, draw, ...ex });
  const faceX = cam.proj([CITY.OBX, CITY.OBY, 60])[0] - 280;
  const baseS = cam.proj([CITY.OBX - 1, CITY.OBY, 1.0]);
  return [
    // storm darkening over the city + rain
    E(2, (ctx, t) => { const a = stormOf(t, T); if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${Math.round(lerp(255, 120, a))},${Math.round(lerp(255, 126, a))},${Math.round(lerp(255, 160, a))},1)`; ctx.fillRect(-200, -200, 2400, 1500); ctx.restore(); } }),
    // the Obelisco + the truck (sorted together), floodlights until the bolt, headlights, dust at the landing
    E(10, (ctx, t) => {
      const a = stormOf(t, T); const env = M.envMix(env0, env1, a * 0.7); if (t < T.bolt) env.lights = lights.map(L => ({ ...L, I: L.I * (1 - 0.3 * a) }));
      const flash = Math.max(0, 1 - Math.abs(t - T.bolt - 0.05) / 0.12); if (flash > 0) { env.sky = env.sky.map(v => v + flash * 1.2); env.sunCol = env.sunCol.map(v => v + flash); }
      const F = [...obeliscoAt(t, T), ...truckAt(t, T)];
      M.render(ctx, cam, F, { env, shadowBlur: 0 });
      if (t < T.bolt) M.glowAt(ctx, cam, [CITY.OBX, CITY.OBY - 4, 1.2], 9, '#ffcf8a', 0.32 * (1 - 0.3 * a));
      const tx = truckX(t, T); if (tx < 160) { for (const sd of [-0.85, 0.85]) M.glowAt(ctx, cam, [tx - 0.1, CITY.RING + sd, 1.15], 2.4, '#fff2c8', 0.75); }
      if (t > T.land && t < T.land + 1.6) { const v = (t - T.land) / 1.6; const r = M.rng(5); ctx.save(); for (let i = 0; i < 26; i++) { const P = cam.proj([lerp(PIVX - 64, PIVX, r()) + (truckX(t, T) - NOSE_REST) * 0.3, CITY.RING - 2 + r() * 4, 0.5 + v * (2 + r() * 5)]); const rr = cam.F * (1.5 + v * 4) / P[2];
        ctx.globalAlpha = 0.35 * (1 - v); ctx.fillStyle = '#b8aa98'; ctx.beginPath(); ctx.arc(P[0], P[1], rr, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
      if (t > T.bolt && t < T.bolt + 1.2) { const v = (t - T.bolt) / 1.2, r = M.rng(9); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const ang = r() * Math.PI, sp = 200 + r() * 500; const x = baseS[0] + Math.cos(ang) * sp * v * (r() < 0.5 ? -1 : 1), y = baseS[1] - Math.sin(ang) * sp * v + 900 * v * v;
        ctx.fillStyle = `rgba(255,${200 + r() * 55},120,${1 - v})`; ctx.fillRect(x, y, 4, 4); } ctx.restore();
        const r2 = M.rng(3); ctx.save(); for (let i = 0; i < 10; i++) { ctx.globalAlpha = 0.3 * (1 - v); ctx.fillStyle = '#5a5a66'; ctx.beginPath(); ctx.arc(baseS[0] + (r2() - 0.5) * 80, baseS[1] - 20 - v * (60 + r2() * 100), 20 + v * 60, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
    }),
    // clouds + the thief's face + the bolt + rain + the flash
    E(32, (ctx, t, me, st, S_) => {
      const a = stormOf(t, T); const fl0 = boltIntensity((t - T.bolt) / 0.42) + 0.35 * Math.max(0, 1 - Math.abs(t - T.bolt + 1.6) / 0.1) * (t > T.dark1 ? 1 : 0); stormClouds(ctx, t, a, { flash: fl0, fx: faceX + 60 });
      if (t > T.face - 1.2) { const ap = sm((t - T.face) / 0.6); const tk = S_?.talkAt ? S_.talkAt(t, 'ladron') : 0;   // the mouth moves ONLY with the recorded voice
        ctx.save(); ctx.globalAlpha = sm((t - T.face + 1.2) / 1.0); cloudFace(ctx, t, { x: faceX, y: 80, w: 980, appear: ap, laugh: 0, talk: tk, glow: Math.abs(t - T.bolt) < 0.3 }); ctx.restore(); }
      bolt(ctx, [faceX + 30, 220], [baseS[0], baseS[1] - 6], 11, (t - T.bolt) / 0.42);
      rain(ctx, t, clamp((t - 3) / 1.5));
      const flash = Math.max(0, 1 - Math.abs(t - T.bolt - 0.04) / 0.14) + 0.5 * Math.max(0, 1 - Math.abs(t - T.bolt - 0.32) / 0.08);
      if (flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(190,196,255,${0.32 * flash})`; ctx.fillRect(-200, -200, 2400, 1500); ctx.restore(); }
    }),
  ];
}
