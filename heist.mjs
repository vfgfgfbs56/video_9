// heist.mjs — the living park of the hook: rides that move (ferris wheel, carousel, drop tower, chair swing, coaster
// train), a crowd of painted people (walking, riding, filming, then shocked / angry / running), the giant lasso thrown
// from the ship around the castle keep, the castle ripped out with its root ball of earth, the crater it leaves behind,
// fireworks, dust, water from a broken pipe. All in metres (m3d: x right, y depth, z up); the castle stands at (0, 175).
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as D from './dl3d.mjs';
import * as SH from './ship3d.mjs';
const { face, box, cbox, cyl, lathe, sphere, ellipsoid, rng, TAU } = M;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };

/** hook timeline (seconds, scene-local) */
export const HK = { shipIn: 2.8, lasso0: 3.0, land: 3.8, cinch: 4.15, tug: 4.35, rip: 6.35, fly0: 6.8, fly1: 8.6, sail0: 9.2, end: 7.95 };
/** the ship close-up (scene-local): the castle drops in, lands at hit, the ship leaves at sail0 */
export const SS = { hit: 0.95, sail0: 1.9, end: 5.0 };
/** the old short timing (act 6 flashback, the cat's memory) keeps the old ship parked far away */
export const HK_OLD = { lasso0: 0.6, land: 1.5, cinch: 1.85, tug: 2.1, rip: 2.7, fly0: 3.25, fly1: 4.6, end: 5.1 };
/** the new mega ship: where it is at time t (world x, y, heave, roll) — it sails in, waits, dips when the castle lands, leaves */
export const MEGA = { y: 486, x0: -360, x1: -112 };
export function megaAt(t, T = HK) { if (T.shipIn === undefined) return { x: MEGA.x1, y: MEGA.y, heave: 0, roll: 0, v: 0 };
  let x, v; if (t < T.shipIn) { const u = clamp(t / T.shipIn); x = lerp(MEGA.x0, MEGA.x1, 1 - Math.pow(1 - u, 2.2)); v = (MEGA.x1 - MEGA.x0) * 2.2 * Math.pow(1 - u, 1.2) / T.shipIn; }
  else if (t < T.sail0) { x = MEGA.x1; v = 0; } else { const u = t - T.sail0; x = MEGA.x1 + 34 * u * u; v = 68 * u; }
  const hit = t - T.fly1; const heave = hit > 0 ? -2.2 * Math.exp(-hit * 1.6) * Math.cos(hit * 5.5) : 0; const roll = hit > 0 ? 0.018 * Math.exp(-hit * 1.3) * Math.sin(hit * 4.2) : 0;
  return { x, y: MEGA.y + (t > T.sail0 ? 9 * (t - T.sail0) ** 2 : 0), heave: heave + Math.sin(t * 0.9) * 0.25, roll: roll + Math.sin(t * 0.7) * 0.004, v }; }
export function megaShip(t, T = HK, o = {}) { const m = megaAt(t, T); return { ...SH.shipFaces(m.x, m.y, { night: o.night ?? true, heave: m.heave, roll: m.roll }), m }; }
/** the deck point where the castle's base sits once landed (world) */
export function megaDeck(t, T = HK) { const m = megaAt(t, T); const b = SH.bayCenter(); return [m.x + b[0], m.y + b[1], SH.SHIP3.D + 4 + m.heave]; }
export const CASTLE = [0, 175], CS = 1.4;
export const HOOK_CAM = { pos: [0, -2, 7.5], pitch: -0.02, f: 1500, cx: 960, cy: 560 };
export const CRATER_CAM = { pos: [6, 136, 10.5], pitch: -0.2, yaw: -0.05, f: 1400, cx: 960, cy: 520 };

// ------------------------------------------------------------------ the giant ship (scaled freighter)
export const SHIP = { x: -230, y: 720, len: 260, s: 1.7 };
export function bigShip(o = {}) { const { x, y, len, s } = { ...SHIP, ...o }; return M.scale(D.ship(x, y, { len }), s, [x, y, 0]); }
export function craneTip(o = {}) { if (o.T?.shipIn !== undefined) return megaShip(o.t ?? 0, o.T).craneTip; const { x, y, len, s } = { ...SHIP, ...o }; const p = D.shipCraneTip(x, y, { len }); return [x + (p[0] - x) * s, y, p[2] * s]; }
export const deckZ = (o = {}) => 18 * (o.s ?? SHIP.s);

// ------------------------------------------------------------------ rides (faces + glows + rider sprites), animated by t
const RCOL = ['#e04848', '#f0b830', '#38a0e0', '#40b870', '#a058d0', '#f07a30'];
function ferris(cx, cy, cz, R, t, N, out) { const a0 = t * 0.16, n = 36;
  for (const dy of [-1.3, 1.3]) for (let i = 0; i < n; i++) { const a = i / n * TAU + a0, b = (i + 1) / n * TAU + a0;
    out.F.push(...MD.beam([cx + Math.cos(a) * R, cy + dy, cz + Math.sin(a) * R], [cx + Math.cos(b) * R, cy + dy, cz + Math.sin(b) * R], 0.4, 0.4, '#eef0f6', { gloss: 0.6 }));
    if (i % 2 === 0) out.F.push(...MD.beam([cx, cy + dy, cz], [cx + Math.cos(a) * R, cy + dy, cz + Math.sin(a) * R], 0.14, 0.14, '#c8ccd8'));
    if (N) out.G.push([cx + Math.cos(a) * R, cy - 1.6, cz + Math.sin(a) * R, 1.1, i % 3 ? '#ffd890' : '#ff8ac0', 0.55]); }
  for (const dy of [-2, 2]) for (const sx of [-1, 1]) out.F.push(...MD.beam([cx + sx * R * 0.6, cy + dy * 1.4, 0], [cx, cy + dy * 0.7, cz], 0.6, 0.6, '#d4d8e2', { gloss: 0.4 }));
  out.F.push(...cyl([cx, cy - 2, cz], [cx, cy + 2, cz], 1.0, 12, '#8a90a0', { gloss: 0.6 }));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + a0, px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R, c = RCOL[i % 6];
    out.F.push(...MD.beam([px, cy, pz], [px, cy, pz - 0.9], 0.1, 0.1, '#9a9aa8'), ...cbox(px, cy, pz - 2.7, 2.1, 1.9, 1.8, c, { gloss: 0.5 }), ...M.pyramid(px, cy, pz - 0.9, 2.3, 2.1, 0.5, M.hex(c).map(v => v * 0.75), {}));
    out.F.push(face([[px - 0.8, cy - 0.97, pz - 2.4], [px + 0.8, cy - 0.97, pz - 2.4], [px + 0.8, cy - 0.97, pz - 1.3], [px - 0.8, cy - 0.97, pz - 1.3]], N ? '#ffe2a8' : '#36405a', N ? { emit: 0.9, noShadow: true } : { gloss: 0.8, sky: 0.4, noShadow: true }));
    if (i % 2 === 0) out.R.push([px, cy - 1.0, pz - 2.5, 0.75, i]); } }
