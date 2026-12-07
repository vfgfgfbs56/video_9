// finale.mjs — the return in real 3D (camera 'opening', the telephoto from the near sidewalk): the crane is waiting by the
// empty plaza, the long truck pulls up with the Obelisco on its deck, the riggers strap it, the crane tilts it up (its foot
// sliding along the deck, like a real tilt-up), swings it over the hole with a slight wobble and lowers it in. Then the
// crowd celebrates around it. Two phases: A = the beat before the dialogue, B = during "¡Justo a tiempo!".
import * as M from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as CITY from './city.mjs';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)); const lerp = (a, b, u) => a + (b - a) * u; const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const { OBX, OBY, RING } = CITY;
export const FA = 3.4;   // phase A length (s); phase B times are + FA
const T = { arrive0: 0, arrive1: 1.8, strap0: 1.7, strap1: 2.3, lift0: 2.3, vert: FA + 1.5, swing0: FA + 1.55, swing1: FA + 2.9, lower0: FA + 2.9, land: FA + 3.9, release: FA + 4.2 };
const A_ATT = 45;                       // the strap (hook point) is 45 m up the shaft from the foot
const NX = OBX - 12;                    // the truck stops with its nose here
const DECK = MD.TRUCK_DECK + 3.4;       // the shaft's axis height when lying on the deck
const PICK = [NX + 15, RING];           // where the hook picks it up
const CRANE = [OBX + 38, OBY + 4], BOOM = 76;
export const truckNose = t => t >= T.arrive1 ? NX : lerp(OBX + 170, NX, 1 - (1 - clamp((t - T.arrive0) / (T.arrive1 - T.arrive0))) ** 2.4);
/** the obelisk pose at time t: hook point P, tilt angle (π/2 = lying, tip towards -x), foot B */
export function pose(t) {
  if (t < T.lift0) { const nx = truckNose(t); const B = [nx + 15 + A_ATT, RING, DECK]; return { ang: Math.PI / 2, B, P: [B[0] - A_ATT, RING, DECK], hang: false }; }
  // tilt-up: the hook rises straight above PICK, the foot slides along the deck towards it
  const uL = clamp((t - T.lift0) / (T.vert - T.lift0)); const Pz = lerp(DECK, DECK + A_ATT + 0.4, sm(uL) * 0.85 + uL * 0.15);
  let ang = Math.acos(clamp((Pz - DECK) / A_ATT, -1, 1)); let P = [PICK[0], PICK[1], Pz];
  if (t >= T.vert) { ang = 0; const us = sm((t - T.swing0) / (T.swing1 - T.swing0)); P = [lerp(PICK[0], OBX, us), lerp(PICK[1], OBY, us), DECK + A_ATT + 0.4];
    const ul = sm((t - T.lower0) / (T.land - T.lower0)); P[2] -= ul * DECK;
    // a slight pendulum wobble while it swings, damped out before it touches down
    const w = t < T.land ? 0.035 * Math.sin((t - T.vert) * 5.2) * Math.exp(-(t - T.vert) * 0.6) * (1 - ul * 0.8) : 0; ang = w; }
  const u = [-Math.sin(ang), 0, Math.cos(ang)]; const B = [P[0] - u[0] * A_ATT, P[1], P[2] - u[2] * A_ATT];
  return { ang, B, P, hang: true };
}
export function craneFaces(t, night) { const p = pose(t); const tx = CRANE[0] - 1.5, ty = CRANE[1];
  const hook = p.hang ? p.P : [PICK[0], PICK[1], DECK + 14];
  const dx = hook[0] - tx, dy = hook[1] - ty, slew = Math.atan2(dy, dx); const reach = Math.hypot(dx, dy) - 1.2; const luff = Math.acos(clamp(reach / BOOM, -1, 1));
  return MD.crane(CRANE[0], CRANE[1], { slew, luff, len: BOOM, night }); }
/** the faces: obelisk (+ straps), truck, crane; o.people adds the crowd after the landing */
export function finaleFaces(t, o = {}) { const night = o.night ?? true; const p = pose(t); const F = [];
  let ob = MD.obelisco(0, 0, { night }); ob = M.rotY(ob, -p.ang, [0, 0, 0]); F.push(...M.translate(ob, p.B));
  // straps: two bands round the shaft at the hook point
  if (t > T.strap0 && t < T.release + 0.3) { const a = clamp((t - T.strap0) / (T.strap1 - T.strap0)); const u = [-Math.sin(p.ang), 0, Math.cos(p.ang)];
    for (const d of [-0.6, 0.6]) { const c = M.add(p.B, M.mul(u, A_ATT + d)); const w = 6.8 - 3.35 * ((A_ATT - 0.55) / 63.4) + 0.2; let s = M.cbox(0, 0, -0.18, w, w, 0.36, '#f08a1a', { gloss: 0.3 }); s = M.rotY(s, -p.ang, [0, 0, 0]); if (a > 0.2) F.push(...M.translate(s, c)); } }
  F.push(...MD.longTruck(truckNose(t), RING, { len: 62, night, spin: t < T.arrive1 ? -truckNose(t) / 0.55 : 0 }));
  const cr = craneFaces(t, night); F.push(...cr.faces);
  if (o.people && t > T.land - 0.2) F.push(...crowd(t));
  return { F, tip: cr.tip, pose: p };
}
/** the crowd running in and cheering around the plaza (after the landing) */
export function crowd(t, n = 46) { const r = M.rng(31); const F = []; const u = clamp((t - T.land) / 1.2);
  for (let i = 0; i < n; i++) { const a = -Math.PI * (0.08 + r() * 0.84), R = 16 + r() * 16; const x1 = OBX + Math.cos(a) * R * 1.4, y1 = OBY + Math.sin(a) * R * 0.85 - 4; const x0 = x1 + (r() - 0.5) * 30, y0 = y1 - 18 - r() * 12;
    const k = sm(u * (1.2 + r() * 0.6)); F.push(...MD.person(lerp(x0, x1, k), lerp(y0, y1, k), { seed: i, t, jump: k > 0.8, cheer: k > 0.6, flag: i % 4 === 0 ? (i % 8 ? 'ARG' : 'URY') : false, scale: 1.05 })); }
  return F; }
/** the cable from the boom tip to the hook, and the rigging lines down to the straps */
export function craneCables(ctx, cam, t, tip, p) { const hook = p.hang ? p.P : [PICK[0], PICK[1], DECK + 14 + Math.sin(t * 3) * 0.3];
  const top = t > T.release ? [hook[0], hook[1], hook[2] + (t - T.release) * 14] : hook;
  MD.cable(ctx, cam, tip, [top[0], top[1], top[2] + 2.5], 3);
  const hb = cam.proj([top[0], top[1], top[2] + 2.2]); ctx.fillStyle = '#f2b21a'; ctx.beginPath(); ctx.arc(hb[0], hb[1], Math.max(2, 0.6 * cam.F / hb[2]), 0, Math.PI * 2); ctx.fill();
  if (t > T.strap1 && t < T.release) { const u = [-Math.sin(p.ang), 0, Math.cos(p.ang)]; for (const d of [-0.6, 0.6]) for (const s of [-1, 1]) { const c = M.add(p.B, M.mul(u, A_ATT + d)); MD.cable(ctx, cam, [top[0], top[1], top[2] + 2.2], [c[0], c[1] + s * 1.6, c[2]], 1.6, '#2a2a2a'); } } }
export const FT = T;
