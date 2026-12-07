// bsets.mjs — realistic 3D places of "¿Quién robó el Obelisco?", built with the engine's scene kit (one key light, haze,
// contact shadows, ground plane at y ≈ 940 where Demi stands, no outlines on scenery):
//   avenida (Av. 9 de Julio, the widest avenue: night / dawn / day / fiesta) — the Obelisco itself is a scene element,
//   lineup (identification room with the one-way glass), library (old city archive), pampa (endless flat grassland under a
//   huge sky), mvd (Montevideo park next to the Estadio Centenario), pitch (night football pitch with two goals),
//   mall (Washington: the National Mall), bridge (international bridge over the Uruguay river), andes (high mountains),
//   salar (the salt flat).
import { city3d, drawMoon, makeStars, drawStars, volCloud, drawSun } from '../engine/sky.mjs';
import * as CITY from './city.mjs';
import * as MD from './models3d.mjs';
import * as M3 from './m3d.mjs';
import * as W3 from './sets3d.mjs';
import { createCanvas } from '@napi-rs/canvas';

export function makeBSets(K, A) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp } = K; const S3 = K.scene3d;
  const L = (z, par, draw, extra = {}) => K.el({ x: 0, y: 0, z, par, draw, in: 'none', sfx: { in: false }, bg: true, qa: false, ...extra });
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const sky = (ctx, stops, y1 = 900) => { ctx.fillStyle = lin(ctx, 0, -400, 0, y1, stops); ctx.fillRect(-1200, -900, 4400, 2900); };
  const glow = (ctx, x, y, r, col, a) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(col, a)], [1, rgba(col, 0)]]); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); };
  const STARS = makeStars(7, 220, -600, 2500, -500, 560); const BOX = { x0: -600, y0: -500, x1: 2520, y1: 1300 };
  const SKY = { night: [[0, '#050a1e'], [0.55, '#14204a'], [0.85, '#2a2a58'], [1, '#5a3a68']], fiesta: [[0, '#050818'], [0.6, '#16204a'], [1, '#4a2a5a']],
    dawn: [[0, '#24386e'], [0.5, '#8a7aa8'], [0.82, '#f2a27a'], [1, '#ffd2a0']], day: [[0, '#3f86d8'], [0.6, '#8cc0ee'], [1, '#e6f0f8']] };
  const skyLayer = (time, hor, o = {}) => [L(-100, 0.1, S3.cached(ctx => sky(ctx, SKY[time], hor + 60), BOX, 1)),
    L(-98, 0.12, (ctx, t) => { if (time === 'night' || time === 'fiesta') { drawStars(ctx, STARS, t); if (o.moon !== false) drawMoon(ctx, o.moonX ?? 1640, 150, 44, t); }
      else { if (time === 'day') drawSun(ctx, o.sunX ?? 1600, 160, 50, t); if (time === 'dawn') drawSun(ctx, o.sunX ?? 1450, hor - 40, 70, t); for (const [x, y, w, sd] of o.clouds ?? [[300, 170, 380, 1], [1150, 120, 440, 2], [1900, 200, 300, 3]]) volCloud(ctx, ((x + t * 5) % 2700) - 300, y, w, sd, 'day'); } })];
  function lamp(ctx, x, y, h, night) {
    ctx.save(); ctx.filter = 'blur(3px)'; ell(ctx, x + 4, y + 2, 26, 6); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); ctx.restore();
    ctx.fillStyle = lin(ctx, x - 8, 0, x + 8, 0, [[0, '#3a4058'], [0.5, '#6a7090'], [1, '#22263a']]); ctx.fillRect(x - 6, y - h, 12, h); ctx.fillRect(x - 14, y - 16, 28, 16);
    ctx.strokeStyle = '#2a3048'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x, y - h - 40, x + 60, y - h - 40); ctx.stroke();
    rr(ctx, x + 40, y - h - 46, 56, 16, 6); ctx.fillStyle = night ? '#fff2c8' : '#c8d0dc'; ctx.fill(); if (night) { glow(ctx, x + 68, y - h - 36, 160, '#ffd8a0', 0.35); }
  }

  // ================================================================ AVENIDA 9 DE JULIO — real 3D (city.mjs), camera on a sidewalk, the road across
  /** o: { time: 'night'|'dawn'|'day'|'fiesta'|'storm', view: 'street'|'plaza'|'opening', ob: 'stand'|'hole'|'none', cars, tape, ring, crowd } */
  const BOX3 = { x0: -120, y0: -80, x1: 2040, y1: 1160 };
  function avenida(o = {}) { const time = o.time ?? 'night', view = o.view ?? 'street', night = time === 'night' || time === 'fiesta' || time === 'storm';
    const ob = o.ob ?? 'hole', cars = o.cars !== false;
    let W = null; const world = () => { if (!W) { W = CITY.avenueWorld({ time, view, ob, tape: o.tape, ring: o.ring }); if (night && ob === 'stand') W.lights = MD.obeliscoLights(CITY.OBX, CITY.OBY); } return W; };
    const tree = (c, x, y, H, seed, n) => S3.canopyTree(c, x, y, H, seed, n ? 'dark' : 'summer', { shadow: false });
    const hor = CITY.VIEWS[view].cy;
    return { ambience: night ? 'night' : 'city', vignette: night ? 0.3 : 0.14, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.55, shy: 0.24 }), cam3d: view, layers: [
      ...skyLayer(time === 'storm' ? 'night' : time, hor - 40, { moon: time !== 'storm', moonX: 1700, clouds: [[260, 150, 420, 1], [1500, 110, 480, 2], [2100, 190, 320, 3]] }),
      L(-88, 1, S3.cached(ctx => { CITY.drawStatic(ctx, world(), 'back', { tree }); S3.haze(ctx, hor - 140, hor + 20, night ? '#2a2a54' : time === 'dawn' ? '#f0b090' : '#dbe6f2', night ? 0.18 : 0.22); }, BOX3, 2)),
      cars ? L(-80, 1, (ctx, t) => CITY.drawTraffic(ctx, world(), t + (o.t0 ?? 0), 'far', { skip: o.skip })) : null,
      L(-70, 1, S3.cached(ctx => CITY.drawStatic(ctx, world(), 'front', { tree }), BOX3, 2)),
      cars ? L(-62, 1, (ctx, t) => CITY.drawTraffic(ctx, world(), t + (o.t0 ?? 0), 'near', { skip: o.skip })) : null,
      night ? L(-20, 1, (ctx, t) => S3.dust(ctx, t, 18, '#ffd0b0', 4, [0, 200, 1920, 800])) : null,
    ].filter(Boolean) };
  }

  // ================================================================ LINEUP ROOM (seen from the suspects' side; the colectivero behind the glass)
  function lineup(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.36, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.1, shy: 0.3 }), layers: [
      L(-100, 0.2, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, -300, 0, floor, [[0, '#2a3044'], [1, '#4a5068']]); ctx.fillRect(-600, -400, 3200, floor + 400);
        // height-chart wall
        const w = 1700, x0 = 960 - w / 2; ctx.fillStyle = lin(ctx, 0, 180, 0, floor, [[0, '#dfe2ea'], [1, '#b0b6c4']]); ctx.fillRect(x0, 180, w, floor - 180);
        for (let k = 0; k <= 13; k++) { const y = floor - k * 52; ctx.fillStyle = k % 2 ? 'rgba(30,40,60,.6)' : 'rgba(30,40,60,.25)'; ctx.fillRect(x0, y - 3, w, k % 2 ? 4 : 2); if (k % 2 === 0 && k) { ctx.font = 'bold 24px Menlo'; ctx.fillStyle = '#2a3048'; ctx.fillText(`${(k * 0.15).toFixed(1)}`, x0 + 12, y - 8); ctx.fillText(`${(k * 0.15).toFixed(1)}`, x0 + w - 60, y - 8); } }
        for (let i = 0; i < 5; i++) { const x = 960 + (i - 2) * 300; rr(ctx, x - 36, 196, 72, 50, 8); ctx.fillStyle = '#1a2030'; ctx.fill(); K.text(ctx, String(i + 1), x, 222, { size: 32, color: '#ffffff', ow: 0, shadow: 0 }); }
        ctx.fillStyle = lin(ctx, 0, floor, 0, 1300, [[0, '#3a3e4e'], [1, '#1a1c26']]); ctx.fillRect(-600, floor, 3200, 500);
      }, BOX, 1.5)),
      L(-40, 1, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = 960 + (i - 2) * 300; const g = lin(ctx, 0, 120, 0, floor, [[0, 'rgba(255,250,220,.2)'], [1, 'rgba(255,250,220,0)']]); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, 120); ctx.lineTo(x + 30, 120); ctx.lineTo(x + 140, floor); ctx.lineTo(x - 140, floor); ctx.closePath(); ctx.fill(); } ctx.restore(); }),
    ] };
  }

  // ================================================================ LIBRARY / CITY ARCHIVE (warm lamp, dust in the air)
  function library(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.32, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.55, shy: 0.25 }), layers: [
      L(-100, 0.2, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, -300, 0, floor, [[0, '#2a1a12'], [1, '#4a2e1e']]); ctx.fillRect(-600, -400, 3200, floor + 400);
        const r = rng(5); for (const x0 of [-200, 300, 1300, 1800]) { ctx.fillStyle = '#3a2214'; ctx.fillRect(x0, 40, 460, floor - 40);
          for (let k = 0; k < 7; k++) { const y = 80 + k * 115; ctx.fillStyle = '#5a3620'; ctx.fillRect(x0 + 10, y + 90, 440, 14); let x = x0 + 16; while (x < x0 + 440) { const bw = 16 + r() * 22, bh = 60 + r() * 26; ctx.fillStyle = shade(['#7a2a22', '#2a4a6a', '#5a6a2a', '#8a6a2a', '#4a2a4a', '#a89070'][Math.floor(r() * 6)], -0.1 - r() * 0.2);
            if (r() < 0.08) { ctx.save(); ctx.translate(x, y + 90); ctx.rotate(-0.3); ctx.fillRect(0, -bh, bw, bh); ctx.restore(); x += bw + 14; continue; } ctx.fillRect(x, y + 90 - bh, bw, bh); ctx.fillStyle = 'rgba(255,220,150,.25)'; ctx.fillRect(x + 3, y + 96 - bh, bw - 6, 3); x += bw + 2; } } }
        // window with warm light between the shelves
        rr(ctx, 790, 90, 340, 460, 170); ctx.fillStyle = lin(ctx, 0, 90, 0, 550, [[0, '#ffe8b0'], [1, '#e8a860']]); ctx.fill(); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 12; ctx.stroke(); ctx.beginPath(); ctx.moveTo(960, 90); ctx.lineTo(960, 550); ctx.moveTo(790, 330); ctx.lineTo(1130, 330); ctx.stroke();
        ctx.fillStyle = lin(ctx, 0, floor, 0, 1300, [[0, '#5a3a22'], [1, '#2a1a10']]); ctx.fillRect(-600, floor, 3200, 500); ctx.fillStyle = 'rgba(255,220,160,.06)'; for (let x = -600; x < 2600; x += 120) ctx.fillRect(x, floor, 4, 500);
        // reading table
        ctx.save(); ctx.filter = 'blur(8px)'; ell(ctx, 1240, floor + 50, 380, 30); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.restore(); ctx.fillStyle = lin(ctx, 0, floor - 70, 0, floor - 40, [[0, '#8a5a32'], [1, '#4a2a14']]); ctx.beginPath(); ctx.moveTo(900, floor - 70); ctx.lineTo(1600, floor - 70); ctx.lineTo(1640, floor - 36); ctx.lineTo(860, floor - 36); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#3a200e'; ctx.fillRect(890, floor - 36, 22, 120); ctx.fillRect(1590, floor - 36, 22, 120);
        // stacks of old papers + green banker's lamp
        for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#e8dcc0' : '#d8c8a4'; ctx.fillRect(1000 + (k % 2) * 6, floor - 76 - k * 9, 200, 9); }
        ctx.fillStyle = '#c8a040'; ctx.fillRect(1450, floor - 160, 8, 90); ctx.beginPath(); ctx.ellipse(1454, floor - 160, 70, 26, 0, Math.PI, 0); ctx.fillStyle = '#1a6a3a'; ctx.fill();
      }, BOX, 1.5)),
      L(-90, 0.3, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 1454, 760, 0, 360, [[0, 'rgba(255,230,160,.35)'], [1, 'rgba(255,230,160,0)']]); ctx.fillRect(1100, 400, 720, 720); ctx.restore(); S3.godRays(ctx, 960, 200, 1.9, 6, 0.12, 1200, '#ffe8b0', t); S3.dust(ctx, t, 50, '#ffe8c0', 3, [500, 100, 1400, 900]); }),
    ] };
  }

  // ================================================================ PAMPA — endless flat grassland, huge sky (the selfie / the flat countries)
  function pampa(o = {}) { const time = o.time ?? 'day', hor = o.hor ?? 640, floor = 940;
    return { ambience: 'wind', vignette: 0.14, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.6, shy: 0.22 }), layers: [
      ...skyLayer(time, hor, { clouds: [[200, 200, 520, 1], [900, 140, 600, 2], [1600, 240, 480, 4], [2300, 180, 500, 5]] }),
      L(-80, 0.4, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, hor, 0, 1300, time === 'dawn' ? [[0, '#a8a860'], [1, '#4a6a2a']] : [[0, '#9ac870'], [0.3, '#6aa848'], [1, '#2a6a22']]); ctx.fillRect(-600, hor, 3200, 1300);
        S3.haze(ctx, hor - 60, hor + 40, time === 'dawn' ? '#f0c8a0' : '#e6f0f8', 0.6);
        const r = rng(3); for (let i = 0; i < 26; i++) { const x = -400 + r() * 2800, y = hor + 4 + Math.pow(r(), 2) * 80, s = 0.2 + (y - hor) / 200; ctx.fillStyle = '#2a5a2a'; circ(ctx, x, y - 14 * s, 18 * s); ctx.fill(); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 2 * s, y - 6 * s, 4 * s, 10 * s); }
        // fence posts + windmill far away
        ctx.strokeStyle = 'rgba(80,60,40,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-600, hor + 60); ctx.lineTo(2600, hor + 40); ctx.stroke(); for (let x = -600; x < 2600; x += 90) { ctx.fillStyle = '#5a4030'; ctx.fillRect(x, hor + 42 - (x + 600) * 0.006, 5, 26); }
        ctx.save(); ctx.translate(1500, hor + 30); ctx.fillStyle = '#6a7080'; ctx.fillRect(-3, -130, 6, 130); ctx.translate(0, -130); for (let k = 0; k < 8; k++) { ctx.rotate(TAU / 8); ctx.fillRect(0, -3, 34, 6); } ctx.restore();
        for (let i = 0; i < 900; i++) { const x = -300 + r() * 2500, y = hor + 60 + Math.pow(r(), 0.7) * 600, s = (y - hor) / 300; ctx.strokeStyle = `rgba(${40 + r() * 40},${100 + r() * 60},${30 + r() * 20},.6)`; ctx.lineWidth = 1 + s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 8 * s, y - 12 * s - r() * 14 * s); ctx.stroke(); }
      }, BOX, 1.5)),
      L(-30, 1, (ctx, t) => { ctx.save(); const r = rng(9); for (let i = 0; i < 60; i++) { const x = -40 + r() * 2000, y = floor - 40 + r() * 140, s = 1 + r(); ctx.strokeStyle = '#3a7a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(t * 2 + i) * 8, y - 20 * s, x + Math.sin(t * 2 + i) * 14, y - 40 * s); ctx.stroke(); } ctx.restore(); }),
    ] };
  }

  // ================================================================ MONTEVIDEO: park beside the Estadio Centenario (Torre de los Homenajes)
  // ================================================================ NIGHT FOOTBALL PITCH (the duel)
  function pitch(o = {}) { const hor = 560, floor = 940;
    return { ambience: 'wind', vignette: 0.34, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.3 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, SKY.night, hor), BOX, 1)),
      L(-98, 0.12, (ctx, t) => drawStars(ctx, STARS, t)),
      L(-90, 0.25, S3.cached(ctx => {   // stands all around with crowd specks
        ctx.fillStyle = lin(ctx, 0, hor - 260, 0, hor + 20, [[0, '#1a1e34'], [1, '#2a2e48']]); ctx.beginPath(); ctx.moveTo(-600, hor + 20); ctx.lineTo(-600, hor - 200); ctx.quadraticCurveTo(960, hor - 320, 2520, hor - 200); ctx.lineTo(2520, hor + 20); ctx.closePath(); ctx.fill();
        const r = rng(7); for (let i = 0; i < 2400; i++) { const x = -500 + r() * 2900, y = hor - 220 + r() * 230 + Math.abs(x - 960) * -0.03; ctx.fillStyle = ['#74acdf', '#ffffff', '#e8323c', '#ffd23f', '#3a6ad8', '#8a8aa8'][Math.floor(r() * 6)]; ctx.globalAlpha = 0.55; ctx.fillRect(x, y, 4, 4); } ctx.globalAlpha = 1;
        for (const x of [100, 1820]) { ctx.fillStyle = '#2a3042'; ctx.fillRect(x - 6, hor - 520, 12, 340); rr(ctx, x - 80, hor - 560, 160, 64, 8); ctx.fill(); for (let k = 0; k < 8; k++) { const lx = x - 66 + (k % 4) * 44, ly = hor - 546 + Math.floor(k / 4) * 28; circ(ctx, lx, ly, 11); ctx.fillStyle = '#ffffff'; ctx.fill(); } }
      }, BOX, 1.5)),
      L(-88, 0.25, (ctx, t) => { for (const x of [100, 1820]) { glow(ctx, x, -0 + 0, 0, '#fff', 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, hor - 530, 10, 380, [[0, 'rgba(220,235,255,.45)'], [1, 'rgba(220,235,255,0)']]); ctx.fillRect(x - 400, hor - 930, 800, 800); ctx.restore(); } }),
      L(-70, 0.6, S3.cached(ctx => {   // the pitch with stripes, lines and the two goals
        for (let k = 0; k < 14; k++) { const y0 = hor + 20 + Math.pow(k / 14, 1.7) * 760, y1 = hor + 20 + Math.pow((k + 1) / 14, 1.7) * 760; ctx.fillStyle = k % 2 ? '#2a7a3a' : '#2f8a42'; ctx.fillRect(-600, y0, 3200, y1 - y0 + 1); }
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(960, hor + 20); ctx.lineTo(960, 1300); ctx.stroke(); ctx.beginPath(); ctx.ellipse(960, hor + 220, 300, 70, 0, 0, TAU); ctx.stroke(); circ(ctx, 960, hor + 220, 8); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(-600, hor + 40); ctx.lineTo(2520, hor + 40); ctx.stroke();
        for (const sd of [-1, 1]) { const gx = 960 + sd * 820; ctx.strokeStyle = '#f4f4f8'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(gx - 60 * sd, hor + 230); ctx.lineTo(gx - 60 * sd, hor - 10); ctx.lineTo(gx + 90 * sd, hor + 10); ctx.lineTo(gx + 90 * sd, hor + 270); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5; for (let k = 0; k < 10; k++) { ctx.beginPath(); ctx.moveTo(gx - 60 * sd + k * 15 * sd, hor - 8 + k * 2); ctx.lineTo(gx - 60 * sd + k * 15 * sd, hor + 240 + k * 3); ctx.stroke(); } }
      }, BOX, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 24, '#e8f0ff', 6, [0, 100, 1920, 800])),
    ] };
  }

  // ================================================================ WASHINGTON: the National Mall (the monument is an element)
  // ================================================================ INTERNATIONAL BRIDGE over the Uruguay river (the way back)
  // ================================================================ ANDES (Chile / Bolivia: high mountains, thin air)
  function andes(o = {}) { const hor = 700, floor = 940;
    const P = { lit: '#c8a890', shad: '#7a6070', snow: '#ffffff', snowShad: '#c8cce0', haze: '#d8e4f0' };
    return { ambience: 'wind', vignette: 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.6, shy: 0.22 }), layers: [
      ...skyLayer('day', hor),
      L(-90, 0.25, S3.cached(ctx => { K.__msets2?.mountains?.(ctx, hor - 20, { seed: 31, n: 7, h0: 300, h1: 520, pal: P, lightRight: false, hazeA: 0.35 }); }, BOX, 1)),
      L(-80, 0.5, S3.cached(ctx => { ctx.fillStyle = lin(ctx, 0, hor - 40, 0, 1300, [[0, '#b89870'], [0.5, '#8a6a4a'], [1, '#5a4030']]); ctx.beginPath(); ctx.moveTo(-600, 1300); ctx.lineTo(-600, hor + 60); for (let x = -600; x <= 2600; x += 80) ctx.lineTo(x, hor + 20 + Math.sin(x * 0.006) * 50 + Math.sin(x * 0.019) * 18); ctx.lineTo(2600, 1300); ctx.closePath(); ctx.fill();
        for (const [x, y, w, sd] of [[200, floor + 20, 200, 3], [1750, floor + 10, 240, 5], [1400, hor + 120, 120, 7]]) S3.rock(ctx, x, y, { w, h: w * 0.6, seed: sd, col: '#7a5a42' }); }, BOX, 1.5)),
    ] };
  }

  // ================================================================ SALAR (the salt flat: white hexagon crust to the horizon)
  // ================================================================ REAL 3D SETS (sets3d.mjs): one cached render of the world, the sky behind it
  function world3d(spec) { let W = null; const w = () => (W ??= spec.build()); const cam = M3.camera(spec.cam);
    const env = { ...M3.ENV[spec.env ?? 'day'], ...(spec.envOver ?? {}) };
    return { ambience: spec.ambience ?? 'city', vignette: spec.vignette ?? 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf(spec.sun ?? { shx: -0.55, shy: 0.24 }), layers: [
      L(-100, 0.1, S3.cached(ctx => { sky(ctx, spec.sky, spec.cam.cy + 80); for (const [x, y, w, sd, st] of spec.clouds ?? []) volCloud(ctx, x, y, w, sd, st ?? 'day'); spec.skyExtra?.(ctx); }, BOX, 1)),
      spec.stars ? L(-98, 0.12, (ctx, t) => drawStars(ctx, STARS, t)) : null,
      L(-80, 1, S3.cached(ctx => { const c = ctx.canvas, tmp = createCanvas(c.width, c.height), g = tmp.getContext('2d'); g.setTransform(ctx.getTransform());
        M3.render(g, cam, w().solids, { env, ground: w().ground, shadowBlur: 1.5 }); spec.after?.(g, cam, w());
        // one grade for every 3D set: a touch less saturation, a touch more contrast (photographic, not toy-bright)
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = spec.grade ?? 'saturate(0.86) contrast(1.07) brightness(0.98)'; ctx.drawImage(tmp, 0, 0); ctx.restore(); }, BOX3, 2)),
      spec.dyn ? L(-70, 1, (ctx, t) => spec.dyn(ctx, t, cam, w())) : null,
      spec.dust ? L(-20, 1, (ctx, t) => S3.dust(ctx, t, ...spec.dust)) : null,
    ].filter(Boolean) };
  }
  const SKY3 = { day: [[0, '#3f7ccc'], [0.55, '#8fb8e0'], [0.9, '#d4e2ee'], [1, '#e6ecf0']], dawn: [[0, '#2a3a74'], [0.55, '#c88aa0'], [0.85, '#f8c090'], [1, '#ffe0b0']] };
  function mall(o = {}) { return world3d({ cam: W3.MALL_CAM, sky: SKY3.day, build: W3.mall, envOver: { fogD: [200, 3800], fogMax: 0.6 } }); }
  function salar(o = {}) { return world3d({ cam: W3.SALAR_CAM, sky: [[0, '#2a6ad0'], [0.8, '#a8cdf0'], [1, '#e4eef8']], build: W3.salar, ambience: 'wind', vignette: 0.12, skyExtra: ctx => K.__msets2?.mountains?.(ctx, 604, { seed: 17, n: 8, h0: 110, h1: 250, pal: { lit: '#b98c74', shad: '#6e5466', snow: '#ffffff', snowShad: '#c8cce0', haze: '#dbe5f1' }, lightRight: false, hazeA: 0.4 }), envOver: { fogD: [2000, 30000], fogMax: 0.7, fog: '#d4e2f2' }, after: (ctx, cam) => W3.salarAfter(ctx, cam) }); }
  function mvd(o = {}) { return world3d({ cam: W3.MVD_CAM, sky: SKY3.day, build: W3.mvd, envOver: { fogD: [150, 2500], fogMax: 0.55 },
    after: (ctx, cam, W) => { const P = cam.proj(W.label); K.text(ctx, 'ESTADIO CENTENARIO', P[0], P[1], { size: 30, color: '#2a3a6a', ow: 0, shadow: 0 }); } }); }
  const CLOUDS = [[260, 150, 520, 1], [900, 90, 360, 2], [1500, 200, 600, 3], [1880, 70, 300, 4], [620, 330, 300, 5], [1250, 380, 260, 0]];
  function bridge(o = {}) { const time = o.time ?? 'day'; return world3d({ cam: W3.BRIDGE_CAM, sky: SKY3[time] ?? SKY3.day, env: time === 'dawn' ? 'dawn' : 'day', build: () => W3.bridge(time), ambience: 'wind', vignette: 0.2, sun: { shx: -0.5, shy: 0.24 },
    clouds: CLOUDS.map(c => [...c, 'day']), envOver: { fogD: [300, 3000], fogMax: 0.6 }, after: (ctx, cam, W) => W3.bridgeAfter(ctx, cam, W, { S3, env: M3.ENV[time === 'dawn' ? 'dawn' : 'day'] }) }); }
  function grada3d(o = {}) { const spec = { cam: W3.GRADA_CAM, sky: [[0, '#030716'], [0.6, '#10224e'], [1, '#2a4070']], env: 'night', envOver: { sunCol: [0.75, 0.8, 0.95], sky: [0.4, 0.45, 0.6], fogMax: 0 }, stars: true, build: W3.grada, ambience: 'wind', vignette: 0.3, sun: { shx: 0.3, shy: 0.25 },
      after: (ctx, cam) => { W3.gradaAfter(ctx, cam); ctx.save(); ctx.translate(960, 150); K.slab(ctx, () => rr(ctx, -470, -52, 940, 104, 22), '#eaf8ff', { depth: 10, side: '#4a9ad0', box: [-470, -52, 940, 104] }); K.text(ctx, o.title ?? 'TRIBUNA DE LOS ELIMINADOS', 0, 4, { size: 54, color: '#16406e', ow: 0, shadow: 0 }); ctx.restore(); },
      dust: [70, '#ffffff', 5, [0, 0, 1920, 1080]] };
    return world3d(spec); }

  const ALL = { grada: grada3d, avenida, lineup, library, pampa, mvd, pitch, mall, bridge, andes, salar };
  const OUT = ['grada', 'avenida', 'pampa', 'mvd', 'pitch', 'mall', 'bridge', 'andes', 'salar'];
  return Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, o => { const fn = () => f(o); fn._outdoor = OUT.includes(k); return fn; }]));
}