function carousel(cx, cy, t, N, out) { const R = 7.2, a0 = t * 0.55, n = 18;
  out.F.push(...cyl([cx, cy, 0], [cx, cy, 0.8], R + 0.5, 28, '#efe4d0', { gloss: 0.3 }), ...cyl([cx, cy, 0.8], [cx, cy, 6.3], 1.3, 14, '#d8b050', { gloss: 0.9 }));
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (an, r, z) => [cx + Math.cos(an) * r, cy + Math.sin(an) * r, z];
    out.F.push(face([P(a, R + 0.7, 6.3), P(b, R + 0.7, 6.3), [cx, cy, 9.6]], i % 2 ? '#d8303e' : '#fff4e6', { gloss: 0.35 }));
    out.F.push(face([P(a, R + 0.7, 6.3), P(b, R + 0.7, 6.3), P(b, R + 0.7, 5.5), P(a, R + 0.7, 5.5)], i % 2 ? '#e0b048' : '#d8303e', { two: true, gloss: 0.4 }));
    if (N) out.G.push([...P(a, R + 0.75, 5.5), 0.8, '#ffd890', 0.6]); }
  out.F.push(...sphere([cx, cy, 10], 0.5, '#f0c24a', { gloss: 1 }, 8));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + a0, r = R - 1.5, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, bob = Math.sin(t * 3.2 + i * 1.7) * 0.35;
    out.F.push(...cyl([px, py, 0.8], [px, py, 6.3], 0.07, 5, '#f0d070', { gloss: 1, caps: false }));
    const hz = 2.3 + bob, tg = a + Math.PI / 2; const horse = [...ellipsoid([px, py, hz], [0.85, 0.3, 0.36], 10, 6, i % 3 ? '#f6f2ea' : '#8a5a3a', { gloss: 0.6 }),
      ...ellipsoid([px + 0.8, py, hz + 0.55], [0.32, 0.18, 0.22], 8, 5, i % 3 ? '#f6f2ea' : '#8a5a3a', { gloss: 0.6 })];
    for (const lx of [-0.5, 0.5]) horse.push(...cyl([px + lx, py, hz - 0.2], [px + lx * 1.2, py, hz - 0.95], 0.06, 5, '#e8e0d0', { caps: false }));
    out.F.push(...M.rotZ(horse, tg, [px, py, 0])); if (i % 2 === 0) out.R.push([px, py, hz + 0.25, 0.55, i + 3]); }
  if (N) out.L.push({ p: [cx, cy, 4], col: [1, 0.8, 0.5], I: 0.9, r: 14 }); }
function dropTower(cx, cy, t, N, out) { const H = 52; out.F.push(...cyl([cx, cy, 0], [cx, cy, H], 1.5, 12, '#d8dce6', { gloss: 0.5 }), ...cyl([cx, cy, H], [cx, cy, H + 3], 2.2, 12, '#e04848', { gloss: 0.6 }));
  for (let z = 4; z < H; z += 4) if (N) out.G.push([cx, cy - 1.6, z, 1.0, z % 8 ? '#90c8ff' : '#ff90c0', 0.5]);
  const ph = (t + 2.2) % 7; const z = ph < 4.2 ? lerp(3, H - 6, sm(ph / 4.2)) : ph < 4.9 ? H - 6 : ph < 5.5 ? lerp(H - 6, 3.5, Math.pow((ph - 4.9) / 0.6, 1.8)) : 3 + Math.sin((ph - 5.5) * 9) * 0.3 * (1 - (ph - 5.5) / 1.5);
  out.F.push(...cyl([cx, cy, z], [cx, cy, z + 1.4], 3.2, 16, '#e8b02a', { gloss: 0.6 }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2; out.R.push([cx + Math.cos(a) * 3.4, cy + Math.sin(a) * 3.4, z + 0.3, 0.6, i + 11, 'dangle']); } }
function swings(cx, cy, t, N, out) { const a0 = t * 1.05, th = 0.72, Lc = 5.5;
  out.F.push(...cyl([cx, cy, 0], [cx, cy, 13], 0.7, 10, '#c8ccd8', { gloss: 0.5 }), ...lathe(cx, cy, 12.4, [[4, 0], [3.4, 1.4], [0, 2.4]], 18, '#3a80d0', { gloss: 0.5 }));
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + a0, tp = [cx + Math.cos(a) * 3.6, cy + Math.sin(a) * 3.6, 12.4], r = 3.6 + Lc * Math.sin(th), ch = [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 12.4 - Lc * Math.cos(th)];
    out.F.push(...MD.beam(tp, ch, 0.06, 0.06, '#d8d8e0'), ...cbox(ch[0], ch[1], ch[2] - 0.2, 0.7, 0.7, 0.18, RCOL[i % 6]));
    if (N && i % 2) out.G.push([...tp, 0.7, '#ffe0a0', 0.6]); if (i % 2 === 0) out.R.push([ch[0], ch[1], ch[2], 0.6, i + 21, 'dangle']); } }
/** the coaster train running on D.coasterRide's path */
function coasterTrain(cx, cy, t, out) { const C = u => { const a = u * TAU; return [cx + Math.cos(a) * 26 + Math.sin(a * 2) * 6, cy + Math.sin(a) * 14, 4 + 9 * (0.5 + 0.5 * Math.sin(a * 2 + 0.8)) + 6 * Math.max(0, Math.cos(a))]; };
  const u0 = (t * 0.07) % 1; for (let k = 0; k < 5; k++) { const u = (u0 - k * 0.014 + 1) % 1, p = C(u), q = C(u + 0.004); const d = M.norm(M.sub(q, p));
    out.F.push(...MD.beam(M.add(p, [0, 0, 0.5]), M.add(M.add(p, M.mul(d, 2.2)), [0, 0, 0.5]), 1.5, 1.0, k ? '#e04848' : '#f0b830', { gloss: 0.7 })); out.R.push([p[0] + d[0] * 1.1, p[1] + d[1] * 1.1, p[2] + 1.0, 0.5, 30 + k, 'cheer']); } }
/** all rides: { F faces, G glows [x,y,z,r,col,a], R riders [x,y,z,s,seed,kind], L lights } */
export const FERRIS = { x: -58, y: 205, z: 22, R: 18 };
/** the ferris wheel alone; o.phi = how far it has fallen over to the left (rad, about its feet), o.spin = false to stop it */
export function ferrisWheel(t, N, o = {}) { const out = { F: [], G: [], R: [], L: [] }; ferris(FERRIS.x, FERRIS.y, FERRIS.z, FERRIS.R, o.spin === false ? (o.spinT ?? 0) : t, N && o.lit !== false, out);
  const phi = o.phi ?? 0; if (!phi) return out; const piv = [FERRIS.x, FERRIS.y - 3, 0];
  const R3p = p => { const v = M.sub(p, piv), c = Math.cos(phi), s_ = Math.sin(phi); return M.add(piv, [v[0], v[1] * c - v[2] * s_, v[1] * s_ + v[2] * c]); };   // topples about the x axis, toward the viewer (-y)
  out.F = M.mapPts(out.F, R3p); out.G = out.G.map(([x, y, z, ...r]) => [...R3p([x, y, z]), ...r]); out.R = out.R.map(([x, y, z, ...r]) => [...R3p([x, y, z]), ...r]); return out; }
/** the wheel's fall angle: 'wobble' (rocking, creaking), { fall: t0 } (rocks, then topples left with a bounce), 'fallen' */
export function wheelPhi(t, w) { if (!w || w === 'up') return 0; if (w === 'fallen') return 1.5;
  if (w === 'wobble') return 0.035 * Math.sin(t * 2.1) * (0.6 + 0.4 * Math.sin(t * 0.7));
  const t0 = w.fall; if (t < t0) return 0.04 * Math.sin(t * 2.4) * clamp((t - (t0 - 2.5)) / 2.5 + 0.3);
  const u = (t - t0) / 1.35; if (u < 1) return 1.5 * u * u; const b = t - t0 - 1.35; return 1.5 - 0.09 * Math.exp(-b * 4) * Math.abs(Math.sin(b * 9)); }
