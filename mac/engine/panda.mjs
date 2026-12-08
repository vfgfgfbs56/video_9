// panda.mjs — "Pancho", the bipedal panda detective (tweed Inverness coat, deerstalker, magnifier). Origin = between the feet (bottom). Height ≈ 330 px at s=1.
// Pose = hand targets solved with 2-bone IK; expressions swap instantly with a 6-frame squash "pop".
import { clamp, lerp, ease, noise1, rng, hashStr, track, TAU, rgba, shade, mix, THEME } from './core.mjs';
import { PAL, INK_W, INK, ell, circ, rr, poly, blob, paint, stroke, groundShadow, crescent, text, star, drawSteam } from './draw.mjs';
import { el, FPS } from './anim.mjs';

const C = { W: PAL.pandaWhite, B: PAL.pandaBlack, S: PAL.pandaShade, ink: PAL.ink,
  // detective tweed suit (Inverness coat + deerstalker): our own colourway
  coat: '#a8774a', coatShade: '#8a5e38', cape: '#96693f', check1: 'rgba(110,70,40,.35)', check2: 'rgba(225,185,135,.22)',
  brass: '#e2b24a', brassShade: '#b8862c', glass: 'rgba(214,242,255,.5)', handle: '#5a3a22', cravat: PAL.teal };
export const PANDA_H = 330;
const SH = { L: [-54, -152], R: [54, -152] };          // shoulders
const UP = 50, LO = 46;                                // arm segment lengths

// hand targets relative to origin, for the panda's RIGHT (screen-right when facing=1) and LEFT arms.
// bend: +1 elbow bends outward/down, -1 inward/up
// v1.16 motion helpers: bump = 0→1→0 window, env = rise a..b, hold, fall c..d
const bump = (x, a, b) => (x <= a || x >= b) ? 0 : Math.sin(Math.PI * (x - a) / (b - a));
const sm = x => ease.inOut(clamp(x));
const env = (x, a, b, c, d) => x < a || x > d ? 0 : x < b ? sm((x - a) / (b - a)) : x < c ? 1 : 1 - sm((x - c) / (d - c));
const frac = x => x - Math.floor(x);
function jumpFx(u, P, H) {   // crouch (anticipation) → stretch up → apex → squash on landing; loops every P s
  const p = (u % P) / P; if (p < 0.2) { const q = bump(p, 0, 0.2); return { sy: 1 - q * 0.13, sx: 1 + q * 0.08, _h: 0 }; }
  const a = (p - 0.2) / 0.8, h = Math.sin(Math.PI * a); return { dy: -h * H, sy: 1 + 0.07 * Math.sin(TAU * a), sx: 1 - 0.035 * Math.sin(TAU * a), legLift: h * 14, _h: h }; }
