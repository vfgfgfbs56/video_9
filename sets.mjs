// sets.mjs — custom 3D sets for this episode, built with the engine's scene kit (one light, haze, contact shadows,
// ground plane at y ≈ 940 where Demi stands): Plaza de la República (night / dawn / day), Veracruz port, lab,
// interrogation room, the stand of the eliminated ("la grada").
import { city3d, drawMoon, makeStars, drawStars, volCloud, drawSun } from '../engine/sky.mjs';
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';

import { makeExtra } from './sets2.mjs';
export function makeSets(K, A) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp } = K; const S3 = K.scene3d;
  const L = (z, par, draw, extra = {}) => K.el({ x: 0, y: 0, z, par, draw, in: 'none', sfx: { in: false }, bg: true, qa: false, ...extra });
  const sky = (ctx, stops, y1 = 900) => { const g = ctx.createLinearGradient(0, -400, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(-1200, -900, 4400, 2900); };
  const STARS = makeStars(7, 220, -600, 2500, -500, 560);

  function lamp(ctx, x, y, h, night) {   // victorian street lamp
    ctx.save(); ctx.filter = 'blur(3px)'; ell(ctx, x + 4, y + 2, 26, 6); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); ctx.restore();
    const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0); g.addColorStop(0, '#3a4058'); g.addColorStop(0.5, '#6a7090'); g.addColorStop(1, '#22263a'); ctx.fillStyle = g;
    ctx.fillRect(x - 6, y - h, 12, h); ctx.fillRect(x - 14, y - 16, 28, 16); ctx.fillRect(x - 20, y - h - 4, 40, 8); ctx.fillStyle = 'rgba(240,245,255,.9)'; ctx.beginPath(); ctx.ellipse(x, y - h - 5, 22, 5, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y - 2, 24, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = g;
    for (const sx of [-1, 1]) { rr(ctx, x + sx * 30 - 12, y - h - 50, 24, 40, 6); ctx.fillStyle = night ? '#ffe2a0' : '#d8e0ea'; ctx.fill(); ctx.strokeStyle = '#22263a'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + sx * 20, y - h - 6, x + sx * 30, y - h - 10); ctx.stroke(); }
    if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const sx of [-1, 1]) { const rg = ctx.createRadialGradient(x + sx * 30, y - h - 30, 2, x + sx * 30, y - h - 30, 120); rg.addColorStop(0, 'rgba(255,210,140,.55)'); rg.addColorStop(1, 'rgba(255,210,140,0)'); ctx.fillStyle = rg; ctx.fillRect(x + sx * 30 - 120, y - h - 150, 240, 240); } ctx.restore(); }
  }
  /** realistic jacaranda-like tree (engine foliage sprites) with snow settled on the top of every leaf mass */
  const TREES = new Map();
  function snowTree(H, seed, night) { const key = H + '|' + seed + '|' + night; if (TREES.has(key)) return TREES.get(key);
    const W = Math.round(H * 1.3), Hh = Math.round(H * 1.15), c = createCanvas(W, Hh), g = c.getContext('2d');
    S3.canopyTree(g, W / 2, Hh - 4, H, seed, night ? 'dark' : 'summer', { shadow: false });
    const id = g.getImageData(0, 0, W, Hh), d = id.data, out = g.createImageData(W, Hh), o = out.data, r = rng(seed);
    for (let y = 6; y < Hh; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 120) continue; const up = ((y - 5) * W + x) * 4; if (d[up + 3] > 60 && r() > 0.04) continue;
      const depth = 2 + Math.floor(r() * 5); for (let k = 0; k < depth && y + k < Hh; k++) { const j = ((y + k) * W + x) * 4; if (d[j + 3] < 100) break; const sh = 1 - k / depth * 0.35; o[j] = (night ? 200 : 246) * sh; o[j + 1] = (night ? 210 : 250) * sh; o[j + 2] = (night ? 240 : 255) * sh; o[j + 3] = 235; } }
    const sc = createCanvas(W, Hh); sc.getContext('2d').putImageData(out, 0, 0); g.drawImage(sc, 0, 0);
    if (night) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,20,70,.35)'; g.fillRect(0, 0, W, Hh); }
    const res = { c, W, Hh }; TREES.set(key, res); return res; }
  function tree(ctx, x, y, s, night, seed) { const t_ = snowTree(420, seed, night); const w = t_.W * s, h = t_.Hh * s;
    ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, x + 30 * s, y + 4, 120 * s, 18 * s); ctx.fillStyle = 'rgba(0,0,30,.35)'; ctx.fill(); ctx.restore(); ctx.drawImage(t_.c, x - w / 2, y - h + 4 * s, w, h);
    ell(ctx, x, y + 2, 70 * s, 12 * s); ctx.fillStyle = night ? 'rgba(200,210,240,.8)' : 'rgba(250,252,255,.95)'; ctx.fill(); }

  /** Plaza de la República. o: { time: 'night'|'dawn'|'day', seed } — the monument itself is an element of each scene */
  function plaza(o = {}) {
    const time = o.time ?? 'night', night = time === 'night', hor = 640, floor = 860;
    const skyStops = night ? [[0, '#050a1e'], [0.55, '#14204a'], [0.85, '#3a2a58'], [1, '#6a3a58']] : time === 'dawn' ? [[0, '#24386e'], [0.5, '#8a7aa8'], [0.82, '#f2a27a'], [1, '#ffd2a0']] : [[0, '#3f86d8'], [0.6, '#8cc0ee'], [1, '#e6f0f8']];
    const cityDraw = city3d({ hor, seed: o.seed ?? 11, night });
    return { ambience: night ? 'night' : 'city', vignette: night ? 0.3 : 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.6, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, skyStops, hor + 60), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      night ? L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS, t); drawMoon(ctx, 1640, 150, 46, t); }) : L(-98, 0.12, (ctx, t) => { if (time === 'day') drawSun(ctx, 1600, 160, 50, t); for (const [x, y, w, sd] of [[300, 170, 360, 1], [1100, 120, 420, 2]]) volCloud(ctx, ((x + t * 4) % 2600) - 300, y, w, sd, time === 'dawn' ? 'day' : 'day'); }),
      L(-85, 0.35, S3.cached(ctx => { ctx.save(); ctx.translate(0, 0); ctx.globalAlpha = 0.9; cityDraw(ctx, 0); ctx.restore(); S3.haze(ctx, hor - 280, hor + 10, night ? '#2a2a50' : time === 'dawn' ? '#f0b090' : '#d8e6f2', night ? 0.45 : 0.6); }, { x0: -600, y0: -200, x1: 2520, y1: 1000 }, 1.5)),
      L(-70, 0.7, S3.cached(ctx => { for (const [x, s, sd] of [[90, 1.05, 3], [400, 0.82, 7], [1540, 0.85, 11], [1840, 1.1, 5]]) tree(ctx, x, floor - 10, s, night, sd); }, { x0: -600, y0: 200, x1: 2520, y1: 1100 }, 1.5)),
      L(-60, 0.9, S3.cached(ctx => {   // stone plaza in perspective
        const g = ctx.createLinearGradient(0, floor - 40, 0, 1300); g.addColorStop(0, night ? '#4a3a4a' : time === 'dawn' ? '#b89a8a' : '#cfc4b4'); g.addColorStop(1, night ? '#1e1a26' : time === 'dawn' ? '#6a5050' : '#8a8070'); ctx.fillStyle = g; ctx.fillRect(-600, floor - 40, 3200, 1500);
        { const sg = ctx.createLinearGradient(0, floor - 40, 0, 1300); sg.addColorStop(0, night ? 'rgba(150,150,200,.55)' : 'rgba(240,244,252,.8)'); sg.addColorStop(1, night ? 'rgba(90,90,140,.45)' : 'rgba(220,228,242,.85)'); ctx.fillStyle = sg; ctx.fillRect(-600, floor - 40, 3200, 1500);
          const r = rng(9); for (let i = 0; i < 26; i++) { const x = -300 + r() * 2500, y = floor - 30 + Math.pow(r(), 1.5) * 420; ctx.fillStyle = night ? 'rgba(220,225,255,.35)' : 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(x, y, 60 + r() * 160, 6 + r() * 10, 0, 0, TAU); ctx.fill(); }
          for (let i = 0; i < 40; i++) { const x = 400 + i * 28 + Math.sin(i) * 20, y = 1000 + (i % 2) * 14; ctx.fillStyle = night ? 'rgba(40,30,60,.25)' : 'rgba(150,160,190,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 7, 3.5, 0.3, 0, TAU); ctx.fill(); } }
        ctx.strokeStyle = night ? 'rgba(255,255,255,.05)' : 'rgba(60,40,30,.08)'; ctx.lineWidth = 2;
        for (let k = 1; k < 9; k++) { const y = floor - 40 + Math.pow(k / 9, 1.8) * 480; ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(2600, y); ctx.stroke(); }
        for (let x = -1800; x < 3800; x += 120) { ctx.beginPath(); ctx.moveTo(960 + (x - 960) * 0.35, floor - 40); ctx.lineTo(960 + (x - 960) * 1.6, 1300); ctx.stroke(); }
        if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const pg = ctx.createRadialGradient(960, floor, 20, 960, floor, 700); pg.addColorStop(0, 'rgba(255,70,60,.22)'); pg.addColorStop(1, 'rgba(255,70,60,0)'); ctx.fillStyle = pg; ctx.fillRect(200, floor - 300, 1520, 800); ctx.restore(); }
      }, { x0: -600, y0: floor - 60, x1: 2520, y1: 1300 }, 1.5)),
      L(-50, 1, S3.cached(ctx => { for (const x of [250, 1670]) lamp(ctx, x, floor + 70, 300, night); }, { x0: -300, y0: 300, x1: 2220, y1: 1300 }, 1.5)),
      night ? L(-20, 1, (ctx, t) => S3.dust(ctx, t, 26, '#ffd0b0', 4, [0, 200, 1920, 800])) : null,
    ].filter(Boolean) };
  }

  /** Veracruz port. o: { time: 'night'|'dawn' } */
  function port(o = {}) {
    const night = (o.time ?? 'night') === 'night', hor = 600, pier = 880;
    return { ambience: 'ocean', vignette: 0.28, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.6, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, night ? [[0, '#040818'], [0.6, '#122046'], [1, '#2a3a66']] : [[0, '#2a3e78'], [0.55, '#c08aa0'], [1, '#ffcc98']], hor), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-98, 0.12, (ctx, t) => { if (night) { drawStars(ctx, STARS, t); drawMoon(ctx, 1500, 140, 40, t); } else drawSun(ctx, 1450, hor - 30, 60, t); }),
      L(-90, 0.25, S3.cached(ctx => {   // far coast + lighthouse
        ctx.fillStyle = night ? '#0e1630' : '#6a5a78'; ctx.beginPath(); ctx.moveTo(-600, hor); for (let x = -600; x <= 2600; x += 60) ctx.lineTo(x, hor - 20 - Math.abs(Math.sin(x * 0.004)) * 40); ctx.lineTo(2600, hor); ctx.fill();
        ctx.fillStyle = night ? '#1a2240' : '#8a7a90'; ctx.fillRect(1700, hor - 140, 26, 120); ctx.fillStyle = '#e8323c'; ctx.fillRect(1700, hor - 110, 26, 14);
      }, { x0: -600, y0: 200, x1: 2520, y1: 800 }, 1)),
      L(-88, 0.25, (ctx, t) => { if (!night) return; const a = t * 1.2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(1713, hor - 145); ctx.rotate(Math.sin(a) * 1.2); const g = ctx.createLinearGradient(0, 0, 700, 0); g.addColorStop(0, 'rgba(255,240,190,.4)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(700, -50); ctx.lineTo(700, 50); ctx.closePath(); ctx.fill(); ctx.restore(); }),
      L(-80, 0.5, (ctx, t) => {   // sea with moving glints
        const g = ctx.createLinearGradient(0, hor, 0, pier); g.addColorStop(0, night ? '#0f1c3e' : '#5a6a98'); g.addColorStop(1, night ? '#081028' : '#2e3e6a'); ctx.fillStyle = g; ctx.fillRect(-600, hor, 3200, pier - hor + 40);
        const r = rng(5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 120; i++) { const y = hor + Math.pow(r(), 1.4) * (pier - hor), x = (r() * 2600 - 300 + Math.sin(t * 0.6 + i) * 20); const w = 10 + (y - hor) * 0.15;
          ctx.fillStyle = night ? `rgba(255,220,170,${0.08 + 0.1 * Math.sin(t * 2 + i) ** 2})` : `rgba(255,210,170,${0.12 + 0.12 * Math.sin(t * 2 + i) ** 2})`; ctx.fillRect(x, y, w, 2); } ctx.restore(); }),
      L(-70, 0.7, S3.cached(ctx => {   // gantry cranes + containers on the left quay
        ctx.fillStyle = night ? '#121a30' : '#3a3450'; ctx.fillRect(-600, pier - 210, 1000, 60);
        const cols = ['#c8402e', '#2f6fd6', '#e8a23a', '#14885a', '#8a3ac8']; const r = rng(2); for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) { ctx.fillStyle = shade(cols[Math.floor(r() * 5)], night ? -0.55 : -0.15); ctx.fillRect(-500 + i * 92, pier - 250 - s * 40, 88, 38); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 6; k++) ctx.fillRect(-496 + i * 92 + k * 14, pier - 246 - s * 40, 3, 30); }
        for (const x of [60, 330]) { ctx.strokeStyle = night ? '#1a2440' : '#4a4460'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x - 60, pier - 150); ctx.lineTo(x - 50, pier - 520); ctx.moveTo(x + 60, pier - 150); ctx.lineTo(x + 50, pier - 520); ctx.moveTo(x - 160, pier - 520); ctx.lineTo(x + 360, pier - 520); ctx.stroke(); ctx.lineWidth = 4; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x - 160 + k * 64, pier - 520); ctx.lineTo(x - 128 + k * 64, pier - 560); ctx.stroke(); } }
      }, { x0: -600, y0: 200, x1: 1200, y1: 1000 }, 1.5)),
      L(-65, 0.7, (ctx, t) => { for (const x of [-60, 220, 490]) { const on = Math.sin(t * 3 + x) > 0.3; if (!on) continue; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(x, pier - 560, 0, x, pier - 560, 22); rg.addColorStop(0, 'rgba(255,60,60,.9)'); rg.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = rg; ctx.fillRect(x - 22, pier - 582, 44, 44); ctx.restore(); } }),
      L(-60, 0.9, S3.cached(ctx => {   // concrete pier with bollards
        const g = ctx.createLinearGradient(0, pier - 20, 0, 1300); g.addColorStop(0, night ? '#4a4e60' : '#9a8e88'); g.addColorStop(1, night ? '#1c1e2a' : '#5a5050'); ctx.fillStyle = g; ctx.fillRect(-600, pier - 20, 3200, 600);
        ctx.fillStyle = night ? '#6a6e80' : '#c8bcb0'; ctx.fillRect(-600, pier - 26, 3200, 10); ctx.fillStyle = '#e8b84a'; for (let x = -600; x < 2600; x += 160) ctx.fillRect(x, pier - 16, 80, 5);
        for (const x of [520, 1450]) { ctx.save(); ctx.filter = 'blur(3px)'; ell(ctx, x + 4, pier + 40, 40, 8); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.restore(); const bg = ctx.createLinearGradient(x - 26, 0, x + 26, 0); bg.addColorStop(0, '#5a5e70'); bg.addColorStop(0.5, '#8a8ea0'); bg.addColorStop(1, '#2a2e3a'); ctx.fillStyle = bg; rr(ctx, x - 24, pier - 30, 48, 70, 10); ctx.fill(); ell(ctx, x, pier - 30, 30, 9); ctx.fill(); }
        S3.haze(ctx, pier - 30, pier + 400, night ? '#0a1024' : '#3a2a3a', 0.15);
      }, { x0: -600, y0: pier - 60, x1: 2520, y1: 1300 }, 1.5)),
    ] };
  }

  /** forensic lab */
  function lab() {
    const floor = 860; return { ambience: 'room_soft', vignette: 0.2, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.5, shy: 0.25 }), layers: [
      L(-100, 0.2, S3.cached(ctx => {
        const g = ctx.createLinearGradient(0, -200, 0, floor); g.addColorStop(0, '#cfe6ec'); g.addColorStop(1, '#9ec6d2'); ctx.fillStyle = g; ctx.fillRect(-600, -400, 3200, floor + 400);
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; for (let x = -600; x < 2600; x += 80) { ctx.beginPath(); ctx.moveTo(x, -400); ctx.lineTo(x, floor); ctx.stroke(); } for (let y = -400; y < floor; y += 80) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(2600, y); ctx.stroke(); }
        // shelves with glowing flasks
        for (const [x0, y0] of [[160, 240], [1380, 200]]) { ctx.fillStyle = '#5a6a78'; for (let k = 0; k < 3; k++) ctx.fillRect(x0, y0 + k * 120, 400, 12);
          const r = rng(x0); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const x = x0 + 20 + i * 64, y = y0 + k * 120, c = ['#3fe0a0', '#ff6a8a', '#4ab0ff', '#ffd23f'][Math.floor(r() * 4)];
            ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x, y - 70, 34, 70, 8); ctx.fill(); ctx.fillStyle = c; rr(ctx, x + 3, y - 36, 28, 34, 6); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(x + 17, y - 20, 0, x + 17, y - 20, 50); rg.addColorStop(0, rgba(c, 0.35)); rg.addColorStop(1, rgba(c, 0)); ctx.fillStyle = rg; ctx.fillRect(x - 40, y - 80, 110, 110); ctx.restore(); } }
        // big monitor with a DNA-ish waveform
        rr(ctx, 700, 150, 520, 300, 16); ctx.fillStyle = '#1a2230'; ctx.fill(); rr(ctx, 716, 166, 488, 268, 10); const mg = ctx.createLinearGradient(0, 166, 0, 434); mg.addColorStop(0, '#0e3a4a'); mg.addColorStop(1, '#082430'); ctx.fillStyle = mg; ctx.fill();
        ctx.strokeStyle = '#3fe0d0'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = 0; x <= 460; x += 6) ctx.lineTo(730 + x, 300 + Math.sin(x * 0.05) * 50 * Math.sin(x * 0.012)); ctx.stroke();
        ctx.font = '22px Menlo'; ctx.fillStyle = '#7ff0e0'; ctx.fillText('ANÁLISIS · MUESTRA A-B-C', 736, 196);
        // counter
        const cg = ctx.createLinearGradient(0, floor - 160, 0, floor); cg.addColorStop(0, '#eef4f6'); cg.addColorStop(1, '#b8c8d0'); ctx.fillStyle = cg; ctx.fillRect(-600, floor - 150, 3200, 150); ctx.fillStyle = '#f8fcfd'; ctx.fillRect(-600, floor - 160, 3200, 16);
        const fg = ctx.createLinearGradient(0, floor, 0, 1300); fg.addColorStop(0, '#9aaab4'); fg.addColorStop(1, '#5a6a74'); ctx.fillStyle = fg; ctx.fillRect(-600, floor, 3200, 500);
      }, { x0: -600, y0: -400, x1: 2520, y1: 1300 }, 1.5)),
      L(-90, 0.6, S3.cached(ctx => {   // microscope on the counter (right)
        const x = 1560, y = 700; ctx.save(); ctx.filter = 'blur(4px)'; ell(ctx, x, y + 4, 120, 14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
        const g = ctx.createLinearGradient(x - 60, 0, x + 60, 0); g.addColorStop(0, '#f2f4f8'); g.addColorStop(1, '#9aa4b4'); ctx.fillStyle = g; rr(ctx, x - 110, y - 30, 220, 30, 10); ctx.fill(); rr(ctx, x + 30, y - 300, 50, 280, 20); ctx.fill();
        ctx.save(); ctx.translate(x, y - 250); ctx.rotate(-0.5); rr(ctx, -30, -40, 60, 200, 16); ctx.fillStyle = '#2a3040'; ctx.fill(); rr(ctx, -20, -90, 40, 60, 10); ctx.fill(); ctx.restore(); rr(ctx, x - 80, y - 120, 160, 16, 6); ctx.fillStyle = '#5a6474'; ctx.fill();
      }, { x0: 1300, y0: 300, x1: 1800, y1: 760 }, 2)),
    ] };
  }

  /** interrogation room with the one-way glass; o.crowd: country codes watching behind the glass (eating popcorn) */
  function interrog(o = {}) {
    const floor = 880, crowd = o.crowd ?? ['USA', 'BRA', 'ARG', 'ESP', 'DEU', 'JPN', 'CHN', 'AUS', 'BEL', 'CAN'];
    return { ambience: 'room_soft', vignette: 0.42, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.35 }), layers: [
      L(-100, 0.2, S3.cached(ctx => { const g = ctx.createLinearGradient(0, -300, 0, floor); g.addColorStop(0, '#22283a'); g.addColorStop(1, '#3a4256'); ctx.fillStyle = g; ctx.fillRect(-600, -400, 3200, floor + 400);
        for (let x = -600; x < 2600; x += 140) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x, -400, 6, floor + 400); }
        rr(ctx, 360, 130, 1200, 470, 14); ctx.fillStyle = '#0e1220'; ctx.fill(); rr(ctx, 380, 150, 1160, 430, 8); const gg = ctx.createLinearGradient(380, 150, 1540, 580); gg.addColorStop(0, '#1a2a48'); gg.addColorStop(1, '#0c1630'); ctx.fillStyle = gg; ctx.fill();
        const fg = ctx.createLinearGradient(0, floor, 0, 1300); fg.addColorStop(0, '#2e3446'); fg.addColorStop(1, '#141824'); ctx.fillStyle = fg; ctx.fillRect(-600, floor, 3200, 500); }, { x0: -600, y0: -400, x1: 2520, y1: 1300 }, 1.5)),
      L(-95, 0.2, (ctx, t) => {   // the stand behind the glass
        ctx.save(); rr(ctx, 380, 150, 1160, 430, 8); ctx.clip(); ctx.globalAlpha = 0.55;
        crowd.forEach((c, i) => { const x = 470 + i * 112, y = 470 + (i % 2) * 40 + Math.sin(t * 2 + i) * 4; ctx.save(); ctx.translate(x, y); A.ball(ctx, t, c, { r: 44, expr: i % 3 ? 'smile' : 'suspicious', seed: i }); ctx.restore();
          if (i % 2 === 0) { ctx.save(); ctx.translate(x + 40, y + 30); rr(ctx, -16, -20, 32, 36, 4); ctx.fillStyle = '#e8323c'; ctx.fill(); for (let k = 0; k < 4; k++) { circ(ctx, -10 + k * 7, -22 - (k % 2) * 4, 7); ctx.fillStyle = '#fff6d8'; ctx.fill(); } ctx.restore(); } });
        ctx.globalAlpha = 1; const rf = ctx.createLinearGradient(380, 150, 1000, 580); rf.addColorStop(0, 'rgba(255,255,255,.14)'); rf.addColorStop(0.4, 'rgba(255,255,255,0)'); ctx.fillStyle = rf; ctx.fillRect(380, 150, 1160, 430); ctx.restore(); }),
      L(-60, 0.9, S3.cached(ctx => {   // table
        ctx.save(); ctx.filter = 'blur(8px)'; ell(ctx, 960, floor + 60, 460, 40); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.restore();
        const tg = ctx.createLinearGradient(0, floor - 60, 0, floor); tg.addColorStop(0, '#6a5a4a'); tg.addColorStop(1, '#3a2e24'); ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(560, floor - 60); ctx.lineTo(1360, floor - 60); ctx.lineTo(1420, floor - 10); ctx.lineTo(500, floor - 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2a2018'; ctx.fillRect(500, floor - 10, 920, 26); ctx.fillRect(540, floor + 16, 22, 120); ctx.fillRect(1358, floor + 16, 22, 120); }, { x0: 300, y0: 600, x1: 1620, y1: 1100 }, 1.5)),
      L(-40, 1, (ctx, t) => {   // hanging lamp + cone of light (swings a little)
        const sw = Math.sin(t * 0.8) * 0.03; ctx.save(); ctx.translate(960, -60); ctx.rotate(sw); ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 170); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-70, 230); ctx.lineTo(-30, 170); ctx.lineTo(30, 170); ctx.lineTo(70, 230); ctx.closePath(); ctx.fillStyle = '#2a3a2a'; ctx.fill();
        ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, 230, 0, 960); g.addColorStop(0, 'rgba(255,240,190,.32)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-70, 230); ctx.lineTo(70, 230); ctx.lineTo(520, 960); ctx.lineTo(-520, 960); ctx.closePath(); ctx.fill(); ctx.restore(); }),
    ] };
  }

  /** the stand of the eliminated: stadium tiers, floodlights, banner. Balls are scene elements. */
  function stand(o = {}) {
    return { ambience: 'city', vignette: 0.3, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.3, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => { sky(ctx, [[0, '#12040a'], [0.6, '#3a0c1a'], [1, '#5a1426']], 500); ctx.fillStyle = '#4a0c18'; for (let x = -600; x < 2600; x += 70) { const g2 = ctx.createLinearGradient(x, 0, x + 70, 0); g2.addColorStop(0, '#3a0812'); g2.addColorStop(0.5, '#7a1826'); g2.addColorStop(1, '#3a0812'); ctx.fillStyle = g2; ctx.fillRect(x, -500, 70, 960); } }, { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-97, 0.15, (ctx, t) => { for (const x of [200, 1720]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#1a2440'; ctx.fillRect(x - 6, -40, 12, 260); rr(ctx, x - 90, -110, 180, 80, 8); ctx.fill();
        for (let i = 0; i < 8; i++) { const lx = x - 70 + (i % 4) * 46, ly = -96 + Math.floor(i / 4) * 34; const rg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 40); rg.addColorStop(0, 'rgba(255,255,240,.95)'); rg.addColorStop(1, 'rgba(255,255,240,0)'); ctx.fillStyle = rg; ctx.fillRect(lx - 40, ly - 40, 80, 80); }
        const bg = ctx.createLinearGradient(x, -60, 960, 700); bg.addColorStop(0, 'rgba(255,255,230,.18)'); bg.addColorStop(1, 'rgba(255,255,230,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - 80, -60); ctx.lineTo(x + 80, -60); ctx.lineTo(960 + (x - 960) * -0.2 + 300, 900); ctx.lineTo(960 + (x - 960) * -0.2 - 300, 900); ctx.closePath(); ctx.fill(); ctx.restore(); } }),
      L(-80, 0.5, S3.cached(ctx => { A.standBack(ctx, 0, { rows: 3, y0: 470, rh: 170 });
        // banner
        ctx.save(); ctx.translate(960, 300); K.slab(ctx, () => rr(ctx, -460, -50, 920, 100, 20), '#ffd23f', { depth: 8, side: '#b8860b', box: [-460, -50, 920, 100] }); K.text(ctx, 'GRADA DE LOS ELIMINADOS', 0, 4, { size: 56, color: '#5a0a14', ow: 0, shadow: 0 }); ctx.restore();
        const fg = ctx.createLinearGradient(0, 900, 0, 1300); fg.addColorStop(0, '#7a1420'); fg.addColorStop(1, '#3a0810'); ctx.fillStyle = fg; ctx.fillRect(-600, 900, 3200, 500); ctx.fillStyle = 'rgba(255,215,120,.7)'; ctx.fillRect(-600, 900, 3200, 8);
        for (let x = -600; x < 2600; x += 160) { ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(x, 908, 80, 400); }
      }, { x0: -600, y0: 100, x1: 2520, y1: 1300 }, 1.5)),
      L(-75, 0.5, (ctx, t) => { const r = rng(3); for (let i = 0; i < 40; i++) { const x = r() * 1920, y = 340 + r() * 520; if ((Math.floor(t * 2 + i) % 7) === 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(x, y, 0, x, y, 18); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = rg; ctx.fillRect(x - 18, y - 18, 36, 36); ctx.restore(); } } }),   // camera flashes
    ] };
  }

  /** plain gradient studio with soft light rays (chapter cards / inserts) */
  function studio(o = {}) { const c = o.color ?? '#2647c8';
    return { ambience: 'room_soft', vignette: 0.35, noFit: true, layers: [
      L(-100, 0.1, S3.cached(ctx => { const g = ctx.createRadialGradient(960, 420, 60, 960, 540, 1300); g.addColorStop(0, shade(c, 0.25)); g.addColorStop(0.55, c); g.addColorStop(1, shade(c, -0.55)); ctx.fillStyle = g; ctx.fillRect(-600, -500, 3200, 2200); }, { x0: -600, y0: -500, x1: 2520, y1: 1600 }, 1)),
      L(-95, 0.15, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(960, 440); ctx.rotate(t * 0.05); for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); const g = ctx.createLinearGradient(0, 0, 1400, 0); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -90); ctx.lineTo(1400, 90); ctx.closePath(); ctx.fill(); } ctx.restore(); S3.dust(ctx, t, 30, '#ffffff', 6, [0, 0, 1920, 1080]); }),
      L(-60, 0.9, S3.cached(ctx => { const fg = ctx.createLinearGradient(0, 900, 0, 1300); fg.addColorStop(0, rgba('#000000', 0.0)); fg.addColorStop(1, rgba('#000000', 0.35)); ctx.fillStyle = fg; ctx.fillRect(-600, 900, 3200, 500); ctx.save(); ctx.filter = 'blur(20px)'; ell(ctx, 960, 960, 800, 60); ctx.fillStyle = 'rgba(0,0,20,.25)'; ctx.fill(); ctx.restore(); }, { x0: -600, y0: 700, x1: 2520, y1: 1300 }, 1)),
    ] };
  }

  const EXTRA = makeExtra(K, A, { L, sky, STARS, lamp, tree });
  return Object.fromEntries(Object.entries({ plaza, port, lab, interrog, stand, studio, ...EXTRA }).map(([k, f]) => [k, o => { const fn = () => f(o); fn._outdoor = ['plaza', 'port', 'lee', 'mumbai', 'boulevard', 'beachW', 'premiere'].includes(k); return fn; }]));
}
