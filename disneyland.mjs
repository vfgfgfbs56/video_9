// ¿QUIÉN ROBÓ DISNEYLAND? — host: Demi, panda detective. Script: the user's guion (786 lines), word for word.
//
// SOURCES (facts used on screen)
// - Disneyland (Anaheim, California) opened 17 July 1955 ("Black Sunday": ≈ 40 °C, fresh asphalt on Main Street melted and
//   caught heels, a plumbers' strike → toilets or drinking fountains, Walt chose the toilets; thousands of counterfeit tickets,
//   fence jumpers, a man rented a ladder over the fence). Construction began July 1954 (≈ 1 year). Sleeping Beauty Castle ≈ 23 m
//   (77 ft), forced perspective (smaller stones higher up), inspired by Neuschwanstein (Bavaria). Matterhorn Bobsleds (1959) =
//   first tubular-steel roller coaster; the mountain ≈ 1/100 of the Swiss Matterhorn (4,478 m), a small basketball hoop inside.
//   Feral cats have been kept as night-time mousers for decades. Opening day: Mark Twain steamboat overloaded, water over the deck.
// - Walt Disney visited Tivoli (Copenhagen, opened 1843) in 1951 and took notes (benches, gardens, lights, food, cleanliness).
//   Bakken (Dyrehavsbakken, Klampenborg, north of Copenhagen, 1583) = the oldest operating amusement park in the world.
//   Gröna Lund (Stockholm, Djurgården island) opened 1883. Scania (Skåne) passed from Denmark to Sweden in 1658 (Roskilde).
//   Øresund Bridge (Denmark–Sweden, 2000), jointly built/financed. Danes put small paper Dannebrog flags on birthday cakes.
//   H. C. Andersen, "Den lille Havfrue" (1837); statue in Copenhagen harbour (1913). LEGO (Denmark), flat-pack furniture (Sweden).
// - Tokyo Disneyland (1983): owned and operated by The Oriental Land Company under licence; first Disney park outside the US.
//   Disneyland Paris (1992), "Le Château de la Belle au Bois Dormant". Shanghai Disneyland (2016): tallest Disney castle (≈ 60 m).
// - Landlocked states: 44 (UN members+observer). Caspian Sea: endorheic, salty. Bolivia lost its coast in the War of the Pacific
//   (1879–84), keeps a navy on Lake Titicaca. Wiener Riesenrad (1897). Everest 8,849 m. Ethiopia: origin of coffee.
// - Polaris: < 1° from the north celestial pole; its altitude ≈ the observer's latitude; invisible from the south. Southern Cross on
//   the flags of Australia and New Zealand (+ Brazil, Samoa, PNG). Brazil's flag: 27 stars (26 states + Federal District).
//   Capitals' latitudes: Paris 48.9°, Rome 41.9°, Madrid 40.4°, Beijing 39.9°, Ottawa 45.4°, Kyiv 50.45°, Brussels 50.85°.
//   1° of latitude ≈ 111 km. Efteling (NL) opened 1952 (fairy-tale forest, talking bin "Holle Bolle Gijs": "papier hier").
//   Malbork (Poland) = largest castle by land area. Iceland has no railways. Cheese slicer: Thor Bjørklund, Norway, 1925.
//   Rovaniemi (Finnish Lapland) "home of Santa Claus". Pinocchio: Carlo Collodi (1883). Grimm (Snow White, Cinderella), Perrault
//   published Cendrillon (1697). Nordic cross flags: Denmark, Sweden, Norway, Finland, Iceland.
import { makeArt } from './art.mjs';
import { makeArt2 } from './art2.mjs';
import { makeMam } from './mam.mjs';
import { makeSets } from './sets.mjs';
import { makeBSets } from './bsets.mjs';
import { makeBProps } from './bprops.mjs';
import { makeDLSets } from './dlsets.mjs';
import { makeDLProps } from './dlprops.mjs';
import { caps, speakersOf, at, C, TAILS } from './lib.mjs';
import { LINES, ids, SPEAKERS } from './script.mjs';
import act1 from './act1.mjs';
import act2 from './act2.mjs';
import act3 from './act3.mjs';
import act4 from './act4.mjs';
import act5 from './act5.mjs';
import act6 from './act6.mjs';
process.env.PANDA_SFX_GAIN ??= "4";

