// ship3d.mjs — the thieves' ship: a big container ship built as a real 3D model (metres; bow toward +x, the camera sees
// the port side at -y; waterline z = 0). Lofted hull with a raked, flared bow and a transom stern, red antifouling band
// and a white boot-top stripe, a 7-deck white superstructure with rows of lit windows, bridge wings, funnel, radar mast,
// container stacks fore and aft, an open hatch bay amidships (where the castle lands), two yellow pedestal cranes,
// navigation lights. Built once at the origin, then moved with shipFaces(x, y, o).
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
const { face, box, cyl, rng, TAU } = M;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const SHIP3 = { L: 330, B: 48, D: 30 };
/** the hatch bay amidships where the castle lands (ship-local x range) */
export const BAY = { x0: -20, x1: 46 };
export const bayCenter = () => [(BAY.x0 + BAY.x1) / 2, 0, SHIP3.D];

/** half-breadth of the hull at ship-local x and height z */
function hb(x, z) { const { L, B } = SHIP3; const h = B / 2;
  const bow0 = L / 2 - 70; if (x > bow0) { const rake = lerp(26, 0, Math.pow(clamp(z / 30), 0.7)); const tip = L / 2 - rake; const f = clamp((x - bow0) / (tip - bow0)); const k = lerp(1.35, 1.0, clamp(z / 30));
    return h * Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.2) * k)) * (f >= 1 ? 0 : 1); }
  const st0 = -L / 2 + 30; if (x < st0) { const g = clamp((x + L / 2) / 30); return h * (lerp(0.8, 1, Math.sqrt(g)) - (z < 6 ? (6 - z) / 6 * 0.25 * (1 - g) : 0)); }
  return h; }

