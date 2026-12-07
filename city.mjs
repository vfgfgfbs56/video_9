// city.mjs — the 9 de Julio in real 3D. Two camera views, both standing on a sidewalk with the road running ACROSS:
//   street — on the near sidewalk of the avenue (characters' ground at screen y ≈ 930): lanes with traffic, the median with
//            jacarandas, the Plaza de la República with the Obelisco far behind (screen x ≈ 1180), the buildings beyond;
//   plaza  — on the plaza itself, looking at the place of the Obelisco (or the pit it left) with the far road behind it.
import * as M from './m3d.mjs';
import * as D from './models3d.mjs';
const { face, box, rng } = M;

export const OBX = 23.6, OBY = 150;              // the Obelisco
export const CURB = 6.3;
export const LANES = [8.0, 11.3, 14.6, 17.9, 21.2, 24.5];
export const LANES_FAR = [36.5, 39.8, 43.1, 46.4, 49.7, 53.0];
export const RING = 137;                          // the lane passing in front of the Obelisco (opening / finale)
export const MEDIAN = [27.0, 33.5];
export const VIEWS = {
  street: { pos: [0, 0, 1.0], f: 1400, cx: 960, cy: 640 },
  plaza: { pos: [OBX, OBY - 15, 1.7], f: 1400, cx: 960, cy: 520 },
  opening: { pos: [OBX - 8, 0, 1.75], f: 1900, cx: 960, cy: 860 },
};
export const camOf = (view = 'street') => M.camera(VIEWS[view] ?? view);
const vis = (d, view) => 0.75 * Math.max(1, d - (VIEWS[view]?.pos?.[1] ?? 0)) + 8;
export const envOf = time => ({ ...M.ENV[time === 'fiesta' ? 'night' : time] });

/** the static world. o: { time: 'day'|'dawn'|'night'|'fiesta'|'storm', ob: 'stand'|'hole'|'none', view, ring (road in front
 *  of the Obelisco), tape (police tape around the pit) }. Returns { ground, far, mid, trees, lamps, night } — far = everything
 *  behind the median (plaza, Obelisco, buildings), mid = the median (kerbs, lamps, traffic lights). */