export const POSES = {
  // Every elbow bends OUTWARD and DOWN (like a real arm). Paws never cross the face or each other.
  // Raised arms (hand above the head line and outside the head) are drawn BEHIND the head automatically.
  idle:     { R: [70, -62],   L: [-70, -62] },
  relaxed:  { R: [64, -60],   L: [-64, -60] },
  inspect:  { R: [70, -62],   L: [-112, -196], lensRot: 0.75 },    // magnifier held over the eye (left paw)
  wave:     { R: [146, -248], L: [-70, -62], wave: 'R' },
  point:    { R: [168, -170], L: [-70, -62] },
  pointUp:  { R: [150, -258], L: [-70, -62] },
  pointDown:{ R: [150, -92],  L: [-70, -62] },
  present:  { R: [160, -140], L: [-70, -62] },
  presentBoth: { R: [150, -150], L: [-150, -150] },
  think:    { R: [34, -198],  L: [-70, -62], lensRot: -0.35 },       // paw under the chin, elbow out and down
  hips:     { R: [82, -94],   L: [-82, -94] },                      // paws on hips, elbows akimbo
  shrug:    { R: [124, -186], L: [-124, -186] },
  cheer:    { R: [140, -266], L: [-140, -266], lensRot: -0.4 },
  facepalm: { R: [30, -236],  L: [-70, -62] },
  scared:   { R: [84, -212],  L: [-84, -212], lensRot: -0.9 },      // paws on the cheeks
  hold:     { R: [92, -124],  L: [-70, -62] },
  holdUp:   { R: [122, -236], L: [-70, -62], front: true },
  cross:    { R: [-10, -112], L: [10, -120], noLens: true },        // arms folded in front (magnifier tucked away)
  write:    { R: [88, -128],  L: [-50, -118], lensRot: -2.5 },
  run:      { R: [70, -104],  L: [-64, -178], lensRot: -1.9 },
  // ---- v1.13: more acting (all keep elbows out and down, paws off the face) ----
  explain:  { R: [140, -122], L: [-118, -192], lensRot: -0.5 },       // one paw open low, the other raised: "mira esto"
  presentLow: { R: [134, -92], L: [-134, -92] },                       // both paws open low: "así de simple"
  pointBoth:{ R: [168, -172], L: [26, -122], noLens: true },           // both paws aim the same way
  thumbsUp: { R: [128, -176], L: [-70, -62], paw: 'thumb' },
  salute:   { R: [92, -238],  L: [-70, -62], front: true },             // paw at the hat brim, not the face
  halt:     { R: [150, -196], L: [-70, -62], paw: 'palm' },            // "¡alto!"
  headScratch: { R: [104, -236], L: [-70, -62], anim: t => ({ R: [Math.sin(t * 22) * 4, Math.abs(Math.sin(t * 22)) * 3] }) },
  phone:    { R: [100, -224], L: [-70, -62], front: true, hold: 'phone', holdRot: -0.15 },
  newspaper:{ R: [62, -126],  L: [-62, -126], noLens: true, hold: 'newspaper', holdRot: 0 },
  sneak:    { R: [130, -128], L: [-20, -112], noLens: true, lean: 0.08, anim: t => ({ R: [0, Math.sin(t * 6) * 5], L: [0, -Math.sin(t * 6) * 5] }) },
  clap:     { R: [20, -128],  L: [-20, -128], noLens: true, anim: t => { const k = Math.abs(Math.sin(t * 10)); return { R: [k * 18, -k * 4], L: [-k * 18, -k * 4] }; } },
  dance:    { R: [124, -200], L: [-124, -200], lensRot: -0.4, rock: 0.07, anim: t => ({ R: [0, Math.sin(t * 7) * 44], L: [0, -Math.sin(t * 7) * 44] }) },
  fistPump: { R: [118, -232], L: [-82, -94], anim: t => ({ R: [0, Math.abs(Math.sin(t * 7.5)) * 42] }) },
  shiver:   { R: [-12, -132], L: [12, -140], noLens: true, anim: t => ({ R: [Math.sin(t * 60) * 1.6, 0], L: [Math.sin(t * 60 + 1) * 1.6, 0] }), jitter: 1.4 },
  magnify:  { R: [70, -62],  L: [-132, -150], lensRot: -0.55, lensScale: 1.45 },   // magnifier pushed toward the camera
  // ---- v1.16: DYNAMIC EMOTIONS — the whole body moves. body(t, u) → { dx, dy, rot, sx, sy (whole figure, pivot = feet), lean (upper body, pivot = hips),
  //      head, hx, hy, hsy (head), look, hatDx, hatDy, hatRot (the hat flies), glasses (sunglasses offset), legLift, expr (face override) }; u = s since the pose began.
  //      legs: 'run' | 'stomp' | 'tap' | 'toe'; beat: [{ every, first, kind, gain }] = sound cues while the pose lasts; sfx = one cue when it starts.
  laugh:    { R: [58, -98], L: [-58, -98], noLens: true, anim: t => ({ R: [0, Math.sin(t * 14) * 4], L: [0, Math.sin(t * 14) * 4] }),
              body: t => { const k = Math.abs(Math.sin(t * 14)); return { dy: -k * 7, sy: 1 - k * 0.025, head: -0.1 + Math.sin(t * 7) * 0.05, hy: -k * 3, rot: Math.sin(t * 3.5) * 0.035 }; }, beat: { every: 1.15, first: 0.1, kind: 'giggle', gain: -3 } },
  jumpJoy:  { R: [134, -262], L: [-134, -262], lensRot: -0.4, anim: (t, u) => { const h = jumpFx(u, 0.8, 85)._h; return { R: [0, 14 - h * 26], L: [0, 14 - h * 26] }; },
              body: (t, u) => jumpFx(u, 0.8, 85), beat: { every: 0.8, first: 0.16, kind: 'boing', gain: -5 } },
  nod:      { R: [124, -132], L: [-70, -62], body: t => { const k = Math.max(0, Math.sin(t * 9)); return { hy: k * 12, hsy: 1 - k * 0.05, head: k * 0.04, look: [0, k * 0.9], dy: -k * 2 }; }, beat: { every: 0.698, first: 0.05, kind: 'blip', gain: -4 } },
  headShake:{ R: [118, -214], L: [-70, -62], paw: 'finger', anim: t => ({ R: [Math.sin(t * 13) * 16, -Math.abs(Math.cos(t * 13)) * 4] }),
              body: t => ({ hx: Math.sin(t * 11) * 8, head: Math.sin(t * 11) * 0.07, look: [-Math.sin(t * 11) * 0.9, 0] }), beat: { every: 0.571, first: 0.1, kind: 'swish_soft', gain: -8 } },
  rage:     { R: [100, -156], L: [-100, -156], noLens: true, legs: 'stomp', anim: t => ({ R: [Math.sin(t * 40) * 4, -Math.abs(Math.sin(t * 9)) * 16], L: [Math.sin(t * 40 + 1) * 4, -Math.abs(Math.sin(t * 9 + 1.6)) * 16] }),
              body: t => ({ dx: Math.sin(t * 55) * 2.4, dy: -Math.abs(Math.sin(t * 4.5)) * 5 }), beat: { every: 0.349, first: 0.05, kind: 'stomp', gain: -4 } },
  panic:    { R: [112, -248], L: [-112, -248], lensRot: -0.9, legs: 'run', anim: t => ({ R: [Math.cos(t * 15) * 26, Math.sin(t * 15) * 22], L: [Math.cos(t * 15 + Math.PI) * 26, Math.sin(t * 15 + Math.PI) * 22] }),
              body: t => ({ dx: Math.sin(t * 2.6) * 34, dy: -Math.abs(Math.sin(t * 16)) * 7, rot: Math.sin(t * 16) * 0.03, look: [Math.sin(t * 5) * 0.9, -0.3] }), beat: { every: 0.196, kind: 'step', gain: 0 } },
  woozy:    { R: [98, -84], L: [-98, -84], lensRot: 1.5, body: t => ({ rot: Math.sin(t * 2.6) * 0.11, dx: Math.sin(t * 2.6) * 10, head: Math.sin(t * 2.6 + 1.2) * 0.14, hx: Math.sin(t * 2.6 + 1.2) * 4 }), beat: { every: 1.2, first: 0.6, kind: 'wobble', gain: -2 } },
  spin:     { R: [150, -214], L: [-150, -214], lensRot: -0.5, body: (t, u) => { const p = u % 2.2; if (p < 0.75) { const c = Math.cos(sm(p / 0.75) * TAU); return { sx: Math.sign(c || 1) * Math.max(0.06, Math.abs(c)), dy: -Math.sin(Math.PI * p / 0.75) * 46, legLift: Math.sin(Math.PI * p / 0.75) * 8 }; }
              const q = bump(p, 0.75, 1.0); return { sy: 1 - q * 0.1, sx: 1 + q * 0.06 }; }, beat: [{ every: 2.2, kind: 'slide_up', gain: -3 }, { every: 2.2, first: 0.75, kind: 'step', gain: 4 }] },
  hatPop:   { R: [154, -200], L: [-154, -200], lensRot: -1.1, body: (t, u) => { const p = u % 2.6, j = bump(p, 0, 0.42), hf = p < 1.15 ? Math.sin(Math.PI * p / 1.15) : 0, back = env(p, 0, 0.35, 2.1, 2.55);
              return { dy: -j * 46, dx: -back * 22, rot: -0.07 * back, sy: 1 + j * 0.06, hatDy: -hf * 170 + bump(p, 1.15, 1.4) * 6, hatRot: hf * 0.9, hatDx: -hf * 20, hy: -j * 6 }; },
              beat: [{ every: 2.6, kind: 'boing', gain: -2 }, { every: 2.6, first: 1.13, kind: 'drop', gain: -6 }] },
  shy:      { R: [24, -104], L: [-24, -108], noLens: true, legs: 'toe', anim: t => ({ R: [Math.sin(t * 6) * 3, 0], L: [-Math.sin(t * 6) * 3, 0] }),
              body: t => ({ rot: Math.sin(t * 2.4) * 0.05, head: 0.13 + Math.sin(t * 2.4) * 0.03, hx: 5, look: [0.7, 0.8] }) },
  sob:      { R: [62, -58], L: [-62, -58], noLens: true, body: t => { const k = Math.abs(Math.sin(t * 5.5)); return { dy: -k * 5, sy: 1 + k * 0.025, head: 0.06 + Math.sin(t * 5.5) * 0.03, hy: 8 - k * 4 }; }, beat: [{ every: 1.7, first: 0.1, kind: 'sob', gain: -3 }, { every: 0.85, first: 0.5, kind: 'drip', gain: -2 }] },
  eureka:   { R: [146, -264], L: [-70, -62], paw: 'finger', body: (t, u) => { const p = u % 2.4, j = bump(p, 0.08, 0.5), q = bump(p, 0.5, 0.68); return { dy: -j * 62, sy: 1 + j * 0.06 - q * 0.1, sx: 1 + q * 0.06, legLift: j * 10, head: -j * 0.06 }; },
              beat: { every: 2.4, first: 0.08, kind: 'boing', gain: -5 } },
  doze:     { R: [62, -58], L: [-62, -58], noLens: true, body: (t, u) => { const p = u % 3.2; if (p < 2.6) { const k = sm(p / 2.6); return { hy: k * 18, head: k * 0.2, sy: 1 - k * 0.025, expr: 'sleepy' }; }
              const q = (p - 2.6) / 0.6, k = 1 - ease.out(clamp(q / 0.25)); return { hy: k * 18, head: k * 0.2, dy: -bump(q, 0, 0.5) * 14, expr: 'surprised' }; }, beat: { every: 3.2, first: 2.6, kind: 'emote_alert', gain: -4 } },
  victory:  { R: [116, -234], L: [-116, -234], noLens: true, anim: t => ({ R: [0, Math.max(0, Math.sin(t * 8)) * 54], L: [0, Math.max(0, -Math.sin(t * 8)) * 54] }), body: t => ({ dy: -Math.abs(Math.sin(t * 8)) * 12, legLift: Math.abs(Math.sin(t * 8)) * 5 }),
              beat: { every: 0.393, kind: 'clap', gain: -8 } },
  bow:      { R: [26, -142], L: [-116, -84], lensRot: 1.2, body: (t, u) => { const k = env(u % 3.0, 0.1, 0.55, 1.9, 2.4); return { lean: k * 0.34, look: [0, k], expr: k > 0.5 ? 'happy' : undefined }; }, beat: { every: 3.0, first: 0.1, kind: 'cloth', gain: 2 } },
  nervous:  { R: [14, -120], L: [-14, -124], noLens: true, legs: 'tap', anim: t => ({ R: [Math.sin(t * 12) * 5, Math.cos(t * 12) * 4], L: [-Math.sin(t * 12) * 5, -Math.cos(t * 12) * 4] }),
              body: t => ({ dx: Math.sin(t * 1.7) * 4, look: [Math.tanh(Math.sin(t * 1.9) * 4) * 0.9, 0], head: Math.sin(t * 1.9) * 0.03 }), beat: { every: 0.698, first: 0.17, kind: 'step', gain: 3 } },
  suspicious:{ R: [82, -94], L: [-116, -178], lensRot: 0.55, body: t => ({ lean: 0.07, dx: Math.sin(t * 1.5) * 20, head: Math.sin(t * 1.5) * 0.05, look: [Math.sin(t * 1.5 - 0.6) * 0.95, 0] }) },
  mindBlown:{ R: [140, -246], L: [-140, -246], lensRot: -0.9, body: (t, u) => { const p = u % 2.8, j = bump(p, 0, 0.3), hf = p < 1.4 ? Math.sin(Math.PI * p / 1.4) : 0; return { dy: -j * 30, sy: 1 + j * 0.08, hatDy: -hf * 230, hatRot: p < 1.4 ? TAU * sm(p / 1.4) : 0, hy: -j * 10 }; },
              beat: [{ every: 2.8, first: 2.8, kind: 'poof', gain: -2 }, { every: 2.8, first: 1.38, kind: 'drop', gain: -6 }] },
  beg:      { R: [12, -150], L: [-12, -152], noLens: true, anim: t => ({ R: [0, Math.sin(t * 10) * 3], L: [0, Math.sin(t * 10) * 3] }), body: t => ({ dy: -Math.abs(Math.sin(t * 4)) * 5, head: 0.1 + Math.sin(t * 4) * 0.02, sy: 1 - Math.abs(Math.sin(t * 4)) * 0.015, look: [0, -0.8] }) },
  yawn:     { R: [140, -262], L: [-140, -262], lensRot: -0.4, anim: (t, u) => { const k = env(u % 3.4, 0.1, 0.9, 1.9, 2.6); return { R: [-k * 0 - (1 - k) * 40, (1 - k) * 150], L: [(1 - k) * 40, (1 - k) * 150] }; },
              body: (t, u) => { const k = env(u % 3.4, 0.1, 0.9, 1.9, 2.6); return { sy: 1 + k * 0.05, dy: -k * 6, head: -k * 0.12, expr: k > 0.25 ? 'yawn' : 'sleepy' }; }, beat: { every: 3.4, first: 0.35, kind: 'yawn', gain: -2 } },
  wink:     { R: [128, -176], L: [-70, -62], paw: 'thumb', body: (t, u) => { const p = u % 2.2, j = bump(p, 0, 0.35); return { lean: 0.05 + j * 0.05, dy: -j * 10, head: 0.08, expr: p > 0.15 && p < 1.6 ? 'wink' : 'smile' }; }, beat: { every: 2.2, first: 0.15, kind: 'sparkle', gain: -6 } },
  cool:     { R: [82, -94], L: [-82, -94], noLens: true, body: (t, u) => { const k = ease.out(clamp((u - 0.15) / 0.5)); return { glasses: (1 - k) * -170 + bump(u, 0.65, 0.85) * 5, lean: -0.04, head: -0.05 + Math.sin(t * 2) * 0.02, rot: Math.sin(t * 2) * 0.02, expr: 'smug' }; },
              beat: { every: 99, first: 0.15, kind: 'shades', gain: -2 } },
  inLove:   { R: [20, -132], L: [-20, -136], noLens: true, body: (t, u) => { const q = u % 1.0, hb = Math.max(bump(q, 0, 0.12), 0.6 * bump(q, 0.2, 0.32)); return { rot: Math.sin(t * 2.2) * 0.06, dy: -Math.abs(Math.sin(t * 2.2)) * 6, head: Math.sin(t * 2.2 + 0.5) * 0.08, sx: 1 + hb * 0.03, sy: 1 + hb * 0.03 }; },
              beat: { every: 1.0, kind: 'heartbeat', gain: -4 } },
  // seated (in the armchair: Pancho draws his own chair, so it always lines up with him)
  sit:      { R: [112, -112],  L: [-112, -112], seat: true, noLens: true },
  sitTalk:  { R: [126, -150], L: [-112, -112], seat: true, noLens: true, anim: t => ({ R: [Math.sin(t * 2.1) * 8, Math.sin(t * 3.3) * 6] }) },
  sitExplain: { R: [134, -118], L: [-120, -168], seat: true, lensRot: -0.5 },
  sitPoint: { R: [164, -176], L: [-112, -112], seat: true, noLens: true },
  sitThink: { R: [34, -198], L: [-112, -112], seat: true, noLens: true, lensRot: -0.35 },
  sitTea:   { R: [76, -112], L: [-112, -112], seat: true, noLens: true, hold: 'mug', holdRot: 0, sip: true },
  sitRead:  { R: [62, -126], L: [-62, -126], seat: true, noLens: true, hold: 'book', holdRot: 0 },
};
const SEAT_DY = 18;   // seated: the torso sits 40 px lower (on the cushion)
export const EXPRS = ['neutral', 'happy', 'joy', 'smile', 'surprised', 'shock', 'worried', 'sad', 'cry', 'thinking', 'smug', 'angry', 'sleepy', 'love', 'stars', 'dizzy', 'determined', 'awkward',
  'laugh', 'rage', 'panic', 'shy', 'sob', 'suspicious', 'puppy', 'yawn', 'wink'];   // v1.16