export const wheelHit = w => (w && w.fall !== undefined ? w.fall + 1.35 : null);
export function rides(t, N, o = {}) { const out = { F: [], G: [], R: [], L: [] };
  if (!o.noFerris) { const fw = ferrisWheel(t, N, { phi: o.phi }); out.F.push(...fw.F); out.G.push(...fw.G); out.R.push(...fw.R); }
  const tt = o.frozen !== undefined ? o.frozen : t; carousel(44, 128, tt, N && o.lit !== false, out); dropTower(96, 205, tt, N && o.lit !== false, out); swings(-40, 138, tt, N && o.lit !== false, out); coasterTrain(-72, 230, tt, out);
  return out; }

// ------------------------------------------------------------------ explosions out of the crater (screen space, light-weight)
/** a fireball + black smoke column + embers rising from world point P, starting at t0 (s, scene-local) */
export function explosion(ctx, cam, P, t0, t, o = {}) { const u = t - t0; if (u < 0 || u > (o.life ?? 4.5)) return; const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2] * (o.s ?? 1), r = rng(o.seed ?? 3);
  ctx.save();
  // smoke column: dark puffs rising and spreading, drawn first
  ctx.filter = `blur(${Math.max(2, k * 1.2)}px)`;
  for (let i = 0; i < 26; i++) { const a = i / 26, ui = u - a * 0.9; if (ui < 0) continue; const life = o.life ?? 4.5; const rise = (8 + r() * 6) * ui * k * 1.4, x = C[0] + (r() - 0.5) * 10 * k + Math.sin(ui * 1.3 + i) * 3 * k, y = C[1] - rise - 4 * k;
    const rad = (3 + ui * 4.5 + r() * 3) * k; const al = 0.5 * Math.min(1, ui * 3) * Math.max(0, 1 - ui / (life - a * 0.9));
    ctx.fillStyle = `rgba(${28 + i % 3 * 10},${26 + i % 3 * 8},${30 + i % 3 * 8},${al})`; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); }
  ctx.filter = 'none'; ctx.globalCompositeOperation = 'lighter';
  // the fireball: fast expansion, white-yellow core to orange, fading in 0.8 s
  if (u < 1.0) { const e = 1 - Math.pow(1 - Math.min(1, u / 0.35), 2), R = (5 + 13 * e) * k, a = Math.max(0, 1 - u / 1.0);
    for (const [ox, oy, s_] of [[0, 0, 1], [-0.5, -0.6, 0.7], [0.6, -0.4, 0.65], [0.1, -1.1, 0.6]]) { const x = C[0] + ox * R * 0.7, y = C[1] - R * 0.6 + oy * R * 0.7 - u * 6 * k; const g = ctx.createRadialGradient(x, y, 0, x, y, R * s_);
      g.addColorStop(0, `rgba(255,250,220,${a})`); g.addColorStop(0.35, `rgba(255,190,70,${a * 0.85})`); g.addColorStop(0.75, `rgba(230,80,20,${a * 0.5})`); g.addColorStop(1, 'rgba(120,20,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); } }
  // the flash lighting the surroundings
  if (u < 0.5) { const R = 60 * k, a = 0.35 * (1 - u / 0.5); const g = ctx.createRadialGradient(C[0], C[1], 0, C[0], C[1], R); g.addColorStop(0, `rgba(255,190,110,${a})`); g.addColorStop(1, 'rgba(255,160,80,0)'); ctx.fillStyle = g; ctx.fillRect(C[0] - R, C[1] - R, R * 2, R * 2); }
  // embers: arcs of bright sparks
  for (let i = 0; i < 40; i++) { const vx = (r() - 0.5) * 28, vy = -(14 + r() * 24), uu = u - r() * 0.15; if (uu < 0 || uu > 2.2) continue; const x = C[0] + vx * uu * k * 0.5, y = C[1] + (vy * uu + 9 * uu * uu) * k * 0.5 - 4 * k;
    const a = Math.max(0, 1 - uu / 2.2); ctx.fillStyle = `rgba(255,${170 + Math.floor(r() * 70)},90,${a})`; ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, 0.35 * k), 0, TAU); ctx.fill(); }
  ctx.restore(); }
/** a low glow of fire still burning inside the crater */
export function craterFire(ctx, cam, P, t, a = 1) { const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2]; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fl = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.7); const R = 22 * k; const g = ctx.createRadialGradient(C[0], C[1], 0, C[0], C[1], R); g.addColorStop(0, `rgba(255,150,60,${0.45 * fl * a})`); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(C[0] - R, C[1] - R, 2 * R, 2 * R); ctx.restore(); }

// ------------------------------------------------------------------ people (painted sprites)
const SHIRTS = ['#e04848', '#2f6fd0', '#f0b830', '#3aa86a', '#f2f2f2', '#7a4ac8', '#f07a30', '#1e2a44', '#e86aa0', '#30b0c8', '#c8c0a8', '#8a2a3a'];
const PANTS = ['#2a3448', '#3a3a3e', '#5a4a3a', '#1e2430', '#4a5a7a', '#c8b898'], SKINS = ['#f2c8a8', '#e0a882', '#c08060', '#8a5a3a', '#f6d8c0', '#6a4028'];
const HAIR = ['#2a1a10', '#4a3020', '#1a1a1a', '#8a6a3a', '#d8b070', '#a04a2a', '#6a6a6a'];
const BAL = ['#ff3a4a', '#ffd23f', '#3aa0ff', '#3ac86a', '#ff7ac8', '#a070ff'];
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shadeC = (c, k) => { const a = M.hex(c), tt = k < 0 ? [0, 0, 0] : [255, 255, 255]; return toHex(a.map((v, i) => lerp(v, tt[i], Math.abs(k)))); };
const nightC = (c, k = 0.3) => { const a = M.hex(c), n = [40, 48, 90]; return `rgb(${a.map((v, i) => Math.round(lerp(v, n[i] * (v / 255 + 0.3), k))).join(',')})`; };

/** generate a person */
export function makePerson(x, y, seed, o = {}) { const r = rng(seed * 13 + 7); const kid = o.kid ?? r() < 0.16;
  return { x, y, seed, h: kid ? 0.58 + r() * 0.12 : 0.92 + r() * 0.16, kid, shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], pants: PANTS[Math.floor(r() * PANTS.length)], skin: SKINS[Math.floor(r() * SKINS.length)],
    hair: HAIR[Math.floor(r() * HAIR.length)], long: r() < 0.4, hat: r() < 0.22 ? (r() < 0.5 ? 'cap' : 'sun') : null, hatC: SHIRTS[Math.floor(r() * SHIRTS.length)], skirt: !kid && r() < 0.18,
    balloon: o.balloon ?? (r() < (kid ? 0.45 : 0.07) ? BAL[Math.floor(r() * BAL.length)] : null), pack: r() < 0.25, facing: o.facing ?? (r() < 0.62 ? -1 : r() < 0.6 ? 0 : 1), dir: r() < 0.5 ? -1 : 1,
    walk: o.walk ?? r() < 0.5, speed: 0.8 + r() * 0.7, ph: r() * TAU, react: o.react ?? ['shock', 'shock', 'point', 'film', 'film', 'angry', 'angry', 'confused', 'run', 'shock'][Math.floor(r() * 10)], delay: r() * 0.5, emote: r() < 0.42, ...o }; }

