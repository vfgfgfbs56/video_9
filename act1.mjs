// ACT 1 — the hook (a giant ship on the Pacific throws an anchor, it hooks the castle and the whole park slides into the sea
// like a tablecloth), the rules (194 suspects, 5 clues, the tiny popcorn bucket, the opening clock) and the crime scene: the
// empty lot, the note, the burnt toothpick and the witness — the park's night-shift cat. L001–L062.
import { HK, SS } from './heist.mjs';
const CART_SEAT = { dx: -70, dy: -78, s: 0.6 };
import * as R3 from './picsreal.mjs';
export default (K, X) => {
  const { W, A, S, P, E, mapScene, setScene, beatScene, chip, C, Title, robe, popBucket } = X;
  const ch = [];

  /** popcorn flying out of the bucket (a burst at t0, from x0,y0) */
  const PopBurst = (o = {}) => E({ x: 0, y: 0, h: 10, in: 'none', sfx: { in: false }, qa: false, z: 30, ...o, onBake: (me, S_, T) => { me._t0 = T(o.at ?? 0); } }, (ctx, t, me) => { const u = t - me._t0; if (u < 0 || u > 2.2) return; const r = K.rng(5);
    for (let i = 0; i < 26; i++) { const vx = (r() - 0.5) * 900, vy = -500 - r() * 600; const x = (o.x0 ?? 1500) + vx * u, y = (o.y0 ?? 760) + vy * u + 900 * u * u; if (y > 960) continue; K.circ(ctx, x, y, 9 + r() * 5); ctx.fillStyle = '#fff4d0'; ctx.fill(); ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 2; ctx.stroke(); } });
  /** night insert: the ship, the anchor and the park sliding away (the cat's memory) */
  const memory = (ctx, t, w, h) => { const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#060a22'); g.addColorStop(0.6, '#1e2450'); g.addColorStop(0.61, '#0e1838'); g.addColorStop(1, '#0a1028'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    const r = K.rng(3); for (let i = 0; i < 50; i++) { K.circ(ctx, (r() - 0.5) * w, -h / 2 + r() * h * 0.55, r() * 1.4 + 0.4); ctx.fillStyle = '#fff'; ctx.fill(); }
    const u = (t % 5) / 5; const sx = -w * 0.3; ctx.fillStyle = '#05060e'; ctx.beginPath(); ctx.moveTo(sx - 120, h * 0.1); ctx.lineTo(sx + 120, h * 0.1); ctx.lineTo(sx + 100, h * 0.1 + 34); ctx.lineTo(sx - 110, h * 0.1 + 34); ctx.fill(); ctx.fillRect(sx + 50, h * 0.1 - 50, 40, 50); ctx.fillRect(sx - 20, h * 0.1 - 90, 6, 90);
    const cx = w * 0.18 - u * u * w * 0.4, cy = h * 0.1 + 10; P.drawCastle2D(ctx, cx, cy, 0.55, '#c8b8d8', '#3a4a9a');
    ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(sx - 17, h * 0.1 - 90); ctx.quadraticCurveTo((sx + cx) / 2, -h * 0.35, cx, cy - 80); ctx.stroke(); ctx.setLineDash([]);
    K.text(ctx, '3:00 AM', w / 2 - 80, -h / 2 + 36, { size: 30, color: '#ffd23f', ow: 3, shadow: 0 }); };
  /** what the cat saw: a dark flag on a mast, only the shape */
  const darkFlag = (ctx, t, w, h) => { ctx.fillStyle = '#0a0e22'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-w * 0.3, -h * 0.4, 6, h * 0.8);
    ctx.save(); ctx.translate(-w * 0.3 + 6, -h * 0.36); ctx.fillStyle = '#2a2e3e'; ctx.fillRect(0, 0, w * 0.5, h * 0.36); ctx.restore(); K.text(ctx, '?', w * 0.0, -h * 0.18, { size: 90, color: '#ffd23f', ow: 5, shadow: 0 }); };

  // ============================================================ GANCHO
  const hook = [];
  // 0:00 — Disneyland at night; the ship on the horizon throws an anchor; it hooks the castle; the park slides into the sea.
  // 0:00 — Disneyland at night, full of people and rides, fireworks; a giant lasso flies from the ship on the Pacific, drops
  // around the castle keep, cinches, and rips the castle out with its roots; it flies to the ship; a crater is left; panic.
  // 0:00–3:00 the park in full swing (rides, fireworks, crowd) while a giant container ship sails in behind it; a lasso flies from
  // its crane and closes around the castle; two seconds of strain (the castle shudders, heaves, cracks run, dust, screams);
  // the castle tears out with its root ball, flies to the ship and slams onto the deck (camera jolt, the hull dips); it sails away.
  hook.push(beatScene({ set: S.park({ time: 'night', mode: 'heist' }), dur: HK.end, allowHold: HK.end, enter: 'cut', clock: false, _freeCam: true, camStyle: 'free', snow: false,
    cam: [{ t: 0, x: 960, y: 520, zoom: 1.06 }, { t: HK.shipIn, x: 900, y: 505, zoom: 1.04, ease: 'inOut' }, { t: HK.cinch, x: 960, y: 500, zoom: 1.08, ease: 'inOut' }, { t: HK.tug + 0.4, x: 960, y: 520, zoom: 1.24, ease: 'inOut' },
      { t: HK.rip, x: 960, y: 520, zoom: 1.26 }, { t: HK.fly0 + 0.4, x: 820, y: 470, zoom: 1.04, ease: 'inOut' }, { t: HK.end, x: 740, y: 450, zoom: 1.0, ease: 'inOut' }],
    shake: [{ t: HK.tug, amp: 3, dur: 2.0 }, { t: HK.rip, amp: 16, dur: 0.7 }],
    sfx: [{ t: 0.02, kind: 'firework', gain: -6 }, { t: 0.1, kind: 'cheer', gain: -10, dur: 2.6 }, { t: 0.45, kind: 'firework', gain: -8 }, { t: 0.85, kind: 'firework', gain: -8 }, { t: 1.5, kind: 'firework', gain: -9 },
      { t: 1.9, kind: 'firework', gain: -9 }, { t: 2.6, kind: 'firework', gain: -9 }, { t: 0.6, kind: 'honk', gain: -2, dur: 2.4 },
      { t: HK.lasso0 - 0.05, kind: 'swoosh_big', gain: 0 }, { t: HK.lasso0 + 0.35, kind: 'swish', gain: -4 }, { t: HK.land, kind: 'cloth', gain: 2 }, { t: HK.land + 0.2, kind: 'gasp', gain: -4 },
      { t: HK.cinch + 0.1, kind: 'stomp', gain: 2 }, { t: HK.tug, kind: 'rumble', gain: 4, dur: 2.2 }, { t: HK.tug + 0.05, kind: 'ice_crack', gain: 0, dur: 2.0 }, { t: HK.tug + 0.3, kind: 'creak', gain: -2, dur: 1.8 },
      { t: HK.tug + 0.35, kind: 'scream', gain: -2, dur: 2.2 }, { t: HK.tug + 1.2, kind: 'ice_crack', gain: 0, dur: 0.9 },
      { t: HK.rip, kind: 'exp', gain: 2 }, { t: HK.rip + 0.02, kind: 'crash', gain: -2 }, { t: HK.rip + 0.15, kind: 'scream', gain: 0, dur: 1.6 }, { t: HK.fly0, kind: 'swoosh_big', gain: 2 },
      { t: HK.end - 0.4, kind: 'swish', gain: -2 }] }));
  // the ship, close: the castle drops out of the sky onto the deck (camera jolt, the hull dips, spray), then it sails away
  hook.push(beatScene({ set: S.shipShot({}), dur: SS.end, allowHold: SS.end, enter: 'cut', clock: false, _freeCam: true, camStyle: 'free', snow: false,
    cam: [{ t: 0, x: 960, y: 520, zoom: 1.0 }, { t: SS.hit, x: 960, y: 540, zoom: 1.04, ease: 'in' }, { t: SS.sail0, x: 980, y: 540, zoom: 1.06, ease: 'inOut' }, { t: SS.end, x: 1040, y: 540, zoom: 1.05, ease: 'inOut' }],
    shake: [{ t: SS.hit, amp: 22, dur: 0.8 }],
    sfx: [{ t: 0.05, kind: 'swoosh_big', gain: 2 }, { t: SS.hit, kind: 'crash', gain: 4 }, { t: SS.hit + 0.02, kind: 'thud', gain: 4 }, { t: SS.hit + 0.1, kind: 'wave', gain: 0 }, { t: SS.hit + 0.35, kind: 'creak', gain: -4, dur: 1.2 },
      { t: SS.sail0 - 0.2, kind: 'honk', gain: 0, dur: 2.2 }, { t: SS.sail0 + 0.5, kind: 'wave', gain: -6 }, { t: SS.end - 1.2, kind: 'angry', gain: -8 }] }));
  // the hole: a close look at the crater, people at its edge (shocked, angry, filming), water from a broken pipe, sparks
  hook.push(beatScene({ set: S.park({ time: 'night', mode: 'crater' }), dur: 2.6, allowHold: 2.6, enter: 'dissolve', clock: false, _freeCam: true, camStyle: 'free', snow: false,
    cam: [{ t: 0, x: 960, y: 540, zoom: 1.08 }, { t: 2.6, x: 960, y: 560, zoom: 1.0, ease: 'out' }],
    sfx: [{ t: 0.02, kind: 'angry', gain: -2 }, { t: 0.1, kind: 'splash', gain: -6 }, { t: 0.3, kind: 'emote_anger', gain: -4 }, { t: 0.6, kind: 'emote_question', gain: -6 }, { t: 0.9, kind: 'buzz', gain: -12 }, { t: 1.3, kind: 'angry', gain: -6 }] }));
  // "Se acabó la función." — the whole park is still there, only the castle is missing: a smoking crater; something blows up
  // inside it, the crowd screams, the ferris wheel rocks and creaks
  hook.push(setScene({ from: 'L001', to: 'L001', set: S.park({ time: 'night', mode: 'holed', wheel: 'wobble', explode: [0.9] }), enter: 'dissolve', capStart: 0.15, clock: false, snow: false,
    shake: [{ t: 0.9, amp: 6, dur: 0.5 }],
    sfx: [{ t: 0.9, kind: 'exp', gain: 0 }, { t: 1.0, kind: 'scream', gain: -4, dur: 1.4 }, { t: 0.3, kind: 'creak', gain: -6, dur: 1.6 }] }));
  // the USA runs out in a bathrobe with popcorn; Demi skids in on a golf cart
  hook.push(setScene({ from: 'L002', to: 'L003', set: S.lot({ time: 'night', crowd: true, wheel: { fall: 4.3 }, explode: [0.75] }), enter: 'dissolve', capStart: 0.1, clock: false, snow: false,
    balls: { USA: [1560, 900, 120] }, expr: { USA: 'shock' }, props: { USA: robe }, ballIn: { USA: 'slideR' }, ballAt: { USA: 0 },
    shake: [{ t: 'c0+0.1', amp: 10 }],
    sfx: [{ t: 0.75, kind: 'exp', gain: -2 }, { t: 0.85, kind: 'scream', gain: -6, dur: 1.4 }, { t: 2.6, kind: 'creak', gain: -4, dur: 1.6 }, { t: 5.65, kind: 'crash', gain: -2 }, { t: 5.75, kind: 'scream', gain: -8, dur: 1.2 }, { t: 'c0', kind: 'angry', gain: -2 }, { t: 'c0+0.3', kind: 'pop_soft', gain: 0 }, { t: 'c1-1.0', kind: 'swoosh_big', gain: -6 }, { t: 'c1-0.3', kind: 'brake', gain: 0 }, { t: 'c1-0.1', kind: 'slide_up', gain: 0 }],
    els: () => [PopBurst({ at: 'c0+0.3', x0: 1660, y0: 820 }),
      // Demi drives in, seated behind the wheel: cart body, then Demi on the seat, then the near side panel, wheel and windshield over him
      P.GolfCart({ x: -300, y: 960, z: 9, at: 'c1-1.1', lights: true, skidAt: 'c1-0.2', moves: [{ t: 'c1-1.1', dur: 0.9, x: 760, ease: 'out' }] }),
      K.panda({ x: -300 + CART_SEAT.dx, y: 960 + CART_SEAT.dy, s: CART_SEAT.s, facing: 1, pose: 'sit', noChair: true, expr: 'determined', at: 'c1-1.1', in: 'none', z: 10,
        moves: [{ t: 'c1-1.1', dur: 0.9, x: 760 + CART_SEAT.dx, ease: 'out' }], acts: [{ t: 'c1+0.1', pose: 'sitPoint', emote: '!' }, { t: 'c1+1.2', pose: 'sitTalk' }] }),
      P.GolfCart({ x: -300, y: 960, z: 11, at: 'c1-1.1', part: 'front', moves: [{ t: 'c1-1.1', dur: 0.9, x: 760, ease: 'out' }] })] }));
  // 194 suspects, five clues; the last one standing is the thief
  hook.push(mapScene({ from: 'L004', to: 'L007', clock: false, sub: 'CINCO PISTAS',
    events: [{ t: 'c0', suspect: W.states().filter(c => c !== 'USA'), until: 'c3' }, { t: 0, spotlight: ['USA'], until: 'c0' }],
    cam: [{ t: 0, ...W.world() }],
    faces: [...['CHN', 'IND', 'AUS', 'RUS', 'COD', 'SAU', 'IDN', 'KAZ', 'ZAF', 'TUR', 'ITA', 'ESP', 'DEU', 'NGA', 'MEX', 'FRA', 'IRN', 'CAN', 'PER', 'DNK', 'SWE'].map((c, i) => ({ c, at: `c0+${(0.3 + i * 0.06).toFixed(2)}`, expr: i % 3 ? 'suspicious' : 'nervous', until: 'c3+0.3', hat: false })),
      { c: 'USA', expr: 'shock', at: 0.05, acts: [{ t: 'c2', expr: 'angry' }] }],
    demiActs: [{ t: 'c0', pose: 'pointUp', expr: 'determined', emote: '!' }, { t: 'c1', pose: 'point', expr: 'smug' }, { t: 'c3', pose: 'hips', expr: 'smug' }],
    els: () => [K.banner3d({ y: 205, size: 70, text: '194 SOSPECHOSOS', at: 'c0+0.15', hold: 1.25, color: C.red }), K.banner3d({ y: 205, size: 70, text: '5 PISTAS', at: 'c0+1.75', hold: 1.3, color: '#2647c8' }),
      K.banner3d({ y: 205, size: 64, text: 'EL ÚLTIMO = EL LADRÓN', at: 'c1+0.1', hold: 1.6, color: '#1c2236' })] }));
  // the tiny popcorn bucket: count them
  hook.push(setScene({ from: 'L008', to: 'L010', set: S.lot({ time: 'night', crowd: true }), clock: false, snow: false,
    demi: { pose: 'present', expr: 'happy', acts: [{ t: 'c1', pose: 'pointDown', expr: 'smug', emote: '!' }, { t: 'c2', pose: 'wave', expr: 'happy' }] }, demiAll: true,
    sfx: [{ t: 'c0+0.2', kind: 'slide_up', gain: -4 }, { t: 'c1', kind: 'pop_soft', gain: 0 }],
    els: () => [P.GolfCart({ x: 1180, y: 960, z: 9, at: 0, in: 'none' }),
      chip('¿CUÁNTOS CUBOS?', 1250, 330, { at: 'c1+0.2', size: 50 }), K.tag({ text: 'ESCONDIDO', x: 1450, y: 640, to: [-110, 260], at: 'c1+0.4' }),
      chip('CUÉNTALOS', 1250, 450, { at: 'c2', size: 44, color: C.red })] }));
  // the opening clock: 36 hours, nobody at the gate yet
  hook.push(setScene({ from: 'L011', to: 'L012', set: S.lot({ time: 'night', crowd: true, explode: [1.3] }), clock: false, snow: false,
    balls: { USA: [1000, 900, 130] }, expr: { USA: 'cry' }, props: { USA: robe }, ballIn: { USA: 'pop' },
    sfx: [{ t: 'c0+0.3', kind: 'tick', gain: 0 }, { t: 'c0+0.9', kind: 'tick', gain: -2 }, { t: 1.3, kind: 'exp', gain: -8 }],
    els: () => [A.Countdown({ v: 36, head: 'EL PARQUE ABRE', in: 'slideD', at: 'c0+0.2', x: 1500, y: 300, s: 1.5 }), P.Visitors({ v: 0, in: 'slideD', at: 'c0+0.7', x: 1500, y: 470, s: 1.2 }),
      K.tag({ text: '¡SIN PARQUE!', x: 640, y: 420, to: [180, 300], at: 'c1' })] }));
  hook.push(beatScene({ set: S.park({ time: 'night', mode: 'holed', wheel: 'fallen' }), clock: false, sfx: [{ t: 0.15, kind: 'punch', gain: 2 }, { t: 1.2, kind: 'stamp', gain: 2 }], shake: [{ t: 0.15, amp: 10 }], snow: false,
    els: () => [Title({ at: 0.15, y: 360 }), A.Stamp({ text: 'CASO ABIERTO', x: 1260, y: 660, size: 70, at: 1.2, rot: -0.1, color: C.red })] }));
  ch.push({ title: 'GANCHO', scenes: hook });

  // ============================================================ LA ESCENA DEL CRIMEN
  const cr = [];
  cr.push(setScene({ from: 'L013', to: 'L021', set: S.lot({ time: 'dawn', tape: true }), enter: 'dip', clockV: 36, visV: 0,
    balls: { USA: [1560, 900, 115] }, expr: { USA: 'sad' }, props: { USA: robe },
    demi: { pose: 'magnify', expr: 'determined', acts: [{ t: 'c3', pose: 'think', expr: 'thinking', emote: '?' }, { t: 'c7', pose: 'scared', expr: 'surprised', emote: '!' }, { t: 'c8', pose: 'headScratch', expr: 'awkward' }] },
    sfx: [{ t: 0.2, kind: 'swish_soft', gain: -10 }],
    els: () => [chip('LA ESCENA DEL CRIMEN · ANAHEIM, CALIFORNIA', 960, 120, { at: 0.2, until: 'c2', size: 34, color: '#2a6ad8' }),
      P.Pic('crowd55', { x: 960, y: 420, w: 560, h: 360, label: '17 DE JULIO DE 1955', labelColor: '#6a4a1a', at: 'c2', until: 'c3.end', out: 'pop' }),
      chip('CASTILLO', 760, 300, { at: 'c4', until: 'c6.end', size: 40 }), chip('MONTAÑAS RUSAS', 1110, 300, { at: 'c4+0.6', until: 'c6.end', size: 40, color: C.red }),
      chip('TREN', 760, 400, { at: 'c5', until: 'c6.end', size: 40, color: '#2a6ad8' }), chip('BARCO DE VAPOR', 1110, 400, { at: 'c5+0.6', until: 'c6.end', size: 40, color: '#2a6ad8' }),
      P.Pic('matterhorn', { x: 960, y: 420, w: 460, h: 340, label: '¿NIEVE?', labelColor: '#2a6ad8', at: 'c6', until: 'c8.end', out: 'pop' }),
      chip('DE MENTIRA', 960, 650, { at: 'c8', size: 44, color: C.red })] }));
  cr.push(setScene({ from: 'L022', to: 'L031', set: S.lot({ time: 'dawn', tape: true }), clockV: 36, visV: 0,
    balls: { USA: [1700, 900, 100] }, expr: { USA: 'sad' }, props: { USA: robe },
    demi: { pose: 'magnify', expr: 'determined', acts: [{ t: 'c1', pose: 'hold', expr: 'thinking' }, { t: 'c3', pose: 'think', expr: 'smug' }, { t: 'c5', pose: 'magnify', expr: 'determined' }, { t: 'c7', pose: 'headScratch', expr: 'thinking', emote: '?' }, { t: 'c9', pose: 'phone', expr: 'determined' }] }, demiAll: true,
    sfx: [{ t: 'c1', kind: 'paper', gain: 0 }, { t: 'c5', kind: 'clink', gain: -4 }, { t: 'c8', kind: 'steam', gain: -6 }],
    els: () => [P.Note({ x: 900, y: 940, s: 0.28, at: 'c0+0.3', rot: -0.1, in: 'pop', z: 7 }), P.Pick({ x: 1180, y: 940, s: 0.3, at: 'c0+0.5', rot: 0.1, in: 'pop', z: 7 }),
      chip('1', 900, 860, { at: 'c1', size: 36 }), chip('2', 1180, 860, { at: 'c5', size: 36 }),
      P.Note({ x: 1000, y: 420, s: 1.25, at: 'c1+0.2', until: 'c4.end', hud: true, z: 85, out: 'pop', write: true, circleAt: 'c2' }),
      P.Pick({ x: 1000, y: 460, s: 1.4, at: 'c5+0.1', until: 'c8.end', hud: true, z: 85, out: 'pop', rot: -0.15 }), chip('QUEMADO', 1000, 220, { at: 'c7+0.2', until: 'c8.end', size: 46, color: '#a85a1a' }),
      chip('AL LABORATORIO', 960, 260, { at: 'c9+0.2', size: 46, color: '#2a7ad8' })] }));
  { // the witness: the park's night-shift cat
    cr.push(setScene({ from: 'L032', to: 'L062', set: S.lot({ time: 'dawn', tape: true }), clockV: 36, visV: 0,
      balls: { USA: [1760, 900, 90] }, expr: { USA: 'sad' }, props: { USA: robe },
      demi: { pose: 'scared', expr: 'surprised', acts: [{ t: 'c2', pose: 'inspect', expr: 'suspicious' }, { t: 'c10', pose: 'write', expr: 'determined' }, { t: 'c13', pose: 'magnify', expr: 'thinking' }, { t: 'c17', pose: 'scared', expr: 'shock', emote: '!' }, { t: 'c19', pose: 'point', expr: 'determined' }, { t: 'c22', pose: 'think', expr: 'thinking', emote: '?' }, { t: 'c28', pose: 'facepalm', expr: 'awkward' }] },
      sfx: [{ t: 'c0-0.4', kind: 'cloth', gain: -2 }, { t: 'c13', kind: 'swoosh_big', gain: -4 }, { t: 'c16', kind: 'thud', gain: -4 }, { t: 'c29', kind: 'yawn', gain: -4 }],
      els: () => [P.Gato({ x: 1300, y: 955, s: 0.95, at: 'c0-0.3', in: 'slideR', z: 11, acts: [{ t: 'c29', state: 'yawn' }, { t: 'c30', state: 'sleep' }] }),
        chip('GATO DEL PARQUE · TURNO DE NOCHE', 1000, 140, { at: 'c2+0.3', until: 'c4', size: 38 }),
        chip('DE DÍA: DORMIR', 960, 300, { at: 'c4', until: 'c6.end', size: 42 }), chip('DE NOCHE: RATONES', 960, 400, { at: 'c5', until: 'c6.end', size: 42, color: C.red }),
        chip('DESDE HACE DÉCADAS', 960, 300, { at: 'c6', until: 'c7.end', size: 42, color: '#2a6ad8' }), chip('SUELDO: COMIDA', 960, 300, { at: 'c8', until: 'c9.end', size: 46 }), K.tag({ text: '¡AUMENTO!', x: 1280, y: 520, to: [-60, 260], at: 'c9', until: 'c10' }),
        P.Pic('', { x: 900, y: 420, w: 600, h: 380, label: 'A LAS 3 DE LA MAÑANA', labelColor: '#1e2450', at: 'c11', until: 'c18.end', out: 'pop', pic: R3.shipNight }),
        chip('COMO UN MANTEL', 900, 160, { at: 'c15+0.2', until: 'c16.end', size: 44, color: C.red }), chip('¡SALTÉ!', 1500, 600, { at: 'c18', until: 'c18.end', size: 44 }),
        chip('MAR ADENTRO', 900, 300, { at: 'c20', until: 'c20.end+0.3', size: 46, color: '#2a6ad8' }),
        P.Pic('', { x: 900, y: 420, w: 520, h: 360, label: '¿QUÉ BANDERA?', labelColor: '#1e2450', at: 'c21', until: 'c27.end', out: 'pop', pic: darkFlag }),
        chip('LUEGO', 960, 300, { at: 'c28', size: 50, color: C.red })] }));
  }
  cr.push(beatScene({ set: S.lot({ time: 'dawn', tape: true }), clockV: 36, visV: 0, sfx: [{ t: 0.3, kind: 'pop_soft', gain: -2 }],
    els: () => [P.Gato({ x: 1300, y: 955, s: 0.95, at: 0, in: 'none', state: 'sleep', name: false }), P.Popcorn({ x: 1420, y: 960, s: 1.0, at: 0.4 })] }));
  ch.push({ title: 'LA ESCENA DEL CRIMEN', scenes: cr });
  return ch;
};
