// ACT 6 — PISTA 5 (the satellite follows the ship into the Øresund; 5 = 2), EL DUELO (Denmark vs Sweden), EL LABORATORIO (UV on
// the toothpick: a red paper flag with a white cross — a Danish cake flag; "siglos" = Bakken 1583 = DENMARK), LA CONFESIÓN
// (Tivoli 1951, Andersen) and the FINAL (the park comes back just in time, 20-second recap). L587–L783 (+ outro L784–L786).
import { geo, ANAHEIM, CPH } from './lib.mjs';
import { HT } from './dlsets.mjs';
export default (K, X) => {
  const { W, A, A2, S, P, E, mapScene, setScene, beatScene, waveScene, clueCard, summaryCard, chip, C, at, mapFx, Title, robe } = X;
  const ch = [];
  const kill = (from, id, codes, off = '+0.4') => ({ t: at(from, id, '.end' + off), kill: codes, stagger: 0.25 });
  const Train = (codes, keys, o = {}) => P.Train({ vAt: S.vAt, codes, keys, ...o });
  // the ship's route on the map
  const ROUTE = [ANAHEIM, geo(-112, 22), geo(-92, 12), geo(-80, 8.5), geo(-70, 16), geo(-55, 25), geo(-32, 38), geo(-12, 47), geo(-5, 50), geo(3, 54.5), geo(7.5, 57.6), geo(11.2, 57.2), geo(12.0, 56.2), geo(12.75, 55.62)];
  const polyAt = (pts, u) => { const L = pts.length - 1, f = K.clamp(u) * L, i = Math.min(L - 1, Math.floor(f)), k = f - i; return { i, tip: [K.lerp(pts[i][0], pts[i + 1][0], k), K.lerp(pts[i][1], pts[i + 1][1], k)] }; };
  const route = (t0, dur, rev = false) => mapFx((ctx, t, z, SC) => { const T0 = typeof t0 === 'string' ? SC?.T?.(t0) ?? 0 : t0; const u = K.clamp((t - T0) / dur); if (u <= 0) return; const pts = rev ? [...ROUTE].reverse() : ROUTE; const { i, tip } = polyAt(pts, u);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...pts[0]); for (let j = 1; j <= i; j++) ctx.lineTo(...pts[j]); ctx.lineTo(...tip); ctx.setLineDash([10 / z, 7 / z]); ctx.lineWidth = 8 / z; ctx.strokeStyle = 'rgba(20,24,40,.5)'; ctx.stroke(); ctx.lineWidth = 4.5 / z; ctx.strokeStyle = '#ffd23f'; ctx.stroke(); ctx.setLineDash([]);
    ctx.translate(...tip); ctx.scale(1 / z, 1 / z); ctx.fillStyle = '#1c2232'; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(20, 12); ctx.lineTo(-22, 12); ctx.fill(); ctx.fillStyle = '#f2d8d0'; ctx.fillRect(-8, -16, 16, 16); ctx.fillStyle = '#3d63c8'; ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(0, -30); ctx.lineTo(10, -16); ctx.fill(); ctx.restore(); }, 30);

  // ============================================================ PISTA 5 — EL ESTRECHO
  const p5 = []; const ON = { clockV: 12, visV: 9800 };
  p5.push(clueCard({ kicker: 'PISTA 5', title: 'EL ESTRECHO', count: 5, clockV: 18, clockVals: [{ t: 1.0, v: 12 }], visV: 9800, set: S.oresund({ labels: false }) }));
  { const F = 'L587', T = 'L599';
    p5.push(mapScene({ from: F, to: T, ...ON, sub: 'EL ESTRECHO', focus: ['DNK', 'SWE'], speakPath: false,
      cam: [{ t: 0, ...W.fit(['USA', 'DNK', 'BRA'], 0.05) }, { t: at(F, 'L590'), ...W.fit(['DNK', 'SWE', 'NOR'], 0.1), ease: 'inOut', dur: 1.4 }, { t: at(F, 'L594'), ...W.fit(['DNK'], 0.05), ease: 'inOut', dur: 1.0 }],
      faces: [{ c: 'USA', expr: 'suspicious', at: 0.1, until: at(F, 'L590') }],
      demiActs: [{ t: at(F, 'L590'), pose: 'magnify', expr: 'determined' }, { t: at(F, 'L593'), pose: 'explain', expr: 'smug' }, { t: at(F, 'L595'), pose: 'think', expr: 'worried' }, { t: at(F, 'L598'), pose: 'pointBoth', expr: 'determined' }],
      sfx: [{ t: 0.3, kind: 'blip', gain: -4 }, { t: at(F, 'L594'), kind: 'drop', gain: -4 }, { t: at(F, 'L595'), kind: 'swish_soft', gain: -2 }],
      els: () => [chip('VISTA DE SATÉLITE', 960, 140, { at: 0.2, until: at(F, 'L589', '.end'), size: 40, color: '#2a6ad8' }), route(0.3, 7.5),
        chip('ØRESUND', 960, 160, { at: at(F, 'L591'), until: at(F, 'L593', '.end+0.3'), size: 60, color: '#2a6ad8' }),
        mapFx((ctx, t, z, SC) => { const t0 = SC?.T?.(at(F, 'L595')) ?? 1e9; const u = K.clamp((t - t0) / 0.8); if (u <= 0) return; const [x, y] = geo(12.75, 55.6); ctx.save(); ctx.globalAlpha = 0.92 * u; for (let k = 0; k < 7; k++) { const r = K.rng(k + 1); K.circ(ctx, x + (r() - 0.5) * 2.4 + Math.sin(t * 0.6 + k) * 0.2, y + (r() - 0.5) * 1.6, (0.7 + r() * 0.6)); ctx.fillStyle = '#f4f6fa'; ctx.fill(); } ctx.restore(); }, 35),
        summaryCard('PISTA 5', ['SU PAÍS ESTÁ EN LA ORILLA', 'DEL ØRESUND'], { at: at(F, 'L599', '+0.6'), x: 760, y: 300 })] }));
  }
  { const F = 'L600', T = 'L608';
    p5.push(mapScene({ from: F, to: T, ...ON, sub: 'EL ØRESUND', events: [kill(F, 'L608', ['NOR', 'FIN', 'ISL'])], focus: ['NOR', 'FIN', 'ISL', 'DNK'],
      demiActs: [{ t: at(F, 'L608'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L608', '.end+0.4'), kind: 'pop_del', gain: 0 }] }));
  }
  { const CODES = ['ISL', 'NOR', 'FIN', 'BRA', 'GBR', 'DEU', 'CHE', 'AUT'];
    p5.push(setScene({ from: 'L609', to: 'L611', set: S.vagon({}), enter: 'dip', ...ON, snow: false, noGrada: CODES, capStart: 0.3,
      sfx: [...[0.3, 0.8, 1.3].map(t => ({ t, kind: 'tick_soft', gain: -4 }))],
      els: () => [Train(CODES, [{ t: 0, u: 0.16, from: 0.06, dur: 3, ease: 'out' }], { gap: 0.03, expr: { ISL: 'laugh', NOR: 'smug', FIN: 'sad', BRA: 'happy' } })] }));
  }
  { const F = 'L612', T = 'L617';
    p5.push(setScene({ from: F, to: T, set: S.oresund({}), enter: 'dip', ...ON, snow: false,
      balls: { DNK: [560, 898, 100], SWE: [1360, 898, 100] }, flip: { SWE: true },
      demi: { pose: 'pointBoth', expr: 'determined', acts: [{ t: 'c1', pose: 'presentBoth', expr: 'determined' }] }, demiX: 960,
      sfx: [{ t: 0.3, kind: 'whoosh', gain: -2 }],
      els: () => [K.banner3d({ y: 120, size: 64, text: 'QUEDAN 2', at: 'c0+0.1', hold: 1.6, color: '#2647c8' })] }));
  }
  p5.push(beatScene({ set: S.oresund({}), ...ON, dur: 2.0, snow: false, sfx: [{ t: 0.4, kind: 'pop_soft', gain: -4 }],
    els: () => [P.Popcorn({ x: 980, y: 500, s: 0.45, at: 0.4, z: 30 })] }));
  ch.push({ title: 'PISTA 5 · EL ESTRECHO', scenes: p5 });

  // ============================================================ GIRO 3 — EL DUELO
  const du = []; const D = { clockV: 12, visV: 9800 }; const DB = { DNK: [420, 898, 104], SWE: [1540, 898, 104] };
  du.push(setScene({ from: 'L618', to: 'L641', set: S.oresund({}), enter: 'dip', ...D, snow: false, balls: DB, flip: { SWE: true },
    demi: { pose: 'cross', expr: 'determined', acts: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c8', pose: 'holdUp', expr: 'suspicious' }, { t: 'c14', pose: 'think', expr: 'thinking' }, { t: 'c21', pose: 'explain', expr: 'suspicious' }] }, demiX: 960,
    sfx: [{ t: 0.2, kind: 'heartbeat', gain: -6 }, { t: 'c7', kind: 'giggle', gain: -4 }],
    els: () => [chip('EL DUELO', 960, 130, { at: 0.2, until: 'c1', size: 56, color: C.red }),
      P.Pic('grona', { x: 960, y: 380, w: 480, h: 320, label: 'ESTOCOLMO · 1883', labelColor: '#2a4ab8', at: at('L618', 'L621'), until: at('L618', 'L624', '.end'), out: 'pop' }),
      P.Note({ x: 960, y: 380, s: 0.9, at: at('L618', 'L626'), until: at('L618', 'L627', '.end'), hud: true, z: 85, out: 'pop', circleAt: at('L618', 'L627') }), chip('UN SIGLO ≠ SIGLOS', 960, 600, { at: at('L618', 'L627'), until: at('L618', 'L627', '.end+0.3'), size: 44, color: C.red }),
      chip('EN UNA ISLA', 960, 300, { at: at('L618', 'L630'), until: at('L618', 'L631', '.end'), size: 46 }),
      P.Pic('tivoli', { x: 960, y: 380, w: 480, h: 320, label: 'COPENHAGUE · 1843', labelColor: '#c8203a', at: at('L618', 'L636'), until: at('L618', 'L636', '.end+0.3'), out: 'pop' }),
      chip('Y OTRO MÁS VIEJO…', 960, 300, { at: at('L618', 'L637'), until: at('L618', 'L638', '.end+0.3'), size: 46, color: C.red })] }));
  du.push(setScene({ from: 'L642', to: 'L668', set: S.oresund({}), ...D, snow: false, balls: DB, flip: { SWE: true },
    demi: { pose: 'think', expr: 'thinking', acts: [{ t: at('L642', 'L648'), pose: 'headScratch', expr: 'surprised', emote: '?' }, { t: at('L642', 'L652'), pose: 'explain', expr: 'determined' }, { t: at('L642', 'L664'), pose: 'present', expr: 'determined' }, { t: at('L642', 'L668'), pose: 'pointUp', expr: 'determined', emote: '!' }] }, demiX: 960, demiGap: 4,
    sfx: [{ t: at('L642', 'L646'), kind: 'emote_anger', gain: -4 }, { t: at('L642', 'L650'), kind: 'stomp', gain: -4 }, { t: at('L642', 'L651'), kind: 'stomp', gain: -4 }],
    els: () => [P.Pic('skane', { x: 960, y: 380, w: 480, h: 320, label: 'ESCANIA', labelColor: '#2a4ab8', at: at('L642', 'L647'), until: at('L642', 'L654', '.end'), out: 'pop' }),
      P.Pic('meatballs', { x: 960, y: 380, w: 460, h: 300, label: 'ALBÓNDIGAS', labelColor: '#8a4a2a', at: at('L642', 'L655'), until: at('L642', 'L661', '.end+0.3'), out: 'pop' }),
      chip('PARQUES ANTIGUOS ✔', 960, 220, { at: at('L642', 'L665'), size: 38 }), chip('CRUZ NÓRDICA ✔', 960, 310, { at: at('L642', 'L666'), size: 38 }), chip('ØRESUND ✔', 960, 400, { at: at('L642', 'L667'), size: 38 })] }));
  du.push(beatScene({ set: S.lab(), dur: 2.0, enter: 'dip', clockV: 12, clockVals: [{ t: 0.6, v: 6 }], visV: 9800, visVals: [{ t: 0.8, v: 31000 }], sfx: [{ t: 0.6, kind: 'emote_alert', gain: -2 }, { t: 0.8, kind: 'counter', gain: -2 }],
    els: () => [K.headline({ text: 'EL LABORATORIO', x: 960, y: 380, size: 100, color: '#ffffff', at: 0.2, in: 'slam' })] }));
  ch.push({ title: 'EL DUELO', scenes: du });

  // ============================================================ EL LABORATORIO — LA PRUEBA FINAL
  const lb = []; const L = { clockV: 6, visV: 31000 };
  lb.push(setScene({ from: 'L669', to: 'L670', set: S.lab(), ...L, demi: { pose: 'pointBoth', expr: 'determined', acts: [{ t: 'c1', pose: 'point', expr: 'determined', emote: '!' }] }, demiAll: true,
    els: () => [chip('SOSPECHOSOS: 2', 1300, 260, { at: 0.2, size: 50, color: C.red }), A2.Cientifica({ x: 1560, y: 950, s: 0.75, at: 0.1, z: 10, name: false })] }));
  lb.push(beatScene({ set: S.lab(), ...L, dur: 4.8, sfx: [0.2, 1.1, 2.0, 2.9, 3.8].map(t => ({ t, kind: 'heartbeat', gain: -4 })),
    els: () => [A.Count321({ n: 5, at: 0.1, step: 0.9 }), A2.Cientifica({ x: 1560, y: 950, s: 0.75, at: 0, in: 'none', z: 10, name: false })] }));
  { const F = 'L671', T = 'L688';
    lb.push(setScene({ from: F, to: T, set: S.lab(), ...L,
      demi: { pose: 'magnify', expr: 'determined', acts: [{ t: at(F, 'L683'), pose: 'suspicious', expr: 'suspicious' }, { t: at(F, 'L685'), pose: 'point', expr: 'smug', emote: '!' }] },
      sfx: [{ t: at(F, 'L672'), kind: 'buzz_phone', gain: -10 }, { t: at(F, 'L674'), kind: 'sparkle', gain: 0 }, { t: at(F, 'L677', '+0.3'), kind: 'ding_idea', gain: 0 }, { t: at(F, 'L682'), kind: 'emote_sweat', gain: -2 }],
      els: () => [A2.Cientifica({ x: 1600, y: 950, s: 0.75, at: 0, in: 'none', z: 10 }),
        P.UVLamp({ x: 960, y: 330, at: at(F, 'L672', '-0.3'), until: at(F, 'L679', '.end'), out: 'fade', hud: true, z: 84 }),
        P.Pick({ x: 960, y: 520, s: 1.6, hud: true, z: 85, at: 'c0+0.2', rot: -0.12, uvAt: at(F, 'L672'), fullAt: at(F, 'L677', '+0.2') }),
        chip('ROJO', 1300, 300, { at: at(F, 'L674', '+0.3'), until: at(F, 'L676', '.end'), size: 60, color: '#c8102e' }), chip('CRUZ BLANCA', 1300, 300, { at: at(F, 'L677'), until: at(F, 'L678', '.end'), size: 52, color: '#16264f' }),
        P.Cake({ x: 1300, y: 860, s: 0.8, at: at(F, 'L680'), flags: 3, flagAt: at(F, 'L681'), z: 9 })] }));
  }
  { const F = 'L689', T = 'L702';
    lb.push(setScene({ from: F, to: T, set: S.lab(), ...L,
      demi: { pose: 'holdUp', expr: 'determined', acts: [{ t: at(F, 'L690'), pose: 'pointUp', expr: 'determined' }, { t: at(F, 'L696'), pose: 'magnify', expr: 'smug' }, { t: at(F, 'L702'), pose: 'pointUp', expr: 'smug', emote: '!' }] }, demiAll: true,
      sfx: [{ t: 0.2, kind: 'paper', gain: 0 }, { t: at(F, 'L697'), kind: 'whoosh', gain: 0 }],
      els: () => [A2.Cientifica({ x: 1640, y: 950, s: 0.75, at: 0, in: 'none', z: 10, name: false }),
        P.Note({ x: 960, y: 400, s: 1.2, at: 0.2, until: at(F, 'L691', '.end'), hud: true, z: 85, out: 'pop', circleAt: at(F, 'L690') }), chip('PLURAL', 960, 650, { at: at(F, 'L690', '+0.3'), until: at(F, 'L691', '.end'), size: 50, color: C.red }),
        chip('+ 400 AÑOS', 960, 300, { at: at(F, 'L692'), until: at(F, 'L695', '.end'), size: 60, color: '#c88a10' }),
        P.Pic('bakken', { x: 960, y: 400, w: 600, h: 380, label: 'BAKKEN · DINAMARCA · 1583', labelColor: '#c8203a', at: at(F, 'L697'), out: 'pop' }),
        chip('443 AÑOS', 960, 680, { at: at(F, 'L700'), size: 56, color: C.red })] }));
  }
  { const F = 'L703', T = 'L708';
    lb.push(setScene({ from: F, to: T, set: S.lab(), ...L, balls: { DNK: [1220, 898, 104], SWE: [1620, 898, 96] }, flip: { SWE: true }, expr: { DNK: 'nervous', SWE: 'nervous' },
      ballActs: { DNK: [{ t: at(F, 'L705'), expr: 'shock' }], SWE: [{ t: at(F, 'L705'), expr: 'laugh' }] },
      demi: { pose: 'magnify', expr: 'determined', acts: [{ t: at(F, 'L705'), emo: 'eureka' }] }, demiAll: true,
      shake: [{ t: at(F, 'L705', '+0.2'), amp: 16 }],
      sfx: [{ t: 0.1, kind: 'bombo', gain: -2 }, { t: 0.5, kind: 'bombo', gain: -2 }, { t: 0.9, kind: 'bombo', gain: -2 }, { t: at(F, 'L704'), kind: 'bombo', gain: 0 }, { t: at(F, 'L705', '+0.2'), kind: 'stamp', gain: 6 }, { t: at(F, 'L706'), kind: 'clap', gain: -2 }],
      els: () => [K.el({ hud: true, x: 960, y: 240, h: 110, at: at(F, 'L704'), in: 'flip', draw: ctx => { const s = 'SOSPECHOSOS: 1'; const w = K.measure(ctx, s, 60) + 80; K.slab(ctx, () => K.rr(ctx, -w / 2, -55, w, 110, 55), '#ffffff', { depth: 8, side: '#16264f', box: [-w / 2, -55, w, 110] }); K.text(ctx, s, 0, 4, { size: 60, color: C.red, ow: 0, shadow: 0 }); } }),
        A.Stamp({ text: 'CULPABLE', x: 1220, y: 560, size: 80, at: at(F, 'L705', '+0.2'), rot: -0.12, color: C.red })] }));
  }
  // flashback: the ship, the anchor — and the captain is Denmark
  lb.push(setScene({ from: 'L709', to: 'L709', set: S.park({ time: 'night', mode: 'heist', T: { lasso0: 0.05, land: 0.8, cinch: 1.1, tug: 1.35, rip: 1.8, fly0: 2.2, fly1: 3.3, end: 3.8 } }), ...L, capStart: 0.3, snow: false, _freeCam: true, camStyle: 'free', dur: 3.6, allowHold: 3.6,
    cam: [{ t: 0, x: 900, y: 500, zoom: 1.12 }, { t: 3.6, x: 860, y: 520, zoom: 1.04, ease: 'inOut' }], shake: [{ t: 1.8, amp: 12, dur: 0.5 }],
    sfx: [{ t: 0.05, kind: 'swoosh_big', gain: 0 }, { t: 0.8, kind: 'cloth', gain: 0 }, { t: 1.35, kind: 'rumble', gain: 2 }, { t: 1.8, kind: 'exp', gain: 0 }, { t: 2.2, kind: 'swoosh_big', gain: 0 }, { t: 3.3, kind: 'thud', gain: 0 }],
    els: () => [
      E({ hud: true, x: 300, y: 300, h: 300, z: 90, at: 0.4, in: 'popCard' }, (ctx, t, me, st, S_) => { K.slab(ctx, () => K.circ(ctx, 0, 0, 140), '#0a1030', { depth: 8, side: '#16264f', box: [-140, -140, 280, 280] }); ctx.save(); K.circ(ctx, 0, 0, 130); ctx.clip(); ctx.fillStyle = '#1a2450'; ctx.fillRect(-140, -140, 280, 280); ctx.translate(0, 40);
        A.ball(ctx, t, 'DNK', { r: 80, expr: 'smug', seed: 3 }, S_?.talkAt ? S_.talkAt(t, 'ladron') : 0); ctx.fillStyle = '#1c2236'; ctx.beginPath(); ctx.ellipse(0, -76, 92, 22, 0, 0, Math.PI * 2); ctx.fill(); K.rr(ctx, -58, -128, 116, 56, 18); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-58, -86, 116, 8); ctx.fillStyle = '#e8b84a'; K.circ(ctx, 0, -104, 10); ctx.fill(); ctx.restore(); K.text(ctx, 'EL CAPITÁN', 0, 170, { size: 34, color: '#ffffff', ow: 5, shadow: 0 }); })] }));
  lb.push(setScene({ from: 'L710', to: 'L710', set: S.lab(), ...L, balls: { DNK: [1220, 898, 104], SWE: [1620, 898, 96] }, flip: { SWE: true }, expr: { DNK: 'sad', SWE: 'smug' }, capStart: 0.3 }));
  ch.push({ title: 'EL LABORATORIO', scenes: lb });

  // ============================================================ LA CONFESIÓN — 1951
  const cf = []; const CF = { clockV: 6, visV: 31000 }; const TB = { DNK: [820, 898, 100], USA: [1180, 898, 100] };
  cf.push(setScene({ from: 'L711', to: 'L735', set: S.tivoli({}), enter: 'dip', ...CF, snow: { density: 0.4 }, balls: TB, props: { USA: robe },
    ballActs: { DNK: [{ t: at('L711', 'L734'), expr: 'sad' }], USA: [{ t: at('L711', 'L728'), expr: 'nervous' }] },
    sfx: [{ t: at('L711', 'L731'), kind: 'pop_big', gain: -6 }],
    els: () => [chip('COPENHAGUE · DE NOCHE', 960, 130, { at: 0.2, until: 'c2', size: 40, color: '#c8203a' }),
      P.Pic('tivoli', { x: 1000, y: 380, w: 520, h: 340, label: 'VERANO DE 1951', labelColor: '#c8203a', at: at('L711', 'L713'), until: at('L711', 'L718', '.end'), out: 'pop' }),
      P.Pic('notebook', { x: 1000, y: 380, w: 480, h: 360, label: 'LA LIBRETITA', labelColor: '#1a2a6a', at: at('L711', 'L719'), until: at('L711', 'L721', '.end+0.3'), out: 'pop' }),
      chip('4 AÑOS DESPUÉS', 1000, 300, { at: at('L711', 'L723'), until: at('L711', 'L727', '.end'), size: 48 }), chip('LIMPIO · JARDINES · LUCES', 1000, 400, { at: at('L711', 'L725'), until: at('L711', 'L727', '.end'), size: 40, color: '#2a9a4a' }),
      A2.Fireworks({ x: 960, y: 0, at: at('L711', 'L731'), until: at('L711', 'L733', '.end'), z: -30 }), P.Cake({ x: 1000, y: 560, s: 0.9, at: at('L711', 'L732'), until: at('L711', 'L733', '.end+0.3'), flags: 0, hud: true, z: 85, out: 'pop' }),
      chip('SIGLOS… Y NADIE ME DICE NADA', 1000, 300, { at: at('L711', 'L734'), size: 40, color: C.red })] }));
  cf.push(setScene({ from: 'L736', to: 'L765', set: S.tivoli({}), ...CF, snow: { density: 0.4 }, balls: TB, props: { USA: robe },
    ballActs: { DNK: [{ t: at('L736', 'L752'), expr: 'happy' }], USA: [{ t: at('L736', 'L741'), expr: 'shock' }, { t: at('L736', 'L750'), expr: 'smile' }, { t: at('L736', 'L759'), expr: 'happy' }] },
    demi: { pose: 'think', expr: 'thinking', acts: [{ t: at('L736', 'L764'), pose: 'facepalm', expr: 'awkward' }] },
    sfx: [{ t: at('L736', 'L752'), kind: 'pop', gain: -2 }, { t: at('L736', 'L759'), kind: 'clap', gain: -2 }],
    els: () => [chip('ABUELO · PADRE · NIETO', 1000, 300, { at: at('L736', 'L740'), until: at('L736', 'L741', '.end+0.3'), size: 46 }),
      chip('HANS CHRISTIAN ANDERSEN', 1000, 160, { at: at('L736', 'L744'), until: at('L736', 'L749', '.end'), size: 40, color: '#c8203a' }),
      P.Pic('mermaid', { x: 1000, y: 420, w: 480, h: 340, label: 'LA SIRENITA', labelColor: '#2a6a6a', at: at('L736', 'L745'), until: at('L736', 'L749', '.end+0.3'), out: 'pop' }),
      P.Cake({ x: 1000, y: 898, s: 0.75, at: at('L736', 'L752'), flags: 3, flagAt: at('L736', 'L752', '+0.6'), z: 13 }),
      P.ThanksSign({ x: 1000, y: 520, s: 1.6, at: at('L736', 'L758'), until: at('L736', 'L759', '.end+0.5'), hud: true, z: 85, out: 'pop' }),
      chip('¿OTRO CARTEL?', 1000, 300, { at: at('L736', 'L760'), until: at('L736', 'L763', '.end'), size: 46, color: '#2a4ab8' })] }));
  ch.push({ title: 'LA CONFESIÓN', scenes: cf });

  // ============================================================ FINAL — VUELTA A CASA
  const fn = [];
  fn.push(beatScene({ _map: true, set: W.map({ relief: false, depth: 7, outline: 2.4 }), dur: 2.4, enter: 'dip', clockV: 0, clockVals: [{ t: 0, v: 1, label: 'FALTAN 10 MIN' }], visV: 31000, cam: [{ t: 0, ...W.fit(['DNK', 'USA', 'BRA'], 0.05) }],
    sfx: [{ t: 0.1, kind: 'swoosh_big', gain: 2 }, { t: 0.2, kind: 'tick', gain: -2 }, { t: 0.8, kind: 'tick', gain: -2 }, { t: 1.4, kind: 'tick', gain: -2 }],
    els: () => [route(0.05, 2.2, true)] }));
  // the castle comes home: it lifts off the ship's deck, arcs back over the park and drops into its own hole (2.55 s); the crowd cheers, fireworks
  { const LND = 0.3 + 1.8 + 0.45;
  fn.push(beatScene({ set: S.park({ time: 'night', mode: 'return', back0: 0.3, backDur: 1.8 }), dur: 5.6, allowHold: 5.6, clockV: 0, clockVals: [{ t: 0, v: 1, label: 'FALTAN 10 MIN' }, { t: LND, v: 0 }], visV: 31000, visVals: [{ t: LND + 0.3, v: 32500 }], snow: false, _freeCam: true, camStyle: 'free',
    cam: [{ t: 0, x: 820, y: 470, zoom: 1.02 }, { t: 1.2, x: 900, y: 480, zoom: 1.04, ease: 'inOut' }, { t: LND, x: 960, y: 520, zoom: 1.18, ease: 'inOut' }, { t: 5.6, x: 960, y: 500, zoom: 1.06, ease: 'inOut' }],
    shake: [{ t: LND, amp: 16, dur: 0.7 }],
    sfx: [{ t: 0.25, kind: 'honk', gain: -2, dur: 1.6 }, { t: 0.3, kind: 'swoosh_big', gain: 2 }, { t: 1.4, kind: 'swish', gain: 0 }, { t: LND, kind: 'thud', gain: 4 }, { t: LND + 0.02, kind: 'crash', gain: -2 },
      { t: LND + 0.2, kind: 'cheer', gain: 0, dur: 3.0 }, { t: LND + 0.3, kind: 'bell', gain: -2 }, { t: LND + 0.15, kind: 'firework', gain: -4 }, { t: LND + 0.6, kind: 'firework', gain: -6 }, { t: LND + 1.0, kind: 'firework', gain: -6 },
      { t: LND + 1.6, kind: 'firework', gain: -6 }, { t: LND + 2.2, kind: 'firework', gain: -6 }, { t: LND + 0.4, kind: 'clap', gain: -2 }],
    els: () => [P.ThanksSign({ x: 1240, y: 1000, s: 0.7, at: LND + 0.6, z: 20 }), chip('GRACIAS, TIVOLI. 1951', 1240, 690, { at: LND + 0.8, size: 30 })] })); }
  fn.push(setScene({ from: 'L766', to: 'L768', set: S.park({ time: 'night', mode: 'static' }), ...{ clockV: 0, visV: 32500 }, snow: false, balls: { USA: [1500, 898, 110] }, expr: { USA: 'laugh' },
    sfx: [{ t: 0.2, kind: 'clap', gain: -4 }],
    els: () => [P.Gato({ x: 700, y: 958, s: 0.85, at: 0.1, z: 11, acts: [{ t: at('L766', 'L768', '.end'), state: 'sleep' }] }), A2.Fireworks({ x: 960, y: 0, at: 0, z: -30 })] }));
  { const F = 'L769', T = 'L779'; const ev = [['L770', '1 · UN BARCO = COSTA'], ['L771', '2 · LA POLAR = NORTE'], ['L773', '3 · MUY ALTA = PARALELO 50'], ['L775', '4 · CRUZ NÓRDICA'], ['L776', '5 · ØRESUND'], ['L777', 'LAB · BANDERITA + 4 SIGLOS']];
    fn.push(setScene({ from: F, to: T, set: S.park({ time: 'night', mode: 'static' }), clockV: 0, visV: 32500, snow: false,
      demi: { pose: 'present', expr: 'happy', acts: [{ t: 'c1', pose: 'pointUp', expr: 'determined' }, { t: 'c6', pose: 'explain', expr: 'smug' }] }, demiAll: true,
      sfx: ev.map(([id]) => ({ t: at(F, id), kind: 'whoosh', gain: -4 })),
      els: () => [chip('LAS PRUEBAS', 960, 120, { at: 0.2, size: 46, color: C.red }), ...ev.map(([id, txt], i) => chip(txt, 1080, 220 + i * 92, { at: at(F, id), size: 38, color: i === 5 ? '#c8102e' : '#16264f' }))] }));
  }
  fn.push(setScene({ from: 'L780', to: 'L781', set: S.park({ time: 'night', mode: 'static' }), clockV: 0, visV: 32500, snow: false,
    demi: { pose: 'pointDown', expr: 'smug', acts: [{ t: 'c1', pose: 'think', expr: 'thinking' }, { t: 'c3', emo: 'laugh' }] }, demiAll: true,
    sfx: [{ t: 'c3', kind: 'giggle', gain: -4 }],
    els: () => [chip('¿ACERTASTE CON 5?', 1100, 220, { at: 0.2, until: 'c0.end+0.3', size: 46 }), P.Popcorn({ x: 1100, y: 420, s: 2.2, at: 'c1', hud: true, z: 84, in: 'pop' }), chip('¿CUÁNTOS?', 1100, 600, { at: 'c1', size: 52, color: C.red }),
      P.Gato({ x: 1500, y: 958, s: 0.85, at: 'c3-0.4', in: 'slideR', z: 11 }), chip('−1', 1500, 560, { at: 'c3+0.3', size: 54, color: C.red }),
      P.ThanksSign({ x: 1240, y: 1000, s: 0.7, at: 0, in: 'none', z: 9 }), P.Popcorn({ x: 1160, y: 1000, s: 0.8, at: 'c3+0.6', roll: -500, in: 'none', z: 10 })] }));
  ch.push({ title: 'FINAL', scenes: fn });
  return ch;
};