export function avenueWorld(o = {}) {
  const time = o.time ?? 'day', night = time === 'night' || time === 'fiesta' || time === 'storm', ob = o.ob ?? 'stand', view = o.view ?? 'street'; const r = rng(o.seed ?? 23);
  const ground = [], far = [], mid = [];
  const pave = night ? '#3e3b40' : time === 'dawn' ? '#9a908a' : '#aca59b', asph = night ? '#24242c' : time === 'dawn' ? '#5e5a62' : '#6a6a72', joint = night ? '#343136' : '#938c82';
  const cxv = VIEWS[view].pos[0];
  const streetLike = view === 'street' || view === 'opening';
  if (streetLike) {
    const sw = face([[-40, -2, 0.15], [40, -2, 0.15], [40, CURB, 0.15], [-40, CURB, 0.15]], pave, { ao: false }); const kids = [];
    for (let y = 0.3; y < CURB - 0.1; y += 0.3) kids.push(face([[-40, y, 0.152], [40, y, 0.152], [40, y + 0.025, 0.152], [-40, y + 0.025, 0.152]], joint, { ao: false }));
    for (let x = -12; x < 12; x += 0.3) kids.push(face([[x, -2, 0.152], [x + 0.025, -2, 0.152], [x + 0.025, CURB, 0.152], [x, CURB, 0.152]], joint, { ao: false }));
    sw.kids = kids; ground.push(sw);
    ground.push(face([[-80, CURB, 0], [80, CURB, 0], [80, 60, 0], [-80, 60, 0]], asph, { ao: false }));
    ground.push(face([[-40, CURB, 0], [40, CURB, 0], [40, CURB, 0.15], [-40, CURB, 0.15]].reverse(), night ? '#6a6670' : '#dcd6cc', { ao: false, two: true }));
    const dash = y => { const L = vis(y, view) + 6; for (let x = -L; x < L; x += 9) ground.push(face([[x, y - 0.075, 0.01], [x + 3, y - 0.075, 0.01], [x + 3, y + 0.075, 0.01], [x, y + 0.075, 0.01]], night ? '#8a8a8a' : '#f0f0ea', { ao: false })); };
    for (const y of [9.65, 12.95, 16.25, 19.55, 22.85, 38.15, 41.45, 44.75, 48.05, 51.35]) dash(y);
    for (const y of [MEDIAN[0] - 0.4, MEDIAN[1] + 0.4, 55.6]) { const L = vis(y, view) + 6; ground.push(face([[-L, y - 0.08, 0.01], [L, y - 0.08, 0.01], [L, y + 0.08, 0.01], [-L, y + 0.08, 0.01]], night ? '#9a8a50' : '#f2d040', { ao: false })); }
    { const L = vis(30, view) + 10; mid.push(...box(-L, MEDIAN[0], 0, L, MEDIAN[1], 0.2, night ? '#5a5a5e' : '#c8c4bc', { topCol: night ? '#22382a' : '#5f9a48', ao: false })); }
    { const L = vis(58, view) + 10; far.push(...box(-L, 56, 0, L, 60, 0.18, pave, { ao: false })); }
    if (view === 'street') { for (const lx of [-34, 34, 70]) { mid.push(...D.streetLamp(lx, 30, { night, side: -1, h: 9 })); mid.push(...D.streetLamp(lx + 1, 30.5, { night, side: 1, h: 9 })); }
    mid.push(...D.trafficLight(-9.5, MEDIAN[0] + 0.4, {}), ...D.trafficLight(16, MEDIAN[0] + 0.4, {})); }
  }
  // the plaza: paving, optional ring road in front of the Obelisco, the oval lawn, the Obelisco or its pit
  ground.push(face([[-300, view === 'plaza' ? 100 : 56, 0.005], [320, view === 'plaza' ? 100 : 56, 0.005], [320, 176, 0.005], [-300, 176, 0.005]], night ? '#3a3840' : time === 'dawn' ? '#9a908a' : '#b5aea4', { ao: false }));
  if (view === 'plaza') { const sw = ground[ground.length - 1]; sw.kids = []; for (let y = 120; y < 143; y += 0.5) sw.kids.push(face([[cxv - 30, y, 0.007], [cxv + 30, y, 0.007], [cxv + 30, y + 0.03, 0.007], [cxv - 30, y + 0.03, 0.007]], joint, { ao: false }));
    for (let x = cxv - 14; x < cxv + 14; x += 0.5) sw.kids.push(face([[x, 120, 0.007], [x + 0.03, 120, 0.007], [x + 0.03, 143, 0.007], [x, 143, 0.007]], joint, { ao: false })); }
  if (o.ring) { ground.push(face([[-300, RING - 4, 0.008], [320, RING - 4, 0.008], [320, RING + 4, 0.008], [-300, RING + 4, 0.008]], asph, { ao: false }));
    for (let x = -300; x < 320; x += 9) ground.push(face([[x, RING - 0.07, 0.01], [x + 3, RING - 0.07, 0.01], [x + 3, RING + 0.07, 0.01], [x, RING + 0.07, 0.01]], night ? '#8a8a8a' : '#f0f0ea', { ao: false })); }
  const P = D.plaza(OBX, OBY, { night, hole: ob === 'hole', tape: !!o.tape, rx: 30, ry: 8 }); ground.push(...P.ground); far.push(...P.solids);
  if (ob === 'stand') far.push(...D.obelisco(OBX, OBY, { night }));
  ground.push(face([[-400, 178, 0.006], [400, 178, 0.006], [400, 205, 0.006], [-400, 205, 0.006]], asph, { ao: false }));
  for (const y of [184.75, 191.5, 198.25]) for (let x = -400; x < 400; x += 9) ground.push(face([[x, y - 0.07, 0.008], [x + 3, y - 0.07, 0.008], [x + 3, y + 0.07, 0.008], [x, y + 0.07, 0.008]], night ? '#8a8a8a' : '#f0f0ea', { ao: false }));
  ground.push(face([[-400, 205, 0.007], [400, 205, 0.007], [400, 330, 0.007], [-400, 330, 0.007]], pave, { ao: false }));
  // buildings on the far side (classic stone, brick, modern glass), lower around the Obelisco so it stands against the sky
  const signs = [['LUCES', '#e8323c'], ['TANGO', '#2a6ad8'], ['CAFÉ', '#14a85a'], ['TEATRO', '#e8822a']]; let si = 0;
  let x = -300, k = 0, lastSign = -1e9; while (x < 360) { const w = 14 + r() * 20, dOb = Math.abs(x + w / 2 - OBX); const tall = dOb > 70 && r() < 0.25; const h = dOb < 45 ? 18 + r() * 14 : tall ? 55 + r() * 30 : 22 + r() * 26, y0 = 225 + r() * 14; const glass = r() < 0.18;
    const sign = dOb < 140 && dOb > 30 && h < 50 && r() < 0.55 && si < signs.length && x - lastSign > 45 ? { text: signs[si][0], col: signs[si++][1], hh: 6.5 } : null;
    if (sign) lastSign = x; far.push(...D.building(x, y0, x + w, y0 + 22, h, { seed: 100 + k, night, glass, sideVisible: x + w < cxv - 30 ? 'right' : x > cxv + 60 ? 'left' : null, sign, lit: night ? 0.45 : 0 }));
    x += w + (r() < 0.25 ? 8 + r() * 6 : 0.4); k++; }
  x = -420; while (x < 460) { const w = 20 + r() * 30, dOb = Math.abs(x + w / 2 - OBX); const h = dOb < 50 ? 26 + r() * 16 : 40 + r() * 55; far.push(...D.building(x, 300 + r() * 30, x + w, 340, h, { seed: 500 + k, night, glass: r() < 0.35, lit: night ? 0.35 : 0 })); x += w + 2 + r() * 10; k++; }
  for (const lx of [-40, -10, 60, 90]) far.push(...D.streetLamp(lx, 176, { night, side: 1, h: 9 }));
  if (view === 'plaza') for (const sd of [-1, 1]) far.push(...D.streetLamp(OBX + sd * 11, OBY - 3, { night, side: -sd, h: 6 }));
  const trees = [];
  if (view === 'street') for (let i = -6; i <= 6; i++) { const tx = i * 19 + 8 + (r() - 0.5) * 4; if (tx > -2 && tx < 13) continue; trees.push({ x: tx, y: 30 + (r() - 0.5) * 2, h: 8 + r() * 2, seed: 3 + (i & 7), mid: true }); }
  for (let i = -12; i <= 12; i++) { const tx = i * 18 + (r() - 0.5) * 6; if (view === 'plaza' && Math.abs(tx - OBX) < 16) continue; trees.push({ x: tx, y: 207, h: 11 + r() * 3, seed: 20 + (i & 7) }); }
  const lamps = view === 'plaza' ? [[OBX - 9.2, OBY - 3, 6.1], [OBX + 9.2, OBY - 3, 6.1], [-40, 177.8, 9.1], [90, 177.8, 9.1]] : view === 'street' ? [[-34, 28.2, 9.1], [-33, 32.3, 9.1], [34, 28.2, 9.1], [35, 32.3, 9.1], [70, 28.2, 9.1], [71, 32.3, 9.1], [-12, 3, 8.5], [14, 3, 8.5]] : [[-40, 177.8, 9.1], [-10, 177.8, 9.1], [60, 177.8, 9.1], [90, 177.8, 9.1]];
  return { ground, far, mid, trees, lamps, night, time, view };
}