/** v1.16 emotion presets: act `{ t, emo: 'laugh' }` (or panda/cameo `emo:`) = pose + face + effect in one word */
export const EMOS = {
  laugh: { pose: 'laugh', expr: 'laugh' }, jumpJoy: { pose: 'jumpJoy', expr: 'joy', emote: 'sparkle', emoteDur: 2.4 }, nod: { pose: 'nod', expr: 'smile', emote: 'check' },
  headShake: { pose: 'headShake', expr: 'determined', emote: 'cross' }, rage: { pose: 'rage', expr: 'rage', emote: 'steam', emoteDur: 3 }, panic: { pose: 'panic', expr: 'panic', emote: 'sweats', emoteDur: 3 },
  woozy: { pose: 'woozy', expr: 'dizzy', emote: 'orbit', emoteDur: 3 }, spin: { pose: 'spin', expr: 'joy', emote: 'sparkle', emoteDur: 2 }, hatPop: { pose: 'hatPop', expr: 'shock', emote: '?!' },
  shy: { pose: 'shy', expr: 'shy', emote: 'heart' }, sob: { pose: 'sob', expr: 'sob', emote: 'raincloud', emoteDur: 3 }, eureka: { pose: 'eureka', expr: 'stars', emote: 'idea', emoteDur: 2 },
  doze: { pose: 'doze', expr: 'sleepy', emote: 'zzz', emoteDur: 2.6 }, victory: { pose: 'victory', expr: 'joy', emote: 'confetti', emoteDur: 3 }, bow: { pose: 'bow', expr: 'smile' },
  nervous: { pose: 'nervous', expr: 'awkward', emote: 'sweat', emoteDur: 2 }, suspicious: { pose: 'suspicious', expr: 'suspicious', emote: '?' }, mindBlown: { pose: 'mindBlown', expr: 'shock', emote: 'boom', emoteDur: 2.8 },
  beg: { pose: 'beg', expr: 'puppy', emote: 'sparkle', emoteDur: 2 }, yawn: { pose: 'yawn', expr: 'sleepy', emote: 'zzz', emoteDur: 2.6 }, wink: { pose: 'wink', expr: 'wink', emote: 'sparkle' },
  cool: { pose: 'cool', expr: 'smug' }, inLove: { pose: 'inLove', expr: 'love', emote: 'hearts', emoteDur: 3 },
};
const HEAD_EMOTES = new Set(['steam', 'orbit', 'confetti', 'boom', 'raincloud', 'sweats', 'hearts']);   // drawn around the head, not beside it
let HATFX = null;
const FX0 = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, lean: 0, head: 0, hx: 0, hy: 0, hsy: 1, hatDx: 0, hatDy: 0, hatRot: 0, legLift: 0 };
function bodyFx(P0, P1, t, u, tw) {   // the pose's body motion, blended out of the previous pose over the 6-frame tween
  if (!P1.body && !P0.body) return null;
  const a = P1.body ? { ...FX0, ...P1.body(t, u) } : { ...FX0 }; if (tw >= 1 || P0 === P1) return a;
  const b = P0.body ? { ...FX0, ...P0.body(t, 99) } : { ...FX0 }; const o = { ...a }; for (const k in FX0) o[k] = lerp(b[k], a[k], tw); return o; }
function legFx(mode, sg, t) {
  if (mode === 'run') return Math.max(0, Math.sin(t * 16 + (sg > 0 ? 0 : Math.PI))) * 20;
  if (mode === 'stomp') return Math.max(0, Math.sin(t * 9 + (sg > 0 ? 0 : Math.PI))) * 16;
  if (mode === 'tap') return sg > 0 ? Math.max(0, Math.sin(t * 9)) * 10 : 0;
  if (mode === 'toe') return sg > 0 ? Math.max(0, Math.sin(t * 2.4)) * 7 : 0;
  return 0; }
