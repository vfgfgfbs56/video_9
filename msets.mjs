// msets.mjs — realistic 3D places of "¿Quién robó los mamuts?" built with the engine's scene kit: one key light, haze
// (aerial perspective), contact shadows, ground plane at y ≈ 940 where Demi stands, no outlines on scenery.
import { makeStars, drawStars, drawMoon, volCloud, drawSun } from '../engine/sky.mjs';
import { makeMSets2 } from './msets2.mjs';
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeMSets(K, A, M) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp } = K; const S3 = K.scene3d;
  const L = (z, par, draw, extra = {}) => K.el({ x: 0, y: 0, z, par, draw, in: 'none', sfx: { in: false }, bg: true, qa: false, ...extra });
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const BOX = { x0: -600, y0: -500, x1: 2520, y1: 1400 };
  const sky = (ctx, stops, y1 = 900) => { ctx.fillStyle = lin(ctx, 0, -400, 0, y1, stops); ctx.fillRect(-1200, -900, 4400, 2900); };
  const STARS = makeStars(13, 260, -600, 2500, -500, 520);

  // ---------------------------------------------------------------- aurora: slow green/violet curtains (additive)
  const aurora = (...a) => M2S.aurora(...a);
  function auroraOld(ctx, t, o = {}) { const y0 = o.y ?? 60, a = o.a ?? 1; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [k, col, amp, h, sp] of [[0, [70, 255, 170], 70, 260, 0.05], [1, [120, 200, 255], 50, 200, 0.07], [2, [190, 110, 255], 40, 150, 0.04]]) {
      const yb = y0 + 120 + k * 60; ctx.beginPath(); const N = 40, X0 = -400, X1 = 2400;
      for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N; const y = yb + Math.sin(x * 0.004 + t * sp * 6 + k) * amp + Math.sin(x * 0.011 - t * sp * 4) * amp * 0.4; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      for (let i = N; i >= 0; i--) { const x = X0 + (X1 - X0) * i / N; const y = yb - h + Math.sin(x * 0.004 + t * sp * 6 + k + 0.6) * amp * 1.2; ctx.lineTo(x, y); } ctx.closePath();
      const g = ctx.createLinearGradient(0, yb - h - amp, 0, yb + amp); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.7, `rgba(${col},${0.16 * a})`); g.addColorStop(0.92, `rgba(${col},${0.32 * a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fill(); }
    ctx.restore(); }

  // ---------------------------------------------------------------- conifers (larch / spruce) as cached sprites, snow on the tiers
  const TREES = new Map();
  function spruceSprite(H, seed, tone) { const key = H + '|' + seed + '|' + tone; if (TREES.has(key)) return TREES.get(key);
    const W = Math.round(H * 0.62), cv = createCanvas(W * 2, (H + 20) * 2), g = cv.getContext('2d'); g.scale(2, 2); const r = rng(seed), cx = W / 2;
    const dark = tone === 'night' ? '#0e1e22' : tone === 'far' ? '#4a6274' : '#183428', mid = tone === 'night' ? '#1e3438' : tone === 'far' ? '#6a8294' : '#2a5040', snow = tone === 'night' ? '#b8c8e8' : '#f6faff';
    const th = Math.max(6, H * 0.07); g.fillStyle = '#2a1e16'; g.fillRect(cx - Math.max(2, H * 0.012), H - 4 - th, Math.max(4, H * 0.024), th + 4);
    const tiers = 11; for (let i = 0; i < tiers; i++) { const u = i / (tiers - 1), y = 10 + u * (H - 10 - Math.max(6, H * 0.07) - 8), w = (6 + u * (W * 0.46)) * (0.85 + r() * 0.3), d = (H - 20 - H * 0.07) / tiers * 1.6;
      g.beginPath(); g.moveTo(cx, y - d * 0.5); g.quadraticCurveTo(cx - w * 0.5, y + d * 0.2, cx - w, y + d * 0.75 + r() * 6); for (let k = 0; k < 6; k++) g.lineTo(cx - w + (k + 0.5) * w / 3, y + d * 0.75 + (k % 2 ? 0 : 8) + r() * 5); g.lineTo(cx + w, y + d * 0.75 + r() * 6); g.quadraticCurveTo(cx + w * 0.5, y + d * 0.2, cx, y - d * 0.5); g.closePath();
      g.fillStyle = lin(g, cx - w, 0, cx + w, 0, [[0, mid], [0.5, dark], [1, shade(dark, -0.3)]]); g.fill();
      g.beginPath(); g.moveTo(cx, y - d * 0.45); g.quadraticCurveTo(cx - w * 0.45, y + d * 0.15, cx - w * 0.9, y + d * 0.55); g.quadraticCurveTo(cx - w * 0.3, y + d * 0.3, cx + w * 0.2, y + d * 0.35); g.quadraticCurveTo(cx + w * 0.5, y + d * 0.25, cx + w * 0.8, y + d * 0.5); g.quadraticCurveTo(cx + w * 0.4, y + d * 0.1, cx, y - d * 0.45); g.closePath();
      g.fillStyle = lin(g, cx - w, 0, cx + w, 0, [[0, snow], [0.6, rgba(snow, 0.85)], [1, rgba(shade(snow, -0.25), 0.7)]]); g.fill(); }
    const res = { cv, W, H: H + 20 }; TREES.set(key, res); return res; }
  const spruce = (ctx, x, y, H, seed, tone) => { const sp = spruceSprite(Math.round(H), seed, tone); ctx.drawImage(sp.cv, x - sp.W / 2, y - sp.H + 6, sp.W, sp.H); };
  function forestBand(ctx, y, n, H0, H1, seed, tone, x0 = -500, x1 = 2420) { const r = rng(seed); const list = []; for (let i = 0; i < n; i++) list.push([x0 + r() * (x1 - x0), H0 + r() * (H1 - H0), Math.floor(r() * 999)]); list.sort((a, b) => a[1] - b[1]); for (const [x, h, s_] of list) spruce(ctx, x, y + (h - H0) * 0.08, h, s_, tone); }

  // ---------------------------------------------------------------- terrain helpers
  function ridge(ctx, yb, amp, seed, colTop, colBot, snowCap = true, step = 40) { const r = rng(seed); const pts = []; let y = yb - amp * 0.5;
    for (let x = -600; x <= 2600; x += step) { y += (r() - 0.5) * amp * 0.5; y = Math.max(yb - amp, Math.min(yb - amp * 0.15, y)); pts.push([x, y]); }
    ctx.beginPath(); ctx.moveTo(-600, yb + 400); pts.forEach(p => ctx.lineTo(...p)); ctx.lineTo(2600, yb + 400); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, yb - amp, 0, yb + 60, [[0, colTop], [1, colBot]]); ctx.fill();
    if (snowCap) { ctx.save(); ctx.clip(); for (let i = 1; i < pts.length; i++) { const [x, y_] = pts[i]; ctx.beginPath(); ctx.moveTo(x - step * 0.8, y_ + 30); ctx.lineTo(x, y_ - 2); ctx.lineTo(x + step * 0.6, y_ + 40 + r() * 20); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); } ctx.restore(); } }
  function snowField(ctx, top, night, o = {}) { ctx.fillStyle = lin(ctx, 0, top, 0, 1300, night ? [[0, '#6a7aa8'], [0.25, '#8a98c4'], [1, '#c8d2ee']] : o.dawn ? [[0, '#e8c8c0'], [0.3, '#f2e2e4'], [1, '#fbf7fa']] : [[0, '#c8d8ec'], [0.3, '#e6eef8'], [1, '#fbfdff']]); ctx.fillRect(-600, top, 3200, 1500);
    const r = rng(o.seed ?? 5); for (let i = 0; i < 36; i++) { const x = -400 + r() * 2800, y = top + 20 + Math.pow(r(), 1.4) * 480, w = 120 + r() * 380, h = 10 + r() * 22;
      ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, Math.PI, 0); ctx.fillStyle = night ? 'rgba(225,232,255,.45)' : 'rgba(255,255,255,.85)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(x + w * 0.1, y + 2, w * 0.9, h * 0.6, 0, 0, Math.PI); ctx.fillStyle = night ? 'rgba(40,50,100,.18)' : 'rgba(120,140,190,.16)'; ctx.fill(); }
    if (o.tracks) { ctx.strokeStyle = night ? 'rgba(40,50,100,.35)' : 'rgba(110,130,180,.35)'; for (const dx of [-60, 60]) { ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(960 + dx * 0.25, top + 4); ctx.quadraticCurveTo(1100 + dx * 0.6, top + 200, 1500 + dx * 2.6, 1300); ctx.stroke(); } } }
  const sparkles = (ctx, t, top, n = 50, seed = 3) => { const r = rng(seed); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const x = r() * 1920, y = top + r() * (1080 - top), ph = r() * 6; const a = Math.max(0, Math.sin(t * 2 + ph)) ** 8; if (a < 0.05) continue; ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.ellipse(x, y, 9 * a, 1.2, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y, 1.2, 9 * a, 0, 0, TAU); ctx.fill(); } ctx.restore(); };

  const M2S = makeMSets2(K, { L, lin, rad, BOX, sky, STARS, drawStars, drawMoon, drawSun, volCloud, spruce, forestBand });
  const TPAL = {
    night: { m: { lit: '#4a5a8c', shad: '#2a3664', snow: '#c8d4f0', snowShad: '#7a8ac0', haze: '#24345e' }, g: { ground: [[0, '#6a7aa8'], [0.25, '#8a98c4'], [1, '#c8d2ee']], driftLit: 'rgba(230,236,255,.55)', driftShad: 'rgba(40,50,110,.25)', ripple: 'rgba(60,70,130,.18)' } },
    day: { m: { lit: '#c4d2e6', shad: '#8a9cb8', snow: '#ffffff', snowShad: '#c8d4e8', haze: '#e4ecf6' }, g: { ground: [[0, '#c8d8ec'], [0.3, '#e6eef8'], [1, '#fbfdff']], driftLit: 'rgba(255,255,255,.9)', driftShad: 'rgba(120,140,190,.22)', ripple: 'rgba(120,140,190,.2)' } },
    dawn: { m: { lit: '#d8a8b0', shad: '#7a6a98', snow: '#ffe8e0', snowShad: '#b8a0c0', haze: '#f0b8a0' }, g: { ground: [[0, '#e8c8c0'], [0.3, '#f2e2e4'], [1, '#fbf7fa']], driftLit: 'rgba(255,245,240,.9)', driftShad: 'rgba(150,110,150,.22)', ripple: 'rgba(150,110,150,.18)' } } };
  // ================================================================ YAKUTIA TAIGA (night with aurora | day | dawn)
  function tundra(o = {}) { const time = o.time ?? 'night', night = time === 'night', dawn = time === 'dawn', hor = o.hor ?? 610, floor = 940;
    const skyStops = night ? [[0, '#02040e'], [0.45, '#0a1638'], [0.8, '#1a2c5a'], [1, '#2e4274']] : dawn ? [[0, '#1e2a5a'], [0.45, '#6a5a94'], [0.8, '#f0a08a'], [1, '#ffd8b0']] : [[0, '#4a8ad6'], [0.6, '#a8cdef'], [1, '#eaf2fa']];
    return { ambience: 'wind', vignette: night ? 0.34 : 0.18, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: night ? 0.5 : -0.6, shy: 0.22 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, skyStops, hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { if (night) { drawStars(ctx, STARS, t); if (o.aurora !== false) aurora(ctx, t); drawMoon(ctx, 1600, 150, 40, t); } else if (dawn) { drawSun(ctx, 1500, hor - 30, 70, t); } else { drawSun(ctx, 1560, 150, 46, t); for (const [x, y, w, sd] of [[300, 150, 380, 1], [1100, 110, 420, 2]]) volCloud(ctx, ((x + t * 4) % 2600) - 300, y, w, sd, 'day'); } }),
      L(-90, 0.25, S3.cached(ctx => M2S.mountains(ctx, hor - 10, { seed: 21, n: 9, h0: 110, h1: 260, pal: TPAL[time].m, lightRight: night || dawn, hazeA: 0.5 }), BOX, 1)),
      L(-82, 0.4, S3.cached(ctx => { forestBand(ctx, hor + 8, 120, 60, 110, 7, night ? 'night' : 'far'); S3.haze(ctx, hor - 120, hor + 20, night ? '#22305a' : dawn ? '#e8b0a0' : '#dce6f2', 0.45); }, BOX, 1.5)),
      L(-70, 0.6, S3.cached(ctx => { M2S.snowField(ctx, hor + 10, TPAL[time].g, 7);
        for (const [x, h, sd] of o.trees ?? [[-60, 520, 3], [110, 400, 9], [1820, 480, 12], [1980, 560, 4]]) { S3.contact?.(ctx, x, floor - 30, 120); spruce(ctx, x, floor - 20, h, sd, night ? 'night' : 'day'); } }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => sparkles(ctx, t, hor + 40, 40)),
    ] };
  }

  // ================================================================ ICE CAVE in the permafrost (the crime scene)
  function iceCave(o = {}) { const floor = 900;
    return { ambience: 'wind', vignette: 0.42, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.45, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => { ctx.fillStyle = rad(ctx, 1420, 260, 40, 1400, [[0, '#3a8ac8'], [0.35, '#123a6a'], [1, '#030a1c']]); ctx.fillRect(-600, -500, 3200, 2000); }, BOX, 1)),
      // the cave mouth at the back: night sky, aurora, snow
      L(-97, 0.15, (ctx, t) => { ctx.save(); ctx.beginPath(); ctx.moveTo(1180, 520); ctx.bezierCurveTo(1160, 140, 1360, 40, 1500, 50); ctx.bezierCurveTo(1700, 60, 1820, 220, 1790, 540); ctx.closePath(); ctx.clip();
        sky(ctx, [[0, '#020616'], [0.6, '#0e2050'], [1, '#2a4a80']], 560); drawStars(ctx, STARS, t); aurora(ctx, t, { y: 0, a: 1.3 });
        forestBand(ctx, 486, 18, 40, 80, 31, 'night', 1180, 1800); ctx.fillStyle = lin(ctx, 0, 474, 0, 600, [[0, '#d4e0f4'], [1, '#9eb2d6']]); ctx.beginPath(); ctx.moveTo(1150, 478); ctx.quadraticCurveTo(1480, 468, 1820, 480); ctx.lineTo(1820, 600); ctx.lineTo(1150, 600); ctx.fill();
        const r = rng(9); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 60; i++) { const x = 1160 + ((r() * 700 + t * 20 * (0.5 + r())) % 700), y = (r() * 600 + t * 60 * (0.6 + r())) % 600; circ(ctx, x, y, 1 + r() * 2); ctx.fill(); } ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; S3.godRays(ctx, 1480, 120, 2.25, 7, 0.10, 1100, '#9fd8ff', t); ctx.restore(); }),
      // faceted ice walls + ceiling with icicles
      L(-85, 0.35, S3.cached(ctx => { const r = rng(4);
        const wall = (pts, c0, c1) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fillStyle = lin(ctx, pts[0][0], pts[0][1], pts[2][0], pts[2][1], [[0, c0], [1, c1]]); ctx.fill(); };
        // facets: a coarse grid jittered, colours by distance from the mouth light
        const G = 110; const P = []; for (let gy = -3; gy < 12; gy++) { const row = []; for (let gx = -6; gx < 24; gx++) row.push([gx * G + (r() - 0.5) * G * 0.7, gy * G + (r() - 0.5) * G * 0.7]); P.push(row); }
        for (let gy = 0; gy < P.length - 1; gy++) for (let gx = 0; gx < P[0].length - 1; gx++) { const a = P[gy][gx], b = P[gy][gx + 1], c = P[gy + 1][gx + 1], d = P[gy + 1][gx]; const cx = (a[0] + c[0]) / 2, cy = (a[1] + c[1]) / 2;
          const inMouth = cx > 1160 && cx < 1800 && cy < 540 && cy > 30; if (inMouth) continue; const dl = Math.hypot(cx - 1480, cy - 300) / 1500, light = clamp(1 - dl) ** 1.6;
          const base = mix('#06142e', '#6ab8e8', light * 0.9 + r() * 0.12), hi = mix(base, '#dff6ff', 0.25 + r() * 0.2);
          wall([a, b, c], hi, base); wall([a, c, d], base, shade(base, -0.35)); }
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(180,230,255,.10)'; ctx.lineWidth = 2; for (let gy = 0; gy < P.length - 1; gy++) for (let gx = 0; gx < P[0].length - 1; gx++) { const a = P[gy][gx], b = P[gy][gx + 1], c = P[gy + 1][gx + 1]; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.stroke(); } ctx.restore();
        // mouth rim
        ctx.beginPath(); ctx.moveTo(1180, 520); ctx.bezierCurveTo(1160, 140, 1360, 40, 1500, 50); ctx.bezierCurveTo(1700, 60, 1820, 220, 1790, 540); ctx.strokeStyle = 'rgba(220,248,255,.75)'; ctx.lineWidth = 10; ctx.stroke(); ctx.lineWidth = 30; ctx.strokeStyle = 'rgba(160,220,255,.18)'; ctx.stroke();
        // ceiling darkness + icicles
        ctx.fillStyle = lin(ctx, 0, -100, 0, 260, [[0, 'rgba(2,6,20,.95)'], [1, 'rgba(2,6,20,0)']]); ctx.fillRect(-600, -500, 3200, 760);
        for (let i = 0; i < 70; i++) { const x = -300 + r() * 2500, len = 40 + r() * 160, w = 8 + r() * 18, y0 = -20 + r() * 50; ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.quadraticCurveTo(x - w * 0.3, y0 + len * 0.6, x, y0 + len); ctx.quadraticCurveTo(x + w * 0.3, y0 + len * 0.6, x + w, y0); ctx.closePath(); ctx.fillStyle = lin(ctx, x - w, 0, x + w, 0, [[0, 'rgba(200,240,255,.85)'], [0.4, 'rgba(120,190,240,.7)'], [1, 'rgba(30,80,150,.8)']]); ctx.fill(); }
      }, BOX, 1.5)),
      // floor: glossy blue ice with reflections and snow drifts
      L(-60, 0.9, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, floor - 120, 0, 1300, [[0, '#1a4a7c'], [0.3, '#2a6aa0'], [1, '#0a2244']]); ctx.fillRect(-600, floor - 120, 3200, 1500);
        ctx.fillStyle = rad(ctx, 1480, floor - 60, 20, 700, [[0, 'rgba(160,220,255,.45)'], [1, 'rgba(160,220,255,0)']]); ctx.fillRect(400, floor - 200, 2200, 800);
        const r = rng(8); for (let i = 0; i < 16; i++) { const x = -400 + r() * 2800, y = floor - 100 + Math.pow(r(), 1.3) * 420, w = 100 + r() * 300, h = 10 + r() * 20; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, Math.PI, 0); ctx.fillStyle = 'rgba(220,240,255,.55)'; ctx.fill(); }
        ctx.strokeStyle = 'rgba(200,240,255,.12)'; ctx.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = r() * 1920, y = floor - 80 + r() * 400; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 80 + r() * 200, y + (r() - 0.5) * 30); ctx.stroke(); } }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => { S3.dust(ctx, t, 30, '#cfefff', 6, [0, 100, 1920, 900]); sparkles(ctx, t, floor - 100, 30, 9); }),
    ] };
  }

  // ================================================================ BERINGIA (prehistoric mammoth steppe, warm light) / WRANGEL (arctic island)
  function steppe(o = {}) { const hor = 600, floor = 940, wr = o.wrangel;
    return { ambience: wr ? 'wind' : 'meadow', vignette: 0.22, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.55, shy: 0.22 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, wr ? [[0, '#3a5a8a'], [0.6, '#a8b8d0'], [1, '#f0d8c0']] : [[0, '#5a86c0'], [0.55, '#c8d4d8'], [1, '#f6d8a0']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawSun(ctx, 520, hor - 90, 60, t); for (const [x, y, w, sd] of [[900, 140, 440, 3], [1600, 90, 360, 5]]) volCloud(ctx, ((x + t * 5) % 2600) - 300, y, w, sd, 'day'); }),
      L(-90, 0.25, S3.cached(ctx => { ridge(ctx, hor - 10, wr ? 90 : 190, 33, wr ? '#8a9ab4' : '#9aa6b8', wr ? '#b8c4d4' : '#c8c2b0'); S3.haze(ctx, hor - 200, hor + 20, wr ? '#d0d8e4' : '#f0dcb8', 0.6); }, BOX, 1)),
      L(-75, 0.5, S3.cached(ctx => { if (wr) { ctx.fillStyle = lin(ctx, 0, hor, 0, hor + 70, [[0, '#6a8aa8'], [1, '#9ab4cc']]); ctx.fillRect(-600, hor, 3200, 70); const r = rng(4); for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.ellipse(-400 + r() * 2800, hor + 10 + r() * 50, 40 + r() * 120, 6 + r() * 6, 0, 0, TAU); ctx.fillStyle = 'rgba(245,250,255,.9)'; ctx.fill(); } }
        ctx.fillStyle = lin(ctx, 0, hor + (wr ? 60 : 0), 0, 1300, wr ? [[0, '#8a8a6a'], [0.3, '#a8a07a'], [1, '#6a6a4a']] : [[0, '#c8a860'], [0.3, '#d8b868'], [1, '#8a7a3a']]); ctx.fillRect(-600, hor + (wr ? 60 : 0), 3200, 1500);
        S3.grass(ctx, -600, 2600, hor + 90, { density: 2.2, h: 22, cols: wr ? ['#8a8a5a', '#a8a070', '#6a6a44'] : ['#d8b860', '#e8c878', '#a88a40'] });
        S3.grass(ctx, -600, 2600, floor + 40, { density: 1.4, h: 60, cols: wr ? ['#7a7a4a', '#9a9468', '#5a5a3a'] : ['#c8a050', '#e0c070', '#8a6a30'] }); }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 26, wr ? '#ffffff' : '#fff0c8', 5, [0, 300, 1920, 800])),
    ] };
  }

  // ================================================================ GRADA DE HIELO (the stand of the eliminated: ice tiers, blankets, cocoa, aurora)
  const grada = o => M2S.grada(o);
  function gradaOld(o = {}) {
    return { ambience: 'wind', vignette: 0.3, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.3, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#030716'], [0.6, '#10224e'], [1, '#2a4070']], 600), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS, t); aurora(ctx, t, { y: -40 }); }),
      L(-80, 0.5, S3.cached(ctx => {
        for (let k = 2; k >= 0; k--) { const y = 470 + k * 170, d = 40; // ice tiers: top face + front face
          ctx.beginPath(); ctx.moveTo(-400, y - d); ctx.lineTo(2320, y - d); ctx.lineTo(2320, y); ctx.lineTo(-400, y); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y - d, 0, y, [[0, '#e8f8ff'], [1, '#a8d8f4']]); ctx.fill();
          ctx.fillStyle = lin(ctx, 0, y, 0, y + 130, [[0, '#6ab0e0'], [0.6, '#2a6aa8'], [1, '#123c6e']]); ctx.fillRect(-400, y, 2720, 130);
          const r = rng(k + 3); ctx.strokeStyle = 'rgba(220,248,255,.35)'; ctx.lineWidth = 2; for (let x = -400; x < 2320; x += 180 + r() * 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 20, y + 130); ctx.stroke(); }
          // blankets draped over the edge
          for (let x = -260 + k * 140; x < 2300; x += 520) { const c = ['#a8464c', '#3a6aa8', '#c8964a', '#4a8a6a', '#7a5aa8'][Math.floor(Math.abs(x * 7 + k * 3)) % 5]; ctx.beginPath(); ctx.moveTo(x, y - d + 6); ctx.lineTo(x + 140, y - d + 6); ctx.lineTo(x + 146, y + 60); ctx.quadraticCurveTo(x + 70, y + 74, x - 6, y + 60); ctx.closePath(); ctx.fillStyle = lin(ctx, x, 0, x + 140, 0, [[0, shade(c, 0.15)], [1, shade(c, -0.3)]]); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.moveTo(x + j * 35, y - d + 6); ctx.lineTo(x + j * 36, y + 64); ctx.stroke(); } } }
        // sign
        ctx.save(); ctx.translate(960, 290); K.slab(ctx, () => rr(ctx, -470, -52, 940, 104, 22), '#eaf8ff', { depth: 10, side: '#4a9ad0', box: [-470, -52, 940, 104] }); K.text(ctx, 'GRADA DE LOS ELIMINADOS', 0, 4, { size: 54, color: '#16406e', ow: 0, shadow: 0 });
        for (let i = 0; i < 18; i++) { const x = -450 + i * 53, l = 14 + (i % 3) * 10; ctx.beginPath(); ctx.moveTo(x - 6, 52); ctx.lineTo(x, 52 + l); ctx.lineTo(x + 6, 52); ctx.fillStyle = 'rgba(200,240,255,.9)'; ctx.fill(); } ctx.restore();
        ctx.fillStyle = lin(ctx, 0, 940, 0, 1300, [[0, '#9ad0f0'], [1, '#3a78b0']]); ctx.fillRect(-600, 940, 3200, 500); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-600, 940, 3200, 6);
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => { const r = rng(5); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 70; i++) { const x = (r() * 2000 + t * 15 * (0.5 + r())) % 1980 - 30, y = (r() * 1100 + t * 50 * (0.5 + r())) % 1100; circ(ctx, x, y, 1.2 + r() * 2.5); ctx.fill(); } }),
    ] };
  }

  // ================================================================ AIFA — Mexico City's new airport (sunny, modern terminal, tower)
  const airport = o => M2S.airport(o);
  function airportOld(o = {}) { const hor = 620, floor = 940;
    return { ambience: 'city', vignette: 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.55, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#3a7ad0'], [0.6, '#9ccaf0'], [1, '#eef6fa']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawSun(ctx, 1640, 140, 48, t); for (const [x, y, w, sd] of [[200, 140, 380, 2], [900, 90, 460, 4]]) volCloud(ctx, ((x + t * 5) % 2600) - 300, y, w, sd, 'day');
        const u = ((t * 0.05) % 1.4) - 0.2; ctx.save(); ctx.translate(-200 + u * 2400, 220 - u * 120); ctx.rotate(-0.06); ctx.fillStyle = '#e8eef6'; ell(ctx, 0, 0, 60, 9); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-30, -28); ctx.lineTo(4, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-26, 26); ctx.lineTo(10, 2); ctx.fill(); ctx.restore(); }),
      L(-90, 0.25, S3.cached(ctx => { ridge(ctx, hor - 20, 120, 51, '#8aa0c0', '#b8c8dc', false); S3.haze(ctx, hor - 160, hor, '#dce8f4', 0.6); }, BOX, 1)),
      L(-80, 0.45, S3.cached(ctx => {   // terminal: long low building with a wavy roof, glass front; control tower
        ctx.fillStyle = lin(ctx, 0, hor - 70, 0, hor + 40, [[0, '#d8dee8'], [1, '#9aa6b8']]); ctx.fillRect(-200, hor - 60, 1500, 110);
        ctx.fillStyle = lin(ctx, 0, hor - 50, 0, hor + 40, [[0, '#4a7aa8'], [1, '#1a3a62']]); ctx.fillRect(-180, hor - 40, 1460, 70); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; for (let x = -180; x < 1280; x += 40) { ctx.beginPath(); ctx.moveTo(x, hor - 40); ctx.lineTo(x, hor + 30); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-220, hor - 56); for (let x = -220; x <= 1320; x += 20) ctx.lineTo(x, hor - 70 - Math.sin(x * 0.012) * 14); ctx.lineTo(1320, hor - 50); ctx.closePath(); ctx.fillStyle = '#f4f6fa'; ctx.fill();
        // tower
        ctx.fillStyle = lin(ctx, 1500, 0, 1560, 0, [[0, '#e8ecf2'], [1, '#a8b2c2']]); ctx.fillRect(1500, hor - 330, 56, 370); ctx.beginPath(); ctx.moveTo(1460, hor - 330); ctx.lineTo(1596, hor - 330); ctx.lineTo(1580, hor - 400); ctx.lineTo(1476, hor - 400); ctx.closePath(); ctx.fillStyle = '#2a4a6a'; ctx.fill(); ctx.fillStyle = '#e8ecf2'; ctx.fillRect(1470, hor - 420, 116, 22);
        // parked planes
        for (const [x, s] of [[300, 0.8], [800, 0.9]]) { ctx.save(); ctx.translate(x, hor + 50); ctx.scale(s, s); ctx.fillStyle = '#f4f6fa'; ell(ctx, 0, 0, 160, 22); ctx.fill(); ctx.fillStyle = '#0b8a4a'; ctx.fillRect(-150, -4, 300, 6); ctx.beginPath(); ctx.moveTo(-120, -10); ctx.lineTo(-160, -70); ctx.lineTo(-100, -12); ctx.fillStyle = '#c8102e'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-30, 6); ctx.lineTo(-80, 40); ctx.lineTo(30, 8); ctx.fillStyle = '#d8dee8'; ctx.fill(); ctx.restore(); }
        S3.haze(ctx, hor - 120, hor + 60, '#e6eef6', 0.25);
      }, BOX, 1.5)),
      L(-70, 0.7, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, hor + 60, 0, 1300, [[0, '#9a9aa0'], [0.3, '#b8b8bc'], [1, '#7a7a80']]); ctx.fillRect(-600, hor + 60, 3200, 1500);   // apron
        ctx.strokeStyle = '#f2d23a'; ctx.lineWidth = 8; ctx.setLineDash([60, 40]); ctx.beginPath(); ctx.moveTo(-600, floor + 70); ctx.lineTo(2600, floor + 60); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(960, hor + 70); ctx.lineTo(600, 1300); ctx.moveTo(1000, hor + 70); ctx.lineTo(1500, 1300); ctx.stroke(); }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 16, '#fff6e0', 5, [0, 300, 1920, 700])),
    ] };
  }

  // ================================================================ LAB (bright, clean, Dallas): glass walls, freezers, DNA screens
  function lab(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.24, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.3, shy: 0.3 }), layers: [
      L(-100, 0.15, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, -300, 0, floor, [[0, '#9fb2c8'], [0.5, '#c8d6e4'], [1, '#e2eaf2']]); ctx.fillRect(-600, -500, 3200, floor + 500);
        for (let x = -600; x < 2600; x += 240) { ctx.fillStyle = 'rgba(120,150,190,.10)'; ctx.fillRect(x, -400, 4, floor + 400); }
        // glass partition with a lab behind (blurred)
        ctx.save(); ctx.filter = 'blur(5px)'; for (let i = 0; i < 6; i++) { const x = 200 + i * 300; ctx.fillStyle = '#b8c8dc'; ctx.fillRect(x, 420, 200, 300); ctx.fillStyle = '#7a8aa4'; ctx.fillRect(x + 20, 440, 160, 40); ctx.fillStyle = '#4ac0e0'; ctx.fillRect(x + 30, 500, 60, 90); } ctx.restore();
        ctx.fillStyle = 'rgba(200,230,255,.35)'; ctx.fillRect(-600, 380, 3200, 380); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 6; ctx.strokeRect(-600, 380, 3200, 380);
        for (let x = -600; x < 2600; x += 320) { ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x, 760); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(100, 380); ctx.lineTo(260, 380); ctx.lineTo(60, 760); ctx.lineTo(-100, 760); ctx.fill();
        // ceiling lights
        for (let x = 100; x < 1900; x += 420) { ctx.fillStyle = '#ffffff'; rr(ctx, x, 40, 300, 22, 10); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x + 150, 60, 10, 300, [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(x - 150, -100, 600, 400); ctx.restore(); }
        // DNA screens
        for (const x of [120, 1500]) { ctx.save(); ctx.translate(x, 140); K.slab(ctx, () => rr(ctx, 0, 0, 300, 190, 14), '#0e1a30', { depth: 8, side: '#2a3a55', box: [0, 0, 300, 190] }); ctx.strokeStyle = '#4ad8ff'; ctx.lineWidth = 3;
          for (let k = 0; k < 2; k++) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const xx = 20 + i * 6.5, yy = 95 + Math.sin(i * 0.4 + k * Math.PI) * 50; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); } for (let i = 0; i < 40; i += 3) { ctx.beginPath(); ctx.moveTo(20 + i * 6.5, 95 + Math.sin(i * 0.4) * 50); ctx.lineTo(20 + i * 6.5, 95 - Math.sin(i * 0.4) * 50); ctx.strokeStyle = 'rgba(255,120,200,.6)'; ctx.stroke(); ctx.strokeStyle = '#4ad8ff'; } ctx.restore(); }
      }, BOX, 1.5)),
      L(-70, 0.8, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, floor - 140, 0, 1300, [[0, '#c8d4e2'], [1, '#7a8aa0']]); ctx.fillRect(-600, floor - 140, 3200, 1500);
        // lab bench across the back with freezers
        ctx.fillStyle = lin(ctx, 0, 740, 0, 780, [[0, '#ffffff'], [1, '#cfd8e4']]); ctx.fillRect(-600, 740, 3200, 40); ctx.fillStyle = lin(ctx, 0, 780, 0, floor - 140, [[0, '#9aa8bc'], [1, '#c8d2e0']]); ctx.fillRect(-600, 780, 3200, floor - 140 - 780 + 60);
        for (const x of [-120, 1720]) { K.slab(ctx, () => rr(ctx, x, 420, 260, 400, 16), '#eef3f8', { depth: 14, side: '#9aa8bc', box: [x, 420, 260, 400] }); ctx.fillStyle = '#4ac0e0'; ctx.fillRect(x + 20, 450, 60, 14); ctx.fillStyle = 'rgba(150,200,240,.5)'; ctx.fillRect(x + 20, 490, 220, 300); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 30, 500, 30, 280);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,240,255,.2)'; ctx.fillRect(x + 20, 490, 220, 300); ctx.restore(); }
        for (let i = 0; i < 9; i++) { const x = 380 + i * 130; ctx.fillStyle = ['#4ac0e0', '#ff6a8a', '#ffd23f', '#7ad87a'][i % 4]; rr(ctx, x, 690, 22, 50, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 4, 694, 5, 40); }
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => { const r = rng(4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const x = 380 + i * 130 + 11, y = 690 - ((t * 30 + r() * 100) % 60); circ(ctx, x, y, 3); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); } ctx.restore(); }),
    ] };
  }

  // ================================================================ OUTDOOR ICE RINK at night (Canada vs USA), string lights, snowy spruces
  function rink(o = {}) { const hor = 600;
    return { ambience: 'wind', vignette: 0.3, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.2, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#040a1e'], [0.6, '#152a58'], [1, '#2e4a7e']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS, t); aurora(ctx, t, { y: -20, a: 0.8 }); }),
      L(-85, 0.35, S3.cached(ctx => { forestBand(ctx, hor + 10, 60, 120, 220, 61, 'night'); S3.haze(ctx, hor - 140, hor + 30, '#243a6a', 0.4); }, BOX, 1.5)),
      L(-75, 0.55, (ctx, t) => {   // rink: boards + glossy ice with reflections of the lights
        ctx.fillStyle = lin(ctx, 0, hor + 30, 0, 1300, [[0, '#a8cce8'], [0.4, '#d8ecf8'], [1, '#88b0d4']]); ctx.fillRect(-600, hor + 30, 3200, 1500);
        ctx.fillStyle = '#f2f6fa'; ctx.fillRect(-600, hor + 10, 3200, 40); ctx.fillStyle = '#c8202c'; ctx.fillRect(-600, hor + 44, 3200, 8);
        ctx.strokeStyle = 'rgba(200,40,50,.5)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(960, 860, 260, 60, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(40,90,200,.45)'; ctx.beginPath(); ctx.moveTo(-600, 760); ctx.lineTo(2600, 760); ctx.stroke();
        const r = rng(2); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; for (let i = 0; i < 60; i++) { const x = r() * 1920, y = hor + 80 + r() * 500; ctx.beginPath(); ctx.arc(x, y, 60 + r() * 200, r() * 6, r() * 6 + 0.8); ctx.stroke(); }
        // string lights + their reflections
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = -40 + i * 52, y = 120 + Math.sin(i / 39 * Math.PI) * 120 - 40 * Math.sin(i * 0.9) * 0.1, on = 0.7 + 0.3 * Math.sin(t * 3 + i); const c = ['255,210,120', '255,120,120', '140,200,255'][i % 3];
          ctx.fillStyle = rad(ctx, x, y, 0, 26, [[0, `rgba(${c},${on})`], [1, `rgba(${c},0)`]]); ctx.fillRect(x - 26, y - 26, 52, 52); ctx.fillStyle = rad(ctx, x, hor + 300 + (300 - y), 0, 30, [[0, `rgba(${c},${on * 0.25})`], [1, `rgba(${c},0)`]]); ctx.fillRect(x - 30, hor + 270 + (300 - y), 60, 60); } ctx.restore();
        ctx.strokeStyle = 'rgba(20,20,30,.6)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 40; i++) { const x = -40 + i * 52, y = 120 + Math.sin(i / 39 * Math.PI) * 120; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }),
      L(-20, 1, (ctx, t) => { const r = rng(15); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 50; i++) { const x = (r() * 2000 + t * 12) % 1980 - 30, y = (r() * 1100 + t * 45 * (0.5 + r())) % 1100; circ(ctx, x, y, 1.2 + r() * 2); ctx.fill(); } }),
    ] };
  }

  // ================================================================ FROZEN WAREHOUSE in Alaska (cold store: steel, frost, blue tubes)
  function warehouse(o = {}) { const floor = 920;
    return { ambience: 'room_soft', vignette: 0.4, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.35 }), layers: [
      L(-100, 0.2, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, -300, 0, floor, [[0, '#0e1a2c'], [1, '#2a3e58']]); ctx.fillRect(-600, -500, 3200, floor + 500);
        for (let x = -600; x < 2600; x += 90) { ctx.fillStyle = lin(ctx, x, 0, x + 90, 0, [[0, 'rgba(255,255,255,.06)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.2)']]); ctx.fillRect(x, -400, 90, floor + 400); }
        for (const y of [80, 300]) { ctx.fillStyle = '#3a4a62'; ctx.fillRect(-600, y, 3200, 26); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-600, y, 3200, 4); }
        const r = rng(3); for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(220,240,255,${0.05 + r() * 0.12})`; circ(ctx, r() * 1920, r() * floor, 2 + r() * 10); ctx.fill(); }   // frost
        for (let x = 140; x < 1920; x += 440) { ctx.fillStyle = '#cfefff'; rr(ctx, x, 30, 260, 16, 8); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, 40, 0, floor, [[0, 'rgba(150,220,255,.28)'], [1, 'rgba(150,220,255,0)']]); ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(x + 260, 46); ctx.lineTo(x + 420, floor); ctx.lineTo(x - 160, floor); ctx.fill(); ctx.restore(); }
        // stacked crates
        for (const [x, y, w, h] of [[-80, 640, 260, 160], [-40, 500, 200, 140], [1700, 620, 300, 180], [1760, 480, 200, 140]]) { K.slab(ctx, () => rr(ctx, x, y, w, h, 6), '#8a6a44', { depth: 12, side: '#4a3420', box: [x, y, w, h] }); ctx.fillStyle = 'rgba(230,245,255,.5)'; ctx.fillRect(x, y, w, 10); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 1; k < 4; k++) ctx.fillRect(x, y + k * h / 4, w, 3); } }, BOX, 1.5)),
      L(-70, 0.8, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, floor - 120, 0, 1300, [[0, '#4a5e7a'], [1, '#1e2a3c']]); ctx.fillRect(-600, floor - 120, 3200, 1500); ctx.fillStyle = 'rgba(220,240,255,.25)'; const r = rng(6); for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.ellipse(r() * 1920, floor - 100 + r() * 300, 80 + r() * 200, 8, 0, 0, TAU); ctx.fill(); } }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 30, '#d8f2ff', 7, [0, 0, 1920, 1000])),
    ] };
  }

  // ================================================================ YUKON gold-mine ravine (muddy permafrost, an excavator)
  const mine = o => M2S.mine(o);
  function mineOld(o = {}) { const hor = 520, floor = 940;
    return { ambience: 'wind', vignette: 0.26, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#6a8ab0'], [0.6, '#b8c8d8'], [1, '#e8ecef']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { for (const [x, y, w, sd] of [[300, 120, 420, 8], [1200, 80, 500, 9]]) volCloud(ctx, ((x + t * 3) % 2600) - 300, y, w, sd, 'day'); }),
      L(-90, 0.3, S3.cached(ctx => { ridge(ctx, hor, 160, 71, '#6a7a6a', '#8a9480', false); forestBand(ctx, hor + 20, 50, 50, 90, 71, 'far'); S3.haze(ctx, hor - 160, hor + 40, '#d8dee4', 0.5); }, BOX, 1)),
      L(-75, 0.55, S3.cached(ctx => {   // the cut bank: layered frozen mud, ice lenses
        ctx.beginPath(); ctx.moveTo(-600, hor + 40); ctx.lineTo(700, hor + 60); ctx.lineTo(900, 820); ctx.lineTo(-600, 860); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, hor, 0, 860, [[0, '#6a5a44'], [0.5, '#4a3a2a'], [1, '#3a2e22']]); ctx.fill();
        ctx.save(); ctx.clip(); const r = rng(5); for (let k = 0; k < 14; k++) { const y = hor + 70 + k * 22; ctx.strokeStyle = k % 3 ? 'rgba(30,20,10,.3)' : 'rgba(180,220,240,.35)'; ctx.lineWidth = 3 + r() * 4; ctx.beginPath(); ctx.moveTo(-600, y); for (let x = -600; x < 900; x += 60) ctx.lineTo(x, y + (r() - 0.5) * 10); ctx.stroke(); } ctx.restore();
        ctx.fillStyle = lin(ctx, 0, 760, 0, 1300, [[0, '#5a4a36'], [0.4, '#6e5c44'], [1, '#3a2e22']]); ctx.fillRect(-600, 800, 3200, 600);
        const r2 = rng(8); for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse(-400 + r2() * 2800, 840 + r2() * 300, 60 + r2() * 160, 8 + r2() * 10, 0, 0, TAU); ctx.fillStyle = 'rgba(140,170,190,.35)'; ctx.fill(); }   // puddles
        // excavator (yellow) on the right
        ctx.save(); ctx.translate(1580, 820); K.slab(ctx, () => rr(ctx, -120, -110, 240, 110, 12), '#f2b81e', { depth: 10, side: '#a87a10', box: [-120, -110, 240, 110] }); ctx.fillStyle = '#2a3a4a'; rr(ctx, -80, -100, 90, 60, 6); ctx.fill(); ctx.fillStyle = '#1a1a1e'; rr(ctx, -150, 0, 300, 50, 25); ctx.fill();
        ctx.strokeStyle = '#d8a218'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-90, -80); ctx.lineTo(-300, -260); ctx.lineTo(-420, -60); ctx.stroke(); ctx.fillStyle = '#6a6a70'; ctx.beginPath(); ctx.moveTo(-460, -80); ctx.lineTo(-380, -80); ctx.lineTo(-400, 0); ctx.lineTo(-470, -20); ctx.fill(); ctx.restore();
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 16, '#ffffff', 5, [0, 200, 1920, 800])),
    ] };
  }

  // ================================================================ GIZA (desert, the Great Pyramid fresh and gleaming)
  const desert = o => M2S.desert(o);
  function desertOld(o = {}) { const hor = 640;
    return { ambience: 'wind', vignette: 0.2, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.55, shy: 0.2 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#2a6ac8'], [0.6, '#8ac0ec'], [1, '#f6e2b8']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => drawSun(ctx, 1500, 160, 56, t)),
      L(-85, 0.35, S3.cached(ctx => { const px = 960, py = hor + 20, W = 640, H = 470;
        ctx.beginPath(); ctx.moveTo(px - W / 2, py); ctx.lineTo(px - 40, py - H); ctx.lineTo(px + 40 - 40, py + 10); ctx.closePath(); ctx.fillStyle = lin(ctx, px - W / 2, 0, px, 0, [[0, '#fff2d0'], [1, '#f4d498']]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - 40, py - H); ctx.lineTo(px + W / 2, py - 10); ctx.lineTo(px, py + 10); ctx.closePath(); ctx.fillStyle = lin(ctx, px, 0, px + W / 2, 0, [[0, '#c8a060'], [1, '#9a7440']]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - 40, py - H); ctx.lineTo(px - 70, py - H + 50); ctx.lineTo(px - 6, py - H + 50); ctx.closePath(); ctx.fillStyle = '#ffe9a0'; ctx.fill();   // gilded capstone
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, px - 40, py - H + 20, 2, 120, [[0, 'rgba(255,240,180,.8)'], [1, 'rgba(255,240,180,0)']]); ctx.fillRect(px - 200, py - H - 120, 320, 300); ctx.restore();
        for (const [x, s] of [[1460, 0.45], [1700, 0.32]]) { ctx.save(); ctx.translate(x, hor + 20); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-320, 0); ctx.lineTo(-20, -470); ctx.lineTo(320, -10); ctx.closePath(); ctx.fillStyle = '#e0bc80'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-20, -470); ctx.lineTo(320, -10); ctx.lineTo(0, 10); ctx.closePath(); ctx.fillStyle = '#a8804a'; ctx.fill(); ctx.restore(); }
        S3.haze(ctx, hor - 160, hor + 30, '#f8e6c0', 0.35); }, BOX, 1.5)),
      L(-70, 0.7, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, hor + 10, 0, 1300, [[0, '#e8c890'], [0.4, '#f0d6a0'], [1, '#c8a060']]); ctx.fillRect(-600, hor + 10, 3200, 1500);
        const r = rng(3); for (let i = 0; i < 30; i++) { const x = -400 + r() * 2800, y = hor + 40 + Math.pow(r(), 1.3) * 500, w = 160 + r() * 400; ctx.beginPath(); ctx.ellipse(x, y, w, 14 + r() * 20, 0, Math.PI, 0); ctx.fillStyle = 'rgba(255,240,210,.55)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(x + 20, y + 3, w * 0.9, 10, 0, 0, Math.PI); ctx.fillStyle = 'rgba(160,110,60,.18)'; ctx.fill(); } }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 20, '#fff0c8', 5, [0, 300, 1920, 800])),
    ] };
  }

  // ================================================================ FLIGHT above the clouds (golden hour), cargo plane is an element
  function flight(o = {}) {
    return { ambience: 'wind', vignette: 0.24, noFit: true, worldHost: true, layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#1a3a7a'], [0.5, '#6a8ac8'], [0.85, '#f8c08a'], [1, '#ffe0b0']], 760), BOX, 1)),
      L(-98, 0.12, (ctx, t) => drawSun(ctx, 300, 640, 70, t)),
      L(-85, 0.3, (ctx, t) => { for (let k = 0; k < 7; k++) { const x = ((k * 420 - t * 40) % 2940 + 2940) % 2940 - 500; volCloud(ctx, x, 720 + (k % 3) * 30, 520, k + 2, 'day'); } }),
      L(-60, 0.8, (ctx, t) => { for (let k = 0; k < 6; k++) { const x = ((k * 520 - t * 160) % 3120 + 3120) % 3120 - 600; volCloud(ctx, x, 940 + (k % 2) * 40, 680, k + 11, 'day'); } }),
    ] };
  }

  const SS = Object.fromEntries(Object.entries({ tundra, iceCave, steppe, grada, airport, lab, rink, warehouse, mine, desert, flight }).map(([k, f]) => [k, o => { const fn = () => f(o); fn._outdoor = ['tundra', 'steppe', 'grada', 'rink', 'mine'].includes(k); return fn; }]));
  SS.drawPlane = M2S.drawPlane; SS.M2S = M2S; return SS;
}