/** traffic flowing both ways at time t. o: { view, night, lanes, n, skip(x, lane) } */
export function traffic(t, o = {}) {
  const night = !!o.night, F = []; const r = rng(o.seed ?? 5); const view = o.view ?? 'street', cx = VIEWS[view].pos[0];
  const lanes = o.lanes ?? (view === 'street' || (view === 'opening' && false) ? [LANES[1], LANES[3], LANES[5], LANES_FAR[0], LANES_FAR[2], LANES_FAR[4]] : [181.4, 188.1, 194.9, 201.6]);
  const per = o.per ?? 2; let i = 0;
  for (const lane of lanes) { const dir = (lane < 100 ? lane < 30 : lane < 191.5) ? 1 : -1; const sp = 9 + r() * 6; const span = 2 * vis(lane, view) + 40; const off = r() * span;
    for (let j = 0; j < per; j++) { const xx = ((off + j * span / per + t * sp) % span) - span / 2; const x = cx + (dir > 0 ? xx : -xx); i++; if (o.skip && o.skip(x, lane)) continue;
      F.push(...D.car(x, lane, { dir, seed: 40 + i * 7, taxi: r() < 0.3, night })); } }
  return F;
}

// ---------------------------------------------------------------- drawing (shared by the set layers and the dev harness)
const SPLIT = { street: 55.5, plaza: 177, opening: 177 };
const minY = F => Math.min(...F.p.map(p => p[1]));
/** draw the static part of the world: part 'back' (ground + everything behind the traffic) or 'front' */
export function drawStatic(ctx, W, part, o = {}) {
  const cam = o.cam ?? camOf(W.view), env = { ...envOf(o.env ?? W.time), ...(o.envOver ?? {}) }; if (W.night && W.lights) env.lights = W.lights;
  const split = SPLIT[W.view] ?? 177; const all = [...W.far, ...W.mid];
  const sel = part === 'back' ? all.filter(F => minY(F) >= split) : all.filter(F => minY(F) < split);
  M.render(ctx, cam, sel, { env, ground: part === 'back' ? W.ground : null, shadowBlur: 2 });
  const tr = W.trees.filter(t => (part === 'back') === (t.y >= split)).sort((a, b) => b.y - a.y);
  for (const t of tr) { const S = cam.proj([t.x, t.y, 0]); if (S[2] < 1) continue; const H = cam.F * t.h / S[2]; if (S[0] < -400 || S[0] > 2400) continue; o.tree?.(ctx, S[0], S[1], H, t.seed, W.night); }
  if (W.night && part === 'front' && W.view === 'street') pool(ctx, cam, [0, 4.2, 0.15], 10, 0.16);
  if (W.night) { for (const L of W.lamps) { const S = cam.proj(L); if (part === 'back' ? L[1] < split : L[1] >= split) continue; M.glowAt(ctx, cam, L, 2.2, '#ffd8a0', 0.55); pool(ctx, cam, [L[0] + (W.view === 'plaza' ? Math.sign(OBX - L[0]) * 4 : 0), L[1] + (W.view === 'plaza' ? 3 : 0), 0], W.view === 'plaza' ? 10 : 7, W.view === 'plaza' ? 0.3 : 0.22); } }
}
/** a warm pool of light on the ground (projected ellipse) */
export function pool(ctx, cam, P, rM, a = 0.25, col = '255,210,150') { const S = cam.proj(P); if (S[2] < 0.5) return; const A = cam.proj([P[0] + rM, P[1], P[2]]), B = cam.proj([P[0], P[1] - Math.min(rM, P[1] - cam.C[1] - 0.6), P[2]]);
  const rx = Math.abs(A[0] - S[0]), ry = Math.max(2, Math.abs(B[1] - S[1])); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(S[0], S[1]); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx); ctx.restore(); }