function drawShades(ctx, dy) {   // 'cool': sunglasses that drop onto the eyes
  ctx.save(); ctx.translate(0, dy);
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 8, -272); ctx.lineTo(sg * 68, -272); ctx.quadraticCurveTo(sg * 66, -234, sg * 40, -232); ctx.quadraticCurveTo(sg * 10, -234, sg * 8, -272); ctx.closePath();
    const g = ctx.createLinearGradient(0, -272, 0, -232); g.addColorStop(0, '#2a3045'); g.addColorStop(1, '#0b0d14'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#05060a'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sg * 20 - 6, -264); ctx.lineTo(sg * 20 + 8, -264); ctx.moveTo(sg * 20 - 10, -256); ctx.lineTo(sg * 20 - 2, -256); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sg * 67, -268); ctx.lineTo(sg * 94, -274); ctx.strokeStyle = '#05060a'; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-9, -266); ctx.quadraticCurveTo(0, -272, 9, -266); ctx.strokeStyle = '#05060a'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore(); }
const EMOTE_SFX = { '!': 'emote_alert', '?': 'emote_question', sweat: 'emote_sweat', sparkle: 'sparkle', heart: 'emote_heart', anger: 'emote_anger', idea: 'ding_idea', zzz: 'emote_zzz', note: 'emote_note', check: 'ding_ok', cross: 'buzz_no', stars: 'sparkle',
  steam: 'steam', orbit: 'tweet', confetti: 'sparkle', boom: 'poof', raincloud: 'rumble', sweats: 'emote_sweat', hearts: 'emote_heart', '?!': 'emote_alert' };

// pref > 0: elbow on the OUTER side of the body (natural); pref < 0: elbow inward (paw to face/chest)
function ik(sh, target, pref = 1) {
  let dx = target[0] - sh[0], dy = target[1] - sh[1]; let d = Math.hypot(dx, dy);
  const maxd = UP + LO - 0.5; if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  const a = Math.atan2(dy, dx);
  const off = Math.acos(clamp((UP * UP + d * d - LO * LO) / (2 * UP * d), -1, 1));
  const side = Math.sign(sh[0]) || 1;
  const c1 = [sh[0] + Math.cos(a + off) * UP, sh[1] + Math.sin(a + off) * UP], c2 = [sh[0] + Math.cos(a - off) * UP, sh[1] + Math.sin(a - off) * UP];
  const out = e => side * e[0] + 0.25 * e[1];          // outward and slightly downward wins
  const el_ = (out(c1) >= out(c2)) === (pref >= 0) ? c1 : c2;
  return { el: el_, hand: [sh[0] + dx, sh[1] + dy] };
}

function drawArm(ctx, sh, target, bend, side) {
  const { el: e, hand } = ik(sh, target, bend);
  ctx.save();
  // ink pass (thicker) then fill pass = capsule limbs with outline
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(hand[0], hand[1]);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 34 + INK.w * 2; ctx.stroke();
  ctx.strokeStyle = C.coat; ctx.lineWidth = 34; ctx.stroke();          // tweed sleeve
  // cuff just above the paw
  const ux = hand[0] - e[0], uy = hand[1] - e[1], ul = Math.hypot(ux, uy) || 1; const cx = hand[0] - ux / ul * 16, cy = hand[1] - uy / ul * 16;
  ctx.beginPath(); ctx.moveTo(cx - uy / ul * 18, cy + ux / ul * 18); ctx.lineTo(cx + uy / ul * 18, cy - ux / ul * 18); ctx.strokeStyle = C.coatShade; ctx.lineWidth = 8; ctx.lineCap = 'butt'; ctx.stroke();
  // paw
  circ(ctx, hand[0], hand[1], 19); paint(ctx, C.B);
  ctx.restore();
  return { hand, elbow: e, ang: Math.atan2(hand[1] - e[1], hand[0] - e[0]) };
}

// ---------------- face ----------------
function drawEyes(ctx, ex, t, me) {
  const blink = me._blink(t);
  if (ex === 'rage') { ctx.save(); ell(ctx, 0, -250, 100, 84); ctx.clip(); const k = 0.75 + 0.25 * Math.sin(t * 9); const g = ctx.createLinearGradient(0, -334, 0, -196); g.addColorStop(0, `rgba(230,40,30,${0.6 * k})`); g.addColorStop(1, 'rgba(230,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(-110, -340, 220, 150); ctx.restore(); }
  if (ex === 'panic' || ex === 'sob') { ctx.save(); ell(ctx, 0, -250, 100, 84); ctx.clip(); const g = ctx.createLinearGradient(0, -334, 0, -260); g.addColorStop(0, 'rgba(90,110,200,.45)'); g.addColorStop(1, 'rgba(90,110,200,0)'); ctx.fillStyle = g; ctx.fillRect(-110, -340, 220, 90);
    ctx.strokeStyle = 'rgba(60,80,160,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let x = -42; x <= 42; x += 14) { ctx.beginPath(); ctx.moveTo(x, -330); ctx.lineTo(x, -306 + Math.abs(x) * 0.12); ctx.stroke(); } ctx.restore(); }
  for (const sgn of [-1, 1]) {
    const cx = sgn * 37, cy = -250;
    // patch (teardrop, droops outward)
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-sgn * 0.5);
    ell(ctx, 0, 2, 24, 33); paint(ctx, C.B, { lw: 0 });
    ctx.restore();
    const look = me._look(t); const px = cx + look[0] * 5 + sgn * 1, py = cy - 4 + look[1] * 4;
    const closed = blink || ['happy', 'joy', 'sleepy', 'love'].includes(ex) && ex !== 'love' ? true : false;
    ctx.save();
    if (ex === 'love') { // heart eyes
      ctx.fillStyle = PAL.pink; heart(ctx, cx, cy - 4, 15); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.ink; ctx.stroke();
    } else if (ex === 'stars') {
      star(ctx, cx, cy - 4, 16, 7); paint(ctx, PAL.yellow, { lw: 2.5 });
    } else if (ex === 'dizzy') {
      ctx.strokeStyle = C.W; ctx.lineWidth = 4; ctx.beginPath();
      for (let a = 0; a < 4 * Math.PI; a += 0.2) { const r = 2 + a * 1.1; const X = cx + Math.cos(a + t * 8) * r, Y = cy - 4 + Math.sin(a + t * 8) * r; a ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
    } else if (ex === 'laugh' || ex === 'sob') {   // squeezed shut: > <
      ctx.strokeStyle = C.W; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(cx + sgn * 11, cy - 16); ctx.lineTo(cx - sgn * 9, cy - 6); ctx.lineTo(cx + sgn * 11, cy + 4); ctx.stroke();
    } else if (ex === 'wink' && sgn === 1) {
      ctx.strokeStyle = C.W; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, 11, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else if (blink || ex === 'sleepy' || ex === 'yawn') {
      ctx.strokeStyle = C.W; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy - 8, 11, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    } else if (ex === 'happy' || ex === 'joy') {
      ctx.strokeStyle = C.W; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, 11, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else {
      let r = 13.5, pr = 8.5;
      if (ex === 'surprised') { r = 16; pr = 7; } if (ex === 'shock') { r = 17.5; pr = 5; }
      if (ex === 'smug' || ex === 'determined') { r = 13; pr = 8.5; }
      if (ex === 'panic') { r = 18; pr = 3.6; } if (ex === 'puppy') { r = 17.5; pr = 12; } if (ex === 'rage') { r = 13.5; pr = 5; }
      circ(ctx, cx, cy - 4, r); ctx.fillStyle = C.W; ctx.fill();
      const jx = ex === 'panic' ? Math.sin(t * 50 + sgn) * 1.6 : 0;
      circ(ctx, px + jx, py, pr); ctx.fillStyle = '#141824'; ctx.fill();
      circ(ctx, px + jx - 3, py - 3.5, pr * 0.36); ctx.fillStyle = '#ffffff'; ctx.fill();
      if (ex === 'puppy') { circ(ctx, px + 4, py + 4, pr * 0.2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); ctx.globalAlpha *= 0.35 + 0.25 * Math.sin(t * 6); ell(ctx, cx, cy + 6, r * 0.8, r * 0.35); ctx.fillStyle = '#bfe6ff'; ctx.fill(); ctx.restore(); }
      // lids: cut with patch colour
      const lid = ex === 'smug' || ex === 'awkward' ? 0.5 : ex === 'angry' || ex === 'determined' ? 0.38 : ex === 'rage' ? 0.44 : ex === 'suspicious' ? (sgn < 0 ? 0.56 : 0.16) : ex === 'shy' ? 0.24 : ex === 'sad' || ex === 'worried' || ex === 'cry' ? 0.3 : 0;
      if (lid) {
        ctx.save(); ctx.translate(cx, cy - 4);
        const tilt = ex === 'angry' || ex === 'determined' ? sgn * 0.45 : ex === 'rage' ? -sgn * 0.45 : ex === 'sad' || ex === 'worried' || ex === 'cry' ? -sgn * 0.4 : 0;
        ctx.rotate(tilt); ctx.fillStyle = C.B; ctx.fillRect(-r - 3, -r - 6, 2 * r + 6, (2 * r + 6) * lid + 4); ctx.restore();
      }
    }
    ctx.restore();
  }
  // brows (on white fur above patches)
  const B = { angry: 0.5, determined: 0.35, sad: -0.45, worried: -0.5, cry: -0.5, surprised: 0, shock: 0, thinking: 0.25, smug: 0.15, awkward: -0.2,
    laugh: 0.25, rage: -0.62, panic: 0.55, shy: 0.3, sob: 0.6, puppy: 0.5, wink: -0.1, suspicious: -0.35 }[ex];   // v1.16 faces: + = inner ends up (worried/soft), − = inner ends down (cross)
  if (B !== undefined) {
    const lift = ex === 'surprised' || ex === 'shock' || ex === 'panic' ? -10 : ex === 'puppy' ? -6 : 0;
    for (const sgn of [-1, 1]) {
      const bx = sgn * 40, by = -292 + lift + (ex === 'thinking' && sgn === 1 ? -6 : 0) + (ex === 'suspicious' ? (sgn < 0 ? 5 : -12) : 0);
      const a = sgn * B * (ex === 'thinking' && sgn === -1 ? -0.6 : 1) * (ex === 'suspicious' && sgn > 0 ? -0.7 : 1);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); stroke(ctx, C.B, 7); ctx.restore();
    }
  }
}
function heart(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.35); ctx.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.6, y - s * 0.1, x, y + s * 0.9); ctx.closePath(); }
export { heart };

function drawMouth(ctx, ex, t, talk) {
  // nose
  ell(ctx, 0, -219, 12, 8); paint(ctx, C.B, { lw: 2.5 });
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const y = -205;
  const open = (shape, w, h, tongue = true) => {
    ctx.beginPath();
    if (shape === 'D') { ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + h * 2.2, w, y); ctx.closePath(); }
    else { ell(ctx, 0, y + h * 0.6, w, h); }
    ctx.fillStyle = '#6b2236'; ctx.fill(); ctx.stroke();
    if (tongue) { ctx.save(); ctx.clip(); ell(ctx, 0, y + h * 1.4, w * 0.6, h * 0.6); ctx.fillStyle = '#ff7f8f'; ctx.fill(); ctx.restore(); }
  };
  // TALKING: openness 0..1 per frame (from the recorded voice envelope, or word-timed flaps when there is no voice yet)
  const a = talk || 0;
  if (a > 0.06 && !['sleepy', 'dizzy'].includes(ex)) {
    if (['happy', 'joy', 'smile', 'stars', 'love', 'laugh', 'wink', 'puppy'].includes(ex)) open('D', 15 + 5 * a, 2 + 10 * a, a > 0.45);
    else if (['shock', 'surprised', 'panic', 'sob', 'yawn'].includes(ex)) open('O', 9 + 4 * a, 7 + 9 * a, a > 0.5);
    else open('O', 10 + 5 * a, 1.5 + 11 * a, a > 0.5);
  } else switch (ex) {
    case 'joy': case 'stars': case 'love': open('D', 20, 14); break;
    case 'surprised': open('O', 8, 9, false); break;
    case 'shock': open('O', 12, 15); break;
    case 'happy': case 'smile': ctx.beginPath(); ctx.moveTo(-14, y - 2); ctx.quadraticCurveTo(-7, y + 7, 0, y - 1); ctx.quadraticCurveTo(7, y + 7, 14, y - 2); ctx.stroke(); break;
    case 'sad': case 'cry': ctx.beginPath(); ctx.moveTo(-12, y + 8); ctx.quadraticCurveTo(0, y - 4, 12, y + 8); ctx.stroke(); break;
    case 'worried': case 'awkward': ctx.beginPath(); ctx.moveTo(-14, y + 4); for (let i = 1; i <= 4; i++) ctx.lineTo(-14 + i * 7, y + 4 + (i % 2 ? -4 : 0)); ctx.stroke(); break;
    case 'angry': case 'determined': ctx.beginPath(); ctx.moveTo(-11, y + 4); ctx.lineTo(11, y + 4); ctx.stroke(); break;
    case 'smug': ctx.beginPath(); ctx.moveTo(-8, y + 2); ctx.quadraticCurveTo(6, y + 8, 15, y - 3); ctx.stroke(); break;
    case 'thinking': ctx.beginPath(); ctx.moveTo(-6, y + 4); ctx.lineTo(8, y + 2); ctx.stroke(); break;
    case 'sleepy': open('O', 6, 5, false); break;
    case 'laugh': open('D', 24, 17); break;
    case 'wink': open('D', 15, 9); break;
    case 'yawn': open('O', 13, 22); break;
    case 'panic': ctx.save(); ctx.translate(Math.sin(t * 40) * 1.2, 0); open('O', 11, 12, false); ctx.restore(); break;
    case 'sob': ctx.beginPath(); ctx.moveTo(-18, y + 14); ctx.quadraticCurveTo(0, y - 6 + Math.sin(t * 11) * 2, 18, y + 14); ctx.quadraticCurveTo(0, y + 24, -18, y + 14); ctx.closePath(); ctx.fillStyle = '#6b2236'; ctx.fill(); ctx.stroke(); break;
    case 'rage': ctx.beginPath(); ctx.roundRect(-18, y - 4, 36, 16, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke(); ctx.beginPath(); for (const x of [-9, 0, 9]) { ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 12); } ctx.moveTo(-18, y + 4); ctx.lineTo(18, y + 4); ctx.lineWidth = 2.5; ctx.stroke(); break;
    case 'shy': ctx.beginPath(); ctx.moveTo(-8, y + 3); ctx.quadraticCurveTo(-4, y - 1, 0, y + 3); ctx.quadraticCurveTo(4, y + 7, 8, y + 3); ctx.stroke(); break;
    case 'suspicious': ctx.beginPath(); ctx.moveTo(-2, y + 5); ctx.lineTo(16, y + 1); ctx.stroke(); break;
    case 'puppy': { const w = Math.sin(t * 18) * 1.5; ctx.beginPath(); ctx.moveTo(-10, y + 2); ctx.quadraticCurveTo(-5, y + 7 + w, 0, y + 2); ctx.quadraticCurveTo(5, y + 7 - w, 10, y + 2); ctx.stroke(); break; }
    case 'dizzy': ctx.beginPath(); ctx.moveTo(-12, y + 4); ctx.quadraticCurveTo(-4, y - 2, 2, y + 4); ctx.quadraticCurveTo(8, y + 9, 13, y + 2); ctx.stroke(); break;
    default: ctx.beginPath(); ctx.moveTo(0, -212); ctx.lineTo(0, y); ctx.moveTo(-11, y - 1); ctx.quadraticCurveTo(-5, y + 5, 0, y); ctx.quadraticCurveTo(5, y + 5, 11, y - 1); ctx.stroke();
  }
  ctx.restore();
  if (['happy', 'joy', 'love', 'smile', 'stars', 'awkward', 'laugh', 'puppy', 'wink'].includes(ex)) for (const s of [-1, 1]) { ell(ctx, s * 62, -214, 13, 8); ctx.fillStyle = rgba(PAL.blush, 0.75); ctx.fill(); }
  if (ex === 'shy') for (const s of [-1, 1]) { ell(ctx, s * 60, -216, 20, 12); ctx.fillStyle = rgba(PAL.blush, 0.95); ctx.fill(); ctx.strokeStyle = 'rgba(200,60,90,.7)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; for (const k of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(s * 60 + k - 4, -210); ctx.lineTo(s * 60 + k + 3, -222); ctx.stroke(); } }
  if (ex === 'laugh') for (const s of [-1, 1]) { const k = (t * 2.2 + (s > 0 ? 0.5 : 0)) % 1; ctx.save(); ctx.globalAlpha *= 1 - k; ell(ctx, s * (62 + k * 34), -262 - Math.sin(k * Math.PI) * 18 + k * 26, 5.5, 7.5); ctx.fillStyle = '#7fd0ff'; ctx.fill(); ctx.restore(); }
  if (ex === 'sob') for (const s of [-1, 1]) { ctx.save(); ctx.lineCap = 'round'; const w = Math.sin(t * 9 + s) * 3;
    ctx.beginPath(); ctx.moveTo(s * 40, -240); ctx.quadraticCurveTo(s * 86, -236 + w, s * 98, -186); ctx.strokeStyle = 'rgba(127,208,255,.9)'; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 3; i++) { const k = (t * 2.4 + i / 3 + (s > 0 ? 0.2 : 0)) % 1; ctx.globalAlpha = 1 - k; ell(ctx, s * (98 + k * 14), -186 + k * 70, 5, 7); ctx.fillStyle = '#7fd0ff'; ctx.fill(); } ctx.restore(); }
  if (ex === 'cry') for (const s of [-1, 1]) { const k = (t * 1.6 + (s > 0 ? 0.5 : 0)) % 1; ell(ctx, s * 50, -232 + k * 40, 6, 9); ctx.fillStyle = rgba('#7fd0ff', 1 - k); ctx.fill(); }
}

// ---------------- emotes (pop above the head) ----------------
export function drawEmote(ctx, kind, u, t, x = 70, y = -360, dur = 1.6) {
  // u: 0..1 life progress. pop in 7 frames with overshoot, float up, fade last 20 %
  const HE = HEAD_EMOTES.has(kind);
  const k = clamp(u / 0.18); const s = kind === '!' || HE ? 1 : (k < 1 ? ease.back(k, 2.4) : 1); const a = kind === '!' ? 1 : (u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1);  // '!' appears instantly (measured)
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - (HE ? 0 : 3 * Math.abs(Math.sin(t * Math.PI * 30 / 16)))); ctx.scale(s, s);
  const bob = HE ? 0 : Math.sin(t * 9) * 0.06; ctx.rotate(bob);
  switch (kind) {
    case '!': rr(ctx, -9, -58, 18, 40, 9); paint(ctx, PAL.yellow, { lw: 4 }); circ(ctx, 0, -2, 9); paint(ctx, PAL.yellow, { lw: 4 }); break;
    case '?': text(ctx, '?', 0, -26, { size: 70, color: PAL.yellow, ow: 9, upper: false }); break;
    case 'sweat': ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(18, -14, 0, -6); ctx.quadraticCurveTo(-18, -14, 0, -46); ctx.closePath(); paint(ctx, '#8fd8ff', { lw: 4 }); break;
    case 'heart': heart(ctx, 0, -26, 22); paint(ctx, PAL.red, { lw: 4 }); break;
    case 'anger': ctx.save(); ctx.strokeStyle = PAL.red; ctx.lineWidth = 8; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.beginPath(); ctx.moveTo(6, -6); ctx.quadraticCurveTo(14, -14, 22, -6); ctx.stroke(); ctx.restore(); } ctx.restore(); break;
    case 'idea': circ(ctx, 0, -40, 24); paint(ctx, PAL.yellow, { lw: 4 }); rr(ctx, -11, -18, 22, 16, 4); paint(ctx, PAL.grey, { lw: 4 }); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(-Math.PI / 2 + (i - 2) * 0.5); ctx.beginPath(); ctx.moveTo(34, -0); ctx.lineTo(46, 0); ctx.restore(); } ctx.save(); ctx.translate(0, -40); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(-Math.PI / 2 + (i - 2) * 0.55); ctx.beginPath(); ctx.moveTo(33, 0); ctx.lineTo(45, 0); stroke(ctx, PAL.ink, 5); ctx.restore(); } ctx.restore(); break;
    case 'zzz': for (let i = 0; i < 3; i++) text(ctx, 'z', i * 18, -10 - i * 24, { size: 30 + i * 8, color: PAL.white, ow: 6, upper: false }); break;
    case 'note': text(ctx, '♪', 0, -26, { size: 60, color: PAL.white, ow: 8, upper: false }); break;
    case 'check': circ(ctx, 0, -28, 26); paint(ctx, PAL.green, { lw: 4 }); ctx.beginPath(); ctx.moveTo(-12, -28); ctx.lineTo(-3, -18); ctx.lineTo(13, -38); stroke(ctx, PAL.white, 7); break;
    case 'cross': circ(ctx, 0, -28, 26); paint(ctx, PAL.red, { lw: 4 }); ctx.beginPath(); ctx.moveTo(-10, -38); ctx.lineTo(10, -18); ctx.moveTo(10, -38); ctx.lineTo(-10, -18); stroke(ctx, PAL.white, 7); break;
    case '?!': text(ctx, '?!', 0, -26, { size: 66, color: PAL.yellow, ow: 9, upper: false }); break;
    case 'steam': for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) { const ph = (t * 1.6 + i / 4 + (sg > 0 ? 0.13 : 0)) % 1; ctx.save(); ctx.globalAlpha *= (1 - ph) * 0.95; circ(ctx, sg * (80 + ph * 70), 40 - ph * 80 - Math.sin(ph * 6) * 4, 9 + ph * 20); paint(ctx, '#f4f6fa', { lw: 3 }); ctx.restore(); } break;
    case 'orbit': { const its = []; for (let i = 0; i < 4; i++) { const an = t * 4.2 + i * TAU / 4; its.push([Math.cos(an) * 96, 18 + Math.sin(an) * 20, Math.sin(an)]); } its.sort((p, q) => p[2] - q[2]);
      for (const [X, Y, d] of its) { const r = 13 + d * 3; ctx.save(); ctx.globalAlpha *= d < 0 ? 0.6 : 1; star(ctx, X, Y, r, r * 0.45, 5, t * 3); paint(ctx, PAL.yellow, { lw: 3 }); ctx.restore(); } break; }
    case 'confetti': { const T_ = u * dur, cols = [PAL.yellow, PAL.red, '#4cc3ff', '#7ddc6a', '#ff8fd0', '#ffffff'];
      for (let i = 0; i < 44; i++) { const r1 = frac(Math.sin(i * 91.7) * 4375.85), r2 = frac(Math.sin(i * 37.3) * 2154.1), cyc = 1.5, tt = (T_ + r1 * 0.25) % cyc; const an = -Math.PI / 2 + (r1 - 0.5) * 2.4, v = 380 + r2 * 300;
        ctx.save(); ctx.globalAlpha *= clamp(1.4 - tt / cyc * 1.4); ctx.translate(Math.cos(an) * v * tt + Math.sin(tt * 6 + i) * 10, -20 + Math.sin(an) * v * tt + 520 * tt * tt); ctx.rotate(tt * 8 + i); ctx.scale(1, Math.cos(tt * 10 + i)); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-7, -4, 14, 8); ctx.restore(); } break; }
    case 'boom': { const T_ = (u * dur) % 2.8, kk = clamp(T_ / 0.9); if (T_ < 1.0) {
      if (T_ < 0.3) { const fs = ease.out(clamp(T_ / 0.12)) * (1 - clamp((T_ - 0.15) / 0.15)); star(ctx, 0, -10, 95 * fs + 1, 42 * fs + 1, 10, 0.2); paint(ctx, '#ffe066', { lw: 4 }); star(ctx, 0, -10, 52 * fs + 1, 24 * fs + 1, 10, 0.5); paint(ctx, '#ff7a3a', { lw: 0 }); }
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + 0.3, d = 40 + ease.out(kk) * 95; ctx.save(); ctx.globalAlpha *= 1 - kk; circ(ctx, Math.cos(an) * d, -10 + Math.sin(an) * d * 0.6 - kk * 30, 24 + kk * 22); paint(ctx, '#eceff4', { lw: 3 }); ctx.restore(); } } break; }
    case 'raincloud': { ctx.save(); ctx.translate(Math.sin(t * 1.3) * 8, -62); ctx.strokeStyle = 'rgba(120,170,230,.9)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const ph = (t * 2.4 + i * 0.37) % 1, X = -60 + i * 15, Y = 24 + ph * 70; ctx.save(); ctx.globalAlpha *= 1 - ph * 0.6; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - 3, Y + 14); ctx.stroke(); ctx.restore(); }
      const puffs = [[-46, 8, 26], [-14, -10, 34], [24, -4, 31], [52, 10, 22], [0, 14, 30]]; for (const [X, Y, r] of puffs) { circ(ctx, X, Y, r + 3.5); ctx.fillStyle = PAL.ink; ctx.fill(); }
      for (const [X, Y, r] of puffs) { circ(ctx, X, Y, r); ctx.fillStyle = '#6c7489'; ctx.fill(); } for (const [X, Y, r] of puffs.slice(0, 3)) { circ(ctx, X - 6, Y - 8, r * 0.45); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); } ctx.restore(); break; }
    case 'sweats': for (let i = 0; i < 4; i++) { const ph = (t * 2.2 + i / 4) % 1, sg = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha *= 1 - ph; ctx.translate(sg * (92 + ph * 70), 70 - Math.sin(ph * Math.PI) * 50 + ph * 40); ctx.rotate(sg * (0.6 + ph));
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(10, -6, 0, -2); ctx.quadraticCurveTo(-10, -6, 0, -22); ctx.closePath(); paint(ctx, '#8fd8ff', { lw: 3 }); ctx.restore(); } break;
    case 'hearts': for (let i = 0; i < 5; i++) { const ph = (t * 0.7 + i / 5) % 1, sc = 0.5 + 0.5 * Math.sin(Math.min(1, ph * 3) * Math.PI / 2); ctx.save(); ctx.globalAlpha *= ph < 0.75 ? 1 : (1 - ph) / 0.25;
      heart(ctx, Math.sin(i * 2.1) * 80 + Math.sin(ph * 6 + i) * 14, 20 - ph * 170, 16 * sc); paint(ctx, i % 2 ? PAL.red : PAL.pink, { lw: 3 }); ctx.restore(); } break;
    case 'sparkle': case 'stars': for (const [sx, sy, r] of [[-30, -20, 14], [10, -50, 18], [34, -14, 10]]) { const tw = 0.8 + 0.2 * Math.sin(t * 12 + sx); star(ctx, sx, sy, r * tw, r * 0.38 * tw, 4, 0); paint(ctx, PAL.yellow, { lw: 3 }); } break;
  }
  ctx.restore();
}

