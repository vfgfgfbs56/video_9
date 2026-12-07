// dlsets.mjs — the places of "¿Quién robó Disneyland?" (house style: one key light, haze, ground at y ≈ 940 where Demi stands):
//   park  (the park at night / day, seen from the parking lot; mode 'hook' = the anchor drags it off like a tablecloth,
//          mode 'return' = it slides back in; the ship on the Pacific behind it)
//   lot   (the empty ground where it stood: bare earth with the ghost of the paths, the parking lot in front)
//   oresund (the cable-stayed bridge between Denmark and Sweden)
//   tivoli (Copenhagen at night: the lake with bulbs, the oriental palace, the old wooden coaster — and the stolen park squeezed in)
//   vagon (the coaster of the eliminated: a big white track with a lift hill, a drop and a loop under a sunset sky; the train is
//          an element, see dlprops.Train)
//   feria (the "¿Real o de cartón?" stage: marquee of bulbs, red curtains, wooden boards)
//   obs   (the observatory on a hill at night: white dome, telescope, a sky full of stars)
import { drawMoon, makeStars, drawStars, volCloud, drawSun } from '../engine/sky.mjs';
import * as M3 from './m3d.mjs';
import * as MD from './models3d.mjs';
import * as D from './dl3d.mjs';
import * as H from './heist.mjs';
import * as R3 from './picsreal.mjs';
import { ptree as PT, pshrub as PS } from './sets3d.mjs';
import { createCanvas } from '@napi-rs/canvas';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sm = u => { u = clamp(u); return u * u * (3 - 2 * u); };

/** the hook timeline (seconds, scene-local) */
export const HT = { anchor0: 0.55, hit: 1.45, taut: 1.75, slide0: 1.95, slide1: 3.75, end: 4.3 };
/** the park displacement at time t (hook): metres toward the sea, plus the cloth ripple amount */
export function parkSlide(t, T = HT) { const u = clamp((t - T.slide0) / (T.slide1 - T.slide0)); return { dy: 900 * Math.pow(u, 2.2), lift: Math.sin(u * Math.PI) * 6, rip: u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0, u }; }