let CACHE = null;
/** the whole ship at the origin: { F: faces, lights: [...], glows: [[x,y,z,r,col,a]], craneTip } */
export function shipModel(o = {}) { const key = o.night ? 'n' : 'd'; if (CACHE?.[key]) return CACHE[key];
  const N = !!o.night, { L, B, D } = SHIP3, F = [], G = [], r = rng(17);
  // ---------------- hull: lofted strips between stations and waterlines, both sides
  const xs = []; for (let x = -L / 2; x <= L / 2 + 0.01; x += (x > L / 2 - 70 || x < -L / 2 + 34 ? 5 : 22)) xs.push(Math.min(x, L / 2)); if (xs[xs.length - 1] < L / 2) xs.push(L / 2);
  const zs = [-1.5, 2.2, 3.0, 3.6, 6, 10, 14, 18, 22, 26, 28.6, D];
  const hullCol = z => (z < 2.5 ? '#8a2e26' : z < 3.4 ? '#eef0f2' : z > 28.6 ? '#33445e' : '#243450');
  const xEnd = z => L / 2 - lerp(26, 0, Math.pow(clamp(z / 30), 0.7));
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) { const za = zs[k], zb = zs[k + 1];
    const xa = Math.min(xs[i], xEnd(za)), xb = Math.min(xs[i + 1], xEnd(za)), xa2 = Math.min(xs[i], xEnd(zb)), xb2 = Math.min(xs[i + 1], xEnd(zb));
    for (const sd of [-1, 1]) { const P = (x, z) => [x, sd * hb(x, z), z];
      const pts = [P(xa, za), P(xb, za), P(xb2, zb), P(xa2, zb)]; const zm = (za + zb) / 2;
      F.push(face(pts, hullCol(zm), { two: true, gloss: zm > 3.4 ? 0.35 : 0.2, ...(zm > 3.4 && sd < 0 && xs[i + 1] - xs[i] > 10 ? { tex: 'metal', texSize: 5 } : {}), noShadow: true, ao: false })); } }
  // bulwark plating line + hull number marks (draft marks) near the bow and stern
  for (const sd of [-1]) for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; if (xb > L / 2 - 8) continue;
    F.push(face([[xa, sd * hb(xa, D) - 0.05, D - 1.2], [xb, sd * hb(xb, D) - 0.05, D - 1.2], [xb, sd * hb(xb, D) - 0.05, D - 0.9], [xa, sd * hb(xa, D) - 0.05, D - 0.9]], '#2c3a52', { noShadow: true, ao: false })); }
  // plating: faint horizontal welds and vertical frames on the port side
  for (const zz of [8, 14, 20, 26]) for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; if (xb > xEnd(zz) - 1) continue;
    F.push(face([[xa, -hb(xa, zz) - 0.04, zz - 0.06], [xb, -hb(xb, zz) - 0.04, zz - 0.06], [xb, -hb(xb, zz) - 0.04, zz + 0.06], [xa, -hb(xa, zz) - 0.04, zz + 0.06]], '#3a4a64', { noShadow: true, ao: false })); }
  for (let x = -L / 2 + 34; x < L / 2 - 72; x += 11) F.push(face([[x, -B / 2 - 0.04, 3.6], [x + 0.12, -B / 2 - 0.04, 3.6], [x + 0.12, -B / 2 - 0.04, D - 1.3], [x, -B / 2 - 0.04, D - 1.3]], '#2c3c56', { noShadow: true, ao: false }));
  // the name on the bow and the stern, draft marks
  const nameAt = (x0, w, z0, h, txt) => F.push({ ...face([[x0, -hb(x0, z0) - 0.06, z0], [x0 + w, -hb(x0 + w, z0) - 0.06, z0], [x0 + w, -hb(x0 + w, z0 + h) - 0.06, z0 + h], [x0, -hb(x0, z0 + h) - 0.06, z0 + h]], '#243450', { noShadow: true, ao: false }),
    paint: { fn: g => { g.save(); g.scale(1 / w, 1 / h); g.fillStyle = 'rgba(240,242,246,0.92)'; g.font = `900 ${h * 0.8}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width; if (tw > w * 0.96) { g.translate(w / 2, h / 2); g.scale(w * 0.96 / tw, 1); g.fillText(txt, 0, h * 0.04); } else g.fillText(txt, w / 2, h * 0.54); g.restore(); } } });
  for (const [x0, w, z0, h, txt] of [[L / 2 - 92, 40, 20, 5, 'PACIFIC TITAN'], [-L / 2 + 6, 26, 21, 3.6, 'PACIFIC TITAN']]) nameAt(x0, w, z0, h, txt);
  for (const xm of [L / 2 - 40, -L / 2 + 14]) for (let k = 0; k < 6; k++) F.push(face([[xm, -hb(xm, 4 + k * 2) - 0.06, 4 + k * 2], [xm + 0.9, -hb(xm, 4 + k * 2) - 0.06, 4 + k * 2], [xm + 0.9, -hb(xm, 4 + k * 2) - 0.06, 4.6 + k * 2], [xm, -hb(xm, 4 + k * 2) - 0.06, 4.6 + k * 2]], '#e8eaee', { noShadow: true, ao: false }));
  // transom
  { const pts = []; for (const z of zs) pts.push([-L / 2, -hb(-L / 2, z), z]); for (const z of [...zs].reverse()) pts.push([-L / 2, hb(-L / 2, z), z]); F.push(face(pts, '#18212f', { two: true, noShadow: true })); }
  // main deck and the raised forecastle
  const deckPts = xs.map(x => [Math.min(x, xEnd(D)), -hb(x, D), D]).concat([...xs].reverse().map(x => [Math.min(x, xEnd(D)), hb(x, D), D]));
  F.push(face(deckPts, '#4a3a34', { two: true, noShadow: true, ao: false }));
  const fx0 = L / 2 - 40; { const xs2 = xs.filter(x => x >= fx0); const top = xs2.map(x => [Math.min(x, xEnd(D)), -hb(x, D), D + 3.2]).concat([...xs2].reverse().map(x => [Math.min(x, xEnd(D)), hb(x, D), D + 3.2]));
    F.push(face(top, '#5a463c', { two: true, noShadow: true, ao: false }));
    for (let i = 0; i < xs2.length - 1; i++) for (const sd of [-1, 1]) { const a = xs2[i], b = xs2[i + 1]; F.push(face([[a, sd * hb(a, D), D], [b, sd * hb(b, D), D], [b, sd * hb(b, D), D + 3.2], [a, sd * hb(a, D), D + 3.2]], '#1b2638', { two: true, noShadow: true })); }
    F.push(face([[fx0, -hb(fx0, D), D], [fx0, hb(fx0, D), D], [fx0, hb(fx0, D), D + 3.2], [fx0, -hb(fx0, D), D + 3.2]], '#e8eaee', { two: true })); }
  // ---------------- container stacks (each stack split into 1–3 boxes of different colours = different containers)
  const CC = ['#b5382c', '#2a5a8c', '#d9962a', '#3a7a4a', '#7a3a7a', '#c8c8c4', '#2d8a9a', '#8a5a2a', '#1e4a6e', '#c0502a', '#e0c040', '#5a6a7a'];
  const bays = []; for (let x = -L / 2 + 62; x + 12.4 < BAY.x0 - 2; x += 13.2) bays.push(x); for (let x = BAY.x1 + 2; x + 12.4 < fx0 - 3; x += 13.2) bays.push(x);
  for (const bx of bays) { const rows = 16, w = 2.44, y0 = -rows * w / 2; const tiersMax = bx > BAY.x1 ? 5 + Math.floor(r() * 2) : 6 + Math.floor(r() * 2);
    for (let j = 0; j < rows; j++) { const tiers = Math.max(2, tiersMax - (j === 0 || j === rows - 1 ? Math.floor(r() * 3) : Math.floor(r() * 1.4))); let z = D, left = tiers;
      while (left > 0) { const n = Math.min(left, 1 + Math.floor(r() * 3)); const c = CC[Math.floor(r() * CC.length)]; const z1 = z + n * 2.6;
        F.push(...box(bx, y0 + j * w + 0.06, z, bx + 12.2, y0 + (j + 1) * w - 0.06, z1 - 0.06, c, { gloss: 0.25, grad: [0.82, 1.06] }));
        // the seams between containers on the side we see (a thin dark line every 2.6 m)
        if (j === 0) for (let q = 1; q < n; q++) F.push(face([[bx, y0 - 0.02, z + q * 2.6 - 0.05], [bx + 12.2, y0 - 0.02, z + q * 2.6 - 0.05], [bx + 12.2, y0 - 0.02, z + q * 2.6 + 0.05], [bx, y0 - 0.02, z + q * 2.6 + 0.05]], '#14181f', { noShadow: true, ao: false }));
        z = z1; left -= n; } }
    // lashing bridge between bays
    F.push(...box(bx - 0.5, -B / 2 + 1.5, D, bx - 0.1, B / 2 - 1.5, D + 4.5, '#8a9098', { noShadow: true })); }
  // the open hatch bay: hatch coaming + dark hold
  F.push(...box(BAY.x0, -20, D, BAY.x1, -19.4, D + 1.6, '#c8b040'), ...box(BAY.x0, 19.4, D, BAY.x1, 20, D + 1.6, '#c8b040'), ...box(BAY.x0, -20, D, BAY.x0 + 0.6, 20, D + 1.6, '#c8b040'), ...box(BAY.x1 - 0.6, -20, D, BAY.x1, 20, D + 1.6, '#c8b040'));
  F.push(face([[BAY.x0 + 0.6, -19.4, D + 0.2], [BAY.x1 - 0.6, -19.4, D + 0.2], [BAY.x1 - 0.6, 19.4, D + 0.2], [BAY.x0 + 0.6, 19.4, D + 0.2]], '#3a3430', { two: true, noShadow: true, ao: false }));
  // ---------------- superstructure (aft): 7 decks, bridge with wings, windows
  const sx0 = -L / 2 + 26, sx1 = -L / 2 + 48, sw = 36; let z = D;
  for (let d = 0; d < 7; d++) { const w = d === 6 ? sw + 14 : sw, x0 = sx0 + (d === 6 ? -1 : 0), x1 = sx1 + (d === 6 ? 2 : 0), z1 = z + 3.6;
    F.push(...box(x0, -w / 2, z, x1, w / 2, z1, d === 6 ? '#f2f4f6' : '#e9ecef', { gloss: 0.3, grad: [0.9, 1.04] }));
    F.push(...box(x0 - 0.3, -w / 2 - 0.3, z1 - 0.35, x1 + 0.3, w / 2 + 0.3, z1, '#c9ced6', { noShadow: true }));
    // windows on the port side (facing the camera) and the forward face
    const nW = d === 6 ? 14 : 9; for (let i = 0; i < nW; i++) { const lit = N && (d === 6 || r() < 0.62); const wx = lerp(x0 + 1.4, x1 - 2.6, i / (nW - 1));
      F.push(face([[wx, -w / 2 - 0.04, z + 1.2], [wx + (d === 6 ? 1.6 : 1.1), -w / 2 - 0.04, z + 1.2], [wx + (d === 6 ? 1.6 : 1.1), -w / 2 - 0.04, z + (d === 6 ? 3.0 : 2.5)], [wx, -w / 2 - 0.04, z + (d === 6 ? 3.0 : 2.5)]], lit ? (r() < 0.3 ? '#ffe0a0' : '#fff0c8') : '#27344a', lit ? { emit: 1.0, noShadow: true } : { gloss: 0.9, sky: 0.5, noShadow: true })); }
    const nF = d === 6 ? 16 : 10; for (let i = 0; i < nF; i++) { const lit = N && (d === 6 || r() < 0.5); const wy = lerp(-w / 2 + 1.5, w / 2 - 3, i / (nF - 1));
      F.push(face([[x1 + 0.04, wy, z + 1.2], [x1 + 0.04, wy + 1.4, z + 1.2], [x1 + 0.04, wy + 1.4, z + (d === 6 ? 3.0 : 2.5)], [x1 + 0.04, wy, z + (d === 6 ? 3.0 : 2.5)]], lit ? '#ffeec0' : '#27344a', lit ? { emit: 1.0, noShadow: true } : { gloss: 0.9, sky: 0.5, noShadow: true })); }
    z = z1; }
  // bridge roof, radar mast, radar, antennas
  F.push(...box(sx0 - 1, -sw / 2 - 7, z, sx1 + 2, sw / 2 + 7, z + 0.6, '#d8dce2'));
  const mx = sx0 + 12; F.push(...MD.beam([mx, 0, z + 0.6], [mx, 0, z + 9], 0.5, 0.5, '#f0f2f4'), ...MD.beam([mx - 3, 0, z + 6], [mx + 3, 0, z + 6], 0.3, 0.3, '#f0f2f4'));
  F.push(...box(mx - 3.2, -0.3, z + 9.2, mx + 3.2, 0.3, z + 9.7, '#2a2e36')); for (const dy of [-6, 6]) F.push(...cyl([mx, dy, z + 0.6], [mx, dy, z + 4], 0.12, 5, '#cfd3da', { caps: false }));
  // funnel (aft of the superstructure), company band
  const fxc = -L / 2 + 18; F.push(...M.frustum(fxc, 0, D, D + 36, 10, 8, 8, 6.5, '#e9ecef', { gloss: 0.3 }), ...M.frustum(fxc, 0, D + 28, D + 33, 8.4, 6.9, 8.1, 6.6, '#c0302a', { gloss: 0.4 }), ...M.frustum(fxc, 0, D + 33, D + 37, 8.1, 6.6, 7.9, 6.4, '#1a1c22'));
  // lifeboat (orange) on the port side under the bridge wing
  F.push(...M.ellipsoid([sx0 + 8, -sw / 2 - 2.2, D + 8], [4.2, 1.4, 1.3], 10, 6, '#f07a20', { gloss: 0.6 }));
  // stern mast with the ensign silhouette
  F.push(...cyl([-L / 2 + 3, 0, D], [-L / 2 + 3, 0, D + 14], 0.25, 6, '#2a2e36'));
  // ---------------- cranes at the bay (yellow pedestals, booms over the bay)
  const crane = (cx, cy, yaw, tilt) => { const C = []; C.push(...cyl([cx, cy, D], [cx, cy, D + 12], 1.6, 12, '#e2ad22', { gloss: 0.5 }), ...box(cx - 3, cy - 2.5, D + 12, cx + 3, cy + 2.5, D + 17, '#e8b42a', { gloss: 0.4 }));
    const tip = [cx + Math.cos(yaw) * Math.cos(tilt) * 34, cy + Math.sin(yaw) * Math.cos(tilt) * 34, D + 15 + Math.sin(tilt) * 34];
    C.push(...MD.beam([cx, cy, D + 15], tip, 1.1, 1.1, '#e8b42a', { gloss: 0.5 }), ...MD.beam([cx - 1, cy, D + 17], tip, 0.15, 0.15, '#4a4a50'));
    C.push(...cyl(tip, [tip[0], tip[1], tip[2] - 9], 0.08, 4, '#2a2a30', { caps: false }), ...box(tip[0] - 0.7, tip[1] - 0.7, tip[2] - 10.4, tip[0] + 0.7, tip[1] + 0.7, tip[2] - 9, '#2a2a30'));
    return { C, tip }; };
  const c1 = crane(BAY.x1 + 4, -B / 2 + 4, Math.PI * 0.92, 0.75), c2 = crane(BAY.x0 - 4, B / 2 - 4, -Math.PI * 0.12, 0.62);
  F.push(...c1.C, ...c2.C);
  // anchor and hawse pipe on the bow (port)
  F.push(...box(L / 2 - 26, -hb(L / 2 - 26, 20) - 0.15, 19, L / 2 - 22, -hb(L / 2 - 26, 20) - 0.05, 24, '#2a2e36'));
  // ---------------- lights: navigation (red port, green starboard, white masthead), deck floods, window glow
  const lights = [], glows = [];
  if (N) { glows.push([sx1 + 1, -sw / 2 - 7, z - 1.5, 2.2, '#ff2a2a', 0.85], [sx1 + 1, sw / 2 + 7, z - 1.5, 2.2, '#2aff6a', 0.6], [mx, 0, z + 10.5, 2.6, '#ffffff', 0.9], [L / 2 - 6, 0, D + 14, 2.4, '#ffffff', 0.8], [-L / 2 + 3, 0, D + 15, 2.0, '#ffffff', 0.7]);
    F.push(...cyl([L / 2 - 6, 0, D + 3.2], [L / 2 - 6, 0, D + 14], 0.3, 6, '#d8dce2'));
    for (const x of [-L / 2 + 70, BAY.x0 - 6, BAY.x1 + 6, L / 2 - 50]) { F.push(...cyl([x, -B / 2 + 2, D], [x, -B / 2 + 2, D + 22], 0.35, 6, '#c8ccd4', { caps: false }), ...box(x - 1, -B / 2 + 1.4, D + 21.6, x + 1, -B / 2 + 2.6, D + 22.4, '#fff2cc', { emit: 1.2, noShadow: true })); glows.push([x, -B / 2 + 2, D + 22, 5, '#ffe8b0', 0.4]); lights.push({ p: [x, -B / 2 - 8, D + 18], col: [1, 0.88, 0.66], I: 1.3, r: 55 }); }
    for (let x = -L / 2 + 50; x < L / 2 - 20; x += 9) glows.push([x, -hb(x, D) - 0.3, D + 1.2, 0.9, '#ffd890', 0.45]);
    lights.push({ p: [sx1 + 8, -30, D + 24], col: [1, 0.9, 0.7], I: 0.8, r: 50 }); }
  const out = { F, lights, glows, craneTip: c1.tip };
  CACHE = { ...(CACHE ?? {}), [key]: out }; return out; }

/** the ship placed at (x, y), optional heave (z), roll (rad, about x) and pitch (rad, about y) */
export function shipFaces(x, y, o = {}) { const S = shipModel(o); const roll = o.roll ?? 0, pitch = o.pitch ?? 0, hz = o.heave ?? 0;
  const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const tf = p => { let [px, py, pz] = p; const y1 = py * cr - pz * sr, z1 = py * sr + pz * cr; const x2 = px * cp + z1 * sp, z2 = -px * sp + z1 * cp; return [x + x2, y + y1, z2 + hz]; };
  const mv = a => a.map(F => ({ ...F, p: F.p.map(tf) }));
  return { F: mv(S.F), lights: S.lights.map(l => ({ ...l, p: tf(l.p) })), glows: S.glows.map(([gx, gy, gz, ...rest]) => [...tf([gx, gy, gz]), ...rest]), craneTip: tf(S.craneTip), tf }; }

/** water effects in screen space: bow wave, side foam and the wake behind a moving ship (v in m/s) */
export function wake(ctx, cam, x, y, v, t, o = {}) { if (Math.abs(v) < 0.2) return; const { L, B } = SHIP3; const k = clamp(Math.abs(v) / 25); const dir = Math.sign(v);
  ctx.save(); const r = rng(Math.floor(t * 12));
  const P = (px, py) => cam.proj([x + px, y + py, 0.2]);
  // white foam along the waterline near the bow and a spreading V behind the stern
  for (let i = 0; i < 120; i++) { const u = i / 120; const px = dir * (L / 2 - u * 60) , py = -hb(px * dir, 1) - 1 - r() * 2.5; const S = P(px, py); if (S[2] < 1) continue; const kk = cam.F / S[2];
    ctx.fillStyle = `rgba(235,242,250,${(0.55 - u * 0.4) * k})`; ctx.beginPath(); ctx.ellipse(S[0], S[1], (1.2 + r() * 2.5) * kk, (0.3 + r() * 0.4) * kk, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 260; i++) { const u = r(), d = u * (o.wakeLen ?? 260); const px = -dir * (L / 2 + d), spread = 6 + d * 0.32; const py = (r() < 0.5 ? -1 : 1) * spread * (0.7 + r() * 0.3); const S = P(px, py + (r() - 0.5) * 3); if (S[2] < 1) continue; const kk = cam.F / S[2];
    ctx.fillStyle = `rgba(225,235,245,${0.45 * (1 - u) * k})`; ctx.beginPath(); ctx.ellipse(S[0], S[1], (1.5 + r() * 4) * kk, (0.25 + r() * 0.35) * kk, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 90; i++) { const u = r(), d = u * 160; const S = P(-dir * (L / 2 + d), (r() - 0.5) * (B * 0.6 + d * 0.08)); if (S[2] < 1) continue; const kk = cam.F / S[2];
    ctx.fillStyle = `rgba(210,225,240,${0.35 * (1 - u) * k})`; ctx.beginPath(); ctx.ellipse(S[0], S[1], (2 + r() * 5) * kk, (0.3 + r() * 0.5) * kk, 0, 0, TAU); ctx.fill(); }
  ctx.restore(); }

/** light reflections of the ship's lit windows / lamps on the water: vertical shimmering streaks */
export function reflections(ctx, cam, glows, t, o = {}) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, z, rr, col, a] of glows) { const S = cam.proj([x, y, z]), W0 = cam.proj([x, y, 0]); if (S[2] < 1) continue; const kk = cam.F / S[2]; const c = M.hex(col);
    const len = (W0[1] - S[1]) * 0.9; for (let i = 0; i < 9; i++) { const yy = W0[1] + i / 9 * len * 0.8, w = (0.6 + Math.sin(t * 3 + i * 1.7 + x) * 0.4) * rr * kk * 0.5;
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a * 0.22 * (1 - i / 9)})`; ctx.fillRect(S[0] - w / 2 + Math.sin(t * 2 + i) * kk * 0.4, yy, w, Math.max(1, kk * 0.35)); } }
  ctx.restore(); }