// ---------------- detective suit ----------------
function tweed(ctx, x0, y0, x1, y1) {
  ctx.lineWidth = 2;
  for (let x = x0; x < x1; x += 14) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.strokeStyle = (Math.round(x / 14) % 3) ? C.check1 : C.check2; ctx.stroke(); }
  for (let y = y0; y < y1; y += 14) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.strokeStyle = (Math.round(y / 14) % 3) ? C.check1 : C.check2; ctx.stroke(); }
}
function drawCoat(ctx, bodyPath, t) {
  // coat body (tweed, one shade tone lower-right)
  ctx.save(); bodyPath(); ctx.clip();
  bodyPath(); ctx.fillStyle = C.coatShade; ctx.fill();
  ctx.translate(-12, -6); bodyPath(); ctx.fillStyle = C.coat; ctx.fill(); ctx.translate(12, 6);
  tweed(ctx, -90, -200, 90, -40);
  // white fur V at the chest + coat opening
  ctx.beginPath(); ctx.moveTo(-30, -186); ctx.lineTo(0, -118); ctx.lineTo(30, -186); ctx.closePath(); ctx.fillStyle = C.W; ctx.fill();
  ctx.restore();
  bodyPath(); paint(ctx, null);
  ctx.beginPath(); ctx.moveTo(-30, -184); ctx.lineTo(0, -118); ctx.lineTo(30, -184); stroke(ctx, C.ink, 4);
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -52); stroke(ctx, C.ink, 3.5);
  for (const y of [-104, -80]) for (const x of [-14, 14]) { circ(ctx, x, y, 5); paint(ctx, '#5a3a22', { lw: 2.5 }); }
  // Inverness cape over the shoulders
  const sway = Math.sin(t * TAU * 30 / 111) * 2;   // accessory sway, 111-frame period
  const cape = () => { ctx.beginPath(); ctx.moveTo(-40, -186); ctx.quadraticCurveTo(-82, -180, -90 - sway, -124); ctx.quadraticCurveTo(-46, -112, -24, -128); ctx.lineTo(0, -120); ctx.lineTo(24, -128); ctx.quadraticCurveTo(46, -112, 90 + sway, -124); ctx.quadraticCurveTo(82, -180, 40, -186); ctx.closePath(); };
  ctx.save(); cape(); ctx.clip(); cape(); ctx.fillStyle = C.cape; ctx.fill(); tweed(ctx, -100, -200, 100, -100); ctx.restore();
  cape(); paint(ctx, null, { lw: 4.5 });
  // teal cravat (brand accent)
  ctx.beginPath(); ctx.moveTo(-12, -180); ctx.lineTo(12, -180); ctx.lineTo(7, -160); ctx.lineTo(-7, -160); ctx.closePath(); paint(ctx, C.cravat, { lw: 3.5 });
  ctx.beginPath(); ctx.moveTo(-7, -160); ctx.lineTo(7, -160); ctx.lineTo(10, -134); ctx.lineTo(0, -126); ctx.lineTo(-10, -134); ctx.closePath(); paint(ctx, C.cravat, { lw: 3.5 });
}
function drawDeerstalker(ctx, t) { if (!HATFX) return drawDeerstalker0(ctx, t); ctx.save(); ctx.translate(HATFX.dx || 0, HATFX.dy || 0); ctx.translate(0, -330); ctx.rotate(HATFX.rot || 0); ctx.translate(0, 330); drawDeerstalker0(ctx, t); ctx.restore(); }
function drawDeerstalker0(ctx, t) {
  // two peaks (front + back), dome, ear-flaps tied on top with a bow
  const dome = () => { ctx.beginPath(); ctx.moveTo(-80, -306); ctx.bezierCurveTo(-82, -372, 82, -372, 80, -306); ctx.quadraticCurveTo(0, -292, -80, -306); ctx.closePath(); };
  ctx.beginPath(); ctx.moveTo(-74, -306); ctx.quadraticCurveTo(-118, -298, -120, -286); ctx.quadraticCurveTo(-90, -284, -56, -298); ctx.closePath(); paint(ctx, C.coatShade, { lw: 4 });
  ctx.beginPath(); ctx.moveTo(74, -306); ctx.quadraticCurveTo(118, -298, 120, -286); ctx.quadraticCurveTo(90, -284, 56, -298); ctx.closePath(); paint(ctx, C.coatShade, { lw: 4 });
  ctx.save(); dome(); ctx.clip(); dome(); ctx.fillStyle = C.coatShade; ctx.fill(); ctx.translate(-8, -6); dome(); ctx.fillStyle = C.coat; ctx.fill(); ctx.translate(8, 6); tweed(ctx, -90, -380, 90, -290); ctx.restore();
  dome(); paint(ctx, null);
  // seams
  ctx.beginPath(); ctx.moveTo(0, -357); ctx.quadraticCurveTo(-6, -330, 0, -300); stroke(ctx, C.coatShade, 3);
  // flaps folded up + bow on top
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 30, -352); ctx.quadraticCurveTo(sg * 62, -346, sg * 62, -322); ctx.quadraticCurveTo(sg * 44, -330, sg * 14, -356); ctx.closePath(); paint(ctx, C.cape, { lw: 3.5 }); }
  if (THEME.newYear) hatSnow(ctx, t);
  ell(ctx, 0, -360, 9, 6); paint(ctx, C.coatShade, { lw: 3 });
  for (const sg of [-1, 1]) { ell(ctx, sg * 13, -362, 9, 5, sg * 0.3); paint(ctx, C.coatShade, { lw: 3 }); }
  if (THEME.newYear) for (const [x, y, r] of [[-104, -296, 9], [108, -295, 8], [-50, -350, 7], [54, -349, 6]]) { ell(ctx, x, y, r * 1.5, r * 0.8); paint(ctx, '#ffffff', { lw: 2.5, ink: 'rgba(60,90,140,.6)' }); }
}
/** New Year: a soft cap of snow on the deerstalker (lumpy top, drips over the edge, cool shade, a twinkle) */
function hatSnow(ctx, t) {
  const cap = () => { ctx.beginPath(); ctx.moveTo(-66, -334); ctx.bezierCurveTo(-70, -380, 70, -380, 66, -334);
    const drips = [[52, -331, 8], [34, -324, 12], [14, -330, 7], [-6, -322, 13], [-26, -329, 8], [-46, -323, 11]];
    for (const [x, y, d] of drips) ctx.quadraticCurveTo(x + 6, y + d, x - 4, y + 2);
    ctx.quadraticCurveTo(-60, -326, -66, -334); ctx.closePath(); };
  ctx.save(); ctx.shadowColor = 'rgba(30,50,90,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; cap(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  ctx.save(); cap(); ctx.clip(); const g = ctx.createLinearGradient(0, -372, 0, -318); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1f7ff'); g.addColorStop(1, '#c9dcf2'); ctx.fillStyle = g; ctx.fillRect(-80, -380, 160, 70);
  for (const [x, y, r] of [[-30, -358, 3], [12, -364, 2.5], [40, -350, 2], [-50, -342, 2]]) { circ(ctx, x, y, r); ctx.fillStyle = 'rgba(180,205,235,.7)'; ctx.fill(); } ctx.restore();
  cap(); paint(ctx, null, { lw: 3, ink: 'rgba(40,70,120,.65)' });
  const tw = Math.max(0, Math.sin(t * 2.3)); if (tw > 0.3) { ctx.save(); ctx.globalAlpha = (tw - 0.3) / 0.7; star(ctx, 28, -362, 7 * tw, 1.6, 4, 0); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore(); }
}
/** armchair Pancho sits in (drawn by him so it always lines up): back + cushion behind him, armrests in front of the body */
const CHAIR = { body: '#2f6d63', dark: '#1f4b44', light: '#4a9285', wood: '#6b4127' };
function chairCols() { return THEME.newYear ? { body: '#a3263a', dark: '#6e1626', light: '#c9455a', wood: '#5a3520' } : CHAIR; }
function drawChairBack(ctx) { const C_ = chairCols();
  ctx.save(); ctx.filter = 'blur(14px)'; groundShadow(ctx, 0, 6, 400, 0.45); ctx.restore(); ctx.save(); ctx.filter = 'blur(4px)'; groundShadow(ctx, 0, 2, 300, 0.4); ctx.restore();
  for (const sg of [-1, 1]) { rr(ctx, sg * 126 - 11, -38, 22, 38, 6); paint(ctx, C_.wood, { lw: 3.5 }); ell(ctx, sg * 126, -2, 14, 5); paint(ctx, shade(C_.wood, -0.2), { lw: 3 }); }
  const back = () => { ctx.beginPath(); ctx.moveTo(-152, -40); ctx.lineTo(-152, -300); ctx.bezierCurveTo(-152, -400, -70, -410, 0, -394); ctx.bezierCurveTo(70, -410, 152, -400, 152, -300); ctx.lineTo(152, -40); ctx.closePath(); };
  back(); const g = ctx.createLinearGradient(-152, 0, 152, 0); g.addColorStop(0, C_.dark); g.addColorStop(0.45, C_.light); g.addColorStop(1, C_.dark); ctx.fillStyle = g; ctx.fill(); paint(ctx, null, { lw: 4.5 });
  ctx.save(); back(); ctx.clip(); const sh = ctx.createRadialGradient(-60, -300, 10, -60, -300, 220); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(-180, -400, 360, 400); ctx.restore();   // velvet sheen
  ctx.save(); ctx.translate(0, 10); ctx.scale(0.93, 0.95); back(); ctx.restore(); ctx.setLineDash([2, 5]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,220,200,.35)'; ctx.stroke(); ctx.setLineDash([]);   // piped seam
  ctx.save(); back(); ctx.clip(); for (const [x, y] of [[-95, -320], [0, -340], [95, -320], [-118, -210], [-45, -220], [45, -220], [118, -210]]) { circ(ctx, x, y, 5); ctx.fillStyle = C_.dark; ctx.fill(); circ(ctx, x - 1.5, y - 1.5, 1.8); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); } ctx.restore();
  rr(ctx, -140, -112, 280, 76, 26); const gs = ctx.createLinearGradient(0, -96, 0, -30); gs.addColorStop(0, C_.light); gs.addColorStop(1, C_.body); ctx.fillStyle = gs; ctx.fill(); paint(ctx, null, { lw: 4 });
}
function drawChairArms(ctx) { const C_ = chairCols();
  for (const sg of [-1, 1]) { const x = sg * 136; rr(ctx, x - 26, -186, 52, 156, 22); const g = ctx.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, sg < 0 ? C_.dark : C_.body); g.addColorStop(1, sg < 0 ? C_.body : C_.dark); ctx.fillStyle = g; ctx.fill(); paint(ctx, null, { lw: 4 });
    ell(ctx, x, -178, 28, 14); ctx.fillStyle = C_.light; ctx.fill(); paint(ctx, null, { lw: 4 }); ctx.beginPath(); ctx.ellipse(x, -178, 21, 9, 0, 0, TAU); ctx.setLineDash([2, 4]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,220,200,.4)'; ctx.stroke(); ctx.setLineDash([]); ell(ctx, x - sg * 5, -182, 14, 5); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); }
}
function drawSeatedLegs(ctx) {
  for (const sg of [-1, 1]) { rr(ctx, sg * 34 - 24, -96, 48, 70, 20); paint(ctx, C.B); ell(ctx, sg * 40, -28, 30, 20); paint(ctx, C.B); ell(ctx, sg * 46, -24, 15, 11); ctx.fillStyle = '#4a5068'; ctx.fill();
    for (const k of [-1, 0, 1]) { circ(ctx, sg * 46 + k * 12, -42, 4.5); ctx.fillStyle = '#4a5068'; ctx.fill(); } }
}

