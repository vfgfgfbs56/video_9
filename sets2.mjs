// sets2.mjs — new 3D sets for the Hollywood case, same scene kit and light rules as the engine (one light direction,
// aerial perspective, textured materials, contact shadows, ground plane at y ≈ 940):
//   lee (Monte Lee: night / dawn / day / dusk), factory (giant letters), boulevard (Walk of Fame: dawn / night),
//   ring (duel ring among cinema seats), mumbai (hill over the Arabian Sea at sunrise), premiere (red carpet night).
import { city3d, drawMoon, makeStars, drawStars, volCloud, drawSun } from '../engine/sky.mjs';

export function makeExtra(K, A, H) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp } = K; const S3 = K.scene3d; const { L, sky } = H;
  const STARS2 = makeStars(11, 260, -600, 2500, -500, 520);
  const A2 = () => K.__A2;   // set by the story (letters for the factory)

  const TIMES = {
    night: { sky: [[0, '#050818'], [0.55, '#121a44'], [0.85, '#2a2a5a'], [1, '#4a3a6a']], far: '#1a1e3e', hill: ['#1a1c30', '#0e1020'], ground: ['#3a3040', '#1a1620'], haze: '#2a2a50', shrub: 'dark', vig: 0.34 },
    dawn: { sky: [[0, '#2a3a78'], [0.45, '#8a7aaa'], [0.78, '#f4a888'], [1, '#ffd8a8']], far: '#8a7a9a', hill: ['#7a6070', '#4a3a48'], ground: ['#b48a6a', '#6a4e3e'], haze: '#f0b8a0', shrub: 'dry', vig: 0.2 },
    day: { sky: [[0, '#3a86d8'], [0.6, '#8cc0ee'], [1, '#e6f0f8']], far: '#9ab0c8', hill: ['#9a8a5a', '#6a5a3a'], ground: ['#d0b088', '#9a7a58'], haze: '#d8e6f2', shrub: 'dry', vig: 0.14 },
    dusk: { sky: [[0, '#1a1440'], [0.5, '#5a2a6a'], [0.82, '#e0607a'], [1, '#ffb070']], far: '#4a2a5a', hill: ['#3a2440', '#1e1428'], ground: ['#5a3a48', '#2a1a24'], haze: '#c06080', shrub: 'dark', vig: 0.3 },
  };

  /** Monte Lee (winter). o: { time, seed, tower: true, fence: false } — the sign letters are scene elements (A2.Sign) */
  const LEE = {
    night: { sky: [[0, '#050818'], [0.55, '#121a44'], [0.85, '#2a2a5a'], [1, '#4a3a6a']], far: '#2a3058', grass: ['#3a4058', '#20243a'], shrub: '#1c2a26', snow: '#a8b6dc', ground: ['#8a96c0', '#4a5078'], haze: '#2a2a50', vig: 0.34 },
    dawn: { sky: [[0, '#2a3a78'], [0.45, '#8a7aaa'], [0.78, '#f4a888'], [1, '#ffd8a8']], far: '#9a8aa8', grass: ['#b08a6a', '#6a5050'], shrub: '#3e4a34', snow: '#ffece6', ground: ['#f2dcd8', '#b8a0a8'], haze: '#f0b8a0', vig: 0.2 },
    day: { sky: [[0, '#2f7fd6'], [0.6, '#86bcee'], [1, '#e6f0f8']], far: '#a8bcd4', grass: ['#c0a464', '#7a6c3c'], shrub: '#3c4e2a', snow: '#f6f9ff', ground: ['#f2f6fc', '#c2ccdc'], haze: '#d8e6f2', vig: 0.14 },
    dusk: { sky: [[0, '#1a1440'], [0.5, '#5a2a6a'], [0.82, '#e0607a'], [1, '#ffb070']], far: '#5a3a6a', grass: ['#5a3a48', '#2a1a24'], shrub: '#2a2a28', snow: '#e8c0d0', ground: ['#d8b8c8', '#8a6a80'], haze: '#c06080', vig: 0.3 },
  };
  function shrubBlob(ctx, x, y, w, col, snowCol, r, snowy = 0.7) {
    const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const dx = (r() - 0.5) * w * 0.9, dy = -r() * w * 0.35, rr_ = w * (0.28 + r() * 0.22);
      const g = ctx.createRadialGradient(x + dx - rr_ * 0.35, y + dy - rr_ * 0.45, rr_ * 0.1, x + dx, y + dy, rr_ * 1.1); g.addColorStop(0, shade(col, 0.3)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.45)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + dx, y + dy, rr_, rr_ * 0.8, 0, 0, TAU); ctx.fill();
      if (r() < snowy) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy - rr_ * 0.45, rr_ * 0.85, rr_ * 0.38, 0, Math.PI, TAU); ctx.fillStyle = snowCol; ctx.fill(); } } }
  function lee(o = {}) {
    const T = LEE[o.time ?? 'dawn'], night = o.time === 'night' || o.time === 'dusk', hor = 560, floor = 870, seed = o.seed ?? 3;
    const ridge = x => 470 - 190 * Math.exp(-Math.pow((x - 1500) / 560, 2)) - 40 * Math.exp(-Math.pow((x - 420) / 360, 2)) + 10 * Math.sin(x * 0.013 + 1);
    return { ambience: night ? 'night' : 'wind', vignette: T.vig, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: o.time === 'dawn' ? -0.7 : -0.45, shy: 0.22 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, T.sky, hor + 40), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-98, 0.12, (ctx, t) => { if (night) { drawStars(ctx, STARS2, t); if (o.time === 'night') drawMoon(ctx, 300, 150, 44, t); } else if (o.time === 'dawn') { drawSun(ctx, 1700, hor - 40, 70, t); S3.godRays(ctx, 1700, hor - 40, Math.PI * 0.85, 7, 0.1, 1700, '#ffd8b0', t); } else drawSun(ctx, 1600, 150, 50, t);
        if (!night) for (const [x, y, w, sd] of [[260, 150, 380, 1], [1100, 100, 440, 2]]) volCloud(ctx, ((x + t * 4) % 2600) - 300, y, w, sd, 'day'); }),
      L(-92, 0.25, S3.cached(ctx => {   // far snowy mountains + haze
        const pk = x => hor - 30 - Math.abs(Math.sin(x * 0.0031 + 1)) * 120 - Math.sin(x * 0.011) * 18;
        ctx.fillStyle = T.far; ctx.beginPath(); ctx.moveTo(-600, hor + 60); for (let x = -600; x <= 2600; x += 30) ctx.lineTo(x, pk(x)); ctx.lineTo(2600, hor + 60); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.moveTo(-600, hor + 60); for (let x = -600; x <= 2600; x += 30) ctx.lineTo(x, pk(x)); ctx.lineTo(2600, hor + 60); ctx.clip(); ctx.fillStyle = rgba(T.snow, 0.75); for (let x = -600; x <= 2600; x += 30) { const y = pk(x); ctx.beginPath(); ctx.moveTo(x - 30, y + 40); ctx.lineTo(x, y); ctx.lineTo(x + 30, y + 44); ctx.closePath(); ctx.fill(); } ctx.restore();
        S3.haze(ctx, hor - 160, hor + 60, T.haze, night ? 0.35 : 0.55); }, { x0: -600, y0: 200, x1: 2520, y1: 800 }, 1)),
      L(-86, 0.4, S3.cached(ctx => {   // Mount Lee: dry grass, dense chaparral, snow patches, antennas + fence on the ridge
        const r = rng(seed);
        const hill = () => { ctx.beginPath(); ctx.moveTo(-600, 1000); for (let x = -600; x <= 2600; x += 16) ctx.lineTo(x, ridge(x)); ctx.lineTo(2600, 1000); ctx.closePath(); };
        hill(); ctx.fillStyle = (() => { const g = ctx.createLinearGradient(0, 280, 0, 950); g.addColorStop(0, T.grass[0]); g.addColorStop(1, T.grass[1]); return g; })(); ctx.fill();
        ctx.save(); hill(); ctx.clip();
        for (let i = 0; i < 4200; i++) { const x = -500 + r() * 2900, y = ridge(x) + Math.pow(r(), 0.9) * 600; const c = shade(T.grass[0], -0.25 + r() * 0.5); ctx.strokeStyle = rgba(c, 0.55); ctx.lineWidth = 1.2 + r(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3 + r() * 4, y - 6 - r() * 8); ctx.stroke(); }
        for (let i = 0; i < 260; i++) { const x = -500 + r() * 2900, y = ridge(x) + 10 + r() * 540; ctx.save(); ctx.filter = 'blur(2px)'; ctx.beginPath(); ctx.ellipse(x, y, 8 + r() * 26, 3 + r() * 6, (r() - 0.5) * 0.4, 0, TAU); ctx.fillStyle = rgba(T.snow, 0.5 + r() * 0.35); ctx.fill(); ctx.restore(); }
        for (let i = 0; i < 6; i++) { const x0 = 150 + i * 330 + r() * 80; ctx.save(); ctx.filter = 'blur(8px)'; ctx.beginPath(); ctx.moveTo(x0, ridge(x0) + 30); ctx.quadraticCurveTo(x0 + 70, ridge(x0) + 240, x0 - 30, 960); ctx.lineWidth = 12; ctx.strokeStyle = rgba(T.snow, 0.35); ctx.stroke(); ctx.restore(); }   // snow in the gullies
        const shr = []; for (let i = 0; i < 620; i++) { const x = -500 + r() * 2900, d = Math.pow(r(), 0.7); const y = ridge(x) + 10 + d * 560; shr.push([x, y, (8 + d * 30) * (0.6 + r() * 1.1)]); }
        shr.sort((a2, b2) => a2[1] - b2[1]).forEach(([x, y, w]) => { ctx.save(); ctx.filter = 'blur(2px)'; ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + 2, w * 0.7, w * 0.18, 0, 0, TAU); ctx.fillStyle = 'rgba(10,10,20,.25)'; ctx.fill(); ctx.restore(); shrubBlob(ctx, x, y, w, T.shrub, rgba(T.snow, 0.95), r, 0.75); });
        ctx.restore();
        // ridge: snow line, antennas, fence
        ctx.beginPath(); for (let x = -600; x <= 2600; x += 16) ctx.lineTo(x, ridge(x) + 2); ctx.lineWidth = 6; ctx.strokeStyle = rgba(T.snow, 0.9); ctx.stroke();
        if (o.tower !== false) { const tw = (tx, h, w) => { const ty = ridge(tx) + 4; ctx.strokeStyle = night ? '#4a4e68' : '#6a6e7a'; ctx.lineWidth = 3; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tx + sx * w, ty); ctx.lineTo(tx + sx * 2, ty - h); ctx.stroke(); } ctx.lineWidth = 1.5; for (let k = 0; k < h / 22; k++) { const y = ty - k * 22, ww = w * (1 - k * 22 / h); ctx.beginPath(); ctx.moveTo(tx - ww, y); ctx.lineTo(tx + ww, y - 22); ctx.moveTo(tx + ww, y); ctx.lineTo(tx - ww, y - 22); ctx.stroke(); } };
          tw(1540, 200, 22); tw(1690, 120, 14); tw(1330, 90, 10); for (const [x, y] of [[1600, ridge(1600) - 30], [1760, ridge(1760) - 26]]) { ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fillStyle = night ? '#8a90b0' : '#e8ecf2'; ctx.fill(); }
          ctx.strokeStyle = rgba(night ? '#8a90b0' : '#d8dce4', 0.7); ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = 1000; x <= 2400; x += 8) ctx.lineTo(x, ridge(x) - 14); ctx.stroke(); for (let x = 1000; x <= 2400; x += 40) { ctx.beginPath(); ctx.moveTo(x, ridge(x)); ctx.lineTo(x, ridge(x) - 16); ctx.stroke(); } }
        S3.haze(ctx, 250, 720, T.haze, night ? 0.1 : 0.14);
      }, { x0: -600, y0: 150, x1: 2520, y1: 1000 }, 1.5)),
      L(-84, 0.4, (ctx, t) => { if (o.tower === false) return; const tx = 1540, ty = ridge(1540) - 196; const on = (t % 1.4) < 0.7; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 26); g.addColorStop(0, `rgba(255,60,60,${on ? 0.95 : 0.25})`); g.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = g; ctx.fillRect(tx - 26, ty - 26, 52, 52); ctx.restore(); }),
      L(-70, 0.7, S3.cached(ctx => {   // near slope under snow: bigger snowy shrubs and rocks
        const r = rng(seed + 5); const edgeY = x => floor - 60 - 40 * Math.sin(x * 0.004 + seed) - 20 * Math.sin(x * 0.013);
        ctx.beginPath(); ctx.moveTo(-600, edgeY(-600)); for (let x = -600; x <= 2600; x += 24) ctx.lineTo(x, edgeY(x)); ctx.lineTo(2600, 1100); ctx.lineTo(-600, 1100); ctx.closePath();
        const g = ctx.createLinearGradient(0, floor - 120, 0, floor + 80); g.addColorStop(0, T.ground[0]); g.addColorStop(1, T.ground[1]); ctx.fillStyle = g; ctx.fill();
        for (let i = 0; i < 700; i++) { const x = -600 + r() * 3200, y = edgeY(x) + 4 + r() * 60; ctx.strokeStyle = rgba(T.grass[1], 0.5); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 8 - r() * 8); ctx.stroke(); }
        for (let i = 0; i < 26; i++) { const x = -400 + r() * 2900; shrubBlob(ctx, x, edgeY(x) + 20 + r() * 20, 50 + r() * 60, T.shrub, rgba(T.snow, 0.98), r, 0.9); }
        for (let i = 0; i < 6; i++) { const x = -200 + r() * 2300; S3.rock(ctx, x, edgeY(x) + 40, { w: 60 + r() * 80, h: 40 + r() * 40, seed: 30 + i, col: night ? '#4a4458' : '#8a8078', snow: true }); }
      }, { x0: -600, y0: 500, x1: 2520, y1: 1100 }, 1.5)),
      L(-60, 0.9, S3.cached(ctx => {   // snowy clearing / service road (where the car stops)
        const g = ctx.createLinearGradient(0, floor - 10, 0, 1300); g.addColorStop(0, T.ground[0]); g.addColorStop(1, T.ground[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-600, floor + 10); ctx.quadraticCurveTo(960, floor - 20, 2600, floor + 10); ctx.lineTo(2600, 1400); ctx.lineTo(-600, 1400); ctx.closePath(); ctx.fill();
        const r = rng(seed + 9); for (let i = 0; i < 700; i++) { const y = floor + Math.pow(r(), 1.3) * 400, x = -600 + r() * 3200, sz = 1 + (y - floor) / 160 * r(); ctx.fillStyle = r() < 0.5 ? rgba('#5a6080', 0.12) : rgba('#ffffff', 0.5); ctx.fillRect(x, y, sz * 2.4, sz); }
        // dirt showing in the old ruts
        for (const dy of [40, 130]) { ctx.save(); ctx.filter = 'blur(3px)'; ctx.beginPath(); ctx.moveTo(-600, floor + dy + 30); ctx.quadraticCurveTo(960, floor + dy - 10, 2600, floor + dy + 40); ctx.lineWidth = 18; ctx.strokeStyle = rgba(night ? '#3a3848' : '#7a6658', 0.35); ctx.stroke(); ctx.restore(); }
        S3.haze(ctx, floor - 40, floor + 80, T.haze, 0.08);
      }, { x0: -600, y0: floor - 60, x1: 2520, y1: 1300 }, 1.5)),
      L(-48, 1, S3.cached(ctx => { const r = rng(21); shrubBlob(ctx, -20, 1080, 260, T.shrub, rgba(T.snow, 0.98), r, 1); shrubBlob(ctx, 1980, 1080, 280, T.shrub, rgba(T.snow, 0.98), r, 1); }, { x0: -400, y0: 800, x1: 2320, y1: 1200 }, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 24, night ? '#c8d0ff' : '#ffffff', 4, [0, 300, 1920, 700])),
    ].filter(Boolean) };
  }

  /** letter factory: steel hall, skylights, shelves with giant letters, sparks */
  function factory(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.3, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0.4, shy: 0.3 }), layers: [
      L(-100, 0.2, S3.cached(ctx => {
        const g = ctx.createLinearGradient(0, -300, 0, floor); g.addColorStop(0, '#2a3040'); g.addColorStop(1, '#4a5468'); ctx.fillStyle = g; ctx.fillRect(-600, -400, 3200, floor + 400);
        for (let x = -600; x < 2600; x += 240) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, -400, 18, floor + 400); }
        for (let k = 0; k < 5; k++) { const x = -200 + k * 520; ctx.fillStyle = 'rgba(200,225,255,.22)'; ctx.beginPath(); ctx.moveTo(x, -60); ctx.lineTo(x + 300, -60); ctx.lineTo(x + 260, 60); ctx.lineTo(x + 40, 60); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = '#1a1e28'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-600, 100); ctx.lineTo(2600, 100); ctx.stroke(); ctx.lineWidth = 4; for (let x = -600; x < 2600; x += 90) { ctx.beginPath(); ctx.moveTo(x, 100); ctx.lineTo(x + 45, 60); ctx.lineTo(x + 90, 100); ctx.stroke(); }
        // shelving with giant letters
        const LET = 'ABCDEFGKMNPRSTUVXZ'; const r = rng(4);
        for (let row = 0; row < 2; row++) { const y = 470 + row * 260; ctx.fillStyle = '#3a4152'; ctx.fillRect(-600, y, 3200, 16); ctx.fillStyle = '#2a2f3c'; for (let x = -560; x < 2600; x += 420) ctx.fillRect(x, y - 240, 14, 256);
          for (let i = 0; i < 13; i++) { const x = -460 + i * 220 + r() * 30; const ch = LET[Math.floor(r() * LET.length)]; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.85 - row * 0.1; A2().letter(ctx, ch, { mode: 'day', s: 0.62 - row * 0.06, shadow: false }); ctx.restore(); } }
        const fg = ctx.createLinearGradient(0, floor, 0, 1300); fg.addColorStop(0, '#5a6070'); fg.addColorStop(1, '#2a2e38'); ctx.fillStyle = fg; ctx.fillRect(-600, floor, 3200, 500);
        ctx.fillStyle = '#e8c030'; for (let x = -600; x < 2600; x += 120) { ctx.save(); ctx.translate(x, floor + 40); ctx.transform(1, 0, -0.6, 1, 0, 0); ctx.fillRect(0, 0, 60, 14); ctx.restore(); }
        S3.haze(ctx, 200, floor, '#8aa0c0', 0.12);
      }, { x0: -600, y0: -400, x1: 2520, y1: 1300 }, 1.5)),
      L(-90, 0.3, (ctx, t) => { S3.godRays(ctx, 600, -80, Math.PI * 0.42, 6, 0.08, 1300, '#dfeaff', t); }),
      L(-80, 0.5, (ctx, t) => { // welding sparks far right
        const r = rng(Math.floor(t * 18)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const x0 = 1720, y0 = 640; const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, 80); g.addColorStop(0, `rgba(160,200,255,${0.5 + 0.4 * r()})`); g.addColorStop(1, 'rgba(160,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0 - 80, y0 - 80, 160, 160);
        for (let i = 0; i < 18; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.4, l = 20 + r() * 70; ctx.strokeStyle = `rgba(255,${200 + r() * 55},120,.9)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l + l * 0.3); ctx.stroke(); } ctx.restore(); }),
    ] };
  }

  /** Hollywood Boulevard: Walk of Fame sidewalk in perspective, storefronts, a theatre marquee. o.time 'dawn'|'night' */
  function boulevard(o = {}) { const night = o.time === 'night', floor = 880;
    return { ambience: 'city', vignette: night ? 0.32 : 0.18, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, night ? [[0, '#06081c'], [0.6, '#1a1a44'], [1, '#3a2a5a']] : [[0, '#3a4a8a'], [0.5, '#a08ab0'], [1, '#ffcaa0']], 520), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-97, 0.15, (ctx, t) => { if (night) drawStars(ctx, STARS2, t); else drawSun(ctx, 1650, 360, 52, t); }),
      L(-90, 0.3, S3.cached(ctx => { // the hill with the sign far away (top left)
        ctx.fillStyle = night ? '#141632' : '#8a7a90'; ctx.beginPath(); ctx.moveTo(-600, 470); ctx.quadraticCurveTo(200, 230, 700, 330); ctx.quadraticCurveTo(1000, 380, 1300, 470); ctx.closePath(); ctx.fill();
        if (!o.noSign) { ctx.save(); ctx.translate(260, 330); ctx.rotate(-0.08); A2().sign(ctx, 0, { s: 0.11, mode: night ? 'night' : 'dawn', gap: 190, missing: o.signMissing }); ctx.restore(); }
        S3.haze(ctx, 300, 520, night ? '#2a2a50' : '#f0c0a8', 0.3); }, { x0: -600, y0: 100, x1: 1500, y1: 600 }, 1.5)),
      L(-80, 0.55, S3.cached(ctx => { // storefronts
        const r = rng(7); for (let i = 0; i < 9; i++) { const x = -360 + i * 330, w = 300 + r() * 20, h = 300 + r() * 160, y = 560; const c = ['#c8a888', '#a8b8c8', '#d0a0a0', '#b8a8d0', '#e0c890'][i % 5];
          ctx.fillStyle = night ? shade(c, -0.65) : shade(c, -0.1); ctx.fillRect(x, y - h, w, h + 40); ctx.fillStyle = rgba('#000000', 0.15); ctx.fillRect(x + w - 30, y - h, 30, h + 40);
          for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { rr(ctx, x + 30 + k * 85, y - h + 40 + j * 90, 60, 60, 4); ctx.fillStyle = night ? (r() < 0.6 ? '#ffd98a' : '#1a2030') : '#5a7090'; ctx.fill(); }
          rr(ctx, x + 20, y - 20, w - 40, 60, 4); ctx.fillStyle = night ? '#ffeac0' : '#3a4a60'; ctx.fill(); }
        // theatre marquee (centre-right)
        const mx = 1140; rr(ctx, mx - 220, 160, 440, 120, 10); ctx.fillStyle = night ? '#2a0a14' : '#5a1a24'; ctx.fill(); ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 6; ctx.stroke();
        ctx.save(); ctx.font = '54px "Nunito-Black"'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe6a0'; ctx.fillText('CINE', mx, 238); ctx.restore();
        for (let k = 0; k < 22; k++) { circ(ctx, mx - 210 + k * 20, 168, 5); ctx.fillStyle = '#fff2b0'; ctx.fill(); circ(ctx, mx - 210 + k * 20, 272, 5); ctx.fill(); }
      }, { x0: -600, y0: 0, x1: 2520, y1: 700 }, 1.5)),
      L(-75, 0.55, (ctx, t) => { if (!night) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const mx = 1140; for (let k = 0; k < 22; k++) { const on = ((k + Math.floor(t * 8)) % 3) !== 0; if (!on) continue; for (const y of [168, 272]) { const g = ctx.createRadialGradient(mx - 210 + k * 20, y, 0, mx - 210 + k * 20, y, 16); g.addColorStop(0, 'rgba(255,230,150,.8)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(mx - 226 + k * 20, y - 16, 32, 32); } } ctx.restore(); }),
      L(-70, 0.7, S3.cached(ctx => { for (const x of [-120, 520, 1500, 2080]) { ctx.strokeStyle = night ? '#1a1a2a' : '#5a4a3a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x, 600); ctx.quadraticCurveTo(x + 20, 300, x + 6, 40); ctx.stroke();
          ctx.save(); ctx.translate(x + 6, 40); for (let k = 0; k < 9; k++) { ctx.rotate(TAU / 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(70, -30, 150, 40); ctx.quadraticCurveTo(70, 0, 0, 0); ctx.fillStyle = night ? '#141a24' : '#3a6a3a'; ctx.fill(); } ctx.restore(); } }, { x0: -600, y0: -200, x1: 2520, y1: 700 }, 1.5)),
      L(-60, 0.9, S3.cached(ctx => { // street + sidewalk with stars in perspective
        ctx.fillStyle = night ? '#16161e' : '#4a4a52'; ctx.fillRect(-600, 590, 3200, 90); ctx.fillStyle = 'rgba(255,220,120,.6)'; for (let x = -600; x < 2600; x += 120) ctx.fillRect(x, 630, 60, 6);
        ctx.fillStyle = night ? '#5a5560' : '#a8a0a0'; ctx.fillRect(-600, 680, 3200, 14);
        const g = ctx.createLinearGradient(0, 694, 0, 1300); g.addColorStop(0, night ? '#3a3440' : '#9a8e90'); g.addColorStop(1, night ? '#1a161e' : '#5a5054'); ctx.fillStyle = g; ctx.fillRect(-600, 694, 3200, 700);
        for (let row = 0; row < 4; row++) { const y0 = 700 + Math.pow(row / 4, 1.6) * 520, y1 = 700 + Math.pow((row + 1) / 4, 1.6) * 520; for (let k = -12; k <= 12; k++) { const x0 = 960 + k * (220 + row * 140); ctx.save(); ctx.translate(x0, (y0 + y1) / 2); const sx = 0.5 + row * 0.35; ctx.scale(sx, sx * 0.42);
          rr(ctx, -150, -150, 300, 300, 10); ctx.fillStyle = night ? '#221e28' : '#3a3440'; ctx.fill(); ctx.beginPath(); for (let q = 0; q < 10; q++) { const rr_ = q % 2 ? 50 : 120, a = -Math.PI / 2 + q * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } ctx.closePath(); ctx.fillStyle = night ? '#8a5a6a' : '#e09aac'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#c8a050'; ctx.stroke(); ctx.restore(); } }
        S3.haze(ctx, 680, 760, night ? '#2a2a50' : '#f0c8b0', 0.1);
      }, { x0: -600, y0: 560, x1: 2520, y1: 1300 }, 1.5)),
    ] };
  }

  /** boxing ring for the duel, in a dark cinema hall full of seats; spotlights */
  function ring(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.45, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.35 }), layers: [
      L(-100, 0.15, S3.cached(ctx => { const g = ctx.createLinearGradient(0, -300, 0, 900); g.addColorStop(0, '#0a0610'); g.addColorStop(1, '#24101c'); ctx.fillStyle = g; ctx.fillRect(-600, -400, 3200, 1400);
        for (let row = 0; row < 6; row++) { const y = 260 + row * 90; for (let x = -560 + (row % 2) * 40; x < 2600; x += 80) { rr(ctx, x, y, 66, 54, 12); ctx.fillStyle = shade('#a01828', -0.55 + row * 0.07); ctx.fill(); } }
      }, { x0: -600, y0: -400, x1: 2520, y1: 1100 }, 1.2)),
      L(-95, 0.2, S3.cached(ctx => { const r = rng(8); const C_ = ['USA', 'FRA', 'ITA', 'ESP', 'BRA', 'JPN', 'RUS', 'AUS', 'MEX', 'CAN', 'ARG', 'GBR', 'CHN', 'VNM', 'THA', 'KOR', 'LKA', 'PAK'];
        for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) { const x = -300 + i * 160 + (row % 2) * 80 + r() * 20, y = 330 + row * 120; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 0.7 - row * 0.12; A.ball(ctx, 0, C_[(i + row * 5) % C_.length], { r: 30 - row * 3, expr: ['smile', 'shock', 'happy'][(i + row) % 3] }); if ((i + row) % 3 === 0) { rr(ctx, 24, 0, 22, 26, 3); ctx.fillStyle = '#e8323c'; ctx.fill(); circ(ctx, 30, -4, 6); ctx.fillStyle = '#fff6d8'; ctx.fill(); circ(ctx, 40, -6, 6); ctx.fill(); } ctx.restore(); } }, { x0: -600, y0: 150, x1: 2520, y1: 800 }, 1.2)),
      L(-70, 0.8, S3.cached(ctx => { // the ring
        const y = floor - 40; ctx.save(); ctx.filter = 'blur(12px)'; ell(ctx, 960, y + 60, 900, 60); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(1780, y); ctx.lineTo(1900, y + 120); ctx.lineTo(20, y + 120); ctx.closePath(); const g = ctx.createLinearGradient(0, y, 0, y + 120); g.addColorStop(0, '#d8d4cc'); g.addColorStop(1, '#a8a49c'); ctx.fillStyle = g; ctx.fill();
        ctx.fillStyle = '#1a2a6a'; ctx.fillRect(20, y + 120, 1880, 70);
        for (const x of [140, 1780]) { const pg = ctx.createLinearGradient(x - 14, 0, x + 14, 0); pg.addColorStop(0, '#d8d8e0'); pg.addColorStop(1, '#8a8a96'); ctx.fillStyle = pg; ctx.fillRect(x - 14, y - 300, 28, 300); rr(ctx, x - 22, y - 310, 44, 24, 6); ctx.fillStyle = x < 960 ? '#d8202a' : '#2050d8'; ctx.fill(); }
        for (const [k, c] of [[0, '#d8202a'], [1, '#f4f4f4'], [2, '#2050d8']]) { ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(140, y - 260 + k * 80); ctx.quadraticCurveTo(960, y - 246 + k * 80, 1780, y - 260 + k * 80); ctx.stroke(); }
      }, { x0: -200, y0: 400, x1: 2120, y1: 1100 }, 1.5)),
      L(-40, 1, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, ph] of [[560, 0], [1360, 1.7]]) { const a = Math.sin(t * 0.7 + ph) * 0.15; ctx.save(); ctx.translate(x, -80); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, 'rgba(255,245,220,.28)'); g.addColorStop(1, 'rgba(255,245,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(320, 1000); ctx.lineTo(-320, 1000); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore(); }),
    ] };
  }

  /** Mumbai at sunrise: Arabian Sea, skyline, the hill (ground at y ≈ 940) — the BOLLYWOOD sign is a scene element */
  function mumbai(o = {}) { const hor = 560, floor = 880;
    return { ambience: 'ocean_far', vignette: 0.18, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.6, shy: 0.22 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#3a4a9a'], [0.45, '#e08aa0'], [0.75, '#ffb070'], [1, '#ffe0a0']], hor), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-98, 0.12, (ctx, t) => { drawSun(ctx, 300, hor - 40, 80, t); S3.godRays(ctx, 300, hor - 40, Math.PI * 0.15, 8, 0.1, 1800, '#ffe0b0', t); for (const [x, y, w, sd] of [[900, 180, 420, 3], [1600, 120, 380, 4]]) volCloud(ctx, ((x + t * 3) % 2600) - 300, y, w, sd, 'day'); }),
      L(-92, 0.25, S3.cached(ctx => { // 3D skyline over the water (right), snow on the roofs
        const sg = ctx.createLinearGradient(0, hor, 0, floor); sg.addColorStop(0, '#e8a890'); sg.addColorStop(1, '#5a5a8a'); ctx.fillStyle = sg; ctx.fillRect(-600, hor, 3200, floor - hor);
        const r = rng(12); const cs = ['#c89a8a', '#b8a0b0', '#d8b090', '#a8a0c0']; for (let i = 0; i < 16; i++) { const x = 760 + i * 92 + r() * 20, w = 60 + r() * 40, h = 90 + r() * 240; block(ctx, x, hor + 4, w, h, cs[i % 4], { snow: true, seed: i, dx: 14, dy: -8 }); }
        S3.haze(ctx, hor - 260, hor + 10, '#ffc8b0', 0.4); }, { x0: -600, y0: 100, x1: 2520, y1: 950 }, 1.2)),
      L(-88, 0.3, (ctx, t) => { const r = rng(5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 140; i++) { const y = hor + Math.pow(r(), 1.5) * (floor - hor), x = r() * 2400 - 300 + Math.sin(t + i) * 10; const near = Math.abs(x - 300) < 300 ? 1 : 0.35; ctx.fillStyle = `rgba(255,220,170,${(0.1 + 0.15 * Math.sin(t * 2 + i) ** 2) * near})`; ctx.fillRect(x, y, 10 + (y - hor) * 0.12, 2); } ctx.restore(); }),
      L(-70, 0.7, S3.cached(ctx => { // the hill (left/centre), palms, garland posts
        ctx.beginPath(); ctx.moveTo(-600, 1100); ctx.lineTo(-600, 640); ctx.quadraticCurveTo(300, 520, 900, 700); ctx.quadraticCurveTo(1300, 820, 2600, 860); ctx.lineTo(2600, 1100); ctx.closePath(); const g = ctx.createLinearGradient(0, 520, 0, 1000); g.addColorStop(0, '#8a8a4a'); g.addColorStop(1, '#4a5a2a'); ctx.fillStyle = g; ctx.fill();
        const r = rng(3); for (let i = 0; i < 90; i++) { const x = -500 + r() * 2900, y = 640 + r() * 300; ell(ctx, x, y, 14 + r() * 20, 8 + r() * 8); ctx.fillStyle = shade('#5a7a3a', -0.2 + r() * 0.3); ctx.fill(); }
        for (let i = 0; i < 40; i++) { ctx.save(); ctx.filter = 'blur(5px)'; ctx.beginPath(); ctx.ellipse(-500 + r() * 2900, 640 + r() * 280, 50 + r() * 120, 8 + r() * 14, 0, 0, TAU); ctx.fillStyle = 'rgba(255,248,248,.75)'; ctx.fill(); ctx.restore(); } for (const x of [1720, 1890]) palm(ctx, x, 900, 520, { snow: true });
        S3.haze(ctx, 600, 900, '#ffc8a0', 0.12); }, { x0: -600, y0: 300, x1: 2520, y1: 1100 }, 1.5)),
      L(-60, 0.9, S3.cached(ctx => { const g = ctx.createLinearGradient(0, floor, 0, 1300); g.addColorStop(0, '#f2ecec'); g.addColorStop(1, '#c8b8c0'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-600, floor + 10); ctx.quadraticCurveTo(960, floor - 20, 2600, floor + 10); ctx.lineTo(2600, 1400); ctx.lineTo(-600, 1400); ctx.closePath(); ctx.fill();
        const r = rng(4); for (let i = 0; i < 500; i++) { const y = floor + Math.pow(r(), 1.3) * 400; ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.07)'; ctx.fillRect(-600 + r() * 3200, y, 3, 2); }
        for (let i = 0; i < 26; i++) { const x = -500 + r() * 2900, y = floor + 20 + r() * 260; for (let k = 0; k < 5; k++) { circ(ctx, x + k * 7, y - k % 2 * 3, 6); ctx.fillStyle = k % 2 ? '#ff8a00' : '#ffc400'; ctx.fill(); } } }, { x0: -600, y0: floor - 60, x1: 2520, y1: 1300 }, 1.5)),
      L(-20, 1, (ctx, t) => S3.dust(ctx, t, 24, '#ffe0b0', 6, [0, 200, 1920, 800])),
    ] };
  }

  /** premiere night: red carpet in perspective, velvet ropes, theatre facade, searchlights, sign glowing on the far hill */
  function premiere(o = {}) { const floor = 880;
    return { ambience: 'city', vignette: 0.32, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.3 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#04061a'], [0.6, '#141a48'], [1, '#3a2a60']], 560), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-98, 0.12, (ctx, t) => { drawStars(ctx, STARS2, t); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, ph] of [[300, 0], [800, 1.2], [1200, 2.5], [1650, 3.6]]) { const a = Math.sin(t * 0.6 + ph) * 0.5; ctx.save(); ctx.translate(x, 600); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 0, -900); g.addColorStop(0, 'rgba(210,225,255,.22)'); g.addColorStop(1, 'rgba(210,225,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(90, -900); ctx.lineTo(-90, -900); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore(); }),
      L(-92, 0.25, S3.cached(ctx => { ctx.fillStyle = '#10122a'; ctx.beginPath(); ctx.moveTo(-600, 520); ctx.quadraticCurveTo(300, 300, 900, 380); ctx.quadraticCurveTo(1400, 430, 2600, 520); ctx.lineTo(2600, 700); ctx.lineTo(-600, 700); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(560, 400); ctx.rotate(-0.05); A2().sign(ctx, 0, { s: 0.15, mode: 'night', gap: 190, glow: 1 }); ctx.restore(); }, { x0: -600, y0: 150, x1: 2520, y1: 720 }, 1.5)),
      L(-80, 0.5, S3.cached(ctx => { // theatre facade
        const x0 = 360, x1 = 1560; ctx.fillStyle = '#2a0c18'; ctx.fillRect(x0, 300, x1 - x0, 420); ctx.fillStyle = '#4a1424'; for (let x = x0 + 40; x < x1; x += 120) ctx.fillRect(x, 300, 40, 420);
        rr(ctx, 660, 330, 600, 150, 14); ctx.fillStyle = '#1a0610'; ctx.fill(); ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 7; ctx.stroke();
        ctx.save(); ctx.font = '62px "Nunito-Black"'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe6a0'; ctx.fillText('GRAN ESTRENO', 960, 428); ctx.restore();
        for (let k = 0; k < 30; k++) { circ(ctx, 670 + k * 20, 338, 5); ctx.fillStyle = '#fff2b0'; ctx.fill(); circ(ctx, 670 + k * 20, 472, 5); ctx.fill(); }
        ctx.fillStyle = '#0a0408'; rr(ctx, 860, 520, 200, 200, 8); ctx.fill();
        const fg = ctx.createLinearGradient(0, 700, 0, 1300); fg.addColorStop(0, '#2a2430'); fg.addColorStop(1, '#100c14'); ctx.fillStyle = fg; ctx.fillRect(-600, 700, 3200, 700); }, { x0: -600, y0: 250, x1: 2520, y1: 1300 }, 1.5)),
      L(-75, 0.5, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 30; k++) { if (((k + Math.floor(t * 10)) % 4) === 0) continue; for (const y of [338, 472]) { const g = ctx.createRadialGradient(670 + k * 20, y, 0, 670 + k * 20, y, 14); g.addColorStop(0, 'rgba(255,230,150,.75)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(656 + k * 20, y - 14, 28, 28); } } const r = rng(Math.floor(t * 6)); for (let i = 0; i < 3; i++) { const x = r() * 1920, y = 560 + r() * 300; const g = ctx.createRadialGradient(x, y, 0, x, y, 60); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60, y - 60, 120, 120); } ctx.restore(); }),
      L(-60, 0.9, S3.cached(ctx => { // red carpet (perspective trapezoid) + ropes
        ctx.beginPath(); ctx.moveTo(880, 720); ctx.lineTo(1040, 720); ctx.lineTo(1560, 1300); ctx.lineTo(360, 1300); ctx.closePath(); const g = ctx.createLinearGradient(0, 720, 0, 1300); g.addColorStop(0, '#7a0a18'); g.addColorStop(1, '#c81828'); ctx.fillStyle = g; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 8; k++) { const y = 720 + Math.pow(k / 8, 1.5) * 580; ctx.fillRect(0, y, 1920, 2); }
        for (const side of [-1, 1]) { const pts = [0, 0.25, 0.5, 0.75, 1].map(u => { const y = 730 + Math.pow(u, 1.3) * 520; const half = 90 + (y - 720) * 1.05; return [960 + side * (half + 30), y]; });
          for (let k = 0; k < pts.length - 1; k++) { const [xa, ya] = pts[k], [xb, yb] = pts[k + 1]; ctx.strokeStyle = '#8a0a1a'; ctx.lineWidth = 6 + k * 3; ctx.beginPath(); ctx.moveTo(xa, ya - 40 - k * 20); ctx.quadraticCurveTo((xa + xb) / 2, (ya + yb) / 2 - 10 - k * 14, xb, yb - 40 - (k + 1) * 20); ctx.stroke(); }
          for (const [k, [x, y]] of pts.entries()) { const hgt = 40 + k * 20; ctx.fillStyle = '#d8a84a'; ctx.fillRect(x - 3 - k, y - hgt, 6 + 2 * k, hgt); circ(ctx, x, y - hgt, 6 + k * 2); ctx.fill(); } } }, { x0: -600, y0: 650, x1: 2520, y1: 1300 }, 1.5)),
    ] };
  }


  // ---------------------------------------------------------------- shared 3D bits
  /** a building block in light 3/4 view: front face + right side + roof, framed windows, snow on the roof/ledges */
  function block(ctx, x, yb, w, h, col, o = {}) { const dx = o.dx ?? 34, dy = o.dy ?? -18, night = o.night, r = rng(o.seed ?? (x | 0));
    ctx.beginPath(); ctx.moveTo(x + w, yb); ctx.lineTo(x + w + dx, yb + dy); ctx.lineTo(x + w + dx, yb - h + dy); ctx.lineTo(x + w, yb - h); ctx.closePath(); ctx.fillStyle = shade(col, night ? -0.75 : -0.32); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, yb - h); ctx.lineTo(x + dx, yb - h + dy); ctx.lineTo(x + w + dx, yb - h + dy); ctx.lineTo(x + w, yb - h); ctx.closePath(); ctx.fillStyle = o.snow ? (night ? '#a8b4d8' : '#f4f8ff') : shade(col, 0.2); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, shade(col, night ? -0.55 : 0.08)); g.addColorStop(1, shade(col, night ? -0.68 : -0.12)); ctx.fillStyle = g; ctx.fillRect(x, yb - h, w, h);
    const cols = Math.max(2, Math.floor(w / 70)), rows = Math.max(1, Math.floor((h - 60) / 80));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const wx = x + 18 + i * (w - 36) / cols, wy = yb - h + 30 + j * 80, ww = (w - 36) / cols - 16, wh = 50;
      ctx.fillStyle = shade(col, -0.45); ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); const lit = night ? r() < 0.55 : false; const wg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh); wg.addColorStop(0, lit ? '#ffe6a0' : night ? '#1a2234' : '#9ab8d8'); wg.addColorStop(1, lit ? '#e8a850' : night ? '#0e1420' : '#4a6a90'); ctx.fillStyle = wg; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(wx, wy, ww * 0.3, wh); if (o.snow) { ctx.fillStyle = night ? '#b8c4e4' : '#ffffff'; ctx.fillRect(wx - 4, wy + wh + 2, ww + 8, 5); } }
    if (o.snow) { ctx.fillStyle = night ? '#b8c4e4' : '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 4, yb - h + 2); ctx.lineTo(x + w + 4, yb - h + 2); ctx.lineTo(x + w + 4, yb - h + 10); for (let k = 0; k <= 8; k++) ctx.lineTo(x + w + 4 - k * (w + 8) / 8, yb - h + 8 + (k % 2) * 5); ctx.closePath(); ctx.fill(); } }
  /** a palm with optional snow on the fronds */
  function palm(ctx, x, yb, h, o = {}) { ctx.strokeStyle = o.night ? '#1a1a2a' : '#6a4e32'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, yb); ctx.quadraticCurveTo(x + 24, yb - h * 0.5, x + 8, yb - h); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; for (let k = 0; k < 12; k++) { const y = yb - k * h / 12; ctx.beginPath(); ctx.moveTo(x - 7 + k * 0.8, y); ctx.lineTo(x + 9 + k * 0.8, y - 4); ctx.stroke(); }
    ctx.save(); ctx.translate(x + 8, yb - h); for (let k = 0; k < 9; k++) { ctx.rotate(TAU / 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(80, -36, 168, 40); ctx.quadraticCurveTo(80, 4, 0, 0); const g = ctx.createLinearGradient(0, 0, 160, 30); g.addColorStop(0, o.night ? '#1a2a24' : '#3f7a34'); g.addColorStop(1, o.night ? '#0e1814' : '#1e4a1c'); ctx.fillStyle = g; ctx.fill();
      if (o.snow) { ctx.beginPath(); ctx.moveTo(10, -3); ctx.quadraticCurveTo(80, -38, 150, 20); ctx.quadraticCurveTo(80, -26, 10, -3); ctx.fillStyle = o.night ? '#b8c4e4' : 'rgba(255,255,255,.92)'; ctx.fill(); } } ctx.restore(); }

  /** winter beach (Hollywood, Florida, under an unusual snowfall) */
  function beachW(o = {}) { const hor = 520, floor = 880;
    return { ambience: 'ocean', vignette: 0.16, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.22 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, [[0, '#7c95b8'], [0.6, '#c4d0e0'], [1, '#e8eef4']], hor), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-98, 0.12, (ctx, t) => { drawSun(ctx, 1480, 190, 46, t); ctx.save(); ctx.globalAlpha = 0.85; for (const [x, y, w, sd] of [[300, 160, 480, 1], [1000, 110, 520, 2], [1700, 180, 420, 3]]) volCloud(ctx, ((x + t * 3) % 2600) - 300, y, w, sd, 'day'); ctx.restore(); }),
      L(-90, 0.3, (ctx, t) => { const g = ctx.createLinearGradient(0, hor, 0, 760); g.addColorStop(0, '#5a7896'); g.addColorStop(1, '#3a5a78'); ctx.fillStyle = g; ctx.fillRect(-600, hor, 3200, 260);
        ctx.strokeStyle = 'rgba(230,240,250,.45)'; ctx.lineWidth = 2; for (let k = 0; k < 9; k++) { const y = hor + 12 + k * k * 3.2; ctx.beginPath(); for (let x = -600; x <= 2600; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 1.4 + k) * (2 + k * 0.4)); ctx.stroke(); }
        const sw = Math.sin(t * 0.9) * 18; ctx.fillStyle = 'rgba(245,250,255,.85)'; ctx.beginPath(); ctx.moveTo(-600, 760 + sw * 0.3); for (let x = -600; x <= 2600; x += 30) ctx.lineTo(x, 752 + Math.sin(x * 0.01 + t) * 6 + sw * 0.3); ctx.lineTo(2600, 780); ctx.lineTo(-600, 780); ctx.closePath(); ctx.fill(); }),
      L(-70, 0.7, S3.cached(ctx => { // sand with snow drifts
        const g = ctx.createLinearGradient(0, 760, 0, 1300); g.addColorStop(0, '#d8c8a8'); g.addColorStop(1, '#b8a482'); ctx.fillStyle = g; ctx.fillRect(-600, 768, 3200, 600);
        const r = rng(4); for (let i = 0; i < 60; i++) { const x = -500 + r() * 2900, y = 790 + Math.pow(r(), 0.8) * 320; ctx.save(); ctx.filter = 'blur(4px)'; ctx.beginPath(); ctx.ellipse(x, y, 60 + r() * 160, 10 + r() * 18, 0, 0, TAU); ctx.fillStyle = 'rgba(250,252,255,.9)'; ctx.fill(); ctx.restore(); }
        for (let i = 0; i < 400; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(120,100,70,.18)' : 'rgba(255,255,255,.5)'; ctx.fillRect(-600 + r() * 3200, 780 + r() * 400, 3, 2); }
        S3.rock(ctx, 1650, 800, { w: 260, h: 150, seed: 7, col: '#5a5e68', snow: true }); S3.rock(ctx, 1500, 815, { w: 120, h: 70, seed: 8, col: '#5a5e68', snow: true }); }, { x0: -600, y0: 700, x1: 2520, y1: 1300 }, 1.5)),
      L(-50, 1, S3.cached(ctx => { palm(ctx, 90, 1060, 560, { snow: true }); palm(ctx, 1860, 1040, 480, { snow: true }); }, { x0: -400, y0: 200, x1: 2320, y1: 1200 }, 1.5)),
    ] };
  }

  /** Hollywood Boulevard in winter: 3D buildings, theatre marquee, Walk of Fame sidewalk with a few clear stars */
  function boulevardW(o = {}) { const night = o.time === 'night';
    return { ambience: 'city', vignette: night ? 0.32 : 0.18, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: -0.5, shy: 0.25 }), layers: [
      L(-100, 0.1, S3.cached(ctx => sky(ctx, night ? [[0, '#06081c'], [0.6, '#1a1a44'], [1, '#3a2a5a']] : [[0, '#4a5a90'], [0.5, '#a89ab8'], [1, '#ffd0b0']], 520), { x0: -600, y0: -500, x1: 2520, y1: 1100 }, 1)),
      L(-90, 0.3, S3.cached(ctx => { ctx.fillStyle = night ? '#141632' : '#8a7a98'; ctx.beginPath(); ctx.moveTo(-600, 430); ctx.quadraticCurveTo(200, 210, 700, 300); ctx.quadraticCurveTo(1000, 350, 1300, 430); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(60, 270); ctx.quadraticCurveTo(200, 210, 420, 250); ctx.quadraticCurveTo(220, 240, 60, 270); ctx.fill();
        ctx.save(); ctx.translate(240, 300); ctx.rotate(-0.08); A2().sign(ctx, 0, { s: 0.09, mode: night ? 'night' : 'dawn', missing: o.signMissing }); ctx.restore(); S3.haze(ctx, 250, 480, night ? '#2a2a50' : '#f0c8b8', 0.3); }, { x0: -600, y0: 100, x1: 1500, y1: 600 }, 1.5)),
      L(-80, 0.55, S3.cached(ctx => { const cs = ['#c8a888', '#a8b8c8', '#d0a0a0', '#b8a8d0', '#e0c890', '#a8c8b0']; const r = rng(7);
        for (let i = 0; i < 8; i++) { const x = -380 + i * 330, w = 290, h = 260 + r() * 180; block(ctx, x, 590, w, h, cs[i % 6], { night, snow: true, seed: i + 3 }); }
        const mx = 1140; ctx.save(); ctx.translate(mx, 230); K.slab(ctx, () => rr(ctx, -230, -60, 460, 120, 12), night ? '#2a0a14' : '#6a1a24', { depth: 14, side: '#2a0608', box: [-230, -60, 460, 120] }); ctx.font = '58px "Nunito-Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe6a0'; ctx.fillText('CINE', 0, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(-236, -66, 472, 10); ctx.restore();
        for (let k = 0; k < 22; k++) { circ(ctx, mx - 210 + k * 20, 178, 5); ctx.fillStyle = '#fff2b0'; ctx.fill(); circ(ctx, mx - 210 + k * 20, 282, 5); ctx.fill(); } }, { x0: -600, y0: 0, x1: 2520, y1: 700 }, 1.5)),
      L(-75, 0.55, (ctx, t) => { if (!night) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const mx = 1140; for (let k = 0; k < 22; k++) { if (((k + Math.floor(t * 8)) % 3) === 0) continue; for (const y of [178, 282]) { const g = ctx.createRadialGradient(mx - 210 + k * 20, y, 0, mx - 210 + k * 20, y, 16); g.addColorStop(0, 'rgba(255,230,150,.8)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(mx - 226 + k * 20, y - 16, 32, 32); } } ctx.restore(); }),
      L(-70, 0.7, S3.cached(ctx => { for (const x of [-120, 520, 1500, 2080]) palm(ctx, x, 610, 560, { night, snow: true }); }, { x0: -600, y0: -200, x1: 2520, y1: 700 }, 1.5)),
      L(-60, 0.9, S3.cached(ctx => { // street with slush + sidewalk in perspective
        ctx.fillStyle = night ? '#1a1a22' : '#5a5a62'; ctx.fillRect(-600, 590, 3200, 96); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let x = -600; x < 2600; x += 160) { ctx.save(); ctx.filter = 'blur(3px)'; ctx.beginPath(); ctx.ellipse(x, 600 + (x % 3) * 20, 70, 6, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = 'rgba(255,220,120,.7)'; for (let x = -600; x < 2600; x += 120) ctx.fillRect(x, 636, 60, 5);
        ctx.fillStyle = night ? '#7a7888' : '#d8d4d8'; ctx.fillRect(-600, 686, 3200, 16); ctx.fillStyle = '#ffffff'; ctx.fillRect(-600, 682, 3200, 6);
        const g = ctx.createLinearGradient(0, 702, 0, 1300); g.addColorStop(0, night ? '#4a4450' : '#a8a0a4'); g.addColorStop(1, night ? '#24202a' : '#6a6268'); ctx.fillStyle = g; ctx.fillRect(-600, 702, 3200, 700);
        ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let k = 0; k < 7; k++) { const y = 702 + Math.pow(k / 7, 1.6) * 520; ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(2600, y); ctx.stroke(); } for (let x = -1800; x < 3800; x += 180) { ctx.beginPath(); ctx.moveTo(960 + (x - 960) * 0.4, 702); ctx.lineTo(960 + (x - 960) * 1.7, 1300); ctx.stroke(); }
        for (const [x, y, sc] of [[260, 760, 0.55], [1640, 770, 0.6], [-40, 960, 1.0]]) { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc * 0.42); ctx.globalAlpha = 0.6; ctx.beginPath(); for (let q = 0; q < 10; q++) { const rr_ = q % 2 ? 50 : 120, a = -Math.PI / 2 + q * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } ctx.closePath(); ctx.fillStyle = '#d890a4'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#b8904a'; ctx.stroke(); ctx.restore(); }
        const r = rng(9); for (let i = 0; i < 26; i++) { const x = -500 + r() * 2900, y = 712 + r() * 500; if (Math.abs(x - 960) < 420 && y > 720 && y < 1000) continue; ctx.save(); ctx.filter = 'blur(5px)'; ctx.beginPath(); ctx.ellipse(x, y, 40 + r() * 90, 6 + r() * 10, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); ctx.restore(); }
      }, { x0: -600, y0: 560, x1: 2520, y1: 1300 }, 1.5)),
    ] };
  }

  /** cinema hall in 3D for the duel: tiered seats with backs/armrests in perspective, balcony, curtains, ring in the middle */
  function seat(ctx, x, y, s, col) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-30, 30, 60, 8);
    rr(ctx, -28, -48, 56, 60, 16); ctx.fillStyle = (() => { const g = ctx.createLinearGradient(-28, -48, 28, 12); g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.35)); return g; })(); ctx.fill();
    rr(ctx, -30, 4, 60, 22, 8); ctx.fillStyle = (() => { const g = ctx.createLinearGradient(0, 4, 0, 26); g.addColorStop(0, shade(col, 0.1)); g.addColorStop(1, shade(col, -0.5)); return g; })(); ctx.fill();
    for (const sx of [-1, 1]) { rr(ctx, sx * 30 - 5, -12, 10, 40, 4); ctx.fillStyle = '#1a1014'; ctx.fill(); } ctx.restore(); }
  function ringHall(o = {}) { const floor = 900;
    return { ambience: 'room_soft', vignette: 0.42, noFit: true, worldHost: true, sun3d: S3.sunOf({ shx: 0, shy: 0.35 }), layers: [
      L(-100, 0.15, S3.cached(ctx => { const g = ctx.createLinearGradient(0, -300, 0, 900); g.addColorStop(0, '#0c0610'); g.addColorStop(1, '#2a0e18'); ctx.fillStyle = g; ctx.fillRect(-600, -400, 3200, 1500);
        for (const x of [-500, 2050]) { for (let k = 0; k < 14; k++) { const g2 = ctx.createLinearGradient(x + k * 40, 0, x + k * 40 + 40, 0); g2.addColorStop(0, '#3a0a14'); g2.addColorStop(0.5, '#8a1a2a'); g2.addColorStop(1, '#3a0a14'); ctx.fillStyle = g2; ctx.fillRect(x + k * 40, -400, 40, 1300); } }
        ctx.fillStyle = '#1e0a10'; ctx.fillRect(-600, 120, 3200, 70); ctx.fillStyle = '#d8a84a'; ctx.fillRect(-600, 186, 3200, 6); for (let x = -580; x < 2600; x += 60) { ctx.fillStyle = '#e8c06a'; circ(ctx, x, 150, 7); ctx.fill(); }
        const C_ = ['USA', 'FRA', 'ITA', 'ESP', 'BRA', 'JPN', 'RUS', 'AUS', 'MEX', 'CAN', 'ARG', 'GBR', 'CHN', 'VNM', 'THA', 'KOR', 'LKA', 'PAK']; const r = rng(8);
        for (let row = 0; row < 5; row++) { const y = 300 + row * 100, s = 0.55 + row * 0.12, step = 70 * s + 14; for (let x = -560 + (row % 2) * step / 2; x < 2600; x += step) { const sit = r() < 0.42; seat(ctx, x, y, s, '#b01828'); if (sit) { ctx.save(); ctx.translate(x, y - 22 * s); ctx.globalAlpha = 0.95; A.ball(ctx, 0, C_[Math.floor(r() * C_.length)], { r: 26 * s, expr: ['smile', 'happy', 'shock', 'suspicious'][Math.floor(r() * 4)] }); ctx.restore(); } } ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-600, y + 30 * s, 3200, 10 * s); }
      }, { x0: -600, y0: -400, x1: 2520, y1: 1100 }, 1.2)),
      L(-70, 0.8, S3.cached(ctx => { const y = floor - 40; ctx.save(); ctx.filter = 'blur(12px)'; ell(ctx, 960, y + 60, 900, 60); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(1780, y); ctx.lineTo(1900, y + 120); ctx.lineTo(20, y + 120); ctx.closePath(); const g = ctx.createLinearGradient(0, y, 0, y + 120); g.addColorStop(0, '#d8d4cc'); g.addColorStop(1, '#a8a49c'); ctx.fillStyle = g; ctx.fill();
        const sg = ctx.createLinearGradient(0, y + 120, 0, y + 190); sg.addColorStop(0, '#2a3a8a'); sg.addColorStop(1, '#0e1640'); ctx.fillStyle = sg; ctx.fillRect(20, y + 120, 1880, 70);
        for (const x of [140, 1780]) { const pg = ctx.createLinearGradient(x - 14, 0, x + 14, 0); pg.addColorStop(0, '#f0f0f6'); pg.addColorStop(1, '#7a7a86'); ctx.fillStyle = pg; ctx.fillRect(x - 14, y - 300, 28, 300); rr(ctx, x - 22, y - 310, 44, 24, 6); ctx.fillStyle = x < 960 ? '#d8202a' : '#2050d8'; ctx.fill(); }
        for (const [k, c] of [[0, '#d8202a'], [1, '#f4f4f4'], [2, '#2050d8']]) { ctx.strokeStyle = shade(c, -0.4); ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(140, y - 258 + k * 80); ctx.quadraticCurveTo(960, y - 244 + k * 80, 1780, y - 258 + k * 80); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.stroke(); }
      }, { x0: -200, y0: 400, x1: 2120, y1: 1100 }, 1.5)),
      L(-40, 1, (ctx, t) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, ph] of [[560, 0], [1360, 1.7]]) { const a = Math.sin(t * 0.7 + ph) * 0.15; ctx.save(); ctx.translate(x, -80); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, 'rgba(255,245,220,.26)'); g.addColorStop(1, 'rgba(255,245,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(320, 1000); ctx.lineTo(-320, 1000); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore(); }),
    ] };
  }

  return { lee, factory, boulevard: boulevardW, ring: ringHall, mumbai, premiere, beachW };
}