/** emote bubble above a head: '!' red, '?' blue, anger (red vein), sweat */
function emote(ctx, x, y, s, kind, u) { if (u <= 0) return; const sc = s * Math.min(1, u * 4) * (1 + 0.25 * Math.max(0, 1 - u * 3)); ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  if (kind === 'angry') { ctx.strokeStyle = '#e8202c'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.6); ctx.beginPath(); ctx.moveTo(3, 3); ctx.quadraticCurveTo(9, 3, 9, 9); ctx.stroke(); ctx.restore(); } ctx.restore(); return; }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1c2236'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 10, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = kind === '!' ? '#e8202c' : '#2a5ad8'; ctx.font = '900 16px Nunito'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(kind, 0, 1); ctx.restore(); }

/** draw a person whose feet are at (x, y), k px per metre. st: 'walk' | 'stand' | 'look' | 'shock' | 'point' | 'film' | 'angry' | 'confused' | 'run' | 'cheer' | 'ride' | 'dangle' */
export function drawPerson(ctx, x, y, k, P, t, st, o = {}) { const H = 1.72 * P.h * k; if (H < 3) return;
  const night = o.night ?? true, NK = night ? 0.32 : 0, col = c => (NK ? nightC(c, NK) : c);
  if (H < 9) { ctx.fillStyle = col(P.shirt); ctx.fillRect(x - H * 0.13, y - H * 0.8, H * 0.26, H * 0.42); ctx.fillStyle = col(P.pants); ctx.fillRect(x - H * 0.11, y - H * 0.4, H * 0.22, H * 0.4); ctx.fillStyle = col(P.hair); ctx.beginPath(); ctx.arc(x, y - H * 0.9, H * 0.1, 0, TAU); ctx.fill(); return; }
  const s = H / 100, ph = P.ph + t * 7 * P.speed; ctx.save(); ctx.translate(x, y); const fl = P.facing === 0 ? P.dir : 1; ctx.scale(s * fl, s);
  const seated = st === 'ride' || st === 'dangle' || st === 'cheer_ride';
  const walking = st === 'walk' || st === 'run'; const sw = st === 'run' ? 0.75 : walking ? 0.38 : 0; const jump = st === 'shock' ? Math.max(0, Math.sin(t * 9 + P.ph)) * 2.5 * (o.u ?? 1) : st === 'cheer' ? Math.max(0, Math.sin(t * 8 + P.ph)) * 5 : 0;
  const lean = st === 'run' ? 0.25 : st === 'shock' ? -0.08 : 0;
  // contact shadow
  if (!seated) { ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 4.5, 0, 0, TAU); ctx.fill(); }
  ctx.translate(0, -jump); ctx.rotate(lean * (P.facing === 0 ? 1 : 0));
  const side = P.facing === 0, back = P.facing === -1;
  // legs
  const hipY = -48; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const leg = (sd, a) => { const hx = side ? sd * 2 : sd * 5; const kx = hx + Math.sin(a) * 22, ky = hipY + Math.cos(a) * 24; const fx = kx + Math.sin(a * (a > 0 ? 0.6 : 1.4)) * 22, fy = Math.min(0, ky + 24);
    ctx.strokeStyle = col(P.pants); ctx.lineWidth = 9.5; ctx.beginPath(); ctx.moveTo(hx, hipY); ctx.lineTo(kx, ky); ctx.lineTo(fx, seated ? ky + 20 : fy); ctx.stroke();
    ctx.fillStyle = col('#1e1e22'); ctx.beginPath(); ctx.ellipse(fx + (side ? 4 : 0), (seated ? ky + 20 : fy) - 1, side ? 7 : 5, 3.4, 0, 0, TAU); ctx.fill(); };
  if (seated) { const d = st === 'dangle' ? Math.sin(t * 4 + P.ph) * 0.3 : 0; leg(-1, 1.45 + d); leg(1, 1.45 - d); }
  else { leg(-1, Math.sin(ph) * sw); leg(1, -Math.sin(ph) * sw); }
  // torso
  const shY = -80, g = ctx.createLinearGradient(0, shY, 0, hipY); g.addColorStop(0, col(shadeC(P.shirt, 0.12))); g.addColorStop(1, col(shadeC(P.shirt, -0.22))); ctx.fillStyle = g;
  ctx.beginPath(); const tw = side ? 8 : 11.5; ctx.moveTo(-tw, shY + 3); ctx.quadraticCurveTo(-tw, shY - 2, -tw + 4, shY - 2); ctx.lineTo(tw - 4, shY - 2); ctx.quadraticCurveTo(tw, shY - 2, tw, shY + 3);
  if (P.skirt) { ctx.lineTo(tw - 1, hipY - 4); ctx.lineTo(tw + 5, hipY + 14); ctx.lineTo(-tw - 5, hipY + 14); ctx.lineTo(-tw + 1, hipY - 4); } else { ctx.lineTo(tw - 1.5, hipY + 2); ctx.lineTo(-tw + 1.5, hipY + 2); }
  ctx.closePath(); ctx.fill();
  if (P.pack && back) { ctx.fillStyle = col(shadeC(P.hatC, -0.25)); ctx.beginPath(); ctx.roundRect?.(-8, shY + 4, 16, 20, 4); ctx.fill(); }
  // arms: angles from straight down (rad, outward positive) for shoulder and elbow
  const wob = Math.sin(t * 16 + P.ph);
  let A = { L: [0.12 + Math.sin(ph) * sw * 0.9, 0.2], R: [0.12 - Math.sin(ph) * sw * 0.9, 0.2] };
  if (st === 'shock') A = { L: [2.55 + wob * 0.08, 0.35], R: [2.55 - wob * 0.08, 0.35] };
  else if (st === 'point') A = { L: [0.15, 0.2], R: [2.1, 0.05] };
  else if (st === 'film') A = { L: [2.35, 0.75], R: [2.35, 0.75] };
  else if (st === 'angry') A = { L: [0.9, -1.7], R: [2.75 + wob * 0.18, 0.7 + wob * 0.4] };
  else if (st === 'confused') A = { L: [0.15, 0.2], R: [2.4, 2.25] };
  else if (st === 'look') A = { L: [0.2, 0.3], R: [0.6, 1.6] };
  else if (st === 'cheer' || st === 'ride' && (P.seed % 2)) A = { L: [2.7 + wob * 0.15, 0.2], R: [2.7 - wob * 0.15, 0.2] };
  else if (st === 'run') A = { L: [0.9 * Math.sin(ph), 1.2], R: [-0.9 * Math.sin(ph), 1.2] };
  const handPts = {};
  const arm = (sd, [a1, a2]) => { const Sx = sd * (side ? 3 : 10.5), Sy = shY + 1; const dir = a => [sd * Math.sin(a), Math.cos(a)]; const d1 = dir(a1), d2 = dir(a1 + a2);
    const Ex = Sx + d1[0] * 15, Ey = Sy + d1[1] * 15, Hx = Ex + d2[0] * 14, Hy = Ey + d2[1] * 14; handPts[sd] = [Hx, Hy];
    ctx.strokeStyle = col(shadeC(P.shirt, -0.08)); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(Sx, Sy); ctx.lineTo(Ex, Ey); ctx.stroke();
    ctx.strokeStyle = col(P.skin); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(Ex, Ey); ctx.lineTo(Hx, Hy); ctx.stroke(); ctx.fillStyle = col(P.skin); ctx.beginPath(); ctx.arc(Hx, Hy, 3.4, 0, TAU); ctx.fill(); };
  const behind = side ? -1 : 0; if (behind) arm(-1, A.L);
  // head
  const hy = -91, tilt = st === 'look' || st === 'film' || st === 'point' ? -3 : 0;
  ctx.strokeStyle = col(P.skin); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hy + 6); ctx.stroke();
  ctx.fillStyle = col(P.skin); ctx.beginPath(); ctx.arc(side ? 1 : 0, hy + tilt, 8.6, 0, TAU); ctx.fill();
  ctx.fillStyle = col(P.hair); ctx.beginPath();
  if (back) { ctx.arc(0, hy + tilt - 0.5, 9, 0, TAU); ctx.fill(); if (P.long) { ctx.beginPath(); ctx.ellipse(0, hy + tilt + 9, 8, 9, 0, 0, TAU); ctx.fill(); } }
  else if (side) { ctx.arc(-1, hy + tilt - 1, 9, Math.PI * 0.85, Math.PI * 2.15); ctx.fill(); if (P.long) { ctx.beginPath(); ctx.ellipse(-5, hy + tilt + 7, 4.5, 9, 0, 0, TAU); ctx.fill(); } }
  else { ctx.arc(0, hy + tilt - 1, 9, Math.PI * 1.02, Math.PI * 1.98); ctx.fill(); if (P.long) { ctx.fillRect(-9, hy + tilt - 2, 3, 13); ctx.fillRect(6, hy + tilt - 2, 3, 13); } }
  // face (front / side)
  if (!back) { const ex = side ? 4 : 0, sh = ['shock', 'run', 'point', 'angry', 'film'].includes(st);
    ctx.fillStyle = '#1a1420'; for (const e of side ? [1] : [-1, 1]) { ctx.beginPath(); ctx.arc(ex + e * 3.2, hy + tilt - 0.5, sh ? 1.6 : 1.2, 0, TAU); ctx.fill(); }
    if (st === 'angry') { ctx.strokeStyle = '#1a1420'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ex - 5, hy + tilt - 4.5); ctx.lineTo(ex - 1.5, hy + tilt - 3); ctx.moveTo(ex + 5, hy + tilt - 4.5); ctx.lineTo(ex + 1.5, hy + tilt - 3); ctx.stroke(); }
    ctx.fillStyle = '#5a1a20'; ctx.beginPath(); if (sh) ctx.ellipse(ex, hy + tilt + 4, 2.2, 2.8, 0, 0, TAU); else ctx.ellipse(ex, hy + tilt + 4, 2.2, 0.8, 0, 0, TAU); ctx.fill(); }
  // hats
  if (P.hat === 'cap') { ctx.fillStyle = col(P.hatC); ctx.beginPath(); ctx.arc(0, hy + tilt - 2, 9.2, Math.PI, 0); ctx.fill(); ctx.fillRect(side ? 2 : -9, hy + tilt - 3, side ? 10 : 18, 2.5); }
  if (P.hat === 'sun') { ctx.fillStyle = col('#e8d8a8'); ctx.beginPath(); ctx.ellipse(0, hy + tilt - 5, 14, 3.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, hy + tilt - 5, 8, Math.PI, 0); ctx.fill(); }
  // rim light from the park (behind them)
  if (night && back) { ctx.strokeStyle = 'rgba(255,214,160,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, hy + tilt - 0.5, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-tw + 3, shY - 2); ctx.lineTo(tw - 3, shY - 2); ctx.stroke(); }
  arm(1, A.R); if (!behind) arm(-1, A.L);
  // phone (film): a glowing screen between the hands
  if (st === 'film' && handPts[1] && handPts[-1]) { const [ax, ay] = handPts[1], [bx, by] = handPts[-1]; const mx = (ax + bx) / 2, my = (ay + by) / 2 - 3; ctx.fillStyle = '#10121a'; ctx.fillRect(mx - 5.5, my - 8, 11, 15);
    ctx.fillStyle = back ? 'rgba(170,215,255,0.95)' : '#2a2e3a'; ctx.fillRect(mx - 4.3, my - 6.8, 8.6, 12.6); if (back) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(mx, my, 0, mx, my, 22); gg.addColorStop(0, 'rgba(150,200,255,0.45)'); gg.addColorStop(1, 'rgba(150,200,255,0)'); ctx.fillStyle = gg; ctx.fillRect(mx - 22, my - 22, 44, 44); ctx.restore(); } }
  // balloon
  if (P.balloon && st !== 'shock' && st !== 'run') { const hp = handPts[-1] ?? [-12, -50]; const bx = hp[0] + Math.sin(t * 1.3 + P.ph) * 6 - 4, by = -168;
    ctx.strokeStyle = 'rgba(230,230,230,0.8)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(hp[0], hp[1]); ctx.quadraticCurveTo(hp[0] + 6, (hp[1] + by) / 2, bx, by + 15); ctx.stroke();
    const bg = ctx.createRadialGradient(bx - 4, by - 5, 1, bx, by, 16); bg.addColorStop(0, shadeC(P.balloon, 0.55)); bg.addColorStop(0.45, P.balloon); bg.addColorStop(1, shadeC(P.balloon, -0.35)); ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(bx, by, 11.5, 14, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  // emote (not mirrored)
  if (o.emote) emote(ctx, x + 9 * s * fl, y - (H + 16 * s) - jump * s, Math.max(0.7, s * 1.25), o.emote, o.eu ?? 1);
}

/** the crowd: on the entrance plaza (stays when the park is taken) and inside the park (rides away with it) */
export function makeCrowd(o = {}) { const r = rng(o.seed ?? 77), P = [];
  const plaza = o.plaza ?? 150, inner = o.inner ?? 120;
  for (let i = 0; i < plaza; i++) { const y = (o.y0 ?? 19) + Math.pow(r(), 0.9) * ((o.y1 ?? 60) - (o.y0 ?? 19)), wmax = 0.68 * (y + 2); P.push(makePerson((r() * 2 - 1) * wmax, y, i, { zone: 'plaza' })); }
  for (let i = 0; i < inner; i++) { const y = 64 + r() * 90, avenue = r() < 0.6; const x = avenue ? (r() * 2 - 1) * 12 : (r() * 2 - 1) * 70; if (!avenue && Math.abs(x) < 16 && y > 150) continue;
    P.push(makePerson(x, y, 400 + i, { zone: 'park' })); }
  // a balloon seller with a big bunch
  P.push(makePerson(-14, 44, 999, { zone: 'plaza', balloon: '#ff3a4a', kid: false, facing: 1, walk: false, react: 'shock', seller: true }));
  return P.sort((a, b) => b.y - a.y); }

/** the state of a person at time t of the hook (react0 = when they notice, shock0 = when the castle rips) */
export function stateOf(P, t, T) { if (T.calm) return { st: P.walk ? 'walk' : P.facing === -1 && P.seed % 5 === 0 ? 'film' : 'stand' };
  if (T.cheer) return { st: P.seed % 3 ? 'cheer' : 'film', em: P.emote && P.seed % 4 === 0 ? '!' : null, eu: clamp((t - (T.cheer0 ?? 0) - P.delay) / 0.4) };
  const n0 = (T.notice ?? 99) + P.delay * 0.6, s0 = (T.shock ?? 99) + P.delay * 0.5, a0 = (T.anger ?? 99) + P.delay;
  if (t < n0) return { st: P.walk ? 'walk' : P.facing === -1 && P.seed % 5 === 0 ? 'film' : 'stand' };
  if (t < s0) return { st: P.seed % 3 ? 'look' : 'point', em: P.emote && P.seed % 2 ? '?' : null, eu: clamp((t - n0) / 0.4) };
  const late = t > a0; const k = late && P.react === 'shock' ? (P.seed % 2 ? 'angry' : 'confused') : P.react;
  const em = !P.emote ? null : k === 'angry' ? 'angry' : k === 'confused' ? '?' : '!';
  return { st: k, em, eu: clamp((t - s0) / 0.35), u: clamp((t - s0) / 0.3) }; }

/** the crowd as depth-sorted sprites. dy = park displacement (zone park), T = reaction times */
export function crowdSprites(people, t, T, o = {}) { const out = []; for (const P of people) { if (P.zone === 'park' && o.dy > 2000) continue;
  const S = stateOf(P, t, T); let x = P.x, y = P.y + (P.zone === 'park' ? (o.dy ?? 0) : 0); const z = P.zone === 'park' ? (o.zOf?.(x, y) ?? 0) : 0;
  if (S.st === 'walk') x += P.dir * P.speed * 1.1 * t * (P.facing === 0 ? 1 : 0.15);
  if (S.st === 'run') { const ru = t - (T.shock ?? 0) - P.delay * 0.5; y -= Math.max(0, ru) * 3.2; x += P.dir * Math.max(0, ru) * 1.2; }
  const P2 = S.st === 'run' ? { ...P, facing: 1 } : P;
  out.push(M.sprite([x, y, z], (ctx, sx, sy, k) => drawPerson(ctx, sx, sy, k, P2, t, S.st, { emote: S.em, eu: S.eu, u: S.u, night: o.night ?? true }), { bias: 0.4 })); }
  return out; }
/** riders on the rides (sprites, seated) */
export function riderSprites(R, t, o = {}) { return R.map(([x, y, z, s, seed, kind]) => { const P = makePerson(0, 0, 600 + seed, { facing: 1 }); P.h *= s / 0.6 * 0.6;
  const st = o.panic ? 'shock' : kind === 'dangle' ? 'dangle' : kind === 'cheer' ? 'cheer' : 'ride';
  return M.sprite([x, y, z], (ctx, sx, sy, k) => drawPerson(ctx, sx, sy, k, P, t, st === 'cheer' ? 'ride' : st, { night: o.night ?? true }), { bias: -0.3 }); }); }

// ------------------------------------------------------------------ the lasso, the castle's flight, the root ball, the crater
const rot = (p, axis, a, o) => { const k = M.norm(axis), c = Math.cos(a), s = Math.sin(a), v = M.sub(p, o); const kv = M.cross(k, v), kd = M.dot(k, v);
  return M.add(o, M.add(M.add(M.mul(v, c), M.mul(kv, s)), M.mul(k, kd * (1 - c)))); };
/** where the castle is at time t: { d: translation, axis, a: tilt, piv } */
export function castleXf(t, T = HK, o = {}) { const mega = T.shipIn !== undefined; const tip = mega ? craneTip({ T, t: Math.min(t, T.fly0) }) : craneTip(o.ship), base = [CASTLE[0], CASTLE[1], 0];
  const pull = M.norm([tip[0] - base[0], tip[1] - base[1], 0]), axis = M.cross([0, 0, 1], pull);
  const deckAt = tt => mega ? megaDeck(tt, T) : [SHIP.x + 30 * SHIP.s, SHIP.y, deckZ() + 8.5];
  if (t < T.tug) return { d: [0, 0, 0], axis, a: 0, piv: base, lift: 0 };
  if (t < T.rip) { const u = (t - T.tug) / (T.rip - T.tug);
    // the strain: the castle shudders harder and harder, heaves up a little and drops back (it is still rooted), leans toward the ship
    const heave = mega ? Math.max(0, Math.sin(u * Math.PI * 3.2 - 0.4)) * 0.9 * u + u * u * 1.4 : 0;
    return { d: [Math.sin(t * 55) * 0.3 * u + pull[0] * u * u * 1.2, pull[1] * u * u * 1.2, Math.abs(Math.sin(t * 40)) * 0.3 * u + heave], axis, a: Math.sin(t * 30) * 0.01 * u + (mega ? 0.05 * u * u : 0), piv: base, lift: mega ? u * 0.25 : 0 }; }
  if (t < T.fly0) { const u = sm((t - T.rip) / (T.fly0 - T.rip)); return { d: [Math.sin(t * 50) * 0.3 * (1 - u), 0, 2 + 10 * u], axis, a: 0.05 + 0.14 * u, piv: base, lift: 1 }; }
  const v = clamp((t - T.fly0) / (T.fly1 - T.fly0)), e = sm(v); const p0 = [0, 0, 12]; const p1 = M.sub(deckAt(T.fly1), base);
  if (v < 1) return { d: [lerp(p0[0], p1[0], e), lerp(p0[1], p1[1], e), lerp(p0[2], p1[2], e) + Math.sin(v * Math.PI) * (mega ? 38 : 85)], axis, a: 0.19 + 0.35 * Math.sin(v * Math.PI) - 0.19 * e, piv: base, lift: 1 };
  const dk = M.sub(deckAt(t), base); const b = Math.max(0, 1 - (t - T.fly1) / 0.6); return { d: [dk[0], dk[1], dk[2] + Math.abs(Math.sin((t - T.fly1) * 12)) * 2.5 * b], axis, a: Math.sin((t - T.fly1) * 10) * 0.04 * b, piv: base, lift: 1 }; }
export const xfPoint = (p, X) => M.add(rot(p, X.axis, X.a, X.piv), X.d);
export const xfFaces = (F, X) => (X.a === 0 && !X.d[0] && !X.d[1] && !X.d[2]) ? F : M.mapPts(F, p => xfPoint(p, X));

/** the root ball under the castle (earth, roots, pipes) — only shown once it is lifted */
export function rootBall() { const [cx, cy] = CASTLE, F = [], r = rng(12);
  const prof = [[27, 0.05], [25, -2.5], [20, -6], [11, -9], [0, -10.5]]; const n = 28;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; for (let k = 0; k < prof.length - 1; k++) { const [r0, z0] = prof[k], [r1, z1] = prof[k + 1]; const j = 1 + (r() - 0.5) * 0.12;
    const P = (an, rr, z) => [cx + Math.cos(an) * rr * j, cy + Math.sin(an) * rr * 0.72 * j, z];
    F.push(face([P(a, r0, z0), P(b, r0, z0), P(b, r1, z1), P(a, r1, z1)], k === 0 ? '#8a6a48' : k < 2 ? '#7a5a3c' : '#6a4a30', { two: true, tex: 'earth', texSize: 2.5 })); } }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, rr = 6 + r() * 18, p0 = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.72, -4 - r() * 4]; const p1 = M.add(p0, [(r() - 0.5) * 3, (r() - 0.5) * 3, -2.5 - r() * 4]);
    F.push(...cyl(p0, p1, 0.18 + r() * 0.2, 5, i % 4 ? '#6a4a2e' : '#7a7a80', { caps: false, noShadow: true })); }
  for (let i = 0; i < 3; i++) { const x = cx - 12 + i * 11; F.push(...cyl([x, cy - 4, -3], [x + 1, cy - 4, -10], 0.6, 8, '#6a7a8a', { gloss: 0.5 })); }
  return F; }