export function makeDLSets(K, A) {
  const { rr, circ, ell, rgba, shade, rng, TAU } = K; const S3 = K.scene3d;
  const L = (z, par, draw, extra = {}) => K.el({ x: 0, y: 0, z, par, draw, in: 'none', sfx: { in: false }, bg: true, qa: false, ...extra });
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const sky = (ctx, stops, y1 = 900) => { ctx.fillStyle = lin(ctx, 0, -400, 0, y1, stops); ctx.fillRect(-1200, -900, 4400, 2900); };
  const glow = (ctx, x, y, r, col, a) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(col, a)], [1, rgba(col, 0)]]); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); };
  const STARS = makeStars(11, 260, -600, 2500, -500, 600); const BOX = { x0: -600, y0: -500, x1: 2520, y1: 1300 }; const BOX3 = { x0: -120, y0: -80, x1: 2040, y1: 1160 };
  const SKY = { night: [[0, '#040818'], [0.5, '#121c48'], [0.82, '#2c2660'], [1, '#5a3a72']], dawn: [[0, '#2a3a78'], [0.5, '#8a7ab0'], [0.82, '#f4a47c'], [1, '#ffd6a4']],
    day: [[0, '#3f7ccc'], [0.55, '#8fb8e0'], [0.9, '#d4e2ee'], [1, '#e6ecf0']], sunset: [[0, '#2a3a8a'], [0.45, '#7a62b0'], [0.75, '#f08a8a'], [1, '#ffc890']] };
  const ENVS = { night: { ...M3.ENV.night, sky: [0.3, 0.34, 0.55], sunCol: [0.35, 0.4, 0.62], fogD: [300, 4000], fogMax: 0.55, fog: '#2a2a5a' },
    day: { ...M3.ENV.day, fogD: [300, 4200], fogMax: 0.6 }, dawn: { ...M3.ENV.dawn, fogD: [300, 4000], fogMax: 0.6 } };
  const grade = 'saturate(0.9) contrast(1.06) brightness(0.99)';
  /** render faces into the layer through an offscreen canvas with the house grade */
  function r3(ctx, cam, faces, o) { const c = ctx.canvas, tmp = createCanvas(c.width, c.height), g = tmp.getContext('2d'); g.setTransform(ctx.getTransform()); M3.render(g, cam, faces, o); o.after?.(g);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = grade; ctx.drawImage(tmp, 0, 0); ctx.restore(); }
  const skyLayer = (time, hor, o = {}) => [L(-100, 0.1, S3.cached(ctx => sky(ctx, SKY[time] ?? SKY.day, hor + 60), BOX, 1)),
    L(-98, 0.12, (ctx, t) => { if (time === 'night') { drawStars(ctx, STARS, t); if (o.moon !== false) drawMoon(ctx, o.moonX ?? 1640, 140, 46, t); }
      else { if (time === 'day') drawSun(ctx, o.sunX ?? 1600, 150, 50, t); if (time === 'dawn' || time === 'sunset') drawSun(ctx, o.sunX ?? 1450, hor - 60, 70, t);
        for (const [x, y, w, sd] of o.clouds ?? [[300, 170, 420, 1], [1150, 110, 480, 2], [1900, 200, 330, 3]]) volCloud(ctx, ((x + t * 6) % 2700) - 300, y, w, sd, 'day'); } })];

  // ================================================================ THE PARK (seen from the parking lot)
  /** o: { time, mode: 'static'|'hook'(old anchor)|'heist'|'after'|'gone'|'return', T, ship, shipGone, cam }
   *  heist = the lasso rips the castle out (crowd, rides, crater); after = the rest of the park slides away, the crowd stays;
   *  gone = the lot with the crater and the angry crowd; return = the park slides back, fireworks, the crowd cheers */
  const CRATER = H.crater(); const CRATER_PATCH = (F) => { const c = F.p.reduce((s_, p) => [s_[0] + p[0] / F.p.length, s_[1] + p[1] / F.p.length], [0, 0]); return Math.abs(c[0]) < 40 && c[1] > 150 && c[1] < 205; };
  function park(o = {}) { const time = o.time ?? 'night', N = time === 'night', mode = o.mode ?? 'static', T = { ...HT, ...(o.T ?? {}) }, HKT = { ...H.HK, ...(o.T ?? {}) };
    const heist = ['heist', 'after', 'gone', 'crater'].includes(mode); const cam = M3.camera(o.cam ?? (mode === 'crater' ? H.CRATER_CAM : heist ? H.HOOK_CAM : D.PARK_CAM)); const env = { ...ENVS[time] };
    let P = null, LT = null; const parkW = () => (P ??= D.park({ night: N, noCastle: true })), lotW = () => (LT ??= D.lot({ night: N, crater: { under: CRATER.under, solids: [] }, cars: !heist }));
    const crowd = H.makeCrowd(heist ? {} : { plaza: 70, inner: 130 }); const plazaOK = p => heist || p.y > 46;
    const shipX = o.shipX ?? -250, shipY = 760, SL = 260;
    const shipAt = t => { if (o.ship === false) return null; if (mode === 'hook') { const u = clamp((t - T.slide1 + 0.3) / 2.5); return [shipX - 200 * u * u, shipY + 300 * u]; } return [shipX, shipY]; };
    const tfOf = (dy, lift, rip) => F => ({ ...F, p: F.p.map(p => { const k = clamp((p[1] - 62) / 240); return [p[0], p[1] + dy, p[2] + lift * (1 - k) + rip * 2.2 * Math.sin(p[0] * 0.08 + p[1] * 0.05 + dy * 0.05) * (p[2] < 0.5 ? 1 : 0.3)]; }) });
    const parkFaces = (dy, lift, rip, o2 = {}) => { const W = parkW(); const tf = tfOf(dy, lift, rip); const pl = o2.hole ? W.plate.filter(F => !CRATER_PATCH(F)) : W.plate; const sol = o2.castle ? [...W.solids, ...W.castle] : W.solids;
      return { solids: dy || lift ? sol.map(tf) : sol, plate: dy || lift ? pl.map(tf) : pl, tf }; };
    const staticPark = mode === 'static';
    const castleOnDeck = () => { const X = H.castleXf(99, H.HK); return [...H.xfFaces(parkW().castle, X), ...H.xfFaces(H.rootBall(), X)]; };
    // ---- the living park, one frame: rides + riders + crowd (+ the castle when it is home)
    const living = (t, dy, o2) => { const R = H.rides(t, N); const tf = dy ? tfOf(dy, 0, 0) : null; const mv = a => (tf ? a.map(tf) : a);
      const riders = H.riderSprites(R.R.map(r_ => [r_[0], r_[1] + dy, ...r_.slice(2)]), t, { night: N, panic: o2.panic });
      const people = H.crowdSprites(crowd.filter(plazaOK), t, o2.T ?? { calm: true }, { dy, night: N });
      return { F: [...mv(R.F), ...riders, ...people], G: R.G.map(g => [g[0], g[1] + dy, ...g.slice(2)]), L: R.L.map(l => ({ ...l, p: [l.p[0], l.p[1] + dy, l.p[2]] })) }; };
    const glowAll = (ctx, G, dy, a = 1) => { for (const [x, y, z, r, c, al] of parkW().glows) M3.glowAt(ctx, cam, [x, y + dy, z], r, c, al * a); for (const [x, y, z, r, c, al] of G) M3.glowAt(ctx, cam, [x, y, z], r, c, al * a); };
    const ship = () => (o.ship === false ? [] : H.bigShip());
    const layers = [...skyLayer(time, 560, { moonX: 1500, clouds: [[260, 150, 460, 1], [1500, 110, 480, 2], [2100, 190, 320, 3]] }),
      L(-80, 1, S3.cached(ctx => { const W = lotW(); env.lights = N ? parkW().lights : [];
        const extra = staticPark && o.ship !== false ? D.ship(shipX, shipY, { len: SL }) : (mode === 'gone' || mode === 'after') ? [...ship(), ...castleOnDeck()] : [];
        r3(ctx, cam, [...W.solids, ...extra], { env, ground: W.ground, shadowBlur: 1.5 });
        if (staticPark) { const p = parkW(), lv = living(0, 0, { T: { calm: true } }); env.lights = [...p.lights, ...lv.L]; r3(ctx, cam, [...p.solids, ...p.castle, ...lv.F], { env, ground: p.plate, shadowBlur: 1.5, after: g => glowAll(g, lv.G, 0) }); } }, BOX3, 2)),
    ];
    if (mode === 'hook') layers.push(L(-74, 1, (ctx, t) => {   // the old anchor version (kept for reference)
      const sp = parkSlide(t, T); const s = shipAt(t); env.lights = N ? parkW().lights.map(L_ => ({ ...L_, p: [L_.p[0], L_.p[1] + sp.dy, L_.p[2]] })) : [];
      const faces = []; if (s) faces.push(...D.ship(s[0], s[1], { len: SL })); if (sp.dy < 3000) { const pf = parkFaces(sp.dy, sp.lift, sp.rip, { castle: true }); faces.push(...pf.solids); M3.render(ctx, cam, faces, { env, ground: pf.plate, shadowBlur: 0 }); } }));
    if (mode === 'heist') layers.push(L(-74, 1, (ctx, t) => { const T2 = HKT; const ripped = t >= T2.rip; const X = H.castleXf(t, T2);
      const pf = parkFaces(0, 0, 0); const lv = living(t, 0, { T: { notice: T2.land, shock: T2.rip + 0.15, anger: T2.fly1 - 0.3 }, panic: t > T2.rip + 0.3 });
      const cr = ripped ? (t < T2.rip + 0.3 ? H.crater({ k: 0.75 + 0.25 * sm((t - T2.rip) / 0.3) }) : CRATER) : null; if (cr) { pf.plate = [...pf.plate, ...cr.under]; pf.solids = [...pf.solids, ...cr.solids]; }
      const castleF = H.xfFaces(parkW().castle, X), root = X.lift > 0 ? H.xfFaces(H.rootBall(), X) : []; const las = H.lasso(t, T2);
      env.lights = N ? [...parkW().lights.filter(l => !ripped || l.p[1] < 150), ...lv.L] : [];
      M3.render(ctx, cam, [...ship(), ...pf.solids, ...lv.F, ...castleF, ...root, ...las.F], { env, ground: pf.plate, shadowBlur: 0 });
      glowAll(ctx, lv.G, 0); if (!ripped) M3.glowAt(ctx, cam, [0, 165.8, 2.2], 6, '#ffd890', 0.5);
      H.fireworks(ctx, cam, t, H.BURSTS.filter(b => b.t < T2.tug));
      if (t > T2.tug && !ripped) H.cracks(ctx, cam, (t - T2.tug) / (T2.rip - T2.tug));
      H.dust(ctx, cam, [0, 172, 2], T2.rip, t, { n: 30, life: 3.6 }); H.debris(ctx, cam, H.xfPoint([0, 175, -6], X), T2.rip + 0.2, t, { n: 46 });
      if (ripped) { H.spray(ctx, cam, CRATER.pipeEnd, T2.rip + 0.4, t); H.sparks(ctx, cam, [14, 168, -0.5], t); }
      if (t > T2.fly1 - 0.1) H.dust(ctx, cam, [H.SHIP.x + 50, H.SHIP.y, H.deckZ()], T2.fly1, t, { n: 14, life: 2, col: '#c8d0e0', seed: 9 }); }));
    if (mode === 'after') layers.push(L(-74, 1, (ctx, t) => { const s0 = o.slide0 ?? 0.3, s1 = o.slide1 ?? 1.9; const u = clamp((t - s0) / (s1 - s0)); const dy = 900 * Math.pow(u, 2.2), rip = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
      const pf = parkFaces(dy, Math.sin(u * Math.PI) * 6, rip); pf.plate = [...pf.plate, ...CRATER.under]; const lv = living(t + 7, dy, { T: { notice: -9, shock: -9, anger: -9 }, panic: true });
      env.lights = N && dy < 600 ? [...parkW().lights.map(l => ({ ...l, p: [l.p[0], l.p[1] + dy, l.p[2]] })), ...lv.L] : [];
      M3.render(ctx, cam, [...(dy < 2000 ? pf.solids : []), ...lv.F], { env, ground: dy < 2000 ? pf.plate : [], shadowBlur: 0 }); if (dy < 900) glowAll(ctx, lv.G, dy, 1 - clamp(dy / 900));
      H.spray(ctx, cam, CRATER.pipeEnd, -1, t); H.sparks(ctx, cam, [14, 168, -0.5], t); if (u > 0 && u < 1) H.dust(ctx, cam, [0, 150, 1], s0, t, { n: 18, life: 2.0, seed: 3 }); }));
    if (mode === 'crater') { const rim = H.rimCrowd(); layers.push(L(-74, 1, (ctx, t) => { const pf = parkFaces(0, 0, 0); const lv = living(t + 6, 0, { T: { calm: true } });
      const people = H.crowdSprites(rim, t + 4, { notice: 0, shock: 0.2, anger: 1.2 }, { night: N });
      env.lights = N ? [...parkW().lights, { p: [0, 168, 9], col: [1, 0.82, 0.6], I: 0.55, r: 26 }, { p: [24, 198, 8], col: [0.6, 0.7, 1], I: 0.45, r: 24 }] : [];
      M3.render(ctx, cam, [...pf.solids, ...CRATER.solids, ...lv.F.filter(F => !F.sprite), ...people], { env, ground: [...pf.plate, ...CRATER.under], shadowBlur: 0 });
      glowAll(ctx, lv.G, 0); H.spray(ctx, cam, CRATER.pipeEnd, -1, t); H.sparks(ctx, cam, [14, 168, -0.5], t); H.dust(ctx, cam, [0, 178, -4], -0.9, t, { n: 12, life: 3.4, seed: 5, col: '#6a5a48' });
      H.steam?.(ctx, cam, t); })); }
    if (mode === 'gone') layers.push(L(-74, 1, (ctx, t) => { const people = H.crowdSprites(crowd.filter(p => p.zone === 'plaza'), t + 9, { notice: 0, shock: 0, anger: 0 }, { night: N });
      env.lights = []; M3.render(ctx, cam, people, { env, shadows: false }); H.spray(ctx, cam, CRATER.pipeEnd, -1, t); H.sparks(ctx, cam, [14, 168, -0.5], t); }));
    if (mode === 'return') layers.push(L(-74, 1, (ctx, t) => { const u = clamp((t - (o.back0 ?? 0.3)) / (o.backDur ?? 1.6)); const e = 1 - Math.pow(1 - u, 2.4); const dy = 900 * (1 - e), lift = Math.sin(u * Math.PI) * 5, rip = Math.sin(u * Math.PI) * (1 - u);
      const pf = parkFaces(dy, lift, rip, { castle: true }); const landed = (o.back0 ?? 0.3) + (o.backDur ?? 1.6); const lv = living(t, dy, { T: t > landed ? { cheer: true, cheer0: landed } : { notice: -9, shock: 99 } });
      env.lights = N ? [...parkW().lights.map(l => ({ ...l, p: [l.p[0], l.p[1] + dy, l.p[2]] })), ...lv.L] : [];
      M3.render(ctx, cam, [...D.ship(shipX, shipY, { len: SL }), ...pf.solids, ...lv.F], { env, ground: pf.plate, shadowBlur: 0 }); glowAll(ctx, lv.G, dy, 1 - clamp(dy / 900));
      H.fireworks(ctx, cam, t - landed, H.BURSTS.map(b => ({ ...b, t: b.t + 0.35 }))); }));
    if (N) layers.push(L(-20, 1, (ctx, t) => S3.dust(ctx, t, 16, '#ffd8b0', 4, [0, 200, 1920, 800])));
    return { ambience: N ? 'night' : 'city', vignette: N ? 0.3 : 0.14, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.22 }), layers, _cam: cam, _ship: t => shipAt(t), _shipLen: SL };
  }
  park.cam = () => M3.camera(D.PARK_CAM);

  // ================================================================ THE EMPTY LOT (crime scene)
  function lot(o = {}) { const time = o.time ?? 'dawn'; const cam = M3.camera(D.LOT_CAM); const env = { ...ENVS[time === 'night' ? 'night' : time === 'day' ? 'day' : 'dawn'] };
    let W = null; const w = () => (W ??= D.lot({ night: time === 'night', tape: o.tape !== false, crater: { under: CRATER.under, solids: [] } }));
    return { ambience: time === 'night' ? 'night' : 'wind', vignette: 0.18, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: time === 'dawn' ? 0.6 : -0.5, shy: 0.22 }), layers: [
      ...skyLayer(time, 520, { sunX: 1500, moonX: 1500 }),
      L(-80, 1, S3.cached(ctx => { r3(ctx, cam, w().solids, { env, ground: w().ground, shadowBlur: 1.5 }); S3.haze(ctx, 380, 560, time === 'dawn' ? '#f0b8a0' : '#dbe6f2', 0.25); }, BOX3, 2)),
    ] };
  }

  // ================================================================ generic real-3D world (one cached render + optional live layer)
  function world3d(spec) { let W = null; const w = () => (W ??= spec.build()); const cam = M3.camera(spec.cam);
    const env = { ...M3.ENV[spec.env ?? 'day'], ...(spec.envOver ?? {}) };
    return { ambience: spec.ambience ?? 'city', vignette: spec.vignette ?? 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf(spec.sun ?? { shx: -0.55, shy: 0.24 }), layers: [
      L(-100, 0.1, S3.cached(ctx => { sky(ctx, spec.sky, spec.cam.cy + 80); for (const [x, y, ww, sd, st] of spec.clouds ?? []) volCloud(ctx, x, y, ww, sd, st ?? 'day'); spec.skyExtra?.(ctx); }, BOX, 1)),
      spec.stars ? L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS, t); if (spec.moon) drawMoon(ctx, spec.moon[0], spec.moon[1], 40, t); }) : null,
      L(-80, 1, S3.cached(ctx => { env.lights = w().lights ?? []; r3(ctx, cam, w().solids, { env, ground: w().ground, shadowBlur: 1.5, after: g => spec.after?.(g, cam, w()) }); }, BOX3, 2)),
      spec.dyn ? L(-70, 1, (ctx, t) => spec.dyn(ctx, t, cam, w())) : null,
      spec.dust ? L(-20, 1, (ctx, t) => S3.dust(ctx, t, ...spec.dust)) : null,
    ].filter(Boolean), _cam: cam };
  }
  const CLOUDS = [[260, 150, 520, 1], [900, 90, 360, 2], [1500, 200, 600, 3], [1880, 70, 300, 4], [620, 330, 300, 5], [1250, 380, 260, 0]];
  function oresund(o = {}) { return world3d({ cam: D.ORESUND_CAM, sky: SKY.day, env: 'day', build: () => D.oresund(), ambience: 'wind', vignette: 0.2, sun: { shx: -0.5, shy: 0.24 },
    clouds: CLOUDS.map(c => [...c, 'day']), envOver: { fogD: [900, 9000], fogMax: 0.55 },
    after: (ctx, cam) => { for (const [txt, P] of [['DINAMARCA', [-1300, 2400, 40]], ['SUECIA', [1700, 2400, 40]]]) { const S = cam.proj(P); if (o.labels === false) continue; ctx.save(); ctx.translate(S[0], S[1] - 40); K.slab(ctx, () => rr(ctx, -150, -30, 300, 60, 30), '#ffffff', { depth: 5, side: '#16264f', box: [-150, -30, 300, 60] }); K.text(ctx, txt, 0, 2, { size: 34, color: '#16264f', ow: 0, shadow: 0 }); ctx.restore(); } },
    dyn: (ctx, t, cam) => { const k = (t * 0.06) % 1; for (let i = 0; i < 5; i++) { const x = -2500 + ((k + i / 5) % 1) * 4400; const S = cam.proj([x, 52, 34]); ctx.fillStyle = ['#c83a3a', '#2a5a9a', '#e8e8e8', '#3a3a3a', '#d8b02a'][i]; rr(ctx, S[0] - 9, S[1] - 6, 18, 8, 3); ctx.fill(); } } }); }

  // ================================================================ TIVOLI, COPENHAGEN AT NIGHT (+ the stolen park squeezed in)
  function tivoliWorld(withPark) { const G = [], S = [], r = rng(8);
    G.push(D.plane(-3000, -200, 3000, 6000, 0, '#34343c', { tex: 'paving', texSize: 1.2, gloss: 0.7, sky: 0.25 }));
    G.push(D.plane(-70, 40, 40, 90, 0.04, '#1a2a48', { sky: 0.7, gloss: 1, tex: 'water', texSize: 3 }));   // the lake
    // the oriental palace (Nimb): white walls, onion domes, minarets
    const px = -10, py = 120; S.push(...M3.cbox(px, py, 0, 46, 14, 14, '#9a7e66', { tex: 'plaster', texSize: 2 }));
    for (let i = -20; i <= 20; i += 5) for (const z of [3, 9]) if (Math.abs(i) > 4 || z > 5) S.push(...M3.box(px + i - 0.7, py - 7.1, z, px + i + 0.7, py - 7.0, z + 2.2, '#e8a860', { emit: 0.55, noShadow: true }));
    S.push(...M3.box(px - 4, py - 7.15, 0, px + 4, py - 7.0, 6, '#3a2a20'));
    for (const dx of [-20, -10, 0, 10, 20]) { const big = dx === 0; S.push(...M3.cyl([px + dx, py, 14], [px + dx, py, big ? 20 : 17], big ? 3.4 : 1.6, 14, '#c8b8a0'), ...M3.lathe(px + dx, py, big ? 20 : 17, [[big ? 3.8 : 1.9, 0], [big ? 4.4 : 2.2, big ? 2.5 : 1.3], [big ? 2.4 : 1.2, big ? 5 : 2.6], [0, big ? 8 : 4]], 14, '#d8a040', { gloss: 0.7 })); }
    for (const dx of [-24, 24]) S.push(...M3.cyl([px + dx, py, 0], [px + dx, py, 26], 0.9, 10, '#f2ece0'), ...M3.lathe(px + dx, py, 26, [[1.2, 0], [0, 3.5]], 10, '#d8a040', { gloss: 0.7 }));
    const outline = []; const edge = (a, b, n) => { for (let i = 0; i <= n; i++) outline.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)]); };
    edge([px - 23, py - 7.25, 14], [px + 23, py - 7.25, 14], 70); edge([px - 23, py - 7.25, 0.3], [px - 23, py - 7.25, 14], 18); edge([px + 23, py - 7.25, 0.3], [px + 23, py - 7.25, 14], 18);
    for (let i = -20; i <= 20; i += 5) { if (Math.abs(i) <= 4) continue; for (const z of [3, 9]) for (let k = 0; k <= 8; k += 2) { const a = Math.PI * k / 8; outline.push([px + i + Math.cos(a) * 1.1, py - 7.3, z + 2.2 + Math.sin(a) * 1.1]); } }
    for (const dx of [-20, -10, 0, 10, 20]) { const big = dx === 0, R0 = big ? 4.4 : 2.2, zz = big ? 20 : 17; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; outline.push([px + dx + Math.cos(a) * R0, py + Math.sin(a) * R0 - 0.2, zz + (big ? 2.5 : 1.3)]); } }
    for (const dx of [-24, 24]) for (let z = 1; z < 26; z += 1.6) outline.push([px + dx, py - 1, z]);
    // the Chinese pagoda (Tivoli's tower) on the right, red with green roofs and bulbs on the eaves
    const gx = 34, gy = 150; for (let k = 0; k < 5; k++) { const w = 9 - k * 1.4, z0 = k * 4.2; S.push(...M3.cbox(gx, gy, z0, w * 0.7, w * 0.7, 3.2, '#b8282e', { tex: 'plaster', texSize: 1.5 }), ...M3.frustum(gx, gy, z0 + 3.2, z0 + 4.2, w * 1.25, w * 1.25, w * 0.55, w * 0.55, '#2e7a5a', { gloss: 0.5 }));
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; outline.push([gx + Math.cos(a) * w * 0.62, gy + Math.sin(a) * w * 0.62, z0 + 3.2]); } }
    S.push(...M3.cyl([gx, gy, 21], [gx, gy, 25], 0.15, 6, '#e8c050', { gloss: 1 }));
    // strings of paper lanterns between poles along the front promenade
    const lanterns = []; for (let k = 0; k < 3; k++) { const y = 28 + k * 9; for (const [xa, xb] of [[-60, -20], [-20, 20], [20, 60]]) { S.push(...M3.cyl([xa, y, 0], [xa, y, 6.2], 0.1, 6, '#2a2a2e')); for (let i = 1; i < 9; i++) { const u = i / 9; lanterns.push([lerp(xa, xb, u), y, 6 - Math.sin(u * Math.PI) * 1.6, (i + k) % 3]); } } }
    for (const [x, y, z, c] of lanterns) S.push(...M3.ellipsoid([x, y, z], [0.32, 0.32, 0.42], 8, 5, ['#ff5a3a', '#ffb03a', '#ff3a6a'][c], { emit: 1.2, noShadow: true }));
    // the old wooden coaster with the mountain (Rutschebanen) on the right
    for (let i = 0; i < 26; i++) { const x = 40 + i * 2.4, z = 6 + 10 * Math.sin(i / 26 * Math.PI) + 3 * Math.sin(i * 0.7); S.push(...M3.cyl([x, 100, 0], [x, 100, z], 0.25, 6, '#7a5a3a', { caps: false }), ...MD.beam([x, 100, z], [x + 2.4, 100, 6 + 10 * Math.sin((i + 1) / 26 * Math.PI) + 3 * Math.sin((i + 1) * 0.7)], 0.8, 0.4, '#8a6a44')); }
    S.push(...D.matterhorn(66, 118, { h: 22, r: 14, seed: 9, track: false }).map(F => ({ ...F, c: F.c[0] > 200 ? M3.hex('#c8c0b0') : F.c })));
    // a ferris wheel at the back left
    { const cx = -62, cy = 150, cz = 24, R = 18; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; S.push(...MD.beam([cx + Math.cos(a) * R, cy, cz + Math.sin(a) * R], [cx + Math.cos(b) * R, cy, cz + Math.sin(b) * R], 0.4, 0.4, '#e8e8f0'));
      if (i % 2 === 0) S.push(...MD.beam([cx, cy, cz], [cx + Math.cos(a) * R, cy, cz + Math.sin(a) * R], 0.15, 0.15, '#c8c8d0')); } S.push(...MD.beam([cx - 8, cy, 0], [cx, cy, cz], 0.6, 0.6, '#c8c8d0'), ...MD.beam([cx + 8, cy, 0], [cx, cy, cz], 0.6, 0.6, '#c8c8d0')); }
    // Copenhagen around: old façades and green copper spires
    for (let i = 0; i < 16; i++) { const x = -160 + i * 20; if (x > -90 && x < 90) continue; S.push(...MD.building(x, 60 + (i % 3) * 8, x + 18, 80 + (i % 3) * 8, 14 + r() * 10, { seed: 300 + i, night: true })); }
    S.push(...M3.cbox(-120, 210, 0, 10, 10, 30, '#7a5a4a'), ...M3.pyramid(-120, 210, 30, 10, 10, 24, '#4a9a8a', { gloss: 0.4 }));
    if (withPark) S.push(...M3.scale(D.castle(0, 0, { night: true }), 0.9, [0, 0, 0]).map(F => ({ ...F, p: F.p.map(p => [p[0] + 112, p[1] + 175, p[2]]) })), ...D.matterhorn(150, 230, { seed: 4, h: 40, r: 18 }));
    // strings of bulbs over the lake and along the paths
    const bulbs = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 40; i++) { const u = i / 40; const x = lerp(-95, 95, u), y = 40 + k * 18, z = 7 - Math.sin(u * Math.PI) * 2.2 + k * 0.6; bulbs.push([x, y, z, (i + k) % 4]); }
    for (const [x, y, z, c] of bulbs) S.push(...M3.sphere([x, y, z], 0.16, ['#ffe6a0', '#ff9ab0', '#a0d0ff', '#fff4d0'][c], { emit: 1.4, noShadow: true }, 5));
    for (const [x, y, z] of outline) S.push(...M3.sphere([x, y, z], 0.13, '#fff0c0', { emit: 1.5, noShadow: true }, 4));
    // a bench in the foreground, lamps
    S.push(...M3.box(-6, 14, 0.45, 6, 15, 0.55, '#6a4a30'), ...M3.box(-6, 14.9, 0.55, 6, 15.1, 1.2, '#6a4a30'), ...M3.box(-5.6, 14.1, 0, -5.3, 14.9, 0.45, '#2a2a2a'), ...M3.box(5.3, 14.1, 0, 5.6, 14.9, 0.45, '#2a2a2a'));
    for (const x of [-30, 30]) S.push(...D.lamp(x, 22, true, 4.5));
    const lights = [{ p: [0, 60, 6], col: [1.0, 0.82, 0.6], I: 1.0, r: 50 }, { p: [px, py - 10, 10], col: [1, 0.85, 0.6], I: 0.8, r: 30 }];
    lights.push({ p: [0, 30, 5], col: [1, 0.6, 0.4], I: 0.6, r: 25 });
    return { ground: G, solids: S, lights, bulbs, outline, lanterns }; }
  const TIVOLI_CAM = { pos: [0, -38, 9], pitch: -0.02, f: 1500, cx: 960, cy: 560 };
  function tivoli(o = {}) { return world3d({ cam: TIVOLI_CAM, sky: SKY.night, env: 'night', envOver: ENVS.night, build: () => tivoliWorld(o.park !== false), ambience: 'night', vignette: 0.3, stars: true, moon: [1650, 120], sun: { shx: 0.3, shy: 0.25 },
    after: (ctx, cam, W) => { for (const [x, y, z, c] of W.bulbs) { M3.glowAt(ctx, cam, [x, y, z], 1.3, ['#ffd890', '#ff8ab0', '#90c0ff', '#fff0c0'][c], 0.35); if (y > 40 && y < 90 && x > -70 && x < 40) M3.glowAt(ctx, cam, [x, y, -z], 1.0, ['#ffd890', '#ff8ab0', '#90c0ff', '#fff0c0'][c], 0.14); }
      for (let i = 0; i < W.outline.length; i += 3) M3.glowAt(ctx, cam, W.outline[i], 0.8, '#ffc870', 0.16); for (const [x, y, z, c] of W.lanterns) M3.glowAt(ctx, cam, [x, y, z], 2.2, ['#ff6a3a', '#ffb03a', '#ff4a7a'][c], 0.3);
      M3.glowAt(ctx, cam, [-10, 112, 10], 34, '#ffb060', 0.04); if (o.park !== false) M3.glowAt(ctx, cam, [112, 170, 14], 26, '#9ab4ff', 0.2);
      const S = cam.proj([-10, 112.6, 7.2]); ctx.save(); ctx.translate(S[0], S[1]); ctx.shadowColor = 'rgba(255,200,110,0.95)'; ctx.shadowBlur = 22; K.text(ctx, 'TIVOLI', 0, 0, { size: 40, color: '#ffb02a', ow: 0, shadow: 0 }); ctx.shadowBlur = 0; K.text(ctx, 'TIVOLI', 0, 0, { size: 40, color: '#ffd04a', ow: 0, shadow: 0 }); ctx.restore(); },
    dyn: (ctx, t, cam, W) => { const r = rng(4); for (let i = 0; i < W.bulbs.length; i += 7) { if ((Math.floor(t * 3 + r() * 10) % 5)) continue; const [x, y, z] = W.bulbs[i]; M3.glowAt(ctx, cam, [x, y, z], 2.2, '#fff4c8', 0.35); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * 0.12; M3.glowAt(ctx, cam, [-62 + Math.cos(a) * 18, 149, 24 + Math.sin(a) * 18], 1.6, i % 2 ? '#ff8ac0' : '#ffe0a0', 0.6); }
      TIVCROWD ??= H.makeCrowd({ plaza: 70, inner: 0, y0: 44, y1: 100, seed: 9 }).map(p => ({ ...p, walk: p.seed % 3 !== 0, facing: p.seed % 3 ? 0 : p.facing }));
      M3.render(ctx, cam, H.crowdSprites(TIVCROWD, t, { calm: true }, { night: true }), { env: { ...M3.ENV.night, sky: [0.3, 0.34, 0.55] }, shadows: false });
      const T6 = t % 9; H.fireworks(ctx, cam, T6, [{ t: 1.0, P: [-40, 300, 60], col: '#ffd23f', seed: 2, R: 22 }, { t: 1.6, P: [20, 320, 72], col: '#ff5a8a', seed: 4, R: 24 }, { t: 5.5, P: [-5, 310, 66], col: '#7ad0ff', seed: 6, R: 24 }]); } }); }
  let TIVCROWD = null;

  // ================================================================ THE COASTER OF THE ELIMINATED (2D track in screen space)
  // path in screen px: lift hill from the left, a drop, a vertical loop on the right, out to the right edge
  const VPATH = (() => { const P = []; const push = (x, y) => P.push([x, y]);
    for (let i = 0; i <= 30; i++) { const u = i / 30; push(lerp(-260, 560, u), lerp(860, 300, sm(u * 1.1 - 0.05))); }   // lift hill
    for (let i = 1; i <= 12; i++) { const u = i / 12; push(560 + 60 * Math.sin(u * Math.PI / 2), 300 - 40 * Math.sin(u * Math.PI)); }   // crest
    for (let i = 1; i <= 24; i++) { const u = i / 24; push(lerp(620, 1060, u), lerp(300, 860, Math.sin(u * Math.PI / 2) ** 1.6)); }   // the drop
    const lc = [1300, 620], R = 230; for (let i = 0; i <= 60; i++) { const a = Math.PI / 2 - i / 60 * TAU; push(lc[0] + Math.cos(a) * R - 180 * (1 - i / 60) + 40 * (i / 60), lc[1] + Math.sin(a) * R + 10); }   // loop
    for (let i = 1; i <= 20; i++) { const u = i / 20; push(lerp(1380, 2300, u), 860 - 30 * Math.sin(u * Math.PI)); }
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, S, len: S[S.length - 1] }; })();
  /** point + angle on the coaster path at arc fraction u (0..1, wraps) */
  function vAt(u) { const { P, S, len } = VPATH; let s = ((u % 1) + 1) % 1 * len; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
    const a = P[i - 1], b = P[i]; return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
  function vagon(o = {}) { const floor = 960;
    return { ambience: 'wind', vignette: 0.2, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.5, shy: 0.2 }), layers: [
      ...skyLayer('sunset', 700, { sunX: 1520, clouds: [[200, 140, 480, 1], [900, 80, 380, 2], [1650, 190, 520, 3], [2200, 120, 300, 4]] }),
      L(-90, 0.3, S3.cached(ctx => {   // far hills and a fairground skyline (ferris wheel, tents) in haze
        ctx.fillStyle = '#9a7aa8'; ctx.beginPath(); ctx.moveTo(-600, 900); for (let x = -600; x <= 2600; x += 60) ctx.lineTo(x, 700 + Math.sin(x * 0.004) * 40 + Math.sin(x * 0.013) * 14); ctx.lineTo(2600, 900); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#6a4a7a'; ctx.lineWidth = 4; circ(ctx, 300, 560, 130); ctx.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ctx.beginPath(); ctx.moveTo(300, 560); ctx.lineTo(300 + Math.cos(a) * 130, 560 + Math.sin(a) * 130); ctx.stroke(); }
        ctx.fillStyle = '#6a4a7a'; for (const x of [1700, 1800, 1890]) { ctx.beginPath(); ctx.moveTo(x - 50, 720); ctx.lineTo(x, 640); ctx.lineTo(x + 50, 720); ctx.fill(); } ctx.restore();
        S3.haze(ctx, 560, 760, '#f0b0a0', 0.35); }, BOX, 1.5)),
      L(-80, 0.6, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, 760, 0, 1300, [[0, '#6a8a4a'], [0.4, '#4a6a34'], [1, '#2a4020']]); ctx.beginPath(); ctx.moveTo(-600, 1300); ctx.lineTo(-600, 790); for (let x = -600; x <= 2600; x += 80) ctx.lineTo(x, 780 + Math.sin(x * 0.005) * 14); ctx.lineTo(2600, 1300); ctx.fill();
        S3.grass(ctx, -200, 2200, 960, { density: 0.4, h: 18 }); }, BOX, 1.5)),
      // the track: white tubular rails, cross ties, red supports down to the ground
      L(-70, 1, S3.cached(ctx => { const { P } = VPATH; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < P.length; i += 3) { const [x, y] = P[i]; if (y > floor - 30 || x < -100 || x > 2020) continue; const inLoop = i > 66 && i < 128; if (inLoop && y < 600) continue;
          ctx.fillStyle = lin(ctx, x - 9, 0, x + 9, 0, [[0, '#8a2a2a'], [0.5, '#e85a4a'], [1, '#7a2020']]); ctx.fillRect(x - 8, y + 12, 16, floor - y - 12); ctx.save(); ctx.filter = 'blur(4px)'; ell(ctx, x + 10, floor + 4, 22, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore(); }
        const rail = (dy, w, col) => { ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
        rail(10, 26, 'rgba(0,0,0,.25)'); rail(0, 20, '#9aa6b8'); rail(-2, 14, '#ffffff'); rail(-5, 5, 'rgba(255,255,255,.9)');
        for (let i = 0; i < P.length - 1; i += 2) { const [x, y] = P[i], [x2, y2] = P[i + 1]; const a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14); ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); ctx.lineWidth = 5; ctx.strokeStyle = '#6a7486'; ctx.stroke(); }
        // the sign
        ctx.save(); ctx.translate(o.signX ?? 960, o.signY ?? 110); ctx.rotate(-0.03); K.slab(ctx, () => rr(ctx, -400, -52, 800, 104, 24), '#ffd23f', { depth: 10, side: '#b8860b', box: [-400, -52, 800, 104] });
        K.text(ctx, 'EL VAGÓN DE LOS ELIMINADOS', 0, 4, { size: 44, color: '#5a0a14', ow: 0, shadow: 0 }); ctx.restore(); }, { x0: -300, y0: -100, x1: 2220, y1: 1180 }, 1.5)),
    ] };
  }

  // ================================================================ THE FAIR STAGE ("¿Real o de cartón?")
  function feria(o = {}) { const floor = 900;
    return { ambience: 'room', vignette: 0.32, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.3 }), layers: [
      L(-100, 0.15, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, -300, 0, floor, [[0, '#12061a'], [1, '#2a0e2a']]); ctx.fillRect(-600, -400, 3200, floor + 400);
        // red velvet curtains with folds
        for (let x = -600; x < 2600; x += 60) { ctx.fillStyle = lin(ctx, x, 0, x + 60, 0, [[0, '#4a0812'], [0.45, '#b81c2c'], [0.55, '#d8303c'], [1, '#4a0812']]); ctx.fillRect(x, -400, 60, floor + 400); }
        ctx.fillStyle = lin(ctx, 0, -100, 0, 120, [[0, '#3a0610'], [1, '#8a1420']]); ctx.beginPath(); ctx.moveTo(-600, -400); ctx.lineTo(2600, -400); ctx.lineTo(2600, 60); for (let x = 2600; x >= -600; x -= 120) ctx.quadraticCurveTo(x - 60, 140, x - 120, 60); ctx.fill();
        // the boards
        ctx.fillStyle = lin(ctx, 0, floor, 0, 1300, [[0, '#a8743a'], [1, '#5a3a1a']]); ctx.fillRect(-600, floor, 3200, 500); for (let k = 0; k < 8; k++) { ctx.fillStyle = 'rgba(40,20,0,.25)'; ctx.fillRect(-600, floor + 8 + k * k * 6, 3200, 2); }
        ctx.fillStyle = '#e8b84a'; ctx.fillRect(-600, floor - 6, 3200, 8); }, BOX, 1.5)),
      // the marquee arch of bulbs (chase lights)
      L(-60, 1, (ctx, t) => { const n = 34, out = o.lightsOut ?? null; for (let i = 0; i < n; i++) { const u = i / (n - 1); const x = lerp(170, 1750, u), y = 120 + Math.pow((u - 0.5) * 2, 2) * 80; const on = out ? (t < out.t + (n - i) * (out.step ?? 0.06)) : true;
          const blink = ((i + Math.floor(t * 6)) % 3) ? 1 : 0.55; circ(ctx, x, y, 13); ctx.fillStyle = on ? '#fff2c0' : '#5a4a3a'; ctx.fill(); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.stroke(); if (on) glow(ctx, x, y, 60, '#ffd890', 0.4 * blink); }
        for (const x of [170, 1750]) { for (let k = 0; k < 11; k++) { const y = 200 + k * 64; const on = out ? t < out.t + (x < 900 ? 0 : 0.2) + k * 0.02 : true; circ(ctx, x, y, 11); ctx.fillStyle = on ? '#fff2c0' : '#5a4a3a'; ctx.fill(); if (on) glow(ctx, x, y, 46, '#ffd890', 0.3); } } }),
      L(-50, 1, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, a] of [[560, 0.18], [1360, 0.18]]) { ctx.fillStyle = lin(ctx, x, -50, x, 950, [[0, 'rgba(255,240,200,.30)'], [1, 'rgba(255,240,200,0)']]); ctx.beginPath(); ctx.moveTo(x - 40, -50); ctx.lineTo(x + 40, -50); ctx.lineTo(x + 320, floor + 40); ctx.lineTo(x - 320, floor + 40); ctx.fill(); } ctx.restore(); }),
    ] };
  }

  // ================================================================ THE OBSERVATORY (night hill, white dome)
  // the observatory on a hill at night (real 3D): silver dome with the slit open and the telescope inside, the white drum,
  // a lit door and annex, lamps along the path, pines, the town's lights far below, the Milky Way
  const OBS_CAM = { pos: [0, -34, 3.2], pitch: 0.07, f: 1400, cx: 960, cy: 600 };
  function obsWorld() { const S = [], G = [], r = rng(12); const DX = 21, DY = 62;
    const hill = (x, y) => { const d = Math.hypot((x - DX) / 60, (y - DY) / 40); return Math.max(0, 9 * Math.exp(-d * d * 1.6)) + 1.2 * R3.fbm(x * 0.05, y * 0.05, 3) - 0.4 + Math.max(0, (y - 40) * 0.02); };
    G.push(...R3.terrain(-140, 160, -70, 200, 70, 60, hill, (c, n) => [R3.fbm(c[0] * 0.08, c[1] * 0.08, 2) > 0.55 ? '#2c3a30' : '#24322a', { tex: 'grass', texSize: 4, amb: 0.9 }]));
    const z0 = hill(DX, DY) - 0.3;
    S.push(...M3.cyl([DX, DY, z0], [DX, DY, z0 + 6.5], 7, 32, '#e8e6e0', { tex: 'plaster', texSize: 2.5, grad: [0.8, 1.04] }), ...M3.cyl([DX, DY, z0 + 6.5], [DX, DY, z0 + 7.0], 7.4, 32, '#c8ccd4', { gloss: 0.6 }));
    const dome = M3.lathe(DX, DY, z0 + 7.0, [...Array(12)].map((_, i) => { const a = i / 11 * Math.PI / 2; return [7.2 * Math.cos(a), 7.2 * Math.sin(a)]; }), 40, '#dfe4ee', { gloss: 0.9, sky: 0.25 });
    S.push(...dome.filter(F => { const c = F.p.reduce((s_, p) => s_ + p[0], 0) / F.p.length - DX; const yy = F.p.reduce((s_, p) => s_ + p[1], 0) / F.p.length - DY; return !(Math.abs(c) < 1.3 && yy < 0); }));
    for (let i = 0; i < 11; i++) { const a0 = i / 11 * Math.PI / 2, a1 = (i + 1) / 11 * Math.PI / 2; const P = (a, s_) => [DX + s_ * 1.3, DY - 7.0 * Math.cos(a), z0 + 7.0 + 7.0 * Math.sin(a)];
      S.push(M3.face([P(a0, -1), P(a0, 1), P(a1, 1), P(a1, -1)], '#0a0c18', { noShadow: true, two: true })); }
    S.push(...M3.cyl([DX - 0.4, DY + 1, z0 + 6], [DX + 0.6, DY - 4.2, z0 + 12.2], 0.9, 16, '#2a2e3a', { gloss: 0.6 }), ...M3.cyl([DX + 0.6, DY - 4.2, z0 + 12.2], [DX + 0.66, DY - 4.6, z0 + 12.7], 1.0, 16, '#c8a050', { gloss: 1 }));
    S.push(...M3.box(DX - 1.3, DY - 7.05, z0, DX + 1.3, DY - 6.9, z0 + 3.2, '#ffd89a', { emit: 1.1, noShadow: true }));
    S.push(...M3.box(DX + 6, DY - 3, z0 - 0.5, DX + 16, DY + 5, z0 + 4, '#d8d4cc', { tex: 'plaster', texSize: 2 }), ...M3.box(DX + 5.6, DY - 3.4, z0 + 4, DX + 16.4, DY + 5.4, z0 + 4.4, '#7a7e88'));
    for (const wx of [DX + 8, DX + 11.5]) S.push(...M3.box(wx, DY - 3.05, z0 + 1.4, wx + 2, DY - 2.98, z0 + 2.9, '#ffcf80', { emit: 1.0, noShadow: true }));
    for (let i = 0; i < 7; i++) { const u = i / 6, x = lerp(-4, DX - 2, u) + Math.sin(u * 5) * 4, y = lerp(8, DY - 9, u); S.push(...D.lamp(x, y, true, 2.6)); }
    for (let i = 0; i < 46; i++) { const x = -120 + r() * 280, y = 40 + r() * 150; if (Math.hypot(x - DX, y - DY) < 22) continue; S.push(PT(x, y, 6 + r() * 9, i, 'dark')); }
    for (let i = 0; i < 14; i++) S.push(PS(-70 + r() * 70, 12 + r() * 30, 1.5 + r(), i, 'bush'));
    return { ground: G, solids: S, lights: [{ p: [DX, DY - 9, z0 + 2], col: [1, 0.82, 0.55], I: 1.2, r: 14 }, { p: [DX + 10, DY - 6, z0 + 2], col: [1, 0.8, 0.55], I: 0.8, r: 10 }], dome: [DX, DY, z0] }; }
  function obs(o = {}) { return world3d({ cam: OBS_CAM, sky: SKY.night, env: 'night', envOver: { ...ENVS.night, fogD: [60, 600], fogMax: 0.5, fog: '#1a2048' }, build: obsWorld, ambience: 'night', vignette: 0.32, stars: true, moon: [380, 130], sun: { shx: 0.3, shy: 0.2 },
    skyExtra: ctx => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 90; k++) { const r = rng(k + 3); const x = -200 + k * 28 + r() * 30, y = 760 - k * 8 + r() * 50; ctx.fillStyle = rad(ctx, x, y, 0, 140, [[0, 'rgba(150,130,230,.07)'], [1, 'rgba(150,130,230,0)']]); ctx.fillRect(x - 140, y - 140, 280, 280); }
      const r = rng(77); for (let i = 0; i < 900; i++) { const u = r(), x = -200 + u * 2400, y = 760 - u * 720 + (r() - 0.5) * 220; ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.45})`; ctx.fillRect(x, y, 1.6, 1.6); } ctx.restore(); },
    after: (ctx, cam, W) => { const [x, y, z] = W.dome; M3.glowAt(ctx, cam, [x, y - 7.3, z + 1.6], 5, '#ffcf80', 0.35); M3.glowAt(ctx, cam, [x + 10, y - 3.3, z + 2], 4, '#ffcf80', 0.25);
      const r = rng(5); for (let i = 0; i < 160; i++) { const P = [-700 + r() * 600, 600 + r() * 700, 0.5]; M3.glowAt(ctx, cam, P, 3 + r() * 3, r() < 0.7 ? '#ffd08a' : '#bcd4ff', 0.5); } } }); }

  const ALL = { park, lot, oresund, tivoli, vagon, feria, obs };
  const OUT = ['park', 'lot', 'oresund', 'tivoli', 'vagon', 'obs'];
  const out = Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, o => { const fn = () => f(o); fn._outdoor = OUT.includes(k); fn._opts = o; return fn; }]));
  out.vAt = vAt; out.VPATH = VPATH; out.parkCam = () => M3.camera(D.PARK_CAM); out.hookCam = () => M3.camera(H.HOOK_CAM); out.lotCam = () => M3.camera(D.LOT_CAM);
  return out;
}
