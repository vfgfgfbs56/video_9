// bprops.mjs — original drawings for "¿Quién robó el Obelisco?" (volume look: key light upper-left, gradients, soft
// shadows, no thick outlines): the Obelisco (day / floodlit night / Christmas-tree dress), the two giant black gloves that
// come down from the clouds, the opening clouds, the long lowboy truck, the BA colectivo + the tiny hidden toy colectivo,
// the colectivero, the llama, the three clues (note, torn ticket, dented thermos), mate + tereré, the 1939 newspaper,
// phone (hidden-number call, selfie), the Washington Monument, the Montevideo obelisk, the lineup height wall,
// bombos and flags, title, "¿ORIGINAL O TRUCHO?" board, fireworks.
import { C } from './lib.mjs';
import { volCloud } from '../engine/sky.mjs';
import * as M3 from './m3d.mjs';
import * as CITY from './city.mjs';
import * as P3 from './pics3d.mjs';
import * as SP3 from './sprites3d.mjs';
import * as MD from './models3d.mjs';

export function makeBProps(K, A, A2, M) {
  const { rr, circ, ell, rgba, mix, shade, clamp, TAU, rng, slab, text, lerp } = K; const E = A.E;
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops, ox = 0, oy = 0) => { const g = ctx.createRadialGradient(x + ox, y + oy, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const shadow = (ctx, x, y, w, h = 12, a = 0.38, b = 8) => { ctx.save(); ctx.filter = `blur(${b}px)`; ell(ctx, x, y, w, h); ctx.fillStyle = `rgba(10,8,20,${a})`; ctx.fill(); ctx.restore(); };
  const glow = (ctx, x, y, r, col, a = 0.6) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(col, a)], [1, rgba(col, 0)]]); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); };
  const fn = (v, t) => (typeof v === 'function' ? v(t) : v);
  const { talkOf, speakingOf, nameTag } = M;

  // ======================================================================= THE OBELISCO (origin = centre of the base, on the ground)
  /** o: { h: height px, night, lit (floodlight 0..1), xmas, windows, base: bool } — 3/4 view: lit front face + shaded side face */
  function obelisk(ctx, t, o = {}) {
    const H = o.h ?? 720, bw = H * 0.1, tw = H * 0.058, side = 0.42, pyr = H * 0.075, night = !!o.night;
    const yTop = -H + pyr;
    if (o.base !== false) shadow(ctx, H * 0.08, 6, bw * 2.4, bw * 0.28, 0.45, 10);
    // faces as polygons: front (left of the edge) and side (right)
    const fL = x => x, edge = 0.18;   // the vertical edge sits a little right of centre
    const P = (u, y, s) => { const w = lerp(bw, tw, (-y) / (H - pyr)); return -w / 2 + u * w * (s ? side : 1); };
    const front = () => { ctx.beginPath(); ctx.moveTo(-bw / 2, 0); ctx.lineTo(-bw / 2 + bw * (1 - edge) , 0); ctx.lineTo(-tw / 2 + tw * (1 - edge), yTop); ctx.lineTo(-tw / 2, yTop); ctx.closePath(); };
    const sideF = () => { ctx.beginPath(); ctx.moveTo(-bw / 2 + bw * (1 - edge), 0); ctx.lineTo(bw / 2 + bw * side * 0.2, 0); ctx.lineTo(tw / 2 + tw * side * 0.2, yTop); ctx.lineTo(-tw / 2 + tw * (1 - edge), yTop); ctx.closePath(); };
    const stoneL = night ? '#f4e6cc' : '#f2ede2', stoneM = night ? '#c8b48e' : '#d8d0c0', stoneS = night ? '#7a6a58' : '#a49a88';
    front(); ctx.fillStyle = lin(ctx, 0, 0, 0, yTop, night ? [[0, '#fff2d8'], [0.35, stoneL], [1, '#9a8a78']] : [[0, stoneM], [0.6, stoneL], [1, '#fbf8f2']]); ctx.fill();
    front(); ctx.fillStyle = lin(ctx, -bw / 2, 0, bw * 0.3, 0, [[0, 'rgba(255,255,255,.18)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.06)']]); ctx.fill();
    sideF(); ctx.fillStyle = lin(ctx, 0, 0, 0, yTop, night ? [[0, '#c8a880'], [0.4, stoneS], [1, '#4a3e38']] : [[0, stoneS], [1, shade(stoneS, 0.12)]]); ctx.fill();
    // stone courses (very subtle)
    ctx.save(); front(); ctx.clip(); ctx.strokeStyle = night ? 'rgba(90,60,30,.14)' : 'rgba(80,70,60,.10)'; ctx.lineWidth = 1.5; for (let y = -30; y > yTop; y -= H * 0.045) { ctx.beginPath(); ctx.moveTo(-bw, y); ctx.lineTo(bw, y); ctx.stroke(); } ctx.restore();
    // the door at the foot + four small windows under the top
    const dw = bw * 0.26, dh = H * 0.05; rr(ctx, -bw / 2 + bw * 0.3 - dw / 2, -dh, dw, dh, 4); ctx.fillStyle = night ? '#3a2a1a' : '#5a4a3a'; ctx.fill();
    if (o.windows !== false) { const wy = yTop + H * 0.035, ww = tw * 0.22; rr(ctx, -tw / 2 + tw * 0.38 - ww / 2, wy, ww, ww * 1.3, 2); ctx.fillStyle = night ? '#ffd890' : '#3a4a6a'; ctx.fill(); if (night) glow(ctx, -tw / 2 + tw * 0.38, wy + ww * 0.6, 30, '#ffd890', 0.5);
      rr(ctx, tw * 0.3, wy, ww * 0.5, ww * 1.3, 2); ctx.fillStyle = night ? '#c89a50' : '#2a3a52'; ctx.fill(); }
    // pyramidion
    ctx.beginPath(); ctx.moveTo(-tw / 2, yTop); ctx.lineTo(-tw / 2 + tw * (1 - edge), yTop); ctx.lineTo(-tw * 0.06, -H); ctx.closePath(); ctx.fillStyle = night ? '#e8d4b0' : '#faf6ee'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-tw / 2 + tw * (1 - edge), yTop); ctx.lineTo(tw / 2 + tw * side * 0.2, yTop); ctx.lineTo(-tw * 0.06, -H); ctx.closePath(); ctx.fillStyle = night ? '#6a5848' : '#b8ae9c'; ctx.fill();
    if (o.xmas) {   // dressed as a Christmas tree: a green cone of lights wrapped around it
      const r = rng(4); ctx.save(); ctx.beginPath(); ctx.moveTo(0, -H - 30); ctx.lineTo(H * 0.2, -4); ctx.lineTo(-H * 0.2, -4); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, -H, 0, 0, [[0, 'rgba(30,150,80,.55)'], [1, 'rgba(10,90,50,.7)']]); ctx.fill(); ctx.restore();
      for (let i = 0; i < 70; i++) { const u = r(), y = -H * (1 - u) - 10, w = H * 0.2 * u, x = (r() * 2 - 1) * w; const c = ['#ffd23f', '#ff4a5a', '#4ad0ff', '#ffffff'][i % 4]; const on = Math.sin(t * 3 + i) > -0.3; circ(ctx, x, y, 4); ctx.fillStyle = on ? c : shade(c, -0.5); ctx.fill(); if (on) glow(ctx, x, y, 14, c, 0.5); }
      ctx.save(); ctx.translate(0, -H - 36); ctx.rotate(Math.sin(t) * 0.05); ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr_ = k % 2 ? 10 : 24; ctx.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); glow(ctx, 0, 0, 50, '#ffd23f', 0.6); ctx.restore(); }
    if (night && o.lit !== 0) { const L = o.lit ?? 1; ctx.save(); ctx.globalCompositeOperation = 'lighter'; front(); ctx.fillStyle = lin(ctx, 0, 0, 0, -H * 0.7, [[0, `rgba(255,220,160,${0.35 * L})`], [1, 'rgba(255,220,160,0)']]); ctx.fill(); ctx.restore(); glow(ctx, 0, -H * 0.5, H * 0.32, '#ffcf8a', 0.14 * L); }
    if (o.base !== false) {   // small plinth + the oval garden
      ell(ctx, H * 0.02, 4, bw * 2.0, bw * 0.34); ctx.fillStyle = night ? 'rgba(40,70,40,.9)' : '#5a9a4a'; ctx.fill(); ell(ctx, H * 0.02, 2, bw * 1.75, bw * 0.26); ctx.fillStyle = night ? 'rgba(60,96,56,.9)' : '#78b860'; ctx.fill();
      rr(ctx, -bw * 0.62, -8, bw * 1.36, 12, 3); ctx.fillStyle = night ? '#9a8a74' : '#c8c0b0'; ctx.fill(); }
  }
  /** Obelisco element. o.lift(t) → { dy, rot } (rotation around the base), o.tilt for lying (truck/grass) */
  const Obelisco = (o = {}) => E({ h: (o.h ?? 720) + 40, in: o.in ?? 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => {
    const L = o.lift ? o.lift(t) : null; if (L) { ctx.translate(L.dx ?? 0, L.dy ?? 0); ctx.rotate(L.rot ?? 0); }
    obelisk(ctx, t, { ...o, base: o.base ?? !L, lit: fn(o.lit, t) }); });
  /** the square hole left in the plaza */
  const Hole = (o = {}) => E({ h: 80, in: o.in ?? 'none', sfx: { in: false }, qa: false, ...o }, (ctx, t) => { const w = o.w ?? 180, n = !!o.night;
    ell(ctx, 0, 0, w * 1.3, w * 0.24); ctx.fillStyle = n ? 'rgba(40,70,40,.9)' : '#5a9a4a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 + 30, -18); ctx.lineTo(w / 2 + 30, -18); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fillStyle = '#1a140e'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2, 8); ctx.lineTo(-w / 2, 8); ctx.fillStyle = n ? '#7a6a58' : '#a89c86'; ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -2); ctx.lineTo(-w / 2 + 30, -16); ctx.lineTo(w / 2 + 20, -16); ctx.lineTo(w / 2 - 4, -2); ctx.closePath(); ctx.fill(); });

  // ======================================================================= GIANT BLACK GLOVES
  /** a glossy black glove, wrist at (0,0), fingers pointing down (+y). o: { grip 0..1 (closed around a tip), wave, side ±1, sleeve } */
  function glove(ctx, t, o = {}) {
    const s = o.side ?? 1, grip = clamp(o.grip ?? 0), sc = o.s ?? 1; ctx.save(); ctx.scale(s * sc, sc);
    const sl = o.sleeve ?? '#1c1f2a';
    // sleeve going up off frame (soft cylinder)
    ctx.fillStyle = lin(ctx, -80, 0, 80, 0, [[0, shade(sl, 0.35)], [0.35, sl], [1, shade(sl, -0.45)]]); ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(-86, -2400); ctx.lineTo(86, -2400); ctx.lineTo(70, 0); ctx.closePath(); ctx.fill();
    if (o.stripes) { ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const y of [-170, -120]) ctx.fillRect(-74, y, 148, 18); }
    const black = (x0, x1) => lin(ctx, x0, 0, x1, 0, [[0, '#4a4f60'], [0.25, '#22252f'], [0.7, '#0e1016'], [1, '#05060a']]);
    // cuff
    rr(ctx, -82, -30, 164, 60, 24); ctx.fillStyle = black(-82, 82); ctx.fill(); ctx.strokeStyle = 'rgba(150,160,190,.35)'; ctx.lineWidth = 3; ctx.stroke();
    // palm / back of the hand
    ctx.beginPath(); ctx.moveTo(-74, 20); ctx.lineTo(74, 20); ctx.quadraticCurveTo(86, 110, 76, 170); ctx.lineTo(-76, 170); ctx.quadraticCurveTo(-86, 110, -74, 20); ctx.closePath(); ctx.fillStyle = black(-80, 80); ctx.fill();
    // four fingers side by side; curling (grip) shortens them as they bend towards the viewer
    const fw = 34;
    for (let k = 0; k < 4; k++) { const cx = -54 + k * 36, L1 = (k === 0 ? 92 : k === 3 ? 84 : 112 - Math.abs(k - 1.5) * 6) * (1 - 0.45 * grip), sway = o.wave ? Math.sin(t * 10 + k * 0.7) * 8 : 0;
      ctx.save(); ctx.translate(cx + sway * 0.3, 160); ctx.rotate((k - 1.5) * 0.03 * (1 - grip) + (o.wave ? Math.sin(t * 10 + k) * 0.06 : 0));
      rr(ctx, -fw / 2, 0, fw, L1, fw / 2); ctx.fillStyle = black(-fw / 2, fw / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(200,212,245,.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-fw * 0.22, 10); ctx.lineTo(-fw * 0.22, L1 - 16); ctx.stroke();
      if (grip > 0.3) { ctx.fillStyle = `rgba(170,185,225,${0.35 * grip})`; ell(ctx, 0, L1 * 0.45, fw * 0.36, 5); ctx.fill(); }
      ctx.restore(); }
    // thumb (out to the side, wraps in when gripping)
    ctx.save(); ctx.translate(76, 70); ctx.rotate(lerp(-0.55, 0.35, grip)); rr(ctx, -19, 0, 38, 104, 19); ctx.fillStyle = black(-19, 19); ctx.fill(); ctx.strokeStyle = 'rgba(200,212,245,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-6, 86); ctx.stroke(); ctx.restore();
    // glossy highlight + stitched seams on the back of the hand
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, -34, 70, 0, 80, [[0, 'rgba(170,190,240,.32)'], [1, 'rgba(170,190,240,0)']]); ctx.fillRect(-120, -20, 170, 180); ctx.restore();
    ctx.strokeStyle = 'rgba(140,150,180,.45)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]); for (const x of [-36, 0, 36]) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x * 1.05, 150); ctx.stroke(); } ctx.setLineDash([]);
    ctx.restore();
  }
  /** a glove element: o.path(t) → { x, y, grip, rot } in stage coords (element x/y = 0) */
  const Glove = (o = {}) => E({ x: 0, y: 0, h: 600, in: 'none', sfx: { in: false }, qa: false, bleed: true, z: o.z ?? 30, ...o }, (ctx, t) => { const P = o.path(t); ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.rot ?? 0); glove(ctx, t, { ...o, grip: P.grip, wave: P.wave }); ctx.restore(); });

  /** cloud bank across the top of the frame that parts in the middle; o.open(t) 0..1, o.night */
  const Clouds = (o = {}) => E({ x: 0, y: 0, h: 500, in: 'none', sfx: { in: false }, qa: false, bleed: true, z: o.z ?? 32, ...o }, (ctx, t) => {
    const op = clamp(fn(o.open, t) ?? 0), cx = o.cx ?? 960, style = o.night ? 'night' : 'day';
    if (op > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, cx, 40, 10, 520, [[0, `rgba(255,236,190,${0.55 * op})`], [0.5, `rgba(200,190,255,${0.18 * op})`], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(cx - 700, -300, 1400, 900); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 20, 0); ctx.lineTo(cx + k * 150 - 60, 1000); ctx.lineTo(cx + k * 150 + 60, 1000); ctx.closePath(); ctx.fillStyle = `rgba(255,240,200,${0.05 * op})`; ctx.fill(); } ctx.restore(); }
    const r = rng(o.seed ?? 3); for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, base = (r() * 0.9 + 0.1) * 900, y = -60 + r() * 220, w = 380 + r() * 420; const x = cx + side * (base * 0.55 + op * (420 + r() * 300)) + Math.sin(t * 0.3 + i) * 10;
      ctx.save(); if (o.night) ctx.globalAlpha = 0.95; volCloud(ctx, x, y, w, 1 + (i % 5), style); ctx.restore(); }
    if (o.night) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(70,70,120,.55)'; ctx.fillRect(-200, -300, 2400, 600); ctx.restore(); } });

  // ======================================================================= LOWBOY TRUCK (origin = ground under the middle of the trailer)
  function truck(ctx, t, o = {}) { const L = o.len ?? 1100, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(-f * (o.s ?? 1), o.s ?? 1);
    const S = SP3.SPR.truck(o.cargo !== false), k = (L + 240) / S.W; shadow(ctx, -60, 4, L * 0.62, 20, 0.45, 10);
    ctx.drawImage(S.cv, -S.W * k / 2 - 60, -S.by * k, S.W * k, S.H * k);
    if (o.night || o.lights) { const hx = -S.W * k / 2 - 50; glow(ctx, hx, -0.9 * S.ppm * k, 120, '#fff2c8', 0.6); }
    ctx.restore(); }
  const Truck = (o = {}) => E({ h: 340, in: o.in ?? 'none', sfx: { in: false }, ...o }, (ctx, t) => truck(ctx, t, o));

  // ======================================================================= COLECTIVO (BA bus) — origin = ground under the middle
  function colectivo(ctx, t, o = {}) { const f = o.flip ? -1 : 1, s = o.s ?? 1, spin = (o.spin ?? 0) * t; ctx.save(); ctx.scale(f * s, s); const TX = (str, x, y, op) => { ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); text(ctx, str, 0, 0, op); ctx.restore(); };
    const L = 720, H = 300, b = o.color ?? '#d8343c', top = o.top ?? '#f4ecd8';
    shadow(ctx, 20, 4, L * 0.55, 18, 0.45, 10);
    rr(ctx, -L / 2, -H - 30, L, H, 34); ctx.fillStyle = lin(ctx, 0, -H - 30, 0, -30, [[0, top], [0.48, top], [0.5, b], [1, shade(b, -0.35)]]); ctx.fill();
    // fileteado stripe
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-L / 2 + 20, -H * 0.52 - 30); for (let x = -L / 2 + 20; x < L / 2 - 20; x += 40) ctx.quadraticCurveTo(x + 10, -H * 0.52 - 42, x + 20, -H * 0.52 - 30), ctx.quadraticCurveTo(x + 30, -H * 0.52 - 18, x + 40, -H * 0.52 - 30); ctx.stroke();
    ctx.strokeStyle = '#1a6ad8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-L / 2 + 10, -70); ctx.lineTo(L / 2 - 10, -70); ctx.stroke();
    // windows
    for (let k = 0; k < 6; k++) { const x = -L / 2 + 40 + k * 96; rr(ctx, x, -H - 8, 80, 100, 12); ctx.fillStyle = lin(ctx, x, -H - 8, x + 80, -H + 92, [[0, '#d8ecff'], [0.5, '#6a8ab8'], [1, '#2a3a5a']]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x + 10, -H - 4); ctx.lineTo(x + 34, -H - 4); ctx.lineTo(x + 12, -H + 60); ctx.closePath(); ctx.fill(); }
    // front window + driver
    rr(ctx, L / 2 - 104, -H - 14, 96, 150, 16); ctx.fillStyle = lin(ctx, 0, -H - 14, 0, -H + 136, [[0, '#e6f4ff'], [1, '#4a6a98']]); ctx.fill();
    if (o.driver !== false) { ctx.save(); ctx.beginPath(); rr(ctx, L / 2 - 104, -H - 14, 96, 150, 16); ctx.clip(); circ(ctx, L / 2 - 56, -H + 54, 28); ctx.fillStyle = '#d9a07a'; ctx.fill(); ctx.beginPath(); ctx.ellipse(L / 2 - 56, -H + 34, 30, 18, 0, Math.PI, 0); ctx.fillStyle = '#2a3a6a'; ctx.fill(); ctx.fillStyle = '#5a7ab8'; ctx.fillRect(L / 2 - 90, -H + 84, 70, 60); ctx.restore(); }
    // route sign + number
    rr(ctx, -L / 2 + 30, -H - 26, 240, 28, 8); ctx.fillStyle = '#1a1a22'; ctx.fill(); ctx.font = 'bold 20px Menlo'; ctx.fillStyle = '#ffb02a'; { ctx.save(); ctx.translate(-L / 2 + 44, -H - 6); ctx.scale(f, 1); ctx.textAlign = f < 0 ? 'right' : 'left'; ctx.fillText(o.route ?? 'CONSTITUCIÓN', 0, 0); ctx.restore(); }
    rr(ctx, L / 2 - 170, -H - 26, 56, 28, 6); ctx.fillStyle = '#ffd23f'; ctx.fill(); TX(o.n ?? '60', L / 2 - 142, -H - 12, { size: 22, color: C.ink, ow: 0, shadow: 0 });
    // door
    rr(ctx, L / 2 - 200, -H + 100, 80, 200, 8); ctx.fillStyle = 'rgba(30,40,60,.5)'; ctx.fill();
    // lights + wheels
    circ(ctx, L / 2 - 14, -60, 12); ctx.fillStyle = '#ffeaa0'; ctx.fill(); if (o.lights) glow(ctx, L / 2, -60, 140, '#fff0c0', 0.5);
    for (const x of [-L / 2 + 120, L / 2 - 150]) { ctx.beginPath(); ctx.arc(x, -30, 56, Math.PI, 0); ctx.fillStyle = '#1a1a22'; ctx.fill(); circ(ctx, x, -34, 40); ctx.fillStyle = '#16181e'; ctx.fill(); circ(ctx, x, -34, 22); ctx.fillStyle = '#b8bcc6'; ctx.fill();
      ctx.save(); ctx.translate(x, -34); ctx.rotate(spin); ctx.strokeStyle = '#5a5e6a'; ctx.lineWidth = 4; for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 0); ctx.stroke(); } ctx.restore(); }
    if (o.toy) { ctx.save(); ctx.translate(-L / 2 + 70, -H + 40); ctx.scale(0.07, 0.07); colectivo(ctx, t, { driver: false, color: '#1a8ad8' }); ctx.restore(); }
    ctx.restore(); }
  const Colectivo = (o = {}) => E({ h: 340 * (o.s ?? 1), in: o.in ?? 'none', sfx: { in: false }, ...o }, (ctx, t) => { ctx.translate(0, o.bounce ? Math.abs(Math.sin(t * 9)) * -3 : 0); colectivo(ctx, t, o); });
  /** the tiny hidden toy colectivo (count them!): peeks out [a, b], drives a little, honks with a tiny glint */
  const Colectivito = (o = {}) => E({ h: 40, in: 'none', sfx: { in: false }, z: o.z ?? 6, qa: false, keepOut: true, ...o, onBake: (me, S, T) => { me._p = (o.peek || [0, 1e9]).map(T); } }, (ctx, t, me) => {
    const [a, b] = me._p; if (t < a || t > b + 0.4) return; const u = clamp((t - a) / 0.35) * (1 - clamp((t - b) / 0.35)); ctx.globalAlpha *= u;
    ctx.translate((o.drive ?? 40) * clamp((t - a) / Math.max(0.4, b - a)), 0); colectivo(ctx, t, { s: o.s ?? 0.09, driver: false, color: o.color ?? '#1a8ad8', spin: 6, flip: o.flip });
    if (Math.sin(t * 5) > 0.92) glow(ctx, (o.s ?? 0.09) * 360, -20, 22, '#ffffff', 0.8); });

  // ======================================================================= PEOPLE: colectivero (driver), científica
  const person = A2.person;
  const Colectivero = (o = {}) => E({ h: 620 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o }, (ctx, t, me, st, S) => {
    person(ctx, t, { kind: 'worker', ...o, look: { top: '#6a8ac8', bottom: '#2a3048', hat: 'cap', capCol: '#22304e', hair: '#3a2416', hairStyle: 'none', moustache: true, skin: '#d4986e', ...(o.look || {}) } }, talkOf(S, t, 'colectivero'));
    if (o.name !== false) nameTag(ctx, 'COLECTIVERO', -650 * (o.s ?? 1), clamp(speakingOf(S, t, 'colectivero') * 1.6)); });
  /** colectivero leaning out of the bus window (head + arm), for the bus scenes — origin = window centre */
  const DriverHead = (o = {}) => E({ h: 200, in: 'none', sfx: { in: false }, character: true, ...o }, (ctx, t, me, st, S) => { const tk = talkOf(S, t, 'colectivero'); ctx.scale(o.s ?? 1, o.s ?? 1);
    ctx.save(); ctx.translate(-10, 140); person(ctx, t, { kind: 'worker', s: 0.62, look: { top: '#6a8ac8', bottom: '#2a3048', hat: 'cap', capCol: '#22304e', hairStyle: 'none', moustache: true, skin: '#d4986e' } }, tk); ctx.restore();
    if (o.name !== false) nameTag(ctx, 'COLECTIVERO', -330, clamp(speakingOf(S, t, 'colectivero') * 1.6)); });

  // ======================================================================= LLAMA (origin = feet)
  function llama(ctx, t, o = {}, talk = 0) { const f = o.flip ? -1 : 1, s = o.s ?? 1, ph = o.seed ?? 0; ctx.save(); ctx.scale(f * s, s);
    const S = SP3.SPR.llama(); ctx.translate(0, Math.sin(t * 1.3 + ph) * 1.5); const k = SP3.drawSprite(ctx, S, 640, { shw: 0.45, shx: 0 });
    const m = S.anchors.mouth, mx = (m[0] - S.bx) * k, my = (m[1] - S.by) * k; ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.ellipse(mx - 6, my + 4, 9, 2 + talk * 7, 0.15, 0, TAU); ctx.fill();
    const e = S.anchors.eye, ex = (e[0] - S.bx) * k, ey = (e[1] - S.by) * k; ctx.fillStyle = '#e9d7b3'; ctx.fillRect(ex - 9, ey - 10, 18, 7);   // half-closed, judging lids
    ctx.restore(); }
  const Llama = (o = {}) => E({ h: 640 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o }, (ctx, t, me, st, S) => { llama(ctx, t, o, talkOf(S, t, 'llama')); if (o.name !== false) nameTag(ctx, 'LLAMA', -640 * (o.s ?? 1), clamp(speakingOf(S, t, 'llama') * 1.6)); });

  // ======================================================================= CLUES
  function note(ctx, t, o = {}) { const w = 420, h = 280; ctx.save(); ctx.rotate(o.rot ?? -0.05); shadow(ctx, 10, h / 2 + 6, w * 0.5, 14, 0.3);
    ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#fffdf4'], [1, '#e8e0c8']]); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8ccb0'; ctx.beginPath(); ctx.moveTo(w / 2, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2); ctx.stroke();
    const rv = o.reveal ?? 1; ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w * rv, h); ctx.clip();
    ctx.font = 'italic bold 54px "Nunito Black", Georgia'; ctx.fillStyle = '#1a2a6a'; ctx.textAlign = 'center'; ctx.fillText('AHORA', 0, -50); ctx.fillText('ME TOCA', 0, 16); ctx.fillText('A MÍ', 0, 84);
    if (o.tilde) { ctx.strokeStyle = C.red; ctx.lineWidth = 5; circ(ctx, 58, 52, 26); ctx.stroke(); }
    ctx.restore(); ctx.restore(); }
  const Note = (o = {}) => E({ in: 'popCard', h: 320 * (o.s ?? 1), ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); note(ctx, t, { ...o, reveal: o.reveal ? o.reveal(t) : 1 }); });
  /** old yellowed ticket. o.part: 'left' (only "FINAL"), 'right' (the other piece), 'full' (joined); o.join(t) 0..1 slides the halves together */
  function ticket(ctx, t, o = {}) { const w = 640, h = 260, part = o.part ?? 'full', j = o.join ?? 1;
    const half = (side) => { ctx.save(); const dx = side < 0 ? -(1 - j) * 90 : (1 - j) * 90; ctx.translate(dx, 0); ctx.rotate(side * (1 - j) * 0.06);
      ctx.beginPath(); if (side < 0) { ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-80, -h / 2); for (let k = 0; k <= 12; k++) ctx.lineTo(-80 + (k % 2 ? 14 : -10), -h / 2 + k * h / 12); ctx.lineTo(-w / 2, h / 2); }
      else { ctx.moveTo(w / 2, -h / 2); ctx.lineTo(-80, -h / 2); for (let k = 0; k <= 12; k++) ctx.lineTo(-80 + (k % 2 ? 14 : -10), -h / 2 + k * h / 12); ctx.lineTo(w / 2, h / 2); }
      ctx.closePath(); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#f4e2a8'], [1, '#d8b870']]); ctx.fill(); ctx.restore(); ctx.clip();
      const r = rng(side < 0 ? 3 : 4); for (let i = 0; i < 30; i++) { circ(ctx, -w / 2 + r() * w, -h / 2 + r() * h, 3 + r() * 16); ctx.fillStyle = `rgba(150,110,40,${0.05 + r() * 0.1})`; ctx.fill(); }
      ctx.strokeStyle = 'rgba(120,80,30,.5)'; ctx.lineWidth = 3; ctx.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
      ctx.fillStyle = '#5a3a14'; ctx.textAlign = 'center'; ctx.font = 'bold 70px Georgia'; ctx.fillText('FINAL', -190, 10); ctx.font = 'bold 24px Georgia';
      ctx.fillText('ENTRADA', -190, -70); ctx.fillText('· TRIBUNA ·', -190, 70);
      ctx.font = 'bold 30px Georgia'; ctx.fillText('30 DE JULIO DE 1930', 140, -50); ctx.font = 'bold 26px Georgia'; ctx.fillText('ESTADIO CENTENARIO', 140, 10); ctx.font = 'bold 34px Georgia'; ctx.fillStyle = '#1a3a7a'; ctx.fillText('MONTEVIDEO', 140, 72);
      ctx.restore(); };
    ctx.save(); ctx.rotate(o.rot ?? -0.04); if (part !== 'right') half(-1); if (part !== 'left') half(1); ctx.restore(); }
  const Ticket = (o = {}) => E({ in: 'popCard', h: 300 * (o.s ?? 1), ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); ticket(ctx, t, { ...o, join: o.join ? o.join(t) : 1 }); });
  /** dented steel thermos (termo), no lid. o.steam, o.hold (under an arm) */
  function termo(ctx, t, o = {}) { const h = 300, w = 96; ctx.save(); ctx.rotate(o.rot ?? 0); if (o.shadow !== false) shadow(ctx, 6, 4, 70, 10);
    const SP = P3.termoSprite(), k = h / (0.313 * SP.px); ctx.drawImage(SP.cv, -SP.W / 2 * k, -(SP.H / 2 + SP.px * 0.17) * k, SP.W * k, SP.H * k);
    ctx.beginPath(); ctx.ellipse(14, -150, 16, 24, 0.25, 0, TAU); ctx.fillStyle = rad(ctx, 18, -156, 2, 26, [[0, 'rgba(30,34,42,.42)'], [1, 'rgba(30,34,42,0)']]); ctx.fill();
    if (o.steam) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k / 3) % 1); ctx.fillStyle = `rgba(255,255,255,${0.25 * (1 - u)})`; circ(ctx, Math.sin(t * 2 + k) * 12, -h - u * 120, 14 + u * 20); ctx.fill(); } ctx.restore(); }
    ctx.restore(); }
  const Termo = (o = {}) => E({ in: 'pop', h: 320 * (o.s ?? 1), ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); termo(ctx, t, o); });
  /** mate gourd with bombilla; o.terere → a guampa (horn cup) with ice cubes */
  function mate(ctx, t, o = {}) { ctx.save(); ctx.scale(o.s ?? 1, o.s ?? 1); if (o.shadow !== false) shadow(ctx, 0, 2, 50, 8);
    if (o.terere) { ctx.beginPath(); ctx.moveTo(-42, -150); ctx.lineTo(42, -150); ctx.lineTo(34, 0); ctx.lineTo(-34, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, -42, 0, 42, 0, [[0, '#7a4a22'], [0.3, '#c8884a'], [1, '#4a2a12']]); ctx.fill(); ctx.fillStyle = '#e8d8a8'; for (const y of [-130, -30]) ctx.fillRect(-40, y, 80, 8);
      for (let k = 0; k < 3; k++) { rr(ctx, -30 + k * 22, -172 + (k % 2) * 6, 22, 22, 4); ctx.fillStyle = 'rgba(220,240,255,.85)'; ctx.fill(); } }
    else { ctx.beginPath(); ctx.moveTo(-34, -110); ctx.bezierCurveTo(-70, -80, -66, -6, 0, 0); ctx.bezierCurveTo(66, -6, 70, -80, 34, -110); ctx.closePath(); ctx.fillStyle = rad(ctx, -14, -60, 4, 80, [[0, '#c8884a'], [0.6, '#8a5428'], [1, '#4a2a12']]); ctx.fill();
      ell(ctx, 0, -110, 34, 8); ctx.fillStyle = '#d8b070'; ctx.fill(); ell(ctx, 0, -110, 28, 6); ctx.fillStyle = '#5a8a2a'; ctx.fill(); }
    ctx.strokeStyle = lin(ctx, 0, -220, 0, -100, [[0, '#f4f0e8'], [1, '#a8a49c']]); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, o.terere ? -150 : -110); ctx.lineTo(26, o.terere ? -240 : -200); ctx.stroke();
    if (o.steam) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k / 3) % 1); ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - u)})`; circ(ctx, -6 + Math.sin(t * 2 + k) * 10, -120 - u * 90, 10 + u * 16); ctx.fill(); } ctx.restore(); }
    ctx.restore(); }
  const Mate = (o = {}) => E({ in: 'pop', h: 260 * (o.s ?? 1), ...o }, (ctx, t) => mate(ctx, t, o));

  // ======================================================================= NEWSPAPER 1939
  function paper(ctx, t, o = {}) { const w = 640, h = 440; ctx.save(); ctx.rotate(o.rot ?? -0.03); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; ctx.fillStyle = '#eae4d4'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
    ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#f2ecdc'], [1, '#d4cab0']]); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#1a1a1a'; ctx.textAlign = 'center'; ctx.font = 'bold 44px Georgia'; ctx.fillText('LA GACETA PORTEÑA', 0, -h / 2 + 56); ctx.font = '18px Georgia'; ctx.fillText('BUENOS AIRES · 1939', 0, -h / 2 + 84); ctx.fillRect(-w / 2 + 24, -h / 2 + 96, w - 48, 4);
    ctx.font = 'bold 38px Georgia'; ctx.fillText('EL CONCEJO VOTA', 0, -h / 2 + 150); ctx.fillText('DEMOLER EL OBELISCO', 0, -h / 2 + 196);
    ctx.fillStyle = '#5a5a5a'; ctx.fillRect(-w / 2 + 30, -h / 2 + 226, 230, 180); ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 30, -h / 2 + 226, 230, 180); ctx.clip(); ctx.filter = 'grayscale(1)'; ctx.translate(-w / 2 + 145, -h / 2 + 400); obelisk(ctx, 0, { h: 170, base: true }); ctx.restore();
    ctx.fillStyle = 'rgba(30,30,30,.55)'; for (let k = 0; k < 9; k++) ctx.fillRect(-w / 2 + 290, -h / 2 + 232 + k * 19, k === 8 ? 150 : 300, 8);
    text(ctx, '23 A 3', w / 2 - 110, h / 2 - 40, { size: 40, color: C.red, ow: 0, shadow: 0 });
    ctx.restore(); }
  const Paper = (o = {}) => E({ in: 'swing', h: 480 * (o.s ?? 1), ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); paper(ctx, t, o); });

  // ======================================================================= PHONE (hidden number, call, selfie)
  /** the selfie: huge sky, flat green horizon, the Obelisco lying in the grass, a gloved hand doing V; o.zoom(t), o.toy */
  function selfie(ctx, t, w, h, o = {}) { const z = o.zoom ?? 1; ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); ctx.scale(z, z); ctx.translate(0, (z - 1) * -h * 0.06);
    const hy = h * 0.12; ctx.fillStyle = lin(ctx, 0, -h / 2, 0, hy, [[0, '#3f86d8'], [0.7, '#9ac8f0'], [1, '#e8f4ff']]); ctx.fillRect(-w / 2, -h / 2, w, hy + h / 2);
    volCloud(ctx, -w * 0.25, -h * 0.28, w * 0.36, 2, 'day'); volCloud(ctx, w * 0.3, -h * 0.34, w * 0.3, 4, 'day');
    ctx.fillStyle = lin(ctx, 0, hy, 0, h / 2, [[0, '#7ab860'], [1, '#3a7a2a']]); ctx.fillRect(-w / 2, hy, w, h / 2 - hy);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-w / 2, hy); ctx.lineTo(w / 2, hy); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.fillStyle = '#2a5a2a'; circ(ctx, -w / 2 + 40 + k * w * 0.27, hy - 4, 6); ctx.fill(); }
    ctx.save(); ctx.translate(-w * 0.5, hy + h * 0.17); ctx.rotate(Math.PI / 2 - 0.06); obelisk(ctx, t, { h: w * 1.0, base: false }); ctx.restore();
    if (o.toy) { ctx.save(); ctx.translate(w * 0.38, hy + 6); colectivo(ctx, t, { s: 0.035, driver: false, color: '#1a8ad8' }); ctx.restore(); }
    ctx.save(); ctx.translate(w * 0.3, h / 2 + 10); ctx.rotate(Math.PI + 0.15); ctx.scale(0.3, 0.3); glove(ctx, t, { grip: 0.0 }); ctx.restore();
    ctx.restore(); }
  function phone(ctx, t, o = {}) { const w = 360, h = 700, mode = o.mode ?? 'call'; ctx.save(); ctx.rotate(o.rot ?? 0.04 + (o.ring ? Math.sin(t * 40) * 0.02 : 0));
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14; rr(ctx, -w / 2, -h / 2, w, h, 48); ctx.fillStyle = '#14161e'; ctx.fill(); ctx.restore();
    rr(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 46); ctx.strokeStyle = '#5a5e6a'; ctx.lineWidth = 3; ctx.stroke();
    const sw = w - 28, sh = h - 28; ctx.save(); rr(ctx, -sw / 2, -sh / 2, sw, sh, 36); ctx.clip();
    if (mode === 'selfie') { selfie(ctx, t, sw, sh, o); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-sw / 2, -sh / 2, sw, 70); text(ctx, 'NÚMERO OCULTO', 0, -sh / 2 + 38, { size: 26, color: '#ffffff', ow: 0, shadow: 0 }); }
    else { ctx.fillStyle = lin(ctx, 0, -sh / 2, 0, sh / 2, [[0, '#1a2a5a'], [1, '#0a0e1e']]); ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      circ(ctx, 0, -150, 70); ctx.fillStyle = '#2a3a6a'; ctx.fill(); text(ctx, '?', 0, -146, { size: 80, color: '#ffffff', ow: 0, shadow: 0 });
      text(ctx, 'NÚMERO OCULTO', 0, -40, { size: 34, color: '#ffffff', ow: 0, shadow: 0 }); text(ctx, mode === 'photo' ? 'TE HA ENVIADO UNA FOTO' : o.ended ? 'LLAMADA FINALIZADA' : 'LLAMANDO…', 0, 6, { size: 24, color: '#9ab0e0', ow: 0, shadow: 0 });
      if (mode === 'call' && !o.ended) { for (const [x, c] of [[-80, '#e8323c'], [80, '#14a85a']]) { circ(ctx, x, 220, 42); ctx.fillStyle = c; ctx.fill(); } }
      if (o.speaker) { rr(ctx, -70, 110, 140, 44, 22); ctx.fillStyle = '#ffd23f'; ctx.fill(); text(ctx, 'ALTAVOZ', 0, 133, { size: 22, color: C.ink, ow: 0, shadow: 0 }); } }
    ctx.restore(); rr(ctx, -50, -h / 2 + 18, 100, 22, 11); ctx.fillStyle = '#000'; ctx.fill();
    if (o.ring) { ctx.strokeStyle = 'rgba(255,210,63,.8)'; ctx.lineWidth = 5; for (let k = 0; k < 3; k++) { const u = ((t * 1.6 + k / 3) % 1); ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(w / 2 + 10, -h / 2 + 40, 20 + u * 60, -0.9, 0.9); ctx.stroke(); } ctx.globalAlpha = 1; }
    ctx.restore(); }
  const Phone = (o = {}) => E({ in: 'popCard', h: 740 * (o.s ?? 1), hud: o.hud ?? true, z: o.z ?? 84, ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); phone(ctx, t, { ...o, zoom: fn(o.zoom, t), ring: fn(o.ring, t), ended: fn(o.ended, t), mode: fn(o.mode, t) }); });
  /** a framed picture panel ("TV" look) that draws pic(ctx, t, w, h) */
  const Pic = (o = {}) => E({ in: o.in ?? 'popCard', h: (o.h ?? 420) + 60, hud: o.hud ?? true, z: o.z ?? 82, ...o }, (ctx, t) => { const w = o.w ?? 600, h = o.h ?? 420;
    slab(ctx, () => rr(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 24), '#ffffff', { depth: 10, side: '#16264f', box: [-w / 2 - 14, -h / 2 - 14, w + 28, h + 28] });
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.clip(); o.pic(ctx, t, w, h); ctx.restore();
    if (o.label) { const lw = K.measure(ctx, o.label, 30) + 40; rr(ctx, -lw / 2, -h / 2 - 34, lw, 44, 22); ctx.fillStyle = o.labelColor ?? C.red; ctx.fill(); text(ctx, o.label, 0, -h / 2 - 11, { size: 30, color: '#ffffff', ow: 0, shadow: 0 }); } });

  // ======================================================================= OTHER OBELISKS
  /** Washington Monument (white marble, darker band at ~1/3 where the stone changed colour after the pause) */
  function washington(ctx, t, o = {}) { const H = o.h ?? 900; SP3.drawSprite(ctx, SP3.SPR.washington(), H, { shw: 1.6, shx: 0.6, shadowA: 0.42 }); }
  const Washington = (o = {}) => E({ h: (o.h ?? 900) + 20, in: o.in ?? 'rise', ...o }, (ctx, t) => washington(ctx, t, o));
  /** Montevideo obelisk (pink granite, three bronze statues at the foot) */
  function mvdObelisk(ctx, t, o = {}) { const H = o.h ?? 560; SP3.drawSprite(ctx, SP3.SPR.mvd(), H, { shw: 0.6, shx: 0.3, shadowA: 0.25 }); }
  const MvdObelisk = (o = {}) => E({ h: (o.h ?? 560) + 20, in: o.in ?? 'rise', ...o }, (ctx, t) => mvdObelisk(ctx, t, o));

  // ======================================================================= STADIUM / HUD BITS
  function bombo(ctx, t, o = {}) { const hit = Math.max(0, Math.sin(t * (o.bpm ?? 7) + (o.seed ?? 0))) ** 8; ctx.save(); ctx.scale(o.s ?? 1, o.s ?? 1);
    ctx.save(); ctx.translate(0, 72 + hit * 2); SP3.drawSprite(ctx, SP3.SPR.bombo(), 150, { shw: 0.5 }); ctx.restore();
    ctx.save(); ctx.translate(-78, -34 + hit * 26); ctx.rotate(-0.6 + hit * 0.5); ctx.fillStyle = lin(ctx, -4, 0, 4, 0, [[0, '#a8783e'], [0.5, '#d8a868'], [1, '#7a5428']]); ctx.fillRect(-4, -62, 8, 72);
    ctx.fillStyle = rad(ctx, -4, -66, 1, 14, [[0, '#ffffff'], [1, '#c8beb0']]); circ(ctx, 0, -62, 12); ctx.fill(); ctx.restore(); ctx.restore(); }
  const Bombo = (o = {}) => E({ h: 160, in: 'pop', ...o }, (ctx, t) => bombo(ctx, t, o));
  /** lineup wall: height stripes + numbers (the room's back wall), drawn as a scene element */
  const LineupWall = (o = {}) => E({ x: 960, y: 900, h: 760, in: 'none', sfx: { in: false }, z: -5, qa: false, ...o }, ctx => { const w = 1500, h = 700;
    ctx.fillStyle = lin(ctx, 0, -h, 0, 0, [[0, '#e6e8ee'], [1, '#b8bcc8']]); ctx.fillRect(-w / 2, -h, w, h);
    for (let k = 0; k <= 12; k++) { const y = -k * 52; ctx.fillStyle = k % 2 ? 'rgba(30,40,60,.55)' : 'rgba(30,40,60,.25)'; ctx.fillRect(-w / 2, y - 3, w, k % 2 ? 4 : 2); if (k % 2 === 0 && k) { ctx.font = 'bold 26px Menlo'; ctx.fillStyle = '#2a3048'; ctx.fillText(`${(k * 0.15).toFixed(1)} m`, -w / 2 + 14, y - 8); ctx.fillText(`${(k * 0.15).toFixed(1)} m`, w / 2 - 110, y - 8); } }
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 150 + i * 300; rr(ctx, x - 40, -660, 80, 50, 8); ctx.fillStyle = '#1a2030'; ctx.fill(); text(ctx, String(i + 1), x, -634, { size: 34, color: '#ffffff', ow: 0, shadow: 0 }); } });

  /** fireworks over the city (o.at…) */
  const Fireworks = (o = {}) => E({ x: 0, y: 0, h: 600, in: 'none', sfx: { in: false }, qa: false, bleed: true, z: o.z ?? -40, ...o }, (ctx, t) => { const r = rng(o.seed ?? 8); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (o.n ?? 9); i++) { const per = 1.6 + r() * 0.8, ph = r() * per, x = 200 + r() * 1520, y = 120 + r() * 300, col = ['#ffd23f', '#ff4a6a', '#4ad0ff', '#7affa0', '#ffffff', '#74acdf'][i % 6]; const u = ((t + ph) % per) / per;
      if (u < 0.2) { const k = u / 0.2; circ(ctx, x, 1000 - (1000 - y) * k, 4); ctx.fillStyle = rgba(col, 0.9); ctx.fill(); continue; }
      const k = (u - 0.2) / 0.8, R = 40 + 160 * Math.sqrt(k); for (let j = 0; j < 28; j++) { const a = j * TAU / 28; const px = x + Math.cos(a) * R, py = y + Math.sin(a) * R + k * k * 60; circ(ctx, px, py, 4 * (1 - k) + 1); ctx.fillStyle = rgba(col, 1 - k); ctx.fill(); }
      ctx.fillStyle = rad(ctx, x, y, 0, R, [[0, rgba(col, 0.25 * (1 - k))], [1, rgba(col, 0)]]); ctx.fillRect(x - R, y - R, 2 * R, 2 * R); } ctx.restore(); });

  /** "¿ORIGINAL O TRUCHO? · n" board (answer lights up at ansAt) */
  function otBoard(ctx, t, o = {}) { const w = 780, h = 300, ans = o.ans;
    slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 30), '#ffffff', { depth: 12, side: '#2647a8', box: [-w / 2, -h / 2, w, h] });
    rr(ctx, -w / 2, -h / 2, w, 70, 30); ctx.save(); ctx.clip(); ctx.fillStyle = '#74acdf'; ctx.fillRect(-w / 2, -h / 2, w, 70); ctx.restore(); text(ctx, `¿ORIGINAL O TRUCHO? · ${o.n ?? 1}`, 0, -h / 2 + 36, { size: 38, color: '#ffffff', ow: 0, shadow: 0 });
    for (const [x, L, c] of [[-185, 'ORIGINAL', C.green], [185, 'TRUCHO', C.red]]) { const on = ans && L[0] === ans; const lit = on ? clamp(o.lit ?? 1) : 0; const sc = 1 + 0.06 * lit;
      ctx.save(); ctx.translate(x, 50); ctx.scale(sc, sc); slab(ctx, () => rr(ctx, -160, -60, 320, 120, 26), lit > 0.5 ? c : mix('#eef1f8', c, 0.12), { depth: 8, side: shade(c, -0.35), box: [-160, -60, 320, 120] });
      text(ctx, L, 0, 4, { size: 44, color: lit > 0.5 ? '#ffffff' : shade(c, -0.2), ow: 0, shadow: 0 }); ctx.restore(); } }
  const OT = (o = {}) => E({ in: 'flip', h: 320, hud: true, z: 85, ...o, onBake: (me, S, T) => { me._ta = o.ansAt !== undefined ? T(o.ansAt) : 1e9; } }, (ctx, t, me) => otBoard(ctx, t, { ...o, ans: t >= me._ta ? o.ans : null, lit: clamp((t - me._ta) / 0.25) }));

  /** the 3D title */
  const Title = (o = {}) => E({ hud: true, z: 88, x: o.x ?? 960, y: o.y ?? 300, h: 260, in: o.in ?? 'slam', ...o }, ctx => {
    for (const [s, y, size, col] of (o.text ? [[o.text, 10, o.size ?? (o.text.length > 16 ? 96 : 116), o.color ?? '#ffd23f']] : [['¿QUIÉN ROBÓ', -60, 96, '#ffffff'], ['EL OBELISCO?', 50, 128, '#ffd23f']])) { const w = K.measure(ctx, s, size); for (let d = 12; d > 0; d -= 2) text(ctx, s, d * 0.6, y + d, { size, color: shade('#1a3a7a', -d * 0.02), ow: 0, shadow: 0 }); text(ctx, s, 0, y, { size, color: col, ow: 8, shadow: 0 }); } });

  /** a flag on a pole that waves (Argentina / Uruguay / any code drawn as stripes) */
  function flag(ctx, t, code, o = {}) { const w = o.w ?? 180, h = w * 0.62; ctx.save(); ctx.strokeStyle = '#c8ccd6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h - 160); ctx.stroke();
    const N = 14; ctx.save(); ctx.translate(0, -h - 150); for (let i = 0; i < N; i++) { const x0 = i * w / N, x1 = (i + 1) * w / N, dy0 = Math.sin(t * 5 + i * 0.6) * 8 * i / N, dy1 = Math.sin(t * 5 + (i + 1) * 0.6) * 8 * (i + 1) / N;
      const stripes = code === 'URY' ? ['#ffffff', '#3a6ad8', '#ffffff', '#3a6ad8', '#ffffff', '#3a6ad8', '#ffffff', '#3a6ad8', '#ffffff'] : ['#74acdf', '#ffffff', '#74acdf'];
      stripes.forEach((c, k) => { ctx.beginPath(); ctx.moveTo(x0, dy0 + k * h / stripes.length); ctx.lineTo(x1 + 0.6, dy1 + k * h / stripes.length); ctx.lineTo(x1 + 0.6, dy1 + (k + 1) * h / stripes.length); ctx.lineTo(x0, dy0 + (k + 1) * h / stripes.length); ctx.closePath(); ctx.fillStyle = shade(c, Math.sin(t * 5 + i * 0.6) * 0.08); ctx.fill(); }); }
    const sx = code === 'URY' ? w * 0.2 : w * 0.5, sy = code === 'URY' ? h * 0.24 : h * 0.5; circ(ctx, sx, sy + Math.sin(t * 5 + 3) * 3, h * 0.11); ctx.fillStyle = '#f6b40e'; ctx.fill(); ctx.restore(); ctx.restore(); }
  const Flag = (code, o = {}) => E({ h: 340, in: 'pop', ...o }, (ctx, t) => flag(ctx, t, code, o));

  // ======================================================================= REAL 3D VEHICLES IN THE AVENUE (street camera)
  const camCache = {}; const cam3d = (view = 'street') => (camCache[view] ??= CITY.camOf(view));
  /** the colectivo in the near lane, in world metres. o: { lane, time, keys: [{ t, dur, x, ease }] (world x of the bus centre), x0, toy } */
  const Bus3D = (o = {}) => E({ x: 0, y: 0, h: 1080, in: 'none', sfx: { in: false }, qa: false, bleed: true, z: o.z ?? 6, ...o,
    onBake: (me, S_, T) => { me._k = (o.keys ?? []).map(k => ({ ...k, t: T(k.t) })); } }, (ctx, t, me) => {
    let x = o.x0 ?? -1.3; for (const k of me._k ?? []) { if (t <= k.t) break; const u = clamp((t - k.t) / k.dur); const e = k.ease === 'in' ? u * u : k.ease === 'out' ? 1 - (1 - u) * (1 - u) : u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); if (u < 1) { x = lerp(x, k.x, e); break; } x = k.x; }
    const cam = cam3d(o.view ?? 'street'), time = o.time ?? 'dawn', night = time === 'night' || time === 'fiesta';
    const lane = o.lane ?? CITY.LANES[0]; let F = MD.colectivo(x, lane, { night, spin: -x / 0.5, sign: o.sign });
    if (o.toy) { let toy = MD.colectivo(0, 0, { spin: -x / 0.5 }); toy = M3.recolor(toy, c => (c[0] > 180 && c[1] < 60 ? '#1a8ad8' : null)); F.push(...M3.translate(M3.scale(toy, 0.09), [x - 3.5, lane, 3.12])); }
    const env = { ...M3.ENV[time === 'fiesta' ? 'night' : time] }; M3.render(ctx, cam, F, { env, shadowBlur: 1 });
    if (night || time === 'dawn') for (const sd of [-0.9, 0.9]) M3.glowAt(ctx, cam, [x + 5.9, lane + sd, 0.85], 1.6, '#fff2c8', night ? 0.7 : 0.4);
  });
  return { Bus3D, cam3d, OBX: CITY.OBX, OBY: CITY.OBY, obelisk, Obelisco, Hole, glove, Glove, Clouds, truck, Truck, colectivo, Colectivo, Colectivito, Colectivero, DriverHead, llama, Llama, note, Note, ticket, Ticket, termo, Termo, mate, Mate, paper, Paper,
    selfie, phone, Phone, Pic, washington, Washington, mvdObelisk, MvdObelisk, bombo, Bombo, LineupWall, Fireworks, otBoard, OT, Title, flag, Flag };
}