/** the crater (ground faces clipped to a jagged opening) + rim debris solids. o.k: opening growth 0..1 */
export function crater(o = {}) { const [cx, cy] = CASTLE, k = o.k ?? 1, r = rng(o.seed ?? 5), n = 48, rx = 28 * k, ry = 20 * k, dep = 11;
  const jag = [...Array(n)].map(() => 1 + (r() - 0.5) * 0.16); const ring = (sc, z) => jag.map((j, i) => { const a = i / n * TAU; return [cx + Math.cos(a) * rx * sc * (sc < 1 ? 1 : j), cy + Math.sin(a) * ry * sc * (sc < 1 ? 1 : j), z]; });
  const open = ring(1, 0.06), mid = ring(0.72, -dep * 0.55), bot = ring(0.3, -dep), U = [], S = [];
  const cl = { clip: open, ao: false, two: true, noShadow: true };
  U.push(face(bot, '#1a120c', cl));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; const far = Math.sin(i / n * TAU) > 0; const lit = far ? 1 : 0.55;
    U.push(face([mid[i], mid[j], bot[j], bot[i]], shadeC('#3a2a1e', -0.2 * (1 - lit)), { ...cl, tex: 'earth', texSize: 2 }));
    U.push(face([open[i], open[j], mid[j], mid[i]], shadeC('#6a5038', -0.35 * (1 - lit)), { ...cl, tex: 'earth', texSize: 2, grad: [0.45, 1.0] }));
    for (const [z0, z1, c] of [[-0.6, -1.4, '#3a2a1c'], [-2.6, -3.0, '#8a7458'], [-4.2, -4.9, '#2e2218']]) { const P = (q, z) => { const f = z / (-dep * 0.55); return [lerp(open[q][0], mid[q][0], f), lerp(open[q][1], mid[q][1], f), z]; };
      U.push(face([P(i, z0), P(j, z0), P(j, z1), P(i, z1)], shadeC(c, -0.3 * (1 - lit)), cl)); } }
  // a puddle and broken pipes at the bottom; sliced pavement slabs, earth heaps and rocks around the rim
  U.push(face([...Array(12)].map((_, i) => [cx + 4 + Math.cos(i / 12 * TAU) * 5, cy + 2 + Math.sin(i / 12 * TAU) * 3, -dep + 0.05]), '#2a3a5a', { ...cl, sky: 0.6, gloss: 1 }));
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 1.0 + r() * r() * 0.3, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, sz = 0.25 + r() * r() * 1.0;
    S.push(...MD.rockChunk([x, y, sz * 0.3], [sz * (1.2 + r()), sz * (0.9 + r() * 0.5), sz * 0.6], r() < 0.6 ? '#5a4430' : r() < 0.6 ? '#7a7468' : '#3e5a2a', 300 + i)); }
  // roots and torn cables hanging over the walls
  for (let i = 0; i < 30; i++) { const a = r() * TAU, p0 = [cx + Math.cos(a) * rx * 0.99, cy + Math.sin(a) * ry * 0.99, 0.05]; const inw = [-Math.cos(a), -Math.sin(a), 0];
    const p1 = M.add(p0, M.add(M.mul(inw, 0.6 + r() * 1.2), [0, 0, -1.2 - r() * 2.5])), p2 = M.add(p1, M.add(M.mul(inw, r() * 0.6), [0, 0, -0.8 - r() * 1.5]));
    const c = i % 5 ? '#4a3422' : '#26262a'; S.push(...cyl(p0, p1, 0.07 + r() * 0.06, 5, c, { caps: false, noShadow: true }), ...cyl(p1, p2, 0.05, 5, c, { caps: false, noShadow: true })); }
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, x = cx + Math.cos(a) * rx * 0.98, y = cy + Math.sin(a) * ry * 0.98;
    S.push(...M.rotAxis(M.box(x - 2, y - 1.2, -0.2, x + 2, y + 1.2, 0.35, '#8a8272', { tex: 'paving', texSize: 1.6 }), [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2), 0], 0.25 + r() * 0.35, [x, y, 0])); }
  const pipeEnd = [cx - 8, cy - ry * 0.75, -1.2]; S.push(...cyl([cx - 8, cy - ry * 0.75 - 6, -1.2], pipeEnd, 0.55, 10, '#7a8a9a', { gloss: 0.6 }));
  return { under: U, solids: S, pipeEnd, center: [cx, cy, -dep * 0.4] }; }

