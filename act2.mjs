// ACT 2 — PISTA 1 (the ship: the thief's country has a coast; 44 landlocked countries leave = 150; the coaster of the eliminated
// is born) and GIRO 1 (Black Sunday, 17 July 1955). L063–L184.
import { LANDLOCKED, geo } from './lib.mjs';
export default (K, X) => {
  const { W, S, P, E, mapScene, setScene, beatScene, waveScene, clueCard, summaryCard, chip, C, at, mapFx } = X;
  const ch = [];
  const ON = { clockV: 34, visV: 0 };
  const kill = (from, id, codes, off = '+0.4') => ({ t: at(from, id, '.end' + off), kill: codes, stagger: 0.2 });
  const Train = (codes, keys, o = {}) => P.Train({ vAt: S.vAt, codes, keys, ...o });
  const shipPic = (ctx, t, w, h) => { const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#7ab0e8'); g.addColorStop(0.55, '#d8e8f4'); g.addColorStop(0.56, '#2a6aa8'); g.addColorStop(1, '#1a4a80'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    const x = -w * 0.35 + ((t * 30) % (w * 0.7)); ctx.fillStyle = '#1c2232'; ctx.beginPath(); ctx.moveTo(x - 110, 20); ctx.lineTo(x + 110, 20); ctx.lineTo(x + 90, 50); ctx.lineTo(x - 100, 50); ctx.fill(); ['#e8323c', '#2a6ad8', '#f0c020', '#2a9a4a'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - 60 + i * 30, -4, 26, 24); }); ctx.fillStyle = '#e8e8f0'; ctx.fillRect(x - 100, -24, 30, 44); };

  // ============================================================ PISTA 1 — EL BARCO
  const p1 = [];
  p1.push(clueCard({ kicker: 'PISTA 1', title: 'EL BARCO', count: 194, ...ON, set: S.lot({ time: 'day' }) }));
  p1.push(setScene({ from: 'L063', to: 'L068', set: S.lot({ time: 'day' }), ...ON,
    demi: { pose: 'explain', expr: 'determined', acts: [{ t: 'c1', pose: 'pointUp', expr: 'smug', emote: '!' }, { t: 'c3', pose: 'think', expr: 'thinking' }, { t: 'c5', pose: 'present', expr: 'determined' }] }, demiAll: true,
    sfx: [{ t: 'c1', kind: 'pop', gain: -2 }, { t: 'c3', kind: 'pop', gain: -2 }],
    els: () => [P.Pic('', { x: 1100, y: 420, w: 520, h: 340, label: 'UN BARCO', labelColor: '#1e2450', at: 'c1', until: 'c2.end', out: 'pop', pic: shipPic }),
      chip('NECESITA UN PUERTO', 1100, 300, { at: 'c3', until: 'c4.end', size: 50, color: '#2a6ad8' }),
      summaryCard('PISTA 1', 'SU PAÍS TIENE COSTA EN EL MAR', { at: 'c5', x: 1100 })] }));
  { const F = 'L069', T = 'L085';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', events: [kill(F, 'L083', ['CHE'])], focus: ['CHE', 'USA'],
      faces: [{ c: 'CHE', expr: 'angry', acts: [{ t: at(F, 'L072'), expr: 'smug' }, { t: at(F, 'L076'), expr: 'angry' }, { t: at(F, 'L082'), expr: 'smug' }, { t: at(F, 'L084'), expr: 'sad' }] }, { c: 'USA', expr: 'nervous', acts: [{ t: at(F, 'L075'), expr: 'shock' }, { t: at(F, 'L078'), expr: 'smug' }] }],
      demiActs: [{ t: at(F, 'L081'), pose: 'magnify', expr: 'suspicious' }, { t: at(F, 'L083'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L076'), kind: 'angry', gain: -6 }, { t: at(F, 'L083', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [P.Pic('matterhorn', { x: 760, y: 360, w: 440, h: 320, label: 'MATTERHORN · SUIZA', labelColor: '#2a6ad8', at: at(F, 'L073'), until: at(F, 'L080', '.end'), out: 'pop' }),
        chip('÷ 100', 760, 600, { at: at(F, 'L074'), until: at(F, 'L080', '.end'), size: 50, color: C.red }), chip('PRIMERA CON RIELES DE TUBO', 760, 690, { at: at(F, 'L078'), until: at(F, 'L080', '.end'), size: 34 })] }));
  }
  { const F = 'L086', T = 'L093';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', events: [kill(F, 'L093', ['AUT'])], focus: ['AUT'],
      demiActs: [{ t: at(F, 'L090'), pose: 'think', expr: 'thinking' }, { t: at(F, 'L093'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L093', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [P.Pic('vienna', { x: 760, y: 380, w: 440, h: 340, label: 'NORIA DE VIENA · 1897', labelColor: '#8a2a2a', at: at(F, 'L087'), until: at(F, 'L089', '.end+0.3'), out: 'pop' }),
        chip('DANUBIO ≠ OCÉANO', 760, 380, { at: at(F, 'L091'), until: at(F, 'L092', '.end'), size: 44, color: '#2a6ad8' })] }));
  }
  { const F = 'L094', T = 'L104';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', events: [kill(F, 'L104', ['KAZ'])], focus: ['KAZ', 'TKM', 'AZE'],
      demiActs: [{ t: at(F, 'L095'), pose: 'explain', expr: 'determined' }, { t: at(F, 'L100'), pose: 'cross', expr: 'smug' }, { t: at(F, 'L104'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L104', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [P.Pic('caspian', { x: 760, y: 380, w: 380, h: 420, label: 'MAR CASPIO', labelColor: '#2a6ad8', at: at(F, 'L095'), until: at(F, 'L102', '.end+0.2'), out: 'pop' }),
        chip('SALADO', 760, 660, { at: at(F, 'L099'), until: at(F, 'L102', '.end'), size: 44 })] }));
  }
  { const F = 'L105', T = 'L111';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', events: [kill(F, 'L111', ['BOL'])], focus: ['BOL', 'PER', 'CHL'],
      demiActs: [{ t: at(F, 'L106'), pose: 'headScratch', expr: 'surprised', emote: '?' }, { t: at(F, 'L111'), pose: 'salute', expr: 'smug' }],
      sfx: [{ t: at(F, 'L111', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [P.Pic('titicaca', { x: 1180, y: 380, w: 460, h: 320, label: 'LAGO TITICACA', labelColor: '#2a6ad8', at: at(F, 'L107'), until: at(F, 'L110', '.end+0.2'), out: 'pop' })] }));
  }
  { const F = 'L112', T = 'L114';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', focus: ['NPL', 'ETH', 'MNG', 'TCD'],
      faces: [{ c: 'MNG', expr: 'nervous' }, { c: 'TCD', expr: 'nervous' }],
      els: () => [P.Pic('everest', { x: 1500, y: 380, w: 380, h: 300, label: 'EVEREST', labelColor: '#2a6ad8', at: at(F, 'L112'), until: at(F, 'L113', '.end'), out: 'pop' }),
        P.Pic('coffee', { x: 1500, y: 380, w: 380, h: 300, label: 'CAFÉ', labelColor: '#6a3a1a', at: at(F, 'L114'), out: 'pop', in: 'none' })] }));
  }
  { // the coaster of the eliminated is born
    const F = 'L115', T = 'L120';
    p1.push(setScene({ from: F, to: T, set: S.vagon({}), enter: 'dip', ...ON, snow: false, noGrada: ['CHE', 'AUT', 'KAZ', 'BOL', 'NPL', 'ETH'],
      demi: { pose: 'present', expr: 'smug', acts: [{ t: 'c2', pose: 'explain', expr: 'determined' }, { t: 'c3', pose: 'thumbsUp', expr: 'happy' }] },
      sfx: [{ t: 0.2, kind: 'tick_soft', gain: -2 }, { t: 0.6, kind: 'tick_soft', gain: -2 }, { t: 1.0, kind: 'tick_soft', gain: -2 }, { t: 'c4', kind: 'wobble', gain: -2 }],
      els: () => [Train(['CHE', 'AUT', 'KAZ', 'BOL', 'NPL', 'ETH'], [{ t: 0, u: 0.08, from: 0.0, dur: 1.4, ease: 'out' }, { t: 1.4, u: 0.22, dur: 20, ease: 'lin' }], { expr: { AUT: 'shock', BOL: 'nervous' } }),
        P.GolfCart({ x: 1500, y: 965, z: 9, at: 0.1, in: 'slideR', flip: true, night: false })] }));
  }
  p1.push(waveScene({ kill: LANDLOCKED.filter(c => !['CHE', 'AUT', 'KAZ', 'BOL'].includes(c)), stagger: 1.6, banner: '¡FUERA 44!', sub: 'TIENE COSTA', ...ON, dur: 3.0 }));
  // the coaster drops: everybody screams, Austria drops the violin
  p1.push(beatScene({ set: S.vagon({}), ...ON, dur: 2.4, snow: false, sfx: [{ t: 0.2, kind: 'slide_down', gain: 4 }, { t: 0.4, kind: 'boing', gain: -2 }, { t: 0.5, kind: 'giggle', gain: -2 }, { t: 1.3, kind: 'swoosh_big', gain: 2 }],
    els: () => [Train(['CHE', 'AUT', 'KAZ', 'BOL', 'NPL', 'ETH'], [{ t: 0, u: 0.34, from: 0.3, dur: 0.3, ease: 'in' }, { t: 0.3, u: 0.75, dur: 2.0, ease: 'in' }], { scream: [[0.3, 2.4]] }),
      E({ x: 0, y: 0, h: 10, z: 20, in: 'none', qa: false, sfx: { in: false } }, (ctx, t) => { if (t < 0.6) return; const u = t - 0.6; ctx.save(); ctx.translate(900 + u * 120, 500 + u * 300 + u * u * 300); ctx.rotate(u * 8); X.violin(ctx, 60, t); ctx.restore(); }),
      K.tag({ text: '¡AAAAH!', x: 1000, y: 330, to: [-60, 140], at: 0.5, until: 2.2 })] }));
  { const F = 'L121', T = 'L124';
    p1.push(mapScene({ from: F, to: T, ...ON, sub: 'TIENE COSTA', cam: [{ t: 0, ...W.world() }],
      demiActs: [{ t: 'c0', pose: 'pointUp', expr: 'determined', emote: '!' }, { t: 'c3', pose: 'halt', expr: 'happy' }],
      els: () => [K.banner3d({ y: 205, size: 72, text: 'QUEDAN 150', at: 'c0+0.1', hold: 1.6, color: '#2647c8' }),
        chip('PAUSA: ¿SIGUE TU PAÍS?', 960, 540, { at: 'c3+0.3', size: 56, color: C.red, z: 90 })] }));
  }
  p1.push(beatScene({ _map: true, set: W.map({ relief: false, depth: 7, outline: 2.4 }), ...ON, dur: 2.0, cam: [{ t: 0, ...W.fit(['MDG', 'IND', 'AUS'], 0.1) }],
    sfx: [{ t: 0.4, kind: 'splash', gain: -6 }],
    els: () => [mapFx((ctx, t, z) => { const [x, y] = geo(75, -18); ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 3 / z); ctx.scale(0.5 / z, 0.5 / z); ctx.rotate(Math.sin(t * 2) * 0.15); P.popcorn(ctx, t, { s: 1.6 }); ctx.restore(); }, 40)] }));
  ch.push({ title: 'PISTA 1 · EL BARCO', scenes: p1 });

  // ============================================================ GIRO 1 — EL DOMINGO NEGRO
  const g1 = []; const G = { clockV: 32, visV: 0 };
  g1.push(setScene({ from: 'L125', to: 'L134', set: S.library({}), enter: 'dip', ...G,
    balls: { USA: [1560, 900, 110] }, expr: { USA: 'nervous' },
    demi: { pose: 'inspect', expr: 'determined', acts: [{ t: 'c1', pose: 'think', expr: 'suspicious' }, { t: 'c4', pose: 'think', expr: 'suspicious' }, { t: 'c6', pose: 'holdUp', expr: 'determined' }, { t: 'c8', pose: 'point', expr: 'determined' }] }, demiAll: true,
    sfx: [{ t: 'c6', kind: 'paper', gain: 0 }, { t: 'c8', kind: 'bombo', gain: -2 }],
    els: () => [chip('EL ARCHIVO', 960, 130, { at: 0.2, until: 'c2', size: 40, color: '#6a4a1a' }), chip('EL LUGAR MÁS FELIZ', 1000, 300, { at: 'c3', until: 'c4.end', size: 44, color: '#2a9a4a' }),
      P.Pic('crowd55', { x: 980, y: 400, w: 600, h: 380, label: 'EL DÍA QUE ABRIÓ', labelColor: '#6a4a1a', at: 'c6', until: 'c9.end', out: 'pop' }),
      K.headline({ text: 'DOMINGO NEGRO', x: 980, y: 680, size: 76, color: '#1c2236', at: 'c8', until: 'c9.end', in: 'slam', rot: -0.03 })] }));
  g1.push(setScene({ from: 'L135', to: 'L160', set: S.library({}), ...G,
    balls: { USA: [1600, 900, 110] }, expr: { USA: 'nervous' },
    demi: { pose: 'think', expr: 'thinking', acts: [{ t: 'c6', pose: 'headScratch', expr: 'surprised', emote: '?' }, { t: 'c13', pose: 'think', expr: 'thinking' }, { t: 'c19', pose: 'explain', expr: 'suspicious' }] },
    sfx: [{ t: 'c1', kind: 'steam', gain: -4 }, { t: 'c7', kind: 'drip', gain: -2 }, { t: 'c8', kind: 'stomp', gain: -4 }, { t: 'c20', kind: 'ding_idea', gain: -4 }],
    els: () => [chip('≈ 40 °C', 980, 300, { at: 'c1', until: 'c6.end', size: 70, color: C.red }),
      P.Pic('heels', { x: 980, y: 400, w: 560, h: 360, label: 'ASFALTO DE UN DÍA', labelColor: '#6a4a1a', at: 'c2', until: 'c10.end', out: 'pop' }),
      chip('HUELGA DE FONTANEROS', 980, 220, { at: 'c14', until: 'c19.end', size: 42 }),
      K.el({ hud: true, x: 980, y: 420, h: 200, at: 'c15', until: 'c24.end', in: 'flip', out: 'pop', keepOut: true, draw: ctx => { for (const [x, s, c] of [[-190, 'BAÑOS', '#2a6ad8'], [190, 'FUENTES', '#2a9a4a']]) { K.slab(ctx, () => K.rr(ctx, x - 140, -60, 280, 120, 24), '#ffffff', { depth: 8, side: c, box: [x - 140, -60, 280, 120] }); K.text(ctx, s, x, 4, { size: 46, color: c, ow: 0, shadow: 0 }); } K.text(ctx, '¿O?', 0, 4, { size: 40, color: '#ffffff', ow: 5, shadow: 0 }); } }),
      K.tag({ text: '¡LOS BAÑOS!', x: 760, y: 620, to: [40, -100], at: 'c20', until: 'c24.end' })] }));
  g1.push(setScene({ from: 'L161', to: 'L184', set: S.library({}), ...G,
    balls: { USA: [1600, 900, 110] }, expr: { USA: 'nervous' },
    demi: { pose: 'inspect', expr: 'surprised', acts: [{ t: 'c2', pose: 'scared', expr: 'shock', emote: '!' }, { t: 'c6', pose: 'clap', expr: 'smug' }, { t: 'c8', pose: 'think', expr: 'suspicious' }, { t: 'c14', pose: 'holdUp', expr: 'determined' }, { t: 'c18', pose: 'magnify', expr: 'thinking' }] }, demiAll: true,
    sfx: [{ t: 'c1', kind: 'paper', gain: -2 }, { t: 'c4', kind: 'coin', gain: -2 }, { t: 'c14', kind: 'paper', gain: 0 }],
    els: () => [chip('ENTRADAS FALSAS', 980, 280, { at: 'c1', until: 'c3.end', size: 50, color: C.red }),
      P.Pic('ladder', { x: 980, y: 400, w: 520, h: 360, label: 'SUBIR: 1 DÓLAR', labelColor: '#2a6a2a', at: 'c4', until: 'c7.end', out: 'pop' }),
      chip('¿VENGANZA?', 980, 300, { at: 'c8', until: 'c10.end', size: 60, color: C.red }), chip('+ 70 AÑOS', 980, 300, { at: 'c11', until: 'c13.end', size: 56 }),
      P.Note({ x: 980, y: 400, s: 1.0, at: 'c14', until: 'c17.end', hud: true, z: 85, out: 'pop', circleAt: 'c14+0.4' }), chip('70 ≠ SIGLOS', 980, 640, { at: 'c15', until: 'c17.end', size: 50, color: C.red }),
      chip('JULIO 1954 = JULIO 1955', 980, 300, { at: 'c19', until: 'c22.end', size: 46 }), chip('ROBADO EN UNA NOCHE', 980, 300, { at: 'c23', size: 46, color: C.red })] }));
  g1.push(beatScene({ set: S.library({}), ...G, dur: 2.0, sfx: [{ t: 0.4, kind: 'pop_soft', gain: -2 }],
    els: () => [P.Pic('crowd55', { x: 960, y: 450, w: 760, h: 480, label: '¿LO VES?', labelColor: '#6a4a1a', at: 0.1, out: 'pop' }), P.Popcorn({ x: 1150, y: 520, s: 0.6, at: 0.5, hud: true, z: 90 })] }));
  ch.push({ title: 'EL DOMINGO NEGRO', scenes: g1 });
  return ch;
};
