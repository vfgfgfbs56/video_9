// ACT 3 — PISTA 2 (the thief's photo of the sky: Big Dipper → Polaris → northern hemisphere; the south leaves → 120), EL VAGÓN
// OPINA (theories from the coaster) and GIRO 2 (a park in Tokyo — false alarm; and Paris, just in case). L185–L297.
import { SOUTH, geo, TOKYO } from './lib.mjs';
export default (K, X) => {
  const { W, S, P, mapScene, setScene, beatScene, waveScene, clueCard, summaryCard, chip, C, at, mapFx } = X;
  const ch = [];
  const kill = (from, id, codes, off = '+0.4') => ({ t: at(from, id, '.end' + off), kill: codes, stagger: 0.2 });
  const Train = (codes, keys, o = {}) => P.Train({ vAt: S.vAt, codes, keys, ...o });

  // ============================================================ PISTA 2 — LA ESTRELLA POLAR
  const p2 = []; const ON = { clockV: 30, visV: 0 };
  p2.push(clueCard({ kicker: 'PISTA 2', title: 'LA FOTO DEL CIELO', count: 150, ...ON, set: S.lot({ time: 'night' }) }));
  { const F = 'L185', T = 'L198';
    p2.push(setScene({ from: F, to: T, set: S.lot({ time: 'night' }), ...ON, snow: false,
      balls: { USA: [1700, 900, 95] }, expr: { USA: 'suspicious' },
      demi: { pose: 'phone', expr: 'surprised', acts: [{ t: 'c3', pose: 'explain', expr: 'determined' }, { t: 'c4', pose: 'magnify', expr: 'determined' }, { t: 'c6', pose: 'pointUp', expr: 'smug', emote: '!' }, { t: 'c10', pose: 'explain', expr: 'determined' }] }, demiAll: true,
      sfx: [{ t: 'c0', kind: 'buzz_phone', gain: 0 }, { t: 'c1', kind: 'pop', gain: -2 }, { t: 'c4', kind: 'draw', gain: -2 }, { t: 'c5', kind: 'draw', gain: -2 }, { t: 'c6', kind: 'sparkle', gain: -2 }],
      els: () => [P.SkyPhone({ x: 1060, y: 470, s: 0.98, at: 'c0', in: 'rise', notifyAt: 'c0+0.1', photoAt: 'c1', dipperAt: 'c4', arrowAt: 'c5' }),
        chip('OSA MAYOR', 1430, 520, { at: 'c4+0.4', until: 'c5', size: 40, color: '#2a6ad8' }), chip('ESTRELLA POLAR', 1430, 240, { at: 'c6', size: 40, color: '#c88a10' }),
        chip('≈ ENCIMA DEL POLO NORTE', 1430, 330, { at: 'c8', until: 'c9.end', size: 34 }),
        summaryCard('PISTA 2', ['SU CAPITAL ESTÁ EN EL', 'HEMISFERIO NORTE'], { at: 'c11', x: 960, y: 300 })] }));
  }
  { const F = 'L199', T = 'L213';
    p2.push(mapScene({ from: F, to: T, ...ON, sub: 'HEMISFERIO NORTE', events: [kill(F, 'L204', ['AUS']), kill(F, 'L212', ['NZL'])], focus: ['AUS', 'NZL'],
      faces: [{ c: 'AUS', expr: 'smug', acts: [{ t: at(F, 'L204'), expr: 'sad' }, { t: at(F, 'L209'), expr: 'angry' }] }, { c: 'NZL', expr: 'smile', at: at(F, 'L207', '-0.5'), acts: [{ t: at(F, 'L210'), expr: 'angry' }, { t: at(F, 'L213'), expr: 'smug' }] }],
      demiActs: [{ t: at(F, 'L204'), pose: 'halt', expr: 'determined' }, { t: at(F, 'L212'), pose: 'facepalm', expr: 'awkward' }],
      sfx: [{ t: at(F, 'L204', '.end+0.4'), kind: 'pop_del', gain: 0 }, { t: at(F, 'L209'), kind: 'angry', gain: -6 }, { t: at(F, 'L212', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [P.Pic('southern', { x: 760, y: 380, w: 420, h: 340, label: 'CRUZ DEL SUR', labelColor: '#1a2048', at: at(F, 'L200'), until: at(F, 'L203', '.end'), out: 'pop' }),
        P.Pic('sheep', { x: 760, y: 380, w: 380, h: 300, label: 'NUEVA ZELANDA', labelColor: '#2a6a2a', at: at(F, 'L207'), until: at(F, 'L208', '.end+0.3'), out: 'pop' })] }));
  }
  { const F = 'L214', T = 'L221';
    p2.push(mapScene({ from: F, to: T, ...ON, sub: 'HEMISFERIO NORTE', events: [kill(F, 'L220', ['BRA'])], focus: ['BRA'],
      demiActs: [{ t: at(F, 'L218'), pose: 'magnify', expr: 'suspicious' }, { t: at(F, 'L220'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L220', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [chip('27 ESTRELLAS', 1400, 300, { at: at(F, 'L215'), until: at(F, 'L217', '.end'), size: 50, color: '#2a9a4a' }), chip('26 ESTADOS + 1 DISTRITO', 1400, 400, { at: at(F, 'L216'), until: at(F, 'L217', '.end+0.3'), size: 38 })] }));
  }
  { const F = 'L222', T = 'L226';
    p2.push(mapScene({ from: F, to: T, ...ON, sub: 'HEMISFERIO NORTE', events: [kill(F, 'L226', ['ZAF', 'IDN', 'PER', 'ARG'])], focus: ['ZAF', 'IDN', 'PER', 'ARG'],
      faces: [{ c: 'PER', expr: 'nervous' }, { c: 'ARG', expr: 'nervous' }],
      demiActs: [{ t: at(F, 'L226'), pose: 'halt', expr: 'smug' }],
      sfx: [{ t: at(F, 'L226', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [mapFx((ctx, t, z) => { const [x0] = geo(-180, 0), [x1, y] = geo(180, 0); ctx.save(); ctx.setLineDash([12 / z, 8 / z]); ctx.lineWidth = 4 / z; ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore(); }, 20)] }));
  }
  p2.push(waveScene({ kill: SOUTH.filter(c => !['AUS', 'NZL', 'BRA', 'ZAF', 'IDN', 'PER', 'ARG'].includes(c)), stagger: 1.4, banner: '¡FUERA 30!', sub: 'HEMISFERIO NORTE', ...ON }));
  { // the loop: Brazil keeps juggling upside down
    p2.push(setScene({ from: 'L227', to: 'L228', set: S.vagon({}), enter: 'dip', ...ON, snow: false, noGrada: ['BRA', 'CHE'], capStart: 0.3,
      sfx: [{ t: 0.1, kind: 'slide_down', gain: 2 }, { t: 0.6, kind: 'whoosh', gain: 0 }],
      els: () => [Train(['BRA', 'CHE', 'AUS', 'NZL', 'AUT', 'BOL'], [{ t: 0, u: 0.42, from: 0.36, dur: 0.5, ease: 'in' }, { t: 0.5, u: 0.66, dur: 2.6, ease: 'lin' }], { juggle: true, expr: { BRA: 'laugh', CHE: 'shock', AUS: 'shock', NZL: 'shock', AUT: 'shock', BOL: 'cry' } })] }));
  }
  p2.push(beatScene({ _map: true, set: W.map({ relief: false, depth: 7, outline: 2.4 }), ...ON, dur: 2.0, cam: [{ t: 0, ...W.fit(['AUS'], 0.1) }],
    sfx: [{ t: 0.4, kind: 'pop_soft', gain: -4 }],
    els: () => [mapFx((ctx, t, z) => { const [x, y] = geo(140, -27); if (t < 0.4) return; ctx.save(); ctx.translate(x, y); ctx.scale(0.45 / z, 0.45 / z); P.popcorn(ctx, t, { s: 1.6 }); ctx.restore(); }, 40)] }));
  ch.push({ title: 'PISTA 2 · LA ESTRELLA POLAR', scenes: p2 });

  // ============================================================ EL VAGÓN OPINA
  const vo = []; const V = { clockV: 30, visV: 0 }; const CODES = ['CHE', 'BOL', 'AUT', 'AUS', 'BRA', 'KAZ', 'NZL', 'ETH'];
  vo.push(setScene({ from: 'L229', to: 'L248', set: S.vagon({}), enter: 'dip', ...V, snow: false, noGrada: CODES,
    demi: { pose: 'explain', expr: 'determined', acts: [{ t: 'c1', pose: 'think', expr: 'thinking' }] },
    sfx: [...[0.2, 0.7, 1.2, 1.7, 2.2, 2.7].map(t => ({ t, kind: 'tick_soft', gain: -4 })), { t: 'c18', kind: 'boing', gain: -4 }],
    els: () => [chip('EL VAGÓN OPINA', 960, 250, { at: 0.2, until: 'c1', size: 50, color: '#5a0a14' }),
      Train(CODES, [{ t: 0, u: 0.17, from: 0.06, dur: 60, ease: 'lin' }], { gap: 0.03 }),
      P.GolfCart({ x: 1640, y: 965, z: 9, at: 0.1, in: 'slideR', flip: true, night: false }),
      chip('UNA MONTAÑA', 1250, 330, { at: 'c1', until: 'c3.end', size: 44 }), chip('SIN MONTAÑAS', 1250, 330, { at: 'c4', until: 'c6.end', size: 44, color: C.red }),
      P.Pic('castles', { x: 1250, y: 380, w: 520, h: 340, label: 'SOLO 23 METROS', labelColor: '#2a6ad8', at: 'c7', until: 'c11.end', out: 'pop' }),
      K.el({ hud: true, x: 1250, y: 400, h: 360, at: 'c15', until: 'c19.end', in: 'popCard', out: 'pop', keepOut: true, draw: ctx => { K.slab(ctx, () => K.rr(ctx, -220, -170, 440, 340, 24), '#ffffff', { depth: 8, side: '#16264f', box: [-220, -170, 440, 340] });
        let y = 140; for (let r = 0; r < 7; r++) { const h = 40 - r * 4.5, w = 320 - r * 36; for (let x = -w / 2; x < w / 2 - 1; x += h * 1.6) { K.rr(ctx, x, y - h, Math.min(h * 1.6, w / 2 - x) - 2, h - 2, 3); ctx.fillStyle = '#f2d8d0'; ctx.fill(); ctx.strokeStyle = '#8a7a8a'; ctx.lineWidth = 1.5; ctx.stroke(); } y -= h; }
        K.text(ctx, 'PIEDRAS MÁS PEQUEÑAS ARRIBA', 0, -140, { size: 24, color: '#16264f', ow: 0, shadow: 0 }); } }),
      K.tag({ text: '¿TRAMPA O ARTE?', x: 1250, y: 640, to: [-120, 230], at: 'c18', until: 'c19.end' })] }));
  vo.push(setScene({ from: 'L249', to: 'L267', set: S.vagon({}), ...V, snow: false, noGrada: CODES,
    demi: { pose: 'think', expr: 'thinking', acts: [{ t: 'c15', pose: 'headShake', expr: 'determined' }, { t: 'c17', pose: 'facepalm', expr: 'awkward' }] },
    sfx: [...[0.3, 1.3, 2.3].map(t => ({ t, kind: 'tick_soft', gain: -4 })), { t: 'c2', kind: 'emote_zzz', gain: -4 }],
    els: () => [Train(CODES, [{ t: 0, u: 0.27, from: 0.17, dur: 60, ease: 'lin' }], { gap: 0.03 }),
      P.Gato({ x: 1450, y: 958, s: 0.7, at: 0.1, state: 'sleep', z: 11 }),
      chip('¿FUE EL GATO?', 1150, 300, { at: 'c1', until: 'c4.end', size: 48, color: C.red }), chip('SOLO ESCONDO RATONES', 1150, 300, { at: 'c7', until: 'c7.end+0.3', size: 40 }),
      chip('¡SIN COLAS!', 1150, 300, { at: 'c10', until: 'c13.end', size: 50, color: '#2a9a4a' }),
      chip('NINGUNA TEORÍA SIRVE', 1150, 300, { at: 'c15', until: 'c16.end', size: 44, color: C.red })] }));
  // the top: silence. Then the drop. The cat opens one eye and closes it.
  vo.push(beatScene({ set: S.vagon({}), ...V, dur: 1.6, snow: false, sfx: [{ t: 0.2, kind: 'tick', gain: -2 }],
    els: () => [Train(CODES, [{ t: 0, u: 0.33, from: 0.3, dur: 0.8, ease: 'out' }], { gap: 0.03, expr: Object.fromEntries(CODES.map(c => [c, 'shock'])) }), P.Gato({ x: 1450, y: 958, s: 0.7, at: 0, in: 'none', state: 'sleep', name: false })] }));
  vo.push(beatScene({ set: S.vagon({}), dur: 2.4, snow: false, clockV: 30, clockVals: [{ t: 1.6, v: 27 }], visV: 0, visVals: [{ t: 1.4, v: 2400 }],
    sfx: [{ t: 0.05, kind: 'slide_down', gain: 4 }, { t: 0.2, kind: 'giggle', gain: 0 }, { t: 0.9, kind: 'swoosh_big', gain: 2 }, { t: 1.4, kind: 'counter', gain: -2 }],
    els: () => [Train(CODES, [{ t: 0, u: 0.75, from: 0.34, dur: 2.2, ease: 'in' }], { gap: 0.03, scream: [[0, 2.4]] }),
      P.Gato({ x: 1450, y: 958, s: 0.7, at: 0, in: 'none', state: 'sleep', name: false, acts: [{ t: 0.6, oneEye: 1 }, { t: 1.5, oneEye: 0 }] })] }));
  ch.push({ title: 'EL VAGÓN OPINA', scenes: vo });

  // ============================================================ GIRO 2 — ¿DISNEYLAND EN JAPÓN?
  const g2 = []; const G = { clockV: 27, visV: 2400 };
  g2.push(beatScene({ set: S.studio({ color: '#c8202e' }), ...G, dur: 2.2, enter: 'dip', sfx: [{ t: 0.1, kind: 'bell', gain: 0 }, { t: 0.5, kind: 'whoosh', gain: 0 }],
    els: () => [K.headline({ text: 'ÚLTIMA HORA', x: 960, y: 300, size: 110, color: '#ffffff', at: 0.1, in: 'slam' }),
      chip('VEN UN CASTILLO Y UN PARQUE ENTERO EN TOKIO', 960, 470, { at: 0.5, size: 42, color: C.red })] }));
  { const F = 'L268', T = 'L290';
    g2.push(mapScene({ from: F, to: T, ...G, sub: 'HEMISFERIO NORTE', focus: ['JPN'],
      faces: [{ c: 'JPN', expr: 'smile', at: at(F, 'L271', '-0.6'), acts: [{ t: at(F, 'L272'), expr: 'smug' }, { t: at(F, 'L288'), expr: 'happy' }] }, { c: 'USA', expr: 'happy', acts: [{ t: at(F, 'L271'), expr: 'shock' }, { t: at(F, 'L287'), expr: 'sad' }, { t: at(F, 'L290'), expr: 'angry' }] }],
      demiActs: [{ t: at(F, 'L269'), pose: 'headScratch', expr: 'surprised', emote: '?' }, { t: at(F, 'L280'), pose: 'explain', expr: 'determined' }, { t: at(F, 'L282'), pose: 'present', expr: 'smug' }],
      sfx: [{ t: at(F, 'L268'), kind: 'emote_alert', gain: -2 }, { t: at(F, 'L278'), kind: 'paper', gain: -2 }, { t: at(F, 'L290'), kind: 'angry', gain: -4 }],
      els: () => [P.Pic('tokyo', { x: 760, y: 380, w: 480, h: 340, label: 'TOKIO · 1983', labelColor: '#c8203a', at: at(F, 'L270'), until: at(F, 'L273', '.end'), out: 'pop' }),
        chip('ORIENTAL LAND', 760, 330, { at: at(F, 'L278'), until: at(F, 'L281', '.end'), size: 50, color: '#c8203a' }), chip('LICENCIA · CONTRATO', 760, 430, { at: at(F, 'L279'), until: at(F, 'L281', '.end'), size: 40 }),
        P.Pic('castles', { x: 760, y: 380, w: 560, h: 340, label: 'DOS CASTILLOS', labelColor: '#2a6ad8', at: at(F, 'L282'), until: at(F, 'L283', '.end+0.3'), out: 'pop' }),
        chip('EL PRIMERO FUERA DE EE. UU.', 760, 330, { at: at(F, 'L284'), until: at(F, 'L286', '.end+0.2'), size: 40, color: '#2a6ad8' }),
        K.tag({ text: '¡FALSA ALARMA!', x: 760, y: 330, to: [120, 160], at: at(F, 'L287'), until: at(F, 'L287', '.end+0.4') })] }));
  }
  { const F = 'L291', T = 'L297';
    g2.push(mapScene({ from: F, to: T, ...G, sub: 'HEMISFERIO NORTE', focus: ['FRA'],
      faces: [{ c: 'FRA', expr: 'smug', at: 0.05, acts: [{ t: at(F, 'L296'), expr: 'shock' }, { t: at(F, 'L297'), expr: 'smug' }] }],
      demiActs: [{ t: at(F, 'L296'), pose: 'cross', expr: 'awkward' }],
      sfx: [{ t: 0.05, kind: 'pop_big', gain: -2 }],
      els: () => [P.Pic('paris', { x: 760, y: 380, w: 460, h: 340, label: 'PARÍS · 1992', labelColor: '#2a4ab8', at: at(F, 'L292'), until: at(F, 'L295', '.end+0.2'), out: 'pop' })] }));
  }
  g2.push(beatScene({ _map: true, set: W.map({ relief: false, depth: 7, outline: 2.4 }), ...G, dur: 2.0, cam: [{ t: 0, ...W.fit(['JPN'], 0.1) }, { t: 1.9, ...W.world(), ease: 'inOut' }],
    sfx: [{ t: 0.3, kind: 'pop_soft', gain: -4 }],
    els: () => [mapFx((ctx, t, z) => { const [x, y] = TOKYO; ctx.save(); ctx.translate(x + 3, y + 4 + Math.sin(t * 3) * 0.6); ctx.scale(0.35 / z, 0.35 / z); ctx.fillStyle = '#f4f4fa'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.lineTo(36, 22); ctx.lineTo(-36, 22); ctx.fill(); ctx.strokeStyle = '#1c2236'; ctx.lineWidth = 4; ctx.stroke(); P.popcorn(ctx, t, { s: 1.2 }); ctx.restore(); }, 40)] }));
  ch.push({ title: 'GIRO 2 · ¿TOKIO?', scenes: g2 });
  return ch;
};
