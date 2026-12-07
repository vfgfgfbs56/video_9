// msets2.mjs — v2 realistic places: soft aurora (blurred light rays), lit mountain ranges, soft snow drifts, the AIFA
// airport with real-looking airliners taking off / landing / taxiing, the Yukon gold mine with a 3D excavator, the
// stadium of the eliminated (clear 3D stadium seats), and Giza with stone-coursed pyramids and wind-shaped dunes.
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeMSets2(K, H) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp } = K; const S3 = K.scene3d;
  const { L, lin, rad, BOX, sky, STARS, drawStars, drawMoon, drawSun, volCloud, spruce, forestBand } = H;
  const ease = u => u * u * (3 - 2 * u);

  // ---------------------------------------------------------------- AURORA: vertical light rays at low resolution, upscaled (naturally soft), additive
  const AUR = createCanvas(560, 220), ag = AUR.getContext('2d');
  function aurora(ctx, t, o = {}) { const y0 = o.y ?? 60, a = o.a ?? 1, X0 = -400, Y0 = y0 - 260, SX = 2800 / 560, SY = 880 / 220;
    ag.setTransform(1, 0, 0, 1, 0, 0); ag.clearRect(0, 0, 560, 220); ag.globalCompositeOperation = 'lighter';
    for (const [k, col, amp, h, sp] of [[0, '90,255,170', 70, 300, 0.05], [1, '110,210,255', 50, 230, 0.07], [2, '200,120,255', 40, 170, 0.04]]) {
      const g = ag.createLinearGradient(0, 0, 0, -1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.06, `rgba(${col},${0.5 * a})`); g.addColorStop(0.3, `rgba(${col},${0.22 * a})`); g.addColorStop(1, `rgba(${col},0)`);
      for (let i = 0; i < 560; i += 2) { const x = X0 + i * SX; const yb = y0 + 140 + k * 60 + Math.sin(x * 0.004 + t * sp * 6 + k) * amp + Math.sin(x * 0.011 - t * sp * 4) * amp * 0.4;
        const ray = 0.45 + 0.55 * Math.pow(Math.abs(Math.sin(x * 0.021 + t * 0.6 + k * 2) * Math.sin(x * 0.0071 - t * 0.25 + k)), 0.6), hh = h * (0.7 + 0.5 * Math.sin(x * 0.006 + t * 0.2 + k));
        ag.setTransform(1, 0, 0, hh / SY, i, (yb - Y0) / SY); ag.globalAlpha = ray; ag.fillStyle = g; ag.fillRect(0, -1, 2.2, 1); } }
    ag.setTransform(1, 0, 0, 1, 0, 0); ag.globalAlpha = 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha *= 0.95;
    const sc = Math.hypot(ctx.getTransform().a, ctx.getTransform().b); ctx.filter = `blur(${Math.max(2, 10 * sc)}px)`; ctx.drawImage(AUR, X0, Y0, 2800, 880); ctx.restore(); }

  // ---------------------------------------------------------------- MOUNTAINS: lit face / shadow face, snow caps with gullies, aerial haze
  function mountains(ctx, yb, o = {}) { const r = rng(o.seed ?? 3), n = o.n ?? 9, P = o.pal, lightR = o.lightRight ?? true; const peaks = [];
    for (let i = 0; i < n; i++) peaks.push({ x: -500 + (i + r() * 0.8) * (3000 / n), h: (o.h0 ?? 140) + r() * ((o.h1 ?? 280) - (o.h0 ?? 140)), w: 220 + r() * 220 });
    peaks.sort((a, b) => a.h - b.h);
    for (const p of peaks) { const ax = p.x, ay = yb - p.h, wl = p.w, wr = p.w * (0.8 + r() * 0.4), mx = ax + (r() - 0.5) * 50;
      const edgeL = [], edgeR = []; for (let k = 1; k <= 7; k++) { const u = k / 7; edgeL.push([ax - wl * u + (r() - 0.5) * 14 * u, ay + p.h * Math.pow(u, 0.85) + (r() - 0.5) * 16 * u]); edgeR.push([ax + wr * u + (r() - 0.5) * 14 * u, ay + p.h * Math.pow(u, 0.9) + (r() - 0.5) * 16 * u]); }
      const mid = []; for (let k = 1; k <= 6; k++) { const u = k / 6; mid.push([ax + (mx - ax) * u + Math.sin(u * 5 + p.x) * 14, ay + (p.h + 60) * u]); }
      const faceL = () => { ctx.beginPath(); ctx.moveTo(ax, ay); edgeL.forEach(q => ctx.lineTo(...q)); ctx.lineTo(edgeL[6][0], yb + 80); ctx.lineTo(mx, yb + 80); for (let k = mid.length - 1; k >= 0; k--) ctx.lineTo(...mid[k]); ctx.closePath(); };
      const faceR = () => { ctx.beginPath(); ctx.moveTo(ax, ay); mid.forEach(q => ctx.lineTo(...q)); ctx.lineTo(mx, yb + 80); ctx.lineTo(edgeR[6][0], yb + 80); for (let k = edgeR.length - 1; k >= 0; k--) ctx.lineTo(...edgeR[k]); ctx.closePath(); };
      const [lit, dark] = lightR ? [faceR, faceL] : [faceL, faceR];
      dark(); ctx.fillStyle = lin(ctx, 0, ay, 0, yb + 40, [[0, P.shad], [1, shade(P.shad, -0.12)]]); ctx.fill();
      lit(); ctx.fillStyle = lin(ctx, 0, ay, 0, yb + 40, [[0, P.lit], [1, shade(P.lit, -0.18)]]); ctx.fill();
      // snow cap with gullies
      const sl = ay + p.h * (0.38 + r() * 0.14);
      for (const [fn, col] of [[lit, P.snow], [dark, P.snowShad]]) { ctx.save(); fn(); ctx.clip(); ctx.beginPath(); ctx.moveTo(ax - wl - 40, ay - 40); ctx.lineTo(ax + wr + 40, ay - 40);
        for (let x = ax + wr + 40; x >= ax - wl - 40; x -= 14) ctx.lineTo(x, sl + Math.sin(x * 0.09 + p.x) * 14 + (Math.sin(x * 0.27) > 0.7 ? 18 + r() * 22 : 0) + Math.abs(x - ax) * 0.25); ctx.closePath();
        ctx.fillStyle = lin(ctx, 0, ay, 0, sl + 80, [[0, col], [1, rgba(col, 0.75)]]); ctx.fill();
        ctx.strokeStyle = rgba(shade(P.shad, -0.2), 0.25); ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const sx = ax + (r() - 0.5) * (wl + wr) * 0.8; ctx.beginPath(); ctx.moveTo(sx, ay + Math.abs(sx - ax) * 0.9); ctx.lineTo(sx + (r() - 0.5) * 30, yb); ctx.stroke(); }
        ctx.restore(); }
    }
    S3.haze(ctx, yb - (o.h1 ?? 280), yb + 40, P.haze, o.hazeA ?? 0.45); }

  // ---------------------------------------------------------------- SNOW FIELD: soft drifts (blurred lights and shadows), sastrugi ripples, glints
  function snowField(ctx, top, pal, seed = 5) { ctx.fillStyle = lin(ctx, 0, top, 0, 1300, pal.ground); ctx.fillRect(-600, top, 3200, 1500);
    const r = rng(seed); ctx.save(); ctx.filter = 'blur(10px)';
    for (let i = 0; i < 26; i++) { const x = -400 + r() * 2800, y = top + 30 + Math.pow(r(), 1.3) * 520, w = 180 + r() * 420, hh = 18 + r() * 30 * (y - top) / 400;
      ctx.beginPath(); ctx.ellipse(x - w * 0.08, y - hh * 0.4, w, hh, 0, 0, TAU); ctx.fillStyle = pal.driftLit; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + w * 0.1, y + hh * 0.6, w * 0.95, hh * 0.7, 0, 0, TAU); ctx.fillStyle = pal.driftShad; ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = pal.ripple; ctx.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const x = -400 + r() * 2800, y = top + 20 + Math.pow(r(), 1.2) * 560, w = 40 + r() * 140; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.5, y - 4 - r() * 4, x + w, y + (r() - 0.5) * 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 260; i++) { const y = top + Math.pow(r(), 1.5) * 560; circ(ctx, -400 + r() * 2800, y, 0.6 + r() * 1.4 * (y - top) / 300); ctx.fill(); } }

  // ================================================================ AIRLINER (side view, facing right), cached per livery and gear
  const PL = new Map();
  function airliner(livery = '#0a6a4a', gear = true) { const key = livery + gear; if (PL.has(key)) return PL.get(key);
    const Lf = 600, hg = 64, OX = 40, OY = 170, W = 700, H = 280, cv = createCanvas(W * 2, H * 2), g = cv.getContext('2d'); g.scale(2, 2); g.translate(OX, OY);
    // far wing + engine (darker), behind the fuselage
    g.beginPath(); g.moveTo(250, -20); g.lineTo(380, -28); g.lineTo(300, -70); g.lineTo(270, -70); g.closePath(); g.fillStyle = '#8a929c'; g.fill();
    // tail fin + stabiliser
    g.beginPath(); g.moveTo(10, -hg * 0.55); g.lineTo(-24, -hg * 2.2); g.lineTo(28, -hg * 2.2); g.lineTo(110, -hg * 0.62); g.closePath(); g.fillStyle = lin(g, 0, -hg * 2.2, 60, -hg * 0.5, [[0, shade(livery, 0.25)], [0.6, livery], [1, shade(livery, -0.3)]]); g.fill();
    g.beginPath(); g.arc(30, -hg * 1.45, 16, 0, TAU); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); g.beginPath(); g.arc(30, -hg * 1.45, 9, 0, TAU); g.fillStyle = shade(livery, -0.1); g.fill();
    // fuselage
    const fus = () => { g.beginPath(); g.moveTo(0, -hg * 0.62); g.lineTo(Lf - 70, -hg * 0.5); g.bezierCurveTo(Lf - 20, -hg * 0.46, Lf + 4, -hg * 0.1, Lf, hg * 0.08); g.bezierCurveTo(Lf - 6, hg * 0.4, Lf - 40, hg * 0.5, Lf - 90, hg * 0.5); g.lineTo(110, hg * 0.5); g.quadraticCurveTo(40, hg * 0.4, 0, -hg * 0.3); g.closePath(); };
    fus(); g.fillStyle = lin(g, 0, -hg * 0.62, 0, hg * 0.5, [[0, '#ffffff'], [0.35, '#f0f3f6'], [0.62, '#d4dae2'], [0.8, '#9aa4b0'], [1, '#6a7480']]); g.fill();
    g.save(); fus(); g.clip();
    g.fillStyle = livery; g.fillRect(-10, -hg * 0.06, Lf + 20, hg * 0.1); g.fillStyle = shade(livery, 0.3); g.fillRect(-10, hg * 0.06, Lf + 20, hg * 0.04);   // cheat line
    g.fillStyle = lin(g, 0, -hg * 0.62, 0, -hg * 0.4, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, -hg * 0.62, Lf, hg * 0.22);   // sky highlight
    for (let x = 90; x < Lf - 90; x += 13) { g.beginPath(); rr(g, x, -hg * 0.28, 7, 10, 3); g.fillStyle = '#1e2a3a'; g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 1, -hg * 0.27, 2, 4); }
    for (const x of [72, Lf - 112]) { g.beginPath(); rr(g, x, -hg * 0.38, 18, 40, 4); g.strokeStyle = 'rgba(60,70,80,.45)'; g.lineWidth = 1.4; g.stroke(); }
    g.restore();
    g.beginPath(); g.moveTo(Lf - 52, -hg * 0.3); g.lineTo(Lf - 22, -hg * 0.3); g.lineTo(Lf - 12, -hg * 0.14); g.lineTo(Lf - 52, -hg * 0.14); g.closePath(); g.fillStyle = lin(g, Lf - 52, -hg * 0.3, Lf - 12, -hg * 0.14, [[0, '#2a3a52'], [1, '#0e1624']]); g.fill();   // cockpit
    g.beginPath(); g.moveTo(Lf - 48, -hg * 0.28); g.lineTo(Lf - 30, -hg * 0.28); g.lineTo(Lf - 34, -hg * 0.2); g.closePath(); g.fillStyle = 'rgba(180,220,255,.5)'; g.fill();
    g.beginPath(); g.ellipse(40, -hg * 0.56, 70, 7, 0, 0, TAU); g.fillStyle = shade(livery, -0.2); g.fill();   // stabiliser
    // near wing + engine
    g.beginPath(); g.moveTo(250, hg * 0.3); g.lineTo(330, hg * 0.32); g.lineTo(230, hg * 1.35); g.lineTo(196, hg * 1.35); g.closePath(); g.fillStyle = lin(g, 200, 0, 330, 0, [[0, '#c8d0d8'], [1, '#7a848e']]); g.fill();
    g.beginPath(); rr(g, 258, hg * 0.5, 96, 40, 20); g.fillStyle = lin(g, 0, hg * 0.5, 0, hg * 0.5 + 40, [[0, '#f4f6f8'], [0.5, '#c4ccd4'], [1, '#6a7480']]); g.fill();
    g.beginPath(); g.ellipse(352, hg * 0.5 + 20, 7, 19, 0, 0, TAU); g.fillStyle = '#1a1e26'; g.fill(); g.fillStyle = livery; g.fillRect(270, hg * 0.5 + 6, 50, 5);
    if (gear) { for (const [x, n] of [[Lf - 90, 1], [300, 2]]) { g.fillStyle = '#4a4e56'; g.fillRect(x - 3, hg * 0.5, 6, 46); for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x - (n - 1) * 12 + k * 24, hg * 0.5 + 50, 13, 0, TAU); g.fillStyle = rad(g, x - 4, hg * 0.5 + 46, 1, 14, [[0, '#4a4e56'], [1, '#111318']]); g.fill(); } } }
    const res = { cv, OX, OY, W, H, Lf }; PL.set(key, res); return res; }
  const drawPlane = (ctx, x, y, s, rot = 0, liv, gear = true, flip = false, alpha = 1) => { const p = airliner(liv, gear); ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip ? -s : s, s); ctx.drawImage(p.cv, -p.OX - p.Lf / 2, -p.OY, p.W, p.H); ctx.restore(); };

  // ================================================================ AIFA AIRPORT: terminal + tower, runway with take-offs and landings, taxiing jet, apron
  function airport(o = {}) { const hor = 600, floor = 940, rw = hor + 46;
    const PAL_M = { lit: '#a8b4c8', shad: '#7a88a4', snow: '#f4f8fc', snowShad: '#c8d4e6', haze: '#dce8f4' };
    return { ambience: 'city', vignette: 0.14, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.55, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#2f6fc8'], [0.55, '#8cc0ee'], [1, '#eaf3fa']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawSun(ctx, 1660, 130, 46, t); for (const [x, y, w, sd] of [[200, 150, 380, 2], [1000, 90, 460, 4]]) volCloud(ctx, ((x + t * 5) % 2600) - 300, y, w, sd, 'day');
        // high cruising jets with contrails
        for (const [ph, y, s, dir] of [[0, 210, 0.12, 1], [0.55, 140, 0.09, -1], [0.3, 300, 0.15, -1], [0.85, 95, 0.07, 1]]) { const u = ((t * 0.035 + ph) % 1.3) - 0.15, x = dir > 0 ? -300 + u * 2600 : 2300 - u * 2600;
          ctx.save(); ctx.strokeStyle = lin(ctx, x - dir * 500, 0, x, 0, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.7)']]); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - dir * 500, y + 2); ctx.lineTo(x - dir * 30, y); ctx.stroke(); ctx.restore();
          drawPlane(ctx, x, y, s, 0, '#c8202c', false, dir < 0); } }),
      L(-92, 0.22, S3.cached(ctx => mountains(ctx, hor - 10, { seed: 51, n: 7, h0: 80, h1: 240, pal: PAL_M, hazeA: 0.55 }), BOX, 1)),
      L(-84, 0.4, S3.cached(ctx => {   // terminal: long glass building with a wavy roof, jet bridges, control tower
        const y0 = hor - 120; S3.contact?.(ctx, 700, hor + 30, 1300);
        ctx.fillStyle = lin(ctx, 0, y0, 0, hor + 30, [[0, '#cdd6e2'], [1, '#8a96a8']]); ctx.fillRect(-120, y0 + 20, 1600, hor + 30 - y0 - 20);
        ctx.fillStyle = lin(ctx, 0, y0 + 30, 0, hor + 20, [[0, '#5a8ac0'], [0.5, '#2a5a90'], [1, '#18365c']]); ctx.fillRect(-100, y0 + 34, 1560, hor + 14 - y0 - 34);
        ctx.save(); ctx.beginPath(); ctx.rect(-100, y0 + 34, 1560, hor + 14 - y0 - 34); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 6; k++) { const x = -100 + k * 300; ctx.beginPath(); ctx.moveTo(x, y0 + 34); ctx.lineTo(x + 120, y0 + 34); ctx.lineTo(x + 40, hor + 20); ctx.lineTo(x - 80, hor + 20); ctx.closePath(); ctx.fillStyle = 'rgba(200,230,255,.16)'; ctx.fill(); }
        ctx.fillStyle = 'rgba(255,240,200,.08)'; for (let x = -100; x < 1460; x += 36) ctx.fillRect(x + 4, y0 + 60, 26, 60); ctx.restore();
        ctx.strokeStyle = 'rgba(230,240,250,.55)'; ctx.lineWidth = 2; for (let x = -100; x <= 1460; x += 36) { ctx.beginPath(); ctx.moveTo(x, y0 + 34); ctx.lineTo(x, hor + 14); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-100, y0 + 76); ctx.lineTo(1460, y0 + 76); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-140, y0 + 36); for (let x = -140; x <= 1500; x += 20) ctx.lineTo(x, y0 + 10 - Math.sin(x * 0.009) * 16); ctx.lineTo(1500, y0 + 40); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y0 - 10, 0, y0 + 40, [[0, '#ffffff'], [1, '#b8c2d0']]); ctx.fill();
        ctx.fillStyle = 'rgba(20,30,50,.25)'; ctx.fillRect(-120, y0 + 36, 1600, 8);
        // jet bridges
        for (const x of [180, 640, 1100]) { ctx.fillStyle = lin(ctx, 0, hor - 40, 0, hor - 6, [[0, '#e8ecf2'], [1, '#8a94a4']]); ctx.beginPath(); ctx.moveTo(x, hor - 40); ctx.lineTo(x + 170, hor - 28); ctx.lineTo(x + 170, hor - 2); ctx.lineTo(x, hor - 12); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a6472'; ctx.fillRect(x + 150, hor - 4, 8, 36); }
        // parked airliners at the gates (nose-in, seen from the side, small)
        drawPlane(ctx, 470, hor + 30, 0.42, 0, '#0a6a4a', true, true); drawPlane(ctx, 1010, hor + 34, 0.44, 0, '#1a4a9a', true, true);
        // control tower
        const tx = 1640; ctx.fillStyle = lin(ctx, tx - 34, 0, tx + 34, 0, [[0, '#f2f4f8'], [0.6, '#c8d0dc'], [1, '#8a96a8']]); ctx.beginPath(); ctx.moveTo(tx - 30, hor + 30); ctx.lineTo(tx - 22, hor - 370); ctx.lineTo(tx + 22, hor - 370); ctx.lineTo(tx + 30, hor + 30); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(tx - 80, hor - 372); ctx.lineTo(tx + 80, hor - 372); ctx.lineTo(tx + 66, hor - 440); ctx.lineTo(tx - 66, hor - 440); ctx.closePath(); ctx.fillStyle = lin(ctx, tx - 80, 0, tx + 80, 0, [[0, '#4a7ab0'], [0.4, '#a8d4f4'], [1, '#2a4a78']]); ctx.fill();
        ctx.fillStyle = '#e8ecf2'; ctx.fillRect(tx - 88, hor - 378, 176, 10); ctx.fillRect(tx - 72, hor - 452, 144, 14); ctx.fillStyle = '#c8202c'; ctx.fillRect(tx - 2, hor - 500, 4, 50);
        S3.haze(ctx, hor - 140, hor + 30, '#e6eef6', 0.22);
      }, BOX, 1.5)),
      // runway (between terminal and apron) with a take-off and a landing on loops
      L(-78, 0.5, (ctx, t) => {
        ctx.fillStyle = lin(ctx, 0, rw - 22, 0, rw + 26, [[0, '#5a5e66'], [1, '#43464c']]); ctx.fillRect(-600, rw - 22, 3200, 48); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let x = -600; x < 2600; x += 90) ctx.fillRect(x, rw, 50, 3);
        ctx.fillStyle = '#9aa29a'; ctx.fillRect(-600, rw - 30, 3200, 8); ctx.fillStyle = '#8a9a7a'; ctx.fillRect(-600, rw + 26, 3200, 14);
        // ONE big airliner lands during the scene: approach from the right, flare, touchdown with tyre smoke, long roll-out braking to a stop
        { const T = t - 0.3, gY = rw + 14, TD = 4.2; let x, alt, rot, sc;
          if (T < TD) { const u = clamp(T / TD); x = 2500 - u * 1000; alt = Math.pow(1 - u, 1.35) * 420; rot = 0.04 + 0.05 * Math.sin(Math.PI * clamp((u - 0.7) / 0.3)); sc = 0.55 + 0.25 * u; }
          else { const v = T - TD; x = 1500 - 1180 * (1 - Math.exp(-v / 2.6)); alt = 0; rot = 0.07 * Math.exp(-v * 3); sc = 0.8; }
          const gb = 88 * sc, y = gY - gb - alt;
          ctx.save(); ctx.filter = 'blur(8px)'; ctx.beginPath(); ctx.ellipse(x - 20 * sc, gY + 4, 290 * sc, 14 * sc, 0, 0, TAU); ctx.fillStyle = `rgba(20,24,30,${0.35 * clamp(1 - alt / 420)})`; ctx.fill(); ctx.restore();
          drawPlane(ctx, x, y, sc, rot, '#0a6a4a', true, true);
          if (T > TD - 0.05 && T < TD + 2.6) { const v = T - TD; ctx.save(); ctx.filter = 'blur(10px)'; for (const gx of [-80, 160]) for (let k = 0; k < 5; k++) { const age = v - k * 0.12; if (age < 0) continue; const r = 18 + age * 70, a = 0.55 * clamp(1 - age / 2.2);
            circ(ctx, x + gx * sc + age * 160 + k * 20, gY - 6 - age * 18, r); ctx.fillStyle = `rgba(235,235,238,${a})`; ctx.fill(); } ctx.restore(); } }
      }),
      L(-72, 0.62, (ctx, t) => {   // apron (cached look) + a jet taxiing slowly behind the characters
        ctx.fillStyle = lin(ctx, 0, rw + 40, 0, 1300, [[0, '#9ea0a6'], [0.35, '#bcbec2'], [1, '#86888e']]); ctx.fillRect(-600, rw + 40, 3200, 1500);
        ctx.strokeStyle = 'rgba(60,62,70,.25)'; ctx.lineWidth = 2; for (let k = 0; k < 9; k++) { const y = rw + 60 + Math.pow(k / 8, 1.7) * 640; ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(2600, y); ctx.stroke(); }
        for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(960 + k * 90, rw + 40); ctx.lineTo(960 + k * 420, 1300); ctx.stroke(); }
        ctx.strokeStyle = '#f2c83a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-600, rw + 120); ctx.bezierCurveTo(600, rw + 110, 1100, rw + 140, 2600, rw + 100); ctx.stroke();
      }),
      L(-60, 0.8, S3.cached(ctx => {   // foreground apron edge: markings, a baggage tug, cones
        ctx.strokeStyle = '#f2d23a'; ctx.lineWidth = 9; ctx.setLineDash([70, 44]); ctx.beginPath(); ctx.moveTo(-600, floor + 70); ctx.lineTo(2600, floor + 60); ctx.stroke(); ctx.setLineDash([]);
        for (const x of [560, 1780]) { ctx.save(); ctx.translate(x, floor + 10); S3.contact?.(ctx, 0, 0, 40); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(0, -54); ctx.lineTo(18, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, -18, 0, 18, 0, [[0, '#ff8a3a'], [1, '#c8501a']]); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-9, -30, 18, 7); ctx.restore(); }
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 14, '#fff6e0', 5, [0, 300, 1920, 700])),
    ] };
  }

  // ================================================================ EXCAVATOR (3D look, animated dig cycle). origin = ground under the tracks, facing left
  function excavator(ctx, t, o = {}) { const s = o.s ?? 1; ctx.save(); ctx.scale((o.flip ? -1 : 1) * s, s);
    const Y = '#f2b21c', YD = '#b07a0c', cyc = Math.sin(t * 0.6), boomA = -0.55 + cyc * 0.12, armA = 1.25 + Math.sin(t * 0.6 + 0.8) * 0.25, bucA = 0.9 + Math.sin(t * 0.6 + 1.6) * 0.4;
    ctx.save(); ctx.filter = 'blur(12px)'; ctx.beginPath(); ctx.ellipse(40, 4, 300, 26, 0, 0, TAU); ctx.fillStyle = 'rgba(10,8,4,.45)'; ctx.fill(); ctx.restore();
    // tracks
    const tr = () => { ctx.beginPath(); rr(ctx, -220, -84, 480, 84, 42); };
    tr(); ctx.fillStyle = lin(ctx, 0, -84, 0, 0, [[0, '#3a3c40'], [0.4, '#222428'], [1, '#101114']]); ctx.fill();
    ctx.save(); tr(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; for (let x = -220 + ((t * 0) % 24); x < 270; x += 24) { ctx.beginPath(); ctx.moveTo(x, -84); ctx.lineTo(x + 6, -76); ctx.moveTo(x, -8); ctx.lineTo(x + 6, 0); ctx.stroke(); } ctx.restore();
    for (let k = 0; k < 6; k++) { const x = -170 + k * 76; ctx.beginPath(); ctx.arc(x, -42, k === 0 || k === 5 ? 34 : 18, 0, TAU); ctx.fillStyle = rad(ctx, x - 6, -48, 2, 34, [[0, '#8a8c92'], [0.6, '#4a4c52'], [1, '#1e2024']]); ctx.fill(); }
    ctx.fillStyle = lin(ctx, 0, -100, 0, -80, [[0, '#5a5c62'], [1, '#2a2c30']]); ctx.fillRect(-150, -104, 330, 24);
    // upper house
    const house = () => { ctx.beginPath(); ctx.moveTo(-200, -108); ctx.lineTo(200, -108); ctx.lineTo(210, -230); ctx.lineTo(-120, -236); ctx.quadraticCurveTo(-210, -234, -214, -170); ctx.closePath(); };
    house(); ctx.fillStyle = lin(ctx, 0, -236, 0, -108, [[0, shade(Y, 0.25)], [0.5, Y], [1, YD]]); ctx.fill();
    ctx.save(); house(); ctx.clip(); ctx.fillStyle = lin(ctx, -214, 0, 210, 0, [[0, 'rgba(255,255,255,.18)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.25)']]); ctx.fillRect(-220, -240, 440, 140);
    ctx.strokeStyle = 'rgba(80,50,0,.35)'; ctx.lineWidth = 2; for (let x = 40; x < 200; x += 14) { ctx.beginPath(); ctx.moveTo(x, -200); ctx.lineTo(x, -150); ctx.stroke(); } ctx.restore();   // engine grille
    ctx.fillStyle = '#22252a'; ctx.fillRect(-200, -122, 400, 14);
    ctx.fillStyle = lin(ctx, 0, -236, 0, -224, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(-120, -236, 330, 12);
    ctx.font = '700 22px "Nunito-Black"'; ctx.fillStyle = '#2a2a2a'; ctx.fillText('YUKON 360', 40, -130);
    // cab (glass)
    const cab = () => { ctx.beginPath(); ctx.moveTo(-190, -230); ctx.lineTo(-190, -372); ctx.quadraticCurveTo(-188, -386, -172, -386); ctx.lineTo(-70, -386); ctx.lineTo(-50, -232); ctx.closePath(); };
    cab(); ctx.fillStyle = lin(ctx, 0, -386, 0, -230, [[0, '#3a3e46'], [1, '#22252a']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-178, -244); ctx.lineTo(-178, -366); ctx.lineTo(-82, -372); ctx.lineTo(-66, -246); ctx.closePath(); ctx.fillStyle = lin(ctx, -178, -372, -66, -244, [[0, '#8ab4d8'], [0.5, '#3a5a7a'], [1, '#1a2a3a']]); ctx.fill();
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(-160, -372); ctx.lineTo(-130, -372); ctx.lineTo(-170, -244); ctx.lineTo(-200, -244); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(); ctx.restore();
    ctx.fillStyle = Y; ctx.fillRect(-196, -392, 134, 10);
    // boom → arm → bucket with hydraulic rams
    const P0 = [-120, -220], bl = 300, al = 230; const P1 = [P0[0] + Math.cos(Math.PI + boomA) * bl * -1 * -1, 0]; // placeholder
    const B1 = [P0[0] - Math.cos(boomA) * bl, P0[1] + Math.sin(boomA) * bl], A1 = [B1[0] - Math.cos(armA) * al * 0.35, B1[1] + Math.sin(armA) * al];
    const beam = (a, b, w0, w1) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), nx = -dy / d, ny = dx / d; ctx.beginPath(); ctx.moveTo(a[0] + nx * w0, a[1] + ny * w0); ctx.lineTo(b[0] + nx * w1, b[1] + ny * w1); ctx.lineTo(b[0] - nx * w1, b[1] - ny * w1); ctx.lineTo(a[0] - nx * w0, a[1] - ny * w0); ctx.closePath();
      ctx.fillStyle = lin(ctx, a[0] + nx * w0, a[1] + ny * w0, a[0] - nx * w0, a[1] - ny * w0, [[0, shade(Y, 0.3)], [0.45, Y], [1, YD]]); ctx.fill(); ctx.strokeStyle = 'rgba(60,40,0,.4)'; ctx.lineWidth = 2; ctx.stroke(); };
    const ram = (a, b) => { ctx.lineCap = 'round'; ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55); ctx.stroke(); ctx.strokeStyle = lin(ctx, a[0], a[1] - 6, a[0], a[1] + 6, [[0, '#f4f6fa'], [1, '#8a9098']]); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5); ctx.lineTo(...b); ctx.stroke(); };
    ram([-140, -150], [(P0[0] + B1[0]) / 2, (P0[1] + B1[1]) / 2 + 10]);
    beam(P0, B1, 30, 22); ram([(P0[0] + B1[0]) / 2 - 10, (P0[1] + B1[1]) / 2 - 24], [B1[0] + 10, B1[1] - 20]);
    beam(B1, A1, 20, 14);
    ctx.save(); ctx.translate(...A1); ctx.rotate(bucA); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-70, 10, -80, 60); ctx.lineTo(-20, 80); ctx.quadraticCurveTo(14, 40, 0, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, -80, 0, 10, 0, [[0, '#4a4c52'], [1, '#7a7c84']]); ctx.fill();
    ctx.fillStyle = '#c8cad0'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-76 + k * 15, 60 + k * 5); ctx.lineTo(-84 + k * 15, 76 + k * 5); ctx.lineTo(-68 + k * 15, 66 + k * 5); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#5a4630'; ctx.beginPath(); ctx.ellipse(-44, 30, 26, 14, 0.3, 0, TAU); ctx.fill(); ctx.restore();
    for (const p of [P0, B1, A1]) { ctx.beginPath(); ctx.arc(...p, 11, 0, TAU); ctx.fillStyle = rad(ctx, p[0] - 3, p[1] - 3, 1, 12, [[0, '#d8dae0'], [1, '#3a3c40']]); ctx.fill(); }
    ctx.restore(); }

  // ================================================================ YUKON GOLD MINE: spruce hills, terraced permafrost cut, muddy floor with puddles, excavator
  function mine(o = {}) { const hor = 520, floor = 940;
    const PAL_M = { lit: '#8a9a94', shad: '#5e6e70', snow: '#eef2f4', snowShad: '#b8c4cc', haze: '#d4dce2' };
    return { ambience: 'wind', vignette: 0.26, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#5a7aa4'], [0.6, '#aebccc'], [1, '#e2e6ea']], hor + 40), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { for (const [x, y, w, sd] of [[300, 110, 440, 8], [1200, 70, 520, 9], [2000, 140, 400, 6]]) volCloud(ctx, ((x + t * 3) % 2600) - 300, y, w, sd, 'day'); }),
      L(-92, 0.22, S3.cached(ctx => mountains(ctx, hor - 20, { seed: 71, n: 8, h0: 120, h1: 300, pal: PAL_M, lightRight: false }), BOX, 1)),
      L(-86, 0.35, S3.cached(ctx => { // green-grey hills covered in spruce
        ctx.beginPath(); ctx.moveTo(-600, hor + 90); for (let x = -600; x <= 2600; x += 30) ctx.lineTo(x, hor + 10 - Math.sin(x * 0.003 + 1) * 40 - Math.sin(x * 0.011) * 12); ctx.lineTo(2600, hor + 200); ctx.lineTo(-600, hor + 200); ctx.closePath();
        ctx.fillStyle = lin(ctx, 0, hor - 40, 0, hor + 120, [[0, '#5e7262'], [1, '#3e5244']]); ctx.fill(); forestBand(ctx, hor + 40, 150, 40, 90, 73, 'far'); forestBand(ctx, hor + 70, 90, 70, 130, 74, 'day');
        S3.haze(ctx, hor - 60, hor + 80, '#cfd8de', 0.35); }, BOX, 1.5)),
      L(-75, 0.55, S3.cached(ctx => {   // the terraced cut bank (permafrost): benches with lit tops and dark faces, ice lenses, then the muddy pit floor
        const r = rng(5);
        for (let k = 0; k < 4; k++) { const yT = hor + 80 + k * 70, x1 = 300 + k * 160;
          ctx.beginPath(); ctx.moveTo(-600, yT); ctx.lineTo(x1, yT + 6); ctx.lineTo(x1 + 50, yT + 26); ctx.lineTo(-600, yT + 24); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, yT, 0, yT + 26, [[0, '#a89070'], [1, '#7a6448']]); ctx.fill();   // bench top
          ctx.beginPath(); ctx.moveTo(-600, yT + 24); ctx.lineTo(x1 + 50, yT + 26); ctx.lineTo(x1 + 130, yT + 76); ctx.lineTo(-600, yT + 76); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, yT + 24, 0, yT + 76, [[0, '#5a4632'], [1, '#3a2c1e']]); ctx.fill();   // bench face
          ctx.save(); ctx.clip(); for (let j = 0; j < 4; j++) { const yy = yT + 34 + j * 10; ctx.strokeStyle = j % 2 ? 'rgba(20,12,4,.35)' : 'rgba(190,225,240,.45)'; ctx.lineWidth = 2 + r() * 3; ctx.beginPath(); ctx.moveTo(-600, yy); for (let x = -600; x < x1 + 140; x += 40) ctx.lineTo(x, yy + (r() - 0.5) * 6); ctx.stroke(); }
          for (let j = 0; j < 30; j++) { ctx.fillStyle = 'rgba(20,10,2,.35)'; ctx.fillRect(-600 + r() * (x1 + 700), yT + 26 + r() * 40, 2, 10 + r() * 20); } ctx.restore(); }
        // pit floor: mud with gravel, tyre tracks, puddles reflecting the sky
        ctx.fillStyle = lin(ctx, 0, hor + 330, 0, 1300, [[0, '#6a5640'], [0.4, '#7a6448'], [1, '#4a3a2a']]); ctx.fillRect(-600, hor + 170, 3200, 1500);
        ctx.beginPath(); ctx.moveTo(800, hor + 360); for (let x = 800; x <= 2600; x += 30) ctx.lineTo(x, hor + 300 + Math.sin(x * 0.01) * 10); ctx.lineTo(2600, hor + 360); ctx.closePath(); ctx.fillStyle = '#5a4a36'; ctx.fill();
        for (let i = 0; i < 900; i++) { const y = hor + 360 + Math.pow(r(), 1.2) * 560; ctx.fillStyle = r() < 0.5 ? 'rgba(30,20,10,.4)' : 'rgba(200,180,150,.35)'; circ(ctx, -600 + r() * 3200, y, 0.8 + r() * 2.6 * (y - hor) / 400); ctx.fill(); }
        ctx.strokeStyle = 'rgba(40,28,16,.4)'; ctx.lineWidth = 10; for (const dx of [0, 60]) { ctx.beginPath(); ctx.moveTo(-600, 1010 + dx * 0.3); ctx.bezierCurveTo(400, 960 + dx, 900, 900 + dx * 0.5, 1700, 880 + dx * 0.4); ctx.stroke(); }
        for (let i = 0; i < 12; i++) { const x = -300 + r() * 2400, y = hor + 400 + Math.pow(r(), 1.1) * 480, w = 70 + r() * 170, h = 8 + r() * 12 * (y - hor) / 400;
          ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, TAU); ctx.fillStyle = lin(ctx, 0, y - h, 0, y + h, [[0, '#c8d6e4'], [0.5, '#8aa0b8'], [1, '#5a6e86']]); ctx.fill();
          ctx.strokeStyle = 'rgba(40,30,20,.45)'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - h * 0.2, w * 0.3, 1.5, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); }
        // a few spruces on the right edge of the pit
        for (const [x, h, sd] of [[1880, 300, 3], [2020, 380, 6], [-120, 340, 9]]) { S3.contact?.(ctx, x, hor + 330, 80); spruce(ctx, x, hor + 340, h, sd, 'day'); }
      }, BOX, 1.5)),
      L(-62, 0.75, (ctx, t) => excavator(ctx, t, { s: 0.6, flip: false, ...(o.exc ?? {}) }), { x: 1500, y: 790 }),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 16, '#ffffff', 5, [0, 200, 1920, 800])),
    ] };
  }

  // ================================================================ GRADA: a real little stadium — concrete steps, rows of plastic bucket seats, railings, floodlights
  function grada(o = {}) { const ROWS = [456, 626, 796];
    const PAL_M = { lit: '#2a3a68', shad: '#1a2650', snow: '#8a9ac8', snowShad: '#5a6aa0', haze: '#16244c' };
    const seat = (ctx, x, y, col) => { const back = () => { ctx.beginPath(); ctx.moveTo(x - 44, y - 8); ctx.lineTo(x - 40, y - 82); ctx.quadraticCurveTo(x, y - 96, x + 40, y - 82); ctx.lineTo(x + 44, y - 8); ctx.closePath(); };
      back(); ctx.fillStyle = lin(ctx, x - 44, 0, x + 44, 0, [[0, shade(col, 0.25)], [0.4, col], [1, shade(col, -0.35)]]); ctx.fill();
      ctx.save(); back(); ctx.clip(); ctx.fillStyle = lin(ctx, 0, y - 96, 0, y - 60, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(x - 50, y - 100, 100, 40); ctx.fillStyle = 'rgba(240,248,255,.85)'; ctx.beginPath(); ctx.ellipse(x, y - 88, 34, 5, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(x - 46, y - 10); ctx.lineTo(x + 46, y - 10); ctx.lineTo(x + 40, y + 6); ctx.lineTo(x - 40, y + 6); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y - 10, 0, y + 6, [[0, shade(col, 0.35)], [1, shade(col, -0.3)]]); ctx.fill(); };
    return { ambience: 'wind', vignette: 0.3, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.3, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#030716'], [0.6, '#10224e'], [1, '#2a4070']], 600), BOX, 1)),
      L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS, t); aurora(ctx, t, { y: -60, a: 0.9 }); }),
      L(-92, 0.2, S3.cached(ctx => mountains(ctx, 380, { seed: 9, n: 8, h0: 80, h1: 200, pal: PAL_M, hazeA: 0.3 }), BOX, 1)),
      L(-80, 0.5, S3.cached(ctx => {
        // floodlight towers at the sides
        for (const x of [-60, 1980]) { ctx.fillStyle = lin(ctx, x - 10, 0, x + 10, 0, [[0, '#3a4258'], [0.5, '#8a94a8'], [1, '#2a3042']]); ctx.fillRect(x - 8, 60, 16, 900); ctx.fillStyle = '#2a3042'; ctx.fillRect(x - 70, 40, 140, 70);
          for (let k = 0; k < 8; k++) { const lx = x - 56 + (k % 4) * 37, ly = 54 + Math.floor(k / 4) * 30; ctx.fillStyle = rad(ctx, lx, ly, 1, 14, [[0, '#ffffff'], [1, '#c8e0ff']]); ctx.beginPath(); ctx.arc(lx, ly, 12, 0, TAU); ctx.fill(); }
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, 75, 10, 360, [[0, 'rgba(210,230,255,.35)'], [1, 'rgba(210,230,255,0)']]); ctx.fillRect(x - 380, -300, 760, 760); ctx.restore(); }
        // steps (concrete, snow on the treads) from back to front, a row of seats on each
        const cols = ['#c8202c', '#2a5ac8', '#e8b020', '#1f8a5a'];
        for (let k = 0; k < 3; k++) { const y = ROWS[k], top = y - 26;
          ctx.fillStyle = lin(ctx, 0, top - 140, 0, top, [[0, '#3a4660'], [1, '#56627c']]); ctx.fillRect(-600, top - 150, 3200, 150);   // riser behind the row
          ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-600, top - 150, 3200, 10);
          ctx.fillStyle = lin(ctx, 0, top, 0, y + 40, [[0, '#d8e2f0'], [0.25, '#a8b6cc'], [1, '#7a88a2']]); ctx.fillRect(-600, top, 3200, 70);   // tread with snow
          ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-600, top, 3200, 5);
          for (let x = -560 + (k % 2) * 56; x < 2560; x += 112) seat(ctx, x, y, cols[(Math.floor((x + 600) / 112) + k) % 4 === 0 ? 0 : 1 + ((k + 1) % 3)]);
          // front railing of the row
          ctx.strokeStyle = lin(ctx, 0, y + 14, 0, y + 50, [[0, '#e8eef6'], [1, '#7a869c']]); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-600, y + 30); ctx.lineTo(2600, y + 30); ctx.stroke();
          ctx.lineWidth = 4; for (let x = -600; x < 2600; x += 224) { ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y + 64); ctx.stroke(); } }
        ctx.fillStyle = lin(ctx, 0, 860, 0, 1300, [[0, '#4a5674'], [0.1, '#9aaac4'], [1, '#5a6a8a']]); ctx.fillRect(-600, 860, 3200, 600); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillRect(-600, 860, 3200, 6);
        // the sign
        ctx.save(); ctx.translate(960, 250); K.slab(ctx, () => rr(ctx, -470, -52, 940, 104, 22), '#eaf8ff', { depth: 10, side: '#4a9ad0', box: [-470, -52, 940, 104] }); K.text(ctx, o.title ?? 'TRIBUNA DE LOS ELIMINADOS', 0, 4, { size: 54, color: '#16406e', ow: 0, shadow: 0 });
        for (let i = 0; i < 18; i++) { const x = -450 + i * 53, l = 14 + (i % 3) * 10; ctx.beginPath(); ctx.moveTo(x - 6, 52); ctx.lineTo(x, 52 + l); ctx.lineTo(x + 6, 52); ctx.fillStyle = 'rgba(200,240,255,.9)'; ctx.fill(); } ctx.restore();
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => { const r = rng(5); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 70; i++) { const x = (r() * 2000 + t * 15 * (0.5 + r())) % 1980 - 30, y = (r() * 1100 + t * 50 * (0.5 + r())) % 1100; circ(ctx, x, y, 1.2 + r() * 2.5); ctx.fill(); } }),
    ] };
  }

  // ================================================================ GIZA: stone-coursed pyramids (lit + shadow faces, cast shadows), dunes with crests and ripples, heat haze
  function pyramid(ctx, cx, by, W, Ht, o = {}) { const ax = cx + (o.skew ?? 30), ay = by - Ht, L0 = [cx - W / 2, by], R0 = [cx + W / 2, by - 6], M0 = [cx + W * 0.16, by + 10];
    // cast shadow on the sand (sun upper right → shadow to the left)
    ctx.save(); ctx.filter = 'blur(6px)'; ctx.beginPath(); ctx.moveTo(...L0); ctx.lineTo(cx - W * 0.95, by + 18); ctx.lineTo(...M0); ctx.closePath(); ctx.fillStyle = 'rgba(120,80,30,.35)'; ctx.fill(); ctx.restore();
    const faceL = () => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(...L0); ctx.lineTo(...M0); ctx.closePath(); }, faceR = () => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(...M0); ctx.lineTo(...R0); ctx.closePath(); };
    faceL(); ctx.fillStyle = lin(ctx, L0[0], 0, M0[0], 0, [[0, '#b08452'], [1, '#c89a62']]); ctx.fill();
    faceR(); ctx.fillStyle = lin(ctx, M0[0], ay, R0[0], by, [[0, '#ffe7b8'], [0.5, '#f2cc8a'], [1, '#d8a868']]); ctx.fill();
    // stone courses (horizontal steps following each face) + block joints
    const r = rng(Math.round(cx)); const nC = o.courses ?? 40;
    for (const [fn, A_, B_, dark] of [[faceL, L0, M0, true], [faceR, M0, R0, false]]) { ctx.save(); fn(); ctx.clip();
      for (let i = 1; i < nC; i++) { const u = i / nC, pA = [ax + (A_[0] - ax) * u, ay + (A_[1] - ay) * u], pB = [ax + (B_[0] - ax) * u, ay + (B_[1] - ay) * u];
        ctx.beginPath(); ctx.moveTo(...pA); ctx.lineTo(...pB); ctx.strokeStyle = dark ? 'rgba(70,44,20,.35)' : 'rgba(150,104,52,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pA[0], pA[1] - 1.5); ctx.lineTo(pB[0], pB[1] - 1.5); ctx.strokeStyle = dark ? 'rgba(220,180,130,.12)' : 'rgba(255,245,220,.35)'; ctx.lineWidth = 1; ctx.stroke();
        const n = Math.floor(6 + u * 26); for (let j = 0; j < n; j++) { if (r() < 0.4) continue; const v = (j + r() * 0.6) / n, x = pA[0] + (pB[0] - pA[0]) * v, y = pA[1] + (pB[1] - pA[1]) * v; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (ax - x) / (nC * u) * 0.9, y + (ay - y) / (nC * u) * 0.9); ctx.strokeStyle = 'rgba(80,50,20,.22)'; ctx.stroke(); } }
      for (let i = 0; i < 120; i++) { const u = Math.sqrt(r()), v = r(), x = ax + ((A_[0] + (B_[0] - A_[0]) * v) - ax) * u, y = ay + ((A_[1] + (B_[1] - A_[1]) * v) - ay) * u; ctx.fillStyle = `rgba(60,36,14,${r() * 0.15})`; ctx.fillRect(x, y, 3 + r() * 8, 2); }
      ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(...M0); ctx.strokeStyle = 'rgba(255,240,210,.5)'; ctx.lineWidth = 2; ctx.stroke();
    if (o.cap) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - Ht * 0.06, ay + Ht * 0.08); ctx.lineTo(ax + Ht * 0.03, ay + Ht * 0.085); ctx.closePath(); ctx.fillStyle = lin(ctx, ax - 20, ay, ax + 20, ay + 40, [[0, '#fff2b0'], [1, '#d8a830']]); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, ax, ay + 20, 2, 140, [[0, 'rgba(255,240,180,.7)'], [1, 'rgba(255,240,180,0)']]); ctx.fillRect(ax - 150, ay - 130, 300, 300); ctx.restore(); } }
  function dune(ctx, pts, yBot, lit, shad) { // soft dune: lit windward slope above the crest, a blurred shadowed lee just below it
    const top = Math.min(...pts.map(p => p[1]));
    ctx.save(); ctx.filter = 'blur(6px)'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] - 40); ctx.closePath();
    ctx.fillStyle = rgba(lit, 0.75); ctx.fill();
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + 20, pts[i][1] + 30); ctx.closePath();
    ctx.fillStyle = rgba(shad, 0.38); ctx.fill(); ctx.restore();
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = 'rgba(255,245,220,.45)'; ctx.lineWidth = 2; ctx.stroke(); }
  function desert(o = {}) { const hor = 640;
    return { ambience: 'wind', vignette: 0.2, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.55, shy: 0.2 }), layers: [
      L(-100, 0.1, S3.cached(ctx => { sky(ctx, [[0, '#2a64c0'], [0.55, '#86bce8'], [0.88, '#e8dcc0'], [1, '#f4dcaa']], hor + 40); }, BOX, 1)),
      L(-98, 0.12, (ctx, t) => drawSun(ctx, 1560, 150, 54, t)),
      L(-90, 0.25, S3.cached(ctx => { // far hazy dunes + distant small pyramids
        ctx.beginPath(); ctx.moveTo(-600, hor + 20); for (let x = -600; x <= 2600; x += 30) ctx.lineTo(x, hor - 20 - Math.sin(x * 0.004) * 18 - Math.sin(x * 0.013) * 6); ctx.lineTo(2600, hor + 20); ctx.closePath(); ctx.fillStyle = '#e2c494'; ctx.fill();
        pyramid(ctx, 1720, hor - 8, 180, 120, { courses: 14 }); S3.haze(ctx, hor - 140, hor + 10, '#f4e2c0', 0.5); }, BOX, 1)),
      L(-84, 0.36, S3.cached(ctx => { pyramid(ctx, 1440, hor + 16, 380, 260, { courses: 26 }); pyramid(ctx, 860, hor + 22, 700, 470, { courses: 46, cap: true, skew: 40 });
        // a few palms by the river far left
        for (const [x, h] of [[120, 150], [190, 120], [260, 170]]) { ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, hor + 24); ctx.quadraticCurveTo(x + 14, hor - h * 0.5, x + 6, hor - h); ctx.stroke();
          for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45; ctx.beginPath(); ctx.moveTo(x + 6, hor - h); ctx.quadraticCurveTo(x + 6 + Math.cos(a) * 40, hor - h + Math.sin(a) * 30 - 10, x + 6 + Math.cos(a) * 70, hor - h + Math.sin(a) * 30 + 30); ctx.strokeStyle = '#3e6a3a'; ctx.lineWidth = 6; ctx.stroke(); } }
        S3.haze(ctx, hor - 60, hor + 26, '#f6e6c6', 0.25); }, BOX, 1.5)),
      L(-70, 0.7, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, hor + 10, 0, 1300, [[0, '#e4c48c'], [0.4, '#eed4a0'], [1, '#c8a064']]); ctx.fillRect(-600, hor + 10, 3200, 1500);
        const r = rng(3);
        dune(ctx, [[-600, hor + 120], [-200, hor + 80], [200, hor + 100], [600, hor + 130]], 1300, '#f2d6a2', '#b88a52');
        dune(ctx, [[1100, hor + 150], [1500, hor + 96], [1900, hor + 110], [2600, hor + 150]], 1300, '#f4daa8', '#bc8e56');
        dune(ctx, [[-600, hor + 260], [100, hor + 230], [800, hor + 270], [1500, hor + 250], [2600, hor + 290]], 1300, '#f0d29c', '#c09058');
        ctx.strokeStyle = 'rgba(160,110,50,.28)'; ctx.lineWidth = 2; for (let i = 0; i < 120; i++) { const x = -500 + r() * 3000, y = hor + 60 + Math.pow(r(), 1.2) * 600, w = 60 + r() * 160; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.5, y - 6, x + w, y + (r() - 0.5) * 6); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.quadraticCurveTo(x + w * 0.5, y - 8, x + w, y - 2); ctx.strokeStyle = 'rgba(255,240,210,.35)'; ctx.stroke(); ctx.strokeStyle = 'rgba(160,110,50,.28)'; }
        for (let i = 0; i < 400; i++) { const y = hor + 40 + Math.pow(r(), 1.3) * 600; ctx.fillStyle = r() < 0.5 ? 'rgba(150,100,50,.25)' : 'rgba(255,245,220,.4)'; circ(ctx, -500 + r() * 3000, y, 0.6 + r() * 1.6 * (y - hor) / 300); ctx.fill(); } }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 22, '#fff0c8', 5, [0, 300, 1920, 800])),
    ] };
  }

  return { aurora, mountains, snowField, airport, mine, grada, desert, excavator, airliner, drawPlane };
}