// ---------------- held props ----------------
export const HELD = {
  // detective magnifier: brass ring, pale glass with a shine arc, dark wooden handle (paw holds the handle end)
  magnifier(ctx, t) {
    rr(ctx, -7, -58, 14, 62, 6); paint(ctx, C.handle, { lw: 4 });
    rr(ctx, -10, -66, 20, 12, 4); paint(ctx, C.brassShade, { lw: 3.5 });
    circ(ctx, 0, -100, 28); ctx.fillStyle = C.glass; ctx.fill();                        // see-through glass
    circ(ctx, 0, -100, 32); stroke(ctx, C.ink, 13); circ(ctx, 0, -100, 32); stroke(ctx, C.brass, 7.5);   // brass ring with ink outline
    ctx.beginPath(); ctx.arc(0, -100, 32, 0.1 * Math.PI, 0.6 * Math.PI); stroke(ctx, C.brassShade, 4);
    ctx.beginPath(); ctx.arc(0, -100, 19, Math.PI * 1.1, Math.PI * 1.45); stroke(ctx, 'rgba(255,255,255,.9)', 5);
  },
  stick(ctx) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); stroke(ctx, PAL.ink, 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); stroke(ctx, '#c98a4b', 7); circ(ctx, 0, -124, 9); paint(ctx, PAL.red, { lw: 4 }); },
  bamboo(ctx, t) { rr(ctx, -9, -150, 18, 170, 8); paint(ctx, PAL.bamboo, { lw: 4 }); for (const y of [-110, -60, -10]) { ctx.beginPath(); ctx.moveTo(-9, y); ctx.lineTo(9, y); stroke(ctx, PAL.bambooDark, 4); } ctx.save(); ctx.translate(8, -128); ctx.rotate(-0.6 + Math.sin(t * 2) * 0.05); ell(ctx, 26, 0, 28, 9); paint(ctx, PAL.leaf, { lw: 3.5 }); ctx.restore(); },
  book(ctx) { ctx.save(); ctx.rotate(-0.15); rr(ctx, -36, -56, 72, 54, 6); paint(ctx, PAL.red, { lw: 4 }); rr(ctx, -30, -50, 60, 8, 3); paint(ctx, PAL.paper, { lw: 0 }); ctx.restore(); },
  sign(ctx, t, o) { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -120); stroke(ctx, PAL.ink, 13); ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -120); stroke(ctx, '#c98a4b', 6); rr(ctx, -70, -190, 140, 80, 12); paint(ctx, PAL.paper, { lw: 4.5 }); text(ctx, o?.text ?? '¡SÍ!', 0, -150, { size: 34, color: PAL.ink }); },
  cup(ctx) { rr(ctx, -20, -44, 40, 44, 8); paint(ctx, PAL.white, { lw: 4 }); ctx.beginPath(); ctx.arc(22, -24, 10, -Math.PI / 2, Math.PI / 2); stroke(ctx, PAL.ink, 4); },
  // v1.13 props
  mug(ctx, t) { const ny = THEME.newYear; ctx.save(); ctx.translate(0, 4); ctx.scale(1.3, 1.3);
    drawSteam(ctx, 0, -52, t, 0.55, 10, 5);
    rr(ctx, -24, -50, 48, 52, 10); paint(ctx, ny ? '#d8324a' : '#f3efe6', { lw: 4 });
    ctx.save(); rr(ctx, -24, -50, 48, 52, 10); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(8, -50, 20, 54); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-18, -46, 6, 40);
      if (ny) { ctx.fillStyle = '#ffffff'; for (const [x, y] of [[-8, -30], [8, -14], [-2, -4]]) { ctx.save(); ctx.translate(x, y); for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ctx.fillRect(-6, -1, 12, 2); } ctx.restore(); } } else { ctx.fillStyle = PAL.teal; ctx.fillRect(-24, -22, 48, 8); }
    ctx.restore(); ell(ctx, 0, -50, 22, 5); ctx.fillStyle = '#7a4a2a'; ctx.fill();
    ctx.beginPath(); ctx.arc(26, -26, 11, -Math.PI / 2, Math.PI / 2); stroke(ctx, PAL.ink, 9); ctx.beginPath(); ctx.arc(26, -26, 11, -Math.PI / 2, Math.PI / 2); stroke(ctx, ny ? '#d8324a' : '#f3efe6', 4.5); ctx.restore(); },
  phone(ctx) { ctx.save(); ctx.rotate(-0.25); rr(ctx, -14, -62, 28, 56, 7); paint(ctx, '#2a2f45', { lw: 3.5 }); rr(ctx, -10, -56, 20, 40, 4); ctx.fillStyle = '#7fd0ff'; ctx.fill(); ctx.restore(); },
  newspaper(ctx, t, o) { ctx.save(); ctx.translate(-62, -40); ctx.rotate(-0.03 + Math.sin(t * 1.3) * 0.01); rr(ctx, -78, -58, 156, 104, 4); paint(ctx, '#f4f1e8', { lw: 4 });
    text(ctx, o?.text ?? 'NOTICIAS', 0, -38, { size: 18, color: PAL.ink, ow: 0 }); ctx.fillStyle = 'rgba(28,34,54,.35)'; for (let i = 0; i < 5; i++) { ctx.fillRect(-66, -18 + i * 12, 60, 4); ctx.fillRect(8, -18 + i * 12, 58, 4); } ctx.fillStyle = 'rgba(28,34,54,.18)'; ctx.fillRect(8, -20, 58, 26);
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, 46); stroke(ctx, 'rgba(28,34,54,.25)', 2); ctx.restore(); },
  gift(ctx, t, o) { ctx.save(); ctx.translate(0, -30); rr(ctx, -34, -30, 68, 56, 6); paint(ctx, o?.color ?? '#d8324a', { lw: 4 }); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-6, -30, 12, 56); ctx.fillRect(-34, -6, 68, 12); rr(ctx, -40, -40, 80, 14, 4); paint(ctx, shade(o?.color ?? '#d8324a', 0.1), { lw: 4 }); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-6, -40, 12, 14);
    for (const sg of [-1, 1]) { ell(ctx, sg * 14, -48, 14, 8, sg * 0.5); paint(ctx, '#ffd23f', { lw: 3 }); } ctx.restore(); },
  snowball(ctx) { circ(ctx, 0, -14, 20); paint(ctx, '#f6fbff', { lw: 3.5 }); ell(ctx, -6, -20, 6, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); },
  flag(ctx, t, o) { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -150); stroke(ctx, PAL.ink, 10); const w = Math.sin(t * 6) * 6; ctx.beginPath(); ctx.moveTo(2, -150); ctx.quadraticCurveTo(40, -160 + w, 80, -150); ctx.lineTo(80, -100); ctx.quadraticCurveTo(40, -110 + w, 2, -100); ctx.closePath(); paint(ctx, o?.color ?? PAL.red, { lw: 4 }); },
};