/** the lasso rope as faces: ring around the keep + the line to the ship's crane */
export function lasso(t, T = HK, o = {}) { if (t < T.lasso0) return { F: [], honda: null };
  const tip = T.shipIn !== undefined ? craneTip({ T, t }) : craneTip(o.ship), X = castleXf(t, T, o), F = [], cols = ['#e2c48a', '#b8925a']; const RM = i => ({ emit: i % 2 ? 0.62 : 0.78, noShadow: true });
  let ring = [], honda;
  const tgt = [CASTLE[0], CASTLE[1] - 1, 36];
  if (t < T.land) { const v = (t - T.lasso0) / (T.land - T.lasso0), e = 1 - Math.pow(1 - v, 1.6); const c = [lerp(tip[0], tgt[0], e), lerp(tip[1], tgt[1], e), lerp(tip[2], tgt[2], e) + Math.sin(v * Math.PI) * 70];
    const R = lerp(9, 21, e), tw = t * 9, nrm = M.norm([Math.sin(tw) * 0.45 * (1 - e), Math.cos(tw) * 0.45 * (1 - e), 1]); const u = M.norm(M.cross(nrm, [0, 1, 0])), w = M.cross(nrm, u);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; ring.push(M.add(c, M.add(M.mul(u, Math.cos(a) * R), M.mul(w, Math.sin(a) * R * 0.8)))); } }
  else { const d = sm((t - T.land) / (T.cinch - T.land)), c2 = sm((t - T.cinch) / 0.3); const z = lerp(36, 19, d), rx = lerp(21, 11.2, c2), ry = lerp(16, 7.6, c2);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; ring.push(xfPoint([CASTLE[0] + Math.cos(a) * rx, CASTLE[1] + Math.sin(a) * ry, z + Math.sin(a * 2 + t * 6) * 0.4 * (1 - c2)], X)); } }
  let best = 0, bd = 1e9; ring.forEach((p, i) => { const dd = Math.hypot(p[0] - tip[0], p[1] - tip[1]); if (dd < bd) { bd = dd; best = i; } }); honda = ring[best];
  for (let i = 0; i < ring.length; i++) F.push(...MD.beam(ring[i], ring[(i + 1) % ring.length], 1.5, 1.5, cols[i % 2], RM(i)));
  // the line: slack while flying, taut after the tug
  const taut = clamp((t - T.cinch) / (T.tug - T.cinch)), sag = (1 - taut) * 45 + 2, N = 34;
  let prev = tip; for (let i = 1; i <= N; i++) { const u = i / N; const p = [lerp(tip[0], honda[0], u), lerp(tip[1], honda[1], u), lerp(tip[2], honda[2], u) - Math.sin(u * Math.PI) * sag + (t > T.tug && t < T.rip ? Math.sin(t * 70 + u * 9) * 0.5 : 0)];
    F.push(...MD.beam(prev, p, 1.3, 1.3, cols[i % 2], RM(i))); prev = p; }
  return { F, honda, ring }; }

