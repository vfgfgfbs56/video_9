// ACT 4 — PISTA 3 (how high is Polaris in the photo? > 50° = the capital is north of the 50th parallel; 120 = 16) and the
// INTERROGATORIO (the sixteen of the north, one by one). L298–L460.
import { NORTH16, geo, latY } from './lib.mjs';
export default (K, X) => {
  const { W, S, P, E, DEAD, mapScene, setScene, beatScene, waveScene, clueCard, summaryCard, chip, C, at, mapFx, Astronoma } = X;
  const ch = [];
  const kill = (from, id, codes, off = '+0.4') => ({ t: at(from, id, '.end' + off), kill: codes, stagger: 0.2 });
  const Train = (codes, keys, o = {}) => P.Train({ vAt: S.vAt, codes, keys, ...o });
  /** the red line of the 50th parallel across the map (trembles when `shake`) */
  const line50 = (o = {}) => mapFx((ctx, t, z) => { const y = latY(50), x0 = geo(-180, 0)[0], x1 = geo(180, 0)[0]; const u = Math.min(1, Math.max(0, (t - (o.t0 ?? 0)) / 1.0)); if (u <= 0) return; const sh = o.shake ? Math.sin(t * 40) * 1.2 / z : 0;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 9 / z; ctx.strokeStyle = 'rgba(40,0,0,.35)'; ctx.beginPath(); ctx.moveTo(x0, y + 2 / z); ctx.lineTo(x0 + (x1 - x0) * u, y + 2 / z); ctx.stroke(); ctx.lineWidth = 5 / z; ctx.strokeStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(x0, y + sh); ctx.lineTo(x0 + (x1 - x0) * u, y + sh); ctx.stroke();
    ctx.translate(geo(-30, 50)[0], y - 14 / z); ctx.scale(1 / z, 1 / z); K.text(ctx, 'PARALELO 50', 0, 0, { size: 30, color: '#ff3a3a', ow: 5, shadow: 0 }); ctx.restore(); }, 22);

  // ============================================================ PISTA 3 — ¿A QUÉ ALTURA ESTÁ LA POLAR?
  const p3 = []; const ON = { clockV: 24, visV: 2400 };
  p3.push(clueCard({ kicker: 'PISTA 3', title: 'LA ALTURA DE LA ESTRELLA', count: 120, ...ON, set: S.obs({}) }));
  { const F = 'L298', T = 'L316';
    const pole = (ctx, t, w, h) => { ctx.fillStyle = '#0a1030'; ctx.fillRect(-w / 2, -h / 2, w, h); const r = K.rng(4); for (let i = 0; i < 40; i++) { K.circ(ctx, (r() - 0.5) * w, (r() - 0.5) * h, r() * 1.4 + 0.3); ctx.fillStyle = '#fff'; ctx.fill(); }
      for (const [x, lab, ang] of [[-w / 4, 'ECUADOR · 0°', 0.05], [w / 4, 'POLO NORTE · 90°', 1.5]]) { ctx.save(); ctx.translate(x, h / 2 - 70); ctx.fillStyle = '#e8f0ff'; ctx.fillRect(-w / 4 + 10, 0, w / 2 - 20, 4); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-ang) * 170, Math.sin(-ang) * 170); ctx.stroke(); ctx.setLineDash([]);
        K.star(ctx, Math.cos(-ang) * 180, Math.sin(-ang) * 180, 14, 6, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); K.text(ctx, lab, 0, 34, { size: 22, color: '#ffd23f', ow: 3, shadow: 0 }); ctx.restore(); } };
    p3.push(setScene({ from: F, to: T, set: S.obs({}), ...ON, snow: false,
      demi: { pose: 'inspect', expr: 'surprised', acts: [{ t: at(F, 'L303'), pose: 'headScratch', expr: 'thinking', emote: '?' }, { t: at(F, 'L313'), pose: 'magnify', expr: 'determined' }, { t: at(F, 'L315'), pose: 'pointUp', expr: 'smug', emote: '!' }] },
      sfx: [{ t: at(F, 'L300'), kind: 'paper', gain: -2 }, { t: at(F, 'L314'), kind: 'draw', gain: 0 }, { t: at(F, 'L314', '+0.8'), kind: 'ding_idea', gain: -2 }],
      els: () => [Astronoma({ x: 1560, y: 950, s: 0.78, at: 0.1, in: 'arrive', z: 12 }),
        P.SkyPhone({ x: 960, y: 450, s: 0.86, at: 'c1', until: at(F, 'L305', '.end'), out: 'pop', photoAt: -1, dipperAt: -1, arrowAt: -1, caption: false }),
        chip('MUY ALTA', 1260, 230, { at: at(F, 'L302'), until: at(F, 'L305', '.end'), size: 46, color: C.red }),
        chip('ALTURA DE LA POLAR ≈ LATITUD', 960, 160, { at: at(F, 'L308'), until: at(F, 'L312', '.end'), size: 40, color: '#c88a10' }),
        P.Pic('', { x: 960, y: 440, w: 640, h: 380, label: 'EL TRUCO DE LOS MARINEROS', labelColor: '#1a2048', at: at(F, 'L309'), until: at(F, 'L312', '.end+0.2'), out: 'pop', pic: pole }),
        P.SkyPhone({ x: 960, y: 450, s: 0.86, at: at(F, 'L313'), out: 'pop', photoAt: -1, dipperAt: -1, arrowAt: -1, protractorAt: at(F, 'L314'), caption: false }),
        summaryCard('PISTA 3', ['SU CAPITAL ESTÁ AL NORTE', 'DEL PARALELO 50'], { at: at(F, 'L316', '+0.6'), x: 960, y: 300 })] }));
  }
  { const F = 'L317', T = 'L325';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', events: [kill(F, 'L322', ['FRA'])], focus: ['FRA', 'GBR', 'BEL'],
      faces: [{ c: 'FRA', expr: 'shock', at: 0.05, acts: [{ t: at(F, 'L321'), expr: 'nervous' }, { t: at(F, 'L322'), expr: 'sad' }, { t: at(F, 'L323'), expr: 'smug' }] }],
      demiActs: [{ t: at(F, 'L319'), pose: 'explain', expr: 'determined' }, { t: at(F, 'L322'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: 0.2, kind: 'draw', gain: 0 }, { t: at(F, 'L322', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [line50({ t0: 0.1 }), chip('48° = 50° ≈ 220 KM', 760, 330, { at: at(F, 'L319'), until: at(F, 'L320', '.end+0.4'), size: 42 }), chip('DE PUNTILLAS', 760, 330, { at: at(F, 'L321'), until: at(F, 'L321', '.end+0.3'), size: 44, color: C.red })] }));
  }
  { const F = 'L326', T = 'L331';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', events: [kill(F, 'L331', ['CHN'])], focus: ['CHN'],
      demiActs: [{ t: at(F, 'L329'), pose: 'explain', expr: 'determined' }],
      sfx: [{ t: at(F, 'L331', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [line50(), P.Pic('shanghai', { x: 760, y: 400, w: 420, h: 360, label: 'SHANGHÁI', labelColor: '#c8203a', at: at(F, 'L327'), until: at(F, 'L328', '.end+0.3'), out: 'pop' }), chip('PEKÍN · 40°', 760, 330, { at: at(F, 'L329'), size: 46, color: C.red })] }));
  }
  { const F = 'L332', T = 'L340';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', events: [kill(F, 'L339', ['ITA'])], focus: ['ITA'],
      demiActs: [{ t: at(F, 'L337'), pose: 'magnify', expr: 'suspicious' }, { t: at(F, 'L339'), pose: 'halt', expr: 'determined' }],
      sfx: [{ t: at(F, 'L339', '.end+0.4'), kind: 'pop_del', gain: 0 }, { t: at(F, 'L340', '+0.4'), kind: 'boing', gain: -4 }],
      els: () => [line50(), P.Pic('puppet', { x: 760, y: 400, w: 400, h: 360, label: 'COLLODI · ITALIA', labelColor: '#2a6a2a', at: at(F, 'L333'), until: at(F, 'L336', '.end+0.3'), out: 'pop' }), chip('ROMA · 41°', 760, 330, { at: at(F, 'L338'), until: at(F, 'L339', '.end'), size: 46, color: C.red }),
        P.Pic('puppet', { x: 760, y: 400, w: 400, h: 360, label: '¿SEGURO?', labelColor: C.red, at: at(F, 'L340'), out: 'pop' })] }));
  }
  { const F = 'L341', T = 'L347';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', events: [kill(F, 'L347', ['ESP'])], focus: ['ESP'],
      demiActs: [{ t: at(F, 'L343'), pose: 'headScratch', expr: 'surprised', emote: '?' }, { t: at(F, 'L347'), pose: 'halt', expr: 'smug' }],
      sfx: [{ t: at(F, 'L347', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [line50(), chip('QUEJA: NINGUNA', 760, 330, { at: at(F, 'L344'), until: at(F, 'L346', '.end'), size: 46 }), chip('MADRID · 40°', 760, 330, { at: at(F, 'L347'), size: 46, color: C.red })] }));
  }
  { const F = 'L348', T = 'L354';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', events: [kill(F, 'L354', ['CAN'])], focus: ['CAN'],
      demiActs: [{ t: at(F, 'L350'), pose: 'explain', expr: 'determined' }],
      sfx: [{ t: at(F, 'L354', '.end+0.4'), kind: 'pop_del', gain: 0 }],
      els: () => [line50(), P.Pic('moose', { x: 1500, y: 640, w: 380, h: 300, label: 'CANADÁ', labelColor: '#c8203a', at: at(F, 'L348'), until: at(F, 'L349', '.end+0.3'), out: 'pop' }), chip('OTTAWA · 45°', 1500, 640, { at: at(F, 'L351'), size: 46, color: C.red })] }));
  }
  { // the coaster fills up: five more cars
    const CODES = ['JPN', 'BRA', 'FRA', 'CHN', 'ITA', 'ESP', 'CAN', 'AUS', 'CHE', 'BOL', 'NZL', 'ZAF', 'IDN', 'AUT'];
    p3.push(setScene({ from: 'L355', to: 'L357', set: S.vagon({}), enter: 'dip', ...ON, snow: false, noGrada: CODES, capStart: 0.3,
      sfx: [{ t: 0.3, kind: 'clap', gain: -6 }, ...[0.8, 1.2, 1.6, 2.0, 2.4].map(t => ({ t, kind: 'click', gain: 0 }))],
      els: () => [Train(CODES, [{ t: 0, u: 0.2, from: 0.12, dur: 2.5, ease: 'out' }], { gap: 0.026, r: 30, expr: { JPN: 'smile', BRA: 'laugh' } }), chip('+5 VAGONES', 1300, 300, { at: 0.8, size: 50, color: C.red })] }));
  }
  { const kills = W.states().filter(c => c !== 'USA' && !DEAD.has(c) && !NORTH16.includes(c) && !['FRA', 'CHN', 'ITA', 'ESP', 'CAN'].includes(c));
    p3.push(waveScene({ kill: kills, stagger: 1.6, banner: '¡FUERA 104!', sub: 'NORTE DEL PARALELO 50', ...ON, dur: 3.2, els: () => [line50({ shake: true })] }));
  }
  { const F = 'L358', T = 'L364';
    p3.push(mapScene({ from: F, to: T, ...ON, sub: 'NORTE DEL PARALELO 50', focus: NORTH16.filter(c => c !== 'RUS' && c !== 'ISL'),
      demiActs: [{ t: 'c0', pose: 'pointUp', expr: 'determined', emote: '!' }],
      els: () => [line50(), K.banner3d({ y: 205, size: 72, text: 'QUEDAN 16', at: 'c0+0.1', hold: 1.8, color: '#2647c8' }),
        chip('KIEV · 50,5°', 760, 760, { at: at(F, 'L360'), until: at(F, 'L361', '.end'), size: 40 }), chip('BRUSELAS · 50,8°', 760, 760, { at: at(F, 'L362'), until: at(F, 'L363', '.end'), size: 40 }),
        P.Pic('choco', { x: 760, y: 480, w: 360, h: 260, label: 'CHOCOLATE', labelColor: '#5a3018', at: at(F, 'L364'), out: 'pop' })] }));
  }
  p3.push(beatScene({ _map: true, set: W.map({ relief: false, depth: 7, outline: 2.4 }), ...ON, dur: 2.0, cam: [{ t: 0, ...W.fit(['GBR', 'DEU', 'POL'], 0.2) }],
    sfx: [{ t: 0.4, kind: 'wobble', gain: -4 }],
    els: () => [line50(), mapFx((ctx, t, z) => { const [x] = geo(-8, 50); const y = latY(50); ctx.save(); ctx.translate(x, y - 2 / z); ctx.rotate(Math.sin(t * 3) * 0.25); ctx.scale(0.4 / z, 0.4 / z); P.popcorn(ctx, t, { s: 1.4 }); ctx.restore(); }, 40)] }));
  ch.push({ title: 'PISTA 3 · EL PARALELO 50', scenes: p3 });

  // ============================================================ INTERROGATORIO — LOS DIECISÉIS DEL NORTE
  const it = []; const G = { clockV: 22, visV: 2400 };
  /** one round at the table: balls = codes at the table, pics = [[key, label, fromId, toId]] */
  const round = (from, to, codes, o = {}) => { const xs = codes.length === 1 ? [1200] : codes.length === 2 ? [1080, 1360] : [980, 1200, 1420]; const crowd = NORTH16.filter(c => !codes.includes(c)).slice(0, 10);
    return setScene({ from, to, set: S.interrog({ crowd }), ...G, enter: o.enter, snow: false,
      balls: Object.fromEntries(codes.map((c, i) => [c, [xs[i], 830, codes.length > 2 ? 72 : 84]])), ballIn: Object.fromEntries(codes.map(c => [c, 'pop'])),
      demi: { pose: 'cross', expr: 'determined', acts: o.demiActs ?? [{ t: 'c0', pose: 'point', expr: 'determined' }] },
      sfx: [{ t: 0.15, kind: 'pop', gain: -4 }, ...(o.sfx || [])],
      els: () => [...(o.pics || []).map(([k, label, a, b, col]) => P.Pic(k, { x: 1200, y: 360, w: 460, h: 320, label, labelColor: col ?? '#1a2a6a', at: at(from, a), until: b ? at(from, b, '.end+0.2') : undefined, out: 'pop' })), ...(o.els ? o.els() : [])] }); };
  it.push(round('L365', 'L383', ['DEU'], { enter: 'dip', demiActs: [{ t: 'c0', pose: 'hips', expr: 'determined' }, { t: 'c1', pose: 'point', expr: 'determined' }, { t: 'c7', pose: 'think', expr: 'suspicious' }, { t: 'c16', pose: 'facepalm', expr: 'awkward' }],
    pics: [['neuschwanstein', 'NEUSCHWANSTEIN · BAVIERA', 'L369', 'L371']],
    els: () => [chip('INTERROGATORIO', 960, 120, { at: 0.2, until: 'c1', size: 46, color: C.red }), chip('HERMANOS GRIMM', 1200, 300, { at: at('L365', 'L376'), until: at('L365', 'L377', '.end'), size: 46 }), chip('PERRAULT · 1697', 1200, 300, { at: at('L365', 'L378'), until: at('L365', 'L380', '.end'), size: 46, color: '#2a4ab8' })] }));
  it.push(round('L384', 'L395', ['NLD'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c9', pose: 'headScratch', expr: 'surprised', emote: '?' }],
    pics: [['efteling', 'EFTELING · 1952', 'L387', 'L395', '#2a6a2a']], els: () => [chip('3 AÑOS ANTES', 1200, 600, { at: at('L384', 'L388'), until: at('L384', 'L390', '.end'), size: 42, color: C.red })] }));
  it.push(round('L396', 'L403', ['GBR'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c3', pose: 'think', expr: 'suspicious' }], pics: [['tea', 'TÉ EN LA MESILLA', 'L400', 'L403']] }));
  it.push(round('L404', 'L410', ['IRL'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c5', pose: 'shrug', expr: 'awkward' }], pics: [['clover', 'TRÉBOL', 'L406', 'L410', '#2a6a2a']] }));
  it.push(round('L411', 'L416', ['RUS'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c2', pose: 'scared', expr: 'surprised', emote: '!' }, { t: 'c3', pose: 'facepalm', expr: 'awkward' }],
    els: () => [chip('"MONTAÑAS RUSAS"', 1200, 300, { at: at('L411', 'L415'), size: 50, color: C.red })] }));
  it.push(round('L417', 'L422', ['POL'], { pics: [['malbork', 'MALBORK', 'L419', 'L422', '#a8483a']] }));
  it.push(round('L423', 'L426', ['LTU', 'LVA', 'EST'], { demiActs: [{ t: 'c0', pose: 'pointBoth', expr: 'determined' }, { t: 'c2', pose: 'headScratch', expr: 'awkward' }] }));
  it.push(round('L427', 'L433', ['ISL'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c5', pose: 'suspicious', expr: 'suspicious' }], pics: [['train', 'ISLANDIA', 'L428', 'L431']], els: () => [chip('ENVIDIA', 1200, 300, { at: at('L427', 'L433'), size: 52, color: '#2a9a4a' })] }));
  it.push(round('L434', 'L439', ['NOR'], { demiActs: [{ t: 'c0', pose: 'point', expr: 'determined' }, { t: 'c4', pose: 'think', expr: 'suspicious' }, { t: 'c5', pose: 'facepalm', expr: 'awkward' }], pics: [['slicer', 'CORTADOR DE QUESO', 'L435', 'L439']] }));
  it.push(round('L440', 'L443', ['FIN'], { pics: [['santa', 'LAPONIA', 'L441', 'L443']] }));
  it.push(round('L444', 'L449', ['UKR', 'BEL'], { demiActs: [{ t: 'c0', pose: 'pointBoth', expr: 'determined' }], pics: [['sunflower', 'GIRASOLES', 'L445', 'L446', '#a88a10'], ['fries', 'PATATAS FRITAS', 'L447', 'L449', '#c83a3a']] }));
  it.push(round('L450', 'L460', ['SWE', 'DNK'], { demiActs: [{ t: 'c0', pose: 'pointBoth', expr: 'determined' }, { t: 'c10', pose: 'halt', expr: 'angry' }],
    pics: [['flatbox', 'MUEBLES PARA ARMAR', 'L451', 'L452'], ['bricks', 'PIECECITAS', 'L453', 'L454', '#c83a3a'], ['flatbox', 'UNA LLAVE PEQUEÑITA', 'L455', 'L456'], ['bricks', '¡AY!', 'L459', 'L459', C.red]],
    sfx: [{ t: at('L450', 'L459', '+0.6'), kind: 'emote_anger', gain: -2 }] }));
  it.push(beatScene({ set: S.interrog({ crowd: [] }), ...G, dur: 2.0, sfx: [{ t: 0.3, kind: 'wobble', gain: -4 }, { t: 0.8, kind: 'pop_soft', gain: -4 }],
    els: () => [X.A.Ball('ISL', { x: 1200, y: 830, r: 84, expr: 'smile', at: 0, in: 'none', name: false }), P.Popcorn({ x: 1310, y: 885, s: 0.9, at: 0.7, z: 14 })] }));
  ch.push({ title: 'INTERROGATORIO', scenes: it });
  return ch;
};