/**
 * K.panda(opts)
 * opts: x, y (feet), s, z, facing (1 right / -1 left), pose, expr, hold, holdOpts,
 *       acts: [{t, pose?, expr?, look?:[dx,dy], emote?, emoteDur?, hold?, facing?}],
 *       in/out/moves/hops/shakes/wiggles (see anim.el), seed
 */
export function panda(o = {}) {
  const seed = hashStr(o.seed ?? 'pancho');
  const r = rng(seed);
  const blinkTimes = []; { let t = 0.6 + r() * 1.2; while (t < 4000) { blinkTimes.push(t); t += 2.3 + r() * 1.3; if (r() < 0.1) { blinkTimes.push(t - 0.3); } } } // ≈ every 81 f like the ref, slightly jittered
  const e = el({ z: 5, origin: 'bottom', h: PANDA_H, size: 1, in: 'arrive', out: o.out, s: 0.78, hud: true, ...o });   // screen-locked: map zooms never scale the host   // 0.78 × 330 ≈ 258 px ≈ 24 % of frame height
  e.kind = 'panda';
  const E0 = o.emo ? (EMOS[o.emo] || {}) : {};
  const st0 = { pose: o.pose ?? E0.pose ?? 'idle', expr: o.expr ?? E0.expr ?? 'neutral', look: o.look ?? [0, 0], hold: o.hold ?? null, facing: o.facing ?? 1 };
  e.onBake = (me, S, T, cues) => {
    me._t0 = T(typeof o.in === 'object' && o.in?.t !== undefined ? o.in.t : (o.at ?? 0)) || 0;
    me._acts = (o.acts || []).map(a => ({ ...(a.emo ? EMOS[a.emo] || {} : {}), ...a, t: T(a.t) })).sort((a, b) => a.t - b.t);
    if (E0.emote && !o.noEmote) me._acts.unshift({ t: me._t0 + 0.05, emote: E0.emote, emoteDur: E0.emoteDur });
    // v1.13 lively host: while Pancho narrates and the story gave no gesture for a while, he changes his gesture on new lines
    if (o.autoGesture !== false && globalThis.__PANDA_LIVELY !== false && S?.caps) {
      const seatedBase = !!POSES[st0.pose]?.seat, cyc = seatedBase ? ['sitTalk', 'sitExplain', 'sitTea', 'sitTalk', 'sitPoint', 'sitThink'] : ['present', 'explain', 'hips', 'point', 'presentLow', 'shrug', 'think', 'presentBoth'];
      const fixed = me._acts.filter(a => a.pose).map(a => a.t); const t0 = me._acts.length ? 0 : 0; let ci = hashStr(String(o.seed ?? S.index)) % cyc.length, lastA = -9, cur = st0.pose;
      for (const c of S.caps) { if (c.by) continue; const tq = c.t0 + 0.2; if (fixed.some(f => tq > f - 1.2 && tq < f + 2.0) || tq - lastA < 2.2) continue;
        let p = cyc[ci++ % cyc.length]; if (p === cur) p = cyc[ci++ % cyc.length]; me._acts.push({ t: tq, pose: p, sfx: false, auto: true }); lastA = tq; cur = p; }
      me._acts.sort((a, b) => a.t - b.t); }
    me._emotes = me._acts.filter(a => a.emote).map(a => ({ kind: a.emote, t: a.t, dur: a.emoteDur ?? 1.6 }));
    let prev = { ...st0 };
    for (const a of me._acts) {
      const changed = (a.expr && a.expr !== prev.expr) || (a.pose && a.pose !== prev.pose);
      if (changed && a.sfx !== false) cues.push({ t: S.start + a.t, kind: a.pose && a.pose !== prev.pose ? 'cloth' : 'blip', x: me.x, gain: -9 });
      if (a.emote) cues.push({ t: S.start + a.t, kind: EMOTE_SFX[a.emote] || 'pop', x: me.x, gain: -5 });
      prev = { ...prev, ...a };
    }
    // v1.16: sounds of the dynamic poses (one cue when a pose starts, beats while it lasts)
    { const outT = typeof o.out === 'object' && o.out?.t !== undefined ? T(o.out.t) : (S.dur ?? 9999); let cur = st0.pose, t0 = me._t0;
      const seg = (pn, a, b) => { const P = POSES[pn]; if (!P || b <= a) return; if (P.sfx) cues.push({ t: S.start + a, kind: P.sfx, x: me.x, gain: -6 });
        for (const bt of [].concat(P.beat || [])) for (let k = 0, tt = a + (bt.first ?? 0); tt < b - 0.05 && k < 60; k++, tt += bt.every) cues.push({ t: S.start + tt, kind: bt.kind, x: me.x, gain: bt.gain ?? -6 }); };
      for (const a of me._acts) if (a.pose && a.pose !== cur) { seg(cur, t0, a.t); cur = a.pose; t0 = a.t; }
      seg(cur, t0, outT); }
    // footsteps along moves
    for (const mv of o.moves || []) if (mv.x !== undefined && mv.walk !== false) {
      const t0 = T(mv.t), d = mv.dur ?? 0.6; const steps = Math.max(2, Math.round(d * 4.4));
      for (let i = 0; i < steps; i++) cues.push({ t: S.start + t0 + (i + 0.5) * d / steps, kind: 'step', x: me.x, gain: -12 });
    }
  };
  e._blink = t => blinkTimes.some(b => t >= b && t < b + 3 / FPS);   // 3-frame blink (measured)
  e._stAt = t => { let s = { ...st0 }, last = null; for (const a of e._acts || []) { if (a.t <= t) { s = { ...s, ...a }; last = a; } else break; } return { s, last }; };
  e._look = t => e._lookFx || e._stAt(t).s.look || [0, 0];
  e.draw = (ctx, t, me, stt, S) => {
    const inkPrev = INK.w; INK.w = 4.4 / Math.max(0.2, (stt?.s ?? 1));
    const { s, last } = me._stAt(t);
    // tea sips only while Pancho is silent (a sip every ~5 s; never during a line)
    const sipAmt = tq => { const ph = (tq + (o.phase ?? 0)) % 5.2; const bump = ph < 1.6 ? Math.sin(Math.PI * ph / 1.6) : 0; if (bump <= 0) return 0; let quiet = 1;
      if (S?.talkAt && o.talk !== false) for (let d = -0.9; d <= 1.7; d += 0.15) if (S.talkAt(tq + d) > 0.06) { quiet = 0; break; } return ease.inOut(clamp(bump * 1.6)) * quiet; };
    // previous pose for smooth 5-frame arm tween
    let prevPose = st0.pose; for (const a of me._acts || []) { if (a.t <= t) { if (a === last) break; if (a.pose) prevPose = a.pose; } }
    if (last?.pose === undefined) prevPose = s.pose;
    const since = last ? t - last.t : 99;
    const tw = ease.out(clamp(since / (6 / FPS)));
    const P1 = POSES[s.pose] || POSES.idle, P0 = POSES[prevPose] || P1;
    let poseT = me._t0 ?? 0, curP = st0.pose; for (const a of me._acts || []) { if (a.t > t) break; if (a.pose && a.pose !== curP) { poseT = a.t; curP = a.pose; } }
    const uP = Math.max(0, t - poseT); const FX = bodyFx(P0, P1, t, uP, tw); globalThis.__P3BIG = !!FX;   // 3D: a bigger outline canvas only while the body moves (flying hat, jumps) if (FX?.expr) s.expr = FX.expr; me._lookFx = FX?.look || null;
    HATFX = FX && (FX.hatDy || FX.hatDx || FX.hatRot) ? { dx: FX.hatDx, dy: FX.hatDy, rot: FX.hatRot } : null;
    // walk detection from x track
    const vx = (track(me._tracks.x, t + 0.03) - track(me._tracks.x, t - 0.03)) / 0.06;
    const walking = Math.abs(vx) > 25;
    const facing = s.facing ?? (vx < -25 ? -1 : vx > 25 ? 1 : st0.facing);
    const xNow = track(me._tracks.x, t);
    const phase = xNow / 46; // one step per 46 px
    // squash pop on expression/pose change
    let sq = 1; if (since < 6 / FPS) { const u = since / (6 / FPS); sq = 1 + (u < 0.4 ? -0.06 * Math.sin(u / 0.4 * Math.PI) : 0.035 * Math.sin((u - 0.4) / 0.6 * Math.PI)); }
    const breath = 1 + 0.008 * Math.sin(t * TAU / 2.4);
    // whole-sprite idle bob: 5 px peak-to-peak, 72-frame period (measured)
    const bob = walking ? -Math.abs(Math.sin(phase * Math.PI)) * 7 : -2.5 * (1 + Math.sin(t * TAU / 2.4 + (o.phase ?? 0)));
    { const gy = -(stt?.hopDy ?? 0) / Math.max(0.2, stt?.s ?? 1); ctx.save(); ctx.filter = 'blur(6px)'; groundShadow(ctx, 0, gy, 170, 0.34); ctx.restore(); }   // soft contact shadow
    ctx.save();
    ctx.scale(facing, 1);
    ctx.translate(0, bob);
    ctx.scale(1 / Math.sqrt(sq), sq * breath);
    if (FX) { ctx.translate(FX.dx, FX.dy); if (FX.rot) ctx.rotate(FX.rot); if (FX.sx !== 1 || FX.sy !== 1) ctx.scale(FX.sx, FX.sy); }   // v1.16 whole-body motion
    const seated = !!P1.seat; const anim = P1.anim ? P1.anim(t, uP) : null;
    if (P1.jitter) ctx.translate(Math.sin(t * 61) * P1.jitter, 0);
    if (P1.rock) ctx.rotate(Math.sin(t * 7) * P1.rock * 0.4);
    if (P1.lean) ctx.rotate(P1.lean);
    if (seated) { ctx.translate(0, -bob); if (!o.noChair) drawChairBack(ctx); }
    // legs + feet
    if (!seated) for (const sg of [-1, 1]) {
      const lift = (walking ? Math.max(0, Math.sin(phase * Math.PI + (sg > 0 ? 0 : Math.PI))) * 12 : 0) + legFx(P1.legs, sg, t) * tw + (FX?.legLift ?? 0);
      const fx = sg * 30 + (walking ? Math.sin(phase * Math.PI + (sg > 0 ? 0 : Math.PI)) * 6 : 0);
      rr(ctx, fx - 24, -84 - lift, 48, 74, 22); paint(ctx, C.B);
      ell(ctx, fx + 4, -12 - lift, 30, 15); paint(ctx, C.B);
      ell(ctx, fx + 6, -10 - lift, 13, 6); ctx.fillStyle = '#4a5068'; ctx.fill();
    }
    if (FX && FX.lean) { ctx.translate(0, -64); ctx.rotate(FX.lean); ctx.translate(0, 64); }   // v1.16: upper body bends at the hips
    const arm = (side) => {
      const k = side === 'R' ? 'R' : 'L';
      let tgt = [lerp(P0[k][0], P1[k][0], tw), lerp(P0[k][1], P1[k][1], tw)];
      if (P1.wave === k) tgt = [tgt[0] + Math.sin(t * 14) * 18, tgt[1] + Math.cos(t * 14) * 6];
      if (anim && anim[k]) tgt = [tgt[0] + anim[k][0] * tw, tgt[1] + anim[k][1] * tw];
      if (P1.sip && k === 'R') { const q = sipAmt(t); tgt = [lerp(tgt[0], 34, q), lerp(tgt[1], -168, q)]; }
      if (walking && !['hold', 'holdUp', 'point', 'cross'].includes(s.pose)) tgt = [tgt[0] + Math.sin(phase * Math.PI + (k === 'R' ? Math.PI : 0)) * 14, tgt[1]];
      tgt[1] += Math.sin(t * TAU / 2.6) * 1.5;
      const pref = 1;   // always outward/downward elbows (natural)
      return drawArm(ctx, SH[k], tgt, pref, k);
    };
    const front = P1.front;
    // arms behind body when idle-ish? keep in front (reads better) except 'cross' handled after body
    // body
    if (seated) ctx.translate(0, SEAT_DY + bob * 0.5);
    const bodyPath = () => blob(ctx, [[0, -184], [52, -172], [76, -122], [72, -74], [40, -54], [0, -50], [-40, -54], [-72, -74], [-76, -122], [-52, -172]], 0.9);
    drawCoat(ctx, bodyPath, t);
    // raised arms go behind the head (realistic overlap), all others in front
    const tgtOf = k => { let tg = [lerp(P0[k][0], P1[k][0], tw), lerp(P0[k][1], P1[k][1], tw)]; return tg; };
    const behind = k => !P1.front && tgtOf(k)[1] < -205 && Math.abs(tgtOf(k)[0]) >= 100;
    let R = null, L = null;
    if (behind('R')) R = arm('R'); if (behind('L')) L = arm('L');
    // head
    ctx.save();
    const tilt = (s.expr === 'thinking' ? -0.08 : s.expr === 'awkward' ? 0.06 : 0) + Math.sin(t * TAU / 5.2) * 0.012;
    ctx.translate(0, -176); ctx.rotate(tilt); ctx.translate(0, 176);
    if (FX) { ctx.translate(FX.hx, FX.hy); ctx.translate(0, -176); ctx.rotate(FX.head); ctx.scale(1, FX.hsy); ctx.translate(0, 176); }
    for (const sg of [-1, 1]) { circ(ctx, sg * 70, -316, 30); paint(ctx, C.B); circ(ctx, sg * 70, -314, 13); ctx.fillStyle = '#454b63'; ctx.fill(); }
    const headPath = () => ell(ctx, 0, -250, 100, 84);
    crescent(ctx, headPath, C.W, C.S, -12, -9);
    drawEyes(ctx, s.expr, t, me);
    const talkAmt = (o.talk === false || s.talk === false) ? 0 : (S?.talkAt ? S.talkAt(t) : 0);
    drawMouth(ctx, s.expr, t, talkAmt);
    if (FX && FX.glasses !== undefined) drawShades(ctx, FX.glasses);
    if (o.hat !== false) drawDeerstalker(ctx, t);
    ctx.restore();
    if (seated && !o.noChair) { ctx.save(); ctx.translate(0, -SEAT_DY - bob * 0.5); drawChairArms(ctx); drawSeatedLegs(ctx); ctx.restore(); }
    // arms (front)
    if (!R) R = arm('R'); if (!L) L = arm('L');
    if (P1.paw === 'finger') { ctx.save(); ctx.translate(R.hand[0], R.hand[1]); rr(ctx, -5.5, -46, 11, 38, 5.5); paint(ctx, C.B); circ(ctx, 0, 0, 19); paint(ctx, C.B); ctx.restore(); }
    if (P1.paw === 'thumb') { ctx.save(); ctx.translate(R.hand[0], R.hand[1]); rr(ctx, -7, -34, 14, 26, 7); paint(ctx, C.B); circ(ctx, 0, 0, 19); paint(ctx, C.B); ctx.restore(); }
    if (P1.paw === 'palm') { ctx.save(); ctx.translate(R.hand[0], R.hand[1]); for (const a of [-0.5, -0.17, 0.17, 0.5]) { ctx.save(); ctx.rotate(a); ell(ctx, 0, -20, 7, 10); paint(ctx, C.B); ctx.restore(); } circ(ctx, 0, 0, 21); paint(ctx, C.B); ell(ctx, 0, 2, 10, 8); ctx.fillStyle = '#4a5068'; ctx.fill(); ctx.restore(); }
    // held prop in right paw
    const holdK = s.hold ?? P1.hold;
    if (holdK) {
      const fn = typeof holdK === 'function' ? holdK : HELD[holdK];
      if (fn) { ctx.save(); ctx.translate(R.hand[0], R.hand[1] + 6); ctx.rotate(s.holdRot ?? P1.holdRot ?? 0.12); fn(ctx, t, s.holdOpts || o.holdOpts); ctx.restore(); circ(ctx, R.hand[0], R.hand[1], 19); paint(ctx, C.B); }
    }
    const lensK = s.holdL !== undefined ? s.holdL : (o.lens === false || P1.noLens ? null : 'magnifier');
    if (lensK) { const fn = typeof lensK === 'function' ? lensK : HELD[lensK]; if (fn) { ctx.save(); ctx.translate(L.hand[0], L.hand[1]); ctx.rotate((POSES[s.pose]?.lensRot ?? -0.18) + Math.sin(t * TAU * 30 / 128) * 0.04); /* gentle searching loop, 128 f */ if (P1.lensScale) ctx.scale(P1.lensScale, P1.lensScale); fn(ctx, t); ctx.restore(); circ(ctx, L.hand[0], L.hand[1], 19); paint(ctx, C.B); } }
    ctx.restore();
    // emotes (not mirrored)
    const emoDraw = (c, head) => { for (const em of me._emotes || []) { const u = (t - em.t) / em.dur; if (u >= 0 && u <= 1 && HEAD_EMOTES.has(em.kind) === head) drawEmote(c, em.kind, u, t, (HEAD_EMOTES.has(em.kind) ? 0 : 78 * facing) + (FX ? FX.dx * facing : 0), -352 + (FX ? FX.dy : 0), em.dur); } };
    emoDraw(ctx, false); if (globalThis.__P3DEFER) globalThis.__P3DEFER.push(c => emoDraw(c, true)); else emoDraw(ctx, true);   // 3D: the v1.16 head effects (smoke, steam…) are drawn after the outline pass so they stay light
    HATFX = null; me._lookFx = null;
    INK.w = inkPrev;
  };
  return e;
}

/**
 * K.cameo(opts): Pancho appears only for a moment (STYLE_BOOK §6.3): pops in from his feet at `at`,
 * acts, and shrinks out at `until` (default: 0.25 s before the scene ends, i.e. 6 f before the dissolve).
 * opts = panda opts + { at, until, side: 'left' | 'right' }  (side sets x and facing toward the centre)
 */
export function cameo(o = {}) {
  const side = o.side ?? 'left';
  return panda({ x: side === 'right' ? 1660 : 300, facing: side === 'right' ? -1 : 1, y: 905, ...o,   // v1.14: feet a little higher, clear of the subtitle band
    in: o.in ?? { type: 'arrive', t: o.at ?? 0 }, out: o.out ?? { type: 'shrink', t: o.until ?? 'end-0.25' } });
}