// ------------------------------------------------------------------ screen-space effects
/** fireworks over the park: bursts [{t, P:[x,y,z], col, n}] */
export function fireworks(ctx, cam, t, bursts) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of bursts) { const u = t - b.t; if (u < -0.6 || u > 2.2) continue; const C = cam.proj(b.P); if (C[2] < 1) continue; const k = cam.F / C[2];
    if (u < 0) { const v = (u + 0.6) / 0.6, y0 = cam.proj([b.P[0], b.P[1], b.P[2] - 40])[1]; const y = lerp(y0, C[1], v); ctx.fillStyle = 'rgba(255,230,180,0.9)'; ctx.beginPath(); ctx.arc(C[0], y, 2.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,140,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(C[0], y); ctx.lineTo(C[0], y + 40); ctx.stroke(); continue; }
    const r = rng(b.seed ?? 3), n = b.n ?? 90, R = (b.R ?? 26) * k, a = Math.max(0, 1 - u / 2.2), col = M.hex(b.col);
    if (u < 0.25) { const g = ctx.createRadialGradient(C[0], C[1], 0, C[0], C[1], R * 1.3); g.addColorStop(0, `rgba(${col.join(',')},${0.35 * (1 - u / 0.25)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(C[0] - R * 1.3, C[1] - R * 1.3, R * 2.6, R * 2.6); }
    for (let i = 0; i < n; i++) { const an = r() * TAU, sp = 0.6 + r() * 0.4, e = 1 - Math.pow(1 - Math.min(1, u / 1.1), 2.2); const x = C[0] + Math.cos(an) * R * sp * e, y = C[1] + Math.sin(an) * R * sp * e + u * u * 18 * k * 0.08;
      const x2 = C[0] + Math.cos(an) * R * sp * Math.max(0, e - 0.18), y2 = C[1] + Math.sin(an) * R * sp * Math.max(0, e - 0.18) + u * u * 18 * k * 0.08;
      const tw = u > 1.2 ? (Math.sin(u * 30 + i) > 0 ? 1 : 0.3) : 1; ctx.strokeStyle = `rgba(${col.join(',')},${a * 0.8 * tw})`; ctx.lineWidth = Math.max(1.4, 3 * a); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = `rgba(255,250,235,${a * tw})`; ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, 2.6 * a), 0, TAU); ctx.fill(); } }
  ctx.restore(); }
export const BURSTS = [{ t: -0.35, P: [-30, 230, 70], col: '#ff5a8a', seed: 1 }, { t: 0.05, P: [35, 250, 82], col: '#ffd23f', seed: 2, R: 26 }, { t: 0.4, P: [5, 210, 60], col: '#5ac8ff', seed: 3 },
  { t: 0.8, P: [-55, 260, 88], col: '#a8ff7a', seed: 4 }, { t: 1.1, P: [60, 220, 66], col: '#ff8a3a', seed: 5 }, { t: 1.45, P: [-10, 270, 95], col: '#e07aff', seed: 6, R: 28 },
  { t: 1.85, P: [40, 240, 78], col: '#ffd23f', seed: 7 }, { t: 2.2, P: [-40, 250, 70], col: '#5ac8ff', seed: 8, R: 24 }, { t: 2.55, P: [15, 280, 100], col: '#ff5a8a', seed: 9, R: 30 }, { t: 2.9, P: [-60, 230, 64], col: '#ffffff', seed: 10 }];
/** cracks spreading from the castle base before the rip (screen space, along the ground) */
export function cracks(ctx, cam, u, dy = 0) { if (u <= 0) return; const r = rng(8); ctx.save(); ctx.strokeStyle = 'rgba(20,12,8,0.85)'; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = r() * TAU; let p = [CASTLE[0] + Math.cos(a) * 25, CASTLE[1] + dy + Math.sin(a) * 18, 0.07]; const L = (8 + r() * 26) * u; ctx.lineWidth = 2.6; ctx.beginPath(); let S = cam.proj(p); ctx.moveTo(S[0], S[1]);
    for (let s = 0; s < 6; s++) { const aa = a + (r() - 0.5) * 0.9; p = [p[0] + Math.cos(aa) * L / 6, p[1] + Math.sin(aa) * L / 6 * 0.8, 0.07]; S = cam.proj(p); ctx.lineTo(S[0], S[1]); } ctx.stroke(); }
  ctx.restore(); }
/** dust clouds and falling debris around a world point */
export function dust(ctx, cam, P, t0, t, o = {}) { const u = t - t0; if (u < 0 || u > (o.life ?? 3.2)) return; const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2], r = rng(o.seed ?? 6), life = o.life ?? 3.2;
  ctx.save(); ctx.filter = `blur(${Math.max(2, 6 * k / 20)}px)`; for (let i = 0; i < (o.n ?? 22); i++) { const a = r() * TAU, sp = (8 + r() * 22) * k * 0.6, e = 1 - Math.pow(1 - Math.min(1, u / 1.4), 2);
    const x = C[0] + Math.cos(a) * sp * e * 1.6, y = C[1] + Math.sin(a) * sp * e * 0.35 - u * (6 + r() * 10) * k * 0.4, rad = (3 + r() * 5 + u * 3) * k * 0.6;
    ctx.globalAlpha = 0.42 * Math.min(1, u * 5) * (1 - u / life); ctx.fillStyle = o.col ?? (i % 3 ? '#8a7860' : '#a89880'); ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); }
  ctx.restore(); }
export function debris(ctx, cam, P, t0, t, o = {}) { const u = t - t0; if (u < 0 || u > 2.4) return; const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2], r = rng(o.seed ?? 11);
  ctx.save(); for (let i = 0; i < (o.n ?? 40); i++) { const vx = (r() - 0.5) * 30 * k * 0.5, vy = -(10 + r() * 22) * k * 0.5, g = 40 * k * 0.5; const x = C[0] + vx * u + (r() - 0.5) * 22 * k, y = C[1] + vy * u + g * u * u;
    ctx.fillStyle = r() < 0.5 ? '#3a2a1e' : '#6a5038'; const s = (0.25 + r() * 0.6) * k; ctx.fillRect(x - s / 2, y - s / 2, s, s); } ctx.restore(); }
/** water spraying from a broken pipe */
export function spray(ctx, cam, P, t0, t) { if (t < t0) return; const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2], r = rng(21); ctx.save();
  for (let i = 0; i < 70; i++) { const ph = ((t - t0) * 1.4 + i / 70) % 1, vx = (-2 + r() * 4) * k, vy = -(9 + r() * 4) * k; const x = C[0] + vx * ph, y = C[1] + vy * ph + 13 * k * ph * ph;
    ctx.fillStyle = `rgba(200,225,255,${0.75 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, 0.22 * k), 0, TAU); ctx.fill(); } ctx.restore(); }
/** sparks from a cut cable */
export function sparks(ctx, cam, P, t) { const C = cam.proj(P); if (C[2] < 1) return; const k = cam.F / C[2]; if (Math.sin(t * 23) + Math.sin(t * 7.3) < 0.6) return; const r = rng(Math.floor(t * 30));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.4, d = r() * 2.5 * k; ctx.strokeStyle = `rgba(255,${190 + r() * 60},110,0.9)`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(C[0], C[1]); ctx.lineTo(C[0] + Math.cos(a) * d, C[1] + Math.sin(a) * d); ctx.stroke(); }
  const g = ctx.createRadialGradient(C[0], C[1], 0, C[0], C[1], 3 * k); g.addColorStop(0, 'rgba(255,220,150,0.6)'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(C[0] - 3 * k, C[1] - 3 * k, 6 * k, 6 * k); ctx.restore(); }

/** people standing around the crater's rim (close-up): far side faces the camera, near side shows backs */
export function rimCrowd(o = {}) { const r = rng(o.seed ?? 41), P = [], [cx, cy] = CASTLE;
  for (let i = 0; i < (o.n ?? 120); i++) { const a = i % 3 ? (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 1.3 : r() * TAU, d = 1.08 + r() * r() * 0.35; const x = cx + Math.cos(a) * 28 * d, y = cy + Math.sin(a) * 20 * d; if (y < 150 && Math.abs(x) < 12) continue;
    const far = Math.sin(a) > 0.25, near = Math.sin(a) < -0.25; if (near && Math.abs(Math.cos(a)) < 0.75) continue; P.push(makePerson(x, y, 700 + i, { zone: 'rim', facing: far ? 1 : near ? -1 : 0, dir: Math.cos(a) > 0 ? -1 : 1, walk: false, react: ['shock', 'point', 'film', 'angry', 'confused', 'shock'][Math.floor(r() * 6)], emote: r() < 0.5 })); }
  return P.sort((a, b) => b.y - a.y); }
