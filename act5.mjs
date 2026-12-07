// ACT 5 — PISTA 4 (the cat remembers the flag: a cross shifted towards the mast = a Nordic cross; 16 → 5), ELIGE A TU LADRÓN
// and Norway's game ¿REAL O DE CARTÓN? (five facts, all real). L461–L586.
import { OUT11, NORDIC } from './lib.mjs';
export default (K, X) => {
  const { W, A, S, P, mapScene, setScene, beatScene, waveScene, clueCard, summaryCard, chip, C, at, robe, mic } = X;
  const ch = [];
  const ORDER = ['NOR', 'SWE', 'DNK', 'FIN', 'ISL'];

  // ============================================================ PISTA 4 — LA FORMA DE LA BANDERA
  const p4 = []; const ON = { clockV: 18, visV: 9800 };
  p4.push(clueCard({ kicker: 'PISTA 4', title: 'LA BANDERA', count: 16, clockV: 22, clockVals: [{ t: 1.0, v: 18 }], visV: 2400, visVals: [{ t: 1.2, v: 9800 }], set: S.lot({ time: 'day' }), sfx: [{ t: 1.2, kind: 'counter', gain: -2 }] }));
  { const F = 'L461', T = 'L473';
    p4.push(setScene({ from: F, to: T, set: S.lot({ time: 'day' }), ...ON,
      balls: { USA: [1720, 900, 95] }, expr: { USA: 'suspicious' }, props: { USA: robe },
      demi: { pose: 'inspect', expr: 'determined', acts: [{ t: at(F, 'L462'), pose: 'magnify', expr: 'determined' }, { t: at(F, 'L472'), pose: 'think', expr: 'thinking' }, { t: at(F, 'L473'), pose: 'pointUp', expr: 'smug', emote: '!' }] },
      sfx: [{ t: 0.3, kind: 'yawn', gain: -2 }, { t: at(F, 'L470'), kind: 'draw', gain: -2 }, { t: at(F, 'L473', '+0.5'), kind: 'ding_idea', gain: -2 }],
      els: () => [P.Gato({ x: 1350, y: 955, s: 0.95, at: 0, in: 'none', state: 'sleep', acts: [{ t: 0.4, state: 'yawn' }, { t: 1.7, state: 'sit' }], z: 11 }),
        P.CrossShape({ x: 900, y: 380, at: at(F, 'L464'), until: at(F, 'L466', '.end'), out: 'pop', centered: true, mast: false }),
        P.CrossShape({ x: 900, y: 380, at: at(F, 'L467'), until: at(F, 'L472', '.end'), out: 'pop', in: 'none' }),
        chip('CORRIDA AL MÁSTIL', 900, 620, { at: at(F, 'L470'), until: at(F, 'L472', '.end'), size: 42, color: C.red }),
        summaryCard('PISTA 4', ['SU BANDERA TIENE', 'UNA CRUZ NÓRDICA'], { at: at(F, 'L473', '+0.5'), x: 900, y: 330 })] }));
  }
  { const F = 'L474', T = 'L481';
    p4.push(setScene({ from: F, to: T, set: S.lot({ time: 'day' }), ...ON,
      balls: { GBR: [1080, 900, 105] }, ballIn: { GBR: 'pop' },
      els: () => [P.Gato({ x: 1500, y: 955, s: 0.95, at: 0, in: 'none', z: 11 }), P.FlagPole('GBR', { x: 700, y: 950, w: 300, at: 0.2 }),
        chip('INGLATERRA · ESCOCIA · IRLANDA', 960, 140, { at: at(F, 'L475'), until: at(F, 'L476', '.end+0.3'), size: 36 }), chip('CENTRADAS', 960, 140, { at: at(F, 'L477'), size: 46, color: C.red }),
        K.tag({ text: '¡TESTIGO!', x: 1500, y: 560, to: [0, 200], at: at(F, 'L481'), until: 'end' })] }));
  }
  { const F = 'L482', T = 'L487';
    p4.push(mapScene({ from: F, to: T, ...ON, sub: 'CRUZ NÓRDICA', focus: ['DEU', 'POL', 'NLD', 'RUS'], cam: [{ t: 0, ...W.fit(['DEU', 'POL', 'NLD', 'LTU'], 0.15) }],
      demiActs: [{ t: at(F, 'L487'), pose: 'halt', expr: 'determined' }] }));
  }
  { const F = 'L488', T = 'L492';
    p4.push(mapScene({ from: F, to: T, ...ON, sub: 'CRUZ NÓRDICA', focus: ['IRL', 'BEL'],
      demiActs: [{ t: at(F, 'L492'), pose: 'halt', expr: 'determined' }],
      els: () => [P.Pic('fries', { x: 1500, y: 640, w: 340, h: 260, label: '¿QUEMADAS?', labelColor: '#1c2236', at: at(F, 'L491'), out: 'pop' })] }));
  }
  { const F = 'L493', T = 'L497';
    p4.push(mapScene({ from: F, to: T, ...ON, sub: 'CRUZ NÓRDICA', focus: ['UKR', 'EST', 'LVA', 'LTU'] }));
  }
  p4.push(waveScene({ kill: OUT11, stagger: 1.4, banner: '¡FUERA 11!', sub: 'CRUZ NÓRDICA', ...ON, cam: [{ t: 0, ...W.fit([...OUT11, ...NORDIC], 0.08) }] }));
  { const F = 'L498', T = 'L504';
    p4.push(setScene({ from: F, to: T, set: S.lot({ time: 'day' }), ...ON,
      balls: Object.fromEntries(ORDER.map((c, i) => [c, [760 + i * 250, 900, 66]])),
      demi: { pose: 'presentBoth', expr: 'determined', acts: [{ t: 'c1', pose: 'present', expr: 'smug' }] },
      sfx: [{ t: 0.2, kind: 'cloth', gain: 0 }, { t: 0.5, kind: 'cloth', gain: -2 }],
      els: () => [...ORDER.map((c, i) => P.FlagPole(c, { x: 680 + i * 250, y: 830, w: 200, at: 0.15 + i * 0.12, z: 4, mark: [0.29, 0.14] })),
        K.banner3d({ y: 120, size: 64, text: 'QUEDAN 5', at: 'c0+0.1', hold: 1.6, color: '#2647c8' })] }));
  }
  p4.push(beatScene({ set: S.lot({ time: 'day' }), ...ON, dur: 2.0, sfx: [{ t: 0.6, kind: 'pop_soft', gain: -4 }],
    els: () => [P.FlagPole('ISL', { x: 560, y: 1000, w: 760, at: 0.05, in: 'none' }), P.Popcorn({ x: 564 + 760 * 0.36, y: 1000 - 760 * 0.75 - 170 + 760 * 0.72 * 0.5 + 26, s: 1.3, at: 0.5, z: 30 })] }));
  ch.push({ title: 'PISTA 4 · LA BANDERA', scenes: p4 });

  // ============================================================ ELIGE A TU LADRÓN
  const el = []; const E5 = { clockV: 18, visV: 9800 };
  const LX = Object.fromEntries(ORDER.map((c, i) => [c, [720 + i * 260, 898, 82]]));
  el.push(setScene({ from: 'L505', to: 'L526', set: S.lineup({}), enter: 'dip', ...E5, balls: LX,
    demi: { pose: 'magnify', expr: 'determined', acts: [{ t: 'c1', pose: 'point', expr: 'determined', emote: '!' }, { t: 'c2', pose: 'write', expr: 'determined' }, { t: at('L505', 'L524'), pose: 'cross', expr: 'suspicious' }, { t: at('L505', 'L526'), pose: 'pointDown', expr: 'smug' }] },
    sfx: [{ t: 0.2, kind: 'heartbeat', gain: -6 }, { t: 1.2, kind: 'heartbeat', gain: -8 }],
    els: () => [chip('ELIGE A TU LADRÓN', 960, 120, { at: 0.2, until: 'c3', size: 52, color: C.red }), chip('↓ ESCRÍBELO ABAJO ↓', 960, 640, { at: 'c2', until: 'c2.end+0.5', size: 46 }),
      P.Pic('fjord', { x: 960, y: 390, w: 440, h: 320, label: 'UN FIORDO', labelColor: '#2a6ad8', at: at('L505', 'L509'), until: at('L505', 'L511', '.end'), out: 'pop' }),
      P.Pic('lakes', { x: 960, y: 390, w: 440, h: 320, label: 'FINLANDIA', labelColor: '#2a6a2a', at: at('L505', 'L512'), until: at('L505', 'L514', '.end'), out: 'pop' }),
      P.Pic('geyser', { x: 960, y: 390, w: 440, h: 320, label: 'GÉISER', labelColor: '#2a6ad8', at: at('L505', 'L515'), until: at('L505', 'L517', '.end'), out: 'pop' }),
      P.Pic('flatbox', { x: 960, y: 390, w: 440, h: 320, label: 'EN CAJAS PLANAS', labelColor: '#1a2a6a', at: at('L505', 'L519'), until: at('L505', 'L521', '.end'), out: 'pop' }),
      chip('MUY SIMPÁTICO', 960, 390, { at: at('L505', 'L523'), until: at('L505', 'L525', '.end'), size: 50, color: '#c8203a' })] }));
  el.push(beatScene({ set: S.lineup({}), ...E5, dur: 3.0, sfx: [{ t: 2.4, kind: 'pop_soft', gain: -4 }],
    els: () => [...ORDER.map((c, i) => A.Ball(c, { x: LX[c][0], y: 898, r: 82, expr: 'suspicious', at: 0, in: 'none', name: false, prop: X.BEANIE[c], seed: i })), A.Count321({ at: 0.1, step: 0.85 }),
      P.Popcorn({ x: LX.NOR[0] + 40, y: 898 - 82 * 2 - 30, s: 0.7, at: 2.3, z: 8 })] }));
  ch.push({ title: 'ELIGE A TU LADRÓN', scenes: el });

  // ============================================================ ¿REAL O DE CARTÓN? — el juego de Noruega
  const rc = []; const R = { clockV: 18, visV: 9800 }; const FX = { FIN: [560, 898, 70], ISL: [780, 898, 70], NOR: [1560, 898, 96] };
  const stage = (from, to, o = {}) => setScene({ from, to, set: S.feria(o.feria ?? {}), ...R, enter: o.enter, snow: false, capStart: o.capStart,
    balls: { ...FX, ...(o.balls || {}) }, props: { NOR: mic }, ballIn: o.ballIn, expr: o.expr,
    sfx: o.sfx, els: () => [...(o.n ? [P.RCBoard({ x: 960, y: 330, n: o.n, ans: 'REAL', ansAt: o.ansAt ?? 1e6, at: 0.1, in: o.boardIn ?? 'none' })] : []), ...(o.els ? o.els() : [])] });
  const countBeat = n => beatScene({ set: S.feria({}), ...R, dur: 2.8, snow: false, els: () => [P.RCBoard({ x: 960, y: 330, n, at: 0, in: 'none' }), ...Object.entries(FX).map(([c, [x, y, r]], i) => A.Ball(c, { x, y, r, expr: 'suspicious', at: 0, in: 'none', name: false, prop: c === 'NOR' ? mic : X.BEANIE[c], seed: i })), A.Count321({ at: 0.15, step: 0.85, y: 600 })] });
  rc.push(stage('L527', 'L533', { enter: 'dip', sfx: [{ t: 0.2, kind: 'jingle', gain: -4 }], els: () => [K.headline({ text: '¿REAL O DE CARTÓN?', x: 960, y: 300, size: 100, color: '#ffd23f', at: 'c2', in: 'slam', until: 'c4.end' }), chip('REAL', 760, 470, { at: 'c4', size: 54, color: '#14a85a' }), chip('DE CARTÓN', 1160, 470, { at: 'c5', size: 54, color: '#b8864a' })] }));
  rc.push(stage('L534', 'L536', { n: 1, boardIn: 'flip', els: () => [P.Pic('', { x: 960, y: 640, w: 360, h: 220, label: 'GATOS DE NOCHE', at: 'c1', pic: (ctx, t, w, h) => { ctx.fillStyle = '#0e1430'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.translate(0, h / 2 - 6); P.gato(ctx, t, { s: 0.45 }); ctx.restore(); } })] }));
  rc.push(countBeat(1));
  rc.push(stage('L537', 'L540', { n: 1, ansAt: at('L537', 'L538'), sfx: [{ t: at('L537', 'L538'), kind: 'ding_ok', gain: 0 }], els: () => [P.Gato({ x: 1220, y: 955, s: 0.75, at: at('L537', 'L538', '-0.4'), in: 'slideR', z: 11 })] }));
  rc.push(stage('L541', 'L543', { n: 2, boardIn: 'flip', els: () => [P.Pic('matterhorn', { x: 960, y: 640, w: 360, h: 220, label: '÷ 100', at: 'c0+0.3' })] }));
  rc.push(countBeat(2));
  rc.push(stage('L544', 'L548', { n: 2, ansAt: at('L544', 'L545'), sfx: [{ t: at('L544', 'L545'), kind: 'ding_ok', gain: 0 }], els: () => [chip('45 M  vs  4.478 M', 960, 640, { at: at('L544', 'L545', '+0.5'), size: 50, color: C.red })] }));
  rc.push(stage('L549', 'L551', { n: 3, boardIn: 'flip', els: () => [P.Pic('', { x: 960, y: 640, w: 360, h: 220, label: 'BARCO DE VAPOR', at: 'c0+0.3', pic: (ctx, t, w, h) => { ctx.fillStyle = '#7ab0e0'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#2a6aa8'; ctx.fillRect(-w / 2, 30, w, h); const s = Math.sin(t * 3) * 4; ctx.fillStyle = '#ffffff'; ctx.fillRect(-120, -10 + s, 240, 40); ctx.fillStyle = '#c83a3a'; ctx.fillRect(-120, 20 + s, 240, 12); ctx.fillStyle = '#1c2236'; ctx.fillRect(-20, -70 + s, 18, 60); ctx.fillRect(10, -70 + s, 18, 60);
    for (let i = 0; i < 22; i++) { K.circ(ctx, -110 + i * 10, -18 + s - (i % 3) * 4, 6); ctx.fillStyle = ['#c83a3a', '#2a2a3a', '#e8c83a'][i % 3]; ctx.fill(); } } })] }));
  rc.push(countBeat(3));
  rc.push(stage('L552', 'L555', { n: 3, ansAt: at('L552', 'L553'), sfx: [{ t: at('L552', 'L553'), kind: 'ding_ok', gain: 0 }], els: () => [chip('¡AGUA EN LA CUBIERTA!', 960, 640, { at: at('L552', 'L554'), size: 44, color: '#2a6ad8' })] }));
  rc.push(stage('L556', 'L560', { n: 4, boardIn: 'flip', els: () => [chip('+ 400 AÑOS', 960, 640, { at: at('L556', 'L560'), size: 60, color: C.red })] }));
  rc.push(countBeat(4));
  rc.push(stage('L561', 'L571', { n: 4, ansAt: at('L561', 'L564'), sfx: [{ t: at('L561', 'L564'), kind: 'ding_ok', gain: 0 }], els: () => [chip('1583', 960, 640, { at: at('L561', 'L564', '+0.4'), until: at('L561', 'L568', '.end'), size: 70, color: '#c88a10' }), chip('¿DÓNDE?', 960, 640, { at: at('L561', 'L569'), size: 50, color: C.red })] }));
  rc.push(stage('L572', 'L575', { n: 5, boardIn: 'flip', els: () => [P.Pic('matterhorn', { x: 960, y: 640, w: 360, h: 220, label: '¿UNA CANASTA DENTRO?', at: 'c2' })] }));
  rc.push(countBeat(5));
  rc.push(stage('L576', 'L586', { n: 5, ansAt: at('L576', 'L578'), sfx: [{ t: at('L576', 'L578'), kind: 'ding_ok', gain: 0 }, { t: at('L576', 'L582'), kind: 'sob', gain: -6 }],
    els: () => [chip('ARRIBA · PARA LOS TRABAJADORES', 960, 640, { at: at('L576', 'L580'), until: at('L576', 'L582', '.end'), size: 38 }), chip('5 DE 5 = MEDIO NORUEGO', 960, 640, { at: at('L576', 'L585'), size: 46, color: '#c8202e' })] }));
  rc.push(beatScene({ set: S.feria({ lightsOut: { t: 0.1, step: 0.05 } }), ...R, dur: 2.2, snow: false, sfx: [{ t: 0.1, kind: 'click', gain: -4 }, { t: 0.8, kind: 'click', gain: -4 }, { t: 1.5, kind: 'pop_soft', gain: -4 }],
    els: () => [P.Popcorn({ x: 170, y: 160, s: 0.6, at: 1.5, z: 30 })] }));
  ch.push({ title: '¿REAL O DE CARTÓN?', scenes: rc });
  return ch;
};