export default K => {
  const W = K.world(); const A = makeArt(K); const A2 = makeArt2(K, A); const M = makeMam(K, A);
  const S0 = makeSets(K, A); const BS = makeBSets(K, A); const B = makeBProps(K, A, A2, M);
  const S = { ...makeDLSets(K, A), lab: S0.lab, interrog: S0.interrog, studio: S0.studio, library: BS.library, lineup: BS.lineup };
  const P = makeDLProps(K, A, A2, B);
  let CUR = null; const cameo2 = K.cameo, panda2 = K.panda;
  K.cameo = (...a) => (CUR && CUR.cameo3d ? CUR.cameo3d : cameo2)(...a);
  K.panda = (...a) => (CUR && CUR.panda3d ? CUR.panda3d : panda2)(...a);
  const DEAD = new Set();
  const E = A.E;

  // ---------------------------------------------------------------- personas (expression from the line)
  const PER = { USA: ['nervous', 'shock'], CHE: ['smug', 'angry'], AUT: ['smile', 'shock'], KAZ: ['happy', 'happy'], BOL: ['smug', 'nervous'], NPL: ['smile', 'smile'], ETH: ['smile', 'happy'],
    AUS: ['smug', 'angry'], NZL: ['smile', 'angry'], BRA: ['happy', 'laugh'], ZAF: ['smile', 'smile'], IDN: ['nervous', 'nervous'], JPN: ['smile', 'smug'], FRA: ['smug', 'angry'],
    CHN: ['smug', 'smug'], ITA: ['happy', 'angry'], ESP: ['smug', 'happy'], CAN: ['sad', 'sad'], UKR: ['smile', 'happy'], BEL: ['smug', 'happy'], DEU: ['smug', 'smug'],
    NLD: ['happy', 'happy'], GBR: ['smug', 'shock'], IRL: ['happy', 'happy'], RUS: ['smug', 'laugh'], POL: ['smug', 'angry'], LTU: ['smile', 'smile'], LVA: ['sad', 'sad'], EST: ['smug', 'smug'],
    ISL: ['happy', 'laugh'], NOR: ['smug', 'happy'], FIN: ['suspicious', 'shock'], SWE: ['smug', 'angry'], DNK: ['happy', 'nervous'] };
  const exprOf = (code, text) => { const p = PER[code] || ['smile', 'shock']; return /!/.test(text) ? p[1] : /\?/.test(text) ? 'suspicious' : p[0]; };
  const BALLX = { grin: 'happy', proud: 'smug', cool: 'smug', sob: 'cry', rage: 'angry', scared: 'shock', thinking: 'suspicious', love: 'happy', dead: 'sad', sleep: 'smug' };
  const bx = e => BALLX[e] || e;
  const HATS = { AUS: 'cowboy', FRA: 'beret', NOR: 'beanie', FIN: 'beanie', ISL: 'beanie', SWE: 'beanie', DNK: 'beanie', GBR: 'tophat', USA: 'party' };

  // ---------------------------------------------------------------- ball props (drawn in ball space, R = radius)
  const popBucket = (ctx, R, t) => { ctx.save(); ctx.translate(R * 0.95, R * 0.55); ctx.rotate(0.15 + Math.sin(t * 3) * 0.05); P.popcorn(ctx, t, { s: R / 70 }); ctx.restore(); };
  const robe = (ctx, R, t) => { ctx.save(); ctx.fillStyle = '#9ad0f0'; ctx.strokeStyle = 'rgba(28,34,54,.6)'; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * R * 0.2, R * 0.98); ctx.quadraticCurveTo(s * R * 0.9, R * 0.75, s * R * 1.0, R * 0.2); ctx.quadraticCurveTo(s * R * 1.08, R * 0.9, s * R * 0.5, R * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); popBucket(ctx, R, t); };
  const beanie = col => (ctx, R, t) => { ctx.save(); ctx.translate(0, -R * 0.62); ctx.beginPath(); ctx.moveTo(-R * 0.86, R * 0.12); ctx.quadraticCurveTo(-R * 0.8, -R * 0.62, 0, -R * 0.66); ctx.quadraticCurveTo(R * 0.8, -R * 0.62, R * 0.86, R * 0.12); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(28,34,54,.7)'; ctx.lineWidth = 3; ctx.stroke();
    K.rr(ctx, -R * 0.92, -R * 0.02, R * 1.84, R * 0.24, R * 0.1); ctx.fillStyle = '#f4f4fa'; ctx.fill(); ctx.stroke(); for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * R * 0.22, R * 0.02); ctx.lineTo(k * R * 0.22, R * 0.2); ctx.stroke(); }
    K.circ(ctx, 0, -R * 0.7 + Math.sin(t * 3) * 2, R * 0.16); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke(); ctx.restore(); };
  const BEANIE = { NOR: beanie('#c8202e'), SWE: beanie('#2a5ab8'), DNK: beanie('#d82a36'), FIN: beanie('#f4f4fa'), ISL: beanie('#1a3a8a') };
  const mic = (ctx, R, t) => { ctx.save(); ctx.translate(R * 0.95, R * 0.35); ctx.rotate(-0.5); K.rr(ctx, -6, 0, 12, R * 0.6, 5); ctx.fillStyle = '#2a2a34'; ctx.fill(); K.circ(ctx, 0, -6, 14); ctx.fillStyle = '#8a8e98'; ctx.fill(); ctx.strokeStyle = '#1c2236'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); };
  const violin = (ctx, R, t) => { ctx.save(); ctx.translate(-R * 0.95, R * 0.35); ctx.rotate(0.5 + Math.sin(t * 2) * 0.05); ctx.fillStyle = '#a8541a'; K.ell(ctx, 0, 14, 20, 26); ctx.fill(); K.ell(ctx, 0, -14, 15, 18); ctx.fill(); ctx.strokeStyle = '#1c2236'; ctx.lineWidth = 3; K.ell(ctx, 0, 14, 20, 26); ctx.stroke(); ctx.fillStyle = '#3a2010'; ctx.fillRect(-3, -60, 6, 40); ctx.restore(); };
  const PROPS = { USA: popBucket, AUT: violin };

  // ---------------------------------------------------------------- HUD: suspects panel, park clock, visitors at the gate
  const hud = (v, o = {}) => { const e = K.panel3d({ header: 'CASO · DISNEYLAND', label: 'SOSPECHOSOS', value: v, values: o.vals || [], max: 194, subLabel: 'LA PISTA', sub: o.sub ?? '—', subs: o.subs || [], at: o.at ?? 0 }); e.id = 'hud'; return e; };
  const clock = (v, o = {}) => A.Countdown({ v, vals: o.vals, head: 'EL PARQUE ABRE', in: o.in ?? 'none', at: o.at ?? 0, ...o });
  const visitors = (v, o = {}) => P.Visitors({ v, vals: o.vals, at: o.at ?? 0, ...o });
  const hudBits = o => [...(o.clock !== false ? [clock(o.clockV ?? 36, { vals: o.clockVals })] : []), ...(o.visV !== undefined ? [visitors(o.visV, { vals: o.visVals })] : [])];

  const actsFor = (code, first, a, b, mk = e => e) => ids(a, b).filter(i => LINES[i].who === code).map(i => ({ t: at(first, i, '-0.05'), expr: mk(exprOf(code, LINES[i].text)) }));
  function demiRuns(from, to, gap = 3) { const runs = []; let last = -99; ids(from, to).forEach((i, k) => { if (LINES[i].who) return; const r = runs[runs.length - 1]; if (r && k - last <= gap) r.b = i; else runs.push({ a: i, b: i }); last = k; }); return runs; }
  const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  function demiCameos(from, to, base, o = {}) { base = clean(base); const runs = demiRuns(from, to, o.gap ?? 3); const n = ids(from, to).length;
    return runs.map((r, k) => { const isLast = +r.b.slice(1) - +from.slice(1) >= n - 2; return K.cameo({ ...base, at: k === 0 && o.firstAt !== undefined ? o.firstAt : at(from, r.a, '-0.35'), until: isLast ? undefined : at(from, r.b, '.end+0.5') }); }); }
  const gradaProp = c => c === 'BRA' ? 'popcorn' : c === 'ESP' || c === 'ITA' ? 'fan' : c === 'FRA' ? 'flag' : 'scarf';

  /** a map scene: captions (bubbles), faces of the living speakers, GRADA (= el vagón) insets for the eliminated ones, HUD, Demi */
  function mapScene(o) {
    const { from, to } = o; const evs = o.events || [];
    const m = W.map({ events: evs, relief: false, depth: 7, outline: 2.4 });
    const deadStart = new Set(DEAD);
    for (const e of evs) if (Array.isArray(e.kill)) e.kill.forEach(c => DEAD.add(c));
    const cps = caps(from, to, { map: true, noBubble: [...deadStart], per: o.per });
    cps.forEach((c, i) => { const n = cps[i + 1]; if (n && n.who && n.who.length === 3 && !deadStart.has(n.who) && n.who !== c.who && c.voiceTail === undefined) c.voiceTail = 0.5; });
    const spk = speakersOf(from, to).filter(c => c.length === 3);
    const focus = o.focus ?? [...new Set([...spk.filter(c => !deadStart.has(c)), ...evs.flatMap(e => Array.isArray(e.kill) && e.kill.length <= 30 ? e.kill : [])])];
    const cam0 = o.cam ?? [{ t: 0, ...(focus.length ? W.fit(focus, 0.12) : W.world()) }];
    return { _map: true, set: m, caps: cps, cam: cam0, enter: o.enter, travel: o.travel, speakCam: false, speakPath: o.speakPath ?? (!o.cam || o.cam.length === 1 ? { zMax: o.zMax ?? 2.8 } : false), music: o.music, punch: o.punch, shake: o.shake, sfx: o.sfx,
      els: (K_, S_) => {
        const out = [];
        if (o.hud !== false) out.push(hud(o.hudV ?? (m.before - 1), { vals: o.hudVals ?? (m.values || []).map(q => ({ ...q, v: q.v - 1 })), sub: o.sub, subs: o.subs }));
        out.push(...hudBits(o));
        const faced = new Set();
        for (const f of o.faces || []) { faced.add(f.c); out.push(K.face(f.c, { expr: f.expr ?? 'smile', at: f.at ?? 0.1, acts: f.acts, hat: f.hat === false ? undefined : (f.hat ?? HATS[f.c]), until: f.until, size: f.size })); }
        for (const c of spk) { if (faced.has(c)) continue;
          if (deadStart.has(c)) {
            const runs = []; ids(from, to).forEach(i => { if (LINES[i].who !== c) return; const r = runs[runs.length - 1]; if (r && +i.slice(1) - +r.b.slice(1) <= 2) r.b = i; else runs.push({ a: i, b: i }); });
            runs.forEach(r => out.push(K.grada(c, { at: at(from, r.a, '-0.35'), until: at(from, r.b, '.end+0.15'), expr: exprOf(c, LINES[r.a].text), x: 1640, w: 380, h: 280, y: o.gradaY ?? 420, prop: gradaProp(c), hat: HATS[c], label: 'EL VAGÓN' })));
          } else { const mine = ids(from, to).filter(i => LINES[i].who === c); const long = ids(from, to).length > 12; out.push(K.face(c, { expr: exprOf(c, LINES[mine[0]].text), at: long ? at(from, mine[0], '-0.8') : (o.faceAt ?? 0.1), until: long ? at(from, mine[mine.length - 1], '.end+0.7') : undefined, acts: actsFor(c, from, from, to), hat: HATS[c] })); } }
        const demiIds = ids(from, to).filter(i => !LINES[i].who);
        if (o.demi !== false && demiIds.length) out.push(...demiCameos(from, to, { side: o.side ?? 'right', pose: o.pose ?? 'inspect', expr: o.expr ?? 'determined', acts: o.demiActs }, { firstAt: o.demiAt }));
        if (o.els) out.push(...o.els(K_, S_, m));
        return out; } };
  }

  /** a title card between parts: PISTA n / title / counter */
  function clueCard(o) {
    return { set: o.set ?? S.lot({ time: 'dawn' }), enter: 'dip', dur: o.dur ?? 2.0, caps: [], sfx: [{ t: 0.5, kind: 'stamp', gain: 0 }, ...(o.sfx || [])],
      els: K_ => [
        K.headline({ text: o.kicker, x: 1110, y: 320, size: 86, color: '#ffffff', at: 0.25, in: 'whoosh' }),
        K.headline({ text: o.title, x: 1110, y: 490, size: o.title.length > 20 ? 72 : o.title.length > 16 ? 88 : 120, color: '#ffd23f', at: 0.5, in: 'slam', rot: -0.04 }),
        ...(o.count !== undefined ? [K.el({ hud: true, x: 1110, y: 680, h: 110, at: 0.8, in: 'flip', draw: ctx => { const s = `SOSPECHOSOS: ${o.count}`; const w = K.measure(ctx, s, 54) + 80; K.slab(ctx, () => K.rr(ctx, -w / 2, -50, w, 100, 50), '#ffffff', { depth: 8, side: '#16264f', box: [-w / 2, -50, w, 100] }); K.text(ctx, s, 0, 4, { size: 54, color: C.red, ow: 0, shadow: 0 }); } })] : []),
        ...hudBits(o),
        K.panda({ x: 380, y: 950, s: 0.85, pose: o.pose ?? 'magnify', expr: o.expr ?? 'determined', at: 0.35, in: 'arrive', acts: [{ t: 1.0, emote: o.emote ?? '!' }] }),
        ...(o.els ? o.els(K_) : []),
      ] };
  }

  /** a set scene with captions; balls = { code: [x, y, r] } puts those countries on the set */
  function setScene(o) {
    const { from, to } = o; const bp = o.balls || {}; const deadNow = new Set(DEAD);
    return { set: o.set, caps: caps(from, to, { per: o.per }), cam: o.cam, enter: o.enter, capStart: o.capStart, ambience: o.ambience, punch: o.punch, shake: o.shake, sfx: o.sfx, music: o.music, snow: o.snow ?? (o.set && o.set._outdoor ? { density: 0.5 } : undefined), dur: o.dur, allowHold: o.allowHold, storm: o.storm, tail: o.tail, _freeCam: o._freeCam, camStyle: o.camStyle,
      els: (K_, S_) => [
        ...Object.entries(bp).map(([c, [x, y, r]], i) => A.Ball(c, { x, y, r: r ?? 80, z: o.ballZ?.[c] ?? 12, seed: i, at: o.ballAt?.[c] ?? 0.1, expr: bx(o.expr?.[c] ?? (PER[c]?.[0] ?? 'smile')), acts: [...actsFor(c, from, from, to, bx), ...(o.ballActs?.[c] || [])], prop: o.props?.[c] ?? BEANIE[c] ?? PROPS[c], ...((r ?? 80) <= 66 ? { nameY: 26 } : {}), flip: o.flip?.[c], in: o.ballIn?.[c], moves: o.ballMoves?.[c], until: o.ballUntil?.[c], out: o.ballOut?.[c], name: o.ballName?.[c] })),
        ...(o.demi ? (o.demiAll || !ids(from, to).some(i => !LINES[i].who) ? [K.cameo(clean({ side: 'left', x: o.demiX, y: o.demiY, at: 0.1, pose: 'inspect', expr: 'determined', ...o.demi }))] : demiCameos(from, to, { side: 'left', x: o.demiX, y: o.demiY, pose: 'inspect', expr: 'determined', ...o.demi }, { firstAt: ids(from, to)[0] && !LINES[from].who ? 0.1 : undefined, gap: o.demiGap ?? 7 })) : []),
        ...hudBits(o),
        ...gradaRuns(from, to, [...Object.keys(bp), ...(o.noGrada || []), 'gato', 'astronoma', 'cientifica', 'ladron'], o.gradaY, deadNow, o.gradaX),
        ...(o.els ? o.els(K_, S_) : []),
      ] };
  }
  /** countries that speak in a set scene but are not on it appear in a TV inset (EL VAGÓN if eliminated, EN DIRECTO if not) */
  function gradaRuns(from, to, skip, y, deadNow = DEAD, x) {
    const out = []; let k = 0;
    for (const c of speakersOf(from, to).filter(c => c.length === 3 && !skip.includes(c))) {
      const runs = []; ids(from, to).forEach(i => { if (LINES[i].who !== c) return; const r = runs[runs.length - 1]; if (r && +i.slice(1) - +r.b.slice(1) <= 3) r.b = i; else runs.push({ a: i, b: i }); });
      runs.forEach(r => out.push(K.grada(c, { at: at(from, r.a, '-0.35'), until: at(from, r.b, '.end+0.15'), expr: exprOf(c, LINES[r.a].text), x: x ?? 1640, w: 380, h: 280, y: y ?? (k++ % 2 ? 660 : 420), prop: gradaProp(c), hat: HATS[c], label: deadNow.has(c) ? 'EL VAGÓN' : 'EN DIRECTO' }))); }
    return out;
  }
  /** a small 3D chip (fact label) */
  const chip = (txt, x, y, o = {}) => K.el({ hud: true, x, y, h: 90, z: o.z ?? 80, at: o.at ?? 0.2, until: o.until, in: o.in ?? 'popCard', out: o.out ?? 'pop', keepOut: true, draw: ctx => { const sz = o.size ?? 44; const w = K.measure(ctx, txt, sz) + 70; K.slab(ctx, () => K.rr(ctx, -w / 2, -40, w, 80, 40), o.bg ?? '#ffffff', { depth: 7, side: o.side ?? '#16264f', box: [-w / 2, -40, w, 80] }); K.text(ctx, txt, 0, 3, { size: sz, color: o.color ?? C.navy, ow: 0, shadow: 0 }); } });

  /** a short scripted beat without words (≤ 2.2 s): something happens on screen */
  const beatScene = o => ({ set: o.set, dur: o.dur ?? 2.2, allowHold: o.allowHold ?? o.dur, camStyle: o.camStyle, caps: [], enter: o.enter ?? 'dissolve', sfx: o.sfx, shake: o.shake, snow: o.snow, _map: o._map, cam: o.cam, speakPath: false, _freeCam: o._freeCam, music: o.music,
    els: (K_, S_) => [...hudBits(o), ...(o.els ? o.els(K_, S_) : [])] });
  /** the 3D clue-summary panel ("PISTA n: …") over a scene */
  const summaryCard = (kicker, text, o = {}) => K.el({ hud: true, x: o.x ?? 1060, y: o.y ?? 330, h: 300, z: 86, at: o.at ?? 0.2, until: o.until, in: 'flip', out: 'pop', keepOut: true, sfx: { in: 'whoosh' }, draw: ctx => { const w = 980, h = 250;
    K.slab(ctx, () => K.rr(ctx, -w / 2, -h / 2, w, h, 30), '#ffffff', { depth: 14, side: '#16264f', box: [-w / 2, -h / 2, w, h] }); K.rr(ctx, -w / 2, -h / 2, w, 78, 30); ctx.save(); ctx.clip(); ctx.fillStyle = '#2647c8'; ctx.fillRect(-w / 2, -h / 2, w, 78); ctx.restore();
    K.text(ctx, kicker, 0, -h / 2 + 40, { size: 44, color: '#ffffff', ow: 0, shadow: 0 }); const L = Array.isArray(text) ? text : [text]; L.forEach((l, i) => K.fitText(ctx, l, 0, 30 + (i - (L.length - 1) / 2) * 62, w - 60, { size: 46, color: '#16264f', ow: 0, shadow: 0 })); } });
  /** an elimination wave without words (map): the countries go dark, the counter rolls */
  const waveScene = o => { const evs = [{ t: 0.15, kill: o.kill, stagger: o.stagger ?? 1.4, ...(o.sweepFrom ? { sweepFrom: o.sweepFrom, sweepDur: 1.4 } : {}) }]; const m = W.map({ events: evs, relief: false, depth: 7, outline: 2.4 }); o.kill.forEach(c => DEAD.add(c));
    return { _map: true, set: m, caps: [], dur: o.dur ?? Math.max(2.2, (o.stagger ?? 1.4) + 1.2), allowHold: Math.max(2.4, (o.stagger ?? 1.4) + 1.4), cam: o.cam ?? [{ t: 0, ...W.world() }], speakPath: false, travel: o.travel, sfx: [{ t: 0.1, kind: 'swoosh_big', gain: 0 }, { t: 0.15, kind: 'rumble', gain: -2 }, ...(o.sfx || [])],
      els: (K_, S_) => [hud(m.before - 1, { vals: (m.values || []).map(q => ({ ...q, v: q.v - 1 })), sub: o.sub ?? '—' }), ...hudBits(o), ...(o.banner ? [K.banner3d({ y: 205, size: 76, text: o.banner, at: 0.25, color: C.red })] : []), ...(o.els ? o.els(K_, S_, m) : [])] }; };
  /** an element drawn in map (world) coordinates */
  const mapFx = (draw, z = 25) => E({ x: 0, y: 0, h: 10, in: 'none', sfx: { in: false }, qa: false, z }, (ctx, t, me, st, SC) => draw(ctx, t, SC?._cam?.zoom ?? 1, SC));
  /** the big title of the episode (two lines, extruded) */
  const Title = (o = {}) => E({ hud: true, z: 88, x: o.x ?? 960, y: o.y ?? 330, h: 300, in: o.in ?? 'slam', ...o }, ctx => {
    for (const [s, y, size, col] of [['¿QUIÉN ROBÓ', -66, 100, '#ffffff'], ['DISNEYLAND?', 58, 132, '#ffd23f']]) { for (let d = 12; d > 0; d -= 2) K.text(ctx, s, d * 0.6, y + d, { size, color: K.shade('#1a3a7a', -d * 0.02), ow: 0, shadow: 0 }); K.text(ctx, s, 0, y, { size, color: col, ow: 8, shadow: 0 }); } });
  /** a person (astronomer) built on the art2 person rig with name tag + lip-sync */
  const Astronoma = (o = {}) => E({ h: 620 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o }, (ctx, t, me, st, S_) => { const tk = S_?.talkAt ? S_.talkAt(t, 'astronoma') : 0;
    A2.person(ctx, t, { kind: 'lab', look: { top: '#2a3a7a', bottom: '#1e2440' }, ...o }, tk);
    let sp = 0; if (S_?.talkAt) for (let k = 0; k < 8; k++) sp = Math.max(sp, S_.talkAt(t - k * 0.08, 'astronoma') > 0.03 ? 1 - k / 10 : 0);
    if (sp > 0.05 && o.name !== false) { ctx.save(); ctx.globalAlpha *= Math.min(1, sp * 1.6); const s = 'ASTRÓNOMA', w = K.measure(ctx, s, 30) + 34; K.slab(ctx, () => K.rr(ctx, -w / 2, -672, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2, -672, w, 44] }); K.text(ctx, s, 0, -649, { size: 30, color: C.navy, ow: 0, shadow: 0 }); ctx.restore(); } });

  Object.assign(TAILS, { L001: 0.8, L012: 0.6, L030: 0.8, L062: 0.6, L083: 0.8, L104: 0.8, L111: 0.6, L124: 1.6, L133: 1.0, L142: 0.9, L159: 0.6, L184: 0.8,
    L191: 0.8, L204: 0.6, L212: 0.6, L220: 0.6, L226: 0.6, L264: 0.6, L268: 0.6, L297: 0.6, L314: 1.0, L316: 0.8, L322: 0.6, L358: 0.8, L433: 0.6, L460: 0.6,
    L473: 1.0, L498: 1.0, L526: 0.8, L538: 0.8, L545: 0.6, L553: 0.6, L564: 0.8, L578: 0.6, L612: 0.8, L625: 0.8, L668: 0.6, L674: 1.0, L679: 1.0, L682: 0.8, L686: 0.6,
    L697: 0.8, L702: 0.8, L704: 1.6, L705: 1.6, L706: 0.6, L710: 1.0, L727: 1.2, L728: 0.8, L735: 1.0, L740: 0.8, L758: 1.0, L759: 0.8, L779: 0.6 });

  const X = { W, A, A2, M, S, P, B, S0, DEAD, E, beatScene, waveScene, summaryCard, TAILS, hud, clock, visitors, hudBits, mapScene, clueCard, setScene, gradaRuns, actsFor, exprOf, bx, caps, at, C, PER, HATS, chip, clean, mapFx, Title, Astronoma, BEANIE, robe, popBucket, mic, violin };
  const chapters = [...act1(K, X), ...act2(K, X), ...act3(K, X), ...act4(K, X), ...act5(K, X), ...act6(K, X)];

  // 3D scenes: almost static camera (≤ 5 % push). Map scenes keep the speaker path.
  const softKey = q => { if (typeof q !== 'object') return q; const z0 = q.zoom ?? 1, z = 1 + Math.min(0.05, Math.max(0, (z0 - 1) * 0.25));
    const mx = 960 * (1 - 1 / z), my = 540 * (1 - 1 / z), cl = (v, m) => Math.max(-m, Math.min(m, v));
    return { ...q, zoom: z, x: 960 + cl(((q.x ?? 960) - 960) * 0.3, mx), y: 540 + cl(((q.y ?? 540) - 540) * 0.3, my) }; };
  let nS = 0;
  for (const ch of chapters) for (const sc of ch.scenes) { if (sc._map) continue; nS++;
    if (sc._freeCam) { /* the hook keeps its own camera */ }
    else if (Array.isArray(sc.cam)) sc.cam = sc.cam.map(softKey);
    else if (sc.cam === undefined || sc.cam === 'drift') sc.cam = [{ t: 0, x: 960, y: 540, zoom: 1.0 }, { t: 'end', x: 960 + (nS % 2 ? 6 : -6), y: 538, zoom: 1.03, ease: 'sine' }];
    else if (typeof sc.cam === 'object') sc.cam = softKey(sc.cam);
    sc.autoPunch = false;
    if (typeof sc.els === 'function') { const f = sc.els; sc.els = (K_, S_) => { CUR = K_; try { return f(K_, S_); } finally { CUR = null; } }; } }
  return {
    slug: 'disneyland', hostName: 'Demi', newYear: true, pace: process.env.OB_PACE || 'tight', targetMinutes: 30, setFill: false,
    title: '¿Quién robó Disneyland?',
    speakers: SPEAKERS,
    music: { mood: 'curious', gain: -9 },
    outro: process.env.DL_NOOUTRO ? false : { caps: caps('L782', 'L786') },
    chapters,
  };
};