/** traffic of one group ('far' = behind the split / beyond the median, 'near'), with headlight glows at night */
export function drawTraffic(ctx, W, t, group, o = {}) {
  const cam = o.cam ?? camOf(W.view), env = envOf(o.env ?? W.time); const split = W.view === 'street' ? 30 : W.view === 'opening' ? 170 : 1e9;
  const all = o.lanes ?? (W.view === 'opening' ? [181.4, 188.1, 194.9, 201.6] : W.view === 'street' ? [LANES[1], LANES[3], LANES[5], LANES_FAR[0], LANES_FAR[2], LANES_FAR[4]] : [181.4, 188.1, 194.9, 201.6]);
  const lanes = all.filter(l => (group === 'far') === (l >= split)); if (!lanes.length) return;
  const F = traffic(t, { view: W.view, night: W.night, lanes, per: o.per, skip: o.skip, seed: o.seed });
  M.render(ctx, cam, F, { env, shadowBlur: 0 });
  if (W.night) { for (const f of F) if (f.m.emit > 1.2) { const c = f.p.reduce((s, p) => M.add(s, p), [0, 0, 0]).map(v => v / f.p.length); M.glowAt(ctx, cam, c, 0.9, f.c[0] > 200 && f.c[1] < 100 ? '#ff3a2a' : '#fff0c8', 0.45); } }
}
